// Hash Tables — separate chaining + open addressing (linear probe).
//
// Interactive:
//   - Insert / get / delete on either implementation
//   - Rehash button doubles the capacity and re-inserts every entry
//   - Every op highlights the hash → bucket path
//
// Correctness:
//   - Hash is a djb2-style rolling hash of the string form of the key
//     (works for both string and number keys) so identical inputs
//     always hit the same bucket.
//   - Chaining stores an array of {k,v} per bucket.
//   - Open addressing marks deletion with a "tombstone" so probing
//     for later inserts still walks past it (classic linear-probe bug).
//   - Rehash reinserts every live entry into a table with the new
//     capacity — deletions do not carry over.

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CloseOutlined } from '@ant-design/icons'
import {
  ExplanationBlock, VisualiserSection, VizPanel, ControlsPanel, StepControls, useStepEngine,
  Field, TextInput, Choice, Now, MultiLangCode, ComplexityTable, RealWorldCard,
  TONE,
} from '../../components/algorithms'
import { Button } from '../../components/ui'
import { HASH_CHAIN_CODE, HASH_PROBE_CODE, HASH_CHAIN_SAMPLES, HASH_PROBE_SAMPLES } from './code/HashTables'

const INITIAL_CAP = 8
const MAX_CAP = 64

// djb2 — small, fast, well-distributed on ASCII strings.
function hashStr(s) {
  let h = 5381
  const str = String(s)
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0
  return h
}
const bucket = (k, cap) => hashStr(k) % cap
const TOMB = Symbol('tomb')

const quote = (key) => `“${key}”`
// The first step of everything: the key tells its place.
const sayHash = (key, cap, name) => `${quote(key)} has the hash ${hashStr(key)}. Divided by ${cap} it leaves ${bucket(key, cap)}: ${name} ${bucket(key, cap)}.`
// `line` is the 0-indexed pseudocode line of insert(). The others have none.

/* ---------- chaining ops ---------- */

function chainInsert(state, key, val) {
  const cap = state.cap
  const b = bucket(key, cap)
  const frames = [{ ...state, line: 1, msg: sayHash(key, cap, 'bucket'), touch: b }]
  const table = state.table.map(chain => chain.map(e => ({ ...e })))
  const idx = table[b].findIndex(e => e.k === String(key))
  if (idx >= 0) {
    table[b][idx].v = val
    frames.push({ ...state, table, line: 3, msg: `${quote(key)} is there already, so it gets the new value.`, touch: b })
    return { frames, next: { ...state, table } }
  }
  table[b].push({ k: String(key), v: val })
  const next = { ...state, table, size: state.size + 1 }
  frames.push({ ...next, line: 4, msg: table[b].length > 1 ? `Bucket ${b} is in use. ${quote(key)} goes to the end of its chain.` : `Bucket ${b} was empty: ${quote(key)} moves in.`, touch: b })
  return { frames, next }
}
function chainGet(state, key) {
  const b = bucket(key, state.cap)
  const frames = [{ ...state, msg: sayHash(key, state.cap, 'bucket'), touch: b }]
  const idx = state.table[b].findIndex(e => e.k === String(key))
  if (idx < 0) frames.push({ ...state, msg: `It is not in the chain of bucket ${b}, so it is nowhere in the table.`, touch: b, err: true })
  else frames.push({ ...state, msg: `Found in bucket ${b}: ${quote(key)} has the value ${state.table[b][idx].v}.`, touch: b })
  return { frames, next: state }
}
function chainDelete(state, key) {
  const b = bucket(key, state.cap)
  const frames = [{ ...state, msg: sayHash(key, state.cap, 'bucket'), touch: b }]
  const table = state.table.map(chain => chain.map(e => ({ ...e })))
  const idx = table[b].findIndex(e => e.k === String(key))
  if (idx < 0) {
    frames.push({ ...state, msg: `It is not in the chain of bucket ${b}, so there is nothing to delete.`, touch: b, err: true })
    return { frames, next: state }
  }
  table[b].splice(idx, 1)
  const next = { ...state, table, size: state.size - 1 }
  frames.push({ ...next, msg: `${quote(key)} is taken out of the chain of bucket ${b}.`, touch: b })
  return { frames, next }
}

/* ---------- open addressing ops (linear probe) ---------- */

function probeInsert(state, key, val) {
  const cap = state.cap
  const start = bucket(key, cap)
  const frames = [{ ...state, line: 1, msg: sayHash(key, cap, 'slot'), touch: start }]
  const arr = state.arr.map(e => e && e !== TOMB ? { ...e } : e)
  let firstTomb = -1
  let i = start
  for (let step = 0; step < cap; step++) {
    const e = arr[i]
    if (e === undefined || e === null) {
      const dst = firstTomb >= 0 ? firstTomb : i
      arr[dst] = { k: String(key), v: val }
      const next = { ...state, arr, size: state.size + 1 }
      frames.push({ ...next, line: 4, msg: dst === i ? `Slot ${i} is free: ${quote(key)} moves in.` : `Slot ${i} is free, so the key is new. It takes slot ${dst}, where one was deleted.`, touch: dst })
      return { frames, next }
    }
    if (e === TOMB) {
      if (firstTomb < 0) firstTomb = i
      frames.push({ ...state, arr, line: 3, msg: `One was deleted at slot ${i}. The key may still stand further on.`, touch: i })
    } else if (e.k === String(key)) {
      arr[i] = { k: e.k, v: val }
      const next = { ...state, arr }
      frames.push({ ...next, line: 4, msg: `${quote(key)} is there already, so it gets the new value.`, touch: i })
      return { frames, next }
    } else {
      frames.push({ ...state, arr, line: 3, msg: `Slot ${i} is taken by ${quote(e.k)}. Try the next one.`, touch: i })
    }
    i = (i + 1) % cap
  }
  // No empty slot anywhere, but a tombstone on the way can be reused.
  if (firstTomb >= 0) {
    arr[firstTomb] = { k: String(key), v: val }
    const next = { ...state, arr, size: state.size + 1 }
    frames.push({ ...next, line: 4, msg: `No slot is free, but one was deleted at slot ${firstTomb}: ${quote(key)} moves in there.`, touch: firstTomb })
    return { frames, next }
  }
  frames.push({ ...state, msg: 'The table is full. It needs more slots first.', err: true })
  return { frames, next: state }
}
function probeGet(state, key) {
  const cap = state.cap
  const start = bucket(key, cap)
  const frames = [{ ...state, msg: sayHash(key, cap, 'slot'), touch: start }]
  let i = start
  for (let step = 0; step < cap; step++) {
    const e = state.arr[i]
    if (e === undefined || e === null) {
      frames.push({ ...state, msg: `Slot ${i} is free, so ${quote(key)} is not in the table.`, touch: i, err: true })
      return { frames, next: state }
    }
    if (e !== TOMB && e.k === String(key)) {
      frames.push({ ...state, msg: `Found at slot ${i}: ${quote(key)} has the value ${e.v}.`, touch: i })
      return { frames, next: state }
    }
    frames.push({ ...state, msg: e === TOMB ? `One was deleted at slot ${i}. Look further.` : `At slot ${i} stands ${quote(e.k)}. Look at the next one.`, touch: i })
    i = (i + 1) % cap
  }
  frames.push({ ...state, msg: `Every slot was looked at: ${quote(key)} is not there.`, err: true })
  return { frames, next: state }
}
function probeDelete(state, key) {
  const cap = state.cap
  const start = bucket(key, cap)
  const frames = [{ ...state, msg: sayHash(key, cap, 'slot'), touch: start }]
  const arr = state.arr.slice()
  let i = start
  for (let step = 0; step < cap; step++) {
    const e = arr[i]
    if (e === undefined || e === null) {
      frames.push({ ...state, msg: `Slot ${i} is free, so ${quote(key)} is not in the table.`, touch: i, err: true })
      return { frames, next: state }
    }
    if (e !== TOMB && e.k === String(key)) {
      arr[i] = TOMB
      const next = { ...state, arr, size: state.size - 1 }
      frames.push({ ...next, msg: `${quote(key)} is gone. Its slot keeps a mark, so that no later search stops here.`, touch: i })
      return { frames, next }
    }
    frames.push({ ...state, msg: e === TOMB ? `One was deleted at slot ${i}. Look further.` : `At slot ${i} stands ${quote(e.k)}. Look at the next one.`, touch: i })
    i = (i + 1) % cap
  }
  frames.push({ ...state, msg: `Every slot was looked at: ${quote(key)} is not there.`, err: true })
  return { frames, next: state }
}

function rehashChain(state, newCap) {
  const table = Array.from({ length: newCap }, () => [])
  let size = 0
  for (const chain of state.table) {
    for (const { k, v } of chain) {
      table[bucket(k, newCap)].push({ k, v })
      size += 1
    }
  }
  return { table, cap: newCap, size }
}
function rehashProbe(state, newCap) {
  const arr = new Array(newCap).fill(null)
  let size = 0
  for (const e of state.arr) {
    if (!e || e === TOMB) continue
    let i = bucket(e.k, newCap)
    while (arr[i] != null) i = (i + 1) % newCap
    arr[i] = { k: e.k, v: e.v }
    size += 1
  }
  return { arr, cap: newCap, size }
}

/* ---------- render ---------- */

function ChainViz({ state, touch }) {
  const table = state?.table ?? []
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {table.map((chain, i) => {
        const hi = i === touch
        return (
          <div
            key={i}
            className="flex min-h-[60px] items-center gap-3 rounded-2xl border-2 px-3 py-2 transition-colors"
            style={{
              background: hi ? 'var(--hot)' : 'var(--cell)',
              borderColor: hi ? 'var(--accent)' : 'var(--cell-line)',
            }}
          >
            <div className="w-5 text-right font-mono text-base text-ink-2">{i}</div>
            <div className="flex-1 flex flex-wrap gap-1">
              {chain.length === 0 && <span className="text-sm text-ink-2">free</span>}
              <AnimatePresence>
                {chain.map((e, j) => (
                  <motion.span
                    key={e.k + j}
                    layout
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    className={`break-all rounded-lg bg-[var(--good)] px-2 py-1 font-mono text-base text-ink-1`}
                  >
                    {e.k}:{e.v}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ProbeViz({ state, touch }) {
  const arr = state?.arr ?? []
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
      {arr.map((e, i) => {
        const hi = i === touch
        const filled = e && e !== TOMB
        const tomb = e === TOMB
        return (
          <div
            key={i}
            className="min-h-[64px] rounded-2xl border-2 p-2 text-center transition-colors"
            style={{
              background: hi ? 'var(--hot)' : filled ? 'var(--cell)' : tomb ? 'var(--bad)' : 'transparent',
              borderColor: hi ? 'var(--accent)' : filled ? 'var(--cell-line)' : tomb ? 'var(--bad)' : 'var(--line-strong)',
              borderStyle: filled || tomb ? 'solid' : 'dashed',
            }}
          >
            <div className="font-mono text-sm text-ink-2">{i}</div>
            {filled && <div className={`truncate font-mono text-base text-ink-1`} title={`${e.k}:${e.v}`}>{e.k}:{e.v}</div>}
            {tomb && <div className={`text-base ${TONE.rose}`}><CloseOutlined aria-label="deleted" /></div>}
          </div>
        )
      })}
    </div>
  )
}

export default function HashTables() {
  const [mode, setMode] = useState('chain') // chain | probe
  const [chain, setChain] = useState(() => {
    let s = { table: Array.from({ length: INITIAL_CAP }, () => []), cap: INITIAL_CAP, size: 0 }
    for (const [k, v] of [['ada', 1], ['linus', 42], ['grace', 7], ['edsger', 3], ['alan', 9]]) {
      const b = bucket(k, s.cap); s.table[b].push({ k, v }); s.size += 1
    }
    return s
  })
  const [probe, setProbe] = useState(() => {
    let s = { arr: new Array(INITIAL_CAP).fill(null), cap: INITIAL_CAP, size: 0 }
    for (const [k, v] of [['ada', 1], ['linus', 42], ['grace', 7]]) {
      let i = bucket(k, s.cap)
      while (s.arr[i] != null) i = (i + 1) % s.cap
      s.arr[i] = { k, v }; s.size += 1
    }
    return s
  })
  const [insertKey, setInsertKey] = useState('rust')
  const [insertVal, setInsertVal] = useState('12')
  const [getKey, setGetKey] = useState('linus')
  const [delKey, setDelKey] = useState('ada')

  const state = mode === 'chain' ? chain : probe
  const load = state.size / state.cap
  const [frames, setFrames] = useState([{ ...state, msg: 'Press Play for an example, or try it yourself.' }])
  const engine = useStepEngine({ frames, demo: () => doInsert() })
  const current = frames[engine.i]

  const activeLine = current?.line ?? -1

  const commit = (frames, nextState) => {
    setFrames(frames)
    if (mode === 'chain') setChain(nextState)
    else setProbe(nextState)
    engine.reset()
  }

  const needKey = () => {
    setFrames([{ ...state, msg: 'Type a key first.', err: true }])
    engine.reset()
  }
  const doInsert = () => {
    const key = insertKey.trim(), val = insertVal.trim()
    if (!key) return needKey()
    if (mode === 'chain') {
      const { frames, next } = chainInsert(chain, key, val); commit(frames, next)
    } else {
      const { frames, next } = probeInsert(probe, key, val); commit(frames, next)
    }
  }
  const doGet = () => {
    const key = getKey.trim()
    if (!key) return needKey()
    if (mode === 'chain') {
      const { frames, next } = chainGet(chain, key); commit(frames, next)
    } else {
      const { frames, next } = probeGet(probe, key); commit(frames, next)
    }
  }
  const doDelete = () => {
    const key = delKey.trim()
    if (!key) return needKey()
    if (mode === 'chain') {
      const { frames, next } = chainDelete(chain, key); commit(frames, next)
    } else {
      const { frames, next } = probeDelete(probe, key); commit(frames, next)
    }
  }
  const doRehash = () => {
    const newCap = state.cap * 2
    const rehashed = mode === 'chain' ? rehashChain(chain, newCap) : rehashProbe(probe, newCap)
    if (mode === 'chain') setChain(rehashed); else setProbe(rehashed)
    setFrames([{ ...rehashed, msg: `The table has ${newCap} places now, and every key got its place anew.` }])
    engine.reset()
  }

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          {mode === 'chain'
            ? <ChainViz state={current} touch={current?.touch} />
            : <ProbeViz state={current} touch={current?.touch} />}
          <Now err={current?.err || current?.ok === false}>{current?.msg}</Now>
        </VizPanel>

        <ControlsPanel>
          <StepControls {...engine.controls} />
          <Field label="When two keys share a slot">
            <Choice
              options={[['chain', 'Chain them'], ['probe', 'Next free slot']]} value={mode}
              onChange={(k) => { setMode(k); setFrames([{ ...(k === 'chain' ? chain : probe), msg: 'Press Play for an example, or try it yourself.' }]); engine.reset() }}
            />
          </Field>

          <Field label="Insert" quiet>
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={insertKey} onChange={setInsertKey} name="key" maxLength={16} />
              <TextInput value={insertVal} onChange={setInsertVal} name="value" maxLength={8} />
            </div>
            <Button onClick={doInsert}>Insert</Button>
          </Field>

          <Field label="Get" quiet>
            <TextInput value={getKey} onChange={setGetKey} name="key" maxLength={16} />
            <Button onClick={doGet}>Get</Button>
          </Field>

          <Field label="Delete" quiet>
            <TextInput value={delKey} onChange={setDelKey} name="key" maxLength={16} />
            <Button onClick={doDelete}>Delete</Button>
          </Field>

          <Field label="How full it is" value={`${Math.round(load * 100)}%`}>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ink-1/10">
              <div className="h-full origin-left rounded-full bg-[var(--rose)] transition-transform duration-500" style={{ transform: `scaleX(${Math.min(1, load)})` }} />
            </div>
            <Button onClick={doRehash} disabled={state.cap >= MAX_CAP} className="mt-2 w-full">
              {state.cap >= MAX_CAP ? `Largest size (${MAX_CAP})` : 'Double the slots'}
            </Button>
          </Field>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          A <b>hash table</b> maps keys to values in expected O(1). It uses a
          hash function to compute a bucket index from the key, then stores the
          entry there. Two things can go wrong: two keys can land in the same
          bucket (a <b>collision</b>), and the table can fill up.
        </p>
        <p>
          <b>Separate chaining</b> puts a linked list (or small array) at each
          bucket. Collisions just append to the chain. Simple, robust, and
          the natural fit if entries have unpredictable sizes.
        </p>
        <p>
          <b>Open addressing</b> keeps every entry in one flat array. On
          collision it <i>probes</i> to a nearby slot (linear probe: i+1, i+2, …).
          Cache-friendly and allocation-free, but demands a <b>tombstone</b>{' '}
          marker on delete so later lookups don't stop at what looks like an
          empty slot. Insert more keys and watch the load factor — as the table
          fills past 0.6-0.7, expect the collision animation to get visibly longer, which is
          exactly why every open-addressing table triggers a rehash at that
          threshold.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Invariant:</b> for every live entry <code>e</code>,{' '}
            <code> arr[hash(e.k) mod cap ... e.slot]</code> is filled with either
            a different key or a tombstone — probing must always find the entry.</li>
          <li><b>Rehash trigger:</b> load factor <TeXInline tex="\alpha = n/m" /> exceeds a
            threshold (typically 0.75 for chaining, 0.5–0.6 for open addressing).</li>
        </ul>
      </ExplanationBlock>

      <MultiLangCode
        title={mode === 'chain' ? 'Implementation — chaining insert' : 'Implementation — linear-probe insert'}
        code={mode === 'chain' ? HASH_CHAIN_CODE : HASH_PROBE_CODE}
        samples={mode === 'chain' ? HASH_CHAIN_SAMPLES : HASH_PROBE_SAMPLES}
        activeLines={{ pseudo: activeLine }}
      />

      <ComplexityTable rows={[
        { op: 'insert', best: 'O(1)', avg: 'O(1)', worst: 'O(n)', space: 'O(n)' },
        { op: 'get',    best: 'O(1)', avg: 'O(1)', worst: 'O(n)', space: 'O(n)' },
        { op: 'delete', best: 'O(1)', avg: 'O(1)', worst: 'O(n)', space: 'O(n)' },
        { op: 'rehash', best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          Every language's built-in map/dict — Python's <code>dict</code>,
          Java's <code>HashMap</code>, Go's <code>map</code>, JS <code>Object</code>{' '}
          and <code>Map</code> — is a hash table. Redis is an in-memory hash
          table on the wire. TCP session tables in the kernel are open-addressed
          hash tables. Bloom filters and cuckoo hashing are hash-table
          variants tuned for space or worst-case guarantees.
        </p>
      </RealWorldCard>
    </>
  )
}

/* KaTeX inline helper — the shared TeX exports as a span, but this
 * page uses it inside a bullet where we don't want extra imports. */
function TeXInline({ tex }) {
  const ref = useMemo(() => ({ current: null }), [])
  return (
    <span
      ref={el => {
        if (!el) return
        ref.current = el
        import('katex').then(({ default: katex }) => {
          try { katex.render(tex, el, { throwOnError: false }) } catch { el.textContent = tex }
        })
      }}
    />
  )
}
