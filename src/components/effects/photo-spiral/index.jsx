// PhotoSpiral: a hole in the home page, tiled with pictures of everything built
// here. The rows wind down into it as a spiral. Scrolling tips you over the
// edge, through the turning tube and out at "Selected work".
//
// Only this placeholder, exactly as high as the real thing, is part of the home
// page's own code. The rest waits for the visitor's first scroll, however close
// to the top the section is, so that nobody loads it just by landing here.
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { PLACE, isCalm } from './calm';

const Spiral = lazy(() => import('./Spiral').catch(() => ({ default: () => null })));
// Back from a picture's page. Opening the site anew in the same tab is no return.
try { if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') sessionStorage.removeItem(PLACE); } catch { /* storage is off */ }
const isReturn = (kind, key) => { try { return kind === 'POP' && JSON.parse(sessionStorage.getItem(PLACE))?.key === key; } catch { return false; } };

export default function PhotoSpiral() {
  const { key } = useLocation(), kind = useNavigationType();
  const [wanted, setWanted] = useState(() => isReturn(kind, key)), [calm] = useState(isCalm);
  const room = useRef(null);

  useEffect(() => {
    if (wanted) return undefined;
    const quit = new AbortController();
    const go = () => {
      quit.abort();
      // Its pictures come along at once, at low priority: a fast scroll gets here in no time.
      if (!calm) import('./engine').then((m) => m.warm()).catch(() => {});
      setWanted(true);
    };
    // The wheel and the finger too: they can move something else on the page first.
    // Being put back at the top after a change of page is not a scroll.
    for (const type of ['wheel', 'touchmove', 'scroll']) {
      window.addEventListener(type, () => { if (type !== 'scroll' || window.scrollY > 0) go(); }, { passive: true, signal: quit.signal });
    }
    // On a very tall window it is in view without any scroll.
    const seen = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) go(); });
    seen.observe(room.current);
    quit.signal.addEventListener('abort', () => seen.disconnect());
    return () => quit.abort();
  }, [wanted, calm]);

  // marginBottom: the stylesheet can arrive before the code. Its negative margin
  // is for the real track; on this one the page below would jump up and back.
  const empty = (
    <>
      <div ref={room} className="ps-track" style={{ height: calm ? '100vh' : 'calc(200vh + var(--nav-bottom) + 1.5rem)', marginBottom: 0 }} />
      <div className="ps-end" />
    </>
  );
  return wanted ? <Suspense fallback={empty}><Spiral /></Suspense> : empty;
}
