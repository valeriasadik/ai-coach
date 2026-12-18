import type { MeasurementType } from './types'

export type MeasurementInfo = {
  label: string
  /** Where to put the tape, shown under the field so every session is taken the same way. */
  hint: string
}

export const MEASUREMENT_INFO: Record<MeasurementType, MeasurementInfo> = {
  chest: { label: 'Chest / back', hint: 'Around the chest at nipple height' },
  shoulders: { label: 'Shoulders', hint: 'Around the widest part of the shoulders' },
  arm: { label: 'Arm', hint: 'Around the biceps, arm relaxed' },
  waistHigh: { label: 'Upper waist', hint: '3 cm above the navel' },
  waistLow: { label: 'Lower waist', hint: '3 cm below the navel' },
  hip: { label: 'Hip', hint: 'Around the hip bones' },
  glute: { label: 'Glutes', hint: 'Around the widest part of the glutes' },
  thighHigh: { label: 'Upper thigh', hint: 'Just below the glutes' },
  thighMid: { label: 'Mid thigh', hint: 'Halfway between hip and knee' },
  calf: { label: 'Calf', hint: 'Widest part' },
  neck: { label: 'Neck', hint: "Below the Adam's apple" },
}
