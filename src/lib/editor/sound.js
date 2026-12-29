// What is heard: loudness curves for the timeline, ducking, and the peaks behind them.
import { PEAK_RATE, clipGain, duckCurve } from './spec';

const known = new Map();       // media id → { peaks: list 0..255 | null } | { loading }
const listeners = new Set();
export const onPeaks = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => { for (const fn of listeners) fn(); };

/** Peaks of a file, 50 a second from 0 to 255; undefined while they load, null when there is no sound. */
export function peaksOf(media) {
  if (!media) return undefined;
  const url = media.urls?.peaks;
  const have = known.get(media.id);
  if (have?.from === 'server' || (have && !url)) return have.peaks;
  if (url && !have?.asked) {
    known.set(media.id, { ...have, asked: true });
    fetch(url).then((r) => (r.ok ? r.json() : null)).then((data) => {
      const list = Array.isArray(data) ? data : data?.peaks ?? null;
      known.set(media.id, { from: 'server', asked: true, peaks: list });
      tell();
    }).catch(() => { known.set(media.id, { ...have, asked: false }); });
  }
  return have?.peaks;
}
/** Peaks worked out in the browser, 0..1, until the server has its own. */
export function givePeaks(id, floats) {
  if (known.get(id)?.from === 'server') return;
  known.set(id, { peaks: floats && Array.from(floats, (v) => Math.round(Math.min(1, v) * 255)) });
  tell();
}

/** The gains of the ducking clips over the whole timeline, or null when nothing ducks. */
export function ducking(tl, media) {
  if (!tl.tracks.some((t) => t.clips.some((c) => c.clip.duck))) return null;
  const peaks = {};
  for (const t of tl.tracks) for (const c of t.clips) if (c.media) peaks[c.clip.mediaId] = peaksOf(media[c.clip.mediaId]);
  return duckCurve(tl, peaks);
}

export function gainAt(sound, time, duck) {
  let g = clipGain(sound.clip, time - sound.from, sound.length) * sound.trackVolume;
  if (duck && sound.clip.duck) g *= duck[Math.min(duck.length - 1, Math.floor(time * PEAK_RATE))] ?? 1;
  return g;
}
