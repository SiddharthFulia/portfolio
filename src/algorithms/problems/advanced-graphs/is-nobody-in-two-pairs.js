const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const name = ([a, b]) => `${a}–${b}`
const same = ([a, b], [x, y]) => (a === x && b === y) || (a === y && b === x)
// Sample 1: who gets along with whom
const SPOTS = { '3,0;1,4;5,2;2,0;4,6;1,5': [[0, 0], [1.4, 1.3], [1.4, 0], [0, 1.3], [2.8, 1.3], [2.8, 0], [4.2, 1.3]] }
const pictureOf = (riders, fits) => {
  const pos = SPOTS[fits.join(';')], drawn = (pairs) => pairs.filter((p) => fits.some((q) => same(p, q)))
  return (tone = {}, paths = {}) => ({ nodes: upTo(riders), edges: fits, ...(pos?.length === riders ? { pos } : {}), tone, paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, drawn(v)])) })
}
const CLUB = { type: 'graph', label: 'a line: they fit, green: on a tandem' }

export default {
  rank: 17003,
  title: 'Everybody on one tandem only',
  known: ['checking a matching'],
  also: ['is this a valid matching', 'verify a matching', 'nobody in two pairs'],
  level: 'easy',
  sections: ['hashing'],
  parts: { 'advanced-graphs': 'matching', hashing: 'duplicates-and-sets' },
  tags: ['matching', 'hash set', 'graph'],
  topics: ['hash-tables', 'graphs'],
  about: 'The tandems for a tour have been given out. Find the first one whose riders do not fit, or who sit on another one already.',

  task: [
    'A club plans a tour on tandems, with two riders on each. The riders are numbered from 0 to `riders - 1`. Not every two of them fit together: an entry `[a, b]` of `fits` says that `a` and `b` do, and it does not matter who sits in front.',
    'In `tandems` the places have been given out: tandem `i` is for the two riders `tandems[i]`. A plan is right if the two on each tandem fit together and nobody is named twice. Some riders may stay at home.',
    'Read the plan from the beginning and return the number of the first tandem that breaks a rule. Tandems are counted from 0. If the whole plan is right, return `-1`.',
  ],
  call: {
    name: 'firstWrongTandem',
    takes: {
      riders: { type: 'int', label: 'Riders', min: 1, max: 100000, most: 8 },
      fits: { type: 'int[][]', label: 'Pairs that fit', min: 0, max: 99999, least: 0, upTo: 200000, most: 10 },
      tandems: { type: 'int[][]', label: 'The plan', min: 0, max: 99999, least: 0, upTo: 50001, most: 5 },
    },
    gives: 'int',
    valid({ riders, fits, tandems }) {
      for (const [what, pairs] of [['Pairs that fit', fits], ['The plan', tandems]]) {
        if (pairs.some((p) => p.length !== 2)) return `${what}: each entry needs two riders, such as [0, 3].`
        const far = pairs.flat().find((x) => x >= riders)
        if (far !== undefined) return `${what}: there is no rider ${far}. The last one is ${riders - 1}.`
      }
      if (fits.some(([a, b]) => a === b)) return 'Pairs that fit: each pair needs two different riders.'
    },
  },
  examples: [
    { in: { riders: 7, fits: [[3, 0], [1, 4], [5, 2], [2, 0], [4, 6], [1, 5]], tandems: [[0, 3], [4, 1], [2, 5], [6, 4]] }, out: 3, why: 'The first three are right. 6 and 4 fit together as well, but 4 sits on tandem 1 already.' },
    { in: { riders: 6, fits: [[2, 5], [0, 1], [3, 1], [4, 0]], tandems: [[5, 2], [1, 3]] }, out: -1, why: 'Both pairs are in the list, and nobody is named twice. That 0 and 4 stay at home is allowed.' },
    { in: { riders: 5, fits: [[0, 4], [2, 3], [1, 4]], tandems: [[4, 0], [1, 1], [0, 3]] }, out: 1, why: 'Rider 1 cannot have both seats, and there is no such pair in the list. Tandem 2 is wrong too, but the first one is asked for.' },
  ],
  limits: [
    { is: '1 to 100,000 riders', so: 'A pair can become one number, `a * riders + b`. This number goes up to almost 10 billion, which is too much for 32 bits.' },
    { is: 'up to 200,000 pairs that fit', so: 'Searching the whole list for every tandem takes up to 10 billion looks.' },
    { is: 'up to 50,001 tandems', so: 'With 100,000 riders a right plan has 50,000 at most. One more, and somebody has to be named twice.' },
  ],
  hints: [
    'Two different things can be wrong with a tandem. Write them down as two questions, each with a yes or no.',
    'Is this pair in the list? To answer it at once, put the list into something you can ask. How do you make `[3, 0]` and `[0, 3]` the same there?',
    'For the second question it is enough to remember who has a seat already. You do not need to know on which tandem.',
  ],
  asks: {
    views: { club: CLUB },
    *steps({ riders, fits, tandems }) {
      const draw = pictureOf(riders, fits)
      yield { say: 'Seven riders. A line joins two who fit together on a tandem.', club: draw() }
      yield { say: 'Tandem 0 is for 0 and 3. There is a line between them, and both had no seat yet.', club: draw({ now: [0, 3] }, { now: [[0, 3]] }) }
      yield { say: 'The tandems 1 and 2 are right as well.', club: draw({ good: [0, 3, 4, 1, 2, 5] }, { good: tandems.slice(0, 3) }) }
      yield { say: 'Tandem 3 is for 6 and 4. They fit together, but 4 already rides with 1. The answer is 3.', club: draw({ good: [0, 3, 1, 2, 5], bad: [4], now: [6] }, { good: tandems.slice(0, 3), bad: [[6, 4]] }) }
    },
  },
  hidden: [
    { name: 'No tandem at all', in: { riders: 1, fits: [], tandems: [] }, breaks: 'Code that takes a first tandem for granted. An empty plan breaks no rule.' },
    { name: 'The same two twice', in: { riders: 4, fits: [[1, 2], [3, 0]], tandems: [[1, 2], [2, 1]] }, breaks: 'Treating the turned pair as a new one. Both of them have a seat already.', catches: ['Looks only whether the pair is in the list', 'Compares only riders on the same seat'] },
    { name: 'Everybody the other way round', in: { riders: 6, fits: [[0, 5], [1, 4], [2, 3]], tandems: [[4, 1], [3, 2], [5, 0]] }, breaks: 'Looking for the pair only as it is written. It does not matter who sits in front.', catches: ['Finds a pair only as it is written'] },
    { name: 'In front and then behind', in: { riders: 7, fits: [[2, 0], [3, 2], [4, 1]], tandems: [[2, 0], [4, 1], [3, 2], [6, 5]] }, breaks: 'Comparing front with front and back with back. Rider 2 is in front first and at the back later.', catches: ['Compares only riders on the same seat', 'Looks only whether the pair is in the list'] },
    { name: 'Twice in front', in: { riders: 6, fits: [[1, 3], [1, 0], [2, 4]], tandems: [[1, 3], [4, 2], [1, 0], [5, 0]] }, breaks: 'Forgetting who has a seat already. Rider 1 fits with 3 and with 0, but he can ride with one of them only.', catches: ['Looks only whether the pair is in the list', 'Checks one rule after the other'] },
    { name: 'Free, but not a pair', in: { riders: 6, fits: [[0, 1], [2, 3], [4, 5]], tandems: [[2, 3], [5, 1]] }, breaks: 'Looking only for riders who are named twice. 5 and 1 are free, but they do not fit together.', catches: ['Looks only for riders named twice', 'Counts the tandems from 1'] },
    { name: 'Twice first, then a stranger', in: { riders: 7, fits: [[0, 1], [1, 2], [3, 4]], tandems: [[0, 1], [2, 1], [5, 6]] }, breaks: 'Checking one rule for the whole plan and then the other one. Tandem 1 comes before tandem 2.', catches: ['Checks one rule after the other'] },
    { name: 'Almost the same number', in: { riders: 100000, fits: [[5, 30000], [8362, 11397], [7, 8]], tandems: [[8, 7], [42954, 97296]] }, breaks: 'Keeping `a * riders + b` in 32 bits. 530,000 and 4,295,497,296 look the same there.', catches: ['Squeezes the pair into 32 bits'] },
    { name: 'The same digits', in: { riders: 225, fits: [[12, 24], [0, 3]], tandems: [[3, 0], [1, 224]] }, breaks: 'Gluing the two numbers together as a text without a sign between them. 12 and 24 become 1224, and so do 1 and 224.', catches: ['Looks only for riders named twice'] },
    { name: 'Largest size, the plan is right', size: 100000, make: (r, n) => club(r, n, 'right'), want: () => -1, breaks: 'Searching the whole list for each of the 50,000 tandems. Their pairs stand at the end of it.', catches: ['search-the-list'] },
    { name: 'Largest size, the last one is wrong', size: 100000, make: (r, n) => club(r, n, 'twice'), want: ({ tandems }) => tandems.length - 1, breaks: 'Searching the list for each tandem. Only the last of 50,001 names two riders for the second time.', catches: ['search-the-list', 'Looks only whether the pair is in the list'] },
    { name: 'Largest size, a stranger at the end', size: 100000, make: (r, n) => club(r, n, 'stranger'), want: ({ tandems }) => tandems.length - 1, breaks: 'Keeping the pair in 32 bits. The last two do not fit together, but a pair in the list looks the same there.', catches: ['search-the-list', 'Squeezes the pair into 32 bits', 'Looks only for riders named twice'] },
    { name: 'The stranger with many pairs around', size: 99000, make: (r, n) => club(r, n, 'stranger'), want: ({ tandems }) => tandems.length - 1, breaks: 'Keeping the pair in 32 bits, now with another number of riders.', catches: ['search-the-list', 'Squeezes the pair into 32 bits'] },
  ],
  random(r, n) {
    if (n) return club(r, n, 'right')
    const riders = r.int(2, 8), two = () => { const a = r.int(0, riders - 1); return [a, (a + r.int(1, riders - 1)) % riders] }
    const fits = r.list(r.int(1, 10), two), plan = [], taken = new Set()
    for (const [a, b] of r.shuffle(fits)) if (!taken.has(a) && !taken.has(b)) { taken.add(a).add(b); plan.push(r.chance(0.5) ? [a, b] : [b, a]) }
    if (r.chance(0.7)) plan.splice(r.int(0, plan.length), 0, r.chance(0.5) ? r.pick(fits) : two())
    return { riders, fits, tandems: plan }
  },
  worst: (n) => ({ riders: n, fits: [...upTo(n - 2).map((i) => [i, i + 2]), ...upTo(n >> 1).map((i) => [2 * i, 2 * i + 1])], tandems: upTo(n >> 1).map((i) => [2 * i, 2 * i + 1]) }),

  approaches: [
    {
      id: 'search-the-list',
      name: 'Search the whole list for each tandem',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'For each of up to n/2 tandems you read up to m pairs, and all tandems before it. With 50,000 tandems and 200,000 pairs that is about 10 billion looks.',
      idea: [
        'Check tandem after tandem as you would with a pencil. First look at all tandems before this one: does one of the two sit there already?',
        'Then go through the list of pairs until you find these two, in one order or in the other. If they are not in it, this tandem is the answer.',
      ],
      right: 'Exactly the two rules of the task are checked, for one tandem after the other. So the first one that breaks a rule is also the first one that is found.',
      use: 'For a handful of tandems, when you do not want to store anything.',
      views: { club: CLUB, before: { type: 'set', label: 'tandems before this one' } },
      *steps({ riders, fits, tandems }) {
        const draw = pictureOf(riders, fits)
        for (const [i, [a, b]] of tandems.entries()) {
          const before = tandems.slice(0, i), clash = before.find((t) => t.includes(a) || t.includes(b)), at = fits.findIndex((q) => same([a, b], q))
          const cells = { cells: before.map(name), tone: clash ? { bad: [name(clash)] } : {} }
          if (clash) {
            const who = [a, b].filter((x) => clash.includes(x))
            yield { at: ['plan', 'twice'], say: `Tandem ${i} is for ${a} and ${b}. But ${list(who)} ${who.length > 1 ? 'sit' : 'sits'} on tandem ${before.indexOf(clash)} already. Return ${i}.`, vars: { i, a, b }, club: draw({ now: [a, b].filter((x) => !who.includes(x)), bad: who }, { good: before, bad: [[a, b]] }), before: cells }
            return i
          }
          if (at < 0) {
            yield { at: ['plan', 'stranger'], say: `Tandem ${i} is for ${a === b ? `${a} alone` : `${a} and ${b}`}. All ${fits.length} pairs read, and this one is not among them. Return ${i}.`, vars: { i, a, b }, club: draw({ bad: [...new Set([a, b])] }, { good: before }), before: cells }
            return i
          }
          yield { at: 'plan', say: `Tandem ${i} is for ${a} and ${b}. ${i ? 'Neither sits on a tandem before it, and the' : 'The'} pair is found in the list after ${at + 1} ${at ? 'looks' : 'look'}.`, vars: { i, a, b }, club: draw({ now: [a, b] }, { good: before, now: [[a, b]] }), before: cells }
        }
        yield { at: 'right', say: tandems.length ? 'No tandem is left, and none broke a rule. Return -1.' : 'There is no tandem, so no rule is broken. Return -1.', vars: {}, club: draw({ good: tandems.flat() }, { good: tandems }), before: { cells: tandems.map(name), tone: { good: tandems.map(name) } } }
        return -1
      },
      code: {
        python: `
def first_wrong_tandem(riders, fits, tandems):
    for i, (a, b) in enumerate(tandems):          #@ plan
        for k in range(i):
            if a in tandems[k] or b in tandems[k]:
                return i                          #@ twice
        known = False
        for c, d in fits:
            if (a == c and b == d) or (a == d and b == c):
                known = True
                break
        if not known:
            return i                              #@ stranger
    return -1                                     #@ right
`,
        js: `
function firstWrongTandem(riders, fits, tandems) {
  for (let i = 0; i < tandems.length; i++) {
    const [a, b] = tandems[i];                    //@ plan
    for (let k = 0; k < i; k++) {
      const [c, d] = tandems[k];
      if (a === c || a === d || b === c || b === d) return i;   //@ twice
    }
    let known = false;
    for (const [c, d] of fits) {
      if ((a === c && b === d) || (a === d && b === c)) {
        known = true;
        break;
      }
    }
    if (!known) return i;                         //@ stranger
  }
  return -1;                                      //@ right
}
`,
        java: `
class Solution {
  static int firstWrongTandem(int riders, int[][] fits, int[][] tandems) {
    for (int i = 0; i < tandems.length; i++) {
      int a = tandems[i][0], b = tandems[i][1];   //@ plan
      for (int k = 0; k < i; k++) {
        int c = tandems[k][0], d = tandems[k][1];
        if (a == c || a == d || b == c || b == d) return i;   //@ twice
      }
      boolean known = false;
      for (int[] pair : fits) {
        int c = pair[0], d = pair[1];
        if ((a == c && b == d) || (a == d && b == c)) {
          known = true;
          break;
        }
      }
      if (!known) return i;                       //@ stranger
    }
    return -1;                                    //@ right
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstWrongTandem(int riders, const vector<vector<int>>& fits,
                     const vector<vector<int>>& tandems) {
  for (int i = 0; i < (int)tandems.size(); i++) {
    int a = tandems[i][0], b = tandems[i][1];     //@ plan
    for (int k = 0; k < i; k++) {
      int c = tandems[k][0], d = tandems[k][1];
      if (a == c || a == d || b == c || b == d) return i;   //@ twice
    }
    bool known = false;
    for (const auto& pair : fits) {
      int c = pair[0], d = pair[1];
      if ((a == c && b == d) || (a == d && b == c)) {
        known = true;
        break;
      }
    }
    if (!known) return i;                         //@ stranger
  }
  return -1;                                      //@ right
}
`,
      },
    },
    {
      id: 'two-questions',
      name: 'A set of pairs, and a mark for each seated rider',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'The m pairs go into the set once, and each tandem asks it once. For the largest input that is 200,000 entries and 50,000 questions.',
      idea: [
        'Put all pairs that fit into a set. Write each of them as one number, `smaller * riders + larger`. Then it makes no difference who was named first.',
        'Now read the plan. For each tandem ask two things: does one of them have a seat already, and is the pair missing in the set? If one answer is yes, this is the tandem you look for.',
        'If not, mark both as seated and go on.',
      ],
      right: 'The number `smaller * riders + larger` belongs to one pair only, as the larger number is always below `riders`. So the set answers exactly whether two fit together. And the marks show exactly who sits on an earlier tandem, because both are marked as soon as a tandem is fine.',
      use: 'Always. Checking a plan is quick, and it is a good test for programs that make one.',
      views: { club: CLUB, seated: { type: 'set', label: 'seated riders' } },
      *steps({ riders, fits, tandems }) {
        const draw = pictureOf(riders, fits), seated = []
        yield { at: 'pairs', say: fits.length ? `All pairs that fit go into a set. ${name(fits[0])} becomes ${Math.min(...fits[0])} · ${riders} + ${Math.max(...fits[0])} = ${Math.min(...fits[0]) * riders + Math.max(...fits[0])}.` : 'No two riders fit together, so the set stays empty.', vars: {}, club: draw(), seated: { cells: [] } }
        for (const [i, [a, b]] of tandems.entries()) {
          const before = tandems.slice(0, i), sits = [...new Set([a, b])].filter((x) => seated.includes(x)), key = Math.min(a, b) * riders + Math.max(a, b)
          const known = fits.some((q) => same([a, b], q)), wrong = sits.length > 0 || !known
          if (wrong) {
            yield { at: ['ask', 'wrong'], say: `Tandem ${i}: ${sits.length ? `${list(sits)} ${sits.length > 1 ? 'have seats' : 'has a seat'} already` : `${a === b ? `${a} twice` : `${a} and ${b}`} makes ${key}, and that is not in the set`}. Return ${i}.`, vars: { i, a, b }, club: draw({ bad: sits.length ? sits : [...new Set([a, b])], now: sits.length ? [...new Set([a, b])].filter((x) => !sits.includes(x)) : [] }, { good: before, bad: [[a, b]] }), seated: { cells: [...seated], tone: { bad: sits } } }
            return i
          }
          seated.push(a, b)
          yield { at: ['ask', 'sit'], say: `Tandem ${i}: ${a} and ${b} have no seat yet, and ${key} is in the set. Now both are seated.`, vars: { i, a, b }, club: draw({ now: [a, b] }, { good: before, now: [[a, b]] }), seated: { cells: [...seated], tone: { now: [a, b] } } }
        }
        yield { at: 'right', say: tandems.length ? 'The plan ends here, and every tandem was fine. Return -1.' : 'There is no tandem, so no rule is broken. Return -1.', vars: {}, club: draw({ good: [...seated] }, { good: tandems }), seated: { cells: seated, tone: { good: seated } } }
        return -1
      },
      code: {
        python: `
def first_wrong_tandem(riders, fits, tandems):
    known = {min(a, b) * riders + max(a, b) for a, b in fits}   #@ pairs
    seated = [False] * riders
    for i, (a, b) in enumerate(tandems):
        key = min(a, b) * riders + max(a, b)
        if seated[a] or seated[b] or key not in known:   #@ ask
            return i                              #@ wrong
        seated[a] = seated[b] = True              #@ sit
    return -1                                     #@ right
`,
        js: `
function firstWrongTandem(riders, fits, tandems) {
  const key = (a, b) => Math.min(a, b) * riders + Math.max(a, b);
  const known = new Set(fits.map(([a, b]) => key(a, b)));   //@ pairs
  const seated = Array(riders).fill(false);
  for (let i = 0; i < tandems.length; i++) {
    const [a, b] = tandems[i];
    if (seated[a] || seated[b] || !known.has(key(a, b))) {   //@ ask
      return i;                                   //@ wrong
    }
    seated[a] = seated[b] = true;                 //@ sit
  }
  return -1;                                      //@ right
}
`,
        java: `
import java.util.*;

class Solution {
  static long key(int a, int b, int riders) {
    return (long) Math.min(a, b) * riders + Math.max(a, b);
  }

  static int firstWrongTandem(int riders, int[][] fits, int[][] tandems) {
    Set<Long> known = new HashSet<>();
    for (int[] pair : fits) known.add(key(pair[0], pair[1], riders));   //@ pairs
    boolean[] seated = new boolean[riders];
    for (int i = 0; i < tandems.length; i++) {
      int a = tandems[i][0], b = tandems[i][1];
      if (seated[a] || seated[b] || !known.contains(key(a, b, riders))) {   //@ ask
        return i;                                 //@ wrong
      }
      seated[a] = seated[b] = true;               //@ sit
    }
    return -1;                                    //@ right
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

long long keyOf(int a, int b, int riders) {
  return (long long)min(a, b) * riders + max(a, b);
}

int firstWrongTandem(int riders, const vector<vector<int>>& fits,
                     const vector<vector<int>>& tandems) {
  unordered_set<long long> known;
  for (const auto& pair : fits) known.insert(keyOf(pair[0], pair[1], riders));   //@ pairs
  vector<bool> seated(riders, false);
  for (int i = 0; i < (int)tandems.size(); i++) {
    int a = tandems[i][0], b = tandems[i][1];
    if (seated[a] || seated[b] || !known.count(keyOf(a, b, riders))) {   //@ ask
      return i;                                   //@ wrong
    }
    seated[a] = seated[b] = true;                 //@ sit
  }
  return -1;                                      //@ right
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks only whether the pair is in the list', js: planWith({ bad: '!known.has(key(a, b))' }) },
    { name: 'Looks only for riders named twice', js: planWith({ bad: 'a === b || seated[a] || seated[b]' }) },
    { name: 'Finds a pair only as it is written', js: planWith({ key: 'a * riders + b' }) },
    { name: 'Compares only riders on the same seat', js: planWith({ bad: 'seated[a] & 1 || seated[b] & 2 || !known.has(key(a, b))', sit: 'seated[a] |= 1; seated[b] |= 2;' }) },
    { name: 'Checks one rule after the other', js: planWith({ first: `
  const stranger = tandems.findIndex(([a, b]) => !known.has(key(a, b)));
  if (stranger >= 0) return stranger;` }) },
    { name: 'Squeezes the pair into 32 bits', js: planWith({ key: '(Math.min(a, b) * riders + Math.max(a, b)) | 0' }) },
    { name: 'Counts the tandems from 1', js: planWith({ answer: 'i + 1' }) },
  ],
  mistakes: [
    { title: 'Finding a pair only as it is written', text: 'The list says `[3, 0]` and the plan says `[0, 3]`. That is the same pair. Put the smaller number first, in the list and in the plan, and there is only one way to write it.', wrong: 'Finds a pair only as it is written', shows: { riders: 3, fits: [[2, 1]], tandems: [[1, 2]] } },
    { title: 'One rule first, and then the other one', text: 'Two loops, one for each rule, find two different tandems, and the first loop wins. But the smaller number is asked for. Ask both questions for a tandem before you go on to the next one.', wrong: 'Checks one rule after the other', shows: { riders: 4, fits: [[0, 1], [1, 2]], tandems: [[0, 1], [2, 1], [3, 0]] } },
    { title: 'Comparing front with front', text: 'Somebody can sit in front on one tandem and at the back on another one. Keep **one** mark for each rider, not one for each seat.', wrong: 'Compares only riders on the same seat', shows: { riders: 3, fits: [[0, 1], [1, 2]], tandems: [[0, 1], [1, 2]] } },
    { title: 'A number that does not fit', text: 'In Java and C++ `a * riders + b` is worked out in 32 bits if all three are `int`. Above 2,147,483,647 it wraps round, and two different pairs can get the same number. Make one of them a `long` before you multiply.' },
  ],
  questions: [
    { q: 'Would a set of texts like "0,3" do as well?', a: 'Yes, if there is a sign between the two numbers. Without it, 1 and 23 look the same as 12 and 3. Texts are slower and need more memory than numbers, but for 200,000 pairs that does not matter much.' },
    { q: 'How do you check that the plan has as many tandems as possible?', a: 'That is a different question, and it needs more than one look. A plan is the largest one if no chain of changes leads from one free rider to another one. Finding such a chain is a search of its own.' },
    { q: 'And if each tandem could carry three?', a: 'The check stays the same: a set of the groups that fit, each sorted, and a mark for each seated rider. To **find** the best plan is quick for pairs, but very hard for groups of three.' },
  ],
  related: ['one-more-pair', 'pairs-when-there-are-no-two-sides', 'does-everybody-know-everybody', 'stable-pairs'],
}

/**
 * A plan for all riders, and its pairs stand at the end of the list. `twice` adds one of them again, and with `stranger`
 * the last two do not fit, but another pair has the same number in 32 bits.
 */
function club(r, n, kind) {
  const order = r.shuffle(upTo(n)), half = n >> 1, plan = upTo(half).map((i) => [order[2 * i], order[2 * i + 1]]), known = new Set(), fits = []
  const key = (a, b) => Math.min(a, b) * n + Math.max(a, b)
  for (const [a, b] of plan) known.add(key(a, b))
  let last = null, twin = null
  if (kind === 'stranger') {
    const up = Math.floor(2 ** 32 / n), rest = 2 ** 32 % n
    last = plan.find(([a, b]) => { const c = Math.min(a, b) - up, d = Math.max(a, b) - rest; twin = [c, d]; return c >= 0 && d >= 0 && c < d }) ?? plan.at(-1)
    known.add(key(...last))
  }
  for (let k = 0; k < 4 * n && n > 2 && fits.length + plan.length < 2 * n; k++) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b && !known.has(key(a, b))) fits.push([a, b]) }
  if (last) {
    const others = plan.filter((p) => p !== last)
    return { riders: n, fits: [...fits.slice(0, 2 * n - others.length - 1), ...(twin && twin[0] >= 0 && twin[1] > twin[0] ? [twin] : []), ...others], tandems: [...r.shuffle(others), last] }
  }
  return { riders: n, fits: [...fits, ...plan], tandems: kind === 'twice' && half ? [...plan, r.pick(plan).slice().reverse()] : plan }
}
// The quick way with one thing changed, for the answers that are wrong
function planWith({ key = 'Math.min(a, b) * riders + Math.max(a, b)', bad = 'seated[a] || seated[b] || !known.has(key(a, b))', sit = 'seated[a] = seated[b] = 1;', first = '', answer = 'i' }) {
  return `
function firstWrongTandem(riders, fits, tandems) {
  const key = (a, b) => ${key};
  const known = new Set(fits.map(([a, b]) => key(a, b)));
  const seated = Array(riders).fill(0);${first}
  for (let i = 0; i < tandems.length; i++) {
    const [a, b] = tandems[i];
    if (${bad}) return ${answer};
    ${sit}
  }
  return -1;
}
`
}
