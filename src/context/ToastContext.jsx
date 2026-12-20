import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { ToastContext } from './toastContextValue.js'

const AUTO_DISMISS_MS = 4000

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const [paused, setPaused] = useState(false)
  const timerRef = useRef(null)

  const dismissToast = useCallback(() => {
    setToast(null)
    setPaused(false)
  }, [])

  const showToast = useCallback(({ message, variant = 'success' }) => {
    setToast({ id: Date.now(), message, variant })
    setPaused(false)
  }, [])

  useEffect(() => {
    if (!toast || paused) return undefined
    timerRef.current = window.setTimeout(() => {
      setToast(null)
    }, AUTO_DISMISS_MS)
    return () => window.clearTimeout(timerRef.current)
  }, [toast, paused])

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <div
          className="je-animate-toast je-no-print fixed right-4 bottom-20 z-50 md:right-6 md:bottom-6"
          aria-live="polite"
          role="status"
        >
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className={`flex max-w-sm items-center gap-2.5 rounded-[10px] border bg-surface-white px-3.5 py-2.5 text-xs font-medium ${
              toast.variant === 'error'
                ? 'border-status-overdue-border text-status-overdue-text'
                : 'border-status-submitted-border text-status-submitted-text'
            }`}
            style={{ boxShadow: 'var(--shadow-toast)' }}
          >
            {toast.variant === 'error' ? (
              <AlertCircle
                className="h-4 w-4 shrink-0 text-status-overdue-dot"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-status-submitted-dot"
                aria-hidden="true"
              />
            )}
            <span className="flex-1 text-text-ink">{toast.message}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-text-ash transition-colors hover:bg-canvas-ivory hover:text-text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  )
}
