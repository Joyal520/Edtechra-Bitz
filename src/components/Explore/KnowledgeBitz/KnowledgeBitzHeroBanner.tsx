import React from 'react';
import {
  ArrowRight,
  Bookmark,
  Compass,
  Layers,
  LayoutGrid,
  Lightbulb,
  SlidersHorizontal
} from 'lucide-react';
import {
  KNOWLEDGE_BITZ_TOTAL_CATEGORIES,
  KNOWLEDGE_BITZ_TOTAL_FACTS
} from '@/data/knowledgeBitzCollection';

interface KnowledgeBitzHeroBannerProps {
  savedCount: number;
  visibleFactCount?: number;
  onExploreClick: () => void;
  onSavedClick: () => void;
  onCustomizeClick?: () => void;
}

export const KnowledgeBitzHeroBanner: React.FC<KnowledgeBitzHeroBannerProps> = ({
  savedCount,
  visibleFactCount = KNOWLEDGE_BITZ_TOTAL_FACTS,
  onExploreClick,
  onSavedClick,
  onCustomizeClick
}) => {
  return (
    <section aria-label="Knowledge Bitz">
      {/* ================================================================= */}
      {/* MOBILE COMPACT HERO (< md)                                        */}
      {/* Minimal, clean, single focus: title, short tagline, small art,    */}
      {/* compact fact count badge, Customize & Saved actions.              */}
      {/* ================================================================= */}
      <div className="md:hidden relative overflow-hidden rounded-2xl border border-sky-400/25 bg-gradient-to-br from-[#04172e] via-[#07264d] to-[#0a3161] p-4 shadow-lg">
        {/* Small decorative illustration on right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[44%] flex items-center justify-end overflow-hidden"
        >
          <img
            src="/assets/knowledge-bitz/hero/hero-illustration.png"
            alt=""
            className="h-full w-full object-cover object-right opacity-55 select-none"
            loading="eager"
            decoding="async"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#04172e] via-[#04172e]/90 to-transparent"
        />

        <div className="relative z-10 space-y-2.5 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <h1 className="flex items-center gap-1.5 text-2xl font-black tracking-tight leading-tight text-white">
                <span>Knowledge</span>
                <span className="text-[#22d3ee]">Bitz</span>
              </h1>
              <p className="text-xs font-medium text-slate-200/90">
                Discover something amazing.
              </p>
            </div>

            {/* Compact Dynamic Fact Count Badge */}
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#04152a]/90 border border-cyan-400/40 px-2.5 py-1 text-[10px] font-black text-cyan-200 shadow-sm whitespace-nowrap">
              <Layers className="w-3 h-3 shrink-0" />
              <span>{visibleFactCount} Facts</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {onCustomizeClick && (
              <button
                type="button"
                onClick={onCustomizeClick}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#18dcf6] hover:bg-[#3ce5fc] text-[#04182e] font-black text-xs px-3.5 py-2 shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                <span>Customize</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSavedClick}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#061c38]/85 hover:bg-[#0c2d56] border border-white/25 text-white font-bold text-xs px-3.5 py-2 backdrop-blur-sm transition-all active:scale-95 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              <span>Saved{savedCount > 0 ? ` (${savedCount})` : ''}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* DESKTOP HERO (>= md) — Kept rich and intact                       */}
      {/* ================================================================= */}
      <div className="hidden md:grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-9 relative overflow-hidden rounded-3xl border border-sky-400/25 bg-gradient-to-br from-[#031428] via-[#062348] to-[#0a3161] shadow-[0_18px_45px_rgba(2,8,23,0.55)] min-h-[230px] flex items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-[56%] flex items-end justify-end overflow-hidden"
          >
            <img
              src="/assets/knowledge-bitz/hero/hero-illustration.png"
              alt=""
              className="h-full w-full object-cover object-right select-none opacity-95"
              loading="eager"
              decoding="async"
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#031428] via-[#041a35]/80 to-transparent"
          />

          <div className="relative z-10 w-full p-7 md:p-8 flex flex-col justify-center space-y-3.5 max-w-[520px]">
            <div className="space-y-0.5">
              <div className="text-xl font-extrabold text-white/95 tracking-tight">
                EdTechra
              </div>
              <h1 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-4xl md:text-[42px] font-black tracking-tight leading-[1.05]">
                <span className="text-white">Knowledge</span>
                <span className="text-[#22d3ee]">Bitz</span>
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.45)]"
                >
                  <Lightbulb className="w-6 h-6 fill-amber-300/70" />
                </span>
              </h1>
            </div>

            <p className="text-[15px] font-medium text-slate-200/95 leading-relaxed max-w-sm">
              Discover {KNOWLEDGE_BITZ_TOTAL_FACTS} amazing facts. Explore the world. Learn something new every day.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center gap-2 rounded-full bg-[#18dcf6] hover:bg-[#3ce5fc] text-[#04182e] font-black text-sm px-5 py-2.5 shadow-[0_6px_22px_rgba(24,220,246,0.38)] transition-all active:scale-95 cursor-pointer"
              >
                <Compass className="w-4 h-4 shrink-0 stroke-[2.5]" />
                <span>Explore Knowledge Bitz</span>
                <ArrowRight className="w-4 h-4 shrink-0 stroke-[2.5]" />
              </button>

              <button
                type="button"
                onClick={onSavedClick}
                className="inline-flex items-center gap-2 rounded-full bg-[#061c38]/80 hover:bg-[#0c2d56] border border-white/35 text-white font-bold text-sm px-5 py-2.5 backdrop-blur-sm transition-all active:scale-95 cursor-pointer"
              >
                <Bookmark className="w-4 h-4 shrink-0 text-amber-300" />
                <span>Saved Facts</span>
                {savedCount > 0 && (
                  <span className="inline-flex items-center justify-center rounded-full bg-amber-400/20 text-amber-200 px-1.5 py-0.5 text-[10px] font-black leading-none">
                    {savedCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right-Side Stat Badges */}
        <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-3">
          <button
            type="button"
            onClick={onExploreClick}
            className="group rounded-2xl border border-sky-400/25 bg-gradient-to-br from-[#061b36] to-[#082447] hover:border-cyan-400/60 px-5 py-4 flex items-center gap-3.5 text-left shadow-lg transition-all active:scale-[0.99] cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-cyan-400/15 border border-cyan-300/30 flex items-center justify-center text-[#22d3ee] shrink-0 group-hover:scale-105 transition-transform">
              <Layers className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div className="text-2xl font-black text-white leading-none">
                {KNOWLEDGE_BITZ_TOTAL_FACTS}
              </div>
              <div className="text-xs font-semibold text-slate-200/90 mt-1 truncate">
                Mind-Blowing Facts
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onExploreClick}
            className="group rounded-2xl border border-sky-400/25 bg-gradient-to-br from-[#061b36] to-[#082447] hover:border-cyan-400/60 px-5 py-4 flex items-center gap-3.5 text-left shadow-lg transition-all active:scale-[0.99] cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-sky-400/15 border border-sky-300/30 flex items-center justify-center text-[#38bdf8] shrink-0 group-hover:scale-105 transition-transform">
              <LayoutGrid className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div className="text-2xl font-black text-white leading-none">
                {KNOWLEDGE_BITZ_TOTAL_CATEGORIES}
              </div>
              <div className="text-xs font-semibold text-slate-200/90 mt-1 truncate">
                Exciting Categories
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};
