import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'
import { getDrawNumbers, getEntryNumbers, countMatches, allocatePrizes } from '@/lib/draw'
import { fromDrawSettingsRecord, getDefaultDrawSettingsRecord, toDrawSettingsRecord } from '@/lib/draw-settings'
import { notifyDrawPublished } from '@/lib/notifications'
import { formatSupabaseTableError } from '@/lib/supabase-errors'

type DrawEligibleUser = {
  id: string
  email?: string
  user_metadata?: {
    role?: string
    subscription_status?: string
  }
}

async function getUserFromToken(request: Request) {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.split(' ')[1]
  if (!token) return { error: 'Missing authorization token' }

  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data.user) return { error: error?.message || 'Invalid token' }
  return { user: data.user }
}

export async function GET(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  if (auth.user.user_metadata?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { data, error } = await supabaseAdmin
    .from('draws')
    .select('id, created_at, winning_numbers, total_pool, rollover_amount, status')
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ draws: data })
}

export async function POST(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  if (auth.user.user_metadata?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { data: latestDrawResponse, error: latestDrawError } = await supabaseAdmin
    .from('draws')
    .select('rollover_amount')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (latestDrawError && latestDrawError.code !== 'PGRST116') {
    return NextResponse.json({ error: formatSupabaseTableError(latestDrawError.message) }, { status: 500 })
  }

  const priorRollover = latestDrawResponse?.rollover_amount || 0

  const { data: drawSettings, error: drawSettingsError } = await supabaseAdmin
    .from('draw_settings')
    .select('key, mode, number_min, number_max, score_window, pool_per_user, simulation_runs, three_share, four_share, five_share')
    .eq('key', 'default')
    .maybeSingle()

  if (drawSettingsError) {
    return NextResponse.json({ error: formatSupabaseTableError(drawSettingsError.message) }, { status: 500 })
  }

  const drawConfig = fromDrawSettingsRecord(drawSettings ?? getDefaultDrawSettingsRecord())

  const subscribers = await supabaseAdmin.auth.admin.listUsers({ perPage: 100 })
  if (subscribers.error) {
    return NextResponse.json({ error: subscribers.error.message }, { status: 500 })
  }

  const activeUsers = subscribers.data.users.filter(
    (user: DrawEligibleUser) => user.user_metadata?.role === 'subscriber' && user.user_metadata?.subscription_status === 'active'
  )

  if (!activeUsers.length) {
    return NextResponse.json({ error: 'No eligible active subscribers for the draw' }, { status: 400 })
  }

  const scoreResponse = await supabaseAdmin
    .from('scores')
    .select('user_id, score')
    .in('user_id', activeUsers.map((user: DrawEligibleUser) => user.id))
    .order('created_at', { ascending: false })

  if (scoreResponse.error) {
    return NextResponse.json({ error: formatSupabaseTableError(scoreResponse.error.message) }, { status: 500 })
  }

  const scoreMap = new Map<string, number[]>()
  for (const row of scoreResponse.data || []) {
    const userScores = scoreMap.get(row.user_id) || []
    if (userScores.length < 5) {
      userScores.push(row.score)
      scoreMap.set(row.user_id, userScores)
    }
  }

  const scorePool = Array.from(scoreMap.values()).flat()
  const drawNumbers = getDrawNumbers(drawConfig, scorePool)
  const entries = activeUsers.map((user: DrawEligibleUser) => {
    const scores = scoreMap.get(user.id) || []
    const numbers = getEntryNumbers(scores, drawConfig)
    const match_count = countMatches(numbers, drawNumbers)
    return {
      user_id: user.id,
      user_email: user.email || 'unknown',
      numbers,
      match_count,
      prize_tier: 'none' as const,
      payout: 0,
    }
  })

  const totalPool = activeUsers.length * drawConfig.poolPerUser
  const { entries: allocatedEntries, rolloverAmount } = allocatePrizes(entries, totalPool, priorRollover, drawConfig)

  const { data: drawData, error: drawError } = await supabaseAdmin
    .from('draws')
    .insert([
      {
        winning_numbers: drawNumbers,
        total_pool: totalPool,
        rollover_amount: rolloverAmount,
        mode: drawConfig.mode,
        config_snapshot: toDrawSettingsRecord(drawConfig),
        status: 'published',
      },
    ])
    .select()
    .single()

  if (drawError || !drawData) {
    return NextResponse.json({ error: drawError?.message ? formatSupabaseTableError(drawError.message) : 'Failed to save draw' }, { status: 500 })
  }

  const { error: entriesError } = await supabaseAdmin.from('entries').insert(
    allocatedEntries.map((entry) => ({
      draw_id: drawData.id,
      user_id: entry.user_id,
      user_email: entry.user_email,
      numbers: entry.numbers,
      match_count: entry.match_count,
      prize_tier: entry.prize_tier,
      payout: entry.payout,
    }))
  )

  if (entriesError) {
    return NextResponse.json({ error: formatSupabaseTableError(entriesError.message) }, { status: 500 })
  }

  await Promise.all(
    allocatedEntries.map(async (entry) => {
      const user = activeUsers.find((candidate: DrawEligibleUser) => candidate.id === entry.user_id)
      if (!user?.email) {
        return
      }

      await notifyDrawPublished(user.email, drawNumbers, Number(entry.payout || 0))
    })
  )

  return NextResponse.json({ draw: drawData, entries: allocatedEntries, rollover: rolloverAmount })
}
