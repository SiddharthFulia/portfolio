// The surfaces of the card. On metal the colour is only the tint of what it
// reflects, so every part gets two finishes: a satin face and a polished edge.
import { AdditiveBlending, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix3, MeshPhysicalMaterial, RGBAFormat, RepeatWrapping, ShaderChunk, ShaderMaterial, UnsignedByteType } from 'three';

/** Shared by all shaders. The engine writes them once per frame. */
export const live = {
  uStudio: { value: new Matrix3() }, // turns the reflected studio, not the card
  uTime: { value: 0 },               // seconds of machine time: slows down with everything else
  uPower: { value: 0 },
  uFront: { value: 0 },              // how far the light has run: 0 at the plug, 1 at the chip
  uFill: { value: 0 },               // the same for the glass line on the shroud
  uAmber: { value: new Color() },
  uRose: { value: new Color() },
  uFuchsia: { value: new Color() },
};

// ── Brushed metal: textures made here ────────────────────────────────
// Red and green hold the direction of the brush, blue how strong it is. Alpha
// is not used by three; the scratches go into a second texture for roughness.
const SIZE = 256;
const noise = (() => { const n = new Float32Array(4096).map(() => Math.random()); return (i) => n[((i % 4096) + 4096) % 4096]; })();
const between = (x) => { const i = Math.floor(x), t = x - i; return noise(i) * (1 - t) + noise(i + 1) * t; };

const BRUSH = {
  // u, v from -1 to 1 → [direction x, direction y, scratch]
  circular: (u, v) => { const r = Math.hypot(u, v) || 1; return [-v / r, u / r, between(r * 150) * 0.7 + between(r * 420) * 0.3]; },
  radial: (u, v) => { const r = Math.hypot(u, v) || 1; return [u / r, v / r, between(Math.atan2(v, u) * 130 + 900)]; },
  striped: (u, v) => [1, 0, between(v * 260 + 700) * 0.6 + between(v * 700 + u * 3 + 2000) * 0.4],
};

const texture = (data) => {
  const t = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};

function brushed(kind) {
  const way = new Uint8Array(SIZE * SIZE * 4), rough = new Uint8Array(SIZE * SIZE * 4);
  for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, k += 4) {
    const [x, y, s] = BRUSH[kind]((i + 0.5) / SIZE * 2 - 1, (j + 0.5) / SIZE * 2 - 1);
    way.set([x * 127 + 128, y * 127 + 128, 255, 255], k);
    rough.set([255, 150 + s * 105, 255, 255], k); // roughness is read from green
  }
  return { anisotropyMap: texture(way), roughnessMap: texture(rough) };
}

// What the chip looks like without its lid: rows of the same block, with a bar
// down the middle. Bright where it calculates.
function floorplan() {
  const data = new Uint8Array(SIZE * SIZE * 4), cell = (t, n) => { const c = t * n, f = c - Math.floor(c); return [Math.floor(c), Math.min(f, 1 - f)]; };
  for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, k += 4) {
    const u = i / SIZE, v = j / SIZE, [a, du] = cell(u, 6), [b, dv] = cell(v, 4), [c, eu] = cell(u, 24), [d, ev] = cell(v, 20);
    const rim = Math.min(u, v, 1 - u, 1 - v) < 0.035, bar = Math.abs(v - 0.5) < 0.035;
    const block = du < 0.05 || dv < 0.04 ? 0.06 : 0.45 + 0.4 * noise(a * 7 + b * 31) - (eu < 0.14 || ev < 0.16 ? 0.3 : 0) + 0.18 * noise(c * 13 + d * 57);
    const l = Math.max(0.03, Math.min(1, rim ? 0.12 : bar ? 0.3 + 0.5 * noise(c) : block));
    data.set([l * 255, l * 255, l * 255, 255], k);
  }
  return texture(data);
}

// A glint far brighter than its neighbour cannot be smoothed at an edge: steps show.
const CALM_GLINTS = `#include <opaque_fragment>
  gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(4.5));`;

// ── The material ─────────────────────────────────────────────────────
const patch = (src, find, put) => src.replace(find, put);
// three 0.157 cannot turn the environment yet, so its two lookups are turned here.
const TURNED_ENV = `uniform mat3 uStudio;\n${ShaderChunk.envmap_physical_pars_fragment}`
  .replace('textureCubeUV( envMap, worldNormal, 1.0 )', 'textureCubeUV( envMap, uStudio * worldNormal, 1.0 )')
  .replace('textureCubeUV( envMap, reflectVec, roughness )', 'textureCubeUV( envMap, uStudio * reflectVec, roughness )');

const HUES = `
uniform vec3 uAmber, uRose, uFuchsia;
vec3 hue(float t) { t = clamp(t, 0.0, 1.0); return t < 0.5 ? mix(uAmber, uRose, t * 2.0) : mix(uRose, uFuchsia, t * 2.0 - 1.0); }`;

const KINDS = {
  // Glass shows the studio and nothing else: a lamp of its own would leave a hot spot in the middle.
  glass: { frag: [['#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.0); reflectedLight.directDiffuse = vec3(0.0);']] },
  // The bare chip is as smooth as glass, so the same goes for it.
  die: { frag: [['#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.0);']] },
  // Copper lines. aRun: millimetres left to the chip, and the phase of this line.
  trace: {
    head: `uniform float uTime, uPower, uFront; varying vec2 vRun;${HUES}`,
    frag: [['#include <emissivemap_fragment>', `
      float left = vRun.x / 210.0;
      float lit = smoothstep(1.0 - uFront - 0.04, 1.0 - uFront + 0.04, left);
      float tip = exp(-pow((left - 1.0 + uFront) * 16.0, 2.0)) * step(0.001, uFront) * (1.0 - step(0.999, uFront));
      float beat = fract(vRun.x / 80.0 + uTime / 0.6 + vRun.y * 0.35); // two for every pulse of the chip
      totalEmissiveRadiance += hue(1.0 - vRun.x / 140.0) * (lit * uPower * (0.16 + 3.2 * exp(-beat * 6.5)) + tip * 7.0);`]],
    vert: [['#include <common>', '#include <common>\nattribute vec2 aRun; varying vec2 vRun;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvRun = aRun;']],
  },
};

// Things that shine by themselves: the line in the shroud and the glow over the chip.
const shining = (fragmentShader, more) => new ShaderMaterial({
  uniforms: live,
  vertexShader: 'varying vec3 vAt; varying vec2 vUv; void main() { vAt = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 vAt; varying vec2 vUv; uniform float uTime, uPower, uFront, uFill;${HUES}\nvoid main() { ${fragmentShader} }`,
  ...more,
});
const LINE = `
  float x = vAt.x / 296.0 + 0.5;
  float lit = smoothstep(0.0, 0.012, uFill - x);
  float tip = exp(-pow((uFill - x) * 26.0, 2.0)) * step(0.002, uFill) * (1.0 - step(0.999, uFill));
  float wave = 0.72 + 0.28 * sin((x * 2.0 - uTime / 1.2) * 6.2832);
  gl_FragColor = vec4(vec3(0.012) + hue(x) * (lit * mix(1.6, 3.4 * wave, uPower) + tip * 6.0), 1.0);`;
const HALO = `
  float r = length(vUv - 0.5) * 2.0;
  float beat = exp(-fract(uTime / 1.2) * 3.5);
  float g = pow(max(0.0, 1.0 - r), 2.6) * uPower * smoothstep(0.9, 1.0, uFront) * (0.5 + 0.35 * beat);
  gl_FragColor = vec4(mix(uFuchsia, uAmber, pow(max(0.0, 1.0 - r), 3.0)) * g, 0.0);`;

/** Metal that stands in our studio. `kind` adds one of KINDS. */
export class StudioMaterial extends MeshPhysicalMaterial {
  constructor({ kind = '', ...rest } = {}) {
    super({ metalness: 1, ...rest });
    this.kind = kind;
  }

  copy(source) { super.copy(source); this.kind = source.kind; return this; }

  customProgramCacheKey() { return `studio-${this.kind}`; }

  onBeforeCompile(shader) {
    Object.assign(shader.uniforms, live);
    const { head = '', frag = [], vert = [] } = KINDS[this.kind] || {};
    shader.fragmentShader = frag.reduce((s, [a, b]) => patch(s, a, b), patch(patch(`${head}\n${shader.fragmentShader}`, '#include <envmap_physical_pars_fragment>', TURNED_ENV), '#include <opaque_fragment>', CALM_GLINTS));
    shader.vertexShader = vert.reduce((s, [a, b]) => patch(s, a, b), shader.vertexShader);
  }
}

export function makeFinishes() {
  const brush = { circular: brushed('circular'), radial: brushed('radial'), striped: brushed('striped') };
  const plan = floorplan();
  const metal = (color, roughness, more) => new StudioMaterial({ color, roughness, ...more });
  const all = {
    // the shroud: dark anodised, with a warm polished edge
    graphite: metal('#484854', 0.52, { ...brush.striped, anisotropy: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
    armour: metal('#2c2c36', 0.42, { ...brush.striped, anisotropy: 0.7, clearcoat: 0.35, clearcoatRoughness: 0.28 }),
    gilt: metal('#f0bd84', 0.13),
    steel: metal('#c9c6c4', 0.16),
    // heat-tinted steel around the fans
    tinted: metal('#d8c6c0', 0.14, { iridescence: 0.85, iridescenceIOR: 1.9, iridescenceThicknessRange: [240, 240] }),
    hub: metal('#8f8c92', 0.34, { ...brush.circular, anisotropy: 0.85 }),
    blade: metal('#26262e', 0.36, { metalness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.22, iridescence: 0.25, iridescenceIOR: 1.6, iridescenceThicknessRange: [380, 380] }),
    fin: metal('#e4e2e6', 0.5, { vertexColors: true }),
    satin: metal('#8f8c90', 0.4, { ...brush.striped, anisotropy: 0.6 }),
    nickel: metal('#6f6b70', 0.38),
    copper: metal('#e08a5a', 0.2),
    copperFace: metal('#d98457', 0.36, { ...brush.radial, anisotropy: 0.8 }),
    board: metal('#1b1c26', 0.42, { metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.22 }),
    boardEdge: metal('#57503c', 0.5, { metalness: 0.2 }),
    gold: metal('#ffce7a', 0.2),
    trace: metal('#8a6a3c', 0.34, { kind: 'trace' }),
    package: metal('#2a2b33', 0.4, { metalness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    ceramic: metal('#6d6d76', 0.55, { metalness: 0.35 }),
    die: metal('#9a97a2', 0.2, { kind: 'die', map: plan, emissive: '#ff6a3c', emissiveMap: plan, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [270, 270] }),
    plug: metal('#26262c', 0.45, { metalness: 0.4 }),
    glass: metal('#000000', 0.04, { metalness: 0, kind: 'glass', ior: 1.6, transparent: true, depthWrite: false, blending: AdditiveBlending }),
    light: shining(LINE),
    halo: shining(HALO, { transparent: true, depthWrite: false, blending: AdditiveBlending }),
  };
  const textures = [plan, ...Object.values(brush).flatMap((b) => Object.values(b))];
  return { ...all, dispose() { Object.values(all).forEach((m) => m.dispose()); textures.forEach((t) => t.dispose()); } };
}

