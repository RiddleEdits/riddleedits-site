const isReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const activeGlitches = new WeakMap<Element, { t: number }>();
const rand = (min: number, max: number) => min + Math.random() * (max - min);

const GLITCH_CFG = {
  intensity: 0.14,
  slices: 3,
  shift: 44,
  split: 10,
  frame: 45,
  burst: 160,
  gap: 450,
  noise: 0.48,
};

function ensureFilters(): void {
  if (document.getElementById('gl-filters')) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<svg id="gl-filters" width="0" height="0" style="position:absolute" aria-hidden="true">${[
    '1 0 0',
    '0 1 0',
    '0 0 1',
  ]
    .map((vec, idx) => {
      const mat = [0, 1, 2].map((r) => (r === idx ? vec : '0 0 0') + ' 0 0').join(' ');
      return `<filter id="gl-${'RGB'[idx]}" color-interpolation-filters="sRGB"><feColorMatrix values="${mat} 0 0 0 1 0"/></filter>`;
    })
    .join('')}</svg>`;
  if (wrap.firstChild) document.body.appendChild(wrap.firstChild);
}

function getGlitchLayer(wrap: Element): HTMLDivElement {
  let layer = wrap.querySelector<HTMLDivElement>(':scope > .gl-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'gl-layer';
    layer.setAttribute('aria-hidden', 'true');
    wrap.appendChild(layer);
  }
  return layer;
}

function cloneCta(anchor: HTMLElement): HTMLElement {
  const clone = anchor.cloneNode(true) as HTMLElement;
  clone.removeAttribute('href');
  clone.removeAttribute('data-cta');
  clone.tabIndex = -1;
  clone.querySelectorAll('canvas').forEach((c) => c.remove());
  clone.className = anchor.className + ' gl-clone';
  clone.style.transform = 'none';
  return clone;
}

function renderGlitchFrame(wrap: Element, anchor: HTMLElement): void {
  ensureFilters();
  const layer = getGlitchLayer(wrap);
  layer.textContent = '';
  layer.style.width = anchor.offsetWidth + 'px';
  layer.style.height = anchor.offsetHeight + 'px';

  const shift = GLITCH_CFG.shift * GLITCH_CFG.intensity;
  const split = GLITCH_CFG.split * GLITCH_CFG.intensity;

  const addChannel = (ch: 'R' | 'G' | 'B', clip: string, dx: number, sx: number) => {
    const el = cloneCta(anchor);
    el.style.filter = `url(#gl-${ch})`;
    el.style.mixBlendMode = 'screen';
    if (clip) el.style.clipPath = clip;
    el.style.transform = `translateX(${dx}px)${sx ? ` scaleX(${sx})` : ''}`;
    if (sx) el.style.transformOrigin = `${rand(0, 100)}% 50%`;
    layer.appendChild(el);
  };

  const addRgbSlice = (clip: string, dx: number, sp: number, sx: number) => {
    addChannel('R', clip, dx - sp, sx);
    addChannel('G', clip, dx + rand(-sp, sp) * 0.4, sx);
    addChannel('B', clip, dx + sp, sx);
  };

  const cuts = [
    0,
    ...Array.from({ length: GLITCH_CFG.slices - 1 }, () => rand(0, 100)).sort((a, b) => a - b),
    100,
  ];
  for (let i = 0; i < cuts.length - 1; i++) {
    const strong = Math.random() < 0.45;
    addRgbSlice(
      `inset(${cuts[i]}% 0 ${100 - cuts[i + 1]}% 0)`,
      strong ? rand(-shift, shift) : rand(-3, 3),
      strong ? split * rand(1, 2.5) : split * 0.6,
      Math.random() < GLITCH_CFG.noise * 0.35 ? 1 + rand(0.2, 1.5) * GLITCH_CFG.intensity : 0,
    );
  }

  const blocks = Math.round(GLITCH_CFG.noise * 5);
  for (let i = 0; i < blocks; i++) {
    const left = rand(0, 85);
    const top = rand(0, 85);
    addRgbSlice(
      `inset(${top}% ${100 - left - rand(6, 25)}% ${100 - top - rand(10, 30)}% ${left}%)`,
      rand(-shift, shift) * 1.4,
      split * 2,
      0,
    );
  }
}

function clearGlitch(wrap: Element): void {
  wrap.classList.remove('glitching');
  const layer = wrap.querySelector(':scope > .gl-layer');
  if (layer) layer.textContent = '';
}

function runBurst(wrap: Element): void {
  const state = activeGlitches.get(wrap);
  if (!state) return;
  const anchor = wrap.querySelector<HTMLElement>('a[data-cta]');
  if (!anchor) return;
  wrap.classList.add('glitching');
  const endAt = performance.now() + GLITCH_CFG.burst * rand(0.6, 1.4);

  const step = () => {
    if (!activeGlitches.has(wrap)) return;
    if (performance.now() > endAt) {
      clearGlitch(wrap);
      state.t = window.setTimeout(() => runBurst(wrap), GLITCH_CFG.gap * rand(0.4, 1.6));
      return;
    }
    renderGlitchFrame(wrap, anchor);
    state.t = window.setTimeout(step, GLITCH_CFG.frame * rand(0.8, 1.3));
  };
  step();
}

function startGlitch(wrap: Element): void {
  if (isReduced() || activeGlitches.has(wrap)) return;
  const state = { t: 0 };
  activeGlitches.set(wrap, state);
  state.t = window.setTimeout(() => runBurst(wrap), 40);
}

function stopGlitch(wrap: Element): void {
  const state = activeGlitches.get(wrap);
  if (state) clearTimeout(state.t);
  activeGlitches.delete(wrap);
  clearGlitch(wrap);
}

const findCtaWrap = (target: EventTarget | null): Element | null => {
  if (!(target instanceof Element)) return null;
  return target.closest('a[data-cta]')?.closest('.cta-wrap') ?? null;
};

export function initCtaGlitch(): () => void {
  const onOver = (e: PointerEvent) => {
    const wrap = findCtaWrap(e.target);
    if (wrap) startGlitch(wrap);
  };
  const onOut = (e: PointerEvent) => {
    const wrap = findCtaWrap(e.target);
    if (wrap && !wrap.contains(e.relatedTarget as Node | null)) stopGlitch(wrap);
  };
  const onFocusIn = (e: FocusEvent) => {
    const wrap = findCtaWrap(e.target);
    if (wrap && e.target instanceof Element && e.target.matches(':focus-visible')) {
      startGlitch(wrap);
    }
  };
  const onFocusOut = (e: FocusEvent) => {
    const wrap = findCtaWrap(e.target);
    if (wrap) stopGlitch(wrap);
  };

  document.addEventListener('pointerover', onOver);
  document.addEventListener('pointerout', onOut);
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('focusout', onFocusOut);

  return () => {
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('pointerout', onOut);
    document.removeEventListener('focusin', onFocusIn);
    document.removeEventListener('focusout', onFocusOut);
  };
}
