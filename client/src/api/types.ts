// The shapes the API sends and accepts. Dates are "yyyy-MM-dd", times are UTC ISO strings.

export interface UserAccount {
  id: string
  fullName: string
  email: string
  /** Changes with every new photo. Null without one. */
  photoId?: string | null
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
  /** The CV of this job only. */
  cv: CvSummary | null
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
  hasOwnCv: boolean
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  jobUrl: string | null
  createdAtUtc: string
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
  /** The CV itself. Null when only the name was saved. */
  document: CvSummary | null
}

/** What a CV is, without its content. */
export interface CvSummary {
  id: string
  /** Null for a CV made in the app. */
  fileName: string | null
  fileSize: number | null
  startedFrom: string | null
  isLocked: boolean
  updatedAtUtc: string
}

export type CvField = 'Email' | 'Phone' | 'City' | 'Links' | 'Photo' | 'HomeAddress' | 'FathersName' | 'MothersName' | 'ParentPhone' | 'DateOfBirth' | 'Gender' | 'MaritalStatus' | 'Nationality' | 'OtherDetails'
export type CvSectionKind = 'Summary' | 'Experience' | 'Education' | 'Skills' | 'Projects' | 'Certifications' | 'References'

export type CvPersonal = Record<'fullName' | 'title' | 'email' | 'phone' | 'city' | 'links' | 'summary' | 'homeAddress' | 'fathersName' | 'mothersName' | 'parentPhone' | 'dateOfBirth' | 'gender' | 'maritalStatus' | 'nationality' | 'otherDetails', string | null>

/** One job, degree, group of skills, project, certificate or reference. */
export interface CvEntry extends Record<'title' | 'subtitle' | 'place' | 'jobType' | 'from' | 'to' | 'url' | 'email' | 'phone' | 'text', string | null> {
  /** The same in every copy. */
  id: string
  isIncluded: boolean
}

export interface CvSection {
  kind: CvSectionKind
  isIncluded: boolean
  entries: CvEntry[]
}

/** Everything a CV can say. The profile and each CV have their own. */
export interface CvContent {
  personal: CvPersonal
  shown: CvField[]
  sections: CvSection[]
}

export interface CvProfile {
  content: CvContent
  updatedAtUtc: string | null
}

export interface CvDocument {
  id: string
  /** Null for an uploaded file. */
  content: CvContent | null
  hasPhoto: boolean
  startedFrom: string | null
  isLocked: boolean
  cvVersionId: string | null
  applicationId: string | null
  /** The version, or the company. */
  name: string
  role: string | null
  updatedAtUtc: string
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
  nextInterviewMode: InterviewMode | null
  jobType: JobType | null
  roleArea: RoleArea
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  jobUrl: string | null
  /** The first line of the notes. */
  note: string | null
  statusSince: string
  offer: { monthlySalary: number; currency: string; decideBy: string | null; answer: OfferAnswer } | null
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

export type OfferAnswer = 'Pending' | 'Accepted' | 'Declined'

export interface Offer extends OfferFields {
  applicationId: string
  company: string
  role: string
  yearlyTotal: number
  answer: OfferAnswer
  answeredOn: string | null
  /** The status of its application now. */
  status: ApplicationStatus
  jobType: JobType | null
  workModel: WorkModel | null
  postedSalaryMin: number | null
  postedSalaryMax: number | null
  postedCurrency: string
  appliedOn: string | null
  /** Status changes, oldest first. */
  steps: { status: ApplicationStatus; on: string }[]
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

/** What happened in one week. A week starts on Sunday. */
export interface Week {
  startsOn: string
  added: number
  applied: number
  answered: number
  interviewed: number
}

export interface StatusCount {
  status: ApplicationStatus
  count: number
}

export interface Dashboard {
  total: number
  active: number
  metrics: Metrics
  statuses: StatusCount[]
  /** Oldest first, at least eight. */
  weeks: Week[]
  toDo: { overdue: ToDoItem[]; today: ToDoItem[]; nextDays: ToDoItem[] }
}

export interface Insights {
  total: number
  statuses: StatusCount[]
  rejectedAfterInterview: number
  /** Sent more than 14 days ago without an answer, the oldest first. */
  waiting: string[]
  usualDaysToAnswer: number | null
  weeks: Week[]
  overall: Metrics
  sources: { source: JobSource; metrics: Metrics }[]
}

export interface Notification {
  key: string
  kind: 'InterviewDay' | 'InterviewHour' | 'Deadline' | 'Offer' | 'FollowUp' | 'NoAnswer' | 'Moved'
  atUtc: string
  isRead: boolean
  applicationId: string
  company: string
  role: string
  appliedOn: string | null
  dueOn: string | null
  /** Only for a follow-up. */
  title: string | null
  /** Only for an interview, like the next three. */
  startsAtUtc: string | null
  round: InterviewRound | null
  mode: InterviewMode | null
  location: string | null
  /** Only for a move. */
  status: ApplicationStatus | null
}

export interface ReminderSettings {
  interviews: boolean
  deadlines: boolean
  deadlineDays: number
  offers: boolean
  offerDays: number
  followUps: boolean
  noAnswer: boolean
}

export type CalendarKind = 'Interview' | 'Deadline' | 'Offer' | 'FollowUp'

export interface CalendarEntry {
  kind: CalendarKind
  itemId: string
  applicationId: string
  company: string
  role: string
  on: string
  isDone: boolean
  /** Only for an interview. */
  startsAtUtc: string | null
  /** Only for a follow-up. */
  title: string | null
}
