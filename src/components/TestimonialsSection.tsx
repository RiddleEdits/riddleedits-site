import { useEffect, useRef } from 'react';
import { motion, MotionConfig, useInView } from 'motion/react';
import { TESTIMONIALS, type TestimonialItem } from '../data/content';
import { handleTiltLeave, handleTiltMove } from '../utils/tilt';
import { CrayonHighlight } from './CrayonHighlight';

function mountTileFloor(section: HTMLElement, canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = 0;
  let height = 0;
  let dpr = 1;
  let mx = 0;
  let my = 0;
  let raf = 0;
  let glow = 0;
  let targetGlow = 0;

  const draw = () => {
    raf = 0;
    if (glow !== targetGlow) {
      glow += (targetGlow - glow) * 0.12;
      if (Math.abs(targetGlow - glow) < 0.005) {
        glow = targetGlow;
      } else {
        raf = requestAnimationFrame(draw);
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgb(58,58,62)';
    ctx.fillRect(0, 0, width, height);

    const maxDist = Math.max(width, height) * 0.55;
    for (let y = 0; y < height; y += 110) {
      for (let x = 0; x < width; x += 110) {
        const cx = x + 55;
        const cy = y + 55;
        const dx = mx - cx;
        const dy = my - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const lit = Math.max(0, 1 - dist / maxDist) * glow;
        const base = 10 + 26 * lit * lit;
        const hi = base + 40 * lit * lit;
        const lo = Math.max(6, base - 8);
        const nx = dx / dist;
        const ny = dy / dist;
        const grad = ctx.createLinearGradient(
          cx - nx * 55,
          cy - ny * 55,
          cx + nx * 55,
          cy + ny * 55,
        );
        grad.addColorStop(0, `rgb(${lo},${lo},${lo + 2})`);
        grad.addColorStop(1, `rgb(${hi},${hi},${hi + 3})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x + 1, y + 1, 109, 109);
      }
    }
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = section.clientWidth;
    height = section.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    if (!mx) {
      mx = width * 0.5;
      my = height * 0.45;
    }
    draw();
  };

  const onMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    mx = (e.clientX - rect.left) * (width / (rect.width || width));
    my = (e.clientY - rect.top) * (height / (rect.height || height));
    targetGlow = 1;
    if (!raf) raf = requestAnimationFrame(draw);
  };

  const onLeave = () => {
    targetGlow = 0;
    if (!raf) raf = requestAnimationFrame(draw);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(section);
  section.addEventListener('pointermove', onMove, { passive: true });
  section.addEventListener('pointerleave', onLeave);
  resize();

  return () => {
    ro.disconnect();
    section.removeEventListener('pointermove', onMove);
    section.removeEventListener('pointerleave', onLeave);
    cancelAnimationFrame(raf);
  };
}

function VerifiedBadge() {
  return (
    <svg className="w-3.5 h-3.5 text-accent flex-shrink-0" viewBox="0 0 22 22" fill="currentColor">
      <path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.855-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.69-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.636.433 1.221.878 1.69.47.446 1.055.752 1.69.883.635.13 1.294.083 1.902-.141.27.587.7 1.086 1.24 1.44s1.167.551 1.813.568c.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.223 1.26.27 1.897.14.634-.131 1.217-.437 1.687-.883.445-.468.751-1.053.882-1.687.13-.634.083-1.291-.14-1.899.586-.274 1.084-.705 1.438-1.246.355-.54.553-1.17.57-1.817zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z" />
    </svg>
  );
}

const TILE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function AuthorHeader({ t }: { t: TestimonialItem }) {
  return (
    <div className="flex items-center gap-3">
      <img
        src={t.avatar} referrerPolicy="no-referrer"
        alt=""
        loading="lazy"
        decoding="async"
        className="pfp w-12 h-12 object-cover flex-shrink-0"
      />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-semibold text-white text-base leading-tight truncate">
            {t.name}
          </span>
          {t.verified && <VerifiedBadge />}
        </div>
        {t.subs && (
          <span className="block text-xs leading-tight text-white/50 mt-0.5">
            {t.subs} subscribers
          </span>
        )}
      </div>
    </div>
  );
}

function TestimonialCard({
  testimonial,
  index,
}: {
  testimonial: TestimonialItem;
  index: number;
}) {
  return (
    <motion.div
      className="testimonial-card press metal-cell no-emoji"
      data-tilt="5"
      onMouseMove={handleTiltMove}
      onMouseLeave={handleTiltLeave}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.8, ease: TILE_EASE, delay: index * 0.08 }}
    >
      <div className="press-face metal-card testimonial-tile">
        <div className="press-light" aria-hidden="true" />
        <AuthorHeader t={testimonial} />
        <p className="mt-5 text-lg md:text-xl font-medium leading-snug text-white/90">
          <span aria-hidden="true" className="text-white/35">
            “
          </span>
          {testimonial.quote}
          <span aria-hidden="true" className="text-white/35">
            ”
          </span>
        </p>
      </div>
    </motion.div>
  );
}

export function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const inView = useInView(headRef, { once: true, margin: '-80px' });

  useEffect(() => {
    if (!sectionRef.current || !canvasRef.current) return;
    return mountTileFloor(sectionRef.current, canvasRef.current);
  }, []);

  const textTestimonials = TESTIMONIALS.filter((t) => !t.video);

  return (
    <MotionConfig reducedMotion="user">
      <section ref={sectionRef} id="testimonials" className="py-24 px-6 relative z-10 scroll-mt-24">
        <canvas ref={canvasRef} className="tile-floor" aria-hidden="true" />
        <div className="page-w mx-auto">
          <motion.div
            ref={headRef}
            className="text-center mb-14"
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <h2 className="font-bold text-4xl md:text-5xl text-secondary">
              Hear it from the <CrayonHighlight>creators</CrayonHighlight>
            </h2>
          </motion.div>

          <div>
            <div className={`bp testimonial-row${textTestimonials.length === 1 ? ' is-single' : ''}`}>
              {textTestimonials.map((testimonial, idx) => (
                <TestimonialCard key={testimonial.name} testimonial={testimonial} index={idx} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
