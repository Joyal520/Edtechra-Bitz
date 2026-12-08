import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const configuredProxyUrl = (import.meta.env.VITE_SUPABASE_PROXY_URL || '').trim().replace(/\/+$/, '');
const forceProxyEnv = (import.meta.env.VITE_SUPABASE_FORCE_PROXY || '').trim().toLowerCase() === 'true';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    '[Supabase] Warning: Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables.'
  );
}

const PROXY_SESSION_STORAGE_KEY = 'edtechra_sb_proxy_active';
const DIRECT_PROBE_TIMEOUT_MS = 3500;
const PROXY_REQUEST_TIMEOUT_MS = 15000;
const FALLBACK_PROD_PROXY_BASE = 'https://edtechra-bitz.vercel.app/api/supabase';

let supabaseOrigin = '';
try {
  if (supabaseUrl) {
    supabaseOrigin = new URL(supabaseUrl).origin;
  }
} catch {
  supabaseOrigin = '';
}

let _proxyModeActive = forceProxyEnv;
if (!_proxyModeActive && typeof window !== 'undefined') {
  try {
    if (window.sessionStorage?.getItem(PROXY_SESSION_STORAGE_KEY) === '1') {
      _proxyModeActive = true;
    }
  } catch {
    // Ignore storage access errors
  }
}

function activateProxyMode(): void {
  _proxyModeActive = true;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage?.setItem(PROXY_SESSION_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }
}

export function isSupabaseDirectBlocked(): boolean {
  return _proxyModeActive;
}

function getCandidateProxyBases(): string[] {
  const bases: string[] = [];
  if (configuredProxyUrl) {
    bases.push(configuredProxyUrl);
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    const sameOriginProxy = `${window.location.origin}/api/supabase`;
    if (!bases.includes(sameOriginProxy)) {
      bases.push(sameOriginProxy);
    }
    const host = window.location.hostname;
    if ((host === 'localhost' || host === '127.0.0.1') && !bases.includes(FALLBACK_PROD_PROXY_BASE)) {
      bases.push(FALLBACK_PROD_PROXY_BASE);
    }
  }
  return bases;
}

function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number
): { promise: Promise<Response>; didTimeout: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const callerSignal = init?.signal;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const mergedInit: RequestInit = {
    ...(init || {}),
    signal: controller.signal
  };

  const promise = fetch(url, mergedInit).finally(() => {
    clearTimeout(timer);
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort);
    }
  });

  return {
    promise,
    didTimeout: () => timedOut
  };
}

/**
 * Resilient fetch wrapper for @supabase/supabase-js.
 * - Preserves canonical supabaseUrl so localStorage session keys and Realtime WebSockets remain unchanged.
 * - Probes direct *.supabase.co with a fast 3.5s timeout; if blocked/timed out (e.g. Indian ISP block),
 *   transparently fails over to /api/supabase on the first-party server and caches proxy mode for the session.
 */
async function resilientSupabaseFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  if (!supabaseOrigin || !rawUrl.startsWith(supabaseOrigin)) {
    return fetch(input, init);
  }

  const relativePathAndQuery = rawUrl.slice(supabaseOrigin.length) || '/';

  // Prepare reusable request options in case input was a Request instance
  let effectiveInit: RequestInit | undefined = init;
  if (typeof Request !== 'undefined' && input instanceof Request && !init) {
    const cloned = input.clone();
    effectiveInit = {
      method: cloned.method,
      headers: cloned.headers,
      body: cloned.method !== 'GET' && cloned.method !== 'HEAD' ? await cloned.arrayBuffer() : undefined,
      credentials: cloned.credentials,
      mode: cloned.mode,
      cache: cloned.cache,
      redirect: cloned.redirect,
      referrer: cloned.referrer,
      signal: cloned.signal
    };
  }

  // 1. Try direct *.supabase.co unless proxy mode is already active
  if (!_proxyModeActive) {
    const directAttempt = fetchWithTimeout(rawUrl, effectiveInit, DIRECT_PROBE_TIMEOUT_MS);
    try {
      return await directAttempt.promise;
    } catch (directErr) {
      if (effectiveInit?.signal?.aborted && !directAttempt.didTimeout()) {
        throw directErr;
      }
      console.warn(
        `[Supabase] Direct connection to ${supabaseOrigin} timed out or failed; switching to first-party /api/supabase gateway.`
      );
      activateProxyMode();
    }
  }

  // 2. Route through first-party /api/supabase proxy (with localhost -> prod fallback if local ISP is also blocked)
  const proxyBases = getCandidateProxyBases();
  let lastError: unknown = null;

  for (let i = 0; i < proxyBases.length; i++) {
    const proxyUrl = `${proxyBases[i]}${relativePathAndQuery}`;
    const proxyAttempt = fetchWithTimeout(proxyUrl, effectiveInit, PROXY_REQUEST_TIMEOUT_MS);
    try {
      const res = await proxyAttempt.promise;
      // On localhost, if local server.mjs returns 502 because local ISP also blocks *.supabase.co,
      // try next candidate proxy base (if available).
      if (res.status === 502 && i < proxyBases.length - 1) {
        continue;
      }
      return res;
    } catch (proxyErr) {
      if (effectiveInit?.signal?.aborted && !proxyAttempt.didTimeout()) {
        throw proxyErr;
      }
      lastError = proxyErr;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to connect to authentication service. Please check your internet connection.');
}

/**
 * Checks whether the user's browser can reach *.supabase.co directly (needed for top-level browser OAuth redirects).
 * Always performs a fresh probe instead of short-circuiting on a sticky sessionStorage proxy flag,
 * so a single slow request earlier in the tab never falsely blocks Google Sign-In.
 */
export async function checkDirectSupabaseReachable(timeoutMs = 4500): Promise<boolean> {
  if (!supabaseUrl || forceProxyEnv) {
    return false;
  }
  const healthUrl = `${supabaseUrl.replace(/\/+$/, '')}/auth/v1/health`;
  const probe = fetchWithTimeout(
    healthUrl,
    {
      method: 'GET',
      headers: supabaseAnonKey ? { apikey: supabaseAnonKey } : undefined,
      cache: 'no-store'
    },
    timeoutMs
  );
  try {
    const res = await probe.promise;
    return res.status > 0 && res.status < 500;
  } catch {
    return false;
  }
}

// Auto-heal any cached session in localStorage whose JWT access_token was bloated by base64 user_metadata (> 4KB),
// which would otherwise cause HTTP 431 / CORS failures on PostgREST queries.
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        const raw = window.localStorage.getItem(key);
        if (raw && raw.length > 4500) {
          const parsed = JSON.parse(raw);
          const tokenLen = typeof parsed?.access_token === 'string' ? parsed.access_token.length : 0;
          const hasDataAvatar =
            typeof parsed?.user?.user_metadata?.avatar_url === 'string' &&
            parsed.user.user_metadata.avatar_url.startsWith('data:');
          if (tokenLen > 4000 || hasDataAvatar) {
            // Force GoTrueClient.__loadSession() to immediately exchange refresh_token for a clean, compact JWT
            parsed.expires_at = Math.floor(Date.now() / 1000) - 60;
            if (parsed.user?.user_metadata) {
              if (typeof parsed.user.user_metadata.avatar_url === 'string' && parsed.user.user_metadata.avatar_url.startsWith('data:')) {
                delete parsed.user.user_metadata.avatar_url;
              }
              if (typeof parsed.user.user_metadata.picture === 'string' && parsed.user.user_metadata.picture.startsWith('data:')) {
                delete parsed.user.user_metadata.picture;
              }
            }
            window.localStorage.setItem(key, JSON.stringify(parsed));
          }
        }
      }
    }
  } catch (e) {
    // Ignore storage access errors
  }
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        fetch: resilientSupabaseFetch
      },
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : null;

