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

  const { data, error } = await supabaseAdmin
    .from('entries')
    .select('id, created_at, numbers, match_count, prize_tier, payout')
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  const totalEntries = data?.length || 0
  const winningEntries = (data || []).filter((entry) => entry.payout > 0)
  const totalWon = winningEntries.reduce((sum, entry) => sum + Number(entry.payout || 0), 0)

  return NextResponse.json({
    entries: data || [],
    summary: {
      totalEntries,
      winningEntries: winningEntries.length,
      totalWon: Number(totalWon.toFixed(2)),
    },
  })
}
