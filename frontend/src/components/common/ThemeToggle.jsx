import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'

/**
 * Accessible Light/Dark theme toggle button.
 * Variants:
 * - "light": crisp bordered button adapting automatically to theme tokens
 * - "sidebar": light-ink button tuned for the always-dark Archival Spruce sidebar
 * - "sidebar-icon": compact square icon button for collapsed rail
 */
export function ThemeToggle({ variant = 'light', className = '' }) {
  const { isDark, toggleTheme } = useTheme()
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        aria-pressed={isDark}
        className={`flex w-full items-center justify-between gap-2 rounded-[8px] border border-[#FAF9F6]/20 px-3 py-1.5 text-xs font-medium text-[#FAF9F6]/90 transition-colors hover:bg-brand-spruce-active hover:text-[#FAF9F6] ${className}`}
      >
        <span className="inline-flex items-center gap-2">
          {isDark ? (
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </span>
        <span className="je-code text-[10px] text-[#FAF9F6]/65 uppercase">
          {isDark ? 'Dark' : 'Light'}
        </span>
      </button>
    )
  }

  if (variant === 'sidebar-icon') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title={label}
        aria-label={label}
        aria-pressed={isDark}
        className={`flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#FAF9F6]/20 text-[#FAF9F6]/85 transition-colors hover:bg-brand-spruce-active hover:text-[#FAF9F6] ${className}`}
      >
        {isDark ? (
          <Sun className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      aria-pressed={isDark}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-border-sand bg-surface-white text-text-umber transition-colors hover:bg-canvas-ivory hover:text-text-ink ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  )
}
