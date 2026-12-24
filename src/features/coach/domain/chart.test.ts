import { describe, expect, it } from 'vitest'
import { buildChart, CHART } from './chart'
import type { FrameSample } from './types'

function wave(reps: number, seconds = 12, step = 0.1): FrameSample[] {
  const samples: FrameSample[] = []
  for (let t = 0; t < seconds; t += step) {
    const phase = (t / seconds) * reps * 2 * Math.PI
    samples.push({
      t: Number(t.toFixed(2)),
      hipY: 0.35 + (0.25 * (1 - Math.cos(phase))) / 2,
      thighAngle: 20,
      ankleGap: 0.1,
      shinLean: 25,
      kneeAngle: 170,
      trunkLean: 12,
      confidence: 0.95,
    })
  }
  return samples
}

const inner = {
  top: CHART.padding.top,
  bottom: CHART.height - CHART.padding.bottom,
  left: CHART.padding.left,
  right: CHART.width - CHART.padding.right,
}

describe('buildChart', () => {
  it('refuses to draw a clip with nothing in it', () => {
    expect(buildChart([], [])).toBeNull()
    expect(buildChart(wave(1).slice(0, 1), [])).toBeNull()
  })

  it('draws a trace and a closed area', () => {
    const shape = buildChart(wave(3), [])!

    expect(shape.line.startsWith('M ')).toBe(true)
    expect(shape.area.endsWith('Z')).toBe(true)
  })

  it('keeps every point inside the drawing area', () => {
    const shape = buildChart(wave(3), [])!

    const coords = shape.line
      .replace('M ', '')
      .split(' L ')
      .map((pair) => pair.split(',').map(Number))

    for (const [x, y] of coords) {
      expect(x).toBeGreaterThanOrEqual(inner.left - 0.5)
      expect(x).toBeLessThanOrEqual(inner.right + 0.5)
      expect(y).toBeGreaterThanOrEqual(inner.top - 0.5)
      expect(y).toBeLessThanOrEqual(inner.bottom + 0.5)
    }
  })

  it('does not invert the y axis: a deeper hip draws lower', () => {
    // Long enough that the 5-sample smoothing window cannot flatten it. Two
    // samples would come out identical, which is correct behaviour for a
    // moving average and useless as a test.
    const samples: FrameSample[] = Array.from({ length: 40 }, (_, i) => ({
      t: i * 0.1,
      hipY: 0.3 + (i / 39) * 0.3,
      thighAngle: 20,
      ankleGap: 0.1,
      shinLean: 25,
      kneeAngle: 175,
      trunkLean: 12,
      confidence: 0.9,
    }))

    const ys = buildChart(samples, [])!
      .line.replace('M ', '')
      .split(' L ')
      .map((pair) => Number(pair.split(',')[1]))

    expect(ys[ys.length - 1]).toBeGreaterThan(ys[0])
  })

  it('puts each rep marker on the trace, not beside it', () => {
    const samples = wave(3)
    const deepest = samples.reduce((a, b) => (b.hipY > a.hipY ? b : a))
    const shape = buildChart(samples, [{ index: 1, bottomT: deepest.t }])!

    expect(shape.bottoms).toHaveLength(1)
    // Near the bottom of the drawing area, since that is where a deep rep sits.
    expect(shape.bottoms[0].y).toBeGreaterThan(inner.top + (inner.bottom - inner.top) * 0.7)
  })

  it('survives a clip where nobody moved', () => {
    const still: FrameSample[] = Array.from({ length: 50 }, (_, i) => ({
      t: i * 0.1,
      hipY: 0.4,
      thighAngle: 20,
      ankleGap: 0.1,
      shinLean: 25,
      kneeAngle: 175,
      trunkLean: 12,
      confidence: 0.9,
    }))

    const shape = buildChart(still, [])
    expect(shape).not.toBeNull()
    expect(shape!.line).not.toContain('NaN')
  })

  it('reports the clip length for the caption', () => {
    // Adding 0.1 repeatedly drifts, so the last sample lands just under or
    // just over - near enough for a caption, which is all it is for.
    expect(buildChart(wave(2, 8), [])!.duration).toBeCloseTo(8, 0)
  })
})
