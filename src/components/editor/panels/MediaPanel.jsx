// The files of the project: bring them in, watch them arrive, put them on the timeline.
import { useEffect, useState } from 'react';
import { AlertTriangle, AudioLines, Check, LoaderCircle, MoreVertical, Pause, PictureInPicture2, Play, Plus, Trash2, Upload, X } from 'lucide-react';
import { Button } from '../../ui';
import { Confirm, IconBtn, MenuBtn } from '../ui';
import { useEditor, useKit } from '../ctx';
import { allClips, bytes, clock } from '../../../lib/editor/doc';
import { getMedia, listMedia } from '../../../api/editor';
import { cellAt, onStrips, stripOf } from '../../../lib/editor/strips';
import { notice } from '../../../lib/notice';
import { roomNote } from '../../../lib/editor/room';
import { DRAG_MEDIA } from '../dragTypes';

export function Thumb({ media, className = '' }) {
  const [, bump] = useState(0);
  const [canvas, setCanvas] = useState(null);
  useEffect(() => onStrips(() => bump((n) => n + 1)), []);
  const s = media.kind !== 'audio' && stripOf(media);
  useEffect(() => {
    if (!canvas || !s?.image) return;
    const [x, y, w, h] = cellAt(s, (media.durationSec || 0) * 0.3);
    const k = Math.min(1, 240 / Math.max(w, h));
    canvas.width = w * k; canvas.height = h * k;
    canvas.getContext('2d').drawImage(s.image, x, y, w, h, 0, 0, w * k, h * k);
  }, [canvas, s, media.durationSec]);
  return (
    <span className={`ed-thumb ${className}`} data-kind={media.kind}>
      {media.kind === 'audio' ? <AudioLines size={22} strokeWidth={1.5} aria-hidden="true" /> : s?.image ? <canvas ref={setCanvas} aria-hidden="true" /> : <i className="ed-shimmer" />}
    </span>
  );
}

const left = (sec) => (sec === null || !Number.isFinite(sec) ? '' : sec < 60 ? `, ${Math.max(1, Math.round(sec))} s left` : `, ${Math.round(sec / 60)} min left`);
/** What an upload is doing, in words. */
export function uploadWords(u) {
  const pct = Math.floor((u.sent / u.bytes) * 100);
  switch (u.state) {
    case 'uploading': return `${pct}% of ${bytes(u.bytes)}${u.speed ? left(u.left) : ''}`;
    case 'waiting': return `${pct}%. ${u.error || 'No connection, goes on by itself'}`;
    case 'paused': return `Paused at ${pct}%`;
    case 'finishing': case 'processing': return u.progress ? `Preparing ${Math.round(u.progress * 100)}%` : 'Preparing';
    case 'failed': case 'lost': return u.error || 'Stopped';
    default: return '';
  }
}

function Card({ media, upload, used }) {
  const { actions, uploads } = useKit();
  const [ask, setAsk] = useState(false);
  const stuck = media.status === 'uploading' && !upload;
  const failed = media.status === 'failed' || upload?.state === 'failed' || upload?.state === 'lost';
  const share = upload ? upload.sent / upload.bytes : 1;
  const usable = !failed && (media.durationSec > 0 || media.kind === 'image');
  const remove = () => { if (used || upload) setAsk(true); else actions.removeMedia(media); };
  return (
    <li className="ed-card" data-failed={failed || undefined} data-busy={upload ? '' : undefined}>
      <button
        type="button" className="ed-card-main" disabled={!usable} draggable={usable} aria-label={`Add ${media.name} to the timeline`}
        onDragStart={(e) => { e.dataTransfer.setData(DRAG_MEDIA, media.id); e.dataTransfer.effectAllowed = 'copy'; }}
        onClick={() => actions.place(media)}
      >
        <Thumb media={media} />
        {media.durationSec > 0 && media.kind !== 'image' && <span className="ed-card-time">{clock(media.durationSec)}</span>}
        {used && <span className="ed-card-used" title="On the timeline"><Check size={12} strokeWidth={2.5} aria-hidden="true" /><span className="sr-only">On the timeline</span></span>}
        {usable && <span className="ed-card-add" aria-hidden="true"><Plus size={18} /></span>}
        {upload && ['uploading', 'waiting', 'paused'].includes(upload.state) && <span className="ed-card-bar" aria-hidden="true"><i style={{ transform: `scaleX(${share})` }} /></span>}
      </button>
      <div className="ed-card-foot">
        <span>
          <b title={media.name}>{media.name}</b>
          <small role={upload ? 'status' : undefined}>
            {failed && <AlertTriangle size={12} aria-hidden="true" />}
            {upload?.state === 'processing' && <LoaderCircle size={12} className="ed-spin" aria-hidden="true" />}
            {upload ? uploadWords(upload) : stuck ? 'Pick this file again to finish the upload' : failed ? media.error || "Can't be read" : bytes(media.bytes)}
          </small>
        </span>
        {upload && ['uploading', 'waiting'].includes(upload.state) && <IconBtn label="Pause the upload" icon={Pause} size={15} onClick={() => uploads.pause(media.id)} />}
        {upload && ['paused', 'failed'].includes(upload.state) && <IconBtn label="Go on with the upload" icon={Play} size={15} onClick={() => uploads.resume(media.id)} />}
        {upload && ['uploading', 'waiting', 'paused', 'failed', 'lost'].includes(upload.state)
          ? <IconBtn label="Cancel the upload" icon={X} size={15} onClick={remove} />
          : (
            <MenuBtn label={`More about ${media.name}`} icon={MoreVertical} size={15} items={[
              media.kind !== 'audio' && { label: 'Add as a small picture on top', icon: PictureInPicture2, disabled: !usable, run: () => actions.place(media, { onTop: true }) },
              { label: 'Remove', icon: Trash2, danger: true, run: remove },
            ]} />
          )}
      </div>
      <Confirm open={ask} onClose={() => setAsk(false)} title={upload ? 'Cancel this upload?' : 'Remove this file?'} action={upload ? 'Cancel upload' : 'Remove'} onConfirm={() => actions.removeMedia(media)}>
        {used ? `"${media.name}" is on the timeline. Its clips go too, and undo can't bring them back.` : `"${media.name}" is removed from this project.`}
      </Confirm>
    </li>
  );
}

const pick = (s) => ({ doc: s.doc, media: s.media, uploads: s.uploads, limits: s.limits });
export default function MediaPanel() {
  const { ui, store, edit } = useKit();
  const { doc, media, uploads, limits } = useEditor(pick);
  const [others, setOthers] = useState(null);
  const ids = [...new Set([...doc.bin, ...allClips(doc).map((c) => c.mediaId).filter(Boolean)])];
  const used = new Set(allClips(doc).map((c) => c.mediaId));
  const list = ids.map((id) => media[id]).filter(Boolean);
  const more = others?.filter((m) => !ids.includes(m.id) && m.status === 'ready');
  // The list may be old: a file goes away together with the last project that used it.
  const use = async (m) => {
    try {
      store.putMedia(await getMedia(m.id));
      edit('Add a file', (d) => (d.bin.includes(m.id) ? d : { ...d, bin: [...d.bin, m.id] }));
    } catch (err) {
      if (err.status === 404) setOthers((l) => l.filter((x) => x.id !== m.id));
      notice.error(err.status === 404 ? `"${m.name}" was deleted meanwhile.` : err.message);
    }
  };
  const room = roomNote(limits);
  const share = limits ? limits.usedBytes / limits.maxWorkspaceBytes : 0;
  return (
    <>
      <Button variant="primary" block className="ed-add" icon={<Upload size={17} aria-hidden="true" />} onClick={ui.pickFiles}>Add files</Button>
      {room && <p className="ed-room" role="status">{room}</p>}
      {list.length === 0 && <p className="ed-note">Videos, photos and music. You can also drop them anywhere on this page and start cutting while they upload.</p>}
      <ul className="ed-cards">{list.map((m) => <Card key={m.id} media={m} upload={uploads[m.id]} used={used.has(m.id)} />)}</ul>
      {limits && (
        <div className="ed-space">
          <span className="ed-space-bar" data-full={share > 0.9 || undefined}><i style={{ transform: `scaleX(${Math.min(1, share)})` }} /></span>
          <p>{bytes(limits.usedBytes)} of {bytes(limits.maxWorkspaceBytes)} used. One file up to {bytes(limits.maxFileBytes)}. Projects you leave alone for {limits.keepDays} days are deleted.</p>
        </div>
      )}
      {others === null
        ? <Button variant="subtle" block onClick={() => listMedia().then(setOthers).catch(() => setOthers([]))}>Files from my other projects</Button>
        : more.length === 0 ? <p className="ed-note">No other files.</p> : (
          <>
            <h3 className="ed-panel-sub">From my other projects</h3>
            <ul className="ed-cards">{more.map((m) => (
              <li key={m.id} className="ed-card">
                <button type="button" className="ed-card-main" aria-label={`Use ${m.name} in this project`} onClick={() => use(m)}>
                  <Thumb media={m} /><span className="ed-card-add" aria-hidden="true"><Plus size={18} /></span>
                </button>
                <div className="ed-card-foot"><span><b title={m.name}>{m.name}</b><small>{bytes(m.bytes)}</small></span></div>
              </li>
            ))}</ul>
          </>
        )}
    </>
  );
}
