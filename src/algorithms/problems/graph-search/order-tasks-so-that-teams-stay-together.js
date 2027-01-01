const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// A task without a team is a block of its own. Blocks have the numbers of the teams, or n + task.
const blocksOf = (teams) => teams.map((t, x) => (t < 0 ? teams.length + x : t))
const nameOf = (b, n) => (b < n ? `T${b}` : String(b - n))
const notesOf = (teams) => Object.fromEntries(teams.map((t, x) => [x, t < 0 ? 'none' : `T${t}`]))
const FIRST = [0, 1, -1, 0, 1, 0]
const spots = (teams) => (String(teams) === String(FIRST) ? { pos: [[3.1, 0], [1, 0], [2, 0.9], [2.1, 0], [0, 0], [3.1, 0.9]] } : {})
// Does this list keep every rule and every team together? An empty list says that no order exists.
function fits(got, want, { teams, rules }) {
  if (!got.length || !want.length) return got.length === want.length
  const n = teams.length, place = Array(n).fill(-1), block = blocksOf(teams), closed = new Set()
  if (got.length !== n) return false
  for (const [i, x] of got.entries()) {
    if (!(x >= 0 && x < n) || place[x] >= 0) return false
    place[x] = i
    if (i && block[x] !== block[got[i - 1]]) closed.add(block[got[i - 1]])
    if (closed.has(block[x])) return false
  }
  return rules.every(([a, b]) => place[a] < place[b])
}
// The two sorts of the best way, for the drawings
function sorted(things, arrows) {
  const waits = new Map(things.map((x) => [x, 0]))
  for (const [, b] of arrows) waits.set(b, waits.get(b) + 1)
  const order = things.filter((x) => !waits.get(x))
  for (const x of order) for (const [a, b] of arrows) if (a === x) { waits.set(b, waits.get(b) - 1); if (!waits.get(b)) order.push(b) }
  return order
}
// The best way with some lines changed, for the wrong answers
const changed = ({ alone = 'n + x', lift = 'if (block[a] !== block[b]) between.push([block[a], block[b]]);', sort = '', none = 'if (tasks.length < n || blocks.length < 2 * n) return [];', blocks = 'sorted(2 * n, between)' }) => `
function orderWithTeams(teams, rules) {
  const sorted = (count, arrows) => {
    const next = Array.from({ length: count }, () => []), waits = Array(count).fill(0);
    for (const [a, b] of arrows) { next[a].push(b); waits[b]++; }
    ${sort}
    const order = [];
    for (let x = 0; x < count; x++) if (waits[x] === 0) order.push(x);
    for (const x of order) for (const y of next[x]) if (--waits[y] === 0) order.push(y);
    return order;
  };
  const n = teams.length, block = teams.map((t, x) => (t < 0 ? ${alone} : t)), between = [];
  for (const [a, b] of rules) { ${lift} }
  const tasks = sorted(n, rules), blocks = ${blocks};
  ${none}
  const members = Array.from({ length: 2 * n }, () => []);
  for (const x of tasks) members[block[x]].push(x);
  return blocks.flatMap((b) => members[b]);
}
`

export default {
  rank: 15007,
  title: 'Order tasks so that teams stay together',
  known: ['topological sort', "Kahn's algorithm"],
  also: ['sort items by groups respecting dependencies', 'two-level topological sort', 'contiguous groups with precedence rules'],
  level: 'hard',
  parts: { 'graph-search': 'topological-order' },
  tags: ['topological order', 'graph', 'queue'],
  topics: ['topological-sort', 'graphs'],
  about: 'Acts of one troupe have to follow each other on stage, and some acts must come before others. Find a programme that does both.',

  task: [
    'A theatre festival has one stage and `n` acts, numbered from 0 to `n - 1`. `teams[i]` is the number of the troupe that plays act `i`, or -1 if the act belongs to no troupe.',
    'A troupe brings its own scenery, so all acts of one troupe have to stand side by side in the programme. Acts without a troupe may stand anywhere, but not between the acts of a troupe.',
    'Each entry `[a, b]` in `rules` says that act `a` has to come somewhere before act `b`. Return a programme with all acts that keeps every rule. If there are several, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'orderWithTeams',
    takes: {
      teams: { type: 'int[]', label: 'Troupe of each act, or -1', min: -1, max: 49999, least: 1, upTo: 50000, most: 7 },
      rules: { type: 'int[][]', label: 'Rules (first, later)', min: 0, max: 49999, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
    valid({ teams, rules }) {
      const n = teams.length
      if (teams.some((t) => t >= n)) return `With ${n} acts the troupes are numbered from 0 to ${n - 1}, or -1 for none.`
      if (rules.some((x) => x.length !== 2 || x[0] === x[1])) return 'Each rule needs two different acts, such as [3, 0].'
      const far = rules.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no act ${far}. With ${n} acts the last one is ${n - 1}.`
    },
  },
  same: fits,
  examples: [
    { in: { teams: FIRST, rules: [[3, 0], [4, 1], [1, 2], [2, 5]] }, out: [4, 1, 2, 3, 0, 5], why: 'Troupe 1 plays 4 and 1, then comes act 2, then troupe 0 with 3, 0 and 5. To begin with act 3 is not possible: troupe 0 would have to go on with 5, and 5 waits for 2.' },
    { in: { teams: [0, 0, 1, 1], rules: [[0, 2], [3, 1]] }, out: [], why: 'Act 0 has to come before 2, so troupe 0 before troupe 1. Act 3 has to come before 1, and that asks for the opposite.' },
    { in: { teams: [-1, 0, -1, 0], rules: [[3, 0], [2, 1]] }, out: [2, 3, 1, 0], why: 'Acts 2 and 0 have no troupe. They need not stand together, so one of them can open and the other close the programme.' },
  ],
  limits: [
    { is: '1 to 50,000 acts', so: 'Looking through all acts again for every place of the programme takes 2.5 billion steps.' },
    { is: '0 to 100,000 rules', so: 'Each rule may be used a few times, but not once for every act.' },
    { is: 'The same rule may be there twice', met: ({ rules }) => new Set(rules.map(String)).size < rules.length },
  ],
  hints: [
    'Forget the troupes for a moment. How do you order acts when some have to come before others?',
    'Act `a` of one troupe has to come before act `b` of another one. What does this mean for the two whole troupes?',
    'So there are two orders to find, one of the troupes and one inside each of them. What is an act without a troupe in the first one?',
  ],
  asks: {
    views: { acts: { type: 'graph', directed: true, label: 'acts, an arrow leads to the later one' }, programme: { type: 'row', label: 'programme' } },
    *steps({ teams, rules }) {
      const nodes = range(0, teams.length), notes = notesOf(teams)
      const draw = (say, cells, tone = {}, acts = {}, paths = {}) => ({ say, acts: { nodes, edges: rules, notes, ...spots(teams), tone: acts, paths }, programme: { cells: nodes.map((i) => cells[i] ?? null), tone } })
      yield draw('Six acts. 0, 3 and 5 belong to troupe 0, here T0, 1 and 4 to troupe 1, and act 2 to nobody.', [])
      yield draw('The arrows are the rules. Act 3 has to come before act 0, and act 4 before act 1.', [], {}, {}, { now: [[3, 0], [4, 1]] })
      yield draw('3, 4, 0, 1, 2, 5 keeps every rule. But act 4 stands between 3 and 0, which are of one troupe.', [3, 4, 0, 1, 2, 5], { pair: [0, 2], bad: [1] }, { pair: [3, 0], bad: [4] })
      yield draw('4, 1, 2, 3, 0, 5 keeps the rules, and both troupes stand together. This is a right answer.', [4, 1, 2, 3, 0, 5], { good: nodes }, { good: nodes })
      yield draw('4, 1, 2, 3, 5, 0 would be just as right. Only if no programme exists, the answer is an empty list.', [4, 1, 2, 3, 5, 0], { good: nodes }, { good: nodes })
    },
  },
  hidden: [
    { name: 'One act, no rules', in: { teams: [-1], rules: [] }, breaks: 'Code that expects at least one troupe or one rule. The programme is just act 0.' },
    { name: 'In between is not possible', in: { teams: [0, 1, 0], rules: [[0, 1], [1, 2]] }, breaks: 'Looking for circles among the acts only. 0, 1, 2 keeps the rules, but act 1 would stand between two acts of troupe 0.', catches: ['Sorts only the acts', 'Overlooks a circle between the troupes'] },
    { name: 'A circle inside a troupe', in: { teams: [0, 0, 1], rules: [[0, 1], [1, 0]] }, breaks: 'Looking for circles among the troupes only. Nothing stands between the two troupes, but acts 0 and 1 wait for each other.', catches: ['Gives back a part when acts run in a circle'] },
    { name: 'Only a part runs in a circle', in: { teams: [0, 0, 0, -1], rules: [[0, 1], [1, 2], [2, 1], [3, 0]] }, breaks: 'Returning the acts that could be placed, here 3 and 0. Acts 1 and 2 wait for each other, so the answer is an empty list.', catches: ['Gives back a part when acts run in a circle'] },
    { name: 'Nobody in front, nobody behind', in: { teams: [0, -1, 0, -1], rules: [[1, 0], [2, 3]] }, breaks: 'Treating all acts without a troupe as one troupe. Then 1 and 3 would have to touch, and there seems to be no programme.', catches: ['Takes all acts without a troupe as one troupe'] },
    { name: 'Backwards inside one troupe', in: { teams: [0, 0, 0], rules: [[2, 1], [1, 0]] }, breaks: 'Counting a rule inside a troupe for the troupe as well. It would have to wait for itself and never begin.', catches: ['Lets a troupe wait for itself'] },
    { name: 'The higher number goes first', in: { teams: [1, 0, 1], rules: [[0, 1]] }, breaks: 'Taking the troupes in the order of their numbers. Act 0 of troupe 1 has to come before act 1 of troupe 0.', catches: ['Forgets the rules between troupes'] },
    { name: 'Two rules between the same troupes', in: { teams: [0, 0, -1, -1, 1], rules: [[0, 4], [1, 4], [2, 3], [3, 4]] }, breaks: 'Counting troupe 0 once among those that troupe 1 waits for, but taking it off twice. Then act 4 is set free before act 3.', catches: ['Counts a troupe once but takes it off twice'] },
    { name: 'The same rule twice', in: { teams: [0, -1, -1, 1], rules: [[0, 3], [0, 3], [1, 2], [2, 3]] }, breaks: 'Counting a repeated rule once and taking it off twice. Act 3 then seems to be free before act 2 is placed.', catches: ['Counts a troupe once but takes it off twice'] },
    { name: 'Large, by chance', size: 2000, make: 'random', breaks: 'Sorting only the acts. In a mixture of 200 troupes the acts of one troupe come out far apart.', catches: ['Sorts only the acts'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Going through all rules again for every free troupe and every act: 50,000 times 100,000 steps.', catches: ['one-after-the-other', 'Sorts only the acts'] },
    { name: 'Largest size, a chain of pairs', size: 50000, make: 'worst', want: ({ teams }) => range(0, teams.length).reverse(), breaks: 'Walking along the rules by recursion. Every act waits for the one behind it, 50,000 in a row.', catches: ['one-after-the-other', 'Lets a troupe wait for itself'] },
    { name: 'Largest size, 1,000 troupes in turn', size: 50000, make: (r, n, many = Math.min(1000, n >> 1)) => ({ teams: range(0, n).map((x) => n - 1 - (x % many)), rules: range(1, n).map((x) => [x - 1, x]) }), want: () => [], breaks: 'Testing only the acts for circles. They form one long row, but after 1,000 acts it is the turn of the first troupe again.', catches: ['Overlooks a circle between the troupes'] },
    { name: 'Largest size, one troupe in a ring', size: 50000, make: (r, n) => ({ teams: Array(n).fill(0), rules: range(0, n).map((x) => [x, x + 1 < n ? x + 1 : 1]) }), want: () => [], breaks: 'Testing only the troupes for circles. There is one troupe, but its act 1 waits for the last act. So only act 0 can be placed.', catches: ['Gives back a part when acts run in a circle'] },
  ],
  random(r, n = r.int(1, 7)) {
    const few = n <= 7, k = few ? r.int(1, Math.min(3, n)) : Math.ceil(n / 10)
    const teams = r.list(n, () => (r.chance(0.25) ? -1 : r.int(0, k - 1))), block = blocksOf(teams)
    // A programme that fits is thrown first. The rules follow it, in small inputs not always.
    const rank = new Map(r.shuffle([...new Set(block)]).map((b, i) => [b, i])), key = teams.map((_, x) => rank.get(block[x]) + r.int(0, 999999) / 1e6)
    const rules = n < 2 ? [] : r.list(few ? r.int(0, Math.min(8, 2 * n - 2)) : 2 * n, () => {
      const a = r.int(0, n - 1), b = (a + r.int(1, n - 1)) % n
      return (key[a] < key[b] || (key[a] === key[b] && a < b)) !== (few && r.chance(0.12)) ? [a, b] : [b, a]
    })
    return { teams, rules }
  },
  worst: (n) => ({ teams: range(0, n).map((x) => x >> 1), rules: range(1, n).map((x) => [x, x - 1]) }),

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Look for a free troupe, then for a free act',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'With n acts and m rules: for each troupe and for each act all rules are read again. At 50,000 acts and 100,000 rules that is more than 5 billion steps.',
      idea: [
        'Call a troupe, or a single act without one, a **block**. A rule between two blocks means that the whole first block has to come before the whole second one, because blocks are never mixed.',
        'Look for a block that no open block has to precede. It comes next. Inside it do the same with its acts and the rules among them: take one that waits for nobody, then the next.',
        'If at some point every open block, or every open act of a block, waits for another one, there is no programme.',
      ],
      right: 'A block that nobody has to precede can always be put next: moving it to the front of any possible programme of the open blocks breaks no rule. The same holds for acts inside a block. And if everyone waits for somebody, following the rules backwards leads round in a circle, so nobody can be first.',
      use: 'For a programme with up to a thousand acts, or to see where a circle comes from.',
      views: { acts: { type: 'graph', directed: true, label: 'acts, an arrow leads to the later one' }, programme: { type: 'row', label: 'programme' } },
      *steps({ teams, rules }) {
        const n = teams.length, nodes = range(0, n), block = blocksOf(teams), order = [], between = rules.filter(([a, b]) => block[a] !== block[b]).map(([a, b]) => [block[a], block[b]])
        const notes = notesOf(teams), called = (b) => (b < n ? `Troupe ${b}` : `Act ${b - n}`)
        const draw = (at, say, now = [], tone = {}) => ({ at, say, vars: {}, acts: { nodes, edges: rules, notes, ...spots(teams), tone: { good: [...order], now, ...tone } }, programme: { cells: nodes.map((i) => order[i] ?? null), tone: { good: range(0, order.length) } } })
        yield draw('blocks', `${list([...new Set(block)].sort((a, b) => a - b).map((b, i) => (i ? called(b).toLowerCase() : called(b))))} ${new Set(block).size > 1 ? 'are the blocks' : 'is the only block'}. Each has to stay in one piece.`)
        const left = new Set(block)
        while (left.size) {
          const free = [...left].find((b) => !between.some(([a, c]) => c === b && left.has(a)))
          if (free === undefined) { yield draw(['next', 'none'], 'Every open block has to wait for another open one. They run in a circle, so there is no programme.', [], { bad: nodes.filter((x) => left.has(block[x])) }); return [] }
          left.delete(free)
          const open = new Set(nodes.filter((x) => block[x] === free)), all = [...open]
          yield draw('next', `${called(free)} has to wait for no other open block. It comes next${open.size > 1 ? `, with its acts ${list(all)}` : ''}.`, all)
          while (open.size) {
            const x = [...open].find((y) => !rules.some(([a, c]) => c === y && open.has(a)))
            if (x === undefined) { yield draw(['inside', 'stuck'], `Inside the troupe ${list([...open])} wait for each other. So there is no programme.`, [], { bad: [...open] }); return [] }
            open.delete(x)
            order.push(x)
            const waits = [...open].filter((y) => rules.some(([a, c]) => c === y && (a === x || open.has(a))))
            if (all.length > 1) yield draw('inside', `Act ${x} waits for no open act of its troupe, so it comes next.${waits.length ? ` ${list(waits)} had to wait.` : ''}`, [...open], { good: [...order] })
          }
        }
        yield draw('end', `All ${n === 1 ? 'is' : `${n} acts are`} placed: ${order.join(', ')}.`)
        return order
      },
      code: {
        python: `
def order_with_teams(teams, rules):
    n = len(teams)
    block = [t if t >= 0 else n + x for x, t in enumerate(teams)]    #@ blocks
    between = [(block[a], block[b]) for a, b in rules if block[a] != block[b]]    #@ blocks

    def next_free(still, arrows):
        waits = {b for a, b in arrows if a in still}
        for x in still:
            if x not in waits:
                return x
        return -1

    order, left = [], set(block)
    while left:
        free = next_free(left, between)                              #@ next
        if free < 0:
            return []                                                #@ none
        left.remove(free)
        acts = {x for x in range(n) if block[x] == free}
        rules_inside = [r for r in rules if r[0] in acts and r[1] in acts]
        while acts:
            act = next_free(acts, rules_inside)                      #@ inside
            if act < 0:
                return []                                            #@ stuck
            acts.remove(act)                                         #@ inside
            order.append(act)                                        #@ inside
    return order                                                     #@ end
`,
        js: `
function orderWithTeams(teams, rules) {
  const n = teams.length;
  const block = teams.map((t, x) => (t >= 0 ? t : n + x));           //@ blocks
  const between = rules.filter(([a, b]) => block[a] !== block[b])    //@ blocks
    .map(([a, b]) => [block[a], block[b]]);                          //@ blocks

  function nextFree(open, arrows) {
    const waits = new Set();
    for (const [a, b] of arrows) if (open.has(a)) waits.add(b);
    for (const x of open) if (!waits.has(x)) return x;
    return -1;
  }

  const order = [], left = new Set(block);
  while (left.size > 0) {
    const free = nextFree(left, between);                            //@ next
    if (free < 0) return [];                                         //@ none
    left.delete(free);
    const open = new Set();
    for (let x = 0; x < n; x++) if (block[x] === free) open.add(x);
    const inside = rules.filter(([a, b]) => open.has(a) && open.has(b));
    while (open.size > 0) {
      const act = nextFree(open, inside);                            //@ inside
      if (act < 0) return [];                                        //@ stuck
      open.delete(act);                                              //@ inside
      order.push(act);                                               //@ inside
    }
  }
  return order;                                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int nextFree(Set<Integer> open, List<int[]> arrows) {
    Set<Integer> waits = new HashSet<>();
    for (int[] arrow : arrows) if (open.contains(arrow[0])) waits.add(arrow[1]);
    for (int x : open) if (!waits.contains(x)) return x;
    return -1;
  }

  static int[] orderWithTeams(int[] teams, int[][] rules) {
    int n = teams.length, size = 0;
    int[] block = new int[n], order = new int[n];
    for (int x = 0; x < n; x++) block[x] = teams[x] >= 0 ? teams[x] : n + x;    //@ blocks
    List<int[]> between = new ArrayList<>();                         //@ blocks
    for (int[] r : rules) {
      if (block[r[0]] != block[r[1]]) between.add(new int[]{block[r[0]], block[r[1]]});    //@ blocks
    }

    Set<Integer> left = new TreeSet<>();
    for (int b : block) left.add(b);
    while (!left.isEmpty()) {
      int free = nextFree(left, between);                            //@ next
      if (free < 0) return new int[0];                               //@ none
      left.remove(free);
      Set<Integer> open = new TreeSet<>();
      for (int x = 0; x < n; x++) if (block[x] == free) open.add(x);
      List<int[]> inside = new ArrayList<>();
      for (int[] r : rules) if (open.contains(r[0]) && open.contains(r[1])) inside.add(r);
      while (!open.isEmpty()) {
        int act = nextFree(open, inside);                            //@ inside
        if (act < 0) return new int[0];                              //@ stuck
        open.remove(act);                                            //@ inside
        order[size++] = act;                                         //@ inside
      }
    }
    return order;                                                    //@ end
  }
}
`,
        cpp: `
#include <set>
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;

int nextFree(const set<int>& open, const vector<pair<int, int>>& arrows) {
  unordered_set<int> waits;
  for (auto [a, b] : arrows) if (open.count(a)) waits.insert(b);
  for (int x : open) if (!waits.count(x)) return x;
  return -1;
}

vector<int> orderWithTeams(const vector<int>& teams, const vector<vector<int>>& rules) {
  const int n = teams.size();
  vector<int> block(n), order;
  for (int x = 0; x < n; x++) block[x] = teams[x] >= 0 ? teams[x] : n + x;    //@ blocks
  vector<pair<int, int>> between;                                    //@ blocks
  for (const auto& r : rules) {
    if (block[r[0]] != block[r[1]]) between.push_back({block[r[0]], block[r[1]]});    //@ blocks
  }

  set<int> left(block.begin(), block.end());
  while (!left.empty()) {
    int free = nextFree(left, between);                              //@ next
    if (free < 0) return {};                                         //@ none
    left.erase(free);
    set<int> open;
    for (int x = 0; x < n; x++) if (block[x] == free) open.insert(x);
    vector<pair<int, int>> inside;
    for (const auto& r : rules) {
      if (open.count(r[0]) && open.count(r[1])) inside.push_back({r[0], r[1]});
    }
    while (!open.empty()) {
      int act = nextFree(open, inside);                              //@ inside
      if (act < 0) return {};                                        //@ stuck
      open.erase(act);                                               //@ inside
      order.push_back(act);                                          //@ inside
    }
  }
  return order;                                                      //@ end
}
`,
      },
    },
    {
      id: 'sort-twice',
      name: 'Sort acts and troupes, then deal out',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Two sorts, and each of them looks at every block or act once and at every rule once. Dealing out is one more walk over the acts.',
      idea: [
        'There are two orders in this task: one of the blocks, and one of the acts inside each block. A rule between two blocks matters only for the first, a rule inside a block only for the second.',
        'The usual sort by rules does both. Keep for each act how many others it still waits for, take one that waits for nobody, and count one down for all behind it. Run this once over the acts with all rules, and once over the blocks with the rules between them.',
        'Now go through the sorted acts and **deal** each one to its block, like cards. Inside every block they lie in a right order. Put the blocks one behind the other in their own order, and the programme is done.',
      ],
      right: 'Take any rule. If its acts are in two blocks, the order of the blocks keeps it. If they are in one block, the acts were dealt in sorted order, and this keeps it. So the programme is right whenever both sorts succeed. And both have to: a circle among the acts can be satisfied by no order, and a circle among the blocks would need one of them to lie both before and behind another one.',
      use: 'Whenever things have to be ordered on two levels: files in folders, lessons in chapters, jobs on machines that must not be refitted.',
      views: { blocks: { type: 'graph', directed: true, label: 'the blocks: T0 is troupe 0' }, sorted: { type: 'row', label: 'acts, sorted without regard to troupes' }, dealt: { type: 'grid', look: 'table', label: 'blocks in order, with their acts' } },
      *steps({ teams, rules }) {
        const n = teams.length, acts = range(0, n), block = blocksOf(teams), all = [...new Set(block)].sort((a, b) => a - b), at = new Map(all.map((b, i) => [b, i]))
        const lifted = rules.filter(([a, b]) => block[a] !== block[b]).map(([a, b]) => [block[a], block[b]]), edges = [...new Set(lifted.map(([a, b]) => `${at.get(a)},${at.get(b)}`))].map((t) => t.split(',').map(Number)), alone = all.filter((b) => b >= n), lone = alone.map((b) => b - n)
        const where = String(teams) === String(FIRST) ? { pos: [[2, 0], [0, 0], [1, 0]] } : {}
        const upper = (tone = {}) => ({ nodes: all.map((b) => nameOf(b, n)), edges, tone, ...where })
        const none = { rows: [[null]], left: [' '] }
        yield { at: 'alone', say: alone.length ? `${lone.length > 1 ? `Acts ${list(lone)} have` : `Act ${lone[0]} has`} no troupe, so ${lone.length > 1 ? 'each of them' : 'it'} counts as a block of its own. That makes ${all.length === 1 ? '1 block' : `${all.length} blocks`}.` : `Every act has a troupe, so ${all.length === 1 ? 'there is only one block' : `there are ${all.length} blocks`}.`, vars: {}, blocks: { ...upper(), edges: [] }, sorted: { cells: acts.map(() => null) }, dealt: none }
        const first = rules.find(([a, b]) => block[a] !== block[b])
        yield { at: 'lift', say: first ? `A rule between two blocks holds for the whole blocks. Act ${first[0]} before ${first[1]} means ${nameOf(block[first[0]], n)} before ${nameOf(block[first[1]], n)}.` : 'No rule leads from one block to another, so the blocks are free.', vars: {}, blocks: upper() }
        const tasks = sorted(acts, rules), blocks = sorted(all, lifted)
        yield { at: 'acts', say: tasks.length < n ? `Sort the acts by all rules. Only ${tasks.length} of ${n} can be placed, the others wait for each other.` : `Sort the acts by all rules, as if there were no troupes: ${tasks.join(', ')}.`, vars: {}, sorted: { cells: acts.map((i) => tasks[i] ?? null) } }
        yield { at: 'blocks', say: blocks.length < all.length ? `Sort the blocks in the same way. Only ${blocks.length} of ${all.length} can be placed, the others run in a circle.` : `Sort the blocks in the same way: ${blocks.map((b) => nameOf(b, n)).join(', ')}.`, vars: {}, blocks: upper(blocks.length < all.length ? { bad: all.filter((b) => !blocks.includes(b)).map((b) => at.get(b)) } : { good: blocks.map((b) => at.get(b)) }), dealt: blocks.length ? { rows: blocks.map(() => [null]), left: blocks.map((b) => nameOf(b, n)) } : none }
        if (tasks.length < n || blocks.length < all.length) {
          yield { at: 'none', say: 'One of the two sorts does not come to an end, so there is no programme.', vars: {} }
          return []
        }
        const members = new Map(blocks.map((b) => [b, []]))
        for (const [i, x] of tasks.entries()) {
          members.get(block[x]).push(x)
          const r = blocks.indexOf(block[x]), c = members.get(block[x]).length - 1
          yield { at: 'deal', say: `Act ${x} goes to ${block[x] < n ? `troupe ${block[x]}${c ? `, behind ${members.get(block[x])[c - 1]}` : ''}` : 'its own block'}.`, vars: {}, blocks: upper({ now: [at.get(block[x])] }), sorted: { cells: tasks, tone: { now: [i], gone: range(0, i) } }, dealt: { rows: blocks.map((b) => (members.get(b).length ? [...members.get(b)] : [null])), left: blocks.map((b) => nameOf(b, n)), tone: { now: [[r, c]] } } }
        }
        const order = blocks.flatMap((b) => members.get(b))
        yield { at: 'end', say: `Read the blocks from top to bottom: ${order.join(', ')}.`, vars: {}, blocks: upper(), sorted: { cells: tasks, tone: { gone: acts } }, dealt: { rows: blocks.map((b) => [...members.get(b)]), left: blocks.map((b) => nameOf(b, n)), tone: { good: blocks.flatMap((b, r) => members.get(b).map((_, c) => [r, c])) } } }
        return order
      },
      code: {
        python: `
def sort_by_rules(count, arrows):
    following, waits = [[] for _ in range(count)], [0] * count
    for a, b in arrows:
        following[a].append(b)
        waits[b] += 1
    order = [x for x in range(count) if waits[x] == 0]
    for x in order:
        for y in following[x]:
            waits[y] -= 1
            if waits[y] == 0:
                order.append(y)
    return order

def order_with_teams(teams, rules):
    n = len(teams)
    block = [t if t >= 0 else n + x for x, t in enumerate(teams)]     #@ alone
    between = [(block[a], block[b]) for a, b in rules if block[a] != block[b]]    #@ lift

    acts = sort_by_rules(n, rules)               #@ acts
    blocks = sort_by_rules(2 * n, between)       #@ blocks
    if len(acts) < n or len(blocks) < 2 * n:
        return []                                #@ none

    members = [[] for _ in range(2 * n)]
    for x in acts:
        members[block[x]].append(x)              #@ deal
    return [x for b in blocks for x in members[b]]    #@ end
`,
        js: `
function sortByRules(count, arrows) {
  const next = Array.from({ length: count }, () => []), waits = Array(count).fill(0);
  for (const [a, b] of arrows) {
    next[a].push(b);
    waits[b]++;
  }
  const order = [];
  for (let x = 0; x < count; x++) if (waits[x] === 0) order.push(x);
  for (let i = 0; i < order.length; i++) {
    for (const y of next[order[i]]) if (--waits[y] === 0) order.push(y);
  }
  return order;
}

function orderWithTeams(teams, rules) {
  const n = teams.length;
  const block = teams.map((t, x) => (t >= 0 ? t : n + x));           //@ alone
  const between = rules.filter(([a, b]) => block[a] !== block[b])    //@ lift
    .map(([a, b]) => [block[a], block[b]]);                          //@ lift

  const acts = sortByRules(n, rules);                                //@ acts
  const blocks = sortByRules(2 * n, between);                        //@ blocks
  if (acts.length < n || blocks.length < 2 * n) return [];           //@ none

  const members = Array.from({ length: 2 * n }, () => []);
  for (const x of acts) members[block[x]].push(x);                   //@ deal
  const order = [];
  for (const b of blocks) for (const x of members[b]) order.push(x); //@ end
  return order;                                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortByRules(int count, List<int[]> arrows) {
    List<List<Integer>> next = new ArrayList<>();
    for (int x = 0; x < count; x++) next.add(new ArrayList<>());
    int[] waits = new int[count], order = new int[count];
    for (int[] arrow : arrows) {
      next.get(arrow[0]).add(arrow[1]);
      waits[arrow[1]]++;
    }
    int size = 0;
    for (int x = 0; x < count; x++) if (waits[x] == 0) order[size++] = x;
    for (int i = 0; i < size; i++) {
      for (int y : next.get(order[i])) if (--waits[y] == 0) order[size++] = y;
    }
    return Arrays.copyOf(order, size);
  }

  static int[] orderWithTeams(int[] teams, int[][] rules) {
    int n = teams.length;
    int[] block = new int[n];
    for (int x = 0; x < n; x++) block[x] = teams[x] >= 0 ? teams[x] : n + x;    //@ alone
    List<int[]> between = new ArrayList<>();                         //@ lift
    for (int[] r : rules) {
      if (block[r[0]] != block[r[1]]) between.add(new int[]{block[r[0]], block[r[1]]});    //@ lift
    }

    int[] acts = sortByRules(n, Arrays.asList(rules));               //@ acts
    int[] blocks = sortByRules(2 * n, between);                      //@ blocks
    if (acts.length < n || blocks.length < 2 * n) return new int[0]; //@ none

    List<List<Integer>> members = new ArrayList<>();
    for (int b = 0; b < 2 * n; b++) members.add(new ArrayList<>());
    for (int x : acts) members.get(block[x]).add(x);                 //@ deal
    int[] order = new int[n];
    int size = 0;
    for (int b : blocks) for (int x : members.get(b)) order[size++] = x;    //@ end
    return order;                                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortByRules(int count, const vector<vector<int>>& arrows) {
  vector<vector<int>> next(count);
  vector<int> waits(count, 0), order;
  for (const auto& arrow : arrows) {
    next[arrow[0]].push_back(arrow[1]);
    waits[arrow[1]]++;
  }
  for (int x = 0; x < count; x++) if (waits[x] == 0) order.push_back(x);
  for (int i = 0; i < (int)order.size(); i++) {
    for (int y : next[order[i]]) if (--waits[y] == 0) order.push_back(y);
  }
  return order;
}

vector<int> orderWithTeams(const vector<int>& teams, const vector<vector<int>>& rules) {
  const int n = teams.size();
  vector<int> block(n);
  for (int x = 0; x < n; x++) block[x] = teams[x] >= 0 ? teams[x] : n + x;    //@ alone
  vector<vector<int>> between;                                       //@ lift
  for (const auto& r : rules) {
    if (block[r[0]] != block[r[1]]) between.push_back({block[r[0]], block[r[1]]});    //@ lift
  }

  vector<int> acts = sortByRules(n, rules);                          //@ acts
  vector<int> blocks = sortByRules(2 * n, between);                  //@ blocks
  if ((int)acts.size() < n || (int)blocks.size() < 2 * n) return {}; //@ none

  vector<vector<int>> members(2 * n);
  for (int x : acts) members[block[x]].push_back(x);                 //@ deal
  vector<int> order;
  for (int b : blocks) for (int x : members[b]) order.push_back(x);  //@ end
  return order;                                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sorts only the acts',
      js: `
function orderWithTeams(teams, rules) {
  const n = teams.length, next = Array.from({ length: n }, () => []), waits = Array(n).fill(0), order = [];
  for (const [a, b] of rules) { next[a].push(b); waits[b]++; }
  for (let x = 0; x < n; x++) if (waits[x] === 0) order.push(x);
  for (const x of order) for (const y of next[x]) if (--waits[y] === 0) order.push(y);
  return order.length < n ? [] : order;
}
`,
    },
    { name: 'Takes all acts without a troupe as one troupe', js: changed({ alone: 'n' }) },
    { name: 'Forgets the rules between troupes', js: changed({ lift: '' }) },
    { name: 'Lets a troupe wait for itself', js: changed({ lift: 'between.push([block[a], block[b]]);' }) },
    { name: 'Overlooks a circle between the troupes', js: changed({ none: 'if (tasks.length < n) return []; const done = new Set(blocks); for (let b = 0; b < 2 * n; b++) if (!done.has(b)) blocks.push(b);' }) },
    { name: 'Gives back a part when acts run in a circle', js: changed({ none: 'if (blocks.length < 2 * n) return [];' }) },
    { name: 'Counts a troupe once but takes it off twice', js: changed({ sort: 'const pairs = new Set(arrows.map(([a, b]) => a * count + b)); waits.fill(0); for (const p of pairs) waits[p % count]++;' }) },
  ],
  mistakes: [
    { title: 'Sorting the acts and hoping', text: 'A sort by rules takes whatever is free, and that may be an act of another troupe in the middle. It knows nothing about scenery. The troupes need an order of their own.', wrong: 'Sorts only the acts', shows: { teams: [0, 1, 0], rules: [[1, 2]] } },
    { title: 'One troupe called -1', text: 'The -1 is no number of a troupe. Acts with a -1 need not stand together, and if they are treated as one block, they seem to run in a circle with others. Give each of them a number of its own.', wrong: 'Takes all acts without a troupe as one troupe', shows: { teams: [-1, 0, -1], rules: [[0, 1], [1, 2]] } },
    { title: 'Rules inside a troupe on the upper level', text: 'Act 3 before act 0, both of troupe 0: on the upper level this would read “troupe 0 before troupe 0”. Leave such rules out there, or the troupe waits for itself.', wrong: 'Lets a troupe wait for itself', shows: { teams: [0, 0], rules: [[1, 0]] } },
    { title: 'Testing only one level for circles', text: 'Acts without any circle can still need a troupe both before and after another one. And troupes in perfect order can have two acts that wait for each other. Both sorts have to place everything.', wrong: 'Overlooks a circle between the troupes', shows: { teams: [0, 0, 1, 1], rules: [[0, 2], [3, 1]] } },
    { title: 'Mixing single and repeated rules', text: 'Several rules can lead from one troupe to another. Count them all and take them all off, or keep each pair once in both places. If only one of the two is done, a troupe is set free too early.', wrong: 'Counts a troupe once but takes it off twice', shows: { teams: [0, 0, -1, -1, 1], rules: [[0, 4], [1, 4], [2, 3], [3, 4]] } },
  ],
  questions: [
    { q: 'Why may the acts be sorted without looking at their troupes?', a: 'Because the result is only used inside each troupe. If two acts of one troupe stand in the right order among all acts, they still do after the others between them are taken out.' },
    { q: 'How do I find the smallest programme of all possible ones?', a: 'Use a heap instead of a list for the free acts, and sort each troupe on its own. On the upper level take the free block whose first act has the smallest number.' },
    { q: 'Does it work with more than two levels?', a: 'Yes, for example acts in troupes in evenings. Every level gets its own sort, and each rule counts only on the highest level where its two sides are different.' },
    { q: 'Can I do it with one sort over acts and troupes together?', a: 'Yes, if each troupe gets one extra point in front of all its acts and one behind them. But a plain sort may still mix two free troupes, so a walk to the end first, or a second list for the open troupe, is needed.' },
    { q: 'Why is an empty list a safe sign for “no programme”?', a: 'Because there is at least one act, so every real programme has at least one entry.' },
  ],
  related: ['order-tasks-by-what-they-need', 'smallest-order-of-the-tasks', 'fewest-rounds-for-all-tasks', 'is-there-a-circle-of-arrows'],
}
