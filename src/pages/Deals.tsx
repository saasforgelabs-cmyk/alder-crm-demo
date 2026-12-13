import { ArrowDown, ArrowUp, ChevronRight, Download, Handshake, KanbanSquare, Plus, Table2 } from 'lucide-react'
import { useMemo, useState, type DragEvent } from 'react'
import { ProBadge } from '../components/Billing'
import SearchInput from '../components/SearchInput'
import { useToast } from '../components/Toast'
import { Button, EmptyState, Monogram, Panel, Skeleton, StageDot, StageSelect } from '../components/ui'
import { companyNames, exportDealsCSV, filterDeals, readDealQuery, type SortDir, type SortKey, type StageFilter } from '../lib/deals'
import { closeLabel, daysUntil, formatDay, money } from '../lib/format'
import { usePlan } from '../lib/plan'
import { setParams, useRoute } from '../lib/router'
import { useData } from '../lib/store'
import { STAGE_STYLE, cn } from '../lib/styles'
import { BOARD_STAGES, STAGES, STAGE_LABEL, type Deal, type Stage } from '../lib/types'

type View = 'board' | 'table'

export default function DealsPage() {
  const { params } = useRoute()
  const { status, deals, companies, moveDeal } = useData()
  const { canExport, guardExport, openNewDeal } = usePlan()
  const toast = useToast()

  const view: View = params.get('view') === 'table' ? 'table' : 'board'
  const { stage, q, sortKey, sortDir } = readDealQuery(params)

  const companyName = useMemo(() => companyNames(companies), [companies])
  const visible = useMemo(
    () => filterDeals(deals, companyName, { stage, q, sortKey, sortDir }),
    [deals, companyName, stage, q, sortKey, sortDir],
  )

  const stageCounts = useMemo(() => {
    const counts = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>
    for (const d of deals) counts[d.stage] += 1
    return counts
  }, [deals])

  async function onMove(deal: Deal, next: Stage) {
    if (deal.stage === next) return
    try {
      await moveDeal(deal.id, next)
      toast.success(`“${deal.title}” moved to ${STAGE_LABEL[next]}.`)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  function exportCSV() {
    if (!guardExport()) return
    const n = exportDealsCSV(visible, companyName, stage)
    toast.success(`Exported ${n} ${n === 1 ? 'deal' : 'deals'} to CSV.`)
  }

  const loading = status !== 'ready'
  const filtered = stage !== 'all' || q.trim() !== ''

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-ink">Deals</h1>
          {!loading && <span className="num text-sm text-muted">{filtered ? `${visible.length} of ${deals.length}` : deals.length}</span>}
        </div>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="View" className="flex rounded-lg border border-rule bg-well p-0.5">
            {(
              [
                ['board', 'Board', KanbanSquare],
                ['table', 'Table', Table2],
              ] as const
            ).map(([v, label, Icon]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setParams({ view: v === 'board' ? null : v })}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors duration-(--dur-micro)',
                  view === v ? 'bg-surface text-ink shadow-pill ring-1 ring-rule' : 'text-muted hover:text-ink',
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </button>
            ))}
          </div>
          <Button
            icon={<Download aria-hidden="true" className="size-4" />}
            onClick={exportCSV}
            disabled={loading || visible.length === 0}
            aria-label={canExport ? 'Export visible deals as CSV' : 'Export visible deals as CSV, Pro feature'}
          >
            <span className="max-sm:hidden">Export CSV</span>
            <span className="sm:hidden">CSV</span>
            {!canExport && <ProBadge className="ml-0.5" />}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative -mx-6 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:px-0">
          <div role="group" aria-label="Filter by stage" className="flex w-max gap-1.5">
            {(['all', ...STAGES] as StageFilter[]).map((s) => {
              const active = stage === s
              const count = s === 'all' ? deals.length : stageCounts[s]
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setParams({ stage: s === 'all' ? null : s })}
                  className={cn(
                    'inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-sm transition-colors duration-(--dur-micro)',
                    active ? 'border-ink bg-ink text-paper' : 'border-rule bg-surface text-ink-2 shadow-card hover:border-rule-strong hover:text-ink',
                  )}
                >
                  {s !== 'all' && <StageDot stage={s} className="size-1.5" />}
                  {s === 'all' ? 'All stages' : STAGE_LABEL[s]}
                  <span className={cn('num text-xs', active ? 'text-rule-strong' : 'text-muted')}>{loading ? '' : count}</span>
                </button>
              )
            })}
          </div>
        </div>
        <SearchInput value={q} label="Filter deals by name, company or notes" placeholder="Filter deals" className="md:w-72" />
      </div>

      {loading ? (
        view === 'board' ? (
          <BoardSkeleton />
        ) : (
          <TableSkeleton />
        )
      ) : deals.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Handshake className="size-6" aria-hidden="true" />}
            title="Your pipeline is empty"
            body="Add the first opportunity you are working and track it from lead to signed."
            action={
              <Button variant="primary" icon={<Plus aria-hidden="true" className="size-4" />} onClick={openNewDeal}>
                New deal
              </Button>
            }
          />
        </Panel>
      ) : view === 'board' ? (
        <Board
          deals={visible}
          stages={stage === 'all' ? BOARD_STAGES : [stage]}
          companyName={companyName}
          onMove={onMove}
          lostHidden={stage === 'all' ? visible.filter((d) => d.stage === 'lost').length : 0}
        />
      ) : visible.length === 0 ? (
        <Panel>
          <EmptyState
            title="No deals match these filters"
            body="Try another stage or clear the search."
            action={<Button onClick={() => setParams({ stage: null, q: null })}>Clear filters</Button>}
          />
        </Panel>
      ) : (
        <DealsTable
          deals={visible}
          companyName={companyName}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={(key) =>
            setParams({ sort: sortKey === key ? `${key}_${sortDir === 'asc' ? 'desc' : 'asc'}` : `${key}_${key === 'title' ? 'asc' : 'desc'}` })
          }
          onMove={onMove}
        />
      )}
    </div>
  )
}

/* Board */

function Board({
  deals,
  stages,
  companyName,
  onMove,
  lostHidden,
}: {
  deals: Deal[]
  stages: Stage[]
  companyName: Map<string, string>
  onMove: (deal: Deal, stage: Stage) => void
  lostHidden: number
}) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<Stage | null>(null)
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals])

  function onDrop(e: DragEvent<HTMLElement>, stage: Stage) {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain') || dragId
    const deal = id ? byId.get(id) : undefined
    setDragId(null)
    setOverStage(null)
    if (deal) onMove(deal, stage)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="@container relative -mx-6 overflow-x-auto px-6 pb-2 lg:-mx-8 lg:px-8">
        <div className="flex w-max min-w-full gap-3 @min-[66rem]:w-full">
          {stages.map((stage) => {
            const items = deals.filter((d) => d.stage === stage)
            const total = items.reduce((sum, d) => sum + d.value, 0)
            const isOver = overStage === stage && dragId !== null && byId.get(dragId)?.stage !== stage
            return (
              <section
                key={stage}
                aria-label={`${STAGE_LABEL[stage]}, ${items.length} deals, ${money(total)}`}
                onDragOver={(e) => {
                  if (!dragId) return
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  if (overStage !== stage) setOverStage(stage)
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverStage((s) => (s === stage ? null : s))
                }}
                onDrop={(e) => onDrop(e, stage)}
                className={cn(
                  'flex w-[17.5rem] shrink-0 flex-col rounded-xl border transition-colors duration-(--dur-micro) @min-[66rem]:w-auto @min-[66rem]:min-w-0 @min-[66rem]:flex-1',
                  stages.length === 1 && 'w-full max-w-md @min-[66rem]:w-full @min-[66rem]:flex-none',
                  isOver ? 'border-accent-line bg-accent-soft' : 'border-rule/60 bg-column',
                )}
              >
                <header className="flex items-center gap-2 px-3.5 pt-3.5 pb-3">
                  <StageDot stage={stage} />
                  <h2 className="truncate text-sm font-semibold text-ink">{STAGE_LABEL[stage]}</h2>
                  <span className="num inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface px-1.5 text-[0.6875rem] text-muted ring-1 ring-rule">
                    {items.length}
                  </span>
                  <span className="num ml-auto truncate text-xs font-medium text-ink-2">{money(total)}</span>
                </header>
                <ol className="flex min-h-32 flex-1 flex-col gap-2.5 px-2.5 pb-2.5">
                  {items.map((deal) => (
                    <DealCard
                      key={deal.id}
                      deal={deal}
                      company={deal.company_id ? companyName.get(deal.company_id) : undefined}
                      dragging={dragId === deal.id}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', deal.id)
                        e.dataTransfer.effectAllowed = 'move'
                        setDragId(deal.id)
                      }}
                      onDragEnd={() => {
                        setDragId(null)
                        setOverStage(null)
                      }}
                      onMove={onMove}
                    />
                  ))}
                  {items.length === 0 && (
                    <li
                      className={cn(
                        'flex flex-1 items-center justify-center rounded-xl border border-dashed px-3 py-8 text-center text-[0.8125rem]',
                        isOver ? 'border-accent text-accent' : 'border-rule-strong text-muted',
                      )}
                    >
                      {dragId ? `Drop to move to ${STAGE_LABEL[stage]}` : 'No deals in this stage'}
                    </li>
                  )}
                </ol>
              </section>
            )
          })}
        </div>
      </div>
      {lostHidden > 0 && (
        <p className="text-sm text-muted">
          {lostHidden} lost {lostHidden === 1 ? 'deal is' : 'deals are'} kept off the board.{' '}
          <button
            type="button"
            onClick={() => setParams({ stage: 'lost', view: 'table' })}
            className="inline-flex h-8 items-center font-medium text-ink underline decoration-rule-strong underline-offset-4 transition-colors duration-(--dur-micro) hover:decoration-ink"
          >
            View lost deals
          </button>
        </p>
      )}
    </div>
  )
}

function DealCard({
  deal,
  company,
  dragging,
  onDragStart,
  onDragEnd,
  onMove,
}: {
  deal: Deal
  company?: string
  dragging: boolean
  onDragStart: (e: DragEvent<HTMLLIElement>) => void
  onDragEnd: () => void
  onMove: (deal: Deal, stage: Stage) => void
}) {
  const days = deal.expected_close ? daysUntil(deal.expected_close) : null
  const closed = deal.stage === 'won' || deal.stage === 'lost'
  const open = () => setParams({ deal: deal.id }, { replace: false })
  const closeTone = !closed && days !== null && days < 0 ? 'text-error' : !closed && days !== null && days <= 7 ? 'text-stage-negotiation' : 'text-muted'

  return (
    <li
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        'group relative rounded-xl border border-rule bg-surface shadow-card',
        'transition-[transform,box-shadow,border-color,opacity] duration-(--dur-short) ease-out',
        'hover:-translate-y-px hover:border-rule-strong hover:shadow-raised',
        dragging ? 'rotate-1 opacity-50' : 'cursor-grab active:cursor-grabbing',
      )}
    >
      <button
        type="button"
        onClick={open}
        className="block w-full rounded-t-xl px-3.5 pt-3 pb-3 text-left"
        aria-label={`${deal.title}, ${company ?? 'no company'}, ${money(deal.value)}. Open details`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Monogram name={company ?? deal.title} size="sm" />
          <span className="truncate text-[0.8125rem] text-muted">{company ?? 'No company'}</span>
        </span>
        <span className="mt-2 line-clamp-2 text-sm leading-snug font-semibold text-ink">{deal.title}</span>
        <span className="mt-3 flex items-center justify-between gap-2">
          <span className="num text-[0.9375rem] font-medium text-ink">{money(deal.value)}</span>
          <span className={cn('num text-xs', closeTone)}>{closed ? formatDay(deal.expected_close, true) : closeLabel(deal.expected_close)}</span>
        </span>
      </button>
      <div className="flex items-center gap-2.5 border-t border-rule/70 px-3.5 py-2.5">
        <StageSelect stage={deal.stage} onChange={(s) => onMove(deal, s)} id={`stage-${deal.id}`} label={`Stage for ${deal.title}`} />
        <span className="flex min-w-0 flex-1 items-center justify-end gap-2" title={`${deal.probability}% probability`}>
          <span className="h-1.5 w-full max-w-12 min-w-3 overflow-hidden rounded-full bg-well">
            <span className={cn('block h-full rounded-full', STAGE_STYLE[deal.stage].bar)} style={{ width: `${deal.probability}%` }} />
          </span>
          <span className="num shrink-0 text-right text-[0.6875rem] text-muted">{deal.probability}%</span>
        </span>
      </div>
    </li>
  )
}

/* Table */

function SortHeader({
  label,
  k,
  sortKey,
  sortDir,
  onSort,
  className,
  align = 'left',
}: {
  label: string
  k: SortKey
  sortKey: SortKey
  sortDir: SortDir
  onSort: (k: SortKey) => void
  className?: string
  align?: 'left' | 'right'
}) {
  const active = sortKey === k
  return (
    <th scope="col" aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-3 py-3 font-medium', className)}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={cn(
          'inline-flex items-center gap-1 rounded transition-colors duration-(--dur-micro) hover:text-ink',
          active ? 'text-ink' : 'text-muted',
          align === 'right' && 'flex-row-reverse',
        )}
      >
        {label}
        {active ? (
          sortDir === 'asc' ? (
            <ArrowUp aria-hidden="true" className="size-3.5" />
          ) : (
            <ArrowDown aria-hidden="true" className="size-3.5" />
          )
        ) : (
          <span className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </th>
  )
}

function DealsTable({
  deals,
  companyName,
  sortKey,
  sortDir,
  onSort,
  onMove,
}: {
  deals: Deal[]
  companyName: Map<string, string>
  sortKey: SortKey
  sortDir: SortDir
  onSort: (k: SortKey) => void
  onMove: (deal: Deal, stage: Stage) => void
}) {
  const total = deals.reduce((s, d) => s + d.value, 0)
  const weighted = deals.reduce((s, d) => s + (d.stage === 'lost' ? 0 : d.value * (d.probability / 100)), 0)
  const sortProps = { sortKey, sortDir, onSort }

  return (
    <Panel className="overflow-hidden">
      <div className="relative overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-rule bg-thead text-left text-[0.8125rem] whitespace-nowrap">
              <SortHeader label="Deal" k="title" {...sortProps} className="pl-4 sm:pl-5" />
              <th scope="col" className="hidden px-3 py-3 font-medium text-muted md:table-cell">
                Company
              </th>
              <th scope="col" className="hidden px-3 py-3 font-medium text-muted sm:table-cell">
                Stage
              </th>
              <SortHeader label="Value" k="value" {...sortProps} align="right" className="text-right" />
              <th scope="col" className="hidden px-3 py-3 font-medium text-muted lg:table-cell">
                Probability
              </th>
              <SortHeader label="Close" k="close" {...sortProps} className="hidden sm:table-cell" />
              <SortHeader label="Updated" k="updated" {...sortProps} className="hidden xl:table-cell" />
              <th scope="col" className="w-10 py-3 pr-3">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {deals.map((d) => {
              const company = d.company_id ? companyName.get(d.company_id) : undefined
              const open = () => setParams({ deal: d.id }, { replace: false })
              return (
                <tr key={d.id} onClick={open} className="group cursor-pointer border-b border-rule transition-colors duration-(--dur-micro) last:border-b-0 hover:bg-thead">
                  <td className="w-full max-w-0 py-3.5 pr-3 pl-4 sm:pl-5 md:w-[30%]">
                    <div className="flex min-w-0 items-center gap-3">
                      <Monogram name={company ?? d.title} className="md:hidden" />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            open()
                          }}
                          className="line-clamp-2 max-w-full text-left font-medium text-ink hover:underline hover:underline-offset-4 md:line-clamp-1"
                        >
                          {d.title}
                        </button>
                        <span className="block truncate text-[0.8125rem] text-muted md:hidden">
                          <span className={cn('font-medium sm:hidden', STAGE_STYLE[d.stage].text)}>{STAGE_LABEL[d.stage]}</span>
                          <span className="sm:hidden">, </span>
                          {company ?? 'No company'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="hidden max-w-0 px-3 py-3.5 md:table-cell xl:max-w-none xl:whitespace-nowrap">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Monogram name={company ?? '?'} size="sm" />
                      <span className="truncate text-ink-2">{company ?? 'No company'}</span>
                    </span>
                  </td>
                  <td className="hidden px-3 py-3.5 sm:table-cell">
                    <StageSelect stage={d.stage} onChange={(s) => onMove(d, s)} id={`row-stage-${d.id}`} label={`Stage for ${d.title}`} />
                  </td>
                  <td className="num px-3 py-3.5 text-right whitespace-nowrap text-ink">{money(d.value)}</td>
                  <td className="hidden px-3 py-3.5 lg:table-cell">
                    <span className="flex items-center gap-2.5">
                      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-well">
                        <span className={cn('block h-full rounded-full', STAGE_STYLE[d.stage].bar)} style={{ width: `${d.probability}%` }} />
                      </span>
                      <span className="num text-[0.8125rem] text-ink-2">{d.probability}%</span>
                    </span>
                  </td>
                  <td className="num hidden px-3 py-3.5 whitespace-nowrap text-ink-2 sm:table-cell">{formatDay(d.expected_close, true)}</td>
                  <td className="num hidden px-3 py-3.5 whitespace-nowrap text-muted xl:table-cell">{formatDay(d.updated_at.slice(0, 10), true)}</td>
                  <td className="py-3.5 pr-3">
                    <ChevronRight
                      aria-hidden="true"
                      className="ml-auto size-4 text-faint opacity-0 transition-opacity duration-(--dur-micro) group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-rule bg-thead text-[0.8125rem]">
              <td className="py-3 pr-3 pl-4 text-muted sm:pl-5">
                <span className="num">{deals.length}</span> {deals.length === 1 ? 'deal' : 'deals'}
              </td>
              <td className="hidden md:table-cell" />
              <td className="px-3 py-3 whitespace-nowrap text-muted max-sm:hidden">
                Weighted <span className="num text-ink-2">{money(weighted)}</span>
              </td>
              <td className="num px-3 py-3 text-right font-medium whitespace-nowrap text-ink">{money(total)}</td>
              <td className="hidden lg:table-cell" />
              <td className="hidden sm:table-cell" />
              <td className="hidden xl:table-cell" />
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </Panel>
  )
}

function BoardSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden">
      {BOARD_STAGES.map((s, i) => (
        <div key={s} className="flex w-[17.5rem] shrink-0 flex-col gap-2.5 rounded-xl bg-column p-3 ring-1 ring-rule">
          <Skeleton className="h-4 w-24" />
          {Array.from({ length: 3 - (i % 2) }).map((_, j) => (
            <Skeleton key={j} className="h-32 w-full rounded-xl bg-surface" />
          ))}
        </div>
      ))}
    </div>
  )
}

function TableSkeleton() {
  return (
    <Panel className="flex flex-col gap-3 p-5">
      {Array.from({ length: 7 }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </Panel>
  )
}
