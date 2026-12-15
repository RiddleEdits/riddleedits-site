import type React from 'react';
import { useEffect, useState } from 'react';
import { SITE, VIDEOS, thumb } from '../data/content';
import { Tilt } from './fx';
import { Button, VideoThumb } from './ui';

const FEATURED = VIDEOS.find((v) => v.id === 'brd95v_7SMs')!;

/** The showreel loops silently behind the hero. The HD thumbnail shows until it starts. */
function BackgroundReel() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // Skip on slow connections and for people who prefer less motion
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setOn(true), 600);
    return () => clearTimeout(t);
  }, []);
  const id = SITE.showreelId;
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img src={thumb(id, 'max')} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover blur-[2px]" />
      {on && (
        <iframe
          title=""
          tabIndex={-1}
          aria-hidden="true"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&fs=0`}
          allow="autoplay; encrypted-media"
          className="reel-bg pointer-events-none absolute top-1/2 left-1/2 border-0"
        />
      )}
    </div>
  );
}

export default function Hero() {
  return (
    <section id="top" className="relative flex min-h-[100svh] items-center justify-center overflow-hidden pt-[104px] pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <BackgroundReel />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0c]/90 via-[#0a0a0c]/72 to-[#0a0a0c]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_40%,rgba(47,123,255,0.16),transparent_70%)]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1000px] flex-col items-center px-5 text-center">
        <h1 className="title hero-in text-[38px] sm:text-[62px] lg:text-[76px]" style={{ '--d': '60ms' } as React.CSSProperties}>
          <span className="clip">50M+ views</span> edited
          <br />
          for GTA &amp; Roblox.
        </h1>
        <p className="hero-in mt-5 text-[16px] text-zinc-400 sm:text-[19px]" style={{ '--d': '160ms' } as React.CSSProperties}>
          for creators who want viewers to stay till the end.
        </p>

        <div className="hero-in mt-9 w-full max-w-[560px]" style={{ '--d': '280ms' } as React.CSSProperties}>
          <Tilt max={5}>
            <div className="rounded-[22px] bg-white/[0.05] p-1.5 ring-1 ring-white/15 shadow-[0_30px_90px_-25px_rgba(47,123,255,0.6)]">
              <VideoThumb video={FEATURED} rounded="rounded-[17px]" playSize={70} eager />
            </div>
          </Tilt>
        </div>

        <div className="hero-in mt-9" style={{ '--d': '400ms' } as React.CSSProperties}>
          <Button href={SITE.booking} external>
            Work with me
          </Button>
        </div>
      </div>

      <a href="#creators" className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 text-white/40 transition-colors hover:text-white/70" aria-label="Scroll down">
        <span className="flex h-7 w-[18px] justify-center rounded-full border border-current pt-1.5">
          <span className="h-1.5 w-1 rounded-full bg-current" style={{ animation: 'scroll-dot 1.8s ease-in-out infinite' }} />
        </span>
        <span className="font-display text-[9.5px] font-bold tracking-[0.2em] uppercase">Scroll down</span>
      </a>
    </section>
  );
}
