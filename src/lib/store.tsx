import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { clearWorkspace, seedWorkspace, workspaceIsEmpty } from './seed'
import { describeError, supabase } from './supabase'
import {
  STAGE_LABEL,
  STAGE_PROBABILITY,
  type Activity,
  type ActivityType,
  type Company,
  type CompanyInput,
  type Contact,
  type ContactInput,
  type Deal,
  type DealInput,
  type Stage,
} from './types'

type Status = 'loading' | 'ready' | 'error'

interface DataApi {
  status: Status
  error: string | null
  companies: Company[]
  contacts: Contact[]
  deals: Deal[]
  activities: Activity[]
  reload(): Promise<void>
  createDeal(input: DealInput): Promise<Deal>
  updateDeal(id: string, patch: Partial<DealInput>): Promise<void>
  moveDeal(id: string, stage: Stage): Promise<void>
  deleteDeal(id: string): Promise<void>
  addActivity(dealId: string, type: ActivityType, content: string): Promise<void>
  createCompany(input: CompanyInput): Promise<Company>
  updateCompany(id: string, patch: Partial<CompanyInput>): Promise<void>
  deleteCompany(id: string): Promise<void>
  createContact(input: ContactInput): Promise<Contact>
  updateContact(id: string, patch: Partial<ContactInput>): Promise<void>
  deleteContact(id: string): Promise<void>
  resetWorkspace(): Promise<void>
}

const DataContext = createContext<DataApi | null>(null)

/** One seeding attempt per user per page load, so StrictMode's double effects cannot seed twice. */
const seedRuns = new Map<string, Promise<void>>()

function ensureSeeded(userId: string): Promise<void> {
  let run = seedRuns.get(userId)
  if (!run) {
    run = (async () => {
      if (await workspaceIsEmpty(supabase)) await seedWorkspace(supabase, userId)
    })()
    run.catch(() => seedRuns.delete(userId))
    seedRuns.set(userId, run)
  }
  return run
}

class DataError extends Error {}
const fail = (error: unknown): never => {
  throw new DataError(describeError(error))
}

const normaliseDeal = (d: Deal): Deal => ({ ...d, value: Number(d.value) || 0, probability: Number(d.probability) || 0 })

export function DataProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState<string | null>(null)
  const [companies, setCompanies] = useState<Company[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [deals, setDeals] = useState<Deal[]>([])
  const [activities, setActivities] = useState<Activity[]>([])

  // Latest rows for optimistic rollbacks inside async handlers.
  const dealsRef = useRef(deals)
  const companiesRef = useRef(companies)
  const contactsRef = useRef(contacts)
  useLayoutEffect(() => {
    dealsRef.current = deals
    companiesRef.current = companies
    contactsRef.current = contacts
  })

  const fetchAll = useCallback(async () => {
    const [co, ct, dl, ac] = await Promise.all([
      supabase.from('companies').select('*').order('name'),
      supabase.from('contacts').select('*').order('name'),
      supabase.from('deals').select('*').order('updated_at', { ascending: false }),
      supabase.from('activities').select('*').order('created_at', { ascending: false }).limit(500),
    ])
    const firstError = co.error ?? ct.error ?? dl.error ?? ac.error
    if (firstError) fail(firstError)
    setCompanies(co.data as Company[])
    setContacts(ct.data as Contact[])
    setDeals((dl.data as Deal[]).map(normaliseDeal))
    setActivities(ac.data as Activity[])
  }, [])

  const load = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      await ensureSeeded(userId)
      await fetchAll()
      setStatus('ready')
    } catch (e) {
      setError(e instanceof DataError ? e.message : describeError(e))
      setStatus('error')
    }
  }, [userId, fetchAll])

  useEffect(() => {
    void load()
  }, [load])

  const insertActivity = useCallback(
    async (dealId: string, type: ActivityType, content: string) => {
      const { data, error: err } = await supabase
        .from('activities')
        .insert({ user_id: userId, deal_id: dealId, type, content })
        .select()
        .single()
      if (err) fail(err)
      setActivities((list) => [data as Activity, ...list])
    },
    [userId],
  )

  const updateDeal = useCallback(
    async (id: string, patch: Partial<DealInput>) => {
      const prev = dealsRef.current.find((d) => d.id === id)
      if (!prev) return
      const updated_at = new Date().toISOString()
      const next: Deal = { ...prev, ...patch, updated_at }
      setDeals((list) => list.map((d) => (d.id === id ? next : d)))
      const { error: err } = await supabase.from('deals').update({ ...patch, updated_at }).eq('id', id)
      if (err) {
        setDeals((list) => list.map((d) => (d.id === id ? prev : d)))
        fail(err)
      }
      if (patch.stage && patch.stage !== prev.stage) {
        await insertActivity(id, 'stage_change', `Stage changed from ${STAGE_LABEL[prev.stage]} to ${STAGE_LABEL[patch.stage]}`)
      }
    },
    [insertActivity],
  )

  const api = useMemo<DataApi>(
    () => ({
      status,
      error,
      companies,
      contacts,
      deals,
      activities,
      reload: load,

      async createDeal(input) {
        const now = new Date().toISOString()
        const { data, error: err } = await supabase
          .from('deals')
          .insert({ ...input, user_id: userId, created_at: now, updated_at: now })
          .select()
          .single()
        if (err) fail(err)
        const deal = normaliseDeal(data as Deal)
        setDeals((list) => [deal, ...list])
        return deal
      },

      updateDeal,

      moveDeal(id, stage) {
        return updateDeal(id, { stage, probability: STAGE_PROBABILITY[stage] })
      },

      async deleteDeal(id) {
        const prevDeals = dealsRef.current
        setDeals((list) => list.filter((d) => d.id !== id))
        const acts = await supabase.from('activities').delete().eq('deal_id', id)
        const del = acts.error ? acts : await supabase.from('deals').delete().eq('id', id)
        if (del.error) {
          setDeals(prevDeals)
          fail(del.error)
        }
        setActivities((list) => list.filter((a) => a.deal_id !== id))
      },

      addActivity: insertActivity,

      async createCompany(input) {
        const { data, error: err } = await supabase.from('companies').insert({ ...input, user_id: userId }).select().single()
        if (err) fail(err)
        const company = data as Company
        setCompanies((list) => [...list, company].sort((a, b) => a.name.localeCompare(b.name)))
        return company
      },

      async updateCompany(id, patch) {
        const prev = companiesRef.current.find((c) => c.id === id)
        if (!prev) return
        setCompanies((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)))
        const { error: err } = await supabase.from('companies').update(patch).eq('id', id)
        if (err) {
          setCompanies((list) => list.map((c) => (c.id === id ? prev : c)))
          fail(err)
        }
      },

      async deleteCompany(id) {
        // Removes the company with its deals (and their activity) and its contacts.
        const dealIds = dealsRef.current.filter((d) => d.company_id === id).map((d) => d.id)
        if (dealIds.length) {
          const a = await supabase.from('activities').delete().in('deal_id', dealIds)
          if (a.error) fail(a.error)
          const d = await supabase.from('deals').delete().in('id', dealIds)
          if (d.error) fail(d.error)
        }
        const ct = await supabase.from('contacts').delete().eq('company_id', id)
        if (ct.error) fail(ct.error)
        const co = await supabase.from('companies').delete().eq('id', id)
        if (co.error) {
          await fetchAll().catch(() => undefined)
          fail(co.error)
        }
        setActivities((list) => list.filter((a) => !dealIds.includes(a.deal_id)))
        setDeals((list) => list.filter((d) => d.company_id !== id))
        setContacts((list) => list.filter((c) => c.company_id !== id))
        setCompanies((list) => list.filter((c) => c.id !== id))
      },

      async createContact(input) {
        const { data, error: err } = await supabase.from('contacts').insert({ ...input, user_id: userId }).select().single()
        if (err) fail(err)
        const contact = data as Contact
        setContacts((list) => [...list, contact].sort((a, b) => a.name.localeCompare(b.name)))
        return contact
      },

      async updateContact(id, patch) {
        const prev = contactsRef.current.find((c) => c.id === id)
        if (!prev) return
        setContacts((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)))
        const { error: err } = await supabase.from('contacts').update(patch).eq('id', id)
        if (err) {
          setContacts((list) => list.map((c) => (c.id === id ? prev : c)))
          fail(err)
        }
      },

      async deleteContact(id) {
        const { error: err } = await supabase.from('contacts').delete().eq('id', id)
        if (err) fail(err)
        setContacts((list) => list.filter((c) => c.id !== id))
      },

      async resetWorkspace() {
        try {
          await clearWorkspace(supabase, userId)
          await seedWorkspace(supabase, userId)
          await fetchAll()
        } catch (e) {
          await fetchAll().catch(() => undefined)
          fail(e)
        }
      },
    }),
    [status, error, companies, contacts, deals, activities, load, userId, updateDeal, insertActivity, fetchAll],
  )

  return <DataContext.Provider value={api}>{children}</DataContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useData(): DataApi {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside <DataProvider>')
  return ctx
}
