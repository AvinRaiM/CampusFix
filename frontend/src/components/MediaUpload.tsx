import { useId, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import {
  AlertCircle,
  CloudUpload,
  ImagePlus,
  Paperclip,
  Trash2,
  Video,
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

type MediaUploadProps = {
  attachments: MediaAttachment[]
  onChange: (attachments: MediaAttachment[]) => void
  maxFiles?: number
  allowedKinds?: MediaKind[]
}

const DEFAULT_MAX_FILES = 5
// Matches the API upload limit (MAX_UPLOAD_MB, default 5).
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_VIDEO_BYTES = 50 * 1024 * 1024

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const VIDEO_TYPES = new Set(['video/mp4', 'video/webm'])
const IMAGE_EXTENSION = /\.(jpe?g|png|webp)$/i
const VIDEO_EXTENSION = /\.(mp4|webm)$/i

function getMediaKind(file: File): MediaKind | null {
  const type = file.type.toLowerCase()

  if (IMAGE_TYPES.has(type)) return 'image'
  if (VIDEO_TYPES.has(type)) return 'video'

  // Some browsers leave `file.type` empty for files selected from certain
  // operating-system dialogs, so fall back to the extension.
  if (IMAGE_EXTENSION.test(file.name)) return 'image'
  if (VIDEO_EXTENSION.test(file.name)) return 'video'

  return null
}

function getMediaLabel(file: File, kind: MediaKind): string {
  const extension = file.name.split('.').pop()?.toUpperCase()

  if (extension && /^(JPE?G|PNG|WEBP|MP4|WEBM)$/.test(extension)) {
    return `${extension} ${kind}`
  }

  const mimeSubtype = file.type.split('/')[1]?.toUpperCase()
  return mimeSubtype ? `${mimeSubtype} ${kind}` : kind
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`

  const megabytes = bytes / (1024 * 1024)
  return `${megabytes >= 10 ? Math.round(megabytes) : megabytes.toFixed(1)} MB`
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

export default function MediaUpload({
  attachments,
  onChange,
  maxFiles: maxFilesProp,
  allowedKinds: allowedKindsProp,
}: MediaUploadProps) {
  const [errors, setErrors] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const helpId = useId()

  const maxFiles = Math.max(1, maxFilesProp ?? DEFAULT_MAX_FILES)
  const allowedKinds = allowedKindsProp ?? ['image', 'video']
  const allowImages = allowedKinds.includes('image')
  const allowVideos = allowedKinds.includes('video')
  const acceptedTypes = [
    allowImages ? 'image/jpeg,image/png,image/webp' : null,
    allowVideos ? 'video/mp4,video/webm' : null,
  ]
    .filter(Boolean)
    .join(',')
  const mediaLabel =
    allowImages && allowVideos
      ? 'Photo or Video'
      : allowImages
        ? 'Photo'
        : 'Video'
  const acceptedDescription = [
    allowImages ? 'JPG, JPEG, PNG, WEBP images' : null,
    allowVideos ? 'MP4, WEBM videos' : null,
  ]
    .filter(Boolean)
    .join(' or ')
  const sizeDescription = [
    allowImages ? 'Images up to 5 MB' : null,
    allowVideos ? 'Videos up to 50 MB' : null,
  ]
    .filter(Boolean)
    .join(', ')

  const atLimit = attachments.length >= maxFiles

  const addFiles = (files: File[]) => {
    if (files.length === 0) {
      setErrors(['No files were selected.'])
      return
    }

    const next = [...attachments]
    const nextErrors: string[] = []

    for (const file of files) {
      if (next.length >= maxFiles) {
        nextErrors.push(
          `You can attach up to ${maxFiles} ${maxFiles === 1 ? 'file' : 'files'}.`,
        )
        break
      }

      if (file.size === 0) {
        nextErrors.push(`${file.name} is empty.`)
        continue
      }

      const kind = getMediaKind(file)
      if (!kind) {
        nextErrors.push(
          `${file.name} is not a supported file type. Use ${acceptedDescription}.`,
        )
        continue
      }

      if (
        (kind === 'image' && !allowImages) ||
        (kind === 'video' && !allowVideos)
      ) {
        nextErrors.push(
          `${file.name} is not supported here. Use ${acceptedDescription}.`,
        )
        continue
      }

      const duplicate = next.some(
        (attachment) =>
          attachment.file.name === file.name &&
          attachment.file.size === file.size &&
          attachment.file.lastModified === file.lastModified,
      )

      if (duplicate) {
        nextErrors.push(`${file.name} is already attached.`)
        continue
      }

      const maxBytes = kind === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES
      if (file.size > maxBytes) {
        nextErrors.push(
          `${file.name} is too large. ${
            kind === 'image' ? 'Images' : 'Videos'
          } must be ${kind === 'image' ? '5 MB' : '50 MB'} or smaller.`,
        )
        continue
      }

      next.push(createAttachment(file, kind))
    }

    if (next.length !== attachments.length) {
      onChange(next)
    }

    setErrors(nextErrors)
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : []
    event.target.value = ''
    addFiles(files)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    addFiles(Array.from(event.dataTransfer.files))
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setIsDragging(true)
  }

  const removeAttachment = (attachment: MediaAttachment) => {
    URL.revokeObjectURL(attachment.previewUrl)
    onChange(
      attachments.filter((current) => current.id !== attachment.id),
    )
    setErrors([])
  }

  return (
    <section className="space-y-3" aria-labelledby={`${inputId}-title`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={`${inputId}-title`} className="text-sm font-medium">
            Upload {mediaLabel} of the Damaged Component
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Optional. Add {maxFiles === 1 ? 'one file' : `up to ${maxFiles} files`}{' '}
            so the technician can see exactly what is wrong.
          </p>
        </div>
        {attachments.length > 0 ? (
          <Badge variant="outline" className="tabular-nums">
            {attachments.length}/{maxFiles}
          </Badge>
        ) : null}
      </div>

      <div
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'rounded-xl border border-dashed border-slate-200 bg-[#F7F8FC] px-4 py-6 text-center transition-colors',
          isDragging
            ? 'border-primary bg-primary/5 ring-2 ring-primary/15'
            : 'hover:border-primary/50 hover:bg-primary/5',
          atLimit && 'opacity-70',
        )}
      >
        <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CloudUpload className="size-5" />
        </span>

        <p className="mt-2.5 text-sm font-medium">
          {isDragging ? 'Drop files to attach' : 'Drag and drop files here'}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          or choose them from your device
        </p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          disabled={atLimit}
          onClick={() => inputRef.current?.click()}
        >
          <Paperclip />
          Choose files
        </Button>

        <p
          id={helpId}
          className="mx-auto mt-2.5 max-w-md text-[0.7rem] leading-relaxed text-muted-foreground"
        >
          {acceptedDescription}. {sizeDescription} each.{' '}
          {atLimit
            ? `Maximum of ${maxFiles} ${maxFiles === 1 ? 'file' : 'files'} attached — remove one to add another.`
            : 'Drag and drop is supported.'}
        </p>

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={acceptedTypes}
          multiple={maxFiles > 1}
          className="sr-only"
          disabled={atLimit}
          aria-describedby={helpId}
          onChange={handleInputChange}
        />
      </div>

      {errors.length > 0 ? (
        <ul
          role="alert"
          className="space-y-1.5 rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-xs text-destructive"
        >
          {errors.map((error, index) => (
            <li key={`${error}-${index}`} className="flex gap-1.5">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              <span>{error}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {attachments.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium">Selected files</p>
            <p className="text-[0.7rem] text-muted-foreground tabular-nums">
              {attachments.length} of {maxFiles}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="overflow-hidden rounded-xl border bg-background"
              >
                <div className="relative aspect-video overflow-hidden bg-muted">
                  {attachment.kind === 'image' ? (
                    <img
                      src={attachment.previewUrl}
                      alt={`Preview of ${attachment.file.name}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <video
                      src={attachment.previewUrl}
                      controls
                      preload="metadata"
                      playsInline
                      aria-label={`Preview of ${attachment.file.name}`}
                      className="h-full w-full bg-black object-contain"
                    />
                  )}

                  <Badge
                    variant="secondary"
                    className="absolute top-2 left-2 gap-1 bg-background/90 text-[0.65rem] backdrop-blur"
                  >
                    {attachment.kind === 'image' ? (
                      <ImagePlus className="size-3" />
                    ) : (
                      <Video className="size-3" />
                    )}
                    {attachment.kind === 'image' ? 'Image' : 'Video'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
                  <div className="min-w-0">
                    <p
                      className="truncate text-xs font-medium"
                      title={attachment.file.name}
                    >
                      {attachment.file.name}
                    </p>
                    <p className="text-[0.7rem] text-muted-foreground">
                      {getMediaLabel(attachment.file, attachment.kind)} ·{' '}
                      {formatBytes(attachment.file.size)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="shrink-0"
                    aria-label={`Remove ${attachment.file.name}`}
                    onClick={() => removeAttachment(attachment)}
                  >
                    <Trash2 />
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
