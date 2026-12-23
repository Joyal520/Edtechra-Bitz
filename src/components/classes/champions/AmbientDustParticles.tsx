import React from 'react';
import './classChampions.css';

interface AmbientParticleConfig {
  left: string;
  top: string;
  size: number;
  dur: string;
  delay: string;
  op: number;
  dx1: string;
  dy1: string;
  dx2: string;
  dy2: string;
  tone: 'gold' | 'white' | 'sparkle-gold' | 'sparkle-white';
}

const PODIUM_PARTICLES: AmbientParticleConfig[] = [
  { left: '9%', top: '62%', size: 3, dur: '11.4s', delay: '-2.1s', op: 0.48, dx1: '8px', dy1: '-26px', dx2: '-5px', dy2: '-58px', tone: 'white' },
  { left: '16%', top: '34%', size: 2.5, dur: '13.2s', delay: '-7.4s', op: 0.42, dx1: '-6px', dy1: '-18px', dx2: '9px', dy2: '-42px', tone: 'gold' },
  { left: '24%', top: '76%', size: 4, dur: '10.6s', delay: '-4.8s', op: 0.56, dx1: '10px', dy1: '-28px', dx2: '4px', dy2: '-62px', tone: 'gold' },
  { left: '33%', top: '26%', size: 6, dur: '6.8s', delay: '-1.3s', op: 0.72, dx1: '3px', dy1: '-8px', dx2: '-2px', dy2: '-14px', tone: 'sparkle-gold' },
  { left: '41%', top: '54%', size: 2.5, dur: '12.5s', delay: '-8.2s', op: 0.38, dx1: '-9px', dy1: '-22px', dx2: '6px', dy2: '-48px', tone: 'white' },
  { left: '49%', top: '42%', size: 4.5, dur: '9.8s', delay: '-3.0s', op: 0.62, dx1: '7px', dy1: '-24px', dx2: '-8px', dy2: '-54px', tone: 'gold' },
  { left: '56%', top: '20%', size: 5.5, dur: '7.4s', delay: '-4.9s', op: 0.68, dx1: '-2px', dy1: '-6px', dx2: '3px', dy2: '-12px', tone: 'sparkle-white' },
  { left: '63%', top: '68%', size: 3.5, dur: '11.9s', delay: '-5.6s', op: 0.5, dx1: '-8px', dy1: '-26px', dx2: '5px', dy2: '-56px', tone: 'gold' },
  { left: '72%', top: '38%', size: 2, dur: '14.1s', delay: '-9.3s', op: 0.34, dx1: '6px', dy1: '-16px', dx2: '-7px', dy2: '-38px', tone: 'white' },
  { left: '79%', top: '58%', size: 6, dur: '8.1s', delay: '-2.7s', op: 0.65, dx1: '2px', dy1: '-8px', dx2: '-2px', dy2: '-15px', tone: 'sparkle-gold' },
  { left: '86%', top: '72%', size: 3, dur: '10.9s', delay: '-6.1s', op: 0.46, dx1: '-7px', dy1: '-24px', dx2: '6px', dy2: '-52px', tone: 'white' },
  { left: '91%', top: '30%', size: 3.5, dur: '12.8s', delay: '-1.5s', op: 0.44, dx1: '-5px', dy1: '-20px', dx2: '8px', dy2: '-46px', tone: 'gold' },
];

const AI_CARD_PARTICLES: AmbientParticleConfig[] = [
  { left: '11%', top: '72%', size: 2.5, dur: '12.6s', delay: '-3.2s', op: 0.42, dx1: '7px', dy1: '-22px', dx2: '-4px', dy2: '-48px', tone: 'white' },
  { left: '22%', top: '44%', size: 5.5, dur: '7.6s', delay: '-1.8s', op: 0.62, dx1: '2px', dy1: '-7px', dx2: '-2px', dy2: '-14px', tone: 'sparkle-white' },
  { left: '34%', top: '80%', size: 3.5, dur: '11.2s', delay: '-6.5s', op: 0.48, dx1: '-8px', dy1: '-26px', dx2: '5px', dy2: '-56px', tone: 'gold' },
  { left: '48%', top: '28%', size: 2, dur: '13.8s', delay: '-8.9s', op: 0.36, dx1: '5px', dy1: '-16px', dx2: '-6px', dy2: '-36px', tone: 'white' },
  { left: '61%', top: '52%', size: 6, dur: '8.3s', delay: '-4.1s', op: 0.68, dx1: '-3px', dy1: '-8px', dx2: '2px', dy2: '-16px', tone: 'sparkle-gold' },
  { left: '74%', top: '66%', size: 3, dur: '10.8s', delay: '-2.4s', op: 0.45, dx1: '9px', dy1: '-24px', dx2: '-5px', dy2: '-52px', tone: 'white' },
  { left: '84%', top: '34%', size: 3.5, dur: '12.1s', delay: '-5.7s', op: 0.5, dx1: '-6px', dy1: '-20px', dx2: '7px', dy2: '-44px', tone: 'gold' },
  { left: '89%', top: '76%', size: 5, dur: '7.2s', delay: '-0.9s', op: 0.58, dx1: '-2px', dy1: '-6px', dx2: '2px', dy2: '-12px', tone: 'sparkle-white' },
];

export const AmbientDustParticles: React.FC<{ variant: 'podium' | 'ai' }> = ({ variant }) => {
  const particles = variant === 'podium' ? PODIUM_PARTICLES : AI_CARD_PARTICLES;

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[12]"
      aria-hidden="true"
    >
      {particles.map((p, idx) => {
        const isSparkle = p.tone === 'sparkle-gold' || p.tone === 'sparkle-white';
        const toneClass =
          p.tone === 'gold'
            ? 'cc-mote-gold'
            : p.tone === 'white'
              ? 'cc-mote-white'
              : p.tone === 'sparkle-gold'
                ? 'cc-twinkle-gold'
                : 'cc-twinkle-white';

        return (
          <span
            key={idx}
            className={`${isSparkle ? 'cc-ambient-sparkle' : 'cc-ambient-mote'} ${toneClass}`}
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                '--cc-dur': p.dur,
                '--cc-delay': p.delay,
                '--cc-op': String(p.op),
                '--cc-dx1': p.dx1,
                '--cc-dy1': p.dy1,
                '--cc-dx2': p.dx2,
                '--cc-dy2': p.dy2,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
};
