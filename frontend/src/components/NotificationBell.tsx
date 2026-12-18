import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  Check,
  CheckCheck,
  Clock3,
  MapPin,
  RotateCcw,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import type { NotificationDto } from '@/lib/api-types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { api, NOTIFICATIONS_UPDATED_EVENT } from '@/services/api'

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotificationDto[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [markingAll, setMarkingAll] = useState(false)

  useEffect(() => {
    if (!user) return
    let cancelled = false

    const sync = () => {
      void api
        .listNotifications()
        .then((res) => {
          if (cancelled) return
          setItems(res.items)
          setUnreadCount(res.unreadCount)
        })
        .catch(() => {
          // Keep current list if network request fails momentarily.
        })
    }

    sync()
    const timer = window.setInterval(sync, 25_000)
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, sync)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, sync)
    }
  }, [user])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open])

  if (!user) return null

  const handleMarkRead = async (id: string) => {
    setBusyId(id)
    try {
      const updated = await api.markNotificationRead(id)
      setItems((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } finally {
      setBusyId(null)
    }
  }

  const handleMarkAllRead = async () => {
    setMarkingAll(true)
    try {
      await api.markAllNotificationsRead()
      const nowIso = new Date().toISOString()
      setItems((prev) =>
        prev.map((item) =>
          item.isRead ? item : { ...item, isRead: true, readAt: nowIso },
        ),
      )
      setUnreadCount(0)
    } finally {
      setMarkingAll(false)
    }
  }

  const handleOpenNotification = async (notification: NotificationDto) => {
    if (!notification.isRead) {
      await handleMarkRead(notification.id)
    }
    setOpen(false)

    if (user.role === 'student') {
      navigate(`/track?code=${encodeURIComponent(notification.issue.id)}`)
    } else if (user.role === 'staff') {
      navigate(`/staff?issue=${encodeURIComponent(notification.issue.id)}`)
    } else {
      navigate(`/admin?issue=${encodeURIComponent(notification.issue.id)}`)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        className="relative"
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
      >
        <Bell className="size-4.5" />
        {unreadCount > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-gradient-to-r from-[#08BCEB] to-[#2864EF] px-1 text-[0.62rem] font-bold leading-4 text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-18 z-50 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-2xl backdrop-blur-xl sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <div>
              <p className="text-sm font-semibold text-[#142B50]">
                Notifications
              </p>
              <p className="text-[0.7rem] text-slate-500">
                {unreadCount > 0
                  ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`
                  : 'All caught up'}
              </p>
            </div>
            {unreadCount > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-[#2864EF]"
                onClick={() => void handleMarkAllRead()}
                disabled={markingAll}
              >
                <CheckCheck className="size-3.5" />
                Mark all read
              </Button>
            ) : null}
          </div>

          <div className="mt-2.5 max-h-96 space-y-2 overflow-y-auto pr-0.5">
            {items.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No notifications yet. Updates appear here when complaints are
                resolved or reopened.
              </p>
            ) : (
              items.map((item) => {
                const isResolvedNotif = item.type === 'COMPLAINT_RESOLVED'
                const isReopened =
                  item.type === 'COMPLAINT_REOPENED_STAFF' ||
                  item.type === 'COMPLAINT_REOPENED_CONFIRMATION'

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'rounded-xl border p-3 transition-colors',
                      !item.isRead
                        ? isReopened
                          ? 'border-orange-200 bg-orange-50/55'
                          : isResolvedNotif
                            ? 'border-cyan-200 bg-cyan-50/55'
                            : 'border-blue-200 bg-blue-50/55'
                        : 'border-slate-200/80 bg-[#F7F8FC]/60',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!item.isRead ? (
                          <span
                            className={cn(
                              'size-2 rounded-full',
                              isReopened
                                ? 'bg-orange-500'
                                : isResolvedNotif
                                  ? 'bg-cyan-500'
                                  : 'bg-[#2864EF]',
                            )}
                          />
                        ) : null}
                        <span className="font-mono text-[0.68rem] font-semibold text-[#142B50]">
                          {item.issue.id}
                        </span>
                        <StatusBadge
                          status={item.issue.status}
                          className="text-[0.62rem]"
                        />
                      </div>

                      {!item.isRead ? (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(item.id)}
                          disabled={busyId === item.id}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.65rem] font-medium text-slate-600 hover:bg-white hover:text-[#142B50]"
                        >
                          <Check className="size-3" />
                          Read
                        </button>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleOpenNotification(item)}
                      className="mt-1.5 block w-full text-left"
                    >
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#142B50]">
                        {isReopened ? (
                          <RotateCcw className="size-3.5 text-orange-600" />
                        ) : null}
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        {item.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3" />
                          {item.issue.location}
                        </span>
                        {item.issue.resolvedAt ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="size-3" />
                            Resolved {formatDateTime(item.issue.resolvedAt)}
                          </span>
                        ) : null}
                      </div>
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
