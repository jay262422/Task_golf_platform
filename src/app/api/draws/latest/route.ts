import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'
import { formatSupabaseTableError } from '@/lib/supabase-errors'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('draws')
    .select('id, created_at, winning_numbers, total_pool, rollover_amount, status')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error) {
    return NextResponse.json({ error: formatSupabaseTableError(error.message) }, { status: 500 })
  }

  return NextResponse.json({ draw: data })
}
