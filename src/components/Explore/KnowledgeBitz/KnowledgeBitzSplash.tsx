import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

export const KnowledgeBitzSplash: React.FC = () => {
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(48), 180);
    const t2 = window.setTimeout(() => setProgress(76), 520);
    const t3 = window.setTimeout(() => setProgress(92), 1100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#F4F9FF] via-[#FFFFFF] to-[#EDF4FC] flex items-center justify-center p-5 sm:p-8 text-[#0F233A]">
      <div className="w-full max-w-2xl rounded-3xl bg-white border border-[#DCE8F6] shadow-[0_18px_50px_rgba(15,35,58,0.08)] overflow-hidden grid grid-cols-1 sm:grid-cols-[1.15fr_0.85fr] items-center">
        {/* Left: Copy + Progress */}
        <div className="p-6 sm:p-9 space-y-5 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EBF4FF] border border-[#C9E0FF] px-3.5 py-1.5 text-xs font-extrabold text-[#0B6EF6]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>EdTechra Knowledge Bitz</span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0F233A]">
              Loading Knowledge Bitz...
            </h1>
            <p className="text-sm font-medium text-[#526581]">
              Preparing 1,000 fascinating facts to discover.
            </p>
          </div>

          {/* Smooth Light Progress Bar */}
          <div className="space-y-2 pt-1">
            <div className="w-full h-2.5 rounded-full bg-[#E6EFFA] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0B6EF6] to-[#38BDF8] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-[#647996]">
              <span>Preparing facts</span>
              <span className="text-[#0B6EF6]">{progress}%</span>
            </div>
          </div>
        </div>

        {/* Right: Light Knowledge Bitz Illustration */}
        <div className="relative h-44 sm:h-full w-full bg-gradient-to-br from-[#EAF4FF] to-[#F7FBFF] flex items-center justify-center p-4 sm:p-6">
          <img
            src="/assets/knowledge-bitz/light/hero-illustration.png"
            alt="EdTechra Knowledge Bitz"
            className="w-44 sm:w-52 max-h-48 object-contain drop-shadow-[0_10px_24px_rgba(11,110,246,0.14)]"
          />
        </div>
      </div>
    </div>
  );
};
