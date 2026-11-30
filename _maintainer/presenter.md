# Present the workshop

[Google Slides](https://docs.google.com/presentation/d/1aj-Nia6P6c8aZw6a_gu1u8tqcZn0tQ2mNLOttiZOWCI/edit) · [Repository](https://github.com/qdrant-labs/fly-memory)

**60 minutes, including three for questions.** Each pair builds retrieval, changes sensory input, shares observations, and designs a release test for an agent they use.

## Prepare

Share the Git repository before the event. Ask attendees to clone it, run the README launch command, and check for **Your code**. Anyone who cannot run it can watch your demo.

Rehearse with `uv run run.py --solution`. Stop that server before the coding session. Present from the [live Google Slides deck](https://docs.google.com/presentation/d/1aj-Nia6P6c8aZw6a_gu1u8tqcZn0tQ2mNLOttiZOWCI/edit).

Show the opening QR before the session. Have attendees open the starter and `memory.py` on their laptops.

## Run of show

| Minutes | Slides | What attendees do |
| --- | --- | --- |
| 0–8 | 1–6 | Ask whether one fly can help another escape. Show how a help query retrieves ranked articles. Compare an explicit shopping query with an implicit feed query. Show the robot retrieving a snack station before the collage. |
| 8–13 | 7–8 | Run the baseline. Follow A2 and A6. Explain the fixed brain wiring. |
| 13–22 | 9–14 | Choose the record, compare encoders, inspect cosine ranking and a cutoff, then trace the Edge shard. |
| 22–29 | 15 | Build one. Create the shard, store A6’s completed visit, and run the same query at 0.90 and 0.98. |
| 29–37 | 16 | Build two. Predict both inputs, implement sensory_input, and compare two measured neural turns. Run Personal memory before sharing. |
| 37–40 | 17–18 | Ask what a newcomer could learn. Connect B4’s empty memory with a teammate’s past CI incident. |
| 40–48 | 19–20 | Build three. Change scope, compare personal and shared results, then predict B4’s turn before replaying it. |
| 48–54 | 21–22 | Reveal exits. Ask where attendees could use the same connection in their own apps. |
| 54–57 | 23 | Revisit the opening robot example. Decide whether to trust another robot’s last sighting. |
| 57–60 | 24 | Hear an attendee’s proposed use and take questions. End the presentation here. |
| Reference | 25–27 | Use these slides for questions about eligible visits, ranking, or complete benchmark results. |

If time is tight, show one matched A6 turn and one B4 query. Skip the second fly and the release discussion. If an assistant is still writing, show the presenter’s completed run and continue.

Pair neighbors. One follows A2 and one follows A6. Solo attendees can switch flies in the same run. Each records exit or timeout before and after the personal build. A2 exits in 53.84 s without memory, then times out at 65 s with personal memory. A6 times out without memory, then exits in 53.86 s with personal memory. Give partners 20 seconds to reconcile what they saw. Ask whether they would publish a completed traversal from A2. Capture a vote before slide 20.

Use the three tasks in the [README](../README.md#personal-memory). They can write the edits directly or give the same task to their coding assistant. Everyone predicts the result and inspects the replay. Show the reference if a check is still failing one minute before the next run.

During sharing, ask which repository and revision make an earlier failed command relevant to a teammate. Close by asking what evidence an agent should save, who can retrieve it, and how a result should inform its next action.

Start each stage with the current run alone. Ask what evidence the fly can access now. Enable **Compare** only after someone predicts a difference.

## Make ownership clear

| Mode | Starting experience | What can change the choice? |
| --- | --- | --- |
| No memory | No experience enters searchable memory. | Balanced input lets the brain explore. |
| Personal memory | Each A fly starts empty. | Each A fly retrieves only its own completed observations. |
| Shared memory | Each B fly starts without its own observations. | Each B fly can retrieve the completed A group’s observations. |

The opening No memory demo supplies no records to Personal memory. **Run again resets each A fly’s searchable memory.** Shared B flies read all completed A observations. B flies cannot read other B flies from this group. The gray path replays the selected fly’s earlier matched run.

## Build one: search a completed visit

Open memory.py alongside the README. Have someone identify the part that is available at capture time and the part that must wait until traversal is complete. Create a local shard with a named cosine vector. Construct a point from its ID, observed view vector, and payload. Upsert it and query with the caller’s scope, minimum score, limit of ten, and payloads.

Run the personal check. Open **Inspect A6’s visit**. The current opening retrieves the stored visit at 0.90. Ask for a prediction before selecting 0.98. The query, shard contents, and scope stay fixed. A6’s 0.976 match disappears. Change back to 0.90. A coding assistant can type the SDK calls; the attendee should make both predictions.

## Build two: change sensory input

Open pipeline.py. Implement sensory_input: 30 Hz with no selected warning, 0 Hz with a warning. The supplied fork_inputs function applies it independently to both openings. In fly_brain.py, show exactly where step sends those two rates into the model and where select reads neural steering. A zero readout makes no choice.

Run the signal check. It recomputes both trials on the same seed, reconstructs the same query image, and reads each measured neural decision. With no memory the rates are 30/30 Hz and A6 turns left. With memory they are 0/30 Hz and it turns right. Ask what part of this loop would run a diagnostic command in a coding agent.

Run Personal memory. Select A6 and open Replay memory. A6 sees the opening at 22.88 s and turns at 23.08 s. Select A2 to compare outcomes. Keep this completed A group for the next experiment.

## Build three: share completed observations

Ask "Whose observations can B4 retrieve at its first fork?" Explain that the shared pool contains only completed A observations. The shared filter selects source_group A. A visit from another B fly would still be ineligible.

The frozen fork isolates retrieval. The rehearsal reran B4’s exact two first-fork queries against the 38 published observations in Qdrant Edge. With B4’s own source required, both views return zero hits. With the shared source rule, the same vectors return six and eight hits. World, protocol, threshold, and limit stay fixed. Ask attendees what changed in the request. The counts explain availability. The next replay shows which evidence the consumer applied.

Replace `scope` in `pipeline.py`.

```python
def scope(world, protocol, fly, shared=False):
    """Use compatible observations from the current memory scope."""
    must = [
        FieldCondition("world", match=MatchValue(world)),
        FieldCondition("protocol", match=MatchValue(protocol)),
    ]
    if shared:
        must.append(FieldCondition("source_group", match=MatchValue("A")))
    else:
        must.append(FieldCondition("source_fly", match=MatchValue(fly)))
    return Filter(must=must)
```

```sh
uv run run.py --check shared
```

Before starting Shared memory, show slide 20 or read its two clues aloud. Each opening has its own query. The left view’s top match is `returned` at 0.9985. The right view’s top match is `open` at 1.0000. Each pair commits to which input changes. The replay names both donors. Ask which observation changes an input.

Save, run the shared check, select **Shared memory**, and choose **B4**. Click **Replay memory**. At 4.26 s read the two labels on the maze. Ask which opening carries a warning. Click **Reveal the turn**, then open **Inspect evidence**. Let pairs find both rows themselves. Ask each pair to complete this sentence: “The left query retrieved ___ from fly ___. That outcome changed ___ to ___ Hz. The right query retrieved ___, so ___.” Ask them to point to both rows. The right view’s top hit comes from A4. Its `open` outcome leaves that channel at 30 Hz. The left channel receives 0 Hz. The neural readout selects the right opening. Select **Replay earlier visit**. Trace A2’s earlier route to its START crossing. Select **Return to fork** to land on B4’s original neural decision. Resume playback. B4 exits in 19.38 s in the opening group.

Ask the attendee who followed A2 to explain how a fly that timed out could help B4. Its entrance capture at 4.16 s and START crossing at 19.48 s constitute a completed observation. The later timeout does not erase it. A2 supplied evidence at this fork. Other records and later choices also contributed to B4’s run. Invite one pair that revised its prediction to explain which field changed their minds. Allow 45 seconds. Give the remaining shared-demo time to a second case. Assign pairs different B flies or let them choose. Use the fork arrows to inspect any computed decision. Ask for two contrasting examples: a source whose evidence changed an input, and a retrieved record that left its input active. Select **Replay memory** to pause at B4’s first memory, then click **Next fork** twice. Ask for a second prediction before revealing the choice. B4’s third fork at 16.10 s uses A3’s dead-end observation and receives 30/0 Hz. Across this opening shared group, memory changes the left input 16 times and the right input eight times. The presenter uses B4 as the worked example. Other pairs report their own source, outcome, and action.

Return to the failed coding session. A teammate might reuse an observed error for the same repository and revision. A guessed cause belongs outside the record of confirmed outcomes. Ask for one observation the room would keep from a failed run. Show the complete held-out results on appendix slide 27. During the closing discussion, reuse the sentence for a support assistant. The current symptom retrieves similar cases from the same product version. A verified resolution supports asking a diagnostic question. Measure whether the customer’s issue is resolved. Give pairs 30 seconds to finish: “When my agent sees ___, it should search ___, restrict results to ___, and use the observed outcome to decide ___.” Ask for one example where the agent should abstain and one measure of success.

## Compare the outcomes

Keep all eight opening-group results visible while explaining one turn. Then compare the 16 held-out attempts on slide 21. Personal memory increased exits from **5/16 to 9/16** and reduced START returns from **28 to 17**. Dead ends rose from **9 to 14**. Ask which measure got worse, then read the time, path length, collisions, and false exclusions alongside exits. [Held-out evaluation](evaluation-summary.md)

## Rehearsal evidence

Attendees may use any coding assistant. Have them open the repository so the assistant can read AGENTS.md. The launcher and three checks use the same pinned SDK.

## Controls and recovery

The opening group uses eight declared seeds, **300–307**. A6/B6 is selected first. The benchmark slide reports 16 fresh seeds, **50000–50015**.

**New group** samples eight new seeds. Personal and Shared retain those seeds. Reload the page to restore the opening group. Some no-memory flies find the exit by chance.

Select a numbered fly to inspect its brain and retrieval. The large counter shows the group’s exits. A green line under a fly means it exited. Pink means its time expired.

Every marker is a fly. The larger fly with a halo is selected. Thumbnails align with the maze. The L and R outlines mark the left and right opening captures from the fly’s pose. Query and stored views keep their distinct captured positions.

Show the two opening views on the main screen. Open **Inspect evidence** for the query and stored image, source, **Matches**, **Cosine**, and **Search · ms**. At each fork, the two views and input rates stay on screen for three seconds. Playback resumes automatically. Select **Pause** for a longer explanation. Between forks the panels clear. Use the arrows to revisit a decision.

Cosine measures visual similarity. It is not a success probability. Search time measures the local Qdrant call. It excludes encoding and neural computation. **Inspect evidence** shows ranked records and raw data.

Press **R** to run the selected mode. Press **Space** to pause. Use **1**, **2**, and **3** to select stages in order. The speed button cycles through 2×, 1×, and 4× display speed. The display continues through memory events. Pause manually or select Replay memory to explain a match.

Each click streams all eight independent brains and actual Qdrant queries on one simulation clock. Movement, captured views, completed observations, and spikes arrive during computation. The flies do not interact physically. The screen states **Live computation**, then **Computed now** when computation ends. The display advances only through computed frames.

If a build fails, read the displayed error and run its `--check` command. Use the reference implementation in _maintainer/builds.py and _internal/maze/memory.py for recovery. Restart with `--solution` when you need to skip coding.

## Explain the boundary

The neural readout selects fork options and controls turns. The application supplies the option mapping and forward movement. Retrieval changes input to fixed wiring. No memory means no external episodic retrieval. Neural and controller state still evolve.

`returned` means a START crossing. `dead_end` means a terminal wall. `open` means another junction or the exit.

See [evaluation](evaluation-summary.md), [model notices](../_internal/brain/data/NOTICE.md), and [slide notes](slides.json) for definitions, evidence, and sources.

## Apply it to your agent, minutes 50–54

Ask one pair to name a record their app could store, what could retrieve it, and which action could use the result. Hear one answer. Use the remaining time to finish the shared run. When the room is short on time, skip this discussion and close with the fleet example.

**Optional discussion, if time permits.** Trade trials with another pair. Ask what would change with a revoked permission, a new encoder, or ten times as many records. Ask which trace would distinguish a slow search from slow encoding or action execution. Time the whole request and its stages under representative filters and concurrent writes. The fly app displays local query-call time. Its tiny shard provides no production latency estimate.

Simon Hearne pairs production decisions with reproducible measurements. Borrow that teaching method here. Each pair should leave with a baseline, a failure case, an outcome, and a rollback decision. [Vector Search in Production](https://simonhearne.com/2026/vector-search-production/)
