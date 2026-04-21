import { NextResponse } from 'next/server'
import { getAdminAuthCookieName } from '@/lib/auth'

export async function POST() {
  const res = NextResponse.json({ success: true })
  res.cookies.set(getAdminAuthCookieName(), '', { maxAge: 0, path: '/' })
  return res
}
