import { CREATORS, SITE } from '../data/content';
import { Tilt } from './fx';
import { Avatar, Button, Reveal, SectionTitle } from './ui';

// Eight cards in the grid, the rest go in the "and more" row
const GRID = CREATORS.filter((c) => c.id !== 'daltyn');

export default function Creators() {
  return (
    <section id="creators" className="relative px-4 pt-24 pb-20 sm:px-5">
      <SectionTitle before="Trusted by" clip="top creators" />

      <div className="mx-auto mt-12 grid max-w-[880px] grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {GRID.map((c, i) => (
          <Reveal key={c.id} delay={(i % 4) * 70}>
            <Tilt>
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block overflow-hidden rounded-[14px] bg-[#16161a] ring-1 ring-white/[0.08] transition-[transform,box-shadow] duration-500 ease-[var(--ease-out)] hover:ring-white/25 hover:shadow-[0_20px_50px_-20px_rgba(47,123,255,0.5)]"
            >
              <div className="aspect-square overflow-hidden">
                <img
                  src={c.avatar}
                  alt={c.name}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-105"
                />
              </div>
              <div className="px-3 py-2.5">
                <p className="truncate text-[14px] font-semibold text-white">{c.name}</p>
                <p className="text-[11.5px] text-zinc-500">{c.subs} subscribers</p>
              </div>
            </a>
            </Tilt>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-9 flex flex-col items-center gap-7">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2.5">
            {['daltyn'].map((id) => (
              <Avatar key={id} id={id} size={32} className="ring-2 ring-[#0a0a0c]" />
            ))}
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1d1d22] text-[15px] text-white ring-2 ring-[#0a0a0c]">+</span>
          </div>
          <span className="text-[15px] text-zinc-300">and more creators</span>
        </div>
        <Button href={SITE.booking} external>
          Work with me
        </Button>
      </Reveal>
    </section>
  );
}
