// What the workspace knows: memory and documents. Loaded on demand.
import { Suspense, lazy, useEffect } from 'react';
import { X } from 'lucide-react';
import CategoryRail from '../../redesign/ui/CategoryRail';
import IconBtn from '../IconBtn';
import { library, markSeen } from '../state/library';
import { useStore } from '../state/tinyStore';
import DocumentsTab from './DocumentsTab';
import MemoryTab from './MemoryTab';

const DocumentEditor = lazy(() => import('./DocumentEditor'));

const TABS = [{ key: 'memory', label: 'Memory' }, { key: 'documents', label: 'Documents' }];

export default function SidePanel({ tab, onTab, onClose }) {
  const open = useStore(library, (s) => s.open);
  const opened = useStore(library, (s) => s.opened);
  const unseen = useStore(library, (s) => s.unseen);
  useEffect(() => { if (unseen) markSeen(); }, [unseen]);   // it is being looked at

  return (
    <div className="sw-panel">
      <div className="sw-panel-top">
        <CategoryRail kind="tabs" small marks={false} label="Memory and documents" options={TABS} value={tab} onChange={onTab} panelId="sw-tabpanel" />
        <IconBtn label="Close panel" icon={X} onClick={onClose} />
      </div>
      <div id="sw-tabpanel" role="tabpanel" aria-label={tab === 'memory' ? 'Memory' : 'Documents'} className="sw-panel-body">
        {tab === 'memory' ? <MemoryTab />
          : open ? <Suspense fallback={<div className="sw-pad sw-skeleton"><i /><i /></div>}><DocumentEditor key={opened} docId={open} /></Suspense>
            : <DocumentsTab />}
      </div>
    </div>
  );
}
