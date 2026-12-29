// Subtitles in and out: .srt and .vtt.
const stamp = (s) => {
  const m = /(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?/.exec(s);
  return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number((m[4] || '0').padEnd(3, '0')) / 1000 : null;
};

/** Returns [{ from, to, text }], in order. */
export function parseSubtitles(raw) {
  const out = [];
  for (const block of raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    const rows = block.split('\n');
    const i = rows.findIndex((r) => r.includes('-->'));
    if (i < 0) continue;
    const [a, b] = rows[i].split('-->');
    const from = stamp(a); const to = stamp(b);
    const text = rows.slice(i + 1).join('\n').replace(/<[^>]*>|\{\\[^}]*\}/g, '').trim();
    if (from !== null && to !== null && to > from && text) out.push({ from, to, text });
  }
  return out.sort((x, y) => x.from - y.from);
}

const pad = (n, w = 2) => String(n).padStart(w, '0');
function time(t) {
  const ms = Math.round(t * 1000);
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
}
export const toSrt = (lines) => lines.map((l, i) => `${i + 1}\n${time(l.from)} --> ${time(l.to)}\n${l.text}\n`).join('\n');

/** Cuts running text into lines that can be read, spread over `sec` seconds by length. */
export function spreadText(text, from, sec) {
  const parts = [];
  for (const row of text.split(/\n+/)) {
    let line = '';
    for (const word of row.trim().split(/\s+/).filter(Boolean)) {
      if (line && (line.length + word.length > 42 || /[.!?]$/.test(line))) { parts.push(line); line = word; } else line = line ? `${line} ${word}` : word;
    }
    if (line) parts.push(line);
  }
  const all = parts.reduce((n, p) => n + p.length + 6, 0) || 1;
  let t = from;
  return parts.map((p) => { const d = Math.max(0.7, (sec * (p.length + 6)) / all); const l = { from: t, to: t + d, text: p }; t += d; return l; });
}
