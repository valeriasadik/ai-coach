import { DAYS_PER_WEEK } from '../domain/constants'
import { formatChange, formatWeekRange } from '../domain/format'
import type { WeekSummary } from '../domain/types'
import { FocusStat } from '../../../shared/ui/FocusStat'
import { Panel } from '../../../shared/ui/Panel'

const oneDecimal = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/**
 * The top of the screen: the latest week's average. The week, not today, is
 * the number to watch, and its change is written in ink: losing or gaining can
 * each be the goal.
 */
export function ThisWeekCard({ week }: { week: WeekSummary & { averageKg: number } }) {
  const label = week.isPartial
    ? 'This week · average so far'
    : `${formatWeekRange(week.weekStart)} · average`
  return (
    <Panel aria-label="Latest weekly average">
      <FocusStat
        label={label}
        value={oneDecimal.format(week.averageKg)}
        unit="kg"
        detail={
          <>
            {week.changeKg === null
              ? 'Not enough days yet to compare'
              : `${formatChange(week.changeKg)} vs last week`}
            <span className="text-ink-soft">
              {' '}
              · {week.daysLogged} of {DAYS_PER_WEEK} days
            </span>
          </>
        }
      />
    </Panel>
  )
}
