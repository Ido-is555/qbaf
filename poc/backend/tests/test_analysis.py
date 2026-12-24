import copy
import json
from pathlib import Path

import pytest

from qbaf_analysis import GraphError, analyze_qbaf, leaning

EXAMPLES = Path(__file__).resolve().parent.parent / "examples"
SAMPLE = json.loads((EXAMPLES / "sample_input.json").read_text(encoding="utf-8"))
TEXT = (EXAMPLES / "sample_ruling.txt").read_text(encoding="utf-8")


def graph(nodes, edges, **extra):
    sides = {"p": "plaintiff", "d": "defendant", "c": "court", "u": None}
    return {"nodes": [{"id": i, "side": sides[s]} for i, s in nodes],
            "edges": [dict(zip(("source", "target", "type"), e)) for e in edges], **extra}


def codes(result):
    return [i["code"] for i in result["summary"]["issues"]]


def scores(result):
    return {n["id"]: n["final_score"] for n in result["qbaf"]["nodes"]}


# ---------- the sample case, worked out by hand ----------

def test_sample_uniform():
    r = analyze_qbaf(SAMPLE, TEXT)
    # a2: support .5 and attack .5 cancel. a4, a7: attacked, .25 each.
    # a1: support .5, attacks 1 - .75*.75 = .4375, so .5 + .5*.0625
    assert scores(r) == {"a1": .5312, "a2": .5, "a3": .5, "a4": .25, "a5": .5, "a6": .5, "a7": .25, "a8": .5}
    s = r["summary"]
    assert s["leaning"] == "undecided"
    assert s["counts"] == {"claims": 8, "plaintiff": 5, "defendant": 3, "court": 0, "unknown": 0, "support": 2, "attack": 5}
    assert s["issues"] == []


def test_sample_influence():
    s = analyze_qbaf(SAMPLE, TEXT)["summary"]
    got = {r["node_id"]: r["effect"] for r in s["influence"]}
    assert got == pytest.approx({"a2": .25, "a3": .125, "a6": -.125, "a4": -.0938, "a7": -.0938, "a5": .0938, "a8": .0938}, abs=1e-4)
    assert [r["node_id"] for r in s["top_influential"]] == ["a2", "a3", "a6"]
    assert s["top_influential"][0]["root_strength_without"] == pytest.approx(.2812, abs=1e-4)
    assert s["top_influential"][0]["flips_leaning"] is True
    assert s["top_is_tied"] is False


def test_sample_unclear_claims():
    s = analyze_qbaf(SAMPLE, TEXT)["summary"]
    # a1 (.5312) and a2 (.5) have both support and attack; the quote of a8 is not in the ruling, on purpose
    assert [(u["node_id"], u["reasons"]) for u in s["unclear"]] == [
        ("a1", ["balanced"]), ("a2", ["balanced"]), ("a8", ["quote_not_found"])]


def test_sample_levels():
    # a2 = .5 + .5*(.7-.3) = .7, a4 = .5*.3 = .15, a7 = .3*.5 = .15
    # a1: .5 + .5*(.7 - (1 - .85*.85)) = .71125
    r = analyze_qbaf(SAMPLE, TEXT, weights="levels")
    assert scores(r)["a1"] == pytest.approx(.7112, abs=1e-4)
    c = r["summary"]["weights"]["comparison"]
    assert c["uniform"]["leaning"] == "undecided" and c["levels"]["leaning"] == "plaintiff" and c["leaning_changed"]


def test_sample_response_file_is_current():
    saved = json.loads((EXAMPLES / "sample_response.json").read_text(encoding="utf-8"))
    assert saved == json.loads(json.dumps(analyze_qbaf(SAMPLE, TEXT)))


# ---------- approval step ----------

def test_removed_claims_leave_no_trace():
    r = analyze_qbaf(SAMPLE, TEXT, removed_ids=["a7"])
    assert "a7" not in scores(r)
    # a8 attacked only a7
    assert codes(r) == ["disconnected"]
    assert r["summary"]["root_strength"] == pytest.approx(.625)


def test_evaluating_a_result_again_changes_nothing():
    first = analyze_qbaf(SAMPLE, TEXT)
    assert analyze_qbaf(first["qbaf"], TEXT) == first
    assert analyze_qbaf(first["qbaf"]) == first  # the quote check survives without the text


def test_dropped_edges_are_still_reported_the_second_time():
    raw = graph([("a1", "p"), ("a2", "d")], [("a2", "a1", "attack"), ("a9", "a1", "support")], root_id="a1")
    first = analyze_qbaf(raw)
    again = analyze_qbaf(first["qbaf"])
    assert codes(first) == codes(again) == ["missing_node"]


def test_side_corrected_by_the_user_wins():
    raw = {"nodes": [{"id": "a1", "side": "defendant", "speaker_he": "התובע"}], "edges": []}
    assert analyze_qbaf(raw)["qbaf"]["nodes"][0]["side"] == "defendant"


def test_issues_field_of_the_wrong_type():
    assert codes(analyze_qbaf(graph(TWO, [("a2", "a1", "support")], root_id="a1", issues=3))) == []


def test_root_cannot_be_removed():
    with pytest.raises(GraphError):
        analyze_qbaf(SAMPLE, removed_ids=["a1"])


def test_input_is_not_modified():
    raw = copy.deepcopy(SAMPLE)
    analyze_qbaf(raw, TEXT)
    assert raw == SAMPLE


# ---------- bad extractor output ----------

TWO = [("a1", "p"), ("a2", "p")]


@pytest.mark.parametrize("edges, code, root", [
    ([("a2", "a9", "support")], "missing_node", .5),
    ([("a2", "a1", None)], "bad_edge_type", .5),
    ([("a2", "a1", "relates")], "bad_edge_type", .5),
    ([("a1", "a1", "attack")], "self_loop", .5),
    ([("a2", "a1", "support"), ("a2", "a1", "attack")], "conflicting_edge", .5),
    ([("a1", "a2", "support")], "edge_from_root", .5),
    ([("a2", "a1", "attack")], "same_side_attack", .25),
])
def test_bad_edges(edges, code, root):
    r = analyze_qbaf(graph(TWO, edges, root_id="a1"))
    assert code in codes(r)
    assert r["summary"]["root_strength"] == root


@pytest.mark.parametrize("kind", ["Support", " SUPPORTS ", "תמיכה"])
def test_type_spelling(kind):
    r = analyze_qbaf(graph(TWO, [("a2", "a1", kind)], root_id="a1"))
    assert scores(r)["a1"] == .75 and codes(r) == []


def test_repeated_edge_counts_once():
    r = analyze_qbaf(graph(TWO, [("a2", "a1", "support")] * 2, root_id="a1"))
    assert scores(r)["a1"] == .75 and len(r["qbaf"]["edges"]) == 1


@pytest.mark.parametrize("bad", [None, "high", 1.7, -1, float("nan"), True])
def test_bad_base_score(bad):
    r = analyze_qbaf({"root_id": "a1", "nodes": [{"id": "a1", "side": "plaintiff", "base_score": bad}], "edges": []}, weights="given")
    assert scores(r) == {"a1": .5} and codes(r) == ["invalid_base_score"]


def test_bad_nodes():
    r = analyze_qbaf({"root_id": 1, "nodes": [{"id": 1, "side": "תובע"}, {"id": "1"}, {"claim_he": "x"}, "text"], "edges": None})
    assert codes(r) == ["duplicate_node", "bad_node", "bad_node"]
    assert r["summary"]["root_id"] == "1"


@pytest.mark.parametrize("raw", [None, [], {}, {"nodes": []}, {"nodes": [{}]}, {"nodes": [{"id": "a"}], "edges": {}}])
def test_not_a_graph(raw):
    with pytest.raises(GraphError):
        analyze_qbaf(raw)


def test_root_is_guessed_and_reported():
    r = analyze_qbaf(graph([("a2", "p"), ("a1", "p"), ("a3", "d")], [("a2", "a1", "support"), ("a3", "a1", "attack")]))
    assert r["summary"]["root_id"] == "a1" and codes(r) == ["root_guessed"]


def test_court_claim_is_reported():
    raw = {"root_id": "a1", "nodes": [{"id": "a1", "side": "plaintiff"}, {"id": "a2", "speaker_he": "בית המשפט העליון"}],
           "edges": [{"source": "a2", "target": "a1", "type": "support"}]}
    assert codes(analyze_qbaf(raw)) == ["court_claim"]


def test_cycle_is_reported():
    r = analyze_qbaf(graph([("a1", "p"), ("a2", "p"), ("a3", "d")],
                           [("a2", "a1", "support"), ("a2", "a3", "attack"), ("a3", "a2", "attack")], root_id="a1"))
    assert codes(r) == ["cycle"] and r["summary"]["converged"] is True


# ---------- quotes and leaning ----------

@pytest.mark.parametrize("quote, status", [
    ("סטה מנתיבו", "found"), ("סטה\n  מנתיבו", "found"), ('"הנתבע”', "found"), ("לא כתוב כאן", "not_found"), ("", "missing"),
])
def test_quote_status(quote, status):
    text = 'לפי “הנתבע"\u200f  הרכב סטה  מנתיבו.'
    ev = analyze_qbaf({"nodes": [{"id": "a", "evidence": {"quote_he": quote}}]}, text)["qbaf"]["nodes"][0]["evidence"]
    assert ev["quote_status"] == status
    if quote.startswith("סטה"):
        assert text[ev["start"]:ev["end"]] == "סטה  מנתיבו"


@pytest.mark.parametrize("strength, side, expected", [
    (.55, "plaintiff", "plaintiff"), (.5499, "plaintiff", "undecided"), (.45, "plaintiff", "defendant"),
    (.4501, "plaintiff", "undecided"), (.8, "defendant", "defendant"), (.2, "defendant", "plaintiff"),
])
def test_leaning(strength, side, expected):
    assert leaning(strength, side) == expected
