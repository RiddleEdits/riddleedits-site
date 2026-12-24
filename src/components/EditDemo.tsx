import { useCallback, useEffect, useRef, useState } from 'react';
import type { EditScene } from '../edit/scene';
import { CUES, createSynth, isGame, type Synth } from '../edit/sound';
import { CAPTIONS, clipAt, EDITED, RAW } from '../edit/story';
import { PERF_TIER } from '../utils/perf';
import { CrayonHighlight } from './CrayonHighlight';

const STILL = PERF_TIER === 'static';

function CaptionText({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span key={i} className={/^\*|\*$/.test(w) ? 'ed-hot' : undefined} style={{ animationDelay: `${i * 0.06}s` }}>
          {w.replaceAll('*', '')}
        </span>
      ))}
    </>
  );
}

/** One clip, two versions. The switch picks which one plays, with sound. */
export function EditDemo() {
  const [edited, setEdited] = useState(false);
  const [playing, setPlaying] = useState(!STILL);
  const [sound, setSound] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [caption, setCaption] = useState<{ key: string; text: string } | null>(null);

  const screenRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const calloutRef = useRef<HTMLDivElement>(null);
  const eng = useRef({
    edited: false,
    t: 0,
    playing: !STILL,
    sound: false,
    /** The visitor muted it on purpose, so the switch must not turn sound back on */
    muted: false,
    coin: 0,
    scene: null as EditScene | null,
    synth: null as Synth | null,
  });

  const setSoundTo = useCallback((on: boolean) => {
    const e = eng.current;
    e.sound = on;
    if (on) {
      e.synth ??= createSynth();
      e.synth?.wake();
    }
    setSound(on);
  }, []);

  const setPlayingTo = useCallback((on: boolean) => {
    eng.current.playing = on;
    setPlaying(on);
  }, []);

  /** Browsers only allow sound after a click, and this is that click. */
  const pick = (on: boolean) => {
    const e = eng.current;
    e.edited = on;
    e.t = 0;
    setEdited(on);
    setPlayingTo(true);
    if (!e.muted) setSoundTo(true);
    if (on && !STILL) {
      screenRef.current?.animate(
        [{ transform: 'scale(.955)' }, { transform: 'scale(1.014)', offset: 0.55 }, { transform: 'none' }],
        { duration: 460, easing: 'cubic-bezier(.2,.8,.3,1)' },
      );
    }
  };

  /* load the clip only when it is about to be seen, run it only while it is */
  useEffect(() => {
    const screen = screenRef.current;
    const canvas = canvasRef.current;
    if (!screen || !canvas) return;
    const e = eng.current;
    let raf = 0;
    let last = 0;
    let near = false;
    let shown = '';
    let gone = false;

    const size = () => {
      const w = screen.clientWidth;
      const h = screen.clientHeight;
      if (!w || !h || !e.scene) return;
      const zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--uz')) || 1;
      e.scene.resize(w, h, Math.min((window.devicePixelRatio || 1) * zoom, PERF_TIER === 'high' ? 1.5 : 1));
    };

    const cues = (from: number, to: number) => {
      const s = e.synth;
      if (!s || !e.sound) return;
      const c = clipAt((e.edited ? EDITED : RAW).clips, to);
      const a = Math.max(from, c.at) - c.at + c.a;
      const b = to - c.at + c.a;
      CUES.forEach((q, i) => {
        if (q.clip === c.id && q.t >= a && q.t < b && (e.edited || isGame(q.cue))) s.play(q.cue, q.cue === 'coin' ? e.coin++ : i);
      });
      if (!e.edited) return;
      if (from < c.at) s.play('whoosh');
      // the beat, with a breath before the chest opens
      if (b > 12.55 && b < 13.05) return;
      const n = Math.floor(to * 4);
      if (n !== Math.floor(from * 4)) {
        s.play('hat');
        if (n % 2 === 0) s.play('kick');
        if (n % 4 === 2) s.play('clap');
      }
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const cut = e.edited ? EDITED : RAW;

      if (e.playing) {
        const from = e.t;
        e.t += dt;
        if (e.t >= cut.total) e.t = 0;
        else cues(from, e.t);
      }
      e.synth?.level(e.playing && e.sound);

      const c = clipAt(cut.clips, e.t);
      const local = e.t - c.at;
      const src = c.a + local;
      if (e.scene) {
        e.scene.render({ src, clip: c.id, local, edited: e.edited, now: now / 1000 });
        const pin = e.scene.callout();
        const el = calloutRef.current;
        if (el) {
          el.classList.toggle('on', pin.show && e.edited);
          if (pin.show) {
            el.style.left = `${pin.x * 100}%`;
            el.style.top = `${pin.y * 100}%`;
          }
        }
      }

      const cap = e.edited ? CAPTIONS.find((k) => k.clip === c.id && src >= k.a && src < k.b) : undefined;
      const key = cap ? `${cap.clip}${cap.a}` : '';
      if (key !== shown) {
        shown = key;
        setCaption(cap ? { key, text: cap.text } : null);
        if (cap && e.playing && e.sound) e.synth?.play('pop');
      }
    };

    const go = () => {
      if (!raf && near && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(draw);
      }
    };
    const halt = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      e.synth?.level(false);
    };

    const loader = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting) return;
        loader.disconnect();
        import('../edit/scene')
          .then(({ createEditScene }) => {
            if (gone) return;
            e.scene = createEditScene(canvas, PERF_TIER === 'high' ? 'high' : 'low');
            size();
            setReady(true);
          })
          .catch(() => setFailed(true));
      },
      { rootMargin: '700px 0px' },
    );
    loader.observe(screen);

    const watcher = new IntersectionObserver(
      ([en]) => {
        near = en.isIntersecting;
        if (near) go();
        else halt();
      },
      { threshold: 0.25 },
    );
    watcher.observe(screen);
    const onHide = () => (document.hidden ? halt() : go());
    document.addEventListener('visibilitychange', onHide);
    const ro = new ResizeObserver(size);
    ro.observe(screen);

    return () => {
      gone = true;
      halt();
      loader.disconnect();
      watcher.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onHide);
      e.scene?.dispose();
      e.scene = null;
      e.synth?.dispose();
      e.synth = null;
    };
  }, []);

  return (
    <section id="edit" className="px-6 relative z-10 scroll-mt-24 vs-section ed-sec">
      <div className="text-center vs-head px-6">
        <h2 className="font-bold text-4xl md:text-5xl text-secondary">
          See what the <CrayonHighlight>edit</CrayonHighlight> does
        </h2>
      </div>

      <div className="ed">
        <div className={`ed-seg${edited ? ' is-edited' : ''}`} role="group" aria-label="Version">
          <i aria-hidden="true" />
          <button type="button" aria-pressed={!edited} onClick={() => pick(false)}>Raw</button>
          <button type="button" aria-pressed={edited} onClick={() => pick(true)}>Edited</button>
        </div>

        <div className="ed-screen" ref={screenRef}>
          <img className="ed-poster" src={`${import.meta.env.BASE_URL}edit-poster.jpg`} alt="" loading="lazy" decoding="async" />
          <canvas
            ref={canvasRef}
            className={ready ? 'in' : undefined}
            role="img"
            aria-label="A blocky character runs over a falling bridge, jumps across lava and opens a chest"
            onClick={() => setPlayingTo(!playing)}
          />
          <div className="ed-call" ref={calloutRef} aria-hidden="true">
            <svg viewBox="0 0 200 160">
              <path pathLength={1} d="M62 42C108 16 176 34 178 82c2 46-66 62-112 44-44-18-44-66-4-86" />
              <path pathLength={1} d="M4 6l42 34M46 40l-5-20M46 40l-21-4" />
            </svg>
          </div>
          {caption && (
            <div className="ed-cap" key={caption.key} aria-hidden="true">
              <CaptionText text={caption.text} />
            </div>
          )}
          {failed && <p className="ed-fail">This video needs WebGL, which is off in this browser.</p>}

          <button type="button" className="ed-btn is-play" onClick={() => setPlayingTo(!playing)} aria-label={playing ? 'Pause' : 'Play'}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              {playing ? <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /> : <path d="M4 1.8v12.4L14 8z" />}
            </svg>
          </button>
          <button
            type="button"
            className="ed-btn is-sound"
            aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
            onClick={() => {
              eng.current.muted = sound;
              setSoundTo(!sound);
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 6.8h2.6L9 3.6v10.8L5.1 11.2H2.5z" fill="currentColor" />
              {sound ? <path d="M11.7 6.4a3.8 3.8 0 010 5.2M13.9 4.3a6.8 6.8 0 010 9.4" /> : <path d="M12.2 7l4 4M16.2 7l-4 4" />}
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
