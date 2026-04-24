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

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function GET(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  if (auth.user.user_metadata?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { data, error } = await supabaseAdmin.from('charities').select('*').order('created_at', { ascending: false })
  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }
  return NextResponse.json({ charities: data })
}

export async function POST(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  if (auth.user.user_metadata?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { name, description, impact_summary, location, image_url, support_url, upcoming_event, featured, active } = await request.json()
  if (!name || !description) {
    return NextResponse.json({ error: 'Name and description are required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin.from('charities').insert([{
    slug: slugify(name),
    name,
    description,
    impact_summary: impact_summary || null,
    location: location || null,
    image_url: image_url || null,
    support_url: support_url || null,
    upcoming_event: upcoming_event || null,
    featured: Boolean(featured),
    active: Boolean(active),
  }]).select().single()

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ charity: data })
}

export async function PATCH(request: Request) {
  const auth = await getUserFromToken(request)
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  if (auth.user.user_metadata?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id, updates } = await request.json()
  if (!id || !updates) {
    return NextResponse.json({ error: 'Missing id or updates' }, { status: 400 })
  }

  const nextUpdates = {
    ...updates,
    ...(typeof updates.name === 'string' ? { slug: slugify(updates.name) } : {}),
  }

  const { data, error } = await supabaseAdmin.from('charities').update(nextUpdates).eq('id', id).select().single()
  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ charity: data })
}
