import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import {
  CLIENTS,
  FEATURED_CLIENT_NAMES,
  MORE_STACK_NAMES,
  type ClientItem,
} from '../data/content';
import { handleTiltLeave, handleTiltMove } from '../utils/tilt';
import { CrayonHighlight } from './CrayonHighlight';
import { CtaButton } from './CtaButton';

const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function ClientCard({
  client,
  index,
  extra = false,
}: {
  client: ClientItem;
  index: number;
  extra?: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={`press metal-cell${extra ? ' cl-9' : ''}`}
      onMouseMove={handleTiltMove}
      onMouseLeave={handleTiltLeave}
      initial={reduced ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, delay: index * 0.07, ease: CARD_EASE }}
    >
      <div className="press-face metal-card client-section">
        <div className="press-light" aria-hidden="true" />
        <div className="metal-photo">
          <img
            src={client.avatar} referrerPolicy="no-referrer"
            alt={client.name}
            loading="lazy"
            decoding="async"
            width={400}
            height={400}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="client-meta">
          <p className="text-white text-base font-semibold leading-tight truncate">{client.name}</p>
          <p className="text-white/60 text-sm font-medium leading-tight mt-1">
            {client.subs} subscribers
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function MoreCreatorsRow({ list }: { list: ClientItem[] }) {
  const stack = MORE_STACK_NAMES.map((name) => list.find((c) => c.name === name)).filter(
    (c): c is ClientItem => Boolean(c),
  );

  return (
    <div
      className="cl-more"
      aria-label={`Also worked with ${list.map((c) => c.name).join(', ')}`}
    >
      <div className="cl-stack" aria-hidden="true">
        {stack.map((client) => (
          <span key={client.name} className="cl-face">
            <img
              src={client.avatar} referrerPolicy="no-referrer"
              alt=""
              loading="lazy"
              decoding="async"
              width={64}
              height={64}
            />
          </span>
        ))}
        <span className="cl-face cl-plus">
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
      </div>
      <p className="cl-more-text">and more creators</p>
    </div>
  );
}

export function ClientsSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const inView = useInView(headRef, { once: true, margin: '-80px' });

  const featured = FEATURED_CLIENT_NAMES.map((name) =>
    CLIENTS.find((c) => c.name === name),
  ).filter((c): c is ClientItem => Boolean(c));
  const remaining = CLIENTS.filter((c) => !FEATURED_CLIENT_NAMES.includes(c.name));
  const ninth = remaining.find((c) => c.name === 'Guiny') || remaining[0];

  return (
    <section id="clients" className="pt-24 pb-20 px-6 relative z-10">
      <motion.div
        ref={headRef}
        className="text-center mb-12 cl-head"
        initial={{ opacity: 0, y: 30 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8 }}
      >
        <h2 className="font-bold text-4xl md:text-5xl text-secondary">
          Worked with amazing <CrayonHighlight>creators like you</CrayonHighlight>
        </h2>
      </motion.div>

      <div className="page-w mx-auto">
        <div className="bp metal-panel metal-grid">
          {featured.map((client, idx) => (
            <ClientCard key={client.name} client={client} index={idx} />
          ))}
          {ninth && <ClientCard client={ninth} index={8} extra />}
        </div>
        <MoreCreatorsRow list={remaining} />
      </div>

      <div className="text-center mt-16">
        <CtaButton />
      </div>
    </section>
  );
}
