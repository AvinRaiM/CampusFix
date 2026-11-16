import type { IssueCategory, Priority } from '@/lib/api-types'
import type { ReportCategory } from '@/lib/demo-issues'

export type ComplaintSuggestion = {
  /** Suggested student-facing report category (maps to a backend category). */
  reportCategory: ReportCategory
  /** Backend category submitted with the report. */
  backendCategory: IssueCategory
  priority: Priority
  reasons: string[]
  safetyFlag: boolean
}

const URGENT_KEYWORDS = [
  'spark',
  'sparking',
  'smoke',
  'burning',
  'fire',
  'shock',
  'electrocute',
  'electrocuted',
  'exposed wire',
  'exposed wiring',
  'live wire',
  'short circuit',
  'flood',
  'flooding',
  'gas leak',
  'collapse',
  'injury',
  'injured',
  'unsafe',
  'danger',
  'dangerous',
  'emergency',
]

const HIGH_KEYWORDS = [
  'not working',
  'broken',
  'leak',
  'leaking',
  'water',
  'outage',
  'down',
  'blocked',
  'overflow',
  'no power',
  'power cut',
  'damaged',
  'urgent',
  'cannot use',
  "can't use",
]

function includesAny(text: string, needles: string[]): string[] {
  return needles.filter((needle) => text.includes(needle))
}

/**
 * Rule-based, reviewable suggestions derived from the complaint text and the
 * currently selected report category. This never contacts external services and
 * never includes student personal information beyond the complaint content the
 * student is already submitting.
 */
export function suggestComplaint(
  title: string,
  description: string,
  selectedReportCategory: ReportCategory | null,
): ComplaintSuggestion {
  const text = `${title} ${description}`.toLowerCase()
  const urgentHits = includesAny(text, URGENT_KEYWORDS)
  const highHits = includesAny(text, HIGH_KEYWORDS)

  let reportCategory: ReportCategory = selectedReportCategory ?? 'Other'
  let backendCategory: IssueCategory = 'Other'
  const reasons: string[] = []

  if (selectedReportCategory === 'Fan is not working') {
    backendCategory = 'Electrical'
    reasons.push('Fan issues are handled as electrical maintenance.')
  } else if (selectedReportCategory === 'Bulb is not working') {
    backendCategory = 'Electrical'
    reasons.push('Lighting issues are handled as electrical maintenance.')
  } else if (selectedReportCategory === 'Projector is not working') {
    backendCategory = 'IT / Network'
    reasons.push('Projector issues are handled by IT / Network support.')
  } else {
    // Infer a helpful category for "Other" from keywords.
    if (/(projector|wifi|wi-fi|network|internet|ethernet|computer|lab pc|printer)/.test(text)) {
      reportCategory = 'Projector is not working'
      backendCategory = 'IT / Network'
      reasons.push('Keywords suggest an IT / network-related issue.')
    } else if (/(fan|bulb|light|lighting|switch|socket|wire|wiring|power|electric)/.test(text)) {
      reportCategory = /(bulb|light|lighting)/.test(text)
        ? 'Bulb is not working'
        : 'Fan is not working'
      backendCategory = 'Electrical'
      reasons.push('Keywords suggest an electrical or lighting issue.')
    } else {
      backendCategory = 'Other'
      reasons.push('No specific equipment category detected; "Other" is suggested.')
    }
  }

  let priority: Priority = 'Medium'
  let safetyFlag = false

  if (urgentHits.length > 0) {
    priority = 'Urgent'
    safetyFlag = true
    reasons.push(
      `Safety-risk wording detected (${urgentHits.slice(0, 2).join(', ')}). Flagged for prompt admin attention.`,
    )
  } else if (backendCategory === 'Electrical' && highHits.length > 0) {
    priority = 'High'
    safetyFlag = /(exposed|spark|shock|wire|burn)/.test(text)
    reasons.push('Electrical issues affecting usability or safety should be prioritized.')
  } else if (backendCategory === 'IT / Network' && /(class|lecture|lab|exam|projector)/.test(text)) {
    priority = 'High'
    reasons.push('Classroom or lab IT issues can disrupt many students.')
  } else if (highHits.length > 0) {
    priority = 'High'
    reasons.push('Impact keywords suggest higher urgency.')
  } else {
    reasons.push('No high-risk indicators detected; medium priority is suggested.')
  }

  if (backendCategory === 'Electrical' && safetyFlag) {
    reasons.push('Electrical safety concerns should be reviewed by administrators immediately.')
  }

  return { reportCategory, backendCategory, priority, reasons, safetyFlag }
}
