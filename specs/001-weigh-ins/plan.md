# 001 Weigh-ins: technical plan

Spec: `spec.md` (approved). Tasks: `tasks.md`.

## 1. Approach
Vertical slice in the target layout `src/features/weigh-ins/{components,hooks,domain,data}`.
All rules live in pure domain functions with no React, no DOM and no storage, tested in
the existing node environment. UI and storage are thin layers around them.

## 2. Stack for this feature
Confirmed in the roadmap: React Router, React Hook Form + Zod, Recharts, date-fns,
TanStack Query, Prettier, React Testing Library + user-event.
Styling: **Tailwind CSS v4** with the design system in `../000-product/design-system.md`
(neobrutalist identity inherited from the coach, light theme only, bottom tab nav on mobile).
Tokens live in `@theme` in `src/styles/tailwind.css`; reusable pieces live in `src/shared/ui`.

### New dependencies
- Runtime: `react-router`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `recharts`, `react-is` (peer of Recharts), `date-fns`, `clsx`.
- Dev: `tailwindcss`, `@tailwindcss/vite`, `prettier`, `prettier-plugin-tailwindcss`, `@testing-library/react`, `@testing-library/dom` (peer), `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`.
- Before installing, check each one's peer dependencies against React 19 and the installed TypeScript version, and report anything that does not resolve cleanly.

## 3. Config changes
- `tsconfig.app.json`: set `"strict": true` explicitly. It is not written there today; make it unambiguous. Fix whatever it reveals, if anything.
- `vitest.config.ts`: include `src/**/*.test.{ts,tsx}`. Keep `environment: 'node'` as the default so domain tests stay DOM-free. Component tests opt in per file with `// @vitest-environment jsdom`. Add `src/test/setup.ts` (jest-dom matchers and RTL cleanup) as `setupFiles`. Update the comment in the config accordingly.
- Prettier: `.prettierrc` matching the existing code style (no semicolons, single quotes, as in the repo today), `.prettierignore` (`dist`, `public/wasm`, `public/dev`, lockfile), scripts `format` and `format:check`. Add `format:check` to `npm run check`. One initial formatting commit, separate from feature work.
- `.gitignore`: add `data/private/` for real seed data.
- Tailwind: register `@tailwindcss/vite` in `vite.config.ts` next to the existing `apiRoutes()` plugin. `src/styles/tailwind.css` starts with `@import "tailwindcss"` and an `@theme` block built from the design system; it resets the default colour, radius and shadow namespaces so only brand tokens exist (check in the first task that `--color-*: initial` and `--radius-*: initial` behave as expected in the installed version). Fonts stay loaded from `index.html`.
- **Coexistence with the coach CSS.** Tailwind's reset sits in a cascade layer; the existing unlayered `src/index.css` therefore still wins and the coach keeps working. Import `tailwind.css` first and `index.css` after it. Before and after this change, compare the coach screen by eye (idle, video loaded, analysed set) and fix any regression in `index.css` only. New code never reuses old class names.
- `vercel.json`: rewrite every non-`/api` path to `/index.html`, otherwise a refresh on `/weigh-ins` returns 404 in production. The Vite dev server already falls back to `index.html`.
- Rules from the existing config to respect: `erasableSyntaxOnly` (no enums, no namespaces, no constructor parameter properties; use union types and `as const` objects) and `verbatimModuleSyntax` (use `import type`).

## 4. Folder layout
```
src/
  app/
    AppShell.tsx            navigation + <Outlet/>
    routes.tsx              route table
    providers.tsx           QueryClient + RepositoryProvider
    repositories.tsx        RepositoryContext + useRepositories()
  features/
    weigh-ins/
      domain/
        constants.ts        MIN/MAX_WEIGHT_KG, MAX_DAILY_JUMP_KG, MIN_DAYS_FOR_TREND
        types.ts            IsoDate, WeighIn, WeekSummary
        dates.ts            todayIso(now), weekStartOf(date)
        weight-input.ts     parseWeightInput(raw)
        validation.ts       createWeighInSchema(today), findPlausibilityWarning
        summary.ts          summarizeWeeks(entries, today)
        format.ts           formatKg, formatChange, formatDate
      data/
        weigh-in-repository.ts          the interface
        local-storage-weigh-in-repository.ts
        in-memory-weigh-in-repository.ts
      hooks/
        useWeighIns.ts      useWeighInsQuery, useSaveWeighIn, useUpdateWeighIn, useRemoveWeighIn
      components/
        WeighInForm.tsx
        WeekCard.tsx
        WeightChart.tsx     lazy-loaded
        RangeSelector.tsx
        EmptyState.tsx
      WeighInsPage.tsx
  styles/
    tailwind.css            @import "tailwindcss" + @theme tokens + base layer
  shared/
    storage/json-storage.ts   safe read/write + availability check
    ui/                       Button, Panel, Tag, Notice, Field, Segmented,
                              DataTable, Meter, EmptyBlock, ConfirmDialog, Nav
  pages/
    CoachPage.tsx             moved from src/App.tsx, unchanged logic
    StyleGuidePage.tsx        development only, route /styleguide
```
Existing coach files stay where they are in this feature. `src/App.tsx` is renamed to
`src/pages/CoachPage.tsx` (a pure move, no logic change) and mounted at `/coach`.
Migrating the coach into `features/coach` is a separate task in a later spec.
Naming follows the repo: components `PascalCase.tsx`, hooks `useX.ts`, lib/domain `kebab-case.ts`.

## 5. Domain design
```ts
type IsoDate = string                       // 'YYYY-MM-DD', local calendar date
type WeighIn = { date: IsoDate; weightKg: number }
type WeekSummary = {
  weekStart: IsoDate                        // Monday
  entries: WeighIn[]                        // sorted by date
  daysLogged: number
  averageKg: number | null
  changeKg: number | null
  isPartial: boolean                        // the current week
}

todayIso(now: Date): IsoDate
weekStartOf(date: IsoDate): IsoDate
parseWeightInput(raw: string): number | null
summarizeWeeks(entries: readonly WeighIn[], today: IsoDate): WeekSummary[]   // newest first
findPlausibilityWarning(entries: readonly WeighIn[], candidate: WeighIn): { nearest: WeighIn; differenceKg: number } | null
createWeighInSchema(today: IsoDate): ZodSchema
```
Decisions:
- **Dates are local calendar dates, never UTC.** Use `parseISO` on date-only strings (local midnight), `startOfWeek(..., { weekStartsOn: 1 })`, `addDays`, `differenceInCalendarDays` and `format(..., 'yyyy-MM-dd')`. Never `new Date('YYYY-MM-DD')` and never `toISOString().slice(0, 10)` for a local date: both can land on the wrong day near midnight. `today` is always passed in, so tests need no fake timers.
- `summarizeWeeks` returns **every week from the first entry's week to today's week**, including weeks with no data (`daysLogged: 0`, `averageKg: null`). That is what makes "previous calendar week has no data" (criterion 5) fall out naturally. The UI shows such a week as "No entries".
- `changeKg` needs both weeks to have at least `MIN_DAYS_FOR_TREND` days and the previous week to be the immediately preceding calendar week.
- Averages are computed from the full-precision values and **never rounded in the domain**. Rounding is display only. Tests compare with `toBeCloseTo`, because `79.4 - 80.0` is not exactly `-0.6` in floating point.
- `findPlausibilityWarning` compares with the **nearest logged day by calendar distance, ties go to the earlier day**, and ignores the entry being replaced or edited.
- `parseWeightInput` trims, accepts `,` or `.`, rejects empty and non-numeric input, returns `null` for them. The weight field is `type="text"` with `inputMode="decimal"`, because `type="number"` handles the comma inconsistently across browsers.
- Display: `Intl.NumberFormat('en-GB')` with one decimal; the change uses `signDisplay: 'exceptZero'`. Add a test that a change which rounds to zero shows no sign.

## 6. Data layer
```ts
interface WeighInRepository {
  list(): Promise<WeighIn[]>                              // ascending by date
  save(entry: WeighIn): Promise<void>                     // upsert by date
  update(previousDate: IsoDate, entry: WeighIn): Promise<void>   // atomic, may change the date
  remove(date: IsoDate): Promise<void>
}
```
- Async on purpose, even though `localStorage` is synchronous, so the backend swap in M4 changes only the implementation.
- Storage key `ai-coach.weigh-ins.v1`, value `{ version: 1, entries: WeighIn[] }`, validated with Zod on read.
- Invalid stored data: keep a copy of the raw string under `ai-coach.weigh-ins.v1.corrupt`, start empty and show a notice. Never silently overwrite data we could not read.
- `json-storage.ts` wraps every access in try/catch, as `explain.ts` already does. If storage is unavailable at startup, use `InMemoryWeighInRepository` and show a banner: "Your data will not be saved on this device."
- `RepositoryProvider` creates the repository once and exposes it through Context. Hooks call `useRepositories()`, never `localStorage` directly. Tests pass an in-memory repository through the same provider.

## 7. Query layer
- TanStack Query, key `['weigh-ins']`, `staleTime: Infinity` (data is local), mutations invalidate the key.
- Summaries are **derived during render** from the query data with `summarizeWeeks`, not stored in state and not recomputed in effects.
- No `useEffect` for derived data. No `useMemo` unless a measurement shows a need.

## 8. UI
Routes: `/` redirects to `/weigh-ins`, `/weigh-ins`, `/coach`, and `/styleguide` in development only.
`AppShell` renders the `Nav` (bottom tab bar on mobile, top bar from 640px) with Weigh-ins and Coach, and the content column from the design system.
Visual rules, tokens, components and the weigh-in screen patterns come from `../000-product/design-system.md`; components in this feature compose the primitives in `src/shared/ui` and use no raw colours.
- **WeighInForm** (React Hook Form + `createWeighInSchema`): date input defaulting to today, weight text input, Save. Submit runs one confirmation step when needed, listing every reason: "An entry for this date exists (79.0 kg), replace it?" and/or the plausibility warning. One extra confirmation, not two dialogs. Edit mode fills the form from an entry and calls `update`.
- **WeekCard**: week range, `daysLogged` of 7, average, change or "not enough data", "so far" label when partial, the daily rows with gaps visible, edit and delete per row. Delete uses `ConfirmDialog`.
- **WeightChart** (Recharts `ComposedChart`): daily points plus the weekly average line, positioned at the middle of each week. Loaded with `React.lazy` so the coach route does not pay for it. Range selector: 4 weeks, 12 weeks, all.
- **EmptyState**: explains what to do and shows the form; chart shows its own empty state under 2 entries.
- Labels on every field (also what the tests query by).

## 9. Test strategy
Test first for every domain function. Each acceptance criterion maps to a test:

| Criteria | Level | Where |
|---|---|---|
| 1, 2, 3, 4, 5, 13 | unit, node | `summary.test.ts`, `dates.test.ts` |
| 7, 8, 9, 10 | unit, node | `validation.test.ts`, `weight-input.test.ts` |
| 12 | integration, jsdom | `local-storage-weigh-in-repository.test.ts` (new instance over the same storage) |
| 6 | component, jsdom | `WeighInForm.test.tsx` |
| 8, 10 (UI side) | component, jsdom | `WeighInForm.test.tsx` |
| 11 | component, jsdom | `WeighInsPage.test.tsx` |
| 4.2 edit and delete | component, jsdom | `WeekCard.test.tsx` |

Extra cases beyond the criteria: week boundary on Sunday/Monday, a week crossing a DST change, weights at exactly 20 and 400, corrupt stored JSON, unavailable storage.
Charts are not unit-tested for pixels; test the data fed to the chart and the empty state.

## 10. Risks
- Peer dependency mismatches with React 19 or the newest TypeScript. Checked in the first task.
- `useEffect` misuse coming from Angular habits; the plan removes the need (derive in render).
- Week boundaries and DST; covered by dedicated tests.
- Recharts bundle size; mitigated by lazy loading.
- Tailwind's reset or theme resets changing the look of the coach screen; mitigated by cascade layers, import order and the before/after comparison in the tooling task.
- Recharts styling drifting from the coach's hand-drawn chart; the design system fixes the chart look and the style guide page shows it.
- Averages will differ slightly from the trainer's spreadsheet because of the week anchor (decided in the spec).
