import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  // Pass through - Supabase auth disabled until env vars configured
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
