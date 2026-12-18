/** Shortest perimeter accepted (a wrist is around 15 cm). Below is a typing mistake. */
export const MIN_CM = 10

/** Longest perimeter accepted. */
export const MAX_CM = 250

/** A tape measure reads to the millimetre at best. */
export const MAX_CM_DECIMALS = 1

/**
 * A difference from the previous value of the same measurement above this is
 * listed in the confirmation. It catches typos (26 instead of 36) and a tape
 * placed in the wrong spot, not real progress.
 */
export const MAX_JUMP_CM = 4

/** Measurements are taken every two weeks, in step with the biweekly review. */
export const SESSION_INTERVAL_DAYS = 14
