// Looks into a file that was just picked, so it can be edited before the server
// has seen it: what it is, how long, how large, thumbnails and loudness.

const EXT = {
  video: ['mp4', 'm4v', 'mov', 'webm', 'mkv', 'avi', 'mpg', 'mpeg', 'ts', 'mts', '3gp', 'wmv', 'flv', 'ogv', 'gif'],
  audio: ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac', 'wma', 'aif', 'aiff'],
  image: ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'avif', 'heic', 'heif', 'tif', 'tiff', 'svg'],
};
export const ACCEPT = 'video/*,audio/*,image/*,.mkv,.mov,.mts,.flac,.opus,.heic';

function kindOf(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (file.type === 'image/gif' || ext === 'gif') return 'video';
  const type = file.type.split('/')[0];
  if (EXT[type]) return type;
  return Object.keys(EXT).find((k) => EXT[k].includes(ext)) || null;
}

const once = (el, ok, ms = 6000) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => finish(reject, new Error('timeout')), ms);
  const good = () => finish(resolve);
  const bad = () => finish(reject, new Error('unreadable'));
  function finish(fn, v) { clearTimeout(timer); el.removeEventListener(ok, good); el.removeEventListener('error', bad); fn(v); }
  el.addEventListener(ok, good);
  el.addEventListener('error', bad);
});

export function release(el) {
  el.pause?.();
  el.removeAttribute('src');
  el.load?.();
}

export async function probeFile(file) {
  const kind = kindOf(file);
  if (!kind) return { kind: null };
  const url = URL.createObjectURL(file);
  try {
    if (kind === 'image') {
      const img = new Image();
      img.src = url;
      await img.decode();
      return { kind, playable: true, width: img.naturalWidth, height: img.naturalHeight, durationSec: 0 };
    }
    const el = document.createElement(kind);
    el.preload = 'metadata';
    el.muted = true;
    const ready = once(el, 'loadedmetadata');
    el.src = url;
    await ready;
    if (!Number.isFinite(el.duration)) {      // recordings without a length in the header
      const known = once(el, 'durationchange').catch(() => {});
      el.currentTime = 1e7;
      await known;
    }
    const out = { kind, playable: true, durationSec: Number.isFinite(el.duration) ? el.duration : 0, width: el.videoWidth || 0, height: el.videoHeight || 0 };
    if (kind === 'video' && !out.width) out.playable = false;   // sound plays, picture doesn't (often HEVC)
    release(el);
    return out;
  } catch {
    return { kind, playable: false, durationSec: 0 };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * A sheet of thumbnails in the same shape as the server's, drawn from the local
 * file. Returns { cols, rows, everySec, w, h, image }.
 */
export async function localStrip(url, { durationSec, width, height }, signal) {
  const count = Math.min(60, Math.max(4, Math.ceil(durationSec)));
  const everySec = durationSec / count;
  const h = 72;
  const w = Math.max(16, Math.round((h * width) / height));
  const cols = Math.min(10, count);
  const rows = Math.ceil(count / cols);
  const canvas = document.createElement('canvas');
  canvas.width = cols * w;
  canvas.height = rows * h;
  const ctx = canvas.getContext('2d');
  const el = document.createElement('video');
  el.muted = true; el.playsInline = true; el.preload = 'auto';
  try {
    const ready = once(el, 'loadeddata', 15000);
    el.src = url;
    await ready;
    for (let i = 0; i < count; i += 1) {
      if (signal?.aborted) return null;
      const there = once(el, 'seeked', 8000);
      el.currentTime = Math.min(durationSec - 0.05, (i + 0.5) * everySec);
      await there;
      ctx.drawImage(el, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    }
    return { cols, rows, everySec, w, h, count, image: canvas };
  } catch {
    return null;
  } finally {
    release(el);
  }
}

/** Loudness of a file, 50 values a second from 0 to 1. Null when it is too large to decode here. */
export async function localPeaks(file) {
  if (!file || file.size > 80e6) return null;
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) return null;
  try {
    const audio = await new Ctx(1, 1, 22050).decodeAudioData(await file.arrayBuffer());
    const rate = 50;
    const step = audio.sampleRate / rate;
    const out = new Float32Array(Math.ceil(audio.duration * rate));
    for (let ch = 0; ch < audio.numberOfChannels; ch += 1) {
      const data = audio.getChannelData(ch);
      for (let i = 0; i < out.length; i += 1) {
        let top = out[i];
        const to = Math.min(data.length, Math.floor((i + 1) * step));
        for (let j = Math.floor(i * step); j < to; j += 1) { const v = Math.abs(data[j]); if (v > top) top = v; }
        out[i] = top;
      }
    }
    return out;
  } catch {
    return null;      // no sound in it, or a format this browser can't read
  }
}
