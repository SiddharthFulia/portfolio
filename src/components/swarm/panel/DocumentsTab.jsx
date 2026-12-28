import { useEffect, useState } from 'react';
import { Bot, FilePlus, Search, X } from 'lucide-react';
import { Button } from '../../ui';
import IconBtn from '../IconBtn';
import { useNow } from '../lib/clock';
import { ago } from '../lib/format';
import { NEW_DOC, library, loadDocuments, openDocument, searchDocuments, startDocument } from '../state/library';
import { useStore } from '../state/tinyStore';
import { toMs } from '../state/turns';

export default function DocumentsTab() {
  const { status, items, error } = useStore(library, (s) => s.documents);
  const drafts = useStore(library, (s) => s.drafts);
  const fresh = useStore(library, (s) => s.fresh);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState(null);      // { items } | { error }, for the current query
  const now = useNow();
  useEffect(() => { loadDocuments(); }, []);

  useEffect(() => {
    const q = query.trim();
    if (!q) { setFound(null); return undefined; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try { setFound({ items: await searchDocuments(q, ctrl.signal) }); } catch (err) {
        if (!ctrl.signal.aborted) setFound({ error: err.message });
      }
    }, 220);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query, items]);

  const shown = found?.items || items;

  return (
    <div className="sw-pad sw-scroll show-scrollbar" data-lenis-prevent>
      <div className="sw-doc-tools">
        <div className="sw-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" className="sw-field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search documents" aria-label="Search documents" />
          {query && <IconBtn label="Clear search" icon={X} size={14} onClick={() => setQuery('')} />}
        </div>
        <Button icon={<FilePlus size={16} strokeWidth={1.75} aria-hidden="true" />} onClick={startDocument}>New</Button>
      </div>
      {found?.error && <p className="sw-error" role="alert">{found.error}</p>}
      {status === 'loading' && !items.length && <div className="sw-skeleton" aria-label="Loading documents"><i /><i /><i /></div>}
      {status === 'error' && <p className="sw-empty">{error} <Button size="small" onClick={loadDocuments}>Try again</Button></p>}
      {status === 'ready' && !items.length && !query && <p className="sw-empty">Nothing yet. Start one here, or ask the chat to save its answer as a document.</p>}
      {query && found?.items && !found.items.length && <p className="sw-empty" role="status">No document matches “{query}”.</p>}
      <ul className="sw-docs">
        {drafts[NEW_DOC] && !query && (
          <li>
            <Button variant="subtle" block className="sw-doc" onClick={startDocument}>
              <span className="sw-doc-in"><b>{drafts[NEW_DOC].title || 'Untitled'}</b><span className="sw-tags"><span className="sw-unsaved">Not saved yet</span></span></span>
            </Button>
          </li>
        )}
        {shown.map((d) => (
          <li key={d.docId}>
            <Button variant="subtle" block className="sw-doc" data-fresh={fresh[d.docId] || undefined} onClick={() => openDocument(d.docId)}>
              <span className="sw-doc-in">
                <b>{d.title}</b>
                {d.snippet && <span className="sw-doc-snippet">{d.snippet}</span>}
                <span className="sw-tags">
                  {drafts[d.docId] && <span className="sw-unsaved">Unsaved edits</span>}
                  {d.updatedBy === 'agent' && <span className="sw-by-agent"><Bot size={13} aria-hidden="true" />{d.version > 1 ? 'Changed by an agent' : 'Made by an agent'}</span>}
                  <span>{ago(toMs(d.updatedAt), now)}</span>
                </span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
