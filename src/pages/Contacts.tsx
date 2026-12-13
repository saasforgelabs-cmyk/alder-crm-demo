import { Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useId, useMemo, useState, type FormEvent } from 'react'
import SearchInput from '../components/SearchInput'
import { useToast } from '../components/Toast'
import { Button, ConfirmDialog, Drawer, EmptyState, Field, IconButton, Input, Monogram, Panel, Select, Skeleton } from '../components/ui'
import { navigate, setParams, useRoute } from '../lib/router'
import { useData } from '../lib/store'
import type { Contact, ContactInput } from '../lib/types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function ContactsPage() {
  const { params } = useRoute()
  const { status, contacts, companies, deleteContact } = useData()
  const toast = useToast()
  const q = params.get('q') ?? ''
  const [editing, setEditing] = useState<Contact | 'new' | null>(null)
  const [removing, setRemoving] = useState<Contact | null>(null)
  const [busy, setBusy] = useState(false)

  const companyName = useMemo(() => new Map(companies.map((c) => [c.id, c.name])), [companies])

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return contacts
    return contacts.filter((c) =>
      [c.name, c.email, c.role, c.phone, c.company_id ? companyName.get(c.company_id) : ''].some((v) => v?.toLowerCase().includes(term)),
    )
  }, [contacts, q, companyName])

  async function onDelete() {
    if (!removing) return
    setBusy(true)
    try {
      await deleteContact(removing.id)
      toast.success(`${removing.name} deleted.`)
      setRemoving(null)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const loading = status !== 'ready'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-ink">Contacts</h1>
          {!loading && <span className="num text-sm text-muted">{q ? `${visible.length} of ${contacts.length}` : contacts.length}</span>}
        </div>
        <Button icon={<Plus aria-hidden="true" className="size-4" />} onClick={() => setEditing('new')}>
          New contact
        </Button>
      </div>

      <SearchInput value={q} label="Filter contacts by name, email, role or company" placeholder="Filter contacts" />

      <Panel className="overflow-hidden">
        {loading ? (
          <div className="flex flex-col gap-3 p-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <EmptyState
            icon={<Users className="size-6" aria-hidden="true" />}
            title="No contacts yet"
            body="Add the people you talk to at each account."
            action={<Button onClick={() => setEditing('new')}>New contact</Button>}
          />
        ) : visible.length === 0 ? (
          <EmptyState title={`No contacts match “${q}”`} action={<Button onClick={() => setParams({ q: null })}>Clear search</Button>} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-rule bg-thead text-left text-[0.8125rem] whitespace-nowrap text-muted">
                  <th scope="col" className="py-3 pr-3 pl-4 font-medium sm:pl-5">Name</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Company</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Email</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium xl:table-cell">Phone</th>
                  <th scope="col" className="py-3 pr-3 pl-1 sm:pr-4">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((c) => {
                  const company = c.company_id ? companyName.get(c.company_id) : undefined
                  return (
                    <tr key={c.id} onClick={() => setEditing(c)} className="group cursor-pointer border-b border-rule transition-colors duration-(--dur-micro) last:border-b-0 hover:bg-thead">
                      <td className="w-full max-w-0 py-3.5 pr-3 pl-4 sm:pl-5 md:w-[30%]">
                        <div className="flex items-center gap-3">
                          <Monogram name={c.name} round />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setEditing(c)
                              }}
                              className="block max-w-full truncate text-left font-medium text-ink hover:underline hover:underline-offset-4"
                            >
                              {c.name}
                            </button>
                            <span className="block truncate text-[0.8125rem] text-muted">
                              {c.role ?? 'No role'}
                              <span className="md:hidden">{company ? `, ${company}` : ''}</span>
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="hidden max-w-0 px-3 py-3 md:table-cell xl:max-w-none xl:whitespace-nowrap">
                        {company ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate('/companies', { q: company })
                            }}
                            className="flex max-w-full min-w-0 items-center gap-2.5 text-left text-ink-2 hover:text-ink"
                          >
                            <Monogram name={company} size="sm" />
                            <span className="truncate hover:underline hover:underline-offset-4">{company}</span>
                          </button>
                        ) : (
                          <span className="text-muted">No company</span>
                        )}
                      </td>
                      <td className="hidden px-3 py-3 lg:table-cell">
                        {c.email ? (
                          <span className="block max-w-[19rem] truncate text-ink-2 2xl:max-w-none">{c.email}</span>
                        ) : (
                          <span className="text-muted">No email</span>
                        )}
                      </td>
                      <td className="num hidden px-3 py-3 whitespace-nowrap text-ink-2 xl:table-cell">{c.phone ?? <span className="text-muted">No phone</span>}</td>
                      <td className="py-2 pr-2 pl-1 sm:pr-3" onClick={(e) => e.stopPropagation()}>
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

      {editing && <ContactForm key={editing === 'new' ? 'new' : editing.id} contact={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Delete ${removing?.name ?? 'contact'}?`}
        body="Their details are removed from this workspace. Deals stay as they are."
        confirmLabel="Delete contact"
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={onDelete}
      />
    </div>
  )
}

function ContactForm({ contact, onClose }: { contact?: Contact; onClose: () => void }) {
  const { companies, createContact, updateContact } = useData()
  const toast = useToast()
  const id = useId()
  const [form, setForm] = useState({
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    role: contact?.role ?? '',
    phone: contact?.phone ?? '',
    company_id: contact?.company_id ?? '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const errors: { name?: string; email?: string } = {}
  if (!form.name.trim()) errors.name = 'Enter their full name.'
  if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) errors.email = 'That email address looks incomplete.'
  const shown = submitted ? errors : {}

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    if (errors.name || errors.email) {
      document.getElementById(`${id}-${errors.name ? 'name' : 'email'}`)?.focus()
      return
    }
    const input: ContactInput = {
      name: form.name.trim(),
      email: form.email.trim() || null,
      role: form.role.trim() || null,
      phone: form.phone.trim() || null,
      company_id: form.company_id || null,
    }
    setSaving(true)
    try {
      if (contact) {
        await updateContact(contact.id, input)
        toast.success(`${input.name} saved.`)
      } else {
        await createContact(input)
        toast.success(`${input.name} added.`)
      }
      onClose()
    } catch (err) {
      toast.error((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Drawer open onClose={onClose} title={contact ? `Edit ${contact.name}` : 'New contact'} description={contact ? undefined : 'Someone you work with at an account.'}>
      <form noValidate onSubmit={onSubmit} className="flex min-h-full flex-col">
        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
          <Field label="Full name" htmlFor={`${id}-name`} error={shown.name} className="sm:col-span-2">
            <Input
              id={`${id}-name`}
              name="name"
              autoComplete="off"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              aria-invalid={Boolean(shown.name)}
              placeholder="Claire Bennett"
              data-autofocus
            />
          </Field>
          <Field label="Role" htmlFor={`${id}-role`}>
            <Input id={`${id}-role`} name="role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder="VP Operations" />
          </Field>
          <Field label="Company" htmlFor={`${id}-company`}>
            <Select id={`${id}-company`} name="company_id" value={form.company_id} onChange={(e) => setForm((f) => ({ ...f, company_id: e.target.value }))}>
              <option value="">No company</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Email" htmlFor={`${id}-email`} error={shown.email}>
            <Input
              id={`${id}-email`}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="off"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              aria-invalid={Boolean(shown.email)}
              placeholder="name@company.com"
            />
          </Field>
          <Field label="Phone" htmlFor={`${id}-phone`}>
            <Input
              id={`${id}-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+1 (312) 555-0100"
              className="num"
            />
          </Field>
        </div>
        <div className="sticky bottom-0 mt-auto flex justify-end gap-2 border-t border-rule bg-surface px-5 py-3 sm:px-6">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={saving}>
            {contact ? 'Save changes' : 'Add contact'}
          </Button>
        </div>
      </form>
    </Drawer>
  )
}
