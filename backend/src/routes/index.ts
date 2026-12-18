import { Router } from 'express'
import authRoutes from './authRoutes'
import dashboardRoutes from './dashboardRoutes'
import issueRoutes from './issueRoutes'
import notificationRoutes from './notificationRoutes'
import teamRoutes from './teamRoutes'
import userRoutes from './userRoutes'

const router = Router()

router.get('/', (_req, res) => {
  res.json({
    data: {
      name: 'CampusFix API',
      version: '1.0.0',
      documentation: 'See README.md for endpoint details',
    },
  })
})

router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/teams', teamRoutes)
router.use('/issues', issueRoutes)
router.use('/notifications', notificationRoutes)
router.use('/dashboard', dashboardRoutes)

export default router
