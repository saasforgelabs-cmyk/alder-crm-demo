import { useMemo, useSyncExternalStore } from 'react'

export type Path = '/overview' | '/deals' | '/companies' | '/contacts' | '/billing' | '/settings'
export const PATHS: Path[] = ['/overview', '/deals', '/companies', '/contacts', '/billing', '/settings']

const ROUTE_EVENT = 'alder:route'

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  window.addEventListener(ROUTE_EVENT, cb)
  return () => {
    window.removeEventListener('hashchange', cb)
    window.removeEventListener(ROUTE_EVENT, cb)
  }
}

const getHash = () => window.location.hash

export interface Route {
  path: Path
  params: URLSearchParams
}

function parse(hash: string): Route {
  const raw = hash.replace(/^#/, '')
  const [p, q = ''] = raw.split('?')
  const path = (PATHS as string[]).includes(p) ? (p as Path) : '/overview'
  return { path, params: new URLSearchParams(q) }
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getHash, () => '')
  return useMemo(() => parse(hash), [hash])
}

type ParamPatch = Record<string, string | null | undefined>

function build(path: Path, params: URLSearchParams) {
  const q = params.toString()
  return `#${path}${q ? `?${q}` : ''}`
}

function commit(url: string, replace: boolean) {
  if (url === window.location.hash) return
  if (replace) {
    window.history.replaceState(window.history.state, '', url)
  } else {
    window.history.pushState(window.history.state, '', url)
  }
  window.dispatchEvent(new Event(ROUTE_EVENT))
}

export function navigate(path: Path, params: ParamPatch = {}, opts: { replace?: boolean } = {}) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v)
  commit(build(path, sp), Boolean(opts.replace))
}

/** Returns to `/` (the Overview) and drops any stale hash route or open drawer. */
export function goHome() {
  const target = window.location.pathname + window.location.search
  if (window.location.hash || window.location.href.endsWith('#')) {
    window.history.replaceState(null, '', target)
  }
  window.dispatchEvent(new Event(ROUTE_EVENT))
}

/** Merges params into the current route; null or empty removes a key. */
export function setParams(patch: ParamPatch, opts: { replace?: boolean } = { replace: true }) {
  const { path, params } = parse(window.location.hash)
  const sp = new URLSearchParams(params)
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || v === '') sp.delete(k)
    else sp.set(k, v)
  }
  commit(build(path, sp), opts.replace ?? true)
}
