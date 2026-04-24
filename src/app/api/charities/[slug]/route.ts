import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'
import { formatSupabaseTableError } from '@/lib/supabase-errors'

export async function GET(_: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params

  const { data, error } = await supabaseAdmin
    .from('charities')
    .select('*')
    .eq('slug', slug)
    .eq('active', true)
    .single()

  if (error) {
    const status = error.code === 'PGRST116' ? 404 : 500
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status })
  }

  return NextResponse.json({ charity: data })
}
