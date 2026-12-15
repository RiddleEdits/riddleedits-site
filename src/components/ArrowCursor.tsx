import { useEffect, useRef } from 'react';

const BASE_ANGLE = -28;
const CURSOR_H = 40;
const CURSOR_W = 33;

export function ArrowCursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const arrow = arrowRef.current;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!arrow || !root || !finePointer.matches) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const docEl = document.documentElement;
    docEl.classList.add('arrow-cursor-on');

    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let prevX = -100;
    let velX = 0;
    let tilt = 0;
    let scale = 1;
    let targetScale = 1;
    let visible = false;
    let raf = 0;
    let lastNow = 0;

    const spawnRipple = () => {
      if (reduced || !visible) return;
      const ripple = document.createElement('div');
      ripple.className = 'arrow-ripple';
      ripple.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
      root.appendChild(ripple);
      const cleanup = () => ripple.remove();
      ripple.addEventListener('animationend', cleanup);
      window.setTimeout(cleanup, 1200);
    };

    const hide = () => {
      visible = false;
      arrow.style.opacity = '0';
    };

    const onPointer = (e: PointerEvent) => {
      for (const iframe of document.getElementsByTagName('iframe')) {
        const r = iframe.getBoundingClientRect();
        if (
          r.width &&
          e.clientX > r.left - 8 &&
          e.clientX < r.right + 8 &&
          e.clientY > r.top - 8 &&
          e.clientY < r.bottom + 8
        ) {
          hide();
          return;
        }
      }
      target.x = e.clientX;
      target.y = e.clientY;
      if (!visible) {
        visible = true;
        pos.x = prevX = target.x;
        pos.y = target.y;
        arrow.style.opacity = '1';
      }
      const t = e.target as Element | null;
      targetScale =
        t &&
        t.closest &&
        t.closest("a, button, [role='button'], input, textarea, select, label, .press")
          ? 1.18
          : 1;
    };

    const onDown = () => {
      targetScale = 0.86;
      spawnRipple();
    };

    const kick = () => {
      if (!raf) {
        lastNow = 0;
        raf = requestAnimationFrame(step);
      }
    };

    const step = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
      lastNow = now;
      const follow = 1 - Math.exp(-dt / 0.045);
      pos.x += (target.x - pos.x) * follow;
      pos.y += (target.y - pos.y) * follow;

      const vx = dt > 0 ? (pos.x - prevX) / dt : 0;
      prevX = pos.x;
      velX += (vx - velX) * (1 - Math.exp(-dt / 0.07));
      if (!reduced) {
        const targetTilt = Math.max(-32, Math.min(32, velX * 0.022));
        tilt += (targetTilt - tilt) * (1 - Math.exp(-dt / 0.1));
      }
      scale += (targetScale - scale) * (1 - Math.exp(-dt / 0.09));

      arrow.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${
        BASE_ANGLE + tilt
      }deg) scale(${scale})`;

      if (
        Math.abs(target.x - pos.x) >= 0.05 ||
        Math.abs(target.y - pos.y) >= 0.05 ||
        Math.abs(tilt) >= 0.05 ||
        Math.abs(targetScale - scale) >= 0.002
      ) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerover', onPointer, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', kick, { passive: true });
    window.addEventListener('pointerdown', kick, { passive: true });
    window.addEventListener('pointerup', kick, { passive: true });
    window.addEventListener('pointerup', onPointer, { passive: true });
    document.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);

    return () => {
      cancelAnimationFrame(raf);
      docEl.classList.remove('arrow-cursor-on');
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerover', onPointer);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onPointer);
      window.removeEventListener('pointermove', kick);
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('pointerup', kick);
      document.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide);
    };
  }, []);

  const half = CURSOR_W / 2;
  const leftFacet = `M${half} 0 L0.6 ${CURSOR_H - 0.6} L${half} ${CURSOR_H * 0.74} Z`;
  const rightFacet = `M${half} 0 L${CURSOR_W - 0.6} ${CURSOR_H - 0.6} L${half} ${CURSOR_H * 0.74} Z`;

  return (
    <div ref={rootRef} className="arrow-cursor-root" aria-hidden="true">
      <div ref={arrowRef} className="arrow-cursor">
        <svg
          width={CURSOR_W}
          height={CURSOR_H}
          viewBox={`0 0 ${CURSOR_W} ${CURSOR_H}`}
          style={{ transform: `translate(${-half}px, 0)` }}
        >
          <defs>
            <linearGradient id="ac-left" x1="0.5" y1="0" x2="0.1" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.45" stopColor="#f1f5fb" />
              <stop offset="1" stopColor="#b9c3d1" />
            </linearGradient>
            <linearGradient id="ac-right" x1="0.5" y1="0" x2="0.9" y2="1">
              <stop offset="0" stopColor="#7b8696" />
              <stop offset="0.5" stopColor="#3a424e" />
              <stop offset="1" stopColor="#5d6877" />
            </linearGradient>
          </defs>
          <path d={rightFacet} transform="translate(1.5 2.5)" fill="rgba(0,0,0,0.45)" />
          <path d={leftFacet} transform="translate(1.5 2.5)" fill="rgba(0,0,0,0.45)" />
          <path d={rightFacet} fill="url(#ac-right)" />
          <path d={leftFacet} fill="url(#ac-left)" />
          <path
            d={`M${half} 0 L${CURSOR_W - 0.6} ${CURSOR_H - 0.6} L${half} ${CURSOR_H * 0.74} L0.6 ${
              CURSOR_H - 0.6
            } Z`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1"
            strokeLinejoin="miter"
            strokeMiterlimit="10"
          />
          <path
            d={`M${half} 1 L${half} ${CURSOR_H * 0.74}`}
            stroke="#ffffff"
            strokeOpacity="0.9"
            strokeWidth="0.8"
          />
        </svg>
      </div>
    </div>
  );
}
