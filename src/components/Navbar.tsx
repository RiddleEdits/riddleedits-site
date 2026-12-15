import { motion, MotionConfig, useScroll, useTransform } from 'motion/react';
import { CtaButton } from './CtaButton';

const NAV_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Navbar() {
  const { scrollY } = useScroll();
  const bgOpacity = useTransform(scrollY, [0, 24], [0, 1]);
  const borderOpacity = useTransform(scrollY, [0, 24], [0, 0.5]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.nav
        className="topbar fixed top-0 left-0 right-0 z-50"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: NAV_EASE }}
      >
        <div className="topbar-inner glass-heavy w-full flex items-center relative">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-dominant pointer-events-none"
            style={{ opacity: bgOpacity }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              boxShadow: 'inset 0 -1px 0 rgba(255,255,255,0.18)',
              opacity: borderOpacity,
            }}
          />
          <a
            href="#top"
            className="flex-1 relative flex items-center gap-2.5 sm:gap-3 no-underline min-w-0"
            aria-label="RiddleEdits"
          >
            <img
              src={`${import.meta.env.BASE_URL}logo.webp`}
              alt=""
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover flex-shrink-0 ring-1 ring-white/10"
            />
            <span className="no-emoji font-bold text-[15px] sm:text-base tracking-tight text-secondary truncate">
              RiddleEdits
            </span>
          </a>
          <div className="relative flex-shrink-0 topbar-cta">
            <CtaButton />
          </div>
        </div>
      </motion.nav>
    </MotionConfig>
  );
}
