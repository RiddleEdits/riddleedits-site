import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Layers } from './story';

/**
 * The game clip in the edit demo, built from scratch: an original blocky kid, a falling bridge,
 * a jump over lava and a chest. Every frame is a pure function of source time, so the
 * timeline can be scrubbed backwards and forwards.
 */

export interface FrameInput {
  /** Source time in seconds */
  src: number;
  /** Which clip is on screen, and how far into it we are */
  clip: string;
  local: number;
  layers: Layers;
  /** 0 to 1, eases in when the effects layer is switched on */
  fx: number;
  /** Real clock, for lava and clouds */
  now: number;
}

export interface EditScene {
  render(f: FrameInput): void;
  resize(w: number, h: number, dpr: number): void;
  /** Screen position (0 to 1) of the thing the callout points at */
  callout(): { x: number; y: number; show: boolean };
  dispose(): void;
}

/* ---------- small maths ---------- */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const outCubic = (t: number) => 1 - (1 - clamp(t)) ** 3;
const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** 0..1 progress with a soft start and stop and a steady middle */
const cruise = (t: number, ramp = 0.16) => {
  t = clamp(t);
  const v = 1 / (1 - ramp);
  if (t < ramp) return (v * t * t) / (2 * ramp);
  if (t > 1 - ramp) return 1 - (v * (1 - t) ** 2) / (2 * ramp);
  return v * (t - ramp / 2);
};

/* ---------- where the kid is ---------- */

const CHEST_X = 39.6;
const JUMP = { a: 8.5, b: 9.6, x0: 22, x1: 31, h: 3.1 };
const OPEN_AT = 13.05;

function heroX(t: number): number {
  if (t < 2.6) return 0;
  if (t < 5.4) return 20.4 * cruise((t - 2.6) / 2.8);
  if (t < 6.4) return 20.4;
  if (t < 7.5) return mix(20.4, 17.2, cruise((t - 6.4) / 1.1));
  if (t < JUMP.a) return 17.2 + 4.8 * ((t - 7.5) / 1.0) ** 1.35;
  if (t < JUMP.b) return mix(JUMP.x0, JUMP.x1, (t - JUMP.a) / (JUMP.b - JUMP.a));
  if (t < 10) return JUMP.x1 + 0.7 * outCubic((t - JUMP.b) / 0.4);
  if (t < 11.8) return 31.7;
  if (t < 12.9) return mix(31.7, 37.9, cruise((t - 11.8) / 1.1));
  return 37.9;
}

function heroY(t: number): number {
  if (t > JUMP.a && t < JUMP.b) {
    const s = (t - JUMP.a) / (JUMP.b - JUMP.a);
    return 4 * JUMP.h * s * (1 - s);
  }
  if (t > 13.45) {
    const s = ((t - 13.45) % 0.52) / 0.52;
    return t < 15.0 ? 4 * 0.75 * s * (1 - s) : 0;
  }
  return 0;
}

/* ---------- build ---------- */

const col = (hex: string) => new THREE.Color(hex);
const lam = (hex: string) => new THREE.MeshLambertMaterial({ color: col(hex) });

const TILES = 12;
const TILE_W = 0.92;
const TILE_X0 = 4.35;
const TILE_COLORS = ['#ff4d5e', '#ff8a2b', '#ffd23f', '#45d06a', '#2fb8ff', '#8a63ff'];

export function createEditScene(canvas: HTMLCanvasElement, quality: 'high' | 'low'): EditScene {
  const high = quality === 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = true;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(col('#a9d8ff'), 34, 120);
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400);

  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => {
    trash.push(x);
    return x;
  };

  /* light */
  scene.add(new THREE.HemisphereLight(col('#e8f4ff'), col('#ffb38a'), 2.0));
  const sun = new THREE.DirectionalLight(col('#fff3dc'), 2.35);
  if (high) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const s = sun.shadow.camera;
    s.left = -13; s.right = 13; s.top = 11; s.bottom = -9; s.near = 1; s.far = 60;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
  }
  scene.add(sun, sun.target);

  /* sky */
  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(200, 24, 16)),
    keep(new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { a: { value: col('#1f6df0') }, b: { value: col('#79c6ff') }, c: { value: col('#ffe2bd') } },
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader:
        'uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 p; void main(){ float h = normalize(p).y; vec3 k = mix(c, b, smoothstep(-.04,.2,h)); k = mix(k, a, smoothstep(.16,.8,h)); gl_FragColor = vec4(k,1.); }',
    })),
  );
  scene.add(sky);

  /* lava */
  const lavaMat = keep(new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, far: { value: col('#ffb27a') } },
    vertexShader: 'varying vec3 w; varying float d; void main(){ vec4 q = modelMatrix * vec4(position,1.); w = q.xyz; vec4 v = viewMatrix * q; d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `
      uniform float t; uniform vec3 far; varying vec3 w; varying float d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = w.xz * .34;
        float a = n(p + vec2(t*.16, t*.06)) * .6 + n(p*2.3 - vec2(t*.2, -t*.12)) * .4;
        float crack = smoothstep(.10, .0, abs(a - .5));
        vec3 c = mix(vec3(.34,.012,.004), vec3(1.,.13,.012), smoothstep(.28,.72,a));
        c = mix(c, vec3(1.9,.86,.16), crack);
        c = mix(c, far, smoothstep(26., 105., d));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const lava = new THREE.Mesh(keep(new THREE.PlaneGeometry(420, 420)), lavaMat);
  lava.rotation.x = -Math.PI / 2;
  lava.position.set(20, -5.4, 0);
  scene.add(lava);

  /* helpers */
  const box = (w: number, h: number, d: number, mat: THREE.Material, r = 0.08) => {
    const m = new THREE.Mesh(keep(new RoundedBoxGeometry(w, h, d, high ? 3 : 1, Math.min(r, w / 2.2, h / 2.2, d / 2.2))), mat);
    m.castShadow = high;
    m.receiveShadow = high;
    return m;
  };
  const M = {
    grass: keep(lam('#74c95a')), grassDark: keep(lam('#58ad4c')), dirt: keep(lam('#9a5a35')), rock: keep(lam('#7d7f92')),
    trunk: keep(lam('#8a5231')), leaf: keep(lam('#3f9f58')), leaf2: keep(lam('#6cbf5f')), cloud: keep(new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: col('#9fc4ea'), emissiveIntensity: 0.55 })),
    skin: keep(lam('#ffc79e')), hoodie: keep(lam('#3d7bff')), hoodieDark: keep(lam('#2560e6')), pants: keep(lam('#2a2d3a')), shoe: keep(lam('#f4f6fb')),
    hat: keep(lam('#ff7a1f')), hatDark: keep(lam('#e05f0c')), ink: keep(new THREE.MeshBasicMaterial({ color: '#15161c' })), white: keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })),
    wood: keep(lam('#a5602c')), woodDark: keep(lam('#7a431d')), gold: keep(new THREE.MeshLambertMaterial({ color: '#ffc531', emissive: col('#a35a00'), emissiveIntensity: 0.45 })),
    stone: keep(lam('#c9cbe0')), stoneDark: keep(lam('#a5a8c4')), flag: keep(lam('#ff4d5e')),
  };

  /* islands */
  const island = (x0: number, x1: number, depth: number) => {
    const g = new THREE.Group();
    const w = x1 - x0;
    const top = box(w, 0.7, depth, M.grass, 0.22);
    top.position.y = -0.35;
    const body = box(w - 0.5, 1.7, depth - 0.5, M.dirt, 0.25);
    body.position.y = -1.45;
    const tip = box(w * 0.66, 1.5, depth * 0.62, M.rock, 0.3);
    tip.position.y = -2.85;
    const tip2 = box(w * 0.34, 1.5, depth * 0.32, M.rock, 0.3);
    tip2.position.y = -4.0;
    g.add(top, body, tip, tip2);
    g.position.x = (x0 + x1) / 2;
    scene.add(g);
    return g;
  };
  island(-9, 3.9, 7.5);
  island(15.4, 22.7, 6.5);
  island(30.5, 46, 8.5);

  const tree = (x: number, z: number, s: number, y = 0) => {
    const g = new THREE.Group();
    const tr = box(0.34, 1.2, 0.34, M.trunk, 0.06);
    tr.position.y = 0.6;
    const a = box(1.5, 0.95, 1.5, M.leaf, 0.18);
    a.position.y = 1.55;
    const b = box(1.0, 0.8, 1.0, M.leaf2, 0.16);
    b.position.y = 2.25;
    g.add(tr, a, b);
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    g.rotation.y = rand(x * 3 + z) * 1.5;
    scene.add(g);
  };
  tree(-6.8, -2.1, 1.25); tree(-3.6, -2.7, 0.95); tree(-7.6, 2.3, 0.9); tree(1.6, -2.6, 0.8);
  tree(20.9, -2.2, 0.9); tree(33.4, -3.1, 1.05); tree(44.2, 2.9, 1.0);

  /* tufts, stones and flowers so the ground isn't flat colour */
  const BITS = 120;
  const bitGeo = keep(new RoundedBoxGeometry(0.16, 0.2, 0.16, 1, 0.04));
  const bits = new THREE.InstancedMesh(bitGeo, keep(new THREE.MeshLambertMaterial({ color: '#ffffff' })), BITS);
  {
    const spans = [[-8.4, 3.2, 3.2], [15.9, 22.1, 2.7], [31, 45.4, 3.7]];
    const tint = ['#4fa04a', '#4fa04a', '#8edb6c', '#fff7ee', '#ffd23f', '#ff8fb0', '#b9bccb'].map(col);
    const m = new THREE.Matrix4();
    for (let i = 0; i < BITS; i++) {
      const [a, b, d] = spans[i % 3];
      const side = i % 2 ? 1 : -1;
      const s = 0.6 + rand(i + 3) * 1.1;
      m.makeScale(s, s * (0.7 + rand(i + 8)), s);
      m.setPosition(mix(a, b, rand(i * 3 + 1)), 0.04, side * mix(0.95, d, rand(i * 5 + 2)));
      bits.setMatrixAt(i, m);
      bits.setColorAt(i, tint[Math.floor(rand(i * 7) * tint.length)]);
    }
    bits.receiveShadow = high;
  }
  scene.add(bits);

  /* far islands for depth */
  [[8, -26, -1, 1.5], [27, -34, 3, 1.9], [46, -24, 0, 1.4], [62, -8, 1, 1.8], [-14, -30, 2, 1.7], [18, 30, -1, 1.6], [-26, 6, 0, 1.6], [40, 32, 2, 1.7]].forEach(([x, z, y, s]) => {
    const g = new THREE.Group();
    const top = box(6, 0.9, 5, M.grassDark, 0.3);
    const b1 = box(4.6, 2.2, 3.8, M.dirt, 0.4);
    b1.position.y = -1.4;
    const b2 = box(2.4, 2.2, 2, M.rock, 0.4);
    b2.position.y = -3;
    g.add(top, b1, b2);
    for (let i = 0; i < 3; i++) {
      const l = box(1.3, 1.7, 1.3, i % 2 ? M.leaf : M.leaf2, 0.2);
      l.position.set(-1.7 + i * 1.6, 1.4 + rand(i + x) * 0.4, -0.7 + rand(i * 7 + z) * 1.4);
      g.add(l);
    }
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    scene.add(g);
  });

  /* clouds */
  const clouds = new THREE.Group();
  for (let i = 0; i < 15; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const m = box(3 + rand(i * 5 + k) * 4, 1.2 + rand(i + k * 9) * 1.6, 2.4, M.cloud, 0.55);
      m.castShadow = m.receiveShadow = false;
      m.position.set((k - 1.5) * 2.6, rand(k * 3 + i) * 1.1, rand(k + i * 2) * 1.6);
      g.add(m);
    }
    const an = (i / 15) * Math.PI * 2;
    g.position.set(20 + Math.cos(an) * (62 + rand(i) * 26), 9 + rand(i * 11) * 20, Math.sin(an) * (52 + rand(i * 3) * 24));
    g.rotation.y = -an + Math.PI / 2;
    g.scale.setScalar(1 + rand(i * 17));
    clouds.add(g);
  }
  scene.add(clouds);

  /* the bridge: each tile drops just after he leaves it */
  const passTime = Array.from({ length: TILES }, (_, i) => {
    const x = TILE_X0 + i * TILE_W;
    let t = 2.6;
    while (heroX(t) < x + 0.5 && t < 5.4) t += 0.01;
    return t;
  });
  const tiles = passTime.map((_, i) => {
    const m = box(TILE_W - 0.07, 0.42, 2.5, keep(lam(TILE_COLORS[i % TILE_COLORS.length])), 0.1);
    scene.add(m);
    return m;
  });

  /* the arch and chest */
  const arch = new THREE.Group();
  [-1.9, 1.9].forEach((z) => {
    const base = box(1.1, 0.4, 1.1, M.stoneDark, 0.1);
    base.position.set(0, 0.2, z);
    const p = box(0.8, 3.4, 0.8, M.stone, 0.1);
    p.position.set(0, 2.1, z);
    const cap = box(1.05, 0.35, 1.05, M.stoneDark, 0.1);
    cap.position.set(0, 3.95, z);
    arch.add(base, p, cap);
  });
  const beam = box(0.95, 0.7, 5.2, M.stone, 0.14);
  beam.position.y = 4.45;
  const gem = box(0.35, 0.6, 0.6, M.gold, 0.12);
  gem.position.set(-0.45, 4.45, 0);
  gem.rotation.x = Math.PI / 4;
  arch.add(beam, gem);
  arch.position.x = CHEST_X + 1.7;
  scene.add(arch);

  const chest = new THREE.Group();
  const cb = box(1.3, 0.8, 1.9, M.wood, 0.1);
  cb.position.y = 0.42;
  const bandA = box(1.36, 0.84, 0.2, M.gold, 0.05);
  bandA.position.set(0, 0.42, 0.6);
  const bandB = bandA.clone();
  bandB.position.z = -0.6;
  const inner = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.1, 1.7)), keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.9, 0.5) })));
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.835;
  const lid = new THREE.Group();
  const lt = box(1.34, 0.46, 1.96, M.wood, 0.18);
  lt.position.set(-0.65, 0.2, 0);
  const la = box(1.4, 0.5, 0.2, M.gold, 0.08);
  la.position.set(-0.65, 0.2, 0.6);
  const lb = la.clone();
  lb.position.z = -0.6;
  const lock = box(0.14, 0.42, 0.36, M.gold, 0.05);
  lock.position.set(-1.33, 0.02, 0);
  lid.add(lt, la, lb, lock);
  lid.position.set(0.65, 0.83, 0);
  chest.add(cb, bandA, bandB, inner, lid);
  chest.position.x = CHEST_X;
  scene.add(chest);

  const shaftMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { o: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float o; varying vec2 u; void main(){ float a = pow(clamp(1.-u.y,0.,1.), 1.7) * o; gl_FragColor = vec4(vec3(1.4,.85,.22)*a, a); }',
  }));
  const shaft = new THREE.Mesh(keep(new THREE.CylinderGeometry(2.1, 0.75, 6.2, 28, 1, true)), shaftMat);
  shaft.position.set(CHEST_X, 3.9, 0);
  scene.add(shaft);
  const glow = new THREE.PointLight(col('#ffb52e'), 0, 14, 1.6);
  glow.position.set(CHEST_X - 0.4, 1.7, 0);
  scene.add(glow);

  /* coins */
  const COINS = high ? 110 : 60;
  const coinGeo = keep(new THREE.CylinderGeometry(0.17, 0.17, 0.055, high ? 18 : 10));
  coinGeo.rotateX(Math.PI / 2);
  const coins = new THREE.InstancedMesh(coinGeo, M.gold, COINS);
  coins.castShadow = high;
  coins.frustumCulled = false;
  scene.add(coins);
  const coinSeed = Array.from({ length: COINS }, (_, i) => {
    const an = rand(i) * Math.PI * 2;
    const sp = 1.2 + rand(i + 50) * 3.2;
    return { t: OPEN_AT + 0.08 + rand(i + 9) * 0.95, vx: Math.cos(an) * sp - 0.5, vz: Math.sin(an) * sp, vy: 7.2 + rand(i + 21) * 4.6, r: 5 + rand(i + 77) * 12 };
  });

  /* dust */
  const DUST = 26;
  const dust = new THREE.InstancedMesh(keep(new RoundedBoxGeometry(0.3, 0.3, 0.3, 1, 0.08)), keep(new THREE.MeshLambertMaterial({ color: '#fff3df', emissive: col('#b9a48a'), emissiveIntensity: 0.4 })), DUST);
  dust.frustumCulled = false;
  scene.add(dust);

  /* ---------- the kid ---------- */

  const kid = new THREE.Group();
  const hips = new THREE.Group();
  kid.add(hips);
  const limb = (w: number, h: number, d: number, mat: THREE.Material, end: THREE.Material, endH: number) => {
    const g = new THREE.Group();
    const a = box(w, h, d, mat, 0.09);
    a.position.y = -h / 2;
    const e = box(w * 1.08, endH, d * (end === M.shoe ? 1.45 : 1.06), end, 0.08);
    e.position.set(0, -h - endH / 2 + 0.05, end === M.shoe ? 0.07 : 0);
    g.add(a, e);
    return g;
  };
  const legL = limb(0.32, 0.6, 0.34, M.pants, M.shoe, 0.2);
  const legR = limb(0.32, 0.6, 0.34, M.pants, M.shoe, 0.2);
  legL.position.set(0.19, 0.78, 0);
  legR.position.set(-0.19, 0.78, 0);
  const torso = new THREE.Group();
  torso.position.y = 0.76;
  const chestBox = box(0.82, 0.8, 0.5, M.hoodie, 0.12);
  chestBox.position.y = 0.4;
  const pocket = box(0.46, 0.22, 0.06, M.hoodieDark, 0.03);
  pocket.position.set(0, 0.22, 0.25);
  const hood = box(0.62, 0.2, 0.3, M.hoodieDark, 0.09);
  hood.position.set(0, 0.76, -0.2);
  const armL = limb(0.26, 0.56, 0.28, M.hoodie, M.skin, 0.2);
  const armR = limb(0.26, 0.56, 0.28, M.hoodie, M.skin, 0.2);
  armL.position.set(0.55, 0.74, 0);
  armR.position.set(-0.55, 0.74, 0);
  const head = new THREE.Group();
  head.position.y = 0.82;
  const skull = box(0.78, 0.7, 0.74, M.skin, 0.16);
  skull.position.y = 0.36;
  const hat = box(0.86, 0.34, 0.82, M.hat, 0.15);
  hat.position.y = 0.68;
  const brim = box(0.9, 0.13, 0.86, M.hatDark, 0.06);
  brim.position.y = 0.55;
  const pom = box(0.24, 0.22, 0.24, M.shoe, 0.1);
  pom.position.y = 0.92;
  const eye = (x: number) => {
    const g = new THREE.Group();
    const e = new THREE.Mesh(keep(new RoundedBoxGeometry(0.1, 0.17, 0.03, 2, 0.014)), M.ink);
    const s = new THREE.Mesh(keep(new THREE.BoxGeometry(0.035, 0.045, 0.01)), M.white);
    s.position.set(0.018, 0.04, 0.018);
    g.add(e, s);
    g.position.set(x, 0.37, 0.375);
    return g;
  };
  const eyeL = eye(0.17);
  const eyeR = eye(-0.17);
  const mouth = new THREE.Mesh(keep(new RoundedBoxGeometry(0.2, 0.05, 0.03, 2, 0.014)), M.ink);
  mouth.position.set(0, 0.16, 0.375);
  head.add(skull, hat, brim, pom, eyeL, eyeR, mouth);
  torso.add(chestBox, pocket, hood, armL, armR, head);
  hips.add(legL, legR, torso);
  scene.add(kid);

  /* soft blob shadow for low quality */
  const blob = new THREE.Mesh(
    keep(new THREE.CircleGeometry(0.6, 20)),
    keep(new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: high ? 0 : 0.28, depthWrite: false })),
  );
  blob.rotation.x = -Math.PI / 2;
  scene.add(blob);

  function poseKid(t: number, now: number) {
    const x = heroX(t);
    const y = heroY(t);
    const speed = (heroX(t + 0.02) - heroX(t - 0.02)) / 0.04;
    const air = t > JUMP.a && t < JUMP.b;
    const party = t > 13.45 && t < 15.05;
    const walkBack = speed < -0.4;
    const run = clamp(Math.abs(speed) / 6.5) * (air ? 0 : 1);
    const ph = x * 1.75;
    const swing = Math.sin(ph) * (0.35 + 0.75 * run) * (run > 0.05 ? 1 : 0);

    kid.position.set(x, y, 0);
    kid.rotation.y = Math.PI / 2;
    hips.position.y = run > 0.05 ? Math.abs(Math.cos(ph)) * 0.1 * run : 0;
    hips.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    armL.rotation.set(0, 0, 0.1);
    armR.rotation.set(0, 0, -0.1);
    legL.rotation.set(swing, 0, 0);
    legR.rotation.set(-swing, 0, 0);
    armL.rotation.x = -swing * 1.05;
    armR.rotation.x = swing * 1.05;
    torso.rotation.x = walkBack ? -0.06 : run * 0.26;
    torso.rotation.y = Math.sin(ph) * 0.12 * run;
    mouth.scale.set(1, 1, 1);
    let eyeH = 1;

    const breathe = Math.sin(now * 2.2) * 0.012;
    if (run < 0.05 && !air) torso.position.y = 0.76 + breathe;
    else torso.position.y = 0.76;

    if (t < 2.6) {
      head.rotation.y = Math.sin(t * 2.1) * 0.75;
      head.rotation.z = Math.sin(t * 1.3) * 0.06;
      armL.rotation.x = -0.1;
      if (t > 1.1 && t < 2.1) {
        // scratches his head
        armR.rotation.x = -2.6 + Math.sin(t * 24) * 0.1;
        armR.rotation.z = 0.32;
      }
    } else if (t < 5.4) {
      mouth.scale.set(1.15, 2.6, 1);
      eyeH = 1.15;
      if (t > 3.6 && t < 4.6) head.rotation.y = Math.sin((t - 3.6) * Math.PI) * 0.9;
    } else if (t < 7.5) {
      head.rotation.x = 0.42 - smooth(6.3, 6.6, t) * 0.42;
      mouth.scale.set(0.7, 1.6, 1);
      if (t > 5.8 && t < 6.35) head.rotation.y = Math.sin((t - 5.8) * 11) * 0.35;
    } else if (t < JUMP.a) {
      mouth.scale.set(1.1, 1.2, 1);
      eyeH = 0.6;
    } else if (air) {
      const s = (t - JUMP.a) / (JUMP.b - JUMP.a);
      armL.rotation.set(-2.7 + Math.sin(t * 26) * 0.28, 0, 0.45);
      armR.rotation.set(-2.5 + Math.cos(t * 26) * 0.28, 0, -0.45);
      legL.rotation.x = -0.95 + s * 0.6;
      legR.rotation.x = 0.75 - s * 0.9;
      torso.rotation.x = mix(0.28, -0.22, s);
      mouth.scale.set(1.5, 4.4, 1);
      eyeH = 1.35;
    } else if (t < 10) {
      const k = 1 - outCubic((t - JUMP.b) / 0.4);
      hips.position.y = -0.26 * k;
      torso.rotation.x = 0.55 * k + Math.sin((t - JUMP.b) * 24) * 0.12 * k;
      armL.rotation.set(-1.2 * k, 0, 0.9 * k + 0.1);
      armR.rotation.set(-1.2 * k, 0, -0.9 * k - 0.1);
      legL.rotation.x = -0.7 * k;
      legR.rotation.x = 0.5 * k;
      mouth.scale.set(1.3, 3, 1);
    } else if (t < 11.8) {
      const d = smooth(10, 10.4, t) * (1 - smooth(11.4, 11.8, t));
      torso.rotation.x = 0.62 * d + Math.sin(t * 7) * 0.035;
      armL.rotation.x = armR.rotation.x = -0.75 * d;
      head.rotation.x = -0.25 * d;
      mouth.scale.set(1.1, 2 + Math.sin(t * 7) * 0.8, 1);
      eyeH = 0.7;
    } else if (t < 13.45) {
      if (t > 12.85) {
        const r = smooth(12.85, 13.05, t) * (1 - smooth(13.15, 13.4, t));
        armL.rotation.x = armR.rotation.x = -1.35 * r;
        torso.rotation.x = 0.25 * r;
        head.rotation.x = 0.1;
      }
      mouth.scale.set(1.2, t > OPEN_AT ? 4.2 : 1.6, 1);
      eyeH = t > OPEN_AT ? 1.4 : 1.1;
    } else {
      armL.rotation.set(-2.85 + Math.sin(t * 22) * 0.2, 0, 0.4);
      armR.rotation.set(-2.85 - Math.sin(t * 22) * 0.2, 0, -0.4);
      const s = ((t - 13.45) % 0.52) / 0.52;
      legL.rotation.x = -0.5 * Math.sin(s * Math.PI);
      legR.rotation.x = 0.4 * Math.sin(s * Math.PI);
      head.rotation.z = Math.sin(t * 11) * 0.09;
      mouth.scale.set(1.7, 3.8, 1);
      eyeH = party ? 0.75 : 1;
      // faces the camera a little
      kid.rotation.y = Math.PI / 2 - smooth(13.45, 13.75, t) * 1.2;
    }
    const blink = (now % 3.4) < 0.12 ? 0.15 : 1;
    eyeL.scale.y = eyeR.scale.y = eyeH * blink;
    blob.position.set(x, 0.015, 0);
    blob.visible = !air;
  }

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();

  function poseWorld(t: number, now: number) {
    lavaMat.uniforms.t.value = now;
    clouds.rotation.y = 0;
    clouds.position.x = Math.sin(now * 0.02) * 6;

    tiles.forEach((m, i) => {
      const dt = t - passTime[i] - 0.05;
      m.position.set(TILE_X0 + i * TILE_W, -0.21, 0);
      m.rotation.set(0, 0, 0);
      m.visible = true;
      if (dt > 0) {
        const wob = Math.min(dt, 0.12);
        m.rotation.z = Math.sin(dt * 60) * 0.05 * (wob / 0.12);
        const f = Math.max(0, dt - 0.12);
        m.position.y -= 11 * f * f;
        m.rotation.x = f * (rand(i) - 0.5) * 7;
        m.rotation.z += f * (rand(i + 5) - 0.5) * 8;
        m.visible = m.position.y > -7;
      }
    });

    const open = smooth(OPEN_AT, OPEN_AT + 0.22, t);
    const over = open * (1 + 0.12 * Math.sin(clamp((t - OPEN_AT) / 0.6) * Math.PI * 2) * (1 - clamp((t - OPEN_AT) / 0.6)));
    lid.rotation.z = -over * 1.95;
    const shakeUp = smooth(12.3, 12.95, t) * (1 - open);
    chest.rotation.x = Math.sin(t * 60) * 0.035 * shakeUp;
    chest.position.y = Math.abs(Math.sin(t * 38)) * 0.07 * shakeUp;
    inner.visible = open > 0.02;
    shaftMat.uniforms.o.value = open * (0.55 + 0.12 * Math.sin(now * 5));
    glow.intensity = open * 26;

    coinSeed.forEach((c, i) => {
      const dt = t - c.t;
      if (dt <= 0) {
        m4.makeScale(0, 0, 0);
      } else {
        const G = 17;
        const floor = 0.1;
        let y = 1 + c.vy * dt - 0.5 * G * dt * dt;
        let x = CHEST_X + c.vx * dt;
        let z = c.vz * dt;
        const land = (c.vy + Math.sqrt(c.vy * c.vy + 2 * G * (1 - floor))) / G;
        let spin = dt * c.r;
        if (dt > land) {
          const vb = c.vy * 0.3;
          const db = dt - land;
          y = Math.max(floor, floor + vb * db - 0.5 * G * db * db);
          const slide = land + Math.min(db, 0.35) * 0.5;
          x = CHEST_X + c.vx * slide;
          z = c.vz * slide;
          spin = land * c.r + Math.min(db, 0.3) * c.r;
        }
        const flat = dt > land + 0.35;
        e3.set(flat ? Math.PI / 2 : spin, spin * 0.7, flat ? 0 : spin * 0.4);
        q.setFromEuler(e3);
        m4.compose(v3.set(x, flat ? 0.03 : y, z), q, s3.setScalar(1));
      }
      coins.setMatrixAt(i, m4);
    });
    coins.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < DUST; i++) {
      const landing = i < 16;
      const t0 = landing ? JUMP.b : JUMP.a;
      const dt = t - t0;
      const life = 0.55 + rand(i) * 0.3;
      if (dt <= 0 || dt > life) {
        m4.makeScale(0, 0, 0);
      } else {
        const an = rand(i + 31) * Math.PI * 2;
        const r = (landing ? 1.35 : 1.0) * outCubic(dt / life) * (0.5 + rand(i + 4) * 0.7);
        const k = Math.sin((dt / life) * Math.PI) * (landing ? 0.72 : 0.6);
        e3.set(dt * 4, an, dt * 3);
        q.setFromEuler(e3);
        m4.compose(v3.set((landing ? JUMP.x1 : JUMP.x0) + Math.cos(an) * r, 0.15 + rand(i + 2) * 0.8 * (dt / life), Math.sin(an) * r), q, s3.setScalar(k));
      }
      dust.setMatrixAt(i, m4);
    }
    dust.instanceMatrix.needsUpdate = true;
  }

  /* ---------- cameras ---------- */

  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  let fov = 50;
  let roll = 0;
  /** seconds since the shot on screen started, for the punch blur */
  let shotAge = 9;

  function rawCamera(t: number) {
    // the lazy camera you get from just playing: far back, always the same
    let x = 0;
    for (let i = 0; i < 6; i++) x += heroX(Math.max(0, t - i * 0.09));
    x /= 6;
    pos.set(x - 7.6, 5.6, 8.6);
    look.set(x + 2.0, 0.9, 0);
    fov = 52;
    roll = 0;
    shotAge = 9;
  }

  function shotCamera(clip: string, t: number, l: number) {
    const x = heroX(t);
    const y = heroY(t);
    roll = 0;
    shotAge = l;
    switch (clip) {
      case 'hook':
        pos.set(x + 3.7 - l * 0.7, 0.35 + y * 0.35, 4.7 - l * 0.5);
        look.set(x + 0.15, y + 1.2, 0);
        fov = mix(52, 42, outCubic(l / 0.9));
        roll = -0.1 + l * 0.06;
        break;
      case 'wait':
        pos.set(x + 4.4 - l * 0.35, 1.7, 2.5);
        look.set(x, 1.45, 0);
        fov = mix(38, 30, l / 2.6);
        break;
      case 'run':
        if (t < 3.8) {
          pos.set(x + 4.7, 0.95, 1.9);
          look.set(x - 0.4, 1.25, 0);
          fov = mix(52, 46, outCubic(l / 0.5));
        } else {
          shotAge = t - 3.8;
          pos.set(x - 3.3, 1.75, 1.7);
          look.set(x + 4.2, 1.0, -0.2);
          fov = mix(74, 66, outCubic(shotAge / 0.4));
          roll = -0.05;
        }
        break;
      case 'stall':
        pos.set(x + 1.6, 1.5, 4.6 - l * 0.35);
        look.set(x + 0.4, 1.25, 0);
        fov = mix(42, 34, l / 2.2);
        break;
      case 'jump':
        if (t < JUMP.a) {
          pos.set(x + 0.9, 0.75, 3.7);
          look.set(x + 0.3, 1.05, 0);
          fov = mix(56, 50, outCubic(l / 0.4));
        } else if (t < JUMP.b) {
          shotAge = t - JUMP.a;
          const s = shotAge / (JUMP.b - JUMP.a);
          const an = mix(1.25, 0.35, s);
          pos.set(x + Math.cos(an) * 5.2, y + mix(0.2, 1.4, s), Math.sin(an) * 5.2);
          look.set(x, y + 1.15, 0);
          fov = mix(60, 46, outCubic(s));
          roll = mix(0.1, -0.05, s);
        } else {
          shotAge = t - JUMP.b;
          pos.set(x + 2.9, 1.0, 1.7);
          look.set(x, 1.35, 0);
          fov = mix(58, 40, outCubic(shotAge / 0.22));
          roll = 0.05;
        }
        break;
      case 'rest':
        pos.set(x + 3.2 - l * 0.2, 1.35, 2.4);
        look.set(x, 1.25, 0);
        fov = mix(42, 36, l / 1.8);
        break;
      default:
        if (t < 12.9) {
          pos.set(CHEST_X - 0.2, 1.75, 2.2);
          look.set(x + 0.2, 1.15, -0.1);
          fov = mix(54, 48, outCubic(l / 0.5));
        } else if (t < 13.45) {
          shotAge = t - 12.9;
          pos.set(CHEST_X + 0.9, 1.9, 4.6);
          look.set(CHEST_X - 0.85, 1.05, 0);
          fov = mix(60, 40, outCubic(shotAge / 0.3));
        } else {
          shotAge = t - 13.45;
          const an = 1.95 + shotAge * 0.2;
          pos.set(CHEST_X - 0.9 + Math.cos(an) * 6.1, 1.0 + shotAge * 0.28, Math.sin(an) * 6.1);
          look.set(CHEST_X - 0.75, 2.0, 0);
          fov = mix(66, 54, outCubic(shotAge / 0.4));
          roll = 0.03;
        }
    }
  }

  /* ---------- final pass: lens effects and colour ---------- */

  const target = keep(new THREE.WebGLRenderTarget(16, 9, { type: THREE.HalfFloatType, samples: high ? 4 : 0 }));
  const post = keep(new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      map: { value: target.texture }, split: { value: 0 }, blur: { value: 0 }, flash: { value: 0 }, grade: { value: 0 }, lines: { value: 0 },
      warm: { value: 0 }, seed: { value: 0 }, ratio: { value: 16 / 9 }, c: { value: new THREE.Vector2(0.5, 0.5) },
    },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D map; uniform float split, blur, flash, grade, lines, warm, seed, ratio; uniform vec2 c; varying vec2 u;
      float h(float n){ return fract(sin(n*91.7+seed*13.1)*4375.85); }
      vec3 grab(vec2 p){
        vec2 d = p - c; vec3 o = vec3(0.);
        float k = split * (.35 + dot(d,d) * 2.2);
        vec2 sx = vec2(split*.35, 0.);
        if(blur < .002) return vec3(texture2D(map, u + d*k + sx).r, texture2D(map, u).g, texture2D(map, u - d*k - sx).b);
        const int N = ${high ? 9 : 5};
        float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
        for(int i=0;i<N;i++){
          float f = (float(i)+j)/float(N);
          vec2 s = p - d * blur * f;
          o += vec3(texture2D(map, s + d*k + sx).r, texture2D(map, s).g, texture2D(map, s - d*k - sx).b);
        }
        return o / float(N);
      }
      void main(){
        vec3 x = grab(u);
        x *= mix(.86, 1.0, grade);
        // gentle roll-off so the lava and coins glow instead of clipping
        x = x * (1. + x*.10) / (1. + x*.42) * 1.28;
        float l = dot(x, vec3(.2126,.7152,.0722));
        x = mix(vec3(l), x, mix(.72, 1.1, grade));
        x = mix(x, smoothstep(vec3(-.03), vec3(1.03), x), grade*.45);
        x = mix(x * .97 + .022, x, grade);
        x += vec3(.10,.045,-.02) * warm;
        vec2 q = (u - .5) * vec2(ratio, 1.);
        x *= 1. - grade * smoothstep(.45, 1.15, length(q)) * .55;
        if(lines > .001){
          vec2 d = (u - c) * vec2(ratio,1.);
          float a = atan(d.y,d.x) * 34.;
          float w = h(floor(a)); float e = smoothstep(.5,.1,abs(fract(a)-.5));
          float r = smoothstep(.42 + w*.34, 1.05, length(d));
          x = mix(x, vec3(1.), step(.45,w) * e * r * lines * .85);
        }
        x = mix(x, vec3(1.), flash);
        gl_FragColor = vec4(max(x,0.), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  const quad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), post);
  quad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let pin = { x: 0.5, y: 0.5, show: false };
  const bump = (t: number, at: number, len: number) => (t >= at && t < at + len ? 1 - (t - at) / len : 0);

  return {
    render({ src, clip, local, layers, fx, now }) {
      poseWorld(src, now);
      poseKid(src, now);
      if (layers.zooms) shotCamera(clip, src, local);
      else rawCamera(src);

      const hit = bump(src, JUMP.b, 0.34) ** 2 + bump(src, OPEN_AT, 0.45) ** 2 * 0.8;
      const live = clip === 'run' ? 0.12 : 0;
      const shake = layers.zooms || fx > 0.5 ? hit * 0.34 + live * 0.16 : 0;
      const n = src * 31;
      camera.position.copy(pos);
      camera.position.x += Math.sin(n * 1.9) * shake * 0.5;
      camera.position.y += Math.sin(n * 2.7 + 1) * shake * 0.6;
      camera.up.set(0, 1, 0);
      camera.lookAt(look);
      camera.rotateZ(roll + Math.sin(n * 2.3) * shake * 0.05);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      sun.target.position.set(kid.position.x + 1, 0, 0);
      sun.position.set(kid.position.x + 9, 17, 9);
      sky.position.copy(camera.position);

      const u = post.uniforms;
      const punch = layers.zooms ? Math.max(0, 1 - shotAge / 0.2) : 0;
      const cut = Math.max(0, 1 - local / 0.13);
      u.blur.value = fx * (punch * 0.2 + hit * 0.12 + (clip === 'jump' && src > JUMP.a && src < JUMP.b ? 0.045 : 0));
      u.split.value = fx * (hit * 0.05 + punch * 0.022 + cut * 0.012);
      u.flash.value = fx * (cut * 0.5 + bump(src, JUMP.b, 0.07) * 0.75 + bump(src, OPEN_AT, 0.12) * 0.7);
      u.lines.value = fx * (clip === 'run' ? 0.75 : clip === 'hook' ? 0.6 : clip === 'jump' && src > JUMP.a && src < JUMP.b ? 0.7 : 0);
      u.warm.value = fx * smooth(OPEN_AT, OPEN_AT + 0.3, src) * (clip === 'chest' ? 0.7 : 0);
      u.grade.value = fx;
      u.seed.value = Math.floor(src * 24);
      v3.set(kid.position.x, kid.position.y + 1.2, 0).project(camera);
      u.c.value.set(clamp(v3.x * 0.5 + 0.5, 0.2, 0.8), clamp(v3.y * 0.5 + 0.5, 0.2, 0.8));

      v3.set(CHEST_X, 0.7, 0).project(camera);
      pin = {
        x: v3.x * 0.5 + 0.5,
        y: 0.5 - v3.y * 0.5,
        show: clip === 'chest' && src > 12 && src < 12.9 && v3.z < 1 && Math.abs(v3.x) < 0.8 && Math.abs(v3.y) < 0.8,
      };

      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    },
    resize(w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      target.setSize(Math.round(w * dpr), Math.round(h * dpr));
      camera.aspect = w / h;
      post.uniforms.ratio.value = w / h;
    },
    callout: () => pin,
    dispose() {
      trash.forEach((x) => x.dispose());
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
