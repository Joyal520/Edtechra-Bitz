import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, isLoading, profileError, retryProfileResolution, openAuthModal } = useAuth();

  const mode = (searchParams.get('mode') as 'login' | 'signup' | 'forgot_password') || 'login';

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      openAuthModal(mode);
      return;
    }
    if (profile) {
      // Redirect strictly after verifying the authoritative stored role from public.profiles
      // Teacher -> Teacher Courses & Studio Dashboard (/courses)
      // Student -> Student Learning Dashboard (/courses)
      navigate('/courses', { replace: true });
    }
  }, [user, profile, isLoading, mode, openAuthModal, navigate]);

  if (user && profileError) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 shadow-sm p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-black text-slate-900">Profile Verification Failed</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{profileError}</p>
          </div>
          <button
            type="button"
            onClick={() => retryProfileResolution()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#026fc3] hover:bg-[#025ca5] text-white text-xs font-black cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Profile Resolution</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#026fc3]/30 border-t-[#026fc3] rounded-full animate-spin mx-auto"></div>
        <p className="text-xs font-bold text-slate-500">Verifying EdTechra account &amp; role...</p>
      </div>
    </div>
  );
};
