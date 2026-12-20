import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useEscapeKey } from '@/hooks/useEscapeKey'

/**
 * Canonical ModalShell with top-right × close button, Escape key handling,
 * and safe backdrop dismissal (v2.0 §5 & §6.1).
 */
export function ModalShell({
  isOpen,
  onClose,
  title,
  subtitle = '',
  maxWidthClass = 'max-w-[500px]',
  disableDismiss = false,
  headerSlot = null,
  children,
}) {
  useEscapeKey(isOpen && !disableDismiss, onClose)

  useEffect(() => {
    if (!isOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Dimmed backdrop */}
      <button
        type="button"
        aria-label="Close dialog"
        disabled={disableDismiss}
        onClick={onClose}
        className="absolute inset-0 bg-[#1A1B1F]/40 backdrop-blur-[1px] disabled:cursor-default"
      />

      {/* Modal panel */}
      <div
        className={`relative z-10 w-full overflow-hidden rounded-[16px] border border-border-sand bg-surface-white ${maxWidthClass}`}
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-sand px-6 pt-5 pb-4">
          <div className="min-w-0 flex-1">
            {headerSlot}
            <h2 className="je-heading-editorial text-xl leading-snug text-text-ink">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-text-umber">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={disableDismiss}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-text-ash transition-colors hover:bg-canvas-ivory hover:text-text-ink disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  )
}
