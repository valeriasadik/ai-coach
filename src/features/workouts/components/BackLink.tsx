import { Link } from 'react-router'

type BackLinkProps = { to?: string; children?: string }

export function BackLink({ to = '/workouts', children = 'All workouts' }: BackLinkProps) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center self-start text-label font-semibold text-accent no-underline"
    >
      <span aria-hidden="true">‹&nbsp;</span>
      {children}
    </Link>
  )
}
