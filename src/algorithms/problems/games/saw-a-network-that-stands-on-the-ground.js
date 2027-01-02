const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const lathsOf = (k) => (k === 1 ? '1 lath' : `${k} laths`)
const linksOf = (joints, laths) => { const links = upTo(joints).map(() => []); laths.forEach(([a, b], i) => { links[a].push([b, i]); links[b].push([a, i]) }); return links }
// From the ground upwards, without one lath: the joints in order, and the lath by which each was reached
const walk = (links, without = -1) => { const came = links.map(() => -2), order = [0]; came[0] = -1; for (const v of order) for (const [to, i] of links[v]) if (i !== without && came[to] === -2) { came[to] = i; order.push(to) } return { order, came } }
// The network as it stands: one line for each distance from the ground. Two laths between the same joints are one line with a 2
function figure(joints, laths, tone = {}, more = {}) {
  const { order, came } = walk(linksOf(joints, laths.all ?? laths)), deep = Array(joints).fill(0), all = laths.all ?? laths, on = laths.on ?? upTo(all.length)
  for (const v of order.slice(1)) { const [a, b] = all[came[v]]; deep[v] = deep[a === v ? b : a] + 1 }
  const levels = upTo(Math.max(...deep) + 1).map((d) => order.filter((v) => deep[v] === d)), pos = []
  for (const line of levels) line.forEach((v, i) => { pos[v] = [(i - (line.length - 1) / 2) * 1.3, (levels.length - 1 - deep[v]) * 1.1] })
  const many = new Map()
  for (const i of on) { const [a, b] = all[i], key = `${Math.min(a, b)} ${Math.max(a, b)}`; many.set(key, (many.get(key) ?? 0) + 1) }
  return { nodes: upTo(joints).map(String), edges: [...many].map(([key, k]) => [...key.split(' ').map(Number), ...(k > 1 ? [k] : [])]), pos, tone, ...more }
}
const FIGURE = { type: 'graph', label: 'the figure, 0 is the ground' }

export default {
  rank: 23040,
  title: 'Saw a network that stands on the ground',
  known: ['Green Hackenbush'],
  also: ['Hackenbush on a graph', 'fusion principle', 'colon principle', 'cutting edges of a rooted graph', 'bridges and cycles'],
  level: 'very hard',
  sections: ['advanced-graphs', 'graph-search'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'depth-first search', 'graph', 'tree'],
  topics: ['graph-traversal', 'graphs', 'trees'],
  about: 'After a festival two friends saw a wooden figure apart, lath by lath. Whatever is no longer held by the ground falls. How high must your extra mast be?',

  task: [
    'After a festival a large figure of wooden laths still stands on the meadow. It has `joints` joints with the numbers from 0, and joint 0 stands for the whole ground. Each entry `[a, b]` in `laths` is a lath between two joints. Laths may form rings, and two joints can be joined by several laths. Everything is connected to the ground.',
    'Two friends take it down as a game. In turn each of them saws through **one** lath. What is no longer held by the ground, also by a detour, falls down at once and is out of the game. Whoever finds nothing left to saw loses.',
    'Before the game you may put up a mast beside the figure: a single row of `k` laths, one on top of the other, with its lower end in the ground. Then your friend begins, and both play perfectly. Return the `k` with which you win. It may be 0.',
  ],
  call: {
    name: 'mast',
    takes: {
      joints: { type: 'int', label: 'Joints, 0 is the ground', min: 2, max: 50000 },
      laths: { type: 'int[][]', label: 'Laths (between, and)', min: 0, max: 49999, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid: ({ joints, laths }) => (laths.some((s) => s.length !== 2 || s[0] === s[1] || s[0] >= joints || s[1] >= joints) ? 'Each lath joins two different joints from 0 to joints - 1.' : walk(linksOf(joints, laths)).order.length < joints ? 'Each joint has to be connected to the ground.' : undefined),
  },
  examples: [
    { in: { joints: 5, laths: [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4]] }, out: 3, why: 'The ring from the ground over 1 and 2 has three laths and is worth as much as one lath. The two laths above it are worth 2. Together that makes 1 XOR 2 = 3.' },
    { in: { joints: 4, laths: [[0, 1], [1, 2], [2, 3], [3, 0]] }, out: 0, why: 'After the first cut two separate rows are left, with 0 and 3 or with 1 and 2 laths. You cut so that both are equally long, and then you copy each move on the other side.' },
    { in: { joints: 3, laths: [[0, 1], [0, 1], [1, 2]] }, out: 1, why: 'Two laths lead to joint 1. Your friend cuts one of them, then two laths in a row are left and your single one. You shorten the row to one lath as well.' },
    { in: { joints: 7, laths: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6]] }, out: 2, why: 'On joint 1 stand rows of 2 and 3 laths, together worth 2 XOR 3 = 1. The lath that carries them makes it 2. Adding all laths would give 6.' },
  ],
  limits: [
    { is: '2 to 50,000 joints, all held by the ground', so: 'They may all stand in one row. A function that calls itself for each joint goes too deep for most languages.' },
    { is: '1 to 100,000 laths, several between the same joints too', so: 'To test for each lath whether all still stands without it takes billions of steps. One walk through the network has to be enough.' },
  ],
  hints: [
    'Begin without rings. If rows with the worths a, b and c stand on a joint, they are worth a XOR b XOR c together. What happens to this worth if the joint itself stands on one more lath?',
    'Now a ring, and nothing else. Play through rings of two, three and four laths. Their worth depends only on whether the number of laths is odd or even.',
    'The great help: all joints of a ring may be melted into a single one without changing the worth. Each lath of the ring becomes a small loop that is worth 1. Which laths lie on no ring at all, and how do you find them in one walk?',
  ],
  asks: {
    views: { figure: FIGURE },
    *steps({ joints, laths }) {
      const extra = [...laths, [0, 5], [5, 6], [6, 7]], draw = (on, tone, more) => figure(8, { all: extra, on }, tone, more)
      yield { say: 'Five laths stand on the ground, which is joint 0. Three of them form a ring.', figure: figure(joints, laths, { kept: [0] }) }
      yield { say: 'Cut the lath between 2 and 3: joints 3 and 4 fall down with it.', figure: figure(joints, { all: laths, on: [0, 1, 2] }, { kept: [0], gone: [3, 4] }) }
      yield { say: 'If 0–1 is cut instead, nothing falls. Joint 1 is still held by 2.', figure: figure(joints, { all: laths, on: [1, 2, 3, 4] }, { kept: [0], now: [1] }) }
      yield { say: 'Before the game you put up a mast of 3 laths, here with joints 5, 6 and 7. Your friend begins.', figure: draw(upTo(8), { kept: [0], good: [5, 6, 7] }) }
      yield { say: 'Your friend cuts the lath between 1 and 2. Now three single rows are left, with 1, 3 and 3 laths.', figure: draw([0, 1, 3, 4, 5, 6, 7], { kept: [0], good: [5, 6, 7], now: [1, 2] }) }
      yield { say: 'You cut the row of one lath away. Two rows of 3 are left, and you copy every move from now on.', figure: draw([1, 3, 4, 5, 6, 7], { kept: [0], good: [5, 6, 7], gone: [1] }) }
      yield { say: 'With a mast of 3 you have such an answer to each first cut. Return 3.', figure: draw(upTo(8), { kept: [0], good: [5, 6, 7] }) }
    },
  },
  hidden: [
    { name: 'A single lath', in: { joints: 2, laths: [[1, 0]] }, breaks: 'Laths may be given from either end. One lath needs a mast of one lath.' },
    { name: 'A ring on top of a lath', in: { joints: 4, laths: [[0, 1], [1, 2], [2, 3], [3, 1]] }, breaks: 'Adding the worth of the ring at the ground. It stands on joint 1, so the lath below it is counted on top.', catches: ['Walks as if there were no rings'] },
    { name: 'Two rings with a common lath', in: { joints: 4, laths: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 2]] }, breaks: 'Treating each ring on its own. These two melt into one joint, and the lath in the middle counts only once.', catches: ['Walks as if there were no rings'] },
    { name: 'Three laths side by side', in: { joints: 3, laths: [[0, 1], [0, 1], [1, 2], [1, 2], [1, 2]] }, breaks: 'Keeping only one lath between two joints. Two laths already form a ring.', catches: ['Keeps one lath between two joints'] },
    { name: 'Pairs of laths in a row', in: { joints: 4, laths: [[0, 1], [2, 1], [1, 2], [2, 3], [3, 2]] }, breaks: 'Looking at the joints and not at the laths on the way back. The second lath to the same joint closes a ring.', catches: ['Keeps one lath between two joints'] },
    { name: 'Branches at a ring', in: { joints: 7, laths: [[0, 1], [1, 2], [2, 0], [1, 3], [2, 4], [4, 5], [4, 6]] }, breaks: 'Forgetting branches at the other joints of the ring. After melting they all stand on the same joint.', catches: ['Adds the worths of the branches'] },
    { name: 'A small figure, by chance', size: 300, make: 'random', breaks: 'Trying all orders of cutting. Three hundred laths can be left in more ways than anybody can count.', catches: ['try-all-cuts', 'Counts all laths of a ring'] },
    { name: 'One long row', size: 49999, make: (r, n) => ({ joints: n + 1, laths: upTo(n).map((i) => [i, i + 1]) }), breaks: 'A function that calls itself for each joint, or a new walk for each lath. Every lath here carries all that is above it.', catches: ['try-all-cuts', 'take-out-each-lath'] },
    { name: 'A tall ladder', size: 74998, make: (r, n) => { const k = Math.max(1, Math.floor(n / 3)); return { joints: 2 * k + 1, laths: [[0, 1], [0, 2], ...upTo(k - 1).flatMap((i) => [[2 * i + 1, 2 * i + 3], [2 * i + 2, 2 * i + 4], [2 * i + 1, 2 * i + 2]]), [2 * k - 1, 2 * k]] } }, breaks: 'Melting one ring after the other with a new search each time. Here 25,000 rings are joined to one another.', catches: ['try-all-cuts', 'take-out-each-lath'] },
    { name: 'Most laths, by chance', size: 100000, make: 'worst', breaks: 'Looking for each lath whether it holds something. Many do, and many lie on rings.', catches: ['try-all-cuts', 'take-out-each-lath', 'Adds the worths of the branches'] },
  ],
  random: (r, n) => {
    const joints = n ? Math.max(2, Math.floor(n * 0.8)) : r.int(2, 6), more = n ? Math.max(0, n - joints + 1) : r.int(0, 3)
    const turn = ([a, b]) => (r.int(0, 1) ? [a, b] : [b, a])
    return { joints, laths: [...upTo(joints - 1).map((i) => turn([r.int(0, i), i + 1])), ...upTo(more).map(() => { const a = r.int(0, joints - 1); return [a, (a + r.int(1, Math.max(1, joints - 1))) % joints] }).filter(([a, b]) => a !== b)] }
  },
  worst: (n) => {
    const joints = Math.max(2, Math.ceil(n / 2)), half = Math.max(1, Math.floor(joints / 2))
    return { joints, laths: [...upTo(joints - 1).map((i) => [i + 1 < half ? i : (i * 7919) % (i + 1), i + 1]), ...upTo(n - joints + 1).map((i) => { const a = (i * 31) % half; return [a, half > 1 ? (a + 1 + (i % Math.min(9, half - 1))) % half : 1] })] }
  },

  approaches: [
    {
      id: 'try-all-cuts',
      name: 'Try all orders of cutting',
      time: 'O(2ᵐ · m · (n + m))', space: 'O(2ᵐ · m)', growth: false,
      cost: 'n is the number of joints and m the number of laths. Nearly every choice of laths can be left at some time, and for each choice all cuts are tried.',
      idea: [
        'A state of the game is the set of laths that are still up. Cut each of them once, take away what falls, and ask for the worth of what is left. The worth of the state is the smallest number that none of these has.',
        'A single row of k laths can be cut down to 0, 1 and so on up to k − 1 laths. So its worth is k, and every worth from 0 upwards belongs to exactly one mast.',
        'Two parts at the ground with the worths a and b are together worth a XOR b. That is 0, and so lost for the one who begins, only if both are equal. So the mast has to be as high as the worth of the figure.',
      ],
      right: 'From a state with worth w there are cuts to each smaller worth but none to w itself. That is all that is needed to answer a mast of the same height: each cut in one part is balanced by a cut in the other, down to the end.',
      use: 'For up to some fifteen laths, and to find the rule for rings by trying.',
      views: { figure: FIGURE },
      *steps({ joints, laths }) {
        const all = upTo(laths.length), known = new Map()
        const held = (on) => { const up = new Set([0]); let more = true; while (more) { more = false; for (const i of on) { const [a, b] = laths[i]; if (up.has(a) !== up.has(b)) { up.add(a).add(b); more = true } } } return on.filter((i) => up.has(laths[i][0])) }
        yield { at: 'begin', say: `${lathsOf(laths.length)[0].toUpperCase()}${lathsOf(laths.length).slice(1)} ${laths.length === 1 ? 'stands' : 'stand'} on the ground. Find the worth of each state, the smallest first.`, vars: {}, figure: figure(joints, laths, { kept: [0] }) }
        function* worth(on) {
          const key = on.join()
          if (known.has(key)) return known.get(key)
          const seen = new Set()
          for (const i of on) seen.add(yield* worth(held(on.filter((x) => x !== i))))
          let value = 0
          while (seen.has(value)) value++
          known.set(key, value)
          const up = new Set([0, ...on.flatMap((i) => laths[i])])
          if (on.length) yield { at: 'missing', say: `${on.length === 1 ? '1 lath is' : `${on.length} laths are`} left. The cuts lead to the ${seen.size === 1 ? 'worth' : 'worths'} ${sayAll([...seen].sort((a, b) => a - b))}, so this state is worth ${value}.`, vars: {}, figure: figure(joints, { all: laths, on }, { kept: [0], now: [...up].filter((v) => v), gone: upTo(joints).filter((v) => !up.has(v)) }) }
          return value
        }
        const k = yield* worth(all)
        yield { at: 'end', say: `The whole figure is worth ${k}. So a mast of ${lathsOf(k)} balances it. Return ${k}.`, vars: {}, figure: figure(joints, laths, { kept: [0] }) }
        return k
      },
      code: {
        python: `
def mast(joints, laths):
    known = {}

    def held(mask):
        up, more = {0}, True
        while more:                      # go on until nobody is added
            more = False
            for i, (a, b) in enumerate(laths):
                if mask >> i & 1 and (a in up) != (b in up):
                    up |= {a, b}
                    more = True
        for i, (a, b) in enumerate(laths):
            if mask >> i & 1 and a not in up:
                mask ^= 1 << i
        return mask

    def worth(mask):
        if mask not in known:
            on = [i for i in range(len(laths)) if mask >> i & 1]
            seen = {worth(held(mask ^ 1 << i)) for i in on}
            value = 0
            while value in seen:
                value += 1
            known[mask] = value                      #@ missing
        return known[mask]

    every = (1 << len(laths)) - 1                  #@ begin
    return worth(every)                              #@ end
`,
        js: `
function mast(joints, laths) {
  const known = new Map();
  function held(on) {
    const up = new Set([0]);
    for (let more = true; more;) {   // go on until nobody is added
      more = false;
      for (const i of on) {
        const [a, b] = laths[i];
        if (up.has(a) !== up.has(b)) {
          up.add(a).add(b);
          more = true;
        }
      }
    }
    return on.filter((i) => up.has(laths[i][0]));
  }
  function worth(on) {
    const key = on.join();
    if (known.has(key)) return known.get(key);
    const seen = new Set();
    for (const cut of on) seen.add(worth(held(on.filter((i) => i !== cut))));
    let value = 0;
    while (seen.has(value)) value++;
    known.set(key, value);                           //@ missing
    return value;
  }
  const every = laths.map((_, i) => i);            //@ begin
  return worth(every);                               //@ end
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
  static int[][] laths;
  static final Map<List<Integer>, Integer> known = new HashMap<>();

  static List<Integer> held(List<Integer> on) {
    Set<Integer> up = new HashSet<>(Set.of(0));
    for (boolean more = true; more;) {   // go on until nobody is added
      more = false;
      for (int i : on) {
        int a = laths[i][0], b = laths[i][1];
        if (up.contains(a) != up.contains(b)) {
          up.add(a);
          up.add(b);
          more = true;
        }
      }
    }
    List<Integer> out = new ArrayList<>();
    for (int i : on) if (up.contains(laths[i][0])) out.add(i);
    return out;
  }

  static int worth(List<Integer> on) {
    Integer mark = known.get(on);
    if (mark != null) return mark;
    Set<Integer> seen = new HashSet<>();
    for (Integer cut : on) {
      List<Integer> rest = new ArrayList<>(on);
      rest.remove(cut);
      seen.add(worth(held(rest)));
    }
    int value = 0;
    while (seen.contains(value)) value++;
    known.put(on, value);                            //@ missing
    return value;
  }

  static int mast(int joints, int[][] given) {
    laths = given;
    known.clear();
    List<Integer> every = new ArrayList<>();
    for (int i = 0; i < laths.length; i++) every.add(i);   //@ begin
    return worth(every);                             //@ end
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <vector>
using namespace std;

struct Figure {
  const vector<vector<int>>& laths;
  map<vector<int>, int> known;

  vector<int> held(const vector<int>& on) const {
    set<int> up{0};
    for (bool more = true; more;) {   // go on until nobody is added
      more = false;
      for (int i : on) {
        if (up.count(laths[i][0]) != up.count(laths[i][1])) {
          up.insert(laths[i].begin(), laths[i].end());
          more = true;
        }
      }
    }
    vector<int> out;
    for (int i : on) if (up.count(laths[i][0])) out.push_back(i);
    return out;
  }

  int worth(const vector<int>& on) {
    const auto mark = known.find(on);
    if (mark != known.end()) return mark->second;
    set<int> seen;
    for (size_t cut = 0; cut < on.size(); cut++) {
      vector<int> rest = on;
      rest.erase(rest.begin() + cut);
      seen.insert(worth(held(rest)));
    }
    int value = 0;
    while (seen.count(value)) value++;
    return known[on] = value;                        //@ missing
  }
};

int mast(int joints, const vector<vector<int>>& laths) {
  Figure figure{laths, {}};
  vector<int> every;
  for (size_t i = 0; i < laths.size(); i++) every.push_back((int)i);   //@ begin
  return figure.worth(every);                          //@ end
}
`,
      },
    },
    {
      id: 'take-out-each-lath',
      name: 'Take out each lath and melt what lies on rings',
      time: 'O(m · (n + m))', space: 'O(n + m)', growth: false,
      cost: 'n is the number of joints, m the number of laths. For each lath the whole network is walked through once to see whether all of it still stands.',
      idea: [
        'For a figure **without rings** there is a rule: a lath with something worth w on top of it is worth w + 1, and what stands on the same joint is joined with XOR.',
        'For **rings** there is a second one: melt all joints of a ring into one. Each lath of the ring turns into a loop at this joint. A loop carries nothing, it can only be cut away, so it is worth 1. Two loops cancel out, and only an odd number of them counts.',
        'A lath lies on a ring if everything still stands without it. So take out each lath once and walk through the rest. Melt the ends of all laths on rings. What is left has no rings: go through the joints from the top down to the ground and use the first rule.',
      ],
      right: [
        'The first rule can be seen from the cuts: cutting the lowest lath leads to 0, and a cut above it leads from w to some w′, so here to w′ + 1. So the numbers 0 to w can be reached, and w + 1 cannot.',
        'The second one is a well-known theorem with a long proof: it shows that two joints of a ring that are not melted would always allow a smaller example. Here it was compared with the full search, for 2,500 small networks.',
      ],
      use: 'For some thousand laths, and whenever the program should be easy to check.',
      views: { figure: FIGURE },
      *steps({ joints, laths }) {
        const links = linksOf(joints, laths), { order, came } = walk(links), ring = laths.map(() => false), top = upTo(joints), worth = Array(joints).fill(0)
        const find = (v) => (top[v] === v ? v : find(top[v]))
        const show = (tone, paths = {}, notes = false) => figure(joints, laths, tone, { paths, ...(notes ? { notes: Object.fromEntries(upTo(joints).filter((v) => find(v) === v).map((v) => [v, `worth ${worth[v]}`])) } : {}) })
        for (let i = 0; i < laths.length; i++) {
          const still = walk(links, i).order, [a, b] = laths[i], lost = upTo(joints).filter((v) => !still.includes(v))
          ring[i] = !lost.length
          if (ring[i]) { const [p, q] = [find(a), find(b)].sort((x, y) => x - y); top[q] = p }
          yield { at: ring[i] ? ['without', 'melt'] : 'without', say: lost.length ? `Without the lath ${a}–${b} ${lost.length === 1 ? `joint ${lost[0]} falls` : `joints ${sayAll(lost)} fall`}. So it lies on no ring.` : `Without the lath ${a}–${b} all still stands. It lies on a ring, so melt ${a} and ${b}.`, vars: {}, figure: show({ kept: [0], gone: lost }, { [ring[i] ? 'pair' : 'now']: [[a, b]] }) }
        }
        ring.forEach((on, i) => { if (on) worth[find(laths[i][0])] ^= 1 })
        const loops = ring.filter(Boolean).length
        yield { at: loops ? 'loop' : 'order', say: loops ? `${lathsOf(loops)[0].toUpperCase()}${lathsOf(loops).slice(1)} ${loops === 1 ? 'lies' : 'lie'} on rings. Each is a loop worth 1 at its melted joint, joined with XOR.` : 'There is no ring, so nothing was melted.', vars: {}, figure: show({ kept: [0] }, { pair: laths.filter((_, i) => ring[i]) }, true) }
        for (const v of order.slice(1).reverse()) {
          if (ring[came[v]]) continue
          const [a, b] = laths[came[v]], up = find(a === v ? b : a), w = worth[find(v)], before = worth[up]
          worth[up] ^= w + 1
          yield { at: 'carry', say: `On top of the lath ${a}–${b} the worth is ${w}, so with it ${w + 1}. At the joint below: ${before} XOR ${w + 1} = ${worth[up]}.`, vars: {}, figure: show({ kept: [0], now: [v] }, { pair: laths.filter((_, i) => ring[i]), now: [[a, b]] }, true) }
        }
        yield { at: 'end', say: `At the ground the worth is ${worth[0]}. Return ${worth[0]}.`, vars: {}, figure: show({ good: [0] }, {}, true) }
        return worth[0]
      },
      code: {
        python: `
def walk(links, without):
    came, order = [None] * len(links), [0]
    came[0] = -1
    for v in order:                      # the list grows while it is read
        for to, i in links[v]:
            if i != without and came[to] is None:
                came[to] = i
                order.append(to)
    return order, came


def mast(joints, laths):
    links = [[] for _ in range(joints)]
    for i, (a, b) in enumerate(laths):
        links[a].append((b, i))
        links[b].append((a, i))
    top, worth, ring = list(range(joints)), [0] * joints, []

    def find(v):
        while top[v] != v:
            v = top[v]
        return v

    for i, (a, b) in enumerate(laths):
        ring.append(len(walk(links, i)[0]) == joints)   #@ without
        if ring[i] and find(a) != find(b):
            top[find(a)] = find(b)                   #@ melt
    for i, (a, b) in enumerate(laths):
        if ring[i]:
            worth[find(a)] ^= 1                      #@ loop
    order, came = walk(links, -1)                   #@ order
    for v in reversed(order[1:]):
        if not ring[came[v]]:
            above = sum(laths[came[v]]) - v
            worth[find(above)] ^= worth[find(v)] + 1   #@ carry
    return worth[find(0)]                            #@ end
`,
        js: `
function walk(links, without) {
  const came = new Int32Array(links.length).fill(-2), order = [0];
  came[0] = -1;
  for (const v of order) {   // the list grows while it is read
    for (const [to, i] of links[v]) {
      if (i === without || came[to] !== -2) continue;
      came[to] = i;
      order.push(to);
    }
  }
  return [order, came];
}

function mast(joints, laths) {
  const links = Array.from({ length: joints }, () => []);
  laths.forEach(([a, b], i) => {
    links[a].push([b, i]);
    links[b].push([a, i]);
  });
  const top = links.map((_, v) => v), worth = new Int32Array(joints);
  const find = (v) => {
    while (top[v] !== v) v = top[v];
    return v;
  };
  const ring = laths.map(([a, b], i) => {
    const on = walk(links, i)[0].length === joints;   //@ without
    if (on) top[find(a)] = find(b);                  //@ melt
    return on;
  });
  laths.forEach(([a], i) => {
    if (ring[i]) worth[find(a)] ^= 1;                //@ loop
  });
  const [order, came] = walk(links, -1);            //@ order
  for (const v of order.slice(1).reverse()) {
    const [a, b] = laths[came[v]];
    if (!ring[came[v]]) worth[find(a + b - v)] ^= worth[find(v)] + 1;   //@ carry
  }
  return worth[find(0)];                             //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int[] order, came, top;

  // Fills order and came, and returns how many joints still stand
  static int walk(List<List<int[]>> links, int without) {
    Arrays.fill(came, -2);
    came[0] = -1;
    int size = 1;
    for (int k = 0; k < size; k++) {
      for (int[] next : links.get(order[k])) {
        if (next[1] == without || came[next[0]] != -2) continue;
        came[next[0]] = next[1];
        order[size++] = next[0];
      }
    }
    return size;
  }

  static int find(int v) {
    while (top[v] != v) v = top[v];
    return v;
  }

  static int mast(int joints, int[][] laths) {
    List<List<int[]>> links = new ArrayList<>();
    order = new int[joints];
    came = new int[joints];
    top = new int[joints];
    for (int v = 0; v < joints; v++) {
      links.add(new ArrayList<>());
      top[v] = v;
    }
    for (int i = 0; i < laths.length; i++) {
      links.get(laths[i][0]).add(new int[] {laths[i][1], i});
      links.get(laths[i][1]).add(new int[] {laths[i][0], i});
    }
    int[] worth = new int[joints];
    boolean[] ring = new boolean[laths.length];
    for (int i = 0; i < laths.length; i++) {
      ring[i] = walk(links, i) == joints;             //@ without
      if (ring[i]) top[find(laths[i][0])] = find(laths[i][1]);   //@ melt
    }
    for (int i = 0; i < laths.length; i++) {
      if (ring[i]) worth[find(laths[i][0])] ^= 1;  //@ loop
    }
    walk(links, -1);                                 //@ order
    for (int k = joints - 1; k > 0; k--) {
      int v = order[k], i = came[v], above = laths[i][0] + laths[i][1] - v;
      if (!ring[i]) worth[find(above)] ^= worth[find(v)] + 1;   //@ carry
    }
    return worth[find(0)];                           //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

struct Figure {
  vector<vector<pair<int, int>>> links;
  vector<int> order, came, top;

  // Fills order and came, and returns how many joints still stand
  size_t walk(int without) {
    came.assign(links.size(), -2);
    came[0] = -1;
    order.assign(1, 0);
    for (size_t k = 0; k < order.size(); k++) {
      const int v = order[k];
      for (const auto& [to, i] : links[v]) {
        if (i == without || came[to] != -2) continue;
        came[to] = i;
        order.push_back(to);
      }
    }
    return order.size();
  }

  int find(int v) const {
    while (top[v] != v) v = top[v];
    return v;
  }
};

int mast(int joints, const vector<vector<int>>& laths) {
  const int m = (int)laths.size();
  Figure figure{vector<vector<pair<int, int>>>(joints), {}, {}, vector<int>(joints)};
  iota(figure.top.begin(), figure.top.end(), 0);
  for (int i = 0; i < m; i++) {
    figure.links[laths[i][0]].push_back({laths[i][1], i});
    figure.links[laths[i][1]].push_back({laths[i][0], i});
  }
  vector<int> worth(joints, 0);
  vector<bool> ring(m);
  for (int i = 0; i < m; i++) {
    ring[i] = figure.walk(i) == (size_t)joints;         //@ without
    if (!ring[i]) continue;
    const int a = figure.find(laths[i][0]), b = figure.find(laths[i][1]);
    figure.top[a] = b;                               //@ melt
  }
  for (int i = 0; i < m; i++) if (ring[i]) worth[figure.find(laths[i][0])] ^= 1;   //@ loop
  figure.walk(-1);                                   //@ order
  for (int k = joints - 1; k > 0; k--) {
    const int v = figure.order[k], i = figure.came[v];
    const int above = laths[i][0] + laths[i][1] - v;
    if (!ring[i]) worth[figure.find(above)] ^= worth[figure.find(v)] + 1;  //@ carry
  }
  return worth[figure.find(0)];                        //@ end
}
`,
      },
    },
    {
      id: 'one-walk-with-low-numbers',
      name: 'One walk that finds the rings on its way',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'n is the number of joints, m the number of laths. The walk enters each joint once and looks at each lath from both ends, and nothing is melted in reality.',
      idea: [
        'Walk **deep first** from the ground and number the joints in the order in which they are entered. A lath to a joint that has been entered before closes a ring. Count it once, from the joint that was entered later, as a loop: join a 1 to the worth there.',
        'For each joint keep in `low` the smallest number that can be reached from it, or from what was entered behind it, by such a closing lath. On the way back from a joint to the one before, compare: if `low` is larger than the number of the one before, nothing leads around the lath between them. Then it lies on no ring.',
        'In this case the worth w of the joint is handed back as w + 1. Otherwise both ends are melted: the lath is a loop worth 1, and the worth is handed back as it is, so w XOR 1. At the ground the worth of the whole is ready.',
      ],
      right: [
        'In a walk that goes deep first, a closing lath always leads from a joint to one on the way to it. So a lath of the walk lies on a ring exactly if a closing lath from behind it leads to its first end or even further back. That is what `low` says.',
        'The parts of a melted joint are collected one after the other. As all of them are joined with XOR, the order does not matter, and it does not matter at which of its joints they are collected first. Only when a lath without a ring is passed, the collected worth is complete, and that is when 1 is added.',
      ],
      use: 'For networks of any size. With the same walk you find the weak lines of a power or road network.',
      views: { figure: FIGURE },
      *steps({ joints, laths }) {
        const links = linksOf(joints, laths), order = Array(joints).fill(-1), low = Array(joints).fill(0), worth = Array(joints).fill(0), place = Array(joints).fill(0), way = [[0, -1]]
        const show = (now, paths = {}) => figure(joints, laths, { now: [now], kept: way.map(([v]) => v).filter((v) => v !== now) }, { paths, notes: Object.fromEntries(upTo(joints).filter((v) => order[v] >= 0).map((v) => [v, `${order[v]}/${low[v]}/${worth[v]}`])) })
        let next = 1
        order[0] = 0
        yield { at: 'begin', say: 'Begin at the ground with number 0. At each joint stands: number / low / worth.', vars: {}, figure: show(0) }
        while (way.length) {
          const [v, by] = way.at(-1)
          if (place[v] < links[v].length) {
            const [to, i] = links[v][place[v]++]
            if (i === by) continue
            if (order[to] < 0) {
              order[to] = low[to] = next++; way.push([to, i])
              yield { at: 'enter', say: `Follow the lath ${v}–${to}. Joint ${to} gets number ${order[to]}.`, vars: { v: to }, figure: show(to, { now: [[v, to]] }) }
            } else if (order[to] < order[v]) {
              low[v] = Math.min(low[v], order[to]); worth[v] ^= 1
              yield { at: 'ring', say: `The lath ${v}–${to} closes a ring. Low of joint ${v} is ${low[v]}, and the loop makes its worth ${worth[v]}.`, vars: { v }, figure: show(v, { pair: [[v, to]] }) }
            }
            continue
          }
          way.pop()
          if (!way.length) break
          const up = way.at(-1)[0]
          if (low[v] > order[up]) {
            worth[up] ^= worth[v] + 1
            yield { at: 'carry', say: `Back from ${v}: low ${low[v]} is larger than ${order[up]}, so no ring. Hand back ${worth[v]} + 1, and joint ${up} is worth ${worth[up]}.`, vars: { v, up }, figure: show(up, { now: [[v, up]] }) }
          } else {
            worth[up] ^= worth[v] ^ 1; low[up] = Math.min(low[up], low[v])
            yield { at: 'melt', say: `Back from ${v}: low ${low[v]} is not larger than ${order[up]}, so ${v} and ${up} melt. Hand back ${worth[v]} XOR 1, and joint ${up} is worth ${worth[up]}.`, vars: { v, up }, figure: show(up, { pair: [[v, up]] }) }
          }
        }
        yield { at: 'end', say: `The ground is worth ${worth[0]}. Return ${worth[0]}.`, vars: {}, figure: show(0) }
        return worth[0]
      },
      code: {
        python: `
def mast(joints, laths):
    links = [[] for _ in range(joints)]
    for i, (a, b) in enumerate(laths):
        links[a].append((b, i))
        links[b].append((a, i))
    order, low, worth, place = [-1] * joints, [0] * joints, [0] * joints, [0] * joints
    order[0], count, way = 0, 1, [(0, -1)]           #@ begin
    while way:
        v, by = way[-1]
        if place[v] < len(links[v]):
            to, i = links[v][place[v]]
            place[v] += 1
            if i == by:
                continue
            if order[to] < 0:
                order[to] = low[to] = count          #@ enter
                count += 1
                way.append((to, i))
            elif order[to] < order[v]:
                low[v] = min(low[v], order[to])      #@ ring
                worth[v] ^= 1                        #@ ring
        else:
            way.pop()
            if not way:
                break
            up = way[-1][0]
            if low[v] > order[up]:
                worth[up] ^= worth[v] + 1            #@ carry
            else:
                worth[up] ^= worth[v] ^ 1            #@ melt
                low[up] = min(low[up], low[v])       #@ melt
    return worth[0]                                  #@ end
`,
        js: `
function mast(joints, laths) {
  const links = Array.from({ length: joints }, () => []);
  laths.forEach(([a, b], i) => {
    links[a].push([b, i]);
    links[b].push([a, i]);
  });
  const order = new Int32Array(joints).fill(-1), low = new Int32Array(joints);
  const worth = new Int32Array(joints), place = new Int32Array(joints);
  const way = [[0, -1]];                             //@ begin
  let next = 1;
  order[0] = 0;
  while (way.length) {
    const [v, by] = way.at(-1);
    if (place[v] < links[v].length) {
      const [to, i] = links[v][place[v]++];
      if (i === by) continue;
      if (order[to] < 0) {
        order[to] = low[to] = next++;                //@ enter
        way.push([to, i]);
      } else if (order[to] < order[v]) {
        low[v] = Math.min(low[v], order[to]);        //@ ring
        worth[v] ^= 1;                               //@ ring
      }
      continue;
    }
    way.pop();
    if (!way.length) break;
    const up = way.at(-1)[0];
    if (low[v] > order[up]) {
      worth[up] ^= worth[v] + 1;                     //@ carry
    } else {
      worth[up] ^= worth[v] ^ 1;                     //@ melt
      low[up] = Math.min(low[up], low[v]);           //@ melt
    }
  }
  return worth[0];                                   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int mast(int joints, int[][] laths) {
    List<List<int[]>> links = new ArrayList<>();
    for (int v = 0; v < joints; v++) links.add(new ArrayList<>());
    for (int i = 0; i < laths.length; i++) {
      links.get(laths[i][0]).add(new int[] {laths[i][1], i});
      links.get(laths[i][1]).add(new int[] {laths[i][0], i});
    }
    int[] order = new int[joints], low = new int[joints], worth = new int[joints];
    int[] place = new int[joints], way = new int[joints], by = new int[joints];
    Arrays.fill(order, -1);
    int next = 1, size = 1;
    order[0] = 0;
    by[0] = -1;                                      //@ begin
    while (size > 0) {
      int v = way[size - 1];
      if (place[v] < links.get(v).size()) {
        int[] lath = links.get(v).get(place[v]++);
        int to = lath[0];
        if (lath[1] == by[v]) continue;
        if (order[to] < 0) {
          order[to] = low[to] = next++;              //@ enter
          by[to] = lath[1];
          way[size++] = to;
        } else if (order[to] < order[v]) {
          low[v] = Math.min(low[v], order[to]);      //@ ring
          worth[v] ^= 1;                             //@ ring
        }
        continue;
      }
      size--;
      if (size == 0) break;
      int up = way[size - 1];
      if (low[v] > order[up]) {
        worth[up] ^= worth[v] + 1;                   //@ carry
      } else {
        worth[up] ^= worth[v] ^ 1;                   //@ melt
        low[up] = Math.min(low[up], low[v]);         //@ melt
      }
    }
    return worth[0];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int mast(int joints, const vector<vector<int>>& laths) {
  vector<vector<pair<int, int>>> links(joints);
  for (int i = 0; i < (int)laths.size(); i++) {
    links[laths[i][0]].push_back({laths[i][1], i});
    links[laths[i][1]].push_back({laths[i][0], i});
  }
  vector<int> order(joints, -1), low(joints, 0), worth(joints, 0), by(joints, -1);
  vector<size_t> place(joints, 0);
  vector<int> way{0};                                //@ begin
  int next = 1;
  order[0] = 0;
  while (!way.empty()) {
    const int v = way.back();
    if (place[v] < links[v].size()) {
      const auto [to, i] = links[v][place[v]++];
      if (i == by[v]) continue;
      if (order[to] < 0) {
        order[to] = low[to] = next++;                //@ enter
        by[to] = i;
        way.push_back(to);
      } else if (order[to] < order[v]) {
        low[v] = min(low[v], order[to]);             //@ ring
        worth[v] ^= 1;                               //@ ring
      }
      continue;
    }
    way.pop_back();
    if (way.empty()) break;
    const int up = way.back();
    if (low[v] > order[up]) {
      worth[up] ^= worth[v] + 1;                     //@ carry
    } else {
      worth[up] ^= worth[v] ^ 1;                     //@ melt
      low[up] = min(low[up], low[v]);                //@ melt
    }
  }
  return worth[0];                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Walks as if there were no rings', 'worth[v] + 1', 'worth[v] + 1', 'laths'],
    ['Counts all laths of a ring', 'worth[v] + 1', 'worth[v]; loops[up] += loops[v] + 1', 'laths'],
    ['Adds the worths of the branches', 'worth[v] + 1', 'worth[v] ^ 1', 'laths', '+='],
    ['Keeps one lath between two joints', 'worth[v] + 1', 'worth[v] ^ 1', '[...new Map(laths.map(([a, b]) => [Math.min(a, b) + " " + Math.max(a, b), [a, b]])).values()]'],
  ].map(([name, hang, melt, given, join = '^=']) => ({
    name,
    js: `
function mast(joints, laths) {
  const links = Array.from({ length: joints }, () => []), loops = Array(joints).fill(0);
  ${given}.forEach(([a, b], i) => { links[a].push([b, i]); links[b].push([a, i]); });
  const order = Array(joints).fill(-1), low = Array(joints).fill(0), worth = Array(joints).fill(0);
  const place = Array(joints).fill(0), way = [[0, -1]];
  let next = 1;
  order[0] = 0;
  while (way.length) {
    const [v, by] = way.at(-1);
    if (place[v] < links[v].length) {
      const [to, i] = links[v][place[v]++];
      if (i === by) continue;
      if (order[to] < 0) { order[to] = low[to] = next++; way.push([to, i]); }
      else if (order[to] < order[v]) { low[v] = Math.min(low[v], order[to]); ${name.startsWith('Counts') ? 'loops[v]++' : 'worth[v] ^= 1'}; }
      continue;
    }
    way.pop();
    if (!way.length) { worth[0] ^= loops[0]; break; }
    const up = way.at(-1)[0];
    if (low[v] > order[up]) { worth[v] ^= loops[v]; worth[up] ${join} ${hang}; }
    else { worth[up] ${join} ${melt}; low[up] = Math.min(low[up], low[v]); }
  }
  return worth[0];
}
`,
  })),
  mistakes: [
    { title: 'Cutting the ring open', text: 'A ring is not a row that happens to end at the ground. After one cut in the middle two rows are left, not one, so all its joints have to be melted into one before the rule for rows is used.', wrong: 'Walks as if there were no rings', shows: { joints: 4, laths: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 0]] } },
    { title: 'Taking the length of a ring', text: 'A ring of five laths is worth 1, not 5. Its loops are five single games with the worth 1, joined with XOR, and pairs of them cancel out.', wrong: 'Counts all laths of a ring', shows: { joints: 5, laths: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] } },
    { title: 'Adding branches', text: 'Two rows of equal length at the same joint are worth nothing together, for each cut can be copied. So branches are joined with XOR. Only the single lath that carries a joint adds 1.', wrong: 'Adds the worths of the branches', shows: { joints: 4, laths: [[0, 1], [1, 2], [1, 3]] } },
    { title: 'Recognising the way back by its joint', text: 'Whoever ignores every lath that leads back to the joint before overlooks a second lath between the same two joints. Compare the number of the lath, not the joint.', wrong: 'Keeps one lath between two joints', shows: { joints: 2, laths: [[0, 1], [0, 1]] } },
  ],
  questions: [
    { q: 'Why is there exactly one mast with which I win?', a: 'A mast of k laths is worth k. Together with the figure the worth is 0 only if k is equal to the worth of the figure, and your friend loses only from worth 0. Since every number is the worth of one mast, there is always a right one.' },
    { q: 'How do I win the game itself?', a: 'After each cut of your friend the worth is no longer 0. Look for a cut after which it is 0 again: work out the worth for each possible cut, or go up from the ground and ask at each lath which worth it would need.' },
    { q: 'Does it matter at which places the figure stands on the ground?', a: 'No. All places at the ground count as the same joint, since none of them can fall. So a lath from one place of the ground to another one would be a loop, worth 1, and two rows that meet above form a ring with the ground.' },
    { q: 'What if some laths may be cut only by one of the two?', a: 'Then the worths are no longer whole numbers that are joined with XOR. That is another theory, in which positions can be worth a half or a quarter of a move. The melting of rings does not hold there.' },
  ],
  related: ['piles-of-stones', 'token-on-a-network-of-arrows', 'coins-that-climb-a-tree'],
}
