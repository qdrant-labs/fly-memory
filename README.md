# Give a fly a memory

Give a simulated fly a memory on your laptop. First, help it recognize an entrance it visited before. Then let a newcomer use another fly’s observation. You will trace a turn back to the evidence that changed its input.

## Run

Clone the workshop and open the folder in your IDE.

```sh
git clone https://github.com/qdrant-labs/fly-memory.git
cd fly-memory
```

Run the command for your system:

| Windows | macOS or Linux |
| --- | --- |
| `py start.py` | `python3 start.py` |

If your terminal cannot find that command, try `python start.py`.

The launcher downloads uv if needed, sets up the workshop, and opens your browser. Leave the terminal open. Try this once before the event.

If you cannot run the workshop, follow the presenter’s demo.

## Build

Can a fly that times out still teach another fly something useful? Work with a neighbor, or follow both flies on your laptop. One of you follows **A2**, the other **A6**. Start **No memory** and record whether your fly exits. Use the opening group throughout. Each fork stays on screen for three seconds. Select **Pause** to explain it, then **Resume**.

Use each task as a checklist, or copy it into your coding assistant with the workshop folder open. Make the predictions and inspect the replay yourself. Review any edits the assistant makes before launching your build.

### What is the query?

Pair up. A traveler describes a trip, a developer describes a missing function, and a robot sees a scene. For each, name one earlier item that would help. Now try the fly: what can it see before a turn, and what would it need to learn from an earlier visit?

### Personal memory

Predict whether an entrance from a different maze can qualify if it looks identical.

```text
Use the pinned Qdrant Edge Python SDK (qdrant-edge-py==0.8.0, import qdrant_edge). The shard runs locally in this process.
Edit only remember(shard, point) and recall(shard, vector, scope) in memory.py.
Upsert the supplied completed observation as-is. Keep the existing decision policy.
Search the named view vector using cosine similarity of at least 0.90.
Return up to 10 best hits with payloads and apply the supplied compatibility and owner filter.
Save the file. Use the same Python command as setup to run start.py --check personal.
```

Select **Personal memory** and follow the same fly. Click **Replay memory** and inspect the earlier observation. Compare your two outcomes. Would you keep observations from a fly that timed out? Commit to an answer before starting the shared run.

### Shared memory

At B4’s first fork, the best left-view match scores 0.9985 and says `returned`. The best right-view match scores 1.0000 and says `open`. Predict which input changes.

```text
Use the pinned Qdrant Edge Python SDK (qdrant-edge-py==0.8.0, import qdrant_edge). The shard runs locally in this process.
Edit only scope(world, protocol, fly, shared=False) in pipeline.py.
Require the same world and protocol in both modes. Require the current owner in personal mode.
Exclude the current owner in shared mode. The shared search uses the published pool of completed A observations.
Save the file. Use the same Python command as setup to run start.py --check shared.
```

**Why didn’t B4 remember A2’s warning?** Open **Test B4’s scope** and select **Personal**. Both lists are empty. Before editing code, predict which check explains the missing record.

1. **Stored?** Did A2 finish the traversal and observe an outcome? Find its completed visit when you switch to **Shared**.
2. **Eligible?** Compare the two result counts before and after switching scope. The pictures, score threshold, and limit stayed fixed. Which rule kept A2 out?
3. **Ranked high enough?** Read the score of the first left-hand match. In the personal-build slide example, explain why record 105 missed the threshold and why record 103 missed the top two.
4. **Used?** Read the first right-hand match. Predict whether its 1.0000 score should change an input. Test that prediction with **Apply my policy** after build three.

Tell your partner which check explains B4’s empty list and which explains the unchanged right input.

### Build three: write the decision rule

In `memory.py`, implement `race_policy(hits)`. Each hit has a cosine score and an observed outcome. Return an actual retrieved warning to suppress this opening. Return `None` to leave the sensory input active.

```text
Use the pinned Qdrant Edge Python SDK (qdrant-edge-py==0.8.0, import qdrant_edge). The shard runs locally in this process.
Edit only race_policy(hits) in memory.py. Read hit.score and hit.payload["outcome"].
Return a retrieved warning or None. Keep the existing retrieval functions and decide() unchanged.
Use the same Python command as setup to run start.py --check policy.
```

1. Predict the result for an empty list, an open route, and one clear warning.
2. Decide what to do when a similar open route contradicts the warning. Choose how much evidence your rule needs.
3. Save the file. Run `start.py --check policy` with the same Python command as setup. The check varies one rival score while holding the warning fixed. Predict where your policy switches, then compare its three answers.

On the frozen fork, select **Apply my policy**. Inspect the input on each side. Which retrieved record justifies it?

For the reference fly, select **Shared memory**, choose **B4**, then **Replay memory**. Predict the input before selecting **Reveal the turn**. Trace the used warning with **Replay earlier visit**. This replay shows the reference consumer. Your own rule drives the race.

### Race your policy

1. Select **Score challenge**. Run **Baseline**: the flies search, and both inputs stay active.
2. Select **My saved race_policy**. Run the same eight practice flies with the same three memories. Inspect **What changed at the fork?**
3. Revise one rule and save. Predict whether it helps. Repeat practice, then submit your saved policy for the final eight.
4. Report exits, total time, and one decision you can explain. **Extension** lets you explore retention separately.

Most exits wins. Total simulated time breaks ties, with each timeout costing 65 seconds. A qualifying run has zero collisions and zero false exclusions. A false exclusion means a warning suppressed an open route.

### Take it back to your agent

Finish this sentence: “My agent should retrieve ___ when it sees ___. I’ll know that helped if ___.” Ask your partner for one similar result that would be wrong to use. Use these questions to sharpen your test:

1. What request should your agent handle better? How does it handle that request today?
2. Which earlier observation could help? Name one similar record the caller must never receive.
3. What will you measure on fresh tasks? Include one harmful outcome.
4. What result would make you turn shared memory off?

Swap tests. Pick one change: the user loses access, the encoder changes, or the collection grows tenfold. What breaks first?

For a failing test, a coding agent can search earlier error output, restrict the search to a compatible repository and revision, and inspect the command that produced the error. The next action might be to reproduce the failure. A support assistant can search earlier symptoms, restrict results to the same product version, and use a verified resolution to choose its next diagnostic question. In each case, decide what evidence would justify the action and what outcome would tell you it helped.

The app runs eight flies with matched seeds and uses Qdrant Edge for retrieval. Open `fly_brain.py` to see how the app maps sensory input and reads neural steering. The neural readout selects visible openings and controls every turn. The app supplies perception and forward movement. See the [model and data notices](_internal/brain/data/NOTICE.md).

See the [presenter guide](_maintainer/presenter.md) for the completed reference and [evaluation](_maintainer/evaluation-summary.md) for the held-out results.
