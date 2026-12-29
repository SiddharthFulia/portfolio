// Saves by itself. Every change goes to the browser's storage at once and to
// the server a moment later, so a reload, a dead battery or a lost connection
// costs nothing. Two tabs on one project notice each other.
import { EditorError, getProject, saveProject } from '../../api/editor';

const WAIT = 700;
const LONGEST = 4000;
const draftKey = (id) => `sid-edit-draft:${id}`;

export function readDraft(id) {
  try { return JSON.parse(localStorage.getItem(draftKey(id))); } catch { return null; }
}
export function dropDraft(id) { try { localStorage.removeItem(draftKey(id)); } catch { /* storage blocked */ } }

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 *   onNewer(project)     another tab saved and nothing here is unsaved: take it over
 *   onConflict(project)  both changed
 */
export function createSaver({ store, id, onNewer, onConflict }) {
  let timer = null;
  let draftTimer = null;
  let first = 0;             // when the oldest unsaved change was made
  let running = null;
  let sent = null;           // what the last request carried
  let retry = 1500;
  let stopped = false;
  let blocked = false;       // a conflict waits for an answer
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sid-edit') : null;
  const me = Math.random().toString(36).slice(2);

  const say = (state, message) => { const old = store.get().save; if (old.state !== state || old.message !== message) store.set({ save: { state, message } }); };
  const now = () => { const { doc, title } = store.get(); return { doc, title }; };
  let saved = now();
  const dirty = () => { const n = now(); return n.doc !== saved.doc || n.title !== saved.title; };

  function draft() {
    clearTimeout(draftTimer);
    draftTimer = null;
    if (!dirty()) return;
    const { rev, doc, title } = store.get();
    try { localStorage.setItem(draftKey(id), JSON.stringify({ rev, title, doc, at: Date.now() })); } catch { /* full or blocked: the server copy has to do */ }
  }

  /** Undone back to what the server has: nothing to send, and no draft may bring the undone change back. */
  function unchanged() {
    clearTimeout(timer); clearTimeout(draftTimer);
    timer = null; draftTimer = null; first = 0;
    dropDraft(id);
    say('saved');
  }

  function touch() {
    if (stopped) return;
    if (!dirty()) { if (!running && !blocked) unchanged(); return; }
    draftTimer ||= setTimeout(draft, 120);
    if (blocked) return;
    first ||= Date.now();
    if (store.get().save.state !== 'offline') say('dirty');
    clearTimeout(timer);
    timer = setTimeout(save, Math.max(0, Math.min(WAIT, first + LONGEST - Date.now())));
  }

  async function save() {
    clearTimeout(timer);
    timer = null;
    if (running) { await running; return dirty() ? save() : undefined; }
    if (stopped || blocked) return undefined;
    if (!dirty()) { unchanged(); return undefined; }
    first = 0;
    const body = now();
    sent = body;
    say('saving');
    running = (async () => {
      try {
        const { rev } = await saveProject(id, { rev: store.get().rev, ...body }, { timeout: 30_000 });
        accept(rev, body);
        retry = 1500;
      } catch (err) {
        if (err.status === 409) { await stale(err, body); return; }
        if (err.code === 'NETWORK' || err.status >= 500 || err.status === 429) {
          say('offline', err.code === 'NETWORK' ? null : err.message);
          clearTimeout(timer);
          timer = setTimeout(save, err.retryAfterMs || retry);
          retry = Math.min(20_000, retry * 1.7);
          return;
        }
        say('error', err instanceof EditorError ? err.message : 'Saving failed.');
      }
    })();
    await running;
    running = null;
    return undefined;
  }

  function accept(rev, body) {
    store.set({ rev });
    saved = body;
    channel?.postMessage({ id, rev, from: me });
    if (dirty()) { say('dirty'); touch(); } else { dropDraft(id); clearTimeout(draftTimer); draftTimer = null; say('saved'); }
  }

  async function stale(err, body) {
    let theirs = err.data?.doc ? err.data : null;
    try { theirs = await getProject(id); } catch { /* use what came with the refusal */ }
    // Our own save arrived, only its answer got lost.
    if (theirs && same(theirs.doc, body.doc)) { accept(theirs.rev, body); return; }
    blocked = true;
    say('conflict');
    onConflict(theirs);
  }

  const online = () => { retry = 1500; if (dirty() && !blocked) save(); };
  const leaving = () => {
    draft();
    const { save: s, rev } = store.get();
    if (!dirty() || blocked || s.state === 'saving') return;
    const body = { rev, ...now() };
    // A request may only outlive the page when it is small. Larger projects are in the draft.
    if (JSON.stringify(body).length < 60_000) saveProject(id, body, { keepalive: true }).then(({ rev: r }) => accept(r, { doc: body.doc, title: body.title })).catch(() => {});
  };
  const hidden = () => { if (document.visibilityState === 'hidden') leaving(); };
  const heard = async (e) => {
    if (e.data?.id !== id || e.data.from === me || e.data.rev <= store.get().rev || blocked) return;
    if (dirty() || store.dragging()) return;      // the next save finds out
    try { const p = await getProject(id); if (!dirty() && p.rev > store.get().rev) { onNewer(p); saved = now(); } } catch { /* later */ }
  };
  const off = store.onChange(touch);
  window.addEventListener('online', online);
  window.addEventListener('pagehide', leaving);
  document.addEventListener('visibilitychange', hidden);
  channel?.addEventListener('message', heard);

  return {
    touch,
    dirty,
    /** Saves now. Throws when that isn't possible. */
    async flush() {
      if (dirty()) await save();
      if (running) await running;
      if (dirty()) await save();
      if (dirty()) throw new Error(blocked ? 'This project was changed in another tab. Choose a version first.' : "Your changes couldn't be saved yet. Check your connection.");
    },
    /** What is in the store now is what the server has. */
    settled() { saved = now(); say('saved'); dropDraft(id); },
    /** Answers a conflict: keep what is here and write it over the other version. */
    async overwrite(rev) { blocked = false; store.set({ rev }); saved = { doc: null, title: null }; await save(); },
    resolved() { blocked = false; saved = now(); dropDraft(id); say('saved'); },
    stop() {
      if (dirty() && !blocked) leaving();
      stopped = true;
      clearTimeout(timer); clearTimeout(draftTimer);
      off();
      window.removeEventListener('online', online);
      window.removeEventListener('pagehide', leaving);
      document.removeEventListener('visibilitychange', hidden);
      channel?.close();
    },
    sent: () => sent,
  };
}
