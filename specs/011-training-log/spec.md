# 011 — Training log: my workouts, their history and what they train

Status: approved (2026-12-29), with the proposals in section 10.
Parent: `../000-product/spec.md` (4.3 routine, 4.6 coach). Builds on 005 (import).

## 1. Why

I train again on **2 January 2027**. My routine, the loads of my last sessions and the
demo videos are in the trainer's spreadsheet, which is hard to use on a phone between sets.

Weights and measurements need nothing new: the app already stores them, imports them and
draws them (001, 002, 005). Only the workouts are missing.

## 2. Goal

At the gym, on my phone: open today's workout, see what I lifted last time, watch the demo
if I need it, and log today's sets. At home: see how each exercise has evolved.

## 3. Scope

Four parts, in this order. Each one is useful without the next.

### A. My plan and my history in the app
1. The import file (005) gains a **training plan**: workouts, their exercises (sets, reps,
   tempo, demo link) and the earlier sessions. Version 2 of the format; version 1 files
   still import.
2. A new **Workouts** tab lists the workouts: Push 1, Pull 1, Push 2, Pull 2. It suggests
   the one that follows the last one logged, and any other can be opened.
3. A workout shows its exercises in order, each with its target and the last load.
4. The warm-up is a plain list with links, above the exercises.

### B. Log a workout
1. For each exercise: one row per planned set, with load and reps. The load starts filled in
   with the last comparable one, reps start empty. Sets can be added or left out. A new load
   also goes to the next sets that are still to be done.
2. Per exercise: "Different machine" and an optional short note.
3. Every change is saved at once, so a closed browser loses nothing.
4. A logged workout can be edited, or deleted after confirmation.

### C. One exercise
Opened by tapping an exercise anywhere. It shows:
1. **Watch demo**: opens the link in a new tab. Not an embedded player: that would load
   YouTube's trackers inside an app that holds health data.
2. **Evolution**: a chart of the load per session, and a table with the reps.
3. **Muscles** (part D).

### D. The body figure
1. A drawn body, front and back. Main muscles in `accent`, helping muscles in
   `accent-soft` with an outline, the rest neutral. The same information as text beside it.
2. **It is interactive:** tapping a muscle, or reaching it with the keyboard, shows its name
   and which exercises of my plan train it, each one a link.
3. It is our own SVG: no new dependency, and no licence to check.

## 4. Domain model

`Exercise` (catalogue, in the repo): `id`, `name`, `primary` and `secondary` muscles,
`loadMeaning`: `'lifted'` or `'assistance'`.

`Muscle`, 16: `chest`, `front-delts`, `side-delts`, `rear-delts`, `biceps`, `triceps`,
`forearms`, `abs`, `lats`, `upper-back`, `lower-back`, `glutes`, `quads`, `hamstrings`,
`adductors`, `calves`.

`TrainingPlan` (imported, never in the repo): warm-up and workouts. Each planned exercise
has `exerciseId`, `sets`, `reps`, `perSide`, `tempo`, `demoUrl` and `earlier`, the sessions
from the spreadsheet.

`EarlierSession`: `number` (1, 2, 3…), `load`, optional `reps`, `differentSetup` and `note`.
**The spreadsheet has no dates**, so these are numbered, never given an invented date.

`WorkoutSession`: `date`, `workoutId`, and per exercise its `unit`, its sets (load and `reps`,
either of which can be empty while I train), `differentSetup` and `note`. One per date, so it fits the existing `DatedRecordRepository`.

`Load`: `value` and `unit`: `kg`, `lb` or `plates`, plus `extraKg` for the small add-on
weight of a plate machine.

## 5. Rules

1. **Only comparable loads are compared**: same exercise, same unit, not marked as a
   different setup. Another setup appears as hollow points, not joined to the line. Another unit has its own
   chart, with a switch between them: 13 plates has no place on an axis of kg.
2. **Plates are never turned into kg.** Each machine's plate weighs something different.
3. **Assistance is not load.** On the assisted pull-up a smaller number is harder. The chart
   says so on its axis, and the change reads "10 kg less assistance".
4. A point is the hardest set of that session: the heaviest, or the one with least assistance. Its reps are always shown beside it: the same
   load with more reps is also a change.
5. The chart shows earlier sessions by number first, then logged ones by date, with a visible
   break between them.
6. Changes are facts, not grades: "+14 kg since session 1". Same colour up or down
   (design system).
7. **The app does not tell me what to lift.** It shows what I lifted last time. After a break,
   that number is a reference and not a target, and the workout says so when the last logged
   session is more than 14 days old, or has no date.
8. The muscles are general anatomy, chosen by hand and marked as such. They are not measured
   on me.
9. Limits: load 0–500 with at most 2 decimals; reps 0–100; no future dates.
10. Notes may hold health details (an ache, an injury). They stay on the device, or
    on our own server for people who sign in and agree (spec 006), and are never sent to an LLM.

## 6. Data and content

- The repo gets the exercise catalogue (common names and muscles) and an **invented** demo
  plan. My routine, its links and my loads stay in `data/private/`.
- Converted on 2026-12-29 into an import file in `data/private/`: 24 exercises and 190
  entries, with a readable copy in `training-history-review.md`.
- Storage keys: `ai-coach.training-plan.v1`, `ai-coach.workouts.v1`.
- The export (005) includes the plan and the workouts, so a backup is complete.

## 7. Acceptance (invented numbers)

1. Importing a version 2 file shows how many workouts, exercises and earlier sessions it
   brings before saving. A version 1 file still imports.
2. An exercise with earlier loads 40, 42.5 and 45 kg opens with 45 kg filled in.
3. If the last load is marked as a different setup, the last comparable one is filled in.
4. Earlier loads "13 plates" and "30 kg" are not joined, and no change is shown between them.
5. Assistance from 50 to 40 kg reads "10 kg less assistance", not "−10 kg".
6. 12.5 kg × 8, 6, 5 and later 12.5 kg × 10, 10, 10 shows no change in load, and both sets of
   reps are visible.
7. Reloading in the middle of a workout keeps the sets already typed.
8. After logging Push 1, the tab suggests Pull 1. After Pull 2, Push 1.
9. Tapping the glutes lists every exercise of the plan that trains them, main ones first.
10. The figure works with the keyboard, and its muscles can be read without seeing it.
11. An exercise without a demo link shows no button.
12. All of it is usable at 375 px wide, with targets of at least 44 px.

## 8. Out of scope

Rest timer, automatic progression or deload, editing the plan in the app, linking a coach
video to a set (it comes with "save and compare"), reading the xlsx in the app, embedded
video.

## 9. For 2 January

- **Needed at the gym:** A, B, and C with the demo link. **Can follow days later:** D.
- **The app must open on the phone.** The site is already on Vercel, which publishes `main`:
  merging this branch is enough, with no backend or accounts. My data does not travel with
  the site; I import my file once on the phone.
- **Until there is a backend, the data lives in the phone's browser.** iPhones may delete a
  website's data after some days without use. Adding it to the home screen and downloading a
  backup each week lowers the risk.

## 10. Decisions

| # | Question | Decision |
|---|---|---|
| 1 | What `**` means in the spreadsheet | Another machine or gym: those points are not joined |
| 2 | Order of the workouts | Push 1, Pull 1, Push 2, Pull 2, then again |
| 3 | Dumbbell loads | The weight of one dumbbell |
| 4 | Demo for the hip adduction machine | The link in the sheet is cut off, so it has none for now |
| 5 | Demo for the glute-focused leg press | The sheet has a different exercise in that place, so it has none for now |
