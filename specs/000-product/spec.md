# 000 Product spec: AI Coach

Status: draft for approval.

## 1. Vision
An app where a person enters who they are (body, goal, food preferences, activity) and
gets menus and training routines that adapt every 15 days, with a visual record of
their evolution (photos and exercise videos).

## 2. Three purposes
1. **Personal use**: replace the Excel and Word files from my trainer with one app I use at the gym.
2. **Product portfolio**: a well-specified, tested product built with SDD.
3. **LinkedIn**: public demo and posts about how the product is being built.

The aim is to show a product made end to end, used by a few real people. It is not being
built to sell.

## 3. Launch scope (first release is for me only)
- Single user (me). No auth, no RGPD flow yet.
- Only computed **metrics** are stored, plus one short clip per saved set, on the phone
  only (4.6). No videos or photos on a server.
- UI in English.
- Visual identity: calm, non-judgemental, trend-first (spec 004). See `design-system.md`.
- Data is local first, behind repository interfaces so a backend can replace it later.

## 4. Capabilities
### 4.1 Tracking (milestone 1)
- Weigh-ins: daily weight, weekly average (days without data are skipped, never zero), weekly variation.
- Body measurements: 11 perimeters in cm, any value optional, history per measurement.
- Raw values are stored as entered. Implausible jumps raise a warning, never block or overwrite.

### 4.2 Targets (milestone 2)
- Onboarding inputs: weight, height, goal, liked foods, 3 usual menus, average weekly steps.
- A deterministic engine computes kcal, macros (training and rest day) and a daily steps target, and validates safe limits.

### 4.3 Plans (milestone 3)
- **Menus, approach A (now):** a library of fixed menus is matched to the target and
  quantities are adjusted by rules. Liked foods filter by tags. My base library is the
  1900 kcal menus (1.0, 1.0B, 2.0, 3.0).
- **Menus, approach B (later):** an LLM proposes combinations from a validated food
  catalog; deterministic code computes macros and rejects anything off target.
  Implemented as a second `MealPlanGenerator`; nothing else changes.
- **Routine:** one fixed routine, now four workouts: Push 1, Pull 1, Push 2 and Pull 2 (spec 011). It is reviewed about every 3 months and is **not** adapted automatically for now.

### 4.4 Biweekly review (later)
- Every 15 days the app reviews the trend and adjusts the **menu, kcal and daily steps target**. It does not touch the routine.
- Inputs: weekly weight averages (never single days, daily weight is too noisy) and the biweekly body measurements.
- Deterministic rules decide the adjustment. Thresholds and step sizes get their own spec.
- Questionnaire is **out of scope for now**. When added, it stays local and only a minimal summary may reach an LLM, with explicit consent.

### 4.5 Progress media (later)
- Photos every 15 days and exercise recordings, with evolution view and sharing.
- Photos and full videos are not stored. Storing them needs its own spec (consent, encryption, deletion). The one exception is the short clip per set in 4.6.

### 4.6 AI Coach (existing code, to integrate)
- Today: on-device squat analysis (reps, depth, speed) plus an optional LLM caption.
- Integration goal: link an analysis to a workout exercise and show evolution over time.
- **Where it is going: record, save, see your progress** (decided 2026-12-23).

The flow:
1. "Record" opens the phone's camera.
2. The person does the set. The app analyses the video afterwards, on the phone.
3. They see the reps, the depth and one piece of advice.
4. "Save this progress?" They enter the weight on the bar and save.
5. From the second set on, the app compares: "5 kg more than last time, same depth".
6. At the fifth set of the same exercise, it makes a reel of the improvement.

The training log (spec 011) goes before step 2, decided 2026-12-29: I train again on 2 January,
and a saved set needs a workout to belong to.

Order. Each step gets its own spec, and each one is useful even if the next never comes:

| Step | What it gives |
|---|---|
| 1. Reliable squat (spec 010: parts A and B, plus depth) | Every rep is found and measured the same way |
| 2. Record and save | Date, exercise, weight on the bar, the numbers and one short clip |
| 3. Compare with last time | A reason to come back before the fifth set |
| 4. Progress reel | Five sets of one exercise in one video |

**January 2027 MVP: steps 1 to 3, for three people.** The reel follows in February: at one
recorded set a week, nobody has five sets before then. Before the first person uses it:
- The whole flow works on a real phone, iPhone and Android.
- It says clearly that it is for adults, that it is not medical advice, that videos stay on
  the phone, and that data does too unless they sign in and agree (spec 006).
- Decide whether "Explain" is on for them: it sends numbers to an LLM, and it costs money.

Not now: the deadlift (own rep counter and checks) and live analysis (the phone may not
manage camera, skeleton and recording at once, and someone filmed from the side cannot see
the screen).

Rules:
- **Improvement means more weight at the same depth, or a better position at the same
  weight.** More weight with shorter reps is not shown as progress.
- Position means only what the app measures: depth, and whether the chest falls forward.
- Sets are compared only when filmed from the same view.
- **One short clip per set is kept, the best rep, on the phone only.** It is never
  uploaded, and it can be deleted. Before relying on it, check on a real phone how long
  the browser keeps it: it may delete stored files.
- The reel is made on the phone. The app never posts it: the user shares the file with
  whoever they want.

Still to prove: that anyone besides me wants this. Ask, and watch, three people who train.

## 5. Principles
- Deterministic engine decides; LLM phrases, or proposes within validated limits.
- Every target, plan and verdict is reproducible and tested.
- Local first; backend later through interfaces.
- Small vertical slices, each with its own spec.

## 6. Data and content
- My trainer's files are **reference for structure only**. His menus, routines, videos, links and personal data are not shipped in the repo.
- Real seed data lives outside git. The public repo uses invented demo data.
- Menus are stored as text per meal slot at first. Parsing them into foods and quantities is a future spec.

## 7. Risks
- Plans for other people are health advice. Before any other user: minimum age 18, exclusions (pregnancy, breastfeeding, eating disorders) or referral, clear non-medical disclaimer, safe kcal floors.
- Health data and body photos are special-category data under the GDPR. Required before other users: consent, minimisation, deletion, security.
- Pose analysis depends on filming conditions; show confidence and never over-claim.

## 8. Out of scope for now
Auth, accounts, payments, multi-user, server-side media, posting to social networks from the app (the user shares an exported file), LLM plan generation, automatic routine adaptation, biofeedback questionnaire.

## 9. Milestones (details and tech per milestone in `roadmap.md`)
- M0: this spec and CLAUDE.md.
- M1: local tracking (weigh-ins, measurements). Spec 001 is weigh-ins.
- M2: onboarding and target engine.
- M3: menus (A), the fixed routine and the biweekly review.
- M4: backend, auth, RGPD basics.
- M5: coach video evolution and sharing; LLM menus (B). The coach steps in 4.6 need no
  backend, so they can go ahead before M4.

## 10. Open questions
- UI visual direction and branding.
- Which exercise catalog source to use beyond my current routine.
- When M4 starts: before or after the first public demo.
