import { Trash2 } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { formatTimestamp, money, relativeTime } from '../lib/format'
import { usePlan } from '../lib/plan'
import { navigate, setParams, useRoute } from '../lib/router'
import { useData } from '../lib/store'
import {
  ACTIVITY_LABEL,
  LOGGABLE_ACTIVITIES,
  STAGES,
  STAGE_LABEL,
  STAGE_PROBABILITY,
  type ActivityType,
  type Deal,
  type DealInput,
  type Stage,
} from '../lib/types'
import { ACTIVITY_ICON } from './activityIcons'
import { useToast } from './Toast'
import { Button, ConfirmDialog, Drawer, Field, Input, Monogram, Select, StageBadge, Textarea } from './ui'
import { ACTIVITY_STYLE, cn } from '../lib/styles'

/** Mounted once in the shell; opens from `?deal=<id>` or `?deal=new` on any page. */
export default function DealDrawer() {
  const { params } = useRoute()
  const { deals, status } = useData()
  const dealParam = params.get('deal')
  const isNew = dealParam === 'new'
  const deal = dealParam && !isNew ? deals.find((d) => d.id === dealParam) : undefined

  useEffect(() => {
    if (status === 'ready' && dealParam && !isNew && !deal) setParams({ deal: null })
  }, [status, dealParam, isNew, deal])

  // A direct ?deal=new link on a full Starter workspace opens the upgrade modal instead.
  // The limit is read when the drawer opens, not after: saving the 10th deal must not trip it.
  const { atDealLimit, requestUpgrade } = usePlan()
  const limitRef = useRef(atDealLimit)
  useLayoutEffect(() => {
    limitRef.current = atDealLimit
  })
  useEffect(() => {
    if (!isNew || status !== 'ready' || !limitRef.current) return
    setParams({ deal: null })
    requestUpgrade('deal-limit')
  }, [isNew, status, requestUpgrade])

  if (status !== 'ready' || !dealParam || (!isNew && !deal)) return null
  return <DealPanel key={dealParam} deal={deal} />
}

interface FormState {
  title: string
  company_id: string
  value: string
  stage: Stage
  probability: string
  expected_close: string
  notes: string
}
type FormErrors = Partial<Record<keyof FormState, string>>

function toForm(deal?: Deal, defaultCompany = ''): FormState {
  return {
    title: deal?.title ?? '',
    company_id: deal?.company_id ?? defaultCompany,
    value: deal ? String(deal.value) : '',
    stage: deal?.stage ?? 'lead',
    probability: String(deal?.probability ?? STAGE_PROBABILITY.lead),
    expected_close: deal?.expected_close ?? '',
    notes: deal?.notes ?? '',
  }
}

function validate(f: FormState): FormErrors {
  const e: FormErrors = {}
  if (!f.title.trim()) e.title = 'Give the deal a name.'
  if (!f.company_id) e.company_id = 'Pick the company this deal is with.'
  const value = Number(f.value)
  if (f.value.trim() === '' || Number.isNaN(value)) e.value = 'Enter the deal value in dollars.'
  else if (value < 0) e.value = 'Value cannot be negative.'
  const p = Number(f.probability)
  if (f.probability.trim() === '' || Number.isNaN(p) || p < 0 || p > 100) e.probability = 'Use a number from 0 to 100.'
  return e
}

function toInput(f: FormState): DealInput {
  return {
    title: f.title.trim(),
    company_id: f.company_id || null,
    value: Math.round(Number(f.value) * 100) / 100,
    stage: f.stage,
    probability: Math.round(Number(f.probability)),
    expected_close: f.expected_close || null,
    notes: f.notes.trim() || null,
  }
}

function DealPanel({ deal }: { deal?: Deal }) {
  const { companies, activities, createDeal, updateDeal, deleteDeal } = useData()
  const toast = useToast()
  const isNew = !deal
  const initial = useMemo(() => toForm(deal, companies.length === 1 ? companies[0].id : ''), [deal, companies])
  const [form, setForm] = useState<FormState>(initial)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState<null | 'delete' | 'discard'>(null)
  const [deleting, setDeleting] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const id = useId()

  // Keep the form in step when the deal changes underneath (a board move, a save).
  const lastSynced = useRef(deal?.updated_at)
  useEffect(() => {
    if (deal && deal.updated_at !== lastSynced.current) {
      lastSynced.current = deal.updated_at
      setForm(toForm(deal))
    }
  }, [deal])

  const errors = validate(form)
  const shown = submitted ? errors : {}
  const dirty = (Object.keys(form) as (keyof FormState)[]).some((k) => form[k] !== initial[k])
  const companyName = companies.find((c) => c.id === (deal?.company_id ?? ''))?.name

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }))

  function requestClose() {
    if (dirty && !saving) setConfirm('discard')
    else setParams({ deal: null })
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    const keys = Object.keys(errors) as (keyof FormState)[]
    if (keys.length) {
      formRef.current?.querySelector<HTMLElement>(`[name="${keys[0]}"]`)?.focus()
      return
    }
    setSaving(true)
    try {
      const input = toInput(form)
      if (isNew) {
        const created = await createDeal(input)
        toast.success(`Deal “${created.title}” created.`)
        setParams({ deal: created.id })
      } else {
        const patch: Partial<DealInput> = {}
        const before = toInput(initial)
        for (const k of Object.keys(input) as (keyof DealInput)[]) {
          if (input[k] !== before[k]) (patch as Record<string, unknown>)[k] = input[k]
        }
        await updateDeal(deal.id, patch)
        toast.success(patch.stage ? `Moved to ${STAGE_LABEL[patch.stage]} and saved.` : 'Deal saved.')
        setSubmitted(false)
      }
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    if (!deal) return
    setDeleting(true)
    try {
      await deleteDeal(deal.id)
      toast.success(`Deal “${deal.title}” deleted.`)
      setConfirm(null)
      setParams({ deal: null })
    } catch (err) {
      toast.error((err as Error).message)
      setDeleting(false)
    }
  }

  const dealActivities = deal ? activities.filter((a) => a.deal_id === deal.id) : []

  return (
    <>
      <Drawer
        open
        onClose={requestClose}
        title={isNew ? 'New deal' : deal.title}
        badge={isNew ? undefined : <StageBadge stage={deal.stage} />}
        description={
          isNew ? (
            'Add an opportunity to your pipeline.'
          ) : (
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex min-w-0 items-center gap-2">
                <Monogram name={companyName ?? deal.title} size="sm" />
                <span className="truncate">{companyName ?? 'No company'}</span>
              </span>
              <span className="num text-ink-2">{money(deal.value)}</span>
              <span className="num text-muted">{deal.probability}% probability</span>
            </span>
          )
        }
      >
        <form ref={formRef} noValidate onSubmit={onSubmit} className="flex flex-col">
          <div className="grid grid-cols-1 gap-x-4 gap-y-4.5 px-5 py-5 sm:grid-cols-2 sm:px-6">
            <Field label="Deal name" htmlFor={`${id}-title`} error={shown.title} className="sm:col-span-2">
              <Input
                id={`${id}-title`}
                name="title"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="Dispatch platform rollout"
                aria-invalid={Boolean(shown.title)}
                data-autofocus={isNew || undefined}
              />
            </Field>

            <Field label="Company" htmlFor={`${id}-company`} error={shown.company_id} className="sm:col-span-2">
              {companies.length === 0 ? (
                <p className="rounded-md bg-well px-3 py-2 text-sm text-muted">
                  Add a company first.{' '}
                  <button
                    type="button"
                    className="font-medium text-accent underline underline-offset-4"
                    onClick={() => navigate('/companies', { new: '1' })}
                  >
                    New company
                  </button>
                </p>
              ) : (
                <Select
                  id={`${id}-company`}
                  name="company_id"
                  value={form.company_id}
                  onChange={(e) => set('company_id', e.target.value)}
                  aria-invalid={Boolean(shown.company_id)}
                >
                  <option value="">Select a company</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Field label="Value (USD)" htmlFor={`${id}-value`} error={shown.value}>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">$</span>
                <Input
                  id={`${id}-value`}
                  name="value"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="100"
                  value={form.value}
                  onChange={(e) => set('value', e.target.value)}
                  placeholder="25000"
                  className="num pl-7"
                  aria-invalid={Boolean(shown.value)}
                />
              </div>
            </Field>

            <Field label="Stage" htmlFor={`${id}-stage`}>
              <Select
                id={`${id}-stage`}
                name="stage"
                value={form.stage}
                onChange={(e) => {
                  const stage = e.target.value as Stage
                  setForm((f) => ({ ...f, stage, probability: String(STAGE_PROBABILITY[stage]) }))
                }}
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_LABEL[s]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Probability" htmlFor={`${id}-probability`} error={shown.probability}>
              <div className="relative">
                <Input
                  id={`${id}-probability`}
                  name="probability"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  step={5}
                  value={form.probability}
                  onChange={(e) => set('probability', e.target.value)}
                  className="num pr-8"
                  aria-invalid={Boolean(shown.probability)}
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">%</span>
              </div>
            </Field>

            <Field label="Expected close" htmlFor={`${id}-close`}>
              <Input
                id={`${id}-close`}
                name="expected_close"
                type="date"
                value={form.expected_close}
                onChange={(e) => set('expected_close', e.target.value)}
                className="num"
              />
            </Field>

            <Field label="Notes" htmlFor={`${id}-notes`} className="sm:col-span-2">
              <Textarea
                id={`${id}-notes`}
                name="notes"
                rows={4}
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                placeholder="Who is involved, what they need, what happens next."
              />
            </Field>
          </div>

          <div className="sticky bottom-0 z-10 flex items-center gap-2 border-y border-rule bg-surface px-5 py-3 sm:px-6">
            {!isNew && (
              <Button
                variant="ghost"
                className="-ml-2 text-error hover:bg-error-soft hover:text-error"
                icon={<Trash2 aria-hidden="true" className="size-4" />}
                onClick={() => setConfirm('delete')}
              >
                Delete
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2">
              <Button onClick={requestClose}>{isNew ? 'Cancel' : 'Close'}</Button>
              <Button type="submit" variant="primary" loading={saving} disabled={!isNew && !dirty}>
                {isNew ? 'Create deal' : 'Save changes'}
              </Button>
            </div>
          </div>
        </form>

        {!isNew && <ActivitySection dealId={deal.id} items={dealActivities} />}
      </Drawer>

      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this deal?"
        body={
          <>
            “{deal?.title}” and its {dealActivities.length} activity {dealActivities.length === 1 ? 'entry' : 'entries'} will be removed
            for good.
          </>
        }
        confirmLabel="Delete deal"
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={onDelete}
      />
      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard unsaved changes?"
        body="Your edits to this deal have not been saved."
        confirmLabel="Discard"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null)
          setParams({ deal: null })
        }}
      />
    </>
  )
}

function ActivitySection({ dealId, items }: { dealId: string; items: { id: string; type: ActivityType; content: string; created_at: string }[] }) {
  const { addActivity } = useData()
  const toast = useToast()
  const [type, setType] = useState<Exclude<ActivityType, 'stage_change'>>('note')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const id = useId()

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!content.trim()) {
      setError(`Write what happened on this ${ACTIVITY_LABEL[type].toLowerCase()}.`)
      return
    }
    setSaving(true)
    setError(null)
    try {
      await addActivity(dealId, type, content.trim())
      setContent('')
      toast.success(`${ACTIVITY_LABEL[type]} logged.`)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby={`${id}-h`} className="px-5 py-5 sm:px-6">
      <h3 id={`${id}-h`} className="text-sm font-semibold text-ink">
        Activity
      </h3>

      <form onSubmit={onSubmit} noValidate className="mt-3 rounded-xl border border-rule bg-thead p-3">
        <div role="radiogroup" aria-label="Activity type" className="flex flex-wrap gap-1">
          {LOGGABLE_ACTIVITIES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md pr-2.5 pl-1.5 text-sm transition-colors duration-(--dur-micro)',
                type === t ? 'bg-surface font-medium text-ink shadow-pill ring-1 ring-rule' : 'text-muted hover:bg-well hover:text-ink',
              )}
            >
              <span className={cn('flex size-5 items-center justify-center rounded', type === t ? ACTIVITY_STYLE[t] : '')}>{ACTIVITY_ICON[t]}</span>
              {ACTIVITY_LABEL[t]}
            </button>
          ))}
        </div>
        <label htmlFor={`${id}-content`} className="sr-only">
          Activity details
        </label>
        <Textarea
          id={`${id}-content`}
          name="content"
          rows={3}
          value={content}
          onChange={(e) => {
            setContent(e.target.value)
            if (error) setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit()
          }}
          placeholder={
            type === 'call'
              ? 'Who you spoke to and what was agreed'
              : type === 'email'
                ? 'What you sent or received'
                : type === 'meeting'
                  ? 'Who attended and the outcome'
                  : 'Anything worth remembering about this deal'
          }
          aria-invalid={Boolean(error)}
          className="mt-2 min-h-20"
        />
        <div className="mt-2 flex min-h-8 items-center justify-between gap-3">
          <p className={cn('text-[0.8125rem]', error ? 'text-error' : 'text-muted max-sm:hidden')}>
            {error ?? 'Ctrl + Enter to log'}
          </p>
          <Button type="submit" size="sm" loading={saving} className="ml-auto">
            Log {ACTIVITY_LABEL[type].toLowerCase()}
          </Button>
        </div>
      </form>

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No activity yet. Calls, emails, meetings and stage moves will appear here.</p>
      ) : (
        <ol className="relative mt-5 flex flex-col gap-3">
          <span aria-hidden="true" className="absolute top-4 bottom-4 left-4 w-px bg-rule" />
          {items.map((a) => (
            <li key={a.id} className="relative flex gap-3">
              <span className={cn('relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-lg ring-4 ring-surface', ACTIVITY_STYLE[a.type])}>
                {ACTIVITY_ICON[a.type]}
              </span>
              <div className="min-w-0 flex-1 rounded-xl border border-rule bg-surface px-3.5 py-2.5 shadow-card">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-ink">{ACTIVITY_LABEL[a.type]}</span>
                  <time dateTime={a.created_at} title={formatTimestamp(a.created_at)} className="num shrink-0 text-xs text-muted">
                    {relativeTime(a.created_at)}
                  </time>
                </div>
                <p className="mt-1 text-sm break-words whitespace-pre-line text-ink-2">{a.content}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
