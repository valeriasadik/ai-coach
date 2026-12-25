# 010 — Squat calibration: rules that match real clips

Status: approved (2026-12-23), decisions closed in section 8. Amended the same day with
B7, C3 and the note on C1, after reading similar projects (section 11).
Parent: `../000-product/spec.md`. Builds on 007 (checks), 008 (replay) and 009 (flow).

## 1. Why

The squat rules were set mostly with synthetic data. On 2026-12-23 the current code
graded seven real clips (four named "good", three named "bad"; six from the side, one
from the front). It could not tell them apart: **all six side clips got the same fix,
"Go a little lower"**, and every side-view rep failed the depth check (22 of 22).

| What happened | Cause |
|---|---|
| 5 of 7 dips found in "Bad squat 2". With the walking cut out by hand: 7 of 7 | Walking to and from the phone inflates the clearest dip, and the bar for a rep is 40% of it |
| Two reps with the same lowest hip height got a travel of 0.218 and 0.133 | Same cause |
| A lowering measured as 3.6 s that really took 1.3 s or less | The rep started while still walking in |
| "Phone moved" on 7 of 7 clips | The feet check also reads the walking, and any step between reps: of three clips trimmed by hand, two still failed |
| In "Bad squat", a shallow rep became the trunk reference | The trunk is only compared with the most upright rep of the same set |
| A lunge was graded as a squat; staggered feet were not mentioned | Nothing looks at the feet |
| The only 2 reps that passed "Lowering 2 s" were in bad clips, with times that included standing or walking | Tempo is measured badly, and is not technique |

## 2. Goal

The coach finds every rep of a real clip, ignores what is not the set, and names the
fault a trainer would name first. Every rule is backed by labelled clips.

## 3. Scope

Four parts, in this order. Each one is finished, tested and committed before the next.
Part A comes first because without it we cannot prove that B, C and D improve anything.

### A. Clips as test data

1. **Export (development only).** After grading, a "Save clip data" button writes one
   JSON file to `data/private/clips/` through a local dev-server endpoint. Neither the
   button nor the endpoint exists in production.
   - It holds: a format version, the clip name, frame size, height, and for every
     analysed frame its time, the 33 image points and the 33 world points.
   - It never holds video or images.
   - It includes the review shown at that moment, for reference only. Tests never
     compare against it.
2. **Ground truth.** Next to each clip, a small `<clip>.truth.json`:
   - when the set starts and ends;
   - for each rep: the time of the lowest point, and for depth, balance, feet and full
     stand: `ok`, `fault` or `unsure`;
   - the one fix a trainer would give;
   - who judged it, and whether Valeria has confirmed it.

   `unsure` is never tested. The first seven files were judged by Claude, acting as the
   trainer, from still frames and **after** seeing the coach's numbers. They are good
   enough to build with, not independent proof. New clips are judged before grading.
3. **Regression test.** A Vitest test reads every clip in the folder, runs the domain
   code again and compares it with the truth. With no clips (CI, a fresh clone) it is
   skipped.
4. **Known mistakes.** A truth file may list mistakes the coach still makes. They do
   not break `npm run check`. If a listed mistake is fixed, the test asks to remove it
   from the list, so it can never come back unnoticed.
5. **Report.** `npm run calibrate` prints, per clip and per check, the measured value,
   the verdict and the truth. This is the tool for choosing thresholds.

To make this possible, turning landmarks into a `FrameSample` moves from
`useVideoAnalysis` to a pure function in `domain/`, with no change in results.

### B. Only the set counts

1. A new domain step finds the **set window**: the part of the clip where the person
   stands in their working place. Before and after it, they are walking to or from the
   phone.
2. Signals to use: body size in the frame compared with its typical value, feet
   position, and head and feet both visible. The exact rule is chosen in the plan and
   tested on the clips.
3. Rep detection, set-up checks and scale read **only** the window. The replay still
   shows the whole clip.
4. Stepping between reps is not a moving phone: the steady check compares the feet within
   each rep, not across the set.
5. If no window can be found, the whole clip is used, as today, and the set-up card
   says so.
6. A rep starts when the hip really begins to go down. Small movements while standing
   do not count as lowering time.
7. **One leg per clip.** Today the leg facing the camera is chosen again in every frame,
   so the measurement could jump from one leg to the other. It is chosen once, as the
   leg seen best over the whole clip, and measuring and drawing use the same one.
8. *Withdrawn (2026-12-23):* smoothing by time instead of by frames. While doing T01 we saw
   that the review already reads both modes at ten samples a second (`atReviewRate`), so
   the smoothing already lasts the same in "Best" and in "Faster".

### C. Checks that see the fault

1. **Trunk and shin balance** replaces "Trunk like your most upright rep".
   - At the bottom: trunk lean minus shin lean, both in degrees from vertical, in
     image space, side view only.
   - Too high means the chest falls forward while the hips stay back.
   - Limit: **more than 45°** is not met, from section 4. It is a hypothesis that comes
     **only from our own clips**. Published work uses the same measure to tell whether
     the hip or the knee works harder, calls anything above 10° "hip biased", and does
     not call any value a fault (section 11). Our good reps are at 26° to 43°.
   - So the app describes what it sees (the chest fell forward). It never says that the
     rep is unsafe or that science sets this limit.
   - A low value is **not** a fault. An upright trunk with the knees well forward is a
     sound squat; if such a rep is bad, it is because it is shallow.
2. **Feet level** is new, side view only.
   - Horizontal distance between the ankles at the bottom, as a share of shin length.
   - Starting limit: **40%**.
   - When it fails, the rep is still counted, but depth and balance are "not measured",
     because the body is not in a squat stance. A lunge is handled the same way.
3. **Borderline.** The points are not exact, so a value very close to a limit is not a
   clear pass or a clear fault. It gets its own result, "borderline".
   - It is shown with its number. It counts neither as met nor as failed, so it is left
     out of "N of M checks met", and it never causes the one fix.
   - Depth: from **20° to 26°**, the range where the reps were judged `unsure`.
   - Balance: from **43° to 45°**, between the highest rep judged `ok` and the lowest
     judged `fault`. The reps judged `unsure` could not give a width: all of them have
     staggered feet, so their balance is not measured.
   - Feet: none for now. No rep falls between 23% and 68%.
   - Full stand: none for now. No clip has a rep judged as not standing up (D4).
   - The band may not hide mistakes: "borderline" on a rep judged `ok` or `fault` is a
     disagreement in the clip test.

### D. Depth, and what counts as technique

1. **Depth** is measured as the thigh's angle above horizontal at the bottom, not as a
   share of the frame. Today the same tolerance is worth about 2 cm close to the phone
   and 4 cm far from it.
2. Limit: **less than 20°** is deep enough and **more than 26°** is not. The reps judged
   deep enough go up to 18° and those judged shallow start at 27°. Reps in between were
   judged `unsure`, and the app calls them "borderline" (C3).
3. **Lowering time and rise speed stop being checks.** They leave "N of M checks met",
   the exported score and the one fix. They stay on screen as information, where they
   already are: phase times per rep, and speed in the comparison table.
4. **Full stand** goes from 160° to **155°**, reviewed with the ground truth. "Bad squat
   3" read 156–157° in two reps judged `ok`: the model sees that straight leg bent.
5. New order for the one fix: feet, balance, depth, full stand. Position comes before
   range: asking someone to go lower in a bad position makes it worse.

## 4. Evidence so far

Measured on the 2026-12-23 clips at the bottom of each rep the current code found. The
good/bad label is the clip's file name, not yet a rep-by-rep judgement.

| Measure | Good (10 reps) | Bad (11 reps, lunge left out) | Reading |
|---|---|---|---|
| Trunk minus shin | 26° to 43° | 6 of 11 above 45° | Separates the reps where the chest falls |
| Ankle distance ÷ shin | 3% to 17% | 2% to 23%, except three reps at 68%, 70% and 104%. The lunge: 132% | Clear gap |
| Thigh above horizontal | 15° to 28° | 8° to 31° | Does not separate clips by name; it must be judged per rep |

**The same clip does not give exactly the same numbers twice.** "Bad squat" was graded
twice with the same code: knee and trunk angles moved by up to 1°, and one rise speed went
from 90% to 92%, across its limit. Reps and the fix did not change. The rules are
deterministic; the points from the model are not. This is one more reason for C3, and why
the clip test reads saved points instead of running the model again.

Limits of this evidence: one person, one gym, one day, no weight on the bar, and the
ranges come from the same clips they describe. That is why section 5 exists.

## 5. How a threshold may change

1. One threshold at a time, with `npm run calibrate` before and after.
2. Only when a labelled clip disagrees with the coach. Never because a number looks
   nicer.
3. **At least two clips are kept apart** and used once, at the end. They are new
   recordings, one good and one bad, judged by Valeria or her trainer, not by Claude.
4. Each change is written in the log (section 9): old value, new value, the clips that
   justify it, and any clip that got worse.

## 6. Checking cm and m/s against something real

1. Film one clip with a stick held upright beside the body, at the same distance from
   the phone, with two marks exactly 100 cm apart.
2. Compare the marks with the app's scale. Accept a difference of 5% or less;
   otherwise review the 1.12 nose-to-ankle factor.
3. A barbell plate is not a valid reference: it is closer to the phone than the body,
   so it looks bigger than it is.
4. Speed is distance over time, so it can be no better than the scale. The live speed
   is also noisier in "Best" than in "Faster", because it compares neighbouring
   frames. It must read the same in both modes, within 10%.

## 7. Rules and limits

- Clip data and truth files are personal: they stay in `data/private/`, out of git.
- Nothing new is sent to an LLM. "Explain" does not change.
- Honest output (007): what was not seen is "not measured", never "met".
- The coach **cannot judge a rounded back**: the model has no points along the spine.
  The app must not suggest that it does.

Out of scope: heels lifting (it matters, but the points are too noisy so far to trust
them; once the clips are saved, try comparing the heel with its own standing position); the deadlift (own spec: it starts at the bottom, so it needs its own rep counter
and its own checks); front-view checks such as knees falling in; live camera mode; and
saving sets over time.

## 8. Decisions (2026-12-23)

1. **Deep enough** means the thigh close to parallel, for general training, not
   competition depth. Starting limit in D2.
2. **Each rep is judged, not each clip.** Claude judges as the trainer; the clip names
   are not used as truth.
3. **Tempo leaves the count, the score and the fix.** Scores on videos exported before
   this change are not comparable with new ones.

## 9. Threshold log

| Date | Threshold | Old | New | Clips that justify it | What got worse |
|---|---|---|---|---|---|
| 2026-12-24 | Depth | Hip up to 0.01 of the frame above the knee | Thigh angle: met below 18°, not met above 26°, borderline between | The five reps judged `ok` read 14.5° to 18.0°; the eight judged `fault`, 27.0° to 58.0° | "Bad squat 2" at 15.9 s is `ok` and reads 18.01°: borderline. The limit touches the good reps |
| 2026-12-24 | Depth, start of borderline | 18° | 20° (approved by Valeria) | The reps judged `ok` go up to 18.0° (18.5° if the clip is sampled at other moments) and those judged `unsure` start at 20.9°: 20° falls in the gap | Nothing in the seven clips. The gap is under 3° wide |
| 2026-12-24 | Feet level | No check | Ankles up to 40% of a shin apart | The five reps judged `fault` read 71% to 145%; those judged `ok`, 1% to 20% | Nothing in the seven clips. No clip has feet between 20% and 70%, so a small stagger is not proven either way |
| 2026-12-24 | Balance | Trunk within 5° of the most upright rep | Trunk minus shin: met below 43°, not met above 45°, borderline between | Reps judged `ok` read up to 42.9°; those judged `fault`, 45.2° to 52.2° | Nothing in the seven clips, but the gap is only 2° and sampling the clip at other moments moves a rep by up to 4°: two reps then fall in the borderline range. The weakest limit of the four |
| 2026-12-24 | Full stand | 160° | 155° | "Bad squat 3" at 9.1 s and 12.1 s: judged `ok`, read 156° and 157° | A knee that stops between 155° and 160° is no longer reported. No clip has a rep judged `fault`, so the limit is only known not to be too strict |

After these changes the coach and the ground truth agree on all seven clips (20
disagreements at the start). **This is not proof that it works:** the limits were chosen on
these same clips, one person appears in them as the lifter, and no trainer has confirmed the
ground truth. The proof is T17 and T18, on clips the rules have never seen.

## 10. Acceptance

1. A graded clip can be saved in development. The production build has no trace of the
   button or the endpoint, and git shows no new file.
2. With an empty clips folder `npm run check` passes and the clip test is reported as
   skipped.
3. All seven current clips have a truth file, and the coach finds every labelled rep,
   with no extra ones. Lowest points are within 0.3 s of the truth.
4. Walking to the phone no longer changes the result: a clip and its hand-trimmed
   version give the same reps, checks and fix.
5. "Bad squat" no longer gets "Go a little lower" as its fix: the coach says that the
   chest falls forward.
6. The lunge and the staggered reps in "Bad squat 2" are reported as a feet problem.
7. Lowering time and rise speed do not change the count, the score or the fix.
8. On the clips kept apart, the one fix matches the truth. If it does not, the result
   is written down as it is, without tuning on them.
9. The 100 cm check in section 6 is done and its result is recorded here.
10. A clip where the best-seen leg changes for a few frames is measured on one leg only.
11. "Best" and "Faster" find the same reps in all seven clips, with the same fix.
    *Checked on 2026-12-25 with the model running in "Faster", against the saved clips
    ("Best"): met in the seven. With the same points, the results are identical, live speed
    included. But the model does not see the same points in both modes: thigh angles moved by
    up to 5°, and in "Bad squat 3" the first rep went from shallow to borderline, with its
    feet not seen. The live speed was not compared with the model running.*
12. A rep with the thigh at 23° is "borderline" for depth: not met, not failed, and not a
    reason for "Go a little lower".

## 11. What others do (read on 2026-12-23)

Code was read, not run. Nothing was copied.

| Source | What we take | What we leave |
|---|---|---|
| [AI Squat and Push-up Coach](https://github.com/nimrafaryal/AI-Squat-and-Push-up-Coach) | A steady choice of the leg facing the camera; the heel idea, for later | A 0 to 100 score; tempo as points |
| [FormCheck](https://github.com/ctsc/FormCheck) | Nothing new | "Spine curvature" worked out from trunk lean, head and shoulders |
| [Exercise monitoring](https://github.com/sebastjanbas/machine-vision-exercise-monitoring) | Testing on clips the rules never saw (already in section 5) | Machine learning: too few clips, one person |
| [Straub and Powers, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10987311/) | What trunk minus shin means: hip or knee bias | Its 10° bands as a pass or fail limit |
| [Turner et al., 2026](https://arxiv.org/html/2608.24384) | Side view matters: the knee angle changes with the camera's position | Its similarity score |
