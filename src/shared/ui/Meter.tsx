type MeterProps = {
  label: string
  /** 0 to 1. */
  value: number
}

/** Progress is a bar with a border, not a hairline. */
export function Meter({ label, value }: MeterProps) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-4.5 w-full border-3 border-ink bg-paper p-0.5"
    >
      {/* The one inline style in the app: a width computed at runtime cannot be a token. */}
      <div
        className="h-full bg-blue transition-[width] duration-120 ease-linear"
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
