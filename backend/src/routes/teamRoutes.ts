import { Router } from 'express'
import { createTeam, listTeams } from '../controllers/userController'
import { authenticate, requireRole } from '../middleware/authMiddleware'
import { validateBody } from '../middleware/validate'
import { createTeamSchema } from '../validators/user.schema'

const router = Router()

router.use(authenticate)

router.get('/', listTeams)
router.post('/', requireRole('ADMIN'), validateBody(createTeamSchema), createTeam)

export default router
