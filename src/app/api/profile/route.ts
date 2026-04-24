import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'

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

  return NextResponse.json({
    profile: {
      email: auth.user.email,
      metadata: auth.user.user_metadata || {},
    },
  })
}

export async function PATCH(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const { full_name, charity_selected, charity_contribution_percent } = await request.json()
  const updates: Record<string, string | number> = {}

  if (typeof full_name === 'string') {
    updates.full_name = full_name.trim()
  }

  if (typeof charity_selected === 'string') {
    updates.charity_selected = charity_selected
  }

  if (charity_contribution_percent !== undefined) {
    const contribution = Number(charity_contribution_percent)
    if (!Number.isInteger(contribution) || contribution < 10 || contribution > 100) {
      return NextResponse.json({ error: 'Charity contribution must be a whole number between 10 and 100.' }, { status: 400 })
    }

    updates.charity_contribution_percent = contribution
  }

  const { data, error } = await supabaseAdmin.auth.admin.updateUserById(auth.user.id, {
    user_metadata: {
      ...(auth.user.user_metadata || {}),
      ...updates,
    },
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ user: data.user })
}
