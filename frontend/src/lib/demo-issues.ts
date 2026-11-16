export type IssueStatus = 'Open' | 'In progress' | 'Resolved'
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent'
export type IssueCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Furniture'
  | 'Cleanliness'
  | 'IT / Network'
  | 'Other'

/**
 * Categories offered by the student report form. These are intentionally
 * separate from `IssueCategory`, which describes the existing demo tickets.
 * Keeping them separate means the new report form does not rewrite the demo
 * dataset or the dashboard filters that depend on it.
 */
export type ReportCategory =
  | 'Fan is not working'
  | 'Bulb is not working'
  | 'Projector is not working'
  | 'Other'

export type Building = 'Main Building' | 'Mech Block' | 'New Building'

export type DemoIssue = {
  id: string
  title: string
  category: IssueCategory
  location: string
  status: IssueStatus
  priority: Priority
  reportedBy: string
  assignee: string
  updated: string
  due?: string
  description: string
}

export type StatusCounts = {
  total: number
  open: number
  inProgress: number
  resolved: number
}

/**
 * Static demo data. Nothing here is fetched or persisted — it exists purely to
 * make the UI reviewable before the API is connected.
 */
export const demoIssues: DemoIssue[] = [
  {
    id: 'CF-1042',
    title: 'Flickering light in Lecture Hall B',
    category: 'Electrical',
    location: 'Main Building · LH-B',
    status: 'In progress',
    priority: 'Medium',
    reportedBy: 'Alex Johnson',
    assignee: 'Electrical team',
    updated: 'Mar 12, 11:30',
    due: 'Today, 4:00 PM',
    description:
      'The tube light above the projector flickers constantly and sometimes turns off for several seconds.',
  },
  {
    id: 'CF-1041',
    title: 'Water leak near hostel mess',
    category: 'Plumbing',
    location: 'Hostel A · Ground floor',
    status: 'Open',
    priority: 'High',
    reportedBy: 'Priya Shah',
    assignee: 'Plumbing team',
    updated: 'Mar 12, 10:02',
    due: 'Today, 12:00 PM',
    description:
      'Water is pooling near the mess entrance and the floor becomes slippery during meal times.',
  },
  {
    id: 'CF-1038',
    title: 'Broken chair in Study Room 3',
    category: 'Furniture',
    location: 'Library · 2nd floor',
    status: 'Open',
    priority: 'Low',
    reportedBy: 'Alex Johnson',
    assignee: 'Unassigned',
    updated: 'Mar 11, 16:45',
    description:
      'One of the study chairs has a cracked backrest and is unstable when leaning back.',
  },
  {
    id: 'CF-1035',
    title: 'Replace broken window latch',
    category: 'Electrical',
    location: 'Science Block · Room 12',
    status: 'Open',
    priority: 'High',
    reportedBy: 'Daniel Kim',
    assignee: 'Electrical team',
    updated: 'Mar 11, 09:20',
    due: 'Tomorrow',
    description:
      'The window latch snapped and the window will not stay closed, making the lab insecure overnight.',
  },
  {
    id: 'CF-1033',
    title: 'Projector not powering on',
    category: 'IT / Network',
    location: 'CS Block · Lab 4',
    status: 'In progress',
    priority: 'High',
    reportedBy: 'Sara Ali',
    assignee: 'IT support',
    updated: 'Mar 12, 09:05',
    description:
      'The ceiling projector does not respond to the remote or the wall switch. Classes are using the whiteboard.',
  },
  {
    id: 'CF-1029',
    title: 'Leaking tap in washroom',
    category: 'Plumbing',
    location: 'Hostel A · Ground floor',
    status: 'Resolved',
    priority: 'Medium',
    reportedBy: 'Alex Johnson',
    assignee: 'Plumbing team',
    updated: 'Mar 9, 14:10',
    description:
      'The second washbasin tap drips continuously and wastes water overnight.',
  },
  {
    id: 'CF-1024',
    title: 'Overflowing bins in cafeteria',
    category: 'Cleanliness',
    location: 'Cafeteria · Main hall',
    status: 'Resolved',
    priority: 'Low',
    reportedBy: 'Maya Patel',
    assignee: 'Housekeeping',
    updated: 'Mar 8, 12:40',
    description:
      'Bins near the serving counter were full before lunch and waste was collecting around them.',
  },
  {
    id: 'CF-1019',
    title: 'Cracked desk in Room 204',
    category: 'Furniture',
    location: 'Main Building · Room 204',
    status: 'In progress',
    priority: 'Medium',
    reportedBy: 'Daniel Kim',
    assignee: 'Carpentry team',
    updated: 'Mar 10, 15:15',
    description:
      'The desk surface has split along one edge and snags clothing when students sit down.',
  },
  {
    id: 'CF-1017',
    title: 'Wi-Fi down in Lab 4',
    category: 'IT / Network',
    location: 'CS Block · Lab 4',
    status: 'Resolved',
    priority: 'Low',
    reportedBy: 'Sara Ali',
    assignee: 'IT support',
    updated: 'Mar 6, 17:30',
    description:
      'Lab machines could not reach the campus network for most of the morning.',
  },
  {
    id: 'CF-1012',
    title: 'Exposed wiring near stairs',
    category: 'Electrical',
    location: 'Engineering Block · Stairwell',
    status: 'Open',
    priority: 'Urgent',
    reportedBy: 'Priya Shah',
    assignee: 'Electrical team',
    updated: 'Mar 12, 08:15',
    due: 'Immediate',
    description:
      'A wall conduit cover is missing and live wires are reachable from the handrail. Area is cordoned off.',
  },
  {
    id: 'CF-1008',
    title: 'Blocked drain in sports complex',
    category: 'Plumbing',
    location: 'Sports Complex · Changing room',
    status: 'Resolved',
    priority: 'Medium',
    reportedBy: 'Maya Patel',
    assignee: 'Plumbing team',
    updated: 'Mar 5, 11:00',
    description:
      'Water drains very slowly after showers and floods the changing area.',
  },
  {
    id: 'CF-1002',
    title: 'Broken projector screen mount',
    category: 'Other',
    location: 'Main Building · Auditorium',
    status: 'In progress',
    priority: 'Low',
    reportedBy: 'Alex Johnson',
    assignee: 'Facilities team',
    updated: 'Mar 7, 13:25',
    description:
      'The screen housing is loose on the left bracket and wobbles when lowered.',
  },
  {
    id: 'CF-1045',
    title: 'Flickering corridor light',
    category: 'Furniture',
    location: 'Hostel B · Corridor 2',
    status: 'Open',
    priority: 'Medium',
    reportedBy: 'Alex Johnson',
    assignee: 'Electrical team',
    updated: 'Mar 12, 07:45',
    description:
      'The corridor light flickers after 8 PM, making the stair access hard to see.',
  },
  {
    id: 'CF-1050',
    title: 'Spill near water cooler',
    category: 'Cleanliness',
    location: 'Library · Ground floor',
    status: 'Resolved',
    priority: 'Low',
    reportedBy: 'Alex Johnson',
    assignee: 'Housekeeping',
    updated: 'Mar 10, 10:20',
    description:
      'A drink spill near the water cooler made the floor sticky and slippery.',
  },
  {
    id: 'CF-1052',
    title: 'Faulty wall socket in study pod',
    category: 'Electrical',
    location: 'Library · Study pod 6',
    status: 'Resolved',
    priority: 'Medium',
    reportedBy: 'Alex Johnson',
    assignee: 'Electrical team',
    updated: 'Mar 9, 09:10',
    description:
      'The wall socket sparks when a charger is plugged in. The pod has been taken out of use.',
  },
  {
    id: 'CF-1054',
    title: 'Ethernet port not working',
    category: 'IT / Network',
    location: 'CS Block · Lab 2',
    status: 'In progress',
    priority: 'High',
    reportedBy: 'Alex Johnson',
    assignee: 'IT support',
    updated: 'Mar 12, 12:15',
    description:
      'The ethernet port at workstation 14 does not detect a cable, while neighbouring ports work fine.',
  },
]

export const studentName = 'Alex Johnson'

export const studentIssues = demoIssues.filter(
  (issue) => issue.reportedBy === studentName,
)

export const staffTeam = 'Electrical team'

export const staffAssignments = demoIssues.filter(
  (issue) => issue.assignee === staffTeam,
)

export const weeklyActivity = [
  { day: 'Mon', reported: 14, resolved: 9 },
  { day: 'Tue', reported: 18, resolved: 12 },
  { day: 'Wed', reported: 12, resolved: 14 },
  { day: 'Thu', reported: 22, resolved: 16 },
  { day: 'Fri', reported: 17, resolved: 19 },
  { day: 'Sat', reported: 8, resolved: 11 },
  { day: 'Sun', reported: 6, resolved: 7 },
]

export const teamWorkload = [
  { team: 'Electrical', assigned: 4, capacity: 6 },
  { team: 'Plumbing', assigned: 3, capacity: 5 },
  { team: 'IT support', assigned: 2, capacity: 4 },
  { team: 'Housekeeping', assigned: 1, capacity: 4 },
]

export function countByStatus(issues: DemoIssue[]): StatusCounts {
  return issues.reduce<StatusCounts>(
    (counts, issue) => {
      counts.total += 1
      if (issue.status === 'Open') counts.open += 1
      if (issue.status === 'In progress') counts.inProgress += 1
      if (issue.status === 'Resolved') counts.resolved += 1
      return counts
    },
    { total: 0, open: 0, inProgress: 0, resolved: 0 },
  )
}
