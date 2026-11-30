import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin';
import { getSupabaseAdmin } from '../../../lib/supabase';

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 100);

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const identity = await requireAdmin(cookies);
    const installationId = import.meta.env.INSTALLATION_ID;
    const { title, slug, excerpt, body, category, seoTitle, seoDescription, status = 'draft' } = await request.json();
    if (!installationId || typeof title !== 'string' || !title.trim()) return Response.json({ error: 'An article title is required.' }, { status: 400 });
    const articleSlug = slugify(typeof slug === 'string' && slug ? slug : title);
    if (!articleSlug) return Response.json({ error: 'A valid article slug is required.' }, { status: 400 });
    const published = status === 'published';
    const { error } = await getSupabaseAdmin().from('knowledge_articles').upsert({ installation_id: installationId, title: title.trim(), slug: articleSlug, excerpt: typeof excerpt === 'string' ? excerpt.trim() : '', body: typeof body === 'string' ? body.trim() : '', category: typeof category === 'string' ? category.trim() : '', author: identity.email, seo_title: typeof seoTitle === 'string' ? seoTitle.trim() : '', seo_description: typeof seoDescription === 'string' ? seoDescription.trim() : '', status: published ? 'published' : 'draft', published_at: published ? new Date().toISOString() : null, updated_at: new Date().toISOString() }, { onConflict: 'installation_id,slug' });
    if (error) throw error;
    return Response.json({ ok: true, slug: articleSlug });
  } catch { return Response.json({ error: 'Could not save this article.' }, { status: 403 }); }
};
