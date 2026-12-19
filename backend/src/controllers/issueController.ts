import type { Request, Response } from 'express'
import { ApiError } from '../lib/api-error'
import * as issueService from '../services/issueService'
import type {
  AddCommentInput,
  AssignIssueInput,
  CreateIssueInput,
  ListIssuesInput,
  UpdateIssueInput,
  VerifyResolutionInput,
} from '../validators/issue.schema'

/** GET /api/issues */
export async function listIssues(req: Request, res: Response): Promise<void> {
  const query = req.validatedQuery as ListIssuesInput
  const result = await issueService.listIssues(query, req.user!)
  res.json({ data: result.items, meta: result.meta })
}

/** GET /api/issues/track/:code — lookup by "CF-1042". */
export async function trackIssue(req: Request, res: Response): Promise<void> {
  const { code } = req.validatedParams as { code: string }
  const issue = await issueService.getIssue(code, req.user!)
  res.json({ data: issue })
}

/** GET /api/issues/:id — UUID or ticket code. */
export async function getIssue(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const issue = await issueService.getIssue(id, req.user!)
  res.json({ data: issue })
}

/** POST /api/issues — JSON or multipart with an optional "photo" field. */
export async function createIssue(req: Request, res: Response): Promise<void> {
  const imagePath = req.file ? `/uploads/${req.file.filename}` : null
  const issue = await issueService.createIssue(
    req.body as CreateIssueInput,
    req.user!,
    imagePath,
  )
  res.status(201).json({ data: issue })
}

/** PATCH /api/issues/:id — staff and admins (JSON or multipart with optional "photo"). */
export async function updateIssue(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const resolutionImagePath = req.file ? `/uploads/${req.file.filename}` : undefined
  const issue = await issueService.updateIssue(
    id,
    req.body as UpdateIssueInput,
    req.user!,
    resolutionImagePath,
  )
  res.json({ data: issue })
}

/** POST /api/issues/:id/assign — admin only. */
export async function assignIssue(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const issue = await issueService.assignIssue(
    id,
    req.body as AssignIssueInput,
    req.user!,
  )
  res.json({ data: issue })
}

/** POST /api/issues/:id/claim — staff claims an available complaint. */
export async function claimIssue(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const issue = await issueService.claimIssue(id, req.user!)
  res.json({ data: issue })
}

/** GET /api/issues/:id/comments */
export async function listComments(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const comments = await issueService.listComments(id, req.user!)
  res.json({ data: comments })
}

/** POST /api/issues/:id/comments */
export async function addComment(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const comment = await issueService.addComment(
    id,
    req.body as AddCommentInput,
    req.user!,
  )
  res.status(201).json({ data: comment })
}

/** GET /api/issues/:id/history */
export async function getIssueHistory(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const events = await issueService.getIssueHistory(id, req.user!)
  res.json({ data: events })
}

/** POST /api/issues/:id/verify — original student confirms fix or reopens. */
export async function verifyResolution(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const issue = await issueService.verifyIssueResolution(
    id,
    req.body as VerifyResolutionInput,
    req.user!,
  )
  res.json({ data: issue })
}

/** POST /api/issues/:id/attachment — multipart field "photo". */
export async function uploadAttachment(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.file) {
    throw ApiError.unprocessable('Attach an image using the "photo" field')
  }

  const { id } = req.validatedParams as { id: string }
  const issue = await issueService.attachImage(id, req.user!, req.file.filename)
  res.json({ data: issue })
}
