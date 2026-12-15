import { useEffect, useState } from 'react';
import { SITE } from '../data/content';
import { Button, Logo } from './ui';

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
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 ${
        scrolled ? 'border-b border-white/[0.07] bg-[#0a0a0c]/80 backdrop-blur-xl' : 'border-b border-transparent bg-gradient-to-b from-black/50 to-transparent'
      }`}
    >
      <nav className="flex h-[72px] items-center justify-between px-5 sm:px-10">
        <a href="#top" className="flex items-center gap-2.5" aria-label="RiddleEdits, back to top">
          <Logo size={36} />
          <span className="font-display text-[19px] font-bold tracking-[-0.02em] text-white">RiddleEdits</span>
        </a>
        <Button href={SITE.booking} external size="sm">
          Work with me
        </Button>
      </nav>
    </header>
  );
}
