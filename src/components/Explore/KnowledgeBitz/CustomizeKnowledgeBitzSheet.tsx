import React, { useState, useEffect } from 'react';
import { X, Check, SlidersHorizontal } from 'lucide-react';
import {
  KNOWLEDGE_BITZ_CATEGORIES,
  KnowledgeBitzCategoryId
} from '@/data/knowledgeBitzCollection';

interface CustomizeKnowledgeBitzSheetProps {
  isOpen: boolean;
  selectedCategories: KnowledgeBitzCategoryId[];
  onClose: () => void;
  onApply: (nextCategories: KnowledgeBitzCategoryId[]) => void;
}

const ALL_IDS: KnowledgeBitzCategoryId[] = KNOWLEDGE_BITZ_CATEGORIES.map((c) => c.id);

export const CustomizeKnowledgeBitzSheet: React.FC<CustomizeKnowledgeBitzSheetProps> = ({
  isOpen,
  selectedCategories,
  onClose,
  onApply
}) => {
  const [draft, setDraft] = useState<KnowledgeBitzCategoryId[]>(selectedCategories);

  useEffect(() => {
    if (isOpen) {
      setDraft(selectedCategories);
    }
  }, [isOpen, selectedCategories]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const draftSet = new Set(draft);

  const toggleCategory = (id: KnowledgeBitzCategoryId) => {
    setDraft((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => setDraft([...ALL_IDS]);
  const handleClearAll = () => setDraft([]);

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const draftFactCount = draft.length * 10;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="personalise-kb-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88dvh] sm:max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white border-t sm:border border-slate-200 shadow-2xl text-[#0F233A] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-3 pb-3.5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EBF4FF] border border-[#D4E6FF] flex items-center justify-center text-[#0B6EF6] shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="personalise-kb-title" className="text-base sm:text-lg font-black text-[#0F233A] leading-tight truncate">
                Personalise Your Feed
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                {draft.length} of {KNOWLEDGE_BITZ_CATEGORIES.length} selected • {draftFactCount} facts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Select All / Clear All bar */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-2.5 bg-[#F4F8FD] border-b border-slate-100 shrink-0">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            Categories
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-xs font-extrabold text-[#0B6EF6] hover:bg-[#EBF4FF] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-bold text-slate-600 hover:bg-slate-200/70 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              Clear All
            </button>
          </div>
        </div>

        {/* Category Toggle List */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 space-y-2 overscroll-contain">
          {KNOWLEDGE_BITZ_CATEGORIES.map((cat) => {
            const isSelected = draftSet.has(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                onClick={() => toggleCategory(cat.id)}
                className={`w-full min-h-[56px] flex items-center justify-between gap-3 rounded-2xl px-3 py-2 border text-left transition-all active:scale-[0.99] cursor-pointer ${
                  isSelected
                    ? 'bg-[#F0F7FF] border-[#0B6EF6]/50 shadow-xs'
                    : 'bg-white border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={`/assets/knowledge-bitz/light/categories/${cat.id}.png`}
                    alt=""
                    className="w-10 h-10 rounded-xl object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-extrabold leading-tight truncate ${
                        isSelected ? 'text-[#0F233A]' : 'text-slate-700'
                      }`}
                    >
                      {cat.name}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                      {cat.fact_count} facts
                    </div>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${
                    isSelected
                      ? 'bg-[#0B6EF6] border-[#0B6EF6] text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-4 sm:px-6 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] bg-white border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={handleApply}
            className="w-full min-h-[48px] rounded-full bg-[#0B6EF6] hover:bg-[#095ED4] text-white font-black text-sm shadow-[0_6px_18px_rgba(11,110,246,0.28)] transition-all active:scale-[0.98] cursor-pointer"
          >
            Apply Preferences ({draftFactCount} {draftFactCount === 1 ? 'fact' : 'facts'})
          </button>
        </div>
      </div>
    </div>
  );
};
