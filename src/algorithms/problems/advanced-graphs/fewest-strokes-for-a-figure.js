const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const few = (k) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][k] ?? String(k)
const wiresText = (k) => (k === 1 ? '1 piece of wire' : `${k} pieces of wire`)
const meetOf = (n, lines) => { const meet = Array(n).fill(0); for (const [a, b] of lines) { meet[a]++; meet[b]++ } return meet }
// Sample 1: a stick man whose head is a triangle, and a small kite beside him
const PLACES = {
  '11;0,1;1,2;8,9;4,1;1,6;4,3;10,8;6,7;5,4;9,10;7,1': [[0, 1], [1, 1], [2, 1], [0.2, 3], [1, 2], [1.8, 3], [0.45, 0], [1.55, 0], [2.9, 0.1], [3.7, 1.1], [2.8, 1.6]],
}
const figureOf = (n, lines) => (tone = {}, paths = {}, { notes, label } = {}) => {
  const pos = PLACES[[n, ...lines].join(';')]
  return { nodes: upTo(n), edges: label ? lines.map(([a, b], i) => (label[i] ? [a, b, label[i]] : [a, b])) : lines, ...(pos ? { pos } : {}), tone, paths, ...(notes ? { notes } : {}) }
}
const FIGURE = { type: 'graph', label: 'the figure' }
/** The points of each piece of the figure that has lines, smallest number first. */
function piecesOf(n, lines) {
  const near = upTo(n).map(() => []), seen = Array(n).fill(false), out = []
  for (const [a, b] of lines) { near[a].push(b); near[b].push(a) }
  for (let s = 0; s < n; s++) if (!seen[s] && near[s].length) {
    const all = [s]
    seen[s] = true
    for (const x of all) for (const y of near[x]) if (!seen[y]) { seen[y] = true; all.push(y) }
    out.push(all.sort((a, b) => a - b))
  }
  return out
}
const linesIn = (lines, points) => lines.filter(([a]) => points.includes(a))

export default {
  rank: 17015,
  title: 'Fewest pieces of wire for a figure',
  known: ['decomposing a graph into trails'],
  also: ['fewest strokes to draw a figure', 'minimum number of trails', 'euler trail decomposition', 'pen lifts'],
  level: 'medium',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'euler-paths', 'graph-search': 'neighbours' },
  tags: ['graph', 'counting', 'depth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'An artist bends figures out of wire, and along no line may the wire lie double. How few pieces of wire does a figure take?',

  task: [
    'An artist bends figures out of wire. Her sketch has `points` points, numbered from 0 to `points - 1`, and a list of `lines`. An entry `[a, b]` is a line between the points `a` and `b`. Two points can be joined by more than one line.',
    'Along each line there has to lie **exactly one layer of wire**. She may bend a piece of wire at every point as she likes, and it may come through the same point several times. It can end where it began.',
    'Return the smallest number of pieces of wire with which she can make the whole figure. The figure can consist of several parts that do not touch, and points without any line need no wire.',
  ],
  call: {
    name: 'fewestWires',
    takes: {
      points: { type: 'int', label: 'Points', min: 1, max: 100000, most: 11 },
      lines: { type: 'int[][]', label: 'Lines (from, to)', min: 0, max: 99999, least: 0, upTo: 100000, most: 12 },
    },
    gives: 'int',
    valid({ points, lines }) {
      if (lines.some((l) => l.length !== 2)) return 'Each line needs two points, such as [0, 3].'
      for (const [a, b] of lines) {
        if (a >= points || b >= points) return `There is no point ${Math.max(a, b)}. With ${points} ${points === 1 ? 'point' : 'points'} the last one is ${points - 1}.`
        if (a === b) return 'A line has to join two different points.'
      }
    },
  },
  examples: [
    { in: { points: 11, lines: [[0, 1], [1, 2], [8, 9], [4, 1], [1, 6], [4, 3], [10, 8], [6, 7], [5, 4], [9, 10], [7, 1]] }, out: 4, why: 'The man takes three pieces, such as 0–1–6–7–1–2, 1–4–3 and 4–5. The kite is a fourth one that closes to a ring.' },
    { in: { points: 6, lines: [[0, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 2]] }, out: 1, why: 'The wire can run 2, 0, 3, 2, 4, 5, 2. Point 1 has no line and needs no wire.' },
    { in: { points: 4, lines: [[3, 0], [0, 3], [1, 3], [3, 2]] }, out: 1, why: 'Between 3 and 0 there are two lines. So the wire can go 1, 3, 0, 3, 2.' },
  ],
  limits: [
    { is: '1 to 100,000 points', so: 'Going through all lines again for each point would be 10 billion looks.' },
    { is: '0 to 100,000 lines, perhaps in many parts', so: 'The parts have to be found first, with one walk through the figure.' },
  ],
  hints: [
    'When a wire runs through a point, it takes two of the lines there. What does that mean for a point at which three lines meet?',
    'Each piece of wire has two ends. Count the points at which an end has to lie, and do it for each part of the figure by itself.',
    'A part in which every point has an even number of lines has no such points at all. How many pieces of wire does it take?',
  ],
  asks: {
    views: { figure: FIGURE },
    *steps({ points, lines }) {
      const draw = figureOf(points, lines)
      yield { say: 'The sketch: a stick man with a pointed head, and a kite beside him. Every line becomes wire.', figure: draw() }
      yield { say: 'One piece of wire can be bent through many points, here 0, 1, 6, 7, 1, 2. It comes through point 1 twice, and that is fine.', figure: draw({ now: [0, 1, 6, 7, 2] }, { good: [[0, 1], [1, 6], [6, 7], [7, 1], [1, 2]] }) }
      yield { say: 'To get from 3 to 4, on to 5 and back to 1, it would lie double between 5 and 4. That is not allowed.', figure: draw({ now: [3, 4, 5, 1] }, { pair: [[4, 3], [4, 1]], bad: [[5, 4]] }) }
      yield { say: 'The kite does not touch the man, so it needs wire of its own. That piece closes to a ring.', figure: draw({ now: [8, 9, 10] }, { good: [[8, 9], [9, 10], [10, 8]] }) }
      yield { say: 'How many pieces does the whole figure take at least? Here it is 4.', figure: draw() }
    },
  },
  hidden: [
    { name: 'An empty sketch', in: { points: 1, lines: [] }, breaks: 'Asking for one piece of wire at least. No line, no wire: the answer is 0.', catches: ['Halves the odd points of the whole figure', 'Counts points without lines as parts'] },
    { name: 'Two rings', in: { points: 6, lines: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] }, breaks: 'Looking at the whole figure only. No point is odd, but one piece of wire cannot jump from ring to ring.', catches: ['Halves the odd points of the whole figure'] },
    { name: 'A star', in: { points: 6, lines: [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4]] }, breaks: 'Taking one piece of wire for each part. Six points are odd here, so there are six ends, and that makes three pieces.', catches: ['Takes one piece for each part'] },
    { name: 'A bow in the middle of a stick', in: { points: 5, lines: [[1, 0], [1, 2], [2, 3], [3, 1], [1, 4]] }, breaks: 'Beginning at a point with an even number of lines left. From 0 to 4 one piece is enough, with the ring in between.', catches: ['Begins at any point that has a line left'] },
    { name: 'From the middle to both sides', in: { points: 3, lines: [[0, 1], [2, 0]] }, breaks: 'Beginning at point 0, in the middle. Then the wire ends at 1 and the other half needs a second piece.', catches: ['Begins at any point that has a line left'] },
    { name: 'Two lines side by side', in: { points: 4, lines: [[0, 1], [1, 0], [2, 1], [1, 3]] }, breaks: 'Keeping neighbours in a set. Two lines between 0 and 1 become one there, and 0 and 1 turn odd.', catches: ['Takes two lines between the same points for one'] },
    { name: 'The same line, written twice', in: { points: 5, lines: [[2, 4], [2, 4], [2, 0], [2, 3]] }, breaks: 'Putting the lines into a set as they are written. Two equal entries are two lines here, and with one of them gone, 2 and 4 turn odd.', catches: ['Takes two lines between the same points for one'] },
    { name: 'Single points everywhere', in: { points: 7, lines: [[4, 2]] }, breaks: 'Counting a point without lines as a part of the figure. Five of them lie around a single line.', catches: ['Counts points without lines as parts'] },
    { name: 'Three lines between two points', in: { points: 5, lines: [[1, 3], [3, 1], [1, 3], [0, 4], [4, 0]] }, breaks: 'Throwing away lines that stand there already. 0 and 4 form a ring of two lines, and 1 and 3 are odd.', catches: ['Halves the odd points of the whole figure'] },
    { name: 'One long row, listed from its end', size: 100000, make: (r, n) => row(n), want: () => 1, breaks: 'Passing on the number of a part line by line until nothing changes. It moves on by one point per round, 99,999 times.', catches: ['pass-on-the-numbers'] },
    { name: 'As many rings as possible', size: 100000, make: (r, n) => rings(n), want: ({ points }) => Math.floor(points / 3), breaks: 'Halving the odd points of the whole figure. There is not one, and 33,333 rings want a piece of wire each.', catches: ['Halves the odd points of the whole figure'] },
    { name: 'One huge star', size: 100000, make: (r, n) => ({ points: n, lines: r.shuffle(upTo(n - 1)).map((i) => [n - 1, i]) }), want: ({ points }) => points >> 1, breaks: 'One piece of wire for each part. And searching the whole list for the next line of the point in the middle.', catches: ['Takes one piece for each part'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Whatever goes wrong only when odd points, rings and single points come together.', catches: ['Takes one piece for each part', 'Counts points without lines as parts', 'Begins at any point that has a line left'] },
  ],
  random(r, n) {
    const points = n ?? r.int(1, 7), lines = []
    if (points > 1) for (let k = n ?? r.int(0, r.pick([4, 9])); k > 0; k--) { const a = r.int(0, points - 1), c = r.int(0, points - 2), b = c < a ? c : c + 1; if (n || lines.filter((l) => l.includes(a) && l.includes(b)).length < 3) lines.push([a, b]) }
    return { points, lines }
  },
  worst: (n) => row(n),

  approaches: [
    {
      id: 'pass-on-the-numbers',
      name: 'Pass on the smallest number of each part',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'In one round you look at all m lines. In a bad order the smallest number moves on by only one point per round, so a row of 100,000 points takes nearly 100,000 rounds.',
      idea: [
        'A wire that runs through a point takes two lines there. So at a point with an odd number of lines some wire has to end, and each piece of wire has two ends. In a part with `odd` such points you need `odd / 2` pieces.',
        'If a part has no odd point, one piece is still needed: it closes to a ring.',
        'To tell the parts apart, give each point its own number and let the two ends of each line agree on the smaller one. Repeat that until a round changes nothing. Then all points of a part have the same number.',
      ],
      right: 'Fewer than odd / 2 pieces are impossible, because every odd point needs an end of its own. And so many are enough: join the odd points in pairs by odd / 2 extra lines. Now every point is even, one closed wire fits the whole part, and cutting out the extra lines leaves odd / 2 pieces. Without odd points the closed wire is the one piece.',
      use: 'For small figures, or when you have nothing but the list of lines and want to write little.',
      views: { figure: { type: 'graph', label: 'number of the part at each point' } },
      *steps({ points, lines }) {
        const draw = figureOf(points, lines), piece = upTo(points), meet = meetOf(points, lines), odd = Array(points).fill(0)
        const notes = () => Object.fromEntries(piece.map((p, x) => [x, p]))
        yield { at: 'begin', say: 'Each point begins as a part of its own and carries its own number.', vars: {}, figure: draw({}, {}, { notes: notes() }) }
        for (let round = 1, changed = true; changed; round++) {
          changed = false
          const moved = new Set()
          for (const [a, b] of lines) if (piece[a] !== piece[b]) { const less = Math.min(piece[a], piece[b]); for (const x of [a, b]) if (piece[x] !== less) { piece[x] = less; moved.add(x) } changed = true }
          const all = [...moved].sort((x, y) => x - y)
          yield { at: lines.length ? ['look', ...(changed ? ['pull'] : [])] : [], say: changed ? `Round ${round}: along each line both ends take the smaller number. ${all.length === 1 ? `Point ${all[0]} gets` : `Points ${list(all)} get`} a new one.` : `Round ${round}: both ends of every line agree. The parts are found.`, vars: {}, figure: draw({ now: all }, {}, { notes: notes() }) }
        }
        meet.forEach((m, x) => { odd[piece[x]] += m % 2 })
        const odds = upTo(points).filter((x) => meet[x] % 2)
        yield { at: ['meet', 'odd'], say: odds.length ? `At ${list(odds)} an odd number of lines meet. A wire has to end at each of these points.` : 'At every point an even number of lines meet. So no wire has to end anywhere.', vars: {}, figure: draw({ bad: odds }, {}, { notes: notes() }) }
        let wires = 0
        for (let x = 0; x < points; x++) if (piece[x] === x && meet[x]) {
          const own = upTo(points).filter((y) => piece[y] === x), more = Math.max(1, odd[x] / 2)
          wires += more
          yield { at: 'count', say: odd[x] ? `Part ${x} has ${odd[x]} odd points, so ${odd[x]} ends. That is ${wiresText(more)}.` : `Part ${x} has no odd point, but it has lines. So it takes 1 closed piece of wire.`, vars: { wires }, figure: draw({ good: own }, { good: linesIn(lines, own) }, { notes: notes() }) }
        }
        yield { at: 'end', say: `Together that makes ${wiresText(wires)}.`, vars: { wires }, figure: draw({}, { good: lines }, { notes: notes() }) }
        return wires
      },
      code: {
        python: `
def fewest_wires(points, lines):
    piece = list(range(points))                   #@ begin
    changed = True
    while changed:
        changed = False
        for a, b in lines:
            if piece[a] != piece[b]:              #@ look
                piece[a] = piece[b] = min(piece[a], piece[b])   #@ pull
                changed = True
    meet = [0] * points
    for a, b in lines:
        meet[a] += 1
        meet[b] += 1
    odd = [0] * points                            #@ meet
    for x in range(points):
        odd[piece[x]] += meet[x] % 2              #@ odd
    wires = 0
    for x in range(points):
        if piece[x] == x and meet[x] > 0:
            wires += max(1, odd[x] // 2)          #@ count
    return wires                                  #@ end
`,
        js: `
function fewestWires(points, lines) {
  const piece = Array.from({ length: points }, (_, x) => x);   //@ begin
  let changed = true;
  while (changed) {
    changed = false;
    for (const [a, b] of lines) {
      if (piece[a] !== piece[b]) {                     //@ look
        piece[a] = piece[b] = Math.min(piece[a], piece[b]);   //@ pull
        changed = true;
      }
    }
  }
  const meet = Array(points).fill(0);
  for (const [a, b] of lines) {
    meet[a]++;
    meet[b]++;
  }
  const odd = Array(points).fill(0);                   //@ meet
  for (let x = 0; x < points; x++) odd[piece[x]] += meet[x] % 2;   //@ odd
  let wires = 0;
  for (let x = 0; x < points; x++) {
    if (piece[x] === x && meet[x] > 0) {
      wires += Math.max(1, odd[x] / 2);                //@ count
    }
  }
  return wires;                                        //@ end
}
`,
        java: `
class Solution {
  static int fewestWires(int points, int[][] lines) {
    int[] piece = new int[points];
    for (int x = 0; x < points; x++) piece[x] = x;       //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;
      for (int[] line : lines) {
        int a = line[0], b = line[1];
        if (piece[a] != piece[b]) {                      //@ look
          piece[a] = piece[b] = Math.min(piece[a], piece[b]);   //@ pull
          changed = true;
        }
      }
    }
    int[] meet = new int[points], odd = new int[points];
    for (int[] line : lines) {
      meet[line[0]]++;
      meet[line[1]]++;
    }
    int wires = 0;                                       //@ meet
    for (int x = 0; x < points; x++) odd[piece[x]] += meet[x] % 2;   //@ odd
    for (int x = 0; x < points; x++) {
      if (piece[x] == x && meet[x] > 0) {
        wires += Math.max(1, odd[x] / 2);                //@ count
      }
    }
    return wires;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestWires(int points, const vector<vector<int>>& lines) {
  vector<int> piece(points), meet(points, 0), odd(points, 0);
  for (int x = 0; x < points; x++) piece[x] = x;         //@ begin
  bool changed = true;
  while (changed) {
    changed = false;
    for (const auto& line : lines) {
      int a = line[0], b = line[1];
      if (piece[a] != piece[b]) {                        //@ look
        piece[a] = piece[b] = min(piece[a], piece[b]);   //@ pull
        changed = true;
      }
    }
  }
  for (const auto& line : lines) {
    meet[line[0]]++;
    meet[line[1]]++;
  }
  int wires = 0;                                         //@ meet
  for (int x = 0; x < points; x++) odd[piece[x]] += meet[x] % 2;   //@ odd
  for (int x = 0; x < points; x++) {
    if (piece[x] == x && meet[x] > 0) {
      wires += max(1, odd[x] / 2);                       //@ count
    }
  }
  return wires;                                          //@ end
}
`,
      },
    },
    {
      id: 'lay-the-wire',
      name: 'Really lay the wire',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Every line gets its wire once. At each point you remember how far you have come in its list, so no used line is looked at twice from the same side.',
      idea: [
        'Try it with your hands. Begin at a point with an odd number of free lines and go on as long as there is a free line. You can only get stuck at another odd point, because from an even one there is always a way out.',
        'Do that until no odd point is left. What is free now consists of rings. A ring that touches a wire costs nothing: cut the wire open at that point and bend it round the ring as well.',
        'Only rings that touch no wire at all need a new piece.',
      ],
      right: 'A piece that is laid first connects two odd points and makes both even, so there are half as many such pieces as odd points. No way can do with fewer, because each odd point needs an end. The rings that remain are added to a wire when one touches them. A new piece is begun only in a part where no wire lies yet, and there one is needed in any case.',
      use: 'When you want to know how the pieces run, and not only how many there are.',
      views: { figure: { type: 'graph', label: 'number on a line: which piece lies there' } },
      *steps({ points, lines }) {
        const draw = figureOf(points, lines), at = upTo(points).map(() => []), label = Array(lines.length).fill(0), touched = []
        lines.forEach(([a, b], i) => { at[a].push([b, i]); at[b].push([a, i]) })
        const free = at.map((x) => x.length), fresh = (x) => at[x].find(([, i]) => !label[i])
        const lay = (x, wire) => { const way = [x]; touched.push([x, wire]); while (free[x]) { const [y, i] = fresh(x); label[i] = wire; free[x]--; free[y]--; x = y; way.push(x); touched.push([x, wire]) } return way }
        const pairs = (way) => way.slice(1).map((y, i) => [way[i], y]), odds = () => upTo(points).filter((x) => free[x] % 2)
        let wires = 0
        yield { at: [], say: odds().length ? `At ${list(odds())} an odd number of lines meet. Begin a wire at such a point.` : lines.length ? 'No point is odd, so the figure consists of rings only.' : 'There are no lines.', vars: {}, figure: draw({ bad: odds() }, {}, { label }) }
        for (let x = 0; x < points; x++) if (free[x] % 2) {
          const way = lay(x, ++wires)
          yield { at: 'odd', say: `Piece ${wires} begins at ${x}: ${way.join(', ')}. At ${way.at(-1)} no line is free any more. ${odds().length ? `Still odd: ${list(odds())}.` : 'No odd point is left.'}`, vars: { wires }, figure: draw({ good: way, bad: odds() }, { good: pairs(way) }, { label: [...label] }) }
        }
        for (let x = 0; x < points; x++) {
          while (touched.length) {
            const [y, wire] = touched.pop()
            if (!free[y]) continue
            const way = lay(y, wire)
            yield { at: 'ring', say: `Piece ${wire} comes past ${y}, and lines are free there. Bend it round the ring ${way.join(', ')}. That costs no new piece.`, vars: { wires }, figure: draw({ pair: way }, { pair: pairs(way) }, { label: [...label] }) }
          }
          if (free[x]) {
            const way = lay(x, ++wires)
            yield { at: 'closed', say: `No wire touches point ${x}, and its lines are free. Piece ${wires} runs ${way.join(', ')}.`, vars: { wires }, figure: draw({ good: way }, { good: pairs(way) }, { label: [...label] }) }
          }
        }
        yield { at: 'end', say: `Every line has its wire. It took ${wiresText(wires)}.`, vars: { wires }, figure: draw({}, { good: lines }, { label: [...label] }) }
        return wires
      },
      code: {
        python: `
def fewest_wires(points, lines):
    at = [[] for _ in range(points)]
    for i, (a, b) in enumerate(lines):
        at[a].append((b, i))
        at[b].append((a, i))
    free = [len(ends) for ends in at]
    place = [0] * points
    used = [False] * len(lines)
    touched = []

    def lay(x):
        touched.append(x)
        while free[x] > 0:
            y, i = at[x][place[x]]
            place[x] += 1
            if not used[i]:
                used[i] = True
                free[x] -= 1
                free[y] -= 1
                x = y
                touched.append(x)

    wires = 0
    for x in range(points):
        if free[x] % 2 == 1:
            lay(x)                  #@ odd
            wires += 1              #@ odd
    for x in range(points):
        while touched:
            y = touched.pop()
            if free[y] > 0:
                lay(y)              #@ ring
        if free[x] > 0:
            lay(x)                  #@ closed
            wires += 1              #@ closed
    return wires                    #@ end
`,
        js: `
function fewestWires(points, lines) {
  const at = Array.from({ length: points }, () => []);
  lines.forEach(([a, b], i) => {
    at[a].push([b, i]);
    at[b].push([a, i]);
  });
  const free = at.map((ends) => ends.length), place = Array(points).fill(0);
  const used = Array(lines.length).fill(false), touched = [];

  function lay(x) {
    touched.push(x);
    while (free[x] > 0) {
      const [y, i] = at[x][place[x]++];
      if (used[i]) continue;
      used[i] = true;
      free[x]--;
      free[y]--;
      x = y;
      touched.push(x);
    }
  }

  let wires = 0;
  for (let x = 0; x < points; x++) {
    if (free[x] % 2 === 1) {
      lay(x);                     //@ odd
      wires++;                    //@ odd
    }
  }
  for (let x = 0; x < points; x++) {
    while (touched.length > 0) {
      const y = touched.pop();
      if (free[y] > 0) lay(y);    //@ ring
    }
    if (free[x] > 0) {
      lay(x);                     //@ closed
      wires++;                    //@ closed
    }
  }
  return wires;                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> at;
  static int[] free, place;
  static boolean[] used;
  static ArrayDeque<Integer> touched;

  static void lay(int x) {
    touched.push(x);
    while (free[x] > 0) {
      int[] end = at.get(x).get(place[x]++);
      if (used[end[1]]) continue;
      used[end[1]] = true;
      free[x]--;
      x = end[0];
      free[x]--;
      touched.push(x);
    }
  }

  static int fewestWires(int points, int[][] lines) {
    at = new ArrayList<>();
    for (int x = 0; x < points; x++) at.add(new ArrayList<>());
    for (int i = 0; i < lines.length; i++) {
      at.get(lines[i][0]).add(new int[] {lines[i][1], i});
      at.get(lines[i][1]).add(new int[] {lines[i][0], i});
    }
    free = new int[points];
    for (int x = 0; x < points; x++) free[x] = at.get(x).size();
    place = new int[points];
    used = new boolean[lines.length];
    touched = new ArrayDeque<>();
    int wires = 0;
    for (int x = 0; x < points; x++) {
      if (free[x] % 2 == 1) {
        lay(x);                                //@ odd
        wires++;                               //@ odd
      }
    }
    for (int x = 0; x < points; x++) {
      while (!touched.isEmpty()) {
        int y = touched.pop();
        if (free[y] > 0) lay(y);               //@ ring
      }
      if (free[x] > 0) {
        lay(x);                                //@ closed
        wires++;                               //@ closed
      }
    }
    return wires;                              //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int fewestWires(int points, const vector<vector<int>>& lines) {
  vector<vector<pair<int, int>>> at(points);
  for (int i = 0; i < (int)lines.size(); i++) {
    at[lines[i][0]].push_back({lines[i][1], i});
    at[lines[i][1]].push_back({lines[i][0], i});
  }
  vector<int> free(points), place(points, 0), touched;
  for (int x = 0; x < points; x++) free[x] = at[x].size();
  vector<bool> used(lines.size(), false);

  auto lay = [&](int x) {
    touched.push_back(x);
    while (free[x] > 0) {
      auto [y, i] = at[x][place[x]++];
      if (used[i]) continue;
      used[i] = true;
      free[x]--;
      free[y]--;
      x = y;
      touched.push_back(x);
    }
  };

  int wires = 0;
  for (int x = 0; x < points; x++) {
    if (free[x] % 2 == 1) {
      lay(x);                     //@ odd
      wires++;                    //@ odd
    }
  }
  for (int x = 0; x < points; x++) {
    while (!touched.empty()) {
      int y = touched.back();
      touched.pop_back();
      if (free[y] > 0) lay(y);    //@ ring
    }
    if (free[x] > 0) {
      lay(x);                     //@ closed
      wires++;                    //@ closed
    }
  }
  return wires;                   //@ end
}
`,
      },
    },
    {
      id: 'count-the-odd-points',
      name: 'Walk through each part, count its odd points',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each point is visited once, and there you look at the lines that meet in it. Over all points that is two looks for each line.',
      idea: [
        'Nobody has asked how the wires run, only how many there are. So it is enough to count.',
        'Walk through one part of the figure after the other and count the points at which an odd number of lines meet. Each of them needs the end of a wire, and a wire has two ends: that makes `odd / 2` pieces.',
        'Only if the part has no odd point at all does it need one piece that closes to a ring. So each part adds the larger one of 1 and `odd / 2`.',
      ],
      right: 'An odd point cannot be served by wires that only run through it, because each of them takes two lines. So each odd point needs an end, which gives the lower limit. Whoever lays the wire from odd point to odd point and then bends the rings in reaches exactly this number. And parts that do not touch share no wire, so their numbers are added up.',
      use: 'Always, when only the number is asked for. It is two walks shorter than laying the wire.',
      views: { figure: { type: 'graph', label: 'how many lines meet at a point' } },
      *steps({ points, lines }) {
        const draw = figureOf(points, lines), meet = meetOf(points, lines), notes = {}, done = []
        let wires = 0
        yield { at: 'begin', say: 'Nothing is counted yet. Begin with the first point that has a line.', vars: { wires }, figure: draw({}, {}, { notes: {} }) }
        for (const part of piecesOf(points, lines)) {
          const odd = part.filter((x) => meet[x] % 2), own = linesIn(lines, part), old = [...done]
          yield { at: ['start', 'walk'], say: `Walk from ${part[0]} along the lines. ${part.length > 2 ? `You come to ${list(part.slice(1))}, and that is the whole part.` : `You come to ${part[1]}, and nowhere else.`}`, vars: { wires }, figure: draw({ now: part, kept: old }, { pair: own }, { notes: { ...notes } }) }
          for (const x of part) notes[x] = meet[x]
          yield { at: 'odd', say: odd.length ? `Count the lines at each of these points. ${odd.length === part.length ? 'All are odd' : `${few(odd.length).replace(/^./, (c) => c.toUpperCase())} are odd: ${list(odd)}`}. So ${few(odd.length)} ends of wire have to lie here.` : 'Count the lines at each of these points. All numbers are even, so no wire has to end here.', vars: { odd: odd.length, wires }, figure: draw({ bad: odd, now: part.filter((x) => !odd.includes(x)), kept: old }, { pair: own }, { notes: { ...notes } }) }
          const more = Math.max(1, odd.length / 2)
          wires += more
          done.push(...part)
          yield { at: 'count', say: odd.length ? `Two ends make a piece: ${odd.length} / 2 = ${more}. Now it is ${wiresText(wires)}.` : `0 / 2 would be 0, but the lines are there. So 1 piece that closes to a ring. Now it is ${wiresText(wires)}.`, vars: { odd: odd.length, wires }, figure: draw({ good: part, kept: old }, { good: own }, { notes: { ...notes } }) }
        }
        yield { at: 'end', say: `No other point has a line. The figure takes ${wiresText(wires)}.`, vars: { wires }, figure: draw({ good: done }, {}, { notes: { ...notes } }) }
        return wires
      },
      code: {
        python: `
def fewest_wires(points, lines):
    near = [[] for _ in range(points)]
    for a, b in lines:
        near[a].append(b)
        near[b].append(a)
    seen = [False] * points
    wires = 0                               #@ begin
    for start in range(points):
        if seen[start] or not near[start]:
            continue
        seen[start] = True                  #@ start
        todo = [start]
        odd = 0
        while todo:
            x = todo.pop()                  #@ walk
            odd += len(near[x]) % 2         #@ odd
            for y in near[x]:
                if not seen[y]:             #@ walk
                    seen[y] = True          #@ walk
                    todo.append(y)          #@ walk
        wires += max(1, odd // 2)           #@ count
    return wires                            #@ end
`,
        js: `
function fewestWires(points, lines) {
  const near = Array.from({ length: points }, () => []);
  for (const [a, b] of lines) {
    near[a].push(b);
    near[b].push(a);
  }
  const seen = Array(points).fill(false);
  let wires = 0;                            //@ begin
  for (let start = 0; start < points; start++) {
    if (seen[start] || near[start].length === 0) continue;
    seen[start] = true;                     //@ start
    const todo = [start];
    let odd = 0;
    while (todo.length > 0) {
      const x = todo.pop();                 //@ walk
      odd += near[x].length % 2;            //@ odd
      for (const y of near[x]) {
        if (!seen[y]) {                     //@ walk
          seen[y] = true;                   //@ walk
          todo.push(y);                     //@ walk
        }
      }
    }
    wires += Math.max(1, odd / 2);          //@ count
  }
  return wires;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWires(int points, int[][] lines) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < points; x++) near.add(new ArrayList<>());
    for (int[] line : lines) {
      near.get(line[0]).add(line[1]);
      near.get(line[1]).add(line[0]);
    }
    boolean[] seen = new boolean[points];
    int wires = 0;                          //@ begin
    for (int start = 0; start < points; start++) {
      if (seen[start] || near.get(start).isEmpty()) continue;
      seen[start] = true;                   //@ start
      ArrayDeque<Integer> todo = new ArrayDeque<>();
      todo.push(start);
      int odd = 0;
      while (!todo.isEmpty()) {
        int x = todo.pop();                 //@ walk
        odd += near.get(x).size() % 2;      //@ odd
        for (int y : near.get(x)) {
          if (!seen[y]) {                   //@ walk
            seen[y] = true;                 //@ walk
            todo.push(y);                   //@ walk
          }
        }
      }
      wires += Math.max(1, odd / 2);        //@ count
    }
    return wires;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestWires(int points, const vector<vector<int>>& lines) {
  vector<vector<int>> near(points);
  for (const auto& line : lines) {
    near[line[0]].push_back(line[1]);
    near[line[1]].push_back(line[0]);
  }
  vector<bool> seen(points, false);
  int wires = 0;                            //@ begin
  for (int start = 0; start < points; start++) {
    if (seen[start] || near[start].empty()) continue;
    seen[start] = true;                     //@ start
    vector<int> todo = {start};
    int odd = 0;
    while (!todo.empty()) {
      int x = todo.back();                  //@ walk
      todo.pop_back();
      odd += near[x].size() % 2;            //@ odd
      for (int y : near[x]) {
        if (!seen[y]) {                     //@ walk
          seen[y] = true;                   //@ walk
          todo.push_back(y);                //@ walk
        }
      }
    }
    wires += max(1, odd / 2);               //@ count
  }
  return wires;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Halves the odd points of the whole figure',
      js: `
function fewestWires(points, lines) {
  const meet = Array(points).fill(0);
  for (const [a, b] of lines) {
    meet[a]++;
    meet[b]++;
  }
  const odd = meet.filter((m) => m % 2 === 1).length;
  return Math.max(1, odd / 2);
}
`,
    },
    {
      name: 'Takes one piece for each part',
      js: `
function fewestWires(points, lines) {
  const top = Array.from({ length: points }, (_, x) => x);
  const find = (x) => { while (top[x] !== x) x = top[x] = top[top[x]]; return x; };
  for (const [a, b] of lines) top[find(a)] = find(b);
  return new Set(lines.map(([a]) => find(a))).size;
}
`,
    },
    {
      name: 'Counts points without lines as parts',
      js: `
function fewestWires(points, lines) {
  const near = Array.from({ length: points }, () => []);
  for (const [a, b] of lines) {
    near[a].push(b);
    near[b].push(a);
  }
  const seen = Array(points).fill(false);
  let wires = 0;
  for (let start = 0; start < points; start++) {
    if (seen[start]) continue;
    seen[start] = true;
    const todo = [start];
    let odd = 0;
    while (todo.length > 0) {
      const x = todo.pop();
      odd += near[x].length % 2;
      for (const y of near[x]) if (!seen[y]) { seen[y] = true; todo.push(y); }
    }
    wires += Math.max(1, odd / 2);
  }
  return wires;
}
`,
    },
    {
      name: 'Begins at any point that has a line left',
      js: `
function fewestWires(points, lines) {
  const at = Array.from({ length: points }, () => []), used = Array(lines.length).fill(false);
  lines.forEach(([a, b], i) => { at[a].push([b, i]); at[b].push([a, i]); });
  const next = (x) => {
    while (at[x].length > 0 && used[at[x].at(-1)[1]]) at[x].pop();
    return at[x].pop();
  };
  let wires = 0;
  for (let x = 0; x < points; x++) {
    for (let step = next(x); step; step = next(x)) {
      wires++;
      while (step) {
        used[step[1]] = true;
        step = next(step[0]);
      }
    }
  }
  return wires;
}
`,
    },
    {
      name: 'Takes two lines between the same points for one',
      js: `
function fewestWires(points, lines) {
  const near = Array.from({ length: points }, () => new Set());
  for (const [a, b] of lines) {
    near[a].add(b);
    near[b].add(a);
  }
  const seen = Array(points).fill(false);
  let wires = 0;
  for (let start = 0; start < points; start++) {
    if (seen[start] || near[start].size === 0) continue;
    seen[start] = true;
    const todo = [start];
    let odd = 0;
    while (todo.length > 0) {
      const x = todo.pop();
      odd += near[x].size % 2;
      for (const y of near[x]) if (!seen[y]) { seen[y] = true; todo.push(y); }
    }
    wires += Math.max(1, odd / 2);
  }
  return wires;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the rings', text: 'Half the number of odd points is right as long as every part of the figure has some. A part in which all numbers are even adds 0 to that sum, and still it needs a piece of wire. So count part by part.', wrong: 'Halves the odd points of the whole figure', shows: { points: 7, lines: [[0, 1], [1, 2], [2, 0], [3, 4]] } },
    { title: 'Laying the wire from any point', text: 'If you begin in the middle of a row, the first wire runs to one side only, and the other side needs a second one. Begin at an odd point as long as there is one.', wrong: 'Begins at any point that has a line left', shows: { points: 4, lines: [[0, 1], [0, 3], [3, 2]] } },
    { title: 'Counting single points', text: 'A walk from every point that has not been seen also begins at points where no line ends. They form a part of the network, but no part of the figure. Skip them.', wrong: 'Counts points without lines as parts', shows: { points: 3, lines: [[0, 2]] } },
    { title: 'Losing the second line', text: 'With a set of neighbours, two lines between the same points become one, and even points turn odd. Count the lines at a point, not its neighbours.', wrong: 'Takes two lines between the same points for one', shows: { points: 4, lines: [[3, 1], [1, 3], [1, 0], [2, 1]] } },
  ],
  questions: [
    { q: 'Why is the number of odd points always even?', a: 'Every line has two ends. So the numbers of lines at all points add up to twice the number of lines, which is even. A sum of whole numbers is even only when an even number of them are odd. That holds in each part by itself as well.' },
    { q: 'What does this have to do with drawing in one stroke?', a: 'A piece of wire is a stroke of the pen. A figure can be drawn in one stroke exactly when the answer here is 1: one part with lines, and 0 or 2 odd points. This question goes on where that one says no.' },
    { q: 'How do I get the pieces themselves?', a: 'With the second approach: lay wires from odd point to odd point first, then bend the remaining rings into wires that touch them. To write a piece down in order, keep the points of a ring on a stack and put them where the ring was entered.' },
    { q: 'What if the wire may lie double?', a: 'Then one piece is enough for each part, and the question is how much wire it takes at least. That is the shortest tour over all links, a harder question, because you have to choose which lines are doubled.' },
  ],
  related: ['can-it-be-drawn-in-one-stroke', 'walk-over-every-link-once', 'shortest-tour-over-all-links', 'count-connected-groups', 'fewest-arrows-until-all-are-connected'],
}

// A single row 0, 1, 2, …, its last line first
function row(n) {
  return { points: n, lines: upTo(n - 1).map((i) => [n - 1 - i, n - 2 - i]) }
}
function rings(n) {
  const k = Math.floor(n / 3)
  return { points: n, lines: upTo(k).flatMap((i) => [[3 * i, 3 * i + 1], [3 * i + 1, 3 * i + 2], [3 * i + 2, 3 * i]]) }
}
