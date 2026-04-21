import { NextRequest, NextResponse } from 'next/server'

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Protect all /admin/dashboard routes
  if (pathname.startsWith('/admin/dashboard')) {
    const session = req.cookies.get('bar_admin_session')
    if (session?.value !== process.env.ADMIN_PASSWORD) {
      return NextResponse.redirect(new URL('/admin', req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/dashboard/:path*'],
}
