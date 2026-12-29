// SilkHero: the top of a page as a sheet of silk that hangs from the bar above
// it. It comes down on landing, takes the heading over, moves in a light breeze
// and gives way to the pointer or a finger.
//
// The page stays plain HTML above the canvas: the h1 is there first and remains,
// only its colour goes once the silk wears the same words. Reduced motion, slow
// devices and browsers without WebGL2 get a still picture of the silk.
import { useEffect, useRef, useState } from 'react';
import { afterPaint } from '../afterPaint';
import { isCalm, useCalm } from '../calm';
import './silk.css';

// Fetched together with the page, so the silk is ready about when the page is.
const engine = isCalm() ? null : import('./engine');
engine?.catch(() => {}); // handled where it is used

export default function SilkHero({ children }) {
  const hero = useRef(null), sheet = useRef(null);
  const [failed, setFailed] = useState(false);
  const still = useCalm() || failed;

  useEffect(() => {
    if (still) return undefined;
    let gone = false, takeDown = null;
    const giveUp = () => { if (!gone) setFailed(true); };
    const cancel = afterPaint(async () => {
      try {
        const { hangSilk } = await (engine || import('./engine'));
        if (gone) return;
        takeDown = await hangSilk(sheet.current, hero.current, { onLost: giveUp, gone: () => gone });
        if (gone) takeDown?.(); else if (!takeDown) giveUp();
      } catch { giveUp(); }
    });
    return () => { gone = true; cancel(); takeDown?.(); };
  }, [still]);

  return (
    <header ref={hero} className="silk page-top">
      <div ref={sheet} aria-hidden data-still={still || undefined} className="silk-sheet" />
      <div className="relative mx-auto max-w-container px-4 sm:px-6">{children}</div>
    </header>
  );
}
