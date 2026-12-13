import { ArrowRight, CircleDollarSign, Handshake, Scale, Target, Trophy } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { ACTIVITY_ICON } from '../components/activityIcons'
import { Button, EmptyState, Monogram, Panel, Skeleton, StageBadge, StageDot } from '../components/ui'
import { closeLabel, daysUntil, formatDay, formatTimestamp, money, percent, relativeTime, toDay } from '../lib/format'
import { computeMetrics } from '../lib/metrics'
import { usePlan } from '../lib/plan'
import { navigate, setParams } from '../lib/router'
import { useData } from '../lib/store'
import { ACTIVITY_STYLE, STAGE_STYLE, cn } from '../lib/styles'
import { ACTIVITY_LABEL, STAGES, STAGE_LABEL, isOpenStage, type Stage } from '../lib/types'

export default function OverviewPage() {
  const { status, deals, companies, activities } = useData()
  const { openNewDeal } = usePlan()
  const m = useMemo(() => computeMetrics(deals), [deals])
  const companyName = useMemo(() => new Map(companies.map((c) => [c.id, c.name])), [companies])
  const dealById = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals])
  const weightedByStage = useMemo(() => {
    const out = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>
    for (const d of deals) out[d.stage] += d.value * (d.probability / 100)
    return out
  }, [deals])

  const closingSoon = useMemo(
    () =>
      deals
        .filter((d) => isOpenStage(d.stage) && d.expected_close)
        .sort((a, b) => a.expected_close!.localeCompare(b.expected_close!))
        .slice(0, 6),
    [deals],
  )
  const recent = activities.slice(0, 8)
  const loading = status !== 'ready'
  const maxStageValue = Math.max(1, ...STAGES.map((s) => m.byStage[s].value))
  const today = useMemo(() => formatDay(toDay(new Date())), [])
  const weightedRatio = m.activePipeline ? (m.weightedForecast / m.activePipeline) * 100 : 0

  const kpis: { label: string; value: string; note: string; icon: ReactNode; muted?: boolean }[] = [
    {
      label: 'Active pipeline',
      value: money(m.activePipeline),
      note: `${m.openCount} open ${m.openCount === 1 ? 'deal' : 'deals'}`,
      icon: <CircleDollarSign className="size-4" />,
    },
    {
      label: 'Weighted forecast',
      value: money(m.weightedForecast),
      note: m.activePipeline ? `${percent(weightedRatio)} of open pipeline` : 'No open pipeline',
      icon: <Scale className="size-4" />,
    },
    {
      label: 'Won revenue',
      value: money(m.wonRevenue),
      note: `${m.wonCount} ${m.wonCount === 1 ? 'deal' : 'deals'} closed won`,
      icon: <Trophy className="size-4" />,
    },
    {
      label: 'Win rate',
      value: m.winRate === null ? 'No closes yet' : percent(m.winRate),
      note: m.winRate === null ? 'Win or lose a deal to start' : `${m.wonCount} won of ${m.wonCount + m.lostCount} closed`,
      icon: <Target className="size-4" />,
      muted: m.winRate === null,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-ink">Overview</h1>
          <p className="mt-1 text-sm text-muted">
            Pipeline as of <span className="num text-ink-2">{today}</span>
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/deals')}>
          Open board
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Panel key={k.label} className="px-5 py-4.5">
            <div className="flex items-center justify-between gap-3">
              <p className="truncate text-sm font-medium text-ink-2">{k.label}</p>
              <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-rule bg-thead text-muted">
                {k.icon}
              </span>
            </div>
            {loading ? (
              <Skeleton className="mt-3 h-8 w-32" />
            ) : (
              <p className={cn('num mt-2.5 truncate font-semibold tracking-tight', k.muted ? 'text-lg leading-9 text-muted' : 'text-[1.625rem] leading-9 text-ink')}>
                {k.value}
              </p>
            )}
            <p className="mt-1 truncate text-[0.8125rem] text-muted">{loading ? ' ' : k.note}</p>
          </Panel>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* Pipeline by stage */}
        <Panel>
          <header className="px-5 pt-4.5 pb-1">
            <h2 className="text-[0.9375rem] font-semibold text-ink">Pipeline by stage</h2>
            <p className="mt-0.5 text-[0.8125rem] text-muted">Total value per stage, with the probability-weighted share</p>
          </header>
          {loading ? (
            <div className="flex flex-col gap-5 px-5 py-5">
              {STAGES.map((s) => (
                <Skeleton key={s} className="h-7 w-full" />
              ))}
            </div>
          ) : deals.length === 0 ? (
            <EmptyState
              icon={<Handshake className="size-6" aria-hidden="true" />}
              title="No deals in the pipeline"
              body="Add your first opportunity and the stage breakdown fills in here."
              action={
                <Button variant="primary" size="sm" onClick={openNewDeal}>
                  New deal
                </Button>
              }
            />
          ) : (
            <ul className="px-2 py-2.5">
              {STAGES.map((s) => {
                const row = m.byStage[s]
                const pct = (row.value / maxStageValue) * 100
                const closed = s === 'won' || s === 'lost'
                return (
                  <li key={s}>
                    <a
                      href={`#/deals?stage=${s}`}
                      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-lg px-3 py-2.5 transition-colors duration-(--dur-micro) hover:bg-thead sm:grid-cols-[9.5rem_minmax(0,1fr)_9.5rem]"
                      aria-label={`${STAGE_LABEL[s]}: ${row.count} deals, ${money(row.value)} total${closed ? '' : `, ${money(weightedByStage[s])} weighted`}. View in Deals`}
                    >
                      <span className="flex items-center gap-2.5">
                        <StageDot stage={s} />
                        <span className="text-sm font-medium text-ink">{STAGE_LABEL[s]}</span>
                        <span className="num rounded-full bg-well px-1.5 text-[0.6875rem] text-muted">{row.count}</span>
                      </span>
                      <span className="col-span-2 row-start-2 h-2.5 overflow-hidden rounded-full bg-well sm:col-span-1 sm:row-start-auto">
                        <span
                          className={cn('block h-full rounded-full transition-opacity duration-(--dur-micro) group-hover:opacity-80', STAGE_STYLE[s].bar)}
                          style={{ width: `${row.value ? Math.max(pct, 2) : 0}%` }}
                        />
                      </span>
                      <span className="col-start-2 row-start-1 text-right sm:col-start-auto sm:row-start-auto">
                        <span className="num block text-sm text-ink">{money(row.value)}</span>
                        <span className="num block text-[0.6875rem] text-muted">
                          {closed ? (s === 'won' ? 'closed won' : 'closed lost') : `${money(weightedByStage[s])} weighted`}
                        </span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        {/* Closing soon */}
        <Panel className="self-start">
          <header className="px-5 pt-4.5 pb-1">
            <h2 className="text-[0.9375rem] font-semibold text-ink">Deals closing soon</h2>
            <p className="mt-0.5 text-[0.8125rem] text-muted">Open deals by expected close</p>
          </header>
          {loading ? (
            <div className="flex flex-col gap-3 p-5">
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : closingSoon.length === 0 ? (
            <EmptyState title="Nothing scheduled to close" body="Give open deals an expected close date to see them here." />
          ) : (
            <ul className="px-2 py-2.5">
              {closingSoon.map((d) => {
                const n = daysUntil(d.expected_close!)
                const company = d.company_id ? companyName.get(d.company_id) : undefined
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => setParams({ deal: d.id }, { replace: false })}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-(--dur-micro) hover:bg-thead"
                    >
                      <Monogram name={company ?? d.title} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{d.title}</span>
                        <span className="mt-0.5 flex min-w-0 items-center gap-2">
                          <span className="truncate text-[0.8125rem] text-muted">{company ?? 'No company'}</span>
                          <StageBadge stage={d.stage} className="h-5 text-xs max-[440px]:hidden" />
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="num block text-sm text-ink">{money(d.value)}</span>
                        <span className={cn('num mt-0.5 block text-xs', n < 0 ? 'text-error' : n <= 7 ? 'text-stage-negotiation' : 'text-muted')}>
                          {closeLabel(d.expected_close)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>

      {/* Recent activity */}
      <Panel>
        <header className="px-5 pt-4.5 pb-1">
          <h2 className="text-[0.9375rem] font-semibold text-ink">Recent activity</h2>
          <p className="mt-0.5 text-[0.8125rem] text-muted">Calls, emails, meetings and stage moves across deals</p>
        </header>
        {loading ? (
          <div className="flex flex-col gap-4 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <EmptyState title="No activity yet" body="Calls, emails, meetings and stage moves you log on deals show up here." />
        ) : (
          <ul className="grid grid-cols-1 px-2 py-2.5 lg:grid-cols-2 lg:gap-x-2">
            {recent.map((a) => {
              const deal = dealById.get(a.deal_id)
              const company = deal?.company_id ? companyName.get(deal.company_id) : undefined
              return (
                <li key={a.id} className="min-w-0">
                  <button
                    type="button"
                    disabled={!deal}
                    onClick={() => deal && setParams({ deal: deal.id }, { replace: false })}
                    className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-(--dur-micro) hover:bg-thead disabled:hover:bg-transparent"
                  >
                    <span className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg', ACTIVITY_STYLE[a.type])}>
                      {ACTIVITY_ICON[a.type]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate text-sm">
                          <span className="font-medium text-ink">{deal?.title ?? 'Deleted deal'}</span>
                        </span>
                        <time dateTime={a.created_at} title={formatTimestamp(a.created_at)} className="num shrink-0 text-xs text-muted">
                          {relativeTime(a.created_at)}
                        </time>
                      </span>
                      <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[0.8125rem] text-muted">
                        {company && <Monogram name={company} size="sm" className="size-4 rounded text-[0.5rem]" />}
                        <span className="shrink-0 text-ink-2">{ACTIVITY_LABEL[a.type]}:</span>
                        <span className="truncate">{a.content}</span>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}
