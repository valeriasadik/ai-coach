# 007 part 1 — plan

## Data

- `FrameSample` gains `kneeY` (near-side knee height, normalized). Depth
  "hip reaches knee height" compares `hipY` with `kneeY` at the bottom.
- `FramingFrame` = the 33 normalized points of a sampled frame. Kept in memory
  only, never stored or sent.

## Domain (all pure, all tested)

- `domain/framing.ts` — `checkFraming(frames, frameSize, expectedView)`:
  whole body, distance, view, phone steady, visibility. Each check is
  `ok | fix | unknown` with one sentence.
- `domain/reps.ts` — `Rep` gains `pauseSeconds` (time near the bottom).
- `domain/checks.ts` — check types, `repScore`, set summary.
- `domain/exercises/squat.ts` — the squat profile: view, tempo target, the five
  checks and the fix rules.
- `domain/fix.ts` — `chooseFix`: first check by priority that is not met in at
  least a third of the measured reps; template text with numbers.
- `domain/review.ts` — `reviewSet(input, profile)`: runs analysis, framing,
  checks and fix; the one object the UI reads.

## UI

- Before a video: "How to film" tips.
- After analysis: Set-up card (framing), One fix card, the existing comparison
  table, a Checks panel with one row per rep ("4 of 5 checks met", phases,
  expandable list). Status words, not colours.

## Explain (tokens)

- Model `claude-haiku-5-5`, `max_tokens` 250.
- The browser caches each answer by a hash of the payload: same set, no request.

## Squat checks

| Check | Rule | Needs |
|---|---|---|
| Hip to knee height | hipY ≥ kneeY − 0.01 at the bottom | side view |
| Full stand at the top | knee angle ≥ 160° after the rise | — |
| Trunk like your most upright rep | lean ≤ most upright + 5° | side view |
| Lowering 2 s or more | descent ≥ 2 s | — |
| Rise speed held | ≥ 90% of the fastest rep | — |

All checks of a rep are "Not measured" when its confidence is under 0.5.
