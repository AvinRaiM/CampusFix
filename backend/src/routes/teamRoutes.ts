import { Router } from 'express'
import { createTeam, listTeams, updateTeam } from '../controllers/userController'
import { authenticate, requireRole } from '../middleware/authMiddleware'
import { validateBody, validateParams } from '../middleware/validate'
import {
  createTeamSchema,
  teamIdParamSchema,
  updateTeamSchema,
} from '../validators/user.schema'

const router = Router()

router.use(authenticate)

router.get('/', listTeams)
router.post('/', requireRole('ADMIN'), validateBody(createTeamSchema), createTeam)
router.patch(
  '/:id',
  requireRole('ADMIN'),
  validateParams(teamIdParamSchema),
  validateBody(updateTeamSchema),
  updateTeam,
)

export default router
