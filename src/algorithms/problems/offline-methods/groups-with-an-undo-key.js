const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const bricks = (list) => `${list.length === 1 ? 'brick' : 'bricks'} ${words(list)}`
// The joints that are there after the first k calls
function joints(calls, k) {
  const there = []
  for (const [verb, a, b] of calls.slice(0, k)) { if (verb === 'plug') there.push([a, b]); if (verb === 'undo') there.pop() }
  return there
}
function pieceOf(start, there) {
  const seen = [start]
  for (const x of seen) for (const [a, b] of there) {
    if (a === x && !seen.includes(b)) seen.push(b)
    if (b === x && !seen.includes(a)) seen.push(a)
  }
  return seen.sort((a, b) => a - b)
}
// Places for up to eight bricks, two rows
const spots = (n) => range(0, n).map((i) => (n < 6 ? [[0, 0], [1, 0.75], [2, 0.75], [3, 0], [1.5, 0]][i] : [i % 4, i < 4 ? 0 : 0.8]))
const table = (n, there, more = {}) => ({ nodes: range(0, n), edges: there, pos: spots(n), ...more })
const said = ([verb, ...x]) => `${verb}(${x.join(', ')})`

export default {
  rank: 625,
  title: 'Groups with an undo key',
  known: ['union-find with rollback', 'union by size'],
  also: ['dsu with rollback', 'disjoint set union with undo', 'offline dynamic connectivity', 'persistent union-find'],
  level: 'hard',
  sections: ['graph-search', 'design'],
  tags: ['union-find', 'stack', 'design', 'graph'],
  topics: ['dsu', 'stacks'],
  about: 'Points are linked, the last link is taken back, and in between comes the question whether two points hang together. All of it quickly.',

  task: [
    'In a program for building models lie `n` bricks on a table, numbered from 0 to `n - 1`. Bricks that are plugged together move as one piece. Write a class `BrickTable(n)` with three operations.',
    '`plug(a, b)` makes a joint between two bricks. `undo()` takes back the last joint that is still there. If there is none, nothing happens. `together(a, b)` returns whether the two bricks belong to the same piece at this moment, directly or by way of other bricks.',
    'A joint between two bricks that already belong to one piece is a joint like any other, and it takes an `undo` of its own to remove it. Both bricks of a call are always different.',
  ],
  call: {
    kind: 'class',
    name: 'BrickTable',
    takes: {
      n: { type: 'int', label: 'Bricks', min: 2, max: 25000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 24999, least: 1, upTo: 50000, most: 14 },
    },
    does: { plug: { takes: { a: 'int', b: 'int' } }, undo: {}, together: { takes: { a: 'int', b: 'int' }, gives: 'bool' } },
    valid({ n, calls }) {
      for (const [verb, a, b] of calls) {
        if (verb === 'undo') continue
        if (Math.max(a, b) >= n) return `There is no brick ${Math.max(a, b)}. With ${n} bricks the last one is ${n - 1}.`
        if (a === b) return `${verb} ${a} ${b}: take two different bricks.`
      }
    },
  },
  examples: [
    { in: { n: 5, calls: [['plug', 0, 1], ['plug', 2, 3], ['plug', 1, 2], ['together', 3, 0], ['undo'], ['together', 3, 2], ['plug', 1, 0], ['undo'], ['together', 2, 3], ['undo'], ['together', 2, 3]] }, out: [null, null, null, true, null, true, null, null, true, null, false], why: 'There are 5 bricks. The first undo takes back the joint 1 to 2, the second one the joint 1 to 0, which had changed nothing. Only the third one parts 2 and 3.' },
    { in: { n: 4, calls: [['undo'], ['plug', 0, 1], ['plug', 1, 2], ['together', 0, 2], ['undo'], ['together', 0, 2], ['together', 1, 0]] }, out: [null, null, null, true, null, false, true], why: 'There are 4 bricks. The first undo finds nothing to take back. The second one parts 2 from the other two.' },
  ],
  limits: [
    { is: '2 to 25,000 bricks', so: 'Copying all groups before every joint would be 25,000 entries each time.' },
    { is: '1 to 50,000 calls', so: 'Every call has to be quick on its own. One that is dear can be taken back and made again, thousands of times.' },
    { is: 'More calls of undo than there are joints are possible', met: ({ calls }) => { let there = 0; return calls.some(([verb]) => { if (verb === 'plug') there++; else if (verb === 'undo') { if (!there) return true; there-- } return false }) } },
  ],
  hints: [
    'What exactly changes in your notes when two pieces are joined? If you write down just that, an undo can put the old state back.',
    'The usual union-find shortens its ways while it looks for a top. What happens to an arrow that was moved up when the join above it is taken back?',
    'If you leave out the shortening, how long can a way get when the smaller piece is always hung below the larger one? And how many entries does a join change then?',
  ],
  asks: {
    views: { table: { type: 'graph', label: 'bricks and joints' }, answers: { type: 'map', label: 'answers' } },
    *steps({ n, calls }) {
      const draw = (say, k, more, pairs = []) => ({ say, vars: {}, table: table(n, joints(calls, k), more), answers: { pairs, tone: pairs.length ? { [pairs.at(-1)[1] ? 'good' : 'bad']: [pairs.at(-1)[0]] } : {} } })
      yield draw('Five loose bricks lie on the table.', 0)
      yield draw('Three joints are made: 0 to 1, 2 to 3, and then 1 to 2. Now four bricks hang together as one piece.', 3, { tone: { pair: [0, 1, 2, 3] } })
      yield draw('together(3, 0) is true. There is no joint between the two, but they hang together by way of 2 and 1.', 4, { tone: { good: [0, 3], pair: [1, 2] } }, [['3 and 0', true]])
      yield draw('undo() takes back the last joint, the one from 1 to 2. The other two stay.', 5, { tone: { now: [1, 2] } }, [['3 and 0', true]])
      yield draw('together(3, 2) is still true. Then plug(1, 0) makes a second joint between bricks that are together anyway. It changes no answer, but it is there.', 7, { tone: { now: [0, 1] }, paths: { now: [[1, 0]] } }, [['3 and 0', true], ['3 and 2', true]])
      yield draw('So the next undo() takes this one back and nothing else. 2 and 3 are still together.', 9, { tone: { good: [2, 3] } }, [['3 and 0', true], ['3 and 2', true], ['2 and 3', true]])
      yield draw('One more undo() removes the joint 2 to 3, and together(2, 3) is false. Only the calls of `together` return something.', 11, { tone: { bad: [2, 3] } }, [['3 and 0', true], ['3 and 2', true], ['2 and 3', false]])
    },
  },
  cases: [
    { name: 'A single question', in: { n: 2, calls: [['together', 0, 1]] } },
    { name: 'Nothing to take back', in: { n: 2, calls: [['undo'], ['undo'], ['together', 0, 1], ['plug', 0, 1], ['together', 1, 0]] } },
    { name: 'Everything taken back', in: { n: 3, calls: [['plug', 0, 1], ['plug', 1, 2], ['undo'], ['undo'], ['undo'], ['together', 0, 1], ['together', 1, 2]] } },
    { name: 'The same joint twice', in: { n: 3, calls: [['plug', 0, 1], ['plug', 0, 1], ['undo'], ['together', 0, 1], ['undo'], ['together', 0, 1]] } },
    { name: 'A ring, opened at its last joint', in: { n: 4, calls: [['plug', 0, 1], ['plug', 1, 2], ['plug', 2, 3], ['plug', 3, 0], ['undo'], ['together', 0, 3], ['undo'], ['together', 0, 3], ['together', 0, 2]] } },
    { name: 'Plugged, undone and plugged elsewhere', in: { n: 5, calls: [['plug', 0, 1], ['plug', 2, 3], ['undo'], ['plug', 3, 1], ['together', 3, 0], ['together', 2, 3], ['undo'], ['together', 3, 1]] } },
    { name: 'Questions before each undo', in: { n: 8, calls: [['plug', 0, 1], ['plug', 2, 3], ['plug', 0, 2], ['plug', 4, 5], ['plug', 6, 7], ['plug', 4, 6], ['plug', 0, 4], ['together', 7, 3], ['undo'], ['together', 7, 4], ['undo'], ['together', 7, 6], ['together', 5, 6], ['together', 3, 1]] } },
    { name: 'A large piece below a small one', in: { n: 6, calls: [['plug', 0, 1], ['plug', 0, 2], ['plug', 0, 3], ['plug', 5, 1], ['together', 5, 3], ['undo'], ['together', 5, 0], ['together', 2, 3], ['together', 1, 2]] } },
    { name: 'Brick 0 leaves a piece that grows on', in: { n: 6, calls: [['plug', 1, 2], ['plug', 0, 1], ['together', 0, 2], ['undo'], ['together', 0, 2], ['plug', 3, 4], ['plug', 3, 5], ['plug', 3, 1], ['together', 2, 5], ['together', 0, 5]] } },
    { name: 'A useless joint between two useful ones', in: { n: 4, calls: [['plug', 0, 1], ['plug', 1, 2], ['plug', 2, 0], ['plug', 2, 3], ['undo'], ['undo'], ['together', 0, 2], ['together', 0, 3], ['undo'], ['together', 0, 2]] } },
    { name: 'Questions before one undo', in: { n: 4, calls: [['plug', 3, 2], ['together', 1, 2], ['plug', 3, 2], ['plug', 0, 1], ['plug', 3, 2], ['together', 3, 2], ['plug', 1, 2], ['together', 0, 2], ['undo'], ['together', 1, 2]] } },
  ],
  large: [2000, 50000],
  random(r, size) {
    const n = size ? size >> 1 : r.int(3, 6), pair = () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }
    return { n, calls: r.list(size ?? r.int(5, 14), () => { const x = r.int(1, 100); return x <= (size ? 60 : 48) ? ['plug', ...pair()] : x <= (size ? 75 : 66) ? ['undo'] : ['together', ...pair()] }) }
  },
  // Two pieces of a quarter each, joined and parted over and over again
  worst(size) {
    const n = size >> 1, half = n >> 1, calls = []
    for (let i = 1; i < half; i++) calls.push(['plug', i - 1, i], ['plug', half + i - 1, half + i])
    for (let i = 0; calls.length < size; i++) calls.push([['plug', i % half, half + (i % half)], ['together', 0, 2 * half - 1], ['undo']][i % 3])
    return { n, calls: calls.slice(0, size) }
  },

  approaches: [
    {
      id: 'search-the-joints',
      name: 'Keep the joints and search for each question',
      time: 'O(q · (n + q))', space: 'O(n + q)',
      cost: 'plug and undo change two short lists. But with q calls there can be about q joints, and each question may walk along all of them.',
      idea: [
        'Every brick has a list of the bricks it is plugged to. `plug` writes one entry at the end of two lists, and a stack keeps the joints in their order. `undo` takes the last joint from the stack. Its two entries are the last ones in their lists, so they come off at the end.',
        '`together` starts at one brick and walks from neighbour to neighbour until it meets the other brick or finds nothing new.',
      ],
      right: 'Joints are taken back in the opposite order in which they were made, so the entry of the last joint always stands at the end of its lists. That way the lists hold exactly the joints that are there now, and the walk reaches every brick of the piece and no other.',
      use: 'For small tables, or when joints are made and undone all the time and hardly anybody asks.',
      views: { table: { type: 'graph', label: 'bricks and joints' }, stack: { type: 'stack', label: 'joints in the order they were made' } },
      *steps({ n, calls }) {
        const out = [], there = []
        const draw = (at, say, more, top) => ({ at, say, vars: {}, table: table(n, there, more), stack: { cells: there.map(([a, b]) => `${a}-${b}`), tone: top ? { now: [there.length - 1] } : {} } })
        yield draw('begin', `${n} loose bricks. Keep only the joints themselves, and look at them when somebody asks.`)
        for (const call of calls) {
          const [verb, a, b] = call
          if (verb === 'plug') {
            there.push([a, b])
            out.push(null)
            yield draw('plug', `${said(call)}: ${a} and ${b} write each other into their lists. The joint goes on top of the stack.`, { tone: { now: [a, b] }, paths: { now: [[a, b]] } }, true)
          } else if (verb === 'undo') {
            const last = there.pop()
            out.push(null)
            yield draw(last ? ['undo', 'off'] : 'undo', last ? `undo(): the last joint was ${last[0]} to ${last[1]}. It comes off the stack and out of both lists.` : 'undo(): there is no joint, so nothing happens.', last ? { tone: { now: last } } : {})
          } else {
            const seen = pieceOf(a, there), found = seen.includes(b), others = seen.filter((x) => x !== a)
            out.push(found)
            yield draw(['walk', 'answer'], `${said(call)}: walk along the joints from ${a}. ${others.length ? `That leads to ${words(others)}` : 'There are none'}${found ? `, and ${b} is among them: true.` : `${others.length ? `, but not to ${b}` : ''}: false.`}`, { tone: { pair: others.filter((x) => x !== b), now: [a], [found ? 'good' : 'bad']: [b] } })
          }
        }
        yield draw('answer', 'All calls are done. Every question walked anew, even when nothing had changed since the last one.')
        return out
      },
      code: {
        python: `
class BrickTable:
    def __init__(self, n):
        self.near = [[] for _ in range(n)]       #@ begin
        self.joints = []                         #@ begin

    def plug(self, a, b):
        self.near[a].append(b)                   #@ plug
        self.near[b].append(a)                   #@ plug
        self.joints.append((a, b))               #@ plug

    def undo(self):
        if self.joints:                          #@ undo
            a, b = self.joints.pop()             #@ off
            self.near[a].pop()                   #@ off
            self.near[b].pop()                   #@ off

    def together(self, a, b):
        seen, waiting = {a}, [a]
        while waiting:                           #@ walk
            for other in self.near[waiting.pop()]:   #@ walk
                if other not in seen:
                    seen.add(other)
                    waiting.append(other)
        return b in seen                         #@ answer
`,
        js: `
class BrickTable {
  constructor(n) {
    this.near = Array.from({ length: n }, () => []);   //@ begin
    this.joints = [];                            //@ begin
  }

  plug(a, b) {
    this.near[a].push(b);                        //@ plug
    this.near[b].push(a);                        //@ plug
    this.joints.push([a, b]);                    //@ plug
  }

  undo() {
    if (this.joints.length === 0) return;        //@ undo
    const [a, b] = this.joints.pop();            //@ off
    this.near[a].pop();                          //@ off
    this.near[b].pop();                          //@ off
  }

  together(a, b) {
    const seen = Array(this.near.length).fill(false), waiting = [a];
    seen[a] = true;
    while (waiting.length) {                     //@ walk
      for (const other of this.near[waiting.pop()]) {   //@ walk
        if (!seen[other]) {
          seen[other] = true;
          waiting.push(other);
        }
      }
    }
    return seen[b];                              //@ answer
  }
}
`,
        java: `
import java.util.*;

class BrickTable {
  private final List<List<Integer>> near = new ArrayList<>();   //@ begin
  private final Deque<int[]> joints = new ArrayDeque<>();   //@ begin

  BrickTable(int n) {
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
  }

  void plug(int a, int b) {
    near.get(a).add(b);                          //@ plug
    near.get(b).add(a);                          //@ plug
    joints.push(new int[] {a, b});               //@ plug
  }

  void undo() {
    if (joints.isEmpty()) return;                //@ undo
    for (int brick : joints.pop()) {             //@ off
      List<Integer> list = near.get(brick);
      list.remove(list.size() - 1);              //@ off
    }
  }

  boolean together(int a, int b) {
    boolean[] seen = new boolean[near.size()];
    Deque<Integer> waiting = new ArrayDeque<>();
    waiting.push(a);
    seen[a] = true;
    while (!waiting.isEmpty()) {                 //@ walk
      for (int other : near.get(waiting.pop())) {   //@ walk
        if (!seen[other]) {
          seen[other] = true;
          waiting.push(other);
        }
      }
    }
    return seen[b];                              //@ answer
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class BrickTable {
  vector<vector<int>> near;                      //@ begin
  vector<pair<int, int>> joints;                 //@ begin

 public:
  BrickTable(int n) : near(n) {}

  void plug(int a, int b) {
    near[a].push_back(b);                        //@ plug
    near[b].push_back(a);                        //@ plug
    joints.push_back({a, b});                    //@ plug
  }

  void undo() {
    if (joints.empty()) return;                  //@ undo
    auto [a, b] = joints.back();
    joints.pop_back();                           //@ off
    near[a].pop_back();                          //@ off
    near[b].pop_back();                          //@ off
  }

  bool together(int a, int b) {
    vector<bool> seen(near.size());
    vector<int> waiting = {a};
    seen[a] = true;
    while (!waiting.empty()) {                   //@ walk
      int brick = waiting.back();
      waiting.pop_back();
      for (int other : near[brick]) {            //@ walk
        if (!seen[other]) {
          seen[other] = true;
          waiting.push_back(other);
        }
      }
    }
    return seen[b];                              //@ answer
  }
};
`,
      },
    },
    {
      id: 'rename-the-smaller-piece',
      name: 'Rename the smaller piece, and rename it back',
      time: 'O(n · q)', space: 'O(n log n + q)',
      cost: 'A question is one comparison. A joint renames up to n / 2 bricks, and so does its undo. Whoever makes and undoes the same large joint all day pays it each time. The old lists are kept, so a brick can stand in up to 15 of them.',
      idea: [
        'Every brick carries the name of its piece, and at the start each is a piece of its own. Two bricks are together if they carry the same name. When two pieces are plugged together, all bricks of the smaller one get the name of the larger one.',
        'For the undo a stack notes which name was given up for which. The members of the small piece are remembered in a list of their own, so they get their old name back. If a joint changed nothing, the stack gets an empty note, so that every `undo` finds exactly its own joint.',
      ],
      right: 'After each joint all bricks of a piece carry one name, and different pieces carry different names. An undo comes when all later joints have been taken back, so the names are just as they were right after the joint in question. Giving the noted bricks their old name leads exactly to the state before it.',
      use: 'When questions are far more frequent than joints. Without an undo it is quick in total: a brick is renamed at most 14 times, as its piece at least doubles each time. **With an undo this breaks**, since the same renaming can come again and again.',
      views: { table: { type: 'graph', label: 'bricks and joints' }, names: { type: 'row', label: 'the name of the piece of each brick' }, changes: { type: 'stack', label: 'changes: old name, new name' } },
      *steps({ n, calls }) {
        const piece = range(0, n), members = piece.map((x) => [x]), changes = [], there = [], out = []
        const draw = (at, say, more = {}, own = {}) => ({ at, say, vars: {}, table: table(n, there, more), names: { cells: piece, tone: own }, changes: { cells: changes.map((c) => (c ? `${c[1]}→${c[0]}` : 'none')), tone: more.top ? { now: [changes.length - 1] } : {} } })
        const show = (at, say, tone, own, top, paths) => ({ ...draw(at, say, { tone, ...(paths ? { paths } : {}) }, own), changes: { cells: changes.map((c) => (c ? `${c[1]}→${c[0]}` : 'none')), tone: top ? { now: [changes.length - 1] } : {} } })
        yield draw('begin', `${n} loose bricks. Each one is a piece of its own and carries its own number as the name of the piece.`)
        for (const call of calls) {
          const [verb, a, b] = call
          if (verb === 'together') {
            const same = piece[a] === piece[b]
            out.push(same)
            yield show('ask', `${said(call)}: ${a} carries the name ${piece[a]}, ${b} carries ${piece[b]}. ${same ? 'The same name, so true.' : 'Different names, so false.'}`, { [same ? 'good' : 'bad']: [a, b] }, { [same ? 'good' : 'bad']: [a, b] })
            continue
          }
          out.push(null)
          if (verb === 'plug') {
            let x = piece[a], y = piece[b]
            there.push([a, b])
            if (x === y) {
              changes.push(null)
              yield show('same', `${said(call)}: both carry the name ${x} already. Nothing to rename, but an empty note goes on the stack, for the undo.`, { now: [a, b] }, { now: [a, b] }, true, { now: [[a, b]] })
              continue
            }
            if (members[x].length < members[y].length) [x, y] = [y, x]
            for (const z of members[y]) { piece[z] = x; members[x].push(z) }
            changes.push([x, y])
            yield show('rename', `${said(call)}: the piece ${y} ${members[y].length * 2 === members[x].length ? 'is as large as' : 'is smaller than'} the piece ${x}. So ${bricks([...members[y]].sort((p, q) => p - q))} ${members[y].length === 1 ? 'gets' : 'get'} the name ${x}.`, { now: members[y] }, { now: members[y] }, true, { now: [[a, b]] })
            continue
          }
          if (!changes.length) { yield draw('undo', 'undo(): the stack is empty, so nothing happens.'); continue }
          const change = changes.pop()
          there.pop()
          if (!change) { yield draw('undo', 'undo(): the note on top was empty. That joint had renamed nobody, so nobody is renamed back.'); continue }
          const [x, y] = change
          members[x].length -= members[y].length
          for (const z of members[y]) piece[z] = y
          yield show('back', `undo(): the note says that ${y} had become ${x}. So ${bricks([...members[y]].sort((p, q) => p - q))} ${members[y].length === 1 ? 'gets its' : 'get their'} old name ${y} back.`, { now: members[y] }, { now: members[y] })
        }
        yield draw('ask', 'All calls are done. The questions were cheap, but every joint and every undo had to touch all bricks of the smaller piece.')
        return out
      },
      code: {
        python: `
class BrickTable:
    def __init__(self, n):
        self.piece = list(range(n))              #@ begin
        self.members = [[i] for i in range(n)]   #@ begin
        self.changes = []                        #@ begin

    def plug(self, a, b):
        x, y = self.piece[a], self.piece[b]
        if x == y:
            self.changes.append(None)            #@ same
            return
        if len(self.members[x]) < len(self.members[y]):
            x, y = y, x
        for brick in self.members[y]:
            self.piece[brick] = x                #@ rename
        self.members[x] += self.members[y]       #@ rename
        self.changes.append((x, y))              #@ rename

    def undo(self):
        change = self.changes.pop() if self.changes else None   #@ undo
        if change is None:
            return
        x, y = change
        for brick in self.members[y]:
            self.piece[brick] = y                #@ back
        del self.members[x][-len(self.members[y]):]   #@ back

    def together(self, a, b):
        return self.piece[a] == self.piece[b]    #@ ask
`,
        js: `
class BrickTable {
  constructor(n) {
    this.piece = Array.from({ length: n }, (_, i) => i);   //@ begin
    this.members = this.piece.map((i) => [i]);   //@ begin
    this.changes = [];                           //@ begin
  }

  plug(a, b) {
    let x = this.piece[a], y = this.piece[b];
    if (x === y) {
      this.changes.push(null);                   //@ same
      return;
    }
    if (this.members[x].length < this.members[y].length) [x, y] = [y, x];
    for (const brick of this.members[y]) {
      this.piece[brick] = x;                     //@ rename
      this.members[x].push(brick);               //@ rename
    }
    this.changes.push([x, y]);                   //@ rename
  }

  undo() {
    const change = this.changes.pop();           //@ undo
    if (!change) return;
    const [x, y] = change;
    for (const brick of this.members[y]) {
      this.piece[brick] = y;                     //@ back
      this.members[x].pop();                     //@ back
    }
  }

  together(a, b) {
    return this.piece[a] === this.piece[b];      //@ ask
  }
}
`,
        java: `
import java.util.*;

class BrickTable {
  private final int[] piece;                     //@ begin
  private final List<List<Integer>> members = new ArrayList<>();   //@ begin
  private final List<int[]> changes = new ArrayList<>();   //@ begin

  BrickTable(int n) {
    piece = new int[n];
    for (int i = 0; i < n; i++) {
      piece[i] = i;
      members.add(new ArrayList<>(List.of(i)));
    }
  }

  void plug(int a, int b) {
    int x = piece[a], y = piece[b];
    if (x == y) {
      changes.add(null);                         //@ same
      return;
    }
    if (members.get(x).size() < members.get(y).size()) {
      int t = x; x = y; y = t;
    }
    for (int brick : members.get(y)) piece[brick] = x;   //@ rename
    members.get(x).addAll(members.get(y));       //@ rename
    changes.add(new int[] {x, y});               //@ rename
  }

  void undo() {
    if (changes.isEmpty()) return;               //@ undo
    int[] change = changes.remove(changes.size() - 1);
    if (change == null) return;
    List<Integer> large = members.get(change[0]), small = members.get(change[1]);
    for (int brick : small) piece[brick] = change[1];   //@ back
    large.subList(large.size() - small.size(), large.size()).clear();   //@ back
  }

  boolean together(int a, int b) {
    return piece[a] == piece[b];                 //@ ask
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class BrickTable {
  vector<int> piece;                             //@ begin
  vector<vector<int>> members;                   //@ begin
  vector<pair<int, int>> changes;                //@ begin

 public:
  BrickTable(int n) {
    for (int i = 0; i < n; i++) {
      piece.push_back(i);
      members.push_back({i});
    }
  }

  void plug(int a, int b) {
    int x = piece[a], y = piece[b];
    if (x == y) {
      changes.push_back({-1, -1});               //@ same
      return;
    }
    if (members[x].size() < members[y].size()) swap(x, y);
    for (int brick : members[y]) {
      piece[brick] = x;                          //@ rename
      members[x].push_back(brick);               //@ rename
    }
    changes.push_back({x, y});                   //@ rename
  }

  void undo() {
    if (changes.empty()) return;                 //@ undo
    auto [x, y] = changes.back();
    changes.pop_back();
    if (x < 0) return;
    for (int brick : members[y]) {
      piece[brick] = y;                          //@ back
      members[x].pop_back();                     //@ back
    }
  }

  bool together(int a, int b) {
    return piece[a] == piece[b];                 //@ ask
  }
};
`,
      },
    },
    {
      id: 'one-arrow-per-joint',
      name: 'Trees with one arrow for each joint',
      time: 'O(n + q log n)', space: 'O(n + q)',
      cost: 'A way up has at most 14 arrows for 25,000 bricks. plug and together climb two of them. undo looks at one number on the stack and puts one arrow back.',
      idea: [
        'As in a union-find each brick points at another one of its piece, and at the end of the arrows sits the top, which points at itself. A joint turns **a single arrow**: the top of the smaller piece now points at the top of the larger one. So one number on the stack is enough for the undo, the brick whose arrow was turned.',
        'The usual trick of a union-find is to shorten the ways while climbing. Here it has to go. It moves arrows of bricks that no joint has touched, and an undo knows nothing of them: they would go on pointing at a top that is no longer theirs. To note each of them as well would cost more than it saves. The sizes alone keep the ways short.',
      ],
      right: 'An undo comes when everything later has been taken back. So the noted brick still points where the joint has put it, and its size has not changed since. Let it point at itself, take its size off the other top, and the state before the joint is there again, arrow by arrow. The ways stay short because a brick gets one step further from its top only when its piece at least doubles, and 25,000 can be halved only 14 times.',
      use: 'When links come and go like a stack: undo keys, trying things out and stepping back. If all links and the times at which they vanish are known beforehand, it even serves questions with links taken away in any order.',
      views: { trees: { type: 'sets', label: 'arrows to the tops, and the sizes' }, changes: { type: 'stack', label: 'whose arrow was turned, joint by joint' } },
      *steps({ n, calls }) {
        const parent = range(0, n), size = Array(n).fill(1), changes = [], out = []
        const way = (x) => { const list = [x]; while (parent[x] !== x) { x = parent[x]; list.push(x) } return list }
        const draw = (at, say, tone = {}, top) => ({ at, say, vars: {}, trees: { parent, tone, notes: Object.fromEntries(range(0, n).filter((i) => parent[i] === i).map((i) => [i, `size ${size[i]}`])) }, changes: { cells: changes.map((y) => (y < 0 ? 'none' : y)), tone: top ? { now: [changes.length - 1] } : {} } })
        const climbs = (a, b) => { const p = way(a), q = way(b); return `the top of ${a} is ${p.at(-1)}, the top of ${b} is ${q.at(-1)}` }
        yield draw('begin', `${n} loose bricks. Each one points at itself, so it is the top of a piece of size 1. The stack for the undo is empty.`)
        for (const call of calls) {
          const [verb, a, b] = call
          if (verb === 'together') {
            const p = way(a), q = way(b), same = p.at(-1) === q.at(-1), longest = p.length > q.length ? p : q
            out.push(same)
            yield draw(['climb', 'ask'], `${said(call)}: ${climbs(a, b)}. ${same ? 'So true.' : 'So false.'}${longest.length > 2 ? ` ${longest[0]} climbs over ${words(longest.slice(1, -1))}, and its arrow stays as it is, although it could be shorter.` : ''}`, { pair: [...p, ...q], [same ? 'good' : 'bad']: [p.at(-1), q.at(-1)] })
            continue
          }
          out.push(null)
          if (verb === 'plug') {
            let x = way(a).at(-1), y = way(b).at(-1)
            if (x === y) {
              changes.push(-1)
              yield draw(['climb', 'same'], `${said(call)}: both have the top ${x}. No arrow has to turn, but “none” goes on the stack. Otherwise the next undo would hit the wrong joint.`, { now: [x], pair: [a, b].filter((z) => z !== x) }, true)
              continue
            }
            if (size[x] < size[y]) [x, y] = [y, x]
            const equal = size[x] === size[y]
            parent[y] = x
            size[x] += size[y]
            changes.push(y)
            yield draw('hang', `${said(call)}: the tops are ${equal ? `${x} and ${y}, with pieces of the same size` : `${x} and the smaller one, ${y}`}. The arrow of ${y} turns to ${x}. For the undo note ${y}.`, { now: [y], pair: [x] }, true)
            continue
          }
          if (!changes.length) { yield draw('empty', 'undo(): the stack is empty, so nothing happens.'); continue }
          const y = changes.pop()
          if (y < 0) { yield draw('pop', 'undo(): “none” was on top. This joint had turned no arrow, so all of them stay.'); continue }
          const x = parent[y]
          size[x] -= size[y]
          parent[y] = y
          yield draw(['pop', 'back'], `undo(): ${y} was on top. It points at itself again${size[y] > 1 ? ', and all bricks below it come along untouched' : ''}. Piece ${x} is back to size ${size[x]}.`, { now: [y], pair: [x] })
        }
        yield draw('ask', 'All calls are done. No joint turned more than one arrow, so no undo had to turn back more than one.')
        return out
      },
      code: {
        python: `
class BrickTable:
    def __init__(self, n):
        self.parent = list(range(n))             #@ begin
        self.size = [1] * n                      #@ begin
        self.changes = []                        #@ begin

    def top(self, brick):
        while self.parent[brick] != brick:       #@ climb
            brick = self.parent[brick]           #@ climb
        return brick

    def plug(self, a, b):
        x, y = self.top(a), self.top(b)
        if x == y:
            self.changes.append(-1)              #@ same
            return
        if self.size[x] < self.size[y]:
            x, y = y, x
        self.parent[y] = x                       #@ hang
        self.size[x] += self.size[y]             #@ hang
        self.changes.append(y)                   #@ hang

    def undo(self):
        if not self.changes:                     #@ empty
            return
        y = self.changes.pop()                   #@ pop
        if y >= 0:
            self.size[self.parent[y]] -= self.size[y]   #@ back
            self.parent[y] = y                   #@ back

    def together(self, a, b):
        return self.top(a) == self.top(b)        #@ ask
`,
        js: `
class BrickTable {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i);   //@ begin
    this.size = Array(n).fill(1);                //@ begin
    this.changes = [];                           //@ begin
  }

  top(brick) {
    while (this.parent[brick] !== brick) {       //@ climb
      brick = this.parent[brick];                //@ climb
    }
    return brick;
  }

  plug(a, b) {
    let x = this.top(a), y = this.top(b);
    if (x === y) {
      this.changes.push(-1);                     //@ same
      return;
    }
    if (this.size[x] < this.size[y]) [x, y] = [y, x];
    this.parent[y] = x;                          //@ hang
    this.size[x] += this.size[y];                //@ hang
    this.changes.push(y);                        //@ hang
  }

  undo() {
    if (this.changes.length === 0) return;       //@ empty
    const y = this.changes.pop();                //@ pop
    if (y >= 0) {
      this.size[this.parent[y]] -= this.size[y];   //@ back
      this.parent[y] = y;                        //@ back
    }
  }

  together(a, b) {
    return this.top(a) === this.top(b);          //@ ask
  }
}
`,
        java: `
import java.util.*;

class BrickTable {
  private final int[] parent, size;              //@ begin
  private final Deque<Integer> changes = new ArrayDeque<>();   //@ begin

  BrickTable(int n) {
    parent = new int[n];
    size = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;   //@ begin
    Arrays.fill(size, 1);
  }

  private int top(int brick) {
    while (parent[brick] != brick) {             //@ climb
      brick = parent[brick];                     //@ climb
    }
    return brick;
  }

  void plug(int a, int b) {
    int x = top(a), y = top(b);
    if (x == y) {
      changes.push(-1);                          //@ same
      return;
    }
    if (size[x] < size[y]) {
      int t = x; x = y; y = t;
    }
    parent[y] = x;                               //@ hang
    size[x] += size[y];                          //@ hang
    changes.push(y);                             //@ hang
  }

  void undo() {
    if (changes.isEmpty()) return;               //@ empty
    int y = changes.pop();                       //@ pop
    if (y >= 0) {
      size[parent[y]] -= size[y];                //@ back
      parent[y] = y;                             //@ back
    }
  }

  boolean together(int a, int b) {
    return top(a) == top(b);                     //@ ask
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

class BrickTable {
  vector<int> parent, size, changes;             //@ begin

  int top(int brick) {
    while (parent[brick] != brick) {             //@ climb
      brick = parent[brick];                     //@ climb
    }
    return brick;
  }

 public:
  BrickTable(int n) : parent(n), size(n, 1) {    //@ begin
    iota(parent.begin(), parent.end(), 0);       //@ begin
  }

  void plug(int a, int b) {
    int x = top(a), y = top(b);
    if (x == y) {
      changes.push_back(-1);                     //@ same
      return;
    }
    if (size[x] < size[y]) swap(x, y);
    parent[y] = x;                               //@ hang
    size[x] += size[y];                          //@ hang
    changes.push_back(y);                        //@ hang
  }

  void undo() {
    if (changes.empty()) return;                 //@ empty
    int y = changes.back();                      //@ pop
    changes.pop_back();                          //@ pop
    if (y >= 0) {
      size[parent[y]] -= size[y];                //@ back
      parent[y] = y;                             //@ back
    }
  }

  bool together(int a, int b) {
    return top(a) == top(b);                     //@ ask
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Shortens the ways and does not note it for the undo',
      js: `
class BrickTable {
  constructor(n) { this.parent = Array.from({ length: n }, (_, i) => i); this.size = Array(n).fill(1); this.changes = []; }
  top(x) { const p = this.parent; while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }
  plug(a, b) {
    let x = this.top(a), y = this.top(b);
    if (x === y) { this.changes.push(-1); return; }
    if (this.size[x] < this.size[y]) [x, y] = [y, x];
    this.parent[y] = x; this.size[x] += this.size[y]; this.changes.push(y);
  }
  undo() { if (!this.changes.length) return; const y = this.changes.pop(); if (y >= 0) { this.size[this.parent[y]] -= this.size[y]; this.parent[y] = y; } }
  together(a, b) { return this.top(a) === this.top(b); }
}
`,
    },
    {
      name: 'Puts nothing on the stack for a joint inside one piece',
      js: `
class BrickTable {
  constructor(n) { this.parent = Array.from({ length: n }, (_, i) => i); this.changes = []; }
  top(x) { while (this.parent[x] !== x) x = this.parent[x]; return x; }
  plug(a, b) { const x = this.top(a), y = this.top(b); if (x === y) return; this.parent[y] = x; this.changes.push(y); }
  undo() { if (this.changes.length) { const y = this.changes.pop(); this.parent[y] = y; } }
  together(a, b) { return this.top(a) === this.top(b); }
}
`,
    },
    {
      name: 'Gives the old name back to one brick only',
      js: `
class BrickTable {
  constructor(n) { this.piece = Array.from({ length: n }, (_, i) => i); this.changes = []; }
  plug(a, b) { const old = this.piece[b], x = this.piece[a]; this.changes.push([b, old]); this.piece = this.piece.map((p) => (p === old ? x : p)); }
  undo() { if (this.changes.length) { const [b, old] = this.changes.pop(); this.piece[b] = old; } }
  together(a, b) { return this.piece[a] === this.piece[b]; }
}
`,
    },
    {
      name: 'Makes the joint again with the second undo',
      js: `
class BrickTable {
  constructor(n) { this.n = n; this.joints = []; this.gone = null; }
  plug(a, b) { this.joints.push([a, b]); this.gone = null; }
  undo() { if (this.gone) { this.joints.push(this.gone); this.gone = null; } else this.gone = this.joints.pop() ?? null; }
  together(a, b) {
    const seen = new Set([a]);
    for (const x of seen) for (const [p, q] of this.joints) { if (p === x) seen.add(q); if (q === x) seen.add(p); }
    return seen.has(b);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Shortening the ways as usual', text: 'In the input below, the question lets 3 point straight at 0. The undo turns the arrow of 2 back, but 3 still points at 0. Suddenly 2 and 3 are apart, although their joint is there.', wrong: 'Shortens the ways and does not note it for the undo', shows: { n: 4, calls: [['plug', 0, 1], ['plug', 2, 3], ['plug', 0, 2], ['together', 3, 1], ['undo'], ['together', 2, 3]] } },
    { title: 'Forgetting the joints that change nothing', text: 'A joint inside one piece turns no arrow, but its undo will come. Put an empty note on the stack, or that undo takes back an older joint that was meant to stay.', wrong: 'Puts nothing on the stack for a joint inside one piece', shows: { n: 2, calls: [['plug', 0, 1], ['plug', 1, 0], ['undo'], ['together', 0, 1]] } },
    { title: 'Undoing for one brick instead of its piece', text: 'With names for the pieces, a joint renames a whole piece. If only the brick from the call gets its old name back, the others of its piece are left behind.', wrong: 'Gives the old name back to one brick only', shows: { n: 4, calls: [['plug', 0, 1], ['plug', 2, 3], ['plug', 1, 2], ['undo'], ['together', 2, 3]] } },
    { title: 'Reading undo as a switch', text: 'In some programs a second undo brings the change back. Here it goes one joint further into the past, as far as there are any.', wrong: 'Makes the joint again with the second undo', shows: { n: 3, calls: [['plug', 0, 1], ['plug', 1, 2], ['undo'], ['undo'], ['together', 0, 1]] } },
    { title: 'Forgetting the size', text: 'The answers stay right when the undo leaves the size of the upper piece too large. But then small pieces pass for large ones, tops are hung the wrong way round, and the ways slowly grow into chains.' },
  ],
  questions: [
    { q: 'Why can I not keep the shortening and note every moved arrow?', a: 'You can, and the answers would be right. But the shortening pays only because a way that was made short stays short for all later calls. An undo has to make it long again, so somebody can let you pay for the same long way over and over. The sizes alone promise 14 steps each time.' },
    { q: 'What has an undo key to do with questions known in advance?', a: 'Much. If you know for every link when it comes and when it goes, cut the time into halves, quarters and so on, and note each link at the parts it lasts through. Then walk through these parts, plug on the way in and undo on the way out. Every single moment is visited with the right links in place.' },
    { q: 'Can I take back a joint from the middle?', a: 'Not directly, because later joints may rest on it. You would undo all later ones, remove it, and make the others again. If that happens often, take the method from the question above or a structure that keeps a spanning tree up to date.' },
    { q: 'How would a redo key work?', a: 'Keep a second stack. An undo puts the two bricks of its joint there, and a redo takes the top one and plugs it again. A new joint empties the second stack.' },
    { q: 'Can the stack hold more than the arrow?', a: 'Yes, anything the joint changes. If each piece also keeps its largest number, note the old one of the upper top as well. An undo writes back whatever stands in the note.' },
  ],
  related: ['are-two-points-in-one-group', 'undo-and-redo', 'connected-below-a-limit', 'stack-that-knows-its-minimum'],
}
