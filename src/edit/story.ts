/**
 * The little story behind the edit demo, and the maths that turns
 * "which layers are on" into a timeline.
 *
 * Source time = seconds in the raw recording. Output time = seconds in the finished edit.
 */

export type LayerId = 'hook' | 'cuts' | 'zooms' | 'captions' | 'effects' | 'sound';
export type Layers = Record<LayerId, boolean>;

export const LAYERS: { id: LayerId; name: string; text: string }[] = [
  { id: 'hook', name: 'Hook', text: 'The best moment goes first.' },
  { id: 'cuts', name: 'Cuts', text: 'The boring parts go.' },
  { id: 'zooms', name: 'Zooms', text: 'The camera moves with the action.' },
  { id: 'captions', name: 'Captions', text: 'Big words you can’t miss.' },
  { id: 'effects', name: 'Effects', text: 'Hits, flashes and colour.' },
  { id: 'sound', name: 'Sound', text: 'Beat, whooshes and impacts.' },
];

export const RAW_LAYERS: Layers = {
  hook: false, cuts: false, zooms: false, captions: false, effects: false, sound: false,
};

export interface Clip {
  id: string;
  /** Source in and out points */
  a: number;
  b: number;
  label: string;
  dead?: boolean;
  hook?: boolean;
}

export const RAW_CLIPS: Clip[] = [
  { id: 'wait', a: 0, b: 2.6, label: 'Standing around', dead: true },
  { id: 'run', a: 2.6, b: 5.4, label: 'The run' },
  { id: 'stall', a: 5.4, b: 7.6, label: 'Overthinking it', dead: true },
  { id: 'jump', a: 7.6, b: 10, label: 'The jump' },
  { id: 'rest', a: 10, b: 11.8, label: 'Out of breath', dead: true },
  { id: 'chest', a: 11.8, b: 15.2, label: 'The chest' },
];

export const HOOK_CLIP: Clip = { id: 'hook', a: 8.5, b: 9.5, label: 'Hook', hook: true };

/** The longest the timeline can get, so its scale never changes. */
export const MAX_LENGTH = 16.2;

export interface PlacedClip extends Clip {
  /** Output start and length. Length is 0 when the clip is cut out. */
  at: number;
  len: number;
}

export function placeClips(layers: Layers): { clips: PlacedClip[]; total: number } {
  let at = 0;
  const clips = [HOOK_CLIP, ...RAW_CLIPS].map((c) => {
    const on = c.hook ? layers.hook : !(c.dead && layers.cuts);
    const len = on ? c.b - c.a : 0;
    const placed = { ...c, at, len };
    at += len;
    return placed;
  });
  return { clips, total: at };
}

export function clipAt(clips: PlacedClip[], t: number): PlacedClip {
  let found = clips.find((c) => c.len > 0)!;
  for (const c of clips) if (c.len > 0 && t >= c.at) found = c;
  return found;
}

/** Where the playhead should land after the layers change, so the story carries on. */
export function carryOver(prev: PlacedClip[], next: PlacedClip[], t: number): number {
  const was = clipAt(prev, t);
  const src = was.a + (t - was.at);
  const same = next.find((c) => c.id === was.id)!;
  if (same.len > 0) return same.at + (src - same.a);
  const i = next.findIndex((c) => c.id === was.id);
  return (next.slice(i).find((c) => c.len > 0) ?? next.find((c) => c.len > 0)!).at;
}

/* ---------- captions, in source time ---------- */

export interface Caption {
  a: number;
  b: number;
  clip: string;
  /** Words wrapped in * are the accent colour */
  text: string;
}

export const CAPTIONS: Caption[] = [
  { clip: 'hook', a: 8.55, b: 9.5, text: 'WILL HE *MAKE IT?*' },
  { clip: 'wait', a: 0.5, b: 2.3, text: 'so today..' },
  { clip: 'run', a: 2.7, b: 3.75, text: 'THE FLOOR IS *GONE*' },
  { clip: 'run', a: 3.85, b: 5.3, text: '*RUN!*' },
  { clip: 'stall', a: 5.7, b: 7.3, text: 'uhh..' },
  { clip: 'jump', a: 7.65, b: 8.45, text: 'NO BRIDGE?' },
  { clip: 'jump', a: 8.55, b: 9.55, text: '*NO WAY*' },
  { clip: 'jump', a: 9.62, b: 10, text: 'HE’S *IN*' },
  { clip: 'rest', a: 10.2, b: 11.6, text: 'one sec..' },
  { clip: 'chest', a: 11.95, b: 12.95, text: 'WHAT’S *INSIDE?*' },
  { clip: 'chest', a: 13.2, b: 15.1, text: '*JACKPOT*' },
];

/** Effect moments shown as chips on the effects track, in source time. */
export const FX: { clip: string; a: number; b: number; label: string }[] = [
  { clip: 'hook', a: 8.5, b: 9.4, label: 'Speed lines' },
  { clip: 'run', a: 2.6, b: 5.4, label: 'Speed lines' },
  { clip: 'jump', a: 8.5, b: 9.5, label: 'Blur' },
  { clip: 'jump', a: 9.6, b: 10, label: 'Hit' },
  { clip: 'chest', a: 12, b: 12.95, label: 'Callout' },
  { clip: 'chest', a: 13.1, b: 14.2, label: 'Colour hit' },
];

/* ---------- the viewer line ---------- */

/**
 * A made-up retention curve for the made-up clip. It exists to show the idea
 * (dead air loses people, good moments hold them), not to claim a result.
 */
export function viewerLine(layers: Layers, clips: PlacedClip[], total: number, n = 90): [number, number][] {
  const pts: [number, number][] = [];
  const hold =
    (layers.zooms ? 0.74 : 1) * (layers.captions ? 0.8 : 1) * (layers.effects ? 0.82 : 1) * (layers.sound ? 0.76 : 1);
  const step = total / (n - 1);
  let level = 1;
  for (let i = 0; i < n; i++) {
    const t = i * step;
    const c = clipAt(clips, Math.min(t, total - 0.001));
    const intro = t < 1.6 ? (layers.hook ? 0.035 : 0.13) : 0;
    const rate = (c.dead ? 0.095 : c.hook ? 0.012 : 0.036) * hold + intro;
    const src = c.a + (t - c.at);
    const bump = Math.exp(-((src - 9.6) ** 2) / 0.12) * 0.05 + Math.exp(-((src - 13.4) ** 2) / 0.25) * 0.07;
    if (i) level *= Math.exp(-rate * step);
    pts.push([t, Math.min(1, level + (c.hook ? 0 : bump * level))]);
  }
  return pts;
}
