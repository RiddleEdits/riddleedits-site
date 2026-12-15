import { useState } from 'react';
import type { ShowcaseVideo } from '../data/content';
import { PERF_TIER } from '../utils/perf';
import { handleTiltLeave, handleTiltMove } from '../utils/tilt';

let youtubeWarmed = false;

export function warmYouTubeConnections(): void {
  if (youtubeWarmed) return;
  youtubeWarmed = true;
  for (const href of [
    'https://www.youtube-nocookie.com',
    'https://www.youtube.com',
    'https://www.google.com',
    'https://i.ytimg.com',
    'https://yt3.ggpht.com',
    'https://googleads.g.doubleclick.net',
    'https://static.doubleclick.net',
  ]) {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = href;
    link.crossOrigin = '';
    document.head.appendChild(link);
  }
  const warmFrame = document.createElement('iframe');
  warmFrame.src = 'https://www.youtube-nocookie.com/embed/5EAMyKkARdA?autoplay=0&controls=1';
  warmFrame.setAttribute('aria-hidden', 'true');
  warmFrame.tabIndex = -1;
  warmFrame.title = '';
  warmFrame.style.cssText =
    'position:fixed;width:1px;height:1px;left:-9999px;top:0;opacity:0;pointer-events:none;border:0';
  document.body.appendChild(warmFrame);
  window.setTimeout(() => warmFrame.remove(), 20000);
}

export function YouTubePlayer({ id, title }: { id: string; title: string }) {
  const origin = typeof location !== 'undefined' ? encodeURIComponent(location.origin) : '';
  return (
    <div className="ytp">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&controls=1&modestbranding=1&iv_load_policy=3&playsinline=1&fs=1&enablejsapi=1&origin=${origin}`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        className="absolute inset-0 w-full h-full"
      />
      <span className="ytp-block ytp-block-top" aria-hidden="true" />
      <span className="ytp-block ytp-block-logo" aria-hidden="true" />
    </div>
  );
}

function PlayChip() {
  return (
    <span className="play-chip" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
        <path d="M7 4v16l13-8z" />
      </svg>
    </span>
  );
}

export function FeaturedVideoCard({ video }: { video: ShowcaseVideo }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div
      className="bp press video-cell featured-video"
      data-tilt="4"
      onMouseMove={handleTiltMove}
      onMouseLeave={handleTiltLeave}
    >
      <span className="vf vf-tl" aria-hidden="true" />
      <span className="vf vf-tr" aria-hidden="true" />
      <span className="vf vf-bl" aria-hidden="true" />
      <span className="vf vf-br" aria-hidden="true" />
      <div className="press-face video-section">
        <div className="press-light" aria-hidden="true" />
        {playing ? (
          <div className="video-frame">
            <span className="video-thumb">
              <YouTubePlayer id={video.id} title={video.title} />
            </span>
          </div>
        ) : (
          <button
            type="button"
            onPointerEnter={warmYouTubeConnections}
            onTouchStart={warmYouTubeConnections}
            onFocus={warmYouTubeConnections}
            onClick={() => setPlaying(true)}
            aria-label={`Play ${video.title}`}
            className="video-frame"
          >
            <span className="video-thumb">
              <img
                src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
                alt=""
                decoding="async"
                fetchPriority="high"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fb) {
                    img.style.visibility = 'hidden';
                  } else {
                    img.dataset.fb = '1';
                    img.src = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <PlayChip />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

const YT_QUALITY = PERF_TIER === 'high' ? 'maxresdefault' : 'sddefault';

export function VideoThumb({ video, className = '' }: { video: ShowcaseVideo; className?: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className={`vs-thumb ${className}`}>
      {playing ? (
        <YouTubePlayer id={video.id} title={video.title} />
      ) : (
        <button
          type="button"
          className="vs-play"
          onPointerEnter={warmYouTubeConnections}
          onTouchStart={warmYouTubeConnections}
          onFocus={warmYouTubeConnections}
          onClick={() => setPlaying(true)}
          aria-label={`Play ${video.title}`}
        >
          <img
            src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth <= 200 && !img.dataset.fb) {
                img.dataset.fb = '1';
                img.src = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
              }
            }}
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.dataset.fb) {
                img.dataset.fb = '1';
                img.src = `https://i.ytimg.com/vi_webp/${video.id}/${YT_QUALITY}.webp`;
              } else if (img.dataset.fb === '1') {
                img.dataset.fb = '2';
                img.src = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
              } else {
                img.style.visibility = 'hidden';
              }
            }}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <PlayChip />
        </button>
      )}
    </div>
  );
}
