import { ROLES } from '@/utils/constants'

/**
 * Canonical Joineazy interlocking bookmark-check monogram & wordmark (v2.0 §1.1).
 *
 * Variants:
 * - "light": pine mark + theme-aware ink wordmark (Student shell, light/dark card surfaces)
 * - "dark": ivory mark + always-light ivory wordmark (always-dark Archival Spruce sidebar & Admin login)
 * - "rail-monogram": square monogram only (collapsed 64px Admin icon rail)
 */
export function Logo({ variant = 'light', roleBadge = null, className = '' }) {
  const isDarkSurface = variant === 'dark' || variant === 'rail-monogram'
  const showWordmark = variant !== 'rail-monogram'

  const containerFill = isDarkSurface ? '#FAF9F6' : 'var(--color-brand-pine)'
  const strokeColor = isDarkSurface ? '#173B31' : '#FAF9F6'

  return (
    <div
      className={`je-snow-logo inline-flex items-center gap-2.5 ${
        isDarkSurface ? 'je-snow-on-dark' : ''
      } ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 36 36"
        fill="none"
        className="h-9 w-9 shrink-0"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="8" fill={containerFill} />
        <rect
          x="10"
          y="9"
          width="11"
          height="14"
          rx="2"
          stroke={strokeColor}
          strokeWidth="2"
        />
        <rect
          x="15"
          y="13"
          width="11"
          height="14"
          rx="2"
          fill={containerFill}
          stroke={strokeColor}
          strokeWidth="2"
        />
        <path
          d="M18 20.5l2 2 3.5-4"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span
          className={`text-xl leading-none font-semibold tracking-[-0.015em] ${
            isDarkSurface ? 'text-[#FAF9F6]' : 'text-text-ink'
          }`}
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Joineazy
        </span>
      )}

      {showWordmark && roleBadge === ROLES.STUDENT && (
        <span className="rounded-full border border-brand-sage-border bg-brand-sage-soft px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-brand-pine uppercase">
          Student
        </span>
      )}

      {showWordmark && roleBadge === ROLES.ADMIN && (
        <span className="rounded-full bg-accent-terracotta px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-white uppercase">
          Faculty
        </span>
      )}
    </div>
  )
}
