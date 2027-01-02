const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const pairsOf = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
const primesOf = (number) => { const out = []; for (let p = 2, m = number; m > 1; p++) { if (p * p > m) p = m; if (m % p === 0) { out.push(p); while (m % p === 0) m /= p } } return out }
// All products of different primes of x, each with its sign: 12 has +1, −2, −3, +6
const drawersOf = (x) => primesOf(x).reduce((all, p) => [...all, ...all.map(([d, sign]) => [d * p, -sign])], [[1, 1]]).sort((a, b) => a[0] - b[0])

// How many pairs without a common factor there are among 1 to k, for every k up to n: k has phi(k) strangers below it
const upTo = (n) => {
  const phi = range(0, n + 1), sums = [0, 0]
  for (let p = 2; p <= n; p++) if (phi[p] === p) for (let k = p; k <= n; k += p) phi[k] -= phi[k] / p
  for (let k = 2; k <= n; k++) sums.push(sums[k - 1] + phi[k])
  return sums
}
// The counts when nobody leaves, drawer by drawer
const allStay = (door) => { const held = new Map(); let total = 0; return door.map((x) => { for (const [d, sign] of drawersOf(x)) { const there = held.get(d) ?? 0; total += sign * there; held.set(d, there + 1) } return total }) }
// The 1 and other numbers without a prime below 29: hardly any two of them share a factor
const aloof = (r, n) => { const all = new Set([1]); while (all.size < n) { const x = r.int(1, 1000000); if ([2, 3, 5, 7, 11, 13, 17, 19, 23].every((p) => x % p)) all.add(x) } return [...all] }
const SEVEN = [510510, 570570, 690690, 746130, 870870, 881790, 903210, 930930, 985530]

// The quick way in JavaScript, with a place for each slip
const quick = ({ once = 'while (rest % p === 0) rest /= p;', strangers = 'sum(plus) - sum(minus)', leave = 'if (inside[x]) change(-1);', later = '', was = 'inside[x]' } = {}) => `
function strangersInside(door) {
  const top = door.reduce((a, b) => Math.max(a, b), 1);
  const prime = Array.from({ length: top + 1 }, (_, i) => i);
  for (let p = 2; p * p <= top; p++) {
    if (prime[p] === p) for (let k = p * p; k <= top; k += p) prime[k] = p;
  }
  const count = new Array(top + 1).fill(0), inside = new Array(top + 1).fill(false), answer = [];
  let total = 0;
  for (const x of door) {
    let plus = [1], minus = [], rest = x;
    while (rest > 1) {
      const p = prime[rest];
      ${once}
      [plus, minus] = [plus.concat(minus.map((d) => d * p)), minus.concat(plus.map((d) => d * p))];
    }
    const sum = (list) => list.reduce((all, d) => all + count[d], 0);
    const change = (by) => { for (const d of plus) count[d] += by; for (const d of minus) count[d] += by; };
    ${leave}
    const strangers = ${strangers};
    ${later}
    if (${was}) total -= strangers;
    else { total += strangers; change(1); }
    inside[x] = !inside[x];
    answer.push(total);
  }
  return answer;
}
`

export default {
  rank: 26013,
  title: 'Strangers in a set that changes',
  known: ['inclusion-exclusion principle', 'Möbius function', 'coprime pairs'],
  also: ['count coprime pairs with insertions and deletions', 'dynamic coprime pairs', 'mobius on a set', 'online coprime counting'],
  level: 'very hard',
  sections: ['numbers', 'offline-methods'],
  parts: { 'number-theory': 'inclusion-exclusion' },
  tags: ['primes', 'counting', 'maths', 'bitmask'],
  topics: [],
  about: 'Guests with numbers come and go, and two are strangers if their numbers share no factor. Say after each one how many such pairs are in.',

  task: [
    'At a party every guest wears a number, and no two wear the same one. Two guests are strangers if no number except 1 divides both of theirs. Otherwise they know each other.',
    'The door reports everybody who passes. `door[i]` is the number of this guest. If the guest is not inside yet, this means coming in, and otherwise going out. At the beginning nobody is inside.',
    'After each report count the pairs of strangers who are inside. Return all these counts as a list, in the order of the reports.',
  ],
  call: {
    name: 'strangersInside',
    takes: { door: { type: 'int[]', label: 'Reports of the door', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'long[]',
  },
  examples: [
    { in: { door: [6, 35, 10, 6, 1, 9] }, out: [0, 1, 1, 0, 2, 5], why: '35 is a stranger to 6, and 10 knows both. When 6 comes up again, it leaves, and its pair is gone. To 1 everybody is a stranger, and 9 finds three of them.' },
    { in: { door: [12, 18, 25, 30] }, out: [0, 0, 2, 2], why: '25 shares nothing with 12 and 18. The 30 shares 6 with 12 and 18, and 5 with 25, so no pair is added.' },
    { in: { door: [1, 7, 1, 1] }, out: [0, 1, 0, 1], why: 'The guest with the 1 comes, goes and comes back. Each time it is one pair with the 7.' },
  ],
  limits: [
    { is: '1 to 100,000 reports', so: 'There can be 100,000 guests inside. Asking all of them at each report would be 5 billion comparisons.' },
    { is: 'Numbers from 1 to 1,000,000', so: 'None of them has more than 7 different primes, because already 2 · 3 · 5 · 7 · 11 · 13 · 17 · 19 is above 9 million.' },
    { is: 'Up to 5 billion pairs at once', so: 'The counts need 64 bits. In JavaScript they are exact.', met: ({ door }) => door.length >= 100000 },
  ],
  hints: [
    'One guest comes, and all the others stay as they are. Which single number do you need to get from the last count to the next?',
    'The new guest has the 10. From all who are inside take away those with an even number and those who can be divided by 5. Who was taken away twice, and how do you find their number?',
    'So some counters have to be ready: how many inside can be divided by 2, by 5, by 10. Which of them does a 12 need? And which ones change when it goes out?',
  ],
  asks: {
    views: { room: { type: 'row', index: false, label: 'inside' }, counts: { type: 'row', label: 'pairs of strangers after each report' } },
    *steps({ door }) {
      const draw = (say, cells, counts, tone = {}, vars = {}) => ({ say, vars, room: { cells, tone }, counts: { cells: [...counts, ...Array(door.length - counts.length).fill('')], tone: counts.length ? { now: [counts.length - 1] } : {} } })
      yield draw('The door reports 6. Nobody else is inside, so there is no pair.', [6], [0], { now: [0] })
      yield draw('35 comes. It is 5 · 7 and shares nothing with 2 · 3. That is one pair of strangers.', [6, 35], [0, 1], { now: [1], good: [0] })
      yield draw('10 shares the 2 with 6 and the 5 with 35. It knows both, and the count stays 1.', [6, 35, 10], [0, 1, 1], { now: [2], gone: [0, 1] })
      yield draw('6 is reported again, so this guest goes out. The pair with 35 goes too.', [35, 10], [0, 1, 1, 0])
      yield draw('1 is a stranger to all others: two new pairs.', [35, 10, 1], [0, 1, 1, 0, 2], { now: [2], good: [0, 1] })
      yield draw('9 shares nothing with 35, 10 or 1. Return all six counts.', [35, 10, 1, 9], [0, 1, 1, 0, 2, 5], { now: [3], good: [0, 1, 2] }, { answer: '0, 1, 1, 0, 2, 5' })
    },
  },
  hidden: [
    { name: 'Only the guest with the 1', in: { door: [1] }, breaks: 'Making a pair of the guest with itself. 1 and 1 share no factor either, but it is one guest.' },
    { name: 'The 1 goes out', in: { door: [1, 5, 8, 1] }, breaks: 'Counting the strangers of a guest who is still in the counters. 1 shares no factor with 1, so it would be a stranger to itself.', catches: ['Counts while the guest is still inside'] },
    { name: 'Powers of primes', in: { door: [4, 8, 9, 27, 16] }, breaks: 'Using a prime as often as it is in the number. For 8 only the drawers 1 and 2 matter.', catches: ['Takes a prime more than once'] },
    { name: 'Everybody knows the thirty', in: { door: [6, 10, 15, 30, 7] }, breaks: 'Taking guests away twice. 6 shares the 2 and the 3 with the 30, but it is only one guest.', catches: ['Takes away for each prime only', 'Gives every product a minus'] },
    { name: 'All three primes shared', in: { door: [60, 90, 30, 77, 90] }, breaks: 'Giving the product of three primes the sign of a pair. It gets a minus again.', catches: ['Takes away for each prime only', 'Gives every product a minus'] },
    { name: 'All of them go home', in: { door: [3, 4, 5, 3, 4, 5] }, breaks: 'Treating each report as a guest who comes in, or leaving the counters as they are when somebody goes.', catches: ['Takes every report for a new guest', 'Leaves the drawers as they are'] },
    { name: 'Out and in again', in: { door: [8, 9, 8, 25, 8, 9, 9] }, breaks: 'Forgetting that a guest may come back. What a number means depends on how often it came up before.', catches: ['Takes every report for a new guest', 'Leaves the drawers as they are'] },
    { name: 'The largest numbers', in: { door: [1000000, 999999, 999998, 999983, 510510, 999999] }, breaks: 'A list that ends one place too early, or a number with seven different primes.' },
    { name: 'Three thousand reports', size: 3000, make: (r, n) => { const door = []; while (door.length < n) door.push(door.length && r.chance(0.3) ? r.pick(door) : r.int(1, 1000000)); return { door } }, breaks: 'Anything that is right only for small numbers or for few guests.', catches: ['Takes a prime more than once', 'Takes away for each prime only', 'Gives every product a minus', 'Leaves the drawers as they are'] },
    { name: 'Only numbers with seven primes', size: 40000, make: (r, n) => ({ door: Array.from({ length: n }, () => r.pick(SEVEN)) }), breaks: 'Going through all products of the primes too slowly. Each of these numbers has 128 of them.', catches: ['Takes away for each prime only', 'Gives every product a minus'] },
    { name: 'Largest size, almost all are strangers', size: 100000, make: (r, n) => ({ door: aloof(r, n) }), want: ({ door }) => allStay(door), breaks: 'Asking everybody inside, or counting in 32 bits. In the end there are more than 4.9 billion pairs, which is too much even without a sign.', catches: ['every-guest-inside'] },
    { name: 'Largest size, the half goes home', size: 100000, make: (r, n) => { const come = Math.ceil(n / 2); return { door: [...range(1, come + 1), ...range(0, n - come).map((i) => come - i)] } }, want: ({ door }) => { const come = Math.ceil(door.length / 2), sums = upTo(come); return door.map((x, i) => (i < come ? sums[x] : sums[x - 1])) }, breaks: 'Asking everybody inside, also for those who leave.', catches: ['every-guest-inside', 'Counts while the guest is still inside'] },
    { name: 'Largest size, one stranger to all', size: 100000, make: (r, n) => ({ door: [...range(0, n - 1).map((i) => 10 * (i + 2)), 999983] }), want: ({ door }) => door.map((x) => (x === 999983 ? door.length - 1 : 0)), breaks: 'Asking everybody inside. All of them know each other, until the last guest comes.', catches: ['every-guest-inside'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ door: Array.from({ length: n }, () => r.int(1, r.pick([12, 36, Math.max(40, 3 * n)]))) }),

  approaches: [
    {
      id: 'every-guest-inside',
      name: 'Ask everybody who is inside',
      time: 'O(n² log m)', space: 'O(n)',
      growth: false,
      cost: 'With 100,000 guests who all stay that is 5 billion common divisors, each with up to some twenty divisions. Here m is the largest number.',
      idea: [
        'All pairs between the others stay as they are. Only the pairs with the guest at the door are new or gone.',
        'So go through the guests inside and find the common divisor with each. If it is 1, that is a pair of strangers.',
      ],
      right: 'Every pair is added when the second of the two comes in, and taken away when the first of them goes. In between it does not change, because nobody gets another number.',
      use: 'For up to some thousand reports, or when there are never many guests inside.',
      views: { room: { type: 'row', index: false, label: 'inside' }, counts: { type: 'row', label: 'pairs after each report' } },
      *steps({ door }) {
        let inside = [], total = 0
        const answer = [], counts = () => ({ cells: [...answer, ...Array(door.length - answer.length).fill('')], tone: answer.length ? { now: [answer.length - 1] } : {} })
        yield { at: 'start', say: 'Nobody is inside, and there are no pairs.', vars: { total }, room: { cells: [] }, counts: counts() }
        for (const x of door) {
          const leaves = inside.includes(x), others = inside.filter((y) => y !== x), strangers = others.filter((y) => common(x, y) === 1)
          total += leaves ? -strangers.length : strangers.length
          answer.push(total)
          const cells = leaves ? others : [...others, x], found = !others.length ? 'Nobody else is inside' : strangers.length === others.length && others.length > 1 ? `All ${others.length} others are strangers` : strangers.length ? `Strangers to it: ${listed(strangers)}` : 'It shares a factor with everybody'
          yield {
            at: [leaves ? 'leave' : 'come', ...(others.length ? ['ask'] : []), 'note'],
            say: `${x} ${leaves ? 'goes out' : 'comes in'}. ${found}. ${strangers.length ? `That is ${pairsOf(strangers.length)} ${leaves ? 'less' : 'more'}, so ${total}` : `The count stays ${total}`}.`,
            vars: { x, strangers: strangers.length, total },
            room: { cells, tone: { ...(!leaves && { now: [cells.length - 1] }), good: others.flatMap((y, i) => (strangers.includes(y) ? [i] : [])), gone: others.flatMap((y, i) => (strangers.includes(y) ? [] : [i])) } },
            counts: counts(),
          }
          inside = cells
        }
        yield { at: 'end', say: 'The door has nothing more to report. Return the counts.', vars: { total }, room: { cells: inside }, counts: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
from math import gcd

def strangers_inside(door):
    inside = set()                               #@ start
    total = 0                                    #@ start
    answer = []                                  #@ start
    for x in door:
        leaves = x in inside
        if leaves:
            inside.remove(x)                     #@ leave
        strangers = 0
        for y in inside:
            if gcd(x, y) == 1:                   #@ ask
                strangers += 1
        if leaves:
            total -= strangers                   #@ leave
        else:
            total += strangers                   #@ come
            inside.add(x)                        #@ come
        answer.append(total)                     #@ note
    return answer                                #@ end
`,
        js: `
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function strangersInside(door) {
  const inside = new Set();                      //@ start
  let total = 0;                                 //@ start
  const answer = [];                             //@ start
  for (const x of door) {
    const leaves = inside.has(x);
    if (leaves) inside.delete(x);                //@ leave
    let strangers = 0;
    for (const y of inside) {
      if (gcd(x, y) === 1) strangers++;          //@ ask
    }
    if (leaves) {
      total -= strangers;                        //@ leave
    } else {
      total += strangers;                        //@ come
      inside.add(x);                             //@ come
    }
    answer.push(total);                          //@ note
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int gcd(int a, int b) {
    while (b > 0) {
      int rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static long[] strangersInside(int[] door) {
    List<Integer> inside = new ArrayList<>();    //@ start
    long total = 0;                              //@ start
    long[] answer = new long[door.length];       //@ start
    for (int i = 0; i < door.length; i++) {
      int x = door[i];
      int place = inside.indexOf(x);
      boolean leaves = place >= 0;
      if (leaves) inside.remove(place);          //@ leave
      long strangers = 0;
      for (int y : inside) {
        if (gcd(x, y) == 1) strangers++;         //@ ask
      }
      if (leaves) {
        total -= strangers;                      //@ leave
      } else {
        total += strangers;                      //@ come
        inside.add(x);                           //@ come
      }
      answer[i] = total;                         //@ note
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int gcd(int a, int b) {
  while (b > 0) {
    int rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

vector<long long> strangersInside(const vector<int>& door) {
  vector<int> inside;                            //@ start
  long long total = 0;                           //@ start
  vector<long long> answer;                      //@ start
  for (int x : door) {
    auto place = find(inside.begin(), inside.end(), x);
    bool leaves = place != inside.end();
    if (leaves) inside.erase(place);             //@ leave
    long long strangers = 0;
    for (int y : inside) {
      if (gcd(x, y) == 1) strangers++;           //@ ask
    }
    if (leaves) {
      total -= strangers;                        //@ leave
    } else {
      total += strangers;                        //@ come
      inside.push_back(x);                       //@ come
    }
    answer.push_back(total);                     //@ note
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'a-drawer-for-each-product',
      name: 'A drawer for each product of primes',
      time: 'O(n · 2ᵖ + m log log m)', space: 'O(m)',
      growth: false,
      cost: 'Here p is how many different primes a number has, at most 7, and m is the largest number. So a report opens at most 128 drawers and mostly 4 to 16. For 100,000 reports that is a few million steps.',
      idea: [
        'For each number d keep a drawer with a counter: how many guests inside can be divided by d. Then nobody has to be asked.',
        'For the 10 take everybody inside, which is drawer 1. Take away drawer 2 and drawer 5. Who is in both has been taken away twice and is in drawer 10 as well, so add that one again. What remains are the strangers.',
        'In general open one drawer for each **product of different primes** of the number. One or three primes in it mean minus, none or two mean plus. A prime that is in the number twice counts once.',
        'Whoever comes in is added to just these drawers, and whoever goes out is taken from them, **before** counting.',
      ],
      right: [
        'Look at one guest inside who shares k primes with the number at the door. This guest is in the drawers for all products of these k primes, and in no others that are opened. For k = 0 that is only drawer 1, which counts one. For k above 0, half of the products have an even number of primes and the other half an odd one, so plus and minus cancel.',
        'So the sum is exactly the number of strangers. Drawers like 4 or 9 are never needed, because who shares the 4 also shares the 2.',
      ],
      use: 'Whenever you ask again and again how many in a changing set share nothing with a number, or how many share something.',
      views: { room: { type: 'row', index: false, label: 'inside' }, drawers: { type: 'grid', label: 'the drawers of the guest at the door' } },
      *steps({ door }) {
        let inside = [], total = 0
        const answer = [], name = (k) => (k === 0 ? 'no prime' : k === 1 ? '1 prime' : `${k} primes`)
        // With more than 8 drawers they are put together by how many primes they have
        const table = (x, room, tone) => {
          const all = drawersOf(x).map(([d, sign]) => [d, sign, room.filter((y) => y % d === 0).length]), primes = primesOf(x).length
          const rows = all.length <= 8 ? all.map(([d, sign, k]) => [`${d}`, sign, k]) : range(0, primes + 1).map((c) => [name(c), c % 2 ? -1 : 1, all.filter(([d]) => primesOf(d).length === c).reduce((sum, [, , k]) => sum + k, 0)])
          return { rows, grid: { rows: rows.map(([, sign, k]) => [k, sign > 0 ? `+${k}` : `−${k}`]), left: rows.map(([d]) => d), top: ['guests', 'counts'], tone: tone === 'count' ? { good: rows.flatMap(([, sign], i) => (sign > 0 ? [[i, 1]] : [])), bad: rows.flatMap(([, sign], i) => (sign < 0 ? [[i, 1]] : [])) } : { now: rows.map((_, i) => [i, 0]) } } }
        }
        const sumOf = (rows) => rows.map(([, sign, k], i) => `${i ? (sign > 0 ? ' + ' : ' − ') : ''}${k}`).join('')
        yield { at: 'start', say: 'All drawers are empty. A sieve has noted one prime divisor for each number.', vars: { total }, room: { cells: [] }, drawers: { rows: [[0, '+0']], left: ['1'], top: ['guests', 'counts'] } }
        for (const x of door) {
          const leaves = inside.includes(x), others = inside.filter((y) => y !== x), primes = primesOf(x), { rows, grid } = table(x, others, 'count')
          const strangers = rows.reduce((sum, [, sign, k]) => sum + sign * k, 0), known = { good: others.flatMap((y, i) => (common(x, y) === 1 ? [i] : [])) }
          if (leaves) yield { at: ['open', 'leave'], say: `${x} is inside, so it goes out. First take it from its ${rows.length === 1 ? 'only drawer' : 'drawers'}.`, vars: { x, total }, room: { cells: others }, drawers: table(x, others).grid }
          const what = primes.length === 0 ? `${x} has no prime, so only drawer 1 counts` : `${x} has ${primes.length === 1 ? 'the prime' : 'the primes'} ${listed(primes)}`
          total += leaves ? -strangers : strangers
          yield { at: leaves ? 'count' : ['open', 'count'], say: `${what}. ${rows.length > 1 ? `${sumOf(rows)} = ${strangers}` : strangers} ${strangers === 1 ? 'stranger' : 'strangers'} inside.`, vars: { x, strangers }, room: { cells: others, tone: known }, drawers: grid }
          answer.push(total)
          inside = leaves ? others : [...others, x]
          yield leaves
            ? { at: ['less', 'note'], say: `Take ${strangers} away from the total. That makes ${total}.`, vars: { x, strangers, total }, room: { cells: inside }, drawers: table(x, inside).grid }
            : { at: ['come', 'note'], say: `Add ${strangers} to the total, that makes ${total}. Then put ${x} into its ${rows.length === 1 ? 'drawer' : 'drawers'}.`, vars: { x, strangers, total }, room: { cells: inside, tone: { now: [inside.length - 1] } }, drawers: table(x, inside).grid }
        }
        yield { at: 'end', say: `All reports are done. Return ${answer.length > 1 ? 'the counts' : 'the count'} ${listed(answer)}.`, vars: { total }, room: { cells: inside }, drawers: table(door.at(-1), inside).grid }
        return answer
      },
      code: {
        python: `
def strangers_inside(door):
    top = max(door)
    prime = list(range(top + 1))                 # one prime divisor of each number
    p = 2
    while p * p <= top:
        if prime[p] == p:
            prime[p * p::p] = [p] * len(range(p * p, top + 1, p))
        p += 1
    count = [0] * (top + 1)                      #@ start
    inside = [False] * (top + 1)                 #@ start
    total = 0                                    #@ start
    answer = []                                  #@ start
    for x in door:
        plus, minus, rest = [1], [], x           #@ open
        while rest > 1:
            p = prime[rest]
            while rest % p == 0:
                rest //= p
            plus, minus = plus + [d * p for d in minus], minus + [d * p for d in plus]
        if inside[x]:
            for d in plus + minus:
                count[d] -= 1                    #@ leave
        strangers = sum([count[d] for d in plus]) - sum([count[d] for d in minus])   #@ count
        if inside[x]:
            total -= strangers                   #@ less
        else:
            total += strangers                   #@ come
            for d in plus + minus:
                count[d] += 1                    #@ come
        inside[x] = not inside[x]                #@ note
        answer.append(total)                     #@ note
    return answer                                #@ end
`,
        js: `
function strangersInside(door) {
  const top = door.reduce((a, b) => Math.max(a, b), 1);
  const prime = new Int32Array(top + 1);         // one prime divisor of each number
  for (let k = 0; k <= top; k++) prime[k] = k;
  for (let p = 2; p * p <= top; p++) {
    if (prime[p] === p) {
      for (let k = p * p; k <= top; k += p) prime[k] = p;
    }
  }
  const count = new Int32Array(top + 1);         //@ start
  const inside = new Uint8Array(top + 1);        //@ start
  let total = 0;                                 //@ start
  const answer = [];                             //@ start
  for (const x of door) {
    const plus = [1], minus = [];                //@ open
    let rest = x;                                //@ open
    while (rest > 1) {
      const p = prime[rest], a = plus.length, b = minus.length;
      while (rest % p === 0) rest /= p;
      for (let i = 0; i < a; i++) minus.push(plus[i] * p);
      for (let i = 0; i < b; i++) plus.push(minus[i] * p);
    }
    if (inside[x]) {
      for (const d of plus) count[d]--;          //@ leave
      for (const d of minus) count[d]--;
    }
    let strangers = 0;                           //@ count
    for (const d of plus) strangers += count[d];   //@ count
    for (const d of minus) strangers -= count[d];
    if (inside[x]) {
      total -= strangers;                        //@ less
    } else {
      total += strangers;                        //@ come
      for (const d of plus) count[d]++;          //@ come
      for (const d of minus) count[d]++;
    }
    inside[x] = 1 - inside[x];                   //@ note
    answer.push(total);                          //@ note
  }
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static long[] strangersInside(int[] door) {
    int top = 1;
    for (int x : door) top = Math.max(top, x);
    int[] prime = new int[top + 1];              // one prime divisor of each number
    for (int k = 0; k <= top; k++) prime[k] = k;
    for (int p = 2; p * p <= top; p++) {
      if (prime[p] == p) {
        for (int k = p * p; k <= top; k += p) prime[k] = p;
      }
    }
    int[] count = new int[top + 1];              //@ start
    boolean[] inside = new boolean[top + 1];     //@ start
    long total = 0;                              //@ start
    long[] answer = new long[door.length];       //@ start
    int[] product = new int[128], sign = new int[128];
    for (int i = 0; i < door.length; i++) {
      int x = door[i], rest = x, size = 1;       //@ open
      product[0] = 1;                            //@ open
      sign[0] = 1;                               //@ open
      while (rest > 1) {
        int p = prime[rest];
        while (rest % p == 0) rest /= p;
        for (int k = 0; k < size; k++) {
          product[size + k] = product[k] * p;
          sign[size + k] = -sign[k];
        }
        size *= 2;
      }
      if (inside[x]) {
        for (int k = 0; k < size; k++) count[product[k]]--;   //@ leave
      }
      long strangers = 0;                        //@ count
      for (int k = 0; k < size; k++) strangers += sign[k] * count[product[k]];   //@ count
      if (inside[x]) {
        total -= strangers;                      //@ less
      } else {
        total += strangers;                      //@ come
        for (int k = 0; k < size; k++) count[product[k]]++;   //@ come
      }
      inside[x] = !inside[x];                    //@ note
      answer[i] = total;                         //@ note
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> strangersInside(const vector<int>& door) {
  int top = *max_element(door.begin(), door.end());
  vector<int> prime(top + 1);                    // one prime divisor of each number
  for (int k = 0; k <= top; k++) prime[k] = k;
  for (int p = 2; p * p <= top; p++) {
    if (prime[p] == p) {
      for (int k = p * p; k <= top; k += p) prime[k] = p;
    }
  }
  vector<int> count(top + 1, 0);                 //@ start
  vector<bool> inside(top + 1, false);           //@ start
  long long total = 0;                           //@ start
  vector<long long> answer;                      //@ start
  int product[128], sign[128];
  for (int x : door) {
    int rest = x, size = 1;                      //@ open
    product[0] = 1;                              //@ open
    sign[0] = 1;                                 //@ open
    while (rest > 1) {
      int p = prime[rest];
      while (rest % p == 0) rest /= p;
      for (int k = 0; k < size; k++) {
        product[size + k] = product[k] * p;
        sign[size + k] = -sign[k];
      }
      size *= 2;
    }
    if (inside[x]) {
      for (int k = 0; k < size; k++) count[product[k]]--;   //@ leave
    }
    long long strangers = 0;                     //@ count
    for (int k = 0; k < size; k++) strangers += sign[k] * count[product[k]];   //@ count
    if (inside[x]) {
      total -= strangers;                        //@ less
    } else {
      total += strangers;                        //@ come
      for (int k = 0; k < size; k++) count[product[k]]++;   //@ come
    }
    inside[x] = !inside[x];                      //@ note
    answer.push_back(total);                     //@ note
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes every report for a new guest', js: quick({ leave: '', was: 'false' }) },
    { name: 'Leaves the drawers as they are', js: quick({ leave: '' }) },
    { name: 'Counts while the guest is still inside', js: quick({ leave: '', later: 'if (inside[x]) change(-1);' }) },
    { name: 'Takes away for each prime only', js: quick({ strangers: 'count[1] - sum(minus.filter((d) => prime[d] === d))' }) },
    { name: 'Gives every product a minus', js: quick({ strangers: '2 * count[1] - sum(plus) - sum(minus)' }) },
    { name: 'Takes a prime more than once', js: quick({ once: 'rest /= p;' }) },
  ],
  mistakes: [
    { title: 'Taken away twice', text: 'A 30 and a 6 share the 2 and the 3. If you only take away for each prime, this one guest goes twice and the count can even get negative.', wrong: 'Takes away for each prime only', shows: { door: [30, 42] } },
    { title: 'The same sign for all products', text: 'Products of two primes are added and those of three are taken away again. The sign changes with each further prime.', wrong: 'Gives every product a minus', shows: { door: [10, 20] } },
    { title: 'The 4 as a drawer of its own', text: 'Each prime counts once, however often it is in the number. An 8 opens the drawers 1 and 2, and no others.', wrong: 'Takes a prime more than once', shows: { door: [4, 12] } },
    { title: 'Counting before the guest has left', text: 'For all numbers above 1 it makes no difference, because each shares a factor with itself. But the 1 is then counted as its own stranger.', wrong: 'Counts while the guest is still inside', shows: { door: [1, 3, 1] } },
    { title: 'The drawers of a guest who is gone', text: 'If only the total is changed when somebody leaves, the drawers still count this guest, and all later sums are too large.', wrong: 'Leaves the drawers as they are', shows: { door: [5, 5, 6] } },
  ],
  questions: [
    { q: 'Why not one drawer for each divisor?', a: 'It would be right as well if all divisors with a prime in them twice got the sign 0. But a number up to a million can have 240 divisors, and at most 128 of them are products of different primes. The others would be opened for nothing.' },
    { q: 'What is the Möbius function?', a: 'It is the sign of a drawer: 1 if the number is a product of an even number of different primes, −1 for an odd number, and 0 if a prime is in it twice. Here it comes out by itself when the products are built.' },
    { q: 'What if two guests may wear the same number?', a: 'Then the door has to say if somebody comes or goes. The drawers stay as they are, they only count. Two guests with the 1 are strangers to each other, and two with any other number are not.' },
    { q: 'What if nobody ever leaves and only the last count matters?', a: 'Then no drawer has to be kept up to date. Count for each number d how many of the list it divides, take all pairs among them, and add these up with the signs. That is what “Pairs without a common factor” does.' },
    { q: 'And with numbers up to a trillion?', a: 'The drawers go into a map, because there is no room for a list. Such a number has at most 11 different primes, so up to 2,048 drawers, and finding the primes becomes the harder part.' },
  ],
  related: ['pairs-without-a-common-factor', 'numbers-divisible-by-one-of-a-list', 'smallest-prime-factor-of-every-number', 'count-numbers-without-common-factor'],
}
