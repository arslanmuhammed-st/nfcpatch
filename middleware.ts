import { type NextRequest } from 'next/server'
import { updateAuthSession } from '@backend/auth/guard'

export async function middleware(request: NextRequest) {
  return await updateAuthSession(request)
}

export const config = {
  matcher: ['/dashboard/:path*', '/login'],
}
