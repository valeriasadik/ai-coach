# 001 Weigh-ins: tasks

Spec: `spec.md`. Plan: `plan.md`. Design: `../000-product/design-system.md`.
Rules: one task at a time, tests first for logic, `npm run check` must pass before a task is done.
Suggested git flow: branch `feat/001-weigh-ins`, one commit per task.
Criteria numbers refer to section 7 of the spec.

- [x] **T01 Tooling and config** (done 2026-12-18; 89 tests, `npm run check` and `npm run build` green; extra peer deps installed: `@testing-library/dom`, `react-is`; added `.gitattributes` to force LF)
  - Check peer dependencies of the new packages against React 19 and TypeScript; report problems before installing anything.
  - Install the dependencies listed in the plan (runtime and dev, including Tailwind v4 and its Vite plugin).
  - Set `strict: true` in `tsconfig.app.json` and fix anything it reveals.
  - Vitest: include `.test.tsx`, add `src/test/setup.ts`, keep `node` as the default environment.
  - Prettier config (with the Tailwind class-sorting plugin), ignore file, `format` and `format:check` scripts, add `format:check` to `check`. Format the repo in its own commit.
  - Add `data/private/` to `.gitignore`. Register the Tailwind plugin in `vite.config.ts`.
  - Done when: `npm run check` passes, one trivial jsdom component test runs and `npm run dev` still starts.

- [x] **T02 Domain constants, types and date helpers** (done 2026-12-18; added `weekDays`; tests pinned to Europe/Madrid in `vitest.config.ts`)
  - Files: `domain/constants.ts`, `types.ts`, `dates.ts`.
  - Tests first: `todayIso` uses the local date; `weekStartOf` returns Monday; a Sunday belongs to the week that started the previous Monday (criterion 13); a week that crosses a DST change still has 7 days.
  - Done when: tests pass.

- [x] **T03 Weight input parsing and validation** (done 2026-12-18; added `isIsoDate` and `countDecimals`; jump compared in whole hundredths to avoid float errors such as 32.02 - 30.02 > 2)
  - Files: `domain/weight-input.ts`, `validation.ts`.
  - Tests first: `79,5` becomes `79.5` (criterion 9); empty or non-numeric gives `null`; 19.9 and 400.1 are rejected, 20 and 400 are accepted (criterion 7); more than 2 decimals is rejected; a future date is rejected (criterion 10); `findPlausibilityWarning` warns above 2 kg from the nearest logged day, ties go to the earlier day, the entry being replaced is ignored, no warning with no entries (criterion 8).
  - Done when: tests pass.

- [x] **T04 Week summaries** (done 2026-12-18)
  - File: `domain/summary.ts`.
  - Tests first, one per criterion: 1 (average of 3 days), 2 (single day, not divided by 7), 3 (change of -0.6, use `toBeCloseTo`), 4 (fewer than 3 days gives `null`), 5 (empty previous week gives `null`, older data ignored). Also: weeks without data are included, newest first, `isPartial` only for the current week, no entries gives an empty list.
  - Done when: tests pass.

- [x] **T05 Display formatting** (done 2026-12-18; added short date and week range formats)
  - File: `domain/format.ts`.
  - Tests first: one decimal for averages, `+0.3 kg` and `-0.6 kg` with the sign, no sign when the rounded change is zero, date as `18 Dec 2026`.
  - Done when: tests pass.

- [x] **T06 Storage and repositories** (done 2026-12-18; storage tests use an in-memory KeyValueStorage instead of jsdom, only the browser probe runs under jsdom)
  - Files: `shared/storage/json-storage.ts`, `data/weigh-in-repository.ts`, `data/local-storage-weigh-in-repository.ts`, `data/in-memory-weigh-in-repository.ts`.
  - Tests first (jsdom): save then list is sorted ascending; save on an existing date replaces it (criterion 6, data level); `update` changes the date atomically; `remove`; a new repository instance over the same storage sees the data (criterion 12); invalid stored JSON is copied to the `.corrupt` key and the list starts empty; unavailable storage does not throw.
  - Done when: tests pass and both implementations satisfy the same shared contract test.

- [x] **T07 Design tokens and base styles** (done 2026-12-18; coach screen compared by screenshot at 390 and 1200 px: no visible change)
  - Files: `src/styles/tailwind.css`, imports in `src/main.tsx` (Tailwind first, `index.css` after).
  - Build the `@theme` block from `design-system.md`: colours, fonts, `shadow-hard` and `shadow-pressed` (4px version below 560px), `border-3`, `max-w-measure`; reset the default colour, radius and shadow namespaces; base layer for body, focus ring and reduced motion.
  - Verify the resets work as expected in the installed Tailwind version (for example `rounded-md` and `bg-blue-500` generate nothing).
  - Compare the coach screen before and after (idle, video loaded, analysed set). Fix regressions in `index.css` only.
  - Done when: the coach looks unchanged and the tokens are usable from a test component.

- [x] **T08 UI primitives** (done 2026-12-18; extra type, tracking and width tokens added to the theme instead of arbitrary values; ConfirmDialog is a portal-based alertdialog with focus kept inside)
  - Files in `shared/ui`: Button, Panel, Tag, Notice, Field, Segmented, DataTable, Meter, EmptyBlock, ConfirmDialog. Nav comes with the shell in T09.
  - Variants as props, classes joined with `clsx`, no raw colours.
  - Tests first (behaviour, not pixels): Button variants, disabled and click; Field shows its label and error; Segmented selection and keyboard change; ConfirmDialog opens, confirms, cancels and returns focus.
  - Done when: tests pass and every component matches its spec in `design-system.md`.

- [x] **T09 App shell, providers and routing** (done 2026-12-18; coach loaded lazily in its own chunk; unknown paths redirect to weigh-ins; viewport-fit=cover for the safe area)
  - Files: `app/*`, `shared/ui/Nav.tsx`, `src/main.tsx`, `src/pages/CoachPage.tsx` (moved from `src/App.tsx`, no logic change), `vercel.json`.
  - Routes `/` (redirect), `/weigh-ins`, `/coach`; bottom tab bar on mobile and top bar from 640px; QueryClient and RepositoryProvider; banner when storage is unavailable.
  - Done when: the coach screen works exactly as before at `/coach`, `/weigh-ins` renders a placeholder, and a test renders the shell with an in-memory repository.

- [x] **T10 Living style guide** (done 2026-12-18; checked by screenshot at 390 and 1200 px; the lazy import is marked pure so the page is not in the production build)
  - File: `pages/StyleGuidePage.tsx`, route `/styleguide` only when `import.meta.env.DEV`.
  - Renders the colour swatches, type scale, shadows and every primitive in every variant and state (disabled, pressed, error, empty).
  - Check it against `design-system.md` and fix the primitives, not the guide.
  - Done when: the page is complete and is not included in the production build.

- [x] **T11 Query hooks** (done 2026-12-18)
  - File: `hooks/useWeighIns.ts`.
  - Tests first (jsdom, in-memory repository): the list loads, mutations update the cached list, errors surface.
  - Done when: tests pass.

- [x] **T12 Weigh-in form** (done 2026-12-18; a storage error keeps the typed values and shows a notice)
  - File: `components/WeighInForm.tsx`, using Field, Button, Notice and ConfirmDialog.
  - Tests first (RTL + user-event): add an entry; blocked saves show clear messages for 7 and 10; comma input works (9); an existing date asks to replace and keeps one entry (6); a jump above 2 kg shows the warning and still allows saving (8); both reasons appear in a single confirmation; edit mode calls `update`.
  - Done when: tests pass.

- [x] **T13 Weekly history** (done 2026-12-18; in the current week days after today are not listed)
  - File: `components/WeekCard.tsx`, wired in `WeighInsPage.tsx`, built from Panel, Tag and DataTable.
  - Tests first: weeks are listed newest first; days logged out of 7; average and change, or "not enough data"; "so far" for the partial week; "No entries" for empty weeks; gaps visible; editing opens the form with the entry; delete asks for confirmation and removes it.
  - Done when: tests pass.

- [x] **T14 Chart, range selector and empty state** (done 2026-12-18; brand colours reach Recharts as CSS variables from src/styles/chart-theme.ts; table cells no longer wrap on phones)
  - Files: `components/WeightChart.tsx` (lazy), `RangeSelector.tsx` (uses Segmented), `EmptyState.tsx` (uses EmptyBlock).
  - Style Recharts as in section 4 of the design system.
  - Tests first: with no entries the empty state is shown and there is no chart line (11); the data passed to the chart contains daily points and weekly averages placed mid-week; the range selector filters to 4 weeks, 12 weeks or all.
  - Done when: tests pass and the chart matches the coach's chart look in the browser.

- [x] **T15 Acceptance pass** (done 2026-12-18; criteria 6-12 walked through in headless Chrome on the production build at 390 px; 1-5 and 13 covered by unit tests)
  - Manual walk-through of all 13 criteria in the browser on a phone-sized viewport, including a reload for criterion 12.
  - Compare every screen with `design-system.md` and the style guide page; fix deviations.
  - Run `npm run check` and `npm run build`.
  - Update `roadmap.md` (M1 progress) and mark this spec as implemented.
  - Done when: every criterion passes and the build is clean.

## Not in this feature
- Importing my historical weights from the spreadsheet (own spec).
- Measurements (spec 002), PWA, dark theme, moving the coach into `features/coach`, restyling the coach with Tailwind.
