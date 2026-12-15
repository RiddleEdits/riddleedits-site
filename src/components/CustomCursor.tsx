import { useEffect, useRef } from 'react';

/**
 * A clean arrow cursor used across the whole page. It sits exactly on the pointer (no lag),
 * grows a touch over links and buttons, and squeezes when pressed.
 * Mouse/trackpad only. Inside YouTube players the system cursor takes over.
 */
export function CustomCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const root = document.documentElement;
    root.classList.add('cc-on');

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      root.classList.add('cc-shown');
      const hit = (e.target as Element | null)?.closest?.(
        'a, button, [role="button"], [role="tab"], summary, input, textarea, select, label'
      );
      root.classList.toggle('cc-hover', Boolean(hit));
    };
    const down = () => root.classList.add('cc-down');
    const up = () => root.classList.remove('cc-down');
    const hide = () => root.classList.remove('cc-shown');

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    document.addEventListener('mouseleave', hide);
    window.addEventListener('blur', hide);
    return () => {
      root.classList.remove('cc-on', 'cc-shown', 'cc-hover', 'cc-down');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.removeEventListener('mouseleave', hide);
      window.removeEventListener('blur', hide);
    };
  }, []);

  return (
    <div className="cc-root" aria-hidden="true">
      <div ref={ref} className="cc-arrow">
        <svg width="22" height="26" viewBox="0 0 22 26">
          <path
            d="M2 1.6 L2 21.4 L7.3 16.6 L10.6 24.2 L14.1 22.7 L10.8 15.2 L17.9 15.2 Z"
            fill="#fff"
            stroke="#0b0b0b"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
