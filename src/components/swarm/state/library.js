// Memory and documents: the part of a workspace that agents and people both edit.

import * as api from '../../../api/swarm';
import { createStore } from './tinyStore';
import { toMs } from './turns';

export const NEW_DOC = 'new';

const initial = () => ({
  memory: { status: 'idle', items: [], error: null },
  documents: { status: 'idle', items: [], error: null },
  open: null,        // docId on screen, NEW_DOC, or null for the list
  opened: 0,         // counts openings; saving a new document is not one
  docs: {},          // docId → full document as the server last sent it
  problems: {},      // docId → why it couldn't be opened
  drafts: {},        // docId → { title, content, baseVersion } while there are unsaved edits
  conflicts: {},     // docId → the newer document that a save ran into
  saving: {},        // docId → true
  fresh: {},         // ids an agent made or changed in this session
  unseen: 0,         // how many of those since the panel was last looked at
});

export const library = createStore(initial());
export const resetLibrary = () => library.set(initial());

const part = (name) => (patch) => library.set((s) => ({ ...s, [name]: { ...s[name], ...patch } }));
const setMemory = part('memory');
const setDocuments = part('documents');
const setKey = (name, id, value) => library.set((s) => {
  const next = { ...s[name] };
  if (value === undefined) delete next[id]; else next[id] = value;
  return { ...s, [name]: next };
});

const loadInto = (get, set, fetchItems) => async () => {
  if (get().status === 'idle' || get().status === 'error') set({ status: 'loading', error: null });
  try { set({ status: 'ready', items: (await fetchItems()).items, error: null }); } catch (err) {
    set({ status: get().status === 'ready' ? 'ready' : 'error', error: err.message });
  }
};

export const markSeen = () => library.set((s) => (s.unseen ? { ...s, unseen: 0 } : s));
const markFresh = (id) => library.set((s) => (s.fresh[id] ? s : { ...s, fresh: { ...s.fresh, [id]: true }, unseen: s.unseen + 1 }));

// ── Memory ─────────────────────────────────────────────────────

export const loadMemory = loadInto(() => library.get().memory, setMemory, () => api.listMemory());

const byImportance = (a, b) => Number(b.pinned) - Number(a.pinned) || toMs(b.updatedAt) - toMs(a.updatedAt);
const putMemory = (memory) => library.set((s) => ({
  ...s, memory: { ...s.memory, items: [memory, ...s.memory.items.filter((m) => m.memoryId !== memory.memoryId)].sort(byImportance) },
}));

export function memorySaved(memory) {
  if (!memory) return;
  if (library.get().memory.items.some((m) => m.memoryId === memory.memoryId && m.updatedAt === memory.updatedAt)) return;
  putMemory(memory);
  markFresh(memory.memoryId);
}

export const addMemory = async (text) => putMemory(await api.addMemory({ text }));

export async function changeMemory(memory, patch) {
  putMemory({ ...memory, ...patch });
  try { putMemory(await api.updateMemory(memory.memoryId, patch)); } catch (err) { putMemory(memory); throw err; }
}

export async function removeMemory(memoryId) {
  await api.deleteMemory(memoryId);
  setMemory({ items: library.get().memory.items.filter((m) => m.memoryId !== memoryId) });
}

// ── Documents ──────────────────────────────────────────────────

export const loadDocuments = loadInto(() => library.get().documents, setDocuments, () => api.listDocuments());
export const searchDocuments = async (query, signal) => (await api.listDocuments(query, signal)).items;

const putDocument = (doc) => {
  const { content, ...row } = doc;
  library.set((s) => ({
    ...s,
    docs: content === undefined ? s.docs : { ...s.docs, [doc.docId]: doc },
    documents: { ...s.documents, items: [row, ...s.documents.items.filter((d) => d.docId !== doc.docId)] },
  }));
};

let reload = 0;
export function documentSaved({ docId, title, version, at }) {
  const s = library.get();
  const row = s.documents.items.find((d) => d.docId === docId);
  if (row && row.version >= version) return;
  putDocument({ createdBy: 'agent', chars: 0, snippet: '', ...row, docId, title, version, updatedBy: 'agent', updatedAt: at });
  markFresh(docId);
  clearTimeout(reload);
  reload = setTimeout(loadDocuments, 250);          // for the snippet and length
  if (s.docs[docId]) fetchDocument(docId).catch(() => {});
}

const fetchDocument = async (docId) => {
  const doc = await api.getDocument(docId);
  putDocumentInPlace(doc);
  return doc;
};
// Opening a document must not move it to the top of the list.
const putDocumentInPlace = (doc) => library.set((s) => ({ ...s, docs: { ...s.docs, [doc.docId]: doc } }));

export async function openDocument(docId) {
  library.set((s) => ({ ...s, open: docId, opened: s.opened + 1 }));
  setKey('problems', docId, undefined);
  try { await fetchDocument(docId); } catch (err) { setKey('problems', docId, err.message); }
}
// What other people changed. Does nothing until someone has looked at the panel.
export async function refreshLibrary() {
  const { memory, documents } = library.get();
  if (memory.status === 'ready') loadMemory();
  if (documents.status !== 'ready') return;
  await loadDocuments();
  const s = library.get();
  const row = s.documents.items.find((d) => d.docId === s.open);
  if (row && row.version > (s.docs[s.open]?.version ?? 0)) fetchDocument(s.open).catch(() => {});
}
export const closeDocument = () => library.set({ open: null });

export function startDocument() {
  if (!library.get().drafts[NEW_DOC]) setKey('drafts', NEW_DOC, { title: '', content: '', baseVersion: 0 });
  library.set((s) => ({ ...s, open: NEW_DOC, opened: s.opened + 1 }));
}

export function editDocument(docId, patch) {
  const { docs, drafts } = library.get();
  const doc = docs[docId];
  const current = drafts[docId] || { title: doc.title, content: doc.content, baseVersion: doc.version };
  const next = { ...current, ...patch };
  // Typing something and undoing it leaves nothing to save.
  const same = doc && next.baseVersion === doc.version && next.title === doc.title && next.content === doc.content;
  setKey('drafts', docId, same ? undefined : next);
}

export function discardDraft(docId) {
  setKey('drafts', docId, undefined);
  setKey('conflicts', docId, undefined);
  if (docId === NEW_DOC) closeDocument();
}

const titleOr = (title, content) => title.trim()
  || content.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).find(Boolean)?.slice(0, 80) || 'Untitled';

/** Returns 'saved' or 'conflict'. Other problems are thrown. */
export async function saveDocument(docId, baseVersion) {
  const draft = library.get().drafts[docId];
  if (!draft || library.get().saving[docId]) return 'saved';
  const body = { title: titleOr(draft.title, draft.content), content: draft.content };
  setKey('saving', docId, true);
  try {
    const isNew = docId === NEW_DOC;
    const saved = isNew ? await api.createDocument(body)
      : await api.saveDocument(docId, { ...body, baseVersion: baseVersion ?? draft.baseVersion });
    putDocument(saved);
    setKey('conflicts', docId, undefined);
    // Anything typed while the save was on its way stays, on top of the new version.
    const later = library.get().drafts[docId];
    setKey('drafts', docId, undefined);
    if (later && later !== draft) setKey('drafts', saved.docId, { ...later, title: later.title === draft.title ? saved.title : later.title, baseVersion: saved.version });
    if (isNew && library.get().open === NEW_DOC) library.set({ open: saved.docId });
    return 'saved';
  } catch (err) {
    if (err.code !== 'STALE_VERSION' || !err.data) throw err;
    setKey('conflicts', docId, err.data);
    return 'conflict';
  } finally {
    setKey('saving', docId, undefined);
  }
}

/** choice: 'mine' | 'latest' | 'both' */
export async function settleConflict(docId, choice) {
  const { conflicts, drafts } = library.get();
  const latest = conflicts[docId];
  if (choice === 'mine') return saveDocument(docId, latest.version);
  if (choice === 'both') {
    const mine = drafts[docId];
    putDocument(await api.createDocument({ title: `${titleOr(mine.title, mine.content).slice(0, 120)} (my version)`, content: mine.content }));
  }
  putDocument(latest);
  discardDraft(docId);
  return 'saved';
}

export async function removeDocument(docId) {
  await api.deleteDocument(docId);
  library.set((s) => ({
    ...s, open: s.open === docId ? null : s.open,
    documents: { ...s.documents, items: s.documents.items.filter((d) => d.docId !== docId) },
  }));
  discardDraft(docId);
}

export const listVersions = async (docId) => (await api.listVersions(docId)).items;

export async function restoreVersion(docId, version) {
  putDocument(await api.restoreVersion(docId, version));
  discardDraft(docId);
}
