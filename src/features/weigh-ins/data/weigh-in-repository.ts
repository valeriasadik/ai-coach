import type { IsoDate, WeighIn } from '../domain/types'

/**
 * Where weigh-ins live. Async on purpose even though the first implementation
 * is synchronous `localStorage`: the backend in M4 replaces the implementation
 * and nothing that depends on this interface has to change.
 */
export interface WeighInRepository {
  /** All entries, oldest first. */
  list(): Promise<WeighIn[]>
  /** Insert, or replace the entry with the same date. */
  save(entry: WeighIn): Promise<void>
  /**
   * Replace the entry dated `previousDate` with `entry` in one step. The date
   * may change; an existing entry on the new date is replaced.
   */
  update(previousDate: IsoDate, entry: WeighIn): Promise<void>
  remove(date: IsoDate): Promise<void>
}

export function sortByDate(entries: readonly WeighIn[]): WeighIn[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date))
}

/** The pure state transitions both implementations share. */
export function withSaved(entries: readonly WeighIn[], entry: WeighIn): WeighIn[] {
  return sortByDate([...entries.filter((item) => item.date !== entry.date), { ...entry }])
}

export function withUpdated(
  entries: readonly WeighIn[],
  previousDate: IsoDate,
  entry: WeighIn,
): WeighIn[] {
  return withSaved(withRemoved(entries, previousDate), entry)
}

export function withRemoved(entries: readonly WeighIn[], date: IsoDate): WeighIn[] {
  return entries.filter((item) => item.date !== date)
}
