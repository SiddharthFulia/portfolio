// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// Every piece has the same number: a line to the right, and from each of its pieces a long line to the left. Any two of them are the same for hundreds of pieces.
function comb(n) {
  const lines = Math.ceil(n / 485), cells = [7], left = Array.from({ length: lines }, (_, k) => Math.floor((n - lines + k) / lines))
  let level = [{ k: 0, top: true }]
  while (level.length) {
    const next = []
    for (const { k, top } of level) {
      const down = left[k] > 0, on = top && k + 1 < lines
      if (down) { left[k]--; next.push({ k }) }
      if (on) next.push({ k: k + 1, top })
      cells.push(down ? 7 : null, on ? 7 : null)
    }
    level = next
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
const parts = (n) => `${n} ${n === 1 ? 'part' : 'parts'}`

// A plan as a drawing: the pieces of each part, and its text such as 40(20,30).
function plan(cells) {
  const kids = kidsOf(cells)
  const all = (i) => (i === null ? [] : [i, ...all(kids[i][0]), ...all(kids[i][1])])
  const text = (i) => { if (i === null) return ''; const below = `${text(kids[i][0])},${text(kids[i][1])}`; return below === ',' ? `${cells[i]}` : `${cells[i]}(${below})` }
  const order = all(0), texts = order.map(text)
  return { kids, all, text, order, twice: order.filter((_, a) => texts.some((t, b) => a !== b && t === texts[a])) }
}

export default {
  rank: 481,
  title: 'Parts of a tree that occur twice',
  known: ['hash consing'],
  also: ['find duplicate subtrees', 'equal subtrees', 'repeated parts of a tree'],
  level: 'medium',
  sections: ['hashing', 'tree-techniques'],
  tags: ['tree', 'hash map', 'depth-first search', 'recursion'],
  topics: ['trees', 'hash-tables'],
  about: 'The plan of a cupboard is a tree of parts. Which parts are needed more than once and can be made in advance?',

  task: [
    'The plan of a cupboard is a binary tree. Each node is a piece of wood, its value is the type of the piece. To each piece at most two others are screwed, one on its left side and one on its right side. A **part** is a piece together with everything that is screwed on below it.',
    'Two parts are the same if they look alike all over: the same type at the top, the same part on the left and the same part on the right. The workshop wants to make those parts in advance that occur at least twice in the plan.',
    'Return for each kind of such parts the type of its top piece, once for each kind and in any order. Two different kinds can have the same type at the top, then it stands there twice. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'partsInAdvance',
    takes: { root: { type: 'tree', label: 'Pieces, level by level', min: 1, max: 1000, least: 1, upTo: 5000, most: 9 } },
    gives: 'int[]',
  },
  same: 'any order',
  examples: [
    { in: { root: [70, 40, 70, 20, 30, 40, 20, null, null, null, null, 20, 30] }, out: [20, 30, 40], why: 'The 40 with 20 and 30 on it occurs twice, 30 alone twice and 20 alone three times. The two 70 are different parts.' },
    { in: { root: [10, 40, 40, 20, 30, 30, 20] }, out: [20, 30], why: 'The two parts with 40 at the top are mirrored: 20 is on the left once and on the right once. So they are not the same.' },
    { in: { root: [8, 8, null, 8] }, out: [], why: 'All three pieces have type 8, but the parts have 3, 2 and 1 pieces.' },
  ],
  limits: [
    { is: '1 to 5,000 pieces', so: 'That makes over 12 million pairs of parts. Comparing each pair piece by piece takes far too long.' },
    { is: 'At most 500 levels', so: 'A recursion has at most 500 open calls. But the text of a part can get long, and each level copies it once more.', met: ({ root }) => levels(root) === 500 },
    { is: 'Types from 1 to 1,000', so: 'Many pieces have the same type. The type alone does not tell whether two parts are the same.' },
  ],
  hints: [
    'First think about two given parts: how do you find out whether they are the same? And how do you make sure that a kind is reported only once?',
    'Instead of comparing each part with every other one, you could write it down in a way that same parts look the same. What helps you to find a text again quickly?',
    'If you know for both sides of a piece which kind of part is there, do you still have to look inside of these sides?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the plan' }, found: { type: 'row', label: 'worth making in advance', index: false } },
    *steps({ root: cells }) {
      const draw = (say, tone, found) => ({ say, tree: { cells, tone }, found: { cells: found } })
      yield draw('The plan of a cupboard. Which parts occur in it at least twice?', {}, [])
      yield draw('20 with nothing below it is a part of its own. It occurs three times, and that is reported once.', { good: [3, 6, 11] }, [20])
      yield draw('The 30 alone occurs twice.', { good: [4, 12] }, [20, 30])
      yield draw('This 40 has a 20 on the left and a 30 on the right. Exactly the same part is there a second time.', { good: [1, 3, 4, 5, 11, 12] }, [20, 30, 40])
      yield draw('Two parts have a 70 at the top. But one has a 70 on its right and the other a 20: not the same.', { bad: [0, 2] }, [20, 30, 40])
      yield draw('So the workshop makes 20, 30 and the 40 with both on it.', { good: [1, 3, 4, 5, 11, 12, 6] }, [20, 30, 40])
    },
  },
  hidden: [
    { name: 'One piece', in: { root: [5] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two equal pieces', in: { root: [3, 6, 6] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All pieces different', in: { root: [1, 2, 3, 4, 5, 6] }, breaks: 'Code that only compares the shape: all leaves look the same as long as nobody reads their numbers.' },
    { name: 'Both halves the same', in: { root: [7, 3, 3, 1, 1, 1, 1] }, breaks: 'Code that reports a part each time it comes again.', catches: ['Reports a part each time it comes again'] },
    { name: 'The same pieces on other sides', in: { root: [1, 2, 2, 3, null, null, 3] }, breaks: 'Code that leaves empty sides out of the text.', catches: ['Counts only the types of the pieces', 'Leaves empty sides out of the text', 'Takes mirrored parts for the same'] },
    { name: 'The same pieces in another shape', in: { root: [1, 2, 2, 3, null, 3, 4, 4] }, breaks: 'Code that counts only the types of the pieces.', catches: ['Counts only the types of the pieces', 'Leaves empty sides out of the text'] },
    { name: 'Two kinds with the same type at the top', in: { root: [9, 5, 7, 1, 5, 5, null, null, null, null, null, 1, 5] }, breaks: 'Code that counts only the types of the pieces.', catches: ['Counts only the types of the pieces'] },
    { name: 'A mirrored part and a repeated one', in: { root: [6, 2, 2, 1, 3, 3, 1] }, breaks: 'Code that takes mirrored parts for the same.', catches: ['Counts only the types of the pieces', 'Takes mirrored parts for the same'] },
    { name: 'Smallest and largest type', in: { root: [1000, 1, 1, 1000, null, 1000] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: '500 levels, all of one type', in: { root: [7, ...Array.from({ length: 499 }, (_, i) => (i ? [null, 7] : [7])).flat()] }, breaks: 'Code that counts only the types of the pieces.', catches: ['Counts only the types of the pieces'] },
    { name: 'Random, size 5,000', size: 5000, make: 'random', breaks: 'Code that leaves empty sides out of the text, or that takes mirrored parts for the same.', catches: ['Counts only the types of the pieces', 'Reports a part each time it comes again', 'Leaves empty sides out of the text', 'Takes mirrored parts for the same'], near: ['compare-with-earlier: js'] },
    { name: 'Hardest, size 5,000', size: 5000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare each part with all earlier ones” runs out of time here.', catches: ['compare-with-earlier', 'Counts only the types of the pieces', 'Reports a part each time it comes again'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ root: r.tree(n, 1, n > 9 ? 5 : 2) }),
  worst: (n) => ({ root: comb(n) }),

  approaches: [
    {
      id: 'compare-with-earlier',
      name: 'Compare each part with all earlier ones',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are about n²/2 pairs of parts. If many pieces have the same type, comparing one pair can go through n pieces.',
      idea: [
        'Two parts are the same if their top pieces have the same type and both sides are the same. That is a short recursion, two empty sides are the same as well.',
        'Put all pieces into a list. For each one count how many of the earlier ones are the top of the same part. If it is exactly one, this is the second time, and the kind is reported. With none it is new, with two or more it was reported before.',
      ],
      right: 'A kind that occurs twice or more has exactly one second occurrence in the list. So it is reported once, and a kind that occurs only once never is. The comparison looks at all pieces of both parts, so nothing different can slip through.',
      use: 'For small trees, or to check a quicker solution against it. With many equal pieces it gets slow very soon.',
      views: { tree: { type: 'tree', label: 'the plan, green: the same as before' }, found: { type: 'row', label: 'to make in advance', index: false } },
      *steps({ root: cells }) {
        const p = plan(cells), found = [], done = []
        let pairs = 0
        yield { at: 'list', say: `Put all ${p.order.length} pieces into a list, from the top down: ${p.order.map((i) => cells[i]).join(', ')}. Each is the top of one part.`, vars: { pairs }, tree: { cells }, found: { cells: found } }
        for (const i of p.order) {
          const same = done.filter((j) => p.text(j) === p.text(i)), alike = done.filter((j) => cells[j] === cells[i] && !same.includes(j))
          pairs += done.length
          if (same.length === 1) found.push(cells[i])
          const say = !done.length ? `${cells[i]} at the top is the first part, so there is nothing to compare it with.`
            : same.length === 1 ? `This ${cells[i]}${p.all(i).length > 1 ? ' with all that is on it' : ' alone'} is there already. The second time, so report ${cells[i]}.`
              : same.length ? `This ${cells[i]}${p.all(i).length > 1 ? ' with all that is on it' : ' alone'} again, for the ${same.length + 1}${same.length === 2 ? 'rd' : 'th'} time. It was reported before.`
                : alike.length ? `Below this ${cells[i]} it looks different from the ${cells[i]} before. A new kind.` : `No earlier part begins with ${cells[i]}: a new kind.`
          yield { at: !done.length ? 'each' : same.length === 1 ? ['compare', 'report'] : 'compare', say, vars: { pairs }, tree: { cells, tone: { kept: done, ...(same.length ? { good: same.flatMap(p.all) } : { bad: alike }), now: p.all(i) } }, found: { cells: [...found], tone: same.length === 1 ? { good: [found.length - 1] } : {} } }
          done.push(i)
        }
        yield { at: 'end', say: `${parts(done.length)} and ${pairs} ${pairs === 1 ? 'pair' : 'pairs'} compared. ${found.length ? `To be made in advance: ${found.join(', ')}.` : 'No part occurs twice.'}`, vars: { pairs }, tree: { cells, tone: { good: p.twice } }, found: { cells: [...found], tone: { good: found.map((_, k) => k) } } }
        return found
      },
      code: {
        python: `
def same(a, b):
    if not a or not b:
        return a is b
    return a.value == b.value and same(a.left, b.left) and same(a.right, b.right)

def parts_in_advance(root):
    pieces = []

    def collect(node):
        if node:
            pieces.append(node)                             #@ list
            collect(node.left)
            collect(node.right)

    collect(root)
    found = []
    for i, piece in enumerate(pieces):
        earlier = 0                                         #@ each
        for j in range(i):                                  #@ each
            if same(pieces[j], piece):                      #@ compare
                earlier += 1
        if earlier == 1:
            found.append(piece.value)                       #@ report
    return found                                            #@ end
`,
        js: `
function same(a, b) {
  if (!a || !b) return a === b;
  return a.value === b.value && same(a.left, b.left) && same(a.right, b.right);
}

function partsInAdvance(root) {
  const pieces = [];
  function collect(node) {
    if (!node) return;
    pieces.push(node);                                      //@ list
    collect(node.left);
    collect(node.right);
  }
  collect(root);
  const found = [];
  for (let i = 0; i < pieces.length; i++) {
    let earlier = 0;                                        //@ each
    for (let j = 0; j < i; j++) {                           //@ each
      if (same(pieces[j], pieces[i])) earlier++;            //@ compare
    }
    if (earlier === 1) found.push(pieces[i].value);         //@ report
  }
  return found;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean same(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b;
    return a.value == b.value && same(a.left, b.left) && same(a.right, b.right);
  }

  static void collect(TreeNode node, List<TreeNode> pieces) {
    if (node == null) return;
    pieces.add(node);                                       //@ list
    collect(node.left, pieces);
    collect(node.right, pieces);
  }

  static List<Integer> partsInAdvance(TreeNode root) {
    List<TreeNode> pieces = new ArrayList<>();
    collect(root, pieces);
    List<Integer> found = new ArrayList<>();
    for (int i = 0; i < pieces.size(); i++) {
      int earlier = 0;                                      //@ each
      for (int j = 0; j < i; j++) {                         //@ each
        if (same(pieces.get(j), pieces.get(i))) earlier++;  //@ compare
      }
      if (earlier == 1) found.add(pieces.get(i).value);     //@ report
    }
    return found;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool same(TreeNode* a, TreeNode* b) {
  if (!a || !b) return a == b;
  return a->value == b->value && same(a->left, b->left) && same(a->right, b->right);
}

void collect(TreeNode* node, vector<TreeNode*>& pieces) {
  if (!node) return;
  pieces.push_back(node);                                   //@ list
  collect(node->left, pieces);
  collect(node->right, pieces);
}

vector<int> partsInAdvance(TreeNode* root) {
  vector<TreeNode*> pieces;
  collect(root, pieces);
  vector<int> found;
  for (size_t i = 0; i < pieces.size(); i++) {
    int earlier = 0;                                        //@ each
    for (size_t j = 0; j < i; j++) {                        //@ each
      if (same(pieces[j], pieces[i])) earlier++;            //@ compare
    }
    if (earlier == 1) found.push_back(pieces[i]->value);    //@ report
  }
  return found;                                             //@ end
}
`,
      },
    },
    {
      id: 'text-for-each-part',
      name: 'Write each part as text and count the texts',
      time: 'O(n · h)', space: 'O(n · h)', growth: false, // copying a text is one step for the counter
      cost: 'Each piece stands in the text of every part around it, so with h levels it is copied up to h times. The map keeps all these texts.',
      idea: [
        'Write a part as its type, and in brackets the text of the left side, a comma and the text of the right side: `40(20,30)`. If a side is empty, nothing stands there, but the comma stays.',
        'Work from the bottom up, so that the texts of both sides are ready. Count in a map how often each text was there. When it comes the second time, report the type at the top.',
      ],
      right: 'From the text the part can be built again piece by piece, because brackets and commas say where each side begins and ends. So same parts give the same text, and different parts give different ones. The count is 2 exactly once for each text that comes twice or more.',
      use: 'The quick way to write it, good for trees that are not deep. The texts also help when you look for a mistake.',
      views: { tree: { type: 'tree', label: 'the plan' }, seen: { type: 'map', label: 'text of the part, how often so far' }, found: { type: 'row', label: 'to make in advance', index: false } },
      *steps({ root: cells }) {
        const p = plan(cells), seen = new Map(), found = [], done = []
        const draw = (at, say, tone, mark = [], last = false) => ({ at, say, tree: { cells, tone: { kept: done, ...tone } }, seen: { pairs: [...seen], tone: { [last ? 'good' : 'now']: mark } }, found: { cells: [...found], tone: last ? { good: [found.length - 1] } : {} } })
        yield draw('begin', 'Begin at the bottom, because a part needs the texts of its two sides. The map is still empty.', {})
        function* walk(i) {
          if (i === null) return
          for (const k of p.kids[i]) yield* walk(k)
          const own = p.text(i), times = (seen.get(own) ?? 0) + 1, single = p.kids[i].every((k) => k === null)
          seen.set(own, times)
          if (times === 2) found.push(cells[i])
          const short = own.length > 34 ? `${own.slice(0, 30)} …` : own
          yield draw(times === 2 ? ['text', 'count', 'report'] : ['text', 'count'], `${!single ? `Put it together: ${short}.` : done.length ? `${cells[i]} alone.` : `The piece ${cells[i]} has nothing on it, so its text is ${own}.`} ${times === 1 ? 'This text is new.' : times === 2 ? `The second time, so report ${cells[i]}.` : `It is there for the ${times}${times === 3 ? 'rd' : 'th'} time, reported already.`}`, { [times === 2 ? 'good' : 'now']: p.all(i) }, [own], times === 2)
          done.push(i)
        }
        yield* walk(0)
        yield draw('end', found.length ? `${seen.size} different texts, and ${found.length} of them came more than once: ${found.join(', ')}.` : `All ${seen.size} texts are different. Nothing to make in advance.`, { good: p.twice })
        return found
      },
      code: {
        python: `
def parts_in_advance(root):
    seen, found = {}, []                              #@ begin

    def text(node):
        if not node:
            return ""
        below = text(node.left) + "," + text(node.right)
        own = str(node.value) + ("" if below == "," else "(" + below + ")")    #@ text
        seen[own] = seen.get(own, 0) + 1              #@ count
        if seen[own] == 2:
            found.append(node.value)                  #@ report
        return own

    text(root)
    return found                                      #@ end
`,
        js: `
function partsInAdvance(root) {
  const seen = new Map(), found = [];                 //@ begin
  function text(node) {
    if (!node) return '';
    const below = text(node.left) + ',' + text(node.right);
    const own = node.value + (below === ',' ? '' : '(' + below + ')');  //@ text
    const times = (seen.get(own) ?? 0) + 1;
    seen.set(own, times);                             //@ count
    if (times === 2) found.push(node.value);          //@ report
    return own;
  }
  text(root);
  return found;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<String, Integer> seen;
  static List<Integer> found;

  static List<Integer> partsInAdvance(TreeNode root) {
    seen = new HashMap<>();                           //@ begin
    found = new ArrayList<>();                        //@ begin
    text(root);
    return found;                                     //@ end
  }

  static String text(TreeNode node) {
    if (node == null) return "";
    String below = text(node.left) + "," + text(node.right);
    String own = node.value + (below.equals(",") ? "" : "(" + below + ")");  //@ text
    int times = seen.merge(own, 1, Integer::sum);     //@ count
    if (times == 2) found.add(node.value);            //@ report
    return own;
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

string text(TreeNode* node, unordered_map<string, int>& seen, vector<int>& found) {
  if (!node) return "";
  string left = text(node->left, seen, found);
  string below = left + "," + text(node->right, seen, found);
  string own = to_string(node->value) + (below == "," ? "" : "(" + below + ")");  //@ text
  int times = ++seen[own];                            //@ count
  if (times == 2) found.push_back(node->value);       //@ report
  return own;
}

vector<int> partsInAdvance(TreeNode* root) {
  unordered_map<string, int> seen;                    //@ begin
  vector<int> found;                                  //@ begin
  text(root, seen, found);
  return found;                                       //@ end
}
`,
      },
    },
    {
      id: 'number-the-kinds',
      name: 'Give every kind of part a number',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each piece the map is asked once, with three numbers instead of a long text. It holds at most one entry for each piece.',
      idea: [
        'Give all parts that are the same one number, their kind: the first kind gets 1, the next new one 2, and so on. An empty side has kind 0.',
        'Going from the bottom up, you know the kinds of both sides already. So a part is described by only three numbers: type at the top, kind on the left, kind on the right. A map tells whether these three were there before. If not, they get the next free number.',
      ],
      right: 'Two sides have the same kind number exactly if they are the same part. This holds for empty sides, and from two sides it passes on to the part above them: the three numbers are equal exactly if top, left and right are the same. So nobody has to look inside of a side again.',
      use: 'The best choice for large or deep trees. The numbers are useful later too: two parts can be compared in one step from then on.',
      views: { tree: { type: 'tree', label: 'the plan, below: kind of the part' }, kinds: { type: 'map', label: 'top, left kind, right kind → kind, how often' }, found: { type: 'row', label: 'to make in advance', index: false } },
      *steps({ root: cells }) {
        const p = plan(cells), kinds = new Map(), times = [0], notes = {}, found = [], done = []
        const draw = (at, say, tone, mark = [], last = false) => ({ at, say, tree: { cells, tone: { kept: done, ...tone }, notes: { ...notes } }, kinds: { pairs: [...kinds].map(([k, n]) => [k, `#${n} ×${times[n]}`]), tone: { [last ? 'good' : 'now']: mark } }, found: { cells: [...found], tone: last ? { good: [found.length - 1] } : {} } })
        yield draw('gap', 'An empty side is kind 0. Work from the bottom up, so that the kinds of both sides are known.', {})
        function* walk(i) {
          if (i === null) return 0
          const l = yield* walk(p.kids[i][0]), r = yield* walk(p.kids[i][1]), key = `${cells[i]},${l},${r}`, fresh = !kinds.has(key)
          if (fresh) { kinds.set(key, times.length); times.push(0) }
          const n = kinds.get(key)
          times[n]++
          notes[i] = `#${n}`
          if (times[n] === 2) found.push(cells[i])
          const what = l || r ? `${cells[i]} with ${l ? `#${l}` : 'nothing'} on the left and ${r ? `#${r}` : 'nothing'} on the right` : `${cells[i]} with nothing on it`
          yield draw(['key', ...(fresh ? ['fresh'] : []), 'count', ...(times[n] === 2 ? ['report'] : [])], `${what}: ${fresh ? `not in the map, so it becomes kind #${n}.` : times[n] === 2 ? `that is kind #${n} for the second time. Report ${cells[i]}.` : `kind #${n} again, reported already.`}`, { [times[n] === 2 ? 'good' : 'now']: [i], pair: p.kids[i].filter((k) => k !== null) }, [key], times[n] === 2)
          done.push(i)
          return n
        }
        yield* walk(0)
        const kindsLeft = times.length - 1
        yield draw('end', `${parts(done.length)}, but only ${kindsLeft} ${kindsLeft === 1 ? 'kind' : 'kinds'}. ${found.length ? `More than once: ${found.join(', ')}.` : 'None of them occurs twice.'}`, { good: p.twice })
        return found
      },
      code: {
        python: `
def parts_in_advance(root):
    kinds, times, found = {}, [0], []

    def kind(node):
        if not node:
            return 0                                          #@ gap
        key = (node.value, kind(node.left), kind(node.right)) #@ key
        if key not in kinds:
            kinds[key] = len(times)                           #@ fresh
            times.append(0)                                   #@ fresh
        number = kinds[key]
        times[number] += 1                                    #@ count
        if times[number] == 2:
            found.append(node.value)                          #@ report
        return number

    kind(root)
    return found                                              #@ end
`,
        js: `
function partsInAdvance(root) {
  const kinds = new Map(), times = [0], found = [];
  function kind(node) {
    if (!node) return 0;                                      //@ gap
    const key = [node.value, kind(node.left), kind(node.right)].join();  //@ key
    if (!kinds.has(key)) {
      kinds.set(key, times.length);                           //@ fresh
      times.push(0);                                          //@ fresh
    }
    const number = kinds.get(key);
    times[number]++;                                          //@ count
    if (times[number] === 2) found.push(node.value);          //@ report
    return number;
  }
  kind(root);
  return found;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<List<Integer>, Integer> kinds;
  static List<Integer> times, found;

  static List<Integer> partsInAdvance(TreeNode root) {
    kinds = new HashMap<>();
    times = new ArrayList<>(List.of(0));
    found = new ArrayList<>();
    kind(root);
    return found;                                             //@ end
  }

  static int kind(TreeNode node) {
    if (node == null) return 0;                               //@ gap
    List<Integer> key = List.of(node.value, kind(node.left), kind(node.right));  //@ key
    if (!kinds.containsKey(key)) {
      kinds.put(key, times.size());                           //@ fresh
      times.add(0);                                           //@ fresh
    }
    int number = kinds.get(key);
    times.set(number, times.get(number) + 1);                 //@ count
    if (times.get(number) == 2) found.add(node.value);        //@ report
    return number;
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

struct Workshop {
  unordered_map<long long, int> kinds;
  vector<int> times{0}, found;

  int kind(TreeNode* node) {
    if (!node) return 0;                                      //@ gap
    long long left = kind(node->left), right = kind(node->right);
    // At most 5,000 kinds, so three numbers fit side by side into one.
    long long key = (node->value * 10000LL + left) * 10000LL + right;  //@ key
    if (!kinds.count(key)) {
      kinds[key] = times.size();                              //@ fresh
      times.push_back(0);                                     //@ fresh
    }
    int number = kinds[key];
    times[number]++;                                          //@ count
    if (times[number] == 2) found.push_back(node->value);     //@ report
    return number;
  }
};

vector<int> partsInAdvance(TreeNode* root) {
  Workshop workshop;
  workshop.kind(root);
  return workshop.found;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only the types of the pieces',
      js: `
function partsInAdvance(root) {
  const times = new Map(), found = [];
  const walk = (node) => {
    if (!node) return;
    times.set(node.value, (times.get(node.value) ?? 0) + 1);
    if (times.get(node.value) === 2) found.push(node.value);
    walk(node.left);
    walk(node.right);
  };
  walk(root);
  return found;
}
`,
    },
    {
      name: 'Reports a part each time it comes again',
      js: `
function partsInAdvance(root) {
  const seen = new Set(), found = [];
  const text = (node) => {
    if (!node) return '-';
    const own = node.value + '(' + text(node.left) + ',' + text(node.right) + ')';
    if (seen.has(own)) found.push(node.value);
    seen.add(own);
    return own;
  };
  text(root);
  return found;
}
`,
    },
    {
      name: 'Leaves empty sides out of the text',
      js: `
function partsInAdvance(root) {
  const times = new Map(), found = [];
  const text = (node) => {
    if (!node) return '';
    const own = node.value + ' ' + text(node.left) + text(node.right);
    times.set(own, (times.get(own) ?? 0) + 1);
    if (times.get(own) === 2) found.push(node.value);
    return own;
  };
  text(root);
  return found;
}
`,
    },
    {
      name: 'Takes mirrored parts for the same',
      js: `
function partsInAdvance(root) {
  const times = new Map(), found = [];
  const text = (node) => {
    if (!node) return '';
    const own = node.value + '(' + [text(node.left), text(node.right)].sort().join() + ')';
    times.set(own, (times.get(own) ?? 0) + 1);
    if (times.get(own) === 2) found.push(node.value);
    return own;
  };
  text(root);
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the top piece', text: 'The same type at the top does not make the same part. What hangs on the left and on the right counts as well, down to the last piece.', wrong: 'Counts only the types of the pieces', shows: { root: [4, 4] } },
    { title: 'Reporting a kind again and again', text: 'If you report whenever a part was seen before, a kind that occurs three times is in the answer twice. Report it exactly when its count becomes 2.', wrong: 'Reports a part each time it comes again', shows: { root: [2, 6, 1, 6, 6, 6] } },
    { title: 'Forgetting the empty sides', text: 'A 2 with a 3 on its left and a 2 with a 3 on its right are different parts. In a text of the types alone both read `2 3`. The comma, or some mark for an empty side, keeps them apart.', wrong: 'Leaves empty sides out of the text', shows: { root: [5, 1, 1, 3, null, null, 3] } },
    { title: 'Swapping the sides', text: 'If the texts of the two sides are sorted or added up, a part and its mirror image become equal. Here left and right matter, so their order in the key has to stay.', wrong: 'Takes mirrored parts for the same', shows: { root: [9, 7, 7, 1, 2, 2, 1] } },
  ],
  questions: [
    { q: 'Why are the texts not good enough for a deep tree?', a: 'In a single line of 5,000 pieces the texts have up to 5,000 types each, about 12 million in all. Every one has to be copied and looked up. Three numbers are always three numbers.' },
    { q: 'Do the kind numbers depend on the order?', a: 'Yes, another walk gives other numbers. But within one walk equal parts always get the same one, and that is all that is needed.' },
    { q: 'What if mirrored parts should count as the same?', a: 'Then put the two kind numbers in order before you ask the map, the smaller one first. The rest stays as it is.' },
    { q: 'Where is this used?', a: 'A compiler finds in that way that a calculation such as `(a + b)` occurs twice, and does it only once. Tools that store many versions of a file tree use it to keep equal folders a single time.' },
  ],
  related: ['is-one-tree-part-of-another', 'are-two-trees-the-same', 'write-a-tree-as-text-and-back'],
}
