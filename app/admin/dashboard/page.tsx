'use client'
import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useRouter } from 'next/navigation'

type Booking = {
  id: string; date: string; client_name: string; client_email: string;
  client_phone: string; event_description: string; expected_guests: number;
  status: 'pending' | 'approved' | 'rejected'; created_at: string; admin_notes?: string;
}
type Keyholder = { id: string; name: string; phone: string; email: string; notes: string }
type AvailableDate = { id: string; date: string; notes: string }

type Tab = 'bookings' | 'dates' | 'keyholders'

export default function AdminDashboard() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('bookings')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [keyholders, setKeyholders] = useState<Keyholder[]>([])
  const [availableDates, setAvailableDates] = useState<AvailableDate[]>([])
  const [loading, setLoading] = useState(true)

  // Approve modal state
  const [approveBooking, setApproveBooking] = useState<Booking | null>(null)
  const [selectedKeyholder, setSelectedKeyholder] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  // New date form
  const [newDate, setNewDate] = useState('')
  const [newDateNotes, setNewDateNotes] = useState('')

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    setLoading(true)
    const [bRes, kRes, dRes] = await Promise.all([
      fetch('/api/admin/bookings'),
      fetch('/api/admin/keyholders'),
      fetch('/api/admin/available-dates'),
    ])
    if (bRes.status === 401) { router.push('/admin'); return }
    const [b, k, d] = await Promise.all([bRes.json(), kRes.json(), dRes.json()])
    setBookings(b)
    setKeyholders(k)
    setAvailableDates(d)
    setLoading(false)
  }

  async function handleApprove() {
    if (!approveBooking || !selectedKeyholder) return
    setActionLoading(true)
    await fetch(`/api/bookings/${approveBooking.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approve', keyholder_id: selectedKeyholder, admin_notes: adminNotes }),
    })
    setApproveBooking(null); setSelectedKeyholder(''); setAdminNotes('')
    setActionLoading(false)
    fetchAll()
  }

  async function handleReject(booking: Booking) {
    const notes = prompt('Optional: reason for rejection (will be sent to client)')
    setActionLoading(true)
    await fetch(`/api/bookings/${booking.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reject', admin_notes: notes || '' }),
    })
    setActionLoading(false)
    fetchAll()
  }

  async function addDate() {
    if (!newDate) return
    await fetch('/api/available-dates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: newDate, notes: newDateNotes }),
    })
    setNewDate(''); setNewDateNotes('')
    fetchAll()
  }

  async function removeDate(date: string) {
    if (!confirm(`Remove ${date} from available dates?`)) return
    await fetch('/api/available-dates', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date }),
    })
    fetchAll()
  }

  const pending = bookings.filter(b => b.status === 'pending')
  const tabStyle = (t: Tab) => ({
    padding: '10px 20px',
    background: tab === t ? 'var(--gold)' : 'transparent',
    color: tab === t ? '#0d0b0a' : 'var(--muted)',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'DM Sans, sans-serif',
    fontSize: 13,
    fontWeight: tab === t ? 500 : 400,
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    transition: 'all 0.15s',
  })

  const statusBadge = (status: string) => {
    const colors: any = {
      pending: { bg: 'rgba(201,168,76,0.15)', color: 'var(--gold)' },
      approved: { bg: 'rgba(39,174,96,0.15)', color: 'var(--success)' },
      rejected: { bg: 'rgba(192,57,43,0.15)', color: 'var(--danger)' },
    }
    const c = colors[status] || {}
    return (
      <span style={{ background: c.bg, color: c.color, padding: '3px 10px', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {status}
      </span>
    )
  }

  return (
    <main style={{ minHeight: '100vh', padding: '32px 24px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32 }}>
          <div>
            <div className="gold" style={{ letterSpacing: '0.3em', fontSize: 11, textTransform: 'uppercase', marginBottom: 8 }}>Admin Panel</div>
            <h1 style={{ fontSize: 28, margin: 0 }}>Bookings Dashboard</h1>
          </div>
          {pending.length > 0 && (
            <span style={{ background: 'var(--gold)', color: '#0d0b0a', padding: '6px 14px', fontSize: 13, fontWeight: 500 }}>
              {pending.length} pending
            </span>
          )}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 2, marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
          {(['bookings', 'dates', 'keyholders'] as Tab[]).map(t => (
            <button key={t} style={tabStyle(t)} onClick={() => setTab(t)}>
              {t === 'bookings' ? `Bookings${pending.length ? ` (${pending.length})` : ''}` : t === 'dates' ? 'Available Dates' : 'Keyholders'}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading...</p>
        ) : (
          <>
            {/* BOOKINGS TAB */}
            {tab === 'bookings' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {bookings.length === 0 && <p style={{ color: 'var(--muted)' }}>No bookings yet.</p>}
                {bookings.map(b => (
                  <div key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <span style={{ fontFamily: 'Playfair Display, serif', fontSize: 17 }}>
                          {format(parseISO(b.date), 'EEEE, d MMMM yyyy')}
                        </span>
                        <span style={{ marginLeft: 12 }}>{statusBadge(b.status)}</span>
                      </div>
                      <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                        {format(parseISO(b.created_at), 'd MMM yyyy, HH:mm')}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8, fontSize: 14 }}>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>NAME</span><br />{b.client_name}</div>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>EMAIL</span><br />{b.client_email}</div>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>PHONE</span><br />{b.client_phone || '—'}</div>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>GUESTS</span><br />{b.expected_guests || '—'}</div>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>EVENT</span><br />{b.event_description || '—'}</div>
                    </div>
                    {b.status === 'pending' && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button className="btn-primary" style={{ padding: '8px 18px' }}
                          onClick={() => { setApproveBooking(b); setSelectedKeyholder(keyholders[0]?.id || '') }}>
                          Approve
                        </button>
                        <button onClick={() => handleReject(b)}
                          style={{ padding: '8px 18px', background: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: 13 }}>
                          Reject
                        </button>
                      </div>
                    )}
                    {b.admin_notes && (
                      <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 4 }}>Note: {b.admin_notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* DATES TAB */}
            {tab === 'dates' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="card">
                  <h3 style={{ marginBottom: 16, fontSize: 16 }}>Add Available Date</h3>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div>
                      <label>Date</label>
                      <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} style={{ width: 180 }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <label>Notes (optional)</label>
                      <input value={newDateNotes} onChange={e => setNewDateNotes(e.target.value)} placeholder="e.g. Full bar access" />
                    </div>
                    <button className="btn-primary" onClick={addDate} style={{ marginBottom: 0, whiteSpace: 'nowrap' }}>
                      Add Date
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <h3 style={{ marginBottom: 8, fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                    Current Available Dates ({availableDates.length})
                  </h3>
                  {availableDates.length === 0 && <p style={{ color: 'var(--muted)' }}>No dates set yet.</p>}
                  {availableDates.sort((a, b) => a.date.localeCompare(b.date)).map(d => (
                    <div key={d.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px' }}>
                      <div>
                        <span style={{ fontFamily: 'Playfair Display, serif' }}>
                          {format(parseISO(d.date), 'EEEE, d MMMM yyyy')}
                        </span>
                        {d.notes && <span style={{ marginLeft: 12, color: 'var(--muted)', fontSize: 13 }}>{d.notes}</span>}
                      </div>
                      <button onClick={() => removeDate(d.date)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 18 }}>
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* KEYHOLDERS TAB */}
            {tab === 'keyholders' && (
              <div>
                <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>
                  Manage keyholder contact details. Add/edit them directly in your Supabase <code>keyholders</code> table.
                </p>
                {keyholders.length === 0 && (
                  <p style={{ color: 'var(--muted)' }}>No keyholders configured. Add one in Supabase.</p>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {keyholders.map(k => (
                    <div key={k.id} className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>NAME</span><br />{k.name}</div>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>PHONE</span><br />{k.phone || '—'}</div>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>EMAIL</span><br />{k.email || '—'}</div>
                      <div><span style={{ color: 'var(--muted)', fontSize: 11 }}>NOTES</span><br />{k.notes || '—'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Approve Modal */}
      {approveBooking && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 100 }}>
          <div className="card" style={{ maxWidth: 440, width: '100%' }}>
            <h3 style={{ marginBottom: 8 }}>Approve Booking</h3>
            <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>
              {approveBooking.client_name} — {format(parseISO(approveBooking.date), 'd MMMM yyyy')}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label>Assign Keyholder *</label>
                <select value={selectedKeyholder} onChange={e => setSelectedKeyholder(e.target.value)}>
                  <option value="">Select keyholder...</option>
                  {keyholders.map(k => (
                    <option key={k.id} value={k.id}>{k.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Admin Notes (optional, not sent to client)</label>
                <input value={adminNotes} onChange={e => setAdminNotes(e.target.value)} placeholder="Internal notes..." />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-primary" onClick={handleApprove}
                  disabled={!selectedKeyholder || actionLoading}>
                  {actionLoading ? 'Sending...' : 'Confirm & Send Email'}
                </button>
                <button onClick={() => setApproveBooking(null)}
                  style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--muted)', padding: '12px 20px', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: 13 }}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
