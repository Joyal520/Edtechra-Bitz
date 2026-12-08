import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Layers, GraduationCap, BookOpen, User as UserIcon } from 'lucide-react';

interface MobileLiquidBottomNavProps {
  isHomePage: boolean;
  isClassesPage: boolean;
  isCoursesPage: boolean;
  isLibraryPage: boolean;
  isProfileActive: boolean;
  onHomeClick: () => void;
  onNavItemClick: () => void;
  onProfileClick: () => void;
}

export const MobileLiquidBottomNav: React.FC<MobileLiquidBottomNavProps> = ({
  isHomePage,
  isClassesPage,
  isCoursesPage,
  isLibraryPage,
  isProfileActive,
  onHomeClick,
  onNavItemClick,
  onProfileClick
}) => {
  // Determine active slot index (0..4) so the organic liquid bubble glides smoothly
  const activeIndex = isProfileActive
    ? 4
    : isClassesPage
    ? 1
    : isCoursesPage
    ? 2
    : isLibraryPage
    ? 3
    : isHomePage
    ? 0
    : -1;

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden px-3 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.55rem)] pointer-events-none select-none"
    >
      <div className="pointer-events-auto relative w-full max-w-[430px] mx-auto">
        {/* Hidden SVG ClipPath aligned 1:1 with the 400x100 dock wave silhouette */}
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <clipPath id="edtechra-liquid-dock-clip" clipPathUnits="objectBoundingBox">
              <path d="M 0,0.34 C 0,0.18 0.035,0.10 0.095,0.08 C 0.1625,0.05 0.2375,0.12 0.3375,0.17 C 0.45,0.23 0.55,0.23 0.6625,0.16 C 0.7625,0.09 0.85,0.05 0.925,0.10 C 0.975,0.13 1,0.22 1,0.36 L 1,0.74 C 1,0.91 0.97,1 0.925,1 L 0.075,1 C 0.03,1 0,0.91 0,0.74 Z" />
            </clipPath>
          </defs>
        </svg>

        {/* Ambient underside glow (lightweight shadow layer) */}
        <div
          aria-hidden="true"
          className="absolute inset-x-4 -bottom-1 h-10 rounded-full bg-gradient-to-r from-cyan-500/25 via-blue-600/25 to-purple-500/30 blur-xl pointer-events-none"
        />

        {/* Secondary translucent back liquid wave rising behind the upper border */}
        <svg
          viewBox="0 0 400 72"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="liquid-nav-wave-back pointer-events-none absolute -top-[18px] inset-x-0 w-full h-[54px] overflow-visible"
        >
          <defs>
            <linearGradient id="edtechra-back-wave-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
              <stop offset="32%" stopColor="#0284c7" stopOpacity="0.32" />
              <stop offset="68%" stopColor="#6366f1" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.48" />
            </linearGradient>
          </defs>
          <path
            d="M 10,56 C 28,22 60,4 102,16 C 148,29 190,42 252,24 C 306,8 352,2 388,30 L 394,58 L 6,58 Z"
            fill="url(#edtechra-back-wave-grad)"
          />
        </svg>

        {/* Glass Backdrop Layer clipped exactly to the organic liquid wave dock */}
        <div
          aria-hidden="true"
          style={{
            clipPath: 'url(#edtechra-liquid-dock-clip)',
            WebkitClipPath: 'url(#edtechra-liquid-dock-clip)'
          }}
          className="absolute inset-0 bg-[#05122b]/88 backdrop-blur-xl pointer-events-none"
        >
          {/* Internal cyan-blue-purple atmospheric gradients */}
          <div className="absolute -left-6 -bottom-6 w-40 h-24 rounded-full bg-cyan-400/20 blur-xl" />
          <div className="absolute left-1/3 -bottom-8 w-44 h-24 rounded-full bg-blue-600/20 blur-xl" />
          <div className="absolute -right-6 -top-4 w-44 h-28 rounded-full bg-purple-500/28 blur-xl" />
        </div>

        {/* Main Liquid Dock Foreground SVG: Inner sheen + Glowing flowing wave rim */}
        <svg
          viewBox="0 0 400 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="edtechra-dock-rim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.95" />
              <stop offset="28%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="62%" stopColor="#6366f1" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="edtechra-dock-bottom-rim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id="edtechra-dock-surface" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.16" />
              <stop offset="45%" stopColor="#071a3d" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#9333ea" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Subtle glossy liquid surface tint */}
          <path
            d="M 0,34 C 0,18 14,10 38,8 C 65,5 95,12 135,17 C 180,23 220,23 265,16 C 305,9 340,5 370,10 C 390,13 400,22 400,36 L 400,74 C 400,91 388,100 370,100 L 30,100 C 12,100 0,91 0,74 Z"
            fill="url(#edtechra-dock-surface)"
          />

          {/* Soft outer halo along the lower corners */}
          <path
            d="M 0,34 C 0,18 14,10 38,8 C 65,5 95,12 135,17 C 180,23 220,23 265,16 C 305,9 340,5 370,10 C 390,13 400,22 400,36 L 400,74 C 400,91 388,100 370,100 L 30,100 C 12,100 0,91 0,74 Z"
            fill="none"
            stroke="url(#edtechra-dock-bottom-rim)"
            strokeWidth="1.2"
          />

          {/* Soft glow stroke along the flowing upper wave edge */}
          <path
            d="M 1,40 C 1,20 14,10 38,8 C 65,5 95,12 135,17 C 180,23 220,23 265,16 C 305,9 340,5 370,10 C 390,13 399,22 399,40"
            fill="none"
            stroke="url(#edtechra-dock-rim)"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.22"
          />

          {/* Crisp bright rim along the flowing upper wave edge */}
          <path
            d="M 1,40 C 1,20 14,10 38,8 C 65,5 95,12 135,17 C 180,23 220,23 265,16 C 305,9 340,5 370,10 C 390,13 399,22 399,40"
            fill="none"
            stroke="url(#edtechra-dock-rim)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>

        {/* Interactive 5-Column Navigation Track */}
        <div className="relative z-10 grid grid-cols-5 items-center px-1.5 pt-3.5 pb-2.5">
          {/* Gliding Organic Liquid Bubble aligned to the 5-column track */}
          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-1.5 top-1.5 bottom-1.5 grid grid-cols-5"
            >
              <div
                style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
                className="liquid-nav-slider col-span-1 flex items-center justify-center px-0.5"
              >
                <div className="liquid-nav-blob w-full max-w-[72px] h-[62px] -mt-1 relative">
                  {/* Soft cyan aura behind active bubble */}
                  <div className="absolute -inset-1 rounded-[inherit] bg-cyan-400/35 blur-md" />
                  {/* Organic glowing liquid bubble */}
                  <div className="relative w-full h-full rounded-[inherit] bg-gradient-to-br from-[#38bdf8] via-[#0ea5e9] to-[#2563eb] border border-cyan-200/75 shadow-[0_6px_20px_rgba(14,165,233,0.55),inset_0_2px_6px_rgba(255,255,255,0.45)] overflow-hidden">
                    <div className="absolute top-1 left-2.5 right-4 h-3 rounded-full bg-white/30 blur-[2px]" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 1. Home */}
          <NavLink
            to="/"
            end
            onClick={onHomeClick}
            className={({ isActive }) => {
              const active = isActive && !isProfileActive;
              return `relative z-10 min-h-[54px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-transform duration-200 active:scale-95 ${
                active ? 'text-white' : 'text-sky-100/70 hover:text-white'
              }`;
            }}
          >
            {({ isActive }) => {
              const active = isActive && !isProfileActive;
              return (
                <>
                  <Home
                    className={`w-[21px] h-[21px] transition-all duration-200 ${
                      active
                        ? 'text-white scale-110 drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]'
                        : 'text-sky-100/75'
                    }`}
                    strokeWidth={active ? 2.35 : 1.85}
                    fill={active ? 'currentColor' : 'none'}
                  />
                  <span
                    className={`text-[11px] leading-none tracking-tight transition-all duration-200 ${
                      active ? 'font-extrabold text-white' : 'font-semibold text-sky-100/70'
                    }`}
                  >
                    Home
                  </span>
                </>
              );
            }}
          </NavLink>

          {/* 2. Classes */}
          <NavLink
            to="/classes"
            onClick={onNavItemClick}
            className={() => {
              const active = isClassesPage && !isProfileActive;
              return `relative z-10 min-h-[54px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-transform duration-200 active:scale-95 ${
                active ? 'text-white' : 'text-sky-100/70 hover:text-white'
              }`;
            }}
          >
            {() => {
              const active = isClassesPage && !isProfileActive;
              return (
                <>
                  <GraduationCap
                    className={`w-[21px] h-[21px] transition-all duration-200 ${
                      active
                        ? 'text-white scale-110 drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]'
                        : 'text-sky-100/75'
                    }`}
                    strokeWidth={active ? 2.35 : 1.85}
                  />
                  <span
                    className={`text-[11px] leading-none tracking-tight transition-all duration-200 ${
                      active ? 'font-extrabold text-white' : 'font-semibold text-sky-100/70'
                    }`}
                  >
                    Classes
                  </span>
                </>
              );
            }}
          </NavLink>

          {/* 3. Courses */}
          <NavLink
            to="/courses"
            onClick={onNavItemClick}
            className={() => {
              const active = isCoursesPage && !isProfileActive;
              return `relative z-10 min-h-[54px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-transform duration-200 active:scale-95 ${
                active ? 'text-white' : 'text-sky-100/70 hover:text-white'
              }`;
            }}
          >
            {() => {
              const active = isCoursesPage && !isProfileActive;
              return (
                <>
                  <Layers
                    className={`w-[21px] h-[21px] transition-all duration-200 ${
                      active
                        ? 'text-white scale-110 drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]'
                        : 'text-sky-100/75'
                    }`}
                    strokeWidth={active ? 2.35 : 1.85}
                  />
                  <span
                    className={`text-[11px] leading-none tracking-tight transition-all duration-200 ${
                      active ? 'font-extrabold text-white' : 'font-semibold text-sky-100/70'
                    }`}
                  >
                    Courses
                  </span>
                </>
              );
            }}
          </NavLink>

          {/* 3. Library */}
          <NavLink
            to="/library"
            onClick={onNavItemClick}
            className={() => {
              const active = isLibraryPage && !isProfileActive;
              return `relative z-10 min-h-[54px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-transform duration-200 active:scale-95 ${
                active ? 'text-white' : 'text-sky-100/70 hover:text-white'
              }`;
            }}
          >
            {() => {
              const active = isLibraryPage && !isProfileActive;
              return (
                <>
                  <BookOpen
                    className={`w-[21px] h-[21px] transition-all duration-200 ${
                      active
                        ? 'text-white scale-110 drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]'
                        : 'text-sky-100/75'
                    }`}
                    strokeWidth={active ? 2.35 : 1.85}
                  />
                  <span
                    className={`text-[11px] leading-none tracking-tight transition-all duration-200 ${
                      active ? 'font-extrabold text-white' : 'font-semibold text-sky-100/70'
                    }`}
                  >
                    Library
                  </span>
                </>
              );
            }}
          </NavLink>

          {/* 4. Profile */}
          <button
            type="button"
            onClick={onProfileClick}
            aria-label="Profile"
            className={`relative z-10 min-h-[54px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-transform duration-200 active:scale-95 cursor-pointer ${
              isProfileActive ? 'text-white' : 'text-sky-100/70 hover:text-white'
            }`}
          >
            <UserIcon
              className={`w-[21px] h-[21px] transition-all duration-200 ${
                isProfileActive
                  ? 'text-white scale-110 drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]'
                  : 'text-sky-100/75'
              }`}
              strokeWidth={isProfileActive ? 2.35 : 1.85}
            />
            <span
              className={`text-[11px] leading-none tracking-tight transition-all duration-200 ${
                isProfileActive ? 'font-extrabold text-white' : 'font-semibold text-sky-100/70'
              }`}
            >
              Profile
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
