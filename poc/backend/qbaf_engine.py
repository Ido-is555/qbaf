import networkx as nx
from typing import Dict, Any, List, Tuple

DEFAULT_BASE_SCORE = 0.5


def _aggregate_df_quad(scores: List[float]) -> float:
    """פונקציית האגרגציה של DF-QuAD: F(v1..vn) = 1 - prod(1 - vi)"""
    if not scores:
        return 0.0
    product = 1.0
    for s in scores:
        product *= (1.0 - max(0.0, min(1.0, s)))
    return 1.0 - product


def _combine_df_quad(base_score: float, v_att: float, v_sup: float) -> float:
    """פונקציית השילוב של DF-QuAD"""
    if v_att == v_sup:
        return base_score
    if v_att > v_sup:
        return base_score - base_score * abs(v_sup - v_att)
    return base_score + (1.0 - base_score) * abs(v_sup - v_att)


def compute_strengths(base: Dict[str, float], edges: List[Dict[str, Any]]) -> Tuple[Dict[str, float], bool, bool]:
    """
    חישוב עוצמות DF-QuAD. מחזיר (עוצמות, האם הגרף ללא מעגלים, האם החישוב התייצב).
    base: ציון בסיס לכל טענה. edges: קשרים בין טענות שקיימות ב-base, עם type של support או attack.
    """
    G = nx.DiGraph()
    G.add_nodes_from(base)
    incoming: Dict[str, Dict[str, List[str]]] = {n: {"support": [], "attack": []} for n in base}
    for edge in edges:
        G.add_edge(edge["source"], edge["target"])
        incoming[edge["target"]][edge["type"]].append(edge["source"])

    def step(node_id: str, current: Dict[str, float]) -> float:
        v_att = _aggregate_df_quad([current[p] for p in incoming[node_id]["attack"]])
        v_sup = _aggregate_df_quad([current[p] for p in incoming[node_id]["support"]])
        return _combine_df_quad(base[node_id], v_att, v_sup)

    strengths = dict(base)
    if nx.is_directed_acyclic_graph(G):
        # חישוב מדויק בסדר טופולוגי עבור DAG
        for node_id in nx.topological_sort(G):
            strengths[node_id] = step(node_id, strengths)
        return strengths, True, True

    # fallback במקרה של מעגלים בפלט LLM: חישוב איטרטיבי עד התכנסות
    for _ in range(100):
        updated = {n: step(n, strengths) for n in base}
        max_diff = max(abs(updated[n] - strengths[n]) for n in base)
        strengths = updated
        if max_diff < 1e-6:
            return strengths, False, True
    return strengths, False, False
