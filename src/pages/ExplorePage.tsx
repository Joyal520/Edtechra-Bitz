// ============================================================================
// EDTECHRA-BITZ: Explore Discovery Page
// Primary Knowledge Bitz discovery stream with topic personalization,
// double-tap reading experience, and optional community post stream.
// Supports Premium Dark Blue (DEFAULT) and Light Theme.
// ============================================================================

import React, { useState } from 'react';
import { Sparkles, Users } from 'lucide-react';
import { KnowledgeBitzSection } from '@/components/Explore/KnowledgeBitz';
import { PostFeed } from '@/components/PostFeed/PostFeed';
import { useBitzTheme } from '@/context/BitzThemeContext';

const ExplorePageContent: React.FC = () => {
  const [feedMode, setFeedMode] = useState<'knowledge' | 'community'>('knowledge');
  const { isDark } = useBitzTheme();

  return (
    <div
      className={`w-full min-h-screen transition-colors duration-300 overflow-x-hidden ${
        isDark ? 'bg-[#020817] text-[#F8FAFC]' : 'bg-[#020817] text-[#F8FAFC]'
      }`}
    >
      <div className="w-full max-w-6xl mx-auto py-3 sm:py-6 px-3 sm:px-6 space-y-5">
        {/* Feed Mode Switcher (Knowledge Bitz vs Community Stream) */}
        <div className="flex items-center justify-center">
          <div className="inline-flex p-1 rounded-2xl border bg-[#081B35] border-[rgba(96,165,250,0.28)] shadow-inner">
            <button
              type="button"
              onClick={() => setFeedMode('knowledge')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                feedMode === 'knowledge'
                  ? 'bg-[#1677FF] text-white shadow-md shadow-blue-600/35'
                  : 'text-[#CBD5E1] hover:text-white font-extrabold'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Knowledge Bitz</span>
            </button>

            <button
              type="button"
              onClick={() => setFeedMode('community')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                feedMode === 'community'
                  ? 'bg-[#1677FF] text-white shadow-md shadow-blue-600/35'
                  : 'text-[#CBD5E1] hover:text-white font-extrabold'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Community Stream</span>
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <main className="w-full">
          {feedMode === 'knowledge' ? <KnowledgeBitzSection /> : <PostFeed />}
        </main>
      </div>
    </div>
  );
};

export const ExplorePage: React.FC = () => {
  return <ExplorePageContent />;
};
