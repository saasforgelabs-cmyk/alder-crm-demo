import {
  ArrowRight,
  Building2,
  CornerDownLeft,
  CreditCard,
  Download,
  Handshake,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  Users,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { companyNames, exportDealsCSV, filterDeals, readDealQuery } from '../lib/deals'
import { money } from '../lib/format'
import { navigate, setParams, useRoute, type Path } from '../lib/router'
import { usePlan } from '../lib/plan'
import { useData } from '../lib/store'
import { cn } from '../lib/styles'
import { ProBadge } from './Billing'
import { useToast } from './Toast'
import { Monogram, StageBadge } from './ui'

type Item = {
  id: string
  group: 'Actions' | 'Deals' | 'Companies' | 'Contacts'
  label: string
  meta?: string
  icon: ReactNode
  trailing?: ReactNode
  keywords?: string
  run: () => void
}

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return <Palette onClose={onClose} />
}

function Palette({ onClose }: { onClose: () => void }) {
  const { deals, companies, contacts } = useData()
  const { openNewDeal, guardExport, canExport } = usePlan()
  const { path, params } = useRoute()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => {
      document.body.style.overflow = prevOverflow
      previous?.focus?.({ preventScroll: true })
    }
  }, [])

  const items = useMemo<Item[]>(() => {
    const names = companyNames(companies)
    const go = (to: Path) => () => navigate(to)
    const actions: Item[] = [
      { id: 'new-deal', group: 'Actions', label: 'New deal', icon: <Plus className="size-4" />, keywords: 'create add opportunity', run: openNewDeal },
      { id: 'go-overview', group: 'Actions', label: 'Go to Overview', icon: <LayoutDashboard className="size-4" />, keywords: 'home dashboard kpi', run: go('/overview') },
      { id: 'go-deals', group: 'Actions', label: 'Go to Deals', icon: <Handshake className="size-4" />, keywords: 'pipeline board kanban table', run: go('/deals') },
      { id: 'go-companies', group: 'Actions', label: 'Go to Companies', icon: <Building2 className="size-4" />, keywords: 'accounts', run: go('/companies') },
      { id: 'go-contacts', group: 'Actions', label: 'Go to Contacts', icon: <Users className="size-4" />, keywords: 'people', run: go('/contacts') },
      { id: 'go-billing', group: 'Actions', label: 'Go to Billing', icon: <CreditCard className="size-4" />, keywords: 'plan upgrade pro starter subscription', run: go('/billing') },
      { id: 'go-settings', group: 'Actions', label: 'Go to Settings', icon: <Settings className="size-4" />, keywords: 'account reset sign out', run: go('/settings') },
      {
        id: 'export',
        group: 'Actions',
        label: path === '/deals' ? 'Export visible deals as CSV' : 'Export all deals as CSV',
        icon: <Download className="size-4" />,
        keywords: 'download csv spreadsheet',
        trailing: canExport ? undefined : <ProBadge />,
        run: () => {
          if (!guardExport()) return
          const query = path === '/deals' ? readDealQuery(params) : { stage: 'all' as const, q: '', sortKey: 'updated' as const, sortDir: 'desc' as const }
          const rows = filterDeals(deals, names, query)
          if (!rows.length) return toast.info('No deals to export.')
          const n = exportDealsCSV(rows, names, query.stage)
          toast.success(`Exported ${n} ${n === 1 ? 'deal' : 'deals'} to CSV.`)
        },
      },
    ]

    const term = q.trim().toLowerCase()
    const match = (...vals: (string | null | undefined)[]) => !term || vals.some((v) => v?.toLowerCase().includes(term))

    const dealItems: Item[] = [...deals]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .filter((d) => match(d.title, d.company_id ? names.get(d.company_id) : ''))
      .slice(0, term ? 6 : 4)
      .map((d) => {
        const company = d.company_id ? names.get(d.company_id) : undefined
        return {
          id: `deal-${d.id}`,
          group: 'Deals',
          label: d.title,
          meta: `${company ?? 'No company'}, ${money(d.value)}`,
          icon: <Monogram name={company ?? d.title} size="sm" />,
          trailing: <StageBadge stage={d.stage} />,
          run: () => setParams({ deal: d.id }, { replace: false }),
        }
      })

    const companyItems: Item[] = term
      ? companies
          .filter((c) => match(c.name, c.domain, c.industry))
          .slice(0, 5)
          .map((c) => ({
            id: `company-${c.id}`,
            group: 'Companies',
            label: c.name,
            meta: c.domain ?? c.industry ?? undefined,
            icon: <Monogram name={c.name} size="sm" />,
            run: () => navigate('/companies', { q: c.name }),
          }))
      : []

    const contactItems: Item[] = term
      ? contacts
          .filter((c) => match(c.name, c.email, c.role))
          .slice(0, 5)
          .map((c) => {
            const company = c.company_id ? names.get(c.company_id) : undefined
            return {
              id: `contact-${c.id}`,
              group: 'Contacts',
              label: c.name,
              meta: [c.role, company].filter(Boolean).join(' at ') || c.email || undefined,
              icon: <Monogram name={c.name} size="sm" round />,
              run: () => navigate('/contacts', { q: c.name }),
            }
          })
      : []

    const actionItems = actions.filter((a) => match(a.label, a.keywords))
    // With a query, records come first; without one, actions lead.
    return term ? [...dealItems, ...companyItems, ...contactItems, ...actionItems] : [...actionItems, ...dealItems]
  }, [q, deals, companies, contacts, path, params, toast, openNewDeal, guardExport, canExport])

  const safeActive = Math.min(active, Math.max(items.length - 1, 0))

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${safeActive}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [safeActive])

  function choose(item: Item) {
    onClose()
    item.run()
  }

  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (items.length ? (Math.min(i, items.length - 1) + 1) % items.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (items.length ? (Math.min(i, items.length - 1) - 1 + items.length) % items.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (items[safeActive]) choose(items[safeActive])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      inputRef.current?.focus()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[min(12dvh,7rem)] sm:px-6" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 animate-fade-in bg-overlay backdrop-blur-[3px]" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative flex max-h-[min(34rem,80dvh)] w-full max-w-xl animate-pop-in flex-col overflow-hidden rounded-xl border border-rule bg-surface shadow-overlay"
      >
        <div className="flex items-center gap-3 border-b border-rule px-4">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={items[safeActive] ? `${listId}-${safeActive}` : undefined}
            aria-label="Search deals, companies, contacts and actions"
            placeholder="Search deals, companies, contacts, or type a command"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
            }}
            autoComplete="off"
            spellCheck={false}
            className="h-13 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint sm:text-[0.9375rem]"
          />
          <kbd className="hidden rounded-md border border-rule bg-well px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted sm:block">Esc</kbd>
        </div>

        <div ref={listRef} id={listId} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-ink">No results for “{q.trim()}”</p>
              <p className="mt-1 text-sm text-muted">Try a deal name, a company, a person, or “new deal”.</p>
            </div>
          ) : (
            items.map((item, i) => (
              <div key={item.id}>
                {(i === 0 || items[i - 1].group !== item.group) && (
                  <p className={cn('px-2.5 pb-1.5 text-xs font-medium text-muted', i > 0 ? 'pt-3' : 'pt-1.5')}>{item.group}</p>
                )}
                <div
                  id={`${listId}-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === safeActive}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(item)}
                  onMouseMove={() => i !== safeActive && setActive(i)}
                  className={cn(
                    'flex h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5',
                    i === safeActive ? 'bg-well text-ink' : 'text-ink-2',
                  )}
                >
                  <span className={cn('flex size-5 shrink-0 items-center justify-center', item.group === 'Actions' && 'text-muted')} aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">
                    <span className="font-medium text-ink">{item.label}</span>
                    {item.meta && <span className="ml-2 text-muted max-sm:hidden">{item.meta}</span>}
                  </span>
                  {item.trailing && <span className="max-sm:hidden">{item.trailing}</span>}
                  {i === safeActive &&
                    (item.group === 'Actions' ? (
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
                    ) : (
                      <CornerDownLeft aria-hidden="true" className="size-4 shrink-0 text-muted" />
                    ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-rule bg-thead px-4 py-2.5 text-xs text-muted max-sm:hidden">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            to navigate
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>Enter</Kbd>
            to open
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>Esc</Kbd>
            to close
          </span>
        </div>
      </div>
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-rule bg-surface px-1 font-mono text-[0.6875rem] text-muted shadow-pill">{children}</kbd>
}
