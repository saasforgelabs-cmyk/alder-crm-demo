import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { STARTER_DEAL_LIMIT, isPlan, type Plan, type UpgradeReason } from './billing'
import { setParams } from './router'
import { useData } from './store'
import { describeError, supabase } from './supabase'

type PlanStatus = 'loading' | 'ready' | 'error'

interface PlanContextValue {
  plan: Plan
  status: PlanStatus
  /** When the plan row last changed; null until a row exists. */
  updatedAt: string | null
  dealCount: number
  /** null on Pro: no cap. */
  dealLimit: number | null
  atDealLimit: boolean
  canExport: boolean
  /** Upserts `workspace_plans` for this user. Throws a readable Error on failure. */
  setPlan: (plan: Plan) => Promise<void>
  upgradeReason: UpgradeReason | null
  requestUpgrade: (reason: UpgradeReason) => void
  closeUpgrade: () => void
  /** Opens the new-deal drawer, or the upgrade modal when Starter is full. */
  openNewDeal: () => void
  /** True when export may run; otherwise opens the upgrade modal. */
  guardExport: () => boolean
}

const PlanContext = createContext<PlanContextValue | null>(null)

/**
 * Plan state for the signed-in user, read from and written to `public.workspace_plans`.
 * No row means Starter. The row is keyed by `user_id`, so a billing webhook can write the
 * same row with the service role and the app picks it up on the next load.
 */
export function PlanProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const { deals } = useData()
  const [plan, setPlanState] = useState<Plan>('starter')
  const [status, setStatus] = useState<PlanStatus>('loading')
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [upgradeReason, setUpgradeReason] = useState<UpgradeReason | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('workspace_plans')
      .select('plan, updated_at')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          // Fail closed: keep Starter limits if the plan cannot be read.
          setStatus('error')
          return
        }
        setPlanState(isPlan(data?.plan) ? data.plan : 'starter')
        setUpdatedAt((data?.updated_at as string | undefined) ?? null)
        setStatus('ready')
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const setPlan = useCallback(
    async (next: Plan) => {
      const { data, error } = await supabase
        .from('workspace_plans')
        .upsert({ user_id: userId, plan: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
        .select('plan, updated_at')
        .single()
      if (error) throw new Error(describeError(error))
      setPlanState(isPlan(data.plan) ? data.plan : next)
      setUpdatedAt(data.updated_at as string)
      setStatus('ready')
    },
    [userId],
  )

  const dealCount = deals.length
  const dealLimit = plan === 'pro' ? null : STARTER_DEAL_LIMIT
  const atDealLimit = dealLimit !== null && dealCount >= dealLimit
  const canExport = plan === 'pro'

  const requestUpgrade = useCallback((reason: UpgradeReason) => setUpgradeReason(reason), [])
  const closeUpgrade = useCallback(() => setUpgradeReason(null), [])

  const openNewDeal = useCallback(() => {
    if (atDealLimit) setUpgradeReason('deal-limit')
    else setParams({ deal: 'new' }, { replace: false })
  }, [atDealLimit])

  const guardExport = useCallback(() => {
    if (canExport) return true
    setUpgradeReason('export')
    return false
  }, [canExport])

  const value = useMemo<PlanContextValue>(
    () => ({
      plan,
      status,
      updatedAt,
      dealCount,
      dealLimit,
      atDealLimit,
      canExport,
      setPlan,
      upgradeReason,
      requestUpgrade,
      closeUpgrade,
      openNewDeal,
      guardExport,
    }),
    [plan, status, updatedAt, dealCount, dealLimit, atDealLimit, canExport, setPlan, upgradeReason, requestUpgrade, closeUpgrade, openNewDeal, guardExport],
  )

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext)
  if (!ctx) throw new Error('usePlan must be used inside PlanProvider')
  return ctx
}
