const M = 100000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (n) => n.toLocaleString('en-US')
const NAMES = ['Ida', 'Jan', 'Kim', 'Lou', 'Mia']
const own = (name) => `${name}’s`
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const guests = (n) => `${n} ${n === 1 ? 'guest' : 'guests'}`
const ways = (n) => `${said(n)} ${n === 1 ? 'way' : 'ways'}`
const factorial = (n) => (n < 2 ? 1 : n * factorial(n - 1))
const choose = (n, k) => factorial(n) / factorial(k) / factorial(n - k)

export default {
  rank: 752,
  title: 'Nobody gets their own back',
  known: ['derangements', 'hat check problem'],
  also: ['permutations without a fixed point', 'subfactorial', 'secret santa count', 'montmort matching problem'],
  level: 'medium',
  sections: ['dp-advanced'],
  tags: ['combinations', 'counting', 'recursion', 'dynamic programming'],
  topics: [],
  about: 'After a concert everybody takes some umbrella in the dark. In how many ways does nobody go home with their own?',

  task: [
    'After a concert the light in the cloakroom goes out. Each of the `guests` guests has left one umbrella there, and each of them now takes one in the dark. In the end every umbrella has gone home with somebody.',
    'In how many of all possible ways does nobody have their own umbrella? The number gets very long, so return only its last five digits. That is the rest it leaves when it is divided by 100,000.',
  ],
  call: {
    name: 'nobodyHasOwn',
    takes: { guests: { type: 'int', label: 'Guests', min: 1, max: 10000, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { guests: 4 }, out: 9, why: 'There are 24 ways to hand out four umbrellas. In 15 of them at least one guest has the right one.' },
    { in: { guests: 3 }, out: 2, why: 'The umbrellas can only go round in a circle, one way or the other. If two guests swap, the third one has their own.' },
    { in: { guests: 2 }, out: 1, why: 'The two have to swap.' },
    { in: { guests: 1 }, out: 0, why: 'Only one umbrella is there, and it is the right one.' },
  ],
  limits: [
    { is: '1 to 10,000 guests', so: 'With 20 guests there are 895 quadrillion ways already. They can be counted, but not tried one by one.' },
    { is: 'Only the last five digits', so: 'For 10,000 guests the number has 35,660 digits. Nothing is ever divided here, so the rest may be taken after every step.', met: ({ guests: n }) => n >= 9 },
  ],
  hints: [
    'Work it out by hand for one, two and three guests first. What happens to the third guest when the other two swap?',
    'Follow the first guest, Ida. She takes Jan’s umbrella. Now look at Jan: he either takes Ida’s, or he does not. What is left in each case?',
    'If Jan does not take Ida’s umbrella, then this is the one he must not have. So everybody who is left has exactly one forbidden umbrella again. Which smaller question is that?',
  ],
  asks: {
    views: { hands: { type: 'grid', label: 'who goes home with whose umbrella' } },
    *steps() {
      const top = NAMES.slice(0, 4), draw = (say, ...rows) => ({ say, hands: { rows: [...rows.map(([names]) => names), ...range(rows.length, 3).map(() => ['', '', '', ''])], top, tone: Object.fromEntries(['good', 'bad', 'now'].map((t) => [t, rows.flatMap(([, look], r) => (look?.[t] ?? []).map((c) => [r, c]))])) } })
      const one = ['Jan', 'Ida', 'Lou', 'Kim'], two = ['Jan', 'Kim', 'Ida', 'Lou'], three = ['Jan', 'Kim', 'Lou', 'Ida']
      yield draw('Ida, Jan, Kim and Lou have left an umbrella each. Now everybody takes one in the dark. Here Ida has Jan’s, Jan has Ida’s, and Kim and Lou have swapped too.', [one, { now: [0, 1, 2, 3] }])
      yield draw('Nobody has their own. So this way counts.', [one, { good: [0, 1, 2, 3] }])
      yield draw('Here Lou has found the right umbrella. It is only one of the four, but this way does not count.', [one, { good: [0, 1, 2, 3] }], [two, { bad: [3] }])
      yield draw('Another way that counts: the umbrellas go round in a circle, and nobody has their own.', [one, { good: [0, 1, 2, 3] }], [two, { bad: [3] }], [three, { good: [0, 1, 2, 3] }])
      yield draw('For four guests there are 9 such ways. Return 9. Of longer numbers only the last five digits are wanted.', [one, { good: [0, 1, 2, 3] }], [two, { bad: [3] }], [three, { good: [0, 1, 2, 3] }])
    },
  },
  cases: [
    { name: 'Five guests', in: { guests: 5 } },
    { name: 'Six guests', in: { guests: 6 } },
    { name: 'Seven guests', in: { guests: 7 } },
    { name: 'Eight guests', in: { guests: 8 } },
    { name: 'The first number with six digits', in: { guests: 9 } },
  ],
  large: [100, 1001, 10000],
  random: (r, n) => ({ guests: n ? r.int(n >> 1, n) : r.int(1, 5) }),
  worst: (n) => ({ guests: n }),

  approaches: [
    {
      id: 'hand-them-out',
      name: 'Hand out the umbrellas in every way',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'About a third of all `n!` ways is walked to the end, and in each of them every guest looks through all umbrellas. For 15 guests these are 481 billion ways.',
      idea: [
        'Let one guest after the other take an umbrella. Each of them can take any that is still there, except their own. When everybody has one, a way is complete and counts 1.',
        'Then go back to the last guest who had another choice, and let them take that one.',
      ],
      right: 'Every guest tries every umbrella that is allowed and still there. So every way in which nobody has their own is reached. It is reached only once, because two different ways part at the first guest who takes something else.',
      use: 'To see the ways themselves, and to check a faster solution for up to about ten guests.',
      views: { hands: { type: 'grid', label: 'who takes whose umbrella' }, found: { type: 'items', label: 'ways found, written with first letters' } },
      *steps({ guests: n }) {
        const names = NAMES.slice(0, n), taken = [], found = []
        const draw = (tone) => ({ hands: { rows: [names.map((_, c) => (taken[c] === undefined ? '' : names[taken[c]]))], top: names, tone }, found: { cells: found, tone: tone.good ? { now: [found.length - 1] } : {} } })
        const cells = () => names.map((_, c) => [0, c])
        yield { at: 'start', say: n === 1 ? 'Ida is the only guest, and there is one umbrella.' : `${listed(names)} take one umbrella each, one guest after the other. Nobody may take their own.`, vars: { found: 0 }, ...draw({}) }
        function* next(guest) {
          if (guest === n) {
            found.push(taken.map((i) => names[i][0]).join(''))
            yield { at: 'full', say: `${listed(taken.map((i, g) => `${names[g]} ${g ? '' : 'has '}${own(names[i])}`))}. Nobody has their own, so this is way ${found.length}.`, vars: { found: found.length }, ...draw({ good: cells() }) }
            return
          }
          const free = names.map((_, i) => i).filter((i) => !taken.includes(i))
          if (free.length === 1 && free[0] === guest) {
            yield { at: 'try', say: `Only ${own(names[guest])} own umbrella is left for ${names[guest]}. This way is no good, go back.`, vars: { found: found.length }, ...draw({ bad: [[0, guest]] }) }
            return
          }
          for (const i of free) if (i !== guest) { taken.push(i); yield* next(guest + 1); taken.pop() }
        }
        yield* next(0)
        yield { at: 'end', say: `All choices have been tried. In ${ways(found.length)} nobody has their own umbrella.`, vars: { ways: found.length }, ...draw({}) }
        return found.length % M
      },
      code: {
        python: `
def nobody_has_own(guests):
    gone = [False] * guests

    def hand_out(guest):
        if guest == guests:
            return 1                         #@ full
        ways = 0
        for umbrella in range(guests):
            if umbrella != guest and not gone[umbrella]:   #@ try
                gone[umbrella] = True
                ways += hand_out(guest + 1)
                gone[umbrella] = False
        return ways

    ways = hand_out(0)                       #@ start
    return ways % 100000                     #@ end
`,
        js: `
function nobodyHasOwn(guests) {
  const gone = new Array(guests).fill(false);

  function handOut(guest) {
    if (guest === guests) return 1;          //@ full
    let ways = 0;
    for (let umbrella = 0; umbrella < guests; umbrella++) {
      if (umbrella !== guest && !gone[umbrella]) {   //@ try
        gone[umbrella] = true;
        ways += handOut(guest + 1);
        gone[umbrella] = false;
      }
    }
    return ways;
  }

  const ways = handOut(0);                   //@ start
  return ways % 100000;                      //@ end
}
`,
        java: `
class Solution {
  static long handOut(int guest, boolean[] gone) {
    if (guest == gone.length) return 1;      //@ full
    long ways = 0;
    for (int umbrella = 0; umbrella < gone.length; umbrella++) {
      if (umbrella != guest && !gone[umbrella]) {   //@ try
        gone[umbrella] = true;
        ways += handOut(guest + 1, gone);
        gone[umbrella] = false;
      }
    }
    return ways;
  }

  static int nobodyHasOwn(int guests) {
    long ways = handOut(0, new boolean[guests]);   //@ start
    return (int) (ways % 100000);            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long handOut(size_t guest, vector<bool>& gone) {
  if (guest == gone.size()) return 1;        //@ full
  long long ways = 0;
  for (size_t umbrella = 0; umbrella < gone.size(); umbrella++) {
    if (umbrella != guest && !gone[umbrella]) {   //@ try
      gone[umbrella] = true;
      ways += handOut(guest + 1, gone);
      gone[umbrella] = false;
    }
  }
  return ways;
}

int nobodyHasOwn(int guests) {
  vector<bool> gone(guests, false);
  long long ways = handOut(0, gone);         //@ start
  return ways % 100000;                      //@ end
}
`,
      },
    },
    {
      id: 'take-off-the-lucky-ones',
      name: 'Take off the ways with some right umbrellas',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each number of guests one sum over all smaller numbers. For 10,000 guests these are 50 million products.',
      idea: [
        'Without any rule 4 guests have 4 · 3 · 2 · 1 = 24 ways: four umbrellas for the first one, three for the second and so on. Sort these ways by the number of guests who have their own.',
        'Take the ways in which exactly one has it. This lucky guest can be any of the 4. The other 3 all have a wrong one, and in how many ways that can be is the same question with 3 guests: 2. So there are 4 · 2 = 8 such ways.',
        'Do the same for exactly two, three and four lucky guests, and take all of that away from the 24. What is left are the ways without any.',
        'Two things have to be known for this. The answers for fewer guests: so begin with the smallest number. And how many pairs or triples there are among the guests: these numbers stand in the number triangle, and `choose` is its row for `m`. Each row is made from the one before by adding neighbours.',
      ],
      right: 'Every way has one exact set of lucky guests. So it is counted in one group and in no other, and all groups together are the 24. In a group the lucky ones leave with their own umbrellas, and the umbrellas that stay belong to those who stay. That is the question itself with fewer guests.',
      use: 'When you also want to know in how many ways exactly one or exactly two have their own: these numbers come up on the way.',
      views: { groups: { type: 'grid', label: 'ways, by how many have their own' }, wrong: { type: 'row', label: 'ways without any, by number of guests' } },
      *steps({ guests: n }) {
        const answers = [1], top = ['who', 'others', 'ways'], left = [...range(0, n + 1).map((k) => (k ? `${k} right` : 'none')), 'all'], rows = left.map(() => ['', '', ''])
        const draw = (tone, row = {}) => ({ groups: { rows, top, left, tone }, wrong: { cells: range(0, n + 1).map((i) => answers[i] ?? ''), tone: row } })
        yield { at: 'start', say: 'Begin small. If nobody is there, nothing has to be handed out. That is 1 way, and it will be needed.', vars: { m: 0 }, ...draw({}, { now: [0] }) }
        for (let m = 1; m < n; m++) {
          const parts = range(1, m + 1).map((k) => choose(m, k) * answers[m - k]), all = factorial(m), rest = all - parts.reduce((a, b) => a + b, 0)
          answers.push(rest)
          for (let k = 1; k <= m; k++) rows[k] = [choose(m, k), answers[m - k], parts[k - 1]]
          rows[0] = ['', '', rest]
          rows[n + 1] = ['', '', all]
          yield { at: 'note', say: `${guests(m)}: ${ways(all)} without a rule. ${m === 1 ? 'There the guest has their own' : `Take off those with ${listed(range(1, m + 1))} right: ${listed(parts)}`}. ${rest || 'None'} ${rest === 1 ? 'is' : 'are'} left.`, vars: { m }, ...draw({ pair: range(1, m + 1).map((k) => [k, 2]), now: [[0, 2]] }, { now: [m] }) }
        }
        const all = factorial(n)
        let rest = all
        rows.forEach((_, r) => { rows[r] = ['', '', r > n ? all : ''] })
        yield { at: 'all', say: `Now ${guests(n)}. Without a rule there ${all === 1 ? 'is' : 'are'} ${range(1, n + 1).reverse().join(' · ')}${n > 1 ? ` = ${all}` : ''} ${all === 1 ? 'way' : 'ways'}.`, vars: { m: n, left: rest }, ...draw({ now: [[n + 1, 2]] }) }
        for (let k = 1; k <= n; k++) {
          const who = choose(n, k), others = answers[n - k]
          rows[k] = [who, others, who * others]
          rest -= who * others
          yield { at: 'take', say: k === n ? `${n === 1 ? 'The guest has' : `All ${n} have`} their own: that is 1 way. ${rest || 'None'} ${rest === 1 ? 'is' : 'are'} left.` : k === n - 1 ? `Exactly ${k} right cannot be. The last umbrella then belongs to the last guest, and it is right too. So still ${rest} ${rest === 1 ? 'is' : 'are'} left.` : `Exactly ${k} right: ${k === 1 ? `it can be any of the ${n}` : `${n} · ${n - 1}${range(2, k).map((i) => ` · ${n - i}`).join('')} / ${factorial(k)} = ${who} choices who they are`}. The other ${n - k} ${n - k === 2 ? 'both' : 'all'} have a wrong one in ${ways(others)}. ${who} · ${others} = ${who * others}, so ${rest} ${rest === 1 ? 'is' : 'are'} left.`, vars: { m: n, left: rest }, ...draw({ now: [[k, 0], [k, 1], [k, 2]] }, { pair: [n - k] }) }
        }
        rows[0] = ['', '', rest]
        answers.push(rest)
        yield { at: 'note', say: `What is left are the ways in which nobody has their own: ${rest}.`, vars: { m: n, left: rest }, ...draw({ good: [[0, 2]] }, { good: [n] }) }
        return rest % M
      },
      code: {
        python: `
M = 100000

def nobody_has_own(guests):
    wrong = [1]                              #@ start
    ways_all, choose = 1, [1]
    for m in range(1, guests + 1):
        ways_all = ways_all * m % M          #@ all
        choose = [1] + [(a + b) % M for a, b in zip(choose, choose[1:])] + [1]
        left = ways_all
        for right in range(1, m + 1):
            left -= choose[right] * wrong[m - right]   #@ take
        wrong.append(left % M)               #@ note
    return wrong[guests]
`,
        js: `
const M = 100000;

function nobodyHasOwn(guests) {
  const wrong = [1], choose = [1];           //@ start
  let all = 1;
  for (let m = 1; m <= guests; m++) {
    all = all * m % M;                       //@ all
    choose.push(1);
    for (let k = m - 1; k > 0; k--) choose[k] = (choose[k] + choose[k - 1]) % M;
    let left = all;
    for (let right = 1; right <= m; right++) {
      left = (left + M - choose[right] * wrong[m - right] % M) % M;   //@ take
    }
    wrong.push(left);                        //@ note
  }
  return wrong[guests];
}
`,
        java: `
class Solution {
  static final int M = 100000;

  static int nobodyHasOwn(int guests) {
    long[] wrong = new long[guests + 1], choose = new long[guests + 1];
    wrong[0] = choose[0] = 1;                //@ start
    long all = 1;
    for (int m = 1; m <= guests; m++) {
      all = all * m % M;                     //@ all
      for (int k = m; k > 0; k--) choose[k] = (choose[k] + choose[k - 1]) % M;
      long left = all;
      for (int right = 1; right <= m; right++) {
        left = (left + M - choose[right] * wrong[m - right] % M) % M;   //@ take
      }
      wrong[m] = left;                       //@ note
    }
    return (int) wrong[guests];
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long M = 100000;

int nobodyHasOwn(int guests) {
  vector<long long> wrong(guests + 1), choose(guests + 1);
  wrong[0] = choose[0] = 1;                  //@ start
  long long all = 1;
  for (int m = 1; m <= guests; m++) {
    all = all * m % M;                       //@ all
    for (int k = m; k > 0; k--) choose[k] = (choose[k] + choose[k - 1]) % M;
    long long left = all;
    for (int right = 1; right <= m; right++) {
      left = (left + M - choose[right] * wrong[m - right] % M) % M;   //@ take
    }
    wrong[m] = left;                         //@ note
  }
  return wrong[guests];
}
`,
      },
    },
    {
      id: 'follow-the-first-guest',
      name: 'Follow the first guest',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one multiplication for each number of guests up to n. Only the last two answers are kept.',
      idea: [
        'Below every guest lies the one umbrella they must not take. Now Ida takes one that is not hers, say Jan’s. There are `n - 1` umbrellas she can choose from, and it goes on in the same way with each of them.',
        'Look at Jan next. Either he takes Ida’s umbrella. Then the two have swapped and can go home, and the question is left for the other `n - 2` guests.',
        'Or he does not take Ida’s. Then that is the one umbrella he must not have, just as his own was before. So lay it down below him. Now `n - 1` guests are there, and again each of them has one forbidden umbrella. That is the same question with one guest less.',
        'So the answer for `n` is `n - 1` times the sum of the two answers before.',
      ],
      right: 'Jan has Ida’s umbrella in the end or he has not, so every way belongs to exactly one of the two cases. In the second case the umbrella below Jan is not his own, but that does not matter. What counts is only that each guest has one forbidden umbrella and that no two of them have the same one. Whose name is on it plays no part.',
      use: 'Always when only the count is asked for. Nothing is divided, so it works for the rest by any number.',
      views: { pairs: { type: 'grid', label: 'below each guest the forbidden umbrella' }, answers: { type: 'row', label: 'ways, by number of guests' } },
      *steps({ guests: n }) {
        const names = NAMES.slice(0, n), blank = names.map(() => ''), answers = range(0, n + 1).map(() => ''), left = ['guest', 'not']
        const draw = (who, not, tone, row = {}, arrows) => ({ pairs: { rows: [who, not], left, tone, ...(arrows && { arrows }) }, answers: { cells: answers, tone: row } })
        const from = (k) => names.map((x, i) => (i >= k ? x : ''))
        if (n > 1) {
          const rest = names.slice(2)
          yield { at: [], say: `${n} guests, and below each one lies the umbrella they must not take. At the beginning that is their own.`, vars: {}, ...draw(names, names, { bad: names.map((_, c) => [1, c]) }) }
          yield { at: [], say: `Ida takes one that is not hers. She has ${n - 1} to choose from. Say she takes Jan’s.`, vars: {}, ...draw(names, names, { now: [[0, 0], [1, 1]] }, {}, [[[0, 0], [1, 1]]]) }
          const now = [...blank], still = [...blank]
          names.forEach((x, i) => { if (i) now[i] = x; if (i !== 1) still[i] = x })
          yield { at: [], say: 'She leaves with it. Now Jan has no umbrella below him, and Ida’s lies there without a guest above it. Will Jan take it?', vars: {}, ...draw(now, still, { pair: [[0, 1], [1, 0]] }) }
          yield { at: [], say: `First case: yes. Ida and Jan have swapped and are gone. ${rest.length ? `${listed(rest)} ${rest.length === 1 ? 'is' : 'are'} left, each with one forbidden umbrella: the question for ${guests(n - 2)}.` : 'Nobody is left, and all is done.'}`, vars: {}, ...draw(from(2), from(2), { gone: [[0, 0], [1, 0], [0, 1], [1, 1]], bad: rest.map((_, i) => [1, i + 2]) }, { now: [n - 2] }) }
          const slid = from(1).map((x, i) => (i === 1 ? 'Ida' : x))
          yield { at: [], say: `Second case: no. Then Ida’s is the one Jan must not take, so lay it below him. The first picture is back, with one guest less: the question for ${guests(n - 1)}.`, vars: {}, ...draw(from(1), slid, { gone: [[0, 0], [1, 0]], bad: range(2, n).map((c) => [1, c]), now: [[1, 1]] }, { now: [n - 1] }) }
          yield { at: [], say: `So each of the ${n - 1} umbrellas Ida can take gives the ways for ${n - 2} plus the ways for ${n - 1} guests. Work these out, from the smallest on.`, vars: {}, ...draw(names, names, { now: [[0, 0]], pair: range(1, n).map((c) => [1, c]) }, { pair: [n - 2, n - 1], now: [n] }) }
        }
        answers[0] = 1
        answers[1] = 0
        let before = 1, now = 0
        yield { at: 'start', say: 'With nobody there, 1 way: nothing has to be done. With 1 guest there is no way, because only the forbidden umbrella is there.', vars: { before, now }, ...draw([names[0], ...blank.slice(1)], [names[0], ...blank.slice(1)], { bad: [[1, 0]] }, { now: [0, 1] }) }
        for (let m = 2; m <= n; m++) {
          const next = (m - 1) * (before + now), group = names.map((x, i) => (i < m ? x : ''))
          answers[m] = next
          yield { at: 'step', say: `${m} guests: ${m === 2 ? 'the first one can only take the other umbrella' : `the first one can take ${m - 1} umbrellas`}. ${m - 1} · (${before} + ${now}) = ${next}.`, vars: { m, before: now, now: next }, ...draw(group, group, { now: [[0, 0]], pair: range(1, m).map((c) => [1, c]) }, { pair: [m - 2, m - 1], now: [m] }) }
          before = now
          now = next
        }
        const all = factorial(n)
        yield { at: 'end', say: n < 3 ? `The answer for ${guests(n)} is ${now}.` : `The answer is ${now} of ${all} ways, which is ${Math.round((100 * now) / all)} of 100. ${n < 5 ? 'From 5 guests on it' : 'And it'} is always about 37 of 100, with 10 guests as well as with 10,000.`, vars: { now }, ...draw(names, names, {}, { good: [n] }) }
        return now % M
      },
      code: {
        python: `
def nobody_has_own(guests):
    before, now = 1, 0                       #@ start
    for m in range(2, guests + 1):
        before, now = now, (m - 1) * (before + now) % 100000   #@ step
    return now                               #@ end
`,
        js: `
function nobodyHasOwn(guests) {
  let before = 1, now = 0;                   //@ start
  for (let m = 2; m <= guests; m++) {
    [before, now] = [now, (m - 1) * (before + now) % 100000];   //@ step
  }
  return now;                                //@ end
}
`,
        java: `
class Solution {
  static int nobodyHasOwn(int guests) {
    long before = 1, now = 0;                //@ start
    for (int m = 2; m <= guests; m++) {
      long next = (m - 1) * (before + now) % 100000;   //@ step
      before = now;
      now = next;
    }
    return (int) now;                        //@ end
  }
}
`,
        cpp: `
int nobodyHasOwn(int guests) {
  long long before = 1, now = 0;             //@ start
  for (int m = 2; m <= guests; m++) {
    long long next = (m - 1) * (before + now) % 100000;   //@ step
    before = now;
    now = next;
  }
  return now;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets every guest choose among all umbrellas but their own',
      js: `
function nobodyHasOwn(guests) {
  let ways = 1;
  for (let i = 0; i < guests; i++) ways = ways * (guests - 1) % 100000;
  return ways;
}
`,
    },
    {
      name: 'Counts only the ways that go round in one large circle',
      js: `
function nobodyHasOwn(guests) {
  if (guests === 1) return 0;
  let ways = 1;
  for (let i = 2; i < guests; i++) ways = ways * i % 100000;
  return ways;
}
`,
    },
    {
      name: 'Takes off only the one way in which all have their own',
      js: `
function nobodyHasOwn(guests) {
  let ways = 1;
  for (let i = 2; i <= guests; i++) ways = ways * i % 100000;
  return (ways + 99999) % 100000;
}
`,
    },
    {
      name: 'Forgets that Jan can take another umbrella than Ida’s',
      js: `
function nobodyHasOwn(guests) {
  let ways = guests % 2 ? 0 : 1;
  for (let m = 2 + guests % 2; m <= guests; m += 2) ways = ways * (m - 1) % 100000;
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting two guests take the same umbrella', text: 'Each of four guests has three umbrellas that are not theirs, and 3 · 3 · 3 · 3 is 81. But then Ida and Kim may both go home with Jan’s. What one guest takes is missing for all others.', wrong: 'Lets every guest choose among all umbrellas but their own', shows: { guests: 3 } },
    { title: 'Seeing only the large circle', text: 'Ida has Jan’s, Jan has Kim’s, Kim has Lou’s, Lou has Ida’s: of this kind there are 6 ways. The guests can also swap in pairs, and that gives 3 more. For two and three guests both counts agree, so the mistake shows only at four.', wrong: 'Counts only the ways that go round in one large circle', shows: { guests: 4 } },
    { title: 'The opposite of all is not none', text: 'If not everybody has the right umbrella, some still can. Of the 24 ways for four guests 23 are not perfect, but only 9 are all wrong.', wrong: 'Takes off only the one way in which all have their own', shows: { guests: 3 } },
    { title: 'Counting only the swaps', text: 'If Ida takes Jan’s umbrella, Jan need not take Ida’s. Whoever leaves out this second case counts only the ways in which the guests swap in pairs. With three guests that is none at all.', wrong: 'Forgets that Jan can take another umbrella than Ida’s', shows: { guests: 3 } },
  ],
  questions: [
    { q: 'Why does it stay at 37 of 100, however many guests come?', a: 'Each guest gets the right umbrella with a chance of 1 in `n`, and there are `n` guests. So on average one of them is right, whatever `n` is: more guests and smaller chances cancel out. The share of ways without any comes closer and closer to 1 divided by 2.71828, the number e.' },
    { q: 'What are derangements?', a: 'That is the usual name for orders in which nothing stands at its own place. The numbers begin with 0, 1, 2, 9, 44, 265 and 1,854.' },
    { q: 'Is there an even shorter rule?', a: 'Yes. Multiply the answer before by `n`, then add 1 if `n` is even and take 1 away if it is odd: 4 · 2 + 1 = 9 and 5 · 9 - 1 = 44. It follows from the rule with the two answers.' },
    { q: 'How do I draw names for presents so that nobody gets their own?', a: 'Mix all names and look. If somebody has their own, mix all of them again. As about 37 of 100 tries are good, you need about three on average, for ten people as well as for a thousand.' },
    { q: 'In how many ways does exactly one guest have their own?', a: 'Choose the lucky one, that is `n` ways, and let all others be wrong: `n` times the answer for `n - 1`. For four guests that is 4 · 2 = 8, one less than the 9 ways without any.' },
  ],
  related: ['all-arrangements-of-a-list', 'choose-k-of-n-with-a-remainder', 'row-of-the-number-triangle', 'numbers-divisible-by-one-of-a-list', 'share-things-among-people'],
}
