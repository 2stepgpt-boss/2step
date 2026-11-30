import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { questionCardsByNiche } from './QuestionPad';
import { AlertTriangle, BookOpen, CheckCircle2, Flame, Search, ThumbsUp, Trophy } from 'lucide-react';

type Document = { id: string; document_id: string; title: string; category: string; version: string; source_type: string; approval_status: string; access_level: string; content: string; answer_summary: string | null; key_points: string[] | null; approved_insight: string | null; related_questions: string[] | null };
type Canonical = { id: string; canonical_question: string; document_id: string; category: string; approval_status: string; gallery_status: string; display_priority: number; review_due_at: string | null; owner_email: string | null };
type Entry = { question: string; category: string; documents: Document[]; source: string; isDemo: boolean; isSearchExample: boolean };
type Values = { title: string; answer_summary: string | null; key_points: string[] | null; approved_insight: string | null; content: string };
const normalise = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
const valuesOf = (d: Document): Values => ({ title: d.title, answer_summary: d.answer_summary, key_points: d.key_points, approved_insight: d.approved_insight, content: d.content });

export default function AnswerManager({ tools = [], requestedTool }: { tools?: { id: string; label: string; content: ReactNode }[]; requestedTool?: string | null }) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [canonical, setCanonical] = useState<Canonical[]>([]);
  const [selected, setSelected] = useState('');
  const [selectedDocument, setSelectedDocument] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [form, setForm] = useState<Values | null>(null);
  const [expected, setExpected] = useState<Values | null>(null);
  const [points, setPoints] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [aliases, setAliases] = useState<{question_id: string; alias_normalized: string}[]>([]);
  const [resources, setResources] = useState<{id: string; document_id: string; question_title: string | null; title: string; resource_type: string}[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState(false);
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [report, setReport] = useState<Record<string, number> | null>(null);
  const [rankings, setRankings] = useState<{question_id: string; asks: number}[]>([]);
  const [rankingState, setRankingState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [showTop20, setShowTop20] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [versions, setVersions] = useState<{question_id: string; version_number: number; changed_at: string}[]>([]);
  const [newAlias, setNewAlias] = useState('');
  const [actionError, setActionError] = useState('');
  const [openTool, setOpenTool] = useState<string | null>(null);
  useEffect(() => { if (requestedTool) setOpenTool(requestedTool); }, [requestedTool]);

  const load = async () => {
    try {
      const response = await fetch('/api/admin/answer-manager');
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setDocuments(payload.documents); setCanonical(payload.questions);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load questions.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const loadReview = async () => { try { const r = await fetch('/api/admin/question-intelligence'); if (!r.ok) throw new Error(); const d = await r.json(); setAliases(d.aliases || []); setResources(d.resources || []); setReport(d.report30 || {}); setVersions(d.versions || []); setCanReview(['administrator', 'reviewer'].includes(d.identity?.role)); } catch { setActionError('Review controls could not be loaded.'); } };
  useEffect(() => { void loadReview(); fetch('/api/admin/question-rankings?days=30').then((r) => r.ok ? r.json() : Promise.reject()).then((d) => { setRankings(d.rankings || []); setRankingState('ready'); }).catch(() => setRankingState('error')); }, []);
  const entries = useMemo(() => {
    const map = new Map<string, Entry>();
    const add = (question: string, category: string, source: string, document?: Document) => {
      if (!question?.trim()) return;
      const key = normalise(question);
      if (!map.has(key)) map.set(key, { question: question.trim(), category, source, documents: [], isDemo: false, isSearchExample: false });
      const entry = map.get(key)!;
      if (document && !entry.documents.some((d) => d.id === document.id)) entry.documents.push(document);
    };
    Object.entries(questionCardsByNiche).forEach(([category, cards]) => cards.forEach((card) => add(card.question, category, 'Service question')));
    canonical.forEach((q) => { const linked = documents.filter((d) => d.document_id === q.document_id); if (!linked.length) add(q.canonical_question, q.category, 'Canonical question'); linked.forEach((d) => add(q.canonical_question, q.category, 'Canonical question', d)); });
    documents.forEach((d) => Array.isArray(d.related_questions) && d.related_questions.forEach((q) => { if (typeof q === 'string') add(q, d.category, 'Knowledge question', d); }));
    documents.forEach((d) => {
      const isQuestionBank = d.source_type === 'approved_question_bank';
      const isDemoExample = (d.document_id.startsWith('demo-') && /(?:^demo-intent-|^demo-bible-.*-intent-|^demo-(?!bible-|playbook-).*-\d+$)/.test(d.document_id)) || (d.source_type === 'demo_only' && d.content.trim().endsWith('?'));
      if (!isQuestionBank && !isDemoExample) return;
      const wording = d.content.trim();
      if (!wording || wording.length > 600) return;
      add(wording, d.category, isDemoExample ? 'Demo search example' : 'Question bank', d);
      const entry = map.get(normalise(wording))!;
      if (isDemoExample) entry.isDemo = true;
      entry.isSearchExample = true;
    });
    return [...map.values()].sort((a, b) => a.question.localeCompare(b.question));
  }, [documents, canonical]);
  const categories = [...new Set(entries.map((entry) => entry.category))].sort();
  const filtered = entries.filter((entry) => (category === 'all' || entry.category === category) && (statusFilter === 'all' || (statusFilter === 'missing' ? !entry.documents.length : entry.documents.some((d) => d.approval_status === statusFilter))) && `${entry.question} ${entry.category} ${entry.documents.map((d) => d.answer_summary || '').join(' ')}`.toLowerCase().includes(search.toLowerCase().trim()));
  const active = entries.find((entry) => normalise(entry.question) === selected);
  const document = active?.documents.find((d) => d.id === selectedDocument);
  const selectDocument = (doc: Document) => { setSelectedDocument(doc.id); setForm(valuesOf(doc)); setExpected(valuesOf(doc)); setPoints((doc.key_points || []).join('\n')); setMessage(''); };
  const selectEntry = (entry: Entry) => { setSelected(normalise(entry.question)); const preferred = entry.documents.find((d) => d.approval_status === 'approved' && d.access_level === 'public') || entry.documents[0]; if (preferred) selectDocument(preferred); else { setSelectedDocument(''); setForm(null); setExpected(null); setMessage(''); } };
  useEffect(() => { if (!loading && !selected && entries.length) selectEntry(entries[0]); }, [loading, entries]);
  const save = async () => {
    if (!document || !form || !expected) return;
    if (!window.confirm('Save these changes to the knowledge record? If it is approved and public, the updated answer can appear on the website immediately. Any questions sharing this record are also affected.')) return;
    setSaving(true); setMessage('');
    try {
      const values = { ...form, answer_summary: form.answer_summary || '', approved_insight: form.approved_insight || '', key_points: points.split('\n').map((p) => p.trim()).filter(Boolean) };
      const response = await fetch('/api/admin/answer-manager', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: document.id, expected, values }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save.');
      setDocuments((current) => current.map((d) => d.id === document.id ? { ...d, ...values, approved_insight: values.approved_insight || null } : d));
      setExpected({ ...values, approved_insight: values.approved_insight || null });
      setMessage('Answer saved. The previous knowledge record was retained in the revision log.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save.'); } finally { setSaving(false); }
  };

  const selectedCanonical = canonical.find((q) => normalise(q.canonical_question) === selected);
  const questionId = selectedCanonical?.id;
  const reviewAction = async (method: 'POST' | 'PATCH', values: Record<string, unknown>) => {
    setActionError('');
    try { const response = await fetch('/api/admin/question-intelligence', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Action failed.'); await Promise.all([load(), loadReview()]); return true; }
    catch (error) { setActionError(error instanceof Error ? error.message : 'Action failed.'); return false; }
  };
  const activeAliases = aliases.filter((a) => a.question_id === questionId);
  const cardTitle = Object.values(questionCardsByNiche).flat().find((card) => normalise(card.question) === selected)?.title;
  const linkedResources = resources.filter((r) => active && (active.documents.some((d) => d.document_id === r.document_id) || normalise(r.question_title || '') === selected || Boolean(cardTitle && r.question_title === cardTitle)));
  const votes = report ? Number(report.helpful_votes || 0) + Number(report.not_helpful_votes || 0) : 0;
  return <section className="space-y-5">
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,390px)]">
      <div className="min-w-0 space-y-4">
        <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#4d5a28]">Content control centre</p><h3 className="mt-1 font-serif text-3xl font-bold">Question Intelligence Library</h3><p className="mt-1 text-sm text-[#666174]">Explore, review and improve questions, answers and resources.</p></div><p className="rounded-xl bg-[#f7f4ed] px-3 py-2 text-xs text-[#4d5a28]">ⓘ Public gallery uses approved questions.</p></header>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[
          { label: 'Approved Questions', value: loading ? '—' : canonical.filter((q) => q.approval_status === 'approved').length.toLocaleString(), detail: 'Canonical library', Icon: CheckCircle2 },
          { label: 'Needs Review', value: loading ? '—' : canonical.filter((q) => q.approval_status === 'under_review').length.toLocaleString(), detail: 'Under review', Icon: AlertTriangle },
          { label: 'Questions Asked', value: report ? Number(report.questions_asked || 0).toLocaleString() : '—', detail: 'Matched events · 30 days', Icon: Flame },
          { label: 'Answer Helpfulness', value: report ? (votes ? `${Math.round(Number(report.helpful_votes || 0) / votes * 100)}%` : 'No feedback yet') : '—', detail: report && votes ? `${votes} votes · 30 days` : '30 days', Icon: ThumbsUp }
        ].map(({label,value,detail,Icon}) => <div key={label} className="rounded-2xl border border-[#e8e3dc] bg-[#fbfaf8] p-3"><Icon size={18} className="text-[#596f31]"/><p className="mt-3 text-xl font-bold text-[#252525]">{value}</p><p className="mt-1 text-xs font-semibold text-[#333]">{label}</p><p className="mt-2 text-[10px] text-[#777386]">{detail}</p></div>)}</div>
          <section className="rounded-2xl border border-[#e8e3dc] bg-[#fbfaf8] p-3"><div className="flex items-center justify-between gap-2"><h4 className="flex items-center gap-1 text-xs font-bold"><Trophy size={15} className="text-[#596f31]"/>{showTop20 ? 'Top 20' : 'Top 5'} Most Asked <span className="font-normal">(30d)</span></h4>{rankings.length > 5 && <button onClick={() => setShowTop20(!showTop20)} className="text-[10px] font-bold text-[#4d5a28] underline">{showTop20 ? 'Top 5' : 'View Top 20'} →</button>}</div>{rankingState === 'loading' ? <p className="mt-3 text-xs text-[#777386]">Loading activity…</p> : rankingState === 'error' ? <p className="mt-3 text-xs text-[#777386]">Rankings unavailable. Check migration 0012.</p> : rankings.length === 0 ? <p className="mt-3 text-xs text-[#777386]">No matched question activity in the last 30 days.</p> : <ol className="mt-2 space-y-1">{rankings.slice(0, showTop20 ? 20 : 5).map((item,index) => { const q = canonical.find((question) => question.id === item.question_id); const entry = q && entries.find((e) => normalise(e.question) === normalise(q.canonical_question)); return q ? <li key={item.question_id} className="flex items-center gap-2 text-xs"><span className="rounded-full bg-[#ecefdc] px-1.5 font-bold">{index + 1}</span><button onClick={() => { if (entry) selectEntry(entry); }} className="min-w-0 flex-1 truncate text-left hover:underline">{q.canonical_question}</button><span>{Number(item.asks).toLocaleString()}</span></li> : null; })}</ol>}</section></div>
        <div className="flex flex-wrap gap-2"><label className="relative min-w-[190px] flex-1"><Search size={16} className="absolute left-3 top-3 text-[#747178]"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions, answers or topics" className="w-full rounded-xl border border-[#ded9d0] py-2.5 pl-9 pr-3 text-sm"/></label><select aria-label="Filter by service" value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-sm"><option value="all">All services / categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><div className="flex rounded-xl border p-1 text-xs"><button onClick={() => setView('table')} aria-pressed={view === 'table'} className={`rounded-lg px-3 py-2 ${view === 'table' ? 'bg-[#4d5a28] text-white' : ''}`}>Table</button><button onClick={() => setView('grid')} aria-pressed={view === 'grid'} className={`rounded-lg px-3 py-2 ${view === 'grid' ? 'bg-[#4d5a28] text-white' : ''}`}>Visual grid</button></div></div>
        <div className="flex flex-wrap gap-2">{[['all','All'],['approved','Approved'],['under_review','Needs review'],['draft','Draft'],['missing','Needs answer']].map(([value,label]) => <button key={value} onClick={() => setStatusFilter(value)} aria-pressed={statusFilter === value} className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusFilter === value ? 'bg-[#4d5a28] text-white' : 'bg-[#f5f3ef] text-[#56546a]'}`}>{label}</button>)}</div>
        {tools.length > 0 && <div className="flex flex-wrap items-center gap-2 border-t border-[#eee9e1] pt-3"><span className="mr-1 text-xs font-bold text-[#56546a]">Tools</span>{tools.map((tool) => <button key={tool.id} type="button" aria-expanded={openTool === tool.id} onClick={() => setOpenTool(openTool === tool.id ? null : tool.id)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${openTool === tool.id ? 'border-[#4d5a28] bg-[#4d5a28] text-white' : 'border-[#ded9d0] bg-white text-[#4d5a28]'}`}>{tool.label}</button>)}</div>}
        {openTool && <section className="max-h-[55vh] overflow-y-auto rounded-xl border border-[#e5e1dc] bg-[#faf8f4] p-4"><div className="flex items-center justify-between gap-3"><h4 className="font-bold">{tools.find((tool) => tool.id === openTool)?.label}</h4><button onClick={() => setOpenTool(null)} aria-label="Close tool" className="rounded-lg border bg-white px-2 py-1 text-xs font-bold">Close</button></div>{tools.find((tool) => tool.id === openTool)?.content}</section>}
        <p className="text-xs text-[#777386]">{loading ? 'Loading questions…' : `${filtered.length} items shown · ${entries.filter((e) => e.isDemo).length} demo examples`}</p>
        <div className={view === 'grid' ? 'grid max-h-[min(58vh,600px)] content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3' : 'max-h-[min(58vh,600px)] space-y-2 overflow-y-auto pr-1'}>{filtered.map((entry) => { const first = entry.documents.find((d) => d.approval_status === 'approved') || entry.documents[0]; return <button key={normalise(entry.question)} onClick={() => { selectEntry(entry); setEditing(false); }} className={`min-h-[112px] rounded-xl border bg-[#fcfbf9] p-3 text-left transition hover:border-[#8d9e66] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4d5a28] ${selected === normalise(entry.question) ? 'border-[#6b8a37] ring-1 ring-[#6b8a37] bg-[#f8faee]' : 'border-[#e6e1dc]'}`}><div className="flex justify-end"><span className={`rounded-full px-2 py-1 text-[10px] font-bold capitalize ${first?.approval_status === 'approved' ? 'bg-[#eaf1d8] text-[#53682c]' : 'bg-[#fff0d3] text-[#8a5a20]'}`}>{first ? first.approval_status.replace('_',' ') : 'Needs answer'}</span></div><h4 className="mt-1 font-serif text-base font-bold leading-[1.15] tracking-normal">{entry.question}</h4><p className="mt-1 text-xs leading-tight text-[#56546a]">▣ {entry.category}</p>{entry.isDemo && <span className="mt-1 inline-block rounded-full bg-[#fff0d3] px-2 py-1 text-[10px] font-bold text-[#8a5a20]">Demo / needs verification</span>}<p className="mt-1.5 text-xs leading-tight text-[#777386]">{entry.documents.length} linked knowledge {entry.documents.length === 1 ? 'record' : 'records'}</p></button>})}</div>
        {!loading && !filtered.length && <p className="rounded-xl bg-[#faf8f4] p-6 text-sm">No questions match these filters.</p>}
      </div>
      <aside className="rounded-2xl border border-[#e8e3dc] bg-white p-5 xl:sticky xl:top-4 xl:max-h-[85vh] xl:overflow-y-auto">{!active ? <div className="py-16 text-center text-[#777386]"><BookOpen className="mx-auto text-[#617036]"/><p className="mt-3 font-semibold">Select a question to inspect its answer</p></div> : <div className="space-y-4"><div className="flex justify-between"><span className="rounded-full bg-[#eaf1d8] px-2 py-1 text-xs font-bold capitalize text-[#52662e]">{document?.approval_status.replace('_',' ') || 'Needs answer'}</span><button aria-label="Close inspector" onClick={() => { setSelected(''); setEditing(false); }}>✕</button></div><h4 className="font-serif text-2xl font-bold leading-tight">{active.question}</h4><p className="text-sm text-[#56546a]">▣ {active.category}</p>{active.isDemo && <p className="rounded-lg bg-[#fff0d3] p-2 text-xs text-[#704b19]">Demo or sample content. Verify before relying on this answer.</p>}{active.isSearchExample && <p className="rounded-lg bg-[#f7f4ed] p-2 text-xs text-[#56546a]">This wording is stored as search content. The live answer may be generated from retrieved sources rather than returned exactly as written.</p>}
      <section className="border-t pt-4"><h5 className="font-bold">Aliases ({activeAliases.length})</h5><div className="mt-2 flex flex-wrap gap-1">{activeAliases.length ? activeAliases.map((a) => <span key={a.alias_normalized} className="rounded-full border bg-[#faf9f6] px-2 py-1 text-xs">{a.alias_normalized}</span>) : <span className="text-xs text-[#777386]">No aliases recorded.</span>}</div></section>
      {selectedCanonical && canReview && <section className="border-t pt-4"><h5 className="font-bold">Question review &amp; visibility</h5><div className="mt-3 grid grid-cols-2 gap-2 text-xs"><label>Status<select aria-label="Approval status" value={selectedCanonical.approval_status} onChange={(e) => { const approvalStatus = e.target.value; if (window.confirm(`Change question status to ${approvalStatus.replace('_', ' ')}?`)) void reviewAction('PATCH', { id: selectedCanonical.id, approvalStatus }); }} className="mt-1 w-full rounded-lg border bg-white p-2"><option value="draft">Draft</option><option value="under_review">Under review</option><option value="approved">Approved</option><option value="archived">Archived</option></select></label><label>Gallery<select aria-label="Gallery visibility" value={selectedCanonical.gallery_status} onChange={(e) => { const galleryStatus = e.target.value; if (window.confirm('Change public gallery visibility for this question?')) void reviewAction('PATCH', { id: selectedCanonical.id, galleryStatus }); }} className="mt-1 w-full rounded-lg border bg-white p-2"><option value="hidden">Hidden</option><option value="curated">Featured</option><option value="eligible">Eligible</option></select></label><label>Priority<input aria-label="Display priority" type="number" defaultValue={selectedCanonical.display_priority} key={selectedCanonical.id + ':' + selectedCanonical.display_priority} onBlur={(e) => { const displayPriority = Number(e.target.value); if (displayPriority !== selectedCanonical.display_priority) void reviewAction('PATCH', { id: selectedCanonical.id, displayPriority }); }} className="mt-1 w-full rounded-lg border p-2"/></label><label>Review due<input aria-label="Review due date" type="date" value={selectedCanonical.review_due_at?.slice(0,10) || ''} onChange={(e) => void reviewAction('PATCH', { id: selectedCanonical.id, reviewDueAt: e.target.value || null })} className="mt-1 w-full rounded-lg border p-2"/></label></div><p className="mt-2 text-xs text-[#777386]">Owner: {selectedCanonical.owner_email || 'Not assigned'}</p><div className="mt-3 flex gap-2"><input value={newAlias} onChange={(e) => setNewAlias(e.target.value)} placeholder="Add equivalent wording" className="min-w-0 flex-1 rounded-lg border p-2 text-xs"/><button onClick={async () => { if (newAlias.trim() && await reviewAction('POST', { questionId: selectedCanonical.id, alias: newAlias })) setNewAlias(''); }} className="rounded-lg bg-[#4d5a28] px-3 text-xs font-bold text-white">Add alias</button></div><div className="mt-3"><p className="text-xs font-bold">Question version history</p>{versions.filter((v) => v.question_id === selectedCanonical.id).length ? versions.filter((v) => v.question_id === selectedCanonical.id).slice(0,5).map((v) => <div key={v.version_number} className="mt-1 flex items-center justify-between text-xs"><span>v{v.version_number} · {new Date(v.changed_at).toLocaleString()}</span><button onClick={() => { if (window.confirm(`Restore question version ${v.version_number}?`)) void reviewAction('PATCH', { id: selectedCanonical.id, restoreVersion: v.version_number }); }} className="rounded border px-2 py-1 text-[#4d5a28]">Restore</button></div>) : <p className="mt-1 text-xs text-[#777386]">No saved question versions.</p>}</div></section>}
      {!selectedCanonical && <p className="rounded-lg bg-[#f7f4ed] p-2 text-xs text-[#56546a]">This item is not a canonical library record. Alias, gallery and question-version controls become available after it is added to the canonical library.</p>}
      {actionError && <p role="alert" className="rounded-lg bg-[#fff2ef] p-2 text-xs text-[#8b3b2e]">{actionError}</p>}
      <section className="border-t pt-4"><h5 className="font-bold">Linked knowledge documents ({active.documents.length})</h5>{active.documents.length ? active.documents.map((d) => <button key={d.id} onClick={() => { selectDocument(d); setEditing(false); }} className={`mt-2 block w-full rounded-lg border p-2 text-left text-sm ${selectedDocument === d.id ? 'border-[#8a9e60] bg-[#f8faef]' : ''}`}>▤ {d.title}<span className="mt-1 block text-xs text-[#777386]">{d.approval_status} · {d.version} · {d.access_level}</span></button>) : <p className="mt-2 text-xs text-[#777386]">No exact document linked; broader retrieval may be used.</p>}</section>
      <section className="border-t pt-4"><h5 className="font-bold">Available resources ({linkedResources.length})</h5>{linkedResources.length ? <div className="mt-2 grid grid-cols-2 gap-2">{linkedResources.map((r) => <div key={r.id} className="rounded-xl bg-[#f8f6f1] p-3 text-xs"><b className="uppercase text-[#4d5a28]">{r.resource_type.replace('_',' ')}</b><p className="mt-1">{r.title}</p></div>)}</div> : <p className="mt-2 text-xs text-[#777386]">No approved linked resources recorded.</p>}</section>
      <section className="border-t pt-4"><h5 className="font-bold">Answer preview</h5>{document && form ? editing ? <div className="mt-3 space-y-3"><label className="block text-xs font-bold">Answer title<input value={form.title} onChange={(e) => setForm({...form,title:e.target.value})} className="mt-1 w-full rounded-lg border p-2 text-sm font-normal"/></label><label className="block text-xs font-bold">Exact answer summary<textarea rows={5} value={form.answer_summary || ''} onChange={(e) => setForm({...form,answer_summary:e.target.value})} className="mt-1 w-full rounded-lg border p-2 text-sm font-normal"/></label><label className="block text-xs font-bold">Key points (one per line)<textarea rows={3} value={points} onChange={(e) => setPoints(e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-sm font-normal"/></label><label className="block text-xs font-bold">Practical insight<textarea rows={2} value={form.approved_insight || ''} onChange={(e) => setForm({...form,approved_insight:e.target.value})} className="mt-1 w-full rounded-lg border p-2 text-sm font-normal"/></label><details><summary className="cursor-pointer text-xs font-bold">Underlying knowledge</summary><textarea aria-label="Underlying knowledge content" rows={5} value={form.content} onChange={(e) => setForm({...form,content:e.target.value})} className="mt-2 w-full rounded-lg border p-2 text-sm"/></details><button disabled={saving} onClick={save} className="rounded-lg bg-[#4d5a28] px-4 py-2 text-sm font-bold text-white">{saving ? 'Saving…' : 'Save answer'}</button></div> : <div className="mt-2 text-sm leading-relaxed text-[#56546a]"><p>{document.answer_summary || 'No answer summary recorded.'}</p>{Boolean(document.key_points?.length) && <ul className="mt-2 list-disc pl-5">{document.key_points?.map((p) => <li key={p}>{p}</li>)}</ul>}{document.approved_insight && <p className="mt-2">{document.approved_insight}</p>}</div> : <p className="mt-2 text-xs text-[#777386]">No exact answer recorded.</p>}</section>
      <section className="border-t pt-4"><h5 className="font-bold">Related questions</h5><p className="mt-2 text-xs text-[#56546a]">{document?.related_questions?.filter((q) => normalise(q) !== selected).join(' · ') || 'No related questions recorded.'}</p></section>
      {document && <button onClick={() => setEditing(!editing)} className="rounded-lg border border-[#899968] px-4 py-2 text-sm font-bold text-[#4d5a28]">{editing ? 'Close editor' : 'Edit answer'}</button>}{message && <p role="status" className="rounded-xl bg-[#f5f0e8] p-3 text-sm">{message}</p>}</div>}</aside>
    </div>{message && !active && <p role="status" className="text-sm text-[#8b3b2e]">{message}</p>}
  </section>;
}
