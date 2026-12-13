import { AlertTriangle, ChevronDown, Loader2, X } from 'lucide-react'
import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type RefObject,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { initials } from '../lib/format'
import { STAGE_STYLE, cn, toneFor } from '../lib/styles'
import { STAGES, STAGE_LABEL, type Stage } from '../lib/types'


/* Brand */

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-6 shrink-0', className)}>
      <rect width="32" height="32" rx="7" className="fill-accent" />
      <rect x="8" y="8.5" width="16" height="3.5" rx="1.75" className="fill-accent-ink" />
      <rect x="8" y="14.25" width="11.5" height="3.5" rx="1.75" className="fill-accent-ink" />
      <rect x="8" y="20" width="7" height="3.5" rx="1.75" className="fill-accent-ink" />
    </svg>
  )
}

/* Buttons */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'demo'
type Size = 'sm' | 'md' | 'lg'

const VARIANT: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-ink shadow-card hover:bg-accent-hover active:translate-y-px disabled:hover:bg-accent',
  secondary:
    'border border-rule-strong bg-surface text-ink shadow-card hover:bg-well active:translate-y-px disabled:hover:bg-surface',
  ghost: 'text-ink-2 hover:bg-well hover:text-ink active:bg-well-2',
  danger: 'bg-error text-accent-ink shadow-card hover:bg-error-hover active:translate-y-px',
  demo: 'border border-accent-line bg-accent-soft text-accent hover:border-accent hover:text-accent-hover active:translate-y-px',
}

const SIZE: Record<Size, string> = {
  sm: 'h-8 gap-1.5 px-2.5 text-sm',
  md: 'h-9 gap-2 px-3.5 text-sm',
  lg: 'h-11 gap-2 px-4 text-[0.9375rem]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap select-none',
        'transition-[background-color,border-color,color,transform] duration-(--dur-micro) ease-out',
        'disabled:cursor-not-allowed disabled:opacity-55',
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
    </button>
  )
})

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string }>(
  function IconButton({ label, className, children, type = 'button', ...rest }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted',
          'transition-colors duration-(--dur-micro) hover:bg-well hover:text-ink active:bg-well-2',
          'disabled:cursor-not-allowed disabled:opacity-55',
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    )
  },
)

export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden="true" className={cn('keep-motion animate-spin', className)} />
}

/* Form controls */

const control =
  'w-full rounded-md border border-field bg-surface text-base text-ink sm:text-sm ' +
  'placeholder:text-faint transition-colors duration-(--dur-micro) hover:border-muted ' +
  'focus-visible:outline-2 focus-visible:outline-focus ' +
  'disabled:cursor-not-allowed disabled:opacity-55 ' +
  'aria-invalid:border-error aria-invalid:hover:border-error'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref,
) {
  return <input ref={ref} className={cn(control, 'h-9 px-3', className)} {...rest} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...rest },
  ref,
) {
  return <textarea ref={ref} className={cn(control, 'min-h-24 resize-y px-3 py-2 leading-relaxed', className)} {...rest} />
})

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...rest },
  ref,
) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <select ref={ref} className={cn(control, 'h-9 appearance-none truncate pr-8 pl-3')} {...rest}>
        {children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted" />
    </div>
  )
})

export function Field({
  label,
  error,
  hint,
  children,
  htmlFor,
  className,
}: {
  label: string
  error?: string | null
  hint?: string
  children: ReactNode
  htmlFor: string
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-[0.8125rem] text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[0.8125rem] text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

/* Stage */


export function StageDot({ stage, className }: { stage: Stage; className?: string }) {
  return <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', STAGE_STYLE[stage].dot, className)} />
}

export function StageBadge({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full pr-2.5 pl-2 text-[0.8125rem] font-medium',
        STAGE_STYLE[stage].badge,
        className,
      )}
    >
      <StageDot stage={stage} className="size-1.5" />
      {STAGE_LABEL[stage]}
    </span>
  )
}

/** A stage pill that is also a native select: works with touch, keyboard and screen readers. */
export function StageSelect({
  stage,
  onChange,
  label,
  id,
  className,
}: {
  stage: Stage
  onChange: (stage: Stage) => void
  label: string
  id: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'relative inline-flex h-6 shrink-0 items-center rounded-full text-[0.8125rem] font-medium transition-[filter] duration-(--dur-micro) hover:brightness-[0.97]',
        STAGE_STYLE[stage].badge,
        className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <StageDot stage={stage} className="pointer-events-none absolute left-2 size-1.5" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {/* Sizer: a native select is as wide as its longest option; this keeps the pill as wide as the current one. */}
      <span aria-hidden="true" className="invisible pr-6 pl-5 whitespace-nowrap">
        {STAGE_LABEL[stage]}
      </span>
      <select
        id={id}
        value={stage}
        onChange={(e) => onChange(e.target.value as Stage)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-full bg-transparent pr-6 pl-5 text-inherit focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus"
      >
        {STAGES.map((s) => (
          <option key={s} value={s}>
            {STAGE_LABEL[s]}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1.5 size-3.5 opacity-70" />
    </span>
  )
}

/** Company or person initials on a muted tone that stays the same for a given name. */
export function Monogram({ name, round, size = 'md', className }: { name: string; round?: boolean; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-semibold',
        size === 'sm' ? 'size-5 text-[0.625rem]' : 'size-8 text-xs',
        round ? 'rounded-full' : size === 'sm' ? 'rounded-[5px]' : 'rounded-lg',
        toneFor(name),
        className,
      )}
    >
      {initials(name) || '?'}
    </span>
  )
}

/* Surfaces */

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn('min-w-0 rounded-xl border border-rule bg-surface shadow-card', className)}>{children}</section>
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('keep-motion animate-pulse rounded-md bg-well-2', className)} />
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  body?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      {icon && <div className="mb-3 text-faint">{icon}</div>}
      <p className="font-medium text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-16 text-center">
      <AlertTriangle aria-hidden="true" className="mb-3 size-6 text-error" />
      <p className="font-medium text-ink">Your workspace did not load</p>
      <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
      {onRetry && (
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

/* Overlays */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Escape closes, Tab stays inside, focus returns where it came from. */
function useDialogBehaviour(open: boolean, onClose: () => void, ref: RefObject<HTMLElement | null>) {
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const node = ref.current
    const first = node?.querySelector<HTMLElement>('[data-autofocus]') ?? node?.querySelector<HTMLElement>(FOCUSABLE)
    window.requestAnimationFrame(() => (first ?? node)?.focus({ preventScroll: true }))
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !node) return
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const firstEl = items[0]
      const lastEl = items[items.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }
    node?.addEventListener('keydown', onKey)
    return () => {
      node?.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      previous?.focus?.({ preventScroll: true })
    }
  }, [open, ref])
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  badge,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  badge?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogBehaviour(open, onClose, ref)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 animate-fade-in bg-overlay backdrop-blur-[3px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-full max-w-[36rem] animate-drawer-in flex-col border-l border-rule bg-surface shadow-overlay outline-none"
      >
        <header className="flex items-start gap-3 border-b border-rule px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <h2 id={titleId} className="truncate text-[1.0625rem] font-semibold tracking-tight text-ink">
                {title}
              </h2>
              {badge}
            </div>
            {description && <div className="mt-0.5 text-sm text-muted">{description}</div>}
          </div>
          <IconButton label="Close panel" onClick={onClose} className="-mr-2 -mt-1">
            <X className="size-4" aria-hidden="true" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <footer className="border-t border-rule bg-surface px-5 py-3 sm:px-6">{footer}</footer>}
      </div>
    </div>
  )
}

/** Centred dialog on desktop, bottom sheet on phones. `locked` blocks dismissal while something is saving. */
export function Modal({
  open,
  onClose,
  labelledBy,
  describedBy,
  locked,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  labelledBy: string
  describedBy?: string
  locked?: boolean
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useDialogBehaviour(open, () => !locked && onClose(), ref)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-overlay backdrop-blur-[3px]" onClick={() => !locked && onClose()} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-rule bg-surface shadow-overlay outline-none max-sm:animate-sheet-in sm:max-h-[min(90dvh,48rem)] sm:animate-pop-in sm:rounded-xl',
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
  loading,
  tone = 'danger',
}: {
  open: boolean
  title: string
  body: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  loading?: boolean
  tone?: 'danger' | 'primary'
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const bodyId = useId()
  useDialogBehaviour(open, () => !loading && onCancel(), ref)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 animate-fade-in bg-overlay backdrop-blur-[3px]" onClick={() => !loading && onCancel()} aria-hidden="true" />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="relative w-full max-w-sm animate-pop-in rounded-xl border border-rule bg-surface p-5 shadow-overlay"
      >
        <h2 id={titleId} className="text-base font-semibold text-ink">
          {title}
        </h2>
        <div id={bodyId} className="mt-1.5 text-sm text-muted">
          {body}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={onCancel} disabled={loading} data-autofocus>
            Cancel
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
