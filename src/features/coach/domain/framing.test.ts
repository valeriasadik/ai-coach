import { describe, expect, it } from 'vitest'
import { checkFraming, classifyView } from './framing'
import type { FramePoint, FramingFrame } from './types'

const SIZE = { width: 1080, height: 1920 }

type Pose = {
  noseY?: number
  ankleY?: number
  ankleX?: number
  /** Shoulder width as a fraction of frame width. Small = side view. */
  shoulderWidth?: number
  visibility?: number
}

/**
 * A standing person in a portrait frame. Torso: shoulders at y 0.35, hips at
 * 0.55, so torso length is 0.2 × 1920 = 384 px.
 */
function frame(t: number, pose: Pose = {}): FramingFrame {
  const v = pose.visibility ?? 0.95
  const points: FramePoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: v }))
  const half = (pose.shoulderWidth ?? 0.03) / 2
  points[0] = { x: 0.5, y: pose.noseY ?? 0.15, visibility: v }
  points[11] = { x: 0.5 - half, y: 0.35, visibility: v }
  points[12] = { x: 0.5 + half, y: 0.35, visibility: v }
  points[23] = { x: 0.5 - half * 0.8, y: 0.55, visibility: v }
  points[24] = { x: 0.5 + half * 0.8, y: 0.55, visibility: v }
  points[27] = { x: pose.ankleX ?? 0.5, y: pose.ankleY ?? 0.85, visibility: v }
  points[28] = { x: pose.ankleX ?? 0.5, y: pose.ankleY ?? 0.85, visibility: v * 0.6 }
  return { t, points }
}

function clip(count: number, pose: (i: number) => Pose = () => ({})): FramingFrame[] {
  return Array.from({ length: count }, (_, i) => frame(i / 10, pose(i)))
}

function byId(report: ReturnType<typeof checkFraming>, id: string) {
  return report.checks.find((check) => check.id === id)
}

describe('checkFraming', () => {
  it('passes a well framed side view', () => {
    const report = checkFraming(clip(30), SIZE, 'side')
    expect(report.checks.map((check) => check.status)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok'])
    expect(report.view).toBe('side')
    expect(report.ready).toBe(true)
    expect(byId(report, 'distance')?.detail).toBe('You fill 78% of the frame height.')
  })

  it('says when the feet are cut off', () => {
    const report = checkFraming(
      clip(30, () => ({ ankleY: 0.999 })),
      SIZE,
      'side',
    )
    expect(byId(report, 'wholeBody')).toMatchObject({
      status: 'fix',
      detail:
        'In 100% of the clip your feet are out of frame. Move the phone back so head and feet always show.',
    })
    // Distance and drift cannot be judged without the feet: unknown, never ok.
    expect(byId(report, 'distance')?.status).toBe('unknown')
    expect(byId(report, 'steady')?.status).toBe('unknown')
    expect(report.ready).toBe(false)
  })

  it('asks to move closer when the body is small in the frame', () => {
    const report = checkFraming(
      clip(30, () => ({ noseY: 0.5, ankleY: 0.8 })),
      SIZE,
      'side',
    )
    expect(byId(report, 'distance')).toMatchObject({ status: 'fix' })
    expect(byId(report, 'distance')?.detail).toMatch(/^You fill 34% .* Move closer/)
  })

  it('asks to turn when a side exercise is filmed front-on', () => {
    const report = checkFraming(
      clip(30, () => ({ shoulderWidth: 0.25 })),
      SIZE,
      'side',
    )
    expect(report.view).toBe('front')
    expect(byId(report, 'view')?.detail).toBe(
      'This looks filmed from the front. Turn so the phone sees you from the side.',
    )
  })

  it('notices a phone that moves', () => {
    const report = checkFraming(
      clip(30, (i) => ({ ankleX: 0.3 + i * 0.01 })),
      SIZE,
      'side',
    )
    expect(byId(report, 'steady')?.status).toBe('fix')
  })

  it('does not blame the phone for a step between reps', () => {
    // One step at the middle of the clip, between a rep before it and one after.
    const stepped = clip(60, (i) => ({ ankleX: i < 30 ? 0.4 : 0.6 }))
    const first = { startT: stepped[5].t, endT: stepped[20].t }
    const second = { startT: stepped[35].t, endT: stepped[50].t }

    const report = checkFraming(stepped, SIZE, 'side', { reps: [first, second] })
    expect(byId(report, 'steady')?.status).toBe('ok')
  })

  it('still sees a phone that moves during the reps', () => {
    const drifting = clip(60, (i) => ({ ankleX: 0.3 + (i % 30) * 0.01 }))
    const first = { startT: drifting[0].t, endT: drifting[29].t }
    const second = { startT: drifting[30].t, endT: drifting[59].t }

    const report = checkFraming(drifting, SIZE, 'side', { reps: [first, second] })
    expect(byId(report, 'steady')?.status).toBe('fix')
  })

  it('flags poor visibility', () => {
    const report = checkFraming(
      clip(30, () => ({ visibility: 0.55 })),
      SIZE,
      'side',
    )
    expect(byId(report, 'visibility')?.status).toBe('fix')
  })

  it('judges nothing from too few frames', () => {
    const report = checkFraming(clip(3), SIZE, 'side')
    expect(report.checks.every((check) => check.status === 'unknown')).toBe(true)
    expect(report.view).toBeNull()
  })
})

describe('classifyView', () => {
  it.each([
    [0.15, 'side'],
    [0.45, 'angled'],
    [0.75, 'front'],
  ])('%f is %s', (ratio, view) => {
    expect(classifyView(ratio)).toBe(view)
  })
})
