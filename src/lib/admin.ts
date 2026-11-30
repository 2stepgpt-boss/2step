import type { AstroCookies } from 'astro';
import { getSupabaseAdmin } from './supabase';

const accessCookie = 'af_admin_access';
const refreshCookie = 'af_admin_refresh';
// Local presentation shortcut only. Production always requires Supabase Auth.
const localPreviewEmail = 'riegal.evip@gmail.com';

type AdminIdentity = { email: string; role: 'administrator' | 'editor' | 'reviewer' };

function allowedEmails() {
  return (import.meta.env.ADMIN_ALLOWED_EMAILS || '')
    .split(',').map((email: string) => email.trim().toLowerCase()).filter(Boolean);
}

export async function getAdminIdentity(cookies: AstroCookies): Promise<AdminIdentity | null> {
  if (import.meta.env.DEV) return { email: localPreviewEmail, role: 'administrator' };
  const accessToken = cookies.get(accessCookie)?.value;
  const installationId = import.meta.env.INSTALLATION_ID;
  if (!accessToken || !installationId) return null;
  const supabase = getSupabaseAdmin();
  const { data: userResult } = await supabase.auth.getUser(accessToken);
  const email = userResult.user?.email?.toLowerCase();
  if (!email) return null;
  const { data } = await supabase.from('dashboard_users').select('role').eq('installation_id', installationId).eq('email', email).maybeSingle();
  if (data?.role) return { email, role: data.role as AdminIdentity['role'] };
  if (allowedEmails().includes(email)) return { email, role: 'administrator' };
  return null;
}

export async function requireAdmin(cookies: AstroCookies) {
  const identity = await getAdminIdentity(cookies);
  if (!identity) throw new Error('UNAUTHENTICATED');
  return identity;
}

export async function isAllowedDashboardEmail(email: string) {
  const installationId = import.meta.env.INSTALLATION_ID;
  const normalised = email.trim().toLowerCase();
  if (!installationId || !normalised) return false;
  if (allowedEmails().includes(normalised)) return true;
  const { data } = await getSupabaseAdmin().from('dashboard_users').select('id').eq('installation_id', installationId).eq('email', normalised).maybeSingle();
  return Boolean(data);
}

export function setAdminSession(cookies: AstroCookies, session: { access_token: string; refresh_token: string }) {
  const secure = import.meta.env.PROD;
  const options = { httpOnly: true, sameSite: 'lax' as const, secure, path: '/', maxAge: 60 * 60 * 24 * 7 };
  cookies.set(accessCookie, session.access_token, options);
  cookies.set(refreshCookie, session.refresh_token, options);
}

export function clearAdminSession(cookies: AstroCookies) {
  cookies.delete(accessCookie, { path: '/' });
  cookies.delete(refreshCookie, { path: '/' });
}
