// PhotoSpiral: a hole in the home page, tiled with pictures of everything built
// here. The rows wind down into it as a spiral. Scrolling tips you over the
// edge, through the turning tube and out at "Selected work".
//
// Only this placeholder, exactly as high as the real thing, is part of the home
// page's own code. The rest is fetched when the section comes near (or right
// away for somebody coming back from one of its pictures).
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { PLACE, isCalm } from './calm';

const Spiral = lazy(() => import('./Spiral').catch(() => ({ default: () => null })));
const returning = () => { try { return !!sessionStorage.getItem(PLACE); } catch { return false; } };

export default function PhotoSpiral() {
  const [near, setNear] = useState(returning), [calm] = useState(isCalm);
  const room = useRef(null);

  useEffect(() => {
    if (near) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      if (!calm) import('./engine').catch(() => {}); // side by side, not one after the other
      setNear(true);
    }, { rootMargin: '75% 0px' });
    io.observe(room.current);
    return () => io.disconnect();
  }, [near, calm]);

  const empty = <div ref={room} className="ps-track" style={{ height: calm ? '100vh' : '290vh' }} />;
  return near ? <Suspense fallback={empty}><Spiral /></Suspense> : empty;
}
