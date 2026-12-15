import React, { useEffect, useRef, useState } from 'react';
import { creator, thumb, type Video } from '../data/content';

/** Fades children up when they scroll into view. */
export function Reveal({
  children,
  delay = 0,
  className = '',
  as: Tag = 'div'
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: React.ElementType;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('in');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ '--d': `${delay}ms` } as React.CSSProperties}>
      {children}
    </Tag>
  );
}

export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg className={`arrow ${className}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function Button({
  href,
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  arrow = true,
  external = false
}: {
  href: string;
  children: React.ReactNode;
  variant?: 'primary' | 'ghost';
  size?: 'md' | 'sm';
  className?: string;
  arrow?: boolean;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`}
    >
      <span>{children}</span>
      {arrow && <Arrow />}
    </a>
  );
}

/** Big uppercase section title. Put the highlighted words in `clip`. */
export function SectionTitle({ before, clip, after, className = '' }: { before?: string; clip: string; after?: string; className?: string }) {
  return (
    <Reveal as="h2" className={`title text-center text-[34px] sm:text-[48px] lg:text-[56px] ${className}`}>
      {before && <>{before} </>}
      <span className="clip">{clip}</span>
      {after && <> {after}</>}
    </Reveal>
  );
}

export function Avatar({ id, size = 36, className = '' }: { id: string; size?: number; className?: string }) {
  const c = creator(id);
  return (
    <img
      src={c.avatar}
      alt={c.name}
      referrerPolicy="no-referrer"
      loading="lazy"
      width={size}
      height={size}
      className={`shrink-0 rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/** HD thumbnail that falls back to the standard one when a video has no HD version. */
export function Thumb({ id, alt = '', className = '', eager = false }: { id: string; alt?: string; className?: string; eager?: boolean }) {
  return (
    <img
      src={thumb(id, 'max')}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={(e) => {
        const img = e.currentTarget;
        if (img.naturalWidth <= 120 && !img.dataset.fallback) {
          img.dataset.fallback = '1';
          img.src = thumb(id, 'hq');
        }
      }}
      className={className}
    />
  );
}

/** Thumbnail with a play button. Clicking plays the video right there. */
export function VideoThumb({
  video,
  className = '',
  rounded = 'rounded-2xl',
  playSize = 64,
  eager = false,
  children
}: {
  video: Pick<Video, 'id' | 'title'>;
  className?: string;
  rounded?: string;
  playSize?: number;
  eager?: boolean;
  children?: React.ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(false), [video.id]);

  if (playing)
    return (
      <div className={`relative aspect-video w-full overflow-hidden bg-black ${rounded} ${className}`}>
        <iframe
          src={`https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0&playsinline=1`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    );

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play “${video.title}”`}
      className={`group relative block aspect-video w-full overflow-hidden bg-zinc-900 ${rounded} ${className}`}
    >
      <Thumb id={video.id} eager={eager} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.04]" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
      <span className="play absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: playSize, height: playSize }}>
        <svg width={playSize * 0.34} height={playSize * 0.34} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-[8%]">
          <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
        </svg>
      </span>
      {children}
    </button>
  );
}

export function Logo({ size = 34, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}logo.webp`}
      alt=""
      width={size}
      height={size}
      className={`rounded-full object-cover ring-1 ring-white/15 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
