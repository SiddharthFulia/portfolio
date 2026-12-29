// "14s", "1m 04s"
export function duration(ms) {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

// Time left: "0:32", "12:05", "5 h 12 min"
export function countdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const min = Math.ceil(s / 60);
  return min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`;
}

export function ago(ms, now = Date.now()) {
  const min = Math.floor((now - ms) / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h ago`;
  const date = new Date(ms);
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(date.getFullYear() === new Date(now).getFullYear() ? null : { year: 'numeric' }) });
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Answers can quote web pages, so every address is checked before it is used.
export function safeLink(url) {
  try {
    const { protocol, href } = new URL(url);
    return protocol === 'https:' || protocol === 'http:' || protocol === 'mailto:' ? href : null;
  } catch { return null; }
}

// Only for the picture attached to a message or made by the artist. Loading a
// picture sends its address to the host, and Cloudinary can fetch other sites
// for anyone, so nothing passes but a plain upload named by our backend
// (uploadChatAttachment in sid-be): no transformation, no query.
const OUR_UPLOAD = /^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/v\d+\/[\w-]+\/chat\/images\/chat_\w{1,40}\.(?:png|jpe?g|webp|gif|avif|heic|bmp)$/;
export const safeImage = (url) => (typeof url === 'string' && OUR_UPLOAD.test(url) ? url : null);

export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

/** The first thing a specialist's report says, as plain words for one line. */
export function gist(text) {
  const line = (text || '').replace(/```[\s\S]*?(?:```|$)/g, '').split('\n').find((l) => /[a-z\d]/i.test(l) && !/^\s*[|#]/.test(l)) || '';
  return line.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^\s*(?:[-*+>]|\d+[.)])\s+/, '').replace(/[*_`~]+/g, '').replace(/\s+/g, ' ').replace(/:$/, '').trim().slice(0, 220);
}

export const fileName = (title) => `${(title || 'document').replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'document'}.md`;
