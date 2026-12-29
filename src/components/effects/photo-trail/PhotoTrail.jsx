// PhotoTrail: pictures fall along the pointer's way behind a heading, spring
// flat, then sink and fade. On landing the trail draws itself once; on touch a
// sideways drag or a tap drops them. Give it at most ten small pictures.
//
//   <PhotoTrail pictures={['/a.webp', …]}><h1>…</h1><p>…</p></PhotoTrail>
//
// They lie in the nearest positioned ancestor, from its top edge to just under
// the words, and never take a click. Reduced motion and slow devices get a few
// of them lying still beside the words.
import { useEffect, useRef, useState } from 'react';
import { afterPaint } from '../afterPaint';
import { useCalm } from '../calm';
import { layTrail } from './trail';
import './photo-trail.css';

export default function PhotoTrail({ pictures, children }) {
  const sheet = useRef(null), words = useRef(null);
  const [painted, setPainted] = useState(false);
  const calm = useCalm();

  useEffect(() => afterPaint(() => setPainted(true)), []); // the page comes first, the pictures after it
  useEffect(() => (painted && !calm ? layTrail(sheet.current, words.current) : undefined), [painted, calm]);

  return (
    <>
      <div ref={sheet} aria-hidden data-still={calm || undefined} className="trail-sheet">
        {painted && pictures.map((src) => <img key={src} src={src} alt="" decoding="async" draggable={false} />)}
      </div>
      <div ref={words} className="trail-words">{children}</div>
    </>
  );
}
