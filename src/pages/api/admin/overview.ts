import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

export const GET: APIRoute = async ({ cookies }) => {
  let identity;
  try {
    identity = await requireAdmin(cookies);
  } catch {
    return Response.json({ error: 'Sign in required.' }, { status: 401 });
  }
  try {
    const installationId = import.meta.env.INSTALLATION_ID;
    if (!installationId) throw new Error('Missing installation');
    const db = getSupabaseAdmin();
    const [installation, gaps, documents, resources, articles, feedback] = await Promise.all([
      db.from('installations').select('name').eq('id', installationId).single(),
      db.from('knowledge_gaps').select('*').eq('installation_id', installationId).order('last_seen_at', { ascending: false }).limit(100),
      db.from('knowledge_documents').select('document_id,title,category,approval_status,review_date,updated_at:created_at', { count: 'exact' }).eq('installation_id', installationId).order('created_at', { ascending: false }).limit(200),
      db.from('knowledge_resources').select('id,title,resource_type,resource_url,description,question_title,created_at').eq('installation_id', installationId).order('created_at', { ascending: false }).limit(100),
      db.from('knowledge_articles').select('*').eq('installation_id', installationId).order('updated_at', { ascending: false }).limit(100),
      db.from('question_feedback').select('question,helpful,created_at').eq('installation_id', installationId).order('created_at', { ascending: false }).limit(100),
    ]);
    const errors = [installation, gaps, documents, resources, articles, feedback].find((result) => result.error)?.error;
    if (errors) throw errors;
    return Response.json({ identity, brand: installation.data?.name || 'Installation', gaps: gaps.data || [], documents: documents.data || [], documentsTotal: documents.count || 0, resources: resources.data || [], articles: articles.data || [], feedback: feedback.data || [] });
  } catch {
    return Response.json({ error: 'Dashboard data is unavailable. Apply migration 0005 first.' }, { status: 503 });
  }
};
