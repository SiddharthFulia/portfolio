import { useEffect, useState } from 'react';
import { Button } from '../../ui';
import { ago } from '../lib/format';
import { listVersions, restoreVersion } from '../state/library';
import { toMs } from '../state/turns';
import { spinner } from '../lib/busy';

export default function VersionHistory({ doc, dirty, onClose }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [picked, setPicked] = useState(null);     // version waiting for a yes
  const [busy, setBusy] = useState(false);
  useEffect(() => { listVersions(doc.docId).then(setItems, (err) => setError(err.message)); }, [doc.docId, doc.version]);

  const restore = async (version) => {
    setBusy(true);
    setError(null);
    try { await restoreVersion(doc.docId, version); onClose(); } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="sw-pad sw-scroll sw-history show-scrollbar" data-lenis-prevent>
      <div className="sw-history-top"><h3>Version history</h3><Button size="small" onClick={onClose}>Done</Button></div>
      <p className="sw-hint">Restoring makes a new version from an old one, so nothing after it is lost.</p>
      {error && <p className="sw-error" role="alert">{error}</p>}
      {!items && !error && <div className="sw-skeleton" aria-label="Loading versions"><i /><i /></div>}
      <ol>
        {items?.map((v) => (
          <li key={v.version} data-picked={picked === v.version || undefined}>
            <div>
              <b>Version {v.version}{v.version === doc.version && ' (current)'}</b>
              <span>{v.editedBy === 'agent' ? 'An agent' : 'A person'}, {ago(toMs(v.at))}, {v.chars.toLocaleString()} characters</span>
              {v.title !== doc.title && <span>Named “{v.title}”</span>}
            </div>
            {v.version !== doc.version && picked !== v.version && <Button size="small" onClick={() => setPicked(v.version)}>Restore</Button>}
            {picked === v.version && (
              <div className="sw-history-ask">
                <p>{dirty ? "Your unsaved edits to this document will be dropped. " : ''}Bring back version {v.version}?</p>
                <Button size="small" variant="subtle" disabled={busy} onClick={() => setPicked(null)}>Cancel</Button>
                <Button size="small" variant="primary" loading={spinner(busy)} onClick={() => restore(v.version)}>Restore version {v.version}</Button>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
