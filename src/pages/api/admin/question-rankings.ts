import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

export const GET: APIRoute = async ({ cookies, url }) => {
  try { await requireAdmin(cookies); } catch { return Response.json({ error: 'Sign in required.' }, { status: 401 }); }
  const installationId = import.meta.env.INSTALLATION_ID;
  if (!installationId) return Response.json({ error: 'Installation is not configured.' }, { status: 503 });
  const days = url.searchParams.get('days') === '90' ? 90 : 30;
  try {
    const { data, error } = await getSupabaseAdmin().rpc('get_question_intelligence_rankings', { p_installation_id: installationId, p_days: days });
    if (error) throw error;
    return Response.json({ rankings: data || [] });
  } catch { return Response.json({ error: 'Question rankings are unavailable. Check that migration 0012 has been applied.' }, { status: 503 }); }
};
