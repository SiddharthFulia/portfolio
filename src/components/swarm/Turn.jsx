import { memo, useLayoutEffect, useRef, useState } from 'react';
import { FileText, RotateCcw, Waypoints } from 'lucide-react';
import { Button } from '../ui';
import Answer from './Answer';
import CopyBtn from './CopyBtn';
import { teamBusy, statusOf } from './RunStatus';
import { Team, ToolList, Work, WorkMore } from './SwarmView';
import { spinner } from './lib/busy';
import { duration, safeImage } from './lib/format';
import { isCalm, useLinger } from './lib/hooks';
import { loadTrace, runStore } from './state/runs';
import { askAgain, resend, takeBack } from './state/session';
import { useStore } from './state/tinyStore';

const LONG = 1200;
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

// Your message leaves the box you typed it in and lands in the conversation.
function useFlight(bubble, sending) {
  const flying = useRef(sending);
  useLayoutEffect(() => {
    const el = bubble.current;
    if (!flying.current || !el || isCalm()) return;
    flying.current = false;
    const from = el.closest('.sw-main')?.querySelector('.sw-composer')?.getBoundingClientRect();
    if (!from) return;
    const to = el.getBoundingClientRect();
    // Below the box already means the thread is about to scroll it into place.
    const dy = Math.max(24, Math.min(from.top + 8 - to.top, 620));
    const dx = Math.min(0, (from.left - to.left) * 0.5);
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(0.98)`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }],
      { duration: 420 + Math.min(180, dy * 0.4), easing: EASE },
    );
  }, [bubble]);
}

function Question({ message }) {
  const [all, setAll] = useState(false);
  const bubble = useRef(null);
  const { content, preview, imageUrl, docName, state, error } = message;
  const image = preview || safeImage(imageUrl);
  const long = content.length > LONG;
  useFlight(bubble, state === 'sending');
  return (
    <div className="sw-question">
      <div ref={bubble} className="sw-bubble" data-state={state || undefined}>
        {image && <img src={image} alt="Attached" className="sw-attached" />}
        {docName && docName.split(', ').map((name, i) => (
          <span key={i} className="sw-doc-tag"><FileText size={14} aria-hidden="true" /><span>{name}</span></span>
        ))}
        {content && <p>{long && !all ? `${content.slice(0, LONG).trimEnd()}…` : content}</p>}
        {long && <Button variant="subtle" size="small" className="sw-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : 'Show all'}</Button>}
      </div>
      {state === 'sending' && <p className="sw-sending">Sending</p>}
      {state === 'failed' && (
        <div className="sw-unsent" role="alert">
          <span>Not sent. {error}</span>
          <Button size="small" onClick={() => resend(message)}>Try again</Button>
          <Button size="small" variant="subtle" onClick={() => takeBack(message)}>Edit</Button>
        </div>
      )}
    </div>
  );
}

// The picture's own words hold its place until it has loaded.
function Picture({ url, prompt, fresh }) {
  const src = safeImage(url);
  const [shape, setShape] = useState(null);
  const [broken, setBroken] = useState(false);
  if (!src) return null;
  if (broken) {
    return (
      <p className="sw-picture-lost">
        The picture didn't load. <a href={src} target="_blank" rel="noopener noreferrer">Open it in a new tab</a>
      </p>
    );
  }
  return (
    <figure className="sw-picture" data-ready={shape ? '' : undefined} data-new={fresh || undefined}>
      <a href={src} target="_blank" rel="noopener noreferrer" title="Open full size" style={{ aspectRatio: shape || 1 }}>
        {prompt && !shape && <span className="sw-picture-words" aria-hidden="true">{prompt}</span>}
        <img
          src={src}
          alt={prompt || 'Made by the artist'}
          decoding="async"
          onLoad={(e) => setShape(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1)}
          onError={() => setBroken(true)}
        />
      </a>
      {prompt && <figcaption>{prompt}</figcaption>}
    </figure>
  );
}

const Page = () => (
  <svg className="sw-page" viewBox="0 0 30 38" width="30" height="38" aria-hidden="true">
    <path d="M4 1h15l10 10v23a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3Z" />
    <path d="M19 1v7a3 3 0 0 0 3 3h7M7 18h15M7 23.5h15M7 29h9" />
  </svg>
);
// A knot in the thread, to remember something by.
const Knot = () => (
  <svg className="sw-knot" viewBox="0 0 30 20" width="30" height="20" aria-hidden="true">
    <path d="M1 15c7 0 9-2 11-6s6-7 9-4-1 8-6 8-8-5-5-8 7 0 9 4 4 6 10 6" />
  </svg>
);

const Made = memo(function Made({ store, onOpenDocument, onOpenMemory }) {
  const documents = useStore(store, (v) => v.documents);
  const memories = useStore(store, (v) => v.memories);
  if (!documents.length && !memories.length) return null;
  return (
    <div className="sw-made">
      {documents.map((d) => (
        <Button key={d.docId} className="sw-doc-made" onClick={() => onOpenDocument(d.docId)}>
          <span className="sw-made-in">
            <Page />
            <span className="sw-made-text"><b>{d.title}</b><small>{d.action === 'created' ? 'New document' : 'Updated document'}</small></span>
          </span>
        </Button>
      ))}
      {memories.map((m) => (
        <Button key={m.memoryId} variant="subtle" className="sw-memory-made" onClick={onOpenMemory}>
          <span className="sw-made-in">
            <Knot />
            <span className="sw-made-text"><span>{m.text}</span><small>Remembered</small></span>
          </span>
        </Button>
      ))}
    </div>
  );
});

const FRIENDLY = {
  CAPACITY: "The free models are used up for now, so this one couldn't be answered. Try again in a little while.",
  QUEUE_TIMEOUT: 'It waited too long for a free agent. Try again when things are quieter.',
};

// The end of a run that has no answer, or half of one: the cord, broken or cut.
function Ending({ kind, children, onAgain, alert }) {
  return (
    <div className="sw-ending" data-kind={kind} role={alert ? 'alert' : undefined}>
      <svg viewBox={`0 0 ${kind === 'failed' ? 46 : 30} 18`} width={kind === 'failed' ? 46 : 30} height="18" aria-hidden="true">
        {kind === 'failed'
          ? <><path d="M0 9c4-6 8-6 12 0 2 3 4 4 6 3M0 9c4 6 8 6 12 0 2-3 3-5 7-6M12 9h6" /><path d="M46 9c-4-6-8-6-12 0-2 3-3 5-6 5M46 9c-4 6-8 6-12 0-2-3-4-4-6-4M34 9h-5" /></>
          : <><path d="M0 9c4-6 8-6 12 0s8 6 12 0M0 9c4 6 8 6 12 0s8-6 12 0" /><path d="M29 3v12" /></>}
      </svg>
      <p>{children}</p>
      {onAgain && <Button size="small" icon={<RotateCcw size={14} aria-hidden="true" />} onClick={onAgain}>Try again</Button>}
    </div>
  );
}

function Reply({ turn, live, behindAnother, isLast, onOpenDocument, onOpenMemory }) {
  const { user, reply, runId } = turn;
  const store = runStore(runId || 'none');
  const streamed = useStore(store, (v) => v.answer);
  const status = useStore(store, (v) => v.status);
  const problem = useStore(store, (v) => v.error);
  const trace = useStore(store, (v) => v.trace);
  const hasTeam = useStore(store, (v) => v.waves.length > 0);
  const busy = useStore(store, teamBusy);
  const more = useStore(store, (v) => statusOf(v, behindAnother) !== null);
  const ownTools = useStore(store, (v) => v.tools);
  const images = useStore(store, (v) => v.images);
  const known = useStore(store, (v) => v.seq > 0);   // we saw it happen, or loaded its trace

  const text = reply ? reply.content : streamed;
  const pictures = images.some((i) => i.url === reply?.imageUrl) || !reply?.imageUrl ? images : [...images, { url: reply.imageUrl, prompt: '' }];
  const failed = !live && !reply && (status === 'failed' || !known);
  const stopped = !live && status === 'stopped';
  const again = user && !user.state && (failed || stopped) ? () => askAgain(user) : null;

  // The cord is on stage until the answer begins, and again if a team starts later.
  const working = live && (!text || busy);
  const onStage = useLinger(working, 460);
  const [seenLive, setSeenLive] = useState(live);   // an old chat shows its answers without a show
  if (live && !seenLive) setSeenLive(true);
  const [intro] = useState(() => live && !!user?.localKey && !store.get().waves.length && !store.get().answer);

  return (
    <div className="sw-reply" data-new={seenLive || undefined} data-arriving={(onStage && !working) || undefined}>
      {hasTeam && !working && <Team runId={runId} live={live} elapsedMs={reply?.elapsedMs} startOpen={trace === 'ready'} />}
      {onStage && <Work key="work" runId={runId} behindAnother={behindAnother} intro={intro} leaving={!working} />}
      <div className="sw-answer">
        {text && <Answer text={text} live={live} />}
        {live && !working && more && <WorkMore runId={runId} behindAnother={behindAnother} />}
        {pictures.map((p) => <Picture key={p.url} {...p} fresh={seenLive} />)}
        {runId && <Made store={store} onOpenDocument={onOpenDocument} onOpenMemory={onOpenMemory} />}
        {failed && (
          <Ending kind="failed" alert={isLast} onAgain={again}>
            {problem ? FRIENDLY[problem.code] || problem.message : "This message didn't get an answer."}
          </Ending>
        )}
        {stopped && <Ending kind="stopped" onAgain={again}>You stopped this one.</Ending>}
        {trace === 'ready' && !hasTeam && (
          <div className="sw-alone">
            <p className="sw-quiet">One agent answered this by itself.</p>
            {ownTools.length > 0 && <ToolList tools={ownTools} />}
          </div>
        )}
        {trace === 'error' && <p className="sw-quiet" role="status">The steps behind this answer couldn't be loaded. They are kept for 30 days.</p>}
        {(live || text) && (
          <div className="sw-foot">
            {!live && (
              <>
                <CopyBtn size="small" variant="subtle" text={text} label="Copy" aria-label="Copy answer" />
                {reply && runId && !known && !hasTeam && trace !== 'ready' && (
                  <Button size="small" variant="subtle" icon={<Waypoints size={14} strokeWidth={1.75} aria-hidden="true" />} loading={spinner(trace === 'loading')} onClick={() => loadTrace(runId)}>How this was made</Button>
                )}
                {reply?.elapsedMs > 0 && !hasTeam && <span className="sw-time">{duration(reply.elapsedMs)}</span>}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// One question and its answer. Memoised: a word arriving in the live answer
// never renders the turns above it.
export default memo(function Turn({ user, reply, runId, active, behindAnother, isLast, onOpenDocument, onOpenMemory }) {
  const waiting = user?.state === 'sending' || user?.state === 'failed';
  return (
    <article className="sw-turn" data-live={active || isLast || undefined}>
      {user && <Question message={user} />}
      {!waiting && (
        <Reply
          turn={{ user, reply, runId }}
          live={active}
          behindAnother={behindAnother}
          isLast={isLast}
          onOpenDocument={onOpenDocument}
          onOpenMemory={onOpenMemory}
        />
      )}
    </article>
  );
});
