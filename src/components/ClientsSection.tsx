import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { CLIENTS, FEATURED_CLIENT_NAMES, type ClientItem } from '../data/content';
import { CrayonHighlight } from './CrayonHighlight';
import { CtaButton } from './CtaButton';

const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function ClientRow({ client, index }: { client: ClientItem; index: number }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className="cl-row"
      initial={reduced ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay: index * 0.06, ease: CARD_EASE }}
    >
      <span className="cl-row-ph">
        <img
          src={client.avatar}
          referrerPolicy="no-referrer"
          alt={client.name}
          loading="lazy"
          decoding="async"
          width={128}
          height={128}
        />
      </span>
      <span className="cl-row-meta">
        <span className="cl-row-name">{client.name}</span>
        <span className="cl-row-subs">
          <b>{client.subs}</b> subscribers
        </span>
      </span>
    </motion.div>
  );
}

export function ClientsSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const inView = useInView(headRef, { once: true, margin: '-80px' });

  const featured = FEATURED_CLIENT_NAMES.map((name) =>
    CLIENTS.find((c) => c.name === name),
  ).filter((c): c is ClientItem => Boolean(c));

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
          Worked with <CrayonHighlight>amazing</CrayonHighlight> creators like you
        </h2>
      </motion.div>

      <div className="page-w mx-auto">
        <div className="cl-rows">
          {featured.map((client, idx) => (
            <ClientRow key={client.name} client={client} index={idx} />
          ))}
        </div>
      </div>

      <div className="text-center mt-16">
        <CtaButton />
      </div>
    </section>
  );
}
