const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const trees = (n) => (n === 1 ? '1 tree' : `${n} trees`)
const firstNotBelow = (ends, x) => { let a = 0, b = ends.length; while (a < b) { const m = (a + b) >> 1; if (ends[m] < x) a = m + 1; else b = m } return a }
const swapped = (v, [p, x]) => v.map((y, i) => (i === p ? x : y))
// Places of one longest rising row.
const rising = (v) => {
  const ends = [], before = []
  v.forEach((x, i) => { const at = firstNotBelow(ends.map((e) => v[e]), x); before[i] = at ? ends[at - 1] : -1; ends[at] = i })
  const way = []
  for (let i = ends.at(-1) ?? -1; i >= 0; i = before[i]) way.unshift(i)
  return way
}
const TABLE = ['in front', 'behind', 'without it', 'answer']
const titled = ([p, x]) => `${p}: ${x}`
// One small table for the ideas, the same in two approaches.
const tableOf = (ideas, rows, tone = {}) => ({ rows: rows.map((r) => [...r]), left: TABLE, top: ideas.map(titled), tone })

// A wrong answer is the quick way with one place changed.
const attempt = ({ low = 'list[m] < x', useful = 'front[p] + back[p] - 1 === longest', needed = 'useful(p) && many[front[p]] === 1', answer = 'Math.max(longest - (needed ? 1 : 0), left[j] + 1 + right[j])' }) => `
function longestAfterEach(heights, ideas) {
  const n = heights.length, asked = heights.map(() => []);
  ideas.forEach(([p], j) => asked[p].push(j));
  function find(list, x) {
    let a = 0, b = list.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (${low}) a = m + 1; else b = m;
    }
    return a;
  }
  function walk(places, sign) {
    const ends = [], own = [], got = [];
    for (const p of places) {
      for (const j of asked[p]) got[j] = find(ends, sign * ideas[j][1]);
      const at = find(ends, sign * heights[p]);
      ends[at] = sign * heights[p];
      own[p] = at + 1;
    }
    return [own, got];
  }
  const order = heights.map((_, p) => p);
  const [front, left] = walk(order, 1), [back, right] = walk([...order].reverse(), -1);
  const longest = front.reduce((a, b) => Math.max(a, b), 0), many = new Array(n + 1).fill(0);
  const useful = (p) => ${useful};
  for (const p of order) if (useful(p)) many[front[p]]++;
  return ideas.map(([p], j) => {
    const needed = ${needed};
    return ${answer};
  });
}
`

export default {
  rank: 19031,
  title: 'Longest rising row after changing one number',
  also: ['LIS queries with one change', 'longest increasing subsequence after replacing one element', 'LIS with point changes offline'],
  level: 'very hard',
  sections: ['offline-methods', 'range-queries'],
  parts: { 'dp-sequences': 'variations-of-lis' },
  tags: ['dynamic programming', 'binary search', 'offline queries', 'fenwick tree', 'counting'],
  topics: ['dp-lis', 'fenwick-trees'],
  about: 'A gardener has 100,000 ideas, and each would swap one tree of an avenue. How long is the longest rising row of lanterns after each?',

  task: [
    'Trees stand along an avenue, and `heights` lists how tall they are, from the first to the last. For the winter some of them get a lantern on the top. Walking along the avenue, each lantern has to hang higher than the one before it. Trees without a lantern may stand in between.',
    'The gardener has some ideas. `ideas[j]` = `[place, height]` means: take away the tree at this place and plant one of this height there. The places are counted from 0. Each idea is only thought through on its own. Before the next one the avenue is as it was.',
    'Return a list with the largest possible number of lanterns for each idea.',
  ],
  call: {
    name: 'longestAfterEach',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the trees', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 7 },
      ideas: { type: 'int[][]', label: 'Ideas: place, new height', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 3 },
    },
    gives: 'int[]',
    valid({ heights, ideas }) {
      if (ideas.some((idea) => idea.length !== 2)) return 'Each idea has two numbers: a place and a height.'
      if (ideas.some(([p]) => p >= heights.length)) return `An idea names a place that is not there. The last one is ${heights.length - 1}.`
      if (ideas.some(([, x]) => x < 1)) return 'A tree is at least 1 tall.'
      return undefined
    },
  },
  examples: [
    { in: { heights: [3, 1, 5, 4, 8, 6, 9], ideas: [[1, 4], [6, 2], [4, 7]] }, out: [5, 3, 4], why: 'Now 3, 5, 8, 9 get lanterns. With a 4 at place 1 it is 3, 4, 5, 8, 9. Without the 9 only three are left. With a 7 instead of the 8 there are still four.' },
    { in: { heights: [4, 8, 6], ideas: [[0, 9], [2, 10], [1, 5]] }, out: [1, 3, 3], why: '9, 8, 6 only falls, so one lantern. 4, 8, 10 and 4, 5, 6 both rise all the way.' },
    { in: { heights: [2, 2, 7, 5], ideas: [[0, 1], [2, 2]] }, out: [3, 2], why: '1, 2, 7 works, but 2, 2 does not, because the second lantern would hang at the same height.' },
  ],
  limits: [
    { is: 'The avenue has 1 to 100,000 trees', so: 'One longest rising row costs about 1.7 million steps with a binary search for each tree.' },
    { is: 'There are 1 to 100,000 ideas', so: 'Measuring the whole avenue again for each idea makes 170 billion steps. All ideas have to share the work of a few walks.' },
    { is: 'Ideas may name any place, also the same one again', so: 'You have all ideas before the first answer is due. So answer them in the order of the places.', met: ({ ideas }) => new Set(ideas.map(([p]) => p)).size < ideas.length },
  ],
  hints: [
    'Split by the new tree. Either it gets a lantern, or it doesn’t. What is the longest row in each of the two cases?',
    'With a lantern: you need the longest row in front that ends below the new height, and the longest one behind that begins above it. Walk along the avenue once from each side, and answer the ideas when you pass their place.',
    'Without a lantern the old longest row stays, unless the old tree stands in all of them. Give each tree its number in the row, and count how many useful trees have the same number.',
  ],
  asks: {
    views: { avenue: { type: 'row', bars: true, label: 'heights, the lanterns in green' }, answers: { type: 'row', label: 'answers', index: false } },
    *steps({ heights, ideas }) {
      const out = ideas.map((idea) => rising(swapped(heights, idea)).length), draw = (say, v, tone, upTo) => ({ say, avenue: { cells: v, tone }, answers: { cells: out.map((a, j) => (j < upTo ? a : '')) } })
      yield draw('The avenue as it is. 3, 5, 8, 9 can get lanterns, each higher than the one before. More than four never work.', heights, { good: [0, 2, 4, 6] }, 0)
      yield draw('The first idea: a tree of height 4 at place 1, counted from 0. Now 3, 4, 5, 8, 9 rise. The answer is 5.', swapped(heights, ideas[0]), { good: [0, 2, 4, 6], now: [1] }, 1)
      yield draw('For the next idea the old tree with height 1 is back. Ideas never add up.', heights, { bad: [1] }, 1)
      yield draw('The second idea: a 2 at the last place. The 9 is gone and nothing replaces it. 3 lanterns are left.', swapped(heights, ideas[1]), { good: [0, 2, 4], now: [6] }, 2)
      yield draw('The third idea: a 7 at place 4. It takes the part of the 8, so it stays at 4.', swapped(heights, ideas[2]), { good: [0, 2, 6], now: [4] }, 3)
      yield draw('Return the three answers: 5, 3, 4.', heights, {}, 3)
    },
  },
  hidden: [
    { name: 'A single tree', in: { heights: [1000000000], ideas: [[0, 1]] }, breaks: 'Counting the old tree as one in front of the new one or behind it. It is gone, and the new tree stands alone.' },
    { name: 'Ideas that would fit together', in: { heights: [10, 20, 15, 5, 40], ideas: [[3, 30], [0, 12], [2, 25]] }, breaks: 'Keeping the changes. All three together would allow five lanterns, but each alone allows 4, 3 and 4.', catches: ['Keeps the changes'] },
    { name: 'A tree that others can replace', in: { heights: [10, 20, 30, 25, 40], ideas: [[2, 5], [3, 1]] }, breaks: 'Taking off a lantern whenever the old tree stood in a longest row. If the 30 goes, the 25 takes its part.', catches: ['Takes one off for every useful tree'] },
    { name: 'A tree that nobody can replace', in: { heights: [10, 20, 30, 25, 40], ideas: [[1, 50], [4, 3], [0, 60]] }, breaks: 'Believing that the old number of lanterns can always be kept. Without the 20 only three rise.', catches: ['Never takes one off'] },
    { name: 'A tall tree that leads nowhere', in: { heights: [5, 50, 12, 20, 33], ideas: [[2, 1], [1, 3]] }, breaks: 'Counting the 50 as a stand-in for the 12. Both can be the second in a row, but behind the 50 nothing follows.', catches: ['Counts trees that lead nowhere'] },
    { name: 'Better without the new tree', in: { heights: [6, 7, 8, 9], ideas: [[0, 20], [3, 2], [1, 8]] }, breaks: 'Insisting on a lantern for the new tree. The 20 would stand alone, and 7, 8, 9 are better.', catches: ['Always uses the new tree'] },
    { name: 'The same height next to it', in: { heights: [4, 7, 7, 9], ideas: [[1, 4], [2, 9], [0, 7]] }, breaks: 'Letting two lanterns hang at the same height. The new tree has equal ones in front, behind or on both sides.', catches: ['Allows equal heights'] },
    { name: 'The same tree again', in: { heights: [3, 8, 5], ideas: [[1, 8], [0, 3]] }, breaks: 'Taking a lantern off because the old tree goes, and forgetting that an equal one comes.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Measuring the avenue again for each idea. Already a thousand ideas would take seconds.', catches: ['measure-again', 'Always uses the new tree'] },
    { name: 'Largest size, long rows', size: 100000, make: 'worst', breaks: 'A list of the trees in front that is searched one by one. The rows here have tens of thousands of trees.', catches: ['measure-again', 'Takes one off for every useful tree', 'Never takes one off'] },
    { name: 'Largest size, every tree is needed', size: 100000, make: (r, n) => ({ heights: range(0, n).map((i) => 10 * i + 5), ideas: Array.from({ length: n }, (_, j) => [r.int(0, n - 1), j % 2 ? r.int(1, 10 * n) : 1000000000]) }), want: ({ heights, ideas }) => ideas.map(([p, x]) => heights.length - (x > (p ? heights[p - 1] : 0) && x < (heights[p + 1] ?? 1000000001) ? 0 : 1)), breaks: 'Going back from the end of the row for each idea. The only longest row has 100,000 trees.', catches: ['measure-again', 'Never takes one off'] },
    { name: 'Largest size, all ideas for one place', size: 100000, make: (r, n) => ({ heights: range(0, n).map((i) => (i % 2 ? 500000000 - i : 400000000 + i)), ideas: Array.from({ length: n }, () => [n >> 1, r.int(1, 1000000000)]) }), breaks: 'Starting a new walk for each idea, even if the place is the same. All answers belong to one moment of the walk.', catches: ['measure-again'] },
    { name: 'Largest size, few heights', size: 100000, make: (r, n) => ({ heights: r.ints(n, 1, 12), ideas: Array.from({ length: n }, () => [r.int(0, n - 1), r.int(1, 13)]) }), breaks: 'Equal heights everywhere. A search for “not larger” instead of “smaller” counts rows of thousands of equal trees.', catches: ['measure-again', 'Allows equal heights'] },
  ],
  random: (r, n = null) => {
    if (n) return { heights: r.ints(n, 1, 1000000000), ideas: Array.from({ length: n }, () => [r.int(0, n - 1), r.int(1, 1000000000)]) }
    const size = r.int(2, 7), top = r.pick([5, 9, 12])
    return { heights: r.ints(size, 1, top), ideas: Array.from({ length: r.int(1, 3) }, () => [r.int(0, size - 1), r.int(1, top + 1)]) }
  },
  // Pairs that swap their order now and then: long rows, in which some trees are needed and some are not.
  worst: (n) => ({ heights: range(0, n).map((i) => (i % 5 === 3 ? 7 * i + 12 : i % 5 === 4 ? 7 * i - 4 : 7 * i + 1)), ideas: range(0, n).map((j) => [(j * 7919) % n, 1 + ((j * 104729) % (7 * n + 9))]) }),

  approaches: [
    {
      id: 'measure-again',
      name: 'Measure the avenue again for each idea',
      time: 'O(q · n log n)', space: 'O(n)', growth: false,
      cost: 'One measurement takes some milliseconds for 100,000 trees. With q = 100,000 ideas that adds up to several minutes.',
      idea: [
        'Plant the new tree, measure the longest rising row, and put the old tree back.',
        'The measurement goes from left to right and keeps the smallest last height for each number of lanterns. A new tree goes to the first place in this list that is not lower, and the length of the list at the end is the answer.',
      ],
      right: 'The list stays sorted, because a longer row that ends low contains a shorter one that ends even lower. So the place found by the search is the length of the longest row that this tree can end. And the old tree is put back each time, so the ideas don’t touch each other.',
      use: 'For a handful of ideas, and to check the quicker ways.',
      views: { avenue: { type: 'row', bars: true, label: 'the avenue with the new tree' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ heights, ideas }) {
        const out = [], draw = (at, say, v, tone = {}) => ({ at, say, vars: {}, avenue: { cells: v, tone }, answers: { cells: ideas.map((_, j) => out[j] ?? '') } })
        const way = rising(heights)
        yield draw([], `As it is, the avenue has room for ${way.length === 1 ? '1 lantern' : `${way.length} lanterns`}. Each idea may change that, so each one is measured.`, heights, { kept: way })
        for (const [j, idea] of ideas.entries()) {
          const v = swapped(heights, idea)
          yield draw('swap', `${j ? 'Put the old tree back. ' : ''}Idea ${j + 1}: plant a ${idea[1]} instead of the ${heights[idea[0]]} at place ${idea[0]}.`, v, { now: [idea[0]] })
          const lit = rising(v)
          out.push(lit.length)
          yield draw(['measure', 'back'], `The longest rising row is ${lit.map((i) => v[i]).join(', ')}. That makes ${lit.length}.`, v, { good: lit })
        }
        yield draw('end', `All ideas are measured. Return ${out.join(', ')}.`, heights)
        return out
      },
      code: {
        python: `
from bisect import bisect_left

def longest_after_each(heights, ideas):
    answers = []
    for place, height in ideas:
        old = heights[place]                           #@ swap
        heights[place] = height                        #@ swap
        ends = []
        for x in heights:
            at = bisect_left(ends, x)
            if at == len(ends):
                ends.append(x)
            else:
                ends[at] = x
        answers.append(len(ends))                      #@ measure
        heights[place] = old                           #@ back
    return answers                                     #@ end
`,
        js: `
function firstNotBelow(ends, x) {
  let low = 0, high = ends.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (ends[mid] < x) low = mid + 1; else high = mid;
  }
  return low;
}

function longestAfterEach(heights, ideas) {
  const answers = [];
  for (const [place, height] of ideas) {
    const old = heights[place];                        //@ swap
    heights[place] = height;                           //@ swap
    const ends = [];
    for (const x of heights) ends[firstNotBelow(ends, x)] = x;
    answers.push(ends.length);                         //@ measure
    heights[place] = old;                              //@ back
  }
  return answers;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] longestAfterEach(int[] heights, int[][] ideas) {
    int[] answers = new int[ideas.length], ends = new int[heights.length];
    for (int j = 0; j < ideas.length; j++) {
      int place = ideas[j][0], old = heights[place];   //@ swap
      heights[place] = ideas[j][1];                    //@ swap
      int size = 0;
      for (int x : heights) {
        int at = Arrays.binarySearch(ends, 0, size, x);
        if (at < 0) at = -at - 1;
        ends[at] = x;
        if (at == size) size++;
      }
      answers[j] = size;                               //@ measure
      heights[place] = old;                            //@ back
    }
    return answers;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestAfterEach(vector<int> heights, vector<vector<int>> ideas) {
  vector<int> answers;
  for (auto& idea : ideas) {
    int place = idea[0], old = heights[place];         //@ swap
    heights[place] = idea[1];                          //@ swap
    vector<int> ends;
    for (int x : heights) {
      auto at = lower_bound(ends.begin(), ends.end(), x);
      if (at == ends.end()) ends.push_back(x); else *at = x;
    }
    answers.push_back(ends.size());                    //@ measure
    heights[place] = old;                              //@ back
  }
  return answers;                                      //@ end
}
`,
      },
    },
    {
      id: 'tree-over-heights',
      name: 'Best row for each height, in a Fenwick tree',
      time: 'O((n + q) log (n + q))', space: 'O(n + q)', growth: false,
      cost: 'Each tree and each idea asks twice, once on each walk, and every question takes at most 18 steps. Sorting the heights costs about as much.',
      idea: [
        'Split by the new tree. If it gets a lantern, the row is made of three parts: the best row in front that ends lower, the new tree, and the best row behind that begins higher.',
        'So walk from the left and remember for each height the longest row that ends with it. At each place first answer its ideas: what is the best among all lower heights? Then enter the tree that really stands there. A Fenwick tree finds the best of all lower heights quickly. A second walk from the right does the same with higher ones.',
        'If the new tree gets no lantern, the old longest row counts. It loses one exactly if the old tree stands in all longest rows. Then it is the only useful tree with its number in the row.',
      ],
      right: 'A tree is useful if its row in front and its row behind together are as long as the longest. Each longest row has one useful tree of each number, 1, 2, 3 and so on. If two useful trees share a number, each of them lies in a longest row without the other, so taking one away costs nothing. If there is just one, every longest row needs it. Without it one less is still possible: drop this one lantern and keep the others.',
      use: 'When more than the length is asked. The same tree can also hold counts of rows or sums of values, which the shorter way can’t.',
      views: { avenue: { type: 'row', label: 'heights' }, best: { type: 'grid', look: 'map', label: 'best row of this walk, for each height' }, table: { type: 'grid', label: 'the ideas, place: height' } },
      *steps({ heights, ideas }) {
        const n = heights.length, q = ideas.length, sizes = [...new Set([...heights, ...ideas.map(([, x]) => x)])].sort((a, b) => a - b), rows = TABLE.map(() => Array(q).fill(''))
        const front = [], back = []
        let best = sizes.map(() => 0)
        const draw = (at, say, { avenue = heights, tone = {}, cells = {}, table = {} } = {}) => ({ at, say, vars: {}, avenue: { cells: avenue, tone }, best: { rows: [best.map((b) => b || '')], top: sizes, tone: cells }, table: tableOf(ideas, rows, table) })
        yield draw('sort', 'Sort all heights that occur, also those of the ideas. Below each of them will stand the longest row that ends with it.')
        for (const fromLeft of [true, false]) {
          const own = fromLeft ? front : back, line = fromLeft ? 0 : 1
          if (!fromLeft) { best = sizes.map(() => 0); yield draw('turn', 'Now the same from the right. A row behind has to begin higher, so look at the larger heights, on the right in the table.') }
          for (const p of fromLeft ? range(0, n) : range(0, n).reverse()) {
            const over = (x) => range(0, sizes.length).filter((i) => (fromLeft ? sizes[i] < x : sizes[i] > x) && best[i])
            const word = fromLeft ? 'lower' : 'higher', top = (x) => Math.max(0, ...over(x).map((i) => best[i]))
            for (const [j, [place, x]] of ideas.entries()) {
              if (place !== p) continue
              rows[line][j] = top(x)
              yield draw('ask', `Idea ${j + 1} wants a ${x} here. ${over(x).length ? `The best of all ${word} heights has ${trees(rows[line][j])}` : `No ${word} height is there yet, so 0`}.`, { avenue: swapped(heights, ideas[j]), tone: { now: [p] }, cells: { good: over(x).map((i) => [0, i]) }, table: { now: [[line, j]] } })
            }
            const x = heights[p], i = sizes.indexOf(x)
            own[p] = top(x) + 1
            best[i] = Math.max(best[i], own[p])
            yield draw('enter', `The ${x} ${fromLeft ? 'ends' : 'begins'} a row of ${own[p]}${own[p] > 1 ? `: the best ${word} one has ${own[p] - 1}` : `, because no ${word} height is there yet`}.`, { tone: { now: [p], gone: fromLeft ? range(p + 1, n) : range(0, p) }, cells: { now: [[0, i]], pair: over(x).filter((k) => best[k] === own[p] - 1).slice(0, 1).map((k) => [0, k]) } })
          }
        }
        const longest = Math.max(...front), useful = range(0, n).filter((p) => front[p] + back[p] - 1 === longest), sure = useful.filter((p) => useful.filter((o) => front[o] === front[p]).length === 1)
        yield draw('useful', `The longest row has ${trees(longest)}. ${sure.length ? `No other useful tree has the number of the green ${sure.length === 1 ? 'one, so it is' : 'ones, so they are'} needed` : 'Each useful tree has a stand-in with the same number, so none is needed'}.`, { tone: { good: sure, pair: useful.filter((p) => !sure.includes(p)) } })
        for (const [j, [p]] of ideas.entries()) {
          const less = sure.includes(p) ? 1 : 0, through = rows[0][j] + 1 + rows[1][j]
          rows[2][j] = longest - less
          rows[3][j] = Math.max(rows[2][j], through)
          yield draw('answer', `Idea ${j + 1}: with the new tree ${rows[0][j]} + 1 + ${rows[1][j]} = ${through}, without it ${longest}${less ? ` − 1 = ${longest - 1}, as the ${heights[p]} was needed` : ''}. The larger one is ${rows[3][j]}.`, { avenue: swapped(heights, ideas[j]), tone: { now: [p] }, table: { good: [[3, j]], pair: [[0, j], [1, j], [2, j]] } })
        }
        return rows[3]
      },
      code: {
        python: `
def longest_after_each(heights, ideas):
    n, q = len(heights), len(ideas)
    sizes = sorted(set(heights) | {height for _, height in ideas})  #@ sort
    rank = {x: i + 1 for i, x in enumerate(sizes)}     #@ sort
    m = len(sizes)
    asked = [[] for _ in range(n)]
    for j, (place, height) in enumerate(ideas):
        asked[place].append((j, height))

    def walk(places, turned):
        tree, own, got = [0] * (m + 1), [0] * n, [0] * q  #@ sort turn

        def best_below(r):
            best = 0
            while r > 0:
                if tree[r] > best:
                    best = tree[r]
                r &= r - 1
            return best

        for p in places:
            for j, height in asked[p]:
                r = m + 1 - rank[height] if turned else rank[height]
                got[j] = best_below(r - 1)             #@ ask
            r = m + 1 - rank[heights[p]] if turned else rank[heights[p]]
            own[p] = length = best_below(r - 1) + 1    #@ enter
            while r <= m:
                if tree[r] < length:
                    tree[r] = length                   #@ enter
                r += r & -r
        return own, got

    front, left = walk(range(n), False)
    back, right = walk(range(n - 1, -1, -1), True)     #@ turn
    longest = max(front)                               #@ useful
    many = [0] * (n + 1)
    for p in range(n):
        if front[p] + back[p] - 1 == longest:
            many[front[p]] += 1                        #@ useful
    answers = []
    for j, (p, _) in enumerate(ideas):
        needed = front[p] + back[p] - 1 == longest and many[front[p]] == 1  #@ answer
        answers.append(max(longest - needed, left[j] + 1 + right[j]))  #@ answer
    return answers
`,
        js: `
function walk(n, q, m, turned, rankOf, askedRank, asked) {
  const tree = new Int32Array(m + 1);                  //@ sort turn
  const own = new Int32Array(n), got = new Int32Array(q);
  function bestBelow(r) {
    let best = 0;
    for (; r > 0; r &= r - 1) if (tree[r] > best) best = tree[r];
    return best;
  }
  for (let step = 0; step < n; step++) {
    const p = turned ? n - 1 - step : step;
    for (const j of asked[p]) {
      const r = turned ? m + 1 - askedRank[j] : askedRank[j];
      got[j] = bestBelow(r - 1);                       //@ ask
    }
    let r = turned ? m + 1 - rankOf[p] : rankOf[p];
    own[p] = bestBelow(r - 1) + 1;                     //@ enter
    for (; r <= m; r += r & -r) if (tree[r] < own[p]) tree[r] = own[p];  //@ enter
  }
  return [own, got];
}

function longestAfterEach(heights, ideas) {
  const n = heights.length, q = ideas.length;
  const sizes = [...new Set([...heights, ...ideas.map((idea) => idea[1])])];
  sizes.sort((a, b) => a - b);                         //@ sort
  const rank = new Map(sizes.map((x, i) => [x, i + 1]));  //@ sort
  const rankOf = heights.map((x) => rank.get(x));
  const askedRank = ideas.map((idea) => rank.get(idea[1]));
  const asked = heights.map(() => []);
  ideas.forEach(([p], j) => asked[p].push(j));

  const [front, left] = walk(n, q, sizes.length, false, rankOf, askedRank, asked);
  const [back, right] = walk(n, q, sizes.length, true, rankOf, askedRank, asked);  //@ turn
  const longest = front.reduce((a, b) => Math.max(a, b));  //@ useful
  const many = new Int32Array(n + 1);
  for (let p = 0; p < n; p++) {
    if (front[p] + back[p] - 1 === longest) many[front[p]]++;  //@ useful
  }
  return ideas.map(([p], j) => {
    const needed = front[p] + back[p] - 1 === longest && many[front[p]] === 1;  //@ answer
    return Math.max(longest - (needed ? 1 : 0), left[j] + 1 + right[j]);  //@ answer
  });
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int bestBelow(int[] tree, int r) {
    int best = 0;
    for (; r > 0; r &= r - 1) best = Math.max(best, tree[r]);
    return best;
  }

  static void walk(boolean turned, int[] sizes, int[] heights, int[][] ideas,
                   List<List<Integer>> asked, int[] own, int[] got) {
    int n = heights.length, m = sizes.length;
    int[] tree = new int[m + 1];                       //@ sort turn
    for (int step = 0; step < n; step++) {
      int p = turned ? n - 1 - step : step;
      for (int j : asked.get(p)) {
        int at = Arrays.binarySearch(sizes, ideas[j][1]) + 1;
        got[j] = bestBelow(tree, (turned ? m + 1 - at : at) - 1);  //@ ask
      }
      int r = Arrays.binarySearch(sizes, heights[p]) + 1;
      if (turned) r = m + 1 - r;
      own[p] = bestBelow(tree, r - 1) + 1;             //@ enter
      for (; r <= m; r += r & -r) tree[r] = Math.max(tree[r], own[p]);  //@ enter
    }
  }

  static int[] longestAfterEach(int[] heights, int[][] ideas) {
    int n = heights.length, q = ideas.length;
    int[] sizes = Arrays.copyOf(heights, n + q);
    for (int j = 0; j < q; j++) sizes[n + j] = ideas[j][1];
    sizes = Arrays.stream(sizes).sorted().distinct().toArray();  //@ sort
    List<List<Integer>> asked = new ArrayList<>();
    for (int p = 0; p < n; p++) asked.add(new ArrayList<>());
    for (int j = 0; j < q; j++) asked.get(ideas[j][0]).add(j);

    int[] front = new int[n], back = new int[n], left = new int[q], right = new int[q];
    walk(false, sizes, heights, ideas, asked, front, left);
    walk(true, sizes, heights, ideas, asked, back, right);  //@ turn
    int longest = Arrays.stream(front).max().getAsInt();  //@ useful
    int[] many = new int[n + 1], answers = new int[q];
    for (int p = 0; p < n; p++) {
      if (front[p] + back[p] - 1 == longest) many[front[p]]++;  //@ useful
    }
    for (int j = 0; j < q; j++) {
      int p = ideas[j][0];
      boolean needed = front[p] + back[p] - 1 == longest && many[front[p]] == 1;  //@ answer
      answers[j] = Math.max(longest - (needed ? 1 : 0), left[j] + 1 + right[j]);  //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Walk { vector<int> own, got; };

Walk walk(bool turned, const vector<int>& sizes, const vector<int>& heights,
          const vector<vector<int>>& ideas, const vector<vector<int>>& asked) {
  int n = heights.size(), m = sizes.size();
  vector<int> tree(m + 1, 0);                          //@ sort turn
  Walk result{vector<int>(n), vector<int>(ideas.size())};
  auto rankOf = [&](int x) {
    int r = lower_bound(sizes.begin(), sizes.end(), x) - sizes.begin() + 1;
    return turned ? m + 1 - r : r;
  };
  auto bestBelow = [&](int r) {
    int best = 0;
    for (; r > 0; r &= r - 1) best = max(best, tree[r]);
    return best;
  };
  for (int step = 0; step < n; step++) {
    int p = turned ? n - 1 - step : step;
    for (int j : asked[p]) result.got[j] = bestBelow(rankOf(ideas[j][1]) - 1);  //@ ask
    int r = rankOf(heights[p]);
    int length = result.own[p] = bestBelow(r - 1) + 1;  //@ enter
    for (; r <= m; r += r & -r) tree[r] = max(tree[r], length);  //@ enter
  }
  return result;
}

vector<int> longestAfterEach(vector<int> heights, vector<vector<int>> ideas) {
  int n = heights.size(), q = ideas.size();
  vector<int> sizes = heights;
  for (auto& idea : ideas) sizes.push_back(idea[1]);
  sort(sizes.begin(), sizes.end());                    //@ sort
  sizes.erase(unique(sizes.begin(), sizes.end()), sizes.end());  //@ sort
  vector<vector<int>> asked(n);
  for (int j = 0; j < q; j++) asked[ideas[j][0]].push_back(j);

  auto [front, left] = walk(false, sizes, heights, ideas, asked);
  auto [back, right] = walk(true, sizes, heights, ideas, asked);  //@ turn
  int longest = *max_element(front.begin(), front.end());  //@ useful
  vector<int> many(n + 1, 0), answers;
  for (int p = 0; p < n; p++) {
    if (front[p] + back[p] - 1 == longest) many[front[p]]++;  //@ useful
  }
  for (int j = 0; j < q; j++) {
    int p = ideas[j][0];
    bool needed = front[p] + back[p] - 1 == longest && many[front[p]] == 1;  //@ answer
    answers.push_back(max(longest - (needed ? 1 : 0), left[j] + 1 + right[j]));  //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'two-walks',
      name: 'Two walks, and answer on the way',
      time: 'O((n + q) log n)', space: 'O(n + q)', growth: false,
      cost: 'Two walks along the avenue, with one binary search for each tree and each idea. 400,000 searches of at most 17 steps.',
      idea: [
        'The usual list for the longest rising row knows already what is asked. It holds the smallest last height for each number of lanterns. At the moment when you reach a place, it describes everything in front of it.',
        'So look up the new height there before the old tree goes in. The place it would take is the number of lanterns that can hang in front of it. Nothing is changed by looking.',
        'The second walk comes from the right with all heights turned into negative ones. Then “higher” becomes “lower”, and the same code finds the rows behind. The two walks also give each old tree its number, and with that you see who is needed.',
      ],
      right: 'The list holds k heights below x exactly when a row of k trees in front ends below x and none of k + 1 does. So the search gives the longest row in front of the new tree, and turned round the longest one behind. A row through the new tree joins one of each, and the longest two can always be joined, because all in front are lower and all behind are higher. Every other row does without this place, and there the count of useful trees decides.',
      use: 'Here. Whenever many questions ask about one list and can wait, sort them by place and answer them while the walk passes by.',
      views: { avenue: { type: 'row', label: 'heights' }, ends: { type: 'row', label: 'best end for each length', index: false }, table: { type: 'grid', label: 'the ideas, place: height' } },
      *steps({ heights, ideas }) {
        const n = heights.length, q = ideas.length, rows = TABLE.map(() => Array(q).fill('')), front = [], back = []
        let ends = []
        const draw = (at, say, { avenue = heights, tone = {}, cells = {}, table = {} } = {}) => ({ at, say, vars: {}, avenue: { cells: avenue, tone }, ends: { cells: range(0, n).map((i) => (ends[i] === undefined ? '' : Math.abs(ends[i]))), tone: cells }, table: tableOf(ideas, rows, table) })
        yield draw('begin', 'First from the left. The list in the middle will hold the lowest last height of a row with 1, 2, 3 … lanterns.')
        for (const sign of [1, -1]) {
          const own = sign > 0 ? front : back, line = sign > 0 ? 0 : 1
          if (sign < 0) { ends = []; yield draw(['turn', 'begin'], 'Now from the right. A row behind begins with its lowest tree, and here the highest beginning is best.') }
          for (const p of sign > 0 ? range(0, n) : range(0, n).reverse()) {
            for (const [j, [place, x]] of ideas.entries()) {
              if (place !== p) continue
              const k = firstNotBelow(ends, sign * x)
              rows[line][j] = k
              yield draw('ask', `Idea ${j + 1} wants a ${x} here. ${ends.length ? `${k || 'None'} of the entries ${k === 1 ? 'is' : 'are'} ${sign > 0 ? 'lower' : 'higher'}` : 'The list is still empty'}, so ${k || 'no'} ${k === 1 ? 'lantern' : 'lanterns'} can hang ${TABLE[line]}.`, { avenue: swapped(heights, ideas[j]), tone: { now: [p] }, cells: { good: range(0, k) }, table: { now: [[line, j]] } })
            }
            const x = heights[p], at = firstNotBelow(ends, sign * x), old = ends[at]
            ends[at] = sign * x
            own[p] = at + 1
            yield draw('enter', `The tree of ${x} ${old === undefined ? `makes the list longer. It ${sign > 0 ? 'ends' : 'begins'} a row of ${at + 1}` : Math.abs(old) === x ? `changes nothing, ${x} stands at number ${at + 1} already` : `takes the place of the ${Math.abs(old)}, as a ${sign > 0 ? 'lower end' : 'higher beginning'} of rows with ${trees(at + 1)}`}.`, { tone: { now: [p], gone: sign > 0 ? range(p + 1, n) : range(0, p) }, cells: { now: [at] } })
          }
        }
        const longest = Math.max(...front), useful = range(0, n).filter((p) => front[p] + back[p] - 1 === longest), sure = useful.filter((p) => useful.filter((o) => front[o] === front[p]).length === 1)
        yield draw('useful', `The longest row has ${trees(longest)}. Coloured trees stand in one, and the ${sure.length ? 'green ones in all of them' : 'green ones would stand in all, but there is none'}.`, { tone: { good: sure, pair: useful.filter((p) => !sure.includes(p)) } })
        for (const [j, [p]] of ideas.entries()) {
          const less = sure.includes(p) ? 1 : 0
          rows[2][j] = longest - less
          rows[3][j] = Math.max(rows[2][j], rows[0][j] + 1 + rows[1][j])
          yield draw('answer', `The ${heights[p]} at place ${p} goes, ${less ? `and it was needed. ${longest - 1} are left` : `but ${longest} ${longest === 1 ? 'stays' : 'stay'} possible`}. With the ${ideas[j][1]} it is ${rows[0][j]} + 1 + ${rows[1][j]}. Take ${rows[3][j]}.`, { avenue: swapped(heights, ideas[j]), tone: { now: [p] }, table: { good: [[3, j]], pair: [[0, j], [1, j], [2, j]] } })
        }
        return rows[3]
      },
      code: {
        python: `
from bisect import bisect_left

def longest_after_each(heights, ideas):
    n, q = len(heights), len(ideas)
    asked = [[] for _ in range(n)]
    for j, (place, height) in enumerate(ideas):
        asked[place].append((j, height))

    def walk(places, sign):
        ends, own, got = [], [0] * n, [0] * q          #@ begin
        for p in places:
            for j, height in asked[p]:
                got[j] = bisect_left(ends, sign * height)  #@ ask
            x = sign * heights[p]
            at = bisect_left(ends, x)                  #@ enter
            ends[at:at + 1] = [x]                      #@ enter
            own[p] = at + 1                            #@ enter
        return own, got

    front, left = walk(range(n), 1)
    back, right = walk(range(n - 1, -1, -1), -1)       #@ turn
    longest = max(front)                               #@ useful
    many = [0] * (n + 1)
    for p in range(n):
        if front[p] + back[p] - 1 == longest:
            many[front[p]] += 1                        #@ useful
    answers = []
    for j, (p, _) in enumerate(ideas):
        needed = front[p] + back[p] - 1 == longest and many[front[p]] == 1  #@ answer
        answers.append(max(longest - needed, left[j] + 1 + right[j]))  #@ answer
    return answers
`,
        js: `
function firstNotBelow(ends, x) {
  let low = 0, high = ends.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (ends[mid] < x) low = mid + 1; else high = mid;
  }
  return low;
}

function walk(heights, ideas, asked, sign) {
  const n = heights.length, ends = [];                 //@ begin
  const own = new Array(n), got = new Array(ideas.length);
  for (let step = 0; step < n; step++) {
    const p = sign > 0 ? step : n - 1 - step;
    for (const j of asked[p]) {
      got[j] = firstNotBelow(ends, sign * ideas[j][1]);  //@ ask
    }
    const x = sign * heights[p], at = firstNotBelow(ends, x);  //@ enter
    ends[at] = x;                                      //@ enter
    own[p] = at + 1;                                   //@ enter
  }
  return [own, got];
}

function longestAfterEach(heights, ideas) {
  const n = heights.length, asked = heights.map(() => []);
  ideas.forEach(([p], j) => asked[p].push(j));
  const [front, left] = walk(heights, ideas, asked, 1);
  const [back, right] = walk(heights, ideas, asked, -1);  //@ turn
  const longest = front.reduce((a, b) => Math.max(a, b));  //@ useful
  const many = new Array(n + 1).fill(0);
  for (let p = 0; p < n; p++) {
    if (front[p] + back[p] - 1 === longest) many[front[p]]++;  //@ useful
  }
  return ideas.map(([p], j) => {
    const needed = front[p] + back[p] - 1 === longest && many[front[p]] === 1;  //@ answer
    return Math.max(longest - (needed ? 1 : 0), left[j] + 1 + right[j]);  //@ answer
  });
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int firstNotBelow(int[] ends, int size, int x) {
    int at = Arrays.binarySearch(ends, 0, size, x);
    return at >= 0 ? at : -at - 1;
  }

  static void walk(int sign, int[] heights, int[][] ideas, List<List<Integer>> asked,
                   int[] own, int[] got) {
    int n = heights.length, size = 0;                  //@ begin
    int[] ends = new int[n];                           //@ begin
    for (int step = 0; step < n; step++) {
      int p = sign > 0 ? step : n - 1 - step;
      for (int j : asked.get(p)) {
        got[j] = firstNotBelow(ends, size, sign * ideas[j][1]);  //@ ask
      }
      int x = sign * heights[p], at = firstNotBelow(ends, size, x);  //@ enter
      ends[at] = x;                                    //@ enter
      own[p] = at + 1;                                 //@ enter
      size = Math.max(size, at + 1);
    }
  }

  static int[] longestAfterEach(int[] heights, int[][] ideas) {
    int n = heights.length, q = ideas.length;
    List<List<Integer>> asked = new ArrayList<>();
    for (int p = 0; p < n; p++) asked.add(new ArrayList<>());
    for (int j = 0; j < q; j++) asked.get(ideas[j][0]).add(j);

    int[] front = new int[n], back = new int[n], left = new int[q], right = new int[q];
    walk(1, heights, ideas, asked, front, left);
    walk(-1, heights, ideas, asked, back, right);      //@ turn
    int longest = Arrays.stream(front).max().getAsInt();  //@ useful
    int[] many = new int[n + 1], answers = new int[q];
    for (int p = 0; p < n; p++) {
      if (front[p] + back[p] - 1 == longest) many[front[p]]++;  //@ useful
    }
    for (int j = 0; j < q; j++) {
      int p = ideas[j][0];
      boolean needed = front[p] + back[p] - 1 == longest && many[front[p]] == 1;  //@ answer
      answers[j] = Math.max(longest - (needed ? 1 : 0), left[j] + 1 + right[j]);  //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Walk { vector<int> own, got; };

Walk walk(int sign, const vector<int>& heights, const vector<vector<int>>& ideas,
          const vector<vector<int>>& asked) {
  int n = heights.size();
  vector<int> ends;                                    //@ begin
  Walk result{vector<int>(n), vector<int>(ideas.size())};  //@ begin
  auto firstNotBelow = [&](int x) {
    return int(lower_bound(ends.begin(), ends.end(), x) - ends.begin());
  };
  for (int step = 0; step < n; step++) {
    int p = sign > 0 ? step : n - 1 - step;
    for (int j : asked[p]) result.got[j] = firstNotBelow(sign * ideas[j][1]);  //@ ask
    int x = sign * heights[p], at = firstNotBelow(x);  //@ enter
    if (at == (int)ends.size()) ends.push_back(x); else ends[at] = x;  //@ enter
    result.own[p] = at + 1;                            //@ enter
  }
  return result;
}

vector<int> longestAfterEach(vector<int> heights, vector<vector<int>> ideas) {
  int n = heights.size(), q = ideas.size();
  vector<vector<int>> asked(n);
  for (int j = 0; j < q; j++) asked[ideas[j][0]].push_back(j);
  auto [front, left] = walk(1, heights, ideas, asked);
  auto [back, right] = walk(-1, heights, ideas, asked);  //@ turn
  int longest = *max_element(front.begin(), front.end());  //@ useful
  vector<int> many(n + 1, 0), answers;
  for (int p = 0; p < n; p++) {
    if (front[p] + back[p] - 1 == longest) many[front[p]]++;  //@ useful
  }
  for (int j = 0; j < q; j++) {
    int p = ideas[j][0];
    bool needed = front[p] + back[p] - 1 == longest && many[front[p]] == 1;  //@ answer
    answers.push_back(max(longest - (needed ? 1 : 0), left[j] + 1 + right[j]));  //@ answer
  }
  return answers;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Always uses the new tree', js: attempt({ answer: 'left[j] + 1 + right[j]' }) },
    {
      name: 'Keeps the changes',
      js: `
function longestAfterEach(heights, ideas) {
  return ideas.map(([p, x]) => {
    heights[p] = x;
    const ends = [];
    for (const y of heights) {
      let a = 0, b = ends.length;
      while (a < b) { const m = (a + b) >> 1; if (ends[m] < y) a = m + 1; else b = m; }
      ends[a] = y;
    }
    return ends.length;
  });
}
`,
    },
    { name: 'Never takes one off', js: attempt({ needed: 'false' }) },
    { name: 'Takes one off for every useful tree', js: attempt({ needed: 'useful(p)' }) },
    { name: 'Counts trees that lead nowhere', js: attempt({ needed: 'front[p] + back[p] - 1 === longest && many[front[p]] === 1', useful: 'true' }) },
    { name: 'Allows equal heights', js: attempt({ low: 'list[m] <= x' }) },
  ],
  mistakes: [
    { title: 'Looking only at rows through the new tree', text: 'If the new tree fits nowhere, the lanterns hang elsewhere. So the old longest row has to be compared as well, with or without the tree that goes.', wrong: 'Always uses the new tree', shows: { heights: [6, 7, 8, 9], ideas: [[0, 20]] } },
    { title: 'Keeping the old length without a check', text: 'The old tree is gone. If it stood in every longest row, one lantern goes with it. It is never more than one, because the others still rise.', wrong: 'Never takes one off', shows: { heights: [6, 7, 8, 9], ideas: [[2, 1]] } },
    { title: 'Counting the wrong rivals', text: 'Two trees can have the same number in their rows, and still one of them is no help, because nothing long follows it. Count only trees whose two halves together reach the longest row.', wrong: 'Counts trees that lead nowhere', shows: { heights: [5, 50, 12, 20, 33], ideas: [[2, 1]] } },
    { title: 'Entering the tree before the ideas are asked', text: 'At each place the ideas come first. If the old tree goes into the list before, the new one may stand on top of the tree that it replaces.' },
    { title: 'Equal heights', text: 'The search has to stop at the first entry that is at least as high. Then an equal one in front doesn’t count, and on the way back the minus sign keeps it right as well.', wrong: 'Allows equal heights', shows: { heights: [4, 7, 7, 9], ideas: [[2, 9]] } },
  ],
  questions: [
    { q: 'What if each answer is needed before the next idea is known?', a: 'Then the walks can’t wait for the ideas. Keep all versions of the list: a segment tree that shares its old parts holds the best row for each height after every place, and each idea looks into two versions. That costs O(log n) for each idea, and more memory.' },
    { q: 'And if the changes stay?', a: 'That is a much harder question. Each change can move the numbers of all trees behind it. Known ways cut the avenue into blocks or work with the whole list of changes at once.' },
    { q: 'Why does a missing tree cost at most one lantern?', a: 'Take any longest row and leave this tree out. The others still hang higher and higher, so one less is always possible.' },
    { q: 'Can I also say which trees get the lanterns?', a: 'Yes. Store for each tree and each idea which tree stood at the end it was joined to, on both walks. From there the chains lead to both ends of the avenue.' },
  ],
  related: ['is-a-place-in-all-some-or-no-longest-rising-row', 'longest-rising-row-after-cutting-out-k-neighbours', 'longest-increasing-subsequence', 'how-many-are-smaller-many-questions'],
}
