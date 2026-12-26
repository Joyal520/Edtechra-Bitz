import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { knowledgeBitzService } from '@/services/knowledgeBitzService';
import {
  KNOWLEDGE_BITZ_CATEGORIES,
  KnowledgeBitzCategoryId
} from '@/data/knowledgeBitzCollection';

const STORAGE_PREFIX = 'edtechra_kb_selected_categories_v1_';
const ALL_CATEGORY_IDS: KnowledgeBitzCategoryId[] = KNOWLEDGE_BITZ_CATEGORIES.map((c) => c.id);
const VALID_SET = new Set<string>(ALL_CATEGORY_IDS);

function getStorageKey(userId?: string | null): string {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

function readStoredCategories(userId?: string | null): KnowledgeBitzCategoryId[] {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return [...ALL_CATEGORY_IDS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...ALL_CATEGORY_IDS];
    // Preserve empty array (explicit Clear All) if valid JSON array
    return parsed.filter((id): id is KnowledgeBitzCategoryId => typeof id === 'string' && VALID_SET.has(id));
  } catch {
    return [...ALL_CATEGORY_IDS];
  }
}

function writeStoredCategories(userId: string | null | undefined, ids: KnowledgeBitzCategoryId[]): void {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useKnowledgeBitzPreferences() {
  const { user, session } = useAuth();
  const userId = user?.id || null;
  const token = session?.access_token || null;

  const [selectedCategories, setSelectedCategories] = useState<KnowledgeBitzCategoryId[]>(() =>
    readStoredCategories(userId)
  );

  // Sync when account switches
  useEffect(() => {
    setSelectedCategories(readStoredCategories(userId));
  }, [userId]);

  // Listen for cross-component / cross-tab updates
  useEffect(() => {
    const handleSync = () => {
      setSelectedCategories(readStoredCategories(userId));
    };
    window.addEventListener('edtechra:kb-prefs-changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('edtechra:kb-prefs-changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [userId]);

  const selectedSet = useMemo(() => new Set<KnowledgeBitzCategoryId>(selectedCategories), [selectedCategories]);

  const isAllSelected = selectedCategories.length === ALL_CATEGORY_IDS.length;

  const applyPreferences = useCallback(
    async (nextCategories: KnowledgeBitzCategoryId[]) => {
      const cleaned = Array.from(new Set(nextCategories.filter((id) => VALID_SET.has(id))));
      setSelectedCategories(cleaned);
      writeStoredCategories(userId, cleaned);
      window.dispatchEvent(new Event('edtechra:kb-prefs-changed'));

      // Best-effort sync with existing user preferences endpoint when authenticated
      if (userId && token) {
        knowledgeBitzService.saveUserPreferences(cleaned, token).catch(() => {
          // Local persistence already succeeded
        });
      }
    },
    [userId, token]
  );

  return {
    selectedCategories,
    selectedSet,
    selectedCount: selectedCategories.length,
    totalCategories: ALL_CATEGORY_IDS.length,
    isAllSelected,
    allCategoryIds: ALL_CATEGORY_IDS,
    applyPreferences
  };
}
