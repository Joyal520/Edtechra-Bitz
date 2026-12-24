import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Share2,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ArrowRight,
  FolderOpen,
  Sparkles,
  BookOpen
} from 'lucide-react';
import {
  KnowledgeBitzFact,
  getKnowledgeBitzCategoryById,
  getFactsByCategory,
  getFallbackThumbnailForCategory,
  KNOWLEDGE_BITZ_FACTS
} from '@/data/knowledgeBitzCollection';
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
  const [isLearnMoreOpen, setIsLearnMoreOpen] = useState<boolean>(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const learnMoreRef = useRef<HTMLDivElement | null>(null);

  const category = getKnowledgeBitzCategoryById(fact.category_id);
  const fallbackSrc = getFallbackThumbnailForCategory(fact.category_id);

  // Reset Learn More expansion when navigating to a different fact
  useEffect(() => {
    setIsLearnMoreOpen(false);
    setIsMoreMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [fact.id]);

  // Close More dropdown when clicking outside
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

  const getPublicUrl = () => {
    return `${window.location.origin}/explore/knowledge-bitz/${fact.id}`;
  };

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

  const handleToggleLearnMore = () => {
    const next = !isLearnMoreOpen;
    setIsLearnMoreOpen(next);
    if (next) {
      setTimeout(() => {
        learnMoreRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    }
  };

  // Previous / Next navigation across the 100 facts
  const currentIndex = KNOWLEDGE_BITZ_FACTS.findIndex((f) => f.id === fact.id);
  const prevFact = currentIndex > 0 ? KNOWLEDGE_BITZ_FACTS[currentIndex - 1] : null;
  const nextFact =
    currentIndex >= 0 && currentIndex < KNOWLEDGE_BITZ_FACTS.length - 1
      ? KNOWLEDGE_BITZ_FACTS[currentIndex + 1]
      : null;

  // Related facts from the same category
  const relatedFacts = getFactsByCategory(fact.category_id)
    .filter((f) => f.id !== fact.id)
    .slice(0, 4);

  const paragraphs = fact.learn_more
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <article className="w-full max-w-3xl mx-auto pb-16 sm:pb-12">
      {/* Main Reading Card — Zero unnecessary space above thumbnail on mobile */}
      <div className="bg-[#081B35] sm:rounded-3xl sm:border sm:border-sky-400/20 overflow-hidden shadow-2xl shadow-blue-950/50">
        {/* A. LARGE THUMBNAIL (Full-width & prominent on mobile) */}
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] bg-[#040E1E]">
          <KnowledgeBitzImage
            src={fact.thumbnail_url}
            fallbackSrc={fallbackSrc}
            alt={fact.title}
            loading="eager"
          />

          {/* Subtle gradient overlay for readable back button */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-[#081B35]/80"
          />

          {/* Overlaid Back Button */}
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Knowledge Bitz"
            className="absolute top-3 left-3 sm:top-4 sm:left-4 inline-flex items-center gap-1.5 rounded-full bg-[#06152B]/80 hover:bg-[#06152B] backdrop-blur-md border border-white/20 text-white text-xs sm:text-sm font-bold px-3.5 py-2 shadow-lg transition-all active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back</span>
          </button>

          {/* Fact Number Pill */}
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 rounded-full bg-[#06152B]/80 backdrop-blur-md border border-white/20 text-sky-200 text-[11px] font-black px-3 py-1.5 shadow-lg">
            #{fact.number} / 100
          </div>
        </div>

        {/* B. ACTION BUTTONS — Directly below thumbnail: Save, Share, More */}
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-sky-400/15 bg-[#06162d]">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {/* Save */}
            <button
              type="button"
              onClick={() => {
                onToggleSave(fact.id, fact.category_id);
                showToast(isSaved ? 'Removed from Saved' : 'Saved to Knowledge Bitz');
              }}
              aria-pressed={isSaved}
              className={`min-h-[44px] flex items-center justify-center gap-2 rounded-2xl border text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer ${
                isSaved
                  ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                  : 'bg-[#0B2342] hover:bg-[#10305a] border-sky-400/20 text-slate-100'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-amber-300 text-amber-300' : ''}`}
              />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            {/* Share */}
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[44px] flex items-center justify-center gap-2 rounded-2xl border border-sky-400/20 bg-[#0B2342] hover:bg-[#10305a] text-slate-100 text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-sky-300 shrink-0" />
              <span>Share</span>
            </button>

            {/* More */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                aria-expanded={isMoreMenuOpen}
                aria-haspopup="menu"
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-2xl border border-sky-400/20 bg-[#0B2342] hover:bg-[#10305a] text-slate-100 text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4 text-slate-300 shrink-0" />
                <span>More</span>
              </button>

              {isMoreMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-sky-400/25 bg-[#081d3a] shadow-2xl shadow-black/60 py-1.5 z-30 overflow-hidden"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleCopyText(fact.quick_fact, 'Quick Fact')}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-sky-500/15 transition-colors cursor-pointer"
                  >
                    <Copy className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>Copy Quick Fact</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      handleCopyText(`${fact.title}\n\n${fact.quick_fact}\n\n${fact.learn_more}`, 'Full Fact')
                    }
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-sky-500/15 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>Copy Full Explanation</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleCopyText(getPublicUrl(), 'Link')}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-sky-500/15 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-sky-300 shrink-0" />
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
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-sky-500/15 border-t border-sky-400/15 mt-1 pt-2.5 transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>More in {category.name}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {toast && (
            <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-bold py-2 px-3">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{toast}</span>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Category Badge & Title */}
          <div className="space-y-3">
            {category && (
              <button
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 px-3 py-1 text-[11px] font-extrabold tracking-wide text-sky-200 uppercase transition-colors cursor-pointer"
              >
                <span>{category.emoji}</span>
                <span>{category.name}</span>
              </button>
            )}

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
              {fact.title}
            </h1>
          </div>

          {/* C. QUICK FACT (30 words) */}
          <section
            aria-label="Quick Fact"
            className="rounded-2xl border border-sky-400/25 bg-gradient-to-br from-[#0B2342] to-[#081d38] p-5 sm:p-6 space-y-2.5 shadow-inner"
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider uppercase text-sky-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quick Fact</span>
            </div>
            <p className="text-base sm:text-lg font-medium text-slate-100 leading-relaxed">
              {fact.quick_fact}
            </p>
          </section>

          {/* D. LEARN MORE (Expands to full 100-word explanation) */}
          <section ref={learnMoreRef} aria-label="Learn More" className="space-y-4">
            <button
              type="button"
              onClick={handleToggleLearnMore}
              aria-expanded={isLearnMoreOpen}
              className={`w-full min-h-[50px] flex items-center justify-between gap-3 rounded-2xl px-5 py-3.5 font-black text-sm sm:text-base transition-all active:scale-[0.99] cursor-pointer ${
                isLearnMoreOpen
                  ? 'bg-[#0B2342] border border-sky-400/35 text-sky-200 hover:bg-[#10305a]'
                  : 'bg-[#1677FF] hover:bg-[#2D8CFF] text-white shadow-lg shadow-blue-600/30'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{isLearnMoreOpen ? 'Hide Full Explanation' : 'Learn More'}</span>
              </span>
              {isLearnMoreOpen ? (
                <ChevronUp className="w-5 h-5 shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 shrink-0" />
              )}
            </button>

            {isLearnMoreOpen && (
              <div className="rounded-2xl border border-slate-700/70 bg-[#051225] p-5 sm:p-7 space-y-4">
                <div className="flex items-center gap-2 text-xs font-black tracking-wider uppercase text-cyan-300">
                  <span>Full Explanation</span>
                </div>
                <div className="space-y-3.5 text-[15px] sm:text-base font-normal text-slate-200 leading-[1.75]">
                  {paragraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Previous / Next Fact Navigation */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-sky-400/15">
            {prevFact ? (
              <button
                type="button"
                onClick={() => onSelectFact(prevFact.id)}
                className="flex-1 min-w-0 flex items-center gap-2 rounded-2xl border border-sky-400/20 bg-[#06162d] hover:bg-[#0B2342] px-3.5 py-3 text-left transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-sky-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Previous
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">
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
                className="flex-1 min-w-0 flex items-center justify-end gap-2 rounded-2xl border border-sky-400/20 bg-[#06162d] hover:bg-[#0B2342] px-3.5 py-3 text-right transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Next
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">
                    {nextFact.title}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-sky-300 shrink-0" />
              </button>
            ) : (
              <div className="flex-1" />
            )}
          </div>
        </div>
      </div>

      {/* More From This Category */}
      {relatedFacts.length > 0 && category && (
        <section className="mt-8 px-3 sm:px-0 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-black text-white">
              {category.emoji} More in {category.name}
            </h2>
            <button
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className="text-xs font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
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
                className="group text-left rounded-2xl border border-sky-400/20 bg-[#081B35] hover:border-sky-400/50 overflow-hidden transition-all cursor-pointer flex flex-col"
              >
                <div className="w-full aspect-[16/10] overflow-hidden bg-[#040E1E]">
                  <KnowledgeBitzImage
                    src={item.thumbnail_url}
                    fallbackSrc={fallbackSrc}
                    alt={item.title}
                    className="group-hover:scale-105"
                  />
                </div>
                <div className="p-2.5 flex-1">
                  <p className="text-xs font-extrabold text-white line-clamp-2 leading-snug group-hover:text-sky-300 transition-colors">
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
