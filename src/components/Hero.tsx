import type React from 'react';
import { SITE, VIDEOS, thumb } from '../data/content';
import { Avatar, Button, VideoThumb } from './ui';

/* The hero sits on an editing timeline: three video tracks of real thumbnails and an audio track,
   drifting slowly under a playhead. Only transforms animate, so it stays smooth. */

const ids = VIDEOS.map((v) => v.id);
const pick = (start: number, step: number, n: number) => Array.from({ length: n }, (_, i) => ids[(start + i * step) % ids.length]);

const TRACKS = [
  { label: 'V3', clips: pick(3, 5, 9), dir: 'left', speed: 120 },
  { label: 'V2', clips: pick(24, 3, 9), dir: 'right', speed: 95 },
  { label: 'V1', clips: pick(0, 7, 9), dir: 'left', speed: 140 }
] as const;

// A fixed, made-up waveform so every visit looks the same
const WAVE = Array.from({ length: 160 }, (_, i) => {
  const v = Math.abs(Math.sin(i * 0.37) * 0.6 + Math.sin(i * 1.13) * 0.3 + Math.sin(i * 0.071) * 0.25);
  return Math.max(0.12, Math.min(1, v));
});

function Track({ clips, dir, speed }: { clips: readonly string[]; dir: 'left' | 'right'; speed: number }) {
  const row = [...clips, ...clips];
  return (
    <div className="relative h-full overflow-hidden">
      <div className="track h-full gap-2 py-1.5" style={{ animation: `track-${dir} ${speed}s linear infinite` }}>
        {row.map((id, i) => (
          <div key={i} className="relative h-full shrink-0 overflow-hidden rounded-md ring-1 ring-white/10" style={{ width: `calc(var(--th) * ${1.6 + ((i * 7) % 5) * 0.35})` }}>
            <img src={thumb(id)} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-x-0 top-0 h-[3px] bg-[#2f7bff]/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

function AudioTrack() {
  const bars = [...WAVE, ...WAVE];
  return (
    <div className="relative h-full overflow-hidden">
      <div className="track h-full items-center gap-[3px] py-2" style={{ animation: 'track-left 70s linear infinite' }}>
        {bars.map((h, i) => (
          <span key={i} className="w-[3px] shrink-0 rounded-full bg-[#5aa2ff]/60" style={{ height: `${h * 100}%` }} />
        ))}
      </div>
    </div>
  );
}

function Timeline() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden [--th:clamp(64px,11vh,112px)]">
      {/* Ruler */}
      <div className="absolute inset-x-0 top-[72px] flex h-7 items-end border-b border-white/[0.07] pl-14">
        {Array.from({ length: 40 }, (_, i) => (
          <div key={i} className="relative h-full w-[120px] shrink-0 border-l border-white/[0.09]">
            <span className="absolute top-1 left-1.5 font-mono text-[9.5px] text-white/25">00:{String(i * 4).padStart(2, '0')}:00</span>
            {[1, 2, 3].map((t) => (
              <span key={t} className="absolute bottom-0 h-1.5 border-l border-white/[0.08]" style={{ left: t * 30 }} />
            ))}
          </div>
        ))}
      </div>

      {/* Tracks */}
      <div className="absolute inset-x-0 top-[calc(72px+28px+3vh)] bottom-0 flex flex-col gap-[2.2vh]">
        {TRACKS.map((t) => (
          <div key={t.label} className="flex h-[var(--th)] opacity-50">
            <div className="flex w-14 shrink-0 items-center justify-center border-r border-white/10 font-mono text-[11px] font-semibold text-white/40">{t.label}</div>
            <div className="min-w-0 flex-1">
              <Track clips={t.clips} dir={t.dir} speed={t.speed} />
            </div>
          </div>
        ))}
        <div className="flex h-[calc(var(--th)*0.7)] opacity-60">
          <div className="flex w-14 shrink-0 items-center justify-center border-r border-white/10 font-mono text-[11px] font-semibold text-white/40">A1</div>
          <div className="min-w-0 flex-1">
            <AudioTrack />
          </div>
        </div>
      </div>

      {/* Playhead */}
      <div className="absolute top-[72px] bottom-0 left-1/2 w-px -translate-x-1/2 bg-[#2f7bff] shadow-[0_0_18px_2px_rgba(47,123,255,0.65)]">
        <span className="absolute -top-0.5 left-1/2 h-3.5 w-3 -translate-x-1/2 rounded-b-[3px] bg-[#2f7bff]" />
      </div>

      {/* Darken the middle so the copy reads, and fade into the page */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_50%_52%,rgba(9,9,11,0.94)_0%,rgba(9,9,11,0.86)_50%,rgba(9,9,11,0.55)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#09090b] to-transparent" />
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#09090b] to-transparent" />
    </div>
  );
}

export default function Hero() {
  return (
    <section id="top" className="relative flex min-h-[100svh] items-center justify-center overflow-hidden pt-[120px] pb-24">
      <Timeline />

      <div className="relative z-10 mx-auto flex w-full max-w-[1100px] flex-col items-center px-5 text-center">
        <h1 className="title hero-in text-[35px] sm:text-[60px] lg:text-[76px]" style={{ '--d': '60ms' } as React.CSSProperties}>
          GTA &amp; Roblox edits
          <br />
          that <span className="clip">keep them watching.</span>
        </h1>

        <p className="hero-in mt-6 max-w-[520px] text-[16px] leading-relaxed text-zinc-400 sm:text-[18px]" style={{ '--d': '180ms' } as React.CSSProperties}>
          I turn hours of gameplay into 20 minutes nobody skips.
        </p>

        <div className="hero-in mt-10 w-full max-w-[680px]" style={{ '--d': '300ms' } as React.CSSProperties}>
          <div className="relative rounded-[22px] bg-white/[0.04] p-1.5 ring-1 ring-white/10 shadow-[0_40px_120px_-30px_rgba(47,123,255,0.55)]">
            <VideoThumb video={{ id: SITE.showreelId, title: 'RiddleEdits showreel' }} rounded="rounded-[17px]" playSize={76} eager>
              <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 font-display text-[11px] font-bold tracking-[0.14em] text-white uppercase backdrop-blur-md">
                Showreel
              </span>
            </VideoThumb>
          </div>
        </div>

        <div className="hero-in mt-10 flex flex-col items-center gap-5 sm:flex-row" style={{ '--d': '420ms' } as React.CSSProperties}>
          <Button href={SITE.booking} external>
            Work with me
          </Button>
          <div className="flex items-center gap-3 text-left">
            <div className="flex -space-x-2.5">
              {['rageelixir', 'beckblox', 'miloblox', 'ktg'].map((id) => (
                <Avatar key={id} id={id} size={30} className="ring-2 ring-[#09090b]" />
              ))}
            </div>
            <p className="text-[13px] leading-tight text-zinc-400">
              Trusted by <span className="font-semibold text-white">20+ creators</span>
              <br />
              in GTA and Roblox
            </p>
          </div>
        </div>
      </div>

      <a href="#creators" className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-white/40 transition-colors hover:text-white/70 [@media(min-height:1000px)]:sm:flex" aria-label="Scroll down">
        <span className="flex h-8 w-5 justify-center rounded-full border border-current pt-1.5">
          <span className="h-1.5 w-1 rounded-full bg-current" style={{ animation: 'scroll-dot 1.8s ease-in-out infinite' }} />
        </span>
        <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase">Scroll</span>
      </a>
    </section>
  );
}
