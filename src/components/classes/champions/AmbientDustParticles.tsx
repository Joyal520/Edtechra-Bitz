import React, { useEffect, useRef, useState } from 'react';
import './classChampions.css';

interface AmbientParticleConfig {
  left: string;
  startY: string;
  size: number;
  dur: string;
  delay: string;
  op: number;
  drift1: string;
  drift2: string;
  fallDist: string;
  tone: 'gold' | 'white' | 'sparkle-gold' | 'sparkle-white';
}

const PODIUM_PARTICLES: AmbientParticleConfig[] = [
  { left: '8%', startY: '-10%', size: 2.5, dur: '13.4s', delay: '-1.8s', op: 0.34, drift1: '10px', drift2: '-6px', fallDist: '390px', tone: 'white' },
  { left: '15%', startY: '-6%', size: 3.5, dur: '15.2s', delay: '-6.4s', op: 0.4, drift1: '-12px', drift2: '8px', fallDist: '410px', tone: 'gold' },
  { left: '23%', startY: '-12%', size: 2, dur: '12.1s', delay: '-9.1s', op: 0.3, drift1: '8px', drift2: '14px', fallDist: '370px', tone: 'white' },
  { left: '31%', startY: '18%', size: 6, dur: '5.8s', delay: '-1.1s', op: 0.56, drift1: '0px', drift2: '0px', fallDist: '0px', tone: 'sparkle-gold' },
  { left: '38%', startY: '-8%', size: 3, dur: '14.5s', delay: '-4.2s', op: 0.38, drift1: '-9px', drift2: '7px', fallDist: '400px', tone: 'gold' },
  { left: '46%', startY: '-14%', size: 2.5, dur: '11.8s', delay: '-7.6s', op: 0.32, drift1: '11px', drift2: '-5px', fallDist: '380px', tone: 'white' },
  { left: '54%', startY: '26%', size: 5.5, dur: '6.9s', delay: '-3.5s', op: 0.52, drift1: '0px', drift2: '0px', fallDist: '0px', tone: 'sparkle-white' },
  { left: '61%', startY: '-10%', size: 3.5, dur: '16.0s', delay: '-2.9s', op: 0.38, drift1: '-10px', drift2: '9px', fallDist: '415px', tone: 'gold' },
  { left: '69%', startY: '-6%', size: 2, dur: '13.0s', delay: '-8.5s', op: 0.28, drift1: '7px', drift2: '-8px', fallDist: '375px', tone: 'white' },
  { left: '77%', startY: '22%', size: 6.5, dur: '6.3s', delay: '-4.7s', op: 0.58, drift1: '0px', drift2: '0px', fallDist: '0px', tone: 'sparkle-gold' },
  { left: '84%', startY: '-12%', size: 3, dur: '14.0s', delay: '-5.4s', op: 0.36, drift1: '-8px', drift2: '6px', fallDist: '395px', tone: 'gold' },
  { left: '92%', startY: '-8%', size: 2.5, dur: '12.6s', delay: '-10.2s', op: 0.32, drift1: '6px', drift2: '-9px', fallDist: '385px', tone: 'white' },
];

const AI_CARD_PARTICLES: AmbientParticleConfig[] = [
  { left: '12%', startY: '-10%', size: 2.5, dur: '13.2s', delay: '-3.1s', op: 0.34, drift1: '8px', drift2: '-5px', fallDist: '380px', tone: 'white' },
  { left: '24%', startY: '34%', size: 5.5, dur: '6.8s', delay: '-1.8s', op: 0.5, drift1: '0px', drift2: '0px', fallDist: '0px', tone: 'sparkle-white' },
  { left: '37%', startY: '-8%', size: 3, dur: '14.8s', delay: '-6.5s', op: 0.38, drift1: '-9px', drift2: '6px', fallDist: '400px', tone: 'gold' },
  { left: '52%', startY: '-12%', size: 2, dur: '12.4s', delay: '-8.2s', op: 0.3, drift1: '7px', drift2: '-6px', fallDist: '365px', tone: 'white' },
  { left: '66%', startY: '42%', size: 6, dur: '7.2s', delay: '-4.0s', op: 0.54, drift1: '0px', drift2: '0px', fallDist: '0px', tone: 'sparkle-gold' },
  { left: '78%', startY: '-10%', size: 3, dur: '15.0s', delay: '-2.3s', op: 0.36, drift1: '-8px', drift2: '5px', fallDist: '390px', tone: 'white' },
  { left: '89%', startY: '-6%', size: 2.5, dur: '13.6s', delay: '-5.6s', op: 0.34, drift1: '-6px', drift2: '8px', fallDist: '380px', tone: 'gold' },
];

export const AmbientDustParticles: React.FC<{ variant: 'podium' | 'ai' }> = ({ variant }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const paused = !isVisible || !tabVisible;
  const particles = variant === 'podium' ? PODIUM_PARTICLES : AI_CARD_PARTICLES;

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none z-[2] ${
        paused ? 'cc-particles-paused' : ''
      }`}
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
            className={`${isSparkle ? 'cc-ambient-sparkle' : 'cc-ambient-fall'} ${toneClass}`}
            style={
              {
                left: p.left,
                top: p.startY,
                width: `${p.size}px`,
                height: `${p.size}px`,
                '--cc-dur': p.dur,
                '--cc-delay': p.delay,
                '--cc-op': String(p.op),
                '--cc-dx1': p.drift1,
                '--cc-dx2': p.drift2,
                '--cc-fall': p.fallDist,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
};
