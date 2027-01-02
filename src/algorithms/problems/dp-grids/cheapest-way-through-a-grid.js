const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const mins = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const spot = ([r, c]) => `Row ${r}, column ${c}`
// The fields a way can come from: above first, then left
const before = ([r, c]) => [...(r ? [[r - 1, c]] : []), ...(c ? [[r, c - 1]] : [])]
const steps = (path) => path.slice(1).map((q, i) => [path[i], q])
// The fewest minutes to each field, its own included
const reached = (minutes) => {
  const best = minutes.map((row) => [...row])
  minutes.forEach((row, r) => row.forEach((own, c) => { const from = before([r, c]).map(([a, b]) => best[a][b]); if (from.length) best[r][c] = own + Math.min(...from) }))
  return best
}
// The best way, read back from the last field
const wayBack = (best) => {
  const path = [[best.length - 1, best[0].length - 1]]
  while (path[0][0] || path[0][1]) path.unshift(before(path[0]).reduce((a, b) => (best[b[0]][b[1]] < best[a[0]][a[1]] ? b : a)))
  return path
}
const names = (minutes) => ({ top: upTo(minutes[0].length), left: upTo(minutes.length) })

export default {
  rank: 343,
  title: 'Cheapest way through a grid',
  also: ['minimum path sum', 'cheapest path in a matrix', 'grid path with costs'],
  level: 'easy',
  sections: ['shortest-paths', 'matrices'],
  tags: ['dynamic programming', 'memoization', 'recursion', 'matrix'],
  topics: [],
  about: 'Every field of a grid has a price. Walk from the top left to the bottom right, only right or down, and pay as little as possible.',

  task: [
    'A mole digs a tunnel under a garden, from the field at the top left to the one at the bottom right. From each field it digs on to the next one on the right or to the next one below. It never digs back to the left or up, and never across a corner.',
    'The soil is not equally hard everywhere: `minutes[r][c]` says how long the field in row `r` and column `c` takes. Return the fewest minutes for the whole tunnel. The first and the last field count as well.',
  ],
  call: {
    name: 'fewestMinutes',
    takes: { minutes: { type: 'int[][]', label: 'Minutes for each field', min: 0, max: 100, least: 1, upTo: 300, most: 5 } },
    gives: 'int',
    valid({ minutes }) {
      if (!minutes[0].length || minutes.some((row) => row.length !== minutes[0].length)) return 'Minutes for each field: all rows need the same number of fields, at least one.'
      if (minutes[0].length > 300) return 'Minutes for each field: at most 300 fields in a row.'
    },
  },
  examples: [
    { in: { minutes: [[5, 6, 3], [2, 5, 1], [2, 8, 7]] }, out: 20, why: '5 + 2 + 5 + 1 + 7 = 20. Below the first 2 there is a second one, but after it the mole has to dig through the 8.' },
    { in: { minutes: [[1, 9, 1, 2, 1], [2, 8, 1, 9, 1], [1, 1, 3, 9, 2]] }, out: 17, why: 'Along the top and down at the end: 1 + 9 + 1 + 2 + 1 + 1 + 2. Down, right and up again would take 16, but the mole never digs upwards.' },
    { in: { minutes: [[4, 0, 6]] }, out: 10, why: 'There is only one row, so there is only one way: 4 + 0 + 6.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'A garden of 300 by 300 has 90,000 fields, but the number of ways through it has 179 digits.' },
    { is: '0 to 100 minutes for each field', so: 'A 0 is a field with an old tunnel. The longest way has 599 fields, so no sum is above 59,900.' },
  ],
  hints: [
    'On which fields can the mole have been just before it digs the last one?',
    'Suppose you knew the fewest minutes for reaching each of these two fields. How would you get the number for the last one?',
    'The same is true for every field, not only for the last. For which field do you know the number without any thinking?',
  ],
  asks: {
    views: { garden: { type: 'grid', label: 'minutes for each field' } },
    *steps({ minutes }) {
      const draw = (say, path, tone = 'pair') => ({ say, garden: { rows: minutes, ...names(minutes), tone: { [tone]: path }, arrows: steps(path) } })
      yield draw('A garden with three rows and three columns. The mole starts at the top left and digs to the bottom right.', [])
      yield draw('It digs to the right or down. This tunnel takes 5 + 6 + 3 + 1 + 7 = 22 minutes. The first and the last field count as well.', [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]])
      yield draw('Digging up or to the left is not allowed, so this one does not count.', [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [2, 2]], 'bad')
      yield draw('5 + 2 + 5 + 1 + 7 = 20. No other tunnel takes less.', [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]], 'good')
      yield draw('Return the number 20. Which way it was is not asked for.', [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]], 'good')
    },
  },
  hidden: [
    { name: 'Only one field', in: { minutes: [[5]] }, breaks: 'Code that forgets the minutes of the first field.', catches: ['Forgets the minutes of the first field'] },
    { name: 'One column', in: { minutes: [[2], [9], [4], [1]] }, breaks: 'Code that takes what lies outside the garden for a 0.', catches: ['Takes what lies outside the garden for a 0', 'Forgets the minutes of the first field'] },
    { name: 'All fields alike', in: { minutes: [[2, 2, 2, 2], [2, 2, 2, 2]] }, breaks: 'Code that forgets the minutes of the first field, or that takes what lies outside the garden for a 0.', catches: ['Takes what lies outside the garden for a 0', 'Forgets the minutes of the first field'] },
    { name: 'An old tunnel all the way', in: { minutes: [[0, 7, 3], [0, 0, 6], [8, 0, 0]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Hard soil at the end of an easy start', in: { minutes: [[1, 1, 1], [4, 9, 9], [4, 4, 2]] }, breaks: 'Code that forgets the minutes of the first field, or that takes what lies outside the garden for a 0.', catches: ['Takes what lies outside the garden for a 0', 'Forgets the minutes of the first field'] },
    { name: 'Easier with a turn to the left', in: { minutes: [[1, 1, 2], [9, 8, 1], [2, 1, 1], [1, 9, 9], [1, 2, 1]] }, breaks: 'Code that digs up and to the left as well.', catches: ['Takes what lies outside the garden for a 0', 'Digs up and to the left as well', 'Forgets the minutes of the first field'] },
    { name: 'Easier with a turn upwards', in: { minutes: [[1, 20, 1, 1, 1], [1, 20, 1, 20, 1], [1, 1, 1, 20, 1]] }, breaks: 'Code that digs up and to the left as well, or that forgets the minutes of the first field.', catches: ['Takes what lies outside the garden for a 0', 'Digs up and to the left as well', 'Forgets the minutes of the first field'] },
    { name: 'Best along the lower edge', in: { minutes: [[3, 5, 8, 9], [1, 7, 6, 8], [2, 1, 3, 2]] }, breaks: 'Code that takes what lies outside the garden for a 0, or that forgets the minutes of the first field.', catches: ['Takes what lies outside the garden for a 0', 'Forgets the minutes of the first field'] },
    { name: 'Two rows, change in the middle', in: { minutes: [[1, 2, 9, 9], [8, 8, 3, 1]] }, breaks: 'Code that takes what lies outside the garden for a 0, or that forgets the minutes of the first field.', catches: ['Takes what lies outside the garden for a 0', 'Forgets the minutes of the first field'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Ways that are right but too slow. “Ask above and left, again and again” runs out of time here.', catches: ['ask-above-and-left', 'Always digs on into the easier of the two fields', 'Takes what lies outside the garden for a 0', 'Digs up and to the left as well', 'Forgets the minutes of the first field'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Ask above and left, again and again” runs out of time here.', catches: ['ask-above-and-left', 'Always digs on into the easier of the two fields', 'Takes what lies outside the garden for a 0'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ? n - r.int(0, 4) : r.int(1, 5), most = n ? 100 : r.pick([4, 9, 20])
    return { minutes: r.list(rows, () => r.ints(cols, 0, most)) }
  },
  worst: (n) => ({ minutes: upTo(n).map((r) => upTo(n).map((c) => (r * 31 + c * 17 + r * c) % 101)) }),

  approaches: [
    {
      id: 'ask-above-and-left',
      name: 'Ask above and left, again and again',
      time: 'O(2^(r + c))', space: 'O(r + c)',
      cost: 'r is the number of rows and c the number of columns. Most calls make two more. For a garden of 12 by 12 that is 2,704,155 calls, although there are only 144 fields to ask about.',
      idea: [
        'Begin at the end. Before the last field the mole was on the one above it or on the one to its left. If you knew how fast each of the two can be reached, you would take the faster one and add the minutes of the last field.',
        'How fast those two can be reached is the same question for another field. So a function asks itself, further and further back, until it comes to the first field. That one takes its own minutes and nothing more.',
      ],
      right: 'The last step to a field comes from above or from the left, there is no third way in. And the tunnel up to that neighbour has to be the fastest one there. If there were a faster one, you could put it in its place and dig on as before, because the remaining fields cost the same however the mole got there.',
      use: 'To find the rule, not to run it. The second drawing counts the questions: near the start each field is asked about again and again.',
      views: { garden: { type: 'grid', label: 'minutes for each field' }, asked: { type: 'grid', label: 'how often each field was asked about' } },
      *steps({ minutes }) {
        const best = reached(minutes), goal = [minutes.length - 1, minutes[0].length - 1], asked = minutes.map((row) => row.map(() => 0)), done = new Set(), head = names(minutes)
        let ways = 0, shown = 0
        const draw = (at, say, tone = {}, arrows = [], look = []) => { shown++; return { at, say, vars: { ways }, garden: { rows: minutes, ...head, tone, arrows }, asked: { rows: asked.map((row) => row.map((n) => n || '')), ...head, tone: { now: look } } } }
        const from = before(goal)
        yield draw(from.length > 1 ? ['above', 'left'] : 'end', from.length > 1 ? 'The last field is reached from above or from the left. Ask for both: what is the fastest way to get there? Then take the better one.' : from.length ? 'The last field can be reached from one side only. Ask how fast the field before it is reached.' : 'The first field is the last one too.', { now: [goal], pair: from }, from.map((q) => [q, goal]), [goal])
        function* reach(at, rest) {
          const [r, c] = at, path = [at, ...rest]
          asked[r][c]++
          if (shown > 40) return
          if (!r && !c) {
            ways++
            const all = path.map(([a, b]) => minutes[a][b])
            yield draw('start', `${ways === 1 && all.length > 1 ? 'Each field asks above first, if it can. That leads back to the start, and way 1 is found' : `Way ${ways} is followed back to the start`}${all.length < 9 ? `: ${all.join(' + ')}${all.length > 1 ? ` = ${all.reduce((s, x) => s + x, 0)}` : ''}` : `. It takes ${all.reduce((s, x) => s + x, 0)}`} minutes.`, { pair: path }, steps(path), [at])
            return
          }
          const from = before(at), two = from.length > 1, again = two && done.has(at.join())
          if (again) yield draw('left', `${spot(at)} is asked about again. The answer was ${best[r][c]} and will be ${best[r][c]} again, but nobody wrote it down. So all ways to it are followed once more.`, { kept: rest, now: [at] }, steps(path), [at])
          for (const q of from) yield* reach(q, path)
          if (!two || again || shown > 40) return
          done.add(at.join())
          const [up, side] = from.map(([a, b]) => best[a][b]), i = up <= side ? 0 : 1
          yield draw('add', `${spot(at)}: ${up} from above or ${side} from the left. ${up === side ? 'Both are the same' : `${i ? 'From the left' : 'From above'} is faster`}, and its own ${minutes[r][c]} on top makes ${best[r][c]}.`, { pair: from, good: [at] }, [[from[i], at]], [at])
        }
        yield* reach(goal, [])
        const answer = best[goal[0]][goal[1]]
        if (shown > 40) yield draw('end', `There are too many ways to draw them all. The fastest takes ${mins(answer)}.`, { good: wayBack(best) }, steps(wayBack(best)))
        else yield draw('end', `The fastest way takes ${mins(answer)}. ${ways > 1 ? `To find it, ${asked.flat().reduce((s, n) => s + n, 0)} questions were asked about only ${asked.flat().length} fields. The first field alone was asked ${times(ways)}.` : 'There was only one.'}`, { good: wayBack(best) }, steps(wayBack(best)), ways > 1 ? [[0, 0]] : [])
        return answer
      },
      code: {
        python: `
def fewest_minutes(minutes):
    def reach(r, c):
        if r == 0 and c == 0:
            return minutes[0][0]                 #@ start
        before = float("inf")
        if r > 0:
            before = min(before, reach(r - 1, c))   #@ above
        if c > 0:
            before = min(before, reach(r, c - 1))   #@ left
        return before + minutes[r][c]            #@ add

    return reach(len(minutes) - 1, len(minutes[0]) - 1)   #@ end
`,
        js: `
function fewestMinutes(minutes) {
  function reach(r, c) {
    if (r === 0 && c === 0) return minutes[0][0];          //@ start
    let before = Infinity;
    if (r > 0) before = Math.min(before, reach(r - 1, c));   //@ above
    if (c > 0) before = Math.min(before, reach(r, c - 1));   //@ left
    return before + minutes[r][c];                         //@ add
  }
  return reach(minutes.length - 1, minutes[0].length - 1);   //@ end
}
`,
        java: `
class Solution {
  static int fewestMinutes(int[][] minutes) {
    return reach(minutes, minutes.length - 1, minutes[0].length - 1);   //@ end
  }

  static int reach(int[][] minutes, int r, int c) {
    if (r == 0 && c == 0) return minutes[0][0];            //@ start
    int before = Integer.MAX_VALUE;
    if (r > 0) before = Math.min(before, reach(minutes, r - 1, c));   //@ above
    if (c > 0) before = Math.min(before, reach(minutes, r, c - 1));   //@ left
    return before + minutes[r][c];                         //@ add
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int reach(const vector<vector<int>>& minutes, int r, int c) {
  if (r == 0 && c == 0) return minutes[0][0];              //@ start
  int before = INT_MAX;
  if (r > 0) before = min(before, reach(minutes, r - 1, c));   //@ above
  if (c > 0) before = min(before, reach(minutes, r, c - 1));   //@ left
  return before + minutes[r][c];                           //@ add
}

int fewestMinutes(const vector<vector<int>>& minutes) {
  return reach(minutes, minutes.size() - 1, minutes[0].size() - 1);   //@ end
}
`,
      },
    },
    {
      id: 'write-each-answer-down',
      name: 'The same questions, each answer written down',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Each field is worked out once, and that is one comparison and one addition. Asking again costs only a look at the note.',
      idea: [
        'The function stays as it is and gets a second grid for notes. Before it works something out, it looks whether the answer for this field stands there already. After it has worked something out, it writes it down.',
        'So a note says: the fewest minutes in which this field can be reached, its own minutes included. It never changes any more, because the garden does not change.',
      ],
      right: 'The answer for a field depends only on the field, not on who asks. So the number that was found the first time is right for the second and the third time as well. All that is left out is work that would give the same result again.',
      use: 'The shortest step from a slow recursion to a fast one: two more lines. It also helps when only some of the fields are ever asked about. For very large grids the calls can get too deep.',
      views: { garden: { type: 'grid', label: 'minutes for each field' }, known: { type: 'grid', label: 'notes: fewest minutes to get there' } },
      *steps({ minutes }) {
        const known = minutes.map((row) => row.map(() => '')), goal = [minutes.length - 1, minutes[0].length - 1], head = names(minutes)
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, garden: { rows: minutes, ...head, tone: { now: tone.own ?? [], pair: tone.trail ?? [] } }, known: { rows: known, ...head, tone: { pair: tone.pair ?? [], good: tone.good ?? [], now: tone.now ?? [] }, arrows } })
        yield draw('ask', 'A note will say in how many minutes a field can be reached at best. All are empty. Ask for the last field, it asks above first, and so on back to the start.', {}, { own: [goal] })
        function* reach(at) {
          const [r, c] = at, own = minutes[r][c]
          if (known[r][c] !== '') {
            yield draw('noted', r && c ? `${spot(at)} is asked about for the second time. Its ${known[r][c]} stands in the notes. So this time no way back to the start is followed.` : `${spot(at)} is asked about again. Read its ${known[r][c]} from the notes.`, { r, c }, { now: [at] })
            return
          }
          if (!r && !c) {
            known[0][0] = own
            yield draw('start', `The questions have come to the first field. It takes its own ${mins(own)}. Write that down.`, { r, c }, { own: [at], good: [at] })
            return
          }
          const from = before(at)
          for (const q of from) yield* reach(q)
          const sums = from.map(([a, b]) => known[a][b]), i = sums.length > 1 && sums[1] < sums[0] ? 1 : 0
          known[r][c] = sums[i] + own
          const say = from.length > 1 ? `${spot(at)}: both answers are there, ${sums[0]} above and ${sums[1]} on the left. The smaller is ${sums[i]}, and its own ${own} makes ${known[r][c]}.` : `${spot(at)} can only be reached from ${r ? 'above' : 'the left'}: ${sums[0]} + ${own} = ${known[r][c]}.`
          yield draw('add', say, { r, c }, { own: [at], pair: from, good: [at] }, [[from[i], at]])
        }
        yield* reach(goal)
        const answer = known[goal[0]][goal[1]]
        yield draw('end', `Each field was worked out once and written down. The last note is the answer: ${mins(answer)}.`, {}, { good: [goal] })
        return answer
      },
      code: {
        python: `
import sys

def fewest_minutes(minutes):
    sys.setrecursionlimit(10000)
    rows, cols = len(minutes), len(minutes[0])
    known = [[-1] * cols for _ in range(rows)]

    def reach(r, c):
        if known[r][c] >= 0:
            return known[r][c]                   #@ noted
        if r == 0 and c == 0:
            known[0][0] = minutes[0][0]          #@ start
            return known[0][0]
        before = float("inf")
        if r > 0:
            before = min(before, reach(r - 1, c))
        if c > 0:
            before = min(before, reach(r, c - 1))
        known[r][c] = before + minutes[r][c]     #@ add
        return known[r][c]

    answer = reach(rows - 1, cols - 1)           #@ ask
    return answer                                #@ end
`,
        js: `
function fewestMinutes(minutes) {
  const known = minutes.map((row) => row.map(() => -1));

  function reach(r, c) {
    if (known[r][c] >= 0) return known[r][c];              //@ noted
    if (r === 0 && c === 0) {
      known[0][0] = minutes[0][0];                         //@ start
      return known[0][0];
    }
    let before = Infinity;
    if (r > 0) before = Math.min(before, reach(r - 1, c));
    if (c > 0) before = Math.min(before, reach(r, c - 1));
    known[r][c] = before + minutes[r][c];                  //@ add
    return known[r][c];
  }

  const answer = reach(minutes.length - 1, minutes[0].length - 1);   //@ ask
  return answer;                                           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestMinutes(int[][] minutes) {
    int rows = minutes.length, cols = minutes[0].length;
    int[][] known = new int[rows][cols];
    for (int[] row : known) Arrays.fill(row, -1);
    int answer = reach(minutes, known, rows - 1, cols - 1);   //@ ask
    return answer;                                         //@ end
  }

  static int reach(int[][] minutes, int[][] known, int r, int c) {
    if (known[r][c] >= 0) return known[r][c];              //@ noted
    if (r == 0 && c == 0) {
      known[0][0] = minutes[0][0];                         //@ start
      return known[0][0];
    }
    int before = Integer.MAX_VALUE;
    if (r > 0) before = Math.min(before, reach(minutes, known, r - 1, c));
    if (c > 0) before = Math.min(before, reach(minutes, known, r, c - 1));
    known[r][c] = before + minutes[r][c];                  //@ add
    return known[r][c];
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int reach(const vector<vector<int>>& minutes, vector<vector<int>>& known, int r, int c) {
  if (known[r][c] >= 0) return known[r][c];                //@ noted
  if (r == 0 && c == 0) {
    known[0][0] = minutes[0][0];                           //@ start
    return known[0][0];
  }
  int before = INT_MAX;
  if (r > 0) before = min(before, reach(minutes, known, r - 1, c));
  if (c > 0) before = min(before, reach(minutes, known, r, c - 1));
  known[r][c] = before + minutes[r][c];                    //@ add
  return known[r][c];
}

int fewestMinutes(const vector<vector<int>>& minutes) {
  int rows = minutes.size(), cols = minutes[0].size();
  vector<vector<int>> known(rows, vector<int>(cols, -1));
  int answer = reach(minutes, known, rows - 1, cols - 1);  //@ ask
  return answer;                                           //@ end
}
`,
      },
    },
    {
      id: 'row-by-row-from-the-start',
      name: 'Fill the table row by row from the start',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. One comparison and one addition for each field: 90,000 of each for the largest garden.',
      idea: [
        'In the notes the first field was always finished first, and each field needed only the one above and the one on its left. So no questions are needed at all. Go through the garden row by row, from left to right, and work out each entry at once.',
        'An entry means the same as a note before: the fewest minutes in which this field can be reached. Take the smaller of the two neighbours and add the minutes of the field.',
      ],
      right: 'A field can only be entered from above or from the left, so no other entry can matter. In this order both are finished before they are needed: the one above belongs to the row before, the one on the left was written a moment ago. The smaller of the two is the best start, and the minutes of the field itself have to be paid in any case.',
      use: 'The usual answer: two loops, no recursion, and the way itself can be read off at the end. If only the number counts, one row is enough, because no entry looks further back than one row.',
      views: { garden: { type: 'grid', label: 'minutes for each field' }, best: { type: 'grid', label: 'best: fewest minutes to get there' } },
      *steps({ minutes }) {
        const full = reached(minutes), rows = minutes.length, cols = minutes[0].length, best = full.map((row) => row.map(() => '')), goal = [rows - 1, cols - 1], head = names(minutes)
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, garden: { rows: minutes, ...head, tone: { now: tone.own ?? [], good: tone.way ?? [] } }, best: { rows: best, ...head, tone: { pair: tone.pair ?? [], good: tone.good ?? [] }, arrows } })
        best[0][0] = minutes[0][0]
        yield draw(['start', 'write'], `An entry says in how many minutes its field can be reached at best. For the first field that is its own ${minutes[0][0]}.`, {}, { own: [[0, 0]], good: [[0, 0]] })
        const line = (cells, side) => {
          for (const [r, c] of cells) best[r][c] = full[r][c]
          return `${side === 'left' ? 'The rest of the first row can only be reached from the left' : 'The rest of the first column can only be reached from above'}. Add up on the way: ${cells.length < 6 ? cells.map(([r, c]) => full[r][c]).join(', ') : `up to ${full[cells.at(-1)[0]][cells.at(-1)[1]]}`}.`
        }
        const row0 = upTo(cols).slice(1).map((c) => [0, c]), col0 = upTo(rows).slice(1).map((r) => [r, 0])
        if (row0.length) yield draw(['left', 'write'], line(row0, 'left'), {}, { own: row0, pair: [[0, 0]], good: row0 }, steps([[0, 0], ...row0]))
        // The first column is written row by row in the code; here it is shown at once
        if (col0.length) yield draw(['above', 'write'], line(col0, 'above'), {}, { own: col0, pair: [[0, 0]], good: col0 }, steps([[0, 0], ...col0]))
        for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) {
          const up = full[r - 1][c], side = full[r][c - 1], own = minutes[r][c]
          best[r][c] = full[r][c]
          yield draw(['both', 'write'], `Only two fields lead to row ${r}, column ${c}: the one above in ${up}, the one on the left in ${side}. ${up === side ? 'They are equal' : `${Math.min(up, side)} is less`}, and its own ${own} makes ${full[r][c]}.`, { r, c }, { own: [[r, c]], pair: [[r - 1, c], [r, c - 1]], good: [[r, c]] }, [[up <= side ? [r - 1, c] : [r, c - 1], [r, c]]])
        }
        const answer = full[rows - 1][cols - 1], way = wayBack(full)
        yield draw('end', `The last entry is the answer: ${mins(answer)}.`, {}, { own: [goal], good: [goal] })
        const turns = way.length < 7 ? way.length - 1 : 0
        for (let i = turns; i > 0; i--) {
          const at = way[i], from = before(at), sums = from.map(([r, c]) => full[r][c]), chosen = way[i - 1], left = chosen[0] === at[0], rest = way.slice(i)
          if (from.length < 2) {
            yield draw('end', `From here there is only one way back to the start. The tunnel is ${way.map(([r, c]) => minutes[r][c]).join(' + ')} = ${answer}.`, {}, { way, good: way }, steps(way))
            break
          }
          yield draw('end', `${i === turns ? 'Which way was it? Go back. ' : ''}${full[at[0]][at[1]]} is ${full[chosen[0]][chosen[1]]} + ${minutes[at[0]][at[1]]}, ${sums[0] === sums[1] ? 'and both fields before it have that number' : `not ${sums[left ? 0 : 1]} + ${minutes[at[0]][at[1]]}`}. So the mole ${sums[0] === sums[1] ? 'may have come' : 'came'} from ${left ? 'the left' : 'above'}.`, {}, { way: rest, pair: from, good: rest }, steps([chosen, ...rest]))
        }
        return answer
      },
      code: {
        python: `
def fewest_minutes(minutes):
    rows, cols = len(minutes), len(minutes[0])
    best = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if r == 0 and c == 0:
                before = 0                       #@ start
            elif r == 0:
                before = best[r][c - 1]          #@ left
            elif c == 0:
                before = best[r - 1][c]          #@ above
            else:
                before = min(best[r - 1][c], best[r][c - 1])   #@ both
            best[r][c] = before + minutes[r][c] #@ write
    return best[-1][-1]                          #@ end
`,
        js: `
function fewestMinutes(minutes) {
  const rows = minutes.length, cols = minutes[0].length;
  const best = minutes.map((row) => row.map(() => 0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let before;
      if (r === 0 && c === 0) before = 0;        //@ start
      else if (r === 0) before = best[r][c - 1];   //@ left
      else if (c === 0) before = best[r - 1][c];   //@ above
      else before = Math.min(best[r - 1][c], best[r][c - 1]);   //@ both
      best[r][c] = before + minutes[r][c]; //@ write
    }
  }
  return best[rows - 1][cols - 1];               //@ end
}
`,
        java: `
class Solution {
  static int fewestMinutes(int[][] minutes) {
    int rows = minutes.length, cols = minutes[0].length;
    int[][] best = new int[rows][cols];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int before;
        if (r == 0 && c == 0) before = 0;        //@ start
        else if (r == 0) before = best[r][c - 1];   //@ left
        else if (c == 0) before = best[r - 1][c];   //@ above
        else before = Math.min(best[r - 1][c], best[r][c - 1]);   //@ both
        best[r][c] = before + minutes[r][c]; //@ write
      }
    }
    return best[rows - 1][cols - 1];             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestMinutes(const vector<vector<int>>& minutes) {
  int rows = minutes.size(), cols = minutes[0].size();
  vector<vector<int>> best(rows, vector<int>(cols, 0));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      int before;
      if (r == 0 && c == 0) before = 0;          //@ start
      else if (r == 0) before = best[r][c - 1];  //@ left
      else if (c == 0) before = best[r - 1][c];  //@ above
      else before = min(best[r - 1][c], best[r][c - 1]);   //@ both
      best[r][c] = before + minutes[r][c]; //@ write
    }
  }
  return best[rows - 1][cols - 1];               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always digs on into the easier of the two fields',
      js: `
function fewestMinutes(minutes) {
  const lastRow = minutes.length - 1, lastCol = minutes[0].length - 1;
  let r = 0, c = 0, sum = minutes[0][0];
  while (r < lastRow || c < lastCol) {
    if (r === lastRow) c++;
    else if (c === lastCol) r++;
    else if (minutes[r][c + 1] < minutes[r + 1][c]) c++;
    else r++;
    sum += minutes[r][c];
  }
  return sum;
}
`,
    },
    {
      name: 'Takes what lies outside the garden for a 0',
      js: `
function fewestMinutes(minutes) {
  const rows = minutes.length, cols = minutes[0].length;
  const best = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(0));
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      best[r][c] = Math.min(best[r - 1][c], best[r][c - 1]) + minutes[r - 1][c - 1];
    }
  }
  return best[rows][cols];
}
`,
    },
    {
      name: 'Digs up and to the left as well',
      js: `
function fewestMinutes(minutes) {
  const rows = minutes.length, cols = minutes[0].length;
  const best = minutes.map((row) => row.map(() => Infinity));
  best[0][0] = minutes[0][0];
  for (let changed = true; changed;) {
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
          if (a < 0 || b < 0 || a === rows || b === cols) continue;
          if (best[a][b] + minutes[r][c] < best[r][c]) {
            best[r][c] = best[a][b] + minutes[r][c];
            changed = true;
          }
        }
      }
    }
  }
  return best[rows - 1][cols - 1];
}
`,
    },
    {
      name: 'Forgets the minutes of the first field',
      js: `
function fewestMinutes(minutes) {
  const best = minutes.map((row) => row.map(() => 0));
  minutes.forEach((row, r) => row.forEach((own, c) => {
    if (r === 0 && c === 0) return;
    const above = r > 0 ? best[r - 1][c] : Infinity;
    const left = c > 0 ? best[r][c - 1] : Infinity;
    best[r][c] = Math.min(above, left) + own;
  }));
  return best[minutes.length - 1][minutes[0].length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Always taking the easier field next', text: 'The next field says nothing about what comes after it. Here the 1 looks better than the 3, but behind it lies a 9 that cannot be avoided any more.', wrong: 'Always digs on into the easier of the two fields', shows: { minutes: [[2, 1], [3, 9], [4, 1]] } },
    { title: 'A border of zeros around the table', text: 'With an extra row and column the code needs no special cases, but they must not hold a 0. Then every field in the first row looks as if the mole could come in there for nothing. Put infinity there, and a 0 only next to the first field.', wrong: 'Takes what lies outside the garden for a 0', shows: { minutes: [[5, 2, 1]] } },
    { title: 'Taking it for a search for the shortest way', text: 'If the mole might dig in all four directions, a table row by row would not work, and a method for shortest ways in a graph would be needed. Here it only goes right and down, and that is what makes it easy.', wrong: 'Digs up and to the left as well', shows: { minutes: [[1, 1, 1], [9, 9, 1], [1, 1, 1], [1, 9, 9], [1, 1, 1]] } },
    { title: 'Leaving the first field out', text: 'The mole has to dig the first field too. If the table begins with a 0 there, every answer is too small by just these minutes.', wrong: 'Forgets the minutes of the first field', shows: { minutes: [[4, 1]] } },
  ],
  questions: [
    { q: 'How do I get the way itself and not only its price?', a: 'Go back from the last entry. Compare the entry above with the one on the left: the mole came from the smaller one. Go there and do the same again until you are at the first field. That needs the whole table, one row is not enough for it.' },
    { q: 'How can one row of numbers be enough?', a: 'Write each new entry over the old one in the same column. Just before that, this place still holds the entry from above, and the place on its left already holds the new entry of this row. These are exactly the two numbers that are needed.' },
    { q: 'What if the mole may also dig across a corner?', a: 'Then a field has three fields before it: above, left, and above on the left. The entry takes the smallest of the three. The order of filling stays the same, because the third one is finished early enough as well.' },
    { q: 'What if it may dig in all four directions?', a: 'Then there is no order in which all neighbours are finished before they are needed. Take each field for a point of a graph and use a method for shortest ways, such as the one by Dijkstra.' },
    { q: 'Is a recursion with notes worse than a table?', a: 'Both work out each field once. The recursion is close to the first idea and asks only for what is needed. The table needs no deep calls, it is often a little faster, and you see at once which entries it uses.' },
  ],
  related: ['ways-through-a-grid', 'shortest-path-in-a-weighted-graph', 'fewest-edits-between-two-words'],
}
