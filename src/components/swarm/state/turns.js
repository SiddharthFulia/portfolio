// Pure helpers that shape chats and messages for the screen.

export const toMs = (t) => (typeof t === 'number' ? t : Date.parse(t) || 0);

/**
 * Group messages into turns: what the person said and the answer to it. Two
 * messages sent in a row are answered later, so an answer is matched to its
 * question by run, not by position.
 * Turn = { key, user, reply, runId, active }
 */
export function buildTurns(messages, runs) {
  const runOfMessage = new Map(runs.map((r) => [r.userMessageId, r.runId]));
  const active = new Set(runs.map((r) => r.runId));
  const turns = [];
  const byRun = new Map();
  for (const m of messages) {
    if (m.role === 'user') {
      const runId = m.runId || runOfMessage.get(m.messageId) || null;
      const turn = { key: m.localKey || m.messageId, user: m, reply: null, runId, active: active.has(runId) };
      turns.push(turn);
      if (runId) byRun.set(runId, turn);
      continue;
    }
    const asked = m.runId && byRun.get(m.runId);
    if (asked && !asked.reply) { asked.reply = m; asked.active = false; continue; }
    const last = turns[turns.length - 1];
    if (!m.runId && last && last.user && !last.reply && !last.active) last.reply = m;
    else turns.push({ key: m.messageId, user: null, reply: m, runId: m.runId, active: false });
  }
  return turns;
}

// Keep the objects we already have when nothing in them changed, so finished
// messages don't render again after a refresh.
export function mergeMessages(current, incoming) {
  const known = new Map(current.map((m) => [m.messageId, m]));
  return incoming.map((m) => {
    const old = known.get(m.messageId);
    if (!old) return m;
    if (old.content === m.content && old.runId === m.runId && old.imageUrl === m.imageUrl) return old;
    return { ...m, localKey: old.localKey, preview: old.preview };
  });
}

const startOfDay = (ms) => new Date(ms).setHours(0, 0, 0, 0);
const DAY = 86_400_000;

export function dayLabel(ms, now = Date.now()) {
  const days = Math.round((startOfDay(now) - startOfDay(ms)) / DAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  const date = new Date(ms);
  if (days < 7) return date.toLocaleDateString(undefined, { weekday: 'long' });
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', ...(sameYear ? null : { year: 'numeric' }) });
}

// → [{ label, items }]: pinned first, then one group per day, newest first.
export function groupChats(chats, query = '', now = Date.now()) {
  const q = query.trim().toLowerCase();
  const shown = q ? chats.filter((c) => `${c.title} ${c.snippet || ''}`.toLowerCase().includes(q)) : chats;
  const sorted = [...shown].sort((a, b) => toMs(b.updatedAt) - toMs(a.updatedAt));
  const groups = [];
  const pinned = sorted.filter((c) => c.pinned);
  if (pinned.length) groups.push({ label: 'Pinned', items: pinned });
  for (const c of sorted) {
    if (c.pinned) continue;
    const label = dayLabel(toMs(c.updatedAt), now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(c);
    else groups.push({ label, items: [c] });
  }
  return groups;
}
