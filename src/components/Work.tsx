import type React from 'react';
import { SITE, VIDEOS, compact, creator, quoteFor } from '../data/content';
import { Confetti, Tilt } from './fx';
import { Avatar, Button, Reveal, SectionTitle, VideoThumb } from './ui';

const video = (id: string) => VIDEOS.find((v) => v.id === id)!;

/** A message from the creator, like a DM. */
function Message({ creatorId, className = '' }: { creatorId: string; className?: string }) {
  const c = creator(creatorId);
  return (
    <div className={`rounded-[16px] border border-white/15 bg-[#0d0d10] p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] ${className}`}>
      <div className="flex gap-3">
        <Avatar id={c.id} size={40} />
        <div className="min-w-0">
          <p className="text-[14.5px] font-semibold text-white">{c.name}</p>
          <p className="mt-1 text-[15px] leading-snug text-zinc-200">{quoteFor(creatorId)?.quote}</p>
        </div>
      </div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-[#ffd60a] px-2.5 py-1 font-display text-[10.5px] font-extrabold tracking-[0.06em] text-black uppercase">{children}</span>;
}

function Stats({ id, badge }: { id: string; badge: string }) {
  const v = video(id);
  const c = creator(v.creatorId);
  return (
    <div>
      <h3 className="font-display text-[20px] leading-tight font-bold tracking-[-0.02em] text-white sm:text-[23px]">{v.title}</h3>
      <div className="mt-2.5 flex items-center gap-2.5">
        <Avatar id={c.id} size={30} />
        <div className="leading-tight">
          <p className="text-[13.5px] font-semibold text-white">{c.name}</p>
          <p className="text-[11.5px] text-zinc-500">{c.subs} subscribers</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p className="font-display text-[34px] leading-none font-bold tracking-[-0.04em] text-white">
          {compact(v.views)}
          <span className="ml-1.5 font-sans text-[13px] font-medium tracking-normal text-zinc-500">views</span>
        </p>
        <Badge>{badge}</Badge>
      </div>
    </div>
  );
}

const card = 'rounded-[22px] border border-white/[0.09] bg-gradient-to-b from-[#1a1a1f] to-[#121216] p-2';

export default function Work() {
  return (
    <section id="work" className="relative px-4 pt-20 pb-24 sm:px-5">
            <SectionTitle before="Videos I’ve" clip="worked on" />

      <div className="mx-auto mt-12 flex max-w-[1000px] flex-col gap-4">
        {/* 1: video + the creator's message */}
        <Reveal className={`${card} grid items-center gap-4 md:grid-cols-2`}>
          <Tilt max={4}>
            <VideoThumb video={video('hbrOQRLRL_E')} rounded="rounded-[16px]" />
          </Tilt>
          <div className="relative px-3 pb-4 md:px-6 md:py-10">
            <Confetti />
            <Message creatorId="miloblox" className="relative" />
            <p className="relative mt-4 text-[13.5px] text-zinc-500">
              {compact(video('hbrOQRLRL_E').views)} views on “{video('hbrOQRLRL_E').title}”
            </p>
          </div>
        </Reveal>

        {/* 2: numbers + message, video on the right */}
        <Reveal className={`${card} grid items-center gap-4 md:grid-cols-2`}>
          <div className="order-2 px-4 pb-5 md:order-1 md:px-7 md:py-6">
            <Stats id="Z5IkrpwLtHU" badge="11X his usual views" />
            <Message creatorId="beckblox" className="mt-5" />
          </div>
          <div className="order-1 md:order-2">
            <Tilt max={4}>
            <VideoThumb video={video('Z5IkrpwLtHU')} rounded="rounded-[16px]" />
          </Tilt>
          </div>
        </Reveal>

        {/* 3: video + numbers */}
        <Reveal className={`${card} grid items-center gap-4 md:grid-cols-2`}>
          <Tilt max={4}>
            <VideoThumb video={video('rJdJbEmO-ko')} rounded="rounded-[16px]" />
          </Tilt>
          <div className="px-4 pb-5 md:px-7 md:pb-0">
            <Stats id="rJdJbEmO-ko" badge="3.9X his subscribers" />
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-10 flex justify-center">
        <Button href={SITE.booking} external>
          Work with me
        </Button>
      </Reveal>
    </section>
  );
}
