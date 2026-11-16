import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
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
