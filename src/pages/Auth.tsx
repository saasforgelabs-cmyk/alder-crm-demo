import { ArrowRight, CreditCard, Database, ShieldCheck, Zap } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Button, Field, Input, LogoMark, Monogram, Spinner, StageBadge } from '../components/ui'
import { cn } from '../lib/styles'
import { useAuth } from '../lib/auth'
import { describeError, supabaseConfigured } from '../lib/supabase'

type Mode = 'signin' | 'signup'
type Errors = { email?: string; password?: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate(mode: Mode, email: string, password: string): Errors {
  const errors: Errors = {}
  if (!email.trim()) errors.email = 'Enter your work email.'
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'That email address looks incomplete.'
  if (!password) errors.password = 'Enter your password.'
  else if (mode === 'signup' && password.length < 8) errors.password = 'Use at least 8 characters.'
  return errors
}

function friendlyAuthError(error: unknown): string {
  const msg = describeError(error)
  if (/invalid login credentials/i.test(msg)) return 'Email or password is incorrect.'
  if (/email not confirmed/i.test(msg)) return 'Confirm your email address first, then sign in.'
  if (/rate limit/i.test(msg)) return 'Too many attempts. Wait a minute and try again.'
  return msg
}

export default function AuthPage() {
  const { signIn, signUp, signInDemo } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const [submitted, setSubmitted] = useState(false)
  const [pending, setPending] = useState<'form' | 'demo' | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const ids = { email: useId(), password: useId(), tabs: useId() }

  const errors = validate(mode, email, password)
  const show = (k: keyof Errors) => (submitted || touched[k] ? errors[k] : undefined)

  function switchMode(next: Mode) {
    setMode(next)
    setServerError(null)
    setNotice(null)
    setSubmitted(false)
    setTouched({})
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setServerError(null)
    setNotice(null)
    if (errors.email) return emailRef.current?.focus()
    if (errors.password) return passwordRef.current?.focus()
    setPending('form')
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password)
      } else {
        const { needsConfirmation } = await signUp(email.trim(), password)
        if (needsConfirmation) setNotice('Check your inbox for a confirmation link, then sign in.')
      }
    } catch (err) {
      setServerError(friendlyAuthError(err))
    } finally {
      setPending(null)
    }
  }

  async function onDemo() {
    setServerError(null)
    setNotice(null)
    setPending('demo')
    try {
      await signInDemo()
    } catch (err) {
      setServerError(friendlyAuthError(err))
      setPending(null)
    }
  }

  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      {/* Left: brand and entry */}
      <div className="flex min-w-0 flex-col px-6 sm:px-10 lg:px-14 xl:px-20">
        <header className="flex h-20 items-center">
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-7" />
            <span className="text-base font-semibold tracking-tight text-ink">Alder</span>
          </div>
        </header>

        <main className="flex flex-1 items-start justify-center pt-4 pb-14 sm:items-center sm:pt-0">
          <div className="w-full max-w-[24rem]">
            <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight text-ink">
              {mode === 'signin' ? 'Welcome back' : 'Start your pipeline'}
            </h1>
            <p className="mt-2 text-[0.9375rem] text-muted">
              {mode === 'signin'
                ? 'Sign in to your companies, contacts and deals.'
                : 'Create a private workspace for your team’s deals.'}
            </p>

            {/* Demo entry */}
            <button
              type="button"
              onClick={onDemo}
              disabled={pending !== null || !supabaseConfigured}
              aria-busy={pending === 'demo' || undefined}
              className="group mt-7 flex w-full items-center gap-3.5 rounded-xl border border-accent-line bg-accent-soft px-4 py-3.5 text-left transition-[border-color,background-color,transform] duration-(--dur-short) hover:border-accent active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink shadow-card">
                {pending === 'demo' ? <Spinner className="size-4" /> : <Zap aria-hidden="true" className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-semibold text-accent">Try live demo (1-click)</span>
                <span className="mt-0.5 block text-[0.8125rem] text-ink-2">Shared sample workspace. No sign-up needed.</span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-4 shrink-0 text-accent transition-transform duration-(--dur-short) group-hover:translate-x-0.5"
              />
            </button>

            <div className="my-6 flex items-center gap-3 text-[0.8125rem] text-muted">
              <span className="h-px flex-1 bg-rule" />
              or continue with email
              <span className="h-px flex-1 bg-rule" />
            </div>

            <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-lg border border-rule bg-well p-0.5">
              {(['signin', 'signup'] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  id={`${ids.tabs}-${m}`}
                  aria-selected={mode === m}
                  aria-controls={`${ids.tabs}-panel`}
                  onClick={() => switchMode(m)}
                  className={cn(
                    'h-8 rounded-md text-sm font-medium transition-colors duration-(--dur-micro)',
                    mode === m ? 'bg-surface text-ink shadow-pill ring-1 ring-rule' : 'text-muted hover:text-ink',
                  )}
                >
                  {m === 'signin' ? 'Sign in' : 'Sign up'}
                </button>
              ))}
            </div>

            <form
              id={`${ids.tabs}-panel`}
              role="tabpanel"
              aria-labelledby={`${ids.tabs}-${mode}`}
              noValidate
              onSubmit={onSubmit}
              className="mt-5 flex flex-col gap-4"
            >
              <Field label="Work email" htmlFor={ids.email} error={show('email')}>
                <Input
                  ref={emailRef}
                  id={ids.email}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  aria-invalid={Boolean(show('email'))}
                  aria-describedby={show('email') ? `${ids.email}-error` : undefined}
                  className="h-10"
                />
              </Field>
              <Field
                label="Password"
                htmlFor={ids.password}
                error={show('password')}
                hint={mode === 'signup' ? 'At least 8 characters.' : undefined}
              >
                <Input
                  ref={passwordRef}
                  id={ids.password}
                  name="password"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  aria-invalid={Boolean(show('password'))}
                  aria-describedby={show('password') ? `${ids.password}-error` : undefined}
                  className="h-10"
                />
              </Field>

              {serverError && (
                <p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-sm text-error">
                  {serverError}
                </p>
              )}
              {notice && (
                <p role="status" className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
                  {notice}
                </p>
              )}
              {!supabaseConfigured && (
                <p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-sm text-error">
                  Supabase keys are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="mt-1 w-full"
                loading={pending === 'form'}
                disabled={pending === 'demo' || !supabaseConfigured}
              >
                {mode === 'signin' ? 'Sign in' : 'Create account'}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
              {mode === 'signin' ? 'New to Alder? ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
                className="inline-flex h-8 items-center font-medium text-ink underline decoration-rule-strong underline-offset-4 transition-colors duration-(--dur-micro) hover:decoration-ink"
              >
                {mode === 'signin' ? 'Create a workspace' : 'Sign in'}
              </button>
            </p>
          </div>
        </main>
      </div>

      {/* Right: product preview on a slate canvas */}
      <aside aria-label="Product preview" className="relative hidden min-w-0 overflow-hidden border-l border-rule bg-dot-grid lg:flex">
        <div className="relative m-auto w-full max-w-[30rem] px-10 py-16">
          <ProductPreview />
          <ul className="mt-10 flex flex-col gap-3.5">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[0.9375rem] text-ink-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-rule bg-surface text-ink-2 shadow-card">
                  <Icon aria-hidden="true" className="size-3.5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}

const HIGHLIGHTS = [
  { icon: Database, text: 'Every change saved to PostgreSQL' },
  { icon: ShieldCheck, text: 'Row-level tenant isolation' },
  { icon: CreditCard, text: 'Plan-gated billing, board & CSV workflow' },
]

/* Figures below are the sample workspace's own totals. */
function ProductPreview() {
  return (
    <div aria-hidden="true" className="select-none">
      <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-rule bg-surface shadow-raised">
        {[
          ['Active pipeline', '$408,800'],
          ['Weighted', '$197,240'],
          ['Win rate', '50%'],
        ].map(([label, value], i) => (
          <div key={label} className={cn('px-4 py-3.5', i > 0 && 'border-l border-rule')}>
            <p className="truncate text-xs text-muted">{label}</p>
            <p className="num mt-1 text-lg font-semibold tracking-tight text-ink">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl bg-column p-2.5 ring-1 ring-rule">
        <div className="flex items-center gap-2 px-1.5 pt-0.5 pb-2.5">
          <span className="size-2 rounded-full bg-stage-negotiation-bar" />
          <span className="text-sm font-semibold text-ink">Negotiation</span>
          <span className="num rounded-full bg-surface px-1.5 text-[0.6875rem] text-muted ring-1 ring-rule">2</span>
          <span className="num ml-auto text-xs text-ink-2">$204,000</span>
        </div>
        <div className="flex flex-col gap-2">
          <PreviewCard company="Clearwater Fleet" title="Fleet telematics integration" value="$120,000" close="In 5d" probability={75} />
          <PreviewCard company="Northstar Freight" title="Dispatch platform rollout" value="$84,000" close="In 9d" probability={70} />
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">From the sample workspace</p>
    </div>
  )
}

function PreviewCard({ company, title, value, close, probability }: { company: string; title: string; value: string; close: string; probability: number }) {
  return (
    <div className="rounded-xl border border-rule bg-surface p-3 shadow-card">
      <div className="flex items-center gap-2">
        <Monogram name={company} size="sm" />
        <span className="truncate text-[0.8125rem] text-muted">{company}</span>
      </div>
      <p className="mt-1.5 text-sm font-semibold text-ink">{title}</p>
      <div className="mt-2.5 flex items-center justify-between">
        <span className="num text-sm text-ink">{value}</span>
        <span className="num text-xs text-stage-negotiation">{close}</span>
      </div>
      <div className="mt-2.5 flex items-center gap-2.5">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-well">
          <span className="block h-full rounded-full bg-stage-negotiation-bar" style={{ width: `${probability}%` }} />
        </span>
        <span className="num text-[0.6875rem] text-muted">{probability}%</span>
        <StageBadge stage="negotiation" className="h-5 text-xs" />
      </div>
    </div>
  )
}
