const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// Recipes as pairs: 0 is an ingredient, [a, b] a mixture.
const arm = (leaves, side = 1) => { let t = 0; for (let i = 1; i < leaves; i++) t = side ? [0, t] : [t, 0]; return t }
const even = (leaves) => (leaves < 2 ? 0 : [even(leaves >> 1), even(leaves - (leaves >> 1))])
// As many ingredients as fit into so many levels without needing more than so many bowls.
const bushy = (bowls, levels) => (bowls < 2 || levels < 1 ? 0 : [bushy(bowls - 1, levels - 1), bushy(bowls, levels - 1)])
const more = (t, levels) => { for (let i = 0; i < levels; i++) t = [t, 0]; return t }
// Such a recipe as a list, level by level, with the numbers mixed.
function listed(shape, r) {
  const out = [], open = [shape]
  let n = 0
  for (const t of open) { out.push(t === null ? null : n++); if (t !== null) open.push(...(t === 0 ? [null, null] : t)) }
  while (out.at(-1) === null) out.pop()
  const numbers = r.shuffle(range(1, n + 1))
  return out.map((k) => (k === null ? null : numbers[k]))
}
// Any shape for the mixtures, and ingredients in all free places.
function byChance(r, n) {
  const leaves = (n + 1) >> 1
  if (leaves < 2) return [1]
  const kids = kidsOf(r.tree(leaves - 1, 0, 0)), made = kids.map(() => [0, 0])
  kids.forEach((two, i) => two.forEach((k, side) => { if (k !== null) made[i][side] = made[k] }))
  return listed(made[0], r)
}
// The fewest bowls for each place of the list: the better one of the two orders.
function bowlsFor(cells, kids) {
  const need = cells.map(() => 1)
  for (let i = cells.length - 1; i >= 0; i--) if (cells[i] !== null && kids[i][0] !== null) { const [a, b] = kids[i].map((k) => need[k]); need[i] = Math.min(Math.max(a, b + 1), Math.max(b, a + 1)) }
  return need
}

export default {
  rank: 12021,
  title: 'Fewest registers for a formula',
  known: ['Sethi-Ullman algorithm', 'Ershov number', 'Strahler number'],
  also: ['register allocation for an expression tree', 'minimum number of registers', 'pebbling a tree'],
  level: 'hard',
  sections: ['stacks-and-queues', 'greedy'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'greedy', 'recursion', 'stack'],
  topics: ['trees', 'stacks'],
  about: 'Pour two bowls together and one is free again. Find an order for all steps of a recipe that needs the fewest bowls.',

  task: [
    'A recipe is a binary tree. A part without anything below it is an ingredient. Every other part is a mixture of exactly two parts, the ones below it. The n parts carry the numbers 1 to n in any order.',
    'Each step makes one part. An ingredient goes into an **empty bowl**. For a mixture both its parts have to be ready: one is poured into the bowl of the other, and the bowl that got empty can be used again. Every part that is ready keeps its bowl until it is mixed.',
    'Return the numbers of all parts in an order that gets by with **as few bowls as possible**. If several orders do, any of them is right.',
    'A processor works out a formula in the same way. Its registers are the bowls, and there are only a few of them.',
  ],
  call: {
    name: 'cook',
    takes: { recipe: { type: 'tree', label: 'Recipe, level by level', min: 1, max: 99999, least: 1, upTo: 99999, most: 17 } },
    gives: 'int[]',
    valid({ recipe }) {
      const values = recipe.filter((v) => v !== null), seen = new Set(values)
      if (seen.size !== values.length || values.some((v) => v > values.length)) return 'The parts need the numbers from 1 up to their count, each of them once.'
      return kidsOf(recipe).some(([a, b]) => (a === null) !== (b === null)) ? 'Every mixture needs exactly two parts.' : undefined
    },
  },
  same(got, want, { recipe }) {
    const kids = kidsOf(recipe), at = [], ready = recipe.map(() => false)
    let n = 0, used = 0, most = 0
    recipe.forEach((v, i) => { if (v !== null) { at[v] = i; n++ } })
    if (!Array.isArray(got) || got.length !== n) return false
    for (const v of got) {
      const i = at[v]
      if (i === undefined || ready[i]) return false
      ready[i] = true
      if (kids[i][0] === null) used++
      else if (ready[kids[i][0]] && ready[kids[i][1]]) used--
      else return false
      most = Math.max(most, used)
    }
    return most === bowlsFor(recipe, kids)[0]
  },
  examples: [
    { in: { recipe: [6, 2, 4, null, null, 9, 5, 1, 7, 3, 8] }, out: [1, 7, 9, 3, 8, 5, 4, 2, 6], why: '1 and 7 become 9, in one bowl. 3 and 8 need two more, which makes 3 in use. After 5 and 4 there is only one left, so there is room for 2. Whoever begins with 2 needs 4 bowls.' },
    { in: { recipe: [2, 7, 5, 4, 3, null, null, 1, 6] }, out: [1, 6, 4, 3, 7, 5, 2], why: 'One ingredient after the other is added to the same mixture. Two bowls are enough.' },
    { in: { recipe: [3, 1, 2] }, out: [1, 2, 3], why: 'Both ingredients need a bowl. 2, 1, 3 is right too.' },
  ],
  limits: [
    { is: '1 to 99,999 parts', so: 'There are far too many orders to try them. And counting the bowls for each part from scratch is too slow if the recipe is deep.' },
    { is: 'Up to 50,000 levels', so: 'So deep a recursion breaks off in most languages. Use a pile of your own.', met: ({ recipe }) => { const kids = kidsOf(recipe), deep = recipe.map(() => 1); let most = 1; kids.forEach((two, i) => two.forEach((k) => { if (k !== null) { deep[k] = deep[i] + 1; most = Math.max(most, deep[k]) } })); return most === 50000 } },
  ],
  hints: [
    'Take one mixture with its two sides. You do one side completely and then the other. How many bowls are in use while you work on the second one?',
    'Say one side needs 3 bowls and the other 2. Try both orders. And what if both need 3?',
    'So you need a number for each part before you can decide. Which parts have to have theirs first?',
  ],
  asks: {
    views: { recipe: { type: 'tree', label: 'the recipe' }, bowls: { type: 'row', label: 'bowls in use', index: false } },
    *steps({ recipe }) {
      const at = (v) => recipe.indexOf(v), kids = kidsOf(recipe)
      const draw = (say, now, used, done) => ({ say, recipe: { cells: recipe, kids, tone: { now: now.map(at), good: done.filter((v) => !now.includes(v)).map(at) } }, bowls: { cells: used, tone: { now: range(0, used.length).filter((i) => now.includes(used[i])) } } })
      yield draw('1, 7, 3, 8 and 2 are ingredients. The others are mixed from the two parts below them.', [], [], [])
      yield draw('1 and 7 go into two bowls.', [1, 7], [1, 7], [1, 7])
      yield draw('Mixed they are 9. That takes one bowl, and the other one is empty again.', [9], [9], [1, 7, 9])
      yield draw('3 and 8 need two bowls, and 9 keeps its own. So 3 are in use.', [3, 8], [9, 3, 8], [1, 7, 9, 3, 8])
      yield draw('5 is mixed, then 4. Only one bowl is in use.', [5, 4], [4], [1, 7, 9, 3, 8, 5, 4])
      yield draw('Now 2 comes in, and then 6 is ready. With 3 bowls in all it worked, and fewer are not enough.', [2, 6], [4, 2], [1, 7, 9, 3, 8, 5, 4, 2])
    },
  },
  hidden: [
    { name: 'Only an ingredient', in: { recipe: [1] }, breaks: 'Expecting a mixture at the top. Here the single ingredient is the whole recipe.' },
    { name: 'The long side is on the right', in: { recipe: [4, 7, 1, null, null, 2, 6, null, null, 5, 3] }, breaks: 'Always beginning on the left. Then 7, 2 and 5 wait in three bowls, and the fourth is for 3.', catches: ['Always the left side first', 'The side with the smaller need first', 'All ingredients first'] },
    { name: 'Two equal sides', in: { recipe: [7, 3, 5, 6, 1, 2, 4] }, breaks: 'Preparing all ingredients first. That takes 4 bowls, but 3 are enough.', catches: ['All ingredients first'] },
    { name: 'Long side and full side', in: { recipe: [9, 4, 12, 16, 1, 7, 3, 10, 2, null, null, 5, 14, 8, 17, 13, 6, null, null, null, null, null, null, null, null, null, null, 11, 15] }, breaks: 'Taking the longer side or the one with more ingredients first. It gets by with 2 bowls, and the other one needs 3.', catches: ['Adds one bowl for every mixture', 'Adds the needs of both sides', 'The side with the smaller need first'] },
    { name: 'Equally many ingredients', in: { recipe: [8, 15, 2, 6, 11, 4, 13, 1, 9, 12, 3, 10, 7, null, null, null, null, null, null, null, null, null, null, 14, 5] }, breaks: 'Going by the number of levels. The right side has more of them, but it needs fewer bowls.', catches: ['Adds one bowl for every mixture', 'The side with the smaller need first'] },
    { name: 'More ingredients, fewer bowls', size: 41, make: (r) => ({ recipe: listed([bushy(3, 4), more(even(8), 2)], r) }), breaks: 'Going by the number of ingredients. 11 are on the left and get by with 3 bowls, 10 are on the right and need 4.', catches: ['Adds the needs of both sides', 'Always the left side first'] },
    { name: 'Largest size, one after the other', size: 99999, make: (r, n) => ({ recipe: listed(arm((n + 1) >> 1), r) }), breaks: 'Counting the needs again for each mixture. Together that is more than a billion looks at parts.', catches: ['ask-anew', 'Always the left side first', 'All ingredients first'] },
    { name: 'Largest size, by chance', size: 99999, make: 'random', breaks: 'Going by the size or the depth of a side somewhere in the middle of a large recipe.', catches: ['Always the left side first', 'The side with the smaller need first', 'All ingredients first'] },
    { name: 'Largest size, all levels full', size: 99999, make: (r, n) => ({ recipe: listed(even((n + 1) >> 1), r) }), breaks: 'Beginning with the side that needs less. Then one bowl more is lost on every level.', catches: ['All ingredients first'] },
    { name: 'Largest size, long side and full side', size: 99999, make: (r, n) => { const leaves = (n + 1) >> 1, full = 2 ** (31 - Math.clz32(leaves >> 1)); return { recipe: listed([arm(leaves - full, 0), even(full)], r) } }, breaks: 'Letting the longer and larger side go first. It needs 2 bowls, the other one 15.', catches: ['ask-anew', 'Adds one bowl for every mixture', 'Adds the needs of both sides', 'Always the left side first'] },
  ],
  random: (r, n = 2 * r.int(1, 7) - 1) => ({ recipe: byChance(r, n) }),
  worst: (n) => ({ recipe: listed(arm((n + 1) >> 1), { shuffle: (list) => list }) }),

  approaches: [
    {
      id: 'ask-anew',
      name: 'Ask both sides anew at every mixture',
      time: 'O(n·h)', space: 'O(n)',
      growth: false,
      cost: 'h is the number of levels. Each part is looked at once for every mixture above it. In a recipe with 50,000 levels that makes more than a billion looks.',
      idea: [
        'While you work on one side of a mixture, the other side has either not begun or it is ready and keeps exactly one bowl. So if the sides need a and b bowls and you begin with a, you need the larger one of a and b + 1. **Begin with the needier side**, then the extra bowl does not hurt. Only if both need the same number, you need one more.',
        'The order is easiest to write from back to front. The last step is the whole recipe. Just before it comes the second side, and before that the first one. So take a part from a pile, write it down, and put its first side on the pile, then the second side on top.',
        'To know which side is needier, go through each of them from below and count.',
      ],
      right: 'Begin with the needier side: it takes a bowls, and later the other takes b + 1, which is at most a if b is smaller. Fewer than a is impossible. If both need a, then each side has a moment when it alone fills a bowls. Take the later one of these two moments. The other side has begun by then and is not mixed in yet, so it holds at least one bowl, and a + 1 are in use. That is true even if you jump from one side to the other.',
      use: 'For a few parts, or to see the rule before you think about speed.',
      views: { recipe: { type: 'tree', label: 'below: bowls it needs' }, order: { type: 'row', label: 'order, written from the back', index: false } },
      *steps({ recipe }) {
        const kids = kidsOf(recipe), need = bowlsFor(recipe, kids), order = [], pile = [0], done = []
        const n = recipe.filter((v) => v !== null).length
        const draw = (at, say, tone, notes = {}) => ({ at, say, vars: {}, recipe: { cells: recipe, kids, tone, notes }, order: { cells: [...Array(n - order.length).fill(''), ...order], tone: order.length ? { now: [n - order.length] } : {} } })
        while (pile.length) {
          const i = pile.pop(), [l, r] = kids[i]
          order.unshift(recipe[i])
          if (l === null) { yield draw('take', `${recipe[i]} is an ingredient. It goes in front of the others.`, { now: [i], kept: [...done] }); done.push(i); continue }
          const [first, second] = need[l] >= need[r] ? [l, r] : [r, l]
          yield draw(['take', 'ask', 'count', 'pile'], `${recipe[i]} goes in front. ${recipe[l]} needs ${need[l]}, ${recipe[r]} needs ${need[r]}. ${need[l] === need[r] ? `That is equal, so any order is fine. Take ${recipe[first]} first.` : `So ${recipe[first]} is first.`}`, { now: [i], good: [first], pair: [second], kept: [...done] }, { [l]: `${need[l]}`, [r]: `${need[r]}` })
          done.push(i)
          pile.push(first, second)
        }
        yield draw('end', `The list is full. Read from the front it gets by with ${need[0]} ${need[0] === 1 ? 'bowl' : 'bowls'}.`, { good: range(0, recipe.length).filter((i) => recipe[i] !== null) })
        return order
      },
      code: {
        python: `
def cook(recipe):
    def need(top):
        parts, bowls = [top], {}
        for part in parts:
            if part.left:
                parts += [part.left, part.right]
        for part in reversed(parts):
            bowls[part.value] = 1                            #@ count
            if part.left:
                a, b = bowls[part.left.value], bowls[part.right.value]
                bowls[part.value] = a + 1 if a == b else max(a, b)
        return bowls[top.value]

    order, pile = [], [recipe]
    while pile:
        part = pile.pop()                                    #@ take
        order.append(part.value)                             #@ take
        if part.left:
            first, second = part.left, part.right
            if need(first) < need(second):                   #@ ask
                first, second = second, first
            pile += [first, second]                          #@ pile
    order.reverse()
    return order                                             #@ end
`,
        js: `
function cook(recipe) {
  function need(top) {
    const parts = [top], bowls = new Map();
    for (const part of parts) {
      if (part.left) parts.push(part.left, part.right);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const part = parts[i];
      bowls.set(part, 1);                                    //@ count
      if (!part.left) continue;
      const a = bowls.get(part.left), b = bowls.get(part.right);
      bowls.set(part, a === b ? a + 1 : Math.max(a, b));
    }
    return bowls.get(top);
  }
  const order = [], pile = [recipe];
  while (pile.length > 0) {
    const part = pile.pop();                                 //@ take
    order.push(part.value);                                  //@ take
    if (!part.left) continue;
    let first = part.left, second = part.right;
    if (need(first) < need(second)) [first, second] = [second, first]; //@ ask
    pile.push(first, second);                                //@ pile
  }
  return order.reverse();                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int need(TreeNode top) {
    List<TreeNode> parts = new ArrayList<>(List.of(top));
    for (int i = 0; i < parts.size(); i++) {
      TreeNode part = parts.get(i);
      if (part.left != null) {
        parts.add(part.left);
        parts.add(part.right);
      }
    }
    Map<TreeNode, Integer> bowls = new HashMap<>();
    for (int i = parts.size() - 1; i >= 0; i--) {
      TreeNode part = parts.get(i);
      bowls.put(part, 1);                                    //@ count
      if (part.left == null) continue;
      int a = bowls.get(part.left), b = bowls.get(part.right);
      bowls.put(part, a == b ? a + 1 : Math.max(a, b));
    }
    return bowls.get(top);
  }

  static int[] cook(TreeNode recipe) {
    List<Integer> order = new ArrayList<>();
    Deque<TreeNode> pile = new ArrayDeque<>(List.of(recipe));
    while (!pile.isEmpty()) {
      TreeNode part = pile.pop();                            //@ take
      order.add(part.value);                                 //@ take
      if (part.left == null) continue;
      boolean turned = need(part.left) < need(part.right);   //@ ask
      pile.push(turned ? part.right : part.left);            //@ pile
      pile.push(turned ? part.left : part.right);            //@ pile
    }
    Collections.reverse(order);
    return order.stream().mapToInt(Integer::intValue).toArray(); //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int need(TreeNode* top) {
  vector<TreeNode*> parts = {top};
  vector<int> left;  // where the left one of its two parts is listed, or 0
  for (size_t i = 0; i < parts.size(); i++) {
    TreeNode* part = parts[i];
    left.push_back(part->left ? parts.size() : 0);
    if (part->left) {
      parts.push_back(part->left);
      parts.push_back(part->right);
    }
  }
  vector<int> bowls(parts.size());
  for (int i = (int)parts.size() - 1; i >= 0; i--) {
    bowls[i] = 1;                                            //@ count
    if (!left[i]) continue;
    int a = bowls[left[i]], b = bowls[left[i] + 1];
    bowls[i] = a == b ? a + 1 : max(a, b);
  }
  return bowls[0];
}

vector<int> cook(TreeNode* recipe) {
  vector<int> order;
  vector<TreeNode*> pile = {recipe};
  while (!pile.empty()) {
    TreeNode* part = pile.back();                            //@ take
    pile.pop_back();                                         //@ take
    order.push_back(part->value);                            //@ take
    if (!part->left) continue;
    TreeNode *first = part->left, *second = part->right;
    if (need(first) < need(second)) swap(first, second);     //@ ask
    pile.push_back(first);                                   //@ pile
    pile.push_back(second);                                  //@ pile
  }
  reverse(order.begin(), order.end());
  return order;                                              //@ end
}
`,
      },
    },
    {
      id: 'count-once',
      name: 'Count once from below, then write the order',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each part is listed once, counted once and written down once. The list, the numbers and the pile hold at most n entries each.',
      idea: [
        'The number of a mixture depends only on the two numbers right below it. So go through all parts once, from below to the top, and keep what each of them needs.',
        'List the parts from the top, always a part before the two that it is made of. Read backwards, this list gives you every part after the two below it. An ingredient needs 1. **Two different needs: take the larger one. Two equal needs: one more.**',
        'Then write the order from back to front as before. Which side is first can now be looked up.',
      ],
      right: 'When a mixture gets its number, both parts below it have theirs already, because they come later in the list. So each number is the one that the first way would find, with the same rule and the same proof. The pile hands out a mixture before the two below it, and the second side completely before the first one. So read from the front, the first side is ready before the second begins, and the mixture comes after both.',
      use: 'Whenever a tree asks the same question at every node and the answer can be built from the answers below. This is how a compiler decides which half of a formula it works out first.',
      views: { recipe: { type: 'tree', label: 'below: bowls it needs' }, order: { type: 'row', label: 'order, written from the back', index: false } },
      *steps({ recipe }) {
        const kids = kidsOf(recipe), need = bowlsFor(recipe, kids), order = [], pile = [0], done = [], notes = {}
        const all = range(0, recipe.length).filter((i) => recipe[i] !== null), leaves = all.filter((i) => kids[i][0] === null)
        const draw = (at, say, tone) => ({ at, say, vars: {}, recipe: { cells: recipe, kids, tone, notes: { ...notes } }, order: { cells: [...Array(all.length - order.length).fill(''), ...order], tone: order.length ? { now: [all.length - order.length] } : {} } })
        for (const i of leaves) notes[i] = '1'
        yield draw(['list', 'leaf'], 'List all parts and go through them from below. Every ingredient needs one bowl.', { now: leaves })
        for (const i of [...all].reverse()) {
          if (kids[i][0] === null) continue
          const [l, r] = kids[i]
          notes[i] = `${need[i]}`
          yield draw(need[l] === need[r] ? 'equal' : 'larger', `${recipe[l]} needs ${need[l]}, ${recipe[r]} needs ${need[r]}. ${need[l] === need[r] ? `That is equal, so ${recipe[i]} needs one more: ${need[i]}.` : `The larger one is enough, so ${recipe[i]} needs ${need[i]}.`}`, { now: [i], pair: [l, r] })
        }
        while (pile.length) {
          const i = pile.pop(), [l, r] = kids[i]
          order.unshift(recipe[i])
          if (l === null) { yield draw('take', `${recipe[i]} goes in front.`, { now: [i], kept: [...done] }); done.push(i); continue }
          const turned = need[l] < need[r], [first, second] = turned ? [r, l] : [l, r]
          yield draw(['take', 'look', ...(turned ? ['swap'] : []), 'pile'], `${recipe[i]} goes in front. Then comes ${recipe[second]}, and before that ${recipe[first]}, which needs ${need[l] === need[r] ? 'just as many' : 'more'}.`, { now: [i], good: [first], pair: [second], kept: [...done] })
          done.push(i)
          pile.push(first, second)
        }
        yield draw('end', `The order is complete. It gets by with ${need[0]} ${need[0] === 1 ? 'bowl' : 'bowls'}.`, { good: all })
        return order
      },
      code: {
        python: `
def cook(recipe):
    parts, bowls = [recipe], {}
    for part in parts:
        if part.left:
            parts += [part.left, part.right]                 #@ list
    for part in reversed(parts):
        if not part.left:
            bowls[part] = 1                                  #@ leaf
            continue
        a, b = bowls[part.left], bowls[part.right]
        if a == b:
            bowls[part] = a + 1                              #@ equal
        else:
            bowls[part] = max(a, b)                          #@ larger

    order, pile = [], [recipe]
    while pile:
        part = pile.pop()                                    #@ take
        order.append(part.value)                             #@ take
        if part.left:
            first, second = part.left, part.right
            if bowls[first] < bowls[second]:                 #@ look
                first, second = second, first                #@ swap
            pile += [first, second]                          #@ pile
    order.reverse()
    return order                                             #@ end
`,
        js: `
function cook(recipe) {
  const parts = [recipe], bowls = new Map();
  for (const part of parts) {
    if (part.left) parts.push(part.left, part.right);        //@ list
  }
  for (const part of [...parts].reverse()) {
    if (!part.left) {
      bowls.set(part, 1);                                    //@ leaf
      continue;
    }
    const a = bowls.get(part.left), b = bowls.get(part.right);
    if (a === b) {
      bowls.set(part, a + 1);                                //@ equal
    } else {
      bowls.set(part, Math.max(a, b));                       //@ larger
    }
  }
  const order = [], pile = [recipe];
  while (pile.length > 0) {
    const part = pile.pop();                                 //@ take
    order.push(part.value);                                  //@ take
    if (!part.left) continue;
    let first = part.left, second = part.right;
    if (bowls.get(first) < bowls.get(second)) {              //@ look
      [first, second] = [second, first];                     //@ swap
    }
    pile.push(first, second);                                //@ pile
  }
  return order.reverse();                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cook(TreeNode recipe) {
    List<TreeNode> parts = new ArrayList<>(List.of(recipe));
    for (int i = 0; i < parts.size(); i++) {
      TreeNode part = parts.get(i);
      if (part.left != null) {
        parts.add(part.left);                                //@ list
        parts.add(part.right);                               //@ list
      }
    }
    int n = parts.size();
    int[] bowls = new int[n + 1], order = new int[n];
    for (int i = n - 1; i >= 0; i--) {
      TreeNode part = parts.get(i);
      if (part.left == null) {
        bowls[part.value] = 1;                               //@ leaf
        continue;
      }
      int a = bowls[part.left.value], b = bowls[part.right.value];
      if (a == b) {
        bowls[part.value] = a + 1;                           //@ equal
      } else {
        bowls[part.value] = Math.max(a, b);                  //@ larger
      }
    }
    Deque<TreeNode> pile = new ArrayDeque<>(List.of(recipe));
    for (int i = n - 1; i >= 0; i--) {
      TreeNode part = pile.pop();                            //@ take
      order[i] = part.value;                                 //@ take
      if (part.left == null) continue;
      TreeNode first = part.left, second = part.right;
      if (bowls[first.value] < bowls[second.value]) {        //@ look
        first = part.right;                                  //@ swap
        second = part.left;                                  //@ swap
      }
      pile.push(first);                                      //@ pile
      pile.push(second);                                     //@ pile
    }
    return order;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cook(TreeNode* recipe) {
  vector<TreeNode*> parts = {recipe};
  for (size_t i = 0; i < parts.size(); i++) {
    TreeNode* part = parts[i];
    if (part->left) {
      parts.push_back(part->left);                           //@ list
      parts.push_back(part->right);                          //@ list
    }
  }
  int n = parts.size();
  vector<int> bowls(n + 1), order(n);
  for (int i = n - 1; i >= 0; i--) {
    TreeNode* part = parts[i];
    if (!part->left) {
      bowls[part->value] = 1;                                //@ leaf
      continue;
    }
    int a = bowls[part->left->value], b = bowls[part->right->value];
    if (a == b) {
      bowls[part->value] = a + 1;                            //@ equal
    } else {
      bowls[part->value] = max(a, b);                        //@ larger
    }
  }
  vector<TreeNode*> pile = {recipe};
  for (int i = n - 1; i >= 0; i--) {
    TreeNode* part = pile.back();                            //@ take
    pile.pop_back();                                         //@ take
    order[i] = part->value;                                  //@ take
    if (!part->left) continue;
    TreeNode *first = part->left, *second = part->right;
    if (bowls[first->value] < bowls[second->value]) {        //@ look
      swap(first, second);                                   //@ swap
    }
    pile.push_back(first);                                   //@ pile
    pile.push_back(second);                                  //@ pile
  }
  return order;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always the left side first',
      js: `
function cook(recipe) {
  const order = [], pile = [recipe];
  while (pile.length > 0) {
    const part = pile.pop();
    order.push(part.value);
    if (part.left) pile.push(part.left, part.right);
  }
  return order.reverse();
}
`,
    },
    {
      name: 'The side with the smaller need first',
      js: `
function cook(recipe) {
  const parts = [recipe], bowls = new Map();
  for (const part of parts) if (part.left) parts.push(part.left, part.right);
  for (const part of [...parts].reverse()) {
    if (!part.left) { bowls.set(part, 1); continue; }
    const a = bowls.get(part.left), b = bowls.get(part.right);
    bowls.set(part, a === b ? a + 1 : Math.max(a, b));
  }
  const order = [], pile = [recipe];
  while (pile.length > 0) {
    const part = pile.pop();
    order.push(part.value);
    if (!part.left) continue;
    if (bowls.get(part.left) <= bowls.get(part.right)) pile.push(part.left, part.right);
    else pile.push(part.right, part.left);
  }
  return order.reverse();
}
`,
    },
    {
      name: 'Adds one bowl for every mixture',
      js: `
function cook(recipe) {
  const parts = [recipe], bowls = new Map();
  for (const part of parts) if (part.left) parts.push(part.left, part.right);
  for (const part of [...parts].reverse()) {
    bowls.set(part, part.left ? 1 + Math.max(bowls.get(part.left), bowls.get(part.right)) : 1);
  }
  const order = [], pile = [recipe];
  while (pile.length > 0) {
    const part = pile.pop();
    order.push(part.value);
    if (!part.left) continue;
    if (bowls.get(part.left) >= bowls.get(part.right)) pile.push(part.left, part.right);
    else pile.push(part.right, part.left);
  }
  return order.reverse();
}
`,
    },
    {
      name: 'Adds the needs of both sides',
      js: `
function cook(recipe) {
  const parts = [recipe], bowls = new Map();
  for (const part of parts) if (part.left) parts.push(part.left, part.right);
  for (const part of [...parts].reverse()) {
    bowls.set(part, part.left ? bowls.get(part.left) + bowls.get(part.right) : 1);
  }
  const order = [], pile = [recipe];
  while (pile.length > 0) {
    const part = pile.pop();
    order.push(part.value);
    if (!part.left) continue;
    if (bowls.get(part.left) >= bowls.get(part.right)) pile.push(part.left, part.right);
    else pile.push(part.right, part.left);
  }
  return order.reverse();
}
`,
    },
    {
      name: 'All ingredients first',
      js: `
function cook(recipe) {
  const parts = [recipe];
  for (const part of parts) if (part.left) parts.push(part.left, part.right);
  parts.reverse();
  return [...parts.filter((part) => !part.left), ...parts.filter((part) => part.left)].map((part) => part.value);
}
`,
    },
  ],
  mistakes: [
    { title: 'Always from left to right', text: 'An ingredient on the left is prepared first and then blocks a bowl during the whole work on the right side. Later it would have cost nothing.', wrong: 'Always the left side first', shows: { recipe: [3, 5, 1, null, null, 2, 4] } },
    { title: 'Each level counts one bowl', text: 'Only two sides with equal needs cost one more. A long row in which one ingredient after the other is added needs 2 bowls, however long it is.', wrong: 'Adds one bowl for every mixture', shows: { recipe: [4, 8, 1, 13, 6, 10, 3, 9, 15, 2, 11, 7, 14, null, null, null, null, null, null, null, null, null, null, 5, 12] } },
    { title: 'Taking the larger side first', text: 'Many ingredients do not have to mean many bowls. What counts is how many have to be in use at the same time.', wrong: 'Adds the needs of both sides', shows: { recipe: [1, 2, 3, 4, 5, 6, 7, 8, 9, null, null, 10, 11, 12, 13, 14, 15, null, null, null, null, null, null, null, null, null, null, 16, 17] } },
    { title: 'Getting the small things out of the way', text: 'It feels right to do the side with little work first. But its result keeps a bowl while the large side needs all it can get.', wrong: 'The side with the smaller need first', shows: { recipe: [5, 1, 3, 2, 4] } },
  ],
  questions: [
    { q: 'How many bowls can a recipe need at most?', a: 'A need of k takes at least 2 to the power of k − 1 ingredients, because each step up needs two equal sides. So even the largest recipe here, with 50,000 ingredients, gets by with 16 bowls.' },
    { q: 'Could it help to go back and forth between the two sides?', a: 'No. As soon as both sides have begun, each of them holds at least one bowl. Doing one side completely leaves just one bowl in use, and it cannot be less.' },
    { q: 'Can it be done in one single walk?', a: 'Yes. Let each part hand up its need and its finished order as a chain of steps. At a mixture hang the chain of the second side behind the one of the first and add the mixture itself. Joining two chains takes one step.' },
    { q: 'What do rivers have to do with it?', a: 'The same number tells how large a river is. A stream from a source has the order 1. Where two of the same order meet, the order goes up by one, and a smaller stream that flows in changes nothing.' },
  ],
  related: ['formula-tree-whose-numbers-change', 'turn-a-formula-into-postfix', 'work-out-a-postfix-row'],
}
