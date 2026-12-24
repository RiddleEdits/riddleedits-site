/**
 * The clip behind "See what the edit does", cut two ways.
 * Source time = seconds in the raw recording. Output time = seconds in what you watch.
 */

export interface Clip {
  id: string;
  /** Source in and out points */
  a: number;
  b: number;
  /** When it starts in the version being watched */
  at: number;
}

const place = (list: { id: string; a: number; b: number }[]) => {
  let at = 0;
  const clips = list.map((c) => {
    const p = { ...c, at };
    at += c.b - c.a;
    return p;
  });
  return { clips, total: at };
};

const run = { id: 'run', a: 2.6, b: 5.4 };
const jump = { id: 'jump', a: 7.6, b: 10 };
const chest = { id: 'chest', a: 11.8, b: 15.2 };

/** Everything, dead air included. */
export const RAW = place([{ id: 'wait', a: 0, b: 2.6 }, run, { id: 'stall', a: 5.4, b: 7.6 }, jump, { id: 'rest', a: 10, b: 11.8 }, chest]);
/** Opens on the jump as a hook, then only the good parts. */
export const EDITED = place([{ id: 'hook', a: 8.5, b: 9.5 }, run, jump, chest]);

export function clipAt(clips: Clip[], t: number): Clip {
  let found = clips[0];
  for (const c of clips) if (t >= c.at) found = c;
  return found;
}

export interface Caption {
  clip: string;
  /** In source time */
  a: number;
  b: number;
  /** Words wrapped in * are the accent colour */
  text: string;
}

export const CAPTIONS: Caption[] = [
  { clip: 'hook', a: 8.55, b: 9.5, text: 'WILL HE *MAKE IT?*' },
  { clip: 'run', a: 2.7, b: 3.75, text: 'THE FLOOR IS *GONE*' },
  { clip: 'run', a: 3.85, b: 5.3, text: '*RUN!*' },
  { clip: 'jump', a: 7.65, b: 8.45, text: 'NO BRIDGE?' },
  { clip: 'jump', a: 8.55, b: 9.55, text: '*NO WAY*' },
  { clip: 'jump', a: 9.62, b: 10, text: 'HE’S *IN*' },
  { clip: 'chest', a: 11.95, b: 12.95, text: 'WHAT’S *INSIDE?*' },
  { clip: 'chest', a: 13.2, b: 15.1, text: '*JACKPOT*' },
];
