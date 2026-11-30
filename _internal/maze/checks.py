"""Check the saved build through real Qdrant queries and neural navigation."""

from math import sqrt
from pathlib import Path
from tempfile import TemporaryDirectory

from qdrant_edge import Distance, EdgeConfig, EdgeShard, EdgeVectorParams, Point

from . import fork_lab, learner, memory
from .kernel import Kernel
from .simulation import run
from .workshop_world import WorkshopWorld


def check_eligibility(backend, stage):
    """Exercise scope, threshold, result limit, and payload against real records."""
    vector = [1.0] + [0.0] * 191
    records = [
        (1, WorkshopWorld.id, memory.PROTOCOL, "A"),
        (2, WorkshopWorld.id, memory.PROTOCOL, "B"),
        (3, "another-world", memory.PROTOCOL, "A"),
        (4, WorkshopWorld.id, "another-protocol", "A"),
        (5, "another-world", memory.PROTOCOL, "B"),
        (6, WorkshopWorld.id, "another-protocol", "B"),
        (7, WorkshopWorld.id, memory.PROTOCOL, "C"),
    ]
    with TemporaryDirectory() as directory:
        location = Path(directory) / "eligibility"
        location.mkdir()
        shard = EdgeShard.create(
            str(location),
            EdgeConfig(
                vectors={"view": EdgeVectorParams(size=192, distance=Distance.Cosine)}
            ),
        )
        try:
            for identifier, world, protocol, source in records:
                backend.remember(
                    shard,
                    Point(
                        identifier,
                        {"view": vector},
                        {
                            "world": world,
                            "protocol": protocol,
                            "source_fly": source,
                            "outcome": "returned",
                        },
                    ),
                )
            hits = backend.recall(
                shard, vector, WorkshopWorld.id, protocol=memory.PROTOCOL, owner="A"
            )
            if {int(hit.id) for hit in hits} != {1}:
                raise ValueError(
                    "Personal eligibility failed. recall() must require matching world, "
                    "protocol, and this fly's source."
                )
            if stage == "shared":
                hits = backend.recall(
                    shard,
                    vector,
                    WorkshopWorld.id,
                    protocol=memory.PROTOCOL,
                    owner="B",
                    exclude_fly="B",
                )
                if {int(hit.id) for hit in hits} != {1, 7}:
                    raise ValueError(
                        "Shared eligibility failed. scope() must require matching world "
                        "and protocol, and exclude this fly."
                    )
            _check_retrieval(backend, shard, vector)
        finally:
            shard.close()


def _check_retrieval(backend, shard, query):
    payload = {
        "world": WorkshopWorld.id,
        "protocol": memory.PROTOCOL,
        "source_fly": "D",
        "outcome": "returned",
    }

    def remember(identifier, cosine):
        # The query is the first unit vector, so its cosine is this first component.
        vector = [cosine, sqrt(1 - cosine**2)] + [0.0] * (len(query) - 2)
        backend.remember(shard, Point(identifier, {"view": vector}, payload))

    def recall_ids():
        hits = backend.recall(
            shard, query, WorkshopWorld.id, protocol=memory.PROTOCOL, owner="D"
        )
        if any(hit.payload != payload for hit in hits):
            raise ValueError(
                "Recall payload failed. Set with_payload=True in recall()."
            )
        return [int(hit.id) for hit in hits]

    remember(8, 0.901)
    remember(9, 0.899)
    identifiers = recall_ids()
    if 9 in identifiers or 8 not in identifiers:
        raise ValueError(
            "Recall threshold failed. Use score_threshold=0.90 to keep the 0.901 "
            "match and exclude the 0.899 match."
        )

    # Add 11 matches stronger than point 8, with increasing cosine scores.
    stronger_matches = list(range(10, 21))
    for offset, identifier in enumerate(stronger_matches):
        remember(identifier, 0.91 + offset * 0.008)
    if recall_ids() != stronger_matches[-10:][::-1]:
        raise ValueError(
            "Recall limit or ranking failed. Return the 10 nearest view matches "
            "in descending score order."
        )


def check(stage, reference=False):
    backend = memory if reference else learner.load()
    if stage == "policy":
        probe = fork_lab.check_policy(
            memory.decide if reference else backend.race_policy
        )
        return (
            "Policy passed on empty, open, adverse, and conflicting evidence.\n" + probe
        )
    check_eligibility(backend, stage)
    if stage == "shared":
        for shared, expected in ((False, [0, 0]), (True, [6, 8])):
            rows = fork_lab.query(backend, shared)
            if list(map(len, rows)) != expected:
                raise ValueError(
                    "B4 scope failed. Inspect the owner and compatibility filters."
                )
        return "Shared memory passed. B4 personal: 0/0 hits. Shared: 6/8 hits."
    return "Personal memory passed."


def check_navigation(stage, reference=False):
    backend = memory if reference else learner.load()
    with Kernel() as kernel, TemporaryDirectory() as directory:
        world = WorkshopWorld()
        location = Path(directory) / "memory"
        location.mkdir()
        shard = EdgeShard.create(
            str(location),
            EdgeConfig(
                vectors={"view": EdgeVectorParams(size=192, distance=Distance.Cosine)}
            ),
        )
        try:
            personal = run(
                kernel,
                world,
                seed=305,
                mode="personal",
                duration=65,
                backend=backend,
                shard=shard,
            )
            if not personal["summary"]["exit"] or personal["summary"]["returns"] != 1:
                raise ValueError(
                    "The fly did not use its own completed circuit. Check remember() and recall()."
                )
            _check_applied_source(personal, "A")
            if stage == "personal":
                return "Personal memory passed."
            shared = run(
                kernel,
                world,
                seed=305,
                mode="shared",
                history=personal["episodes"],
                duration=65,
                backend=backend,
                shard=shard,
            )
            if not shared["summary"]["exit"] or shared["summary"]["returns"] != 0:
                raise ValueError(
                    "Shared memory did not retrieve Fly A's experience. Check pipeline.scope()."
                )
            _check_applied_source(shared, "A")
            return "Shared memory passed."
        finally:
            shard.close()


def _check_applied_source(result, expected_source):
    sources = {
        view["selected"]["payload"]["source_fly"]
        for decision in result["decisions"]
        for view in decision["views"]
        if view["applied"]
    }
    if sources != {expected_source}:
        raise ValueError(
            f"The run must apply observed evidence from fly {expected_source}."
        )
