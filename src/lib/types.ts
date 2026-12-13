export type Stage = 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type ActivityType = 'note' | 'call' | 'email' | 'meeting' | 'stage_change'

export const STAGES: Stage[] = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
export const BOARD_STAGES: Stage[] = ['lead', 'qualified', 'proposal', 'negotiation', 'won']

export const STAGE_LABEL: Record<Stage, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

/** Default win probability applied when a deal moves into a stage. */
export const STAGE_PROBABILITY: Record<Stage, number> = {
  lead: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 70,
  won: 100,
  lost: 0,
}

export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  note: 'Note',
  call: 'Call',
  email: 'Email',
  meeting: 'Meeting',
  stage_change: 'Stage change',
}

export const LOGGABLE_ACTIVITIES: Exclude<ActivityType, 'stage_change'>[] = ['note', 'call', 'email', 'meeting']

export const COMPANY_SIZES = ['1–10', '11–50', '51–200', '201–500', '501–1,000', '1,001–5,000', '5,000+']

export interface Company {
  id: string
  user_id: string
  name: string
  domain: string | null
  industry: string | null
  size: string | null
  created_at: string
}

export interface Contact {
  id: string
  user_id: string
  company_id: string | null
  name: string
  email: string | null
  role: string | null
  phone: string | null
  created_at: string
}

export interface Deal {
  id: string
  user_id: string
  company_id: string | null
  title: string
  value: number
  stage: Stage
  probability: number
  expected_close: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Activity {
  id: string
  user_id: string
  deal_id: string
  type: ActivityType
  content: string
  created_at: string
}

export type CompanyInput = Pick<Company, 'name' | 'domain' | 'industry' | 'size'>
export type ContactInput = Pick<Contact, 'name' | 'email' | 'role' | 'phone' | 'company_id'>
export type DealInput = Pick<Deal, 'title' | 'company_id' | 'value' | 'stage' | 'probability' | 'expected_close' | 'notes'>

export const isOpenStage = (stage: Stage) => stage !== 'won' && stage !== 'lost'
