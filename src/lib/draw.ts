export type DrawTier = 'five' | 'four' | 'three' | 'none'
export type DrawMode = 'random' | 'score_weighted'

export type DrawConfig = {
  mode: DrawMode
  numberMin: number
  numberMax: number
  scoreWindow: number
  poolPerUser: number
  simulationRuns: number
  shares: {
    five: number
    four: number
    three: number
  }
}

export type DrawEntry = {
  user_id: string
  user_email: string
  numbers: number[]
  match_count: number
  prize_tier: DrawTier
  payout: number
}

export type AllocatedDraw = {
  entries: DrawEntry[]
  rolloverAmount: number
}

export type SimulationSummary = {
  runs: number
  averageWinners: {
    five: number
    four: number
    three: number
  }
  rolloverRate: number
  averageRollover: number
  averageTotalPayout: number
  exampleWinningNumbers: number[]
}

const DEFAULT_DRAW_CONFIG: DrawConfig = {
  mode: 'random',
  numberMin: 1,
  numberMax: 45,
  scoreWindow: 5,
  poolPerUser: 10,
  simulationRuns: 200,
  shares: {
    five: 0.4,
    four: 0.35,
    three: 0.25,
  },
}

export function getDefaultDrawConfig(): DrawConfig {
  return DEFAULT_DRAW_CONFIG
}

export function normalizeDrawConfig(config?: Partial<DrawConfig> | null): DrawConfig {
  const numberMin = clampInt(config?.numberMin ?? DEFAULT_DRAW_CONFIG.numberMin, 1, 45)
  const numberMax = clampInt(config?.numberMax ?? DEFAULT_DRAW_CONFIG.numberMax, numberMin + 4, 45)
  const scoreWindow = clampInt(config?.scoreWindow ?? DEFAULT_DRAW_CONFIG.scoreWindow, 3, 5)
  const poolPerUser = clampNumber(config?.poolPerUser ?? DEFAULT_DRAW_CONFIG.poolPerUser, 1, 500)
  const simulationRuns = clampInt(config?.simulationRuns ?? DEFAULT_DRAW_CONFIG.simulationRuns, 10, 1000)
  const mode = config?.mode === 'score_weighted' ? 'score_weighted' : 'random'
  const inputShares = config?.shares ?? DEFAULT_DRAW_CONFIG.shares
  const shareTotal = Number(inputShares.five || 0) + Number(inputShares.four || 0) + Number(inputShares.three || 0)

  const shares =
    shareTotal > 0
      ? {
          five: Number((Number(inputShares.five || 0) / shareTotal).toFixed(4)),
          four: Number((Number(inputShares.four || 0) / shareTotal).toFixed(4)),
          three: Number((Number(inputShares.three || 0) / shareTotal).toFixed(4)),
        }
      : DEFAULT_DRAW_CONFIG.shares

  return {
    mode,
    numberMin,
    numberMax,
    scoreWindow,
    poolPerUser,
    simulationRuns,
    shares,
  }
}

export function getDrawNumbers(config: DrawConfig, scorePool: number[] = []): number[] {
  return config.mode === 'score_weighted'
    ? getWeightedDrawNumbers(config, scorePool)
    : getRandomUniqueNumbers(config.numberMin, config.numberMax, 5)
}

export function getEntryNumbers(scores: number[], config: DrawConfig): number[] {
  const entry = new Set<number>()
  const normalizedScores = scores
    .slice(0, config.scoreWindow)
    .map((score) => clampInt(score, config.numberMin, config.numberMax))

  for (const score of normalizedScores) {
    if (entry.size >= 5) break
    entry.add(score)
  }

  if (config.mode === 'score_weighted') {
    const average = normalizedScores.length
      ? Math.round(normalizedScores.reduce((sum, score) => sum + score, 0) / normalizedScores.length)
      : Math.round((config.numberMin + config.numberMax) / 2)

    const offsets = [0, -1, 1, -2, 2, -3, 3, -4, 4]
    for (const offset of offsets) {
      if (entry.size >= 5) break
      entry.add(clampInt(average + offset, config.numberMin, config.numberMax))
    }
  }

  while (entry.size < 5) {
    entry.add(getRandomInt(config.numberMin, config.numberMax))
  }

  return Array.from(entry).sort((a, b) => a - b)
}

export function countMatches(entry: number[], draw: number[]): number {
  return entry.filter((value) => draw.includes(value)).length
}

export function allocatePrizes(entries: DrawEntry[], totalPool: number, priorRollover = 0, config?: DrawConfig): AllocatedDraw {
  const activeConfig = normalizeDrawConfig(config)
  const winnerGroups = {
    five: entries.filter((entry) => entry.match_count === 5),
    four: entries.filter((entry) => entry.match_count === 4),
    three: entries.filter((entry) => entry.match_count === 3),
  }

  const tierTotals = {
    five: totalPool * activeConfig.shares.five + priorRollover,
    four: totalPool * activeConfig.shares.four,
    three: totalPool * activeConfig.shares.three,
  }

  const payouts = {
    five: winnerGroups.five.length ? tierTotals.five / winnerGroups.five.length : 0,
    four: winnerGroups.four.length ? tierTotals.four / winnerGroups.four.length : 0,
    three: winnerGroups.three.length ? tierTotals.three / winnerGroups.three.length : 0,
  }

  const rolloverAmount = winnerGroups.five.length ? 0 : Number(tierTotals.five.toFixed(2))

  const allocated = entries.map((entry) => {
    const payout =
      entry.match_count === 5
        ? payouts.five
        : entry.match_count === 4
        ? payouts.four
        : entry.match_count === 3
        ? payouts.three
        : 0

    return {
      ...entry,
      prize_tier:
        (entry.match_count === 5 ? 'five' : entry.match_count === 4 ? 'four' : entry.match_count === 3 ? 'three' : 'none') as DrawTier,
      payout: Number(payout.toFixed(2)),
    }
  })

  return {
    entries: allocated,
    rolloverAmount,
  }
}

export function simulateDraws(
  users: Array<{ id: string; email?: string }>,
  scoreMap: Map<string, number[]>,
  config?: Partial<DrawConfig> | null,
  priorRollover = 0
): SimulationSummary {
  const activeConfig = normalizeDrawConfig(config)
  let totalFive = 0
  let totalFour = 0
  let totalThree = 0
  let rolloverCount = 0
  let totalRollover = 0
  let totalPayout = 0
  let exampleWinningNumbers: number[] = []

  for (let run = 0; run < activeConfig.simulationRuns; run += 1) {
    const scorePool = Array.from(scoreMap.values()).flat()
    const drawNumbers = getDrawNumbers(activeConfig, scorePool)
    if (run === 0) {
      exampleWinningNumbers = drawNumbers
    }

    const entries = users.map((user) => {
      const scores = scoreMap.get(user.id) || []
      const numbers = getEntryNumbers(scores, activeConfig)
      const matchCount = countMatches(numbers, drawNumbers)
      return {
        user_id: user.id,
        user_email: user.email || 'unknown',
        numbers,
        match_count: matchCount,
        prize_tier: 'none' as const,
        payout: 0,
      }
    })

    const { entries: allocatedEntries, rolloverAmount } = allocatePrizes(
      entries,
      users.length * activeConfig.poolPerUser,
      priorRollover,
      activeConfig
    )

    totalFive += allocatedEntries.filter((entry) => entry.prize_tier === 'five').length
    totalFour += allocatedEntries.filter((entry) => entry.prize_tier === 'four').length
    totalThree += allocatedEntries.filter((entry) => entry.prize_tier === 'three').length
    totalPayout += allocatedEntries.reduce((sum, entry) => sum + Number(entry.payout || 0), 0)
    totalRollover += rolloverAmount
    if (rolloverAmount > 0) {
      rolloverCount += 1
    }
  }

  return {
    runs: activeConfig.simulationRuns,
    averageWinners: {
      five: Number((totalFive / activeConfig.simulationRuns).toFixed(2)),
      four: Number((totalFour / activeConfig.simulationRuns).toFixed(2)),
      three: Number((totalThree / activeConfig.simulationRuns).toFixed(2)),
    },
    rolloverRate: Number(((rolloverCount / activeConfig.simulationRuns) * 100).toFixed(2)),
    averageRollover: Number((totalRollover / activeConfig.simulationRuns).toFixed(2)),
    averageTotalPayout: Number((totalPayout / activeConfig.simulationRuns).toFixed(2)),
    exampleWinningNumbers,
  }
}

export function summarizeWinners(entries: DrawEntry[]) {
  return entries.filter((entry) => entry.prize_tier !== 'none')
}

function getWeightedDrawNumbers(config: DrawConfig, scorePool: number[]): number[] {
  const frequency = new Map<number, number>()

  for (const rawScore of scorePool) {
    const score = clampInt(rawScore, config.numberMin, config.numberMax)
    frequency.set(score, (frequency.get(score) || 0) + 1)
  }

  const rankedNumbers = Array.from(frequency.entries())
    .sort((left, right) => right[1] - left[1] || left[0] - right[0])
    .map(([score]) => score)

  const selected = new Set<number>()

  for (const score of rankedNumbers) {
    if (selected.size >= 5) break
    const include = Math.random() < 0.75
    if (include) {
      selected.add(score)
    }
  }

  while (selected.size < 5) {
    selected.add(getRandomInt(config.numberMin, config.numberMax))
  }

  return Array.from(selected).sort((a, b) => a - b)
}

function getRandomUniqueNumbers(min: number, max: number, size: number) {
  const numbers = new Set<number>()
  while (numbers.size < size) {
    numbers.add(getRandomInt(min, max))
  }
  return Array.from(numbers).sort((a, b) => a - b)
}

function getRandomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function clampInt(value: number, min: number, max: number) {
  return Math.min(Math.max(Math.round(Number(value) || min), min), max)
}

function clampNumber(value: number, min: number, max: number) {
  return Math.min(Math.max(Number(value) || min, min), max)
}
