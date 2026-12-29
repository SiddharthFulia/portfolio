// One clip on the timeline: thumbnails or the shape of the sound, its edges,
// fades and keyframes. Pictures are drawn only for the part in view.
import { memo, useEffect, useRef } from 'react';
import { AudioLines, Captions, EyeOff, Gauge, Image, Rewind, Shapes, Snowflake, Smile, Type } from 'lucide-react';
import { clipLength, seconds } from '../../lib/editor/doc';
import { cellAt, stripOf } from '../../lib/editor/strips';
import { peaksOf } from '../../lib/editor/sound';
import { LOOKS } from '../../lib/editor/spec';

const MARGIN = 500;        // pixels drawn beyond what is visible

const kindOf = (clip, media) => (clip.type === 'overlay' ? clip.overlay.kind : media?.kind || 'video');
const ICON = { text: Type, caption: Captions, shape: Shapes, sticker: Smile, image: Image, audio: AudioLines };

export const nameOf = (clip, media) => {
  if (clip.type !== 'overlay') return media?.name || 'Missing file';
  const o = clip.overlay;
  if (o.kind === 'text' || o.kind === 'caption') return o.text.replace(/\s+/g, ' ').trim() || 'Empty text';
  return o.kind === 'shape' ? 'Shape' : 'Sticker';
};

/** Seconds into the file at a point of the clip. */
const sourceAt = (clip, t) => (clip.freeze > 0 ? clip.in : clip.reverse ? clip.out - t * clip.speed : clip.in + t * clip.speed);

function paintStrip(ctx, clip, media, from, to, h, zoom) {
  const s = stripOf(media);
  if (!s?.image) return;
  const ratio = (media.width && media.height ? media.width / media.height : s.w / s.h) || 16 / 9;
  const w = Math.max(18, h * ratio);
  for (let i = Math.floor(from / w); i * w < to; i += 1) {
    const [sx, sy, sw, sh] = cellAt(s, Math.max(0, sourceAt(clip, ((i + 0.5) * w) / zoom)));
    ctx.drawImage(s.image, sx, sy, sw, sh, i * w - from, 0, w + 0.5, h);
  }
}

function paintWave(ctx, clip, media, from, to, h, top, zoom, color) {
  const peaks = peaksOf(media);
  if (!peaks?.length || clip.freeze > 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  const step = 3;
  const mid = top + (h - top) / 2; const half = (h - top) / 2 - 1;
  const length = clipLength(clip);
  for (let x = from - (from % step); x < to; x += step) {
    const a = sourceAt(clip, x / zoom) * 50; const b = sourceAt(clip, (x + step) / zoom) * 50;
    let top1 = 0;
    for (let i = Math.max(0, Math.floor(Math.min(a, b))); i <= Math.max(a, b) && i < peaks.length; i += 1) if (peaks[i] > top1) top1 = peaks[i];
    const t = x / zoom;
    const fade = Math.min(1, clip.fadeIn ? t / clip.fadeIn : 1, clip.fadeOut ? (length - t) / clip.fadeOut : 1);
    const v = Math.max(0.03, Math.min(1, (top1 / 255) * clip.volume * Math.max(0, fade)));
    ctx.rect(x - from, mid - v * half, step - 1, v * half * 2);
  }
  ctx.fill();
}

const TimelineClip = memo(function TimelineClip({ clip, media, zoom, height, selected, main, off, painters, version, tab, locked, touch }) {
  const canvas = useRef(null);
  const drawn = useRef(null);
  const kind = kindOf(clip, media);
  const length = clipLength(clip);
  const width = length * zoom;
  const plain = clip.type === 'overlay';
  const Icon = ICON[kind];

  useEffect(() => {
    if (plain) return undefined;
    const paint = (view, force) => {
      const el = canvas.current;
      if (!el) return;
      const x = clip.start * zoom;
      const from = Math.max(0, view.left - x); const to = Math.min(width, view.right - x);
      if (to <= from) return;
      const d = drawn.current;
      if (!force && d && d.from <= from && d.to >= to) return;
      const a = Math.floor(Math.max(0, from - MARGIN)); const b = Math.ceil(Math.min(width, to + MARGIN));
      drawn.current = { from: a, to: b };
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round((b - a) * dpr)); el.height = Math.round(height * dpr);
      el.style.width = `${b - a}px`; el.style.transform = `translateX(${a}px)`;
      const ctx = el.getContext('2d');
      ctx.scale(dpr, dpr);
      const ink = getComputedStyle(el).color;
      if (kind === 'audio') paintWave(ctx, clip, media, a, b, height, 16, zoom, ink);
      else {
        paintStrip(ctx, clip, media, a, b, height, zoom);
        if (kind === 'video' && media?.hasAudio !== false && clip.volume > 0 && height > 44) {
          ctx.fillStyle = 'rgba(8,8,12,0.55)'; ctx.fillRect(0, height - 17, b - a, 17);
          paintWave(ctx, clip, media, a, b, height, height - 17, zoom, 'rgba(255,255,255,0.8)');
        }
      }
    };
    const entry = { paint };
    painters.set.add(entry);
    paint(painters.view(), true);
    return () => painters.set.delete(entry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip, media, zoom, height, version, kind, plain, painters]);

  const marks = selected && clip.userKeys ? [...new Set(Object.values(clip.userKeys).flatMap((l) => l.map((k) => k.t)))].filter((t) => t >= 0 && t <= length + 0.01) : [];
  const name = nameOf(clip, media);
  const look = clip.look !== 'none' ? LOOKS[clip.look]?.label : null;
  const small = width < 46;
  return (
    <div
      className="ed-clip" role="button" tabIndex={tab ? 0 : -1} aria-pressed={selected} aria-label={`${name}, from ${seconds(clip.start)}, ${seconds(length)} long${locked ? ', locked' : ''}`}
      data-id={clip.id} data-kind={kind} data-main={main || undefined} data-off={off || undefined} data-lost={(!plain && !media) || media?.status === 'failed' || undefined}
      style={{ transform: `translateX(${clip.start * zoom}px)`, width: Math.max(3, width), height }}
    >
      <span className="ed-clip-body">
        {!plain && <canvas ref={canvas} aria-hidden="true" style={{ height }} />}
        {clip.transition?.type !== 'none' && clip.transition?.duration > 0 && <span className="ed-clip-trans" style={{ width: Math.min(width, clip.transition.duration * zoom) }} aria-hidden="true" />}
        {!small && (
          <span className="ed-clip-name">
            {Icon && <Icon size={12} strokeWidth={2} aria-hidden="true" />}
            <span>{name}</span>
            {off && <EyeOff size={11} aria-hidden="true" />}
            {clip.speed !== 1 && <em><Gauge size={11} aria-hidden="true" />{clip.speed}×</em>}
            {clip.reverse && <Rewind size={11} aria-label="backwards" />}
            {clip.freeze > 0 && <Snowflake size={11} aria-label="still" />}
            {look && width > 150 && <em>{look}</em>}
          </span>
        )}
        {(clip.fadeIn > 0 || clip.fadeOut > 0) && !plain && (
          <svg className="ed-clip-fades" width={width} height={height} aria-hidden="true">
            {clip.fadeIn > 0 && <path d={`M0 0H${clip.fadeIn * zoom}L0 ${height}Z`} />}
            {clip.fadeOut > 0 && <path d={`M${width} 0H${width - clip.fadeOut * zoom}L${width} ${height}Z`} />}
          </svg>
        )}
        {marks.map((t) => <i key={t} className="ed-clip-key" style={{ left: t * zoom }} aria-hidden="true" />)}
      </span>
      {selected && !locked && (
        <>
          <i className="ed-trim" data-edge="start" data-small={small || undefined} aria-hidden="true" />
          <i className="ed-trim" data-edge="end" data-small={small || undefined} aria-hidden="true" />
          {!plain && !touch && width > 60 && (
            <>
              <i className="ed-fade" data-edge="in" style={{ left: Math.max(12, clip.fadeIn * zoom) }} aria-hidden="true" />
              <i className="ed-fade" data-edge="out" style={{ left: Math.min(width - 12, width - clip.fadeOut * zoom) }} aria-hidden="true" />
            </>
          )}
        </>
      )}
    </div>
  );
});
export default TimelineClip;
