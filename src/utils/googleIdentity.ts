// ============================================================================
// Google Identity Services (GIS) ID Token Helper
// Enables Google Sign-In via supabase.auth.signInWithIdToken() without needing
// a direct browser redirect to *.supabase.co (works even on ISP-restricted networks).
// ============================================================================

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: Record<string, any>) => void;
          prompt: (momentListener?: (notification: any) => void) => void;
          cancel: () => void;
        };
      };
    };
  }
}

let _gisScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in the browser.'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (_gisScriptPromise) return _gisScriptPromise;

  _gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      _gisScriptPromise = null;
      reject(new Error('Failed to load Google Sign-In script.'));
    };
    document.head.appendChild(script);
  });

  return _gisScriptPromise;
}

async function generateNoncePair(): Promise<{ rawNonce: string; hashedNonce: string }> {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawNonce));
  const hashedNonce = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  return { rawNonce, hashedNonce };
}

export async function requestGoogleIdToken(
  clientId: string
): Promise<{ credential: string; rawNonce: string }> {
  await loadGoogleIdentityScript();
  const { rawNonce, hashedNonce } = await generateNoncePair();

  return new Promise((resolve, reject) => {
    const gsi = window.google?.accounts?.id;
    if (!gsi) {
      reject(new Error('Google Identity Services failed to initialize.'));
      return;
    }

    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    gsi.initialize({
      client_id: clientId,
      nonce: hashedNonce,
      ux_mode: 'popup',
      use_fedcm_for_prompt: true,
      callback: (response: { credential?: string }) => {
        if (response?.credential) {
          finish(() => resolve({ credential: response.credential!, rawNonce }));
        } else {
          finish(() => reject(new Error('Google did not return a sign-in credential.')));
        }
      }
    });

    gsi.prompt((notification: any) => {
      if (notification?.isNotDisplayed?.() || notification?.isSkippedMoment?.()) {
        finish(() =>
          reject(
            new Error(
              'Google Sign-In popup was dismissed or blocked by your browser. Please allow popups or sign in with Email & Password below.'
            )
          )
        );
      }
    });
  });
}
