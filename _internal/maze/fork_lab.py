"""Replay B4's original queries against completed, recorded donor observations."""

import json
from html import escape
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

from qdrant_edge import Distance, EdgeConfig, EdgeShard, EdgeVectorParams, Point

from . import memory
from .workshop_world import WorkshopWorld


def fixture():
    return json.loads(Path(__file__).with_name("b4.json").read_text())


def query(backend, shared):
    data = fixture()
    with TemporaryDirectory() as tmp:
        shard = EdgeShard.create(
            tmp,
            EdgeConfig(
                vectors={"view": EdgeVectorParams(size=192, distance=Distance.Cosine)}
            ),
        )
        try:
            for record in data["records"]:
                backend.remember(
                    shard,
                    Point(
                        int(record["id"]), {"view": record["vector"]}, record["payload"]
                    ),
                )
            return [
                list(
                    backend.recall(
                        shard,
                        v["vector"],
                        WorkshopWorld.id,
                        owner="B4",
                        protocol=memory.PROTOCOL,
                        exclude_fly="B4" if shared else None,
                    )
                )
                for v in data["views"]
            ]
        finally:
            shard.close()


def page(backend, shared, apply_policy=False):
    rows = query(backend, shared)
    cards = []
    for side, view, hits in zip(("Left", "Right"), fixture()["views"], rows):
        items = "".join(
            f"<li>{escape(h.payload['source_fly'])} · {escape(h.payload['outcome'])} · {h.score:.4f}</li>"
            for h in hits
        )
        action = ""
        if apply_policy:
            policy = memory.decide if backend is memory else backend.race_policy
            used = policy(hits)
            if used is not None and not any(
                used is h and h.payload["outcome"] in ("returned", "dead_end")
                for h in hits
            ):
                raise ValueError("Return a retrieved warning or None.")
            action = (
                "<p>Policy input: 30 Hz</p>"
                if used is None
                else f"<p>Policy input: 0 Hz · warning from {escape(used.payload['source_fly'])}</p>"
            )
        cards.append(
            f"<section><h2>{side} opening</h2><img src='{view['image_url']}' alt='{side} opening, original capture'><p>{len(hits)} matches</p>{action}<ol>{items}</ol></section>"
        )
    scope = "Shared" if shared else "Personal"
    return f"""<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>B4's first fork</title><link rel="stylesheet" href="/static/challenge.css"><main><a href="/">Workshop</a><h1>B4's first fork</h1><p>Recorded views. Live Qdrant queries. Predict what changes when B4 can read another fly's memories.</p><nav><a href="/fork">Personal</a> · <a href="/fork?shared=true">Shared</a> · <a href="/fork?shared=true&amp;apply_policy=true">Apply my policy</a></nav><h2>{scope} scope</h2><div id="slots">{"".join(cards)}</div></main></html>"""


def check_policy(policy):
    left, right = [
        [SimpleNamespace(**h) for h in v["hits"]] for v in fixture()["views"]
    ]
    warning = left[0]
    opened = right[0]
    for label, hits, should_use in (
        ("empty results", [], False),
        ("open route", right, False),
        ("unopposed warning", [warning], True),
        ("conflicting reports (constructed stress case)", [opened, warning], False),
    ):
        result = policy(hits)
        if (result is not None) != should_use or (
            result is not None and not any(result is h for h in hits)
        ):
            raise ValueError(
                f"Policy failed on {label}. Return a retrieved warning or None."
            )

    # Keep the warning fixed and vary only the rival score in this teaching probe.
    probes = []
    for score in (0.94, 0.98, 1.0):
        rival = SimpleNamespace(**(vars(opened) | {"score": score}))
        result = policy(sorted([rival, warning], key=lambda h: h.score, reverse=True))
        if result is not None and result is not warning:
            raise ValueError(
                "The conflict probe must return the retrieved warning or None."
            )
        probes.append(f"open {score:.2f}: {'suppress' if result else 'keep active'}")
    return f"Fixed warning {warning.score:.4f}; constructed rival scores: " + ", ".join(
        probes
    )
