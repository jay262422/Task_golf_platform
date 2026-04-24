import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'

async function getUserFromToken(request: Request) {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.split(' ')[1]
  if (!token) {
    return { error: 'Missing authorization token' }
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data.user) {
    return { error: error?.message || 'Invalid token' }
  }
  return { user: data.user }
}

export async function GET(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const role = auth.user.user_metadata?.role || 'subscriber'
  return NextResponse.json({ role, email: auth.user.email })
}
