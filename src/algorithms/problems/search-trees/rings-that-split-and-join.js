const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const calling = (n) => (n === 1 ? '1 call' : `${n} calls`)
// Who calls whom, if the children of each list form a ring
const fromRings = (...rings) => {
  const calls = []
  for (const ring of rings) ring.forEach((x, i) => { calls[x - 1] = ring[(i + 1) % ring.length] })
  return calls
}
const ringsOf = (calls) => {
  const seen = new Set(), rings = []
  for (let x = 1; x <= calls.length; x++) if (!seen.has(x)) {
    const ring = []
    for (let y = x; !seen.has(y); y = calls[y - 1]) { seen.add(y); ring.push(y) }
    rings.push(ring)
  }
  return rings
}
// The same order of 1 to n every time, well mixed
const mixed = (n) => {
  const out = range(1, n + 1)
  let seed = 12345
  for (let i = n - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    const k = Math.floor((seed / 2147483648) * (i + 1))
    ;[out[i], out[k]] = [out[k], out[i]]
  }
  return out
}
// The children as dots, each of the first rings as a circle. With many rings all lie on one circle.
const spots = (calls) => {
  const rings = ringsOf(calls), groups = rings.length > 2 ? [rings.flat()] : rings, pos = []
  let from = 0
  for (const group of groups) {
    const radius = group.length < 2 ? 0 : 0.5 / Math.sin(Math.PI / group.length)
    group.forEach((x, i) => {
      const turn = (2 * Math.PI * i) / group.length - Math.PI / 2
      pos[x - 1] = [from + radius + radius * Math.cos(turn), radius * Math.sin(turn)]
    })
    from += 2 * radius + 1
  }
  return pos
}
const graph = (after, pos, tone = {}, way = []) => ({
  nodes: pos.map((_, i) => i + 1), pos,
  edges: pos.map((_, i) => [i, after[i + 1] - 1]).filter(([a, b]) => a !== b),
  notes: Object.fromEntries(pos.map((_, i) => [i, after[i + 1] === i + 1 ? 'itself' : '']).filter(([, s]) => s)),
  tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.map((x) => x - 1)])),
  paths: way.length ? { good: way.map(([a, b]) => [a - 1, b - 1]) } : {},
})
// The children who get to know it, from a until b or until the news is back at a
const walk = (after, a, b) => {
  const way = []
  let x = a
  while (x !== b) { way.push([x, after[x]]); x = after[x]; if (x === a) return { way, count: -1 } }
  return { way, count: way.length }
}
const swap = (row, a, b) => { [row[a], row[b]] = [row[b], row[a]] }

export default {
  rank: 13015,
  title: 'Rings that split and join',
  also: ['permutation cycles with swaps', 'dynamic cycles of a permutation', 'distance on a changing cycle'],
  level: 'very hard',
  sections: ['linked-lists', 'graph-search'],
  parts: { 'search-trees': 'trees-that-split-and-join', 'linked-lists': 'rings', 'graph-search': 'cycles' },
  tags: ['tree', 'randomness', 'cycle finding', 'divide and conquer'],
  topics: ['trees'],
  about: 'Each child of a school phones exactly one other when there is news. Sometimes two exchange numbers. How many calls until somebody knows?',

  task: [
    'In a school every child has one phone number: that of the child it calls when there is news. Each child is called by exactly one. The children are numbered from 1, and `calls` lists whom child 1 calls, whom child 2 calls and so on. Somebody may also have its own number.',
    'Then follow `steps`, each with three numbers. `[1, a, b]` means that `a` and `b` exchange the numbers they have. From then on `a` calls whom `b` has called, and the other way round. `[2, a, b]` is a question: child `a` has some news and begins to phone. After how many calls does `b` know it?',
    'If `a` and `b` are the same child, no call is needed. If the news never gets to `b`, the answer is -1. Return the answers to all questions, one after the other.',
  ],
  call: {
    name: 'callsNeeded',
    takes: {
      calls: { type: 'int[]', label: 'Whom child 1, 2 and so on calls', min: 1, max: 200000, least: 1, upTo: 200000, most: 9 },
      steps: { type: 'int[][]', label: 'Steps', min: 1, max: 200000, least: 1, upTo: 12000, most: 8 },
    },
    gives: 'int[]',
    valid({ calls, steps }) {
      const n = calls.length, called = new Set()
      for (const x of calls) {
        if (x > n) return `There is no child ${x}. The list has ${n} children.`
        if (called.has(x)) return `Child ${x} is called by two children. Each one is called by exactly one.`
        called.add(x)
      }
      for (const step of steps) {
        if (step.length !== 3 || step[0] > 2) return 'Each step is [1, a, b] for an exchange or [2, a, b] for a question.'
        if (step[1] > n || step[2] > n) return `There is no child ${Math.max(step[1], step[2])}. The list has ${n} children.`
      }
    },
  },
  examples: [
    { in: { calls: [5, 1, 8, 9, 3, 4, 6, 2, 7], steps: [[2, 1, 8], [2, 1, 4], [1, 8, 4], [2, 1, 4], [1, 1, 4], [2, 8, 1], [2, 4, 8]] }, out: [3, -1, 7, -1, 3], why: '1 calls 5, 5 calls 3 and 3 calls 8. Child 4 is in another ring until 8 and 4 exchange their numbers. The second exchange splits the ring again.' },
    { in: { calls: [1, 2, 3], steps: [[2, 1, 2], [1, 1, 2], [2, 1, 2], [2, 3, 3]] }, out: [-1, 1, 0], why: 'At first everybody has its own number. After the exchange 1 and 2 call each other. 3 knows its own news without a call.' },
    { in: { calls: [3, 1, 4, 2], steps: [[2, 4, 3], [1, 3, 2], [2, 4, 3]] }, out: [3, -1], why: '4 calls 2, 2 calls 1 and 1 calls 3. After the exchange 3 calls 1 and 1 calls 3, so they are among themselves.' },
  ],
  limits: [
    { is: '1 to 200,000 children', so: 'A single ring can hold all of them. Following the calls of one question then takes up to 199,999 steps.' },
    { is: '1 to 12,000 steps', so: 'They name 24,000 children at most. All others only pass the news on.' },
  ],
  hints: [
    'What happens to a ring if two of its children exchange their numbers? And if the two are in different rings?',
    'Lay a ring out as a row, cut open anywhere. Then a question is about two places in this row. And an exchange only needs a few cuts behind a and b, and the parts joined in another order.',
    'A row that can be cut and joined quickly is a balanced tree in which every branch knows its size. How does a child find out its place in the row, if it only knows who sits above it?',
  ],
  asks: {
    views: { rings: { type: 'graph', label: 'who calls whom', directed: true } },
    *steps({ calls }) {
      const pos = spots(calls), after = [0, ...calls]
      yield { say: 'Nine children, and each calls exactly one other. That makes two rings.', rings: graph(after, pos) }
      const one = walk(after, 1, 8)
      yield { say: 'The first question: 1 has news. It calls 5, then 5 calls 3, and 3 calls 8. That is 3 calls.', rings: graph(after, pos, { good: [1, 5, 3, 8] }, one.way) }
      yield { say: '4 is in the other ring. The news comes back to 1 and never gets there: -1.', rings: graph(after, pos, { now: [1], bad: [4] }) }
      swap(after, 8, 4)
      yield { say: '8 and 4 exchange their numbers. Now 8 calls 9 and 4 calls 2, and both rings have become one.', rings: graph(after, pos, { now: [8, 4], pair: [9, 2] }, [[8, 9], [4, 2]]) }
      yield { say: 'The same question again. Now the news gets from 1 to 4 with 7 calls.', rings: graph(after, pos, { good: [1, 5, 3, 8, 9, 7, 6, 4] }, walk(after, 1, 4).way) }
      swap(after, 1, 4)
      yield { say: '1 and 4 exchange. Both are in the same ring, so it splits: 1 and 2 are among themselves.', rings: graph(after, pos, { now: [1, 4], pair: [2, 5] }, [[1, 2], [4, 5]]) }
      yield { say: 'From 8 there is no way to 1 any more, and from 4 to 8 there are 3 calls. The answers: 3, -1, 7, -1, 3.', rings: graph(after, pos, { good: [4, 5, 3, 8] }, walk(after, 4, 8).way) }
    },
  },
  hidden: [
    { name: 'One child alone', in: { calls: [1], steps: [[2, 1, 1]] }, breaks: 'Counting the call to itself. The child has the news already before it begins to phone.', catches: ['Counts a full round for the same child'] },
    { name: 'The other way round the ring', in: { calls: [4, 1, 2, 5, 3], steps: [[2, 1, 2], [2, 2, 1]] }, breaks: 'Counting against the direction of the calls. 2 calls 1 directly, but 1 needs four calls to get to 2.', catches: ['Counts the other way round', 'Gives up at the end of the row'] },
    { name: 'The same two exchange twice', in: { calls: [2, 3, 4, 5, 1], steps: [[1, 2, 5], [2, 2, 3], [1, 2, 5], [2, 2, 3]] }, breaks: 'Leaving a ring as it is when both belong to it. The first exchange splits it, the second one joins it again.', catches: ['Never splits a ring', 'Does all exchanges first'] },
    { name: 'Numbers, not places', in: { calls: [2, 3, 4, 1], steps: [[1, 1, 3], [2, 1, 3], [2, 1, 4]] }, breaks: 'Letting the two children change their places in the ring. Only whom they call is exchanged, so 1 and 4 are alone with each other.', catches: ['Lets the children change places'] },
    { name: 'The same child twice', in: { calls: [3, 4, 2, 1], steps: [[2, 3, 3], [1, 4, 4], [2, 1, 4], [2, 4, 4]] }, breaks: 'Waiting until the news has gone round once. Who asks for itself needs no call.', catches: ['Counts a full round for the same child'] },
    { name: 'Questions between exchanges', in: { calls: [1, 2, 3, 4], steps: [[1, 1, 2], [2, 1, 3], [1, 2, 3], [2, 1, 3], [1, 1, 4], [2, 1, 3]] }, breaks: 'Doing all exchanges first. Each question is about the rings at that moment.', catches: ['Does all exchanges first'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Following the calls. On average a question passes about 67,000 children.', catches: ['follow-the-calls'] },
    { name: 'Largest size, once round the ring', size: 200000, make: 'worst', want: ({ calls, steps }) => steps.filter(([kind]) => kind === 2).map(() => calls.length - 1), breaks: 'Following the calls. All children form one ring, and each question is about the child that hears it last.', catches: ['follow-the-calls'] },
    { name: 'Largest size, everybody alone', size: 200000, make: (r, n) => ({ calls: range(1, n + 1), steps: r.list(Math.min(12000, n), () => [r.int(1, 2), r.int(1, n), r.int(1, n)]) }), breaks: 'Working out all rings again after each exchange. There are nearly 200,000 of them.' },
    { name: 'Largest size, exchanges only', size: 200000, make: (r, n) => ({ calls: fromRings(r.shuffle(range(1, n + 1))), steps: range(0, Math.min(12000, n)).map((i, _, all) => [i < all.length - 1 ? 1 : 2, r.int(1, n), r.int(1, n)]) }), breaks: 'A tree that gets deeper with each exchange. Nearly 12,000 cuts and joins come before the only question.' },
  ],
  random(r, n = r.int(1, 9)) {
    const few = n < 20, near = Math.min(n, few ? r.pick([3, 9]) : n)
    return { calls: r.shuffle(range(1, n + 1)), steps: r.list(few ? r.int(1, 8) : Math.min(12000, n), () => [r.chance(few ? 0.5 : 0.1) ? 1 : 2, r.int(1, near), r.int(1, near)]) }
  },
  worst(n) {
    const ring = mixed(n), q = Math.min(12000, n)
    return { calls: fromRings(ring), steps: range(0, q).map((i) => {
      const k = Math.floor(i / 5) % n
      if (i % 5 < 2 && 5 * Math.floor(i / 5) + 1 < q) return [1, ring[k], ring[(k + (n >> 1)) % n]]
      const at = (i * 31) % n
      return [2, ring[at], ring[(at + n - 1) % n]]
    }) }
  },

  approaches: [
    {
      id: 'follow-the-calls',
      name: 'Follow the calls one by one',
      time: 'O(n · q)', growth: false, space: 'O(n)',
      cost: 'An exchange takes one step. But a question can go round a ring of all n children, and with q = 12,000 of them that makes up to 2.4 billion steps.',
      idea: [
        'Keep in a list whom each child calls. An exchange changes two entries.',
        'For a question begin at `a` and go from each child to the one it calls, until `b` comes. If you are back at `a` first, `b` is in another ring.',
      ],
      right: 'Each child is called by exactly one. So the way from `a` can only close at `a` itself, and until then no child comes twice. If `b` has not been there by then, it never will be.',
      use: 'For short rings or when there are only a few questions. Exchanges cost nothing here.',
      views: { rings: { type: 'graph', label: 'who calls whom', directed: true }, out: { type: 'row', label: 'answers so far', index: false } },
      *steps({ calls, steps }) {
        const pos = spots(calls), after = [0, ...calls], out = []
        yield { at: 'begin', say: 'Each child knows whom it calls. Nothing else is stored.', rings: graph(after, pos), out: { cells: [] } }
        for (const [kind, a, b] of steps) {
          if (kind === 1) {
            swap(after, a, b)
            yield { at: 'exchange', say: a === b ? `${a} exchanges with itself. Nothing changes.` : `${a} and ${b} exchange. Now ${a} calls ${after[a] === a ? 'itself' : after[a]}, and ${b} calls ${after[b] === b ? 'itself' : after[b]}.`, rings: graph(after, pos, { now: [a, b] }), out: { cells: [...out] } }
            continue
          }
          const { way, count } = walk(after, a, b)
          out.push(count)
          const names = way.map(([, x]) => x)
          yield { at: ['ask', ...(way.length ? ['call'] : []), ...(count < 0 ? ['never'] : []), 'answer'], say: a === b ? `${a} asks for itself. No call is needed: 0.` : count < 0 ? `From ${a} to ${b}: ${names.length === 1 ? `${a} calls itself` : `the news goes to ${listed(names.slice(0, -1))} and is back at ${a}`}. ${b} never hears it: -1.` : `From ${a} to ${b}: ${names.length === 1 ? 'that is who gets the first call' : `the news goes to ${listed(names)}`}. ${calling(count)}.`, rings: graph(after, pos, { [count < 0 ? 'pair' : 'good']: [...new Set([a, ...names])], ...(count < 0 ? { bad: [b] } : {}) }, count < 0 ? [] : way), out: { cells: [...out], tone: { now: [out.length - 1] } } }
        }
        yield { at: 'done', say: out.length ? `All steps are done. Return ${out.length === 1 ? 'the only answer' : `the ${out.length} answers`}.` : 'There was no question, so the list stays empty.', rings: graph(after, pos), out: { cells: [...out], tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
def calls_needed(calls, steps):
    after, out = [0] + calls, []                   #@ begin
    for kind, a, b in steps:
        if kind == 1:
            after[a], after[b] = after[b], after[a]   #@ exchange
            continue
        child, count = a, 0                        #@ ask
        while child != b:
            child = after[child]                   #@ call
            count += 1                             #@ call
            if child == a:
                count = -1                         #@ never
                break
        out.append(count)                          #@ answer
    return out                                     #@ done
`,
        js: `
function callsNeeded(calls, steps) {
  const after = [0, ...calls], out = [];           //@ begin
  for (const [kind, a, b] of steps) {
    if (kind === 1) {
      [after[a], after[b]] = [after[b], after[a]];   //@ exchange
      continue;
    }
    let child = a, count = 0;                      //@ ask
    while (child !== b) {
      child = after[child];                        //@ call
      count++;                                     //@ call
      if (child === a) {
        count = -1;                                //@ never
        break;
      }
    }
    out.push(count);                               //@ answer
  }
  return out;                                      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] callsNeeded(int[] calls, int[][] steps) {
    int[] after = new int[calls.length + 1], out = new int[steps.length];
    System.arraycopy(calls, 0, after, 1, calls.length);   //@ begin
    int size = 0;
    for (int[] step : steps) {
      int a = step[1], b = step[2];
      if (step[0] == 1) {
        int number = after[a];                     //@ exchange
        after[a] = after[b];                       //@ exchange
        after[b] = number;                         //@ exchange
        continue;
      }
      int child = a, count = 0;                    //@ ask
      while (child != b) {
        child = after[child];                      //@ call
        count++;                                   //@ call
        if (child == a) {
          count = -1;                              //@ never
          break;
        }
      }
      out[size++] = count;                         //@ answer
    }
    return Arrays.copyOf(out, size);               //@ done
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> callsNeeded(const vector<int>& calls, const vector<vector<int>>& steps) {
  vector<int> after = {0}, out;
  after.insert(after.end(), calls.begin(), calls.end());   //@ begin
  for (const auto& step : steps) {
    int a = step[1], b = step[2];
    if (step[0] == 1) {
      swap(after[a], after[b]);                    //@ exchange
      continue;
    }
    int child = a, count = 0;                      //@ ask
    while (child != b) {
      child = after[child];                        //@ call
      count++;                                     //@ call
      if (child == a) {
        count = -1;                                //@ never
        break;
      }
    }
    out.push_back(count);                          //@ answer
  }
  return out;                                      //@ done
}
`,
      },
    },
    {
      id: 'short-rings-in-batches',
      name: 'Shorten the rings, one batch of steps at a time',
      time: 'O(n + q · √q)', growth: false, space: 'O(n + q)',
      cost: 'Once all n children are passed. Then each batch of 512 steps goes over at most 24,000 children that are named anywhere, and each question over at most 1,024 that are named in its batch.',
      idea: [
        'All steps are known from the beginning. A child that no step names only passes the news on. So take it out of its ring and let the one before it count one call more.',
        'For the named ones store who comes next among them and after how many calls. What a child has stored there belongs to its number. So an exchange just exchanges these two entries.',
        'Still, 24,000 named children are many for one question. Therefore take the steps in batches of 512 and shorten the rings once more for each batch, to those at most 1,024 children that it names.',
      ],
      right: 'Between two named children the news takes the same way as long as nobody on it exchanges numbers, and only named children do that. So the stored number of calls stays true for the whole batch. With an exchange the whole way up to the next named child changes hands, since it begins with the number that is handed over.',
      use: 'When all steps are known in advance. It needs only lists, and in some languages it is as quick as the tree.',
      views: { rings: { type: 'graph', label: 'who calls whom', directed: true }, short: { type: 'grid', label: 'the short rings', look: 'table' }, out: { type: 'row', label: 'answers so far', index: false } },
      *steps({ calls, steps }) {
        const pos = spots(calls), real = [0, ...calls], out = []
        const shorten = (after, far, part) => {
          const named = new Set(part.flatMap(([, a, b]) => [a, b])), next = [], gap = []
          for (const x of named) {
            let y = after[x], d = far[x]
            while (!named.has(y)) { d += far[y]; y = after[y] }
            next[x] = y
            gap[x] = d
          }
          return [next, gap, [...named].sort((a, b) => a - b)]
        }
        const table = ([next, gap, named], tone = {}) => ({ top: named, left: ['next', 'calls'], rows: [named.map((x) => next[x]), named.map((x) => gap[x])], tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.flatMap((x) => [[0, named.indexOf(x)], [1, named.indexOf(x)]])])) })
        const all = shorten(real, real.map(() => 1), steps), others = range(1, calls.length + 1).filter((x) => !all[2].includes(x))
        yield { at: 'all', say: `The steps name only ${listed(all[2])}. ${others.length ? 'The others pass the news on, so take them out and count their calls.' : 'That is everybody, so no ring gets shorter.'}`, rings: graph(real, pos, { now: all[2], gone: others }), short: table(all), out: { cells: [] } }
        let batch = all
        for (let start = 0; start < steps.length; start += 512) {
          const part = steps.slice(start, start + 512)
          batch = shorten(all[0], all[1], part)
          yield { at: 'batch', say: `The batch has ${part.length === 1 ? 'one step' : `${part.length} steps`}. For ${batch[2].length === 1 ? 'the child' : `the ${batch[2].length} children`} in it the table tells who is the next of them, and after how many calls.`, short: table(batch) }
          for (const [kind, a, b] of part) {
            if (kind === 1) {
              for (const row of [real, all[0], all[1], batch[0], batch[1]]) swap(row, a, b)
              yield { at: 'exchange', say: a === b ? `${a} exchanges with itself. Nothing changes.` : `${a} and ${b} exchange their columns. Now it is ${calling(batch[1][a])} from ${a} to ${batch[0][a]}, and ${batch[1][b]} from ${b} to ${batch[0][b]}.`, rings: graph(real, pos, { now: [a, b], gone: others }), short: table(batch, { now: [a, b] }), out: { cells: [...out] } }
              continue
            }
            let x = a, count = 0
            const jumps = []
            while (x !== b) { count += batch[1][x]; jumps.push(x); x = batch[0][x]; if (x === a) { count = -1; break } }
            out.push(count)
            const sum = jumps.map((y) => batch[1][y])
            yield { at: ['ask', ...(jumps.length ? ['jump'] : []), ...(count < 0 ? ['never'] : []), 'answer'], say: a === b ? `${a} asks for itself: 0.` : count < 0 ? `From ${a} the table leads back to ${a} without passing ${b}. So the answer is -1.` : `From ${a} to ${b} ${sum.length === 1 ? 'it is a single jump' : `there are ${sum.length} jumps, ${sum.join(' + ')}`}: ${calling(count)}.`, rings: graph(real, pos, { [count < 0 ? 'pair' : 'good']: [a, b, ...jumps], gone: others }, count < 0 ? [] : walk(real, a, b).way), short: table(batch, { [count < 0 ? 'pair' : 'good']: jumps }), out: { cells: [...out], tone: { now: [out.length - 1] } } }
          }
        }
        yield { at: 'done', say: out.length ? `All steps are done. ${out.length === 1 ? 'The answer is' : 'The answers are'} ${out.join(', ')}.` : 'There was no question, so the list stays empty.', rings: graph(real, pos), short: table(batch), out: { cells: [...out], tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
def calls_needed(calls, steps):
    size = len(calls) + 1
    named = [False] * size

    def shorten(after, far, part):
        these = {x for _, a, b in part for x in (a, b)}
        following, gap = [0] * size, [0] * size
        for x in these:
            named[x] = True
        for x in these:
            y, count = after[x], far[x]
            while not named[y]:
                count += far[y]
                y = after[y]
            following[x], gap[x] = y, count
        for x in these:
            named[x] = False
        return following, gap

    after, far = shorten([0] + calls, [1] * size, steps)   #@ all
    out = []
    for start in range(0, len(steps), 512):
        part = steps[start:start + 512]
        near, gap = shorten(after, far, part)      #@ batch
        for kind, a, b in part:
            if kind == 1:
                for row in (after, far, near, gap):   #@ exchange
                    row[a], row[b] = row[b], row[a]   #@ exchange
                continue
            child, count = a, 0                    #@ ask
            while child != b:
                count += gap[child]                #@ jump
                child = near[child]                #@ jump
                if child == a:
                    count = -1                     #@ never
                    break
            out.append(count)                      #@ answer
    return out                                     #@ done
`,
        js: `
function callsNeeded(calls, steps) {
  const size = calls.length + 1, named = new Uint8Array(size);

  function shorten(after, far, part) {
    const following = new Int32Array(size), gap = new Int32Array(size);
    for (const [, a, b] of part) named[a] = named[b] = 1;
    for (const [, a, b] of part) {
      for (const x of [a, b]) {
        let y = after[x], count = far[x];
        while (!named[y]) {
          count += far[y];
          y = after[y];
        }
        following[x] = y;
        gap[x] = count;
      }
    }
    for (const [, a, b] of part) named[a] = named[b] = 0;
    return [following, gap];
  }

  const [after, far] = shorten([0, ...calls], Array(size).fill(1), steps);   //@ all
  const out = [];
  for (let start = 0; start < steps.length; start += 512) {
    const part = steps.slice(start, start + 512);
    const [near, gap] = shorten(after, far, part);   //@ batch
    for (const [kind, a, b] of part) {
      if (kind === 1) {
        for (const row of [after, far, near, gap]) {   //@ exchange
          [row[a], row[b]] = [row[b], row[a]];     //@ exchange
        }
        continue;
      }
      let child = a, count = 0;                    //@ ask
      while (child !== b) {
        count += gap[child];                       //@ jump
        child = near[child];                       //@ jump
        if (child === a) {
          count = -1;                              //@ never
          break;
        }
      }
      out.push(count);                             //@ answer
    }
  }
  return out;                                      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] callsNeeded(int[] calls, int[][] steps) {
    int size = calls.length + 1, found = 0;
    int[] first = new int[size], ones = new int[size], out = new int[steps.length];
    System.arraycopy(calls, 0, first, 1, calls.length);
    Arrays.fill(ones, 1);
    int[][] all = shorten(first, ones, steps);     //@ all
    for (int start = 0; start < steps.length; start += 512) {
      int[][] part = Arrays.copyOfRange(steps, start, Math.min(steps.length, start + 512));
      int[][] near = shorten(all[0], all[1], part);   //@ batch
      for (int[] step : part) {
        int a = step[1], b = step[2];
        if (step[0] == 1) {
          for (int[] row : new int[][] {all[0], all[1], near[0], near[1]}) {   //@ exchange
            int entry = row[a];                    //@ exchange
            row[a] = row[b];                       //@ exchange
            row[b] = entry;                        //@ exchange
          }
          continue;
        }
        int child = a, count = 0;                  //@ ask
        while (child != b) {
          count += near[1][child];                 //@ jump
          child = near[0][child];                  //@ jump
          if (child == a) {
            count = -1;                            //@ never
            break;
          }
        }
        out[found++] = count;                      //@ answer
      }
    }
    return Arrays.copyOf(out, found);              //@ done
  }

  static int[][] shorten(int[] after, int[] far, int[][] part) {
    boolean[] named = new boolean[after.length];
    int[] following = new int[after.length], gap = new int[after.length];
    for (int[] step : part) named[step[1]] = named[step[2]] = true;
    for (int[] step : part) {
      for (int x : new int[] {step[1], step[2]}) {
        int y = after[x], count = far[x];
        while (!named[y]) {
          count += far[y];
          y = after[y];
        }
        following[x] = y;
        gap[x] = count;
      }
    }
    return new int[][] {following, gap};
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Row = vector<int>;

pair<Row, Row> shorten(const Row& after, const Row& far, const vector<Row>& part) {
  Row following(after.size()), gap(after.size());
  vector<char> named(after.size());
  for (const Row& step : part) named[step[1]] = named[step[2]] = true;
  for (const Row& step : part) {
    for (int x : {step[1], step[2]}) {
      int y = after[x], count = far[x];
      while (!named[y]) {
        count += far[y];
        y = after[y];
      }
      following[x] = y;
      gap[x] = count;
    }
  }
  return {following, gap};
}

vector<int> callsNeeded(const vector<int>& calls, const vector<vector<int>>& steps) {
  Row first = {0}, out;
  first.insert(first.end(), calls.begin(), calls.end());
  auto [after, far] = shorten(first, Row(first.size(), 1), steps);   //@ all
  for (size_t start = 0; start < steps.size(); start += 512) {
    size_t end = min(steps.size(), start + 512);
    vector<Row> part(steps.begin() + start, steps.begin() + end);
    auto [near, gap] = shorten(after, far, part);   //@ batch
    for (const Row& step : part) {
      int a = step[1], b = step[2];
      if (step[0] == 1) {
        for (Row* row : {&after, &far, &near, &gap}) {   //@ exchange
          swap((*row)[a], (*row)[b]);              //@ exchange
        }
        continue;
      }
      int child = a, count = 0;                    //@ ask
      while (child != b) {
        count += gap[child];                       //@ jump
        child = near[child];                       //@ jump
        if (child == a) {
          count = -1;                              //@ never
          break;
        }
      }
      out.push_back(count);                        //@ answer
    }
  }
  return out;                                      //@ done
}
`,
      },
    },
    {
      id: 'rings-as-trees',
      name: 'Keep each ring as a tree that can be cut',
      time: 'O(n + q · log n)', growth: false, space: 'O(n)',
      cost: 'A tree of 200,000 children with random ranks is about 40 levels deep. A question climbs up twice, an exchange makes two cuts and up to three joins, and each goes along one way.',
      idea: [
        'Cut each ring open and lay it out as a row. If `a` and `b` are in the same row, the answer is the difference of their places. If `b` comes before `a`, the way leads over the end of the row, and the size of the ring is added.',
        'Now an exchange. In one row X `a` Y `b` Z the child `a` goes on with Z and `b` with Y. So cut behind both and join X `a` with Z. Y `b` is a ring of its own. With two rows, X `a` Y and U `b` V, the parts make one ring: X `a` V U `b` Y.',
        'So we need rows that can be cut and joined. Hang the children into a tree, the row from left to right, and note the size of each branch. A child finds its place by climbing up and counting what hangs on the left. Random ranks, the highest on top, keep the tree flat.',
      ],
      right: 'After an exchange only two children call somebody else, and both changes are exactly at the cuts. Inside the parts X, Y, Z, U and V every call stays. Where a ring is cut open does not matter, because places are only compared, and the end of a row goes on at its beginning. And two children are in the same ring exactly if they have the same top.',
      use: 'When the steps come one after the other and are not known before. The same trees can also keep a sum or a maximum for each ring.',
      views: { rows: { type: 'row', label: 'each ring as a row', index: false }, trees: { type: 'tree', label: 'the same rows as trees' }, out: { type: 'row', label: 'answers so far', index: false } },
      *steps({ calls, steps }) {
        const n = calls.length, rank = [0, 40, 75, 90, 60, 55, 30, 85, 70, 20], left = Array(n + 1).fill(0), right = Array(n + 1).fill(0), above = Array(n + 1).fill(0), out = []
        const reads = (x) => (x ? [...reads(left[x]), x, ...reads(right[x])] : [])
        const join = (a, b) => {
          if (!a || !b) return a || b
          if (rank[a] > rank[b]) { right[a] = join(right[a], b); above[right[a]] = a; return a }
          left[b] = join(a, left[b])
          above[left[b]] = b
          return b
        }
        const cut = (x) => {
          let a = x, b = right[x], child = x, up = above[x]
          right[x] = above[x] = above[b] = 0
          while (up) {
            const higher = above[up]
            above[up] = 0
            if (right[up] === child) { right[up] = a; above[a] = up; a = up } else { left[up] = b; above[b] = up; b = up }
            child = up
            up = higher
          }
          return [a, b]
        }
        const top = (x) => { while (above[x]) x = above[x]; return x }
        const draw = (tops, tone = {}) => {
          const parts = tops.filter(Boolean).map(reads), cells = parts.flat()
          let from = 0
          const span = Object.fromEntries(parts.map((part, i) => { const at = [from, from + part.length - 1]; from += part.length; return ['ABCDEFGHIJ'[i], at] }))
          return { rows: { cells, span, tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.map((x) => cells.indexOf(x))])) }, trees: { cells: range(1, n + 1), kids: range(1, n + 1).map((x) => [left[x] ? left[x] - 1 : null, right[x] ? right[x] - 1 : null]), root: tops.filter(Boolean).map((x) => x - 1), tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.map((x) => x - 1)])) } }
        }
        let tops = ringsOf(calls).map((ring) => ring.reduce((tree, x) => join(tree, x), 0))
        const show = (tone) => ({ ...draw(tops, tone), out: { cells: [...out], tone: {} } })
        yield { at: 'build', say: `Lay out ${tops.length === 1 ? 'the ring as a row and hang it' : `the ${tops.length} rings as rows and hang each`} into a tree. Read from left to right, the tree is the row.`, ...show({}) }
        for (const [kind, a, b] of steps) {
          if (kind === 2) {
            const p = top(a), row = reads(p), i = row.indexOf(a), j = row.indexOf(b), same = j >= 0, count = same ? (j - i + row.length) % row.length : -1
            out.push(count)
            const way = same ? range(0, count + 1).map((k) => row[(i + k) % row.length]) : []
            const say = a === b ? `${a} asks for itself. The same place: 0.` : !same ? `${a} and ${b} climb up and come to different tops, ${p} and ${top(b)}. So they are in two rings: -1.` : `${a} has place ${i + 1} in its row, ${b} has place ${j + 1}. ${j > i ? `The difference is ${count}.` : `That is before ${a}, so the ring of ${row.length} is added: ${count}.`}`
            yield { at: ['climb', 'answer'], say, ...draw(tops, same ? { good: [a, b], pair: way.filter((x) => x !== a && x !== b) } : { now: [a], bad: [b] }), out: { cells: [...out], tone: { now: [out.length - 1] } } }
            continue
          }
          const others = tops.filter((x) => x !== top(a) && x !== top(b)), together = top(a) === top(b)
          const [p, q] = cut(a), t = top(b), [u, v] = cut(b), parts = [...new Set(t === p ? [u, v, q] : t === q ? [p, u, v] : [p, q, u, v])].filter(Boolean)
          yield { at: 'cut', say: a === b ? `${a} exchanges with itself. Cut behind it all the same.` : `${a} and ${b} exchange. Cut ${together ? 'their row' : 'both rows'} behind each of them. That makes ${parts.length} parts.`, ...draw([...parts, ...others], { now: [a, b] }), out: { cells: [...out] } }
          const made = t === p ? [join(u, q), v] : t === q ? [join(p, v), u] : [join(join(p, join(v, u)), q)]
          tops = [...made.filter(Boolean), ...others]
          yield { at: t === p ? 'before' : t === q ? 'behind' : 'both', say: a === b ? 'Joined in the same order, the ring is as before.' : together ? `They were in one ring, so it splits. ${listed(made.filter(Boolean).map((x) => `${reads(x).join(' ')}`))} are rings of their own.` : `They were in two rings. Joined crosswise they are one: behind ${a} follows what came after ${b}.`, ...draw(tops, { now: [a, b] }) }
        }
        yield { at: 'done', say: out.length ? `All steps are done. ${out.length === 1 ? 'The answer is' : 'The answers are'} ${out.join(', ')}.` : 'There was no question, so the list stays empty.', ...draw(tops), out: { cells: [...out], tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
import random

def calls_needed(calls, steps):
    n = len(calls)
    left, right, above = [0] * (n + 1), [0] * (n + 1), [0] * (n + 1)
    size, done = [0] + [1] * n, [False] * (n + 1)
    rank = [random.random() for _ in range(n + 1)]

    def count(x):
        size[x] = size[left[x]] + 1 + size[right[x]]

    def cut(x):
        a, b, child, up = x, right[x], x, above[x]
        right[x] = above[x] = above[b] = 0
        count(x)
        while up:
            higher, above[up] = above[up], 0
            if right[up] == child:
                right[up], above[a] = a, up
                a = up
            else:
                left[up], above[b] = b, up
                b = up
            size[up] = size[left[up]] + 1 + size[right[up]]
            child, up = up, higher
        return a, b

    def join(a, b):
        if not a or not b:
            return a or b
        if rank[a] > rank[b]:
            right[a] = join(right[a], b)
            above[right[a]] = top = a
        else:
            left[b] = join(a, left[b])
            above[left[b]] = top = b
        size[top] = size[left[top]] + 1 + size[right[top]]
        return top

    def climb(x):
        place = size[left[x]]
        while above[x]:
            if right[above[x]] == x:
                place += size[left[above[x]]] + 1
            x = above[x]
        return x, place

    for x in range(1, n + 1):
        way = []
        while not done[x]:
            done[x], last = True, 0                #@ build
            while way and rank[way[-1]] < rank[x]:
                last = way.pop()
                count(last)
            left[x], above[last] = last, x         #@ build
            if way:
                right[way[-1]], above[x] = x, way[-1]
            way.append(x)                          #@ build
            x = calls[x - 1]                       #@ build
        while way:
            count(way.pop())

    out = []
    for kind, a, b in steps:
        if kind == 2:
            (top, i), (other, j) = climb(a), climb(b)   #@ climb
            out.append((j - i) % size[top] if top == other else -1)   #@ answer
            continue
        p, q = cut(a)                              #@ cut
        t = climb(b)[0]                            #@ cut
        u, v = cut(b)                              #@ cut
        if t == p:
            join(u, q)                             #@ before
        elif t == q:
            join(p, v)                             #@ behind
        else:
            join(join(p, join(v, u)), q)           #@ both
    return out                                     #@ done
`,
        js: `
function callsNeeded(calls, steps) {
  const n = calls.length, done = new Uint8Array(n + 1), out = [];
  const left = new Int32Array(n + 1), right = new Int32Array(n + 1);
  const above = new Int32Array(n + 1), size = new Int32Array(n + 1);
  const rank = Float64Array.from(left, () => Math.random());

  function count(x) {
    size[x] = size[left[x]] + 1 + size[right[x]];
  }

  function cut(x) {
    let a = x, b = right[x], child = x, up = above[x];
    right[x] = above[x] = above[b] = 0;
    count(x);
    while (up) {
      const higher = above[up];
      above[up] = 0;
      if (right[up] === child) {
        right[up] = a; above[a] = up; a = up;
      } else {
        left[up] = b; above[b] = up; b = up;
      }
      count(up);
      child = up; up = higher;
    }
    return [a, b];
  }

  function join(a, b) {
    if (!a || !b) return a || b;
    const top = rank[a] > rank[b] ? a : b;
    if (top === a) { right[a] = join(right[a], b); above[right[a]] = a; }
    else { left[b] = join(a, left[b]); above[left[b]] = b; }
    count(top);
    return top;
  }

  function climb(x) {
    let place = size[left[x]];
    for (; above[x]; x = above[x]) {
      if (right[above[x]] === x) place += size[left[above[x]]] + 1;
    }
    return [x, place];
  }

  for (let start = 1; start <= n; start++) {
    const way = [];
    for (let x = start; !done[x]; x = calls[x - 1]) {   //@ build
      let last = 0;                                //@ build
      done[x] = 1;                                 //@ build
      while (way.length > 0 && rank[way[way.length - 1]] < rank[x]) count(last = way.pop());
      left[x] = last; above[last] = x;             //@ build
      if (way.length > 0) { above[x] = way[way.length - 1]; right[above[x]] = x; }
      way.push(x);                                 //@ build
    }
    while (way.length > 0) count(way.pop());
  }

  for (const [kind, a, b] of steps) {
    if (kind === 2) {
      const [top, i] = climb(a), [other, j] = climb(b);   //@ climb
      out.push(top === other ? (j - i + size[top]) % size[top] : -1);   //@ answer
      continue;
    }
    const [p, q] = cut(a), t = climb(b)[0], [u, v] = cut(b);   //@ cut
    if (t === p) join(u, q);                       //@ before
    else if (t === q) join(p, v);                  //@ behind
    else join(join(p, join(v, u)), q);             //@ both
  }
  return out;                                      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] left, right, above, size, rank;

  static void count(int x) { size[x] = size[left[x]] + 1 + size[right[x]]; }

  static int[] cut(int x) {
    int a = x, b = right[x], child = x, up = above[x];
    right[x] = above[x] = above[b] = 0;
    count(x);
    while (up > 0) {
      int higher = above[up];
      above[up] = 0;
      if (right[up] == child) {
        right[up] = a; above[a] = up; a = up;
      } else {
        left[up] = b; above[b] = up; b = up;
      }
      count(up);
      child = up; up = higher;
    }
    return new int[] {a, b};
  }

  static int join(int a, int b) {
    if (a == 0 || b == 0) return a + b;
    int top = rank[a] > rank[b] ? a : b;
    if (top == a) { right[a] = join(right[a], b); above[right[a]] = a; }
    else { left[b] = join(a, left[b]); above[left[b]] = b; }
    count(top);
    return top;
  }

  static int[] climb(int x) {
    int place = size[left[x]];
    for (; above[x] > 0; x = above[x]) {
      if (right[above[x]] == x) place += size[left[above[x]]] + 1;
    }
    return new int[] {x, place};
  }

  static int[] callsNeeded(int[] calls, int[][] steps) {
    int n = calls.length, found = 0;
    left = new int[n + 1]; right = new int[n + 1]; above = new int[n + 1];
    size = new int[n + 1]; rank = new Random().ints(n + 1).toArray();
    boolean[] done = new boolean[n + 1];
    int[] way = new int[n], out = new int[steps.length];
    for (int start = 1; start <= n; start++) {
      int open = 0;
      for (int x = start; !done[x]; x = calls[x - 1]) {   //@ build
        int last = 0;                              //@ build
        done[x] = true;                            //@ build
        while (open > 0 && rank[way[open - 1]] < rank[x]) count(last = way[--open]);
        left[x] = last; above[last] = x;           //@ build
        if (open > 0) { above[x] = way[open - 1]; right[above[x]] = x; }
        way[open++] = x;                           //@ build
      }
      while (open > 0) count(way[--open]);
    }
    for (int[] step : steps) {
      int a = step[1], b = step[2];
      if (step[0] == 2) {
        int[] one = climb(a), two = climb(b);      //@ climb
        int all = size[one[0]];                    //@ climb
        out[found++] = one[0] == two[0] ? (two[1] - one[1] + all) % all : -1;   //@ answer
        continue;
      }
      int[] first = cut(a);                        //@ cut
      int t = climb(b)[0];                         //@ cut
      int[] then = cut(b);                         //@ cut
      if (t == first[0]) join(then[0], first[1]);  //@ before
      else if (t == first[1]) join(first[0], then[1]);   //@ behind
      else join(join(first[0], join(then[1], then[0])), first[1]);   //@ both
    }
    return Arrays.copyOf(out, found);              //@ done
  }
}
`,
        cpp: `
#include <random>
#include <utility>
#include <vector>
using namespace std;

struct Rings {
  vector<int> left, right, above, size;
  vector<unsigned> rank;

  Rings(int n) : left(n + 1), right(n + 1), above(n + 1), size(n + 1), rank(n + 1) {
    mt19937 dice(7);
    for (auto& r : rank) r = dice();
  }

  void count(int x) { size[x] = size[left[x]] + 1 + size[right[x]]; }

  pair<int, int> cut(int x) {
    int a = x, b = right[x], child = x, up = above[x];
    right[x] = above[x] = above[b] = 0;
    count(x);
    while (up) {
      int higher = above[up];
      above[up] = 0;
      if (right[up] == child) {
        right[up] = a; above[a] = up; a = up;
      } else {
        left[up] = b; above[b] = up; b = up;
      }
      count(up);
      child = up; up = higher;
    }
    return {a, b};
  }

  int join(int a, int b) {
    if (!a || !b) return a + b;
    int top = rank[a] > rank[b] ? a : b;
    if (top == a) { right[a] = join(right[a], b); above[right[a]] = a; }
    else { left[b] = join(a, left[b]); above[left[b]] = b; }
    count(top);
    return top;
  }

  pair<int, int> climb(int x) {
    int place = size[left[x]];
    for (; above[x]; x = above[x]) {
      if (right[above[x]] == x) place += size[left[above[x]]] + 1;
    }
    return {x, place};
  }
};

vector<int> callsNeeded(const vector<int>& calls, const vector<vector<int>>& steps) {
  int n = calls.size();
  Rings r(n);
  vector<char> done(n + 1);
  vector<int> way, out;
  for (int start = 1; start <= n; start++) {
    for (int x = start; !done[x]; x = calls[x - 1]) {   //@ build
      int last = 0;                                //@ build
      done[x] = true;                              //@ build
      while (!way.empty() && r.rank[way.back()] < r.rank[x]) {
        r.count(last = way.back());
        way.pop_back();
      }
      r.left[x] = last; r.above[last] = x;         //@ build
      if (!way.empty()) { r.above[x] = way.back(); r.right[way.back()] = x; }
      way.push_back(x);                            //@ build
    }
    for (; !way.empty(); way.pop_back()) r.count(way.back());
  }
  for (const auto& step : steps) {
    int a = step[1], b = step[2];
    if (step[0] == 2) {
      auto [top, i] = r.climb(a);                  //@ climb
      auto [other, j] = r.climb(b);                //@ climb
      out.push_back(top == other ? (j - i + r.size[top]) % r.size[top] : -1);   //@ answer
      continue;
    }
    auto [p, q] = r.cut(a);                        //@ cut
    int t = r.climb(b).first;                      //@ cut
    auto [u, v] = r.cut(b);                        //@ cut
    if (t == p) r.join(u, q);                      //@ before
    else if (t == q) r.join(p, v);                 //@ behind
    else r.join(r.join(p, r.join(v, u)), q);       //@ both
  }
  return out;                                      //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the other way round',
      js: `
function callsNeeded(calls, steps) {
  const after = [0, ...calls], out = [];
  for (const [kind, b, a] of steps) {
    if (kind === 1) { [after[a], after[b]] = [after[b], after[a]]; continue; }
    let child = a, count = 0;
    while (child !== b) {
      child = after[child];
      count++;
      if (child === a) { count = -1; break; }
    }
    out.push(count);
  }
  return out;
}
`,
    },
    {
      name: 'Lets the children change places',
      js: `
function callsNeeded(calls, steps) {
  const after = [0, ...calls], before = [], out = [];
  after.forEach((y, x) => { before[y] = x; });
  const place = after.map((x, i) => i), who = after.map((x, i) => i);
  for (const [kind, a, b] of steps) {
    if (kind === 1) {
      [place[a], place[b]] = [place[b], place[a]];
      who[place[a]] = a;
      who[place[b]] = b;
      continue;
    }
    let at = place[a], count = 0;
    while (at !== place[b]) {
      at = after[at];
      count++;
      if (at === place[a]) { count = -1; break; }
    }
    out.push(count);
  }
  return out;
}
`,
    },
    {
      name: 'Never splits a ring',
      js: `
function callsNeeded(calls, steps) {
  const after = [0, ...calls], out = [];
  const way = (a, b) => {
    let child = a, count = 0;
    while (child !== b) {
      child = after[child];
      count++;
      if (child === a) return -1;
    }
    return count;
  };
  for (const [kind, a, b] of steps) {
    if (kind === 2) out.push(way(a, b));
    else if (way(a, b) < 0) [after[a], after[b]] = [after[b], after[a]];
  }
  return out;
}
`,
    },
    {
      name: 'Counts a full round for the same child',
      js: `
function callsNeeded(calls, steps) {
  const after = [0, ...calls], out = [];
  for (const [kind, a, b] of steps) {
    if (kind === 1) { [after[a], after[b]] = [after[b], after[a]]; continue; }
    let child = a, count = 0;
    do { child = after[child]; count++; } while (child !== b && child !== a);
    out.push(child === b ? count : -1);
  }
  return out;
}
`,
    },
    {
      name: 'Gives up at the end of the row',
      js: `
function callsNeeded(calls, steps) {
  const after = [0, ...calls], out = [];
  for (const [kind, a, b] of steps) {
    if (kind === 1) { [after[a], after[b]] = [after[b], after[a]]; continue; }
    let first = a;
    for (let x = after[a]; x !== a; x = after[x]) first = Math.min(first, x);
    let child = a, count = 0;
    while (child !== b) {
      child = after[child];
      count++;
      if (child === first) { count = -1; break; }
    }
    out.push(count);
  }
  return out;
}
`,
    },
    {
      name: 'Does all exchanges first',
      js: `
function callsNeeded(calls, steps) {
  const after = [0, ...calls];
  for (const [kind, a, b] of steps) if (kind === 1) [after[a], after[b]] = [after[b], after[a]];
  return steps.filter(([kind]) => kind === 2).map(([, a, b]) => {
    let child = a, count = 0;
    while (child !== b) {
      child = after[child];
      count++;
      if (child === a) return -1;
    }
    return count;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting against the direction', text: 'In a ring of five, 2 may call 1 directly, while 1 needs four calls to get to 2. With places in a row it is `b` minus `a`, not the other way round.', wrong: 'Counts the other way round', shows: { calls: [4, 1, 2, 5, 3], steps: [[2, 1, 2]] } },
    { title: 'Forgetting that the row is a ring', text: 'A row ends, a ring does not. If `b` lies before `a` in the row, the news goes over the end and comes in again at the beginning. Add the size of the ring to the negative difference.', wrong: 'Gives up at the end of the row', shows: { calls: [3, 1, 4, 2], steps: [[2, 4, 3]] } },
    { title: 'Exchanging places and not numbers', text: 'If two children changed their places in a ring, it would never split. Here only whom they call changes. Who calls them stays the same.', wrong: 'Lets the children change places', shows: { calls: [2, 3, 4, 1], steps: [[1, 1, 3], [2, 1, 4], [2, 1, 3]] } },
    { title: 'Joining, but never splitting', text: 'Two rings become one, and that is the case one thinks of. But if both are in the same ring, it falls into two. Each exchange changes the number of rings by exactly one.', wrong: 'Never splits a ring', shows: { calls: [2, 3, 4, 5, 1], steps: [[1, 2, 5], [2, 2, 3]] } },
    { title: 'Going round for the same child', text: 'If a question names the same child twice, the answer is 0, not the size of the ring. Check for `b` before the first call.', wrong: 'Counts a full round for the same child', shows: { calls: [3, 4, 2, 1], steps: [[2, 3, 3]] } },
  ],
  questions: [
    { q: 'Why does an exchange always split or join?', a: 'Before it, the news that leaves `a` gets to `b` or it does not. If it does, `a` now jumps over that part, which closes behind `b` and is a ring of its own. If not, `a` enters the ring of `b`, goes round it, and comes back through `b` into its own.' },
    { q: 'Can I use union-find to know who is in the same ring?', a: 'Only as long as rings join. Union-find cannot take groups apart again, and here about half of all exchanges split a ring.' },
    { q: 'Why does a child know who sits above it here?', a: 'A question begins at a child, not at the top. Without the link upwards you would have to search for it in the whole tree, because nothing in the tree is ordered by the numbers of the children.' },
    { q: 'Would another kind of tree do as well?', a: 'Yes. Splay trees are often used for it: they pull the child that is asked for to the top, and then everything in front of it hangs on its left. They need no random numbers, but the steps are longer.' },
    { q: 'What has this to do with permutations?', a: '`calls` is a permutation, and the rings are its cycles. Exchanging two entries changes the number of cycles by one each time. That is also why sorting by exchanges needs n minus the number of cycles of them.' },
  ],
  related: ['turn-round-any-stretch-many-times', 'where-does-the-circle-begin', 'tree-from-keys-and-priorities'],
}
