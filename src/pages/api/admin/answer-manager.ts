import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

export const GET: APIRoute = async ({ cookies }) => {
  try {
    await requireAdmin(cookies);
    const installationId = import.meta.env.INSTALLATION_ID;
    if (!installationId) throw new Error('Installation is not configured');
    const db = getSupabaseAdmin();
    const documents = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from('knowledge_documents').select('id,document_id,title,category,version,source_type,approval_status,access_level,content,answer_summary,key_points,approved_insight,related_questions').eq('installation_id', installationId).order('id').range(offset, offset + 499);
      if (error) throw error;
      documents.push(...(data || []));
      if (!data || data.length < 500) break;
    }
    const { data: questions, error } = await db.from('question_intelligence').select('id,canonical_question,document_id,category,approval_status,gallery_status,display_priority,review_due_at,owner_email').eq('installation_id', installationId);
    if (error) throw error;
    return Response.json({ documents, questions: questions || [] });
  } catch { return Response.json({ error: 'Unable to load the question and answer library.' }, { status: 503 }); }
};

export const PATCH: APIRoute = async ({ cookies, request }) => {
  try {
    const identity = await requireAdmin(cookies);
    if (!['administrator', 'reviewer'].includes(identity.role)) return Response.json({ error: 'Reviewer permission is required.' }, { status: 403 });
    const installationId = import.meta.env.INSTALLATION_ID;
    const { id, expected, values } = await request.json();
    if (!installationId || typeof id !== 'string' || !expected || !values || typeof values.title !== 'string' || !values.title.trim() || typeof values.content !== 'string' || !values.content.trim() || typeof values.answer_summary !== 'string' || !values.answer_summary.trim() || typeof values.approved_insight !== 'string' || !Array.isArray(values.key_points) || values.key_points.some((p: unknown) => typeof p !== 'string') || values.key_points.length > 6 || values.title.length > 160 || values.content.length > 30000 || values.answer_summary.length > 5000 || values.approved_insight.length > 5000) return Response.json({ error: 'Please provide a title, answer and source content within the allowed length.' }, { status: 400 });
    const { error } = await getSupabaseAdmin().rpc('update_managed_answer', { p_installation_id: installationId, p_knowledge_id: id, p_actor_email: identity.email, p_expected: expected, p_values: values });
    if (error) return Response.json({ error: error.message.includes('changed since') ? 'This answer changed since you opened it. Refresh before saving.' : 'Could not save. Check migration 0013 has been applied.' }, { status: 409 });
    return Response.json({ ok: true });
  } catch { return Response.json({ error: 'Could not save the answer.' }, { status: 503 }); }
};
