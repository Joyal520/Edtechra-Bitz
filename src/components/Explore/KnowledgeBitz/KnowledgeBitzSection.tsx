import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  Bookmark,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Compass,
  Layers,
  LayoutGrid,
  Calendar,
  SlidersHorizontal,
  Sparkles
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
import { useKnowledgeBitzPreferences } from '@/hooks/useKnowledgeBitzPreferences';
import { KnowledgeBitzHeroBanner } from './KnowledgeBitzHeroBanner';
import { KnowledgeBitzImage } from './KnowledgeBitzImage';
import { CustomizeKnowledgeBitzSheet } from './CustomizeKnowledgeBitzSheet';

type BrowseView = 'categories' | 'all' | 'saved';

function getTodaysFact(pool: KnowledgeBitzFact[]): KnowledgeBitzFact | null {
  if (pool.length === 0) return null;
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );
  return pool[dayOfYear % pool.length];
}

function getCategoryIconPath(categoryId: string): string {
  return `/assets/knowledge-bitz/categories/icons/${categoryId}.png`;
}

export const KnowledgeBitzSection: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const browseSectionRef = useRef<HTMLDivElement | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);

  const initialCategory = searchParams.get('kbCategory') || '';
  const initialView = (searchParams.get('kbView') as BrowseView) || 'categories';
  const initialQuery = searchParams.get('kbSearch') || '';

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initialCategory);
  const [activeView, setActiveView] = useState<BrowseView>(
    initialView === 'all' || initialView === 'saved' ? initialView : 'categories'
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState<boolean>(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState<boolean>(false);
  const [mobileShowSaved, setMobileShowSaved] = useState<boolean>(initialView === 'saved');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);
  const mobileFilterRef = useRef<HTMLDivElement | null>(null);

  const { savedIds, savedCount, isSaved, toggleSave } = useSavedKnowledgeBitz();
  const {
    selectedCategories,
    selectedSet,
    selectedCount,
    isAllSelected,
    applyPreferences
  } = useKnowledgeBitzPreferences();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setIsCategoryMenuOpen(false);
      }
      if (mobileFilterRef.current && !mobileFilterRef.current.contains(e.target as Node)) {
        setIsMobileFilterOpen(false);
      }
    }
    if (isCategoryMenuOpen || isMobileFilterOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isCategoryMenuOpen, isMobileFilterOpen]);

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
    setMobileShowSaved(false);
    setIsCategoryMenuOpen(false);
    updateUrl(categoryId, 'all', searchQuery);
    browseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSwitchView = (view: BrowseView) => {
    setActiveView(view);
    setMobileShowSaved(view === 'saved');
    setIsCategoryMenuOpen(false);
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
    setMobileShowSaved(false);
    setIsCategoryMenuOpen(false);
    updateUrl('', 'categories', '');
  };

  const handleOpenFact = (fact: KnowledgeBitzFact) => {
    const params = new URLSearchParams();
    if (selectedCategoryId) params.set('kbCategory', selectedCategoryId);
    if (activeView !== 'categories') params.set('kbView', activeView);
    if (searchQuery.trim()) params.set('kbSearch', searchQuery.trim());
    const qs = params.toString();
    navigate(`/explore/knowledge-bitz/${fact.id}`, {
      state: { returnTo: qs ? `/explore?${qs}` : '/explore' }
    });
  };

  const handleScrollRail = (dir: 'prev' | 'next') => {
    if (!railRef.current) return;
    railRef.current.scrollBy({
      left: dir === 'next' ? 280 : -280,
      behavior: 'smooth'
    });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Base personalised pool strictly filtered by selected preferences
  const personalizedPool = useMemo(() => {
    if (selectedCount === 0) return [];
    return KNOWLEDGE_BITZ_FACTS.filter((fact) => selectedSet.has(fact.category_id));
  }, [selectedCount, selectedSet]);

  // Mobile personalised feed (handles Saved toggle + quick dropdown + search + preferences)
  const mobileFacts = useMemo(() => {
    let base: KnowledgeBitzFact[] = mobileShowSaved
      ? KNOWLEDGE_BITZ_FACTS.filter((fact) => new Set(savedIds).has(fact.id))
      : selectedCategoryId
      ? personalizedPool.filter((fact) => fact.category_id === selectedCategoryId)
      : personalizedPool;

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
  }, [mobileShowSaved, savedIds, selectedCategoryId, personalizedPool, normalizedQuery]);

  // Featured Fact for mobile (respects selected categories)
  const featuredFact = useMemo(() => getTodaysFact(personalizedPool), [personalizedPool]);

  const selectedCategory = useMemo(
    () => (selectedCategoryId ? getKnowledgeBitzCategoryById(selectedCategoryId) : undefined),
    [selectedCategoryId]
  );

  // Desktop filtered facts
  const desktopFilteredFacts = useMemo(() => {
    let base: KnowledgeBitzFact[] = KNOWLEDGE_BITZ_FACTS;

    if (activeView === 'saved') {
      const savedSet = new Set(savedIds);
      base = base.filter((fact) => savedSet.has(fact.id));
    } else if (selectedCategoryId) {
      base = base.filter((fact) => fact.category_id === selectedCategoryId);
    } else {
      base = personalizedPool;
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
  }, [activeView, savedIds, selectedCategoryId, personalizedPool, normalizedQuery]);

  const showDesktopCategoryGrid =
    activeView === 'categories' && !selectedCategoryId && !normalizedQuery;

  const renderFactCard = (fact: KnowledgeBitzFact) => {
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
        className="group h-full flex flex-col rounded-2xl border border-sky-400/20 bg-gradient-to-b from-[#082447] to-[#051830] hover:border-cyan-400/60 hover:-translate-y-0.5 shadow-md hover:shadow-xl hover:shadow-blue-950/60 overflow-hidden transition-all duration-200 cursor-pointer min-w-0"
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
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#082447]/70 via-transparent to-black/25"
          />

          {/* Category Label with Cropped Illustration Icon */}
          {cat && (
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#04152a]/85 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] font-extrabold text-sky-100 max-w-[74%] truncate">
              <img
                src={getCategoryIconPath(cat.id)}
                alt=""
                className="w-4 h-4 object-contain shrink-0"
              />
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
                : 'bg-[#04152a]/80 border-white/20 text-white hover:bg-[#04152a]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-amber-300' : ''}`} />
          </button>
        </div>

        {/* Fact Content (Title + 30-word Quick Fact teaser) */}
        <div className="flex flex-col flex-1 p-3.5 sm:p-4 gap-2">
          <h3 className="text-sm sm:text-base font-black text-white leading-snug line-clamp-2 group-hover:text-cyan-200 transition-colors">
            {fact.title}
          </h3>

          <p className="text-xs sm:text-[13px] text-slate-300/90 leading-relaxed flex-1">
            {fact.quick_fact}
          </p>

          <div className="pt-2.5 mt-auto flex items-center justify-between border-t border-sky-400/15">
            <span className="text-[11px] font-bold text-slate-400">
              Fact #{fact.number}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#18dcf6] group-hover:bg-[#3ce5fc] text-[#04182e] text-xs font-black px-3.5 py-1.5 shadow-sm transition-colors">
              <span>Read More</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
            </span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="w-full space-y-4 md:space-y-7 pb-24 md:pb-10 min-w-0">
      {/* 1. HERO (Compact on Mobile, Full on Desktop) */}
      <KnowledgeBitzHeroBanner
        savedCount={savedCount}
        visibleFactCount={personalizedPool.length}
        onExploreClick={() => {
          handleSwitchView('categories');
          browseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onSavedClick={() => {
          handleSwitchView('saved');
          browseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onCustomizeClick={() => setIsCustomizeOpen(true)}
      />

      {/* ================================================================= */}
      {/* MOBILE LIGHT EDITORIAL EXPERIENCE (< md)                          */}
      {/* Order: Hero -> Search + single Personalise -> Featured -> Feed    */}
      {/* ================================================================= */}
      <div className="md:hidden space-y-5 min-w-0">
        {/* Search + SINGLE Personalise Button Row */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#526581]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search facts by title or topic..."
              aria-label="Search facts by title or topic"
              className="w-full min-h-[44px] pl-10 pr-8 py-2 rounded-full bg-white border border-[#DCE6F2] focus:border-[#0B6EF6] focus:outline-none focus:ring-2 focus:ring-[#0B6EF6]/15 text-[13px] font-medium text-[#0F233A] placeholder:text-[#7B8DA6] shadow-[0_2px_10px_rgba(15,35,58,0.04)] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsCustomizeOpen(true)}
            className="shrink-0 min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#F0F7FF] border border-[#DCE6F2] px-3.5 text-[13px] font-extrabold text-[#0F233A] shadow-[0_2px_10px_rgba(15,35,58,0.04)] transition-all active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#0B6EF6] shrink-0" />
            <span>Personalise</span>
          </button>
        </div>

        {/* Featured Fact Section (Large cohesive white editorial card) */}
        {!mobileShowSaved && !normalizedQuery && featuredFact && (
          <section aria-label="Featured Fact" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 className="inline-flex items-center gap-1.5 text-[17px] font-black text-[#0F233A] tracking-tight">
                <span aria-hidden="true" className="text-amber-400 text-lg leading-none">★</span>
                <span>Featured Fact</span>
              </h2>
              <span className="shrink-0 rounded-full bg-[#E8F2FF] border border-[#D4E6FF] px-3 py-1 text-[11px] font-extrabold text-[#0B6EF6]">
                Today&apos;s Pick
              </span>
            </div>

            <article
              onClick={() => handleOpenFact(featuredFact)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpenFact(featuredFact);
                }
              }}
              className="group rounded-3xl bg-white border border-[#E1EAF5] shadow-[0_8px_28px_rgba(15,35,58,0.07)] overflow-hidden active:scale-[0.99] transition-all cursor-pointer"
            >
              <div className="relative w-full aspect-[16/9] bg-[#DCE8F6] overflow-hidden">
                <KnowledgeBitzImage
                  src={featuredFact.thumbnail_url}
                  fallbackSrc={getFallbackThumbnailForCategory(featuredFact.category_id)}
                  alt={featuredFact.title}
                  loading="eager"
                />
                {/* Cyan Featured badge */}
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#2BE3EC] text-[#05233D] px-3 py-1 text-[11px] font-black shadow-sm">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>Featured</span>
                </span>

                {/* Dark circular Bookmark button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSave(featuredFact.id, featuredFact.category_id);
                  }}
                  aria-label={isSaved(featuredFact.id) ? `Unsave ${featuredFact.title}` : `Save ${featuredFact.title}`}
                  className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md shadow-md transition-all active:scale-90 cursor-pointer ${
                    isSaved(featuredFact.id)
                      ? 'bg-[#0B6EF6] text-white'
                      : 'bg-[#0F233A]/75 text-white hover:bg-[#0F233A]'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved(featuredFact.id) ? 'fill-white' : ''}`} />
                </button>
              </div>

              <div className="p-4 space-y-2.5">
                <h3 className="text-[18px] font-black text-[#0F233A] leading-snug tracking-tight">
                  {featuredFact.title}
                </h3>
                <p className="text-[13px] font-medium text-[#4B5F7A] leading-relaxed line-clamp-2">
                  {featuredFact.quick_fact}
                </p>
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6EF6] hover:bg-[#095ED4] text-white text-[13px] font-extrabold px-5 py-2.5 shadow-[0_4px_14px_rgba(11,110,246,0.28)] transition-colors">
                    <span>Read More</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* Your Feed Section */}
        <section aria-label="Your Feed" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="inline-flex items-center gap-2 text-[17px] font-black text-[#0F233A] tracking-tight min-w-0 truncate">
              <Layers className="w-4.5 h-4.5 text-[#0B6EF6] shrink-0" />
              <span className="truncate">
                {mobileShowSaved
                  ? 'Saved Facts'
                  : normalizedQuery
                  ? 'Search Results'
                  : 'Your Feed'}
              </span>
            </h2>

            {/* Compact category/saved selector */}
            <div className="relative shrink-0" ref={mobileFilterRef}>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen((prev) => !prev)}
                aria-expanded={isMobileFilterOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1 rounded-full bg-white border border-[#DCE6F2] px-3 py-1.5 text-[11.5px] font-extrabold text-[#0F233A] shadow-[0_2px_8px_rgba(15,35,58,0.04)] max-w-[165px] cursor-pointer"
              >
                <span className="truncate">
                  {mobileShowSaved
                    ? `Saved (${savedCount})`
                    : selectedCategory
                    ? selectedCategory.name
                    : isAllSelected
                    ? `All (${mobileFacts.length})`
                    : `${selectedCount} Topics`}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#4B5F7A] shrink-0" />
              </button>

              {isMobileFilterOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-30 max-h-72 overflow-y-auto"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileShowSaved(false);
                      setSelectedCategoryId('');
                      setIsMobileFilterOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-xs font-extrabold cursor-pointer ${
                      !mobileShowSaved && !selectedCategoryId ? 'bg-[#EBF4FF] text-[#0B6EF6]' : 'text-[#0F233A] hover:bg-slate-50'
                    }`}
                  >
                    <span>All Selected ({personalizedPool.length})</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileShowSaved(true);
                      setSelectedCategoryId('');
                      setIsMobileFilterOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-xs font-extrabold cursor-pointer ${
                      mobileShowSaved ? 'bg-[#EBF4FF] text-[#0B6EF6]' : 'text-[#0F233A] hover:bg-slate-50'
                    }`}
                  >
                    <span>Saved Facts ({savedCount})</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  {KNOWLEDGE_BITZ_CATEGORIES.filter((cat) => selectedSet.has(cat.id)).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMobileShowSaved(false);
                        setSelectedCategoryId(cat.id);
                        setIsMobileFilterOpen(false);
                      }}
                      className={`w-full flex items-center gap-2 px-3.5 py-2 text-left text-xs font-bold cursor-pointer ${
                        !mobileShowSaved && selectedCategoryId === cat.id
                          ? 'bg-[#EBF4FF] text-[#0B6EF6]'
                          : 'text-[#0F233A] hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={`/assets/knowledge-bitz/light/categories/${cat.id}.png`}
                        alt=""
                        className="w-5 h-5 rounded-md object-contain shrink-0"
                      />
                      <span className="truncate flex-1">{cat.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Empty state: 0 categories selected */}
          {!mobileShowSaved && selectedCount === 0 ? (
            <div className="rounded-3xl bg-white border border-[#DCE6F2] p-6 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EBF4FF] border border-[#D4E6FF] flex items-center justify-center text-[#0B6EF6]">
                <SlidersHorizontal className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-[#0F233A]">
                  No categories selected
                </h3>
                <p className="text-xs font-medium text-[#526581] leading-relaxed">
                  Tap Personalise above to choose at least one category for your feed.
                </p>
              </div>
            </div>
          ) : mobileFacts.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#DCE6F2] p-6 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EBF4FF] flex items-center justify-center text-[#0B6EF6]">
                {mobileShowSaved ? <Bookmark className="w-6 h-6" /> : <Compass className="w-6 h-6" />}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-[#0F233A]">
                  {mobileShowSaved ? 'No saved facts yet' : 'No matching facts'}
                </h3>
                <p className="text-xs font-medium text-[#526581]">
                  {mobileShowSaved
                    ? 'Tap the bookmark icon on any fact to save it here.'
                    : 'Try a different keyword or adjust your selected categories.'}
                </p>
              </div>
              {mobileShowSaved ? (
                <button
                  type="button"
                  onClick={() => setMobileShowSaved(false)}
                  className="inline-flex items-center rounded-full bg-[#0B6EF6] text-white text-xs font-extrabold px-5 py-2 cursor-pointer"
                >
                  Show Your Feed
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center rounded-full bg-[#0B6EF6] text-white text-xs font-extrabold px-5 py-2 cursor-pointer"
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            /* Horizontal Editorial White Fact Cards */
            <div className="space-y-3">
              {mobileFacts.map((fact) => {
                const saved = isSaved(fact.id);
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
                    className="flex items-start gap-3 p-2.5 rounded-2xl bg-white border border-[#E1EAF5] shadow-[0_4px_16px_rgba(15,35,58,0.05)] active:scale-[0.99] transition-all cursor-pointer min-w-0"
                  >
                    {/* Left Rounded Landscape Thumbnail */}
                    <div className="w-[110px] xs:w-[126px] aspect-[4/3] rounded-xl overflow-hidden bg-[#DCE8F6] shrink-0">
                      <KnowledgeBitzImage
                        src={fact.thumbnail_url}
                        fallbackSrc={getFallbackThumbnailForCategory(fact.category_id)}
                        alt={fact.title}
                      />
                    </div>

                    {/* Right Copy & Bookmark */}
                    <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between gap-1">
                      <div className="flex items-start justify-between gap-1.5 min-w-0">
                        <h3 className="text-[13.5px] xs:text-[14.5px] font-black text-[#0F233A] leading-snug line-clamp-2 min-w-0">
                          {fact.title}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSave(fact.id, fact.category_id);
                          }}
                          aria-label={saved ? `Unsave ${fact.title}` : `Save ${fact.title}`}
                          className={`p-1 -mr-1 -mt-0.5 rounded-lg shrink-0 transition-colors cursor-pointer ${
                            saved ? 'text-[#0B6EF6]' : 'text-[#4B5F7A] hover:text-[#0F233A]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${saved ? 'fill-[#0B6EF6]' : ''}`} />
                        </button>
                      </div>
                      <p className="text-[11.5px] xs:text-[12px] font-medium text-[#526581] leading-relaxed line-clamp-2">
                        {fact.quick_fact}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ================================================================= */}
      {/* DESKTOP EXPERIENCE (>= md) — Kept intact with category browsing   */}
      {/* ================================================================= */}
      <div className="hidden md:block space-y-7">
        {/* Category Icon Rail */}
        <section aria-label="Knowledge Bitz Categories Strip" className="space-y-3">
          <div
            ref={railRef}
            className="grid grid-cols-5 lg:grid-cols-10 gap-3 overflow-x-auto scrollbar-none"
          >
            {KNOWLEDGE_BITZ_CATEGORIES.map((cat) => {
              const isActive = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`group rounded-2xl border p-3 flex flex-col items-center justify-between text-center gap-2 transition-all duration-200 active:scale-95 cursor-pointer min-h-[118px] ${
                    isActive
                      ? 'bg-gradient-to-b from-[#0d3a6e] to-[#082447] border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.28)]'
                      : 'bg-gradient-to-b from-[#082447] to-[#051830] border-sky-400/20 hover:border-cyan-400/60 hover:-translate-y-0.5 shadow-md'
                  }`}
                >
                  <div className="w-full h-14 flex items-center justify-center">
                    <img
                      src={getCategoryIconPath(cat.id)}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      className="max-h-14 max-w-full w-auto h-auto object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)] group-hover:scale-110 transition-transform duration-200 select-none"
                    />
                  </div>
                  <span className="text-[11px] font-extrabold text-white leading-tight line-clamp-2 group-hover:text-cyan-200 transition-colors">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search & Filter Controls */}
        <div ref={browseSectionRef} className="space-y-4 scroll-mt-20">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-200/80" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search facts by title or topic..."
                aria-label="Search facts by title or topic"
                className="w-full min-h-[44px] pl-11 pr-9 py-2.5 rounded-full bg-[#0a2749] border border-sky-400/25 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 text-sm font-medium text-white placeholder:text-slate-300/75 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('');
                  setActiveView('all');
                  setIsCategoryMenuOpen(false);
                  updateUrl('', 'all', searchQuery);
                }}
                className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-full px-4 text-sm font-black whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  activeView === 'all' && !selectedCategoryId
                    ? 'bg-[#18dcf6] text-[#04182e] shadow-[0_4px_16px_rgba(24,220,246,0.35)]'
                    : 'bg-[#082447] hover:bg-[#0d3260] border border-sky-400/25 text-white'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0 stroke-[2.25]" />
                <span>All {isAllSelected ? 100 : personalizedPool.length}</span>
              </button>

              <div className="relative" ref={categoryMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsCategoryMenuOpen((prev) => !prev)}
                  aria-expanded={isCategoryMenuOpen}
                  aria-haspopup="menu"
                  className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-full px-4 text-sm font-extrabold border whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                    selectedCategoryId || activeView === 'categories'
                      ? 'bg-[#0a2d57] border-cyan-400/45 text-white'
                      : 'bg-[#082447] hover:bg-[#0d3260] border-sky-400/25 text-slate-100'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4 shrink-0 text-sky-300" />
                  <span>{selectedCategory ? selectedCategory.name : 'By Category'}</span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                </button>

                {isCategoryMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-sky-400/25 bg-[#061c38] shadow-2xl shadow-black/60 py-1.5 z-30 max-h-80 overflow-y-auto"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleClearFilters}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-xs font-extrabold text-cyan-200 hover:bg-sky-500/15 cursor-pointer"
                    >
                      <LayoutGrid className="w-4 h-4 shrink-0" />
                      <span>All 10 Categories</span>
                    </button>
                    {KNOWLEDGE_BITZ_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectCategory(cat.id)}
                        className={`w-full flex items-center gap-2.5 px-4 py-2 text-left text-xs font-bold hover:bg-sky-500/15 cursor-pointer ${
                          selectedCategoryId === cat.id ? 'text-cyan-300 bg-sky-500/10' : 'text-slate-100'
                        }`}
                      >
                        <img
                          src={getCategoryIconPath(cat.id)}
                          alt=""
                          className="w-5 h-5 object-contain shrink-0"
                        />
                        <span className="truncate flex-1">{cat.name}</span>
                        <span className="text-[10px] text-slate-400">{cat.fact_count}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsCustomizeOpen(true)}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full px-4 text-sm font-extrabold border border-sky-400/25 bg-[#082447] hover:bg-[#0d3260] text-white whitespace-nowrap transition-all active:scale-95 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0 text-cyan-300" />
                <span>Customize</span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchView('saved')}
                className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-full px-4 text-sm font-extrabold border whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  activeView === 'saved'
                    ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                    : 'bg-[#082447] hover:bg-[#0d3260] border-sky-400/25 text-white'
                }`}
              >
                <Bookmark className="w-4 h-4 shrink-0 text-amber-300" />
                <span>Saved{savedCount > 0 ? ` (${savedCount})` : ''}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const pick = getTodaysFact(KNOWLEDGE_BITZ_FACTS);
                  if (pick) handleOpenFact(pick);
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full px-4 bg-[#3d5699] hover:bg-[#4c69b5] border border-indigo-300/35 text-white text-sm font-extrabold whitespace-nowrap shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Today&apos;s Fact</span>
              </button>

              <div className="inline-flex items-center gap-1.5 ml-0.5">
                <button
                  type="button"
                  onClick={() => handleScrollRail('prev')}
                  aria-label="Scroll categories left"
                  className="w-10 h-10 rounded-full bg-[#082447] hover:bg-[#0d3260] border border-sky-400/25 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleScrollRail('next')}
                  aria-label="Scroll categories right"
                  className="w-10 h-10 rounded-full bg-[#082447] hover:bg-[#0d3260] border border-sky-400/25 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {!showDesktopCategoryGrid && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-300 min-w-0">
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Categories</span>
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="text-white font-extrabold truncate inline-flex items-center gap-1.5">
                  {activeView === 'saved' ? (
                    'Saved Knowledge Bitz'
                  ) : selectedCategory ? (
                    <>
                      <img
                        src={getCategoryIconPath(selectedCategory.id)}
                        alt=""
                        className="w-5 h-5 object-contain shrink-0"
                      />
                      <span>{selectedCategory.name}</span>
                    </>
                  ) : normalizedQuery ? (
                    `Search: "${searchQuery.trim()}"`
                  ) : isAllSelected ? (
                    'All 100 Facts'
                  ) : (
                    'Personalised Feed'
                  )}
                </span>
              </div>

              <span className="text-xs font-bold text-cyan-200 bg-[#082447] border border-sky-400/25 rounded-full px-3 py-1">
                {desktopFilteredFacts.length} {desktopFilteredFacts.length === 1 ? 'fact' : 'facts'}
              </span>
            </div>
          )}
        </div>

        {/* Desktop Category Browsing Grid or Fact Cards */}
        {showDesktopCategoryGrid ? (
          <section aria-label="Knowledge Bitz Categories" className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white tracking-tight">
                  Explore by Category
                </h2>
                <p className="text-sm text-slate-300/85 font-medium mt-0.5">
                  Tap any category to explore 10 mind-blowing facts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('');
                  setActiveView('all');
                  updateUrl('', 'all', searchQuery);
                }}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <span>Browse all 100</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 lg:grid-cols-4 gap-4">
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
                  className="group h-full flex flex-col rounded-2xl border border-sky-400/20 bg-gradient-to-b from-[#082447] to-[#051830] hover:border-cyan-400/60 hover:-translate-y-0.5 shadow-md hover:shadow-xl hover:shadow-blue-950/60 overflow-hidden transition-all duration-200 cursor-pointer text-left"
                >
                  <div className="relative w-full aspect-[16/10] bg-gradient-to-br from-[#0b2f59] via-[#072140] to-[#04152a] flex items-center justify-center p-4 overflow-hidden shrink-0">
                    <img
                      src={getCategoryIconPath(cat.id)}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      className="max-h-full max-w-full w-auto h-auto object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)] group-hover:scale-110 transition-transform duration-300 select-none"
                    />
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-[#04152a]/85 backdrop-blur-md border border-white/15 px-2.5 py-0.5 text-[11px] font-black text-cyan-200">
                      {cat.fact_count} Facts
                    </span>
                  </div>

                  <div className="flex flex-col flex-1 p-4 gap-2">
                    <h3 className="text-sm font-black text-white leading-snug group-hover:text-cyan-200 transition-colors">
                      {cat.name}
                    </h3>

                    <p className="text-xs text-slate-300/85 leading-relaxed line-clamp-2 flex-1">
                      {cat.shortDescription}
                    </p>

                    <div className="pt-1.5 mt-auto">
                      <span className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#18dcf6] group-hover:bg-[#3ce5fc] text-[#04182e] text-xs font-black py-2 px-3 shadow-sm transition-colors">
                        <span>Explore</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 stroke-[2.5] transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section aria-label="Knowledge Bitz Facts" className="space-y-4">
            {selectedCategory && !normalizedQuery && activeView !== 'saved' && (
              <div className="rounded-2xl border border-sky-400/25 bg-gradient-to-r from-[#082447] to-[#051830] p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={getCategoryIconPath(selectedCategory.id)}
                    alt={selectedCategory.name}
                    className="w-14 h-14 object-contain shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)]"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <h2 className="text-xl font-black text-white truncate">
                      {selectedCategory.name}
                    </h2>
                    <p className="text-sm text-slate-300 font-medium line-clamp-2">
                      {selectedCategory.shortDescription}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-cyan-400/15 border border-cyan-300/35 px-3 py-1 text-xs font-extrabold text-cyan-200">
                  {selectedCategory.fact_count} Facts
                </span>
              </div>
            )}

            {activeView === 'all' && !selectedCategoryId && selectedCount === 0 ? (
              <div className="rounded-3xl border border-cyan-400/25 bg-[#082447]/60 p-10 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-400/15 border border-cyan-300/25 flex items-center justify-center text-cyan-300">
                  <SlidersHorizontal className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-black text-white">No categories selected</h3>
                  <p className="text-sm text-slate-300 max-w-md mx-auto">
                    Please select at least one category in Customize Your Feed to view facts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCustomizeOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#18dcf6] hover:bg-[#3ce5fc] text-[#04182e] text-sm font-black px-5 py-2.5 transition-all cursor-pointer"
                >
                  <span>Customize Your Feed</span>
                </button>
              </div>
            ) : desktopFilteredFacts.length === 0 ? (
              <div className="rounded-3xl border border-sky-400/20 bg-[#082447]/60 p-12 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-400/15 border border-cyan-300/25 flex items-center justify-center text-cyan-300">
                  {activeView === 'saved' ? (
                    <Bookmark className="w-7 h-7" />
                  ) : (
                    <Compass className="w-7 h-7" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-black text-white">
                    {activeView === 'saved' ? 'No saved facts yet' : 'No matching facts found'}
                  </h3>
                  <p className="text-sm text-slate-300 max-w-md mx-auto">
                    {activeView === 'saved'
                      ? 'Tap Save on any fact while exploring to keep it here for quick reading later.'
                      : 'Try a different keyword or browse all 10 categories.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-2 rounded-full bg-[#18dcf6] hover:bg-[#3ce5fc] text-[#04182e] text-sm font-black px-5 py-2.5 transition-all cursor-pointer"
                >
                  <span>Browse Categories</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {desktopFilteredFacts.map((fact) => renderFactCard(fact))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Customize Your Feed Bottom Sheet (Mobile) / Modal (Desktop) */}
      <CustomizeKnowledgeBitzSheet
        isOpen={isCustomizeOpen}
        selectedCategories={selectedCategories}
        onClose={() => setIsCustomizeOpen(false)}
        onApply={(nextCategories) => {
          applyPreferences(nextCategories);
          setMobileShowSaved(false);
          if (selectedCategoryId && !nextCategories.includes(selectedCategoryId as KnowledgeBitzCategoryId)) {
            setSelectedCategoryId('');
          }
          if (activeView === 'saved') {
            setActiveView('all');
          }
        }}
      />
    </div>
  );
};
