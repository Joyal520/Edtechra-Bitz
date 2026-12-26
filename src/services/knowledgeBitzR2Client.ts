// ============================================================================
// EDTECHRA KNOWLEDGE BITZ — Cloudflare R2 JSON Content Client
// Loads static educational content (1,000 topics across 10 categories) from
// Cloudflare R2 public JSON files with in-memory caching & graceful fallback.
// Supabase continues to manage ONLY dynamic student data (auth, bookmarks,
// preferences, progress).
// ============================================================================

import {
  KnowledgeBitzCategoryId,
  KnowledgeBitzFact,
} from '@/data/knowledgeBitzTypes';
import {
  KNOWLEDGE_BITZ_FACTS,
  KNOWLEDGE_BITZ_FACT_MAP,
  getFactsByCategory,
} from '@/data/knowledgeBitzCollection';

const R2_PUBLIC_BASE = (
  import.meta.env.VITE_KB_R2_BASE_URL ||
  'https://pub-5b308f0d53ca4cf3bf3ad3630d2b86d5.r2.dev/knowledge-bitz'
).replace(/\/+$/, '');

export interface R2ManifestItem {
  id: string;
  n: number;
  c: KnowledgeBitzCategoryId;
  t: string;
  q: string;
  img: string;
}

export interface R2Manifest {
  version: number;
  generated_at: string;
  total_topics: number;
  categories: Record<string, number>;
  items: R2ManifestItem[];
}

export interface R2CategoryPayload {
  category_id: KnowledgeBitzCategoryId;
  category: string;
  total: number;
  topics: KnowledgeBitzFact[];
}

// In-memory session caches (never re-fetch a category or manifest twice per session)
let manifestCache: R2Manifest | null = null;
let manifestPromise: Promise<R2Manifest | null> | null = null;
const categoryCache = new Map<KnowledgeBitzCategoryId, KnowledgeBitzFact[]>();
const categoryPromises = new Map<KnowledgeBitzCategoryId, Promise<KnowledgeBitzFact[]>>();
const factIndexCache = new Map<string, KnowledgeBitzFact>();

function seedLocalIndex() {
  if (factIndexCache.size > 0) return;
  for (const f of KNOWLEDGE_BITZ_FACTS) {
    factIndexCache.set(f.id, f);
  }
}

export function getR2KnowledgeBitzBaseUrl(): string {
  return R2_PUBLIC_BASE;
}

/**
 * Fetch lightweight manifest (~200KB) for fast global search, counts, and Featured Fact
 * without downloading all 10 full category JSON files.
 */
export async function fetchR2Manifest(): Promise<R2Manifest | null> {
  if (manifestCache) return manifestCache;
  if (manifestPromise) return manifestPromise;

  manifestPromise = (async () => {
    try {
      const res = await fetch(`${R2_PUBLIC_BASE}/manifest.json`, {
        method: 'GET',
        cache: 'default',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as R2Manifest;
      if (!data || !Array.isArray(data.items)) throw new Error('Invalid manifest shape');
      manifestCache = data;
      return data;
    } catch (err) {
      console.warn('[KnowledgeBitzR2] Manifest unavailable, using bundled fallback:', err);
      return null;
    } finally {
      manifestPromise = null;
    }
  })();

  return manifestPromise;
}

/**
 * Lazy-load a single category JSON file from Cloudflare R2.
 * Cached in memory so switching between topics/categories avoids repeat requests.
 */
export async function fetchR2CategoryTopics(
  categoryId: KnowledgeBitzCategoryId
): Promise<KnowledgeBitzFact[]> {
  seedLocalIndex();
  const cached = categoryCache.get(categoryId);
  if (cached) return cached;

  const inflight = categoryPromises.get(categoryId);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const res = await fetch(`${R2_PUBLIC_BASE}/${categoryId}.json`, {
        method: 'GET',
        cache: 'default',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      const topics: KnowledgeBitzFact[] = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as R2CategoryPayload)?.topics)
        ? (raw as R2CategoryPayload).topics
        : [];

      if (topics.length > 0) {
        categoryCache.set(categoryId, topics);
        for (const t of topics) {
          factIndexCache.set(t.id, t);
        }
        return topics;
      }
    } catch (err) {
      console.warn(`[KnowledgeBitzR2] Failed to load ${categoryId}.json, using local fallback:`, err);
    } finally {
      categoryPromises.delete(categoryId);
    }

    // Graceful fallback to bundled 100-topic collection for this category
    const fallback = getFactsByCategory(categoryId);
    return fallback;
  })();

  categoryPromises.set(categoryId, promise);
  return promise;
}

/**
 * Retrieve a single complete topic by ID:
 * 1) Check in-memory cache (instant!)
 * 2) Check bundled 100-topic map
 * 3) Look up its category in manifest.json and lazy-load ONLY that category JSON from R2
 */
export async function fetchR2FactById(factId: string): Promise<KnowledgeBitzFact | null> {
  if (!factId) return null;
  seedLocalIndex();

  const cached = factIndexCache.get(factId);
  if (cached) return cached;

  const local = KNOWLEDGE_BITZ_FACT_MAP[factId];
  if (local) return local;

  const manifest = await fetchR2Manifest();
  const entry = manifest?.items.find((it) => it.id === factId);
  if (entry) {
    const catTopics = await fetchR2CategoryTopics(entry.c);
    const found = catTopics.find((t) => t.id === factId);
    if (found) return found;
  }

  return null;
}

export function clearR2KnowledgeBitzCache(): void {
  manifestCache = null;
  categoryCache.clear();
  factIndexCache.clear();
}
