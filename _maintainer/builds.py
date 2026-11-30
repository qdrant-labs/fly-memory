"""The exact code taught on stage. Use it for notes and isolated validation."""

import ast
import inspect
from pathlib import Path

from _internal.maze import memory as reference

ROOT = Path(__file__).resolve().parents[1]

REMEMBER = '''def remember(shard, point):
    """Add the supplied observation to Qdrant."""
    shard.update(UpdateOperation.upsert_points([point]))
'''

RECALL = '''def recall(shard, vector, scope, minimum_score=MIN_SCORE):
    """Search the view vector. Apply the supplied eligibility filter."""
    return shard.query(QueryRequest(
        query=Query.Nearest(vector, using="view"),
        limit=10,
        score_threshold=minimum_score,
        filter=scope,
        with_payload=True,
    ))
'''

SHARED_SCOPE = '''def scope(world, protocol, fly, shared=False):
    """Use compatible observations from the current memory scope."""
    must = [
        FieldCondition("world", match=MatchValue(world)),
        FieldCondition("protocol", match=MatchValue(protocol)),
    ]
    if shared:
        must.append(FieldCondition("source_group", match=MatchValue("A")))
    else:
        must.append(FieldCondition("source_fly", match=MatchValue(fly)))
    return Filter(must=must)
'''


def replace_functions(source, replacements):
    lines = source.splitlines(keepends=True)
    nodes = [
        node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef)
    ]
    for node in reversed(nodes):
        if node.name in replacements:
            lines[node.lineno - 1 : node.end_lineno] = [replacements[node.name]]
    return "".join(lines)


def completed_sources():
    memory = replace_functions(
        (ROOT / "memory.py").read_text(encoding="utf-8-sig"),
        {
            "create_shard": inspect.getsource(reference.create_shard),
            "make_visit": inspect.getsource(reference.make_visit),
            "remember": REMEMBER,
            "recall": RECALL,
        },
    )
    pipeline = replace_functions(
        (ROOT / "pipeline.py").read_text(encoding="utf-8-sig"),
        {
            "scope": SHARED_SCOPE,
            "sensory_input": inspect.getsource(reference.sensory_input),
        },
    )
    return {"memory": memory, "pipeline": pipeline}
