import { Activity as ActivityIcon, Building2, Handshake, LogOut, RotateCcw, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useToast } from '../components/Toast'
import { Button, ConfirmDialog, Panel, Skeleton } from '../components/ui'
import { useAuth } from '../lib/auth'
import { formatTimestamp } from '../lib/format'
import { useData } from '../lib/store'
import { cn } from '../lib/styles'

function CardHeader({ title, body, aside }: { title: string; body?: string; aside?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-rule px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h2 className="text-[0.9375rem] font-semibold text-ink">{title}</h2>
        {body && <p className="mt-0.5 text-[0.8125rem] text-muted">{body}</p>}
      </div>
      {aside}
    </header>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-4 sm:px-6">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 text-sm text-ink">{children}</dd>
    </div>
  )
}

export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const { status, companies, contacts, deals, activities, resetWorkspace } = useData()
  const toast = useToast()
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const demo = user?.email === 'demo@aldercrm.dev'

  async function onReset() {
    setResetting(true)
    try {
      await resetWorkspace()
      toast.success('Sample data restored: 6 companies, 8 contacts, 9 deals.')
      setConfirmReset(false)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setResetting(false)
    }
  }

  async function onSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } catch {
      toast.error('Sign out failed. Try again.')
      setSigningOut(false)
    }
  }

  const loading = status === 'loading'
  const counts: { label: string; n: number; icon: ReactNode }[] = [
    { label: 'Companies', n: companies.length, icon: <Building2 className="size-4" /> },
    { label: 'Contacts', n: contacts.length, icon: <Users className="size-4" /> },
    { label: 'Deals', n: deals.length, icon: <Handshake className="size-4" /> },
    { label: 'Activities', n: activities.length, icon: <ActivityIcon className="size-4" /> },
  ]

  const connection =
    status === 'ready'
      ? { label: 'Connected to Supabase', dot: 'bg-success', text: 'text-success', ring: 'border-success/25 bg-success-soft' }
      : status === 'error'
        ? { label: 'Connection error', dot: 'bg-error', text: 'text-error', ring: 'border-error/25 bg-error-soft' }
        : { label: 'Connecting', dot: 'bg-faint', text: 'text-muted', ring: 'border-rule bg-well' }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-[1.375rem] font-semibold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-muted">Your account, this workspace’s data and your session. Plans live under Billing.</p>
      </div>

      <Panel>
        <CardHeader
          title="Account and workspace"
          aside={
            <span
              className={cn(
                'inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-medium',
                demo ? 'border-accent-line bg-accent-soft text-accent' : 'border-rule bg-thead text-ink-2',
              )}
            >
              {demo ? 'Demo workspace' : 'Private workspace'}
            </span>
          }
        />
        <dl className="divide-y divide-rule">
          <Row label="Signed in as">
            <span className="break-all font-medium">{user?.email}</span>
          </Row>
          <Row label="Visibility">
            {demo ? 'Shared with everyone who opens the live demo' : 'Only visible to this account (row-level security)'}
          </Row>
          {user?.last_sign_in_at && (
            <Row label="Last sign-in">
              <span className="num text-ink-2">{formatTimestamp(user.last_sign_in_at)}</span>
            </Row>
          )}
        </dl>
      </Panel>

      <Panel className="overflow-hidden">
        <CardHeader
          title="Database records"
          body="Live counts of the rows this account can read."
          aside={
            <span className={cn('inline-flex h-6 items-center gap-2 rounded-full border px-2.5 text-xs font-medium', connection.ring, connection.text)} role="status">
              <span aria-hidden="true" className={cn('size-1.5 rounded-full', connection.dot)} />
              {connection.label}
            </span>
          }
        />
        <dl className="grid grid-cols-2 gap-px bg-rule sm:grid-cols-4">
          {counts.map(({ label, n, icon }) => (
            <div key={label} className="flex flex-col gap-2 bg-surface px-5 py-4 sm:px-6">
              <dt className="flex items-center gap-2 text-sm text-muted">
                <span aria-hidden="true" className="text-faint">
                  {icon}
                </span>
                {label}
              </dt>
              <dd className="num text-2xl font-semibold tracking-tight text-ink">{loading ? <Skeleton className="h-8 w-12" /> : n}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Panel className="flex flex-col">
          <CardHeader title="Sample data" body="Start the walkthrough again from a clean slate." />
          <div className="flex flex-1 flex-col justify-between gap-4 px-5 py-4 sm:px-6">
            <p className="text-sm text-ink-2">
              Deletes every company, contact, deal and activity in this workspace, then restores the sample set of 6 companies, 8 contacts
              and 9 deals.
            </p>
            <Button icon={<RotateCcw aria-hidden="true" className="size-4" />} onClick={() => setConfirmReset(true)} disabled={status !== 'ready'} className="self-start">
              Reset sample data
            </Button>
          </div>
        </Panel>

        <Panel className="flex flex-col">
          <CardHeader title="Session" body="Signed in on this device." />
          <div className="flex flex-1 flex-col justify-between gap-4 px-5 py-4 sm:px-6">
            <p className="text-sm text-ink-2">Signing out ends this session and returns you to the sign-in page. Your data stays in Supabase.</p>
            <Button icon={<LogOut aria-hidden="true" className="size-4" />} onClick={onSignOut} loading={signingOut} className="self-start">
              Sign out
            </Button>
          </div>
        </Panel>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset to sample data?"
        body={
          <>
            This deletes <span className="num">{companies.length}</span> companies, <span className="num">{contacts.length}</span> contacts,{' '}
            <span className="num">{deals.length}</span> deals and their activity, then loads fresh sample records.
          </>
        }
        confirmLabel="Reset data"
        loading={resetting}
        onCancel={() => setConfirmReset(false)}
        onConfirm={onReset}
      />
    </div>
  )
}

