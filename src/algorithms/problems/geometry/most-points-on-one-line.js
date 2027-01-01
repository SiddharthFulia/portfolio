const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const name = (p) => `(${p[0]}, ${p[1]})`
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
// The way from a to p, turned so that it leads to the right or straight up
const way = (a, p) => { const dx = p[0] - a[0], dy = p[1] - a[1]; return dx < 0 || (dx === 0 && dy < 0) ? [-dx || 0, -dy || 0] : [dx, dy] }
const short = ([dx, dy]) => { const g = gcd(dx, dy) || 1; return [dx / g, dy / g] }
// The posts after i in groups that lie on one line with it, and those at its own place
function groups(points, i) {
  const map = new Map(), twins = [i]
  for (let j = i + 1; j < points.length; j++) {
    if (same(points[i], points[j])) { twins.push(j); continue }
    const key = short(way(points[i], points[j])).join(', ')
    map.set(key, [...(map.get(key) ?? []), j])
  }
  return { map, twins, most: [...map.values()].reduce((a, b) => (b.length > a.length ? b : a), []) }
}
// A line through all posts of a group: from the outermost one to the next, and so on
const along = (points, list, look) => { const row = [...list].sort((i, j) => points[i][0] - points[j][0] || points[i][1] - points[j][1]).filter((i, k, all) => !k || !same(points[i], points[all[k - 1]])); return row.slice(1).map((j, k) => [row[k], j, look]) }
const lines = (list) => { const seen = new Set(); return list.filter(([i, j]) => { const key = i < j ? `${i} ${j}` : `${j} ${i}`; return i !== j && !seen.has(key) && seen.add(key) }) }

export default {
  rank: 423,
  title: 'Most points on one line',
  known: ['collinear points', 'hash map of slopes'],
  also: ['max points on a straight line', 'largest set of collinear points'],
  level: 'hard',
  sections: ['hashing'],
  tags: ['geometry', 'hash map', 'maths'],
  topics: ['hash-tables', 'sorting'],
  about: 'How many of the given points can one straight line hit, without trusting rounded slopes?',

  task: [
    'On a field, archaeologists have found the holes of old wooden posts. They think that a long straight wall stood there once, and that other posts belonged to sheds and fences. The wall probably ran where most of the posts lie in one straight line.',
    '`posts` holds the place of each hole as `[x, y]`, in no special order. Return the largest number of posts that lie exactly on one straight line. If several posts were found at the same place, in different depths, each of them counts.',
  ],
  call: {
    name: 'longestWall',
    takes: { posts: { type: 'int[][]', label: 'Places of the posts', min: -30000000, max: 30000000, least: 1, upTo: 1000, wide: 2, most: 8 } },
    gives: 'int',
    valid: ({ posts }) => (posts.some((p) => p.length !== 2) ? 'Every place needs exactly two numbers, x and y.' : undefined),
  },
  examples: [
    { in: { posts: [[5, 3], [2, 6], [1, 1], [8, 1], [9, 5], [6, 7], [3, 2]] }, out: 4, why: '(1, 1), (3, 2), (5, 3) and (9, 5) lie on a line that rises by 1 on every 2. No line hits five posts.' },
    { in: { posts: [[4, 0], [4, 7], [1, 3], [4, 4], [8, 5]] }, out: 3, why: 'Three posts stand at x = 4, on an upright line.' },
    { in: { posts: [[2, 2], [6, 5], [2, 2]] }, out: 3, why: 'Two posts share the place (2, 2). The line from there to (6, 5) hits all three.' },
  ],
  limits: [
    { is: '1 to 1,000 posts', so: 'There are 499,500 pairs. Looking at each pair once is fine, comparing each pair with all posts takes 500 million looks.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'Two directions can differ so little that a rounded slope shows the same digits for both.' },
  ],
  hints: [
    'Stand at one post of the wall and look at the other posts of the wall. What do all these views have in common?',
    'How do you write down a direction so that 4 to the right and 2 up is the same as 2 to the right and 1 up?',
    'And how do you make sure that a view to the left and one to the right along the same line count together?',
  ],
  asks: {
    views: { field: { type: 'plane', label: 'the field from above' } },
    *steps({ posts: points }) {
      yield { say: 'Seven post holes on a field. Which straight line hits the most of them?', field: { points } }
      yield { say: 'A line through (1, 1) and (8, 1) hits only these two. Any two posts lie on one line, so 2 is nothing special.', field: { points, lines: [[2, 3, 'now']], tone: { now: [2, 3] } } }
      yield { say: 'The line through (2, 6) and (6, 7) has no third post either.', field: { points, lines: [[2, 3, 'gone'], [1, 5, 'now']], tone: { now: [1, 5] } } }
      yield { say: 'The line from (1, 1) to (9, 5) also hits (3, 2) and (5, 3). That makes 4, and no line has more.', field: { points, lines: along(points, [0, 2, 4, 6], 'good'), tone: { good: [0, 2, 4, 6] } } }
    },
  },
  cases: [
    { name: 'A single post', in: { posts: [[7, 7]] } },
    { name: 'All at one place', in: { posts: [[3, 4], [3, 4], [3, 4], [3, 4]] } },
    { name: 'Two places, both found twice', in: { posts: [[1, 6], [5, 2], [1, 6], [5, 2], [4, 9]] } },
    { name: 'Falling lines, first post in the middle', in: { posts: [[4, 4], [2, 5], [8, 2], [6, 3], [0, 6], [4, 0]] } },
    { name: 'Upright and level, crossing in one post', in: { posts: [[3, 3], [3, 0], [0, 3], [7, 3], [3, 8], [3, 6]] } },
    { name: 'Steep steps from the first post', in: { posts: [[0, 0], [1, 2001], [2, 1001], [3, 1]] } },
    { name: 'A grid of three by three, one missing', in: { posts: [[0, 0], [4, 0], [8, 4], [0, 4], [4, 4], [8, 8], [0, 8], [4, 8]] } },
    { name: 'Nearly one direction', in: { posts: [[0, 0], [2000, 2001], [2001, 2002], [2002, 2003]] } },
    { name: 'The smallest difference of all', in: { posts: [[-30000000, -30000000], [30000000, 29999999], [29999999, 29999998], [0, 5]] } },
    { name: 'Nearly level', in: { posts: [[0, 0], [9000000, 1], [8000000, 1], [7000000, 1], [-9000000, -1]] } },
  ],
  large: [300, 1000],
  random(r, n) {
    if (n) {
      const step = [r.int(1, 90), r.int(-90, 90)], from = [r.int(-900, 900), r.int(-900, 900)], wall = r.int(Math.floor(n / 5), Math.floor(n / 3))
      return { posts: r.shuffle(range(0, n).map((i) => { if (i >= wall) return [r.int(-30000000, 30000000), r.int(-30000000, 30000000)]; const k = r.int(-300000, 300000); return [from[0] + k * step[0], from[1] + k * step[1]] })) }
    }
    const posts = r.list(r.int(2, 8), () => [r.int(0, 9), r.int(0, 8)])
    if (posts.length > 4 && r.chance(0.6)) {
      const [a, step] = [[r.int(0, 3), r.int(0, 4)], r.pick([[2, 1], [1, 1], [3, 2], [1, 0], [0, 1], [2, -1], [3, 1]])]
      for (const [i, k] of [0, 1, 2, 3].entries()) { const p = [a[0] + k * step[0], a[1] + k * step[1]]; if (p[0] < 10 && p[1] >= 0 && p[1] < 10) posts[i] = p }
    }
    if (r.chance(0.25)) posts[posts.length - 1] = [...posts[0]]
    return { posts: r.shuffle(posts) }
  },
  worst: (n) => ({ posts: range(0, n).map((i) => [((i * 7919 + 13) % 30011) * 1999 - 29990000, ((i * i * 31 + i * 577) % 29989) * 1997 - 29940000]) }),

  approaches: [
    {
      id: 'a-line-through-every-pair',
      name: 'Draw a line through every pair and count',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are n² / 2 pairs, and for each of them all n posts are tested.',
      idea: [
        'Any line with at least two different places is fixed by two of its posts. So draw a line through each pair and count how many posts lie on it.',
        'A post p is on the line through a and b if the triangle between the three has no area. Twice the area is a difference of two products, `(bx - ax) · (py - ay) - (by - ay) · (px - ax)`, with whole numbers only. Two posts at the same place fix no line, so leave such a pair out. But count how many posts stand at one place, in case there is only this place.',
      ],
      right: 'The best line hits posts at two different places or at one place only. In the first case it is drawn when its first two different posts are the pair, and all of its posts are counted then. In the second case all posts are at one place, and this number is counted as well. No line gets more than it has.',
      use: 'For up to a hundred posts, and to test the faster ways. It counts the same line again for every pair of its posts.',
      views: { field: { type: 'plane', label: 'all lines from one post, and the fullest one' } },
      *steps({ posts: points }) {
        const n = points.length
        let best = 1, wall = [0]
        yield { at: 'start', say: `The fullest line is looked for. Take each post with each one after it, draw the line and test all ${n} posts.`, vars: { best }, field: { points } }
        for (let i = 0; i < n; i++) {
          const { map, twins } = groups(points, i)
          // Every line is tested with all posts, so those before i count too
          const hits = [...map.values()].map(([j]) => range(0, n).filter((k) => !turn(points[i], points[j], points[k])))
          const full = hits.length ? hits.reduce((a, b) => (b.length > a.length ? b : a)) : range(0, n).filter((k) => same(points[k], points[i])), more = full.length > best
          const other = full.find((k) => k > i && !same(points[k], points[i]))
          if (more) { best = full.length; wall = full }
          const pairs = n - 1 - i - (twins.length - 1)
          yield { at: pairs ? ['count', ...(more ? ['better'] : [])] : twins.length > 1 ? ['place', ...(more ? ['better'] : [])] : 'place', say: pairs ? `${name(points[i])} with ${plural(pairs, 'later post')}: ${plural(pairs * n, 'test')}. ${full.length > 2 ? `The line to ${name(points[other])} hits ${full.length} posts` : 'No line hits more than two'}. ${more ? 'The best so far.' : `The best stays ${best}.`}` : `${name(points[i])} has no later post at another place. At its own place there ${full.length > 1 ? `are ${full.length} posts` : 'is one post'}. The best is ${best}.`, vars: { i, best }, field: { points, lines: lines([...along(points, full, 'now'), ...[...map.values()].flat().map((j) => [i, j, 'kept'])]), tone: { gone: range(0, i).filter((k) => !full.includes(k)), now: full } } }
        }
        yield { at: 'end', say: `Every line had its turn. The most posts on one line are ${best}.`, vars: { best }, field: { points, lines: lines(along(points, wall, 'good')), tone: { good: wall } } }
        return best
      },
      code: {
        python: `
def longest_wall(posts):
    best = 1                                 #@ start
    n = len(posts)
    for i in range(n):
        ax, ay = posts[i]
        best = max(best, posts.count(posts[i]))      #@ place
        for j in range(i + 1, n):
            dx, dy = posts[j][0] - ax, posts[j][1] - ay
            if dx == 0 and dy == 0:
                continue
            hit = 0
            for px, py in posts:
                if dx * (py - ay) == dy * (px - ax):
                    hit += 1                 #@ count
            best = max(best, hit)            #@ better
    return best                              #@ end
`,
        js: `
function longestWall(posts) {
  let best = 1;                              //@ start
  const n = posts.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = posts[i];
    let twins = 0;
    for (const [x, y] of posts) {
      if (x === ax && y === ay) twins++;     //@ place
    }
    if (twins > best) best = twins;
    for (let j = i + 1; j < n; j++) {
      const dx = posts[j][0] - ax, dy = posts[j][1] - ay;
      if (dx === 0 && dy === 0) continue;
      let hit = 0;
      for (let k = 0; k < n; k++) {
        const p = posts[k];
        if (dx * (p[1] - ay) === dy * (p[0] - ax)) hit++;   //@ count
      }
      if (hit > best) best = hit;            //@ better
    }
  }
  return best;                               //@ end
}
`,
        java: `
class Solution {
  static int longestWall(int[][] posts) {
    int best = 1, n = posts.length;          //@ start
    for (int i = 0; i < n; i++) {
      int ax = posts[i][0], ay = posts[i][1], twins = 0;
      for (int[] p : posts) {
        if (p[0] == ax && p[1] == ay) twins++;       //@ place
      }
      best = Math.max(best, twins);
      for (int j = i + 1; j < n; j++) {
        long dx = posts[j][0] - ax, dy = posts[j][1] - ay;
        if (dx == 0 && dy == 0) continue;
        int hit = 0;
        for (int[] p : posts) {
          if (dx * (p[1] - ay) == dy * (p[0] - ax)) hit++;   //@ count
        }
        best = Math.max(best, hit);          //@ better
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestWall(const vector<vector<int>>& posts) {
  int best = 1, n = posts.size();            //@ start
  for (int i = 0; i < n; i++) {
    int ax = posts[i][0], ay = posts[i][1], twins = 0;
    for (const auto& p : posts) {
      if (p[0] == ax && p[1] == ay) twins++;         //@ place
    }
    best = max(best, twins);
    for (int j = i + 1; j < n; j++) {
      long long dx = posts[j][0] - ax, dy = posts[j][1] - ay;
      if (dx == 0 && dy == 0) continue;
      int hit = 0;
      for (const auto& p : posts) {
        if (dx * (p[1] - ay) == dy * (p[0] - ax)) hit++;     //@ count
      }
      best = max(best, hit);                 //@ better
    }
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'sort-the-directions',
      name: 'Sort the views from each post',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'For each of the n posts the ways to the later ones are sorted. That is n sorts of up to n ways.',
      idea: [
        'Stand at one post. All posts on one line with it are seen in the same direction, or in the opposite one. So nothing has to be tested pair by pair: only the directions have to be compared with each other.',
        'Turn every way that leads to the left round, so that opposite views become equal. Then sort the ways by how steep they are. Equal directions stand side by side now, and the longest run of equal ones tells how many posts share a line with this post.',
        'Two ways are compared by multiplying crosswise: (4, 2) and (2, 1) are equal because 4 · 1 = 2 · 2. No slope is worked out.',
      ],
      right: 'Take the fullest line and the post on it that comes first in the list. All its other posts come later, and from there they all lie in one direction, except those at the same place, which are counted on their own. So the run of this direction has the full number. A run never has more posts than the line it belongs to.',
      use: 'When you want no hash map, or need the posts in the order of their directions anyway.',
      views: { field: { type: 'plane', label: 'the ways from one post to all later ones' }, ways: { type: 'items', label: 'ways, sorted from falling to rising' } },
      *steps({ posts: points }) {
        const n = points.length
        let best = 1, wall = [0]
        yield { at: 'start', say: 'Stand at one post after the other. Posts that lie in the same direction from there are on one line. Where are the most of them?', vars: { best }, field: { points }, ways: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const { map, twins, most } = groups(points, i), list = [...map.values()].flat().sort((a, b) => { const [u, v] = [way(points[i], points[a]), way(points[i], points[b])]; return v[0] * u[1] - v[1] * u[0] })
          const all = [...twins, ...most], more = all.length > best
          if (more) { best = all.length; wall = all }
          yield { at: list.length ? ['sort', 'run'] : ['run'], say: `${name(points[i])}: ${list.length ? `${plural(list.length, 'way')} to later posts. ${most.length > 1 ? `${most.length} of them have one direction` : 'All directions are different'}` : 'no later post is left at another place'}${twins.length > 1 ? `, and ${twins.length} posts stand here` : ''}. With this post that makes ${all.length}${more ? ', the best so far' : ''}.`, vars: { i, best }, field: { points, lines: lines([...along(points, all, 'now'), ...list.map((j) => [i, j, 'kept'])]), tone: { gone: range(0, i), now: all } }, ways: { cells: list.map((j) => way(points[i], points[j]).join(', ')), tone: { now: list.flatMap((j, k) => (most.length > 1 && most.includes(j) ? [k] : [])) } } }
        }
        yield { at: 'end', say: `Every post was the first one once. The most posts on one line are ${best}.`, vars: { best }, field: { points, lines: lines(along(points, wall, 'good')), tone: { good: wall } }, ways: { cells: [] } }
        return best
      },
      code: {
        python: `
from functools import cmp_to_key

def longest_wall(posts):
    best = 1                                 #@ start
    for i, (ax, ay) in enumerate(posts):
        here, ways = 1, []
        for px, py in posts[i + 1:]:
            dx, dy = px - ax, py - ay
            if dx == 0 and dy == 0:
                here += 1
            else:
                ways.append((-dx, -dy) if dx < 0 or dx == 0 and dy < 0 else (dx, dy))
        ways.sort(key=cmp_to_key(lambda u, v: u[1] * v[0] - u[0] * v[1]))   #@ sort
        run = most = 0
        for k, (dx, dy) in enumerate(ways):
            equal = k > 0 and dx * ways[k - 1][1] == dy * ways[k - 1][0]
            run = run + 1 if equal else 1    #@ run
            most = max(most, run)
        best = max(best, here + most)
    return best                              #@ end
`,
        js: `
function longestWall(posts) {
  let best = 1;                              //@ start
  for (let i = 0; i < posts.length; i++) {
    const [ax, ay] = posts[i], ways = [];
    let here = 1;
    for (let j = i + 1; j < posts.length; j++) {
      const dx = posts[j][0] - ax, dy = posts[j][1] - ay;
      if (dx === 0 && dy === 0) here++;
      else ways.push(dx < 0 || (dx === 0 && dy < 0) ? [-dx, -dy] : [dx, dy]);
    }
    ways.sort((u, v) => u[1] * v[0] - u[0] * v[1]);   //@ sort
    let run = 0, most = 0;
    for (let k = 0; k < ways.length; k++) {
      const equal = k > 0 && ways[k][0] * ways[k - 1][1] === ways[k][1] * ways[k - 1][0];
      run = equal ? run + 1 : 1;             //@ run
      if (run > most) most = run;
    }
    if (here + most > best) best = here + most;
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestWall(int[][] posts) {
    int best = 1;                            //@ start
    for (int i = 0; i < posts.length; i++) {
      List<long[]> ways = new ArrayList<>();
      int here = 1;
      for (int j = i + 1; j < posts.length; j++) {
        long dx = posts[j][0] - posts[i][0], dy = posts[j][1] - posts[i][1];
        if (dx == 0 && dy == 0) here++;
        else if (dx < 0 || (dx == 0 && dy < 0)) ways.add(new long[] {-dx, -dy});
        else ways.add(new long[] {dx, dy});
      }
      ways.sort((u, v) -> Long.compare(u[1] * v[0], u[0] * v[1]));   //@ sort
      int run = 0, most = 0;
      for (int k = 0; k < ways.size(); k++) {
        long[] v = ways.get(k), u = ways.get(Math.max(0, k - 1));
        run = v[0] * u[1] == v[1] * u[0] ? run + 1 : 1;              //@ run
        most = Math.max(most, run);
      }
      best = Math.max(best, here + most);
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestWall(const vector<vector<int>>& posts) {
  int best = 1, n = posts.size();            //@ start
  using Way = pair<long long, long long>;
  for (int i = 0; i < n; i++) {
    vector<Way> ways;
    int here = 1;
    for (int j = i + 1; j < n; j++) {
      long long dx = posts[j][0] - posts[i][0], dy = posts[j][1] - posts[i][1];
      if (dx == 0 && dy == 0) here++;
      else if (dx < 0 || (dx == 0 && dy < 0)) ways.push_back({-dx, -dy});
      else ways.push_back({dx, dy});
    }
    sort(ways.begin(), ways.end(), [](const Way& u, const Way& v) {   //@ sort
      return u.second * v.first < u.first * v.second;
    });
    int run = 0, most = 0;
    for (size_t k = 0; k < ways.size(); k++) {
      const Way &v = ways[k], &u = ways[k > 0 ? k - 1 : 0];
      run = v.first * u.second == v.second * u.first ? run + 1 : 1;   //@ run
      most = max(most, run);
    }
    best = max(best, here + most);
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'count-shortened-directions',
      name: 'Count shortened directions in a map',
      time: 'O(n² log C)', space: 'O(n)', growth: false,
      cost: 'C is the largest distance in x or y. Each pair is looked at once, and shortening its direction takes at most about 40 remainders. No sorting is needed.',
      idea: [
        'Stand at one post again. This time give each direction a name, so that two ways get the same name exactly when they lie on one line with this post. Then a hash map counts how often each name comes.',
        'The name is the shortest step in this direction with whole numbers. Divide both numbers by their greatest common divisor: 8 to the right and 4 up become 2 and 1. If the step leads to the left, or straight down, turn both signs round. So (-4, -2) is called (2, 1) as well.',
        'A post at the same place has no direction. It is on every line through this post, so count it on its own and add it at the end.',
      ],
      right: 'Two ways along one line are multiples of the same shortest step, and after turning the signs only one name is left for it. Two ways on different lines have different shortest steps. So each number in the map is the number of later posts on one line. For the first post of the fullest line in the list, that is all the others on it.',
      use: 'Always, when places are whole numbers. Each pair is looked at once, and nothing is rounded.',
      views: { field: { type: 'plane', label: 'the ways from one post to all later ones' }, seen: { type: 'map', label: 'direction, and how many posts lie there' } },
      *steps({ posts: points }) {
        const n = points.length
        let best = 1, wall = [0]
        yield { at: 'start', say: 'Stand at one post after the other and count the later posts by direction. The fullest direction shows the fullest line there.', vars: { best }, field: { points }, seen: { pairs: [] } }
        for (let i = 0; i < n; i++) {
          const { map, twins, most } = groups(points, i), count = new Map(), met = []
          let here = 1
          // The first post slowly, one look after the other, all further ones in one step
          if (i === 0) for (let j = 1; j < n; j++) {
            const p = points[j], raw = [p[0] - points[0][0], p[1] - points[0][1]]
            if (same(p, points[0])) {
              here++
              yield { at: 'here', say: `${name(p)} is at the same place. It has no direction and lies on every line from here, so count it on its own.`, vars: { here, best }, field: { points, lines: lines(met.map((k) => [0, k, 'kept'])), tone: { now: [0, j] } }, seen: { pairs: [...count] } }
              continue
            }
            const key = short(way(points[0], p)).join(', '), turned = raw[0] < 0 || (raw[0] === 0 && raw[1] < 0), g = gcd(raw[0], raw[1])
            count.set(key, (count.get(key) ?? 0) + 1); met.push(j)
            const why = [turned ? 'turned round' : '', g > 1 ? `divided by ${g}` : ''].filter(Boolean).join(' and ')
            yield { at: ['name', 'count'], say: `From ${name(points[0])} to ${name(p)}: the step (${raw.join(', ')})${why ? `, ${why},` : ''} has the name (${key}). ${count.get(key) > 1 ? `That is number ${count.get(key)} there, on the same line.` : 'It is new.'}`, vars: { here, best }, field: { points, lines: lines([...map.get(key).filter((k) => k <= j).map((k) => [0, k, 'now']), ...met.map((k) => [0, k, 'kept'])]), tone: { now: [0, j], pair: map.get(key).filter((k) => k < j) } }, seen: { pairs: [...count], tone: { now: [key] } } }
          }
          const all = [...twins, ...most], more = all.length > best, key = [...map].find(([, list]) => list === most)?.[0]
          if (more) { best = all.length; wall = all }
          yield { at: 'best', say: `${name(points[i])}: ${most.length ? `the fullest direction is (${key}) with ${plural(most.length, 'post')}` : 'there is no later post in any direction'}. With the ${twins.length > 1 ? `${twins.length} at this place` : 'one here'} that makes ${all.length}${more ? ', the best so far' : `. The best stays ${best}`}.`, vars: { here: twins.length, best }, field: { points, lines: lines([...along(points, all, more ? 'good' : 'now'), ...[...map.values()].flat().map((j) => [i, j, 'kept'])]), tone: { gone: range(0, i), [more ? 'good' : 'now']: all } }, seen: { pairs: [...map].map(([k, list]) => [k, list.length]), tone: key ? { [more ? 'good' : 'now']: [key] } : {} } }
        }
        yield { at: 'end', say: `Every post was the first one once. The most posts on one line are ${best}.`, vars: { best }, field: { points, lines: lines(along(points, wall, 'good')), tone: { good: wall } }, seen: { pairs: [] } }
        return best
      },
      code: {
        python: `
from math import gcd

def longest_wall(posts):
    best = 1                                 #@ start
    for i, (ax, ay) in enumerate(posts):
        here, most, seen = 1, 0, {}
        for px, py in posts[i + 1:]:
            dx, dy = px - ax, py - ay
            if dx == 0 and dy == 0:
                here += 1                    #@ here
                continue
            g = gcd(dx, dy)
            if dx < 0 or dx == 0 and dy < 0:
                g = -g
            name = (dx // g, dy // g)        #@ name
            count = seen.get(name, 0) + 1
            seen[name] = count               #@ count
            if count > most:
                most = count
        best = max(best, here + most)        #@ best
    return best                              #@ end
`,
        js: `
function gcd(a, b) {
  while (b !== 0) {
    const rest = a % b;
    a = b;
    b = rest;
  }
  return Math.abs(a);
}

function longestWall(posts) {
  let best = 1;                              //@ start
  for (let i = 0; i < posts.length; i++) {
    const [ax, ay] = posts[i], seen = new Map();
    let here = 1, most = 0;
    for (let j = i + 1; j < posts.length; j++) {
      const dx = posts[j][0] - ax, dy = posts[j][1] - ay;
      if (dx === 0 && dy === 0) {
        here++;                              //@ here
        continue;
      }
      let g = gcd(dx, dy);
      if (dx < 0 || (dx === 0 && dy < 0)) g = -g;
      const name = (dx / g) * 120000001 + dy / g;   //@ name
      const count = (seen.get(name) ?? 0) + 1;
      seen.set(name, count);                 //@ count
      if (count > most) most = count;
    }
    best = Math.max(best, here + most);      //@ best
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static int longestWall(int[][] posts) {
    int best = 1;                            //@ start
    for (int i = 0; i < posts.length; i++) {
      Map<Long, Integer> seen = new HashMap<>();
      int here = 1, most = 0;
      for (int j = i + 1; j < posts.length; j++) {
        int dx = posts[j][0] - posts[i][0], dy = posts[j][1] - posts[i][1];
        if (dx == 0 && dy == 0) {
          here++;                            //@ here
          continue;
        }
        int g = gcd(dx, dy);
        if (dx < 0 || (dx == 0 && dy < 0)) g = -g;
        long name = dx / g * 120000001L + dy / g;   //@ name
        int count = seen.merge(name, 1, Integer::sum);     //@ count
        most = Math.max(most, count);
      }
      best = Math.max(best, here + most);    //@ best
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <unordered_map>
#include <vector>
using namespace std;

int longestWall(const vector<vector<int>>& posts) {
  int best = 1, n = posts.size();            //@ start
  for (int i = 0; i < n; i++) {
    unordered_map<long long, int> seen;
    int here = 1, most = 0;
    for (int j = i + 1; j < n; j++) {
      int dx = posts[j][0] - posts[i][0], dy = posts[j][1] - posts[i][1];
      if (dx == 0 && dy == 0) {
        here++;                              //@ here
        continue;
      }
      int g = gcd(dx, dy);
      if (dx < 0 || (dx == 0 && dy < 0)) g = -g;
      long long name = dx / g * 120000001LL + dy / g;   //@ name
      most = max(most, ++seen[name]);        //@ count
    }
    best = max(best, here + most);           //@ best
  }
  return best;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts steps without shortening them',
      js: `
function longestWall(posts) {
  let best = 1;
  for (let i = 0; i < posts.length; i++) {
    const seen = new Map();
    let here = 1, most = 0;
    for (let j = i + 1; j < posts.length; j++) {
      const dx = posts[j][0] - posts[i][0], dy = posts[j][1] - posts[i][1];
      if (dx === 0 && dy === 0) { here++; continue; }
      const name = dx < 0 || (dx === 0 && dy < 0) ? [-dx, -dy].join() : [dx, dy].join();
      seen.set(name, (seen.get(name) ?? 0) + 1);
      most = Math.max(most, seen.get(name));
    }
    best = Math.max(best, here + most);
  }
  return best;
}
`,
    },
    {
      name: 'Counts opposite directions as two lines',
      js: `
function longestWall(posts) {
  const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  let best = 1;
  for (let i = 0; i < posts.length; i++) {
    const seen = new Map();
    let here = 1, most = 0;
    for (let j = i + 1; j < posts.length; j++) {
      const dx = posts[j][0] - posts[i][0], dy = posts[j][1] - posts[i][1];
      if (dx === 0 && dy === 0) { here++; continue; }
      const g = gcd(dx, dy), name = [dx / g, dy / g].join();
      seen.set(name, (seen.get(name) ?? 0) + 1);
      most = Math.max(most, seen.get(name));
    }
    best = Math.max(best, here + most);
  }
  return best;
}
`,
    },
    {
      name: 'Rounds the slope to six places',
      js: `
function longestWall(posts) {
  let best = 1;
  for (let i = 0; i < posts.length; i++) {
    const seen = new Map();
    let here = 1, most = 0;
    for (let j = i + 1; j < posts.length; j++) {
      const dx = posts[j][0] - posts[i][0], dy = posts[j][1] - posts[i][1];
      if (dx === 0 && dy === 0) { here++; continue; }
      const name = dx === 0 ? 'up' : Number((dy / dx).toFixed(6));
      seen.set(name, (seen.get(name) ?? 0) + 1);
      most = Math.max(most, seen.get(name));
    }
    best = Math.max(best, here + most);
  }
  return best;
}
`,
    },
    {
      name: 'Counts posts at one place only once',
      js: `
function longestWall(posts) {
  const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const places = [...new Map(posts.map((p) => [p.join(), p])).values()];
  let best = 1;
  for (let i = 0; i < places.length; i++) {
    const seen = new Map();
    for (let j = i + 1; j < places.length; j++) {
      const dx = places[j][0] - places[i][0], dy = places[j][1] - places[i][1];
      let g = gcd(dx, dy);
      if (dx < 0 || (dx === 0 && dy < 0)) g = -g;
      const name = [dx / g, dy / g].join();
      seen.set(name, (seen.get(name) ?? 1) + 1);
      best = Math.max(best, seen.get(name));
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to shorten the step', text: 'From (1, 1) the posts of one wall lie at the steps (2, 1), (4, 2) and (8, 4). As they stand these are three different names. Divide both numbers by their greatest common divisor first.', wrong: 'Counts steps without shortening them', shows: { posts: [[1, 1], [3, 2], [5, 3], [9, 5]] } },
    { title: 'Counting to the left and to the right apart', text: 'If you stand in the middle of a wall, half of it lies behind you. (2, 1) and (-2, -1) are one line. Fix the sign: the step always leads to the right, or straight up.', wrong: 'Counts opposite directions as two lines', shows: { posts: [[5, 3], [1, 1], [9, 5], [3, 2]] } },
    { title: 'Using a rounded slope as the name', text: '2001 / 2000 and 2002 / 2001 differ by only 0.00000025. Rounded they look equal, and posts of different lines are counted together. Upright lines also have no slope at all. Two whole numbers have neither problem.', wrong: 'Rounds the slope to six places', shows: { posts: [[0, 0], [2000, 2001], [2001, 2002]] } },
    { title: 'Throwing doubles away', text: 'Here each find counts, also two at the same place. They lie on every line through this place, so they are added to the fullest direction and not to one of them.', wrong: 'Counts posts at one place only once', shows: { posts: [[2, 2], [6, 5], [2, 2]] } },
    { title: 'Keeping one map for all posts', text: 'The same direction from two different posts can belong to two parallel lines. So the counting has to start anew at each post. Only the best number is carried on.' },
  ],
  questions: [
    { q: 'Why is it enough to look at later posts?', a: 'Because each line has a post that comes first in the list. When you stand there, all others of the line come later, and all are counted. The numbers from the other posts of the line are smaller and do no harm.' },
    { q: 'What does `dx / g * 120000001 + dy / g` do?', a: 'It packs two numbers into one, because a single number is a faster key for the map than a text or a list. The factor is larger than the range of the second number, so two different steps never get the same key.' },
    { q: 'Can I stop earlier?', a: 'Yes. If fewer posts are left than the best number so far, no further post can start a fuller line. On a field with one long wall this saves a good part of the work.' },
    { q: 'What if the holes are a little beside the line?', a: 'Then exact counting does not help. A common way is to draw a line through two random posts, count all posts closer than some limit, and repeat this many times. The best of these lines is refined at the end.' },
    { q: 'How do I get the line itself?', a: 'Remember the post you stood at and the name of the direction whenever the best number grows. Post and direction together are the line.' },
  ],
  related: ['do-all-points-lie-on-one-line', 'left-or-right-of-a-line', 'sort-points-around-a-centre'],
}
