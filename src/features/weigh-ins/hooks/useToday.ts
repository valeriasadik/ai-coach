import { useEffect, useState } from 'react'
import { todayIso } from '../domain/dates'
import type { IsoDate } from '../domain/types'

/**
 * Today's date, refreshed whenever the app comes back to the foreground.
 *
 * On a phone the app can stay open for days. Without the refresh, opening it
 * the next morning would still default the form to yesterday and treat
 * yesterday's week as the current one.
 */
export function useToday(): IsoDate {
  const [today, setToday] = useState(() => todayIso(new Date()))

  useEffect(() => {
    // Setting the same string again does not re-render.
    const refresh = () => setToday(todayIso(new Date()))
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return today
}
