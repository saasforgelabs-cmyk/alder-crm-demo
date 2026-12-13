export type Plan = 'starter' | 'pro'

/** Why the upgrade modal opened: changes its context line, never what Pro includes. */
export type UpgradeReason = 'deal-limit' | 'export' | 'billing'

export const STARTER_DEAL_LIMIT = 10
export const PRO_MONTHLY_USD = 29

export const PLAN_LABEL: Record<Plan, string> = { starter: 'Starter', pro: 'Pro' }

export function isPlan(value: unknown): value is Plan {
  return value === 'starter' || value === 'pro'
}

/** Plan cards on /billing. Features stay short enough to sit on one line at phone width. */
export const PLAN_TIERS: { plan: Plan; price: number; blurb: string; features: string[] }[] = [
  {
    plan: 'starter',
    price: 0,
    blurb: 'For a first pipeline.',
    features: [`Up to ${STARTER_DEAL_LIMIT} deals`, 'Unlimited companies & contacts', 'Board, table & timeline', 'Row-level data isolation'],
  },
  {
    plan: 'pro',
    price: PRO_MONTHLY_USD,
    blurb: 'For a pipeline that keeps growing.',
    features: ['Unlimited deals', 'CSV export from board & table', 'Everything in Starter', 'Switch back anytime'],
  },
]

/** The three lines the upgrade modal lists. */
export const PRO_BENEFITS = ['Unlimited deals, no cap at 10', 'CSV export from board, table & search', 'Everything in Starter, unchanged']
