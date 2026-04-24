import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'
import { notifyClaimStatusUpdated } from '@/lib/notifications'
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

  const { data, error } = await supabaseAdmin
    .from('winner_claims')
    .select('id, entry_id, user_id, user_email, proof_summary, proof_link, verification_status, payout_status, admin_notes, submitted_at, reviewed_at, paid_at')
    .order('submitted_at', { ascending: false })
    .limit(30)

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ claims: data || [] })
}

export async function PATCH(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  if (auth.user.user_metadata?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id, verificationStatus, payoutStatus, adminNotes } = await request.json()
  if (!id) {
    return NextResponse.json({ error: 'Claim id is required' }, { status: 400 })
  }

  const updates: Record<string, string | null> = {
    admin_notes: adminNotes ?? null,
  }

  if (verificationStatus) {
    updates.verification_status = verificationStatus
    updates.reviewed_at = new Date().toISOString()
  }

  if (payoutStatus) {
    updates.payout_status = payoutStatus
    if (payoutStatus === 'paid') {
      updates.paid_at = new Date().toISOString()
    }
  }

  const { data, error } = await supabaseAdmin
    .from('winner_claims')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  if (data.user_email) {
    await notifyClaimStatusUpdated(
      data.user_email,
      data.verification_status,
      data.payout_status,
      data.admin_notes
    )
  }

  return NextResponse.json({ claim: data })
}
