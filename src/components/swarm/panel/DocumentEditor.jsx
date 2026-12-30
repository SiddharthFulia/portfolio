import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, Download, Ellipsis, History, Trash2 } from 'lucide-react';
import { Button } from '../../ui';
import Answer from '../Answer';
import ConfirmDialog from '../ConfirmDialog';
import CopyBtn from '../CopyBtn';
import IconBtn from '../IconBtn';
import Menu from '../Menu';
import { fileName } from '../lib/format';
import { NEW_DOC, closeDocument, discardDraft, editDocument, library, openDocument, removeDocument, saveDocument } from '../state/library';
import { useStore } from '../state/tinyStore';
import ConflictView from './ConflictView';
import VersionHistory from './VersionHistory';
import { spinner } from '../lib/busy';
import '../../../styles/picked.css';

const MAX = 60_000;

function download(title, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName(title) });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DocumentEditor({ docId }) {
  const isNew = docId === NEW_DOC;
  const doc = useStore(library, (s) => s.docs[docId]);
  const draft = useStore(library, (s) => s.drafts[docId]);
  const conflict = useStore(library, (s) => s.conflicts[docId]);
  const problem = useStore(library, (s) => s.problems[docId]);
  const saving = useStore(library, (s) => !!s.saving[docId]);
  const [mode, setMode] = useState(isNew || draft ? 'write' : 'read');   // read | write | history
  const [error, setError] = useState(null);
  const [asking, setAsking] = useState(false);     // delete confirmation
  const area = useRef(null);

  // An empty document opens ready to type in.
  const blank = !isNew && doc && !doc.content && !draft;
  useEffect(() => { if (blank) setMode('write'); }, [blank]);

  if (!isNew && !doc) {
    return (
      <div className="sw-pad">
        <IconBtn label="Back to documents" icon={ArrowLeft} onClick={closeDocument} />
        {problem ? <p className="sw-empty" role="alert">{problem} <Button size="small" onClick={() => openDocument(docId)}>Try again</Button></p> : <div className="sw-skeleton" aria-label="Opening the document"><i /><i /><i /></div>}
      </div>
    );
  }

  const title = draft ? draft.title : doc?.title || '';
  const content = draft ? draft.content : doc?.content || '';
  const dirty = !!draft && (!isNew || !!(draft.title.trim() || draft.content.trim()));
  const outdated = draft && doc && doc.version > draft.baseVersion;
  const tooLong = content.length > MAX;

  const back = () => { if (isNew && !dirty) discardDraft(NEW_DOC); closeDocument(); };
  const save = async () => {
    if (!dirty || saving || tooLong) return;
    setError(null);
    try { await saveDocument(docId); } catch (err) { setError(`Not saved. ${err.message}`); }
  };
  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  };

  if (conflict && draft) return <ConflictView docId={docId} mine={draft} latest={conflict} />;

  return (
    <div className="sw-editor" onKeyDown={onKeyDown}>
      <div className="sw-editor-top">
        <IconBtn label="Back to documents" icon={ArrowLeft} onClick={back} />
        <input
          className="sw-field sw-doc-title"
          value={title}
          maxLength={140}
          placeholder="Untitled"
          aria-label="Document title"
          onChange={(e) => editDocument(docId, { title: e.target.value })}
        />
        {!isNew && (
          <Menu
            label="Document options"
            icon={Ellipsis}
            items={[
              { label: 'Version history', icon: History, onSelect: () => setMode('history') },
              { label: 'Download as .md', icon: Download, onSelect: () => download(title, content) },
              { label: 'Delete', icon: Trash2, danger: true, onSelect: () => setAsking(true) },
            ]}
          />
        )}
      </div>

      {mode === 'history' ? <VersionHistory doc={doc} dirty={dirty} onClose={() => setMode('read')} /> : (
        <>
          <div className="sw-editor-bar">
            <div className="sw-modes" role="group" aria-label="View">
              <Button size="small" variant="subtle" className="picked-glass aria-pressed:!text-ink-1" aria-pressed={mode === 'read'} onClick={() => setMode('read')}>Read</Button>
              <Button size="small" variant="subtle" className="picked-glass aria-pressed:!text-ink-1" aria-pressed={mode === 'write'} onClick={() => { setMode('write'); requestAnimationFrame(() => area.current?.focus()); }}>Write</Button>
            </div>
            <CopyBtn compact text={content} label="Copy text" disabled={!content} />
            <span className="sw-editor-state" role="status">
              {tooLong ? <span className="sw-over">{(content.length - MAX).toLocaleString()} characters too long</span>
                : dirty ? 'Unsaved' : isNew ? '' : `Version ${doc.version}`}
            </span>
            {dirty && <Button size="small" variant="subtle" onClick={() => discardDraft(docId)}>Discard</Button>}
            <Button size="small" variant={dirty ? 'primary' : 'secondary'} disabled={!dirty || tooLong} loading={spinner(saving)} onClick={save}>Save</Button>
          </div>
          {error && <p className="sw-error sw-editor-error" role="alert">{error}</p>}
          {outdated && (
            <p className="sw-editor-error sw-warning">
              <Bot size={14} aria-hidden="true" /> Version {doc.version} was saved while you were editing. Your text is safe: press Save to compare the two.
            </p>
          )}
          {mode === 'write' ? (
            <textarea
              ref={area}
              className="sw-editor-text show-scrollbar"
              value={content}
              placeholder="Write here. Markdown works: # heading, **bold**, - list"
              aria-label="Document text"
              data-lenis-prevent
              spellCheck
              onChange={(e) => editDocument(docId, { content: e.target.value })}
            />
          ) : (
            <div className="sw-editor-read sw-scroll show-scrollbar" data-lenis-prevent tabIndex={0} aria-label="Document">
              {content ? <Answer text={content} /> : <p className="sw-empty">This document is empty.</p>}
            </div>
          )}
        </>
      )}

      <ConfirmDialog open={asking} onClose={() => setAsking(false)} title="Delete this document?" action="Delete document" onConfirm={() => removeDocument(docId)}>
        <p>“{doc?.title}” and all its versions will be gone for everyone in this workspace. This can't be undone.</p>
      </ConfirmDialog>
    </div>
  );
}
