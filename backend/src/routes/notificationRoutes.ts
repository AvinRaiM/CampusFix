import { Router } from 'express'
import {
  listNotifications,
  markAllRead,
  markRead,
} from '../controllers/notificationController'
import { authenticate } from '../middleware/authMiddleware'

const router = Router()

router.use(authenticate)

router.get('/', listNotifications)
router.patch('/read-all', markAllRead)
router.patch('/:id/read', markRead)

export default router
