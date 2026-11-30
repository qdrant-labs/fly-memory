"""Completed retrieval functions for rehearsal and matched evaluation runs."""

from qdrant_edge import (
    Distance,
    EdgeConfig,
    EdgeShard,
    EdgeVectorParams,
    FieldCondition,
    Filter,
    MatchValue,
    Point,
    Query,
    QueryRequest,
    UpdateOperation,
)

PROTOCOL = "maze-texture192-neural-choice-v1"
MIN_SCORE = 0.90


def create_shard(path):
    """Create the local store for captured opening views."""
    view = EdgeVectorParams(size=192, distance=Distance.Cosine)
    return EdgeShard.create(str(path), EdgeConfig(vectors={"view": view}))


def make_visit(identifier, view_vector, observed):
    """Search by appearance. Keep the completed outcome and its source in the payload."""
    return Point(identifier, {"view": view_vector}, observed)


def sensory_input(warning):
    """Return the input rate in Hz for one opening."""
    if warning is None:
        return 30.0
    return 0.0


def fork_inputs(left_warning, right_warning):
    return sensory_input(left_warning), sensory_input(right_warning)


def remember(shard, point):
    shard.update(UpdateOperation.upsert_points([point]))


def recall(
    shard,
    vector,
    world,
    shared=False,
    protocol=PROTOCOL,
    owner="A",
    minimum_score=MIN_SCORE,
):
    if vector is None:
        return []
    return shard.query(
        QueryRequest(
            query=Query.Nearest(vector, using="view"),
            limit=10,
            score_threshold=minimum_score,
            filter=Filter(
                must=[
                    FieldCondition("world", match=MatchValue(world)),
                    FieldCondition("protocol", match=MatchValue(protocol)),
                    FieldCondition("source_group", match=MatchValue("A"))
                    if shared
                    else FieldCondition("source_fly", match=MatchValue(owner)),
                ]
            ),
            with_payload=True,
        )
    )


def decide(hits):
    """Use the top-ranked visit only when every match warns about the opening."""
    for hit in hits:
        if hit.payload["outcome"] not in ("returned", "dead_end"):
            return None
    return hits[0] if hits else None
