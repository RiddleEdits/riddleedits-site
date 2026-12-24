import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { STEPS } from '../data/extras';
import { CrayonHighlight } from './CrayonHighlight';

function TalkArt() {
  return (
    <div className="pr-cal">
      {Array.from({ length: 21 }, (_, i) => <i key={i} className={i === 11 ? 'is-day' : undefined} />)}
      <svg className="pr-hand" width="22" height="26" viewBox="0 0 22 26" aria-hidden="true">
        <path d="M2 1.6 L2 21.4 L7.3 16.6 L10.6 24.2 L14.1 22.7 L10.8 15.2 L17.9 15.2 Z" fill="#0b0b0b" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function SendArt() {
  return (
    <div className="pr-files">
      {['gameplay.mp4', 'facecam.mp4', 'edits I like'].map((f, i) => (
        <span key={f} style={{ transitionDelay: `${i * 0.14}s` }}>
          <b>{f}</b>
          <i><u style={{ transitionDelay: `${0.25 + i * 0.2}s` }} /></i>
        </span>
      ))}
    </div>
  );
}

function PostArt() {
  return (
    <div className="pr-out">
      <div className="pr-thumb">
        <img src={`${import.meta.env.BASE_URL}edit/chest.jpg`} alt="" loading="lazy" decoding="async" />
        <svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength={1} d="M5 12.8l4.4 4.4L19 7.4" /></svg>
      </div>
      <span className="pr-bar"><u /></span>
      <b>final.mp4</b>
    </div>
  );
}

const ART = { talk: TalkArt, send: SendArt, post: PostArt };

/** Three steps on one timeline. The playhead moves as you scroll and switches each step on as it passes. */
export function ProcessSection() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(-1);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.82', 'end 0.7'] });
  const run = useTransform(scrollYProgress, [0, 1], [0, 1], { clamp: true });
  const at = useTransform(run, (v) => `${v * 100}%`);

  useMotionValueEvent(run, 'change', (v) => {
    const s = v >= 0.68 ? 2 : v >= 0.36 ? 1 : v >= 0.06 ? 0 : -1;
    setStep((old) => (s === old ? old : s));
  });
  const lit = (i: number) => reduced || i <= step;

  return (
    <section id="process" className="px-6 relative z-10 scroll-mt-24 vs-section">
      <div className="text-center vs-head px-6">
        <h2 className="font-bold text-4xl md:text-5xl text-secondary">
          Raw footage in, <CrayonHighlight>banger</CrayonHighlight> out
        </h2>
      </div>
      <div className="pr" ref={ref}>
        <div className="pr-line" aria-hidden="true">
          <motion.i style={{ '--p': reduced ? '100%' : at } as never} />
          <motion.span style={{ '--p': reduced ? '100%' : at } as never} />
        </div>
        <ol className="pr-steps">
          {STEPS.map((s, i) => {
            const Art = ART[s.id];
            return (
              <li key={s.id} className={lit(i) ? 'on' : undefined}>
                <div className="pr-art" aria-hidden="true"><Art /></div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
