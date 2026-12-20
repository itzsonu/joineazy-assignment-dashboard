import { ROLES } from '@/utils/constants'

/**
 * Canonical Joineazy interlocking bookmark-check monogram & wordmark (v2.0 §1.1).
 *
 * Variants:
 * - "light": dark pine mark + ink wordmark (light surfaces, Student shell)
 * - "dark": ivory mark + ivory wordmark (Archival Spruce sidebar, Admin login)
 * - "rail-monogram": square monogram only (collapsed 64px Admin icon rail)
 */
export function Logo({ variant = 'light', roleBadge = null, className = '' }) {
  const isDark = variant === 'dark' || variant === 'rail-monogram'
  const showWordmark = variant !== 'rail-monogram'

  const containerFill = isDark ? '#FAF9F6' : '#1E4D40'
  const strokeColor = isDark ? '#173B31' : '#FAF9F6'

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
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
          className={`je-heading-editorial text-xl leading-none ${
            isDark ? 'text-canvas-ivory' : 'text-text-ink'
          }`}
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
