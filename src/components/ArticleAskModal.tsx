import { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';

type Answer = { title?: string; summary?: string; key_points?: string[]; error?: string };

export default function ArticleAskModal({ articleTitle }: { articleTitle: string }) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [loading, setLoading] = useState(false);
  const close = () => { setOpen(false); setAnswer(null); setQuestion(''); };
  const ask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    try {
      const response = await fetch('/api/answer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: `Article context: ${articleTitle}\nVisitor question: ${question.trim()}` }) });
      setAnswer(await response.json());
    } catch { setAnswer({ error: 'The answer service is temporarily unavailable.' }); }
    finally { setLoading(false); }
  };
  return <><button type="button" onClick={() => setOpen(true)} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#4d5a28] px-5 py-3 font-bold text-white"><MessageSquare size={17}/>Ask about this article</button>{open && <div className="fixed inset-0 z-[80] grid place-items-center bg-black/35 p-4" role="dialog" aria-modal="true" aria-label="Ask about this article" onMouseDown={close}><form onSubmit={ask} onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-xl rounded-3xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#4d5a28]">Ask about this article</p><h2 className="mt-1 text-2xl font-black">{articleTitle}</h2></div><button type="button" onClick={close} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-[#f0ece4] text-[#4d5a28]"><X size={18}/></button></div>{answer ? <div className="mt-5 rounded-2xl border border-[#e5e1ec] bg-[#fbfaff] p-4"><h3 className="text-xl font-black">{answer.title || 'Answer'}</h3><p className="mt-2 text-sm leading-relaxed text-[#36344d]">{answer.summary || answer.error || 'No answer is available yet.'}</p>{answer.key_points?.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{answer.key_points.map((point) => <li key={point}>{point}</li>)}</ul> : null}<button type="button" onClick={() => setAnswer(null)} className="mt-4 text-sm font-bold text-[#4d5a28]">Ask another question</button></div> : <><p className="mt-3 text-sm text-[#56546a]">Ask a specific question about what you have just read.</p><textarea autoFocus required value={question} onChange={(event) => setQuestion(event.target.value)} rows={4} placeholder="What would you like to know?" className="mt-4 w-full resize-y rounded-2xl border border-[#ded9d0] p-3 text-sm outline-none focus:border-[#6b7c3a]"/><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setQuestion('')} disabled={!question} className="rounded-full px-4 py-2 text-sm font-bold text-[#4d5a28] disabled:opacity-40">Clear text</button><button type="button" onClick={close} className="rounded-full px-4 py-2 text-sm font-bold">Cancel</button><button disabled={loading || !question.trim()} className="inline-flex items-center gap-2 rounded-full bg-[#4d5a28] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"><Send size={16}/>{loading ? 'Finding answer...' : 'Ask question'}</button></div></>}</form></div>}</>;
}
