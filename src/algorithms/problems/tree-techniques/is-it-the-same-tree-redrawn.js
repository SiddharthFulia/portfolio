const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const many = (x, word) => (x === 1 ? `1 ${word}` : `${x} ${word}s`)
// The atoms of the first drawing are called A, B, C …, those of the second P, Q, R …
const nameIn = (which) => (i) => (i < 8 ? String.fromCharCode((which ? 80 : 65) + i) : `${which ? 'Y' : 'X'}${i}`)
const FIRST = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5]], SECOND = [[2, 0], [0, 4], [4, 1], [1, 5], [4, 3]]
const SPOTS = { [JSON.stringify(FIRST)]: [[0, 0.8], [1, 0.8], [2, 0.8], [3, 0.8], [4, 0.8], [1, 0]], [JSON.stringify(SECOND)]: [[1, 0.6], [3, 0.6], [0, 0], [2, 0.8], [2, 0], [4, 0]] }
const nearOf = (bonds) => { const near = upTo(bonds.length + 1).map(() => []); for (const [a, b] of bonds) { near[a].push(b); near[b].push(a) } return near }
const paint = (bonds, which) => (state = {}) => ({ nodes: upTo(bonds.length + 1).map(nameIn(which)), edges: bonds, ...(SPOTS[JSON.stringify(bonds)] ? { pos: SPOTS[JSON.stringify(bonds)] } : {}), ...state })
function walkFrom(near, start) { const from = near.map(() => -1), order = [start], depth = near.map(() => 0); from[start] = start; for (const a of order) for (const b of near[a]) if (from[b] < 0) { from[b] = a; depth[b] = depth[a] + 1; order.push(b) } return { from, order, depth } }
// Why is this no molecule of carbon atoms without a ring?
function fault(bonds) {
  const n = bonds.length + 1
  if (bonds.some((x) => x.length !== 2)) return 'Each bond needs two atoms, such as [0, 3].'
  if (bonds.some(([a, b]) => a === b)) return 'A bond has to join two different atoms.'
  const far = bonds.flat().find((x) => x >= n)
  if (far !== undefined) return `${n - 1} bonds hold ${n} atoms together, so the last one has the number ${n - 1}. There is no atom ${far}.`
  const near = nearOf(bonds)
  if (walkFrom(near, 0).order.length < n) return 'All atoms of a molecule have to hang together, and there may be no ring.'
  if (near.some((x) => x.length > 4)) return 'A carbon atom has at most 4 bonds.'
}
// The same molecule with other numbers, its bonds in another order
function redrawn(bonds, int) {
  const mix = (xs) => { const out = [...xs]; for (let i = out.length - 1; i > 0; i--) { const j = int(0, i); [out[i], out[j]] = [out[j], out[i]] } return out }
  const to = mix(upTo(bonds.length + 1))
  return mix(bonds).map(([a, b]) => (int(0, 1) ? [to[a], to[b]] : [to[b], to[a]]))
}
// One end atom goes to another place
function moved(bonds, int) {
  const near = nearOf(bonds), n = near.length, ends = upTo(n).filter((a) => near[a].length === 1), end = ends[int(0, ends.length - 1)]
  const free = upTo(n).filter((a) => a !== end && a !== near[end][0] && near[a].length < 4)
  if (!free.length) return bonds
  return [...bonds.filter((x) => !x.includes(end)), [end, free[int(0, free.length - 1)]]]
}
function grown(n, int, deep) {
  const bonds = [], count = Array(n).fill(0)
  for (let i = 1; i < n; i++) { let a; do a = int(Math.max(0, i - deep), i - 1); while (count[a] > 3); count[a]++; count[i]++; bonds.push([a, i]) }
  return bonds
}
// The beginning that the wrong answers share: hang a molecule by an atom and read its text
const START = `
  const nearOf = (bonds) => { const near = Array.from({ length: bonds.length + 1 }, () => []); for (const [a, b] of bonds) { near[a].push(b); near[b].push(a); } return near; };
  const walk = (near, top) => { const from = near.map(() => -1), order = [top]; from[top] = top; for (const a of order) for (const b of near[a]) if (from[b] < 0) { from[b] = a; order.push(b); } return { from, order }; };
  const hang = (near, top, sorted = true) => { const { from, order } = walk(near, top), below = near.map(() => []); let text = ''; for (const a of order.reverse()) { text = '(' + (sorted ? below[a].sort() : below[a]).join('') + ')'; below[from[a]].push(text); } return text; };
  const middles = (near) => { const far = walk(near, 0).order.at(-1), { from, order } = walk(near, far), way = [order.at(-1)]; while (way.at(-1) !== far) way.push(from[way.at(-1)]); return [way[way.length >> 1], way[(way.length - 1) >> 1]]; };`

export default {
  rank: 794,
  title: 'Is it the same tree, redrawn',
  known: ['tree isomorphism', 'AHU algorithm'],
  also: ['free tree isomorphism', 'canonical form of a tree', 'compare unrooted trees', 'tree centre'],
  level: 'hard',
  sections: ['advanced-graphs'],
  tags: ['tree', 'graph', 'hash map', 'sorting', 'backtracking'],
  topics: ['trees', 'hash-tables', 'sorting'],
  about: 'Two pupils have drawn a molecule, each with atoms in other places and with other numbers. Find out whether it is the same molecule.',

  task: [
    'Two pupils have each drawn a molecule: its carbon atoms and the bonds between them. The atoms lie in other places on the paper, and each pupil has numbered them in a different way. Have they drawn **the same molecule**?',
    'Each drawing is a list of bonds. A bond `[a, b]` joins the atoms `a` and `b`, and the atoms are numbered from 0. All atoms of a molecule hang together, there is no ring, and no carbon atom has more than 4 bonds.',
    'Return `true` if the atoms of `first` can be laid on the atoms of `second` so that every bond lies on a bond and nothing is left over. Otherwise return `false`. Only the bonds count, not where an atom was drawn.',
    'The drawings call the atoms of the first molecule A, B, C and so on, and those of the second P, Q, R.',
  ],
  call: {
    name: 'sameMolecule',
    takes: {
      first: { type: 'int[][]', label: 'Bonds in the first drawing', min: 0, max: 9999, least: 1, upTo: 9999, most: 6 },
      second: { type: 'int[][]', label: 'Bonds in the second drawing', min: 0, max: 9999, least: 1, upTo: 9999, most: 6 },
    },
    gives: 'bool',
    valid({ first, second }) {
      const one = fault(first), two = fault(second)
      if (one) return `First drawing: ${one}`
      if (two) return `Second drawing: ${two}`
    },
  },
  examples: [
    { in: { first: FIRST, second: SECOND }, out: false, why: 'Both are a chain of five atoms with one more atom at the side. In the first drawing it hangs on the second atom of the chain, in the second one on the atom in the middle.' },
    { in: { first: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6]], second: [[6, 2], [0, 5], [3, 1], [6, 5], [6, 4], [3, 0]] }, out: true, why: 'Lay A, B, C, D, E, F, G on R, V, U, P, S, Q, T. In both there is a chain of six atoms, and the seventh hangs on the last but one.' },
    { in: { first: [[0, 2], [2, 1], [1, 3]], second: [[1, 0], [1, 3], [2, 1]] }, out: false, why: 'Four atoms each. The first drawing is a chain, in the second one three atoms hang on Q.' },
  ],
  limits: [
    { is: '1 to 9,999 bonds in each drawing', so: 'So up to 10,000 atoms. An answer needs something better than trying which atom lies on which.' },
    { is: 'No atom has more than 4 bonds', so: 'That is a rule of carbon. The ways shown here also work without it.', met: ({ first }) => Math.max(...nearOf(first).map((x) => x.length)) === 4 },
  ],
  hints: [
    'Count how many atoms have one bond, two bonds and so on. When the counts differ you are done. Do two molecules with equal counts have to be the same?',
    'If both molecules had a top atom, you could describe each one from the top down. Which atom can be the top, so that every drawing of the molecule gives the same one?',
    'Take off all atoms with a single bond, and then again those that have a single bond now. What is left at the end? And what do you have to remember about the atoms that are gone?',
  ],
  asks: {
    views: { first: { type: 'graph', label: 'first drawing' }, second: { type: 'graph', label: 'second drawing' } },
    *steps({ first, second }) {
      const one = paint(first, 0), two = paint(second, 1)
      yield { say: 'Two drawings with six atoms and five bonds each. The atoms are named A to F and P to U, and the names say nothing about who belongs to whom.', first: one(), second: two() }
      yield { say: 'Where an atom lies on the paper does not count. Only the bonds do: A hangs on B, and B also holds C and F.', first: one({ tone: { now: [0, 1, 2, 5] }, paths: { now: [[0, 1], [1, 2], [1, 5]] } }), second: two() }
      yield { say: 'Both have three atoms with 1 bond, two with 2 bonds and one with 3 bonds. But equal counts are not enough.', first: one({ notes: [1, 3, 2, 2, 1, 1] }), second: two({ notes: [2, 2, 1, 1, 3, 1] }) }
      yield { say: 'B and T have 3 bonds, so B would have to lie on T. Two atoms with a single bond hang on B, but only one on T.', first: one({ tone: { now: [1], bad: [0, 5] } }), second: two({ tone: { now: [4], bad: [3] } }) }
      yield { say: 'So the atoms cannot be laid on each other. These are two different molecules, return false.', first: one({ tone: { bad: [1] } }), second: two({ tone: { bad: [4] } }) }
    },
  },
  cases: [
    { name: 'A single bond', in: { first: [[0, 1]], second: [[1, 0]] } },
    { name: 'Different numbers of atoms', in: { first: [[0, 1], [1, 2], [2, 3]], second: [[0, 1], [1, 2]] } },
    { name: 'A chain in another order', in: { first: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], second: [[3, 0], [5, 3], [1, 5], [4, 1], [2, 4]] } },
    { name: 'Four atoms around one', in: { first: [[0, 1], [0, 2], [0, 3], [0, 4]], second: [[4, 0], [1, 4], [4, 2], [3, 4]] } },
    { name: 'The side atom sits one place further', in: { first: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6]], second: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6]] } },
    { name: 'The first molecule with other numbers', in: { first: FIRST, second: [[0, 2], [2, 1], [3, 2], [4, 3], [5, 4]] } },
    { name: 'Two atoms in the middle', in: { first: [[0, 1], [1, 2], [2, 3], [1, 4], [1, 5]], second: [[4, 1], [3, 4], [2, 4], [5, 0], [5, 4]] } },
    { name: 'Eight atoms with two side atoms', in: { first: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [2, 7]], second: [[6, 1], [0, 4], [5, 3], [5, 7], [1, 2], [4, 3], [5, 1]] } },
    { name: 'Nine atoms, turned round', in: { first: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [1, 7], [3, 8]], second: [[8, 3], [3, 5], [5, 1], [1, 0], [0, 7], [0, 4], [0, 6], [5, 2]] } },
    { name: 'Ten atoms, the neighbours look alike too', in: { first: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [3, 7], [4, 8], [6, 9]], second: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [3, 7], [4, 8], [8, 9]] } },
  ],
  large: [1000, 10000],
  random(r, n) {
    const int = (a, b) => r.int(a, b), first = grown(n ?? r.int(4, 7), int, n ? 12 : 5)
    return { first, second: redrawn(r.chance(0.5) ? first : moved(first, int), int) }
  },
  // A long chain with an atom at every second place. In the second drawing one of them near the middle sits one place further
  worst(n) {
    const size = Math.max(6, n), chain = Math.floor((2 * size) / 3), bonds = upTo(chain - 1).map((i) => [i, i + 1])
    for (let i = chain; i < size; i++) bonds.push([2 * (i - chain) + 1, i])
    let seed = 5
    const int = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (Math.floor(seed / 65536) % (b - a + 1)) }
    const at = chain + Math.floor((size - chain) / 2), other = bonds.map(([a, b]) => (b === at ? [a + 1, b] : [a, b]))
    return { first: bonds, second: redrawn(other, int) }
  },

  approaches: [
    {
      id: 'lay-on-each-other',
      name: 'Lay the atoms on each other and try',
      time: 'O(n · 3ⁿ)', space: 'O(n)',
      growth: false,
      cost: 'The first atom can lie on each of the n others. A later one has at most 4 or 3 places. So 3ⁿ is a limit that is never reached: 11 atoms take some hundred tries, not 177,147. But with each further atom it is still about half as many again.',
      idea: [
        'Lay the first atom, A, on some atom of the other molecule. Then follow the bonds. Every other atom hangs on one that is laid already, so its partner has to be a free neighbour of that one’s partner.',
        '`order` is the order in which the atoms are laid, and `hangs` says on which earlier atom each one hangs. The function `lay` puts the next atom on a free neighbour. If that leads nowhere, it takes the atom back and tries another one. `partner` says where each atom lies, `used` which places are taken, and `near1` and `near2` hold the neighbours.',
      ],
      right: 'If the molecules are the same, the right partners are among the ways that are tried. And if all atoms have a partner, each bond of the first molecule lies on a bond of the second. Both have the same number of bonds, so nothing is left over.',
      use: 'For small molecules, and when you want to know which atom lies on which.',
      views: { first: { type: 'graph', label: 'first, beside the atoms: their partners' }, second: { type: 'graph', label: 'second drawing' } },
      *steps({ first, second }) {
        const one = paint(first, 0), two = paint(second, 1), near1 = nearOf(first), near2 = nearOf(second), n = near1.length, A = nameIn(0), P = nameIn(1)
        if (near2.length !== n) { yield { at: 'size', say: `The first molecule has ${n} atoms, the second has ${near2.length}. So they cannot be the same.`, first: one(), second: two() }; return false }
        const { from, order } = walkFrom(near1, 0)
        yield { at: 'order', say: `Both have ${n} atoms. Lay them in the order ${order.map(A).join(', ')}: so each one hangs on an atom that was laid before.`, first: one({ tone: { now: [0] } }), second: two() }
        for (const start of upTo(n)) {
          const partner = new Map()
          let most = new Map()
          const lay = (i) => {
            if (partner.size > most.size) most = new Map(partner)
            if (i === n) return true
            for (const x of i ? near2[partner.get(from[order[i]])] : [start]) {
              if ([...partner.values()].includes(x)) continue
              partner.set(order[i], x)
              if (lay(i + 1)) return true
              partner.delete(order[i])
            }
            return false
          }
          const works = lay(0), pairs = [...most].map(([a, x]) => `${A(a)}–${P(x)}`), notes = upTo(n).map((a) => (most.has(a) ? P(most.get(a)) : ''))
          const laid = [...most.keys()], under = [...most.values()], links = (bonds, on) => bonds.filter(([a, b]) => on.includes(a) && on.includes(b))
          if (works) {
            yield { at: 'lay', say: `Lay ${A(0)} on ${P(start)} and follow the bonds. This time it works out: ${list(pairs)}.`, first: one({ notes, tone: { good: laid }, paths: { good: first } }), second: two({ tone: { good: under }, paths: { good: second } }) }
            yield { at: 'end', say: 'Every atom has a partner, and every bond lies on a bond. It is the same molecule.', first: one({ notes, tone: { good: laid } }), second: two({ tone: { good: under } }) }
            return true
          }
          const stuck = order[most.size], on = most.get(from[stuck])
          yield { at: ['lay', 'back'], say: `Lay ${A(0)} on ${P(start)}. ${pairs.length === 1 ? 'Nothing else fits' : `The farthest try: ${list(pairs)}`}. Then ${A(stuck)} hangs on ${A(from[stuck])}, but next to ${P(on)} nothing is free.`, first: one({ notes, tone: { now: laid, bad: [stuck] }, paths: { now: links(first, laid) } }), second: two({ tone: { now: under.filter((x) => x !== on), bad: [on] }, paths: { now: links(second, under) } }) }
        }
        yield { at: 'end', say: `${A(0)} was tried on all ${n} atoms, and it never worked out. These are two different molecules.`, first: one({ tone: { bad: [0] } }), second: two() }
        return false
      },
      code: {
        python: `
import sys

def same_molecule(first, second):
    sys.setrecursionlimit(20000)
    n = len(first) + 1
    if len(second) + 1 != n:                   #@ size
        return False

    def neighbours(bonds):
        near = [[] for _ in range(n)]
        for a, b in bonds:
            near[a].append(b)
            near[b].append(a)
        return near

    near1, near2 = neighbours(first), neighbours(second)
    order, hangs = [0], {0: None}              #@ order
    for a in order:
        for b in near1[a]:
            if b not in hangs:
                hangs[b] = a
                order.append(b)

    partner, used = {}, set()

    def lay(i):
        if i == n:
            return True
        a = order[i]
        for x in near2[partner[hangs[a]]] if i else range(n):
            if x not in used:
                partner[a] = x                 #@ lay
                used.add(x)
                if lay(i + 1):
                    return True
                used.remove(x)                 #@ back
        return False

    return lay(0)                              #@ end
`,
        js: `
function sameMolecule(first, second) {
  const n = first.length + 1;
  if (second.length + 1 !== n) return false;   //@ size

  function neighbours(bonds) {
    const near = Array.from({ length: n }, () => []);
    for (const [a, b] of bonds) {
      near[a].push(b);
      near[b].push(a);
    }
    return near;
  }

  const near1 = neighbours(first), near2 = neighbours(second);
  const order = [0], hangs = new Map([[0, -1]]);   //@ order
  for (const a of order) {
    for (const b of near1[a]) {
      if (hangs.has(b)) continue;
      hangs.set(b, a);
      order.push(b);
    }
  }

  const partner = Array(n).fill(-1), used = new Set();
  function lay(i) {
    if (i === n) return true;
    const a = order[i];
    for (const x of i ? near2[partner[hangs.get(a)]] : near2.keys()) {
      if (used.has(x)) continue;
      partner[a] = x;                          //@ lay
      used.add(x);
      if (lay(i + 1)) return true;
      used.delete(x);                          //@ back
    }
    return false;
  }
  return lay(0);                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near1, near2;
  static List<Integer> order;
  static int[] hangs, partner;
  static boolean[] used;

  static boolean sameMolecule(int[][] first, int[][] second) {
    int n = first.length + 1;
    if (second.length + 1 != n) return false;  //@ size
    near1 = neighbours(first);
    near2 = neighbours(second);
    order = new ArrayList<>(List.of(0));       //@ order
    hangs = new int[n];
    Arrays.fill(hangs, -1);
    for (int i = 0; i < order.size(); i++) {
      int a = order.get(i);
      for (int b : near1.get(a)) {
        if (b == 0 || hangs[b] >= 0) continue;
        hangs[b] = a;
        order.add(b);
      }
    }
    partner = new int[n];
    used = new boolean[n];
    return lay(0);                             //@ end
  }

  static boolean lay(int i) {
    if (i == order.size()) return true;
    int a = order.get(i);
    List<Integer> places = i > 0 ? near2.get(partner[hangs[a]]) : order;
    for (int x : places) {
      if (used[x]) continue;
      partner[a] = x;                          //@ lay
      used[x] = true;
      if (lay(i + 1)) return true;
      used[x] = false;                         //@ back
    }
    return false;
  }

  static List<List<Integer>> neighbours(int[][] bonds) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i <= bonds.length; i++) near.add(new ArrayList<>());
    for (int[] bond : bonds) {
      near.get(bond[0]).add(bond[1]);
      near.get(bond[1]).add(bond[0]);
    }
    return near;
  }
}
`,
        cpp: `
#include <functional>
#include <vector>
using namespace std;

vector<vector<int>> neighbours(const vector<vector<int>>& bonds) {
  vector<vector<int>> near(bonds.size() + 1);
  for (auto& bond : bonds) {
    near[bond[0]].push_back(bond[1]);
    near[bond[1]].push_back(bond[0]);
  }
  return near;
}

bool sameMolecule(const vector<vector<int>>& first, const vector<vector<int>>& second) {
  if (first.size() != second.size()) return false;   //@ size
  int n = first.size() + 1;
  auto near1 = neighbours(first), near2 = neighbours(second);
  vector<int> order = {0}, hangs(n, -1);       //@ order
  for (int i = 0; i < (int)order.size(); i++) {
    int a = order[i];
    for (int b : near1[a]) {
      if (b == 0 || hangs[b] >= 0) continue;
      hangs[b] = a;
      order.push_back(b);
    }
  }

  vector<int> partner(n);
  vector<bool> used(n, false);
  function<bool(int)> lay = [&](int i) {
    if (i == n) return true;
    int a = order[i];
    for (int x : i ? near2[partner[hangs[a]]] : order) {
      if (used[x]) continue;
      partner[a] = x;                          //@ lay
      used[x] = true;
      if (lay(i + 1)) return true;
      used[x] = false;                         //@ back
    }
    return false;
  };
  return lay(0);                               //@ end
}
`,
      },
    },
    {
      id: 'hang-by-the-middle',
      name: 'Hang both by the middle and describe them',
      time: 'O(n · h)', space: 'O(n · h)',
      growth: false,
      cost: 'h is the height of the molecule when it hangs by its middle. Finding the middle takes n steps. An atom’s text is copied into every text above it, so each atom is written up to h times.',
      idea: [
        'A molecule has no top. So choose one that does not depend on the drawing: the **middle of its longest way**. From any atom walk to the farthest one, `far`, and from there to the farthest one again. These two are the ends of a longest `way`.',
        'Now hang the molecule by that atom and describe it from below. An atom with nothing under it is `()`. Every other atom puts the texts of the atoms under it, `below`, into a pair of brackets. They are **sorted** first, `(` before `)`, so it does not matter who was drawn on the left.',
        'If the longest way has an even number of atoms, two of them are in the middle. Then `hang` it by each and keep the smaller text. In `walk`, `from` (`come` in Python) says from where each atom was reached, and `order` in which order, so the last one is the farthest.',
      ],
      right: 'All longest ways of a molecule cross in the same middle, so every drawing leads to the same top. From there equal molecules have equal texts, because sorting removes the order of the drawing. The other way round, a text shows exactly what hangs under what, so the molecule can be drawn again from it. Why is the farthest atom an end of a longest way? The middle has two equally long arms. From any start you get farthest through the middle and out on an arm you do not come from.',
      use: 'When you need a text that stands for the molecule, for example to look it up in a list with thousands of others.',
      views: { tree: { type: 'tree', label: 'the molecule, hung up' }, texts: { type: 'map', label: 'texts' } },
      *steps({ first, second }) {
        const texts = [], found = []
        for (const which of [0, 1]) {
          const bonds = which ? second : first, near = nearOf(bonds), N = nameIn(which), n = near.length, word = which ? 'second' : 'first'
          const hung = (top, state = {}) => { const { from } = walkFrom(near, top); return { cells: upTo(n).map(N), kids: near.map((xs, a) => xs.filter((b) => from[b] === a)), root: top, ...state } }
          const state = (at, say, tree, tone = {}) => ({ at, say, tree, texts: { pairs: [...texts], tone } })
          const one = walkFrom(near, 0), far = one.order.at(-1), two = walkFrom(near, far), way = [two.order.at(-1)]
          while (way.at(-1) !== far) way.push(two.from[way.at(-1)])
          const mids = [...new Set([way[way.length >> 1], way[(way.length - 1) >> 1]])]
          yield state('far', `${which ? 'Now the second molecule' : 'First find an atom that is in the middle in every drawing'}. Hung up by ${N(0)}, the lowest atom is ${N(far)}, ${many(one.depth[far], 'bond')} away.`, hung(0, { tone: { now: [far] } }))
          yield state('middle', `Hang it by ${N(far)}. The way down to ${N(way[0])} has ${way.length} atoms, ${which ? 'a longest one again' : 'and no way in the molecule is longer'}. ${mids.length === 1 ? `Its middle is ${N(mids[0])}` : `Two are in the middle, ${list(mids.map(N))}`}.`, hung(far, { tone: { good: way, now: mids } }))
          const results = []
          for (const mid of mids) {
            const { from, order, depth } = walkFrom(near, mid), below = near.map(() => []), notes = {}
            for (const a of [...order].reverse()) { notes[a] = `(${below[a].sort().join('')})`; if (a !== mid) below[from[a]].push(notes[a]) }
            const text = notes[mid], high = Math.max(...depth), part = (least) => Object.fromEntries(order.filter((a) => depth[a] >= least && a !== mid).map((a) => [a, notes[a]]))
            results.push(text)
            const ends = order.filter((a) => a !== mid && !below[a].length), sample = order.filter((a) => a !== mid && below[a].length)
            if (!which && mid === mids[0]) {
              yield state('text', `Hang it by ${N(mid)} and begin below. Under ${list(ends.map(N))} there is nothing, so ${ends.length === 1 ? 'its text is' : 'their text is'} ().`, hung(mid, { tone: { now: ends }, notes: Object.fromEntries(ends.map((a) => [a, '()'])) }))
              if (sample.length) yield state('text', `An atom puts the texts from below into brackets, sorted. ${list(sample.map((a) => `${N(a)} gets ${notes[a]}`))}.`, hung(mid, { tone: { now: sample }, notes: part(0) }))
            }
            texts.push([`${word}, ${N(mid)}`, text])
            yield state(mids.length > 1 && mid === mids[1] ? ['text', 'smaller'] : 'text', `${!which && mid === mids[0] ? `${N(mid)}, the top, does the same` : `Hang it by ${N(mid)} and do the same from below`}: ${text}. ${mids.length === 1 ? `That is the text of the ${word} molecule.` : mid === mids[0] ? `Now the other middle, ${N(mids[1])}.` : `Of ${[...new Set(results)].length === 1 ? 'the two equal texts' : 'the two texts'} keep ${results[1] === results[0] ? 'one' : 'the one that comes first in sorted order'}.`}`, hung(mid, { tone: { good: [mid] }, notes: part(0) }), { now: [`${word}, ${N(mid)}`] })
          }
          const best = results.reduce((a, b) => (b < a ? b : a)), key = `${word}, ${N(mids[results.indexOf(best)])}`
          found.push([key, best, hung(mids[results.indexOf(best)])])
        }
        const same = found[0][1] === found[1][1]
        yield { at: 'end', say: `${found[0][1]} and ${found[1][1]}: ${same ? 'the texts are equal, so it is the same molecule.' : 'the texts differ, so these are two different molecules.'}`, tree: found[1][2], texts: { pairs: [...texts], tone: { [same ? 'good' : 'bad']: [found[0][0], found[1][0]] } } }
        return same
      },
      code: {
        python: `
def same_molecule(first, second):
    def walk(near, start):
        come = {start: None}
        order = [start]
        for a in order:
            for b in near[a]:
                if b not in come:
                    come[b] = a
                    order.append(b)
        return come, order

    def hang(near, top):
        come, order = walk(near, top)
        below = [[] for _ in near]
        for a in reversed(order):
            text = "(" + "".join(sorted(below[a])) + ")"   #@ text
            if a != top:
                below[come[a]].append(text)
        return text

    def text_of(bonds):
        near = [[] for _ in range(len(bonds) + 1)]
        for a, b in bonds:
            near[a].append(b)
            near[b].append(a)
        far = walk(near, 0)[1][-1]             #@ far
        come, order = walk(near, far)
        way = [order[-1]]
        while way[-1] != far:
            way.append(come[way[-1]])          #@ middle
        middles = way[len(way) // 2], way[(len(way) - 1) // 2]
        return min(hang(near, top) for top in middles)     #@ smaller

    return text_of(first) == text_of(second)   #@ end
`,
        js: `
function sameMolecule(first, second) {
  function walk(near, start) {
    const from = Array(near.length).fill(-1), order = [start];
    from[start] = start;
    for (const a of order) {
      for (const b of near[a]) {
        if (from[b] >= 0) continue;
        from[b] = a;
        order.push(b);
      }
    }
    return { from, order };
  }

  function hang(near, top) {
    const { from, order } = walk(near, top);
    const below = near.map(() => []);
    let text = '';
    for (const a of order.reverse()) {
      text = '(' + below[a].sort().join('') + ')';   //@ text
      if (a !== top) below[from[a]].push(text);
    }
    return text;
  }

  function textOf(bonds) {
    const near = Array.from({ length: bonds.length + 1 }, () => []);
    for (const [a, b] of bonds) {
      near[a].push(b);
      near[b].push(a);
    }
    const far = walk(near, 0).order.pop();     //@ far
    const { from, order } = walk(near, far);
    const way = [order.pop()];
    while (way[way.length - 1] !== far) {
      way.push(from[way[way.length - 1]]);     //@ middle
    }
    const one = hang(near, way[way.length >> 1]);
    const other = hang(near, way[(way.length - 1) >> 1]);
    return one < other ? one : other;          //@ smaller
  }

  return textOf(first) === textOf(second);     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static int[] from;

  static boolean sameMolecule(int[][] first, int[][] second) {
    return textOf(first).equals(textOf(second));   //@ end
  }

  static List<Integer> walk(int start) {
    from = new int[near.size()];
    Arrays.fill(from, -1);
    from[start] = start;
    List<Integer> order = new ArrayList<>(List.of(start));
    for (int i = 0; i < order.size(); i++) {
      for (int b : near.get(order.get(i))) {
        if (from[b] >= 0) continue;
        from[b] = order.get(i);
        order.add(b);
      }
    }
    return order;
  }

  static String hang(int top) {
    List<Integer> order = walk(top);
    List<List<String>> below = new ArrayList<>();
    for (int i = 0; i < near.size(); i++) below.add(new ArrayList<>());
    String text = "";
    for (int i = order.size() - 1; i >= 0; i--) {
      int a = order.get(i);
      Collections.sort(below.get(a));
      text = "(" + String.join("", below.get(a)) + ")";   //@ text
      if (a != top) below.get(from[a]).add(text);
    }
    return text;
  }

  static String textOf(int[][] bonds) {
    near = new ArrayList<>();
    for (int i = 0; i <= bonds.length; i++) near.add(new ArrayList<>());
    for (int[] bond : bonds) {
      near.get(bond[0]).add(bond[1]);
      near.get(bond[1]).add(bond[0]);
    }
    int far = walk(0).get(bonds.length);       //@ far
    List<Integer> way = new ArrayList<>(List.of(walk(far).get(bonds.length)));
    while (way.get(way.size() - 1) != far) {
      way.add(from[way.get(way.size() - 1)]);  //@ middle
    }
    String one = hang(way.get(way.size() / 2));
    String other = hang(way.get((way.size() - 1) / 2));
    return one.compareTo(other) < 0 ? one : other;   //@ smaller
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

typedef vector<vector<int>> Near;

vector<int> walk(const Near& near, int start, vector<int>& from) {
  from.assign(near.size(), -1);
  from[start] = start;
  vector<int> order = {start};
  for (size_t i = 0; i < order.size(); i++) {
    for (int b : near[order[i]]) {
      if (from[b] >= 0) continue;
      from[b] = order[i];
      order.push_back(b);
    }
  }
  return order;
}

string hang(const Near& near, int top) {
  vector<int> from, order = walk(near, top, from);
  vector<vector<string>> below(near.size());
  string text;
  for (int i = order.size() - 1; i >= 0; i--) {
    int a = order[i];
    sort(below[a].begin(), below[a].end());
    text = "(";
    for (auto& part : below[a]) text += part;
    text += ")";                               //@ text
    below[a].clear();
    if (a != top) below[from[a]].push_back(text);
  }
  return text;
}

string textOf(const vector<vector<int>>& bonds) {
  Near near(bonds.size() + 1);
  for (auto& bond : bonds) {
    near[bond[0]].push_back(bond[1]);
    near[bond[1]].push_back(bond[0]);
  }
  vector<int> from;
  int far = walk(near, 0, from).back();        //@ far
  vector<int> way = {walk(near, far, from).back()};
  while (way.back() != far) way.push_back(from[way.back()]);   //@ middle
  string one = hang(near, way[way.size() / 2]);
  string other = hang(near, way[(way.size() - 1) / 2]);
  return min(one, other);                      //@ smaller
}

bool sameMolecule(const vector<vector<int>>& first, const vector<vector<int>>& second) {
  return textOf(first) == textOf(second);      //@ end
}
`,
      },
    },
    {
      id: 'peel-from-outside',
      name: 'Peel from outside, a number for each shape',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each atom is taken off once and each bond is looked at twice. An atom has at most 4 numbers beside it, so sorting them costs next to nothing.',
      idea: [
        'Take off all atoms with a single bond, the `ends`. Then other atoms have become ends. Take these off too, and so on. The last atom or the last two are the middle, so nobody has to look for it.',
        'Each atom that goes leaves a **number for its shape** with the atom that held it. That one collects them in its list `beside`. When its own turn comes, this list, sorted, decides its number: the same list gets the same number, a new list gets the next free one.',
        'The table `shapes` with these numbers is shared by both molecules. `near` holds the neighbours of each atom, `left` says how many bonds it still has, 0 when it is gone, `count` how many atoms are still there, and `following` are the ends of the next round. In the end compare only the numbers of the last atoms.',
      ],
      right: 'Peeling does not depend on the drawing, so equal molecules end with equal numbers. The other way round, a number stands for one list only, and each number in that list again for one list. So from the last numbers the whole molecule can be built up again, and equal numbers mean equal molecules.',
      use: 'The one to write. The same trick with numbers in place of long texts helps wherever equal parts of trees have to be found.',
      views: { first: { type: 'graph', label: 'first, beside the atoms: their shapes' }, second: { type: 'graph', label: 'second, beside the atoms: their shapes' }, shapes: { type: 'map', label: 'what an atom held → its shape' } },
      *steps({ first, second }) {
        const shapes = new Map(), notes = [first, second].map((bonds) => Array(bonds.length + 1).fill('')), gone = [[], []], last = []
        const state = (at, say, which, tones = {}, keys = {}) => { const at2 = (i) => paint(i ? second : first, i)({ notes: [...notes[i]], tone: { gone: gone[i], ...(i === which ? tones : last[i] ? { good: last[i] } : {}) } }); return { at, say, first: at2(0), second: at2(1), shapes: { pairs: [...shapes], tone: keys } } }
        const results = []
        for (const which of [0, 1]) {
          const bonds = which ? second : first, near = nearOf(bonds), N = nameIn(which), left = near.map((x) => x.length), beside = near.map(() => [])
          // Give a number to each of some atoms and say why, group by group
          const number = (some, full) => {
            const groups = new Map(), fresh = new Set()
            for (const a of some) { const key = beside[a].sort((x, y) => x - y).join(' ') || '–'; if (!shapes.has(key)) { shapes.set(key, shapes.size + 1); fresh.add(key) } groups.set(key, [...(groups.get(key) ?? []), a]); notes[which][a] = shapes.get(key) }
            const words = [...groups].map(([key, as]) => { const held = key.split(' '), what = key === '–' ? 'nothing' : !full ? `${held.length > 1 ? 'the shapes' : 'shape'} ${list(held)}${as.length > 1 ? ' each' : ''}` : held.length === 1 ? `an atom of shape ${key}` : `atoms of the shapes ${list(held)}`; return `${list(as.map(N))} held ${what}: ${fresh.has(key) ? `a new shape, ${shapes.get(key)}` : `shape ${shapes.get(key)} again`}` })
            return { words, keys: { now: [...groups.keys()] } }
          }
          let ends = upTo(near.length).filter((a) => left[a] <= 1), count = near.length, round = 0
          while (count > 2) {
            const { words, keys } = number(ends, round === 1 && !which)
            const begin = round === 0 ? `${which ? 'Now the second molecule, with the same table' : 'Take off all atoms with a single bond'}${which ? '. ' : ': '}` : round === 1 && !which ? `Now ${list(ends.map(N))} ${ends.length === 1 ? 'is an end' : 'are ends'}. ` : ''
            const text = round === 0 && !which ? `${list(ends.map(N))}. They held no other atoms themselves. Let that be shape 1.` : `${words.join('. ')}.`
            yield state(round ? ['shape', 'off'] : ['ends', 'shape', 'off'], `${begin}${text}`, which, { now: ends }, keys)
            const next = []
            for (const a of ends) {
              for (const b of near[a]) if (left[b]) { beside[b].push(notes[which][a]); if (--left[b] === 1) next.push(b) }
              left[a] = 0
              gone[which].push(a)
            }
            count -= ends.length
            ends = next
            round++
          }
          const { words, keys } = number(ends)
          last[which] = ends
          results.push(ends.map((a) => notes[which][a]).sort((x, y) => x - y).join(' and '))
          yield state(['shape', 'last'], `${ends.length === 1 ? `Only ${N(ends[0])} is left, the middle` : `${list(ends.map(N))} are left, both in the middle`}. ${words.join('. ')}.`, which, { good: ends }, keys)
        }
        const same = results[0] === results[1], ends0 = last[0].length
        yield state('end', `The first molecule ends with ${ends0 === 1 ? 'shape' : 'the shapes'} ${results[0]}, the second with ${results[1]}. ${same ? 'So it is the same molecule.' : 'So these are two different molecules.'}`, -1)
        return same
      },
      code: {
        python: `
def same_molecule(first, second):
    shapes = {}

    def middle(bonds):
        near = [[] for _ in range(len(bonds) + 1)]
        for a, b in bonds:
            near[a].append(b)
            near[b].append(a)
        left = [len(x) for x in near]
        beside = [[] for _ in near]

        def shape_of(a):
            key = tuple(sorted(beside[a]))
            return shapes.setdefault(key, len(shapes) + 1)   #@ shape

        ends = [a for a in range(len(near)) if left[a] == 1]   #@ ends
        count = len(near)
        while count > 2:
            following = []
            for a in ends:
                shape = shape_of(a)
                for b in near[a]:
                    if left[b] > 0:
                        beside[b].append(shape)              #@ off
                        left[b] -= 1
                        if left[b] == 1:
                            following.append(b)
                left[a] = 0
            count -= len(ends)
            ends = following
        return sorted(shape_of(a) for a in ends)             #@ last

    return middle(first) == middle(second)     #@ end
`,
        js: `
function sameMolecule(first, second) {
  const shapes = new Map();

  function middle(bonds) {
    const near = Array.from({ length: bonds.length + 1 }, () => []);
    for (const [a, b] of bonds) {
      near[a].push(b);
      near[b].push(a);
    }
    const left = near.map((x) => x.length);
    const beside = near.map(() => []);

    function shapeOf(a) {
      const key = beside[a].sort((x, y) => x - y).join();
      if (!shapes.has(key)) shapes.set(key, shapes.size + 1);   //@ shape
      return shapes.get(key);
    }

    let ends = [...near.keys()].filter((a) => left[a] === 1);   //@ ends
    let count = near.length;
    while (count > 2) {
      const following = [];
      for (const a of ends) {
        const shape = shapeOf(a);
        for (const b of near[a]) {
          if (left[b] === 0) continue;
          beside[b].push(shape);               //@ off
          left[b]--;
          if (left[b] === 1) following.push(b);
        }
        left[a] = 0;
      }
      count -= ends.length;
      ends = following;
    }
    return ends.map(shapeOf).sort((x, y) => x - y).join();      //@ last
  }

  return middle(first) === middle(second);     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<List<Integer>, Integer> shapes;
  static List<List<Integer>> beside;

  static boolean sameMolecule(int[][] first, int[][] second) {
    shapes = new HashMap<>();
    return middle(first).equals(middle(second));   //@ end
  }

  static int shapeOf(int a) {
    List<Integer> key = beside.get(a);
    Collections.sort(key);
    shapes.putIfAbsent(key, shapes.size() + 1);    //@ shape
    return shapes.get(key);
  }

  static List<Integer> middle(int[][] bonds) {
    int count = bonds.length + 1;
    List<List<Integer>> near = new ArrayList<>();
    beside = new ArrayList<>();
    for (int i = 0; i < count; i++) {
      near.add(new ArrayList<>());
      beside.add(new ArrayList<>());
    }
    for (int[] bond : bonds) {
      near.get(bond[0]).add(bond[1]);
      near.get(bond[1]).add(bond[0]);
    }
    int[] left = new int[count];
    List<Integer> ends = new ArrayList<>();
    for (int a = 0; a < count; a++) {
      left[a] = near.get(a).size();
      if (left[a] == 1) ends.add(a);           //@ ends
    }
    while (count > 2) {
      List<Integer> following = new ArrayList<>();
      for (int a : ends) {
        int shape = shapeOf(a);
        for (int b : near.get(a)) {
          if (left[b] == 0) continue;
          beside.get(b).add(shape);            //@ off
          left[b]--;
          if (left[b] == 1) following.add(b);
        }
        left[a] = 0;
      }
      count -= ends.size();
      ends = following;
    }
    List<Integer> last = new ArrayList<>();
    for (int a : ends) last.add(shapeOf(a));   //@ last
    Collections.sort(last);
    return last;
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

typedef map<vector<int>, int> Shapes;

vector<int> middle(const vector<vector<int>>& bonds, Shapes& shapes) {
  int count = bonds.size() + 1;
  vector<vector<int>> near(count), beside(count);
  for (auto& bond : bonds) {
    near[bond[0]].push_back(bond[1]);
    near[bond[1]].push_back(bond[0]);
  }

  auto shapeOf = [&](int a) {
    sort(beside[a].begin(), beside[a].end());
    int next = shapes.size() + 1;
    return shapes.insert({beside[a], next}).first->second;   //@ shape
  };

  vector<int> left(count), ends;
  for (int a = 0; a < count; a++) {
    left[a] = near[a].size();
    if (left[a] == 1) ends.push_back(a);       //@ ends
  }
  while (count > 2) {
    vector<int> following;
    for (int a : ends) {
      int shape = shapeOf(a);
      for (int b : near[a]) {
        if (left[b] == 0) continue;
        beside[b].push_back(shape);            //@ off
        left[b]--;
        if (left[b] == 1) following.push_back(b);
      }
      left[a] = 0;
    }
    count -= ends.size();
    ends = following;
  }
  vector<int> last;
  for (int a : ends) last.push_back(shapeOf(a));   //@ last
  sort(last.begin(), last.end());
  return last;
}

bool sameMolecule(const vector<vector<int>>& first, const vector<vector<int>>& second) {
  Shapes shapes;
  return middle(first, shapes) == middle(second, shapes);   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares only how many bonds the atoms have',
      js: `function sameMolecule(first, second) {${START}
  const counts = (bonds) => nearOf(bonds).map((x) => x.length).sort().join();
  return counts(first) === counts(second);
}`,
    },
    {
      name: 'Hangs both molecules by the atom with the number 0',
      js: `function sameMolecule(first, second) {${START}
  return hang(nearOf(first), 0) === hang(nearOf(second), 0);
}`,
    },
    {
      name: 'Hangs by the middle, but does not sort the texts',
      js: `function sameMolecule(first, second) {${START}
  const text = (bonds) => { const near = nearOf(bonds); return middles(near).map((top) => hang(near, top, false)).sort()[0]; };
  return text(first) === text(second);
}`,
    },
    {
      name: 'Takes one middle even if there are two',
      js: `function sameMolecule(first, second) {${START}
  const text = (bonds) => { const near = nearOf(bonds); return hang(near, middles(near)[0]); };
  return text(first) === text(second);
}`,
    },
  ],
  mistakes: [
    {
      title: 'Being content with equal counts',
      text: 'Equal numbers of atoms with 1, 2, 3 and 4 bonds are needed, but they are not enough. Here a side atom sits on the second atom of a chain of six, and there on the third. The counts are the same.',
      wrong: 'Compares only how many bonds the atoms have',
      shows: { first: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6]], second: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6]] },
    },
    {
      title: 'Hanging the molecule by atom 0',
      text: 'Which atom has the number 0 is up to the pupil who drew it. In one drawing it is an end, in the other the centre, and the two texts differ although the molecules are the same.',
      wrong: 'Hangs both molecules by the atom with the number 0',
      shows: { first: [[0, 1], [0, 2], [0, 3], [0, 4]], second: [[4, 0], [1, 4], [4, 2], [3, 4]] },
    },
    {
      title: 'Forgetting to sort',
      text: 'The atoms under a top have no left and right. If their texts are put together in the order of the drawing, one molecule gets several texts.',
      wrong: 'Hangs by the middle, but does not sort the texts',
      shows: { first: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [2, 6]], second: [[0, 1], [0, 2], [0, 3], [2, 4], [1, 5], [1, 6]] },
    },
    {
      title: 'Overlooking the second middle',
      text: 'A chain with an even number of atoms has two atoms in the middle. Which one you meet depends on the drawing. So look at both, or compare the last two numbers together.',
      wrong: 'Takes one middle even if there are two',
      shows: { first: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6]], second: [[6, 2], [0, 5], [3, 1], [6, 5], [6, 4], [3, 0]] },
    },
  ],
  questions: [
    { q: 'How many molecules look alike when you only count the atoms?', a: 'With 8 carbon atoms and no ring there are 18 different ones, with 10 atoms already 75. Chemists call them isomers. They have the same atoms, but they boil at different temperatures.' },
    { q: 'Where are the hydrogen atoms?', a: 'They are left out, as chemists do it too. In these molecules a carbon atom has 4 bonds, and each one that is not drawn leads to a hydrogen atom. So the picture of the carbon atoms says everything.' },
    { q: 'What about left and right hands?', a: 'Some molecules exist in two forms that are mirror images of each other. Their bonds are the same, so here they count as the same molecule. To tell them apart you need the places of the atoms in space.' },
    { q: 'Why does peeling always end with one atom or two?', a: 'As long as three or more atoms hang together without a ring, some of them are ends, and not all are. So at least one stays when the ends go. If two are left, they are joined by a bond.' },
    { q: 'Does it work for molecules with rings?', a: 'No. Atoms on a ring never become ends, so the peeling stops there. For networks of any kind nobody knows a method that is quick in every case.' },
  ],
  related: ['tree-as-a-short-code', 'balance-point-of-a-tree', 'is-this-network-a-tree', 'longest-way-in-a-tree-with-lengths'],
}
