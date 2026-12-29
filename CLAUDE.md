# AI Coach

Fitness app: tracks weight, measurements, workouts and meals, and generates plans.
An on-device pose-analysis coach (MediaPipe) is part of the product.
Full product context: `specs/000-product/spec.md`. Read it before starting any feature.

## Role
Act as an expert React engineer applying SOLID principles and Clean Code.

## Language
- Everything in English: code, comments, commit messages, specs, docs and UI text.
- Original trainer reference data may be in Spanish; it is never shipped (see the product spec).

## Methodology: Spec-Driven Development
- No code without an approved spec. Flow: spec → plan → tasks → implementation.
- Specs live in `specs/<NNN-feature>/` as `spec.md`, `plan.md`, `tasks.md`.
- If a spec is ambiguous, ask before assuming. One task at a time, small changes.

## Hard rules
- **The model never decides.** Every measurement, target and verdict is deterministic, tested code. An LLM may only phrase or, later, propose options that deterministic code validates.
- **Video never leaves the device.** Only computed numbers may be stored or sent. One exception: a short clip per saved set may be stored, on the device only and never sent (product spec 4.6). The backend has no route, table or storage for video, images or landmarks.
- **Health data stays local by default.** Only for a person who signs in and agrees, weight, measurements, training plan and workouts are stored on our own server in the EU (spec 006). Never send weight, measurements, nutrition or notes to an LLM, and never write them to logs.
- **Who is asking comes from the verified token only.** Never from the body, the address or a header the browser can set. Every query filters by that person, and a test proves it.
- Never commit secrets, real trainer content or personal data. Real seed data is gitignored; the repo ships demo data only.
- Measure in world space, draw in image space (pose landmarks). Distrust low-visibility joints.

## Stack (set, do not change without asking)
React 19, TypeScript strict, Vite, oxlint, vitest. Vercel functions in `api/`.
Backend: Python 3.13, FastAPI, Postgres on Neon, `uv`, pytest, ruff. `api/index.py` only exposes the app; the code is in `server/{domain,data,api}`.
Styling: Tailwind CSS v4. Follow `specs/000-product/design-system.md`: tokens only, no raw colours, shared primitives in `src/shared/ui`. Colour never judges a change as good or bad.
Layout: `src/features/<feature>/{domain,data,hooks,components}` plus the feature's page; shared code in `src/shared`; app wiring in `src/app`. The coach adds `media/` for `<video>` and `<canvas>` adapters. Tests sit beside the code they test.
Dependency rule: UI → hooks → domain ← data. Domain never imports React, storage or MediaPipe. On the server: api → domain ← data. Domain never imports FastAPI or SQL.
Persistence and plan generators sit behind interfaces (`Repository`, `MealPlanGenerator`) so implementations can be swapped.

## Code rules
- SOLID, applied concretely: one reason to change per module, extend by composition, depend on interfaces.
- Meaningful names, no magic numbers, small functions, early returns.
- No `any`, no dead or commented-out code. Comments explain why, not what.
- Bug fix = failing test first.

## Commands
- `npm install` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run lint`
- `npm run check` runs typecheck, lint and tests, for the site and the server. It must pass before any task is done.
- `npm run check:server` runs only the server's part. It needs `uv`.

## Working agreements
- Deliver complete files, not partial diffs.
- No new dependencies without asking. Do not touch `public/wasm` (build artifact).
- Be direct. Flag problems and trade-offs instead of agreeing by default.
