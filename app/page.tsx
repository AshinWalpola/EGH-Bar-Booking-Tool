'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { format, addDays, isBefore, parseISO, startOfDay } from 'date-fns'

const BAR_NAME = process.env.NEXT_PUBLIC_BAR_NAME || 'The Bar'

export default function BookingPage() {
  const [availableDates, setAvailableDates] = useState<string[]>([])
  const [selectedDates, setSelectedDates] = useState<string[]>([])
  const [form, setForm] = useState({
    client_name: '', client_email: '', client_phone: '',
    event_description: '', expected_guests: '',
  })
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const minBookingDate = addDays(startOfDay(new Date()), 7)

  useEffect(() => {
    supabase.from('available_dates').select('date').then(({ data }) => {
      if (data) {
        const valid = data
          .map(r => r.date)
          .filter(d => !isBefore(parseISO(d), minBookingDate))
        setAvailableDates(valid.sort())
      }
    })
  }, [])

  function toggleDate(date: string) {
    setSelectedDates(prev =>
      prev.includes(date) ? prev.filter(d => d !== date) : [...prev, date].sort()
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selectedDates.length === 0) return setErrorMsg('Please select at least one date.')
    setStatus('loading')
    setErrorMsg('')

    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, dates: selectedDates }),
    })

    if (res.ok) {
      setStatus('success')
    } else {
      const data = await res.json()
      setErrorMsg(data.error || 'Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="card" style={{ maxWidth: 480, width: '100%', textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✦</div>
          <h2 style={{ marginBottom: 12 }}>Request Received</h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
            Your booking request has been sent. We'll review it and get back to you at <strong style={{ color: 'var(--text)' }}>{form.client_email}</strong>.
          </p>
          <div style={{ marginTop: 32, borderTop: '1px solid var(--border)', paddingTop: 24 }}>
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>Requested dates:</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 }}>
              {selectedDates.map(d => (
                <span key={d} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', padding: '4px 12px', fontSize: 13 }}>
                  {format(parseISO(d), 'EEE, d MMM yyyy')}
                </span>
              ))}
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main style={{ minHeight: '100vh', padding: '48px 24px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <img
            src="/EGH_Bar_Logo.jpeg"
            alt="EGH Bar"
            style={{ height: 100, marginBottom: 24, objectFit: 'contain', display: 'block', margin: '0 auto 24px' }}
          />
          <div className="gold" style={{ letterSpacing: '0.3em', fontSize: 11, textTransform: 'uppercase', marginBottom: 16 }}>
            Private Hire
          </div>
          <h1 style={{ fontSize: 'clamp(32px, 6vw, 56px)', lineHeight: 1.1, marginBottom: 16 }}>
            Book {BAR_NAME}
          </h1>
          <p style={{ color: 'var(--muted)', maxWidth: 400, margin: '0 auto', lineHeight: 1.7 }}>
            Reserve our Bar for your private rental. Select your preferred dates and we'll be in touch within 48 hours.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {/* Date Selection */}
          <div className="card">
            <h3 style={{ marginBottom: 4, fontSize: 18 }}>Select Dates</h3>
            <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>
              Bookings require at least 7 days notice. Select one or more available dates.
            </p>
            {availableDates.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontStyle: 'italic' }}>No dates currently available. Check back soon.</p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {availableDates.map(date => {
                  const selected = selectedDates.includes(date)
                  return (
                    <button
                      key={date}
                      type="button"
                      onClick={() => toggleDate(date)}
                      style={{
                        padding: '10px 18px',
                        border: `1px solid ${selected ? 'var(--gold)' : 'var(--border)'}`,
                        background: selected ? 'rgba(201,168,76,0.12)' : 'var(--surface2)',
                        color: selected ? 'var(--gold)' : 'var(--text)',
                        cursor: 'pointer',
                        fontSize: 14,
                        fontFamily: 'DM Sans, sans-serif',
                        transition: 'all 0.15s',
                      }}
                    >
                      {format(parseISO(date), 'EEE, d MMM yyyy')}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Contact Details */}
          <div className="card">
            <h3 style={{ marginBottom: 20, fontSize: 18 }}>Your Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ gridColumn: '1/-1' }}>
                <label>Full Name *</label>
                <input required value={form.client_name}
                  onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))}
                  placeholder="Jane Smith" />
              </div>
              <div>
                <label>Email Address *</label>
                <input required type="email" value={form.client_email}
                  onChange={e => setForm(f => ({ ...f, client_email: e.target.value }))}
                  placeholder="jane@example.com" />
              </div>
              <div>
                <label>Phone Number</label>
                <input type="tel" value={form.client_phone}
                  onChange={e => setForm(f => ({ ...f, client_phone: e.target.value }))}
                  placeholder="+49 123 456 789" />
              </div>
              <div>
                <label>Expected Guests</label>
                <input type="number" min="1" value={form.expected_guests}
                  onChange={e => setForm(f => ({ ...f, expected_guests: e.target.value }))}
                  placeholder="e.g. 40" />
              </div>
              <div>
                <label>Event Type</label>
                <input value={form.event_description}
                  onChange={e => setForm(f => ({ ...f, event_description: e.target.value }))}
                  placeholder="e.g. Birthday party, corporate event..." />
              </div>
            </div>
          </div>

          {errorMsg && (
            <p style={{ color: 'var(--danger)', fontSize: 14, padding: '10px 14px', background: 'rgba(192,57,43,0.1)', border: '1px solid rgba(192,57,43,0.3)' }}>
              {errorMsg}
            </p>
          )}

          <button className="btn-primary" type="submit" disabled={status === 'loading'}
            style={{ alignSelf: 'flex-start' }}>
            {status === 'loading' ? 'Sending...' : 'Submit Booking Request →'}
          </button>
        </form>
      </div>
    </main>
  )
}