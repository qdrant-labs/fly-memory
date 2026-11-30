from types import SimpleNamespace

from _internal.maze.challenge import Strategy, draft, practice_forks


def test_three_slots_keep_distinct_evidence_and_preserve_conflicting_outcomes():
    def episode(outcome, vector):
        point = SimpleNamespace(payload={"outcome": outcome}, vector={"view": vector})
        return SimpleNamespace(point=point)

    opening = episode("open", [1, 0])
    warning = episode("returned", [1, 0])
    repeat = episode("returned", [0.96, 0.28])
    wall = episode("dead_end", [1, 0])
    other = episode("returned", [0, 1])
    pool = [opening, warning, repeat, wall, other]
    assert draft(pool, Strategy(duplicate=0.95)) == [opening, warning, wall]
    assert draft(pool, Strategy(keep="warnings", duplicate=0.95)) == [
        warning,
        wall,
        other,
    ]
    assert draft(pool, Strategy(keep="warnings", duplicate=0.99)) == [
        warning,
        repeat,
        wall,
    ]


def test_fork_comparison_uses_neural_side_order_and_applied_evidence():
    top = {"score": 0.99, "payload": {"source_fly": "A2", "outcome": "open"}}
    used = {"score": 0.98, "payload": {"source_fly": "A3", "outcome": "dead_end"}}
    left = {"snapshot": "L", "hits": [top, used], "selected": used, "applied": True}
    right = {"snapshot": "R", "hits": [], "selected": None, "applied": False}
    decision = {
        "candidates": [1, 0],
        "choice": 0,
        "views": [right, left],
        "capture_time": 800,
        "decision_input": [0, 30],
    }
    (fork,) = practice_forks({"decisions": [decision]})
    assert fork["turn"] == "right"
    assert [view["source"] for view in fork["openings"]] == ["A3", None]
    assert [view["hz"] for view in fork["openings"]] == [0, 30]


def test_offline_challenge_covers_every_selectable_strategy():
    import json
    from itertools import product
    from pathlib import Path

    path = Path(__file__).parents[1] / "maze/static/recorded-scores.js"
    data = path.read_text(encoding="utf-8").removeprefix("window.RECORDED_SCORES=")
    runs = json.loads(data.removesuffix(";"))
    fields = ("round", "keep", "duplicate", "threshold")
    combinations = set(
        product(("practice", "final"), ("all", "warnings"), (1, 0.92), (0.95, 0.995))
    )
    assert len(runs) == len(combinations)
    assert {
        tuple(run["strategy"][key] for key in fields) for run in runs
    } == combinations
    for run in runs:
        assert len(run["flies"]) == 8
        assert sum(fly["exit"] for fly in run["flies"]) == run["exited"]
