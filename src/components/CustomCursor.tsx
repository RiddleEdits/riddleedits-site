import { useEffect, useRef } from 'react';

/**
 * A small dot that sits on the pointer and a ring that trails it.
 * Over links and buttons the ring grows and fills with blue; pressing squeezes it.
 * Only on mouse/trackpad screens. Over YouTube players the normal cursor comes back.
 */
export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    root.classList.add('cc-on');

    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let raf = 0;
    let shown = false;

    const tick = () => {
      const k = reduced ? 1 : 0.2;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      raf = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.1 ? requestAnimationFrame(tick) : 0;
    };

    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      root.classList.toggle('cc-shown', on);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!shown) {
        pos.x = target.x;
        pos.y = target.y;
      }
      dot.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      show(true);
      const hit = (e.target as Element | null)?.closest?.('a, button, [role="button"], [role="tab"], summary, input, textarea, select');
      root.classList.toggle('cc-hover', Boolean(hit));
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const down = () => root.classList.add('cc-down');
    const up = () => root.classList.remove('cc-down');
    const leave = () => show(false);

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    document.addEventListener('mouseleave', leave);
    window.addEventListener('blur', leave);

    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove('cc-on', 'cc-shown', 'cc-hover', 'cc-down');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.removeEventListener('mouseleave', leave);
      window.removeEventListener('blur', leave);
    };
  }, []);

  return (
    <div className="cc-root" aria-hidden="true">
      <div ref={ringRef} className="cc-ring">
        <span />
      </div>
      <div ref={dotRef} className="cc-dot">
        <span />
      </div>
    </div>
  );
}
