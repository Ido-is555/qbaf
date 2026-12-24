import argparse
import hashlib
import json
import sys
import time
from collections import Counter
from pathlib import Path
from typing import Any

from agents import (
    build_extraction_output,
    build_nodes,
    extract_defendant,
    extract_plaintiff,
    extract_relations,
)
from schemas import DocumentInput
from validator import validate_extraction

BACKEND_DIR = Path(__file__).resolve().parent
DOCS_DIR = BACKEND_DIR.parent / "docs"
OUTPUTS_DIR = BACKEND_DIR / "outputs"
DEFAULT_DOC_IDS = ["AG-D06"]


def _resolve_default_data_path() -> Path:
    candidates = DOCS_DIR / "02_candidates.json"
    if candidates.exists():
        return candidates
    return DOCS_DIR / "ArgueGraph_20_Documents.json"


def _load_records(data_path: Path) -> list[dict[str, Any]]:
    raw = json.loads(data_path.read_text(encoding="utf-8"))
    if isinstance(raw, list):
        return raw
    if isinstance(raw, dict) and isinstance(raw.get("documents"), list):
        return raw["documents"]
    raise ValueError(
        f"Unsupported JSON format in {data_path.name}: expected list or dict with 'documents'."
    )


def _check_sha256(record: dict[str, Any]) -> bool | None:
    expected = record.get("text_sha256")
    if not expected:
        return None
    actual = hashlib.sha256(record["text"].encode("utf-8")).hexdigest()
    return actual == expected


def _print_dataset_summary(records: list[dict[str, Any]], data_path: Path) -> None:
    splits = Counter(r.get("split", "unknown") for r in records)
    statuses = Counter(r.get("review_status", "unknown") for r in records)
    blind_false = sum(1 for r in records if r.get("blind_approved") is False)
    privacy_false = sum(1 for r in records if r.get("privacy_approved") is False)
    sha_mismatches = [r["id"] for r in records if _check_sha256(r) is False]

    print(f"Loaded {len(records)} records from {data_path}")
    print(f"  splits: {dict(splits)}")
    print(f"  review_status: {dict(statuses)}")
    print(f"  blind_approved=false: {blind_false} | privacy_approved=false: {privacy_false}")
    print(f"  text_sha256 mismatches: {sha_mismatches}")


def process_document(record: dict[str, Any], out_dir: Path) -> None:
    doc = DocumentInput(**record)
    sha_ok = _check_sha256(record)
    print(
        f"\n=== Processing {doc.id} "
        f"(split={record.get('split', 'n/a')}, "
        f"status={record.get('review_status', 'n/a')}, "
        f"blind={record.get('blind_approved', 'n/a')}, "
        f"privacy={record.get('privacy_approved', 'n/a')}, "
        f"sha256_ok={sha_ok}) ==="
    )

    if record.get("blind_approved") is False or record.get("privacy_approved") is False:
        print(
            f"[{doc.id}] WARNING: document is not yet approved for blind/privacy. "
            "Use for structural testing only."
        )

    plaintiff_claims = extract_plaintiff(doc.text)
    defendant_claims = extract_defendant(doc.text)
    nodes = build_nodes(plaintiff_claims, defendant_claims)
    if not nodes:
        print(f"[{doc.id}] Skipped: no claims extracted.")
        return

    rel_result = extract_relations(nodes)
    raw_output = build_extraction_output(
        document_id=doc.id,
        nodes=nodes,
        relations_result=rel_result,
        case_numbers=doc.case_numbers,
    )
    cleaned_output, report = validate_extraction(raw_output, doc.text)

    out_file = out_dir / f"{doc.id}.json"
    report_file = out_dir / f"{doc.id}_report.json"
    txt_file = out_dir / f"{doc.id}.txt"

    out_file.write_text(
        json.dumps(cleaned_output.model_dump(), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    report_file.write_text(
        json.dumps(report.model_dump(), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    txt_file.write_text(doc.text, encoding="utf-8", newline="\n")

    with txt_file.open("r", encoding="utf-8", newline="") as f:
        saved_txt = f.read()
    txt_mismatches = [
        node.id
        for node in cleaned_output.nodes
        if node.evidence.quote_he not in saved_txt
    ]

    total_quotes = (
        report.exact_quote_matches
        + report.whitespace_fixed_quotes
        + report.char_fixed_quotes
    )
    print(
        f"[{doc.id}] Done -> {out_file.name}, {txt_file.name} | "
        f"root={cleaned_output.root_id} | "
        f"nodes={report.total_nodes}, edges={len(cleaned_output.edges)}, "
        f"quotes={total_quotes}/{report.total_nodes} "
        f"(char_fixed={report.char_fixed_quotes}, ws_fixed={report.whitespace_fixed_quotes}), "
        f"unmatched={report.unmatched_quote_ids}, "
        f"txt_mismatches={txt_mismatches}, "
        f"cycles_removed={report.cycle_edges_removed} {report.removed_cycle_edge_labels}, "
        f"disconnected={report.disconnected_from_root}"
    )

    print(f"--- Nodes ({doc.id}) ---")
    for node in cleaned_output.nodes:
        marker = " *ROOT*" if node.id == cleaned_output.root_id else ""
        print(f"  {node.id}{marker} [{node.side} | {node.strength_level}] {node.claim_he}")
        print(f"      quote: {node.evidence.quote_he}")

    print(f"--- Edges ({doc.id}) ---")
    for edge in cleaned_output.edges:
        print(f"  {edge.source} --[{edge.type}]--> {edge.target}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run QBAF claim extractor batch.")
    parser.add_argument("doc_ids", nargs="*", help="Document IDs to process.")
    parser.add_argument("--data", type=Path, default=_resolve_default_data_path())
    parser.add_argument("--out-dir", type=Path, default=OUTPUTS_DIR)
    parser.add_argument(
        "--include-hold",
        action="store_true",
        help="Include documents marked review_status='hold'.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate schema, metadata and SHA-256 without calling the LLM API.",
    )
    args = parser.parse_args()

    records = _load_records(args.data)
    _print_dataset_summary(records, args.data)
    doc_map = {r["id"]: r for r in records}

    if args.dry_run:
        target_ids = args.doc_ids or list(doc_map.keys())
        for doc_id in target_ids:
            if doc_id not in doc_map:
                print(f"  [MISSING] {doc_id}")
                continue
            r = doc_map[doc_id]
            DocumentInput(**r)
        print("Dry run OK: all selected records match DocumentInput.")
        return

    args.out_dir.mkdir(parents=True, exist_ok=True)
    requested_ids = args.doc_ids or DEFAULT_DOC_IDS

    selected: list[dict[str, Any]] = []
    for doc_id in requested_ids:
        if doc_id not in doc_map:
            print(f"[{doc_id}] Not found in {args.data.name}")
            continue
        record = doc_map[doc_id]
        if record.get("review_status") == "hold" and not args.include_hold:
            print(
                f"[{doc_id}] Skipped: review_status='hold'. "
                "Pass --include-hold to force processing."
            )
            continue
        selected.append(record)

    for idx, record in enumerate(selected):
        process_document(record, args.out_dir)
        if idx < len(selected) - 1:
            time.sleep(2)


if __name__ == "__main__":
    main()