const range = (n) => Array.from({ length: n }, (_, i) => i)
const lights = (x, n) => x.toString(2).padStart(n, '0')
const ones = (x) => [...x.toString(2)].filter((c) => c === '1').length
const list = (xs, word = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`)
const differing = (a, b, n) => range(n).filter((k) => ((a ^ b) >> k) & 1)
const lines = (way) => way.slice(1).map((to, i) => [way[i], to])
// Every pattern is a point, and a line joins two that differ in one light. With three lights that is a cube.
function cube(n) {
  const nodes = range(2 ** n).map((x) => lights(x, n)), edges = nodes.flatMap((_, x) => range(n).filter((k) => !((x >> k) & 1)).map((k) => [x, x | (1 << k)]))
  const low = Math.ceil(n / 2), place = (x) => { let i = x; for (let y = x >> 1; y; y >>= 1) i ^= y; return i }   // where x stands when neighbours differ in one light
  const pos = nodes.map((_, x) => {
    if (n < 4) return [(x & 1) * 2 + ((x >> 2) & 1) * 0.85, ((x >> 1) & 1) * 2 + ((x >> 2) & 1) * 0.85]
    const c = place(x & (2 ** low - 1)), r = place(x >> low)
    return [c + (r % 3 ? 0.3 : 0), r + (c % 3 ? 0.3 : 0)]
  })
  return { nodes, edges, pos }
}
// The patterns that are reached from x with the switches of `free`
const block = (x, free) => free.reduce((all, bit) => [...all, ...all.map((y) => y ^ bit)], [x])
const isShow = (got, n, first, last) => Array.isArray(got) && got.length === 2 ** n && got[0] === first && got.at(-1) === last && got.every((x, i) => Number.isInteger(x) && x >= 0 && x < 2 ** n && (!i || Math.clz32(x ^ got[i - 1]) === 31 - Math.log2(x ^ got[i - 1]))) && new Set(got).size === got.length
// Two patterns of n lights that differ in `many` lights
function apart(r, n, many) {
  const first = r.int(0, 2 ** n - 1)
  return { spots: n, first, last: r.shuffle(range(n)).slice(0, many).reduce((x, k) => x ^ (1 << k), first) }
}

export default {
  rank: 27016,
  title: 'Every light pattern once, from here to there',
  known: ['Gray code', 'Hamiltonian path'],
  also: ['order all patterns between two given ones', 'gray code with given start and end', 'hamiltonian path in a hypercube', 'differ by one bit permutation'],
  level: 'very hard',
  sections: ['graph-search', 'dp-advanced'],
  parts: { bits: 'bitmasks', 'graph-search': 'states-as-points', 'dp-advanced': 'bitmask-dp' },
  tags: ['bit tricks', 'graph', 'recursion', 'divide and conquer'],
  topics: ['divide-conquer'],
  about: 'A light show goes through all patterns of 17 spotlights, one switch at a time. Its first and its last pattern are given.',

  task: [
    'In a theatre hang `spots` spotlights. A pattern says which of them are on, and it is kept as one number: spotlight 0 counts 1, spotlight 1 counts 2, spotlight 2 counts 4, and so on.',
    'Plan a show that goes through **all** patterns, each exactly once, and also the one in which everything is dark. From one pattern to the next, exactly one spotlight is switched on or off. The show begins with the pattern `first` and ends with the pattern `last`.',
    'Return the patterns in the order of the show. If several orders are possible, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'lightShow',
    takes: {
      spots: { type: 'int', label: 'Spotlights', min: 1, max: 17, most: 4 },
      first: { type: 'int', label: 'First pattern', min: 0, max: 131071, most: 15 },
      last: { type: 'int', label: 'Last pattern', min: 0, max: 131071, most: 15 },
    },
    gives: 'int[]',
    valid: ({ spots, first, last }) => (Math.max(first, last) < 2 ** spots ? undefined : `With so few spotlights the patterns have the numbers 0 to ${2 ** spots - 1}.`),
  },
  same: (got, want, { spots, first, last }) => (want.length ? isShow(got, spots, first, last) : Array.isArray(got) && got.length === 0),
  examples: [
    { in: { spots: 3, first: 5, last: 2 }, out: [5, 7, 3, 1, 0, 4, 6, 2], why: 'In base two: 101, 111, 011, 001, 000, 100, 110, 010. All eight patterns are there, and only one place changes each time. Other orders are right too.' },
    { in: { spots: 3, first: 4, last: 6 }, out: [4, 5, 1, 0, 2, 3, 7, 6], why: 'From 100 to 110 it would be a single step, but the other six patterns have to be shown in between.' },
    { in: { spots: 2, first: 3, last: 0 }, out: [], why: 'From 11 one switch leads to 01 or 10, and from there to 00 or back. But 00 may only come last, and then one pattern is missing.' },
  ],
  limits: [
    { is: '1 to 17 spotlights', so: 'That are up to 131,072 patterns. A few steps for each are fine, trying out orders is not.' },
    { is: 'The patterns `first` and `last` lie between 0 and 131,071', met: ({ first, last }) => first === 131071 || last === 131071, so: 'Always below 2 to the power of `spots`. They may be equal, and then there is no show.' },
  ],
  hints: [
    'Count how many spotlights are on. What happens to this number with each switch, and how many switches does the whole show have? That tells when it is impossible.',
    'Pick a spotlight that is on in one of the two given patterns and off in the other. Show all patterns with its first state, switch it once, then show all with the other state. That leaves two smaller shows.',
    'You are free to choose the pattern at which the first half ends. Take one that differs from its beginning in a single light. Do you know an order for such a half already?',
  ],
  asks: {
    views: { cube: { type: 'graph', label: 'a line is one switch' }, show: { type: 'row', label: 'the show' } },
    *steps({ spots, first, last }) {
      const shape = cube(spots), empty = range(2 ** spots).map(() => ''), way = [5, 7, 3, 1, 0, 4, 6, 2], name = (x) => lights(x, spots)
      const row = (done) => empty.map((_, i) => (i < done ? name(way[i]) : ''))
      yield { say: 'Three spotlights have eight patterns. A line joins two of them that differ in one light.', cube: shape, show: { cells: empty } }
      yield { say: 'The show has to begin at 101 and to end at 010. Here all three lights differ.', cube: { ...shape, tone: { now: [first], pair: [last] } }, show: { cells: empty.map((_, i) => (i ? (i === 7 ? name(last) : '') : name(first))), tone: { now: [0], pair: [7] } } }
      yield { say: 'From 101 to 000 two lights would change at once. There is no line, so this is not allowed.', cube: { ...shape, tone: { bad: [5, 0] } }, show: { cells: row(1) } }
      yield { say: 'The short way over 111 and 011 does not count: four patterns would never be shown.', cube: { ...shape, tone: { gone: [0, 1, 4, 6], now: [5, 7, 3, 2] }, paths: { bad: [[5, 7], [7, 3], [3, 2]] } }, show: { cells: ['101', '111', '011', '010', '', '', '', ''], tone: { bad: [0, 1, 2, 3] } } }
      yield { say: 'This way visits every point once and ends at 010. Return its patterns as numbers.', cube: { ...shape, tone: { good: way }, paths: { good: lines(way) } }, show: { cells: row(8), tone: { good: range(8) } } }
    },
  },
  hidden: [
    { name: 'One spotlight', in: { spots: 1, first: 1, last: 0 }, breaks: 'A split that needs at least two lights. Here the whole show is the two given patterns.' },
    { name: 'Begins and ends alike', in: { spots: 2, first: 2, last: 2 }, breaks: 'Leaving out the question whether it can work. Each pattern comes once, so the show cannot come back to its beginning.', catches: ['Forgets to ask whether it can work'] },
    { name: 'Two lights differ', in: { spots: 3, first: 4, last: 7 }, breaks: 'Asking whether the numbers are even or odd. 4 and 7 look fine that way, but what counts is how many lights are on: one and three.', catches: ['Looks at the numbers, not at the lights', 'Forgets to ask whether it can work'] },
    { name: 'Both numbers even', in: { spots: 3, first: 6, last: 4 }, breaks: 'The same mistake the other way round. 6 and 4 are both even, and still there is a show, because one light differs.', catches: ['Looks at the numbers, not at the lights', 'Takes the usual row from the first pattern'] },
    { name: 'Light 0 is on at both ends', in: { spots: 4, first: 9, last: 13 }, breaks: 'Splitting at a light that is on in both patterns. Then the last pattern lies in the first half and is shown too early.', catches: ['Splits at a light without a look at it', 'Takes the usual row from the first pattern'] },
    { name: 'Three of four differ', in: { spots: 4, first: 2, last: 9 }, breaks: 'Knowing only shows whose ends lie side by side. Three lights differ here, and there is an order all the same.', catches: ['Gives up when more than one light differs', 'Takes the usual row from the first pattern'] },
    { name: 'Everything differs', in: { spots: 5, first: 21, last: 10 }, breaks: 'Beginning the second half next to the first pattern. The first half ended somewhere else, so two lights would change at once.', catches: ['Begins the second half beside the first pattern', 'Gives up when more than one light differs'] },
    { name: 'Six lights, one differs', in: { spots: 6, first: 27, last: 59 }, breaks: 'A door between the halves that is not the end of the first one. There are five such doors on the way here.', catches: ['Begins the second half beside the first pattern'] },
    { name: 'Largest size, all lights differ', size: 17, make: (r, n) => { const k = Math.min(17, n) | 1; return { spots: Math.min(17, k), first: 0, last: 2 ** Math.min(17, k) - 1 } }, breaks: 'Searching with steps back. From all dark to all on, a search gets lost long before it has seen all 131,072 patterns.', catches: ['search-with-steps-back', 'Gives up when more than one light differs', 'Takes the usual row from the first pattern'] },
    { name: 'Largest size, one light differs', size: 17, make: (r, n) => { const k = Math.min(17, n); return { spots: k, first: 2 ** k - 1, last: 2 ** k - 1 - 16 } }, breaks: 'The usual row as it is. It ends where its slowest light is switched, and that has to be the light that differs.', catches: ['search-with-steps-back', 'Takes the usual row from the first pattern', 'Splits at a light without a look at it'] },
    { name: 'Largest size, by chance', size: 17, make: (r, n) => apart(r, Math.min(17, n), Math.min(n, 9) | 1), breaks: 'Any order that is right only for some pairs of patterns. Nine lights differ here, somewhere among the seventeen.', catches: ['search-with-steps-back', 'Begins the second half beside the first pattern', 'Splits at a light without a look at it'] },
    { name: 'Largest size, and impossible', size: 17, make: (r, n) => apart(r, Math.min(17, n), 4), want: () => [], breaks: 'Searching until nothing is left to try. Four lights differ, so there is no show, and only thinking finds that out in time.', catches: ['Forgets to ask whether it can work'] },
  ],
  random: (r, n = r.int(1, 4)) => { const spots = Math.min(17, n); return apart(r, spots, r.int(0, spots)) },

  approaches: [
    {
      id: 'search-with-steps-back',
      name: 'Search, and step back at a dead end',
      time: 'O(n^(2ⁿ))', space: 'O(2ⁿ)',
      cost: 'n is the number of spotlights. At each of the 2ⁿ patterns there are up to n switches to try. For three lights that is done in some steps, for six it can already take millions, and with more lights the search is lost for most pairs.',
      idea: [
        'First something that helps every way. With each switch the number of lights that are on goes up or down by one, so it changes between even and odd. The show has 2ⁿ − 1 switches, an odd number. So one end has an even number of lights and the other an odd one, or there is no show.',
        'If it can work, begin with the first pattern and always switch one light so that a new pattern comes up. The last pattern is taken only when all others have been shown. When nothing new can be reached, take the last step back and try the next switch.',
      ],
      right: 'The search tries every switch at every pattern that is still possible, and a step is taken back only when all ways behind it have failed. So it finds a show if there is one. Two patterns with the same kind of number, both even or both odd, are sorted out before, because an odd number of changes cannot connect them.',
      use: 'For three or four lights, or when more rules are added and no plan is known.',
      views: { cube: { type: 'graph', label: 'a line is one switch' }, show: { type: 'row', label: 'the show so far' } },
      *steps({ spots: n, first, last }) {
        const total = 2 ** n, shape = cube(n), name = (x) => lights(x, n), cells = (order) => range(total).map((i) => (i < order.length ? name(order[i]) : ''))
        const draw = (at, say, order, tone, left = []) => ({ at, say, vars: {}, cube: { ...shape, tone: { pair: order.includes(last) ? [] : [last], kept: order.slice(0, -1), [tone]: [order.at(-1)], gone: left }, paths: { [tone === 'good' ? 'good' : 'now']: lines(order) } }, show: { cells: cells(order), tone: { [tone]: [order.length - 1] } } })
        const many = ones(first ^ last)
        if (many % 2 === 0) {
          yield { at: ['check', 'no'], say: `${name(first)} and ${name(last)} differ in ${many} lights. After ${total - 1} switches the number of lights that are on has changed between even and odd, but here it has not.`, vars: {}, cube: { ...shape, tone: { bad: first === last ? [first] : [first, last] } }, show: { cells: cells([]) } }
          return []
        }
        yield { at: ['check', 'begin'], say: `${name(first)} and ${name(last)} differ in ${many === 1 ? 'one light' : `${many} lights`}, an odd number, so it can work. Begin at ${name(first)}.`, vars: {}, cube: { ...shape, tone: { now: [first], pair: [last] } }, show: { cells: cells([first]), tone: { now: [0] } } }
        const order = [first], tries = [0], seen = new Set(order)
        let told = 1
        while (order.length < total) {
          const now = order.at(-1), k = tries[tries.length - 1]++
          if (k === n) {
            order.pop(); tries.pop(); seen.delete(now)
            if (told++ < 40) yield draw('back', `From ${name(now)} nothing new can be reached, and ${total - order.length - 1} ${total - order.length === 2 ? 'pattern is' : 'patterns are'} still missing. Step back.`, order, 'bad', [now])
            continue
          }
          const to = now ^ (1 << k)
          if (seen.has(to) || (to === last && order.length < total - 1)) continue
          seen.add(to); order.push(to); tries.push(0)
          if (told++ < 40 || order.length === total) yield draw('step', order.length === total ? `All others have been shown, so the last one, ${name(last)}, may come.` : `Switch light ${k}: ${name(to)} is new.${ones(to ^ last) === 1 && order.length < total - 1 ? ` ${name(last)} lies beside it, but it has to wait.` : ''}`, order, order.length === total ? 'good' : 'now')
        }
        yield { ...draw('end', `The show has all ${total} patterns.`, order, 'good'), show: { cells: cells(order), tone: { good: range(total) } } }
        return order
      },
      code: {
        python: `
def light_show(spots, first, last):
    if bin(first ^ last).count('1') % 2 == 0:    #@ check
        return []                                #@ no
    total = 1 << spots
    show, tries = [first], [0]                   #@ begin
    seen = [False] * total
    seen[first] = True                           #@ begin
    while len(show) < total:
        now, k = show[-1], tries[-1]
        tries[-1] += 1
        if k == spots:
            seen[now] = False
            show.pop()                           #@ back
            tries.pop()                          #@ back
            continue
        to = now ^ (1 << k)
        if seen[to] or (to == last and len(show) < total - 1):
            continue
        seen[to] = True
        show.append(to)                          #@ step
        tries.append(0)                          #@ step
    return show                                  #@ end
`,
        js: `
function lightShow(spots, first, last) {
  let odd = 0;
  for (let x = first ^ last; x > 0; x &= x - 1) odd ^= 1;  //@ check
  if (!odd) return [];                           //@ no
  const total = 1 << spots, seen = new Uint8Array(total);
  const show = [first], tries = [0];             //@ begin
  seen[first] = 1;                               //@ begin
  while (show.length < total) {
    const now = show[show.length - 1], k = tries[tries.length - 1]++;
    if (k === spots) {
      seen[now] = 0;
      show.pop();                                //@ back
      tries.pop();                               //@ back
      continue;
    }
    const to = now ^ (1 << k);
    if (seen[to] || (to === last && show.length < total - 1)) continue;
    seen[to] = 1;
    show.push(to);                               //@ step
    tries.push(0);                               //@ step
  }
  return show;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] lightShow(int spots, int first, int last) {
    if (Integer.bitCount(first ^ last) % 2 == 0)  //@ check
      return new int[0];                         //@ no
    int total = 1 << spots, size = 1;
    boolean[] seen = new boolean[total];
    int[] show = new int[total], tries = new int[total];
    show[0] = first;                             //@ begin
    seen[first] = true;                          //@ begin
    while (size < total) {
      int now = show[size - 1], k = tries[size - 1]++;
      if (k == spots) {
        seen[now] = false;
        size--;                                  //@ back
        continue;
      }
      int to = now ^ (1 << k);
      if (seen[to] || (to == last && size < total - 1)) continue;
      seen[to] = true;
      show[size] = to;                           //@ step
      tries[size++] = 0;                         //@ step
    }
    return show;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lightShow(int spots, int first, int last) {
  if (__builtin_popcount(first ^ last) % 2 == 0)  //@ check
    return {};                                   //@ no
  const int total = 1 << spots;
  vector<char> seen(total, 0);
  vector<int> show = {first}, tries = {0};       //@ begin
  seen[first] = 1;                               //@ begin
  while ((int)show.size() < total) {
    int now = show.back(), k = tries.back()++;
    if (k == spots) {
      seen[now] = 0;
      show.pop_back();                           //@ back
      tries.pop_back();                          //@ back
      continue;
    }
    int to = now ^ (1 << k);
    if (seen[to] || (to == last && (int)show.size() < total - 1)) continue;
    seen[to] = 1;
    show.push_back(to);                          //@ step
    tries.push_back(0);                          //@ step
  }
  return show;                                   //@ end
}
`,
      },
    },
    {
      id: 'two-halves-and-a-door',
      name: 'Two halves and a door between them',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Each call splits its patterns into two halves and only looks for a light that differs, which takes at most n steps. The many small calls at the end have only one or two lights left, so in all it is a few steps for each of the 131,072 patterns.',
      idea: [
        'The two given patterns differ somewhere. Take such a light and split at it: on one side all patterns in which it is as in the first one, on the other side those in which it is as in the last one. Each side is a show with one light less.',
        'The show goes through its first side completely, then switches this light once, and goes through the second side. The pattern at which it changes over is the door, and we may choose it.',
        'It must leave both sides possible. Take the first pattern and switch one of the other lights: this one is the door. Then on each side an odd number of lights differs again, and both are the same task, only smaller.',
      ],
      right: 'On the first side, start and door differ in one light, which is odd. In all an odd number of lights differs. Without the light of the split it is an even number, and the switch that leads to the door changes it by one, so for the second side it is odd again. So every smaller task has ends that differ in an odd number of lights, down to a single light, where the two ends are the whole show. Nothing comes twice, because the two sides have no pattern in common.',
      use: 'Whenever a walk through a symmetric world needs fixed ends. A promise like “an odd number differs”, which is handed on to the smaller tasks, is often the key.',
      views: { cube: { type: 'graph', label: 'a line is one switch' }, show: { type: 'row', label: 'the show so far' } },
      *steps({ spots: n, first, last }) {
        const total = 2 ** n, shape = cube(n), name = (x) => lights(x, n), order = [], many = ones(first ^ last), cells = () => range(total).map((i) => (i < order.length ? name(order[i]) : ''))
        if (many % 2 === 0) {
          yield { at: ['check', 'no'], say: `The ends ${name(first)} and ${name(last)} have both an even or both an odd number of lights on. ${total - 1} switches cannot connect them.`, vars: {}, cube: { ...shape, tone: { bad: first === last ? [first] : [first, last] } }, show: { cells: cells() } }
          return []
        }
        yield { at: 'check', say: `From ${name(first)} to ${name(last)}: ${many === 1 ? 'one light differs' : `${many} lights differ`}. That is odd, so there is a show.`, vars: {}, cube: { ...shape, tone: { now: [first], pair: [last] } }, show: { cells: cells() } }
        function* walk(free, start, goal) {
          if (free.length === 1) {
            const old = order.length
            order.push(start, goal)
            if (n < 6) yield { at: 'pair', say: `Only light ${Math.log2(free[0])} is left: ${name(start)}, then ${name(goal)}.`, vars: {}, cube: { ...shape, tone: { kept: order.slice(0, old), good: [start, goal] }, paths: { good: lines(order) } }, show: { cells: cells(), tone: { good: [old, old + 1] } } }
            return
          }
          const split = free.find((bit) => (start ^ goal) & bit), rest = free.filter((bit) => bit !== split), door = start ^ rest[0]
          if (free.length > n - 4) yield { at: 'split', say: `From ${name(start)} to ${name(goal)}: split at light ${Math.log2(split)}, which differs. The first half ends at the door ${name(door)}, the second begins at ${name(door ^ split)}.`, vars: {}, cube: { ...shape, tone: { kept: [...order], now: block(start, rest), pair: block(start ^ split, rest) }, paths: { good: lines(order), now: [[door, door ^ split]] } }, show: { cells: cells() } }
          yield* walk(rest, start, door)
          yield* walk(rest, door ^ split, goal)
        }
        yield* walk(range(n).map((k) => 1 << k), first, last)
        yield { at: 'end', say: `All small shows together have ${total} patterns, and every door is one switch.`, vars: {}, cube: { ...shape, tone: { good: [...order] }, paths: { good: lines(order) } }, show: { cells: cells(), tone: { good: range(total) } } }
        return order
      },
      code: {
        python: `
def light_show(spots, first, last):
    if bin(first ^ last).count('1') % 2 == 0:    #@ check
        return []                                #@ no
    show = []

    def walk(free, start, goal):
        if len(free) == 1:
            show.extend([start, goal])           #@ pair
            return
        split = next(bit for bit in free if (start ^ goal) & bit)  #@ split
        rest = [bit for bit in free if bit != split]  #@ split
        door = start ^ rest[0]                   #@ split
        walk(rest, start, door)
        walk(rest, door ^ split, goal)

    walk([1 << k for k in range(spots)], first, last)
    return show                                  #@ end
`,
        js: `
function lightShow(spots, first, last) {
  let odd = 0;
  for (let x = first ^ last; x > 0; x &= x - 1) odd ^= 1;  //@ check
  if (!odd) return [];                           //@ no
  const show = [], all = [];

  function walk(free, start, goal) {
    if (free.length === 1) {
      show.push(start, goal);                    //@ pair
      return;
    }
    const split = free.find((bit) => (start ^ goal) & bit);  //@ split
    const rest = free.filter((bit) => bit !== split);  //@ split
    const door = start ^ rest[0];                //@ split
    walk(rest, start, door);
    walk(rest, door ^ split, goal);
  }

  for (let k = 0; k < spots; k++) all.push(1 << k);
  walk(all, first, last);
  return show;                                   //@ end
}
`,
        java: `
class Solution {
  static int size;

  static int[] lightShow(int spots, int first, int last) {
    if (Integer.bitCount(first ^ last) % 2 == 0)  //@ check
      return new int[0];                         //@ no
    int[] show = new int[1 << spots], all = new int[spots];
    for (int k = 0; k < spots; k++) all[k] = 1 << k;
    size = 0;
    walk(show, all, first, last);
    return show;                                 //@ end
  }

  static void walk(int[] show, int[] free, int start, int goal) {
    if (free.length == 1) {
      show[size++] = start;                      //@ pair
      show[size++] = goal;                       //@ pair
      return;
    }
    int split = 0, kept = 0;
    for (int bit : free) if (split == 0 && ((start ^ goal) & bit) != 0) split = bit;  //@ split
    int[] rest = new int[free.length - 1];
    for (int bit : free) if (bit != split) rest[kept++] = bit;  //@ split
    int door = start ^ rest[0];                  //@ split
    walk(show, rest, start, door);
    walk(show, rest, door ^ split, goal);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(vector<int>& show, const vector<int>& free, int start, int goal) {
  if (free.size() == 1) {
    show.push_back(start);                       //@ pair
    show.push_back(goal);                        //@ pair
    return;
  }
  int split = 0;
  vector<int> rest;
  for (int bit : free) {
    if (split == 0 && ((start ^ goal) & bit)) split = bit;  //@ split
    else rest.push_back(bit);                    //@ split
  }
  int door = start ^ rest[0];                    //@ split
  walk(show, rest, start, door);
  walk(show, rest, door ^ split, goal);
}

vector<int> lightShow(int spots, int first, int last) {
  if (__builtin_popcount(first ^ last) % 2 == 0)  //@ check
    return {};                                   //@ no
  vector<int> show, all;
  for (int k = 0; k < spots; k++) all.push_back(1 << k);
  walk(show, all, first, last);
  return show;                                   //@ end
}
`,
      },
    },
    {
      id: 'the-usual-row-and-go-on',
      name: 'Show one half as usual, then go on',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every pattern comes out of the one before by a single switch, and which one it is can be read from a counter. No calls, no copies: besides the answer only the list of the lights that are left is kept.',
      idea: [
        'Look at the first half of the way with the door. It begins at a pattern and ends at one that differs in a single light. An order like that is well known: in step i switch the light whose number is the count of zeros at the end of i in base two. The last light of the list is switched only once, in the middle, and so the row ends right beside its beginning.',
        'So the first half needs no more thinking. Show it with this row, switch the light of the split, and what remains is one single task with one light less.',
        'Repeat this until one light is left. Then the present pattern and the last one are the end of the show.',
      ],
      right: 'In the usual row every light except the last one is switched an even number of times, and the last one once. So it ends at the start with the last light switched, and it has shown all patterns of these lights. Then the light of the split is switched, and it is never touched again. From the new pattern to the goal the number of differing lights is odd as before, so there is always one to split at, and with the last light exactly this one differs.',
      use: 'The one to write down. It also works when the patterns are needed one by one and nobody wants to keep the whole show.',
      views: { cube: { type: 'graph', label: 'a line is one switch' }, show: { type: 'row', label: 'the show so far' } },
      *steps({ spots: n, first, last }) {
        const total = 2 ** n, shape = cube(n), name = (x) => lights(x, n), order = [], many = ones(first ^ last), cells = () => range(total).map((i) => (i < order.length ? name(order[i]) : ''))
        if (many % 2 === 0) {
          yield { at: ['check', 'no'], say: `${many === 0 ? 'The first and the last pattern are the same' : `${many} lights differ between ${name(first)} and ${name(last)}`}, and that is an even number. There is no such show.`, vars: {}, cube: { ...shape, tone: { bad: first === last ? [first] : [first, last] } }, show: { cells: cells() } }
          return []
        }
        yield { at: 'check', say: `${many === 1 ? 'One light differs' : `${many} lights differ`} between ${name(first)} and ${name(last)}. That is odd, so go on.`, vars: {}, cube: { ...shape, tone: { now: [first], pair: [last] } }, show: { cells: cells() } }
        let now = first, free = range(n).map((k) => 1 << k)
        while (free.length > 1) {
          const split = free.find((bit) => (now ^ last) & bit), start = now, old = order.length
          free = free.filter((bit) => bit !== split)
          yield { at: 'split', say: `${name(now)} and ${name(last)} differ in light ${Math.log2(split)}. First show the ${2 ** free.length} patterns in which it ${now & split ? 'is on' : 'is off'}.`, vars: { split }, cube: { ...shape, tone: { kept: [...order], now: block(now, free), pair: block(now ^ split, free) }, paths: { good: lines(order) } }, show: { cells: cells() } }
          order.push(now)
          for (let i = 1; i < 2 ** free.length; i++) { now ^= free[31 - Math.clz32(i & -i)]; order.push(now) }
          yield { at: 'row', say: free.length > 1 ? `The usual row with the lights ${list(free.map((bit) => Math.log2(bit)))} ends at ${name(now)}: only light ${Math.log2(free.at(-1))} is different from ${name(start)}.` : `With light ${Math.log2(free[0])} alone the row is ${name(start)}, ${name(now)}.`, vars: { split, now }, cube: { ...shape, tone: { kept: order.slice(0, old), good: order.slice(old) }, paths: { good: lines(order) } }, show: { cells: cells(), tone: { good: range(order.length - old).map((i) => old + i) } } }
          const door = now
          now ^= split
          yield { at: 'door', say: `Switch light ${Math.log2(split)}, now and never again. The show goes on at ${name(now)}.`, vars: { split, now }, cube: { ...shape, tone: { kept: [...order], now: [now], pair: [last] }, paths: { good: lines(order), now: [[door, now]] } }, show: { cells: cells() } }
        }
        order.push(now, last)
        yield { at: 'end', say: `Only light ${Math.log2(free[0])} is left: ${name(now)} and ${name(last)} are the end. All ${total} patterns have been shown.`, vars: {}, cube: { ...shape, tone: { good: [...order] }, paths: { good: lines(order) } }, show: { cells: cells(), tone: { good: range(total) } } }
        return order
      },
      code: {
        python: `
def light_show(spots, first, last):
    if bin(first ^ last).count('1') % 2 == 0:    #@ check
        return []                                #@ no
    free = [1 << k for k in range(spots)]
    show, now = [], first
    while len(free) > 1:
        split = next(bit for bit in free if (now ^ last) & bit)  #@ split
        free.remove(split)                       #@ split
        show.append(now)                         #@ row
        for i in range(1, 1 << len(free)):
            k = (i & -i).bit_length() - 1        #@ row
            now ^= free[k]                       #@ row
            show.append(now)                     #@ row
        now ^= split                             #@ door
    return show + [now, last]                    #@ end
`,
        js: `
function lightShow(spots, first, last) {
  let odd = 0, now = first;
  for (let x = first ^ last; x > 0; x &= x - 1) odd ^= 1;  //@ check
  if (!odd) return [];                           //@ no
  const show = [], free = [];
  for (let k = 0; k < spots; k++) free.push(1 << k);
  while (free.length > 1) {
    const at = free.findIndex((bit) => (now ^ last) & bit);  //@ split
    const split = free.splice(at, 1)[0];         //@ split
    show.push(now);                              //@ row
    for (let i = 1; i < 1 << free.length; i++) {
      const k = 31 - Math.clz32(i & -i);         //@ row
      now ^= free[k];                            //@ row
      show.push(now);                            //@ row
    }
    now ^= split;                                //@ door
  }
  show.push(now, last);                          //@ end
  return show;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lightShow(int spots, int first, int last) {
    if (Integer.bitCount(first ^ last) % 2 == 0)  //@ check
      return new int[0];                         //@ no
    int[] show = new int[1 << spots];
    List<Integer> free = new ArrayList<>();
    for (int k = 0; k < spots; k++) free.add(1 << k);
    int now = first, size = 0;
    while (free.size() > 1) {
      int at = 0;
      while (((now ^ last) & free.get(at)) == 0) at++;  //@ split
      int split = free.remove(at);               //@ split
      show[size++] = now;                        //@ row
      for (int i = 1; i < 1 << free.size(); i++) {
        int k = Integer.numberOfTrailingZeros(i);  //@ row
        now ^= free.get(k);                      //@ row
        show[size++] = now;                      //@ row
      }
      now ^= split;                              //@ door
    }
    show[size++] = now;                          //@ end
    show[size] = last;                           //@ end
    return show;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lightShow(int spots, int first, int last) {
  if (__builtin_popcount(first ^ last) % 2 == 0)  //@ check
    return {};                                   //@ no
  vector<int> show, free;
  for (int k = 0; k < spots; k++) free.push_back(1 << k);
  int now = first;
  while (free.size() > 1) {
    int at = 0;
    while (!((now ^ last) & free[at])) at++;     //@ split
    int split = free[at];                        //@ split
    free.erase(free.begin() + at);               //@ split
    show.push_back(now);                         //@ row
    for (int i = 1; i < 1 << free.size(); i++) {
      int k = __builtin_ctz(i);                  //@ row
      now ^= free[k];                            //@ row
      show.push_back(now);                       //@ row
    }
    now ^= split;                                //@ door
  }
  show.push_back(now);                           //@ end
  show.push_back(last);                          //@ end
  return show;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the usual row from the first pattern',
      js: `
function lightShow(spots, first, last) {
  let odd = 0;
  for (let x = first ^ last; x > 0; x &= x - 1) odd ^= 1;
  if (!odd) return [];
  return Array.from({ length: 1 << spots }, (_, i) => first ^ i ^ (i >> 1));
}
`,
    },
    {
      name: 'Gives up when more than one light differs',
      js: `
function lightShow(spots, first, last) {
  const light = first ^ last;
  if (light === 0 || light & (light - 1)) return [];
  const free = [];
  for (let k = 0; k < spots; k++) if (1 << k !== light) free.push(1 << k);
  free.push(light);
  const show = [first];
  for (let i = 1; i < 1 << spots; i++) show.push(show[i - 1] ^ free[31 - Math.clz32(i & -i)]);
  return show;
}
`,
    },
    {
      name: 'Forgets to ask whether it can work',
      js: `
function lightShow(spots, first, last) {
  const show = [], free = [];
  let now = first;
  for (let k = 0; k < spots; k++) free.push(1 << k);
  while (free.length > 1) {
    const at = Math.max(0, free.findIndex((bit) => (now ^ last) & bit));
    const split = free.splice(at, 1)[0];
    show.push(now);
    for (let i = 1; i < 1 << free.length; i++) show.push((now ^= free[31 - Math.clz32(i & -i)]));
    now ^= split;
  }
  show.push(now, last);
  return show;
}
`,
    },
    {
      name: 'Looks at the numbers, not at the lights',
      js: `
function lightShow(spots, first, last) {
  if ((first + last) % 2 === 0) return [];
  const show = [], free = [];
  let now = first;
  for (let k = 0; k < spots; k++) free.push(1 << k);
  while (free.length > 1) {
    const at = Math.max(0, free.findIndex((bit) => (now ^ last) & bit));
    const split = free.splice(at, 1)[0];
    show.push(now);
    for (let i = 1; i < 1 << free.length; i++) show.push((now ^= free[31 - Math.clz32(i & -i)]));
    now ^= split;
  }
  show.push(now, last);
  return show;
}
`,
    },
    {
      name: 'Splits at a light without a look at it',
      js: `
function lightShow(spots, first, last) {
  let odd = 0, now = first;
  for (let x = first ^ last; x > 0; x &= x - 1) odd ^= 1;
  if (!odd) return [];
  const show = [], free = [];
  for (let k = 0; k < spots; k++) free.push(1 << k);
  while (free.length > 1) {
    const split = free.shift();
    show.push(now);
    for (let i = 1; i < 1 << free.length; i++) show.push((now ^= free[31 - Math.clz32(i & -i)]));
    now ^= split;
  }
  show.push(now, now ^ free[0]);
  return show;
}
`,
    },
    {
      name: 'Begins the second half beside the first pattern',
      js: `
function lightShow(spots, first, last) {
  let odd = 0, start = first;
  for (let x = first ^ last; x > 0; x &= x - 1) odd ^= 1;
  if (!odd) return [];
  const show = [], free = [];
  for (let k = 0; k < spots; k++) free.push(1 << k);
  while (free.length > 1) {
    const at = Math.max(0, free.findIndex((bit) => (start ^ last) & bit));
    const split = free.splice(at, 1)[0];
    let now = start;
    show.push(now);
    for (let i = 1; i < 1 << free.length; i++) show.push((now ^= free[31 - Math.clz32(i & -i)]));
    start ^= split;
  }
  show.push(start, start ^ free[0]);
  return show;
}
`,
    },
  ],
  mistakes: [
    { title: 'The usual row ends where it wants', text: 'The row `i ^ (i >> 1)`, moved to the first pattern, shows everything once. But its end is fixed: it lies beside the beginning and differs in the highest light. For any other last pattern it is no answer.', wrong: 'Takes the usual row from the first pattern', shows: { spots: 2, first: 1, last: 0 } },
    { title: 'Searching for a show that cannot exist', text: 'If an even number of lights differs, no order will do, and a search finds that out only after it has tried everything. Count the lights that differ before you start.', wrong: 'Forgets to ask whether it can work', shows: { spots: 3, first: 1, last: 7 } },
    { title: 'Even numbers and even lights', text: 'Whether a number is even only says whether spotlight 0 is on. What changes with every switch is the number of lights that are on. Take the XOR of both patterns and count its ones.', wrong: 'Looks at the numbers, not at the lights', shows: { spots: 3, first: 0, last: 2 } },
    { title: 'Splitting at a light that does not differ', text: 'Then both given patterns lie on the same side. The show would have to leave this side and come back to it, but it goes through each side in one piece.', wrong: 'Splits at a light without a look at it', shows: { spots: 3, first: 5, last: 7 } },
    { title: 'Jumping back to the beginning', text: 'The second half begins where the first one ended, with one light switched. If you begin it beside the first pattern of all, two lights change at this moment.', wrong: 'Begins the second half beside the first pattern', shows: { spots: 3, first: 2, last: 5 } },
  ],
  questions: [
    { q: 'Is there always a show when an odd number of lights differs?', a: 'Yes, and the way with two halves proves it: it hands the same promise on to smaller tasks until two patterns are left. The even case never works. So counting the lights that differ decides it for any number of spotlights.' },
    { q: 'Why does the usual row end beside its beginning?', a: 'Light 0 is switched in every second step, light 1 in every fourth, and so on, and the last one only in the middle. All but the last are switched an even number of times. So they are back in their first state, and only the last one is different.' },
    { q: 'How many such shows are there?', a: 'For three lights and two ends that fit there are only a few, and with every further light the number explodes. Nobody knows a formula for it. For this task one of them is enough.' },
    { q: 'Where is an order like this used?', a: 'Wherever only one thing should change at a time: when settings of a machine are tested one after the other, or in discs that measure an angle. Fixed ends help when one test has to follow on from another.' },
  ],
  related: ['rows-that-change-one-bit', 'write-down-a-set-as-one-number', 'swap-places-without-a-third-one', 'way-with-the-largest-xor'],
}
