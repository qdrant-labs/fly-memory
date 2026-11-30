# Give a fly a memory

Help a fly recognize a maze opening, then let another fly use what it learned.

## Run

```sh
git clone --depth 1 https://github.com/qdrant-labs/fly-memory.git
cd fly-memory
```

| Windows | macOS or Linux |
| --- | --- |
| `py start.py` | `python3 start.py` |

Before the event, add `--prepare` to the start command to download dependencies and check your laptop.

If needed, try `python start.py`. The launcher installs the tools and opens your browser. Leave the terminal running.

Select **No memory**. Follow A6 and keep this group for both hands-on portions. For each check, use the same Python command as setup, for example `py start.py --check personal` on Windows or `python3 start.py --check personal` on macOS and Linux. Save your code before running each check.

### Personal memory

**Hands-on 1 · Give a fly a memory (13 min).** Stay in the IDE for both edits.

**Store and find a visit.** Open [memory.py](memory.py). Use this prompt or implement the four functions yourself:

> Connect memory.py to Qdrant Edge using AGENTS.md. Create a local shard for 192-dimensional cosine vectors named view. Store each completed visit as a point with its view vector and observed payload. Search for the ten nearest views using the supplied scope and minimum_score, and return scored hits with their payloads attached. Fill only the four starter functions.

Run `start.py --check personal` with Python. In the workshop, open **Inspect A6’s visit**. Compare the two images. Predict what will happen if you raise the minimum score from 0.90 to 0.98, then try it.

**Connect the result to the brain.** Open [pipeline.py](pipeline.py).

> Connect the retrieved warning to the fly’s sensory input. Implement only sensory_input(warning): return 30 Hz for no warning and 0 Hz for a warning. The brain chooses the turn.

Predict the two rates at A6’s fork. Run `start.py --check signal` with Python. Compare the measured steering and turn for the same opening with memory off and on. In [fly_brain.py](fly_brain.py), follow the rates into `step` and the steering readout into `select`.

Select **Personal memory** and follow A6. Open **Replay memory** to inspect its turn.

### Shared memory

**Hands-on 2 · Share earlier visits (8 min).** Keep the same shard and search.

> Let the current fly use visits from earlier explorers. Edit only scope in pipeline.py. Keep the world and protocol filters. For personal memory, match `source_fly` to the current fly. For shared memory, match `source_group` to `"A"`, the earlier explorers.

Run `start.py --check shared` with Python. Open **Test B4’s scope** and compare **Personal** with **Shared**. Which side carries a warning? Select **Shared memory**, follow any fly, and inspect its turn. See how many [flies escaped](https://github.com/qdrant-labs/fly-memory/blob/e5d0439203d673ed1ebc5fa10b2f7972832cc714/_maintainer/evaluation-summary.md).

### Explore the code

[View encoder](_internal/maze/vision.py) · [Live simulation](_internal/maze/simulation.py) · [Model credits](_internal/brain/data/NOTICE.md)
