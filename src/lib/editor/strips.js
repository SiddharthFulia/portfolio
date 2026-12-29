// Thumbnail sheets for the timeline: the server's once there is one, before
// that a sheet drawn from the local file.
const sheets = new Map();      // media id → { from, sheet | null }
const listeners = new Set();
export const onStrips = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => { for (const fn of listeners) fn(); };

export function giveStrip(id, sheet) {
  if (!sheet || sheets.get(id)?.from === 'server') return;
  sheets.set(id, { from: 'local', sheet });
  tell();
}

/** { image, cols, rows, everySec, w, h } or null. */
export function stripOf(media) {
  if (!media) return null;
  const have = sheets.get(media.id);
  const url = media.kind === 'image' ? media.urls?.poster || media.urls?.proxy || media.local : media.urls?.strip;
  if (url && have?.from !== 'server' && have?.asked !== url) {
    sheets.set(media.id, { ...have, asked: url });
    const img = new Image();
    if (!url.startsWith('blob:')) img.crossOrigin = 'anonymous';
    img.src = url;
    img.decode().then(() => {
      const s = media.kind === 'image'
        ? { cols: 1, rows: 1, everySec: Infinity, w: img.naturalWidth, h: img.naturalHeight, image: img }
        : { ...media.strip, image: img };
      sheets.set(media.id, { from: 'server', asked: url, sheet: s });
      tell();
    }).catch(() => {});
  }
  return have?.sheet || null;
}

/** The part of the sheet that shows second `t`: [x, y, w, h]. */
export function cellAt(s, t) {
  const last = (s.count || s.cols * s.rows) - 1;
  const i = Math.max(0, Math.min(last, Math.floor(t / s.everySec) || 0));
  return [(i % s.cols) * s.w, Math.floor(i / s.cols) * s.h, s.w, s.h];
}
