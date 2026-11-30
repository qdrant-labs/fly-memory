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
    raise NotImplementedError("Implement create_shard() in memory.py.")


def make_visit(identifier, view_vector, observed):
    """Search by appearance. Keep the completed outcome and its source in the payload."""
    raise NotImplementedError("Implement make_visit() in memory.py.")


def remember(shard, point):
    """Add the supplied observation to Qdrant."""
    raise NotImplementedError("Implement remember() in memory.py.")


def recall(shard, vector, scope, minimum_score=MIN_SCORE):
    """Search the view vector. Apply the supplied eligibility filter."""
    raise NotImplementedError("Implement recall() in memory.py.")


def decide(hits):
    """Use the top-ranked visit only when every match warns about the opening."""
    for hit in hits:
        if hit.payload["outcome"] not in ("returned", "dead_end"):
            return None
    return hits[0] if hits else None
