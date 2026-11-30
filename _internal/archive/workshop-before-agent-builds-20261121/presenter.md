# Present the workshop

[Google Slides](https://docs.google.com/presentation/d/1aj-Nia6P6c8aZw6a_gu1u8tqcZn0tQ2mNLOttiZOWCI/edit) · [PDF](slides.pdf) · [Repository](https://github.com/Dylancouzon/fly-memory) · [ZIP fallback](https://drive.google.com/file/d/1OQzqriEYKj4KyG4AuuVJOAPegMhSYkqY/view)

**40 minutes plus five for questions.** Everyone runs the same two fly builds on their laptop.

## Prepare

Use Python 3.12, Node.js 22.18 or later, and uv.

```sh
git clone --depth 1 https://github.com/Dylancouzon/fly-memory.git
cd fly-memory
uv sync --locked
uv run run.py
```

Open http://127.0.0.1:8766. Confirm **Your code**. Open `memory.py`, `pipeline.py`, and `fly_brain.py` in the editor.

Rehearse with `uv run run.py --solution`. Stop that server before the coding session. Keep `slides.pdf` and `fly-memory-offline.html` ready.

Show the opening QR before the session. It opens the repository and setup instructions. Have attendees clone the files and open the starter on their laptops. Complete installation before the first build. Keep the ZIP as a fallback.

## Run of show

| Minutes | Slides | What attendees do |
| --- | --- | --- |
| 0–4 | 1–2 | Start No memory. Follow A6 into a fork. Identify what the app supplies and what the fixed brain controls. |
| 4–7 | 3–4 | Trace the entrance capture to the START crossing. Identify when the outcome becomes observable and where it belongs in the point. |
| 7–9 | 5 | Open memory.py and implement remember. Use the supplied point. |
| 9–16 | 6–8 | Follow the current view through encoding, cosine search, and eligibility. Implement recall, save, run the personal check, and start Personal memory. |
| 16–22 | 9–10 | Replay an A6 match. Locate the source, outcome, changed input, and turn. Predict what happens when evidence conflicts. |
| 22–25 | 11–12 | Predict which completed observations the newcomer can retrieve. Identify the world and protocol constraints. |
| 25–33 | 13 | Edit scope in pipeline.py, run the shared check, and start Shared memory. Find the earlier fly that supplied B6’s evidence. |
| 33–36 | 14 | Compare held-out outcomes. Ask which measure got worse under personal memory. |
| 36–40 | 15–16 | Return to the opening coding-session example. Explain personal preferences, repository-specific observations, and team access. Show the repository QR. |

Ask the opening question aloud while people start their maze: “Yesterday a teammate found the command that starts the test database. What could a fresh session use today?” Use the rest of the session for the flies until slide 15.

During build one, teach each query argument beside the line attendees are writing. Ask why a close visual match from a different maze should be excluded. Ask what the caller loses if it requests scores without payloads. The personal check tests the saved functions. The simulation shows their consequence.

For build two, ask each attendee to identify both the B fly making the choice and the A fly that supplied its evidence. Select Replay memory to align the retained evidence with the neural activity. Keep all eight results available when discussing a single turn.

If the room has five extra minutes, debug a failed check together or take questions. Complete the shared build and the outcome comparison within the core session.

## Make ownership clear

| Mode | Starting experience | What can change the choice? |
| --- | --- | --- |
| No memory | No experience enters searchable memory. | Balanced input lets the brain explore. |
| Personal memory | Each A fly starts empty. | Each A fly retrieves only its own completed observations. |
| Shared memory | Each B fly starts without its own observations. | Each B fly can retrieve the completed A group’s observations. |

The opening No memory demo supplies no records to Personal memory. **Run again resets each A fly’s searchable memory.** Shared B flies read all completed A observations. B flies cannot read other B flies from this group. The gray path replays the selected fly’s earlier matched run.

## Build one

Ask: "Which record can we store, and when does it become eligible?"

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

Save. Select **Personal memory**. Select **A6**. Click **Replay memory** after its first match. Point to the matching views and the **A6** memory source. Inspect evidence contains the observed outcome. The crossed-out left input changes from **30 Hz** to **0 Hz**. The right input stays at **30 Hz**. The green arrow shows the actual neural choice.

## Build two

Ask: "Whose observations can B6 retrieve, and why can it use no new B observations?"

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

Save. Select **Shared memory**. Click **Replay memory**. Select **B6**. Point to the A source beneath the memory view and the B owner beside the brain. The new group uses completed A observations before entering those routes.

In the recorded opening group, B6 uses A6’s record at its first decision, 4.26 seconds into the run. The matched entrance led A6 back to START. B6 receives 0/30 Hz sensory input. The opposite view returns open records without suppressing its channel. Ask attendees to identify which hit changed the input.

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
