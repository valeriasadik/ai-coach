# 010 — plan

Spec: `spec.md`. Four parts, A to D, each one working before the next starts. No new
dependencies.

## The idea in one picture

```
clip.mp4 → MediaPipe → points → [ rules ] → reps, checks, one fix
                          │         ▲
                          └─ saved ─┘   the test starts here: no video, no browser
```

The slow part (the video) runs once per clip. The part we are changing (the rules) then
runs in milliseconds, as often as we like.

## Part A — clips as test data

### Domain
- `domain/frame-sample.ts`: `toFrameSample(t, points, world, size, side)`. The code that
  is inside the loop of `useVideoAnalysis` today, moved and tested. Same results: for
  now the caller still passes `nearSide(points)` for each frame.

### Saving a clip
- `calibration/clip-file.ts`: Zod schemas and types for the clip file and the truth file.
- `calibration/SaveClipButton.tsx`: shown on the coach page only when
  `import.meta.env.DEV`, loaded lazily so the production bundle does not contain it.
- `useVideoAnalysis` also keeps the world points of each frame, in memory only.
- `vite.config.ts`: a `clipStorage()` plugin next to `apiRoutes()`, with
  `apply: 'serve'`. It accepts `POST /__dev/clips` from this computer only, checks the
  name (lowercase letters, digits and hyphens) and writes
  `data/private/clips/<name>.clip.json`.

### Testing the clips
- `calibration/load-clips.ts`: reads the files with
  `import.meta.glob('/data/private/clips/*.json')`. An empty folder gives an empty list,
  which is how the test knows to skip. The folder is separate from the trainer import
  that already lives in `data/private/`.
- `calibration/compare.ts`: pure function, `compare(review, truth)` → a list of
  differences: a missing rep, an extra rep, a check that disagrees, another fix. Reps are
  paired by lowest point, within 0.3 s. `unsure` never produces a difference.
- `calibration/clips.test.ts`: per clip, the differences must be exactly the ones in
  `knownMistakes`. A new one fails. One that disappeared fails too, with the message
  "fixed: remove it from knownMistakes".
- `npm run calibrate`: a separate Vitest config that runs one report file and prints the
  table. It never fails because of a verdict.

After part A, `knownMistakes` is filled with what the coach gets wrong **today**. That is
the starting point the next parts have to shrink.

## Part B — only the set counts

First, a steadier signal, because the window is built on it:
- `landmarks.ts`: `clipSide(frames)` → the leg with the best mean visibility over the
  clip. While the clip is being analysed, the live view uses the frames seen so far. At
  the end, all samples are built again with the final leg. `joints.ts`, `framing.ts` and
  `units.ts` take that leg instead of choosing their own.
- Smoothing does not change: `atReviewRate` already gives both modes the same rate.

Then, the window:

- `domain/set-window.ts`: `findSetWindow(frames, size)` → `{ start, end } | null`.
- Rule used (the first one below failed on three clips):
  1. Body size per frame = torso + thigh + shin length in pixels, on the near side.
  2. A frame belongs to the set when its body size is **not more than 15% above** the
     clip's median and the near foot is in frame. A smaller body or a hidden head never
     ends the set.
  3. The window is the longest run of those frames, ignoring gaps up to 0.5 s. Shorter
     than 2 s means no window.
- Any limit from 10% to 25% keeps every rep in the seven clips. Known limits: standing
  still or stepping before the first rep stays in the window (up to 3.8 s), and the set
  must last longer than the walks, or the median describes the walks.
- First rule, dropped:
  1. Body size per frame = torso + thigh + shin length in pixels, on the near side. Side
     on, this hardly changes between standing and squatting, but grows when walking
     towards the phone.
  2. A frame belongs to the set when its body size is within 15% of the clip's median
     and head and feet are visible.
  3. The window is the longest run of those frames, ignoring gaps up to 0.5 s.
- `reviewSet` cuts samples and frames to the window before anything else, and returns the
  window so the set-up card can say when none was found. `measureScale` uses it too.
- `reps.ts`: a dip is compared with the **median** dip of the clip, not the biggest. In
  `bad-squat-2` the last steps made one real rep look deeper and hid the shallowest one.
  In the seven clips every rep moves the hip 0.061 or more, everything else 0.023 or less.
- `reps.ts`: the start of a rep is where the hip has gone down 5% of that rep's depth,
  instead of the highest point before it.
- `framing.ts`: the steady check takes the median feet drift **within** each rep.

The first rule lost reps in three of the seven clips. From the front, bending shortens
the body in the image to about 60% (`good-squat-in-front`). In `bad-squat-3` and
`good-squat-2` the head leaves the frame at the bottom. We changed the rule, not the
clips.

## Part C — balance and feet

- `FrameSample` gains `shinLean` and `ankleGap` (÷ shin length), both in image space.
- `exercises/squat.ts`: `balance` replaces `trunk`; `feet` is new.
- `CheckDefinition` gains an optional `requires: string[]`. Depth and balance require
  `feet`: when it fails, they are "not measured". When the feet could not
  be seen, they are still measured. The rule stays in the squat
  profile, so `checks.ts` knows nothing about squats and another exercise can reuse it.
- `CheckStatus` gains `'borderline'`, and a measurement returns `met`, `borderline` or
  `not-met`. Each check owns its band, next to its limit. In `checks.ts`, borderline is
  left out of both numbers in "N of M", and is not a failure for the one fix. It does
  count as a measured rep there: 1 fault and 5 borderline is 1 of 6.
- Every place that shows a check (panel, table, replay, export) gets the word
  "Borderline", in a neutral colour. "Explain" gets no check results, so it does not change.
- `compare`: borderline against `ok` or `fault` is a difference.
- Balance is read at the lowest sample, like depth.
- The feet value is the median of the frames within 0.15 s of the bottom, not one frame:
  the far ankle is half hidden and single frames jump. Frames where it was not seen are
  left out.
- `RepTable` keeps showing trunk lean as a number.

Fix texts:
- Feet: "Set your feet level before you go down: in N of M reps one foot was ahead."
- Balance: "Keep your chest up: in N of M reps it fell forward while your hips stayed back."

## Part D — depth and the count

- `FrameSample` gains `thighAngle` (above horizontal, image space); `depth` uses it:
  met below 20°, borderline from 20° to 26°, not met above 26°. It replaces `kneeY`,
  which nothing else read.
- Depth is read at the lowest sample only, not as the median of the frames within 0.15 s
  of it, as first planned. Those frames are already higher, so the median reads about 1°
  more (up to 2°), and the limits came from the lowest point.
- Full stand goes from 160° to 155°, with no borderline range (spec section 9).
- `lowering` and `speed` leave the squat profile. Their values stay on screen, where
  `RepChecksPanel` and `RepTable` already show them.
- Profile order: feet, balance, depth, full stand.

## Units (spec section 6)

- `replay.ts`: the live rise speed is measured from 0.2 s before to 0.2 s after, on the
  same ten samples a second as the review, and only inside the set. Between neighbouring
  frames "Best" read up to 40% more than "Faster". A longer time alone still left one rep
  at 11%.
- `atReviewRate` keeps the frames at 0, 0.1, 0.2 s... instead of counting from the last one
  kept, and the set window is searched on them too. Where the model lost the body, each mode
  carried on from a different frame: one rise lasted 2.8 s in one and 2.2 s in the other.
- The 100 cm check needs Valeria's clip with the stick.

## How each part is proved

| Part | Before | After |
|---|---|---|
| A | No real clip is tested | Seven clips tested; today's mistakes listed |
| B | Missing reps, false "phone moved" | Every judged rep found; trimmed and full clip agree; "Best" and "Faster" agree |
| C | Same fix for good and bad | "Bad squat" → chest; "Bad squat 2" → feet |
| D | 22 of 22 reps fail depth | Depth agrees with every rep judged `ok` or `fault` |
