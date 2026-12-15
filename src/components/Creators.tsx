import { CREATORS, CREATOR_NICHE, SITE } from '../data/content';
import { Button, Reveal, SectionTitle } from './ui';

export default function Creators() {
  return (
    <section id="creators" className="relative px-4 pt-24 pb-24 sm:px-5 sm:pt-28">
      <SectionTitle before="The channels" clip="I cut for" />
      <Reveal as="p" delay={80} className="mx-auto mt-5 max-w-[460px] text-center text-[15.5px] leading-relaxed text-zinc-400">
        Long-form GTA and Roblox creators, from 120K to 7.6M subscribers.
      </Reveal>

      <div className="mx-auto mt-14 grid max-w-[880px] grid-cols-3 gap-2.5 sm:gap-4">
        {CREATORS.map((c, i) => {
          const gta = CREATOR_NICHE[c.id] === 'gta';
          return (
            <Reveal key={c.id} delay={(i % 3) * 80}>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-square overflow-hidden rounded-[16px] bg-zinc-900 ring-1 ring-white/10 transition-[transform,box-shadow] duration-500 ease-[var(--ease-out)] hover:-translate-y-1.5 hover:shadow-[0_24px_60px_-20px_rgba(47,123,255,0.55)] hover:ring-white/25 sm:rounded-[22px]"
              >
                <img
                  src={c.avatar}
                  alt={c.name}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.06]"
                />
                <span className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                <span
                  className={`absolute top-2 left-2 rounded-full px-2 py-0.5 font-display text-[8.5px] font-bold tracking-[0.14em] uppercase backdrop-blur-md sm:top-3 sm:left-3 sm:text-[10px] ${
                    gta ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-300/30' : 'bg-[#2f7bff]/30 text-[#cfe1ff] ring-1 ring-[#8cbaff]/30'
                  }`}
                >
                  {gta ? 'GTA' : 'Roblox'}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-2.5 text-left sm:p-4">
                  <p className="truncate font-display text-[12.5px] font-bold tracking-[-0.01em] text-white sm:text-[19px]">{c.name}</p>
                  <p className="text-[10.5px] text-white/70 sm:text-[13px]">
                    <span className="font-semibold text-white">{c.subs}</span> subscribers
                  </p>
                </div>
              </a>
            </Reveal>
          );
        })}
      </div>

      <Reveal className="mt-10 flex flex-col items-center gap-6">
        <p className="text-[14px] text-zinc-400">
          <span className="font-semibold text-white">+ more creators</span> across GTA and Roblox
        </p>
        <Button href={SITE.booking} external>
          Work with me
        </Button>
      </Reveal>
    </section>
  );
}
