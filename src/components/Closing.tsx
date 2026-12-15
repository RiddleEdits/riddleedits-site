import { useState } from 'react';
import { FAQ, SITE } from '../data/content';
import { Button, Logo, Reveal, SectionTitle } from './ui';

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative px-4 pt-20 pb-10 sm:px-5">
      <SectionTitle before="Quick" clip="answers" />
      <div className="mx-auto mt-12 max-w-[760px] space-y-2.5">
        {FAQ.map((f, i) => {
          const isOpen = open === i;
          return (
            <Reveal key={f.q} delay={i * 60} className="panel overflow-hidden rounded-[18px]">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-6 px-5 py-4 text-left sm:px-6 sm:py-5"
              >
                <span className="text-[15.5px] font-semibold text-white sm:text-[16.5px]">{f.q}</span>
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ring-1 transition-all duration-500 ease-[var(--ease-out)] ${
                    isOpen ? 'rotate-45 bg-[#2f7bff] ring-[#2f7bff]' : 'bg-white/[0.04] ring-white/15'
                  }`}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </button>
              <div className="grid transition-[grid-template-rows] duration-500 ease-[var(--ease-out)]" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}>
                <div className="overflow-hidden">
                  <p className="px-5 pb-5 text-[15px] leading-relaxed text-zinc-400 sm:px-6">{f.a}</p>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <footer className="relative overflow-hidden px-5 pt-28 pb-10">
      <div className="pointer-events-none absolute bottom-[-30%] left-1/2 h-[520px] w-[1100px] -translate-x-1/2 rounded-full bg-[#2f7bff]/[0.16] blur-[140px]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_60%_70%_at_50%_70%,#000_30%,transparent_80%)]"
      />

      <div className="relative mx-auto flex max-w-[1100px] flex-col items-center text-center">
        <Reveal as="h2" className="title text-[44px] sm:text-[78px] lg:text-[104px]">
          Let’s make your
          <br />
          <span className="clip">next one hit.</span>
        </Reveal>
        <Reveal as="p" delay={100} className="mt-7 max-w-[440px] text-[16px] leading-relaxed text-zinc-400">
          Book a quick call. Tell me about your channel and I’ll tell you how I’d edit it.
        </Reveal>
        <Reveal delay={180} className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
          <Button href={SITE.booking} external>
            Book a call
          </Button>
          <Button href={`mailto:${SITE.email}`} variant="ghost" arrow={false} className="!font-sans !text-[14px] !font-medium !tracking-normal !normal-case">
            {SITE.email}
          </Button>
        </Reveal>
      </div>

      <div className="relative mx-auto mt-28 flex max-w-[1240px] flex-col items-center justify-between gap-5 border-t border-white/[0.07] pt-7 sm:flex-row">
        <a href="#top" className="flex items-center gap-2.5">
          <Logo size={28} />
          <span className="font-display text-[16px] font-bold tracking-[-0.02em] text-white">RiddleEdits</span>
        </a>
        <div className="flex items-center gap-6 text-[13.5px] text-zinc-500">
          <a href={SITE.x} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
            X
          </a>
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
            Instagram
          </a>
          <a href={`mailto:${SITE.email}`} className="transition-colors hover:text-white">
            Email
          </a>
          <span>© {new Date().getFullYear()} RiddleEdits</span>
        </div>
      </div>
    </footer>
  );
}
