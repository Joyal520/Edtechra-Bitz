// ============================================================================
// EDTECHRA CENTRAL OPENAI MODEL CONFIGURATION
// Single source of truth for OpenAI model selection, reasoning detection,
// candidate fallback lists, and pricing metadata.
// ============================================================================

export const OPENAI_MODELS = {
  /** Primary Tier 2 reasoning / structured generation model */
  PRIMARY: 'gpt-6-luna',
  /** Non-deprecated lightweight fallback model */
  FALLBACK_LIGHT: 'gpt-4o-mini',
  /** Vision-capable model for image-based grading */
  VISION: 'gpt-4o'
};

export const DEFAULT_OPENAI_MODEL = OPENAI_MODELS.PRIMARY;
export const DEFAULT_OPENAI_MODEL_LABEL = 'GPT-6 Luna';

/**
 * Resolves the active OpenAI model ID from explicit override, environment
 * variables, or the centralised default.
 *
 * @param {string|null|undefined} [override]
 * @returns {string}
 */
export function getOpenAIModel(override = null) {
  const value =
    (typeof override === 'string' && override.trim()) ||
    (process.env.OPENAI_MODEL || '').trim() ||
    (process.env.OPENAI_NANO_MODEL || '').trim() ||
    DEFAULT_OPENAI_MODEL;

  return value;
}

/**
 * Returns a deduplicated list of active (non-deprecated) OpenAI candidate
 * models for failover pipelines such as essay evaluation.
 *
 * @returns {string[]}
 */
export function getOpenAICandidateModels() {
  return Array.from(
    new Set(
      [
        (process.env.OPENAI_NANO_MODEL || '').trim(),
        (process.env.OPENAI_MODEL || '').trim(),
        OPENAI_MODELS.PRIMARY,
        OPENAI_MODELS.FALLBACK_LIGHT
      ].filter(Boolean)
    )
  );
}

/**
 * Detects OpenAI reasoning-class models (GPT-5, GPT-6, o1, o3, o4 families)
 * that use `reasoning_effort` and omit traditional sampling parameters like
 * `temperature` when reasoning effort is not set to "none".
 *
 * @param {string} [model]
 * @returns {boolean}
 */
export function isReasoningOpenAIModel(model = '') {
  const m = String(model || '').toLowerCase();
  return (
    m.includes('gpt-5') ||
    m.includes('gpt-6') ||
    m.startsWith('o1') ||
    m.startsWith('o3') ||
    m.startsWith('o4')
  );
}

/**
 * Standard pricing per 1M tokens (USD) for usage logging & historical audits.
 * Deprecated model keys remain ONLY so historical logs can still be priced.
 */
export const OPENAI_TOKEN_PRICING = {
  'gpt-6-luna': { inputPerM: 0.05, outputPerM: 0.20 },
  'gpt-4o-mini': { inputPerM: 0.15, outputPerM: 0.60 },
  'gpt-4o': { inputPerM: 2.50, outputPerM: 10.00 },
  // Historical log entries only (deprecated for new API requests)
  'gpt-5-nano': { inputPerM: 0.05, outputPerM: 0.20 },
  'gpt-4.1-nano': { inputPerM: 0.10, outputPerM: 0.40 }
};
