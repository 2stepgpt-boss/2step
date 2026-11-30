import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

export const PATCH: APIRoute = async ({ request, cookies }) => {
  try {
    await requireAdmin(cookies);
    const installationId = import.meta.env.INSTALLATION_ID;
    const { id, status, resolvedDocumentId } = await request.json();
    if (!installationId || typeof id !== 'string' || !['new', 'in_review', 'answered', 'ignored'].includes(status)) return Response.json({ error: 'Invalid update.' }, { status: 400 });
    const update: Record<string, unknown> = { status };
    if (status === 'answered') { update.resolved_document_id = typeof resolvedDocumentId === 'string' ? resolvedDocumentId : null; update.resolved_at = new Date().toISOString(); }
    const { error } = await getSupabaseAdmin().from('knowledge_gaps').update(update).eq('id', id).eq('installation_id', installationId);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch { return Response.json({ error: 'Could not update the knowledge gap.' }, { status: 403 }); }
};
