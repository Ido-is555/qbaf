import networkx as nx
from typing import Dict, Any, List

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


def evaluate_qbaf_df_quad(qbaf_data: Dict[str, Any], base_score: float = DEFAULT_BASE_SCORE) -> Dict[str, Any]:
    """
    בונה גרף מכוון ב-NetworkX מתוך מבנה QBAF (תואם 4536-21.json),
    מחשב ציוני עוצמה סופיים לפי DF-QuAD ומחזיר את המודל המועשר.
    """
    G = nx.DiGraph()

    nodes = qbaf_data.get("nodes", [])
    edges = qbaf_data.get("edges", [])

    for node in nodes:
        node_id = node["id"]
        tau = float(node.get("base_score", base_score))
        G.add_node(node_id, base_score=tau)

    for edge in edges:
        src = edge["source"]
        tgt = edge["target"]
        rel_type = edge["type"]  # "support" | "attack"
        if src in G and tgt in G and rel_type in ("support", "attack"):
            G.add_edge(src, tgt, type=rel_type)

    strengths: Dict[str, float] = {n: G.nodes[n]["base_score"] for n in G.nodes}

    if nx.is_directed_acyclic_graph(G):
        # חישוב מדויק בסדר טופולוגי עבור DAG
        for node_id in nx.topological_sort(G):
            att_scores = [
                strengths[pred]
                for pred in G.predecessors(node_id)
                if G[pred][node_id]["type"] == "attack"
            ]
            sup_scores = [
                strengths[pred]
                for pred in G.predecessors(node_id)
                if G[pred][node_id]["type"] == "support"
            ]
            v_att = _aggregate_df_quad(att_scores)
            v_sup = _aggregate_df_quad(sup_scores)
            strengths[node_id] = _combine_df_quad(G.nodes[node_id]["base_score"], v_att, v_sup)
    else:
        # fallback במקרה של מעגלים בפלט LLM: חישוב איטרטיבי עד התכנסות
        for _ in range(100):
            next_strengths = {}
            max_diff = 0.0
            for node_id in G.nodes:
                att_scores = [
                    strengths[pred]
                    for pred in G.predecessors(node_id)
                    if G[pred][node_id]["type"] == "attack"
                ]
                sup_scores = [
                    strengths[pred]
                    for pred in G.predecessors(node_id)
                    if G[pred][node_id]["type"] == "support"
                ]
                v_att = _aggregate_df_quad(att_scores)
                v_sup = _aggregate_df_quad(sup_scores)
                val = _combine_df_quad(G.nodes[node_id]["base_score"], v_att, v_sup)
                next_strengths[node_id] = val
                max_diff = max(max_diff, abs(val - strengths[node_id]))
            strengths = next_strengths
            if max_diff < 1e-6:
                break

    enriched_nodes = []
    for node in nodes:
        nid = node["id"]
        enriched_nodes.append({
            **node,
            "base_score": round(G.nodes[nid]["base_score"], 4),
            "final_score": round(strengths[nid], 4),
        })

    return {
        **qbaf_data,
        "semantics": "DF-QuAD",
        "default_base_score": base_score,
        "is_dag": nx.is_directed_acyclic_graph(G),
        "nodes": enriched_nodes,
        "edges": [
            e for e in edges
            if e["source"] in G and e["target"] in G and e["type"] in ("support", "attack")
        ],
    }