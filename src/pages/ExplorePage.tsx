// ============================================================================
// EDTECHRA-BITZ: Explore Discovery Page
// Mobile: Light editorial theme matching reference.
// Desktop: Dark navy Knowledge Bitz experience intact.
// ============================================================================

import React from 'react';
import { KnowledgeBitzSection } from '@/components/Explore/KnowledgeBitz';

export const ExplorePage: React.FC = () => {
  return (
    <div className="w-full min-h-screen bg-[#F4F8FD] text-[#0F233A] md:bg-[#020817] md:text-[#F8FAFC] overflow-x-hidden">
      <div className="w-full max-w-6xl mx-auto py-3 sm:py-6 px-3.5 sm:px-6">
        <main className="w-full">
          <KnowledgeBitzSection />
        </main>
      </div>
    </div>
  );
};
