import { Button } from '../ui';
import { toLocalTime, useNow } from './lib/clock';
import { countdown, duration, plural } from './lib/format';
import { reconnectRun, runStore } from './state/runs';
import { useStore } from './state/tinyStore';

const unfinished = (a) => a.status === 'running' || a.status === 'waiting';
/** Specialists are still on it. */
export const teamBusy = (v) => v.waves.length > 0 && Object.values(v.agents).some(unfinished);

// The one thing worth saying about a run right now, or null while the answer
// itself shows that things are moving. A string, so it only renders on change.
export function statusOf(v, behindAnother) {
  if (v.connection === 'lost') return 'Connection lost. Trying again';
  if (v.stopping) return 'Stopping';
  if (v.status === 'queued') {
    if (behindAnother) return 'Starts after the answer above';
    return v.position > 1 ? `${v.position - 1} ahead of you` : "You're next";
  }
  if (v.status === 'waiting') return 'All the models are busy. It continues by itself';
  const agents = Object.values(v.agents);
  const busy = agents.filter(unfinished).length;
  if (busy) return busy === agents.length ? `${plural(busy, 'specialist')} working` : `${busy} of ${agents.length} specialists still working`;
  const tool = v.tools.find((t) => t.state === 'running');
  if (tool) return tool.label;
  if (v.answer) return null;
  return agents.length ? 'Putting the answer together' : 'Thinking';
}

export function Elapsed({ from }) {
  const now = useNow(!!from);
  return from ? <span className="sw-time">{duration(now - toLocalTime(from))}</span> : null;
}

function RetryCountdown({ at }) {
  const now = useNow();
  const left = toLocalTime(at) - now;
  return left > 0 ? <span className="sw-time">{countdown(left)}</span> : null;
}

/** What the lead is doing, beside the end of its cord. */
export default function RunStatus({ runId, behindAnother }) {
  const store = runStore(runId);
  const text = useStore(store, (v) => statusOf(v, behindAnother));
  const lost = useStore(store, (v) => v.connection === 'lost');
  const retryAt = useStore(store, (v) => (v.status === 'waiting' ? v.retryAt : null));
  const startedAt = useStore(store, (v) => (v.status === 'running' ? v.startedAt : null));
  if (!text) return null;
  return (
    <div className="sw-status">
      <span key={text} className="sw-status-text">{text}</span>
      {retryAt ? <RetryCountdown at={retryAt} /> : <Elapsed from={startedAt} />}
      {lost && <Button size="small" onClick={() => reconnectRun(runId)}>Try now</Button>}
    </div>
  );
}

// Said by screen readers: changes of phase only, never the answer word by word.
export function RunAnnouncer({ runId }) {
  const store = runStore(runId || 'none');
  const text = useStore(store, (v) => {
    if (!runId) return '';
    if (v.status === 'done') return 'The answer is ready.';
    if (v.status === 'failed') return 'The answer failed.';
    if (v.status === 'stopped') return 'Stopped.';
    return statusOf(v, false) || 'Writing the answer.';
  });
  return <div className="sr-only" role="status" aria-live="polite">{text}</div>;
}
