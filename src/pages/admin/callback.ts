import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';
import { setAdminSession } from '../../lib/admin';

export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const code = url.searchParams.get('code');
  if (!code) return redirect('/admin?error=missing_link');
  const { data, error } = await getSupabaseAdmin().auth.exchangeCodeForSession(code);
  if (error || !data.session) return redirect('/admin?error=invalid_link');
  setAdminSession(cookies, data.session);
  return redirect('/admin');
};
