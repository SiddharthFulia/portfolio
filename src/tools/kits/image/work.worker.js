// Runs the pixel functions away from the page, so that sliders never stick.
import * as artwork from "./artwork.js";
import * as pixels from "./pixels.js";
import { gifWriter, readGif } from "./gif.js";

const OPS = { ...pixels, ...artwork };
const writers = new Map();
const extra = {
  readGif: ({ bytes, most }) => readGif(bytes, { most }),
  gifStart: ({ id, ...p }) => { writers.set(id, gifWriter(p)); },
  gifAdd: ({ id, data, delay }) => writers.get(id).add(data, delay),
  gifDone: ({ id }) => { const b = writers.get(id).done(); writers.delete(id); return b; },
};
const buffers = (r) => { const s = new Set(); const look = (v, d) => { if (!v || typeof v !== "object" || d > 3) return; if (ArrayBuffer.isView(v)) s.add(v.buffer); else if (Array.isArray(v) ? v.length < 2000 : true) Object.values(v).forEach((x) => look(x, d + 1)); }; look(r, 0); return [...s]; };

globalThis.onmessage = ({ data: { id, img, steps, call, params } }) => {
  try {
    const out = call ? extra[call](params) : steps.reduce((r, [op, p]) => OPS[op](r, p ?? {}), img);
    globalThis.postMessage({ id, out }, buffers(out));
  } catch (e) { globalThis.postMessage({ id, error: e.message }); }
};
