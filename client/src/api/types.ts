// The shapes the API sends and accepts. Dates are "yyyy-MM-dd", times are UTC ISO strings.

export interface UserAccount {
  id: string
  fullName: string
  email: string
}

export interface AuthResponse {
  token: string
  expiresAtUtc: string
  user: UserAccount
}

export type ApplicationStatus = 'Saved' | 'Applied' | 'Assessment' | 'Interview' | 'Offer' | 'Rejected' | 'Withdrawn'
export type JobType = 'FullTime' | 'PartTime' | 'Internship' | 'Contract'
export type WorkModel = 'Remote' | 'Hybrid' | 'Onsite'
export type RoleArea = 'Software' | 'AiData' | 'ItSecurity' | 'BusinessSales' | 'Marketing' | 'Design' | 'HumanResources' | 'Finance' | 'Operations' | 'Other'
export type JobSource = 'LinkedIn' | 'Bdjobs' | 'Referral' | 'CompanyWebsite' | 'Facebook' | 'Email' | 'Other'

/** The form fields shared by "add" and "edit". */
export interface ApplicationFields {
  company: string
  role: string
  jobUrl: string | null
  location: string | null
  jobType: JobType | null
  workModel: WorkModel | null
  /** Null means: let the server decide from the role. */
  roleArea: RoleArea | null
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  source: JobSource
  appliedOn: string | null
  deadlineOn: string | null
  cvVersionId: string | null
  notes: string | null
  recruiterName: string | null
  recruiterEmail: string | null
  recruiterPhone: string | null
  recruiterLinkedIn: string | null
}

export interface CreateApplication extends ApplicationFields {
  status: ApplicationStatus
  statusOn: string | null
  /** The day of a "Follow up with ..." reminder, or null for none. */
  followUpOn: string | null
}

export interface ChangeStatus {
  status: ApplicationStatus
  occurredOn?: string | null
  appliedOn?: string | null
  note?: string | null
  followUpOn?: string | null
}

export interface StatusChange {
  id: string
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  occurredOn: string
  note: string | null
}

export interface Application extends ApplicationFields {
  id: string
  status: ApplicationStatus
  cvVersionName: string | null
  createdAtUtc: string
  updatedAtUtc: string
  /** Oldest first. */
  timeline: StatusChange[]
  /** Latest first. */
  interviews: Interview[]
  offer: Offer | null
  /** Open ones first, then by day. */
  followUps: FollowUp[]
}

export interface ApplicationListItem {
  id: string
  company: string
  role: string
  status: ApplicationStatus
  source: JobSource
  jobType: JobType | null
  workModel: WorkModel | null
  roleArea: RoleArea
  location: string | null
  appliedOn: string | null
  deadlineOn: string | null
  cvVersionName: string | null
  updatedAtUtc: string
}

export interface ApplicationList {
  items: ApplicationListItem[]
  total: number
  page: number
  pageSize: number
  /** Counts per kind of work. They ignore the filter on the kind itself. */
  roleAreas: { area: RoleArea; count: number }[]
}

export interface CvVersion {
  id: string
  name: string
  note: string | null
  isArchived: boolean
  useCount: number
}

export interface BoardCard {
  id: string
  company: string
  role: string
  status: ApplicationStatus
  source: JobSource
  workModel: WorkModel | null
  appliedOn: string | null
  deadlineOn: string | null
  nextInterviewAtUtc: string | null
}

export interface BoardColumn {
  status: ApplicationStatus
  count: number
  cards: BoardCard[]
}

export type InterviewRound = 'HrScreen' | 'Technical' | 'SystemDesign' | 'HiringManager' | 'Final' | 'Other'
export type InterviewMode = 'Online' | 'Phone' | 'Onsite'
export type InterviewStatus = 'Scheduled' | 'Completed' | 'Cancelled'

export interface InterviewFields {
  round: InterviewRound
  startsAtUtc: string
  durationMinutes: number
  mode: InterviewMode
  meetingUrl: string | null
  location: string | null
  prepNotes: string | null
  likelyQuestions: string | null
}

export interface Interview extends InterviewFields {
  id: string
  applicationId: string
  company: string
  role: string
  status: InterviewStatus
  resultNotes: string | null
}

export interface StarStoryFields {
  title: string
  situation: string | null
  task: string | null
  action: string | null
  result: string | null
}

export interface StarStory extends StarStoryFields {
  id: string
}

export interface OfferFields {
  monthlySalary: number
  currency: string
  yearlyBonus: number
  startsOn: string | null
  decideBy: string | null
  hasHealthInsurance: boolean
  hasProvidentFund: boolean
  hasPaidLeave: boolean
  hasTransport: boolean
  hasLunch: boolean
  hasTrainingBudget: boolean
  hasFlexibleHours: boolean
  pros: string | null
  cons: string | null
}

export interface Offer extends OfferFields {
  applicationId: string
  company: string
  role: string
  yearlyTotal: number
}

export interface FollowUp {
  id: string
  title: string
  dueOn: string
  doneAtUtc: string | null
}

/** The rates are percentages with one decimal, or null when nothing was submitted. */
export interface Metrics {
  submitted: number
  responded: number
  interviewed: number
  offered: number
  responseRate: number | null
  interviewRate: number | null
  offerRate: number | null
}

export interface ToDoItem {
  kind: 'FollowUp' | 'Interview' | 'Deadline' | 'Decision'
  itemId: string
  applicationId: string
  company: string
  role: string
  dueOn: string
  /** Only for a follow-up. */
  title: string | null
  /** Only for an interview. */
  round: InterviewRound | null
  startsAtUtc: string | null
}

export interface RecentApplication {
  id: string
  company: string
  role: string
  status: ApplicationStatus
  appliedOn: string | null
  deadlineOn: string | null
}

export interface Dashboard {
  total: number
  active: number
  metrics: Metrics
  statuses: { status: ApplicationStatus; count: number }[]
  /** Oldest first; a week starts on Sunday. */
  weeks: { startsOn: string; count: number }[]
  toDo: { overdue: ToDoItem[]; today: ToDoItem[]; nextDays: ToDoItem[] }
  /** The applications that changed last, newest first. */
  recent: RecentApplication[]
}

export interface Insights {
  overall: Metrics
  sources: { source: JobSource; metrics: Metrics }[]
}
