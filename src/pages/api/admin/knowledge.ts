import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const identity = await requireAdmin(cookies);
    const installationId = import.meta.env.INSTALLATION_ID;
    const { title, category, content, summary, keyPoints, insight, status = 'approved', question, gapId, canonicalQuestion, featureInGallery = false } = await request.json();
    if (!installationId || typeof title !== 'string' || typeof content !== 'string' || !title.trim() || !content.trim()) return Response.json({ error: 'Title and answer content are required.' }, { status: 400 });
    const documentId = `admin-${crypto.randomUUID()}`;
    const { error } = await getSupabaseAdmin().from('knowledge_documents').insert({ installation_id: installationId, document_id: documentId, title: title.trim().slice(0, 160), category: typeof category === 'string' ? category.trim().slice(0, 100) || 'general' : 'general', source_type: 'admin_knowledge', version: '1.0', owner: identity.email, approval_status: status === 'draft' ? 'draft' : 'approved', access_level: 'public', content: content.trim(), answer_summary: typeof summary === 'string' ? summary.trim() : null, key_points: Array.isArray(keyPoints) ? keyPoints.filter((point) => typeof point === 'string').slice(0, 6) : [], approved_insight: typeof insight === 'string' ? insight.trim() : null, related_questions: typeof question === 'string' && question.trim() ? [question.trim()] : [], suggested_actions: [] });
    if (error) throw error;
    if (typeof canonicalQuestion === 'string' && canonicalQuestion.trim()) {
      const canonical = canonicalQuestion.trim().slice(0, 300);
      const normalised = canonical.toLowerCase().replace(/\s+/g, ' ');
      const preview = (typeof summary === 'string' && summary.trim() ? summary.trim() : content.trim()).slice(0, 600);
      const now = new Date();
      const reviewDue = new Date(now);
      reviewDue.setFullYear(reviewDue.getFullYear() + 1);
      const isApproved = status !== 'draft';
      const { data: intelligence, error: intelligenceError } = await getSupabaseAdmin().from('question_intelligence').insert({ installation_id: installationId, canonical_question: canonical, question_normalized: normalised, document_id: documentId, category: typeof category === 'string' ? category.trim().slice(0, 100) || 'General' : 'General', answer_preview: preview, approval_status: isApproved ? 'approved' : 'draft', gallery_status: featureInGallery && isApproved ? 'curated' : 'hidden', owner_email: identity.email, last_reviewed_at: now.toISOString(), published_at: isApproved ? now.toISOString() : null, review_due_at: isApproved ? reviewDue.toISOString() : null }).select('id').single();
      if (intelligenceError) throw intelligenceError;
      const { error: aliasError } = await getSupabaseAdmin().from('question_intelligence_aliases').insert({ installation_id: installationId, question_id: intelligence.id, alias_normalized: normalised });
      if (aliasError) throw aliasError;
    }
    if (typeof gapId === 'string') await getSupabaseAdmin().from('knowledge_gaps').update({ status: 'answered', resolved_document_id: documentId, resolved_at: new Date().toISOString() }).eq('id', gapId).eq('installation_id', installationId);
    return Response.json({ ok: true, documentId });
  } catch { return Response.json({ error: 'Could not save this knowledge item.' }, { status: 403 }); }
};
