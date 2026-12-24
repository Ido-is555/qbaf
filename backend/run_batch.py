import json
import sys
import time
from pathlib import Path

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
DATA_PATH = BACKEND_DIR.parent / "docs" / "ArgueGraph_20_Documents.json"
OUTPUTS_DIR = BACKEND_DIR / "outputs"
DEFAULT_DOC_IDS = ["AG-D07", "AG-D08", "AG-D09"]


def process_document(doc: DocumentInput) -> None:
    print(f"\n=== Processing {doc.id} ===")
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

    out_file = OUTPUTS_DIR / f"{doc.id}.json"
    report_file = OUTPUTS_DIR / f"{doc.id}_report.json"
    txt_file = OUTPUTS_DIR / f"{doc.id}.txt"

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
    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
    requested_ids = sys.argv[1:] or DEFAULT_DOC_IDS
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    doc_map = {d["id"]: d for d in data["documents"]}

    for idx, doc_id in enumerate(requested_ids):
        if doc_id not in doc_map:
            print(f"[{doc_id}] Not found in {DATA_PATH.name}")
            continue
        process_document(DocumentInput(**doc_map[doc_id]))
        if idx < len(requested_ids) - 1:
            time.sleep(2)


if __name__ == "__main__":
    main()