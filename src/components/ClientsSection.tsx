import { CLIENTS, FEATURED_CLIENT_NAMES, type ClientItem } from '../data/content';
import { CrayonHighlight } from './CrayonHighlight';
import { CtaButton } from './CtaButton';

function ClientRow({ client }: { client: ClientItem }) {
  return (
    <div className="cl-row">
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
    </div>
  );
}

export function ClientsSection() {
  const featured = FEATURED_CLIENT_NAMES.map((name) =>
    CLIENTS.find((c) => c.name === name),
  ).filter((c): c is ClientItem => Boolean(c));

  return (
    <section id="clients" className="pt-24 pb-20 px-6 relative z-10">
      <div className="text-center mb-12 cl-head">
        <h2 className="font-bold text-4xl md:text-5xl text-secondary">
          Worked with <CrayonHighlight>amazing</CrayonHighlight> creators like you
        </h2>
      </div>

      <div className="page-w mx-auto">
        <div className="cl-rows">
          {featured.map((client) => (
            <ClientRow key={client.name} client={client} />
          ))}
        </div>
      </div>

      <div className="text-center mt-16">
        <CtaButton />
      </div>
    </section>
  );
}
