import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';

const PARTS = [
  { id: 'clients', name: 'Creators' },
  { id: 'work', name: 'Work' },
  { id: 'edit', name: 'The edit' },
  { id: 'testimonials', name: 'Reviews' },
  { id: 'more-videos', name: 'More videos' },
  { id: 'process', name: 'How it works' },
];

/**
 * The page as a video timeline: every section is a clip, the playhead is where you are.
 * It rests as a slim strip and opens when you point at it. Click a clip to jump, or drag to scrub.
 * Mouse and trackpad screens only.
 */
export function SiteTimeline() {
  const barRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  const [active, setActive] = useState(0);
  const readRef = useRef<() => void>(() => {});
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  /** The playhead reads the page at this height, a bit above the middle of the screen */
  const eye = () => window.innerHeight * 0.4;
  /** Where each section starts, plus where the last one ends */
  const tops = () => {
    const y = window.scrollY;
    const list = PARTS.map((p) => (document.getElementById(p.id)?.getBoundingClientRect().top ?? 0) + y);
    list.push(document.documentElement.scrollHeight - window.innerHeight + eye());
    return list;
  };

  useEffect(() => {
    if (!window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const y = window.scrollY + eye();
      const t = tops();
      // step aside when the edit demo's own timeline is right where the strip sits
      const own = document.querySelector('.ed-tl')?.getBoundingClientRect();
      const line = window.innerHeight - 40;
      setShow(y > t[0] && !(own && own.top < line && own.bottom > line));
      let i = 0;
      while (i < PARTS.length - 1 && y >= t[i + 1] - 1) i++;
      setActive(i);
      const f = Math.min(1, Math.max(0, (y - t[i]) / Math.max(1, t[i + 1] - t[i])));
      const clip = barRef.current?.children[i] as HTMLElement | undefined;
      if (clip && headRef.current) headRef.current.style.transform = `translateX(${clip.offsetLeft + f * clip.offsetWidth}px)`;
    };
    const ask = () => {
      raf ||= requestAnimationFrame(read);
    };
    read();
    readRef.current = read;
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
    };
  }, []);

  const scrub = (clientX: number) => {
    const clips = [...(barRef.current?.children ?? [])].slice(0, PARTS.length) as HTMLElement[];
    const t = tops();
    let i = clips.findIndex((c) => clientX < c.getBoundingClientRect().right);
    if (i < 0) i = clips.length - 1;
    const r = clips[i].getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    window.scrollTo({ top: t[i] + f * (t[i + 1] - t[i]) - eye(), behavior: 'instant' });
  };

  /** Keep the playhead on its clip while the strip opens or closes */
  const follow = () => {
    const until = performance.now() + 420;
    const tick = () => {
      readRef.current();
      if (performance.now() < until) requestAnimationFrame(tick);
    };
    tick();
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    drag.current = { x: e.clientX, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) > 4) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.moved) scrub(e.clientX);
  };
  const up = () => {
    window.setTimeout(() => (drag.current = null), 0);
  };
  const jump = (i: number) => {
    if (drag.current?.moved) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: tops()[i] + 1, behavior: calm ? 'instant' : 'smooth' });
  };

  return (
    <nav className={`st${show ? ' on' : ''}`} aria-label="Sections" inert={!show} onPointerEnter={follow} onPointerLeave={follow} onFocus={follow} onBlur={follow}>
      <div className="st-bar" ref={barRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {PARTS.map((p, i) => (
          <button key={p.id} type="button" style={{ '--w': `${p.name.length * 7.7 + 30}px` } as CSSProperties} className={i === active ? 'on' : undefined} aria-current={i === active || undefined} onClick={() => jump(i)}>
            <span>{p.name}</span>
          </button>
        ))}
        <div className="st-head" ref={headRef} aria-hidden="true" />
      </div>
    </nav>
  );
}
