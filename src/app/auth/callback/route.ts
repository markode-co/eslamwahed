import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function safeNext(value: string | null) {
  return value?.startsWith('/') && !value.startsWith('//') ? value : '/account';
}

function appOrigin(request: NextRequest) {
  if (process.env.NODE_ENV === 'development') return request.nextUrl.origin;
  const configured = process.env.NEXT_PUBLIC_EW_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return new URL(configured).origin;
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0].trim();
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim() || 'https';
  return forwardedHost ? `${forwardedProto}://${forwardedHost}` : request.nextUrl.origin;
}

function loginError(request: NextRequest, code: string) {
  const login = new URL('/auth/login', appOrigin(request));
  login.searchParams.set('next', safeNext(request.nextUrl.searchParams.get('next')));
  login.searchParams.set('error', code);
  return NextResponse.redirect(login, 303);
}

export async function GET(request: NextRequest) {
  const authError = request.nextUrl.searchParams.get('error');
  if (authError) {
    const description = (request.nextUrl.searchParams.get('error_description') ?? '').toLowerCase();
    if (description.includes('provider') && description.includes('enabled')) return loginError(request, 'oauth_provider');
    if (description.includes('redirect') && (description.includes('allow') || description.includes('url'))) return loginError(request, 'oauth_redirect');
    return loginError(request, 'oauth_denied');
  }

  const code = request.nextUrl.searchParams.get('code');
  const supabaseUrl = process.env.NEXT_PUBLIC_EW_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_EW_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!code || !supabaseUrl || !anonKey) return loginError(request, 'oauth_callback');

  const cookiesToSet: { name: string; value: string; options: CookieOptions }[] = [];
  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies: { name: string; value: string; options: CookieOptions }[]) => { cookiesToSet.push(...cookies); },
    },
  });
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return loginError(request, 'oauth_exchange');

  const destination = new URL(safeNext(request.nextUrl.searchParams.get('next')), appOrigin(request));
  const response = NextResponse.redirect(destination, 303);
  response.headers.set('Cache-Control', 'no-store');
  for (const cookie of cookiesToSet) response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
