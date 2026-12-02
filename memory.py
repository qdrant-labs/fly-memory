"""BUILD 1. Store an observed experience, then search for a similar view."""

from qdrant_edge import (  # noqa: F401
    Distance,
    EdgeConfig,
    EdgeShard,
    EdgeVectorParams,
    Point,
    Query,
    QueryRequest,
    UpdateOperation,
)

MIN_SCORE = 0.90


def create_shard(path):
    """Create a shard with one named 192-dimensional cosine vector, view."""
    view = EdgeVectorParams(size=192, distance=Distance.Cosine)
    return EdgeShard.create(str(path), EdgeConfig(vectors={"view": view}))


def make_visit(identifier, view_vector, observed):
    """Search by appearance. Keep the completed outcome and its source in the payload."""
    return Point(identifier, {"view": view_vector}, observed)


def remember(shard, point):
    """Add the supplied observation to Qdrant."""
    shard.update(UpdateOperation.upsert_points([point]))


def recall(shard, vector, scope, minimum_score=MIN_SCORE):
    """Search the view vector. Apply the supplied eligibility filter."""
    return shard.query(QueryRequest(
        query=Query.Nearest(vector, using="view"),
        limit=10,
        score_threshold=minimum_score,
        filter=scope,
        with_payload=True,
    ))


def decide(hits):
    """Use the top-ranked visit only when every match warns about the opening."""
    for hit in hits:
        if hit.payload["outcome"] not in ("returned", "dead_end"):
            return None
    return hits[0] if hits else None
