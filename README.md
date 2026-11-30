# Give a fly a memory

Help a fly recognize a maze opening, then let another fly use what it learned.

## Run

```sh
git clone https://github.com/qdrant-labs/fly-memory.git
cd fly-memory
```

| Windows | macOS or Linux |
| --- | --- |
| `py start.py` | `python3 start.py` |

If needed, try `python start.py`. The launcher installs the tools and opens your browser. Leave the terminal running.

Select **No memory**. Follow A2 or A6 and note whether it exits. Keep this group for both builds.

### Personal memory

Open [memory.py](memory.py). Implement the task yourself or paste it into your coding assistant.

```text
Use the pinned Qdrant Edge Python SDK (qdrant-edge-py==0.8.0, import qdrant_edge). The shard runs locally in this process.
Edit only remember(shard, point) and recall(shard, vector, scope) in memory.py.
Upsert the supplied completed observation as-is. Keep the existing decision policy.
Search the named view vector using cosine similarity of at least 0.90.
Return up to 10 best hits with payloads and apply the supplied compatibility and owner filter.
Save the file. Use the same Python command as setup to run start.py --check personal.
```

Save and return to the workshop tab. A notice confirms the edit. The current replay stays in place. Select **Personal memory**. Compare the same fly. Open **Replay memory** to see the visit that changed its input.

### Shared memory

Open [pipeline.py](pipeline.py). Give a newcomer access to earlier flies’ observations.

```text
Use the pinned Qdrant Edge Python SDK (qdrant-edge-py==0.8.0, import qdrant_edge). The shard runs locally in this process.
Edit only scope(world, protocol, fly, shared=False) in pipeline.py.
Require the same world and protocol in both modes. Require the current owner in personal mode.
Exclude the current owner in shared mode. The shared search uses the published pool of completed A observations.
Save the file. Use the same Python command as setup to run start.py --check shared.
```

Select **Shared memory**. Follow B4 and open **Test B4’s scope**. Switch from **Personal** to **Shared**. Which earlier visit explains its turn?

### Explore the code

[Brain inputs and steering](fly_brain.py) · [View encoder](_internal/maze/vision.py) · [Eight-fly simulation](_internal/maze/cohort.py) · [Local server](_internal/maze/server.py) · [Model credits](_internal/brain/data/NOTICE.md)

[Held-out results](_maintainer/evaluation-summary.md) · [Presenter guide](_maintainer/presenter.md)
