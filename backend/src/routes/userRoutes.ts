import { Router } from 'express'
import {
  createUser,
  deleteUser,
  listUsers,
  updateUser,
} from '../controllers/userController'
import { authenticate, requireRole } from '../middleware/authMiddleware'
import { validateBody, validateParams, validateQuery } from '../middleware/validate'
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userIdParamSchema,
} from '../validators/user.schema'

const router = Router()

router.use(authenticate)

router.get(
  '/',
  requireRole('ADMIN'),
  validateQuery(listUsersQuerySchema),
  listUsers,
)
router.post(
  '/',
  requireRole('ADMIN'),
  validateBody(createUserSchema),
  createUser,
)
router.patch(
  '/:id',
  requireRole('ADMIN'),
  validateParams(userIdParamSchema),
  validateBody(updateUserSchema),
  updateUser,
)
router.delete(
  '/:id',
  requireRole('ADMIN'),
  validateParams(userIdParamSchema),
  deleteUser,
)

export default router
