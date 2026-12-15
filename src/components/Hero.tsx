import type React from 'react';
import { SITE, thumb } from '../data/content';
import { Button, VideoThumb } from './ui';

/* Blurred thumbnails of real edits float behind a faint grid. */
const FLOATERS: { id: string; style: React.CSSProperties; rot: number; delay: number }[] = [
  { id: 'Z5IkrpwLtHU', style: { left: '-4%', top: '12%', width: '30%' }, rot: -8, delay: 0 },
  { id: 'rJdJbEmO-ko', style: { right: '-5%', top: '9%', width: '31%' }, rot: 7, delay: 1.5 },
  { id: 'hbrOQRLRL_E', style: { left: '-2%', bottom: '4%', width: '26%' }, rot: 6, delay: 3 },
  { id: 'Azr4fHfz0vY', style: { right: '-3%', bottom: '2%', width: '27%' }, rot: -7, delay: 0.8 },
  { id: 'zHvWvIpMsZA', style: { left: '30%', top: '58%', width: '40%' }, rot: 0, delay: 2.2 }
];

export default function Hero() {
  return (
    <section id="top" className="relative flex min-h-[100svh] items-center justify-center overflow-hidden pt-[104px] pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* Blue wash and grid */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_70%_at_50%_35%,#0c2a5c_0%,#0a1630_45%,#0a0a0c_85%)]" />
        <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(120,170,255,0.09)_1px,transparent_1px),linear-gradient(90deg,rgba(120,170,255,0.09)_1px,transparent_1px)] [background-size:44px_44px]" />

        {FLOATERS.map((f) => (
          <div key={f.id} className="absolute aspect-video" style={f.style}>
            <div className="float h-full w-full" style={{ '--r': `${f.rot}deg`, animationDelay: `${f.delay}s` } as React.CSSProperties}>
              <img src={thumb(f.id)} alt="" className="h-full w-full rounded-2xl object-cover opacity-45 blur-[3px] ring-1 ring-white/10" />
            </div>
          </div>
        ))}

        {/* Keep the middle readable, fade into the page */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_48%_55%_at_50%_45%,rgba(10,10,12,0.78)_0%,rgba(10,10,12,0.35)_70%,transparent_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#0a0a0c] to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1000px] flex-col items-center px-5 text-center">
        <h1 className="title hero-in text-[38px] sm:text-[60px] lg:text-[72px]" style={{ '--d': '60ms' } as React.CSSProperties}>
          <span className="clip">50M+ views</span> edited
          <br />
          for GTA &amp; Roblox.
        </h1>
        <p className="hero-in mt-5 text-[16px] text-zinc-400 sm:text-[19px]" style={{ '--d': '160ms' } as React.CSSProperties}>
          for creators who want viewers to stay till the end.
        </p>

        <div className="hero-in mt-9 w-full max-w-[560px]" style={{ '--d': '280ms' } as React.CSSProperties}>
          <div className="rounded-[22px] bg-white/[0.05] p-1.5 ring-1 ring-white/15 shadow-[0_30px_90px_-25px_rgba(47,123,255,0.6)]">
            <VideoThumb video={{ id: SITE.showreelId, title: 'RiddleEdits showreel' }} rounded="rounded-[17px]" playSize={70} eager />
          </div>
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
