import { Button } from '../ui';
import { InlineThinkOrb } from '../loaders/ThinkOrb';
import { toLocalTime, useNow } from './lib/clock';
import { countdown, plural } from './lib/format';
import { reconnectRun, runStore } from './state/runs';
import { useStore } from './state/tinyStore';
import { Elapsed } from './SwarmView';

const unfinished = (a) => a.status === 'running' || a.status === 'waiting';

// The one thing worth saying about a run right now, or null while the answer
// itself shows that things are moving. A string, so it only renders on change.
function statusOf(v, behindAnother) {
  if (v.connection === 'lost') return 'connecting|Connection lost. Trying again';
  if (v.stopping) return 'breathing|Stopping';
  if (v.status === 'queued') {
    if (behindAnother) return 'breathing|Starts after the answer above';
    return `breathing|${v.position > 1 ? `${v.position - 1} ahead of you` : "You're next"}`;
  }
  if (v.status === 'waiting') return 'breathing|All the models are busy. It continues by itself';
  const agents = Object.values(v.agents);
  const busy = agents.filter(unfinished).length;
  if (busy) return `weaving|${busy === agents.length ? `${plural(busy, 'specialist')} working` : `${busy} of ${agents.length} specialists still working`}`;
  const tool = v.tools.find((t) => t.state === 'running');
  if (tool) return `searching|${tool.label}`;
  if (v.answer) return null;
  return agents.length ? 'composing|Putting the answer together' : 'solving|Thinking';
}

function RetryCountdown({ at }) {
  const now = useNow();
  const left = toLocalTime(at) - now;
  return left > 0 ? <span className="sw-time">{countdown(left)}</span> : null;
}

export default function RunStatus({ runId, behindAnother }) {
  const store = runStore(runId);
  const status = useStore(store, (v) => statusOf(v, behindAnother));
  const retryAt = useStore(store, (v) => (v.status === 'waiting' ? v.retryAt : null));
  const startedAt = useStore(store, (v) => (v.status === 'running' ? v.startedAt : null));
  if (!status) return null;
  const [orb, text] = status.split('|');
  return (
    <div className="sw-status">
      <InlineThinkOrb state={orb} aria-label="" />
      <span key={text} className="sw-status-text">{text}</span>
      {retryAt ? <RetryCountdown at={retryAt} /> : <Elapsed from={startedAt} />}
      {orb === 'connecting' && <Button size="small" variant="subtle" onClick={() => reconnectRun(runId)}>Try now</Button>}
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
    const status = statusOf(v, false);
    return status ? status.split('|')[1] : 'Writing the answer.';
  });
  return <div className="sr-only" role="status" aria-live="polite">{text}</div>;
}
