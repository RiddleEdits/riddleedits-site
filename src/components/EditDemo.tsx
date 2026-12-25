import { useEffect, useRef, useState } from 'react';
import { CrayonHighlight } from './CrayonHighlight';

/** To change the example, replace the files in public/video and keep their names. */
const dir = `${import.meta.env.BASE_URL}video/`;
const AV1 = 'video/mp4; codecs="av01.0.09M.10"';

/** The AV1 file is sharper at the same size, but only worth it where it plays smoothly. */
async function playsAv1(): Promise<boolean> {
  try {
    const r = await navigator.mediaCapabilities.decodingInfo({
      type: 'file',
      video: { contentType: AV1, width: 1920, height: 1080, bitrate: 3_100_000, framerate: 60 },
    });
    return r.supported && r.smooth && (r.powerEfficient || window.innerWidth >= 1024);
  } catch {
    return false;
  }
}

/** The same intro, raw and edited. The switch picks which one plays, with sound. */
export function EditDemo() {
  const [edited, setEdited] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [files, setFiles] = useState<{ raw: string; edited: string } | null>(null);

  const screenRef = useRef<HTMLDivElement>(null);
  const rawRef = useRef<HTMLVideoElement>(null);
  const editedRef = useRef<HTMLVideoElement>(null);
  const now = useRef({
    edited: false,
    /** Should be playing whenever it is on screen */
    want: false,
    sound: false,
    /** The visitor muted it on purpose, so the switch must not turn sound back on */
    muted: false,
    seen: false,
  });

  const active = () => (now.current.edited ? editedRef : rawRef).current;

  const start = () => {
    const v = active();
    if (!v) return;
    v.muted = !now.current.sound;
    v.play().catch((err: DOMException) => {
      if (err.name !== 'NotAllowedError') return;
      // sound was blocked: play silently rather than not at all
      now.current.sound = false;
      setSound(false);
      v.muted = true;
      v.play().catch(() => {
        now.current.want = false;
        setPlaying(false);
      });
    });
  };

  const play = (on: boolean) => {
    now.current.want = on;
    setPlaying(on);
    if (on) start();
    else active()?.pause();
  };

  /** Browsers only allow sound after a click, and this is that click. */
  const pick = (on: boolean) => {
    const n = now.current;
    const old = active();
    old?.pause();
    if (old) old.currentTime = 0;
    n.edited = on;
    n.sound = !n.muted;
    setEdited(on);
    setSound(n.sound);
    setWaiting(false);
    const v = active();
    if (v) v.currentTime = 0;
    play(true);
    if (on && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      screenRef.current?.animate(
        [{ transform: 'scale(.955)' }, { transform: 'scale(1.014)', offset: 0.55 }, { transform: 'none' }],
        { duration: 460, easing: 'cubic-bezier(.2,.8,.3,1)' },
      );
    }
  };

  const toggleSound = () => {
    const n = now.current;
    n.sound = !n.sound;
    n.muted = !n.sound;
    setSound(n.sound);
    const v = active();
    if (v) v.muted = !n.sound;
  };

  /* load the videos just before they are needed, play only while on screen */
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    let gone = false;

    const loader = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        loader.disconnect();
        void playsAv1().then((av1) => {
          if (!gone) setFiles({ raw: `${dir}raw.mp4`, edited: `${dir}${av1 ? 'edited.av1.mp4' : 'edited.mp4'}` });
        });
      },
      { rootMargin: '900px 0px' },
    );
    loader.observe(screen);
    return () => {
      gone = true;
      loader.disconnect();
    };
  }, []);

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen || !files) return;
    const n = now.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const watcher = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) {
          active()?.pause();
          return;
        }
        if (!n.seen) {
          n.seen = true;
          n.want = !calm;
          setPlaying(!calm);
        }
        if (n.want) start();
      },
      { threshold: 0.35 },
    );
    watcher.observe(screen);
    return () => watcher.disconnect();
  }, [files]);

  const video = (isEdited: boolean) => ({
    className: isEdited === edited ? 'on' : undefined,
    src: files?.[isEdited ? 'edited' : 'raw'],
    poster: `${dir}${isEdited ? 'edited' : 'raw'}.jpg`,
    'aria-label': isEdited ? 'The intro after editing' : 'The intro before editing',
    'aria-hidden': isEdited !== edited,
    preload: 'auto',
    muted: true,
    loop: true,
    playsInline: true,
    disablePictureInPicture: true,
    onClick: () => play(!playing),
    onWaiting: () => isEdited === now.current.edited && setWaiting(true),
    onPlaying: () => isEdited === now.current.edited && setWaiting(false),
  });

  return (
    <section id="edit" className="px-6 relative z-10 scroll-mt-24 vs-section ed-sec">
      <div className="text-center vs-head px-6">
        <h2 className="font-bold text-4xl md:text-5xl text-secondary">
          See what the <CrayonHighlight>edit</CrayonHighlight> does
        </h2>
      </div>

      <div className="ed">
        <div className={`ed-seg${edited ? ' is-edited' : ''}`} role="group" aria-label="Version">
          <i aria-hidden="true" />
          <button type="button" aria-pressed={!edited} onClick={() => pick(false)}>Raw</button>
          <button type="button" aria-pressed={edited} onClick={() => pick(true)}>Edited</button>
        </div>

        <div className="ed-screen" ref={screenRef}>
          <video ref={rawRef} {...video(false)} />
          <video ref={editedRef} {...video(true)} />

          <button
            type="button"
            className={`ed-btn is-play${waiting && playing ? ' is-wait' : ''}`}
            onClick={() => play(!playing)}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              {playing ? <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /> : <path d="M4 1.8v12.4L14 8z" />}
            </svg>
          </button>
          <button type="button" className="ed-btn is-sound" onClick={toggleSound} aria-label={sound ? 'Turn sound off' : 'Turn sound on'}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 6.8h2.6L9 3.6v10.8L5.1 11.2H2.5z" fill="currentColor" />
              {sound ? <path d="M11.7 6.4a3.8 3.8 0 010 5.2M13.9 4.3a6.8 6.8 0 010 9.4" /> : <path d="M12.2 7l4 4M16.2 7l-4 4" />}
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
