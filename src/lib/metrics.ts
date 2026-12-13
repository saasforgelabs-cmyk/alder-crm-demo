import { STAGES, isOpenStage, type Deal, type Stage } from './types'

export interface PipelineMetrics {
  activePipeline: number
  openCount: number
  weightedForecast: number
  wonRevenue: number
  wonCount: number
  lostCount: number
  winRate: number | null
  byStage: Record<Stage, { count: number; value: number }>
}

/** Every figure here comes from the deal rows, nothing else. */
export function computeMetrics(deals: Deal[]): PipelineMetrics {
  const byStage = Object.fromEntries(STAGES.map((s) => [s, { count: 0, value: 0 }])) as PipelineMetrics['byStage']
  let activePipeline = 0
  let weightedForecast = 0
  let openCount = 0
  for (const d of deals) {
    const value = Number(d.value) || 0
    byStage[d.stage].count += 1
    byStage[d.stage].value += value
    if (isOpenStage(d.stage)) {
      openCount += 1
      activePipeline += value
      weightedForecast += value * ((Number(d.probability) || 0) / 100)
    }
  }
  const wonCount = byStage.won.count
  const lostCount = byStage.lost.count
  const closed = wonCount + lostCount
  return {
    activePipeline,
    openCount,
    weightedForecast,
    wonRevenue: byStage.won.value,
    wonCount,
    lostCount,
    winRate: closed ? (wonCount / closed) * 100 : null,
    byStage,
  }
}
