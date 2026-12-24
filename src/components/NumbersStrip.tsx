import { useEffect, useRef, useState } from 'react';
import { NUMBERS } from '../data/extras';

/** One digit that rolls into place like an old counter. */
function Roll({ digit, order, on }: { digit: number; order: number; on: boolean }) {
  const stop = 10 + digit;
  return (
    <span className="nm-roll">
      <i className="nm-size">{digit}</i>
      <span
        className="nm-reel"
        style={{ transform: `translateY(${on ? -stop : 0}em)`, transitionDelay: `${order * 0.09}s`, transitionDuration: `${1.3 + order * 0.12}s` }}
      >
        {Array.from({ length: stop + 1 }, (_, i) => <i key={i}>{i % 10}</i>)}
      </span>
    </span>
  );
}

export function NumbersStrip() {
  const ref = useRef<HTMLDListElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="numbers" className="px-6 relative z-10" aria-label="In numbers">
      <dl className="nm" ref={ref}>
        {NUMBERS.map((n) => (
          <div key={n.label} className="nm-cell">
            <dt>{n.label}</dt>
            <dd>
              <span className="sr-only">{n.value}</span>
              <span aria-hidden="true" className="nm-val">
                {[...n.value].map((ch, i) =>
                  /\d/.test(ch)
                    ? <Roll key={i} digit={Number(ch)} order={i} on={on} />
                    : <span key={i} className={ch === '–' ? undefined : 'nm-sign'}>{ch}</span>,
                )}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
