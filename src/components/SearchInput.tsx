import { Search } from 'lucide-react'
import { setParams } from '../lib/router'
import { cn } from '../lib/styles'

/** A filter box bound to the route's `q` param, so the filter survives reloads and links. */
export default function SearchInput({
  value,
  label,
  placeholder,
  className,
}: {
  value: string
  label: string
  placeholder: string
  className?: string
}) {
  return (
    <div className={cn('relative sm:w-80', className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => setParams({ q: e.target.value })}
        placeholder={placeholder}
        aria-label={label}
        className="h-9 w-full rounded-md border border-field bg-surface pr-3 pl-9 text-base text-ink transition-colors duration-(--dur-micro) placeholder:text-faint hover:border-muted focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-focus sm:text-sm"
      />
    </div>
  )
}
