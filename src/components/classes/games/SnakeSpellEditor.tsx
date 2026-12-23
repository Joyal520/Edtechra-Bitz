import React, { useMemo } from 'react';
import { BookOpen, Layers, Plus, Sparkles, Trash2 } from 'lucide-react';
import { getDemoConfigForGame } from '@/services/gameLibraryService';
import type { SnakeSpellConfig, SnakeSpellDifficulty } from '@/types/gameLibrary';
import { BulkContentUploader, type ParsedBulkRow } from './BulkContentUploader';

export const SNAKE_SPELL_CATEGORIES = [
  'Animals', 'Birds', 'Fruits', 'Vegetables', 'Food and Drinks',
  'Colours', 'Shapes', 'Numbers', 'Family', 'Body Parts',
  'School', 'Classroom Objects', 'Household Items', 'Nature', 'Weather',
  'Transport', 'Professions', 'Sports', 'Clothing', 'Technology',
  'Places', 'Emotions', 'Actions and Verbs', 'Adjectives', 'Science',
  'Space', 'Geography', 'Musical Instruments', 'Insects', 'Everyday Vocabulary'
] as const;

const CEFR_LEVELS: SnakeSpellDifficulty[] = ['A1', 'A2', 'B1', 'B2'];

interface SnakeSpellEditorProps {
  config: SnakeSpellConfig;
  onChange: (next: SnakeSpellConfig) => void;
  onBulkImport: (rows: ParsedBulkRow[], mode: 'append' | 'replace') => void;
}

export const SnakeSpellEditor: React.FC<SnakeSpellEditorProps> = ({
  config,
  onChange,
  onBulkImport
}) => {
  const words = config.words || [];
  const vocabularyMode = config.vocabularyMode || 'default';
  const selectedCategories = config.selectedCategories || [];
  const selectedDifficulties = config.selectedDifficulties || [];
  const wordsPerRound = config.wordsPerRound ?? 10;
  const missingLetters = config.missingLetters ?? 0;
  const lives = config.lives ?? 3;
  const speed = config.speed ?? 1;

  const validCustomCount = useMemo(
    () =>
      words.filter((w) => {
        const len = [...String(w.word || '')].filter((ch) => /\p{L}/u.test(ch)).length;
        return len >= 3 && len <= 12;
      }).length,
    [words]
  );

  const toggleCategory = (cat: string) => {
    const next = selectedCategories.includes(cat)
      ? selectedCategories.filter((c) => c !== cat)
      : [...selectedCategories, cat];
    onChange({ ...config, selectedCategories: next });
  };

  const toggleDifficulty = (d: SnakeSpellDifficulty) => {
    const next = selectedDifficulties.includes(d)
      ? selectedDifficulties.filter((x) => x !== d)
      : [...selectedDifficulties, d];
    onChange({ ...config, selectedDifficulties: next });
  };

  return (
    <div className="space-y-4">
      {/* Vocabulary Source Selector */}
      <div className="p-3.5 rounded-2xl border border-indigo-200 bg-indigo-50/50 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-black uppercase tracking-wider text-indigo-950">
              Vocabulary Source
            </span>
          </div>
          <span className="text-[11px] font-bold text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200">
            1,000 Built-in Words • 30 Categories • A1–B2
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            {
              id: 'default' as const,
              title: 'Default Vocabulary',
              sub: 'Use the 1,000-word built-in library'
            },
            {
              id: 'custom' as const,
              title: 'My Custom Vocabulary',
              sub: `${validCustomCount} custom word${validCustomCount === 1 ? '' : 's'} added`
            },
            {
              id: 'combined' as const,
              title: 'Combined Vocabulary',
              sub: `1,000 default + ${validCustomCount} custom`
            }
          ].map((opt) => {
            const active = vocabularyMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...config, vocabularyMode: opt.id })}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-white border-indigo-200 text-slate-800 hover:bg-indigo-50'
                }`}
              >
                <div className="text-xs font-extrabold">{opt.title}</div>
                <div className={`text-[10px] mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                  {opt.sub}
                </div>
              </button>
            );
          })}
        </div>

        {vocabularyMode !== 'custom' && (
          <div className="space-y-2.5 pt-1 border-t border-indigo-200/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-indigo-900 mr-1">CEFR Difficulty:</span>
                {CEFR_LEVELS.map((lvl) => {
                  const active = selectedDifficulties.includes(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => toggleDifficulty(lvl)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
                {selectedDifficulties.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...config, selectedDifficulties: [] })}
                    className="text-[11px] font-bold text-indigo-700 hover:underline ml-1 cursor-pointer"
                  >
                    All
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <label className="text-[11px] font-bold text-indigo-900">Words / Round:</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={wordsPerRound}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      wordsPerRound: Math.max(5, Math.min(50, Number(e.target.value) || 10))
                    })
                  }
                  className="w-16 px-2 py-1 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-slate-800"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-indigo-900 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" />
                  Categories ({selectedCategories.length === 0 ? 'All 30' : `${selectedCategories.length} selected`})
                </span>
                {selectedCategories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...config, selectedCategories: [] })}
                    className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Clear filter
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                {SNAKE_SPELL_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Gameplay Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/50">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-900 mb-1">
            Missing Letters
          </label>
          <select
            value={missingLetters}
            onChange={(e) =>
              onChange({ ...config, missingLetters: Number(e.target.value) as 0 | 1 | 2 | 3 })
            }
            className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold text-slate-800"
          >
            <option value={0}>Auto (grows with streak)</option>
            <option value={1}>1 missing letter</option>
            <option value={2}>2 missing letters</option>
            <option value={3}>3 missing letters</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-900 mb-1">
            Snake Lives
          </label>
          <select
            value={lives}
            onChange={(e) => onChange({ ...config, lives: Number(e.target.value) as 3 | 5 | 8 })}
            className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold text-slate-800"
          >
            <option value={3}>3 Lives (Standard)</option>
            <option value={5}>5 Lives (Forgiving)</option>
            <option value={8}>8 Lives (Practice)</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-900 mb-1">
            Snake Speed
          </label>
          <select
            value={speed}
            onChange={(e) =>
              onChange({ ...config, speed: Number(e.target.value) as 0.8 | 1 | 1.25 })
            }
            className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold text-slate-800"
          >
            <option value={0.8}>Slow (0.8×)</option>
            <option value={1}>Normal (1×)</option>
            <option value={1.25}>Fast (1.25×)</option>
          </select>
        </div>
      </div>

      {/* Custom Teacher Words (Kept separate from built-in 1,000-word library) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-slate-900">
            My Custom Spelling Words ({words.length})
          </h4>
          <p className="text-[11px] text-slate-500">
            Optional when using Default Vocabulary. Add words (3–12 letters), emoji/clue, category &amp; CEFR level.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BulkContentUploader
            gameId="snake-spell"
            existingCount={words.filter((w) => w.word.trim().length > 0).length}
            onConfirmImport={onBulkImport}
          />
          <button
            type="button"
            onClick={() =>
              onChange({
                ...config,
                words: [...words, { word: '', hint: '', category: 'Everyday Vocabulary', difficulty: 'A1' }]
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Word
          </button>
        </div>
      </div>

      {words.length === 0 ? (
        <div className="p-5 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 text-center space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800">
              {vocabularyMode === 'default'
                ? 'Using Built-in 1,000-Word Library'
                : 'No custom spelling words added yet'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              {vocabularyMode === 'default'
                ? 'Your game is ready to play immediately with 1,000 words across 30 categories. Add custom words below only if you want your own list.'
                : 'Use Bulk Upload / CSV Import above or click Add Word to build your custom spelling list.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...config,
                  words: [{ word: '', hint: '', category: 'Everyday Vocabulary', difficulty: 'A1' }]
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Word
            </button>
            <button
              type="button"
              onClick={() => onChange(getDemoConfigForGame('snake-spell') as SnakeSpellConfig)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Load Demo Sample
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {words.map((item, idx) => {
            const cleanLen = [...String(item.word || '')].filter((ch) => /\p{L}/u.test(ch)).length;
            const hasWarning = item.word.trim().length > 0 && (cleanLen < 3 || cleanLen > 12);
            return (
              <div key={idx} className="space-y-1">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl border border-slate-200 bg-white">
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={item.word}
                      onChange={(e) => {
                        const next = [...words];
                        next[idx] = { ...next[idx], word: e.target.value.toUpperCase() };
                        onChange({ ...config, words: next });
                      }}
                      placeholder={`Word #${idx + 1} (3–12)`}
                      className={`w-full px-2.5 py-1.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider focus:outline-none focus:ring-2 ${
                        hasWarning
                          ? 'border-rose-300 bg-rose-50/40 text-rose-800 focus:ring-rose-300'
                          : 'border-slate-200 focus:ring-emerald-400'
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={item.hint || ''}
                      onChange={(e) => {
                        const next = [...words];
                        next[idx] = { ...next[idx], hint: e.target.value };
                        onChange({ ...config, words: next });
                      }}
                      placeholder="Emoji or clue (e.g. 🪐)"
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/60 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      value={item.category || 'Everyday Vocabulary'}
                      onChange={(e) => {
                        const next = [...words];
                        next[idx] = { ...next[idx], category: e.target.value };
                        onChange({ ...config, words: next });
                      }}
                      className="w-full px-2 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-semibold"
                    >
                      {SNAKE_SPELL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <select
                      value={item.difficulty || 'A1'}
                      onChange={(e) => {
                        const next = [...words];
                        next[idx] = { ...next[idx], difficulty: e.target.value as SnakeSpellDifficulty };
                        onChange({ ...config, words: next });
                      }}
                      className="w-full px-2 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-bold"
                    >
                      {CEFR_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({ ...config, words: words.filter((_, i) => i !== idx) })
                      }
                      className="text-rose-500 hover:text-rose-700 p-1.5 cursor-pointer"
                      aria-label="Remove word"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {hasWarning && (
                  <p className="text-[11px] font-semibold text-rose-600 px-1">
                    Word must contain 3 to 12 letters (currently {cleanLen}).
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
