/**
 * Every sound in the edit demo is made in the browser, so there is nothing to download.
 * Cues are in source time and fire as the playhead passes them.
 */

export type Cue = 'whoosh' | 'bigwhoosh' | 'hit' | 'step' | 'crack' | 'thud' | 'pop' | 'riser' | 'open' | 'coin' | 'kick' | 'hat' | 'clap';

const steps = (a: number, b: number, gap: number) => {
  const out: number[] = [];
  for (let t = a; t < b; t += gap) out.push(t);
  return out;
};

/** Sounds the game itself makes. You hear these in the raw clip too. */
const GAME: Cue[] = ['step', 'crack', 'thud', 'coin'];
export const isGame = (cue: Cue) => GAME.includes(cue);

export const CUES: { clip: string; t: number; cue: Cue }[] = [
  { clip: 'hook', t: 8.52, cue: 'bigwhoosh' },
  ...steps(2.75, 5.3, 0.19).map((t) => ({ clip: 'run', t, cue: 'step' as Cue })),
  ...steps(3.35, 5.2, 0.31).map((t) => ({ clip: 'run', t, cue: 'crack' as Cue })),
  { clip: 'run', t: 3.8, cue: 'whoosh' },
  ...steps(7.62, 8.5, 0.17).map((t) => ({ clip: 'jump', t, cue: 'step' as Cue })),
  { clip: 'jump', t: 8.5, cue: 'bigwhoosh' },
  { clip: 'jump', t: 9.6, cue: 'thud' },
  { clip: 'jump', t: 9.6, cue: 'hit' },
  ...steps(11.9, 12.8, 0.2).map((t) => ({ clip: 'chest', t, cue: 'step' as Cue })),
  { clip: 'chest', t: 12.0, cue: 'riser' },
  { clip: 'chest', t: 13.05, cue: 'thud' },
  { clip: 'chest', t: 13.05, cue: 'open' },
  ...steps(13.25, 15, 0.13).map((t) => ({ clip: 'chest', t, cue: 'coin' as Cue })),
];

export interface Synth {
  play(cue: Cue, n?: number): void;
  /** Fade everything in or out */
  level(on: boolean): void;
  wake(): void;
  dispose(): void;
}

export function createSynth(): Synth | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ac = new Ctx();
  const out = ac.createGain();
  out.gain.value = 0;
  const squash = ac.createDynamicsCompressor();
  squash.threshold.value = -16;
  squash.ratio.value = 5;
  out.connect(squash).connect(ac.destination);

  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const env = (peak: number, attack: number, decay: number, at = 0) => {
    const g = ac.createGain();
    const t = ac.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(out);
    return g;
  };
  const tone = (type: OscillatorType, from: number, to: number, peak: number, attack: number, decay: number, at = 0) => {
    const o = ac.createOscillator();
    const t = ac.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + attack + decay * 0.8);
    o.connect(env(peak, attack, decay, at));
    o.start(t);
    o.stop(t + attack + decay + 0.05);
  };
  const hiss = (kind: BiquadFilterType, from: number, to: number, q: number, peak: number, attack: number, decay: number) => {
    const s = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const t = ac.currentTime;
    s.buffer = noise;
    f.type = kind;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
    s.connect(f).connect(env(peak, attack, decay));
    s.start(t, Math.random());
    s.stop(t + attack + decay + 0.05);
  };

  // a quiet wind and lava bed, so the raw clip sounds like a recording and not like silence
  const bed = ac.createBufferSource();
  const bedTone = ac.createBiquadFilter();
  const bedGain = ac.createGain();
  bed.buffer = noise;
  bed.loop = true;
  bedTone.type = 'lowpass';
  bedTone.frequency.value = 420;
  bedGain.gain.value = 0.34;
  bed.connect(bedTone).connect(bedGain).connect(out);
  bed.start();

  const SCALE = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];

  return {
    play(cue, n = 0) {
      if (ac.state !== 'running') return;
      switch (cue) {
        case 'whoosh': hiss('bandpass', 400, 3200, 1.1, 0.42, 0.09, 0.2); break;
        case 'bigwhoosh': hiss('bandpass', 260, 2600, 0.8, 0.6, 0.2, 0.42); break;
        case 'hit':
          tone('sine', 150, 34, 1, 0.004, 0.55);
          tone('triangle', 82, 40, 0.5, 0.004, 0.3);
          hiss('lowpass', 2600, 120, 0.7, 0.5, 0.003, 0.24);
          break;
        case 'step': hiss('bandpass', 900 + (n % 2) * 260, 420, 1.6, 0.2, 0.003, 0.05); break;
        case 'crack': hiss('highpass', 1900, 900, 0.8, 0.13, 0.002, 0.09); tone('triangle', 330 - (n % 5) * 24, 120, 0.12, 0.002, 0.1); break;
        case 'thud': tone('sine', 110, 55, 0.3, 0.004, 0.14); hiss('lowpass', 900, 200, 0.7, 0.16, 0.003, 0.1); break;
        case 'pop': tone('sine', 420, 940, 0.24, 0.006, 0.07); break;
        case 'riser': hiss('bandpass', 300, 5200, 2.2, 0.24, 0.92, 0.1); tone('sawtooth', 110, 440, 0.05, 0.9, 0.1); break;
        case 'open':
          tone('sine', 120, 38, 0.9, 0.004, 0.5);
          [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone('triangle', f, f, 0.16, 0.01, 0.7, i * 0.05));
          break;
        case 'coin': { const f = SCALE[(n * 5) % SCALE.length]; tone('square', f, f, 0.03, 0.002, 0.1); tone('sine', f * 2, f * 2, 0.06, 0.002, 0.22, 0.03); break; }
        case 'kick': tone('sine', 128, 42, 0.62, 0.003, 0.19); break;
        case 'clap': hiss('bandpass', 1700, 1300, 0.9, 0.2, 0.002, 0.12); break;
        case 'hat': hiss('highpass', 8200, 7600, 0.7, 0.05, 0.001, 0.035); break;
      }
    },
    level(on) {
      out.gain.cancelScheduledValues(ac.currentTime);
      out.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.04);
    },
    wake() {
      if (ac.state === 'suspended') void ac.resume();
    },
    dispose() {
      void ac.close();
    },
  };
}
