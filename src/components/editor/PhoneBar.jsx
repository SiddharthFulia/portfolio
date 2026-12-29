// The bottom of the editor on phones: tools, or what can be done with the
// selected clip. Panels open as a sheet that leaves the picture in view.
import { ArrowLeftToLine, ArrowRightToLine, ChevronLeft, CopyPlus, Frame, Plus, SquareSplitHorizontal, Trash2 } from 'lucide-react';
import { Button } from '../ui';
import { useEditor, useKit } from './ctx';
import { selected } from '../../lib/editor/store';
import { TOOLS } from './commands';
import { TABS, tabsFor } from './Inspector';

const pick = (s) => ({ doc: s.doc, selection: s.selection, media: s.media, filled: s.doc.tracks.some((t) => t.clips.length) });
export default function PhoneBar({ sheet, open }) {
  const { actions, ui, store } = useKit();
  const state = useEditor(pick);
  const items = selected(state);
  const item = (key, label, Icon, run, more = {}) => <Button key={key} variant="subtle" className="ed-tab" onClick={run} {...more}><Icon size={20} strokeWidth={1.75} aria-hidden="true" /><span>{label}</span></Button>;
  return (
    <nav className="ed-phonebar" aria-label={items.length ? 'Actions for the clip' : 'Tools'}>
      {items.length ? (
        <>
          <Button variant="subtle" className="ed-tab ed-tab-back" aria-label="Done with this clip" onClick={() => store.select([])}><ChevronLeft size={22} aria-hidden="true" /></Button>
          <div className="ed-tabrow" data-lenis-prevent>
            {item('split', 'Split', SquareSplitHorizontal, () => actions.split())}
            {tabsFor(items, state.media).map((t) => item(t, TABS[t].label, TABS[t].icon, () => open({ kind: 'tab', id: t }), { 'aria-pressed': sheet?.id === t }))}
            {item('before', 'Cut before', ArrowLeftToLine, () => actions.trimTo('start'))}
            {item('after', 'Cut after', ArrowRightToLine, () => actions.trimTo('end'))}
            {item('double', 'Duplicate', CopyPlus, () => actions.duplicate())}
            {item('delete', 'Delete', Trash2, () => actions.remove(false))}
          </div>
        </>
      ) : (
        <>
          <Button variant="primary" className="ed-tab-plus" aria-label="Add files" icon={<Plus size={22} aria-hidden="true" />} onClick={ui.pickFiles} />
          <div className="ed-tabrow" data-lenis-prevent>
            {state.filled && item('split', 'Split', SquareSplitHorizontal, () => actions.split())}
            {TOOLS.map((t) => item(t.id, t.label, t.icon, () => open({ kind: 'tool', id: t.id }), { 'aria-pressed': sheet?.id === t.id }))}
            {item('shape', 'Shape', Frame, () => open({ kind: 'project', id: 'shape' }))}
          </div>
        </>
      )}
    </nav>
  );
}
