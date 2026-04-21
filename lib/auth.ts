import { cookies } from 'next/headers'

const ADMIN_SESSION_COOKIE = 'bar_admin_session'

export function isAdminAuthenticated(): boolean {
  const cookieStore = cookies()
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)
  return session?.value === process.env.ADMIN_PASSWORD
}

export function getAdminAuthCookieName() {
  return ADMIN_SESSION_COOKIE
}
