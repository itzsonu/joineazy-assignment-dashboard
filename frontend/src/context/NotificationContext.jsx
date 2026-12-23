import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  loadNotifications,
  saveNotifications,
} from '@/services/notificationService'
import { filterDuplicateNotifications } from '@/utils/notificationUtils'
import { STORAGE_KEYS } from '@/utils/constants'
import { NotificationContext } from './notificationContextValue.js'

let notificationCounter = 0

function makeNotificationId() {
  notificationCounter += 1
  return `notif-${Date.now()}-${notificationCounter}`
}

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState(() => loadNotifications())
  const notificationsRef = useRef(notifications)

  // Keep ref synchronized with React state across renders & updates.
  useEffect(() => {
    notificationsRef.current = notifications
  }, [notifications])

  // Keep notifications synchronized across open browser tabs.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.NOTIFICATIONS) {
        const fresh = loadNotifications()
        notificationsRef.current = fresh
        setNotifications(fresh)
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const sendNotifications = useCallback((entries) => {
    const list = Array.isArray(entries) ? entries : [entries]
    const nowIso = new Date().toISOString()

    const candidateEntries = list
      .filter((entry) => entry && entry.recipientId && entry.message)
      .map((entry) => ({
        id: makeNotificationId(),
        recipientId: entry.recipientId,
        senderId: entry.senderId ?? null,
        senderName: entry.senderName ?? 'Faculty Instructor',
        assignmentId: entry.assignmentId ?? null,
        assignmentTitle: entry.assignmentTitle ?? null,
        courseCode: entry.courseCode ?? null,
        title: entry.title ?? 'Assignment Reminder',
        message: entry.message,
        dedupeKey: entry.dedupeKey ?? null,
        createdAt: nowIso,
        read: false,
      }))

    if (candidateEntries.length === 0) return []

    // Compute and persist synchronously against the latest ref so:
    // 1. React 19 concurrent batching never makes this return `[]`.
    // 2. Back-to-back calls / StrictMode double-effects deduplicate cleanly.
    // 3. `localStorage.setItem` never runs inside a state updater callback.
    const current = notificationsRef.current
    const created = filterDuplicateNotifications(candidateEntries, current)
    if (created.length === 0) return []

    const next = [...created, ...current]
    notificationsRef.current = next
    saveNotifications(next)
    setNotifications(next)
    return created
  }, [])

  const getNotificationsForUser = useCallback(
    (userId) => {
      if (!userId) return []
      return notifications
        .filter((item) => item.recipientId === userId)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
    },
    [notifications],
  )

  const markAsRead = useCallback((notificationId, userId) => {
    const current = notificationsRef.current
    let changed = false
    const next = current.map((item) => {
      if (
        item.id === notificationId &&
        item.recipientId === userId &&
        !item.read
      ) {
        changed = true
        return { ...item, read: true }
      }
      return item
    })
    if (!changed) return
    notificationsRef.current = next
    saveNotifications(next)
    setNotifications(next)
  }, [])

  const markAllAsRead = useCallback((userId) => {
    if (!userId) return
    const current = notificationsRef.current
    let changed = false
    const next = current.map((item) => {
      if (item.recipientId === userId && !item.read) {
        changed = true
        return { ...item, read: true }
      }
      return item
    })
    if (!changed) return
    notificationsRef.current = next
    saveNotifications(next)
    setNotifications(next)
  }, [])

  const value = useMemo(
    () => ({
      notifications,
      sendNotifications,
      getNotificationsForUser,
      markAsRead,
      markAllAsRead,
    }),
    [
      notifications,
      sendNotifications,
      getNotificationsForUser,
      markAsRead,
      markAllAsRead,
    ],
  )

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}
