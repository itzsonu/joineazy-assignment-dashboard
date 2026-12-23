import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, CheckCheck } from 'lucide-react'
import { useAuth, useEscapeKey, useNotifications } from '@/hooks'
import { formatTimestamp } from '@/utils/assignmentUtils'
import { getStudentDetailRoute } from '@/utils/constants'

/**
 * Student Notification Bell + Popover strictly scoped to currentUser.id.
 * Reads persistent notifications saved by Admin reminders in localStorage.
 */
export function StudentNotificationBell() {
  const { currentUser } = useAuth()
  const { getNotificationsForUser, markAsRead, markAllAsRead } =
    useNotifications()
  const navigate = useNavigate()

  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEscapeKey(open, () => setOpen(false))

  useEffect(() => {
    if (!open) return undefined
    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [open])

  const items = useMemo(
    () => getNotificationsForUser(currentUser?.id),
    [getNotificationsForUser, currentUser?.id],
  )

  const unreadCount = useMemo(
    () => items.filter((item) => !item.read).length,
    [items],
  )

  function handleSelectNotification(item) {
    markAsRead(item.id, currentUser?.id)
    setOpen(false)
    if (item.assignmentId) {
      navigate(getStudentDetailRoute(item.assignmentId))
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        aria-expanded={open}
        aria-haspopup="true"
        className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-border-sand bg-surface-white text-text-umber transition-colors hover:bg-canvas-ivory hover:text-text-ink"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            className="font-tabular absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-terracotta px-1 text-[9px] font-bold text-white"
            aria-hidden="true"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Student notifications"
          className="je-animate-modal fixed top-[72px] right-3 left-3 z-40 overflow-hidden rounded-[12px] border border-border-sand bg-surface-white sm:absolute sm:top-10 sm:right-0 sm:left-auto sm:w-80"
          style={{ boxShadow: 'var(--shadow-overlay)' }}
        >
          <div className="flex items-center justify-between border-b border-border-sand px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold text-text-ink">
                Notifications
              </h2>
              {unreadCount > 0 && (
                <span className="font-tabular rounded-full bg-accent-terracotta-soft px-2 py-0.5 text-[10px] font-semibold text-accent-terracotta-text">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllAsRead(currentUser?.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-pine hover:underline"
              >
                <CheckCheck className="h-3 w-3" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs font-medium text-text-umber">
                  No notifications yet
                </p>
                <p className="mt-1 text-[11px] text-text-ash">
                  Reminders sent by your professors will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border-sand">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-start gap-2 px-4 py-3 transition-colors hover:bg-canvas-ivory ${
                      item.read ? 'bg-surface-white' : 'bg-brand-sage-soft/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectNotification(item)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          item.read ? 'bg-transparent' : 'bg-accent-terracotta'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-text-ink">
                            {item.title}
                          </p>
                          {item.courseCode && (
                            <span className="je-code shrink-0 rounded-[4px] border border-border-sand bg-canvas-ivory px-1.5 py-0.5 text-[9px] font-medium text-text-umber">
                              {item.courseCode}
                            </span>
                          )}
                        </div>
                        {item.assignmentTitle && (
                          <p className="mt-0.5 truncate text-[11px] font-medium text-brand-pine">
                            {item.assignmentTitle}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs leading-snug break-words text-text-umber">
                          {item.message}
                        </p>
                        <p className="font-tabular mt-1 text-[10px] text-text-ash">
                          <span className="je-snow-name">{item.senderName}</span> ·{' '}
                          {formatTimestamp(item.createdAt)}
                        </p>
                      </div>
                    </button>

                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => markAsRead(item.id, currentUser?.id)}
                        aria-label={`Mark "${item.title}" as read`}
                        title="Mark as read"
                        className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border border-border-sand bg-surface-white text-text-ash transition-colors hover:border-brand-pine/50 hover:text-brand-pine"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
