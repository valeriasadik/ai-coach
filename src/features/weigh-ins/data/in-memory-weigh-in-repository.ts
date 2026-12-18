import type { IsoDate, WeighIn } from '../domain/types'
import {
  sortByDate,
  withRemoved,
  withSaved,
  withUpdated,
  type WeighInRepository,
} from './weigh-in-repository'

/** Keeps entries for the lifetime of the page. Used in tests and when the browser has no storage. */
export class InMemoryWeighInRepository implements WeighInRepository {
  private entries: WeighIn[]

  constructor(initial: readonly WeighIn[] = []) {
    this.entries = sortByDate(initial)
  }

  async list(): Promise<WeighIn[]> {
    return this.entries.map((item) => ({ ...item }))
  }

  async save(entry: WeighIn): Promise<void> {
    this.entries = withSaved(this.entries, entry)
  }

  async update(previousDate: IsoDate, entry: WeighIn): Promise<void> {
    this.entries = withUpdated(this.entries, previousDate, entry)
  }

  async remove(date: IsoDate): Promise<void> {
    this.entries = withRemoved(this.entries, date)
  }
}
