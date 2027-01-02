const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const seconds = (k) => (k === 1 ? '1 second' : `${k} seconds`)
const WHO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const spots = (park, sign) => park.flatMap((row, r) => [...row].flatMap((x, c) => (x === sign ? [[r, c]] : [])))
// Seconds from one square to all others, and from where each was reached
const ringsFrom = (park, start) => {
  const time = park.map((row) => [...row].map(() => -1)), came = new Map(), queue = [start]
  time[start[0]][start[1]] = 0
  for (const [r, c] of queue) for (const [a, b] of [[r - 1, c], [r, c - 1], [r, c + 1], [r + 1, c]]) {
    if (park[a]?.[b] === undefined || park[a][b] === '#' || time[a][b] >= 0) continue
    time[a][b] = time[r][c] + 1
    came.set(`${a},${b}`, [r, c])
    queue.push([a, b])
  }
  return { time, way: (to) => { const arrows = []; for (let q = to; came.has(q.join()); q = came.get(q.join())) arrows.unshift([came.get(q.join()), q]); return arrows } }
}
// All that the pictures need: people are letters, boxes are numbers
const sceneOf = (park) => {
  const people = spots(park, 'P'), boxes = spots(park, 'S'), rings = people.map((p) => ringsFrom(park, p))
  const time = rings.map((x) => boxes.map(([r, c]) => x.time[r][c]))
  const names = park.map((row, r) => [...row].map((x, c) => (x === 'P' ? WHO[people.findIndex((p) => p[0] === r && p[1] === c)] ?? 'P' : x === 'S' ? String(boxes.findIndex((p) => p[0] === r && p[1] === c) + 1) : x)))
  const map = (tone = {}, pairs = [], rows = names) => ({ rows, tone, arrows: [...new Map(pairs.flatMap(([p, b]) => rings[p].way(boxes[b])).map((a) => [JSON.stringify(a), a])).values()] })
  const table = (filled, tone = {}) => ({ rows: time.slice(0, filled).map((row) => row.map((t) => (t < 0 ? '-' : t))), top: upTo(boxes.length).map((b) => String(b + 1)), left: upTo(filled).map((p) => WHO[p] ?? 'P'), tone })
  return { people, boxes, rings, time, names, map, table }
}
const MAP = { type: 'grid', label: 'letters: people, numbers: boxes', look: 'map' }

export default {
  rank: 17030,
  title: 'Everybody into a box before the hail',
  known: ['bottleneck assignment', 'bipartite matching with binary search'],
  also: ['assign people to shelters in a grid', 'smallest largest distance in an assignment'],
  level: 'very hard',
  sections: ['binary-search', 'matrices'],
  parts: { 'advanced-graphs': 'matching', 'binary-search': 'on-the-answer', matrices: 'paths-and-distances' },
  tags: ['matching', 'binary search', 'breadth-first search', 'matrix', 'graph'],
  topics: ['graphs', 'graph-traversal', 'searching'],
  about: 'Hail is coming, and in each of the old telephone boxes of a park there is room for one person. How soon can all of them be safe?',

  task: [
    'Hail is about to fall on a city park. Shelter is only to be found in old telephone boxes, each with room for **one** person. On the map `park` a `P` is a person, an `S` is a box, a `.` is a free square and a `#` is a hedge that nobody gets through.',
    'All start at the same time, and in one second everybody can go one square up, down, left or right. They do not get in each other’s way: several may be on a square together, and you can walk past a box.',
    'Share out the boxes so that the last person is safe as early as possible. Return how many seconds that takes, or `-1` if not everybody can get a box. If there are no people, return 0.',
  ],
  call: {
    name: 'secondsToShelter',
    takes: { park: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 30, most: 5 } },
    gives: 'int',
    valid({ park }) {
      if (!park[0].length || park.some((row) => row.length !== park[0].length)) return 'All rows of the map need the same number of squares, at least one.'
      if (park[0].length > 30) return 'At most 30 squares in a row, please.'
      if (park.some((row) => /[^#.PS]/.test(row))) return 'Use . for a free square, # for a hedge, P for a person and S for a box.'
      if (spots(park, 'P').length > 200 || spots(park, 'S').length > 200) return 'At most 200 people and 200 boxes, please.'
    },
  },
  examples: [
    { in: { park: ['...P..', 'PS#...', '.###SS', '.P..##'] }, out: 7, why: 'The person in the last row needs 4 seconds to the box on the left, but 10 and 11 to the others, so he takes it. For the one right beside that box it is 7 seconds to the next one.' },
    { in: { park: ['P..', '#.S', 'P.#'] }, out: -1, why: 'Both can get to the box, but only one of them fits in.' },
    { in: { park: ['SPS.P'] }, out: 2, why: 'One goes to the box on his left in 1 second, and the other one needs 2 seconds to the box in the middle.' },
  ],
  limits: [
    { is: '1 to 30 rows with 1 to 30 squares', so: 'There are at most 900 squares, so no walk takes more than 899 seconds. Around hedges it can take far more than rows plus columns.' },
    { is: 'up to 200 people and 200 boxes', so: 'There may be 40,000 pairs of a person and a box, and more ways to share them out than there are atoms in the universe.', met: ({ park }) => spots(park, 'P').length === 200 && spots(park, 'S').length === 200 },
  ],
  hints: [
    'How long does each person need to each box? Hedges make a ruler useless, but one walk in rings from each person gives all these numbers.',
    'Turn the question round. Somebody tells you a number of seconds. How do you check whether everybody can be safe by then?',
    'If 12 seconds are enough, 13 are as well. So you need not check every number, but can halve the range each time.',
  ],
  asks: {
    views: { park: MAP },
    *steps({ park }) {
      const { people, boxes, map } = sceneOf(park), [a, b, c] = people
      yield { say: 'Letters are people, numbers are boxes, and the filled squares are hedges.', park: map() }
      yield { say: 'C walks round the hedge and past B, and is at box 1 after 4 seconds. Nobody gets in the way.', park: map({ now: [c], good: [boxes[0]] }, [[2, 0]]) }
      yield { say: 'But in a box there is room for one. B and C cannot both take box 1.', park: map({ bad: [b, c, boxes[0]] }, [[1, 0], [2, 0]]) }
      yield { say: 'If B takes it, C has to go to box 2 or 3, and that takes 10 seconds at least.', park: map({ now: [b, c], good: [boxes[0], boxes[1]] }, [[1, 0], [2, 1]]) }
      yield { say: 'Like this the last one is safe after 7 seconds. It cannot be done sooner, so 7 is the answer.', park: map({ now: [a, b, c], good: boxes }, [[0, 2], [1, 1], [2, 0]]) }
    },
  },
  hidden: [
    { name: 'Nobody in the park', in: { park: ['.S', '#.'] }, breaks: 'Code that takes at least one person for granted. Nobody has to go anywhere, so it takes 0 seconds.' },
    { name: 'Right beside it', in: { park: ['SP'] }, breaks: 'Beginning the range too high, or ending it too early. One second is enough here, and 0 seconds are not.' },
    { name: 'A hedge in between', in: { park: ['P#S', '.#.'] }, breaks: 'Counting rows and columns instead of walking. On paper the box is two squares away, but nobody gets there.', catches: ['Measures straight through the hedges', 'Forgets those who get no box'] },
    { name: 'One box too few', in: { park: ['S.P', 'P..', '..S', 'P.#'] }, breaks: 'Letting two people into one box, or only looking after those who get one.', catches: ['Lets several people into one box', 'Forgets those who get no box'] },
    { name: 'All in one row', in: { park: ['SS.PP'] }, breaks: 'Giving the nearest pair its box first. Then the other one has to walk 4 seconds, and 3 are enough.', catches: ['The nearest pair goes first', 'Takes people for hedges'] },
    { name: 'First come, first served', in: { park: ['S.P', '#SP'] }, breaks: 'Going through the people in the order of the map. The first one may take the lower box, but for the other one that is the only one near enough.', catches: ['Everybody takes the nearest free box in turn'] },
    { name: 'Round the outside', in: { park: ['P....', '.###.', '#S...'] }, breaks: 'Searching only up to rows plus columns. The way round the hedge takes 9 seconds on a map of 3 by 5.', catches: ['Looks only up to rows plus columns', 'Measures straight through the hedges'] },
    { name: 'Down, along and up again', in: { park: ['.#P..', '#.#..', 'S..#.', '.#...'] }, breaks: 'Searching only up to rows plus columns. This walk has 10 steps, and the map is 4 by 5.', catches: ['Looks only up to rows plus columns'] },
    { name: 'Past the others', in: { park: ['#P#.', 'SPS#', '#.##'] }, breaks: 'Taking people for hedges. The upper one has to get past the other one, whichever box he goes to.', catches: ['Takes people for hedges'] },
    { name: 'Eight and eight', size: 12, make: (r, n) => crowd(r, n, 8, 8, 20), breaks: 'Giving boxes away in turn. Among eight people there is nearly always one who would need another one more.' },
    { name: 'Thirteen and thirteen', size: 15, make: (r, n) => crowd(r, n, 13, 13, 25), breaks: 'Trying every way to share out the boxes. For 13 people there are more than 6 billion.', catches: ['every-sharing'] },
    { name: 'Largest size, one long corridor', size: 30, make: (r, n) => corridor(n), want: ({ park }) => park.join('').replace(/#/g, '').length - spots(park, 'P').length, breaks: 'Looking only up to rows plus columns, or giving the nearest boxes away first. Everybody wants the same box here.', catches: ['every-sharing', 'Looks only up to rows plus columns', 'The nearest pair goes first'] },
    { name: 'Largest size, by chance', size: 30, make: (r, n) => crowd(r, n, 200, 200, 40), breaks: 'Trying every way to share out the boxes, with 200 people.', catches: ['every-sharing', 'Everybody takes the nearest free box in turn'] },
    { name: 'Largest size, one box missing', size: 30, make: (r, n) => crowd(r, n, 200, 199, 0), want: ({ park }) => (spots(park, 'S').length < spots(park, 'P').length ? -1 : undefined), breaks: 'Trying every way, only to find that none is good. That somebody stays outside can be seen in the first check.', catches: ['every-sharing', 'Lets several people into one box', 'Forgets those who get no box'] },
  ],
  random(r, n) {
    const rows = n ? Math.max(1, Math.floor(Math.sqrt(n))) : r.int(1, 4), cols = n ? rows : r.int(1, 5), people = r.int(0, 3), boxes = r.int(people ? people - 1 : 0, 4)
    const cells = r.shuffle([...Array(people).fill('P'), ...Array(boxes).fill('S'), ...Array(Math.max(0, rows * cols - people - boxes)).fill('.').map((x) => (r.chance(0.25) ? '#' : x))]).slice(0, rows * cols).join('')
    return { park: upTo(rows).map((i) => cells.slice(i * cols, (i + 1) * cols)) }
  },

  approaches: [
    {
      id: 'every-sharing',
      name: 'Try every way to share out the boxes',
      time: 'O(n!)', space: 'O(n²)',
      growth: false,
      cost: 'The first of n people can take any of the boxes, the next one any of the rest, and so on. With 12 people and 12 boxes that makes 479 million ways, and with 200 of each there is no name for the number.',
      idea: [
        'First walk in rings from each person: all squares one second away, then all that are two away. That says how long he needs to each box.',
        'Then give the people a box one after the other. When all have one, the slowest of them counts. Take the last choice back, try the next one, and keep the smallest of these numbers.',
      ],
      right: 'The walk in rings reaches every square as early as possible, as it never looks at a farther one first. After that every way to share out the boxes is tried once, so the best one is among them. If no way gives a box to everybody, nothing is ever kept, and the answer is -1.',
      use: 'For up to about ten people, and to check the other way.',
      views: { park: { type: 'grid', label: 'arrows: who walks where', look: 'map' }, table: { type: 'grid', label: 'seconds from each person to each box' } },
      *steps({ park }) {
        const { people, boxes, time, map, table } = sceneOf(park), box = [], found = []
        let best = -1, tried = 0
        const give = (p, latest) => {
          if (p === people.length) { tried++; if (best < 0 || latest < best) { best = latest; found.push([[...box], latest, tried]) } return }
          for (const b of upTo(boxes.length)) if (time[p][b] >= 0 && !box.includes(b)) { box.push(b); give(p + 1, Math.max(latest, time[p][b])); box.pop() }
        }
        give(0, 0)
        yield { at: 'walk', say: people.length && boxes.length ? 'The walks in rings are done. The table says how many seconds each person needs to each box.' : people.length ? 'There is no box at all.' : 'There is nobody in the park.', vars: {}, park: map(), table: table(people.length) }
        let last = 0
        for (const [way, latest, k] of people.length ? found : []) {
          const skipped = k - last - 1
          last = k
          yield { at: ['give', 'keep'], say: `${skipped ? `${skipped} ${skipped === 1 ? 'way was' : 'ways were'} no better. ` : ''}Way ${k}: ${list(way.map((b, p) => `${WHO[p]} to ${b + 1}`))}. The last one is safe after ${seconds(latest)}.`, vars: {}, park: map({ now: people, good: way.map((b) => boxes[b]) }, way.map((b, p) => [p, b])), table: table(people.length, { good: way.map((b, p) => [p, b]) }) }
        }
        const top = found.at(-1)?.[0] ?? []
        yield { at: 'end', say: !people.length ? 'So nobody has to go anywhere: 0 seconds.' : best < 0 ? 'No way gives everybody a box of their own. The answer is -1.' : `${tried === 1 ? 'There is no other way' : `All ${tried} ways have been tried`}. The best takes ${seconds(best)}.`, vars: {}, park: map({ [best < 0 ? 'bad' : 'good']: people }, top.map((b, p) => [p, b])), table: table(people.length, { good: top.map((b, p) => [p, b]) }) }
        return best
      },
      code: {
        python: `
from collections import deque

def seconds_to_shelter(park):
    near = [boxes_from(park, r, c) for r, row in enumerate(park)
            for c, sign in enumerate(row) if sign == 'P']   #@ walk
    used, best = set(), -1

    def give(p, latest):
        nonlocal best
        if p == len(near):
            if best < 0 or latest < best:         #@ keep
                best = latest                     #@ keep
            return
        for box, seconds in near[p]:
            if box not in used:
                used.add(box)                     #@ give
                give(p + 1, max(latest, seconds))
                used.remove(box)

    give(0, 0)
    return best                                   #@ end

def boxes_from(park, r, c):
    time, queue, boxes = {(r, c): 0}, deque([(r, c)]), []
    while queue:
        r, c = queue.popleft()
        if park[r][c] == 'S':
            boxes.append(((r, c), time[r, c]))
        for a, b in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            inside = 0 <= a < len(park) and 0 <= b < len(park[0])
            if inside and park[a][b] != '#' and (a, b) not in time:
                time[a, b] = time[r, c] + 1
                queue.append((a, b))
    return boxes
`,
        js: `
function secondsToShelter(park) {
  const near = [];
  park.forEach((row, r) => [...row].forEach((sign, c) => {
    if (sign === 'P') near.push(boxesFrom(park, r, c));   //@ walk
  }));
  const used = new Set();
  let best = -1;

  function give(p, latest) {
    if (p === near.length) {
      if (best < 0 || latest < best) best = latest;   //@ keep
      return;
    }
    for (const [box, seconds] of near[p]) {
      if (used.has(box)) continue;
      used.add(box);                              //@ give
      give(p + 1, Math.max(latest, seconds));
      used.delete(box);
    }
  }

  give(0, 0);
  return best;                                    //@ end
}

function boxesFrom(park, r, c) {
  const cols = park[0].length, boxes = [], time = new Map([[r * cols + c, 0]]);
  for (const [square, seconds] of time) {
    const r = Math.floor(square / cols), c = square % cols;
    if (park[r][c] === 'S') boxes.push([square, seconds]);
    for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      const sign = park[a]?.[b] ?? '#';
      if (sign !== '#' && !time.has(a * cols + b)) time.set(a * cols + b, seconds + 1);
    }
  }
  return boxes;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static boolean[] used;
  static int best;

  static void give(int p, int latest) {
    if (p == near.size()) {
      if (best < 0 || latest < best) best = latest;   //@ keep
      return;
    }
    for (int[] box : near.get(p)) {
      if (used[box[0]]) continue;
      used[box[0]] = true;                        //@ give
      give(p + 1, Math.max(latest, box[1]));
      used[box[0]] = false;
    }
  }

  static int secondsToShelter(String[] park) {
    int rows = park.length, cols = park[0].length();
    near = new ArrayList<>();
    for (int i = 0; i < rows * cols; i++) {
      if (park[i / cols].charAt(i % cols) == 'P') near.add(boxesFrom(park, i));   //@ walk
    }
    used = new boolean[rows * cols];
    best = -1;
    give(0, 0);
    return best;                                  //@ end
  }

  static List<int[]> boxesFrom(String[] park, int start) {
    int rows = park.length, cols = park[0].length();
    int[] time = new int[rows * cols];
    Arrays.fill(time, -1);
    time[start] = 0;
    List<int[]> boxes = new ArrayList<>();
    Deque<Integer> queue = new ArrayDeque<>(List.of(start));
    while (!queue.isEmpty()) {
      int i = queue.poll(), r = i / cols, c = i % cols;
      if (park[r].charAt(c) == 'S') boxes.add(new int[] {i, time[i]});
      for (int[] d : new int[][] {{-1, 0}, {1, 0}, {0, -1}, {0, 1}}) {
        int a = r + d[0], b = c + d[1];
        if (a < 0 || a == rows || b < 0 || b == cols) continue;
        if (park[a].charAt(b) == '#' || time[a * cols + b] >= 0) continue;
        time[a * cols + b] = time[i] + 1;
        queue.add(a * cols + b);
      }
    }
    return boxes;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<vector<pair<int, int>>> near;
vector<char> used;
int best;

vector<pair<int, int>> boxesFrom(const vector<string>& park, int start) {
  int rows = park.size(), cols = park[0].size();
  vector<int> time(rows * cols, -1), line = {start};
  vector<pair<int, int>> boxes;
  time[start] = 0;
  for (size_t k = 0; k < line.size(); k++) {
    int i = line[k], r = i / cols, c = i % cols;
    if (park[r][c] == 'S') boxes.push_back({i, time[i]});
    const int steps[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    for (auto& d : steps) {
      int a = r + d[0], b = c + d[1];
      if (a < 0 || a == rows || b < 0 || b == cols) continue;
      if (park[a][b] == '#' || time[a * cols + b] >= 0) continue;
      time[a * cols + b] = time[i] + 1;
      line.push_back(a * cols + b);
    }
  }
  return boxes;
}

void give(int p, int latest) {
  if (p == (int)near.size()) {
    if (best < 0 || latest < best) best = latest;   //@ keep
    return;
  }
  for (auto [box, seconds] : near[p]) {
    if (used[box]) continue;
    used[box] = 1;                                //@ give
    give(p + 1, max(latest, seconds));
    used[box] = 0;
  }
}

int secondsToShelter(const vector<string>& park) {
  int rows = park.size(), cols = park[0].size();
  near.clear();
  for (int i = 0; i < rows * cols; i++) {
    if (park[i / cols][i % cols] == 'P') near.push_back(boxesFrom(park, i));   //@ walk
  }
  used.assign(rows * cols, 0);
  best = -1;
  give(0, 0);
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'halve-the-time',
      name: 'Guess the time, and halve the range',
      time: 'O(n · f + n · m · log f)', space: 'O(f + m)',
      growth: false,
      cost: 'n people, f squares, and m pairs of a person and a box. The walks take 200 times 900 steps. Each of the ten checks searches a box for 200 people, and only in the worst case does a search look at all 40,000 pairs.',
      idea: [
        'Walk in rings from each person, so that you know the seconds to each box. Now take a limit and ask: can everybody be safe by then? Only the boxes that are near enough count.',
        'To check it, give the people boxes one after the other. If the box somebody wants has been given away, ask its owner whether he can take another one, and if need be he asks the next one in turn. If somebody gets no box even so, the limit is too short.',
        'If a limit is enough, every longer one is enough too. So always check the middle of the range, and keep the half in which the answer lies.',
      ],
      right: [
        'If somebody gets no box, look at all who were asked. They and he are one more than the boxes they can reach by then, so for this group there are too few. That is a proof, and not bad luck with the order.',
        'The range always keeps the answer: a middle that is enough stays in it, and one that is too short is left out with everything below. It gets smaller with each check, and the last number left is the smallest limit that is enough.',
      ],
      use: 'Whenever the worst case should be as small as possible, and a given limit is easier to check than the best one to find.',
      views: { park: { type: 'grid', label: 'seconds from one person, or the walks', look: 'map' }, table: { type: 'grid', label: 'seconds to each box, amber: in time' } },
      *steps({ park }) {
        const { people, boxes, rings, time, names, map, table } = sceneOf(park), n = people.length
        const check = (limit) => {
          const guest = Array(boxes.length).fill(-1)
          for (const p of upTo(n)) {
            const asked = []
            const place = (q) => { for (const b of upTo(boxes.length).filter((x) => time[q][x] >= 0).sort((x, y) => time[q][x] - time[q][y])) { if (time[q][b] > limit) return false; if (asked.includes(b)) continue; asked.push(b); if (guest[b] < 0 || place(guest[b])) { guest[b] = q; return true } } return false }
            if (!place(p)) return { stuck: [p, ...asked.map((b) => guest[b])].sort((a, b) => a - b), asked: asked.sort((a, b) => a - b), pairs: [] }
          }
          return { pairs: guest.flatMap((p, b) => (p < 0 ? [] : [[p, b]])) }
        }
        const early = (limit) => time.flatMap((row, p) => row.flatMap((t, b) => (t >= 0 && t <= limit ? [[p, b]] : [])))
        for (const p of upTo(n)) {
          const got = upTo(boxes.length).filter((b) => time[p][b] >= 0)
          yield { at: 'walk', say: got.length ? `${WHO[p]} walks in rings: ${list(got.map((b) => `${seconds(time[p][b])} to box ${b + 1}`))}.` : `${WHO[p]} walks in rings, and does not get to any box.`, vars: {}, park: map({ now: [people[p]], good: got.map((b) => boxes[b]) }, [], names.map((row, r) => row.map((x, c) => (x === '#' ? x : rings[p].time[r][c] < 0 ? '.' : rings[p].time[r][c])))), table: table(p + 1) }
        }
        const short = ({ stuck, asked }) => (asked.length ? `${list(stuck.map((p) => WHO[p]))} can only get to ${asked.length === 1 ? 'box' : 'boxes'} ${list(asked.map((b) => b + 1))}` : `${WHO[stuck[0]]} gets to no box`)
        let low = 0, high = park.length * park[0].length, now = check(high)
        if (now.stuck) {
          yield { at: 'first', say: `Even without any limit ${short(now)}. So the answer is -1.`, vars: { low, high }, park: map({ bad: now.stuck.map((p) => people[p]) }), table: table(n) }
          return -1
        }
        yield { at: 'first', say: n ? `No walk takes ${high} seconds or more, as there are only ${high} squares. With this limit everybody gets a box.` : 'There is nobody in the park.', vars: { low, high }, park: map({ good: now.pairs.map(([, b]) => boxes[b]) }, now.pairs), table: table(n, { good: now.pairs }) }
        let best = now.pairs
        while (low < high) {
          const middle = (low + high) >> 1
          now = check(middle)
          if (now.stuck) low = middle + 1
          else { high = middle; best = now.pairs }
          yield now.stuck
            ? { at: ['half', 'short'], say: `${seconds(middle)[0].toUpperCase()}${seconds(middle).slice(1)}? Too short: by then ${short(now)}. So it takes at least ${low}.`, vars: { low, middle, high }, park: map({ bad: now.stuck.map((p) => people[p]), now: now.asked.map((b) => boxes[b]) }), table: table(n, { now: early(middle) }) }
            : { at: ['half', 'enough'], say: n ? `${seconds(middle)}? Enough: ${list(now.pairs.sort((a, b) => a[0] - b[0]).map(([p, b]) => `${WHO[p]} to ${b + 1}`))}. So it takes at most ${high}.` : `${seconds(middle)}? Enough, as nobody has to go anywhere.`, vars: { low, middle, high }, park: map({ now: people, good: now.pairs.map(([, b]) => boxes[b]) }, now.pairs), table: table(n, { now: early(middle).filter(([p, b]) => !now.pairs.some((q) => q[0] === p && q[1] === b)), good: now.pairs }) }
        }
        yield { at: 'end', say: `Only one number is left: ${seconds(low)}.`, vars: { low, high }, park: map({ now: people, good: best.map(([, b]) => boxes[b]) }, best), table: table(n, { good: best }) }
        return low
      },
      code: {
        python: `
from collections import deque

def seconds_to_shelter(park):
    near = [boxes_from(park, r, c) for r, row in enumerate(park)
            for c, sign in enumerate(row) if sign == 'P']   #@ walk

    def enough(limit):
        owner = {}

        def place(p, asked):
            for box, seconds in near[p]:
                if seconds > limit:
                    return False
                if box in asked:
                    continue
                asked.add(box)
                if box not in owner or place(owner[box], asked):
                    owner[box] = p
                    return True
            return False

        return all(place(p, set()) for p in range(len(near)))

    low, high = 0, len(park) * len(park[0])
    if not enough(high):                          #@ first
        return -1
    while low < high:
        middle = (low + high) // 2                #@ half
        if enough(middle):
            high = middle                         #@ enough
        else:
            low = middle + 1                      #@ short
    return low                                    #@ end

def boxes_from(park, r, c):
    time, queue, boxes = {(r, c): 0}, deque([(r, c)]), []
    while queue:
        r, c = queue.popleft()
        if park[r][c] == 'S':
            boxes.append(((r, c), time[r, c]))
        for a, b in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            inside = 0 <= a < len(park) and 0 <= b < len(park[0])
            if inside and park[a][b] != '#' and (a, b) not in time:
                time[a, b] = time[r, c] + 1
                queue.append((a, b))
    return boxes
`,
        js: `
function secondsToShelter(park) {
  const near = [];
  park.forEach((row, r) => [...row].forEach((sign, c) => {
    if (sign === 'P') near.push(boxesFrom(park, r, c));   //@ walk
  }));

  function enough(limit) {
    const owner = new Map();
    function place(p, asked) {
      for (const [box, seconds] of near[p]) {
        if (seconds > limit) return false;
        if (asked.has(box)) continue;
        asked.add(box);
        if (!owner.has(box) || place(owner.get(box), asked)) {
          owner.set(box, p);
          return true;
        }
      }
      return false;
    }
    return near.every((_, p) => place(p, new Set()));
  }

  let low = 0, high = park.length * park[0].length;
  if (!enough(high)) return -1;                   //@ first
  while (low < high) {
    const middle = (low + high) >> 1;             //@ half
    if (enough(middle)) high = middle;            //@ enough
    else low = middle + 1;                        //@ short
  }
  return low;                                     //@ end
}

function boxesFrom(park, r, c) {
  const cols = park[0].length, boxes = [], time = new Map([[r * cols + c, 0]]);
  for (const [square, seconds] of time) {
    const r = Math.floor(square / cols), c = square % cols;
    if (park[r][c] === 'S') boxes.push([square, seconds]);
    for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      const sign = park[a]?.[b] ?? '#';
      if (sign !== '#' && !time.has(a * cols + b)) time.set(a * cols + b, seconds + 1);
    }
  }
  return boxes;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static int squares;

  static boolean place(int p, int limit, int[] owner, boolean[] asked) {
    for (int[] box : near.get(p)) {
      if (box[1] > limit) return false;
      if (asked[box[0]]) continue;
      asked[box[0]] = true;
      if (owner[box[0]] < 0 || place(owner[box[0]], limit, owner, asked)) {
        owner[box[0]] = p;
        return true;
      }
    }
    return false;
  }

  static boolean enough(int limit) {
    int[] owner = new int[squares];
    Arrays.fill(owner, -1);
    for (int p = 0; p < near.size(); p++) {
      if (!place(p, limit, owner, new boolean[squares])) return false;
    }
    return true;
  }

  static int secondsToShelter(String[] park) {
    int cols = park[0].length();
    squares = park.length * cols;
    near = new ArrayList<>();
    for (int i = 0; i < squares; i++) {
      if (park[i / cols].charAt(i % cols) == 'P') near.add(boxesFrom(park, i));   //@ walk
    }
    int low = 0, high = squares;
    if (!enough(high)) return -1;                 //@ first
    while (low < high) {
      int middle = (low + high) / 2;              //@ half
      if (enough(middle)) high = middle;          //@ enough
      else low = middle + 1;                      //@ short
    }
    return low;                                   //@ end
  }

  static List<int[]> boxesFrom(String[] park, int start) {
    int rows = park.length, cols = park[0].length();
    int[] time = new int[rows * cols];
    Arrays.fill(time, -1);
    time[start] = 0;
    List<int[]> boxes = new ArrayList<>();
    Deque<Integer> queue = new ArrayDeque<>(List.of(start));
    while (!queue.isEmpty()) {
      int i = queue.poll(), r = i / cols, c = i % cols;
      if (park[r].charAt(c) == 'S') boxes.add(new int[] {i, time[i]});
      for (int[] d : new int[][] {{-1, 0}, {1, 0}, {0, -1}, {0, 1}}) {
        int a = r + d[0], b = c + d[1];
        if (a < 0 || a == rows || b < 0 || b == cols) continue;
        if (park[a].charAt(b) == '#' || time[a * cols + b] >= 0) continue;
        time[a * cols + b] = time[i] + 1;
        queue.add(a * cols + b);
      }
    }
    return boxes;
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<vector<pair<int, int>>> near;
vector<int> owner;
vector<char> asked;

vector<pair<int, int>> boxesFrom(const vector<string>& park, int start) {
  int rows = park.size(), cols = park[0].size();
  vector<int> time(rows * cols, -1), line = {start};
  vector<pair<int, int>> boxes;
  time[start] = 0;
  for (size_t k = 0; k < line.size(); k++) {
    int i = line[k], r = i / cols, c = i % cols;
    if (park[r][c] == 'S') boxes.push_back({i, time[i]});
    const int steps[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    for (auto& d : steps) {
      int a = r + d[0], b = c + d[1];
      if (a < 0 || a == rows || b < 0 || b == cols) continue;
      if (park[a][b] == '#' || time[a * cols + b] >= 0) continue;
      time[a * cols + b] = time[i] + 1;
      line.push_back(a * cols + b);
    }
  }
  return boxes;
}

bool place(int p, int limit) {
  for (auto [box, seconds] : near[p]) {
    if (seconds > limit) return false;
    if (asked[box]) continue;
    asked[box] = 1;
    if (owner[box] < 0 || place(owner[box], limit)) {
      owner[box] = p;
      return true;
    }
  }
  return false;
}

bool enough(int limit, int squares) {
  owner.assign(squares, -1);
  for (size_t p = 0; p < near.size(); p++) {
    asked.assign(squares, 0);
    if (!place(p, limit)) return false;
  }
  return true;
}

int secondsToShelter(const vector<string>& park) {
  int cols = park[0].size(), squares = park.size() * cols;
  near.clear();
  for (int i = 0; i < squares; i++) {
    if (park[i / cols][i % cols] == 'P') near.push_back(boxesFrom(park, i));   //@ walk
  }
  int low = 0, high = squares;
  if (!enough(high, squares)) return -1;          //@ first
  while (low < high) {
    int middle = (low + high) / 2;                //@ half
    if (enough(middle, squares)) high = middle;   //@ enough
    else low = middle + 1;                        //@ short
  }
  return low;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Everybody takes the nearest free box in turn', js: parkWith({ share: `
  const used = new Set();
  let latest = 0;
  for (const boxes of near) {
    const mine = boxes.find(([box]) => !used.has(box));
    if (!mine) return -1;
    used.add(mine[0]);
    latest = Math.max(latest, mine[1]);
  }
  return latest;` }) },
    { name: 'The nearest pair goes first', js: parkWith({ share: `
  const pairs = near.flatMap((boxes, p) => boxes.map(([box, t]) => [t, p, box])).sort((a, b) => a[0] - b[0]);
  const safe = new Set(), used = new Set();
  let latest = 0;
  for (const [t, p, box] of pairs) {
    if (safe.has(p) || used.has(box)) continue;
    safe.add(p);
    used.add(box);
    latest = t;
  }
  return safe.size === near.length ? latest : -1;` }) },
    { name: 'Lets several people into one box', js: parkWith({ share: `
  let latest = 0;
  for (const boxes of near) {
    if (!boxes.length) return -1;
    latest = Math.max(latest, boxes[0][1]);
  }
  return latest;` }) },
    { name: 'Measures straight through the hedges', js: parkWith({ hedge: 'sign' }) },
    { name: 'Takes people for hedges', js: parkWith({ hedge: 'sign && sign !== "#" && sign !== "P"' }) },
    { name: 'Forgets those who get no box', js: parkWith({ share: `
  const safeBy = (limit) => {
    const owner = new Map();
    const place = (p, asked) => near[p].some(([box, t]) => {
      if (t > limit || asked.has(box)) return false;
      asked.add(box);
      if (owner.has(box) && !place(owner.get(box), asked)) return false;
      owner.set(box, p);
      return true;
    });
    return near.filter((_, p) => place(p, new Set())).length;
  };
  const most = safeBy(Infinity);
  let low = 0, high = park.length * cols;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (safeBy(middle) === most) high = middle;
    else low = middle + 1;
  }
  return low;` }) },
    { name: 'Looks only up to rows plus columns', js: parkWith({ never: 'let low = 0, high = park.length + park[0].length; if (!enough(high)) return -1;' }) },
  ],
  mistakes: [
    { title: 'Giving everybody the nearest box', text: 'The nearest box of one person may be the only one that another can reach in time. In which order you ask does not help, as there are parks in which every order goes wrong for somebody. Boxes have to be taken back again.', wrong: 'Everybody takes the nearest free box in turn', shows: { park: ['SSPP'] } },
    { title: 'Beginning with the shortest walks', text: 'It sounds fair: always join the two that are closest to each other. But what counts is the **last** person, and short walks at the beginning can leave a very long one for the end.', wrong: 'The nearest pair goes first', shows: { park: ['P', 'P', 'S', 'S'] } },
    { title: 'A range that ends too early', text: 'Without hedges nobody walks farther than rows plus columns. Round hedges a walk can touch nearly every square. So let the range end at the number of squares, which only costs a few more halvings.', wrong: 'Looks only up to rows plus columns', shows: { park: ['....', '..#.', 'S#..', '##P.'] } },
    { title: 'Forgetting the answer -1', text: 'Halving always ends with some number, also if no limit is enough. So check the largest limit first. If not everybody gets a box even then, there is no answer to look for.', wrong: 'Forgets those who get no box', shows: { park: ['PSP'] } },
  ],
  questions: [
    { q: 'Is it possible without halving?', a: 'Yes. Sort all pairs of person and box by their seconds and allow them one after the other. After each new one, look whether somebody without a box can get one now. Those who have one keep a box, so nothing begins anew. When all have one, the last pair says the time.' },
    { q: 'What if a box had room for three?', a: 'Then a box is only full when three people own it. Whoever wants it then asks these three, one after the other, whether they can go somewhere else. Or you write the box down three times, which is less work to write and more to run.' },
    { q: 'And if the sum of all walks should be as small as possible?', a: 'That is another question with other answers. To save two seconds for one person you may send another one 1 second farther, even if he is the last. It needs the cheapest assignment, where pairs have prices, and halving does not help.' },
    { q: 'Should the walks begin at the people or at the boxes?', a: 'It makes no difference for the result, as every walk is just as long backwards. Begin where there are fewer. With 5 boxes and 200 people, 5 walks are enough.' },
  ],
  related: ['most-pairs-between-two-sides', 'pairs-when-there-are-no-two-sides', 'stable-pairs', 'how-much-flows-through'],
}

// A square park of n by n, with so many people, boxes and hedges at random squares
function crowd(r, n, people, boxes, hedges) {
  const part = Math.min(1, (n * n * 0.9) / (people + boxes + hedges)), cells = Array(n * n).fill('.')
  const signs = [...Array(Math.floor(people * part)).fill('P'), ...Array(Math.floor(boxes * part)).fill('S'), ...Array(Math.floor(hedges * part)).fill('#')]
  r.shuffle(upTo(n * n)).slice(0, signs.length).forEach((i, k) => { cells[i] = signs[k] })
  return { park: upTo(n).map((i) => cells.slice(i * n, (i + 1) * n).join('')) }
}
// One way that winds through the whole park: people at its beginning, boxes at its end
function corridor(n) {
  const cells = upTo(n).map(() => Array(n).fill('#')), way = []
  for (let r = 0; r < n; r += 2) {
    const left = r % 4 === 0
    for (const c of upTo(n)) way.push([r, left ? c : n - 1 - c])
    if (r + 2 < n) way.push([r + 1, left ? n - 1 : 0])
  }
  const k = Math.min(200, Math.floor(way.length * 0.44))
  way.forEach(([r, c], i) => { cells[r][c] = i < k ? 'P' : i >= way.length - k ? 'S' : '.' })
  return { park: cells.map((row) => row.join('')) }
}
// The best way with one thing changed, for the answers that are wrong
function parkWith({ hedge = 'sign && sign !== "#"', never = 'let low = 0, high = park.length * park[0].length; if (!enough(high)) return -1;', share }) {
  return `
function secondsToShelter(park) {
  const cols = park[0].length, near = [];
  park.forEach((row, r) => [...row].forEach((x, c) => {
    if (x !== 'P') return;
    const boxes = [], time = new Map([[r * cols + c, 0]]);
    for (const [square, seconds] of time) {
      const r = Math.floor(square / cols), c = square % cols;
      if (park[r][c] === 'S') boxes.push([square, seconds]);
      for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        const sign = park[a]?.[b];
        if (${hedge} && !time.has(a * cols + b)) time.set(a * cols + b, seconds + 1);
      }
    }
    near.push(boxes);
  }));
  ${share ?? `
  const enough = (limit) => {
    const owner = new Map();
    const place = (p, asked) => {
      for (const [box, seconds] of near[p]) {
        if (seconds > limit) return false;
        if (asked.has(box)) continue;
        asked.add(box);
        if (!owner.has(box) || place(owner.get(box), asked)) { owner.set(box, p); return true; }
      }
      return false;
    };
    return near.every((_, p) => place(p, new Set()));
  };
  ${never}
  while (low < high) {
    const middle = (low + high) >> 1;
    if (enough(middle)) high = middle;
    else low = middle + 1;
  }
  return low;`}
}
`
}
