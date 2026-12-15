import type React from 'react';
import { useEffect, useRef } from 'react';

const MARKER_PATHS = [
  'M8 17 C 120 14, 250 15, 392 12',
  'M386 29 C 260 31, 140 29, 14 32',
  'M10 46 C 130 44, 260 46, 388 42',
];

export function MarkerHighlight({
  children,
  delay = 1.1,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <span className="mk-wrap">
      <span className="mk-text">{children}</span>
      <svg className="mk" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <filter id="mk-tex" filterUnits="userSpaceOnUse" x="-10" y="-10" width="420" height="80">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.04 0.5"
              numOctaves={2}
              seed={11}
              result="n"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="n"
              scale={4}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <g filter="url(#mk-tex)">
          {MARKER_PATHS.map((d, idx) => (
            <path
              key={idx}
              className="mk-s"
              pathLength={1}
              d={d}
              style={{ animationDelay: `${delay + idx * 0.32}s` }}
            />
          ))}
        </g>
      </svg>
    </span>
  );
}

export function CrayonHighlight({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('is-in');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className="hl-wrap">
      <span className="hl-blue">{children}</span>
      <svg className="crayon" viewBox="0 0 320 28" preserveAspectRatio="none" aria-hidden="true">
        <path className="cr cr1" pathLength={1} d="M6 17 C 60 11, 120 13, 170 12 S 270 9, 314 13" />
        <path className="cr cr2" pathLength={1} d="M18 21 C 80 16, 150 18, 210 16 S 290 15, 306 18" />
      </svg>
    </span>
  );
}

export function CrayonFilterDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <filter id="crayon-tex" x="-5%" y="-40%" width="110%" height="180%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves={2}
            seed={7}
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale={3.2}
            xChannelSelector="R"
            yChannelSelector="G"
            result="d"
          />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="2.4"
            numOctaves={1}
            seed={3}
            result="g"
          />
          <feColorMatrix
            in="g"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75"
            result="grain"
          />
          <feComposite in="d" in2="grain" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}
