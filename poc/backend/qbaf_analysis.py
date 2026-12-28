"""
From extractor output to an evaluated QBAF and the data for the summary screen.

    analyze_qbaf(raw, source_text) -> {"qbaf": ..., "summary": ...}

Steps: clean and validate the graph, set base scores, compute DF-QuAD strengths,
measure how much each claim moves the root claim, and collect what a person
should look at again. Nothing is dropped silently: every change to the
extractor's output appears in `issues`.

Edges point from a claim to the claim it supports or attacks, so influence flows
towards the root claim. Field names are documented in CONTRACT.md.
"""
import math
import unicodedata
from typing import Any, Dict, List, Optional, Tuple

import networkx as nx

from qbaf_engine import DEFAULT_BASE_SCORE, compute_strengths

# Leaning thresholds, also used for claims that are not clear-cut (AN03, AN07).
LEAN_PLAINTIFF = 0.55
LEAN_DEFENDANT = 0.45

# PROVISIONAL: the team has not agreed on these values yet.
STRENGTH_LEVELS = {"weak": 0.3, "medium": 0.5, "strong": 0.7}

WEIGHT_MODES = ("uniform", "levels", "given")
TOP_INFLUENTIAL = 3
MIN_EFFECT = 1e-4  # smaller changes disappear in the 4-digit scores we return

_TYPES = {
    "support": "support", "supports": "support", "תמיכה": "support", "תומך": "support",
    "attack": "attack", "attacks": "attack", "תקיפה": "attack", "תוקף": "attack",
}
_LEVELS = {
    "weak": "weak", "חלש": "weak", "חלשה": "weak",
    "medium": "medium", "בינוני": "medium", "בינונית": "medium",
    "strong": "strong", "חזק": "strong", "חזקה": "strong",
}
_SIDES = {
    "plaintiff": "plaintiff", "תובע": "plaintiff", "תובעת": "plaintiff",
    "תובעים": "plaintiff", "תביעה": "plaintiff",
    "defendant": "defendant", "נתבע": "defendant", "נתבעת": "defendant",
    "נתבעים": "defendant", "הגנה": "defendant",
    "court": "court", "שופט": "court", "שופטת": "court",
}
_LEAN_HE = {"plaintiff": "נטייה לתובע", "defendant": "נטייה לנתבע", "undecided": "המאזן אינו מכריע"}

# Issues about data that is no longer in the graph. They are carried over when an
# already cleaned graph is evaluated again, otherwise they would be lost.
_CARRIED = {
    "bad_node", "duplicate_node", "bad_edge", "missing_node", "bad_edge_type",
    "self_loop", "conflicting_edge", "invalid_base_score",
}


class GraphError(ValueError):
    """The input cannot be turned into a graph at all."""


def _issue(code: str, severity: str, message: str, node_ids=(), edge: Optional[dict] = None) -> dict:
    out = {"code": code, "severity": severity, "message_he": message, "node_ids": list(node_ids)}
    if edge is not None:
        out["edge"] = {k: edge.get(k) for k in ("source", "target", "type")}
    return out


def _id(value: Any) -> str:
    return "" if value is None or isinstance(value, (bool, dict, list)) else str(value).strip()


def _score(value: Any) -> Optional[float]:
    """A number in [0, 1], or None."""
    if isinstance(value, bool):
        return None
    try:
        x = float(value)
    except (TypeError, ValueError):
        return None
    return x if math.isfinite(x) and 0.0 <= x <= 1.0 else None


def _side(node: dict) -> str:
    """plaintiff | defendant | court | unknown, from `side`, or from `speaker_he`."""
    for value in (node.get("side"), node.get("speaker_he")):
        text = str(value or "").strip().lower()
        if "בית המשפט" in text or "בית משפט" in text:
            return "court"
        for word in text.split():
            hit = _SIDES.get(word) or (_SIDES.get(word[1:]) if word[0] == "ה" else None)
            if hit:
                return hit
    return "unknown"


# ---------- cleaning ----------

def clean_graph(raw: Any, removed_ids=()) -> Tuple[List[dict], List[dict], List[dict]]:
    """Returns (nodes, edges, issues). Nodes and edges are copies."""
    if not isinstance(raw, dict) or not isinstance(raw.get("nodes"), list):
        raise GraphError("הפלט אינו גרף תקין: חסרה רשימת טענות (nodes).")
    raw_edges = raw.get("edges") if raw.get("edges") is not None else []
    if not isinstance(raw_edges, list):
        raise GraphError("הפלט אינו גרף תקין: הקשרים (edges) אינם רשימה.")

    removed = {_id(i) for i in removed_ids}
    issues: List[dict] = []
    nodes: Dict[str, dict] = {}

    for item in raw["nodes"]:
        nid = _id(item.get("id")) if isinstance(item, dict) else ""
        if not nid:
            issues.append(_issue("bad_node", "error", "טענה בלי מזהה הוסרה מהגרף."))
            continue
        if nid in removed:
            continue
        if nid in nodes:
            issues.append(_issue("duplicate_node", "error",
                                 f"המזהה {nid} מופיע ביותר מטענה אחת. נשמרה הראשונה.", [nid]))
            continue
        node = {**item, "id": nid, "side": _side(item)}
        if "base_score" in item:
            score = _score(item["base_score"])
            if score is None:
                issues.append(_issue("invalid_base_score", "warning",
                                     f"ציון הבסיס של {nid} אינו מספר בין 0 ל-1. הוחלף ב-{DEFAULT_BASE_SCORE}.", [nid]))
                score = DEFAULT_BASE_SCORE
            node["base_score"] = score
        nodes[nid] = node

    if not nodes:
        raise GraphError("לא נשארו טענות לחישוב.")

    pairs: Dict[Tuple[str, str], dict] = {}
    conflicting = set()
    for item in raw_edges:
        if not isinstance(item, dict):
            issues.append(_issue("bad_edge", "error", "קשר שאינו במבנה הנדרש הוסר מהגרף."))
            continue
        src, tgt = _id(item.get("source")), _id(item.get("target"))
        if src in removed or tgt in removed:
            continue
        edge = {**item, "source": src, "target": tgt}
        missing = [i or "(ריק)" for i in (src, tgt) if i not in nodes]
        if missing:
            issues.append(_issue("missing_node", "error",
                                 f"קשר לטענה שלא קיימת ({', '.join(missing)}) הוסר מהגרף.",
                                 [i for i in (src, tgt) if i in nodes], edge))
            continue
        rel = _TYPES.get(str(item.get("type") or "").strip().lower())
        if rel is None:
            issues.append(_issue("bad_edge_type", "error",
                                 f"הקשר {src} אל {tgt} הוסר: הסוג שלו אינו תמיכה או תקיפה.", [src, tgt], edge))
            continue
        edge["type"] = rel
        if src == tgt:
            issues.append(_issue("self_loop", "error", f"קשר של {src} אל עצמה הוסר מהגרף.", [src], edge))
            continue
        known = pairs.get((src, tgt))
        if known is None:
            edge["id"] = f"{src}->{tgt}"
            pairs[(src, tgt)] = edge
        elif known["type"] != rel and (src, tgt) not in conflicting:
            conflicting.add((src, tgt))
            issues.append(_issue("conflicting_edge", "error",
                                 f"{src} מסומנת גם כתומכת וגם כתוקפת את {tgt}. הקשר לא נכלל בחישוב.", [src, tgt]))

    edges = [e for key, e in pairs.items() if key not in conflicting]
    return list(nodes.values()), edges, issues


def _graph(nodes: List[dict], edges: List[dict]) -> nx.DiGraph:
    g = nx.DiGraph()
    g.add_nodes_from(n["id"] for n in nodes)
    g.add_edges_from((e["source"], e["target"]) for e in edges)
    return g


def find_root(raw: dict, nodes: List[dict], edges: List[dict], removed_ids=()) -> Tuple[str, List[dict]]:
    """The central claim: `root_id` if given, otherwise the claim most others lead to."""
    given = _id(raw.get("root_id"))
    if given and given in {_id(i) for i in removed_ids}:
        raise GraphError("אי אפשר למחוק את הטענה המרכזית.")
    g = _graph(nodes, edges)
    if given in g:
        return given, []

    sinks = [n["id"] for n in nodes if g.out_degree(n["id"]) == 0]
    reach = {i: len(nx.ancestors(g, i)) for i in (sinks or g.nodes)}
    root = max(reach, key=reach.get)  # first one wins a tie
    if given:
        text = f"הטענה המרכזית שצוינה ({given}) לא קיימת. נבחרה {root}."
    else:
        text = f"לא צוינה טענה מרכזית (root_id). נבחרה {root}."
    alone = len(sinks) == 1 and not given
    return root, [_issue("root_guessed", "warning" if alone else "error", text + " כדאי לוודא.", [root])]


def check_structure(root: str, nodes: List[dict], edges: List[dict]) -> List[dict]:
    """Things that do not stop the computation but are probably extraction mistakes."""
    issues = []
    g = _graph(nodes, edges)
    side = {n["id"]: n["side"] for n in nodes}

    for e in edges:
        s, t = e["source"], e["target"]
        if s == root:
            issues.append(_issue("edge_from_root", "error",
                                 f"קשר יוצא מהטענה המרכזית אל {t}. ייתכן שהכיוון שלו הפוך.", [s, t], e))
        elif "unknown" not in (side[s], side[t]) and "court" not in (side[s], side[t]):
            if e["type"] == "attack" and side[s] == side[t]:
                issues.append(_issue("same_side_attack", "warning",
                                     f"{s} תוקפת את {t}, ושתיהן של אותו צד.", [s, t], e))
            elif e["type"] == "support" and side[s] != side[t]:
                issues.append(_issue("cross_side_support", "warning",
                                     f"{s} תומכת ב-{t} של הצד השני.", [s, t], e))

    connected = nx.ancestors(g, root) | {root}
    for n in nodes:
        nid = n["id"]
        if nid not in connected:
            issues.append(_issue("disconnected", "warning",
                                 f"{nid} לא מחוברת לטענה המרכזית, ולכן לא משפיעה על התוצאה.", [nid]))
        if n["side"] == "court":
            issues.append(_issue("court_claim", "error",
                                 f"{nid} מיוחסת לבית המשפט. ייתכן שההכרעה דלפה לחילוץ.", [nid]))
        elif n["side"] == "unknown":
            issues.append(_issue("unknown_side", "warning", f"לא ידוע איזה צד העלה את {nid}.", [nid]))
    if not nx.is_directed_acyclic_graph(g):
        issues.append(_issue("cycle", "warning", "יש מעגל בגרף, ולכן העוצמות חושבו בקירוב."))
    return issues


# ---------- quotes ----------

_SAME = {"“": '"', "”": '"', "„": '"', "״": '"', "‘": "'", "’": "'", "׳": "'", "–": "-", "—": "-", "־": "-"}


def _flatten(text: str) -> Tuple[str, List[int]]:
    """Text without vowel marks, direction marks and spacing differences, plus the original index of each character."""
    chars, index = [], []
    for i, ch in enumerate(text):
        if ch.isspace():
            if chars and chars[-1] != " ":
                chars.append(" ")
                index.append(i)
        elif unicodedata.category(ch) not in ("Mn", "Cf"):
            chars.append(_SAME.get(ch, ch))
            index.append(i)
    return "".join(chars), index


def locate_quotes(nodes: List[dict], source_text: Optional[str]) -> None:
    """
    Sets evidence.quote_status, and start/end when the quote is in the source.
    Without a source text the result of an earlier check is kept.
    """
    flat, index = _flatten(source_text) if source_text else ("", [])
    for n in nodes:
        ev = dict(n["evidence"]) if isinstance(n.get("evidence"), dict) else {}
        quote = _flatten(str(ev.get("quote_he") or ""))[0].strip()
        if not quote:
            # Manually annotated cases may point to a paragraph instead of quoting it.
            ev["quote_status"] = "not_checked" if ev.get("paragraph_id") else "missing"
        elif not flat:
            if ev.get("quote_status") not in ("found", "not_found"):
                ev["quote_status"] = "not_checked"
        else:
            ev.pop("start", None)
            ev.pop("end", None)
            at = flat.find(quote)
            ev["quote_status"] = "found" if at >= 0 else "not_found"
            if at >= 0:
                ev["start"], ev["end"] = index[at], index[at + len(quote) - 1] + 1
        n["evidence"] = ev


# ---------- weights ----------

def base_scores(nodes: List[dict], root: str, mode: str) -> Dict[str, float]:
    """
    uniform: 0.5 for every claim, the experimental baseline.
    levels:  by `strength_level`; a claim without a level counts as medium, and the
             root stays at 0.5 so that the result comes only from the arguments.
    given:   `base_score` from the input, 0.5 where it is missing.
    """
    if mode == "uniform":
        return {n["id"]: DEFAULT_BASE_SCORE for n in nodes}
    if mode == "levels":
        return {n["id"]: DEFAULT_BASE_SCORE if n["id"] == root
                else STRENGTH_LEVELS[_level(n) or "medium"] for n in nodes}
    if mode == "given":
        return {n["id"]: n.get("base_score", DEFAULT_BASE_SCORE) for n in nodes}
    raise GraphError(f"שיטת משקלים לא מוכרת: {mode}.")


def _level(node: dict) -> Optional[str]:
    return _LEVELS.get(str(node.get("strength_level") or "").strip().lower())


# ---------- results ----------

def leaning(strength: float, root_side: str = "plaintiff") -> str:
    """Which side the model leans to. A strong root favours the side that raised it."""
    s = round(strength, 4)
    if LEAN_DEFENDANT < s < LEAN_PLAINTIFF:
        return "undecided"
    for_root = s >= LEAN_PLAINTIFF
    return "plaintiff" if for_root == (root_side != "defendant") else "defendant"


def influence(base: Dict[str, float], edges: List[dict], root: str, root_side: str) -> List[dict]:
    """Removes each claim in turn. `effect` > 0: the claim strengthens the root claim."""
    full = compute_strengths(base, edges)[0][root]
    before = leaning(full, root_side)
    rows = []
    for nid in base:
        if nid == root:
            continue
        without = compute_strengths(
            {k: v for k, v in base.items() if k != nid},
            [e for e in edges if nid not in (e["source"], e["target"])],
        )[0][root]
        effect = full - without
        if abs(effect) < MIN_EFFECT:
            effect = 0.0
        rows.append({
            "node_id": nid,
            "effect": round(effect, 4),
            "direction": "strengthens" if effect > 0 else "weakens" if effect < 0 else "none",
            "root_strength_without": round(without, 4),
            "flips_leaning": leaning(without, root_side) != before,
        })
    rows.sort(key=lambda r: -abs(r["effect"]))  # stable: ties keep the input order
    return rows


def analyze_qbaf(raw: dict, source_text: Optional[str] = None, weights: str = "uniform", removed_ids=()) -> dict:
    nodes, edges, issues = clean_graph(raw, removed_ids)
    root, root_issues = find_root(raw, nodes, edges, removed_ids)
    ids = {n["id"] for n in nodes}

    earlier = raw.get("issues")
    carried = [i for i in (earlier if isinstance(earlier, list) else [])
               if isinstance(i, dict) and i.get("code") in _CARRIED
               and set(i.get("node_ids") or []) <= ids and i not in issues]
    issues = carried + issues + root_issues + check_structure(root, nodes, edges)

    base = base_scores(nodes, root, weights)
    strengths, is_dag, converged = compute_strengths(base, edges)
    if not converged:
        issues.append(_issue("not_converged", "error", "החישוב לא התייצב בגלל מעגל בגרף, ואין להסתמך על התוצאה."))

    locate_quotes(nodes, source_text)
    root_side = next(n["side"] for n in nodes if n["id"] == root)
    kinds = {i: {e["type"] for e in edges if e["target"] == i} for i in ids}

    unclear = []
    for n in nodes:
        nid = n["id"]
        reasons = []
        if n["evidence"]["quote_status"] in ("missing", "not_found"):
            reasons.append("quote_" + n["evidence"]["quote_status"])
        if len(kinds[nid]) == 2 and LEAN_DEFENDANT <= round(strengths[nid], 4) <= LEAN_PLAINTIFF:
            reasons.append("balanced")
        n["base_score"] = round(base[nid], 4)
        n["final_score"] = round(strengths[nid], 4)
        n["is_root"] = nid == root
        n["unclear_reasons"] = reasons
        if reasons:
            unclear.append({"node_id": nid, "reasons": reasons})

    ranked = influence(base, edges, root, root_side)
    effective = [r for r in ranked if r["effect"]]
    top = effective[:TOP_INFLUENTIAL]
    side = leaning(strengths[root], root_side)

    comparison = None
    if any(_level(n) for n in nodes):
        comparison = {}
        for mode in ("uniform", "levels"):
            value = compute_strengths(base_scores(nodes, root, mode), edges)[0][root]
            comparison[mode] = {"root_strength": round(value, 4), "leaning": leaning(value, root_side)}
        comparison["leaning_changed"] = comparison["uniform"]["leaning"] != comparison["levels"]["leaning"]

    qbaf = {
        **raw, "root_id": root, "semantics": "DF-QuAD", "default_base_score": DEFAULT_BASE_SCORE,
        "weights": weights, "is_dag": is_dag, "converged": converged,
        "nodes": nodes, "edges": edges, "issues": issues,
    }
    summary = {
        "root_id": root,
        "root_strength": round(strengths[root], 4),
        "leaning": side,
        "leaning_he": _LEAN_HE[side],
        "counts": {
            "claims": len(nodes),
            **{s: sum(n["side"] == s for n in nodes) for s in ("plaintiff", "defendant", "court", "unknown")},
            **{t: sum(e["type"] == t for e in edges) for t in ("support", "attack")},
        },
        "top_influential": top,
        # With uniform weights many claims have the same effect, so the cut after three can be arbitrary.
        "top_is_tied": len(effective) > len(top) > 0 and abs(effective[len(top)]["effect"]) == abs(top[-1]["effect"]),
        "influence": ranked,
        "unclear": unclear,
        "issues": issues,
        "weights": {"mode": weights, "comparison": comparison},
        "is_dag": is_dag,
        "converged": converged,
    }
    return {"qbaf": qbaf, "summary": summary}
