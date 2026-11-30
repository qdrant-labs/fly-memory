"""Compile saved workshop files on each run. Keep the SDK path identical."""

from pathlib import Path
from types import ModuleType, SimpleNamespace

ROOT = Path(__file__).resolve().parents[2]


def read_module(name):
    path = ROOT / f"{name}.py"
    module = ModuleType(f"workshop_{name}")
    exec(  # noqa: S102
        compile(path.read_text(encoding="utf-8-sig"), str(path), "exec"),
        module.__dict__,
    )
    return module


def load():
    memory, pipeline = read_module("memory"), read_module("pipeline")

    def recall(
        shard,
        vector,
        world,
        shared=False,
        protocol=None,
        owner="A",
        minimum_score=None,
    ):
        if vector is None:
            return []
        scope = pipeline.scope(world, protocol, owner, shared=shared)
        if minimum_score is None:
            return memory.recall(shard, vector, scope)
        return memory.recall(shard, vector, scope, minimum_score)

    return SimpleNamespace(
        create_shard=memory.create_shard,
        make_visit=memory.make_visit,
        fork_inputs=pipeline.fork_inputs,
        remember=memory.remember,
        recall=recall,
        decide=memory.decide,
    )
