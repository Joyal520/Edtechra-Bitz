// ============================================================================
// EDTECHRA KNOWLEDGE BITZ – Complete 10 Categories × 10 Facts Collection
// Thumbnails are pre-fetched via Pixabay API on the backend script and cached
// in knowledgeBitzThumbnails.json so page loads never trigger 100 API calls.
// ============================================================================

import {
  KnowledgeBitzCategory,
  KnowledgeBitzCategoryId,
  KnowledgeBitzFact,
  KnowledgeBitzThumbnailsMap
} from './knowledgeBitzTypes';
import { KNOWLEDGE_BITZ_FACTS_PART_1 } from './knowledgeBitzFactsPart1';
import { KNOWLEDGE_BITZ_FACTS_PART_2 } from './knowledgeBitzFactsPart2';
import thumbnailsData from './knowledgeBitzThumbnails.json';

const THUMBNAILS = thumbnailsData as unknown as KnowledgeBitzThumbnailsMap;

// Graceful local fallback images if any external thumbnail fails to load
const DEFAULT_FALLBACK_IMAGE = '/images/classroom/covers/general.jpg';

const RAW_CATEGORIES: Omit<KnowledgeBitzCategory, 'thumbnail_url'>[] = [
  {
    id: 'science-wonders',
    emoji: '🔬',
    name: 'Science Wonders',
    shortDescription: 'Surprising physics, chemistry, and everyday science experiments explained simply.',
    accentColor: '#38bdf8',
    image_search_keywords: 'science laboratory chemistry blue light',
    fallback_thumbnail_url: '/images/classroom/covers/science.jpg',
    fact_count: 10
  },
  {
    id: 'nature-earth',
    emoji: '🌍',
    name: 'Nature & Earth',
    shortDescription: 'Glowing beaches, underwater waterfalls, and rare wonders across our planet.',
    accentColor: '#34d399',
    image_search_keywords: 'earth planet nature ocean mountains aerial',
    fallback_thumbnail_url: '/images/classroom/covers/general.jpg',
    fact_count: 10
  },
  {
    id: 'space-universe',
    emoji: '🚀',
    name: 'Space & Universe',
    shortDescription: 'Black holes, giant planets, colliding galaxies, and mysteries of deep space.',
    accentColor: '#818cf8',
    image_search_keywords: 'galaxy stars nebula deep space cosmos',
    fallback_thumbnail_url: '/images/classroom/covers/science.jpg',
    fact_count: 10
  },
  {
    id: 'animal-kingdom',
    emoji: '🐾',
    name: 'Animal Kingdom',
    shortDescription: 'Clever octopuses, remembering crows, and incredible survival abilities in nature.',
    accentColor: '#f59e0b',
    image_search_keywords: 'wildlife animals nature photography',
    fallback_thumbnail_url: '/images/classroom/covers/general.jpg',
    fact_count: 10
  },
  {
    id: 'weird-history',
    emoji: '🏛️',
    name: 'Weird History',
    shortDescription: 'Strange traditions, ancient board games, and unbelievable facts from the past.',
    accentColor: '#c084fc',
    image_search_keywords: 'ancient history museum ruins architecture',
    fallback_thumbnail_url: '/images/classroom/covers/history.jpg',
    fact_count: 10
  },
  {
    id: 'mysteries-unsolved',
    emoji: '🔍',
    name: 'Mysteries & Unsolved',
    shortDescription: 'Lost cities, ancient codes, and famous questions historians still investigate.',
    accentColor: '#60a5fa',
    image_search_keywords: 'ancient ruins mystery fog stone monument',
    fallback_thumbnail_url: '/images/extraordinary-mysteries-cover.jpg',
    fact_count: 10
  },
  {
    id: 'psychology-human-mind',
    emoji: '🧠',
    name: 'Psychology & Human Mind',
    shortDescription: 'Memory tricks, strange dreams, illusions, and how human emotions work.',
    accentColor: '#f472b6',
    image_search_keywords: 'mind thinking light abstract blue',
    fallback_thumbnail_url: '/images/classroom/covers/general.jpg',
    fact_count: 10
  },
  {
    id: 'human-body',
    emoji: '🫀',
    name: 'Human Body',
    shortDescription: 'Amazing systems inside your body, from your brain and heart to healing skin.',
    accentColor: '#fb7185',
    image_search_keywords: 'medical science anatomy heart health',
    fallback_thumbnail_url: '/images/classroom/covers/science.jpg',
    fact_count: 10
  },
  {
    id: 'technology-future',
    emoji: '🤖',
    name: 'Technology & Future',
    shortDescription: 'Artificial intelligence, robotics, Mars homes, and inventions shaping tomorrow.',
    accentColor: '#22d3ee',
    image_search_keywords: 'futuristic technology robot artificial intelligence',
    fallback_thumbnail_url: '/images/classroom/covers/robotics.jpg',
    fact_count: 10
  },
  {
    id: 'life-lessons',
    emoji: '💡',
    name: 'Life Lessons',
    shortDescription: 'Simple habits, patience, listening skills, and ideas for personal growth.',
    accentColor: '#fbbf24',
    image_search_keywords: 'sunrise inspiration books learning growth',
    fallback_thumbnail_url: '/images/classroom/covers/english.jpg',
    fact_count: 10
  }
];

export const KNOWLEDGE_BITZ_CATEGORIES: KnowledgeBitzCategory[] = RAW_CATEGORIES.map((cat) => {
  const cached = THUMBNAILS[`cat-${cat.id}`];
  return {
    ...cat,
    thumbnail_url: cached?.url || cat.fallback_thumbnail_url || DEFAULT_FALLBACK_IMAGE
  };
});

export const KNOWLEDGE_BITZ_CATEGORY_MAP: Record<KnowledgeBitzCategoryId, KnowledgeBitzCategory> =
  Object.fromEntries(
    KNOWLEDGE_BITZ_CATEGORIES.map((cat) => [cat.id, cat])
  ) as Record<KnowledgeBitzCategoryId, KnowledgeBitzCategory>;

const ALL_RAW_FACTS = [...KNOWLEDGE_BITZ_FACTS_PART_1, ...KNOWLEDGE_BITZ_FACTS_PART_2];

export const KNOWLEDGE_BITZ_FACTS: KnowledgeBitzFact[] = ALL_RAW_FACTS.map((fact) => {
  const cached = THUMBNAILS[fact.id];
  const category = KNOWLEDGE_BITZ_CATEGORY_MAP[fact.category_id];
  return {
    ...fact,
    thumbnail_url:
      cached?.url ||
      category?.fallback_thumbnail_url ||
      DEFAULT_FALLBACK_IMAGE
  };
});

export const KNOWLEDGE_BITZ_FACT_MAP: Record<string, KnowledgeBitzFact> = Object.fromEntries(
  KNOWLEDGE_BITZ_FACTS.map((fact) => [fact.id, fact])
);

export function getKnowledgeBitzCategoryById(id: string | null | undefined): KnowledgeBitzCategory | undefined {
  if (!id) return undefined;
  return KNOWLEDGE_BITZ_CATEGORY_MAP[id as KnowledgeBitzCategoryId];
}

export function getKnowledgeBitzFactById(id: string | null | undefined): KnowledgeBitzFact | undefined {
  if (!id) return undefined;
  return KNOWLEDGE_BITZ_FACT_MAP[id];
}

export function getFactsByCategory(categoryId: KnowledgeBitzCategoryId): KnowledgeBitzFact[] {
  return KNOWLEDGE_BITZ_FACTS.filter((fact) => fact.category_id === categoryId);
}

export function getFallbackThumbnailForCategory(categoryId: KnowledgeBitzCategoryId): string {
  return KNOWLEDGE_BITZ_CATEGORY_MAP[categoryId]?.fallback_thumbnail_url || DEFAULT_FALLBACK_IMAGE;
}

export const KNOWLEDGE_BITZ_TOTAL_FACTS = KNOWLEDGE_BITZ_FACTS.length;
export const KNOWLEDGE_BITZ_TOTAL_CATEGORIES = KNOWLEDGE_BITZ_CATEGORIES.length;

export type {
  KnowledgeBitzCategory,
  KnowledgeBitzCategoryId,
  KnowledgeBitzFact,
  KnowledgeBitzThumbnailEntry
} from './knowledgeBitzTypes';
