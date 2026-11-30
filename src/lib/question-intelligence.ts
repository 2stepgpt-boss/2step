import { createHash } from 'node:crypto';
import { getSupabaseAdmin } from './supabase';

export function visitorHash(token: string | null, installationId: string) {
  if (!token || !/^[a-zA-Z0-9_-]{16,128}$/.test(token)) return null;
  return createHash('sha256').update(`${installationId}:${token}:${import.meta.env.QUESTION_INTELLIGENCE_SALT || 'rotate-this-installation-secret'}`).digest('hex');
}

export function redactForGap(value: string) {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted email]')
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[redacted phone]')
    .replace(/\b(?:id|passport|employee|candidate)\s*(?:number|no\.?|#)?\s*[:#-]?\s*[a-z0-9-]{5,}\b/gi, '[redacted sensitive detail]');
}

export async function isRateLimited(installationId: string, hash: string | null) {
  if (!hash) return false;
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await getSupabaseAdmin().from('question_events').select('id', { count: 'exact', head: true })
    .eq('installation_id', installationId).eq('visitor_hash', hash).gte('created_at', since);
  return (count || 0) >= 20;
}

export async function recordAnswerMetric(installationId: string, outcome: 'grounded' | 'not_found' | 'failed' | 'rate_limited', durationMs: number, questionId?: string | null, usedAi = false) {
  try { await getSupabaseAdmin().from('answer_request_metrics').insert({ installation_id: installationId, question_id: questionId || null, outcome, duration_ms: Math.max(0, Math.round(durationMs)), used_ai: usedAi }); } catch { /* Metrics never affect answers. */ }
}
