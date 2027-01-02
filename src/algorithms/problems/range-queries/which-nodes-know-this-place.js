const say = ([a, b]) => (a === b ? `kilometre ${a} alone` : `kilometres ${a} to ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const span = ([a, b]) => (a === b ? `${a}` : `${a}–${b}`)
const same = ([a, b], [c, d]) => a === c && b === d
const inside = ([a, b], [c, d]) => c <= a && b <= d
// All parts of the tree, level by level, each level from left to right
function levelsOf(n) {
  const out = [[[0, n - 1]]]
  for (;;) {
    const below = out.at(-1).flatMap(([a, b]) => (a < b ? [[a, (a + b) >> 1], [((a + b) >> 1) + 1, b]] : []))
    if (!below.length) return out
    out.push(below)
  }
}
// The picture of the tree: one bar for each part, one line for each level. `pick` turns a part into its tone.
function picture(n, place) {
  const levels = levelsOf(n), all = levels.flatMap((parts, level) => parts.map((part) => ({ part, level })))
  return (pick = () => undefined, until = levels.length) => {
    const tone = {}, seen = all.filter((x) => x.level < until)
    seen.forEach(({ part, level }, i) => { const t = pick(part, level); if (t) (tone[t] ??= []).push(i) })
    return { bars: seen.map(({ part: [a, b] }) => [a, b + 1, span([a, b])]), row: seen.map((x) => x.level), tone, at: { place: place + 0.5 } }
  }
}
const VIEWS = { parts: { type: 'intervals', label: 'which kilometres each ranger looks after' } }

export default {
  rank: 28002,
  title: 'Which nodes know this place',
  known: ['segment tree'],
  also: ['segment tree root to leaf path', 'nodes that contain an index', 'which nodes a point update touches'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { 'range-queries': 'first-steps' },
  tags: ['segment tree', 'divide and conquer', 'tree'],
  topics: ['segment-trees', 'trees'],
  about: 'A segment tree cuts a trail in half again and again. Name all its parts that contain one given kilometre.',

  task: [
    'A hiking trail has `n` kilometres, numbered from 0 to n − 1. One ranger looks after the whole trail. Below her two others share it, below each of them two more share that part, and so on, until every kilometre has somebody of its own. This is the form of a segment tree.',
    'Whoever has more than one kilometre, say `a` to `b`, is followed by one ranger for `a` to `m` and one for `m + 1` to `b`. Here `m` is (a + b) / 2, rounded down. So when the number of kilometres is odd, the left part gets one more.',
    'A tree has fallen across kilometre `place`. Return the parts `[a, b]` of everybody who has to be told, from the whole trail down to the one kilometre.',
  ],
  call: {
    name: 'whoKnows',
    takes: {
      n: { type: 'int', label: 'Kilometres of the trail', min: 1, max: 1000000000, most: 10 },
      place: { type: 'int', label: 'Kilometre with the fallen tree', min: 0, max: 999999999 },
    },
    gives: 'int[][]',
    valid: ({ n, place }) => (place < n ? undefined : `With ${n} kilometres the last one has the number ${n - 1}.`),
  },
  examples: [
    { in: { n: 10, place: 6 }, out: [[0, 9], [5, 9], [5, 7], [5, 6], [6, 6]], why: 'The halves are 0 to 4 and 5 to 9. The right one has five kilometres, so its left part gets three, 5 to 7. That is cut behind 6, and 5 to 6 behind 5.' },
    { in: { n: 7, place: 3 }, out: [[0, 6], [0, 3], [2, 3], [3, 3]], why: 'Kilometre 3 is the middle one of seven. It belongs to the left part, which is 0 to 3.' },
    { in: { n: 5, place: 4 }, out: [[0, 4], [3, 4], [4, 4]], why: 'The right part has only two kilometres, so the way down ends sooner than on the left.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000 kilometres', so: 'The tree has nearly two billion parts then. At most 31 of them contain the place.' },
    { is: 'The place is a number from 0 to n − 1', so: 'The first kilometre is number 0, and a kilometre number n does not exist.', met: ({ n, place }) => place === n - 1 },
  ],
  hints: [
    'Draw the parts of a trail with six kilometres, one line for each level. How many parts of each line contain kilometre 4?',
    'Two parts that lie side by side never share a kilometre. So if the left one contains the place, what do you know about the right one and everything below it?',
    'Start with 0 to n − 1. Write the part down, work out its middle and keep the side on which the place lies. When is there nothing left to cut?',
  ],
  asks: {
    views: VIEWS,
    *steps({ n, place }) {
      const draw = picture(n, place), path = [[0, 9], [5, 9], [5, 7], [5, 6], [6, 6]]
      const on = (parts, tone) => (part) => (parts.some((p) => same(p, part)) ? tone : undefined)
      yield { say: 'A trail of ten kilometres, numbered 0 to 9. Each bar is the part of one ranger. The one at the top has everything.', parts: draw() }
      yield { say: 'Below her the trail is cut behind kilometre 4, because (0 + 9) / 2 rounded down is 4.', parts: draw(on([[0, 4], [5, 9]], 'pair')) }
      yield { say: 'Five kilometres cannot be halved evenly. The left part gets three of them, 5 to 7, the right one 8 to 9.', parts: draw(on([[5, 7], [8, 9]], 'now')) }
      yield { say: 'The tree lies across kilometre 6. The ranger of 0 to 4 need not know about it.', parts: draw(on([[0, 4]], 'bad')) }
      yield { say: 'These five have to know: 0 to 9, 5 to 9, 5 to 7, 5 to 6 and 6 alone. Return their parts in this order.', parts: draw(on(path, 'good')) }
    },
  },
  hidden: [
    { name: 'A trail of one kilometre', in: { n: 1, place: 0 }, breaks: 'Beginning with 0 to n instead of 0 to n − 1. The only kilometre has the number 0, and one part is the whole answer.' },
    { name: 'Two kilometres', in: { n: 2, place: 1 }, breaks: 'Stopping as soon as a part has two kilometres. The one with the single kilometre is then never told.', catches: ['Stops one level too early'] },
    { name: 'The middle of nine', in: { n: 9, place: 4 }, breaks: 'Giving the middle kilometre to the right. Of 0 to 8 the left part is 0 to 4, and it contains kilometre 4.', catches: ['Gives the odd kilometre to the right part', 'Sends the middle itself to the right'] },
    { name: 'Eight kilometres', in: { n: 8, place: 5 }, breaks: 'Stopping when the middle is the place, as a binary search does. 5 is the middle of 4 to 7, but the ranger of 4 to 5 has to know as well.', catches: ['Ends when the middle is the place', 'Sends the middle itself to the right'] },
    { name: 'No power of two', in: { n: 6, place: 5 }, breaks: 'Filling the trail up to eight kilometres, because that halves nicely. Nobody looks after kilometres 6 and 7.', catches: ['Fills the trail up to a power of two'] },
    { name: 'The last of thirteen', in: { n: 13, place: 12 }, breaks: 'Any loop that waits for a fixed number of levels. Here four rangers know it, for kilometre 0 there would be five.', catches: ['Gives the odd kilometre to the right part', 'Fills the trail up to a power of two'] },
    { name: 'The first of thirteen', in: { n: 13, place: 0 }, breaks: 'Skipping the place because its number is 0, or stopping when the end of a part becomes 1.', catches: ['Stops one level too early'] },
    { name: 'Longest trail, the first kilometre', size: 1000000000, make: (r, n) => ({ n, place: 0 }), want: ({ n }) => { const out = [[0, n - 1]]; for (let k = n; k > 1;) { k = Math.ceil(k / 2); out.push([0, k - 1]) } return out }, breaks: 'Writing down all parts of the tree. Nearly two billion of them fit into no memory.', catches: ['every-part', 'Stops one level too early'] },
    { name: 'Longest trail, the last kilometre', size: 1000000000, make: (r, n) => ({ n, place: n - 1 }), want: ({ n }) => { const out = [[0, n - 1]]; for (let k = n; k > 1;) { k = Math.floor(k / 2); out.push([n - k, n - 1]) } return out }, breaks: 'The same flood of parts, and a middle that is wrong by one somewhere in the thirty cuts.', catches: ['every-part', 'Gives the odd kilometre to the right part'] },
    { name: 'Longest trail, somewhere', size: 1000000000, make: 'random', breaks: 'A mistake that needs many cuts to show, such as the wrong side for a middle that is hit exactly.', catches: ['every-part', 'Gives the odd kilometre to the right part', 'Fills the trail up to a power of two'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ n, place: r.int(0, n - 1) }),
  worst: (n) => ({ n, place: 0 }),

  approaches: [
    {
      id: 'every-part',
      name: 'Write down every part, keep the right ones',
      time: 'O(n)', space: 'O(n)',
      cost: 'The tree has 2 · n − 1 parts, and each is made and looked at once. The lowest full level alone has about n / 2 parts in memory.',
      idea: [
        'Begin with the whole trail as the only part of the first level. Cut each part of a level in two, and you have the next level.',
        'For each part ask whether the place lies between its two ends. If it does, write it down.',
      ],
      right: 'The levels are made by the very rule of the task, so no part is missing. On each level the parts lie side by side and do not overlap, so at most one of them contains the place. That is why the answer comes out in order, from the longest part to the shortest.',
      use: 'To see the whole tree on paper. A program that only needs the parts around one place should not build the others.',
      views: VIEWS,
      *steps({ n, place }) {
        const levels = levelsOf(n), draw = picture(n, place), out = []
        yield { at: 'begin', say: `The first level has one part: ${say([0, n - 1])}.`, vars: { found: 0 }, parts: draw(() => undefined, 1) }
        for (const [i, level] of levels.entries()) {
          const hit = level.find(([a, b]) => a <= place && place <= b), cut = level.filter(([a, b]) => a < b).length
          if (hit) out.push(hit)
          const tone = (part) => (out.some((p) => same(p, part)) ? 'good' : undefined)
          yield {
            at: ['look', ...(hit ? ['keep'] : []), ...(cut ? ['cut'] : [])],
            say: `Level ${i + 1}: ${hit ? `${level.length === 1 ? 'the only part contains' : `of ${level.length} parts only ${span(hit)} contains`} kilometre ${place}.` : `none of these ${level.length} parts contains kilometre ${place}.`} ${cut ? `${cut === 1 ? 'One part is' : `${cut} parts are`} cut in two for the next level.` : 'Nothing is left to cut.'}`,
            vars: { found: out.length }, parts: draw(tone, Math.min(levels.length, i + 2)),
          }
        }
        yield { at: 'end', say: `${levels.flat().length} parts were made, and ${out.length} of them ${out.length === 1 ? 'is' : 'are'} the answer.`, vars: { found: out.length } }
        return out
      },
      code: {
        python: `
def who_knows(n, place):
    found, level = [], [(0, n - 1)]          #@ begin
    while level:
        below = []
        for a, b in level:                   #@ look
            if a <= place <= b:              #@ look
                found.append([a, b])         #@ keep
            if a < b:
                m = (a + b) // 2             #@ cut
                below.append((a, m))         #@ cut
                below.append((m + 1, b))     #@ cut
        level = below
    return found                             #@ end
`,
        js: `
function whoKnows(n, place) {
  const found = [];
  let level = [[0, n - 1]];                              //@ begin
  while (level.length > 0) {
    const below = [];
    for (const [a, b] of level) {                        //@ look
      if (a <= place && place <= b) found.push([a, b]);  //@ look keep
      if (a < b) {
        const m = Math.floor((a + b) / 2);               //@ cut
        below.push([a, m], [m + 1, b]);                  //@ cut
      }
    }
    level = below;
  }
  return found;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> whoKnows(int n, int place) {
    List<int[]> found = new ArrayList<>(), level = new ArrayList<>();
    level.add(new int[]{0, n - 1});                                   //@ begin
    while (!level.isEmpty()) {
      List<int[]> below = new ArrayList<>();
      for (int[] part : level) {                                      //@ look
        int a = part[0], b = part[1];                                 //@ look
        if (a <= place && place <= b) found.add(part);                //@ look keep
        if (a < b) {
          int m = (a + b) / 2;                                        //@ cut
          below.add(new int[]{a, m});                                 //@ cut
          below.add(new int[]{m + 1, b});                             //@ cut
        }
      }
      level = below;
    }
    return found;                                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> whoKnows(int n, int place) {
  vector<vector<int>> found, level = {{0, n - 1}};              //@ begin
  while (!level.empty()) {
    vector<vector<int>> below;
    for (const vector<int>& part : level) {                     //@ look
      int a = part[0], b = part[1];                             //@ look
      if (a <= place && place <= b) found.push_back(part);      //@ look keep
      if (a < b) {
        int m = (a + b) / 2;                                    //@ cut
        below.push_back({a, m});                                //@ cut
        below.push_back({m + 1, b});                            //@ cut
      }
    }
    level = below;
  }
  return found;                                                 //@ end
}
`,
      },
    },
    {
      id: 'only-one-side',
      name: 'Go down on the side of the place',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each step halves the part. From a billion kilometres to a single one that takes 30 steps, and besides the answer two numbers are in memory.',
      idea: [
        'Whoever has the whole trail knows the place, that is sure. Below her it is known on one side only: left if the place is not larger than the middle `m`, right if it is.',
        'The other side can be dropped with everything below it, nobody there is concerned. So keep the one side, write it down, and do the same again until one kilometre is left.',
      ],
      right: 'Everybody below a ranger has a piece of her part. So if her part misses the place, all parts below miss it as well, and leaving them out loses nothing. The side that is kept contains the place each time, so every part written down belongs to the answer, and the last one is the place itself.',
      use: 'Always. When one value of a list changes, a segment tree walks exactly this way and corrects each node on it.',
      views: VIEWS,
      *steps({ n, place }) {
        const draw = picture(n, place), out = [[0, n - 1]], gone = []
        const tone = (next) => (part) => (next && same(next, part) ? 'now' : out.some((p) => same(p, part)) ? 'good' : gone.some((g) => inside(part, g)) ? 'gone' : undefined)
        let a = 0, b = n - 1
        yield { at: 'begin', say: `The ranger of the whole trail has to know in any case. Write down ${span([a, b])}.`, vars: { a, b }, parts: draw(tone([a, b])) }
        while (a < b) {
          const m = (a + b) >> 1, left = place <= m, other = left ? [m + 1, b] : [a, m], from = [a, b]
          if (left) b = m
          else a = m + 1
          gone.push(other)
          out.push([a, b])
          yield {
            at: ['middle', left ? 'left' : 'right', 'write'],
            say: `The middle of ${span(from)} is ${m}. ${place} ${left ? 'is not larger, so go left' : 'is larger, so go right'}: ${say([a, b])}. ${big(say(other))} ${other[0] === other[1] ? 'is' : 'are'} out.`,
            vars: { a, b, m }, parts: draw(tone([a, b])),
          }
        }
        yield { at: 'end', say: `One kilometre is left, and it is the place. ${out.length === 1 ? 'One ranger knows' : `${out.length} rangers know`} about the tree now.`, vars: { a, b }, parts: draw(tone()) }
        return out
      },
      code: {
        python: `
def who_knows(n, place):
    a, b = 0, n - 1              #@ begin
    found = [[a, b]]             #@ begin
    while a < b:
        m = (a + b) // 2         #@ middle
        if place <= m:           #@ middle
            b = m                #@ left
        else:
            a = m + 1            #@ right
        found.append([a, b])     #@ write
    return found                 #@ end
`,
        js: `
function whoKnows(n, place) {
  let a = 0, b = n - 1;                 //@ begin
  const found = [[a, b]];               //@ begin
  while (a < b) {
    const m = Math.floor((a + b) / 2);  //@ middle
    if (place <= m) b = m;              //@ middle left
    else a = m + 1;                     //@ right
    found.push([a, b]);                 //@ write
  }
  return found;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> whoKnows(int n, int place) {
    int a = 0, b = n - 1;                //@ begin
    List<int[]> found = new ArrayList<>();
    found.add(new int[]{a, b});          //@ begin
    while (a < b) {
      int m = (a + b) / 2;               //@ middle
      if (place <= m) b = m;             //@ middle left
      else a = m + 1;                    //@ right
      found.add(new int[]{a, b});        //@ write
    }
    return found;                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> whoKnows(int n, int place) {
  int a = 0, b = n - 1;                  //@ begin
  vector<vector<int>> found = {{a, b}};  //@ begin
  while (a < b) {
    int m = (a + b) / 2;                 //@ middle
    if (place <= m) b = m;               //@ middle left
    else a = m + 1;                      //@ right
    found.push_back({a, b});             //@ write
  }
  return found;                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives the odd kilometre to the right part',
      js: `
function whoKnows(n, place) {
  let a = 0, b = n - 1;
  const found = [[a, b]];
  while (a < b) {
    const middle = a + Math.floor((b - a + 1) / 2);
    if (place < middle) b = middle - 1;
    else a = middle;
    found.push([a, b]);
  }
  return found;
}
`,
    },
    {
      name: 'Sends the middle itself to the right',
      js: `
function whoKnows(n, place) {
  let a = 0, b = n - 1;
  const found = [[a, b]];
  while (a < b) {
    const m = Math.floor((a + b) / 2);
    if (place < m) b = m;
    else a = m + 1;
    found.push([a, b]);
  }
  return found;
}
`,
    },
    {
      name: 'Stops one level too early',
      js: `
function whoKnows(n, place) {
  let a = 0, b = n - 1;
  const found = [[a, b]];
  while (b - a > 1) {
    const m = Math.floor((a + b) / 2);
    if (place <= m) b = m;
    else a = m + 1;
    found.push([a, b]);
  }
  return found;
}
`,
    },
    {
      name: 'Ends when the middle is the place',
      js: `
function whoKnows(n, place) {
  let a = 0, b = n - 1;
  const found = [[a, b]];
  while (a < b) {
    const m = Math.floor((a + b) / 2);
    if (m === place) a = b = m;
    else if (place < m) b = m;
    else a = m + 1;
    found.push([a, b]);
  }
  return found;
}
`,
    },
    {
      name: 'Fills the trail up to a power of two',
      js: `
function whoKnows(n, place) {
  let size = 1;
  while (size < n) size *= 2;
  let a = 0, b = size - 1;
  const found = [[a, b]];
  while (a < b) {
    const m = Math.floor((a + b) / 2);
    if (place <= m) b = m;
    else a = m + 1;
    found.push([a, b]);
  }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Rounding the middle up', text: 'With an even number of kilometres nobody notices, with an odd one the two parts change their sizes. Everything below is then cut in other places. The rule “middle rounded down, and the middle itself goes left” has to be the same wherever the tree is used.', wrong: 'Gives the odd kilometre to the right part', shows: { n: 3, place: 1 } },
    { title: 'Mixing up the number of places and the last place', text: 'A list of n places ends at n − 1. If the root gets 0 to n, there is one place too many, and the middle of many parts moves by one.' },
    { title: 'Ending when the middle is hit', text: 'A binary search may stop there, because it looks for one place. Here all parts on the way are wanted, and a part that is cut exactly behind the place still has shorter ones below it.', wrong: 'Ends when the middle is the place', shows: { n: 7, place: 3 } },
    { title: 'Ending the loop at two kilometres', text: 'A part of two is still shared by two rangers with one kilometre each. Go on while `a` is smaller than `b`, and the last part written down has equal ends.', wrong: 'Stops one level too early', shows: { n: 6, place: 1 } },
    { title: 'Expecting a power of two', text: 'Some segment trees fill the list up to 8, 16 or 32 places. That is a fine way to store them, but it gives another tree. Here the parts are those of the real trail.', wrong: 'Fills the trail up to a power of two', shows: { n: 5, place: 3 } },
  ],
  questions: [
    { q: 'How many nodes of a segment tree contain one place?', a: 'One on each level down to its leaf. That is at most log₂ n, rounded up, plus 1: four for eight places, 21 for a million and 31 for a billion.' },
    { q: 'Why does that matter for changes?', a: 'A node stores something about all its places, such as their sum. If one value changes, just the nodes that contain it are out of date. So one change costs about as many steps as there are levels.' },
    { q: 'Which numbers would these nodes have in a list?', a: 'If the root is number 1 and the children of node i are 2 · i and 2 · i + 1, start at 1 and go to 2 · i for left and 2 · i + 1 for right. For kilometre 6 of ten that gives 1, 3, 6, 12 and 25.' },
    { q: 'Can the two halves have very different sizes?', a: 'No. The parts of one level differ by one kilometre at most. So all ways from the root to a leaf have the same number of steps, or one more.' },
  ],
  related: ['parts-of-a-segment-tree-for-a-range', 'winner-after-one-change', 'build-a-segment-tree'],
}
