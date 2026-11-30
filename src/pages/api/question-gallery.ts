import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

export const GET: APIRoute = async () => {
  try {
    const installationId = import.meta.env.INSTALLATION_ID;
    if (!installationId) throw new Error('Missing installation');
    const { data, error } = await getSupabaseAdmin().rpc('get_public_question_gallery', { p_installation_id: installationId, p_limit: 20 });
    if (error) throw error;
    return Response.json({ questions: data || [] });
  } catch {
    // A new installation is intentionally allowed to start with the curated
    // client fallback until migration 0007 is applied and questions are approved.
    return Response.json({ questions: [] });
  }
};
