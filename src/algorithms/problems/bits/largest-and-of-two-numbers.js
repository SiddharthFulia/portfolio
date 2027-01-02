const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAMES = ['Ada', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn']
const widthOf = (rings) => Math.max(4, Math.max(...rings).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const chambersOf = (x, width) => bitsOf(x, width).flatMap((b, c) => (b ? [2 ** (width - 1 - c)] : []))
const KEYS = { type: 'grid', label: 'one row for each guard, 1 is a key' }

export default {
  rank: 800,
  title: 'Largest AND of two numbers',
  also: ['maximum and of two numbers', 'pair with the largest bitwise and', 'maximum and value'],
  level: 'medium',
  tags: ['bit tricks', 'greedy'],
  topics: [],
  about: 'Choose two numbers of a list so that the places where both have a 1 in base two are worth as much as possible.',

  task: [
    'The chambers of a castle are worth 1, 2, 4, 8 and so on. Each door has two keyholes, far apart. It opens only when two guards turn a key in it at the same moment, so both of them need the key of this chamber.',
    'Every guard carries a ring of keys. `rings` holds one number for each guard, the sum of all chambers whose key is on the ring: 14 is 8 + 4 + 2. Choose the two guards who can open the most valuable chambers together, and return what these are worth in all.',
    'In other words: combine two numbers of the list with AND, written `&`. The result has a 1 in base two exactly where both numbers have a 1. Return the largest result.',
  ],
  call: {
    name: 'bestPair',
    takes: { rings: { type: 'int[]', label: 'Rings of the guards', min: 0, max: 1000000000, least: 2, upTo: 100000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { rings: [14, 21, 7, 10, 9] }, out: 10, why: '14 is 8 + 4 + 2 and 10 is 8 + 2. These two guards open the chambers 8 and 2 together, and no other two get more than 8.' },
    { in: { rings: [9, 10, 13] }, out: 9, why: '9 is 8 + 1 and 13 is 8 + 4 + 1. Both have the keys of 8 and 1.' },
    { in: { rings: [6, 1, 6] }, out: 6, why: 'Two guards may have the same keys. Then they can open everything that is on their rings.' },
    { in: { rings: [1, 2, 4] }, out: 0, why: 'No key is there twice, so no two guards can open a door.' },
  ],
  limits: [
    { is: '2 to 100,000 guards', so: 'That makes up to 5 billion pairs. Even with a hundred million pairs a second that takes 50 seconds.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'These are at most 30 chambers. One walk through all guards for each chamber is no problem.' },
  ],
  hints: [
    'What is worth more: the chamber 16, or the chambers 8, 4, 2 and 1 together?',
    'Begin with the most valuable chamber. What has to be true so that two guards can open it? And which guards are of no use any more once you have decided to open it?',
    'Decide about one chamber after the other, from the most valuable one down. For each you only have to count the keys on the rings of the guards who are still in question.',
  ],
  asks: {
    views: { keys: KEYS },
    *steps({ rings }) {
      const draw = (say, tone) => ({ say, keys: { rows: rings.map((x) => bitsOf(x, 5)), top: worthOf(5), left: rings.map((x, i) => `${NAMES[i]} ${x}`), tone } })
      yield draw('Five guards, five chambers. A 1 means that this key is on the ring. Ada has the number 14, because 8 + 4 + 2 is 14.', { now: range(0, 5).map((c) => [0, c]) })
      yield draw('Only Ben has the key of chamber 16. A single guard opens no door, so this key is of no use.', { bad: [[1, 0]] })
      yield draw('Ada and Ben have the largest numbers. But only the key of chamber 4 is on both rings, so together they open just 4.', { bad: [[0, 2], [1, 2]] })
      yield draw('Ada and Dan both have the keys of the chambers 8 and 2. Together they open chambers worth 10.', { good: [[0, 1], [0, 3], [3, 1], [3, 3]] })
      yield draw('No other two guards open more. Return 10, the worth of the chambers, and not the names.', { good: [[0, 1], [0, 3], [3, 1], [3, 3]] })
    },
  },
  hidden: [
    { name: 'Only two guards', in: { rings: [12, 10] }, breaks: 'Code that puts a guard together with himself.', catches: ['Puts a guard together with himself'] },
    { name: 'A guard without any key', in: { rings: [0, 7] }, breaks: 'Code that puts a guard together with himself.', catches: ['Puts a guard together with himself'] },
    { name: 'Everybody has the same keys', in: { rings: [5, 5, 5, 5] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The most valuable key is there once', in: { rings: [16, 3, 3] }, breaks: 'Code that takes the two largest numbers.', catches: ['Takes the two largest numbers', 'Puts a guard together with himself'] },
    { name: 'Each key twice, never on the same two', in: { rings: [3, 5, 6] }, breaks: 'Code that decides each chamber without looking at the others.', catches: ['Decides each chamber without looking at the others', 'Puts a guard together with himself'] },
    { name: 'Partners that are not neighbours in size', in: { rings: [5, 6, 13] }, breaks: 'Code that compares only neighbours in the sorted list.', catches: ['Takes the two largest numbers', 'Compares only neighbours in the sorted list', 'Puts a guard together with himself'] },
    { name: 'The largest numbers', in: { rings: [1000000000, 536870912, 999999999, 536870911] }, breaks: 'Code that decides each chamber without looking at the others, or that puts a guard together with himself.', catches: ['Decides each chamber without looking at the others', 'Puts a guard together with himself'] },
    { name: 'Only the smallest chamber', in: { rings: [1, 513, 258] }, breaks: 'Code that compares only neighbours in the sorted list, or that takes the two largest numbers.', catches: ['Takes the two largest numbers', 'Compares only neighbours in the sorted list', 'Puts a guard together with himself'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try every pair of guards” runs out of time here.', catches: ['every-pair', 'Takes the two largest numbers', 'Decides each chamber without looking at the others', 'Compares only neighbours in the sorted list'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every pair of guards” runs out of time here.', catches: ['every-pair'] },
  ],
  random: (r, n) => ({ rings: r.ints(n ?? r.int(2, 6), 0, n ? 1000000000 : 31) }),
  worst: (n) => ({ rings: range(0, n).map((i) => 536870911 - (i % 7 ? 0 : 1)) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair of guards',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n · (n − 1) / 2 pairs, with one `&` for each. For 100,000 guards these are 5 billion pairs.',
      idea: [
        'Take each guard in turn and compare this ring with every ring further down the list. `&` finds the keys that are on both, and it does so in a single step.',
        'The result, `both`, is the worth of the chambers these two can open. Keep the largest one in `best`.',
      ],
      right: 'Every guard is compared with everybody further down in the list, never with somebody further up. So each pair comes up exactly once, and the largest result of all pairs is what is asked for.',
      use: 'For up to some thousand numbers. The code is short, and you also know at once which two guards it was.',
      views: { keys: KEYS },
      *steps({ rings }) {
        const width = widthOf(rings), worth = worthOf(width), rows = rings.map((x) => bitsOf(x, width)), n = rings.length
        const draw = (at, say, best, both, tone) => ({ at, say, vars: { best }, keys: { rows: [...rows, both], top: worth, left: [...rings.map((x, i) => `${NAMES[i]} ${x}`), 'both'], tone } })
        let best = 0, pair = null
        yield draw('begin', `Put every guard together with everybody below. The last row will show the keys that both have. Nothing is open yet, so the best is 0.`, best, Array(width).fill(''), {})
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const both = rings[i] & rings[j], shared = chambersOf(both, width), cols = range(0, width).filter((c) => rows[i][c] && rows[j][c]), better = both > best
            if (better) { best = both; pair = [i, j] }
            const what = shared.length > 4 ? `${shared.length} keys in common, worth ${both}` : shared.length > 1 ? `the keys of ${listed(shared)} in common, that is ${both}` : shared.length ? `only the key of ${both} in common` : 'no key in common'
            yield draw(better ? ['both', 'better'] : 'both', `${NAMES[i]} and ${NAMES[j]} have ${what}. ${better ? `The best is now ${best}.` : `The best stays ${best}.`}`, best, bitsOf(both, width), { gone: range(0, n).filter((r) => r !== i && r !== j).flatMap((r) => range(0, width).map((c) => [r, c])), good: cols.flatMap((c) => [[i, c], [j, c], [n, c]]) })
          }
        }
        yield draw('done', pair ? `All pairs were tried. ${NAMES[pair[0]]} and ${NAMES[pair[1]]} open the most, chambers worth ${best}.` : 'All pairs were tried, and no two guards share a key. The answer is 0.', best, bitsOf(best, width), pair ? { good: range(0, width).filter((c) => rows[pair[0]][c] && rows[pair[1]][c]).flatMap((c) => [[pair[0], c], [pair[1], c], [n, c]]) } : {})
        return best
      },
      code: {
        python: `
def best_pair(rings):
    best = 0                                  #@ begin
    for i in range(len(rings)):
        for j in range(i + 1, len(rings)):
            both = rings[i] & rings[j]        #@ both
            if both > best:
                best = both                   #@ better
    return best                               #@ done
`,
        js: `
function bestPair(rings) {
  let best = 0;                               //@ begin
  for (let i = 0; i < rings.length; i++) {
    for (let j = i + 1; j < rings.length; j++) {
      const both = rings[i] & rings[j];       //@ both
      if (both > best) {
        best = both;                          //@ better
      }
    }
  }
  return best;                                //@ done
}
`,
        java: `
class Solution {
  static int bestPair(int[] rings) {
    int best = 0;                             //@ begin
    for (int i = 0; i < rings.length; i++) {
      for (int j = i + 1; j < rings.length; j++) {
        int both = rings[i] & rings[j];       //@ both
        if (both > best) {
          best = both;                        //@ better
        }
      }
    }
    return best;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestPair(const vector<int>& rings) {
  int best = 0;                               //@ begin
  for (size_t i = 0; i < rings.size(); i++) {
    for (size_t j = i + 1; j < rings.size(); j++) {
      int both = rings[i] & rings[j];         //@ both
      if (both > best) {
        best = both;                          //@ better
      }
    }
  }
  return best;                                //@ done
}
`,
      },
    },
    {
      id: 'most-valuable-first',
      name: 'Decide about the most valuable chamber first',
      time: 'O(n · b)', space: 'O(n)', growth: false,
      cost: 'b is the number of chambers, 30 here. For each of them there is one walk through the guards that are left. For 100,000 guards that makes at most 3 million steps.',
      idea: [
        'A chamber is worth more than all smaller ones together: 16 is more than 8 + 4 + 2 + 1, which is 15. So if two guards can open it, that is better than anything they could have without it.',
        'Go through the chambers from the most valuable one down. `here` holds the guards who are still in the castle, at first all of them. For each chamber collect in `able` those of them who have its key. If they are two or more, the chamber is taken: add it to `best`, and send everybody home who is not in `able`.',
        'With fewer than two the chamber stays shut. Nobody goes home then, because no pair could have opened it anyway.',
        'With 30 chambers, `place` counts from 29 down to 0. `1 << place` is a 1 with `place` zeros behind it, and that is the worth of this chamber. It is like a ring with one key only, so `ring & chamber` is 0 when this key is missing.',
      ],
      right: 'Whenever a chamber is taken, at least two guards stay who have its key and the keys of all chambers taken before. A pair without this chamber could at most have all smaller ones, and that is always 1 less. So such a pair cannot win, and the guards who were sent home are not missed. At the end any two of those who stayed open exactly the chambers in `best`.',
      use: 'As the usual answer for long lists. The same thought, the most valuable place first, helps whenever the largest number is wanted and it can be built digit by digit.',
      views: { keys: KEYS, bars: { type: 'intervals', label: 'how much two guards can get' } },
      *steps({ rings }) {
        const width = widthOf(rings), worth = worthOf(width), rows = rings.map((x) => bitsOf(x, width)), n = rings.length
        let here = range(0, n), best = 0
        const taken = []
        const line = (r) => range(0, width).map((c) => [r, c])
        const draw = (at, say, tone, bars) => ({
          at, say, vars: { best },
          keys: { rows, top: worth, left: rings.map((x, i) => `${NAMES[i]} ${x}`), tone: { gone: range(0, n).filter((r) => !here.includes(r)).flatMap(line), ...tone } },
          ...(bars && { bars }),
        })
        const names = (list) => (list.length === n && n > 2 ? `All ${n} guards` : listed(list.map((r) => NAMES[r])))
        const open = (list) => taken.flatMap((c) => list.map((r) => [r, c]))
        const compare = (chamber, tone) => ({ bars: [[0, best + chamber, `with ${chamber}: ${best + chamber}`], [0, best + chamber - 1, `without: ${best + chamber - 1}`]], tone })
        const top = worth[0]
        yield draw('begin', `All ${n} guards are here. Nobody has a key above ${top}, so begin there: ${worth.length > 5 ? 'all smaller ones together' : worth.slice(1).join(' + ')} are worth only ${top - 1}, so nothing smaller makes up for it.`, {}, compare(top, {}))
        let told = false
        for (const [c, chamber] of worth.entries()) {
          const able = here.filter((r) => rows[r][c]), out = range(0, n).filter((r) => rows[r][c] && !here.includes(r)), enough = able.length > 1
          const who = enough ? `${names(able)} have it, and two are enough.` : able.length ? `Only ${NAMES[able[0]]}, ${told ? 'so it stays shut' : 'and a single guard opens no door'}.` : `${here.length < n ? 'None of them' : 'Nobody'}, so it stays shut.`
          told ||= able.length === 1
          const lost = taken.find((k) => out.every((r) => !rows[r][k]))
          const others = !enough && out.length ? ` ${out.length > 3 ? `${out.length} others` : listed(out.map((r) => NAMES[r]))} ${out.length > 1 ? 'have' : 'has'} it${able.length ? ' too' : ''}, but ${lost === undefined ? 'went home before' : `cannot open ${worth[lost]}, which is worth more`}.` : ''
          const of = here.length < n ? 'Who of those left has' : 'Who has'
          yield draw('ask', `${of} the key of chamber ${chamber}? ${who}${others}`, { good: open(here), [enough ? 'now' : 'bad']: able.map((r) => [r, c]) }, compare(chamber, enough ? { now: [0] } : { gone: [0], now: [1] }))
          if (!enough) continue
          const home = here.filter((r) => !rows[r][c]), first = !taken.length
          const bars = compare(chamber, { good: [0], bad: [1] })
          here = able
          taken.push(c)
          best += chamber
          const plus = (list) => (list.length > 1 && width < 6 ? `${list.join(' + ')} = ` : ''), chambers = taken.map((k) => worth[k])
          yield draw('take', `With chamber ${chamber} the answer is at least ${plus(chambers)}${best}, without it at most ${first && c && width - c < 6 && c < width - 2 ? `${worth.slice(c + 1).join(' + ')} = ` : first ? '' : plus([...chambers.slice(0, -1), ...worth.slice(c + 1)])}${best - 1}. So take it. ${home.length ? `${listed(home.map((r) => NAMES[r]))} cannot open it and ${home.length > 1 ? 'go' : 'goes'} home.` : 'Everybody left can open it, so nobody goes home.'}`, { good: open(able), bad: home.map((r) => [r, c]), gone: range(0, n).filter((r) => !here.includes(r)).flatMap(line).filter(([r, k]) => !(k === c && home.includes(r))) }, bars)
        }
        yield draw('done', best ? `Every chamber is decided. ${here.length === 2 ? listed(here.map((r) => NAMES[r])) : `Any two of ${listed(here.map((r) => NAMES[r]))}`} open ${taken.length > 5 ? `${taken.length} chambers` : listed(taken.map((c) => worth[c]))} together. The answer is ${best}.` : 'Every chamber is decided, and all of them stay shut. The answer is 0.', { good: open(here) }, { bars: [[0, best, `best: ${best}`]], tone: { good: [0] } })
        return best
      },
      code: {
        python: `
def best_pair(rings):
    here = rings                              #@ begin
    best = 0                                  #@ begin
    for place in range(29, -1, -1):
        chamber = 1 << place
        able = [ring for ring in here if ring & chamber]   #@ ask
        if len(able) >= 2:
            here = able                       #@ take
            best += chamber                   #@ take
    return best                               #@ done
`,
        js: `
function bestPair(rings) {
  let here = rings;                           //@ begin
  let best = 0;                               //@ begin
  for (let place = 29; place >= 0; place--) {
    const chamber = 1 << place;
    const able = here.filter((ring) => ring & chamber);   //@ ask
    if (able.length >= 2) {
      here = able;                            //@ take
      best += chamber;                        //@ take
    }
  }
  return best;                                //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int bestPair(int[] rings) {
    int[] here = rings;                       //@ begin
    int best = 0;                             //@ begin
    for (int place = 29; place >= 0; place--) {
      int chamber = 1 << place;
      int[] able = Arrays.stream(here).filter(ring -> (ring & chamber) != 0).toArray();   //@ ask
      if (able.length >= 2) {
        here = able;                          //@ take
        best += chamber;                      //@ take
      }
    }
    return best;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestPair(const vector<int>& rings) {
  vector<int> here = rings;                   //@ begin
  int best = 0;                               //@ begin
  for (int place = 29; place >= 0; place--) {
    int chamber = 1 << place;
    vector<int> able;
    for (int ring : here) {
      if (ring & chamber) able.push_back(ring);   //@ ask
    }
    if (able.size() >= 2) {
      here = able;                            //@ take
      best += chamber;                        //@ take
    }
  }
  return best;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the two largest numbers',
      js: `
function bestPair(rings) {
  const sorted = [...rings].sort((a, b) => b - a);
  return sorted[0] & sorted[1];
}
`,
    },
    {
      name: 'Decides each chamber without looking at the others',
      js: `
function bestPair(rings) {
  let best = 0;
  for (let place = 29; place >= 0; place--) {
    const able = rings.filter((ring) => (ring >> place) & 1);
    if (able.length >= 2) best += 1 << place;
  }
  return best;
}
`,
    },
    {
      name: 'Compares only neighbours in the sorted list',
      js: `
function bestPair(rings) {
  const sorted = [...rings].sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < sorted.length; i++) best = Math.max(best, sorted[i] & sorted[i - 1]);
  return best;
}
`,
    },
    {
      name: 'Puts a guard together with himself',
      js: `
function bestPair(rings) {
  let best = 0;
  for (let i = 0; i < rings.length; i++) {
    for (let j = i; j < rings.length; j++) best = Math.max(best, rings[i] & rings[j]);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the two largest numbers', text: 'A large number says that somebody has a valuable key, not that a second guard has it too. 16 and 7 are the largest two here and share no key, but 7 and 6 share the keys of 4 and 2.', wrong: 'Takes the two largest numbers', shows: { rings: [16, 7, 6] } },
    { title: 'Letting everybody stay', text: 'With the rings 3, 5 and 6 each key is there twice, but always on two other rings. Whoever counts each chamber for itself gets 7, and in truth 5 and 6 open 4 and nothing else. So send the others home when a chamber is taken.', wrong: 'Decides each chamber without looking at the others', shows: { rings: [3, 5, 6] } },
    { title: 'Sorting and comparing neighbours', text: 'Numbers of similar size need not have the same ones. 5 is 101, 6 is 110 and 13 is 1101. The best partner of 5 is 13, and 6 stands between them.', wrong: 'Compares only neighbours in the sorted list', shows: { rings: [5, 6, 13] } },
    { title: 'Counting one guard twice', text: 'The second loop has to begin at `i + 1`. If it begins at `i`, a guard turns both keys himself, and the answer is just the largest number.', wrong: 'Puts a guard together with himself', shows: { rings: [8, 3] } },
  ],
  questions: [
    { q: 'How do I find out which two guards they are?', a: 'Keep the place in the list together with each ring. When all chambers are decided, any two of those who are still here will do: each of them has all the keys in `best`.' },
    { q: 'Does it work without the second list?', a: 'Yes. Work out `wish = best + chamber` and count the rings with `(ring & wish) == wish`. That asks for the new key and all taken ones at once. If two or more pass, `best` becomes `wish`. It needs no memory, but it always walks through all rings.' },
    { q: 'What if each door needs three guards?', a: 'Then a chamber is taken when three or more have its key. Only the 2 in the code changes. Trying all groups of three would be far slower than all pairs, and here nothing gets slower.' },
    { q: 'Can I find the largest OR of two numbers in the same way?', a: 'No. For OR it is enough when one of the two has the key. So when a chamber is taken nobody can be sent home: a guard without the key may still be the partner of one who has it.' },
    { q: 'Why is a place worth more than all below it together?', a: 'Add 1 to 8 + 4 + 2 + 1 and it becomes 16. It is the same with the digits we use every day: 1,000 is one more than 999, the largest number with three digits.' },
  ],
  related: ['largest-xor-of-two-numbers', 'and-of-a-whole-range', 'different-ors-of-all-stretches'],
}
