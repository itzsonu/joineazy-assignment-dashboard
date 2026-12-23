/**
 * Canonical initials-only avatar circle (v2.0 §1.2). No photographic headshots.
 */
const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-9 w-9 text-xs',
}

export function Avatar({ user, size = 'md', className = '' }) {
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide select-none ${sizeClass} ${className}`}
      style={{
        backgroundColor: user?.avatarBg ?? '#EDF4F1',
        color: user?.avatarText ?? '#1E4D40',
      }}
      aria-label={user?.name ?? 'User avatar'}
    >
      {user?.initials ?? '??'}
    </span>
  )
}
