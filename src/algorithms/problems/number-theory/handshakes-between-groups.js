const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const hands = (n) => `${n} ${n === 1 ? 'handshake' : 'handshakes'}`
const MOST = 100000000
// Another way to the number, for the largest tests: all pairs of singers without those inside a choir
const allWithoutInside = ({ choirs }) => { const pairs = (n) => (BigInt(n) * BigInt(n - 1)) / 2n; return Number(choirs.reduce((left, c) => left - pairs(c), pairs(sum(choirs)))) }

export default {
  rank: 26005,
  title: 'Handshakes between groups',
  also: ['pairs from different groups', 'sum of products of all pairs', 'edges of a complete multipartite graph', 'count pairs not in the same team'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'number-theory': 'combinatorics' },
  tags: ['counting', 'maths', 'combinations'],
  topics: [],
  about: 'Choirs meet at a festival, and every singer shakes hands with all singers of the other choirs. How many handshakes is that?',

  task: [
    'Several choirs meet at a festival, and `choirs[i]` is the number of singers in choir `i`. Every singer shakes hands once with each singer of the **other** choirs. Singers of the same choir know each other already and do not shake hands.',
    'Return how many handshakes there are. When two people shake hands, that is one handshake and not two.',
  ],
  call: {
    name: 'handshakes',
    takes: { choirs: { type: 'int[]', label: 'Singers in each choir', min: 1, max: MOST, least: 1, upTo: 200000, most: 6 } },
    gives: 'long',
    valid: ({ choirs }) => (sum(choirs) > MOST ? 'There may be at most 100,000,000 singers in all.' : undefined),
  },
  examples: [
    { in: { choirs: [3, 2, 4] }, out: 26, why: 'The first two choirs shake hands 3 · 2 = 6 times. Each of the 4 singers in the last choir greets the 5 others, which is 20 more.' },
    { in: { choirs: [5, 1] }, out: 5, why: 'The single singer greets the five of the other choir.' },
    { in: { choirs: [1, 1, 1, 1] }, out: 6, why: 'Four soloists, and every two of them shake hands.' },
    { in: { choirs: [7] }, out: 0, why: 'There is no other choir, so nobody shakes hands.' },
  ],
  limits: [
    { is: '1 to 200,000 choirs', so: 'Taking every two choirs would be 20 billion pairs.' },
    { is: 'At least 1 singer in each, and at most 100,000,000 in all', so: 'The number of handshakes stays below 5,000,000,000,000,000. That is exact in JavaScript, and in Java and C++ it needs 64 bits.', met: ({ choirs }) => sum(choirs) === MOST },
  ],
  hints: [
    'How many handshakes are there between a choir of 3 and a choir of 4? And with a third choir?',
    'Let the choirs come in one after the other, and everybody who comes in greets all who are there already. What is the only thing you have to know about those?',
  ],
  asks: {
    views: { pairs: { type: 'grid', look: 'map', label: 'choirs A, B and C, each box is a pair' } },
    *steps() {
      const names = [...'AAABBCCCC'], of = (f) => range(0, 9).flatMap((r) => range(0, 9).flatMap((c) => (c > r && f(names[r], names[c]) ? [[r, c]] : [])))
      const draw = (say, tone, vars = {}) => ({ say, vars, pairs: { rows: range(0, 9).map((r) => range(0, 9).map((c) => (c > r ? (names[r] === names[c] ? '' : '1') : ''))), top: names, left: names, tone: { gone: range(0, 9).flatMap((r) => range(0, r + 1).map((c) => [r, c])), ...tone } } })
      yield draw('Three choirs with 3, 2 and 4 singers. Each box above the diagonal stands for two people.', {})
      yield draw('A and B: each of the 3 greets each of the 2. That makes 6 handshakes.', { now: of((x, y) => x === 'A' && y === 'B') }, { count: 6 })
      yield draw('The 4 of C greet all 5 from A and B, so 20 more.', { good: of((x, y) => x === 'A' && y === 'B'), now: of((x, y) => x !== 'C' && y === 'C') }, { count: 26 })
      yield draw('Nobody greets in the same choir. Below the diagonal the same pairs would stand a second time. Return 26.', { good: of((x, y) => x !== y), bad: of((x, y) => x === y) }, { count: 26 })
    },
  },
  hidden: [
    { name: 'Only one choir', in: { choirs: [100000000] }, breaks: 'Counting pairs inside a choir. They all know each other, however many they are.', catches: ['Lets everybody greet everybody'] },
    { name: 'Five soloists', in: { choirs: [1, 1, 1, 1, 1] }, breaks: 'Counting each handshake for both people. Five people make 10 pairs, not 20.', catches: ['Counts both hands'] },
    { name: 'Three of the same size', in: { choirs: [4, 4, 4] }, breaks: 'Taking choirs of the same size for the same choir, or leaving out the first with the last.', catches: ['Only greets the next choir'] },
    { name: 'Four different choirs', in: { choirs: [2, 9, 3, 5] }, breaks: 'Greeting only the choir that stands next in the list.', catches: ['Only greets the next choir', 'Counts choirs instead of singers'] },
    { name: 'Two large choirs', in: { choirs: [60000, 50000] }, breaks: 'A product in 32 bits. 3 billion does not fit, though both numbers are small.', catches: ['Multiplies in 32 bits'] },
    { name: 'One soloist and all the others', in: { choirs: [99999999, 1] }, breaks: 'Working out all pairs of singers in 32 bits, or going from singer to singer.', catches: ['Lets everybody greet everybody'] },
    { name: 'Half against half', in: { choirs: [50000000, 50000000] }, breaks: 'Numbers that are too small for 2,500 trillion handshakes.', catches: ['Multiplies in 32 bits', 'Counts both hands'] },
    { name: 'A thousand choirs', size: 1000, make: 'random', breaks: 'Anything that is right only for a few choirs.', catches: ['Only greets the next choir', 'Counts choirs instead of singers'] },
    { name: 'Largest size, 500 in each choir', size: 200000, make: (r, n) => ({ choirs: Array(n).fill(500) }), want: allWithoutInside, breaks: 'Taking every two choirs. There are 20 billion pairs of them.', catches: ['every-two-choirs', 'Multiplies in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', want: allWithoutInside, breaks: 'Taking every two choirs, whatever their sizes are.', catches: ['every-two-choirs'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ choirs: Array.from({ length: n }, () => r.int(1, n > 6 ? 500 : 12)) }),
  worst: (n) => ({ choirs: Array(n).fill(500) }),

  approaches: [
    {
      id: 'every-two-choirs',
      name: 'Take every two choirs',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Ten choirs make 45 pairs, and a thousand make half a million. With 200,000 choirs there are 20 billion.',
      idea: [
        'Between a choir with a singers and one with b singers there are `a · b` handshakes: each of the a greets each of the b.',
        'Add that up for every two choirs. The second one always stands further right in the list, so no two choirs are taken twice.',
      ],
      right: 'Each handshake is between two choirs, and these two are taken exactly once. Inside a choir nothing is counted, because a choir is never taken with itself.',
      use: 'For a few thousand choirs it is quick enough, and it does just what the question says.',
      views: { table: { type: 'grid', label: 'handshakes between every two choirs' } },
      *steps({ choirs }) {
        const n = choirs.length, done = (i) => range(0, n).map((r) => range(0, n).map((c) => (c > r && r <= i ? choirs[r] * choirs[c] : '')))
        const table = (i, tone = {}) => ({ rows: done(i), top: choirs, left: choirs, tone: { gone: range(0, n).flatMap((r) => range(0, r + 1).map((c) => [r, c])), ...tone } })
        let count = 0
        yield { at: 'start', say: n === 1 ? 'There is one choir only, so there are no two to take.' : 'One row and one column for each choir. Only the boxes above the diagonal are needed.', vars: { count }, table: table(-1) }
        for (let i = 0; i < n - 1; i++) {
          const others = choirs.slice(i + 1), more = choirs[i] * sum(others)
          count += more
          yield { at: 'pair', say: `Choir ${i + 1} has ${choirs[i]}. With the choirs after it that is ${others.map((b) => `${choirs[i]} · ${b}`).join(' + ')} = ${more}.`, vars: { i, count }, table: table(i, { now: range(i + 1, n).map((c) => [i, c]) }) }
        }
        yield { at: 'end', say: `All pairs of choirs are added up. Return ${count}.`, vars: { count }, table: table(n, { good: range(0, n).flatMap((r) => range(r + 1, n).map((c) => [r, c])) }) }
        return count
      },
      code: {
        python: `
def handshakes(choirs):
    count = 0                                    #@ start
    for i in range(len(choirs)):
        for j in range(i + 1, len(choirs)):
            count += choirs[i] * choirs[j]       #@ pair
    return count                                 #@ end
`,
        js: `
function handshakes(choirs) {
  let count = 0;                                 //@ start
  for (let i = 0; i < choirs.length; i++) {
    for (let j = i + 1; j < choirs.length; j++) {
      count += choirs[i] * choirs[j];            //@ pair
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long handshakes(int[] choirs) {
    long count = 0;                              //@ start
    for (int i = 0; i < choirs.length; i++) {
      for (int j = i + 1; j < choirs.length; j++) {
        count += (long) choirs[i] * choirs[j];   //@ pair
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long handshakes(const vector<int>& choirs) {
  long long count = 0;                           //@ start
  for (size_t i = 0; i < choirs.size(); i++) {
    for (size_t j = i + 1; j < choirs.size(); j++) {
      count += (long long)choirs[i] * choirs[j];   //@ pair
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'greet-who-is-there',
      name: 'Let the choirs come in one by one',
      time: 'O(n)', space: 'O(1)',
      cost: 'One multiplication and two additions for each choir, so 600,000 small steps for 200,000 choirs.',
      idea: [
        'The choirs come into the hall one after the other. Whoever comes in greets everybody who is there already, and they are all from other choirs.',
        'For that it does not matter how those inside belong together. Their **number** is enough. So keep one running number, multiply it by the size of the new choir, and then add the new choir to it.',
      ],
      right: 'Take any two singers from different choirs. One of the two choirs comes in later, and at this moment the two shake hands, once and never again. Singers of the same choir come in together and are never counted.',
      use: 'Whenever each new thing has to be combined with all the earlier ones, and only their sum counts.',
      views: { hall: { type: 'grid', label: 'one column for each choir' } },
      *steps({ choirs }) {
        const n = choirs.length, before = range(0, n).map((i) => sum(choirs.slice(0, i)))
        const hall = (upTo, tone = {}) => ({ rows: [range(0, n).map((i) => (i <= upTo ? before[i] : '')), choirs, range(0, n).map((i) => (i <= upTo ? before[i] * choirs[i] : ''))], left: ['inside', 'come in', 'greet'], tone })
        let inside = 0, count = 0
        yield { at: 'start', say: 'The hall is empty. Nobody has shaken hands yet.', vars: { inside, count }, hall: hall(-1) }
        for (let i = 0; i < n; i++) {
          const choir = choirs[i], more = inside * choir, was = inside
          count += more
          inside += choir
          yield { at: ['greet', 'join'], say: was ? `${choir} come in and ${choir === 1 ? 'greets' : 'greet'} the ${was} who ${was === 1 ? 'is' : 'are'} inside: ${hands(more)}. Now ${inside} are inside.`.replace(/^1 come in/, '1 comes in') : `The first choir comes in, ${choir} ${choir === 1 ? 'singer' : 'singers'}. Nobody is there to be greeted.`, vars: { choir, inside, count }, hall: hall(i, { now: [[1, i], [2, i]], pair: [[0, i]], good: range(0, i).map((c) => [2, c]) }) }
        }
        yield { at: 'end', say: `All choirs are in. Return ${count}.`, vars: { inside, count }, hall: hall(n, { good: range(0, n).map((c) => [2, c]) }) }
        return count
      },
      code: {
        python: `
def handshakes(choirs):
    inside = 0                                   #@ start
    count = 0                                    #@ start
    for choir in choirs:
        count += inside * choir                  #@ greet
        inside += choir                          #@ join
    return count                                 #@ end
`,
        js: `
function handshakes(choirs) {
  let inside = 0, count = 0;                     //@ start
  for (const choir of choirs) {
    count += inside * choir;                     //@ greet
    inside += choir;                             //@ join
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long handshakes(int[] choirs) {
    long inside = 0, count = 0;                  //@ start
    for (int choir : choirs) {
      count += inside * choir;                   //@ greet
      inside += choir;                           //@ join
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long handshakes(const vector<int>& choirs) {
  long long inside = 0, count = 0;               //@ start
  for (int choir : choirs) {
    count += inside * choir;                     //@ greet
    inside += choir;                             //@ join
  }
  return count;                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lets everybody greet everybody',
      js: `
function handshakes(choirs) {
  const all = choirs.reduce((a, b) => a + b, 0);
  return all * (all - 1) / 2;
}
`,
    },
    {
      name: 'Counts both hands',
      js: `
function handshakes(choirs) {
  const all = choirs.reduce((a, b) => a + b, 0);
  let count = 0;
  for (const choir of choirs) count += choir * (all - choir);
  return count;
}
`,
    },
    {
      name: 'Only greets the next choir',
      js: `
function handshakes(choirs) {
  let count = 0;
  for (let i = 1; i < choirs.length; i++) count += choirs[i - 1] * choirs[i];
  return count;
}
`,
    },
    {
      name: 'Counts choirs instead of singers',
      js: `
function handshakes(choirs) {
  return choirs.length * (choirs.length - 1) / 2;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function handshakes(choirs) {
  let inside = 0, count = 0;
  for (const choir of choirs) {
    count += Math.imul(inside, choir);
    inside += choir;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Each handshake counted twice', text: 'If you ask every singer how many hands he or she shook and add that up, both people name the same handshake. Divide by 2, or count only at the one who comes later.', wrong: 'Counts both hands', shows: { choirs: [2, 3] } },
    { title: 'Pairs inside a choir', text: 'The well-known n · (n - 1) / 2 counts all pairs of people. It is right only if every choir is a single singer. Otherwise the pairs inside the choirs have to go.', wrong: 'Lets everybody greet everybody', shows: { choirs: [2, 2] } },
    { title: 'Only the neighbour in the list', text: 'The first choir also greets the third one, and all others after it. With two choirs nobody notices the mistake.', wrong: 'Only greets the next choir', shows: { choirs: [1, 2, 6] } },
    { title: 'A product that is too long', text: 'Two choirs of 50,000 already shake hands 2.5 billion times. In Java and C++ one of the two factors has to be a 64-bit number before they are multiplied. Making the result long afterwards is too late.' },
  ],
  questions: [
    { q: 'Is there also a formula?', a: 'Yes. Take all pairs of singers, n · (n - 1) / 2, and subtract c · (c - 1) / 2 for each choir with c singers. Or take the square of the sum, subtract the squares of all choirs, and halve the rest. Both need one walk through the list as well.' },
    { q: 'Does the order of the choirs matter?', a: 'Not for the answer. The steps on the way are different, but in the end every two choirs have met once.' },
    { q: 'What if three people from three different choirs sing together?', a: 'Then keep a second running number: the handshakes so far. Each new singer makes a group of three with every pair that is there already. So first add the pairs so far times the new choir, then bring the pairs up to date.' },
  ],
  related: ['pairs-without-a-common-factor', 'count-equal-pairs', 'share-things-among-people', 'bit-differences-over-all-pairs'],
}
