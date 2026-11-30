export type MonotonicClock = {
  /** A timestamp in milliseconds for this moment of video, always increasing. */
  timestampFor(videoTimeSeconds: number): number
}

/**
 * MediaPipe in VIDEO mode throws if it is handed a timestamp that is not
 * greater than the last one it saw:
 *
 *   INVALID_ARGUMENT: Packet timestamp mismatch ...
 *   Current minimum expected timestamp is 11848701 but received 0
 *
 * Two things in this app drive the model: the overlay loop while the video
 * plays, and the analysis walk. Video time runs backwards between them -
 * replaying, seeking, or re-analysing all rewind the clock - so both go
 * through this instead, which keeps the spacing between frames but shifts an
 * offset forward whenever time would otherwise move backwards.
 */
export function createMonotonicClock(): MonotonicClock {
  let last = 0
  let offset = 0
  // Without this, the very first call at t = 0 looks like a timestamp that has
  // already been used, and the clock shifts the whole timeline by 1 ms.
  let started = false

  return {
    timestampFor(videoTimeSeconds: number): number {
      const raw = videoTimeSeconds * 1000

      if (started && raw + offset <= last) {
        offset = last - raw + 1
      }

      started = true
      last = raw + offset
      return last
    },
  }
}
