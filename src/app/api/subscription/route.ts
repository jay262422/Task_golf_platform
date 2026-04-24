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

  const { data: subscription, error } = await supabaseAdmin
    .from('subscriptions')
    .select('*')
    .eq('user_id', auth.user.id)
    .single()

  if (error && error.code === 'PGRST116') {
    return NextResponse.json({ subscription: null })
  }

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ subscription })
}
