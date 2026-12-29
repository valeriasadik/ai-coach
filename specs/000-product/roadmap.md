# Roadmap

Living document. Update it when a milestone closes or a decision is made.
Product context: `spec.md`. Each feature gets its own `specs/<NNN-feature>/`.

## Confirmed stack decisions
- Already in the repo: React 19, TypeScript strict, Vite, oxlint, vitest.
- Added from M1: React Router, React Hook Form + Zod, Recharts, date-fns, Prettier, React Testing Library + user-event, Tailwind CSS v4 (+ clsx).
- Design: `design-system.md` is the visual source of truth: calm trend direction (spec 004), light by default, dark gym theme on the coach, bottom tab nav on phones.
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

## Next (from 2026-12-20)
1. **Spec 004, calm design**: tokens, components and every screen in the new look (done 2026-12-20).
2. **Import my real data** from the trainer's spreadsheets. Own spec. Real data never in git.
3. **Backend with FastAPI on Vercel and Postgres on Neon** (M4, brought forward, spec 006 approved 2026-12-29): same `DatedRecordRepository` contract, EU region, sign-in, first upload of what is in localStorage.
4. **Use it on my phone**: deploy, sign in, daily use; note what bothers me.
5. **Put more energy into the coach video** — the strongest part of the product: more exercises beyond the squat, link an analysis to a workout, evolution over time, a shareable result. Order and rules: `spec.md` 4.6 (2026-12-23): reliable squat, record and save, compare with last time, reel at the fifth set. Deadlift and live analysis wait.
6. Later: global dark mode switch, installable PWA.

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
- Backend chosen on 2026-12-29: FastAPI, not Supabase (more portfolio value, I know it). Reasons and trade-offs in `../006-backend-and-accounts/spec.md`.
- Swap repository implementations; the UI should not change.
- Before any other user: minimum age 18, exclusions (pregnancy, breastfeeding, eating disorders) or referral, non-medical disclaimer, GDPR consent, deletion, security review.
- Add: Playwright e2e, MSW for API mocks.
- Add: PWA (installable, offline) if not done earlier; consider doing it right after M1 since I use the app at the gym on my phone.

## M5: Coach evolution and sharing
- Link a pose analysis to a workout exercise and show evolution over time.
- Storing full videos or photos, or anything on a server, needs its own spec: consent, encryption, deletion, cost. One short clip per set stays on the phone (`spec.md` 4.6).
- Sharing: the app exports a file and the user sends it. Decide what it shows (clip, metrics card).
- Menus approach B: LLM proposes combinations from a validated food catalog; code computes macros and rejects off-target plans.
- Biweekly questionnaire: stays local; only a minimal consented summary may reach an LLM.

## Parked ideas and open questions
- Parse menu text into foods and quantities (structured food catalog).
- Exercise catalog source beyond my current routine.
- Visual direction and branding; public demo with invented data.
- Extend the coach beyond squats.
- Public repo hygiene: no trainer content, real seed data outside git.
- When M4 starts: before or after the first public demo.
