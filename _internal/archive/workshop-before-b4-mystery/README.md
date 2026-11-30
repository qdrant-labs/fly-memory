# Give a fly a memory

Give a simulated fly a memory on your laptop. First, help it recognize an entrance it visited before. Then let a newcomer use another fly’s observation. You will trace a turn back to the evidence that changed its input.

## Run

Set up before the session. Use Git, uv, Python 3.12, and Node.js 22.18 or later. Run these commands in Terminal, PowerShell, or your Linux shell.

```sh
git clone --depth 1 https://github.com/Dylancouzon/fly-memory.git
cd fly-memory
uv sync --locked
uv run run.py --preflight
uv run run.py
```

Run preflight from the workshop folder before launch. Open http://127.0.0.1:8766 and confirm **Your code**. Leave the server running and open a second terminal in the same folder for the checks.

The pinned Qdrant Edge release provides a Windows x64 wheel. On Windows ARM64, use an ARM64 Linux distribution in WSL 2 if available. Install the tools and run the commands inside WSL. A compatible Linux wheel is available.

## Build

Start with **No memory** and select **A6**. Watch what it sees at the fork and what it discovers after taking an opening.

Use each task as a checklist, or copy it into your coding assistant with the workshop folder open. Make the predictions and inspect the replay yourself. Review any edits the assistant makes before launching your build.

### Personal memory

Predict whether an entrance from a different maze can qualify if it looks identical.

```text
Edit only remember(shard, point) and recall(shard, vector, scope) in memory.py.
Upsert the supplied completed observation as-is. Keep the existing decision policy.
Search the named view vector using cosine similarity of at least 0.90.
Return up to 10 best hits with payloads and apply the supplied compatibility and owner filter.
Save the file and run uv run run.py --check personal without --solution.
```

Select **Personal memory** and choose **A6**. Click **Replay memory** when it appears. Compare the current and stored views. Use **Inspect evidence** to find the source, outcome, and cosine score. Compare the sensory input and neural turn at that fork.

### Shared memory

Predict which sources **B6** can retrieve before it has visited the fork.

```text
Edit only scope(world, protocol, fly, shared=False) in pipeline.py.
Require the same world and protocol in both modes. Require the current owner in personal mode.
Exclude the current owner in shared mode. The shared search uses the published pool of completed A observations.
Save the file and run uv run run.py --check shared without --solution.
```

Select **Shared memory** and choose **B6**. Click **Replay memory** when it appears. Use **Inspect evidence** to find the A fly that supplied the applied record at B6's first fork. Check which hit changed the input and which channel stayed active.

The app runs eight flies with matched seeds and uses Qdrant Edge for retrieval. Open `fly_brain.py` to see how the app maps sensory input and reads neural steering. The neural readout selects visible openings and controls every turn. The app supplies perception and forward movement. See the [model and data notices](_internal/brain/data/NOTICE.md).

See the [presenter guide](_maintainer/presenter.md) for the completed reference and [evaluation](_maintainer/evaluation-summary.md) for the held-out results.
