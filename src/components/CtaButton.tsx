import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { CTA_CONFIG } from '../data/content';
import { mountLiquidMetal } from '../utils/liquidMetal';
import { PERF_TIER } from '../utils/perf';
import { isReducedMotion, registerCta } from '../utils/proximity';

interface WaveItem {
  id: number;
  x: number;
  y: number;
}

function ShockwavePortal({ waves }: { waves: WaveItem[] }) {
  if (waves.length === 0) return null;
  return createPortal(
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 9999 }}>
      {waves.map((wave) => (
        <div key={wave.id} className="absolute" style={{ left: wave.x, top: wave.y }}>
          <motion.div
            className="absolute rounded-full"
            style={{
              translateX: '-50%',
              translateY: '-50%',
              border: '1px solid rgba(34, 102, 255, 0.6)',
              background: 'radial-gradient(circle, rgba(34, 102, 255, 0.1) 0%, transparent 70%)',
            }}
            initial={{ width: 0, height: 0, opacity: 0.8 }}
            animate={{ width: 800, height: 800, opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
          <motion.div
            className="absolute rounded-full bg-white/40"
            style={{ translateX: '-50%', translateY: '-50%' }}
            initial={{ width: 0, height: 0, opacity: 1 }}
            animate={{ width: 10, height: 10, opacity: 0 }}
            transition={{ duration: 0.4 }}
          />
        </div>
      ))}
    </div>,
    document.body,
  );
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_GLOW: [number, number, number, number] = [0.33, 0, 0.2, 1];

interface CtaButtonProps {
  className?: string;
  small?: boolean;
  variant?: 'glow' | 'nav';
}

export function CtaButton({ className = '', small = false, variant = 'glow' }: CtaButtonProps) {
  const isNav = variant === 'nav';
  const [waves, setWaves] = useState<WaveItem[]>([]);
  const [, setCanMagnet] = useState(false);
  const anchorRef = useRef<HTMLAnchorElement>(null);

  const proximityGlow = useMotionValue(0);
  const hoverGlow = useMotionValue(0);
  const glow = useTransform([proximityGlow, hoverGlow], ([p, h]: number[]) => Math.max(p, h));

  const magX = useMotionValue(0);
  const magY = useMotionValue(0);
  useSpring(magX, { stiffness: 170, damping: 9, mass: 1 });
  useSpring(magY, { stiffness: 170, damping: 9, mass: 1 });

  useEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const unregister = registerCta(el, proximityGlow);
    setCanMagnet(
      window.matchMedia('(hover: hover) and (pointer: fine)').matches && !isReducedMotion(),
    );

    let disposeMetal: () => void = () => {};
    const io =
      PERF_TIER === 'static'
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting) {
                disposeMetal = mountLiquidMetal(el);
                io?.disconnect();
              }
            },
            { rootMargin: '300px 0px' },
          );
    io?.observe(el);

    return () => {
      unregister();
      io?.disconnect();
      disposeMetal();
    };
  }, [proximityGlow]);

  const handleClick = useCallback(() => {
    if (!anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const id = Date.now();
    setWaves((prev) => [...prev, { id, x, y }]);
    window.setTimeout(() => {
      setWaves((prev) => prev.filter((item) => item.id !== id));
    }, 1000);
  }, []);

  const handleEnter = useCallback(() => {
    animate(hoverGlow, 1, { duration: 0.7, ease: EASE_GLOW });
  }, [hoverGlow]);

  const handleLeave = useCallback(() => {
    animate(hoverGlow, 0, { duration: 0.6, ease: EASE_GLOW });
    magX.set(0);
    magY.set(0);
  }, [hoverGlow, magX, magY]);

  return (
    <>
      <ShockwavePortal waves={waves} />
      <div className="bp cta-wrap relative inline-flex items-center justify-center">
        <span className="cta-light" aria-hidden="true" />
        <motion.a
          ref={anchorRef}
          href={CTA_CONFIG.link}
          target="_blank"
          rel="noopener noreferrer"
          data-cta="true"
          className={`inline-flex items-center font-semibold uppercase tracking-wider text-white cursor-pointer select-none no-underline relative z-10 ${
            isNav ? 'btn-nav' : 'btn-glow'
          } ${
            small
              ? 'px-2.5 sm:px-5 py-1.5 sm:py-2.5 text-[8px] sm:text-[11px] rounded-full gap-1 sm:gap-2 whitespace-nowrap'
              : 'px-8 py-4 text-sm rounded-full gap-3'
          } ${className}`}
          style={{ '--glow': glow, transformOrigin: '50% 50%' } as React.CSSProperties}
          onMouseMove={(e) => {
            const el = e.currentTarget;
            const r = el.getBoundingClientRect();
            el.style.setProperty('--gx', `${e.clientX - r.left}px`);
            el.style.setProperty('--gy', `${e.clientY - r.top}px`);
          }}
          onMouseEnter={handleEnter}
          onMouseLeave={handleLeave}
          onFocus={handleEnter}
          onBlur={handleLeave}
          onClick={handleClick}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
        >
          <span className="cta-glint" aria-hidden="true">
            <span />
          </span>
          <span className="vf vf-tl" aria-hidden="true" />
          <span className="vf vf-tr" aria-hidden="true" />
          <span className="vf vf-bl" aria-hidden="true" />
          <span className="vf vf-br" aria-hidden="true" />
          <span
            className={`cta-label relative z-10 inline-flex leading-none ${
              isNav ? 'hidden sm:inline-flex' : ''
            }`}
          >
            {CTA_CONFIG.text}
          </span>
          <svg
            className="relative z-10 flex-shrink-0"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M3 8H13M13 8L9 4M13 8L9 12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
        </motion.a>
      </div>
    </>
  );
}
