const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lampsOf = (n) => `${n} ${n === 1 ? 'lamp' : 'lamps'}`
const brokenOf = (n) => `${n} broken ${n === 1 ? 'lamp' : 'lamps'}`

export default {
  rank: 4003,
  title: 'Fewest lamps to mend for a lit stretch',
  also: ['minimum recolors to get k consecutive black blocks', 'fewest changes for k equal neighbours'],
  level: 'easy',
  parts: { 'sliding-window': 'fixed-size' },
  tags: ['sliding window', 'counting', 'prefix sums'],
  topics: ['arrays'],
  about: 'Some lamps along a road are broken. Find the fewest to mend until k lamps side by side are lit.',

  task: [
    'Along a harbour road stands one row of lamps. The text `lamps` has a letter for each of them, in order: `o` for a lamp that is lit, `x` for a broken one.',
    'For a night market, `k` lamps side by side have to be lit, no matter where along the road. Return the fewest broken lamps that have to be mended for that. If `k` neighbours are lit already, the answer is 0.',
  ],
  call: {
    name: 'fewestRepairs',
    takes: {
      lamps: { type: 'string', label: 'Lamps, o or x', letters: 'ox', lettersSay: 'only the letters o and x', least: 1, upTo: 200000, most: 12 },
      k: { type: 'int', label: 'Lamps in the stretch k', min: 1, max: 200000, most: 12 },
    },
    gives: 'int',
    valid: ({ lamps, k }) => (k > lamps.length ? `Lamps in the stretch k: the road has only ${lampsOf(lamps.length)}, so k can be ${lamps.length} at most.` : undefined),
  },
  examples: [
    { in: { lamps: 'xoxxooxoo', k: 5 }, out: 1, why: 'Counted from 0, the lamps 4 to 8 are ooxoo. Mend the broken one in the middle, and five lit lamps stand side by side.' },
    { in: { lamps: 'xooo', k: 4 }, out: 1, why: 'All four lamps are needed, and only the first one is broken.' },
    { in: { lamps: 'xxooooxo', k: 4 }, out: 0, why: 'Four lit lamps stand side by side already.' },
  ],
  limits: [
    { is: '1 to 200,000 lamps, k from 1 to their number', so: 'Counting the broken lamps again for every possible stretch can take 10 billion looks.', met: ({ lamps, k }) => lamps.length === 200000 && k === 100000 },
  ],
  hints: [
    'Choose a place for the market first. How many lamps do you have to mend if it stands exactly there?',
    'It is the number of broken lamps in that stretch. So look for the place with the fewest of them, and move the stretch along by one lamp at a time.',
  ],
  asks: {
    views: { lamps: { type: 'row', label: 'lamps: o is lit, x is broken' } },
    *steps({ lamps }) {
      const draw = (say, tone = {}, stretch, cells = lamps) => ({ say, lamps: { cells, tone, span: stretch ? { stretch } : {} } })
      yield draw('Nine lamps along the road, five lit and four broken. The market needs five lit ones in a row.')
      yield draw('There are enough lit ones, but they do not stand side by side.', { bad: [1, 4, 5, 7, 8] })
      yield draw('At the far left, three lamps would have to be mended.', { now: [0, 2, 3] }, [0, 4])
      yield draw('At the far right only one broken lamp is in the way.', { now: [6] }, [4, 8])
      yield draw('Mend it, and five neighbours are lit. The answer is 1.', { good: [4, 5, 6, 7, 8] }, [4, 8], 'xoxxooooo')
    },
  },
  hidden: [
    { name: 'One broken lamp', in: { lamps: 'x', k: 1 }, breaks: 'Beginning the search for the smallest number at 0. Nothing is smaller than that, so it stays 0.', catches: ['Begins the smallest number at 0'] },
    { name: 'Nothing is lit', in: { lamps: 'xxxxx', k: 3 }, breaks: 'Code that looks for lit lamps to build on. There are none, so all three have to be mended.', catches: ['Begins the smallest number at 0', 'Begins the stretch only at a lit lamp'] },
    { name: 'Two short runs beat a long one', in: { lamps: 'oooxxxooxoo', k: 5 }, breaks: 'Going on from the longest lit run. The three on the left need two more, the two pairs on the right only one.', catches: ['Builds on the longest lit run'] },
    { name: 'Lit lamps at both ends', in: { lamps: 'oxxxxo', k: 2 }, breaks: 'Counting how many lit lamps there are in all. Two are enough for the market, but they stand far apart.', catches: ['Uses lit lamps from anywhere'] },
    { name: 'The best one begins with a broken lamp', in: { lamps: 'xxooxo', k: 5 }, breaks: 'Trying only stretches that begin at a lit lamp. From there the row is too short here.', catches: ['Begins the stretch only at a lit lamp'] },
    { name: 'The first place is the best', in: { lamps: 'ooxxx', k: 2 }, breaks: 'Comparing only after the stretch has moved once. It was right where it began.', catches: ['Forgets the first place'] },
    { name: 'The last place is the best', in: { lamps: 'xxxoo', k: 2 }, breaks: 'A loop that ends one place too early.', catches: ['Stops before the last place'] },
    { name: 'The whole road', in: { lamps: 'oxox', k: 4 }, breaks: 'A loop that does not run at all when there is only one place for the market.', catches: ['Stops before the last place', 'Forgets the first place'] },
    { name: 'Largest size, twenty in a row', size: 200000, make: (r, n) => ({ lamps: Array.from({ length: n }, () => (r.chance(0.3) ? 'o' : 'x')).join(''), k: Math.min(20, n) }), breaks: 'Any shortcut over lit runs. With lamps broken by chance the best place mixes several short runs.', catches: ['Builds on the longest lit run', 'Uses lit lamps from anywhere'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Counting 100,000 lamps again for each of the 100,001 places.', catches: ['count-each-place', 'Builds on the longest lit run'] },
    { name: 'Largest size, one broken lamp in the way', size: 200000, make: (r, n, part = n >> 2) => ({ lamps: `${'x'.repeat(part)}${'o'.repeat(part - 1)}x${'o'.repeat(part)}${'x'.repeat(part)}`, k: 2 * part }), want: () => 1, breaks: 'Taking the longest lit run and mending on from there. That costs 50,000 lamps, and one is enough.', catches: ['count-each-place', 'Builds on the longest lit run'] },
    { name: 'Largest size, nothing lit', size: 200000, make: (r, n) => ({ lamps: 'x'.repeat(n), k: n }), want: ({ k }) => k, breaks: 'A smallest number that begins at 0 or at some fixed limit. All 200,000 lamps have to be mended.', catches: ['Begins the smallest number at 0'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ lamps: r.word(n, r.pick(['ox', 'oxx', 'oox'])), k: n > 12 ? n >> 1 : r.int(1, n) }),
  worst: (n) => ({ lamps: Array.from({ length: n }, (_, i) => ((i * i) % 7 < 3 ? 'o' : 'x')).join(''), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'count-each-place',
      name: 'Count the broken lamps at every place',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'The stretch has n − k + 1 places, and at each one k lamps are looked at. For nine lamps and a stretch of five that is 25 looks.',
      idea: 'Begin at the left end of the road and count the broken lamps among the first `k`. Go one lamp to the right and count again, until the right end is reached. Keep the smallest count.',
      right: 'If the market is to stand at a certain place, exactly the broken lamps there have to be mended, and no others help. Any `k` neighbours are one of these places, so the smallest count is the fewest.',
      use: 'For short roads, or as a check for the other ways.',
      views: { lamps: { type: 'row', label: 'lamps' } },
      *steps({ lamps, k }) {
        const n = lamps.length
        let fewest = k
        yield { at: 'begin', say: `At worst ${k === 1 ? 'the one lamp has' : `all ${k} lamps have`} to be mended. Begin with that number.`, vars: { k, fewest }, lamps: { cells: lamps } }
        for (let start = 0; start + k <= n; start++) {
          const under = range(start, start + k), broken = under.filter((i) => lamps[i] === 'x'), better = broken.length < fewest
          fewest = Math.min(fewest, broken.length)
          yield { at: ['count', ...(better ? ['best'] : [])], say: `Stretch from lamp ${start}: ${brokenOf(broken.length)} in it${better ? '. That is the fewest so far.' : `, no better than ${fewest}.`}`, vars: { k, fewest }, lamps: { cells: lamps, span: { stretch: [start, start + k - 1] }, tone: { now: broken, kept: under.filter((i) => lamps[i] === 'o') } } }
        }
        yield { at: 'end', say: `Every place was tried. Mending ${lampsOf(fewest)} is enough.`, vars: { k, fewest }, lamps: { cells: lamps } }
        return fewest
      },
      code: {
        python: `
def fewest_repairs(lamps, k):
    fewest = k                                   #@ begin
    for start in range(len(lamps) - k + 1):
        broken = 0                               #@ count
        for i in range(start, start + k):        #@ count
            if lamps[i] == "x":                  #@ count
                broken += 1                      #@ count
        if broken < fewest:
            fewest = broken                      #@ best
    return fewest                                #@ end
`,
        js: `
function fewestRepairs(lamps, k) {
  let fewest = k;                                    //@ begin
  for (let start = 0; start + k <= lamps.length; start++) {
    let broken = 0;                                  //@ count
    for (let i = start; i < start + k; i++) {        //@ count
      if (lamps[i] === 'x') broken++;                //@ count
    }
    if (broken < fewest) fewest = broken;            //@ best
  }
  return fewest;                                     //@ end
}
`,
        java: `
class Solution {
  static int fewestRepairs(String lamps, int k) {
    int fewest = k;                                  //@ begin
    for (int start = 0; start + k <= lamps.length(); start++) {
      int broken = 0;                                //@ count
      for (int i = start; i < start + k; i++) {      //@ count
        if (lamps.charAt(i) == 'x') broken++;        //@ count
      }
      if (broken < fewest) fewest = broken;          //@ best
    }
    return fewest;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fewestRepairs(const string& lamps, int k) {
  int fewest = k, n = lamps.size();                  //@ begin
  for (int start = 0; start + k <= n; start++) {
    int broken = 0;                                  //@ count
    for (int i = start; i < start + k; i++) {        //@ count
      if (lamps[i] == 'x') broken++;                 //@ count
    }
    if (broken < fewest) fewest = broken;            //@ best
  }
  return fewest;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-from-the-left',
      name: 'Count once from the left end',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk writes down n + 1 counts. After that each place of the stretch is one subtraction.',
      idea: [
        'Write down for every place how many broken lamps stand to the left of it. Call this list `before`. It begins with 0, and each broken lamp raises it by one.',
        'The broken lamps in a stretch are then those before its right end, without those before its left end: `before[start + k] − before[start]`.',
      ],
      right: 'Everything to the left of the right end is either in the stretch or to the left of it. So the difference of the two counts is exactly what stands in it, for every place and every length.',
      use: 'When you need the answer for several values of `k`. The list stays the same for all of them.',
      views: { lamps: { type: 'row', label: 'lamps' }, before: { type: 'row', label: 'before: broken lamps to the left of this place' } },
      *steps({ lamps, k }) {
        const n = lamps.length, before = [0]
        for (const lamp of lamps) before.push(before.at(-1) + (lamp === 'x' ? 1 : 0))
        yield { at: 'fill', say: `Walk along the road once and count the broken lamps. Before lamp 0 there are none, behind the last one it is ${before[n]}.`, vars: { k }, lamps: { cells: lamps, tone: { now: range(0, n).filter((i) => lamps[i] === 'x') } }, before: { cells: before } }
        let fewest = k
        for (let start = 0; start + k <= n; start++) {
          const broken = before[start + k] - before[start], better = broken < fewest
          if (better) fewest = broken
          yield { at: ['ask', ...(better ? ['best'] : [])], say: `Stretch from lamp ${start}: ${before[start + k]} up to its end, ${before[start]} of them before it. ${before[start + k]} − ${before[start]} = ${broken}${better ? ', the fewest so far' : ''}.`, vars: { k, fewest }, lamps: { cells: lamps, span: { stretch: [start, start + k - 1] }, tone: { now: range(start, start + k).filter((i) => lamps[i] === 'x') } }, before: { cells: before, tone: { good: [start + k], bad: [start] } } }
        }
        yield { at: 'end', say: `Each place took one subtraction. The fewest is ${fewest}.`, vars: { k, fewest }, lamps: { cells: lamps }, before: { cells: before } }
        return fewest
      },
      code: {
        python: `
def fewest_repairs(lamps, k):
    before = [0]                                 #@ fill
    for lamp in lamps:                           #@ fill
        before.append(before[-1] + (lamp == "x"))  #@ fill
    fewest = k
    for start in range(len(lamps) - k + 1):
        broken = before[start + k] - before[start]  #@ ask
        if broken < fewest:
            fewest = broken                      #@ best
    return fewest                                #@ end
`,
        js: `
function fewestRepairs(lamps, k) {
  const before = [0];                                //@ fill
  for (let i = 0; i < lamps.length; i++) {           //@ fill
    before.push(before[i] + (lamps[i] === 'x' ? 1 : 0));  //@ fill
  }
  let fewest = k;
  for (let start = 0; start + k <= lamps.length; start++) {
    const broken = before[start + k] - before[start];  //@ ask
    if (broken < fewest) fewest = broken;            //@ best
  }
  return fewest;                                     //@ end
}
`,
        java: `
class Solution {
  static int fewestRepairs(String lamps, int k) {
    int n = lamps.length(), fewest = k;
    int[] before = new int[n + 1];                   //@ fill
    for (int i = 0; i < n; i++) {                    //@ fill
      before[i + 1] = before[i] + (lamps.charAt(i) == 'x' ? 1 : 0);  //@ fill
    }
    for (int start = 0; start + k <= n; start++) {
      int broken = before[start + k] - before[start];  //@ ask
      if (broken < fewest) fewest = broken;          //@ best
    }
    return fewest;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int fewestRepairs(const string& lamps, int k) {
  int n = lamps.size(), fewest = k;
  vector<int> before(n + 1, 0);                      //@ fill
  for (int i = 0; i < n; i++) {                      //@ fill
    before[i + 1] = before[i] + (lamps[i] == 'x');   //@ fill
  }
  for (int start = 0; start + k <= n; start++) {
    int broken = before[start + k] - before[start];  //@ ask
    if (broken < fewest) fewest = broken;            //@ best
  }
  return fewest;                                     //@ end
}
`,
      },
    },
    {
      id: 'move-the-stretch',
      name: 'Move the stretch and correct the count',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each move looks at two lamps: the one that joins on the right and the one that is left behind. Three numbers are all that is kept.',
      idea: 'One move to the right leaves the lamp at the left end behind and takes in a new one on the right. All others stay in the stretch. So the count changes only by these two: one more if the new lamp is broken, one less if the old one was.',
      right: 'The lamps that stay inside count the same before and after the move, and the two that change are both looked at. From the first full stretch on, the count is therefore right at every place, and the smallest is kept.',
      use: 'The usual choice. It reads the row once from left to right, so it also works while the letters are still coming in, if the last `k` are kept.',
      views: { lamps: { type: 'row', label: 'lamps' }, counts: { type: 'row', label: 'broken lamps in the stretch, by its first lamp' } },
      *steps({ lamps, k }) {
        const n = lamps.length, counts = Array(n - k + 1).fill(null)
        let broken = 0, fewest = k
        yield { at: 'begin', say: 'The stretch grows from the left end, lamp by lamp. Count the broken ones in it.', vars: { k, broken, fewest }, lamps: { cells: lamps }, counts: { cells: [...counts] } }
        for (let i = 0; i < n; i++) {
          const first = i - k + 1, full = first >= 0, inBroken = lamps[i] === 'x', outBroken = i >= k && lamps[i - k] === 'x'
          broken += (inBroken ? 1 : 0) - (outBroken ? 1 : 0)
          if (full) counts[first] = broken
          const better = full && broken < fewest
          if (better) fewest = broken
          const change = i < k ? `Lamp ${i} is ${inBroken ? 'broken' : 'lit'}.` : `Lamp ${i} joins and is ${inBroken ? 'broken: plus 1' : 'lit'}. Lamp ${i - k} is left behind${outBroken ? ': minus 1' : ', a lit one'}.`
          yield { at: ['join', ...(inBroken ? ['plus'] : []), ...(i >= k ? ['leave'] : []), ...(outBroken ? ['minus'] : []), ...(better ? ['best'] : [])], say: `${change} ${full ? `${broken} broken in the stretch${better ? ', the fewest so far' : ''}.` : `${broken} broken so far, and the stretch is not full yet.`}`, vars: { k, broken, fewest }, lamps: { cells: lamps, span: { stretch: [Math.max(0, first), i] }, tone: { now: range(Math.max(0, first), i + 1).filter((j) => lamps[j] === 'x'), ...(i >= k ? { bad: outBroken ? [i - k] : [], gone: range(0, i - k + (outBroken ? 0 : 1)) } : {}) } }, counts: { cells: [...counts], tone: better ? { good: [first] } : full ? { pair: [first] } : {} } }
        }
        yield { at: 'end', say: `The stretch has reached the right end. The smallest count was ${fewest}.`, vars: { k, fewest }, lamps: { cells: lamps }, counts: { cells: counts, tone: { good: range(0, counts.length).filter((i) => counts[i] === fewest) } } }
        return fewest
      },
      code: {
        python: `
def fewest_repairs(lamps, k):
    broken, fewest = 0, k                        #@ begin
    for i, lamp in enumerate(lamps):
        if lamp == "x":                          #@ join
            broken += 1                          #@ plus
        if i >= k and lamps[i - k] == "x":       #@ leave
            broken -= 1                          #@ minus
        if i >= k - 1 and broken < fewest:
            fewest = broken                      #@ best
    return fewest                                #@ end
`,
        js: `
function fewestRepairs(lamps, k) {
  let broken = 0, fewest = k;                        //@ begin
  for (let i = 0; i < lamps.length; i++) {
    if (lamps[i] === 'x') broken++;                  //@ join plus
    if (i >= k && lamps[i - k] === 'x') broken--;    //@ leave minus
    if (i >= k - 1 && broken < fewest) fewest = broken;  //@ best
  }
  return fewest;                                     //@ end
}
`,
        java: `
class Solution {
  static int fewestRepairs(String lamps, int k) {
    int broken = 0, fewest = k;                      //@ begin
    for (int i = 0; i < lamps.length(); i++) {
      if (lamps.charAt(i) == 'x') broken++;          //@ join plus
      if (i >= k && lamps.charAt(i - k) == 'x') broken--;  //@ leave minus
      if (i >= k - 1 && broken < fewest) fewest = broken;  //@ best
    }
    return fewest;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fewestRepairs(const string& lamps, int k) {
  int broken = 0, fewest = k, n = lamps.size();      //@ begin
  for (int i = 0; i < n; i++) {
    if (lamps[i] == 'x') broken++;                   //@ join plus
    if (i >= k && lamps[i - k] == 'x') broken--;     //@ leave minus
    if (i >= k - 1 && broken < fewest) fewest = broken;  //@ best
  }
  return fewest;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Builds on the longest lit run',
      js: `
function fewestRepairs(lamps, k) {
  let run = 0, longest = 0;
  for (const lamp of lamps) {
    run = lamp === 'o' ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return Math.max(0, k - longest);
}
`,
    },
    {
      name: 'Uses lit lamps from anywhere',
      js: `
function fewestRepairs(lamps, k) {
  let lit = 0;
  for (const lamp of lamps) if (lamp === 'o') lit++;
  return Math.max(0, k - lit);
}
`,
    },
    {
      name: 'Begins the smallest number at 0',
      js: `
function fewestRepairs(lamps, k) {
  let broken = 0, fewest = 0;
  for (let i = 0; i < lamps.length; i++) {
    if (lamps[i] === 'x') broken++;
    if (i >= k && lamps[i - k] === 'x') broken--;
    if (i >= k - 1) fewest = Math.min(fewest, broken);
  }
  return fewest;
}
`,
    },
    {
      name: 'Begins the stretch only at a lit lamp',
      js: `
function fewestRepairs(lamps, k) {
  let fewest = lamps.length;
  for (let start = 0; start + k <= lamps.length; start++) {
    if (lamps[start] === 'x') continue;
    let broken = 0;
    for (let i = start; i < start + k; i++) if (lamps[i] === 'x') broken++;
    fewest = Math.min(fewest, broken);
  }
  return fewest;
}
`,
    },
    {
      name: 'Forgets the first place',
      js: `
function fewestRepairs(lamps, k) {
  let broken = 0, fewest = k;
  for (let i = 0; i < k; i++) if (lamps[i] === 'x') broken++;
  for (let i = k; i < lamps.length; i++) {
    if (lamps[i] === 'x') broken++;
    if (lamps[i - k] === 'x') broken--;
    fewest = Math.min(fewest, broken);
  }
  return fewest;
}
`,
    },
    {
      name: 'Stops before the last place',
      js: `
function fewestRepairs(lamps, k) {
  let fewest = k;
  for (let start = 0; start < lamps.length - k; start++) {
    let broken = 0;
    for (let i = start; i < start + k; i++) if (lamps[i] === 'x') broken++;
    fewest = Math.min(fewest, broken);
  }
  return fewest;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going on from the longest lit run', text: 'The longest run looks like a good start, but the lamps beside it may all be broken. In oooxxxooxoo the run of three needs two more lamps, while the two pairs on the right are joined by mending one.', wrong: 'Builds on the longest lit run', shows: { lamps: 'oooxxxooxoo', k: 5 } },
    { title: 'Beginning the smallest number at 0', text: 'A search for the smallest value needs a start that is not too small. Here `k` is right, because no place can have more than `k` broken lamps.', wrong: 'Begins the smallest number at 0', shows: { lamps: 'xxxxx', k: 3 } },
    { title: 'Only stretches that begin at a lit lamp', text: 'It seems a waste to begin with a broken lamp. But near the right end the row may be too short for a later start, as in xxooxo with a stretch of five.', wrong: 'Begins the stretch only at a lit lamp', shows: { lamps: 'xxooxo', k: 5 } },
    { title: 'Checking whether the count is 0 too late', text: 'If the first `k` lamps are counted in a loop of their own, compare before the stretch moves. In ooxxx with k = 2 two neighbours are lit from the start.', wrong: 'Forgets the first place', shows: { lamps: 'ooxxx', k: 2 } },
  ],
  questions: [
    { q: 'Why does nobody look at stretches longer than k?', a: 'A longer lit stretch contains one of length k, and mending for the shorter one never costs more. So the fewest is always found at exactly k lamps.' },
    { q: 'How do I find out which lamps to mend?', a: 'Remember where the stretch began when the smallest count was found. Then go over its k lamps once more and note the broken ones.' },
    { q: 'And if the number of lamps I can mend is given, and the longest lit stretch is asked for?', a: 'Then the window has no fixed width. It grows on the right and shrinks on the left whenever it holds more broken lamps than you can mend.' },
  ],
  related: ['longest-run-of-ones-with-k-flips', 'fewest-flips-of-k-neighbours', 'bring-all-ones-together-in-a-ring', 'largest-sum-of-k-neighbours'],
}
