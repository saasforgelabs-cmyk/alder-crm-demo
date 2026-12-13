import type { SupabaseClient } from '@supabase/supabase-js'
import type { ActivityType, Stage } from './types'

/*
 * Sample workspace for first sign-in and "Reset sample data".
 * Kept free of runtime imports so it can run against any Supabase client.
 * Fictional companies and people; phone numbers use the reserved 555-01xx range. No email is ever sent.
 */

const COMPANIES = [
  { key: 'northstar', name: 'Northstar Freight', domain: 'northstarfreight.com', industry: 'Freight & logistics', size: '201–500', daysAgo: 64 },
  { key: 'bramble', name: 'Bramble Health', domain: 'bramblehealth.com', industry: 'Healthcare', size: '51–200', daysAgo: 58 },
  { key: 'kintaro', name: 'Kintaro Robotics', domain: 'kintaro.io', industry: 'Industrial robotics', size: '201–500', daysAgo: 47 },
  { key: 'halcyon', name: 'Halcyon Bio', domain: 'halcyonbio.io', industry: 'Biotech', size: '51–200', daysAgo: 41 },
  { key: 'clearwater', name: 'Clearwater Fleet', domain: 'clearwaterfleet.com', industry: 'Fleet management', size: '501–1,000', daysAgo: 33 },
  { key: 'sable', name: 'Sable Logistics', domain: 'sablelogistics.com', industry: 'Warehousing', size: '1,001–5,000', daysAgo: 21 },
] as const

type CompanyKey = (typeof COMPANIES)[number]['key']

const CONTACTS: { name: string; company: CompanyKey; role: string; email: string; phone: string; daysAgo: number }[] = [
  { name: 'Claire Bennett', company: 'northstar', role: 'VP Operations', email: 'claire.bennett@northstarfreight.com', phone: '+1 (312) 555-0141', daysAgo: 63 },
  { name: 'Tomas Herrera', company: 'northstar', role: 'Head of Dispatch', email: 'tomas.herrera@northstarfreight.com', phone: '+1 (312) 555-0187', daysAgo: 40 },
  { name: 'Nadia Mansouri', company: 'bramble', role: 'Director of Clinical Ops', email: 'nadia.mansouri@bramblehealth.com', phone: '+1 (617) 555-0123', daysAgo: 57 },
  { name: 'Henrik Lind', company: 'kintaro', role: 'CTO', email: 'henrik@kintaro.io', phone: '+1 (408) 555-0164', daysAgo: 46 },
  { name: 'David Osei', company: 'halcyon', role: 'Lab Operations Manager', email: 'd.osei@halcyonbio.io', phone: '+1 (858) 555-0119', daysAgo: 40 },
  { name: 'Rachel Kowalski', company: 'clearwater', role: 'Fleet Director', email: 'rachel.kowalski@clearwaterfleet.com', phone: '+1 (216) 555-0158', daysAgo: 32 },
  { name: 'Owen Fitzgerald', company: 'sable', role: 'COO', email: 'owen.fitzgerald@sablelogistics.com', phone: '+1 (901) 555-0172', daysAgo: 20 },
  { name: 'Lena Brandt', company: 'sable', role: 'Procurement Lead', email: 'lena.brandt@sablelogistics.com', phone: '+1 (901) 555-0136', daysAgo: 18 },
]

const DEALS: {
  key: string
  title: string
  company: CompanyKey
  value: number
  stage: Stage
  probability: number
  closeIn: number
  createdAgo: number
  updatedAgo: number
  notes: string
}[] = [
  { key: 'dispatch', title: 'Dispatch platform rollout', company: 'northstar', value: 84000, stage: 'negotiation', probability: 70, closeIn: 9, createdAgo: 52, updatedAgo: 1,
    notes: 'Three regional depots in scope. Legal is reviewing the DPA; Claire wants a 60-day onboarding plan before signature.' },
  { key: 'telematics', title: 'Fleet telematics integration', company: 'clearwater', value: 120000, stage: 'negotiation', probability: 75, closeIn: 5, createdAgo: 30, updatedAgo: 2,
    notes: 'Integration with their Samsara feed. Procurement asked for annual billing with a 5% prepay discount.' },
  { key: 'scheduling', title: 'Clinic scheduling pilot', company: 'bramble', value: 24000, stage: 'proposal', probability: 50, closeIn: 16, createdAgo: 26, updatedAgo: 4,
    notes: 'Pilot across two clinics. Proposal sent; Nadia is presenting it to the ops committee on Thursday.' },
  { key: 'fieldservice', title: 'Field service seats, 40 users', company: 'kintaro', value: 52800, stage: 'qualified', probability: 30, closeIn: 34, createdAgo: 19, updatedAgo: 6,
    notes: 'Henrik confirmed budget for Q1. Needs SSO and an on-prem data residency answer.' },
  { key: 'crossdock', title: 'Cross-dock analytics', company: 'sable', value: 46000, stage: 'qualified', probability: 25, closeIn: 27, createdAgo: 14, updatedAgo: 3,
    notes: 'Owen wants dwell-time reporting across the Memphis hub first.' },
  { key: 'warehouse', title: 'Warehouse onboarding, phase 1', company: 'sable', value: 64000, stage: 'lead', probability: 10, closeIn: 52, createdAgo: 8, updatedAgo: 8,
    notes: 'Inbound from Lena after the logistics summit. Discovery call to book.' },
  { key: 'carrier', title: 'Carrier portal add-on', company: 'northstar', value: 18000, stage: 'lead', probability: 15, closeIn: 41, createdAgo: 5, updatedAgo: 5,
    notes: 'Tomas raised it during the dispatch review. Scope after the main rollout closes.' },
  { key: 'inventory', title: 'Lab inventory annual plan', company: 'halcyon', value: 38500, stage: 'won', probability: 100, closeIn: -6, createdAgo: 38, updatedAgo: 6,
    notes: 'Signed annual plan, 25 seats. Kickoff with David scheduled.' },
  { key: 'intake', title: 'Patient intake renewal', company: 'bramble', value: 29000, stage: 'lost', probability: 0, closeIn: -12, createdAgo: 55, updatedAgo: 12,
    notes: 'Lost on price to an incumbent bundle. Revisit at their next renewal window.' },
]

const ACTIVITIES: { deal: string; type: ActivityType; content: string; daysAgo: number; hour: number }[] = [
  { deal: 'telematics', type: 'call', content: 'Pricing call with Rachel. Agreed on annual billing; waiting on their procurement redline.', daysAgo: 0, hour: 10 },
  { deal: 'dispatch', type: 'email', content: 'Sent the 60-day onboarding plan and the revised DPA to Claire.', daysAgo: 1, hour: 15 },
  { deal: 'dispatch', type: 'stage_change', content: 'Stage changed from Proposal to Negotiation', daysAgo: 1, hour: 11 },
  { deal: 'telematics', type: 'stage_change', content: 'Stage changed from Proposal to Negotiation', daysAgo: 2, hour: 16 },
  { deal: 'crossdock', type: 'meeting', content: 'Discovery session with Owen and the Memphis hub leads. Dwell time is the pain point.', daysAgo: 3, hour: 13 },
  { deal: 'scheduling', type: 'email', content: 'Proposal sent to Nadia with pilot pricing for two clinics.', daysAgo: 4, hour: 9 },
  { deal: 'scheduling', type: 'stage_change', content: 'Stage changed from Qualified to Proposal', daysAgo: 4, hour: 9 },
  { deal: 'warehouse', type: 'note', content: 'Lena reached out after the logistics summit. Wants to see slotting reports.', daysAgo: 8, hour: 14 },
  { deal: 'fieldservice', type: 'call', content: 'Qualification call with Henrik. Budget confirmed for Q1, SSO is a hard requirement.', daysAgo: 6, hour: 11 },
  { deal: 'inventory', type: 'stage_change', content: 'Stage changed from Negotiation to Won', daysAgo: 6, hour: 17 },
  { deal: 'inventory', type: 'meeting', content: 'Contract walkthrough with David and Halcyon finance. Signed same day.', daysAgo: 6, hour: 15 },
  { deal: 'intake', type: 'stage_change', content: 'Stage changed from Negotiation to Lost', daysAgo: 12, hour: 10 },
  { deal: 'intake', type: 'note', content: 'Bramble chose the incumbent bundle. Price gap was about 18%.', daysAgo: 12, hour: 10 },
  { deal: 'carrier', type: 'note', content: 'Tomas asked for carrier self-service onboarding. Logged as an add-on.', daysAgo: 5, hour: 12 },
]

function at(daysOffset: number, hour = 10, minute = 0): Date {
  const d = new Date()
  d.setDate(d.getDate() + daysOffset)
  d.setHours(hour, minute, 0, 0)
  // Never stamp something in the future.
  return d.getTime() > Date.now() ? new Date(Date.now() - 5 * 60_000) : d
}

function day(daysOffset: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysOffset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function fail(step: string, error: { message?: string; code?: string } | null): never {
  const e = new Error(`Seeding ${step} failed: ${error?.message ?? 'unknown error'}`) as Error & { code?: string }
  e.code = error?.code
  throw e
}

export async function workspaceIsEmpty(client: SupabaseClient): Promise<boolean> {
  const [companies, deals] = await Promise.all([
    client.from('companies').select('id', { count: 'exact', head: true }),
    client.from('deals').select('id', { count: 'exact', head: true }),
  ])
  if (companies.error) fail('check', companies.error)
  if (deals.error) fail('check', deals.error)
  return (companies.count ?? 0) === 0 && (deals.count ?? 0) === 0
}

export async function clearWorkspace(client: SupabaseClient, userId: string): Promise<void> {
  for (const table of ['activities', 'deals', 'contacts', 'companies']) {
    const { error } = await client.from(table).delete().eq('user_id', userId)
    if (error) fail(`clear ${table}`, error)
  }
}

export async function seedWorkspace(client: SupabaseClient, userId: string): Promise<void> {
  const { data: companies, error: cErr } = await client
    .from('companies')
    .insert(
      COMPANIES.map((c) => ({
        user_id: userId,
        name: c.name,
        domain: c.domain,
        industry: c.industry,
        size: c.size,
        created_at: at(-c.daysAgo, 9).toISOString(),
      })),
    )
    .select('id, name')
  if (cErr || !companies) fail('companies', cErr)

  const companyId = (key: CompanyKey) => {
    const name = COMPANIES.find((c) => c.key === key)!.name
    return companies.find((row) => row.name === name)!.id as string
  }

  const { error: ctErr } = await client.from('contacts').insert(
    CONTACTS.map((c) => ({
      user_id: userId,
      company_id: companyId(c.company),
      name: c.name,
      email: c.email,
      role: c.role,
      phone: c.phone,
      created_at: at(-c.daysAgo, 11).toISOString(),
    })),
  )
  if (ctErr) fail('contacts', ctErr)

  const { data: deals, error: dErr } = await client
    .from('deals')
    .insert(
      DEALS.map((d) => ({
        user_id: userId,
        company_id: companyId(d.company),
        title: d.title,
        value: d.value,
        stage: d.stage,
        probability: d.probability,
        expected_close: day(d.closeIn),
        notes: d.notes,
        created_at: at(-d.createdAgo, 10).toISOString(),
        updated_at: at(-d.updatedAgo, 16).toISOString(),
      })),
    )
    .select('id, title')
  if (dErr || !deals) fail('deals', dErr)

  const dealId = (key: string) => {
    const title = DEALS.find((d) => d.key === key)!.title
    return deals.find((row) => row.title === title)!.id as string
  }

  const { error: aErr } = await client.from('activities').insert(
    ACTIVITIES.map((a, i) => ({
      user_id: userId,
      deal_id: dealId(a.deal),
      type: a.type,
      content: a.content,
      created_at: at(-a.daysAgo, a.hour, (i * 7) % 50).toISOString(),
    })),
  )
  if (aErr) fail('activities', aErr)
}
