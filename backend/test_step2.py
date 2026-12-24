import json
from pathlib import Path
from agents import build_nodes, extract_defendant, extract_plaintiff
from schemas import DocumentInput

BACKEND_DIR = Path(__file__).resolve().parent
DATA_PATH = BACKEND_DIR.parent / "docs" / "ArgueGraph_20_Documents.json"

with open(DATA_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

doc_raw = next(d for d in data["documents"] if d["id"] == "AG-D09")
doc = DocumentInput(**doc_raw)

print(f"Extracting claims for {doc.id}...")
plaintiff_claims = extract_plaintiff(doc.text)
defendant_claims = extract_defendant(doc.text)
nodes = build_nodes(plaintiff_claims, defendant_claims)

print(f"\nTotal nodes: {len(nodes)} (plaintiff={len(plaintiff_claims)}, defendant={len(defendant_claims)})\n")

exact_matches = 0
for node in nodes:
    matched = node.evidence.quote_he in doc.text
    if matched:
        exact_matches += 1
    status = "OK" if matched else "MISMATCH"
    print(f"[{node.id}] ({node.side} | {node.speaker_he} | {node.strength_level}) [{status}]")
    print(f"  Claim: {node.claim_he}")
    print(f"  Quote: {node.evidence.quote_he}\n")

print(f"Verbatim quote matches: {exact_matches}/{len(nodes)}")