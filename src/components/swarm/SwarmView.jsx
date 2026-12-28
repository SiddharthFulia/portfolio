import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, LoaderCircle, Minus, X } from 'lucide-react';
import { Button } from '../ui';
import Answer from './Answer';
import Lanes, { lanesOf } from './Lanes';
import { toLocalTime, useNow } from './lib/clock';
import { duration, hostOf, plural, safeLink } from './lib/format';
import { isCalm } from './lib/hooks';
import { specialist } from './specialists';
import { runStore } from './state/runs';
import { useStore } from './state/tinyStore';

export function Elapsed({ from }) {
  const now = useNow(!!from);
  return from ? <span className="sw-time">{duration(now - toLocalTime(from))}</span> : null;
}

const MARK = { done: Check, failed: X, stopped: Minus };

function Badge({ agent }) {
  const { icon: Icon, hue } = specialist(agent.specialist);
  return <span className="sw-badge" style={{ '--h': hue }}><Icon size={15} strokeWidth={1.75} aria-hidden="true" /></span>;
}

const STATE_TEXT = { waiting: 'Starting', running: 'Working', done: 'Done', failed: "Couldn't finish", stopped: 'Stopped' };

// What an agent is doing right now, in one line.
function doing(agent) {
  if (agent.status !== 'running') return STATE_TEXT[agent.status];
  const call = agent.tools.findLast ? agent.tools.findLast((t) => t.state === 'running') : [...agent.tools].reverse().find((t) => t.state === 'running');
  return call ? call.label : agent.tools.length ? 'Reading the results' : 'Thinking';
}

function LiveCard({ store, id, index, picked, onPick, detailId }) {
  const agent = useStore(store, (s) => s.agents[id]);
  if (!agent) return null;
  const Mark = MARK[agent.status];
  return (
    <Button
      variant="subtle"
      block
      className="sw-card"
      data-state={agent.status}
      aria-expanded={picked}
      aria-controls={picked ? detailId : undefined}
      style={{ '--h': specialist(agent.specialist).hue, '--i': index }}
      onClick={() => onPick(picked ? null : id)}
    >
      <span className="sw-card-in">
        <Badge agent={agent} />
        <span className="sw-card-name">{agent.name}</span>
        <span className="sw-card-end">
          {agent.status === 'running' ? <Elapsed from={agent.startedAt} />
            : agent.ms != null && <span className="sw-time">{duration(agent.ms)}</span>}
          {Mark && <Mark size={14} strokeWidth={2.25} aria-hidden="true" className="sw-mark" />}
        </span>
        <span className="sw-card-title">{agent.title || agent.goal}</span>
        <span className="sw-card-doing">{doing(agent)}</span>
        <span className="sw-card-bar" aria-hidden="true"><i /></span>
      </span>
    </Button>
  );
}

const TOOL_MARK = { running: LoaderCircle, done: Check, failed: X };

export function ToolList({ tools }) {
  return (
    <ul className="sw-tools">
      {tools.map((t) => {
        const Icon = TOOL_MARK[t.state] || Check;
        const links = (t.links || []).map((l) => ({ ...l, url: safeLink(l.url) })).filter((l) => l.url);
        return (
          <li key={t.callId} data-state={t.state}>
            <Icon size={13} strokeWidth={2.25} aria-hidden="true" className={t.state === 'running' ? 'sw-spin' : ''} />
            <span>
              {t.label}
              {t.state === 'failed' && <span className="sr-only"> (failed)</span>}
              {t.detail && <span className="sw-tool-detail">{t.detail}</span>}
              {links.length > 0 && (
                <span className="sw-links">
                  {links.map((l) => (
                    <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow" title={l.url}>
                      <span>{l.title || l.url}</span> <small>{hostOf(l.url)}</small>
                    </a>
                  ))}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function AgentDetail({ agent, id }) {
  return (
    <div className="sw-detail" id={id}>
      {agent.goal && agent.goal !== agent.title && <p className="sw-goal">{agent.goal}</p>}
      {agent.tools.length > 0 && <ToolList tools={agent.tools} />}
      {agent.output ? <Answer text={agent.output} />
        : <p className="sw-quiet">{agent.status === 'running' || agent.status === 'waiting' ? 'The result shows here when it finishes.' : 'It left no written result.'}</p>}
    </div>
  );
}

function LiveWave({ store, wave, earlier }) {
  const [picked, setPicked] = useState(null);
  const detailId = useId();
  const agent = useStore(store, (s) => (picked ? s.agents[picked] : null));
  return (
    <div className="sw-wave" data-earlier={earlier || undefined}>
      <div className="sw-cards" data-count={wave.ids.length}>
        {wave.ids.map((id, i) => (
          <LiveCard key={id} store={store} id={id} index={i} picked={picked === id} onPick={setPicked} detailId={detailId} />
        ))}
      </div>
      {agent && <AgentDetail agent={agent} id={detailId} />}
    </div>
  );
}

function FinishedRow({ agent, lane }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const Mark = MARK[agent.status] || Check;
  return (
    <li>
      <Button variant="subtle" block className="sw-row" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} data-state={agent.status}>
        <span className="sw-row-in">
          <Badge agent={agent} />
          <span className="sw-row-text"><b>{agent.name}</b> <span>{agent.title || agent.goal}</span></span>
          <span className="sw-row-lane" aria-hidden="true">
            <i style={{ '--h': specialist(agent.specialist).hue, left: `${Math.min(97, lane.from * 100)}%`, width: `${Math.max(3, (lane.to - lane.from) * 100)}%` }} />
          </span>
          <span className="sw-time">{agent.ms != null ? duration(agent.ms) : ''}</span>
          <Mark size={14} strokeWidth={2.25} className="sw-mark" aria-label={STATE_TEXT[agent.status]} />
          <ChevronDown size={16} aria-hidden="true" className="sw-chevron" />
        </span>
      </Button>
      {open && <AgentDetail agent={agent} id={id} />}
    </li>
  );
}

function Finished({ store, elapsedMs, startOpen }) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  const waves = useStore(store, (s) => s.waves);
  const agents = useStore(store, (s) => s.agents);
  const tools = useStore(store, (s) => s.tools);
  const usage = useStore(store, (s) => s.usage);
  const team = useMemo(() => waves.flatMap((w) => w.ids.map((x) => agents[x])).filter(Boolean), [waves, agents]);
  const lanes = useMemo(() => lanesOf(team), [team]);
  const failed = team.filter((a) => a.status === 'failed').length;
  const ms = usage?.ms ?? elapsedMs;
  return (
    <div className="sw-finished">
      <Button variant="subtle" className="sw-summary" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <span className="sw-summary-in">
          <Lanes lanes={lanes} />
          <span>
            {plural(team.length, 'specialist')}{ms != null && <> · {duration(ms)}</>}
            {failed > 0 && <> · {failed} couldn't finish</>}
          </span>
          <ChevronDown size={16} aria-hidden="true" className="sw-chevron" />
        </span>
      </Button>
      {open && (
        <div id={id} className="sw-team">
          <ul>{team.map((a, i) => <FinishedRow key={a.id} agent={a} lane={lanes[i]} />)}</ul>
          {tools.length > 0 && (
            <div className="sw-lead-tools">
              <p>The lead agent also did this itself</p>
              <ToolList tools={tools} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * The specialists of one answer: cards while they work, one line afterwards.
 * Renders nothing when the lead answered alone.
 */
export default function SwarmView({ runId, live, elapsedMs, startOpen = false }) {
  const store = runStore(runId);
  const waves = useStore(store, (s) => s.waves);
  const box = useRef(null);
  const was = useRef({ live, top: 0 });

  // Cards fold into one line when the answer is done. What follows them glides
  // to its new place instead of jumping. (The DOM still has the old layout here.)
  const following = () => box.current?.nextElementSibling;
  if (was.current.live && !live && box.current) was.current.top = following()?.getBoundingClientRect().top ?? 0;
  useLayoutEffect(() => {
    const folded = was.current.live && !live;
    was.current.live = live;
    const el = following();
    if (!folded || !el || isCalm()) return;
    const shift = was.current.top - el.getBoundingClientRect().top;
    if (Math.abs(shift) > 2) el.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }, [live]);

  if (!waves.length) return null;
  return (
    <div ref={box} className="sw-swarm">
      {live
        ? waves.map((w, i) => <LiveWave key={w.wave} store={store} wave={w} earlier={i < waves.length - 1} />)
        : <Finished store={store} elapsedMs={elapsedMs} startOpen={startOpen} />}
    </div>
  );
}
