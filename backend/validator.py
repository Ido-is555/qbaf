from pydantic import BaseModel, Field
from schemas import Edge, ExtractionOutput, Node

CHAR_FIX_MAP = {
    "\u0639": "\u05e2",
    "\u05f4": '"',
    "\u201c": '"',
    "\u201d": '"',
    "\u05f3": "'",
    "\u2018": "'",
    "\u2019": "'",
    "\u2013": "-",
    "\u2014": "-",
    "\u05be": "-",
}


class ValidationReport(BaseModel):
    total_nodes: int
    exact_quote_matches: int
    whitespace_fixed_quotes: int
    char_fixed_quotes: int = 0
    unmatched_quote_ids: list[str] = Field(default_factory=list)
    root_id_fallback_used: bool = False
    dangling_edges_removed: int = 0
    self_loops_removed: int = 0
    duplicate_edges_removed: int = 0
    root_outgoing_edges_removed: int = 0
    cycle_edges_removed: int = 0
    removed_cycle_edge_labels: list[str] = Field(default_factory=list)
    isolated_nodes: list[str] = Field(default_factory=list)
    disconnected_from_root: list[str] = Field(default_factory=list)


def _normalize_for_match(text: str, map_chars: bool) -> tuple[str, list[int]]:
    norm_chars: list[str] = []
    orig_indices: list[int] = []
    prev_space = False

    for idx, ch in enumerate(text):
        if ch.isspace():
            if not prev_space and norm_chars:
                norm_chars.append(" ")
                orig_indices.append(idx)
            prev_space = True
        else:
            norm_chars.append(CHAR_FIX_MAP.get(ch, ch) if map_chars else ch)
            orig_indices.append(idx)
            prev_space = False

    if norm_chars and norm_chars[-1] == " ":
        norm_chars.pop()
        orig_indices.pop()

    return "".join(norm_chars), orig_indices


def _find_verbatim_slice(quote: str, doc_text: str) -> tuple[str | None, str]:
    if not quote:
        return None, "none"
    if quote in doc_text:
        return quote, "exact"

    for map_chars, fix_kind in ((False, "whitespace"), (True, "char_normalized")):
        norm_doc, orig_indices = _normalize_for_match(doc_text, map_chars=map_chars)
        norm_quote, _ = _normalize_for_match(quote, map_chars=map_chars)
        if not norm_quote:
            return None, "none"

        pos = norm_doc.find(norm_quote)
        if pos != -1:
            start_orig = orig_indices[pos]
            end_orig = orig_indices[pos + len(norm_quote) - 1] + 1
            return doc_text[start_orig:end_orig], fix_kind

    return None, "none"


def _break_cycles(node_ids: set[str], edges: list[Edge]) -> tuple[list[Edge], list[Edge]]:
    adj: dict[str, list[str]] = {nid: [] for nid in node_ids}
    kept: list[Edge] = []
    removed: list[Edge] = []

    def can_reach(start: str, target: str) -> bool:
        visited: set[str] = set()
        stack = [start]
        while stack:
            curr = stack.pop()
            if curr == target:
                return True
            if curr in visited:
                continue
            visited.add(curr)
            stack.extend(adj[curr])
        return False

    for edge in edges:
        if can_reach(edge.target, edge.source):
            removed.append(edge)
        else:
            adj[edge.source].append(edge.target)
            kept.append(edge)

    return kept, removed


def _nodes_disconnected_from_root(
    node_ids: set[str],
    root_id: str,
    edges: list[Edge],
) -> list[str]:
    rev_adj: dict[str, list[str]] = {nid: [] for nid in node_ids}
    for edge in edges:
        rev_adj[edge.target].append(edge.source)

    reachable: set[str] = set()
    stack = [root_id]
    while stack:
        curr = stack.pop()
        if curr in reachable:
            continue
        reachable.add(curr)
        stack.extend(rev_adj[curr])

    return sorted(node_ids - reachable)


def validate_extraction(
    output: ExtractionOutput,
    doc_text: str,
) -> tuple[ExtractionOutput, ValidationReport]:
    cleaned_nodes: list[Node] = []
    exact_matches = 0
    whitespace_fixed = 0
    char_fixed = 0
    unmatched_ids: list[str] = []

    for node in output.nodes:
        raw_quote = node.evidence.quote_he
        repaired, fix_kind = _find_verbatim_slice(raw_quote, doc_text)
        if fix_kind == "exact":
            exact_matches += 1
            cleaned_nodes.append(node)
        elif fix_kind == "whitespace" and repaired is not None:
            whitespace_fixed += 1
            cleaned_nodes.append(
                node.model_copy(
                    update={
                        "evidence": node.evidence.model_copy(
                            update={"quote_he": repaired}
                        )
                    }
                )
            )
        elif fix_kind == "char_normalized" and repaired is not None:
            char_fixed += 1
            cleaned_nodes.append(
                node.model_copy(
                    update={
                        "evidence": node.evidence.model_copy(
                            update={"quote_he": repaired}
                        )
                    }
                )
            )
        else:
            unmatched_ids.append(node.id)
            cleaned_nodes.append(node)

    node_ids = {n.id for n in cleaned_nodes}

    root_id = output.root_id
    root_fallback_used = False
    if root_id not in node_ids:
        root_fallback_used = True
        plaintiff_nodes = [n.id for n in cleaned_nodes if n.side == "plaintiff"]
        root_id = plaintiff_nodes[0] if plaintiff_nodes else cleaned_nodes[0].id

    dangling_removed = 0
    self_loops_removed = 0
    duplicate_removed = 0
    root_outgoing_removed = 0
    seen_pairs: set[tuple[str, str]] = set()
    filtered_edges: list[Edge] = []

    for edge in output.edges:
        if edge.source not in node_ids or edge.target not in node_ids:
            dangling_removed += 1
            continue
        if edge.source == edge.target:
            self_loops_removed += 1
            continue
        if edge.source == root_id:
            root_outgoing_removed += 1
            continue
        pair = (edge.source, edge.target)
        if pair in seen_pairs:
            duplicate_removed += 1
            continue
        seen_pairs.add(pair)
        filtered_edges.append(edge)

    acyclic_edges, cycle_removed_edges = _break_cycles(node_ids, filtered_edges)

    connected_ids = (
        {root_id}
        | {e.source for e in acyclic_edges}
        | {e.target for e in acyclic_edges}
    )
    isolated = sorted(node_ids - connected_ids)
    disconnected = _nodes_disconnected_from_root(node_ids, root_id, acyclic_edges)

    cleaned_output = output.model_copy(
        update={
            "root_id": root_id,
            "nodes": cleaned_nodes,
            "edges": acyclic_edges,
        }
    )

    report = ValidationReport(
        total_nodes=len(cleaned_nodes),
        exact_quote_matches=exact_matches,
        whitespace_fixed_quotes=whitespace_fixed,
        char_fixed_quotes=char_fixed,
        unmatched_quote_ids=unmatched_ids,
        root_id_fallback_used=root_fallback_used,
        dangling_edges_removed=dangling_removed,
        self_loops_removed=self_loops_removed,
        duplicate_edges_removed=duplicate_removed,
        root_outgoing_edges_removed=root_outgoing_removed,
        cycle_edges_removed=len(cycle_removed_edges),
        removed_cycle_edge_labels=[
            f"{e.source} --[{e.type}]--> {e.target}" for e in cycle_removed_edges
        ],
        isolated_nodes=isolated,
        disconnected_from_root=disconnected,
    )
    return cleaned_output, report