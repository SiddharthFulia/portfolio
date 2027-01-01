// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// Only ends hold coins, all other nodes get a 0.
const onlyEnds = (cells) => { const kids = kidsOf(cells); return cells.map((v, i) => (v !== null && kids[i].some((k) => k !== null) ? 0 : v)) }
// n levels: only one way on at every place, except at the last fork.
const longWay = (n) => [0, ...Array.from({ length: n - 2 }, () => [null, 0]).flat(), 3, 8]
const num = (x) => (x < 0 ? `−${-x}` : String(x))
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)

// What all drawings share: ways on, level, who chooses, and the letter A or B on each fork.
function read(cells) {
  const kids = kidsOf(cells).map((pair) => pair.filter((k) => k !== null)), level = cells.map(() => 0), order = cells.map((_, i) => i).filter((i) => cells[i] !== null)
  for (const i of order) for (const k of kids[i]) level[k] = level[i] + 1
  const isEnd = (i) => !kids[i].length, ada = (i) => level[i] % 2 === 0
  return { kids, level, order, isEnd, ada, faces: cells.map((v, i) => (v === null ? null : isEnd(i) ? num(v) : ada(i) ? 'A' : 'B')) }
}
// The way the game goes if both choose well.
function bestWay({ kids, ada }, value) {
  const way = [0]
  while (kids[way.at(-1)].length) { const i = way.at(-1); way.push(kids[i].reduce((a, b) => ((ada(i) ? value[b] > value[a] : value[b] < value[a]) ? b : a))) }
  return way
}

export default {
  rank: 371,
  title: 'Value of a game tree',
  known: ['minimax on a tree'],
  also: ['minimax value of a binary tree', 'max and min in turn on a tree', 'optimal strategy in a game tree', 'maximizer and minimizer'],
  level: 'easy',
  sections: ['binary-trees', 'backtracking'],
  tags: ['game theory', 'tree', 'recursion', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Two players choose in turn, left or right, on the way down a tree. How many coins does the first one get at the end?',

  task: [
    'Ada and Ben walk through a garden with forks. At the first fork Ada chooses the way, at the next one Ben, then Ada again, and so on. If only one way leads on, there is nothing to choose, but the turn passes on all the same.',
    'The garden is a binary tree with the node `root` at its entrance. A node without children is an end. Its value is the number of coins that Ben gives to Ada there. If it is negative, Ada pays Ben. All other nodes hold a 0.',
    'Both know the whole garden, and both choose as well as possible: Ada wants many coins, Ben wants to give few. Return how many coins Ada gets. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'coinsForAda',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 12 } },
    gives: 'int',
    valid({ root }) {
      const kids = kidsOf(root), i = root.findIndex((v, k) => v && kids[k].some((x) => x !== null))
      if (i >= 0) return `Tree: only the ends hold coins. The ${root[i]} has a node below it, so write a 0 there.`
    },
  },
  examples: [
    { in: { root: [0, 0, 0, 0, 6, 12, 5, 4, 9] }, out: 6, why: 'Ada goes left. There Ben can end the walk with 6 or let Ada choose between 4 and 9. He takes the 6. On the right he would end it with 5.' },
    { in: { root: [0, 5, 0, null, null, 0, null, 3, 8] }, out: 8, why: 'Ada goes right. Ben has only one way on, and then Ada can choose the 8.' },
    { in: { root: [0, -4, 0, null, null, -9, 2] }, out: -4, why: 'Ada has to pay either way. If she went right, hoping for the 2, Ben would lead her to the −9.' },
    { in: { root: [6] }, out: 6, why: 'The entrance is an end already. Nobody chooses anything.' },
  ],
  limits: [
    { is: '1 to 100,000 nodes', so: 'Up to 50,000 of them can be ends. To go through the whole tree again for each end would take 5 billion steps.' },
    { is: 'At most 500 levels', met: ({ root }) => root.length === longWay(500).length && root.filter((x) => x !== null).length === 501, so: 'So a recursion fits into the 1,000 open calls that Python allows.' },
    { is: 'Coins from -1,000,000 to 1,000,000', so: 'All ends can be below 0. So a 0 is no safe start when you look for the largest number.' },
  ],
  hints: [
    'You stand at the last fork, and only ends follow. Ada is to choose. Which number is this fork worth? And if it is Ben?',
    'Once a fork has a number, you can treat it like an end. What does that do for the fork above it?',
    'Write a function that gets a node and the one who chooses there. It asks both children for their numbers, with the other one to choose.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'A: Ada chooses, B: Ben chooses, numbers: coins' } },
    *steps({ root: cells }) {
      const { faces } = read(cells)
      const draw = (say, tone = {}) => ({ say, tree: { cells: faces, tone } })
      yield draw('The garden. At each A Ada chooses the way down, at each B Ben does. In the tree you are given these nodes hold a 0.', { now: [0, 1, 2, 3] })
      yield draw('Each way stops at an end with a number. So many coins Ada gets from Ben. She wants a large number, he a small one.', { pair: [4, 5, 6, 7, 8] })
      yield draw('Can Ada get the 12? She goes right, but then it is Ben who chooses, and he takes the 5.', { now: [0, 2], bad: [5], good: [6] })
      yield draw('If Ada goes left, Ben can end the walk with 6. The other way would let Ada take the 9, so he does not go there.', { now: [0, 1], good: [4], pair: [3, 8] })
      yield draw('6 is better than 5. So if both choose well, Ada gets 6. Return this number, not the way.', { good: [0, 1, 4] })
    },
  },
  cases: [
    { name: 'One fork', in: { root: [0, 3, 8] } },
    { name: 'One way on, then Ben chooses', in: { root: [0, 0, null, 3, 8] } },
    { name: 'A single line', in: { root: [0, null, 0, null, 0, null, -2] } },
    { name: 'All ways cost coins', in: { root: [0, 0, 0, -5, -3, -8, -1] } },
    { name: 'The largest and the smallest number', in: { root: [0, 0, 0, 1000000, -1000000, -999999, 1000000] } },
    { name: 'Both have only one way at some fork', in: { root: [0, 0, 0, 0, null, null, 0, 4, 7, 9, 6] } },
    { name: 'All ends are equal', in: { root: [0, 0, 0, 5, 5, 5, 5] } },
    { name: 'The best end is a trap', in: { root: [0, 0, 0, 1, 20, 4, 5] } },
    { name: '500 levels', in: { root: longWay(500) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 12)) => ({ root: onlyEnds(r.chance(0.6) || n > 12 ? r.tree(n, ...(n > 12 ? [-1000000, 1000000] : [-9, 30])) : Array.from({ length: n }, () => r.int(-9, 30))) }),
  worst: (n) => ({ root: onlyEnds(Array.from({ length: n }, (_, i) => i)) }),

  approaches: [
    {
      id: 'ask-for-each-amount',
      name: 'Ask for each amount whether Ada can get it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A tree with n nodes has up to n/2 different amounts at its ends, and for each amount all n nodes are looked at.',
      idea: [
        'Begin with an easier question: can Ada get at least 6 coins? Then only two kinds of places are left. A place is **won** if Ada gets the 6 from there for sure, whatever Ben does. Otherwise it is lost.',
        'An end is won if it holds 6 or more. Where Ada chooses, one won way is enough, because she takes it. Where Ben chooses, all ways have to be won, because he takes a lost one if he finds it.',
        'So the marks follow from the marks below, up to the entrance. Put this question for each amount in the tree, from the smallest to the largest, and stop at the first one that is lost.',
      ],
      right: 'The marks at the ends are right, and each fork follows from its ways by what the player there would really do. So the mark at the entrance is right. What Ada gets is always the number of some end, so no other amounts need to be tried. And whoever can get at least 9 can get at least 6 as well: after the first lost amount no larger one can be won.',
      use: 'To see how such games are judged. The next way answers all these questions in a single walk.',
      views: { tree: { type: 'tree', label: 'green: won, Ada gets the amount. Red: lost' }, amounts: { type: 'row', label: 'amounts, from the smallest', index: false } },
      *steps({ root: cells }) {
        const t = read(cells), { kids, level, order, isEnd, ada, faces } = t, ends = order.filter(isEnd)
        const amounts = [...new Set(ends.map((i) => cells[i]))].sort((a, b) => a - b), deepest = Math.max(...level)
        let won = {}, best = null, now = -1
        const draw = (at, say, focus = []) => {
          const seen = order.filter((i) => won[i] !== undefined)
          return {
            at, say, vars: { amount: now < 0 ? 'none' : num(amounts[now]), best: best === null ? 'none' : num(best) },
            tree: { cells: faces, tone: { good: seen.filter((i) => won[i]), bad: seen.filter((i) => !won[i]), now: focus } },
            amounts: { cells: amounts.map(num), tone: { kept: amounts.map((_, i) => i).filter((i) => i < now), now: now < 0 ? [] : [now] } },
          }
        }
        yield draw('amounts', `Ada gets the number of one of the ends, so only ${amounts.length === 1 ? `${num(amounts[0])} is` : `${spoken(amounts.map(num), 'or')} are`} possible. Ask for one amount after the other: can she get at least that much?`.replace(/^(.{150,}?)\..*$/, 'Ada gets the number of one of the ends. So ask for one of them after the other, from the smallest on: can she get at least that much?'))
        for (const [k, amount] of amounts.entries()) {
          now = k; won = {}
          for (const i of ends) won[i] = cells[i] >= amount
          const lost = [...new Set(ends.filter((i) => !won[i]).map((i) => num(cells[i])))]
          if (!lost.length) {
            for (const i of order) won[i] = true
            best = amount
            yield draw(['end', 'possible'], `Every end holds ${num(amount)} or more. Such an end is won for Ada. So she gets at least ${num(amount)}, whatever the two choose.`)
            continue
          }
          yield draw('end', `Can Ada get at least ${num(amount)}? An end is won for her if it holds that much. ${lost.length > 4 ? `${lost.length} smaller ones are lost` : `${spoken(lost)} ${lost.length > 1 ? 'are' : 'is'} too small, so lost`}.`)
          for (let d = deepest - 1; d >= 0; d--) {
            const forks = order.filter((i) => level[i] === d && !isEnd(i))
            if (!forks.length) continue
            for (const i of forks) won[i] = ada(i) ? kids[i].some((x) => won[x]) : kids[i].every((x) => won[x])
            const good = forks.filter((i) => won[i]).length, real = forks.some((i) => kids[i].length > 1), all = forks.length
            const result = all === 1 ? `So this fork is ${good ? 'won' : 'lost'}` : all === 2 && good === 1 ? 'One of the two forks here is won, the other one is lost' : good === all || !good ? `So ${all === 2 ? 'both' : `all ${all}`} forks here are ${good ? 'won' : 'lost'}` : `Of the ${all} forks here ${good} ${good > 1 ? 'are' : 'is'} won`
            if (d) yield draw(real ? 'choose' : 'only', !real ? `Only one way leads on here, so nobody chooses. The fork gets the same mark as the place below it: ${good ? 'won' : 'lost'}.` : `${ada(forks[0]) ? 'Ada chooses here. One won way is enough for her' : 'Ben chooses here. He takes a lost way if there is one, so all ways have to be won'}. ${result}.`, forks)
          }
          if (!won[0]) {
            yield draw(['stop', 'result'], `At the entrance ${kids[0].length > 1 ? 'Ada has no won way' : 'the only way is lost'}, so ${num(amount)} is not possible, and no larger amount either. The last one that worked was ${num(best)}. Return ${num(best)}.`)
            return best
          }
          best = amount
          yield draw(kids[0].length > 1 ? ['choose', 'possible'] : ['only', 'possible'], `At the entrance Ada ${kids[0].length > 1 ? 'takes a won way' : 'has one way on, and it is won'}. So she can get at least ${num(amount)}. Remember it${k < amounts.length - 1 ? ' and ask for the next amount' : ''}.`)
        }
        yield draw('result', `No larger amount is left to ask for. Return ${num(best)}.`)
        return best
      },
      code: {
        python: `
def coins_for_ada(root):
    amounts = set()

    def collect(node):
        if not node.left and not node.right:
            amounts.add(node.value)
        for child in (node.left, node.right):
            if child:
                collect(child)

    def can_get(node, ada_chooses, amount):
        if not node.left and not node.right:
            return node.value >= amount                    #@ end
        if not node.left or not node.right:
            return can_get(node.left or node.right, not ada_chooses, amount)   #@ only
        left = can_get(node.left, not ada_chooses, amount)
        right = can_get(node.right, not ada_chooses, amount)
        return left or right if ada_chooses else left and right   #@ choose

    collect(root)
    best = min(amounts)
    for amount in sorted(amounts):                         #@ amounts
        if not can_get(root, True, amount):
            break                                          #@ stop
        best = amount                                      #@ possible
    return best                                            #@ result
`,
        js: `
function coinsForAda(root) {
  const amounts = new Set();

  function collect(node) {
    if (!node.left && !node.right) amounts.add(node.value);
    for (const child of [node.left, node.right]) if (child) collect(child);
  }

  function canGet(node, adaChooses, amount) {
    if (!node.left && !node.right) return node.value >= amount;   //@ end
    if (!node.left || !node.right) {
      return canGet(node.left || node.right, !adaChooses, amount);   //@ only
    }
    const left = canGet(node.left, !adaChooses, amount);
    const right = canGet(node.right, !adaChooses, amount);
    return adaChooses ? left || right : left && right;     //@ choose
  }

  collect(root);
  let best = null;
  for (const amount of [...amounts].sort((a, b) => a - b)) {   //@ amounts
    if (!canGet(root, true, amount)) break;                //@ stop
    best = amount;                                         //@ possible
  }
  return best;                                             //@ result
}
`,
        java: `
import java.util.*;

class Solution {
  static int coinsForAda(TreeNode root) {
    TreeSet<Integer> amounts = new TreeSet<>();
    collect(root, amounts);
    int best = amounts.first();
    for (int amount : amounts) {                           //@ amounts
      if (!canGet(root, true, amount)) break;              //@ stop
      best = amount;                                       //@ possible
    }
    return best;                                           //@ result
  }

  static void collect(TreeNode node, Set<Integer> amounts) {
    if (node.left == null && node.right == null) amounts.add(node.value);
    if (node.left != null) collect(node.left, amounts);
    if (node.right != null) collect(node.right, amounts);
  }

  static boolean canGet(TreeNode node, boolean adaChooses, int amount) {
    if (node.left == null && node.right == null) return node.value >= amount;   //@ end
    if (node.left == null || node.right == null) {
      TreeNode next = node.left != null ? node.left : node.right;
      return canGet(next, !adaChooses, amount);            //@ only
    }
    boolean left = canGet(node.left, !adaChooses, amount);
    boolean right = canGet(node.right, !adaChooses, amount);
    return adaChooses ? left || right : left && right;     //@ choose
  }
}
`,
        cpp: `
#include <set>
using namespace std;

void collect(TreeNode* node, set<int>& amounts) {
  if (!node->left && !node->right) amounts.insert(node->value);
  if (node->left) collect(node->left, amounts);
  if (node->right) collect(node->right, amounts);
}

bool canGet(TreeNode* node, bool adaChooses, int amount) {
  if (!node->left && !node->right) return node->value >= amount;   //@ end
  if (!node->left || !node->right) {
    TreeNode* next = node->left ? node->left : node->right;
    return canGet(next, !adaChooses, amount);              //@ only
  }
  bool left = canGet(node->left, !adaChooses, amount);
  bool right = canGet(node->right, !adaChooses, amount);
  return adaChooses ? left || right : left && right;       //@ choose
}

int coinsForAda(TreeNode* root) {
  set<int> amounts;
  collect(root, amounts);
  int best = *amounts.begin();
  for (int amount : amounts) {                             //@ amounts
    if (!canGet(root, true, amount)) break;                //@ stop
    best = amount;                                         //@ possible
  }
  return best;                                             //@ result
}
`,
      },
    },
    {
      id: 'larger-and-smaller-in-turn',
      name: 'Larger and smaller number in turn',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is asked once and compares two numbers at most. h is the number of levels: so many calls are open at the same time.',
      idea: [
        'Give each place a value: the coins Ada gets from there if both choose as well as they can. At an end the value stands there already.',
        'If both ways of a fork have their values, the choice is easy. Ada takes the **larger** one. Ben takes the smaller one, because he pays. The number that is taken is the value of the fork.',
        'So let a function ask both children first and then choose. On each level the other player is asked, so the function also gets who is to choose.',
      ],
      right: 'If the values below a fork are right, the player there gets exactly the better of them and nothing beyond it. At the ends the values are right. So they are right one level higher, then again one higher, up to the entrance.',
      use: 'The usual way, short and quick. Real games are judged like this too, only their tree is built while one walks through it.',
      views: { tree: { type: 'tree', label: 'the tree, below each node its value' } },
      *steps({ root: cells }) {
        const t = read(cells), { kids, isEnd, ada, faces } = t, value = {}, told = {}
        const again = (key) => (told[key] ? true : ((told[key] = true), false))
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: { cells: faces, notes: Object.fromEntries(Object.entries(value).filter(([i]) => !isEnd(Number(i))).map(([i, v]) => [i, num(v)])), tone: { kept: Object.keys(value).map(Number), ...tone } } })
        told.Ada = true
        yield draw('begin', 'The value of a place: the coins Ada gets from there if both choose as well as they can. We want to know the value of the entrance, where Ada begins.', { now: [0] })
        function* visit(i) {
          if (isEnd(i)) {
            value[i] = cells[i]
            yield draw('end', again('end') ? `An end again. Its value is ${num(cells[i])}.` : `An end with ${num(cells[i])}. Nobody has a choice any more, so this is its value.`, { now: [i] })
            return value[i]
          }
          const who = ada(i) ? 'Ada' : 'Ben', [l, r] = kids[i]
          if (r === undefined) {
            yield draw('only', `${who} has only one way on here. So this place is worth as much as the next one. Ask there, with ${ada(i) ? 'Ben' : 'Ada'} to choose.`, { now: [i] })
            value[i] = yield* visit(l)
            yield draw('only', `The next place is worth ${num(value[i])}, so this one is too.`, { now: [i], pair: [l] })
            return value[i]
          }
          yield draw('ask', again('ask') ? `Here ${who} chooses${again(who) ? '' : ', because the turn passes on with each level'}. Ask for the values of ${ada(i) ? 'her' : 'his'} two ways, the left one first.` : `${who} chooses here and has to know what both ways are worth. Ask on the left first, then on the right.`, { now: [i] })
          const left = yield* visit(l), right = yield* visit(r)
          value[i] = ada(i) ? Math.max(left, right) : Math.min(left, right)
          const same = left === right
          yield draw('choose', ada(i)
            ? `Ada can have ${num(left)} or ${num(right)}. ${same ? 'It makes no difference' : `The coins are for her, so she takes the larger number, ${num(value[i])}`}. That is the value here.`
            : `Ben can lead Ada to ${num(left)} or ${num(right)}. ${same ? 'It makes no difference' : `He has to pay, so he takes the smaller number, ${num(value[i])}`}. That is the value here.`, { now: [i], pair: [l, r] }, { left: num(left), right: num(right) })
          return value[i]
        }
        yield* visit(0)
        const way = bestWay(t, value)
        yield draw('begin', `The entrance is worth ${num(value[0])}, so return ${num(value[0])}. ${way.length > 1 ? 'Green is the way they go if both choose well.' : ''}`.trim(), { good: way })
        return value[0]
      },
      code: {
        python: `
def coins_for_ada(root):
    def value(node, ada_chooses):
        if not node.left and not node.right:
            return node.value                              #@ end
        if not node.left or not node.right:
            return value(node.left or node.right, not ada_chooses)   #@ only
        left = value(node.left, not ada_chooses)           #@ ask
        right = value(node.right, not ada_chooses)         #@ ask
        return max(left, right) if ada_chooses else min(left, right)   #@ choose

    return value(root, True)                               #@ begin
`,
        js: `
function coinsForAda(root) {
  function value(node, adaChooses) {
    if (!node.left && !node.right) return node.value;      //@ end
    if (!node.left || !node.right) {
      return value(node.left || node.right, !adaChooses);  //@ only
    }
    const left = value(node.left, !adaChooses);            //@ ask
    const right = value(node.right, !adaChooses);          //@ ask
    return adaChooses ? Math.max(left, right) : Math.min(left, right);   //@ choose
  }

  return value(root, true);                                //@ begin
}
`,
        java: `
class Solution {
  static int coinsForAda(TreeNode root) {
    return value(root, true);                              //@ begin
  }

  static int value(TreeNode node, boolean adaChooses) {
    if (node.left == null && node.right == null) return node.value;   //@ end
    if (node.left == null) return value(node.right, !adaChooses);   //@ only
    if (node.right == null) return value(node.left, !adaChooses);   //@ only
    int left = value(node.left, !adaChooses);              //@ ask
    int right = value(node.right, !adaChooses);            //@ ask
    return adaChooses ? Math.max(left, right) : Math.min(left, right);   //@ choose
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int value(TreeNode* node, bool adaChooses) {
  if (!node->left && !node->right) return node->value;     //@ end
  if (!node->left) return value(node->right, !adaChooses);   //@ only
  if (!node->right) return value(node->left, !adaChooses);   //@ only
  int left = value(node->left, !adaChooses);               //@ ask
  int right = value(node->right, !adaChooses);             //@ ask
  return adaChooses ? max(left, right) : min(left, right);   //@ choose
}

int coinsForAda(TreeNode* root) {
  return value(root, true);                                //@ begin
}
`,
      },
    },
    {
      id: 'hand-the-values-up',
      name: 'Hand the values up, without recursion',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk writes all nodes into a list, a second one goes back through it. The list needs room for all n nodes.',
      idea: [
        'Write the nodes into a list, level by level. Then a node always stands behind the one it hangs on. For each node also note the place of the one above it, and who chooses.',
        'Now go through the list from the back. When you come to a node, everything below it has been dealt with, so its value is final. Hand it to the node above.',
        'A fork keeps the best value that has arrived: the largest for Ada, the smallest for Ben. It starts with a number that every real one beats, below all others for Ada and above all others for Ben.',
      ],
      right: 'All nodes below a fork stand behind it in the list. So on the way from the back to the front both of its ways have handed in their values before the fork itself is read. It then holds the larger or the smaller of the two, just as in the recursion.',
      use: 'When a tree can be so deep that a recursion runs out of open calls. Here nothing is stacked, so the number of levels does not matter.',
      views: { tree: { type: 'tree', label: 'the tree, below each fork the best so far' }, list: { type: 'row', label: 'value, in the order of the list', index: false } },
      *steps({ root: cells }) {
        const t = read(cells), { kids, order, isEnd, ada, faces } = t, value = {}, done = []
        const above = {}
        for (const i of order) for (const k of kids[i]) above[k] = i
        for (const i of order) value[i] = isEnd(i) ? cells[i] : ada(i) ? -Infinity : Infinity
        const show = (v) => (v === Infinity ? '∞' : v === -Infinity ? '−∞' : num(v))
        const draw = (at, say, tone = {}, vars = {}) => {
          const all = { kept: [...done], ...tone }
          return { at, say, vars, tree: { cells: faces, notes: Object.fromEntries(order.filter((i) => !isEnd(i) && Number.isFinite(value[i])).map((i) => [i, num(value[i])])), tone: all }, list: { cells: order.map((i) => show(value[i])), tone: Object.fromEntries(Object.entries(all).map(([k, list]) => [k, list.map((i) => order.indexOf(i))])) } }
        }
        yield draw('collect', 'Write all nodes into a list, level by level. An end brings its coins along. For the forks no value is known yet.')
        if (order.length > 1) yield draw('collect', 'A fork of Ada starts with −∞, less than any number, a fork of Ben with ∞, more than any number. So the first value that arrives is always better.', { now: order.filter((i) => !isEnd(i)) })
        for (let k = order.length - 1; k > 0; k--) {
          const i = order[k], p = above[i], old = value[p], got = value[i], better = ada(p) ? got > old : got < old
          if (better) value[p] = got
          const first = !Number.isFinite(old), what = isEnd(i) ? `The end with ${num(got)}` : `This fork is finished and worth ${num(got)}. It`
          yield draw('hand', `${what} hands its value to the fork above, where ${ada(p) ? 'Ada' : 'Ben'} chooses. ${first ? `It is the first one there, so ${num(got)} is the best so far` : better ? `${num(got)} is ${ada(p) ? 'larger' : 'smaller'} than ${num(old)}, so it takes its place` : `${num(old)} stays, ${got === old ? 'the two are equal' : `because ${num(got)} is ${ada(p) ? 'smaller' : 'larger'}`}`}.`, { now: [i], pair: [p] })
          done.push(i)
        }
        const way = bestWay(t, value)
        yield draw('result', `${order.length > 1 ? 'Everything below the entrance has been handed up. It' : 'There is only this one end. It'} holds ${num(value[0])}, so return ${num(value[0])}.${way.length > 1 ? ' Green is the way they go if both choose well.' : ''}`, { good: way })
        return value[0]
      },
      code: {
        python: `
def coins_for_ada(root):
    nodes, above, ada = [root], [-1], [True]
    value = []
    for i, node in enumerate(nodes):                       #@ collect
        is_end = not node.left and not node.right
        start = float("-inf") if ada[i] else float("inf")
        value.append(node.value if is_end else start)      #@ collect
        for child in (node.left, node.right):
            if child:
                nodes.append(child)
                above.append(i)
                ada.append(not ada[i])
    for i in range(len(nodes) - 1, 0, -1):
        p = above[i]
        value[p] = max(value[p], value[i]) if ada[p] else min(value[p], value[i])   #@ hand
    return value[0]                                        #@ result
`,
        js: `
function coinsForAda(root) {
  const nodes = [root], above = [-1], ada = [true], value = [];
  for (let i = 0; i < nodes.length; i++) {                 //@ collect
    const node = nodes[i], isEnd = !node.left && !node.right;
    value.push(isEnd ? node.value : ada[i] ? -Infinity : Infinity);   //@ collect
    for (const child of [node.left, node.right]) {
      if (!child) continue;
      nodes.push(child);
      above.push(i);
      ada.push(!ada[i]);
    }
  }
  for (let i = nodes.length - 1; i > 0; i--) {
    const p = above[i];
    value[p] = ada[p] ? Math.max(value[p], value[i]) : Math.min(value[p], value[i]);   //@ hand
  }
  return value[0];                                         //@ result
}
`,
        java: `
import java.util.*;

class Solution {
  static int coinsForAda(TreeNode root) {
    List<TreeNode> nodes = new ArrayList<>(List.of(root));
    List<Integer> above = new ArrayList<>(List.of(-1)), value = new ArrayList<>();
    List<Boolean> ada = new ArrayList<>(List.of(true));
    for (int i = 0; i < nodes.size(); i++) {               //@ collect
      TreeNode node = nodes.get(i);
      boolean isEnd = node.left == null && node.right == null;
      int start = ada.get(i) ? Integer.MIN_VALUE : Integer.MAX_VALUE;
      value.add(isEnd ? node.value : start);               //@ collect
      for (TreeNode child : new TreeNode[] {node.left, node.right}) {
        if (child == null) continue;
        nodes.add(child);
        above.add(i);
        ada.add(!ada.get(i));
      }
    }
    for (int i = nodes.size() - 1; i > 0; i--) {
      int p = above.get(i), old = value.get(p), arrived = value.get(i);
      value.set(p, ada.get(p) ? Math.max(old, arrived) : Math.min(old, arrived));   //@ hand
    }
    return value.get(0);                                   //@ result
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int coinsForAda(TreeNode* root) {
  vector<TreeNode*> nodes = {root};
  vector<int> above = {-1}, value;
  vector<bool> ada = {true};
  for (int i = 0; i < (int)nodes.size(); i++) {            //@ collect
    TreeNode* node = nodes[i];
    bool isEnd = !node->left && !node->right, adaHere = ada[i];
    value.push_back(isEnd ? node->value : adaHere ? INT_MIN : INT_MAX);   //@ collect
    for (TreeNode* child : {node->left, node->right}) {
      if (!child) continue;
      nodes.push_back(child);
      above.push_back(i);
      ada.push_back(!adaHere);
    }
  }
  for (int i = nodes.size() - 1; i > 0; i--) {
    int p = above[i];
    value[p] = ada[p] ? max(value[p], value[i]) : min(value[p], value[i]);   //@ hand
  }
  return value[0];                                         //@ result
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns the largest number of all ends',
      js: `
function coinsForAda(root) {
  if (!root.left && !root.right) return root.value;
  return Math.max(...[root.left, root.right].filter(Boolean).map(coinsForAda));
}
`,
    },
    {
      name: 'Counts a missing way as 0 coins',
      js: `
function coinsForAda(root) {
  const value = (node, ada) => {
    if (!node) return 0;
    if (!node.left && !node.right) return node.value;
    const left = value(node.left, !ada), right = value(node.right, !ada);
    return ada ? Math.max(left, right) : Math.min(left, right);
  };
  return value(root, true);
}
`,
    },
    {
      name: 'Lets Ben choose at the first fork',
      js: `
function coinsForAda(root) {
  const value = (node, ada) => {
    if (!node.left && !node.right) return node.value;
    const all = [node.left, node.right].filter(Boolean).map((way) => value(way, !ada));
    return ada ? Math.max(...all) : Math.min(...all);
  };
  return value(root, false);
}
`,
    },
    {
      name: 'Each one walks towards the end they like best',
      js: `
function coinsForAda(root) {
  const best = (node, pick) => (!node.left && !node.right ? node.value : pick(...[node.left, node.right].filter(Boolean).map((way) => best(way, pick))));
  let node = root, pick = Math.max;
  while (node.left || node.right) {
    if (!node.left || !node.right) node = node.left || node.right;
    else node = best(node.left, pick) === best(node, pick) ? node.left : node.right;
    pick = pick === Math.max ? Math.min : Math.max;
  }
  return node.value;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting on the best end', text: 'The largest number in the tree is of no use if the way to it leads past a fork of Ben. He pays, so he will not go there.', wrong: 'Returns the largest number of all ends', shows: { root: [0, 0, 0, 1, 20, 4, 5] } },
    { title: 'Walking towards the best end', text: 'Whoever goes where the most coins lie forgets who chooses next. Judge a way by what is left of it after the other one has chosen.', wrong: 'Each one walks towards the end they like best', shows: { root: [0, -4, 0, null, null, -9, 2] } },
    { title: 'Taking a missing way for an end', text: 'If a fork has only one way on, there is no second number. A 0 in its place would be a way that Ben could choose, and it does not exist.', wrong: 'Counts a missing way as 0 coins', shows: { root: [0, 5, 0, null, null, 0, null, 3, 8] } },
    { title: 'Mixing up the turns', text: 'Ada chooses at the entrance and then on every second level. Hand the turn on in the call and do not read it off the height below: ends lie on different levels.', wrong: 'Lets Ben choose at the first fork', shows: { root: [0, 3, 8] } },
  ],
  questions: [
    { q: 'What is a game tree?', a: 'A drawing of all ways a game can go. Each node is a position, each line down is a move, and at each end stands the result. For most games nobody writes this tree down, a program makes the next positions when it needs them.' },
    { q: 'Do I always have to look at every end?', a: 'No. Say Ada is sure of 6 on the left. On the right Ben finds an end with 5. Then this side brings at most 5, and the rest of it can be skipped. This is known as alpha-beta pruning. In the worst case it saves nothing.' },
    { q: 'Can the way with the amounts be made faster?', a: 'Yes, with a binary search: ask for the amount in the middle first, then only one half is left. With 50,000 amounts 16 questions are enough. One walk with larger and smaller numbers is still quicker.' },
    { q: 'How do I find the way they go, and not only the number?', a: 'Keep the value of each node. Then start at the root and always step to the child that has the same value as the node you stand on.' },
    { q: 'What changes if a fork has more than two ways?', a: 'Hardly anything. Ada takes the largest of all numbers below, Ben the smallest. In the code a loop over the children takes the place of left and right.' },
    { q: 'And if Ben does not lose what Ada wins?', a: 'Then one number is not enough. Give each end two numbers, one for each player. At a fork the one who chooses takes the pair in which their own number is larger, and the whole pair moves up.' },
  ],
  related: ['best-move-in-noughts-and-crosses', 'take-from-either-end', 'depth-of-a-binary-tree', 'level-order-of-a-tree'],
}
