const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const bushes = (a, b) => (a === b ? `bush ${a}` : `bushes ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const BARS = { type: 'row', bars: true, label: 'height of each bush' }
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const quarter = (n) => Math.max(1, n >> 2)
// Heights of the shears that sink from 1,000 to 1 while the rounds go on
const sinking = (i, count) => 1000 - Math.floor((i * 1000) / count)

// Known answers when every round goes along the whole row: what counts is the lowest cut so far.
function wholeRow({ heights, cuts }) {
  const at = Array(1001).fill(0), sums = [0]
  for (const h of heights) at[h]++
  for (let lid = 1, higher = heights.length; lid <= 1000; lid++) { higher -= at[lid - 1]; sums.push(sums[lid - 1] + higher) }
  let lowest = 1000
  return cuts.map(([, , height]) => sums[lowest = Math.min(lowest, height)])
}

// The tree of the last approach with one thing changed, for the wrong answers
const tree = ({ fits = 'second[i] < lid', hand = 'if (top[child] > top[i]) press(child, top[i]);', many = '(top[a] === top[i] ? many[a] : 0) + (top[b] === top[i] ? many[b] : 0)', second = 'Math.max(top[a] === top[i] ? second[a] : top[a], top[b] === top[i] ? second[b] : top[b])' }) => `
function heightsAfterCuts(heights, cuts) {
  let size = 1;
  while (size < heights.length) size *= 2;
  const top = Array(2 * size).fill(0), second = Array(2 * size).fill(-1), many = Array(2 * size).fill(1), total = Array(2 * size).fill(0);
  heights.forEach((h, i) => { top[size + i] = total[size + i] = h; });
  const join = (i) => {
    const a = 2 * i, b = a + 1;
    top[i] = Math.max(top[a], top[b]);
    many[i] = ${many};
    second[i] = ${second};
    total[i] = total[a] + total[b];
  };
  const press = (i, lid) => {
    if (i >= size || ${fits}) { total[i] -= many[i] * (top[i] - lid); top[i] = lid; return; }
    for (const child of [2 * i, 2 * i + 1]) if (top[child] > lid) press(child, lid);
    join(i);
  };
  const cut = (i, left, right, first, last, height) => {
    if (last < left || right < first) return 0;
    if (first <= left && right <= last) { if (top[i] > height) press(i, height); return total[i]; }
    for (const child of [2 * i, 2 * i + 1]) { ${hand} }
    const middle = (left + right) >> 1;
    const rest = cut(2 * i, left, middle, first, last, height) + cut(2 * i + 1, middle + 1, right, first, last, height);
    join(i);
    return rest;
  };
  for (let i = size - 1; i > 0; i--) join(i);
  return cuts.map(([first, last, height]) => cut(1, 0, size - 1, first, last, height));
}
`

export default {
  rank: 28025,
  title: 'Keep the largest at most x and ask for the sum',
  known: ['segment tree beats', 'chmin and range sum'],
  also: ['range chmin range sum', 'ji driver segmentation', 'cap values in a range', 'limit values of a range from above'],
  level: 'very hard',
  sections: ['offline-methods'],
  parts: { 'range-queries': 'range-updates' },
  tags: ['segment tree', 'counting', 'maths'],
  topics: ['segment-trees'],
  about: 'Shears pass over a stretch of bushes and cut what stands higher than they are held. How much height is left after each round?',

  task: [
    'A gardener trims a long row of bushes. `heights[i]` is the height of bush `i` in centimetres, counted from 0. Each entry `[first, last, height]` of `cuts` is one round: she walks from bush `first` to bush `last`, both included, and holds the shears at `height`. A bush that is higher is cut down to `height`. A lower one stays as it is.',
    'The rounds come one after the other, and nothing grows back in between.',
    'Return for each round the sum of the heights of the bushes `first` to `last` right after it.',
  ],
  call: {
    name: 'heightsAfterCuts',
    takes: {
      heights: { type: 'int[]', label: 'Height of each bush', min: 1, max: 1000, least: 1, upTo: 200000, most: 8 },
      cuts: { type: 'int[][]', label: 'Rounds (first, last, height)', min: 0, max: 199999, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[]',
    valid({ heights, cuts }) {
      for (const cut of cuts) {
        if (cut.length !== 3) return 'A round has three numbers: the first bush, the last bush and the height.'
        if (cut[0] > cut[1]) return 'The first bush of a round comes before the last one, or is the same.'
        if (cut[1] >= heights.length) return `The bushes go from 0 to ${heights.length - 1}.`
        if (cut[2] < 1 || cut[2] > 1000) return 'The shears are held between 1 and 1,000 cm.'
      }
      return undefined
    },
  },
  time: 2500,
  examples: [
    { in: { heights: [7, 3, 9, 5, 9, 6, 2, 7], cuts: [[0, 7, 8], [2, 5, 4], [0, 7, 6], [1, 3, 9]] }, out: [46, 16, 33, 11], why: 'The first round takes 1 off each of the two bushes with 9. In the second round 8, 5, 8 and 6 all become 4. In the third one the two bushes with 7 become 6. The last round cuts nothing: 3, 4 and 4 are left there.' },
    { in: { heights: [4, 4, 4], cuts: [[0, 1, 2], [1, 2, 3]] }, out: [4, 5], why: 'Bush 1 is 2 high after the first round. It stays so when the shears pass at 3.' },
    { in: { heights: [5], cuts: [[0, 0, 7], [0, 0, 3]] }, out: [5, 3], why: 'At 7 the shears pass over the bush without touching it.' },
  ],
  limits: [
    { is: '1 to 200,000 bushes and 1 to 50,000 rounds', so: 'If each round goes along the whole row, looking at every bush takes 10 billion steps.' },
    { is: 'Heights from 1 to 1,000, for bushes and shears', so: 'A sum is at most 200 million and fits into 32 bits.' },
  ],
  hints: [
    'Cut the row into parts that know their sum and their highest bush. If the shears are held above the highest one, a part is done at once. What would you have to know to be done quickly in other cases too?',
    'Say only the highest bushes of a part are touched. If you know how many there are, the new sum is one multiplication. Which further number tells you that no other bush is touched?',
    'If the second largest height is touched as well, go into both halves of the part. That sounds slow. Count how many different heights the part has before such a visit and after it.',
  ],
  asks: {
    views: { bars: BARS },
    *steps({ heights, cuts }) {
      const now = [...heights], out = []
      const draw = (say, tone = {}, vars = {}, span) => ({ say, vars, bars: { cells: [...now], tone, span: span ? { round: span } : {} } })
      yield draw('Eight bushes of different heights.')
      const say = [
        'Round 1 goes along the whole row at 8. Only the two bushes with 9 are higher. The sum is 46 now.',
        'Round 2 goes from bush 2 to bush 5 at 4. All four are higher, so 4 times 4 are left, which makes 16.',
        'Round 3, the whole row at 6. Bushes 0 and 7 lose 1. The low ones in the middle stay low: 33.',
        'Round 4, bushes 1 to 3 at 9. Nothing is that high. 3 + 4 + 4 = 11.',
      ]
      for (const [k, [first, last, height]] of cuts.entries()) {
        const cut = range(first, last + 1).filter((i) => now[i] > height)
        for (const i of cut) now[i] = height
        out.push(sumOf(now.slice(first, last + 1)))
        yield draw(say[k], { now: cut, good: k === 3 ? range(first, last + 1) : [] }, { answer: out[k] }, [first, last])
      }
    },
  },
  hidden: [
    { name: 'One bush', in: { heights: [1000], cuts: [[0, 0, 1000], [0, 0, 1]] }, breaks: 'A tree that needs two halves. Here the whole row is one bush, first as high as the shears, then far above them.', catches: ['Adds up before it cuts'] },
    { name: 'Shears above everything', in: { heights: [4, 9, 2], cuts: [[0, 2, 1000], [0, 2, 5]] }, breaks: 'Giving every bush of the stretch the height of the shears. Only the 9 is ever touched here.', catches: ['Gives all bushes the height of the shears'] },
    { name: 'More than the highest one is cut', in: { heights: [7, 5, 5, 3], cuts: [[0, 3, 5], [0, 3, 4]] }, breaks: 'Cutting only the highest bush of a part. In the second round three bushes stand at 5, and the old count still says one.', catches: ['Cuts only the largest height of a part'] },
    { name: 'The whole row, then the middle', in: { heights: [5, 9, 4, 9], cuts: [[0, 3, 6], [1, 2, 9]] }, breaks: 'Noting a cut for the whole row and not telling the halves. The next round asks only for bushes 1 and 2.', catches: ['Does not hand a cut down'] },
    { name: 'A low half below a cut', in: { heights: [9, 9, 2, 3], cuts: [[0, 3, 5], [2, 3, 9]] }, breaks: 'Handing the cut at 5 down to a half whose bushes are all lower. They would grow to 5.', catches: ['Hands a cut down to lower bushes too'] },
    { name: 'The highest on both sides', in: { heights: [6, 1, 6, 2], cuts: [[0, 3, 4], [0, 1, 3]] }, breaks: 'Counting how often the largest stands in one half only. Both halves have a 6, so 4 cm fall and not 2.', catches: ['Counts the highest of one half only'] },
    { name: 'One half far above the other', in: { heights: [9, 7, 3, 1], cuts: [[0, 3, 5]] }, breaks: 'Taking the largest of the lower half as the second largest, whatever the higher half has. The 7 is above the shears as well.', catches: ['Forgets the second largest of the higher half'] },
    { name: 'Higher shears the second time', in: { heights: [8, 8, 8, 8, 8], cuts: [[0, 4, 3], [0, 4, 6], [4, 4, 3]] }, breaks: 'Letting a later round replace an earlier one. Nothing grows back, so 3 stays 3 when the shears pass at 6.', catches: ['Gives all bushes the height of the shears'] },
    { name: 'Three thousand bushes, by chance', size: 3000, make: 'random', breaks: 'Any slip in the numbers a part keeps. 750 rounds over stretches of every length.', catches: ['Forgets the second largest of the higher half', 'Does not hand a cut down', 'Does not cut the last bush'] },
    { name: 'Largest size, always the whole row', size: 200000, make: (r, n) => ({ heights: r.ints(n, 1, 1000), cuts: r.list(quarter(n), (i) => [0, n - 1, sinking(i, quarter(n))]) }), want: wholeRow, breaks: 'Looking at all 200,000 bushes in each of the 50,000 rounds.', catches: ['each-bush: python, js, cpp'], near: ['each-bush: java'] },
    { name: 'Largest size, nearly the whole row', size: 200000, make: (r, n) => ({ heights: r.ints(n, 1, 1000), cuts: r.list(quarter(n), (i) => [r.int(1, quarter(n)), n - 2, sinking(i, quarter(n))]) }), breaks: 'Going along the stretch bush by bush. The shears sink slowly, and each round still cuts a little.', catches: ['each-bush: python, js'], near: ['each-bush: java, cpp'] },
    { name: 'Largest size, shears that sink', size: 200000, make: (r, n) => ({ heights: r.ints(n, 1, 1000), cuts: r.list(quarter(n), (i) => [...[r.int(0, n - 1), r.int(0, n - 1)].sort((a, b) => a - b), sinking(i, quarter(n))]) }), breaks: 'A tree that goes down to each higher bush. This is the input on which the parts are opened most often.', catches: ['each-bush: python'], near: ['each-bush: js, java, cpp'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going along 67,000 bushes on average in each round.', catches: ['each-bush: python'], near: ['each-bush: js, java, cpp'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), top = n ? 1000 : 9
    return { heights: r.ints(size, 1, top), cuts: r.list(n ? quarter(n) : r.int(1, 5), () => [...[r.int(0, size - 1), r.int(0, size - 1)].sort((a, b) => a - b), r.int(1, top)]) }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => ((i * 7919) % 1000) + 1), cuts: range(0, quarter(n)).map((i) => [0, n - 1, sinking(i, quarter(n))]) }),

  approaches: [
    {
      id: 'each-bush',
      name: 'Pass over the bushes one by one',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q rounds. A round looks at every bush of its stretch, and that can be all n of them each time.',
      idea: 'Do what the gardener does. Go from the first bush of the round to the last, lower each one that is higher than the shears, and add up what is left.',
      right: 'After a round each bush of the stretch has the smaller one of its old height and the height of the shears. The list always holds the heights of this moment, so the sum is the one asked for.',
      use: 'For short rows or a few rounds. Nothing has to be built first.',
      views: { bars: BARS },
      *steps({ heights: start, cuts }) {
        const heights = [...start], out = []
        const draw = (at, say, vars, tone, span) => ({ at, say, vars, bars: { cells: [...heights], tone, span: span ? { round: span } : {} } })
        yield draw('copy', `The heights now: ${sumOf(heights)} cm in the whole row.`, {}, {})
        for (const [first, last, height] of cuts) {
          const cut = range(first, last + 1).filter((i) => heights[i] > height)
          for (const i of cut) heights[i] = height
          out.push(sumOf(heights.slice(first, last + 1)))
          yield draw(cut.length ? ['walk', 'lower', 'add', 'note'] : ['walk', 'add', 'note'], `${big(bushes(first, last))} at ${height}: ${cut.length ? `${cut.length === last - first + 1 ? (cut.length === 1 ? 'it is' : 'all are') : cut.length === 1 ? 'one is' : `${cut.length} are`} cut` : 'nothing is cut'}. What is left adds up to ${out.at(-1)}.`, { left: out.at(-1) }, { now: cut, good: range(first, last + 1).filter((i) => !cut.includes(i)) }, [first, last])
        }
        return out
      },
      code: {
        python: `
def heights_after_cuts(heights, cuts):
    now = list(heights)                       #@ copy
    answer = []
    for first, last, height in cuts:
        left = 0
        for i in range(first, last + 1):      #@ walk
            if now[i] > height:
                now[i] = height               #@ lower
            left += now[i]                    #@ add
        answer.append(left)                   #@ note
    return answer
`,
        js: `
function heightsAfterCuts(heights, cuts) {
  const now = [...heights];                   //@ copy
  return cuts.map(([first, last, height]) => {
    let left = 0;
    for (let i = first; i <= last; i++) {     //@ walk
      if (now[i] > height) now[i] = height;   //@ lower
      left += now[i];                         //@ add
    }
    return left;                              //@ note
  });
}
`,
        java: `
class Solution {
  static int[] heightsAfterCuts(int[] heights, int[][] cuts) {
    int[] now = heights.clone();              //@ copy
    int[] answer = new int[cuts.length];
    for (int k = 0; k < cuts.length; k++) {
      int height = cuts[k][2], left = 0;
      for (int i = cuts[k][0]; i <= cuts[k][1]; i++) {  //@ walk
        if (now[i] > height) now[i] = height; //@ lower
        left += now[i];                       //@ add
      }
      answer[k] = left;                       //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> heightsAfterCuts(const vector<int>& heights, const vector<vector<int>>& cuts) {
  vector<int> now = heights, answer;          //@ copy
  for (const vector<int>& cut : cuts) {
    int height = cut[2], left = 0;
    for (int i = cut[0]; i <= cut[1]; i++) {  //@ walk
      if (now[i] > height) now[i] = height;   //@ lower
      left += now[i];                         //@ add
    }
    answer.push_back(left);                   //@ note
  }
  return answer;
}
`,
      },
    },
    {
      id: 'two-largest',
      name: 'Know the two largest heights of each part',
      time: 'O((n + q) log n)', space: 'O(n)',
      growth: false,
      cost: 'For q rounds. Besides the usual parts at the two ends of a stretch, a part is opened only if that makes two of its heights equal. There are fewer than n · log n such pairs at the start, and a round adds at most two on each level.',
      idea: [
        'Build a tree over the row. Each part keeps four numbers: its largest height, how often it stands there, the second largest height, and the sum.',
        'A round meets a part that lies inside its stretch. If the largest height is not above the shears, nothing happens. If the shears are above the second largest, only the largest ones are cut: take the difference off the sum, once for each of them, and write the new largest height down. The bushes below do not hear of it yet.',
        'If the second largest is not below the shears, one multiplication does not do, for more bushes end at the height of the shears than the count says. Press both halves the same way, then join them again.',
        'A stretch that ends inside a part needs its halves. Hand the largest height down first: a half with a larger one has missed a cut.',
      ],
      right: 'With the shears strictly between the two largest heights, the cut bushes remain the highest of the part, all of one height. So their number and the second largest stay right, and the sum falls by the same amount for each. A half that missed a cut shows it by itself: its largest height is above that of the whole part. And why it ends soon: a part that is opened has two different heights that are one afterwards.',
      use: 'When an order touches only the highest or only the lowest values of a range, and sums or counts are asked for in between.',
      views: { bars: { ...BARS, label: 'heights as they really are, not stored' }, parts: { type: 'tree', label: 'largest, how often / second largest' } },
      *steps({ heights: start, cuts }) {
        const real = [...start], n = real.length, out = []
        let size = 1
        while (size < n) size *= 2
        const top = Array(2 * size).fill(0), second = Array(2 * size).fill(-1), many = Array(2 * size).fill(1), total = Array(2 * size).fill(0)
        real.forEach((h, i) => { top[size + i] = total[size + i] = h })
        const join = (i) => {
          const a = 2 * i, b = a + 1
          top[i] = Math.max(top[a], top[b])
          many[i] = (top[a] === top[i] ? many[a] : 0) + (top[b] === top[i] ? many[b] : 0)
          second[i] = Math.max(top[a] === top[i] ? second[a] : top[a], top[b] === top[i] ? second[b] : top[b])
          total[i] = total[a] + total[b]
        }
        const wide = (i) => size >> (31 - Math.clz32(i)), first = (i) => i * wide(i) - size, last = (i) => Math.min(n, first(i) + wide(i)) - 1, there = (i) => first(i) < n, name = (i) => bushes(first(i), last(i))
        for (let i = size - 1; i > 0; i--) join(i)
        let span
        const draw = (at, say, vars = {}, tone = {}, cells = {}) => ({
          at, say, vars,
          bars: { cells: [...real], tone: cells, span: span ? { round: span } : {} },
          parts: { cells: range(1, 2 * size).map((i) => (there(i) ? top[i] : null)), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter(there).map((i) => i - 1)])), notes: Object.fromEntries(range(1, size).filter(there).map((i) => [i - 1, `${many[i]}×${second[i] > 0 ? ` / ${second[i]}` : ''}`])) },
        })
        yield draw('build', size === 1 ? `One bush is the whole tree: ${top[1]} high.` : `Each part knows its largest height, how often it is there, the second largest and its sum. The whole row: ${top[1]}, ${many[1] === 1 ? 'once' : many[1] === 2 ? 'twice' : `${many[1]} times`}${second[1] > 0 ? `, then ${second[1]}` : ''}. Its sum is ${total[1]}.`)
        function* press(i, lid) {
          if (second[i] < lid) {
            const before = top[i], fell = many[i] * (before - lid)
            total[i] -= fell
            top[i] = lid
            yield draw('fits', `${big(name(i))}: ${i >= size ? `${before} becomes ${lid}.` : `only the largest height, ${before}, is above ${lid}${second[i] > 0 ? `, the next is ${second[i]}` : ''}. ${many[i]} · ${before - lid} = ${fell} off the sum, ${total[i]} ${total[i] === 1 ? 'is' : 'are'} left.`}`, {}, { now: [i] })
            return
          }
          yield draw('deeper', `${big(name(i))}: the second largest, ${second[i]}, is not below ${lid} either. Press both halves.`, {}, { pair: [i], now: [2 * i, 2 * i + 1].filter((c) => top[c] > lid) })
          for (const child of [2 * i, 2 * i + 1]) if (top[child] > lid) yield* press(child, lid)
          join(i)
        }
        const taken = []
        function* cut(i, a, b, height) {
          if (a <= first(i) && last(i) <= b) {
            taken.push(i)
            if (top[i] > height) yield* press(i, height)
            else yield draw('covered', `${big(name(i))}: ${first(i) === last(i) ? `${top[i]} high` : `the largest is ${top[i]}`}, not above ${height}. Nothing to cut, the sum is ${total[i]}.`, {}, { good: [i] })
            return total[i]
          }
          const behind = [2 * i, 2 * i + 1].filter((c) => top[c] > top[i])
          if (behind.length) {
            const before = top[behind[0]]
            for (const c of behind) { total[c] -= many[c] * (top[c] - top[i]); top[c] = top[i] }
            yield draw(['open', 'fits'], `${big(name(i))} ${i >= size / 2 && last(i) === first(i) ? 'was' : 'were'} cut at ${top[i]}, and ${behind.length === 2 ? 'the two halves have' : `${name(behind[0])} ${first(behind[0]) === last(behind[0]) ? 'has' : 'have'}`} not heard of it. Hand it down first: ${before} becomes ${top[i]} there.`, {}, { pair: [i], now: behind })
          }
          let rest = 0
          if (a <= last(2 * i)) rest += yield* cut(2 * i, a, b, height)
          if (b > last(2 * i)) rest += yield* cut(2 * i + 1, a, b, height)
          join(i)
          return rest
        }
        for (const [a, b, height] of cuts) {
          span = [a, b]
          const now = range(a, b + 1).filter((i) => real[i] > height)
          for (const i of now) real[i] = height
          yield draw(a === 0 && b >= size - 1 ? 'call' : ['call', 'open'], `The shears pass over ${bushes(a, b)} at ${height}.${a === 0 && b >= size - 1 ? '' : ' Go down to the parts that lie inside.'}`, {}, {}, { now })
          taken.length = 0
          out.push(yield* cut(1, a, b, height))
          yield draw('note', `${taken.length === 1 ? `The sum of ${name(taken[0])} is the answer` : `${taken.length} parts together, ${taken.map((i) => total[i]).join(' + ')}`}: ${out.at(-1)}.`, {}, { good: [...taken] })
        }
        return out
      },
      code: {
        python: `
def joined(a, b):
    top, second, many, total = a
    top2, second2, many2, total2 = b
    if top > top2:
        return top, second if second > top2 else top2, many, total + total2
    if top < top2:
        return top2, second2 if second2 > top else top, many2, total + total2
    return top, second if second > second2 else second2, many + many2, total + total2

def heights_after_cuts(heights, cuts):
    size = 1
    while size < len(heights):
        size *= 2
    # a part: largest height, second largest, how often the largest, sum
    part = [(0, -1, 1, 0)] * size + [(h, -1, 1, h) for h in heights]
    part += [(0, -1, 1, 0)] * (2 * size - len(part))
    for i in range(size - 1, 0, -1):                              #@ build
        part[i] = joined(part[2 * i], part[2 * i + 1])            #@ build

    def press(i, lid):
        top, second, many, total = part[i]
        if second < lid:                                          #@ fits
            part[i] = lid, second, many, total - many * (top - lid)  #@ fits
            return                                                #@ fits
        for child in (2 * i, 2 * i + 1):                          #@ deeper
            if part[child][0] > lid:                              #@ deeper
                press(child, lid)                                 #@ deeper
        part[i] = joined(part[2 * i], part[2 * i + 1])

    def cut(i, left, right, first, last, height):
        if first <= left and right <= last:                       #@ covered
            if part[i][0] > height:                               #@ covered
                press(i, height)
            return part[i][3]
        for child in (2 * i, 2 * i + 1):                          #@ open
            if part[child][0] > part[i][0]:                       #@ open
                press(child, part[i][0])
        middle, rest = (left + right) // 2, 0                     #@ open
        if first <= middle:                                       #@ open
            rest += cut(2 * i, left, middle, first, last, height)
        if last > middle:                                         #@ open
            rest += cut(2 * i + 1, middle + 1, right, first, last, height)
        part[i] = joined(part[2 * i], part[2 * i + 1])
        return rest

    answer = []
    for first, last, height in cuts:                              #@ call
        answer.append(cut(1, 0, size - 1, first, last, height))   #@ note
    return answer
`,
        js: `
function heightsAfterCuts(heights, cuts) {
  let size = 1;
  while (size < heights.length) size *= 2;
  const top = new Array(2 * size).fill(0), total = new Array(2 * size).fill(0);
  const second = new Array(2 * size).fill(-1), many = new Array(2 * size).fill(1);
  heights.forEach((h, i) => { top[size + i] = total[size + i] = h; });

  const join = (i) => {
    const a = 2 * i, b = a + 1;
    top[i] = Math.max(top[a], top[b]);
    many[i] = (top[a] === top[i] ? many[a] : 0) + (top[b] === top[i] ? many[b] : 0);
    second[i] = Math.max(top[a] === top[i] ? second[a] : top[a],
      top[b] === top[i] ? second[b] : top[b]);
    total[i] = total[a] + total[b];
  };
  const press = (i, lid) => {
    if (second[i] < lid) {                                        //@ fits
      total[i] -= many[i] * (top[i] - lid);                       //@ fits
      top[i] = lid;                                               //@ fits
      return;                                                     //@ fits
    }
    if (top[2 * i] > lid) press(2 * i, lid);                      //@ deeper
    if (top[2 * i + 1] > lid) press(2 * i + 1, lid);              //@ deeper
    join(i);
  };
  const cut = (i, left, right, first, last, height) => {
    if (first <= left && right <= last) {                         //@ covered
      if (top[i] > height) press(i, height);                      //@ covered
      return total[i];
    }
    if (top[2 * i] > top[i]) press(2 * i, top[i]);                //@ open
    if (top[2 * i + 1] > top[i]) press(2 * i + 1, top[i]);        //@ open
    const middle = (left + right) >> 1;                           //@ open
    let rest = 0;                                                 //@ open
    if (first <= middle) rest += cut(2 * i, left, middle, first, last, height);
    if (last > middle) rest += cut(2 * i + 1, middle + 1, right, first, last, height);
    join(i);
    return rest;
  };

  for (let i = size - 1; i > 0; i--) join(i);                     //@ build
  return cuts.map(([first, last, height]) =>                      //@ call
    cut(1, 0, size - 1, first, last, height));                    //@ note
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] top, second, many, total;

  static void join(int i) {
    int a = 2 * i, b = a + 1;
    top[i] = Math.max(top[a], top[b]);
    many[i] = (top[a] == top[i] ? many[a] : 0) + (top[b] == top[i] ? many[b] : 0);
    second[i] = Math.max(top[a] == top[i] ? second[a] : top[a],
      top[b] == top[i] ? second[b] : top[b]);
    total[i] = total[a] + total[b];
  }

  static void press(int i, int lid) {
    if (second[i] < lid) {                                        //@ fits
      total[i] -= many[i] * (top[i] - lid);                       //@ fits
      top[i] = lid;                                               //@ fits
      return;                                                     //@ fits
    }
    if (top[2 * i] > lid) press(2 * i, lid);                      //@ deeper
    if (top[2 * i + 1] > lid) press(2 * i + 1, lid);              //@ deeper
    join(i);
  }

  static int cut(int i, int left, int right, int first, int last, int height) {
    if (first <= left && right <= last) {                         //@ covered
      if (top[i] > height) press(i, height);                      //@ covered
      return total[i];
    }
    if (top[2 * i] > top[i]) press(2 * i, top[i]);                //@ open
    if (top[2 * i + 1] > top[i]) press(2 * i + 1, top[i]);        //@ open
    int middle = (left + right) / 2, rest = 0;                    //@ open
    if (first <= middle) rest += cut(2 * i, left, middle, first, last, height);
    if (last > middle) rest += cut(2 * i + 1, middle + 1, right, first, last, height);
    join(i);
    return rest;
  }

  static int[] heightsAfterCuts(int[] heights, int[][] cuts) {
    int size = 1;
    while (size < heights.length) size *= 2;
    top = new int[2 * size];
    System.arraycopy(heights, 0, top, size, heights.length);
    total = top.clone();
    second = new int[2 * size];
    many = new int[2 * size];
    Arrays.fill(second, -1);
    Arrays.fill(many, 1);
    for (int i = size - 1; i > 0; i--) join(i);                   //@ build
    int[] answer = new int[cuts.length];
    for (int k = 0; k < cuts.length; k++) {                       //@ call
      answer[k] = cut(1, 0, size - 1, cuts[k][0], cuts[k][1], cuts[k][2]);  //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Part { int top = 0, second = -1, many = 1, total = 0; };
static vector<Part> part;

static void join(int i) {
  const Part &a = part[2 * i], &b = part[2 * i + 1];
  int top = max(a.top, b.top);
  part[i].top = top;
  part[i].many = (a.top == top ? a.many : 0) + (b.top == top ? b.many : 0);
  part[i].second = max(a.top == top ? a.second : a.top, b.top == top ? b.second : b.top);
  part[i].total = a.total + b.total;
}

static void press(int i, int lid) {
  Part& p = part[i];
  if (p.second < lid) {                                           //@ fits
    p.total -= p.many * (p.top - lid);                            //@ fits
    p.top = lid;                                                  //@ fits
    return;                                                       //@ fits
  }
  if (part[2 * i].top > lid) press(2 * i, lid);                   //@ deeper
  if (part[2 * i + 1].top > lid) press(2 * i + 1, lid);           //@ deeper
  join(i);
}

static int cut(int i, int left, int right, int first, int last, int height) {
  if (first <= left && right <= last) {                           //@ covered
    if (part[i].top > height) press(i, height);                   //@ covered
    return part[i].total;
  }
  if (part[2 * i].top > part[i].top) press(2 * i, part[i].top);   //@ open
  if (part[2 * i + 1].top > part[i].top) press(2 * i + 1, part[i].top);  //@ open
  int middle = (left + right) / 2, rest = 0;                      //@ open
  if (first <= middle) rest += cut(2 * i, left, middle, first, last, height);
  if (last > middle) rest += cut(2 * i + 1, middle + 1, right, first, last, height);
  join(i);
  return rest;
}

vector<int> heightsAfterCuts(const vector<int>& heights, const vector<vector<int>>& cuts) {
  int n = heights.size(), size = 1;
  while (size < n) size *= 2;
  part.assign(2 * size, Part());
  for (int i = 0; i < n; i++) part[size + i].top = part[size + i].total = heights[i];
  for (int i = size - 1; i > 0; i--) join(i);                     //@ build
  vector<int> answer;
  for (const vector<int>& c : cuts) {                             //@ call
    answer.push_back(cut(1, 0, size - 1, c[0], c[1], c[2]));      //@ note
  }
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives all bushes the height of the shears',
      js: `
function heightsAfterCuts(heights, cuts) {
  const now = [...heights];
  return cuts.map(([first, last, height]) => {
    for (let i = first; i <= last; i++) now[i] = height;
    return (last - first + 1) * height;
  });
}
`,
    },
    {
      name: 'Does not cut the last bush',
      js: `
function heightsAfterCuts(heights, cuts) {
  const now = [...heights];
  return cuts.map(([first, last, height]) => {
    for (let i = first; i < last; i++) now[i] = Math.min(now[i], height);
    let left = 0;
    for (let i = first; i <= last; i++) left += now[i];
    return left;
  });
}
`,
    },
    {
      name: 'Adds up before it cuts',
      js: `
function heightsAfterCuts(heights, cuts) {
  const now = [...heights];
  return cuts.map(([first, last, height]) => {
    let left = 0;
    for (let i = first; i <= last; i++) { left += now[i]; now[i] = Math.min(now[i], height); }
    return left;
  });
}
`,
    },
    { name: 'Cuts only the largest height of a part', js: tree({ fits: 'top[i] > lid' }) },
    { name: 'Does not hand a cut down', js: tree({ hand: '' }) },
    { name: 'Hands a cut down to lower bushes too', js: tree({ hand: 'if (top[child] !== top[i] && second[child] < top[i]) press(child, top[i]);' }) },
    { name: 'Counts the highest of one half only', js: tree({ many: 'top[a] === top[i] ? many[a] : many[b]' }) },
    { name: 'Forgets the second largest of the higher half', js: tree({ second: 'top[a] === top[b] ? Math.max(second[a], second[b]) : Math.min(top[a], top[b])' }) },
  ],
  mistakes: [
    { title: 'Being done too early', text: 'The multiplication counts only the bushes of the largest height. If others are above the shears too, they keep their height in the sum. That is why the second largest is kept at all.', wrong: 'Cuts only the largest height of a part', shows: { heights: [6, 2, 5, 4], cuts: [[0, 3, 3]] } },
    { title: 'Joining the second largest from the wrong numbers', text: 'If one half is higher than the other, two heights can be the second largest: the largest of the lower half and the second largest of the higher one. Compare both.', wrong: 'Forgets the second largest of the higher half', shows: { heights: [2, 1, 6, 8], cuts: [[0, 3, 4]] } },
    { title: 'Handing a cut down to everybody', text: 'A half whose largest height is below that of the part has missed nothing. Without the comparison its bushes would grow to the height of an old cut.', wrong: 'Hands a cut down to lower bushes too', shows: { heights: [7, 8, 1, 2], cuts: [[0, 3, 6], [3, 3, 9]] } },
    { title: 'Keeping the cut at the top', text: 'A part that was settled with one multiplication has told nobody below. Before a round looks at only one half, the largest height has to go down.', wrong: 'Does not hand a cut down', shows: { heights: [3, 8, 2], cuts: [[0, 2, 5], [1, 1, 7]] } },
  ],
  questions: [
    { q: 'Could one cut not open the whole tree?', a: 'It could, once. If all bushes have different heights and the shears are held at 1, every part is opened. But afterwards each part has a single height, and no later round can do that again. Spread over all rounds it is a few dozen steps for each.' },
    { q: 'Why not stop only at parts where all bushes are equal?', a: 'Take a row in which every second bush is 1 high and the others 1,000. The shears come down by 1 in each round. No part ever becomes equal, so every round visits all the high bushes. With the two largest heights the root alone is enough.' },
    { q: 'And if the shears are exactly as high as the second largest?', a: 'The part is opened, so that the count stays true. Being done at once would give the right sums too: the count is too small then, but largest and second largest are equal, and any lower cut opens the part anyway.' },
    { q: 'What if bushes may grow as well, all of a stretch by the same amount?', a: 'The same tree works with a second note for what was added, one for the largest ones and one for the others. The bound that can be proven gets worse, log² n for each round, and it is hardly felt in practice.' },
    { q: 'Can the highest bush of a stretch be asked for too?', a: 'Yes, and it is the easiest question of all: each part knows its largest height already. For that alone neither the count nor the second largest would be needed.' },
    { q: 'Is there a way without a tree?', a: 'Blocks of a few hundred bushes that count how many bushes they have of each height. Each block lowers its lid at most 999 times in all. That uses that heights are small, the tree does not care.' },
  ],
  related: ['fill-a-range-with-one-value', 'add-and-multiply-whole-ranges', 'best-stretch-where-equal-values-count-once', 'add-to-a-range-ask-for-a-range'],
}
