import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  Clock3,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Tag,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import type { NotificationDto } from '@/lib/api-types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ApiError, api, NOTIFICATIONS_UPDATED_EVENT } from '@/services/api'

type FilterTab = 'all' | 'unread'

export default function NotificationsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState<FilterTab>('all')
  const [items, setItems] = useState<NotificationDto[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [markingAll, setMarkingAll] = useState(false)

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.listNotifications()
      setItems(res.items)
      setUnreadCount(res.unreadCount)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not load notifications.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const sync = () => {
      void api
        .listNotifications()
        .then((res) => {
          if (cancelled) return
          setItems(res.items)
          setUnreadCount(res.unreadCount)
          setError(null)
        })
        .catch((err: unknown) => {
          if (cancelled) return
          setError(
            err instanceof ApiError
              ? err.message
              : 'Could not load notifications.',
          )
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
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
  }, [])

  if (!user) return null

  const visibleItems = tab === 'unread' ? items.filter((n) => !n.isRead) : items

  const handleMarkRead = async (id: string) => {
    setBusyId(id)
    try {
      const updated = await api.markNotificationRead(id)
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)))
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

  const handleOpen = async (notification: NotificationDto) => {
    if (!notification.isRead) {
      await handleMarkRead(notification.id)
    }

    if (user.role === 'student') {
      navigate(`/track?code=${encodeURIComponent(notification.issue.id)}`)
    } else if (user.role === 'staff') {
      navigate(`/staff?issue=${encodeURIComponent(notification.issue.id)}`)
    } else {
      navigate(`/admin?issue=${encodeURIComponent(notification.issue.id)}`)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inbox"
        title="Notification centre"
        description="Stay up to date on complaint assignments, repair completions, and student confirmations."
        demo={false}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadNotifications()}
              disabled={loading}
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              Refresh
            </Button>
            {unreadCount > 0 ? (
              <Button
                type="button"
                onClick={() => void handleMarkAllRead()}
                disabled={markingAll}
                className="cf-btn-primary"
              >
                <CheckCheck className="size-4" />
                Mark all read ({unreadCount})
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={tab === 'all' ? 'default' : 'outline'}
          onClick={() => setTab('all')}
        >
          All ({items.length})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === 'unread' ? 'default' : 'outline'}
          onClick={() => setTab('unread')}
        >
          Unread ({unreadCount})
        </Button>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div className="space-y-2">
            <p className="text-xs">{error}</p>
            <Button size="sm" variant="outline" onClick={() => void loadNotifications()}>
              Retry
            </Button>
          </div>
        </div>
      ) : null}

      {loading && items.length === 0 ? (
        <Card className="rounded-3xl border-[#34445F] bg-[#1C2942] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.45)]">
          <CardContent className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" />
            Loading notifications...
          </CardContent>
        </Card>
      ) : visibleItems.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description={
            tab === 'unread'
              ? 'You are all caught up. Switch to All to see earlier updates.'
              : 'Updates about complaint assignments, repairs, and confirmations will appear here.'
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleItems.map((notification) => {
            const isReopen =
              notification.type === 'COMPLAINT_REOPENED_CONFIRMATION' ||
              notification.type === 'COMPLAINT_REOPENED_STAFF'
            const isNewComplaint = notification.type === 'COMPLAINT_CREATED'

            return (
              <Card
                key={notification.id}
                className={cn(
                  'rounded-2xl border bg-[#1E2B4A] shadow-[0_4px_20px_rgba(0,0,0,0.28)] transition-all hover:border-[#22D3EE]/60 hover:shadow-[0_6px_22px_rgba(34,211,238,0.12)]',
                  !notification.isRead
                    ? isReopen
                      ? 'border-[#F5DFB0]/50 border-l-4 border-l-[#F59E0B]'
                      : isNewComplaint
                        ? 'border-[#22D3EE]/50 border-l-4 border-l-[#22D3EE]'
                        : 'border-[#60A5FA]/50 border-l-4 border-l-[#22D3EE]'
                    : 'border-[#34445F]',
                )}
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <button
                    type="button"
                    onClick={() => void handleOpen(notification)}
                    className="min-w-0 flex-1 text-left focus-visible:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#10182D] px-2 py-0.5 font-mono text-xs font-semibold text-[#22D3EE] ring-1 ring-[#34445F]">
                        {notification.issue.id}
                      </span>
                      <StatusBadge status={notification.issue.status} />
                      <Badge
                        variant="outline"
                        className="border-[#34445F] bg-[#10182D]/70 text-[#A7B4CA]"
                      >
                        <Tag className="mr-1 size-3 text-[#22D3EE]" />
                        {notification.issue.category}
                      </Badge>
                      {isNewComplaint ? (
                        <Badge
                          variant="outline"
                          className="border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#22D3EE]"
                        >
                          New Complaint
                        </Badge>
                      ) : null}
                      {isReopen ? (
                        <Badge variant="outline" className="border-[#F5DFB0]/40 bg-[#FEF8EC]/10 text-[#FBBF24]">
                          <RotateCcw className="mr-1 size-3" />
                          Reopened
                        </Badge>
                      ) : null}
                      {!notification.isRead ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#22D3EE]/15 px-2 py-0.5 text-[0.65rem] font-semibold text-[#22D3EE]">
                          Unread
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-2 text-sm font-semibold text-[#FFFFFF]">
                      {notification.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#A7B4CA]">
                      {notification.message}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[0.72rem] text-[#A7B4CA]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5 text-[#22D3EE]" />
                        {notification.issue.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="size-3.5 text-[#22D3EE]" />
                        {formatDateTime(notification.createdAt)}
                      </span>
                    </div>
                  </button>

                  {!notification.isRead ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === notification.id}
                      onClick={() => void handleMarkRead(notification.id)}
                      className="shrink-0"
                    >
                      <Check className="size-3.5" />
                      Mark read
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
