import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, GraduationCap, Layers, BookOpen, User as UserIcon, type LucideIcon } from 'lucide-react';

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
  onProfileClick,
}) => {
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
  ) => (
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

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden select-none pointer-events-none"
    >
      <div className="pointer-events-auto relative w-full bg-[#062449] rounded-t-[24px] border-t border-white/10 shadow-[0_-8px_28px_rgba(3,15,38,0.34)] pb-[env(safe-area-inset-bottom,0px)]">
        <div className="grid grid-cols-5 items-center max-w-[520px] mx-auto px-1.5 sm:px-3 h-[68px]">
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
