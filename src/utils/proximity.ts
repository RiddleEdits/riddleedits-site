import type { MotionValue } from 'motion/react';

export interface CtaRect {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

export interface CtaEntry {
  gain: number;
  hoverOnly: boolean;
  el: HTMLElement;
  mv: MotionValue<number> | null;
  radius: number;
  rect: CtaRect;
  scale: number;
  raw: number;
  intent: number;
  target: number;
  hovering: boolean;
  t0: number;
  waveRaw: number;
  wave: number;
  waveT0: number;
  lastHover: number;
  forced: { wave: number; age: number } | null;
}

const LEAD_TIME = 0.25;
const RISE_SPEED = 1;
const WAVE_RISE_SPEED = 1;
const HOVER_HYSTERESIS = 8;
const WAVE_HOLD_MS = 160;

export const RING_COUNT = 3;
export const RING_INTERVAL = 4;
export const RING_CYCLE = RING_COUNT * RING_INTERVAL;
export const RING_MAX_RADIUS = 1000;
export const RING_BASE_WIDTH = 78;
export const RING_WIDTH_GROWTH = 0.035;
export const RING_NEAR_MIN = 14;
export const RING_NEAR_MAX = 62;
export const RING_STRIDE = RING_COUNT * 3;

const ctas = new Map<HTMLElement, CtaEntry>();
const listeners = new Set<() => void>();
const pointer = {
  x: -9999,
  y: -9999,
  vx: 0,
  vy: 0,
  lastT: 0,
  lastMove: 0,
  active: false,
};

let initialized = false;
let reducedMotion = false;
let hoverNone = false;
let lastTick = 0;

const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

function notify(): void {
  listeners.forEach((fn) => fn());
}

function initListeners(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqHover = window.matchMedia('(hover: none)');
  reducedMotion = mqReduce.matches;
  hoverNone = mqHover.matches;

  mqReduce.addEventListener?.('change', (e) => {
    reducedMotion = e.matches;
    notify();
  });
  mqHover.addEventListener?.('change', (e) => {
    hoverNone = e.matches;
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      const now = e.timeStamp;
      const dt = Math.max(now - pointer.lastT, 8) / 1000;
      if (pointer.active && now - pointer.lastT < 120) {
        const vx = (e.clientX - pointer.x) / dt;
        const vy = (e.clientY - pointer.y) / dt;
        pointer.vx = pointer.vx * 0.55 + vx * 0.45;
        pointer.vy = pointer.vy * 0.55 + vy * 0.45;
      } else {
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastT = now;
      pointer.lastMove = now;
      pointer.active = true;
      notify();
    },
    { passive: true },
  );

  const clearPointer = () => {
    pointer.active = false;
    notify();
  };
  document.documentElement.addEventListener('mouseleave', clearPointer);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearPointer();
  });
}

function sdRoundedRect(px: number, py: number, rect: CtaRect): number {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const hw = rect.w / 2;
  const hh = rect.h / 2;
  const r = rect.r;
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const mx = dx > 0 ? dx : 0;
  const my = dy > 0 ? dy : 0;
  return Math.sqrt(mx * mx + my * my) + Math.min(Math.max(dx, dy), 0) - r;
}

function updateRect(entry: CtaEntry): boolean {
  const b = entry.el.getBoundingClientRect();
  entry.rect.x = b.left;
  entry.rect.y = b.top;
  entry.rect.w = b.width;
  entry.rect.h = b.height;
  entry.rect.r = Math.min(entry.radius, b.width / 2, b.height / 2);
  entry.scale = clamp(b.width / 260, 0.6, 1);
  return b.width > 0 && b.height > 0;
}

export function registerCta(
  el: HTMLElement | null,
  mv?: MotionValue<number> | null,
  opts: { gain?: number; hoverOnly?: boolean } = {},
): () => void {
  if (!el || typeof window === 'undefined') return () => {};
  initListeners();
  if (ctas.has(el)) {
    if (mv) ctas.get(el)!.mv = mv;
  } else {
    const radStr = getComputedStyle(el).borderTopLeftRadius;
    let radius = parseFloat(radStr);
    if (radStr.endsWith('%')) {
      radius = (radius / 100) * el.getBoundingClientRect().width;
    }
    ctas.set(el, {
      gain: opts.gain ?? 1,
      hoverOnly: !!opts.hoverOnly,
      el,
      mv: mv || null,
      radius: Number.isNaN(radius) ? 9999 : radius,
      rect: { x: 0, y: 0, w: 0, h: 0, r: 0 },
      scale: 1,
      raw: 0,
      intent: 0,
      target: 0,
      hovering: false,
      t0: 0,
      waveRaw: 0,
      wave: 0,
      waveT0: 0,
      lastHover: -1e9,
      forced: null,
    });
  }
  notify();
  return () => {
    ctas.delete(el);
    notify();
  };
}

export function scanCtas(): void {
  document.querySelectorAll<HTMLElement>('a.btn-glow, [data-cta]').forEach((el) => registerCta(el));
}

export function subscribeProximity(fn: () => void): () => void {
  initListeners();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function isReducedMotion(): boolean {
  return reducedMotion;
}

export function tickProximity(now: number): boolean {
  const dt = lastTick ? clamp((now - lastTick) / 1000, 0, 0.05) : 0.016;
  lastTick = now;

  if (now - pointer.lastMove > 60) {
    const damp = Math.exp(-dt * 12);
    pointer.vx *= damp;
    pointer.vy *= damp;
  }

  const px = pointer.x;
  const py = pointer.y;
  const speed = Math.hypot(pointer.vx, pointer.vy);
  const predX = px + pointer.vx * LEAD_TIME;
  const predY = py + pointer.vy * LEAD_TIME;
  const active = pointer.active && !reducedMotion && !hoverNone;

  let anyActive = false;

  ctas.forEach((entry) => {
    let target = 0;
    let hovering = false;

    if (!reducedMotion && !hoverNone && updateRect(entry) && active) {
      const dist = sdRoundedRect(px, py, entry.rect);
      const predDist = sdRoundedRect(predX, predY, entry.rect);
      const clampedDist = Math.max(dist, 0);
      const clampedPred = Math.max(predDist, 0);

      hovering = dist <= (entry.hovering ? HOVER_HYSTERESIS : 2);
      if (hovering) {
        target = 1;
      } else if (entry.hoverOnly) {
        target = 0;
      } else {
        const approach = clamp((clampedDist - clampedPred) / Math.max(speed * LEAD_TIME, 1), -1, 1);
        const speedFactor = smoothstep(50, 260, speed);
        const nearScore = 1 - smoothstep(24, 260, clampedDist);
        const retreating = smoothstep(0.1, 0.6, -approach) * smoothstep(80, 600, speed);
        const headingScore =
          (1 - smoothstep(0, 220, clampedPred)) * smoothstep(0.25, 0.8, approach) * speedFactor;
        target = clamp(Math.max(nearScore * 0.5 * (1 - retreating), headingScore), 0, 1);
      }
    }

    entry.hovering = hovering;
    entry.target = target;

    const prevRaw = entry.raw;
    const diff = target - entry.raw;
    entry.raw += clamp(diff, -1.25 * dt, RISE_SPEED * dt);
    if (entry.raw < 5e-4 && target === 0) entry.raw = 0;
    if (prevRaw === 0 && entry.raw > 0) entry.t0 = now;
    entry.intent = entry.raw * entry.raw * (3 - 2 * entry.raw);
    entry.mv?.set(entry.intent);

    if (hovering) entry.lastHover = now;
    const waveOn = hovering || now - entry.lastHover < WAVE_HOLD_MS;
    const wasOff = entry.waveRaw === 0;
    entry.waveRaw += clamp((waveOn ? 1 : 0) - entry.waveRaw, -0.75 * dt, WAVE_RISE_SPEED * dt);
    if (entry.waveRaw < 5e-4 && !waveOn) entry.waveRaw = 0;
    if (wasOff && entry.waveRaw > 0) entry.waveT0 = now;
    entry.wave = entry.waveRaw * entry.waveRaw * (3 - 2 * entry.waveRaw);

    if (entry.forced) {
      entry.waveRaw = entry.wave = entry.forced.wave;
      entry.waveT0 = now - entry.forced.age;
    }

    if (entry.raw > 0 || target > 0 || entry.waveRaw > 0) {
      anyActive = true;
    }
  });

  return anyActive;
}

export function getActiveWaves(out: CtaEntry[] = []): CtaEntry[] {
  out.length = 0;
  ctas.forEach((entry) => {
    if (entry.wave > 0.001 || entry.forced) out.push(entry);
  });
  return out;
}

export function computeWaveRings(
  now: number,
  out: Float32Array,
  startTime = 0,
  offset = 0,
): Float32Array {
  const elapsed = Math.max((now - startTime) / 1000, 0);
  const currentIdx = Math.floor(elapsed / RING_INTERVAL);
  const norm = 1 - Math.exp(-1.2);
  for (let i = 0; i < RING_COUNT; i++) {
    const ringIdx = currentIdx - i;
    const base = offset + i * 3;
    if (ringIdx < 0) {
      out[base] = 0;
      out[base + 1] = 0;
      out[base + 2] = RING_BASE_WIDTH;
      continue;
    }
    const progress = (elapsed - ringIdx * RING_INTERVAL) / RING_CYCLE;
    const radius = RING_MAX_RADIUS * ((1 - Math.exp(-1.2 * progress)) / norm);
    const fadeIn = smoothstep(0, 0.1, progress);
    out[base] = radius;
    out[base + 1] = Math.max(1 - progress, 0) * fadeIn;
    out[base + 2] = RING_BASE_WIDTH + radius * RING_WIDTH_GROWTH;
  }
  return out;
}
