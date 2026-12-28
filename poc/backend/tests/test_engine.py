"""DF-QuAD against values worked out by hand from the definition."""
import pytest

from qbaf_engine import compute_strengths

S, A = "support", "attack"


@pytest.mark.parametrize("base, edges, expected", [
    ({"r": .5}, [], .5),
    ({"r": .5, "a": .5}, [("a", "r", S)], .75),                              # .5 + .5*.5
    ({"r": .5, "a": .5}, [("a", "r", A)], .25),                              # .5 - .5*.5
    ({"r": .5, "a": .5, "b": .5}, [("a", "r", S), ("b", "r", A)], .5),       # equal sides cancel out
    ({"r": .5, "a": .5, "b": .5}, [("a", "r", S), ("b", "r", S)], .875),     # F = 1 - .5*.5 = .75
    ({"r": .5, "a": .5, "b": .5, "c": .5}, [("a", "r", S), ("b", "r", S), ("c", "r", A)], .625),
    ({"r": .5, "a": .5, "b": .5}, [("b", "a", A), ("a", "r", S)], .625),     # a drops to .25 first
    ({"r": .4, "a": .8, "b": .3}, [("a", "r", S), ("b", "r", A)], .7),       # .4 + .6*.5
])
def test_by_hand(base, edges, expected):
    strengths, is_dag, converged = compute_strengths(base, [dict(source=s, target=t, type=y) for s, t, y in edges])
    assert strengths["r"] == pytest.approx(expected)
    assert is_dag and converged


def test_cycle_that_settles():
    # Two claims attacking each other: x = .5 - .5x, so x = 1/3
    edges = [dict(source="a", target="b", type=A), dict(source="b", target="a", type=A)]
    strengths, is_dag, converged = compute_strengths({"a": .5, "b": .5}, edges)
    assert strengths["a"] == pytest.approx(1 / 3, abs=1e-5)
    assert (is_dag, converged) == (False, True)


def test_cycle_that_does_not_settle_is_reported():
    edges = [dict(source="a", target="b", type=A), dict(source="b", target="a", type=A)]
    assert compute_strengths({"a": 1.0, "b": 1.0}, edges)[1:] == (False, False)
