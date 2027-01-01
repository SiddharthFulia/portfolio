const said = (n) => n.toLocaleString('en-US')
const metres = (n) => `${said(n)} ${n === 1 ? 'metre' : 'metres'}`
const is = (n) => (n === 1 ? 'is' : 'are')
/** The planks from the shortest up to the last one that is not longer than n */
const planksTo = (n) => { const out = [1]; for (let a = 1, b = 2; b <= n; [a, b] = [b, a + b]) out.push(b); return out }
/** Planks end to end from `at` on, as bars */
const endToEnd = (planks, at = 0) => planks.map((p) => { const bar = [at, at + p, p]; at += p; return bar })
const sumOf = (planks) => planks.reduce((a, b) => a + b, 0)
const longestFirst = (n) => { const out = []; for (const p of planksTo(n).reverse()) if (p <= n) { out.push(p); n -= p } return out }
// Several lines of bars above each other: [[bars, tone], …], and the end of the jetty as a line
function drawing(n, ...lines) {
  const bars = [], row = [], tone = {}
  lines.forEach(([line, look], r) => line.forEach((bar) => { if (look) (tone[look] ??= []).push(bars.length); bars.push(bar); row.push(r) }))
  return { bars, row, tone, at: { n } }
}

export default {
  rank: 755,
  title: 'A number from Fibonacci numbers',
  known: ["Zeckendorf's theorem", 'Fibonacci coding'],
  also: ['zeckendorf representation', 'fibonacci number system', 'sum of non-consecutive fibonacci numbers', 'greedy fibonacci sum'],
  level: 'medium',
  tags: ['greedy', 'maths', 'recursion'],
  topics: ['greedy-intervals'],
  about: 'There is one plank each of 1, 2, 3, 5, 8, 13 … metres. Lay some of them end to end so that they are exactly n metres long.',

  task: [
    'For a jetty there is one plank of each of these lengths: 1, 2, 3, 5, 8, 13, 21 metres and so on. Each length is the sum of the two before it. These are the Fibonacci numbers.',
    'The jetty has to be exactly `n` metres long. The planks are laid end to end and never cut. Two lengths that follow each other in the list must not be used together, because the next plank does the work of both: 5 and 8 make 13.',
    'Return the planks that are used, the longest first. There is always exactly one answer.',
  ],
  call: {
    name: 'planksFor',
    takes: { n: { type: 'long', label: 'Length of the jetty', min: 1, max: 1000000000000000, most: 30 } },
    gives: 'long[]',
  },
  examples: [
    { in: { n: 17 }, out: [13, 3, 1], why: '13 + 3 + 1 = 17. The planks 8, 5, 3 and 1 make 17 too, but the lengths 5 and 8 follow each other, and so do 3 and 5.' },
    { in: { n: 21 }, out: [21], why: 'There is a plank with this length. 13 and 8 are neighbours in the list.' },
    { in: { n: 10 }, out: [8, 2], why: '5 + 3 + 2 is 10 as well, but these three lengths stand side by side in the list.' },
    { in: { n: 1 }, out: [1], why: 'The shortest plank is enough.' },
  ],
  limits: [
    { is: 'Up to 1,000,000,000,000,000 metres', so: 'Nobody can try as many selections as that. But the list of the planks is short: only 72 lengths are not longer than this.' },
    { is: 'The numbers do not fit into 32 bits', so: 'Java and C++ need `long` and `long long`. JavaScript is exact up to nine times the largest length.', met: ({ n }) => n > 2147483648 },
  ],
  hints: [
    'Work out the answers for 1 to 12 by hand. Which plank is the longest one in each of them?',
    'How long can a jetty get if only planks shorter than 13 metres are used, and no two neighbours? Compare the result with 13.',
    'Lay down the longest plank that fits. Can its neighbour still fit behind it? Think of the plank that has the length of both together.',
  ],
  asks: {
    views: { jetty: { type: 'intervals', label: 'planks end to end' } },
    *steps() {
      yield { say: 'The jetty has to end exactly at 17 metres. There is one plank each of 1, 2, 3, 5, 8, 13 and 21 metres. The 21 is too long.', jetty: drawing(17, [endToEnd([21]), 'bad']) }
      yield { say: '8, 5, 3 and 1 make 17. But 8 and 5 follow each other in the list, and so do 5 and 3. That is not allowed.', jetty: drawing(17, [endToEnd([8, 5, 3, 1]), 'bad']) }
      yield { say: 'The plank of 13 metres does the work of 8 and 5 at once.', jetty: drawing(17, [endToEnd([8, 5, 3, 1]), ''], [endToEnd([13]), 'now']) }
      yield { say: '13, 3 and 1 make 17 as well, and no two of them are neighbours in the list. Return [13, 3, 1].', jetty: drawing(17, [endToEnd([13, 3, 1]), 'good']) }
    },
  },
  cases: [
    { name: 'Two metres', in: { n: 2 } },
    { name: 'One less than a plank', in: { n: 12 } },
    { name: 'Five metres are one plank', in: { n: 5 } },
    { name: 'Every second plank', in: { n: 33 } },
    { name: 'A plank of 89 metres', in: { n: 89 } },
    { name: 'One hundred metres', in: { n: 100 } },
    { name: 'One less than a Fibonacci number', in: { n: 986 } },
    { name: 'One less than a long plank', in: { n: 10945 } },
  ],
  large: [1000, 1000000, 1000000000000000],
  random: (r, n) => ({ n: n ? r.int(Math.floor(n / 2), n) : r.int(1, 30) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'try-the-selections',
      name: 'Try one selection after the other',
      time: 'O(n)', space: 'O(log n)',
      cost: 'Before the right one there are n others. For the longest jetty these are 1,000 million million, which takes about four months at 100 million a second.',
      idea: [
        'Go through the planks from the longest to the shortest. Leave each one out first. If that leads to nothing, take it and jump over its neighbour. At the end of the list, look whether the length is right.',
        'Write down the lengths in the order in which they come up: 0, 1, 2, 3, 4 and so on. No length is missing, and none comes twice. So exactly one selection is right for each `n`.',
      ],
      right: 'Every allowed selection is reached, because each plank is left out once and taken once, and only neighbours of taken planks are jumped over. So the right one is found if there is one. Why there always is one is shown by the next way.',
      use: 'To see how the selections grow, and to check a faster solution with small lengths.',
      views: { tried: { type: 'grid', label: 'the last selections and their lengths' } },
      *steps({ n }) {
        const planks = planksTo(n).reverse(), rows = [], left = []
        const draw = (tone = {}) => ({ tried: { rows: [...rows.slice(-6), ...Array.from({ length: Math.max(0, 6 - rows.length) }, () => planks.map(() => ''))], top: planks, left: [...left.slice(-6), ...Array.from({ length: Math.max(0, 6 - left.length) }, () => '')], tone } })
        yield { at: 'start', say: `${planks.length === 1 ? 'Only the shortest plank is' : `${planks.length} planks are`} not longer than ${n}. Leave each plank out first, and take it only when that led to nothing.`, vars: { n }, ...draw() }
        let answer
        function* search(i, taken) {
          if (i >= planks.length) {
            const sum = sumOf(taken), right = sum === n
            rows.push(planks.map((p) => (taken.includes(p) ? p : '')))
            left.push(`${sum} m`)
            const line = Math.min(rows.length, 6) - 1, cells = planks.flatMap((p, c) => (taken.includes(p) ? [[line, c]] : []))
            yield { at: 'check', say: `${taken.length > 1 ? `${taken.join(' + ')} = ${sum}` : taken.length ? `The ${sum} alone` : 'No plank at all: 0'}. ${right ? 'That is the right length.' : `Not ${n}, so go on.`}`, vars: { n, length: sum }, ...draw({ [right ? 'good' : 'now']: cells }) }
            if (right) answer = taken
            return
          }
          yield* search(i + 1, taken)
          if (!answer) yield* search(i + 2, [...taken, planks[i]])
        }
        yield* search(0, [])
        yield { at: 'end', say: `The lengths came up as ${n < 5 ? Array.from({ length: n + 1 }, (_, i) => i).join(', ') : `0, 1, 2, 3 and so on up to ${n}`}, none missing and none twice. The planks are ${answer.join(', ')}.`, vars: { n }, ...draw({ good: planks.flatMap((p, c) => (answer.includes(p) ? [[Math.min(rows.length, 6) - 1, c]] : [])) }) }
        return answer
      },
      code: {
        python: `
def planks_for(n):
    planks = [1, 2]                          #@ start
    while planks[-1] + planks[-2] <= n:
        planks.append(planks[-1] + planks[-2])

    def search(i, left):
        if i < 0:
            return [] if left == 0 else None   #@ check
        without = search(i - 1, left)
        if without is not None:
            return without
        rest = search(i - 2, left - planks[i])
        return None if rest is None else [planks[i]] + rest

    return search(len(planks) - 1, n)        #@ end
`,
        js: `
function planksFor(n) {
  const planks = [1, 2];                     //@ start
  while (planks.at(-1) + planks.at(-2) <= n) planks.push(planks.at(-1) + planks.at(-2));

  function search(i, left) {
    if (i < 0) return left === 0 ? [] : null;   //@ check
    const without = search(i - 1, left);
    if (without) return without;
    const rest = search(i - 2, left - planks[i]);
    return rest && [planks[i], ...rest];
  }

  return search(planks.length - 1, n);       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Long> planks;

  static LinkedList<Long> search(int i, long left) {
    if (i < 0) return left == 0 ? new LinkedList<>() : null;   //@ check
    LinkedList<Long> without = search(i - 1, left);
    if (without != null) return without;
    LinkedList<Long> rest = search(i - 2, left - planks.get(i));
    if (rest != null) rest.addFirst(planks.get(i));
    return rest;
  }

  static long[] planksFor(long n) {
    planks = new ArrayList<>(List.of(1L, 2L));   //@ start
    for (long next = 3; next <= n; ) {
      planks.add(next);
      next += planks.get(planks.size() - 2);
    }
    return search(planks.size() - 1, n).stream().mapToLong(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool search(int i, long long left, const vector<long long>& planks,
            vector<long long>& taken) {
  if (i < 0) return left == 0;               //@ check
  if (search(i - 1, left, planks, taken)) return true;
  taken.push_back(planks[i]);
  if (search(i - 2, left - planks[i], planks, taken)) return true;
  taken.pop_back();
  return false;
}

vector<long long> planksFor(long long n) {
  vector<long long> planks = {1, 2}, taken;  //@ start
  for (long long next = 3; next <= n; ) {
    planks.push_back(next);
    next += planks[planks.size() - 2];
  }
  search(planks.size() - 1, n, planks, taken);
  return taken;                              //@ end
}
`,
      },
    },
    {
      id: 'is-the-plank-needed',
      name: 'Ask of each plank whether it is needed',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'One question for each plank that is not longer than n. The planks grow about 1.6 times each, so even for the longest jetty there are only 72.',
      idea: [
        'Before you decide on a plank, ask how far the shorter ones get without it. Shorter than 13 are 8, 5, 3, 2 and 1. Without neighbours the longest row of them is 8 + 3 + 1 = 12. That is one metre less than the 13 itself, and it is like this for every plank.',
        'So write down for each plank how far the shorter ones reach. Then go from the longest plank to the shortest. If more metres are open than the shorter ones reach, the plank is needed. Otherwise leave it out.',
      ],
      right: [
        'If more is open than the shorter ones reach, no row without this plank is long enough. So it is part of every answer. If not, less is open than the plank is long, because the shorter ones reach just one metre less than it. So it is part of no answer. There is never a choice, and that is why there is only one answer.',
        'It always comes out even. After each plank, laid or left out, less is open than its own length. After the shortest one that is less than 1 metre, so 0.',
      ],
      use: 'When you want to prove that there is only one answer. The same question also helps with other lists of lengths, as long as the shorter ones can make every length up to their reach.',
      views: { jetty: { type: 'intervals', label: 'laid, and below it what shorter ones reach' }, reach: { type: 'grid', label: 'how far the shorter planks reach' } },
      *steps({ n }) {
        const planks = planksTo(Math.max(2, n)), reach = [0, 1], laid = [], table = planks.map(() => '')
        const draw = (picture, tone = {}) => ({ jetty: picture, reach: { rows: [[...table]], top: planks, left: ['reach'], tone } })
        table[0] = 0
        table[1] = 1
        yield { at: 'start', say: 'No plank is shorter than the 1, so there the reach is 0. Shorter than the 2 is only the 1.', vars: {}, ...draw(drawing(n, [endToEnd([2]), 'now'], [endToEnd([1]), 'pair']), { now: [[0, 0], [0, 1]] }) }
        for (let i = 2; i < planks.length; i++) {
          reach[i] = planks[i - 1] + reach[i - 2]
          table[i] = reach[i]
          const shorter = longestFirst(reach[i])
          yield { at: 'reach', say: `Shorter than the ${planks[i]}: take the ${planks[i - 1]}, jump over its neighbour, and add the reach of the ${planks[i - 2]}. ${planks[i - 1]} + ${reach[i - 2]} = ${reach[i]}, one metre short of ${planks[i]}.`, vars: {}, ...draw(drawing(n, [endToEnd([planks[i]]), 'now'], [endToEnd(shorter), 'pair']), { pair: [[0, i - 2]], now: [[0, i]] }) }
        }
        let left = n
        for (let i = planks.length - 1; i >= 0; i--) {
          const p = planks[i], at = n - left, shorter = longestFirst(reach[i]), before = endToEnd(laid)
          if (left > reach[i]) {
            yield { at: 'need', say: `The ${p}: ${metres(left)} ${is(left)} open, and the shorter ones reach only ${reach[i]}. So the ${p} is needed.`, vars: { left }, ...draw(drawing(n, [[...before, ...endToEnd([p], at)], 'good'], [endToEnd(shorter, at), 'bad']), { now: [[0, i]] }) }
            laid.push(p)
            left -= p
          } else yield { at: 'leave', say: `The ${p}: ${left ? `${metres(left)} ${is(left)} open` : 'nothing is open any more'}, and the shorter ones reach ${reach[i]}. So leave the ${p} out.`, vars: { left }, ...draw(drawing(n, [before, 'good'], [endToEnd(shorter, at), 'pair']), { now: [[0, i]] }) }
        }
        yield { at: 'end', say: `Nothing is open. The planks are ${laid.join(', ')}, and at no point was there a choice.`, vars: { left }, ...draw(drawing(n, [endToEnd(laid), 'good'])) }
        return laid
      },
      code: {
        python: `
def planks_for(n):
    planks, reach = [1, 2], [0, 1]           #@ start
    while planks[-1] + planks[-2] <= n:
        reach.append(planks[-1] + reach[-2])   #@ reach
        planks.append(planks[-1] + planks[-2])
    taken, left = [], n
    for i in range(len(planks) - 1, -1, -1):
        if left <= reach[i]:
            continue                         #@ leave
        taken.append(planks[i])              #@ need
        left -= planks[i]
    return taken                             #@ end
`,
        js: `
function planksFor(n) {
  const planks = [1, 2], reach = [0, 1];     //@ start
  for (let i = 2; planks[i - 1] + planks[i - 2] <= n; i++) {
    planks.push(planks[i - 1] + planks[i - 2]);
    reach.push(planks[i - 1] + reach[i - 2]);   //@ reach
  }
  const taken = [];
  let left = n;
  for (let i = planks.length - 1; i >= 0; i--) {
    if (left <= reach[i]) continue;          //@ leave
    taken.push(planks[i]);                   //@ need
    left -= planks[i];
  }
  return taken;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] planksFor(long n) {
    List<Long> planks = new ArrayList<>(List.of(1L, 2L));
    List<Long> reach = new ArrayList<>(List.of(0L, 1L));   //@ start
    for (int i = 2; planks.get(i - 1) + planks.get(i - 2) <= n; i++) {
      planks.add(planks.get(i - 1) + planks.get(i - 2));
      reach.add(planks.get(i - 1) + reach.get(i - 2));   //@ reach
    }
    List<Long> taken = new ArrayList<>();
    long left = n;
    for (int i = planks.size() - 1; i >= 0; i--) {
      if (left <= reach.get(i)) continue;    //@ leave
      taken.add(planks.get(i));              //@ need
      left -= planks.get(i);
    }
    return taken.stream().mapToLong(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> planksFor(long long n) {
  vector<long long> planks = {1, 2}, reach = {0, 1};   //@ start
  for (int i = 2; planks[i - 1] + planks[i - 2] <= n; i++) {
    planks.push_back(planks[i - 1] + planks[i - 2]);
    reach.push_back(planks[i - 1] + reach[i - 2]);   //@ reach
  }
  vector<long long> taken;
  long long left = n;
  for (int i = planks.size() - 1; i >= 0; i--) {
    if (left <= reach[i]) continue;          //@ leave
    taken.push_back(planks[i]);              //@ need
    left -= planks[i];
  }
  return taken;                              //@ end
}
`,
      },
    },
    {
      id: 'the-longest-that-fits',
      name: 'Always lay the longest plank that fits',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The planks are gone through twice, once up and once down. No list of them is needed, because the two last lengths are enough to find the next one in either direction.',
      idea: [
        'Go up through the lengths until the next plank would be too long. Lay down the longest one that still fits. Then go down again, and lay each plank that fits into what is open.',
        'Nobody has to watch out for the neighbours. Say 13 was laid because 21 was too long. Then 8 cannot fit behind the 13, since 13 and 8 end exactly where the 21 would end.',
        'On the way down the next shorter length is the difference of the two last ones: after 13 and 8 comes 5.',
      ],
      right: 'When a plank is laid, the next longer one was too long for the same place. The plank and its shorter neighbour are together as long as that one, so the neighbour is too long as well. That is why no two neighbours are ever laid. And after each plank less is open than its own length, so it is never wanted twice. At the end less than 1 metre is open, and that is 0.',
      use: 'To find the planks. This is the shortest program, and it needs no list.',
      views: { jetty: { type: 'intervals', label: 'laid planks, and below what is tried' } },
      *steps({ n }) {
        let a = 1, b = 2
        while (b <= n) [a, b] = [b, a + b]
        const laid = []
        let left = n, last = null
        yield { at: 'climb', say: `Go up through the lengths: ${planksTo(n).join(', ')}. The ${a} still fits into ${metres(n)}, and the ${b} is too long.`, vars: { plank: a, left }, jetty: drawing(n, [[], ''], [endToEnd([a]), 'pair'], [endToEnd([b]), 'bad']) }
        while (left > 0) {
          const at = n - left, done = endToEnd(laid)
          if (a <= left) {
            laid.push(a)
            left -= a
            last = { at, plank: a, longer: b }
            const jetty = drawing(n, [endToEnd(laid), 'good'])
            jetty.tone = { good: laid.slice(1).map((_, i) => i), now: [laid.length - 1] }
            yield { at: 'lay', say: `${metres(left + a)} ${is(left + a)} open and the ${a} fits, so lay it down. ${left ? `${metres(left)} ${is(left)} left.` : 'Every metre is covered now.'}`, vars: { plank: a, left }, jetty }
          } else if (last) {
            yield { at: 'down', say: `Next is the ${a}, the neighbour of the ${last.plank}. It would end at ${at + a}, just where a ${last.longer} in place of both would end. And the ${last.longer} was too long.`, vars: { plank: a, left }, jetty: drawing(n, [done, 'good'], [endToEnd([a], at), 'bad'], [endToEnd([last.longer], last.at), 'bad']) }
            last = null
          } else yield { at: 'down', say: `The ${a} is too long, because only ${metres(left)} ${is(left)} open.`, vars: { plank: a, left }, jetty: drawing(n, [done, 'good'], [endToEnd([a], at), 'bad']) }
          ;[a, b] = [b - a, a]
        }
        yield { at: 'end', say: `The planks are ${laid.join(', ')}.`, vars: { left }, jetty: drawing(n, [endToEnd(laid), 'good']) }
        return laid
      },
      code: {
        python: `
def planks_for(n):
    plank, longer = 1, 2
    while longer <= n:                       #@ climb
        plank, longer = longer, plank + longer
    taken = []
    while n > 0:
        if plank <= n:
            taken.append(plank)              #@ lay
            n -= plank
        plank, longer = longer - plank, plank   #@ down
    return taken                             #@ end
`,
        js: `
function planksFor(n) {
  let plank = 1, longer = 2;
  while (longer <= n) [plank, longer] = [longer, plank + longer];   //@ climb
  const taken = [];
  while (n > 0) {
    if (plank <= n) {
      taken.push(plank);                     //@ lay
      n -= plank;
    }
    [plank, longer] = [longer - plank, plank];   //@ down
  }
  return taken;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] planksFor(long n) {
    long plank = 1, longer = 2;
    while (longer <= n) {                    //@ climb
      longer += plank;
      plank = longer - plank;
    }
    List<Long> taken = new ArrayList<>();
    while (n > 0) {
      if (plank <= n) {
        taken.add(plank);                    //@ lay
        n -= plank;
      }
      long shorter = longer - plank;         //@ down
      longer = plank;
      plank = shorter;
    }
    return taken.stream().mapToLong(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> planksFor(long long n) {
  long long plank = 1, longer = 2;
  while (longer <= n) {                      //@ climb
    longer += plank;
    plank = longer - plank;
  }
  vector<long long> taken;
  while (n > 0) {
    if (plank <= n) {
      taken.push_back(plank);                //@ lay
      n -= plank;
    }
    long long shorter = longer - plank;      //@ down
    longer = plank;
    plank = shorter;
  }
  return taken;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that neighbours must not be used together',
      js: `
function planksFor(n) {
  const planks = [1, 2], sums = [0, 1];
  while (planks.at(-1) < n) {
    sums.push(sums.at(-1) + planks.at(-1));
    planks.push(planks.at(-1) + planks.at(-2));
  }
  const taken = [];
  for (let i = planks.length - 1; i >= 0; i--) {
    if (n > sums[i]) {
      taken.push(planks[i]);
      n -= planks[i];
    }
  }
  return taken;
}
`,
    },
    {
      name: 'Begins with the shortest plank',
      js: `
function planksFor(n) {
  const taken = [];
  let plank = 1, longer = 2;
  while (plank <= n) {
    taken.unshift(plank);
    n -= plank;
    [plank, longer] = [plank + longer, plank + 2 * longer];
  }
  return taken;
}
`,
    },
    {
      name: 'Stops too early when a plank is exactly as long as the jetty',
      js: `
function planksFor(n) {
  let plank = 1, longer = 2;
  while (longer < n) [plank, longer] = [longer, plank + longer];
  const taken = [];
  while (n > 0) {
    if (plank <= n) {
      taken.push(plank);
      n -= plank;
    }
    [plank, longer] = [longer - plank, plank];
  }
  return taken;
}
`,
    },
    {
      name: 'Lays the longest plank and fills up the rest with ones',
      js: `
function planksFor(n) {
  let plank = 1, longer = 2;
  while (longer <= n) [plank, longer] = [longer, plank + longer];
  return [plank, ...new Array(Math.min(n - plank, 1000)).fill(1)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Using neighbours', text: '3 + 2 has the right length for 5 metres. But the two are neighbours, and one plank of 5 does the same. Without this rule many lengths have several answers.', wrong: 'Forgets that neighbours must not be used together', shows: { n: 5 } },
    { title: 'Beginning at the short end', text: 'If you lay 1, 3 and 8 first, 17 metres have 5 left over, and the next plank has 21. The short planks are there to fill what the long ones leave open, so the longest has to come first.', wrong: 'Begins with the shortest plank', shows: { n: 2 } },
    { title: 'Smaller instead of smaller or equal', text: 'Go up while the next plank is not longer than `n`, not only while it is shorter. Otherwise a jetty of 21 metres begins with 13, and then the neighbour 8 fits.', wrong: 'Stops too early when a plank is exactly as long as the jetty', shows: { n: 8 } },
    { title: 'Two planks of one metre', text: 'The Fibonacci numbers are often written as 1, 1, 2, 3, 5. Here the 1 may be in the list only once. With two of them 4 would have two answers, because either 1 can go with the 3.' },
    { title: 'Numbers with 32 bits', text: 'In Java and C++ an `int` ends at about 2,147 million. The sum of two planks then becomes negative without a word, and the loop does not stop where it should.' },
  ],
  questions: [
    { q: 'Who found out that there is always exactly one answer?', a: 'It is named after Edouard Zeckendorf, a Belgian doctor who did mathematics in his free time. So the rule is called Zeckendorf’s theorem.' },
    { q: 'What does this have to do with miles and kilometres?', a: 'A mile has 1.609 kilometres, and each plank is about 1.618 times as long as the one before. So write the miles as planks and take the next longer one for each. 100 miles are 89 + 8 + 3, and 144 + 13 + 5 = 162. The exact value is 160.9 kilometres.' },
    { q: 'Is the longest that fits right for any lengths?', a: 'No. With one plank each of 2, 3 and 4 metres, a jetty of 5 metres begins with the 4, and nothing fits into the last metre. 3 + 2 would have been right. Here it works because the shorter planks reach every length below the next longer one.' },
    { q: 'What is this used for?', a: 'For writing numbers one after the other without gaps. Write a 1 for each plank that is used and a 0 for each that is not, from the shortest to the longest, and one more 1 at the end. As neighbours are never used together, 11 stands only at the end of a number. 17 becomes 1010011.' },
    { q: 'How many planks does a jetty need?', a: 'At most every second one. On average it is about 28 of 100 lengths that are not longer than `n`. So even the longest jetty here never needs more than 36 planks.' },
  ],
  related: ['numbers-without-two-ones-side-by-side', 'change-with-friendly-coins', 'fibonacci-number-with-a-huge-index', 'most-things-for-the-money'],
}
