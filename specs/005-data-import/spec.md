# 005 — Back up and import data

Status: implemented. Version 2 of the format (2026-12-29) adds an optional `trainingPlan`, see
`../011-training-log/spec.md`. Version 1 files still import.

## Why

The real history (weights since 3 Sep 2026, measurements since 8 Sep 2026)
lives in the trainer's spreadsheet. The app is only useful once that history is
in it. The same file format also gives a backup before storage moves to the
backend (M4), and a way to move data from the laptop to the phone.

## Scope

- A versioned JSON file format, `ai-coach-backup` v1: weigh-ins and measurement
  sessions exactly as the domain stores them.
- **Export:** download everything on this device as one file.
- **Import:** choose a file, see what it will change, confirm. Nothing is
  written before the confirmation.
- A "Your data" screen at `/data`, linked from the foot of Weight and
  Measurements.

Out of scope: reading the trainer's xlsx or PDF in the app. That conversion is
a one-off done outside the repo; its output goes to `data/private/`, which is
gitignored. Real data is never committed.

## File format

```json
{
  "format": "ai-coach-backup",
  "version": 1,
  "exportedAt": "2026-12-20T14:30:00.000Z",
  "weighIns": [{ "date": "2025-10-01", "weightKg": 70.4 }],
  "measurements": [{ "date": "2025-10-05", "values": { "chest": 95 } }]
}
```

## Rules

- The file is validated with the same limits as the forms: weight 20–400 kg
  with at most 2 decimals; measurements 10–250 cm with at most 1 decimal; real
  `YYYY-MM-DD` dates, none in the future; at most one record per date; a
  session has at least one value. One bad record rejects the whole file, and
  every problem is listed with where it is.
- Import merges: a date that exists on the device and in the file takes the
  file's record. Records only on the device stay.
- The preview counts, per kind, what is new, what replaces a different record
  and what is already identical.
- Jump warnings (2 kg / 4 cm) do not apply to imports: the file is a history,
  not a typing mistake.

## Acceptance

1. Choosing a valid file shows "N new, N replace, N unchanged" for weigh-ins
   and for measurements, and an Import button.
2. Confirming writes the records; Weight and Measurements show them at once.
3. An invalid file shows the problems and imports nothing.
4. Export downloads a file that imports back to the same data.
