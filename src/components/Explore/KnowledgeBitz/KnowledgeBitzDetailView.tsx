import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Share2,
  MoreHorizontal,
  Copy,
  Check,
  ArrowRight,
  FolderOpen,
  BookOpen,
  ExternalLink,
  HelpCircle
} from 'lucide-react';
import {
  KnowledgeBitzFact,
  getKnowledgeBitzCategoryById,
  getFactsByCategory,
  getFallbackThumbnailForCategory,
  KNOWLEDGE_BITZ_FACTS
} from '@/data/knowledgeBitzCollection';
import { fetchR2CategoryTopics } from '@/services/knowledgeBitzR2Client';
import { KnowledgeBitzImage } from './KnowledgeBitzImage';

interface KnowledgeBitzDetailViewProps {
  fact: KnowledgeBitzFact;
  isSaved: boolean;
  onToggleSave: (factId: string, categoryId: string) => void;
  onBack: () => void;
  onSelectFact: (factId: string) => void;
  onSelectCategory: (categoryId: string) => void;
}

export const KnowledgeBitzDetailView: React.FC<KnowledgeBitzDetailViewProps> = ({
  fact,
  isSaved,
  onToggleSave,
  onBack,
  onSelectFact,
  onSelectCategory
}) => {
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const [categoryFacts, setCategoryFacts] = useState<KnowledgeBitzFact[]>(() =>
    getFactsByCategory(fact.category_id)
  );
  const [selectedQuizIdx, setSelectedQuizIdx] = useState<number | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const category = getKnowledgeBitzCategoryById(fact.category_id);
  const fallbackSrc = getFallbackThumbnailForCategory(fact.category_id);

  useEffect(() => {
    setIsMoreMenuOpen(false);
    setSelectedQuizIdx(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [fact.id]);

  useEffect(() => {
    let active = true;
    fetchR2CategoryTopics(fact.category_id).then((list) => {
      if (active && list.length > 0) setCategoryFacts(list);
    });
    return () => {
      active = false;
    };
  }, [fact.category_id]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    }
    if (isMoreMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isMoreMenuOpen]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const getPublicUrl = () => `${window.location.origin}/explore/knowledge-bitz/${fact.id}`;

  const handleShare = async () => {
    const shareUrl = getPublicUrl();
    const shareData = {
      title: `${fact.title} — EdTechra Knowledge Bitz`,
      text: fact.quick_fact,
      url: shareUrl
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${fact.title}\n${shareUrl}`);
      showToast('Link copied to clipboard');
    } catch {
      showToast('Could not copy link');
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    setIsMoreMenuOpen(false);
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied`);
    } catch {
      showToast('Copy failed');
    }
  };

  const navPool = categoryFacts.length > 0 ? categoryFacts : KNOWLEDGE_BITZ_FACTS;
  const currentIndex = navPool.findIndex((f) => f.id === fact.id);
  const prevFact = currentIndex > 0 ? navPool[currentIndex - 1] : null;
  const nextFact =
    currentIndex >= 0 && currentIndex < navPool.length - 1
      ? navPool[currentIndex + 1]
      : null;

  const relatedFacts = navPool
    .filter((f) => f.id !== fact.id)
    .slice(0, 4);

  const paragraphs = fact.learn_more
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <article className="w-full max-w-3xl mx-auto bg-white text-[#0F233A] sm:rounded-3xl sm:shadow-[0_10px_40px_rgba(15,35,58,0.08)] sm:border sm:border-slate-200/80 overflow-hidden pb-24 sm:pb-10">
      {/* 1. FULL-WIDTH YOUTUBE-STYLE THUMBNAIL (edge-to-edge on mobile, zero margins/radius) */}
      <div className="relative w-full aspect-[16/9] bg-[#DCE8F6]">
        <KnowledgeBitzImage
          src={fact.thumbnail_url}
          fallbackSrc={fallbackSrc}
          alt={fact.title}
          loading="eager"
        />

        {/* Overlaid Back Button */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Knowledge Bitz"
          className="absolute top-3 left-3 sm:top-4 sm:left-4 inline-flex items-center gap-1.5 rounded-full bg-[#0F233A]/75 hover:bg-[#0F233A] backdrop-blur-md text-white text-xs sm:text-sm font-bold px-3.5 py-2 shadow-lg transition-all active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back</span>
        </button>
      </div>

      {/* Action Buttons: Save, Share, More */}
      <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-slate-100 bg-white">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              onToggleSave(fact.id, fact.category_id);
              showToast(isSaved ? 'Removed from Saved' : 'Saved');
            }}
            aria-pressed={isSaved}
            className={`min-h-[44px] flex items-center justify-center gap-2 rounded-full border text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer ${
              isSaved
                ? 'bg-[#0B6EF6] border-[#0B6EF6] text-white'
                : 'bg-[#F1F5FA] hover:bg-[#E5EDF7] border-[#DDE6F2] text-[#0F233A]'
            }`}
          >
            <Bookmark className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-white' : ''}`} />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[44px] flex items-center justify-center gap-2 rounded-full border border-[#DDE6F2] bg-[#F1F5FA] hover:bg-[#E5EDF7] text-[#0F233A] text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>Share</span>
          </button>

          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setIsMoreMenuOpen((prev) => !prev)}
              aria-expanded={isMoreMenuOpen}
              aria-haspopup="menu"
              className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-full border border-[#DDE6F2] bg-[#F1F5FA] hover:bg-[#E5EDF7] text-[#0F233A] text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4 shrink-0" />
              <span>More</span>
            </button>

            {isMoreMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl py-1.5 z-30 overflow-hidden"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleCopyText(fact.quick_fact, 'Quick Fact')}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-[#0F233A] hover:bg-slate-50 cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#0B6EF6] shrink-0" />
                  <span>Copy Quick Fact</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    handleCopyText(`${fact.title}\n\n${fact.quick_fact}\n\n${fact.learn_more}`, 'Full Fact')
                  }
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-[#0F233A] hover:bg-slate-50 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#0B6EF6] shrink-0" />
                  <span>Copy Full Explanation</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleCopyText(getPublicUrl(), 'Link')}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-[#0F233A] hover:bg-slate-50 cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-[#0B6EF6] shrink-0" />
                  <span>Copy Fact Link</span>
                </button>
                {category && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      onSelectCategory(category.id);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-[#0F233A] hover:bg-slate-50 border-t border-slate-100 mt-1 pt-2.5 cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4 text-[#0B6EF6] shrink-0" />
                    <span>More in {category.name}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {toast && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold py-2 px-3">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
      </div>

      {/* CLEAN EDITORIAL READING LAYOUT — Directly on white page background (NO boxed panel!) */}
      <div className="px-5 sm:px-8 pt-6 pb-8 space-y-6">
        {/* 2. Category Label */}
        {category && (
          <button
            type="button"
            onClick={() => onSelectCategory(category.id)}
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B6EF6] hover:text-[#095ED4] cursor-pointer"
          >
            <img
              src={`/assets/knowledge-bitz/light/categories/${category.id}.png`}
              alt=""
              className="w-5 h-5 rounded-md object-contain shrink-0"
            />
            <span>{category.name}</span>
          </button>
        )}

        {/* 3. Large Topic Title (26–30px mobile) */}
        <h1 className="text-[26px] sm:text-[32px] font-black tracking-tight text-[#0F233A] leading-[1.2]">
          {fact.title}
        </h1>

        {/* 4 & 5. Quick Fact Heading + Text (19–21px, generous line height) */}
        <section aria-label="Quick Fact" className="space-y-2.5 pt-2">
          <h2 className="text-[21px] sm:text-[23px] font-black text-[#0F233A] tracking-tight">
            Quick Fact
          </h2>
          <p className="text-[19px] sm:text-[20px] font-normal text-[#1E2F47] leading-[1.7]">
            {fact.quick_fact}
          </p>
        </section>

        {/* Subtle Editorial Divider */}
        <hr className="border-slate-200" />

        {/* 6 & 7. Learn More Heading + Complete 100-word Explanation (19–21px) */}
        <section aria-label="Learn More" className="space-y-3">
          <h2 className="text-[21px] sm:text-[23px] font-black text-[#0F233A] tracking-tight">
            Learn More
          </h2>
          <div className="space-y-4 text-[19px] sm:text-[20px] font-normal text-[#1E2F47] leading-[1.75]">
            {paragraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </section>

        {/* Optional Simple Comprehension Check (clean, lightweight, no audio) */}
        {fact.comprehension_question &&
          Array.isArray(fact.comprehension_question.options) &&
          fact.comprehension_question.options.length > 0 && (
            <section aria-label="Quick Check" className="pt-4 border-t border-slate-200 space-y-3">
              <h2 className="flex items-center gap-2 text-[19px] sm:text-[21px] font-black text-[#0F233A] tracking-tight">
                <HelpCircle className="w-5 h-5 text-[#0B6EF6] shrink-0" />
                <span>Quick Check</span>
              </h2>
              <p className="text-[17px] sm:text-[18px] font-semibold text-[#1E2F47] leading-snug">
                {fact.comprehension_question.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {fact.comprehension_question.options.map((opt, idx) => {
                  const isChosen = selectedQuizIdx === idx;
                  const isCorrect = idx === fact.comprehension_question!.correctIndex;
                  const answered = selectedQuizIdx !== null;
                  let btnClass =
                    'bg-[#F7FAFE] hover:bg-[#EBF4FF] border-slate-200 text-[#0F233A]';
                  if (answered && isCorrect) {
                    btnClass = 'bg-emerald-50 border-emerald-400 text-emerald-900';
                  } else if (answered && isChosen && !isCorrect) {
                    btnClass = 'bg-rose-50 border-rose-300 text-rose-900';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedQuizIdx(idx)}
                      className={`min-h-[44px] text-left rounded-2xl border px-4 py-2.5 text-sm sm:text-[15px] font-bold transition-colors cursor-pointer ${btnClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selectedQuizIdx !== null && (
                <p
                  className={`text-sm font-semibold leading-relaxed ${
                    selectedQuizIdx === fact.comprehension_question.correctIndex
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {selectedQuizIdx === fact.comprehension_question.correctIndex
                    ? 'Correct! '
                    : 'Not quite. '}
                  {fact.comprehension_question.explanation}
                </p>
              )}
            </section>
          )}

        {/* Factual Sources & Image Attribution */}
        {((fact.references && fact.references.length > 0) || fact.attribution) && (
          <section className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-500">
            {fact.references && fact.references.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-slate-600">Sources:</span>
                {fact.references.map((ref, idx) => (
                  <a
                    key={idx}
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#0B6EF6] hover:underline font-medium"
                  >
                    <span>{ref.name}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}
            {fact.attribution && (
              <div>
                Image credit:{' '}
                {fact.pixabay_page_url ? (
                  <a
                    href={fact.pixabay_page_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0B6EF6] hover:underline"
                  >
                    {fact.attribution} via Pixabay
                  </a>
                ) : (
                  <span>{fact.attribution} via Pixabay</span>
                )}
              </div>
            )}
          </section>
        )}

        {/* Previous / Next Navigation */}
        <div className="flex items-center justify-between gap-3 pt-6 border-t border-slate-200">
          {prevFact ? (
            <button
              type="button"
              onClick={() => onSelectFact(prevFact.id)}
              className="flex-1 min-w-0 flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#F7FAFE] hover:bg-[#EBF4FF] px-3.5 py-3 text-left transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#0B6EF6] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Previous
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-[#0F233A] truncate">
                  {prevFact.title}
                </div>
              </div>
            </button>
          ) : (
            <div className="flex-1" />
          )}

          {nextFact ? (
            <button
              type="button"
              onClick={() => onSelectFact(nextFact.id)}
              className="flex-1 min-w-0 flex items-center justify-end gap-2 rounded-2xl border border-slate-200 bg-[#F7FAFE] hover:bg-[#EBF4FF] px-3.5 py-3 text-right transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Next
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-[#0F233A] truncate">
                  {nextFact.title}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0B6EF6] shrink-0" />
            </button>
          ) : (
            <div className="flex-1" />
          )}
        </div>
      </div>

      {/* More in Category */}
      {relatedFacts.length > 0 && category && (
        <section className="px-5 sm:px-8 pt-6 pb-2 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-black text-[#0F233A]">
              More in {category.name}
            </h2>
            <button
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className="text-xs font-extrabold text-[#0B6EF6] hover:text-[#095ED4] cursor-pointer"
            >
              View all 10
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {relatedFacts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectFact(item.id)}
                className="group text-left rounded-2xl border border-slate-200 bg-white hover:border-[#0B6EF6]/50 overflow-hidden shadow-xs transition-all cursor-pointer flex flex-col"
              >
                <div className="w-full aspect-[16/10] overflow-hidden bg-[#DCE8F6]">
                  <KnowledgeBitzImage
                    src={item.thumbnail_url}
                    fallbackSrc={fallbackSrc}
                    alt={item.title}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-2.5 flex-1">
                  <p className="text-xs font-extrabold text-[#0F233A] line-clamp-2 leading-snug group-hover:text-[#0B6EF6] transition-colors">
                    {item.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </article>
  );
};
