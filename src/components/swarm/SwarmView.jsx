import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, LoaderCircle, Minus, X } from 'lucide-react';
import { Button } from '../ui';
import Answer from './Answer';
import Cord from './cord/Cord';
import RunGlyph, { lanesOf } from './cord/RunGlyph';
import RunStatus, { Elapsed } from './RunStatus';
import { duration, gist, hostOf, plural, safeLink } from './lib/format';
import { specialist, strandHues } from './specialists';
import { loadTrace, runStore } from './state/runs';
import { useStore } from './state/tinyStore';

const MARK = { done: Check, failed: X, stopped: Minus };
const STATE_TEXT = { waiting: 'Starting', running: 'Working', done: 'Done', failed: "Couldn't finish", stopped: 'Stopped' };

// One line: what an agent is doing right now, and afterwards what it found.
function doing(agent) {
  if (agent.status === 'done') return gist(agent.output) || STATE_TEXT.done;
  if (agent.status !== 'running') return STATE_TEXT[agent.status];
  const call = [...agent.tools].reverse().find((t) => t.state === 'running');
  return call ? call.label : agent.tools.length ? 'Reading the results' : 'Thinking';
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

// One specialist and its strand. The canvas draws on `.sw-string`; the row
// itself is an ordinary button that opens what the specialist did.
function Strand({ store, id, index, hue }) {
  const agent = useStore(store, (s) => s.agents[id]);
  const [open, setOpen] = useState(false);
  const detailId = useId();
  if (!agent) return null;
  const Mark = MARK[agent.status];
  const Icon = specialist(agent.specialist).icon;
  const now = doing(agent);
  return (
    <li className="sw-strand" data-state={agent.status} style={{ '--h': hue, '--i': index }}>
      <Button variant="subtle" block className="sw-strand-btn" aria-expanded={open} aria-controls={open ? detailId : undefined} onClick={() => setOpen(!open)}>
        <span className="sw-strand-in">
          <span className="sw-strand-who"><Icon size={15} strokeWidth={1.75} aria-hidden="true" /><b>{agent.name}</b></span>
          <span className="sw-strand-task">{agent.title || agent.goal}</span>
          <span className="sw-strand-end">
            {agent.status === 'running' ? <Elapsed from={agent.startedAt} />
              : agent.ms != null && <span className="sw-time">{duration(agent.ms)}</span>}
            {Mark && <Mark size={14} strokeWidth={2.25} role="img" aria-label={STATE_TEXT[agent.status]} className="sw-mark" />}
          </span>
          <span className="sw-string" data-agent={id} aria-hidden="true" />
          <span key={now} className="sw-strand-doing">{now}</span>
        </span>
      </Button>
      {open && <AgentDetail agent={agent} id={detailId} />}
    </li>
  );
}

const useHues = (store) => {
  const waves = useStore(store, (s) => s.waves);
  // A specialist's kind never changes once its wave has started.
  return useMemo(() => strandHues(waves, store.get().agents), [waves, store]);
};

const Waves = ({ store, waves, hues }) => waves.map((w) => (
  <ul key={w.wave} className="sw-wave">
    {w.ids.map((id, i) => <Strand key={id} store={store} id={id} index={i} hue={hues.get(id)} />)}
  </ul>
));

/**
 * An answer being worked on: the cord, the specialists on it, and what the lead
 * is doing. `leaving` winds it all back in while the answer begins below.
 */
export function Work({ runId, behindAnother, intro, leaving }) {
  const store = runStore(runId);
  const waves = useStore(store, (s) => s.waves);
  const hues = useHues(store);
  return (
    <div className="sw-work" data-leaving={leaving || undefined} aria-hidden={leaving || undefined} inert={leaving ? '' : undefined}>
      <Waves store={store} waves={waves} hues={hues} />
      <RunStatus runId={runId} behindAnother={behindAnother} />
      <Cord store={store} hues={hues} intro={intro} reel={leaving} />
    </div>
  );
}

const NONE = new Map();
/** The same, small, below text that is already there: the lead looks something up. */
export function WorkMore({ runId, behindAnother }) {
  return (
    <div className="sw-work" data-tail>
      <RunStatus runId={runId} behindAnother={behindAnother} />
      <Cord store={runStore(runId)} hues={NONE} kind="tail" />
    </div>
  );
}

/** Who worked on an answer: a small drawing of the run and one line. Opens into the whole thing. */
export function Team({ runId, live, elapsedMs, startOpen = false }) {
  const store = runStore(runId);
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  const waves = useStore(store, (s) => s.waves);
  const agents = useStore(store, (s) => s.agents);
  const tools = useStore(store, (s) => s.tools);
  const usage = useStore(store, (s) => s.usage);
  const hues = useHues(store);
  const team = useMemo(() => waves.flatMap((w) => w.ids.map((x) => agents[x])).filter(Boolean), [waves, agents]);
  const lanes = useMemo(() => lanesOf(team, hues), [team, hues]);
  const failed = team.filter((a) => a.status === 'failed').length;
  const ms = live ? null : usage?.ms ?? elapsedMs;

  // Asked for from the foot of a long answer: go to where it opened.
  const box = useRef(null);
  useLayoutEffect(() => {
    if (!startOpen || !box.current) return;
    box.current.scrollIntoView({ block: 'start' });
    box.current.querySelector('button').focus({ preventScroll: true });
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- only when it appears already open

  const toggle = () => {
    if (!open && store.get().trace === 'summary') loadTrace(runId);
    setOpen(!open);
  };

  if (!team.length) return null;
  return (
    <div ref={box} className="sw-team">
      <Button variant="subtle" className="sw-summary" aria-expanded={open} aria-controls={open ? id : undefined} onClick={toggle}>
        <span className="sw-summary-in">
          <RunGlyph lanes={lanes} />
          <span>
            {plural(team.length, 'specialist')} worked on this{ms ? ` for ${duration(ms)}` : ''}
            {failed > 0 && `, ${failed} couldn't finish`}
          </span>
          <ChevronDown size={16} aria-hidden="true" className="sw-chevron" />
        </span>
      </Button>
      {open && (
        <div id={id} className="sw-work" data-still>
          <Waves store={store} waves={waves} hues={hues} />
          {tools.length > 0 && (
            <div className="sw-lead-tools">
              <p>The lead agent did this itself</p>
              <ToolList tools={tools} />
            </div>
          )}
          <Cord store={store} hues={hues} kind="still" />
        </div>
      )}
    </div>
  );
}
