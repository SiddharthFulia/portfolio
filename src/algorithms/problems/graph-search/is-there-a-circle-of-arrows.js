const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (xs) => xs.map((_, i) => i)
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const once = (xs) => [...new Set(xs)]

export default {
  rank: 87,
  title: 'Is there a circle of arrows',
  known: ['cycle in a directed graph', 'circular reference'],
  also: ['directed cycle detection', 'white grey black colouring', 'deadlock detection'],
  level: 'medium',
  sections: ['advanced-graphs'],
  tags: ['cycle finding', 'depth-first search', 'topological order', 'graph'],
  topics: ['graph-traversal', 'topological-sort', 'graphs'],
  about: 'The cells of a spreadsheet use each other. Does any cell need its own value, over however many steps?',

  task: [
    'A spreadsheet has `n` cells with formulas, numbered from 0 to `n - 1`. An entry `[a, b]` in the list `uses` says that the formula in cell `a` needs the value of cell `b`.',
    'If you go from a cell to one that it needs, from there to the next, and so on, and come back to the cell where you began, these cells form a circle. None of them can ever get a value. Return `true` if there is a circle anywhere in the sheet, else `false`. A cell that uses itself is a circle too.',
  ],
  call: {
    name: 'hasCircle',
    takes: {
      n: { type: 'int', label: 'Cells', min: 1, max: 50000, most: 8 },
      uses: { type: 'int[][]', label: 'Who uses whom', min: 0, max: 49999, least: 0, upTo: 50000, most: 10 },
    },
    gives: 'bool',
    valid({ n, uses }) {
      if (uses.some((u) => u.length !== 2)) return 'Each entry needs two cells, such as [0, 3].'
      const far = uses.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no cell ${far}. With ${n} cells the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 6, uses: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [4, 5], [5, 2]] }, out: true, why: '2 needs 4, 4 needs 5, and 5 needs 2 again.' },
    { in: { n: 4, uses: [[0, 1], [0, 2], [1, 3], [2, 3]] }, out: false, why: 'Two ways lead from 0 to 3, but no arrow leads back. 3 comes first, then 1 and 2, and 0 at the end.' },
    { in: { n: 2, uses: [[0, 1], [1, 1]] }, out: true, why: 'Cell 1 uses itself, and that alone is a circle.' },
  ],
  limits: [
    { is: '1 to 50,000 cells', so: 'The cells may form one long chain. A search that starts again at every cell would take more than a billion steps then.' },
    { is: '0 to 50,000 entries in `uses`', so: 'So few arrows can be followed one by one. Nothing has to be clever, only nothing may be done twice.' },
    { is: 'The sheet may fall into several parts', so: 'A circle can sit where no arrow from cell 0 ever leads. Every cell has to be a possible start.', met: ({ n, uses }) => new Set(uses.flat()).size < n },
  ],
  hints: [
    'You follow the arrows and come to a cell for the second time. When does this mean a circle, and when is it only a second way to the same cell?',
    'It depends on whether you are still under way from that cell. So a single mark for “seen” is too little. What are the three states a cell can be in?',
    'Or look at it from the other side: some cells need nothing and can be worked out at once. Which ones are possible after them, and what is left at the end?',
  ],
  asks: {
    views: { sheet: { type: 'graph', label: 'an arrow leads to a cell that is needed', directed: true } },
    *steps({ n, uses }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, sheet: { nodes: nodesOf(n), edges: uses, tone, paths } })
      yield draw('A sheet with 6 cells. Each arrow leads from a cell to one whose value it needs.')
      yield draw('0 needs 1 and 2. So both have to be worked out before 0.', { now: [0], pair: [1, 2] }, { pair: [[0, 1], [0, 2]] })
      yield draw('Two ways lead from 0 to 3. That is no circle: 3 is needed twice, but needs nothing itself.', { bad: [0, 1, 2, 3] }, { bad: [[0, 1], [1, 3], [0, 2], [2, 3]] })
      yield draw('Follow the arrows from 2: to 4, to 5, and back to 2.', { now: [2, 4, 5] }, { now: [[2, 4], [4, 5], [5, 2]] })
      yield draw('This is a circle. 2 would need its own value to be worked out.', { good: [2, 4, 5] }, { good: [[2, 4], [4, 5], [5, 2]] })
      yield draw('One circle is enough, wherever it is. The answer is true.', { good: [2, 4, 5] }, { good: [[2, 4], [4, 5], [5, 2]] })
    },
  },
  cases: [
    { name: 'One cell', in: { n: 1, uses: [] } },
    { name: 'One cell that uses itself', in: { n: 1, uses: [[0, 0]] } },
    { name: 'Nobody uses anybody', in: { n: 5, uses: [] } },
    { name: 'Two cells use each other', in: { n: 3, uses: [[2, 1], [1, 2]] } },
    { name: 'A chain against the numbers', in: { n: 5, uses: [[4, 3], [3, 2], [2, 1], [1, 0]] } },
    { name: 'A circle far from cell 0', in: { n: 7, uses: [[0, 1], [1, 2], [3, 4], [4, 5], [5, 6], [6, 3]] } },
    { name: 'Cell 0 stands before the circle', in: { n: 5, uses: [[0, 1], [1, 2], [2, 3], [3, 1], [3, 4]] } },
    { name: 'A short cut, no circle', in: { n: 5, uses: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [1, 3]] } },
    { name: 'One arrow the other way round', in: { n: 4, uses: [[0, 1], [1, 2], [2, 3], [0, 3]] } },
    { name: 'A circle through all cells', in: { n: 6, uses: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] } },
  ],
  large: [2000, 50000],
  random(r, n) {
    if (n) { const mix = r.shuffle(nodesOf(n)); return { n, uses: r.list(n, () => { const a = r.int(0, n - 2); return [mix[a], mix[r.int(a + 1, Math.min(n - 1, a + 50))]] }) } }
    n = r.int(2, 7)
    const mix = r.shuffle(nodesOf(n)), uses = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (uses.length < 8 && r.chance(0.4)) uses.push([mix[a], mix[b]])
    if (r.chance(0.55)) uses.push([r.int(0, n - 1), r.int(0, n - 1)])
    return { n, uses: r.shuffle(uses) }
  },
  worst: (n) => ({ n, uses: Array.from({ length: n }, (_, i) => (i < n - 1 ? [i, i + 1] : [0, n - 1])) }),

  approaches: [
    {
      id: 'search-from-every-cell',
      name: 'Try to come back to each cell',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'With m arrows: n searches, one from each cell. In a long chain the search from the first cell passes all the others, the next one all but one, and so on.',
      idea: [
        'Take the question literally. Choose a cell, follow all arrows from it, and see whether one of them leads back to it.',
        'For this, a search visits everything that the start needs, directly or over other cells. A mark keeps it from visiting a cell twice. If an arrow points at the start, there is a circle. If not, do the same with the next cell as the start.',
      ],
      right: 'If a circle exists, it goes through some cell, and the search from this cell follows the circle until its last arrow points at the start. If there is none, no search ever comes back. As every cell is the start once, no circle can be missed.',
      use: 'For small sheets, or when you have to say for one given cell whether it lies on a circle: that is a single search.',
      views: { sheet: { type: 'graph', label: 'cells and what they need', directed: true }, waiting: { type: 'stack', label: 'found, still to look at' } },
      *steps({ n, uses }) {
        const needs = nodesOf(n).map(() => []), nodes = nodesOf(n)
        for (const [a, b] of uses) needs[a].push(b)
        const draw = (at, say, tone = {}, paths = {}, waiting = [], start) => ({ at, say, vars: start === undefined ? {} : { start }, sheet: { nodes, edges: uses, tone, paths }, waiting: { cells: waiting, tone: { pair: places(waiting) } } })
        yield draw('begin', 'Write down for each cell which others it needs.')
        for (const start of nodes) {
          const seen = new Set(), waiting = [start]
          yield draw('start', `Start at ${start}. Does any way lead back to it?`, { now: [start] }, {}, waiting, start)
          while (waiting.length) {
            const cell = waiting.pop()
            if (needs[cell].includes(start)) {
              yield draw('back', cell === start ? `${start} needs itself. That is a circle, so the answer is true.` : `${cell} needs ${start}, and there you began. That is a circle, so the answer is true.`, { good: once([start, cell]), pair: waiting }, { good: [[cell, start]] }, waiting, start)
              return true
            }
            const fresh = once(needs[cell]).filter((x) => !seen.has(x))
            for (const other of fresh) { seen.add(other); waiting.push(other) }
            yield draw(fresh.length ? ['visit', 'fresh'] : 'visit', fresh.length ? `${cell} needs ${list(once(needs[cell]))}. ${fresh.length < once(needs[cell]).length ? `Only ${list(fresh)} ${fresh.length === 1 ? 'is' : 'are'}` : fresh.length === 1 ? 'This one is' : fresh.length === 2 ? 'Both are' : 'All of them are'} new, so look there next.` : needs[cell].length ? `${cell} needs ${list(once(needs[cell]))}, which ${once(needs[cell]).length === 1 ? 'was' : 'were'} found before.` : `${cell} needs nothing. Here the way ends.`, { kept: [...seen], pair: waiting, now: [start, cell] }, { now: fresh.map((x) => [cell, x]) }, waiting, start)
          }
        }
        yield draw('end', 'No start was ever reached again. There is no circle, so the answer is false.')
        return false
      },
      code: {
        python: `
def has_circle(n, uses):
    needs = [[] for _ in range(n)]             #@ begin
    for a, b in uses:                          #@ begin
        needs[a].append(b)                     #@ begin

    for start in range(n):
        seen = [False] * n                     #@ start
        waiting = [start]                      #@ start
        while waiting:
            cell = waiting.pop()               #@ visit
            for other in needs[cell]:          #@ visit
                if other == start:             #@ back
                    return True                #@ back
                if not seen[other]:            #@ visit
                    seen[other] = True         #@ fresh
                    waiting.append(other)      #@ fresh

    return False                               #@ end
`,
        js: `
function hasCircle(n, uses) {
  const needs = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of uses) needs[a].push(b); //@ begin

  for (let start = 0; start < n; start++) {
    const seen = Array(n).fill(false);         //@ start
    const waiting = [start];                   //@ start
    while (waiting.length > 0) {
      const cell = waiting.pop();              //@ visit
      for (const other of needs[cell]) {       //@ visit
        if (other === start) return true;      //@ back
        if (!seen[other]) {                    //@ visit
          seen[other] = true;                  //@ fresh
          waiting.push(other);                 //@ fresh
        }
      }
    }
  }

  return false;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasCircle(int n, int[][] uses) {
    List<List<Integer>> needs = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) needs.add(new ArrayList<>());   //@ begin
    for (int[] pair : uses) needs.get(pair[0]).add(pair[1]);   //@ begin

    for (int start = 0; start < n; start++) {
      boolean[] seen = new boolean[n];         //@ start
      Deque<Integer> waiting = new ArrayDeque<>();   //@ start
      waiting.push(start);                     //@ start
      while (!waiting.isEmpty()) {
        int cell = waiting.pop();              //@ visit
        for (int other : needs.get(cell)) {    //@ visit
          if (other == start) return true;     //@ back
          if (!seen[other]) {                  //@ visit
            seen[other] = true;                //@ fresh
            waiting.push(other);               //@ fresh
          }
        }
      }
    }

    return false;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasCircle(int n, const vector<vector<int>>& uses) {
  vector<vector<int>> needs(n);                //@ begin
  for (const auto& pair : uses) needs[pair[0]].push_back(pair[1]);   //@ begin

  for (int start = 0; start < n; start++) {
    vector<bool> seen(n, false);               //@ start
    vector<int> waiting{start};                //@ start
    while (!waiting.empty()) {
      int cell = waiting.back();               //@ visit
      waiting.pop_back();                      //@ visit
      for (int other : needs[cell]) {          //@ visit
        if (other == start) return true;       //@ back
        if (!seen[other]) {                    //@ visit
          seen[other] = true;                  //@ fresh
          waiting.push_back(other);            //@ fresh
        }
      }
    }
  }

  return false;                                //@ end
}
`,
      },
    },
    {
      id: 'work-out-what-is-possible',
      name: 'Work out every cell that is possible',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each cell gets its value at most once. Each of the m arrows is counted at the start and ticked off when the needed value is there.',
      idea: [
        'Behave like the spreadsheet itself. A cell that needs nothing can be worked out at once. That may complete the last missing value of another cell, which is then possible too.',
        'Count for each cell how many values are missing. When a value is ready, lower the count of all cells that use it, and whoever comes to 0 is the next in line. If at the end every cell has a value, there is no circle.',
      ],
      right: 'A cell on a circle would have to be ready before itself, so it never gets a value, and neither does anything that depends on it. The other way round: if cells are left over, each of them still misses a value that is left over too. Go from one to the next, and as there are only so many, you must come to one of them twice. That is a circle.',
      use: 'Often the easiest to get right, without recursion. In passing it also gives you an order in which the cells can be worked out.',
      views: { sheet: { type: 'graph', label: 'cells and what they need', directed: true }, missing: { type: 'row', label: 'for each cell: how many values are missing' }, ready: { type: 'stack', label: 'can be worked out now' } },
      *steps({ n, uses }) {
        const usedBy = nodesOf(n).map(() => []), missing = Array(n).fill(0), nodes = nodesOf(n), ticked = [], done = []
        for (const [a, b] of uses) { usedBy[b].push(a); missing[a]++ }
        const ready = nodes.filter((i) => !missing[i])
        const draw = (at, say, tone = {}, paths = {}) => {
          const all = { good: done, pair: ready, ...tone }
          return { at, say, vars: { done: done.length }, sheet: { nodes, edges: uses, tone: all, paths: { gone: ticked, ...paths } }, missing: { cells: missing, tone: all }, ready: { cells: ready, tone: { pair: places(ready) } } }
        }
        yield { ...draw('count', 'Count the arrows that leave each cell. So many values are missing before it can be worked out.', { pair: [] }), ready: { cells: [] } }
        yield draw('first', ready.length ? `${list(ready)} ${ready.length === 1 ? 'needs' : 'need'} nothing, so ${ready.length === 1 ? 'it is' : 'they are'} possible at once.` : 'Every cell needs another one, so there is nowhere to begin.')
        while (ready.length) {
          const cell = ready.pop()
          done.push(cell)
          yield draw('take', `Work out ${cell}. ${usedBy[cell].length ? `Its value is needed by ${list(once(usedBy[cell]))}.` : 'Nobody needs its value.'}`, { now: [cell] })
          for (const user of usedBy[cell]) {
            missing[user]--
            ticked.push([user, cell])
            if (!missing[user]) ready.push(user)
            yield draw(missing[user] ? 'tick' : ['tick', 'free'], missing[user] ? `Tick off the arrow from ${user} to ${cell}. ${user} still misses ${missing[user] === 1 ? 'one value' : `${missing[user]} values`}.` : `Tick off the arrow from ${user} to ${cell}. ${user} misses nothing any more, so it is possible now.`, { now: [user] }, { now: [[user, cell]] })
          }
        }
        const left = nodes.filter((i) => missing[i])
        yield draw('end', left.length ? `${left.length === 1 ? `${left[0]} is left and waits for itself` : `${list(left)} are left, and each waits for another one of them`}. So there is a circle: true.` : `All ${n} cells have a value. There is no circle: false.`, { bad: left })
        return left.length > 0
      },
      code: {
        python: `
def has_circle(n, uses):
    used_by = [[] for _ in range(n)]           #@ count
    missing = [0] * n                          #@ count
    for a, b in uses:                          #@ count
        used_by[b].append(a)                   #@ count
        missing[a] += 1                        #@ count

    ready = [cell for cell in range(n) if missing[cell] == 0]   #@ first
    done = 0                                   #@ first
    while ready:
        cell = ready.pop()                     #@ take
        done += 1                              #@ take
        for user in used_by[cell]:             #@ tick
            missing[user] -= 1                 #@ tick
            if missing[user] == 0:             #@ tick
                ready.append(user)             #@ free

    return done < n                            #@ end
`,
        js: `
function hasCircle(n, uses) {
  const usedBy = Array.from({ length: n }, () => []);   //@ count
  const missing = Array(n).fill(0);            //@ count
  for (const [a, b] of uses) {                 //@ count
    usedBy[b].push(a);                         //@ count
    missing[a]++;                              //@ count
  }

  const ready = [];                            //@ first
  for (let cell = 0; cell < n; cell++) {       //@ first
    if (missing[cell] === 0) ready.push(cell); //@ first
  }
  let done = 0;                                //@ first
  while (ready.length > 0) {
    const cell = ready.pop();                  //@ take
    done++;                                    //@ take
    for (const user of usedBy[cell]) {         //@ tick
      missing[user]--;                         //@ tick
      if (missing[user] === 0) ready.push(user);   //@ tick free
    }
  }

  return done < n;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasCircle(int n, int[][] uses) {
    List<List<Integer>> usedBy = new ArrayList<>();   //@ count
    for (int i = 0; i < n; i++) usedBy.add(new ArrayList<>());   //@ count
    int[] missing = new int[n];                //@ count
    for (int[] pair : uses) {                  //@ count
      usedBy.get(pair[1]).add(pair[0]);        //@ count
      missing[pair[0]]++;                      //@ count
    }

    Deque<Integer> ready = new ArrayDeque<>(); //@ first
    for (int cell = 0; cell < n; cell++) {     //@ first
      if (missing[cell] == 0) ready.push(cell);   //@ first
    }
    int done = 0;                              //@ first
    while (!ready.isEmpty()) {
      int cell = ready.pop();                  //@ take
      done++;                                  //@ take
      for (int user : usedBy.get(cell)) {      //@ tick
        missing[user]--;                       //@ tick
        if (missing[user] == 0) ready.push(user);   //@ tick free
      }
    }

    return done < n;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasCircle(int n, const vector<vector<int>>& uses) {
  vector<vector<int>> usedBy(n);               //@ count
  vector<int> missing(n, 0);                   //@ count
  for (const auto& pair : uses) {              //@ count
    usedBy[pair[1]].push_back(pair[0]);        //@ count
    missing[pair[0]]++;                        //@ count
  }

  vector<int> ready;                           //@ first
  for (int cell = 0; cell < n; cell++) {       //@ first
    if (missing[cell] == 0) ready.push_back(cell);   //@ first
  }
  int done = 0;                                //@ first
  while (!ready.empty()) {
    int cell = ready.back();                   //@ take
    ready.pop_back();                          //@ take
    done++;                                    //@ take
    for (int user : usedBy[cell]) {            //@ tick
      missing[user]--;                         //@ tick
      if (missing[user] == 0) ready.push_back(user);   //@ tick free
    }
  }

  return done < n;                             //@ end
}
`,
      },
    },
    {
      id: 'three-states',
      name: 'Follow the arrows with three states',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'A cell turns from new to open once and from open to done once. Each of the m arrows is followed a single time.',
      idea: [
        'Walk along the arrows, always to the end of the way, and then step back. On this walk a cell is in one of three states: **new**, not visited yet, **open**, on the way from the start to you, or **done**, left again.',
        'If an arrow leads to an open cell, you have come round to your own way: a circle. If it leads to a done cell, everything behind that one was walked already without finding a circle, so it is of no interest.',
        'A stack holds the open cells. Every cell that is still new is a start, so that no part of the sheet is forgotten.',
      ],
      right: 'An arrow to an open cell always closes a circle, because the way leads from that cell to you. And no circle gets through: look at the one of its cells that is reached first. While it is open, the walk follows the circle, and the last arrow comes back to it before it can be left.',
      use: 'When you also want to name the circle: it is exactly the part of the stack from the cell that was met again up to the top.',
      views: { sheet: { type: 'graph', label: 'cells and what they need', directed: true }, open: { type: 'stack', label: 'open cells: the way to here' } },
      *steps({ n, uses }) {
        const needs = nodesOf(n).map(() => []), nodes = nodesOf(n), state = Array(n).fill('new'), open = [], done = [], used = []
        for (const [a, b] of uses) needs[a].push(b)
        const draw = (at, say, tone = {}, paths = {}) => ({
          at, say, sheet: { nodes, edges: uses, tone: { kept: done, pair: open, ...tone }, paths: { gone: used, pair: open.slice(1).map((b, i) => [open[i], b]), ...paths } },
          open: { cells: open, tone: { pair: places(open), ...(tone.good && { good: places(open).filter((i) => tone.good.includes(open[i])) }) } },
        })
        yield draw('begin', 'Write down for each cell which others it needs. All cells are new.')
        for (const start of nodes) {
          if (state[start] !== 'new') continue
          state[start] = 'open'
          open.push(start)
          yield draw('start', `${start} is new. Begin a way there, so ${start} is open now.`, { now: [start] })
          while (open.length) {
            const cell = open.at(-1)
            if (!needs[cell].length) {
              open.pop()
              state[cell] = 'done'
              done.push(cell)
              yield draw('leave', `${used.some(([a]) => a === cell) ? `All arrows from ${cell} are followed` : `${cell} needs nothing`}. Leave ${cell}: it is done, and no circle is behind it.`, { now: [cell] })
              continue
            }
            const other = needs[cell].pop()
            used.push([cell, other])
            if (state[other] === 'open') {
              const circle = open.slice(open.indexOf(other))
              yield draw(['next', 'circle'], other === cell ? `${cell} needs itself. That is a circle: true.` : `${cell} needs ${other}, and ${other} is still open. The way from ${other} to here closes: a circle, so true.`, { good: circle }, { good: [...circle.slice(1).map((b, i) => [circle[i], b]), [cell, other]] })
              return true
            }
            if (state[other] === 'done') { yield draw('next', `${cell} needs ${other}, but ${other} is done. This is only a second way to it, not a circle.`, { now: [cell] }, { now: [[cell, other]] }); continue }
            state[other] = 'open'
            open.push(other)
            yield draw(['next', 'go'], `${cell} needs ${other}, which is new. Go there and open it.`, { now: [other] })
          }
        }
        yield draw('end', 'Every cell is done, and no arrow led to an open one. The answer is false.')
        return false
      },
      code: {
        python: `
def has_circle(n, uses):
    needs = [[] for _ in range(n)]             #@ begin
    for a, b in uses:                          #@ begin
        needs[a].append(b)                     #@ begin

    state = ["new"] * n                        #@ begin
    for start in range(n):
        if state[start] != "new":
            continue
        state[start] = "open"                  #@ start
        way = [start]                          #@ start
        while way:
            cell = way[-1]
            if not needs[cell]:                #@ leave
                state[cell] = "done"           #@ leave
                way.pop()                      #@ leave
                continue
            other = needs[cell].pop()          #@ next
            if state[other] == "open":         #@ circle
                return True                    #@ circle
            if state[other] == "new":
                state[other] = "open"          #@ go
                way.append(other)              #@ go

    return False                               #@ end
`,
        js: `
function hasCircle(n, uses) {
  const needs = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of uses) needs[a].push(b); //@ begin

  const state = Array(n).fill("new");          //@ begin
  for (let start = 0; start < n; start++) {
    if (state[start] !== "new") continue;
    state[start] = "open";                     //@ start
    const way = [start];                       //@ start
    while (way.length > 0) {
      const cell = way[way.length - 1];
      if (needs[cell].length === 0) {          //@ leave
        state[cell] = "done";                  //@ leave
        way.pop();                             //@ leave
        continue;
      }
      const other = needs[cell].pop();         //@ next
      if (state[other] === "open") return true;   //@ circle
      if (state[other] === "new") {
        state[other] = "open";                 //@ go
        way.push(other);                       //@ go
      }
    }
  }

  return false;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int NEW = 0, OPEN = 1, DONE = 2;

  static boolean hasCircle(int n, int[][] uses) {
    List<Deque<Integer>> needs = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) needs.add(new ArrayDeque<>());   //@ begin
    for (int[] pair : uses) needs.get(pair[0]).push(pair[1]);   //@ begin

    int[] state = new int[n];                  //@ begin
    for (int start = 0; start < n; start++) {
      if (state[start] != NEW) continue;
      state[start] = OPEN;                     //@ start
      Deque<Integer> way = new ArrayDeque<>(); //@ start
      way.push(start);                         //@ start
      while (!way.isEmpty()) {
        int cell = way.peek();
        if (needs.get(cell).isEmpty()) {       //@ leave
          state[cell] = DONE;                  //@ leave
          way.pop();                           //@ leave
          continue;
        }
        int other = needs.get(cell).pop();     //@ next
        if (state[other] == OPEN) return true; //@ circle
        if (state[other] == NEW) {
          state[other] = OPEN;                 //@ go
          way.push(other);                     //@ go
        }
      }
    }

    return false;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

enum State { NEW, OPEN, DONE };

bool hasCircle(int n, const vector<vector<int>>& uses) {
  vector<vector<int>> needs(n);                //@ begin
  for (const auto& pair : uses) needs[pair[0]].push_back(pair[1]);   //@ begin

  vector<State> state(n, NEW);                 //@ begin
  for (int start = 0; start < n; start++) {
    if (state[start] != NEW) continue;
    state[start] = OPEN;                       //@ start
    vector<int> way{start};                    //@ start
    while (!way.empty()) {
      int cell = way.back();
      if (needs[cell].empty()) {               //@ leave
        state[cell] = DONE;                    //@ leave
        way.pop_back();                        //@ leave
        continue;
      }
      int other = needs[cell].back();          //@ next
      needs[cell].pop_back();                  //@ next
      if (state[other] == OPEN) return true;   //@ circle
      if (state[other] == NEW) {
        state[other] = OPEN;                   //@ go
        way.push_back(other);                  //@ go
      }
    }
  }

  return false;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every cell that is met twice for a circle',
      js: `
function hasCircle(n, uses) {
  const needs = Array.from({ length: n }, () => []);
  for (const [a, b] of uses) needs[a].push(b);
  const seen = new Set();
  const walk = (cell) => {
    if (seen.has(cell)) return true;
    seen.add(cell);
    return needs[cell].some(walk);
  };
  for (let cell = 0; cell < n; cell++) if (!seen.has(cell) && walk(cell)) return true;
  return false;
}
`,
    },
    {
      name: 'Searches only for two cells that use each other',
      js: `
function hasCircle(n, uses) {
  const pairs = new Set(uses.map(([a, b]) => a + ' ' + b));
  return uses.some(([a, b]) => pairs.has(b + ' ' + a));
}
`,
    },
    {
      name: 'Starts at cell 0 only',
      js: `
function hasCircle(n, uses) {
  const needs = Array.from({ length: n }, () => []), state = Array(n).fill(0);
  for (const [a, b] of uses) needs[a].push(b);
  const walk = (cell) => {
    state[cell] = 1;
    for (const other of needs[cell]) if (state[other] === 1 || (!state[other] && walk(other))) return true;
    state[cell] = 2;
    return false;
  };
  return walk(0);
}
`,
    },
    {
      name: 'Skips a cell that uses itself',
      js: `
function hasCircle(n, uses) {
  const usedBy = Array.from({ length: n }, () => []), missing = Array(n).fill(0);
  for (const [a, b] of uses) if (a !== b) { usedBy[b].push(a); missing[a]++; }
  const ready = missing.map((_, i) => i).filter((i) => !missing[i]);
  for (const cell of ready) for (const user of usedBy[cell]) if (--missing[user] === 0) ready.push(user);
  return ready.length < n;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using one mark for “seen”', text: 'With arrows you can come to a cell twice without a circle: two cells may use the same third one. Only a cell that is still open, on the way from the start to you, closes a circle. Take its mark for “open” away when you leave it.', wrong: 'Takes every cell that is met twice for a circle', shows: { n: 3, uses: [[0, 2], [1, 2]] } },
    { title: 'Starting at one cell only', text: 'Arrows from the first cell need not lead everywhere. A circle among other cells is then never seen. Go through all cells and start at each one that is still new.', wrong: 'Starts at cell 0 only', shows: { n: 3, uses: [[1, 2], [2, 1]] } },
    { title: 'Looking at pairs only', text: 'A circle can be of any length. Whether two cells use each other catches the short ones and nothing else.', wrong: 'Searches only for two cells that use each other', shows: { n: 3, uses: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Leaving out arrows from a cell to itself', text: 'They look like a slip in the input, so it is tempting to filter them out. But a cell that needs its own value can never be worked out.', wrong: 'Skips a cell that uses itself', shows: { n: 1, uses: [[0, 0]] } },
  ],
  questions: [
    { q: 'Why is one mark not enough here, although it is with lines without direction?', a: 'Without direction every second way to a point closes a circle, because you can walk back along the first one. With arrows you cannot. You need to know whether a way leads from the cell to you, and that is just what “open” says.' },
    { q: 'What are the white, grey and black points in books?', a: 'The same three states. White is new, grey is open and black is done. An arrow from a grey point to a grey one is also called a back edge.' },
    { q: 'How do I find the cells of the circle?', a: 'In the third way, take the stack from the cell that was met again up to the top. In the second way, start at any cell that is left over and always go to one that it still misses, until a cell comes up twice.' },
    { q: 'What has this to do with an order of tasks?', a: 'It is the same question. An order exists exactly when there is no circle, and working out what is possible gives you this order on the way.' },
    { q: 'May I use recursion?', a: 'Yes, and it is shorter. But in a chain of 50,000 cells it goes 50,000 calls deep, and most languages break off before that. The stack in the third way avoids this.' },
  ],
  related: ['is-there-a-circle-of-links', 'order-tasks-by-what-they-need', 'fewest-rounds-for-all-tasks', 'walk-a-graph-to-the-end-first'],
}
