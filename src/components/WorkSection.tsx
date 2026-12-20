import { useEffect, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { WORK_VIDEOS, type ShowcaseVideo } from '../data/content';
import { CrayonHighlight } from './CrayonHighlight';
import { CtaButton } from './CtaButton';
import { VideoThumb } from './YouTubeEmbed';

const CONFETTI_COLORS = ['#2266ff', '#ffffff', '#ffd400', '#ff2a6d', '#05d9e8', '#7a5cff'];

interface ConfettiPiece {
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
  vr: number;
  sw: number;
  sh: number;
  flip: number;
  vf: number;
  c: string;
}

function ConfettiCanvas({ count = 70 }: { count?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let raf = 0;
    let running = false;
    let lastNow = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const makePiece = (y?: number): ConfettiPiece => ({
      x: Math.random() * width,
      y: y ?? Math.random() * height,
      vy: 30 + Math.random() * 50,
      vx: -12 + Math.random() * 24,
      r: Math.random() * Math.PI,
      vr: -3 + Math.random() * 6,
      sw: 4 + Math.random() * 5,
      sh: 7 + Math.random() * 7,
      flip: Math.random() * Math.PI,
      vf: 3 + Math.random() * 5,
      c: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
    });

    const falling: ConfettiPiece[] = Array.from({ length: count }, () => makePiece());
    const bursts: ConfettiPiece[] = [];

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of falling.concat(bursts)) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(1, Math.cos(p.flip));
        ctx.fillStyle = p.c;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(-p.sw / 2, -p.sh / 2, p.sw, p.sh);
        ctx.restore();
      }
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - (lastNow || now)) / 1000);
      lastNow = now;
      for (const p of falling) {
        p.y += p.vy * dt;
        p.x += p.vx * dt + Math.sin(p.flip) * 0.3;
        p.r += p.vr * dt;
        p.flip += p.vf * dt;
        if (p.y > height + 12) Object.assign(p, makePiece(-12));
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.vy += 520 * dt;
        b.vx *= 0.985;
        b.y += b.vy * dt;
        b.x += b.vx * dt;
        b.r += b.vr * dt;
        b.flip += b.vf * dt;
        if (b.y > height + 20) bursts.splice(i, 1);
      }
      draw();
      if (running) raf = requestAnimationFrame(step);
    };

    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      for (let i = 0; i < 46; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const speed = 220 + Math.random() * 320;
        bursts.push({
          ...makePiece(y),
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
        });
      }
      if (reduced) draw();
    };

    parent.addEventListener('pointerdown', onDown);
    if (reduced) {
      draw();
      return () => {
        parent.removeEventListener('pointerdown', onDown);
      };
    }

    const io = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      cancelAnimationFrame(raf);
      lastNow = 0;
      if (running) raf = requestAnimationFrame(step);
    });
    io.observe(parent);

    const ro = new ResizeObserver(() => {
      resize();
      if (!running) draw();
    });
    ro.observe(parent);

    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      parent.removeEventListener('pointerdown', onDown);
    };
  }, [count]);

  return <canvas ref={canvasRef} className="confetti-cv" aria-hidden="true" />;
}

/** A creator's real message, shown as a card. */
function QuoteCard({ video, inline = false }: { video: ShowcaseVideo; inline?: boolean }) {
  return (
    <figure className={`vs-quote${inline ? ' vs-quote-inline' : ''}`}>
      {video.avatar && (
        <img src={video.avatar} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="vs-quote-pfp" />
      )}
      <div>
        <figcaption className="vs-quote-name">{video.client}</figcaption>
        <blockquote className="vs-quote-text">{video.proof?.quote}</blockquote>
      </div>
    </figure>
  );
}

const ROW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function WorkRow({ video, index }: { video: ShowcaseVideo; index: number }) {
  const reduced = useReducedMotion();
  const isFullProof = Boolean(video.proof && !video.proof.inline);
  const proofSources = (
    video.proof ? (Array.isArray(video.proof.src) ? video.proof.src : [video.proof.src]) : []
  ).filter((x): x is string => Boolean(x));
  const proofAlts = video.proof
    ? Array.isArray(video.proof.alt)
      ? video.proof.alt
      : [video.proof.alt]
    : [];

  return (
    <motion.article
      className="vs-row"
      initial={reduced ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, delay: index * 0.06, ease: ROW_EASE }}
    >
      <div className="vs-media">
        <VideoThumb video={video} />
      </div>

      {isFullProof ? (
        <div className="vs-info vs-proof">
          {(video.views || video.outlier) && (
            <div className="vs-proof-stat">
              {video.views && (
                <span className="vs-views">
                  <span className="vs-views-n">{video.views}</span>
                  <span className="vs-views-l">views</span>
                </span>
              )}
              {video.outlier && <span className="outlier-tag">↗ {video.outlier.replace(/x$/i, '×')} outlier</span>}
            </div>
          )}
          {proofSources.length > 0 ? (
            <div className="vs-proof-stack">
              {proofSources.map((src, idx) => (
                <img
                  key={src}
                  src={src}
                  alt={proofAlts[idx] || ''}
                  loading="lazy"
                  decoding="async"
                  className="vs-proof-img"
                />
              ))}
            </div>
          ) : video.proof?.quote ? (
            <QuoteCard video={video} />
          ) : null}
        </div>
      ) : (
        <div className="vs-info">
          <div className="vs-top">
            <div className="vs-id">
              <h3 className="vs-title">{video.title}</h3>
              {!video.proof?.inline && (
                <div className="vs-chan">
                  {video.avatar && (
                    <img src={video.avatar} referrerPolicy="no-referrer" alt="" loading="lazy" decoding="async" className="pfp" />
                  )}
                  <span className="vs-chan-text">
                    <span className="vs-chan-name">{video.client}</span>
                    {video.subs && (
                      <span className="vs-chan-subs">{video.subs} subscribers</span>
                    )}
                  </span>
                </div>
              )}
            </div>
            {video.views && (
              <div className="vs-stat">
                <div className="vs-views">
                  <span className="vs-views-n">{video.views}</span>
                  <span className="vs-views-l">views</span>
                </div>
                {video.outlier && <span className="outlier-tag">↗ {video.outlier.replace(/x$/i, '×')} outlier</span>}
              </div>
            )}
          </div>
          {video.proof?.inline && video.proof.quote && <QuoteCard video={video} inline />}
          {video.proof?.inline && typeof video.proof.src === 'string' && (
            <img
              src={video.proof.src}
              alt={typeof video.proof.alt === 'string' ? video.proof.alt : ''}
              loading="lazy"
              decoding="async"
              className="vs-proof-img vs-proof-inline"
            />
          )}
        </div>
      )}
    </motion.article>
  );
}

export function WorkSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const inView = useInView(headRef, { once: true, margin: '-80px' });

  return (
    <section id="work" className="px-6 relative z-10 scroll-mt-24 vs-section">
      <div className="relative">
        <motion.div
          ref={headRef}
          className="text-center vs-head px-6"
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className="font-bold text-4xl md:text-5xl text-secondary">
            Videos I&apos;ve <CrayonHighlight>worked</CrayonHighlight> on
          </h2>
        </motion.div>

        <div className="bp vs-list page-w mx-auto">
          {WORK_VIDEOS.map((video, idx) => (
            <WorkRow key={video.id} video={video} index={idx} />
          ))}
        </div>

        <div className="text-center vs-cta">
          <CtaButton />
        </div>
      </div>
    </section>
  );
}
