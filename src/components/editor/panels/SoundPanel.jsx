// Voice-over and music.
import { useEffect, useRef, useState } from 'react';
import { AudioLines, Mic, Music, Plus, Square, X } from 'lucide-react';
import { Button } from '../../ui';
import { IconBtn, Toggle } from '../ui';
import { useEditor, useKit } from '../ctx';
import { startRecording } from '../../../lib/editor/recorder';
import { selected } from '../../../lib/editor/store';
import { allClips, clock } from '../../../lib/editor/doc';

function Recorder() {
  const { player, actions } = useKit();
  const [state, setState] = useState('idle');          // idle | count | on | busy
  const [count, setCount] = useState(3);
  const [error, setError] = useState(null);
  const [quiet, setQuiet] = useState(true);
  const [kept, setKept] = useState(null);              // a recording that couldn't be added
  const rec = useRef(null);
  const level = useRef(null);
  const time = useRef(null);
  const from = useRef(0);
  const sound = useRef(false);

  const add = async (file) => {
    const added = await actions.addFiles([file], { t: from.current, place: true });
    setKept(added.length ? null : file);
  };
  const again = async () => { setState('busy'); await add(kept); setState('idle'); };
  const download = () => {
    const url = URL.createObjectURL(kept);
    Object.assign(document.createElement('a'), { href: url, download: kept.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const end = async (keep) => {
    const r = rec.current; rec.current = null;
    player.pause();
    if (quiet) player.setVolume(player.volume, sound.current);
    if (!r) { setState('idle'); return; }
    if (!keep) { r.cancel(); setState('idle'); return; }
    setState('busy');
    try {
      const blob = await r.stop();
      const n = new Date();
      const file = new File([blob], `Voice ${n.toLocaleDateString()} ${n.toLocaleTimeString()}.wav`.replace(/[/:]/g, '-'), { type: 'audio/wav' });
      await add(file);
    } catch (err) { setError(err.message); }
    setState('idle');
  };
  const endRef = useRef(end); endRef.current = end;
  useEffect(() => () => { if (rec.current) endRef.current(false); }, []);

  const begin = async () => {
    setError(null);
    player.startAudio();
    sound.current = player.muted;
    try {
      const r = await startRecording({ onLevel: (v) => { if (level.current) level.current.style.transform = `scaleX(${Math.min(1, v * 1.4)})`; } });
      r.cancel();                       // only to have the permission asked before the countdown
    } catch (err) { setError(err.message); return; }
    setState('count');
    for (let i = 3; i > 0; i -= 1) { setCount(i); await new Promise((ok) => { setTimeout(ok, 700); }); }
    try {
      rec.current = await startRecording({ onLevel: (v) => { if (level.current) level.current.style.transform = `scaleX(${Math.min(1, v * 1.4)})`; } });
    } catch (err) { setError(err.message); setState('idle'); return; }
    from.current = player.time;
    if (quiet) player.setVolume(player.volume, true);
    setState('on');
    const t0 = performance.now();
    if (player.length > player.time + 0.1) player.play();
    const tick = () => { if (!rec.current) return; if (time.current) time.current.textContent = clock((performance.now() - t0) / 1000); requestAnimationFrame(tick); };
    tick();
  };
  return (
    <div className="ed-recorder" data-state={state} id="ed-record">
      {state === 'idle' && <Button variant="primary" block className="ed-add" icon={<Mic size={17} aria-hidden="true" />} onClick={begin}>Record your voice</Button>}
      {state === 'count' && <p className="ed-count" role="status">{count}</p>}
      {state === 'busy' && <p className="ed-note" role="status">Adding your recording</p>}
      {state === 'on' && (
        <>
          <p className="ed-rec-time"><i aria-hidden="true" /><span ref={time}>0:00</span></p>
          <span className="ed-level" aria-hidden="true"><i ref={level} /></span>
          <div className="ed-pair"><Button variant="primary" icon={<Square size={14} fill="currentColor" aria-hidden="true" />} onClick={() => end(true)}>Stop and add</Button><Button icon={<X size={15} aria-hidden="true" />} onClick={() => end(false)}>Discard</Button></div>
        </>
      )}
      {state === 'idle' && <Toggle label="Mute the video while recording" hint="Keeps its sound out of the microphone" checked={quiet} onChange={setQuiet} />}
      {error && <p role="alert" className="ed-error">{error}</p>}
      {kept && state === 'idle' && (
        <div role="alert" className="ed-room">
          <p>Your recording couldn&apos;t be added. It&apos;s still here until you leave this page or close this panel.</p>
          <div className="ed-pair"><Button onClick={again}>Try again</Button><Button onClick={download}>Save it as a file</Button></div>
        </div>
      )}
    </div>
  );
}

const pick = (s) => ({ doc: s.doc, media: s.media, one: selected(s).some(({ clip }) => clip.type === 'media' && s.media[clip.mediaId]?.kind !== 'image') });
export default function SoundPanel() {
  const { actions, ui } = useKit();
  const { doc, media, one } = useEditor(pick);
  const ids = [...new Set([...doc.bin, ...allClips(doc).map((c) => c.mediaId)])];
  const sounds = ids.map((id) => media[id]).filter((m) => m?.kind === 'audio');
  return (
    <>
      <Recorder />
      <h3 className="ed-panel-sub">Music and sounds</h3>
      <Button block icon={<Music size={16} aria-hidden="true" />} onClick={ui.pickFiles}>Add a sound file</Button>
      <ul className="ed-list">
        {sounds.map((m) => (
          <li key={m.id}><AudioLines size={16} aria-hidden="true" /><span><b>{m.name}</b><small>{clock(m.durationSec || 0)}</small></span><IconBtn label={`Add ${m.name} at the playhead`} icon={Plus} onClick={() => actions.place(m, {})} /></li>
        ))}
      </ul>
      {sounds.length === 0 && <p className="ed-note">Only use music you have the rights to.</p>}
      <h3 className="ed-panel-sub">The selected clip</h3>
      {one ? <Button block variant="tonal" onClick={() => ui.openTab('sound')}>Volume, fades, noise, bass and treble</Button> : <p className="ed-note">Pick a clip with sound to change its volume, reduce noise or lower music under speech.</p>}
    </>
  );
}
