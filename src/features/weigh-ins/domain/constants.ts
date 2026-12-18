/** Lowest weight the app accepts. Anything below is a typing mistake, not a person. */
export const MIN_WEIGHT_KG = 20

/** Highest weight the app accepts. */
export const MAX_WEIGHT_KG = 400

/** Scales show at most two decimals (79.75); more than that is noise or a typo. */
export const MAX_WEIGHT_DECIMALS = 2

/**
 * A difference from the nearest logged day above this triggers a warning.
 * It exists to catch typing mistakes (97 instead of 79), not to judge progress:
 * normal day-to-day swings from water, salt and digestion stay below it.
 */
export const MAX_DAILY_JUMP_KG = 2

/**
 * Days a week needs before its average is trusted for a week-on-week change.
 * With fewer, one heavy or light day decides the "trend".
 */
export const MIN_DAYS_FOR_TREND = 3

export const DAYS_PER_WEEK = 7
