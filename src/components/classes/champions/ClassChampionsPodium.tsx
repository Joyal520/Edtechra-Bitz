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
      ? 'w-[76%] max-w-[104px] aspect-square'
      : 'w-[72%] max-w-[84px] aspect-square';

  const ringClass =
    rank === 1
      ? 'p-[3px] bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-600 shadow-[0_8px_20px_rgba(245,158,11,0.52)]'
      : rank === 2
        ? 'p-[3px] bg-gradient-to-br from-white via-slate-200 to-slate-500 shadow-[0_6px_16px_rgba(30,41,59,0.34)]'
        : 'p-[3px] bg-gradient-to-br from-amber-100 via-orange-300 to-orange-700 shadow-[0_6px_16px_rgba(124,45,18,0.34)]';

  const rankBadgeClass =
    rank === 1
      ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 border-yellow-100 text-white shadow-[0_3px_10px_rgba(180,83,9,0.5)]'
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
    <div className="relative z-10 w-full flex flex-col items-center">
      {isCurrentUser && (
        <span className="mb-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider shadow-sm border border-white/75 leading-none">
          You
        </span>
      )}
      <div className={`relative ${sizeClass}`}>
        {/* Rank Badge (#1, #2, #3) anchored cleanly on top-left edge */}
        <span
          className={`absolute -top-1 -left-1.5 z-20 ${
            rank === 1
              ? 'w-7 h-7 sm:w-8 sm:h-8 text-[11px] sm:text-xs'
              : 'w-6 h-6 sm:w-7 sm:h-7 text-[10px] sm:text-[11px]'
          } rounded-full border-2 font-black flex items-center justify-center leading-none ${rankBadgeClass}`}
        >
          #{rank}
        </span>

        {/* Circular Portrait Frame */}
        <div className={`w-full h-full rounded-full ${ringClass}`}>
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
  left: string;
  bottom: string;
  width: string;
  zIndexClass: string;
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

  const spots: PodiumSpotConfig[] = [
    {
      rank: 2,
      entry: topThree[1],
      left: '23%',
      bottom: '36.5%',
      width: '26%',
      zIndexClass: 'z-10',
      xpPillClass: 'bg-gradient-to-r from-[#2e3192] to-[#3f46c5]',
      delayClass: 'cc-fade-up-delay-2',
    },
    {
      rank: 1,
      entry: topThree[0],
      left: '49.5%',
      bottom: '42%',
      width: '30%',
      zIndexClass: 'z-20',
      xpPillClass: 'bg-gradient-to-r from-[#3a30b6] to-[#4f46e5]',
      delayClass: 'cc-fade-up-delay-1',
    },
    {
      rank: 3,
      entry: topThree[2],
      left: '75.5%',
      bottom: '34%',
      width: '26%',
      zIndexClass: 'z-10',
      xpPillClass: 'bg-gradient-to-r from-[#4b2db5] to-[#5a42cf]',
      delayClass: 'cc-fade-up-delay-3',
    },
  ];

  return (
    <div className="cc-podium-card w-full max-w-[460px] mx-auto aspect-[752/964] relative overflow-hidden">
      {/* Supplied Empty Three-Podium Background Image (Exact Proportions, Zero Redraw) */}
      <img
        src="/assets/class-champions-podium-bg.webp"
        alt="Class Champions podium background"
        loading="eager"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
      />

      {/* Subtle Falling Dust & Sparkle Particles (Behind Avatars, Pauses When Hidden) */}
      <AmbientDustParticles variant="podium" />

      {/* One-shot Celebration Burst */}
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
      <div className="absolute top-[5%] inset-x-0 z-20 text-center px-3 pointer-events-none">
        <div className="inline-flex items-center justify-center gap-1.5 sm:gap-2">
          <GoldLaurelSprig side="left" className="w-5 h-7 sm:w-6 sm:h-8 shrink-0 drop-shadow-xs" />
          <GoldenTrophyIllustration className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 drop-shadow-xs" />
          <h4 className="text-lg sm:text-[22px] font-black tracking-tight text-white leading-tight drop-shadow-[0_2px_6px_rgba(15,23,42,0.5)]">
            Class Champions
          </h4>
          <GoldLaurelSprig side="right" className="w-5 h-7 sm:w-6 sm:h-8 shrink-0 drop-shadow-xs" />
        </div>
        <p className="text-[11px] sm:text-[13px] font-semibold text-indigo-100/95 mt-0.5 drop-shadow-[0_1px_4px_rgba(15,23,42,0.45)]">
          Top 3 performers in this classroom
        </p>
      </div>

      {/* Live Top-3 Student Overlays Anchored Directly on Each Illustrated Podium Top */}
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
            className={`absolute ${spot.zIndexClass}`}
            style={{
              left: spot.left,
              bottom: spot.bottom,
              width: spot.width,
              transform: 'translateX(-50%)',
            }}
          >
            <div className={`cc-podium-column cc-fade-up ${spot.delayClass} flex flex-col items-center w-full`}>
              {/* Golden Crown Strictly Above First-Place Avatar */}
              {spot.rank === 1 && (
                <div className="cc-crown-float w-9 h-6 sm:w-12 sm:h-8 -mb-1.5 relative z-20 drop-shadow-[0_3px_6px_rgba(180,83,9,0.52)]">
                  <GoldCrownIllustration className="w-full h-full" />
                </div>
              )}

              {/* Circular Avatar Frame + #Rank Badge */}
              <ChampionAvatar
                entry={spot.entry}
                rank={spot.rank}
                isCurrentUser={isCurrent}
              />

              {/* Rounded White Info Card Directly Beneath Avatar */}
              <div className="relative z-20 w-full bg-white/95 rounded-2xl px-1.5 sm:px-2 pt-2 pb-1.5 -mt-2.5 shadow-[0_8px_18px_rgba(15,23,42,0.24)] border border-white text-center backdrop-blur-[2px]">
                <p
                  className={`text-[10px] sm:text-xs font-extrabold leading-tight truncate ${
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
                  <span className="text-[9.5px] sm:text-[11px] font-black text-white tabular-nums leading-none truncate">
                    {spot.entry ? `${spot.entry.points.toLocaleString()} XP` : '--'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
