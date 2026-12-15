import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { MORE_VIDEOS, type ShowcaseVideo } from '../data/content';
import { CrayonHighlight } from './CrayonHighlight';
import { VideoThumb } from './YouTubeEmbed';

const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function MoreVideoCard({ video, index }: { video: ShowcaseVideo; index: number }) {
  const reduced = useReducedMotion();

  return (
    <motion.article
      aria-label={`${video.title} by ${video.client}`}
      className="mv-card"
      initial={reduced ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.7, delay: (index % 3) * 0.06, ease: CARD_EASE }}
    >
      <VideoThumb video={video} />
      {video.vfxOnly && <span className="mv-vfx">*VFX only</span>}
    </motion.article>
  );
}

export function MoreVideosSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const inView = useInView(headRef, { once: true, margin: '-80px' });

  return (
    <section id="more-videos" className="px-6 relative z-10 scroll-mt-24 mv-section">
      <div className="relative">
        <motion.div
          ref={headRef}
          className="text-center mv-head px-6"
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className="font-bold text-4xl md:text-5xl text-secondary">
            More <CrayonHighlight>videos</CrayonHighlight>
          </h2>
        </motion.div>

        <div className="mv-frame page-w mx-auto">
          <div className="bp mv-grid">
            {MORE_VIDEOS.map((video, idx) => (
              <MoreVideoCard key={video.id} video={video} index={idx} />
            ))}
          </div>
          <span className="vf mv-vf vf-tl" aria-hidden="true" />
          <span className="vf mv-vf vf-tr" aria-hidden="true" />
          <span className="vf mv-vf vf-bl" aria-hidden="true" />
          <span className="vf mv-vf vf-br" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
