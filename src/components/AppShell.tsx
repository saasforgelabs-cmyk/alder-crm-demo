import {
  Building2,
  ChevronsLeft,
  CreditCard,
  ChevronsRight,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../lib/auth'
import { usePlan } from '../lib/plan'
import { isMac } from '../lib/platform'
import { useRoute, type Path } from '../lib/router'
import { useData } from '../lib/store'
import { cn } from '../lib/styles'
import { PlanPill, SidebarUsage } from './Billing'
import CommandPalette from './CommandPalette'
import { useToast } from './Toast'
import { Button, IconButton, LogoMark } from './ui'

type CountKey = 'deals' | 'companies' | 'contacts'
const NAV: { path: Path; label: string; icon: typeof LayoutDashboard; count?: CountKey }[] = [
  { path: '/overview', label: 'Overview', icon: LayoutDashboard },
  { path: '/deals', label: 'Deals', icon: Handshake, count: 'deals' },
  { path: '/companies', label: 'Companies', icon: Building2, count: 'companies' },
  { path: '/contacts', label: 'Contacts', icon: Users, count: 'contacts' },
  { path: '/billing', label: 'Billing', icon: CreditCard },
  { path: '/settings', label: 'Settings', icon: Settings },
]

const COLLAPSE_KEY = 'alder:sidebar-collapsed'
const DEMO_EMAIL = 'demo@aldercrm.dev'

export default function AppShell({ children }: { children: ReactNode }) {
  const { path } = useRoute()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
  }, [collapsed])

  // Ctrl+K / Cmd+K toggles the palette; "/" opens it when not typing.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = (e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      } else if (e.key === '/' && !typing && !document.querySelector('[aria-modal="true"]')) {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const closeMobile = useCallback(() => setMobileOpen(false), [])

  return (
    <div className="flex min-h-dvh bg-paper">
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-rule bg-sidebar lg:flex',
          collapsed ? 'w-[4.25rem]' : 'w-[15.5rem]',
        )}
      >
        <SidebarContent collapsed={collapsed} current={path} />
        <div className={cn('px-3 pb-3', collapsed && 'flex justify-center px-2')}>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className={cn(
              'flex h-8 items-center gap-2.5 rounded-md text-[0.8125rem] text-muted transition-colors duration-(--dur-micro) hover:bg-well hover:text-ink',
              collapsed ? 'w-9 justify-center' : 'w-full px-2.5',
            )}
          >
            {collapsed ? (
              <ChevronsRight aria-hidden="true" className="size-4" />
            ) : (
              <>
                <ChevronsLeft aria-hidden="true" className="size-4" />
                Collapse
              </>
            )}
          </button>
        </div>
      </aside>

      {mobileOpen && <MobileSidebar current={path} onClose={closeMobile} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMenu={() => setMobileOpen(true)} onOpenPalette={() => setPaletteOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-6 py-7 lg:px-8 lg:py-8">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}

function WorkspaceHeader({ collapsed }: { collapsed: boolean }) {
  const { user } = useAuth()
  const { plan } = usePlan()
  const demo = user?.email === DEMO_EMAIL
  return (
    <div className={cn('flex h-16 shrink-0 items-center gap-2.5 border-b border-rule px-4', collapsed && 'justify-center px-0')}>
      <LogoMark className="size-8" />
      {!collapsed && (
        <div className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] leading-5 font-semibold tracking-tight text-ink">Alder</span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
            <span className="truncate text-xs text-muted">{demo ? 'Demo workspace' : 'Private workspace'}</span>
            <PlanPill plan={plan} />
          </span>
        </div>
      )}
    </div>
  )
}

function SidebarContent({ collapsed, current, onNavigate }: { collapsed: boolean; current: Path; onNavigate?: () => void }) {
  const { user, signOut } = useAuth()
  const { status, deals, companies, contacts } = useData()
  const toast = useToast()
  const email = user?.email ?? ''
  const counts: Record<CountKey, number> = { deals: deals.length, companies: companies.length, contacts: contacts.length }

  return (
    <>
      <WorkspaceHeader collapsed={collapsed} />
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-3">
        <ul className="flex flex-col gap-0.5">
          {NAV.map(({ path, label, icon: Icon, count }) => {
            const active = current === path
            return (
              <li key={path}>
                <a
                  href={`#${path}`}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  className={cn(
                    'flex h-9 items-center gap-2.5 rounded-lg border text-sm transition-colors duration-(--dur-micro)',
                    collapsed ? 'justify-center' : 'px-2.5',
                    active
                      ? 'border-rule bg-surface font-medium text-ink shadow-pill'
                      : 'border-transparent text-ink-2 hover:bg-well hover:text-ink',
                  )}
                >
                  <Icon aria-hidden="true" className={cn('size-4 shrink-0', active ? 'text-accent' : 'text-muted')} />
                  {collapsed ? (
                    <span className="sr-only">{label}</span>
                  ) : (
                    <>
                      <span className="flex-1">{label}</span>
                      {count && status === 'ready' && (
                        <span
                          className={cn(
                            'num inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.6875rem]',
                            active ? 'bg-well text-ink-2' : 'text-muted',
                          )}
                        >
                          {counts[count]}
                          <span className="sr-only"> {label.toLowerCase()}</span>
                        </span>
                      )}
                    </>
                  )}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>
      {!collapsed && status === 'ready' && <SidebarUsage />}
      <div
        className={cn(
          'mx-3 mb-2 flex items-center gap-2.5 rounded-lg border border-rule bg-surface p-2 shadow-card',
          collapsed && 'mx-2 flex-col border-transparent bg-transparent p-1 shadow-none',
        )}
      >
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-well-2 text-xs font-semibold text-ink-2">
          {email.slice(0, 1).toUpperCase() || 'A'}
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.8125rem] font-medium text-ink" title={email}>
              {email}
            </p>
            <p className="text-xs text-muted">Signed in</p>
          </div>
        )}
        <IconButton label="Sign out" className="size-8" onClick={() => signOut().catch(() => toast.error('Sign out failed. Try again.'))}>
          <LogOut aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
    </>
  )
}

function MobileSidebar({ current, onClose }: { current: Path; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.querySelector<HTMLElement>('a[aria-current="page"], a')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 animate-fade-in bg-overlay backdrop-blur-[3px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        className="absolute inset-y-0 left-0 flex w-[17rem] max-w-[calc(100%-4rem)] animate-sheet-in flex-col border-r border-rule bg-sidebar shadow-overlay"
      >
        <SidebarContent collapsed={false} current={current} onNavigate={onClose} />
        <IconButton label="Close navigation" onClick={onClose} className="absolute top-3.5 -right-12 bg-surface text-ink shadow-card hover:bg-surface">
          <X aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
    </div>
  )
}

function TopBar({ onOpenMenu, onOpenPalette }: { onOpenMenu: () => void; onOpenPalette: () => void }) {
  const { openNewDeal } = usePlan()
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-6 lg:px-8">
        <IconButton label="Open navigation" onClick={onOpenMenu} className="-ml-2 lg:hidden">
          <Menu aria-hidden="true" className="size-5" />
        </IconButton>
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Search or run a command"
          aria-haspopup="dialog"
          className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-rule bg-surface px-3 text-left text-sm text-faint shadow-card transition-colors duration-(--dur-micro) hover:border-rule-strong hover:text-muted sm:max-w-md"
        >
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted" />
          <span className="min-w-0 flex-1 truncate">
            Search<span className="max-sm:hidden"> or jump to…</span>
          </span>
          <kbd className="hidden shrink-0 items-center gap-0.5 rounded-md border border-rule bg-well px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted sm:inline-flex">
            {isMac ? '⌘' : 'Ctrl'} K
          </kbd>
        </button>
        <div className="ml-auto flex items-center">
          <Button
            variant="primary"
            icon={<Plus aria-hidden="true" className="size-4" />}
            onClick={openNewDeal}
            aria-label="New deal"
            className="max-sm:w-9 max-sm:px-0"
          >
            <span className="max-sm:sr-only">New deal</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
