import { Link } from 'react-router'

export function BackLink() {
  return (
    <Link
      to="/workouts"
      className="inline-flex min-h-11 items-center self-start text-label font-semibold text-accent no-underline"
    >
      <span aria-hidden="true">‹&nbsp;</span>
      All workouts
    </Link>
  )
}
