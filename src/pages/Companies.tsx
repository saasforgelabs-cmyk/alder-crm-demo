import { Building2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useId, useMemo, useState, type FormEvent } from 'react'
import SearchInput from '../components/SearchInput'
import { useToast } from '../components/Toast'
import { Button, ConfirmDialog, Drawer, EmptyState, Field, IconButton, Input, Monogram, Panel, Select, Skeleton } from '../components/ui'
import { money } from '../lib/format'
import { setParams, useRoute } from '../lib/router'
import { useData } from '../lib/store'
import { COMPANY_SIZES, isOpenStage, type Company, type CompanyInput } from '../lib/types'

export default function CompaniesPage() {
  const { params } = useRoute()
  const { status, companies, contacts, deals, deleteCompany } = useData()
  const toast = useToast()
  const q = params.get('q') ?? ''
  const [editingState, setEditing] = useState<Company | 'new' | null>(null)
  // Deep link from the deal form: #/companies?new=1
  const editing = params.get('new') === '1' ? 'new' : editingState
  const closeEditor = () => {
    setEditing(null)
    if (params.get('new')) setParams({ new: null })
  }
  const [removing, setRemoving] = useState<Company | null>(null)
  const [busy, setBusy] = useState(false)

  const stats = useMemo(() => {
    const map = new Map<string, { deals: number; pipeline: number; won: number; contacts: number }>()
    for (const c of companies) map.set(c.id, { deals: 0, pipeline: 0, won: 0, contacts: 0 })
    for (const d of deals) {
      const s = d.company_id ? map.get(d.company_id) : undefined
      if (!s) continue
      s.deals += 1
      if (isOpenStage(d.stage)) s.pipeline += d.value
      if (d.stage === 'won') s.won += d.value
    }
    for (const c of contacts) {
      const s = c.company_id ? map.get(c.company_id) : undefined
      if (s) s.contacts += 1
    }
    return map
  }, [companies, deals, contacts])

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return companies
    return companies.filter((c) => [c.name, c.domain, c.industry].some((v) => v?.toLowerCase().includes(term)))
  }, [companies, q])

  async function onDelete() {
    if (!removing) return
    setBusy(true)
    try {
      await deleteCompany(removing.id)
      toast.success(`${removing.name} deleted.`)
      setRemoving(null)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const loading = status !== 'ready'
  const rs = removing ? stats.get(removing.id) : undefined

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-ink">Companies</h1>
          {!loading && <span className="num text-sm text-muted">{q ? `${visible.length} of ${companies.length}` : companies.length}</span>}
        </div>
        <Button icon={<Plus aria-hidden="true" className="size-4" />} onClick={() => setEditing('new')}>
          New company
        </Button>
      </div>

      <SearchInput value={q} label="Filter companies by name, domain or industry" placeholder="Filter companies" />

      <Panel className="overflow-hidden">
        {loading ? (
          <div className="flex flex-col gap-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <EmptyState
            icon={<Building2 className="size-6" aria-hidden="true" />}
            title="No companies yet"
            body="Companies hold your contacts and deals. Add the first account you sell to."
            action={<Button onClick={() => setEditing('new')}>New company</Button>}
          />
        ) : visible.length === 0 ? (
          <EmptyState title={`No companies match “${q}”`} action={<Button onClick={() => setParams({ q: null })}>Clear search</Button>} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-rule bg-thead text-left text-[0.8125rem] whitespace-nowrap text-muted">
                  <th scope="col" className="py-3 pr-3 pl-4 font-medium sm:pl-5">Company</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Industry</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium xl:table-cell">Size</th>
                  <th scope="col" className="hidden px-3 py-3 text-right font-medium md:table-cell">Contacts</th>
                  <th scope="col" className="hidden px-3 py-3 text-right font-medium sm:table-cell">Deals</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Open pipeline</th>
                  <th scope="col" className="hidden px-3 py-3 text-right font-medium lg:table-cell">Won</th>
                  <th scope="col" className="py-3 pr-3 pl-1 sm:pr-4">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((c) => {
                  const s = stats.get(c.id)!
                  return (
                    <tr key={c.id} className="group border-b border-rule transition-colors duration-(--dur-micro) last:border-b-0 hover:bg-thead">
                      <td className="max-w-0 py-3.5 pr-3 pl-4 sm:pl-5 md:w-[28%]">
                        <div className="flex min-w-0 items-center gap-3">
                        <Monogram name={c.name} />
                        <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setEditing(c)}
                          className="block max-w-full truncate text-left font-medium text-ink hover:underline hover:underline-offset-4"
                        >
                          {c.name}
                        </button>
                        <span className="block truncate text-[0.8125rem] text-muted">
                          {c.domain ?? 'No domain'}
                          <span className="sm:hidden">, {s.deals} {s.deals === 1 ? 'deal' : 'deals'}</span>
                        </span>
                        </div>
                        </div>
                      </td>
                      <td className="hidden px-3 py-3 whitespace-nowrap text-ink-2 lg:table-cell">{c.industry ?? 'Not set'}</td>
                      <td className="num hidden px-3 py-3 whitespace-nowrap text-ink-2 xl:table-cell">{c.size ?? 'Not set'}</td>
                      <td className="num hidden px-3 py-3 text-right text-ink-2 md:table-cell">{s.contacts}</td>
                      <td className="num hidden px-3 py-3 text-right text-ink-2 sm:table-cell">{s.deals}</td>
                      <td className="num px-3 py-3 text-right whitespace-nowrap text-ink">{money(s.pipeline)}</td>
                      <td className="num hidden px-3 py-3 text-right whitespace-nowrap text-ink-2 lg:table-cell">{money(s.won)}</td>
                      <td className="py-2 pr-2 pl-1 sm:pr-3">
                        <div className="flex justify-end gap-0.5 transition-opacity duration-(--dur-micro) lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                          <IconButton label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
                            <Pencil aria-hidden="true" className="size-4" />
                          </IconButton>
                          <IconButton label={`Delete ${c.name}`} onClick={() => setRemoving(c)} className="hover:bg-error-soft hover:text-error">
                            <Trash2 aria-hidden="true" className="size-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {editing && <CompanyForm key={editing === 'new' ? 'new' : editing.id} company={editing === 'new' ? undefined : editing} onClose={closeEditor} />}

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Delete ${removing?.name ?? 'company'}?`}
        body={
          rs && (rs.deals || rs.contacts) ? (
            <>
              This also deletes its {rs.deals} {rs.deals === 1 ? 'deal' : 'deals'} (with their activity) and {rs.contacts}{' '}
              {rs.contacts === 1 ? 'contact' : 'contacts'}. This cannot be undone.
            </>
          ) : (
            'This cannot be undone.'
          )
        }
        confirmLabel="Delete company"
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={onDelete}
      />
    </div>
  )
}

const DOMAIN_RE = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i

function CompanyForm({ company, onClose }: { company?: Company; onClose: () => void }) {
  const { createCompany, updateCompany } = useData()
  const toast = useToast()
  const id = useId()
  const [form, setForm] = useState({
    name: company?.name ?? '',
    domain: company?.domain ?? '',
    industry: company?.industry ?? '',
    size: company?.size ?? '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const cleanDomain = form.domain.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()
  const errors: { name?: string; domain?: string } = {}
  if (!form.name.trim()) errors.name = 'Enter the company name.'
  if (cleanDomain && !DOMAIN_RE.test(cleanDomain)) errors.domain = 'Use a domain like acme.com.'
  const shown = submitted ? errors : {}

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    if (errors.name || errors.domain) {
      document.getElementById(`${id}-${errors.name ? 'name' : 'domain'}`)?.focus()
      return
    }
    const input: CompanyInput = {
      name: form.name.trim(),
      domain: cleanDomain || null,
      industry: form.industry.trim() || null,
      size: form.size || null,
    }
    setSaving(true)
    try {
      if (company) {
        await updateCompany(company.id, input)
        toast.success(`${input.name} saved.`)
      } else {
        await createCompany(input)
        toast.success(`${input.name} added.`)
      }
      onClose()
    } catch (err) {
      toast.error((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Drawer open onClose={onClose} title={company ? `Edit ${company.name}` : 'New company'} description={company ? undefined : 'An account you sell to.'}>
      <form noValidate onSubmit={onSubmit} className="flex min-h-full flex-col">
        <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
          <Field label="Company name" htmlFor={`${id}-name`} error={shown.name}>
            <Input
              id={`${id}-name`}
              name="name"
              autoComplete="organization"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              aria-invalid={Boolean(shown.name)}
              placeholder="Northstar Freight"
              data-autofocus
            />
          </Field>
          <Field label="Domain" htmlFor={`${id}-domain`} error={shown.domain}>
            <Input
              id={`${id}-domain`}
              name="domain"
              inputMode="url"
              autoComplete="off"
              value={form.domain}
              onChange={(e) => setForm((f) => ({ ...f, domain: e.target.value }))}
              aria-invalid={Boolean(shown.domain)}
              placeholder="northstarfreight.com"
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Industry" htmlFor={`${id}-industry`}>
              <Input
                id={`${id}-industry`}
                name="industry"
                value={form.industry}
                onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                placeholder="Logistics"
              />
            </Field>
            <Field label="Employees" htmlFor={`${id}-size`}>
              <Select id={`${id}-size`} name="size" value={form.size} onChange={(e) => setForm((f) => ({ ...f, size: e.target.value }))}>
                <option value="">Not set</option>
                {COMPANY_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                {form.size && !COMPANY_SIZES.includes(form.size) && <option value={form.size}>{form.size}</option>}
              </Select>
            </Field>
          </div>
        </div>
        <div className="sticky bottom-0 mt-auto flex justify-end gap-2 border-t border-rule bg-surface px-5 py-3 sm:px-6">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={saving}>
            {company ? 'Save changes' : 'Add company'}
          </Button>
        </div>
      </form>
    </Drawer>
  )
}
