// Shapes and stickers.
import { useKit } from '../ctx';
import { Sample } from '../Sample';
import { SHAPE, SHAPES_DRAWN } from '../../../lib/editor/draw';
import { STICKERS } from '../../../lib/editor/stickers';

const shapes = Object.entries(SHAPES_DRAWN).map(([id, s]) => {
  const o = { ...SHAPE, shape: id, ...(s.square ? { w: 0.3, h: 0.3 } : {}), ...(s.flat ? { w: 0.6, h: 0.014 } : {}), ...(id === 'arrow' ? { w: 0.36, h: 0.2 } : {}) };
  return { id, label: s.label, o, overlays: [s.flat ? { ...o, w: 0.3, h: 0.03 } : o] };
});
const stickers = Object.values(STICKERS).map((s) => ({ id: s.id, label: s.label, overlays: [{ kind: 'sticker', sticker: s.id, size: 0.3 }] }));

export default function ElementsPanel() {
  const { actions } = useKit();
  return (
    <>
      <h3 className="ed-panel-sub">Shapes</h3>
      <div className="ed-tiles" data-size="small">
        {shapes.map((s) => <button key={s.id} type="button" className="ed-tile" title={s.label} aria-label={`Add ${s.label.toLowerCase()}`} onClick={() => actions.addOverlay(s.o, {}, { label: 'Add a shape', name: 'Shapes' })}><Sample overlays={s.overlays} height={s.id === 'line' ? 6 : 34} /></button>)}
      </div>
      <h3 className="ed-panel-sub">Stickers</h3>
      <div className="ed-tiles" data-size="small">
        {stickers.map((s) => <button key={s.id} type="button" className="ed-tile" title={s.label} aria-label={`Add the sticker ${s.label.toLowerCase()}`} onClick={() => actions.addOverlay({ kind: 'sticker', sticker: s.id, size: 0.3 }, { anim: { in: { type: 'pop', duration: 0.4 } } }, { label: 'Add a sticker', name: 'Stickers' })}><Sample overlays={s.overlays} height={40} /></button>)}
      </div>
    </>
  );
}
