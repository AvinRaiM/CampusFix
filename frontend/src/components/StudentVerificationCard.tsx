import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BeforeAfterPhotos } from '@/components/BeforeAfterPhotos'
import type { IssueDto } from '@/lib/api-types'
import { formatDateTime } from '@/lib/format'
import { ApiError, api } from '@/services/api'

type StudentVerificationCardProps = {
  issue: Pick<
    IssueDto,
    | 'id'
    | 'title'
    | 'description'
    | 'location'
    | 'resolvedAt'
    | 'resolvedByName'
    | 'imageUrl'
    | 'resolutionImageUrl'
    | 'previousResolutionImageUrl'
  >
  onVerified: (decision: 'FIXED' | 'NOT_FIXED') => Promise<void> | void
}

export default function StudentVerificationCard({
  issue,
  onVerified,
}: StudentVerificationCardProps) {
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState<'FIXED' | 'NOT_FIXED' | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)

  const submitDecision = async (decision: 'FIXED' | 'NOT_FIXED') => {
    setSubmitting(decision)
    setError(null)
    try {
      await api.verifyResolution(issue.id, {
        decision,
        ...(decision === 'NOT_FIXED' && reason.trim()
          ? { reason: reason.trim() }
          : {}),
      })
      await onVerified(decision)
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to record your verification response right now.',
      )
    } finally {
      setSubmitting(null)
    }
  }

  return (
    <div className="rounded-2xl border border-[#22D3EE]/35 bg-gradient-to-br from-[#1C2942] via-[#1C2942] to-[#202F4B] p-4 shadow-[0_12px_28px_-16px_rgba(8,188,235,0.35)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[0.68rem] font-bold tracking-[0.14em] text-cyan-800 uppercase">
            <Clock3 className="size-3.5 text-cyan-600" />
            Awaiting Student Confirmation
          </p>
          <h4 className="mt-1 text-sm font-bold text-[#F8FAFC]">
            Has the maintenance team fixed your problem?
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-[#A7B4CA]">
            {issue.id} in {issue.location} was marked as resolved
            {issue.resolvedByName ? ` by ${issue.resolvedByName}` : ''}
            {issue.resolvedAt ? ` on ${formatDateTime(issue.resolvedAt)}` : ''}.
          </p>
        </div>
      </div>

      {issue.imageUrl || issue.resolutionImageUrl ? (
        <div className="mt-3">
          <BeforeAfterPhotos
            issueId={issue.id}
            imageUrl={issue.imageUrl}
            resolutionImageUrl={issue.resolutionImageUrl}
            previousResolutionImageUrl={issue.previousResolutionImageUrl}
            compact
            showEmptyWhenBothMissing={false}
          />
        </div>
      ) : null}

      <div className="mt-3">
        <input
          type="text"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={400}
          disabled={submitting !== null}
          placeholder="Optional note if the issue still needs attention…"
          aria-label="Optional reopening note"
          className="h-9 w-full rounded-xl border border-[#34445F] bg-[#151F35] px-3 text-xs text-[#F8FAFC] shadow-xs outline-none focus-visible:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-400/30"
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
        >
          <AlertTriangle className="size-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          size="sm"
          disabled={submitting !== null}
          onClick={() => void submitDecision('FIXED')}
          className="flex-1 rounded-xl bg-emerald-600 font-semibold text-white shadow-xs hover:bg-emerald-700"
        >
          {submitting === 'FIXED' ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="size-3.5" />
          )}
          YES, THE PROBLEM IS FIXED
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={submitting !== null}
          onClick={() => void submitDecision('NOT_FIXED')}
          className="flex-1 rounded-xl border-orange-300 bg-orange-50/90 font-semibold text-orange-800 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
        >
          {submitting === 'NOT_FIXED' ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RotateCcw className="size-3.5" />
          )}
          NO, THE PROBLEM IS NOT FIXED
        </Button>
      </div>
    </div>
  )
}
