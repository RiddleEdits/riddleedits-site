import type React from 'react';
import { TESTIMONIALS, creator, type Testimonial } from '../data/content';
import { Avatar, Reveal, SectionTitle } from './ui';

function Card({ t }: { t: Testimonial }) {
  const c = creator(t.creatorId);
  const handle = c.url.split('/').pop();
  return (
    <figure className="panel relative mx-2 flex w-[300px] shrink-0 flex-col rounded-[22px] p-5 sm:w-[360px] sm:p-6">
      <svg className="absolute top-5 right-5 text-[#2f7bff]/50" width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M9.6 5C6 6.4 3.6 9.6 3.6 13.6V19h6.6v-6.4H6.9c0-2.5 1.4-4.4 3.6-5.3L9.6 5Zm10.8 0c-3.6 1.4-6 4.6-6 8.6V19H21v-6.4h-3.3c0-2.5 1.4-4.4 3.6-5.3L20.4 5Z" />
      </svg>
      <blockquote className="pr-8 font-display text-[18px] leading-[1.35] font-semibold tracking-[-0.01em] text-white sm:text-[20px]">“{t.quote}”</blockquote>
      <figcaption className="mt-auto flex items-center gap-3 pt-6">
        <Avatar id={c.id} size={40} className="ring-1 ring-white/15" />
        <div className="leading-tight">
          <p className="text-[14px] font-semibold text-white">{c.name}</p>
          <p className="text-[12.5px] text-zinc-500">
            {handle} · {c.subs} subs
          </p>
        </div>
      </figcaption>
    </figure>
  );
}

function Row({ items, reverse, speed }: { items: Testimonial[]; reverse?: boolean; speed: number }) {
  const set = [...items, ...items];
  return (
    <div className="marquee-wrap relative overflow-hidden py-2">
      <div className={`marquee ${reverse ? 'reverse' : ''}`} style={{ '--speed': `${speed}s` } as React.CSSProperties}>
        {[...set, ...set].map((t, i) => (
          <Card key={i} t={t} />
        ))}
      </div>
    </div>
  );
}

export default function Reviews() {
  const half = Math.ceil(TESTIMONIALS.length / 2);
  return (
    <section id="reviews" className="relative overflow-x-clip py-24 sm:py-28">
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2f7bff]/[0.07] blur-[120px]" />
      <div className="px-5">
        <SectionTitle before="Don’t take" clip="my word" after="for it" />
        <Reveal as="p" delay={80} className="mx-auto mt-5 max-w-[440px] text-center text-[15.5px] leading-relaxed text-zinc-400">
          What creators said after their videos went up.
        </Reveal>
      </div>

      <Reveal className="relative mt-14 space-y-3">
        <Row items={TESTIMONIALS.slice(0, half)} speed={70} />
        <Row items={TESTIMONIALS.slice(half)} speed={80} reverse />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#09090b] to-transparent sm:w-40" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#09090b] to-transparent sm:w-40" />
      </Reveal>
    </section>
  );
}
