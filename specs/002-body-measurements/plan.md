# 002 Body measurements: technical plan

Spec: `spec.md`. Tasks: `tasks.md`. Design: `../000-product/design-system.md`.

## 1. Approach
Same vertical-slice layout as 001: `src/features/measurements/{components,hooks,domain,data}`.
No new dependencies.

## 2. Shared code extracted first (no behaviour change)
Two features now need the same pieces, so they move out of `weigh-ins` before measurements start:
- `src/shared/dates/`: `IsoDate`, `todayIso`, `isIsoDate`, `formatDate`, `formatShortDate`, and the `useToday` hook. Week helpers stay in weigh-ins.
- `src/shared/numbers/`: decimal input parsing (`parseDecimalInput`, `countDecimals`) and signed one-decimal formatting with a unit.
- `src/shared/storage/dated-records.ts`: a generic store for "one record per calendar date": pure transitions (`withSaved`, `withUpdated`, `withRemoved`), `DatedRecordRepository<T>`, an in-memory implementation, a versioned localStorage implementation parameterised by key and Zod item schema, and a shared contract test.
- `WeighInRepository` becomes `DatedRecordRepository<WeighIn>`. The weigh-in repositories become thin wrappers. All 001 tests keep passing unchanged except imports.

## 3. Domain
```ts
type MeasurementType = 'chest' | 'shoulders' | ... // 11 keys, ordered as in the spec
const MEASUREMENT_TYPES: readonly { key; label; hint }[]
type MeasurementValues = Partial<Record<MeasurementType, number>>
type MeasurementSession = { date: IsoDate; values: MeasurementValues }

createMeasurementSchema(today)          // form text in, MeasurementSession out
findJumps(sessions, candidate, { ignoreDate }) // [{ type, previous: { date, valueCm }, differenceCm }]
summarizeProgress(sessions)             // MeasurementProgress[] in type order
nextSessionDue(sessions, today)         // { status: 'none' } | { status: 'scheduled', dueDate } | { status: 'due', overdueDays }
seriesFor(sessions, type)               // [{ date, valueCm }] oldest first, for the chart
```
- Form input is `{ date: string; values: Record<MeasurementType, string> }`; empty strings mean "not measured".
- Comparisons in tenths of a cm (whole numbers) to avoid float noise, as weigh-ins do in hundredths of a kg.

## 4. Data and state
- `MeasurementRepository = DatedRecordRepository<MeasurementSession>`, key `ai-coach.measurements.v1`.
- `Repositories` gains `measurements`; `AppProviders` builds it with the same storage and the same corrupt-data callback.
- Hooks: `useMeasurementsQuery`, `useSaveMeasurement`, `useUpdateMeasurement`, `useRemoveMeasurement`, key `['measurements']`.

## 5. UI
- Route `/measurements`; nav gets a third tab between Weigh-ins and Coach.
- Page: title; "Next session" line; form Panel; Progress Panel (DataTable); Trend Panel (Select + line chart, lazy); History Panel (sessions with edit and delete); one ConfirmDialog for delete.
- New primitive `Select` in `src/shared/ui`, styled like `Field`, added to the style guide.
- Chart reuses `src/styles/chart-theme.ts`: ink line, blue points, yellow area.

## 6. Tests
Each acceptance criterion maps to a test: 1–4 and 11 in `progress.test.ts` / `schedule.test.ts`; 5–8 and 10 in `validation.test.ts` and the form test; 9 in the contract and form tests; 12 in the localStorage repository test; 13 in the trend panel test. Browser walk-through at the end, as in 001.
