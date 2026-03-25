import NextAuth from 'next-auth'
import { authConfig } from '@/lib/auth.config'
import { NextResponse } from 'next/server'

const { auth } = NextAuth(authConfig)

const PUBLIC_ROUTES = ['/login', '/register']
const PUBLIC_API_PREFIX = '/api/auth'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default auth(function proxy(req: any) {
  const { nextUrl } = req
  const session = req.auth

  const isPublicRoute =
    PUBLIC_ROUTES.some((route) => nextUrl.pathname.startsWith(route)) ||
    nextUrl.pathname.startsWith(PUBLIC_API_PREFIX)

  if (isPublicRoute) {
    return NextResponse.next()
  }

  if (!session) {
    const loginUrl = new URL('/login', nextUrl.origin)
    loginUrl.searchParams.set('callbackUrl', nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  const role = session?.user?.role
  const pathname = nextUrl.pathname

  if (pathname.startsWith('/admin/')) {
    if (role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', nextUrl.origin))
    }
  } else if (pathname.startsWith('/teacher/')) {
    if (role !== 'ADMIN' && role !== 'TEACHER') {
      return NextResponse.redirect(new URL('/dashboard', nextUrl.origin))
    }
  } else if (pathname.startsWith('/parent/')) {
    if (role !== 'ADMIN' && role !== 'PARENT') {
      return NextResponse.redirect(new URL('/dashboard', nextUrl.origin))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
