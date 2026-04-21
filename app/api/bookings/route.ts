import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendAdminNotification } from '@/lib/emails'
import { addDays, parseISO, isBefore, startOfDay } from 'date-fns'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { client_name, client_email, client_phone, event_description, expected_guests, dates } = body

    if (!client_name || !client_email || !dates?.length) {
      return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 })
    }

    const minDate = addDays(startOfDay(new Date()), 7)

    // Validate each date
    for (const date of dates) {
      // 7-day window check
      if (isBefore(parseISO(date), minDate)) {
        return NextResponse.json({ error: `Date ${date} is within the 7-day booking window.` }, { status: 400 })
      }
      // Must be in available_dates
      const { data: available } = await supabaseAdmin
        .from('available_dates').select('id').eq('date', date).single()
      if (!available) {
        return NextResponse.json({ error: `Date ${date} is not available.` }, { status: 400 })
      }
      // No duplicate pending/approved bookings
      const { data: existing } = await supabaseAdmin
        .from('bookings').select('id').eq('date', date).in('status', ['pending', 'approved']).single()
      if (existing) {
        return NextResponse.json({ error: `Date ${date} already has a booking request.` }, { status: 409 })
      }
    }

    // Insert one booking row per date
    const inserts = dates.map((date: string) => ({
      date, client_name, client_email, client_phone: client_phone || null,
      event_description: event_description || null,
      expected_guests: expected_guests ? parseInt(expected_guests) : null,
      status: 'pending',
    }))

    const { error } = await supabaseAdmin.from('bookings').insert(inserts)
    if (error) throw error

    // Notify admin (send one email summarising all dates)
    await sendAdminNotification({
      id: 'multi', client_name, client_email,
      client_phone, date: dates.join(', '),
      event_description, expected_guests,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Booking error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
