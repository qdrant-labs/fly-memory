# Present the workshop

[Google Slides](https://docs.google.com/presentation/d/1aj-Nia6P6c8aZw6a_gu1u8tqcZn0tQ2mNLOttiZOWCI/edit) · [PDF](slides.pdf) · [Repository](https://github.com/qdrant-labs/fly-memory/tree/workshop) · [ZIP fallback](https://drive.google.com/file/d/1OQzqriEYKj4KyG4AuuVJOAPegMhSYkqY/view)

**60 minutes, including five for questions.** Each pair builds retrieval, tests a memory policy on fresh flies, and designs a release test for an agent they use.

## Prepare

Give attendees the extracted workshop folder before the event. Have them run the single command in the README once on reliable Wi-Fi. Check for **Your code** in the browser. Bring a local copy of the complete folder for late arrivals. If setup stalls, open **Start here.html** and use the recorded maze or score challenge. Pair with a live laptop for the code checks. [Attendee setup](../README.md#run)

Rehearse with `uv run run.py --solution`. Stop that server before the coding session. Keep `slides.pdf` and `fly-memory-offline.html` ready.

Show the opening QR before the session. Have attendees open the starter and `memory.py` on their laptops. Keep the ZIP as a fallback.

## Run of show

| Minutes | Slides | What attendees do |
| --- | --- | --- |
| 0–5 | 1–4 | Start No memory. Follow A2 or A6. Identify the instant the outcome becomes observable. |
| 5–17 | 5–9 | Build remember and recall. Predict whether a perfect match from the wrong maze qualifies. Run the fast personal check and inspect a personal decision. |
| 17–28 | 10–12 | Build scope in pipeline.py. Open Test B4’s scope, predict, and switch from personal to shared. Trace one actual result per opening. |
| 28–41 | 13 | Build race_policy in memory.py. Test no evidence, an open route, a warning, and conflicting reports. Pairs perturb a score. Reveal B4’s reference neural turn. |
| 41–50 | Live challenge | Run baseline, then saved policy. Explain one matched fork. Change one rule and submit a final strategy. The donor set is fixed within each group. |
| 50–56 | 14–15 | Compare held-out results, then use the three CI records below to decide what a coding agent may retrieve and do. |
| 56–60 | 16 | Hear two release decisions and take questions. |

Open with a show of hands. “Your coding agent spends ten minutes on a failing test and never fixes it. Would you save anything from that session?” Take one reason from each side. Tell the room that a newcomer will face a similar decision. Keep its donor hidden.

Pair neighbors. One follows A2 and one follows A6. Solo attendees can switch flies in the same run. Each records exit or timeout before and after the personal build. A2 exits in 53.84 s without memory, then times out at 65 s with personal memory. A6 times out without memory, then exits in 53.86 s with personal memory. Give partners 20 seconds to reconcile what they saw. Ask whether they would publish a completed traversal from A2. Capture a vote before slide 11.

Give attendees the [personal task](../README.md#personal-memory) and [shared task](../README.md#shared-memory) from the README. They can write the edits directly or give the same task to their coding assistant. Everyone predicts the result and inspects the replay. Show the reference if a check is still failing one minute before the next run.

During sharing, ask which repository and revision make an earlier failed command relevant to a teammate. Close by asking what evidence an agent should save, who can retrieve it, and how a result should inform its next action.

Start each stage with the current run alone. Ask what evidence the fly can access now. Enable **Compare** only after someone predicts a difference.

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

Ask "Whose observations can B4 retrieve at its first fork?" Explain that the shared pool contains only completed A observations. The owner exclusion works within that pool.

The frozen fork isolates retrieval. The rehearsal reran B4’s exact two first-fork queries against the 38 published observations in Qdrant Edge. With B4’s own source required, both views return zero hits. With the shared source rule, the same vectors return six and eight hits. World, protocol, threshold, and limit stay fixed. Ask attendees what changed in the request. The counts explain availability. The next replay shows which evidence the consumer applied.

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

## Build three

Give pairs the four policy cases before showing the reference implementation. Ask them to choose an abstention rule. A submitted warning must be one of the actual retrieved records. The race accepts different thresholds and evidence requirements that pass the contracts. Read the matched fork before discussing exits. For offline participants, use the recorded alternatives as a separate retention exercise.

Before starting Shared memory, show slide 11 or read its two clues aloud. Each opening has its own query. The left view’s top match is `returned` at 0.9985. The right view’s top match is `open` at 1.0000. Each pair commits to which input changes. The replay names both donors. Ask which observation changes an input.

Save, run the shared check, select **Shared memory**, and choose **B4**. Click **Replay memory**. At 4.26 s read the two labels on the maze. Ask which opening carries a warning. Click **Reveal the turn**, then open **Inspect evidence**. Let pairs find both rows themselves. Ask each pair to complete this sentence: “The left query retrieved ___ from fly ___. That outcome changed ___ to ___ Hz. The right query retrieved ___, so ___.” Ask them to point to both rows. The right view’s top hit comes from A4. Its `open` outcome leaves that channel at 30 Hz. The left channel receives 0 Hz. The neural readout selects the right opening. Select **Replay earlier visit**. Trace A2’s earlier route to its START crossing. Select **Return to fork** to land on B4’s original neural decision. Resume playback. B4 exits in 19.38 s in the opening group.

Ask the attendee who followed A2 to explain how a fly that timed out could help B4. Its entrance capture at 4.16 s and START crossing at 19.48 s constitute a completed observation. The later timeout does not erase it. A2 supplied evidence at this fork. Other records and later choices also contributed to B4’s run. Invite one pair that revised its prediction to explain which field changed their minds. Allow 45 seconds. Give the remaining shared-demo time to a second case. Assign pairs different B flies or let them choose. Use the fork arrows to inspect any computed decision. Ask for two contrasting examples: a source whose evidence changed an input, and a retrieved record that left its input active. Select **Replay memory** to pause at B4’s first memory, then click **Next fork** twice. Ask for a second prediction before revealing the choice. B4’s third fork at 16.10 s uses A3’s dead-end observation and receives 30/0 Hz. Across this opening shared group, memory changes the left input 16 times and the right input eight times. The presenter uses B4 as the worked example. Other pairs report their own source, outcome, and action.

Return to the failed coding session. A teammate might reuse an observed error for the same repository and revision. A guessed cause belongs outside the record of confirmed outcomes. Ask for one observation the room would keep from a failed run. Show the complete held-out results on slide 14. On slide 15, reuse the sentence for a support assistant. The current symptom retrieves similar cases from the same product version. A verified resolution supports asking a diagnostic question. Measure whether the customer’s issue is resolved. Give pairs 30 seconds to finish: “When my agent sees ___, it should search ___, restrict results to ___, and use the observed outcome to decide ___.” Ask for one example where the agent should abstain and one measure of success.

## Compare the outcomes

Keep all eight opening-group results visible while explaining one turn. Then compare the 16 held-out attempts on slide 14. Personal memory increased exits from **5/16 to 9/16** and reduced START returns from **28 to 17**. Dead ends rose from **9 to 14**. Ask which measure got worse, then read the time, path length, collisions, and false exclusions alongside exits. [Held-out evaluation](evaluation-summary.md)

## Rehearsal evidence

Codex (Sol 6.2 Medium) and Claude Code (Opus 5.5) each received the two README tasks in a separate starter copy. Both completed both builds. Their saved implementations passed the personal and shared checks on macOS arm64 and in a Debian Linux arm64 container. These rehearsals covered agent output and runtime behavior. A first-time attendee still needs to rehearse the revised 60-minute session. The CI workflow includes a Windows x64 job. Its first Windows run is pending.

## Controls and recovery

The opening group uses eight declared seeds, **300–307**. A6/B6 is selected first. The benchmark slide reports 16 fresh seeds, **50000–50015**.

**New group** samples eight new seeds. Personal and Shared retain those seeds. Reload the page to restore the opening group. Some no-memory flies find the exit by chance.

Select a numbered fly to inspect its brain and retrieval. The large counter shows the group’s exits. A green line under a fly means it exited. Pink means its time expired.

Every marker is a fly. The larger fly with a halo is selected. Thumbnails align with the maze. The L and R outlines mark the left and right opening captures from the fly’s pose. Query and stored views keep their distinct captured positions.

Show the two opening views on the main screen. Open **Inspect evidence** for the query and stored image, source, **Matches**, **Cosine**, and **Search · ms**. The card keeps the last applied match visible under **Last memory use**. **Brain input then** and **Choice then** belong to that time. Before a match, it shows the latest junction. The brain canvas and lower turn arrow show the current frame under **Now**. The connector appears only when both displays refer to the same frame.

Cosine measures visual similarity. It is not a success probability. Search time measures the local Qdrant call. It excludes encoding and neural computation. **Inspect evidence** shows ranked records and raw data.

Press **R** to run the selected mode. Press **Space** to pause. Use **1**, **2**, and **3** to select stages in order. The speed button cycles through 2×, 1×, and 4× display speed. The display continues through memory events. Pause manually or select Replay memory to explain a match.

Each click streams all eight independent brains and actual Qdrant queries on one simulation clock. Movement, captured views, completed observations, and spikes arrive during computation. The flies do not interact physically. The screen states **Live computation**, then **Computed now** when computation ends. The display advances only through computed frames. The offline HTML states **Recorded fallback**. It opens without a server and repeats group 300–307. Recorded search times remain labelled as recorded playback. It cannot execute edited Python.

If a build fails, read the displayed error and run its `--check` command. Use the completed functions here for recovery. Restart with `--solution` when you need to skip coding.

Optional in the live demo: open **Inspect evidence**, then select **Disconnect steering**. This control stays hidden in the recorded fallback. The dialog closes and the main display states **Steering disconnected**. Input and spikes still compute. Physical yaw and branch readout become zero. The attempt ends when the brain cannot select an option. Restore the connection before continuing.

## Explain the boundary

The neural readout selects fork options and controls turns. The application supplies the option mapping and forward movement. Retrieval changes input to fixed wiring. No memory means no external episodic retrieval. Neural and controller state still evolve.

`returned` means a START crossing. `dead_end` means a terminal wall. `open` means another junction or the exit.

See [evaluation](evaluation-summary.md), [model notices](../_internal/brain/data/NOTICE.md), and [slide notes](slides.json) for definitions, evidence, and sources.

### Optional retention extension

Ask the winning pair to name one record they kept, one they skipped, and why. Then ask who improved on practice and lost ground on the final group.

If nobody finds a clear comparison, use this rehearsal result. Both strategies kept warnings and skipped same-outcome repeats at cosine 0.92. Only the minimum match score changed.

| Group | Minimum score | Exits | Mean time | Mean path, world units | START returns | Dead ends | Collisions | False exclusions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Practice | 0.900 | 7/8 | 29.78 s | 1,693 | 1 | 3 | 0 | 0 |
| Practice | 0.995 | 5/8 | 44.74 s | 2,529 | 8 | 4 | 0 | 0 |
| Final | 0.900 | 4/8 | 42.20 s | 2,398 | 4 | 4 | 0 | 0 |
| Final | 0.995 | 5/8 | 43.23 s | 2,454 | 7 | 3 | 0 | 0 |

The practice winner changed 19 sensory inputs. The stricter strategy changed four. The exit ranking reversed on fresh seeds. Ask what a team should measure before sharing a coding agent's troubleshooting memories across repositories.

## Production exercise, minutes 50–56

**50–51, make a release decision.** Give pairs slide 14 before interpreting it. Personal memory raised exits from 5/16 to 9/16, yet dead ends rose from nine to 14. Shared memory reached 16/16 on fresh seeds in the same maze. Ask what would change if the layout changed overnight. Have each pair choose ship, limit the rollout, or collect more evidence. Require one number and one missing test.

**51–54, test who can see what.** Use a coding agent as the worked example. A teammate fixed the same error in a private repository. Another fix came from the current repository before its build system changed. A third record contains the current error but no verified fix. Ask which records the caller may read, which are compatible, and what action the remaining evidence justifies. Expected answer: enforce authorization first, check build compatibility, then use the verified symptom to investigate. The fly's owner filter illustrates scope. A production service must derive permissions from the authenticated caller.

**54–56, design the smallest useful trial.** Each pair chooses its own agent. Write one realistic request, one tempting but ineligible memory, and one verified observation. Pick a baseline and a task outcome. For a coding agent, compare against repository instructions and exact error lookup. Count verified fixes on held-out incidents. Track wrong-project suggestions separately. Name a result that would make you disable shared reads.

**Optional discussion, if time permits.** Trade trials with another pair. Challenge their release decision with one change: a revoked permission, a new encoder, or ten times as many records. Ask which trace would distinguish a slow search from slow encoding or action execution. Time the whole request and its stages under representative filters and concurrent writes. The fly app displays local query-call time. Its tiny shard provides no production latency estimate.

Simon Hearne pairs production decisions with reproducible measurements. Borrow that teaching method here. Each pair should leave with a baseline, a failure case, an outcome, and a rollback decision. [Vector Search in Production](https://simonhearne.com/2026/vector-search-production/)
