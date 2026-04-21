import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.EMAIL_FROM!
const BAR_NAME = process.env.NEXT_PUBLIC_BAR_NAME || 'The Bar'

// Notify admin of a new booking request
export async function sendAdminNotification(booking: {
  id: string
  client_name: string
  client_email: string
  client_phone?: string
  date: string
  event_description?: string
  expected_guests?: number
}) {
  const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin`
  await resend.emails.send({
    from: FROM,
    to: process.env.ADMIN_EMAIL!,
    subject: `New Booking Request — ${booking.date}`,
    html: `
      <h2>New Booking Request for ${BAR_NAME}</h2>
      <table style="font-family:sans-serif;font-size:15px;border-collapse:collapse">
        <tr><td style="padding:6px 16px 6px 0;color:#666">Date</td><td><strong>${booking.date}</strong></td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#666">Name</td><td>${booking.client_name}</td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#666">Email</td><td>${booking.client_email}</td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#666">Phone</td><td>${booking.client_phone || '—'}</td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#666">Guests</td><td>${booking.expected_guests || '—'}</td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#666">Event</td><td>${booking.event_description || '—'}</td></tr>
      </table>
      <br>
      <a href="${adminUrl}" style="background:#111;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;font-family:sans-serif">
        Review in Admin Panel →
      </a>
    `,
  })
}

// Notify client that booking was approved, with keyholder details
export async function sendApprovalEmail(booking: {
  client_name: string
  client_email: string
  date: string
}, keyholder: {
  name: string
  phone?: string
  email?: string
  notes?: string
}) {
  await resend.emails.send({
    from: FROM,
    to: booking.client_email,
    subject: `Your booking at ${BAR_NAME} is confirmed! 🎉`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto">
        <h2 style="color:#111">Your booking is confirmed!</h2>
        <p>Hi ${booking.client_name},</p>
        <p>Great news — your booking at <strong>${BAR_NAME}</strong> on <strong>${booking.date}</strong> has been approved.</p>
        
        <div style="background:#f5f5f5;border-radius:8px;padding:20px;margin:24px 0">
          <h3 style="margin:0 0 12px;color:#111">Your Keyholder Contact</h3>
          <p style="margin:4px 0"><strong>${keyholder.name}</strong></p>
          ${keyholder.phone ? `<p style="margin:4px 0">📞 ${keyholder.phone}</p>` : ''}
          ${keyholder.email ? `<p style="margin:4px 0">✉️ ${keyholder.email}</p>` : ''}
          ${keyholder.notes ? `<p style="margin:12px 0 0;color:#555;font-size:14px">${keyholder.notes}</p>` : ''}
        </div>

        <p style="color:#555;font-size:14px">Please contact your keyholder at least 24 hours before your event to arrange access.</p>
        <p style="color:#555;font-size:14px">See you there!</p>
        <p style="color:#999;font-size:12px;margin-top:32px">${BAR_NAME}</p>
      </div>
    `,
  })
}

// Notify client that booking was rejected
export async function sendRejectionEmail(booking: {
  client_name: string
  client_email: string
  date: string
}, adminNotes?: string) {
  await resend.emails.send({
    from: FROM,
    to: booking.client_email,
    subject: `Update on your booking request — ${BAR_NAME}`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto">
        <h2 style="color:#111">Booking Update</h2>
        <p>Hi ${booking.client_name},</p>
        <p>Unfortunately we're unable to confirm your booking at <strong>${BAR_NAME}</strong> for <strong>${booking.date}</strong>.</p>
        ${adminNotes ? `<p style="background:#fff3f3;padding:12px;border-radius:6px;color:#555">${adminNotes}</p>` : ''}
        <p>Feel free to check other available dates or get in touch with us directly.</p>
        <p style="color:#999;font-size:12px;margin-top:32px">${BAR_NAME}</p>
      </div>
    `,
  })
}
