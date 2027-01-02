const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// The list again, level by level, from values and children.
function listed(values, kids) {
  const out = [], waiting = [0]
  for (const i of waiting) { out.push(i === null ? null : values[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
// A tree with other numbers in its places, none of them twice.
function named(cells, names) { let k = 0; return cells.map((v) => (v === null ? null : names[k++])) }
// The same map, drawn by somebody who swaps left and right at some signposts.
const redrawn = (r, cells, share = 0.5) => listed(cells, kidsOf(cells).map((k) => (r.chance(share) ? [k[1], k[0]] : k)))
// The last signpost moves to another place that is still free.
function moved(r, cells) {
  const kids = kidsOf(cells), last = cells.length - 1, free = range(0, last).filter((i) => cells[i] !== null && kids[i].includes(null) && !kids[i].includes(last))
  if (!free.length) return cells
  const goal = r.pick(free), up = kids.findIndex((k) => k.includes(last))
  kids[up] = kids[up].map((x) => (x === last ? null : x))
  kids[goal][kids[goal].indexOf(null)] = last
  return listed(cells, kids)
}
const line = (n, side, value = (i) => i) => { const out = [value(0)]; for (let i = 1; i < n; i++) out.push(...(side(i) ? [null, value(i)] : i < n - 1 ? [value(i), null] : [value(i)])); return out }

export default {
  rank: 12007,
  title: 'Are two trees equal after swapping branches',
  also: ['flip equivalent binary trees', 'isomorphic trees', 'same tree when left and right may be exchanged', 'unordered binary trees'],
  level: 'medium',
  sections: ['hashing', 'tree-techniques'],
  parts: { 'binary-trees': 'compare-and-mirror', 'tree-techniques': 'parent-lists-and-codes' },
  tags: ['tree', 'hash map', 'stack', 'depth-first search'],
  topics: ['trees', 'hash-tables'],
  about: 'Two friends mapped a river and mixed up left and right at some forks. Do both maps show the same river?',

  task: [
    'Two friends each drew the map of a river, from the mouth up to the springs. Each map is a binary tree. The root is the signpost at the mouth, and every node is a signpost with a number. Behind a signpost at most two streams go on, one on the left and one on the right.',
    'Which one is left depends on where you look. So at any signpost the two sides may be swapped, with everything that belongs to them. A single stream can change its side too.',
    'You get the two roots, `first` and `second`. Return `true` if you can turn the first map into the second one by swapping sides at some signposts, at all or at none. Otherwise return `false`. Within one map every number is different, but the two maps may hold different numbers.',
  ],
  call: {
    name: 'sameRiver',
    takes: {
      first: { type: 'tree', label: 'First map, level by level', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 9 },
      second: { type: 'tree', label: 'Second map, level by level', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 9 },
    },
    gives: 'bool',
    valid({ first, second }) {
      for (const map of [first, second]) { const posts = map.filter((v) => v !== null); if (new Set(posts).size < posts.length) return 'Within one map every signpost needs a number of its own.' }
      return undefined
    },
  },
  examples: [
    { in: { first: [7, 3, 9, null, 5, 12, 8], second: [7, 9, 3, 12, 8, 5] }, out: true, why: 'Swap the sides at 7, and at 3, where the single stream to 5 moves to the left. At 9 nothing is swapped.' },
    { in: { first: [4, 6, 2, 1, null, null, 3], second: [4, 2, 6, 1, null, 3] }, out: false, why: 'On the first map the stream to 1 begins at 6, on the second one at 2. No swap moves a stream to another signpost.' },
    { in: { first: [20, 0], second: [20, null, 0] }, out: true, why: 'A single stream has changed its side. The number 0 is a signpost like any other.' },
  ],
  limits: [
    { is: '1 to 100,000 signposts on each map', so: 'With so many forks nobody can try out every choice of swaps. Each signpost should be looked at once on each map.' },
    { is: 'Up to 100,000 levels', so: 'A river can be one long stream without a fork. Then a function that calls itself for each signpost gets too deep in most languages.', met: ({ first }) => { const kids = kidsOf(first), deep = [1]; kids.forEach((k, i) => k.forEach((x) => { if (x !== null) deep[x] = deep[i] + 1 })); return deep.at(-1) === 100000 } },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'They fit into 32 bits, but they are too large to be places in an array. Look them up in a hash map, or do without.' },
  ],
  hints: [
    'Take a signpost that is on both maps. What about it can change by a swap, and what can never change?',
    'You stand at the same signpost on both maps. The numbers left and right of it are all different. How do they tell you which streams belong together?',
    'So there is never a choice. Put the two pairs that belong together on a pile, and go on until the pile is empty or a pair does not fit.',
  ],
  asks: {
    views: { one: { type: 'tree', label: 'first map' }, two: { type: 'tree', label: 'second map' } },
    *steps({ first, second }) {
      const draw = (say, a, b = a) => ({ say, one: { cells: first, tone: a }, two: { cells: second, tone: b } })
      yield draw('Two maps with the same six numbers. Left and right are not the same everywhere.', {})
      yield draw('At the mouth, 7, the sides are swapped: 3 with its stream, and 9 with its two.', { now: [0], pair: [1, 4], good: [2, 5, 6] }, { now: [0], pair: [2, 5], good: [1, 3, 4] })
      yield draw('At 9 they are the same on both maps: 12 on the left, 8 on the right.', { now: [2], good: [5, 6] }, { now: [1], good: [3, 4] })
      yield draw('At 3 there is a single stream. It goes right on one map and left on the other, which is a swap too.', { now: [1], pair: [4] }, { now: [2], pair: [5] })
      yield { say: 'This would be another river: 5 begins at 9 here. A swap never moves a stream to another signpost.', one: { cells: first, tone: { bad: [4] } }, two: { cells: [7, 9, 3, 12, 5, 8], tone: { bad: [4] } } }
    },
  },
  hidden: [
    { name: 'One signpost each', in: { first: [3], second: [4] }, breaks: 'Comparing only the shape. Both maps have one signpost and nothing behind it, but the numbers differ.' },
    { name: 'Swapped in the middle only', in: { first: [1, 2, 6, 4, 5], second: [1, 2, 6, 5, 4] }, breaks: 'Comparing the map as it is and its full mirror image. Here only the fork at 2 is swapped.', catches: ['Swaps everywhere or nowhere'] },
    { name: 'One stream that winds', in: { first: [6, 2, null, 9, null, 4], second: [6, null, 2, 9, null, null, 4] }, breaks: 'Swapping only where two streams go on. From 6 and from 9 a single one leads on, and it has changed its side.', catches: ['Swaps only where two streams go on'] },
    { name: 'The second map has more', in: { first: [5, 8], second: [5, 8, 1] }, breaks: 'Looking up everything from the first map in the second one and stopping there. Nobody has asked about 1.', catches: ['Checks only the signposts of the first map'] },
    { name: 'One more spring far up', in: { first: [4, 1, 6, null, 2], second: [4, 6, 1, null, null, 2, null, null, 7] }, breaks: 'Being content when every signpost of the first map is found. The second one goes on behind 2, to signpost 7.', catches: ['Checks only the signposts of the first map'] },
    { name: 'A stream begins elsewhere', in: { first: [10, 3, 7, 1, 2, 4], second: [10, 3, 7, 1, 4, 2] }, breaks: 'Comparing the numbers level by level. 2 and 4 have changed places, and each level still holds the same numbers.', catches: ['Compares the numbers of each level'] },
    { name: 'The same numbers in another order', in: { first: [1, 2, null, 3], second: [1, 3, null, 2] }, breaks: 'Comparing the numbers alone. 2 comes before 3 on one map and behind it on the other.', catches: ['Compares only which numbers there are'] },
    { name: 'Signpost 0', in: { first: [8, 3, 5, null, 0], second: [8, 3, 5, 0] }, breaks: 'Taking the number 0 for a missing stream. Then nothing seems to begin on the left of 3, on either map.', catches: ['Takes 0 for no stream'] },
    { name: 'A single stream to signpost 0', in: { first: [3, 5, 9, 0], second: [3, 9, 5, null, null, null, 0] }, breaks: 'Asking whether the number is there instead of the stream. 0 stands on the left of 5 on one map and on the right on the other.', catches: ['Takes 0 for no stream', 'Swaps only where two streams go on'] },
    { name: 'Largest numbers', in: { first: [1000000000, 999999999, 0], second: [1000000000, 0, 999999999] }, breaks: 'Using the numbers as places in an array, which would need a billion places.' },
    { name: 'Largest size, by chance', size: 100000, make(r, n) { const first = named(r.tree(n, 1, 1), r.shuffle(range(0, n))); return { first, second: redrawn(r, first) } }, want: () => true, breaks: 'Trying both ways at every fork without looking at the numbers first. Half of all forks are swapped here.', catches: ['Swaps everywhere or nowhere', 'Swaps only where two streams go on'] },
    { name: 'Largest size, one stream moved', size: 100000, make(r, n) { const first = named(r.tree(n, 1, 1), r.shuffle(range(0, n))); return { first, second: redrawn(r, moved(r, first)) } }, breaks: 'Comparing a few numbers, or only some levels. A single signpost of 100,000 hangs behind another one.', catches: ['Compares only which numbers there are'] },
    { name: 'Largest size, no fork at all', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)), sides = r.list(n, () => r.chance(0.5)); return { first: line(n, () => false, (i) => names[i]), second: line(n, (i) => sides[i], (i) => names[i]) } }, want: () => true, breaks: 'A recursion. The river is a single stream with 100,000 signposts, and so the calls would be just as deep.', catches: ['Swaps only where two streams go on'] },
  ],
  random(r, n) {
    const first = named(r.tree(n ?? r.int(1, 7), 1, 1), r.shuffle(range(0, n ? n * 2 : 9))), kind = n ? 0 : r.int(0, 7)
    let second = redrawn(r, first, r.pick([0.3, 0.5, 0.5, 1]))
    if (kind === 1 || kind === 2) second = moved(r, second)
    if (kind === 3 && second.length > 1) { const [a, b] = r.shuffle(range(0, second.length).filter((i) => second[i] !== null)), v = second[a]; second = [...second]; second[a] = second[b]; second[b] = v }
    if (kind === 4 || kind === 5) { const free = kidsOf(second), i = r.pick(range(0, second.length).filter((x) => second[x] !== null && free[x].includes(null))); free[i][free[i].indexOf(null)] = second.length; second = listed([...second, 15], free.concat([[null, null]])) }
    return { first, second }
  },
  worst: (n) => ({ first: line(n, () => false), second: line(n, () => true) }),

  approaches: [
    {
      id: 'the-one-before',
      name: 'Note the signpost before each one',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each map is walked through once, and a step in the hash map takes about the same time however full it is. The map holds one entry for each signpost, up to 100,000.',
      idea: [
        'A swap changes the side of a stream, but not where the stream begins. So forget the sides and note for every signpost only which one comes right before it, on the way from the mouth.',
        'Do this for the first map. Then go through the second one and look up every signpost: does it have the same one before it? At the end also count, because the second map could be a part of the first.',
      ],
      right: 'Swaps never change what comes before a signpost, so a different entry means a different river. The other way round: if all entries agree, then behind each signpost the same streams go on, two at the most. They can only differ in their sides, and a swap at this signpost repairs that without touching any other.',
      use: 'For trees of any kind in which the order does not count, also with more than two branches for each node.',
      views: { one: { type: 'tree', label: 'first map' }, two: { type: 'tree', label: 'second map' }, before: { type: 'map', label: 'signpost and the one before it' } },
      *steps({ first, second }) {
        const a = kidsOf(first), b = kidsOf(second), before = new Map([[first[0], -1]])
        const draw = (at, say, vars, one, two, keys = {}) => ({ at, say, vars, one: { cells: first, tone: one }, two: { cells: second, tone: two }, before: { pairs: before, tone: keys } })
        const names = (cells, list) => list.map((i) => cells[i]).join(' and ')
        yield draw('start', `${first[0]} stands at the mouth of the first map. Nothing comes before it, noted as -1.`, {}, { now: [0] }, {}, { now: [first[0]] })
        let open = [0]
        const done = []
        while (open.length) {
          const i = open.pop(), on = a[i].filter((x) => x !== null)
          done.push(i)
          if (!on.length) continue
          for (const x of on) before.set(first[x], first[i])
          open.push(...on)
          yield draw('note', `Behind ${first[i]} ${on.length === 1 ? 'comes' : 'come'} ${names(first, on)}. Note ${first[i]} for ${on.length === 1 ? 'it' : 'both'}, without a side.`, {}, { now: [i], pair: on, kept: done.filter((x) => x !== i) }, {}, { now: on.map((x) => first[x]) })
        }
        const all = { kept: range(0, first.length).filter((i) => first[i] !== null) }
        if (before.get(second[0]) !== -1) { yield draw('mouth', `The second map begins at ${second[0]}, the first one does not. So it is another river.`, {}, all, { bad: [0] }); return false }
        let found = 1
        const good = [0]
        yield draw('mouth', `Now the second map. Its mouth is ${second[0]} as well.`, { found }, all, { good: [...good] }, { good: [second[0]] })
        open = [0]
        while (open.length) {
          const i = open.pop(), on = b[i].filter((x) => x !== null), wrong = on.find((x) => before.get(second[x]) !== second[i])
          if (!on.length) continue
          if (wrong !== undefined) {
            const known = before.get(second[wrong])
            if (on[0] !== wrong) found++
            yield draw('differ', `Behind ${second[i]} comes ${second[wrong]}. ${known === undefined ? `On the first map there is no ${second[wrong]}.` : known === -1 ? 'On the first map it is the mouth.' : `On the first map ${known} comes before it.`} This is another river.`, { found }, all, { now: [i], bad: [wrong], good: [...good] }, known === undefined ? {} : { bad: [second[wrong]] })
            return false
          }
          found += on.length
          good.push(...on)
          open.push(...on)
          yield draw(['look', 'count'], `Behind ${second[i]} ${on.length === 1 ? 'comes' : 'come'} ${names(second, on)}. Noted for ${on.length === 1 ? 'it' : 'both'} is ${second[i]}, and that fits on either side.`, { found }, all, { now: [i], good: good.filter((x) => x !== i) }, { good: on.map((x) => second[x]) })
        }
        const same = found === before.size
        yield draw('end', same ? `All ${found} signposts were found, and no other is noted. It is the same river.` : `Only ${found} of ${before.size} noted signposts are on the second map. It is not the same river.`, { found }, all, { good }, {})
        return same
      },
      code: {
        python: `
def same_river(first, second):
    before = {first.value: -1}                                 #@ start
    waiting = [first]
    while waiting:
        post = waiting.pop()
        for stream in (post.left, post.right):
            if stream:
                before[stream.value] = post.value              #@ note
                waiting.append(stream)
    if before.get(second.value) != -1:                         #@ mouth
        return False
    found = 1
    waiting = [second]
    while waiting:
        post = waiting.pop()
        for stream in (post.left, post.right):
            if stream:
                if before.get(stream.value) != post.value:     #@ look differ
                    return False                               #@ differ
                found += 1                                     #@ count
                waiting.append(stream)
    return found == len(before)                                #@ end
`,
        js: `
function sameRiver(first, second) {
  const before = new Map([[first.value, -1]]);                 //@ start
  let waiting = [first];
  while (waiting.length > 0) {
    const post = waiting.pop();
    for (const stream of [post.left, post.right]) {
      if (!stream) continue;
      before.set(stream.value, post.value);                    //@ note
      waiting.push(stream);
    }
  }
  if (before.get(second.value) !== -1) return false;           //@ mouth
  let found = 1;
  waiting = [second];
  while (waiting.length > 0) {
    const post = waiting.pop();
    for (const stream of [post.left, post.right]) {
      if (!stream) continue;
      if (before.get(stream.value) !== post.value) {           //@ look differ
        return false;                                          //@ differ
      }
      found++;                                                 //@ count
      waiting.push(stream);
    }
  }
  return found === before.size;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameRiver(TreeNode first, TreeNode second) {
    Map<Integer, Integer> before = new HashMap<>();
    before.put(first.value, -1);                               //@ start
    Deque<TreeNode> waiting = new ArrayDeque<>(List.of(first));
    while (!waiting.isEmpty()) {
      TreeNode post = waiting.pop();
      for (TreeNode stream : new TreeNode[] {post.left, post.right}) {
        if (stream == null) continue;
        before.put(stream.value, post.value);                  //@ note
        waiting.push(stream);
      }
    }
    if (before.getOrDefault(second.value, -2) != -1) return false; //@ mouth
    int found = 1;
    waiting.push(second);
    while (!waiting.isEmpty()) {
      TreeNode post = waiting.pop();
      for (TreeNode stream : new TreeNode[] {post.left, post.right}) {
        if (stream == null) continue;
        if (before.getOrDefault(stream.value, -2) != post.value) { //@ look differ
          return false;                                        //@ differ
        }
        found++;                                               //@ count
        waiting.push(stream);
      }
    }
    return found == before.size();                             //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

bool sameRiver(TreeNode* first, TreeNode* second) {
  unordered_map<int, int> before = {{first->value, -1}};       //@ start
  vector<TreeNode*> waiting = {first};
  while (!waiting.empty()) {
    TreeNode* post = waiting.back();
    waiting.pop_back();
    for (TreeNode* stream : {post->left, post->right}) {
      if (!stream) continue;
      before[stream->value] = post->value;                     //@ note
      waiting.push_back(stream);
    }
  }
  auto known = [&](TreeNode* post) {
    auto entry = before.find(post->value);
    return entry == before.end() ? -2 : entry->second;
  };
  if (known(second) != -1) return false;                       //@ mouth
  size_t found = 1;
  waiting = {second};
  while (!waiting.empty()) {
    TreeNode* post = waiting.back();
    waiting.pop_back();
    for (TreeNode* stream : {post->left, post->right}) {
      if (!stream) continue;
      if (known(stream) != post->value) {                      //@ look differ
        return false;                                          //@ differ
      }
      found++;                                                 //@ count
      waiting.push_back(stream);
    }
  }
  return found == before.size();                               //@ end
}
`,
      },
    },
    {
      id: 'two-at-a-time',
      name: 'Walk through both maps at the same time',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every signpost is in one pair, and each pair takes a few comparisons. On the pile wait only pairs that are still to come, and as soon as one does not fit you are done.',
      idea: [
        'Put one finger on the mouth of each map. If both show the same number, look at the streams behind them. There are only two ways to match them: left with left and right with right, or crosswise.',
        'Because all numbers differ, one look tells you which way. **If the left ones agree, match straight, otherwise crosswise.** A missing stream counts as agreeing with a missing one. The matched pairs go on a pile, and you go on with the pair on top.',
      ],
      right: 'If the left streams agree, crosswise cannot work: the same number would have to stand on the other side a second time, or nothing would stand on both sides. If they differ, straight cannot work. So you never drop a way that could have led to `true`, and nothing has to be tried twice. The maps fit if all pairs fit.',
      use: 'When values are different within a tree, or when something else tells at once which branches belong together. It needs no hash map.',
      views: { one: { type: 'tree', label: 'first map' }, two: { type: 'tree', label: 'second map' }, pile: { type: 'stack', label: 'pairs that wait' } },
      *steps({ first, second }) {
        const a = kidsOf(first), b = kidsOf(second), pile = [[0, 0]], good = [[], []]
        const at0 = (cells, i) => (i === null ? 'gap' : cells[i])
        const draw = (at, say, one, two) => ({ at, say, one: { cells: first, tone: { good: [...good[0]], ...one } }, two: { cells: second, tone: { good: [...good[1]], ...two } }, pile: { cells: pile.map(([i, j]) => `${at0(first, i)} ${at0(second, j)}`) } })
        yield draw('begin', `The first pair are the two mouths, ${first[0]} and ${second[0]}.`, { now: [0] }, { now: [0] })
        while (pile.length) {
          const [i, j] = pile.pop()
          if (i === null && j === null) continue
          if (i === null || j === null) { yield draw(['take', 'differ'], `${i === null ? second[j] : first[i]} should match a gap. So one map has a stream that the other one does not have here.`, i === null ? {} : { bad: [i] }, j === null ? {} : { bad: [j] }); return false }
          if (first[i] !== second[j]) { yield draw(['take', 'differ'], `${first[i]} and ${second[j]} should be the same signpost, but they are not. So no swaps can help.`, { bad: [i] }, { bad: [j] }); return false }
          const [al, ar] = a[i], [bl, br] = b[j], left = al === null ? -1 : first[al], other = bl === null ? -1 : second[bl], straight = left === other
          pile.push(...(straight ? [[al, bl], [ar, br]] : [[al, br], [ar, bl]]))
          const end = al === null && ar === null && bl === null && br === null
          const say = (x) => (x === -1 ? 'nothing' : x)
          good[0].push(i); good[1].push(j)
          const show = (x, y) => (straight ? { pair: [x, y] } : { pair: [x], kept: [y] })
          const clean = (tone) => Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, v.filter((x) => x !== null)]))
          yield draw(['take', 'sides', straight ? 'straight' : 'crossed'], end ? `${first[i]} is on both maps, and nothing comes behind it. Two gaps match.` : `${first[i]} fits. On its left: ${say(left)} here, ${say(other)} there. ${straight ? 'They agree, so match straight.' : 'So match crosswise.'}`, { now: [i], ...clean(show(al, ar)) }, { now: [j], ...clean(straight ? show(bl, br) : show(br, bl)) })
        }
        yield draw('end', 'The pile is empty and every pair has fitted. Both maps show the same river.', {}, {})
        return true
      },
      code: {
        python: `
def same_river(first, second):
    def left_of(post):
        return post.left.value if post.left else -1

    pile = [(first, second)]                                   #@ begin
    while pile:
        a, b = pile.pop()                                      #@ take
        if not a and not b:
            continue
        if not a or not b or a.value != b.value:
            return False                                       #@ differ
        if left_of(a) == left_of(b):                           #@ sides
            pile += [(a.left, b.left), (a.right, b.right)]     #@ straight
        else:
            pile += [(a.left, b.right), (a.right, b.left)]     #@ crossed
    return True                                                #@ end
`,
        js: `
function sameRiver(first, second) {
  const leftOf = (post) => (post.left ? post.left.value : -1);
  const pile = [[first, second]];                              //@ begin
  while (pile.length > 0) {
    const [a, b] = pile.pop();                                 //@ take
    if (!a && !b) continue;
    if (!a || !b || a.value !== b.value) {
      return false;                                            //@ differ
    }
    if (leftOf(a) === leftOf(b)) {                             //@ sides
      pile.push([a.left, b.left], [a.right, b.right]);         //@ straight
    } else {
      pile.push([a.left, b.right], [a.right, b.left]);         //@ crossed
    }
  }
  return true;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int leftOf(TreeNode post) {
    return post.left != null ? post.left.value : -1;
  }

  static boolean sameRiver(TreeNode first, TreeNode second) {
    List<TreeNode[]> pile = new ArrayList<>();
    pile.add(new TreeNode[] {first, second});                  //@ begin
    while (!pile.isEmpty()) {
      TreeNode[] pair = pile.remove(pile.size() - 1);          //@ take
      TreeNode a = pair[0], b = pair[1];
      if (a == null && b == null) continue;
      if (a == null || b == null || a.value != b.value) {
        return false;                                          //@ differ
      }
      if (leftOf(a) == leftOf(b)) {                            //@ sides
        pile.add(new TreeNode[] {a.left, b.left});             //@ straight
        pile.add(new TreeNode[] {a.right, b.right});           //@ straight
      } else {
        pile.add(new TreeNode[] {a.left, b.right});            //@ crossed
        pile.add(new TreeNode[] {a.right, b.left});            //@ crossed
      }
    }
    return true;                                               //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int leftOf(TreeNode* post) {
  return post->left ? post->left->value : -1;
}

bool sameRiver(TreeNode* first, TreeNode* second) {
  vector<pair<TreeNode*, TreeNode*>> pile = {{first, second}}; //@ begin
  while (!pile.empty()) {
    auto [a, b] = pile.back();                                 //@ take
    pile.pop_back();
    if (!a && !b) continue;
    if (!a || !b || a->value != b->value) {
      return false;                                            //@ differ
    }
    if (leftOf(a) == leftOf(b)) {                              //@ sides
      pile.push_back({a->left, b->left});                      //@ straight
      pile.push_back({a->right, b->right});                    //@ straight
    } else {
      pile.push_back({a->left, b->right});                     //@ crossed
      pile.push_back({a->right, b->left});                     //@ crossed
    }
  }
  return true;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Swaps everywhere or nowhere',
      js: `
function sameRiver(first, second) {
  const fits = (swap) => {
    const pile = [[first, second]];
    while (pile.length) {
      const [a, b] = pile.pop();
      if (!a && !b) continue;
      if (!a || !b || a.value !== b.value) return false;
      if (swap) pile.push([a.left, b.right], [a.right, b.left]);
      else pile.push([a.left, b.left], [a.right, b.right]);
    }
    return true;
  };
  return fits(false) || fits(true);
}
`,
    },
    {
      name: 'Compares only which numbers there are',
      js: `
function sameRiver(first, second) {
  const all = (root) => {
    const seen = new Set(), pile = [root];
    while (pile.length) { const x = pile.pop(); if (x) { seen.add(x.value); pile.push(x.left, x.right); } }
    return seen;
  };
  const a = all(first), b = all(second);
  return first.value === second.value && a.size === b.size && [...a].every((x) => b.has(x));
}
`,
    },
    {
      name: 'Compares the numbers of each level',
      js: `
function sameRiver(first, second) {
  let a = [first], b = [second];
  const next = (row) => row.flatMap((x) => [x.left, x.right].filter(Boolean));
  while (a.length || b.length) {
    const there = new Set(b.map((x) => x.value));
    if (a.length !== b.length || a.some((x) => !there.has(x.value))) return false;
    a = next(a);
    b = next(b);
  }
  return true;
}
`,
    },
    {
      name: 'Checks only the signposts of the first map',
      js: `
function sameRiver(first, second) {
  const before = new Map([[second.value, -1]]);
  let pile = [second];
  while (pile.length) {
    const x = pile.pop();
    for (const y of [x.left, x.right]) if (y) { before.set(y.value, x.value); pile.push(y); }
  }
  if (before.get(first.value) !== -1) return false;
  pile = [first];
  while (pile.length) {
    const x = pile.pop();
    for (const y of [x.left, x.right]) if (y) { if (before.get(y.value) !== x.value) return false; pile.push(y); }
  }
  return true;
}
`,
    },
    {
      name: 'Swaps only where two streams go on',
      js: `
function sameRiver(first, second) {
  const pile = [[first, second]];
  while (pile.length) {
    const [a, b] = pile.pop();
    if (!a && !b) continue;
    if (!a || !b || a.value !== b.value) return false;
    const fork = a.left && a.right && b.left && b.right;
    if (fork && a.left.value !== b.left.value) pile.push([a.left, b.right], [a.right, b.left]);
    else pile.push([a.left, b.left], [a.right, b.right]);
  }
  return true;
}
`,
    },
    {
      name: 'Takes 0 for no stream',
      js: `
function sameRiver(first, second) {
  const leftOf = (x) => (x.left && x.left.value) || -1;
  const pile = [[first, second]];
  while (pile.length) {
    const [a, b] = pile.pop();
    if (!a && !b) continue;
    if (!a || !b || a.value !== b.value) return false;
    if (leftOf(a) === leftOf(b)) pile.push([a.left, b.left], [a.right, b.right]);
    else pile.push([a.left, b.right], [a.right, b.left]);
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mirroring the whole map', text: 'Testing the map and its mirror image is not enough. Each signpost is swapped or not by itself, so the decision is made anew at every one.', wrong: 'Swaps everywhere or nowhere', shows: { first: [2, 4, 9, 6, 11], second: [2, 9, 4, null, null, 6, 11] } },
    { title: 'Forgetting single streams', text: 'A stream without a partner can stand on the left of one map and on the right of the other. Compare the gap on its side as well, as if it were a stream.', wrong: 'Swaps only where two streams go on', shows: { first: [13, 6], second: [13, null, 6] } },
    { title: 'Looking from one side only', text: 'If each signpost of the first map is found in the second one, the second one can still have more. Count them, or stop at a stream that has no partner.', wrong: 'Checks only the signposts of the first map', shows: { first: [6], second: [6, 1, 4] } },
    { title: 'Trying both ways blindly', text: 'Somebody who follows both ways at each fork and compares the numbers last does the same work again and again. Compare the numbers first, then only one way is left.' },
  ],
  questions: [
    { q: 'What if a number may come twice within a map?', a: 'Then a look at the left streams no longer decides, because both sides can begin with the same number. Give every branch a name that depends on its number and the names of its two branches, sorted, and compare the names at the top.' },
    { q: 'Is it enough to compare the lists of both maps, sorted?', a: 'No. Equal numbers say nothing about which signpost comes behind which. Compare pairs instead, a signpost together with the one before it. Two maps fit exactly if both have the same pairs and the same mouth.' },
    { q: 'How many different maps does one river have?', a: 'Every signpost with at least one stream behind it can be drawn in two ways. With k of them there are 2 to the power of k maps, so with 20 such signposts already more than a million.' },
    { q: 'Why is there a pile and no recursion?', a: 'A function that calls itself works as well and is shorter. But the river can be one stream with 100,000 signposts, and Python stops after about 1,000 calls inside each other.' },
  ],
  related: ['is-a-tree-its-own-mirror', 'kinds-of-branches-when-order-does-not-matter', 'are-two-trees-the-same', 'same-parts-in-a-tree'],
}
