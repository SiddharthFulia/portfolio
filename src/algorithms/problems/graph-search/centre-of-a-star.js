const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const marks = (n) => (n === 1 ? '1 mark' : `${n} marks`)
const written = (lines) => lines.map(([a, b]) => `${a}-${b}`)
// A star around `centre`, and for each other station a line that may be written either way round
const star = (centre, others, front) => ({ lines: others.map((x, i) => (front(i) ? [centre, x] : [x, centre])) })
const without = (n, centre) => range(0, n).filter((x) => x !== centre)

export default {
  rank: 15001,
  title: 'Centre of a star',
  known: ['star graph', 'degree of a vertex'],
  also: ['find the center of a star graph', 'hub of a network', 'node connected to all others'],
  level: 'easy',
  sections: ['advanced-graphs'],
  parts: { 'graph-search': 'neighbours' },
  tags: ['graph', 'counting'],
  topics: ['graphs'],
  about: 'All railway lines of a small country meet in one station. Find it by reading as little of the list of lines as you can.',

  task: [
    'A small country has `n` railway stations, numbered from 0 to `n - 1`. One of them is the central station: from there a direct line leads to each of the others. There are no other lines.',
    'The list `lines` holds the two ends of every line, in any order, so `[4, 2]` and `[2, 4]` mean the same. Each line is written once.',
    'Return the number of the central station. There are at least three stations.',
  ],
  call: {
    name: 'findCentre',
    takes: { lines: { type: 'int[][]', label: 'Lines (two stations)', min: 0, max: 99999, least: 2, upTo: 99999, most: 7 } },
    gives: 'int',
    valid({ lines }) {
      const n = lines.length + 1
      if (lines.some((l) => l.length !== 2 || l[0] === l[1])) return 'Each line needs two different stations, such as [4, 2].'
      if (lines.some((l) => l.some((x) => x >= n))) return `${n - 1} lines connect ${n} stations, so the last one is ${n - 1}.`
      const centre = lines[0].find((x) => lines[1].includes(x))
      if (centre === undefined || lines.some((l) => !l.includes(centre))) return 'All lines have to meet in one station.'
      if (new Set(lines.flat()).size !== n) return 'One of the lines is written twice.'
    },
  },
  examples: [
    { in: { lines: [[4, 2], [0, 2], [2, 5], [2, 1], [3, 2]] }, out: 2, why: 'Station 2 is an end of all five lines. Every other station has a single line.' },
    { in: { lines: [[1, 0], [2, 1]] }, out: 1, why: 'With three stations the star is a short chain: 0, 1, 2. Its middle is the centre.' },
    { in: { lines: [[3, 0], [1, 3], [3, 2]] }, out: 3, why: 'The central station may have any number, here it is the largest one.' },
  ],
  limits: [
    { is: '2 to 99,999 lines', so: 'That is one line less than there are stations. Reading all lines is fast enough, but is it needed?' },
    { is: 'The stations are numbered from 0 to 99,999 at most' },
  ],
  hints: [
    'How many lines does the central station have, and how many does each of the others have?',
    'Look at a single line. How many stations can still be the centre after that?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'stations and lines' } },
    *steps({ lines }) {
      const nodes = range(0, lines.length + 1), draw = (say, tone = {}, paths = {}) => ({ say, map: { nodes, edges: lines, tone, paths } })
      yield draw('Six stations, 0 to 5, with five lines between them.')
      yield draw('The first line is written as [4, 2], the third as [2, 5]. Which end stands first has no meaning.', {}, { now: [[4, 2], [2, 5]] })
      yield draw('Station 4 cannot be the centre. It has a line to 2, but none to 0, 1, 3 and 5.', { bad: [4] }, { bad: [[4, 2]] })
      yield draw('Station 2 has a line to each of the others. So the answer is 2.', { good: [2] }, { good: lines })
    },
  },
  hidden: [
    { name: 'Station 0 in the middle', in: { lines: [[0, 1], [2, 0]] }, breaks: 'Taking a 0 for “nothing found”, as in `if (centre)`. Here station 0 is the centre, and it stands on different sides.', catches: ['Compares only the numbers that stand first'] },
    { name: 'Written second both times', in: { lines: [[1, 2], [0, 2]] }, breaks: 'Looking only at the numbers that stand first. 1 and 0 are there, and the centre 2 is not.', catches: ['Takes the first station of the first line', 'Counts only the numbers that stand first'] },
    { name: 'First in front, then behind', in: { lines: [[2, 3], [1, 2], [0, 2]] }, breaks: 'Comparing front with front. The 2 stands first in one line and second in the next.', catches: ['Compares only the numbers that stand first'] },
    { name: 'The largest number', in: { lines: [[4, 1], [4, 3], [0, 4], [2, 4]] }, breaks: 'Taking the number of lines for the number of stations. Four lines connect five stations, and the last one, 4, is left out.', catches: ['Believes there are as many stations as lines'] },
    { name: 'Largest size, by chance', size: 99999, make: 'random', breaks: 'Going through all lines again for each station: 100,000 stations times 99,999 lines.', catches: ['Takes the first station of the first line'] },
    { name: 'Largest size, always second', size: 99999, make: (r, n, c = Math.min(40000, n >> 1)) => star(c, r.shuffle(without(n + 1, c)), () => false), want: ({ lines }) => Math.min(40000, lines.length >> 1), breaks: 'Reading only the first number of each line. The centre never stands there.', catches: ['Takes the first station of the first line', 'Counts only the numbers that stand first'] },
    { name: 'Largest size, the last station', size: 99999, make: (r, n) => star(n, r.shuffle(range(0, n)), () => r.chance(0.5)), want: ({ lines }) => lines.length, breaks: 'A table with one place too few. There are 99,999 lines, and the centre is station 99,999, the 100,000th.', catches: ['Believes there are as many stations as lines'] },
  ],
  random(r, n = r.int(2, 7)) {
    const centre = r.int(0, n)
    return star(centre, r.shuffle(without(n + 1, centre)), () => r.chance(0.5))
  },
  worst: (n) => star(0, range(1, n + 1), (i) => i % 2 === 0),

  approaches: [
    {
      id: 'count-the-lines',
      name: 'Count the lines at every station',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each line gives two marks, so 99,999 lines are about 200,000 small steps. Then one walk over the marks.',
      idea: [
        'The centre is the only station with more than one line. So give a station a mark for each line that ends there.',
        'After the last line look for the station with more than one mark.',
      ],
      right: 'The central station has a line to each of the others, and as there are at least three stations these are two lines or more. Every other station has only the line to the centre. So exactly one station ends up with more than one mark.',
      use: 'When it is not sure that the lines form a star. The marks then also show how many lines each station has.',
      views: { map: { type: 'graph', label: 'stations and lines' }, count: { type: 'row', label: 'marks for each station' } },
      *steps({ lines }) {
        const nodes = range(0, lines.length + 1), count = nodes.map(() => 0)
        yield { at: 'begin', say: 'Every station begins without a mark.', vars: {}, map: { nodes, edges: lines }, count: { cells: count } }
        for (const [i, [a, b]] of lines.entries()) {
          count[a]++
          count[b]++
          const more = count[a] > count[b] ? a : b
          yield { at: 'mark', say: `Line ${a}-${b}: one mark for each end.${count[more] > 1 ? ` Station ${more} has ${count[more]} now.` : ''}`, vars: {}, map: { nodes, edges: lines, tone: { now: [a, b] }, paths: { now: [[a, b]], kept: lines.slice(0, i) } }, count: { cells: count, tone: { now: [a, b] } } }
        }
        const centre = count.findIndex((c) => c > 1)
        yield { at: 'find', say: `Only station ${centre} has more than one mark. ${marks(count[centre])} for ${lines.length} lines: it is on every line.`, vars: { centre }, map: { nodes, edges: lines, tone: { good: [centre] }, paths: { good: lines } }, count: { cells: count, tone: { good: [centre] } } }
        return centre
      },
      code: {
        python: `
def find_centre(lines):
    count = [0] * (len(lines) + 1)    #@ begin
    for a, b in lines:
        count[a] += 1                 #@ mark
        count[b] += 1                 #@ mark
    centre = 0
    while count[centre] < 2:          #@ find
        centre += 1                   #@ find
    return centre                     #@ find
`,
        js: `
function findCentre(lines) {
  const count = Array(lines.length + 1).fill(0);    //@ begin
  for (const [a, b] of lines) {
    count[a]++;                                     //@ mark
    count[b]++;                                     //@ mark
  }
  let centre = 0;
  while (count[centre] < 2) centre++;               //@ find
  return centre;                                    //@ find
}
`,
        java: `
class Solution {
  static int findCentre(int[][] lines) {
    int[] count = new int[lines.length + 1];    //@ begin
    for (int[] line : lines) {
      count[line[0]]++;                         //@ mark
      count[line[1]]++;                         //@ mark
    }
    int centre = 0;
    while (count[centre] < 2) centre++;         //@ find
    return centre;                              //@ find
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findCentre(const vector<vector<int>>& lines) {
  vector<int> count(lines.size() + 1, 0);    //@ begin
  for (const auto& line : lines) {
    count[line[0]]++;                        //@ mark
    count[line[1]]++;                        //@ mark
  }
  int centre = 0;
  while (count[centre] < 2) centre++;        //@ find
  return centre;                             //@ find
}
`,
      },
    },
    {
      id: 'first-two-lines',
      name: 'Compare the first two lines',
      time: 'O(1)', space: 'O(1)',
      cost: 'Four numbers are read and at most two comparisons made, for three stations as for 100,000.',
      idea: [
        'One line already leaves only two candidates, because one of its two ends must be the centre.',
        'The next line has the centre at one end as well. So the station that stands in both lines is the answer. Take one end of the first line and see whether the second line has it too. If not, it is the other end.',
      ],
      right: 'Every line has the centre at one end, so the first two lines share it. They cannot share a second station, because then they would be the same line, and each line is written once. So the shared station is the centre, and the rest of the list could not change that.',
      use: 'Whenever it is certain that the lines form a star. If that has to be checked, all lines must be read.',
      views: { lines: { type: 'row', label: 'lines' }, map: { type: 'graph', label: 'stations and lines' } },
      *steps({ lines }) {
        const nodes = range(0, lines.length + 1), [[a, b], [c, d]] = lines, rest = range(2, lines.length), cells = written(lines)
        const draw = (at, say, tone, paths, row, vars = {}) => ({ at, say, vars, lines: { cells, tone: row }, map: { nodes, edges: lines, tone, paths } })
        const far = { gone: lines.slice(2) }
        yield draw([], `The centre is on each of the ${lines.length} lines. So any two of them have it in common.`, {}, {}, {})
        yield draw('two', `Take the first line, ${a}-${b}. One of its ends is the centre: ${a} or ${b}.`, { pair: [a, b] }, { ...far, now: [[a, b]] }, { now: [0], gone: rest })
        const hit = a === c || a === d
        yield draw('ask', `Is ${a} on the second line too? That one is ${c}-${d}, so ${hit ? 'yes' : 'no'}.`, hit ? { good: [a] } : { bad: [a], pair: [b] }, { ...far, now: [[c, d]] }, { kept: [0], now: [1], gone: rest }, { a, b })
        const centre = hit ? a : b
        yield draw(hit ? 'same' : 'other', `${hit ? `Both lines have ${a}` : `Then it must be the other end, ${b}`}. ${rest.length ? `The other ${rest.length === 1 ? 'line need' : `${rest.length} lines need`} not be read.` : 'These were all lines.'}`, { good: [centre] }, { ...far, good: [[a, b], [c, d]] }, { good: [0, 1], gone: rest }, { a, b })
        return centre
      },
      code: {
        python: `
def find_centre(lines):
    a, b = lines[0]        #@ two
    if a in lines[1]:      #@ ask
        return a           #@ same
    return b               #@ other
`,
        js: `
function findCentre(lines) {
  const [a, b] = lines[0];                                 //@ two
  if (a === lines[1][0] || a === lines[1][1]) {            //@ ask
    return a;                                              //@ same
  }
  return b;                                                //@ other
}
`,
        java: `
class Solution {
  static int findCentre(int[][] lines) {
    int a = lines[0][0], b = lines[0][1];                  //@ two
    if (a == lines[1][0] || a == lines[1][1]) {            //@ ask
      return a;                                            //@ same
    }
    return b;                                              //@ other
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findCentre(const vector<vector<int>>& lines) {
  int a = lines[0][0], b = lines[0][1];                  //@ two
  if (a == lines[1][0] || a == lines[1][1]) {            //@ ask
    return a;                                            //@ same
  }
  return b;                                              //@ other
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first station of the first line',
      js: `
function findCentre(lines) {
  return lines[0][0];
}
`,
    },
    {
      name: 'Compares only the numbers that stand first',
      js: `
function findCentre(lines) {
  return lines[0][0] === lines[1][0] ? lines[0][0] : lines[0][1];
}
`,
    },
    {
      name: 'Counts only the numbers that stand first',
      js: `
function findCentre(lines) {
  const count = Array(lines.length + 1).fill(0);
  for (const [a] of lines) count[a]++;
  let best = 0;
  for (let x = 1; x < count.length; x++) if (count[x] > count[best]) best = x;
  return best;
}
`,
    },
    {
      name: 'Believes there are as many stations as lines',
      js: `
function findCentre(lines) {
  const n = lines.length, count = Array(n).fill(0);
  for (const [a, b] of lines) { if (a < n) count[a]++; if (b < n) count[b]++; }
  for (let x = 0; x < n; x++) if (count[x] > 1) return x;
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the order of the two numbers', text: 'A line works in both directions, so the centre stands first in one line and second in the next. Compare each end with both ends of the other line.', wrong: 'Compares only the numbers that stand first', shows: { lines: [[1, 0], [2, 1]] } },
    { title: 'Counting only one end', text: 'If a mark is given for the first number only, a centre that always stands second gets none at all. Each line needs two marks.', wrong: 'Counts only the numbers that stand first', shows: { lines: [[1, 2], [0, 2]] } },
    { title: 'One station too few', text: 'A star with 5 stations has 4 lines. Whoever makes the table of marks as long as the list of lines has no place for the last station.', wrong: 'Believes there are as many stations as lines', shows: { lines: [[3, 0], [1, 3], [3, 2]] } },
  ],
  questions: [
    { q: 'Why are two lines enough?', a: 'The centre is on every line. Two different lines can have only one station in common, because two stations are joined by one line at most. So what they share is the centre.' },
    { q: 'What if it is not certain that there is a centre?', a: 'Then take the station both first lines share as a candidate and go once through the list to see whether it is on every line. That takes O(n), and less is not possible, as the last line alone may spoil the star.' },
    { q: 'What is the degree of a point?', a: 'The number of links that end at it. In a star with n points the centre has the degree n − 1 and each of the others has 1. Adding up all degrees gives twice the number of links.' },
    { q: 'Is a network with two stations a star?', a: 'It would have two centres, as both stations are on the only line. That is why the task begins with three stations.' },
  ],
  related: ['neighbour-lists-from-links', 'everybody-knows-but-knows-nobody', 'is-this-network-a-tree', 'roots-for-the-lowest-tree'],
}
