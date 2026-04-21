import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { isAdminAuthenticated } from '@/lib/auth'

// Add an available date
export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { date, notes } = await req.json()
  if (!date) return NextResponse.json({ error: 'date required' }, { status: 400 })

  const { error } = await supabaseAdmin.from('available_dates').insert({ date, notes })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}

// Remove an available date
export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { date } = await req.json()
  await supabaseAdmin.from('available_dates').delete().eq('date', date)
  return NextResponse.json({ success: true })
}
