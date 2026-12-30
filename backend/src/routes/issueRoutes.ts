import { Router } from 'express'
import {
  addComment,
  assignIssue,
  claimIssue,
  createIssue,
  getIssue,
  getIssueHistory,
  listComments,
  listIssues,
  trackIssue,
  updateIssue,
  uploadAttachment,
  verifyResolution,
} from '../controllers/issueController'
import { authenticate, requireRole } from '../middleware/authMiddleware'
import {
  uploadComplaintEvidence,
  uploadSingleImage,
  validateUploadedEvidence,
  validateUploadedImage,
} from '../middleware/upload'
import { validateBody, validateParams, validateQuery } from '../middleware/validate'
import {
  addCommentSchema,
  assignIssueSchema,
  createIssueSchema,
  listIssuesQuerySchema,
  updateIssueSchema,
  verifyResolutionSchema,
} from '../validators/issue.schema'
import {
  issueIdParamSchema,
  trackParamSchema,
} from '../validators/common.schema'

const router = Router()

router.use(authenticate)

router.get('/', validateQuery(listIssuesQuerySchema), listIssues)
// Only students may submit complaints. Staff triage/update existing issues and
// admins monitor/assign them, but neither role can create new complaints.
router.post(
  '/',
  requireRole('STUDENT'),
  uploadComplaintEvidence,
  validateUploadedEvidence,
  validateBody(createIssueSchema),
  createIssue,
)

// Static segments must be registered before the "/:id" catch-all.
router.get('/track/:code', validateParams(trackParamSchema), trackIssue)

router.get('/:id', validateParams(issueIdParamSchema), getIssue)
router.patch(
  '/:id',
  requireRole('STAFF', 'ADMIN'),
  validateParams(issueIdParamSchema),
  uploadSingleImage,
  validateUploadedImage,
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
router.post(
  '/:id/claim',
  requireRole('STAFF'),
  validateParams(issueIdParamSchema),
  claimIssue,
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
  '/:id/verify',
  requireRole('STUDENT'),
  validateParams(issueIdParamSchema),
  validateBody(verifyResolutionSchema),
  verifyResolution,
)
router.post(
  '/:id/attachment',
  requireRole('STUDENT', 'ADMIN'),
  validateParams(issueIdParamSchema),
  uploadSingleImage,
  validateUploadedImage,
  uploadAttachment,
)

export default router
