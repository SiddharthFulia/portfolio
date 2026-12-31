import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { Button } from '../ui';
import Turn from './Turn';
import { RunAnnouncer } from './RunStatus';
import { useStickToEnd } from './lib/hooks';
import { buildTurns } from './state/turns';

const PAGE = 8;   // turns added at a time while scrolling up

export default function Thread({ thread, onOpenDocument, onOpenMemory }) {
  const { scroller, content, away, toEnd } = useStickToEnd(`${thread.id}:${thread.status}`);
  const turns = useMemo(() => buildTurns(thread.messages, thread.runs), [thread.messages, thread.runs]);

  // Long chats open at the end with a few turns; older ones join on the way up.
  const [shown, setShown] = useState(PAGE);
  const [forThread, setForThread] = useState(thread.id);
  if (forThread !== thread.id) { setForThread(thread.id); setShown(PAGE); }
  const visible = turns.slice(-shown);
  const more = turns.length > shown;

  const top = useRef(null);
  const heightBefore = useRef(0);
  useEffect(() => {
    if (!more) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (!entries.at(-1).isIntersecting) return;
      heightBefore.current = scroller.current.scrollHeight;
      setShown((n) => n + PAGE);
    }, { root: scroller.current, rootMargin: '900px 0px 0px 0px' });
    io.observe(top.current);
    return () => io.disconnect();
  }, [more, shown, scroller]);
  useLayoutEffect(() => {
    // Safari has no scroll anchoring, so hold the place by hand.
    if (!heightBefore.current || CSS.supports('overflow-anchor: auto')) return;
    scroller.current.scrollTop += scroller.current.scrollHeight - heightBefore.current;
    heightBefore.current = 0;
  }, [shown, scroller]);

  // Your own message always brings you back to the end.
  const last = turns[turns.length - 1];
  const sending = last?.user?.state === 'sending' ? last.key : null;
  useEffect(() => { if (sending) toEnd(); }, [sending, toEnd]);

  const firstActive = turns.find((t) => t.active);
  const [followed, setFollowed] = useState(null);
  if (firstActive && firstActive.runId !== followed) setFollowed(firstActive.runId);

  return (
    <div className="sw-thread">
      <div ref={scroller} className="sw-scroll show-scrollbar" data-lenis-prevent role="log" aria-live="off" aria-label="Messages" tabIndex={0}>
        <div ref={content} className="sw-column">
          {more && <div ref={top} className="sw-older" aria-hidden="true" />}
          {visible.map((t) => (
            <Turn
              key={t.key}
              user={t.user}
              reply={t.reply}
              runId={t.runId}
              active={t.active}
              behindAnother={t.active && t !== firstActive}
              isLast={t === last}
              onOpenDocument={onOpenDocument}
              onOpenMemory={onOpenMemory}
            />
          ))}
        </div>
      </div>
      <RunAnnouncer runId={followed} />
      <div className="sw-jump" data-show={away || undefined}>
        <Button icon={<ArrowDown size={16} aria-hidden="true" />} onClick={() => toEnd()} tabIndex={away ? 0 : -1} aria-hidden={!away}>Jump to latest</Button>
      </div>
    </div>
  );
}
