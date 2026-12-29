// Draws one frame with WebGL2, in the order and with the numbers of spec.js,
// so what is on screen here is what the export gives.
//
// Rows run from the top down everywhere: row 0 of every texture and of the
// frame buffer is the top of the picture. Only the last copy to the canvas flips.
import {
  BACKDROP, GRAIN_TILE, LUT_SIZE, blurSigma, buildLut, grainCell, grainOffset, grainTile,
  needsLut, pixelGrid, rasterGate, rasterMask, rgbOf, sharpenAmount,
} from './spec';

const BLEND_ID = { normal: 0, screen: 1, multiply: 2, overlay: 3, lighten: 4, darken: 5, difference: 6 };
const TAPS = 20;               // most blur samples to one side
const SOFTEST = 6.5;           // blur is done at a size where sigma is at most this

const VERT = `#version 300 es
layout(location=0) in vec2 at;
uniform vec4 uBox;     // centre x, y, half width, half height in pixels
uniform vec2 uTurn;    // cos, sin
uniform vec2 uFrame;
uniform float uGrow;   // extra pixels around, for the soft edge
out vec2 vUv;
out vec2 vPx;
void main() {
  vec2 c = at * 2.0 - 1.0;
  vec2 p = c * (uBox.zw + uGrow);
  vPx = p;
  vUv = p / (uBox.zw * 2.0) + 0.5;
  vec2 q = vec2(p.x * uTurn.x - p.y * uTurn.y, p.x * uTurn.y + p.y * uTurn.x) + uBox.xy;
  gl_Position = vec4(q / uFrame * 2.0 - 1.0, 0.0, 1.0);
}`;

const COPY = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform bool uFlipY;
void main() { vec2 p = vUv; if (uFlipY) p.y = 1.0 - p.y; o = vec4(texture(uTex, p).rgb, 1.0); }`;

// Reading a source: crop and flip.
const READ = `
uniform sampler2D uTex;
uniform vec4 uCrop;
uniform vec2 uFlip;
uniform vec2 uTexel;
vec2 place(vec2 uv) {
  uv = mix(uv, 1.0 - uv, uFlip);
  return clamp(uCrop.xy + uv * (uCrop.zw - uCrop.xy), uCrop.xy + uTexel * 0.5, uCrop.zw - uTexel * 0.5);
}`;

const FIT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
${READ}
void main() { o = texture(uTex, place(vUv)); }`;

const CELLS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
${READ}
uniform vec2 uGrid; uniform float uLod;
void main() {
  vec2 cell = floor(vUv * uGrid);
  vec4 sum = vec4(0.0);
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) sum += textureLod(uTex, place((cell + (vec2(x, y) + 0.5) / 8.0) / uGrid), uLod);
  o = sum / 64.0;
}`;

const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uStep; uniform float uSigma;
void main() {
  vec4 sum = texture(uTex, vUv); float all = 1.0;
  int n = min(${TAPS}, int(ceil(uSigma * 3.2)));
  for (int i = 1; i <= n; i++) {
    float w = exp(-0.5 * float(i * i) / (uSigma * uSigma));
    sum += (texture(uTex, vUv + uStep * float(i)) + texture(uTex, vUv - uStep * float(i))) * w;
    all += 2.0 * w;
  }
  o = sum / all;
}`;

const FILL = `#version 300 es
precision highp float;
out vec4 o; uniform vec4 uColor;
void main() { o = uColor; }`;

const PICTURE = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv; in vec2 vPx; out vec4 o;
${READ}
uniform vec4 uBox;
uniform vec2 uFrame;
uniform float uSharp;
uniform bool uKeyOn; uniform vec3 uKey; uniform vec2 uKeyRange;
uniform bool uLutOn; uniform sampler3D uLut;
uniform float uVignette;
uniform float uGrain; uniform sampler2D uTile; uniform vec2 uTileAt; uniform float uCell;
uniform bool uMaskOn; uniform sampler2D uMask;
uniform float uOpacity; uniform float uLight;
uniform int uGate; uniform sampler2D uField; uniform float uProgress;
uniform int uMode; uniform sampler2D uBelow;

vec4 pick(vec2 uv) { vec4 c = texture(uTex, place(uv)); return c; }
vec3 plain(vec4 c) { return c.a > 0.0 ? clamp(c.rgb / c.a, 0.0, 1.0) : vec3(0.0); }
vec2 plane(vec3 c) { float y = dot(c, vec3(0.2126, 0.7152, 0.0722)); return vec2((c.b - y) / 1.8556, (c.r - y) / 1.5748); }
vec3 mixed(vec3 b, vec3 s) {
  if (uMode == 1) return 1.0 - (1.0 - b) * (1.0 - s);
  if (uMode == 2) return b * s;
  if (uMode == 3) return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));
  if (uMode == 4) return max(b, s);
  if (uMode == 5) return min(b, s);
  if (uMode == 6) return abs(b - s);
  return s;
}
void main() {
  vec2 uv = clamp(vUv, 0.0, 1.0);
  vec4 c = pick(uv);
  if (uSharp > 0.0) {
    vec2 d = 0.5 / uBox.zw;
    vec4 around = pick(clamp(uv + vec2(d.x, 0.0), 0.0, 1.0)) + pick(clamp(uv - vec2(d.x, 0.0), 0.0, 1.0)) + pick(clamp(uv + vec2(0.0, d.y), 0.0, 1.0)) + pick(clamp(uv - vec2(0.0, d.y), 0.0, 1.0));
    c = vec4(clamp(c.rgb * (1.0 + 4.0 * uSharp) - uSharp * around.rgb, 0.0, c.a), c.a);
  }
  float a = c.a;
  vec3 rgb = plain(c);
  if (uKeyOn) a *= clamp((distance(plane(rgb), plane(uKey)) - uKeyRange.x) / uKeyRange.y, 0.0, 1.0);
  if (uLutOn) rgb = texture(uLut, (rgb * ${(LUT_SIZE - 1).toFixed(1)} + 0.5) / ${LUT_SIZE.toFixed(1)}).rgb;
  if (uVignette != 0.0) {
    float d = distance(uv, vec2(0.5)) / 0.70710678;
    rgb = mix(rgb, vec3(uVignette > 0.0 ? 0.0 : 1.0), abs(uVignette) * 0.85 * smoothstep(0.3, 1.0, d));
  }
  if (uGrain > 0.0) {
    vec2 cell = mod(floor(uv * uBox.zw * 2.0 / uCell) + uTileAt, ${GRAIN_TILE.toFixed(1)});
    rgb = clamp(rgb + (texelFetch(uTile, ivec2(cell), 0).r * 255.0 - 128.0) / 255.0 * uGrain, 0.0, 1.0);
  }
  rgb *= uLight;
  if (uMaskOn) a *= texture(uMask, uv).r;
  a *= uOpacity;
  vec2 edge = clamp(uBox.zw - abs(vPx) + 0.5, 0.0, 1.0);
  a *= edge.x * edge.y;
  if (uGate != 0) {
    float g = clamp((uProgress * 1.04 - texture(uField, gl_FragCoord.xy / uFrame).r) / 0.04, 0.0, 1.0);
    a *= uGate == 2 ? 1.0 - g : g;
  }
  if (uMode != 0) rgb = mixed(texelFetch(uBelow, ivec2(gl_FragCoord.xy), 0).rgb, rgb);
  o = vec4(rgb, a);
}`;

class Cache {
  constructor(size, free) { this.map = new Map(); this.size = size; this.free = free; }
  get(key, make) {
    let v = this.map.get(key);
    if (v) { this.map.delete(key); this.map.set(key, v); return v; }
    v = make();
    this.map.set(key, v);
    if (this.map.size > this.size) { const [k, old] = this.map.entries().next().value; this.map.delete(k); this.free(old); }
    return v;
  }
  clear() { for (const v of this.map.values()) this.free(v); this.map.clear(); }
}

export class Compositor {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no-webgl2');
    this.gl = gl;
    this.lost = (e) => { e.preventDefault(); this.dead = true; };
    this.back = () => { this.dead = false; this.build(); this.onRestore?.(); };
    canvas.addEventListener('webglcontextlost', this.lost);
    canvas.addEventListener('webglcontextrestored', this.back);
    this.quick = false;          // smaller colour tables while a slider is being dragged
    this.build();
  }

  build() {
    const { gl } = this;
    this.programs = { copy: this.program(COPY), fit: this.program(FIT), cells: this.program(CELLS), blur: this.program(BLUR), fill: this.program(FILL), picture: this.program(PICTURE) };
    this.quad = gl.createVertexArray();
    gl.bindVertexArray(this.quad);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.fbo = gl.createFramebuffer();
    this.sources = new Map();       // id → { tex, w, h, mips, used }
    this.targets = new Map();       // name → { tex, w, h }
    const free = (t) => gl.deleteTexture(t);
    this.luts = new Cache(24, free);
    this.masks = new Cache(24, free);
    this.fields = new Cache(8, free);
    this.tile = this.texture(gl.NEAREST, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GRAIN_TILE, GRAIN_TILE, 0, gl.RED, gl.UNSIGNED_BYTE, grainTile());
    this.blankLut = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, this.blankLut);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    this.drawn = 0;
  }

  program(fragment) {
    const { gl } = this;
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    const at = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i += 1) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); }
    return { p, at };
  }

  texture(filter, wrap) {
    const { gl } = this;
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter ?? gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter ?? gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ?? gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap ?? gl.CLAMP_TO_EDGE);
    return tex;
  }

  target(name, w, h) {
    const { gl } = this;
    let t = this.targets.get(name);
    if (!t) { t = { tex: this.texture(), w: 0, h: 0 }; this.targets.set(name, t); }
    if (t.w !== w || t.h !== h) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      t.w = w; t.h = h;
    }
    return t;
  }

  resize(w, h) {
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; return true; }
    return false;
  }

  // ── Drawing ──────────────────────────────────────────────────

  into(t) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? this.fbo : null);
    if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    this.size = t ? [t.w, t.h] : [this.canvas.width, this.canvas.height];
    gl.viewport(0, 0, this.size[0], this.size[1]);
  }

  use(name, box, turn = 0, grow = 0) {
    const { gl } = this;
    const { p, at } = this.programs[name];
    gl.useProgram(p);
    const [w, h] = this.size;
    const b = box || { cx: w / 2, cy: h / 2, w, h };
    gl.uniform4f(at.uBox, b.cx, b.cy, b.w / 2, b.h / 2);
    gl.uniform2f(at.uTurn, Math.cos(turn), Math.sin(turn));
    gl.uniform2f(at.uFrame, w, h);
    gl.uniform1f(at.uGrow, grow);
    return at;
  }
  bind(unit, tex, at, kind) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind || gl.TEXTURE_2D, tex);
    gl.uniform1i(at, unit);
  }
  go() { this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }

  /** Brings a source onto the graphics card, again only when it shows something new. */
  load(source, mips) {
    const { gl } = this;
    let s = this.sources.get(source.id);
    if (!s) { s = { tex: this.texture(), mips: false, filter: false }; this.sources.set(source.id, s); }
    s.used = this.drawn;
    if (source.fresh || !s.w || s.w !== source.w || s.h !== source.h) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, s.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source.image); } catch { return s.w ? s : null; }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      s.w = source.w; s.h = source.h; s.mips = false;
    }
    // Smaller copies for shrinking, made once per new picture.
    const smaller = mips || s.mips;
    if (smaller !== s.mips || smaller !== s.filter) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, s.tex);
      if (smaller && !s.mips) gl.generateMipmap(gl.TEXTURE_2D);
      if (smaller !== s.filter) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smaller ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      s.mips = smaller; s.filter = smaller;
    }
    return s;
  }
  forget(id) { const s = this.sources.get(id); if (s) { this.gl.deleteTexture(s.tex); this.sources.delete(id); } }

  lut(clip) {
    const { gl } = this;
    const c = clip.color;
    const key = JSON.stringify([c.brightness, c.contrast, c.saturation, c.temperature, c.tint, c.hue, c.gamma, clip.look, clip.lookAmount, clip.chroma.on ? clip.chroma : 0]);
    return this.luts.get(key, () => {
      const n = LUT_SIZE;
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB16F, n, n, n, 0, gl.RGB, gl.FLOAT, buildLut(clip, n));
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
      return tex;
    });
  }
  mask(clip, w, h) {
    const { gl } = this;
    const most = clip.mask.type === 'heart' || clip.mask.type === 'star' || clip.mask.type === 'hexagon' ? 512 : 900;
    const k = Math.min(1, (this.exact ? 2048 : most) / Math.max(w, h));
    const mw = Math.max(2, Math.round(w * k)); const mh = Math.max(2, Math.round(h * k));
    return this.masks.get(`${clip.mask.type}|${clip.mask.radius}|${clip.mask.feather}|${mw}|${mh}`, () => {
      const tex = this.texture();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, mw, mh, 0, gl.RED, gl.UNSIGNED_BYTE, rasterMask(clip.mask, mw, mh));
      return tex;
    });
  }
  field(name, w, h) {
    const { gl } = this;
    return this.fields.get(`${name}|${w}|${h}`, () => {
      const tex = this.texture(gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, rasterGate(name, w, h));
      return tex;
    });
  }

  /** Crop, flip, pixelate and blur. Gives what the last step reads from. */
  prepare(source, clip, w, h, sigma) {
    const { gl } = this;
    const { crop } = clip;
    const cropW = source.w * (1 - crop.l - crop.r);
    const grid = clip.overlay ? null : pixelGrid(clip, w, h);
    const s = this.load(source, !!grid || cropW / Math.max(1, sigma > SOFTEST ? (w * SOFTEST) / sigma : w) > 1.4);
    if (!s) return null;
    let from = { tex: s.tex, crop: clip.overlay ? [0, 0, 1, 1] : [crop.l, crop.t, 1 - crop.r, 1 - crop.b], flip: [clip.flipH ? 1 : 0, clip.flipV ? 1 : 0], texel: [1 / source.w, 1 / source.h] };
    const whole = (t, name) => { from = { tex: t.tex, crop: [0, 0, 1, 1], flip: [0, 0], texel: [1 / t.w, 1 / t.h], name }; };
    const read = (at) => { this.bind(0, from.tex, at.uTex); gl.uniform4f(at.uCrop, ...from.crop); gl.uniform2f(at.uFlip, ...from.flip); gl.uniform2f(at.uTexel, ...from.texel); };
    gl.disable(gl.BLEND);
    if (grid) {
      const t = this.target('cells', grid.cols, grid.rows);
      this.into(t);
      const at = this.use('cells');
      read(at);
      gl.uniform2f(at.uGrid, grid.cols, grid.rows);
      gl.uniform1f(at.uLod, Math.max(0, Math.log2(cropW / grid.cols / 8)));
      this.go();
      whole(t);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    if (sigma > 0.05) {
      const k = Math.min(1, SOFTEST / sigma, 2048 / Math.max(w, h));
      const bw = Math.max(2, Math.round(w * k)); const bh = Math.max(2, Math.round(h * k));
      const a = this.target('blurA', bw, bh);
      this.into(a);
      read(this.use('fit'));
      this.go();
      const b = this.target('blurB', bw, bh);
      for (const [to, src, dx, dy, sig] of [[b, a, 1 / bw, 0, (sigma * bw) / w], [a, b, 0, 1 / bh, (sigma * bh) / h]]) {
        this.into(to);
        const at = this.use('blur');
        this.bind(0, src.tex, at.uTex);
        gl.uniform2f(at.uStep, dx, dy);
        gl.uniform1f(at.uSigma, Math.max(0.01, sig));
        this.go();
      }
      whole(a);
    }
    return from;
  }

  picture(layer, source, frame, H, backdrop) {
    const { gl } = this;
    const { clip } = layer;
    const box = backdrop ? this.cover(layer, source) : layer;
    const [W0, H0] = [this.acc.w, this.acc.h];
    if (box.w < 0.5 || box.h < 0.5) return;
    const sigma = backdrop ? BACKDROP.blur * H0 : blurSigma(clip) * box.h;
    // A picture much larger than the frame is prepared at a size that still looks sharp.
    const from = this.prepare(source, clip, box.w, box.h, sigma);
    if (!from) return;
    const mode = backdrop ? 0 : BLEND_ID[clip.blend] || 0;
    if (mode) {
      // The mode needs to see what is below: copy it first.
      const below = this.target('below', W0, H0);
      this.into(this.acc);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, below.tex);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W0, H0);
    }
    this.into(this.acc);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    const at = this.use('picture', box, backdrop ? 0 : (layer.rotation * Math.PI) / 180, 1);
    this.bind(0, from.tex, at.uTex);
    gl.uniform4f(at.uCrop, ...from.crop); gl.uniform2f(at.uFlip, ...from.flip); gl.uniform2f(at.uTexel, ...from.texel);
    const media = !clip.overlay && !backdrop;
    gl.uniform1f(at.uSharp, backdrop ? 0 : sharpenAmount(clip));
    const { chroma } = clip;
    gl.uniform1i(at.uKeyOn, media && chroma.on ? 1 : 0);
    if (chroma.on) { gl.uniform3f(at.uKey, ...rgbOf(chroma.color)); gl.uniform2f(at.uKeyRange, chroma.similarity * 0.5, chroma.blend * 0.5 + 0.01); }
    const lut = !backdrop && needsLut(clip);
    gl.uniform1i(at.uLutOn, lut ? 1 : 0);
    this.bind(1, lut ? this.lut(clip) : this.blankLut, at.uLut, gl.TEXTURE_3D);
    if (lut) this.bind(1, this.lut(clip), at.uLut, gl.TEXTURE_3D);
    gl.uniform1f(at.uVignette, backdrop ? 0 : clip.color.vignette);
    gl.uniform1f(at.uGrain, backdrop ? 0 : clip.color.grain);
    this.bind(2, this.tile, at.uTile);
    const off = grainOffset(frame);
    gl.uniform2f(at.uTileAt, off.x, off.y);
    gl.uniform1f(at.uCell, this.exact ? grainCell(H) : Math.max(0.5, H0 / 540));
    const masked = !backdrop && clip.mask.type !== 'none';
    gl.uniform1i(at.uMaskOn, masked ? 1 : 0);
    this.bind(3, this.tile, at.uMask);
    if (masked) this.bind(3, this.mask(clip, box.w, box.h), at.uMask);
    gl.uniform1f(at.uOpacity, layer.opacity);
    gl.uniform1f(at.uLight, backdrop ? BACKDROP.light : 1);
    const gate = !backdrop && layer.gate;
    gl.uniform1i(at.uGate, gate ? (gate.inverse ? 2 : 1) : 0);
    this.bind(4, this.tile, at.uField);
    if (gate) { this.bind(4, this.field(gate.field, W0, H0), at.uField); gl.uniform1f(at.uProgress, gate.p); }
    gl.uniform1i(at.uMode, mode);
    this.bind(5, mode ? this.targets.get('below').tex : this.tile, at.uBelow);
    this.go();
  }

  /** The box of a picture that fills the frame. */
  cover(layer, source) {
    const { crop } = layer.clip;
    const { w: W, h: H } = this.acc;
    const w = (layer.media?.width || source.w) * (1 - crop.l - crop.r); const h = (layer.media?.height || source.h) * (1 - crop.t - crop.b);
    const k = Math.max(W / w, H / h);
    return { cx: W / 2, cy: H / 2, w: w * k, h: h * k };
  }

  fill(hex, opacity) {
    const { gl } = this;
    this.into(this.acc);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.uniform4f(this.use('fill').uColor, ...rgbOf(hex), opacity);
    this.go();
  }

  /**
   * Draws a scene from sceneAt(), made for this size.
   *   sourceOf(layer) → { id, image, w, h, fresh } or null while it isn't there
   */
  render(scene, sourceOf, w, h) {
    if (this.dead) return;
    const { gl } = this;
    this.drawn += 1;
    gl.bindVertexArray(this.quad);
    this.acc = this.target('frame', w, h);
    for (const layer of scene.layers) {
      if (layer.kind === 'color') this.fill(layer.color, 1);
      else if (layer.kind === 'cover') this.fill(layer.color, layer.opacity);
      else {
        const source = sourceOf(layer);
        if (source) this.picture(layer, source, scene.frame, h, layer.kind === 'backdrop');
      }
    }
    this.into(null);
    gl.disable(gl.BLEND);
    const at = this.use('copy');
    this.bind(0, this.acc.tex, at.uTex);
    gl.uniform1i(at.uFlipY, 1);
    this.go();
    // Textures nobody asked for in a while.
    if (this.drawn % 240 === 0) for (const [id, s] of this.sources) if (this.drawn - s.used > 480) this.forget(id);
  }

  /** The pixels of the last frame, rows from the top. */
  read() {
    const { gl } = this;
    const { w, h } = this.acc;
    const out = new Uint8ClampedArray(w * h * 4);
    this.into(this.acc);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(out.buffer));
    return new ImageData(out, w, h);
  }

  destroy() {
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.canvas.removeEventListener('webglcontextrestored', this.back);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.dead = true;
  }
}
