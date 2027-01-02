const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const changes = (n) => `${n === 0 ? 'no' : n} ${n === 1 ? 'change' : 'changes'}`
const hue = (c) => ['', 'red', 'blue', 'green', 'yellow', 'violet'][c] ?? `colour ${c}`
// In these pictures a colour of the page is a colour of a lantern, and nothing else
const glow = (colours) => Object.fromEntries(['', 'bad', 'pair', 'good', 'now', 'kept'].map((t, c) => [t, range(0, colours.length).filter((i) => colours[i] === c)]).slice(1))
function park(back) {
  const kids = back.map(() => [])
  back.forEach((p, i) => kids[p]?.push(i))
  return (lamp, at = {}) => ({ cells: range(0, back.length), kids, root: 0, tone: glow(lamp), at })
}
function wayOf(back, a, b) {
  const one = [a], two = [b]
  while (one.at(-1) !== two.at(-1)) { const x = one.at(-1), y = two.at(-1); if (x > y) one.push(back[x]); else two.push(back[y]) }
  return [...one, ...two.slice(0, -1).reverse()]
}
// The strings one behind the other in a row: who is where, and where each string begins and ends
function strung(back) {
  const n = back.length, size = Array(n).fill(1), heavy = Array(n).fill(0), head = [], spot = [], end = [], row = []
  for (let v = n - 1; v > 0; v--) size[back[v]] += size[v]
  for (let v = 1; v < n; v++) if (!heavy[back[v]] || size[v] > size[heavy[back[v]]]) heavy[back[v]] = v
  for (let v = 0; v < n; v++) if (!v || heavy[back[v]] !== v) { for (let u = v; ; u = heavy[u]) { head[u] = v; spot[u] = row.length; row.push(u); if (!heavy[u]) break } end[v] = row.length - 1 }
  return { head, spot, end, row }
}
// Two arms from place 0 that grow in turn by chance, so that nobody can guess whose number comes next
const arms = (r, n) => { const ends = [0, 0]; return range(0, n).map((i) => { if (!i) return -1; const k = r.int(0, 1), p = ends[k]; ends[k] = i; return p }) }
const walks = (r, n, back, most, steps) => ({ back, lamp: range(0, n).map(() => r.int(1, most)), steps })

export default {
  rank: 14034,
  title: 'Paint ways and count the blocks',
  known: ['heavy-light decomposition'],
  also: ['colour segments on a tree path', 'path painting and segment count', 'number of colour runs on a path with updates', 'heavy light decomposition with assignment'],
  level: 'very hard',
  sections: ['range-queries', 'arrays'],
  parts: { 'tree-techniques': 'changing-trees' },
  tags: ['tree', 'heavy paths', 'binary search', 'lowest common ancestor'],
  topics: ['trees', 'searching'],
  about: 'Lanterns along the paths of a park get new colours, a whole way at a time. In between: how many blocks of one colour lie on a way?',

  task: [
    'A park has places, numbered from 0. From every other place `i` a path leads to place `back[i]`, which has a smaller number. For place 0 the list says -1. There are no other paths, so there is only one way between two places.',
    'At each place hangs a lantern. At first the one at place `i` glows in colour `lamp[i]`. Colours are numbers from 1 on.',
    'Each entry `[a, b, colour]` in `steps` is one of two things. If `colour` is 1 or more, all lanterns on the way from `a` to `b` get this colour, both ends included. If it is 0, somebody walks from `a` to `b` and asks: how many blocks of colour do I pass? Lanterns that follow each other in the same colour are one block. So red, red, blue, red is three blocks. Return the answers to all questions in their order.',
  ],
  call: {
    name: 'countBlocks',
    takes: {
      back: { type: 'int[]', label: 'Path to place', min: -1, max: 39998, least: 1, upTo: 40000, most: 8 },
      lamp: { type: 'int[]', label: 'Colour at first', min: 1, max: 1000000000, least: 1, upTo: 40000, most: 8 },
      steps: { type: 'int[][]', label: 'Steps: from, to, colour or 0', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'int[]',
    valid({ back, lamp, steps }) {
      const n = back.length
      if (back[0] !== -1) return 'Place 0 has no path of its own, so its entry is -1.'
      const odd = back.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The path from place ${odd} has to lead to one with a smaller number, 0 to ${odd - 1}.`
      if (lamp.length !== n) return `There are ${n} places, so ${n} lanterns are needed.`
      if (steps.some((s) => s.length !== 3)) return 'Each step needs three numbers: from, to, and a colour or 0.'
      return steps.some(([a, b]) => a >= n || b >= n) ? `Steps: the last place is number ${n - 1}.` : undefined
    },
  },
  examples: [
    { in: { back: [-1, 0, 1, 1, 0, 2, 2, 4], lamp: [1, 1, 2, 2, 3, 2, 1, 3], steps: [[5, 7, 0], [6, 3, 3], [5, 7, 0], [4, 0, 2], [7, 6, 0]] }, out: [3, 4, 3], why: 'From 5 to 7 the colours are 2, 2, 1, 1, 3, 3, so three blocks. After 6, 2, 1 and 3 got colour 3, the same way shows 2, 3, 3, 1, 3, 3. That is four blocks with three colours. At last 4 and 0 get colour 2, and from 7 to 6 it is 3, 2, 2, 3, 3, 3.' },
    { in: { back: [-1, 0, 1, 2], lamp: [7, 7, 7, 7], steps: [[2, 2, 5], [0, 3, 0], [3, 3, 0], [3, 1, 7], [0, 3, 0]] }, out: [3, 1, 1], why: 'One lantern in the middle cuts one block into three. A single lantern is one block. At last all four have the same colour again.' },
  ],
  limits: [
    { is: '1 to 40,000 places, 1 to 50,000 steps', so: 'If the park has two long arms, a way from end to end passes all places. That makes 2 billion lanterns.' },
    { is: '1 to 1,000,000,000 for a colour', so: 'There can be a new colour in every step. Nothing may be counted for each colour.' },
  ],
  hints: [
    'Counting blocks is awkward when a way is put together from pieces, because blocks can go on over the seam. What else could you count, so that each thing belongs to exactly one piece?',
    'Cut the park into strings: from each place the string goes on to the branch with the most places. How many strings does a way touch at most?',
    'For one string keep only the spots where a block begins, in order. What does painting a stretch do to this list? And how do two searches in it tell how often the colour changes in between?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the park with its lanterns' } },
    *steps({ back, lamp, steps }) {
      const draw = park(back), now = [...lamp]
      yield { say: 'Eight places with lanterns. 1 is red here, 2 is blue and 3 is green.', tree: draw(now) }
      yield { say: 'From 5 to 7: blue, blue, red, red, green, green. That is 3 blocks.', tree: draw(now, { a: 5, b: 7 }) }
      for (const v of wayOf(back, 6, 3)) now[v] = steps[1][2]
      yield { say: 'The way from 6 to 3 gets green: places 6, 2, 1 and 3. The others stay as they are.', tree: draw(now, { a: 6, b: 3 }) }
      yield { say: 'From 5 to 7 again: blue, green, green, red, green, green. Green is there twice, but not in one piece. 4 blocks.', tree: draw(now, { a: 5, b: 7 }) }
      for (const v of wayOf(back, 4, 0)) now[v] = steps[3][2]
      yield { say: 'The way from 4 to 0 gets blue. These are only two places.', tree: draw(now, { a: 4, b: 0 }) }
      yield { say: 'From 7 to 6: green, blue, blue, green, green, green. 3 blocks. Return 3, 4 and 3.', tree: draw(now, { a: 7, b: 6 }) }
    },
  },
  hidden: [
    { name: 'One lantern', in: { back: [-1], lamp: [1000000000], steps: [[0, 0, 0], [0, 0, 1000000000], [0, 0, 0]] }, breaks: 'Beginning to count at the first path. A way with a single lantern has none, and it is one block.', catches: ['Gives 0 for a way without a path'] },
    { name: 'One colour twice', in: { back: [-1, 0, 1, 2], lamp: [5, 8, 5, 8], steps: [[0, 3, 0], [3, 1, 0]] }, breaks: 'Counting the different colours. There are two, but they take turns.', catches: ['Counts the different colours'] },
    { name: 'The same colour on both sides', in: { back: [-1, 0, 0, 1, 2], lamp: [6, 6, 6, 6, 6], steps: [[3, 4, 0]] }, breaks: 'Counting both halves of the way for themselves and adding up. The block goes on at the turn.', catches: ['Adds up both halves without looking at the seam'] },
    { name: 'The turn gets paint too', in: { back: [-1, 0, 0], lamp: [1, 2, 3], steps: [[1, 2, 9], [0, 0, 0], [1, 2, 0]] }, breaks: 'Painting only what lies below the turning point. Then place 0 keeps its colour in the middle of the way.', catches: ['Leaves out the turning point when painting'] },
    { name: 'Everything in between', in: { back: [-1, 0, 1, 2, 3], lamp: [1, 2, 3, 2, 1], steps: [[4, 0, 2], [0, 4, 0], [2, 3, 0]] }, breaks: 'Painting only the two ends of the way.', catches: ['Paints only the two ends'] },
    { name: 'Not up to place 0', in: { back: [-1, 0, 1, 1], lamp: [2, 3, 3, 3], steps: [[2, 3, 4], [0, 2, 0]] }, breaks: 'Painting from both ends up to place 0. The way turns at place 1 already, and the lantern of place 0 stays.', catches: ['Paints all the way to place 0'] },
    { name: 'Cut out and filled up', in: { back: [-1, 0, 1, 2, 3, 4], lamp: [1, 1, 1, 1, 1, 1], steps: [[2, 3, 2], [0, 5, 0], [1, 1, 2], [0, 5, 0], [2, 4, 1], [0, 5, 0]] }, breaks: 'Forgetting that the block behind a painted stretch goes on in its old colour, or that two blocks of one colour have to become one.', catches: ['Still sees the first colours'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => walks(r, n, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 4), i - 1) : -1)), 4, range(0, n).map(() => [r.int(0, n - 1), r.int(0, n - 1), r.chance(0.6) ? 0 : r.int(1, 4)])), breaks: 'A block that is cut in the wrong place, or one that is not joined with its neighbour. With four colours that happens all the time.', catches: ['Counts the different colours', 'Adds up both halves without looking at the seam', 'Leaves out the turning point when painting', 'Paints all the way to place 0'] },
    { name: 'Largest size, two long arms', size: 40000, make: (r, n) => walks(r, n, arms(r, n), 1e9, range(0, Math.ceil(n * 1.25)).map((i) => [n - 1 - r.int(0, n >> 5), n - 1 - r.int(0, n >> 5), i % 3 ? 0 : r.int(1, 1e9)])), breaks: 'Walking from lantern to lantern. Half of the ways go up one arm and down the other, past nearly all places.', catches: ['lantern-by-lantern'] },
    { name: 'Largest size, short strokes', size: 40000, make: (r, n) => { const where = () => r.int(1, Math.max(1, n >> 5)); return walks(r, n, range(-1, n - 1), 1e9, range(0, Math.ceil(n * 1.25)).map((i) => { const v = where(); return i % 3 === 2 ? [v, Math.max(0, v - 5), 0] : [v, i % 3 ? v : v - 1, r.int(1, 1e9)] })) }, breaks: 'Going through all blocks of a string for each step. There are nearly 40,000 on the only one here.' },
    { name: 'Largest size, two paths everywhere', size: 40000, make: (r, n) => walks(r, n, range(0, n).map((i) => (i ? (i - 1) >> 1 : -1)), 5, range(0, Math.ceil(n * 1.25)).map(() => [n - 1 - r.int(0, n >> 1), n - 1 - r.int(0, n >> 1), r.chance(0.5) ? 0 : r.int(1, 5)])), breaks: 'Joining the pieces at the seams in the wrong way. Here a way touches about 14 strings.' },
    { name: 'Largest size, by chance', size: 40000, make: (r, n) => walks(r, n, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 200), i - 1) : -1)), 1e9, range(0, Math.ceil(n * 1.25)).map(() => [r.int(0, n - 1), r.int(0, n - 1), r.chance(0.5) ? 0 : r.int(1, 1e9)])), breaks: 'Keeping something for every colour that ever occurs. There are more than 60,000 of them.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), most = r.pick([2, 3, 5])
    return walks(r, n, range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)), most, range(0, n > 8 ? n : r.int(1, 6)).map(() => [r.int(0, n - 1), r.int(0, n - 1), r.chance(0.5) ? 0 : r.int(1, most)]))
  },
  worst: (n) => ({ back: range(-1, n - 1), lamp: range(0, n).map((i) => (i % 3) + 1), steps: range(0, n).map((i) => [0, n - 1, i % 2 ? 0 : (i % 5) + 1]) }),

  approaches: [
    {
      id: 'lantern-by-lantern',
      name: 'Walk every way from lantern to lantern',
      time: 'O(n + q · h)', space: 'O(n)', growth: false,
      cost: 'q is the number of steps and h the length of the longest way. In a bushy park h is small, and this is quick. With two arms of 20,000 places each, 50,000 steps pass 2 billion lanterns.',
      idea: [
        'Put one finger on `a` and one on `b`. The finger on the larger number cannot be above the other one, so move it one path back. Go on until both are at the same place, then the whole way has been walked.',
        'To paint, colour every place a finger leaves, and the last one too. To count, look at each path a finger takes: is the colour at its two ends different? Every such change begins a new block. So the answer is the number of changes and 1.',
      ],
      right: 'Each path of the way is taken by exactly one finger, and each place but the turning point is left exactly once. A row of lanterns begins with one block, and each change of colour adds one. So it does not matter that the two fingers walk in different directions: a change is a change from both sides.',
      use: 'For small or bushy trees. And its way of counting is what makes the quick one short.',
      views: { tree: { type: 'tree', label: 'the park with its lanterns' }, answers: { type: 'row', label: 'answers' } },
      *steps({ back, lamp, steps }) {
        const draw = park(back), now = [...lamp], answers = []
        yield { at: 'begin', say: 'The lanterns in their first colours.', vars: {}, tree: draw(now), answers: { cells: [] } }
        for (const [a, b, colour] of steps) {
          let x = a, y = b, count = 0
          const way = wayOf(back, a, b)
          if (colour) {
            for (const v of way) now[v] = colour
            yield { at: 'paint', say: `Paint from ${a} to ${b}: the fingers pass ${said(way)}. ${way.length === 1 ? 'It gets' : 'They all get'} ${hue(colour)}.`, vars: {}, tree: draw(now, { a, b }) }
            continue
          }
          yield { at: 'start', say: `How many blocks from ${a} to ${b}? Count the changes of colour.`, vars: { count }, tree: draw(now, { a, b }) }
          while (x !== y) {
            const seen = []
            let here = x > y ? x : y, next = back[here], change = now[here] !== now[next]
            while (!change) { seen.push(here); if (x > y) x = next; else y = next; if (x === y) break; here = x > y ? x : y; next = back[here]; change = now[here] !== now[next] }
            if (x === y) { yield { at: 'same', say: `From ${said(seen)} back there is no change. Now both fingers are at ${x}.`, vars: { count }, tree: draw(now, { a: x, b: y }) }; break }
            count++
            if (x > y) x = next; else y = next
            yield { at: 'change', say: `${seen.length ? `From ${said(seen)} back nothing changes. ` : ''}Between ${here} and ${next} it goes from ${hue(now[here])} to ${hue(now[next])}: change number ${count}.`, vars: { count }, tree: draw(now, { a: x, b: y }) }
          }
          answers.push(count + 1)
          yield { at: 'answer', say: `The fingers have met. With ${changes(count)} there ${count ? `are ${count + 1} blocks` : 'is 1 block'}.`, vars: { count }, tree: draw(now, { a, b }), answers: { cells: [...answers] } }
        }
        yield { at: 'end', say: 'All steps are done.', vars: {}, tree: draw(now), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def count_blocks(back, lamp, steps):
    colours = lamp[:]                             #@ begin
    answers = []
    for x, y, colour in steps:
        count = 0                                 #@ start
        while x != y:
            if x < y:
                x, y = y, x
            if colour:
                colours[x] = colour               #@ paint
            elif colours[x] != colours[back[x]]:
                count += 1                        #@ change
            x = back[x]                           #@ same
        if colour:
            colours[x] = colour                   #@ paint
        else:
            answers.append(count + 1)             #@ answer
    return answers                                #@ end
`,
        js: `
function countBlocks(back, lamp, steps) {
  const colours = [...lamp], answers = [];        //@ begin
  for (let [x, y, colour] of steps) {
    let count = 0;                                //@ start
    while (x !== y) {
      if (x < y) [x, y] = [y, x];
      if (colour) colours[x] = colour;            //@ paint
      else if (colours[x] !== colours[back[x]]) {
        count++;                                  //@ change
      }
      x = back[x];                                //@ same
    }
    if (colour) colours[x] = colour;              //@ paint
    else answers.push(count + 1);                 //@ answer
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] countBlocks(int[] back, int[] lamp, int[][] steps) {
    int[] colours = lamp.clone();                 //@ begin
    List<Integer> answers = new ArrayList<>();
    for (int[] s : steps) {
      int x = s[0], y = s[1], colour = s[2];
      int count = 0;                              //@ start
      while (x != y) {
        if (x < y) {
          int other = x;
          x = y;
          y = other;
        }
        if (colour > 0) colours[x] = colour;      //@ paint
        else if (colours[x] != colours[back[x]]) {
          count++;                                //@ change
        }
        x = back[x];                              //@ same
      }
      if (colour > 0) colours[x] = colour;        //@ paint
      else answers.add(count + 1);                //@ answer
    }
    return answers.stream().mapToInt(x -> x).toArray(); //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> countBlocks(const vector<int>& back, const vector<int>& lamp,
                        const vector<vector<int>>& steps) {
  vector<int> colours = lamp, answers;            //@ begin
  for (const vector<int>& s : steps) {
    int x = s[0], y = s[1], colour = s[2];
    int count = 0;                                //@ start
    while (x != y) {
      if (x < y) swap(x, y);
      if (colour) colours[x] = colour;            //@ paint
      else if (colours[x] != colours[back[x]]) {
        count++;                                  //@ change
      }
      x = back[x];                                //@ same
    }
    if (colour) colours[x] = colour;              //@ paint
    else answers.push_back(count + 1);            //@ answer
  }
  return answers;                                 //@ end
}
`,
      },
    },
    {
      id: 'strings-with-block-starts',
      name: 'Long strings that know where their blocks begin',
      time: 'O(n + q · (log² n + b))', space: 'O(n)', growth: false,
      cost: 'A way touches at most 32 strings, usually far fewer, with two short searches in each. b is the number of blocks on a string: behind a new or lost block the others move up one place. The machine moves even 40,000 numbers in a few millionths of a second.',
      idea: [
        'Cut the park into strings. From each place the string goes on to the branch with the most places, and all other branches begin strings of their own. Whoever leaves a string on the way back comes to a branch at least twice as large, so there are few strings on any way.',
        'Lay the strings one behind the other in a row. Each string keeps a sorted list of the spots where a block begins. To paint a stretch, all beginnings inside it go. What is new is one at its start and one behind it, where the old colour goes on, unless the neighbours have the same colour.',
        'Count changes instead of blocks. On a string, the changes between two spots are the difference of their places in the list. From one string to the next it is a single look at two colours. Every path belongs to exactly one piece, so nothing is counted twice, and it does not matter in which direction a piece is read.',
      ],
      right: 'Two blocks that follow each other on a string always have different colours, because painting joins equal ones at once. So between two spots there are exactly as many changes as blocks begin after the first and up to the second. The way is made of stretches of strings and the single paths between them, and adding up their changes gives all changes of the way. One more is the number of blocks.',
      use: 'When whole ways of a tree get one value at a time. Painting removes as many beginnings as it can, and each one is removed only once.',
      views: { tree: { type: 'tree', label: 'the park with its lanterns' }, row: { type: 'row', label: 'all strings in one row' }, begins: { type: 'row', label: 'here a block begins' }, answers: { type: 'row', label: 'answers' } },
      *steps({ back, lamp, steps }) {
        const n = back.length, draw = park(back), { head, spot, end, row } = strung(back), now = [...lamp], answers = []
        const starts = (v) => v === head[v] || now[v] !== now[back[v]]
        const index = (v) => row.slice(spot[head[v]], spot[v] + 1).filter(starts).length - 1
        const laid = (span) => ({ row: { cells: [...row], tone: glow(row.map((v) => now[v])), span: span ? { stretch: span } : {} }, begins: { cells: row.map((v) => (starts(v) ? 'x' : '')) } })
        const strings = row.filter((v) => head[v] === v)
        yield { at: 'lay', say: `Cut the park into strings, always on to the larger branch. ${strings.length === 1 ? 'There is only one' : `They begin at ${said(strings)}`}. An x marks where a block begins.`, vars: {}, tree: draw(now), ...laid(), answers: { cells: [] } }
        for (const [a, b, colour] of steps) {
          let x = a, y = b, count = 0
          if (!colour) yield { at: 'start', say: `How many blocks from ${a} to ${b}? ${head[a] === head[b] ? 'Both are on the same string.' : `${a} is on the string of ${head[a]}, ${b} on that of ${head[b]}.`}`, vars: { count }, tree: draw(now, { a, b }), ...laid() }
          const paint = (h, first, last) => {
            const old = range(first, last + 1).filter((s) => starts(row[s])).length
            for (const s of range(first, last + 1)) now[row[s]] = colour
            return old
          }
          for (;;) {
            const same = head[x] === head[y]
            if (same ? x > y : head[x] < head[y]) [x, y] = [y, x]
            const h = head[x], first = same ? spot[x] : spot[h], last = same ? spot[y] : spot[x], part = row.slice(first, last + 1)
            if (colour) {
              const old = paint(h, first, last), after = last < end[h] && starts(row[last + 1])
              yield { at: ['paint', same ? 'rest' : 'whole'], say: `${same ? 'The last stretch' : `From ${x} back to the start of its string`}: ${said(part)} ${part.length === 1 ? 'gets' : 'get'} ${hue(colour)}. ${old === 1 ? 'One beginning goes' : `${old || 'No'} beginnings go`}, ${starts(row[first]) ? 'a new one stands at the front' : 'and the block in front just grows'}${after ? `, and behind it a block begins at ${row[last + 1]}` : ''}.`, vars: {}, tree: draw(now, { a, b }), ...laid([first, last]) }
            } else if (same) {
              const more = index(y) - index(x)
              count += more
              yield { at: 'last', say: `${x === y ? `The ways meet at ${x}` : `${x} and ${y} are on one string now`}: ${changes(more)} ${x === y ? 'here' : 'in between'}. In all there ${count === 1 ? 'is 1' : `are ${count}`}.`, vars: { count }, tree: draw(now, { a: x, b: y }), ...laid([first, last]) }
            } else {
              const inside = index(x), p = back[h], seam = now[h] !== now[p]
              count += inside + (seam ? 1 : 0)
              yield { at: ['whole', ...(seam ? ['seam'] : [])], say: `From ${x} back to the start of its string: ${changes(inside)}. On to ${p}: ${hue(now[h])} and ${hue(now[p])}, ${seam ? 'one more change' : 'no change'}.`, vars: { count }, tree: draw(now, { a: x, b: y }), ...laid([first, last]) }
            }
            if (same) break
            x = back[h]
          }
          if (!colour) { answers.push(count + 1); yield { at: 'answer', say: `${changes(count)[0].toUpperCase()}${changes(count).slice(1)}, so ${count ? `${count + 1} blocks` : '1 block'}.`, vars: { count }, tree: draw(now, { a, b }), ...laid(), answers: { cells: [...answers] } } }
        }
        yield { at: 'end', say: `All steps are done, and ${n === 1 ? 'the lantern was' : 'single lanterns were'} never counted.`, vars: {}, tree: draw(now), ...laid(), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
from bisect import bisect_right

def count_blocks(back, lamp, steps):
    n = len(back)
    size, heavy = [1] * n, [0] * n
    for v in range(n - 1, 0, -1):
        size[back[v]] += size[v]
    for v in range(1, n):
        p = back[v]
        if heavy[p] == 0 or size[v] > size[heavy[p]]:
            heavy[p] = v
    head, spot, end, tone = [0] * n, [0] * n, [0] * n, []
    begins = [[] for _ in range(n)]
    for h in range(n):
        if h > 0 and heavy[back[h]] == h:
            continue
        v = h
        while v != 0 or h == 0:
            head[v], spot[v] = h, len(tone)       #@ lay
            if v == h or tone[-1] != lamp[v]:
                begins[h].append(len(tone))
            tone.append(lamp[v])
            v = heavy[v]
            if v == 0:
                break
        end[h] = len(tone) - 1

    def paint(h, first, last, colour):
        row = begins[h]
        i, j = bisect_right(row, first - 1), bisect_right(row, last)
        rest, fresh = tone[row[j - 1]], []
        if i == 0 or tone[row[i - 1]] != colour:
            fresh.append(first)
        if j < len(row) and row[j] == last + 1:
            if tone[last + 1] == colour:
                j += 1
        elif last < end[h] and rest != colour:
            tone[last + 1] = rest
            fresh.append(last + 1)
        tone[first] = colour
        row[i:j] = fresh                          #@ paint

    def block(v):
        return bisect_right(begins[head[v]], spot[v]) - 1

    answers = []
    for x, y, colour in steps:
        count = 0                                 #@ start
        while head[x] != head[y]:
            v = x if head[x] > head[y] else y     #@ whole
            h = head[v]
            p = back[h]
            if colour:
                paint(h, spot[h], spot[v], colour)
            else:
                count += block(v)
                if tone[spot[h]] != tone[begins[head[p]][block(p)]]:
                    count += 1                    #@ seam
            if v == x:
                x = p
            else:
                y = p
        if x > y:
            x, y = y, x
        if colour:
            paint(head[x], spot[x], spot[y], colour)  #@ rest
        else:
            count += block(y) - block(x)          #@ last
            answers.append(count + 1)             #@ answer
    return answers                                #@ end
`,
        js: `
function upTo(row, x) {
  let low = 0, high = row.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (row[mid] <= x) low = mid + 1;
    else high = mid;
  }
  return low;
}

function countBlocks(back, lamp, steps) {
  const n = back.length;
  const size = back.map(() => 1), heavy = back.map(() => 0);
  for (let v = n - 1; v > 0; v--) size[back[v]] += size[v];
  for (let v = 1; v < n; v++) {
    const best = heavy[back[v]];
    if (best === 0 || size[v] > size[best]) heavy[back[v]] = v;
  }
  const head = back.map(() => 0), spot = back.map(() => 0), end = back.map(() => 0);
  const tone = [], begins = back.map(() => []);
  for (let h = 0; h < n; h++) {
    if (h > 0 && heavy[back[h]] === h) continue;
    let v = h;
    do {
      head[v] = h;                                //@ lay
      spot[v] = tone.length;                      //@ lay
      if (v === h || tone[tone.length - 1] !== lamp[v]) begins[h].push(tone.length);
      tone.push(lamp[v]);
      v = heavy[v];
    } while (v !== 0);
    end[h] = tone.length - 1;
  }

  function paint(h, first, last, colour) {
    const row = begins[h], i = upTo(row, first - 1), fresh = [];
    let j = upTo(row, last);
    const rest = tone[row[j - 1]];
    if (i === 0 || tone[row[i - 1]] !== colour) fresh.push(first);
    if (j < row.length && row[j] === last + 1) {
      if (tone[last + 1] === colour) j++;
    } else if (last < end[h] && rest !== colour) {
      tone[last + 1] = rest;
      fresh.push(last + 1);
    }
    tone[first] = colour;
    row.splice(i, j - i, ...fresh);               //@ paint
  }

  const block = (v) => upTo(begins[head[v]], spot[v]) - 1;
  const answers = [];
  for (let [x, y, colour] of steps) {
    let count = 0;                                //@ start
    while (head[x] !== head[y]) {
      const v = head[x] > head[y] ? x : y;        //@ whole
      const h = head[v], p = back[h];
      if (colour) {
        paint(h, spot[h], spot[v], colour);
      } else {
        count += block(v);
        if (tone[spot[h]] !== tone[begins[head[p]][block(p)]]) {
          count++;                                //@ seam
        }
      }
      if (v === x) x = p;
      else y = p;
    }
    if (x > y) [x, y] = [y, x];
    if (colour) {
      paint(head[x], spot[x], spot[y], colour);   //@ rest
    } else {
      count += block(y) - block(x);               //@ last
      answers.push(count + 1);                    //@ answer
    }
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] head, spot, end, tone, used;
  static int[][] begins;

  static int upTo(int h, int x) {
    int low = 0, high = used[h];
    while (low < high) {
      int mid = (low + high) / 2;
      if (begins[h][mid] <= x) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static int block(int v) {
    return upTo(head[v], spot[v]) - 1;
  }

  static void paint(int h, int first, int last, int colour) {
    int[] row = begins[h], fresh = new int[2];
    int i = upTo(h, first - 1), j = upTo(h, last), more = 0;
    int rest = tone[row[j - 1]];
    if (i == 0 || tone[row[i - 1]] != colour) fresh[more++] = first;
    if (j < used[h] && row[j] == last + 1) {
      if (tone[last + 1] == colour) j++;
    } else if (last < end[h] && rest != colour) {
      tone[last + 1] = rest;
      fresh[more++] = last + 1;
    }
    tone[first] = colour;
    System.arraycopy(row, j, row, i + more, used[h] - j); //@ paint
    System.arraycopy(fresh, 0, row, i, more);     //@ paint
    used[h] += more - (j - i);
  }

  static int[] countBlocks(int[] back, int[] lamp, int[][] steps) {
    int n = back.length, free = 0;
    int[] size = new int[n], heavy = new int[n], row = new int[n];
    Arrays.fill(size, 1);
    for (int v = n - 1; v > 0; v--) size[back[v]] += size[v];
    for (int v = 1; v < n; v++) {
      int best = heavy[back[v]];
      if (best == 0 || size[v] > size[best]) heavy[back[v]] = v;
    }
    head = new int[n]; spot = new int[n]; end = new int[n];
    tone = new int[n]; used = new int[n]; begins = new int[n][];
    for (int h = 0; h < n; h++) {
      if (h > 0 && heavy[back[h]] == h) continue;
      int v = h, start = free;
      do {
        head[v] = h;                              //@ lay
        spot[v] = free;                           //@ lay
        if (v == h || tone[free - 1] != lamp[v]) row[used[h]++] = free;
        tone[free++] = lamp[v];
        v = heavy[v];
      } while (v != 0);
      end[h] = free - 1;
      begins[h] = Arrays.copyOf(row, free - start);
    }
    List<Integer> answers = new ArrayList<>();
    for (int[] s : steps) {
      int x = s[0], y = s[1], colour = s[2];
      int count = 0;                              //@ start
      while (head[x] != head[y]) {
        int v = head[x] > head[y] ? x : y;        //@ whole
        int h = head[v], p = back[h];
        if (colour > 0) {
          paint(h, spot[h], spot[v], colour);
        } else {
          count += block(v);
          if (tone[spot[h]] != tone[begins[head[p]][block(p)]]) {
            count++;                              //@ seam
          }
        }
        if (v == x) x = p;
        else y = p;
      }
      int upper = Math.min(x, y), lower = Math.max(x, y);
      if (colour > 0) {
        paint(head[x], spot[upper], spot[lower], colour); //@ rest
      } else {
        count += block(lower) - block(upper);     //@ last
        answers.add(count + 1);                   //@ answer
      }
    }
    return answers.stream().mapToInt(x -> x).toArray(); //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int upTo(const vector<int>& row, int x) {
  return upper_bound(row.begin(), row.end(), x) - row.begin();
}

vector<int> countBlocks(const vector<int>& back, const vector<int>& lamp,
                        const vector<vector<int>>& steps) {
  int n = back.size();
  vector<int> size(n, 1), heavy(n, 0);
  for (int v = n - 1; v > 0; v--) size[back[v]] += size[v];
  for (int v = 1; v < n; v++) {
    int best = heavy[back[v]];
    if (best == 0 || size[v] > size[best]) heavy[back[v]] = v;
  }
  vector<int> head(n), spot(n), end(n), tone;
  vector<vector<int>> begins(n);
  for (int h = 0; h < n; h++) {
    if (h > 0 && heavy[back[h]] == h) continue;
    int v = h;
    do {
      head[v] = h;                                //@ lay
      spot[v] = tone.size();                      //@ lay
      if (v == h || tone.back() != lamp[v]) begins[h].push_back(tone.size());
      tone.push_back(lamp[v]);
      v = heavy[v];
    } while (v != 0);
    end[h] = tone.size() - 1;
  }
  auto paint = [&](int h, int first, int last, int colour) {
    vector<int>& row = begins[h];
    int i = upTo(row, first - 1), j = upTo(row, last), rest = tone[row[j - 1]];
    vector<int> fresh;
    if (i == 0 || tone[row[i - 1]] != colour) fresh.push_back(first);
    if (j < (int)row.size() && row[j] == last + 1) {
      if (tone[last + 1] == colour) j++;
    } else if (last < end[h] && rest != colour) {
      tone[last + 1] = rest;
      fresh.push_back(last + 1);
    }
    tone[first] = colour;
    int kept = min(j - i, (int)fresh.size());
    copy(fresh.begin(), fresh.begin() + kept, row.begin() + i); //@ paint
    row.erase(row.begin() + i + kept, row.begin() + j); //@ paint
    row.insert(row.begin() + i + kept, fresh.begin() + kept, fresh.end()); //@ paint
  };
  auto block = [&](int v) { return upTo(begins[head[v]], spot[v]) - 1; };
  vector<int> answers;
  for (const vector<int>& s : steps) {
    int x = s[0], y = s[1], colour = s[2];
    int count = 0;                                //@ start
    while (head[x] != head[y]) {
      int v = head[x] > head[y] ? x : y;          //@ whole
      int h = head[v], p = back[h];
      if (colour) {
        paint(h, spot[h], spot[v], colour);
      } else {
        count += block(v);
        if (tone[spot[h]] != tone[begins[head[p]][block(p)]]) {
          count++;                                //@ seam
        }
      }
      if (v == x) x = p;
      else y = p;
    }
    if (x > y) swap(x, y);
    if (colour) {
      paint(head[x], spot[x], spot[y], colour);   //@ rest
    } else {
      count += block(y) - block(x);               //@ last
      answers.push_back(count + 1);               //@ answer
    }
  }
  return answers;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the different colours',
      js: `
function countBlocks(back, lamp, steps) {
  const colours = [...lamp], answers = [];
  for (let [x, y, colour] of steps) {
    const seen = new Set();
    while (x !== y) {
      if (x < y) [x, y] = [y, x];
      if (colour) colours[x] = colour;
      seen.add(colours[x]);
      x = back[x];
    }
    if (colour) colours[x] = colour;
    seen.add(colours[x]);
    if (!colour) answers.push(seen.size);
  }
  return answers;
}
`,
    },
    {
      name: 'Gives 0 for a way without a path',
      js: `
function countBlocks(back, lamp, steps) {
  const colours = [...lamp], answers = [];
  for (let [x, y, colour] of steps) {
    let count = x === y ? 0 : 1;
    while (x !== y) {
      if (x < y) [x, y] = [y, x];
      if (colour) colours[x] = colour;
      else if (colours[x] !== colours[back[x]]) count++;
      x = back[x];
    }
    if (colour) colours[x] = colour;
    else answers.push(count);
  }
  return answers;
}
`,
    },
    {
      name: 'Adds up both halves without looking at the seam',
      js: `
function countBlocks(back, lamp, steps) {
  const colours = [...lamp], answers = [];
  const blocks = (list) => list.filter((c, i) => i === 0 || c !== list[i - 1]).length;
  for (const [a, b, colour] of steps) {
    const one = [], two = [];
    let x = a, y = b;
    while (x !== y) { if (x > y) { one.push(x); x = back[x]; } else { two.push(y); y = back[y]; } }
    one.push(x);
    if (colour) for (const v of [...one, ...two]) colours[v] = colour;
    else answers.push(blocks(one.map((v) => colours[v])) + blocks(two.map((v) => colours[v])));
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves out the turning point when painting',
      js: `
function countBlocks(back, lamp, steps) {
  const colours = [...lamp], answers = [];
  for (let [x, y, colour] of steps) {
    let count = 0;
    while (x !== y) {
      if (x < y) [x, y] = [y, x];
      if (colour) colours[x] = colour;
      else if (colours[x] !== colours[back[x]]) count++;
      x = back[x];
    }
    if (!colour) answers.push(count + 1);
  }
  return answers;
}
`,
    },
    {
      name: 'Paints only the two ends',
      js: `
function countBlocks(back, lamp, steps) {
  const colours = [...lamp], answers = [];
  for (let [x, y, colour] of steps) {
    if (colour) { colours[x] = colour; colours[y] = colour; continue; }
    let count = 1;
    while (x !== y) {
      if (x < y) [x, y] = [y, x];
      if (colours[x] !== colours[back[x]]) count++;
      x = back[x];
    }
    answers.push(count);
  }
  return answers;
}
`,
    },
    {
      name: 'Paints all the way to place 0',
      js: `
function countBlocks(back, lamp, steps) {
  const colours = [...lamp], answers = [];
  for (let [x, y, colour] of steps) {
    if (colour) {
      for (; x >= 0; x = back[x]) colours[x] = colour;
      for (; y >= 0; y = back[y]) colours[y] = colour;
      continue;
    }
    let count = 1;
    while (x !== y) {
      if (x < y) [x, y] = [y, x];
      if (colours[x] !== colours[back[x]]) count++;
      x = back[x];
    }
    answers.push(count);
  }
  return answers;
}
`,
    },
    {
      name: 'Still sees the first colours',
      js: `
function countBlocks(back, lamp, steps) {
  const answers = [];
  for (let [x, y, colour] of steps) {
    if (colour) continue;
    let count = 1;
    while (x !== y) {
      if (x < y) [x, y] = [y, x];
      if (lamp[x] !== lamp[back[x]]) count++;
      x = back[x];
    }
    answers.push(count);
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting colours instead of blocks', text: 'The same colour can come again after another one. Then it is a new block. What counts is how often the colour changes, not how many there are.', wrong: 'Counts the different colours', shows: { back: [-1, 0, 1], lamp: [3, 2, 3], steps: [[0, 2, 0]] } },
    { title: 'Adding up the blocks of the pieces', text: 'If a way is put together from several pieces, a block can run over the seam and is then counted in both. With changes that cannot happen: the path at the seam is looked at once, by itself.', wrong: 'Adds up both halves without looking at the seam', shows: { back: [-1, 0, 0], lamp: [2, 2, 2], steps: [[1, 2, 0]] } },
    { title: 'Losing what lies behind a stretch', text: 'The painted stretch may end in the middle of a block. What is behind it keeps the old colour, but the beginning of this block has just been removed. So a new beginning has to be noted there, with the colour looked up before anything is changed.' },
    { title: 'Forgetting the turning point', text: 'A walk that stops when both fingers meet has coloured all places but the last. That one belongs to the way as well.', wrong: 'Leaves out the turning point when painting', shows: { back: [-1, 0, 0], lamp: [1, 2, 2], steps: [[1, 2, 2], [1, 2, 0]] } },
  ],
  questions: [
    { q: 'Why are there so few strings on a way?', a: 'Coming back from the start of a string, you step into a branch that is at least twice as large, because there was another one with at least as many places. From a single place to 40,000 that can happen 15 times. So there are at most 16 strings on each side of the way.' },
    { q: 'Is the moving up of the list not slow?', a: 'In theory it is: one step can move up to 40,000 numbers. In practice a computer moves such a list in one go, in the time of a few hundred ordinary steps. With a million places on one string it would begin to hurt.' },
    { q: 'How would I get rid of it?', a: 'With a segment tree over the row. Each part keeps its number of blocks and the colours at both ends, and painting is pushed down only when needed. That takes O(log² n) for each step for sure. But the code is longer, and here it is not faster.' },
    { q: 'Does it matter that the two sides of a way are read in different directions?', a: 'For blocks with colours at both ends it does, and it is a well-known trap to turn the wrong half. Changes have no direction. So nothing has to be turned.' },
    { q: 'How many beginnings can be removed in all?', a: 'At first there are at most as many as places. Every stretch that is painted adds two at most. So however long the stretches are, no more can be removed than that in the whole run.' },
  ],
  related: ['largest-line-between-two-nodes', 'add-along-many-ways', 'best-selection-in-a-tree-while-values-change', 'fill-a-range-with-one-value'],
}
