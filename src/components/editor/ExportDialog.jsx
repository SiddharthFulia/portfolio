// Export: choose, wait, watch, download. The page may be closed once it runs.
import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Clapperboard, Download, Film, Image, LoaderCircle, Music, Play, RotateCcw, Trash2, X } from 'lucide-react';
import { Button } from '../ui';
import { Choice, Confirm, Dialog, IconBtn } from './ui';
import { useEditor, useKit } from './ctx';
import { allClips, bytes, clock, docLength, seconds } from '../../lib/editor/doc';
import { GIF, compile, outputSize, soundsOf } from '../../lib/editor/spec';

const FORMATS = [
  { value: 'mp4', label: 'Video', hint: 'mp4, plays everywhere', icon: Film },
  { value: 'webm', label: 'Web video', hint: 'webm, for websites', icon: Clapperboard },
  { value: 'gif', label: 'GIF', hint: `no sound, up to ${GIF.seconds} s`, icon: Image },
  { value: 'mp3', label: 'Sound only', hint: 'mp3', icon: Music },
];
const RATE = { draft: 0.05, good: 0.1, best: 0.19 };       // bits per pixel and frame, roughly
const SAVED = 'sid-edit-export';
const remembered = () => { try { return JSON.parse(localStorage.getItem(SAVED)) || {}; } catch { return {}; } };

export const downloadUrl = (url) => (url ? `${url}${url.includes('?') ? '&' : '?'}download=1` : undefined);
export const formatName = (r) => (r.format === 'mp3' ? 'mp3' : `${r.format} ${r.height ? `${r.height}p` : ''}`.trim());

export function RenderRow({ render: r, title, onStop, onRemove, onAgain, onView }) {
  const [ask, setAsk] = useState(false);
  const live = r.status === 'queued' || r.status === 'running';
  return (
    <li className="ed-render" data-status={r.status}>
      <span className="ed-render-pic">
        {onView && <button type="button" aria-label={`Play ${title}`} onClick={onView}><Play size={17} fill="currentColor" aria-hidden="true" /></button>}
        {r.posterUrl && r.status === 'done' ? <img src={r.posterUrl} alt="" loading="lazy" /> : live ? <LoaderCircle size={20} className="ed-spin" aria-hidden="true" /> : r.status === 'done' ? <Check size={20} aria-hidden="true" /> : <AlertTriangle size={20} aria-hidden="true" />}
      </span>
      <div>
        <b>{title || formatName(r)}</b>
        <small role={live ? 'status' : undefined}>
          {r.status === 'queued' && (r.position > 1 ? `Waiting, ${r.position - 1} before yours` : 'Starting')}
          {r.status === 'running' && `${Math.round((r.progress || 0) * 100)}% done`}
          {r.status === 'done' && [title && formatName(r), r.durationSec && clock(r.durationSec), bytes(r.bytes)].filter(Boolean).join(', ')}
          {r.status === 'failed' && (r.error || "The export didn't work.")}
          {r.status === 'stopped' && 'Stopped'}
        </small>
        {live && <span className="ed-render-bar"><i style={{ transform: `scaleX(${r.progress || 0})` }} /></span>}
      </div>
      {r.status === 'done' && r.url && <Button variant="primary" href={downloadUrl(r.url)} icon={<Download size={15} aria-hidden="true" />}>Download</Button>}
      {live && <Button icon={<X size={15} aria-hidden="true" />} onClick={() => onStop(r)}>Stop</Button>}
      {(r.status === 'failed' || r.status === 'stopped') && onAgain && <Button icon={<RotateCcw size={15} aria-hidden="true" />} onClick={() => onAgain(r)}>Try again</Button>}
      {!live && <IconBtn label="Delete this export" icon={Trash2} onClick={() => (r.status === 'done' ? setAsk(true) : onRemove(r))} />}
      <Confirm open={ask} onClose={() => setAsk(false)} title="Delete this export?" onConfirm={() => onRemove(r)}>The file is deleted. The project stays.</Confirm>
    </li>
  );
}

const pick = (s) => ({ doc: s.doc, media: s.media, renders: s.renders, limits: s.limits, range: s.range, prepare: s.prepare, error: s.exportError, title: s.title });

export default function ExportDialog({ open, onClose }) {
  const { exporter, store } = useKit();
  const { doc, media, renders, limits, range, prepare, error, title } = useEditor(pick);
  const [format, setFormat] = useState('mp4');
  const [height, setHeight] = useState(1080);
  const [quality, setQuality] = useState('good');
  const [part, setPart] = useState('all');
  const [problem, setProblem] = useState(null);
  useEffect(() => {
    if (!open) return;
    const r = remembered();
    setFormat(r.format || 'mp4'); setHeight(r.height || 1080); setQuality(r.quality || 'good'); setPart(store.get().range ? 'range' : 'all'); setProblem(null);
    store.set({ exportError: null, fresh: null });
  }, [open, store]);
  useEffect(() => { if (open && renders.some((r) => r.status === 'done')) store.set({ fresh: null }); }, [open, renders, store]);

  const whole = docLength(doc);
  const length = part === 'range' && range ? Math.min(range.to, whole) - range.from : whole;
  const h = format === 'gif' ? Math.min(height, GIF.height) : height;
  const size = outputSize(doc, h);
  const sound = open && soundsOf(compile(doc, media)).length > 0;
  const estimate = format === 'mp3' ? (length * 192_000) / 8 : format === 'gif' ? size.width * size.height * length * GIF.fps * 0.045 : (length * (size.width * size.height * doc.fps * RATE[quality] * (format === 'webm' ? 0.75 : 1) + 160_000)) / 8;
  const stops = [
    whole <= 0 && 'There is nothing on the timeline yet.',
    limits && length > limits.maxOutputSec && `A video can be up to ${seconds(limits.maxOutputSec)} long. This one is ${seconds(length)}.`,
    format === 'gif' && length > GIF.seconds && `A GIF can be up to ${GIF.seconds} seconds long. Set a shorter range with the keys I and O on the timeline.`,
    format === 'mp3' && !sound && 'No clip has sound.',
    limits && limits.rendersLeft === 0 && `You used all ${limits.rendersPerDay} exports for today. Tomorrow you can export again.`,
  ].filter(Boolean);
  const uploading = allClips(doc).some((c) => c.mediaId && media[c.mediaId] && media[c.mediaId].status !== 'ready');
  const go = (settings) => {
    try { localStorage.setItem(SAVED, JSON.stringify({ format, height, quality })); } catch { /* only a convenience */ }
    exporter.start(settings || { format, height: h, quality, ...(part === 'range' && range ? { range: { from: range.from, to: Math.min(range.to, whole) } } : {}) });
  };
  const act = (fn) => async (r) => { setProblem(null); try { await fn(r.id); } catch (err) { setProblem(err.message); throw err; } };
  const active = renders.filter((r) => r.status === 'queued' || r.status === 'running');
  const shown = [...renders].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  return (
    <Dialog open={open} onClose={onClose} title="Export" wide className="ed-export-dialog">
      <div className="ed-export-grid">
        <div className="ed-export-form">
          <fieldset className="ed-formats">
            <legend>What you get</legend>
            {FORMATS.map((f) => (
              <label key={f.value} data-on={format === f.value || undefined}>
                <input type="radio" name="format" checked={format === f.value} onChange={() => setFormat(f.value)} />
                <f.icon size={19} strokeWidth={1.6} aria-hidden="true" /><span><b>{f.label}</b><small>{f.hint}</small></span>
              </label>
            ))}
          </fieldset>
          {format !== 'mp3' && <Choice label="Size" wide value={h} options={(format === 'gif' ? [240, 360, 480] : [480, 720, 1080]).map((v) => ({ value: v, label: `${v}p` }))} onChange={setHeight} />}
          {(format === 'mp4' || format === 'webm') && <Choice label="Quality" wide value={quality} options={[{ value: 'small', label: 'Small file' }, { value: 'good', label: 'Good' }, { value: 'best', label: 'Best' }]} onChange={setQuality} />}
          {range && <Choice label="Part" wide value={part} options={[{ value: 'all', label: 'Everything' }, { value: 'range', label: `${clock(range.from)} to ${clock(range.to)}` }]} onChange={setPart} />}
          <p className="ed-export-sum">{format === 'mp3' ? '' : `${size.width} × ${size.height}, `}{seconds(length)}, about {bytes(estimate)}</p>
          {stops.map((s) => <p key={s} className="ed-error" role="alert">{s}</p>)}
          {error && <p className="ed-error" role="alert">{error}</p>}
          {prepare ? <Preparing prepare={prepare} onCancel={() => exporter.cancelPreparing()} />
            : <Button variant="primary" size="large" block disabled={stops.length > 0} icon={<Download size={17} aria-hidden="true" />} onClick={() => go()}>Export</Button>}
          {!prepare && uploading && !stops.length && <p className="ed-note">Some files are still uploading. The export starts by itself when they are there.</p>}
          {limits && <p className="ed-note">{limits.rendersLeft} of {limits.rendersPerDay} exports left today. Finished files are kept for {limits.renderKeepDays || 7} days.</p>}
        </div>
        <div className="ed-export-list">
          <h3>Your exports</h3>
          {shown.length === 0 && <p className="ed-note">Finished files of this project appear here.</p>}
          {active.length > 0 && <p className="ed-note">You can close this page. It goes on without you, and the file waits here.</p>}
          {problem && <p className="ed-error" role="alert">{problem}</p>}
          <ul>
            {shown.map((r) => <RenderRow key={r.id} render={r} onStop={act(exporter.stop)} onRemove={act(exporter.remove)} onAgain={(x) => go({ format: x.format, height: x.height, quality: x.quality, ...(x.range ? { range: x.range } : {}) })} />)}
          </ul>
          <span className="sr-only">{title}</span>
        </div>
      </div>
    </Dialog>
  );
}

function Preparing({ prepare: p, onCancel }) {
  const share = p.step === 'uploads' && p.bytes ? p.sent / p.bytes : p.step === 'drawings' && p.of ? p.done / p.of : null;
  const text = {
    uploads: p.files ? (p.bytes ? `Waiting for ${p.files} ${p.files === 1 ? 'file' : 'files'} to upload, ${Math.floor((p.sent / p.bytes) * 100)}%` : 'Waiting until your files are prepared') : 'Starting',
    clean: 'Waiting for the noise reduction', drawings: 'Sending texts and drawings', saving: 'Saving',
  }[p.step];
  return (
    <div className="ed-preparing">
      <p role="status"><LoaderCircle size={16} className="ed-spin" aria-hidden="true" />{text}</p>
      <span className="ed-render-bar" data-idle={share === null || undefined}><i style={{ transform: `scaleX(${share ?? 1})` }} /></span>
      {p.step === 'uploads' && <small>Keep this page open until the files are uploaded.</small>}
      <Button onClick={onCancel}>Cancel</Button>
    </div>
  );
}
