import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { api, NOTIFICATIONS_UPDATED_EVENT } from '@/services/api'

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!user) return
    let cancelled = false

    const sync = () => {
      void api
        .listNotifications()
        .then((res) => {
          if (cancelled) return
          setUnreadCount(res.unreadCount)
        })
        .catch(() => {
          // Keep current count if network request fails momentarily.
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

  if (!user) return null

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => navigate('/notifications')}
      className="relative"
      aria-label={
        unreadCount > 0
          ? `Notifications (${unreadCount} unread)`
          : 'Notifications'
      }
    >
      <Bell className="size-4.5 text-[#111827]" strokeWidth={2.1} />
      {unreadCount > 0 ? (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-gradient-to-r from-[#08BCEB] to-[#2864EF] px-1 text-[0.62rem] font-bold leading-4 text-white ring-2 ring-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      ) : null}
    </Button>
  )
}
