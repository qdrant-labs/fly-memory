"""Exercise the attendee checks with valid and invalid Qdrant queries."""

from types import SimpleNamespace

import pytest
from qdrant_edge import FieldCondition, Filter, MatchValue, Query, QueryRequest

from _internal.maze import learner, memory
from _internal.maze.checks import check_eligibility


def test_reference_eligibility_contract():
    check_eligibility(memory, "shared")


@pytest.mark.parametrize(
    "omitted", ["world", "protocol", "source_fly", "source_group", "all"]
)
def test_check_rejects_missing_saved_conditions(monkeypatch, omitted):
    def scope(world, protocol, fly, shared=False):
        fields = {"world": world, "protocol": protocol}
        if shared:
            fields["source_group"] = "A"
        else:
            fields["source_fly"] = fly
        return Filter(
            must=[
                FieldCondition(key, match=MatchValue(value))
                for key, value in fields.items()
                if key != omitted and omitted != "all"
            ]
        )

    def recall(shard, vector, eligibility):
        return shard.query(
            QueryRequest(
                query=Query.Nearest(vector, using="view"),
                limit=10,
                score_threshold=0.90,
                filter=eligibility,
                with_payload=True,
            )
        )

    monkeypatch.setattr(
        learner,
        "read_module",
        lambda name: (
            SimpleNamespace(
                create_shard=memory.create_shard,
                make_visit=memory.make_visit,
                remember=memory.remember,
                recall=recall,
                decide=memory.decide,
            )
            if name == "memory"
            else SimpleNamespace(scope=scope, fork_inputs=memory.fork_inputs)
        ),
    )
    with pytest.raises(ValueError, match="eligibility failed"):
        check_eligibility(learner.load(), "shared")


def test_personal_build_cannot_pass_shared_check():
    def recall(shard, vector, world, shared=False, protocol=None, owner="A"):
        return memory.recall(shard, vector, world, protocol=protocol, owner=owner)

    backend = SimpleNamespace(remember=memory.remember, recall=recall)
    check_eligibility(backend, "personal")
    with pytest.raises(ValueError, match="Shared eligibility failed"):
        check_eligibility(backend, "shared")


@pytest.mark.parametrize(
    ("overrides", "reverse", "error"),
    [
        pytest.param(
            {"score_threshold": None}, False, "threshold failed", id="no-threshold"
        ),
        pytest.param(
            {"score_threshold": 0.898}, False, "threshold failed", id="low-threshold"
        ),
        pytest.param(
            {"score_threshold": 0.902}, False, "threshold failed", id="high-threshold"
        ),
        pytest.param({"limit": 9}, False, "limit or ranking failed", id="low-limit"),
        pytest.param({"limit": 11}, False, "limit or ranking failed", id="high-limit"),
        pytest.param({}, True, "limit or ranking failed", id="reversed-hits"),
        pytest.param({"with_payload": None}, False, "payload failed", id="no-payload"),
    ],
)
def test_check_rejects_invalid_saved_retrieval(monkeypatch, overrides, reverse, error):
    options = {"limit": 10, "score_threshold": 0.90, "with_payload": True} | overrides

    def recall(shard, vector, scope):
        hits = shard.query(
            QueryRequest(
                query=Query.Nearest(vector, using="view"), filter=scope, **options
            )
        )
        return list(reversed(hits)) if reverse else hits

    read_module = learner.read_module
    monkeypatch.setattr(
        learner,
        "read_module",
        lambda name: (
            SimpleNamespace(
                create_shard=memory.create_shard,
                make_visit=memory.make_visit,
                remember=memory.remember,
                recall=recall,
                decide=memory.decide,
            )
            if name == "memory"
            else read_module(name)
        ),
    )
    with pytest.raises(ValueError, match=error):
        check_eligibility(learner.load(), "personal")
