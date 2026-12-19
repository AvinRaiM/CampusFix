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

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadRoot)
  },
  filename: (_req, file, callback) => {
    const extension = MIME_EXTENSIONS[file.mimetype] ?? '.bin'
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
    if (!MIME_EXTENSIONS[file.mimetype]) {
      callback(
        ApiError.unprocessable('Only JPEG, PNG or WebP images can be uploaded'),
      )
      return
    }
    callback(null, true)
  },
})

/** Accepts a single multipart field named "photo" (optional). */
export const uploadSingleImage = uploader.single('photo')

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
      try {
        unlinkSync(req.file.path)
      } catch {
        // Ignore cleanup errors.
      }
      next(
        ApiError.unprocessable(
          'Uploaded file content is not a valid JPEG, PNG, or WebP image',
        ),
      )
      return
    }
    next()
  } catch (error) {
    try {
      unlinkSync(req.file.path)
    } catch {
      // Ignore cleanup errors.
    }
    next(error)
  }
}
