import { useCallback, useEffect, useMemo, useState } from 'react'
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

  // Keep notifications synchronized across open browser tabs.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.NOTIFICATIONS) {
        setNotifications(loadNotifications())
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

    // Synchronously compute against persisted state so back-to-back calls /
    // React StrictMode double-effects cannot insert duplicate dedupeKeys.
    let created = []
    setNotifications((prev) => {
      created = filterDuplicateNotifications(candidateEntries, prev)
      if (created.length === 0) return prev
      const next = [...created, ...prev]
      saveNotifications(next)
      return next
    })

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
    setNotifications((prev) => {
      let changed = false
      const next = prev.map((item) => {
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
      if (changed) saveNotifications(next)
      return changed ? next : prev
    })
  }, [])

  const markAllAsRead = useCallback((userId) => {
    if (!userId) return
    setNotifications((prev) => {
      let changed = false
      const next = prev.map((item) => {
        if (item.recipientId === userId && !item.read) {
          changed = true
          return { ...item, read: true }
        }
        return item
      })
      if (changed) saveNotifications(next)
      return changed ? next : prev
    })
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
