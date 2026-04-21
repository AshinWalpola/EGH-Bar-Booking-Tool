import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendApprovalEmail, sendRejectionEmail } from '@/lib/emails'
import { isAdminAuthenticated } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { action, keyholder_id, admin_notes } = await req.json()

  if (!['approve', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  // Fetch the booking
  const { data: booking, error: fetchError } = await supabaseAdmin
    .from('bookings').select('*').eq('id', params.id).single()
  if (fetchError || !booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
  }

  if (action === 'approve') {
    if (!keyholder_id) {
      return NextResponse.json({ error: 'keyholder_id required for approval' }, { status: 400 })
    }

    // Fetch keyholder
    const { data: keyholder } = await supabaseAdmin
      .from('keyholders').select('*').eq('id', keyholder_id).single()
    if (!keyholder) {
      return NextResponse.json({ error: 'Keyholder not found' }, { status: 404 })
    }

    // Update booking
    await supabaseAdmin.from('bookings').update({
      status: 'approved', keyholder_id, admin_notes: admin_notes || null
    }).eq('id', params.id)

    // Send approval email
    await sendApprovalEmail(booking, keyholder)

    return NextResponse.json({ success: true })
  }

  // Reject
  await supabaseAdmin.from('bookings').update({
    status: 'rejected', admin_notes: admin_notes || null
  }).eq('id', params.id)

  await sendRejectionEmail(booking, admin_notes)

  return NextResponse.json({ success: true })
}
