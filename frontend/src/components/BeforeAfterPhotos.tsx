import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Camera, ExternalLink, ImageOff, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { resolveAssetUrl } from '@/services/api'

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ACCEPTED_EXTENSION = /\.(jpe?g|png|webp)$/i
const MAX_PROOF_BYTES = 5 * 1024 * 1024

type PhotoSlotProps = {
  label: string
  badge: string
  badgeTone: 'slate' | 'cyan' | 'emerald' | 'amber'
  url: string | null
  alt: string
  emptyLabel: string
  compact?: boolean
}

const VIDEO_URL_PATTERN = /\.(mp4|webm)(\?.*)?$/i

function isVideoUrl(url: string): boolean {
  return VIDEO_URL_PATTERN.test(url)
}

function PhotoSlot({
  label,
  badge,
  badgeTone,
  url,
  alt,
  emptyLabel,
  compact = false,
}: PhotoSlotProps) {
  const toneClasses =
    badgeTone === 'emerald'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : badgeTone === 'cyan'
        ? 'border-cyan-200 bg-cyan-50 text-cyan-800'
        : badgeTone === 'amber'
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : 'border-[#3A4A67] bg-[#202F4B] text-[#CBD5E1]'

  return (
    <div className="overflow-hidden rounded-xl border border-[#34445F] bg-[#151F35] shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[#34445F] bg-[#151F35] px-3 py-1.5">
        <span className="text-[0.68rem] font-bold tracking-wider text-[#F8FAFC] uppercase">
          {label}
        </span>
        <span
          className={cn(
            'rounded-full border px-2 py-0.5 text-[0.62rem] font-semibold',
            toneClasses,
          )}
        >
          {badge}
        </span>
      </div>

      {url ? (
        isVideoUrl(url) ? (
          <div className="overflow-hidden bg-[#151F35]">
            <video
              src={url}
              controls
              preload="metadata"
              playsInline
              aria-label={alt}
              className={cn(
                'w-full bg-black object-contain',
                compact ? 'h-36 sm:h-40' : 'h-48 sm:h-52',
              )}
            />
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-between gap-1 border-t border-[#34445F] bg-[#151F35] px-3 py-1.5 text-[0.68rem] font-medium text-[#60A5FA]"
            >
              <span>Open full video</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
        ) : (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="group relative block overflow-hidden bg-[#151F35]"
          >
            <img
              src={url}
              alt={alt}
              loading="lazy"
              className={cn(
                'w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]',
                compact ? 'h-36 sm:h-40' : 'h-48 sm:h-52',
              )}
            />
            <span className="inline-flex w-full items-center justify-between gap-1 border-t border-[#34445F] bg-[#151F35] px-3 py-1.5 text-[0.68rem] font-medium text-[#60A5FA]">
              <span>Open full photo</span>
              <ExternalLink className="size-3" />
            </span>
          </a>
        )
      ) : (
        <div
          className={cn(
            'flex flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-slate-400',
            compact ? 'h-36 sm:h-40' : 'h-48 sm:h-52',
          )}
        >
          <ImageOff className="size-4 text-slate-300" />
          <span>{emptyLabel}</span>
        </div>
      )}
    </div>
  )
}

type BeforeAfterPhotosProps = {
  issueId: string
  imageUrl?: string | null
  resolutionImageUrl?: string | null
  previousResolutionImageUrl?: string | null
  compact?: boolean
  showEmptyWhenBothMissing?: boolean
}

/**
 * Displays Before (reported problem) and After (maintenance proof) photos side
 * by side so students, staff, and admins can visually compare the repair.
 */
export function BeforeAfterPhotos({
  issueId,
  imageUrl,
  resolutionImageUrl,
  previousResolutionImageUrl,
  compact = false,
  showEmptyWhenBothMissing = true,
}: BeforeAfterPhotosProps) {
  const beforeUrl = resolveAssetUrl(imageUrl)
  const afterUrl = resolveAssetUrl(resolutionImageUrl)
  const previousAfterUrl = resolveAssetUrl(previousResolutionImageUrl)

  if (!beforeUrl && !afterUrl && !previousAfterUrl) {
    if (!showEmptyWhenBothMissing) return null
    return (
      <div className="rounded-xl border border-dashed border-[#3A4A67] p-4 text-xs text-muted-foreground">
        No photographs uploaded for this complaint yet.
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <PhotoSlot
          label="Before"
          badge="Reported issue"
          badgeTone="slate"
          url={beforeUrl}
          alt={`Before repair photo for ${issueId}`}
          emptyLabel="No initial report photo"
          compact={compact}
        />
        <PhotoSlot
          label="After"
          badge={afterUrl ? 'Repair proof' : 'Pending proof'}
          badgeTone={afterUrl ? 'emerald' : 'cyan'}
          url={afterUrl}
          alt={`After repair photo for ${issueId}`}
          emptyLabel="No after-repair photo attached"
          compact={compact}
        />
      </div>

      {previousAfterUrl ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
          <span className="font-medium">
            Previous attempt proof photo preserved before reopening
          </span>
          <a
            href={previousAfterUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-amber-800 underline underline-offset-2"
          >
            View previous
            <ExternalLink className="size-3" />
          </a>
        </div>
      ) : null}
    </div>
  )
}

type ResolutionProofPickerProps = {
  file: File | null
  onChange: (file: File | null) => void
  disabled?: boolean
}

/**
 * Compact image picker for staff/admins to attach an optional after-repair
 * verification photo when marking a complaint as resolved.
 */
export function ResolutionProofPicker({
  file,
  onChange,
  disabled = false,
}: ResolutionProofPickerProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  )

  useEffect(() => {
    if (!previewUrl) return
    return () => {
      URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return

    const type = selected.type.toLowerCase()
    const validType = ACCEPTED_TYPES.has(type) || ACCEPTED_EXTENSION.test(selected.name)
    if (!validType) {
      setError('Please choose a JPG, PNG, or WebP image.')
      return
    }
    if (selected.size === 0 || selected.size > MAX_PROOF_BYTES) {
      setError('Resolution photo must be between 1 byte and 5 MB.')
      return
    }

    setError(null)
    onChange(selected)
  }

  return (
    <div className="space-y-2 rounded-xl border border-[#22D3EE]/35 bg-[#151F35] p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <label
            htmlFor={inputId}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC]"
          >
            <Sparkles className="size-3.5 text-[#67E8F9]" />
            After-repair photo (optional)
          </label>
          <p className="mt-0.5 text-[0.7rem] text-[#A7B4CA]">
            Attach a completion photo so the student can compare Before vs. After before confirming.
          </p>
        </div>
      </div>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={handleFileChange}
        className="sr-only"
      />

      {previewUrl && file ? (
        <div className="overflow-hidden rounded-lg border border-[#22D3EE]/35 bg-[#151F35]">
          <img
            src={previewUrl}
            alt="After-repair photo preview"
            className="h-32 w-full object-cover"
          />
          <div className="flex items-center justify-between gap-2 border-t border-[#34445F] px-2.5 py-1.5 text-xs">
            <span className="truncate font-medium text-[#F8FAFC]">{file.name}</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={disabled}
              onClick={() => {
                setError(null)
                onChange(null)
              }}
              className="h-7 px-2 text-xs text-[#FCA5A5] hover:bg-[#263653] hover:text-[#FCA5A5]"
            >
              <Trash2 className="size-3.5" />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-lg border-[#22D3EE]/40 bg-[#202F4B] text-xs font-medium text-[#F8FAFC] hover:border-[#2864EF] hover:bg-[#202F4B]"
        >
          <Camera className="size-3.5 text-[#60A5FA]" />
          Upload after-repair photo
        </Button>
      )}

      {error ? (
        <p role="alert" className="text-[0.72rem] font-medium text-[#FCA5A5]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
