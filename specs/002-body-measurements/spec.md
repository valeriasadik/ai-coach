# 002 Body measurements

Status: implemented (2026-12-18). Written and implemented on request with the defaults in section 9; review them. Milestone: M1.
Parent: `../000-product/spec.md`.

## 1. Goal
Log body perimeters every two weeks, see each measurement's latest value and how much
it has changed since the previous session and since the start, and know when the next
session is due. The biweekly review (M3) will read these numbers together with the
weekly weight averages.

## 2. Users and context
Single user, with a tape measure, usually at home in the morning. Local data only.

## 3. Domain model
`MeasurementType`, eleven perimeters, in this order:

| Key | Label | Where |
|---|---|---|
| `chest` | Chest / back | Around the chest at nipple height |
| `shoulders` | Shoulders | Around the widest part of the shoulders |
| `arm` | Arm | Around the biceps, arm relaxed |
| `waistHigh` | Upper waist | 3 cm above the navel |
| `waistLow` | Lower waist | 3 cm below the navel |
| `hip` | Hip | Around the hip bones |
| `glute` | Glutes | Around the widest part of the glutes |
| `thighHigh` | Upper thigh | Just below the glutes |
| `thighMid` | Mid thigh | Halfway between hip and knee |
| `calf` | Calf | Widest part |
| `neck` | Neck | Below the Adam's apple |

`MeasurementSession`
- `date`: ISO calendar date, one session per date.
- `values`: a value in cm for any subset of the types. At least one is required.

`MeasurementProgress` (derived, never stored), one per type:
- `latest`: the most recent value and its date, or `null` if never measured.
- `changeSincePrevious`: latest minus the previous value **of that type**, or `null`.
- `changeSinceStart`: latest minus the first value of that type, or `null` if there is only one.

## 4. Behaviours
### 4.1 Log a session
- Form with a date (default today) and the eleven fields, each optional, each with its "where to measure" hint.
- Saving on a date that already has a session replaces it, after confirmation.

### 4.2 Edit and delete
- Any session can be edited (date and values) or deleted after confirmation.

### 4.3 Progress
- A table with one row per type: latest value, change since previous, change since start.
- Types never measured show a dash, not zero.

### 4.4 Trend
- A line chart of one measurement over time, chosen with a selector. Default: upper waist.
- With fewer than 2 values for the selected type, an empty state replaces the line.

### 4.5 History
- Sessions newest first: date, how many of the 11 were measured, edit and delete.

### 4.6 Next session
- Shows when the next session is due: 14 days after the latest one. "Due today" or "Overdue by N days" when the date has passed. With no sessions: "Take your first measurements".

## 5. Rules
### 5.1 Validation (blocks saving)
- Each filled value is a number between `MIN_CM` (10) and `MAX_CM` (250), at most 1 decimal. Comma accepted.
- At least one value is filled.
- The date is valid and not in the future.

### 5.2 Plausibility (warns, never blocks)
- For each filled value, compare with the previous value of the same type (the most recent one dated before this session). A difference above `MAX_JUMP_CM` (4) is listed in the confirmation.
- Raw values are stored as entered.

### 5.3 Progress maths
- "Previous" and "start" are per type, skipping sessions where that type was not measured.
- Changes are differences in cm, rounded to one decimal for display only.
- Colour never judges a change: a smaller waist and a bigger glute can both be the goal.

### 5.4 Display
- `79.0 cm`, changes `+1.0 cm` / `-2.5 cm`, no sign when it rounds to zero. Dates as `18 Dec 2026`. UI in English.

## 6. Persistence
- `MeasurementRepository` with the same contract as weigh-ins (list, save, update, remove; one record per date).
- `localStorage` key `ai-coach.measurements.v1`, versioned document, corrupt data set aside under `.corrupt`.

## 7. Acceptance criteria (invented numbers)
1. Given sessions on 1 Dec (`waistHigh` 81) and 15 Dec (`waistHigh` 80) then upper waist shows latest `80.0 cm`, since previous `-1.0 cm`, since start `-1.0 cm`.
2. Given `arm` measured on 1 Dec (30) and 15 Dec (31) but not on 8 Dec then arm's previous is 1 Dec: change `+1.0 cm`.
3. Given a type measured only once then since previous and since start show a dash.
4. Given a type never measured then its row shows dashes.
5. Given a form with all fields empty then saving is blocked with "Fill in at least one measurement."
6. Given `9.9`, `250.1` or `80.25` in a field then saving is blocked with a message on that field.
7. Given `80,5` then it is stored as `80.5`.
8. Given a future date then saving is blocked.
9. Given a session exists on the date then saving asks to replace it and keeps one session.
10. Given the previous neck value is 34 and I enter 26 then the confirmation lists the 8 cm jump and I can still save.
11. Given the latest session was 14 or more days ago then the page says the next session is due; otherwise it shows the due date.
12. Given I reload the page then my sessions are still there.
13. Given fewer than 2 values for the selected type then the trend shows its empty state.

## 8. Out of scope
Importing the spreadsheet history, progress photos, body-fat estimates, reminders and notifications, per-side (left/right) measurements.

## 9. Decisions
- Eleven types from the trainer's sheet; all optional per session.
- `MIN_CM = 10`, `MAX_CM = 250`, one decimal, `MAX_JUMP_CM = 4`, `SESSION_INTERVAL_DAYS = 14`. Tune after real use.
- Default trend type: upper waist.
