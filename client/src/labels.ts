import type { ApplicationStatus, InterviewMode, InterviewRound, JobSource, JobType, RoleArea, WorkModel } from './api/types'

// What each API value is called on screen. The order here is the order in menus and lists.

/** Board order. Every status name is already a readable word. */
export const STATUSES: ApplicationStatus[] = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn']

export const SOURCE_LABELS: Record<JobSource, string> = {
  LinkedIn: 'LinkedIn',
  Bdjobs: 'Bdjobs',
  Referral: 'Referral',
  CompanyWebsite: 'Company website',
  Facebook: 'Facebook',
  Email: 'Email',
  Other: 'Other',
}

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  FullTime: 'Full-time',
  PartTime: 'Part-time',
  Internship: 'Internship',
  Contract: 'Contract',
}

export const WORK_MODEL_LABELS: Record<WorkModel, string> = { Remote: 'Remote', Hybrid: 'Hybrid', Onsite: 'Onsite' }

/** What kind of work a job is. */
export const ROLE_AREA_LABELS: Record<RoleArea, string> = {
  Software: 'Software',
  AiData: 'AI and data',
  ItSecurity: 'IT and security',
  BusinessSales: 'Business and sales',
  Marketing: 'Marketing',
  Design: 'Design',
  HumanResources: 'HR',
  Finance: 'Finance',
  Operations: 'Operations',
  Other: 'Other',
}

export const ROUND_LABELS: Record<InterviewRound, string> = {
  HrScreen: 'HR screen',
  Technical: 'Technical',
  SystemDesign: 'System design',
  HiringManager: 'Hiring manager',
  Final: 'Final',
  Other: 'Other',
}

/** "Technical interview", "HR screen" */
export const roundTitle = (round: InterviewRound) => (round === 'HrScreen' ? 'HR screen' : round === 'Other' ? 'Interview' : `${ROUND_LABELS[round]} interview`)

export const MODE_LABELS: Record<InterviewMode, string> = { Online: 'Online', Phone: 'Phone', Onsite: 'Onsite' }

/** The yes/no benefits of an offer. */
export const BENEFITS = [
  ['hasHealthInsurance', 'Health insurance'],
  ['hasProvidentFund', 'Provident fund'],
  ['hasPaidLeave', 'Paid leave'],
  ['hasTransport', 'Transport'],
  ['hasLunch', 'Lunch'],
  ['hasTrainingBudget', 'Training budget'],
  ['hasFlexibleHours', 'Flexible hours'],
] as const

export const CURRENCIES = ['BDT', 'USD', 'EUR', 'GBP']

/** One choice in a select: its value and its text. */
export type Option = readonly [value: string, label: string]

export const optionsOf = (labels: Record<string, string>): Option[] => Object.entries(labels)
export const sameOptions = (values: string[]): Option[] => values.map((v) => [v, v])

/** The statuses an application may move to. The server checks the same rules again. */
export const moveTargets = (status: ApplicationStatus, appliedOn: string | null) =>
  STATUSES.filter((to) => to !== status && to !== 'Saved' && !(to === 'Rejected' && appliedOn === null))

/** A new application can start anywhere except as Withdrawn. The server has the same rule. */
export const canStartAs = (status: ApplicationStatus) => status !== 'Withdrawn'

/** True for the reminder the app makes itself, which only says "Follow up with ...". */
export const isUsualFollowUp = (title: string, company: string) => title === `Follow up with ${company}`
