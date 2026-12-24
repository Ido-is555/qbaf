"""Validate the private ArgueGraph extension. Never invoke the extraction API."""
import argparse
import json
import re
import time
from collections import Counter
from pathlib import Path
from urllib.request import Request, urlopen
from zipfile import ZipFile

from dataset import DATA, digest
from preprocessing import DECISION, REASONING

FILES = {
    "index": ("catalog", "ArgueGraph_60_Corpus_Index.json"),
    "manifest": ("catalog", "ArgueGraph_40_Source_Manifest.json"),
    "drafts": ("processed", "ArgueGraph_Ido_8_TwoParty_Drafts.json"),
    "provenance": ("processed", "ArgueGraph_Ido_8_Provenance.json"),
}
MULTIPLE = re.compile(r"ה?נתבע(?:ים|ות)|ה?תובע(?:ים|ות)|(?:נתבע|תובע)ת?\s*\.?\s*[12]\b|תביעה שכנגד")


def sha(text: str) -> str:
    return digest(text.encode("utf-8"))


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def decode(payload: bytes) -> dict:
    def reject_constant(value):
        raise ValueError(f"Invalid JSON number: {value}")

    def unique(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, "Duplicate JSON key")
            result[key] = value
        return result

    text = payload.decode("utf-8")
    result = json.loads(text, object_pairs_hook=unique, parse_constant=reject_constant)
    require(isinstance(result, dict), "Expected JSON object")
    require("\ufffd" not in json.dumps(result, ensure_ascii=False), "Unicode replacement character")
    return result


def check(row: dict, data: dict) -> str:
    require(data.get("case_number") == row["case_number"] and data.get("id") == row["lawsite_id"],
            "Case number or API ID mismatch")
    text = data.get("full_text")
    require(isinstance(text, str) and bool(text.strip()) and "\ufffd" not in text, "Missing or invalid full_text")
    require(len(text) == row["full_text_chars"] and sha(text) == row["raw_text_sha256"],
            "Source version changed")
    return text


def project(text: str, spec: dict) -> tuple[str, list]:
    parts, mapping = [], []
    position = 0

    def emit(value, start, end, operation):
        nonlocal position
        if value:
            mapping.append(dict(clean_start=position, clean_end=position + len(value),
                                source_start=start, source_end=end, operation=operation))
            position += len(value)
            parts.append(value)

    previous = None
    masks = sorted(spec["privacy_replacements"], key=lambda item: item["source_start"])
    applied = 0
    for start, end in spec["spans"]:
        require(type(start) is int and type(end) is int and 0 <= start < end <= len(text)
                and (previous is None or previous <= start), "Invalid source span")
        if previous is not None and start != previous:
            emit("\n\n", None, None, "insert_separator")
        cursor = start
        for mask in masks:
            a, b = mask["source_start"], mask["source_end"]
            if start <= a < b <= end:
                require(cursor <= a and bool(mask["replacement"].strip()), "Invalid mask")
                emit(text[cursor:a], cursor, a, "copy")
                emit(mask["replacement"], a, b, "pseudonym")
                cursor = b
                applied += 1
        emit(text[cursor:end], cursor, end, "copy")
        previous = end
    result = "".join(parts)
    require(applied == len(masks) and sha(result) == spec["candidate_sha256"], "Mask or draft mismatch")
    return result, mapping


def validate_map(text: str, row: dict) -> None:
    mapping = row["candidate_map"] if "selection" in row else row["source_map"]
    cursor = previous = 0
    for part in mapping:
        a, b = part["clean_start"], part["clean_end"]
        start, end = part["source_start"], part["source_end"]
        require(type(a) is int and type(b) is int and a == cursor < b <= len(text), "Broken draft coverage")
        if part["operation"] == "insert_separator":
            require(start is None and end is None and text[a:b] == "\n\n", "Bad separator")
        else:
            require(type(start) is int and type(end) is int and previous <= start < end
                    and end <= row.get("full_text_chars", end), "Invalid source mapping")
            if part["operation"] == "copy":
                require(b-a == end-start, "Copy length mismatch")
            else:
                require(part["operation"] == "pseudonym" and bool(re.fullmatch(r"\[[^\]]+\]", text[a:b])),
                        "Unknown operation or unmasked data")
            previous = end
        cursor = b
    require(cursor == len(text), "Incomplete draft mapping")
    if "selection" in row:
        # Check the selected coordinates even when the full source is unavailable.
        spans = row["selection"]["spans"]
        source = [(m["source_start"], m["source_end"]) for m in mapping if m["source_start"] is not None]
        intervals = iter(source)
        for start, end in spans:
            require(0 <= start < end <= row["full_text_chars"], "Invalid selection")
            while start < end:
                a, b = next(intervals, (None, None))
                require(start == a and b <= end, "Selection mismatch")
                start = b
        require(next(intervals, None) is None, "Unselected text in mapping")
        expected = [(m["source_start"], m["source_end"], m["replacement"])
                    for m in row["selection"]["privacy_replacements"]]
        actual = [(m["source_start"], m["source_end"], text[m["clean_start"]:m["clean_end"]])
                  for m in mapping if m["operation"] == "pseudonym"]
        require(expected == actual, "Privacy mask mismatch")


def records(obj: dict, size: int) -> dict:
    rows = obj["documents"]
    require(isinstance(rows, list) and len(rows) == size == obj.get("count", size), "Wrong count")
    result = {}
    for row in rows:
        key = row["id"]
        require(bool(re.fullmatch(r"AG-[DLR]\d+", key)) and key not in result, "Invalid or duplicate ID")
        result[key] = row
    return result


def validate_package(package: dict) -> dict:
    index = records(package["index"], 60)
    manifest = records(package["manifest"], 40)
    provenance = records(package["provenance"], 8)
    drafts = records(package["drafts"], 8)
    require(package["drafts"]["mode"] == "annotation" and drafts.keys() == provenance.keys()
            and len({package[k]["version"] for k in ("drafts", "provenance", "index")}) == 1,
            "Batch version or draft IDs differ")
    for field in ("case_number", "raw_text_sha256"):
        require(len({r[field] for r in index.values()}) == len(index), f"Duplicate {field}")
    for row in index.values():
        require(bool(row["case_number"].strip()) and row["source_url"].startswith("https://")
                and bool(re.fullmatch("[a-f0-9]{64}", row["raw_text_sha256"])), "Invalid source metadata")
    statuses = Counter(r["engine_status"] for r in manifest.values())
    require(statuses == {"complex_hold": 27, "two_named_parties_insurer_review": 8,
                         "two_party_contextual_draft": 5}, "Unexpected party groups")
    for key, row in manifest.items():
        require(key == f"AG-L{row['lawsite_id']}" and row["api_url"] ==
                f"https://lawsite.co.il/wp-json/ls/v1/ruling?id={row['lawsite_id']}&full=1",
                "Invalid Lawsite endpoint")
        require(index.get(key) == row, "Index mismatch")
        require((key in drafts) == bool(row.get("selection")) ==
                (row["engine_status"] == "two_party_contextual_draft"), "Ineligible draft")
    flags = {}
    seen = set()
    for key, draft in drafts.items():
        row = provenance[key]
        require(all(row.get(k) == v for k, v in manifest.get(key, index[key]).items()), "Provenance mismatch")
        text = draft["text"]
        require(set(draft) == {"id", "text"} and isinstance(text, str) and 30 <= len(text.strip())
                and len(text) <= 35000 and "\r" not in text, "Invalid input text")
        identity = "".join(text.split())
        require(identity not in seen, "Duplicate draft text")
        seen.add(identity)
        expected = row["selection"]["candidate_sha256"] if key in manifest else row["candidate_text_sha256"]
        require(sha(text) == expected, f"{key}: draft hash mismatch")
        validate_map(text, row)
        flags[key] = ["manual_review_required"]
        if MULTIPLE.search(text):
            flags[key].append("multiple_parties_hold")
        if re.search(r"צד (?:ג['׳]|שלישי)", text):
            flags[key].append("check_third_party_context")
        if DECISION.search(text) or REASONING.search(text):
            flags[key].append("check_judicial_language")
    return flags


def preserve(path: Path, payload: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        require(path.read_bytes() == payload, f"Refusing to replace {path.name}")
        return
    with path.open("xb") as output:
        output.write(payload)


def stage(package: dict, online: bool = False) -> None:
    for i, row in enumerate(package["manifest"]["documents"]):
        key = row["id"]
        path = DATA / "raw" / "originals" / f"{key}.json"
        if online and not path.exists():
            if i:
                time.sleep(3)
            request = Request(row["api_url"], headers={"User-Agent": "ArgueGraph/1.0 (academic project)"})
            with urlopen(request, timeout=30) as response:
                payload = response.read()
        else:
            payload = path.read_bytes()
        text = check(row, decode(payload))
        if row.get("selection"):
            draft, mapping = project(text, row["selection"])
            provenance = next(r for r in package["provenance"]["documents"] if r["id"] == key)
            supplied = next(r for r in package["drafts"]["documents"] if r["id"] == key)
            require(mapping == provenance["candidate_map"] and draft == supplied["text"],
                    f"{key}: projection differs")
        preserve(path, payload)
        preserve(DATA / "raw" / "text" / f"{key}.txt", text.encode())
        print(key, "source verified")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", type=Path, help="Import only the four JSON files from a private ZIP")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--offline", action="store_true", help="Verify supplied original API files")
    mode.add_argument("--authorized-fetch", action="store_true", help="Only after source authorization")
    args = parser.parse_args()
    if args.package:
        with ZipFile(args.package) as archive:
            payloads = {key: archive.read(name) for key, (_, name) in FILES.items()}
    else:
        payloads = {key: (DATA / folder / name).read_bytes() for key, (folder, name) in FILES.items()}
    package = {k: decode(v) for k, v in payloads.items()}
    flags = validate_package(package)
    if args.package:
        for key, (folder, name) in FILES.items():
            preserve(DATA / folder / name, payloads[key])
    pilot = DATA / "manifest.json"
    existing = decode(pilot.read_bytes())["documents"] if pilot.exists() else []
    aliases = {r["id"]: d["case_id"] for r in package["index"]["documents"] for d in existing
               if r["case_number"] == d["case_number"]}
    report = {"catalog": 60, "new": 40, "pending_semantic_review": 35, "draft_flags": flags,
              "case_number_matches_only": aliases, "engine_exports": 0}
    reports = DATA / "reports"
    reports.mkdir(exist_ok=True)
    (reports / "extension_qa.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("Validated 60 catalog entries, 40 source records and 8 private drafts. No engine exports.")
    for key, reasons in flags.items():
        print(key, *reasons)
    if args.offline or args.authorized_fetch:
        stage(package, args.authorized_fetch)


if __name__ == "__main__":
    main()
