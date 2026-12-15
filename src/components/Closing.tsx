import { SITE } from '../data/content';
import { Button, Reveal } from './ui';

export default function Closing() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] px-5 pt-20 pb-12">
      <div className="pointer-events-none absolute bottom-[-40%] left-1/2 h-[460px] w-[1000px] -translate-x-1/2 rounded-full bg-[#2f7bff]/[0.14] blur-[130px]" />
      <div className="relative flex flex-col items-center text-center">
        <Reveal as="h2" className="title text-[46px] sm:text-[80px] lg:text-[100px]">
          Let’s make your
          <br />
          <span className="bg-gradient-to-b from-[#7fb3ff] to-[#2f7bff] bg-clip-text text-transparent">next video hit?</span>
        </Reveal>
        <Reveal delay={120} className="mt-9">
          <Button href={SITE.booking} external>
            Work with me
          </Button>
        </Reveal>
        <p className="mt-14 text-[12.5px] text-zinc-600">© {new Date().getFullYear()} RiddleEdits</p>
      </div>
    </footer>
  );
}
