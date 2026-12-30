import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  AlertCircle,
  Camera,
  ImagePlus,
  Loader2,
  RotateCcw,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type MediaKind = 'image' | 'video'

export type MediaAttachment = {
  id: string
  file: File
  previewUrl: string
  kind: MediaKind
}

type CaptureMode = 'photo' | 'video'

type LiveMediaCaptureProps = {
  attachments: MediaAttachment[]
  onChange: (attachments: MediaAttachment[]) => void
  maxFiles?: number
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_VIDEO_BYTES = 50 * 1024 * 1024
const MAX_RECORDING_SECONDS = 60

const PREFERRED_VIDEO_TYPES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4',
]

function pickSupportedVideoMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  for (const candidate of PREFERRED_VIDEO_TYPES) {
    if (
      typeof MediaRecorder.isTypeSupported !== 'function' ||
      MediaRecorder.isTypeSupported(candidate)
    ) {
      return candidate
    }
  }
  return ''
}

function normalizeBaseMime(rawMime: string): 'video/webm' | 'video/mp4' {
  const base = rawMime.split(';')[0].trim().toLowerCase()
  return base === 'video/mp4' ? 'video/mp4' : 'video/webm'
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  const megabytes = bytes / (1024 * 1024)
  return `${megabytes >= 10 ? Math.round(megabytes) : megabytes.toFixed(1)} MB`
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function describeMediaError(error: unknown, mode: CaptureMode): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return mode === 'video'
          ? 'Camera or microphone permission was denied. Allow access in your browser settings and try again.'
          : 'Camera permission was denied. Allow camera access in your browser settings and try again.'
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return mode === 'video'
          ? 'No camera or microphone was found on this device.'
          : 'No camera was found on this device.'
      case 'NotReadableError':
      case 'TrackStartError':
        return 'Your camera is currently in use by another app or browser tab. Close it and try again.'
      case 'OverconstrainedError':
        return 'The requested camera settings are not supported by this device.'
      case 'SecurityError':
        return 'Camera access is blocked in this browser context. Open CampusFix over HTTPS or localhost.'
    }
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Could not access the device camera. Please check permissions and try again.'
}

function createAttachment(file: File, kind: MediaKind): MediaAttachment {
  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()
      .toString(36)
      .slice(2)}`,
    file,
    previewUrl: URL.createObjectURL(file),
    kind,
  }
}

export default function LiveMediaCapture({
  attachments,
  onChange,
  maxFiles = 1,
}: LiveMediaCaptureProps) {
  const headingId = useId()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const cancelRecordingRef = useRef(false)
  const activeModeRef = useRef<CaptureMode | null>(null)

  const [mode, setMode] = useState<CaptureMode | null>(null)
  const [starting, setStarting] = useState(false)
  const [recording, setRecording] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [micMutedFallback, setMicMutedFallback] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoNote, setInfoNote] = useState<string | null>(null)

  const attachmentsRef = useRef<MediaAttachment[]>(attachments)
  useEffect(() => {
    attachmentsRef.current = attachments
  }, [attachments])

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const stopStream = useCallback(() => {
    const stream = streamRef.current
    if (stream) {
      stream.getTracks().forEach((track) => {
        track.stop()
      })
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const closeCamera = useCallback(() => {
    clearTimer()
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      cancelRecordingRef.current = true
      try {
        recorder.stop()
      } catch {
        // Ignore stop errors during teardown.
      }
    }
    recorderRef.current = null
    chunksRef.current = []
    stopStream()
    activeModeRef.current = null
    setMode(null)
    setStarting(false)
    setRecording(false)
    setElapsedSeconds(0)
    setMicMutedFallback(false)
  }, [clearTimer, stopStream])

  useEffect(() => {
    return () => {
      cancelRecordingRef.current = true
      clearTimer()
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop()
        } catch {
          // Ignore stop errors on unmount.
        }
      }
      stopStream()
    }
  }, [clearTimer, stopStream])

  // Bind the active MediaStream once the preview <video> element mounts.
  useEffect(() => {
    if (mode && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      void videoRef.current.play().catch(() => {
        // Autoplay may resolve after metadata loads on some mobile browsers.
      })
    }
  }, [mode, starting])

  const startCamera = useCallback(
    async (targetMode: CaptureMode) => {
      closeCamera()
      setError(null)
      setInfoNote(null)

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setError(
          'Live camera capture is not supported in this browser or context. Use a modern browser over HTTPS or localhost.',
        )
        return
      }

      if (targetMode === 'video' && typeof MediaRecorder === 'undefined') {
        setError(
          'Video recording is not supported in this browser. Please use Capture Live Photo instead.',
        )
        return
      }

      setStarting(true)
      setMode(targetMode)
      activeModeRef.current = targetMode

      try {
        let stream: MediaStream
        let usedVideoOnly = false

        if (targetMode === 'video') {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: 'environment' } },
              audio: true,
            })
          } catch (audioErr) {
            if (
              audioErr instanceof DOMException &&
              (audioErr.name === 'NotAllowedError' ||
                audioErr.name === 'NotFoundError' ||
                audioErr.name === 'NotReadableError')
            ) {
              // Fall back to video-only so students can still report visual evidence.
              stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' } },
                audio: false,
              })
              usedVideoOnly = true
            } else {
              throw audioErr
            }
          }
        } else {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false,
          })
        }

        // Abort cleanly if the user closed the camera while waiting for permission.
        if (activeModeRef.current !== targetMode) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = stream
        setMicMutedFallback(usedVideoOnly)
        if (usedVideoOnly) {
          setInfoNote('Microphone unavailable — recording video without audio.')
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          void videoRef.current.play().catch(() => undefined)
        }
      } catch (err) {
        stopStream()
        activeModeRef.current = null
        setMode(null)
        setError(describeMediaError(err, targetMode))
      } finally {
        setStarting(false)
      }
    },
    [closeCamera, stopStream],
  )

  const replaceWithEvidence = useCallback(
    (nextItem: MediaAttachment) => {
      const current = attachmentsRef.current
      if (maxFiles === 1) {
        current.forEach((item) => URL.revokeObjectURL(item.previewUrl))
        onChange([nextItem])
      } else {
        const trimmed = [...current, nextItem].slice(0, maxFiles)
        onChange(trimmed)
      }
    },
    [maxFiles, onChange],
  )

  const handleCapturePhoto = useCallback(() => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setError('Camera preview is not ready yet. Wait a second and try again.')
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setError('Could not capture frame from camera.')
      return
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size === 0) {
          setError('Failed to capture photo. Please try again.')
          return
        }
        if (blob.size > MAX_IMAGE_BYTES) {
          setError('Captured photo exceeds the 5 MB limit. Please retake.')
          return
        }

        const file = new File([blob], `complaint-photo-${Date.now()}.jpg`, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        })
        replaceWithEvidence(createAttachment(file, 'image'))
        closeCamera()
        setError(null)
        setInfoNote(null)
      },
      'image/jpeg',
      0.9,
    )
  }, [closeCamera, replaceWithEvidence])

  const stopRecording = useCallback(() => {
    clearTimer()
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        setError('Could not stop recording cleanly. Please retake.')
        closeCamera()
      }
    }
    setRecording(false)
  }, [clearTimer, closeCamera])

  const handleStartRecording = useCallback(() => {
    const stream = streamRef.current
    if (!stream) {
      setError('Camera stream is not active. Open the camera and try again.')
      return
    }

    const preferredMime = pickSupportedVideoMimeType()
    if (preferredMime === null) {
      setError(
        'Video recording is not supported in this browser. Please capture a live photo instead.',
      )
      return
    }

    setError(null)
    chunksRef.current = []
    cancelRecordingRef.current = false

    try {
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream)

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onerror = () => {
        clearTimer()
        setRecording(false)
        setError('Video recording failed. Please retake the video.')
        closeCamera()
      }

      recorder.onstop = () => {
        clearTimer()
        if (cancelRecordingRef.current) {
          chunksRef.current = []
          return
        }

        const rawType = recorder.mimeType || preferredMime || 'video/webm'
        const baseType = normalizeBaseMime(rawType)
        const extension = baseType === 'video/mp4' ? 'mp4' : 'webm'
        const blob = new Blob(chunksRef.current, { type: baseType })
        chunksRef.current = []

        if (blob.size === 0) {
          setError('No video data was recorded. Please try again.')
          closeCamera()
          return
        }

        if (blob.size > MAX_VIDEO_BYTES) {
          setError(
            'Recorded video exceeds the 50 MB limit. Record a shorter clip and try again.',
          )
          closeCamera()
          return
        }

        const file = new File(
          [blob],
          `complaint-video-${Date.now()}.${extension}`,
          {
            type: baseType,
            lastModified: Date.now(),
          },
        )
        replaceWithEvidence(createAttachment(file, 'video'))
        closeCamera()
        setError(null)
        setInfoNote(null)
      }

      recorderRef.current = recorder
      recorder.start(250)
      setRecording(true)
      setElapsedSeconds(0)

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1
          if (next >= MAX_RECORDING_SECONDS) {
            stopRecording()
          }
          return next
        })
      }, 1000)
    } catch (err) {
      setError(describeMediaError(err, 'video'))
    }
  }, [clearTimer, closeCamera, replaceWithEvidence, stopRecording])

  const removeAttachment = (attachment: MediaAttachment) => {
    URL.revokeObjectURL(attachment.previewUrl)
    onChange(attachments.filter((item) => item.id !== attachment.id))
    setError(null)
    setInfoNote(null)
  }

  const handleRetake = (attachment: MediaAttachment) => {
    const nextMode: CaptureMode = attachment.kind === 'video' ? 'video' : 'photo'
    removeAttachment(attachment)
    void startCamera(nextMode)
  }

  return (
    <section className="space-y-3" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={headingId} className="text-sm font-medium text-[#FFFFFF]">
            Live Photo &amp; Video Capture
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-[#A7B4CA]">
            Optional. Capture a live photo or record a short video directly from
            your device camera so technicians can inspect the issue clearly.
          </p>
        </div>
        {attachments.length > 0 ? (
          <Badge
            variant="outline"
            className="border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#22D3EE] tabular-nums"
          >
            {attachments.length}/{maxFiles}
          </Badge>
        ) : null}
      </div>

      <div className="rounded-xl border border-[#34445F] bg-[#1E2B4A] p-4">
        {!mode ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => void startCamera('photo')}
              className="h-11 flex-1 border-[#34445F] bg-[#151F35] text-[#FFFFFF] hover:border-[#22D3EE]/60 hover:bg-[#151F35] hover:text-[#22D3EE]"
            >
              <Camera className="size-4 text-[#22D3EE]" />
              Capture Live Photo
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void startCamera('video')}
              className="h-11 flex-1 border-[#34445F] bg-[#151F35] text-[#FFFFFF] hover:border-[#22D3EE]/60 hover:bg-[#151F35] hover:text-[#22D3EE]"
            >
              <Video className="size-4 text-[#22D3EE]" />
              Record Live Video
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#FFFFFF]">
                {mode === 'photo' ? (
                  <Camera className="size-4 text-[#22D3EE]" />
                ) : (
                  <Video className="size-4 text-[#22D3EE]" />
                )}
                <span>
                  {mode === 'photo' ? 'Live photo camera' : 'Live video camera'}
                </span>
                {recording ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[0.68rem] font-semibold text-rose-200 tabular-nums">
                    <span className="size-2 animate-pulse rounded-full bg-rose-400" />
                    REC {formatDuration(elapsedSeconds)} /{' '}
                    {formatDuration(MAX_RECORDING_SECONDS)}
                  </span>
                ) : null}
                {micMutedFallback && mode === 'video' ? (
                  <Badge
                    variant="outline"
                    className="border-amber-400/40 bg-amber-500/10 text-[0.65rem] text-amber-200"
                  >
                    No audio
                  </Badge>
                ) : null}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={closeCamera}
                className="text-[#A7B4CA] hover:bg-[#151F35] hover:text-[#FFFFFF]"
              >
                <X className="size-3.5" />
                Close
              </Button>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#34445F] bg-[#10182D]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {starting ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#10182D]/90 text-xs text-[#A7B4CA]">
                  <Loader2 className="size-5 animate-spin text-[#22D3EE]" />
                  <span>Starting camera…</span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {mode === 'photo' ? (
                <Button
                  type="button"
                  disabled={starting}
                  onClick={handleCapturePhoto}
                  className="bg-[#22D3EE] text-[#10182D] hover:bg-[#22D3EE]/90"
                >
                  <Camera className="size-4" />
                  Take Photo
                </Button>
              ) : !recording ? (
                <Button
                  type="button"
                  disabled={starting}
                  onClick={handleStartRecording}
                  className="bg-[#22D3EE] text-[#10182D] hover:bg-[#22D3EE]/90"
                >
                  <Video className="size-4" />
                  Start Recording
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={stopRecording}
                  className="bg-rose-600 text-white hover:bg-rose-500"
                >
                  <Square className="size-3.5 fill-current" />
                  Stop Recording
                </Button>
              )}
            </div>
          </div>
        )}

        <p className="mt-3 text-[0.7rem] leading-relaxed text-[#A7B4CA]">
          Photos up to 5 MB (JPEG) · Videos up to 50 MB /{' '}
          {MAX_RECORDING_SECONDS}s (WebM/MP4). Live capture uses your device
          camera and stops automatically when you close it.
        </p>
      </div>

      {infoNote ? (
        <p className="rounded-lg border border-[#34445F] bg-[#151F35] px-3 py-2 text-xs text-[#A7B4CA]">
          {infoNote}
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-400/40 bg-rose-500/10 p-2.5 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {attachments.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#FFFFFF]">Captured evidence</p>
          <div className="grid gap-3 sm:grid-cols-1">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="overflow-hidden rounded-xl border border-[#34445F] bg-[#151F35]"
              >
                <div className="relative aspect-video overflow-hidden bg-[#10182D]">
                  {attachment.kind === 'image' ? (
                    <img
                      src={attachment.previewUrl}
                      alt={`Captured evidence ${attachment.file.name}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <video
                      src={attachment.previewUrl}
                      controls
                      preload="metadata"
                      playsInline
                      aria-label={`Recorded evidence ${attachment.file.name}`}
                      className="h-full w-full bg-black object-contain"
                    />
                  )}

                  <Badge
                    variant="secondary"
                    className={cn(
                      'absolute top-2 left-2 gap-1 border border-[#34445F] bg-[#10182D]/85 text-[0.65rem] text-[#22D3EE] backdrop-blur',
                    )}
                  >
                    {attachment.kind === 'image' ? (
                      <ImagePlus className="size-3" />
                    ) : (
                      <Video className="size-3" />
                    )}
                    {attachment.kind === 'image' ? 'Live photo' : 'Live video'}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#34445F] px-3 py-2">
                  <div className="min-w-0">
                    <p
                      className="truncate text-xs font-medium text-[#FFFFFF]"
                      title={attachment.file.name}
                    >
                      {attachment.file.name}
                    </p>
                    <p className="text-[0.7rem] text-[#A7B4CA]">
                      {attachment.kind === 'image' ? 'JPEG image' : 'Video clip'}{' '}
                      · {formatBytes(attachment.file.size)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => handleRetake(attachment)}
                      className="border-[#34445F] bg-[#1E2B4A] text-[#FFFFFF] hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                    >
                      <RotateCcw className="size-3" />
                      Retake
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      aria-label={`Remove ${attachment.file.name}`}
                      onClick={() => removeAttachment(attachment)}
                      className="text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
                    >
                      <Trash2 className="size-3" />
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
