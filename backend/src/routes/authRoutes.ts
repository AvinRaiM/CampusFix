import { Router } from 'express'
import {
  changePassword,
  firebaseLogin,
  login,
  me,
  register,
  updateMe,
} from '../controllers/authController'
import { authenticate } from '../middleware/authMiddleware'
import { authRateLimiter } from '../middleware/rateLimit'
import { validateBody } from '../middleware/validate'
import {
  changePasswordSchema,
  firebaseLoginSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/auth.schema'

const router = Router()

router.post('/register', authRateLimiter, validateBody(registerSchema), register)
router.post('/login', authRateLimiter, validateBody(loginSchema), login)
router.post(
  '/firebase',
  authRateLimiter,
  validateBody(firebaseLoginSchema),
  firebaseLogin,
)
router.get('/me', authenticate, me)
router.patch('/me', authenticate, validateBody(updateProfileSchema), updateMe)
router.post(
  '/change-password',
  authRateLimiter,
  authenticate,
  validateBody(changePasswordSchema),
  changePassword,
)

export default router
