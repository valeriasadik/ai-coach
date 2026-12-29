import type { TrainingPlan } from '../features/workouts/domain/training-plan'

/** An invented plan. Real ones are imported by their owner and never kept in the repo. */
export const DEMO_PLAN: TrainingPlan = {
  warmUp: [
    { name: 'Rowing machine', dose: '5 min', demoUrl: 'https://example.com/rowing' },
    { name: 'Hip circles', optional: true },
  ],
  workouts: [
    {
      id: 'day-a',
      name: 'Day A',
      exercises: [
        {
          exerciseId: 'barbell-squat',
          sets: 3,
          reps: 8,
          tempo: '1-2-0-1',
          demoUrl: 'https://example.com/squat',
          earlier: [
            { number: 1, load: { value: 40, unit: 'kg' } },
            { number: 2, load: { value: 42.5, unit: 'kg' } },
            { number: 3, load: { value: 45, unit: 'kg' }, reps: [8, 8, 6] },
          ],
        },
        {
          exerciseId: 'dumbbell-row',
          sets: 2,
          reps: 12,
          perSide: true,
          earlier: [
            { number: 1, load: { value: 10, unit: 'kg' } },
            { number: 2, load: { value: 22, unit: 'kg' }, differentSetup: true, note: 'Cable' },
          ],
        },
      ],
    },
    {
      id: 'day-b',
      name: 'Day B',
      exercises: [
        {
          exerciseId: 'assisted-pull-up',
          sets: 3,
          reps: 10,
          earlier: [
            { number: 1, load: { value: 50, unit: 'kg' } },
            { number: 2, load: { value: 40, unit: 'kg' } },
          ],
        },
        { exerciseId: 'face-pull', sets: 2, reps: 15, earlier: [] },
      ],
    },
  ],
}
