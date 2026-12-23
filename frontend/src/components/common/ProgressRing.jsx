/**
 * Refined SVG circular progress ring with tabular percentage readout.
 * Uses CSS variables so track & stroke adapt smoothly to light and dark modes.
 */
export function ProgressRing({
  percentage = 0,
  size = 96,
  strokeWidth = 9,
  color = 'var(--color-brand-pine)',
  label = '',
  sublabel = '',
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || `Completion ${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-surface-linen)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-300 ease-out"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-tabular font-bold text-text-ink ${
            size >= 84 ? 'text-xl leading-none' : 'text-xs leading-none'
          }`}
        >
          {clamped}%
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[10px] font-medium text-text-ash">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  )
}
