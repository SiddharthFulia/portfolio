const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// The words of a tree: node, left part, right part, a dot for each gap. `spots` are the nodes that belong to them.
function wordsOf(cells) {
  const kids = kidsOf(cells), words = [], spots = [], todo = [cells.length ? 0 : null]
  while (todo.length) {
    const i = todo.pop()
    words.push(i === null ? '.' : `${cells[i]}`); spots.push(i)
    if (i !== null) todo.push(kids[i][1], kids[i][0])
  }
  return { words, spots }
}
const textOf = (cells) => wordsOf(cells).words.join('/')
// Reads the words. Nodes are counted in the order in which they stand there. Null if the text is not in order.
function parse(text) {
  const words = text.split('/'), values = [], kids = [], open = [[null, 0, 1]]
  let most = 0
  for (const w of words) {
    if (!open.length || !/^(\.|-?\d+)$/.test(w)) return null
    const [parent, side, deep] = open.pop()
    if (w === '.') continue
    const me = values.length
    values.push(Number(w)); kids.push([null, null])
    if (parent !== null) kids[parent][side] = me
    most = Math.max(most, deep)
    open.push([me, 1, deep + 1], [me, 0, deep + 1])
  }
  return open.length ? null : { values, kids, most }
}
function level({ values, kids }) {
  const out = [], waiting = values.length ? [0] : []
  for (const i of waiting) { out.push(i === null ? null : values[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.length && out.at(-1) === null) out.pop()
  return out
}
// A line to the left with half of the nodes, at most 480, and at its end the rest in full levels.
function deep(n) {
  const long = n < 4 ? n : Math.min(480, n >> 1), out = [1]
  for (let i = 1; i < long; i++) out.push(i % 9, null)
  if (long === n && n > 1) out.pop()
  for (let i = long; i < n; i++) out.push(i % 9)
  return out
}
const line = (n) => [0, ...from(1, n).flatMap((i) => (i + 1 < n ? [i % 10, null] : [i % 10]))]
// The picture of a tree of which only the first nodes are known.
const sketch = (t, upTo, tone = {}) => ({ cells: upTo ? t.values.slice(0, upTo) : [], kids: t.kids.slice(0, upTo).map((k) => k.map((x) => (x !== null && x < upTo ? x : null))), root: upTo ? 0 : null, tone })

export default {
  rank: 273,
  title: 'Write a tree as text and read it back',
  known: ['serialization', 'preorder traversal'],
  also: ['serialize and deserialize binary tree', 'encode and decode a tree', 'tree to string and back', 'save a binary tree'],
  level: 'medium',
  sections: ['design'],
  tags: ['tree', 'design', 'recursion', 'stack'],
  topics: ['trees', 'stacks'],
  about: 'Turn a binary tree into one line of text, and build the same tree again from nothing but such a line.',

  task: [
    'You want to send a binary tree in a message, but a message can only hold text. So both sides agree on a way to write it: first the node, then its left part, then its right part. A dot stands for a place where nothing hangs, and a `/` stands between two words. The tree with 7 on top and only a 4 on its left is `7/4/././.`',
    'Build a class `TreePost`. It gets the `root` of a tree. `write()` returns this tree as a text. `read(text)` builds the tree that belongs to a text and returns its root. It has nothing to do with the tree you got at the start.',
    'An empty tree is written as a single dot. The texts to read are always complete and have at least one node. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    kind: 'class',
    name: 'TreePost',
    takes: {
      root: { type: 'tree', label: 'Tree to write, level by level', min: -1000, max: 1000, least: 0, upTo: 3000, most: 7 },
      calls: { type: 'calls', label: 'Calls, one after the other', least: 1, upTo: 10, most: 3 },
    },
    does: { write: { gives: 'string' }, read: { takes: { text: 'string' }, gives: 'tree' } },
    valid({ calls }) {
      for (const [verb, text] of calls) {
        if (verb !== 'read') continue
        const tree = typeof text === 'string' || typeof text === 'number' ? parse(`${text}`) : null
        if (!tree) return `“${`${text}`.slice(0, 30)}” is not a complete tree. After each number its left and its right part have to follow, a dot for a gap.`
        if (!tree.values.length) return 'A text to read needs at least one node.'
        if (tree.values.length > 3000 || tree.most > 500) return 'A text may have up to 3,000 nodes and 500 levels.'
        if (tree.values.some((x) => x < -1000 || x > 1000)) return 'The values lie between -1,000 and 1,000.'
      }
    },
  },
  examples: [
    { in: { root: [5, 8, 2, null, 1], calls: [['write'], ['read', '7/./4/9/././.']] }, out: ['5/8/./1/././2/./.', [7, null, 4, 9]], why: 'After 5 comes its left part `8/./1/./.` and then the right part `2/./.`. In the second text a dot follows the 7, so the 4 hangs on the right.' },
    { in: { root: [], calls: [['write'], ['read', '0/-12/././30/./.'], ['read', '4/./.']] }, out: ['.', [0, -12, 30], [4]], why: 'A word can have several letters, and 0 is a value like any other. Each text begins from the front, also the second one.' },
    { in: { root: [1, 2], calls: [['write']] }, out: ['1/2/././.'], why: 'The dots tell where the 2 hangs. If it were on the right, the text would be `1/./2/./.`.' },
  ],
  limits: [
    { is: 'Up to 3,000 nodes, in the tree and in each text', so: 'A tree with n nodes has n + 1 gaps. So a text has up to 6,001 words.' },
    { is: 'At most 500 levels', so: 'You may let a function call itself for each part of the tree. This is called a recursion, and at this depth it is safe.', met: ({ calls }) => calls.some(([, text]) => text && parse(text).most === 500) },
    { is: 'Values between -1,000 and 1,000', so: 'A word can be a minus with four digits. Cut the text at the `/` and do not go letter by letter.', met: ({ root }) => root.includes(-1000) && root.includes(1000) },
  ],
  hints: [
    'Writing is a walk through the tree. What do you write when you come to a place where nothing hangs?',
    'When reading, the first word is the root. The left part begins with the second one. The question is where the right part begins.',
    'Read the left part completely, and do not care how long it is. At which word do you stand then?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, words: { type: 'row', label: 'words of the text' } },
    *steps({ root: cells }) {
      const { words, spots } = wordsOf(cells), t = parse('7/./4/9/././.'), back = ['7', '.', '4', '9', '.', '.', '.']
      const draw = (say, tone, n, mark) => ({ say, tree: { cells, tone }, words: { cells: words.slice(0, n), tone: mark } })
      yield draw('This tree has to become one line of text. The node on top comes first.', { now: [0] }, 1, { now: [0] })
      yield draw('Then its left part: 8, nothing on the left of it, and 1 on the right with nothing below. A dot is a gap.', { kept: [0], now: [1, 4] }, 6, { now: from(1, 6), kept: [0] })
      yield draw('Then the right part: 2 and two dots. With a / between the words the text is 5/8/./1/././2/./.', { good: [0, 1, 2, 4] }, 9, { good: from(0, 9) })
      yield draw('Only 5, 8, 1, 2 without dots is not enough: nobody could say where the 1 hangs.', { bad: [4] }, 9, { bad: spots.flatMap((i, k) => (i === null ? [k] : [])) })
      yield { say: 'The other way round you get such a text and nothing else, here 7/./4/9/././.', tree: { cells: [] }, words: { cells: back, tone: { now: from(0, 7) } } }
      yield { say: 'Build the tree that it describes. The dot after the 7 says: nothing on the left. So 4 hangs on the right.', tree: sketch(t, 3, { good: [0, 1, 2] }), words: { cells: back, tone: { pair: [1], good: [0, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'One node', in: { root: [6], calls: [['write'], ['read', '3/./.']] }, breaks: 'Code that leaves out the gaps when writing.', catches: ['Leaves out the gaps when writing'] },
    { name: 'Three full levels', in: { root: [1, 2, 3, 4, 5, 6, 7], calls: [['write'], ['read', '7/6/5/././4/././3/2/././1/./.']] }, breaks: 'Code that leaves out the gaps when writing.', catches: ['Leaves out the gaps when writing'] },
    { name: 'Lines to the left and to the right', in: { root: [1, 2, null, 3], calls: [['write'], ['read', '1/./2/./3/./.'], ['read', '1/2/3/./././.']] }, breaks: 'Code that goes on in the next text where the last one ended.', catches: ['Leaves out the gaps when writing', 'Goes on in the next text where the last one ended'] },
    { name: 'Zeros', in: { root: [0, 0, null, null, 0], calls: [['write'], ['read', '0/./0/0/././.'], ['read', '5/0/././0/./.']] }, breaks: 'Code that takes the value 0 for a gap.', catches: ['Leaves out the gaps when writing', 'Goes on in the next text where the last one ended', 'Takes the value 0 for a gap'] },
    { name: 'Smallest and largest value', in: { root: [1000, -1000], calls: [['write'], ['read', '-1000/./1000/./.']] }, breaks: 'Code that reads letter by letter instead of word by word.', catches: ['Leaves out the gaps when writing', 'Reads letter by letter instead of word by word'] },
    { name: 'Equal values', in: { root: [3, 3, 3, null, 3], calls: [['write'], ['read', '3/3/./3/././3/./.']] }, breaks: 'Code that leaves out the gaps when writing.', catches: ['Leaves out the gaps when writing'] },
    { name: 'Ten calls', in: { root: [2, 4], calls: [['read', '1/./.'], ['write'], ['read', '2/1/././.'], ['read', '3/./1/./.'], ['write'], ['read', '4/./.'], ['read', '11/12/././13/./.'], ['write'], ['read', '8/./8/./8/./.'], ['write']] }, breaks: 'Code that goes on in the next text where the last one ended, or that reads letter by letter instead of word by word.', catches: ['Leaves out the gaps when writing', 'Goes on in the next text where the last one ended', 'Reads letter by letter instead of word by word'] },
    { name: 'A line with 500 levels', in: { root: line(12), calls: [['read', textOf(line(500))], ['write']] }, breaks: 'Code that takes the value 0 for a gap, or that leaves out the gaps when writing.', catches: ['Leaves out the gaps when writing', 'Takes the value 0 for a gap'] },
    { name: 'Random, size 3,000', size: 3000, make: 'random', breaks: 'Code that reads letter by letter instead of word by word, or that takes the value 0 for a gap.', catches: ['Leaves out the gaps when writing', 'Reads letter by letter instead of word by word', 'Takes the value 0 for a gap'] },
    { name: 'Hardest, size 3,000', size: 3000, make: 'worst', breaks: 'Code that takes the value 0 for a gap, or that leaves out the gaps when writing.', catches: ['Leaves out the gaps when writing', 'Takes the value 0 for a gap'] },
  ],
  random(r, n) {
    if (n !== undefined) return { root: r.tree(n, -9, 99), calls: [['write'], ['read', textOf(r.tree(n, -9, 99))]] }
    return { root: r.tree(r.int(0, 7), -4, 20), calls: r.list(r.int(1, 3), () => (r.chance(0.4) ? ['write'] : ['read', textOf(r.tree(r.int(1, 5), -4, 20))])) }
  },
  worst: (n) => ({ root: deep(n), calls: [['write'], ['read', textOf(deep(n))]] }),

  approaches: [
    {
      id: 'find-the-end',
      name: 'Search where the left part ends',
      time: 'O(n · h)', space: 'O(n)',
      cost: 'For each node you walk over its left part to find its end. So a word is passed once for every node that has it in its left part, up to h times.',
      idea: [
        'Writing follows the rule: the word of the node, then the text of the left part, then the text of the right part. For a gap it is a dot.',
        'When reading, the first word is the root and the left part begins right behind it. To know where the right part begins, you have to find the end of the left one.',
        'Count the places that are still to be filled. At the start it is one. A number fills a place and opens two new ones below it, so the count goes up by one. A dot only fills a place, so it goes down by one. At 0 the part is complete.',
      ],
      right: 'Every part of the tree is one unbroken piece of the text, and it is complete exactly when no place in it is waiting any more. So the count finds its last word, and the next word begins the right part. Both pieces are shorter, and the same rule builds them.',
      use: 'To see how such a text is made up. The count is also a quick way to check whether a text is complete at all.',
      views: { words: { type: 'row', label: 'words' }, tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, calls }) {
        const out = []
        for (const [verb, text] of calls) {
          if (verb === 'write') {
            const { words, spots } = wordsOf(cells)
            if (cells.length) yield { at: 'write', say: `write: ${cells[0]} comes first. Behind it follow the text of its left part and then the text of its right part.`, words: { cells: [words[0]], tone: { now: [0] } }, tree: { cells, tone: { now: [0] } } }
            yield { at: cells.length ? ['write', 'dot'] : 'dot', say: cells.length ? 'Every part is written in the same way, and each gap becomes a dot. So the text is complete.' : 'write: the tree is empty. One dot is the whole text.', words: { cells: words, tone: { good: from(0, words.length) } }, tree: { cells, tone: { good: spots.filter((i) => i !== null) } } }
            out.push(words.join('/'))
            continue
          }
          const words = `${text}`.split('/'), t = parse(`${text}`), todo = [[0, null, 0]]
          let known = 0, looks = 0
          yield { at: 'cut', say: `read: cut the text at every /. That gives ${words.length} words. Wanted is the node on top and where its two parts stand.`, words: { cells: words, tone: { now: [0] } }, tree: { cells: [] } }
          while (todo.length) {
            const [at, parent, side] = todo.pop(), place = parent === null ? 'is the root' : `hangs on the ${side ? 'right' : 'left'} of ${parent}`
            const draw = (name, say, tone, vars = {}, now = {}) => ({ at: name, say, vars, words: { cells: words, tone }, tree: sketch(t, known, now) })
            looks++
            if (words[at] === '.') { yield draw('gap', `The part at place ${at} is a dot. Nothing hangs on the ${side ? 'right' : 'left'} of ${parent}.`, { now: [at] }); continue }
            known++
            const counts = []
            let end = at + 1, open = 1
            while (open) { open += words[end] === '.' ? -1 : 1; counts.push(open); end++; looks++ }
            yield draw('node', `${words[at]} ${place}. Its left part begins at place ${at + 1}. Where does it end?`, { now: [at], pair: [at + 1] }, {}, { now: [known - 1] })
            yield draw('count', `Count the open places from there: 1, then ${counts.join(', ')}. At 0 the left part is complete, so the right part begins at place ${end}.`, { now: [at], good: from(at + 1, end), pair: [end] }, { right: end, 'looks at words': looks }, { now: [known - 1] })
            todo.push([end, words[at], 1], [at + 1, words[at], 0])
          }
          yield { at: 'full', say: `The tree is complete. To read ${words.length} words you had to look ${looks} times, because each search for an end passes words that are read again later.`, words: { cells: words, tone: { kept: from(0, words.length) } }, tree: sketch(t, known, { good: from(0, known) }) }
          out.push(level(t))
        }
        return out
      },
      code: {
        python: `
class TreePost:
    def __init__(self, root):
        self.root = root

    def write(self):
        return self.text(self.root)

    def text(self, node):
        if not node:
            return '.'                                                         #@ dot
        return f'{node.value}/{self.text(node.left)}/{self.text(node.right)}'  #@ write

    def read(self, text):
        return self.build(text.split('/'), 0)                                  #@ cut

    def build(self, words, at):
        if words[at] == '.':
            return None                                                        #@ gap
        node = TreeNode(int(words[at]))                                        #@ node
        right, open_places = at + 1, 1
        while open_places:
            open_places += -1 if words[right] == '.' else 1                    #@ count
            right += 1                                                         #@ count
        node.left = self.build(words, at + 1)
        node.right = self.build(words, right)
        return node                                                            #@ full
`,
        js: `
class TreePost {
  constructor(root) {
    this.root = root;
  }
  write() {
    return this.text(this.root);
  }
  text(node) {
    if (!node) return '.';                                                         //@ dot
    return node.value + '/' + this.text(node.left) + '/' + this.text(node.right);  //@ write
  }
  read(text) {
    return this.build(text.split('/'), 0);                                         //@ cut
  }
  build(words, at) {
    if (words[at] === '.') return null;                                            //@ gap
    const node = new TreeNode(Number(words[at]));                                  //@ node
    let right = at + 1, open = 1;
    while (open) {
      open += words[right] === '.' ? -1 : 1;                                       //@ count
      right++;                                                                     //@ count
    }
    node.left = this.build(words, at + 1);
    node.right = this.build(words, right);
    return node;                                                                   //@ full
  }
}
`,
        java: `
class TreePost {
  private final TreeNode root;

  TreePost(TreeNode root) {
    this.root = root;
  }

  String write() {
    return text(root);
  }

  private String text(TreeNode node) {
    if (node == null) return ".";                                        //@ dot
    return node.value + "/" + text(node.left) + "/" + text(node.right);  //@ write
  }

  TreeNode read(String text) {
    return build(text.split("/"), 0);                                    //@ cut
  }

  private TreeNode build(String[] words, int at) {
    if (words[at].equals(".")) return null;                              //@ gap
    TreeNode node = new TreeNode(Integer.parseInt(words[at]));           //@ node
    int right = at + 1, open = 1;
    while (open > 0) {
      open += words[right].equals(".") ? -1 : 1;                         //@ count
      right++;                                                           //@ count
    }
    node.left = build(words, at + 1);
    node.right = build(words, right);
    return node;                                                         //@ full
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

class TreePost {
  TreeNode* root;

  string text(TreeNode* node) {
    if (!node) return ".";                                                             //@ dot
    return to_string(node->value) + "/" + text(node->left) + "/" + text(node->right);  //@ write
  }

  TreeNode* build(vector<string>& words, int at) {
    if (words[at] == ".") return nullptr;                                              //@ gap
    TreeNode* node = new TreeNode(stoi(words[at]));                                    //@ node
    int right = at + 1, open = 1;
    while (open) {
      open += words[right] == "." ? -1 : 1;                                            //@ count
      right++;                                                                         //@ count
    }
    node->left = build(words, at + 1);
    node->right = build(words, right);
    return node;                                                                       //@ full
  }

 public:
  TreePost(TreeNode* root) : root(root) {}

  string write() { return text(root); }

  TreeNode* read(string text) {
    vector<string> words;
    stringstream stream(text);
    for (string word; getline(stream, word, '/');) words.push_back(word);              //@ cut
    return build(words, 0);
  }
};
`,
      },
    },
    {
      id: 'one-pass',
      name: 'Read each word once, from front to back',
      time: 'O(n)', space: 'O(n)',
      cost: 'A tree with n nodes has 2n + 1 words, and each is written once and read once. The list of words takes O(n), the open calls O(h).',
      idea: [
        'The search for the end is not needed. Whoever has read the left part word by word stands exactly behind its last word, and that is where the right part begins.',
        'So all calls share one place in the text, `next`. Each call takes the word that stands there and moves the place on by one. A dot gives a gap. A number gives a node, whose left part and right part are read by two more calls.',
        'Writing works alike: one list for all calls, and each node or gap adds one word to it.',
      ],
      right: 'Each call uses up exactly the words of its own part: one for a dot, or the number and then the words of both parts. As the parts stand in the text in just this order, the place is always at the first word of the part that is due.',
      use: 'The usual way, for writing and for reading. Set the place back to the front for each new text.',
      views: { words: { type: 'row', label: 'words' }, tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, calls }) {
        const out = []
        for (const [verb, text] of calls) {
          if (verb === 'write') {
            const { words, spots } = wordsOf(cells), kids = kidsOf(cells)
            const draw = (at, say, n, k) => ({ at, say, words: { cells: words.slice(0, n), tone: { now: from(n - k, n), kept: from(0, n - k) } }, tree: { cells, tone: { now: spots[n - k] === null ? [] : [spots[n - k]], kept: spots.slice(0, n - k).filter((i) => i !== null) } } })
            for (let k = 0; k < words.length; k++) {
              const i = spots[k]
              if (i === null) { yield draw('dot', k ? 'Here nothing hangs. Write a dot, so that the reader knows it.' : 'write: the tree is empty. One dot is the whole text.', k + 1, 1); continue }
              const leaf = kids[i].every((x) => x === null)
              yield draw(leaf ? ['write', 'dot'] : 'write', leaf ? `${k ? '' : 'write: '}${cells[i]} has nothing below it. Write it and two dots.` : `${k ? `Now ${cells[i]}` : `write: every node before its parts. So ${cells[i]} comes first`}, and next its left part.`, leaf ? k + 3 : k + 1, leaf ? 3 : 1)
              if (leaf) k += 2
            }
            yield { at: 'join', say: `Put a / between the words: ${words.length > 13 ? 'the text is complete' : words.join('/')}`, words: { cells: words, tone: { good: from(0, words.length) } }, tree: { cells, tone: { good: spots.filter((i) => i !== null) } } }
            out.push(words.join('/'))
            continue
          }
          const words = `${text}`.split('/'), t = parse(`${text}`)
          let next = 0, known = 0
          const draw = (at, say, now) => ({ at, say, vars: { next }, words: { cells: words, at: { next }, tone: { now: [next - 1], kept: from(0, next - 1) } }, tree: sketch(t, known, { now: now === undefined ? [] : [now] }) })
          yield { at: 'cut', say: 'read: cut the text at every /. Each word is to be used in its turn, without looking ahead. The place next stands at the first one.', vars: { next }, words: { cells: words, at: { next }, tone: {} }, tree: { cells: [] } }
          function* build(parent, side) {
            const w = words[next++], where = parent === null ? 'the root' : `on the ${side ? 'right' : 'left'} of ${t.values[parent]}`
            if (w === '.') { yield draw(['take', 'gap'], side ? `A dot: nothing ${where}. So this part is complete.` : `A dot: nothing ${where}. Next comes the right part of ${t.values[parent]}, and next stands there already.`, parent); return }
            const me = known++
            yield draw(['take', 'node'], `Take ${w}: ${parent === null ? 'it is the root' : `it hangs ${where}`}. The next words are its left part.`, me)
            yield* build(me, 0)
            yield* build(me, 1)
          }
          yield* build(null, 0)
          yield { at: 'full', say: `All ${words.length} words are read, each of them once. Where a part ends came out by itself.`, vars: { next }, words: { cells: words, tone: { kept: from(0, words.length) } }, tree: sketch(t, known, { good: from(0, known) }) }
          out.push(level(t))
        }
        return out
      },
      code: {
        python: `
class TreePost:
    def __init__(self, root):
        self.root = root

    def write(self):
        words = []

        def walk(node):
            if not node:
                words.append('.')          #@ dot
                return
            words.append(str(node.value))  #@ write
            walk(node.left)
            walk(node.right)

        walk(self.root)
        return '/'.join(words)             #@ join

    def read(self, text):
        words = iter(text.split('/'))      #@ cut

        def build():
            word = next(words)             #@ take
            if word == '.':
                return None                #@ gap
            node = TreeNode(int(word))     #@ node
            node.left = build()
            node.right = build()
            return node                    #@ full

        return build()
`,
        js: `
class TreePost {
  constructor(root) {
    this.root = root;
  }
  write() {
    const words = [];
    const walk = (node) => {
      if (!node) { words.push('.'); return; }   //@ dot
      words.push(node.value);                   //@ write
      walk(node.left);
      walk(node.right);
    };
    walk(this.root);
    return words.join('/');                     //@ join
  }
  read(text) {
    const words = text.split('/');              //@ cut
    let next = 0;                               //@ cut
    const build = () => {
      const word = words[next++];               //@ take
      if (word === '.') return null;            //@ gap
      const node = new TreeNode(Number(word));  //@ node
      node.left = build();
      node.right = build();
      return node;                              //@ full
    };
    return build();
  }
}
`,
        java: `
import java.util.*;

class TreePost {
  private final TreeNode root;
  private int next;

  TreePost(TreeNode root) {
    this.root = root;
  }

  String write() {
    List<String> words = new ArrayList<>();
    walk(root, words);
    return String.join("/", words);                        //@ join
  }

  private void walk(TreeNode node, List<String> words) {
    if (node == null) { words.add("."); return; }          //@ dot
    words.add(String.valueOf(node.value));                 //@ write
    walk(node.left, words);
    walk(node.right, words);
  }

  TreeNode read(String text) {
    next = 0;                                              //@ cut
    return build(text.split("/"));                         //@ cut
  }

  private TreeNode build(String[] words) {
    String word = words[next++];                           //@ take
    if (word.equals(".")) return null;                     //@ gap
    TreeNode node = new TreeNode(Integer.parseInt(word));  //@ node
    node.left = build(words);
    node.right = build(words);
    return node;                                           //@ full
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
using namespace std;

class TreePost {
  TreeNode* root;

  void walk(TreeNode* node, string& text) {
    if (!text.empty()) text += '/';             //@ join
    if (!node) { text += '.'; return; }         //@ dot
    text += to_string(node->value);             //@ write
    walk(node->left, text);
    walk(node->right, text);
  }

  TreeNode* build(stringstream& words) {
    string word;
    getline(words, word, '/');                  //@ take
    if (word == ".") return nullptr;            //@ gap
    TreeNode* node = new TreeNode(stoi(word));  //@ node
    node->left = build(words);
    node->right = build(words);
    return node;                                //@ full
  }

 public:
  TreePost(TreeNode* root) : root(root) {}

  string write() {
    string text;
    walk(root, text);
    return text;
  }

  TreeNode* read(string text) {
    stringstream words(text);                   //@ cut
    return build(words);
  }
};
`,
      },
    },
    {
      id: 'open-places',
      name: 'Keep a stack of the places to fill',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every word fills one place, and every place is put on and taken off once. That is the same work as with calls, but without a limit for the depth.',
      idea: [
        'A stack is a pile: what was put on last comes off first. Put on it the places in the tree at which something is still missing. At the start this is only the place of the root.',
        'Each word fills the place on top. A number becomes a node there and opens two new places: put on the right one first, then the left one, so that the left one is filled next. A dot leaves the place empty.',
        'Writing goes the same way. The stack holds the parts that are still to be written, and the left part lies on top.',
      ],
      right: 'The text names the left part completely before the right one. On the stack all places of the left part lie above the right place of the same node, so they are filled first. Thus each word meets the place it was written for, and when the text ends, the stack is empty.',
      use: 'When a tree can be deeper than the calls allow, or when the words arrive one by one and you want to go on between them.',
      views: { words: { type: 'row', label: 'words' }, tree: { type: 'tree', label: 'tree' }, open: { type: 'stack', label: 'places to fill' } },
      *steps({ root: cells, calls }) {
        const out = []
        for (const [verb, text] of calls) {
          if (verb === 'write') {
            const { words, spots } = wordsOf(cells), kids = kidsOf(cells), todo = [cells.length ? 0 : null]
            const pile = () => ({ cells: todo.map((i) => (i === null ? '.' : cells[i])) })
            yield { at: 'begin', say: cells.length ? `write: on the stack lies what is still to be written. At first that is the whole tree, from ${cells[0]} down.` : 'write: the tree is empty, so only a gap lies on the stack.', words: { cells: [] }, tree: { cells, tone: { pair: cells.length ? [0] : [] } }, open: pile() }
            for (let k = 0; todo.length; k++) {
              const i = todo.pop()
              if (i !== null) todo.push(kids[i][1], kids[i][0])
              yield { at: i === null ? 'dot' : 'write', say: i === null ? 'A gap comes off the stack. Write a dot.' : `Take off ${cells[i]} and write it. Put on its right side, then its left side, so the left one comes next.`, words: { cells: words.slice(0, k + 1), tone: { now: [k], kept: from(0, k) } }, tree: { cells, tone: { now: i === null ? [] : [i], kept: spots.slice(0, k).filter((x) => x !== null), pair: todo.filter((x) => x !== null) } }, open: pile() }
            }
            out.push(words.join('/'))
            continue
          }
          const words = `${text}`.split('/'), t = parse(`${text}`), open = [[null, 0]]
          let known = 0
          const name = ([p, side]) => (p === null ? 'root' : `${side ? 'right' : 'left'} of ${t.values[p]}`)
          const draw = (at, say, k, now) => ({ at, say, words: { cells: words, tone: { now: k === undefined ? [] : [k], kept: from(0, k ?? 0) } }, tree: sketch(t, known, { now: now === undefined || now === null ? [] : [now] }), open: { cells: open.map(name) } })
          yield draw('cut', 'read: which place in the tree does a word belong to? The one on top of the stack. At first only the place of the root is open.')
          for (let k = 0; k < words.length; k++) {
            const place = open.pop(), where = name(place)
            if (words[k] === '.') { yield draw('gap', `A dot. The place ${where} stays empty. ${open.length ? `Now ${name(open.at(-1))} is on top.` : 'No place is open any more.'}`, k, place[0]); continue }
            const me = known++
            open.push([me, 1], [me, 0])
            yield draw('node', `${words[k]} fills the place ${where === 'root' ? 'of the root' : where}. It opens two new places, and the left one lies on top.`, k, me)
          }
          yield { at: 'done', say: 'The words are used up and no place is open. The tree is complete.', words: { cells: words, tone: { kept: from(0, words.length) } }, tree: sketch(t, known, { good: from(0, known) }), open: { cells: [] } }
          out.push(level(t))
        }
        return out
      },
      code: {
        python: `
class TreePost:
    def __init__(self, root):
        self.root = root

    def write(self):
        words, todo = [], [self.root]                    #@ begin
        while todo:
            node = todo.pop()
            if node:
                words.append(str(node.value))            #@ write
                todo += [node.right, node.left]          #@ write
            else:
                words.append('.')                        #@ dot
        return '/'.join(words)

    def read(self, text):
        gate = TreeNode(0)
        places = [(gate, 'left')]                        #@ cut
        for word in text.split('/'):
            parent, side = places.pop()
            if word == '.':                              #@ gap
                continue                                 #@ gap
            node = TreeNode(int(word))                   #@ node
            setattr(parent, side, node)                  #@ node
            places += [(node, 'right'), (node, 'left')]  #@ node
        return gate.left                                 #@ done
`,
        js: `
class TreePost {
  constructor(root) {
    this.root = root;
  }
  write() {
    const words = [], todo = [this.root];                     //@ begin
    while (todo.length) {
      const node = todo.pop();
      words.push(node ? node.value : '.');                    //@ write dot
      if (node) todo.push(node.right, node.left);             //@ write
    }
    return words.join('/');
  }
  read(text) {
    const gate = new TreeNode(0), places = [[gate, 'left']];  //@ cut
    for (const word of text.split('/')) {
      const [parent, side] = places.pop();
      if (word === '.') continue;                             //@ gap
      const node = new TreeNode(Number(word));                //@ node
      parent[side] = node;                                    //@ node
      places.push([node, 'right'], [node, 'left']);           //@ node
    }
    return gate.left;                                         //@ done
  }
}
`,
        java: `
import java.util.*;

class TreePost {
  private final TreeNode root;

  TreePost(TreeNode root) {
    this.root = root;
  }

  String write() {
    List<String> words = new ArrayList<>();
    List<TreeNode> todo = new ArrayList<>();
    todo.add(root);                                                //@ begin
    while (!todo.isEmpty()) {
      TreeNode node = todo.remove(todo.size() - 1);
      words.add(node == null ? "." : String.valueOf(node.value));  //@ write dot
      if (node != null) {
        todo.add(node.right);                                      //@ write
        todo.add(node.left);                                       //@ write
      }
    }
    return String.join("/", words);
  }

  TreeNode read(String text) {
    TreeNode gate = new TreeNode(0);
    Deque<TreeNode> parents = new ArrayDeque<>();
    Deque<Boolean> onLeft = new ArrayDeque<>();
    parents.push(gate); onLeft.push(true);                         //@ cut
    for (String word : text.split("/")) {
      TreeNode parent = parents.pop();
      boolean left = onLeft.pop();
      if (word.equals(".")) continue;                              //@ gap
      TreeNode node = new TreeNode(Integer.parseInt(word));        //@ node
      if (left) parent.left = node; else parent.right = node;      //@ node
      parents.push(node); onLeft.push(false);                      //@ node
      parents.push(node); onLeft.push(true);                       //@ node
    }
    return gate.left;                                              //@ done
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

class TreePost {
  TreeNode* root;

 public:
  TreePost(TreeNode* root) : root(root) {}

  string write() {
    string text;
    vector<TreeNode*> todo{root};                   //@ begin
    while (!todo.empty()) {
      TreeNode* node = todo.back();
      todo.pop_back();
      if (!text.empty()) text += '/';
      text += node ? to_string(node->value) : ".";  //@ write dot
      if (!node) continue;
      todo.push_back(node->right);                  //@ write
      todo.push_back(node->left);                   //@ write
    }
    return text;
  }

  TreeNode* read(string text) {
    TreeNode* start = nullptr;
    vector<TreeNode**> places{&start};              //@ cut
    stringstream stream(text);
    for (string word; getline(stream, word, '/');) {
      TreeNode** place = places.back();
      places.pop_back();
      if (word == ".") continue;                    //@ gap
      *place = new TreeNode(stoi(word));            //@ node
      places.push_back(&(*place)->right);           //@ node
      places.push_back(&(*place)->left);            //@ node
    }
    return start;                                   //@ done
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the gaps when writing',
      js: `
class TreePost {
  constructor(root) {
    this.root = root;
  }
  write() {
    const words = [];
    const walk = (node) => {
      if (!node) return;
      words.push(node.value);
      walk(node.left);
      walk(node.right);
    };
    walk(this.root);
    return words.join('/');
  }
  read(text) {
    const words = text.split('/');
    const build = () => {
      const word = words.shift();
      return word === '.' ? null : new TreeNode(Number(word), build(), build());
    };
    return build();
  }
}
`,
    },
    {
      name: 'Goes on in the next text where the last one ended',
      js: `
class TreePost {
  constructor(root) {
    this.root = root;
    this.next = 0;
  }
  write() {
    const text = (node) => (node ? [node.value, text(node.left), text(node.right)].join('/') : '.');
    return text(this.root);
  }
  read(text) {
    const words = text.split('/');
    const build = () => {
      const word = words[this.next++];
      if (word === undefined || word === '.') return null;
      return new TreeNode(Number(word), build(), build());
    };
    return build();
  }
}
`,
    },
    {
      name: 'Reads letter by letter instead of word by word',
      js: `
class TreePost {
  constructor(root) {
    this.root = root;
  }
  write() {
    const text = (node) => (node ? [node.value, text(node.left), text(node.right)].join('/') : '.');
    return text(this.root);
  }
  read(text) {
    const letters = [...text].filter((c) => c !== '/');
    let next = 0;
    const build = () => {
      const c = letters[next++];
      if (c === undefined || c === '.') return null;
      return new TreeNode(Number(c) || 0, build(), build());
    };
    return build();
  }
}
`,
    },
    {
      name: 'Takes the value 0 for a gap',
      js: `
class TreePost {
  constructor(root) {
    this.root = root;
  }
  write() {
    const text = (node) => (node ? [node.value, text(node.left), text(node.right)].join('/') : '.');
    return text(this.root);
  }
  read(text) {
    const words = text.split('/');
    let next = 0;
    const build = () => {
      const value = Number(words[next++]);
      if (!value) return null;
      return new TreeNode(value, build(), build());
    };
    return build();
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Not writing the gaps', text: 'Without the dots several trees have the same text. The one with 2 on the left of 1 and the one with 2 on the right would both be `1/2`, and no reader can tell them apart.', wrong: 'Leaves out the gaps when writing', shows: { root: [1, null, 2], calls: [['write']] } },
    { title: 'Not beginning at the front again', text: 'If the place in the text belongs to the object, it still stands at the end of the last text when the next one comes. Set it to 0 at the start of `read`, or keep it inside of `read` altogether.', wrong: 'Goes on in the next text where the last one ended', shows: { root: [], calls: [['read', '1/./.'], ['read', '2/./.']] } },
    { title: 'Counting letters instead of words', text: 'With values from 0 to 9 it goes well. As soon as a 12 or a -3 comes, a letter is no longer a word. That is what the `/` in between is for.', wrong: 'Reads letter by letter instead of word by word', shows: { root: [], calls: [['read', '12/./.']] } },
    { title: 'Testing the value instead of the dot', text: 'In JavaScript and Python 0 counts as false. Whoever asks `if (!value)` loses every node with a 0 and all that hangs below it. Compare the word with the dot.', wrong: 'Takes the value 0 for a gap', shows: { root: [], calls: [['read', '0/./.']] } },
    { title: 'Making the text longer again and again', text: 'Text that is put together with `+` is often copied each time. For a deep tree this adds up to O(n · h) letters. Collect the words in a list and join them once at the end.' },
  ],
  questions: [
    { q: 'Why is one order enough here, when two walks are needed otherwise?', a: 'Because the gaps are written too. They say where each part ends. Two orders are only needed if a text names the nodes alone and says nothing about their shape.' },
    { q: 'Could you write the tree level by level instead?', a: 'Yes, as it is done in the field for your own tests on this page. Then a queue is needed for reading, not a recursion. Both ways are fine, as long as writer and reader agree.' },
    { q: 'How do you notice a text that is not complete?', a: 'Count the open places, beginning with 1: a number adds one, a dot takes one away. The count has to reach 0 at the last word and not before. If it never does, something is missing. If it does too early, something is left over.' },
    { q: 'What if the values are texts themselves?', a: 'Then a value could contain the `/` or be a dot. Either mark such letters in a special way, or write the length in front of each value. Formats such as JSON put quotation marks around it for this reason.' },
  ],
  related: ['rebuild-a-tree-from-two-walks', 'inorder-walk-of-a-tree'],
}
