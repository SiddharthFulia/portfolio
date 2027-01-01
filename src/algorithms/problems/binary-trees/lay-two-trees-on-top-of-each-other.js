// The place on the left and on the right behind each entry of the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// Both maps on top of each other: a and b are the places in the two lists, null where a map has nothing.
function unite(first, second) {
  const one = kidsOf(first), two = kidsOf(second), places = []
  const lay = (a, b, way) => {
    if (a === null && b === null) return null
    const me = places.push({ a, b, way, sum: (first[a] ?? 0) + (second[b] ?? 0) }) - 1
    places[me].kids = [0, 1].map((side) => lay(a === null ? null : one[a][side], b === null ? null : two[b][side], way + 'LR'[side]))
    return me
  }
  lay(first.length ? 0 : null, second.length ? 0 : null, '')
  return places
}
// The result as the usual list, level by level.
function listed(places) {
  const cells = []
  let row = places.length ? [0] : []
  while (row.length) { cells.push(...row.map((i) => (i === null ? null : places[i].sum))); row = row.flatMap((i) => (i === null ? [] : places[i].kids)) }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
// The new map, in the same place from the first step to the last. What is not done yet stays empty.
const sheet = (places, done, tone = {}, notes) => ({ cells: places.map((p, i) => (done.includes(i) ? p.sum : '')), kids: places.map((p) => p.kids), root: places.length ? 0 : null, tone: { gone: places.map((_, i) => i).filter((i) => !done.includes(i)), ...tone }, ...(notes && { notes }) })
// One of the two maps, drawn on the sheet of both: places it does not have stay empty.
const only = (places, cells, key, ids = [], tone = 'now') => {
  const has = places.map((_, i) => i).filter((i) => places[i][key] !== null)
  return { cells: places.map((p) => (p[key] === null ? '' : cells[p[key]])), kids: places.map((p) => p.kids), root: places.length ? 0 : null, tone: { gone: places.map((_, i) => i).filter((i) => !has.includes(i)), [tone]: ids.filter((i) => has.includes(i)) } }
}
// A path without any fork. left(i) says whether it goes on to the left.
function path(r, n, left) {
  const cells = [r.int(0, 1000)]
  for (let i = 1; i < n; i++) cells.push(...(left(i) ? [r.int(0, 1000), null] : [null, r.int(0, 1000)]))
  while (cells.at(-1) === null) cells.pop()
  return cells
}

export default {
  rank: 12002,
  title: 'Lay two trees on top of each other',
  also: ['merge two binary trees', 'add two binary trees', 'overlay of trees'],
  level: 'easy',
  parts: { 'binary-trees': 'compare-and-mirror' },
  tags: ['tree', 'recursion', 'depth-first search', 'hash map'],
  topics: ['trees'],
  about: 'Add two binary trees place by place. Where only one of them has a branch, that branch stays as it is.',

  task: [
    'Two rangers count deer along the same forest paths. One path leads from the hut to the first place, and from each place at most two go on, one to the left and one to the right. Each ranger has drawn the places where she was and written the number of deer there. So her map is a binary tree, and the value of a node is the number of deer.',
    'Lay the maps `first` and `second` on top of each other, top place on top place. Where both have a place, add their numbers. Where only one of them has it, keep her number. Return the map that you get.',
    'A place with the number 0 is there all the same: she came by and saw no deer. A ranger who stayed at home hands in an empty map.',
  ],
  call: {
    name: 'layTogether',
    takes: {
      first: { type: 'tree', label: 'First map, level by level', min: 0, max: 1000, least: 0, upTo: 10000, most: 7 },
      second: { type: 'tree', label: 'Second map, level by level', min: 0, max: 1000, least: 0, upTo: 10000, most: 7 },
    },
    gives: 'tree',
  },
  examples: [
    { in: { first: [4, 1, 7, null, 3, 6], second: [2, 0, null, 8] }, out: [6, 1, 7, 8, 3, 6], why: 'Both were at the top, 4 + 2, and on its left, 1 + 0. The 8 comes from the second map, and 3, 7 and 6 come from the first one.' },
    { in: { first: [5, 2], second: [1, null, 2] }, out: [6, 2, 2], why: 'One ranger went on to the left and the other to the right. These are two places, so nothing but the top is added up.' },
    { in: { first: [], second: [3, null, 9] }, out: [3, null, 9], why: 'The first ranger stayed at home, so the second map is the result.' },
  ],
  limits: [
    { is: '0 to 10,000 places in each map', so: 'Each place has to be looked at once at most. An empty map must not stop your code.' },
    { is: 'At most 500 levels', so: 'A function that calls itself for each step along a path has 500 open calls at most, and Python allows 1,000.', met: ({ first, second }) => levels(first) === 500 && levels(second) === 500 },
    { is: '0 to 1,000 deer at a place', so: '0 is a number like the others. It does not mean that the place is missing.' },
  ],
  hints: [
    'How do you find out which place of the second map lies under a place of the first one? What have the two in common?',
    'Put a finger on the top of each map and move both in the same way, left or right. What do you write down while both fingers stand on a place?',
    'One of the fingers runs out of the map. Is there anything left to add on this side, or do you know the whole rest already?',
  ],
  asks: {
    views: { first: { type: 'tree', label: 'first' }, second: { type: 'tree', label: 'second' }, both: { type: 'tree', label: 'both together' } },
    *steps({ first, second }) {
      const places = unite(first, second), at = (...ways) => ways.map((w) => places.findIndex((p) => p.way === w)), all = places.map((_, i) => i)
      const draw = (say, tone, ways, done, notes) => ({ say, first: only(places, first, 'a', at(...ways), tone), second: only(places, second, 'b', at(...ways), tone), both: sheet(places, done, { [tone]: at(...ways).filter((i) => done.includes(i)) }, notes) })
      yield draw('Two maps of the same forest. Each ranger was at some places where the other one was not.', 'now', [], [])
      yield draw('Both were at the top: 4 + 2 makes 6.', 'now', [''], at(''), { 0: '4 + 2' })
      yield draw('Both were on the left of it, and the second one saw no deer there: 1 + 0 makes 1.', 'now', ['L'], at('', 'L'), { [at('L')[0]]: '1 + 0' })
      yield draw('Only the second ranger has the 8, and only the first one has the 3. Both stay, each on its own side.', 'now', ['LL', 'LR'], at('', 'L', 'LL', 'LR'))
      yield draw('The whole right side is on the first map only: 7 and 6 stay as they are.', 'now', ['R', 'RL'], all)
      yield draw('The new map has six places.', 'good', ['', 'L', 'LL', 'LR', 'R', 'RL'], all)
    },
  },
  hidden: [
    { name: 'Both stayed at home', in: { first: [], second: [] }, breaks: 'Asking an empty map for its number. There is no place at all, so the result is empty too.', catches: ['Goes on to a place that is not there'] },
    { name: 'Only one went out', in: { first: [6, 2, 8, 1], second: [] }, breaks: 'Taking over the top place alone. All that lies behind it belongs to the result as well.', catches: ['Takes over a place without what lies behind it', 'Keeps only what both maps have'] },
    { name: 'One place each, most deer', in: { first: [1000], second: [1000] }, breaks: 'Keeping the larger number or the one that came first. Both counted, so there are 2,000.', catches: ['Keeps the larger number'] },
    { name: 'A long branch on one map', in: { first: [3, 5], second: [1, 2, 4, null, 7, null, null, 9] }, breaks: 'Stopping where the first map ends. Behind its 5 the second one goes on to 7 and 9, and on the right is a 4.', catches: ['Takes over a place without what lies behind it', 'Goes on to a place that is not there'] },
    { name: 'No deer at the first place', in: { first: [0, 4], second: [0, null, 5] }, breaks: 'Taking a 0 for an empty place. Then the first map would be skipped, and its 4 with it.', catches: ['Takes a 0 for a missing place'] },
    { name: 'No deer on the way', in: { first: [5, 0, 2, 4, 6], second: [1, 3] }, breaks: 'Taking a 0 for an empty place. 4 and 6 lie behind a place without deer.', catches: ['Takes a 0 for a missing place'] },
    { name: 'Gaps on different sides', in: { first: [1, 2, 3, null, 4], second: [1, 2, null, 5] }, breaks: 'Going through both lists side by side without the gaps. The 4 lies on the right of the 2, the 5 on its left.', catches: ['Ignores on which side a place lies'] },
    { name: 'The same map twice', in: { first: [7, 1, 9, 0, null, 2], second: [7, 1, 9, 0, null, 2] }, breaks: 'Keeping one number where both are equal. Each of the six places has to be doubled, also the 0.', catches: ['Keeps the larger number'] },
    { name: '500 levels, parted half way', size: 500, make: (r, n) => ({ first: path(r, n, () => true), second: path(r, n, (i) => i <= n >> 1) }), breaks: 'Adding whatever stands on the same level. Each map has one place per level, but from half way on they lie on different sides.', catches: ['Ignores on which side a place lies'] },
    { name: 'Largest size, the same shape', size: 10000, make: (r, n) => ({ first: r.ints(n, 0, 1000), second: r.ints(n, 0, 1000) }), want: ({ first, second }) => first.map((x, i) => x + second[i]), breaks: 'Looking through the whole second map for each place of the first one. That makes up to 100 million looks.', catches: ['Keeps the larger number'] },
    { name: 'Largest size, by chance', size: 10000, make: 'random', breaks: 'Losing branches that only one map has. Two maps drawn by chance have little in common below the first levels.', catches: ['Keeps only what both maps have', 'Takes over a place without what lies behind it', 'Ignores on which side a place lies'] },
  ],
  random: (r, n) => ({ first: r.tree(n ?? r.int(0, 6), 0, n ? 1000 : 9), second: r.tree(n ?? r.int(0, 6), 0, n ? 1000 : 9) }),
  worst: (n) => ({ first: Array(n).fill(1), second: Array(n).fill(2) }),

  approaches: [
    {
      id: 'note-the-ways',
      name: 'Note every place with the way to it',
      time: 'O(n · h)', space: 'O(n · h)', growth: false,
      cost: 'n counts the places of both maps and h the levels. The way to a place has up to h letters, and it is written down for each of them. With 500 levels that can be millions of letters.',
      idea: [
        'When do two places lie on top of each other? Their numbers do not tell. It is the way from the top that has to be the same. Write it as a text of L and R: `LR` is the place you reach by going left and then right.',
        'Go through the first map and note in a table how many deer belong to each way. Then go through the second one. If a way is in the table already, add to it, otherwise it is new.',
        'At the end build the map from the table. Start with the empty way, and ask at each place whether the same way with one more L or one more R is there too.',
      ],
      right: 'In one map a way leads to one place at most. So an entry of the table stands for exactly one place of the new map, and it has collected the numbers of all maps with this place, and no others. Whoever was at a place was also at the one before it. So every way without its last letter is in the table too, and no entry is lost when the map is built.',
      use: 'For more than two maps at once, or when the places come as a list of ways and not as a tree.',
      views: { first: { type: 'tree', label: 'first' }, second: { type: 'tree', label: 'second' }, deer: { type: 'map', label: 'deer: way and number' }, both: { type: 'tree', label: 'both together' } },
      *steps({ first, second }) {
        const places = unite(first, second), deer = new Map(), all = places.map((_, i) => i), named = (way) => `"${way}"`
        const draw = (at, say, tone = {}, done = [], notes) => ({ at, say, first: only(places, first, 'a', tone.a), second: only(places, second, 'b', tone.b), deer: { pairs: [...deer].map(([way, n]) => [named(way), n]), tone: { now: tone.key ?? [] } }, both: sheet(places, done, done.length ? { good: done } : {}, notes) })
        yield draw('begin', places.length ? 'Each place gets the way to it as its name. The table is still empty.' : 'The table is empty, and so are both maps.')
        for (const [key, which] of [['a', 'first'], ['b', 'second']]) for (const [i, p] of places.entries()) {
          if (p[key] === null) continue
          const own = { a: first, b: second }[key][p[key]], was = deer.get(p.way)
          deer.set(p.way, (was ?? 0) + own)
          const where = p.way === '' ? `The top of the ${which} map has the empty way ""` : `${[...p.way].map((c) => (c === 'L' ? 'left' : 'right')).join(', then ')} in the ${which} map: the way is "${p.way}"`
          yield draw('note', `${where[0].toUpperCase()}${where.slice(1)}. ${was === undefined ? `It is new, note ${own}.` : `It is there already: ${was} + ${own} = ${was + own}.`}`, { [key]: [i], key: [named(p.way)] })
        }
        yield draw('build', places.length ? `Build the map from the table: each way tells where its number belongs. ${places.length} ${places.length === 1 ? 'place' : 'places'}.` : 'Not even the empty way is in the table, so the new map is empty.', {}, all, Object.fromEntries(places.map((p, i) => [i, named(p.way)])))
        return listed(places)
      },
      code: {
        python: `
def lay_together(first, second):
    deer = {}                                          #@ begin

    def note(place, way):
        if place:
            deer[way] = deer.get(way, 0) + place.value    #@ note
            note(place.left, way + "L")
            note(place.right, way + "R")

    def build(way):
        if way not in deer:                            #@ build
            return None
        return TreeNode(deer[way], build(way + "L"), build(way + "R"))

    note(first, "")
    note(second, "")
    return build("")                                   #@ build
`,
        js: `
function layTogether(first, second) {
  const deer = new Map();                              //@ begin

  function note(place, way) {
    if (!place) return;
    deer.set(way, (deer.get(way) ?? 0) + place.value); //@ note
    note(place.left, way + 'L');
    note(place.right, way + 'R');
  }

  function build(way) {
    if (!deer.has(way)) return null;                   //@ build
    return new TreeNode(deer.get(way), build(way + 'L'), build(way + 'R'));
  }

  note(first, '');
  note(second, '');
  return build('');                                    //@ build
}
`,
        java: `
import java.util.*;

class Solution {
  static void note(Map<String, Integer> deer, TreeNode place, String way) {
    if (place == null) return;
    deer.merge(way, place.value, Integer::sum);        //@ note
    note(deer, place.left, way + "L");
    note(deer, place.right, way + "R");
  }

  static TreeNode build(Map<String, Integer> deer, String way) {
    if (!deer.containsKey(way)) return null;           //@ build
    TreeNode place = new TreeNode(deer.get(way));
    place.left = build(deer, way + "L");
    place.right = build(deer, way + "R");
    return place;
  }

  static TreeNode layTogether(TreeNode first, TreeNode second) {
    Map<String, Integer> deer = new HashMap<>();       //@ begin
    note(deer, first, "");
    note(deer, second, "");
    return build(deer, "");                            //@ build
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

void note(unordered_map<string, int>& deer, TreeNode* place, const string& way) {
  if (!place) return;
  deer[way] += place->value;                           //@ note
  note(deer, place->left, way + "L");
  note(deer, place->right, way + "R");
}

TreeNode* build(const unordered_map<string, int>& deer, const string& way) {
  auto found = deer.find(way);                         //@ build
  if (found == deer.end()) return nullptr;             //@ build
  auto* place = new TreeNode(found->second);
  place->left = build(deer, way + "L");
  place->right = build(deer, way + "R");
  return place;
}

TreeNode* layTogether(TreeNode* first, TreeNode* second) {
  unordered_map<string, int> deer;                     //@ begin
  note(deer, first, "");
  note(deer, second, "");
  return build(deer, "");                              //@ build
}
`,
      },
    },
    {
      id: 'both-at-once',
      name: 'Walk through both maps at the same time',
      time: 'O(n)', space: 'O(n)',
      cost: 'n counts the places that are on both maps, because only these need a step of their own. A branch that one ranger has alone costs a single step, whether it has one place or thousands.',
      idea: [
        'Stand at the top of both maps. The new place gets both numbers added up. Then go to the left in both maps and do the same there, and after that to the right. Since you always take the same turn in both, you always stand on two places that lie on top of each other.',
        'If one map has nothing there, you can stop. All that comes behind is on the other map only, and its numbers do not change. So hang that whole branch into the new map as it is.',
      ],
      right: 'You can only stand on two places at once if the same turns led to both, so exactly the numbers that belong together are added. Where one map ends, nothing behind it can have a partner, and the branch of the other map is the right result already. If both end there, that branch is empty, which is right too.',
      use: 'The usual way for two trees. The new map shares whole branches with the old ones, so copy them first if somebody will change the old maps later.',
      views: { first: { type: 'tree', label: 'first' }, second: { type: 'tree', label: 'second' }, both: { type: 'tree', label: 'both together' } },
      *steps({ first, second }) {
        const places = unite(first, second), done = [], sum = {}, hung = []
        const below = (i) => (i === null ? [] : [i, ...places[i].kids.flatMap(below)])
        const draw = (at, say, now = [], tone = 'now') => ({ at, say, first: only(places, first, 'a', now, tone), second: only(places, second, 'b', now, tone), both: sheet(places, done, { kept: done.filter((i) => !hung.includes(i) && !now.includes(i)), pair: tone === 'good' ? [] : hung.filter((i) => !now.includes(i)), [tone]: now }, { ...sum }) })
        const side = (way) => (way === '' ? 'At the top' : `${way.at(-1) === 'L' ? 'On the left' : 'On the right'} of the ${places.find((p) => p.way === way.slice(0, -1)).sum}`)
        function* lay(i, way) {
          const p = places[i] ?? { a: null, b: null }
          if (p.a === null || p.b === null) {
            const branch = below(i), numbers = branch.map((k) => places[k].sum)
            done.push(...branch); hung.push(...branch)
            const empty = p.a === null ? 'first' : 'second', other = p.a === null ? 'second' : 'first'
            yield draw(empty, !branch.length ? `${side(way)} both maps end. There is nothing to hang over.` : `${side(way)} the ${empty} map has nothing. Hang over ${branch.length === 1 ? `the ${numbers[0]}` : `the whole branch with ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`} from the ${other} one.`, branch)
            return
          }
          done.push(i); sum[i] = `${first[p.a]} + ${second[p.b]}`
          yield draw('add', `${side(way)} both maps have a place: ${first[p.a]} + ${second[p.b]} = ${p.sum}. Now go to its left in both.`, [i])
          const ends = p.kids.every((k) => k === null)
          if (ends) { yield draw(['first'], `Behind this ${p.sum} both maps end, on the left and on the right. Nothing to hang over.`, [i]); return }
          yield* lay(p.kids[0], `${way}L`)
          yield* lay(p.kids[1], `${way}R`)
        }
        yield* lay(places.length ? 0 : null, '')
        if (places.length && places[0].a !== null && places[0].b !== null) yield draw('done', `Done. ${places.length} ${places.length === 1 ? 'place' : 'places'}, and ${Object.keys(sum).length} of them had to be added up.`, [...done], 'good')
        return listed(places)
      },
      code: {
        python: `
def lay_together(first, second):
    if not first:
        return second                                      #@ first
    if not second:
        return first                                       #@ second
    both = TreeNode(first.value + second.value)            #@ add
    both.left = lay_together(first.left, second.left)
    both.right = lay_together(first.right, second.right)
    return both                                            #@ done
`,
        js: `
function layTogether(first, second) {
  if (!first) return second;                               //@ first
  if (!second) return first;                               //@ second
  const both = new TreeNode(first.value + second.value);   //@ add
  both.left = layTogether(first.left, second.left);
  both.right = layTogether(first.right, second.right);
  return both;                                             //@ done
}
`,
        java: `
class Solution {
  static TreeNode layTogether(TreeNode first, TreeNode second) {
    if (first == null) return second;                      //@ first
    if (second == null) return first;                      //@ second
    TreeNode both = new TreeNode(first.value + second.value);   //@ add
    both.left = layTogether(first.left, second.left);
    both.right = layTogether(first.right, second.right);
    return both;                                           //@ done
  }
}
`,
        cpp: `
TreeNode* layTogether(TreeNode* first, TreeNode* second) {
  if (!first) return second;                               //@ first
  if (!second) return first;                               //@ second
  auto* both = new TreeNode(first->value + second->value); //@ add
  both->left = layTogether(first->left, second->left);
  both->right = layTogether(first->right, second->right);
  return both;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps only what both maps have',
      js: `
function layTogether(first, second) {
  if (!first || !second) return null;
  return new TreeNode(first.value + second.value, layTogether(first.left, second.left), layTogether(first.right, second.right));
}
`,
    },
    {
      name: 'Goes on to a place that is not there',
      js: `
function layTogether(first, second) {
  const both = new TreeNode(first.value + second.value);
  if (first.left || second.left) both.left = layTogether(first.left, second.left);
  if (first.right || second.right) both.right = layTogether(first.right, second.right);
  return both;
}
`,
    },
    {
      name: 'Takes over a place without what lies behind it',
      js: `
function layTogether(first, second) {
  if (!first && !second) return null;
  if (!first) return new TreeNode(second.value);
  if (!second) return new TreeNode(first.value);
  return new TreeNode(first.value + second.value, layTogether(first.left, second.left), layTogether(first.right, second.right));
}
`,
    },
    {
      name: 'Takes a 0 for a missing place',
      js: `
function layTogether(first, second) {
  if (!first?.value) return second;
  if (!second?.value) return first;
  return new TreeNode(first.value + second.value, layTogether(first.left, second.left), layTogether(first.right, second.right));
}
`,
    },
    {
      name: 'Ignores on which side a place lies',
      js: `
function layTogether(first, second) {
  if (!first) return second;
  if (!second) return first;
  const [a, b] = [first, second].map((place) => [place.left, place.right].filter(Boolean));
  return new TreeNode(first.value + second.value, layTogether(a[0] ?? null, b[0] ?? null), layTogether(a[1] ?? null, b[1] ?? null));
}
`,
    },
    {
      name: 'Keeps the larger number',
      js: `
function layTogether(first, second) {
  if (!first) return second;
  if (!second) return first;
  return new TreeNode(Math.max(first.value, second.value), layTogether(first.left, second.left), layTogether(first.right, second.right));
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping as soon as one map ends', text: 'If you return nothing when one of the two is empty, only the common part is left. The other map may go on for many places there, and all of them belong to the result.', wrong: 'Keeps only what both maps have', shows: { first: [6, 2, 8, 1], second: [] } },
    { title: 'Forgetting what lies behind a place', text: 'Making a new place with the number of the one map is not enough. The two branches behind it have to come along. Returning the old node itself does that in one step.', wrong: 'Takes over a place without what lies behind it', shows: { first: [3, 5], second: [1, 2, 4, null, 7, null, null, 9] } },
    { title: 'Asking for the number instead of the place', text: 'In Python and JavaScript a 0 counts as false. A test like `if not first.value` then skips a place where nobody saw a deer, together with everything behind it. Test the node itself.', wrong: 'Takes a 0 for a missing place', shows: { first: [5, 0, 2, 4, 6], second: [1, 3] } },
    { title: 'Adding two places on different sides', text: 'A single branch on the left and a single one on the right are not the same place. Always move both fingers to the same side, even if one of them finds nothing there.', wrong: 'Ignores on which side a place lies', shows: { first: [1, 2, 3, null, 4], second: [1, 2, null, 5] } },
  ],
  questions: [
    { q: 'May I write the sums into the first map instead?', a: 'Yes, if nobody needs it any more. Add the second number to the first place, and hang a branch of the second map where the first one has none. That saves the new nodes. It also changes the map of the first ranger, and callers are often surprised by that.' },
    { q: 'How do I do it without recursion?', a: 'Put the pair of both tops on a stack. Take a pair off, add the numbers, and look at both sides: if both maps have a place there, put that pair on the stack. If only one has it, hang it over. It works for trees of any depth.' },
    { q: 'What if there are three maps or more?', a: 'Lay the first two together, then the third on the result, and so on. Or note all places with their ways in one table, which treats every map in the same way.' },
    { q: 'Is the order of the maps important?', a: 'No. Adding gives the same number in either order, and a place is in the result if at least one map has it. With a rule like "the second one wins" the order would count.' },
  ],
  related: ['are-two-trees-the-same', 'mirror-a-binary-tree', 'leaves-of-two-trees-from-left-to-right'],
}
