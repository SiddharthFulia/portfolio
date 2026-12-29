// The still pictures of /machine, taken from the live scene itself:
//   node scripts/machine-stills.mjs
// Needs Chrome and a graphics card. Every picture is cut out (no background)
// and shows the same number of millimetres, see Still.jsx.
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/components/effects/machine');
const LIT = { power: 1, front: 1, fill: 1 };
const HERO = [384, 288], TALL = [384, 352]; // mm; the same sizes stand in Still.jsx
// name: [cue, screen, millimetres, pixels wide, state, theme]
const PICTURES = {
  off: [0, 'shot', HERO, 1400, {}],
  on: [0, 'shot', HERO, 1400, LIT],
  'off-tall': [0, 'tall', TALL, 1100, {}],
  'on-tall': [0, 'tall', TALL, 1100, LIT],
  close: [1, 'shot', [132, 108], 1100, LIT],
  apart: [3, 'shot', [484, 396], 1100, LIT],
  'blueprint-dark': [3, 'shot', [484, 396], 1100, { ink: 1 }],
  'blueprint-light': [3, 'shot', [484, 396], 1100, { ink: 1 }, 'light'],
  chip: [7, 'shot', [132, 108], 1100, LIT],
};

const dir = await mkdtemp(path.join(tmpdir(), 'machine-'));
const entry = `
  import { WebGLRenderTarget } from 'three';
  import { createEngine } from ${JSON.stringify(path.join(HOME, 'engine.js'))};
  import { CUES } from ${JSON.stringify(path.join(HOME, 'cues.js'))};
  const nothing = () => {}, sound = new Proxy({}, { get: () => nothing }), made = {};
  window.take = async ([cue, kind, [mw, mh], width, state, theme = 'dark']) => {
    document.documentElement.dataset.theme = theme;
    made[theme] ??= await createEngine({ canvas: document.createElement('canvas'), theme, phone: false, shadows: true, sound, onLabels: nothing, onHold: nothing, onPower: nothing, onLost: nothing });
    const engine = made[theme], w = width, h = Math.round(width * mh / mw), target = new WebGLRenderTarget(w, h);
    if (state.ink) await engine.prepareBlueprint();
    engine.resize(w, h);
    const shot = { ...structuredClone(CUES[cue][kind]), fit: [mw, mh], box: [0.5, 0.5, 1, 1] };
    const pixels = engine.snapshot({ ...state, shot }, target);
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), rows = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) rows.set(pixels.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    canvas.getContext('2d').putImageData(new ImageData(rows, w, h), 0, 0);
    return canvas.toDataURL('image/webp', 0.86);
  };`;

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const outfile = path.join(dir, 'bundle.js');
  await build({ stdin: { contents: entry, resolveDir: HOME }, bundle: true, format: 'iife', outfile, logLevel: 'error' });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.setContent(`<style>${await readFile(path.join(HOME, '../../../styles/tokens.css'), 'utf8')}</style>`);
  await page.addScriptTag({ path: outfile });
  for (const [name, spec] of Object.entries(PICTURES)) {
    const data = Buffer.from((await page.evaluate((s) => window.take(s), spec)).split(',')[1], 'base64');
    await writeFile(path.join(HOME, 'stills', `${name}.webp`), data);
    console.log(name, `${Math.round(data.length / 1024)} KB`);
  }
} finally {
  await browser.close();
  await rm(dir, { recursive: true, force: true });
}
