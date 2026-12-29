import { clsx } from 'clsx'
import type { KeyboardEvent, ReactNode } from 'react'
import type { MuscleRole } from '../domain/muscle-map'
import { MUSCLE_LABELS, MUSCLES, type Muscle } from '../domain/muscles'
import {
  BODY_HALF,
  BODY_HEIGHT,
  BODY_WIDTH,
  HEAD,
  MUSCLE_SHAPES,
  type BodyView,
} from './body-shapes'

const ROLE_CLASSES: Record<MuscleRole, string> = {
  main: 'fill-accent stroke-accent',
  helping: 'fill-accent-soft stroke-accent',
  none: 'fill-ground stroke-line',
}

const ROLE_TEXT: Record<MuscleRole, string> = {
  main: 'main muscle',
  helping: 'helps',
  none: 'not trained here',
}

type BodyFigureProps = {
  roleOf: (muscle: Muscle) => MuscleRole
  selected: Muscle | null
  onSelect: (muscle: Muscle) => void
}

/** A body seen from the front and from the back. Every muscle is a button. */
export function BodyFigure(props: BodyFigureProps) {
  return (
    <div className="flex justify-center gap-4">
      <BodySide view="front" title="Front" {...props} />
      <BodySide view="back" title="Back" {...props} />
    </div>
  )
}

function BodySide({
  view,
  title,
  roleOf,
  selected,
  onSelect,
}: BodyFigureProps & { view: BodyView; title: string }) {
  return (
    <figure className="m-0 max-w-50 flex-1 text-center">
      <svg
        viewBox={`0 0 ${BODY_WIDTH} ${BODY_HEIGHT}`}
        role="group"
        aria-label={`Body, ${view}`}
        className="block w-full"
      >
        <g className="fill-line">
          <ellipse {...HEAD} />
          <Mirrored>
            <path d={BODY_HALF} />
          </Mirrored>
        </g>
        {MUSCLES.filter((muscle) => MUSCLE_SHAPES[muscle].view === view).map((muscle) => (
          <MuscleButton
            key={muscle}
            muscle={muscle}
            role={roleOf(muscle)}
            selected={muscle === selected}
            onSelect={onSelect}
          />
        ))}
      </svg>
      <figcaption className="mt-1 text-caption text-ink-soft">{title}</figcaption>
    </figure>
  )
}

type MuscleButtonProps = {
  muscle: Muscle
  role: MuscleRole
  selected: boolean
  onSelect: (muscle: Muscle) => void
}

function MuscleButton({ muscle, role, selected, onSelect }: MuscleButtonProps) {
  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    // Space would scroll the page.
    event.preventDefault()
    onSelect(muscle)
  }

  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${MUSCLE_LABELS[muscle]}, ${ROLE_TEXT[role]}`}
      onClick={() => onSelect(muscle)}
      onKeyDown={handleKeyDown}
      className={clsx(
        'cursor-pointer',
        ROLE_CLASSES[role],
        selected ? 'stroke-ink stroke-3' : 'stroke-1',
      )}
    >
      <Mirrored>
        <path d={MUSCLE_SHAPES[muscle].half} />
      </Mirrored>
    </g>
  )
}

/** A half and its reflection. */
function Mirrored({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform={`translate(${BODY_WIDTH} 0) scale(-1 1)`}>{children}</g>
    </>
  )
}
