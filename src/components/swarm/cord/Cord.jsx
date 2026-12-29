import { useLayoutEffect, useRef } from 'react';
import { createCord } from './scene';

/** Goes inside a positioned box and draws over it. See scene.js. */
export default function Cord({ store, hues, kind = 'live', intro = false, reel = false }) {
  const canvas = useRef(null);
  const scene = useRef(null);
  const latest = useRef(hues);
  latest.current = hues;
  useLayoutEffect(() => {
    scene.current = createCord(canvas.current, { store, hues: () => latest.current, kind, intro });
    return () => scene.current.destroy();
  }, [store, kind]);   // eslint-disable-line react-hooks/exhaustive-deps -- `intro` only counts at the start
  useLayoutEffect(() => { if (reel) scene.current.reel(); }, [reel]);
  return <canvas ref={canvas} className="sw-cord" data-kind={kind} aria-hidden="true" />;
}
