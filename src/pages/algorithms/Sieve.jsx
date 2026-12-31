// Sieve of Eratosthenes.
//
// User picks N. We display 2..N in a grid, then step the sieve: pick
// the smallest unmarked p, flag it as prime, cross out its multiples.
// Composites fade; primes glow.

import { useEffect, useMemo, useState } from 'react'
import {
  ExplanationBlock, TeX, VisualiserSection, VizPanel, ControlsPanel, StepControls,
  useStepEngine, Field, Now, Facts, Fact, Legend, Chip, MultiLangCode, ComplexityTable,
  RealWorldCard, lineMap, IntInput,
} from '../../components/algorithms'

// ─── Analytic helpers (twin primes, primorial, PNT check) ────
// π(N) counts primes up to N. Prime counting function grows like N/ln(N)
// (the Prime Number Theorem). We show both the exact count and the PNT
// estimate so users see the approximation lock in as N grows.
function twinPrimes(state, n) {
  const pairs = []
  for (let i = 2; i <= n - 2; i++) {
    if (state[i] === 'prime' && state[i + 2] === 'prime') pairs.push([i, i + 2])
  }
  return pairs
}
function pntEstimate(n) {
  return n < 2 ? 0 : Math.round(n / Math.log(n))
}

// ─── Build frames ─────────────────────────────────────
// Each frame is a state snapshot: array of one of ['pending', 'prime', 'composite', 'active'].
function buildSieve(n) {
  const state = new Array(n + 1).fill('pending')
  state[0] = state[1] = 'composite'
  const frames = [{ state: state.slice(), msg: 'At first every number from 2 on is a candidate.', p: null, phase: 'init' }]

  for (let p = 2; p * p <= n; p++) {
    if (state[p] === 'composite') continue
    state[p] = 'prime'
    frames.push({ state: state.slice(), msg: `${p} is not crossed out, so it is prime.`, p, phase: 'prime' })
    for (let m = p * p; m <= n; m += p) {
      if (state[m] !== 'prime') {
        state[m] = 'composite'
        frames.push({ state: state.slice(), msg: `${m} is ${m / p} · ${p}, so cross it out.`, p, mark: m, phase: 'cross' })
      }
    }
  }
  // Any remaining "pending" are primes
  for (let i = 2; i <= n; i++) if (state[i] === 'pending') state[i] = 'prime'
  frames.push({ state: state.slice(), msg: 'Whatever is not crossed out is prime.', p: null, phase: 'done' })
  return frames
}

const CODE = {
  pseudo: `let mark[2..N] = false
for p = 2 .. sqrt(N):
  if not mark[p]:
    for m = p*p, p*p+p, ... <= N:
      mark[m] = true
primes = { i : not mark[i] }`,

  c: `#include <stdio.h>
#include <stdbool.h>
#include <stdlib.h>

int sieve(int N, int* out) {
    bool* mark = calloc(N + 1, sizeof(bool));
    for (int p = 2; (long)p * p <= N; p++) {
        if (mark[p]) continue;
        for (long m = (long)p * p; m <= N; m += p) mark[m] = true;
    }
    int k = 0;
    for (int i = 2; i <= N; i++) if (!mark[i]) out[k++] = i;
    free(mark);
    return k;
}

int main(void) {
    int N = 50;
    int primes[64];
    int k = sieve(N, primes);
    printf("Primes up to %d (%d found):", N, k);
    for (int i = 0; i < k; i++) printf(" %d", primes[i]);
    printf("\\n");
    return 0;
}`,

  cpp: `#include <iostream>
#include <vector>

std::vector<int> sieve(int N) {
    std::vector<bool> mark(N + 1, false);
    for (int p = 2; (long long)p * p <= N; ++p) {
        if (mark[p]) continue;
        for (long long m = (long long)p * p; m <= N; m += p) mark[m] = true;
    }
    std::vector<int> primes;
    for (int i = 2; i <= N; ++i) if (!mark[i]) primes.push_back(i);
    return primes;
}

int main() {
    int N = 50;
    auto primes = sieve(N);
    std::cout << "Primes up to " << N << " (" << primes.size() << " found):";
    for (int p : primes) std::cout << " " << p;
    std::cout << "\\n";
    return 0;
}`,

  python: `def sieve(N):
    if N < 2: return []
    mark = [False] * (N + 1)
    p = 2
    while p * p <= N:
        if not mark[p]:
            for m in range(p * p, N + 1, p): mark[m] = True
        p += 1
    return [i for i in range(2, N + 1) if not mark[i]]

if __name__ == "__main__":
    N = 50
    primes = sieve(N)
    print(f"Primes up to {N} ({len(primes)} found):", primes)`,

  java: `import java.util.*;

public class Main {
    public static List<Integer> sieve(int N) {
        boolean[] mark = new boolean[N + 1];
        for (int p = 2; (long) p * p <= N; p++) {
            if (mark[p]) continue;
            for (long m = (long) p * p; m <= N; m += p) mark[(int) m] = true;
        }
        List<Integer> primes = new ArrayList<>();
        for (int i = 2; i <= N; i++) if (!mark[i]) primes.add(i);
        return primes;
    }

    public static void main(String[] args) {
        int N = 50;
        List<Integer> primes = sieve(N);
        System.out.println("Primes up to " + N + " (" + primes.size() + " found): " + primes);
    }
}`,

  rust: `fn sieve(n: usize) -> Vec<usize> {
    if n < 2 { return Vec::new(); }
    let mut mark = vec![false; n + 1];
    let mut p = 2usize;
    while p * p <= n {
        if !mark[p] {
            let mut m = p * p;
            while m <= n { mark[m] = true; m += p; }
        }
        p += 1;
    }
    (2..=n).filter(|&i| !mark[i]).collect()
}

fn main() {
    let n = 50;
    let primes = sieve(n);
    println!("Primes up to {} ({} found): {:?}", n, primes.len(), primes);
}`,
}

const SIEVE_SAMPLES = [
  { name: 'N = 50',   description: 'Primes up to 50 (15 total)',      stdin: '', expected: '' },
  { name: 'N = 100',  description: 'Primes up to 100 (25 total)',     stdin: '', expected: '' },
  { name: 'N = 2',    description: 'Edge case — only 2',              stdin: '', expected: '' },
]

const activeLinesFor = lineMap(CODE, {
  init: {
    pseudo: 'let mark[2..N]', c: 'calloc(', cpp: 'mark(N + 1', python: 'mark = [False]',
    java: 'boolean[] mark', rust: 'let mut mark',
  },
  prime: {
    pseudo: 'if not mark[p]', c: 'if (mark[p]) continue;', cpp: 'if (mark[p]) continue;',
    python: 'if not mark[p]', java: 'if (mark[p]) continue;', rust: 'if !mark[p]',
  },
  cross: {
    pseudo: 'mark[m] = true', c: 'mark[m] = true;', cpp: 'mark[m] = true;',
    python: 'mark[m] = True', java: 'mark[(int) m] = true;', rust: 'mark[m] = true;',
  },
  done: {
    pseudo: 'primes = {', c: 'out[k++] = i;', cpp: 'primes.push_back(i);',
    python: 'return [i for i', java: 'primes.add(i);', rust: '(2..=n)',
  },
})

function Grid({ state, p, mark, n }) {
  const cols = n <= 100 ? 12 : n <= 400 ? 15 : 20
  return (
    <div>
      <div
        className='topic-sieve grid gap-1'
        // up to `cols` columns, fewer where a three-digit number would not fit
        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(max(2rem, calc((100% - ${(cols - 1) * 0.25}rem) / ${cols} - 0.5px)), 1fr))` }}
      >
        {state.map((s, i) => {
          if (i < 2) return null
          const cls =
            s === 'prime' ? '!bg-[var(--hot)] font-medium' :
            s === 'composite' ? 'cell-off line-through' :
            ''
          const ring = i === p ? 'cell-good' : i === mark ? 'cell-bad' : ''
          return (
            <div
              key={i}
              className={`cell aspect-square !rounded-lg text-sm ${cls} ${ring}`}
            >
              {i}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Sieve() {
  const [n, setN] = useState(120)
  const frames = useMemo(() => buildSieve(n), [n])
  const [idx, setIdx] = useState(0)
  const { reset, controls } = useStepEngine({
    frames: frames,
    onFrame: setIdx,
  })
  useEffect(() => { reset() /* eslint-disable-next-line */ }, [n])
  const f = frames[idx] || frames[0]
  const primeCount = f.state.filter(s => s === 'prime').length
  const twins = useMemo(() => twinPrimes(f.state, n), [f.state, n])
  const pntEst = pntEstimate(n)
  const finalCount = frames[frames.length - 1].state.filter(s => s === 'prime').length
  const density = n > 1 ? (finalCount / (n - 1)) * 100 : 0

  return (
    <>
      <VisualiserSection>
        <VizPanel>
          <Grid state={f.state} p={f.p} mark={f.mark} n={n} />
          <Now>{f.msg}</Now>
          <Facts>
            <Fact label='Primes so far' tone='amber'>{primeCount}</Fact>
            <Fact label='In all'>{finalCount}</Fact>
            <Fact label='Guess, N / ln N'>{pntEst}</Fact>
            <Fact label='Share'>{density.toFixed(1)}%</Fact>
            <Fact label='Twins'>{twins.length}</Fact>
            <Fact label='Stops at √N'>{Math.floor(Math.sqrt(n))}</Fact>
          </Facts>
          <Legend>
            <Chip tone='amber'>prime</Chip>
            <Chip tone='gray'>not checked yet</Chip>
            <Chip tone='emerald'>its multiples go</Chip>
            <Chip tone='rose'>being crossed out</Chip>
          </Legend>
        </VizPanel>
        <ControlsPanel>
          <StepControls {...controls} />
          <Field label='Numbers up to'>
            <IntInput min={10} max={600} value={n} onChange={setN} />
          </Field>
        </ControlsPanel>
      </VisualiserSection>

      <ExplanationBlock>
        <p>
          Around 240 BC Eratosthenes of Cyrene noticed that if you list
          all integers from 2 to N and repeatedly cross out multiples of
          the smallest surviving number, whatever remains is exactly the
          set of primes up to N.
        </p>
        <p>
          Two optimisations turn this into the algorithm you'd actually
          ship. First, you only need to sieve up to <TeX tex='\sqrt{N}' /> —
          any composite <TeX tex='c \le N' /> has a prime factor no larger
          than <TeX tex='\sqrt c' />. Second, when you sieve a new prime{' '}
          <TeX tex='p' />, start at <TeX tex='p^2' /> rather than{' '}
          <TeX tex='2p' />: every smaller multiple of <TeX tex='p' /> was
          already crossed out by a smaller prime.
        </p>
        <p>
          Total work: <TeX tex='O(N \log \log N)' /> — nearly linear,
          which is why the sieve stays the go-to method for primes up to{' '}
          <TeX tex='\sim 10^9' />.
        </p>
      </ExplanationBlock>

      <section>
        <h2 className='text-h2 font-semibold'>Primes that come <span className='serif-accent text-grad'>in twos</span></h2>
        <p className='mt-4 max-w-[62ch] text-body text-ink-2'>
          Two primes that differ by exactly 2, like 11 and 13, are twins.
          Nobody has proved yet that they never run out. These are all of them up to {n}.
        </p>
        <ul className='mt-6 flex flex-wrap gap-2'>
          {twins.map(([a, b]) => <li key={a} className='rounded-xl bg-[color-mix(in_srgb,var(--fuchsia)_16%,transparent)] px-3.5 py-2 font-mono text-base'>{a}, {b}</li>)}
        </ul>
      </section>

      <section>
        <h2 className='text-h2 font-semibold'>Two <span className='serif-accent text-grad'>variants</span></h2>
        <ul className='topic-prose mt-4 max-w-[72ch] space-y-3 text-body text-ink-2'>
          <li>
            <b>Linear (Euler) sieve</b> — each composite is crossed by
            its <i>smallest</i> prime factor exactly once, giving{' '}
            <TeX tex='O(N)' /> time at the cost of a slightly more
            careful loop.
          </li>
          <li>
            <b>Segmented sieve</b> — for large N that doesn't fit in
            RAM, sieve in windows of size <TeX tex='\sqrt N' /> using
            only the primes found in the first window as "wheels".
          </li>
          <li>
            <b>Wheel factorisation</b> — pre-skip multiples of 2, 3,
            5, 7 so the inner loop only touches candidates coprime to
            210. Cuts constant factor by ~4×.
          </li>
          <li>
            <b>Sieve of Atkin</b> — <TeX tex='O(N / \log\log N)' />{' '}
            using quadratic forms; asymptotically faster but the
            constants are worse until <TeX tex='N > 10^{10}' />.
          </li>
        </ul>
      </section>

      <MultiLangCode title='Sieve of Eratosthenes' code={CODE} samples={SIEVE_SAMPLES} activeLines={activeLinesFor(f?.phase)} />

      <ComplexityTable rows={[
        { op: 'Sieve of Eratosthenes', best: 'O(N \\log \\log N)', avg: 'O(N \\log \\log N)', worst: 'O(N \\log \\log N)', space: 'O(N)' },
        { op: 'Linear (Euler) Sieve',  best: 'O(N)',              avg: 'O(N)',              worst: 'O(N)',              space: 'O(N)' },
        { op: 'Trial division per q',  best: 'O(1)',              avg: 'O(\\sqrt q)',        worst: 'O(\\sqrt q)',        space: 'O(1)' },
        { op: 'Miller–Rabin (per q)',  best: 'O(k \\log^2 q)',    avg: 'O(k \\log^2 q)',    worst: 'O(k \\log^3 q)',    space: 'O(1)' },
      ]} />

      <RealWorldCard>
        <p>
          The sieve underpins the pre-compute step in most competitive-
          programming number-theory templates (smallest prime factor,
          Möbius, Euler totient). At crypto scale, once you need primes
          above 2<sup>2048</sup> you switch to Miller–Rabin because a
          10<sup>600</sup>-size bit array is not a thing.
        </p>
        <p>
          Every <code>ssh-keygen -t rsa</code>, TLS handshake key
          generation, and hashcash-style proof-of-work touches primality
          testing — but always probabilistic, never sieve.
        </p>
      </RealWorldCard>
    </>
  )
}
