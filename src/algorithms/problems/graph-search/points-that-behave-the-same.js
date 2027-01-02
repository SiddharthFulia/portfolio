const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const KEYS = 'ABCDE'
const heads = (machine) => ['lamp', ...KEYS.slice(0, machine[0].length - 1)]
const lamp = (on) => (on ? 'on' : 'off')
const reach = (machine) => { const seen = new Set([0]); for (const x of seen) for (const y of machine[x].slice(1)) seen.add(y); return [...seen] }
// The best way with one line changed, for the wrong answers
const changed = ({ states = 'reached', own = 'group[x]', goals = 'machine[x].slice(1).map((y) => group[y])', stop = 'names.size === count' }) => `
function smallestMachine(machine) {
  const reached = [0], seen = new Set([0]);
  for (const x of reached) for (const y of machine[x].slice(1)) if (!seen.has(y)) { seen.add(y); reached.push(y); }
  const states = ${states};
  let group = machine.map((row) => row[0]), count = new Set(states.map((x) => group[x])).size;
  for (let round = 0; round <= machine.length; round++) {
    const names = new Map(), fresh = [...group];
    for (const x of states) {
      const key = [${own}, ...${goals}].join();
      if (!names.has(key)) names.set(key, names.size);
      fresh[x] = names.get(key);
    }
    group = fresh;
    if (${stop}) break;
    count = names.size;
  }
  const answer = [];
  for (const x of states) answer[group[x]] = [machine[x][0], ...machine[x].slice(1).map((y) => group[y])];
  return answer;
}
`

export default {
  rank: 15020,
  title: 'Points that behave the same',
  known: ['partition refinement', "Moore's algorithm", 'DFA minimisation'],
  also: ['minimise a finite automaton', 'merge equivalent states', 'smallest state machine'],
  level: 'very hard',
  sections: ['hashing', 'advanced-strings'],
  parts: { 'graph-search': 'states-as-points', hashing: 'inside-other-methods', 'advanced-strings': 'string-automata' },
  tags: ['graph', 'hash map', 'breadth-first search', 'simulation'],
  topics: ['graph-traversal', 'hash-tables', 'graphs'],
  about: 'A box has a few buttons and a lamp. Build the smallest box that nobody can tell from it, whatever buttons are pressed.',

  task: [
    'A box has a lamp and up to four buttons. Inside it is always in one of `n` states, at first in state 0. The row `machine[i]` describes state `i`: the first number is 1 if the lamp is on in this state and 0 if it is off. Then follows for each button the state to which it leads.',
    'From the outside only the lamp can be seen. Two boxes behave the same if their lamps agree at the beginning and after every possible row of pressed buttons.',
    'Return the table of the box with the fewest states that behaves like the given one. Number its states in the order in which they are found: the first state is 0, then go through the states by their numbers and through the buttons from left to right, and give each new state the next number.',
  ],
  call: {
    name: 'smallestMachine',
    takes: { machine: { type: 'int[][]', label: 'States: lamp, then button goals', min: 0, max: 999, least: 1, upTo: 1000, most: 7 } },
    gives: 'int[][]',
    valid({ machine }) {
      const wide = machine[0].length
      if (wide < 2 || wide > 5 || machine.some((row) => row.length !== wide)) return 'Each state needs the lamp and then one to four buttons, the same number in every row.'
      if (machine.some((row) => row[0] > 1)) return 'A row begins with 1 for a lamp that is on or 0 for one that is off.'
      const far = machine.flatMap((row) => row.slice(1)).find((x) => x >= machine.length)
      if (far !== undefined) return `There is no state ${far}. With ${machine.length} rows the last state is ${machine.length - 1}.`
    },
  },
  examples: [
    { in: { machine: [[0, 2, 4], [0, 3, 4], [0, 1, 0], [1, 3, 0], [0, 5, 0], [0, 1, 4], [1, 1, 6]] }, out: [[0, 1, 0], [0, 2, 0], [0, 3, 0], [1, 3, 0]], why: 'The lamp goes on when the first button is pressed three times in a row, and the second one starts all over. Four states are enough: pressed 0, 1, 2 or 3 times. State 6 can never be reached.' },
    { in: { machine: [[1, 1], [1, 2], [1, 0]] }, out: [[1, 0]], why: 'Three states in a ring, and the lamp is on in all of them. From outside that looks like a single state.' },
    { in: { machine: [[0, 1], [0, 2], [1, 0]] }, out: [[0, 1], [0, 2], [1, 0]], why: 'The lamp is on after every third press. This needs three states, so nothing can be saved.' },
  ],
  limits: [
    { is: '1 to 1,000 states', so: 'There are half a million pairs of states. Each may be looked at briefly, but not tried out from the beginning.' },
    { is: '1 to 4 buttons', met: ({ machine }) => machine[0].length === 5 },
    { is: 'Some states may never be reached', met: ({ machine }) => reach(machine).length < machine.length, so: 'They must not show up in the answer, whatever they do.' },
  ],
  hints: [
    'How can you show that two states are different? Which pairs are surely different, without pressing any button?',
    'Do not look for states that are equal. Put all with the same lamp into one bowl, and take apart what turns out to be different.',
    'If a button leads from one state to bowl 0 and from another one to bowl 1, the two cannot stay together. Write down for each state the bowls its buttons lead to. When may you stop?',
  ],
  asks: {
    views: { box: { type: 'grid', look: 'table', label: 'the box: lamp, and where A and B lead' }, seen: { type: 'row', label: 'lamp after each press' } },
    *steps({ machine }) {
      const rows = machine.map(([on, ...goals]) => [lamp(on), ...goals]), draw = (say, tone = {}, cells = [], lit = {}) => ({ say, box: { rows, top: heads(machine), left: machine.map((_, x) => String(x)), tone }, seen: { cells: range(0, 5).map((i) => cells[i] ?? null), tone: lit } })
      yield draw('A box with seven states and two buttons, A and B. At first it is in state 0, and the lamp is off.', { now: [[0, 0]] }, ['off'], { now: [0] })
      yield draw('Press A three times: from 0 to 2, to 1, to 3. There the lamp is on.', { now: [[0, 1], [2, 1], [1, 1]], good: [[3, 0]] }, ['off', 'off', 'off', 'on'], { good: [3] })
      yield draw('Press B, and the lamp goes off: from 3 it leads back to 0. Now it takes three times A again.', { now: [[3, 2]] }, ['off', 'off', 'off', 'on', 'off'], { now: [4] })
      yield draw('States 0 and 4 look the same from outside. Each needs three times A until the lamp goes on.', { pair: [[0, 0], [0, 1], [0, 2], [4, 0], [4, 1], [4, 2]] })
      yield draw('2 and 5 are alike too, both are in front of state 1. And no button leads to state 6, except from itself.', { pair: [[2, 0], [2, 1], [2, 2], [5, 0], [5, 1], [5, 2]], gone: [[6, 0], [6, 1], [6, 2]] })
      yield draw('So four states are enough: 0 with 4, 2 with 5, 1, and 3. The answer is the table of this smaller box.', { good: [[0, 0], [2, 0], [1, 0], [3, 0]], gone: [[4, 0], [4, 1], [4, 2], [5, 0], [5, 1], [5, 2], [6, 0], [6, 1], [6, 2]] })
    },
  },
  hidden: [
    { name: 'A single state', in: { machine: [[0, 0]] }, breaks: 'Code that always makes two groups, one for each lamp. Here one of them would be empty.' },
    { name: 'Two states that point at each other', in: { machine: [[1, 1], [1, 0]] }, breaks: 'Joining only states with equal rows. These two rows are different, and yet the lamp is always on.', catches: ['Joins only states with equal rows'] },
    { name: 'A state out of reach', in: { machine: [[0, 0], [1, 1]] }, breaks: 'Keeping state 1. It behaves differently, but no button ever leads there.', catches: ['Keeps states that are never reached'] },
    { name: 'The difference shows late', in: { machine: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 4]] }, breaks: 'Splitting once and then stopping. 0 and 1 differ only after three more presses.', catches: ['Stops after one round'] },
    { name: 'Different lamp, same goals', in: { machine: [[0, 1], [1, 1]] }, breaks: 'Comparing only where the buttons lead. Both states lead to 1, but in one of them the lamp is off.', catches: ['Looks only at where the buttons lead'] },
    { name: 'Mirror images', in: { machine: [[0, 1, 2], [0, 3, 0], [0, 0, 3], [1, 3, 3]] }, breaks: 'Forgetting which button leads where. 1 and 2 lead to the same two states, but with exchanged buttons.', catches: ['Forgets which button leads where'] },
    { name: 'The other button does it', in: { machine: [[1, 1, 2], [0, 0, 1], [0, 1, 0]] }, breaks: 'Sorting the goals of a row. Button A switches the lamp on in state 1, but in state 2 only button B does.', catches: ['Forgets which button leads where'] },
    { name: 'Found in another order', in: { machine: [[0, 3, 1], [1, 2, 0], [1, 2, 2], [0, 3, 2]] }, breaks: 'Numbering the new states by the old numbers. Button A leads from 0 to 3 first, so 3 becomes state 1.', catches: ['Numbers the states by the old numbers'] },
    { name: 'A ring that repeats itself', in: { machine: [[0, 1], [1, 2], [0, 3], [1, 4], [0, 5], [1, 0]] }, breaks: 'Waiting for two equal rows. In this ring of six no row is there twice, and still two states are enough.', catches: ['Joins only states with equal rows'] },
    { name: 'Large, by chance', size: 400, make: 'random', breaks: 'Giving new numbers in the order of the old ones. With hundreds of states the two orders have little in common.', catches: ['Numbers the states by the old numbers', 'Stops after one round'] },
    { name: 'Large, a ring with two directions', size: 120, make: (r, n) => ({ machine: range(0, n).map((x) => [Number(x === 0), (x + 1) % n, (x + n - 1) % n]) }), breaks: 'Joining the two halves of the ring. Button A goes on and B goes back, so the two neighbours of state 0 are not the same.', catches: ['Forgets which button leads where'] },
    { name: 'Largest size, told apart only at the end', size: 1000, make: 'worst', want: ({ machine }) => machine, breaks: 'Trying out pairs one by one. The lamp is on in the last state only, so it takes hundreds of presses to tell two states apart.', catches: ['tell-two-apart', 'Stops after one round'] },
    { name: 'Largest size, a ring and a dead part', size: 1000, make: (r, n, ring = 10 * Math.max(1, Math.floor(n / 20))) => ({ machine: range(0, Math.max(n, ring)).map((x) => (x < ring ? [Number(x % 10 === 9), (x + 1) % ring] : [r.int(0, 1), r.int(0, n - 1)])) }), want: () => range(0, 10).map((x) => [Number(x === 9), (x + 1) % 10]), breaks: 'Keeping the 500 states that are never reached. The other 500 form a ring in which the lamp is on at every tenth state.', catches: ['Keeps states that are never reached', 'Joins only states with equal rows'] },
    { name: 'Largest size, light in one state only', size: 1000, make: (r, n) => ({ machine: range(0, n).map((x) => [Number(x === 0), ...r.ints(4, 0, n - 1)]) }), breaks: 'Comparing each state with all that are kept. The lamp is on in state 0 only, so most comparisons take hundreds of looks.', catches: ['tell-two-apart', 'Stops after one round'] },
    { name: 'Large, the lamp is always on', size: 300, make: (r, n) => ({ machine: range(0, n).map(() => [1, ...r.ints(4, 0, n - 1)]) }), want: () => [[1, 0, 0, 0, 0]], breaks: 'Joining equal rows. With four buttons and 300 states hardly two rows are alike, but all states behave the same.', catches: ['Joins only states with equal rows'] },
  ],
  random(r, n = r.int(1, 7)) {
    // A few kinds are thrown first, then each state is one of these kinds and leads to some state of the right kind
    const few = n <= 7, k = few ? r.int(1, 2) : 4, kinds = few ? r.int(1, Math.min(4, n)) : Math.ceil(n / 4)
    const kind = range(0, n).map((x) => (x < kinds ? x : r.int(0, kinds - 1))), mix = r.shuffle(range(0, n)), rows = range(0, kinds).map(() => [r.int(0, 1), ...r.ints(k, 0, kinds - 1)])
    const of = rows.map((_, t) => range(0, n).filter((x) => kind[x] === t).map((x) => mix[x])), machine = []
    for (let x = 0; x < n; x++) machine[mix[x]] = [rows[kind[x]][0], ...rows[kind[x]].slice(1).map((t) => (few && r.chance(0.1) ? r.int(0, n - 1) : r.pick(of[t])))]
    return { machine }
  },
  worst: (n) => ({ machine: range(0, n).map((x) => [Number(x === n - 1), Math.min(x + 1, n - 1), x >> 1, x >> 2, x >> 3]) }),

  approaches: [
    {
      id: 'tell-two-apart',
      name: 'Try two states side by side',
      time: 'O(n⁴ · k)', space: 'O(n²)',
      growth: false,
      cost: 'With n states and k buttons up to n² / 2 comparisons are made. Each may walk through up to n² pairs, although most end early. For 1,000 states that can only be tells apart late it is billions of steps.',
      idea: [
        'Two states behave the same if no row of buttons shows a difference. So take two copies of the box, put one into each of the states, and press the **same buttons on both**.',
        'The copies together are always in a pair of states. Search through all pairs that can come up. If in one of them the lamps differ, the two states are different. If there is none, they behave the same.',
        'Build the new box from state 0. Whenever a button leads to a state that has no number yet, compare it with all states kept so far. Either it is one of them, or it is kept as a new one.',
      ],
      right: 'A search through pairs looks at every situation that can arise after the same presses. So it finds a difference if there is any. Two kept states are always different, so none of them can be left out: after the presses that lead to them, a smaller box would have to be in the same state twice and could not tell them apart.',
      use: 'To compare just two states or two boxes. It also gives the shortest row of buttons that shows the difference.',
      views: { pairs: { type: 'row', label: 'pairs that come up in both copies' }, small: { type: 'grid', look: 'table', label: 'new box, with the old state on the left' } },
      *steps({ machine }) {
        const kept = [0], number = new Map([[0, 0]]), rows = []
        const draw = (at, say, pairs = [], tone = {}, cells = {}) => ({ at, say, vars: {}, pairs: { cells: pairs.length ? [...pairs.slice(0, 5).map((p) => p.join('|')), ...(pairs.length > 5 ? [`+${pairs.length - 5}`] : [])] : [null], tone }, small: { rows: kept.map((x, i) => rows[i] ? [lamp(rows[i][0]), ...rows[i].slice(1).concat(Array(machine[0].length - rows[i].length).fill(null))] : [lamp(machine[x][0]), ...Array(machine[0].length - 1).fill(null)]), top: heads(machine), left: kept.map((x, i) => `${i} (${x})`), tone: cells } })
        yield draw('begin', 'The box begins in state 0, so this one is kept as state 0 of the new box.', [], {}, { now: [[0, 0]] })
        for (let i = 0; i < kept.length; i++) {
          const x = kept[i]
          rows[i] = [machine[x][0]]
          for (let b = 1; b < machine[0].length; b++) {
            const y = machine[x][b], known = number.has(y)
            for (let z = 0; !known && !number.has(y) && z < kept.length; z++) {
              // The search of the code, with the buttons that were pressed on the way
              const pairs = [[y, kept[z]]], way = [''], seen = new Set([pairs[0].join()])
              let bad = -1
              for (let j = 0; j < pairs.length && bad < 0; j++) {
                const [p, q] = pairs[j]
                if (machine[p][0] !== machine[q][0]) { bad = j; break }
                for (let c = 1; c < machine[0].length; c++) { const next = [machine[p][c], machine[q][c]]; if (next[0] !== next[1] && !seen.has(next.join())) { seen.add(next.join()); pairs.push(next); way.push(way[j] + KEYS[c - 1]) } }
              }
              const seenSoFar = bad < 0 ? pairs : pairs.slice(0, bad + 1)
              if (bad < 0) { number.set(y, z); yield draw('alike', `${KEYS[b - 1]} leads from ${x} to ${y}. Beside ${kept[z]}: no pair with different lamps comes up. So ${y} behaves like ${kept[z]}.`, seenSoFar, { good: range(0, Math.min(6, pairs.length)) }, { good: [[z, 0]] }) }
              else if (bad < 5) yield draw('differ', `${KEYS[b - 1]} leads from ${x} to ${y}. Beside ${kept[z]}: ${way[bad] ? `after pressing ${[...way[bad]].join(', ')}` : 'at once'} only one lamp is on. They are different.`, seenSoFar, { bad: [bad] }, { bad: [[z, 0]] })
              else yield draw('differ', `${KEYS[b - 1]} leads from ${x} to ${y}. Beside ${kept[z]}: after pressing ${[...way[bad]].join(', ')} only one lamp is on.`, seenSoFar, { bad: [5] }, { bad: [[z, 0]] })
            }
            const fresh = !number.has(y)
            if (fresh) { number.set(y, kept.length); kept.push(y) }
            rows[i].push(number.get(y))
            if (fresh) yield draw(['keep', 'write'], `State ${y} differs from all that are kept, so it becomes state ${number.get(y)} of the new box.`, [], {}, { now: [[i, b], [kept.length - 1, 0]] })
            else if (known) yield draw('write', `${KEYS[b - 1]} leads from ${x} to ${y}, which is known already as state ${number.get(y)} of the new box.`, [], {}, { now: [[i, b]] })
            else yield draw('write', `Write ${number.get(y)} into the row: that is where ${KEYS[b - 1]} leads.`, [], {}, { now: [[i, b]] })
          }
        }
        yield draw('end', `All rows are filled. The new box has ${kept.length === 1 ? '1 state' : `${kept.length} states`}.`)
        return rows
      },
      code: {
        python: `
def smallest_machine(machine):
    def alike(a, b):
        seen, pairs = {(a, b)}, [(a, b)]
        for x, y in pairs:
            if machine[x][0] != machine[y][0]:
                return False                             #@ differ
            for pair in zip(machine[x][1:], machine[y][1:]):
                if pair[0] != pair[1] and pair not in seen:
                    seen.add(pair)
                    pairs.append(pair)
        return True                                      #@ alike

    kept, number, answer = [0], {0: 0}, []               #@ begin
    for x in kept:
        row = [machine[x][0]]
        for y in machine[x][1:]:
            if y not in number:
                twin = next((z for z in kept if alike(y, z)), None)
                if twin is None:
                    number[y] = len(kept)                #@ keep
                    kept.append(y)                       #@ keep
                else:
                    number[y] = number[twin]
            row.append(number[y])                        #@ write
        answer.append(row)
    return answer                                        #@ end
`,
        js: `
function smallestMachine(machine) {
  const n = machine.length, seen = new Int32Array(n * n);
  let search = 0;

  function alike(a, b) {
    const pairs = [a * n + b];
    seen[pairs[0]] = ++search;
    for (let i = 0; i < pairs.length; i++) {
      const p = machine[Math.floor(pairs[i] / n)], q = machine[pairs[i] % n];
      if (p[0] !== q[0]) return false;                   //@ differ
      for (let c = 1; c < p.length; c++) {
        const pair = p[c] * n + q[c];
        if (p[c] === q[c] || seen[pair] === search) continue;
        seen[pair] = search;
        pairs.push(pair);
      }
    }
    return true;                                         //@ alike
  }

  const kept = [0], number = new Map([[0, 0]]), answer = [];    //@ begin
  for (let i = 0; i < kept.length; i++) {
    const [lamp, ...goals] = machine[kept[i]], row = [lamp];
    for (const y of goals) {
      if (!number.has(y)) {
        const twin = kept.find((z) => alike(y, z));
        if (twin === undefined) {
          number.set(y, kept.length);                    //@ keep
          kept.push(y);                                  //@ keep
        } else {
          number.set(y, number.get(twin));
        }
      }
      row.push(number.get(y));                           //@ write
    }
    answer.push(row);
  }
  return answer;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] machine;
  static int[][] seen;
  static int search;

  static boolean alike(int a, int b) {
    Deque<int[]> pairs = new ArrayDeque<>();
    pairs.add(new int[]{a, b});
    seen[a][b] = ++search;
    while (!pairs.isEmpty()) {
      int[] pair = pairs.poll(), p = machine[pair[0]], q = machine[pair[1]];
      if (p[0] != q[0]) return false;                    //@ differ
      for (int c = 1; c < p.length; c++) {
        if (p[c] == q[c] || seen[p[c]][q[c]] == search) continue;
        seen[p[c]][q[c]] = search;
        pairs.add(new int[]{p[c], q[c]});
      }
    }
    return true;                                         //@ alike
  }

  static int[][] smallestMachine(int[][] table) {
    machine = table;
    seen = new int[table.length][table.length];
    search = 0;
    List<Integer> kept = new ArrayList<>(List.of(0));    //@ begin
    Map<Integer, Integer> number = new HashMap<>(Map.of(0, 0));    //@ begin
    List<int[]> answer = new ArrayList<>();              //@ begin
    for (int i = 0; i < kept.size(); i++) {
      int[] row = machine[kept.get(i)].clone();
      for (int c = 1; c < row.length; c++) {
        int y = row[c], twin = 0;
        if (!number.containsKey(y)) {
          while (twin < kept.size() && !alike(y, kept.get(twin))) twin++;
          number.put(y, twin);
          if (twin == kept.size()) {
            kept.add(y);                                 //@ keep
          }
        }
        row[c] = number.get(y);                          //@ write
      }
      answer.add(row);
    }
    return answer.toArray(new int[0][]);                 //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

struct Compare {
  const vector<vector<int>>& machine;
  vector<vector<int>> seen;
  int search = 0;
  Compare(const vector<vector<int>>& m)
      : machine(m), seen(m.size(), vector<int>(m.size(), 0)) {}

  bool alike(int a, int b) {
    vector<pair<int, int>> pairs = {{a, b}};
    seen[a][b] = ++search;
    for (int i = 0; i < (int)pairs.size(); i++) {
      const auto &p = machine[pairs[i].first], &q = machine[pairs[i].second];
      if (p[0] != q[0]) return false;                    //@ differ
      for (int c = 1; c < (int)p.size(); c++) {
        if (p[c] == q[c] || seen[p[c]][q[c]] == search) continue;
        seen[p[c]][q[c]] = search;
        pairs.push_back({p[c], q[c]});
      }
    }
    return true;                                         //@ alike
  }
};

vector<vector<int>> smallestMachine(const vector<vector<int>>& machine) {
  Compare box(machine);
  vector<int> kept = {0}, number(machine.size(), -1);    //@ begin
  vector<vector<int>> answer;                            //@ begin
  number[0] = 0;                                         //@ begin
  for (int i = 0; i < (int)kept.size(); i++) {
    vector<int> row = machine[kept[i]];
    for (int c = 1; c < (int)row.size(); c++) {
      const int y = row[c];
      if (number[y] < 0) {
        int twin = 0;
        while (twin < (int)kept.size() && !box.alike(y, kept[twin])) twin++;
        number[y] = twin;
        if (twin == (int)kept.size()) {
          kept.push_back(y);                             //@ keep
        }
      }
      row[c] = number[y];                                //@ write
    }
    answer.push_back(row);
  }
  return answer;                                         //@ end
}
`,
      },
    },
    {
      id: 'split-the-bowls',
      name: 'Split groups until nothing changes',
      time: 'O(n · k · rounds)', space: 'O(n · k)',
      growth: false,
      cost: 'One round looks once at each of the k buttons of n states. Mostly a few rounds are enough. At worst every round splits off a single state, which makes n rounds: 1,000 times 1,000 states.',
      idea: [
        'Turn the question round. It is hard to see that two states behave the same, but easy to see that they **differ**. So begin with the belief that only the lamp matters: one bowl for all states with the lamp on, one for the others.',
        'Then look where the buttons lead, not to which state, but to which **bowl**. If two states in the same bowl get to different bowls with some button, they have to be separated. This gives finer bowls, and with them other differences may show.',
        'If a round splits nothing, it is done: one state for each bowl. Leave out beforehand all states that cannot be reached from state 0.',
      ],
      right: 'After round r two states are in the same bowl exactly if no row of up to r presses tells them apart. For r = 0 that is the lamp. And a difference after r + 1 presses is one after r presses from where the first button leads. So states are only separated if they really differ. When a round splits nothing, all further rounds see the same bowls and split nothing either, so no row of any length tells two states of a bowl apart.',
      use: 'To make the tables of text search and of protocols small, and to test whether two such tables do the same.',
      views: { rows: { type: 'grid', look: 'table', label: 'own bowl, then where the buttons lead' }, bowls: { type: 'grid', look: 'table', label: 'the bowls with their states' } },
      *steps({ machine }) {
        const reached = reach(machine), lost = range(0, machine.length).filter((x) => !reached.includes(x)), k = machine[0].length - 1, top = ['own', ...KEYS.slice(0, k)]
        let group = machine.map((row) => row[0])
        const inside = (g) => { const names = [...new Set(reached.map((x) => g[x]))].sort((a, b) => a - b); return names.map((name) => [name, reached.filter((x) => g[x] === name)]) }
        const bowls = (g, tone = {}) => ({ rows: inside(g).map(([, xs]) => xs), left: inside(g).map(([name]) => `bowl ${name}`), tone })
        const empty = reached.map(() => Array(k + 1).fill(null)), left = reached.map((x) => `state ${x}`)
        yield { at: 'reach', say: `From state 0 the buttons lead to ${reached.length > 1 ? list(reached.slice(1)) : 'no other state'}.${lost.length ? ` ${list(lost)} can never be reached and ${lost.length > 1 ? 'are' : 'is'} left out.` : reached.length > 1 ? ' So every state is used.' : ''}`, vars: {}, rows: { rows: empty, left, top }, bowls: { rows: [reached], left: ['found'] } }
        let count = inside(group).length
        yield { at: 'lamp', say: count > 1 ? 'Two bowls for a start: 0 for the states with the lamp off, 1 for those with the lamp on.' : `The lamp is ${lamp(machine[0][0])} in all of them, so there is only one bowl.`, vars: { bowls: count }, rows: { rows: empty, left, top }, bowls: bowls(group) }
        for (let round = 1; ; round++) {
          const names = new Map(), fresh = [...group], rows = reached.map((x) => [group[x], ...machine[x].slice(1).map((y) => group[y])])
          reached.forEach((x, i) => { const key = rows[i].join(); if (!names.has(key)) names.set(key, names.size); fresh[x] = names.get(key) })
          const broken = inside(group).map(([name, xs]) => [name, [...new Set(xs.map((x) => fresh[x]))]]).filter(([, parts]) => parts.length > 1), before = group
          group = fresh
          if (names.size === count) { yield { at: ['split', 'quiet'], say: `Round ${round}: in each bowl all rows are alike. Nothing splits, so the states in a bowl behave the same for ever.`, vars: { bowls: count }, rows: { rows, left, top }, bowls: bowls(group, { good: inside(group).flatMap(([, xs], r) => xs.map((_, c) => [r, c])) }) }; break }
          count = names.size
          const first = rows.findIndex((row, i) => before[reached[i]] === broken[0][0]), other = rows.findIndex((row, i) => before[reached[i]] === broken[0][0] && row.join() !== rows[first].join()), c = rows[first].findIndex((v, j) => v !== rows[other][j])
          yield { at: 'split', say: `Round ${round}: ${KEYS[c - 1]} leads from ${reached[first]} to bowl ${rows[first][c]}, but from ${reached[other]} to bowl ${rows[other][c]}. Equal rows stay together, which makes ${count} bowls.`, vars: { bowls: count }, rows: { rows, left, top, tone: { pair: [[first, c]], bad: [[other, c]] } }, bowls: bowls(group, { now: inside(group).flatMap(([name, xs], r) => (broken.some(([, parts]) => parts.includes(name)) ? xs.map((_, j) => [r, j]) : [])) }) }
        }
        const answer = []
        for (const x of reached) answer[group[x]] = [machine[x][0], ...machine[x].slice(1).map((y) => group[y])]
        yield { at: 'build', say: `One state for each bowl, and any member tells where the buttons lead. The new box has ${answer.length === 1 ? '1 state' : `${answer.length} states`}.`, vars: { bowls: count }, rows: { rows: answer.map((row) => [lamp(row[0]), ...row.slice(1)]), left: answer.map((_, i) => `new ${i}`), top: ['lamp', ...KEYS.slice(0, k)] }, bowls: bowls(group) }
        return answer
      },
      code: {
        python: `
def smallest_machine(machine):
    reached, seen = [0], {0}
    for x in reached:
        for y in machine[x][1:]:
            if y not in seen:
                seen.add(y)                              #@ reach
                reached.append(y)                        #@ reach

    group = [row[0] for row in machine]                  #@ lamp
    count = len({group[x] for x in reached})             #@ lamp
    while True:
        names, fresh = {}, group[:]
        for x in reached:
            key = (group[x], *[group[y] for y in machine[x][1:]])    #@ split
            fresh[x] = names.setdefault(key, len(names))             #@ split
        group = fresh
        if len(names) == count:
            break                                        #@ quiet
        count = len(names)

    answer = [None] * count
    for x in reached:
        answer[group[x]] = [machine[x][0], *[group[y] for y in machine[x][1:]]]    #@ build
    return answer                                        #@ build
`,
        js: `
function smallestMachine(machine) {
  const reached = [0], seen = new Set([0]), buttons = machine[0].length;
  for (let i = 0; i < reached.length; i++) {
    for (const y of machine[reached[i]].slice(1)) {
      if (seen.has(y)) continue;
      seen.add(y);                                       //@ reach
      reached.push(y);                                   //@ reach
    }
  }

  let group = machine.map((row) => row[0]);              //@ lamp
  let count = new Set(reached.map((x) => group[x])).size;    //@ lamp
  while (true) {
    const names = new Map(), fresh = group.slice();
    for (const x of reached) {
      let key = group[x];                                //@ split
      for (let c = 1; c < buttons; c++) key = key * 1024 + group[machine[x][c]];    //@ split
      if (!names.has(key)) names.set(key, names.size);   //@ split
      fresh[x] = names.get(key);                         //@ split
    }
    group = fresh;
    if (names.size === count) break;                     //@ quiet
    count = names.size;
  }

  const answer = Array(count);
  for (const x of reached) {
    const goals = machine[x].slice(1);
    answer[group[x]] = [machine[x][0], ...goals.map((y) => group[y])];    //@ build
  }
  return answer;                                         //@ build
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] smallestMachine(int[][] machine) {
    int n = machine.length, buttons = machine[0].length, size = 1;
    int[] reached = new int[n], group = new int[n];
    boolean[] seen = new boolean[n];
    seen[0] = true;
    for (int i = 0; i < size; i++) {
      for (int c = 1; c < buttons; c++) {
        int y = machine[reached[i]][c];
        if (seen[y]) continue;
        seen[y] = true;                                  //@ reach
        reached[size++] = y;                             //@ reach
      }
    }

    Set<Integer> lamps = new HashSet<>();
    for (int i = 0; i < size; i++) {
      group[reached[i]] = machine[reached[i]][0];        //@ lamp
      lamps.add(group[reached[i]]);                      //@ lamp
    }
    int count = lamps.size();
    while (true) {
      Map<Long, Integer> names = new HashMap<>();
      int[] fresh = new int[n];
      for (int i = 0; i < size; i++) {
        long key = group[reached[i]];                    //@ split
        for (int c = 1; c < buttons; c++) {
          key = key * 1024 + group[machine[reached[i]][c]];    //@ split
        }
        names.putIfAbsent(key, names.size());            //@ split
        fresh[reached[i]] = names.get(key);              //@ split
      }
      group = fresh;
      if (names.size() == count) break;                  //@ quiet
      count = names.size();
    }

    int[][] answer = new int[count][];
    for (int i = 0; i < size; i++) {
      int[] row = machine[reached[i]].clone();
      for (int c = 1; c < buttons; c++) row[c] = group[row[c]];    //@ build
      answer[group[reached[i]]] = row;                   //@ build
    }
    return answer;                                       //@ build
  }
}
`,
        cpp: `
#include <set>
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> smallestMachine(const vector<vector<int>>& machine) {
  const int n = machine.size(), buttons = machine[0].size();
  vector<int> reached = {0}, group(n, 0);
  vector<bool> seen(n, false);
  seen[0] = true;
  for (int i = 0; i < (int)reached.size(); i++) {
    for (int c = 1; c < buttons; c++) {
      const int y = machine[reached[i]][c];
      if (seen[y]) continue;
      seen[y] = true;                                    //@ reach
      reached.push_back(y);                              //@ reach
    }
  }

  set<int> lamps;
  for (int x : reached) {
    group[x] = machine[x][0];                            //@ lamp
    lamps.insert(group[x]);                              //@ lamp
  }
  int count = lamps.size();
  while (true) {
    unordered_map<long long, int> names;
    vector<int> fresh(n, 0);
    for (int x : reached) {
      long long key = group[x];                          //@ split
      for (int c = 1; c < buttons; c++) key = key * 1024 + group[machine[x][c]];    //@ split
      fresh[x] = names.emplace(key, (int)names.size()).first->second;    //@ split
    }
    group = fresh;
    if ((int)names.size() == count) break;               //@ quiet
    count = names.size();
  }

  vector<vector<int>> answer(count);
  for (int x : reached) {
    vector<int> row = machine[x];
    for (int c = 1; c < buttons; c++) row[c] = group[row[c]];    //@ build
    answer[group[x]] = row;                              //@ build
  }
  return answer;                                         //@ build
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Keeps states that are never reached', js: changed({ states: '[...reached, ...machine.keys()].filter((x, i, all) => all.indexOf(x) === i)' }) },
    { name: 'Stops after one round', js: changed({ stop: 'true' }) },
    { name: 'Looks only at where the buttons lead', js: changed({ own: '0' }) },
    { name: 'Forgets which button leads where', js: changed({ goals: 'machine[x].slice(1).map((y) => group[y]).sort((a, b) => a - b)' }) },
    { name: 'Numbers the states by the old numbers', js: changed({ states: '[...reached].sort((a, b) => a - b)' }) },
    {
      name: 'Joins only states with equal rows',
      js: `
function smallestMachine(machine) {
  let rows = machine.map((row) => [...row]), twin = rows.map((_, x) => x);
  for (let more = true; more;) {
    more = false;
    const first = new Map();
    rows.forEach((row, x) => {
      if (twin[x] !== x) return;
      const key = row.join();
      if (first.has(key)) { twin[x] = first.get(key); more = true; } else first.set(key, x);
    });
    if (more) rows = rows.map(([lamp, ...goals]) => [lamp, ...goals.map((y) => twin[y])]);
  }
  const number = new Map([[twin[0], 0]]), answer = [];
  for (const [x] of number) answer.push([rows[x][0], ...rows[x].slice(1).map((y) => { if (!number.has(y)) number.set(y, number.size); return number.get(y); })]);
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining what looks equal', text: 'Two states with the same row surely behave the same. But in a ring none of the rows is equal to another, and still many states can be alike. So do not join what is equal, split what differs.', wrong: 'Joins only states with equal rows', shows: { machine: [[1, 1], [1, 0]] } },
    { title: 'One round is not enough', text: 'After a split the bowls are new, and a button may now lead to two different ones. Go on until a whole round splits nothing.', wrong: 'Stops after one round', shows: { machine: [[0, 1], [0, 2], [0, 3], [1, 3]] } },
    { title: 'Forgetting the own bowl', text: 'If only the goals are compared, two states with different lamps fall back into one bowl. The old bowl has to be a part of what is compared, so that a split is never undone.', wrong: 'Looks only at where the buttons lead', shows: { machine: [[0, 1], [1, 1]] } },
    { title: 'States that cannot be reached', text: 'A state to which no row of buttons leads never shows from outside. It would only make the answer larger, so it has to go before the splitting begins.', wrong: 'Keeps states that are never reached', shows: { machine: [[0, 0], [1, 1]] } },
  ],
  questions: [
    { q: 'Why is there only one smallest box?', a: 'After each row of presses, a box must be in a state that behaves like the one of the given box. So every box that does the same needs at least one state for each bowl. And with exactly one for each, the lamps and the goals are fixed. Only the numbers are free.' },
    { q: 'Why do the bowls get the right numbers by themselves?', a: 'The states are gone through in the order in which they were found, and a bowl gets its number from its first member. A later member leads to the same bowls as the first one, so it finds no new bowl.' },
    { q: 'Can it be done faster than with up to n rounds?', a: 'Yes, in O(n · k · log n). After a split it is enough to go on with the smaller of the two parts and look from where buttons lead into it. Each state is then in such a smaller part at most log n times. The code gets a good deal longer.' },
    { q: 'How do I test whether two boxes do the same?', a: 'Write both tables below each other, leave nothing out, and split the bowls. The boxes behave the same if their two first states end in the same bowl.' },
    { q: 'What has this to do with texts?', a: 'Take letters for the buttons, and let the lamp mean “this text is accepted”. A search pattern becomes such a table, and a smaller table is a smaller pattern that finds the same.' },
  ],
  related: ['table-that-never-looks-back', 'measure-with-two-jugs', 'longest-loop-of-single-arrows', 'walk-a-graph-in-rings'],
}
