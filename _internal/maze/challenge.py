"""Score a three-observation shared memory without changing the workshop runs."""

from functools import lru_cache
from types import SimpleNamespace
from typing import Literal

import numpy as np
from pydantic import BaseModel, Field

from . import cohort, fork_lab, memory
from .checks import check_eligibility
from .kernel import Kernel
from .presentation import image_url
from .workshop_evaluate import OUTCOMES, capture_frame, place
from .workshop_world import WorkshopWorld

SLOTS = 3
BASES = {"practice": 300, "final": 61000}


class Strategy(BaseModel):
    round: Literal["practice", "final"] = "practice"
    policy: Literal["extension", "baseline", "saved"] = "extension"
    keep: Literal["all", "warnings"] = "all"
    duplicate: float = Field(default=1.0, ge=0.0, le=1.0)
    threshold: float = Field(default=0.95, ge=0.90, le=1.0)


@lru_cache(maxsize=2)
def donor_pool(base):
    # Everyone draws from the same reference donors, regardless of their edits.
    with Kernel() as kernel:
        donors = cohort.simulate(
            kernel,
            WorkshopWorld(),
            "personal",
            range(base, base + cohort.SIZE),
            memory,
            None,
        )
    return sorted(
        (episode for donor in donors for episode in donor["episodes"]),
        key=lambda e: (e.point.payload["observed_at_ms"], e.point.id),
    )


def draft(pool, strategy):
    selected = []
    for episode in pool:
        outcome = episode.point.payload["outcome"]
        if strategy.keep == "warnings" and outcome == "open":
            continue
        if any(
            other.point.payload["outcome"] == outcome
            and np.dot(other.point.vector["view"], episode.point.vector["view"])
            >= strategy.duplicate
            for other in selected
        ):
            continue
        selected.append(episode)
        if len(selected) == SLOTS:
            break
    return selected


def practice_forks(result):
    forks = []
    for number, decision in enumerate(result["decisions"], start=1):
        candidates = decision.get("candidates", ())
        if len(candidates) != 2:
            continue
        openings = []
        for side, index in enumerate(candidates):
            view = decision["views"][index]
            hit = (
                view["selected"] if view["applied"] else next(iter(view["hits"]), None)
            )
            openings.append(
                {
                    "snapshot": view["snapshot"],
                    "source": hit["payload"]["source_fly"] if hit else None,
                    "outcome": hit["payload"]["outcome"] if hit else None,
                    "score": hit["score"] if hit else None,
                    "hz": decision["decision_input"][side],
                }
            )
        forks.append(
            {
                "number": number,
                "time": decision["capture_time"],
                "openings": openings,
                "turn": ("left", "right")[candidates.index(decision["choice"])],
            }
        )
    return forks


def play(strategy, backend):
    check_eligibility(backend, "shared")
    base = BASES[strategy.round]
    decision = backend.decide
    if strategy.policy != "extension":
        strategy = strategy.model_copy(
            update={"keep": "all", "duplicate": 0.92, "threshold": 0.90}
        )
        if strategy.policy == "baseline":
            decision = lambda hits: None
        else:
            policy = memory.decide if backend is memory else backend.race_policy
            fork_lab.check_policy(policy)

            def decision(hits):
                chosen = policy(hits)
                if chosen is not None and not any(
                    chosen is h and h.payload["outcome"] in ("returned", "dead_end")
                    for h in hits
                ):
                    raise ValueError("Return a warning from these hits, or None.")
                return chosen

    pool = donor_pool(base)
    selected = draft(pool, strategy)

    def recall(*args, **kwargs):
        return [
            hit
            for hit in backend.recall(*args, **kwargs)
            if hit.score >= strategy.threshold
        ]

    tuned = SimpleNamespace(remember=backend.remember, recall=recall, decide=decision)
    world = WorkshopWorld()
    with Kernel() as kernel:
        results = cohort.simulate(
            kernel,
            world,
            "shared",
            range(base, base + cohort.SIZE),
            tuned,
            None,
            selected,
        )
    totals = cohort.totals(results)
    false_exclusions = sum(
        OUTCOMES[place(world, capture_frame(result, decision), view)] == "open"
        for result in results
        for decision in result["decisions"]
        for view in decision["views"]
        if view["applied"]
    )
    return {
        **totals,
        "false_exclusions": false_exclusions,
        "mean_path": sum(r["summary"]["path"] for r in results) / len(results),
        "seeds": [r["seed"] for r in results],
        "pool_size": len(pool),
        "strategy": strategy.model_dump(),
        "slots": [
            {
                "source": e.point.payload["source_fly"],
                "outcome": e.point.payload["outcome"],
                "image": image_url(e.image),
                "snapshot": e.point.payload["snapshot"],
            }
            for e in selected
        ],
        "flies": [
            {
                "fly": r["owner"],
                "forks": practice_forks(r) if strategy.round == "practice" else [],
                "exit": r["summary"]["exit"],
                "time_ms": r["summary"]["time_ms"],
            }
            for r in results
        ],
    }
