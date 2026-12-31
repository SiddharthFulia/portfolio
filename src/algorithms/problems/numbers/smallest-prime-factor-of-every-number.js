const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (list) => (list.length > 6 ? `${list.slice(0, 5).join(', ')} and ${list.length - 5} more` : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)

// The table in rows of ten: the numbers, and under each one the factor noted for it. For
// larger numbers than fit on a phone only those that are asked for are shown.
const DRAWN = 60
function table(sizes, note, tones = {}) {
  const top = Math.max(...sizes), all = top <= DRAWN ? range(1, top + 1) : [...new Set(sizes)].sort((a, b) => a - b)
  const place = new Map(all.map((x, i) => [x, [2 * Math.floor(i / 10) + 1, i % 10]])), rows = []
  for (let i = 0; i < all.length; i += 10) { const part = all.slice(i, i + 10); rows.push(part, part.map((x) => note[x] || '')) }
  const tone = { gone: all.map((x) => place.get(x)).map(([r, c]) => [r - 1, c]) }
  for (const [name, list] of Object.entries(tones)) tone[name] = list.filter((x) => place.has(x)).map((x) => place.get(x))
  return { rows, tone }
}

export default {
  rank: 155,
  title: 'Smallest prime factor of every number',
  known: ['linear sieve', 'sieve of Eratosthenes'],
  also: ['spf sieve', 'smallest divisor table', 'fast factorization with a table'],
  level: 'medium',
  tags: ['primes', 'maths'],
  topics: ['sieve'],
  about: 'Build a table with the smallest prime factor of each number, so that many questions need one look.',

  task: [
    'At a sports day every school class is to be split into teams of equal size, with nobody left over. A team needs at least two people. The list `sizes` says how many children each class has.',
    'Return a list that names for each class the smallest team size that works. This is the smallest number above 1 that divides the class, and it is always a prime. If the size of a class is prime, the only team is the whole class.',
  ],
  call: {
    name: 'smallestTeams',
    takes: { sizes: { type: 'int[]', label: 'Children in each class', min: 2, max: 1000000, least: 1, upTo: 50000, most: 6 } },
    gives: 'int[]',
  },
  examples: [
    { in: { sizes: [35, 25, 30, 23, 27] }, out: [5, 5, 2, 23, 3], why: '35 is 7 teams of 5, and 30 is 15 teams of 2. The class with 23 stays together, since 23 is prime.' },
    { in: { sizes: [49, 77, 91] }, out: [7, 7, 7], why: 'None of the three can be divided by 2, 3 or 5. Teams of 7 work for all of them.' },
    { in: { sizes: [2, 4] }, out: [2, 2], why: 'Two children are one team, four are two teams.' },
  ],
  limits: [
    { is: '1 to 50,000 classes', so: 'If every size is a large prime, trying divisors for each one takes 50 million steps. A table answers each question with one look.' },
    { is: 'Sizes from 2 to 1,000,000', so: 'A table for all numbers up to a million is easy to keep. Filling it takes about two million steps, or half of that with care.' },
  ],
  hints: [
    'How many divisors do you have to try for a single number, and which work is done again for the next one?',
    'A sieve crosses out the multiples of each prime. What else could it leave behind when it crosses out a number for the first time?',
    'The number 30 is hit by 2, by 3 and by 5. Is there a way to reach it only once, namely as 2 · 15?',
  ],
  asks: {
    views: { sizes: { type: 'row', label: 'children in each class' }, teams: { type: 'row', label: 'smallest team size' } },
    *steps({ sizes }) {
      const none = sizes.map(() => '')
      yield { say: 'Five classes, with 35, 25, 30, 23 and 27 children.', sizes: { cells: sizes }, teams: { cells: none } }
      yield { say: '35 children make 5 teams of 7. That comes out even, but smaller teams are possible.', sizes: { cells: sizes, tone: { now: [0] } }, teams: { cells: [7, '', '', '', ''], tone: { bad: [0] } } }
      yield { say: 'Teams of 5 work, and nothing smaller divides 35. So the answer for the first class is 5.', sizes: { cells: sizes, tone: { now: [0] } }, teams: { cells: [5, '', '', '', ''], tone: { good: [0] } } }
      yield { say: '23 is prime. No smaller team works, so the whole class is one team of 23.', sizes: { cells: sizes, tone: { now: [3] } }, teams: { cells: [5, '', '', 23, ''], tone: { good: [0, 3] } } }
      yield { say: 'The answer has one number for each class, in the same order.', sizes: { cells: sizes }, teams: { cells: [5, 5, 2, 23, 3], tone: { good: [0, 1, 2, 3, 4] } } }
    },
  },
  cases: [
    { name: 'The smallest class', in: { sizes: [2] } },
    { name: 'The same class again and again', in: { sizes: [15, 15, 15] } },
    { name: 'Squares of primes', in: { sizes: [4, 9, 25, 49, 121, 169] } },
    { name: 'Only primes', in: { sizes: [31, 3, 101, 59] } },
    { name: 'Several factors, the smallest counts', in: { sizes: [105, 1001, 2310, 385] } },
    { name: 'From large to small', in: { sizes: [60, 33, 13, 6] } },
    { name: 'The largest prime below a million', in: { sizes: [999983] } },
    { name: 'A large square and the largest size', in: { sizes: [994009, 1000000] } },
  ],
  large: [1000, 50000],
  random: (r, n) => ({ sizes: n ? r.ints(n, 2, 1000000) : r.ints(r.int(1, 6), 2, 60) }),
  worst: (n) => ({ sizes: Array.from({ length: n }, (_, i) => (i ? 999983 : 1000000)) }),

  approaches: [
    {
      id: 'each-class-for-itself',
      name: 'Try divisors for each class',
      time: 'O(n√V)', space: 'O(1)',
      cost: 'n is the number of classes and V the largest size. A prime near a million costs 1,000 divisions, and nothing is kept for the next class.',
      growth: false,
      idea: ['For each class try the team sizes 2, 3, 4 and so on. The first one that divides the class is the answer. If nothing up to the root fits, the size is a prime, and the class is its own team.'],
      right: 'The sizes are tried in rising order, so the first that fits is the smallest. If the smallest divisor were above the root, its partner would be below it and would be a smaller divisor. So after the root only the number itself is left.',
      use: 'For a few numbers, or when they are too large for a table.',
      views: { sizes: { type: 'row', label: 'children in each class' }, teams: { type: 'row', label: 'smallest team size' } },
      *steps({ sizes }) {
        const out = []
        const draw = (i, tone) => ({ sizes: { cells: sizes, tone: i < 0 ? {} : { now: [i] } }, teams: { cells: sizes.map((_, j) => out[j] ?? ''), tone } })
        for (const [i, x] of sizes.entries()) {
          let d = 2
          while (d * d <= x && x % d !== 0) d++
          const prime = d * d > x, tried = range(2, d)
          out.push(prime ? x : d)
          const no = tried.length ? `${some(tried)} ${tried.length > 1 ? 'do' : 'does'} not divide ${x}` : ''
          yield { at: prime ? 'prime' : 'found', say: prime ? `${no ? `${no}, and ` : ''}${d} · ${d} is past ${x}. So ${x} is prime and stays one team.` : `${no ? `${no}, but ${d} does` : `${x} is even`}. Teams of ${d}.`, vars: { x, d }, ...draw(i, { kept: range(0, i), good: [i] }) }
        }
        yield { at: 'end', say: 'All classes have their team size. Nothing learned from one class was of use for the next.', vars: {}, ...draw(-1, { good: range(0, out.length) }) }
        return out
      },
      code: {
        python: `
def smallest_teams(sizes):
    teams = []
    for x in sizes:
        d = 2
        while d * d <= x and x % d != 0:   #@ found prime
            d += 1
        if d * d <= x:
            teams.append(d)                #@ found
        else:
            teams.append(x)                #@ prime
    return teams                           #@ end
`,
        js: `
function smallestTeams(sizes) {
  const teams = [];
  for (const x of sizes) {
    let d = 2;
    while (d * d <= x && x % d !== 0) d++;   //@ found prime
    if (d * d <= x) teams.push(d);         //@ found
    else teams.push(x);                    //@ prime
  }
  return teams;                            //@ end
}
`,
        java: `
class Solution {
  static int[] smallestTeams(int[] sizes) {
    int[] teams = new int[sizes.length];
    for (int i = 0; i < sizes.length; i++) {
      int x = sizes[i], d = 2;
      while (d * d <= x && x % d != 0) d++;   //@ found prime
      if (d * d <= x) teams[i] = d;        //@ found
      else teams[i] = x;                   //@ prime
    }
    return teams;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> smallestTeams(const vector<int>& sizes) {
  vector<int> teams;
  for (int x : sizes) {
    int d = 2;
    while (d * d <= x && x % d != 0) d++;  //@ found prime
    if (d * d <= x) teams.push_back(d);    //@ found
    else teams.push_back(x);               //@ prime
  }
  return teams;                            //@ end
}
`,
      },
    },
    {
      id: 'note-the-first-prime',
      name: 'Let a sieve note the first prime that hits',
      time: 'O(V log log V + n)', space: 'O(V)',
      cost: 'V is the largest size. Up to a million the sieve writes or looks 2.1 million times, whatever the number of classes n is. Each class then takes one look.',
      growth: false,
      idea: [
        'Prepare the answers for all numbers up to the largest class at once. Walk through the primes in rising order, as in the sieve of Eratosthenes. But instead of only crossing out a multiple, write the prime next to it.',
        'If a number has a note already, leave it alone. A smaller prime was there before. In the end each class is looked up, and a number without a note is prime.',
      ],
      right: 'The primes come in rising order, and only the first one writes. So a note is always the smallest prime that divides the number. A number that is not prime has a prime factor p with p · p not above it, so it is hit by p at the latest and does get its note.',
      use: 'The usual choice when many numbers up to some millions are asked for. Short, and quick in every language.',
      views: { note: { type: 'grid', label: 'every number, and its note below' } },
      *steps({ sizes }) {
        const top = Math.max(...sizes), note = Array(top + 1).fill(0)
        yield { at: 'begin', say: `The largest class has ${top} children. So prepare a table for the numbers up to ${top}, still without notes.`, vars: { top }, note: table(sizes, note) }
        for (let p = 2; p * p <= top; p++) {
          if (note[p]) { if (top <= DRAWN) yield { at: 'walk', say: `${p} has the note ${note[p]}, so it is no prime. Its multiples are divisible by ${note[p]} too and have notes already.`, vars: { top, p }, note: table(sizes, note, { bad: [p] }) }; continue }
          const fresh = [], old = []
          for (let m = p * p; m <= top; m += p) if (note[m]) old.push(m); else { note[m] = p; fresh.push(m) }
          yield { at: 'write', say: `${p} has no note, so it is prime. From ${p} · ${p} on write ${p} next to ${some(fresh)}.${old.length ? ` ${old[0]} keeps its ${note[old[0]]}.` : ''}`, vars: { top, p }, note: table(sizes, note, { now: fresh, pair: old.slice(0, 1) }) }
        }
        const answer = sizes.map((x) => note[x] || x), done = note.map((v, x) => (sizes.includes(x) ? v || x : v))
        yield { at: 'end', say: `Now look up each class. ${sizes.some((x) => !note[x]) ? `${sizes.find((x) => !note[x])} has no note: it is prime and stays one team.` : 'All of them have a note.'}`, vars: { top }, note: table(sizes, done, { good: [...new Set(sizes)] }) }
        return answer
      },
      code: {
        python: `
def smallest_teams(sizes):
    top = max(sizes)
    note = [0] * (top + 1)                 #@ begin
    p = 2
    while p * p <= top:
        if note[p] == 0:                   #@ walk
            for m in range(p * p, top + 1, p):   #@ write
                if note[m] == 0:           #@ write
                    note[m] = p            #@ write
        p += 1
    return [note[x] or x for x in sizes]   #@ end
`,
        js: `
function smallestTeams(sizes) {
  let top = 0;
  for (const x of sizes) if (x > top) top = x;
  const note = new Int32Array(top + 1);    //@ begin
  for (let p = 2; p * p <= top; p++) {
    if (note[p] !== 0) continue;           //@ walk
    for (let m = p * p; m <= top; m += p) {   //@ write
      if (note[m] === 0) note[m] = p;      //@ write
    }
  }
  return sizes.map((x) => note[x] || x);   //@ end
}
`,
        java: `
class Solution {
  static int[] smallestTeams(int[] sizes) {
    int top = 0;
    for (int x : sizes) top = Math.max(top, x);
    int[] note = new int[top + 1];         //@ begin
    for (int p = 2; p * p <= top; p++) {
      if (note[p] != 0) continue;          //@ walk
      for (int m = p * p; m <= top; m += p) {   //@ write
        if (note[m] == 0) note[m] = p;     //@ write
      }
    }
    int[] teams = new int[sizes.length];
    for (int i = 0; i < sizes.length; i++) {
      teams[i] = note[sizes[i]] != 0 ? note[sizes[i]] : sizes[i];   //@ end
    }
    return teams;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> smallestTeams(const vector<int>& sizes) {
  int top = *max_element(sizes.begin(), sizes.end());
  vector<int> note(top + 1, 0);            //@ begin
  for (int p = 2; p * p <= top; p++) {
    if (note[p] != 0) continue;            //@ walk
    for (int m = p * p; m <= top; m += p) {   //@ write
      if (note[m] == 0) note[m] = p;       //@ write
    }
  }
  vector<int> teams;
  for (int x : sizes) teams.push_back(note[x] ? note[x] : x);   //@ end
  return teams;
}
`,
      },
    },
    {
      id: 'reach-each-number-once',
      name: 'Reach each number exactly once',
      time: 'O(V + n)', space: 'O(V)',
      cost: 'Up to a million there are 921,501 numbers that are not prime, and each of them is written once. No number is looked at in vain.',
      growth: false,
      idea: [
        'In the sieve 30 is hit by 2, by 3 and by 5, and only the first hit counts. It would be enough to reach it as 2 · 15: its smallest prime times what is left.',
        'So walk through all numbers x, not only the primes, and multiply each with the primes found so far. Stop after the prime that is noted for x itself. A larger prime p would give p · x, and that has a smaller factor than p, namely the one in x.',
      ],
      right: 'Take a number that is not prime, with the smallest prime factor p, and call the rest x. Then x has no factor below p, so the row of primes for x is not stopped before p, and p · x is reached. Any other way to reach it would use a larger prime, and the stop rules that out. So each number is written exactly once, with the right prime.',
      use: 'When the row of primes is needed as well, or when more is to be worked out along the way, such as the number of divisors. It gains little in speed over the plain sieve.',
      views: { note: { type: 'grid', label: 'every number, and its note below' }, primes: { type: 'set', label: 'primes found so far' } },
      *steps({ sizes }) {
        const top = Math.max(...sizes), note = Array(top + 1).fill(0), primes = []
        const show = (tones) => ({ note: table(sizes, note, tones), primes: { cells: primes.length > 17 ? primes.slice(0, 17) : primes } })
        for (let x = 2; x <= top; x++) {
          const fresh = !note[x]
          if (fresh) { note[x] = x; primes.push(x) }
          const hit = []
          for (const p of primes) { if (p > note[x] || p * x > top) break; note[p * x] = p; hit.push(p) }
          if (top > DRAWN || !hit.length) continue
          const next = primes.find((p) => p > note[x]), last = hit.at(-1)
          const why = last < note[x] || next === undefined ? '' : ` Stop there: ${next} · ${x} has the smaller factor ${note[x]}.`
          yield { at: fresh ? ['number', 'reach'] : 'reach', say: `${fresh ? `${x} has no note, so it is prime.` : `${x} has the note ${note[x]}.`} Write ${hit.map((p) => `${p} next to ${p * x}`).join(', ')}.${why}`, vars: { x, stop: note[x] }, ...show({ pair: [x], now: hit.map((p) => p * x) }) }
        }
        const from = Math.floor(top / 2) + 1, late = primes.filter((p) => p >= from)
        yield { at: 'number', say: top > DRAWN ? `All ${top - 1} numbers up to ${top} have been walked through. Of the table only the classes are shown.` : `From ${from} on every product is past ${top}. ${late.length ? `But those without a note are prime: ${some(late)}.` : 'All of these numbers have their note.'}`, vars: { top }, ...show(late.length ? { now: late } : {}) }
        yield { at: 'end', say: 'The table is full. Read the answer for each class from it.', vars: { top }, ...show({ good: [...new Set(sizes)] }) }
        return sizes.map((x) => note[x])
      },
      code: {
        python: `
def smallest_teams(sizes):
    top = max(sizes)
    note = [0] * (top + 1)
    primes = []
    for x in range(2, top + 1):
        if note[x] == 0:
            note[x] = x                    #@ number
            primes.append(x)               #@ number
        for p in primes:
            if p > note[x] or p * x > top:   #@ reach
                break
            note[p * x] = p                #@ reach
    return [note[x] for x in sizes]        #@ end
`,
        js: `
function smallestTeams(sizes) {
  let top = 0;
  for (const x of sizes) if (x > top) top = x;
  const note = new Int32Array(top + 1), primes = [];
  for (let x = 2; x <= top; x++) {
    if (note[x] === 0) {
      note[x] = x;                         //@ number
      primes.push(x);                      //@ number
    }
    for (const p of primes) {
      if (p > note[x] || p * x > top) break;   //@ reach
      note[p * x] = p;                     //@ reach
    }
  }
  return sizes.map((x) => note[x]);        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] smallestTeams(int[] sizes) {
    int top = 0;
    for (int x : sizes) top = Math.max(top, x);
    int[] note = new int[top + 1];
    List<Integer> primes = new ArrayList<>();
    for (int x = 2; x <= top; x++) {
      if (note[x] == 0) {
        note[x] = x;                       //@ number
        primes.add(x);                     //@ number
      }
      for (int p : primes) {
        if (p > note[x] || (long) p * x > top) break;   //@ reach
        note[p * x] = p;                   //@ reach
      }
    }
    int[] teams = new int[sizes.length];
    for (int i = 0; i < sizes.length; i++) teams[i] = note[sizes[i]];   //@ end
    return teams;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> smallestTeams(const vector<int>& sizes) {
  int top = *max_element(sizes.begin(), sizes.end());
  vector<int> note(top + 1, 0), primes;
  for (int x = 2; x <= top; x++) {
    if (note[x] == 0) {
      note[x] = x;                         //@ number
      primes.push_back(x);                 //@ number
    }
    for (int p : primes) {
      if (p > note[x] || (long long)p * x > top) break;   //@ reach
      note[p * x] = p;                     //@ reach
    }
  }
  vector<int> teams;
  for (int x : sizes) teams.push_back(note[x]);   //@ end
  return teams;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets every later prime write over the note',
      js: `
function smallestTeams(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b), 0), note = new Int32Array(top + 1);
  for (let p = 2; p * p <= top; p++) {
    if (note[p]) continue;
    for (let m = p * p; m <= top; m += p) note[m] = p;
  }
  return sizes.map((x) => note[x] || x);
}
`,
    },
    {
      name: 'Has no answer for primes',
      js: `
function smallestTeams(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b), 0), note = new Int32Array(top + 1);
  for (let p = 2; p * p <= top; p++) {
    if (note[p]) continue;
    for (let m = p * p; m <= top; m += p) if (!note[m]) note[m] = p;
  }
  return sizes.map((x) => note[x]);
}
`,
    },
    {
      name: 'Ends the walk before the root',
      js: `
function smallestTeams(sizes) {
  return sizes.map((x) => {
    for (let d = 2; d * d < x; d++) if (x % d === 0) return d;
    return x;
  });
}
`,
    },
    {
      name: 'Tries only teams of 2, 3 and 5',
      js: `
function smallestTeams(sizes) {
  return sizes.map((x) => [2, 3, 5].find((d) => x % d === 0) ?? x);
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing over an earlier note', text: '30 is first hit by 2, then by 3 and by 5. If each of them writes, 5 is left in the end, and that is not the smallest. Write only where nothing stands yet.', wrong: 'Lets every later prime write over the note', shows: { sizes: [30] } },
    { title: 'Forgetting the primes', text: 'No smaller prime divides 23, so nobody writes a note there. A place without a note means that the number is its own smallest factor.', wrong: 'Has no answer for primes', shows: { sizes: [23, 8] } },
    { title: 'Leaving out the square', text: 'For 25 the only divisor is 5, the root itself. If the walk ends at `p * p < top`, or the crossing begins behind `p * p`, then 25 passes for a prime.', wrong: 'Ends the walk before the root', shows: { sizes: [25] } },
    { title: 'Stopping one prime too late', text: 'In the last approach the prime noted for x is still allowed, any larger one is not. Without the stop 3 · 4 would write a 3 next to 12, over the right 2.' },
    { title: 'Products of int numbers', text: 'If the outer loop of the plain sieve runs up to `top` and not only to the root, `p * p` does not fit into 32 bits from p = 46,341 on. The check against `top` then sees a wrong, maybe negative number. Stop at the root.' },
  ],
  questions: [
    { q: 'How do I split a number into primes with this table?', a: 'Read its note, divide by it, and do the same with what is left. 30 has the note 2, 15 has the note 3, and 5 is its own. For numbers up to a million that ends after 19 steps at the latest.' },
    { q: 'Is the version that writes each number once really faster?', a: 'Hardly. It visits less than half as many multiples, but it jumps around in the table and needs the row of primes. In practice both take about the same time. What it adds is order: when a number is written, its largest divisor x is at hand.' },
    { q: 'Why is the smallest divisor above 1 always prime?', a: 'If it could be split, one of its parts would be a smaller divisor of the same number. So the smallest one cannot be split.' },
    { q: 'How much memory does the table take?', a: 'Four bytes per number, so 4 MB for a million. Since the note of a number that is not prime never exceeds its root, two bytes are enough up to four billion, if primes get a 0.' },
    { q: 'When is a table not worth it?', a: 'For a handful of numbers, or for very large ones. A table up to a trillion does not fit into memory, but trying divisors up to a million for one number is quick.' },
  ],
  related: ['split-a-number-into-primes', 'all-primes-up-to-n'],
}
