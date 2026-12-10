/**
 * Signal processing for the hip-height trace.
 *
 * Raw landmarks jitter: a joint can move several pixels between consecutive
 * frames while the body has not moved at all. Peak detection on a jittery
 * signal finds peaks that are not there, so everything downstream smooths
 * first.
 */

/**
 * Moving average over a centred window.
 *
 * `size` is forced odd so the window has a middle. Samples near the ends use
 * whatever part of the window exists, which is why the result is the same
 * length as the input.
 */
export function smooth(values: number[], size = 5): number[] {
  if (values.length === 0) return []

  const half = Math.floor(Math.max(1, size) / 2)
  if (half === 0) return [...values]

  return values.map((_, i) => {
    const from = Math.max(0, i - half)
    const to = Math.min(values.length - 1, i + half)

    let total = 0
    for (let j = from; j <= to; j++) total += values[j]

    return total / (to - from + 1)
  })
}

/**
 * Rate of change at each point, using a central difference.
 *
 * A forward difference (y[i+1] - y[i]) doubles the noise, because it rests on
 * two samples that are one step apart. Looking one sample either side spreads
 * the same change over twice the time, which halves the error.
 */
export function derivative(values: number[], times: number[]): number[] {
  if (values.length !== times.length) {
    throw new Error('values and times must be the same length')
  }
  if (values.length < 2) return values.map(() => 0)

  return values.map((_, i) => {
    const from = Math.max(0, i - 1)
    const to = Math.min(values.length - 1, i + 1)
    const dt = times[to] - times[from]

    if (dt === 0) return 0
    return (values[to] - values[from]) / dt
  })
}
