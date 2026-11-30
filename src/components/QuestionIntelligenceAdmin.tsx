import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Check, Clock3, GitMerge, Plus } from 'lucide-react';
import AnswerManager from './AnswerManager';

type Question = { id: string; canonical_question: string; category: string; gallery_status: string; approval_status: string; display_priority: number; review_due_at: string | null; owner_email: string | null };
type Version = { question_id: string; version_number: number; changed_at: string; snapshot: { category?: string; gallery_status?: string; approval_status?: string } };
type Alert = { id: string; question_id: string | null; owner_email: string | null; alert_type: string; details: Record<string, number>; status: string; updated_at: string };
type Feedback = { question_id: string | null; reason: string | null; created_at: string };
type Report = Record<string, number>;

const api = async (path: string, options?: RequestInit) => {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) } });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Request failed');
  return payload;
};

const overlapScore = (a: string, b: string) => {
  const words = (value: string) => new Set(value.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter((word) => word.length > 3));
  const left = words(a); const right = words(b);
  return [...left].filter((word) => right.has(word)).length / Math.max(1, new Set([...left, ...right]).size);
};
const reasonLabel = (reason: string | null) => ({ missing_information: 'Missing information', unclear_answer: 'Unclear answer', incorrect_match: 'Wrong match', needs_human: 'Needs human advice', other: 'Other' }[reason || ''] || 'No reason selected');

export default function QuestionIntelligenceAdmin({ tools = [], requestedTool }: { tools?: { id: string; label: string; content: React.ReactNode }[]; requestedTool?: string | null }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [aliases, setAliases] = useState<{ question_id: string; alias_normalized: string }[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [report30, setReport30] = useState<Report>({});
  const [report90, setReport90] = useState<Report>({});
  const [rateLimited, setRateLimited] = useState(0);
  const [error, setError] = useState('');
  const [alias, setAlias] = useState<Record<string, string>>({});

  const load = async () => {
    try {
      const data = await api('/api/admin/question-intelligence');
      setQuestions(data.questions); setAliases(data.aliases); setVersions(data.versions); setAlerts(data.alerts || []); setFeedback(data.notHelpfulFeedback || []);
      setReport30(data.report30); setReport90(data.report90); setRateLimited(data.rateLimitedLastDay || 0); setError('');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not load Question Intelligence.'); }
  };
  useEffect(() => { load(); }, []);
  const update = async (id: string, values: Record<string, unknown>) => { await api('/api/admin/question-intelligence', { method: 'PATCH', body: JSON.stringify({ id, ...values }) }); await load(); };
  const addAlias = async (id: string) => {
    if (!alias[id]?.trim()) return;
    await api('/api/admin/question-intelligence', { method: 'POST', body: JSON.stringify({ questionId: id, alias: alias[id] }) });
    setAlias({ ...alias, [id]: '' }); await load();
  };
  const duplicateCandidates = useMemo(() => questions.flatMap((question, index) => questions.slice(index + 1)
    .map((candidate) => ({ question, candidate, score: overlapScore(question.canonical_question, candidate.canonical_question) }))
    .filter((candidate) => candidate.score >= 0.42)), [questions]);
  const feedbackByQuestion = useMemo(() => feedback.reduce<Record<string, Feedback[]>>((all, item) => {
    if (item.question_id) (all[item.question_id] ||= []).push(item); return all;
  }, {}), [feedback]);

  const reviewContent = <div className="mt-3 space-y-3">{error && <p className="rounded-xl bg-[#fff2ef] p-3 text-sm text-[#8b3b2e]">{error}</p>}    {(alerts.length > 0 || rateLimited > 0) && <section className="rounded-2xl border border-[#e7caa3] bg-[#fff8e8] p-4"><h3 className="flex items-center gap-2 font-bold text-[#694812]"><AlertTriangle size={18}/>Review queue</h3>{rateLimited > 0 && <p className="mt-2 text-sm text-[#694812]">{rateLimited} rate-limited request{rateLimited === 1 ? '' : 's'} in the past 24 hours.</p>}<div className="mt-3 space-y-2">{alerts.map((alert) => <div key={alert.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3 text-sm"><div><b>{alert.alert_type === 'repeated_not_helpful' ? `${alert.details.count_30_days || 0} not-helpful responses in 30 days` : `${alert.details.count_24_hours || 0} rate-limited requests in 24 hours`}</b><p className="mt-1 text-xs text-[#56546a]">{alert.owner_email ? `Owner: ${alert.owner_email}` : 'No owner assigned'} · updated {new Date(alert.updated_at).toLocaleDateString()}</p></div><div className="flex gap-2"><button onClick={() => api('/api/admin/question-intelligence', { method: 'PATCH', body: JSON.stringify({ alertId: alert.id, alertStatus: 'acknowledged' }) }).then(load)} className="rounded-lg border px-3 py-1.5 text-xs font-bold">Acknowledge</button><button onClick={() => api('/api/admin/question-intelligence', { method: 'PATCH', body: JSON.stringify({ alertId: alert.id, alertStatus: 'resolved' }) }).then(load)} className="rounded-lg bg-[#4d5a28] px-3 py-1.5 text-xs font-bold text-white"><Check size={14} className="mr-1 inline"/>Resolve</button></div></div>)}</div></section>}
    {duplicateCandidates.length > 0 && <section className="rounded-2xl border border-[#ded9d0] bg-[#faf8f4] p-4"><h3 className="font-bold">Possible duplicate questions</h3><p className="mt-1 text-xs text-[#56546a]">Merging transfers aliases, anonymous activity, attribution and feedback to the retained question, then archives the duplicate. It cannot be undone except by restoring records manually.</p><div className="mt-3 space-y-2">{duplicateCandidates.map(({ question, candidate }) => <div key={`${question.id}-${candidate.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3 text-sm"><div><b>{question.canonical_question}</b><span className="mx-2 text-[#4d5a28]">and</span><b>{candidate.canonical_question}</b></div><button onClick={() => { if (window.confirm(`Merge “${candidate.canonical_question}” into “${question.canonical_question}”?`)) update(candidate.id, { mergeInto: question.id }); }} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold text-[#4d5a28]"><GitMerge size={14}/>Merge into first</button></div>)}</div></section>}
    {!error && alerts.length === 0 && rateLimited === 0 && duplicateCandidates.length === 0 && <p className="text-sm text-[#56546a]">No alerts or possible duplicates need attention.</p>}</div>;
  return <div className="mt-6"><AnswerManager requestedTool={requestedTool} tools={[{ id: 'review', label: 'Review & duplicates', content: reviewContent }, ...tools]}/></div>;
}
