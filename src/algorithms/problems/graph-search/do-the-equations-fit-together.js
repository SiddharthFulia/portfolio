const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const FIRST = [[3, 4, 0], [0, 1, 1], [0, 3, 0], [4, 5, 1], [1, 2, 1], [2, 3, 1]]
// A square of four names on the left, two more on the right
const spotsOf = (notes) => (JSON.stringify(notes) === JSON.stringify(FIRST) ? [[0, 0], [0, 0.75], [1, 0.75], [1, 0], [2.2, 0], [2.2, 0.75]] : undefined)
const sign = (same) => (same ? '=' : '≠')
const edgesOf = (notes) => notes.filter(([a, b]) => a !== b).map(([a, b, same]) => [a, b, sign(same)])
const written = (notes) => notes.map(([a, b, same]) => `${a}${sign(same)}${b}`)
// The names on the way from one to the other over equal notes, or null
function wayOver(notes, start, goal) {
  const back = new Map([[start, null]])
  for (const x of back.keys()) for (const [a, b, same] of notes) if (same) for (const [p, q] of [[a, b], [b, a]]) if (p === x && !back.has(q)) back.set(q, x)
  if (!back.has(goal)) return null
  const way = [goal]
  while (way[0] !== start) way.unshift(back.get(way[0]))
  return way
}
const steps2 = (way) => way.slice(1).map((x, i) => [way[i], x])

export default {
  rank: 440,
  title: 'Do the equations fit together',
  known: ['union-find', 'equivalence classes'],
  also: ['satisfiability of equality equations', 'equal and not equal constraints'],
  level: 'medium',
  tags: ['union-find', 'graph', 'breadth-first search'],
  topics: ['dsu', 'graphs', 'graph-traversal'],
  about: 'A detective notes which code names mean the same person and which do not. Can all of the notes be true at the same time?',

  task: [
    'A detective knows `n` code names, numbered from 0 to `n - 1`, but not who is behind them. The notes say what witnesses have told her: `[a, b, 1]` means that `a` and `b` are the same person, `[a, b, 0]` that they are two different persons.',
    'Return `true` if all notes can be true at the same time, and `false` if they contradict each other. The notes are in no special order, and a person may have any number of code names.',
  ],
  call: {
    name: 'canAllBeTrue',
    takes: {
      n: { type: 'int', label: 'Code names', min: 1, max: 20000, most: 7 },
      notes: { type: 'int[][]', label: 'Notes (a, b, 1 same or 0 not)', min: 0, max: 19999, least: 0, upTo: 40000, most: 7 },
    },
    gives: 'bool',
    valid({ n, notes }) {
      if (notes.some((x) => x.length !== 3)) return 'Each note needs two names and a 1 or 0, such as [0, 3, 1].'
      if (notes.some((x) => x[2] > 1)) return 'The third number of a note is 1 for the same person or 0 for two persons.'
      const far = notes.flatMap(([a, b]) => [a, b]).find((x) => x >= n)
      if (far !== undefined) return `There is no code name ${far}. With ${n} names the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 6, notes: FIRST }, out: false, why: '0 is 1, 1 is 2 and 2 is 3, so 0 and 3 are one person. But the third note says that they are two.' },
    { in: { n: 4, notes: [[0, 1, 0], [1, 2, 0], [2, 0, 0], [3, 0, 1]] }, out: true, why: 'Three different persons: 0 and 3 are the first, 1 the second, 2 the third. That 0 and 2 both differ from 1 does not make them the same.' },
    { in: { n: 3, notes: [[0, 1, 1], [2, 2, 0]] }, out: false, why: 'Name 2 is said to be a different person from itself. No other note is needed for this contradiction.' },
  ],
  limits: [
    { is: '1 to 20,000 code names, 0 to 40,000 notes', so: 'Searching through the equal names again for every “different” can mean 400 million steps.' },
    { is: 'A note may name the same code name twice', met: ({ notes }) => notes.some(([a, b]) => a === b) },
  ],
  hints: [
    'From “0 is 1” and “1 is 2” something follows that no note says. Does anything follow from “0 is not 1” and “1 is not 2”?',
    'Draw a line for each note that says “the same”. What does it mean when you can get from one name to another along these lines?',
    'You cannot judge a “different” before you know all of the “same”. In which order do you want to use the notes?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: '= the same person, ≠ two persons' } },
    *steps({ n, notes }) {
      const nodes = upTo(n), pos = spotsOf(notes), edges = edgesOf(notes)
      const draw = (say, tone = {}, paths = {}) => ({ say, graph: { nodes, edges, pos, tone, paths } })
      yield draw('Six code names and six notes. The line with = between 0 and 1 says: these two are the same person.', { pair: [0, 1] }, { pair: [[0, 1]] })
      yield draw('0 is 1, and 1 is 2. So 0 and 2 are the same person as well, although no note says so.', { pair: [0, 1, 2] }, { pair: [[0, 1], [1, 2]] })
      yield draw('With 2 = 3 all of 0, 1, 2 and 3 are one person.', { pair: [0, 1, 2, 3] }, { pair: [[0, 1], [1, 2], [2, 3]] })
      yield draw('3 ≠ 4 is fine. 4 and 5 are another person, and nothing speaks against that.', { pair: [0, 1, 2, 3], good: [4, 5] }, { good: [[3, 4]] })
      yield draw('And nothing follows from two differences: 0 and 4 both differ from 3, but that does not make them the same.', { now: [0, 4], pair: [3] }, { now: [[3, 4], [0, 3]] })
      yield draw('But 0 ≠ 3 cannot be true, because the other notes make 0 and 3 one person.', { bad: [0, 3], pair: [1, 2] }, { bad: [[0, 3]], pair: [[0, 1], [1, 2], [2, 3]] })
      yield draw('Wanted is only whether all notes can be true together. Here they cannot: return false.', { bad: [0, 1, 2, 3] }, { bad: [[0, 3], [0, 1], [1, 2], [2, 3]] })
    },
  },
  cases: [
    { name: 'No notes', in: { n: 3, notes: [] } },
    { name: 'A name is the same as itself', in: { n: 1, notes: [[0, 0, 1]] } },
    { name: 'A name differs from itself', in: { n: 2, notes: [[1, 1, 0]] } },
    { name: 'The same two, once same and once not', in: { n: 3, notes: [[1, 2, 0], [2, 1, 1]] } },
    { name: 'Five different persons', in: { n: 5, notes: [[0, 1, 0], [1, 2, 0], [2, 3, 0], [3, 4, 0], [4, 0, 0]] } },
    { name: 'The connection comes last', in: { n: 6, notes: [[0, 5, 0], [0, 1, 1], [4, 5, 1], [1, 2, 1], [3, 4, 1], [2, 3, 1]] } },
    { name: 'Two persons with three names each', in: { n: 6, notes: [[0, 2, 1], [2, 4, 1], [1, 3, 1], [3, 5, 1], [0, 1, 0], [4, 5, 0]] } },
    { name: 'One impossible note among good ones', in: { n: 4, notes: [[0, 1, 1], [2, 3, 0], [3, 3, 0], [1, 2, 0]] } },
    { name: 'Two names meet in a third one', in: { n: 5, notes: [[0, 2, 1], [1, 2, 1], [3, 4, 1], [0, 1, 0]] } },
  ],
  large: [40000],
  random(r, n) {
    const m = n || r.int(1, 7), seen = {}, size = n ? Math.max(2, Math.floor(n / 2)) : r.int(2, 6), who = r.ints(size, 1, n ? Math.ceil(size / 40) : 3), honest = r.chance(n ? 1 : 0.55)
    return {
      n: size,
      notes: r.list(m, () => {
        const a = r.int(0, size - 1)
        let b = r.int(0, size - 1)
        if (honest && r.chance(0.6)) for (let k = 0; k < 30 && who[a] !== who[b]; k++) b = (b + 1) % size
        const pair = [Math.min(a, b), Math.max(a, b)].join()
        seen[pair] = (seen[pair] ?? 0) + 1
        return [a, b, honest ? Number(who[a] === who[b]) : r.int(0, 1)]
      }).filter(([a, b]) => n || seen[[Math.min(a, b), Math.max(a, b)].join()] < 3),
    }
  },
  // One long chain of equal names, and many differences between it and the last name
  worst(n) {
    const size = Math.max(3, Math.floor(n / 2)), notes = []
    for (let i = 0; i + 2 < size; i++) notes.push([i, i + 1, 1])
    for (let i = 0; notes.length < n; i++) notes.push([i % (size - 1), size - 1, 0])
    return { n: size, notes: notes.slice(0, n) }
  },

  approaches: [
    {
      id: 'search-for-each-difference',
      name: 'Search a way for each difference',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'Up to m notes can say “different”, and for each of them a walk may visit all n names and all notes that say “the same”.',
      idea: [
        'Only the notes that say “the same” become lines between the names. Whoever can be reached along such lines is the same person, over however many names in between.',
        'Then test every “different” on its own: walk from the first name as far as the lines lead. If the second one turns up, the note is a contradiction. If none of these walks finds its goal, all notes fit together.',
      ],
      right: 'Along a way of equal names each is the same person as the next one, so the first and the last are too, and a note that says otherwise is wrong. If there is no such way for any “different”, give each connected group a person of its own. Then all notes are true, so they do fit together.',
      use: 'For a few notes, or when you also want to know why a note cannot be true: the way that was found is the proof.',
      views: { graph: { type: 'graph', label: '= the same person, ≠ two persons' }, notes: { type: 'row', label: 'the notes', index: false } },
      *steps({ n, notes }) {
        const nodes = upTo(n), pos = spotsOf(notes), edges = edgesOf(notes), texts = written(notes), equal = notes.map((_, i) => i).filter((i) => notes[i][2]), fine = []
        const lines = equal.map((i) => notes[i]).filter(([a, b]) => a !== b).map(([a, b]) => [a, b])
        const draw = (at, say, tone = {}, paths = {}, row = {}) => ({ at, say, graph: { nodes, edges, pos, tone, paths }, notes: { cells: texts, tone: { good: fine, ...row } } })
        yield draw('lines', equal.length ? 'Can all notes be true? Take those with = first: along these lines everybody is the same person.' : 'Can all notes be true? None of them says that two names are the same person.', {}, { pair: lines }, { pair: equal })
        for (const [i, [a, b, same]] of notes.entries()) {
          if (same) continue
          const own = a === b ? [] : [[a, b]]
          const seen = nodes.filter((x) => wayOver(notes, a, x)), way = wayOver(notes, a, b)
          if (way) {
            if (a !== b) yield draw('walk', `${a} ≠ ${b}: walk from ${a} along the =. On this walk you meet ${list(seen.filter((x) => x !== a))}.`, { now: [a], pair: seen.filter((x) => x !== a) }, { pair: lines.filter(([x]) => seen.includes(x)) }, { now: [i], pair: equal })
            yield draw('clash', a === b ? `${a} ≠ ${b}: a name cannot differ from itself. The notes contradict each other, so return false.` : `${b} is among them: ${way.join(' = ')}. So ${a} and ${b} are one person, and ${a} ≠ ${b} is a contradiction. Return false.`, { bad: [a, b], pair: way }, { bad: own, pair: steps2(way) }, { bad: [i], pair: equal })
            return false
          }
          fine.push(i)
          yield draw('walk', `${a} ≠ ${b}: walk from ${a} along the =. ${seen.length > 1 ? `You get to ${list(seen.filter((x) => x !== a))}` : 'No line leads on'}, but not to ${b}. So this note can be true.`, { now: [a], pair: seen.filter((x) => x !== a), good: [b] }, { good: own }, { now: [i], pair: equal })
        }
        yield draw('fine', 'No “different” is refuted by a way of equal names. So all notes can be true together.', { good: nodes }, {}, { good: notes.map((_, i) => i) })
        return true
      },
      code: {
        python: `
def can_all_be_true(n, notes):
    near = [[] for _ in range(n)]
    for a, b, same in notes:
        if same:
            near[a].append(b)                  #@ lines
            near[b].append(a)                  #@ lines

    for a, b, same in notes:
        if not same:
            seen = {a}                         #@ walk
            line = [a]
            for name in line:                  #@ walk
                for other in near[name]:
                    if other not in seen:
                        seen.add(other)
                        line.append(other)
            if b in seen:                      #@ clash
                return False                   #@ clash
    return True                                #@ fine
`,
        js: `
function canAllBeTrue(n, notes) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, same] of notes) {
    if (same) {
      near[a].push(b);                         //@ lines
      near[b].push(a);                         //@ lines
    }
  }

  for (const [a, b, same] of notes) {
    if (same) continue;
    const seen = new Set([a]);                 //@ walk
    for (const name of seen) {                 //@ walk
      for (const other of near[name]) seen.add(other);
    }
    if (seen.has(b)) return false;             //@ clash
  }
  return true;                                 //@ fine
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canAllBeTrue(int n, int[][] notes) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] note : notes) {
      if (note[2] == 1) {
        near.get(note[0]).add(note[1]);        //@ lines
        near.get(note[1]).add(note[0]);        //@ lines
      }
    }

    for (int[] note : notes) {
      if (note[2] == 1) continue;
      boolean[] seen = new boolean[n];         //@ walk
      seen[note[0]] = true;
      List<Integer> line = new ArrayList<>(List.of(note[0]));
      for (int k = 0; k < line.size(); k++) {  //@ walk
        for (int other : near.get(line.get(k))) {
          if (!seen[other]) {
            seen[other] = true;
            line.add(other);
          }
        }
      }
      if (seen[note[1]]) return false;         //@ clash
    }
    return true;                               //@ fine
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canAllBeTrue(int n, const vector<vector<int>>& notes) {
  vector<vector<int>> near(n);
  for (const auto& note : notes) {
    if (note[2] == 1) {
      near[note[0]].push_back(note[1]);        //@ lines
      near[note[1]].push_back(note[0]);        //@ lines
    }
  }

  for (const auto& note : notes) {
    if (note[2] == 1) continue;
    vector<bool> seen(n, false);               //@ walk
    seen[note[0]] = true;
    vector<int> line{note[0]};
    for (size_t k = 0; k < line.size(); k++) { //@ walk
      for (int other : near[line[k]]) {
        if (!seen[other]) {
          seen[other] = true;
          line.push_back(other);
        }
      }
    }
    if (seen[note[1]]) return false;           //@ clash
  }
  return true;                                 //@ fine
}
`,
      },
    },
    {
      id: 'number-the-persons',
      name: 'Give each group of names a person',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'All walks together visit each of the n names once and each of the m notes a fixed number of times. After that every “different” is one comparison.',
      idea: [
        'The first way walks through the same group again and again. But the group of a name does not depend on the question. So find out **once** who belongs together, and write it down.',
        'Go through the names. A name without a person starts a new one: walk from there along all lines with = and give everybody you meet the same number. Then a “different” is wrong exactly when both names carry the same number.',
      ],
      right: 'Two names get the same number when a way of equal names leads from one to the other, and only then, because each walk goes as far as the lines lead and never beyond. So comparing two numbers answers the same question as searching for a way.',
      use: 'When all notes are there at once. It only needs one ordinary walk through a graph.',
      views: { graph: { type: 'graph', label: '= the same person, ≠ two persons' }, person: { type: 'row', label: 'for each name: the number of the person' } },
      *steps({ n, notes }) {
        const nodes = upTo(n), pos = spotsOf(notes), edges = edgesOf(notes), person = Array(n).fill('-'), equal = notes.filter(([a, b, same]) => same && a !== b).map(([a, b]) => [a, b])
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, graph: { nodes, edges, pos, tone, paths }, person: { cells: person, tone } })
        yield draw('lines', 'Can all notes be true? First find out who is who. Only the notes with = lead from name to name.', {}, { pair: equal })
        let count = 0
        for (const start of nodes) {
          if (person[start] !== '-') continue
          count++
          const group = nodes.filter((x) => wayOver(notes, start, x))
          for (const x of group) person[x] = count
          yield draw(group.length > 1 ? ['start', 'walk', 'same'] : ['start', 'walk'], `Name ${start} has no person yet, so it gets number ${count}. ${group.length > 1 ? `Along the = you meet ${list(group.filter((x) => x !== start))}: the same number.` : 'No = leads on from there.'}`, { now: [start], pair: group.filter((x) => x !== start) }, { pair: equal.filter(([a]) => group.includes(a)) })
        }
        for (const [a, b, same] of notes) {
          if (same) continue
          const own = a === b ? [] : [[a, b]]
          if (person[a] === person[b]) {
            yield draw(['check', 'clash'], `${a} ≠ ${b}: ${a === b ? 'a name cannot differ from itself' : `both are person ${person[a]}`}. So this note contradicts the others, and the answer is false.`, { bad: [a, b] }, { bad: own })
            return false
          }
          yield draw('check', `${a} ≠ ${b}: person ${person[a]} and person ${person[b]}. Two numbers, so this note is fine.`, { good: [a, b] }, { good: own })
        }
        yield draw('fine', `Every ≠ stands between two different numbers. With ${count === 1 ? 'one person' : `these ${count} persons`} all notes are true.`, { good: nodes })
        return true
      },
      code: {
        python: `
def can_all_be_true(n, notes):
    near = [[] for _ in range(n)]
    for a, b, same in notes:
        if same:
            near[a].append(b)                  #@ lines
            near[b].append(a)                  #@ lines

    person = [0] * n
    count = 0
    for start in range(n):
        if person[start] == 0:
            count += 1                         #@ start
            person[start] = count              #@ start
            line = [start]
            for name in line:                  #@ walk
                for other in near[name]:
                    if person[other] == 0:
                        person[other] = count  #@ same
                        line.append(other)

    for a, b, same in notes:
        if not same and person[a] == person[b]:          #@ check
            return False                       #@ clash
    return True                                #@ fine
`,
        js: `
function canAllBeTrue(n, notes) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, same] of notes) {
    if (same) {
      near[a].push(b);                         //@ lines
      near[b].push(a);                         //@ lines
    }
  }

  const person = Array(n).fill(0);
  let count = 0;
  for (let start = 0; start < n; start++) {
    if (person[start] !== 0) continue;
    person[start] = ++count;                   //@ start
    const line = [start];
    for (const name of line) {                 //@ walk
      for (const other of near[name]) {
        if (person[other] !== 0) continue;
        person[other] = count;                 //@ same
        line.push(other);
      }
    }
  }

  for (const [a, b, same] of notes) {
    if (!same && person[a] === person[b]) {    //@ check
      return false;                            //@ clash
    }
  }
  return true;                                 //@ fine
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canAllBeTrue(int n, int[][] notes) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] note : notes) {
      if (note[2] == 1) {
        near.get(note[0]).add(note[1]);        //@ lines
        near.get(note[1]).add(note[0]);        //@ lines
      }
    }

    int[] person = new int[n];
    int count = 0;
    for (int start = 0; start < n; start++) {
      if (person[start] != 0) continue;
      person[start] = ++count;                 //@ start
      List<Integer> line = new ArrayList<>(List.of(start));
      for (int k = 0; k < line.size(); k++) {  //@ walk
        for (int other : near.get(line.get(k))) {
          if (person[other] != 0) continue;
          person[other] = count;               //@ same
          line.add(other);
        }
      }
    }

    for (int[] note : notes) {
      if (note[2] == 0 && person[note[0]] == person[note[1]]) {   //@ check
        return false;                          //@ clash
      }
    }
    return true;                               //@ fine
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canAllBeTrue(int n, const vector<vector<int>>& notes) {
  vector<vector<int>> near(n);
  for (const auto& note : notes) {
    if (note[2] == 1) {
      near[note[0]].push_back(note[1]);        //@ lines
      near[note[1]].push_back(note[0]);        //@ lines
    }
  }

  vector<int> person(n, 0);
  int count = 0;
  for (int start = 0; start < n; start++) {
    if (person[start] != 0) continue;
    person[start] = ++count;                   //@ start
    vector<int> line{start};
    for (size_t k = 0; k < line.size(); k++) { //@ walk
      for (int other : near[line[k]]) {
        if (person[other] != 0) continue;
        person[other] = count;                 //@ same
        line.push_back(other);
      }
    }
  }

  for (const auto& note : notes) {
    if (note[2] == 0 && person[note[0]] == person[note[1]]) {     //@ check
      return false;                            //@ clash
    }
  }
  return true;                                 //@ fine
}
`,
      },
    },
    {
      id: 'join-first-then-check',
      name: 'Join all equal names, then check the rest',
      time: 'O(n + m · log n)', space: 'O(n)',
      cost: 'Each note asks for two tops, usually a step or two away. Group sizes are not looked at when joining, so in the worst case a climb takes about log n steps on average.',
      idea: [
        'No list of neighbours and no walk is needed. Let every name point to another one of the same person, its `parent`, and one name per person to itself: the top. A note with = joins two groups, by letting one top point to the other.',
        'Go through the notes **twice**. In the first round only the = notes are used, and all of them. In the second round only the ≠ notes, and each asks: do both names have the same top? If so, the notes contradict each other.',
        'One round is not enough. When a ≠ stands early in the list, its two names may still look like two persons, and only a later = shows that they are one.',
      ],
      right: 'After the first round two names have the same top exactly when a chain of = notes ties them together, and no later note can change that any more. So the second round judges each ≠ with everything that is known. If none fails, let every top be a person of its own, and all notes are true.',
      use: 'The usual choice for equal and unequal things, for instance in programs that check formulas or merge entries that mean the same.',
      views: { groups: { type: 'sets', label: 'one box for each person, the top above' }, notes: { type: 'row', label: 'the notes', index: false } },
      *steps({ n, notes }) {
        const parent = upTo(n), texts = written(notes), used = [], fine = []
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const draw = (at, say, tone = {}, row = {}) => ({ at, say, groups: { parent, tone }, notes: { cells: texts, tone: { kept: used, good: fine, ...row } } })
        yield draw('begin', `Can all notes be true? At first take every name for a person of its own, ${n} in all.`)
        for (const [i, [a, b, same]] of notes.entries()) {
          if (!same) continue
          const [x, y] = [top(a), top(b)]
          if (x === y) { yield draw('same', `First round, ${a} = ${b}: both have the top ${x} already. This says nothing new.`, { gone: [a, b] }, { now: [i] }); used.push(i); continue }
          parent[y] = x
          yield draw(['same', 'join'], `First round, ${a} = ${b}: these are one person. Join the two groups: ${y} points to ${x}.`, { now: [y], pair: [x] }, { now: [i] })
          used.push(i)
        }
        for (const [i, [a, b, same]] of notes.entries()) {
          if (same) continue
          const [x, y] = [top(a), top(b)]
          if (x === y) {
            yield draw(['differ', 'clash'], `Second round, ${a} ≠ ${b}: ${a === b ? 'a name cannot differ from itself' : `both have the top ${x}, so they are one person`}. The notes contradict each other: false.`, { bad: [...new Set([a, b])] }, { bad: [i] })
            return false
          }
          fine.push(i)
          yield draw('differ', `Second round, ${a} ≠ ${b}: the tops are ${x} and ${y}, so these are two persons. The note is fine.`, { good: [a, b] }, { now: [i] })
        }
        yield draw('fine', 'Every ≠ stands between two groups. One person for each group, and all notes are true.', { good: upTo(n) })
        return true
      },
      code: {
        python: `
def can_all_be_true(n, notes):
    parent = list(range(n))                    #@ begin

    def top(name):
        while parent[name] != name:
            parent[name] = parent[parent[name]]
            name = parent[name]
        return name

    for a, b, same in notes:
        if same:                               #@ same
            parent[top(b)] = top(a)            #@ join

    for a, b, same in notes:
        if not same and top(a) == top(b):      #@ differ
            return False                       #@ clash
    return True                                #@ fine
`,
        js: `
function canAllBeTrue(n, notes) {
  const parent = Array.from({ length: n }, (_, i) => i); //@ begin

  function top(name) {
    while (parent[name] !== name) {
      parent[name] = parent[parent[name]];
      name = parent[name];
    }
    return name;
  }

  for (const [a, b, same] of notes) {
    if (same) {                                //@ same
      parent[top(b)] = top(a);                 //@ join
    }
  }

  for (const [a, b, same] of notes) {
    if (!same && top(a) === top(b)) {          //@ differ
      return false;                            //@ clash
    }
  }
  return true;                                 //@ fine
}
`,
        java: `
class Solution {
  static int[] parent;

  static int top(int name) {
    while (parent[name] != name) {
      parent[name] = parent[parent[name]];
      name = parent[name];
    }
    return name;
  }

  static boolean canAllBeTrue(int n, int[][] notes) {
    parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i; //@ begin

    for (int[] note : notes) {
      if (note[2] == 1) {                      //@ same
        parent[top(note[1])] = top(note[0]);   //@ join
      }
    }

    for (int[] note : notes) {
      if (note[2] == 0 && top(note[0]) == top(note[1])) {         //@ differ
        return false;                          //@ clash
      }
    }
    return true;                               //@ fine
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int top(vector<int>& parent, int name) {
  while (parent[name] != name) {
    parent[name] = parent[parent[name]];
    name = parent[name];
  }
  return name;
}

bool canAllBeTrue(int n, const vector<vector<int>>& notes) {
  vector<int> parent(n);
  for (int i = 0; i < n; i++) parent[i] = i;   //@ begin

  for (const auto& note : notes) {
    if (note[2] == 1) {                        //@ same
      parent[top(parent, note[1])] = top(parent, note[0]);        //@ join
    }
  }

  for (const auto& note : notes) {
    if (note[2] == 0 && top(parent, note[0]) == top(parent, note[1])) {   //@ differ
      return false;                            //@ clash
    }
  }
  return true;                                 //@ fine
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through the notes once and judges each one at once',
      js: `
function canAllBeTrue(n, notes) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  for (const [a, b, same] of notes) {
    if (same) parent[top(a)] = top(b);
    else if (top(a) === top(b)) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Only looks whether the same two names are also called equal',
      js: `
function canAllBeTrue(n, notes) {
  const equal = new Set();
  for (const [a, b, same] of notes) if (same) { equal.add(a + ' ' + b); equal.add(b + ' ' + a); }
  return notes.every(([a, b, same]) => same || (a !== b && !equal.has(a + ' ' + b)));
}
`,
    },
    {
      name: 'Takes two that differ from the same name for one person',
      js: `
function canAllBeTrue(n, notes) {
  const near = Array.from({ length: n }, () => []), side = Array(n).fill(-1);
  for (const [a, b, same] of notes) { near[a].push([b, 1 - same]); near[b].push([a, 1 - same]); }
  for (let start = 0; start < n; start++) {
    if (side[start] >= 0) continue;
    side[start] = 0;
    const line = [start];
    for (const x of line) {
      for (const [y, flip] of near[x]) {
        if (side[y] < 0) { side[y] = side[x] ^ flip; line.push(y); } else if (side[y] !== (side[x] ^ flip)) return false;
      }
    }
  }
  return true;
}
`,
    },
    {
      name: 'Skips notes that name only one code name',
      js: `
function canAllBeTrue(n, notes) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  const real = notes.filter(([a, b]) => a !== b);
  for (const [a, b, same] of real) if (same) parent[top(a)] = top(b);
  return real.every(([a, b, same]) => same || top(a) !== top(b));
}
`,
    },
  ],
  mistakes: [
    { title: 'Judging a difference too early', text: 'If you check a ≠ while you are still joining, a later = can prove it wrong and nobody looks again. Use all equal notes first, then all others.', wrong: 'Goes through the notes once and judges each one at once', shows: { n: 2, notes: [[0, 1, 0], [1, 0, 1]] } },
    { title: 'Looking only at the two names themselves', text: 'Being the same person passes on: from 0 = 1 and 1 = 2 follows 0 = 2. A contradiction can therefore hide behind a long chain, and no single note shows it.', wrong: 'Only looks whether the same two names are also called equal', shows: { n: 3, notes: [[0, 1, 1], [1, 2, 1], [2, 0, 0]] } },
    { title: 'Concluding something from two differences', text: 'Being different does not pass on. If 0 differs from 1 and 1 from 2, then 0 and 2 can be one person or two. There are not just two sides, there may be as many persons as names.', wrong: 'Takes two that differ from the same name for one person', shows: { n: 3, notes: [[0, 1, 0], [1, 2, 0], [0, 2, 0]] } },
    { title: 'Forgetting the note about a single name', text: '`[4, 4, 0]` looks like a mistake in the input, but it is a statement, and it can never be true. Do not skip it.', wrong: 'Skips notes that name only one code name', shows: { n: 1, notes: [[0, 0, 0]] } },
  ],
  questions: [
    { q: 'How do I recognise a contradiction in the picture?', a: 'It is a ring with exactly one ≠ in it and otherwise only =. A ring with two or more ≠ is harmless, because then its names can belong to two or more persons.' },
    { q: 'What is the difference to splitting into two camps?', a: 'There, two enemies of the same child must be friends, because only two camps exist. Here the number of persons is open, so two differences say nothing. That is why there a ≠ also joins names, namely all enemies of the same child, and here only a = does.' },
    { q: 'How do I find the first note that cannot be true?', a: 'Then the order counts. Keep for each group also the groups it has to differ from, and bring both together when two groups are joined. If the smaller collection is always poured into the larger one, that stays fast.' },
    { q: 'How many persons are there at least and at most?', a: 'At most as many as there are groups after joining. The least number is a hard question: it means colouring the groups so that differing ones never share a colour.' },
    { q: 'Does it work with statements like “a is 3 larger than b”?', a: 'Yes, with one more number. Keep for each name the distance to its parent, and add these up on the way to the top. If two names have the same top, their distance is known and can be compared with the statement.' },
  ],
  related: ['can-the-points-be-split-into-two-camps', 'are-two-points-in-one-group', 'count-connected-groups', 'is-there-a-way-between-two-points'],
}
