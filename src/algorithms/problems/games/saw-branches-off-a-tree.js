const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const count = (k, one, many = `${one}s`) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`
const kidsOf = (into) => { const kids = into.map(() => []); into.forEach((p, i) => { if (p >= 0) kids[p].push(i) }); return kids }
const walls = (into) => upTo(into.length).filter((i) => into[i] < 0)
// Worths from the free ends, wishes from the wall. A wish of 0 means: pull this plug
function plan(into) {
  const kids = kidsOf(into), order = walls(into)
  for (const c of order) order.push(...kids[c])
  const worth = into.map(() => 1), inside = into.map(() => 0), wish = into.map(() => -1)
  let x = 0
  for (const c of [...order].reverse()) { worth[c] = inside[c] + 1; if (into[c] < 0) x ^= worth[c]; else inside[into[c]] ^= worth[c] }
  if (x) for (const c of order) { const p = into[c]; wish[c] = p < 0 ? worth[c] ^ x : wish[p] > 0 ? worth[c] ^ inside[p] ^ (wish[p] - 1) : -1 }
  return { order, worth, inside, x, wish, wins: upTo(into.length).filter((c) => wish[c] === 0) }
}
const best = ({ into }) => plan(into).wins[0] ?? -1
const behind = (into, c) => upTo(into.length).filter((i) => { let k = i; while (k >= 0 && k !== c) k = into[k]; return k === c })
// What is left after plug c, with new numbers, and the old number of each
function without(into, c) { const off = new Set(behind(into, c)), old = upTo(into.length).filter((i) => !off.has(i)); return { rest: old.map((i) => (into[i] < 0 ? -1 : old.indexOf(into[i]))), old } }
const LIGHTS = { type: 'tree', label: 'chains of lights, the wall on top' }
const show = (into, more = {}) => ({ cells: into.map((_, i) => i), kids: kidsOf(into), root: walls(into), ...more })
// Gives every chain another number: number[i] is the new one of chain i
const renamed = (into, number) => { const out = []; into.forEach((p, i) => { out[number[i]] = p < 0 ? -1 : number[p] }); return out }
const twice = (into) => [...into, ...into.map((p) => (p < 0 ? -1 : p + into.length))]

export default {
  rank: 23053,
  title: 'Pull one plug, and all behind it goes dark',
  known: ['Hackenbush', 'Colon principle', 'Sprague–Grundy theorem'],
  also: ['green hackenbush on trees', 'saw branches off a tree', 'cutting edges of a rooted tree', 'nim on a tree', 'grundy number of a tree'],
  level: 'hard',
  sections: ['tree-techniques', 'binary-trees'],
  parts: { games: 'several-games-at-once', 'tree-techniques': 'subtrees' },
  tags: ['game theory', 'tree', 'bit tricks', 'topological order'],
  topics: ['trees'],
  about: 'Chains of lights are plugged into each other, and whoever pulls a plug takes away all that hangs behind it. Find the first plug that wins.',

  task: [
    'After a street party chains of lights are still plugged into each other. `into[i]` says where the plug of chain i is: at the end of the chain with this number, or in the wall if it is −1. The chains are counted from 0, and several plugs fit at the same end.',
    'You and your neighbour clear up in turns, and you begin. In a turn one of you pulls **one plug**. This chain and **every chain that hangs on it**, however far away, go into the box. Whoever finds no chain any more loses. Both of you play as well as you can.',
    'Return the number of the chain whose plug you pull first to win. If several plugs win, return the smallest number. If your neighbour wins whatever you do, return -1.',
  ],
  call: {
    name: 'firstPlug',
    takes: { into: { type: 'int[]', label: 'Plugged into (−1: the wall)', least: 1, upTo: 100000, min: -1, max: 99999, most: 9 } },
    gives: 'int',
    valid({ into }) {
      if (into.some((p) => p >= into.length)) return `There are only the chains 0 to ${into.length - 1}.`
      const kids = kidsOf(into), seen = walls(into)
      for (const c of seen) for (const k of kids[c]) seen.push(k)
      if (seen.length < into.length) return 'Every chain has to lead to the wall in the end.'
    },
  },
  examples: [
    { in: { into: [-1, 0, 1, -1, 2, 3, 2] }, out: 2, why: 'With plug 2 the chains 2, 4 and 6 go. What stays are two equal rows, 0 with 1 and 3 with 5. Whatever your neighbour pulls in one row, you pull in the other.' },
    { in: { into: [-1, -1, 0, 1, 1, 1] }, out: -1, why: 'One chain hangs on chain 0, and three hang on chain 1. Two of those three cancel each other out, so both sides are worth the same, and every pull of yours has an answer.' },
    { in: { into: [3, 3, -1, -1, 2] }, out: 0, why: 'Pull plug 0. Then only chain 1 hangs on 3, just as chain 4 hangs on 2, and the rows are equal. Plug 1 and plug 4 win too, but 0 is the smallest number.' },
  ],
  limits: [
    { is: 'Up to 100,000 chains', so: 'To try every plug and count everything again would be 10 billion steps. And a single row may be 100,000 chains long, too deep for a function that calls itself.' },
  ],
  hints: [
    'Begin with single rows that start at the wall. From a row of n chains any shorter row can be left. Which well-known game is that, and what are several rows worth together?',
    'Two rows that hang at the same end can be replaced by one. How long is it? Try one chain with two single ones on it, and then one with a row of 1 and a row of 2.',
    'So each plug has a worth. To find the first pull, go back from the wall: what would this chain have to be worth so that all together gives 0? And what does that ask of the chains that hang on it?',
  ],
  asks: {
    views: { lights: LIGHTS },
    *steps({ into }) {
      yield { say: 'Chains 0 and 3 are plugged into the wall. All the others hang on another chain.', lights: show(into, { tone: { pair: [0, 3] } }) }
      yield { say: 'If you pull plug 2, chains 4 and 6 lose their power too. All three go into the box.', lights: show(into, { tone: { now: [2], gone: [4, 6] } }) }
      const left = [-1, 0, -1, -1, 3, 3].slice(0, 2)
      yield { say: 'Two rows of two are left. Say your neighbour pulls plug 5, and only chain 3 stays there.', lights: { cells: [0, 1, 3, 5], kids: [[1], [], [3], []], root: [0, 2], tone: { bad: [3] } } }
      yield { say: 'You do the same in the other row and pull plug 1.', lights: { cells: [0, 1, 3], kids: [[1], [], []], root: [0, 2], tone: { now: [1] } } }
      yield { say: 'One chain on each side. Your neighbour takes one, you take the other, and nothing is left. Return 2.', lights: { cells: left.map((_, i) => [0, 3][i]), kids: [[], []], root: [0, 1], tone: { good: [0, 1] } } }
    },
  },
  hidden: [
    { name: 'A single chain', in: { into: [-1] }, breaks: 'Calling a single chain lost. You pull its plug, and your neighbour finds nothing.' },
    { name: 'Four chains against two', in: { into: [-1, -1, 1, 0, 1, 1] }, breaks: 'Counting all chains behind a plug. Chain 1 has three chains on it, but two of them cancel out, and it is worth no more than chain 0.', catches: ['Counts all chains behind a plug'] },
    { name: 'The longest way is not enough', in: { into: [-1, 2, -1, 5, 2, -1, 0] }, breaks: 'Looking only at the longest way from the wall. Chain 2 has two single chains on it, and they cancel out, so it is worth 1.', catches: ['Counts only the longest way'] },
    { name: 'Not at the wall', in: { into: [-1, -1, 0, 2] }, breaks: 'Pulling only plugs in the wall. Here the plug in the middle of the long row leaves two single chains.', catches: ['Pulls plugs only at the wall'] },
    { name: 'The numbers run towards the wall', in: { into: [1, 2, -1] }, breaks: 'Believing that a chain hangs on one with a smaller number. Here chain 2 is in the wall, and the others hang on it in a row.', catches: ['Believes that numbers grow outwards'] },
    { name: 'Three plugs that win', in: { into: [5, -1, 1, 4, -1, -1] }, breaks: 'Returning any plug that wins. All three in the wall do, and 1 is the smallest number.', catches: ['Takes the first plug it finds from the wall'] },
    { name: 'A pull that makes a tree worth more', in: { into: [4, 0, 4, 2, -1, -1, 5, 6] }, breaks: 'Looking only for a smaller worth, as with piles. Two equal rows hang on chain 4. If one of them goes, the other one counts, and the tree is worth 3 instead of 1.' },
    { name: 'Three equal rows', in: { into: [-1, 0, -1, 2, -1, 4] }, breaks: 'Returning any plug that wins. Two of three equal rows cancel out, so you can take away any of the three.', catches: ['Takes the first plug it finds from the wall'] },
    { name: 'One long row, the wall at the end', size: 100000, make: (r, n) => ({ into: upTo(n).map((i) => (i < n - 1 ? i + 1 : -1)) }), want: ({ into }) => into.length - 1, breaks: 'A function that calls itself for every chain. And whoever tries the plugs one by one finds the right one last.', catches: ['every-set', 'pull-and-count-again', 'Calls itself for every chain', 'Believes that numbers grow outwards'] },
    { name: 'Everything twice', size: 100000, make: (r, n) => { const half = upTo(Math.max(1, n >> 1)).map((i) => (i < 40 ? -1 : Math.max(0, i - r.int(1, 60)))), all = twice(half); return { into: renamed(all, r.shuffle(upTo(all.length))) } }, want: () => -1, breaks: 'Trying every plug. Each tree has a partner that is just like it, so none of them wins, and every one has to be tried.', catches: ['every-set', 'pull-and-count-again'] },
    { name: 'Deep and by chance, the winners last', size: 100000, make: (r, n) => { const into = upTo(n).map((i) => (i < 3 ? -1 : i - r.int(1, Math.min(i, 4)))), wins = new Set(plan(into).wins), number = [], free = r.shuffle(upTo(n).filter((i) => !wins.has(i))); [...free, ...wins].forEach((i, k) => { number[i] = k }); return { into: renamed(into, number) } }, want: best, breaks: 'Calling a function for every chain from inside another one. The rows are some 40,000 chains long here.', catches: ['every-set', 'pull-and-count-again', 'Calls itself for every chain'] },
    { name: 'One row with side chains, one without', size: 100000, make: (r, n) => { const into = []; for (let i = 0; i < n; i++) into.push(i < 2 ? -1 : i % 3 === 2 ? Math.max(0, i - 2) : i - 3 < 0 ? 0 : i - 3); return { into: renamed(into, upTo(n).map((i) => n - 1 - i)) } }, want: best, breaks: 'Going down from the wall with a function that calls itself. Each place of the long row needs a call of its own.', catches: ['every-set', 'pull-and-count-again', 'Calls itself for every chain', 'Counts all chains behind a plug'] },
  ],
  random: (r, n) => {
    const k = n || r.int(1, 8), all = upTo(k).map((i) => (i === 0 || r.chance(n ? 0.001 : 0.3) ? -1 : r.int(0, i - 1)))
    return { into: renamed(all, r.shuffle(upTo(k))) }
  },
  worst: (n) => ({ into: upTo(n).map((i) => (i < n - 1 ? i + 1 : -1)) }),

  approaches: [
    {
      id: 'every-set',
      name: 'Judge every set of chains that can be left',
      time: 'O(2^n · n²)', space: 'O(2^n · n)', growth: false,
      cost: 'n is the number of chains. If they all hang on the wall one by one, every set of them can be left, and there are 2^n sets. With 30 chains that is a thousand million.',
      idea: [
        'A set of chains is **won** if some plug leaves a set that is lost for the other one. The empty set is lost, since there is nothing to pull.',
        'Write a function that takes the chains that are still there. It pulls each plug in turn, takes away what hangs behind it, and asks itself about the rest. Keep each answer, because the same set is left in many orders.',
        'Then try your first plug in the order of the numbers.',
      ],
      right: 'Each pull takes at least one chain away, so the sets get smaller and the function comes to an end. Every plug is tried. So a set is called lost only if all pulls leave a won one, which is what losing means.',
      use: 'For up to some fifteen chains, and to check the quicker ways on small cases.',
      views: { lights: LIGHTS },
      *steps({ into }) {
        yield { at: [], say: `${count(into.length, 'chain')}. Try the plugs in the order of their numbers, and play each game to its end.`, vars: {}, lights: show(into) }
        for (const c of upTo(into.length)) {
          const { rest, old } = without(into, c), lost = !rest.length || best({ into: rest }) < 0, pulled = behind(into, c), answer = lost ? null : old[best({ into: rest })]
          yield { at: lost ? ['judge', 'found'] : 'judge', say: `Plug ${c} takes ${pulled.length === 1 ? 'one chain' : `${pulled.length} chains`} away. ${lost ? `${rest.length ? 'In what is left your neighbour loses' : 'Nothing is left, so your neighbour loses'}. Return ${c}.` : `Your neighbour then wins with plug ${answer}.`}`, vars: { c }, lights: show(into, { tone: { gone: pulled, [lost ? 'good' : 'bad']: lost ? old : [answer] } }) }
          if (lost) return c
        }
        yield { at: 'none', say: 'After every plug your neighbour has a pull that wins. Return -1.', vars: {}, lights: show(into) }
        return -1
      },
      code: {
        python: `
def first_plug(into):
    known = {}

    def without(on, c):                               # what is left after pulling plug c
        gone, before = {c}, 0
        while before < len(gone):
            before = len(gone)
            gone |= {i for i in on if into[i] in gone}
        return tuple(i for i in on if i not in gone)

    def wins(on):
        if on not in known:
            known[on] = any(not wins(without(on, c)) for c in on)   #@ judge
        return known[on]

    everything = tuple(range(len(into)))
    for c in everything:
        if not wins(without(everything, c)):
            return c                                  #@ found
    return -1                                         #@ none
`,
        js: `
function firstPlug(into) {
  const known = new Map();
  function without(on, c) {                           // what is left after pulling plug c
    const gone = new Set([c]);
    for (let before = 0; before < gone.size;) {
      before = gone.size;
      for (const i of on) if (gone.has(into[i])) gone.add(i);
    }
    return on.filter((i) => !gone.has(i));
  }
  function wins(on) {
    const key = on.join();
    if (!known.has(key)) {
      known.set(key, on.some((c) => !wins(without(on, c))));   //@ judge
    }
    return known.get(key);
  }
  const all = into.map((_, i) => i);
  for (const c of all) {
    if (!wins(without(all, c))) return c;             //@ found
  }
  return -1;                                          //@ none
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

class Solution {
  static int[] into;
  static Map<List<Integer>, Boolean> known;

  static List<Integer> without(List<Integer> on, int c) {   // left after pulling plug c
    Set<Integer> gone = new HashSet<>(List.of(c));
    for (int before = 0; before < gone.size();) {
      before = gone.size();
      for (int i : on) if (gone.contains(into[i])) gone.add(i);
    }
    List<Integer> left = new ArrayList<>();
    for (int i : on) if (!gone.contains(i)) left.add(i);
    return left;
  }
  static boolean wins(List<Integer> on) {
    Boolean old = known.get(on);
    if (old != null) return old;
    boolean good = false;
    for (int c : on) {
      if (!wins(without(on, c))) good = true;         //@ judge
      if (good) break;
    }
    known.put(on, good);
    return good;
  }
  static int firstPlug(int[] into) {
    Solution.into = into;
    known = new HashMap<>();
    List<Integer> all = new ArrayList<>();
    for (int i = 0; i < into.length; i++) all.add(i);
    for (int c : all) {
      if (!wins(without(all, c))) return c;           //@ found
    }
    return -1;                                        //@ none
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <vector>
using namespace std;

struct Sets {
  vector<int>& into;
  map<vector<int>, bool> known;

  vector<int> without(const vector<int>& on, int c) {   // left after pulling plug c
    set<int> gone = {c};
    for (size_t before = 0; before < gone.size();) {
      before = gone.size();
      for (int i : on) if (gone.count(into[i])) gone.insert(i);
    }
    vector<int> left;
    for (int i : on) if (!gone.count(i)) left.push_back(i);
    return left;
  }
  bool wins(const vector<int>& on) {
    auto old = known.find(on);
    if (old != known.end()) return old->second;
    bool good = false;
    for (int c : on) {
      if (!wins(without(on, c))) good = true;         //@ judge
      if (good) break;
    }
    return known[on] = good;
  }
};

int firstPlug(vector<int>& into) {
  Sets sets{into, {}};
  vector<int> all;
  for (int i = 0; i < (int)into.size(); i++) all.push_back(i);
  for (int c : all) {
    if (!sets.wins(sets.without(all, c))) return c;   //@ found
  }
  return -1;                                          //@ none
}
`,
      },
    },
    {
      id: 'pull-and-count-again',
      name: 'Pull each plug and count the worth of the rest',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The worth of everything takes one walk over n chains. It is done again for every plug, up to n times. With 100,000 chains in the worst order that is 10 billion steps.',
      idea: [
        'A row of n chains is like a pile of n stones, as any shorter row can be left. So look for a pile that is worth as much as a tree.',
        'The rule: a plug is worth **one more than the XOR of all plugs at the end of its chain**. A free end is worth 1. All plugs in the wall are joined with XOR too, and you lose if that gives 0.',
        'Walk from the free ends to the wall, each chain after all that hang on it. Do that once for every plug c, with c worth 0 as if it were pulled. The first c with a total of 0 wins.',
      ],
      right: [
        'Say the chains at one end are worth as much as a row of w. If this row hung there instead, nothing would change: a game in which both stand side by side, each on its chain, is lost for the one who begins. A pull on one side gets an answer on the other. If the pull made its own side worth more, the answer takes that back on the same side. And whoever pulls the chain below sees the other one pull its partner.',
        'So each tree can be made into a row, from the free ends inwards. The w on the chain and the chain itself are a row of w + 1. And rows side by side are piles, where the XOR decides.',
      ],
      use: 'For a few thousand chains, or if only the winner is asked for. Then one walk is enough.',
      views: { lights: LIGHTS },
      *steps({ into }) {
        const { order } = plan(into)
        yield { at: into.some((p) => p >= 0) ? 'order' : [], say: `Order the chains so that each comes after all that hang on it, for example ${[...order].reverse().join(', ')}.`, vars: {}, lights: show(into) }
        for (const c of upTo(into.length)) {
          const pulled = behind(into, c), { rest, old } = without(into, c), { worth, x } = plan(rest), notes = Object.fromEntries(old.map((i, k) => [i, String(worth[k])])), top = walls(rest).map((i) => worth[i])
          yield { at: x ? 'worth' : ['worth', 'found'], say: `Without plug ${c} ${top.length ? `the wall holds ${top.join(' and ')}. ${top.length > 1 ? `Joined that is ${x}` : `So the total is ${x}`}` : 'nothing is left, and the total is 0'}.${x ? ' Not 0, so this plug does not win.' : ` Return ${c}.`}`, vars: { c }, lights: show(into, { notes, tone: { gone: pulled, [x ? 'bad' : 'good']: walls(into).filter((i) => i !== c) } }) }
          if (!x) return c
        }
        yield { at: 'none', say: 'No plug leaves a total of 0. So you have lost. Return -1.', vars: {}, lights: show(into) }
        return -1
      },
      code: {
        python: `
def first_plug(into):
    n = len(into)
    left = [0] * n
    for p in into:
        if p >= 0:
            left[p] += 1
    order = [i for i in range(n) if left[i] == 0]
    for c in order:                                   # from the free ends to the wall
        p = into[c]
        if p >= 0:
            left[p] -= 1
            if left[p] == 0:
                order.append(p)                       #@ order

    def total(pulled):                                # what is left is worth this
        inside, x = [0] * n, 0
        for c in order:
            worth = 0 if c == pulled else inside[c] + 1   #@ worth
            if into[c] < 0:
                x ^= worth
            else:
                inside[into[c]] ^= worth
        return x

    for c in range(n):
        if total(c) == 0:
            return c                                  #@ found
    return -1                                         #@ none
`,
        js: `
function firstPlug(into) {
  const n = into.length, open = new Int32Array(n), order = [];
  for (const p of into) if (p >= 0) open[p]++;
  for (let i = 0; i < n; i++) if (open[i] === 0) order.push(i);
  for (const c of order) {                            // from the free ends to the wall
    const p = into[c];
    if (p >= 0 && --open[p] === 0) order.push(p);     //@ order
  }
  function total(pulled) {                            // what is left is worth this
    const inside = new Int32Array(n);
    let x = 0;
    for (const c of order) {
      const worth = c === pulled ? 0 : inside[c] + 1;   //@ worth
      if (into[c] < 0) x ^= worth;
      else inside[into[c]] ^= worth;
    }
    return x;
  }
  for (let c = 0; c < n; c++) {
    if (total(c) === 0) return c;                     //@ found
  }
  return -1;                                          //@ none
}
`,
        java: `
class Solution {
  static int total(int[] into, int[] order, int pulled) {   // what is left is worth this
    int[] inside = new int[into.length];
    int x = 0;
    for (int c : order) {
      int worth = c == pulled ? 0 : inside[c] + 1;    //@ worth
      if (into[c] < 0) x ^= worth;
      else inside[into[c]] ^= worth;
    }
    return x;
  }
  static int firstPlug(int[] into) {
    int n = into.length, size = 0;
    int[] open = new int[n], order = new int[n];
    for (int p : into) if (p >= 0) open[p]++;
    for (int i = 0; i < n; i++) if (open[i] == 0) order[size++] = i;
    for (int k = 0; k < n; k++) {                     // from the free ends to the wall
      int p = into[order[k]];
      if (p >= 0 && --open[p] == 0) order[size++] = p;   //@ order
    }
    for (int c = 0; c < n; c++) {
      if (total(into, order, c) == 0) return c;       //@ found
    }
    return -1;                                        //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

// What is left without one plug is worth this
int total(vector<int>& into, vector<int>& order, int pulled) {
  vector<int> inside(into.size());
  int x = 0;
  for (int c : order) {
    int worth = c == pulled ? 0 : inside[c] + 1;      //@ worth
    if (into[c] < 0) x ^= worth;
    else inside[into[c]] ^= worth;
  }
  return x;
}

int firstPlug(vector<int>& into) {
  int n = into.size();
  vector<int> open(n), order;
  for (int p : into) if (p >= 0) open[p]++;
  for (int i = 0; i < n; i++) if (open[i] == 0) order.push_back(i);
  for (int k = 0; k < n; k++) {                       // from the free ends to the wall
    int p = into[order[k]];
    if (p >= 0 && --open[p] == 0) order.push_back(p);   //@ order
  }
  for (int c = 0; c < n; c++) {
    if (total(into, order, c) == 0) return c;         //@ found
  }
  return -1;                                          //@ none
}
`,
      },
    },
    {
      id: 'wishes-from-the-wall',
      name: 'Hand the wish on from the wall',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three walks over the chains: one for the order, one from the free ends to the wall, and one back. Each chain is looked at once in each of them.',
      idea: [
        'Count the worths once: each plug is worth one more than the XOR of the plugs at the end of its chain. Let x be the XOR of all plugs in the wall. If x is 0, you have lost.',
        'Now go back from the wall and ask what each chain **should** be worth, so that everything together gives 0. At the wall that is `worth ^ x`. If the wish is 0, this plug has to be pulled.',
        'If a chain should be worth t > 0, the plugs at its end should join to t − 1. So each of them gets the wish `worth ^ inside ^ (t - 1)`, with the others left as they are. Every chain with the wish 0 is a winning pull. Take the smallest number.',
      ],
      right: 'A pull changes the worths only on the way from this plug to the wall. Along this way each worth belongs to exactly one value one step further out, as the other plugs at the same end stay as they are. So the total of 0 asks for one exact worth at each chain. A pulled plug is worth 0, so a pull wins exactly where the wish is 0. Wishes may also be larger than the worth now, if two chains had cancelled each other out.',
      use: 'Whenever you want to know for every place of a tree what a change there would do to the whole.',
      views: { lights: LIGHTS },
      *steps({ into }) {
        const { order, worth, inside, x, wish, wins } = plan(into), kids = kidsOf(into), notes = {}, view = (tone = {}) => show(into, { notes: { ...notes }, tone })
        yield { at: into.some((p) => p >= 0) ? 'order' : [], say: 'Order the chains so that each one comes after all that hang on it.', vars: {}, lights: view() }
        for (const c of [...order].reverse()) {
          notes[c] = `${worth[c]}`
          if (!kids[c].length && into[c] >= 0) continue
          const on = kids[c].map((k) => worth[k])
          yield { at: into.some((p) => p >= 0) ? 'worth' : [], say: on.length ? `On chain ${c} hangs ${on.join(' XOR ')}${on.length > 1 ? `, which is ${inside[c]}` : ''}. With the chain itself that is ${worth[c]}.` : `Nothing hangs on chain ${c}, so its plug is worth 1.`, vars: {}, lights: view({ now: [c], pair: kids[c] }) }
        }
        const top = walls(into).map((c) => worth[c])
        if (!x) { yield { at: 'none', say: `The wall holds ${top.join(' and ')}, and the XOR is 0. Every pull changes that, so you have lost. Return -1.`, vars: { x }, lights: view({ bad: walls(into) }) }; return -1 }
        yield { at: 'wall', say: `The wall holds ${top.join(' and ')}, and the XOR is ${x}. So the wish at the wall is the worth XOR ${x}.`, vars: { x }, lights: view({ now: walls(into) }) }
        const zero = []
        for (const c of order) {
          const p = into[c]
          if (wish[c] < 0) continue
          notes[c] = `${worth[c]} → ${wish[c]}`
          if (!wish[c]) zero.push(c)
          yield { at: [p < 0 ? 'wall' : 'down', ...(wish[c] ? [] : ['zero'])], say: `Chain ${c} is worth ${worth[c]} and should be worth ${wish[c]}.${wish[c] ? (kids[c].length ? ` So the plugs on it should join to ${wish[c] - 1}.` : ' But nothing hangs on it that could be pulled.') : ' So pull its plug.'}`, vars: { x, best: zero.length ? Math.min(...zero) : into.length }, lights: view({ now: wish[c] ? [c] : [], good: [...zero] }) }
        }
        yield { at: 'done', say: `${wins.length > 1 ? `Plugs ${wins.join(', ')} win. The smallest number is ${wins[0]}` : `Only plug ${wins[0]} wins`}. Return ${wins[0]}.`, vars: { best: wins[0] }, lights: view({ good: [wins[0]], gone: behind(into, wins[0]).filter((i) => i !== wins[0]) }) }
        return wins[0]
      },
      code: {
        python: `
def first_plug(into):
    n = len(into)
    left = [0] * n
    for p in into:
        if p >= 0:
            left[p] += 1
    order = [i for i in range(n) if left[i] == 0]
    for c in order:                                   # from the free ends to the wall
        p = into[c]
        if p >= 0:
            left[p] -= 1
            if left[p] == 0:
                order.append(p)                       #@ order
    inside, x = [0] * n, 0                            # XOR of all that hangs on a chain
    for c in order:
        if into[c] < 0:
            x ^= inside[c] + 1
        else:
            inside[into[c]] ^= inside[c] + 1          #@ worth
    if x == 0:
        return -1                                     #@ none
    wish, best = [0] * n, n                           # what a chain should be worth, or -1
    for c in reversed(order):                         # from the wall to the free ends
        p, worth = into[c], inside[c] + 1
        if p < 0:
            wish[c] = worth ^ x                       #@ wall
        else:
            wish[c] = worth ^ inside[p] ^ (wish[p] - 1) if wish[p] > 0 else -1   #@ down
        if wish[c] == 0:
            best = min(best, c)                       #@ zero
    return best                                       #@ done
`,
        js: `
function firstPlug(into) {
  const n = into.length, open = new Int32Array(n), order = [];
  for (const p of into) if (p >= 0) open[p]++;
  for (let i = 0; i < n; i++) if (open[i] === 0) order.push(i);
  for (const c of order) {                            // from the free ends to the wall
    const p = into[c];
    if (p >= 0 && --open[p] === 0) order.push(p);     //@ order
  }
  const inside = new Int32Array(n);                   // XOR of all that hangs on a chain
  let x = 0;
  for (const c of order) {
    if (into[c] < 0) x ^= inside[c] + 1;
    else inside[into[c]] ^= inside[c] + 1;            //@ worth
  }
  if (x === 0) return -1;                             //@ none
  const wish = new Int32Array(n);                     // what a chain should be worth, or -1
  let best = n;
  for (const c of order.reverse()) {                  // from the wall to the free ends
    const p = into[c], worth = inside[c] + 1;
    if (p < 0) wish[c] = worth ^ x;                   //@ wall
    else wish[c] = wish[p] > 0 ? worth ^ inside[p] ^ (wish[p] - 1) : -1;   //@ down
    if (wish[c] === 0) best = Math.min(best, c);      //@ zero
  }
  return best;                                        //@ done
}
`,
        java: `
class Solution {
  static int firstPlug(int[] into) {
    int n = into.length, size = 0, x = 0, best = n;
    int[] open = new int[n], order = new int[n];
    for (int p : into) if (p >= 0) open[p]++;
    for (int i = 0; i < n; i++) if (open[i] == 0) order[size++] = i;
    for (int k = 0; k < n; k++) {                     // from the free ends to the wall
      int p = into[order[k]];
      if (p >= 0 && --open[p] == 0) order[size++] = p;   //@ order
    }
    int[] inside = new int[n];                        // XOR of all that hangs on a chain
    for (int c : order) {
      if (into[c] < 0) x ^= inside[c] + 1;
      else inside[into[c]] ^= inside[c] + 1;          //@ worth
    }
    if (x == 0) return -1;                            //@ none
    int[] wish = new int[n];                          // what a chain should be worth, or -1
    for (int k = n - 1; k >= 0; k--) {                // from the wall to the free ends
      int c = order[k], p = into[c], worth = inside[c] + 1;
      if (p < 0) wish[c] = worth ^ x;                 //@ wall
      else wish[c] = wish[p] > 0 ? worth ^ inside[p] ^ (wish[p] - 1) : -1;   //@ down
      if (wish[c] == 0) best = Math.min(best, c);     //@ zero
    }
    return best;                                      //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int firstPlug(vector<int>& into) {
  int n = into.size(), x = 0, best = n;
  vector<int> open(n), order;
  for (int p : into) if (p >= 0) open[p]++;
  for (int i = 0; i < n; i++) if (open[i] == 0) order.push_back(i);
  for (int k = 0; k < n; k++) {                       // from the free ends to the wall
    int p = into[order[k]];
    if (p >= 0 && --open[p] == 0) order.push_back(p);   //@ order
  }
  vector<int> inside(n);                              // XOR of all that hangs on a chain
  for (int c : order) {
    if (into[c] < 0) x ^= inside[c] + 1;
    else inside[into[c]] ^= inside[c] + 1;            //@ worth
  }
  if (x == 0) return -1;                              //@ none
  vector<int> wish(n);                                // what a chain should be worth, or -1
  for (int k = n - 1; k >= 0; k--) {                  // from the wall to the free ends
    int c = order[k], p = into[c], worth = inside[c] + 1;
    if (p < 0) wish[c] = worth ^ x;                   //@ wall
    else wish[c] = wish[p] > 0 ? worth ^ inside[p] ^ (wish[p] - 1) : -1;   //@ down
    if (wish[c] == 0) best = min(best, c);            //@ zero
  }
  return best;                                        //@ done
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts all chains behind a plug', js: `
function firstPlug(into) {
  const n = into.length, open = new Int32Array(n), order = [];
  for (const p of into) if (p >= 0) open[p]++;
  for (let i = 0; i < n; i++) if (open[i] === 0) order.push(i);
  for (const c of order) {
    const p = into[c];
    if (p >= 0 && --open[p] === 0) order.push(p);
  }
  const inside = new Int32Array(n);
  let x = 0;
  for (const c of order) {
    if (into[c] < 0) x ^= inside[c] + 1;
    else inside[into[c]] += inside[c] + 1;
  }
  if (x === 0) return -1;
  const wish = new Int32Array(n);
  let best = n;
  for (const c of order.reverse()) {
    const p = into[c], worth = inside[c] + 1;
    if (p < 0) wish[c] = worth ^ x;
    else wish[c] = wish[p] > 0 ? worth ^ inside[p] ^ (wish[p] - 1) : -1;
    if (wish[c] === 0) best = Math.min(best, c);
  }
  return best;
}
` },
    { name: 'Counts only the longest way', js: `
function firstPlug(into) {
  const n = into.length, open = new Int32Array(n), order = [];
  for (const p of into) if (p >= 0) open[p]++;
  for (let i = 0; i < n; i++) if (open[i] === 0) order.push(i);
  for (const c of order) {
    const p = into[c];
    if (p >= 0 && --open[p] === 0) order.push(p);
  }
  const inside = new Int32Array(n);
  let x = 0;
  for (const c of order) {
    if (into[c] < 0) x ^= inside[c] + 1;
    else inside[into[c]] = Math.max(inside[into[c]], inside[c] + 1);
  }
  if (x === 0) return -1;
  const wish = new Int32Array(n);
  let best = n;
  for (const c of order.reverse()) {
    const p = into[c], worth = inside[c] + 1;
    if (p < 0) wish[c] = worth ^ x;
    else wish[c] = wish[p] > 0 ? worth ^ inside[p] ^ (wish[p] - 1) : -1;
    if (wish[c] === 0) best = Math.min(best, c);
  }
  return best;
}
` },
    { name: 'Pulls plugs only at the wall', js: `
function firstPlug(into) {
  const n = into.length, open = new Int32Array(n), order = [];
  for (const p of into) if (p >= 0) open[p]++;
  for (let i = 0; i < n; i++) if (open[i] === 0) order.push(i);
  for (const c of order) {
    const p = into[c];
    if (p >= 0 && --open[p] === 0) order.push(p);
  }
  const inside = new Int32Array(n);
  let x = 0;
  for (const c of order) {
    if (into[c] < 0) x ^= inside[c] + 1;
    else inside[into[c]] ^= inside[c] + 1;
  }
  if (x === 0) return -1;
  const wish = new Int32Array(n);
  let best = n;
  for (const c of order.reverse()) {
    const p = into[c], worth = inside[c] + 1;
    if (p < 0) wish[c] = worth ^ x;
    else wish[c] = -1;
    if (wish[c] === 0) best = Math.min(best, c);
  }
  return best < n ? best : into.indexOf(-1);
}
` },
    { name: 'Calls itself for every chain', js: `
function firstPlug(into) {
  const n = into.length, on = into.map(() => []), walls = [];
  into.forEach((p, i) => (p < 0 ? walls : on[p]).push(i));
  const worth = [];
  const count = (c) => (worth[c] = 1 + on[c].reduce((x, d) => x ^ count(d), 0));
  const all = walls.reduce((x, c) => x ^ count(c), 0);
  let best = n;
  function down(c, wish) {
    if (wish === 0) best = Math.min(best, c);
    else for (const d of on[c]) down(d, worth[d] ^ (worth[c] - 1) ^ (wish - 1));
  }
  if (all) for (const c of walls) down(c, worth[c] ^ all);
  return all ? best : -1;
}
` },
    { name: 'Believes that numbers grow outwards', js: `
function firstPlug(into) {
  const n = into.length, inside = new Int32Array(n + 1), wish = new Int32Array(n);
  for (let c = n - 1; c >= 0; c--) inside[into[c] < 0 ? n : into[c]] ^= inside[c] + 1;
  if (inside[n] === 0) return -1;
  for (let c = 0; c < n; c++) {
    const p = into[c], worth = inside[c] + 1;
    if (p < 0) wish[c] = worth ^ inside[n];
    else wish[c] = wish[p] > 0 ? worth ^ inside[p] ^ (wish[p] - 1) : -1;
    if (wish[c] === 0) return c;
  }
  return -1;
}
` },
    { name: 'Takes the first plug it finds from the wall', js: `
function firstPlug(into) {
  const n = into.length, open = new Int32Array(n), order = [];
  for (const p of into) if (p >= 0) open[p]++;
  for (let i = 0; i < n; i++) if (open[i] === 0) order.push(i);
  for (const c of order) {
    const p = into[c];
    if (p >= 0 && --open[p] === 0) order.push(p);
  }
  const inside = new Int32Array(n);
  let x = 0;
  for (const c of order) {
    if (into[c] < 0) x ^= inside[c] + 1;
    else inside[into[c]] ^= inside[c] + 1;
  }
  if (x === 0) return -1;
  const wish = new Int32Array(n);
  let best = n;
  for (const c of order.reverse()) {
    const p = into[c], worth = inside[c] + 1;
    if (p < 0) wish[c] = worth ^ x;
    else wish[c] = wish[p] > 0 ? worth ^ inside[p] ^ (wish[p] - 1) : -1;
    if (wish[c] === 0) return c;
  }
  return best;
}
` },
  ],
  mistakes: [
    { title: 'Adding up what hangs on a chain', text: 'Two single chains at the same end are not worth 2. Whatever is pulled there gets its answer at once, so they are worth nothing together. Join them with XOR, and only then add one for the chain itself.', wrong: 'Counts all chains behind a plug', shows: { into: [-1, -1, 1, 1] } },
    { title: 'Pulling only at the wall', text: 'A whole tree can be taken away at the wall, but often a part of it has to stay. Only then what is left on both sides is worth the same.', wrong: 'Pulls plugs only at the wall', shows: { into: [-1, 0, 1, -1] } },
    { title: 'Trusting the numbers', text: 'Nothing says that a chain hangs on one with a smaller number. Find the order first: take a chain when everything that hangs on it is done.', wrong: 'Believes that numbers grow outwards', shows: { into: [2, 0, -1] } },
    { title: 'One call for each chain', text: 'A function that calls itself for the next chain is fine for a bushy tree. In a row of 100,000 chains it is 100,000 calls deep, and the program stops. Two loops over an order do the same without that risk.' },
  ],
  questions: [
    { q: 'Why does one chain below add exactly 1?', a: 'On top of it any worth from 0 to w − 1 can be reached, and with the chain that is 1 to w. Pulling the chain itself gives 0. So everything from 0 to w is there, and w + 1 is the first that is missing.' },
    { q: 'Can a pull make a tree worth more?', a: 'Yes. Two equal trees at one end cancel out. If you take one of them away, the other one counts again. That is why a wish may be larger than the worth now.' },
    { q: 'How many plugs win?', a: 'As many as there are wishes of 0. There is always at least one if x is not 0, because in some tree at the wall a smaller worth is wished for, and every smaller worth can be reached.' },
    { q: 'What if the chains could also form rings?', a: 'Then a whole ring can be drawn together into one point, and its chains hang there as single loops. That needs a search for rings first, and the rest stays as it is here.' },
    { q: 'What if whoever pulls the last plug loses?', a: 'Then pull as before, as long as some plug in the wall is worth 2 or more. Only if you can leave nothing but worths of 1, leave an odd number of them. The first way finds no exception with up to eight chains.' },
  ],
  related: ['saw-a-network-that-stands-on-the-ground', 'red-and-blue-branches', 'piles-of-stones', 'many-tokens-on-a-network'],
}
