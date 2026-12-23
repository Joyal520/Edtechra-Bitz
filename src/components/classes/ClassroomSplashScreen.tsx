import React, { useEffect, useState } from 'react';
import { Check, GraduationCap } from 'lucide-react';
import './ClassroomSplashScreen.css';

export interface ClassroomSplashScreenProps {
  /** Real loading progress percentage from 0 to 100 */
  progress?: number;
  /** Optional custom loading status message */
  statusText?: string;
  /** Optional error message if loading fails */
  errorMessage?: string | null;
  /** Optional retry callback on error */
  onRetry?: () => void;
  /** Optional back navigation callback on error */
  onBack?: () => void;
}

const LOADING_STAGES = [
  { id: 'init', label: 'Initialising', min: 0 },
  { id: 'content', label: 'Loading Content', min: 25 },
  { id: 'resources', label: 'Preparing Resources', min: 60 },
  { id: 'ready', label: 'Almost Ready', min: 90 },
] as const;

function getActiveStageIndex(progress: number): number {
  if (progress >= 90) return 3;
  if (progress >= 60) return 2;
  if (progress >= 25) return 1;
  return 0;
}

export const ClassroomSplashScreen: React.FC<ClassroomSplashScreenProps> = ({
  progress = 15,
  statusText = 'Loading EdTechra Digital Classroom...',
  errorMessage = null,
  onRetry,
  onBack,
}) => {
  const [isTakingLong, setIsTakingLong] = useState(false);

  useEffect(() => {
    if (errorMessage) return;
    const timer = window.setTimeout(() => {
      setIsTakingLong(true);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [errorMessage]);

  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const activeStageIndex = getActiveStageIndex(clampedProgress);
  const displayStatus = errorMessage
    ? errorMessage
    : isTakingLong
      ? 'Still loading classroom resources — almost there...'
      : statusText;

  return (
    <div
      className="edsplash-root"
      role="status"
      aria-live="polite"
      aria-label="Loading EdTechra Digital Classroom"
    >
      {/* Subtle flowing atmospheric corner shapes */}
      <div className="edsplash-bg-decor" aria-hidden="true">
        <svg
          className="edsplash-corner-tl"
          viewBox="0 0 420 420"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M0 0H340C250 70 210 175 130 250C75 300 35 335 0 400V0Z"
            fill="url(#edSplashCornerTL)"
          />
          <defs>
            <linearGradient id="edSplashCornerTL" x1="0" y1="0" x2="320" y2="340" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#b8dcff" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#dbeeff" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#f0f7ff" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <svg
          className="edsplash-corner-tr"
          viewBox="0 0 380 380"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M380 0H70C140 90 190 185 270 255C315 295 348 330 380 380V0Z"
            fill="url(#edSplashCornerTR)"
          />
          <defs>
            <linearGradient id="edSplashCornerTR" x1="380" y1="0" x2="90" y2="310" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a7dcff" stopOpacity="0.72" />
              <stop offset="60%" stopColor="#d8efff" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#eff7ff" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <svg
          className="edsplash-corner-br"
          viewBox="0 0 460 320"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M460 320H0C115 265 215 235 305 170C368 125 412 72 460 0V320Z"
            fill="url(#edSplashCornerBR)"
          />
          <defs>
            <linearGradient id="edSplashCornerBR" x1="460" y1="320" x2="120" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9ec8ff" stopOpacity="0.58" />
              <stop offset="65%" stopColor="#d4e8ff" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#eef6ff" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <svg
          className="edsplash-corner-bl"
          viewBox="0 0 360 240"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M0 240H360C250 205 160 155 95 90C58 52 28 24 0 0V240Z"
            fill="url(#edSplashCornerBL)"
          />
          <defs>
            <linearGradient id="edSplashCornerBL" x1="0" y1="240" x2="260" y2="90" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a8d1ff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#eef6ff" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Main balanced splash composition */}
      <main className="edsplash-container">
        {/* TOP SECTION: Existing untouched EdTechra logo + branding */}
        <header className="edsplash-brand edsplash-enter-logo">
          <div className="edsplash-logo-float">
            <img
              src="/images/edtechra-classroom-logo.png"
              alt="EdTechra Logo"
              loading="eager"
              decoding="async"
              className="edsplash-logo-img"
            />
          </div>

          <h1 className="edsplash-title">EdTechra</h1>

          <div className="edsplash-pill">
            <GraduationCap className="edsplash-pill-icon" aria-hidden="true" />
            <span>Digital Classroom</span>
          </div>

          <p className="edsplash-tagline">
            <span>Learn</span>
            <span className="edsplash-tagline-dot" aria-hidden="true">•</span>
            <span>Discover</span>
            <span className="edsplash-tagline-dot" aria-hidden="true">•</span>
            <span>Grow</span>
          </p>
        </header>

        {/* MIDDLE SECTION: Optimised transparent book illustration */}
        <div className="edsplash-hero-wrap edsplash-enter-scene">
          <div className="edsplash-hero-halo" aria-hidden="true" />
          <div className="edsplash-hero-floor" aria-hidden="true" />
          <picture className="edsplash-picture">
            <source
              media="(max-width: 767px)"
              srcSet="/assets/classroom-splash-hero-mobile.webp"
              type="image/webp"
            />
            <img
              src="/assets/classroom-splash-hero-desktop.webp"
              alt="EdTechra Digital Classroom learning illustration"
              width={1320}
              height={614}
              loading="eager"
              decoding="async"
              className="edsplash-hero-img edsplash-book-float"
            />
          </picture>
        </div>

        {/* LOADING SECTION: Progress bar, real percentage, status & 4 stages */}
        <section className="edsplash-loading-section edsplash-enter-progress">
          {!errorMessage ? (
            <>
              <div className="edsplash-progress-shell">
                <div
                  className="edsplash-progress-track"
                  role="progressbar"
                  aria-valuenow={clampedProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="edsplash-progress-fill"
                    style={{ width: `${Math.max(4, clampedProgress)}%` }}
                  />
                </div>
                <span className="edsplash-progress-pct tabular-nums">
                  {clampedProgress}%
                </span>
              </div>

              <p className="edsplash-status-text">{displayStatus}</p>

              {/* 4-Stage Progress Stepper */}
              <ol className="edsplash-stages" aria-label="Loading stages">
                {LOADING_STAGES.map((stage, idx) => {
                  const isCompleted = idx < activeStageIndex || clampedProgress >= 100;
                  const isActive = idx === activeStageIndex && clampedProgress < 100;
                  return (
                    <React.Fragment key={stage.id}>
                      <li
                        className={`edsplash-stage ${
                          isCompleted
                            ? 'is-completed'
                            : isActive
                              ? 'is-active'
                              : 'is-pending'
                        }`}
                      >
                        <span className="edsplash-stage-dot" aria-hidden="true">
                          {isCompleted ? (
                            <Check className="edsplash-stage-check" strokeWidth={3} />
                          ) : isActive ? (
                            <span className="edsplash-stage-inner-dot" />
                          ) : null}
                        </span>
                        <span className="edsplash-stage-label">{stage.label}</span>
                      </li>
                      {idx < LOADING_STAGES.length - 1 && (
                        <span
                          className={`edsplash-stage-line ${
                            idx < activeStageIndex ? 'is-completed' : ''
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </ol>
            </>
          ) : (
            <div className="edsplash-error-card">
              <p className="edsplash-error-text">{errorMessage}</p>
              <div className="edsplash-error-actions">
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="edsplash-btn-primary"
                  >
                    Try Again
                  </button>
                )}
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="edsplash-btn-secondary"
                  >
                    Back to Classes
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
