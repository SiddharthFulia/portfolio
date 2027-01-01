// The knot on the left and on the right below each place of the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = [0], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// What the rope touches, as places of the list: the left edge, the ends, the right edge from the top down.
function outline(cells) {
  const kids = kidsOf(cells), isEnd = (i) => kids[i].every((k) => k === null), ends = []
  const edge = (i, side) => { const out = []; while (i !== null && !isEnd(i)) { out.push(i); i = kids[i][side] ?? kids[i][1 - side] } return out }
  const walk = (i) => { if (i === null) return; if (isEnd(i)) ends.push(i); kids[i].forEach(walk) }
  kids[0].forEach(walk)
  return { kids, isEnd, left: edge(kids[0][0], 0), ends, right: edge(kids[0][1], 1) }
}
// A net [number, left, right] as the usual list, level by level.
function listed(net) {
  const cells = [net[0]]
  let row = [net]
  while (row.length) {
    row = row.flatMap(([, left, right]) => [left, right])
    cells.push(...row.map((t) => (t ? t[0] : null)))
    row = row.filter((t) => t)
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
// A net of n knots that hangs somewhere inside.
function inner(r, n) {
  if (n < 1) return null
  const left = r.int(0, n - 1)
  return [r.int(0, 999), inner(r, left), inner(r, n - 1 - left)]
}
// One edge of `long` knots that bends by chance. Where it does not bend, something may hang inside.
function edge(r, side, long, inside) {
  let net = [r.int(0, 999), null, null]
  for (let i = long - 1; i > 0; i--) {
    const extra = i <= inside.length ? inner(r, inside[i - 1]) : null, bends = !extra && r.chance(0.5)
    net = (side === 0) !== bends ? [r.int(0, 999), net, extra] : [r.int(0, 999), extra, net]
  }
  return net
}
function deepNet(r, n) {
  const long = Math.min(499, (n - 1) >> 1), rest = n - 1 - 2 * long, many = Math.min(300, long - 1), share = [0, 0].map(() => Array(Math.max(0, many)).fill(0))
  for (let k = 0; k < (many > 0 ? rest : 0); k++) share[k % 2][r.int(0, many - 1)]++
  return { top: listed([r.int(0, 999), edge(r, 0, long, share[0]), edge(r, 1, long, share[1])]) }
}
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 12014,
  title: 'Walk around a tree',
  known: ['boundary traversal'],
  also: ['boundary of binary tree', 'outline of a tree', 'anti-clockwise boundary walk'],
  level: 'medium',
  parts: { 'binary-trees': 'traversals' },
  tags: ['tree', 'depth-first search', 'recursion'],
  topics: ['trees'],
  about: 'Read a binary tree along its outline: down the left edge, past all leaves, up the right edge, each node once.',

  task: [
    'A climbing net hangs from a hook. Its knots have numbers, and from each knot at most two ropes lead down, one to the left and one to the right. So the net is a binary tree, and `top` is the knot at the hook. Now a red safety rope is tied along the outside.',
    'It starts at the top knot and goes down the **left edge**: first the knot on the left below the top, and from there always on to the left, or to the right if nothing hangs on the left. Then it runs through all ends of the net from left to right. An end is a knot with nothing below it. At last it comes up the **right edge**, which is the mirror image of the left one.',
    'Return the numbers of the knots in the order in which the red rope reaches them. Each knot is tied only once, also where an edge runs into an end. If nothing hangs on one side of the top knot, there is no edge on that side.',
  ],
  call: {
    name: 'redRope',
    takes: { top: { type: 'tree', label: 'Net, level by level', min: 0, max: 999, least: 1, upTo: 50000, most: 11 } },
    gives: 'int[]',
  },
  examples: [
    { in: { top: [20, 6, 14, null, 9, 8, null, 4, 11, 2, 5, null, null, 7] }, out: [20, 6, 9, 4, 7, 2, 5, 8, 14], why: 'The left edge is 6, 9 and runs into the end 4. The ends are 4, 7, 2, 5. The right edge comes up through 8 and 14. The 11 hangs inside.' },
    { in: { top: [5, null, 3, 8, 1, 6] }, out: [5, 6, 1, 3], why: 'Nothing hangs on the left of the 5, so there is no left edge. The ends are 6 and 1, then the right edge comes up through 3. The 8 hangs inside.' },
    { in: { top: [7, 7, 2] }, out: [7, 7, 2], why: 'Below the top there are only ends. Two knots have the number 7, and the rope is tied to both.' },
  ],
  limits: [
    { is: '1 to 50,000 knots', so: 'An end can hang anywhere, so every knot has to be looked at. Once is enough.' },
    { is: 'At most 500 levels', so: 'A function that calls itself once per level has 500 calls open. Python stops at 1,000.', met: ({ top }) => levels(top) === 500 },
    { is: 'Numbers from 0 to 999', so: 'In a large net numbers must repeat. So the number does not tell whether a knot is tied already.' },
  ],
  hints: [
    'Forget for a moment that one knot may belong to two parts. How would you write down the left edge alone, the ends alone and the right edge alone?',
    'Which knots belong to two of the three parts? Decide for each of them which part writes it down, and leave it out in the other one.',
    'On a normal walk through the tree you meet each knot when you come down to it and again when you go back up. At which of the two moments does the rope reach a knot of the left edge, and at which one of the right edge?',
  ],
  asks: {
    views: { net: { type: 'tree', label: 'the net' }, rope: { type: 'row', label: 'tied so far', index: false } },
    *steps({ top: cells }) {
      const { left, ends, right } = outline(cells), up = [...right].reverse(), draw = (say, tone, tied) => ({ say, net: { cells, tone }, rope: { cells: tied.map((i) => cells[i]) } })
      yield draw('A net with ten knots. The red rope starts at the 20, which hangs on the hook.', { now: [0] }, [0])
      yield draw('The left edge: 6, and since nothing hangs on its left, the edge goes on to the 9.', { kept: [0], now: left }, [0, ...left])
      yield draw('Then all ends from left to right: 4, 7, 2, 5. They do not hang equally deep.', { kept: [0, ...left], now: ends }, [0, ...left, ...ends])
      yield draw('The 11 is no end, and it is on neither edge. The rope does not touch it.', { kept: [0, ...left, ...ends], bad: [cells.indexOf(11)] }, [0, ...left, ...ends])
      yield draw('The right edge from the bottom up: 8, then 14. Its end, the 5, is tied already.', { kept: [0, ...left, ...ends], now: up }, [0, ...left, ...ends, ...up])
      yield draw('Nine knots are tied, each of them once.', { good: [0, ...left, ...ends, ...up] }, [0, ...left, ...ends, ...up])
    },
  },
  hidden: [
    { name: 'One knot', in: { top: [4] }, breaks: 'Writing the top knot down as the start and once more as an end. It has nothing below it, and it is still tied once.', catches: ['Ties a lonely top knot twice'] },
    { name: 'Nothing on the right', in: { top: [3, 1, null, 5, 2] }, breaks: 'Looking for a right edge inside the left branch. Nothing hangs on the right of the top, so the 1 is tied on the way down and not again.', catches: ['Starts both edges at the top knot'] },
    { name: 'Nothing on the left', in: { top: [3, null, 1, 5, 2, null, 6] }, breaks: 'Looking for a left edge inside the right branch. The 1 comes last here, after both ends.', catches: ['Starts both edges at the top knot'] },
    { name: 'The same number everywhere', in: { top: [9, 9, 9, 9, null, null, 9] }, breaks: 'Skipping numbers that are in the list already. All five knots have the number 9, and all five are tied.', catches: ['Skips a number that is tied already'] },
    { name: 'Two ends with the same number', in: { top: [1, 2, 3, 4, 5, 6, 7, null, null, 4] }, breaks: 'Skipping numbers that are in the list already. Two ends have the number 4, and the one inside hangs below the 5.', catches: ['Skips a number that is tied already'] },
    { name: 'The left edge bends', in: { top: [10, 4, 8, null, 7, null, null, 2, 6] }, breaks: 'Following only ropes to the left. Below the 4 hangs something on the right only, so the 7 is on the edge too.', catches: ['Follows an edge only on its own side'] },
    { name: 'The right edge bends', in: { top: [10, 8, 4, null, null, 7, null, 6, 2] }, breaks: 'Following only ropes to the right. Below the 4 hangs something on the left only, so the 7 is on the edge too.', catches: ['Follows an edge only on its own side'] },
    { name: 'Long edges without a bend', in: { top: [1, 2, 3, 4, null, null, 5, 6, null, null, 7] }, breaks: 'Writing the right edge in the order of the way down. The rope comes up there: 7, then 5, then 3.', catches: ['Ties the right edge from the top down'] },
    { name: 'The inside hangs deepest', in: { top: [1, 2, 3, 4, 5, null, null, null, null, 6, null, 8] }, breaks: 'Taking the first and the last knot of each level. On level four only the 6 is left, and it hangs inside, above the end 8.', catches: ['Takes the outer knots of each level'] },
    { name: 'The number 0', in: { top: [0, 0, 5, null, 0, 0] }, breaks: 'Asking whether the number is there instead of the knot. 0 counts as nothing in some languages, and four of these knots would be lost.' },
    { name: 'Largest number', in: { top: [999, 998, 999, 997, 999, 999] }, breaks: 'Knots told apart by their numbers. 999 is the top, two of the three ends and the whole right edge.', catches: ['Skips a number that is tied already'] },
    { name: 'Edges that bend by chance', size: 999, make: (r, n) => ({ top: listed([r.int(0, 999), edge(r, 0, (n - 1) >> 1, []), edge(r, 1, (n - 1) >> 1, [])]) }), breaks: 'Following an edge only on its own side. Here both bend again and again, 500 levels down, and there is nothing else in the net.', catches: ['Follows an edge only on its own side'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Starting a new walk for every knot to find out whether it is an edge or an end. That would be 50,000 walks.', catches: ['Ties the ends of the edges twice', 'Takes the outer knots of each level'] },
    { name: 'Largest size, 500 levels', size: 50000, make: deepNet, breaks: 'Breaking off where an edge bends. Both edges go down all 500 levels here, and about 49,000 knots hang between them.', catches: ['Follows an edge only on its own side', 'Ties the right edge from the top down'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ top: r.tree(n, 0, n > 9 ? 999 : 20) }),
  worst: (n) => ({ top: range(0, n).map((i) => i % 1000) }),

  approaches: [
    {
      id: 'three-walks',
      name: 'Left edge, ends, right edge',
      time: 'O(n)', space: 'O(h)',
      cost: 'The ends need one walk over all n knots. Each edge has at most one knot per level, so two short ways come on top. h is the number of levels: the open calls and the right edge need that much room.',
      idea: [
        'Write down the three parts one after the other. An edge is a way down: go on to its own side if something hangs there, otherwise to the other side. The ends come from a walk that always finishes the left side before the right one.',
        'Only the corners need care, because three knots may belong to two parts. The end of each edge is left to the walk over the ends, so both ways stop right before it. And the walk over the ends begins below the top knot, so that a net of one knot is not written down twice.',
        'The right edge is found from the top down, but the rope comes up there. So keep it in a list of its own and turn that round.',
      ],
      right: 'Every knot of the outline is the top, an end, or a knot on an edge that is no end. These three kinds have nothing in common, and each has its own line in the code, so nothing is missing and nothing is there twice. A knot on both edges would have to hang on the left and on the right of the top, which is impossible. The order follows the task part by part.',
      use: 'The clearest way to write it, because the code reads like the task. Also good if you need only one of the parts.',
      views: { net: { type: 'tree', label: 'the net' }, rope: { type: 'row', label: 'rope', index: false }, up: { type: 'row', label: 'up, kept for the way back', index: false } },
      *steps({ top: cells }) {
        const { kids, left, ends, right } = outline(cells), rope = [], up = []
        const draw = (at, say, now, tone = 'now') => ({ at, say, net: { cells, tone: { kept: rope.filter((i) => !now.includes(i)), pair: up.filter((i) => !now.includes(i) && !rope.includes(i)), [tone]: now } }, rope: { cells: rope.map((i) => cells[i]), tone: { [tone]: now.map((i) => rope.indexOf(i)).filter((k) => k >= 0) } }, up: { cells: up.map((i) => cells[i]), tone: tone === 'good' ? {} : { now: now.map((i) => up.indexOf(i)).filter((k) => k >= 0) } } })
        rope.push(0)
        yield draw('top', `The rope starts at the top knot, ${cells[0]}.`, [0])
        for (const i of left) { rope.push(i); yield draw('left', `${cells[i]} is on the left edge and no end, so tie it. ${kids[i][0] === null ? 'Nothing hangs on its left, so go on to the right.' : 'Go on to the left.'}`, [i]) }
        const [one, ...more] = ends, names = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
        if (left.length) { rope.push(one); yield draw('end', `Now a walk over all ends. The first one is ${cells[one]}. The left edge stopped right before it, so it is tied only once.`, [one]) } else if (one !== undefined) more.unshift(one)
        if (more.length) { rope.push(...more); yield draw('end', `${left.length ? 'The walk goes on' : 'A walk over all ends'} from left to right: ${names(more.map((i) => cells[i]))} ${more.length === 1 ? 'has' : 'have'} nothing below, so tie ${more.length === 1 ? 'it' : 'them'}.`, more) }
        for (const i of right) { up.push(i); yield draw('right', `${cells[i]} is on the right edge. The rope comes up here, so only keep it for now. ${kids[i][1] === null ? 'Nothing hangs on its right, go on to the left.' : 'Go on to the right.'}`, [i]) }
        const back = [...right].reverse()
        rope.push(...back)
        yield draw('back', right.length ? `Put the right edge behind the rope the other way round: ${back.map((i) => cells[i]).join(', ')}. ${rope.length} knots are tied.` : `There is no right edge to add. ${rope.length === 1 ? 'One knot is' : `${rope.length} knots are`} tied.`, [...rope], 'good')
        return rope.map((i) => cells[i])
      },
      code: {
        python: `
def red_rope(top):
    def is_end(knot):
        return not knot.left and not knot.right

    def tie_ends(knot):
        if not knot:
            return
        if is_end(knot):
            rope.append(knot.value)          #@ end
        tie_ends(knot.left)
        tie_ends(knot.right)

    rope = [top.value]                       #@ top
    knot = top.left
    while knot and not is_end(knot):
        rope.append(knot.value)              #@ left
        knot = knot.left or knot.right       #@ left
    tie_ends(top.left)
    tie_ends(top.right)
    up = []
    knot = top.right
    while knot and not is_end(knot):
        up.append(knot.value)                #@ right
        knot = knot.right or knot.left       #@ right
    return rope + up[::-1]                   #@ back
`,
        js: `
const isEnd = (knot) => !knot.left && !knot.right;

function tieEnds(knot, rope) {
  if (!knot) return;
  if (isEnd(knot)) rope.push(knot.value);    //@ end
  tieEnds(knot.left, rope);
  tieEnds(knot.right, rope);
}

function redRope(top) {
  const rope = [top.value];                  //@ top
  let knot = top.left;
  while (knot && !isEnd(knot)) {
    rope.push(knot.value);                   //@ left
    knot = knot.left ?? knot.right;          //@ left
  }
  tieEnds(top.left, rope);
  tieEnds(top.right, rope);
  const up = [];
  knot = top.right;
  while (knot && !isEnd(knot)) {
    up.push(knot.value);                     //@ right
    knot = knot.right ?? knot.left;          //@ right
  }
  return rope.concat(up.reverse());          //@ back
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isEnd(TreeNode knot) {
    return knot.left == null && knot.right == null;
  }

  static void tieEnds(TreeNode knot, List<Integer> rope) {
    if (knot == null) return;
    if (isEnd(knot)) rope.add(knot.value);   //@ end
    tieEnds(knot.left, rope);
    tieEnds(knot.right, rope);
  }

  static List<Integer> redRope(TreeNode top) {
    List<Integer> rope = new ArrayList<>(), up = new ArrayList<>();
    rope.add(top.value);                     //@ top
    TreeNode knot = top.left;
    while (knot != null && !isEnd(knot)) {
      rope.add(knot.value);                  //@ left
      knot = knot.left != null ? knot.left : knot.right;   //@ left
    }
    tieEnds(top.left, rope);
    tieEnds(top.right, rope);
    knot = top.right;
    while (knot != null && !isEnd(knot)) {
      up.add(knot.value);                    //@ right
      knot = knot.right != null ? knot.right : knot.left;  //@ right
    }
    Collections.reverse(up);                 //@ back
    rope.addAll(up);                         //@ back
    return rope;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isEnd(TreeNode* knot) { return !knot->left && !knot->right; }

void tieEnds(TreeNode* knot, vector<int>& rope) {
  if (!knot) return;
  if (isEnd(knot)) rope.push_back(knot->value);   //@ end
  tieEnds(knot->left, rope);
  tieEnds(knot->right, rope);
}

vector<int> redRope(TreeNode* top) {
  vector<int> rope = {top->value}, up;            //@ top
  TreeNode* knot = top->left;
  while (knot && !isEnd(knot)) {
    rope.push_back(knot->value);                  //@ left
    knot = knot->left ? knot->left : knot->right; //@ left
  }
  tieEnds(top->left, rope);
  tieEnds(top->right, rope);
  knot = top->right;
  while (knot && !isEnd(knot)) {
    up.push_back(knot->value);                    //@ right
    knot = knot->right ? knot->right : knot->left; //@ right
  }
  rope.insert(rope.end(), up.rbegin(), up.rend()); //@ back
  return rope;
}
`,
      },
    },
    {
      id: 'one-walk',
      name: 'One walk, tie on the way down or on the way up',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each of the n knots gets one call, and nothing is turned round or put together afterwards. Besides the answer only the open calls take room, one for each of the h levels.',
      idea: [
        'A walk through the whole tree already goes around its outside, as if you ran a finger along it: down on the left, in and out between the ends, up on the right. You come to each knot on the way down and leave it again on the way up.',
        'So one walk is enough if each knot knows whether it is on an edge. A knot of the left edge and an end are tied on the way down, a knot of the right edge on the way up, when everything below it is done.',
        'Who is on an edge is handed down: on the left edge the left child is on it too, and the right child only if there is no left one. On the right edge it is the other way round.',
      ],
      right: 'The left edge holds the first knot the walk meets on each level it reaches, so its knots come before all ends, from the top down. A knot of the right edge is tied after everything below it, and all ends of the net hang below it or further left. So the right edge comes after all ends, from the bottom up. The ends lie between both, and the walk meets them from left to right.',
      use: 'When you want a single pass, or write the numbers out while you walk. The pattern with one action on the way down and one on the way up helps in many tree questions.',
      views: { net: { type: 'tree', label: 'the net' }, rope: { type: 'row', label: 'rope', index: false } },
      *steps({ top: cells }) {
        const { kids, isEnd } = outline(cells), rope = [0], passed = [], waiting = []
        const draw = (at, say, i, tone = 'now', vars = {}) => ({ at, say, vars, net: { cells, tone: { kept: rope.filter((k) => k !== i), gone: passed.filter((k) => k !== i), pair: waiting.filter((k) => k !== i), [tone]: tone === 'good' ? [...rope] : tone === 'pair' ? [...waiting] : [i], ...(tone === 'good' && { kept: [] }) } }, rope: { cells: rope.map((k) => cells[k]), tone: tone === 'good' ? { good: range(0, rope.length) } : rope.at(-1) === i ? { now: [rope.length - 1] } : {} } })
        yield draw('top', `Tie the top knot, ${cells[0]}. Its left child begins the left edge and its right child the right edge.`, 0)
        function* walk(i, left, right) {
          if (i === null) return
          const [a, b] = kids[i], end = isEnd(i)
          if (left || end) rope.push(i); else (right ? waiting : passed).push(i)
          yield draw(left || end ? ['look', 'down'] : 'look', end ? `Down to ${cells[i]}: ${left ? 'the left edge ends here. Tie it at once.' : right ? 'the right edge ends here. An end is tied on the way down.' : 'an end inside the net. Tie it at once.'}` : left ? `Down to ${cells[i]} on the left edge: tie it at once. ${a === null ? 'It has no left child, so the right one is on the edge too.' : 'Its left child is on the edge too.'}` : right ? `Down to ${cells[i]} on the right edge. Not yet, the rope reaches it on the way up. ${b === null ? 'It has no right child, so the left one is on the edge too.' : 'Its right child is on the edge too.'}` : `Down to ${cells[i]}: on no edge and no end. It hangs inside and is never tied.`, i, left || end ? 'now' : right ? 'pair' : 'bad', { left, right, end })
          yield* walk(a, left, right && b === null)
          yield* walk(b, left && a === null, right)
          if (right && !end) { waiting.pop(); rope.push(i); yield draw('up', `Back up at ${cells[i]}. All below it is done, and it is on the right edge: tie it now.`, i, 'now', { left, right, end }) }
        }
        yield* walk(kids[0][0], true, false)
        yield* walk(kids[0][1], false, true)
        yield draw('done', `The walk is over. ${rope.length === 1 ? 'One knot is' : `${rope.length} knots are`} tied, in the order of the outline.`, null, 'good')
        return rope.map((i) => cells[i])
      },
      code: {
        python: `
def red_rope(top):
    rope = [top.value]                                     #@ top

    def walk(knot, left, right):
        if not knot:
            return
        end = not knot.left and not knot.right             #@ look
        if left or end:                                    #@ look
            rope.append(knot.value)                        #@ down
        walk(knot.left, left, right and not knot.right)
        walk(knot.right, left and not knot.left, right)
        if right and not end:
            rope.append(knot.value)                        #@ up

    walk(top.left, True, False)
    walk(top.right, False, True)
    return rope                                            #@ done
`,
        js: `
function redRope(top) {
  const rope = [top.value];                                //@ top

  function walk(knot, left, right) {
    if (!knot) return;
    const end = !knot.left && !knot.right;                 //@ look
    if (left || end) {                                     //@ look
      rope.push(knot.value);                               //@ down
    }
    walk(knot.left, left, right && !knot.right);
    walk(knot.right, left && !knot.left, right);
    if (right && !end) {
      rope.push(knot.value);                               //@ up
    }
  }

  walk(top.left, true, false);
  walk(top.right, false, true);
  return rope;                                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> redRope(TreeNode top) {
    List<Integer> rope = new ArrayList<>();
    rope.add(top.value);                                   //@ top
    walk(top.left, true, false, rope);
    walk(top.right, false, true, rope);
    return rope;                                           //@ done
  }

  static void walk(TreeNode knot, boolean left, boolean right, List<Integer> rope) {
    if (knot == null) return;
    boolean end = knot.left == null && knot.right == null; //@ look
    if (left || end) {                                     //@ look
      rope.add(knot.value);                                //@ down
    }
    walk(knot.left, left, right && knot.right == null, rope);
    walk(knot.right, left && knot.left == null, right, rope);
    if (right && !end) {
      rope.add(knot.value);                                //@ up
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(TreeNode* knot, bool left, bool right, vector<int>& rope) {
  if (!knot) return;
  bool end = !knot->left && !knot->right;                  //@ look
  if (left || end) {                                       //@ look
    rope.push_back(knot->value);                           //@ down
  }
  walk(knot->left, left, right && !knot->right, rope);
  walk(knot->right, left && !knot->left, right, rope);
  if (right && !end) {
    rope.push_back(knot->value);                           //@ up
  }
}

vector<int> redRope(TreeNode* top) {
  vector<int> rope = {top->value};                         //@ top
  walk(top->left, true, false, rope);
  walk(top->right, false, true, rope);
  return rope;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Follows an edge only on its own side',
      js: `
function redRope(top) {
  const isEnd = (k) => !k.left && !k.right, rope = [top.value], up = [];
  for (let k = top.left; k && !isEnd(k); k = k.left) rope.push(k.value);
  const ends = (k) => { if (!k) return; if (isEnd(k)) rope.push(k.value); ends(k.left); ends(k.right); };
  ends(top.left); ends(top.right);
  for (let k = top.right; k && !isEnd(k); k = k.right) up.push(k.value);
  return rope.concat(up.reverse());
}
`,
    },
    {
      name: 'Ties the ends of the edges twice',
      js: `
function redRope(top) {
  const isEnd = (k) => !k.left && !k.right, rope = [top.value], up = [];
  for (let k = top.left; k; k = k.left ?? k.right) rope.push(k.value);
  const ends = (k) => { if (!k) return; if (isEnd(k)) rope.push(k.value); ends(k.left); ends(k.right); };
  ends(top.left); ends(top.right);
  for (let k = top.right; k; k = k.right ?? k.left) up.push(k.value);
  return rope.concat(up.reverse());
}
`,
    },
    {
      name: 'Ties the right edge from the top down',
      js: `
function redRope(top) {
  const isEnd = (k) => !k.left && !k.right, rope = [top.value];
  for (let k = top.left; k && !isEnd(k); k = k.left ?? k.right) rope.push(k.value);
  const ends = (k) => { if (!k) return; if (isEnd(k)) rope.push(k.value); ends(k.left); ends(k.right); };
  ends(top.left); ends(top.right);
  for (let k = top.right; k && !isEnd(k); k = k.right ?? k.left) rope.push(k.value);
  return rope;
}
`,
    },
    {
      name: 'Takes the outer knots of each level',
      js: `
function redRope(top) {
  const isEnd = (k) => !k.left && !k.right, first = [], last = [], ends = [];
  let level = [top.left, top.right].filter(Boolean);
  while (level.length) {
    if (!isEnd(level[0])) first.push(level[0]);
    const end = level[level.length - 1];
    if (end !== level[0] && !isEnd(end)) last.push(end);
    level = level.flatMap((k) => [k.left, k.right].filter(Boolean));
  }
  const walk = (k) => { if (!k) return; if (isEnd(k)) ends.push(k); walk(k.left); walk(k.right); };
  walk(top.left); walk(top.right);
  return [top, ...first, ...ends, ...last.reverse()].map((k) => k.value);
}
`,
    },
    {
      name: 'Starts both edges at the top knot',
      js: `
function redRope(top) {
  const isEnd = (k) => !k.left && !k.right, rope = [], up = [];
  for (let k = top; k && !isEnd(k); k = k.left ?? k.right) rope.push(k.value);
  const ends = (k) => { if (!k) return; if (isEnd(k)) rope.push(k.value); ends(k.left); ends(k.right); };
  ends(top);
  for (let k = top; k && !isEnd(k); k = k.right ?? k.left) up.push(k.value);
  return rope.concat(up.slice(1).reverse());
}
`,
    },
    {
      name: 'Skips a number that is tied already',
      js: `
function redRope(top) {
  const isEnd = (k) => !k.left && !k.right, rope = [top.value], up = [];
  const tie = (v) => { if (!rope.includes(v)) rope.push(v); };
  for (let k = top.left; k; k = k.left ?? k.right) tie(k.value);
  const ends = (k) => { if (!k) return; if (isEnd(k)) tie(k.value); ends(k.left); ends(k.right); };
  ends(top);
  for (let k = top.right; k; k = k.right ?? k.left) up.push(k.value);
  up.reverse().forEach(tie);
  return rope;
}
`,
    },
    {
      name: 'Ties a lonely top knot twice',
      js: `
function redRope(top) {
  const isEnd = (k) => !k.left && !k.right, rope = [top.value], up = [];
  for (let k = top.left; k && !isEnd(k); k = k.left ?? k.right) rope.push(k.value);
  const ends = (k) => { if (!k) return; if (isEnd(k)) rope.push(k.value); ends(k.left); ends(k.right); };
  ends(top);
  for (let k = top.right; k && !isEnd(k); k = k.right ?? k.left) up.push(k.value);
  return rope.concat(up.reverse());
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping where an edge bends', text: 'If you follow only `left`, the left edge breaks off at a knot that has something on its right only. But the outside of the net goes on there. Take the other side when your own one is empty.', wrong: 'Follows an edge only on its own side', shows: { top: [10, 4, 8, null, 7, null, null, 2, 6] } },
    { title: 'Writing down the ends of the edges twice', text: 'Each edge runs into an end, and that end belongs to the row of ends too. Let the edges stop right before it.', wrong: 'Ties the ends of the edges twice', shows: { top: [6, 2, 8] } },
    { title: 'Removing doubles by their number', text: 'To write everything down and skip what is in the list already looks like a short way out. It fails as soon as two knots have the same number. What counts is the knot, not its number.', wrong: 'Skips a number that is tied already', shows: { top: [9, 9, 9, 9, null, null, 9] } },
    { title: 'Mixing up the edge and the view from the side', text: 'The first knot of each level is what you see from the left. That can be a knot far inside which hangs deeper than the edge reaches. The edge follows one way down and ends at its end.', wrong: 'Takes the outer knots of each level', shows: { top: [1, 2, 3, 4, 5, null, null, null, null, 6, null, 8] } },
    { title: 'Giving the net an edge that is not there', text: 'If both edges start at the top, a net with an empty side gets both of them on the same branch, and its first knots are tied twice. Start them at the left and the right child.', wrong: 'Starts both edges at the top knot', shows: { top: [3, null, 1, 5, 2, null, 6] } },
  ],
  questions: [
    { q: 'What is the difference between the left edge and the view from the left?', a: 'The edge is one way from the top down to an end, and each of its knots hangs below the one before. The view from the left takes the first knot on every level, no matter on which branch it hangs. Both agree as long as the edge reaches the lowest level.' },
    { q: 'How do I write the walk in the other direction?', a: 'Exchange left and right everywhere: first the right edge from the top down, then the ends from right to left, then the left edge from the bottom up. It is the same list with the top knot in front and the rest turned round.' },
    { q: 'Does this work for very deep trees as well?', a: 'With 500 levels the recursion is safe in all four languages. For a net that is one long rope of 50,000 knots you need a stack of your own. Put a knot on it twice, once for the way down and once for the way up.' },
    { q: 'Why does the order of the ends not depend on their depth?', a: 'The walk finishes the left branch of a knot before it touches the right one. For any two ends there is a knot where their ways part, so the one on the left always comes first, however deep it hangs.' },
  ],
  related: ['view-of-a-tree-from-the-right', 'leaves-of-two-trees-from-left-to-right', 'preorder-walk-of-a-tree', 'postorder-walk-without-recursion'],
}
