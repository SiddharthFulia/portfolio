// The chat itself: workspace, chat list, the open thread, and sending. Lives
// outside React so a run survives route changes and remounts.

import * as api from '../../../api/swarm';
import { notice } from '../../../lib/notice';
import { noteServerTime } from '../lib/clock';
import { safeImage } from '../lib/format';
import { library, documentSaved, memorySaved, refreshLibrary, resetLibrary } from './library';
import { isFinished } from './foldRun';
import { forgetRuns, runStore, seedTeam, setRunListener, unwatchAll, unwatchRun, watchRun } from './runs';
import { createStore } from './tinyStore';
import { mergeMessages, toMs } from './turns';

let threads = 0;
const newThread = (chatId = null) => ({
  id: ++threads, chatId, created: false, status: chatId ? 'loading' : 'ready', title: null, messages: [], runs: [], error: null, syncedAt: 0,
});

const initial = () => ({
  chats: { status: 'loading', items: [], error: null },
  service: null,      // GET /status: limits, queue, capacity
  thread: newThread(),
  hold: null,         // why the last message was not accepted: { code, message, until, attached }
  restore: null,      // a message to put back in the box: { draft, id }
});

export const session = createStore(initial());

const setThread = (patch) => session.set((s) => ({ ...s, thread: { ...s.thread, ...(typeof patch === 'function' ? patch(s.thread) : patch) } }));
const setChats = (fn) => session.set((s) => ({ ...s, chats: { ...s.chats, items: fn(s.chats.items) } }));
const patchChatRow = (chatId, patch) => setChats((items) => items.map((c) => (c.chatId === chatId ? { ...c, ...patch } : c)));
const isOpen = (threadId) => session.get().thread.id === threadId;

// ── Drafts ─────────────────────────────────────────────────────
// What was typed but not sent, per chat. Kept while the tab is open.

const NEW = 'new';
const drafts = new Map();
export const draftKey = (chatId) => chatId || NEW;
export const getDraft = (key) => drafts.get(key) || null;
export const setDraft = (key, draft) => {
  if (draft && (draft.text || draft.image || draft.docs.length)) drafts.set(key, draft);
  else drafts.delete(key);
};

// ── Loading ────────────────────────────────────────────────────

export async function refreshStatus() {
  try { session.set({ service: await api.getStatus() }); } catch { /* the page works without it */ }
}

export async function refreshChats() {
  try {
    const { items } = await api.listChats();
    session.set({ chats: { status: 'ready', items, error: null } });
    syncOpenChat(items);
  } catch (err) {
    session.set((s) => ({ ...s, chats: { ...s.chats, status: s.chats.items.length ? 'ready' : 'error', error: err.message } }));
  }
}

// Someone else in the workspace, or another tab, may have used this chat.
function syncOpenChat(items) {
  const { thread } = session.get();
  const row = thread.chatId && thread.status === 'ready' && items.find((c) => c.chatId === thread.chatId);
  if (!row) return;
  if (row.title !== thread.title) setThread({ title: row.title });
  const unknownRun = row.activeRunId && !thread.runs.some((r) => r.runId === row.activeRunId) && !isFinished(runStore(row.activeRunId).get());
  if (unknownRun || toMs(row.updatedAt) > thread.syncedAt) loadChat(thread.id, thread.chatId);
}

async function loadChat(threadId, chatId) {
  let data;
  try { data = await api.getChat(chatId); } catch (err) {
    if (isOpen(threadId) && session.get().thread.status !== 'ready') setThread({ status: 'error', error: err });
    return;
  }
  if (!isOpen(threadId)) return;
  // The reply may be older than what the stream has already told us.
  const running = data.runs.filter((r) => !isFinished(runStore(r.runId).get()));
  const messages = [...data.messages];
  for (const r of data.runs) {
    const { message } = runStore(r.runId).get();
    if (message && !messages.some((m) => m.messageId === message.messageId)) messages.push(message);
  }
  for (const m of data.messages) if (m.team) seedTeam(m.runId, m.team);
  setThread((t) => ({
    status: 'ready', error: null, title: data.chat.title, syncedAt: toMs(data.chat.updatedAt),
    messages: [...mergeMessages(t.messages, messages), ...t.messages.filter((m) => m.state && !messages.some((x) => x.localKey && x.localKey === m.localKey))],
    runs: running,
  }));
  running.forEach(watchRun);
}

export function openChat(chatId) {
  const { thread } = session.get();
  if (thread.chatId === chatId && thread.status !== 'error') return;
  leaveThread();
  session.set({ thread: newThread(chatId), hold: null });
  if (chatId) loadChat(session.get().thread.id, chatId);
}

export function startNewChat() {
  const { thread } = session.get();
  if (!thread.chatId && !thread.messages.length) return;
  leaveThread();
  session.set({ thread: newThread(), hold: null });
}

const leaveThread = () => session.get().thread.runs.forEach((r) => unwatchRun(r.runId));

// The page has put the new chat's address in the URL.
export const chatAddressSet = () => setThread({ created: false });

// ── Run events that change more than the answer ────────────────

setRunListener((runId, event) => {
  if (event.type === 'memory.saved') memorySaved(event.memory);
  else if (event.type === 'document.saved') documentSaved(event);
  else if (event.type === 'run.done' || event.type === 'run.failed' || event.type === 'run.stopped') runEnded(runId, event);
});

function runEnded(runId, event) {
  const message = event.message && typeof event.message === 'object' ? event.message : null;
  const { thread } = session.get();
  if (thread.runs.some((r) => r.runId === runId)) {
    setThread((t) => ({
      runs: t.runs.filter((r) => r.runId !== runId),
      messages: message && !t.messages.some((m) => m.messageId === message.messageId) ? [...t.messages, message] : t.messages,
      syncedAt: Math.max(t.syncedAt, toMs(message?.createdAt)),
    }));
  }
  // A place in line just opened up.
  session.set((s) => (s.hold?.code === 'QUEUE_LIMIT' ? { ...s, hold: null } : s));
  refreshChats();
  refreshStatus();
}

// ── Sending ────────────────────────────────────────────────────

const sent = new Map();       // messageId → draft, so "Try again" keeps attachments
const chatOfThread = new Map();
let localIds = 0;
let line = Promise.resolve();  // one at a time: the first message creates the chat

export function send(draft) {
  const localKey = `local_${++localIds}`;
  const message = {
    messageId: localKey, localKey, role: 'user', state: 'sending', draft,
    content: draft.text, imageUrl: null, preview: draft.image?.dataUrl || null,
    docName: draft.docs.map((d) => d.name).join(', ') || null, createdAt: Date.now(),
  };
  session.set({ hold: null });
  setThread((t) => ({ messages: [...t.messages, message] }));
  queueDelivery(message);
}

function queueDelivery(message) {
  const threadId = session.get().thread.id;
  line = line.then(() => deliver(threadId, message));
}

const setRemaining = (fn) => session.set((s) => (s.service?.limits ? {
  ...s, service: { ...s.service, limits: { ...s.service.limits, remainingToday: fn(s.service.limits.remainingToday) } },
} : s));
const patchMessage = (localKey, patch) => setThread((t) => ({ messages: t.messages.map((m) => (m.localKey === localKey ? { ...m, ...patch } : m)) }));
const dropMessage = (localKey) => setThread((t) => ({ messages: t.messages.filter((m) => m.localKey !== localKey) }));

// These mean "not now" or "not like this": the text goes back in the box.
const REFUSED = new Set(['RATE_MINUTE', 'RATE_DAY', 'QUEUE_LIMIT', 'QUEUE_FULL', 'CAPACITY', 'VALIDATION', 'TOO_LARGE']);

async function deliver(threadId, message) {
  const { draft, localKey } = message;
  const chatId = isOpen(threadId) ? session.get().thread.chatId : chatOfThread.get(threadId);
  try {
    const { chat, message: saved, run } = await api.sendMessage({
      ...(chatId && { chatId }),
      text: draft.text,
      ...(draft.image && { imageDataUrl: draft.image.dataUrl }),
      ...(draft.docs.length && { docs: draft.docs.map(({ name, text }) => ({ name, text })) }),
    }, `${localKey} ${message.createdAt}`);
    noteServerTime(toMs(run.createdAt));
    sent.set(saved.messageId, draft);
    chatOfThread.set(threadId, chat.chatId);
    setChats((items) => [{ ...chat, snippet: saved.content, activeRunId: run.runId }, ...items.filter((c) => c.chatId !== chat.chatId)]);
    setRemaining((n) => (n == null ? n : Math.max(0, n - 1)));
    if (!isOpen(threadId)) return;
    setThread((t) => ({
      chatId: chat.chatId, created: t.created || !t.chatId, title: chat.title, status: 'ready', syncedAt: toMs(chat.updatedAt),
      messages: t.messages.map((m) => (m.localKey === localKey ? { ...saved, localKey, preview: m.preview } : m)),
      runs: [...t.runs.filter((r) => r.runId !== run.runId), run],
    }));
    watchRun(run);
  } catch (err) {
    const refused = REFUSED.has(err.code);
    if (!isOpen(threadId)) {
      setDraft(draftKey(chatId), draft);
      notice.warning(`A message was not sent. ${err.message}`);
      return;
    }
    if (!refused) { patchMessage(localKey, { state: 'failed', error: err.message }); return; }
    dropMessage(localKey);
    session.set({
      restore: { draft, id: localKey },
      hold: { code: err.code, message: err.message, until: err.retryAfterMs ? Date.now() + err.retryAfterMs : null, attached: draft.docs.length > 0 },
    });
    if (err.code === 'RATE_DAY') setRemaining(() => null);   // ours was wrong; ask again
    if (err.code === 'RATE_DAY' || err.code === 'CAPACITY') refreshStatus();
  }
}

// When sending works again, or null if nothing stops it now. RATE_DAY also comes
// from attaching too much text, and then a message without it still goes through.
export function heldUntil({ hold, service }) {
  const aboutText = hold?.code === 'RATE_DAY' && hold.attached && service?.limits?.remainingToday !== 0;
  return aboutText ? null : hold?.until ?? null;
}

export const clearHold = () => session.set((s) => (s.hold ? { ...s, hold: null } : s));
export const restored = (id) => session.set((s) => (s.restore?.id === id ? { ...s, restore: null } : s));

// A message that never left this device.
export function resend(message) {
  patchMessage(message.localKey, { state: 'sending', error: null });
  queueDelivery(message);
}
export function takeBack(message) {
  dropMessage(message.localKey);
  session.set({ restore: { draft: message.draft, id: message.localKey } });
}

// Ask the same thing again after a run failed or was stopped.
export async function askAgain(message) {
  const kept = sent.get(message.messageId);
  if (kept) { send(kept); return; }
  send({ text: message.content, image: await imageFromUrl(message.imageUrl), docs: [] });
}

async function imageFromUrl(url) {
  if (!safeImage(url)) return null;
  try {
    const blob = await (await fetch(url)).blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return { name: 'image', dataUrl };
  } catch { return null; }
}

export async function stopRun(runId) {
  const store = runStore(runId);
  store.set({ stopping: true });
  try { await api.stopRun(runId); } catch (err) {
    store.set({ stopping: false });
    notice.warning(`Couldn't stop it. ${err.message}`);
  }
}

// ── Chat list ──────────────────────────────────────────────────

async function editChat(chatId, patch) {
  const before = session.get().chats.items.find((c) => c.chatId === chatId);
  patchChatRow(chatId, patch);
  if (patch.title && session.get().thread.chatId === chatId) setThread({ title: patch.title });
  try { patchChatRow(chatId, await api.updateChat(chatId, patch)); } catch (err) {
    if (before) patchChatRow(chatId, before);
    if (patch.title && session.get().thread.chatId === chatId) setThread({ title: before?.title });
    notice.warning(`That change wasn't saved. ${err.message}`);
  }
}
export const renameChat = (chatId, title) => editChat(chatId, { title });
export const pinChat = (chatId, pinned) => editChat(chatId, { pinned });

export async function removeChat(chatId) {
  await api.deleteChat(chatId);
  setChats((items) => items.filter((c) => c.chatId !== chatId));
  setDraft(chatId, null);
  if (session.get().thread.chatId === chatId) startNewChat();
}

// ── Coming and going ───────────────────────────────────────────

let users = 0;
let leaving = 0;
let poll = 0;

function schedulePoll() {
  clearTimeout(poll);
  const { chats, thread } = session.get();
  const elsewhere = chats.items.some((c) => c.activeRunId && c.chatId !== thread.chatId);
  poll = setTimeout(async () => {
    if (!document.hidden) { refreshLibrary(); await refreshChats(); }
    schedulePoll();
  }, elsewhere ? 6_000 : 30_000);
}

const onVisible = () => { if (!document.hidden) { refreshChats(); refreshStatus(); refreshLibrary(); } };

export function enter() {
  users += 1;
  clearTimeout(leaving);
  if (users === 1) {
    refreshChats();
    refreshStatus();
    session.get().thread.runs.forEach(watchRun);
    document.addEventListener('visibilitychange', onVisible);
    schedulePoll();
  }
  return () => {
    users -= 1;
    if (users) return;
    clearTimeout(poll);
    document.removeEventListener('visibilitychange', onVisible);
    leaving = setTimeout(unwatchAll, 400);   // a remount right away keeps its streams
  };
}

export function switchWorkspace(key) {
  forgetRuns();
  drafts.clear();
  sent.clear();
  api.setWorkspaceKey(key);
  session.set(initial());
  resetLibrary();
  refreshChats();
  refreshStatus();
}

export const unsavedDocuments = () => Object.keys(library.get().drafts).length;
