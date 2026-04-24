import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'
import { formatSupabaseTableError } from '@/lib/supabase-errors'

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

  const [users, draws, charities, winners] = await Promise.all([
    supabaseAdmin.auth.admin.listUsers({ perPage: 100 }),
    supabaseAdmin.from('draws').select('total_pool', { count: 'exact' }),
    supabaseAdmin.from('charities').select('id', { count: 'exact' }),
    supabaseAdmin.from('entries').select('payout', { count: 'exact' }).gt('payout', 0),
  ])

  if (users.error) {
    return NextResponse.json({ error: users.error.message }, { status: 500 })
  }

  if (draws.error) {
    return NextResponse.json({ error: formatSupabaseTableError(draws.error.message) }, { status: 500 })
  }

  if (charities.error) {
    return NextResponse.json({ error: formatSupabaseTableError(charities.error.message) }, { status: 500 })
  }

  if (winners.error) {
    return NextResponse.json({ error: formatSupabaseTableError(winners.error.message) }, { status: 500 })
  }

  const totalPrizePool = (draws.data || []).reduce((sum, draw) => sum + Number(draw.total_pool || 0), 0)
  const totalPayouts = (winners.data || []).reduce((sum, entry) => sum + Number(entry.payout || 0), 0)
  const activeSubscribers = users.data.users.filter((user) => user.user_metadata?.subscription_status === 'active').length

  return NextResponse.json({
    summary: {
      totalUsers: users.data.users.length,
      activeSubscribers,
      totalDraws: draws.count || 0,
      totalCharities: charities.count || 0,
      winnerCount: winners.count || 0,
      totalPrizePool: Number(totalPrizePool.toFixed(2)),
      totalPayouts: Number(totalPayouts.toFixed(2)),
    },
  })
}
