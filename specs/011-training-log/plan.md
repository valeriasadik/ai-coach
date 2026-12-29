# 011 — technical plan

Spec: `spec.md`. Tasks: `tasks.md`. Design: `../000-product/design-system.md`.

## 1. Approach

A new vertical slice, `src/features/workouts/{domain,data,hooks,components}`, like the other
features. No new dependencies. The backup feature reads the plan's schema from the workouts
domain, as it already does with weigh-ins and measurements.

## 2. Shared code first (no behaviour change)

- `src/shared/storage/versioned-document.ts`: one versioned JSON document in `localStorage`,
  with the "set aside what cannot be read" rule. It comes out of
  `LocalStorageDatedRecordRepository`, which keeps its behaviour and its stored format. The
  training plan is one document and not a list of dates, so it needs the same care without
  the dates.
- `src/app/in-memory-repositories.ts`: the only place that lists the in-memory repositories.
  The app uses it when the browser has no storage, and the tests use it too. Adding a
  repository today means editing six files.
- `src/shared/validation/unknown-field.ts`: the "has an unknown field" message, from backup.

## 3. Domain

```ts
type Muscle = 'chest' | 'front-delts' | …            // 16, muscles.ts
type Exercise = { name; primary: Muscle[]; secondary: Muscle[]; loadMeaning }
const EXERCISES = { 'barbell-squat': {…}, … }        // exercises.ts, ExerciseId = its keys

type Load = { value: number; unit: 'kg' | 'lb' | 'plates'; extraKg?: number }   // load.ts
formatLoad(load)                                      // "57.5 kg", "3 plates + 2.3 kg"

type TrainingPlan = { warmUp: WarmUpItem[]; workouts: Workout[] }   // training-plan.ts
trainingPlanSchema                                    // types come from it
lastUsualSession(earlier)                             // the last one with the usual setup

type WorkoutSession = { date; workoutId; exercises: LoggedExercise[] }          // part B
nextWorkout(plan, sessions)                                                     // part B

timelineFor(exerciseId, plan, sessions)               // earlier, then dated points, part C
describeChange(timeline, loadMeaning)                 // "+14 kg", "10 kg less assistance", part C
exercisesFor(muscle, plan)                            // main ones first, part D
```

- The plan refers to exercises by catalogue id. An unknown id is an import error, not an
  exercise without muscles.
- Demo links must be `https`. The file comes from outside, and a link is something I tap.

## 4. Data

- `TrainingPlanRepository`: `load()` and `save(plan)`. Key `ai-coach.training-plan.v1`.
- `WorkoutRepository = DatedRecordRepository<WorkoutSession>`. Key `ai-coach.workouts.v1`.
- Backup version 2 adds `trainingPlan` and `workouts`, both optional when reading, so version
  1 files still import. Importing a plan replaces the one on the device, whole. A file without
  a plan leaves it alone.

## 5. UI

- `/workouts`: one card per workout.
- `/workouts/:workoutId`: warm-up (folded), exercises with target, last load and demo.
  Part B turns it into the log.
- `/workouts/exercises/:exerciseId`: demo, evolution and muscles (parts C and D).
- Nav gets a fourth tab, "Workouts", between Measures and Coach.
- The chart reuses `src/styles/chart-theme.ts`. The body figure is our own SVG.

## 6. Tests

Rules in `domain` without React. Repositories against a contract. Screens through `renderApp`
with an invented plan, `src/test/demo-plan.ts`. Acceptance numbers are in `tasks.md`.
