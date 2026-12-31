// Longest Increasing Subsequence — side-by-side O(n²) DP and O(n log n) patience sort.
//
// LEFT: dp[i] = length of LIS ending at index i.
//   dp[i] = 1 + max(dp[j] for j<i where a[j] < a[i])   (fallback 1)
//   Trace parent for reconstruction.
//
// RIGHT: patience sort.
//   Maintain "piles" (or the equivalent tails[] array). For each x:
//     find leftmost pile whose top ≥ x; replace it. If none, new pile.
//   Length of LIS = number of piles at end.

import { useEffect, useMemo, useState } from 'react'
import {
  ExplanationBlock, Sides, Now, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls,
  useStepEngine, linkEngines, Field, Facts, Fact, Legend, Chip, Lane, MultiLangCode,
  ComplexityTable, RealWorldCard, IntInput, SeedInput,
} from '../../components/algorithms'
import { CODE as LIS_CODE, LIS_DP_SAMPLES, LIS_PATIENCE_SAMPLES } from './code/DPLIS'

function mulberry32(seed) {
  let a = (seed | 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function genPerm(n, seed) {
  const rng = mulberry32(seed)
  const a = []
  for (let i = 1; i <= n; i++) a.push(i)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ─── O(n^2) DP frames ─────────────────────────────
function dpFrames(a) {
  const n = a.length
  const dp = new Array(n).fill(1)
  const par = new Array(n).fill(-1)
  const frames = []
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const msg = a[j] > a[i] ? `${a[j]} is larger than ${a[i]}, so ${a[i]} cannot follow it.`
        : dp[j] + 1 > dp[i] ? `${a[j]} is smaller, and a run of ${dp[j]} ends there. ${a[i]} can follow it.`
        : `${a[j]} is smaller, but with ${a[i]} its run would only have ${dp[j] + 1}.`
      frames.push({ i, j, dp: dp.slice(), par: par.slice(), kind: 'check', msg })
      if (a[j] < a[i] && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1
        par[i] = j
        frames.push({ i, j, dp: dp.slice(), par: par.slice(), kind: 'update', msg: `So the longest run that ends at ${a[i]} has ${dp[i]} numbers now.` })
      }
    }
    frames.push({ i, j: -1, dp: dp.slice(), par: par.slice(), kind: 'seal', msg: dp[i] === 1 ? `${a[i]} follows nothing: its run is ${a[i]} alone.` : `${a[i]} is settled: its longest run has ${dp[i]} numbers.` })
  }
  // Reconstruct
  let best = 0
  for (let i = 1; i < n; i++) if (dp[i] > dp[best]) best = i
  const path = []
  for (let cur = best; cur !== -1; cur = par[cur]) path.push(cur)
  path.reverse()
  frames.push({ dp, par, kind: 'done', path, length: dp[best], msg: `The longest run: ${path.map((i) => a[i]).join(', ')}.` })
  return frames
}

// ─── Patience sort (O(n log n)) frames ────────────
function patienceFrames(a) {
  const n = a.length
  const piles = []       // each pile = array of chips (top is last)
  const tails = []       // for binary search: tails[k] = top of pile k
  const idxAt = []       // idxAt[k] = index (in a) of top of pile k
  const parentOfIdx = new Array(n).fill(-1)
  const frames = []
  for (let i = 0; i < n; i++) {
    const x = a[i]
    // binary search for leftmost tail ≥ x
    let lo = 0, hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (tails[mid] >= x) hi = mid
      else lo = mid + 1
    }
    const pileIdx = lo
    if (pileIdx > 0) parentOfIdx[i] = idxAt[pileIdx - 1]
    if (pileIdx === piles.length) {
      piles.push([x])
      tails.push(x)
      idxAt.push(i)
      frames.push({ i, piles: piles.map(p => p.slice()), tails: tails.slice(), kind: 'new-pile', msg: i ? `${x} is larger than the top of every pile, so it begins a new one.` : `${x} begins the first pile.` })
    } else {
      piles[pileIdx].push(x)
      tails[pileIdx] = x
      idxAt[pileIdx] = i
      frames.push({ i, piles: piles.map(p => p.slice()), tails: tails.slice(), kind: 'replace', pileIdx, msg: `${x} goes on pile ${pileIdx + 1}, the first one with a larger number on top.` })
    }
  }
  const length = tails.length
  // Reconstruct path: chase parents from the top of the last pile
  let cur = idxAt[length - 1]
  const path = []
  while (cur !== -1) { path.push(cur); cur = parentOfIdx[cur] }
  path.reverse()
  frames.push({ piles: piles.map(p => p.slice()), tails: tails.slice(), kind: 'done', length, path, msg: `${length} piles, so the longest run has ${length} numbers.` })
  return frames
}

// 0-indexed pseudocode line for each kind of frame.
const DP_LINE = { check: 5, update: 6, seal: 3, done: 7 }
const PATIENCE_LINE = { 'new-pile': 5, replace: 7, done: 8 }

// ─── Rendering ─────────────────────────────────
function DPPanel({ a, frame }) {
  return (
    <div>
      <div className='grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1.5'>
        {a.map((v, i) => {
          const isI = frame?.i === i
          const isJ = frame?.j === i
          const isPath = frame?.path?.includes(i)
          const cls =
            isPath ? 'cell-hot' :
            isI ? 'cell-bad' :
            isJ ? 'cell-cool' : ''
          return (
            <div key={i}>
              <div className={`cell h-11 text-base ${cls}`}>{v}</div>
              <p className='mt-1 text-center font-mono text-sm text-ink-2'>{frame?.dp?.[i] ?? '–'}</p>
            </div>
          )
        })}
      </div>
      <p className='mt-1 text-sm text-ink-2'>Below each number: the longest run that ends there.</p>
    </div>
  )
}

function PatiencePanel({ a, frame, most }) {
  return (
    <div>
      <div className='grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1.5'>
        {a.map((v, i) => {
          const isI = frame?.i === i
          const isPath = frame?.path?.includes(i)
          const cls =
            isPath ? 'cell-hot' :
            isI ? 'cell-bad' : ''
          return (
            <div key={i} className={`cell h-11 text-base ${cls}`}>
              {v}
            </div>
          )
        })}
      </div>
      <div className='mt-5 flex items-start gap-2 [--lap:40px] [@media(max-height:500px)]:[--lap:30px]' style={{ minHeight: `calc(${most - 1} * var(--lap) + 56px)` }}>
        {(frame?.piles || []).map((pile, k) => (
          <div key={k} className='mo-pop min-w-0 max-w-[56px] flex-1 [&>*+*]:mt-[calc(var(--lap)-56px)]'>
            {pile.map((c, m) => (
              <div key={m} className='cell h-14 content-start pt-1.5 text-base shadow-[inset_0_0_0_1.5px_var(--cat-sim),0_-6px_12px_-8px_rgb(0_0_0/0.6)] !bg-[var(--mark)] !transition-none'>
                {c}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DPLIS() {
  const [n, setN] = useState(10)
  const [seed, setSeed] = useState(7)
  const a = useMemo(() => genPerm(n, seed), [n, seed])
  const dp = useMemo(() => dpFrames(a), [a])
  const pat = useMemo(() => patienceFrames(a), [a])

  const dpEng = useStepEngine({ frames: dp, beside: Math.max(dp.length, pat.length) })
  const patEng = useStepEngine({ frames: pat, beside: Math.max(dp.length, pat.length) })

  useEffect(() => { dpEng.reset(); patEng.reset() /* eslint-disable-next-line */ }, [a])

  const dpF = dp[dpEng.i] || dp[0]
  const patF = pat[patEng.i] || pat[0]

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <Sides names={['Compare all', 'Piles of cards']}>
            <div>
              <Lane name='Compare all, n²' step={dpEng.i} of={dp.length} />
              <DPPanel a={a} frame={dpF} />
              <Facts><Fact label='Longest so far' tone='emerald'>{Math.max(1, ...(dpF?.dp || [1]))}</Fact></Facts>
              <Now name='Compare all' of={dp}>{dpF?.msg}</Now>
            </div>
            <div>
              <Lane name='Piles of cards, n log n' step={patEng.i} of={pat.length} />
              <PatiencePanel a={a} frame={patF} most={Math.max(...pat[pat.length - 1].piles.map((p) => p.length))} />
              <Facts><Fact label='Piles, the same length' tone='emerald'>{patF?.piles?.length || 0}</Fact></Facts>
              <Now name='Piles' of={pat}>{patF?.msg}</Now>
            </div>
          </Sides>
          <Legend>
            <Chip tone='rose'>number at hand</Chip>
            <Chip tone='cyan'>compared with</Chip>
            <Chip tone='amber'>the longest run</Chip>
          </Legend>
        </VizPanel>
        <ControlsPanel>
          <StepControls {...linkEngines(dpEng, patEng)} />
          <Field label='Numbers'>
            <IntInput min={4} max={16} value={n} onChange={setN} />
          </Field>
          <SeedInput value={seed} onChange={setSeed} />
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          Given a sequence, find the longest strictly increasing
          subsequence. For <TeX tex='[10, 9, 2, 5, 3, 7, 101, 18]' /> the
          answer is 4 (<TeX tex='[2, 3, 7, 18]' /> or{' '}
          <TeX tex='[2, 3, 7, 101]' />).
        </p>
        <p>
          The classic DP: <TeX tex='dp[i] = 1 + \max_{j < i,\ a[j]<a[i]} dp[j]' />{' '}
          takes <TeX tex='O(n^2)' />. Fine for small inputs but painful
          at <TeX tex='n = 10^5' />.
        </p>
        <p>
          <b>Patience sort</b> gives <TeX tex='O(n \log n)' />. Deal
          cards left-to-right onto piles by the rule "smallest tail
          &ge; card". By an exchange argument the number of piles equals
          the LIS length, and the piles themselves let you reconstruct
          it. We keep an array <TeX tex='\text{tails}[k]' /> — top of
          the <TeX tex='k' />-th pile — and binary-search into it for
          each card.
        </p>
      </ExplanationBlock>

      <MultiLangCode title='LIS — O(n²) DP' code={LIS_CODE.dp} samples={LIS_DP_SAMPLES} activeLines={{ pseudo: DP_LINE[dpF.kind] }} />
      <MultiLangCode title='LIS — Patience O(n log n)' code={LIS_CODE.patience} samples={LIS_PATIENCE_SAMPLES} activeLines={{ pseudo: PATIENCE_LINE[patF.kind] }} />

      <ComplexityTable rows={[
        { op: 'DP (n²)',                best: 'O(n^2)',    avg: 'O(n^2)',       worst: 'O(n^2)',       space: 'O(n)' },
        { op: 'Patience (n log n)',     best: 'O(n)',      avg: 'O(n \\log n)',  worst: 'O(n \\log n)',  space: 'O(n)' },
        { op: 'Segment tree DP',        best: 'O(n \\log n)', avg: 'O(n \\log n)', worst: 'O(n \\log n)', space: 'O(n)' },
      ]} />

      <RealWorldCard>
        <p>
          Patience diff in version control (the LCS of unique lines reduces
          to LIS on their line numbers), stock-price monotonic problems, gene
          alignment shortcuts.
        </p>
        <p>
          Fun fact: patience sorting takes its name from the card game
          patience (solitaire), and its pile rule is what makes the pile
          count equal the LIS length. Aldous and Diaconis tell the story in
          a well-known 1999 survey.
        </p>
      </RealWorldCard>
    </>
  )
}
