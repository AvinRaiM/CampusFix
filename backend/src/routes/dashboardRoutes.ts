import { Router } from 'express'
import { dashboard } from '../controllers/dashboardController'
import { authenticate } from '../middleware/authMiddleware'

const router = Router()

router.get('/', authenticate, dashboard)

export default router
