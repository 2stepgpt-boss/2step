import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

const normalise = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

export const GET: APIRoute = async ({ cookies }) => {
  try {
    const identity = await requireAdmin(cookies);
    const installationId = import.meta.env.INSTALLATION_ID;
    if (!installationId) throw new Error('Missing installation');
    const db = getSupabaseAdmin();
    const [questions, aliases, report30, report90, feedback, versions, rateLimits, alerts, documents, resources] = await Promise.all([
      db.from('question_intelligence').select('*').eq('installation_id', installationId).order('display_priority', { ascending: false }).order('created_at', { ascending: false }),
      db.from('question_intelligence_aliases').select('id,question_id,alias_normalized').eq('installation_id', installationId),
      db.rpc('get_question_intelligence_report', { p_installation_id: installationId, p_days: 30 }),
      db.rpc('get_question_intelligence_report', { p_installation_id: installationId, p_days: 90 }),
      db.from('question_feedback').select('question_id,question,helpful,reason,created_at').eq('installation_id', installationId).eq('helpful', false).order('created_at', { ascending: false }).limit(50),
      db.from('question_intelligence_versions').select('question_id,version_number,changed_at,snapshot').eq('installation_id', installationId).order('changed_at', { ascending: false }).limit(200),
      db.from('answer_request_metrics').select('id', { count: 'exact', head: true }).eq('installation_id', installationId).eq('outcome', 'rate_limited').gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
      db.from('question_intelligence_alerts').select('*').eq('installation_id', installationId).neq('status', 'resolved').order('updated_at', { ascending: false }).limit(50),
      db.from('knowledge_documents').select('document_id,title,approval_status,version,review_date,source_type').eq('installation_id', installationId),
      db.from('knowledge_resources').select('id,document_id,question_title,title,resource_type,approval_status,access_level').eq('installation_id', installationId).eq('approval_status', 'approved'),
    ]);
    const error = [questions, aliases, report30, report90, feedback, versions, rateLimits, alerts, documents, resources].find((item) => item.error)?.error;
    if (error) throw error;
    return Response.json({ identity, questions: questions.data || [], aliases: aliases.data || [], report30: report30.data?.[0] || {}, report90: report90.data?.[0] || {}, notHelpfulFeedback: feedback.data || [], versions: versions.data || [], rateLimitedLastDay: rateLimits.count || 0, alerts: alerts.data || [], documents: documents.data || [], resources: resources.data || [] });
  } catch { return Response.json({ error: 'Question Intelligence is unavailable. Apply migrations 0008 through 0011 first.' }, { status: 503 }); }
};

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const identity = await requireAdmin(cookies);
    if (!['administrator', 'reviewer'].includes(identity.role)) return Response.json({ error: 'Review permission required.' }, { status: 403 });
    const installationId = import.meta.env.INSTALLATION_ID;
    const { questionId, alias } = await request.json();
    if (!installationId || typeof questionId !== 'string' || typeof alias !== 'string' || alias.trim().length < 3) return Response.json({ error: 'A valid alias is required.' }, { status: 400 });
    const db = getSupabaseAdmin();
    const { data: ownedQuestion, error: ownedError } = await db.from('question_intelligence').select('id').eq('id', questionId).eq('installation_id', installationId).maybeSingle();
    if (ownedError || !ownedQuestion) return Response.json({ error: 'Question not found.' }, { status: 404 });
    const { error } = await db.from('question_intelligence_aliases').insert({ installation_id: installationId, question_id: questionId, alias_normalized: normalise(alias) });
    if (error) throw error;
    await db.from('question_intelligence_audit_log').insert({ installation_id: installationId, question_id: questionId, actor_email: identity.email, action: 'alias_added', after_state: { alias: normalise(alias) } });
    return Response.json({ ok: true });
  } catch { return Response.json({ error: 'Could not add the alias.' }, { status: 400 }); }
};

export const PATCH: APIRoute = async ({ request, cookies }) => {
  try {
    const identity = await requireAdmin(cookies);
    if (!['administrator', 'reviewer'].includes(identity.role)) return Response.json({ error: 'Review permission required.' }, { status: 403 });
    const installationId = import.meta.env.INSTALLATION_ID;
    const { id, category, galleryStatus, displayPriority, reviewDueAt, approvalStatus, locale, restoreVersion, mergeInto, alertId, alertStatus } = await request.json();
    if (!installationId) return Response.json({ error: 'Invalid installation.' }, { status: 400 });
    const db = getSupabaseAdmin();
    if (typeof alertId === 'string' && ['acknowledged', 'resolved'].includes(alertStatus)) {
      const { error } = await db.from('question_intelligence_alerts').update({ status: alertStatus, resolved_at: alertStatus === 'resolved' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', alertId).eq('installation_id', installationId);
      if (error) throw error;
      return Response.json({ ok: true });
    }
    if (typeof id !== 'string') return Response.json({ error: 'Invalid question.' }, { status: 400 });
    const { data: ownedQuestion, error: ownedError } = await db.from('question_intelligence').select('id').eq('id', id).eq('installation_id', installationId).maybeSingle();
    if (ownedError || !ownedQuestion) return Response.json({ error: 'Question not found.' }, { status: 404 });
    if (typeof mergeInto === 'string') {
      const { data: target } = await db.from('question_intelligence').select('id').eq('id', mergeInto).eq('installation_id', installationId).maybeSingle();
      if (!target) return Response.json({ error: 'Target question not found.' }, { status: 404 });
      const { data: merged, error: mergeError } = await db.rpc('merge_question_intelligence_records', { p_source_question_id: id, p_target_question_id: mergeInto });
      if (mergeError) throw mergeError;
      await db.from('question_intelligence_audit_log').insert({ installation_id: installationId, question_id: mergeInto, actor_email: identity.email, action: 'updated', after_state: { mergedQuestionId: id } });
      return Response.json({ question: merged });
    }
    if (Number.isInteger(restoreVersion)) {
      const { data: restored, error: restoreError } = await db.rpc('restore_question_intelligence_version', { p_question_id: id, p_version_number: restoreVersion });
      if (restoreError) throw restoreError;
      await db.from('question_intelligence_audit_log').insert({ installation_id: installationId, question_id: id, actor_email: identity.email, action: 'updated', after_state: restored });
      return Response.json({ question: restored });
    }
    const { data: before, error: beforeError } = await db.from('question_intelligence').select('*').eq('id', id).eq('installation_id', installationId).single();
    if (beforeError) throw beforeError;
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof category === 'string') update.category = category.slice(0, 100);
    if (['hidden', 'curated', 'eligible'].includes(galleryStatus)) update.gallery_status = galleryStatus;
    if (Number.isInteger(displayPriority)) update.display_priority = Math.max(-100, Math.min(100, displayPriority));
    if (typeof reviewDueAt === 'string' || reviewDueAt === null) update.review_due_at = reviewDueAt;
    if (['draft', 'under_review', 'approved', 'archived'].includes(approvalStatus)) update.approval_status = approvalStatus;
    if (typeof locale === 'string') update.locale = locale.slice(0, 20);
    if (approvalStatus === 'archived') { update.gallery_status = 'hidden'; update.archived_at = new Date().toISOString(); }
    const { data: after, error } = await db.from('question_intelligence').update(update).eq('id', id).eq('installation_id', installationId).select('*').single();
    if (error) throw error;
    await db.from('question_intelligence_audit_log').insert({ installation_id: installationId, question_id: id, actor_email: identity.email, action: approvalStatus === 'archived' ? 'archived' : galleryStatus === 'hidden' ? 'hidden' : galleryStatus === 'curated' ? 'featured' : 'updated', before_state: before, after_state: after });
    return Response.json({ question: after });
  } catch { return Response.json({ error: 'Could not update the question.' }, { status: 400 }); }
};
