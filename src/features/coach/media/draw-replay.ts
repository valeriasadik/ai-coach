import { markedJoints } from '../domain/joints'
import type { Leg } from '../domain/landmarks'
import { poseAt, replayState, riseSpeedAt, valuesAt } from '../domain/replay'
import type { SetReview } from '../domain/review'
import type { FramePoint, FrameSample, FramingFrame } from '../domain/types'
import type { ScaleInfo } from '../domain/units'

/** 9:16, the shape phones and LinkedIn's mobile feed show full screen. */
export const REPLAY_WIDTH = 1080
export const REPLAY_HEIGHT = 1920

/**
 * The dark gym theme's tokens, as literal colours: an exported video has no
 * CSS. Keep in step with `.theme-dark` in tailwind.css.
 */
const C = {
  ground: '#101114',
  surface: '#1b1d21',
  ink: '#edebe6',
  inkSoft: '#a3a19b',
  line: '#2c2f34',
  accent: '#5fc9bf',
  accentSoft: '#1e3532',
  onAccent: '#0e1f1d',
  bone: '#ffffff',
}

const FONT = 'Inter, system-ui, sans-serif'
const M = 60 // outer margin

/** Body connections from MediaPipe's 33-point model, without the face. */
const BONES: readonly [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [27, 29],
  [29, 31],
  [27, 31],
  [24, 26],
  [26, 28],
  [28, 30],
  [30, 32],
  [28, 32],
]
const SEEN = 0.5

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export type ReplayFrameInput = {
  video: CanvasImageSource
  videoWidth: number
  videoHeight: number
  t: number
  review: SetReview
  frames: readonly FramingFrame[]
  samples: readonly FrameSample[]
  /**
   * The samples of the set, without the walks: speed and standing height are read
   * from them. While analysing the set is not known yet, so they are all of them.
   */
  setSamples: readonly FrameSample[]
  /** Centimetres per frame-height from the user's height, or null. */
  scale: number | null
  /** Length of the whole clip. While analysing, the samples stop at "now". */
  duration?: number
  /** A pill over the video, such as "Analysing · frame 421 of 1,235". */
  banner?: string
}

function font(size: number, weight = 400): string {
  return `${weight} ${size}px ${FONT}`
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Split text into lines no wider than `width`. */
function wrap(ctx: Ctx, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > width && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

export function drawReplayFrame(ctx: Ctx, input: ReplayFrameInput): void {
  const { review, t } = input
  const state = replayState(review, t)
  const live = valuesAt(input.samples, t)

  ctx.fillStyle = C.ground
  ctx.fillRect(0, 0, REPLAY_WIDTH, REPLAY_HEIGHT)
  ctx.textBaseline = 'alphabetic'

  // Header: exercise, view, rep counter, and the score of the last finished rep.
  ctx.fillStyle = C.ink
  ctx.font = font(68, 800)
  ctx.textAlign = 'left'
  ctx.fillText(review.profile.name.toUpperCase(), M, 130)
  ctx.fillStyle = C.inkSoft
  ctx.font = font(32, 500)
  // While analysing, the total is only what has been found so far.
  const repText = input.banner
    ? `${state.total} ${state.total === 1 ? 'rep' : 'reps'} found so far`
    : state.rep === null
      ? 'getting ready'
      : `rep ${state.rep} of ${state.total}`
  ctx.fillText(`${review.framing.view ?? review.profile.view} view · ${repText}`, M, 182)

  const lastScore = state.finished.at(-1)?.score ?? null
  ctx.textAlign = 'right'
  ctx.fillStyle = C.ink
  // Before the first rep finishes there is no score yet: a quiet dash, not a big bar.
  ctx.font = font(lastScore === null ? 64 : 128, 800)
  const scoreText = lastScore === null ? '–' : String(lastScore)
  ctx.fillText(scoreText, REPLAY_WIDTH - M - 92, 160)
  ctx.fillStyle = C.inkSoft
  ctx.font = font(36, 600)
  ctx.fillText('/100', REPLAY_WIDTH - M, 160)

  drawChips(ctx, state)
  drawTrace(ctx, input, state.rep)
  // While analysing, the reps found so far are not the whole set: never "Set done".
  const phase = input.banner && state.phase === 'Set done' ? 'Standing' : state.phase
  drawLive(ctx, input, phase, live)
  drawVideo(ctx, input)

  if (state.setDone && review.fix && !input.banner) drawFix(ctx, review.fix.text)
  if (input.banner) drawBanner(ctx, input.banner)

  ctx.textAlign = 'center'
  ctx.fillStyle = C.inkSoft
  ctx.font = font(26, 500)
  ctx.fillText(
    'AI Coach · measured on this phone, video never uploaded',
    REPLAY_WIDTH / 2,
    REPLAY_HEIGHT - 34,
  )
}

function drawChips(ctx: Ctx, state: ReturnType<typeof replayState>) {
  const total = Math.max(state.total, 1)
  const gap = 16
  const width = Math.min(170, (REPLAY_WIDTH - 2 * M - gap * (total - 1)) / total)
  const y = 230
  const height = 120
  for (let i = 0; i < state.total; i++) {
    const rep = i + 1
    const x = M + i * (width + gap)
    const done = state.finished.find((f) => f.rep === rep)
    roundRect(ctx, x, y, width, height, 22)
    ctx.fillStyle = C.surface
    ctx.fill()
    if (state.rep === rep && !done) {
      ctx.lineWidth = 5
      ctx.strokeStyle = C.accent
      ctx.stroke()
    }
    ctx.textAlign = 'left'
    ctx.fillStyle = C.inkSoft
    ctx.font = font(24, 500)
    ctx.fillText(`rep ${rep}`, x + 18, y + 40)
    ctx.textAlign = 'right'
    ctx.fillStyle = done ? C.ink : C.line
    ctx.font = font(width < 120 ? 40 : 50, 800)
    ctx.fillText(
      done ? (done.score === null ? '—' : String(done.score)) : '—',
      x + width - 16,
      y + 100,
    )
  }
}

/** The hip-height trace, drawn up to now, with a cursor: the shape of the whole set. */
function drawTrace(ctx: Ctx, input: ReplayFrameInput, currentRep: number | null) {
  const { samples, t, review } = input
  const x0 = M
  const y0 = 400
  const w = 560
  const h = 300
  roundRect(ctx, x0, y0, w, h, 28)
  ctx.fillStyle = C.surface
  ctx.fill()

  if (samples.length < 2) return
  const hips = samples.map((s) => s.hipY)
  const low = Math.min(...hips)
  const high = Math.max(...hips)
  const span = Math.max(high - low, 1e-6)
  const duration = input.duration || samples[samples.length - 1].t || 1
  const px = (time: number) => x0 + 28 + (time / duration) * (w - 56)
  // Lower in the frame is lower on the chart, like the body.
  const py = (hipY: number) => y0 + 50 + ((hipY - low) / span) * (h - 110)

  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const [colour, until] of [
    [C.line, Infinity],
    [C.accent, t],
  ] as const) {
    ctx.beginPath()
    let started = false
    for (const s of samples) {
      if (s.t > until) break
      if (started) ctx.lineTo(px(s.t), py(s.hipY))
      else {
        ctx.moveTo(px(s.t), py(s.hipY))
        started = true
      }
    }
    ctx.lineWidth = 6
    ctx.strokeStyle = colour
    ctx.stroke()
  }

  ctx.textAlign = 'center'
  ctx.font = font(24, 600)
  for (const rep of review.analysis.reps) {
    const bottom = samples.reduce((best, s) =>
      Math.abs(s.t - rep.bottomT) < Math.abs(best.t - rep.bottomT) ? s : best,
    )
    ctx.fillStyle = rep.index === currentRep ? C.accent : C.inkSoft
    ctx.fillText(String(rep.index), px(rep.bottomT), Math.min(y0 + h - 18, py(bottom.hipY) + 44))
  }

  ctx.strokeStyle = C.ink
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(px(Math.min(t, duration)), y0 + 30)
  ctx.lineTo(px(Math.min(t, duration)), y0 + h - 60)
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.fillStyle = C.inkSoft
  ctx.font = font(24, 500)
  ctx.fillText('Hip height', x0 + 28, y0 + 38)
}

function drawLive(
  ctx: Ctx,
  input: ReplayFrameInput,
  phase: string,
  live: ReturnType<typeof valuesAt>,
) {
  const x0 = M + 560 + 24
  const w = REPLAY_WIDTH - M - x0
  const y0 = 400
  roundRect(ctx, x0, y0, w, 300, 28)
  ctx.fillStyle = C.surface
  ctx.fill()

  ctx.textAlign = 'left'
  ctx.fillStyle = C.accent
  ctx.font = font(26, 700)
  ctx.fillText(phase.toUpperCase(), x0 + 28, y0 + 48)

  // The big number: rise speed in m/s when the height is known, else the knee angle.
  ctx.fillStyle = C.ink
  if (input.scale && live) {
    const ms = (riseSpeedAt(input.setSamples, input.t) * input.scale) / 100
    ctx.font = font(84, 800)
    ctx.fillText(ms.toFixed(2), x0 + 28, y0 + 140)
    ctx.fillStyle = C.inkSoft
    ctx.font = font(26, 500)
    ctx.fillText('≈ m/s rising now', x0 + 28, y0 + 176)
  } else {
    ctx.font = font(84, 800)
    ctx.fillText(
      live && Number.isFinite(live.kneeAngle) ? `${Math.round(live.kneeAngle)}°` : '—',
      x0 + 28,
      y0 + 140,
    )
    ctx.fillStyle = C.inkSoft
    ctx.font = font(26, 500)
    ctx.fillText('knee angle now', x0 + 28, y0 + 176)
  }

  const rows: [string, string][] = [
    ['Knee', live && Number.isFinite(live.kneeAngle) ? `${Math.round(live.kneeAngle)}°` : '—'],
    ['Trunk', live && Number.isFinite(live.trunkLean) ? `${Math.round(live.trunkLean)}°` : '—'],
  ]
  if (input.scale && live) {
    const standing = Math.min(...input.setSamples.map((s) => s.hipY))
    rows[0] = ['Hip down', `≈ ${Math.round((live.hipY - standing) * input.scale)} cm`]
  }
  ctx.font = font(28, 500)
  rows.forEach(([label, value], i) => {
    const y = y0 + 230 + i * 44
    ctx.textAlign = 'left'
    ctx.fillStyle = C.inkSoft
    ctx.fillText(label, x0 + 28, y)
    ctx.textAlign = 'right'
    ctx.fillStyle = C.ink
    ctx.fillText(value, x0 + w - 28, y)
  })
}

function drawVideo(ctx: Ctx, input: ReplayFrameInput) {
  const box = { x: M, y: 740, w: REPLAY_WIDTH - 2 * M, h: REPLAY_HEIGHT - 740 - 90 }
  const scale = Math.min(box.w / input.videoWidth, box.h / input.videoHeight)
  const w = input.videoWidth * scale
  const h = input.videoHeight * scale
  const x = box.x + (box.w - w) / 2
  const y = box.y + (box.h - h) / 2

  ctx.save()
  roundRect(ctx, box.x, box.y, box.w, box.h, 32)
  ctx.fillStyle = C.surface
  ctx.fill()
  ctx.clip()
  ctx.drawImage(input.video, x, y, w, h)

  const pose = poseAt(input.frames, input.t)
  if (pose) drawSkeleton(ctx, pose, input.review.leg, { x, y, w, h })
  ctx.restore()
}

function drawSkeleton(
  ctx: Ctx,
  pose: FramePoint[],
  leg: Leg,
  area: { x: number; y: number; w: number; h: number },
) {
  const at = (p: FramePoint) => [area.x + p.x * area.w, area.y + p.y * area.h] as const
  const unit = Math.max(area.w, area.h) / 140

  ctx.lineCap = 'round'
  ctx.lineWidth = unit * 0.9
  ctx.strokeStyle = C.bone
  for (const [a, b] of BONES) {
    if (pose[a].visibility < SEEN || pose[b].visibility < SEEN) continue
    const [x1, y1] = at(pose[a])
    const [x2, y2] = at(pose[b])
    ctx.globalAlpha = 0.9
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // The joints that feed a number are numbered, like the key in the app.
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const joint of markedJoints(leg)) {
    const p = pose[joint.index]
    if (p.visibility < SEEN) continue
    const [x, y] = at(p)
    ctx.beginPath()
    ctx.arc(x, y, unit * 1.9, 0, Math.PI * 2)
    ctx.fillStyle = C.accent
    ctx.fill()
    ctx.fillStyle = C.onAccent
    ctx.font = font(Math.round(unit * 2.2), 800)
    ctx.fillText(joint.label, x, y + unit * 0.1)
  }
  ctx.textBaseline = 'alphabetic'
}

function drawFix(ctx: Ctx, text: string) {
  ctx.font = font(40, 700)
  const lines = wrap(ctx, text, REPLAY_WIDTH - 2 * M - 80)
  const height = 70 + lines.length * 52
  const y = REPLAY_HEIGHT - 90 - 40 - height
  roundRect(ctx, M + 20, y, REPLAY_WIDTH - 2 * M - 40, height, 28)
  ctx.fillStyle = C.accent
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillStyle = C.onAccent
  ctx.font = font(26, 700)
  ctx.fillText('ONE THING TO WORK ON', M + 60, y + 52)
  ctx.font = font(40, 700)
  lines.forEach((line, i) => ctx.fillText(line, M + 60, y + 104 + i * 52))
}

function drawBanner(ctx: Ctx, text: string) {
  ctx.font = font(28, 700)
  const width = ctx.measureText(text).width + 64
  const x = (REPLAY_WIDTH - width) / 2
  roundRect(ctx, x, 770, width, 64, 32)
  ctx.fillStyle = C.accentSoft
  ctx.fill()
  ctx.fillStyle = C.accent
  ctx.textAlign = 'center'
  ctx.fillText(text, REPLAY_WIDTH / 2, 812)
}

export type ScaleIntroInput = {
  video: CanvasImageSource
  videoWidth: number
  videoHeight: number
  exercise: string
  heightCm: number
  scale: ScaleInfo
}

/**
 * The opening of the shared video: how a phone clip becomes centimetres.
 * Drawn on the standing frame the scale came from, with the measured line.
 */
export function drawScaleIntro(ctx: Ctx, input: ScaleIntroInput): void {
  const { scale, videoHeight } = input
  const bodyPx = (scale.floorY - scale.headY) * videoHeight
  const cmPerPx = input.heightCm / bodyPx

  ctx.fillStyle = C.ground
  ctx.fillRect(0, 0, REPLAY_WIDTH, REPLAY_HEIGHT)
  ctx.textAlign = 'left'
  ctx.fillStyle = C.ink
  ctx.font = font(68, 800)
  ctx.fillText(input.exercise.toUpperCase(), M, 130)
  ctx.fillStyle = C.inkSoft
  ctx.font = font(32, 500)
  ctx.fillText('Turning pixels into centimetres', M, 182)

  // The standing frame, with a ruler from the crown to the floor.
  const box = { x: M, y: 250, w: 560, h: 1500 }
  const k = Math.min(box.w / input.videoWidth, box.h / input.videoHeight)
  const w = input.videoWidth * k
  const h = input.videoHeight * k
  const x = box.x + (box.w - w) / 2
  const y = box.y + (box.h - h) / 2
  ctx.save()
  roundRect(ctx, box.x, box.y, box.w, box.h, 32)
  ctx.fillStyle = C.surface
  ctx.fill()
  ctx.clip()
  ctx.drawImage(input.video, x, y, w, h)
  const rulerX = Math.min(x + w - 40, x + scale.x * w + 90)
  const top = y + scale.headY * h
  const bottom = y + scale.floorY * h
  ctx.strokeStyle = C.accent
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(rulerX, top)
  ctx.lineTo(rulerX, bottom)
  for (const end of [top, bottom]) {
    ctx.moveTo(rulerX - 22, end)
    ctx.lineTo(rulerX + 22, end)
  }
  ctx.stroke()
  ctx.restore()

  const rows: [string, string, string][] = [
    ['Your height', `${input.heightCm} cm`, ''],
    ['Head to floor in your video', `${Math.round(bodyPx).toLocaleString('en')} px`, ''],
    ['So one pixel is', `${cmPerPx.toFixed(3)} cm`, 'every distance and speed after this uses it'],
  ]
  const colX = box.x + box.w + 44
  rows.forEach(([label, value, note], i) => {
    const top = 360 + i * 380
    ctx.textAlign = 'left'
    ctx.fillStyle = C.inkSoft
    ctx.font = font(30, 500)
    ctx.fillText(label, colX, top)
    ctx.fillStyle = i === 2 ? C.accent : C.ink
    ctx.font = font(70, 800)
    ctx.fillText(value, colX, top + 90)
    if (note) {
      ctx.fillStyle = C.inkSoft
      ctx.font = font(26, 500)
      wrap(ctx, note, REPLAY_WIDTH - colX - M).forEach((line, j) =>
        ctx.fillText(line, colX, top + 140 + j * 34),
      )
    }
  })

  ctx.textAlign = 'center'
  ctx.fillStyle = C.inkSoft
  ctx.font = font(26, 500)
  ctx.fillText(
    'AI Coach · measured on this phone, video never uploaded',
    REPLAY_WIDTH / 2,
    REPLAY_HEIGHT - 34,
  )
}
