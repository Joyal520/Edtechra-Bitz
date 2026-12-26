import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  X,
  ShieldCheck,
  LogOut,
  ChevronDown,
  Download,
  Settings,
  GraduationCap,
  Users,
  BookOpen,
  Layers,
  Menu
} from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { InstallAppModal } from '@/components/InstallAppModal';
import { MobileLiquidBottomNav } from '@/components/MobileLiquidBottomNav';
import { AuthModal } from '@/components/AuthModal';
import { UserSettingsModal } from '@/components/UserSettingsModal';
import { AccountSwitcherModal } from '@/components/AccountSwitcherModal';
import { useAuth } from '@/context/AuthContext';
import { getFirstName } from '@/utils/greeting';
import { setPriorityBypass } from '@/utils/priorityApp';

export const AppLayout: React.FC = () => {
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const [exploreMenuOpen, setExploreMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isHomePage = location.pathname === '/';
  const isExplorePage = location.pathname.startsWith('/explore');
  const isClassesPage = location.pathname.startsWith('/classes');
  const isCoursesPage = location.pathname.startsWith('/courses');
  const isLibraryPage = location.pathname.startsWith('/library');
  const isLiveQuizRoute = location.pathname.includes('/live-quiz/');
  const isLiveQuizLobby = location.pathname.includes('/live-quiz/lobby/');
  const isPresentationViewer = location.pathname.includes('/library/present');
  const isPriorityAppViewer = location.pathname.startsWith('/library/app/');
  const isCourseStudioWorkspace =
    /^\/course-studio\/[^/]+(\/preview)?$/.test(location.pathname) ||
    location.pathname.includes('/courses/');
  const isReaderPage =
    isCourseStudioWorkspace ||
    location.pathname.includes('/preview') ||
    location.pathname.includes('/assessments/builder') ||
    isPresentationViewer ||
    isPriorityAppViewer ||
    location.pathname.includes('/library/controller') ||
    isLiveQuizRoute;

  const { user, profile, isAdmin, isLoading, profileError, retryProfileResolution, signOut, openAuthModal } = useAuth();

  const {
    canInstall,
    isInstalled,
    hasNativePrompt,
    isIOS,
    iosModalOpen,
    setIosModalOpen,
    triggerInstall
  } = usePWAInstall();

  // Lock document/body scroll when inside full-screen Course Studio workspace
  useEffect(() => {
    if (!isCourseStudioWorkspace) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [isCourseStudioWorkspace]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle client-side navigation events from authentication callbacks
  useEffect(() => {
    const handleNavEvent = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        navigate(customEvent.detail);
      }
    };
    window.addEventListener('edtechra:navigate', handleNavEvent);
    return () => {
      window.removeEventListener('edtechra:navigate', handleNavEvent);
    };
  }, [navigate]);

  // Close mobile profile sheet on route transitions
  useEffect(() => {
    setMobileProfileOpen(false);
    setExploreMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    setMobileProfileOpen(false);
    await signOut();
    navigate('/');
  };

  const handleMobileProfileClick = () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    setMobileProfileOpen((prev) => !prev);
  };

  const displayName = profile?.full_name?.trim() || profile?.name?.trim() || user?.user_metadata?.full_name?.trim() || user?.user_metadata?.name?.trim() || (user?.email ? user.email.split('@')[0] : 'User');
  const avatarUrl = profile?.avatar_url || profile?.avatarUrl || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const initials = (displayName || 'U').slice(0, 2).toUpperCase();

  return (
    <div className={`min-h-screen flex flex-col font-sans selection:bg-[#026fc3] selection:text-white ${isPresentationViewer || isPriorityAppViewer ? 'h-[100dvh] max-h-[100dvh] overflow-hidden bg-slate-950' : isCourseStudioWorkspace ? 'h-[100dvh] max-h-[100dvh] overflow-hidden' : isHomePage ? 'h-[100dvh] overflow-hidden bg-[#020813]' : isExplorePage ? 'min-h-[100dvh] bg-[#F4F8FD] text-[#0F233A] md:bg-[#020817] md:text-white' : isLiveQuizLobby ? 'min-h-[100dvh] bg-[#F5FBFF] text-[#10245A]' : isLiveQuizRoute ? 'min-h-[100dvh] bg-[#F5FBFF] text-[#10245A]' : isClassesPage ? 'bg-[#f9f7f1] text-slate-900' : 'bg-[#fbfbf7] text-slate-900'}`}>
      
      {/* ========================================================================= */}
      {/* FLOATING NAVIGATION HEADER                                                */}
      {/* ========================================================================= */}
      {!isReaderPage && (
        <header className={`sticky top-0 z-50 shrink-0 ${isExplorePage ? 'pt-0 md:pt-3 px-0 md:px-6' : 'pt-2 sm:pt-3 px-3 sm:px-6'}`}>
          <div className={`max-w-5xl mx-auto flex items-center justify-between transition-all ${
            isExplorePage ? 'rounded-none md:rounded-full px-3.5 md:px-6 h-14 md:h-16 border-b border-slate-200/80 md:border-b-0' : 'rounded-2xl sm:rounded-full px-4 sm:px-6 h-14 sm:h-16'
          } ${
            isHomePage
              ? 'bg-[#031528]/85 backdrop-blur-md border border-sky-400/70 shadow-[0_0_25px_rgba(56,189,248,0.35)] text-white'
              : isExplorePage
              ? 'bg-white/95 md:bg-[#071a2f] backdrop-blur-md md:border md:border-slate-800 shadow-[0_1px_12px_rgba(15,35,58,0.05)] md:shadow-xl text-[#0F233A] md:text-white'
              : isClassesPage
              ? 'bg-[#071a2f] backdrop-blur-md border border-slate-800 shadow-xl text-white'
              : 'bg-white/95 backdrop-blur-md border border-stone-200/80 shadow-xs text-slate-900'
          }`}>
          
          {/* Left: Hamburger (mobile Explore) + Official Logo */}
          <div className="flex items-center gap-2 min-w-0">
            {isExplorePage && (
              <button
                type="button"
                onClick={() => setExploreMenuOpen(true)}
                aria-label="Open menu"
                className="md:hidden w-9 h-9 -ml-1 rounded-xl flex items-center justify-center text-[#0F233A] hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5 stroke-[2.2]" />
              </button>
            )}
            <Link
              to="/"
              onClick={() => setPriorityBypass()}
              className="flex items-center gap-2 md:gap-2.5 group transition-transform active:scale-95 min-w-0"
            >
              <img
                src="/logo.png"
                alt="EdTechra Bitz"
                className={`${isExplorePage ? 'w-8 h-8 md:w-9 md:h-9' : 'w-8 h-8 sm:w-9 sm:h-9'} rounded-xl object-cover shadow-xs group-hover:scale-105 transition-transform shrink-0`}
              />
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`${isExplorePage ? 'text-base md:text-lg text-[#0F233A] md:text-white' : `text-base sm:text-lg ${isHomePage || isClassesPage ? 'text-white' : 'text-[#0f233a]'}`} font-black tracking-tight truncate`}>
                  EdTechra
                </span>
                {!isHomePage && (
                  <span className={`text-white font-black rounded-full shadow-2xs tracking-wider uppercase shrink-0 ${isExplorePage ? 'bg-[#0B6EF6] text-[10px] md:text-[11px] px-2.5 py-0.5' : 'bg-[#0284c7] text-[10px] sm:text-[11px] px-2.5 py-0.5'}`}>
                    BITZ
                  </span>
                )}
              </div>
            </Link>
          </div>

          {/* Desktop Center Navigation (Home | Classes | Courses | Library) */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8">
            <NavLink
              to="/"
              end
              onClick={() => setPriorityBypass()}
              className={({ isActive }) =>
                isHomePage
                  ? 'flex items-center gap-1.5 text-xs sm:text-sm font-bold px-4 sm:px-5 py-1.5 rounded-full bg-blue-600/30 border border-sky-400 text-white shadow-[0_0_15px_rgba(56,189,248,0.45)] transition-all'
                  : isClassesPage || isExplorePage
                  ? `flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-all py-1 ${isActive ? 'text-sky-300 font-black' : 'text-slate-300 hover:text-white'}`
                  : `flex items-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all py-1 relative ${
                      isActive
                        ? 'text-[#026fc3] after:absolute after:-bottom-2.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#026fc3] after:rounded-full'
                        : 'text-slate-500 hover:text-slate-900'
                    }`
              }
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </NavLink>

            <NavLink
              to="/classes"
              className={({ isActive }) =>
                isHomePage
                  ? 'flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white/90 hover:text-white transition-all py-1'
                  : isClassesPage
                  ? 'flex items-center gap-1.5 text-xs sm:text-sm font-black transition-all py-1 relative text-sky-300 after:absolute after:-bottom-2.5 after:left-0 after:right-0 after:h-0.5 after:bg-sky-400 after:rounded-full'
                  : `flex items-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all py-1 relative ${
                      isActive
                        ? 'text-[#026fc3] after:absolute after:-bottom-2.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#026fc3] after:rounded-full'
                        : 'text-slate-500 hover:text-slate-900'
                    }`
              }
            >
              <GraduationCap className="w-4 h-4" />
              <span>Classes</span>
            </NavLink>

            <NavLink
              to="/courses"
              className={({ isActive }) =>
                isHomePage
                  ? 'flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white/90 hover:text-white transition-all py-1'
                  : isClassesPage || isExplorePage
                  ? `flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-all py-1 ${isActive ? 'text-sky-300 font-black' : 'text-slate-300 hover:text-white'}`
                  : `flex items-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all py-1 relative ${
                      isActive
                        ? 'text-[#026fc3] after:absolute after:-bottom-2.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#026fc3] after:rounded-full'
                        : 'text-slate-500 hover:text-slate-900'
                    }`
              }
            >
              <Layers className="w-4 h-4" />
              <span>Courses</span>
            </NavLink>

            <NavLink
              to="/library"
              className={({ isActive }) =>
                isHomePage
                  ? 'flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white/90 hover:text-white transition-all py-1'
                  : isClassesPage || isExplorePage
                  ? `flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-all py-1 ${isActive ? 'text-sky-300 font-black' : 'text-slate-300 hover:text-white'}`
                  : `flex items-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all py-1 relative ${
                      isActive
                        ? 'text-[#026fc3] after:absolute after:-bottom-2.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#026fc3] after:rounded-full'
                        : 'text-slate-500 hover:text-slate-900'
                    }`
              }
            >
              <BookOpen className="w-4 h-4" />
              <span>Library</span>
            </NavLink>

            {/* Admin Link — Only visible when authenticated as Admin */}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all py-1 px-2.5 rounded-full relative ${
                    isActive
                      ? 'bg-purple-100 text-purple-800'
                      : 'text-purple-700 bg-purple-50 hover:bg-purple-100/80 border border-purple-200'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>Admin</span>
              </NavLink>
            )}
          </nav>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Install App Button (Hidden on Mobile for Classes page to match reference) */}
            {canInstall && (
              <button
                onClick={triggerInstall}
                className={`items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer shadow-2xs active:scale-95 group ${
                  isClassesPage || isExplorePage
                    ? 'hidden sm:inline-flex bg-sky-500/25 hover:bg-sky-500/40 text-white border border-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                    : isHomePage
                    ? 'inline-flex bg-sky-500/25 hover:bg-sky-500/40 text-white border border-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                    : 'inline-flex bg-brand-50 hover:bg-brand-100 text-[#026fc3] border border-brand-200 hover:border-brand-300'
                }`}
                title="Install EdTechra-Bitz application"
                aria-label="Install App"
              >
                <Download className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform stroke-[2.5]" />
                <span>Install</span>
              </button>
            )}

            {/* Authenticated User Menu (If logged in) */}
            {!isLoading && user && (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className={`flex items-center transition-all border shadow-2xs group cursor-pointer rounded-full ${
                    isExplorePage ? 'gap-1 p-0.5 md:p-1 md:pr-2.5 md:gap-2 border-slate-200 md:border-slate-700 bg-white md:bg-slate-900/90 text-[#0F233A] md:text-white hover:bg-slate-50 md:hover:bg-slate-800' : `gap-1.5 sm:gap-2 p-1 pr-2.5 ${
                      isHomePage || isClassesPage
                        ? 'border-slate-700 bg-slate-900/90 text-white hover:bg-slate-800'
                        : 'border-stone-200/80 bg-white text-[#0f233a] hover:bg-slate-100/90'
                    }`
                  }`}
                  aria-label="User Profile Menu"
                >
                  <div className={`${isExplorePage ? 'w-8 h-8' : 'w-7 h-7 sm:w-8 sm:h-8'} rounded-full bg-gradient-to-tr from-[#00d2ff] via-[#0ea5e9] to-[#2563eb] p-[1.5px] shadow-[0_0_12px_rgba(14,165,233,0.45)] shrink-0 overflow-hidden`}>
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="w-full h-full rounded-full object-cover bg-amber-100"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-amber-100 flex items-center justify-center font-black text-xs text-slate-800">
                        {initials}
                      </div>
                    )}
                  </div>
                  <span className="font-extrabold text-xs max-w-[85px] sm:max-w-[120px] truncate hidden sm:inline-block">
                    {getFirstName(displayName)}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 opacity-70 transition-transform ${isExplorePage ? 'hidden sm:inline-block' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white text-slate-900 rounded-2xl shadow-xl border border-stone-200/90 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2.5 border-b border-stone-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs text-[#0f233a] truncate">
                          {displayName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate font-mono">
                          {user.email}
                        </div>
                      </div>
                      {isAdmin ? (
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-black rounded-md shrink-0">
                          Admin
                        </span>
                      ) : profile?.role === 'teacher' ? (
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-black rounded-md border border-purple-200 shrink-0">
                          Teacher
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-md shrink-0">
                          Student
                        </span>
                      )}
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setSettingsOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-[#026fc3] transition-colors text-left cursor-pointer"
                      >
                        <Settings className="w-4 h-4 text-slate-400" />
                        <span>Settings & Profile</span>
                      </button>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-purple-700 hover:bg-purple-50 transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4 text-purple-600" />
                          <span>Admin Panel</span>
                        </Link>
                      )}

                      {canInstall && (
                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            triggerInstall();
                          }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-[#026fc3] hover:bg-brand-50 transition-colors text-left cursor-pointer"
                        >
                          <Download className="w-4 h-4 text-[#026fc3]" />
                          <span>Install App</span>
                        </button>
                      )}
                    </div>

                    <div className="border-t border-stone-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setAccountSwitcherOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-[#026fc3] transition-colors text-left cursor-pointer"
                      >
                        <Users className="w-4 h-4 text-slate-400" />
                        <span>Switch Account</span>
                      </button>

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>

        </div>

        </header>
      )}

      {/* Mobile Profile Action Sheet (Triggered from Bottom Nav Profile Tab) */}
      {!isReaderPage && mobileProfileOpen && user && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-950/60 backdrop-blur-xs flex flex-col justify-end p-3 pb-[calc(env(safe-area-inset-bottom,0px)+6.25rem)] animate-in fade-in duration-150"
          onClick={() => setMobileProfileOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto bg-[#071a2f] text-white rounded-3xl p-4 shadow-2xl border border-sky-400/25 space-y-3 animate-in slide-in-from-bottom-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#00d2ff] via-[#0ea5e9] to-[#2563eb] p-[1.5px] shadow-[0_0_12px_rgba(14,165,233,0.4)] shrink-0 overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="w-full h-full rounded-full object-cover bg-amber-100" />
                  ) : (
                    <div className="w-full h-full rounded-full bg-amber-100 text-slate-800 font-bold text-xs flex items-center justify-center">
                      {initials}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-sm text-white truncate">{displayName}</div>
                  <div className="text-[11px] text-slate-400 font-mono truncate">{user.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isAdmin ? (
                  <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-400/30 text-[10px] font-black rounded-md">
                    Admin
                  </span>
                ) : profile?.role === 'teacher' ? (
                  <span className="px-2 py-0.5 bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[10px] font-black rounded-md">
                    Teacher
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold rounded-md">
                    Student
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setMobileProfileOpen(false)}
                  className="p-1.5 rounded-xl bg-white/10 text-slate-300 hover:text-white"
                  aria-label="Close Profile Menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileProfileOpen(false);
                  setSettingsOpen(true);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-100 hover:bg-white/10 transition-colors text-left cursor-pointer"
              >
                <Settings className="w-4 h-4 text-sky-400" />
                <span>Settings & Profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileProfileOpen(false);
                  setAccountSwitcherOpen(true);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-100 hover:bg-white/10 transition-colors text-left cursor-pointer"
              >
                <Users className="w-4 h-4 text-sky-400" />
                <span>Switch Account</span>
              </button>

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileProfileOpen(false)}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-purple-300 hover:bg-purple-500/15 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  <span>Admin Panel</span>
                </Link>
              )}

              {canInstall && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileProfileOpen(false);
                    triggerInstall();
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-sky-300 hover:bg-sky-500/15 transition-colors text-left cursor-pointer"
                >
                  <Download className="w-4 h-4 text-sky-400" />
                  <span>Install App</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-500/15 text-rose-300 border border-rose-500/25 text-xs font-bold mt-1 hover:bg-rose-500/25 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Resolution Error Banner (never silently falls back to teacher privileges) */}
      {user && profileError && (
        <div className="w-full bg-rose-50 border-b border-rose-200 px-4 py-2.5 z-40">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-800">{profileError}</span>
            <button
              type="button"
              onClick={() => retryProfileResolution()}
              className="self-start sm:self-auto px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-black cursor-pointer"
            >
              Retry Profile
            </button>
          </div>
        </div>
      )}

      {/* Main Page Body */}
      <main className={`flex-1 w-full relative ${isHomePage || isPresentationViewer || isCourseStudioWorkspace ? 'h-full min-h-0 overflow-hidden flex flex-col' : !isReaderPage ? 'pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] md:pb-0' : ''}`}>
        <Outlet />
      </main>

      {/* Footer (Rendered on all non-homepage & non-reader routes) */}
      {!isHomePage && !isReaderPage && (
        <footer className="w-full border-t border-stone-200/70 bg-white/70 backdrop-blur-xs pt-8 pb-[calc(env(safe-area-inset-bottom,0px)+6.75rem)] md:pb-8 px-4 sm:px-6 mt-auto text-center space-y-3 shrink-0">
          <div className="flex items-center justify-center gap-2">
            <img
              src="/logo.png"
              alt="EdTechra Official Logo"
              className="w-6 h-6 rounded-full object-cover shadow-2xs"
            />
            <span className="font-extrabold text-xs text-[#0f233a]">
              EdTechra
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-[11px] font-semibold text-slate-500">
              Learn. Discover. Grow.
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Focused digital classrooms and learning resources. Under parent brand <strong className="text-slate-600">EdTechra</strong>.
          </p>
        </footer>
      )}

      {/* Mobile Explore Hamburger Drawer */}
      {isExplorePage && exploreMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-950/45 backdrop-blur-xs"
          onClick={() => setExploreMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Menu"
        >
          <div
            className="w-72 max-w-[82vw] h-full bg-white text-[#0F233A] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 h-14 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <img src="/logo.png" alt="EdTechra" className="w-8 h-8 rounded-xl object-cover" />
                <span className="font-black text-base tracking-tight">EdTechra</span>
                <span className="bg-[#0B6EF6] text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                  BITZ
                </span>
              </div>
              <button
                type="button"
                onClick={() => setExploreMenuOpen(false)}
                aria-label="Close menu"
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="p-3 space-y-1 flex-1">
              {[
                { to: '/', label: 'Home', Icon: Home },
                { to: '/classes', label: 'Classes', Icon: GraduationCap },
                { to: '/courses', label: 'Courses', Icon: Layers },
                { to: '/library', label: 'Library', Icon: BookOpen }
              ].map(({ to, label, Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => {
                    if (to === '/') setPriorityBypass();
                    setExploreMenuOpen(false);
                  }}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold text-[#0F233A] hover:bg-[#EBF4FF] hover:text-[#0B6EF6] transition-colors"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              ))}
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setExploreMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold text-purple-700 hover:bg-purple-50 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Admin</span>
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FIXED MOBILE LIQUID-GLASS BOTTOM NAVIGATION (Home | Classes | Library | Profile) */}
      {/* ========================================================================= */}
      {!isReaderPage && (
        <MobileLiquidBottomNav
          isHomePage={isHomePage}
          isClassesPage={isClassesPage}
          isCoursesPage={isCoursesPage}
          isLibraryPage={isLibraryPage}
          isProfileActive={mobileProfileOpen || settingsOpen || accountSwitcherOpen}
          variant={isExplorePage ? 'light' : 'dark'}
          onHomeClick={() => {
            setPriorityBypass();
            setMobileProfileOpen(false);
          }}
          onNavItemClick={() => setMobileProfileOpen(false)}
          onProfileClick={handleMobileProfileClick}
        />
      )}

      {/* iOS / PWA Installation Modal */}
      <InstallAppModal
        isOpen={iosModalOpen}
        onClose={() => setIosModalOpen(false)}
        isIOS={isIOS}
        isInstalled={isInstalled}
        hasNativePrompt={hasNativePrompt}
        onNativeInstall={triggerInstall}
      />

      {/* User Settings & Preferences Modal */}
      <UserSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Account Switcher Modal */}
      <AccountSwitcherModal
        isOpen={accountSwitcherOpen}
        onClose={() => setAccountSwitcherOpen(false)}
      />

      {/* Global Authentication Modal */}
      <AuthModal />
    </div>
  );
};
