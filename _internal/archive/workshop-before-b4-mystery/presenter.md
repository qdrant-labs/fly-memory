# Present the workshop

[Google Slides](https://docs.google.com/presentation/d/1aj-Nia6P6c8aZw6a_gu1u8tqcZn0tQ2mNLOttiZOWCI/edit) · [PDF](slides.pdf) · [Repository](https://github.com/Dylancouzon/fly-memory) · [ZIP fallback](https://drive.google.com/file/d/1OQzqriEYKj4KyG4AuuVJOAPegMhSYkqY/view)

**40 minutes plus five for questions.** Attendees make two small edits, run their saved code, and explain one turn from evidence.

## Prepare

Ask attendees to follow the README setup before the session. Run `uv run run.py --preflight` from the workshop folder before launching. Open http://127.0.0.1:8766 and confirm **Your code**. Keep a second terminal in the same folder for checks. [Setup and Windows guidance](../README.md#run)

Rehearse with `uv run run.py --solution`. Stop that server before the coding session. Keep `slides.pdf` and `fly-memory-offline.html` ready.

Show the opening QR before the session. Have attendees open the starter and `memory.py` on their laptops. Keep the ZIP as a fallback.

## Run of show

| Minutes | Slides | What attendees do |
| --- | --- | --- |
| 0–4 | 1–2 | Start No memory. Follow A6 into a fork. Identify what the app supplies and what the fixed brain controls. |
| 4–7 | 3–4 | Trace the entrance capture to the START crossing. Identify when the outcome becomes observable and where it belongs in the point. |
| 7–9 | 5 | Predict whether an identical view from another world qualifies. Start `remember` by hand or give the whole personal task to a coding assistant. |
| 9–16 | 6–8 | Implement `recall` or review the assistant's changes as each query argument comes up. Check the saved code and start Personal memory. |
| 16–22 | 9–10 | Replay A6's match and inspect the source, outcome, input, and turn. Predict what happens when evidence conflicts. |
| 22–25 | 11–12 | Predict which completed observations B6 can retrieve. Match the shared pool to the teammate's confirmed setup command. |
| 25–29 | 13 | Edit `scope` in `pipeline.py`, run the saved-code check, and start Shared memory. |
| 29–33 | 13 and live app | Replay B6's first fork. Find the A source and identify the hit that changed the input. |
| 33–36 | 14 | Compare held-out outcomes. Ask which measure got worse under personal memory. |
| 36–40 | 15–16 | Return to the opening coding-session example. Explain personal preferences, repository-specific observations, and team access. Show the repository QR. |

Ask this while attendees start their maze. "Yesterday a teammate confirmed the command that starts the test database. What could a fresh coding session use today?"

Give attendees the [personal task](../README.md#personal-memory) and [shared task](../README.md#shared-memory) from the README. They can write the edits directly or give the same task to their coding assistant. Everyone predicts the result and inspects the replay. Show the reference if a check is still failing one minute before the next run.

During sharing, ask whether the confirmed test command belongs to the same repository and version as the new coding session. Close by asking what evidence an agent should save, who can retrieve it, and how a result should inform its next action.

If the room has five extra minutes, debug a failed check together or take questions. Complete the shared build and the outcome comparison within the core session.

## Make ownership clear

| Mode | Starting experience | What can change the choice? |
| --- | --- | --- |
| No memory | No experience enters searchable memory. | Balanced input lets the brain explore. |
| Personal memory | Each A fly starts empty. | Each A fly retrieves only its own completed observations. |
| Shared memory | Each B fly starts without its own observations. | Each B fly can retrieve the completed A group’s observations. |

The opening No memory demo supplies no records to Personal memory. **Run again resets each A fly’s searchable memory.** Shared B flies read all completed A observations. B flies cannot read other B flies from this group. The gray path replays the selected fly’s earlier matched run.

## Build one

Ask "Which record can we store, and when does it become eligible?" While attendees write `recall`, point out that the payload supplies the completed outcome. Similarity alone supplies no outcome.

Replace `remember` and `recall` in `memory.py`. Keep the supplied consumer.

```python
def remember(shard, point):
    """Add the supplied observation to Qdrant."""
    shard.update(UpdateOperation.upsert_points([point]))

def recall(shard, vector, scope):
    """Search the view vector. Apply the supplied eligibility filter."""
    return shard.query(QueryRequest(
        query=Query.Nearest(vector, using="view"),
        limit=10,
        score_threshold=MIN_SCORE,
        filter=scope,
        with_payload=True,
    ))
```

```sh
uv run run.py --check personal
```

Save before running the check. Select **Personal memory**, choose **A6**, and click **Replay memory** when it appears. At 23.08 s, A6 revisits the first fork and retrieves its own `returned` record at cosine 0.976. A6 captured the stored entrance at 4.16 s and crossed START at 19.44 s. Ask attendees to find that evidence under **Inspect evidence**. The left input falls from **30 Hz** to **0 Hz**, and the right stays at **30 Hz**. The green arrow shows the choice from the neural readout.

## Build two

Ask "Whose observations can B6 retrieve at its first fork?" Explain that the shared pool contains only completed A observations. The owner exclusion works within that pool.

Replace `scope` in `pipeline.py`.

```python
def scope(world, protocol, fly, shared=False):
    """Use compatible observations from the current memory scope."""
    must = [
        FieldCondition("world", match=MatchValue(world)),
        FieldCondition("protocol", match=MatchValue(protocol)),
    ]
    source = FieldCondition("source_fly", match=MatchValue(fly))
    if shared:
        return Filter(must=must, must_not=[source])
    return Filter(must=[*must, source])
```

```sh
uv run run.py --check shared
```

Save before running the check. Select **Shared memory**, choose **B6**, and click **Replay memory**. Point to the A source beneath the memory view and the B owner beside the brain.

In the recorded opening group, B6 uses A6's completed START return at its first decision, 4.26 s into the run. The match scores 1.000. B6 receives **0/30 Hz** sensory input. The opposite view returns `open` records and its channel stays active. Ask attendees to identify the applied hit and connect the input to the spikes and turn.

## Compare the outcomes

Keep all eight opening-group results visible while explaining one turn. Then compare the 16 held-out attempts on slide 14. Personal memory increased exits from **5/16 to 9/16** and reduced START returns from **28 to 17**. Dead ends rose from **9 to 14**. Ask which measure got worse, then read the time, path length, collisions, and false exclusions alongside exits. [Held-out evaluation](evaluation-summary.md)

## Rehearsal evidence

Codex (Sol 6.2 Medium) and Claude Code (Opus 5.5) each received the two README tasks in a separate starter copy. Both completed both builds. Their saved implementations passed the personal and shared checks on macOS arm64 and in a Debian Linux arm64 container. These rehearsals covered agent output and runtime behavior. A first-time attendee still needs to rehearse the 40-minute session. The CI workflow includes a Windows x64 job. Its first Windows run is pending.

## Controls and recovery

The opening group uses eight declared seeds, **300–307**. A6/B6 is selected first. The benchmark slide reports 16 fresh seeds, **50000–50015**.

**New group** samples eight new seeds. Personal and Shared retain those seeds. Reload the page to restore the opening group. Some no-memory flies find the exit by chance.

Select a numbered fly to inspect its brain and retrieval. The large counter shows the group’s exits. A green line under a fly means it exited. Pink means its time expired.

Every marker is a fly. The larger fly with a halo is selected. Thumbnails align with the maze. The outlined area marks the query capture. Query and stored views keep their distinct captured positions.

Show the query view, returned observation, source, **Matches**, **Cosine**, and **Search · ms**. The card keeps the last applied match visible under **Last memory use**. **Brain input then** and **Choice then** belong to that time. Before a match, it shows the latest junction. The brain canvas and lower turn arrow show the current frame under **Now**. The connector appears only when both displays refer to the same frame.

Cosine measures visual similarity. It is not a success probability. Search time measures the local Qdrant call. It excludes encoding and neural computation. **Inspect evidence** shows ranked records and raw data.

Press **R** to run the selected mode. Press **Space** to pause. Use **1**, **2**, and **3** to select stages in order. The speed button cycles through 2×, 1×, and 4× display speed. The display continues through memory events. Pause manually or select Replay memory to explain a match.

Each click streams all eight independent brains and actual Qdrant queries on one simulation clock. Movement, captured views, completed observations, and spikes arrive during computation. The flies do not interact physically. The screen states **Live computation**, then **Computed now** when computation ends. The display advances only through computed frames. The offline HTML states **Recorded fallback**. It opens without a server and repeats group 300–307. Recorded search times remain labelled as recorded playback. It cannot execute edited Python.

If a build fails, read the displayed error and run its `--check` command. Use the completed functions here for recovery. Restart with `--solution` when you need to skip coding.

Optional in the live demo: open **Inspect evidence**, then select **Disconnect steering**. This control stays hidden in the recorded fallback. The dialog closes and the main display states **Steering disconnected**. Input and spikes still compute. Physical yaw and branch readout become zero. The attempt ends when the brain cannot select an option. Restore the connection before continuing.

## Explain the boundary

The neural readout selects fork options and controls turns. The application supplies the option mapping and forward movement. Retrieval changes input to fixed wiring. No memory means no external episodic retrieval. Neural and controller state still evolve.

`returned` means a START crossing. `dead_end` means a terminal wall. `open` means another junction or the exit.

See [evaluation](evaluation-summary.md), [model notices](../_internal/brain/data/NOTICE.md), and [slide notes](slides.json) for definitions, evidence, and sources.
