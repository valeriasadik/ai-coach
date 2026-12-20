# 007 — Coach v2: framing check, phases, checks and one fix

Status: in progress — part 1 (A, C, D, E, G) planned in plan.md

## Why

The coach measures a squat set well, but it trusts any video it is given and
only says "this rep was slower". A trainer does three more things:

1. Says where to put the phone before you start.
2. Watches each phase of the rep (down, bottom, up) against a target tempo.
3. Runs a short checklist per rep and gives **one** thing to fix.

Reference: a reel (Dec 2026) where Claude ran MediaPipe on gym clips and drew a
trainer-style panel: phases, per-rep checks, cm and m/s, a score per rep and one
fix ("Lower slower, 0.6 s down, aim for 2 s").

## Principles (unchanged, now written down for the coach)

- **Measuring is code, never a model.** MediaPipe runs in the browser; the
  video never leaves the device. Everything the screen shows is deterministic
  and tested.
- **The one fix is chosen by rules**, not by an LLM. The optional "Explain" is
  the only model call and only rephrases numbers.
- **Honest output.** A check whose body parts were not visible is shown as
  "not measured", never as passed. Numbers in cm and m/s are labelled
  approximate.
- **No good/bad colours** (spec 004). Checks are "met / not met" in neutral
  styles; the words carry the meaning.

## Scope

### A. Framing check (camera set-up) — first

Before analysing, the app checks the first seconds of the clip and says what to
change. Each check uses landmarks only:

| Check | How | Pass when |
|---|---|---|
| Whole body in frame | nose/ears and both ankles present, inside the frame with a margin | ≥ 90% of sampled frames |
| Distance | body height in frame as a share of frame height | 45–90% |
| View angle | shoulder width ÷ torso length (2D), cross-checked with the depth gap between shoulders in world landmarks | matches the exercise's view (side, 45°, front, rear) |
| Phone still | feet should not move between standing frames; ankle drift in px while the hips are still | below a few % of body height |
| Visibility | mean visibility of the joints the exercise uses | ≥ 0.7 |

Result: a short list ("Move back: your feet are cut off", "Turn the phone
45°: this looks front-on"). Analysis still runs when a check fails, but the
results carry a "set-up not ideal" note, and checks depending on the failed
view are "not measured".

### B. Exercise profiles

An exercise is data, not a new screen: the signal that drives reps, its
phases, its checks, the recommended view and the fix rules. Squat moves to a
profile first with no change in results. New exercises are added one at a
time, each with Valeria's own clips as fixtures kept out of git.

### C. Phases and tempo

Each rep is split into phases from the signal's speed (down, bottom pause, up,
top pause), with durations. Targets per profile (for example squat: down
≥ 2 s). A state machine with hysteresis (as in several repos) keeps noise from
splitting a rep.

### D. Checks per rep and a summary

"What a trainer checks", per rep, each with its measured value: depth (hip
below knee or knee angle), trunk lean vs the most upright rep, lowering time,
pause at the bottom, rise speed vs best rep, knee travel (side view), knee
symmetry (front view only). The set summary shows checks met per rep.

### E. One fix

From all checks of the set, one message by a fixed priority (safety-related
first, then range, then tempo): "Lower slower: 0.9 s down, aim for 2 s".
Template text with numbers; zero tokens.

### F. Real units (later in this spec)

cm and m/s from the user's height: standing head-to-heel pixels give cm per
pixel (the reel uses exactly this). MediaPipe world landmarks (metres, hip
origin) as a cross-check. Shown with "≈" since smartphone measures agree with
lab systems only within a few cm.

### G. Token budget for "Explain"

- Default path costs **zero tokens**: A–F are code.
- Explain sends a compact summary (~200 tokens), never frames or landmarks.
- Move from Opus to **Haiku** for phrasing; cap `max_tokens` at ~250.
- Cache the answer in the browser by a hash of the summary: opening the same
  set again costs nothing.
- Keep the daily limit (10). Prompt caching only pays off once the system
  prompt passes the model's minimum cacheable length (1,024+ tokens), so it is
  not used now.

## Out of scope here (next specs)

- Live camera recording with a live framing guide (green when ready).
- Exporting the video with the overlay for sharing.
- Saving sets to compare over weeks (needs the backend, spec 006).

## Acceptance (draft)

1. A clip with the feet cut off shows "Move back: your feet are cut off"
   before results, and results carry the set-up note.
2. A front-on clip for a side-view exercise says to turn the phone; side-view
   checks show "not measured".
3. Squat results are identical before and after moving to a profile
   (existing domain tests stay green).
4. Each rep shows phase times and its checks with values; the set shows one fix.
5. Explain uses Haiku, sends no landmarks, and a second Explain of the same
   set makes no request.

## Decisions (2026-12-20)

1. Honest checks: a check that could not be seen is "Not measured", never "Met".
2. In the app: "N of M checks met" per rep. The 0–100 score exists in the
   domain (met ÷ measured × 100) and is shown only on the shareable LinkedIn
   image (later spec).
3. Part 1 is squat only: A (framing), C (phases), D (checks), E (one fix),
   G (tokens). Profiles (B) start as a squat profile. Real units (F) wait for
   Valeria's height; the next exercise waits for her choice.
4. Results are verified on Valeria's own clips; synthetic samples cover the
   rules in tests.
5. Valeria's height is 171 cm: real units (F) are built in spec 008.
6. Next exercise: deadlift. Valeria records clips on Tuesday 22 Dec; its
   profile is specified after looking at them.
