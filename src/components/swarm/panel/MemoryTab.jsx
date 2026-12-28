import { useEffect, useState } from 'react';
import { Bot, Ellipsis, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { Button } from '../../ui';
import ConfirmDialog from '../ConfirmDialog';
import Menu from '../Menu';
import { addMemory, changeMemory, library, loadMemory, removeMemory } from '../state/library';
import { useStore } from '../state/tinyStore';
import { spinner } from '../lib/busy';

const MAX = 400;

function MemoryForm({ initial = '', label, action, onSave, onCancel, autoFocus }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const save = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    try { await onSave(text.trim()); if (!onCancel) setText(''); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <form className="sw-memory-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="sw-grow" data-text={`${text}\n`}>
        <textarea
          rows={1}
          className="show-scrollbar"
          value={text}
          autoFocus={autoFocus}
          maxLength={MAX}
          aria-label={label}
          placeholder="Something to always keep in mind"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); }
            if (e.key === 'Escape' && onCancel) { e.preventDefault(); e.stopPropagation(); onCancel(); }
          }}
        />
      </div>
      <div className="sw-memory-actions">
        <span className="sw-quiet">{text.length > MAX - 80 ? `${MAX - text.length} characters left` : ''}</span>
        {onCancel && <Button size="small" variant="subtle" onClick={onCancel}>Cancel</Button>}
        <Button size="small" htmlType="submit" loading={spinner(busy)} disabled={!text.trim()}>{action}</Button>
      </div>
      {error && <p className="sw-error" role="alert">{error}</p>}
    </form>
  );
}

function MemoryRow({ memory, fresh, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(null);
  const change = (patch) => { setError(null); return changeMemory(memory, patch).catch((err) => setError(err.message)); };
  if (editing) {
    return (
      <li className="sw-memory">
        <MemoryForm
          autoFocus
          initial={memory.text}
          label="Edit memory"
          action="Save"
          onCancel={() => setEditing(false)}
          onSave={async (text) => { if (text !== memory.text) await changeMemory(memory, { text }); setEditing(false); }}
        />
      </li>
    );
  }
  return (
    <li className="sw-memory" data-fresh={fresh || undefined}>
      <div>
        <p>{memory.text}</p>
        {(memory.pinned || memory.source === 'agent') && (
          <p className="sw-tags">
            {memory.pinned && <span><Pin size={12} aria-hidden="true" />Pinned</span>}
            {memory.source === 'agent' && <span className="sw-by-agent"><Bot size={13} aria-hidden="true" />{fresh ? 'Just added by an agent' : 'Added by an agent'}</span>}
          </p>
        )}
        {error && <p className="sw-error" role="alert">{error}</p>}
      </div>
      <Menu
        label={`Options for memory: ${memory.text.slice(0, 40)}`}
        icon={Ellipsis}
        items={[
          { label: 'Edit', icon: Pencil, onSelect: () => setEditing(true) },
          { label: memory.pinned ? 'Unpin' : 'Pin', icon: memory.pinned ? PinOff : Pin, onSelect: () => change({ pinned: !memory.pinned }) },
          { label: 'Delete', icon: Trash2, danger: true, onSelect: () => onDelete(memory) },
        ]}
      />
    </li>
  );
}

export default function MemoryTab() {
  const { status, items, error } = useStore(library, (s) => s.memory);
  const fresh = useStore(library, (s) => s.fresh);
  const [doomed, setDoomed] = useState(null);
  useEffect(() => { loadMemory(); }, []);

  return (
    <div className="sw-pad sw-scroll show-scrollbar" data-lenis-prevent>
      <p className="sw-hint">Every agent reads these before it answers. Pinned ones always count.</p>
      <MemoryForm label="Add a memory" action="Remember this" onSave={addMemory} />
      {status === 'loading' && !items.length && <div className="sw-skeleton" aria-label="Loading memory"><i /><i /><i /></div>}
      {status === 'error' && <p className="sw-empty">{error} <Button size="small" onClick={loadMemory}>Try again</Button></p>}
      {status === 'ready' && !items.length && <p className="sw-empty">Nothing yet. Add a fact or a preference, or tell the chat to remember something.</p>}
      <ul className="sw-memories">
        {items.map((m) => <MemoryRow key={m.memoryId} memory={m} fresh={!!fresh[m.memoryId]} onDelete={setDoomed} />)}
      </ul>
      <ConfirmDialog open={!!doomed} onClose={() => setDoomed(null)} title="Forget this?" action="Delete memory" onConfirm={() => removeMemory(doomed.memoryId)}>
        <p>“{doomed?.text}”</p>
        <p>The agents won't know it any more. This can't be undone.</p>
      </ConfirmDialog>
    </div>
  );
}
