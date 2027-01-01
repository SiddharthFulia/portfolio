const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))

export default {
  rank: 162,
  title: 'Who can reach whom',
  known: ['transitive closure', "Warshall's algorithm"],
  also: ['reachability matrix', 'Floyd-Warshall for reachability'],
  level: 'medium',
  sections: ['advanced-graphs'],
  tags: ['graph', 'depth-first search', 'matrix', 'dynamic programming', 'bit tricks'],
  topics: ['floyd-warshall', 'graph-traversal', 'graphs'],
  about: 'Lifts and slopes of a ski area lead one way only. Say for every two huts whether you can get from one to the other.',

  task: [
    'A ski area has `n` huts, numbered from 0 to `n - 1`. An entry `[a, b]` in the list `ways` is a lift or a slope that takes you from hut `a` to hut `b`, but not back.',
    'Return a table with `n` rows and `n` columns. Row `a`, column `b` holds a 1 if you can get from hut `a` to hut `b` without walking, over as many lifts and slopes as you like, and a 0 if not. At your own hut you are already, so there is always a 1 for a hut and itself.',
  ],
  call: {
    name: 'whoReachesWhom',
    takes: {
      n: { type: 'int', label: 'Huts', min: 1, max: 200, most: 7 },
      ways: { type: 'int[][]', label: 'Ways (from, to)', min: 0, max: 199, least: 0, upTo: 1000, most: 11 },
    },
    gives: 'int[][]',
    valid({ n, ways }) {
      if (ways.some((w) => w.length !== 2)) return 'Each way needs two huts, such as [0, 3].'
      const far = ways.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no hut ${far}. With ${n} huts the last one is ${n - 1}.`
      if (ways.some(([a, b]) => a === b)) return 'A way leads from one hut to another one.'
    },
  },
  examples: [
    { in: { n: 6, ways: [[5, 0], [0, 4], [4, 2], [2, 1], [1, 4], [1, 3], [5, 3]] }, out: [[1, 1, 1, 1, 1, 0], [0, 1, 1, 1, 1, 0], [0, 1, 1, 1, 1, 0], [0, 0, 0, 1, 0, 0], [0, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1]], why: 'From 0 you get to 4, then to 2, 1 and 3, but never up to 5. The huts 1, 2 and 4 lie on a circle, so their rows are the same. Nothing leads away from 3.' },
    { in: { n: 3, ways: [[0, 1], [2, 1]] }, out: [[1, 1, 0], [0, 1, 0], [0, 1, 1]], why: 'Both 0 and 2 lead to 1, but not to each other. No way can be used backwards.' },
  ],
  limits: [
    { is: '1 to 200 huts', so: 'The table has 40,000 entries. Each of them has to come out of a few steps, or out of the entries around it.' },
    { is: '0 to 1,000 ways', so: 'If you search anew for each pair of huts, that is up to 40 million steps. One search per hut makes 200,000.' },
    { is: 'The same way may be there twice', met: ({ ways }) => new Set(ways.map(String)).size < ways.length },
  ],
  hints: [
    'Take a single hut. How do you find all huts that can be reached from it? That is one row of the table.',
    'Or look at the table as a whole. If you get from 4 to 2, and from 2 to 1, which entry follows from these two?',
    'Allow one more hut after the other as a stop in between. Which rows change when hut 2 is allowed, and what exactly is added to them?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'huts, and the ways between them', directed: true }, table: { type: 'grid', label: 'row: from here, column: to there' } },
    *steps({ n, ways }) {
      const nodes = nodesOf(n), blank = () => nodes.map(() => nodes.map(() => ''))
      const draw = (say, put = [], tone = {}, spots = {}, lines = {}) => { const rows = blank(); for (const [a, b, x] of put) rows[a][b] = x; return { say, graph: { nodes, edges: ways, tone: spots, paths: lines }, table: { rows, top: nodes, left: nodes, tone } } }
      yield draw(`${n} huts and ${ways.length} ways. Each arrow is a lift or a slope, and it works in one direction only.`)
      yield draw('From 0 you get to 4 directly. Row 0, column 4 gets a 1.', [[0, 4, 1]], { good: [[0, 4]] }, { now: [0], good: [4] }, { good: [[0, 4]] })
      yield draw('Over 4 and 2 you get on to 1. That counts as well, however many ways it takes.', [[0, 4, 1], [0, 1, 1]], { good: [[0, 1]] }, { now: [0], good: [1] }, { good: [[0, 4], [4, 2], [2, 1]] })
      yield draw('From 0 to 5 there is nothing. The arrow between them leads the other way, so a 0 goes there.', [[0, 4, 1], [0, 1, 1], [0, 5, 0]], { bad: [[0, 5]] }, { now: [0], bad: [5] }, { bad: [[5, 0]] })
      yield draw('At your own hut you are already: 1.', [[0, 4, 1], [0, 1, 1], [0, 5, 0], [0, 0, 1]], { good: [[0, 0]] }, { good: [0] })
      yield draw('The whole row for hut 0 is 1 1 1 1 1 0. You are asked for such a row for each hut.', nodes.map((b) => [0, b, b === 5 ? 0 : 1]), { good: nodes.slice(0, 5).map((b) => [0, b]), bad: [[0, 5]] }, { good: nodes.slice(0, 5), bad: [5] })
    },
  },
  cases: [
    { name: 'One hut', in: { n: 1, ways: [] } },
    { name: 'No ways', in: { n: 4, ways: [] } },
    { name: 'One large circle', in: { n: 5, ways: [[0, 3], [3, 1], [1, 4], [4, 2], [2, 0]] } },
    { name: 'A chain in mixed order', in: { n: 6, ways: [[0, 5], [5, 2], [2, 4], [4, 3], [3, 1]] } },
    { name: 'A chain in order', in: { n: 6, ways: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] } },
    { name: 'Two circles, one way between them', in: { n: 6, ways: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [4, 1]] } },
    { name: 'The same way twice', in: { n: 3, ways: [[2, 0], [2, 0], [0, 1]] } },
    { name: 'All lead to one hut', in: { n: 6, ways: [[0, 3], [1, 3], [2, 3], [4, 3], [5, 3]] } },
  ],
  large: [200],
  random(r, n = r.int(2, 6)) {
    if (n > 7) return { n, ways: r.list(5 * n, () => { const a = r.int(0, n - 2), b = r.int(a + 1, Math.min(n - 1, a + 20)); return a % 9 ? [a, b] : [b, a] }) }
    const ways = []
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && ways.length < 9 && r.chance(0.3)) ways.push([a, b])
    return { n, ways: r.shuffle(ways) }
  },
  worst: (n) => ({ n, ways: nodesOf(n).flatMap((a) => nodesOf(Math.min(5, n - 1)).map((k) => [a, (a + k + 1) % n])) }),

  approaches: [
    {
      id: 'search-from-each-hut',
      name: 'Start a search at every hut',
      time: 'O(n · (n + m))', space: 'O(n² + m)',
      cost: 'One search looks at each hut and at each of the m ways once at most, and there are n searches.',
      idea: [
        'Write down for each hut where its ways lead. Then fill the table row by row: begin at the hut of the row and go wherever a way leads that you have not been to yet.',
        'A stack holds the huts whose ways are still to be looked at. The row itself remembers where you have been: a 1 means that the hut is known already.',
      ],
      right: 'The search follows every way that leaves a hut it has reached, and it reaches nothing else. So at the end the row has a 1 for exactly the huts you can get to. Marking them keeps it from running in circles.',
      use: 'The best choice when there are few ways, as on most real maps. It also works when you need only some of the rows.',
      views: { graph: { type: 'graph', label: 'green: reached from the hut of this row', directed: true }, table: { type: 'grid', label: 'row: from here, column: to there' }, waiting: { type: 'stack', label: 'huts whose ways are still to be looked at' } },
      *steps({ n, ways }) {
        const nodes = nodesOf(n), out = nodes.map(() => []), table = nodes.map(() => Array(n).fill(0)), used = []
        for (const [a, b] of ways) out[a].push(b)
        for (const start of nodes) {
          const row = table[start], waiting = [start], tree = []
          row[start] = 1
          const draw = (at, say, now, fresh = []) => ({
            at, say, vars: { start }, waiting: { cells: waiting, tone: { pair: nodesOf(waiting.length).filter((i) => fresh.includes(waiting[i])) } },
            graph: { nodes, edges: ways, tone: { good: nodes.filter((x) => row[x]), pair: fresh, now: now === undefined ? [] : [now] }, paths: { good: tree } },
            table: { rows: table, top: nodes, left: nodes, tone: { good: nodes.filter((x) => row[x]).map((x) => [start, x]), pair: fresh.map((x) => [start, x]) } },
          })
          yield draw('start', `Row ${start}: you are at ${start}, so ${start} is reached.`, start)
          while (waiting.length) {
            const hut = waiting.pop(), fresh = [...new Set(out[hut])].filter((x) => !row[x])
            for (const other of fresh) { row[other] = 1; waiting.push(other); tree.push([hut, other]) }
            yield draw(fresh.length ? ['visit', 'reach'] : 'visit', fresh.length ? `From ${hut} you get on to ${list(fresh)}, which ${fresh.length === 1 ? 'is' : 'are'} new. Row ${start} gets a 1 ${fresh.length === 1 ? 'there' : 'for each of them'}.` : out[hut].length ? `All ways from ${hut} lead to huts that are reached already.` : `No way leaves ${hut}.`, hut, fresh)
          }
          used.push(start)
        }
        yield { at: 'end', say: `Every hut has had its search, so the table of ${n} rows is finished.`, vars: {}, graph: { nodes, edges: ways }, table: { rows: table, top: nodes, left: nodes }, waiting: { cells: [] } }
        return table
      },
      code: {
        python: `
def who_reaches_whom(n, ways):
    out = [[] for _ in range(n)]
    for a, b in ways:
        out[a].append(b)

    table = [[0] * n for _ in range(n)]
    for start in range(n):
        row = table[start]                       #@ start
        row[start] = 1                           #@ start
        waiting = [start]                        #@ start
        while waiting:
            hut = waiting.pop()                  #@ visit
            for other in out[hut]:               #@ visit
                if row[other] == 0:              #@ reach
                    row[other] = 1               #@ reach
                    waiting.append(other)        #@ reach
    return table                                 #@ end
`,
        js: `
function whoReachesWhom(n, ways) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of ways) out[a].push(b);

  const table = Array.from({ length: n }, () => Array(n).fill(0));
  for (let start = 0; start < n; start++) {
    const row = table[start];                    //@ start
    row[start] = 1;                              //@ start
    const waiting = [start];                     //@ start
    while (waiting.length > 0) {
      const hut = waiting.pop();                 //@ visit
      for (const other of out[hut]) {            //@ visit
        if (row[other] === 0) {                  //@ reach
          row[other] = 1;                        //@ reach
          waiting.push(other);                   //@ reach
        }
      }
    }
  }
  return table;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] whoReachesWhom(int n, int[][] ways) {
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] way : ways) out.get(way[0]).add(way[1]);

    int[][] table = new int[n][n];
    for (int start = 0; start < n; start++) {
      int[] row = table[start];                  //@ start
      row[start] = 1;                            //@ start
      Deque<Integer> waiting = new ArrayDeque<>();
      waiting.push(start);                       //@ start
      while (!waiting.isEmpty()) {
        int hut = waiting.pop();                 //@ visit
        for (int other : out.get(hut)) {         //@ visit
          if (row[other] == 0) {                 //@ reach
            row[other] = 1;                      //@ reach
            waiting.push(other);                 //@ reach
          }
        }
      }
    }
    return table;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> whoReachesWhom(int n, const vector<vector<int>>& ways) {
  vector<vector<int>> out(n);
  for (const auto& way : ways) out[way[0]].push_back(way[1]);

  vector<vector<int>> table(n, vector<int>(n, 0));
  for (int start = 0; start < n; start++) {
    vector<int>& row = table[start];             //@ start
    row[start] = 1;                              //@ start
    vector<int> waiting{start};                  //@ start
    while (!waiting.empty()) {
      int hut = waiting.back();                  //@ visit
      waiting.pop_back();                        //@ visit
      for (int other : out[hut]) {               //@ visit
        if (row[other] == 0) {                   //@ reach
          row[other] = 1;                        //@ reach
          waiting.push_back(other);              //@ reach
        }
      }
    }
  }
  return table;                                  //@ end
}
`,
      },
    },
    {
      id: 'one-more-hut-between',
      name: 'Allow one more hut in between each time',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Three loops of n rounds inside each other. How many ways there are makes no difference.',
      idea: [
        'This is the method of Warshall. Enter all direct ways into the table, and a 1 for each hut and itself. Then allow stops, one hut after the other.',
        'When hut `via` is allowed, look at every hut `a` that gets to `via`. Whatever `via` reaches, `a` reaches now too. So each 1 in the row of `via` is copied into the row of `a`.',
      ],
      right: 'Before the turn of `via`, a 1 stands wherever you get along with stops among the huts before it. A route that also needs `via` can be cut there: up to `via` and on from it. Both pieces do without `via` as a stop, so both ones stand in the table already, and together they give the new one.',
      use: 'When the ways are given as a table anyway, or nearly every hut is joined with every other. It is short and needs no lists of neighbours.',
      views: { graph: { type: 'graph', label: 'orange: the hut that is allowed now', directed: true }, table: { type: 'grid', label: 'reached, with the stops allowed so far' } },
      *steps({ n, ways }) {
        const nodes = nodesOf(n), table = nodes.map((a) => nodes.map((b) => (a === b ? 1 : 0)))
        for (const [a, b] of ways) table[a][b] = 1
        const draw = (at, say, via, tone = {}, spots = {}) => ({ at, say, vars: via === undefined ? {} : { via }, graph: { nodes, edges: ways, tone: { ...spots, now: via === undefined ? [] : [via] } }, table: { rows: table, top: nodes, left: nodes, tone } })
        yield draw('begin', `Enter the ${ways.length} direct ways, and a 1 for each hut and itself.`)
        for (const via of nodes) {
          const from = nodes.filter((a) => a !== via && table[a][via]), to = nodes.filter((b) => b !== via && table[via][b])
          const cross = { pair: [...from.map((a) => [a, via]), ...to.map((b) => [via, b])] }
          yield draw('via', !from.length ? `Hut ${via} is allowed. No other hut gets there, so nothing changes.` : !to.length ? `Hut ${via} is allowed. But from there you get nowhere else, so nothing changes.` : `Hut ${via} is allowed. ${list(from)} ${from.length === 1 ? 'gets' : 'get'} there, and from there it goes on to ${list(to)}.`, via, cross)
          for (const a of from) {
            const fresh = to.filter((b) => !table[a][b])
            if (!fresh.length) continue
            for (const b of fresh) table[a][b] = 1
            yield draw('copy', `${a} gets to ${via}, and so also to ${list(fresh)}. Row ${a} has ${fresh.length === 1 ? 'a new 1' : `${fresh.length} new ones`}.`, via, { pair: [[a, via], ...fresh.map((b) => [via, b])], good: fresh.map((b) => [a, b]) }, { pair: [a], good: fresh.filter((b) => b !== a) })
          }
        }
        yield draw('end', 'All huts were allowed as stops. The table is finished.')
        return table
      },
      code: {
        python: `
def who_reaches_whom(n, ways):
    table = [[0] * n for _ in range(n)]          #@ begin
    for a in range(n):
        table[a][a] = 1                          #@ begin
    for a, b in ways:
        table[a][b] = 1                          #@ begin

    for via in range(n):                         #@ via
        for a in range(n):
            if table[a][via] == 1:               #@ via
                for b in range(n):
                    if table[via][b] == 1:       #@ copy
                        table[a][b] = 1          #@ copy
    return table                                 #@ end
`,
        js: `
function whoReachesWhom(n, ways) {
  const table = Array.from({ length: n }, () => Array(n).fill(0));   //@ begin
  for (let a = 0; a < n; a++) table[a][a] = 1;   //@ begin
  for (const [a, b] of ways) table[a][b] = 1;    //@ begin

  for (let via = 0; via < n; via++) {            //@ via
    for (let a = 0; a < n; a++) {
      if (table[a][via] === 0) continue;         //@ via
      for (let b = 0; b < n; b++) {
        if (table[via][b] === 1) table[a][b] = 1;   //@ copy
      }
    }
  }
  return table;                                  //@ end
}
`,
        java: `
class Solution {
  static int[][] whoReachesWhom(int n, int[][] ways) {
    int[][] table = new int[n][n];               //@ begin
    for (int a = 0; a < n; a++) table[a][a] = 1; //@ begin
    for (int[] way : ways) table[way[0]][way[1]] = 1;   //@ begin

    for (int via = 0; via < n; via++) {          //@ via
      for (int a = 0; a < n; a++) {
        if (table[a][via] == 0) continue;        //@ via
        for (int b = 0; b < n; b++) {
          if (table[via][b] == 1) table[a][b] = 1;   //@ copy
        }
      }
    }
    return table;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> whoReachesWhom(int n, const vector<vector<int>>& ways) {
  vector<vector<int>> table(n, vector<int>(n, 0));   //@ begin
  for (int a = 0; a < n; a++) table[a][a] = 1;   //@ begin
  for (const auto& way : ways) table[way[0]][way[1]] = 1;   //@ begin

  for (int via = 0; via < n; via++) {            //@ via
    for (int a = 0; a < n; a++) {
      if (table[a][via] == 0) continue;          //@ via
      for (int b = 0; b < n; b++) {
        if (table[via][b] == 1) table[a][b] = 1; //@ copy
      }
    }
  }
  return table;                                  //@ end
}
`,
      },
    },
    {
      id: 'whole-rows-at-once',
      name: 'Lay whole rows over each other',
      time: 'O(n³ / w)', space: 'O(n²)',
      growth: false,
      cost: 'The number w says how many zeros and ones the processor handles in one step, mostly 64. A row of 200 huts then takes 4 steps instead of 200.',
      idea: [
        'The innermost loop before only copied the ones of one row into another. Seen as bits, that is a single operation, the "or" of two numbers: the result has a 1 wherever at least one of the two has it.',
        'So keep each row as one long number whose digit `b` stands for hut `b`. When hut `via` is allowed, lay its row over every row that has a 1 at digit `via`.',
      ],
      right: 'It does exactly the same as copying entry by entry: a digit of the new row is 1 if the hut was reached before or if `via` reaches it. Only the order inside a row is lost, and that never mattered, because a row does not read from itself.',
      use: 'When there are hundreds or thousands of points with many ways, and the answer is only yes or no. It does not work for distances.',
      views: { table: { type: 'grid', label: 'each row is one number of 0 and 1' }, over: { type: 'grid', label: 'one row laid over another' } },
      *steps({ n, ways }) {
        const nodes = nodesOf(n), table = nodes.map((a) => nodes.map((b) => (a === b ? 1 : 0)))
        for (const [a, b] of ways) table[a][b] = 1
        const none = { rows: [nodes.map(() => ''), nodes.map(() => ''), nodes.map(() => '')], top: nodes, left: ['a', 'via', 'new'] }
        const draw = (at, say, via, tone = {}, over = none) => ({ at, say, vars: via === undefined ? {} : { via }, table: { rows: table, top: nodes, left: nodes, tone }, over })
        yield draw('begin', `Each hut gets a row of ${n} digits: a 1 for itself and for each direct way.`)
        for (const via of nodes) {
          const from = nodes.filter((a) => a !== via && table[a][via])
          const row = nodes.map((b) => [via, b])
          yield draw('via', from.length ? `Hut ${via} is allowed. ${from.length === 1 ? `Row ${from[0]} has` : `Rows ${list(from)} have`} a 1 in column ${via}.` : `Hut ${via} is allowed. No other row has a 1 in column ${via}.`, via, { kept: row, pair: from.map((a) => [a, via]) })
          for (const a of from) {
            const old = [...table[a]], fresh = nodes.filter((b) => table[via][b] && !old[b])
            for (const b of nodes) table[a][b] |= table[via][b]
            yield draw('or', `Lay row ${via} over row ${a}. ${fresh.length ? `New: a 1 for ${list(fresh)}.` : 'It brings nothing new.'}`, via, { kept: row, pair: nodes.map((b) => [a, b]), good: fresh.map((b) => [a, b]) }, { rows: [old, table[via], table[a]], top: nodes, left: ['a', 'via', 'new'], tone: { pair: nodes.map((b) => [0, b]), kept: nodes.map((b) => [1, b]), good: fresh.map((b) => [2, b]) } })
          }
        }
        yield draw('end', 'Take the numbers apart into single digits again. That is the table.')
        return table
      },
      code: {
        python: `
def who_reaches_whom(n, ways):
    rows = [1 << a for a in range(n)]            #@ begin
    for a, b in ways:
        rows[a] |= 1 << b                        #@ begin

    for via in range(n):                         #@ via
        for a in range(n):
            if rows[a] >> via & 1:               #@ via
                rows[a] |= rows[via]             #@ or
    return [[row >> b & 1 for b in range(n)] for row in rows]   #@ end
`,
        js: `
function whoReachesWhom(n, ways) {
  const words = Math.ceil(n / 32);
  const rows = Array.from({ length: n }, () => new Int32Array(words));
  const mark = (a, b) => { rows[a][b >> 5] |= 1 << (b & 31); };
  const has = (a, b) => (rows[a][b >> 5] >> (b & 31)) & 1;
  for (let a = 0; a < n; a++) mark(a, a);        //@ begin
  for (const [a, b] of ways) mark(a, b);         //@ begin

  for (let via = 0; via < n; via++) {            //@ via
    for (let a = 0; a < n; a++) {
      if (!has(a, via)) continue;                //@ via
      for (let k = 0; k < words; k++) rows[a][k] |= rows[via][k];   //@ or
    }
  }
  return rows.map((_, a) => Array.from({ length: n }, (_, b) => has(a, b)));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] whoReachesWhom(int n, int[][] ways) {
    BitSet[] rows = new BitSet[n];
    for (int a = 0; a < n; a++) {
      rows[a] = new BitSet(n);
      rows[a].set(a);                            //@ begin
    }
    for (int[] way : ways) rows[way[0]].set(way[1]);   //@ begin

    for (int via = 0; via < n; via++) {          //@ via
      for (int a = 0; a < n; a++) {
        if (rows[a].get(via)) rows[a].or(rows[via]);   //@ via or
      }
    }

    int[][] table = new int[n][n];               //@ end
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) table[a][b] = rows[a].get(b) ? 1 : 0;   //@ end
    }
    return table;                                //@ end
  }
}
`,
        cpp: `
#include <bitset>
#include <vector>
using namespace std;

vector<vector<int>> whoReachesWhom(int n, const vector<vector<int>>& ways) {
  vector<bitset<200>> rows(n);
  for (int a = 0; a < n; a++) rows[a][a] = 1;    //@ begin
  for (const auto& way : ways) rows[way[0]][way[1]] = 1;   //@ begin

  for (int via = 0; via < n; via++) {            //@ via
    for (int a = 0; a < n; a++) {
      if (rows[a][via]) rows[a] |= rows[via];    //@ via or
    }
  }

  vector<vector<int>> table(n, vector<int>(n));  //@ end
  for (int a = 0; a < n; a++) {
    for (int b = 0; b < n; b++) table[a][b] = rows[a][b];   //@ end
  }
  return table;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the stop in between run in the innermost loop',
      js: `
function whoReachesWhom(n, ways) {
  const table = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 1 : 0)));
  for (const [a, b] of ways) table[a][b] = 1;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let via = 0; via < n; via++) {
    if (table[a][via] && table[via][b]) table[a][b] = 1;
  }
  return table;
}
`,
    },
    {
      name: 'Uses lifts and slopes in both directions',
      js: `
function whoReachesWhom(n, ways) {
  const table = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 1 : 0)));
  for (const [a, b] of ways) table[a][b] = table[b][a] = 1;
  for (let via = 0; via < n; via++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (table[a][via] && table[via][b]) table[a][b] = 1;
  }
  return table;
}
`,
    },
    {
      name: 'Marks a hut as its own goal only on a circle',
      js: `
function whoReachesWhom(n, ways) {
  const table = Array.from({ length: n }, () => Array(n).fill(0));
  for (const [a, b] of ways) table[a][b] = 1;
  for (let via = 0; via < n; via++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (table[a][via] && table[via][b]) table[a][b] = 1;
  }
  return table;
}
`,
    },
    {
      name: 'Counts at most two ways in a row',
      js: `
function whoReachesWhom(n, ways) {
  const direct = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 1 : 0)));
  for (const [a, b] of ways) direct[a][b] = 1;
  return direct.map((row, a) => row.map((x, b) => (row.some((y, via) => y && direct[via][b]) ? 1 : 0)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Having the loops in the wrong order', text: 'With `via` as the innermost loop, each pair gets its answer from a table that is not ready. The pair 0 and 1 is asked first, and nobody comes back to it when later entries turn into ones.', wrong: 'Lets the stop in between run in the innermost loop', shows: { n: 4, ways: [[0, 3], [3, 2], [2, 1]] } },
    { title: 'Entering a way in both directions', text: 'A slope takes you down and not up again. Only the entry from `a` to `b` may be set, never the one from `b` to `a`.', wrong: 'Uses lifts and slopes in both directions', shows: { n: 2, ways: [[0, 1]] } },
    { title: 'Forgetting the hut itself', text: 'Without the ones on the diagonal a hut reaches itself only if it lies on a circle. The task says that you are there already.', wrong: 'Marks a hut as its own goal only on a circle', shows: { n: 2, ways: [[0, 1]] } },
    { title: 'Stopping after two ways', text: 'If you only join direct ways, everything that needs three of them is missing. Read from the table that you are filling, not from the list you were given.', wrong: 'Counts at most two ways in a row', shows: { n: 4, ways: [[0, 1], [1, 2], [2, 3]] } },
  ],
  questions: [
    { q: 'What is the transitive closure of a graph?', a: 'The graph that has an arrow wherever the first one has a route. The table of this task describes it: each 1 off the diagonal is such an arrow.' },
    { q: 'Which way should I choose?', a: 'With few ways, one search per point. With many of them, the rows of bits. The three loops lie in between and are the easiest to remember, because the shortest distances between all pairs are found with the same loops.' },
    { q: 'How can I tell which huts lie on a common circle?', a: 'Two huts lie on one when each of them reaches the other, so when both entries are 1. Such huts have the same row and the same column. They form a strongly connected part.' },
    { q: 'What if ways are added later?', a: 'For a new way from `a` to `b`, take every row that has a 1 at `a`, and lay the row of `b` over it. That is one round of the last method. Taking ways out is much harder, because a route may have another way round.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'count-connected-groups'],
}
