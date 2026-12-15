import { useEffect, useState } from 'react';
import { SITE } from '../data/content';
import { Button, Logo } from './ui';

const LINKS = [
  { href: '#work', label: 'Work' },
  { href: '#creators', label: 'Creators' },
  { href: '#reviews', label: 'Reviews' },
  { href: '#faq', label: 'FAQ' }
];

export default function Topbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled ? 'border-b border-white/[0.07] bg-[#09090b]/75 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5" aria-label="RiddleEdits, back to top">
          <Logo size={34} />
          <span className="font-display text-[19px] font-bold tracking-[-0.02em] text-white">RiddleEdits</span>
        </a>

        <ul className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="block rounded-full px-4 py-1.5 text-[13.5px] font-medium text-zinc-400 transition-colors hover:bg-white/[0.07] hover:text-white">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <Button href={SITE.booking} external size="sm">
          Work with me
        </Button>
      </nav>
    </header>
  );
}
