import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';
import { visitorHash } from '../../lib/question-intelligence';

export const POST: APIRoute = async ({ request }) => {
  try {
    const { question, helpful, reason } = await request.json();
    const installationId = import.meta.env.INSTALLATION_ID;
    if (!installationId || typeof question !== 'string' || !question.trim() || question.length > 600 || typeof helpful !== 'boolean') {
      return Response.json({ error: 'Invalid feedback.' }, { status: 400 });
    }
    const allowedReasons = ['missing_information', 'unclear_answer', 'incorrect_match', 'needs_human', 'other'];
    const { data: feedback, error } = await getSupabaseAdmin().from('question_feedback').insert({ installation_id: installationId, question: question.trim(), helpful, reason: !helpful && typeof reason === 'string' && allowedReasons.includes(reason) ? reason : null }).select('id').single();
    if (error) throw error;
    const normalised = question.trim().toLowerCase().replace(/\s+/g, ' ');
    const db = getSupabaseAdmin();
    const { data: directQuestion } = await db.from('question_intelligence').select('id')
      .eq('installation_id', installationId).eq('question_normalized', normalised).eq('approval_status', 'approved').maybeSingle();
    const { data: alias } = directQuestion ? { data: null } : await db.from('question_intelligence_aliases').select('question_id')
      .eq('installation_id', installationId).eq('alias_normalized', normalised).maybeSingle();
    const questionId = directQuestion?.id || alias?.question_id;
    if (questionId) {
      await db.from('question_feedback').update({ question_id: questionId }).eq('id', feedback.id).eq('installation_id', installationId);
      await db.from('question_events').insert({ installation_id: installationId, question_id: questionId, event_type: helpful ? 'helpful' : 'not_helpful', visitor_hash: visitorHash(request.headers.get('x-question-visitor'), installationId) });
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Feedback could not be saved.' }, { status: 503 });
  }
};
