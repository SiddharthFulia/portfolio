import { memo, useState } from 'react';
import { Brain, CircleAlert, FileText, RotateCcw, Waypoints } from 'lucide-react';
import { Button } from '../ui';
import Answer from './Answer';
import CopyBtn from './CopyBtn';
import IconBtn from './IconBtn';
import RunStatus from './RunStatus';
import SwarmView, { ToolList } from './SwarmView';
import { duration, safeImage } from './lib/format';
import { loadTrace, runStore } from './state/runs';
import { askAgain, resend, takeBack } from './state/session';
import { useStore } from './state/tinyStore';

const LONG = 1200;

function Question({ message }) {
  const [all, setAll] = useState(false);
  const { content, preview, imageUrl, docName, state, error } = message;
  const image = preview || safeImage(imageUrl);
  const long = content.length > LONG;
  return (
    <div className="sw-question">
      <div className="sw-bubble">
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

function Picture({ url, prompt }) {
  const src = safeImage(url);
  if (!src) return null;
  return (
    <figure className="sw-picture">
      <a href={src} target="_blank" rel="noopener noreferrer" title="Open full size">
        <img src={src} alt={prompt || 'Made by the artist'} loading="lazy" decoding="async" />
      </a>
      {prompt && <figcaption>{prompt}</figcaption>}
    </figure>
  );
}

function Made({ store, onOpenDocument, onOpenMemory }) {
  const documents = useStore(store, (v) => v.documents);
  const memories = useStore(store, (v) => v.memories);
  if (!documents.length && !memories.length) return null;
  return (
    <div className="sw-made">
      {documents.map((d) => (
        <Button key={d.docId} className="sw-chip" icon={<FileText size={16} aria-hidden="true" />} onClick={() => onOpenDocument(d.docId)}>
          <span className="sw-chip-text"><small>{d.action === 'created' ? 'New document' : 'Updated document'}</small>{d.title}</span>
        </Button>
      ))}
      {memories.map((m) => (
        <Button key={m.memoryId} className="sw-chip" icon={<Brain size={16} aria-hidden="true" />} onClick={onOpenMemory}>
          <span className="sw-chip-text"><small>Remembered</small>{m.text}</span>
        </Button>
      ))}
    </div>
  );
}

const FRIENDLY = {
  CAPACITY: "The free models are used up for now, so this one couldn't be answered. Try again in a little while.",
  QUEUE_TIMEOUT: 'It waited too long for a free agent. Try again when things are quieter.',
};

function Reply({ turn, live, behindAnother, isLast, onOpenDocument, onOpenMemory }) {
  const { user, reply, runId } = turn;
  const store = runStore(runId || 'none');
  const streamed = useStore(store, (v) => v.answer);
  const status = useStore(store, (v) => v.status);
  const problem = useStore(store, (v) => v.error);
  const trace = useStore(store, (v) => v.trace);
  const hasTeam = useStore(store, (v) => v.waves.length > 0);
  const ownTools = useStore(store, (v) => v.tools);
  const images = useStore(store, (v) => v.images);
  const known = useStore(store, (v) => v.seq > 0);   // we saw it happen, or loaded its trace

  const text = reply ? reply.content : streamed;
  const pictures = images.some((i) => i.url === reply?.imageUrl) || !reply?.imageUrl ? images : [...images, { url: reply.imageUrl, prompt: '' }];
  const failed = !live && !reply && (status === 'failed' || !known);
  const again = user && !user.state && (failed || (!live && status === 'stopped'));

  return (
    <div className="sw-reply">
      {runId && <SwarmView runId={runId} live={live} elapsedMs={reply?.elapsedMs} startOpen={trace === 'ready'} />}
      <div className="sw-answer">
        {text && <Answer text={text} live={live} />}
        {live && <RunStatus runId={runId} behindAnother={behindAnother} />}
        {pictures.map((p) => <Picture key={p.url} {...p} />)}
        {runId && <Made store={store} onOpenDocument={onOpenDocument} onOpenMemory={onOpenMemory} />}
        {failed && (
          <div className="sw-problem" role={isLast ? 'alert' : undefined}>
            <CircleAlert size={18} aria-hidden="true" />
            <p>{problem ? FRIENDLY[problem.code] || problem.message : "This message didn't get an answer."}</p>
          </div>
        )}
        {!live && status === 'stopped' && <p className="sw-quiet">You stopped this one.</p>}
        {trace === 'ready' && !hasTeam && (
          <div className="sw-alone">
            <p className="sw-quiet">One agent answered this by itself.</p>
            {ownTools.length > 0 && <ToolList tools={ownTools} />}
          </div>
        )}
        {trace === 'error' && <p className="sw-quiet" role="status">The steps behind this answer couldn't be loaded. They are kept for 30 days.</p>}
        <div className="sw-foot" data-hidden={live || undefined}>
          {!live && (
            <>
              {text && <CopyBtn compact text={text} label="Copy answer" />}
              {again && <Button size="small" icon={<RotateCcw size={14} aria-hidden="true" />} onClick={() => askAgain(user)}>Try again</Button>}
              {reply && runId && !known && trace !== 'ready' && (
                <IconBtn label="How this was made" icon={Waypoints} size={16} loading={trace === 'loading'} onClick={() => loadTrace(runId)} />
              )}
              {reply?.elapsedMs > 0 && !hasTeam && <span className="sw-time">{duration(reply.elapsedMs)}</span>}
            </>
          )}
        </div>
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
