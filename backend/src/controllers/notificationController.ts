import type { Request, Response } from 'express'
import * as notificationService from '../services/notificationService'

/** GET /api/notifications */
export async function listNotifications(
  req: Request,
  res: Response,
): Promise<void> {
  const result = await notificationService.listUserNotifications(req.user!.id)
  res.json({ data: result })
}

/** PATCH /api/notifications/:id/read */
export async function markRead(req: Request, res: Response): Promise<void> {
  const { id } = req.params as { id: string }
  const notification = await notificationService.markNotificationRead(
    id,
    req.user!.id,
  )
  res.json({ data: notification })
}

/** PATCH /api/notifications/read-all */
export async function markAllRead(req: Request, res: Response): Promise<void> {
  const updatedCount = await notificationService.markAllNotificationsRead(
    req.user!.id,
  )
  res.json({ data: { updatedCount } })
}
