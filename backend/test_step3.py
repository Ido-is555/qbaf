import json
from pathlib import Path
from agents import (
    build_extraction_output,
    build_nodes,
    extract_defendant,
    extract_plaintiff,
    extract_relations,
)
from schemas import DocumentInput, Edge

BACKEND_DIR = Path(__file__).resolve().parent
DATA_PATH = BACKEND_DIR.parent / "docs" / "ArgueGraph_20_Documents.json"
OUT_PATH = BACKEND_DIR / "output_AG-D09_draft.json"


def has_cycle(node_ids: set[str], edges: list[Edge]) -> bool:
    adj: dict[str, list[str]] = {nid: [] for nid in node_ids}
    for edge in edges:
        if edge.source in adj and edge.target in adj:
            adj[edge.source].append(edge.target)

    state: dict[str, int] = {}

    def dfs(u: str) -> bool:
        state[u] = 1
        for v in adj[u]:
            if state.get(v, 0) == 1:
                return True
            if state.get(v, 0) == 0 and dfs(v):
                return True
        state[u] = 2
        return False

    return any(state.get(nid, 0) == 0 and dfs(nid) for nid in node_ids)


with open(DATA_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

doc_raw = next(d for d in data["documents"] if d["id"] == "AG-D09")
doc = DocumentInput(**doc_raw)

print(f"Step 1/2: Extracting claims for {doc.id}...")
plaintiff_claims = extract_plaintiff(doc.text)
defendant_claims = extract_defendant(doc.text)
nodes = build_nodes(plaintiff_claims, defendant_claims)
node_map = {n.id: n for n in nodes}

print(f"Step 2/2: Extracting relations for {len(nodes)} nodes...")
rel_result = extract_relations(nodes)
output = build_extraction_output(doc.id, nodes, rel_result, doc.case_numbers)

with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(output.model_dump(), f, ensure_ascii=False, indent=2)

print(f"\ndocument_id: {output.document_id}")
print(f"scope_he: {output.scope_he}")
print(f"root_id: {output.root_id} (exists={output.root_id in node_map})")
print(f"nodes: {len(output.nodes)}, edges: {len(output.edges)}\n")

for edge in output.edges:
    src = node_map.get(edge.source)
    tgt = node_map.get(edge.target)
    src_label = f"{edge.source}({src.side})" if src else f"{edge.source}(MISSING)"
    tgt_label = f"{edge.target}({tgt.side})" if tgt else f"{edge.target}(MISSING)"
    print(f"  {src_label} --[{edge.type}]--> {tgt_label}")

node_ids = set(node_map.keys())
dangling = [e for e in output.edges if e.source not in node_ids or e.target not in node_ids]
self_loops = [e for e in output.edges if e.source == e.target]
root_as_source = [e for e in output.edges if e.source == output.root_id]
connected = {output.root_id} | {e.source for e in output.edges} | {e.target for e in output.edges}
isolated = sorted(node_ids - connected)

print("\n--- Quick Checks ---")
print(f"Dangling edges: {len(dangling)}")
print(f"Self loops: {len(self_loops)}")
print(f"Edges leaving root_id: {len(root_as_source)}")
print(f"Has cycle: {has_cycle(node_ids, output.edges)}")
print(f"Isolated nodes: {isolated}")
print(f"Saved draft JSON to: {OUT_PATH}")