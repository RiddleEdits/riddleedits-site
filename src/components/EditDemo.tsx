import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EditScene } from '../edit/scene';
import { CUES, createSynth, type Synth } from '../edit/sound';
import {
  CAPTIONS, clipAt, carryOver, FX, LAYERS, type LayerId, type Layers, MAX_LENGTH, placeClips, type PlacedClip, RAW_CLIPS, RAW_LAYERS, viewerLine,
} from '../edit/story';
import { PERF_TIER } from '../utils/perf';
import { CrayonHighlight } from './CrayonHighlight';

const POINTS = 90;
/** Seconds of dead air in the raw clip */
const DEAD = RAW_CLIPS.reduce((s, c) => s + (c.dead ? c.b - c.a : 0), 0);
const RAW_LINE = (() => {
  const { clips, total } = placeClips(RAW_LAYERS);
  return viewerLine(RAW_LAYERS, clips, total, POINTS);
})();
/** The order the demo builds itself in when it first scrolls into view. Sound waits for a click. */
const AUTO: { at: number; id: LayerId }[] = [
  { at: 2.6, id: 'cuts' },
  { at: 4.6, id: 'zooms' },
  { at: 6.6, id: 'effects' },
  { at: 8.4, id: 'captions' },
  { at: 10.2, id: 'hook' },
];

const pct = (t: number) => `${(t / MAX_LENGTH) * 100}%`;
const clock = (t: number) => `0:${String(Math.floor(t)).padStart(2, '0')}`;
const toPath = (pts: [number, number][]) =>
  pts.map(([t, v], i) => `${i ? 'L' : 'M'}${((t / MAX_LENGTH) * 1000).toFixed(1)} ${(6 + (1 - v) * 92).toFixed(2)}`).join('');
const thumb = (id: string) => `${import.meta.env.BASE_URL}edit/${id}.jpg`;

/** Bars for the audio track, taller where there is a sound cue. */
function bars(clip: PlacedClip): number[] {
  const n = Math.max(4, Math.round((clip.b - clip.a) * 9));
  const cues = CUES.filter((c) => c.clip === clip.id);
  return Array.from({ length: n }, (_, i) => {
    const t = clip.a + ((i + 0.5) / n) * (clip.b - clip.a);
    let v = 0.16 + Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.63 + clip.a)) * 0.22;
    for (const c of cues) {
      const big = c.cue === 'hit' || c.cue === 'open' ? 1 : c.cue === 'bigwhoosh' || c.cue === 'riser' ? 0.6 : 0.22;
      const d = t - c.t;
      if (d > -0.06) v += big * Math.exp(-Math.max(0, d) * 5);
    }
    return Math.min(1, v);
  });
}

function CaptionText({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => {
        const hot = w.startsWith('*') || w.endsWith('*');
        return (
          <span key={i} className={hot ? 'ed-hot' : undefined} style={{ animationDelay: `${i * 0.06}s` }}>
            {w.replaceAll('*', '')}
          </span>
        );
      })}
    </>
  );
}

interface Engine {
  layers: Layers;
  clips: PlacedClip[];
  total: number;
  t: number;
  fx: number;
  line: [number, number][];
  goal: [number, number][];
  playing: boolean;
  scrubbing: boolean;
  scene: EditScene | null;
  synth: Synth | null;
  auto: number | null;
  coin: number;
}

export function EditDemo() {
  const [layers, setLayers] = useState<Layers>(RAW_LAYERS);
  const [playing, setPlaying] = useState(PERF_TIER !== 'static');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [caption, setCaption] = useState<{ key: string; text: string } | null>(null);
  const [justOn, setJustOn] = useState<LayerId | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const fillRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const calloutRef = useRef<HTMLDivElement>(null);

  const eng = useRef<Engine>(null as unknown as Engine);
  if (!eng.current) {
    const { clips, total } = placeClips(RAW_LAYERS);
    eng.current = {
      layers: RAW_LAYERS, clips, total, t: 1.2, fx: 0, line: RAW_LINE.map((p) => [...p]), goal: RAW_LINE,
      playing: PERF_TIER !== 'static', scrubbing: false, scene: null, synth: null, auto: null, coin: 0,
    };
  }

  const apply = useCallback((next: Layers) => {
    const e = eng.current;
    const placed = placeClips(next);
    e.t = Math.min(carryOver(e.clips, placed.clips, e.t), placed.total - 0.01);
    e.layers = next;
    e.clips = placed.clips;
    e.total = placed.total;
    e.goal = viewerLine(next, placed.clips, placed.total, POINTS);
    if (next.sound) {
      e.synth ??= createSynth();
      e.synth?.wake();
    }
    setLayers(next);
  }, []);

  const flip = useCallback(
    (id: LayerId, byHand = true) => {
      const e = eng.current;
      if (byHand) e.auto = -1;
      const on = !e.layers[id];
      apply({ ...e.layers, [id]: on });
      setJustOn(on ? id : null);
    },
    [apply],
  );

  const setAll = useCallback(
    (on: boolean) => {
      const e = eng.current;
      e.auto = -1;
      setJustOn(null);
      apply(on
        ? { hook: true, cuts: true, zooms: true, captions: true, effects: true, sound: e.layers.sound }
        : RAW_LAYERS);
      e.t = 0;
    },
    [apply],
  );

  const toggle = useCallback(() => {
    const e = eng.current;
    e.playing = !e.playing;
    e.synth?.wake();
    setPlaying(e.playing);
  }, []);

  /* load the 3D clip only when it is about to be seen, run it only while it is */
  useEffect(() => {
    const root = rootRef.current;
    const screen = screenRef.current;
    const canvas = canvasRef.current;
    if (!root || !screen || !canvas) return;
    const e = eng.current;
    let raf = 0;
    let last = 0;
    let near = false;
    let seen = false;
    let shown = '';
    let gone = false;

    const size = () => {
      const w = screen.clientWidth;
      const h = screen.clientHeight;
      if (!w || !h || !e.scene) return;
      const zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--uz')) || 1;
      const cap = PERF_TIER === 'high' ? 1.75 : 1;
      e.scene.resize(w, h, Math.min((window.devicePixelRatio || 1) * zoom, cap));
    };

    const cues = (from: number, to: number) => {
      const s = e.synth;
      if (!s || !e.layers.sound) return;
      const c = clipAt(e.clips, to);
      const a = Math.max(from, c.at) - c.at + c.a;
      const b = to - c.at + c.a;
      CUES.forEach((q, i) => {
        if (q.clip === c.id && q.t >= a && q.t < b) s.play(q.cue, q.cue === 'coin' ? e.coin++ : i);
      });
      if (from < c.at && !c.hook && e.layers.cuts) s.play('whoosh');
      // the beat, with a breath before the chest opens
      if (b > 12.55 && b < 13.05) return;
      const p = Math.floor(from * 4);
      const n = Math.floor(to * 4);
      if (n !== p) {
        s.play('hat');
        if (n % 2 === 0) s.play('kick');
        if (n % 4 === 2) s.play('clap');
      }
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;

      if (e.auto !== null && e.auto >= 0) {
        const was = e.auto;
        e.auto += dt;
        const step = AUTO.find((s) => was < s.at && e.auto! >= s.at);
        if (step && !e.layers[step.id]) flip(step.id, false);
        if (e.auto > AUTO[AUTO.length - 1].at + 0.5) e.auto = -1;
      }

      if (e.playing && !e.scrubbing) {
        const from = e.t;
        e.t += dt;
        if (e.t >= e.total) e.t = 0;
        else cues(from, e.t);
      }
      e.synth?.level(e.playing && !e.scrubbing && e.layers.sound);

      const c = clipAt(e.clips, e.t);
      const local = e.t - c.at;
      const src = c.a + local;
      e.fx += ((e.layers.effects ? 1 : 0) - e.fx) * Math.min(1, dt * 9);
      if (e.scene) {
        e.scene.render({ src, clip: c.id, local, layers: e.layers, fx: e.fx < 0.004 ? 0 : e.fx, now: now / 1000 });
        const pin = e.scene.callout();
        const el = calloutRef.current;
        if (el) {
          el.classList.toggle('on', pin.show && e.layers.effects);
          if (pin.show) {
            el.style.left = `${pin.x * 100}%`;
            el.style.top = `${pin.y * 100}%`;
          }
        }
      }

      const cap = e.layers.captions ? CAPTIONS.find((k) => k.clip === c.id && src >= k.a && src < k.b) : undefined;
      const key = cap ? `${cap.clip}${cap.a}` : '';
      if (key !== shown) {
        shown = key;
        setCaption(cap ? { key, text: cap.text } : null);
        if (cap && e.playing && e.layers.sound) e.synth?.play('pop');
      }

      let moved = false;
      for (let i = 0; i < POINTS; i++) {
        for (const k of [0, 1] as const) {
          const d = e.goal[i][k] - e.line[i][k];
          if (Math.abs(d) > 0.0006) {
            e.line[i][k] += d * Math.min(1, dt * 7);
            moved = true;
          }
        }
      }
      if (moved && lineRef.current && fillRef.current) {
        const d = toPath(e.line);
        lineRef.current.setAttribute('d', d);
        fillRef.current.setAttribute('d', `${d}L${((e.line[POINTS - 1][0] / MAX_LENGTH) * 1000).toFixed(1)} 100L0 100Z`);
      }
      place();
    };

    const place = () => {
      const x = pct(e.t);
      if (headRef.current) headRef.current.style.left = x;
      if (dotRef.current) {
        const i = Math.min(POINTS - 1, Math.round((e.t / e.line[POINTS - 1][0]) * (POINTS - 1)));
        dotRef.current.style.left = x;
        dotRef.current.style.top = `${6 + (1 - e.line[i][1]) * 92}%`;
      }
      if (timeRef.current) timeRef.current.textContent = `${clock(e.t)} / ${clock(e.total)}`;
      trackRef.current?.setAttribute('aria-valuenow', e.t.toFixed(1));
      trackRef.current?.setAttribute('aria-valuemax', e.total.toFixed(1));
    };
    place();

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
    loader.observe(root);

    const watcher = new IntersectionObserver(
      ([en]) => {
        near = en.isIntersecting;
        if (near) go();
        else halt();
        if (en.intersectionRatio > 0.45 && !seen && PERF_TIER !== 'static') {
          seen = true;
          if (e.auto === null) e.auto = 0;
        }
      },
      { threshold: [0, 0.46] },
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
  }, [flip]);

  /* scrubbing */
  const seek = (clientX: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r) return;
    const e = eng.current;
    e.t = Math.min(e.total - 0.02, Math.max(0, ((clientX - r.left) / r.width) * MAX_LENGTH));
  };
  const onDown = (ev: PointerEvent<HTMLDivElement>) => {
    if (ev.button) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    eng.current.scrubbing = true;
    eng.current.auto = -1;
    seek(ev.clientX);
  };
  const onMove = (ev: PointerEvent<HTMLDivElement>) => eng.current.scrubbing && seek(ev.clientX);
  const onUp = () => {
    eng.current.scrubbing = false;
  };
  const onKey = (ev: KeyboardEvent<HTMLDivElement>) => {
    const e = eng.current;
    const d = ev.key === 'ArrowRight' ? 0.5 : ev.key === 'ArrowLeft' ? -0.5 : 0;
    if (!d) return;
    ev.preventDefault();
    e.auto = -1;
    e.t = Math.min(e.total - 0.02, Math.max(0, e.t + d));
  };

  const { clips, total } = useMemo(() => placeClips(layers), [layers]);
  const isRaw = !Object.values(layers).some(Boolean);
  const isDone = layers.hook && layers.cuts && layers.zooms && layers.captions && layers.effects;
  const onTrack = (clip: string, a: number, b: number) => {
    const c = clips.find((k) => k.id === clip)!;
    return { left: pct(c.at + (c.len ? a - c.a : 0)), width: c.len ? pct(b - a) : '0%', opacity: c.len ? undefined : 0 };
  };

  return (
    <section id="edit" className="px-6 relative z-10 scroll-mt-24 vs-section ed-sec">
      <div className="text-center vs-head px-6">
        <h2 className="font-bold text-4xl md:text-5xl text-secondary">
          See what the <CrayonHighlight>edit</CrayonHighlight> does
        </h2>
        <p className="ed-lead">Same clip, raw to finished. Switch each layer on and off, or drag the timeline.</p>
      </div>

      <div className="ed" ref={rootRef}>
        <div className="ed-main">
          <div className="ed-screen" ref={screenRef}>
            <img className="ed-poster" src={thumb('poster')} alt="" loading="lazy" decoding="async" />
            <canvas ref={canvasRef} className={ready ? 'in' : undefined} role="img" aria-label="A blocky character runs over a falling bridge, jumps across lava and opens a chest" />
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
            {failed && <p className="ed-fail">This demo needs WebGL, which is off in this browser.</p>}

            <div className="ed-seg" role="group" aria-label="Compare">
              <button type="button" aria-pressed={isRaw} onClick={() => setAll(false)}>Raw</button>
              <button type="button" aria-pressed={isDone} onClick={() => setAll(true)}>Edited</button>
            </div>
            <div className="ed-ctrl">
              <button type="button" className="ed-pp" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  {playing ? <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /> : <path d="M4 1.8v12.4L14 8z" />}
                </svg>
              </button>
              <span ref={timeRef} className="ed-time" />
            </div>
          </div>

          <ul className="ed-layers">
            {LAYERS.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={layers[l.id]}
                  className={`ed-layer${justOn === l.id ? ' is-new' : ''}`}
                  onClick={() => flip(l.id)}
                >
                  <span className="ed-layer-t">
                    <span className="ed-layer-n">{l.name}</span>
                    <span className="ed-layer-d">{l.text}</span>
                  </span>
                  <span className="ed-sw" aria-hidden="true"><i /></span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="ed-tl">
          <div className="ed-names" aria-hidden="true">
            <span>Viewers</span>
            <span>Video</span>
            <span className={layers.captions ? 'on' : ''}>Captions</span>
            <span className={layers.effects ? 'on' : ''}>Effects</span>
            <span className={layers.sound ? 'on' : ''}>Sound</span>
          </div>
          <div
            className="ed-tracks"
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Timeline"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={0}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
          >
            <div className="ed-row ed-line">
              <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="ed-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#2266ff" stopOpacity=".42" />
                    <stop offset="1" stopColor="#2266ff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path ref={fillRef} fill="url(#ed-fill)" d={`${toPath(RAW_LINE)}L${((RAW_LINE[POINTS - 1][0] / MAX_LENGTH) * 1000).toFixed(1)} 100L0 100Z`} />
                <path className="ed-ghost" d={toPath(RAW_LINE)} />
                <path className="ed-live" ref={lineRef} d={toPath(RAW_LINE)} />
              </svg>
              <span className="ed-dot" ref={dotRef} />
            </div>

            <div className="ed-row ed-video">
              {clips.map((c) => (
                <div
                  key={c.id}
                  className={`ed-clip${c.dead ? ' is-dead' : ''}${c.hook ? ' is-hook' : ''}${c.len ? '' : ' is-out'}`}
                  style={{ left: pct(c.at), width: pct(c.len), backgroundImage: `url(${thumb(c.id)})` }}
                >
                  <span>{c.label}</span>
                </div>
              ))}
            </div>

            {layers.cuts && (
              <span className="ed-saved" style={{ left: pct(total), right: 0 }} aria-hidden="true">
                {DEAD.toFixed(1)}s of nothing, gone
              </span>
            )}

            <div className={`ed-row ed-chips${layers.captions ? ' on' : ''}`}>
              {CAPTIONS.map((k) => (
                <span key={`${k.clip}${k.a}`} style={onTrack(k.clip, k.a, k.b)}><b>{k.text.replaceAll('*', '')}</b></span>
              ))}
            </div>
            <div className={`ed-row ed-chips is-fx${layers.effects ? ' on' : ''}`}>
              {FX.map((k) => (
                <span key={`${k.clip}${k.a}`} style={onTrack(k.clip, k.a, k.b)}><b>{k.label}</b></span>
              ))}
            </div>
            <div className={`ed-row ed-audio${layers.sound ? ' on' : ''}`}>
              {clips.map((c) => {
                const b = bars(c);
                return (
                  <svg key={c.id} viewBox={`0 0 ${b.length * 3} 30`} preserveAspectRatio="none" style={{ left: pct(c.at), width: pct(c.len) }} aria-hidden="true">
                    {b.map((v, i) => <rect key={i} x={i * 3 + 0.6} y={15 - v * 14} width="1.8" height={v * 28} />)}
                  </svg>
                );
              })}
            </div>

            <div className="ed-head" ref={headRef} aria-hidden="true" />
          </div>
        </div>
        <p className="ed-note">
          <span><i className="k-live" /> With the layers you have on</span>
          <span><i className="k-ghost" /> Raw</span>
          <span>The clip and the viewer line are made up for this demo.</span>
        </p>
      </div>
    </section>
  );
}
