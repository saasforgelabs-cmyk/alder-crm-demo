import { downloadFile, toCSV, toDay } from './format'
import { STAGES, STAGE_LABEL, type Company, type Deal, type Stage } from './types'

export type SortKey = 'title' | 'value' | 'close' | 'updated'
export type SortDir = 'asc' | 'desc'
export type StageFilter = Stage | 'all'

export interface DealQuery {
  stage: StageFilter
  q: string
  sortKey: SortKey
  sortDir: SortDir
}

const SORTERS: Record<SortKey, (a: Deal, b: Deal) => number> = {
  title: (a, b) => a.title.localeCompare(b.title),
  value: (a, b) => a.value - b.value,
  close: (a, b) => (a.expected_close ?? '9999').localeCompare(b.expected_close ?? '9999'),
  updated: (a, b) => a.updated_at.localeCompare(b.updated_at),
}

/** Reads the Deals view's filters from the route, with safe defaults. */
export function readDealQuery(params: URLSearchParams): DealQuery {
  const stageParam = params.get('stage')
  const stage: StageFilter = stageParam && (STAGES as string[]).includes(stageParam) ? (stageParam as Stage) : 'all'
  const [k, d] = (params.get('sort') ?? 'updated_desc').split('_')
  const sortKey = (k in SORTERS ? k : 'updated') as SortKey
  const sortDir: SortDir = d === 'asc' ? 'asc' : 'desc'
  return { stage, q: params.get('q') ?? '', sortKey, sortDir }
}

export function filterDeals(deals: Deal[], companyName: Map<string, string>, query: DealQuery): Deal[] {
  const term = query.q.trim().toLowerCase()
  const list = deals.filter((d) => {
    if (query.stage !== 'all' && d.stage !== query.stage) return false
    if (!term) return true
    const company = d.company_id ? (companyName.get(d.company_id) ?? '') : ''
    return d.title.toLowerCase().includes(term) || company.toLowerCase().includes(term) || (d.notes ?? '').toLowerCase().includes(term)
  })
  const sorter = SORTERS[query.sortKey]
  return list.sort((a, b) => (query.sortDir === 'asc' ? sorter(a, b) : sorter(b, a)))
}

export function companyNames(companies: Company[]): Map<string, string> {
  return new Map(companies.map((c) => [c.id, c.name]))
}

/** Downloads the given deals as a real .csv file and returns how many rows were written. */
export function exportDealsCSV(deals: Deal[], companyName: Map<string, string>, stage: StageFilter = 'all'): number {
  const rows = [
    ['Deal', 'Company', 'Stage', 'Value (USD)', 'Probability (%)', 'Weighted (USD)', 'Expected close', 'Created', 'Last updated', 'Notes'],
    ...deals.map((d) => [
      d.title,
      d.company_id ? (companyName.get(d.company_id) ?? '') : '',
      STAGE_LABEL[d.stage],
      d.value,
      d.probability,
      Math.round(d.value * (d.probability / 100)),
      d.expected_close ?? '',
      d.created_at.slice(0, 10),
      d.updated_at.slice(0, 10),
      d.notes ?? '',
    ]),
  ]
  downloadFile(`alder-deals-${stage}-${toDay(new Date())}.csv`, toCSV(rows))
  return deals.length
}
