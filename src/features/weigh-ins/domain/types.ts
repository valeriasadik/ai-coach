/**
 * A calendar date in the user's own time zone, written `YYYY-MM-DD`.
 *
 * A plain string on purpose: a weigh-in belongs to a day, not to an instant,
 * and a `Date` would carry a time and a time zone that can move it to the day
 * before or after.
 */
export type IsoDate = string

export type WeighIn = {
  date: IsoDate
  weightKg: number
}

/** Derived from weigh-ins on every render. Never stored. */
export type WeekSummary = {
  /** The Monday that starts the week. */
  weekStart: IsoDate
  /** The weigh-ins of the week, oldest first. */
  entries: WeighIn[]
  /** 0 to 7. */
  daysLogged: number
  /** Mean of the logged days only; `null` when there are none. */
  averageKg: number | null
  /** This week's average minus the previous week's; `null` when not trustworthy. */
  changeKg: number | null
  /** True for the week that contains today, which is not finished yet. */
  isPartial: boolean
}
