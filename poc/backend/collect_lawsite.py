import argparse
import csv
import io
import json
import re
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlencode
from urllib.request import Request, urlopen
from zipfile import ZipFile

from dataset import DATA, DEFAULTS, LAWSITE, read_manifest, save_manifest, store, validate

API = "https://lawsite.co.il/wp-json/ls/v1/ruling"
TERMS = "https://lawsite.co.il/api/"


def register(manifest: dict, path: Path) -> None:
    if path.suffix.lower() == ".zip":
        with ZipFile(path) as archive:
            records = json.loads(archive.read("ArgueGraph_Lawsite_18.json"))
            review = csv.DictReader(io.StringIO(archive.read("review.csv").decode("utf-8-sig")))
            fields = ("case_id", "case_number", "court", "source_url")
            for row, record in zip(review, records, strict=True):
                if any(row[field] != record[field] for field in fields):
                    raise ValueError(f"Review mismatch: {row['case_id']}")
    else:
        records = json.loads(path.read_bytes())
    existing = {d["case_id"]: d for d in manifest["documents"]}
    for record in records:
        key = record["case_id"]
        if key in existing:
            if existing[key]["source_url"] != record["source_url"]:
                raise ValueError(f"Conflicting case_id: {key}")
            continue
        doc = {**DEFAULTS, **{k: record[k] for k in ("case_id", "case_number", "court", "source_url",
                                                   "publication_date", "judgment_date")},
               "group": record.get("group"), "source": LAWSITE,
               "usage_restrictions": "ייחוס וקישור למקור, הסרת עותקים שנמשכו, אין איסוף מידע אישי",
               "terms_url": TERMS, "candidate_publication_date": record["publication_date"]}
        validate(doc)
        if not doc["source_url"].startswith("https://lawsite.co.il/"):
            raise ValueError(f"{key}: invalid Lawsite URL")
        manifest["documents"].append(doc)
        existing[key] = doc
    save_manifest(manifest)


def extract(doc: dict, raw: bytes) -> bytes:
    data = json.loads(raw)
    if not isinstance(data, dict) or data.get("case_number") != doc["case_number"]:
        raise ValueError("Case number mismatch")
    if unquote(data.get("url", "")).rstrip("/") != unquote(doc["source_url"]).rstrip("/"):
        raise ValueError("Source URL mismatch")
    text = data.get("full_text")
    if not isinstance(text, str) or not text.strip() or re.search(r"<[^>]+>|שאלות נפוצות|פרשנות האתר", text):
        raise ValueError("Missing or mixed full_text; review required")
    doc.update(publication_date=data["published"], api_court=data["court"])
    validate(doc)
    return text.encode("utf-8")


def collect(manifest: dict, ids: list[str]) -> None:
    docs = {d["case_id"]: d for d in manifest["documents"] if d["source"] == LAWSITE}
    if not set(ids) <= docs.keys():
        raise ValueError("Unknown Lawsite case")
    pending = [docs[k] for k in dict.fromkeys(ids) if docs[k]["retrieval_status"] != "retrieved"]
    previous = sum(d["retrieval_status"] == "retrieved" for d in docs.values())
    if previous + len(pending) > 10:
        raise ValueError("Pilot limit: contact Lawsite before expanding collection")
    for i, doc in enumerate(pending):
        key = doc["case_id"]
        cached = DATA / "raw" / "originals" / f"{key}.json"
        try:
            if cached.exists():
                raw = cached.read_bytes()
            else:
                if i:
                    time.sleep(3)
                url = API + "?" + urlencode({"url": doc["source_url"], "full": 1})
                request = Request(url, headers={"User-Agent": "ArgueGraph/1.0 (academic pilot)"})
                with urlopen(request, timeout=30) as response:
                    if response.headers.get_content_type() != "application/json":
                        raise ValueError("Unexpected response format")
                    raw = response.read()
            text = extract(doc, raw)
            store(doc, raw, text, "json")
        except (URLError, TimeoutError, ValueError, KeyError) as error:
            doc.update(retrieval_status="failed", retrieval_reason=str(error))
            save_manifest(manifest)
            print(key, error)
            if isinstance(error, HTTPError) and error.code in (401, 403, 429):
                raise SystemExit("Access restricted; collection stopped") from error
            continue
        save_manifest(manifest)
        print(key, "retrieved", len(text.decode()), "characters")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidates", type=Path)
    parser.add_argument("ids", nargs="*")
    args = parser.parse_args()
    registry = read_manifest()
    if args.candidates:
        register(registry, args.candidates)
    collect(registry, args.ids)
