const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const colsOf = (list) => (list.length === 1 ? `column ${list[0]}` : `columns ${join(list)}`)
const table = (rows, cols, number) => range(0, rows).map((r) => range(0, cols).map((c) => number(r, c)))
const far = ([a, b], [r, c]) => Math.abs(a - r) + Math.abs(b - c)
const placesOf = (posts, x) => posts.flatMap((row, r) => row.flatMap((y, c) => (x === y ? [[r, c]] : [])))
// The squares of a walk that goes sideways first
const walk = ([a, b], [r, c]) => [...range(Math.min(b, c), Math.max(b, c) + 1).map((k) => [a, k]), ...range(Math.min(a, r), Math.max(a, r) + 1).map((i) => [i, c])]
// Every number once, and the steps from each to the next
const mixed = (r, n) => { const all = r.shuffle(range(1, n * n + 1)); return table(n, n, (i, k) => all[i * n + k]) }
const along = ({ posts }) => {
  const at = []
  posts.forEach((row, r) => row.forEach((x, c) => { at[x] = [r, c] }))
  return at.slice(2).reduce((sum, p, i) => sum + far(at[i + 1], p), 0)
}
// The quick way in JavaScript, with the parts exchanged in which the wrong ones differ
const quick = ({ ways = '[1, -1]', early = '<=', gap = '(a, b) => Math.abs(a - b)', lost = 'return -1;', from = 'old.map((_, i) => i)' }) => `
function fewestSteps(posts, last) {
  const places = Array.from({ length: last }, () => []), gap = ${gap};
  posts.forEach((row, r) => row.forEach((x, c) => { if (x <= last) places[x - 1].push([r, c]); }));
  if (places.some((list) => !list.length)) ${lost}
  let old = places[0], steps = old.map(() => 0);
  for (const fresh of places.slice(1)) {
    if (!fresh.length) continue;
    const best = fresh.map(() => 1e9), low = steps.reduce((a, b) => Math.min(a, b), 1e9), use = ${from};
    for (const way of ${ways}) {
      const cols = [], keys = [], find = (c) => { let a = 0, b = cols.length; while (a < b) { const m = (a + b) >> 1; if (cols[m] < c) a = m + 1; else b = m; } return a; };
      let j = 0;
      for (let n = 0; n < fresh.length; n++) {
        const i = way > 0 ? n : fresh.length - 1 - n, [r, c] = fresh[i];
        for (; j < use.length; j++) {
          const o = use[way > 0 ? j : use.length - 1 - j], [a, b] = old[o], key = steps[o] - a * way;
          if (!(a * way ${early} r * way)) break;
          let right = find(b), left = right;
          while (right < cols.length && key + gap(cols[right], b) <= keys[right]) right++;
          while (left && key + gap(cols[left - 1], b) <= keys[left - 1]) left--;
          cols.splice(left, right - left, b);
          keys.splice(left, right - left, key);
        }
        const at = find(c);
        if (at < cols.length) best[i] = Math.min(best[i], keys[at] + cols[at] - c + r * way);
        if (at) best[i] = Math.min(best[i], keys[at - 1] + c - cols[at - 1] + r * way);
      }
    }
    old = fresh;
    steps = best;
  }
  return steps.reduce((a, b) => Math.min(a, b), 1e9);
}
`

export default {
  rank: 24009,
  title: 'Cheapest walk through the values one to k',
  also: ['visit the numbers of a grid in order', 'shortest path through levels with Manhattan distance', 'grid dynamic programming from value to value', 'lower envelope of cones'],
  level: 'very hard',
  sections: ['dp-advanced', 'offline-methods'],
  parts: { matrices: 'paths-and-distances', 'dp-advanced': 'dp-optimisation', 'offline-methods': 'offline-queries' },
  tags: ['matrix', 'dynamic programming', 'monotonic stack', 'sweep line', 'binary search'],
  topics: [],
  about: 'Each square of a park has a post with a numbered stamp. Collect the stamps 1 to k in this order with as few steps as possible.',

  task: [
    'A park is divided into squares, and on every square stands a post with a stamp. `posts` tells the number of each stamp, row by row. The same number can hang on many posts.',
    'On your card the stamps 1, 2, 3 and so on up to `last` have to follow each other in this order. You may begin at any post with a 1 and end at any post with the last number. Numbers above `last` are of no use to you, and you may walk past any post without using it.',
    'One step leads to the next square above, below, left or right. Return the smallest number of steps that fills the card. If one of the stamps hangs nowhere, return -1.',
  ],
  call: {
    name: 'fewestSteps',
    takes: {
      posts: { type: 'int[][]', label: 'Numbers of the stamps', min: 1, max: 250000, least: 1, upTo: 500, most: 5 },
      last: { type: 'int', label: 'Last number', min: 1, max: 250000 },
    },
    gives: 'int',
    valid({ posts }) {
      const cols = posts[0].length
      if (!cols || posts.some((row) => row.length !== cols)) return 'Stamps: all rows need the same number of posts, at least one.'
      if (cols > 500) return 'Stamps: at most 500 posts in a row.'
    },
  },
  examples: [
    { in: { posts: [[1, 5, 2, 2, 2], [1, 4, 5, 2, 4], [5, 1, 5, 5, 3], [3, 5, 5, 4, 3]], last: 3 }, out: 5, why: 'Begin in row 1, column 0. The 2 in the same row is 3 steps away, and from there the 3 in row 2, column 4 takes 2 more.' },
    { in: { posts: [[3, 1, 2, 2, 3]], last: 3 }, out: 3, why: 'To the first 2 and back to the 3 on the left takes 1 + 2 steps. To the second 2 and on to the 3 on the right takes 2 + 1.' },
    { in: { posts: [[1, 3], [4, 1]], last: 4 }, out: -1, why: 'No post has a 2, so the card ends after the first stamp.' },
  ],
  limits: [
    { is: '1 to 500 rows', so: 'With 500 columns there are 250,000 posts. If half of them have a 1 and half a 2, that makes more than 15 billion pairs.' },
    { is: '1 to 500 posts in a row', met: ({ posts }) => posts[0].length === 500, so: 'A table with one entry for each column is small enough to be searched or changed very often.' },
    { is: 'Numbers from 1 to 250,000', met: ({ posts }) => posts.some((row) => row.includes(250000)), so: 'Each number may hang on one post only. Then work on the whole park for every number would be far too much.' },
    { is: 'Last number from 1 to 250,000', so: 'One number needs at most 998 steps to the next, so the answer stays below 250 million and fits into 32 bits.' },
  ],
  hints: [
    'Work out the fewest steps to each post with a 1, then to each with a 2 and so on. Only the posts with the number before are needed. The slow part is to find the best of them for each post.',
    'Look only at posts in the same row or above, and go down row by row. Every step down costs the same for all of them. What is left is a question about columns alone.',
    'Two posts with known steps, 3 columns apart: if the first needs at least 3 steps fewer, is there any column where the second is better? Who is left, and which two of those have to be asked?',
  ],
  asks: {
    views: { posts: { type: 'grid', label: 'numbers of the stamps' } },
    *steps({ posts, last }) {
      const draw = (say, tone) => ({ say, posts: { rows: posts, top: range(0, posts[0].length), left: range(0, posts.length), tone } })
      const a = [0, 0], b = [0, 2], e = [2, 4], f = [1, 0], g = [1, 3], not = (list, ...out) => list.filter((p) => !out.some((q) => `${p}` === `${q}`))
      yield draw(`The card needs the stamps 1, 2 and ${last}. Every post with a 1 is a place to begin.`, { now: placesOf(posts, 1) })
      yield draw('From the 1 in the corner the nearest 2 is 2 steps away.', { now: [a], good: [b], kept: not(walk(a, b), a, b) })
      yield draw('From there the nearest 3 takes 4 steps. That makes 6.', { now: [b], good: [e], kept: not(walk(b, e), b, e) })
      yield draw('Another way: begin one row lower, and go 3 steps to a 2 that is further away.', { now: [f], good: [g], kept: not(walk(f, g), f, g) })
      yield draw('Now the 3 is only 2 steps away. That makes 5, and no other way is shorter.', { now: [g], good: [e], kept: not(walk(g, e), g, e) })
    },
  },
  hidden: [
    { name: 'A single post', in: { posts: [[1]], last: 1 }, breaks: 'Looking for a next stamp. One is enough here, so you take no step at all.' },
    { name: 'One row', in: { posts: [[3, 2, 4, 1, 4, 4, 2, 3, 3, 4]], last: 4 }, breaks: 'Asking only for posts in rows above or below. Everything happens in the same row.', catches: ['Leaves out posts in the same row'] },
    { name: 'One column', in: { posts: [[3], [3], [2], [4], [1], [1], [5], [2]], last: 3 }, breaks: 'Going down only. From the 1 in the middle the way up is the better one.', catches: ['Looks only at posts above'] },
    { name: 'The stamp in the middle is missing', in: { posts: [[1, 1, 3], [4, 3, 4]], last: 4 }, breaks: 'Going from 1 straight to 3 because no 2 is there. The card cannot be filled.', catches: ['Passes over a missing stamp'] },
    { name: 'The last stamp is missing', in: { posts: [[2, 1], [1, 2], [3, 3]], last: 4 }, breaks: 'Stopping at the largest number in the park. The card asks for a 4, and 3 is not enough.', catches: ['Passes over a missing stamp'] },
    { name: 'The first stamp is missing', in: { posts: [[2, 3], [3, 2]], last: 2 }, breaks: 'Beginning at the lowest number there is. Without a 1 no card can be begun.', catches: ['Passes over a missing stamp'] },
    { name: 'A longer first part', in: { posts: [[4, 4, 2, 4], [4, 4, 1, 4], [4, 4, 4, 4], [4, 2, 4, 4], [3, 4, 4, 4]], last: 3 }, breaks: 'Going on from the nearest 2 only. The other one is 2 steps further from the start and much nearer to the 3.', catches: ['Goes on only from the cheapest posts'] },
    { name: 'Three places to begin', in: { posts: [[1, 4, 1, 4, 1], [4, 4, 4, 4, 4], [2, 4, 4, 4, 4]], last: 2 }, breaks: 'Keeping only one of several posts that are equally good. Each of the three is the best one in its own part of the park.', catches: ['Drops posts without counting the columns'] },
    { name: 'Up and to the left', in: { posts: [[3, 4, 4, 4], [4, 4, 2, 4], [4, 4, 4, 1]], last: 3 }, breaks: 'Passing on steps only to the right and down. This walk goes the other way each time.', catches: ['Looks only at posts above'] },
    { name: 'Twenty rows of twenty', size: 20, make: (r, n) => ({ posts: table(n, n, () => r.int(1, 8)), last: 7 }), breaks: 'Taking the smallest of the four sums with plus and minus. With the wrong sign a far post looks like a near one.', catches: ['Takes the smallest of four sums', 'Drops posts without counting the columns'] },
    { name: 'One very long row', size: 500, make: (r, n) => ({ posts: table(1, n, () => r.int(1, 6)), last: 6 }), breaks: 'Mixing up rows and columns. The park has 500 columns, but just one row.', catches: ['Leaves out posts in the same row'] },
    { name: 'Largest size, two stamps', size: 500, make: 'worst', breaks: 'Comparing each 1 with each 2. There are about 125,000 of both, so that makes more than 15 billion pairs.', catches: ['every-pair'] },
    { name: 'Largest size, five stamps', size: 500, make: 'random', breaks: 'Comparing all pairs of two neighbouring numbers. Four times 2.5 billion pairs are still too many.', catches: ['every-pair'] },
    { name: 'Largest size, 300 of each', size: 500, make: (r, n) => { const all = r.shuffle(range(0, n * n)), each = Math.ceil(n * 0.6); return { posts: table(n, n, (i, k) => 1 + Math.floor(all[i * n + k] / each)), last: Math.ceil((n * n) / each) } }, breaks: 'Filling a map of the whole park for every number. With 834 numbers that makes more than 200 million squares, some of them four times.', catches: ['every-pair: python'] },
    { name: 'Largest size, each number once', size: 500, make: (r, n) => ({ posts: mixed(r, n), last: n * n }), want: along, breaks: 'Doing any work for all columns or rows at each number. There are 250,000 numbers, and each has a single post.' },
  ],
  random(r, n) {
    if (n) return { posts: table(n, n, () => r.int(1, 5)), last: 5 }
    const rows = r.int(1, 5), cols = r.int(1, 6), most = r.int(1, 5)
    return { posts: table(rows, cols, () => r.int(1, most)), last: r.chance(0.8) ? r.int(1, most) : most + 1 }
  },
  worst: (n) => ({ posts: table(n, n, (i, k) => 1 + (((i * 7919 + k * 104729 + i * k) >> 2) & 1)), last: 2 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare each post with all of the number before',
      time: 'O((r · c)²)', space: 'O(r · c)', growth: false,
      cost: 'If a stamp hangs on a posts and the next on b posts, that makes a · b pairs. With only two different numbers in the largest park these are more than 15 billion.',
      idea: [
        'Sort the posts by their number first, so that all places with the same stamp stand in one list.',
        'Each post with a 1 takes 0 steps. For every post with a 2, go through all posts with a 1, add the distance to the steps that lead there, and keep the smallest sum. Then do the same for the 3s with the steps of the 2s, and so on. The smallest number at the last stamp is the answer.',
      ],
      right: 'The best walk to a post comes from some post with the number before, and up to there it is the best walk too, or it could be made shorter. All of these posts are tried.',
      use: 'When each number hangs on a few posts only. With 300 posts for each it is still quick in a fast language.',
      views: { posts: { type: 'grid', label: 'numbers of the stamps' }, steps: { type: 'grid', label: 'fewest steps to each post' } },
      *steps({ posts, last }) {
        const rows = posts.length, cols = posts[0].length, frame = { top: range(0, cols), left: range(0, rows) }, known = table(rows, cols, () => '')
        const places = range(0, last + 1).map((x) => placesOf(posts, x)), lost = range(1, last + 1).find((x) => !places[x].length)
        const draw = (at, say, vars, tone, marks = {}) => ({ at, say, vars, posts: { ...frame, rows: posts, tone }, steps: { ...frame, rows: known.map((row) => [...row]), tone: marks } })
        yield draw('sort', `Sort the posts by their number. ${some(places[1].length, 'post')} ${places[1].length === 1 ? 'has' : 'have'} a 1.`, {}, { now: places[1] })
        if (lost) { yield draw('missing', `No post has the stamp ${lost}, so the card cannot be filled. The answer is -1.`, {}, {}); return -1 }
        for (const [r, c] of places[1]) known[r][c] = 0
        yield draw('begin', `You may begin at ${places[1].length === 1 ? 'this 1, so it takes' : 'any 1, so each of them takes'} 0 steps.`, {}, { now: places[1] }, { good: places[1] })
        for (let stamp = 2; stamp <= last; stamp++) for (const p of places[stamp]) {
          const sums = places[stamp - 1].map((q) => known[q[0]][q[1]] + far(p, q)), low = Math.min(...sums), q = places[stamp - 1][sums.indexOf(low)]
          known[p[0]][p[1]] = low
          yield draw('look', `The ${stamp} in row ${p[0]}, column ${p[1]}: ${sums.length === 1 ? `one ${stamp - 1} to come from` : `the best of ${sums.length} is the ${stamp - 1} in row ${q[0]}, column ${q[1]}`}. That makes ${known[q[0]][q[1]]} + ${far(p, q)} = ${low} steps.`, { stamp }, { now: [p], good: [q], pair: places[stamp - 1].filter((x) => x !== q) }, { now: [p], good: [q] })
        }
        const ends = places[last], low = Math.min(...ends.map(([r, c]) => known[r][c]))
        yield draw('end', `The smallest number at a post with the last stamp, ${last}, is ${low}. That is the answer.`, {}, { good: ends.filter(([r, c]) => known[r][c] === low) }, { good: ends.filter(([r, c]) => known[r][c] === low) })
        return low
      },
      code: {
        python: `
def fewest_steps(posts, last):
    places = [[] for _ in range(last + 1)]           #@ sort
    for r, row in enumerate(posts):                  #@ sort
        for c, x in enumerate(row):                  #@ sort
            if x <= last:                            #@ sort
                places[x].append((r, c))             #@ sort
    if not all(places[1:]):
        return -1                                    #@ missing
    steps = [0] * len(places[1])                     #@ begin
    for stamp in range(2, last + 1):
        old = list(zip(places[stamp - 1], steps))
        steps = [min(s + abs(r - a) + abs(c - b) for (a, b), s in old)     #@ look
                 for r, c in places[stamp]]          #@ look
    return min(steps)                                #@ end
`,
        js: `
function fewestSteps(posts, last) {
  const places = Array.from({ length: last + 1 }, () => []);       //@ sort
  for (let r = 0; r < posts.length; r++) {           //@ sort
    for (let c = 0; c < posts[r].length; c++) {      //@ sort
      if (posts[r][c] <= last) places[posts[r][c]].push([r, c]);   //@ sort
    }
  }
  for (let x = 1; x <= last; x++) {
    if (places[x].length === 0) return -1;           //@ missing
  }
  let steps = places[1].map(() => 0);                //@ begin
  for (let stamp = 2; stamp <= last; stamp++) {
    const old = places[stamp - 1];
    steps = places[stamp].map(([r, c]) => {          //@ look
      let best = Infinity;                           //@ look
      for (let j = 0; j < old.length; j++) {         //@ look
        const way = Math.abs(r - old[j][0]) + Math.abs(c - old[j][1]);     //@ look
        best = Math.min(best, steps[j] + way);       //@ look
      }
      return best;                                   //@ look
    });
  }
  return steps.reduce((a, b) => Math.min(a, b));     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestSteps(int[][] posts, int last) {
    List<List<int[]>> places = new ArrayList<>();    //@ sort
    for (int x = 0; x <= last; x++) places.add(new ArrayList<>());         //@ sort
    for (int r = 0; r < posts.length; r++) {         //@ sort
      for (int c = 0; c < posts[r].length; c++) {    //@ sort
        if (posts[r][c] <= last) places.get(posts[r][c]).add(new int[] {r, c});        //@ sort
      }
    }
    for (int x = 1; x <= last; x++) {
      if (places.get(x).isEmpty()) return -1;        //@ missing
    }
    int[] steps = new int[places.get(1).size()];     //@ begin
    for (int stamp = 2; stamp <= last; stamp++) {
      List<int[]> old = places.get(stamp - 1), fresh = places.get(stamp);
      int[] best = new int[fresh.size()];            //@ look
      for (int i = 0; i < best.length; i++) {        //@ look
        int r = fresh.get(i)[0], c = fresh.get(i)[1];              //@ look
        best[i] = Integer.MAX_VALUE;                 //@ look
        for (int j = 0; j < steps.length; j++) {     //@ look
          int way = Math.abs(r - old.get(j)[0]) + Math.abs(c - old.get(j)[1]);         //@ look
          best[i] = Math.min(best[i], steps[j] + way);             //@ look
        }
      }
      steps = best;
    }
    return Arrays.stream(steps).min().getAsInt();    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int fewestSteps(const vector<vector<int>>& posts, int last) {
  vector<vector<array<int, 2>>> places(last + 1);    //@ sort
  for (int r = 0; r < (int)posts.size(); r++) {      //@ sort
    for (int c = 0; c < (int)posts[r].size(); c++) { //@ sort
      if (posts[r][c] <= last) places[posts[r][c]].push_back({r, c});      //@ sort
    }
  }
  for (int x = 1; x <= last; x++) {
    if (places[x].empty()) return -1;                //@ missing
  }
  vector<int> steps(places[1].size());               //@ begin
  for (int stamp = 2; stamp <= last; stamp++) {
    auto &old = places[stamp - 1], &fresh = places[stamp];
    vector<int> best(fresh.size(), INT_MAX);         //@ look
    for (size_t i = 0; i < fresh.size(); i++) {      //@ look
      for (size_t j = 0; j < old.size(); j++) {      //@ look
        int way = abs(fresh[i][0] - old[j][0]) + abs(fresh[i][1] - old[j][1]);         //@ look
        best[i] = min(best[i], steps[j] + way);      //@ look
      }
    }
    steps = best;
  }
  return *min_element(steps.begin(), steps.end());   //@ end
}
`,
      },
    },
    {
      id: 'two-neighbours-on-a-line',
      name: 'Keep a line of useful posts, ask two of them',
      time: 'O(r · c · log c)', space: 'O(r · c)', growth: false,
      cost: 'Each post comes onto the line twice and leaves it at most twice, and twice it asks its two neighbours there. Finding the place takes up to 9 halvings of at most 500 columns, so the largest park needs a few million steps.',
      idea: [
        'Go down the rows once, and for each post with the new number look only at old posts in its row or above. Then go up once and do the same with those below. The better of the two counts.',
        'On the way down every old post above costs one more step with each row, all in the same way. So write down its steps minus its row. Only the columns make a difference now.',
        'Keep the old posts on a line, sorted by column. A new one pushes out each neighbour that needs at least as many steps as the new one plus the columns between them: it is never better again. Of those that stay, each is the best one at its own column, so only the nearest to the left and the nearest to the right have to be asked.',
      ],
      right: 'A post that is pushed out can always be replaced by the new one at no extra cost. The new one itself is never useless: whoever got to another post with the same number could have walked on to this one. Now take two posts on the line, both to the left of the column you ask for. The nearer one is better at its own column, and from there on both cost one more with each column, so it stays better. The same holds on the right.',
      use: 'Whenever the best place to come from has to be found and the cost grows evenly with the distance. Changing the order, here row by row in both directions, often takes one direction out of the question.',
      views: { posts: { type: 'grid', label: 'numbers of the stamps' }, line: { type: 'grid', label: 'the line: steps when you get to this row' }, steps: { type: 'grid', label: 'fewest steps to each post' } },
      *steps({ posts, last }) {
        const rows = posts.length, cols = posts[0].length, frame = { top: range(0, cols), left: range(0, rows) }, known = table(rows, cols, () => '')
        const places = range(0, last + 1).map((x) => placesOf(posts, x)), lost = range(1, last + 1).find((x) => !places[x].length)
        const draw = (at, say, vars, tone, line, marks = {}) => ({ at, say, vars, posts: { ...frame, rows: posts, tone }, line: { rows: [range(0, cols).map((c) => line.find((p) => p.c === c)?.now ?? '')], top: range(0, cols), left: [''], tone: { pair: line.map((p) => [0, p.c]) } }, steps: { ...frame, rows: known.map((row) => [...row]), tone: marks } })
        yield draw('sort', `Sort the posts by their number. ${some(places[1].length, 'post')} ${places[1].length === 1 ? 'has' : 'have'} a 1.`, {}, { now: places[1] }, [])
        if (lost) { yield draw('missing', `No post has the stamp ${lost}, so the card cannot be filled. The answer is -1.`, {}, {}, []); return -1 }
        for (const [r, c] of places[1]) known[r][c] = 0
        yield draw('begin', `You may begin at ${places[1].length === 1 ? 'this 1, so it takes' : 'any 1, so each of them takes'} 0 steps.`, {}, { now: places[1] }, [], { good: places[1] })
        for (let stamp = 2; stamp <= last; stamp++) {
          for (const way of [1, -1]) {
            const waiting = way > 0 ? [...places[stamp - 1]] : [...places[stamp - 1]].reverse(), order = [...new Set(places[stamp].map(([r]) => r))], name = way > 0 ? 'Down' : 'Up'
            if (way < 0) order.reverse()
            let line = []
            if (waiting[0][0] * way > order.at(-1) * way) {
              yield draw('ask', `${name}: no ${stamp - 1} stands in the row of a ${stamp} or ${way > 0 ? 'above' : 'below'} it, so the line stays empty.`, { stamp }, { now: places[stamp], bad: places[stamp - 1] }, [], { now: places[stamp].filter(([r, c]) => known[r][c] !== '') })
              continue
            }
            for (const row of order) {
              let came = 0, dropped = false
              while (waiting.length && waiting[0][0] * way <= row * way) {
                const [a, b] = waiting.shift(), key = known[a][b] - a * way
                came++
                const left = line.filter((p) => key + Math.abs(p.c - b) > p.key)
                dropped ||= left.length < line.length
                line = [...left, { a, c: b, key }].sort((p, q) => p.c - q.c)
              }
              const targets = places[stamp].filter(([r]) => r === row), shown = line.map((p) => ({ ...p, now: p.key + row * way }))
              if (!line.length) continue
              const found = targets.map(([, c]) => Math.min(...shown.map((p) => p.now + Math.abs(p.c - c)))), better = targets.filter(([r, c], i) => known[r][c] === '' || found[i] < known[r][c])
              targets.forEach(([r, c], i) => { known[r][c] = Math.min(known[r][c] === '' ? Infinity : known[r][c], found[i]) })
              const news = came ? `${some(came, 'post')} with ${stamp - 1} ${came === 1 ? 'comes' : 'come'}, ${colsOf(line.map((p) => p.c))} ${line.length === 1 ? 'stays' : 'stay'} on the line` : 'nobody new comes to the line'
              yield draw([...(came ? ['join'] : []), ...(dropped ? ['drop'] : []), 'ask'], `${name}, row ${row}: ${news}. The ${stamp}${targets.length > 1 ? 's' : ''} in ${colsOf(targets.map(([, c]) => c))} ${targets.length > 1 ? 'find' : 'finds'} ${join(found)} steps${better.length ? '' : ', no better than before'}.`, { stamp }, { now: targets, pair: line.map((p) => [p.a, p.c]) }, shown, { [better.length ? 'good' : 'now']: better.length ? better : targets })
            }
          }
        }
        const ends = places[last], low = Math.min(...ends.map(([r, c]) => known[r][c])), best = ends.filter(([r, c]) => known[r][c] === low)
        yield draw('end', `The smallest number at a post with the last stamp, ${last}, is ${low}. That is the answer.`, {}, { good: best }, [], { good: best })
        return low
      },
      code: {
        python: `
from bisect import bisect_left

def carry(old, steps, new, best, way):
    cols, keys = [], []                              # the line, sorted by column
    old, steps = old[::way], steps[::way]
    j = 0
    for i in range(len(new))[::way]:
        r, c = new[i]
        while j < len(old) and old[j][0] * way <= r * way:         #@ join
            (a, b), key = old[j], steps[j] - old[j][0] * way       #@ join
            j += 1                                   #@ join
            left = right = bisect_left(cols, b)      #@ join
            while right < len(cols) and key + cols[right] - b <= keys[right]:
                right += 1                           #@ drop
            while left and key + b - cols[left - 1] <= keys[left - 1]:
                left -= 1                            #@ drop
            cols[left:right], keys[left:right] = [b], [key]        #@ join
        at = bisect_left(cols, c)                    #@ ask
        if at < len(cols):                           #@ ask
            best[i] = min(best[i], keys[at] + cols[at] - c + r * way)      #@ ask
        if at:                                       #@ ask
            best[i] = min(best[i], keys[at - 1] + c - cols[at - 1] + r * way)          #@ ask

def fewest_steps(posts, last):
    places = [[] for _ in range(last + 1)]           #@ sort
    for r, row in enumerate(posts):                  #@ sort
        for c, x in enumerate(row):                  #@ sort
            if x <= last:                            #@ sort
                places[x].append((r, c))             #@ sort
    if not all(places[1:]):
        return -1                                    #@ missing
    steps = [0] * len(places[1])                     #@ begin
    for stamp in range(2, last + 1):
        best = [10**9] * len(places[stamp])
        carry(places[stamp - 1], steps, places[stamp], best, 1)    # down
        carry(places[stamp - 1], steps, places[stamp], best, -1)   # up
        steps = best
    return min(steps)                                #@ end
`,
        js: `
function firstFrom(cols, c) {                        // the first column that is not before c
  let low = 0, high = cols.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (cols[mid] < c) low = mid + 1;
    else high = mid;
  }
  return low;
}

function carry(old, steps, fresh, best, way) {
  const cols = [], keys = [];                        // the line, sorted by column
  const place = (k, size) => (way > 0 ? k : size - 1 - k);
  let j = 0;
  for (let k = 0; k < fresh.length; k++) {
    const i = place(k, fresh.length), [r, c] = fresh[i];
    while (j < old.length && old[place(j, old.length)][0] * way <= r * way) {      //@ join
      const from = place(j++, old.length), [a, b] = old[from];     //@ join
      const key = steps[from] - a * way;             //@ join
      let right = firstFrom(cols, b), left = right;  //@ join
      while (right < cols.length && key + cols[right] - b <= keys[right]) {
        right++;                                     //@ drop
      }
      while (left > 0 && key + b - cols[left - 1] <= keys[left - 1]) {
        left--;                                      //@ drop
      }
      cols.splice(left, right - left, b);            //@ join
      keys.splice(left, right - left, key);          //@ join
    }
    const at = firstFrom(cols, c);                   //@ ask
    if (at < cols.length) {                          //@ ask
      best[i] = Math.min(best[i], keys[at] + cols[at] - c + r * way);      //@ ask
    }
    if (at > 0) {                                    //@ ask
      best[i] = Math.min(best[i], keys[at - 1] + c - cols[at - 1] + r * way);      //@ ask
    }
  }
}

function fewestSteps(posts, last) {
  const places = Array.from({ length: last + 1 }, () => []);       //@ sort
  for (let r = 0; r < posts.length; r++) {           //@ sort
    for (let c = 0; c < posts[r].length; c++) {      //@ sort
      if (posts[r][c] <= last) places[posts[r][c]].push([r, c]);   //@ sort
    }
  }
  for (let x = 1; x <= last; x++) {
    if (places[x].length === 0) return -1;           //@ missing
  }
  let steps = places[1].map(() => 0);                //@ begin
  for (let stamp = 2; stamp <= last; stamp++) {
    const best = places[stamp].map(() => Infinity);
    carry(places[stamp - 1], steps, places[stamp], best, 1);       // down
    carry(places[stamp - 1], steps, places[stamp], best, -1);      // up
    steps = best;
  }
  return steps.reduce((a, b) => Math.min(a, b));     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void carry(List<int[]> old, int[] steps, List<int[]> fresh, int[] best, int way) {
    TreeMap<Integer, Integer> line = new TreeMap<>();              // column and key
    int j = 0;
    for (int k = 0; k < best.length; k++) {
      int i = way > 0 ? k : best.length - 1 - k;
      int r = fresh.get(i)[0], c = fresh.get(i)[1];
      while (j < steps.length) {                     //@ join
        int from = way > 0 ? j : steps.length - 1 - j;             //@ join
        int a = old.get(from)[0], b = old.get(from)[1];            //@ join
        if (a * way > r * way) break;                //@ join
        j++;                                         //@ join
        int key = steps[from] - a * way;             //@ join
        var right = line.ceilingEntry(b);            //@ join
        while (right != null && key + right.getKey() - b <= right.getValue()) {
          line.remove(right.getKey());               //@ drop
          right = line.ceilingEntry(b);              //@ drop
        }
        var left = line.floorEntry(b);               //@ join
        while (left != null && key + b - left.getKey() <= left.getValue()) {
          line.remove(left.getKey());                //@ drop
          left = line.floorEntry(b);                 //@ drop
        }
        line.put(b, key);                            //@ join
      }
      var right = line.ceilingEntry(c);              //@ ask
      var left = line.floorEntry(c);                 //@ ask
      if (right != null) {                           //@ ask
        best[i] = Math.min(best[i], right.getValue() + right.getKey() - c + r * way);  //@ ask
      }
      if (left != null) {                            //@ ask
        best[i] = Math.min(best[i], left.getValue() + c - left.getKey() + r * way);    //@ ask
      }
    }
  }

  static int fewestSteps(int[][] posts, int last) {
    List<List<int[]>> places = new ArrayList<>();    //@ sort
    for (int x = 0; x <= last; x++) places.add(new ArrayList<>());         //@ sort
    for (int r = 0; r < posts.length; r++) {         //@ sort
      for (int c = 0; c < posts[r].length; c++) {    //@ sort
        if (posts[r][c] <= last) places.get(posts[r][c]).add(new int[] {r, c});        //@ sort
      }
    }
    for (int x = 1; x <= last; x++) {
      if (places.get(x).isEmpty()) return -1;        //@ missing
    }
    int[] steps = new int[places.get(1).size()];     //@ begin
    for (int stamp = 2; stamp <= last; stamp++) {
      int[] best = new int[places.get(stamp).size()];
      Arrays.fill(best, Integer.MAX_VALUE);
      carry(places.get(stamp - 1), steps, places.get(stamp), best, 1);     // down
      carry(places.get(stamp - 1), steps, places.get(stamp), best, -1);    // up
      steps = best;
    }
    return Arrays.stream(steps).min().getAsInt();    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <climits>
#include <iterator>
#include <map>
#include <vector>
using namespace std;

typedef vector<array<int, 2>> Places;

void carry(const Places& old, const vector<int>& steps, const Places& fresh,
           vector<int>& best, int way) {
  map<int, int> line;                                // column and key
  int j = 0, many = old.size(), size = fresh.size();
  for (int k = 0; k < size; k++) {
    int i = way > 0 ? k : size - 1 - k;
    int r = fresh[i][0], c = fresh[i][1];
    while (j < many) {                               //@ join
      int from = way > 0 ? j : many - 1 - j;         //@ join
      int a = old[from][0], b = old[from][1];        //@ join
      if (a * way > r * way) break;                  //@ join
      j++;                                           //@ join
      int key = steps[from] - a * way;               //@ join
      auto right = line.lower_bound(b);              //@ join
      while (right != line.end() && key + right->first - b <= right->second) {
        right = line.erase(right);                   //@ drop
      }
      while (right != line.begin()) {
        auto left = prev(right);
        if (key + b - left->first > left->second) break;
        line.erase(left);                            //@ drop
      }
      line[b] = key;                                 //@ join
    }
    auto right = line.lower_bound(c);                //@ ask
    if (right != line.end()) {                       //@ ask
      best[i] = min(best[i], right->second + right->first - c + r * way);  //@ ask
    }
    if (right != line.begin()) {                     //@ ask
      auto left = prev(right);                       //@ ask
      best[i] = min(best[i], left->second + c - left->first + r * way);    //@ ask
    }
  }
}

int fewestSteps(const vector<vector<int>>& posts, int last) {
  vector<Places> places(last + 1);                   //@ sort
  for (int r = 0; r < (int)posts.size(); r++) {      //@ sort
    for (int c = 0; c < (int)posts[r].size(); c++) { //@ sort
      if (posts[r][c] <= last) places[posts[r][c]].push_back({r, c});      //@ sort
    }
  }
  for (int x = 1; x <= last; x++) {
    if (places[x].empty()) return -1;                //@ missing
  }
  vector<int> steps(places[1].size());               //@ begin
  for (int stamp = 2; stamp <= last; stamp++) {
    vector<int> best(places[stamp].size(), INT_MAX);
    carry(places[stamp - 1], steps, places[stamp], best, 1);       // down
    carry(places[stamp - 1], steps, places[stamp], best, -1);      // up
    steps = best;
  }
  return *min_element(steps.begin(), steps.end());   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Goes on only from the cheapest posts', js: quick({ from: 'old.map((_, i) => i).filter((i) => steps[i] === low)' }) },
    { name: 'Looks only at posts above', js: quick({ ways: '[1]' }) },
    {
      name: 'Takes the smallest of four sums',
      js: `
function fewestSteps(posts, last) {
  const places = Array.from({ length: last }, () => []);
  posts.forEach((row, r) => row.forEach((x, c) => { if (x <= last) places[x - 1].push([r, c]); }));
  if (places.some((list) => !list.length)) return -1;
  let steps = places[0].map(() => 0);
  for (let x = 1; x < last; x++) {
    const low = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([s, t]) => [s, t, places[x - 1].reduce((m, [a, b], i) => Math.min(m, steps[i] - s * a - t * b), 1e9)]);
    steps = places[x].map(([r, c]) => Math.min(...low.map(([s, t, m]) => m + s * r + t * c)));
  }
  return steps.reduce((a, b) => Math.min(a, b), 1e9);
}
`,
    },
    { name: 'Passes over a missing stamp', js: quick({ lost: '{ const some = places.filter((list) => list.length); places.splice(0, last, ...some); if (!places.length) return -1; }' }) },
    { name: 'Leaves out posts in the same row', js: quick({ early: '<' }) },
    { name: 'Drops posts without counting the columns', js: quick({ gap: '() => 0' }) },
  ],
  mistakes: [
    { title: 'Only the cheapest posts go on', text: 'The 2 that is nearest to the start can lie far away from every 3. Each post has to keep its own number of steps until the next stamp is done.', wrong: 'Goes on only from the cheapest posts', shows: { posts: [[2, 1, 4, 2, 3]], last: 3 } },
    { title: 'A distance is the largest of four sums', text: 'The distance is the largest of the sums with plus and minus, not the smallest. So you may not take the lowest of them over all posts. Each pair of signs counts only for posts that lie on that side.', wrong: 'Takes the smallest of four sums', shows: { posts: [[1, 4, 2]], last: 2 } },
    { title: 'Only one direction', text: 'Going down the rows finds only posts above. Those below need a second walk, from the last row upwards.', wrong: 'Looks only at posts above', shows: { posts: [[2, 4], [4, 1]], last: 2 } },
    { title: 'The same row comes first', text: 'All old posts of a row have to be on the line before the new ones in this row ask. Otherwise a neighbour in the same row is never found, in neither direction.', wrong: 'Leaves out posts in the same row', shows: { posts: [[1, 2]], last: 2 } },
    { title: 'Pushing out too much', text: 'A post may go only if the new one reaches its column with as many steps or fewer. If you compare the steps alone, only one of several good posts stays, even when they are far apart.', wrong: 'Drops posts without counting the columns', shows: { posts: [[1, 4, 4, 1], [2, 4, 4, 4]], last: 2 } },
  ],
  questions: [
    { q: 'How do I get the walk itself?', a: 'Keep for each post the one it was reached from. The line can hold this beside the steps. Then go back from the best post with the last stamp, and turn the list round.' },
    { q: 'Would a map of the whole park for each number work too?', a: 'For a few numbers, yes: two walks over each row and each column carry the steps to all squares. But it costs 250,000 squares for every number, no matter how few posts it has. You could take it only where there are more pairs than squares.' },
    { q: 'What if you may also step diagonally?', a: 'Then the larger of the two differences counts. Turn the park by 45 degrees: with row plus column and row minus column as the new places, the largest difference becomes a sum of two, and the same walk works at half the distance.' },
    { q: 'What if some posts cost extra steps?', a: 'Then a new post can be worse than its neighbours even at its own column. Look for that before it comes onto the line, and leave it out.' },
    { q: 'Is there a way without the line?', a: 'Yes, with a tree over the columns that gives the smallest key up to a column and from a column on. It needs about 9 looks where the line needs two, and it has to be emptied after every number.' },
    { q: 'Why can the lists be used as they are, without sorting?', a: 'The park is read row by row, so every list is sorted by rows from the start. For the way up it is read from its end.' },
  ],
  related: ['largest-distance-walking-along-streets', 'cheapest-way-from-the-top-row-to-the-bottom-row', 'minutes-until-all-are-reached'],
}
