const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const guardsSaid = (x) => (x === 1 ? '1 guard' : `${x} guards`)
const plus = (list) => list.join(' + ')
// The rooms behind each room, and what a guard in it watches: the room and all one door away
function castle(before) {
  const behind = before.map(() => [])
  before.forEach((p, i) => { if (p >= 0) behind[p].push(i) })
  const sees = (v) => (before[v] < 0 ? [v, ...behind[v]] : [v, before[v], ...behind[v]])
  const watched = (posts) => [...new Set(posts.flatMap(sees))]
  return { behind, sees, watched, tree: (tone = {}, notes) => ({ cells: range(0, before.length), kids: behind, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
const COLOURS = 'green: a guard, blue: watched, red: not'

export default {
  rank: 495,
  title: 'Fewest guards for a tree',
  known: ['minimum dominating set of a tree'],
  also: ['binary tree cameras', 'dominating set on a tree', 'fewest cameras to watch every node', 'tree dp with three states', 'fewest watchmen'],
  level: 'hard',
  sections: ['binary-trees', 'greedy'],
  tags: ['tree', 'greedy', 'dynamic programming', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'A guard at a node of a tree watches this node and all its neighbours. How few guards are enough to watch every node?',

  task: [
    'An old castle has rooms, numbered from 0. Room 0 is the hall behind the gate. Every other room `i` is entered from exactly one other room, `before[i]`, which has a smaller number. For the hall the list says -1. There are no other doors.',
    'A guard who stands in a room watches this room and every room that is one door away, back towards the hall as well as further inside. Return the smallest number of guards with which every room is watched.',
  ],
  call: {
    name: 'fewestGuards',
    takes: { before: { type: 'int[]', label: 'Each room is entered from', min: -1, max: 49998, least: 1, upTo: 50000, most: 9 } },
    gives: 'int',
    valid({ before }) {
      if (before[0] !== -1) return 'Room 0 is the hall, so its entry is -1.'
      const odd = before.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd > 0 ? `Room ${odd} has to be entered from one with a smaller number, from 0 to ${odd - 1}.` : undefined
    },
  },
  examples: [
    { in: { before: [-1, 0, 0, 1, 3, 3, 4, 5] }, out: 3, why: 'Guards in 0, 4 and 5. The one in 0 watches 0, 1 and 2, the one in 4 watches 3, 4 and 6, the one in 5 watches 3, 5 and 7. Room 3 has the most doors and gets no guard.' },
    { in: { before: [-1, 0, 1, 2] }, out: 2, why: 'Four rooms in a row. One guard watches three rooms at most, so one of the four would be left over.' },
    { in: { before: [-1, 0, 0, 0, 0] }, out: 1, why: 'Every room has its door to the hall. One guard there sees them all.' },
  ],
  limits: [
    { is: '1 to 50,000 rooms', so: 'Already 40 rooms can be chosen in over a trillion ways. Trying them all is out of the question.' },
    { is: 'Exactly one way between two rooms', so: 'There is no round tour. What lies behind a door is cut off from the rest, and only the two rooms at the door matter to both.', met: () => true },
  ],
  hints: [
    'Look at a dead end, a room with nothing behind it. Which rooms can its guard stand in? Which of them is the better place, and why?',
    'Begin at the far ends and not in the hall. When a room is reached and nobody watches it yet, everything behind it is settled already. So who is left to watch it?',
    'If you do not trust the choice: note three numbers for every room and all rooms behind it. The fewest guards with one in the room, the fewest with the room watched, and the fewest if the room itself may still be open.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: COLOURS } },
    *steps({ before }) {
      const { tree, sees, watched } = castle(before), all = range(0, before.length)
      const draw = (say, tone) => ({ say, tree: tree(tone) }), posted = (posts) => ({ pair: watched(posts), bad: all.filter((v) => !watched(posts).includes(v)), good: posts })
      yield draw('Eight rooms. A line is a door, and the hall 0 is at the top. Every room has to be watched.', {})
      yield draw('A guard in room 4 watches 4 itself, 3 before it and 6 behind it. That is one door in each direction.', { pair: sees(4), good: [4] })
      yield draw('Room 5 is two doors away from 4. The guard in 4 does not watch it.', { pair: sees(4), good: [4], bad: [5] })
      yield draw('Room 3 has the most doors. A guard there watches four rooms at once. Then 0, 2, 6 and 7 are left.', posted([3]))
      yield draw('No two of 2, 6 and 7 can be watched by the same guard. So that makes 4 guards. Is it possible with fewer?', posted([3, 0, 4, 5]))
      yield draw('Yes. With guards in 0, 4 and 5 nobody is needed in room 3. The answer is 3, only the number is asked for.', posted([0, 4, 5]))
    },
  },
  cases: [
    { name: 'Only the hall', in: { before: [-1] } },
    { name: 'Two rooms', in: { before: [-1, 0] } },
    { name: 'Four branches around the hall', in: { before: [-1, 0, 0, 0, 0, 1, 2, 3, 4] } },
    { name: 'Seven rooms in a row', in: { before: range(-1, 6) } },
    { name: 'Ten rooms in a row', in: { before: range(-1, 9) } },
    { name: 'A side room at every room of a row', in: { before: [-1, 0, 1, 2, 3, 0, 1, 2, 3, 4] } },
    { name: 'The hall watched only from behind', in: { before: [-1, 0, 1, 1, 1] } },
    { name: 'The hall is left over', in: { before: [-1, 0, 0, 1, 2, 3, 4] } },
    { name: 'Many doors in the middle', in: { before: [-1, 0, 0, 1, 1, 1, 3, 4, 5, 2] } },
    { name: 'Two doors behind every room', in: { before: range(0, 15).map((i) => (i ? (i - 1) >> 1 : -1)) } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 9) : n, near = r.chance(0.6)
    return { before: r.list(count, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)) }
  },
  worst: (n) => ({ before: range(-1, n - 1) }),

  approaches: [
    {
      id: 'try-all-choices',
      name: 'Try every choice of rooms',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'Each of the n rooms gets a guard or not, that makes 2ⁿ choices. For each one the watched rooms are put together. With 20 rooms it is a million choices, with 30 a billion.',
      idea: [
        'Note for every room which rooms a guard in it watches. Then go through all choices of rooms. Put together what their guards watch. If no room is missing, count the guards and keep the smallest count.',
        'A choice is a number in base two: the digit for room `i` is 1 if a guard stands there. The watched rooms are such a number too. So counting from 0 to 2ⁿ − 1 brings every choice exactly once.',
      ],
      right: 'Every possible way to post guards is one of the choices, also the best one. A choice counts only if all rooms are watched. So the smallest count found is possible, and nothing smaller was overlooked.',
      use: 'For up to about 20 rooms, and to check quicker solutions. It also works when doors make round tours.',
      views: { tree: { type: 'tree', label: COLOURS } },
      *steps({ before }) {
        const { tree, watched } = castle(before), n = before.length, all = range(0, n)
        let best = n, how = all, most = 0
        const draw = (at, say, posts, vars) => { const w = watched(posts); return { at, say, vars, tree: tree({ pair: w, bad: all.filter((v) => !w.includes(v)), good: posts }) } }
        yield draw('begin', `A guard in every room is always enough, that would be ${n}. Now go through all ${2 ** n} choices and look for a smaller one.`, all, { best })
        for (let chosen = 0; chosen < 2 ** n; chosen++) {
          const posts = all.filter((i) => (chosen >> i) & 1), seen = watched(posts).length
          if (seen === n && posts.length < best) {
            best = posts.length; how = posts; most = n
            yield draw('better', `Guards in ${said(posts)}: every room is watched. That takes ${best === 1 ? 'only one' : `${best}, fewer than before`}. Keep it.`, posts, { guards: posts.length, best })
          } else if (seen > most) {
            most = seen
            yield draw('try', `${posts.length === 1 ? `One guard in ${posts[0]}` : `Guards in ${said(posts)}`}: ${seen} of ${n} rooms are watched. The red ${n - seen === 1 ? 'one is' : 'ones are'} not, so this choice does not count.`, posts, { guards: posts.length, best })
          }
        }
        yield draw('end', `All ${2 ** n} choices are through. No other one that watches every room has fewer than ${guardsSaid(best)}.`, how, { best })
        return best
      },
      code: {
        python: `
def fewest_guards(before):
    n = len(before)
    sees = [1 << i for i in range(n)]
    for i in range(1, n):
        sees[i] |= 1 << before[i]
        sees[before[i]] |= 1 << i

    best = n                                  #@ begin
    for chosen in range(1 << n):
        watched = guards = 0
        for i in range(n):
            if chosen >> i & 1:
                watched |= sees[i]            #@ try
                guards += 1
        if watched == (1 << n) - 1 and guards < best:
            best = guards                     #@ better
    return best                               #@ end
`,
        js: `
function fewestGuards(before) {
  const n = before.length, sees = before.map((_, i) => 1 << i);
  for (let i = 1; i < n; i++) {
    sees[i] |= 1 << before[i];
    sees[before[i]] |= 1 << i;
  }

  let best = n;                               //@ begin
  for (let chosen = 0; chosen < 2 ** n; chosen++) {
    let watched = 0, guards = 0;
    for (let i = 0; i < n; i++) {
      if (!(chosen >> i & 1)) continue;
      watched |= sees[i];                     //@ try
      guards++;
    }
    if (watched === 2 ** n - 1 && guards < best) best = guards;   //@ better
  }
  return best;                                //@ end
}
`,
        java: `
class Solution {
  static int fewestGuards(int[] before) {
    int n = before.length;
    int[] sees = new int[n];
    for (int i = 0; i < n; i++) sees[i] = 1 << i;
    for (int i = 1; i < n; i++) {
      sees[i] |= 1 << before[i];
      sees[before[i]] |= 1 << i;
    }

    int best = n;                                   //@ begin
    for (int chosen = 0; chosen < 1 << n; chosen++) {
      int watched = 0, guards = 0;
      for (int i = 0; i < n; i++) {
        if ((chosen >> i & 1) == 0) continue;
        watched |= sees[i];                         //@ try
        guards++;
      }
      if (watched == (1 << n) - 1 && guards < best) best = guards;   //@ better
    }
    return best;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestGuards(const vector<int>& before) {
  int n = before.size();
  vector<int> sees(n);
  for (int i = 0; i < n; i++) sees[i] = 1 << i;
  for (int i = 1; i < n; i++) {
    sees[i] |= 1 << before[i];
    sees[before[i]] |= 1 << i;
  }

  int best = n;                                     //@ begin
  for (int chosen = 0; chosen < 1 << n; chosen++) {
    int watched = 0, guards = 0;
    for (int i = 0; i < n; i++) {
      if (!(chosen >> i & 1)) continue;
      watched |= sees[i];                           //@ try
      guards++;
    }
    if (watched == (1 << n) - 1 && guards < best) best = guards;   //@ better
  }
  return best;                                      //@ end
}
`,
      },
    },
    {
      id: 'three-numbers-for-each-room',
      name: 'Three numbers for each room',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each room is worked out once from the rooms right behind it, and each room is behind only one other. So there are n steps, with three numbers noted for each.',
      idea: [
        'Take a room together with all rooms behind it. How many guards do they need? That depends on what the room itself gets, so note three numbers. `guard`: a guard stands in the room. `seen`: the room is watched, by its own guard or by one right behind it. `open`: all rooms behind it are watched, but the room itself may still wait for a guard in front of it.',
        'With a guard in the room, the rooms behind may be left open: 1 plus their `open` numbers.',
        'Without one, the rooms behind have to be seen by themselves. Then the room is still open, unless a guard stands right behind it. If none does, exchange one `seen` for a `guard` where that costs least, that is `extra`. In the end the hall has to be seen.',
      ],
      right: 'A door is the only link between a room and what lies behind it. All that the other side can notice is whether a guard stands at the door and whether the room there is watched already. The three numbers cover just these cases. So the best for each side can be found alone, and the rooms behind are always ready, because they have larger numbers.',
      use: 'When something is added that spoils the quick choice, such as a different wage for the guard of each room. Then the 1 is replaced by the wage, and `extra` begins with the highest wage in place of n.',
      views: { tree: { type: 'tree', label: 'the castle, the hall is at the top' }, table: { type: 'grid', label: 'fewest guards for a room and all behind it' } },
      *steps({ before }) {
        const { behind, tree } = castle(before), n = before.length, guard = Array(n).fill(null), seen = Array(n).fill(null), open = Array(n).fill(null)
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars, tree: tree(tone), table: { rows: [[...guard], [...seen], [...open]], left: ['guard', 'seen', 'open'], top: range(0, n), tone: marks } })
        yield draw('begin', 'How many guards do a room and all rooms behind it need? It depends on the room itself, so there are three numbers for each.')
        yield draw('begin', 'guard: one stands in the room. seen: the room is watched, by itself or from right behind. open: it may still wait for a guard in the room before it.')
        for (let v = n - 1; v >= 0; v--) {
          const kids = behind[v], done = range(v + 1, n), at = (row) => kids.map((k) => [row, k])
          guard[v] = 1 + kids.reduce((s, k) => s + open[k], 0)
          const tone = { kept: done, pair: kids, now: [v] }
          if (!kids.length) {
            seen[v] = 1; open[v] = 0
            yield draw(['guard', 'seen'], `Nothing lies behind room ${v}. A guard in it is 1. To be seen it needs that guard, 1. If it may wait for room ${v ? before[v] : 'before it'}, 0 are enough.`, tone, { now: [[0, v], [1, v], [2, v]] }, { v })
            continue
          }
          yield draw('guard', `Guard in room ${v}: it watches ${said(kids)}, so ${kids.length > 1 ? 'they' : 'it'} may be open. 1 + ${plus(kids.map((k) => open[k]))} = ${guard[v]}.`, tone, { pair: at(2), now: [[0, v]] }, { v })
          const sum = kids.reduce((s, k) => s + seen[k], 0), extra = Math.min(...kids.map((k) => guard[k] - seen[k]))
          open[v] = Math.min(guard[v], sum)
          seen[v] = Math.min(guard[v], sum + extra)
          const first = `No guard in ${v}: ${said(kids)} must be seen, ${kids.length > 1 ? `${plus(kids.map((k) => seen[k]))} = ` : ''}${guardsSaid(sum)}.`
          const then = extra === 0 ? `One of them stands right behind ${v}, so ${v} is seen too.` : `None stands right behind ${v}. For ${v} to be seen takes ${extra} more, ${sum + extra}.`
          yield draw('seen', `${first} ${then}${guard[v] < sum + extra ? ` But a guard in ${v} is cheaper, ${guard[v]}.` : ''}`, tone, { pair: at(1), now: [[1, v], [2, v]] }, { v, extra })
        }
        yield draw('end', `No room lies before the hall, so it cannot stay open. Its number under seen is the answer: ${seen[0]}.`, { good: [0] }, { good: [[1, 0]] }, { v: 0 })
        return seen[0]
      },
      code: {
        python: `
def fewest_guards(before):
    n = len(before)
    sum_open, sum_seen = [0] * n, [0] * n     #@ begin
    extra = [n] * n
    for v in range(n - 1, -1, -1):
        guard = 1 + sum_open[v]               #@ guard
        is_open = min(guard, sum_seen[v])     #@ seen
        seen = min(guard, sum_seen[v] + extra[v])   #@ seen
        if v == 0:
            return seen                       #@ end
        p = before[v]
        sum_open[p] += is_open
        sum_seen[p] += seen
        extra[p] = min(extra[p], guard - seen)
`,
        js: `
function fewestGuards(before) {
  const n = before.length, sumOpen = Array(n).fill(0), sumSeen = Array(n).fill(0);   //@ begin
  const extra = Array(n).fill(n);
  for (let v = n - 1; v >= 0; v--) {
    const guard = 1 + sumOpen[v];             //@ guard
    const open = Math.min(guard, sumSeen[v]);   //@ seen
    const seen = Math.min(guard, sumSeen[v] + extra[v]);   //@ seen
    if (v === 0) return seen;                 //@ end
    const p = before[v];
    sumOpen[p] += open;
    sumSeen[p] += seen;
    extra[p] = Math.min(extra[p], guard - seen);
  }
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestGuards(int[] before) {
    int n = before.length;
    int[] sumOpen = new int[n], sumSeen = new int[n], extra = new int[n];   //@ begin
    Arrays.fill(extra, n);
    for (int v = n - 1; v > 0; v--) {
      int guard = 1 + sumOpen[v];                   //@ guard
      int open = Math.min(guard, sumSeen[v]);       //@ seen
      int seen = Math.min(guard, sumSeen[v] + extra[v]);   //@ seen
      int p = before[v];
      sumOpen[p] += open;
      sumSeen[p] += seen;
      extra[p] = Math.min(extra[p], guard - seen);
    }
    return Math.min(1 + sumOpen[0], sumSeen[0] + extra[0]);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestGuards(const vector<int>& before) {
  int n = before.size();
  vector<int> sumOpen(n), sumSeen(n), extra(n, n);  //@ begin
  for (int v = n - 1; v > 0; v--) {
    int guard = 1 + sumOpen[v];                     //@ guard
    int open = min(guard, sumSeen[v]);              //@ seen
    int seen = min(guard, sumSeen[v] + extra[v]);   //@ seen
    int p = before[v];
    sumOpen[p] += open;
    sumSeen[p] += seen;
    extra[p] = min(extra[p], guard - seen);
  }
  return min(1 + sumOpen[0], sumSeen[0] + extra[0]);   //@ end
}
`,
      },
    },
    {
      id: 'guard-in-front-of-the-last-one',
      name: 'Start at the far ends, post one room earlier',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every room is looked at once, from the last number to the first. Two marks for each room are all that is kept.',
      idea: [
        'Go through the rooms from the last number to the first. So you come to a room only when all rooms behind it are settled.',
        'If the room is watched already, go on. If not, somebody has to watch it, and the best place is the room before it. Post a guard there. That one sees back to the room you are in, and as far forward as possible.',
        'A guard is noted at the room itself, and as a mark `near` at the room before it. Only the hall has no room before it. If nobody watches it at the end, a guard goes into the hall itself.',
      ],
      right: 'Look at the rooms that nobody watched when you came to them, each of them got a guard posted. When that guard stood in the room before, everything within two doors that was still to come was watched at once: the room before it, the one before that, and the other rooms right behind the room before it. So any two of these rooms are at least three doors apart, and no guard can watch two of them. As many guards as that are needed in any case, and no more were posted.',
      use: 'For the question as it stands. It needs only two marks for each room and one short rule, but every guard has to cost the same.',
      views: { tree: { type: 'tree', label: COLOURS } },
      *steps({ before }) {
        const { behind, tree, watched } = castle(before), n = before.length, guard = Array(n).fill(false), near = Array(n).fill(false), all = range(0, n)
        let guards = 0
        const calls = [], posts = () => all.filter((i) => guard[i])
        const draw = (at, say, v) => { const w = watched(posts()); return { at, say, vars: v === null ? { guards } : { v, guards }, tree: { ...tree({ pair: w, bad: all.filter((i) => !w.includes(i)), good: posts() }), at: v === null ? {} : { v } } } }
        yield draw('begin', `Nobody watches anything yet. Begin at the room with the largest number, ${n - 1}. Nothing lies behind it.`, n - 1)
        for (let v = n - 1; v >= 0; v--) {
          const p = before[v]
          if (guard[v]) { yield draw('skip', `In room ${v} stands a guard. Nothing to do.`, v); continue }
          if (near[v]) { yield draw('skip', `Room ${v} is watched by the guard in ${behind[v].find((k) => guard[k])} right behind it. Go on.`, v); continue }
          if (v && guard[p]) { yield draw('skip', `Room ${v} is watched by the guard in ${p} right before it. Go on.`, v); continue }
          const post = v ? p : 0
          guard[post] = true; guards++; calls.push(v)
          if (post) near[before[post]] = true
          const reached = v ? [post, ...behind[post].filter((k) => k !== v), ...(post ? [before[post]] : [])] : []
          yield draw('post', v ? `Nobody watches ${v}, and everything behind it is settled. A guard in ${p} sees ${v} and also ${said(reached)}. That is never worse than a guard in ${v} itself.` : 'Nobody watches the hall, and no room lies before it. So the guard has to stand in the hall itself.', v)
        }
        yield draw('end', guards === 1 ? 'Every room is watched, and one guard was enough.' : `Every room is watched by ${guards} guards. They were called for rooms ${said(calls)}, and no guard can watch two of these. So fewer is not possible.`, null)
        return guards
      },
      code: {
        python: `
def fewest_guards(before):
    n = len(before)
    guard, near = [False] * n, [False] * n    #@ begin
    guards = 0
    for v in range(n - 1, -1, -1):
        p = before[v]
        if guard[v] or near[v] or (v and guard[p]):
            continue                          #@ skip
        post = p if v else 0                  #@ post
        guard[post] = True                    #@ post
        guards += 1
        if post:
            near[before[post]] = True
    return guards                             #@ end
`,
        js: `
function fewestGuards(before) {
  const n = before.length, guard = Array(n).fill(false), near = Array(n).fill(false);   //@ begin
  let guards = 0;
  for (let v = n - 1; v >= 0; v--) {
    const p = before[v];
    if (guard[v] || near[v] || (v > 0 && guard[p])) continue;   //@ skip
    const post = v > 0 ? p : 0;               //@ post
    guard[post] = true;                       //@ post
    guards++;
    if (post > 0) near[before[post]] = true;
  }
  return guards;                              //@ end
}
`,
        java: `
class Solution {
  static int fewestGuards(int[] before) {
    int n = before.length, guards = 0;
    boolean[] guard = new boolean[n], near = new boolean[n];   //@ begin
    for (int v = n - 1; v >= 0; v--) {
      int p = before[v];
      if (guard[v] || near[v] || (v > 0 && guard[p])) continue;   //@ skip
      int post = v > 0 ? p : 0;                     //@ post
      guard[post] = true;                           //@ post
      guards++;
      if (post > 0) near[before[post]] = true;
    }
    return guards;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestGuards(const vector<int>& before) {
  int n = before.size(), guards = 0;
  vector<bool> guard(n), near(n);                   //@ begin
  for (int v = n - 1; v >= 0; v--) {
    int p = before[v];
    if (guard[v] || near[v] || (v > 0 && guard[p])) continue;   //@ skip
    int post = v > 0 ? p : 0;                       //@ post
    guard[post] = true;                             //@ post
    guards++;
    if (post > 0) near[before[post]] = true;
  }
  return guards;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always posts the guard who watches the most new rooms',
      js: `
function fewestGuards(before) {
  const n = before.length, near = before.map((_, i) => [i]), seen = Array(n).fill(false);
  for (let i = 1; i < n; i++) { near[i].push(before[i]); near[before[i]].push(i); }
  let guards = 0;
  while (seen.includes(false)) {
    let best = 0, most = -1;
    for (let i = 0; i < n; i++) {
      const more = near[i].filter((j) => !seen[j]).length;
      if (more > most) { most = more; best = i; }
    }
    for (const j of near[best]) seen[j] = true;
    guards++;
  }
  return guards;
}
`,
    },
    {
      name: 'Wants a guard at one end of every door',
      js: `
function fewestGuards(before) {
  const n = before.length, guard = Array(n).fill(false);
  let guards = 0;
  for (let v = n - 1; v > 0; v--) {
    if (guard[v] || guard[before[v]]) continue;
    guard[before[v]] = true;
    guards++;
  }
  return Math.max(1, guards);
}
`,
    },
    {
      name: 'Forgets to look at the hall at the end',
      js: `
function fewestGuards(before) {
  const n = before.length, guard = Array(n).fill(false), near = Array(n).fill(false);
  let guards = 0;
  for (let v = n - 1; v > 0; v--) {
    const p = before[v];
    if (guard[v] || near[v] || guard[p]) continue;
    guard[p] = true;
    guards++;
    if (p > 0) near[before[p]] = true;
  }
  return guards;
}
`,
    },
    {
      name: 'Posts one in front of each dead end and nowhere else',
      js: `
function fewestGuards(before) {
  const inner = new Set(before), posts = new Set();
  before.forEach((p, i) => { if (!inner.has(i)) posts.add(Math.max(0, p)); });
  return posts.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the room with the most doors first', text: 'It watches many rooms at once, but the dead ends around it still need their own guards. Those often watch the middle anyway. Begin where there is the least choice, at the far ends.', wrong: 'Always posts the guard who watches the most new rooms', shows: { before: [-1, 0, 0, 0, 1, 2, 3] } },
    { title: 'Watching the doors and not the rooms', text: 'It is enough that every room is watched. A door between two rooms without a guard is fine, as long as each of the two is seen from its other side.', wrong: 'Wants a guard at one end of every door', shows: { before: [-1, 0, 1, 2, 3, 4] } },
    { title: 'Leaving the hall out', text: 'Every other room gets help from the room before it, the hall has none. If the last guard stands two doors away from it, nobody watches the hall. It needs a look of its own at the end.', wrong: 'Forgets to look at the hall at the end', shows: { before: [-1, 0, 1, 2] } },
    { title: 'Thinking only of the dead ends', text: 'In a long row there is one dead end, but one guard watches only three rooms. The rule has to go on for every room that is still unwatched, not only for the last ones.', wrong: 'Posts one in front of each dead end and nowhere else', shows: { before: [-1, 0, 1, 2, 3, 4] } },
  ],
  questions: [
    { q: 'What is a dominating set?', a: 'A choice of points so that every point is chosen or has a chosen neighbour. The guards in this castle are one. In a general network it is one of the hard questions for which nobody knows a quick method. In a tree the far ends tell you what to do, so one walk is enough.' },
    { q: 'What is the difference to touching every line of a tree?', a: 'There a chosen point has to stand at one end of each line, here each point needs a chosen one within one step. Six rooms in a row need two guards but three points to touch all five lines. That question has a page of its own.' },
    { q: 'Why does the greedy choice work from the ends and not from the middle?', a: 'At a far end there are only two places that help, and one of them is clearly better. In the middle every choice changes what the branches still need, and you cannot see yet what they will put there themselves.' },
    { q: 'How do I get the rooms and not only the number?', a: 'The last method has them already: all rooms marked in `guard`. With the three numbers walk once more from the hall inwards and note at each room which of the cases gave the smallest value.' },
    { q: 'What if a guard sees two doors far?', a: 'The same idea: take the deepest room nobody watches and post the guard two rooms nearer to the hall. To know who is watched, note for every room how far the nearest guard behind it is, and look at the notes of the two rooms before it as well.' },
    { q: 'What if the rooms are not numbered from the hall inwards?', a: 'Walk through the castle once from the hall and note the rooms in the order in which you come to them. Then use this order backwards instead of the numbers. The rest stays as it is.' },
  ],
  related: ['fewest-nodes-that-touch-every-line', 'largest-sum-without-neighbours-in-a-tree', 'size-of-every-subtree'],
}
