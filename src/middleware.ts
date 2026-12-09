import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const isAuth = !!token
    const isAuthPage = req.nextUrl.pathname.startsWith('/auth')

    if (isAuthPage) {
      if (isAuth) {
        return NextResponse.redirect(new URL('/', req.url))
      }
      return null
    }

    if (!isAuth) {
      let from = req.nextUrl.pathname
      if (req.nextUrl.search) {
        from += req.nextUrl.search
      }

      return NextResponse.redirect(
        new URL(`/auth/signin?from=${encodeURIComponent(from)}`, req.url)
      )
    }

    // Check role-based access for API routes
    if (req.nextUrl.pathname.startsWith('/api')) {
      const userRole = token?.role
      
      // Admin-only API routes
      if (req.nextUrl.pathname.startsWith('/api/users') && userRole !== 'ADMIN') {
        return NextResponse.json({ error: 'Kamu nggak punya akses untuk ini' }, { status: 403 })
      }
    }

    return null
  },
  {
    callbacks: {
      // Let the middleware function above decide
      authorized: () => true,
    },
  }
)

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (NextAuth.js auth API routes, including register)
     * - api/cron (checks its own Cron token or admin session)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api/auth|api/cron|_next/static|_next/image|favicon.ico).*)',
  ],
}
