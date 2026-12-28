import { useState } from 'react';
import { Button } from '../../ui';
import CopyBtn from '../CopyBtn';
import { ago } from '../lib/format';
import { settleConflict } from '../state/library';
import { toMs } from '../state/turns';
import { spinner } from '../lib/busy';

function changedLines(a, b) {
  const other = new Set(b.split('\n').map((l) => l.trim()));
  return a.split('\n').map((line) => ({ line, changed: !!line.trim() && !other.has(line.trim()) }));
}

function Version({ heading, note, title, content, other }) {
  return (
    <section aria-label={heading}>
      <header>
        <div><h3>{heading}</h3><p>{note}</p></div>
        <CopyBtn compact text={content} label={`Copy ${heading.toLowerCase()}`} />
      </header>
      <div className="sw-conflict-text show-scrollbar" tabIndex={0} data-lenis-prevent>
        <b>{title || 'Untitled'}</b>
        {changedLines(content, other).map((l, i) => <p key={i} data-changed={l.changed || undefined}>{l.line || '\u00a0'}</p>)}
      </div>
    </section>
  );
}

// Two people, or a person and an agent, changed the same document. Both texts
// are shown and nothing is dropped until someone picks.
export default function ConflictView({ docId, mine, latest }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const choose = async (choice) => {
    setBusy(choice);
    setError(null);
    try { await settleConflict(docId, choice); } catch (err) { setError(err.message); } finally { setBusy(null); }
  };
  const who = latest.updatedBy === 'agent' ? 'an agent' : 'someone in this workspace';
  return (
    <div className="sw-editor sw-conflict">
      <div className="sw-conflict-intro" role="alert">
        <h2>This document changed while you were editing</h2>
        <p>Your text isn't saved yet. Pick what to keep. Lines that differ are marked.</p>
      </div>
      <div className="sw-conflict-both">
        <Version heading="Your version" note={`Based on version ${mine.baseVersion}`} title={mine.title} content={mine.content} other={latest.content} />
        <Version heading="Latest version" note={`Version ${latest.version}, saved by ${who} ${ago(toMs(latest.updatedAt))}`} title={latest.title} content={latest.content} other={mine.content} />
      </div>
      {error && <p className="sw-error" role="alert">{error}</p>}
      <div className="sw-conflict-actions">
        <Button variant="primary" loading={spinner(busy === 'both')} disabled={!!busy} onClick={() => choose('both')}>Keep both as two documents</Button>
        <Button loading={spinner(busy === 'mine')} disabled={!!busy} onClick={() => choose('mine')}>Use mine</Button>
        <Button loading={spinner(busy === 'latest')} disabled={!!busy} onClick={() => choose('latest')}>Use latest, drop mine</Button>
      </div>
      <p className="sw-quiet">With “Use mine”, the latest version stays in the version history.</p>
    </div>
  );
}
