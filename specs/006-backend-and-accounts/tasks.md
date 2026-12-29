# 006 — tasks

Spec: `spec.md`. Plan: `plan.md`. One task at a time, one commit per task, and
`npm run check` green before each. `main` does not change until T16.

## Slice 0. Trial
- [x] **T01** Server skeleton: `GET /api/health`, one shape for errors, tests, inside `npm run check`
- [x] **T02** On a preview address: the site, "Explain" and FastAPI answer together, in Frankfurt (risks 1 and 2)
- [ ] **T03** Database and sign-in created (**me, in Vercel's panel**). Measure how long it takes to wake up (risk 3)
- [ ] **T04** Sign-in through `/auth/*` tried on a real iPhone, from the home screen

## Slice 1. Sign in
- [ ] **T05** Check a token: expired, badly signed, wrong issuer, wrong audience, another algorithm (acceptance 1)
- [ ] **T06** `GET /api/me`
- [ ] **T07** Sign-in screen with a code, and sign out

## Slice 2. Weigh-ins
- [ ] **T08** Dated records: latest change wins, store interface, in memory and Postgres, first migration
- [ ] **T09** Weigh-in model, with the examples both sides read (acceptance 8)
- [ ] **T10** Routes, and the isolation suite (acceptance 2)

## Slice 3. The rest
- [ ] **T11** Measurements and workouts
- [ ] **T12** Training plan

## Slice 4. My data
- [ ] **T13** Repository that writes on the device first and keeps what is pending
- [ ] **T14** Send and receive changes; "not sent yet" on the screen (acceptance 4, 5)
- [ ] **T15** Consent, first upload with counts, and which one to keep when they differ (acceptance 3)
- [ ] **T16** Sign out removes the copy. Publish, and move my real data in

## Slice 5. The other two people
- [ ] **T17** Delete my account (acceptance 6)
- [ ] **T18** Privacy page, adults only and not medical advice
- [ ] **T19** Acceptance walk-through on real phones
