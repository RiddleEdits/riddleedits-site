import type React from 'react';
import { TESTIMONIALS, creator } from '../data/content';
import { Avatar, Reveal, SectionTitle } from './ui';

const PICKS = ['rageelixir', 'mia', 'sharktactics', 'doodle'];
const COLORS = ['#cfe6ff', '#e6dcff', '#fff3a6', '#ffd3dc'];
const TILT = [-1.8, 1.4, 1.6, -1.4];

export default function Reviews() {
  const notes = PICKS.map((id) => TESTIMONIALS.find((t) => t.creatorId === id)!);
  return (
    <section id="reviews" className="relative overflow-hidden py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(transparent,#000_15%,#000_85%,transparent)]"
      />
      <div className="relative px-5">
        <SectionTitle before="Hear it from" clip="them" />

        <div className="mx-auto mt-16 grid max-w-[820px] gap-x-10 gap-y-12 sm:grid-cols-2">
          {notes.map((t, i) => {
            const c = creator(t.creatorId);
            return (
              <Reveal key={t.creatorId} delay={(i % 2) * 90}>
                <figure
                  className="note relative rounded-[6px] px-6 pt-8 pb-8 text-[#15151a]"
                  style={{ '--tilt': `${TILT[i]}deg`, background: COLORS[i] } as React.CSSProperties}
                >
                  <span aria-hidden="true" className="tape" />
                  <figcaption className="flex items-center gap-2.5">
                    <Avatar id={c.id} size={40} />
                    <div className="leading-tight">
                      <p className="text-[15px] font-bold">{c.name}</p>
                      <p className="text-[11px] text-black/55">{c.subs} subscribers</p>
                    </div>
                  </figcaption>
                  <blockquote className="mt-5 text-[19px] leading-snug font-semibold">“{t.quote}”</blockquote>
                </figure>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
