import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

const normalise = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

export const POST: APIRoute = async ({ request }) => {
  try {
    const { name, email, message, attributedQuestion } = await request.json();
    const installationId = import.meta.env.INSTALLATION_ID;
    if (!installationId || typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string' || !name.trim() || !email.trim() || !message.trim()) return Response.json({ error: 'Please complete every field.' }, { status: 400 });
    const db = getSupabaseAdmin();
    let questionId: string | null = null;
    if (typeof attributedQuestion === 'string' && attributedQuestion.trim()) {
      const normalised = normalise(attributedQuestion);
      const { data: direct } = await db.from('question_intelligence').select('id').eq('installation_id', installationId).eq('question_normalized', normalised).maybeSingle();
      const { data: alias } = direct ? { data: null } : await db.from('question_intelligence_aliases').select('question_id').eq('installation_id', installationId).eq('alias_normalized', normalised).maybeSingle();
      questionId = direct?.id || alias?.question_id || null;
    }
    const { error } = await db.from('enquiries').insert({ installation_id: installationId, name: name.trim().slice(0, 160), email: email.trim().slice(0, 254), message: message.trim().slice(0, 2000), question_id: questionId });
    if (error) throw error;
    if (questionId) await db.from('question_conversions').insert({ installation_id: installationId, question_id: questionId, action_type: 'contact_form' });
    return Response.json({ ok: true });
  } catch { return Response.json({ error: 'Your enquiry could not be sent.' }, { status: 503 }); }
};
