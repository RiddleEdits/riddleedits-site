import type React from 'react';
import { TESTIMONIALS, creator } from '../data/content';
import { Avatar, Reveal, SectionTitle } from './ui';

const PICKS = ['rageelixir', 'mia', 'beckblox', 'sharktactics', 'kwil', 'doodle'];
const COLORS = ['#cfe6ff', '#d9f7c8', '#ffe1c2', '#e6dcff', '#fff3a6', '#ffd3dc'];
const TILT = [-2.2, 1.6, -1.2, 1.8, -1.6, 2.1];

export default function Reviews() {
  const notes = PICKS.map((id) => TESTIMONIALS.find((t) => t.creatorId === id)!);
  return (
    <section id="reviews" className="relative overflow-hidden py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(transparent,#000_15%,#000_85%,transparent)]"
      />
      <div className="relative px-5">
        <SectionTitle before="What they" clip="said" />

        <div className="mx-auto mt-14 grid max-w-[1000px] gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((t, i) => {
            const c = creator(t.creatorId);
            return (
              <Reveal key={t.creatorId} delay={(i % 3) * 80}>
                <figure
                  className="note relative rounded-[6px] px-5 pt-7 pb-6 text-[#15151a]"
                  style={{ '--tilt': `${TILT[i]}deg`, background: COLORS[i] } as React.CSSProperties}
                >
                  <span aria-hidden="true" className="tape" />
                  <figcaption className="flex items-center gap-2.5">
                    <Avatar id={c.id} size={32} />
                    <div className="leading-tight">
                      <p className="text-[13.5px] font-bold">{c.name}</p>
                      <p className="text-[11px] text-black/55">{c.subs} subscribers</p>
                    </div>
                  </figcaption>
                  <blockquote className="mt-4 text-[16.5px] leading-snug font-semibold">“{t.quote}”</blockquote>
                </figure>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
