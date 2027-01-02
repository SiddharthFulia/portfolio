const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const lampsOf = (x) => range(0, 31).map((i) => 2 ** i).filter((worth) => Math.floor(x / worth) % 2).reverse()
const lampText = (x) => (lampsOf(x).length > 1 ? `the lamps ${listed(lampsOf(x))}` : x ? `the lamp ${x}` : 'no lamp')
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

export default {
  rank: 402,
  title: 'Count stretches with a given XOR',
  known: ['prefix XOR with a hash map'],
  also: ['count subarrays with given xor', 'subarray xor equals k', 'number of subarrays with xor k'],
  level: 'medium',
  tags: ['bit tricks', 'prefix sums', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'In how many runs of neighbouring numbers does the XOR come out as exactly the value you want?',

  task: [
    'The lamps of a stage are worth 1, 2, 4, 8 and so on. A cue is a number, and it flips the lamps that add up to it: cue 5 flips the lamps 4 and 1. What was on goes off, what was off goes on. In numbers that is `lamps ^ cue`.',
    'You get the list `cues` and a number `wanted`. The light crew picks a stretch, one or more cues that follow each other in the list, and plays it on a dark stage. Return how many stretches leave exactly the lamps of `wanted` on. Stretches with a different beginning or end count as different.',
  ],
  call: {
    name: 'countRuns',
    takes: {
      cues: { type: 'int[]', label: 'Cues', min: 0, max: 1000000000, least: 0, upTo: 50000, most: 8 },
      wanted: { type: 'int', label: 'Wanted lamps', min: 0, max: 1000000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { cues: [5, 3, 6, 0, 1], wanted: 6 }, out: 3, why: '`5 ^ 3` is 6, the cue 6 alone does it too, and so does 6 followed by 0. A cue 0 flips nothing, but it makes a stretch of its own.' },
    { in: { cues: [4, 4, 7], wanted: 7 }, out: 2, why: 'The 7 alone, and all three: the two fours undo each other.' },
    { in: { cues: [2, 2, 2], wanted: 0 }, out: 2, why: 'Two neighbouring cues leave the stage dark, and there are two such pairs. A stretch without any cue does not count.' },
  ],
  limits: [
    { is: '0 to 50,000 cues', so: 'There are up to 1.25 billion stretches. Playing each one takes too long, and all of them can fit.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'That is 30 lamps, so over a billion patterns. Count only those that really come up.' },
  ],
  hints: [
    'If you know the lamps after cue 4 and the lamps after cue 9, what do you know about the cues 5 to 9 alone?',
    'XOR undoes itself. If `before ^ stretch` is `now`, then `before` is `now ^ stretch`. You know `now`, and you know what the stretch should be.',
    'Play all cues once and note how often each pattern was there. Do not forget the dark stage before the first cue.',
  ],
  asks: {
    views: { cues: { type: 'row', label: 'cues' }, lamps: { type: 'grid', label: 'the lamps 4, 2 and 1' } },
    *steps({ cues }) {
      const bits = (x) => (x === null ? ['', '', ''] : [4, 2, 1].map((w) => Math.floor(x / w) % 2))
      const draw = (say, tone, first, second, out, look = 'pair') => ({ say, vars: { wanted: 6 }, cues: { cells: cues, tone }, lamps: { rows: [bits(first), bits(second), bits(out)], top: ['4', '2', '1'], left: ['lamps', 'cue', 'after'], tone: { [look]: out === null ? [] : bits(out).flatMap((b, c) => (b ? [[2, c]] : [])) } } })
      yield draw('Five cues are in the list. Wanted is 6, that is the lamps 4 and 2 on and the lamp 1 off.', { now: range(0, 5) }, null, null, null)
      yield draw('Play the stretch 5, 3 on the dark stage. The cue 5 flips the lamps 4 and 1.', { now: [0], pair: [1] }, 0, 5, 5)
      yield draw('The cue 3 flips the lamps 2 and 1. The 1 was on and goes off again, 4 and 2 are on. That is 6, so this stretch counts.', { good: [0, 1] }, 5, 3, 6, 'good')
      yield draw('5, 3 and 6 together leave the stage dark, because the 6 flips both lamps back. This stretch does not count.', { bad: [0, 1, 2] }, 6, 6, 0)
      yield draw('5, 3 and 0 would give 6 too. But the 6 between them is left out, and a stretch has no gaps. This does not count.', { bad: [0, 1, 3] }, null, null, null)
      yield draw('The 6 alone fits, and 6 with the 0 after it as well. With the first one that makes 3 stretches. Return 3.', { good: [2, 3] }, 6, 0, 6, 'good')
    },
  },
  hidden: [
    { name: 'No cue at all', in: { cues: [], wanted: 0 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One cue that fits', in: { cues: [9], wanted: 9 }, breaks: 'Code that forgets the dark stage at the beginning.', catches: ['Forgets the dark stage at the beginning'] },
    { name: 'One cue that flips nothing', in: { cues: [0], wanted: 0 }, breaks: 'Code that puts the pattern into the map before the look.', catches: ['Forgets the dark stage at the beginning', 'Puts the pattern into the map before the look'] },
    { name: 'Only the whole list fits', in: { cues: [1, 2, 4, 8], wanted: 15 }, breaks: 'Code that forgets the dark stage at the beginning.', catches: ['Forgets the dark stage at the beginning'] },
    { name: 'Nothing fits', in: { cues: [2, 4, 6, 2], wanted: 1 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Every stretch fits', in: { cues: [0, 0, 0, 0], wanted: 0 }, breaks: 'Code that remembers only whether a pattern was there, not how often.', catches: ['Forgets the dark stage at the beginning', 'Remembers only whether a pattern was there, not how often', 'Puts the pattern into the map before the look'] },
    { name: 'The same pattern again and again', in: { cues: [3, 0, 0, 5, 0], wanted: 5 }, breaks: 'Code that subtracts as if the numbers were added up.', catches: ['Subtracts as if the numbers were added up', 'Remembers only whether a pattern was there, not how often'] },
    { name: 'The result is larger than every cue', in: { cues: [8, 4, 2, 1], wanted: 14 }, breaks: 'Code that forgets the dark stage at the beginning.', catches: ['Forgets the dark stage at the beginning'] },
    { name: 'The largest numbers', in: { cues: [1000000000, 999999999, 1000000000], wanted: 999999999 }, breaks: 'Code that subtracts as if the numbers were added up, or that forgets the dark stage at the beginning.', catches: ['Forgets the dark stage at the beginning', 'Subtracts as if the numbers were added up'] },
    { name: 'The largest number is wanted', in: { cues: [536870912, 463129088, 7, 7], wanted: 1000000000 }, breaks: 'Code that forgets the dark stage at the beginning.', catches: ['Forgets the dark stage at the beginning'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Play every stretch” runs out of time here in Python.', catches: ['every-stretch: python', 'Forgets the dark stage at the beginning', 'Subtracts as if the numbers were added up', 'Remembers only whether a pattern was there, not how often'], near: ['every-stretch: js, java, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Play every stretch” runs out of time here in Python.', catches: ['every-stretch: python', 'Forgets the dark stage at the beginning', 'Remembers only whether a pattern was there, not how often', 'Puts the pattern into the map before the look'], near: ['every-stretch: js, java, cpp'] },
  ],
  random: (r, n) => (n ? { cues: r.ints(n, 0, 1023), wanted: r.int(0, 1023) } : { cues: r.ints(r.int(0, 8), 0, r.pick([1, 3, 7])), wanted: r.pick([0, 1, 2, 3, 3, 6]) }),
  // A dark stage after every stretch: each of them counts
  worst: (n) => ({ cues: Array(n).fill(0), wanted: 0 }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Play every stretch',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each start you play up to the end of the list. With 50,000 cues that are 1.25 billion steps.',
      idea: [
        'Take the first cue as the start and play one cue after the other. After each one look at the lamps: if they are right, the stretch from the start up to here counts.',
        'Then switch everything off and do the same from the second cue on, and so on.',
      ],
      right: 'Every stretch has one start and one end, and each such pair comes up exactly once. After a hit you have to go on, because a longer stretch can leave the same lamps on.',
      use: 'For some thousand cues, or to check the faster way.',
      views: { cues: { type: 'row', label: 'cues' } },
      *steps({ cues, wanted }) {
        let count = 0
        for (let start = 0; start < cues.length; start++) {
          let lamps = 0
          for (let end = start; end < cues.length; end++) {
            const before = lamps, hit = (lamps ^= cues[end]) === wanted
            if (hit) count++
            yield { at: [...(end === start ? ['start'] : []), 'play', ...(hit ? ['hit'] : [])], say: `${end === start ? 'Begin with a dark stage. ' : ''}${before} ^ ${cues[end]} is ${lamps}. ${hit ? `That is wanted, so the stretch ${start === end ? `of place ${start} alone` : `from place ${start} to ${end}`} counts.` : `Wanted is ${wanted}, so it does not count.`}`, vars: { lamps, wanted, count }, cues: { cells: cues, at: { start, end }, tone: { [hit ? 'good' : 'now']: range(start, end + 1), gone: range(0, start) } } }
          }
        }
        yield { at: 'end', say: cues.length ? `Every start has been tried with every end. The count is ${count}.` : 'There is no cue, so there is no stretch. The count is 0.', vars: { wanted, count }, cues: { cells: cues, at: {}, tone: {} } }
        return count
      },
      code: {
        python: `
def count_runs(cues, wanted):
    count = 0
    for start in range(len(cues)):
        lamps = 0                                #@ start
        for end in range(start, len(cues)):
            lamps ^= cues[end]                   #@ play
            if lamps == wanted:
                count += 1                       #@ hit
    return count                                 #@ end
`,
        js: `
function countRuns(cues, wanted) {
  let count = 0;
  for (let start = 0; start < cues.length; start++) {
    let lamps = 0;                               //@ start
    for (let end = start; end < cues.length; end++) {
      lamps ^= cues[end];                        //@ play
      if (lamps === wanted) count++;             //@ hit
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static int countRuns(int[] cues, int wanted) {
    int count = 0;
    for (int start = 0; start < cues.length; start++) {
      int lamps = 0;                             //@ start
      for (int end = start; end < cues.length; end++) {
        lamps ^= cues[end];                      //@ play
        if (lamps == wanted) count++;            //@ hit
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countRuns(const vector<int>& cues, int wanted) {
  int n = cues.size(), count = 0;
  for (int start = 0; start < n; start++) {
    int lamps = 0;                               //@ start
    for (int end = start; end < n; end++) {
      lamps ^= cues[end];                        //@ play
      if (lamps == wanted) count++;              //@ hit
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'patterns-in-a-map',
      name: 'Remember the patterns in a map',
      time: 'O(n)', space: 'O(n)',
      cost: 'One pass with two looks into the map for each cue. The map holds at most one entry for each cue and one for the dark stage.',
      idea: [
        'Play all cues once without a break and note the lamps after each one. Say they show `before` at some moment and `lamps` later. Then the cues in between have flipped exactly the lamps in which the two differ, and that is `before ^ lamps`.',
        'You want this difference to be `wanted`. So `before` has to be `lamps ^ wanted`. A map tells how often this pattern was there, and each of these moments is the start of one stretch that ends here.',
      ],
      right: [
        'Everything played before the stretch comes in both patterns, so it cancels in `before ^ lamps`. What remains is the stretch alone, as if it had begun on a dark stage.',
        'For each end all starts are found at once, because the map holds every earlier moment with its number. The current pattern goes in only after the look, so that an empty stretch is never counted.',
      ],
      use: 'Whenever a question about stretches can be answered from two running values. With sums it works in the same way.',
      views: { cues: { type: 'row', label: 'cues, each between two patterns' }, shown: { type: 'row', label: 'lamps on after each cue, dark at first', index: false }, seen: { type: 'map', label: 'pattern → how often it was there' } },
      *steps({ cues, wanted }) {
        const seen = new Map([[0, 1]]), shown = [0]
        let lamps = 0, count = 0
        const draw = (at, say, i, tone = {}, marked = {}) => ({ at, say, vars: { lamps, wanted, count }, cues: { cells: cues, at: { i }, tone: i === null ? {} : { gone: range(0, i), now: [i] } }, shown: { cells: shown, tone }, seen: { pairs: seen, tone: marked } })
        yield draw('begin', 'The stage is dark before the first cue. That is a pattern too, so 0 goes into the map with the count 1.', null, { now: [0] }, { now: [0] })
        for (const [i, cue] of cues.entries()) {
          const old = lamps
          lamps ^= cue
          const before = lamps ^ wanted, found = seen.get(before) ?? 0, places = shown.flatMap((x, k) => (x === before ? [k] : []))
          shown.push(lamps)
          count += found
          yield draw('look', `${old} ^ ${cue} is ${lamps}. A stretch that ends here fits if it began at ${lamps} ^ ${wanted}, that is ${before}. This pattern was ${found ? `there ${times(found)}, so count ${found}` : 'never there'}.`, i, { now: [i + 1], good: places }, found ? { good: [before] } : {})
          seen.set(lamps, (seen.get(lamps) ?? 0) + 1)
          yield draw('keep', `${cue ? `Now ${lampText(lamps)} ${lampsOf(lamps).length > 1 ? 'are' : 'is'} on.` : 'Nothing has changed.'} The pattern ${lamps} has been there ${times(seen.get(lamps))} by now. Later stretches can begin here.`, i, { now: [i + 1] }, { now: [lamps] })
        }
        yield draw('end', `All cues are played. ${count === 1 ? '1 stretch leaves' : `${count} stretches leave`} exactly ${lampText(wanted)} on.`, null)
        return count
      },
      code: {
        python: `
def count_runs(cues, wanted):
    seen = {0: 1}                                #@ begin
    lamps = count = 0
    for cue in cues:
        lamps ^= cue                             #@ look
        count += seen.get(lamps ^ wanted, 0)     #@ look
        seen[lamps] = seen.get(lamps, 0) + 1     #@ keep
    return count                                 #@ end
`,
        js: `
function countRuns(cues, wanted) {
  const seen = new Map([[0, 1]]);                //@ begin
  let lamps = 0, count = 0;
  for (const cue of cues) {
    lamps ^= cue;                                //@ look
    count += seen.get(lamps ^ wanted) ?? 0;      //@ look
    seen.set(lamps, (seen.get(lamps) ?? 0) + 1); //@ keep
  }
  return count;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countRuns(int[] cues, int wanted) {
    Map<Integer, Integer> seen = new HashMap<>();
    seen.put(0, 1);                              //@ begin
    int lamps = 0, count = 0;
    for (int cue : cues) {
      lamps ^= cue;                              //@ look
      count += seen.getOrDefault(lamps ^ wanted, 0);   //@ look
      seen.merge(lamps, 1, Integer::sum);        //@ keep
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int countRuns(const vector<int>& cues, int wanted) {
  unordered_map<int, int> seen = {{0, 1}};       //@ begin
  int lamps = 0, count = 0;
  for (int cue : cues) {
    lamps ^= cue;                                //@ look
    auto it = seen.find(lamps ^ wanted);         //@ look
    if (it != seen.end()) count += it->second;   //@ look
    seen[lamps]++;                               //@ keep
  }
  return count;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the dark stage at the beginning',
      js: `
function countRuns(cues, wanted) {
  const seen = new Map();
  let lamps = 0, count = 0;
  for (const cue of cues) {
    lamps ^= cue;
    count += seen.get(lamps ^ wanted) ?? 0;
    seen.set(lamps, (seen.get(lamps) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Subtracts as if the numbers were added up',
      js: `
function countRuns(cues, wanted) {
  const seen = new Map([[0, 1]]);
  let lamps = 0, count = 0;
  for (const cue of cues) {
    lamps ^= cue;
    count += seen.get(lamps - wanted) ?? 0;
    seen.set(lamps, (seen.get(lamps) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Remembers only whether a pattern was there, not how often',
      js: `
function countRuns(cues, wanted) {
  const seen = new Set([0]);
  let lamps = 0, count = 0;
  for (const cue of cues) {
    lamps ^= cue;
    if (seen.has(lamps ^ wanted)) count++;
    seen.add(lamps);
  }
  return count;
}
`,
    },
    {
      name: 'Puts the pattern into the map before the look',
      js: `
function countRuns(cues, wanted) {
  const seen = new Map([[0, 1]]);
  let lamps = 0, count = 0;
  for (const cue of cues) {
    lamps ^= cue;
    seen.set(lamps, (seen.get(lamps) ?? 0) + 1);
    count += seen.get(lamps ^ wanted) ?? 0;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the dark stage', text: 'A stretch that begins with the very first cue has nothing before it. Its start is the pattern 0, and that has to be in the map with the count 1 before the first cue is played.', wrong: 'Forgets the dark stage at the beginning', shows: { cues: [9], wanted: 9 } },
    { title: 'Subtracting instead of using XOR again', text: 'With sums the start would be `sum - wanted`. Here the way back is the same step as the way there: `lamps ^ wanted`. The two agree only by chance.', wrong: 'Subtracts as if the numbers were added up', shows: { cues: [5, 3, 6, 0, 1], wanted: 6 } },
    { title: 'Counting a pattern only once', text: 'If the same pattern was there three times, there are three starts for a stretch that ends here. A set forgets that, so keep the number.', wrong: 'Remembers only whether a pattern was there, not how often', shows: { cues: [4, 4, 7], wanted: 7 } },
    { title: 'Counting the empty stretch', text: 'If nothing is wanted on, the current pattern matches itself. When it goes into the map before you look, every place counts a stretch without a cue.', wrong: 'Puts the pattern into the map before the look', shows: { cues: [2, 2, 2], wanted: 0 } },
    { title: 'Sliding a window over the list', text: 'A window needs a value that only grows when it gets longer. With XOR one more cue can switch lamps on or off, so nothing tells you when to move the left end.' },
  ],
  questions: [
    { q: 'Why is there no minus as with sums?', a: 'Because flipping the same lamps twice changes nothing. So the step that takes something away is the one that put it there. For sums you need plus and minus, for XOR a single operation is both.' },
    { q: 'How can I find the longest stretch instead of the number?', a: 'Keep in the map at which place each pattern came up first, and never overwrite it. The distance from the first `lamps ^ wanted` to the current place is the longest stretch that ends here.' },
    { q: 'And the stretch with the largest XOR?', a: 'Then you do not know which pattern to look for. Put the earlier patterns into a tree that branches at each lamp. From the highest lamp on go to the side that is different from the current pattern, if there is one, else to the other.' },
    { q: 'How large can the count get?', a: 'With 50,000 cues of 0 and nothing wanted on, every stretch counts: 50,000 · 50,001 / 2 is 1,250,025,000. That still fits into 32 bits. With 100,000 cues it would not.' },
  ],
  related: ['count-stretches-with-given-sum', 'xor-of-one-to-n'],
}
