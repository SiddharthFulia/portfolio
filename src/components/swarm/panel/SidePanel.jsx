// What the workspace knows: memory and documents. Loaded on demand.
import { Suspense, lazy, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '../../ui';
import IconBtn from '../IconBtn';
import { library, markSeen } from '../state/library';
import { useStore } from '../state/tinyStore';
import DocumentsTab from './DocumentsTab';
import MemoryTab from './MemoryTab';

const DocumentEditor = lazy(() => import('./DocumentEditor'));

const TABS = [{ id: 'memory', label: 'Memory' }, { id: 'documents', label: 'Documents' }];

export default function SidePanel({ tab, onTab, onClose }) {
  const open = useStore(library, (s) => s.open);
  const opened = useStore(library, (s) => s.opened);
  const unseen = useStore(library, (s) => s.unseen);
  useEffect(() => { if (unseen) markSeen(); }, [unseen]);   // it is being looked at

  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = tab === 'memory' ? 'documents' : 'memory';
    onTab(next);
    e.currentTarget.querySelector(`#sw-tab-${next}`)?.focus();
  };

  return (
    <div className="sw-panel">
      <div className="sw-panel-top">
        <div role="tablist" aria-label="Memory and documents" className="sw-tabs" data-at={tab} onKeyDown={onKeyDown}>
          {TABS.map((t) => (
            <Button
              key={t.id}
              id={`sw-tab-${t.id}`}
              variant="subtle"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls="sw-tabpanel"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => onTab(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>
        <IconBtn label="Close panel" icon={X} onClick={onClose} />
      </div>
      <div id="sw-tabpanel" role="tabpanel" aria-labelledby={`sw-tab-${tab}`} className="sw-panel-body">
        {tab === 'memory' ? <MemoryTab />
          : open ? <Suspense fallback={<div className="sw-pad sw-skeleton"><i /><i /></div>}><DocumentEditor key={opened} docId={open} /></Suspense>
            : <DocumentsTab />}
      </div>
    </div>
  );
}
