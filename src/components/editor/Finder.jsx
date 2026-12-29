// Find any tool by name, and the overview of the keys.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { Dialog, Keys } from './ui';
import { useEditor, useKit } from './ctx';

const pickState = (s) => s;

export function Finder({ open, onClose }) {
  const { commands } = useKit();
  const state = useEditor(pickState);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const listRef = useRef(null);
  useEffect(() => { if (open) { setQuery(''); setAt(0); } }, [open]);
  const found = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const useful = commands.filter((c) => c.id !== 'find' && c.id !== 'none');
    if (!words.length) return useful.filter((c) => c.icon && (c.group === 'Tools' || c.group === 'Cut'));
    return useful
      .map((c) => {
        const label = c.label.toLowerCase(); const all = `${label} ${c.words || ''} ${c.group.toLowerCase()}`;
        if (!words.every((w) => all.includes(w))) return null;
        return { c, score: (label.startsWith(words[0]) ? 0 : label.includes(words[0]) ? 1 : 2) };
      })
      .filter(Boolean).sort((a, b) => a.score - b.score).map((x) => x.c);
  }, [commands, query]);
  const empty = !state.doc.tracks.some((t) => t.clips.length);
  const active = Math.min(at, found.length - 1);
  useEffect(() => { listRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [active, found]);
  const run = (c) => { if (c.enabled && !c.enabled(state)) return; onClose(); setTimeout(c.run, 0); };
  return (
    <Dialog open={open} onClose={onClose} title="Find a tool" hideTitle className="ed-finder" sheet={false}>
      <label className="ed-finder-field">
        <Search size={18} aria-hidden="true" />
        <input
          type="text" data-first value={query} placeholder="What do you want to do?" aria-label="Find a tool" role="combobox" aria-expanded="true" aria-controls="ed-found" aria-activedescendant={found[active] && `found-${found[active].id}`}
          onChange={(e) => { setQuery(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setAt((active + 1) % Math.max(1, found.length)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setAt((active - 1 + found.length) % Math.max(1, found.length)); }
            if (e.key === 'Enter' && found[active]) { e.preventDefault(); run(found[active]); }
          }}
        />
      </label>
      <ul id="ed-found" role="listbox" aria-label="Tools" ref={listRef} className="ed-found" data-lenis-prevent>
        {found.map((c, i) => {
          const off = c.enabled && !c.enabled(state);
          const Icon = c.icon || ChevronRight;
          return (
            <li key={c.id} id={`found-${c.id}`} role="option" aria-selected={i === active} aria-disabled={off || undefined} onPointerMove={() => i !== active && setAt(i)} onClick={() => run(c)}>
              <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
              <span>{c.label}</span>
              {off ? <small>{empty ? 'Nothing on the timeline yet' : c.needs || (c.group === 'Cut' || c.group === 'Edit' ? 'Pick a clip first' : 'Not available now')}</small> : c.keys[0] && <Keys of={c.keys[0]} />}
            </li>
          );
        })}
      </ul>
      {!found.length && <p className="ed-finder-none">Nothing by that name. Try another word.</p>}
    </Dialog>
  );
}

const GROUPS = ['Play', 'Cut', 'Edit', 'Timeline', 'Project', 'Panels', 'Tools'];
export function Shortcuts({ open, onClose }) {
  const { commands } = useKit();
  return (
    <Dialog open={open} onClose={onClose} title="Keyboard shortcuts" wide className="ed-shortcuts">
      <div className="ed-shortcut-columns">
        {GROUPS.map((g) => (
          <section key={g}>
            <h3>{g}</h3>
            <dl>
              {commands.filter((c) => c.group === g && c.keys.length).map((c) => (
                <div key={c.id}><dt>{c.label}</dt><dd>{c.keys.slice(0, 2).map((k) => <Keys key={k} of={k} />)}</dd></div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="ed-note">On the timeline, hold Ctrl or ⌘ and turn the wheel to zoom. Hold Shift to pick several clips. Hold Alt while dragging to switch snapping off for a moment.</p>
    </Dialog>
  );
}
