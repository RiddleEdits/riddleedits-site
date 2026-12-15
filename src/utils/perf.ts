export type PerfTier = 'high' | 'low' | 'static';

function isSoftwareRenderer(): boolean {
  try {
    const gl = document
      .createElement('canvas')
      .getContext('webgl', { failIfMajorPerformanceCaveat: true });
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|software|basic render|mesa offscreen/i.test(renderer);
  } catch {
    return true;
  }
}

function detectPerf(): PerfTier {
  if (typeof window === 'undefined') return 'high';
  const param = new URLSearchParams(window.location.search).get('perf');
  if (param === 'high' || param === 'low' || param === 'static') return param;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'static';

  let hasWebGL = false;
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    hasWebGL = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // ignore
  }
  if (!hasWebGL) return 'static';

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  const conn = nav.connection || {};
  const cores = navigator.hardwareConcurrency || 2;
  const mem = nav.deviceMemory;

  return conn.saveData ||
    /(^|-)2g$/.test(conn.effectiveType || '') ||
    isSoftwareRenderer() ||
    cores <= 2 ||
    (mem !== undefined && mem <= 2)
    ? 'low'
    : 'high';
}

export const PERF_TIER: PerfTier = detectPerf();

export function setPerfAttr(tier: PerfTier): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.perf = tier;
  }
}

setPerfAttr(PERF_TIER);
