import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, GraduationCap, Layers, BookOpen, User as UserIcon, type LucideIcon } from 'lucide-react';

interface MobileLiquidBottomNavProps {
  isHomePage: boolean;
  isClassesPage: boolean;
  isCoursesPage: boolean;
  isLibraryPage: boolean;
  isProfileActive: boolean;
  variant?: 'dark' | 'light';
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
  variant = 'dark',
  onHomeClick,
  onNavItemClick,
  onProfileClick,
}) => {
  const isLight = variant === 'light';

  const activeStates = {
    home: isHomePage && !isProfileActive,
    classes: isClassesPage && !isProfileActive,
    courses: isCoursesPage && !isProfileActive,
    library: isLibraryPage && !isProfileActive,
    profile: isProfileActive,
  };

  const renderItemContent = (
    Icon: LucideIcon,
    label: string,
    isActive: boolean
  ) => {
    if (isLight) {
      return (
        <span
          className={`flex flex-col items-center justify-center w-full max-w-[68px] h-[52px] rounded-2xl transition-all duration-150 ${
            isActive
              ? 'bg-[#EBF4FF] text-[#0B6EF6]'
              : 'text-[#1A2B45] hover:bg-slate-100/80'
          }`}
        >
          <Icon
            className={`w-[21px] h-[21px] shrink-0 ${
              isActive ? 'text-[#0B6EF6]' : 'text-[#1A2B45]'
            }`}
            strokeWidth={isActive ? 2.25 : 1.85}
          />
          <span
            className={`mt-1 text-[10px] leading-none tracking-tight whitespace-nowrap ${
              isActive ? 'font-extrabold text-[#0B6EF6]' : 'font-semibold text-[#1A2B45]'
            }`}
          >
            {label}
          </span>
        </span>
      );
    }

    return (
      <span
        className={`relative flex flex-col items-center justify-center w-full max-w-[70px] transition-all duration-200 ${
          isActive
            ? '-mt-5 h-[68px] rounded-[20px] bg-gradient-to-b from-[#349cff] to-[#1a73e8] text-white border border-sky-300/45 shadow-[0_8px_22px_rgba(26,115,232,0.52),inset_0_1px_1px_rgba(255,255,255,0.4)]'
            : 'h-[58px] rounded-2xl text-white/85 hover:text-white active:bg-white/10'
        }`}
      >
        <Icon
          className={`w-[22px] h-[22px] shrink-0 transition-transform duration-200 ${
            isActive ? 'scale-105 text-white' : 'text-white/90'
          }`}
          strokeWidth={isActive ? 2.25 : 1.85}
        />
        <span
          className={`mt-1 text-[11px] leading-none tracking-tight whitespace-nowrap ${
            isActive ? 'font-bold text-white' : 'font-medium text-white/85'
          }`}
        >
          {label}
        </span>
      </span>
    );
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden select-none pointer-events-none"
    >
      <div
        className={`pointer-events-auto relative w-full pb-[env(safe-area-inset-bottom,0px)] ${
          isLight
            ? 'bg-white/96 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,35,58,0.06)]'
            : 'bg-[#062449] rounded-t-[24px] border-t border-white/10 shadow-[0_-8px_28px_rgba(3,15,38,0.34)]'
        }`}
      >
        <div className={`grid grid-cols-5 items-center max-w-[520px] mx-auto px-1.5 sm:px-3 ${isLight ? 'h-[64px]' : 'h-[68px]'}`}>
          {/* 1. Home */}
          <NavLink
            to="/"
            end
            onClick={onHomeClick}
            aria-label="Home"
            className="flex items-center justify-center min-w-0 h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
          >
            {renderItemContent(Home, 'Home', activeStates.home)}
          </NavLink>

          {/* 2. Classes */}
          <NavLink
            to="/classes"
            onClick={onNavItemClick}
            aria-label="Classes"
            className="flex items-center justify-center min-w-0 h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
          >
            {renderItemContent(GraduationCap, 'Classes', activeStates.classes)}
          </NavLink>

          {/* 3. Courses */}
          <NavLink
            to="/courses"
            onClick={onNavItemClick}
            aria-label="Courses"
            className="flex items-center justify-center min-w-0 h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
          >
            {renderItemContent(Layers, 'Courses', activeStates.courses)}
          </NavLink>

          {/* 4. Library */}
          <NavLink
            to="/library"
            onClick={onNavItemClick}
            aria-label="Library"
            className="flex items-center justify-center min-w-0 h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
          >
            {renderItemContent(BookOpen, 'Library', activeStates.library)}
          </NavLink>

          {/* 5. Profile */}
          <button
            type="button"
            onClick={onProfileClick}
            aria-label="Profile"
            className="flex items-center justify-center min-w-0 h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
          >
            {renderItemContent(UserIcon, 'Profile', activeStates.profile)}
          </button>
        </div>
      </div>
    </nav>
  );
};
