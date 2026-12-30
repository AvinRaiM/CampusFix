import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Fan,
  Lightbulb,
  Loader2,
  MapPin,
  MoreHorizontal,
  Projector,
  Send,
  ShieldAlert,
  Sparkles,
  WandSparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import LiveMediaCapture from '@/components/LiveMediaCapture'
import type { MediaAttachment } from '@/components/LiveMediaCapture'
import PageHeader from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { IssueCategory, IssueDetailDto, Priority } from '@/lib/api-types'
import type { Building, ReportCategory } from '@/lib/demo-issues'
import { suggestComplaint } from '@/lib/complaint-assistance'
import { cn } from '@/lib/utils'
import { ApiError, api } from '@/services/api'

type CategoryOption = {
  value: ReportCategory
  label: string
  icon: LucideIcon
  apiCategory: IssueCategory
}

/**
 * The report form keeps its student-friendly labels and maps each one to a
 * category the backend accepts. The API exposes broad categories (Electrical,
 * Plumbing, IT / Network, ...), not individual fixtures.
 */
const categories: CategoryOption[] = [
  {
    value: 'Fan is not working',
    label: 'Fan is not working',
    icon: Fan,
    apiCategory: 'Electrical',
  },
  {
    value: 'Bulb is not working',
    label: 'Bulb is not working',
    icon: Lightbulb,
    apiCategory: 'Electrical',
  },
  {
    value: 'Projector is not working',
    label: 'Projector is not working',
    icon: Projector,
    apiCategory: 'IT / Network',
  },
  {
    value: 'Other',
    label: 'Other',
    icon: MoreHorizontal,
    apiCategory: 'Other',
  },
]

const priorities: {
  value: Priority
  label: string
  description: string
  dot: string
}[] = [
  {
    value: 'Low',
    label: 'Low',
    description: 'Cosmetic, no safety impact',
    dot: 'bg-slate-400',
  },
  {
    value: 'Medium',
    label: 'Medium',
    description: 'Affects daily use of the space',
    dot: 'bg-sky-500',
  },
  {
    value: 'High',
    label: 'High',
    description: 'Blocks a room or service',
    dot: 'bg-orange-500',
  },
  {
    value: 'Urgent',
    label: 'Urgent',
    description: 'Safety risk — escalate now',
    dot: 'bg-rose-500',
  },
]

const buildings: Building[] = ['Main Building', 'Mech Block', 'New Building']

const selectClassName =
  'h-9 w-full rounded-lg border border-[#3A4A67] bg-[#151F35] px-2.5 text-sm text-[#F8FAFC] shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

const responseTargets = [
  { label: 'Urgent', value: 'Under 2 hours', dot: 'bg-rose-500' },
  { label: 'High', value: 'Same day', dot: 'bg-orange-500' },
  { label: 'Medium', value: 'Within 24 hours', dot: 'bg-sky-500' },
  { label: 'Low', value: 'Within 72 hours', dot: 'bg-slate-400' },
]

type FormErrors = {
  title?: string
  building?: string
  description?: string
}

export default function ReportIssue() {
  const [category, setCategory] = useState<ReportCategory>('Fan is not working')
  const [title, setTitle] = useState('')
  const [building, setBuilding] = useState<Building | ''>('')
  const [roomNumber, setRoomNumber] = useState('')
  const [priority, setPriority] = useState<Priority>('Medium')
  const [description, setDescription] = useState('')
  const [attachments, setAttachments] = useState<MediaAttachment[]>([])
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submittedIssue, setSubmittedIssue] = useState<IssueDetailDto | null>(
    null,
  )
  const [apiError, setApiError] = useState<string | null>(null)
  const [dismissedSignature, setDismissedSignature] = useState<string | null>(null)

  // Keep the latest attachments available to the unmount cleanup without
  // re-registering the effect every time a file is added or removed.
  const attachmentsRef = useRef<MediaAttachment[]>([])

  useEffect(() => {
    attachmentsRef.current = attachments
  }, [attachments])

  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach((attachment) =>
        URL.revokeObjectURL(attachment.previewUrl),
      )
    }
  }, [])

  const isOther = category === 'Other'
  const SelectedCategoryIcon =
    categories.find((option) => option.value === category)?.icon ??
    MoreHorizontal

  const suggestion = useMemo(() => {
    const text = `${title} ${description}`.trim()
    if (text.length < 8) return null
    return suggestComplaint(title, description, category)
  }, [title, description, category])

  const suggestionSignature = `${category}|${title}|${description}`
  const suggestionDismissed = dismissedSignature === suggestionSignature

  const resetFeedback = () => {
    setSubmittedIssue(null)
    setApiError(null)
  }

  const applySuggestion = () => {
    if (!suggestion) return
    setCategory(suggestion.reportCategory)
    setPriority(suggestion.priority)
  }

  const selectCategory = (value: ReportCategory) => {
    // Deliberately keep the description and attachments when the category
    // changes so the student never loses what they have already typed.
    setCategory(value)
    resetFeedback()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmittedIssue(null)
    setApiError(null)

    const nextErrors: FormErrors = {}
    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    const selectedBuilding = building

    if (trimmedTitle.length < 3) {
      nextErrors.title = 'Add a title with at least 3 characters.'
    } else if (trimmedTitle.length > 140) {
      nextErrors.title = 'Keep the title under 140 characters.'
    }

    if (!selectedBuilding) {
      nextErrors.building = 'Select the building where the issue is located.'
    }

    if (trimmedDescription.length < 10) {
      nextErrors.description =
        'Add at least 10 characters so the technician knows what to fix.'
    } else if (trimmedDescription.length > 600) {
      nextErrors.description = 'Keep the description under 600 characters.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0 || !selectedBuilding) return

    const selectedCategory =
      categories.find((option) => option.value === category) ?? categories[0]!
    const evidence = attachments[0]?.file ?? null

    try {
      setSubmitting(true)
      const issue = await api.createIssue(
        {
          title: trimmedTitle,
          description: trimmedDescription,
          category: selectedCategory.apiCategory,
          priority,
          building: selectedBuilding,
          roomNumber: roomNumber.trim() || undefined,
        },
        evidence,
      )

      setSubmittedIssue(issue)
      setTitle('')
      setDescription('')
      setRoomNumber('')
      setPriority('Medium')
      attachments.forEach((attachment) =>
        URL.revokeObjectURL(attachment.previewUrl),
      )
      setAttachments([])
      setErrors({})
    } catch (error) {
      setApiError(
        error instanceof ApiError
          ? error.message
          : 'Unable to submit your report right now. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="New report"
        title="Report an issue"
        description="Give the maintenance team enough detail to fix it on the first visit. Fields marked with an asterisk are required."
        demo={false}
        actions={
          <Badge
            variant="outline"
            className="border-dashed text-[0.65rem] font-medium text-muted-foreground"
          >
            Live submission
          </Badge>
        }
      />

      {submittedIssue ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-sm dark:border-emerald-500/25 dark:bg-emerald-500/10"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-medium text-emerald-800 dark:text-emerald-300">
              Report submitted
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-emerald-700/80 dark:text-emerald-300/80">
              Your ticket{' '}
              <span className="font-mono font-medium">{submittedIssue.id}</span>{' '}
              is now in the maintenance queue.{' '}
              <Link
                to={`/track?code=${submittedIssue.id}`}
                className="font-medium underline underline-offset-2"
              >
                Track this ticket
              </Link>
              .
            </p>
          </div>
        </div>
      ) : null}

      {apiError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p className="text-xs leading-relaxed">{apiError}</p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="size-4 text-primary" />
              Issue details
            </CardTitle>
            <CardDescription>
              Clear descriptions and an accurate location are the fastest route
              to a fix.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit} noValidate>
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium">
                  Category <span className="text-destructive">*</span>
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {categories.map((option) => {
                    const Icon = option.icon
                    const selected = category === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => selectCategory(option.value)}
                        aria-pressed={selected}
                        className={cn(
                          'flex flex-col items-start gap-2 rounded-lg border px-2.5 py-2.5 text-left text-xs font-medium transition-all',
                          selected
                            ? 'border-primary bg-primary/5 text-foreground ring-2 ring-primary/20'
                            : 'border-border text-muted-foreground hover:border-primary/40 hover:bg-muted/40 hover:text-foreground',
                        )}
                      >
                        <Icon
                          className={cn(
                            'size-4 shrink-0',
                            selected ? 'text-primary' : 'text-muted-foreground',
                          )}
                        />
                        <span className="leading-snug">{option.label}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <div className="space-y-2">
                <label htmlFor="title" className="text-sm font-medium">
                  Issue title <span className="text-destructive">*</span>
                </label>
                <Input
                  id="title"
                  name="title"
                  placeholder="Flickering light in Lecture Hall B"
                  className="h-9"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      title: undefined,
                    }))
                    resetFeedback()
                  }}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'title-error' : undefined}
                  required
                />
                {errors.title ? (
                  <p
                    id="title-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {errors.title}
                  </p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  One short sentence — what is broken and where.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-[#34445F] bg-[#202F4B] p-3.5">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <MapPin className="size-4 text-[#F8FAFC]" />
                  Location
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="building" className="text-sm font-medium">
                      Building <span className="text-destructive">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <select
                        id="building"
                        name="building"
                        value={building}
                        onChange={(event) => {
                          setBuilding(event.target.value as Building)
                          setErrors((current) => ({
                            ...current,
                            building: undefined,
                          }))
                          resetFeedback()
                        }}
                        className={cn(selectClassName, 'pl-8')}
                        aria-invalid={Boolean(errors.building)}
                        aria-describedby={
                          errors.building ? 'building-error' : undefined
                        }
                        required
                      >
                        <option value="" disabled>
                          Select a building
                        </option>
                        {buildings.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.building ? (
                      <p
                        id="building-error"
                        role="alert"
                        className="text-xs text-destructive"
                      >
                        {errors.building}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="room" className="text-sm font-medium">
                      Floor / room
                    </label>
                    <Input
                      id="room"
                      name="room"
                      placeholder="2nd floor, Room 204"
                      className="h-9"
                      value={roomNumber}
                      maxLength={120}
                      onChange={(event) => {
                        setRoomNumber(event.target.value)
                        resetFeedback()
                      }}
                    />
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Be specific: “Main Building, 2nd floor, Room 204” is more
                  useful than “Main Building”.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="description" className="text-sm font-medium">
                    {isOther ? 'Describe your problem' : 'Describe the problem'}{' '}
                    <span className="text-destructive">*</span>
                  </label>
                  <span className="text-[0.7rem] text-muted-foreground tabular-nums">
                    {description.length}/600
                  </span>
                </div>
                <textarea
                  id="description"
                  name="description"
                  rows={5}
                  maxLength={600}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      description: undefined,
                    }))
                    resetFeedback()
                  }}
                  placeholder={
                    isOther
                      ? 'Describe your problem here...'
                      : 'Describe what is wrong, when it started, and anything the technician should know before arriving.'
                  }
                  className="w-full rounded-lg border border-[#3A4A67] bg-[#151F35] px-3 py-2 text-sm text-[#FFFFFF] caret-[#FFFFFF] shadow-xs outline-none transition-[color,box-shadow] placeholder:text-[#A7B4CA] focus-visible:border-[#4338CA] focus-visible:ring-3 focus-visible:ring-[#4338CA]/20 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={
                    errors.description ? 'description-error' : undefined
                  }
                  required
                />
                {errors.description ? (
                  <p
                    id="description-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {errors.description}
                  </p>
                ) : null}
              </div>

              <LiveMediaCapture
                attachments={attachments}
                maxFiles={1}
                onChange={(next) => {
                  setAttachments(next)
                  resetFeedback()
                }}
              />

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium">
                  Priority <span className="text-destructive">*</span>
                </legend>

                {suggestion && !suggestionDismissed ? (
                  <div
                    className={cn(
                      'rounded-xl border p-3 text-sm',
                      suggestion.safetyFlag
                        ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/20'
                        : 'border-primary/20 bg-primary/5',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <WandSparkles
                          className={cn(
                            'mt-0.5 size-4 shrink-0',
                            suggestion.safetyFlag ? 'text-rose-600' : 'text-primary',
                          )}
                        />
                        <div>
                          <p className="text-xs font-semibold">
                            Smart suggestion (review before submitting)
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Suggested category:{' '}
                            <span className="font-medium text-foreground">
                              {suggestion.reportCategory}
                            </span>
                            {' · '}
                            Suggested priority:{' '}
                            <span className="font-medium text-foreground">
                              {suggestion.priority}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <Button type="button" size="sm" variant="outline" onClick={applySuggestion}>
                          <Sparkles /> Apply
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setDismissedSignature(suggestionSignature)}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted-foreground">
                      {suggestion.reasons.map((reason) => (
                        <li key={reason}>• {reason}</li>
                      ))}
                    </ul>
                    {suggestion.safetyFlag ? (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                        <ShieldAlert className="size-3.5" />
                        High-risk safety concern — flagged for prompt admin attention.
                      </p>
                    ) : null}
                    <p className="mt-2 text-[0.7rem] text-muted-foreground">
                      Rule-based assistance only. It never overrides your choice,
                      and the backend remains authoritative for status and
                      permissions.
                    </p>
                  </div>
                ) : null}

                <div className="grid gap-2 sm:grid-cols-2">
                  {priorities.map((option) => {
                    const selected = priority === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setPriority(option.value)
                          resetFeedback()
                        }}
                        aria-pressed={selected}
                        className={cn(
                          'flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all',
                          selected
                            ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                            : 'border-border hover:border-primary/40 hover:bg-muted/40',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-1 size-2 shrink-0 rounded-full',
                            option.dot,
                          )}
                        />
                        <span>
                          <span className="block text-xs font-semibold">
                            {option.label}
                          </span>
                          <span className="mt-0.5 block text-[0.7rem] leading-snug text-muted-foreground">
                            {option.description}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Your report is sent securely to the campus maintenance team.
                </p>
                <Button type="submit" className="cf-btn-primary h-9" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="animate-spin" />
                  ) : submittedIssue ? (
                    <CheckCircle2 />
                  ) : (
                    <Send />
                  )}
                  {submitting
                    ? 'Submitting…'
                    : submittedIssue
                      ? 'Submitted'
                      : 'Submit report'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Report summary</CardTitle>
              <CardDescription>Updates as you fill in the form.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <SelectedCategoryIcon className="size-3.5" />
                  Category
                </span>
                <span className="min-w-0 truncate text-right font-medium">
                  {category}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="size-3.5" />
                  Building
                </span>
                <span
                  className={cn(
                    'min-w-0 truncate text-right font-medium',
                    !building && 'text-muted-foreground',
                  )}
                >
                  {building || 'Not selected'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-3.5" />
                  Evidence
                </span>
                <span className="font-medium tabular-nums">
                  {attachments.length === 1
                    ? attachments[0]?.kind === 'video'
                      ? 'Video attached'
                      : 'Photo attached'
                    : 'Not attached'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <ShieldAlert className="size-3.5" />
                  Priority
                </span>
                <span className="font-medium">{priority}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldAlert className="size-4 text-primary" />
                Before you submit
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <p>
                For gas leaks, live wires, or flooding, contact campus security
                first — then file the report.
              </p>
              <p>
                Smart suggestions can help you choose a category and priority,
                but you should always review them before submitting.
              </p>
              <p>
                One report per issue keeps tracking clear. Capture a live photo
                or short video when it helps the maintenance team locate the
                problem faster.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">What happens next</CardTitle>
              <CardDescription>
                Every report follows the same path.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                'Admin reviews and sets the priority',
                'The right team is assigned',
                'You track progress to resolved',
              ].map((step, index) => (
                <div key={step} className="flex items-center gap-2.5 text-sm">
                  <Badge
                    variant="outline"
                    className="size-5 shrink-0 justify-center p-0 text-[0.65rem] tabular-nums"
                  >
                    {index + 1}
                  </Badge>
                  <span className="text-muted-foreground">{step}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Response targets</CardTitle>
              <CardDescription>Typical service-level guidance.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {responseTargets.map((target) => (
                <div
                  key={target.label}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      className={cn('size-1.5 rounded-full', target.dot)}
                      aria-hidden="true"
                    />
                    {target.label}
                  </span>
                  <span className="font-medium">{target.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
