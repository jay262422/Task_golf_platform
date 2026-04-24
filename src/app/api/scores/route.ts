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

function normalizeScoreDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) {
    return null
  }

  return value
}

async function trimScoresToLatestFive(userId: string) {
  const { data: scores, error } = await supabaseAdmin
    .from('scores')
    .select('id')
    .eq('user_id', userId)
    .order('score_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error || !scores || scores.length <= 5) return

  const idsToDelete = scores.slice(5).map((item) => item.id)
  if (!idsToDelete.length) return

  await supabaseAdmin.from('scores').delete().in('id', idsToDelete)
}

export async function GET(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const { data, error } = await supabaseAdmin
    .from('scores')
    .select('id, score, score_date, created_at')
    .eq('user_id', auth.user.id)
    .order('score_date', { ascending: false })
    .limit(5)

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ scores: data })
}

export async function POST(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const { score, scoreDate } = await request.json()
  const value = Number(score)
  const normalizedScoreDate = normalizeScoreDate(scoreDate)

  if (!Number.isInteger(value) || value < 1 || value > 45) {
    return NextResponse.json({ error: 'Score must be an integer between 1 and 45' }, { status: 400 })
  }

  if (!normalizedScoreDate) {
    return NextResponse.json({ error: 'A valid score date is required' }, { status: 400 })
  }

  const { data: existing, error: existingError } = await supabaseAdmin
    .from('scores')
    .select('id')
    .eq('user_id', auth.user.id)
    .eq('score_date', normalizedScoreDate)
    .single()

  if (existingError && existingError.code !== 'PGRST116') {
    return NextResponse.json({ error: formatSupabaseTableError(existingError.message) }, { status: 500 })
  }

  if (existing) {
    return NextResponse.json({ error: 'A score already exists for that date' }, { status: 400 })
  }

  const { error } = await supabaseAdmin.from('scores').insert([
    {
      user_id: auth.user.id,
      score: value,
      score_date: normalizedScoreDate,
    },
  ])

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  await trimScoresToLatestFive(auth.user.id)

  return NextResponse.json({ success: true })
}

export async function PATCH(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const { id, score, scoreDate } = await request.json()
  const value = Number(score)
  const normalizedScoreDate = normalizeScoreDate(scoreDate)

  if (!id) {
    return NextResponse.json({ error: 'Score id is required' }, { status: 400 })
  }

  if (!Number.isInteger(value) || value < 1 || value > 45) {
    return NextResponse.json({ error: 'Score must be an integer between 1 and 45' }, { status: 400 })
  }

  if (!normalizedScoreDate) {
    return NextResponse.json({ error: 'A valid score date is required' }, { status: 400 })
  }

  const { data: duplicate, error: duplicateError } = await supabaseAdmin
    .from('scores')
    .select('id')
    .eq('user_id', auth.user.id)
    .eq('score_date', normalizedScoreDate)
    .neq('id', id)
    .single()

  if (duplicateError && duplicateError.code !== 'PGRST116') {
    return NextResponse.json({ error: formatSupabaseTableError(duplicateError.message) }, { status: 500 })
  }

  if (duplicate) {
    return NextResponse.json({ error: 'A score already exists for that date' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('scores')
    .update({
      score: value,
      score_date: normalizedScoreDate,
    })
    .eq('id', id)
    .eq('user_id', auth.user.id)
    .select('id, score, score_date, created_at')
    .single()

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ score: data })
}

export async function DELETE(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const requestUrl = new URL(request.url)
  const id = requestUrl.searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'Score id is required' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('scores')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.user.id)

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
