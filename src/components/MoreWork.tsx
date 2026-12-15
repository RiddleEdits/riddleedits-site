import { useState } from 'react';
import { compact, creator, videosFor, type Niche } from '../data/content';
import { Reveal, SectionTitle, VideoThumb } from './ui';

const TABS: { id: Niche; label: string }[] = [
  { id: 'gta', label: 'GTA' },
  { id: 'roblox', label: 'Roblox' }
];

export default function MoreWork() {
  const [tab, setTab] = useState<Niche>('gta');
  const [all, setAll] = useState(false);
  const list = videosFor(tab);
  const shown = all ? list : list.slice(0, 6);

  return (
    <section id="more" className="relative px-4 pt-20 pb-24 sm:px-5">
      <SectionTitle before="More" clip="videos" />

      <Reveal className="mt-8 flex justify-center">
        <div role="tablist" aria-label="Pick a niche" className="relative grid grid-cols-2 rounded-full border border-white/10 bg-white/[0.03] p-1">
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#2f7bff] shadow-[0_6px_20px_-6px_rgba(47,123,255,0.8)] transition-transform duration-500 ease-[var(--ease-out)]"
            style={{ transform: tab === 'roblox' ? 'translateX(100%)' : 'none' }}
          />
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setAll(false);
              }}
              className={`relative z-10 w-[120px] rounded-full py-2 font-display text-[12.5px] font-bold tracking-[0.14em] uppercase transition-colors ${
                tab === t.id ? 'text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
              <span className="ml-1.5 text-[11px] opacity-60">{videosFor(t.id).length}</span>
            </button>
          ))}
        </div>
      </Reveal>

      <Reveal className="relative mx-auto mt-10 max-w-[1180px]">
        <div className="panel relative rounded-[28px] px-3 pt-9 pb-4 sm:px-5 sm:pb-5">
          {/* Ruler along the top edge */}
          <div aria-hidden="true" className="absolute inset-x-6 top-0 flex h-6 items-start overflow-hidden">
            {Array.from({ length: 60 }, (_, i) => (
              <span key={i} className={`mr-[18px] shrink-0 border-l ${i % 5 === 0 ? 'h-3.5 border-white/25' : 'h-2 border-white/12'}`} />
            ))}
          </div>

          <div key={tab} className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v, i) => (
              <div key={v.id} className="fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                <VideoThumb video={v} rounded="rounded-[16px]" playSize={52}>
                  <span className="absolute right-2.5 bottom-2.5 rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white">{v.length}</span>
                </VideoThumb>
                <p className="mt-3 line-clamp-1 px-1 text-[14.5px] font-semibold text-white">{v.title}</p>
                <p className="mt-0.5 px-1 text-[12.5px] text-zinc-500">
                  {creator(v.creatorId).name} · {compact(v.views)} views
                </p>
              </div>
            ))}
          </div>
        </div>

        {list.length > 6 && (
          <div className="mt-8 flex justify-center">
            <button type="button" onClick={() => setAll((a) => !a)} className="btn btn-ghost btn-sm">
              {all ? 'Show less' : `Show all ${list.length} ${tab === 'gta' ? 'GTA' : 'Roblox'} videos`}
            </button>
          </div>
        )}
      </Reveal>
    </section>
  );
}
