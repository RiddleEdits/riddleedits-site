import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { WORK_VIDEOS, type ShowcaseVideo } from '../data/content';
import { CrayonHighlight } from './CrayonHighlight';
import { CtaButton } from './CtaButton';
import { VideoThumb } from './YouTubeEmbed';

const ROW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function WorkRow({ video, index }: { video: ShowcaseVideo; index: number }) {
  const reduced = useReducedMotion();
  const quote = video.proof?.quote;

  return (
    <motion.article
      className="wr-row"
      initial={reduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, delay: index * 0.06, ease: ROW_EASE }}
    >
      <div className="wr-info">
        <h3 className="wr-title">{video.title}</h3>

        <div className="wr-chan">
          {video.avatar && (
            <img src={video.avatar} referrerPolicy="no-referrer" alt="" loading="lazy" decoding="async" className="wr-pfp" />
          )}
          <span className="wr-chan-text">
            <span className="wr-chan-name">{video.client}</span>
            {video.subs && <span className="wr-chan-subs">{video.subs} subscribers</span>}
          </span>
        </div>

        {video.views && (
          <div className="wr-stats">
            <span className="wr-views">
              <span className="wr-views-n">{video.views}</span>
              <span className="wr-views-l">views</span>
            </span>
            {video.outlier && (
              <span className="outlier-tag">↗ {video.outlier.replace(/x$/i, '×')} outlier</span>
            )}
          </div>
        )}

        {quote && (
          <figure className="wr-quote">
            <figcaption className="wr-quote-name">{video.client}</figcaption>
            <blockquote className="wr-quote-text">{quote}</blockquote>
          </figure>
        )}
      </div>

      <div className="wr-media">
        <VideoThumb video={video} />
      </div>
    </motion.article>
  );
}

export function WorkSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const inView = useInView(headRef, { once: true, margin: '-80px' });

  return (
    <section id="work" className="px-6 relative z-10 scroll-mt-24 vs-section">
      <div className="relative">
        <motion.div
          ref={headRef}
          className="text-center vs-head px-6"
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className="font-bold text-4xl md:text-5xl text-secondary">
            Videos I&apos;ve <CrayonHighlight>worked</CrayonHighlight> on
          </h2>
        </motion.div>

        <div className="wr-list page-w mx-auto">
          {WORK_VIDEOS.map((video, idx) => (
            <WorkRow key={video.id} video={video} index={idx} />
          ))}
        </div>

        <div className="text-center vs-cta">
          <CtaButton />
        </div>
      </div>
    </section>
  );
}
