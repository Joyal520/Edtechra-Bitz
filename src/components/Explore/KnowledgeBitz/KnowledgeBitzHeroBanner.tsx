import React from 'react';
import { ArrowDown, Sparkles, Compass, Bookmark } from 'lucide-react';
import {
  KNOWLEDGE_BITZ_TOTAL_CATEGORIES,
  KNOWLEDGE_BITZ_TOTAL_FACTS
} from '@/data/knowledgeBitzCollection';

interface KnowledgeBitzHeroBannerProps {
  savedCount: number;
  onExploreClick: () => void;
  onSavedClick: () => void;
}

export const KnowledgeBitzHeroBanner: React.FC<KnowledgeBitzHeroBannerProps> = ({
  savedCount,
  onExploreClick,
  onSavedClick
}) => {
  return (
    <section
      aria-label="EdTechra Knowledge Bitz"
      className="relative overflow-hidden rounded-3xl border border-sky-400/25 bg-gradient-to-br from-[#06162e] via-[#081f3f] to-[#0c2d5c] shadow-[0_20px_50px_rgba(2,8,23,0.55)]"
    >
      {/* Subtle Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center p-6 sm:p-8 lg:p-10">
        {/* Left Copy & CTA */}
        <div className="lg:col-span-7 space-y-4 text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-400/15 border border-sky-300/30 px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold tracking-wider text-sky-200 uppercase">
            <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>
              {KNOWLEDGE_BITZ_TOTAL_FACTS} Facts • {KNOWLEDGE_BITZ_TOTAL_CATEGORIES} Categories
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-white leading-[1.1]">
            EDTECHRA{' '}
            <span className="bg-gradient-to-r from-sky-300 via-blue-300 to-cyan-200 bg-clip-text text-transparent">
              KNOWLEDGE BITZ
            </span>
          </h2>

          <p className="text-sm sm:text-base lg:text-lg font-medium text-slate-200/90 max-w-xl leading-relaxed">
            Discover 100 amazing facts. Explore the world. Learn something new every day.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#1677FF] hover:bg-[#2D8CFF] text-white font-black text-xs sm:text-sm px-5 sm:px-6 py-3 sm:py-3.5 shadow-lg shadow-blue-600/35 transition-all active:scale-95 cursor-pointer"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>Explore Knowledge Bitz</span>
              <ArrowDown className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onSavedClick}
              className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs sm:text-sm px-4 sm:px-5 py-3 sm:py-3.5 transition-all active:scale-95 cursor-pointer"
            >
              <Bookmark className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Saved Facts</span>
              {savedCount > 0 && (
                <span className="ml-0.5 inline-flex items-center justify-center rounded-full bg-amber-400/20 text-amber-200 px-2 py-0.5 text-[11px] font-black">
                  {savedCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Right Compact Visual Tile Collage */}
        <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-3 select-none" aria-hidden="true">
          {[
            { emoji: '🔬', label: 'Science Wonders', tone: 'from-sky-500/25 to-blue-900/60' },
            { emoji: '🚀', label: 'Space & Universe', tone: 'from-indigo-500/25 to-blue-950/70' },
            { emoji: '🌍', label: 'Nature & Earth', tone: 'from-emerald-500/20 to-slate-900/70' },
            { emoji: '🧠', label: 'Human Mind', tone: 'from-cyan-500/20 to-blue-950/70' }
          ].map((tile) => (
            <div
              key={tile.label}
              className={`rounded-2xl border border-white/10 bg-gradient-to-br ${tile.tone} backdrop-blur-md p-4 flex flex-col justify-between min-h-[104px] shadow-md`}
            >
              <span className="text-2xl">{tile.emoji}</span>
              <span className="text-xs font-extrabold text-white/95 tracking-tight">
                {tile.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
