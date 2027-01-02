const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const cellsSaid = (k) => (k === 1 ? '1 cell' : `${k} cells`)
const where = ([r, c]) => `row ${r}, column ${c}`
const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const iceOf = (ice) => ice.map((row) => [...row].map((x) => x === '#'))
const listOf = (there) => there.flatMap((row, r) => row.flatMap((is, c) => (is ? [[r, c]] : [])))
const isBank = (there, c) => c === 0 || c === there[0].length - 1
// The cells that can be reached from `start` over ice
function reach(there, start) {
  const seen = there.map((row) => row.map(() => false)), way = start.filter(([r, c]) => there[r]?.[c])
  for (const [r, c] of way) seen[r][c] = true
  for (const [r, c] of way) for (const [dr, dc] of SIDES) if (there[r + dr]?.[c + dc] && !seen[r + dr][c + dc]) { seen[r + dr][c + dc] = true; way.push([r + dr, c + dc]) }
  return way
}
const heldOf = (there) => reach(there, range(0, there.length).flatMap((r) => [...new Set([0, there[0].length - 1])].map((c) => [r, c])))
const without = (all, some) => { const keys = new Set(some.map(String)); return all.filter((x) => !keys.has(String(x))) }
const river = (there, tone = {}) => ({ rows: there.map((row) => row.map((is) => (is ? '#' : ' '))), top: range(0, there[0].length), left: range(0, there.length), tone })
// Takes out all ice that no bank holds
function settled(rows) { const there = iceOf(rows), held = new Set(heldOf(there).map(String)); return rows.map((row, r) => [...row].map((_, c) => (held.has(`${r},${c}`) ? '#' : '.')).join('')) }
// The same for a large river, without a name for each cell
function settledFast(rows) {
  const there = iceOf(rows), cols = there[0].length, held = there.map(() => new Array(cols).fill(false)), way = []
  for (let r = 0; r < there.length; r++) for (const c of [0, cols - 1]) if (there[r][c] && !held[r][c]) { held[r][c] = true; way.push(r * cols + c) }
  for (let k = 0; k < way.length; k++) { const r = Math.floor(way[k] / cols), c = way[k] % cols; for (const [dr, dc] of SIDES) { const a = r + dr, b = c + dc; if (there[a]?.[b] && !held[a][b]) { held[a][b] = true; way.push(a * cols + b) } } }
  return held.map((row) => row.map((is) => (is ? '#' : '.')).join(''))
}
const sideFor = (n) => Math.max(6, Math.floor(Math.sqrt(2.5 * n)))
// One long strip of ice that winds through the river and touches a bank only at its very beginning. Short twigs hang from it.
function snake(r, n) {
  const side = sideFor(n), last = side - 2, cells = range(0, side).map(() => Array(side).fill('.')), twigs = []
  cells[0][0] = '#'
  for (let row = 0; row < side; row += 3) {
    for (let c = 1; c <= last; c++) cells[row][c] = '#'
    if (row + 1 < side) for (let c = 3; c <= side - 4; c += 2) { cells[row + 1][c] = '#'; twigs.push([row + 1, c]) }
    if (row + 3 < side) for (const d of [1, 2]) cells[row + d][row % 2 ? 1 : last] = '#'
  }
  return { ice: cells.map((row) => row.join('')), holes: [...r.shuffle(twigs).slice(0, n - 1), [0, 1]] }
}

// The way backwards once more, with one slip in it: what people hand in who know the idea and miss a detail
const slip = ({ was = 'there[at]', bank = 'c === 0 || c === cols - 1', near = '[at - wide, at - 1, at + 1, at + wide]', drift = 'Math.max(0, held() - before - 1)' }) => `
function driftedOff(ice, holes) {
  const cols = ice[0].length, wide = cols + 2, there = new Array((ice.length + 2) * wide).fill(false);
  ice.forEach((row, r) => { for (let c = 0; c < cols; c++) there[(r + 1) * wide + c + 1] = row[c] === '#'; });
  const cells = holes.map(([r, c]) => {
    const at = (r + 1) * wide + c + 1, hit = ${was};
    there[at] = false;
    return hit ? at : 0;
  });
  const top = there.map((_, at) => at), size = there.map(() => 1);
  const find = (x) => { while (top[x] !== x) x = top[x] = top[top[x]]; return x; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) { top[a] = b; size[b] += size[a]; } };
  const held = () => size[find(0)];
  const freeze = (at) => {
    const c = at % wide - 1;
    there[at] = true;
    for (const next of ${near}) if (there[next]) join(at, next);
    if (${bank}) join(at, 0);
  };
  there.forEach((is, at) => { if (is) freeze(at); });
  const answers = holes.map(() => 0);
  for (let k = holes.length - 1; k >= 0; k--) {
    if (!cells[k]) continue;
    const before = held();
    freeze(cells[k]);
    answers[k] = ${drift};
  }
  return answers;
}
`

export default {
  rank: 29024,
  title: 'Ice that drifts off after each hole',
  known: ['union-find', 'reverse processing'],
  also: ['bricks falling when hit', 'offline deletion', 'reverse union-find', 'cells that lose their support', 'dynamic connectivity in a grid'],
  level: 'hard',
  sections: ['matrices', 'graph-search'],
  parts: { 'offline-methods': 'offline-union-find' },
  tags: ['union-find', 'offline queries', 'matrix'],
  topics: ['dsu', 'graph-traversal'],
  about: 'People drill holes into the ice of a frozen river. After each one, how much ice has lost its hold at the banks and drifts away?',

  task: [
    'A frozen river is drawn from above as a map. `ice` lists its rows, with `#` for ice and `.` for open water. The left edge of the map is one bank and the right edge is the other. Ice in the first or the last column is frozen to its bank, and ice holds on to ice above, below, left and right of it. At the beginning all ice holds, directly or over other ice.',
    'Then holes are drilled, one after the other. `holes[k] = [row, column]`, both counted from 0, turns this cell into water. Ice that now has no way to any bank drifts off at once and is gone. A hole where there is no ice any more changes nothing.',
    'Return for each hole how many cells drift off because of it. The drilled cell itself does not count.',
  ],
  call: {
    name: 'driftedOff',
    takes: {
      ice: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 500, most: 6 },
      holes: { type: 'int[][]', label: 'Holes: [row, column]', min: 0, max: 499, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ ice, holes }) {
      const cols = ice[0].length
      if (!cols || cols > 500) return 'Ice: each row has 1 to 500 cells.'
      if (ice.some((row) => row.length !== cols)) return 'Ice: all rows need the same length.'
      if (ice.some((row) => /[^#.]/.test(row))) return 'Ice: use only # for ice and . for water.'
      if (holes.some((h) => h.length !== 2)) return 'Holes: each one needs a row and a column, such as [0, 2].'
      const far = holes.find(([r, c]) => r >= ice.length || c >= cols)
      if (far) return `Holes: there is no ${where(far)}. Both are counted from 0.`
      const held = settledFast(ice), loose = held.findIndex((row, r) => row !== ice[r])
      if (loose >= 0) return `Ice: in row ${loose} there is ice that no bank holds from the start.`
    },
  },
  examples: [
    { in: { ice: ['#.#.##', '..##..', '#.####', '#.#.#.'], holes: [[2, 3], [1, 4], [3, 2], [0, 5]] }, out: [5, 0, 0, 1], why: 'The cell in row 2, column 3 was the only hold of the five cells to the left of it and above it. They drift off. The next hole meets water, and at the third place the ice has gone already. The last hole sets one cell at the right bank adrift.' },
    { in: { ice: ['###'], holes: [[0, 1], [0, 0]] }, out: [0, 0], why: 'After the first hole each bank still holds one cell. The second hole takes away the cell at the left bank, and nothing hung on it.' },
  ],
  limits: [
    { is: 'A map of up to 500 by 500 cells', so: 'One search through all the ice visits 250,000 cells.' },
    { is: '1 to 100,000 holes', so: 'One search for each hole would be 25 billion visits.' },
  ],
  hints: [
    'After a hole you have to find out which ice has lost its hold. That is hard to see without walking over it. What happens if you put a cell of ice back instead?',
    'A cell that is put back joins up to four pieces of ice, and maybe a bank. Groups that know their size can do that in a few steps. Which group is the interesting one?',
    'So drill all holes first and then go through them from the last to the first. Compare the ice that holds before and after a cell is put back. And think of holes that found no ice.',
  ],
  asks: {
    views: { river: { type: 'grid', look: 'map', label: 'filled: ice. Banks on the left and right' }, answers: { type: 'row', label: 'cells that drift off at each hole' } },
    *steps({ ice, holes }) {
      const there = iceOf(ice), answers = []
      yield { say: `All ${listOf(there).length} cells of ice hold on to one of the two banks.`, river: river(there), answers: { cells: [] } }
      for (const [r, c] of holes.slice(0, 7)) {
        const was = there[r][c], k = answers.length
        there[r][c] = false
        const held = heldOf(there), lost = without(listOf(there), held)
        answers.push(lost.length)
        yield { say: `Hole ${k} at ${where([r, c])}. ${!was ? (ice[r][c] === '#' ? 'The ice here has gone already, so nothing happens.' : 'There is only water, so nothing happens.') : lost.length ? `${lost.length === 1 ? '1 cell has' : `${lost.length} cells have`} no way to a bank any more and ${lost.length === 1 ? 'drifts' : 'drift'} off.` : 'All other ice still holds.'}`, river: river(there, { now: [[r, c]], bad: lost }), answers: { cells: [...answers], tone: { now: [k] } } }
        for (const [a, b] of lost) there[a][b] = false
      }
    },
  },
  hidden: [
    { name: 'One cell, one hole', in: { ice: ['#'], holes: [[0, 0]] }, breaks: 'Counting the drilled cell. It is gone, but it has not drifted off.', },
    { name: 'The same place twice', in: { ice: ['####.'], holes: [[0, 1], [0, 1]] }, breaks: 'Letting the ice come back at the last hole of a place instead of the first. It was the first hole that found ice and set two cells adrift.', catches: ['Gives the ice to the last hole at a place'] },
    { name: 'A hole in open water', in: { ice: ['##.##', '#....'], holes: [[0, 0], [0, 2], [1, 3]] }, breaks: 'Freezing a cell that was water from the start. Backwards it builds a bridge that never existed.', catches: ['Freezes water that was never ice'] },
    { name: 'A hole where the ice has gone', in: { ice: ['###..', '..#..', '..#..'], holes: [[0, 1], [2, 2], [1, 2]] }, breaks: 'Taking away one for the drilled cell although it joins no bank. The answer is 0 and not −1.', catches: ['Gives −1 for ice that was gone already', 'Counts again what has drifted off before'] },
    { name: 'Only the right bank holds', in: { ice: ['.####', '.#...'], holes: [[1, 1], [0, 3]] }, breaks: 'Forgetting one of the two banks. All of this ice hangs on the right one.', catches: ['Knows only the left bank'] },
    { name: 'Corner to corner', in: { ice: ['##...', '.###.', '...##'], holes: [[1, 1], [0, 0]] }, breaks: 'Letting ice hold at a corner. Only the four sides count, so the cell in row 0, column 1 drifts off.', catches: ['Lets ice hold at its corners'] },
    { name: 'A single column', in: { ice: ['#', '#', '#'], holes: [[1, 0], [0, 0], [1, 0]] }, breaks: 'Treating first and last column as two different ones. Here each cell lies at both banks, and nothing ever drifts off.' },
    { name: 'Everything hangs on one cell', size: 2000, make: (r, n) => { const side = Math.max(3, Math.floor(Math.sqrt(n))); return { ice: range(0, side).map((row) => (row ? `.${'#'.repeat(side - 2)}.` : `${'#'.repeat(side - 1)}.`)), holes: [[0, 0]] } }, breaks: 'Counting wrongly when a large field goes at once. One hole at the bank sends off all the rest.', catches: ['Counts the drilled cell with those that drift'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching the whole river again after each hole.', catches: ['search-from-the-banks', 'search-round-the-hole'] },
    { name: 'Largest size, a long snake of ice', size: 100000, make: snake, want: ({ ice, holes }) => [...Array(holes.length - 1).fill(0), ice.join('').split('#').length - 1 - (holes.length - 1) - 2], breaks: 'Searching round each hole until a bank is found. The only hold is at the far end of the snake.', catches: ['search-from-the-banks', 'search-round-the-hole'] },
  ],
  random(r, size) {
    if (size) { const side = sideFor(size); return { ice: settledFast(range(0, side).map(() => range(0, side).map(() => (r.chance(0.72) ? '#' : '.')).join(''))), holes: r.list(size, () => [r.int(0, side - 1), r.int(0, side - 1)]) } }
    const rows = r.int(1, 5), cols = r.int(1, 6), ice = settled(range(0, rows).map(() => range(0, cols).map(() => (r.chance(0.75) ? '#' : '.')).join('')))
    return { ice, holes: r.list(r.int(1, 6), () => [r.int(0, rows - 1), r.int(0, cols - 1)]) }
  },
  worst: (n) => ({ ice: range(0, Math.max(1, Math.floor(n / 50))).map(() => '#'.repeat(50)), holes: range(0, n).map((i) => [Math.floor((i * 7) / 50) % Math.max(1, Math.floor(n / 50)), (i * 7) % 50]) }),

  approaches: [
    {
      id: 'search-from-the-banks',
      name: 'Search from both banks after each hole',
      time: 'O(h · r · c)', space: 'O(r · c)', growth: false,
      cost: 'Each of h holes walks over all ice that holds, up to r · c cells. With 100,000 holes and 250,000 cells that is 25 billion visits.',
      idea: [
        'Do what the river does. Turn the cell into water, then begin at all ice in the first and the last column and walk over neighbouring ice as far as you get.',
        'Whatever you do not reach has no hold. Count these cells and take them off the map before the next hole.',
      ],
      right: 'A cell holds exactly if there is a way over ice from it to a bank, and the same way leads from the bank to the cell. So the walk reaches all ice that holds and nothing else.',
      use: 'For a few holes, or as a check for the quick way.',
      views: { river: { type: 'grid', look: 'map', label: 'green: reached from a bank' }, answers: { type: 'row', label: 'answers' } },
      *steps({ ice, holes }) {
        const there = iceOf(ice), answers = []
        yield { at: 'begin', say: 'Draw the map, with a border of water round it, so that no step leads outside.', vars: {}, river: river(there), answers: { cells: [] } }
        for (const [r, c] of holes) {
          const k = answers.length, was = there[r][c]
          there[r][c] = false
          const held = heldOf(there), lost = without(listOf(there), held)
          answers.push(lost.length)
          yield { at: ['drill', 'search', 'count'], say: `Hole ${k} at ${where([r, c])}${was ? '' : ', where there is only water'}. From the banks you reach ${cellsSaid(held.length)}. ${lost.length ? `${cellsSaid(lost.length)} of ice ${lost.length === 1 ? 'is' : 'are'} left over and ${lost.length === 1 ? 'drifts' : 'drift'} off.` : 'That is all the ice there is.'}`, vars: { r, c }, river: river(there, { now: [[r, c]], good: held, bad: lost }), answers: { cells: [...answers], tone: { now: [k] } } }
          for (const [a, b] of lost) there[a][b] = false
        }
        yield { at: 'end', say: 'All holes are drilled. For each one the whole river was searched.', vars: {}, river: river(there), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def drifted_off(ice, holes):
    wide, answers = len(ice[0]) + 2, []               #@ begin
    there = [False] * wide                            #@ begin
    for row in ice:                                   #@ begin
        there += [False, *(cell == "#" for cell in row), False]  #@ begin
    there += [False] * wide                           #@ begin
    for r, c in holes:
        there[(r + 1) * wide + c + 1] = False         #@ drill
        held, way = [False] * len(there), []          #@ search
        for at in range(len(there)):                  #@ search
            if there[at] and at % wide in (1, wide - 2):  #@ search
                held[at] = True
                way.append(at)
        for at in way:                                #@ search
            for near in (at - wide, at - 1, at + 1, at + wide):
                if there[near] and not held[near]:
                    held[near] = True
                    way.append(near)
        answers.append(sum(there) - len(way))         #@ count
        there = held                                  #@ count
    return answers                                    #@ end
`,
        js: `
function driftedOff(ice, holes) {
  const cols = ice[0].length, wide = cols + 2;        //@ begin
  let there = new Array((ice.length + 2) * wide).fill(false);  //@ begin
  ice.forEach((row, r) => {                           //@ begin
    for (let c = 0; c < cols; c++) there[(r + 1) * wide + c + 1] = row[c] === '#';  //@ begin
  });
  return holes.map(([r, c]) => {                      //@ end
    there[(r + 1) * wide + c + 1] = false;            //@ drill
    const held = there.map(() => false), way = [];    //@ search
    let left = 0;                                     //@ search
    for (let at = 0; at < there.length; at++) {       //@ search
      if (!there[at]) continue;                       //@ search
      left++;
      if (at % wide === 1 || at % wide === cols) {
        held[at] = true;
        way.push(at);
      }
    }
    for (const at of way) {                           //@ search
      for (const near of [at - wide, at - 1, at + 1, at + wide]) {
        if (!there[near] || held[near]) continue;
        held[near] = true;
        way.push(near);
      }
    }
    there = held;                                     //@ count
    return left - way.length;                         //@ count
  });
}
`,
        java: `
class Solution {
  static int[] driftedOff(String[] ice, int[][] holes) {
    int cols = ice[0].length(), wide = cols + 2;      //@ begin
    boolean[] there = new boolean[(ice.length + 2) * wide];  //@ begin
    for (int r = 0; r < ice.length; r++) {            //@ begin
      for (int c = 0; c < cols; c++) {                //@ begin
        there[(r + 1) * wide + c + 1] = ice[r].charAt(c) == '#';  //@ begin
      }
    }
    int[] answers = new int[holes.length], sides = {-wide, -1, 1, wide};  //@ begin
    for (int k = 0; k < holes.length; k++) {
      there[(holes[k][0] + 1) * wide + holes[k][1] + 1] = false;  //@ drill
      boolean[] held = new boolean[there.length];     //@ search
      int[] way = new int[there.length];              //@ search
      int left = 0, size = 0;                         //@ search
      for (int at = 0; at < there.length; at++) {     //@ search
        if (!there[at]) continue;                     //@ search
        left++;
        if (at % wide == 1 || at % wide == cols) {
          held[at] = true;
          way[size++] = at;
        }
      }
      for (int i = 0; i < size; i++) {                //@ search
        for (int side : sides) {
          int near = way[i] + side;
          if (!there[near] || held[near]) continue;
          held[near] = true;
          way[size++] = near;
        }
      }
      answers[k] = left - size;                       //@ count
      there = held;                                   //@ count
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> driftedOff(const vector<string>& ice, const vector<vector<int>>& holes) {
  int cols = ice[0].size(), wide = cols + 2;          //@ begin
  vector<char> there((ice.size() + 2) * wide);        //@ begin
  for (int r = 0; r < (int)ice.size(); r++) {         //@ begin
    for (int c = 0; c < cols; c++) there[(r + 1) * wide + c + 1] = ice[r][c] == '#';  //@ begin
  }
  vector<int> answers;                                //@ begin
  for (const auto& hole : holes) {
    there[(hole[0] + 1) * wide + hole[1] + 1] = 0;    //@ drill
    vector<char> held(there.size());                  //@ search
    vector<int> way;                                  //@ search
    int left = 0;                                     //@ search
    for (int at = 0; at < (int)there.size(); at++) {  //@ search
      if (!there[at]) continue;                       //@ search
      left++;
      if (at % wide == 1 || at % wide == cols) {
        held[at] = 1;
        way.push_back(at);
      }
    }
    for (int i = 0; i < (int)way.size(); i++) {       //@ search
      int at = way[i];
      for (int near : {at - wide, at - 1, at + 1, at + wide}) {
        if (!there[near] || held[near]) continue;
        held[near] = 1;
        way.push_back(near);
      }
    }
    answers.push_back(left - way.size());             //@ count
    there = held;                                     //@ count
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'search-round-the-hole',
      name: 'Search only round the hole',
      time: 'O(h · r · c)', space: 'O(r · c)', growth: false,
      cost: 'Up to four searches for each hole. In a wide field of ice they soon meet a bank. In a long thin strip a search walks over up to all r · c cells, and with h such holes that is as slow as before.',
      idea: [
        'A hole can only loosen what hung on the drilled cell. So look at its neighbours only. From each of them walk over the ice until you meet a bank, and stop there at once.',
        'If the walk comes to an end without a bank, all cells it has visited drift off. Take them off the map, then no other walk sees them again.',
      ],
      right: 'If a cell loses its hold, its old way to the bank led through the hole. The part of this way before the hole ends at one of the four neighbours, so the cell is in the same piece as this neighbour and the walk from there finds it. A walk that meets a bank shows that its whole piece holds.',
      use: 'When holes come in one by one and are not known beforehand, and the ice is wide and dense.',
      views: { river: { type: 'grid', look: 'map', label: 'blue: visited, red: drifts off' }, answers: { type: 'row', label: 'answers' } },
      *steps({ ice, holes }) {
        const there = iceOf(ice), answers = [], sides = ['above', 'below', 'on the left', 'on the right']
        // The walk in the order of the code: the newest cell first, until a bank is met
        const walk = (start) => {
          const seen = new Set([String(start)]), stack = [start], cells = [start]
          while (stack.length) {
            const [r, c] = stack.pop()
            if (isBank(there, c)) return { cells, bank: true }
            for (const [dr, dc] of SIDES) { const next = [r + dr, c + dc]; if (there[next[0]]?.[next[1]] && !seen.has(String(next))) { seen.add(String(next)); stack.push(next); cells.push(next) } }
          }
          return { cells, bank: false }
        }
        yield { at: 'begin', say: 'Draw the map, with a border of water round it.', vars: {}, river: river(there), answers: { cells: [] } }
        for (const [r, c] of holes) {
          const k = answers.length
          if (!there[r][c]) {
            answers.push(0)
            yield { at: 'water', say: `Hole ${k} at ${where([r, c])}. There is no ice, so nothing can lose its hold.`, vars: { r, c }, river: river(there, { now: [[r, c]] }), answers: { cells: [...answers], tone: { now: [k] } } }
            continue
          }
          there[r][c] = false
          const met = [], fine = [], lost = []
          SIDES.forEach(([dr, dc], s) => {
            const start = [r + dr, c + dc]
            if (!there[start[0]]?.[start[1]]) return
            const { cells, bank } = walk(start)
            met.push(`${sides[s]} ${bank ? 'meets a bank' : `ends after ${cellsSaid(cells.length)}`}`)
            if (bank) fine.push(...cells)
            else { lost.push(...cells); for (const [a, b] of cells) there[a][b] = false }
          })
          const drawn = there.map((row) => [...row])
          for (const [a, b] of lost) drawn[a][b] = true
          answers.push(lost.length)
          yield { at: met.length ? ['drill', 'walk', ...(lost.length ? ['gone'] : [])] : 'drill', say: `Hole ${k} at ${where([r, c])}. ${met.length ? `The walk ${words(met)}. ${lost.length ? `${cellsSaid(lost.length)} drift${lost.length === 1 ? 's' : ''} off.` : 'Nothing drifts off.'}` : 'No neighbour is ice, so there is nothing to search.'}`, vars: { r, c }, river: river(drawn, { now: [[r, c]], bad: lost, pair: fine.filter((x, i) => fine.findIndex((y) => String(y) === String(x)) === i) }), answers: { cells: [...answers], tone: { now: [k] } } }
        }
        yield { at: 'end', say: 'All holes are drilled.', vars: {}, river: river(there), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def drifted_off(ice, holes):
    wide = len(ice[0]) + 2                            #@ begin
    there = [False] * wide                            #@ begin
    for row in ice:                                   #@ begin
        there += [False, *(cell == "#" for cell in row), False]  #@ begin
    there += [False] * wide                           #@ begin
    seen, turn, answers = [0] * len(there), 0, []     #@ begin

    def walk(start):
        stack, cells = [start], [start]
        seen[start] = turn
        while stack:
            at = stack.pop()
            if at % wide in (1, wide - 2):
                return []
            for near in (at - wide, at + wide, at - 1, at + 1):
                if there[near] and seen[near] != turn:
                    seen[near] = turn
                    stack.append(near)
                    cells.append(near)
        return cells

    for r, c in holes:
        hole, drifted = (r + 1) * wide + c + 1, 0
        if there[hole]:
            there[hole] = False                       #@ drill
            for near in (hole - wide, hole + wide, hole - 1, hole + 1):  #@ drill
                if there[near]:
                    turn += 1                         #@ walk
                    for at in walk(near):             #@ walk
                        there[at] = False             #@ gone
                        drifted += 1                  #@ gone
        answers.append(drifted)                       #@ water drill
    return answers                                    #@ end
`,
        js: `
function driftedOff(ice, holes) {
  const cols = ice[0].length, wide = cols + 2;        //@ begin
  const there = new Array((ice.length + 2) * wide).fill(false);  //@ begin
  ice.forEach((row, r) => {                           //@ begin
    for (let c = 0; c < cols; c++) there[(r + 1) * wide + c + 1] = row[c] === '#';  //@ begin
  });
  const seen = new Array(there.length).fill(0);       //@ begin
  let turn = 0;                                       //@ begin
  const walk = (start) => {
    const stack = [start], cells = [start];
    seen[start] = turn;
    while (stack.length) {
      const at = stack.pop();
      if (at % wide === 1 || at % wide === cols) return [];
      for (const near of [at - wide, at + wide, at - 1, at + 1]) {
        if (!there[near] || seen[near] === turn) continue;
        seen[near] = turn;
        stack.push(near);
        cells.push(near);
      }
    }
    return cells;
  };
  return holes.map(([r, c]) => {                      //@ end
    const hole = (r + 1) * wide + c + 1;
    let drifted = 0;
    if (!there[hole]) return 0;                       //@ water
    there[hole] = false;                              //@ drill
    for (const near of [hole - wide, hole + wide, hole - 1, hole + 1]) {  //@ drill
      if (!there[near]) continue;                     //@ drill
      turn++;                                         //@ walk
      for (const at of walk(near)) {                  //@ walk
        there[at] = false;                            //@ gone
        drifted++;                                    //@ gone
      }
    }
    return drifted;                                   //@ drill
  });
}
`,
        java: `
class Solution {
  static boolean[] there;
  static int[] seen, cells, stack, sides;
  static int wide;

  static int walk(int start, int turn) {
    int count = 0, open = 0;
    seen[start] = turn;
    cells[count++] = stack[open++] = start;
    while (open > 0) {
      int at = stack[--open];
      if (at % wide == 1 || at % wide == wide - 2) return 0;
      for (int side : sides) {
        int near = at + side;
        if (!there[near] || seen[near] == turn) continue;
        seen[near] = turn;
        cells[count++] = stack[open++] = near;
      }
    }
    return count;
  }

  static int[] driftedOff(String[] ice, int[][] holes) {
    int cols = ice[0].length(), turn = 0;             //@ begin
    wide = cols + 2;                                  //@ begin
    sides = new int[] {-wide, wide, -1, 1};           //@ begin
    there = new boolean[(ice.length + 2) * wide];     //@ begin
    for (int r = 0; r < ice.length; r++) {            //@ begin
      for (int c = 0; c < cols; c++) {                //@ begin
        there[(r + 1) * wide + c + 1] = ice[r].charAt(c) == '#';  //@ begin
      }
    }
    seen = new int[there.length];                     //@ begin
    cells = new int[there.length];                    //@ begin
    stack = new int[there.length];                    //@ begin
    int[] answers = new int[holes.length];            //@ begin
    for (int k = 0; k < holes.length; k++) {
      int hole = (holes[k][0] + 1) * wide + holes[k][1] + 1;
      if (!there[hole]) continue;                     //@ water
      there[hole] = false;                            //@ drill
      for (int side : sides) {                        //@ drill
        if (!there[hole + side]) continue;            //@ drill
        int count = walk(hole + side, ++turn);        //@ walk
        for (int i = 0; i < count; i++) there[cells[i]] = false;  //@ walk gone
        answers[k] += count;                          //@ walk
      }
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> driftedOff(const vector<string>& ice, const vector<vector<int>>& holes) {
  int cols = ice[0].size(), wide = cols + 2, turn = 0;  //@ begin
  vector<char> there((ice.size() + 2) * wide);        //@ begin
  for (int r = 0; r < (int)ice.size(); r++) {         //@ begin
    for (int c = 0; c < cols; c++) there[(r + 1) * wide + c + 1] = ice[r][c] == '#';  //@ begin
  }
  vector<int> seen(there.size()), answers, stack, cells;  //@ begin
  auto walk = [&](int start) {
    stack = cells = {start};
    seen[start] = turn;
    while (!stack.empty()) {
      int at = stack.back();
      stack.pop_back();
      if (at % wide == 1 || at % wide == cols) return false;
      for (int near : {at - wide, at + wide, at - 1, at + 1}) {
        if (!there[near] || seen[near] == turn) continue;
        seen[near] = turn;
        stack.push_back(near);
        cells.push_back(near);
      }
    }
    return true;
  };
  for (const auto& h : holes) {
    int hole = (h[0] + 1) * wide + h[1] + 1, drifted = 0;
    if (there[hole]) {
      there[hole] = 0;                                //@ drill
      for (int near : {hole - wide, hole + wide, hole - 1, hole + 1}) {  //@ drill
        if (!there[near]) continue;                   //@ drill
        turn++;                                       //@ walk
        if (!walk(near)) continue;                    //@ walk
        for (int at : cells) there[at] = 0;           //@ gone
        drifted += cells.size();                      //@ gone
      }
    }
    answers.push_back(drifted);                       //@ water drill
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'freeze-the-holes-again',
      name: 'Go backwards and freeze the holes again',
      time: 'O((r · c + h) log(r · c))', space: 'O(r · c)', growth: false,
      cost: 'Each cell is joined with at most four neighbours and a bank, once at the beginning or once when it freezes again. For 250,000 cells that is about a million joins with two or three steps each.',
      idea: [
        'Drill all holes first and remember for each one whether it found ice. Then join what is left into groups. Both banks together are one more member, so one group is the ice that holds.',
        'Now go through the holes from the last to the first and let each cell freeze again. It joins its neighbours, and if it lies at the edge it joins the bank.',
        'If the group of the banks grows from 7 to 11, one of the four new cells is the frozen one itself. The other three hold only because of it. So these three drifted off when it was drilled.',
      ],
      right: 'Going backwards, the map before freezing cell k is the river after hole k, and afterwards it is the river before it. What belongs to the banks in the second map but not in the first has lost its hold by this hole. Ice that had drifted off earlier is no trouble: it hangs on a cell that is still water, so it joins no bank yet.',
      use: 'When things are only taken away and the whole list is known. It does not matter how the ice is shaped.',
      views: { river: { type: 'grid', look: 'map', label: 'green: holds, blue: has no hold now' }, answers: { type: 'row', label: 'answers, filled from the back' } },
      *steps({ ice, holes }) {
        const there = iceOf(ice), answers = holes.map(() => null)
        const hit = holes.map(([r, c]) => { const was = there[r][c]; there[r][c] = false; return was })
        const draw = (tone = {}) => { const held = heldOf(there); return river(there, { good: held, pair: without(listOf(there), held), ...tone }) }
        const first = heldOf(there).length, loose = listOf(there).length - first
        yield { at: ['drill', 'freeze'], say: `Drill all ${holes.length === 1 ? 'of the one hole' : `${holes.length} holes`} at once and join the rest into groups. ${cellsSaid(first)} ${first === 1 ? 'holds' : 'hold'}${loose ? `, ${cellsSaid(loose)} ${loose === 1 ? 'does' : 'do'} not` : ' and nothing else is left'}.`.replace('Drill all of the one hole at once', 'Drill the one hole'), vars: {}, river: draw(), answers: { cells: [...answers] } }
        for (let k = holes.length - 1; k >= 0; k--) {
          const [r, c] = holes[k]
          if (!hit[k]) {
            answers[k] = 0
            yield { at: 'water', say: `Hole ${k} at ${where([r, c])} found no ice, so nothing freezes here. Answer 0.`, vars: { k }, river: draw({ now: [[r, c]] }), answers: { cells: [...answers], tone: { now: [k] } } }
            continue
          }
          const old = heldOf(there), before = old.length
          there[r][c] = true
          const held = heldOf(there), after = held.length, gain = without(held, [...old, [r, c]])
          answers[k] = Math.max(0, after - before - 1)
          yield { at: ['again', 'note'], say: `Hole ${k} at ${where([r, c])} freezes again. ${after === before ? `It reaches no bank, so the ice here had drifted off before. Still ${before}: answer 0.` : `The ice that holds grows from ${before} to ${after}. One of these cells is the hole itself: answer ${answers[k]}.`}`, vars: { k, before }, river: river(there, { good: old, bad: gain, pair: without(listOf(there), [...held, [r, c]]), now: [[r, c]] }), answers: { cells: [...answers], tone: { now: [k] } } }
        }
        yield { at: 'end', say: 'The river is whole again, and every answer stands at its place.', vars: {}, river: draw(), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def drifted_off(ice, holes):
    wide = len(ice[0]) + 2                            #@ drill
    there = [False] * wide                            #@ drill
    for row in ice:                                   #@ drill
        there += [False, *(cell == "#" for cell in row), False]  #@ drill
    there += [False] * wide                           #@ drill
    cells = []                                        #@ drill
    for r, c in holes:                                #@ drill
        at = (r + 1) * wide + c + 1                   #@ drill
        cells.append(at if there[at] else 0)          #@ drill
        there[at] = False                             #@ drill
    banks, top, size = 0, list(range(len(there))), [1] * len(there)

    def find(x):
        while top[x] != x:
            top[x] = x = top[top[x]]
        return x

    def freeze(at):
        groups = [at - wide, at - 1, at + 1, at + wide]
        groups = [near for near in groups if there[near]]
        if at % wide in (1, wide - 2):
            groups.append(banks)
        for near in groups:
            a, b = find(at), find(near)
            if a != b:
                if size[a] > size[b]:
                    a, b = b, a
                top[a] = b
                size[b] += size[a]

    for at in range(len(there)):                      #@ freeze
        if there[at]:                                 #@ freeze
            freeze(at)                                #@ freeze
    answers = [0] * len(holes)
    for k in range(len(holes) - 1, -1, -1):
        if cells[k] == 0:
            continue                                  #@ water
        before = size[find(banks)]                    #@ again
        there[cells[k]] = True                        #@ again
        freeze(cells[k])                              #@ again
        answers[k] = max(0, size[find(banks)] - before - 1)  #@ note
    return answers                                    #@ end
`,
        js: `
function driftedOff(ice, holes) {
  const cols = ice[0].length, wide = cols + 2, banks = 0;  //@ drill
  const there = new Array((ice.length + 2) * wide).fill(false);  //@ drill
  ice.forEach((row, r) => {                           //@ drill
    for (let c = 0; c < cols; c++) there[(r + 1) * wide + c + 1] = row[c] === '#';  //@ drill
  });
  const cells = holes.map(([r, c]) => {               //@ drill
    const at = (r + 1) * wide + c + 1, hit = there[at];  //@ drill
    there[at] = false;                                //@ drill
    return hit ? at : 0;                              //@ drill
  });
  const top = there.map((_, at) => at), size = there.map(() => 1);
  const find = (x) => {
    while (top[x] !== x) x = top[x] = top[top[x]];
    return x;
  };
  const join = (x, y) => {
    let a = find(x), b = find(y);
    if (a === b) return;
    if (size[a] > size[b]) [a, b] = [b, a];
    top[a] = b;
    size[b] += size[a];
  };
  const freeze = (at) => {
    for (const near of [at - wide, at - 1, at + 1, at + wide]) {
      if (there[near]) join(at, near);
    }
    if (at % wide === 1 || at % wide === cols) join(at, banks);
  };
  there.forEach((is, at) => {                         //@ freeze
    if (is) freeze(at);                               //@ freeze
  });
  const answers = new Array(holes.length).fill(0);
  for (let k = holes.length - 1; k >= 0; k--) {
    if (cells[k] === 0) continue;                     //@ water
    const before = size[find(banks)];                 //@ again
    there[cells[k]] = true;                           //@ again
    freeze(cells[k]);                                 //@ again
    answers[k] = Math.max(0, size[find(banks)] - before - 1);  //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static final int BANKS = 0;
  static boolean[] there;
  static int[] top, size;
  static int wide;

  static int find(int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  }

  static void join(int x, int y) {
    int a = find(x), b = find(y);
    if (a == b) return;
    int small = size[a] > size[b] ? b : a, large = a + b - small;
    top[small] = large;
    size[large] += size[small];
  }

  static void freeze(int at) {
    for (int near : new int[] {at - wide, at - 1, at + 1, at + wide}) {
      if (there[near]) join(at, near);
    }
    if (at % wide == 1 || at % wide == wide - 2) join(at, BANKS);
  }

  static int[] driftedOff(String[] ice, int[][] holes) {
    int cols = ice[0].length();                       //@ drill
    wide = cols + 2;                                  //@ drill
    there = new boolean[(ice.length + 2) * wide];     //@ drill
    for (int r = 0; r < ice.length; r++) {            //@ drill
      for (int c = 0; c < cols; c++) {                //@ drill
        there[(r + 1) * wide + c + 1] = ice[r].charAt(c) == '#';  //@ drill
      }
    }
    int[] cells = new int[holes.length], answers = new int[holes.length];  //@ drill
    for (int k = 0; k < holes.length; k++) {          //@ drill
      int at = (holes[k][0] + 1) * wide + holes[k][1] + 1;  //@ drill
      cells[k] = there[at] ? at : 0;                  //@ drill
      there[at] = false;                              //@ drill
    }
    top = new int[there.length];
    size = new int[there.length];
    for (int at = 0; at < there.length; at++) {
      top[at] = at;
      size[at] = 1;
    }
    for (int at = 0; at < there.length; at++) if (there[at]) freeze(at);  //@ freeze
    for (int k = holes.length - 1; k >= 0; k--) {
      if (cells[k] == 0) continue;                    //@ water
      int before = size[find(BANKS)];                 //@ again
      there[cells[k]] = true;                         //@ again
      freeze(cells[k]);                               //@ again
      answers[k] = Math.max(0, size[find(BANKS)] - before - 1);  //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<int> driftedOff(const vector<string>& ice, const vector<vector<int>>& holes) {
  int cols = ice[0].size(), wide = cols + 2, banks = 0;  //@ drill
  vector<char> there((ice.size() + 2) * wide);        //@ drill
  for (int r = 0; r < (int)ice.size(); r++) {         //@ drill
    for (int c = 0; c < cols; c++) there[(r + 1) * wide + c + 1] = ice[r][c] == '#';  //@ drill
  }
  vector<int> cells, answers(holes.size());           //@ drill
  for (const auto& hole : holes) {                    //@ drill
    int at = (hole[0] + 1) * wide + hole[1] + 1;      //@ drill
    cells.push_back(there[at] ? at : 0);              //@ drill
    there[at] = 0;                                    //@ drill
  }
  vector<int> top(there.size()), size(there.size(), 1);
  iota(top.begin(), top.end(), 0);
  auto find = [&](int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  };
  auto join = [&](int x, int y) {
    int a = find(x), b = find(y);
    if (a == b) return;
    if (size[a] > size[b]) swap(a, b);
    top[a] = b;
    size[b] += size[a];
  };
  auto freeze = [&](int at) {
    for (int near : {at - wide, at - 1, at + 1, at + wide}) {
      if (there[near]) join(at, near);
    }
    if (at % wide == 1 || at % wide == cols) join(at, banks);
  };
  for (int at = 0; at < (int)there.size(); at++) if (there[at]) freeze(at);  //@ freeze
  for (int k = (int)holes.size() - 1; k >= 0; k--) {
    if (cells[k] == 0) continue;                      //@ water
    int before = size[find(banks)];                   //@ again
    there[cells[k]] = 1;                              //@ again
    freeze(cells[k]);                                 //@ again
    answers[k] = max(0, size[find(banks)] - before - 1);  //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts the drilled cell with those that drift', js: slip({ drift: 'held() - before > 1 ? held() - before : 0' }) },
    {
      name: 'Counts again what has drifted off before',
      js: `
function driftedOff(ice, holes) {
  const there = ice.map((row) => [...row].map((x) => x === '#')), cols = there[0].length;
  return holes.map(([r, c]) => {
    there[r][c] = false;
    const held = there.map((row) => row.map(() => false)), way = [];
    const visit = (a, b) => { if (there[a]?.[b] && !held[a][b]) { held[a][b] = true; way.push([a, b]); } };
    there.forEach((_, a) => { visit(a, 0); visit(a, cols - 1); });
    for (const [a, b] of way) { visit(a - 1, b); visit(a + 1, b); visit(a, b - 1); visit(a, b + 1); }
    return there.flat().filter(Boolean).length - way.length;
  });
}
`,
    },
    { name: 'Gives −1 for ice that was gone already', js: slip({ drift: 'held() - before - 1' }) },
    { name: 'Freezes water that was never ice', js: slip({ was: 'true' }) },
    { name: 'Gives the ice to the last hole at a place', js: slip({ was: "ice[r][c] === '#'" }) },
    { name: 'Knows only the left bank', js: slip({ bank: 'c === 0' }) },
    { name: 'Lets ice hold at its corners', js: slip({ near: '[at - wide - 1, at - wide, at - wide + 1, at - 1, at + 1, at + wide - 1, at + wide, at + wide + 1]' }) },
  ],
  mistakes: [
    { title: 'The drilled cell is not drifting', text: 'When a cell freezes again, it belongs to the ice that holds as well. So take one away from the growth. But if the cell joins no bank, the group does not grow at all, and then there is nothing to take away.', wrong: 'Gives −1 for ice that was gone already', shows: { ice: ['##.', '.#.'], holes: [[0, 0], [1, 1]] } },
    { title: 'Freezing what was water', text: 'Some holes find no ice, because there was never any or because an earlier hole was at the same place. Note this on the way forwards. On the way back such a hole changes nothing.', wrong: 'Freezes water that was never ice', shows: { ice: ['##.#'], holes: [[0, 0], [0, 2]] } },
    { title: 'Which hole gets the ice back', text: 'If a place is drilled twice, only the first hole found ice. So the check has to look at the map as it is at this moment, and not at the map from the beginning.', wrong: 'Gives the ice to the last hole at a place', shows: { ice: ['###.'], holes: [[0, 0], [0, 0]] } },
    { title: 'Only one bank', text: 'Both edges hold the ice. Join the cells of the first and of the last column with the same extra member. Then one look at one group is enough.', wrong: 'Knows only the left bank', shows: { ice: ['.###'], holes: [[0, 2]] } },
  ],
  questions: [
    { q: 'How do I notice ice that drifted off earlier when I go backwards?', a: 'You need not notice it. Take a cell that was set adrift by hole 3 and drilled by hole 8. Backwards it freezes at hole 8 and joins its old neighbours, but no bank, so the answer is 0. Only when hole 3 freezes does the whole piece join the bank, and it is counted there.' },
    { q: 'Why not remove cells from the groups instead?', a: 'Groups with parents can join quickly, but they cannot tell what falls apart when a member leaves. Going backwards turns each removal into a join, and that is the whole trick.' },
    { q: 'What if the holes come in one at a time?', a: 'Then the last hole is not known and you cannot begin there. Search round the hole. To be safe against long thin strips, run the searches from all neighbours in turn, one step each, and stop as soon as only one is left. This helps often, though not always.' },
    { q: 'Why a border of water round the map?', a: 'With it each cell has four neighbours, and no check for the edge is needed. It also leaves place 0 free, which is never ice. So place 0 can stand for the two banks.' },
    { q: 'Can I find out which cells drift off, and not only how many?', a: 'Yes. Whenever a cell joins the banks, walk through the group that came along and write the number of the hole on each of its cells. Every cell comes to the banks once, so this takes only r · c steps more in all.' },
  ],
  related: ['groups-while-links-are-cut', 'islands-while-the-water-rises', 'largest-rest-after-each-removal', 'groups-with-an-undo-key'],
}
