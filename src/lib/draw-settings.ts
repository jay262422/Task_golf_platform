import { getDefaultDrawConfig, normalizeDrawConfig, type DrawConfig, type DrawMode } from '@/lib/draw'

type DrawSettingsRecord = {
  key: string
  mode: DrawMode
  number_min: number
  number_max: number
  score_window: number
  pool_per_user: number
  simulation_runs: number
  three_share: number
  four_share: number
  five_share: number
}

export function getDefaultDrawSettingsRecord(): DrawSettingsRecord {
  const config = getDefaultDrawConfig()
  return toDrawSettingsRecord(config)
}

export function fromDrawSettingsRecord(record?: Partial<DrawSettingsRecord> | null): DrawConfig {
  if (!record) {
    return getDefaultDrawConfig()
  }

  return normalizeDrawConfig({
    mode: record.mode,
    numberMin: record.number_min,
    numberMax: record.number_max,
    scoreWindow: record.score_window,
    poolPerUser: record.pool_per_user,
    simulationRuns: record.simulation_runs,
    shares: {
      three: Number(record.three_share),
      four: Number(record.four_share),
      five: Number(record.five_share),
    },
  })
}

export function toDrawSettingsRecord(config: Partial<DrawConfig> | null | undefined): DrawSettingsRecord {
  const normalized = normalizeDrawConfig(config)
  return {
    key: 'default',
    mode: normalized.mode,
    number_min: normalized.numberMin,
    number_max: normalized.numberMax,
    score_window: normalized.scoreWindow,
    pool_per_user: normalized.poolPerUser,
    simulation_runs: normalized.simulationRuns,
    three_share: normalized.shares.three,
    four_share: normalized.shares.four,
    five_share: normalized.shares.five,
  }
}
