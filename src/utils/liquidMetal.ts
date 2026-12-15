const VERT_SRC = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';

const FRAG_SRC = `precision highp float;
uniform vec2 uRes;
uniform float uT;
uniform vec2 uMouse;
uniform float uHover;
uniform sampler2D uMask;
uniform float uText;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
}

float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}

float height(vec2 q, float t){
  vec2 w = vec2(fbm(q * 0.9 + vec2(t * 0.11, -t * 0.07)), fbm(q * 0.9 + vec2(-t * 0.09, t * 0.13) + 5.2));
  return fbm(q * 0.8 + 1.6 * w + vec2(t * 0.05, 0.0));
}

vec3 env(vec3 r){
  float y = r.y;
  float sky = smoothstep(-0.05, 0.6, y);
  float band = exp(-pow((y + 0.12) * 2.6, 2.0));
  vec3 c = mix(vec3(0.30, 0.33, 0.42), vec3(0.78, 0.81, 0.90), sky);
  c = mix(c, vec3(0.05, 0.06, 0.12), band * 0.85);
  c += vec3(0.9, 0.93, 1.0) * pow(max(r.x * 0.6 + r.y * 0.8, 0.0), 24.0) * 0.6;
  return c;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 q = vec2(uv.x * uRes.x / uRes.y, uv.y) * 0.55;
  float t = uT;
  float e = 0.06;
  float h  = height(q, t);
  float hx = height(q + vec2(e, 0.0), t);
  float hy = height(q + vec2(0.0, e), t);
  vec3 n = normalize(vec3((h - hx) * 1.4, (h - hy) * 1.4, 0.10));

  if (uMouse.x >= 0.0){
    vec2 d = uv - uMouse; d.x *= uRes.x / uRes.y;
    float k = exp(-dot(d, d) * 18.0) * uHover;
    n = normalize(n + vec3(-d * 2.5 * k, 0.0));
  }

  vec3 v = vec3(0.0, 0.0, 1.0);
  vec3 rR = reflect(-v, normalize(n + vec3(0.035, 0.0, 0.0)));
  vec3 rG = reflect(-v, n);
  vec3 rB = reflect(-v, normalize(n - vec3(0.035, 0.0, 0.0)));
  vec3 col = vec3(env(rR).r, env(rG).g, env(rB).b);

  float bend = clamp(length(n.xy) * 1.6, 0.0, 1.0);
  col += vec3(1.0, 0.45, 0.12) * smoothstep(0.55, 0.95, bend) * max(n.x, 0.0) * 0.25;
  col += vec3(0.25, 0.55, 1.0) * smoothstep(0.55, 0.95, bend) * max(-n.x, 0.0) * 0.35;

  float edge = min(min(uv.x, 1.0 - uv.x) * uRes.x, min(uv.y, 1.0 - uv.y) * uRes.y);
  col = mix(col, vec3(0.92, 0.94, 1.0), smoothstep(2.0, 0.0, edge) * 0.6);
  col *= mix(0.86, 1.0, smoothstep(0.0, 0.45, uv.y));
  col *= vec3(0.9, 0.95, 1.08);
  col = (col - 0.5) * 1.15 + 0.5;
  col = clamp(col, 0.0, 1.0);

  if (uText > 0.5) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 base = mix(vec3(0.84, 0.88, 1.0), vec3(1.0, 1.0, 1.0), uv.y);
    vec3 c = base * (0.78 + 0.32 * lum);
    c = mix(c, vec3(0.72, 0.80, 1.0), (1.0 - lum) * 0.22);
    c += vec3(1.0, 0.94, 0.78) * pow(lum, 4.0) * 0.06;
    c = clamp(c, 0.0, 1.0);
    vec2 mu = vec2(uv.x, 1.0 - uv.y);
    float m = texture2D(uMask, mu).a;
    vec2 px = 2.2 / uRes;
    float er = 1.0;
    er = min(er, texture2D(uMask, mu + vec2( px.x, 0.0)).a);
    er = min(er, texture2D(uMask, mu + vec2(-px.x, 0.0)).a);
    er = min(er, texture2D(uMask, mu + vec2(0.0,  px.y)).a);
    er = min(er, texture2D(uMask, mu + vec2(0.0, -px.y)).a);
    er = min(er, texture2D(uMask, mu + px).a);
    er = min(er, texture2D(uMask, mu - px).a);
    float rim = clamp(m - er, 0.0, 1.0);
    float topLit = texture2D(uMask, mu + vec2(0.0, 2.5 * px.y)).a;
    float light = mix(0.75, 1.0, 1.0 - topLit);
    c = mix(c, vec3(1.0), rim * light);
    gl_FragColor = vec4(c * m, m);
  } else {
    gl_FragColor = vec4(col, 1.0);
  }
}`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || 'Shader error');
  }
  return shader;
}

export function mountLiquidMetal(
  el: HTMLElement,
  opts: { text?: boolean } = {},
): () => void {
  const textMode = !!opts.text;
  const canvas = document.createElement('canvas');
  canvas.className = 'lm-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  el.prepend(canvas);

  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: textMode,
    premultipliedAlpha: true,
  });
  if (!gl) {
    canvas.remove();
    return () => {};
  }

  let program: WebGLProgram;
  try {
    program = gl.createProgram()!;
    gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(program);
    gl.useProgram(program);
  } catch {
    canvas.remove();
    return () => {};
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {
    tx: gl.getUniformLocation(program, 'uText'),
    mask: gl.getUniformLocation(program, 'uMask'),
    res: gl.getUniformLocation(program, 'uRes'),
    t: gl.getUniformLocation(program, 'uT'),
    m: gl.getUniformLocation(program, 'uMouse'),
    h: gl.getUniformLocation(program, 'uHover'),
  };

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, textMode ? 0 : 255]),
  );

  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const uploadTextMask = () => {
    if (!textMode) return;
    const rect = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const tmp = document.createElement('canvas');
    tmp.width = canvas.width;
    tmp.height = canvas.height;
    const ctx = tmp.getContext('2d')!;
    const zoomScale = el.offsetWidth ? rect.width / el.offsetWidth : 1;
    ctx.scale(dpr * zoomScale, dpr * zoomScale);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        cs.letterSpacing;
    }
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';
    const probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.appendChild(probe);
    const baseline = (probe.getBoundingClientRect().top - rect.top) / zoomScale;
    probe.remove();
    const padL = parseFloat(cs.paddingLeft) || 0;
    const txt = el.textContent || '';
    ctx.fillText(cs.textTransform === 'uppercase' ? txt.toUpperCase() : txt, padL, baseline);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tmp);
  };

  el.classList.add(textMode ? 'lm-text' : 'lm-on');

  const resize = () => {
    const rect = el.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    uploadTextMask();
  };

  resize();
  if (textMode && document.fonts) {
    document.fonts.ready.then(resize);
  }
  if (textMode) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(el);
  window.addEventListener('lm-resize', resize);

  const mouse = { x: -1, y: -1 };
  let hover = 0;
  let targetHover = 0;

  const onMove = (e: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) / rect.width;
    mouse.y = 1 - (e.clientY - rect.top) / rect.height;
    targetHover = 1;
  };
  const onLeave = () => {
    targetHover = 0;
  };
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);

  let raf = 0;
  let visible = true;
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(draw);
  });
  io.observe(el);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0;
  let lastNow = 0;

  function draw(now: number) {
    raf = 0;
    hover += (targetHover - hover) * 0.08;
    const dt = Math.min(0.05, (now - (lastNow || now)) / 1000);
    lastNow = now;
    time += dt * (1.6 + 0.6 * hover);

    gl!.uniform2f(uniforms.res, canvas.width, canvas.height);
    gl!.uniform1f(uniforms.t, reduced ? 4 : time);
    gl!.uniform2f(uniforms.m, hover > 0.01 ? mouse.x : -1, hover > 0.01 ? mouse.y : -1);
    gl!.uniform1f(uniforms.h, hover);
    gl!.uniform1f(uniforms.tx, textMode ? 1 : 0);
    gl!.uniform1i(uniforms.mask, 0);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    if (textMode) gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);

    if (visible && !reduced) {
      raf = requestAnimationFrame(draw);
    }
  }

  raf = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener('lm-resize', resize);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerleave', onLeave);
    el.classList.remove('lm-on', 'lm-text');
    canvas.remove();
  };
}
