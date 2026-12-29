// Turns the event log of one run into what the screen shows. Pure: the live
// stream and a finished run's trace go through the same function.
//
// Run view:
//   status    queued | running | waiting | done | failed | stopped
//   answer    text so far
//   waves     [{ wave, ids }]        specialists that worked at the same time
//   agents    { [id]: Agent }        Agent = { id, specialist, name, title, goal,
//                                    status, startedAt, endedAt, ms, output, model, tools }
//   tools     [Tool]                 the lead's own tool calls
//   memories, documents, images      things made along the way

export const emptyRun = (runId, seed) => ({
  runId,
  seq: 0,
  status: 'queued',
  position: null,
  attempt: 0,
  retryAt: null,
  reason: null,
  answer: '',
  outOfStep: false,     // a delta was skipped; a fresh snapshot will fix it
  waves: [],
  agents: {},
  tools: [],
  memories: [],
  documents: [],
  images: [],
  message: null,
  error: null,
  usage: null,
  startedAt: null,
  finishedAt: null,
  ...seed,
});

export const isFinished = (view) => view.status === 'done' || view.status === 'failed' || view.status === 'stopped';

const upsert = (list, item, key) => {
  const i = list.findIndex((x) => x[key] === item[key]);
  if (i < 0) return [...list, item];
  const next = list.slice();
  next[i] = { ...list[i], ...item };
  return next;
};

// A tool call is reported when it starts and again when it ends. `at` stays the start.
const addCall = (list, call) => upsert(list, { ...call, at: list.find((t) => t.callId === call.callId)?.at ?? call.at }, 'callId');

const patchAgent = (view, agentId, patch) => {
  const agent = view.agents[agentId];
  if (!agent) return view;
  return { ...view, agents: { ...view.agents, [agentId]: { ...agent, ...(typeof patch === 'function' ? patch(agent) : patch) } } };
};

// Nothing is left "running" once the run or the agent around it has ended.
const settleTools = (tools, state) => (tools.some((t) => t.state === 'running')
  ? tools.map((t) => (t.state === 'running' ? { ...t, state } : t)) : tools);

function finish(view, status, at, extra) {
  const ok = status === 'done';
  const agents = {};
  for (const [id, a] of Object.entries(view.agents)) {
    agents[id] = a.status === 'running' || a.status === 'waiting'
      ? { ...a, status: ok ? 'done' : 'stopped', endedAt: a.endedAt ?? at, tools: settleTools(a.tools, ok ? 'done' : 'failed') } : a;
  }
  return {
    ...view, status, agents, retryAt: null, position: null, outOfStep: false,
    finishedAt: at ?? null, tools: settleTools(view.tools, ok ? 'done' : 'failed'), ...extra,
  };
}

const HANDLERS = {
  'run.queued': (view, e) => ({ ...view, status: 'queued', position: e.position ?? null }),

  // A second start means the run began again from nothing, whether it crashed
  // (attempt > 1) or went back to the queue while the models were busy.
  'run.started': (view, e) => {
    const again = e.attempt > 1 || view.attempt > 0;
    return {
      ...view,
      ...(again ? { answer: '', waves: [], agents: {}, tools: [], images: [] } : null),
      status: 'running', attempt: e.attempt || 1, position: null, retryAt: null, reason: null,
      startedAt: again && view.startedAt ? view.startedAt : e.at ?? null,
    };
  },

  'run.waiting': (view, e) => ({ ...view, status: 'waiting', reason: e.reason || null, retryAt: (e.at ?? 0) + (e.retryInMs || 0) }),

  'wave.started': (view, e) => {
    const tasks = Array.isArray(e.tasks) ? e.tasks : [];
    const agents = { ...view.agents };
    for (const t of tasks) {
      agents[t.id] = {
        id: t.id, specialist: t.specialist, name: t.name || t.specialist, title: t.title || '', goal: t.goal || '',
        status: 'waiting', startedAt: null, endedAt: null, ms: null, output: '', model: null, tools: [],
      };
    }
    return { ...view, status: 'running', agents, waves: upsert(view.waves, { wave: e.wave, ids: tasks.map((t) => t.id) }, 'wave') };
  },

  'agent.started': (view, e) => patchAgent(view, e.id, { status: 'running', startedAt: e.at ?? null }),

  'agent.tool': (view, e) => {
    const call = { callId: e.callId, tool: e.tool, label: e.label || e.tool, state: e.state, at: e.at ?? null };
    if (e.detail) call.detail = e.detail;
    if (e.links?.length) call.links = e.links;
    if (e.id === 'lead') return { ...view, tools: addCall(view.tools, call) };
    return patchAgent(view, e.id, (a) => ({ tools: addCall(a.tools, call) }));
  },

  'agent.done': (view, e) => patchAgent(view, e.id, (a) => ({
    status: e.ok ? 'done' : 'failed', output: e.output || '', ms: e.ms ?? null, model: e.model || null,
    endedAt: e.at ?? null, tools: settleTools(a.tools, e.ok ? 'done' : 'failed'),
  })),

  'memory.saved': (view, e) => (e.memory ? { ...view, memories: upsert(view.memories, e.memory, 'memoryId') } : view),

  'document.saved': (view, e) => ({
    ...view, documents: upsert(view.documents, { docId: e.docId, title: e.title, version: e.version, action: e.action }, 'docId'),
  }),

  'image.created': (view, e) => ({ ...view, images: upsert(view.images, { url: e.url, prompt: e.prompt || '' }, 'url') }),

  snapshot: (view, e) => ({ ...view, answer: e.text || '', outOfStep: false }),

  delta: (view, e) => (e.offset > view.answer.length
    ? (view.outOfStep ? view : { ...view, outOfStep: true })
    : { ...view, answer: view.answer.slice(0, e.offset) + e.text, outOfStep: false }),

  'run.done': (view, e) => finish(view, 'done', e.at, { message: e.message || null, usage: e.usage || null, answer: e.message?.content ?? view.answer }),
  'run.failed': (view, e) => finish(view, 'failed', e.at, { error: { message: e.message, code: e.code } }),
  'run.stopped': (view, e) => finish(view, 'stopped', e.at, { message: e.message || null, answer: e.message?.content ?? view.answer }),
};

export function foldRun(view, event) {
  if (event.seq && event.seq <= view.seq) return view;   // seen before a reconnect
  const handler = HANDLERS[event.type];
  const next = handler ? handler(view, event) : view;
  return event.seq ? { ...next, seq: event.seq } : next;
}

export const foldEvents = (events, view) => events.reduce(foldRun, view);
