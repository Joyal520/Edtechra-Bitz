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

  // Sync draft whenever sheet opens
  useEffect(() => {
    if (isOpen) {
      setDraft(selectedCategories);
    }
  }, [isOpen, selectedCategories]);

  // Lock body scroll & support Escape key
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-kb-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88dvh] sm:max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#071a33] border-t sm:border border-sky-400/30 shadow-2xl shadow-black/70 text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-slate-500/60" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-3 pb-3.5 border-b border-sky-400/15 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-400/15 border border-cyan-300/30 flex items-center justify-center text-cyan-300 shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="customize-kb-title" className="text-base sm:text-lg font-black text-white leading-tight truncate">
                Customize Your Feed
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-slate-300 truncate">
                {draft.length} of {KNOWLEDGE_BITZ_CATEGORIES.length} selected • {draftFactCount} facts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-[#0b2547] hover:bg-[#113462] border border-sky-400/20 flex items-center justify-center text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Select All / Clear All bar */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-2.5 bg-[#051428] border-b border-sky-400/10 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Categories
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-xs font-extrabold text-cyan-300 hover:text-cyan-200 px-2.5 py-1 rounded-lg hover:bg-cyan-400/10 transition-colors cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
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
                className={`w-full min-h-[54px] flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 border text-left transition-all active:scale-[0.99] cursor-pointer ${
                  isSelected
                    ? 'bg-[#0b2f59] border-cyan-400/60 shadow-[0_0_16px_rgba(34,211,238,0.14)]'
                    : 'bg-[#05162c] border-sky-400/15 hover:border-sky-400/35'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#041224] border border-white/10 flex items-center justify-center shrink-0 p-1">
                    <img
                      src={`/assets/knowledge-bitz/categories/icons/${cat.id}.png`}
                      alt=""
                      className="max-w-full max-h-full w-auto h-auto object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-extrabold leading-tight truncate ${
                        isSelected ? 'text-white' : 'text-slate-200'
                      }`}
                    >
                      {cat.name}
                    </div>
                    <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                      {cat.fact_count} facts
                    </div>
                  </div>
                </div>

                {/* Clear Checkbox Indicator */}
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${
                    isSelected
                      ? 'bg-[#18dcf6] border-[#18dcf6] text-[#04182e]'
                      : 'bg-transparent border-slate-500/70 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-4 sm:px-6 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] bg-[#051428] border-t border-sky-400/15 shrink-0">
          <button
            type="button"
            onClick={handleApply}
            className="w-full min-h-[48px] rounded-full bg-[#18dcf6] hover:bg-[#3ce5fc] text-[#04182e] font-black text-sm shadow-[0_6px_22px_rgba(24,220,246,0.32)] transition-all active:scale-[0.98] cursor-pointer"
          >
            Apply Preferences ({draftFactCount} {draftFactCount === 1 ? 'fact' : 'facts'})
          </button>
        </div>
      </div>
    </div>
  );
};
