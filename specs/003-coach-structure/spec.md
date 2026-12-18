# 003 Coach code structure

Status: implemented (2026-12-18). Refactor, no behaviour change.

## Problem
The coach was the original prototype and lived at the root of `src/` (`components/`,
`hooks/`, `lib/`, `types.ts`, `pages/CoachPage.tsx`), while weigh-ins and measurements
live in `src/features/<feature>/`. Two layouts in one repo make it unclear where new
code goes, and `lib/` mixed pure maths with browser, canvas and network code.

## Goal
All coach code under `src/features/coach/`, in the same layers as the other features:

| Folder | Holds | May import |
|---|---|---|
| `domain/` | Pure maths: samples, signal, reps, set analysis, chart geometry, joint geometry, joint choice, monotonic clock | Nothing from React, the DOM, MediaPipe or storage |
| `media/` | Browser adapters: seeking a `<video>`, drawing labels on a `<canvas>` | DOM, `domain/` |
| `data/` | The client for `/api/explain` and its daily limit | `fetch`, shared storage, `domain/` |
| `hooks/` | React state around the MediaPipe model, the overlay loop and the analysis walk | everything above, MediaPipe |
| `components/` | Presentation | `hooks/`, `domain/`, `data/` |
| `CoachPage.tsx` | Wires it together | all of the above |

## Rules
- No logic changes. Every existing test keeps passing, moved next to its code.
- `domain/` stops importing MediaPipe types: it declares the small point shapes it reads
  (`x`, `y`, `z`, `visibility`). MediaPipe's landmarks fit them, so callers do not change.
- `overlay.ts` is split: choosing which joints to number is domain; drawing them is media.
- `api/explain.ts` stays where Vercel expects it.
- Styling stays in `src/index.css`; moving the coach to Tailwind is a separate task.

## Done when
- `src/components`, `src/hooks`, `src/lib` and `src/types.ts` no longer exist.
- `npm run check` and `npm run build` pass; the coach screen renders unchanged.
- Analysing a real clip gives the same table as before (manual check by Valeria: the
  test videos are personal and stay on her machine).
