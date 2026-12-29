// Every run this tab knows about, live or finished. Each has its own store, so
// a word arriving in one answer renders that answer and nothing else.

import { followRun, getChat, getTrace } from '../../../api/swarm';
import { emptyRun, foldEvents, foldRun, isFinished } from './foldRun';
import { createStore } from './tinyStore';

const entries = new Map();   // runId → { store, follower, queue, frame, timer, resyncedAt }
let onEvent = () => {};
export const setRunListener = (fn) => { onEvent = fn; };

function entryFor(runId) {
  let entry = entries.get(runId);
  if (!entry) {
    entry = {
      store: createStore({ ...emptyRun(runId), connection: 'open', stopping: false, trace: 'none' }),
      follower: null, queue: [], frame: 0, timer: 0, resyncedAt: 0,
    };
    entries.set(runId, entry);
  }
  return entry;
}

export const runStore = (runId) => entryFor(runId).store;

// All events that arrived since the last frame become one state change.
function flush(entry) {
  cancelAnimationFrame(entry.frame);
  clearTimeout(entry.timer);
  entry.frame = 0;
  entry.timer = 0;
  const events = entry.queue;
  entry.queue = [];
  if (!events.length) return;
  const { store } = entry;
  store.set((view) => foldEvents(events, view));

  const view = store.get();
  for (const event of events) if (event.seq) onEvent(view.runId, event);

  if (isFinished(view)) { entry.follower?.stop(); entry.follower = null; }
  else if (view.outOfStep && Date.now() - entry.resyncedAt > 4000) {
    entry.resyncedAt = Date.now();
    entry.follower?.reconnect();   // a new connection opens with a full snapshot
  }
}

function schedule(entry) {
  if (entry.frame) return;
  entry.frame = requestAnimationFrame(() => flush(entry));
  entry.timer = setTimeout(() => flush(entry), 300);   // background tabs get no frames
}

// An ending the event stream didn't tell us about.
function end(entry, event) {
  entry.queue.push(event);
  flush(entry);
  onEvent(entry.store.get().runId, event);
}

// The stream closed without an ending: the run was over already, or its steps
// have expired. The chat has the answer. True if the run is over.
async function settle(entry, { runId, chatId }) {
  const { messages, runs } = await getChat(chatId);
  if (runs.some((r) => r.runId === runId)) return false;
  if (isFinished(entry.store.get())) return true;
  const message = messages.find((m) => m.role === 'assistant' && m.runId === runId);
  end(entry, message
    ? { type: 'run.done', message, at: Date.now() }
    : { type: 'run.failed', message: "This message didn't get an answer.", at: Date.now() });
  return true;
}

export function watchRun(run) {
  const entry = entryFor(run.runId);
  const view = entry.store.get();
  if (entry.follower || isFinished(view)) return;
  if (!view.seq) entry.store.set({ status: run.status, position: run.position, answer: run.partial || '', startedAt: run.startedAt });
  entry.follower = followRun(run.runId, {
    after: view.seq,
    onEvent(event) { entry.queue.push(event); schedule(entry); },
    onConnection(connection) { entry.store.set((v) => (v.connection === connection ? v : { ...v, connection })); },
    onClosed: () => settle(entry, run),
    onGone(err) { end(entry, { type: 'run.failed', message: err.message, code: err.code, at: Date.now() }); },
  });
}

export function unwatchRun(runId) {
  const entry = entries.get(runId);
  if (!entry) return;
  flush(entry);
  entry.follower?.stop();
  entry.follower = null;
}

export const unwatchAll = () => { for (const runId of entries.keys()) unwatchRun(runId); };

export function forgetRuns() {
  unwatchAll();
  entries.clear();
}

export const reconnectRun = (runId) => entries.get(runId)?.follower?.reconnect();

// A saved answer comes with who worked on it, so its drawing is there from the
// start. What they did is loaded when the drawing is opened.
export function seedTeam(runId, team) {
  const { store } = entryFor(runId);
  const view = store.get();
  if (view.seq || view.waves.length || view.trace !== 'none') return;
  store.set({ ...foldEvents(team, emptyRun(runId)), trace: 'summary' });
}

// Load how a finished answer was made, once, when someone asks for it.
export async function loadTrace(runId) {
  const { store } = entryFor(runId);
  const { trace } = store.get();
  if (trace === 'loading' || trace === 'ready') return;
  store.set({ trace: 'loading' });
  try {
    const { events } = await getTrace(runId);
    if (!events.length) throw new Error('expired');
    store.set((view) => ({ ...view, ...events.reduce(foldRun, emptyRun(runId)), trace: 'ready' }));
  } catch {
    store.set({ trace: 'error' });
  }
}
