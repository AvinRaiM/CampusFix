import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, openSync, readSync, closeSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import multer from 'multer'
import { env } from '../config/env'
import { ApiError } from '../lib/api-error'

/**
 * Image uploads for issue attachments.
 *
 * Files are written to UPLOAD_DIR (default backend/uploads, git-ignored) with a
 * random file name, so a user-supplied name can never influence the path.
 * Only JPEG, PNG and WebP images are accepted.
 *
 * Serving: app.ts exposes this directory at /uploads, and the issue DTO
 * returns imagePath such as "/uploads/<uuid>.jpg".
 */
export const uploadRoot = path.resolve(env.UPLOAD_DIR)

if (!existsSync(uploadRoot)) {
  mkdirSync(uploadRoot, { recursive: true })
}

const IMAGE_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

const VIDEO_MIME_EXTENSIONS: Record<string, string> = {
  'video/webm': '.webm',
  'video/mp4': '.mp4',
}

const ALL_EVIDENCE_MIME_EXTENSIONS: Record<string, string> = {
  ...IMAGE_MIME_EXTENSIONS,
  ...VIDEO_MIME_EXTENSIONS,
}

const MAX_VIDEO_MB = 50

function normalizeMimeType(rawMime: string): string {
  return rawMime.split(';')[0].trim().toLowerCase()
}

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadRoot)
  },
  filename: (_req, file, callback) => {
    const normalized = normalizeMimeType(file.mimetype)
    const extension = ALL_EVIDENCE_MIME_EXTENSIONS[normalized] ?? '.bin'
    callback(null, `${randomUUID()}${extension}`)
  },
})

const uploader = multer({
  storage,
  limits: {
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const normalized = normalizeMimeType(file.mimetype)
    if (!IMAGE_MIME_EXTENSIONS[normalized]) {
      callback(
        ApiError.unprocessable('Only JPEG, PNG or WebP images can be uploaded'),
      )
      return
    }
    callback(null, true)
  },
})

const evidenceUploader = multer({
  storage,
  limits: {
    fileSize: MAX_VIDEO_MB * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const normalized = normalizeMimeType(file.mimetype)
    if (!ALL_EVIDENCE_MIME_EXTENSIONS[normalized]) {
      callback(
        ApiError.unprocessable(
          'Only JPEG, PNG, WebP images or WebM, MP4 videos can be uploaded',
        ),
      )
      return
    }
    callback(null, true)
  },
})

/** Accepts a single multipart field named "photo" (optional, image only). */
export const uploadSingleImage = uploader.single('photo')

/**
 * Accepts a single multipart field named "photo" (optional) containing either
 * a live-captured photo (JPEG/PNG/WebP) or video (WebM/MP4).
 */
export const uploadComplaintEvidence = evidenceUploader.single('photo')

function hasValidImageMagicBytes(filePath: string): boolean {
  const fd = openSync(filePath, 'r')
  try {
    const header = Buffer.alloc(12)
    const bytesRead = readSync(fd, header, 0, 12, 0)
    if (bytesRead < 3) return false

    // JPEG: FF D8 FF
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
      return true
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytesRead >= 8 &&
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a
    ) {
      return true
    }

    // WebP: RIFF....WEBP
    if (
      bytesRead >= 12 &&
      header.subarray(0, 4).toString('ascii') === 'RIFF' &&
      header.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return true
    }

    return false
  } finally {
    closeSync(fd)
  }
}

function hasValidVideoMagicBytes(filePath: string): boolean {
  const fd = openSync(filePath, 'r')
  try {
    const header = Buffer.alloc(12)
    const bytesRead = readSync(fd, header, 0, 12, 0)
    if (bytesRead < 8) return false

    // WebM / Matroska (EBML): 1A 45 DF A3
    if (
      header[0] === 0x1a &&
      header[1] === 0x45 &&
      header[2] === 0xdf &&
      header[3] === 0xa3
    ) {
      return true
    }

    // MP4 / ISO BMFF: "ftyp" at byte offset 4
    if (header.subarray(4, 8).toString('ascii') === 'ftyp') {
      return true
    }

    return false
  } finally {
    closeSync(fd)
  }
}

function safeUnlink(filePath: string): void {
  try {
    unlinkSync(filePath)
  } catch {
    // Ignore cleanup errors.
  }
}

/**
 * Verifies the uploaded file's magic bytes match JPEG, PNG, or WebP so
 * spoofed Content-Type headers are rejected and removed from disk.
 */
export const validateUploadedImage: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.file) {
    next()
    return
  }

  try {
    if (!hasValidImageMagicBytes(req.file.path)) {
      safeUnlink(req.file.path)
      next(
        ApiError.unprocessable(
          'Uploaded file content is not a valid JPEG, PNG, or WebP image',
        ),
      )
      return
    }
    next()
  } catch (error) {
    safeUnlink(req.file.path)
    next(error)
  }
}

/**
 * Verifies complaint evidence uploads (photo or video) against both size
 * limits and magic bytes so spoofed MIME types are rejected and removed.
 */
export const validateUploadedEvidence: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.file) {
    next()
    return
  }

  const normalized = normalizeMimeType(req.file.mimetype)
  const isImage = Boolean(IMAGE_MIME_EXTENSIONS[normalized])
  const isVideo = Boolean(VIDEO_MIME_EXTENSIONS[normalized])

  try {
    if (isImage) {
      const maxImageBytes = env.MAX_UPLOAD_MB * 1024 * 1024
      if (req.file.size > maxImageBytes) {
        safeUnlink(req.file.path)
        next(
          ApiError.unprocessable(
            `Photo must be ${env.MAX_UPLOAD_MB} MB or smaller`,
          ),
        )
        return
      }
      if (!hasValidImageMagicBytes(req.file.path)) {
        safeUnlink(req.file.path)
        next(
          ApiError.unprocessable(
            'Uploaded file content is not a valid JPEG, PNG, or WebP image',
          ),
        )
        return
      }
      next()
      return
    }

    if (isVideo) {
      const maxVideoBytes = MAX_VIDEO_MB * 1024 * 1024
      if (req.file.size > maxVideoBytes) {
        safeUnlink(req.file.path)
        next(
          ApiError.unprocessable(`Video must be ${MAX_VIDEO_MB} MB or smaller`),
        )
        return
      }
      if (!hasValidVideoMagicBytes(req.file.path)) {
        safeUnlink(req.file.path)
        next(
          ApiError.unprocessable(
            'Uploaded file content is not a valid WebM or MP4 video',
          ),
        )
        return
      }
      next()
      return
    }

    safeUnlink(req.file.path)
    next(
      ApiError.unprocessable(
        'Only JPEG, PNG, WebP images or WebM, MP4 videos can be uploaded',
      ),
    )
  } catch (error) {
    safeUnlink(req.file.path)
    next(error)
  }
}
