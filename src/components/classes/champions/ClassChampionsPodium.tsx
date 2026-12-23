import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { ClassroomLeaderboardEntry } from '@/types/classroom';
import { sanitizeLeaderboardStudentName } from '@/utils/leaderboardResetUtils';
import {
  GoldCrownIllustration,
  GoldLaurelSprig,
  GoldenTrophyIllustration,
} from './ClassChampionsAssets';
import { AmbientDustParticles } from './AmbientDustParticles';
import './classChampions.css';

export interface ClassChampionsPodiumProps {
  topThree: ClassroomLeaderboardEntry[];
  currentUserId?: string;
}

interface ConfettiPieceConfig {
  left: string;
  top: string;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  size: number;
  delay: string;
}

const CONFETTI_BURST_PIECES: ConfettiPieceConfig[] = [
  { left: '46%', top: '34%', tx: '-96px', ty: '-64px', rot: '-140deg', color: '#fbbf24', size: 8, delay: '0ms' },
  { left: '54%', top: '34%', tx: '92px', ty: '-68px', rot: '165deg', color: '#8b5cf6', size: 8, delay: '30ms' },
  { left: '48%', top: '30%', tx: '-54px', ty: '-88px', rot: '110deg', color: '#ec4899', size: 7, delay: '60ms' },
  { left: '52%', top: '30%', tx: '58px', ty: '-86px', rot: '-125deg', color: '#38bdf8', size: 7, delay: '45ms' },
  { left: '50%', top: '32%', tx: '-18px', ty: '-98px', rot: '210deg', color: '#34d399', size: 7, delay: '90ms' },
  { left: '50%', top: '32%', tx: '24px', ty: '-92px', rot: '-190deg', color: '#f59e0b', size: 8, delay: '20ms' },
];

const getInitials = (name: string): string => {
  const parts = sanitizeLeaderboardStudentName(name).trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'ST').toUpperCase();
};

const PodiumStarEmblem: React.FC<{ fill: string; stroke: string }> = ({ fill, stroke }) => (
  <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <path
      d="M14 2.5L17.4 9.5L25.1 10.6L19.5 16L20.8 23.6L14 20L7.2 23.6L8.5 16L2.9 10.6L10.6 9.5L14 2.5Z"
      fill={fill}
      stroke={stroke}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

interface ChampionAvatarProps {
  entry?: ClassroomLeaderboardEntry;
  rank: 1 | 2 | 3;
  isCurrentUser: boolean;
}

const ChampionAvatar: React.FC<ChampionAvatarProps> = ({ entry, rank, isCurrentUser }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [entry?.avatar_url]);

  const sizeClass =
    rank === 1
      ? 'w-[70px] h-[70px] sm:w-[86px] sm:h-[86px]'
      : 'w-[56px] h-[56px] sm:w-[70px] sm:h-[70px]';

  const ringClass =
    rank === 1
      ? 'p-[3px] bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-600 shadow-[0_8px_20px_rgba(245,158,11,0.5)]'
      : rank === 2
        ? 'p-[3px] bg-gradient-to-br from-white via-slate-200 to-slate-500 shadow-[0_6px_16px_rgba(30,41,59,0.34)]'
        : 'p-[3px] bg-gradient-to-br from-amber-100 via-orange-300 to-orange-700 shadow-[0_6px_16px_rgba(124,45,18,0.34)]';

  const rankBadgeClass =
    rank === 1
      ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 border-yellow-100 text-white shadow-[0_3px_10px_rgba(180,83,9,0.48)]'
      : rank === 2
        ? 'bg-gradient-to-br from-slate-400 via-slate-500 to-slate-700 border-white text-white shadow-[0_3px_10px_rgba(30,41,59,0.42)]'
        : 'bg-gradient-to-br from-orange-400 via-orange-600 to-amber-800 border-amber-100 text-white shadow-[0_3px_10px_rgba(124,45,18,0.42)]';

  const initialsBgClass =
    rank === 1
      ? 'from-amber-400 to-orange-500'
      : rank === 2
        ? 'from-sky-400 to-indigo-500'
        : 'from-rose-400 to-orange-500';

  const displayName = entry ? sanitizeLeaderboardStudentName(entry.name) : `Rank ${rank}`;

  return (
    <div className="relative z-10 flex flex-col items-center">
      {isCurrentUser && (
        <span className="mb-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider shadow-sm border border-white/70">
          You
        </span>
      )}
      <div className="relative">
        {/* Rank Badge (#1, #2, #3) anchored cleanly on top-left edge */}
        <span
          className={`absolute -top-1 -left-1.5 z-20 ${
            rank === 1 ? 'w-7 h-7 sm:w-8 sm:h-8 text-[11px] sm:text-xs' : 'w-6 h-6 sm:w-7 sm:h-7 text-[10px] sm:text-[11px]'
          } rounded-full border-2 font-black flex items-center justify-center leading-none ${rankBadgeClass}`}
        >
          #{rank}
        </span>

        {/* Circular Portrait Frame */}
        <div className={`${sizeClass} rounded-full ${ringClass}`}>
          <div className="w-full h-full rounded-full bg-gradient-to-b from-indigo-100 to-white overflow-hidden flex items-center justify-center">
            {entry ? (
              entry.avatar_url && !imgFailed ? (
                <img
                  src={entry.avatar_url}
                  alt={displayName}
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className={`w-full h-full bg-gradient-to-br ${initialsBgClass} flex items-center justify-center text-white font-black ${
                    rank === 1 ? 'text-lg sm:text-2xl' : 'text-sm sm:text-lg'
                  }`}
                >
                  {getInitials(entry.name)}
                </div>
              )
            ) : (
              <div className="w-full h-full bg-white/90 border border-dashed border-slate-300 flex items-center justify-center text-xs font-extrabold text-slate-400">
                #{rank}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface PodiumSpotConfig {
  rank: 1 | 2 | 3;
  entry?: ClassroomLeaderboardEntry;
  columnClass: string;
  pillarClass: string;
  pillarTopClass: string;
  pillarHeightClass: string;
  xpPillClass: string;
  delayClass: string;
}

export const ClassChampionsPodium: React.FC<ClassChampionsPodiumProps> = ({
  topThree,
  currentUserId,
}) => {
  const [burstKey, setBurstKey] = useState<number>(0);
  const previousWinnerRef = useRef<string | undefined>(topThree[0]?.student_id);
  const burstTimerRef = useRef<number | null>(null);

  const triggerCelebration = () => {
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }
    setBurstKey((prev) => prev + 1);
    burstTimerRef.current = window.setTimeout(() => {
      setBurstKey(0);
    }, 2000);
  };

  useEffect(() => {
    const nextWinnerId = topThree[0]?.student_id;
    if (
      previousWinnerRef.current &&
      nextWinnerId &&
      previousWinnerRef.current !== nextWinnerId
    ) {
      triggerCelebration();
    }
    previousWinnerRef.current = nextWinnerId;
  }, [topThree]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const rank1 = topThree[0];
  const rank2 = topThree[1];
  const rank3 = topThree[2];

  const spots: PodiumSpotConfig[] = [
    {
      rank: 2,
      entry: rank2,
      columnClass: 'flex-1 min-w-0 max-w-[116px]',
      pillarClass: 'cc-pillar-silver',
      pillarTopClass: 'cc-pillar-silver-top',
      pillarHeightClass: 'h-[62px] sm:h-[78px]',
      xpPillClass: 'bg-gradient-to-r from-[#2e3192] to-[#3f46c5]',
      delayClass: 'cc-fade-up-delay-2',
    },
    {
      rank: 1,
      entry: rank1,
      columnClass: 'flex-[1.15] min-w-0 max-w-[132px] z-10',
      pillarClass: 'cc-pillar-gold',
      pillarTopClass: 'cc-pillar-gold-top',
      pillarHeightClass: 'h-[86px] sm:h-[106px]',
      xpPillClass: 'bg-gradient-to-r from-[#3a30b6] to-[#4f46e5]',
      delayClass: 'cc-fade-up-delay-1',
    },
    {
      rank: 3,
      entry: rank3,
      columnClass: 'flex-1 min-w-0 max-w-[116px]',
      pillarClass: 'cc-pillar-bronze',
      pillarTopClass: 'cc-pillar-bronze-top',
      pillarHeightClass: 'h-[48px] sm:h-[60px]',
      xpPillClass: 'bg-gradient-to-r from-[#4b2db5] to-[#5a42cf]',
      delayClass: 'cc-fade-up-delay-3',
    },
  ];

  return (
    <div className="cc-podium-card flex flex-col justify-between h-full min-h-[340px]">
      {/* Sunburst Rays & Central Golden Glow (behind particles & podiums) */}
      <div className="cc-podium-rays z-[1]" aria-hidden="true" />
      <div className="cc-ambient-gold-glow z-[1]" aria-hidden="true" />

      {/* Soft Illustrated Clouds & Minimal Confetti Accents */}
      <svg
        viewBox="0 0 420 300"
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-[1]"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g opacity="0.28">
          <ellipse cx="42" cy="86" rx="44" ry="20" fill="#dbeafe" />
          <ellipse cx="16" cy="108" rx="34" ry="18" fill="#e0e7ff" />
          <ellipse cx="386" cy="78" rx="46" ry="20" fill="#dbeafe" />
          <ellipse cx="408" cy="104" rx="32" ry="16" fill="#e0e7ff" />
          <ellipse cx="36" cy="236" rx="42" ry="18" fill="#c7d2fe" />
          <ellipse cx="390" cy="232" rx="44" ry="18" fill="#c7d2fe" />
        </g>
        <path d="M58 106 C64 98, 72 108, 78 100" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" opacity="0.72" fill="none" />
        <path d="M348 112 C354 120, 362 110, 368 118" stroke="#f472b6" strokeWidth="3.5" strokeLinecap="round" opacity="0.72" fill="none" />
        <rect x="44" y="138" width="6" height="10" rx="2" transform="rotate(-24 44 138)" fill="#f472b6" opacity="0.65" />
        <rect x="372" y="142" width="6" height="10" rx="2" transform="rotate(28 372 142)" fill="#fbbf24" opacity="0.7" />
      </svg>

      {/* Subtle Natural Falling Dust & Sparkle Particles (BEHIND avatars & podiums, pauses when hidden) */}
      <AmbientDustParticles variant="podium" />

      {/* One-shot Celebration Burst (triggered only on rank #1 change or button tap) */}
      {burstKey > 0 && (
        <div key={burstKey} className="absolute inset-0 pointer-events-none z-30" aria-hidden="true">
          {CONFETTI_BURST_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="cc-confetti-burst rounded-sm"
              style={
                {
                  left: piece.left,
                  top: piece.top,
                  width: `${piece.size}px`,
                  height: `${piece.size}px`,
                  backgroundColor: piece.color,
                  animationDelay: piece.delay,
                  '--cc-tx': piece.tx,
                  '--cc-ty': piece.ty,
                  '--cc-rot': piece.rot,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Optional Sparkle Celebrate Trigger */}
      <button
        type="button"
        onClick={triggerCelebration}
        title="Celebrate Class Champions"
        aria-label="Celebrate Class Champions"
        className="absolute top-3 right-3 z-30 p-1.5 rounded-full bg-white/20 hover:bg-white/30 border border-white/35 text-amber-200 hover:text-yellow-100 shadow-sm backdrop-blur-xs transition-colors cursor-pointer"
      >
        <Sparkles className="w-3.5 h-3.5 cc-sparkle" />
      </button>

      {/* Top Title Header */}
      <div className="relative z-10 text-center px-3 pt-4 sm:pt-5 pb-2">
        <div className="inline-flex items-center justify-center gap-1.5 sm:gap-2">
          <GoldLaurelSprig side="left" className="w-5 h-7 sm:w-6 sm:h-8 shrink-0 drop-shadow-xs" />
          <GoldenTrophyIllustration className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 drop-shadow-xs" />
          <h4 className="text-lg sm:text-[22px] font-black tracking-tight text-white leading-tight drop-shadow-[0_2px_6px_rgba(15,23,42,0.45)]">
            Class Champions
          </h4>
          <GoldLaurelSprig side="right" className="w-5 h-7 sm:w-6 sm:h-8 shrink-0 drop-shadow-xs" />
        </div>
        <p className="text-xs sm:text-[13px] font-semibold text-indigo-100/95 mt-0.5 drop-shadow-[0_1px_4px_rgba(15,23,42,0.35)]">
          Top 3 performers in this classroom
        </p>
        <div className="flex justify-center mt-1" aria-hidden="true">
          <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300 drop-shadow-[0_0_6px_rgba(253,224,71,0.8)]" />
        </div>
      </div>

      {/* 3-Position Podium Stage */}
      <div className="relative z-10 px-2.5 sm:px-5 pt-2 flex flex-col items-center">
        {/* Side Golden Laurel Accents */}
        <div
          className="hidden sm:block absolute left-2 bottom-10 pointer-events-none opacity-90 z-[1]"
          aria-hidden="true"
        >
          <GoldLaurelSprig side="left" className="w-9 h-14 drop-shadow-md" />
        </div>
        <div
          className="hidden sm:block absolute right-2 bottom-10 pointer-events-none opacity-90 z-[1]"
          aria-hidden="true"
        >
          <GoldLaurelSprig side="right" className="w-9 h-14 drop-shadow-md" />
        </div>

        {/* Columns (#2 Left, #1 Center, #3 Right) */}
        <div className="w-full flex items-end justify-center gap-2 sm:gap-3 relative z-10">
          {spots.map((spot) => {
            const isCurrent = Boolean(
              spot.entry && currentUserId && spot.entry.student_id === currentUserId
            );
            const displayName = spot.entry
              ? sanitizeLeaderboardStudentName(spot.entry.name)
              : 'Open Spot';

            return (
              <div
                key={spot.rank}
                className={`cc-podium-column cc-fade-up ${spot.delayClass} ${spot.columnClass} flex flex-col items-center`}
              >
                {/* Golden Crown strictly above #1 avatar */}
                {spot.rank === 1 && (
                  <div className="cc-crown-float w-9 h-6 sm:w-11 sm:h-7 -mb-1 relative z-20 drop-shadow-[0_3px_6px_rgba(180,83,9,0.5)]">
                    <GoldCrownIllustration className="w-full h-full" />
                  </div>
                )}

                {/* Avatar Portrait Circle + #Rank Badge */}
                <ChampionAvatar
                  entry={spot.entry}
                  rank={spot.rank}
                  isCurrentUser={isCurrent}
                />

                {/* Rounded White Info Card directly beneath Avatar */}
                <div className="relative z-20 w-full bg-white rounded-2xl px-1.5 sm:px-2 pt-2 pb-1.5 -mt-2.5 shadow-[0_6px_16px_rgba(15,23,42,0.22)] border border-indigo-100 text-center">
                  <p
                    className={`text-[11px] sm:text-xs font-extrabold leading-tight truncate ${
                      spot.entry ? 'text-slate-900' : 'text-slate-400'
                    }`}
                    title={displayName}
                  >
                    {displayName}
                  </p>
                  <div
                    className={`mt-1 inline-flex items-center justify-center gap-1 w-full rounded-full px-1.5 py-0.5 ${spot.xpPillClass} shadow-inner`}
                  >
                    <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-yellow-300 fill-yellow-300 shrink-0" />
                    <span className="text-[10px] sm:text-[11px] font-black text-white tabular-nums leading-none truncate">
                      {spot.entry ? `${spot.entry.points.toLocaleString()} XP` : '--'}
                    </span>
                  </div>
                </div>

                {/* Proportional 3D Metallic Cylindrical Podium */}
                <div className="relative w-full -mt-1.5 flex flex-col items-center">
                  {/* Top elliptical rim */}
                  <div
                    className={`w-full h-3 sm:h-3.5 rounded-[50%] ${spot.pillarTopClass} border border-white/50 relative z-10 -mb-1.5`}
                    aria-hidden="true"
                  />
                  {/* Cylinder Body */}
                  <div
                    className={`w-full ${spot.pillarHeightClass} ${spot.pillarClass} rounded-b-xl flex items-center justify-center relative`}
                  >
                    {spot.rank === 1 ? (
                      <div className="flex items-center justify-center gap-0.5">
                        <GoldLaurelSprig side="left" className="w-3.5 h-5 sm:w-4 sm:h-6 opacity-85" />
                        <div className="w-8 h-6 sm:w-10 sm:h-7 drop-shadow-[0_2px_3px_rgba(120,53,15,0.45)]">
                          <GoldCrownIllustration className="w-full h-full" />
                        </div>
                        <GoldLaurelSprig side="right" className="w-3.5 h-5 sm:w-4 sm:h-6 opacity-85" />
                      </div>
                    ) : spot.rank === 2 ? (
                      <PodiumStarEmblem fill="#e2e8f0" stroke="#64748b" />
                    ) : (
                      <PodiumStarEmblem fill="#fdba74" stroke="#9a3412" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Curved Stone Base Stage & Subtle Grass Accent */}
      <div className="relative z-[5] mt-[-6px] w-full overflow-hidden">
        <div className="mx-3 sm:mx-6 h-5 sm:h-6 rounded-t-[50%] cc-stone-stage border-t border-white/75 flex items-center justify-evenly px-4">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className="w-px h-full bg-indigo-900/15 rotate-12"
              aria-hidden="true"
            />
          ))}
        </div>
        <div className="h-3.5 w-full bg-gradient-to-r from-emerald-600 via-lime-500 to-emerald-600 relative">
          <div className="absolute -top-2 left-3 w-7 h-4 rounded-full bg-emerald-500 border-t border-lime-300/60" aria-hidden="true" />
          <div className="absolute -top-2.5 left-8 w-5 h-3.5 rounded-full bg-lime-500/90" aria-hidden="true" />
          <div className="absolute -top-2 right-3 w-7 h-4 rounded-full bg-emerald-500 border-t border-lime-300/60" aria-hidden="true" />
          <div className="absolute -top-2.5 right-8 w-5 h-3.5 rounded-full bg-lime-500/90" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
