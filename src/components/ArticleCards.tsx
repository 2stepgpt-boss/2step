import React from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';

export type ArticleCardData = {
  slug: string;
  category: string;
  title: string;
  description: string;
  gradient: string;
};

export function ArticleCard({ article, onAsk }: { article: ArticleCardData; onAsk?: (article: ArticleCardData) => void }) {
  return <div><a href={`/articles/${article.slug}`} className={`group relative flex min-h-72 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-6 text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-2xl ${article.gradient}`}>
    <div className="absolute -right-9 -top-10 select-none text-[13rem] font-black leading-none text-white/[.12]" aria-hidden="true">{article.category.charAt(0)}</div>
    <div className="absolute inset-0 bg-gradient-to-t from-[#18200d]/65 via-transparent to-white/[.08] transition-opacity duration-300 group-hover:opacity-80"/>
    <div className="relative z-10">
      <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-white/85">{article.category}</p>
      <h3 className="max-w-xs text-2xl font-black leading-tight">{article.title}</h3>
    </div>
    <span className="relative z-10 inline-flex w-fit items-center gap-2 rounded-lg bg-white/20 px-4 py-2 text-sm font-bold backdrop-blur-sm transition group-hover:bg-white/30"><BookOpen size={16}/>Read article <ArrowUpRight size={15}/></span>
  </a>{onAsk && <button type="button" onClick={() => onAsk(article)} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#cbd6af] bg-white px-3 py-2.5 text-sm font-bold text-[#4d5a28] transition hover:bg-[#f5f8eb]"><BookOpen size={16}/>Ask about this article <ArrowUpRight size={15}/></button>}</div>;
}

export function ArticleCardGrid({ articles, onAsk }: { articles: ArticleCardData[]; onAsk?: (article: ArticleCardData) => void }) {
  return <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{articles.map((article) => <ArticleCard key={article.slug} article={article} onAsk={onAsk}/>)}</div>;
}
