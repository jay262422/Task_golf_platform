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
    .from('winner_claims')
    .select('id, entry_id, proof_summary, proof_link, verification_status, payout_status, admin_notes, submitted_at, reviewed_at, paid_at')
    .eq('user_id', auth.user.id)
    .order('submitted_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ claims: data || [] })
}

export async function POST(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const { entryId, proofSummary, proofLink } = await request.json()

  if (!entryId || !proofSummary) {
    return NextResponse.json({ error: 'Entry and proof summary are required' }, { status: 400 })
  }

  const { data: entry, error: entryError } = await supabaseAdmin
    .from('entries')
    .select('id, user_id, user_email, payout')
    .eq('id', entryId)
    .eq('user_id', auth.user.id)
    .single()

  if (entryError || !entry) {
    return NextResponse.json({ error: formatSupabaseTableError(entryError?.message || 'Winning entry not found') }, { status: 404 })
  }

  if (Number(entry.payout || 0) <= 0) {
    return NextResponse.json({ error: 'Only winning entries can have a claim submitted' }, { status: 400 })
  }

  const { data: existingClaim, error: existingClaimError } = await supabaseAdmin
    .from('winner_claims')
    .select('id')
    .eq('entry_id', entryId)
    .single()

  if (existingClaimError && existingClaimError.code !== 'PGRST116') {
    return NextResponse.json({ error: formatSupabaseTableError(existingClaimError.message) }, { status: 500 })
  }

  if (existingClaim) {
    return NextResponse.json({ error: 'A claim already exists for this winning entry' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('winner_claims')
    .insert([
      {
        entry_id: entry.id,
        user_id: auth.user.id,
        user_email: entry.user_email,
        proof_summary: proofSummary,
        proof_link: proofLink || null,
      },
    ])
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ claim: data })
}
