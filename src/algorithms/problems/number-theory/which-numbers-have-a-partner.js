const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : `${words[0]}`)
const rowsOfEuclid = (a, m) => { const rows = [[m, 0], [a, 1]]; while (rows.at(-1)[0]) { const [[x, s], [y, u]] = rows.slice(-2), q = Math.floor(x / y); rows.push([x - q * y, s - q * u]) } return rows }

// All members stand in a ring, and a thread joins two partners
const club = (m, partner, tone = {}) => ({
  nodes: range(1, m).map(String), tone,
  edges: range(1, m).filter((a) => partner[a] > a).map((a) => [a - 1, partner[a] - 1]),
  pos: range(0, m - 1).map((i) => [Math.sin((2 * Math.PI * i) / (m - 1)), -Math.cos((2 * Math.PI * i) / (m - 1))]),
})
const found = (m, partner) => ({ good: range(1, m).filter((a) => partner[a]).map((a) => a - 1), gone: range(1, m).filter((a) => partner[a] === 0).map((a) => a - 1) })

export default {
  rank: 26003,
  title: 'Which numbers have a partner',
  known: ['modular inverse', 'units modulo m'],
  also: ['all modular inverses', 'invertible numbers modulo m', 'table of inverses'],
  level: 'easy',
  parts: { 'number-theory': 'gcd-and-inverse' },
  tags: ['remainders', 'maths'],
  topics: [],
  about: 'In this club two numbers belong together if their product leaves 1. Some find a partner, some are their own, and some have none.',

  task: [
    'A club has `m - 1` members, with the numbers from 1 to `m - 1` on their shirts. Two of them are partners if the product of their numbers leaves 1 when it is divided by `m`. Nobody has more than one partner. It can happen that a member multiplied by itself leaves 1, and then it is its own partner.',
    'Return a list with the partner of every member, first the one of number 1, then the one of number 2, and so on. Write 0 for a member without a partner.',
  ],
  call: {
    name: 'partners',
    takes: { m: { type: 'int', label: 'Divide by m', min: 2, max: 2000, most: 13 } },
    gives: 'int[]',
  },
  examples: [
    { in: { m: 9 }, out: [1, 5, 0, 7, 2, 0, 4, 8], why: '2 · 5 is 10 and leaves 1, and so does 4 · 7 = 28. 1 and 8 are their own partners, as 8 · 8 is 64. The multiples of 3 only leave 0, 3 and 6.' },
    { in: { m: 11 }, out: [1, 6, 4, 3, 9, 2, 8, 7, 5, 10], why: '11 is a prime number, and everybody has a partner.' },
    { in: { m: 2 }, out: [1], why: 'The club has a single member, and 1 · 1 leaves 1.' },
  ],
  limits: [
    { is: 'm from 2 to 2,000', so: 'Trying all pairs takes four million products at most. That is allowed here.' },
  ],
  hints: [
    'Write down for one number what its products with 1, 2, 3 … leave. At which place is the 1? For which numbers does it never come?',
    'Once you know that 5 is the partner of 2, you know something about 5 as well.',
  ],
  asks: {
    views: { club: { type: 'graph', label: 'threads join two partners' } },
    *steps() {
      const m = 9, some = (...pairs) => Object.fromEntries(pairs.flatMap(([a, b]) => [[a, b], [b, a]]))
      yield { say: 'With m = 9 there are eight members. Who belongs to the 2?', vars: { m }, club: club(m, {}, { now: [1] }) }
      yield { say: '2 · 5 is 10. Divided by 9 that leaves 1, so they are partners.', club: club(m, some([2, 5]), { now: [1, 4] }) }
      yield { say: '8 · 8 is 64, and 7 · 9 is 63. That leaves 1 as well, so the 8 is its own partner.', club: club(m, some([2, 5], [8, 8]), { now: [7], kept: [1, 4] }) }
      yield { say: 'The 3 has none. Its products leave 3, 6 or 0, but never 1. Write 0.', club: club(m, some([2, 5], [8, 8]), { bad: [2], kept: [1, 4, 7] }) }
      yield { say: 'Two pairs, two who are their own partner, and two without one. Return it in the order of the members.', vars: { answer: '1, 5, 0, 7, 2, 0, 4, 8' }, club: club(m, some([1, 1], [2, 5], [4, 7], [8, 8]), { good: [0, 1, 3, 4, 6, 7], gone: [2, 5] }) }
    },
  },
  hidden: [
    { name: 'Two members', in: { m: 3 }, breaks: 'Looking for a partner only among the others. 2 · 2 is 4, so the 2 is its own partner.', catches: ['Nobody can be their own partner'] },
    { name: 'Nobody but themselves', in: { m: 24 }, breaks: 'Leaving out the number itself. Here all eight members with a partner are their own.', catches: ['Nobody can be their own partner'] },
    { name: 'A power of two', in: { m: 16 }, breaks: 'Using the rule for primes. By 16 only the odd numbers have a partner.', catches: ['Uses the rule for primes'] },
    { name: 'A product far beyond m', in: { m: 23 }, breaks: 'Looking only for products that are m + 1. The 9 needs 18, and 9 · 18 is 162.', catches: ['Expects a product of m + 1'] },
    { name: 'Two different primes', in: { m: 35 }, breaks: 'Giving partners to multiples of 5 or 7. What they leave is always a multiple of 5 or 7 too.', catches: ['Uses the rule for primes', 'Tells only the smaller one'] },
    { name: 'The largest prime', size: 1999, make: (r, n) => { let p = Math.max(3, n); while (!isPrime(p)) p--; return { m: p } }, breaks: 'Partners below 0, which a method with subtractions can return. All of them have to be from 1 to m - 1.', catches: ['Returns partners below 0', 'Tells only the smaller one'] },
    { name: 'The square of a prime', size: 1849, make: (r, n) => { let p = Math.max(2, Math.floor(Math.sqrt(n))); while (!isPrime(p)) p--; return { m: p * p } }, breaks: 'Taking a square of a prime for a prime. The multiples of 43 have no partner.', catches: ['Uses the rule for primes', 'Returns partners below 0'] },
    { name: 'Largest size', size: 2000, make: (r, n) => ({ m: n }), breaks: 'Three loops inside each other, or a search that is not ended when nothing is found.', catches: ['Returns partners below 0', 'Expects a product of m + 1'] },
    { name: 'By chance', size: 2000, make: 'random', breaks: 'Any rule that only holds for some m.', catches: ['Expects a product of m + 1'] },
  ],
  random: (r, size) => ({ m: size ? r.int(Math.max(2, Math.ceil(size / 2)), Math.max(2, size)) : r.int(2, 13) }),
  worst: (n) => ({ m: Math.max(2, n) }),

  approaches: [
    {
      id: 'try-the-others',
      name: 'Try one member after the other',
      time: 'O(m²)', space: 'O(m)',
      cost: 'At most two million products for m = 2,000. With a million members it would be far too many.',
      idea: [
        'Take a member without a partner and multiply its number by itself, by the next one, and so on, until a product leaves 1.',
        'Then two are served at once, because `a · x` and `x · a` are the same. So it is enough to begin at the number itself: smaller ones have already had their turn.',
      ],
      right: 'If `a` has a partner that is smaller, the pair was found when the smaller one was looked at, and `a` is skipped. Otherwise the partner is `a` itself or larger, and the loop meets it. There cannot be two: if `a · x` and `a · y` both leave 1, then `x · a · y` leaves `x` and also `y`, so they are equal.',
      use: 'For small m, and whenever the whole table is wanted anyway.',
      views: { club: { type: 'graph', label: 'threads join two partners' }, rests: { type: 'grid', label: 'what a · x leaves, for x = 1, 2, 3 …' } },
      *steps({ m }) {
        const partner = { }, cells = Array(m - 1).fill('')
        const known = (tone) => ({ kept: range(1, m).filter((a) => partner[a]).map((a) => a - 1), ...tone })
        const row = (tone = {}, list = cells) => ({ rows: [[...list]], top: range(1, m).map(String), tone: Object.fromEntries(Object.entries(tone).map(([k, places]) => [k, places.map((c) => [0, c])])) })
        yield { at: 'begin', say: `There ${m === 2 ? 'is 1 member' : `are ${m - 1} members`}, and nobody has a partner yet.`, vars: { m }, club: club(m, partner), rests: row() }
        for (let a = 1; a < m; a++) {
          if (partner[a]) continue
          cells.fill('')
          let x = a
          for (; x < m; x++) { cells[x - 1] = (a * x) % m; if (cells[x - 1] === 1) break }
          const hit = x < m
          if (hit) { partner[a] = x; partner[x] = a }
          yield { at: ['try', ...(hit ? ['pair'] : [])], say: hit ? `${a} · ${x} = ${a * x} leaves 1. ${a === x ? `So the ${a} is its own partner.` : `So ${a} and ${x} are partners, and the ${x} needs no search.`}` : `The ${a} tries all from ${a} on, and none leaves 1. It has no partner, so the 0 stays.`, vars: { a }, club: club(m, partner, known(hit ? { now: [a - 1, x - 1] } : { bad: [a - 1] })), rests: row(hit ? { now: [x - 1] } : { gone: range(a - 1, m - 1) }) }
          if (!hit) partner[a] = 0
        }
        const answer = range(1, m).map((a) => partner[a])
        yield { at: 'end', say: 'Everybody has been looked at. Return the partners in the order of the members.', vars: { m }, club: club(m, partner, found(m, partner)), rests: row({ good: answer.flatMap((p, i) => (p ? [i] : [])) }, answer) }
        return answer
      },
      code: {
        python: `
def partners(m):
    partner = [0] * m                        #@ begin
    for a in range(1, m):
        if partner[a] != 0:
            continue
        for x in range(a, m):
            if a * x % m == 1:               #@ try
                partner[a] = x               #@ pair
                partner[x] = a               #@ pair
                break
    return partner[1:]                       #@ end
`,
        js: `
function partners(m) {
  const partner = new Array(m).fill(0);      //@ begin
  for (let a = 1; a < m; a++) {
    if (partner[a] !== 0) continue;
    for (let x = a; x < m; x++) {
      if (a * x % m === 1) {                 //@ try
        partner[a] = x;                      //@ pair
        partner[x] = a;                      //@ pair
        break;
      }
    }
  }
  return partner.slice(1);                   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] partners(int m) {
    int[] partner = new int[m];              //@ begin
    for (int a = 1; a < m; a++) {
      if (partner[a] != 0) continue;
      for (int x = a; x < m; x++) {
        if (a * x % m == 1) {                //@ try
          partner[a] = x;                    //@ pair
          partner[x] = a;                    //@ pair
          break;
        }
      }
    }
    return Arrays.copyOfRange(partner, 1, m);   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> partners(int m) {
  vector<int> partner(m, 0);                 //@ begin
  for (int a = 1; a < m; a++) {
    if (partner[a] != 0) continue;
    for (int x = a; x < m; x++) {
      if (a * x % m == 1) {                  //@ try
        partner[a] = x;                      //@ pair
        partner[x] = a;                      //@ pair
        break;
      }
    }
  }
  return vector<int>(partner.begin() + 1, partner.end());   //@ end
}
`,
      },
    },
    {
      id: 'divide-with-rests',
      name: 'Divide with rests until 1 comes up',
      time: 'O(m log m)', space: 'O(1)',
      cost: 'For each member a few divisions, never more than about 16 for m = 2,000. The answer itself is not counted as memory.',
      idea: [
        'Write two rows: `m` is 0 times `a`, and `a` is 1 times `a`, always by `m`. Take the lower row from the upper one as often as it fits. That gives a new row with a smaller number, and it is a known multiple of `a` again.',
        'Go on with the last two rows until a 0 comes up. If the number before it is 1, the multiple beside it is the partner. If it is larger, there is none.',
      ],
      right: 'Every row says: this number is what so many times `a` leaves by `m`. Taking one row from another keeps that true. The numbers themselves are those of the method for the largest common divisor, so the last one before 0 is the largest number that divides both `a` and `m`. If that is more than 1, it divides everything `a · x` can leave, and 1 is never among it.',
      use: 'For large m, and when only the partner of one number is needed. Secret keys with hundreds of digits are made like this.',
      views: { club: { type: 'graph', label: 'threads join two partners' }, rows: { type: 'grid', label: 'a rest, and how many times a leaves it' } },
      *steps({ m }) {
        const partner = {}
        const table = (a, tone = {}) => { const rows = rowsOfEuclid(a, m); return { rows: rows.map((r) => r.map((x) => `${x}`.replace('-', '−'))), top: ['rest', 'times'], tone } }
        const two = Math.min(2, m - 1)
        yield { at: [], say: `An example, the ${two}. By ${m} the ${m} is 0 times ${two}, and ${two} is 1 times ${two}. Take the last row from the one before as often as it fits, and repeat.`, vars: { m }, club: club(m, partner, { now: [two - 1] }), rows: table(two) }
        for (let a = 1; a < m; a++) {
          const rows = rowsOfEuclid(a, m), [other, before] = rows.at(-2), last = rows.length - 2
          partner[a] = other === 1 ? ((before % m) + m) % m : 0
          const all = Object.fromEntries(range(1, a + 1).map((x) => [x, partner[x]]))
          const shownPairs = Object.fromEntries(range(1, a + 1).flatMap((x) => (partner[x] ? [[x, partner[x]], [partner[x], x]] : [[x, 0]])))
          yield { at: ['start', 'divide', 'next', 'result'], say: other === 1 ? `With ${a} we come down to 1, and that is ${`${before}`.replace('-', '−')} times ${a}. ${before < 0 ? `By ${m} the ${`${before}`.replace('-', '−')} is the same as ${partner[a]}, so the` : 'The'} partner is ${partner[a]}.` : `With ${a} we only come down to ${other}, which divides both ${a} and ${m}. So it has no partner.`, vars: { a, other, before }, club: club(m, shownPairs, { kept: Object.keys(all).filter((x) => all[x] && x < a).map((x) => x - 1), ...(partner[a] ? { now: [a - 1, partner[a] - 1] } : { bad: [a - 1] }) }), rows: table(a, other === 1 ? { good: [[last, 0], [last, 1]] } : { bad: [[last, 0]] }) }
        }
        const answer = range(1, m).map((a) => partner[a]), none = range(1, m).filter((a) => !partner[a])
        yield { at: 'end', say: none.length ? `${none.length < 8 ? list(none) : `${none.length} members`} ${none.length === 1 ? 'has' : 'have'} a common divisor with ${m} and ${none.length === 1 ? 'stays' : 'stay'} alone. Return the whole list.` : `Nobody has a common divisor with ${m}, so nobody stays alone. Return the whole list.`, vars: { m }, club: club(m, partner, found(m, partner)), rows: table(m - 1) }
        return answer
      },
      code: {
        python: `
def partner_of(a, m):
    other, rest, before, times = m, a, 0, 1  #@ start
    while rest != 0:
        q = other // rest                    #@ divide
        other, rest = rest, other - q * rest #@ next
        before, times = times, before - q * times   #@ next
    return before % m if other == 1 else 0   #@ result

def partners(m):
    return [partner_of(a, m) for a in range(1, m)]   #@ end
`,
        js: `
function partnerOf(a, m) {
  let other = m, rest = a, before = 0, times = 1;   //@ start
  while (rest !== 0) {
    const q = Math.floor(other / rest);      //@ divide
    [other, rest] = [rest, other - q * rest];   //@ next
    [before, times] = [times, before - q * times];   //@ next
  }
  return other === 1 ? (before % m + m) % m : 0;   //@ result
}

function partners(m) {
  const list = [];
  for (let a = 1; a < m; a++) list.push(partnerOf(a, m));
  return list;                               //@ end
}
`,
        java: `
class Solution {
  static int partnerOf(int a, int m) {
    int other = m, rest = a, before = 0, times = 1;   //@ start
    while (rest != 0) {
      int q = other / rest;                  //@ divide
      int nextRest = other - q * rest;       //@ next
      int nextTimes = before - q * times;    //@ next
      other = rest;                          //@ next
      rest = nextRest;                       //@ next
      before = times;                        //@ next
      times = nextTimes;                     //@ next
    }
    return other == 1 ? Math.floorMod(before, m) : 0;   //@ result
  }

  static int[] partners(int m) {
    int[] list = new int[m - 1];
    for (int a = 1; a < m; a++) list[a - 1] = partnerOf(a, m);
    return list;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int partnerOf(int a, int m) {
  int other = m, rest = a, before = 0, times = 1;   //@ start
  while (rest != 0) {
    int q = other / rest;                    //@ divide
    int nextRest = other - q * rest;         //@ next
    int nextTimes = before - q * times;      //@ next
    other = rest;                            //@ next
    rest = nextRest;                         //@ next
    before = times;                          //@ next
    times = nextTimes;                       //@ next
  }
  return other == 1 ? (before % m + m) % m : 0;   //@ result
}

vector<int> partners(int m) {
  vector<int> list;
  for (int a = 1; a < m; a++) list.push_back(partnerOf(a, m));
  return list;                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Nobody can be their own partner',
      js: `
function partners(m) {
  const partner = new Array(m).fill(0);
  for (let a = 1; a < m; a++) {
    for (let x = 1; x < m; x++) {
      if (x !== a && a * x % m === 1) partner[a] = x;
    }
  }
  if (m === 2) partner[1] = 1;
  return partner.slice(1);
}
`,
    },
    {
      name: 'Uses the rule for primes',
      js: `
function partners(m) {
  const list = [];
  for (let a = 1; a < m; a++) {
    let result = 1;
    for (let i = 0; i < m - 2; i++) result = result * a % m;
    list.push(result);
  }
  return list;
}
`,
    },
    {
      name: 'Expects a product of m + 1',
      js: `
function partners(m) {
  const list = [];
  for (let a = 1; a < m; a++) {
    if (a === 1) list.push(1);
    else list.push((m + 1) % a === 0 && (m + 1) / a < m ? (m + 1) / a : 0);
  }
  return list;
}
`,
    },
    {
      name: 'Tells only the smaller one',
      js: `
function partners(m) {
  const partner = new Array(m).fill(0);
  for (let a = 1; a < m; a++) {
    for (let x = a; x < m; x++) {
      if (a * x % m === 1) partner[a] = x;
    }
  }
  return partner.slice(1);
}
`,
    },
    {
      name: 'Returns partners below 0',
      js: `
function partners(m) {
  const list = [];
  for (let a = 1; a < m; a++) {
    let other = m, rest = a, before = 0, times = 1;
    while (rest !== 0) {
      const q = Math.floor(other / rest);
      [other, rest] = [rest, other - q * rest];
      [before, times] = [times, before - q * times];
    }
    list.push(other === 1 ? before % m : 0);
  }
  return list;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the number itself', text: 'The last member is always its own partner, because `m - 1` times `m - 1` leaves 1. Who compares only different numbers returns 0 for it.', wrong: 'Nobody can be their own partner', shows: { m: 5 } },
    { title: 'The rule for primes', text: 'The power with `m - 2` gives the partner if `m` is a prime. For other `m` it returns some number, without a warning.', wrong: 'Uses the rule for primes', shows: { m: 8 } },
    { title: 'Giving up after m + 1', text: 'A product that leaves 1 can be `m + 1`, but also `2m + 1`, `3m + 1` and so on. For 7 and 9 it is 28.', wrong: 'Expects a product of m + 1', shows: { m: 7 } },
    { title: 'Writing down one side', text: 'If the search starts at the number itself, the larger partner never finds the smaller one. Write the pair down for both.', wrong: 'Tells only the smaller one', shows: { m: 10 } },
    { title: 'Negative partners', text: 'The quick way takes rows from each other, so the multiple can be below 0. -4 and 5 are the same by 9, but only 5 is a member. Add `m` once.', wrong: 'Returns partners below 0', shows: { m: 12 } },
  ],
  questions: [
    { q: 'How many members have a partner?', a: 'As many as there are numbers below m without a common divisor with m. For a prime that is everybody, and for 2,000 it is 800 of 1,999.' },
    { q: 'What is a partner good for?', a: 'It is how one divides by remainders. With m = 9, for example, the partner of 2 is 5, so instead of dividing by 2 one multiplies by 5. That way long calculations can stay small, even if they contain a division.' },
    { q: 'How many can be their own partner?', a: 'For a prime above 2 only the first and the last one. For other m there can be more: by 24 all eight members that have a partner are their own.' },
  ],
  related: ['inverse-for-dividing-with-remainders', 'count-numbers-without-common-factor', 'common-divisor-as-a-sum'],
}
