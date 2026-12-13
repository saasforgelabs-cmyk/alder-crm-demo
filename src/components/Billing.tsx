import { Check, CreditCard, Lock, X } from 'lucide-react'
import { useId, useState } from 'react'
import { PLAN_LABEL, PRO_BENEFITS, PRO_MONTHLY_USD, STARTER_DEAL_LIMIT, type Plan, type UpgradeReason } from '../lib/billing'
import { usePlan } from '../lib/plan'
import { setParams } from '../lib/router'
import { cn } from '../lib/styles'
import { useToast } from './Toast'
import { Button, IconButton, Modal } from './ui'

/* Small pieces */

export function PlanPill({ plan, className }: { plan: Plan; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-full border px-2 text-[0.6875rem] font-medium',
        plan === 'pro' ? 'border-accent-line bg-accent-soft text-accent' : 'border-rule bg-surface text-ink-2',
        className,
      )}
    >
      {PLAN_LABEL[plan]}
    </span>
  )
}

/** "Pro" marker on a locked action, such as Export CSV on Starter. */
export function ProBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[1.125rem] items-center gap-1 rounded-full border border-accent-line bg-accent-soft px-1.5 text-[0.625rem] font-semibold text-accent',
        className,
      )}
    >
      <Lock aria-hidden="true" className="size-2.5" />
      Pro
    </span>
  )
}

/** Neutral marker that nothing here takes real money. */
export function SandboxBadge({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-5 shrink-0 items-center rounded-full border border-rule bg-well px-2 text-[0.6875rem] font-medium text-ink-2', className)}>
      Sandbox preview — no charge
    </span>
  )
}

/** Thin usage bar; amber from 80%, red when full. */
export function UsageBar({ used, limit, className }: { used: number; limit: number; className?: string }) {
  const ratio = Math.min(used / limit, 1)
  const tone = ratio >= 1 ? 'bg-error' : ratio >= 0.8 ? 'bg-stage-negotiation' : 'bg-accent'
  return (
    <span
      role="meter"
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={Math.min(used, limit)}
      aria-label={`${used} of ${limit} deals used`}
      className={cn('block h-1 overflow-hidden rounded-full bg-well-2', className)}
    >
      <span className={cn('block h-full rounded-full transition-[width] duration-(--dur-short)', tone)} style={{ width: `${ratio * 100}%` }} />
    </span>
  )
}

/** Bottom-left of the sidebar. Every line is a single short row, so nothing can clip. */
export function SidebarUsage() {
  const { plan, dealCount, requestUpgrade } = usePlan()

  if (plan === 'pro') {
    return (
      <div className="mx-3 mb-2 min-w-0 rounded-lg border border-rule bg-surface px-3 py-2.5 shadow-card">
        <span className="inline-flex h-5 items-center rounded-full border border-accent-line bg-accent-soft px-2 text-[0.6875rem] font-medium text-accent">Pro plan</span>
        <p className="num mt-1.5 truncate text-xs text-muted">
          {dealCount} {dealCount === 1 ? 'deal' : 'deals'} · Unlimited
        </p>
      </div>
    )
  }

  return (
    <div className="mx-3 mb-2 min-w-0 rounded-lg border border-rule bg-surface px-3 pt-2.5 pb-2 shadow-card">
      <p className="flex min-w-0 items-baseline gap-1.5 text-[0.8125rem]">
        <span className="font-medium text-ink">Starter</span>
        <span aria-hidden="true" className="text-faint">
          ·
        </span>
        <span className="num truncate text-muted">
          <span className="text-ink-2">{dealCount}</span>/{STARTER_DEAL_LIMIT} deals
        </span>
      </p>
      <UsageBar used={dealCount} limit={STARTER_DEAL_LIMIT} className="mt-2" />
      <button
        type="button"
        onClick={() => requestUpgrade('billing')}
        className="mt-1.5 inline-flex h-6 items-center text-xs font-medium text-accent transition-colors duration-(--dur-micro) hover:text-accent-hover"
      >
        Upgrade
      </button>
    </div>
  )
}

/* Upgrade modal */

const REASON_LINE: Record<UpgradeReason, string> = {
  'deal-limit': `You’ve reached the ${STARTER_DEAL_LIMIT}-deal limit on Starter.`,
  export: 'CSV export is part of Pro.',
  billing: 'Unlimited deals and CSV export for your whole pipeline.',
}

/** Mounted once in the workspace; opens whenever `requestUpgrade` is called. */
export default function UpgradeModal() {
  const { upgradeReason, closeUpgrade } = usePlan()
  if (!upgradeReason) return null
  return <UpgradeDialog key={upgradeReason} reason={upgradeReason} onClose={closeUpgrade} />
}

function UpgradeDialog({ reason, onClose }: { reason: UpgradeReason; onClose: () => void }) {
  const { setPlan } = usePlan()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const titleId = useId()
  const bodyId = useId()

  async function activate() {
    setBusy(true)
    setError(null)
    try {
      await setPlan('pro')
      toast.success('Pro activated. Unlimited deals and CSV export are unlocked.')
      onClose()
      if (reason === 'deal-limit') setParams({ deal: 'new' }, { replace: false })
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose} labelledBy={titleId} describedBy={bodyId} locked={busy} className="sm:max-w-[26rem]">
      <div className="flex items-start gap-3 px-5 pt-5">
        <div className="min-w-0 flex-1">
          <SandboxBadge />
          <h2 id={titleId} className="mt-3 text-[1.0625rem] font-semibold tracking-tight text-ink">
            Upgrade to Alder Pro <span className="num font-normal text-muted">· ${PRO_MONTHLY_USD}/mo</span>
          </h2>
          <p id={bodyId} className="mt-0.5 text-sm text-muted">
            {REASON_LINE[reason]}
          </p>
        </div>
        <IconButton label="Close" onClick={onClose} disabled={busy} className="-mt-1 -mr-2">
          <X aria-hidden="true" className="size-4" />
        </IconButton>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-5">
        <ul className="flex flex-col gap-2">
          {PRO_BENEFITS.map((b) => (
            <li key={b} className="flex items-center gap-2.5 text-sm text-ink">
              <Check aria-hidden="true" className="size-4 shrink-0 text-accent" strokeWidth={2.5} />
              <span className="truncate">{b}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center gap-3 rounded-lg border border-rule bg-thead px-3 py-2.5">
          <CreditCard aria-hidden="true" className="size-4 shrink-0 text-muted" />
          <span className="num min-w-0 flex-1 truncate text-sm text-ink" aria-label="Demo card ending 4242, expires 12/34">
            4242 •••• •••• 4242 <span className="text-muted">· 12/34</span>
          </span>
          <span className="shrink-0 text-xs text-muted">Demo card</span>
        </div>

        <p className="mt-3 flex items-baseline justify-between gap-3 text-sm">
          <span className="text-muted">Due today</span>
          <span className="num font-medium text-ink">$0.00</span>
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-error/30 bg-error-soft px-3 py-2 text-sm text-error">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-rule px-5 py-3.5 sm:flex-row sm:justify-end">
        <Button onClick={onClose} disabled={busy}>
          Not now
        </Button>
        <Button variant="primary" onClick={activate} loading={busy} data-autofocus>
          Activate Pro
        </Button>
      </div>
    </Modal>
  )
}
