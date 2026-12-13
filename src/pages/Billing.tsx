import { Check } from 'lucide-react'
import { useState } from 'react'
import { UsageBar } from '../components/Billing'
import { useToast } from '../components/Toast'
import { Button, ConfirmDialog, Panel, Skeleton } from '../components/ui'
import { PLAN_LABEL, PLAN_TIERS, PRO_MONTHLY_USD, STARTER_DEAL_LIMIT, type Plan } from '../lib/billing'
import { formatDay } from '../lib/format'
import { usePlan } from '../lib/plan'
import { cn } from '../lib/styles'

export default function BillingPage() {
  const { plan, status, updatedAt, dealCount, setPlan, requestUpgrade } = usePlan()
  const toast = useToast()
  const [confirmDowngrade, setConfirmDowngrade] = useState(false)
  const [switching, setSwitching] = useState(false)
  const pro = plan === 'pro'
  const loading = status === 'loading'
  const over = Math.max(dealCount - STARTER_DEAL_LIMIT, 0)

  async function downgrade() {
    setSwitching(true)
    try {
      await setPlan('starter')
      toast.success('Switched to Starter.')
      setConfirmDowngrade(false)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSwitching(false)
    }
  }

  function choose(target: Plan) {
    if (target === plan) return
    if (target === 'pro') requestUpgrade('billing')
    else setConfirmDowngrade(true)
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-[1.375rem] font-semibold tracking-tight text-ink">Billing</h1>
        <p className="mt-1 text-sm text-muted">Your plan is stored in Supabase and follows you to every device.</p>
      </div>

      {/* Summary bar */}
      <Panel className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
        <div className="shrink-0">
          <p className="text-xs text-muted">Current plan</p>
          {loading ? (
            <Skeleton className="mt-1 h-6 w-24" />
          ) : (
            <p className="mt-0.5 flex items-baseline gap-2">
              <span className="text-lg font-semibold tracking-tight text-ink">{PLAN_LABEL[plan]}</span>
              <span className="num text-sm text-muted">{pro ? `$${PRO_MONTHLY_USD}/mo` : 'Free'}</span>
            </p>
          )}
        </div>

        <div className="min-w-0 flex-1 sm:border-l sm:border-rule sm:pl-6">
          {pro ? (
            <>
              <p className="num text-sm text-ink">
                {dealCount} active {dealCount === 1 ? 'deal' : 'deals'} <span className="text-muted">· Unlimited</span>
              </p>
              {updatedAt && <p className="num mt-0.5 text-xs text-muted">Pro since {formatDay(updatedAt.slice(0, 10), true)}</p>}
            </>
          ) : (
            <>
              <p className="num text-sm text-ink">
                {dealCount} of {STARTER_DEAL_LIMIT} deals used
                {dealCount >= STARTER_DEAL_LIMIT && <span className="text-error"> · limit reached</span>}
              </p>
              <UsageBar used={dealCount} limit={STARTER_DEAL_LIMIT} className="mt-2 h-1.5" />
            </>
          )}
          {status === 'error' && <p className="mt-1 text-xs text-error">Could not read your plan. Starter limits apply until it loads.</p>}
        </div>

        <div className="shrink-0">
          {pro ? (
            <Button onClick={() => setConfirmDowngrade(true)} disabled={loading} className="max-sm:w-full">
              Switch to Starter
            </Button>
          ) : (
            <Button variant="primary" onClick={() => requestUpgrade('billing')} disabled={loading} className="max-sm:w-full">
              Upgrade to Pro
            </Button>
          )}
        </div>
      </Panel>

      {/* Plan cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PLAN_TIERS.map((tier) => {
          const current = tier.plan === plan
          return (
            <Panel key={tier.plan} className={cn('flex flex-col p-5 sm:p-6', current && 'border-accent-line ring-1 ring-accent-line')}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[0.9375rem] font-semibold text-ink">{PLAN_LABEL[tier.plan]}</h2>
                {current && !loading && (
                  <span className="inline-flex h-5 items-center rounded-full border border-accent-line bg-accent-soft px-2 text-[0.6875rem] font-medium text-accent">
                    Current plan
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-muted">{tier.blurb}</p>
              <p className="mt-4 flex items-baseline gap-1">
                <span className="num text-[2rem] leading-none font-semibold tracking-tight text-ink">${tier.price}</span>
                <span className="text-sm text-muted">/mo</span>
              </p>
              <ul className="mt-5 flex flex-1 flex-col gap-2.5 border-t border-rule pt-5">
                {tier.features.map((f) => (
                  <li key={f} className="flex min-w-0 items-center gap-2.5 text-sm text-ink-2">
                    <Check aria-hidden="true" className="size-4 shrink-0 text-accent" strokeWidth={2.5} />
                    <span className="truncate">{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                variant={!current && tier.plan === 'pro' ? 'primary' : 'secondary'}
                disabled={current || loading}
                onClick={() => choose(tier.plan)}
                className="mt-6 w-full"
              >
                {current ? 'Your plan' : tier.plan === 'pro' ? 'Upgrade to Pro' : 'Switch to Starter'}
              </Button>
            </Panel>
          )
        })}
      </div>

      <p className="text-center text-xs text-muted">Stripe & Polar webhook-ready · Running in sandbox preview</p>

      <ConfirmDialog
        open={confirmDowngrade}
        tone="primary"
        title="Switch to Starter?"
        body={
          over > 0 ? (
            <>
              Your <span className="num">{dealCount}</span> deals stay, but you can’t add new ones until you’re under {STARTER_DEAL_LIMIT}. CSV export locks again.
            </>
          ) : (
            <>Starter holds up to {STARTER_DEAL_LIMIT} deals and locks CSV export. You can upgrade again at any time.</>
          )
        }
        confirmLabel="Switch to Starter"
        loading={switching}
        onCancel={() => setConfirmDowngrade(false)}
        onConfirm={downgrade}
      />
    </div>
  )
}
