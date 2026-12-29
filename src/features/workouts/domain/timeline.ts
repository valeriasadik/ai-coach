import { differenceInCalendarDays } from 'date-fns'
import { formatDate } from '../../../shared/dates/format'
import { parseIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { exerciseById, type ExerciseId, type LoadMeaning } from './exercises'
import type { Load } from './load'
import type { EarlierSession, TrainingPlan } from './training-plan'
import { countDoneSets, doneSets, type DoneSet, type WorkoutSession } from './workout-session'

/** A number for sessions from before the app, which have no date, and a date for logged ones. */
export type When = { number: number } | { date: IsoDate }

/** "session 3", "2 Jan 2027", to use inside a sentence. */
export function formatWhen(when: When): string {
  return 'number' in when ? `session ${when.number}` : formatDate(when.date)
}

/** What was lifted in one session of one exercise. */
export type SessionPoint = {
  when: When
  /** The hardest set: the heaviest, or the one with least assistance. */
  load: Load
  /** Reps of every set done with that load. Empty when nobody wrote them down. */
  reps: number[]
  /** The sets done with another load. */
  otherSets: DoneSet[]
  /** Another machine or gym: it does not compare with the rest. */
  differentSetup: boolean
  note?: string
}

/** Every session of one exercise: the numbered ones first, then the logged ones by date. */
export function timelineFor(
  exerciseId: ExerciseId,
  plan: TrainingPlan | null,
  sessions: readonly WorkoutSession[],
): SessionPoint[] {
  const { loadMeaning } = exerciseById(exerciseId)
  const earlier = (plan?.workouts ?? [])
    .flatMap((workout) => workout.exercises)
    .filter((planned) => planned.exerciseId === exerciseId)
    .flatMap((planned) => planned.earlier)
    .sort((a, b) => a.number - b.number)

  const logged = [...sessions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((session) => toPoint(session, exerciseId, loadMeaning) ?? [])

  return [...earlier.map(fromEarlier), ...logged]
}

function fromEarlier({ number, load, reps, differentSetup, note }: EarlierSession): SessionPoint {
  return {
    when: { number },
    load,
    reps: reps ?? [],
    otherSets: [],
    differentSetup: differentSetup ?? false,
    note,
  }
}

function toPoint(
  session: WorkoutSession,
  exerciseId: ExerciseId,
  loadMeaning: LoadMeaning,
): SessionPoint | null {
  const exercise = session.exercises.find((item) => item.exerciseId === exerciseId)
  const sets = exercise ? doneSets(exercise) : []
  if (!exercise || sets.length === 0) return null

  const { load } = sets.reduce((hardest, set) =>
    isHarder(set.load, hardest.load, loadMeaning) ? set : hardest,
  )
  return {
    when: { date: session.date },
    load,
    reps: sets.filter((set) => isSameLoad(set.load, load)).map((set) => set.reps),
    otherSets: sets.filter((set) => !isSameLoad(set.load, load)),
    differentSetup: exercise.differentSetup ?? false,
    note: exercise.note,
  }
}

/** Both loads come from one exercise of one session, so they have the same unit. */
function isHarder(a: Load, b: Load, loadMeaning: LoadMeaning): boolean {
  const difference = a.value - b.value || (a.extraKg ?? 0) - (b.extraKg ?? 0)
  return loadMeaning === 'assistance' ? difference < 0 : difference > 0
}

function isSameLoad(a: Load, b: Load): boolean {
  return a.value === b.value && (a.extraKg ?? 0) === (b.extraKg ?? 0)
}

/**
 * The last session with the usual setup. A load from another machine says
 * little about what to put on this one. When every session was elsewhere, the
 * last of them is still better than nothing.
 */
export function lastUsual(timeline: readonly SessionPoint[]): SessionPoint | null {
  return timeline.findLast((point) => !point.differentSetup) ?? timeline.at(-1) ?? null
}

/** After this many days without a workout, its loads are a reference and not a target. */
export const MAX_DAYS_FOR_TARGET = 14

/** True when the workout was last done long before `date`, or never with a date. */
export function isAfterBreak(
  workoutId: string,
  sessions: readonly WorkoutSession[],
  date: IsoDate,
): boolean {
  const last = sessions
    .filter((session) => session.workoutId === workoutId && session.date < date)
    .filter((session) => countDoneSets(session) > 0)
    .map((session) => session.date)
    .sort()
    .at(-1)
  if (!last) return true
  return differenceInCalendarDays(parseIsoDate(date), parseIsoDate(last)) > MAX_DAYS_FOR_TARGET
}
