"""Replay B4's original queries against completed, recorded donor observations."""

import json
from html import escape
from pathlib import Path
from tempfile import TemporaryDirectory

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


def page(backend, shared):
    rows = query(backend, shared)
    cards = []
    for side, view, hits in zip(("Left", "Right"), fixture()["views"], rows):
        items = "".join(
            f"<li>{escape(h.payload['source_fly'])} · {escape(h.payload['outcome'])} · {h.score:.4f}</li>"
            for h in hits
        )
        cards.append(
            f"<section><h2>{side} opening</h2><img src='{view['image_url']}' alt='{side} opening, original capture'><p>{len(hits)} matches</p><ol>{items}</ol></section>"
        )
    scope = "Shared" if shared else "Personal"
    return f"""<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>B4's first fork</title><link rel="stylesheet" href="/static/fork.css"><main><a href="/">Workshop</a><h1>B4's first fork</h1><p>Recorded views. Live Qdrant queries. Predict what changes when B4 can read another fly's memories.</p><nav><a href="/fork">Personal</a> · <a href="/fork?shared=true">Shared</a></nav><h2>{scope} scope</h2><div id="slots">{"".join(cards)}</div></main></html>"""
