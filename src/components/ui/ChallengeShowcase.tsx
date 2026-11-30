import { useEffect, useState } from 'react';

type Question = { id: string; canonical_question: string; category: string; answer_preview: string; gallery_status: 'curated' | 'eligible'; unique_visitors?: number };

const fallbackQuestions: Question[] = [
  { id: 'fractional', canonical_question: 'When is fractional Human Capital leadership appropriate?', category: 'People Advisory', answer_preview: 'Flexible senior people leadership can help when a business needs strategic direction without immediately creating a full-time executive role.', gallery_status: 'curated' },
  { id: 'culture', canonical_question: 'How can we improve organisational culture in a practical way?', category: 'People & Culture', answer_preview: 'Effective culture work starts with the behaviours, leadership routines and employee experiences that shape everyday work.', gallery_status: 'curated' },
  { id: 'change', canonical_question: 'How can we prepare employees for organisational change?', category: 'Business Transformation', answer_preview: 'Successful change makes the case for change clear, equips leaders and helps teams adopt new ways of working.', gallery_status: 'curated' },
  { id: 'structure', canonical_question: 'How can we clarify roles, accountability and decision rights?', category: 'Organisation Design', answer_preview: 'Clear decision rights, role expectations and operating rhythms help teams act with confidence.', gallery_status: 'curated' },
  { id: 'talent', canonical_question: 'How can we improve our candidate experience?', category: 'Recruitment', answer_preview: 'Candidate experience improves when role expectations, communication and decision-making are clear from the outset.', gallery_status: 'curated' }
];

const accents = ['from-[#cbd6af] via-[#f5f0e8] to-[#e6e0f3]', 'from-[#e6e0f3] via-[#f5f0e8] to-[#bfcda0]', 'from-[#d8e3c2] via-[#faf8f3] to-[#ddd4ef]', 'from-[#e9ddc8] via-[#f5f0e8] to-[#c8d7b2]', 'from-[#ddd4ef] via-[#faf8f3] to-[#d6e1bc]'];

export default function ChallengeShowcase({ onExplore }: { onExplore: (question: string) => void }) {
  const [questions, setQuestions] = useState<Question[]>(fallbackQuestions);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/question-gallery', { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((payload) => {
        if (!Array.isArray(payload.questions) || !payload.questions.length) return;
        setQuestions(payload.questions.slice(0, 5));
        setActiveIndex(0);
      }).catch(() => undefined);
    return () => controller.abort();
  }, []);

  return <section className="mt-[44px]" aria-label="Approved questions to explore">
    <div className="flex h-[430px] flex-col gap-2 sm:h-[286px] sm:flex-row" aria-label="Approved questions to explore">{questions.map((question, index) => {
      const active = index === activeIndex;
      const label = question.gallery_status === 'eligible' && (question.unique_visitors || 0) >= 5 ? 'Most explored' : question.gallery_status === 'curated' ? 'Featured' : 'Approved answer';
      return <article key={question.id} role="button" tabIndex={0} aria-expanded={active} onMouseEnter={() => setActiveIndex(index)} onFocus={() => setActiveIndex(index)} onClick={() => setActiveIndex(index)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActiveIndex(index); } }} className={`group relative min-w-0 overflow-hidden rounded-2xl border border-[#ded9d0] bg-gradient-to-br ${accents[index % accents.length]} p-4 shadow-sm transition-[flex,box-shadow] duration-500 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4d5a28] ${active ? 'flex-[4] shadow-[0_10px_25px_rgba(77,90,40,.15)]' : 'flex-1 cursor-pointer hover:shadow-md'}`}>
        <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(77,90,40,.22)_1px,transparent_1px)] [background-size:12px_12px]" aria-hidden="true" />
        <div className="relative flex h-full flex-col"><div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-[#4d5a28]"><span>{question.category}</span>{active && <span>{label}</span>}</div><div className={`mt-auto transition-all duration-300 ${active ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100'}`}><h3 className="max-w-md text-xl font-black leading-tight text-[#252525] sm:text-2xl">{question.canonical_question}</h3><p className="mt-2 max-w-lg text-sm leading-relaxed text-[#4f4c61]">{question.answer_preview}</p><button type="button" onClick={(event) => { event.stopPropagation(); onExplore(question.canonical_question); }} className="mt-4 rounded-full border border-[#4d5a28] bg-[#4d5a28] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#3d491f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4d5a28] focus-visible:ring-offset-2">Explore this answer</button></div></div>
      </article>;
    })}</div>
    <div className="mt-2 flex gap-1.5 sm:hidden" aria-label="Select a question">{questions.map((question, index) => <button key={question.id} type="button" onClick={() => setActiveIndex(index)} aria-label={`Show ${question.canonical_question}`} className={`h-1.5 flex-1 rounded-full transition-colors ${index === activeIndex ? 'bg-[#4d5a28]' : 'bg-[#ded9d0]'}`} />)}</div>
  </section>;
}
