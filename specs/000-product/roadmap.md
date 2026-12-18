# Roadmap

Living document. Update it when a milestone closes or a decision is made.
Product context: `spec.md`. Each feature gets its own `specs/<NNN-feature>/`.

## Confirmed stack decisions
- Already in the repo: React 19, TypeScript strict, Vite, oxlint, vitest.
- Added from M1: React Router, React Hook Form + Zod, Recharts, date-fns, Prettier, React Testing Library + user-event, Tailwind CSS v4 (+ clsx).
- Design: `design-system.md` is the visual source of truth (neobrutalist identity from the coach, light only, bottom tab nav on mobile). Dark theme is a later, separate task.
- Data state: TanStack Query on top of repository interfaces. UI state: `useState`, `useReducer`, Context. No Redux or Zustand unless a spec proves the need.
- Each addition is recorded in the `plan.md` of the feature that first needs it.

## M0: Foundations (done)
- CLAUDE.md and product spec.

## M1: Local tracking
Specs: 001 weigh-ins and 002 body measurements, both implemented 2026-12-18. M1 is complete.
- Follow-up: the main bundle is ~525 kB (~162 kB gzip) and Vite warns about it. Check what is in it before adding more screens. Recharts (~380 kB) is already split out and lazy, but its chunk is named after chart-theme; give it a clear name.
- Follow-up: importing my history from the trainer's spreadsheets (own spec).
- App shell, routing, repository interfaces with localStorage implementation.
- Weekly average ignores days without data. Measurements are optional per field. Implausible jumps warn, never block.
- Set up: Prettier, RTL, Zod schemas as the source of types.
- Learning checklist (Angular to React): no `useEffect` for derived data, immutable updates, repositories provided through Context, no premature `useMemo`.

## Next session (from 2026-12-19)
Decision (2026-12-18): **bring the backend (M4) forward**, so the same data is on the laptop and the phone.

1. **Walk through the code together** before changing anything: weigh-ins end to end, then the coach.
2. **Backend spec (004).** Decide first:
   - Supabase (Postgres + auth + hosting, fastest) or FastAPI + Postgres (more portfolio value, more to run).
   - Where it is hosted: EU region, because this is health data.
   - Sign-in even with one user: without it anyone with the URL could read the data.
   - Same `DatedRecordRepository` contract: only new implementations change, the screens do not.
   - What happens to data already in localStorage (one-time upload).
3. **Import my real data** from the trainer's spreadsheets straight into the backend. Own spec. Real data never in git.
4. **Use it on my phone**: deploy (Vercel), sign in, check the screens on a real device.
5. **New visual direction**, calmer than neobrutalism: references (Strong, Hevy, MacroFactor, Fitbod, Apple Fitness, Whoop, Oura, Ladder), criteria, 2-3 directions on the weigh-ins screen, then update `design-system.md` and the tokens.
6. Later for daily phone use: installable PWA and a quicker way to log today's weight.

## Done outside the milestones
- Spec 003 (2026-12-18): coach code moved into `src/features/coach`, same layers as the other features. Still to do: restyle the coach with the design system and Tailwind.

## M2: Onboarding and target engine
- Inputs: weight, height, goal, liked foods, 3 usual menus, average weekly steps.
- Deterministic engine: kcal, macros (training and rest day), daily steps target, safe limits.
- Decide: which energy-expenditure formula to use, safe kcal floor, goal types.

## M3: Menus, routine and biweekly review
- Menus approach A: fixed library (my 1900 kcal menus), match to target, adjust quantities by rules, filter by liked-food tags.
- Menu generator behind a `MealPlanGenerator` interface so approach B plugs in later.
- Fixed Fullbody routine with weekly progression, deload and exercise videos. Reviewed about every 3 months. No automatic adaptation.
- Biweekly review: adjusts menu, kcal and steps from weekly weight averages plus biweekly measurements. Thresholds and step sizes in their own spec.
- Add if needed: IndexedDB (Dexie) when history outgrows localStorage.
- Set up: GitHub Actions running `npm run check`.

## M4: Backend, auth, data protection (brought forward, next after M1)
- Choose backend: Supabase (fast, auth + Postgres + storage) vs FastAPI (more portfolio value, I know it). Decide here, not before.
- Swap repository implementations; the UI should not change.
- Before any other user: minimum age 18, exclusions (pregnancy, breastfeeding, eating disorders) or referral, non-medical disclaimer, GDPR consent, deletion, security review.
- Add: Playwright e2e, MSW for API mocks.
- Add: PWA (installable, offline) if not done earlier; consider doing it right after M1 since I use the app at the gym on my phone.

## M5: Coach evolution and sharing
- Link a pose analysis to a workout exercise and show evolution over time.
- Storing videos or photos needs its own spec: consent, encryption, deletion, cost.
- Sharing to social networks: decide what is shared (clip, metrics card) and privacy defaults.
- Menus approach B: LLM proposes combinations from a validated food catalog; code computes macros and rejects off-target plans.
- Biweekly questionnaire: stays local; only a minimal consented summary may reach an LLM.

## Parked ideas and open questions
- Parse menu text into foods and quantities (structured food catalog).
- Exercise catalog source beyond my current routine.
- Visual direction and branding; public demo with invented data.
- Extend the coach beyond squats.
- Public repo hygiene: no trainer content, real seed data outside git.
- When M4 starts: before or after the first public demo.
