import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

const normalise = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

export const POST: APIRoute = async ({ request }) => {
  try {
    const { question, actionType } = await request.json();
    const installationId = import.meta.env.INSTALLATION_ID;
    const actions = ['consultation', 'quote', 'meeting', 'demo', 'call', 'whatsapp', 'contact_form', 'resource_open'];
    if (!installationId || typeof question !== 'string' || typeof actionType !== 'string' || !actions.includes(actionType)) return Response.json({ error: 'Invalid conversion.' }, { status: 400 });
    const db = getSupabaseAdmin();
    const normalized = normalise(question);
    const { data: direct } = await db.from('question_intelligence').select('id').eq('installation_id', installationId).eq('question_normalized', normalized).maybeSingle();
    const { data: alias } = direct ? { data: null } : await db.from('question_intelligence_aliases').select('question_id').eq('installation_id', installationId).eq('alias_normalized', normalized).maybeSingle();
    await db.from('question_conversions').insert({ installation_id: installationId, question_id: direct?.id || alias?.question_id || null, action_type: actionType });
    return Response.json({ ok: true });
  } catch { return Response.json({ error: 'Conversion could not be recorded.' }, { status: 503 }); }
};
