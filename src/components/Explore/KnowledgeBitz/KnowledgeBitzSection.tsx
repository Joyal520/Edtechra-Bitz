import React, { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  Bookmark,
  ArrowLeft,
  ArrowRight,
  Compass,
  Grid2x2,
  Layers,
  ChevronRight
} from 'lucide-react';
import {
  KNOWLEDGE_BITZ_CATEGORIES,
  KNOWLEDGE_BITZ_FACTS,
  KnowledgeBitzCategoryId,
  KnowledgeBitzFact,
  getKnowledgeBitzCategoryById,
  getFallbackThumbnailForCategory
} from '@/data/knowledgeBitzCollection';
import { useSavedKnowledgeBitz } from '@/hooks/useSavedKnowledgeBitz';
import { KnowledgeBitzHeroBanner } from './KnowledgeBitzHeroBanner';
import { KnowledgeBitzImage } from './KnowledgeBitzImage';

type BrowseView = 'categories' | 'all' | 'saved';

export const KnowledgeBitzSection: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const browseSectionRef = useRef<HTMLDivElement | null>(null);

  const initialCategory = searchParams.get('kbCategory') || '';
  const initialView = (searchParams.get('kbView') as BrowseView) || 'categories';
  const initialQuery = searchParams.get('kbSearch') || '';

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initialCategory);
  const [activeView, setActiveView] = useState<BrowseView>(
    initialView === 'all' || initialView === 'saved' ? initialView : 'categories'
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);

  const { savedIds, savedCount, isSaved, toggleSave } = useSavedKnowledgeBitz();

  const updateUrl = (nextCategory: string, nextView: BrowseView, nextQuery: string) => {
    const params = new URLSearchParams(searchParams);
    if (nextCategory) params.set('kbCategory', nextCategory);
    else params.delete('kbCategory');

    if (nextView !== 'categories') params.set('kbView', nextView);
    else params.delete('kbView');

    if (nextQuery.trim()) params.set('kbSearch', nextQuery.trim());
    else params.delete('kbSearch');

    setSearchParams(params, { replace: true });
  };

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setActiveView('all');
    updateUrl(categoryId, 'all', searchQuery);
    browseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSwitchView = (view: BrowseView) => {
    setActiveView(view);
    if (view === 'categories' || view === 'saved') {
      setSelectedCategoryId('');
      updateUrl('', view, searchQuery);
    } else {
      updateUrl(selectedCategoryId, view, searchQuery);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    updateUrl(selectedCategoryId, activeView, value);
  };

  const handleClearFilters = () => {
    setSelectedCategoryId('');
    setSearchQuery('');
    setActiveView('categories');
    updateUrl('', 'categories', '');
  };

  const handleOpenFact = (fact: KnowledgeBitzFact) => {
    // Preserve current browse state in browser history so Back returns cleanly
    const params = new URLSearchParams();
    if (selectedCategoryId) params.set('kbCategory', selectedCategoryId);
    if (activeView !== 'categories') params.set('kbView', activeView);
    if (searchQuery.trim()) params.set('kbSearch', searchQuery.trim());
    const qs = params.toString();
    navigate(`/explore/knowledge-bitz/${fact.id}`, {
      state: { returnTo: qs ? `/explore?${qs}` : '/explore' }
    });
  };

  const selectedCategory = useMemo(
    () => (selectedCategoryId ? getKnowledgeBitzCategoryById(selectedCategoryId) : undefined),
    [selectedCategoryId]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredFacts = useMemo(() => {
    let base: KnowledgeBitzFact[] = KNOWLEDGE_BITZ_FACTS;

    if (activeView === 'saved') {
      const savedSet = new Set(savedIds);
      base = base.filter((fact) => savedSet.has(fact.id));
    } else if (selectedCategoryId) {
      base = base.filter((fact) => fact.category_id === selectedCategoryId);
    }

    if (normalizedQuery) {
      base = base.filter((fact) => {
        const catName = getKnowledgeBitzCategoryById(fact.category_id)?.name.toLowerCase() || '';
        return (
          fact.title.toLowerCase().includes(normalizedQuery) ||
          fact.quick_fact.toLowerCase().includes(normalizedQuery) ||
          catName.includes(normalizedQuery)
        );
      });
    }

    return base;
  }, [activeView, savedIds, selectedCategoryId, normalizedQuery]);

  const showCategoryGrid =
    activeView === 'categories' && !selectedCategoryId && !normalizedQuery;

  return (
    <div className="w-full space-y-6 sm:space-y-8 pb-16 sm:pb-10">
      {/* Prominent Knowledge Bitz Hero Banner */}
      <KnowledgeBitzHeroBanner
        savedCount={savedCount}
        onExploreClick={() => {
          browseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onSavedClick={() => {
          handleSwitchView('saved');
          browseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {/* Browse & Discovery Controls */}
      <div ref={browseSectionRef} className="space-y-4 scroll-mt-20">
        {/* Search Input + View Switcher */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-300/80" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search 100 facts by title or topic..."
              aria-label="Search Knowledge Bitz facts"
              className="w-full min-h-[44px] pl-10 pr-9 py-2.5 rounded-2xl bg-[#081B35] border border-sky-400/25 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/25 text-sm font-medium text-white placeholder:text-slate-400 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Segmented View Buttons */}
          <div className="grid grid-cols-3 sm:inline-flex p-1 rounded-2xl bg-[#06152B] border border-sky-400/20 shrink-0 gap-1">
            <button
              type="button"
              onClick={() => handleSwitchView('categories')}
              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                activeView === 'categories' && !selectedCategoryId
                  ? 'bg-[#1677FF] text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Grid2x2 className="w-3.5 h-3.5 shrink-0" />
              <span>Categories</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('');
                setActiveView('all');
                updateUrl('', 'all', searchQuery);
              }}
              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                activeView === 'all' && !selectedCategoryId
                  ? 'bg-[#1677FF] text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>All 100</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchView('saved')}
              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                activeView === 'saved'
                  ? 'bg-[#1677FF] text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              <span>Saved{savedCount > 0 ? ` (${savedCount})` : ''}</span>
            </button>
          </div>
        </div>

        {/* Horizontal Category Filter Pills */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => {
              setSelectedCategoryId('');
              setActiveView('all');
              updateUrl('', 'all', searchQuery);
            }}
            className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-extrabold border whitespace-nowrap transition-all cursor-pointer ${
              !selectedCategoryId && activeView === 'all'
                ? 'bg-[#1677FF] border-sky-400 text-white shadow-sm'
                : 'bg-[#081B35] border-sky-400/20 text-slate-300 hover:border-sky-400/50 hover:text-white'
            }`}
          >
            All Categories
          </button>

          {KNOWLEDGE_BITZ_CATEGORIES.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold border whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1677FF] border-sky-400 text-white shadow-sm'
                    : 'bg-[#081B35] border-sky-400/20 text-slate-300 hover:border-sky-400/50 hover:text-white'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Breadcrumbs / Context Header when inside a category, search, or saved */}
        {!showCategoryGrid && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-300 min-w-0">
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Categories</span>
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="text-white font-extrabold truncate">
                {activeView === 'saved'
                  ? 'Saved Knowledge Bitz'
                  : selectedCategory
                  ? `${selectedCategory.emoji} ${selectedCategory.name}`
                  : normalizedQuery
                  ? `Search: "${searchQuery.trim()}"`
                  : 'All 100 Facts'}
              </span>
            </div>

            <span className="text-xs font-bold text-sky-200/80 bg-[#081B35] border border-sky-400/20 rounded-full px-3 py-1">
              {filteredFacts.length} {filteredFacts.length === 1 ? 'fact' : 'facts'}
            </span>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* 1. CATEGORY BROWSING GRID (4 cols desktop / 2 cols mobile)        */}
      {/* ================================================================= */}
      {showCategoryGrid ? (
        <section aria-label="Knowledge Bitz Categories" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                Explore by Category
              </h3>
              <p className="text-xs sm:text-sm text-slate-300/85 font-medium mt-0.5">
                Choose a topic below to discover 10 mind-blowing facts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('');
                setActiveView('all');
                updateUrl('', 'all', searchQuery);
              }}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-extrabold text-sky-300 hover:text-sky-200 cursor-pointer"
            >
              <span>Browse all 100</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {KNOWLEDGE_BITZ_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCategory(cat.id);
                  }
                }}
                className="group h-full flex flex-col rounded-2xl border border-sky-400/20 bg-[#081B35] hover:border-sky-400/60 hover:-translate-y-0.5 shadow-md hover:shadow-xl hover:shadow-blue-950/60 overflow-hidden transition-all duration-200 cursor-pointer text-left"
              >
                {/* Landscape Thumbnail */}
                <div className="relative w-full aspect-[16/10] bg-[#040E1E] overflow-hidden shrink-0">
                  <KnowledgeBitzImage
                    src={cat.thumbnail_url}
                    fallbackSrc={cat.fallback_thumbnail_url}
                    alt={cat.name}
                    className="group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081B35] via-transparent to-transparent"
                  />
                  <span className="absolute top-2 right-2 rounded-full bg-[#06152B]/85 backdrop-blur-md border border-white/15 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black text-sky-200">
                    {cat.fact_count} Facts
                  </span>
                </div>

                {/* Card Copy */}
                <div className="flex flex-col flex-1 p-3 sm:p-4 gap-2">
                  <h4 className="text-xs sm:text-sm font-black text-white leading-snug group-hover:text-sky-300 transition-colors">
                    <span className="mr-1.5">{cat.emoji}</span>
                    {cat.name}
                  </h4>

                  <p className="text-[11px] sm:text-xs text-slate-300/85 leading-relaxed line-clamp-2 flex-1">
                    {cat.shortDescription}
                  </p>

                  <div className="pt-1.5 mt-auto">
                    <span className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D284D] group-hover:bg-[#1677FF] text-sky-200 group-hover:text-white text-[11px] sm:text-xs font-extrabold py-2 px-3 transition-colors">
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        /* ================================================================= */
        /* 2. FACT CARDS GRID (Category / All 100 / Search / Saved)          */
        /* ================================================================= */
        <section aria-label="Knowledge Bitz Facts" className="space-y-4">
          {selectedCategory && !normalizedQuery && activeView !== 'saved' && (
            <div className="rounded-2xl border border-sky-400/20 bg-[#081B35]/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  {selectedCategory.emoji} {selectedCategory.name}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 font-medium">
                  {selectedCategory.shortDescription}
                </p>
              </div>
              <span className="self-start sm:self-center shrink-0 rounded-full bg-sky-500/15 border border-sky-400/30 px-3 py-1 text-xs font-extrabold text-sky-200">
                {selectedCategory.fact_count} Facts
              </span>
            </div>
          )}

          {filteredFacts.length === 0 ? (
            <div className="rounded-3xl border border-sky-400/20 bg-[#081B35] p-8 sm:p-12 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center text-sky-300">
                {activeView === 'saved' ? (
                  <Bookmark className="w-7 h-7" />
                ) : (
                  <Compass className="w-7 h-7" />
                )}
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-white">
                  {activeView === 'saved'
                    ? 'No saved facts yet'
                    : 'No matching facts found'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
                  {activeView === 'saved'
                    ? 'Tap Save on any fact while exploring to keep it here for quick reading later.'
                    : 'Try a different keyword or browse all 10 categories.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#1677FF] hover:bg-[#2D8CFF] text-white text-xs sm:text-sm font-black px-5 py-2.5 transition-all cursor-pointer"
              >
                <span>Browse Categories</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFacts.map((fact) => {
                const cat = getKnowledgeBitzCategoryById(fact.category_id);
                const saved = isSaved(fact.id);
                const fallbackSrc = getFallbackThumbnailForCategory(
                  fact.category_id as KnowledgeBitzCategoryId
                );

                return (
                  <article
                    key={fact.id}
                    onClick={() => handleOpenFact(fact)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenFact(fact);
                      }
                    }}
                    className="group h-full flex flex-col rounded-2xl border border-sky-400/20 bg-[#081B35] hover:border-sky-400/60 hover:-translate-y-0.5 shadow-md hover:shadow-xl hover:shadow-blue-950/60 overflow-hidden transition-all duration-200 cursor-pointer"
                  >
                    {/* Large Landscape Thumbnail */}
                    <div className="relative w-full aspect-[16/10] bg-[#040E1E] overflow-hidden shrink-0">
                      <KnowledgeBitzImage
                        src={fact.thumbnail_url}
                        fallbackSrc={fallbackSrc}
                        alt={fact.title}
                        className="group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081B35]/75 via-transparent to-black/25"
                      />

                      {/* Category Label */}
                      {cat && (
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#06152B]/85 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] font-extrabold text-sky-100 max-w-[72%] truncate">
                          <span>{cat.emoji}</span>
                          <span className="truncate">{cat.name}</span>
                        </span>
                      )}

                      {/* Quick Save Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSave(fact.id, fact.category_id);
                        }}
                        aria-label={saved ? `Unsave ${fact.title}` : `Save ${fact.title}`}
                        className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-90 cursor-pointer ${
                          saved
                            ? 'bg-amber-400/25 border-amber-300/60 text-amber-300'
                            : 'bg-[#06152B]/80 border-white/20 text-white hover:bg-[#06152B]'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${saved ? 'fill-amber-300' : ''}`} />
                      </button>
                    </div>

                    {/* Fact Content */}
                    <div className="flex flex-col flex-1 p-4 gap-2.5">
                      <h4 className="text-sm sm:text-base font-black text-white leading-snug line-clamp-2 group-hover:text-sky-300 transition-colors">
                        {fact.title}
                      </h4>

                      <p className="text-xs sm:text-[13px] text-slate-300/90 leading-relaxed line-clamp-2 flex-1">
                        {fact.quick_fact}
                      </p>

                      <div className="pt-2 mt-auto flex items-center justify-between border-t border-sky-400/15">
                        <span className="text-[11px] font-bold text-slate-400">
                          Fact #{fact.number}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-[#1677FF] group-hover:bg-[#2D8CFF] text-white text-xs font-extrabold px-3.5 py-1.5 transition-colors">
                          <span>Read More</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
