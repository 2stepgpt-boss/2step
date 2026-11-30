import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { isAllowedDashboardEmail } from '../../../../lib/admin';

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const { email } = await request.json();
    if (typeof email !== 'string' || !email.includes('@') || !(await isAllowedDashboardEmail(email))) {
      return Response.json({ error: 'This email is not authorised for the dashboard.' }, { status: 403 });
    }
    const redirectTo = new URL('/admin/callback', url).toString();
    const { error } = await getSupabaseAdmin().auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { emailRedirectTo: redirectTo } });
    if (error) throw error;
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'We could not send a sign-in link. Check Supabase Auth and redirect URL settings.' }, { status: 503 });
  }
};
