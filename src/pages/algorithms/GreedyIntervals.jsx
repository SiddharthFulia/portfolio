// Maximum non-overlapping intervals — the canonical greedy proof.
//
// Sort intervals by end time. Scan left to right; take an interval iff
// it starts at or after the last accepted end. That's it. The proof
// of optimality is a beautiful exchange argument.
//
// Visualiser draws intervals as bars on a horizontal timeline. Play
// steps through: (1) sort, (2) scan left to right, and (3) at each
// step, either accept (glow amber) or reject (fade gray).

import { useEffect, useMemo, useState } from 'react'
import {
  ExplanationBlock, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls,
  useStepEngine, Field, Now, Facts, Fact, Legend, Chip, MultiLangCode, ComplexityTable,
  RealWorldCard, lineMap, IntInput, SeedInput, usePhone,
} from '../../components/algorithms'

function mulberry32(seed) {
  let a = (seed | 0) || 1
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function genIntervals(n, seed, span = 30) {
  const rng = mulberry32(seed)
  const out = []
  for (let i = 0; i < n; i++) {
    const s = Math.floor(rng() * (span - 3))
    const len = Math.floor(rng() * 5) + 2
    out.push({ id: i, start: s, end: Math.min(span, s + len), origIdx: i })
  }
  return out
}

// ─── Frames ─────────────────────────────────────
function buildFrames(input) {
  const sorted = input.slice().sort((a, b) => a.end - b.end || a.start - b.start)
  const frames = []
  frames.push({ kind: 'sort', sorted: sorted.slice(), accepted: [], msg: 'Sort them by their end, the earliest first.', line: 0 })
  const accepted = []
  let lastEnd = -Infinity
  for (let i = 0; i < sorted.length; i++) {
    const iv = sorted[i]
    if (iv.start >= lastEnd) {
      accepted.push(iv.id)
      lastEnd = iv.end
      frames.push({ kind: 'accept', cur: i, accepted: accepted.slice(), lastEnd, sorted, msg: accepted.length === 1 ? `${iv.start} to ${iv.end} ends first of all, so take it.` : `${iv.start} to ${iv.end} begins when the last one is over, so take it.`, line: 3 })
    } else {
      frames.push({ kind: 'reject', cur: i, accepted: accepted.slice(), lastEnd, sorted, msg: `${iv.start} to ${iv.end} begins before ${lastEnd}, when it is still taken, so leave it.`, line: 5 })
    }
  }
  frames.push({ kind: 'done', accepted: accepted.slice(), sorted, msg: `${accepted.length === 1 ? 'One fits' : `${accepted.length} fit`} in, and no other choice has more.`, line: 6 })
  return frames
}

const CODE = {
  pseudo: `sort intervals by end time
chosen = []
lastEnd = -inf
for iv in intervals:
  if iv.start >= lastEnd:
    chosen.push(iv)
    lastEnd = iv.end
return chosen`,

  c: `#include <stdio.h>
#include <stdlib.h>

typedef struct { int start, end; } Interval;

static int cmp_end(const void* a, const void* b) {
    return ((Interval*)a)->end - ((Interval*)b)->end;
}

int max_intervals(Interval* iv, int n, Interval* out) {
    qsort(iv, n, sizeof(Interval), cmp_end);
    int last_end = -2147483648, k = 0;
    for (int i = 0; i < n; i++) {
        if (iv[i].start >= last_end) {
            out[k++] = iv[i];
            last_end = iv[i].end;
        }
    }
    return k;
}

int main(void) {
    Interval iv[] = {{1,4},{3,5},{0,6},{5,7},{3,8},{5,9},{6,10},{8,11},{8,12},{2,13},{12,14}};
    Interval out[16];
    int n = max_intervals(iv, 11, out);
    printf("Selected %d intervals:", n);
    for (int i = 0; i < n; i++) printf(" [%d,%d]", out[i].start, out[i].end);
    printf("\\n");
    return 0;
}`,

  cpp: `#include <iostream>
#include <vector>
#include <algorithm>
#include <climits>

struct Interval { int start, end; };

std::vector<Interval> max_intervals(std::vector<Interval> iv) {
    std::sort(iv.begin(), iv.end(),
              [](const Interval& a, const Interval& b) { return a.end < b.end; });
    std::vector<Interval> chosen;
    int last_end = INT_MIN;
    for (const auto& x : iv) {
        if (x.start >= last_end) { chosen.push_back(x); last_end = x.end; }
    }
    return chosen;
}

int main() {
    std::vector<Interval> iv = {{1,4},{3,5},{0,6},{5,7},{3,8},{5,9},{6,10},{8,11},{8,12},{2,13},{12,14}};
    auto out = max_intervals(iv);
    std::cout << "Selected " << out.size() << " intervals:";
    for (auto& x : out) std::cout << " [" << x.start << "," << x.end << "]";
    std::cout << "\\n";
    return 0;
}`,

  python: `def max_intervals(intervals):
    intervals = sorted(intervals, key=lambda x: x[1])
    chosen, last_end = [], float('-inf')
    for start, end in intervals:
        if start >= last_end:
            chosen.append((start, end)); last_end = end
    return chosen

if __name__ == "__main__":
    iv = [(1,4),(3,5),(0,6),(5,7),(3,8),(5,9),(6,10),(8,11),(8,12),(2,13),(12,14)]
    out = max_intervals(iv)
    print(f"Selected {len(out)} intervals:", out)`,

  java: `import java.util.*;

public class Main {
    public static int[][] maxIntervals(int[][] iv) {
        Arrays.sort(iv, (a, b) -> Integer.compare(a[1], b[1]));
        List<int[]> chosen = new ArrayList<>();
        int lastEnd = Integer.MIN_VALUE;
        for (int[] x : iv) {
            if (x[0] >= lastEnd) { chosen.add(x); lastEnd = x[1]; }
        }
        return chosen.toArray(new int[0][]);
    }
    public static void main(String[] args) {
        int[][] iv = {{1,4},{3,5},{0,6},{5,7},{3,8},{5,9},{6,10},{8,11},{8,12},{2,13},{12,14}};
        int[][] out = maxIntervals(iv);
        StringBuilder sb = new StringBuilder("Selected " + out.length + " intervals:");
        for (int[] x : out) sb.append(" [").append(x[0]).append(",").append(x[1]).append("]");
        System.out.println(sb);
    }
}`,

  rust: `fn max_intervals(mut iv: Vec<(i32, i32)>) -> Vec<(i32, i32)> {
    iv.sort_by_key(|x| x.1);
    let mut chosen = Vec::new();
    let mut last_end = i32::MIN;
    for x in iv {
        if x.0 >= last_end { chosen.push(x); last_end = x.1; }
    }
    chosen
}

fn main() {
    let iv = vec![(1,4),(3,5),(0,6),(5,7),(3,8),(5,9),(6,10),(8,11),(8,12),(2,13),(12,14)];
    let out = max_intervals(iv);
    println!("Selected {} intervals: {:?}", out.len(), out);
}`,
}

const GI_SAMPLES = [
  { name: 'Meetings',      description: '11 candidate meetings — greedy picks 4',   stdin: '', expected: '' },
  { name: 'All overlap',   description: 'Only one interval fits',                  stdin: '', expected: '' },
  { name: 'No overlap',    description: 'All disjoint — pick everything',          stdin: '', expected: '' },
]

const activeLinesFor = lineMap(CODE, {
  sort: {
    pseudo: 'sort intervals by end time', c: 'qsort(', cpp: 'std::sort(', python: 'sorted(',
    java: 'Arrays.sort(', rust: 'sort_by_key(',
  },
  accept: {
    pseudo: 'chosen.push(iv)', c: 'out[k++] = iv[i];', cpp: 'chosen.push_back(x)',
    python: 'chosen.append(', java: 'chosen.add(x)', rust: 'chosen.push(x)',
  },
  reject: {
    pseudo: 'if iv.start >= lastEnd', c: 'if (iv[i].start >= last_end)',
    cpp: 'if (x.start >= last_end)', python: 'if start >= last_end',
    java: 'if (x[0] >= lastEnd)', rust: 'if x.0 >= last_end',
  },
  done: {
    pseudo: 'return chosen', c: 'return k;', cpp: 'return chosen;', python: 'return chosen',
    java: 'return chosen.toArray', rust: '    chosen',
  },
})

function Timeline({ intervals, frame, span }) {
  const phone = usePhone()
  if (!intervals.length) return null
  const H = 16
  const rowH = 22
  const W = phone ? 340 : 400, size = phone ? 12 : 11
  const scale = (t) => (t / span) * (W - 20) + 10
  const rows = intervals.length
  return (
    <svg viewBox={`0 0 ${W} ${rows * rowH + 20}`} className='w-full h-auto max-h-[500px]'>
      {/* time axis */}
      <line x1={10} x2={W - 10} y1={rows * rowH + 8} y2={rows * rowH + 8} stroke='var(--edge)' strokeWidth={1} />
      {Array.from({ length: span + 1 }, (_, i) => (
        <g key={i}>
          <line x1={scale(i)} x2={scale(i)} y1={rows * rowH + 6} y2={rows * rowH + 12} stroke='var(--edge)' />
          {i % 5 === 0 && <text x={scale(i)} y={rows * rowH + 18} fontSize={phone ? 12 : 10} textAnchor='middle' fill='rgb(var(--ink-2-c))'>{i}</text>}
        </g>
      ))}
      {/* current-lastEnd marker */}
      {frame && frame.lastEnd != null && isFinite(frame.lastEnd) && (
        <line x1={scale(frame.lastEnd)} x2={scale(frame.lastEnd)} y1={0} y2={rows * rowH + 4} stroke='var(--cat-game)' strokeDasharray='2 2' />
      )}
      {intervals.map((iv, r) => {
        const isAccepted = frame?.accepted?.includes(iv.id)
        const isCur = frame?.cur === r
        const fill = isAccepted ? 'var(--accent)' : isCur ? 'var(--rose)' : 'var(--cell-line)'
        // Short bars cannot hold their label: put it beside them.
        const label = `${iv.start} to ${iv.end}`
        const labelW = label.length * (phone ? 7.2 : 5.5) + 6
        const x1 = scale(iv.start), x2 = scale(iv.end)
        const inside = x2 - x1 >= labelW
        const left = !inside && x2 + labelW > W
        return (
          <g key={iv.id}>
            <rect
              x={scale(iv.start)}
              y={r * rowH + 3}
              width={Math.max(2, scale(iv.end) - scale(iv.start))}
              height={H}
              fill={fill}
              opacity={isAccepted ? 1 : isCur ? 1 : 0.55}
              rx={2}
            />
            <text
              x={inside ? x1 + 3 : left ? x1 - 3 : x2 + 3} y={r * rowH + 15}
              textAnchor={left ? 'end' : 'start'} fontSize={size} fontFamily='var(--font-mono)'
              fill={inside && (isAccepted || isCur) ? 'var(--accent-ink)' : 'rgb(var(--ink-1-c))'}
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export default function GreedyIntervals() {
  const [n, setN] = useState(12)
  const [seed, setSeed] = useState(2)
  const [span, setSpan] = useState(30)
  const input = useMemo(() => genIntervals(n, seed, span), [n, seed, span])
  const frames = useMemo(() => buildFrames(input), [input])
  const [idx, setIdx] = useState(0)
  const { reset, controls } = useStepEngine({
    frames: frames,
    onFrame: setIdx,
  })
  useEffect(() => { reset() /* eslint-disable-next-line */ }, [n, seed, span])
  const f = frames[idx] || frames[0]
  const rendered = f?.sorted || input

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <Timeline intervals={rendered} frame={f} span={span} />
          <Now>{f?.msg}</Now>
          <Facts><Fact label='Fit in' tone='emerald'>{f?.accepted?.length || 0} of {n}</Fact></Facts>
          <Legend>
            <Chip tone='amber'>taken</Chip>
            <Chip tone='rose'>looked at now</Chip>
            <Chip tone='gray'>left out</Chip>
            <Chip tone='emerald'>free again</Chip>
          </Legend>
        </VizPanel>
        <ControlsPanel>
          <StepControls {...controls} />
          <Field label='Meetings'>
            <IntInput min={4} max={20} value={n} onChange={setN} />
          </Field>
          <SeedInput value={seed} onChange={setSeed} />
          <Field label='Length of the day'>
            <IntInput min={10} max={60} value={span} onChange={setSpan} />
          </Field>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          Given a set of intervals, pick the largest subset such that no
          two overlap. The greedy strategy: sort by <b>end time</b>, scan
          left to right, take an interval iff it starts at or after the
          last accepted end.
        </p>
        <p>
          Why <i>end</i> time and not <i>start</i> time? Because
          finishing early leaves the most room for future intervals — the
          textbook "exchange argument". If an optimal solution ever
          skipped the earliest-finishing interval, we could swap it in
          without hurting anything.
        </p>
        <p>
          Runs in <TeX tex='O(n \log n)' /> (dominated by the sort).
          Selecting is a single linear pass.
        </p>
      </ExplanationBlock>

      <MultiLangCode title='Interval scheduling (greedy)' code={CODE} samples={GI_SAMPLES} activeLines={activeLinesFor(f?.kind)} />

      <ComplexityTable rows={[
        { op: 'Greedy (end sort)', best: 'O(n \\log n)', avg: 'O(n \\log n)', worst: 'O(n \\log n)', space: 'O(n)' },
        { op: 'Greedy (start sort)', best: 'O(n \\log n)', avg: 'O(n \\log n)', worst: 'O(n \\log n)', space: 'O(n)' },
        { op: 'DP (weighted variant)', best: 'O(n \\log n)', avg: 'O(n \\log n)', worst: 'O(n \\log n)', space: 'O(n)' },
        { op: 'Brute force (2^n)', best: 'O(2^n)', avg: 'O(2^n)', worst: 'O(2^n)', space: 'O(n)' },
      ]} />

      <section className='topic-extra topic-prose'>
        <h2>Why does "sort by end time" work?</h2>
        <p>
          Exchange argument. Let <TeX tex='I_1' /> be the earliest-finishing
          interval. Let <TeX tex='O' /> be an optimal solution. If <TeX tex='I_1 \notin O' />,
          take the first interval <TeX tex='I' /> in <TeX tex='O' /> and swap it for{' '}
          <TeX tex='I_1' />. Because <TeX tex='I_1' /> ends no later than{' '}
          <TeX tex='I' />, everything after in <TeX tex='O' /> is still
          compatible, and the swap doesn't change |O|. Repeat: the
          greedy solution is at least as good as any optimal one.
        </p>
      </section>

      <section className='topic-extra topic-prose'>
        <h2>Failure modes</h2>
        <ul>
          <li>
            <b>Sort by start time</b> — fails on{' '}
            <TeX tex='\{[0, 10), [1, 2), [3, 4)\}' />: you'd take the
            first, miss the two short intervals that fit.
          </li>
          <li>
            <b>Sort by length ascending</b> — fails on{' '}
            <TeX tex='\{[0, 5), [4, 7), [6, 11)\}' />: you'd take the
            short middle one, which blocks the two longer intervals that
            fit together.
          </li>
          <li>
            <b>Weighted variant</b> — every interval has a weight;
            maximise total weight of non-overlapping picks. Greedy
            fails; needs DP with binary-search lookup of the previous
            compatible interval.
          </li>
          <li>
            <b>Minimum classrooms</b> (min number of rooms to schedule
            all intervals) — different problem, solved by sorting
            events and sweep-lining a counter; still greedy.
          </li>
        </ul>
      </section>

      <RealWorldCard>
        <p>
          Room/resource booking systems, meeting-room schedulers, and
          batch-job placement all use variants of this. When jobs have
          weights (not just count), the greedy stops being optimal — you
          need <b>weighted interval scheduling</b> DP instead.
        </p>
        <p>
          In OS land, Earliest Deadline First (EDF) scheduling for
          real-time tasks is the same shape of algorithm applied to
          preemptive jobs.
        </p>
      </RealWorldCard>
    </>
  )
}
