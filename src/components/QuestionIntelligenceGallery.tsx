import { useEffect, useState } from 'react';
import { BookOpen, MessageCircleMore } from 'lucide-react';

type GalleryQuestion = { id: string; canonical_question: string; category: string; answer_preview: string; gallery_status: 'curated' | 'eligible'; asks: number; helpful_votes: number; unique_visitors?: number };

const curatedFallback: GalleryQuestion[] = [
  { id: 'fractional', canonical_question: 'When is fractional Human Capital leadership appropriate?', category: 'People Advisory', answer_preview: 'Flexible senior people leadership can help when a business needs strategic direction without immediately creating a full-time executive role.', gallery_status: 'curated', asks: 0, helpful_votes: 0 },
  { id: 'culture', canonical_question: 'How can we improve organisational culture in a practical way?', category: 'People & Culture', answer_preview: 'Effective culture work starts with the behaviours, leadership routines and employee experiences that shape everyday work.', gallery_status: 'curated', asks: 0, helpful_votes: 0 },
  { id: 'change', canonical_question: 'How can we prepare employees for organisational change?', category: 'Business Transformation', answer_preview: 'Successful change makes the case for change clear, equips leaders and helps teams adopt new ways of working.', gallery_status: 'curated', asks: 0, helpful_votes: 0 },
  { id: 'talent', canonical_question: 'How can we improve our candidate experience?', category: 'Recruitment', answer_preview: 'Candidate experience improves when role expectations, communication and decision-making are clear from the outset.', gallery_status: 'curated', asks: 0, helpful_votes: 0 }
];

export default function QuestionIntelligenceGallery({ onExplore }: { onExplore: (question: string) => void }) {
  const [questions, setQuestions] = useState<GalleryQuestion[]>(curatedFallback);
  const [usingLiveQuestions, setUsingLiveQuestions] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/question-gallery', { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((payload) => {
        if (!Array.isArray(payload.questions) || !payload.questions.length) return;
        setQuestions(payload.questions.slice(0, 6));
        setUsingLiveQuestions(true);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  return <section className="mt-6" aria-labelledby="question-gallery-title">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#4d5a28]">Question intelligence</p><h2 id="question-gallery-title" className="mt-1 text-2xl font-black text-[#252525] sm:text-3xl">{usingLiveQuestions ? 'What organisations are exploring' : 'Start with a question that matters'}</h2></div><p className="max-w-[19rem] text-sm leading-snug text-[#4f4c61]">{usingLiveQuestions ? 'Approved answers informed by what visitors are exploring.' : 'Choose a practical starting point, or ask your own question above.'}</p></div>
    <div className="mt-4 flex snap-x gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">{questions.map((item) => <article key={item.id} className="flex min-h-[220px] w-[82%] shrink-0 snap-start flex-col rounded-2xl border border-[#ded9d0] bg-white p-4 shadow-sm sm:w-auto"><div className="flex items-center justify-between gap-3"><span className="rounded-full bg-[#f0ece4] px-2.5 py-1 text-[11px] font-bold text-[#4d5a28]">{item.category}</span><span className="text-[11px] font-bold uppercase tracking-wide text-[#6b6b6b]">{item.gallery_status === 'eligible' && (item.unique_visitors || 0) >= 5 ? 'Most explored' : item.gallery_status === 'curated' ? 'Featured' : 'Approved answer'}</span></div><h3 className="mt-4 text-xl font-black leading-tight text-[#252525]">{item.canonical_question}</h3><p className="mt-2 text-sm leading-relaxed text-[#4f4c61]">{item.answer_preview}</p><button type="button" onClick={() => onExplore(item.canonical_question)} className="mt-auto inline-flex items-center gap-2 pt-4 text-left text-sm font-bold text-[#4d5a28] hover:text-[#3d491f]"><BookOpen size={16}/>Explore this answer</button></article>)}</div>
    <p className="mt-2 flex items-center gap-2 text-xs text-[#6b6b6b]"><MessageCircleMore size={14} className="text-[#4d5a28]"/>Questions are published only after an approved answer is available.</p>
  </section>;
}
