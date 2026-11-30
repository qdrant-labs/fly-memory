"""One recorded A6 query against one completed visit, using the participant's code."""

import json
from contextlib import closing
from html import escape
from pathlib import Path
from tempfile import TemporaryDirectory


def recorded_query(backend, minimum_score):
    data = json.loads(Path(__file__).with_name("a6.json").read_text())
    visit = data["visit"]
    observed = visit["payload"]
    with (
        TemporaryDirectory() as directory,
        closing(backend.create_shard(directory)) as shard,
    ):
        point = backend.make_visit(int(visit["id"]), visit["vector"], observed)
        backend.remember(shard, point)
        hits = backend.recall(
            shard,
            data["query"]["vector"],
            observed["world"],
            owner=observed["source_fly"],
            protocol=observed["protocol"],
            minimum_score=minimum_score,
        )
        return data, list(hits)


def layout(body):
    return f"""<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>A6’s visit</title><link rel="stylesheet" href="/static/fork.css"><main>{body}</main></html>"""


def error_page(detail):
    return layout(
        f"<h1>Finish the first experiment in memory.py.</h1><p>{escape(detail)}</p><p>Save the file and reload this page.</p>"
    )


def page(data, hits, threshold):
    result = "<p>0 matches</p>"
    if hits:
        hit = hits[0]
        result = f"<p>{escape(str(hit.payload['source_fly']))} · {escape(str(hit.payload['outcome']))} · cosine {hit.score:.3f}</p>"
    return layout(f"""
<h1>Would you keep this visit?</h1>
<div id="slots">
<section><h2>Current opening</h2><img alt="A6’s current opening" src="{data["query"]["image_url"]}"></section>
<section><h2>Stored visit</h2><img alt="A6’s earlier opening" src="{data["visit"]["image_url"]}"></section>
</div>
<p>Minimum cosine: <a href="/visit">0.90</a> · <a href="/visit?strict=true">0.98</a></p>
<h2>Results at {threshold:.2f}</h2>{result}""")
