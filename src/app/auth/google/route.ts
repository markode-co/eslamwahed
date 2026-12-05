import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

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

export async function GET(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_EW_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_EW_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const siteUrl = appOrigin(request);
  const next = safeNext(request.nextUrl.searchParams.get('next'));
  if (!supabaseUrl || !anonKey) return NextResponse.redirect(new URL('/auth/login?error=oauth_config', request.url));

  const callback = new URL('/auth/callback', siteUrl);
  callback.searchParams.set('next', next);
  const cookiesToSet: { name: string; value: string; options: CookieOptions }[] = [];
  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies: { name: string; value: string; options: CookieOptions }[]) => { cookiesToSet.push(...cookies); },
    },
  });
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: callback.toString(), queryParams: { prompt: 'select_account' } },
  });
  if (error || !data.url) return NextResponse.redirect(new URL('/auth/login?error=oauth_start', request.url));

  const response = NextResponse.redirect(data.url, 303);
  response.headers.set('Cache-Control', 'no-store');
  for (const cookie of cookiesToSet) response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
