import type React from 'react';
import { SITE, VIDEOS, compact, creator, quoteFor } from '../data/content';
import { Avatar, Button, Reveal, SectionTitle, VideoThumb } from './ui';

type Proof =
  | { kind: 'jump'; before: string; beforeShare: number; after: string }
  | { kind: 'months'; months: { label: string; value: string; share: number }[] }
  | { kind: 'dm' }
  | { kind: 'turnaround'; hours: number };

interface Feature {
  videoId: string;
  badge: string;
  badgeTone: 'green' | 'blue' | 'amber';
  note: string;
  proof: Proof;
}

const FEATURES: Feature[] = [
  {
    videoId: 'Z5IkrpwLtHU',
    badge: '11X his usual views',
    badgeTone: 'green',
    note: 'Our first video together. His uploads were doing 200–300K before this one.',
    proof: { kind: 'jump', before: '200–300K', beforeShare: 0.09, after: compact(VIDEOS.find((v) => v.id === 'Z5IkrpwLtHU')!.views) }
  },
  {
    videoId: 'rJdJbEmO-ko',
    badge: '2.2X monthly views',
    badgeTone: 'green',
    note: 'Hours of gameplay from 2–3 POVs, cut down to 10–20 minutes. Channel views per month:',
    proof: {
      kind: 'months',
      months: [
        { label: 'Month 1', value: '900K', share: 0.45 },
        { label: 'Month 2', value: '2M', share: 1 },
        { label: 'Month 3, first 15 days', value: '1.1M', share: 0.55 }
      ]
    }
  },
  {
    videoId: 'hbrOQRLRL_E',
    badge: 'Myth-busting format',
    badgeTone: 'blue',
    note: 'Competitive Rivals videos: challenges, tournaments and update breakdowns.',
    proof: { kind: 'dm' }
  },
  {
    videoId: 'I7xN1RP9zKw',
    badge: '12-hour delivery',
    badgeTone: 'amber',
    note: 'He needed one video and he needed it fast.',
    proof: { kind: 'turnaround', hours: 12 }
  }
];

const TONES = {
  green: 'bg-emerald-400/15 text-emerald-300 ring-emerald-300/25',
  blue: 'bg-[#2f7bff]/18 text-[#9cc3ff] ring-[#8cbaff]/25',
  amber: 'bg-amber-400/15 text-amber-300 ring-amber-300/25'
};

function ProofBlock({ proof, creatorId }: { proof: Proof; creatorId: string }) {
  if (proof.kind === 'jump')
    return (
      <div className="space-y-3.5">
        <Bar label="Before" value={proof.before} share={proof.beforeShare} muted />
        <Bar label="First video with me" value={proof.after} share={1} />
      </div>
    );

  if (proof.kind === 'months')
    return (
      <div className="flex h-[170px] items-end gap-3 pt-8 sm:gap-4">
        {proof.months.map((m, i) => (
          <div key={m.label} className="flex h-full flex-1 flex-col justify-end">
            <div className="relative flex-1">
              <div
                className={`grow-y absolute inset-x-0 bottom-0 rounded-t-[10px] ${i === 1 ? 'bg-gradient-to-t from-[#1f66e8] to-[#5aa2ff]' : 'bg-white/[0.12]'}`}
                style={{ '--h': `${m.share * 100}%`, '--gd': `${200 + i * 120}ms` } as React.CSSProperties}
              >
                <p className="absolute -top-7 left-0 font-display text-[18px] font-bold text-white sm:text-[20px]">{m.value}</p>
              </div>
            </div>
            <p className="mt-2 min-h-[28px] text-[11.5px] leading-tight text-zinc-500">{m.label}</p>
          </div>
        ))}
      </div>
    );

  if (proof.kind === 'dm') {
    const c = creator(creatorId);
    return (
      <div className="rounded-[16px] bg-[#1c1d22] p-4 ring-1 ring-white/[0.07]">
        <div className="flex gap-3">
          <Avatar id={creatorId} size={40} />
          <div className="min-w-0">
            <p className="text-[14px]">
              <span className="font-semibold text-white">{c.name}</span>
              <span className="ml-2 text-[11.5px] text-zinc-500">sent you a message</span>
            </p>
            <p className="mt-1 text-[15px] leading-snug text-zinc-200">{quoteFor(creatorId)?.quote}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[16px] bg-white/[0.03] p-4 ring-1 ring-white/[0.07]">
      <div className="flex items-center justify-between text-[12px] font-medium text-zinc-400">
        <span>Footage in</span>
        <span>Final edit delivered</span>
      </div>
      <div className="relative my-3 h-2 rounded-full bg-white/[0.07]">
        <div className="grow-x absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-300 to-amber-500" style={{ '--w': '100%' } as React.CSSProperties} />
        <span className="absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-amber-300 bg-[#09090b]" />
        <span className="absolute top-1/2 right-0 h-4 w-4 -translate-y-1/2 rounded-full bg-amber-400" />
      </div>
      <p className="text-center font-display text-[30px] font-bold tracking-[-0.03em] text-white">
        {proof.hours} hours <span className="text-[15px] font-semibold text-zinc-500">start to finish</span>
      </p>
    </div>
  );
}

function Bar({ label, value, share, muted = false }: { label: string; value: string; share: number; muted?: boolean }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[12.5px] font-medium text-zinc-400">{label}</span>
        <span className={`font-display text-[17px] font-bold ${muted ? 'text-zinc-400' : 'text-white'}`}>{value}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`grow-x h-full rounded-full ${muted ? 'bg-white/25' : 'bg-gradient-to-r from-emerald-500 to-emerald-300'}`}
          style={{ '--w': `${share * 100}%` } as React.CSSProperties}
        />
      </div>
    </div>
  );
}

function FeatureRow({ f, flip }: { f: Feature; flip: boolean }) {
  const v = VIDEOS.find((x) => x.id === f.videoId)!;
  const c = creator(v.creatorId);
  return (
    <Reveal className="panel grid items-center gap-2 rounded-[28px] p-2 lg:grid-cols-[1.12fr_1fr]">
      <div className={flip ? 'lg:order-2' : ''}>
        <VideoThumb video={v} rounded="rounded-[22px]">
          <span className="absolute right-3 bottom-3 rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">{v.length}</span>
        </VideoThumb>
      </div>

      <div className="px-4 pt-4 pb-5 sm:px-7 sm:py-7">
        <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5">
          <Avatar id={c.id} size={34} className="ring-1 ring-white/15" />
          <span className="text-left leading-tight">
            <span className="block text-[14px] font-semibold text-white">{c.name}</span>
            <span className="block text-[12px] text-zinc-500">{c.subs} subscribers</span>
          </span>
        </a>
        <h3 className="mt-4 font-display text-[21px] leading-[1.2] font-bold tracking-[-0.02em] text-white text-balance sm:text-[24px]">{v.title}</h3>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="font-display text-[34px] leading-none font-bold tracking-[-0.04em] text-white">
            {compact(v.views)}
            <span className="ml-1.5 font-sans text-[13px] font-medium tracking-normal text-zinc-500">views</span>
          </p>
          <span className={`rounded-full px-2.5 py-1 font-display text-[10.5px] font-bold tracking-[0.12em] uppercase ring-1 ${TONES[f.badgeTone]}`}>{f.badge}</span>
        </div>
        <p className="mt-4 mb-5 text-[14.5px] leading-relaxed text-zinc-400">{f.note}</p>
        <ProofBlock proof={f.proof} creatorId={c.id} />
      </div>
    </Reveal>
  );
}

export default function Work() {
  return (
    <section id="work" className="relative px-4 pt-20 pb-24 sm:px-5">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <SectionTitle before="Edits that" clip="moved the numbers" />
      <Reveal as="p" delay={80} className="mx-auto mt-5 max-w-[480px] text-center text-[15.5px] leading-relaxed text-zinc-400">
        A few videos I edited, and what happened after.
      </Reveal>

      <div className="mx-auto mt-14 flex max-w-[1080px] flex-col gap-5">
        {FEATURES.map((f, i) => (
          <FeatureRow key={f.videoId} f={f} flip={i % 2 === 1} />
        ))}
      </div>

      <Reveal className="mt-12 flex justify-center">
        <Button href={SITE.booking} external>
          Work with me
        </Button>
      </Reveal>
    </section>
  );
}
