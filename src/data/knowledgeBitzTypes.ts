// ============================================================================
// EDTECHRA KNOWLEDGE BITZ – 100 Mind-Blowing Topics Types
// ============================================================================

export type KnowledgeBitzCategoryId =
  | 'science-wonders'
  | 'nature-earth'
  | 'space-universe'
  | 'animal-kingdom'
  | 'weird-history'
  | 'mysteries-unsolved'
  | 'psychology-human-mind'
  | 'human-body'
  | 'technology-future'
  | 'life-lessons';

export interface KnowledgeBitzCategory {
  id: KnowledgeBitzCategoryId;
  emoji: string;
  name: string;
  shortDescription: string;
  accentColor: string;
  image_search_keywords: string;
  thumbnail_url: string;
  fallback_thumbnail_url: string;
  fact_count: number;
}

export interface KnowledgeBitzReference {
  name: string;
  url: string;
}

export interface KnowledgeBitzComprehensionQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface KnowledgeBitzFact {
  id: string;
  number: number;
  category_id: KnowledgeBitzCategoryId;
  title: string;
  quick_fact: string;
  learn_more: string;
  image_search_keywords: string;
  thumbnail_url: string;
  created_at: string;
  references?: KnowledgeBitzReference[];
  comprehension_question?: KnowledgeBitzComprehensionQuestion | null;
  attribution?: string;
  pixabay_page_url?: string;
  qa_note?: string;
}

export interface KnowledgeBitzThumbnailEntry {
  url: string;
  pixabay_id?: number;
  pixabay_page_url?: string;
  attribution?: string;
  tags?: string;
  photographer?: string;
  width?: number;
  height?: number;
  source: 'pixabay' | 'local-webp' | 'fallback';
}

export type KnowledgeBitzThumbnailsMap = Record<string, KnowledgeBitzThumbnailEntry>;
