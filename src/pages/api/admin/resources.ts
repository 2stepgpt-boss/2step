import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

const acceptedTypes = new Set(['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg', 'audio/mpeg', 'video/mp4']);
const formats = new Set(['pdf', 'document', 'video', 'audio', 'image', 'checklist', 'comparison', 'external_link']);
const fileFormat: Record<string, string> = { 'application/pdf': 'pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document', 'image/png': 'image', 'image/jpeg': 'image', 'audio/mpeg': 'audio', 'video/mp4': 'video' };
const cardId = (title: string) => `question-card-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)}`;

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    await requireAdmin(cookies);
    const installationId = import.meta.env.INSTALLATION_ID;
    if (!installationId) throw new Error('Missing installation');
    const form = await request.formData();
    const file = form.get('file');
    const title = form.get('title');
    const questionTitle = form.get('questionTitle');
    const format = form.get('format');
    const externalUrl = form.get('externalUrl');
    if (typeof title !== 'string' || !title.trim() || typeof questionTitle !== 'string' || !questionTitle.trim() || typeof format !== 'string' || !formats.has(format)) return Response.json({ error: 'Choose a question card and resource format.' }, { status: 400 });
    const isLink = ['checklist', 'comparison', 'external_link'].includes(format);
    if (isLink && (typeof externalUrl !== 'string' || !/^https?:\/\//i.test(externalUrl))) return Response.json({ error: 'Provide a valid external URL for this resource type.' }, { status: 400 });
    if (!isLink && (!(file instanceof File) || !file.size || file.size > 25 * 1024 * 1024 || !acceptedTypes.has(file.type) || fileFormat[file.type] !== format)) return Response.json({ error: 'Upload a file that matches the selected format, up to 25 MB.' }, { status: 400 });
    const db = getSupabaseAdmin();
    let resourceUrl = typeof externalUrl === 'string' ? externalUrl.trim() : '';
    let description: string | null = null;
    if (file instanceof File) {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'file';
      const path = `${installationId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await db.storage.from('knowledge-media').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      resourceUrl = `storage://knowledge-media/${path}`;
      description = file.name;
    }
    const { error } = await db.from('knowledge_resources').insert({ installation_id: installationId, document_id: cardId(questionTitle.trim()), question_title: questionTitle.trim(), title: title.trim(), resource_type: format, resource_url: resourceUrl, description, approval_status: 'approved', access_level: 'public' });
    if (error) throw error;
    return Response.json({ ok: true });
  } catch { return Response.json({ error: 'Could not upload this resource.' }, { status: 403 }); }
};
