import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useEscapeKey } from '@/hooks/useEscapeKey'
import { useFocusTrap } from '@/hooks/useFocusTrap'

/**
 * Canonical ModalShell rendered into document.body via a React Portal so
 * `position: fixed; inset: 0` is always anchored to the real browser viewport
 * (never trapped by ancestor CSS transforms such as page-entrance animations).
 *
 * Layout: flex-column bounded by 100dvh, shrink-0 header, scrollable body
 * (`flex-1 min-h-0 overflow-y-auto`), and shrink-0 sibling footer.
 */
export function ModalShell({
  isOpen,
  onClose,
  title,
  subtitle = '',
  maxWidthClass = 'max-w-[500px]',
  panelClassName = '',
  disableDismiss = false,
  headerSlot = null,
  footer = null,
  children,
}) {
  useEscapeKey(isOpen && !disableDismiss, onClose)
  const trapRef = useFocusTrap(isOpen)

  useEffect(() => {
    if (!isOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  if (!isOpen || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden p-3 sm:p-4"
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
        className="je-animate-fade je-no-print absolute inset-0 bg-[#0B0F0D]/50 backdrop-blur-[1px] disabled:cursor-default"
      />

      {/* Modal panel — strictly bounded to 100dvh with sibling header, body & footer */}
      <div
        ref={trapRef}
        tabIndex={-1}
        className={`je-animate-modal relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full min-w-0 flex-col overflow-hidden rounded-[16px] border border-border-sand bg-surface-white sm:max-h-[calc(100dvh-2rem)] ${maxWidthClass} ${panelClassName}`}
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        {/* Fixed Header */}
        <div className="relative z-[1] flex shrink-0 items-start justify-between gap-4 border-b border-border-sand bg-surface-white px-5 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4">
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
            className="je-no-print flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-text-ash transition-colors hover:bg-canvas-ivory hover:text-text-ink disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Central Body (sibling of header & footer) */}
        <div className="je-print-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {/* Fixed Sibling Footer */}
        {footer && (
          <div className="je-no-print relative z-[1] shrink-0 border-t border-border-sand bg-surface-white px-5 py-3.5 sm:px-6 sm:py-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
