const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const kindsSaid = (x) => (x === 1 ? '1 colour' : `${x} colours`)
// The plants: a line leads from a mother to each of its cuttings, below each plant its colour
function garden(mother, colour) {
  const kids = mother.map(() => [])
  mother.forEach((p, i) => { if (p >= 0) kids[p].push(i) })
  const family = (v) => [v, ...kids[v].flatMap(family)]
  return { kids, family, tree: (tone = {}) => ({ cells: range(0, mother.length), kids, root: 0, tone, notes: Object.fromEntries(colour.map((c, i) => [i, c])) }) }
}
const TREE = { type: 'tree', label: 'plants, below each one its colour' }

export default {
  rank: 499,
  title: 'Different colours below every node',
  known: ['small to large merging'],
  also: ['distinct colours in every subtree', 'distinct values in subtree', 'merge smaller set into larger', 'dsu on tree', 'sack technique'],
  level: 'hard',
  sections: ['offline-methods'],
  tags: ['tree', 'hash set', 'counting', 'depth-first search'],
  topics: ['trees', 'hash-tables'],
  about: 'Every node of a tree has a colour. Find for each node how many different colours there are among itself and all nodes below it.',

  task: [
    'A gardener bought plant 0 and grew all others from cuttings: plant `i` was cut from plant `mother[i]`, which has a smaller number. For plant 0 the list says -1.',
    'A cutting may flower in another colour than its mother. `colour[i]` is the number of the colour in the catalogue. The family of a plant is the plant itself, its cuttings, the cuttings of these and so on. Return a list with the number of different colours in the family of each plant.',
  ],
  call: {
    name: 'coloursInFamilies',
    takes: {
      mother: { type: 'int[]', label: 'Mother of each plant', min: -1, max: 19998, least: 1, upTo: 20000, most: 9 },
      colour: { type: 'int[]', label: 'Colour of each plant', min: 1, max: 99999, least: 1, upTo: 20000, most: 9 },
    },
    gives: 'int[]',
    valid({ mother, colour }) {
      if (colour.length !== mother.length) return 'Both lists need one entry for each plant.'
      if (mother[0] !== -1) return 'Plant 0 was bought, so its mother is -1.'
      const odd = mother.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd > 0 ? `The mother of plant ${odd} has to be a plant with a smaller number, 0 to ${odd - 1}.` : undefined
    },
  },
  examples: [
    { in: { mother: [-1, 0, 0, 1, 1, 1, 2, 3], colour: [20, 30, 20, 40, 30, 50, 40, 20] }, out: [4, 4, 2, 2, 1, 1, 1, 1], why: 'The family of plant 1 is 1, 3, 4, 5 and 7. Their colours are 30, 40, 30, 50 and 20. The 30 is there twice but counts once, so there are 4.' },
    { in: { mother: [-1, 0, 1, 2], colour: [15, 60, 15, 60] }, out: [2, 2, 2, 1], why: 'Each plant is a cutting of the one before. Only plant 3 has nobody after it, so its family has just its own colour.' },
    { in: { mother: [-1, 0, 0, 0], colour: [70, 70, 70, 70] }, out: [1, 1, 1, 1], why: 'All four plants have the same colour.' },
  ],
  limits: [
    { is: '1 to 20,000 plants', so: 'If each plant is a cutting of the one before, all families together have 200 million plants.' },
    { is: 'Colours from 1 to 99,999', so: 'There may be as many colours as plants, so a small table of colours for each plant is out of the question.' },
  ],
  hints: [
    'The numbers of colours in the families of the cuttings cannot be added up. What do you have to know about a family besides the number?',
    'Every plant hands its set of colours on to its mother. Go through the plants from the last to the first. Which sets are complete when you come to a plant?',
    'Two sets become one. Does it matter for the result which one is poured into the other? And for the work?',
  ],
  asks: {
    views: { tree: TREE, colours: { type: 'set', label: 'colours in the family' }, kinds: { type: 'row', label: 'how many different colours in each family' } },
    *steps({ mother, colour }) {
      const { tree, family } = garden(mother, colour), n = mother.length, blank = Array(n).fill('')
      const draw = (say, tone, colours = [], kinds = blank, marks = {}) => ({ say, tree: tree(tone), colours: { cells: colours }, kinds: { cells: [...kinds], tone: marks } })
      const at = (o) => blank.map((x, i) => o[i] ?? x)
      yield draw('Eight plants. A line leads from a mother down to each of its cuttings. Below each circle is the number of the colour.')
      yield draw('The family of plant 2 is 2 and its cutting 6. The colours are 20 and 40, that makes 2.', { now: [2], pair: [6] }, [20, 40], at({ 2: 2 }), { now: [2] })
      yield draw('The family of plant 1 has five plants. The colour 30 is there twice, but it counts only once.', { now: [1], pair: family(1).slice(1), bad: [4] }, [30, 40, 50, 20], at({ 2: 2, 1: 4 }), { now: [1] })
      yield draw('Plant 0 has all plants in its family. Adding 4 for plant 1 and 2 for plant 2 would be wrong: 20 and 40 are in both.', { now: [0], pair: family(0).slice(1) }, [20, 30, 40, 50], at({ 2: 2, 1: 4, 0: 4 }), { now: [0] })
      yield draw('Return the number for every plant, in the order of the plants.', {}, [], [4, 4, 2, 2, 1, 1, 1, 1], { good: range(0, n) })
    },
  },
  cases: [
    { name: 'One plant', in: { mother: [-1], colour: [99999] } },
    { name: 'All colours different', in: { mother: [-1, 0, 0, 1, 1, 2, 2], colour: [11, 12, 13, 14, 15, 16, 17] } },
    { name: 'The same colour in two branches', in: { mother: [-1, 0, 0, 1, 2], colour: [10, 20, 30, 40, 40] } },
    { name: 'The mother’s colour comes back below', in: { mother: [-1, 0, 1, 2, 3], colour: [33, 44, 33, 55, 44] } },
    { name: 'One line, every colour new', in: { mother: range(-1, 7), colour: range(51, 59) } },
    { name: 'Many cuttings from one plant', in: { mother: [-1, 0, 0, 0, 0, 0], colour: [12, 13, 14, 13, 14, 15] } },
    { name: 'A small branch next to a large one', in: { mother: [-1, 0, 0, 2, 2, 3, 3, 4], colour: [21, 22, 23, 24, 25, 22, 26, 21] } },
    { name: 'The colours of 1 and 2 are equal sets', in: { mother: [-1, 0, 0, 1, 2], colour: [80, 81, 82, 82, 81] } },
  ],
  large: [1000, 20000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 9) : n, near = r.chance(0.5), kinds = n === undefined ? r.int(2, 6) : r.chance(0.5) ? 60 : 89999
    return { mother: r.list(count, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)), colour: r.list(count, () => r.int(10, 10 + kinds)) }
  },
  worst: (n) => ({ mother: range(-1, n - 1), colour: range(1, n + 1) }),

  approaches: [
    {
      id: 'collect-each-family-anew',
      name: 'Collect the colours of each family',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each plant all later plants are looked at. A colour far down in the family is collected again for every plant above it.',
      idea: [
        'Take one plant. Go through the plants with larger numbers and mark who belongs to its family: a plant does if its mother does. The mother has a smaller number, so she is decided already.',
        'Put the colour of each member into a set. A set keeps every value once, so its size is the answer for this plant.',
      ],
      right: 'A plant is in the family exactly when a chain of mothers leads from it up to the plant in question. The mark is handed down along this chain, so no member is missed and nobody else gets in. The set takes care of equal colours.',
      use: 'When only one family is asked for, or a few. Then nothing has to be prepared.',
      views: { tree: TREE, colours: { type: 'set', label: 'colours in the family of v' } },
      *steps({ mother, colour }) {
        const { tree, family } = garden(mother, colour), n = mother.length, kinds = []
        yield { at: 'begin', say: 'Take the plants one after the other and collect all colours of the family.', vars: {}, tree: tree(), colours: { cells: [] } }
        for (let v = 0; v < n; v++) {
          const all = family(v).sort((a, b) => a - b), set = new Set(all.map((i) => colour[i]))
          kinds.push(set.size)
          yield { at: all.length > 1 ? ['own', 'member', 'count'] : ['own', 'count'], say: all.length > 1 ? `The family of ${v} has ${all.length} plants and ${kindsSaid(set.size)}.${set.size < all.length ? ' Equal colours went into the set only once.' : ''}` : `Plant ${v} has no cuttings. Its family has 1 colour, its own.`, vars: { v, kinds: set.size }, tree: tree({ now: [v], pair: all.slice(1) }), colours: { cells: [...set], tone: { now: [colour[v]] } } }
        }
        yield { at: 'end', say: n > 1 ? `The answer is ${kinds.join(', ')}. Some colours were collected for several families in turn.` : 'The answer is a list with a single 1.', vars: {}, tree: tree(), colours: { cells: [] } }
        return kinds
      },
      code: {
        python: `
def colours_in_families(mother, colour):
    n = len(mother)
    kinds = []                                #@ begin
    for v in range(n):
        member = [False] * n
        member[v] = True
        colours = {colour[v]}                 #@ own
        for i in range(v + 1, n):
            if member[mother[i]]:
                member[i] = True              #@ member
                colours.add(colour[i])        #@ member
        kinds.append(len(colours))            #@ count
    return kinds                              #@ end
`,
        js: `
function coloursInFamilies(mother, colour) {
  const n = mother.length, kinds = [];        //@ begin
  for (let v = 0; v < n; v++) {
    const member = Array(n).fill(false), colours = new Set([colour[v]]);   //@ own
    member[v] = true;
    for (let i = v + 1; i < n; i++) {
      if (!member[mother[i]]) continue;
      member[i] = true;                       //@ member
      colours.add(colour[i]);                 //@ member
    }
    kinds.push(colours.size);                 //@ count
  }
  return kinds;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] coloursInFamilies(int[] mother, int[] colour) {
    int n = mother.length;
    int[] kinds = new int[n];                       //@ begin
    for (int v = 0; v < n; v++) {
      boolean[] member = new boolean[n];
      member[v] = true;
      Set<Integer> colours = new HashSet<>();
      colours.add(colour[v]);                       //@ own
      for (int i = v + 1; i < n; i++) {
        if (!member[mother[i]]) continue;
        member[i] = true;                           //@ member
        colours.add(colour[i]);                     //@ member
      }
      kinds[v] = colours.size();                    //@ count
    }
    return kinds;                                   //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> coloursInFamilies(const vector<int>& mother, const vector<int>& colour) {
  int n = mother.size();
  vector<int> kinds(n);                             //@ begin
  for (int v = 0; v < n; v++) {
    vector<bool> member(n);
    member[v] = true;
    unordered_set<int> colours = {colour[v]};       //@ own
    for (int i = v + 1; i < n; i++) {
      if (!member[mother[i]]) continue;
      member[i] = true;                             //@ member
      colours.insert(colour[i]);                    //@ member
    }
    kinds[v] = colours.size();                      //@ count
  }
  return kinds;                                     //@ end
}
`,
      },
    },
    {
      id: 'hand-the-set-to-the-mother',
      name: 'Hand each set on to the mother',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A plant with a large set pours all of it into its mother’s set. In one long line the same colours are poured again at every plant.',
      idea: [
        'Each plant begins with a set that has only its own colour. Go through the plants from the last to the first.',
        'All cuttings of a plant have larger numbers, so they have handed over their sets before the plant itself is reached. Its set is complete: note the size.',
        'Then pour the set into that of the mother. Colours that are there already stay as they are.',
      ],
      right: 'A family is the plant and the families of its cuttings, nothing else. The set gets exactly these parts, one after the other, and all of them before it is counted. Pouring keeps one of each colour, so the size is the number of different ones.',
      use: 'When families are broad and flat. It is easy to write, but one long line of plants makes it as slow as collecting everything anew.',
      views: { tree: TREE, up: { type: 'set', label: 'set of the mother' }, own: { type: 'set', label: 'set of v, poured in' } },
      *steps({ mother, colour }) {
        const { tree, family } = garden(mother, colour), n = mother.length, sets = colour.map((c) => new Set([c])), kinds = []
        let poured = 0
        const draw = (at, say, tone, up, own, vars) => ({ at, say, vars, tree: tree(tone), up, own })
        yield draw('begin', 'Each plant begins with a set for its own colour. Go from the last plant to the first.', {}, { cells: [] }, { cells: [] }, {})
        for (let v = n - 1; v >= 0; v--) {
          const p = mother[v]
          kinds[v] = sets[v].size
          if (p < 0) { yield draw(['count', 'end'], `Plant 0 has ${kindsSaid(kinds[0])}. All families are counted.${n > 1 ? ` ${poured} colours were poured on the way.` : ''}`, { good: [0] }, { cells: [] }, { cells: [...sets[0]] }, { v, poured }); break }
          const fresh = [...sets[v]].filter((c) => !sets[p].has(c)), old = [...sets[v]].filter((c) => sets[p].has(c)), before = [...sets[p]]
          poured += sets[v].size
          for (const c of sets[v]) sets[p].add(c)
          yield draw(['count', 'pour'], `The set of ${v} is complete: ${kindsSaid(kinds[v])}. Pour it into the set of ${p}. ${fresh.length ? `${said(fresh)} ${fresh.length > 1 ? 'are' : 'is'} new there.` : 'Nothing in it is new there.'}`, { now: [v], pair: [p], kept: family(v).slice(1) }, { cells: [...before, ...fresh], tone: { good: fresh } }, { cells: [...sets[v]], tone: { good: fresh, gone: old } }, { v, poured })
        }
        return kinds
      },
      code: {
        python: `
def colours_in_families(mother, colour):
    n = len(mother)
    sets = [{c} for c in colour]              #@ begin
    kinds = [0] * n
    for v in range(n - 1, -1, -1):
        kinds[v] = len(sets[v])               #@ count
        if v > 0:
            sets[mother[v]].update(sets[v])   #@ pour
        sets[v] = None
    return kinds                              #@ end
`,
        js: `
function coloursInFamilies(mother, colour) {
  const n = mother.length, kinds = Array(n);
  const sets = colour.map((c) => new Set([c]));   //@ begin
  for (let v = n - 1; v >= 0; v--) {
    kinds[v] = sets[v].size;                  //@ count
    if (v === 0) break;
    const up = sets[mother[v]];
    for (const c of sets[v]) up.add(c);       //@ pour
    sets[v] = null;
  }
  return kinds;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] coloursInFamilies(int[] mother, int[] colour) {
    int n = mother.length;
    int[] kinds = new int[n];
    List<Set<Integer>> sets = new ArrayList<>();    //@ begin
    for (int c : colour) sets.add(new HashSet<>(List.of(c)));
    for (int v = n - 1; v >= 0; v--) {
      kinds[v] = sets.get(v).size();                //@ count
      if (v > 0) sets.get(mother[v]).addAll(sets.get(v));   //@ pour
      sets.set(v, null);
    }
    return kinds;                                   //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> coloursInFamilies(const vector<int>& mother, const vector<int>& colour) {
  int n = mother.size();
  vector<int> kinds(n);
  vector<unordered_set<int>> sets(n);               //@ begin
  for (int i = 0; i < n; i++) sets[i].insert(colour[i]);
  for (int v = n - 1; v >= 0; v--) {
    kinds[v] = sets[v].size();                      //@ count
    if (v > 0) sets[mother[v]].insert(sets[v].begin(), sets[v].end());   //@ pour
    unordered_set<int>().swap(sets[v]);
  }
  return kinds;                                     //@ end
}
`,
      },
    },
    {
      id: 'pour-the-smaller-set',
      name: 'Always pour the smaller set into the larger',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'If at least half of the poured colours are new, they land in a set one and a half times as large as theirs or more. Each sees that at most about 2 · log₂ n times. If fewer are new, the others are gone for good, and only n can ever go.',
      idea: [
        'For the result it does not matter which of two sets is poured into the other. For the work it does: only the poured colours cost something.',
        'So compare the sizes first. If the set of `v` is the larger one, let the two plants swap their sets. That is one step, however large the sets are. Then pour the smaller one.',
        'The number of `v` was noted before, so it does not matter that its set now belongs to the mother.',
      ],
      right: 'Swapping changes only who holds which set. The mother still ends up with all colours of both, each once, and that is all that the number needs. The size of `v` is read before its set is given away, and nobody asks for it later.',
      use: 'Whenever groups are joined and each keeps a set, a map or a list. A single comparison turns n² steps into about n · log₂ n.',
      views: { tree: TREE, up: { type: 'set', label: 'larger set, the mother gets it' }, own: { type: 'set', label: 'smaller set, poured in' } },
      *steps({ mother, colour }) {
        const { tree, family } = garden(mother, colour), n = mother.length, sets = colour.map((c) => new Set([c])), kinds = []
        let poured = 0
        const draw = (at, say, tone, up, own, vars) => ({ at, say, vars, tree: tree(tone), up, own })
        yield draw('begin', 'Each plant begins with a set for its own colour. Go from the last plant to the first.', {}, { cells: [] }, { cells: [] }, {})
        for (let v = n - 1; v >= 0; v--) {
          const p = mother[v]
          kinds[v] = sets[v].size
          if (p < 0) { yield draw(['root', 'end'], `Plant 0 has ${kindsSaid(kinds[0])}. All families are counted.${n > 1 ? ` Only ${poured} colours were poured on the way.` : ''}`, { good: [0] }, { cells: [...sets[0]] }, { cells: [] }, { v, poured }); break }
          const swap = sets[v].size > sets[p].size, tone = { now: [v], pair: [p], kept: family(v).slice(1) }
          if (swap) {
            [sets[v], sets[p]] = [sets[p], sets[v]]
            yield draw(['count', 'swap'], `The set of ${v} has ${kindsSaid(kinds[v])}, note that. The set of ${p} has only ${sets[v].size}. So the two swap their sets, and ${p} holds the larger one now.`, tone, { cells: [...sets[p]] }, { cells: [...sets[v]] }, { v, poured })
          }
          const fresh = [...sets[v]].filter((c) => !sets[p].has(c)), old = [...sets[v]].filter((c) => sets[p].has(c)), before = [...sets[p]]
          poured += sets[v].size
          for (const c of sets[v]) sets[p].add(c)
          yield draw(swap ? 'pour' : ['count', 'pour'], `${swap ? `Pour the smaller set, ${kindsSaid(old.length + fresh.length)}.` : `The set of ${v} has ${kindsSaid(kinds[v])}, that of ${p} has ${before.length}. No swap, so pour the set of ${v}.`} ${fresh.length ? `${said(fresh)} ${fresh.length > 1 ? 'are' : 'is'} new.` : 'Nothing in it is new.'}${old.length ? ` ${said(old)} ${old.length > 1 ? 'were' : 'was'} there already.` : ''}`, tone, { cells: [...before, ...fresh], tone: { good: fresh } }, { cells: [...sets[v]], tone: { good: fresh, gone: old } }, { v, poured })
        }
        return kinds
      },
      code: {
        python: `
def colours_in_families(mother, colour):
    n = len(mother)
    sets = [{c} for c in colour]              #@ begin
    kinds = [0] * n
    for v in range(n - 1, 0, -1):
        kinds[v] = len(sets[v])               #@ count
        p = mother[v]
        if len(sets[v]) > len(sets[p]):
            sets[v], sets[p] = sets[p], sets[v]   #@ swap
        sets[p].update(sets[v])               #@ pour
        sets[v] = None
    kinds[0] = len(sets[0])                   #@ root
    return kinds                              #@ end
`,
        js: `
function coloursInFamilies(mother, colour) {
  const n = mother.length, kinds = Array(n);
  const sets = colour.map((c) => new Set([c]));   //@ begin
  for (let v = n - 1; v > 0; v--) {
    kinds[v] = sets[v].size;                  //@ count
    let small = sets[v], large = sets[mother[v]];
    if (small.size > large.size) [small, large] = [large, small];   //@ swap
    for (const c of small) large.add(c);      //@ pour
    sets[mother[v]] = large;
    sets[v] = null;
  }
  kinds[0] = sets[0].size;                    //@ root
  return kinds;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] coloursInFamilies(int[] mother, int[] colour) {
    int n = mother.length;
    int[] kinds = new int[n];
    List<Set<Integer>> sets = new ArrayList<>();    //@ begin
    for (int c : colour) sets.add(new HashSet<>(List.of(c)));
    for (int v = n - 1; v > 0; v--) {
      int p = mother[v];
      kinds[v] = sets.get(v).size();                //@ count
      if (sets.get(v).size() > sets.get(p).size()) Collections.swap(sets, v, p);   //@ swap
      sets.get(p).addAll(sets.get(v));              //@ pour
      sets.set(v, null);
    }
    kinds[0] = sets.get(0).size();                  //@ root
    return kinds;                                   //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;

vector<int> coloursInFamilies(const vector<int>& mother, const vector<int>& colour) {
  int n = mother.size();
  vector<int> kinds(n);
  vector<unordered_set<int>> sets(n);               //@ begin
  for (int i = 0; i < n; i++) sets[i].insert(colour[i]);
  for (int v = n - 1; v > 0; v--) {
    int p = mother[v];
    kinds[v] = sets[v].size();                      //@ count
    if (sets[v].size() > sets[p].size()) swap(sets[v], sets[p]);   //@ swap
    sets[p].insert(sets[v].begin(), sets[v].end());   //@ pour
    unordered_set<int>().swap(sets[v]);
  }
  kinds[0] = sets[0].size();                        //@ root
  return kinds;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up the numbers of the cuttings',
      js: `
function coloursInFamilies(mother, colour) {
  const kinds = colour.map(() => 1);
  for (let v = mother.length - 1; v > 0; v--) kinds[mother[v]] += kinds[v];
  return kinds;
}
`,
    },
    {
      name: 'Leaves out the colour of the plant itself',
      js: `
function coloursInFamilies(mother, colour) {
  const sets = colour.map(() => new Set()), sizes = [];
  for (let v = mother.length - 1; v > 0; v--) {
    for (const c of sets[v]) sets[mother[v]].add(c);
    sets[mother[v]].add(colour[v]);
    sizes[v] = Math.max(1, sets[v].size);
    sets[v] = null;
  }
  sizes[0] = Math.max(1, sets[0].size);
  return sizes;
}
`,
    },
    {
      name: 'Looks only at the plant and its own cuttings',
      js: `
function coloursInFamilies(mother, colour) {
  const sets = colour.map((c) => new Set([c]));
  for (let v = 1; v < mother.length; v++) sets[mother[v]].add(colour[v]);
  return sets.map((s) => s.size);
}
`,
    },
    {
      name: 'Counts after the swap',
      js: `
function coloursInFamilies(mother, colour) {
  const sets = colour.map((c) => new Set([c])), kinds = [];
  for (let v = mother.length - 1; v > 0; v--) {
    const p = mother[v];
    if (sets[v].size > sets[p].size) [sets[v], sets[p]] = [sets[p], sets[v]];
    for (const c of sets[v]) sets[p].add(c);
    kinds[v] = sets[v].size;
  }
  kinds[0] = sets[0].size;
  return kinds;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the numbers of the cuttings', text: 'That works for the number of plants, but not for colours. The same colour may be in two branches, and from the numbers alone nobody can tell. So the sets themselves have to be handed on.', wrong: 'Adds up the numbers of the cuttings', shows: { mother: [-1, 0, 0], colour: [10, 20, 20] } },
    { title: 'Forgetting the plant itself', text: 'The family begins with the plant. Put its own colour into the set before anything else comes in.', wrong: 'Leaves out the colour of the plant itself', shows: { mother: [-1, 0], colour: [10, 20] } },
    { title: 'Stopping after one step down', text: 'The cuttings of the cuttings belong to the family too. When a set is handed on it must already hold everything from further down, so go from the last plant to the first.', wrong: 'Looks only at the plant and its own cuttings', shows: { mother: [-1, 0, 1], colour: [10, 20, 30] } },
    { title: 'Reading the size too late', text: 'After the swap the plant holds the smaller set, which was never its own. Note the size first and swap afterwards.', wrong: 'Counts after the swap', shows: { mother: [-1, 0, 1], colour: [10, 20, 30] } },
  ],
  questions: [
    { q: 'What does small to large mean?', a: 'When two groups become one, the members of the smaller group move and those of the larger one stay where they are. If the groups have no member in common, one that moves is afterwards in a group at least twice as large. So nobody moves more than about log₂ n times.' },
    { q: 'How much does the swap save?', a: 'With 20,000 plants in one line and all colours different, handing on without a swap pours about 200 million colours. With the swap it is one colour for each plant, 19,999 in all.' },
    { q: 'Can it be done without sets?', a: 'Yes. Walk through the tree and write the plants in the order in which you reach them. Each family is then an unbroken stretch of this row, and the task is to count different values in stretches. That is possible with a Fenwick tree if the stretches are sorted by their right end.' },
    { q: 'What if I want to know the most common colour?', a: 'Keep a map from colour to count in place of the set, and next to it the largest count so far. The smaller map is poured into the larger one in the same way, and each count that grows is compared with the largest.' },
    { q: 'Do the sets need much room?', a: 'No. At the beginning there are n colours in all sets together. Pouring never makes more of them, because the poured set is thrown away. So there are never more than n at the same time.' },
  ],
  related: ['size-of-every-subtree', 'count-pairs-at-distance-k', 'sums-below-a-node-while-values-change'],
}
