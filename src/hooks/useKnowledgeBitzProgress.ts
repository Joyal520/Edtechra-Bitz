import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'edtechra_kb_read_progress_v1';

function readStoredIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function useKnowledgeBitzProgress() {
  const [readIds, setReadIds] = useState<string[]>(() => readStoredIds());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(readIds));
    } catch {
      // ignore storage quota errors
    }
  }, [readIds]);

  const markAsRead = useCallback((factId: string) => {
    if (!factId) return;
    setReadIds((prev) => (prev.includes(factId) ? prev : [...prev, factId]));
  }, []);

  const isRead = useCallback(
    (factId: string) => readIds.includes(factId),
    [readIds]
  );

  return {
    readIds,
    readCount: readIds.length,
    isRead,
    markAsRead
  };
}
