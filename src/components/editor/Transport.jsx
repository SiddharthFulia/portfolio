// Under the picture: time, play, volume, full screen.
import { useEffect, useRef, useState } from 'react';
import { Maximize, Pause, Play, Repeat, SkipBack, SkipForward, StepBack, StepForward, Volume1, Volume2, VolumeX } from 'lucide-react';
import { Slider } from '../ui';
import { IconBtn } from './ui';
import { useEditor, useKit, usePlayhead } from './ctx';
import { clock, docLength } from '../../lib/editor/doc';

const pick = (s) => ({ playing: s.playing, loop: s.loop, length: docLength(s.doc), fps: s.doc.fps });

export default function Transport({ phone }) {
  const { player, actions, ui } = useKit();
  const { playing, loop, length, fps } = useEditor(pick);
  const time = useRef(null);
  const meter = useRef(null);
  const [volume, setVolume] = useState({ v: player.volume, muted: player.muted });
  const [stalled, setStalled] = useState(false);
  usePlayhead((t) => { if (time.current) time.current.textContent = clock(t, fps); }, [fps]);
  useEffect(() => player.on('state', () => { setStalled(player.stalled); setVolume({ v: player.volume, muted: player.muted }); }), [player]);
  useEffect(() => {
    if (!playing) { if (meter.current) meter.current.style.transform = 'scaleX(0)'; return undefined; }
    let raf = 0; let shown = 0;
    const loopIt = () => {
      shown = Math.max(player.level(), shown * 0.9);
      if (meter.current) { meter.current.style.transform = `scaleX(${Math.min(1, shown).toFixed(3)})`; meter.current.dataset.hot = shown > 0.98 ? '1' : ''; }
      raf = requestAnimationFrame(loopIt);
    };
    raf = requestAnimationFrame(loopIt);
    return () => cancelAnimationFrame(raf);
  }, [playing, player]);
  const Vol = volume.muted || !volume.v ? VolumeX : volume.v < 0.5 ? Volume1 : Volume2;
  return (
    <div className="ed-transport" role="group" aria-label="Playback">
      <p className="ed-time"><span className="sr-only">Playhead at </span><b ref={time}>{clock(player.time, fps)}</b><i aria-hidden="true">/</i><span className="sr-only">of </span><span>{phone ? clock(length) : clock(length, fps)}</span>{stalled && <em role="status">Loading</em>}</p>
      <div className="ed-transport-main">
        {!phone && <IconBtn label="To the cut before" icon={SkipBack} keys="ArrowUp" onClick={() => actions.nextStop(-1)} />}
        <IconBtn label="Back one frame" icon={StepBack} keys="ArrowLeft" onClick={() => player.step(-1)} />
        <IconBtn label={playing ? 'Pause' : 'Play'} icon={playing ? Pause : Play} size={20} keys="Space" className="ed-play" disabled={!length} onClick={() => player.toggle()} />
        <IconBtn label="Ahead one frame" icon={StepForward} keys="ArrowRight" onClick={() => player.step(1)} />
        {!phone && <IconBtn label="To the next cut" icon={SkipForward} keys="ArrowDown" onClick={() => actions.nextStop(1)} />}
      </div>
      <div className="ed-transport-side">
        {!phone && <IconBtn label="Play in a loop" icon={Repeat} keys="Shift+L" on={loop} onClick={() => ui.run('loop')} />}
        <span className="ed-volume">
          <IconBtn label={volume.muted ? 'Sound on' : 'Sound off'} icon={Vol} onClick={() => player.setVolume(player.volume || 1, !player.muted)} />
          {!phone && <Slider min={0} max={1} step={0.01} value={volume.muted ? 0 : volume.v} onChange={(v) => player.setVolume(v, v === 0)} tooltip={{ open: false }} ariaLabelForHandle="Volume of the preview" />}
          <span className="ed-meter" aria-hidden="true"><i ref={meter} /></span>
        </span>
        <IconBtn label="Full screen" icon={Maximize} keys="Shift+F" onClick={() => ui.fullscreen()} />
      </div>
    </div>
  );
}
