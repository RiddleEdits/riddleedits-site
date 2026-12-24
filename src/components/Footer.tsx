import { useEffect, useRef } from 'react';
import { FOOTER_CONTENT } from '../data/content';
import { SOCIALS } from '../data/extras';
import { CrayonHighlight } from './CrayonHighlight';
import { CtaButton } from './CtaButton';

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = headingRef.current;
    if (!el) return;

    const fitLines = () => {
      const w = el.clientWidth;
      if (!w) return;
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      el.querySelectorAll<HTMLElement>('.fs-line').forEach((line) => {
        const cs = getComputedStyle(line);
        ctx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
        const m = ctx.measureText((line.textContent || '').toUpperCase());
        const bboxW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
        if (!bboxW) return;
        const size = (100 * w) / bboxW;
        line.style.fontSize = size + 'px';
        line.style.marginLeft = (m.actualBoundingBoxLeft * size) / 100 + 'px';
      });
    };

    fitLines();
    document.fonts?.ready.then(fitLines);
    const ro = new ResizeObserver(fitLines);
    ro.observe(el);

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('in');
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        el.classList.add('in');
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    io.observe(el);

    return () => {
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const line1 = FOOTER_CONTENT.heading.line1.replace(/\.$/, '').replace("'", '’');
  const match = FOOTER_CONTENT.heading.line2.replace(/\.$/, '').match(/^(.*?)([?!]?)$/);
  const line2 = match ? match[1] + match[2] : FOOTER_CONTENT.heading.line2;

  return (
    <footer ref={footerRef} className="relative pt-12 pb-10 px-6 overflow-hidden z-10">
      <div className="page-w mx-auto relative">
        <div className="footer-a">
          <h2
            ref={headingRef}
            className="footer-a-h"
            aria-label={`${FOOTER_CONTENT.heading.line1} ${FOOTER_CONTENT.heading.line2}`}
          >
            <span aria-hidden="true">{line1}</span>
            <span aria-hidden="true">
              <span className="hl-accent">{line2}</span>
            </span>
          </h2>
          <CtaButton />
        </div>
        <div className="ft-row">
          <span>© {new Date().getFullYear()} RiddleEdits</span>
          <ul>
            {SOCIALS.map((s) => (
              <li key={s.name}>
                <a href={s.href} {...(s.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{s.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
