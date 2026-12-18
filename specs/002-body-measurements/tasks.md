# 002 Body measurements: tasks

Spec: `spec.md`. Plan: `plan.md`. One commit per task; `npm run check` green before each.

- [x] **T01 Extract shared dates, numbers and dated-record storage** (done 2026-12-18; 001 behaviour unchanged, its tests moved with the code) (refactor, no behaviour change; all 001 tests pass)
- [x] **T02 Measurement types, validation and jump detection** (done 2026-12-18) (criteria 5–8, 10)
- [x] **T03 Progress and schedule** (done 2026-12-18) (criteria 1–4, 11, series for the chart)
- [x] **T04 Repositories, providers and hooks** (done 2026-12-18; both repositories share the browser storage and the corrupt-data notice) (criteria 9 at data level, 12)
- [x] **T05 Select primitive and measurement form** (done 2026-12-18; Field gained an optional hint) (criteria 5–10 in the UI; Select added to the style guide)
- [x] **T06 Page with progress, history and next session; route and nav** (done 2026-12-18; nav tab labelled Measures to fit three tabs on a phone; on phones the progress table hides vs start and the date) (criteria 1–4, 11 in the UI; edit and delete)
- [x] **T07 Trend chart** (done 2026-12-18; x-axis ticks on the session dates) (criterion 13)
- [x] **T08 Acceptance pass** (done 2026-12-18; walked through in headless Chrome on the production build at 390 px) (browser walk-through at 390 px, `npm run check`, `npm run build`, update roadmap and spec status)
