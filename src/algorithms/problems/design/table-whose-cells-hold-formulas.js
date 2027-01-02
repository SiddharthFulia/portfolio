const MOD = 1000000007
const PART = '(c?(0|[1-9]\\d*))'
const FORMULA = new RegExp(`^${PART}(\\+${PART}){0,7}$`)
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (items, word = 'and') => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`)
const cellsIn = (text) => text.split('+').filter((p) => p[0] === 'c').map((p) => Number(p.slice(1)))
const called = (cells) => list(cells.map((c) => `c${c}`))

// The rules in the plainest form, for the drawings. `texts` holds the formula of each cell.
const valueOf = (texts, cell, known = new Map()) => {
  if (!known.has(cell)) known.set(cell, texts[cell].split('+').reduce((sum, p) => (sum + (p[0] === 'c' ? valueOf(texts, Number(p.slice(1)), known) : Number(p))) % MOD, 0))
  return known.get(cell)
}
/** Cells that depend on this one, itself first, each after all that it needs. */
const dependOn = (texts, cell) => {
  const seen = new Set(), order = []
  const walk = (c) => { seen.add(c); texts.forEach((t, u) => { if (!seen.has(u) && cellsIn(t).includes(c)) walk(u) }); order.unshift(c) }
  walk(cell)
  return order
}
const sumOf = (texts, cell) => {
  const parts = texts[cell].split('+').map((p) => (p[0] === 'c' ? valueOf(texts, Number(p.slice(1))) : Number(p)))
  return parts.length > 1 ? `${parts.join(' + ')} = ${valueOf(texts, cell)}` : String(parts[0])
}
/** Cells on a ring, an arrow from each cell to those that use it, and the value as a note. */
const graphOf = (texts, values, tone = {}, paths = {}) => ({
  nodes: texts.map((_, i) => `c${i}`), notes: values.map(String), tone, paths,
  edges: texts.flatMap((t, u) => [...new Set(cellsIn(t))].map((c) => [c, u])),
  pos: texts.map((_, i) => { const a = Math.PI + (2 * Math.PI * i) / texts.length; return [Number((2 * Math.cos(a)).toFixed(2)), Number((0.9 * Math.sin(a)).toFixed(2))] }),
})
const formulas = (texts, tone = {}) => ({ pairs: texts.map((t, i) => [`c${i}`, t]), tone: Object.fromEntries(Object.entries(tone).map(([t, cells]) => [t, cells.map((c) => `c${c}`)])) })

const QUICK = `
const MOD = 1000000007;

class Table {
  constructor(cells) {
    const lists = () => Array.from({ length: cells }, () => []);
    this.value = Array(cells).fill(0);                      //@ begin
    this.plain = Array(cells).fill(0);     // sum of the numbers in a formula
    this.named = lists();                  // cells named in a formula
    this.users = lists().map(() => new Set());              //@ begin
  }
  walk(cell, seen, order) {
    seen.add(cell);                                         //@ walk
    for (const user of this.users[cell]) {                  //@ walk
      if (!seen.has(user)) this.walk(user, seen, order);    //@ walk
    }
    order.push(cell);                                       //@ walk
  }
  write(cell, text) {
    const named = [], seen = new Set(), order = [];
    let plain = 0;
    for (const part of text.split('+')) {                   //@ parse
      if (part[0] === 'c') named.push(Number(part.slice(1)));   //@ parse
      else plain += Number(part);                           //@ parse
    }
    this.walk(cell, seen, order);
    if (named.some((other) => seen.has(other))) return false;   //@ refuse
    for (const other of this.named[cell]) this.users[other].delete(cell);   //@ arrows
    for (const other of named) this.users[other].add(cell);                 //@ arrows
    this.named[cell] = named;
    this.plain[cell] = plain;
    for (const c of order.reverse()) {                      //@ again
      let sum = this.plain[c];                              //@ again
      for (const other of this.named[c]) sum += this.value[other];   //@ again
      this.value[c] = sum % MOD;                            //@ again
    }
    return true;
  }
  read(cell) {
    return this.value[cell];                                //@ read
  }
}
`
/** The quick way with one thing wrong in it. */
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), QUICK.replace(/ *\/\/@.*$/gm, ''))

export default {
  rank: 31010,
  title: 'Table whose cells hold formulas',
  known: ['Topological order'],
  also: ['spreadsheet with formulas', 'recalculate dependent cells', 'refuse circular references'],
  level: 'hard',
  sections: ['graph-search'],
  parts: { design: 'apps-and-games', 'graph-search': 'topological-order' },
  tags: ['design', 'graph', 'topological order', 'depth-first search'],
  topics: ['topological-sort', 'graphs'],
  about: 'Write numbers and sums of other cells into a table, read what a cell is worth now, and refuse formulas that run in a circle.',

  task: [
    'A table has the cells `c0`, `c1` and so on, and at first there is a 0 in each. A formula is a sum of 1 to 8 parts, such as `c3+c5+7`. Each part is a number or the name of a cell, and a cell may be named more than once.',
    'Build the class `Table(cells)`. `write(cell, text)` puts a formula into a cell in place of the old one and returns `true`. But if the cell would then need its own value, directly or by way of other cells, the method returns `false` and nothing changes.',
    '`read(cell)` returns what the cell is worth now, with all later changes in the cells it is built on. Sums can get very large, so return the remainder after dividing by 1,000,000,007.',
  ],
  call: {
    kind: 'class',
    name: 'Table',
    takes: {
      cells: { type: 'int', label: 'Cells in the table', min: 1, max: 1000, most: 6 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 999, least: 1, upTo: 100000, most: 10 },
    },
    does: { write: { takes: { cell: 'int', text: 'string' }, gives: 'bool' }, read: { takes: { cell: 'int' }, gives: 'int' } },
    valid({ cells, calls }) {
      if (calls.some(([, cell]) => cell >= cells)) return `The cells go from 0 to ${cells - 1}.`
      let writes = 0
      for (const [verb, , text] of calls) {
        if (verb !== 'write') continue
        writes++
        if (!FORMULA.test(text)) return 'A formula has 1 to 8 parts with + between them, such as c3+c5+7, and no spaces.'
        if (text.split('+').some((p) => (p[0] === 'c' ? Number(p.slice(1)) >= cells : Number(p) > 1000000000))) return `A formula names cells from c0 to c${cells - 1} and numbers up to 1,000,000,000.`
      }
      if (writes > 2000) return 'At most 2,000 formulas are written.'
    },
  },
  examples: [
    { in: { cells: 4, calls: [['write', 0, '4'], ['write', 1, 'c0+3'], ['write', 2, 'c0+c1+c1'], ['read', 2], ['write', 0, 'c2+1'], ['read', 0], ['write', 0, '10'], ['read', 2], ['write', 1, '6'], ['read', 2]] }, out: [true, true, true, 18, false, 4, true, 36, true, 22], why: '`c1` is 7, so `c2` is 4 + 7 + 7 = 18. `c0` must not use `c2`, because `c2` needs `c0`, and it keeps its 4. With 10 in `c0`, `c1` becomes 13 and `c2` 36. At last `c1` is a plain 6, and `c2` is 10 + 6 + 6.' },
    { in: { cells: 5, calls: [['write', 3, 'c1+c4'], ['write', 4, 'c1+2'], ['write', 1, '5'], ['read', 3], ['write', 4, 'c3'], ['write', 3, '8'], ['write', 4, 'c3'], ['read', 4]] }, out: [true, true, true, 12, false, true, true, 8], why: '`c3` is 5 + 7 = 12. `c4` must not use `c3` as long as `c3` uses `c4`. Once `c3` is a plain 8, the same formula is fine.' },
  ],
  limits: [
    { is: '1 to 1,000 cells', so: 'A chain can lead through all of them, so the walk may go 1,000 calls deep.' },
    { is: 'Up to 100,000 calls', so: 'Working a cell out from scratch at each reading takes hundreds of millions of steps.' },
    { is: 'At most 2,000 formulas are written', so: 'Most calls read. So a change may cost more, as long as reading costs next to nothing.', met: ({ calls }) => calls.filter(([verb]) => verb === 'write').length === 2000 },
    { is: '1 to 8 parts, numbers up to 1,000,000,000', so: 'Eight values below 1,000,000,007 do not fit into 32 bits, so add in 64.', met: ({ calls }) => calls.some(([, , text]) => text?.split('+').length === 8) && calls.some(([, , text]) => text?.includes('1000000000')) },
  ],
  hints: [
    'Draw an arrow from each cell to every cell that uses it. Along which cells does a change run on?',
    'When is a new formula not allowed? If one of the cells it names can be reached from the changed cell along the arrows.',
    'If a cell is built on two others that both change, it has to wait for both. Write a cell down only when the walk has finished all cells behind it. What does this list look like from the back?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'an arrow leads to a cell that uses this one', directed: true }, texts: { type: 'map', label: 'what was written' } },
    *steps() {
      const texts = ['4', 'c0+3', 'c0+c1+c1', '0']
      const draw = (say, tone = {}, paths = {}, mark = {}) => ({ say, graph: graphOf(texts, texts.map((_, i) => valueOf(texts, i)), tone, paths), texts: formulas(texts, mark) })
      yield draw('`c1` names `c0`, and `c2` names both of them. Below each cell is its value: 4, 7 and 18.', {}, {}, { pair: [1, 2] })
      yield draw('`c0` is not allowed to become `c2+1`: to know `c2` you need `c0` first. So nothing changes.', { bad: [0, 2] }, { bad: [[0, 2]] }, { bad: [0] })
      texts[0] = '10'
      yield draw('Now `c0` is 10. Nobody wrote anything into `c1` and `c2`, but both of them change as well.', { now: [0], good: [1, 2] }, { good: [[0, 1], [0, 2], [1, 2]] }, { now: [0] })
      yield draw('`c2` needs the new `c1`: 10 + 13 + 13 = 36. With the old 7 it would be 24, and that is wrong.', { pair: [0, 1], good: [2] }, { pair: [[0, 2], [1, 2]] })
      texts[1] = '6'
      yield draw('`c1` gets a 6 in place of its formula. The arrow from `c0` to `c1` is gone, and `c2` is 10 + 6 + 6 = 22.', { now: [1], good: [2] }, { good: [[1, 2]] }, { now: [1] })
    },
  },
  hidden: [
    { name: 'Nothing was ever written', in: { cells: 1, calls: [['read', 0]] }, breaks: 'A cell without a formula. It holds 0.' },
    { name: 'Two ways of different length', in: { cells: 6, calls: [['write', 5, 'c1+c4'], ['write', 4, 'c3'], ['write', 3, 'c1'], ['write', 1, '7'], ['read', 5]] }, breaks: 'Working out c5 as soon as c1 changes. It is next to c1, but it also waits for c3 and c4.', catches: ['Works cells out by their distance'] },
    { name: 'A cell twice in one sum', in: { cells: 3, calls: [['write', 2, 'c0+c0+1+c0'], ['write', 0, '5'], ['read', 2], ['write', 2, '0'], ['write', 0, 'c2'], ['read', 0]] }, breaks: 'Keeping the named cells as a set for the sum as well. 5 + 5 + 1 + 5 is 16.', catches: ['Counts a cell named twice only once'] },
    { name: 'The old formula is gone', in: { cells: 3, calls: [['write', 1, 'c2+c2'], ['write', 1, '4'], ['write', 2, 'c1+1'], ['read', 2], ['read', 1]] }, breaks: 'Leaving the arrows of the old formula in place. c1 does not use c2 any more, so there is no circle.', catches: ['Leaves the old arrows in place'] },
    { name: 'A circle over four cells', in: { cells: 8, calls: [['write', 1, 'c0'], ['write', 2, 'c1'], ['write', 3, 'c2'], ['write', 0, '6+c3'], ['read', 3], ['write', 0, '6'], ['read', 3]] }, breaks: 'Looking for a circle only between two cells. Here it leads from c0 over c1, c2 and c3.', catches: ['Looks only one step far for a circle'] },
    { name: 'Names itself', in: { cells: 2, calls: [['write', 1, '3'], ['write', 1, 'c1+1'], ['read', 1], ['write', 0, 'c0'], ['read', 0]] }, breaks: 'Forgetting the cell itself. c1+1 in c1 is no counter but the shortest circle.' },
    { name: 'A refused formula leaves no trace', in: { cells: 5, calls: [['write', 0, 'c1'], ['write', 2, 'c0'], ['write', 0, 'c3+c2'], ['write', 3, '50'], ['write', 1, '8'], ['read', 2]] }, breaks: 'Storing the new formula before the check. c0 is still c1, and it still has to follow it.', catches: ['Keeps a formula that was refused'] },
    { name: 'The largest numbers', in: { cells: 1000, calls: [['write', 999, '1000000000+1000000000+c0'], ['write', 0, 'c999'], ['write', 7, 'c999+c999+c999+c999+c999+c999+c999+c999'], ['read', 7]] }, breaks: 'Adding in 32 bits. 2,000,000,000 is a remainder of 999,999,993, and eight of those are almost 8 billion.' },
    { name: 'Each cell twice the one before', size: 60, make: (r, n) => ({ cells: n, calls: [['write', 0, '1'], ...range(1, n).map((i) => ['write', i, `c${i - 1}+c${i - 1}`]), ['read', n - 1], ['write', n >> 1, `c${n - 1}+1`], ['write', 0, '3'], ['read', n - 1]] }), breaks: 'Working a cell out once for every way that leads to it. In the last one that would be more than 10^17 times.', catches: ['Works out only the cell that was written', 'Looks only one step far for a circle', 'Keeps a formula that was refused'] },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip that shows only when formulas are replaced again and again, and when circles are refused in between.', catches: ['Works out only the cell that was written', 'Works cells out by their distance', 'Counts a cell named twice only once', 'Leaves the old arrows in place', 'Looks only one step far for a circle', 'Keeps a formula that was refused'] },
    { name: 'Largest size, read again and again', size: 100000, make: 'worst', breaks: 'Working out the last cell from scratch each time. It is built on all 1,000 cells with 8,000 parts.', catches: ['texts-only'] },
    { name: 'Largest size, changes at the bottom', size: 100000, make: (r, n) => ({ cells: 1000, calls: [...r.shuffle(range(1, 1000)).map((i) => ['write', i, `c${i - 1}+c${r.int(0, i - 1)}+${r.int(0, 1000000000)}`]), ...r.list(n - 999, (i) => (i % 98 === 0 && i < 98 * 1001 ? ['write', i % 196 ? r.int(1, 999) : 0, String(r.int(0, 99))] : ['read', r.int(700, 999)]))] }), breaks: 'Working out from scratch, and also a walk that is not made for 1,000 cells in one chain.', catches: ['texts-only'] },
  ],
  random(r, n = r.int(6, 9)) {
    const small = n <= 10, cells = small ? r.int(3, 5) : 40
    const part = (cell) => (r.chance(small ? 0.75 : 0.85) ? `c${r.chance(small ? 0.25 : 0.1) ? r.int(0, cells - 1) : r.int(0, Math.max(0, cell - 1))}` : String(r.int(0, 20)))
    return { cells, calls: r.list(n, (i) => {
      const cell = r.int(0, cells - 1)
      return i === n - 1 || r.chance(0.35) ? ['read', r.int(cells >> 1, cells - 1)] : ['write', cell, r.list(r.int(1, 3), () => part(cell)).join('+')]
    }) }
  },
  worst(n) {
    const cells = Math.min(1000, Math.max(2, n >> 2))
    return { cells, calls: range(0, n).map((i) => (i < cells ? ['write', i, i ? range(1, 9).map((d) => `c${Math.max(0, i - d)}`).join('+') : '1'] : ['read', cells - 1])) }
  },

  approaches: [
    {
      id: 'texts-only',
      name: 'Keep the texts, work out when read',
      time: 'O(n · s)', space: 'O(s)',
      growth: false,
      cost: 'For n calls, and s parts in all formulas together, up to 8,000. Each reading goes through all formulas the cell is built on, even if nothing has changed since the last time.',
      idea: [
        'Keep nothing but the text of each cell. To read one, take its text apart at each `+`. A number counts as it is. For the name of a cell, work out that one first, in the same way.',
        'Note the value of each cell you have worked out during this reading. Otherwise a cell that is named in many places is worked out again and again, and with each level this can double.',
        'Before a new text is kept, go down from each cell it names. If you come to the cell you are about to write, there would be a circle.',
      ],
      right: 'As long as no circle exists, going from a cell to those it names comes to an end at plain numbers. So each value is the sum of values that are already known. A new circle has to lead through the cell that was just written, and its next cell is one of those it names now. That is why it is enough to go down from them.',
      use: 'When cells are written often and hardly ever read, or as a second program to check the quick one.',
      views: { texts: { type: 'map', label: 'what was written' }, known: { type: 'map', label: 'worked out for this reading' } },
      *steps({ cells, calls }) {
        const texts = Array(cells).fill('0'), out = []
        const draw = (at, say, mark = {}, known = []) => ({ at, say, vars: {}, texts: formulas(texts, mark), known: { pairs: known.map(([c, v]) => [`c${c}`, v]), tone: known.length ? { good: [`c${known.at(-1)[0]}`] } : {} } })
        yield draw('begin', 'Each cell holds the text 0.')
        for (const [verb, cell, text] of calls) {
          if (verb === 'read') {
            const known = new Map(), value = valueOf(texts, cell, known)
            out.push(value)
            yield draw(['sum', ...(known.size > 1 ? ['cell'] : [])], `\`read(${cell})\`: ${known.size > 1 ? `work out first what it is built on: ${[...known].map(([c, v]) => `c${c} = ${v}`).join(', ')}.` : `no other cell is named, and the sum is ${value}.`}`, { pair: [...known.keys()] }, [...known])
            continue
          }
          const named = [...new Set(cellsIn(text))], back = named.find((c) => dependOn(texts, cell).includes(c))
          out.push(back === undefined)
          if (back !== undefined) {
            yield draw([...(back === cell ? [] : ['down']), 'refuse'], `\`write(${cell}, ${text})\`: ${back === cell ? `the formula names c${cell} itself` : `go down from c${back}, and you come to c${cell}`}. That is a circle, so false.`, { bad: [...new Set([cell, back])] })
            continue
          }
          texts[cell] = text
          yield draw([...(named.length ? ['down'] : []), 'keep'], `\`write(${cell}, ${text})\`: ${named.length ? `go down from ${called(named)}. c${cell} does not come up, so the text is kept.` : 'no cell is named, so the text is kept as it is.'}`, { now: [cell], ...(named.length ? { pair: named } : {}) })
        }
        yield draw([], 'All calls are answered. Each reading began at the texts again.')
        return out
      },
      code: {
        python: `
import sys

MOD = 1_000_000_007

def named(text):
    return [int(part[1:]) for part in text.split('+') if part[0] == 'c']

class Table:
    def __init__(self, cells):
        sys.setrecursionlimit(5000)
        self.texts = ['0'] * cells               #@ begin

    def leads_to(self, at, goal, seen):
        if at == goal or at in seen:
            return at == goal
        seen.add(at)
        for other in named(self.texts[at]):      #@ down
            if self.leads_to(other, goal, seen):   #@ down
                return True                      #@ down
        return False

    def write(self, cell, text):
        seen = set()
        for other in named(text):
            if self.leads_to(other, cell, seen):
                return False                     #@ refuse
        self.texts[cell] = text                  #@ keep
        return True

    def work_out(self, cell, known):
        if cell in known:
            return known[cell]
        total = 0                                #@ sum
        for part in self.texts[cell].split('+'):   #@ sum
            if part[0] == 'c':
                total += self.work_out(int(part[1:]), known)   #@ cell
            else:
                total += int(part)               #@ sum
        known[cell] = total % MOD
        return known[cell]

    def read(self, cell):
        return self.work_out(cell, {})
`,
        js: `
const MOD = 1000000007;
const named = (text) => text.split('+').filter((p) => p[0] === 'c').map((p) => +p.slice(1));

class Table {
  constructor(cells) {
    this.texts = Array(cells).fill('0');         //@ begin
  }
  leadsTo(at, goal, seen) {
    if (at === goal || seen.has(at)) return at === goal;
    seen.add(at);
    return named(this.texts[at]).some((other) => this.leadsTo(other, goal, seen));   //@ down
  }
  write(cell, text) {
    const seen = new Set();
    if (named(text).some((other) => this.leadsTo(other, cell, seen))) return false;   //@ refuse
    this.texts[cell] = text;                     //@ keep
    return true;
  }
  workOut(cell, known) {
    if (known.has(cell)) return known.get(cell);
    let sum = 0;                                 //@ sum
    for (const part of this.texts[cell].split('+')) {   //@ sum
      if (part[0] === 'c') sum += this.workOut(+part.slice(1), known);   //@ cell
      else sum += Number(part);                  //@ sum
    }
    known.set(cell, sum % MOD);
    return sum % MOD;
  }
  read(cell) {
    return this.workOut(cell, new Map());
  }
}
`,
        java: `
import java.util.*;

class Table {
  private static final int MOD = 1_000_000_007;
  private final String[] texts;

  Table(int cells) {
    texts = new String[cells];
    Arrays.fill(texts, "0");                     //@ begin
  }

  private static List<Integer> named(String text) {
    List<Integer> cells = new ArrayList<>();
    for (String part : text.split("\\\\+"))
      if (part.charAt(0) == 'c') cells.add(Integer.parseInt(part.substring(1)));
    return cells;
  }

  private boolean leadsTo(int at, int goal, Set<Integer> seen) {
    if (at == goal || !seen.add(at)) return at == goal;
    for (int other : named(texts[at]))           //@ down
      if (leadsTo(other, goal, seen)) return true;   //@ down
    return false;
  }

  boolean write(int cell, String text) {
    Set<Integer> seen = new HashSet<>();
    for (int other : named(text)) if (leadsTo(other, cell, seen)) return false;   //@ refuse
    texts[cell] = text;                          //@ keep
    return true;
  }

  private int workOut(int cell, Map<Integer, Integer> known) {
    if (known.containsKey(cell)) return known.get(cell);
    long sum = 0;                                //@ sum
    for (String part : texts[cell].split("\\\\+")) {   //@ sum
      if (part.charAt(0) == 'c') sum += workOut(Integer.parseInt(part.substring(1)), known);   //@ cell
      else sum += Long.parseLong(part);          //@ sum
    }
    known.put(cell, (int) (sum % MOD));
    return (int) (sum % MOD);
  }

  int read(int cell) { return workOut(cell, new HashMap<>()); }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

class Table {
  static constexpr int MOD = 1000000007;
  vector<string> texts;

  static vector<string> parts(const string& text) {
    vector<string> all;
    stringstream in(text);
    for (string part; getline(in, part, '+');) all.push_back(part);
    return all;
  }

  bool leadsTo(const string& part, int goal, unordered_set<int>& seen) {
    if (part[0] != 'c') return false;
    int at = stoi(part.substr(1));
    if (at == goal || !seen.insert(at).second) return at == goal;
    for (const string& other : parts(texts[at]))   //@ down
      if (leadsTo(other, goal, seen)) return true;   //@ down
    return false;
  }

  int workOut(int cell, unordered_map<int, int>& known) {
    if (known.count(cell)) return known[cell];
    long long sum = 0;                           //@ sum
    for (const string& part : parts(texts[cell])) {   //@ sum
      if (part[0] == 'c') sum += workOut(stoi(part.substr(1)), known);   //@ cell
      else sum += stoll(part);                   //@ sum
    }
    return known[cell] = sum % MOD;
  }

 public:
  Table(int cells) : texts(cells, "0") {}        //@ begin

  bool write(int cell, string text) {
    unordered_set<int> seen;
    for (const string& part : parts(text)) if (leadsTo(part, cell, seen)) return false;   //@ refuse
    texts[cell] = text;                          //@ keep
    return true;
  }

  int read(int cell) {
    unordered_map<int, int> known;
    return workOut(cell, known);
  }
};
`,
      },
    },
    {
      id: 'push-changes-on',
      name: 'Keep the values, push changes on',
      time: 'O(n + w · s)', space: 'O(s)',
      growth: false,
      cost: 'For n calls, w of them writes, and s parts in all formulas. A write looks only at the cells that depend on it, twice at most. That can be all of them. Reading is one look into a list.',
      idea: [
        'Keep the value of each cell, and for each cell the set of those that **use** it. These are the arrows along which a change runs on.',
        'When a cell is written, walk from it along all arrows. This finds every cell that depends on it. If the new formula names one of these, or the cell itself, it would be a circle: return `false` and leave everything as it is.',
        'In the walk, write a cell down when all cells behind it are finished. Read from the back, this list begins with the changed cell, and each cell comes after everything it needs.',
        'Take the arrows of the old formula out, draw those of the new one, and work out the cells in this order, each one once.',
      ],
      right: 'If b uses a and both depend on the changed cell, b is written down before a: the walk reaches b from a, or b was finished earlier. The third possibility, that b is still open while the walk is at a, would mean a circle, and there is none. So from the back a always comes before b, and b is worked out with the new value. Cells outside the list use none that changes.',
      use: 'Whenever values are read much more often than formulas are changed. Build tools and pages that redraw themselves work in the same way.',
      views: { graph: { type: 'graph', label: 'an arrow leads to a cell that uses this one', directed: true }, texts: { type: 'map', label: 'what was written' } },
      *steps({ cells, calls }) {
        const texts = Array(cells).fill('0'), values = Array(cells).fill(0), out = []
        const draw = (at, say, tone = {}, paths = {}, mark = {}) => ({ at, say, vars: {}, graph: graphOf(texts, values, tone, paths), texts: formulas(texts, mark) })
        const into = (cell) => [...new Set(cellsIn(texts[cell]))].map((c) => [c, cell])
        yield draw('begin', 'Each cell holds 0, and nobody uses another one. The values are below the cells.')
        for (const [verb, cell, text] of calls) {
          if (verb === 'read') {
            out.push(values[cell])
            yield draw('read', `\`read(${cell})\`: the value is there already, ${values[cell]}.`, { good: [cell] })
            continue
          }
          const order = dependOn(texts, cell), rest = order.slice(1), named = [...new Set(cellsIn(text))], back = named.find((c) => order.includes(c))
          const inside = texts.flatMap((t, u) => [...new Set(cellsIn(t))].filter((c) => order.includes(c)).map((c) => [c, u]))
          const found = rest.length ? `the walk along the arrows finds ${called(rest)}.` : 'no other cell depends on it.'
          out.push(back === undefined)
          if (back !== undefined) {
            yield draw(['parse', 'walk', 'refuse'], `\`write(${cell}, ${text})\`: ${back === cell ? 'the formula names the cell itself' : `${found} The formula names c${back}, so it would be a circle`}. Return false.`, { bad: [...new Set([cell, back])], pair: rest.filter((c) => c !== back) }, { pair: inside })
            continue
          }
          yield draw(['parse', 'walk'], `\`write(${cell}, ${text})\`: ${found} ${!named.length ? 'The formula names no cell.' : rest.length ? 'None of them is named, so the formula is fine.' : 'The formula does not name the cell itself, so it is fine.'}`, { now: [cell], pair: rest }, { pair: inside })
          const had = cellsIn(texts[cell]).length
          texts[cell] = text
          for (const [i, c] of order.entries()) {
            values[c] = valueOf(texts, c)
            const say = i ? `c${c} has everything it needs now: ${sumOf(texts, c)}.` : `${named.length ? `Draw the arrow${named.length > 1 ? 's' : ''} from ${called(named)}${had ? ' in place of the old' : ''}. ` : had ? 'The old arrows go. ' : ''}c${c} is worth ${sumOf(texts, c)}.`
            yield draw(i ? 'again' : ['arrows', 'again'], say, { now: [c], good: order.slice(0, i) }, { now: into(c) }, { now: [c] })
          }
        }
        yield draw([], 'All calls are answered. Reading was one look each time.')
        return out
      },
      code: {
        python: `
import sys

MOD = 1_000_000_007

class Table:
    def __init__(self, cells):
        sys.setrecursionlimit(5000)
        self.value = [0] * cells                 #@ begin
        self.plain = [0] * cells                 # sum of the numbers in a formula
        self.named = [[] for _ in range(cells)]  # cells named in a formula
        self.users = [set() for _ in range(cells)]   #@ begin

    def walk(self, cell, seen, order):
        seen.add(cell)                           #@ walk
        for user in self.users[cell]:            #@ walk
            if user not in seen:                 #@ walk
                self.walk(user, seen, order)     #@ walk
        order.append(cell)                       #@ walk

    def write(self, cell, text):
        parts = text.split('+')                  #@ parse
        named = [int(part[1:]) for part in parts if part[0] == 'c']   #@ parse
        plain = sum(int(part) for part in parts if part[0] != 'c')    #@ parse
        seen, order = set(), []
        self.walk(cell, seen, order)
        if any(other in seen for other in named):
            return False                         #@ refuse
        for other in self.named[cell]:           #@ arrows
            self.users[other].discard(cell)      #@ arrows
        for other in named:                      #@ arrows
            self.users[other].add(cell)          #@ arrows
        self.named[cell] = named
        self.plain[cell] = plain
        for c in reversed(order):                #@ again
            total = self.plain[c]                #@ again
            for other in self.named[c]:          #@ again
                total += self.value[other]       #@ again
            self.value[c] = total % MOD          #@ again
        return True

    def read(self, cell):
        return self.value[cell]                  #@ read
`,
        js: QUICK,
        java: `
import java.util.*;

class Table {
  private static final int MOD = 1_000_000_007;
  private final long[] value, plain;             // plain: sum of the numbers in a formula
  private final List<List<Integer>> named = new ArrayList<>();   // cells named in a formula
  private final List<Set<Integer>> users = new ArrayList<>();    //@ begin

  Table(int cells) {
    value = new long[cells];                     //@ begin
    plain = new long[cells];
    for (int i = 0; i < cells; i++) {
      named.add(new ArrayList<>());
      users.add(new HashSet<>());                //@ begin
    }
  }

  private void walk(int cell, Set<Integer> seen, List<Integer> order) {
    seen.add(cell);                              //@ walk
    for (int user : users.get(cell))             //@ walk
      if (!seen.contains(user)) walk(user, seen, order);   //@ walk
    order.add(cell);                             //@ walk
  }

  boolean write(int cell, String text) {
    List<Integer> cells = new ArrayList<>(), order = new ArrayList<>();
    long sum = 0;
    for (String part : text.split("\\\\+")) {      //@ parse
      if (part.charAt(0) == 'c') cells.add(Integer.parseInt(part.substring(1)));   //@ parse
      else sum += Long.parseLong(part);          //@ parse
    }
    Set<Integer> seen = new HashSet<>();
    walk(cell, seen, order);
    for (int other : cells) if (seen.contains(other)) return false;   //@ refuse
    for (int other : named.get(cell)) users.get(other).remove(cell);   //@ arrows
    for (int other : cells) users.get(other).add(cell);   //@ arrows
    named.set(cell, cells);
    plain[cell] = sum;
    Collections.reverse(order);                  //@ again
    for (int c : order) {                        //@ again
      value[c] = plain[c];                       //@ again
      for (int other : named.get(c)) value[c] += value[other];   //@ again
      value[c] %= MOD;                           //@ again
    }
    return true;
  }

  int read(int cell) { return (int) value[cell]; }   //@ read
}
`,
        cpp: `
#include <set>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

class Table {
  static constexpr int MOD = 1000000007;
  vector<long long> value, plain;       // plain: sum of the numbers in a formula
  vector<vector<int>> named;            // cells named in a formula
  vector<set<int>> users;                        //@ begin

  void walk(int cell, vector<bool>& seen, vector<int>& order) {
    seen[cell] = true;                           //@ walk
    for (int user : users[cell])                 //@ walk
      if (!seen[user]) walk(user, seen, order);  //@ walk
    order.push_back(cell);                       //@ walk
  }

 public:
  Table(int cells) : value(cells), plain(cells), named(cells), users(cells) {}   //@ begin

  bool write(int cell, string text) {
    vector<int> cells, order;
    long long sum = 0;
    stringstream in(text);
    for (string part; getline(in, part, '+');) {   //@ parse
      if (part[0] == 'c') cells.push_back(stoi(part.substr(1)));   //@ parse
      else sum += stoll(part);                   //@ parse
    }
    vector<bool> seen(value.size());
    walk(cell, seen, order);
    for (int other : cells) if (seen[other]) return false;   //@ refuse
    for (int other : named[cell]) users[other].erase(cell);   //@ arrows
    for (int other : cells) users[other].insert(cell);       //@ arrows
    named[cell] = cells;
    plain[cell] = sum;
    for (int i = order.size() - 1; i >= 0; i--) {   //@ again
      int c = order[i];                          //@ again
      value[c] = plain[c];                       //@ again
      for (int other : named[c]) value[c] += value[other];   //@ again
      value[c] %= MOD;                           //@ again
    }
    return true;
  }

  int read(int cell) { return value[cell]; }     //@ read
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Works out only the cell that was written', js: flaw(['for (const c of order.reverse())', 'for (const c of [cell])']) },
    { name: 'Works cells out by their distance', js: flaw(['this.walk(cell, seen, order);\n    if', 'const line = [cell];\n    seen.add(cell);\n    for (const c of line) for (const u of this.users[c]) if (!seen.has(u)) { seen.add(u); line.push(u); }\n    order.push(...line.reverse());\n    if']) },
    { name: 'Counts a cell named twice only once', js: flaw(['this.named[cell] = named;', 'this.named[cell] = [...new Set(named)];']) },
    { name: 'Leaves the old arrows in place', js: flaw(['for (const other of this.named[cell]) this.users[other].delete(cell);', '']) },
    { name: 'Looks only one step far for a circle', js: flaw(['seen.has(other))) return false;', 'other === cell || this.users[cell].has(other))) return false;']) },
    { name: 'Keeps a formula that was refused', js: flaw(['    if (named.some(', '    const old = this.named[cell];\n    this.named[cell] = named;\n    this.plain[cell] = plain;\n    if (named.some('], ['for (const other of this.named[cell]) this.users', 'for (const other of old) this.users']) },
  ],
  mistakes: [
    { title: 'The change stops too early', text: 'A cell that uses the changed one gets a new value, and with that it is a changed cell itself. So go on to all cells that can be reached, not only to those right behind the first one.', wrong: 'Works out only the cell that was written', shows: { cells: 3, calls: [['write', 2, 'c0+1'], ['write', 0, '7'], ['read', 2]] } },
    { title: 'Level by level is the wrong order', text: 'A walk in rings, nearest cells first, seems natural. But a cell can be next to the changed one and also be built on another that is further away. Then it is worked out with an old value. What counts is that everything it needs is finished.', wrong: 'Works cells out by their distance', shows: { cells: 4, calls: [['write', 3, 'c0+c2'], ['write', 2, 'c0'], ['write', 0, '9'], ['read', 3]] } },
    { title: 'Old arrows', text: 'If a cell gets a new formula, those it named before no longer matter to it. With their arrows still in place you work out too much, and even worse, you see circles that are long gone.', wrong: 'Leaves the old arrows in place', shows: { cells: 2, calls: [['write', 0, 'c1'], ['write', 0, '4'], ['write', 1, 'c0']] } },
    { title: 'Half a refusal', text: 'Check first and change afterwards. If the new formula is already in its place when you notice the circle, you have to bring back the old one, its arrows and all values.', wrong: 'Keeps a formula that was refused', shows: { cells: 3, calls: [['write', 0, 'c1+2'], ['write', 0, 'c0+c2'], ['write', 1, '5'], ['read', 0]] } },
  ],
  questions: [
    { q: 'Why does one walk answer both questions?', a: 'The cells that depend on the changed one are exactly those that must not be named in its formula, and they are also the ones to work out again. The order in which the walk leaves them, read from the back, is a right order.' },
    { q: 'What if formulas are written often, but hardly anybody reads?', a: 'Then mark the cells that depend on a change as out of date instead of working them out, and stop at cells that are marked already. Work out a marked cell only when it is read. Many changes in a row then cost little.' },
    { q: 'How can you stop a change that changes nothing?', a: 'If a cell gets the same value as before, those behind it need no work on its account. Keep a mark for each cell whether one of its parts really changed, and skip it if not. The order has to stay the same.' },
    { q: 'How would you allow sums over a whole block of cells?', a: 'Do not draw an arrow from each cell of the block. Put a helper cell in between that stands for the block, or cut blocks into halves as in a segment tree. Then one value is named in a few sums only.' },
  ],
  related: ['order-tasks-by-what-they-need', 'is-there-a-circle-of-arrows', 'link-that-closes-a-circle', 'undo-and-redo', 'folders-and-files'],
}
