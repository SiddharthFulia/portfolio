const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (letters) => [...letters].join(', ')
const nodesOf = (n) => (n === 1 ? 'one node' : n ? `${n} nodes` : 'no node')
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
// How many letters two words share at their beginning
const sharedBy = (a, b) => { let k = 0; while (k < a.length && a[k] === b[k]) k++; return k }
// Words as a table, one letter in each cell. tone gives for each colour the cells as [word, first letter, behind the last].
const table = (words, tone = {}) => {
  const wide = Math.max(3, ...words.map((word) => word.length))
  return {
    rows: words.map((word) => range(0, wide).map((x) => word[x] ?? '')),
    tone: Object.fromEntries(Object.entries(tone).map(([t, parts]) => [t, parts.flatMap(([y, from, to]) => range(from, to).map((x) => [y, x]))])),
  }
}
// A tree of letters that grows, and its drawing. Empty children keep the drawing from taking one for a left and a right side.
const letterTree = () => {
  const cells = [''], kids = [[]]
  const add = (word) => {
    const way = [0], fresh = []
    for (const letter of word) {
      let next = kids[way.at(-1)].find((k) => cells[k] === letter)
      if (next === undefined) { next = cells.push(letter) - 1; kids.push([]); kids[way.at(-1)].push(next); fresh.push(next) }
      way.push(next)
    }
    return { way: way.slice(1), fresh }
  }
  const draw = (tone = {}) => ({ cells: [...cells], kids: kids.map((k) => [...k, null, null, null]), root: 0, tone })
  return { cells, add, draw }
}

export default {
  rank: 13006,
  title: 'Nodes that the tree of letters needs',
  known: ['trie size'],
  also: ['number of trie nodes', 'count distinct prefixes', 'size of a prefix tree'],
  level: 'easy',
  sections: ['strings', 'advanced-strings'],
  parts: { 'search-trees': 'tries' },
  tags: ['trie', 'sorting', 'counting'],
  topics: ['tries', 'sorting'],
  about: 'A spelling toy keeps its words in a tree of letters, where equal beginnings are stored only once. How many nodes does it need?',

  task: [
    'A spelling toy for children knows a list of `words`. It keeps them in a tree of letters. Each step down from the root is one letter, and words that begin alike go down the same way until their letters differ.',
    'Every node costs a little memory, and the factory wants to know how much it has to build in. Return how many nodes the tree has when all words are in it. The root holds no letter and does not count.',
    'A word may be in the list several times, and a word may be the beginning of another one. Both need no nodes of their own.',
  ],
  call: {
    name: 'countNodes',
    takes: { words: { type: 'string[]', label: 'Words', letters: 'a-z', least: 1, upTo: 10000, most: 6 } },
    gives: 'int',
    valid({ words }) {
      const odd = words.find((word) => !/^[a-z]{1,1000}$/.test(word))
      if (odd !== undefined) return `“${odd.slice(0, 12)}” is not allowed. Take 1 to 1,000 small letters from a to z for each word.`
      if (words.reduce((sum, word) => sum + word.length, 0) > 100000) return 'All words together may have 100,000 letters at most.'
    },
  },
  examples: [
    { in: { words: ['bean', 'bear', 'bee', 'owl', 'be'] }, out: 9, why: 'bean needs 4 nodes. bear shares b, e and a with it and needs one more, for r. bee needs one for its second e, and owl needs 3. be is the beginning of bean and needs nothing new. 4 + 1 + 1 + 3 = 9.' },
    { in: { words: ['tip', 'pit', 'tip'] }, out: 6, why: 'tip and pit have the same letters but not the same beginning, so they share nothing. The second tip goes along the way of the first one.' },
    { in: { words: ['o', 'oo', 'ooo'] }, out: 3, why: 'Each word is the beginning of the next one. All three lie on one way down with 3 nodes.' },
  ],
  limits: [
    { is: '1 to 10,000 words', so: 'To compare every word with all others makes 50 million pairs. That is not needed.' },
    { is: '1 to 1,000 small letters from a to z in each word', met: ({ words }) => words.some((word) => word.length === 1000) },
    { is: 'At most 100,000 letters in all', so: 'There can be no more nodes than letters.', met: ({ words }) => words.reduce((sum, word) => sum + word.length, 0) === 100000 },
  ],
  hints: [
    'Put the words of the first sample into the tree one after the other. When does a new node come up?',
    'A word walks along nodes that are there already, until one is missing. From then on every letter needs a new one.',
    'Without a tree: sort the words. Which of the words before it shares the longest beginning with a word then?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree of letters, the root on top' }, words: { type: 'grid', label: 'words, new letters in green', look: 'table' } },
    *steps({ words }) {
      const t = letterTree(), row = (i, old) => table(words, { kept: [[i, 0, old]], good: [[i, old, words[i].length]] })
      const bean = t.add('bean')
      yield { say: 'The first word is bean. Nothing is there yet, so each of its letters gets a node. That makes 4.', tree: t.draw({ good: bean.fresh }), words: row(0, 0) }
      const bear = t.add('bear')
      yield { say: 'bear shares the way b, e, a with bean. Only r is new. Now there are 5 nodes.', tree: t.draw({ kept: bear.way, good: bear.fresh }), words: row(1, 3) }
      const bee = t.add('bee')
      yield { say: 'bee leaves the way after b, e and needs one node for its second e.', tree: t.draw({ kept: bee.way, good: bee.fresh }), words: row(2, 2) }
      const owl = t.add('owl')
      yield { say: 'No word has begun with o so far. owl gets 3 nodes of its own.', tree: t.draw({ good: owl.fresh }), words: row(3, 0) }
      const be = t.add('be')
      yield { say: 'be ends in the middle of a way that is there. It needs no new node.', tree: t.draw({ kept: be.way }), words: row(4, 2) }
      yield { say: 'The empty root does not count. The other nodes make 9.', tree: t.draw({ good: range(1, t.cells.length), gone: [0] }), words: table(words) }
    },
  },
  hidden: [
    { name: 'A single letter', in: { words: ['x'] }, breaks: 'Counting the root as well. The tree has the root and one node, and only the one counts.' },
    { name: 'The same word three times', in: { words: ['lamp', 'lamp', 'lamp'] }, breaks: 'Counting all letters. The second and the third lamp need nothing new.', catches: ['Counts all letters'] },
    { name: 'The long word comes first', in: { words: ['teapot', 'tea', 'te'] }, breaks: 'Giving each word a node for its end. tea and te end on nodes that teapot has made.', catches: ['Shares nothing but equal words','Gives each word an extra node for its end'] },
    { name: 'The short word comes first', in: { words: ['sun', 'sunny', 'sunset'] }, breaks: 'Stopping where an earlier word ends. sunny goes on from the last node of sun with two new ones.', catches: ['Leaves out words that go on where another one ends'] },
    { name: 'Alike only at the end', in: { words: ['ring', 'king', 'wing'] }, breaks: 'Sharing equal endings. These words differ in the first letter, so each of them needs all four nodes.', catches: ['Joins equal letters at the same place'] },
    { name: 'Equal letters, different ways', in: { words: ['cat', 'cot', 'cut'] }, breaks: 'Keeping one node for t. There are three of them, because the ways part before it.', catches: ['Joins equal letters at the same place'] },
    { name: 'Another word in between', in: { words: ['map', 'pen', 'map', 'pen', 'mat'] }, breaks: 'Comparing a word only with the one before it in the list. map and pen take turns here.', catches: ['Compares neighbours without sorting'] },
    { name: 'The last one parts early', in: { words: ['abcd', 'abce', 'axcd'] }, breaks: 'Losing the rest of a word after the first new letter. x, c and d all need a node.', catches: ['Adds only one node for a new branch'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Any of the mistakes above. Short words share beginnings all the time.' },
    { name: 'Largest size, long words', size: 100000, make: 'worst', breaks: 'Sorting or comparing that is careless with long words. These 100 differ only in their last letters.', catches: ['Counts all letters'] },
    { name: 'Largest size, one behind the other', size: 100000, make: (r, n) => {
      const words = []
      for (let k = 1, left = n; k <= left && k <= 1000; left -= k++) words.push('z'.repeat(k))
      return { words: r.shuffle(words) }
    }, breaks: 'Expecting a new branch for each word. All 446 words lie on a single way.', catches: ['Counts all letters', 'Gives each word an extra node for its end'] },
  ],
  random(r, n) {
    if (n === undefined) return { words: r.list(r.int(1, 6), () => r.word(r.int(1, 5), r.pick(['ab', 'abc', 'ot']))) }
    return { words: r.list(Math.max(1, Math.floor(n / 10)), () => r.word(r.int(1, 10), LETTERS.slice(0, 6))) }
  },
  worst(n) {
    const long = Math.min(1000, Math.max(3, Math.floor(Math.sqrt(n) * 3.2))), many = Math.max(1, Math.floor(n / long))
    return { words: range(0, many).map((i) => 'q'.repeat(long - 2) + LETTERS[Math.floor(i / 26) % 26] + LETTERS[i % 26]) }
  },

  approaches: [
    {
      id: 'build-the-tree',
      name: 'Build the tree and count the new nodes',
      time: 'O(n)', space: 'O(n)',
      cost: 'With n letters in all words together: each letter is one step down, along a node that is there or to a new one. In the worst case every letter gets its own node.',
      idea: [
        'Begin with the root alone. Each word walks down from there, letter by letter. If there is no way for a letter, make a new node and go there.',
        'Count the nodes that are made. In the end this is the answer, since nodes are never taken away.',
      ],
      right: 'Each node stands for one beginning, namely the letters on the way to it. A word makes a node only for those of its beginnings that no earlier word had. So every different beginning is counted exactly once.',
      use: 'When the tree is needed afterwards, for example to find words while somebody types. It also works if the words come in one by one.',
      views: { tree: { type: 'tree', label: 'tree of letters, the root on top' }, word: { type: 'row', label: 'the word at hand', index: false } },
      *steps({ words }) {
        const t = letterTree()
        yield { at: 'begin', say: 'At first there is only the root, without a letter.', vars: { nodes: 0 }, tree: t.draw({ now: [0] }), word: { cells: [] } }
        for (const word of words) {
          const { way, fresh } = t.add(word), old = word.length - fresh.length
          yield { at: ['word', ...(fresh.length ? ['fresh'] : []), 'down'], say: `${word}: ${old ? `${list(word.slice(0, old))} ${old === 1 ? 'is' : 'are'} there already` : 'nothing of it is there'}. ${fresh.length ? `${list(word.slice(old))} ${fresh.length === 1 ? 'needs a new node' : 'need new nodes'}.` : 'So no node is new.'}`, vars: { nodes: t.cells.length - 1 }, tree: t.draw({ kept: way, good: fresh }), word: { cells: word, tone: { kept: range(0, old), good: range(old, word.length) } } }
        }
        yield { at: 'done', say: `All words are in. Without the root the tree has ${nodesOf(t.cells.length - 1)}.`, vars: { nodes: t.cells.length - 1 }, tree: t.draw({ gone: [0] }), word: { cells: [] } }
        return t.cells.length - 1
      },
      code: {
        python: `
def count_nodes(words):
    children = [{}]                          #@ begin
    for word in words:
        node = 0                             #@ word
        for letter in word:
            if letter not in children[node]:
                children[node][letter] = len(children)   #@ fresh
                children.append({})          #@ fresh
            node = children[node][letter]    #@ down
    return len(children) - 1                 #@ done
`,
        js: `
function countNodes(words) {
  const children = [{}];                     //@ begin
  for (const word of words) {
    let node = 0;                            //@ word
    for (const letter of word) {
      if (!(letter in children[node])) {
        children[node][letter] = children.length;   //@ fresh
        children.push({});                   //@ fresh
      }
      node = children[node][letter];         //@ down
    }
  }
  return children.length - 1;                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int countNodes(String[] words) {
    List<int[]> children = new ArrayList<>();
    children.add(new int[26]);               //@ begin
    for (String word : words) {
      int node = 0;                          //@ word
      for (char letter : word.toCharArray()) {
        int[] ways = children.get(node);
        if (ways[letter - 'a'] == 0) {
          ways[letter - 'a'] = children.size();   //@ fresh
          children.add(new int[26]);         //@ fresh
        }
        node = ways[letter - 'a'];           //@ down
      }
    }
    return children.size() - 1;              //@ done
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

int countNodes(const vector<string>& words) {
  vector<array<int, 26>> children(1);        //@ begin
  for (const string& word : words) {
    int node = 0;                            //@ word
    for (char letter : word) {
      if (!children[node][letter - 'a']) {
        children[node][letter - 'a'] = children.size();   //@ fresh
        children.push_back({});             //@ fresh
      }
      node = children[node][letter - 'a'];   //@ down
    }
  }
  return children.size() - 1;                //@ done
}
`,
      },
    },
    {
      id: 'sort-and-compare',
      name: 'Sort, and compare each word with the one before',
      time: 'O(n log w)', space: 'O(w)', growth: false,
      cost: 'With n letters in w words: sorting compares words, and each word takes part about log w times, never with more letters than it has. Then one walk over all words is enough.',
      idea: [
        'Sort the words like in a dictionary. Words with the same beginning stand next to each other then.',
        'So each word shares the most with the word right before it. Count the letters at the beginning that are equal in both. All other letters of the word need a new node.',
      ],
      right: 'If an earlier word shares the first k letters with this one, every word between the two in the sorted list begins with these k letters as well, and so does the one right before. So no earlier word shares more than the neighbour does, and only the letters behind that are new.',
      use: 'When only the number is wanted. It needs hardly any memory besides the list, while a tree takes several bytes for each letter.',
      views: { words: { type: 'grid', label: 'sorted words, new letters in green', look: 'table' } },
      *steps({ words }) {
        const sorted = [...words].sort(), fresh = []
        let nodes = 0
        yield { at: 'sort', say: `Sort the ${sorted.length === 1 ? 'words. There is only one' : `${sorted.length} words like in a dictionary`}.`, vars: { nodes }, words: table(sorted) }
        for (const [i, word] of sorted.entries()) {
          const before = sorted[i - 1] ?? '', shared = sharedBy(before, word), more = word.length - shared
          nodes += more
          fresh.push([i, shared, word.length])
          yield { at: ['compare', 'add'], say: i ? `${before} and ${word} share ${shared ? list(word.slice(0, shared)) : 'nothing at the beginning'}. ${more ? `${list(word.slice(shared))} ${more === 1 ? 'needs a new node' : 'need new nodes'}.` : 'Nothing is new.'}` : `${word} is the first word. All its letters need a node.`, vars: { shared, nodes }, words: table(sorted, { kept: [[i - 1, 0, shared], [i, 0, shared]], good: [[i, shared, word.length]] }) }
        }
        yield { at: 'done', say: `That was the last word. The tree needs ${nodesOf(nodes)}.`, vars: { nodes }, words: table(sorted, { good: fresh }) }
        return nodes
      },
      code: {
        python: `
def count_nodes(words):
    nodes, before = 0, ""
    for word in sorted(words):               #@ sort
        shared = 0
        while shared < len(before) and before[shared:shared + 1] == word[shared:shared + 1]:
            shared += 1                      #@ compare
        nodes += len(word) - shared          #@ add
        before = word
    return nodes                             #@ done
`,
        js: `
function countNodes(words) {
  let nodes = 0, before = '';
  for (const word of [...words].sort()) {    //@ sort
    let shared = 0;                          //@ compare
    while (shared < before.length && before[shared] === word[shared]) shared++;
    nodes += word.length - shared;           //@ add
    before = word;
  }
  return nodes;                              //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int countNodes(String[] words) {
    String[] sorted = words.clone();
    Arrays.sort(sorted);                     //@ sort
    int nodes = 0;
    String before = "";
    for (String word : sorted) {
      int shared = 0, most = Math.min(before.length(), word.length());   //@ compare
      while (shared < most && before.charAt(shared) == word.charAt(shared)) shared++;
      nodes += word.length() - shared;       //@ add
      before = word;
    }
    return nodes;                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int countNodes(const vector<string>& words) {
  vector<string> sorted = words;
  sort(sorted.begin(), sorted.end());        //@ sort
  int nodes = 0;
  string before;
  for (const string& word : sorted) {
    size_t shared = 0;                       //@ compare
    while (shared < before.size() && before[shared] == word[shared]) shared++;
    nodes += word.size() - shared;           //@ add
    before = word;
  }
  return nodes;                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts all letters',
      js: `
function countNodes(words) {
  return words.reduce((sum, word) => sum + word.length, 0);
}
`,
    },
    {
      name: 'Shares nothing but equal words',
      js: `
function countNodes(words) {
  return [...new Set(words)].reduce((sum, word) => sum + word.length, 0);
}
`,
    },
    {
      name: 'Joins equal letters at the same place',
      js: `
function countNodes(words) {
  const nodes = new Set();
  for (const word of words) [...word].forEach((letter, k) => nodes.add(letter + k));
  return nodes.size;
}
`,
    },
    {
      name: 'Compares neighbours without sorting',
      js: `
function countNodes(words) {
  let nodes = 0, before = '';
  for (const word of words) {
    let shared = 0;
    while (shared < before.length && before[shared] === word[shared]) shared++;
    nodes += word.length - shared;
    before = word;
  }
  return nodes;
}
`,
    },
    {
      name: 'Gives each word an extra node for its end',
      js: `
function countNodes(words) {
  const children = [{}];
  for (const word of words) {
    let node = 0;
    for (const letter of word.slice(0, -1) + word.at(-1).toUpperCase()) {
      if (!(letter in children[node])) { children[node][letter] = children.length; children.push({}); }
      node = children[node][letter];
    }
  }
  return children.length - 1;
}
`,
    },
    {
      name: 'Leaves out words that go on where another one ends',
      js: `
function countNodes(words) {
  const children = [{}], ends = new Set();
  for (const word of words) {
    let node = 0;
    for (const letter of word) {
      if (ends.has(node)) break;
      if (!(letter in children[node])) { children[node][letter] = children.length; children.push({}); }
      node = children[node][letter];
    }
    ends.add(node);
  }
  return children.length - 1;
}
`,
    },
    {
      name: 'Adds only one node for a new branch',
      js: `
function countNodes(words) {
  let nodes = 0, before = '';
  for (const word of [...words].sort()) {
    let shared = 0;
    while (shared < before.length && before[shared] === word[shared]) shared++;
    nodes += shared ? Math.min(1, word.length - shared) : word.length;
    before = word;
  }
  return nodes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the letters', text: 'The tree is there to save nodes: a beginning that several words share is stored only once. So the sum of all lengths is too much as soon as two words begin alike.', wrong: 'Counts all letters', shows: { words: ['hat', 'ham'] } },
    { title: 'Sharing a node between different ways', text: 'Two nodes with the same letter at the same depth are still two nodes if the ways to them differ. Otherwise the tree would know words that nobody put in.', wrong: 'Joins equal letters at the same place', shows: { words: ['dig', 'bag'] } },
    { title: 'Comparing in the order of the list', text: 'The word before says what is new only if the words are sorted. In any other order an earlier word can share much more.', wrong: 'Compares neighbours without sorting', shows: { words: ['fox', 'cow', 'fog'] } },
    { title: 'Making a node for the end', text: 'A word may end on any node, also in the middle of a longer word. A mark on this node is enough, nothing has to be added below it.', wrong: 'Gives each word an extra node for its end', shows: { words: ['car', 'carpet'] } },
  ],
  questions: [
    { q: 'What does a node cost in memory?', a: 'With a field of 26 numbers it takes 104 bytes, and most of them stay empty. A small map for each node holds only the letters that are there. That is why it is good to know the number of nodes before.' },
    { q: 'Can the tree be made smaller?', a: 'Ways without a branch can be drawn together into one node with several letters. Then there are fewer than twice as many nodes as words. If equal endings are shared too, it is no tree any more but a graph, and it gets smaller still.' },
    { q: 'Could all beginnings go into a set?', a: 'Yes, its size is the answer. But a word with 1,000 letters has 1,000 beginnings with half a million letters together. For long words that takes far more time and memory than the tree.' },
  ],
  related: ['count-words-with-a-given-beginning', 'word-store-as-a-tree-of-letters', 'is-any-number-the-start-of-another', 'show-all-words-on-a-board-with-the-fewest-moves'],
}
