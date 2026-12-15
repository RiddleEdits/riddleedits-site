import { useEffect, useRef } from 'react';
import { PERF_TIER, setPerfAttr, type PerfTier } from '../utils/perf';
import {
  computeWaveRings,
  getActiveWaves,
  isReducedMotion,
  RING_COUNT,
  RING_NEAR_MAX,
  RING_NEAR_MIN,
  RING_STRIDE,
  scanCtas,
  subscribeProximity,
  tickProximity,
  type CtaEntry,
} from '../utils/proximity';

const MAX_CTAS = 2;
const START_TIME = typeof performance !== 'undefined' ? performance.now() : 0;

const COMMON_GLSL = `precision highp float;
#define RINGS ${RING_COUNT}
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec4 uCta[${MAX_CTAS}];
uniform vec4 uCtaP[${MAX_CTAS}];
uniform vec3 uRing[${MAX_CTAS} * RINGS];
uniform float uDisp;

float sdRR(vec2 p, vec4 r, float cr, out vec2 dir) {
  vec2 c = r.xy + r.zw * 0.5;
  vec2 h = r.zw * 0.5;
  vec2 d = p - c;
  vec2 q = abs(d) - (h - cr);
  vec2 m = max(q, 0.0);
  float len = length(m);
  vec2 sg = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0);
  if (len > 1e-4) dir = m / len * sg;
  else if (q.x > q.y) dir = vec2(sg.x, 0.0);
  else dir = vec2(0.0, sg.y);
  return len + min(max(q.x, q.y), 0.0) - cr;
}

vec3 waves(vec2 p) {
  vec2 D = vec2(0.0);
  float band = 0.0;
  for (int i = 0; i < ${MAX_CTAS}; i++) {
    float inten = uCtaP[i].y;
    if (inten > 0.0) {
      vec2 dir;
      float d = sdRR(p, uCta[i], uCtaP[i].x, dir);
      float sc = uCtaP[i].z;
      float near = inten * smoothstep(${RING_NEAR_MIN.toFixed(1)}, ${RING_NEAR_MAX.toFixed(1)}, d);
      for (int k = 0; k < RINGS; k++) {
        vec3 rg = uRing[i * RINGS + k];
        float s = (d - rg.x * sc) / (rg.z * sc);
        if (abs(s) < 3.0) {
          float e = exp(-s * s);
          float a = rg.y * near;
          D += dir * (a * 2.33 * s * e);
          band += a * e;
        }
      }
    }
  }
  return vec3(D * uDisp, min(band, 1.0));
}

vec4 toClip(vec2 p) {
  vec2 c = p / uRes * 2.0 - 1.0;
  return vec4(c.x, -c.y, 0.0, 1.0);
}`;

const HERO_VERT = `${COMMON_GLSL}
attribute vec4 aH;
uniform vec4 uHero;
uniform vec2 uVidSize;
uniform sampler2D uVideo;
uniform vec2 uMouse;
uniform vec2 uCell;
varying vec3 vCol;
varying float vA;

void main() {
  vec2 q = vec2(aH.x, aH.y) * uHero.zw;
  q += (vec2(fract(aH.z * 13.17), fract(aH.w * 7.31)) - 0.5) * uCell * 1.6;
  float s = max(uHero.z / uVidSize.x, uHero.w / uVidSize.y);
  vec2 vs = uVidSize * s;
  vec2 off = (uHero.zw - vs) * 0.5;
  vec2 uv = clamp((q - off) / vs, 0.002, 0.998);
  vec3 c = texture2D(uVideo, uv).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float L = clamp(pow(lum, 0.85) * 1.25, 0.0, 1.0);
  float z = L * 2.0 - 1.0;
  q += vec2(uMouse.x * 16.0, uMouse.y * 10.0) * z;
  float edge = smoothstep(0.56, 0.98, aH.x + (aH.w - 0.5) * 0.22);
  float ph = fract(uTime * 0.065 + aH.z);
  float e2 = ph * ph;
  q += vec2(e2 * 520.0 + ph * 40.0, -ph * 70.0 + sin(aH.w * 31.0 + uTime * 0.6) * 36.0 * ph) * edge;
  float leave = 1.0 - edge * smoothstep(0.15, 1.0, ph);
  vec2 cn = (vec2(aH.x, aH.y) - vec2(0.5, 0.46)) * vec2(1.7, 2.6);
  float knock = mix(0.28, 1.0, smoothstep(0.35, 1.0, length(cn)));
  float vfade = smoothstep(0.0, 0.08, aH.y) * smoothstep(1.0, 0.72, aH.y);
  vec2 p = uHero.xy + q;
  vec3 w = waves(p);
  p += w.xy;
  float a = L * leave * knock * vfade;
  a = a * 0.85 + w.z * 0.25 * vfade;
  vA = a;
  vec3 bone = vec3(1.0, 0.925, 0.80);
  vCol = mix(bone, c * 1.15 + 0.08, 0.3);
  gl_PointSize = (1.0 + L * 1.3 + w.z * 1.2) * uDpr;
  gl_Position = a < 0.01 ? vec4(2.0, 2.0, 0.0, 1.0) : toClip(p);
}`;

const DUST_VERT = `${COMMON_GLSL}
attribute vec4 aP;
uniform float uTop;
uniform float uDocH;
uniform float uHeroH;
uniform vec4 uArrow;
uniform float uArrowI;
varying vec3 vCol;
varying float vA;
uniform float uShape;
uniform float uDens;

void main() {
  float sp = 2.0 + fract(aP.z * 7.13) * 6.0;
  float ang = aP.z * 6.2832 + sin(uTime * 0.05 + aP.w * 13.0) * 0.8;
  vec2 travel = vec2(cos(ang), sin(ang)) * sp * uTime;
  vec2 sway = vec2(sin(uTime * 0.18 + aP.z * 50.0), cos(uTime * 0.15 + aP.z * 90.0)) * 4.0;
  vec2 wp = vec2(aP.x * uRes.x, aP.y * uDocH) + travel + sway;
  wp = vec2(mod(wp.x, uRes.x), mod(wp.y, uDocH));
  float py = wp.y;
  vec2 p = vec2(wp.x, py - uTop);
  if (p.y < -60.0 || p.y > uRes.y + 60.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; return; }

  float grid = 0.0;
  float hz = 0.0;
  if (uArrowI > 0.001) {
    vec2 dir;
    float d = sdRR(p, uArrow, 0.0, dir);
    grid = uArrowI * (1.0 - smoothstep(180.0, 340.0, d)) * step(0.0, d - 6.0);
    if (grid > 0.0) {
      float S = 14.0;
      vec2 cell = (floor(p / S) + 0.5) * S;
      float dc = sdRR(cell, uArrow, 0.0, dir);
      hz = sin(dc * 0.075 - uTime * 3.2) * exp(-dc * 0.009);
      vec2 lift = vec2(0.0, -hz * 10.0) + dir * hz * 3.0;
      p = mix(p, cell + lift, grid);
    }
  }

  float tw = 0.8 + 0.2 * sin(uTime * (0.2 + aP.z * 0.5) + aP.z * 100.0);
  float inHero = 1.0 - 0.75 * (1.0 - smoothstep(uHeroH * 0.8, uHeroH * 1.05, py));
  float a = aP.w * tw * inHero * 0.5;
  a = mix(a, 0.0, grid);
  vec3 w = waves(p);
  p += w.xy;
  vA = a * (1.0 + 1.6 * w.z);
  vCol = mix(vec3(1.0, 0.925, 0.80), vec3(0.55, 0.68, 1.0), clamp(w.z * 0.6, 0.0, 0.5));
  gl_PointSize = mix(1.0 + aP.w * 1.4 + w.z * 1.2, 1.6 + (hz * 0.5 + 0.5) * 2.4, grid) * uDpr;
  gl_Position = toClip(p);
}`;

const LATTICE_VERT = `${COMMON_GLSL}
attribute vec2 aG;
uniform vec4 uArrow;
uniform float uArrowI;
varying vec3 vCol;
varying float vA;

void main() {
  float S = 13.0;
  vec2 c = uArrow.xy + uArrow.zw * 0.5;
  vec2 p = c + aG * S;
  vec2 dir;
  float d = sdRR(p, uArrow, 0.0, dir);
  float fade = uArrowI * smoothstep(4.0, 40.0, d) * (1.0 - smoothstep(120.0, 620.0, d));
  if (fade < 0.002) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; return; }
  float hz = sin(d * 0.045 - uTime * 2.4) * exp(-d * 0.0035);
  p += vec2(0.0, -hz * 9.0) + dir * hz * 2.5;
  float lit = hz * 0.5 + 0.5;
  vA = fade * (0.05 + 0.3 * lit);
  vCol = mix(vec3(0.55, 0.65, 1.0), vec3(1.0, 0.97, 0.92), lit);
  gl_PointSize = (1.0 + 1.8 * lit) * uDpr;
  gl_Position = toClip(p);
}`;

const POINT_FRAG = `precision mediump float;
varying vec3 vCol;
varying float vA;
void main() {
  gl_FragColor = vec4(vCol * vA, vA);
}`;

interface ProgramWrap {
  p: WebGLProgram;
  U: Record<string, WebGLUniformLocation | null>;
  attr: number;
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error('shader: ' + log);
  }
  return s;
}

function createProgram(
  gl: WebGLRenderingContext,
  vert: string,
  frag: string,
  uniformNames: string[],
): ProgramWrap {
  const p = gl.createProgram()!;
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vert));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('link: ' + gl.getProgramInfoLog(p));
  }
  const U: Record<string, WebGLUniformLocation | null> = {};
  uniformNames.forEach((n) => {
    U[n] = gl.getUniformLocation(p, n);
  });
  return { p, U, attr: -1 };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 1831565813) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COMMON_UNIFORMS = ['uRes', 'uDpr', 'uTime', 'uCta', 'uCtaP', 'uRing', 'uDisp'];

interface DrawState {
  cw: number;
  ch: number;
  density: number;
  vw: number;
  dpr: number;
  time: number;
  top: number;
  docH: number;
  heroH: number;
  ctas: Array<{
    intent: number;
    scale: number;
    rect: { x: number; y: number; w: number; h: number; r: number };
  }>;
  rings: Float32Array;
  disp: number;
  arrow: { intent: number; rect: { x: number; y: number; w: number; h: number } } | null;
  shape: number;
  hero: { x: number; y: number; w: number; h: number } | null;
  video: HTMLVideoElement | null;
  mouse: { x: number; y: number };
}

function createPointCloudRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const heroCapable = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 0;
  let heroProg: ProgramWrap | null = null;
  let dustProg: ProgramWrap | null = null;
  let latticeProg: ProgramWrap | null = null;
  let latticeBuf: WebGLBuffer | null = null;
  let latticeCount = 0;
  let heroBuf: WebGLBuffer | null = null;
  let dustBuf: WebGLBuffer | null = null;
  let heroCount = 0;
  let dustCount = 0;
  let videoTex: WebGLTexture | null = null;
  let ready = false;
  let lastVideoTime = -1;
  let heroGrid = { cols: 0, rows: 0, cw: 1, ch: 1 };

  function initGL() {
    dustProg = createProgram(gl!, DUST_VERT, POINT_FRAG, [
      ...COMMON_UNIFORMS,
      'uTop',
      'uDocH',
      'uHeroH',
      'uArrow',
      'uArrowI',
      'uShape',
      'uDens',
    ]);
    dustProg.attr = gl!.getAttribLocation(dustProg.p, 'aP');

    latticeProg = createProgram(gl!, LATTICE_VERT, POINT_FRAG, [
      ...COMMON_UNIFORMS,
      'uArrow',
      'uArrowI',
    ]);
    latticeProg.attr = gl!.getAttribLocation(latticeProg.p, 'aG');

    latticeBuf = gl!.createBuffer();
    const cols = 52;
    const rows = 34;
    const pts: number[] = [];
    for (let y = -rows; y <= rows; y++) {
      for (let x = -cols; x <= cols; x++) {
        pts.push(x, y);
      }
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER, latticeBuf);
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(pts), gl!.STATIC_DRAW);
    latticeCount = pts.length / 2;

    dustBuf = gl!.createBuffer();

    if (heroCapable) {
      heroProg = createProgram(gl!, HERO_VERT, POINT_FRAG, [
        ...COMMON_UNIFORMS,
        'uHero',
        'uVidSize',
        'uVideo',
        'uMouse',
        'uCell',
      ]);
      heroProg.attr = gl!.getAttribLocation(heroProg.p, 'aH');
      heroBuf = gl!.createBuffer();
      videoTex = gl!.createTexture();
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, videoTex);
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        gl!.RGBA,
        1,
        1,
        0,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        new Uint8Array([0, 0, 0, 255]),
      );
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    }

    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE);
    heroCount = 0;
    dustCount = 0;
    lastVideoTime = -1;
    ready = true;
  }

  function buildDust(vw: number, docH: number, density = 1) {
    const count = Math.max(1, Math.min(26000 * density, Math.round(((vw * docH) / 520) * density)));
    const rng = mulberry32(7);
    const data = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      data[i * 4] = rng();
      data[i * 4 + 1] = rng();
      data[i * 4 + 2] = rng();
      const b = rng();
      data[i * 4 + 3] = (0.05 + Math.pow(b, 3) * 0.55) / Math.sqrt(density);
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER, dustBuf);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
    dustCount = count;
  }

  function buildHeroGrid(w: number, h: number) {
    const cols = Math.round(Math.max(220, Math.min(560, w / 2.6)));
    const rows = Math.round(cols * (h / w));
    const rng = mulberry32(11);
    const data = new Float32Array(cols * rows * 4);
    let idx = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        data[idx++] = (x + 0.5) / cols;
        data[idx++] = (y + 0.5) / rows;
        data[idx++] = rng();
        data[idx++] = rng();
      }
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER, heroBuf);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
    heroCount = cols * rows;
    heroGrid = { cols, rows, cw: w / cols, ch: h / rows };
  }

  function bindCommon(
    prog: ProgramWrap,
    state: DrawState & { ctaBuf: Float32Array; ctaPBuf: Float32Array },
  ) {
    gl!.uniform2f(prog.U.uRes, state.cw, state.ch);
    gl!.uniform1f(prog.U.uDpr, state.dpr);
    gl!.uniform1f(prog.U.uTime, state.time);
    gl!.uniform4fv(prog.U.uCta, state.ctaBuf);
    gl!.uniform4fv(prog.U.uCtaP, state.ctaPBuf);
    gl!.uniform3fv(prog.U.uRing, state.rings);
    gl!.uniform1f(prog.U.uDisp, state.disp);
  }

  initGL();

  const onLost = (e: Event) => {
    e.preventDefault();
    ready = false;
    canvas.style.visibility = 'hidden';
  };
  const onRestored = () => {
    try {
      initGL();
      canvas.style.visibility = '';
    } catch {
      // ignore
    }
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  const ctaBuf = new Float32Array(MAX_CTAS * 4);
  const ctaPBuf = new Float32Array(MAX_CTAS * 4);

  return {
    kind: 'pointcloud',
    resize(w: number, h: number, dpr: number) {
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(state: DrawState): boolean {
      if (!ready || !dustProg || !latticeProg) return false;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      ctaBuf.fill(0);
      ctaPBuf.fill(0);
      for (let i = 0; i < Math.min(state.ctas.length, MAX_CTAS); i++) {
        const c = state.ctas[i];
        ctaBuf.set([c.rect.x, c.rect.y, c.rect.w, c.rect.h], i * 4);
        ctaPBuf.set([c.rect.r, c.intent, c.scale, 0], i * 4);
      }

      const fullState = { ...state, ctaBuf, ctaPBuf };
      const dens = state.density ?? 1;
      const targetCount = Math.min(
        26000 * dens,
        Math.round(((state.vw * state.docH) / 520) * dens),
      );
      if (dustCount === 0 || Math.abs(targetCount - dustCount) > dustCount * 0.08) {
        buildDust(state.vw, state.docH, dens);
      }

      gl.useProgram(dustProg.p);
      bindCommon(dustProg, fullState);
      gl.uniform1f(dustProg.U.uTop, state.top);
      gl.uniform1f(dustProg.U.uDocH, state.docH);
      gl.uniform1f(dustProg.U.uHeroH, state.heroH || 0);
      const arrow = state.arrow;
      gl.uniform4f(
        dustProg.U.uArrow,
        arrow ? arrow.rect.x : 0,
        arrow ? arrow.rect.y : 0,
        arrow ? arrow.rect.w : 0,
        arrow ? arrow.rect.h : 0,
      );
      gl.uniform1f(dustProg.U.uArrowI, arrow ? arrow.intent : 0);
      gl.uniform1f(dustProg.U.uShape, state.shape || 0);
      gl.uniform1f(dustProg.U.uDens, dens);
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
      gl.enableVertexAttribArray(dustProg.attr);
      gl.vertexAttribPointer(dustProg.attr, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, dustCount);
      gl.disableVertexAttribArray(dustProg.attr);

      if (arrow && arrow.intent > 0.002) {
        gl.useProgram(latticeProg.p);
        bindCommon(latticeProg, fullState);
        gl.uniform4f(
          latticeProg.U.uArrow,
          arrow.rect.x,
          arrow.rect.y,
          arrow.rect.w,
          arrow.rect.h,
        );
        gl.uniform1f(latticeProg.U.uArrowI, arrow.intent);
        gl.bindBuffer(gl.ARRAY_BUFFER, latticeBuf);
        gl.enableVertexAttribArray(latticeProg.attr);
        gl.vertexAttribPointer(latticeProg.attr, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, 0, latticeCount);
        gl.disableVertexAttribArray(latticeProg.attr);
      }

      const vid = state.video;
      if (heroProg && state.hero && vid && vid.readyState >= 2 && vid.videoWidth > 0) {
        if (
          heroCount === 0 ||
          Math.abs(heroGrid.cw * heroGrid.cols - state.hero.w) > 2 ||
          Math.abs(heroGrid.ch * heroGrid.rows - state.hero.h) > 2
        ) {
          buildHeroGrid(state.hero.w, state.hero.h);
        }
        gl.useProgram(heroProg.p);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, videoTex);
        if (vid.currentTime !== lastVideoTime) {
          lastVideoTime = vid.currentTime;
          try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid);
          } catch {
            // ignore
          }
        }
        bindCommon(heroProg, fullState);
        gl.uniform1i(heroProg.U.uVideo, 0);
        gl.uniform4f(heroProg.U.uHero, state.hero.x, state.hero.y, state.hero.w, state.hero.h);
        gl.uniform2f(heroProg.U.uVidSize, vid.videoWidth, vid.videoHeight);
        gl.uniform2f(heroProg.U.uMouse, state.mouse.x, state.mouse.y);
        gl.uniform2f(heroProg.U.uCell, heroGrid.cw, heroGrid.ch);
        gl.bindBuffer(gl.ARRAY_BUFFER, heroBuf);
        gl.enableVertexAttribArray(heroProg.attr);
        gl.vertexAttribPointer(heroProg.attr, 4, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, 0, heroCount);
        gl.disableVertexAttribArray(heroProg.attr);
        return true;
      }

      return false;
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    },
  };
}

const WAVE_DISP = 30;

export function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || PERF_TIER === 'static') return;

    let tier: PerfTier = PERF_TIER;
    const settings: Record<'high' | 'low', { density: number; dprMax: number; minFrame: number }> = {
      high: { density: 1, dprMax: 2, minFrame: 0 },
      low: { density: 0.35, dprMax: 1, minFrame: 1000 / 30 },
    };

    let lastDraw = 0;
    let shapeIdx = 0;
    let prevHasWaves = false;
    let waveCount = 0;
    const frameTimes: number[] = [];
    let lastNow = 0;

    let renderer: ReturnType<typeof createPointCloudRenderer> = null;
    try {
      renderer = createPointCloudRenderer(canvas);
    } catch {
      renderer = null;
    }
    if (!renderer) return;

    canvas.dataset.renderer = renderer.kind;
    let wasActive = false;
    const root = document.documentElement;
    let vw = 0;
    let vh = 0;
    let dpr = 1;
    let pad = 0;
    let ch = 0;
    let raf = 0;
    let docH = 0;
    let heroEl: Element | null = null;

    const ringBuf = new Float32Array(MAX_CTAS * RING_STRIDE);
    const activeEntries: CtaEntry[] = [];
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const findHero = () => {
      heroEl = document.querySelector('[data-hero]');
    };

    const resize = () => {
      vw = document.documentElement.clientWidth;
      vh = window.innerHeight;
      pad = Math.round(vh * 0.5);
      ch = vh + pad * 2;
      const cfg = tier === 'low' ? settings.low : settings.high;
      dpr = Math.min(window.devicePixelRatio || 1, cfg.dprMax);
      canvas.style.width = vw + 'px';
      canvas.style.height = ch + 'px';
      renderer!.resize(vw, ch, dpr);
      docH = document.documentElement.scrollHeight;
    };

    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / vw) * 2 - 1;
      mouse.ty = (e.clientY / vh) * 2 - 1;
    };

    const downgrade = () => {
      if (tier === 'high') {
        tier = 'low';
        setPerfAttr('low');
        resize();
      } else {
        tier = 'static';
        setPerfAttr('static');
        cancelAnimationFrame(raf);
        raf = -1;
        canvas.style.display = 'none';
      }
      frameTimes.length = 0;
    };

    const loop = (now: number) => {
      if (raf === -1) return;
      raf = requestAnimationFrame(loop);

      const dtMs = lastNow ? now - lastNow : 0;
      lastNow = now;
      if (tier === 'high' && !wasActive && dtMs > 0 && dtMs < 250 && now - START_TIME > 3000 && !document.hidden) {
        frameTimes.push(dtMs);
        if (frameTimes.length > 120) frameTimes.shift();
        if (frameTimes.length === 120) {
          const median = [...frameTimes].sort((a, b) => a - b)[60];
          if (median > 28) downgrade();
        }
      }

      const cfg = tier === 'low' ? settings.low : settings.high;
      if (cfg && now - lastDraw < cfg.minFrame) return;
      lastDraw = now;

      tickProximity(now);
      getActiveWaves(activeEntries);
      activeEntries.length = 0;
      if (isReducedMotion()) activeEntries.length = 0;
      ringBuf.fill(0);
      for (let i = 0; i < activeEntries.length; i++) {
        computeWaveRings(now, ringBuf, activeEntries[i].waveT0, i * RING_STRIDE);
      }
      wasActive = false;

      const top = window.scrollY - pad;
      canvas.style.transform = `translate3d(0, ${top}px, 0)`;

      const hasWaves = activeEntries.length > 0;
      if (hasWaves && !prevHasWaves) {
        shapeIdx = waveCount++ === 0 ? 0 : Math.floor(Math.random() * 4);
      }
      prevHasWaves = hasWaves;

      const ctasPayload = activeEntries.map((entry) => ({
        intent: entry.wave * entry.gain,
        scale: entry.scale,
        rect: { ...entry.rect, y: entry.rect.y + pad },
      }));

      let heroH = 0;
      if (heroEl) {
        heroH = heroEl.getBoundingClientRect().height;
      }

      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      const tSec = isReducedMotion() ? 0 : (now - START_TIME) / 1000;

      const drewHero = renderer!.draw({
        cw: vw,
        ch,
        density: cfg?.density ?? 1,
        vw,
        dpr,
        time: tSec,
        top,
        docH,
        heroH,
        ctas: ctasPayload,
        rings: ringBuf,
        disp: WAVE_DISP,
        arrow: null,
        shape: shapeIdx,
        hero: null,
        video: null,
        mouse,
      });
      if (drewHero && root.dataset.pointcloud !== 'on') {
        root.dataset.pointcloud = 'on';
      }
    };

    findHero();
    scanCtas();
    const rescanTimer = window.setTimeout(() => {
      scanCtas();
      findHero();
    }, 1200);
    const unsub = subscribeProximity(() => {});
    resize();

    const ro = new ResizeObserver(() => {
      docH = document.documentElement.scrollHeight;
    });
    ro.observe(document.body);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(loop);

    const onVis = () => {
      if (document.hidden) {
        if (raf !== -1) {
          cancelAnimationFrame(raf);
          raf = -2;
        }
      } else if (raf === -2) {
        lastNow = 0;
        raf = requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      window.clearTimeout(rescanTimer);
      unsub();
      ro.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      delete root.dataset.pointcloud;
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="dot-field-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="dot-field" />
    </div>
  );
}
