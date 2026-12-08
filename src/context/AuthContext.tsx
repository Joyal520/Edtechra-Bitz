import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { User, Session, EmailOtpType } from '@supabase/supabase-js';
import { supabase, checkDirectSupabaseReachable } from '@/lib/supabase';
import { UserProfile, AuthModalMode, AuthIntent, AuthState } from '@/types';
import { saveCurrentAccount } from '@/utils/accountSwitcher';
import { requestGoogleIdToken } from '@/utils/googleIdentity';
import { authenticatedFetch } from '@/lib/apiAuth';

interface AuthContextType {
  authState: AuthState;
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isTeacher: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  isProfileComplete: boolean;
  authModalOpen: boolean;
  authModalMode: AuthModalMode;
  oauthErrorMessage: string | null;
  pendingIntent: AuthIntent;
  openAuthModal: (mode?: AuthModalMode, intent?: AuthIntent) => void;
  closeAuthModal: () => void;
  clearOAuthError: () => void;
  requireAuth: (destination?: AuthIntent | string, onSuccess?: () => void) => Promise<boolean>;
  setPendingIntent: (intent: AuthIntent) => void;
  executePendingIntent: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithEmail: (email: string, password: string, fullName?: string, role?: 'student' | 'teacher') => Promise<{ error?: string; message?: string; sessionEstablished?: boolean }>;
  signInWithGoogle: (role?: 'student' | 'teacher') => Promise<{ error?: string }>;
  resetPassword: (email: string) => Promise<{ error?: string; message?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string }>;
  updateProfileName: (newName: string, role?: 'student' | 'teacher') => Promise<{ error?: string }>;
  updateUserProfile: (payload: { full_name?: string; avatar_url?: string | null; text_size?: string }) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  profileError: string | null;
  retryProfileResolution: () => Promise<void>;
}

export const getAppOrigin = (): string => {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return 'http://localhost:3000';
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function formatAuthNetworkError(rawMessage: string | undefined, fallback: string): string {
  const msg = (rawMessage || '').trim();
  const lower = msg.toLowerCase();
  if (
    lower === 'failed to fetch' ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('aborted') ||
    lower.includes('timed out') ||
    lower.includes('supabase_upstream_unreachable')
  ) {
    return 'Unable to reach the authentication service from your current network. If you are on a restricted ISP network, please ensure the latest gateway deployment is active or check your internet connection.';
  }
  return msg || fallback;
}

// Tab-scoped, short-lived OAuth signup role state (consumed once on OAuth callback, never persisted in localStorage)
const OAUTH_SIGNUP_STATE_KEY = 'edtechra_oauth_signup_state';
const OAUTH_SIGNUP_TTL_MS = 10 * 60 * 1000; // 10 minutes

function saveOAuthSignupRole(role: 'student' | 'teacher'): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = role === 'teacher' ? 'teacher' : 'student';
    window.sessionStorage.setItem(
      OAUTH_SIGNUP_STATE_KEY,
      JSON.stringify({ role: sanitized, createdAt: Date.now() })
    );
  } catch {
    // ignore storage errors
  }
}

function consumeOAuthSignupRole(): 'student' | 'teacher' | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(OAUTH_SIGNUP_STATE_KEY);
    window.sessionStorage.removeItem(OAUTH_SIGNUP_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.createdAt !== 'number') return null;
    if (Date.now() - parsed.createdAt > OAUTH_SIGNUP_TTL_MS) return null;
    if (parsed.role === 'teacher' || parsed.role === 'student') {
      return parsed.role;
    }
    return null;
  } catch {
    return null;
  }
}

function clearOAuthSignupRole(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(OAUTH_SIGNUP_STATE_KEY);
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem('edtechra_onboarding_role');
  } catch {
    // ignore
  }
}

// Pure helper function: Check if user has completed display name & one-time role onboarding
export const checkIsProfileComplete = (currentUser: User | null, currentProfile: UserProfile | null): boolean => {
  if (!currentUser || !currentProfile) return false;
  if (currentProfile.role_locked === false && currentProfile.role !== 'admin') {
    return false;
  }
  const fullName = currentProfile?.full_name?.trim() || currentUser.user_metadata?.full_name?.trim() || currentUser.user_metadata?.name?.trim();
  if (!fullName) return false;
  
  const emailPrefix = currentUser.email?.split('@')[0]?.trim().toLowerCase();
  if (emailPrefix && fullName.toLowerCase() === emailPrefix) {
    if (currentUser.user_metadata?.onboarding_completed || currentProfile.role_locked) return true;
    return false;
  }
  return true;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signup');
  const [oauthErrorMessage, setOauthErrorMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [pendingIntent, setPendingIntentState] = useState<AuthIntent>(null);

  // Keep a ref of pendingIntent to avoid stale closures during asynchronous auth flows
  const pendingIntentRef = useRef<AuthIntent>(null);
  const setPendingIntent = useCallback((intent: AuthIntent) => {
    pendingIntentRef.current = intent;
    setPendingIntentState(intent);
    if (intent) {
      try {
        localStorage.setItem('edtechra_pending_intent', JSON.stringify(intent));
      } catch (e) {
        // ignore
      }
    } else {
      try {
        localStorage.removeItem('edtechra_pending_intent');
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const isLoading = authState === 'loading';
  const isAuthenticated = authState === 'authenticated' && Boolean(user);
  const isProfileComplete = Boolean(isAuthenticated && checkIsProfileComplete(user, profile));

  const isAdmin = Boolean(
    user?.email?.toLowerCase().trim() === 'roshanjoyal520@gmail.com' &&
    (profile?.role === 'admin' || user?.email?.toLowerCase().trim() === 'roshanjoyal520@gmail.com')
  );

  const isTeacher = Boolean(
    isAdmin ||
    profile?.role === 'teacher' ||
    profile?.role === 'admin'
  );

  // Authoritative profile resolution from public.profiles with retry & server fallback.
  // Never silently grants 'teacher' when profile creation or retrieval fails.
  const fetchUserProfile = useCallback(async (currentUser: User): Promise<UserProfile | null> => {
    if (!supabase) return null;

    const mapDbRowToProfile = (data: any): UserProfile => {
      const metaName = currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || '';
      const effectiveName = data?.full_name?.trim() || metaName.trim() || '';
      const isUserAdmin = currentUser.email?.toLowerCase().trim() === 'roshanjoyal520@gmail.com';
      const dbRole = data?.role;
      const resolvedRole: 'student' | 'teacher' | 'admin' = isUserAdmin
        ? 'admin'
        : (dbRole === 'admin' || dbRole === 'teacher' || dbRole === 'student'
          ? dbRole
          : 'student');

      const userProfile: UserProfile = {
        id: data.id,
        email: data.email || currentUser.email || '',
        full_name: effectiveName || data.full_name || '',
        name: effectiveName || data.full_name || '',
        avatar_url: data.avatar_url || currentUser.user_metadata?.avatar_url || currentUser.user_metadata?.picture || '',
        avatarUrl: data.avatar_url || currentUser.user_metadata?.avatar_url || currentUser.user_metadata?.picture || '',
        text_size: data.text_size || (typeof window !== 'undefined' ? localStorage.getItem('edtechra_text_size') : null) || 'medium',
        role: resolvedRole,
        role_locked: isUserAdmin ? true : Boolean(data.role_locked),
        created_at: data.created_at || currentUser.created_at,
        updated_at: data.updated_at
      };
      saveCurrentAccount({
        id: userProfile.id,
        email: userProfile.email,
        full_name: userProfile.full_name,
        avatar_url: userProfile.avatar_url,
        role: userProfile.role
      });
      return userProfile;
    };

    const retryDelays = [0, 350, 900];
    let lastErrMessage = '';

    for (const delay of retryDelays) {
      if (delay > 0) {
        await new Promise((r) => setTimeout(r, delay));
      }
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .maybeSingle();

        if (!error && data) {
          setProfileError(null);
          return mapDbRowToProfile(data);
        }
        if (error) {
          lastErrMessage = error.message;
        }
      } catch (err: any) {
        lastErrMessage = err?.message || 'Profile lookup failed';
      }
    }

    // Server-side fallback via /api/profile/me
    try {
      const res = await authenticatedFetch('/api/profile/me');
      if (res.ok) {
        const json = await res.json();
        if (json?.success && json?.data?.id) {
          setProfileError(null);
          return mapDbRowToProfile(json.data);
        }
      }
    } catch (apiErr: any) {
      lastErrMessage = apiErr?.message || lastErrMessage;
    }

    console.error('[AuthContext] Failed to resolve authoritative profile:', lastErrMessage);
    setProfileError(
      'Unable to verify your account profile and role from the database. Please check your connection and click Retry.'
    );
    return null;
  }, []);

  // Apply one-time signup role for brand-new Google OAuth accounts (only when role_locked === false)
  const applyOneTimeOnboardingRole = useCallback(
    async (
      currentUser: User,
      initialProfile: UserProfile | null,
      intendedRole: 'student' | 'teacher' | null,
      explicitFullName?: string
    ): Promise<UserProfile | null> => {
      if (!intendedRole) return initialProfile;
      if (initialProfile && (initialProfile.role_locked || initialProfile.role === 'admin')) {
        return initialProfile;
      }

      const candidateName =
        (explicitFullName || initialProfile?.full_name || currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || '').trim() ||
        currentUser.email?.split('@')[0] ||
        'Learner';

      try {
        const res = await authenticatedFetch('/api/auth/complete-onboarding', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: candidateName,
            role: intendedRole
          })
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.success && json?.data?.id) {
            return await fetchUserProfile(currentUser);
          }
        }
      } catch (apiErr) {
        console.warn('[AuthContext] /api/auth/complete-onboarding fallback to RPC:', apiErr);
      }

      if (supabase) {
        try {
          await supabase.rpc('complete_user_onboarding', {
            p_full_name: candidateName,
            p_role: intendedRole
          });
        } catch (rpcErr) {
          console.warn('[AuthContext] complete_user_onboarding RPC notice:', rpcErr);
        }
      }

      return await fetchUserProfile(currentUser);
    },
    [fetchUserProfile]
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      const p = await fetchUserProfile(user);
      if (p) setProfile(p);
    }
  }, [user, fetchUserProfile]);

  const retryProfileResolution = useCallback(async () => {
    if (!supabase) return;
    setProfileError(null);
    const { data } = await supabase.auth.getSession();
    const activeUser = data?.session?.user || user;
    if (activeUser) {
      const p = await fetchUserProfile(activeUser);
      if (p) {
        setProfile(p);
      }
    }
  }, [user, fetchUserProfile]);

  // Execute pending navigation/action, or perform authoritative role-based redirect on explicit login/signup
  const executePendingIntent = useCallback((options?: { redirectByRole?: boolean; resolvedRole?: 'student' | 'teacher' | 'admin' }) => {
    let intentToRun = pendingIntentRef.current;
    if (!intentToRun) {
      try {
        const saved = localStorage.getItem('edtechra_pending_intent');
        if (saved) {
          intentToRun = JSON.parse(saved);
        }
      } catch (e) {
        // ignore
      }
    }

    if (intentToRun) {
      setPendingIntent(null);

      if (intentToRun.type === 'navigate' && intentToRun.path) {
        window.dispatchEvent(new CustomEvent('edtechra:navigate', { detail: intentToRun.path }));
        return;
      } else if (intentToRun.type === 'action' && intentToRun.action === 'upload') {
        window.dispatchEvent(new CustomEvent('edtechra:open_upload_modal'));
        return;
      }
    }

    if (options?.redirectByRole && options?.resolvedRole && typeof window !== 'undefined') {
      const pathname = window.location.pathname;
      if (pathname === '/' || pathname === '/auth' || pathname === '/login' || pathname === '/signup') {
        window.dispatchEvent(new CustomEvent('edtechra:navigate', { detail: '/courses' }));
      }
    }
  }, [setPendingIntent]);

  // Update profile name in Supabase database & Auth metadata
  const updateProfileName = async (newName: string, role?: 'student' | 'teacher'): Promise<{ error?: string }> => {
    const trimmed = newName.trim();
    if (!trimmed) {
      return { error: 'Please enter a valid name.' };
    }
    if (trimmed.length < 2) {
      return { error: 'Name must be at least 2 characters.' };
    }

    if (!user || !supabase) {
      return { error: 'You must be authenticated to update your profile.' };
    }

    const effectiveRole: 'student' | 'teacher' = role === 'teacher'
      ? 'teacher'
      : (role === 'student' ? 'student' : (profile?.role === 'teacher' ? 'teacher' : 'student'));

    try {
      const verifiedProfile = await applyOneTimeOnboardingRole(user, profile, effectiveRole, trimmed);
      if (!verifiedProfile) {
        return { error: 'Unable to verify your saved profile. Please retry.' };
      }

      if (profile?.role_locked) {
        try {
          await authenticatedFetch('/api/profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ full_name: trimmed })
          });
        } catch (nameErr) {
          console.warn('[AuthContext] Name update notice:', nameErr);
        }
      }

      const finalProfile = (await fetchUserProfile(user)) || verifiedProfile;
      setProfile(finalProfile);

      closeAuthModal();
      executePendingIntent({ redirectByRole: true, resolvedRole: finalProfile.role });

      return {};
    } catch (err: any) {
      console.error('[AuthContext] updateProfileName exception:', err);
      return { error: err.message || 'Failed to save name.' };
    }
  };

  // Synchronize document text size attribute across whole application
  useEffect(() => {
    const savedSize = profile?.text_size || (typeof window !== 'undefined' ? localStorage.getItem('edtechra_text_size') : null) || 'medium';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-text-size', savedSize);
    }
  }, [profile?.text_size]);

  // Update user profile fields (display name, avatar_url, text_size)
  const updateUserProfile = async (payload: {
    full_name?: string;
    avatar_url?: string | null;
    text_size?: string;
  }): Promise<{ error?: string }> => {
    if (!user || !supabase) {
      return { error: 'You must be authenticated to update your profile.' };
    }

    try {
      const updateData: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (payload.full_name !== undefined) {
        const trimmed = payload.full_name.trim();
        if (!trimmed) return { error: 'Please enter a valid name.' };
        updateData.full_name = trimmed;
      }

      if (payload.avatar_url !== undefined) {
        updateData.avatar_url = payload.avatar_url;
      }

      if (payload.text_size !== undefined) {
        updateData.text_size = payload.text_size;
        localStorage.setItem('edtechra_text_size', payload.text_size);
        document.documentElement.setAttribute('data-text-size', payload.text_size);
      }

      // 1. Upsert into Supabase profiles table
      const { error: dbError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email: user.email,
            ...updateData
          },
          { onConflict: 'id' }
        );

      if (dbError) {
        console.warn('[AuthContext] Database profile update notice:', dbError.message);
      }

      // 2. Authoritative backend profile endpoint call
      try {
        await authenticatedFetch('/api/profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
      } catch (apiErr) {
        console.warn('[AuthContext] /api/profile endpoint notice:', apiErr);
      }

      // 3. Update Supabase Auth user metadata
      try {
        const metaUpdates: Record<string, any> = {};
        if (payload.full_name !== undefined) {
          metaUpdates.full_name = payload.full_name.trim();
          metaUpdates.name = payload.full_name.trim();
        }
        if (payload.avatar_url !== undefined) {
          const isCompactUrl =
            !payload.avatar_url ||
            (!payload.avatar_url.startsWith('data:') && payload.avatar_url.length <= 1024);
          if (isCompactUrl) {
            metaUpdates.avatar_url = payload.avatar_url;
            metaUpdates.picture = payload.avatar_url;
          }
        }
        if (payload.text_size !== undefined) {
          metaUpdates.text_size = payload.text_size;
        }
        await supabase.auth.updateUser({ data: metaUpdates });
      } catch (metaErr) {
        console.warn('[AuthContext] Auth metadata update notice:', metaErr);
      }

      // 4. Update local profile state immediately
      const updatedProfile: UserProfile = {
        id: user.id,
        email: user.email || '',
        full_name: payload.full_name !== undefined ? payload.full_name.trim() : (profile?.full_name || ''),
        name: payload.full_name !== undefined ? payload.full_name.trim() : (profile?.name || ''),
        avatar_url: payload.avatar_url !== undefined ? (payload.avatar_url || '') : (profile?.avatar_url || ''),
        avatarUrl: payload.avatar_url !== undefined ? (payload.avatar_url || '') : (profile?.avatarUrl || ''),
        text_size: payload.text_size !== undefined ? payload.text_size : (profile?.text_size || 'medium'),
        role: user.email?.toLowerCase().trim() === 'roshanjoyal520@gmail.com' ? 'admin' : (profile?.role || 'student'),
        created_at: profile?.created_at || user.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      setProfile(updatedProfile);

      // 5. Notify all listeners across components
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('edtechra:profile_updated', { detail: updatedProfile }));
      }

      return {};
    } catch (err: any) {
      console.error('[AuthContext] updateUserProfile exception:', err);
      return { error: err.message || 'Failed to save profile changes.' };
    }
  };

  // Open modal helper with single-instance protection
  const openAuthModal = useCallback((mode: AuthModalMode = 'signup', intent?: AuthIntent) => {
    setAuthModalMode(mode);
    if (intent !== undefined) {
      setPendingIntent(intent);
    }
    setAuthModalOpen(true);
  }, [setPendingIntent]);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const clearOAuthError = useCallback(() => {
    setOauthErrorMessage(null);
  }, []);

  // Centralized Authentication Guard for protected actions
  const requireAuth = useCallback(async (
    destination?: AuthIntent | string,
    onSuccess?: () => void
  ): Promise<boolean> => {
    let normalizedIntent: AuthIntent = null;
    if (typeof destination === 'string') {
      normalizedIntent = { type: 'navigate', path: destination };
    } else if (destination) {
      normalizedIntent = destination;
    }

    // Step 1: If currently loading, wait for the session resolution
    if (authState === 'loading') {
      if (!supabase) {
        openAuthModal('signup', normalizedIntent);
        return false;
      }

      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (currentSession?.user) {
          // Authenticated!
          if (onSuccess) {
            onSuccess();
          } else if (normalizedIntent?.type === 'navigate' && normalizedIntent.path) {
            window.dispatchEvent(new CustomEvent('edtechra:navigate', { detail: normalizedIntent.path }));
          }
          return true;
        }
      } catch (e) {
        // Fallback to unauthenticated
      }

      openAuthModal('signup', normalizedIntent);
      return false;
    }

    // Step 2: If already authenticated, continue immediately
    if (authState === 'authenticated' && user) {
      // Check if profile is complete
      const isComplete = checkIsProfileComplete(user, profile);
      if (!isComplete) {
        if (normalizedIntent) setPendingIntent(normalizedIntent);
        setAuthModalMode('name_prompt');
        setAuthModalOpen(true);
        return false;
      }

      if (onSuccess) {
        onSuccess();
      } else if (normalizedIntent?.type === 'navigate' && normalizedIntent.path) {
        window.dispatchEvent(new CustomEvent('edtechra:navigate', { detail: normalizedIntent.path }));
      }
      return true;
    }

    // Step 3: If unauthenticated, save intent and open modal
    openAuthModal('signup', normalizedIntent);
    return false;
  }, [authState, user, profile, openAuthModal, setPendingIntent]);

  // Initial Session Hydration on mount + Auth State Change Listener
  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      if (!supabase) {
        if (isMounted) setAuthState('unauthenticated');
        return;
      }

      // Check for OAuth callback error in URL parameters or hash
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

      const errorParam = searchParams.get('error') || hashParams.get('error');
      const errorCode = searchParams.get('error_code') || hashParams.get('error_code');
      const errorDescription = searchParams.get('error_description') || hashParams.get('error_description');

      if (errorParam || errorCode || errorDescription) {
        console.warn('[Supabase Auth] OAuth redirect error detected in URL:', {
          error: errorParam,
          errorCode,
          errorDescription
        });

        // Clean query/hash parameters from URL without reloading
        const cleanPath = window.location.pathname;
        window.history.replaceState({}, document.title, cleanPath);

        if (isMounted) {
          setSession(null);
          setUser(null);
          setProfile(null);
          setAuthState('unauthenticated');

          const friendlyMsg = errorDescription
            ? decodeURIComponent(errorDescription.replace(/\+/g, ' '))
            : 'Google sign-in could not be completed. Please try again or sign in with email.';

          setOauthErrorMessage(friendlyMsg);
          setAuthModalMode('oauth_error');
          setAuthModalOpen(true);
        }
        return;
      }

      try {
        // Support proxy-safe email confirmation & password recovery links (?token_hash=...&type=...)
        const tokenHash = searchParams.get('token_hash') || hashParams.get('token_hash');
        const otpType = (searchParams.get('type') || hashParams.get('type')) as EmailOtpType | null;
        if (tokenHash && otpType) {
          const cleanPath = window.location.pathname;
          window.history.replaceState({}, document.title, cleanPath);
          const { data: otpData, error: otpErr } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: otpType
          });
          if (!otpErr && otpData?.session && otpType === 'recovery') {
            if (isMounted) {
              setSession(otpData.session);
              setUser(otpData.user || otpData.session.user);
              setAuthState('authenticated');
              setAuthModalMode('reset_password');
              setAuthModalOpen(true);
            }
            return;
          }
        }

        let { data: { session: currentSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('[AuthContext] Error retrieving session:', error.message);
        }

        // If the cached JWT access_token is oversized (> 4KB due to legacy base64 metadata), refresh immediately
        if (
          currentSession?.access_token &&
          (currentSession.access_token.length > 4000 ||
            (typeof currentSession.user?.user_metadata?.avatar_url === 'string' &&
              currentSession.user.user_metadata.avatar_url.startsWith('data:')))
        ) {
          try {
            const { data: refreshed } = await supabase.auth.refreshSession();
            if (refreshed?.session) {
              currentSession = refreshed.session;
            }
          } catch (refreshErr) {
            console.warn('[AuthContext] Oversized token refresh notice:', refreshErr);
          }
        }

        if (!isMounted) return;

        if (currentSession?.user) {
          const isOAuthCallbackUrl =
            typeof window !== 'undefined' &&
            (window.location.hash.includes('access_token=') || window.location.search.includes('code='));

          if (isOAuthCallbackUrl) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }

          setSession(currentSession);
          setUser(currentSession.user);

          const pendingOAuthRole = consumeOAuthSignupRole();
          let userProfile = await fetchUserProfile(currentSession.user);
          if (pendingOAuthRole && (!userProfile || userProfile.role_locked === false)) {
            userProfile = await applyOneTimeOnboardingRole(currentSession.user, userProfile, pendingOAuthRole);
          }

          if (isMounted) {
            setProfile(userProfile);
            setAuthState('authenticated');

            if (userProfile) {
              const isComplete = checkIsProfileComplete(currentSession.user, userProfile);
              if (!isComplete) {
                setAuthModalMode('name_prompt');
                setAuthModalOpen(true);
              } else {
                setAuthModalOpen(false);
                executePendingIntent({
                  redirectByRole: Boolean(isOAuthCallbackUrl || pendingOAuthRole),
                  resolvedRole: userProfile.role
                });
              }
            }
          }
        } else {
          setSession(null);
          setUser(null);
          setProfile(null);
          setAuthState('unauthenticated');
        }
      } catch (e) {
        console.error('[AuthContext] Session initialization error:', e);
        if (isMounted) {
          setAuthState('unauthenticated');
        }
      }
    }

    initSession();

    // Subscribe to auth state changes
    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, newSession) => {
          if (!isMounted) return;

          console.log(`[Supabase Auth] event: ${event}`);

          if (event === 'PASSWORD_RECOVERY') {
            setSession(newSession);
            setUser(newSession?.user || null);
            setAuthState('authenticated');
            setAuthModalMode('reset_password');
            setAuthModalOpen(true);
            return;
          }

          if (newSession?.user) {
            setSession(newSession);
            setUser(newSession.user);

            if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') {
              const pendingOAuthRole = event === 'SIGNED_IN' ? consumeOAuthSignupRole() : null;
              let userProfile = await fetchUserProfile(newSession.user);
              if (pendingOAuthRole && (!userProfile || userProfile.role_locked === false)) {
                userProfile = await applyOneTimeOnboardingRole(newSession.user, userProfile, pendingOAuthRole);
              }

              if (isMounted) {
                setProfile(userProfile);
                setAuthState('authenticated');

                if (userProfile) {
                  const isComplete = checkIsProfileComplete(newSession.user, userProfile);
                  if (!isComplete) {
                    setAuthModalMode('name_prompt');
                    setAuthModalOpen(true);
                  } else {
                    setAuthModalOpen(false);
                    executePendingIntent({
                      redirectByRole: Boolean(pendingOAuthRole),
                      resolvedRole: userProfile.role
                    });
                  }
                }
              }
            }
          } else {
            setSession(null);
            setUser(null);
            setProfile(null);
            setAuthState('unauthenticated');
          }
        }
      );

      return () => {
        isMounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      isMounted = false;
    };
  }, [fetchUserProfile, applyOneTimeOnboardingRole, executePendingIntent]);

  // Sign In with Email & Password
  const signInWithEmail = async (email: string, password: string): Promise<{ error?: string }> => {
    if (!supabase) return { error: 'Supabase is not configured' };

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return { error: 'Please enter your email address.' };
    }
    if (!password) {
      return { error: 'Please enter your password.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password
      });

      if (error) {
        const errorCode = (error as any).code || '';
        const errorMessage = error.message || '';

        if (errorCode === 'email_not_confirmed' || errorMessage.toLowerCase().includes('not confirmed')) {
          return {
            error: 'Your email has not been confirmed yet. Please check your email inbox for the confirmation link.'
          };
        }
        if (errorCode === 'invalid_credentials' || errorMessage.toLowerCase().includes('invalid login credentials')) {
          return { error: 'Incorrect email or password. Please try again.' };
        }
        return { error: formatAuthNetworkError(errorMessage, 'Sign in failed. Please try again.') };
      }

      if (data.user && data.session) {
        clearOAuthSignupRole();
        setSession(data.session);
        setUser(data.user);
        setAuthState('authenticated');

        const userProfile = await fetchUserProfile(data.user);
        setProfile(userProfile);
        if (!userProfile) {
          return { error: 'Signed in, but could not verify your profile role. Please click Retry.' };
        }

        const isComplete = checkIsProfileComplete(data.user, userProfile);
        if (!isComplete) {
          setAuthModalMode('name_prompt');
          return {};
        }

        closeAuthModal();
        executePendingIntent({ redirectByRole: true, resolvedRole: userProfile.role });
        return {};
      }

      closeAuthModal();
      executePendingIntent();
      return {};
    } catch (err: any) {
      return { error: formatAuthNetworkError(err?.message, 'An unexpected error occurred during sign in.') };
    }
  };

  // Sign Up with Email & Password
  const signUpWithEmail = async (
    email: string,
    password: string,
    fullName?: string,
    role: 'student' | 'teacher' = 'student'
  ): Promise<{ error?: string; message?: string; sessionEstablished?: boolean }> => {
    if (!supabase) return { error: 'Supabase is not configured' };

    const trimmedEmail = email.trim();
    const trimmedName = (fullName || '').trim();
    const sanitizedRole: 'student' | 'teacher' = role === 'teacher' ? 'teacher' : 'student';

    if (!trimmedEmail) {
      return { error: 'Please enter an email address.' };
    }
    if (!password || password.length < 6) {
      return { error: 'Password must be at least 6 characters long.' };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            name: trimmedName,
            role: sanitizedRole
          },
          emailRedirectTo: `${getAppOrigin()}`
        }
      });

      if (error) {
        const errorCode = (error as any).code || '';
        const errorMessage = error.message || '';

        if (errorCode === 'email_address_invalid') {
          return {
            error: 'Please enter a valid email address with a recognized domain (e.g. name@gmail.com).'
          };
        }
        if (errorCode === 'weak_password') {
          return {
            error: 'Password is too weak. Please use at least 6 characters.'
          };
        }
        if (errorCode === 'user_already_exists') {
          return {
            error: 'An account with this email already exists. Please log in instead.'
          };
        }
        if (errorCode === 'over_email_send_rate_limit' || errorCode === 'over_request_rate_limit') {
          return {
            error: 'Too many signup attempts. Please wait a few minutes before trying again.'
          };
        }
        if (errorCode === 'signup_disabled') {
          return {
            error: 'New user registration is currently disabled. Please contact support.'
          };
        }
        if (errorCode === 'validation_failed') {
          return {
            error: errorMessage || 'Validation failed. Please check your registration details.'
          };
        }

        // Return actual Supabase error message without masking
        return { error: formatAuthNetworkError(errorMessage, 'Registration failed. Please try again.') };
      }

      // Check if user already exists (Supabase returns empty identities array when email confirmation is active)
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          error: 'An account with this email already exists. Please log in with your password instead.'
        };
      }

      // Case 1: Session was returned immediately (Email confirmation disabled or auto-confirmed)
      if (data.user && data.session) {
        clearOAuthSignupRole();
        setSession(data.session);
        setUser(data.user);
        setAuthState('authenticated');

        if (trimmedName) {
          try {
            await supabase
              .from('profiles')
              .update({ full_name: trimmedName, updated_at: new Date().toISOString() })
              .eq('id', data.user.id);
          } catch (e) {
            console.warn('[AuthContext] Error updating signup display name:', e);
          }
        }

        // Retrieve actual stored role from authoritative public.profiles row
        const userProfile = await fetchUserProfile(data.user);
        setProfile(userProfile);

        if (!userProfile) {
          return {
            error: 'Account created, but we could not verify your profile role yet. Please retry.',
            sessionEstablished: true
          };
        }

        const isComplete = checkIsProfileComplete(data.user, userProfile);
        if (!isComplete) {
          setAuthModalMode('name_prompt');
          return { sessionEstablished: true };
        }

        closeAuthModal();
        executePendingIntent({ redirectByRole: true, resolvedRole: userProfile.role });
        return { message: 'Account created successfully!', sessionEstablished: true };
      }

      // Case 2: Email confirmation required by Supabase configuration
      return {
        message: 'Account created! Please check your email inbox for the confirmation link to activate your account.',
        sessionEstablished: false
      };
    } catch (err: any) {
      return { error: formatAuthNetworkError(err?.message, 'An unexpected error occurred during registration.') };
    }
  };

  // Sign In with Google OAuth (signupRole is ONLY passed when initiated from Signup screen)
  const signInWithGoogle = async (signupRole?: 'student' | 'teacher'): Promise<{ error?: string }> => {
    if (!supabase) return { error: 'Supabase is not configured' };

    try {
      clearOAuthSignupRole();
      const intendedSignupRole: 'student' | 'teacher' | null =
        signupRole === 'teacher' ? 'teacher' : signupRole === 'student' ? 'student' : null;

      // Guard against ISP-level *.supabase.co blocks (where top-level browser OAuth callback would time out)
      const directReachable = await checkDirectSupabaseReachable(4500);
      if (!directReachable) {
        const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
        if (googleClientId) {
          try {
            const { credential, rawNonce } = await requestGoogleIdToken(googleClientId);
            const { data: idTokenData, error: idTokenErr } = await supabase.auth.signInWithIdToken({
              provider: 'google',
              token: credential,
              nonce: rawNonce
            });
            if (idTokenErr) {
              return { error: formatAuthNetworkError(idTokenErr.message, 'Google Sign-In failed. Please try Email & Password.') };
            }
            if (idTokenData?.user && idTokenData?.session) {
              setSession(idTokenData.session);
              setUser(idTokenData.user);
              setAuthState('authenticated');
              let userProfile = await fetchUserProfile(idTokenData.user);
              if (intendedSignupRole && (!userProfile || userProfile.role_locked === false)) {
                userProfile = await applyOneTimeOnboardingRole(idTokenData.user, userProfile, intendedSignupRole);
              }
              setProfile(userProfile);
              if (!userProfile) {
                return { error: 'Signed in with Google, but profile verification failed. Please click Retry.' };
              }
              const isComplete = checkIsProfileComplete(idTokenData.user, userProfile);
              if (!isComplete) {
                setAuthModalMode('name_prompt');
                setAuthModalOpen(true);
              } else {
                setAuthModalOpen(false);
                executePendingIntent({ redirectByRole: true, resolvedRole: userProfile.role });
              }
              return {};
            }
          } catch (gisErr: any) {
            return {
              error:
                gisErr?.message ||
                'Google Sign-In could not complete. Please continue with Email & Password below.'
            };
          }
        }

        return {
          error:
            'Google Sign-In redirect is currently blocked by your internet provider (ISP restriction on supabase.co). Please continue with Email & Password below—email login works seamlessly through EdTechra.'
        };
      }

      if (intendedSignupRole) {
        saveOAuthSignupRole(intendedSignupRole);
      }

      console.log('[OAuth] Google sign-in started');
      const redirectUrl = `${getAppOrigin()}`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account'
          }
        }
      });

      if (error) {
        clearOAuthSignupRole();
        console.error('[OAuth] Google sign-in error:', error);
        return { error: formatAuthNetworkError(error.message, 'Google Sign-In failed to initialize.') };
      }

      console.log('[OAuth] Google sign-in redirect initiated:', data?.url);
      return {};
    } catch (err: any) {
      clearOAuthSignupRole();
      console.error('[OAuth] Google sign-in exception:', err);
      return { error: formatAuthNetworkError(err?.message, 'Google Sign-In failed to initialize.') };
    }
  };

  // Reset Password (Send link)
  const resetPassword = async (email: string): Promise<{ error?: string; message?: string }> => {
    if (!supabase) return { error: 'Supabase is not configured' };

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${getAppOrigin()}`
      });

      if (error) return { error: formatAuthNetworkError(error.message, 'Failed to send reset link.') };
      return { message: 'Password reset link sent! Check your inbox.' };
    } catch (err: any) {
      return { error: formatAuthNetworkError(err?.message, 'Failed to send reset link.') };
    }
  };

  // Update Password (After recovery link is clicked)
  const updatePassword = async (newPassword: string): Promise<{ error?: string }> => {
    if (!supabase) return { error: 'Supabase is not configured' };
    const trimmed = newPassword.trim();
    if (!trimmed || trimmed.length < 6) {
      return { error: 'Password must be at least 6 characters long.' };
    }

    try {
      const { error } = await supabase.auth.updateUser({ password: trimmed });
      if (error) return { error: error.message };
      closeAuthModal();
      return {};
    } catch (err: any) {
      return { error: err.message || 'Failed to update password.' };
    }
  };

  // Sign Out
  const signOut = async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('[AuthContext] SignOut error:', err);
      }
    }
    clearOAuthSignupRole();
    setSession(null);
    setUser(null);
    setProfile(null);
    setProfileError(null);
    setAuthState('unauthenticated');
    setPendingIntent(null);
    setOauthErrorMessage(null);
  };

  return (
    <AuthContext.Provider
      value={{
        authState,
        user,
        session,
        profile,
        isAdmin,
        isTeacher,
        isLoading,
        isAuthenticated,
        isProfileComplete,
        authModalOpen,
        authModalMode,
        oauthErrorMessage,
        pendingIntent,
        openAuthModal,
        closeAuthModal,
        clearOAuthError,
        requireAuth,
        setPendingIntent,
        executePendingIntent,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        resetPassword,
        updatePassword,
        updateProfileName,
        updateUserProfile,
        signOut,
        refreshProfile,
        profileError,
        retryProfileResolution
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

