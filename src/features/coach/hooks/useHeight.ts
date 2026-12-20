import { useCallback, useState } from 'react'
import { MAX_HEIGHT_CM, MIN_HEIGHT_CM } from '../domain/units'

const STORAGE_KEY = 'ai-coach.profile.height-cm'

function read(): number | null {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY))
    return value >= MIN_HEIGHT_CM && value <= MAX_HEIGHT_CM ? value : null
  } catch {
    return null
  }
}

/**
 * The user's height in cm, kept in this browser. It turns frame fractions into
 * cm and m/s; without it the coach shows angles and percentages instead.
 */
export function useHeight(): [number | null, (cm: number | null) => void] {
  const [height, setHeight] = useState<number | null>(read)

  const save = useCallback((cm: number | null) => {
    setHeight(cm)
    try {
      if (cm === null) localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, String(cm))
    } catch {
      // Without storage the height lasts until the page closes.
    }
  }, [])

  return [height, save]
}
