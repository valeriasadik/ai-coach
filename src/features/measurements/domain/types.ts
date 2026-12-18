import type { IsoDate } from '../../../shared/dates/iso-date'

/** The eleven perimeters, in the order they are taken and shown. */
export const MEASUREMENT_TYPES = [
  'chest',
  'shoulders',
  'arm',
  'waistHigh',
  'waistLow',
  'hip',
  'glute',
  'thighHigh',
  'thighMid',
  'calf',
  'neck',
] as const

export type MeasurementType = (typeof MEASUREMENT_TYPES)[number]

/** Values in cm. A type that was not measured that day is absent, never zero. */
export type MeasurementValues = Partial<Record<MeasurementType, number>>

export type MeasurementSession = {
  date: IsoDate
  values: MeasurementValues
}
