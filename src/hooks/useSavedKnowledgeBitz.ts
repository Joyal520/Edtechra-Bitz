import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { knowledgeBitzService } from '@/services/knowledgeBitzService';

const STORAGE_PREFIX = 'edtechra_knowledge_bitz_saved_v1_';

function getStorageKey(userId?: string | null): string {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

function readSavedIds(userId?: string | null): string[] {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeSavedIds(userId: string | null | undefined, ids: string[]): void {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useSavedKnowledgeBitz() {
  const { user, session } = useAuth();
  const userId = user?.id || null;
  const token = session?.access_token || null;

  const [savedIds, setSavedIds] = useState<string[]>(() => readSavedIds(userId));

  // Sync when account switches
  useEffect(() => {
    setSavedIds(readSavedIds(userId));
  }, [userId]);

  // Listen across tabs/components in same window
  useEffect(() => {
    const handleCustomSync = () => {
      setSavedIds(readSavedIds(userId));
    };
    window.addEventListener('edtechra:kb-saved-changed', handleCustomSync);
    window.addEventListener('storage', handleCustomSync);
    return () => {
      window.removeEventListener('edtechra:kb-saved-changed', handleCustomSync);
      window.removeEventListener('storage', handleCustomSync);
    };
  }, [userId]);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const isSaved = useCallback((factId: string) => savedSet.has(factId), [savedSet]);

  const toggleSave = useCallback(
    async (factId: string, categoryId?: string) => {
      const current = readSavedIds(userId);
      const exists = current.includes(factId);
      const next = exists ? current.filter((id) => id !== factId) : [factId, ...current];

      setSavedIds(next);
      writeSavedIds(userId, next);
      window.dispatchEvent(new Event('edtechra:kb-saved-changed'));

      // Best-effort sync with existing backend bookmark endpoint when authenticated
      if (userId && token) {
        knowledgeBitzService.toggleSave(factId, categoryId, token).catch(() => {
          // Local persistence already succeeded; silently ignore if fact ID isn't seeded in legacy DB table
        });
      }

      return !exists;
    },
    [userId, token]
  );

  return {
    savedIds,
    savedCount: savedIds.length,
    isSaved,
    toggleSave
  };
}
