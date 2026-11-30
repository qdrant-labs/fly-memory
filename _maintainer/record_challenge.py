"""Record a small challenge grid for laptops running the workshop without a server."""

import json
from itertools import product
from pathlib import Path

from _internal.maze import challenge, memory

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "_internal/maze/static/recorded-scores.js"


def main():
    runs = []
    for group, keep, duplicate, threshold in product(
        ("practice", "final"), ("all", "warnings"), (1.0, 0.92), (0.95, 0.995)
    ):
        strategy = challenge.Strategy(
            round=group, keep=keep, duplicate=duplicate, threshold=threshold
        )
        runs.append(challenge.play(strategy, memory))
        print(strategy, runs[-1]["exited"], flush=True)
    temporary = OUTPUT.with_suffix(".tmp")
    temporary.write_text(
        "window.RECORDED_SCORES=" + json.dumps(runs, separators=(",", ":")) + ";",
        encoding="utf-8",
    )
    temporary.replace(OUTPUT)


if __name__ == "__main__":
    main()
