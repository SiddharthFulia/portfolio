// The /lab hero cluster: chunky lab objects that float together, get shoved by
// the pointer and fly apart when kicked. One shape per demo category; picking a
// category chip calls its shapes forward in that colour.
//
// Reduced motion, the low device tier, or no WebGL: a still picture instead.
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../ui';
import { afterPaint } from '../afterPaint';
import stillDark from './still-dark.webp';
import stillLight from './still-light.webp';
import './momentum.css';

const loadScene = () => import('./scene'); // brings three.js with it
const root = () => document.documentElement;
const readTheme = () => (root().dataset.theme === 'light' ? 'light' : 'dark');
const readCalm = () => root().dataset.tier === 'low' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Asked once, before the scene is built. The test context is given straight back.
let webgl = null;
const hasWebGL = () => {
  if (webgl === null) {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    webgl = !!gl;
  }
  return webgl;
};

// theme + "should this stay still", both live
function useRootState() {
  const [state, set] = useState(() => ({ theme: readTheme(), calm: readCalm() }));
  useEffect(() => {
    const read = () => set((s) => {
      const next = { theme: readTheme(), calm: readCalm() };
      return next.theme === s.theme && next.calm === s.calm ? s : next;
    });
    const watch = new MutationObserver(read);
    watch.observe(root(), { attributes: true, attributeFilter: ['data-theme', 'data-tier'] });
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', read);
    read();
    return () => { watch.disconnect(); mq.removeEventListener('change', read); };
  }, []);
  return state;
}

// 'var(--cat-eng)' -> '#22d3ee', which three.js can read
const resolveHue = (hue) => {
  const name = /var\((--[\w-]+)\)/.exec(hue)?.[1];
  return name ? getComputedStyle(root()).getPropertyValue(name).trim() : hue;
};

export default function LabCluster({ focusIndex = -1, focusHue, className = '' }) {
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  // Fetched while the page is still rendering, so it is there once the text has painted.
  useState(() => { if (!readCalm()) loadScene().catch(() => {}); });
  const { theme, calm } = useRootState();
  const still = calm || failed;
  const latest = useRef({});
  latest.current = { theme, focus: focusIndex < 0 ? null : { kind: focusIndex, hue: focusHue } };

  const applyFocus = () => {
    const { focus } = latest.current;
    sceneRef.current?.setFocus(focus && { kind: focus.kind, hue: resolveHue(focus.hue) });
  };

  useEffect(() => {
    if (still) return undefined;
    const stage = stageRef.current, host = hostRef.current;
    const abort = new AbortController();
    let onScreen = false, resizer = null, asked = false, cancel = () => {};
    const fail = () => { if (!abort.signal.aborted) setFailed(true); };

    const load = async () => {
      if (abort.signal.aborted) return;
      if (!hasWebGL()) { fail(); return; }
      try {
        const { createScene } = await loadScene();
        if (abort.signal.aborted) return;
        const scene = await createScene({
          host, stage, theme: latest.current.theme, signal: abort.signal, onLost: fail,
          small: stage.clientWidth < 400,
          onAccent: (hue) => stage.style.setProperty('--cluster-hue', hue),
        });
        if (!scene) return;
        sceneRef.current = scene;
        scene.setTheme(latest.current.theme);
        if (latest.current.focus) applyFocus();
        resizer = new ResizeObserver(scene.resize);
        resizer.observe(stage);
        scene.setVisible(onScreen);
        setReady(true);
      } catch { fail(); }
    };

    // built once the stage is on screen and the page has painted
    const seen = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      sceneRef.current?.setVisible(onScreen);
      if (onScreen && !asked) { asked = true; cancel = afterPaint(load); }
    });
    seen.observe(stage);

    return () => {
      abort.abort();
      cancel();
      seen.disconnect();
      resizer?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  useEffect(() => { sceneRef.current?.setTheme(theme); }, [theme]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(applyFocus, [focusIndex, focusHue]);

  const move = (e) => {
    const over = sceneRef.current?.move(e.clientX, e.clientY);
    e.currentTarget.style.cursor = over ? 'pointer' : '';
  };
  const leave = () => sceneRef.current?.leave();
  // A mouse kicks on press. A finger kicks on a finished tap, so scrolling never does.
  const press = (e) => { if (e.pointerType === 'mouse' && e.button === 0) sceneRef.current?.kick(e.clientX, e.clientY); };
  const tap = (e) => {
    if (e.nativeEvent.pointerType === 'mouse') return;
    sceneRef.current?.kick(e.clientX, e.clientY);
    leave();
  };

  return (
    <div ref={stageRef} className={`lab-cluster ${className}`} data-ready={ready || undefined}>
      <div className='lab-cluster__glow' aria-hidden />
      {still
        ? <img className='lab-cluster__still' src={theme === 'light' ? stillLight : stillDark} alt='' width='760' height='680' decoding='async' />
        : (
          <>
            <div ref={hostRef} className='lab-cluster__canvas' aria-hidden />
            <div
              className='lab-cluster__hit'
              aria-hidden
              onPointerMove={move}
              onPointerLeave={leave}
              onPointerUp={(e) => { if (e.pointerType !== 'mouse') leave(); }}
              onPointerCancel={leave}
              onPointerDown={press}
              onClick={tap}
            />
            <Button variant='subtle' className='lab-cluster__kick' onClick={() => sceneRef.current?.kick()}>
              Kick the shapes
            </Button>
          </>
        )}
    </div>
  );
}
