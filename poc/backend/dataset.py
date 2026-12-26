import argparse
import hashlib
import json
import re
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlsplit

DATA = Path(__file__).resolve().parents[2] / "data"
LAWSITE = "lawsite – המאגר המשפטי"
DEFAULTS = {
    "data_kind": "judgment",
    "publication_date": None, "judgment_date": None, "retrieval_date": None,
    "retrieval_status": "pending", "original_format": None, "sha256": None,
    "text_sha256": None, "extraction_status": "not_started",
    "verification_status": "not_verified", "quality_status": "pending",
    "manual_review_status": "pending", "complete": False, "relevant": False,
    "annotate": False, "annotation_status": "pending", "ground_truth_status": "pending",
    "demo": False, "split": "unassigned", "blind_sha256": None,
}


def digest(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def validate(doc: dict) -> None:
    key = doc.get("case_id", "")
    if not re.fullmatch(r"[A-Za-z0-9_-]+", key):
        raise ValueError("Invalid case_id")
    for field in ("case_number", "court", "source", "source_url", "usage_restrictions"):
        if not isinstance(doc.get(field), str) or not doc[field].strip():
            raise ValueError(f"{key}: missing {field}")
    url = urlsplit(doc["source_url"])
    if url.scheme not in ("http", "https") or not url.hostname:
        raise ValueError(f"{key}: invalid source URL")
    for field in ("publication_date", "judgment_date", "retrieval_date"):
        value = doc.get(field)
        if value:
            datetime.strptime(value, "%d.%m.%Y" if "." in value else "%Y-%m-%d")
    if doc.get("original_format") and not re.fullmatch("[a-z0-9]+", doc["original_format"]):
        raise ValueError(f"{key}: invalid file extension")
    if doc.get("demo") and doc.get("split") == "test":
        raise ValueError(f"{key}: demo cannot be in final test")
    for field in ("complete", "relevant", "demo", "annotate"):
        if field in doc and type(doc[field]) is not bool:
            raise ValueError(f"{key}: {field} must be boolean")
    if doc.get("retrieval_status") == "retrieved":
        if not doc.get("retrieval_date") or not doc.get("original_format"):
            raise ValueError(f"{key}: missing retrieval metadata")
        for field in ("sha256", "text_sha256"):
            if not re.fullmatch("[a-f0-9]{64}", doc.get(field) or ""):
                raise ValueError(f"{key}: invalid {field}")


def read_manifest() -> dict:
    manifest = json.loads((DATA / "manifest.json").read_text(encoding="utf-8"))
    ids = set()
    for doc in manifest["documents"]:
        if doc.get("source_url", "").startswith("https://psikan.com/"):
            doc.setdefault("source", "פסיקן")
            doc.setdefault("usage_restrictions", "אין לאסוף מפסיקן")
        for field, value in DEFAULTS.items():
            doc.setdefault(field, value)
        if doc["data_kind"] != "judgment":
            raise ValueError("Practice and synthetic records are not allowed in the dataset")
        validate(doc)
        if doc["case_id"] in ids:
            raise ValueError("Duplicate case identifier")
        ids.add(doc["case_id"])
    return manifest


def save_manifest(manifest: dict) -> None:
    for doc in manifest["documents"]:
        validate(doc)
    path = DATA / "manifest.json"
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(path)


def store(doc: dict, original: bytes, text: bytes, extension: str) -> None:
    validate(doc)
    key = doc["case_id"]
    body = text.decode("utf-8-sig")
    if not original or not re.search("[א-ת]", body):
        raise ValueError(f"{key}: missing original or Hebrew text")
    for folder, suffix, content in [("originals", extension, original), ("text", "txt", text)]:
        path = DATA / "raw" / folder / f"{key}.{suffix}"
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            if path.read_bytes() != content:
                raise ValueError(f"{key}: refusing to replace {path.name}")
        else:
            with path.open("xb") as output:
                output.write(content)
    doc.update(retrieval_status="retrieved", retrieval_date=date.today().isoformat(),
               retrieval_reason=None, original_format=extension, sha256=digest(original),
               text_sha256=digest(text), extraction_status="extracted")


def load_text(doc: dict) -> str:
    key = doc["case_id"]
    original = DATA / "raw" / "originals" / f"{key}.{doc['original_format']}"
    extracted = DATA / "raw" / "text" / f"{key}.txt"
    content = extracted.read_bytes()
    if digest(original.read_bytes()) != doc["sha256"] or digest(content) != doc["text_sha256"]:
        raise ValueError(f"{key}: checksum mismatch")
    text = content.decode("utf-8-sig")
    if not re.search("[א-ת]", text):
        raise ValueError(f"{key}: missing Hebrew text")
    return text


def approved(doc: dict) -> bool:
    return (doc["data_kind"] == "judgment" and doc["retrieval_status"] == "retrieved"
            and doc["extraction_status"] == "extracted"
            and doc["verification_status"] == "verified" and doc["quality_status"] == "passed"
            and doc["manual_review_status"] == "approved" and bool(doc["judgment_date"])
            and doc["complete"] is True and doc["relevant"] is True)


def inventory(documents: list[dict]) -> tuple[dict, list, list]:
    texts, issues, accepted = {}, [], []
    seen_text, seen_case = {}, {}
    for doc in sorted(documents, key=approved, reverse=True):
        key = doc["case_id"]
        if doc["data_kind"] != "judgment":
            issues.append(f"- {key}: לא פסק דין אמיתי")
            continue
        if doc["retrieval_status"] != "retrieved" or doc["extraction_status"] != "extracted":
            issues.append(f"- {key}: {doc.get('retrieval_reason') or 'טרם נאסף או חולץ'}")
            continue
        try:
            text = load_text(doc)
        except (OSError, ValueError) as error:
            issues.append(f"- {key}: {error}")
            continue
        texts[key] = text
        fingerprint = digest("".join(text.split()).encode())
        number = re.sub(r"\s+", "", doc["case_number"])
        duplicate = seen_text.get(fingerprint) or seen_case.get(number)
        seen_text.setdefault(fingerprint, key)
        seen_case.setdefault(number, key)
        if duplicate:
            issues.append(f"- {key}: חשד לכפילות מול {duplicate}; לא נספר לאישור")
        elif approved(doc):
            accepted.append(doc)
    return texts, issues, accepted


def import_local(metadata: Path, original: Path, text: Path) -> None:
    manifest = read_manifest()
    info = json.loads(metadata.read_text(encoding="utf-8"))
    validate(info)
    if info.get("data_kind") != "judgment" or info.get("authorized") is not True or not info.get("retrieval_date"):
        raise ValueError("Authorization and original retrieval date required")
    host = (urlsplit(info["source_url"]).hostname or "").rstrip(".")
    if host == "psikan.com" or host.endswith(".psikan.com"):
        raise ValueError("Psikan collection is disabled")
    if host == "lawsite.co.il" or host.endswith(".lawsite.co.il"):
        raise ValueError("Use the limited Lawsite collector")
    if any(d["case_id"] == info["case_id"] for d in manifest["documents"]):
        raise ValueError("Existing case_id")
    doc = {**info, **DEFAULTS, "judgment_date": info.get("judgment_date"),
           "publication_date": info.get("publication_date")}
    ext = original.suffix[1:].lower()
    if not re.fullmatch("[a-z0-9]+", ext):
        raise ValueError("Original file extension required")
    store(doc, original.read_bytes(), text.read_bytes(), ext)
    doc["retrieval_date"] = info["retrieval_date"]
    manifest["documents"].append(doc)
    save_manifest(manifest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Import one authorized original and UTF-8 transcript")
    for name in ("metadata", "original", "text"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    import_local(args.metadata, args.original, args.text)
