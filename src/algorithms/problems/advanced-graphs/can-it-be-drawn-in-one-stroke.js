const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const linesText = (k) => (k === 1 ? '1 line' : `${k} lines`)
// The figure of the first sample: a fish, with its nose at 3 and the tail fin on the right
const SPOTS = {
  '[[0,1],[5,2],[1,4],[3,0],[4,3],[1,5],[2,1],[0,4]]': [[1.4, 0.4], [2.7, 1.25], [3.8, 2.5], [0, 1.25], [1.4, 2.1], [3.8, 0]],
  '[[6,1],[1,4],[4,2]]': [[0, 1], [1, 0], [3, 0], [1.5, 1], [2, 0], [3, 1], [0, 0]],
}
const spotsOf = (lines) => SPOTS[JSON.stringify(lines)]
const countsOf = (n, lines) => { const count = Array(n).fill(0); for (const [a, b] of lines) { count[a]++; count[b]++ } return count }
// The figure. The lines of a stroke are numbered in the order in which they are drawn
function painter(n, lines) {
  const nodes = upTo(n), pos = spotsOf(lines), same = (a, b) => ([c, d]) => (a === c && b === d) || (a === d && b === c)
  return (tone = {}, stroke = [], colour = 'pair', notes) => {
    const drawn = stroke.slice(1).map((b, i) => lines.findIndex(same(stroke[i], b)))
    return { nodes, pos, tone, paths: { [colour]: drawn.map((id) => lines[id]) }, edges: lines.map(([a, b], id) => (drawn.includes(id) ? [a, b, drawn.indexOf(id) + 1] : [a, b])), ...(notes ? { notes } : {}) }
  }
}

export default {
  rank: 322,
  title: 'Drawn in one stroke',
  known: ['Eulerian graph', 'Seven Bridges of Königsberg'],
  also: ['Euler path exists', 'odd degree vertices', 'unicursal figure'],
  level: 'easy',
  sections: ['graph-search'],
  tags: ['graph', 'counting', 'depth-first search', 'union-find'],
  topics: ['graphs', 'graph-traversal', 'dsu'],
  about: 'Can a figure of icing be drawn on a cake without lifting the bag and without drawing any line twice? Counting is enough to tell.',

  task: [
    'A pastry cook draws figures of icing on cakes. A figure has `n` points, numbered from 0 to `n - 1`, and `lines` between them. A line `[a, b]` joins the points `a` and `b`, and no two lines join the same points.',
    'She would like to draw the whole figure **in one stroke**: the bag is never lifted, and no line is drawn twice. She may begin at any point and pass a point several times. A point without any line is not drawn at all.',
    'Return `true` if this is possible for the figure, otherwise `false`.',
  ],
  call: {
    name: 'oneStroke',
    takes: {
      n: { type: 'int', label: 'Points', min: 2, max: 100000, most: 7 },
      lines: { type: 'int[][]', label: 'Lines (from, to)', min: 0, max: 99999, least: 1, upTo: 100000, most: 10 },
    },
    gives: 'bool',
    valid({ n, lines }) {
      if (lines.some((l) => l.length !== 2)) return 'Each line needs two points, such as [0, 3].'
      if (lines.some(([a, b]) => a === b)) return 'A line has to join two different points.'
      const far = lines.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no point ${far}. With ${n} points the last one is ${n - 1}.`
      if (new Set(lines.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < lines.length) return 'Two points may be joined by one line only.'
    },
  },
  examples: [
    { in: { n: 6, lines: [[0, 1], [5, 2], [1, 4], [3, 0], [4, 3], [1, 5], [2, 1], [0, 4]] }, out: true, why: 'The stroke 0, 3, 4, 1, 5, 2, 1, 0, 4 draws each of the eight lines once.' },
    { in: { n: 4, lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]] }, out: false, why: 'A square with both diagonals. At all four points three lines meet, and only two of them could be start and end.' },
    { in: { n: 6, lines: [[0, 2], [2, 4], [4, 0], [1, 3], [3, 5], [5, 1]] }, out: false, why: 'Two triangles that do not touch. Each can be drawn in one stroke, but in between the bag has to be lifted.' },
    { in: { n: 6, lines: [[5, 1], [1, 2], [2, 5], [5, 3], [3, 0], [0, 5]] }, out: true, why: 'Two triangles that meet at point 5. Point 4 has no line, so it does not matter.' },
  ],
  limits: [
    { is: '2 to 100,000 points, 1 to 100,000 lines', so: 'Trying strokes is out of the question. Look at each line a few times at most.' },
    { is: 'Some points may have no line', so: 'They are no part of the figure. Do not demand that the stroke comes to them.', met: ({ n, lines }) => new Set(lines.flat()).size < n },
  ],
  hints: [
    'Draw a figure that works and watch one point in the middle of the stroke. How many lines does each visit use up?',
    'So at which points may an odd number of lines meet, and how many such points can there be?',
    'The count alone lets one kind of figure pass that is impossible all the same. Which one?',
  ],
  asks: {
    views: { figure: { type: 'graph', label: 'the figure, numbers: order of drawing' } },
    *steps({ n, lines }) {
      const paint = painter(n, lines), works = [0, 3, 4, 1, 5, 2, 1, 0, 4]
      yield { say: 'Six points and eight lines make a fish: the nose is at 3, the tail on the right.', figure: paint() }
      yield { say: 'Wanted is only yes or no: can the fish be drawn without lifting the bag and without drawing a line twice?', figure: paint() }
      yield { say: 'The stroke 0, 3, 4, 1, 0, 4 fails. All lines at 4 are drawn, so the bag is stuck there, and the tail is missing.', figure: paint({ bad: [4] }, [0, 3, 4, 1, 0, 4]) }
      yield { say: 'This one works: 0, 3, 4, 1, 5, 2, 1, 0, 4. All eight lines have a number, and none has two.', figure: paint({ good: works }, works, 'good') }
      yield { say: 'Look at 1. The bag comes in on line 3 and leaves on 4, comes in on 6 and leaves on 7. Every visit uses up two lines.', figure: paint({ now: [1] }, works, 'good') }
      yield { say: 'Only at the start and at the end a line has no partner. That is why three lines may meet at 0 and at 4, an odd number.', figure: paint({ pair: [0, 4] }, works, 'good', countsOf(n, lines)) }
      yield { say: 'A stroke has one start and one end, so more than two odd points are never possible. Here there are two, and the answer is true.', figure: paint({ pair: [0, 4] }, works, 'good', countsOf(n, lines)) }
    },
  },
  hidden: [
    { name: 'A single line', in: { n: 2, lines: [[1, 0]] }, breaks: 'Code that allows no odd point at all.', catches: ['Allows no odd point at all'] },
    { name: 'A star with three rays', in: { n: 4, lines: [[2, 0], [2, 1], [2, 3]] }, breaks: 'Code that only looks if everything hangs together.', catches: ['Only looks if everything hangs together'] },
    { name: 'Two lines far apart', in: { n: 5, lines: [[0, 3], [1, 4]] }, breaks: 'Code that follows each piece by itself: each of the two lines can be drawn in one stroke, both together cannot.' },
    { name: 'A ring', in: { n: 5, lines: [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'A ring and a line beside it', in: { n: 6, lines: [[0, 1], [1, 2], [2, 0], [4, 5]] }, breaks: 'Code that counts the odd points and nothing else.', catches: ['Counts the odd points and nothing else'] },
    { name: 'A house with a cross inside', in: { n: 5, lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [2, 4], [4, 3]] }, breaks: 'Code that allows no odd point at all.', catches: ['Allows no odd point at all'] },
    { name: 'A line with a point left over', in: { n: 7, lines: [[6, 1], [1, 4], [4, 2]] }, breaks: 'Code that demands that points without lines are reached too.', catches: ['Allows no odd point at all', 'Demands that points without lines are reached too'] },
    { name: 'A ring with two tails at one point', in: { n: 6, lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [0, 5]] }, breaks: 'Code that allows no odd point at all.', catches: ['Allows no odd point at all'] },
    { name: 'A ring of four and a line apart', in: { n: 6, lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5]] }, breaks: 'Code that counts the odd points and nothing else.', catches: ['Counts the odd points and nothing else'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try every stroke” runs out of time here.', catches: ['try-every-stroke'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every stroke” runs out of memory here in JavaScript and Python.', catches: ['try-every-stroke: js, python'] },
  ],
  random(r, n) {
    if (n > 7) {
      // One large ring, two separate ones, or a ring that is torn in two places
      const mix = r.shuffle(upTo(n)), half = Math.floor(n / 2), kind = r.int(0, 2)
      const ring = (from, to) => upTo(to - from).map((i) => [mix[from + i], mix[from + ((i + 1) % (to - from))]])
      return { n, lines: r.shuffle(kind === 1 ? [...ring(0, half), ...ring(half, n)] : ring(0, n)).slice(kind === 2 ? 2 : 0) }
    }
    // A stroke that never draws a line twice, often with one or two lines more
    const size = r.int(3, 7), used = new Map(), key = (a, b) => Math.min(a, b) * size + Math.max(a, b)
    let at = r.int(0, size - 1)
    for (let left = r.int(2, 7); left > 0; left--) {
      const next = upTo(size).filter((x) => x !== at && !used.has(key(at, x)))
      if (!next.length) break
      const to = r.pick(next)
      used.set(key(at, to), r.chance(0.5) ? [at, to] : [to, at])
      at = to
    }
    for (let more = r.int(0, 2); more > 0; more--) { const a = r.int(0, size - 2), b = r.int(a + 1, size - 1); if (!used.has(key(a, b))) used.set(key(a, b), [a, b]) }
    return { n: size, lines: r.shuffle([...used.values()]) }
  },
  // A ring: everything is in order, so nobody can stop early
  worst: (n) => ({ n, lines: upTo(n).map((i) => [i, (i + 1) % n]) }),

  approaches: [
    {
      id: 'try-every-stroke',
      name: 'Try every stroke',
      time: 'O(n · m!)', space: 'O(n + m)',
      growth: false,
      cost: 'Each of the n points can be the start, and in the worst case the m lines are tried in all orders. Fifteen lines may already mean millions of attempts.',
      idea: [
        'Put the pen down at some point and draw on over any line that is not there yet. If you are stuck too early, wipe out the last line and try another one.',
        'If no stroke works from this point, begin at the next. If no point works, the answer is `false`.',
      ],
      right: 'No order of lines is left out. So if there is a stroke, it is found, and if none is found, there is none.',
      use: 'To check small figures, and to get a feeling for where the bag gets stuck.',
      views: { figure: { type: 'graph', label: 'the stroke so far, numbered' } },
      *steps({ n, lines }) {
        const paint = painter(n, lines), near = upTo(n).map(() => []), used = Array(lines.length).fill(false), stroke = []
        lines.forEach(([a, b], id) => { near[a].push([b, id]); near[b].push([a, id]) })
        yield { at: 'begin', say: `Wanted is a stroke over ${lines.length === 1 ? 'the only line' : `all ${lines.length} lines`}. Try the points one after the other as a start.`, vars: { left: lines.length }, figure: paint() }
        let stuck = 0
        const draw = function* (point, left) {
          stroke.push(point)
          if (left === 0) return true
          let on = false
          for (const [other, id] of near[point]) {
            if (used[id]) continue
            on = used[id] = true
            if (yield* draw(other, left - 1)) return true
            used[id] = false
          }
          if (!on && stroke.length > 1 && ++stuck <= 3) yield { at: ['go', 'back'], say: `${stuck === 1 ? `Begin at ${stroke[0]}` : 'Wipe out lines until there is another choice, and draw on'}: ${stroke.join(', ')}. Stuck at ${point}, ${linesText(left)} ${left === 1 ? 'is' : 'are'} missing.`, vars: { left }, figure: paint({ bad: [point] }, stroke) }
          stroke.pop()
          return false
        }
        for (let start = 0; start < n; start++) {
          stuck = 0
          if (yield* draw(start, lines.length)) {
            yield { at: 'done', say: `${stuck ? `After ${stuck === 1 ? 'one dead end' : `${stuck} dead ends`} it works` : 'It works'}: ${stroke.join(', ')}. No line is missing, so the answer is true.`, vars: { left: 0 }, figure: paint({ good: stroke }, stroke, 'good') }
            return true
          }
          yield { at: 'back', say: stuck ? `No stroke from ${start} draws everything${stuck > 1 ? `, there are ${stuck} dead ends` : ''}. Try the next point.` : `At ${start} there is no line to begin with.`, vars: { left: lines.length }, figure: paint({ gone: [start] }) }
        }
        yield { at: 'none', say: 'All points were tried as a start, and every stroke got stuck too early. The answer is false.', vars: { left: lines.length }, figure: paint() }
        return false
      },
      code: {
        python: `
def one_stroke(n, lines):
    near = [[] for _ in range(n)]
    for number, (a, b) in enumerate(lines):
        near[a].append((b, number))
        near[b].append((a, number))
    used = [False] * len(lines)

    def draw(point, left):
        if left == 0:                          #@ done
            return True                        #@ done
        for other, number in near[point]:
            if not used[number]:
                used[number] = True            #@ go
                if draw(other, left - 1):      #@ go
                    return True
                used[number] = False           #@ back
        return False                           #@ back

    for start in range(n):                     #@ begin
        if draw(start, len(lines)):            #@ begin
            return True
    return False                               #@ none
`,
        js: `
function oneStroke(n, lines) {
  const near = Array.from({ length: n }, () => []);
  lines.forEach(([a, b], number) => {
    near[a].push([b, number]);
    near[b].push([a, number]);
  });
  const used = Array(lines.length).fill(false);

  function draw(point, left) {
    if (left === 0) return true;               //@ done
    for (const [other, number] of near[point]) {
      if (used[number]) continue;
      used[number] = true;                     //@ go
      if (draw(other, left - 1)) return true;  //@ go
      used[number] = false;                    //@ back
    }
    return false;                              //@ back
  }

  for (let start = 0; start < n; start++) {    //@ begin
    if (draw(start, lines.length)) return true;   //@ begin
  }
  return false;                                //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static boolean[] used;

  static boolean draw(int point, int left) {
    if (left == 0) return true;                //@ done
    for (int[] line : near.get(point)) {
      if (used[line[1]]) continue;
      used[line[1]] = true;                    //@ go
      if (draw(line[0], left - 1)) return true;   //@ go
      used[line[1]] = false;                   //@ back
    }
    return false;                              //@ back
  }

  static boolean oneStroke(int n, int[][] lines) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int i = 0; i < lines.length; i++) {
      near.get(lines[i][0]).add(new int[] {lines[i][1], i});
      near.get(lines[i][1]).add(new int[] {lines[i][0], i});
    }
    used = new boolean[lines.length];

    for (int start = 0; start < n; start++) {  //@ begin
      if (draw(start, lines.length)) return true;   //@ begin
    }
    return false;                              //@ none
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

struct Figure {
  vector<vector<pair<int, int>>> near;
  vector<bool> used;

  bool draw(int point, int left) {
    if (left == 0) return true;                //@ done
    for (auto [other, number] : near[point]) {
      if (used[number]) continue;
      used[number] = true;                     //@ go
      if (draw(other, left - 1)) return true;  //@ go
      used[number] = false;                    //@ back
    }
    return false;                              //@ back
  }
};

bool oneStroke(int n, const vector<vector<int>>& lines) {
  Figure figure;
  figure.near.resize(n);
  figure.used.assign(lines.size(), false);
  for (int i = 0; i < (int)lines.size(); i++) {
    figure.near[lines[i][0]].push_back({lines[i][1], i});
    figure.near[lines[i][1]].push_back({lines[i][0], i});
  }

  for (int start = 0; start < n; start++) {    //@ begin
    if (figure.draw(start, lines.size())) return true;   //@ begin
  }
  return false;                                //@ none
}
`,
      },
    },
    {
      id: 'count-then-look-around',
      name: 'Count odd points, then check the connection',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Counting looks at each of the m lines once. The walk afterwards takes every point off the stack once at most, and looks at each line from both of its ends.',
      idea: [
        'Every visit of a point uses up two of its lines, one to come and one to go. Only the start and the end of the stroke may keep a single line. So count the lines at each point: with more than two **odd points** the answer is `false`.',
        'One thing is still missing: the figure has to hang together. Begin at a point with a line, go to all its neighbours, from there to theirs, and mark each point as `seen`. The points that still have to be looked at wait on a stack.',
        'If a line is left with a point that was not seen, the bag would have to be lifted. Otherwise the answer is `true`.',
      ],
      right: 'More than two odd points are impossible, that is clear from the visits. The other direction: begin at an odd point and draw until you are stuck. Elsewhere there is always a second line, so this happens only at the other odd point. If lines are missing, then some point of the stroke has some of them, and from there a loop leads back to it. Put it in, and go on until no line is left.',
      use: 'The standard answer. The same counting is the first half of the search for the stroke itself.',
      views: { figure: { type: 'graph', label: 'the figure, at each point its lines counted' }, stack: { type: 'stack', label: 'points to look at' } },
      *steps({ n, lines }) {
        const paint = painter(n, lines), count = countsOf(n, lines), odd = upTo(n).filter((x) => count[x] % 2), near = upTo(n).map(() => [])
        for (const [a, b] of lines) { near[a].push(b); near[b].push(a) }
        yield { at: 'count', say: `Wanted are first the odd points, those where an odd number of lines meet. Count the lines at each point: ${odd.length ? `odd are ${list(odd)}` : 'all numbers are even'}.`, vars: { odd: odd.length }, figure: paint({ pair: odd }, [], 'pair', count), stack: { cells: [] } }
        if (odd.length > 2) {
          yield { at: 'stop', say: `A stroke has only one start and one end, but ${odd.length} points are odd. So the answer is false, and nothing else has to be looked at.`, vars: { odd: odd.length }, figure: paint({ bad: odd }, [], 'pair', count), stack: { cells: [] } }
          return false
        }
        const first = lines[0][0], seen = new Set([first]), stack = [first]
        yield { at: 'begin', say: `${odd.length ? 'Two are allowed, one as the start and one as the end' : 'That is allowed, the stroke ends where it began'}. Now see if all lines hang together. Begin at ${first}.`, vars: { odd: odd.length }, figure: paint({ kept: [first] }, [], 'pair', count), stack: { cells: [...stack] } }
        while (stack.length) {
          const at = stack.pop(), found = near[at].filter((x) => !seen.has(x))
          for (const x of found) { seen.add(x); stack.push(x) }
          yield { at: found.length ? ['walk', 'new'] : 'walk', say: `Look around from ${at}. ${found.length ? `New ${found.length === 1 ? 'is' : 'are'} ${list(found)}, put ${found.length === 1 ? 'it' : 'them'} on the stack.` : `${list(near[at])} ${near[at].length === 1 ? 'was' : 'were'} seen before. Each point comes on the stack only once, so nothing is added.`}`, vars: { odd: odd.length }, figure: paint({ now: [at], kept: [...stack], good: [...seen].filter((x) => x !== at && !stack.includes(x)) }, [], 'pair', count), stack: { cells: [...stack], tone: { now: upTo(stack.length).slice(stack.length - found.length) } } }
        }
        const lost = upTo(n).filter((x) => count[x] && !seen.has(x))
        yield { at: 'end', say: lost.length ? `The stack is empty, but ${list(lost)} ${lost.length === 1 ? 'was' : 'were'} never reached, although lines meet there. The bag has to be lifted: false.` : `Every point with a line was reached, and ${odd.length ? 'only two points are odd' : 'no point is odd'}. So the answer is true.`, vars: { odd: odd.length }, figure: paint({ good: [...seen], bad: lost }, [], 'pair', count), stack: { cells: [] } }
        return !lost.length
      },
      code: {
        python: `
def one_stroke(n, lines):
    near = [[] for _ in range(n)]
    for a, b in lines:
        near[a].append(b)
        near[b].append(a)
    odd = sum(len(others) % 2 for others in near)   #@ count
    if odd > 2:                                #@ stop
        return False                           #@ stop

    seen = [False] * n
    seen[lines[0][0]] = True #@ begin
    stack = [lines[0][0]] #@ begin
    while stack:
        for other in near[stack.pop()]:        #@ walk
            if not seen[other]: #@ walk
                seen[other] = True #@ new
                stack.append(other) #@ new
    return all(seen[a] for a, b in lines)      #@ end
`,
        js: `
function oneStroke(n, lines) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of lines) {
    near[a].push(b);
    near[b].push(a);
  }
  const odd = near.filter((others) => others.length % 2 === 1).length;   //@ count
  if (odd > 2) return false;                   //@ stop

  const seen = Array(n).fill(false);
  seen[lines[0][0]] = true; //@ begin
  const stack = [lines[0][0]]; //@ begin
  while (stack.length > 0) {
    for (const other of near[stack.pop()]) {   //@ walk
      if (seen[other]) continue; //@ walk
      seen[other] = true; //@ new
      stack.push(other); //@ new
    }
  }
  return lines.every(([a]) => seen[a]);        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean oneStroke(int n, int[][] lines) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] line : lines) {
      near.get(line[0]).add(line[1]);
      near.get(line[1]).add(line[0]);
    }
    int odd = 0;
    for (List<Integer> others : near) odd += others.size() % 2;   //@ count
    if (odd > 2) return false;                 //@ stop

    boolean[] seen = new boolean[n];
    seen[lines[0][0]] = true; //@ begin
    Deque<Integer> stack = new ArrayDeque<>(List.of(lines[0][0])); //@ begin
    while (!stack.isEmpty()) {
      for (int other : near.get(stack.pop())) {   //@ walk
        if (seen[other]) continue; //@ walk
        seen[other] = true; //@ new
        stack.push(other); //@ new
      }
    }
    for (int[] line : lines) {
      if (!seen[line[0]]) return false;        //@ end
    }
    return true;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool oneStroke(int n, const vector<vector<int>>& lines) {
  vector<vector<int>> near(n);
  for (const auto& line : lines) {
    near[line[0]].push_back(line[1]);
    near[line[1]].push_back(line[0]);
  }
  int odd = 0;
  for (const auto& others : near) odd += others.size() % 2;   //@ count
  if (odd > 2) return false;                   //@ stop

  vector<bool> seen(n, false);
  seen[lines[0][0]] = true; //@ begin
  vector<int> stack{lines[0][0]}; //@ begin
  while (!stack.empty()) {
    int point = stack.back();
    stack.pop_back();
    for (int other : near[point]) {            //@ walk
      if (seen[other]) continue; //@ walk
      seen[other] = true; //@ new
      stack.push_back(other); //@ new
    }
  }
  for (const auto& line : lines) {
    if (!seen[line[0]]) return false;          //@ end
  }
  return true;                                 //@ end
}
`,
      },
    },
    {
      id: 'line-by-line',
      name: 'Keep both counts while the lines come in',
      time: 'O(n + m · log n)', space: 'O(n)',
      cost: 'Every line changes two counts and asks twice for the head of a part. These searches shorten their own way, so they take log n steps on average at most, and in practice one or two.',
      idea: [
        'Two numbers decide everything: how many points are **odd**, and into how many separate `parts` the figure falls. Both can be kept up to date while the lines come in one after the other.',
        'A line changes its two points: what was even becomes odd, and the other way round. In the code, `ends` counts the lines at each point. A point that gets its first line begins a new part.',
        'For the parts use a **union-find**: `parent` leads from each point to another one of its part, and in the end to the head of the part. If the two ends have different heads, the line joins two parts into one.',
      ],
      right: 'After each line both numbers are correct for the lines so far. In the end the figure can be drawn exactly when it is one part with at most two odd points, as in the approach before.',
      use: 'When lines are added one by one and the answer is needed again after each. It also needs no lists of neighbours.',
      views: { figure: { type: 'graph', label: 'the lines so far' }, odd: { type: 'row', label: 'odd points', index: false } },
      *steps({ n, lines }) {
        const nodes = upTo(n), pos = spotsOf(lines), parent = upTo(n), count = Array(n).fill(0)
        const find = (x) => { while (parent[x] !== x) x = parent[x]; return x }
        let parts = 0
        const odds = () => nodes.filter((x) => count[x] % 2)
        const draw = (at, say, k, tone = { pair: odds() }) => ({ at, say, vars: { odd: odds().length, parts }, figure: { nodes, pos, edges: lines, tone, paths: { pair: lines.slice(0, Math.max(0, k)), now: k >= 0 && k < lines.length ? [lines[k]] : [] } }, odd: { cells: odds(), tone: { pair: odds().map((_, i) => i) } } })
        yield draw('begin', 'Wanted are two numbers: how many points are odd, and into how many parts the lines fall. Before the first line both are 0.', -1)
        for (const [k, [a, b]] of lines.entries()) {
          const fresh = [a, b].filter((x) => !count[x])
          parts += fresh.length
          count[a]++
          count[b]++
          const one = find(a), two = find(b)
          if (one !== two) { parent[one] = two; parts-- }
          const what = fresh.length === 2 ? 'Both ends are new, so this is a part of its own' : fresh.length ? `Point ${fresh[0]} is new and joins the part of ${fresh[0] === a ? b : a}` : one !== two ? 'The ends belong to different parts, which become one' : 'Both ends belong to the same part already'
          yield draw(['count', ...(fresh.length ? ['new'] : []), 'join', ...(one !== two ? ['hang'] : [])], `Line from ${a} to ${b}. ${what}. ${odds().length ? `Odd ${odds().length === 1 ? 'is' : 'are'} now ${list(odds())}.` : 'Now no point is odd.'}`, k)
        }
        const good = parts === 1 && odds().length <= 2
        yield draw('end', good ? `One part, and ${odds().length ? 'two odd points: one is the start, the other the end' : 'no odd point: the stroke ends where it began'}. The answer is true.` : `${parts > 1 ? `The lines fall into ${parts} parts, so the bag has to be lifted` : `${odds().length} points are odd, but only two can be start and end`}. The answer is false.`, lines.length, good ? { good: nodes.filter((x) => count[x]) } : { bad: parts > 1 ? nodes.filter((x) => count[x] && find(x) !== find(lines[0][0])) : odds() })
        return good
      },
      code: {
        python: `
def one_stroke(n, lines):
    parent = list(range(n))
    ends = [0] * n

    def find(point):
        while parent[point] != point:
            parent[point] = parent[parent[point]]
            point = parent[point]
        return point

    odd = parts = 0                            #@ begin
    for a, b in lines:
        for point in (a, b):
            if ends[point] == 0:               #@ count
                parts += 1                     #@ new
            ends[point] += 1
            odd += 1 if ends[point] % 2 == 1 else -1   #@ count
        one, two = find(a), find(b)
        if one != two:                         #@ join
            parent[one] = two                  #@ hang
            parts -= 1                         #@ hang
    return parts == 1 and odd <= 2             #@ end
`,
        js: `
function oneStroke(n, lines) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const ends = Array(n).fill(0);

  function find(point) {
    while (parent[point] !== point) {
      parent[point] = parent[parent[point]];
      point = parent[point];
    }
    return point;
  }

  let odd = 0, parts = 0;                      //@ begin
  for (const line of lines) {
    for (const point of line) {
      if (ends[point] === 0) parts++;          //@ count new
      ends[point]++;
      odd += ends[point] % 2 === 1 ? 1 : -1;   //@ count
    }
    const one = find(line[0]), two = find(line[1]);
    if (one !== two) {                         //@ join
      parent[one] = two;                       //@ hang
      parts--;                                 //@ hang
    }
  }
  return parts === 1 && odd <= 2;              //@ end
}
`,
        java: `
class Solution {
  static int[] parent;

  static int find(int point) {
    while (parent[point] != point) {
      parent[point] = parent[parent[point]];
      point = parent[point];
    }
    return point;
  }

  static boolean oneStroke(int n, int[][] lines) {
    parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;
    int[] ends = new int[n];

    int odd = 0, parts = 0;                    //@ begin
    for (int[] line : lines) {
      for (int point : line) {
        if (ends[point] == 0) parts++;         //@ count new
        ends[point]++;
        odd += ends[point] % 2 == 1 ? 1 : -1;  //@ count
      }
      int one = find(line[0]), two = find(line[1]);
      if (one != two) {                        //@ join
        parent[one] = two;                     //@ hang
        parts--;                               //@ hang
      }
    }
    return parts == 1 && odd <= 2;             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int headOf(vector<int>& parent, int point) {
  while (parent[point] != point) {
    parent[point] = parent[parent[point]];
    point = parent[point];
  }
  return point;
}

bool oneStroke(int n, const vector<vector<int>>& lines) {
  vector<int> parent(n), ends(n, 0);
  for (int i = 0; i < n; i++) parent[i] = i;

  int odd = 0, parts = 0;                      //@ begin
  for (const auto& line : lines) {
    for (int point : line) {
      if (ends[point] == 0) parts++;           //@ count new
      ends[point]++;
      odd += ends[point] % 2 == 1 ? 1 : -1;    //@ count
    }
    int one = headOf(parent, line[0]), two = headOf(parent, line[1]);
    if (one != two) {                          //@ join
      parent[one] = two;                       //@ hang
      parts--;                                 //@ hang
    }
  }
  return parts == 1 && odd <= 2;               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the odd points and nothing else',
      js: `
function oneStroke(n, lines) {
  const count = Array(n).fill(0);
  for (const [a, b] of lines) { count[a]++; count[b]++; }
  return count.filter((c) => c % 2).length <= 2;
}
`,
    },
    {
      name: 'Allows no odd point at all',
      js: `
function oneStroke(n, lines) {
  const count = Array(n).fill(0), group = [...count.keys()];
  for (const [a, b] of lines) { count[a]++; count[b]++; const from = group[a], to = group[b]; group.forEach((g, i) => { if (g === from) group[i] = to; }); }
  return count.every((c) => c % 2 === 0) && lines.every(([a]) => group[a] === group[lines[0][0]]);
}
`,
    },
    {
      name: 'Only looks if everything hangs together',
      js: `
function oneStroke(n, lines) {
  const group = Array.from({ length: n }, (_, i) => i);
  for (const [a, b] of lines) { const from = group[a], to = group[b]; group.forEach((g, i) => { if (g === from) group[i] = to; }); }
  return lines.every(([a]) => group[a] === group[lines[0][0]]);
}
`,
    },
    {
      name: 'Demands that points without lines are reached too',
      js: `
function oneStroke(n, lines) {
  const count = Array(n).fill(0), group = [...count.keys()];
  for (const [a, b] of lines) { count[a]++; count[b]++; const from = group[a], to = group[b]; group.forEach((g, i) => { if (g === from) group[i] = to; }); }
  return count.filter((c) => c % 2).length <= 2 && new Set(group).size === 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the figure has to hang together', text: 'Two separate rings have no odd point at all, and still nobody can draw both without lifting the bag. The count is only half of the test.', wrong: 'Counts the odd points and nothing else', shows: { n: 6, lines: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] } },
    { title: 'Allowing only round trips', text: 'With no odd point the stroke ends where it began. But it may also end elsewhere, and then exactly two points are odd: the start and the end.', wrong: 'Allows no odd point at all', shows: { n: 3, lines: [[0, 1], [1, 2]] } },
    { title: 'Counting points that are not in the figure', text: 'A point without lines looks like a part of its own. It is not drawn, so it must not make the answer false. Begin the walk at a point that has a line, too.', wrong: 'Demands that points without lines are reached too', shows: { n: 4, lines: [[0, 1], [1, 3]] } },
    { title: 'Believing that being joined is enough', text: 'A star with three rays is in one piece, but each ray ends in a dead end. You can come out of only one of them, and go into only one.', wrong: 'Only looks if everything hangs together', shows: { n: 4, lines: [[0, 1], [0, 2], [0, 3]] } },
  ],
  questions: [
    { q: 'Can exactly one point be odd?', a: 'No. Every line has two ends, so all counts together give twice the number of lines, an even number. Odd points therefore always come in pairs, and the test “at most two” means none or two.' },
    { q: 'What do the bridges of Königsberg have to do with it?', a: 'There were seven bridges between four parts of the town, and people wondered whether a walk could cross each of them once. Leonhard Euler showed in 1736 that it cannot be done: all four parts have an odd number of bridges. It counts as the first theorem on graphs.' },
    { q: 'How many strokes are needed if one is not enough?', a: 'For a figure in one piece it is half the number of odd points. Each stroke has two ends, and every odd point has to be an end of one. The square with both diagonals takes two strokes.' },
    { q: 'What if two lines cross where no point is marked?', a: 'Then they have nothing to do with each other: the bag goes straight on. If it may turn there, the crossing has to be a point of its own, and its count is 4. An even point never does any harm.' },
    { q: 'How do I find the stroke itself?', a: 'Begin at an odd point, or anywhere if there is none. Draw until you are stuck, and put in the loops that are still missing. That is a problem of its own in this library.' },
  ],
  related: ['walk-over-every-link-once', 'count-connected-groups'],
}
