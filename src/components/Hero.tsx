import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { FEATURED_VIDEO, HERO_CONTENT, SHOWREEL_ID } from '../data/content';
import { PERF_TIER } from '../utils/perf';
import { MarkerHighlight } from './CrayonHighlight';
import { CtaButton } from './CtaButton';
import { FeaturedVideoCard } from './YouTubeEmbed';

type ZoomStyle = CSSStyleDeclaration & { zoom: string };

/** The showreel loops silently behind the hero, straight from YouTube. */
function BackgroundReel() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => setOn(true), 500);
    return () => window.clearTimeout(t);
  }, []);
  if (!on) return null;
  const id = SHOWREEL_ID;
  return (
    <div className="hero-video absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <iframe
        title=""
        tabIndex={-1}
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&fs=0`}
        allow="autoplay; encrypted-media"
        className="reel-bg absolute top-1/2 left-1/2 border-0"
      />
    </div>
  );
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState<number | null>(null);

  useEffect(() => {
    const updateZoom = () => {
      const sec = sectionRef.current;
      const stage = stageRef.current;
      if (!sec || !stage) return;

      const stageStyle = stage.style as ZoomStyle;
      stageStyle.zoom = '1';
      const cs = getComputedStyle(sec);
      const availH = window.innerHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const availW = sec.clientWidth - 32;
      const k = Math.min(availW / stage.offsetWidth, availH / stage.offsetHeight);
      const zoomVal = k > 0 ? k : 1;

      stageStyle.zoom = String(zoomVal);
      stage.style.setProperty('--hz', String(zoomVal));
      stage.style.setProperty('--hzi', String(k > 0 ? 1 / k : 1));

      const uz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--uz')) || 1;
      const targetCtaZoom = document.documentElement.classList.contains('uw') ? uz : 1;
      if (ctaRef.current) {
        (ctaRef.current.style as ZoomStyle).zoom = String(k > 0 ? targetCtaZoom / k : 1);
      }
      window.dispatchEvent(new Event('lm-resize'));
    };

    const syncAll = () => {
      updateZoom();
      const sec = sectionRef.current;
      const cta = ctaRef.current;
      if (!sec || !cta) return;
      const secRect = sec.getBoundingClientRect();
      const ctaRect = cta.getBoundingClientRect();
      setScrollTop((ctaRect.bottom + secRect.bottom) / 2 - secRect.top);
    };

    const timer = window.setTimeout(syncAll, 2400);
    syncAll();

    const ctaEl = ctaRef.current;
    ctaEl?.addEventListener('animationend', syncAll);

    const ro = new ResizeObserver(syncAll);
    if (sectionRef.current) ro.observe(sectionRef.current);
    window.addEventListener('resize', syncAll);

    return () => {
      ctaEl?.removeEventListener('animationend', syncAll);
      window.clearTimeout(timer);
      ro.disconnect();
      window.removeEventListener('resize', syncAll);
    };
  }, []);

  const line1Words = HERO_CONTENT.headline.line1.split(' ');
  const line2Words = HERO_CONTENT.headline.line2.split(' ');

  return (
    <section
      ref={sectionRef}
      data-hero="true"
      className="hero-sec relative flex items-center justify-center"
    >
      <img
        src={`https://i.ytimg.com/vi/${SHOWREEL_ID}/maxresdefault.jpg`}
        alt=""
        className="hero-video absolute inset-0 w-full h-full object-cover"
      />
      {PERF_TIER !== 'static' && <BackgroundReel />}

      <div className="hero-overlay absolute inset-0 bg-gradient-to-b from-dominant/90 via-dominant/70 to-dominant" />
      <div className="hidden" />
      <div className="hidden" />

      <div
        ref={stageRef}
        className="hero-stage relative z-10 text-center"
        style={{ perspective: '1000px' }}
      >
        <h1
          ref={headingRef}
          className="font-bold text-secondary leading-[0.95] tracking-tight mb-4"
          style={{ fontSize: 'clamp(3rem, 8vw, 7rem)', perspective: '800px' }}
        >
          {line1Words.map((word, idx) => (
            <span key={idx}>
              <span
                className="hero-word rise inline-block"
                style={{ animationDelay: `${idx * 0.03}s` }}
              >
                {word}
              </span>
              {idx < line1Words.length - 1 ? ' ' : ''}
            </span>
          ))}
          {HERO_CONTENT.stat && (
            <span className="stat-inline rise" style={{ animationDelay: '0.06s' }}>
              <MarkerHighlight>{HERO_CONTENT.stat.value} Views</MarkerHighlight>
            </span>
          )}
          <br />
          <span className="inline-block">
            {line2Words.map((word, idx) => (
              <span key={idx}>
                <span
                  className="hero-word hero-accent rise inline-block"
                  style={{ animationDelay: `${0.08 + idx * 0.03}s` }}
                >
                  {word}
                </span>
                {idx < line2Words.length - 1 ? ' ' : ''}
              </span>
            ))}
          </span>
        </h1>

        <p
          ref={subRef}
          style={{ animationDelay: '0.14s' }}
          className="rise hero-sub text-base md:text-lg text-secondary/55 max-w-md mx-auto font-normal"
        >
          {HERO_CONTENT.subheadline}
        </p>

        <div className="rise" style={{ animationDelay: '0.18s' }}>
          <FeaturedVideoCard video={FEATURED_VIDEO} />
        </div>

        <div ref={ctaRef} className="rise hero-cta" style={{ animationDelay: '0.24s' }}>
          <CtaButton />
        </div>
      </div>

      <motion.div
        className="hero-scroll"
        style={scrollTop != null ? { top: scrollTop } : undefined}
        aria-hidden="true"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="scroll-group"
        >
          <div className="scroll-pill">
            <motion.div
              className="scroll-dot"
              animate={{ y: [0, 14, 0], opacity: [1, 0.35, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
          <motion.span
            className="scroll-label"
            animate={{ opacity: [0.55, 1, 0.55] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            Scroll down
          </motion.span>
        </motion.div>
      </motion.div>
    </section>
  );
}
