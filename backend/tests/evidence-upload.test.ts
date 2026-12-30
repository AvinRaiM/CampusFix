import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import type { NextFunction, Request, Response } from 'express'
import { env } from '../src/config/env'
import { validateUploadedEvidence } from '../src/middleware/upload'

function runMiddleware(file: Partial<Express.Multer.File> | undefined): Promise<unknown> {
  return new Promise((resolve) => {
    const req = { file } as Request
    const res = {} as Response
    const next: NextFunction = (err?: unknown) => resolve(err ?? null)
    validateUploadedEvidence(req, res, next)
  })
}

function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'campusfix-upload-test-'))
  return fn(dir).finally(() => {
    rmSync(dir, { recursive: true, force: true })
  })
}

test('validateUploadedEvidence accepts valid JPEG, WebM (with codecs), and MP4 files', async () => {
  await withTempDir(async (dir) => {
    const jpgPath = path.join(dir, 'live.jpg')
    writeFileSync(jpgPath, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]))
    assert.equal(
      await runMiddleware({ path: jpgPath, mimetype: 'image/jpeg', size: 6 }),
      null,
    )
    assert.equal(existsSync(jpgPath), true)

    const webmPath = path.join(dir, 'live.webm')
    writeFileSync(
      webmPath,
      Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01]),
    )
    assert.equal(
      await runMiddleware({
        path: webmPath,
        mimetype: 'video/webm;codecs=vp9,opus',
        size: 9,
      }),
      null,
    )
    assert.equal(existsSync(webmPath), true)

    const mp4Path = path.join(dir, 'live.mp4')
    writeFileSync(
      mp4Path,
      Buffer.concat([
        Buffer.from([0x00, 0x00, 0x00, 0x18]),
        Buffer.from('ftypmp42', 'ascii'),
      ]),
    )
    assert.equal(
      await runMiddleware({ path: mp4Path, mimetype: 'video/mp4', size: 12 }),
      null,
    )
    assert.equal(existsSync(mp4Path), true)
  })
})

test('validateUploadedEvidence rejects and removes spoofed video files', async () => {
  await withTempDir(async (dir) => {
    const fakeWebm = path.join(dir, 'fake.webm')
    writeFileSync(fakeWebm, Buffer.from('not really a video file', 'utf8'))

    const err = await runMiddleware({
      path: fakeWebm,
      mimetype: 'video/webm',
      size: 23,
    })
    assert.ok(err instanceof Error)
    assert.match(err.message, /not a valid WebM or MP4 video/i)
    assert.equal(existsSync(fakeWebm), false)
  })
})

test('validateUploadedEvidence rejects and removes oversized photos', async () => {
  await withTempDir(async (dir) => {
    const bigJpg = path.join(dir, 'big.jpg')
    writeFileSync(bigJpg, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]))

    const err = await runMiddleware({
      path: bigJpg,
      mimetype: 'image/jpeg',
      size: env.MAX_UPLOAD_MB * 1024 * 1024 + 1,
    })
    assert.ok(err instanceof Error)
    assert.match(err.message, /MB or smaller/i)
    assert.equal(existsSync(bigJpg), false)
  })
})

test('validateUploadedEvidence rejects unsupported MIME types and cleans up', async () => {
  await withTempDir(async (dir) => {
    const exePath = path.join(dir, 'bad.exe')
    writeFileSync(exePath, Buffer.from('MZ\x90\x00', 'binary'))

    const err = await runMiddleware({
      path: exePath,
      mimetype: 'application/octet-stream',
      size: 4,
    })
    assert.ok(err instanceof Error)
    assert.match(err.message, /Only JPEG, PNG, WebP images or WebM, MP4 videos/i)
    assert.equal(existsSync(exePath), false)
  })
})
