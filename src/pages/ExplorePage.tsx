// ============================================================================
// EDTECHRA-BITZ: Explore Discovery Page
// Dedicated EdTechra Knowledge Bitz discovery experience (100 facts, 10 categories).
// ============================================================================

import React from 'react';
import { KnowledgeBitzSection } from '@/components/Explore/KnowledgeBitz';

export const ExplorePage: React.FC = () => {
  return (
    <div className="w-full min-h-screen bg-[#020817] text-[#F8FAFC] overflow-x-hidden">
      <div className="w-full max-w-6xl mx-auto py-2.5 sm:py-6 px-2.5 sm:px-6">
        <main className="w-full">
          <KnowledgeBitzSection />
        </main>
      </div>
    </div>
  );
};
