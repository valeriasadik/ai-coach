# 001 Weigh-ins

Status: implemented (2026-12-18). Milestone: M1. Parent: `../000-product/spec.md`.

## 1. Goal
Let me log my body weight every day, see it grouped by week, and get a weekly average
and its change versus the previous week. The average, not the daily number, is what
later decisions (biweekly review) will use, because daily weight is noisy.

## 2. Users and context
Single user, on a phone at home or at the gym. Local data only for now.

## 3. Domain model
`WeighIn`
- `date`: calendar date, ISO `YYYY-MM-DD`, unique per entry (one entry per day).
- `weightKg`: number, up to 2 decimals (for example 79.75).

No time of day, no notes, no photos in this spec.

`WeekSummary` (derived, never stored)
- `weekStart`: the Monday of the week (ISO date).
- `entries`: the weigh-ins of that week.
- `daysLogged`: number of entries, 0 to 7.
- `averageKg`: mean of the logged days, `null` when none.
- `changeKg`: `averageKg` minus the previous week's `averageKg`, `null` when not computable (see 5.4).
- `isPartial`: true for the current, unfinished week.

## 4. Behaviours
### 4.1 Log a weight
- A form with date (default today) and weight in kg.
- Saving an entry for a date that already has one replaces it, after the user confirms.
- Dates in the future are rejected.

### 4.2 Edit and delete
- Any entry can be edited (date and weight) or deleted.
- Deleting asks for confirmation. Nothing is permanent without it.

### 4.3 History
- Entries are listed newest week first, grouped by week.
- Each week shows its daily entries, `daysLogged` out of 7, the average and the change.
- Missing days are visible as gaps, not as zeros.

### 4.4 Chart
- One chart: daily points plus the weekly average line.
- Range selector: last 4 weeks, last 12 weeks, all.
- With fewer than 2 entries the chart shows an empty state instead of a line.

### 4.5 Empty state
- With no entries the screen explains what to do and offers the form. No blank page.

## 5. Rules
### 5.1 Validation (blocks saving)
- `weightKg` is a number, at least `MIN_WEIGHT_KG` (20) and at most `MAX_WEIGHT_KG` (400).
- At most 2 decimals. A comma is accepted as decimal separator and converted.
- `date` is a valid date and not in the future.

### 5.2 Plausibility (warns, never blocks)
- If the new weight differs from the nearest logged day by more than `MAX_DAILY_JUMP_KG` (2 kg), show a warning asking to confirm the value. The user can still save it.
- The raw value is stored exactly as entered. It is never corrected silently.

### 5.3 Weekly average
- Weeks run Monday to Sunday.
- `averageKg` is the arithmetic mean of the days that have an entry. Days without an entry are skipped, never counted as zero.
- The average is rounded to 1 decimal only for display; calculations use the full value.

### 5.4 Weekly change
- `changeKg` = this week's average minus the previous week's average.
- It is computed only when both weeks have at least `MIN_DAYS_FOR_TREND` (3) logged days. Otherwise it is `null` and the UI says "not enough data" instead of showing a number.
- The previous week is the immediately preceding calendar week. If that week has no data, `changeKg` is `null`; weeks are never skipped.
- The current partial week is shown with an average so far, labelled "so far", and its change uses the same rule.

### 5.5 Display
- Unit kg. Dates shown as `18 Dec 2026` (`en-GB`). All UI text in English.

## 6. Persistence
- Through a `WeighInRepository` interface (list, save, update, remove). `update` changes an entry and its date in one atomic step.
- First implementation stores in `localStorage` under a versioned key.
- Reads and writes are wrapped so blocked storage never crashes the app; if storage is unavailable the user is told their data will not persist.

## 7. Acceptance criteria
Examples use invented numbers.

1. Given weeks with logged days `80.0, 79.0, 81.0` (Mon, Wed, Fri) when the week is summarised then `daysLogged = 3` and `averageKg = 80.0`.
2. Given a week with one entry of `79.0` and six missing days then `averageKg = 79.0` (not divided by 7) and `daysLogged = 1`.
3. Given week A average `80.0` with 5 days and the next week average `79.4` with 4 days then `changeKg = -0.6`.
4. Given the next week has only 2 logged days then `changeKg = null` and the UI shows "not enough data".
5. Given the previous calendar week has no entries then `changeKg = null`, even if an older week has data.
6. Given an entry already exists for a date when I save another for that date and confirm then the old one is replaced and there is still one entry for that date.
7. Given I enter `19.9` or `400.1` then saving is blocked with a clear message.
8. Given the last logged weight is `79.0` and I enter `82.5` then I see a warning and can still save.
9. Given I enter `79,5` then it is stored as `79.5`.
10. Given a future date then saving is blocked.
11. Given no entries then the empty state is shown and the chart shows no line.
12. Given I reload the page then my entries are still there.
13. Given a week where Sunday is the last day and an entry dated Sunday then it belongs to that week, not the next.

## 8. Out of scope
- Importing my historical weights from the trainer's spreadsheet (separate small spec).
- Body measurements (spec 002), goals, trend-based recommendations, reminders.
- Backend, sync, multiple users.

## 9. Decisions
Status: approved.
- Weeks run Monday to Sunday (calendar weeks), not 7-day blocks from the first entry as the trainer's spreadsheet does. Averages in the app will therefore not match the spreadsheet exactly.
- `MIN_DAYS_FOR_TREND = 3`.
- `MAX_DAILY_JUMP_KG = 2`. It exists to catch typing mistakes (for example 97 instead of 79), not to judge progress. Both thresholds are named constants, to be tuned after a few weeks of real use.
- No "same as yesterday" shortcut in this spec.
