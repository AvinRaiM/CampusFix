import { Router } from 'express'
import {
  addComment,
  assignIssue,
  createIssue,
  getIssue,
  getIssueHistory,
  listComments,
  listIssues,
  trackIssue,
  updateIssue,
  uploadAttachment,
} from '../controllers/issueController'
import { authenticate, requireRole } from '../middleware/authMiddleware'
import { uploadSingleImage } from '../middleware/upload'
import { validateBody, validateParams, validateQuery } from '../middleware/validate'
import {
  addCommentSchema,
  assignIssueSchema,
  createIssueSchema,
  listIssuesQuerySchema,
  updateIssueSchema,
} from '../validators/issue.schema'
import {
  issueIdParamSchema,
  trackParamSchema,
} from '../validators/common.schema'

const router = Router()

router.use(authenticate)

router.get('/', validateQuery(listIssuesQuerySchema), listIssues)
router.post('/', uploadSingleImage, validateBody(createIssueSchema), createIssue)

// Static segments must be registered before the "/:id" catch-all.
router.get('/track/:code', validateParams(trackParamSchema), trackIssue)

router.get('/:id', validateParams(issueIdParamSchema), getIssue)
router.patch(
  '/:id',
  requireRole('STAFF', 'ADMIN'),
  validateParams(issueIdParamSchema),
  validateBody(updateIssueSchema),
  updateIssue,
)
router.post(
  '/:id/assign',
  requireRole('ADMIN'),
  validateParams(issueIdParamSchema),
  validateBody(assignIssueSchema),
  assignIssue,
)
router.get(
  '/:id/comments',
  validateParams(issueIdParamSchema),
  listComments,
)
router.post(
  '/:id/comments',
  validateParams(issueIdParamSchema),
  validateBody(addCommentSchema),
  addComment,
)
router.get(
  '/:id/history',
  validateParams(issueIdParamSchema),
  getIssueHistory,
)
router.post(
  '/:id/attachment',
  validateParams(issueIdParamSchema),
  uploadSingleImage,
  uploadAttachment,
)

export default router
