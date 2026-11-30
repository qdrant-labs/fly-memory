# Workshop instructions

Read the README task for the current build. Maintainers should also read CLAUDE.md and any available user-level instructions.

## Qdrant API for these exercises

Use Python 3.12 and the pinned `qdrant-edge-py==0.8.0` package (`from qdrant_edge import ...`). The launcher installs it from `uv.lock`. The exercise passes an embedded Edge shard into your functions. Use its `update` and `query` methods directly. A hosted service, Docker, API key, and the separate `qdrant-client` package are unnecessary.

The named vector is `view`. Use the supplied scope filter and request payloads so the decision rule can read the observed outcome. Keep the dependencies pinned. Change only the functions named in the current build and run its README check against your saved code.

- Build one edits create_shard, make_visit, remember, and recall in `memory.py`. In the same build, edit sensory_input in `pipeline.py`. Build two edits scope in that file. Keep the caller’s minimum_score (default 0.90). Use the personal, signal, and shared checks respectively.
- Keep the brain adapter visible in `fly_brain.py`. Keep plumbing in `_internal/maze/` and `_internal/brain/`.
- Attendees use the presenter's files.
- Keep worlds, initial poses, neural seeds, noise streams, and body parameters fixed across memory comparisons. Sensor input follows the current pose.
- Store directly observed views and completed traversal outcomes with source, times, layout, and encoder/controller protocol.
- Preserve each view snapshot with a content hash. Never encode IDs, global coordinates, hidden topology, or outcomes into its vector.
- Apply writes after all current-cycle decisions. Never publish recalled guesses as observations.
- Keep raw results, selected evidence, applied policy changes, neural activity, and physical movement separate.
- Label live computation, recorded playback, fixed neural wiring, and engineered movement accurately.
- Report exit success, time, path length, detours, collisions, and false exclusions together. Preserve failed controls and declared seeds.
- Use an explicit local option-to-sensory mapping. The neural readout selects fork options and controls every physical turn. Forward motion is engineered.
- Pass the approved ten-seed integrated junction gate before new maze UI or slide work. No hidden route or direct motor fallback is approved.
- Display actual spikes and query results. Label schematic HNSW diagrams explicitly.
- Preserve previous work in `_internal/archive/`.
- Run `uv run pytest`, `uv run ruff check`, and the neural checks after runtime changes.
- Only the root agent edits project code. Review agents remain read-only.
- Do not commit or push without explicit approval.
- Do only what the prompt asks. Do not run tests, checks, linters, or the server unless the prompt asks for them. The workshop server is usually already running. This rule overrides the test and check rules in this file.
