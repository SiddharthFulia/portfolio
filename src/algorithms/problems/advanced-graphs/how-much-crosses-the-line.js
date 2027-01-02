const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The town of sample 1: the river runs from top to bottom between 1.5 and 3.1
const SPOTS = { '7;1,4,6': [[1.5, 0], [3.1, 1], [0, 1], [1.5, 1], [3.1, 0], [1.5, 2.1], [4.7, 0.9]] }
const town = (squares, streets, east) => {
  const pos = SPOTS[`${squares};${[...east].sort((a, b) => a - b)}`]
  return (tone = {}, paths = {}) => ({ nodes: upTo(squares), edges: streets, ...(pos ? { pos } : {}), tone, paths })
}
const TOWN = { type: 'graph', directed: true, label: 'people a minute, blue: east bank' }

export default {
  rank: 17009,
  title: 'How many people can cross the river',
  known: ['capacity of a cut'],
  also: ['how much crosses the line', 'capacity of an s-t cut', 'sum of edges from one side to the other', 'upper bound for the maximum flow'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'flow-and-cut', 'graph-search': 'neighbours' },
  tags: ['flow', 'graph', 'hash set'],
  topics: ['graphs', 'arrays'],
  about: 'Everybody wants to get from the station to the fireworks, and a river lies in between. How many people a minute can the one-way streets bring across?',

  task: [
    'On New Year’s Eve all streets of a town are one-way. An entry `[a, b, most]` of `streets` leads from square `a` to square `b` and lets through `most` people a minute. The list `east` holds all squares on the east bank of the river. All others are on the west bank.',
    'The crowd walks from the square `station` to the square `fireworks`. Return how many people a minute can cross the river at most on this way: add up the streets that lead from the bank of the **station** to the other one. Streets that lead back bring nobody over.',
    'If both squares lie on the same bank, nobody has to cross. Then return `-1`.',
  ],
  call: {
    name: 'peopleAcross',
    takes: {
      squares: { type: 'int', label: 'Squares', min: 2, max: 50000, most: 8 },
      streets: { type: 'int[][]', label: 'Streets', min: 0, max: 49999, least: 0, upTo: 100000, most: 11 },
      east: { type: 'int[]', label: 'East bank', min: 0, max: 49999, least: 0, upTo: 50000, most: 8 },
      station: { type: 'int', label: 'Station', min: 0, max: 49999 },
      fireworks: { type: 'int', label: 'Fireworks', min: 0, max: 49999 },
    },
    gives: 'int',
    valid({ squares, streets, east, station, fireworks }) {
      if (streets.some((s) => s.length !== 3)) return 'Each street needs three numbers, such as [0, 3, 40].'
      for (const [a, b, most] of streets) {
        if (a >= squares || b >= squares) return `There is no square ${Math.max(a, b)}. The last one is ${squares - 1}.`
        if (a === b) return 'A street has to lead to another square.'
        if (most < 1 || most > 10000) return 'A street lets through 1 to 10,000 people a minute.'
      }
      if (new Set(east).size < east.length) return 'A square stands twice in the list of the east bank.'
      if (east.some((x) => x >= squares) || station >= squares || fireworks >= squares) return `The squares have the numbers 0 to ${squares - 1}.`
      if (station === fireworks) return 'The fireworks have to be at another square than the station.'
    },
  },
  examples: [
    { in: { squares: 7, streets: [[2, 0, 30], [3, 1, 8], [0, 4, 12], [4, 3, 9], [2, 3, 25], [1, 5, 7], [4, 6, 20], [5, 6, 15], [2, 5, 11]], east: [4, 1, 6], station: 2, fireworks: 6 }, out: 35, why: 'The streets from 0 to 4, from 3 to 1 and from 5 to 6 lead over the river: 12 + 8 + 15. Those from 4 to 3 and from 1 to 5 lead back, and the others stay on their bank.' },
    { in: { squares: 5, streets: [[3, 0, 6], [0, 2, 14], [1, 3, 5], [3, 4, 10], [4, 1, 3]], east: [0, 3, 4], station: 3, fireworks: 1 }, out: 17, why: 'This time the station is in the east. So the streets to the west count: 14 from 0 to 2 and 3 from 4 to 1.' },
    { in: { squares: 4, streets: [[0, 1, 9], [1, 2, 4], [2, 3, 6]], east: [1], station: 0, fireworks: 3 }, out: -1, why: 'Station and fireworks are both in the west. It does not matter that this way leads over the river twice.' },
  ],
  limits: [
    { is: '2 to 50,000 squares', so: 'If you search through the list `east` for each street, you read tens of thousands of entries each time.' },
    { is: '0 to 100,000 streets', so: 'Look at each street once or twice, not once for every square.' },
    { is: 'A street lets through ten thousand people a minute at most', so: 'The sum is a billion at most, so it fits into 32 bits.' },
  ],
  hints: [
    'For one street you only need to know on which bank its two ends lie. In which two cases does nobody get over, and in which case does the street lead back?',
    'The list `east` can tell you that, but only if you read through it. What could you prepare once, so that every later question is a single look?',
    'Do not think in east and west. Think in “the bank of the station” and “the other bank”. Then one rule is enough for both cases.',
  ],
  asks: {
    views: { town: TOWN },
    *steps({ squares, streets, east, station, fireworks }) {
      const draw = town(squares, streets, east)
      yield { say: `The squares 1, 4 and 6 are on the east bank. The crowd walks from ${station} to ${fireworks}, so it has to cross from west to east.`, town: draw({ pair: east.filter((x) => x !== fireworks), now: [station], good: [fireworks] }) }
      yield { say: 'Three streets lead from west to east. They let through 12, 8 and 15 people a minute.', town: draw({ pair: east }, { good: [[0, 4], [3, 1], [5, 6]] }) }
      yield { say: 'Two streets lead back. However wide they are, they bring nobody to the east.', town: draw({ pair: east }, { good: [[0, 4], [3, 1], [5, 6]], bad: [[4, 3], [1, 5]] }) }
      yield { say: 'So at most 12 + 8 + 15 = 35 people a minute get across. More than that can never arrive at the fireworks.', town: draw({ pair: east }, { good: [[0, 4], [3, 1], [5, 6]] }) }
    },
  },
  hidden: [
    { name: 'No street at all', in: { squares: 2, streets: [], east: [1], station: 0, fireworks: 1 }, breaks: 'Returning -1 when nobody can cross. The two are on different banks, so the sum is asked for, and it is 0.', catches: ['Says -1 when nothing crosses'] },
    { name: 'Only streets that lead back', in: { squares: 4, streets: [[3, 0, 20], [2, 1, 8], [0, 1, 5]], east: [3, 2], station: 1, fireworks: 2 }, breaks: 'Counting every street that touches the river. Both of these lead the wrong way, so nobody gets across.', catches: ['Counts both directions', 'Says -1 when nothing crosses'] },
    { name: 'Everything in the west', in: { squares: 3, streets: [[0, 1, 7], [1, 2, 7]], east: [], station: 0, fireworks: 2 }, breaks: 'Code that takes for granted that somebody lives in the east.' },
    { name: 'Both in the east', in: { squares: 5, streets: [[4, 1, 6], [1, 3, 9], [3, 2, 5], [0, 2, 8]], east: [2, 4, 3], station: 4, fireworks: 2 }, breaks: 'Forgetting to compare the two banks. Some streets cross the river, but the crowd does not need them.', catches: ['Forgets that both can be on one bank'] },
    { name: 'The station is in the east', in: { squares: 5, streets: [[2, 4, 13], [4, 2, 6], [0, 1, 9], [3, 0, 4], [1, 3, 2]], east: [0, 2, 3], station: 0, fireworks: 4 }, breaks: 'Always counting from west to east. Here the crowd walks the other way.', catches: ['Always counts from west to east'] },
    { name: 'The station is square 0 of the east', in: { squares: 4, streets: [[0, 3, 5], [2, 0, 3], [1, 2, 8]], east: [0, 1], station: 1, fireworks: 2 }, breaks: 'Taking “found at place 0 of the list” for “not found”. Square 0 is the first one in this list.', catches: ['Always counts from west to east'] },
    { name: 'Far away from both', in: { squares: 6, streets: [[0, 1, 50], [2, 3, 9], [4, 5, 60], [1, 2, 30]], east: [3, 5], station: 0, fireworks: 5 }, breaks: 'Counting only what reaches the fireworks itself, or what can be reached from the station. All streets over the river count.', catches: ['Counts only streets into the fireworks', 'Counts only streets out of the station'] },
    { name: 'Two streets side by side', in: { squares: 3, streets: [[0, 2, 7], [0, 2, 5], [2, 1, 9]], east: [2], station: 0, fireworks: 2 }, breaks: 'Keeping one number for each pair of squares. Both streets bring people over.', catches: ['Knows only one street between two squares', 'Takes off what leads back'] },
    { name: 'More comes back than goes', in: { squares: 4, streets: [[1, 0, 4], [0, 3, 80], [2, 1, 30], [3, 2, 6]], east: [0, 2], station: 3, fireworks: 0 }, breaks: 'Taking off the streets that lead back. They do not make the others narrower.', catches: ['Takes off what leads back', 'Counts both directions'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Counting both directions, or taking off what leads back. Here about 25,000 streets go each way.', catches: ['ask-every-square', 'Counts both directions', 'Takes off what leads back'] },
    { name: 'Largest size, nearly all in the east', size: 50000, make: (r, n) => crowded(r, n), breaks: 'Searching the list for each street. Most of it has to be read each time, and that makes billions of looks.', catches: ['ask-every-square'] },
    { name: 'Largest size, nobody in the west', size: 50000, make: (r, n) => ({ squares: n, streets: r.list(2 * n, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, 10000)] }), east: r.shuffle(upTo(n)), station: 0, fireworks: n - 1 }), want: () => -1, breaks: 'Returning a sum of 0 where nobody has to cross. All squares are on one bank.', catches: ['Forgets that both can be on one bank'] },
    { name: 'Largest sum', size: 50000, make: (r, n) => ({ squares: n, streets: r.list(2 * n, () => [2 * r.int(0, (n >> 1) - 1), 2 * r.int(0, (n >> 1) - 1) + 1, 10000]), east: r.shuffle(upTo(n >> 1).map((i) => 2 * i + 1)), station: 0, fireworks: 1 }), want: ({ streets }) => 10000 * streets.length, breaks: 'Counting only streets at the station or at the fireworks. Here every street crosses, and the sum is a whole billion.', catches: ['ask-every-square', 'Counts only streets into the fireworks', 'Counts only streets out of the station'] },
  ],
  random(r, n) {
    const squares = n ?? r.int(2, 7), count = n ? 2 * n : r.int(0, 9), bank = r.list(squares, () => r.int(0, 1)), names = r.shuffle(upTo(squares)), used = {}
    const streets = r.list(count, () => { const a = r.int(0, squares - 1); return [a, (a + r.int(1, squares - 1)) % squares, r.int(1, n ? 10000 : 20)] })
    // Small towns are drawn: two streets between the same two squares at most
    const few = n ? streets : streets.filter(([a, b]) => { const key = Math.min(a, b) * squares + Math.max(a, b); used[key] = (used[key] ?? 0) + 1; return used[key] < 3 })
    if (n || r.chance(0.8)) bank[names[0]] = 1 - bank[names[1]]
    return { squares, streets: few, east: r.shuffle(upTo(squares).filter((x) => bank[x])), station: names[0], fireworks: names[1] }
  },
  worst: (n) => ({ squares: n, streets: upTo(2 * n).map((i) => [i % n, (i + 1) % n, 1 + (i % 9)]), east: upTo(n >> 1), station: 0, fireworks: n - 1 }),

  approaches: [
    {
      id: 'ask-every-square',
      name: 'Go from square to square on the bank of the station',
      time: 'O(n · (n + m))', space: 'O(1)',
      cost: 'For each of the n squares the list `east` is searched, and for each one on the right bank all m streets are read. With 50,000 squares and 100,000 streets that makes 5 billion looks.',
      idea: [
        'Whether a square is in the east, a search through the list `east` tells you. First compare station and fireworks. If both are on the same bank, the answer is `-1`.',
        'Then take one square after the other. If it is on the bank of the station, read all streets and pick out those that begin there. Each one that ends on the other bank is added to the sum.',
      ],
      right: 'A street brings people over the river if it begins on the bank of the station and ends on the other one. It begins at exactly one square, so it is found once and not twice. Streets that lead back begin on the wrong bank and are never picked.',
      use: 'On paper, with a map of ten squares in front of you.',
      views: { town: TOWN },
      *steps({ squares, streets, east, station, fireworks }) {
        const draw = town(squares, streets, east), home = east.includes(station), where = (e) => (e ? 'east' : 'west'), found = []
        let sum = 0
        if (east.includes(fireworks) === home) { yield { at: 'same', say: `Station ${station} and fireworks ${fireworks} are both in the ${where(home)}. Nobody has to cross. Return -1.`, vars: {}, town: draw({ now: [station], good: [fireworks] }) }; return -1 }
        yield { at: 'begin', say: `The station ${station} is in the ${where(home)}, the fireworks ${fireworks} in the ${where(!home)}. So streets from ${where(home)} to ${where(!home)} count.`, vars: { sum }, town: draw({ pair: east.filter((x) => x !== station && x !== fireworks), now: [station], good: [fireworks] }) }
        for (let x = 0; x < squares; x++) {
          if (east.includes(x) !== home) continue
          const out = streets.filter((s) => s[0] === x), over = out.filter((s) => east.includes(s[1]) !== home), stay = out.filter((s) => !over.includes(s))
          for (const s of over) { sum += s[2]; found.push([s[0], s[1]]) }
          const text = over.length ? `${list(over.map((s) => `${s[2]} to ${s[1]}`))} ${over.length > 1 ? 'lead' : 'leads'} over the river. Sum ${sum}.` : out.length ? `its ${out.length > 1 ? `${out.length} streets stay` : 'street stays'} on this bank.` : 'no street begins here.'
          yield { at: over.length ? ['square', 'add'] : 'square', say: `Square ${x} is in the ${where(home)}: ${text}`, vars: { x, sum }, town: draw({ pair: east.filter((y) => y !== x), now: [x] }, { now: stay.map((s) => s.slice(0, 2)).filter(([a, b]) => !found.some(([c, d]) => a === c && b === d)), good: [...found] }) }
        }
        yield { at: 'end', say: `Every square on the bank of the station has had its turn. Return ${sum}.`, vars: { sum }, town: draw({ pair: east }, { good: found }) }
        return sum
      },
      code: {
        python: `
def people_across(squares, streets, east, station, fireworks):
    home = station in east
    if (fireworks in east) == home:
        return -1                              #@ same
    total = 0                                  #@ begin
    for x in range(squares):
        if (x in east) != home:
            continue
        for a, b, most in streets:             #@ square
            if a == x and (b in east) != home:
                total += most                  #@ add
    return total                               #@ end
`,
        js: `
function peopleAcross(squares, streets, east, station, fireworks) {
  const home = east.includes(station);
  if (east.includes(fireworks) === home) return -1;   //@ same
  let sum = 0;                                 //@ begin
  for (let x = 0; x < squares; x++) {
    if (east.includes(x) !== home) continue;
    for (const [a, b, most] of streets) {      //@ square
      if (a === x && east.includes(b) !== home) sum += most;   //@ add
    }
  }
  return sum;                                  //@ end
}
`,
        java: `
class Solution {
  static boolean isIn(int[] list, int x) {
    for (int y : list) if (y == x) return true;
    return false;
  }

  static int peopleAcross(int squares, int[][] streets, int[] east, int station,
                          int fireworks) {
    boolean home = isIn(east, station);
    if (isIn(east, fireworks) == home) return -1;   //@ same
    int sum = 0;                               //@ begin
    for (int x = 0; x < squares; x++) {
      if (isIn(east, x) != home) continue;
      for (int[] street : streets) {           //@ square
        if (street[0] == x && isIn(east, street[1]) != home) sum += street[2];   //@ add
      }
    }
    return sum;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool isIn(const vector<int>& list, int x) {
  return find(list.begin(), list.end(), x) != list.end();
}

int peopleAcross(int squares, const vector<vector<int>>& streets, const vector<int>& east,
                 int station, int fireworks) {
  bool home = isIn(east, station);
  if (isIn(east, fireworks) == home) return -1;   //@ same
  int sum = 0;                                 //@ begin
  for (int x = 0; x < squares; x++) {
    if (isIn(east, x) != home) continue;
    for (const auto& street : streets) {       //@ square
      if (street[0] == x && isIn(east, street[1]) != home) sum += street[2];   //@ add
    }
  }
  return sum;                                  //@ end
}
`,
      },
    },
    {
      id: 'mark-the-banks',
      name: 'Mark the banks once, then read the streets',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'The list `east` is read once, and then each of the m streets once. Every question about a bank is a single look into a table. For the largest town that makes about 250,000 looks.',
      idea: [
        'Make a table `isEast` with one entry for each square. At first all are `false`. Go through the list `east` once and set its squares to `true`.',
        'Look up station and fireworks. If they have the same entry, return `-1`.',
        'Now read the streets one by one. A street counts if its beginning has the same entry as the station and its end has not. Add up what these streets let through.',
      ],
      right: 'The table says the same as the list, only faster. Each street is looked at once, and the two comparisons ask for just what the task says: begin on the bank of the station, end on the other. By comparing with the station you need no separate rule for a station in the east.',
      use: 'Whenever you have to ask many times whether something is in a list. And this sum is a limit: whatever line you draw between start and goal, no more can flow than crosses it. The narrowest of these lines tells how much can flow at most.',
      views: { town: TOWN, marks: { type: 'row', label: 'isEast' } },
      *steps({ squares, streets, east, station, fireworks }) {
        const draw = town(squares, streets, east), isEast = upTo(squares).map((x) => east.includes(x)), home = isEast[station], found = [], where = (e) => (e ? 'east' : 'west')
        const marks = (tone = {}) => ({ cells: isEast.map((e) => (e ? 'yes' : '·')), tone })
        let sum = 0
        yield { at: 'mark', say: east.length ? `Go through the list once and mark ${list(east)} as east.` : 'The list is empty, so nobody is marked as east.', vars: {}, town: draw({ pair: east }), marks: marks({ pair: east }) }
        if (isEast[fireworks] === home) { yield { at: 'same', say: `Station ${station} and fireworks ${fireworks} are both in the ${where(home)}. Nobody has to cross. Return -1.`, vars: {}, town: draw({ now: [station], good: [fireworks] }), marks: marks({ now: [station, fireworks] }) }; return -1 }
        yield { at: 'begin', say: `The station ${station} is in the ${where(home)}, the fireworks ${fireworks} in the ${where(!home)}. Their entries differ, and the sum begins at 0.`, vars: { sum }, town: draw({ pair: east.filter((x) => x !== station && x !== fireworks), now: [station], good: [fireworks] }), marks: marks({ now: [station, fireworks] }) }
        for (const [a, b, most] of streets) {
          const over = isEast[a] === home && isEast[b] !== home, back = isEast[a] !== home && isEast[b] === home
          if (over) { sum += most; found.push([a, b]) }
          const good = found.filter(([x, y]) => over || x !== a || y !== b)
          yield { at: over ? ['look', 'add'] : 'look', say: over ? `From ${a} to ${b} leads over the river. Add ${most}, that makes ${sum}.` : back ? `From ${a} to ${b} leads back. It does not count.` : `${a} and ${b} are both in the ${where(isEast[a])}. This street does not cross.`, vars: { sum }, town: draw({ pair: east.filter((x) => x !== a && x !== b), now: [a, b] }, { [back ? 'bad' : 'now']: over ? [] : [[a, b]], good }), marks: marks({ now: [a, b] }) }
        }
        yield { at: 'end', say: `All streets have been read. At most ${sum} people a minute can cross. Return ${sum}.`, vars: { sum }, town: draw({ pair: east }, { good: found }), marks: marks() }
        return sum
      },
      code: {
        python: `
def people_across(squares, streets, east, station, fireworks):
    is_east = [False] * squares
    for x in east:
        is_east[x] = True                      #@ mark
    home = is_east[station]
    if is_east[fireworks] == home:
        return -1                              #@ same
    total = 0                                  #@ begin
    for a, b, most in streets:
        if is_east[a] == home and is_east[b] != home:   #@ look
            total += most                      #@ add
    return total                               #@ end
`,
        js: `
function peopleAcross(squares, streets, east, station, fireworks) {
  const isEast = Array(squares).fill(false);
  for (const x of east) isEast[x] = true;      //@ mark
  const home = isEast[station];
  if (isEast[fireworks] === home) return -1;   //@ same
  let sum = 0;                                 //@ begin
  for (const [a, b, most] of streets) {
    if (isEast[a] === home && isEast[b] !== home) {   //@ look
      sum += most;                             //@ add
    }
  }
  return sum;                                  //@ end
}
`,
        java: `
class Solution {
  static int peopleAcross(int squares, int[][] streets, int[] east, int station,
                          int fireworks) {
    boolean[] isEast = new boolean[squares];
    for (int x : east) isEast[x] = true;       //@ mark
    boolean home = isEast[station];
    if (isEast[fireworks] == home) return -1;   //@ same
    int sum = 0;                               //@ begin
    for (int[] street : streets) {
      int a = street[0], b = street[1];
      if (isEast[a] == home && isEast[b] != home) {   //@ look
        sum += street[2];                      //@ add
      }
    }
    return sum;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int peopleAcross(int squares, const vector<vector<int>>& streets, const vector<int>& east,
                 int station, int fireworks) {
  vector<bool> isEast(squares, false);
  for (int x : east) isEast[x] = true;         //@ mark
  bool home = isEast[station];
  if (isEast[fireworks] == home) return -1;    //@ same
  int sum = 0;                                 //@ begin
  for (const auto& street : streets) {
    int a = street[0], b = street[1];
    if (isEast[a] == home && isEast[b] != home) {   //@ look
      sum += street[2];                        //@ add
    }
  }
  return sum;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts both directions', js: sumWith({ rule: 'isEast[a] !== isEast[b]' }) },
    { name: 'Always counts from west to east', js: sumWith({ rule: '!isEast[a] && isEast[b]' }) },
    { name: 'Forgets that both can be on one bank', js: sumWith({ same: '' }) },
    { name: 'Takes off what leads back', js: sumWith({ end: 'for (const [a, b, most] of streets) if (isEast[a] !== home && isEast[b] === home) sum -= most;\n  return sum;' }) },
    { name: 'Counts only streets into the fireworks', js: sumWith({ rule: 'isEast[a] === home && b === fireworks' }) },
    { name: 'Counts only streets out of the station', js: sumWith({ rule: 'a === station && isEast[b] !== home' }) },
    { name: 'Knows only one street between two squares', js: sumWith({ list: '[...new Map(streets.map((s) => [s[0] * squares + s[1], s])).values()]' }) },
    { name: 'Says -1 when nothing crosses', js: sumWith({ end: 'return sum || -1;' }) },
  ],
  mistakes: [
    { title: 'Streets that lead back', text: 'A street from the fireworks side to the station side crosses the river too, but it takes nobody over. It is neither added nor taken off.', wrong: 'Counts both directions', shows: { squares: 2, streets: [[0, 1, 4], [1, 0, 6]], east: [1], station: 0, fireworks: 1 } },
    { title: 'Always from west to east', text: 'The list names the east bank, and so it is tempting to count only what leads there. But the station can lie in the east. Compare with the station, not with the list.', wrong: 'Always counts from west to east', shows: { squares: 3, streets: [[0, 1, 5], [2, 0, 3]], east: [0], station: 0, fireworks: 1 } },
    { title: 'Both on one bank', text: 'Then the sum says nothing about the crowd, because nobody has to cross. The task asks for -1. That is not the same as 0: a 0 means that the crowd has to cross and cannot.', wrong: 'Forgets that both can be on one bank', shows: { squares: 3, streets: [[0, 1, 5], [1, 2, 3]], east: [1], station: 0, fireworks: 2 } },
    { title: 'Only the streets at the fireworks', text: 'What counts is the river, not the last street. People cross it somewhere and walk on from there.', wrong: 'Counts only streets into the fireworks', shows: { squares: 3, streets: [[0, 1, 5], [1, 2, 8]], east: [1, 2], station: 0, fireworks: 2 } },
  ],
  questions: [
    { q: 'Do so many people really arrive?', a: 'Not always. There may be a narrower spot before or behind the river. The sum is an upper limit: more than that can never arrive.' },
    { q: 'How do I find the narrowest line?', a: 'Look for the largest flow. When nothing more fits through, mark all squares that the station can still reach. The line around them is full, and it is the narrowest of all. Both numbers are the same.' },
    { q: 'Do the squares on one bank have to hang together?', a: 'No. Any split into two sides will do, as long as the start is on one and the goal on the other. Also a wild one gives a correct limit, only often a large one.' },
    { q: 'Is a set as good as a table?', a: 'Yes. The squares are numbered from 0 without gaps, so a table is a little faster. If they had names, you would take a set.' },
  ],
  related: ['weakest-spot-of-a-network', 'how-much-flows-through', 'is-the-flow-allowed', 'links-that-hold-the-network-together'],
}

/** Nearly all squares are in the east, and the station too. So each look into the list takes long, and each square reads all streets. */
function crowded(r, n) {
  const west = Math.min(9, n >> 1), names = r.shuffle(upTo(n)), far = names.slice(0, west), east = names.slice(west)
  return { squares: n, streets: r.list(2 * n, (i) => (i % 2 ? [r.pick(east), r.pick(far), r.int(1, 10000)] : [names[i >> 1], names[((i >> 1) + 1) % n], r.int(1, 10000)])), east, station: east[0], fireworks: far[0] }
}
// The quick way with one thing changed, for the answers that are wrong
function sumWith({ same = 'if (isEast[fireworks] === home) return -1;', list: streets = 'streets', rule = 'isEast[a] === home && isEast[b] !== home', end = 'return sum;' }) {
  return `
function peopleAcross(squares, streets, east, station, fireworks) {
  const isEast = Array(squares).fill(false);
  for (const x of east) isEast[x] = true;
  const home = isEast[station];
  ${same}
  let sum = 0;
  for (const [a, b, most] of ${streets}) {
    if (${rule}) sum += most;
  }
  ${end}
}
`
}
