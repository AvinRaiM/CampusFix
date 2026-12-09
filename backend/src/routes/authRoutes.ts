import { Router } from 'express'
import {
  firebaseLogin,
  login,
  me,
  register,
} from '../controllers/authController'
import { authenticate } from '../middleware/authMiddleware'
import { authRateLimiter } from '../middleware/rateLimit'
import { validateBody } from '../middleware/validate'
import {
  firebaseLoginSchema,
  loginSchema,
  registerSchema,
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

export default router
