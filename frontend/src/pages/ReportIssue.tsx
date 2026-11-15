import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Armchair,
  Building2,
  CheckCircle2,
  ClipboardList,
  Droplets,
  ImagePlus,
  MapPin,
  MoreHorizontal,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wifi,
  Zap,
} from 'lucide-react'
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
import type { IssueCategory, Priority } from '@/lib/demo-issues'
import { cn } from '@/lib/utils'

type CategoryOption = {
  value: IssueCategory
  label: string
  icon: LucideIcon
}

const categories: CategoryOption[] = [
  { value: 'Electrical', label: 'Electrical', icon: Zap },
  { value: 'Plumbing', label: 'Plumbing', icon: Droplets },
  { value: 'Furniture', label: 'Furniture', icon: Armchair },
  { value: 'Cleanliness', label: 'Cleanliness', icon: Sparkles },
  { value: 'IT / Network', label: 'IT / Network', icon: Wifi },
  { value: 'Other', label: 'Other', icon: MoreHorizontal },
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

const buildings = [
  'Main Building',
  'Library',
  'Hostel A',
  'Hostel B',
  'CS Block',
  'Science Block',
  'Engineering Block',
  'Sports Complex',
]

const selectClassName =
  'h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

const responseTargets = [
  { label: 'Urgent', value: 'Under 2 hours', dot: 'bg-rose-500' },
  { label: 'High', value: 'Same day', dot: 'bg-orange-500' },
  { label: 'Medium', value: 'Within 24 hours', dot: 'bg-sky-500' },
  { label: 'Low', value: 'Within 72 hours', dot: 'bg-slate-400' },
]

export default function ReportIssue() {
  const [category, setCategory] = useState<IssueCategory>('Electrical')
  const [priority, setPriority] = useState<Priority>('Medium')
  const [description, setDescription] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!preview) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setPreview(URL.createObjectURL(file))
    setFileName(file.name)
    setSubmitted(false)
  }

  const removePhoto = () => {
    setPreview(null)
    setFileName(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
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
            UI-only form
          </Badge>
        }
      />

      {submitted ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-sm dark:border-emerald-500/25 dark:bg-emerald-500/10"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-medium text-emerald-800 dark:text-emerald-300">
              Report captured in the demo
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-emerald-700/80 dark:text-emerald-300/80">
              Nothing was sent to a server. In the finished product a ticket
              such as <span className="font-mono">CF-1055</span> would appear in
              your student dashboard.
            </p>
          </div>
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
            <form className="space-y-6" onSubmit={handleSubmit}>
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium">
                  Category <span className="text-destructive">*</span>
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {categories.map((option) => {
                    const Icon = option.icon
                    const selected = category === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setCategory(option.value)}
                        aria-pressed={selected}
                        className={cn(
                          'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-all',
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
                        <span className="truncate">{option.label}</span>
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
                  required
                />
                <p className="text-xs text-muted-foreground">
                  One short sentence — what is broken and where.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border bg-muted/20 p-3.5">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <MapPin className="size-4 text-primary" />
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
                        defaultValue="Main Building"
                        className={cn(selectClassName, 'pl-8')}
                        required
                      >
                        {buildings.map((building) => (
                          <option key={building} value={building}>
                            {building}
                          </option>
                        ))}
                      </select>
                    </div>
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
                    />
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Be specific: “Library, 2nd floor, Study Room 3” is more useful
                  than “library”.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="description" className="text-sm font-medium">
                    Description <span className="text-destructive">*</span>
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
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe what is wrong, when it started, and anything the technician should know before arriving."
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                  required
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Photo (optional)</p>

                {preview ? (
                  <div className="relative overflow-hidden rounded-xl border bg-muted/20">
                    <img
                      src={preview}
                      alt="Selected issue preview"
                      className="h-44 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-3 border-t bg-background/90 px-3 py-2">
                      <p className="min-w-0 truncate text-xs text-muted-foreground">
                        {fileName}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={removePhoto}
                      >
                        <Trash2 />
                        Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="photo"
                    className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed bg-muted/20 px-4 py-7 text-center transition-colors hover:border-primary/50 hover:bg-primary/5"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ImagePlus className="size-5" />
                    </span>
                    <span className="mt-1 text-sm font-medium">
                      Upload a photo
                    </span>
                    <span className="text-xs text-muted-foreground">
                      PNG or JPG, up to 5 MB
                    </span>
                  </label>
                )}

                <input
                  ref={fileInputRef}
                  id="photo"
                  name="photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleFileChange}
                />
                <p className="text-xs text-muted-foreground">
                  The preview stays in your browser. No file is uploaded in this
                  demo.
                </p>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-medium">
                  Priority <span className="text-destructive">*</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {priorities.map((option) => {
                    const selected = priority === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPriority(option.value)}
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
                  Submitting is UI-only in this demo — no data leaves the page.
                </p>
                <Button type="submit" className="h-9">
                  {submitted ? <CheckCircle2 /> : <Send />}
                  {submitted ? 'Report captured' : 'Submit report'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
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
                One report per issue keeps tracking clear. Duplicate reports are
                merged by administrators.
              </p>
              <p>
                Add a photo when it helps: a picture of the exact fixture saves
                a return trip.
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
              <CardDescription>Demo service-level guidance.</CardDescription>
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
