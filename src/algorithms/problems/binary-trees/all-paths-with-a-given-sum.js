// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// Chapters one behind the other without a choice, at most 480, then the rest in full levels.
function deep(n, page) {
  const long = n < 4 ? n : Math.min(480, n >> 1), cells = [1]
  for (let i = 1; i < long; i++) cells.push(1, null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push(page(i))
  return cells
}
// The numbers of the pages on the way from the first chapter to each chapter.
function sumsOf(cells) {
  const kids = kidsOf(cells), sums = cells.slice()
  cells.forEach((v, i) => { for (const k of kids[i]) if (k !== null) sums[k] = sums[i] + cells[k] })
  return sums
}
const ends = (cells) => { const kids = kidsOf(cells); return cells.map((_, i) => i).filter((i) => cells[i] !== null && kids[i].every((k) => k === null)) }
const pagesOf = (n) => `${n} ${n === 1 ? 'page' : 'pages'}`

export default {
  rank: 473,
  title: 'All ways to a leaf with a given sum',
  known: ['backtracking'],
  also: ['path sum ii', 'all root to leaf paths with sum', 'list every path that adds up to a target'],
  level: 'medium',
  sections: ['backtracking'],
  tags: ['tree', 'backtracking', 'depth-first search', 'breadth-first search', 'recursion'],
  topics: ['trees', 'stacks'],
  about: 'In a story book the reader decides how it goes on. List every way through the book that has exactly the pages you want.',

  task: [
    'A story book is a binary tree of chapters. The story begins at the `root`, and at the end of a chapter you choose between at most two that follow. The value of a chapter says how many pages it has, at least 1. A chapter that nothing follows ends the story.',
    'You want to read exactly `pages` pages, from the first chapter to an end. Return every way through the book that fits, each as the list of its page numbers from the first chapter on. The order of the ways does not matter. If none fits, or the book has no chapter, the answer is empty. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'readingsOfLength',
    takes: {
      root: { type: 'tree', label: 'Pages of the chapters', min: 1, max: 1000, least: 0, upTo: 5000, most: 11 },
      pages: { type: 'int', label: 'Pages you want to read', min: 1, max: 500000 },
    },
    gives: 'int[][]',
  },
  same: 'any order',
  examples: [
    { in: { root: [6, 5, 11, 10, 3, null, 4, null, null, 7, 9, 2], pages: 21 }, out: [[6, 5, 10], [6, 5, 3, 7]], why: '6 + 5 + 10 and 6 + 5 + 3 + 7 are both 21. After 6, 11, 4 you have read 21 pages too, but the story goes on with the 2.' },
    { in: { root: [2, 4, 4, 1, 3, 1], pages: 7 }, out: [[2, 4, 1], [2, 4, 1]], why: 'Two different ways can have the same page numbers. Both count.' },
    { in: { root: [9, 3, 5], pages: 9 }, out: [], why: 'The first chapter alone has 9 pages, but it is no end. The two ways have 12 and 14 pages.' },
  ],
  limits: [
    { is: '0 to 5,000 chapters', so: 'One walk through the book has to do. The answer itself can be long, because it repeats the same beginnings again and again.' },
    { is: 'At most 500 levels', so: 'A way has 500 chapters at most. If you copy it at each chapter, you copy up to 2.5 million numbers.', met: ({ root }) => levels(root) === 500 },
    { is: '1 to 1,000 pages in a chapter, up to 500,000 in all', so: 'No chapter is empty, so the sum only grows. Once it is too large, that way is lost.', met: ({ root, pages }) => pages === 500000 && root.includes(1000) },
  ],
  hints: [
    'To check a way you need the number of pages that are still missing. To hand it in you also need the chapters. What do you carry along through the book?',
    'Two ways that part only at the end have the same beginning. Do you have to write it down twice while you search?',
    'Use a single list. Write a chapter down when you enter it. What has to happen with it when you leave, and what must you hand in at an end that fits: the list, or a copy?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the book: pages of each chapter' }, answer: { type: 'grid', label: 'answer' } },
    *steps({ root: cells, pages }) {
      const draw = (say, tone, rows = []) => ({ say, tree: { cells, tone }, answer: { rows, tone: { good: rows.length ? rows.at(-1).map((_, c) => [rows.length - 1, c]) : [] } } })
      yield draw(`A book with nine chapters. It begins with 6 pages, and after each chapter you choose left or right. You want to read exactly ${pages}.`, { now: [0] })
      yield draw('The story ends in a chapter with nothing below it: 10, 7, 9 and 2.', { pair: [3, 9, 10, 11] })
      yield draw('6 + 5 + 10 = 21, and the 10 is an end. This way belongs into the answer, with all its chapters.', { good: [0, 1, 3] }, [[6, 5, 10]])
      yield draw('6 + 5 + 3 + 7 = 21 as well. All ways that fit are wanted, also longer ones.', { good: [0, 1, 4, 9] }, [[6, 5, 10], [6, 5, 3, 7]])
      yield draw('6 + 11 + 4 = 21 does not count. The story goes on with the 2, and then it has 23 pages.', { bad: [0, 2, 6] }, [[6, 5, 10], [6, 5, 3, 7]])
      yield draw('6, 5, 3, 9 has 23 pages too. So the answer has two ways.', { bad: [10], good: [3, 9], pair: [0, 1, 4] }, [[6, 5, 10], [6, 5, 3, 7]])
    },
  },
  hidden: [
    { name: 'No chapter', in: { root: [], pages: 5 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One chapter that fits', in: { root: [5], pages: 5 }, breaks: 'Code that puts the list itself into the answer, not a copy.', catches: ['Puts the list itself into the answer, not a copy'] },
    { name: 'One chapter, too short', in: { root: [5], pages: 6 }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Every way fits', in: { root: [1, 2, 2, 3, 3, 3, 3], pages: 6 }, breaks: 'Code that turns back at an end that fits without crossing it out.', catches: ['Puts the list itself into the answer, not a copy', 'Turns back at an end that fits without crossing it out', 'Stops after the first way that fits'] },
    { name: 'Right number, but no end', in: { root: [3, 4, 4, 2, null, null, 5], pages: 7 }, breaks: 'Code that takes every chapter where the pages are used up.', catches: ['Takes every chapter where the pages are used up'] },
    { name: 'Two ends side by side', in: { root: [4, 6, 9, 2, 2, 1, 1], pages: 12 }, breaks: 'Code that stops after the first way that fits.', catches: ['Puts the list itself into the answer, not a copy', 'Turns back at an end that fits without crossing it out', 'Stops after the first way that fits'] },
    { name: 'Chapters with a single choice', in: { root: [1, null, 2, 3, null, null, 4], pages: 10 }, breaks: 'Code that puts the list itself into the answer, not a copy.', catches: ['Puts the list itself into the answer, not a copy'] },
    { name: 'A fit on the far right only', in: { root: [2, 8, 3, 9, 1, 7, 5], pages: 10 }, breaks: 'Code that takes every chapter where the pages are used up.', catches: ['Puts the list itself into the answer, not a copy', 'Takes every chapter where the pages are used up'] },
    { name: '500 chapters with 1,000 pages', in: { root: [1000, ...Array.from({ length: 997 }, (_, i) => (i % 2 ? null : 1000))], pages: 500000 }, breaks: 'Code that puts the list itself into the answer, not a copy.', catches: ['Puts the list itself into the answer, not a copy'] },
    { name: 'A book with one page', in: { root: [1], pages: 1 }, breaks: 'Code that only looks at chapters that have another one before them.', catches: ['Puts the list itself into the answer, not a copy'] },
    { name: 'Random, size 5,000', size: 5000, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.' },
    { name: 'Hardest, size 5,000', size: 5000, make: 'worst', breaks: 'Code that turns back at an end that fits without crossing it out, or that stops after the first way that fits.', catches: ['Puts the list itself into the answer, not a copy', 'Turns back at an end that fits without crossing it out', 'Takes every chapter where the pages are used up', 'Stops after the first way that fits'] },
  ],
  random(r, n = r.int(0, 11)) {
    const cells = r.tree(n, 1, n > 11 ? 60 : 5), sums = sumsOf(cells)
    return { root: cells, pages: n && r.chance(0.8) ? sums[r.pick(ends(cells))] : r.int(1, 20) }
  },
  // Up to 600 chapters about half of all ends fit. With more the answer would get too long.
  worst(n) {
    const cells = deep(n, n > 600 ? (i) => 1 + ((i * 7) % 11) : () => 1), sums = sumsOf(cells)
    return { root: cells, pages: sums[ends(cells).at(-1)] }
  },

  approaches: [
    {
      id: 'copies',
      name: 'Give each chapter its own copy of the way',
      time: 'O(n · h)', space: 'O(h²)',
      cost: 'At each of the n chapters the whole way is copied, up to h numbers in a book with h levels. The copies of all open chapters are in memory: 1 + 2 + … + h numbers.',
      idea: [
        'When you enter a chapter, take the list of the chapters before it, copy it and add the new one at the end. The number of pages that are left shrinks by its value.',
        'Hand this list on to both chapters that may follow. Each of them makes a new copy, so nobody can spoil the list of anybody else. At an end with no pages left the list is a part of the answer.',
      ],
      right: 'Each chapter gets the list of the only way that leads to it, plus itself. This is true for the first chapter, and it is handed on from one to the next. So at every end the list is the whole way, and the pages left are the wanted ones minus its sum. If that is 0, the way fits, otherwise it does not.',
      use: 'When the books are small or the ways are changed later on. You need not think about crossing anything out.',
      views: { tree: { type: 'tree', label: 'the book, below: pages left' }, lists: { type: 'grid', label: 'one list for each open chapter' }, found: { type: 'grid', label: 'found' } },
      *steps({ root: cells, pages }) {
        const kids = kidsOf(cells), lists = [], open = [], done = [], found = [], notes = {}
        let copied = 0
        const draw = (at, say, tone = {}, vars = {}, look = 'now') => ({
          at, say, vars: { ...vars, 'numbers written': copied }, tree: { cells, tone: { kept: done, pair: open, ...tone }, notes: { ...notes } },
          lists: { rows: lists, tone: lists.length && look ? { [look]: lists.at(-1).map((_, c) => [lists.length - 1, c]) } : {} }, found: { rows: found, tone: { good: found.flatMap((w, r) => w.map((_, c) => [r, c])) } },
        })
        yield draw('begin', cells.length ? `Wanted are ways with ${pagesOf(pages)}. Begin in front of the first chapter with an empty list.` : 'The book has no chapter, so there is no way through it.')
        function* read(i, before, rest) {
          const way = [...before, cells[i]]
          copied += way.length
          rest -= cells[i]
          notes[i] = rest
          lists.push(way)
          yield draw('copy', before.length ? `Copy ${before.length === 1 ? 'the list of the chapter before' : `the ${before.length} numbers from before`} and add ${cells[i]}. ${rest < 0 ? `That is ${pagesOf(-rest)} too many.` : `Pages left: ${rest}.`}` : `The first list holds only ${cells[i]}. Pages left: ${rest}.`, { now: [i] }, { rest })
          const below = kids[i].filter((k) => k !== null)
          if (!below.length) {
            if (rest === 0) found.push(way)
            yield draw(rest === 0 ? ['end', 'keep'] : 'end', rest === 0 ? `The story ends at ${cells[i]} and no page is left. The list goes into the answer as it is.` : `The story ends at ${cells[i]}, but ${rest < 0 ? `it had ${pagesOf(-rest)} too many` : `${pagesOf(rest)} ${rest === 1 ? 'is' : 'are'} missing`}. This way does not fit.`, rest === 0 ? { good: [...open, i], pair: [] } : { bad: [i] }, { rest }, rest === 0 ? 'good' : 'bad')
          } else {
            open.push(i)
            for (const [n, k] of below.entries()) {
              if (n) yield draw('down', `Back at ${cells[i]}. Its own list is untouched, so the right side can copy it too.`, { now: [i], pair: open.slice(0, -1) }, { rest })
              yield* read(k, way, rest)
            }
            open.pop()
          }
          lists.pop()
          done.push(i)
          delete notes[i]
        }
        if (cells.length) yield* read(0, [], pages)
        yield draw('done', found.length ? `The whole book is read. ${found.length === 1 ? 'One way fits' : `${found.length} ways fit`}, and ${copied} numbers were written for that.` : 'No way through the book fits, so the answer is empty.')
        return found
      },
      code: {
        python: `
def readings_of_length(root, pages):
    found = []

    def read(node, before, rest):
        if not node:
            return
        way = before + [node.value]            #@ copy
        rest -= node.value
        if not node.left and not node.right and rest == 0:    #@ end
            found.append(way)                  #@ keep
        read(node.left, way, rest)             #@ down
        read(node.right, way, rest)            #@ down

    read(root, [], pages)                      #@ begin
    return found                               #@ done
`,
        js: `
function readingsOfLength(root, pages) {
  const found = [];
  function read(node, before, rest) {
    if (!node) return;
    const way = before.concat(node.value);                          //@ copy
    rest -= node.value;
    if (!node.left && !node.right && rest === 0) found.push(way);   //@ end keep
    read(node.left, way, rest);                                     //@ down
    read(node.right, way, rest);                                    //@ down
  }
  read(root, [], pages);                                            //@ begin
  return found;                                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> readingsOfLength(TreeNode root, int pages) {
    List<List<Integer>> found = new ArrayList<>();
    read(root, new ArrayList<>(), pages, found);                          //@ begin
    return found;                                                         //@ done
  }

  static void read(TreeNode node, List<Integer> before, int rest,
                   List<List<Integer>> found) {
    if (node == null) return;
    List<Integer> way = new ArrayList<>(before);                          //@ copy
    way.add(node.value);                                                  //@ copy
    rest -= node.value;
    if (rest == 0 && node.left == null && node.right == null) found.add(way);   //@ end keep
    read(node.left, way, rest, found);                                    //@ down
    read(node.right, way, rest, found);                                   //@ down
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void read(TreeNode* node, const vector<int>& before, int rest, vector<vector<int>>& found) {
  if (!node) return;
  vector<int> way = before;                                               //@ copy
  way.push_back(node->value);                                             //@ copy
  rest -= node->value;
  if (!node->left && !node->right && rest == 0) found.push_back(way);     //@ end keep
  read(node->left, way, rest, found);                                     //@ down
  read(node->right, way, rest, found);                                    //@ down
}

vector<vector<int>> readingsOfLength(TreeNode* root, int pages) {
  vector<vector<int>> found;
  read(root, {}, pages, found);                                           //@ begin
  return found;                                                           //@ done
}
`,
      },
    },
    {
      id: 'climb-back',
      name: 'Note where you came from, climb back at the end',
      time: 'O(n + k · h)', space: 'O(n)',
      cost: 'One entry for each of the n chapters. Only for the k ways that fit you climb back over up to h levels.',
      idea: [
        'Most ways do not fit, so do not write them down at all. Keep one list with all chapters you have reached. An entry holds the chapter, the pages that are left, and the place of the entry it came from.',
        'Go through the list from front to back. A chapter adds the ones that follow it at the end of the list. At an end that fits jump from entry to entry back to the first one and read the way off, from back to front.',
      ],
      right: 'Every entry has exactly one entry before it, just as every chapter has exactly one chapter above it. So climbing back can only find the way that really led there. No chapter is missed, because each one that is reached puts the following ones into the list.',
      use: 'When few ways fit, or when the walk goes level by level and there is no list to cross out from. Searches for a shortest way in a graph find it back like this.',
      views: { tree: { type: 'tree', label: 'the book, below: pages left' }, chapter: { type: 'row', label: 'list: the chapters reached so far' }, before: { type: 'row', label: 'before: the place you came from', index: false }, found: { type: 'grid', label: 'found' } },
      *steps({ root: cells, pages }) {
        const kids = kidsOf(cells), list = cells.length ? [[0, pages - cells[0], -1]] : [], found = []
        const draw = (at, say, tone = {}, mark = {}, vars = {}) => ({
          at, say, vars, tree: { cells, tone, notes: Object.fromEntries(list.map(([i, r]) => [i, r])) },
          chapter: { cells: list.map(([i]) => cells[i]), tone: mark }, before: { cells: list.map(([, , b]) => (b < 0 ? '-' : b)), tone: mark },
          found: { rows: found, tone: { good: found.flatMap((w, r) => w.map((_, c) => [r, c])) } },
        })
        const seen = (at) => list.slice(0, at).map(([i]) => i), wait = (at) => list.slice(at).map(([i]) => i)
        yield draw('begin', cells.length ? `The first entry is the chapter ${cells[0]}. ${pages} - ${cells[0]} = ${pages - cells[0]} pages are left, and nothing came before it.` : 'The book has no chapter, so the list stays empty.', { pair: wait(0) }, { pair: cells.length ? [0] : [] })
        for (let at = 0; at < list.length; at++) {
          const [i, rest] = list[at], below = kids[i].filter((k) => k !== null)
          if (below.length) {
            for (const k of below) list.push([k, rest - cells[k], at])
            const places = below.map((_, n) => list.length - below.length + n)
            yield draw('add', `Place ${at} is ${cells[i]}. ${below.length === 2 ? `${cells[below[0]]} and ${cells[below[1]]} follow` : `${cells[below[0]]} follows`}. Note in ${below.length === 2 ? 'both entries' : 'the entry'} that you came from place ${at}.`, { kept: seen(at), pair: wait(at + 1), now: [i] }, { now: [at], pair: places }, { at, rest })
            continue
          }
          if (rest !== 0) { yield draw('look', `Place ${at} is ${cells[i]}. The story ends here, but ${rest < 0 ? `with ${pagesOf(-rest)} too many` : `${pagesOf(rest)} ${rest === 1 ? 'is' : 'are'} missing`}. Nothing to write down.`, { kept: seen(at), pair: wait(at + 1), bad: [i] }, { bad: [at] }, { at, rest }); continue }
          const way = []
          for (let p = at; p >= 0; p = list[p][2]) way.unshift(p)
          found.push(way.map((p) => cells[list[p][0]]))
          yield draw(['look', 'climb'], `Place ${at} is ${cells[i]}: an end with no page left. ${way.length > 1 ? `Climb back over the places ${way.slice(0, -1).reverse().join(', ')} and read the way off.` : 'It is the first chapter, so it is the whole way.'}`, { kept: seen(at), pair: wait(at + 1), good: way.map((p) => list[p][0]) }, { good: way }, { at, rest })
        }
        yield draw('done', found.length ? `The list is through. ${found.length === 1 ? 'Only one way' : `Only ${found.length} ways`} had to be written down.` : 'No end had the right number of pages. The answer is empty.')
        return found
      },
      code: {
        python: `
def readings_of_length(root, pages):
    found = []
    reached = [(root, pages - root.value, -1)] if root else []      #@ begin
    for at, (node, rest, _) in enumerate(reached):
        for child in (node.left, node.right):
            if child:
                reached.append((child, rest - child.value, at))     #@ add
        if not node.left and not node.right and rest == 0:          #@ look
            way, place = [], at
            while place >= 0:
                way.append(reached[place][0].value)                 #@ climb
                place = reached[place][2]                           #@ climb
            found.append(way[::-1])
    return found                                                    #@ done
`,
        js: `
function readingsOfLength(root, pages) {
  const found = [];
  const list = root ? [{ node: root, rest: pages - root.value, before: -1 }] : [];  //@ begin
  for (let at = 0; at < list.length; at++) {
    const { node, rest } = list[at];
    for (const child of [node.left, node.right]) {
      if (child) list.push({ node: child, rest: rest - child.value, before: at });  //@ add
    }
    if (!node.left && !node.right && rest === 0) {                                  //@ look
      const way = [];
      for (let place = at; place >= 0; place = list[place].before) {                //@ climb
        way.push(list[place].node.value);                                           //@ climb
      }
      found.push(way.reverse());
    }
  }
  return found;                                                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static class Entry {
    final TreeNode node;
    final int rest, before;
    Entry(TreeNode node, int rest, int before) {
      this.node = node;
      this.rest = rest;
      this.before = before;
    }
  }

  static List<List<Integer>> readingsOfLength(TreeNode root, int pages) {
    List<List<Integer>> found = new ArrayList<>();
    List<Entry> list = new ArrayList<>();
    if (root != null) list.add(new Entry(root, pages - root.value, -1));             //@ begin
    for (int at = 0; at < list.size(); at++) {
      TreeNode node = list.get(at).node;
      int rest = list.get(at).rest;
      for (TreeNode child : new TreeNode[] {node.left, node.right}) {
        if (child != null) list.add(new Entry(child, rest - child.value, at));       //@ add
      }
      if (node.left == null && node.right == null && rest == 0) {                    //@ look
        List<Integer> way = new ArrayList<>();
        for (int place = at; place >= 0; place = list.get(place).before) {           //@ climb
          way.add(list.get(place).node.value);                                       //@ climb
        }
        Collections.reverse(way);
        found.add(way);
      }
    }
    return found;                                                                    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Entry { TreeNode* node; int rest; int before; };

vector<vector<int>> readingsOfLength(TreeNode* root, int pages) {
  vector<vector<int>> found;
  vector<Entry> list;
  if (root) list.push_back({root, pages - root->value, -1});                 //@ begin
  for (int at = 0; at < (int)list.size(); at++) {
    TreeNode* node = list[at].node;
    int rest = list[at].rest;
    for (TreeNode* child : {node->left, node->right}) {
      if (child) list.push_back({child, rest - child->value, at});           //@ add
    }
    if (!node->left && !node->right && rest == 0) {                          //@ look
      vector<int> way;
      for (int place = at; place >= 0; place = list[place].before) {         //@ climb
        way.push_back(list[place].node->value);                              //@ climb
      }
      reverse(way.begin(), way.end());
      found.push_back(way);
    }
  }
  return found;                                                              //@ done
}
`,
      },
    },
    {
      id: 'one-list',
      name: 'One list, crossed out on the way back',
      time: 'O(n + k · h)', space: 'O(h)',
      cost: 'Each of the n chapters is written down once and crossed out once. Copies are made only for the k ways that fit, with up to h numbers each. Besides the answer there is a single list.',
      idea: [
        'Keep one single list for the whole search. Enter a chapter: write it at the end of the list. Leave it: cross it out again. So the list always shows the way from the beginning to where you are.',
        'A chapter with more pages than you have left need not be opened at all. At an end with no page left put a **copy** of the list into the answer, because the list itself goes on changing.',
      ],
      right: 'When you leave a chapter, everything that was written below it has been crossed out before. So the list is again what it was when you came in, and the other side starts with the right beginning. A chapter that is too long can be skipped with all that follows it: every chapter has at least one page, so the sum never gets smaller again.',
      use: 'The usual way to list all solutions of something: write down, go on, take back. It is called backtracking.',
      views: { tree: { type: 'tree', label: 'the book, below: pages left' }, way: { type: 'row', label: 'way: the only list', index: false }, found: { type: 'grid', label: 'found: copies' } },
      *steps({ root: cells, pages }) {
        const kids = kidsOf(cells), open = [], done = [], found = [], notes = {}
        const draw = (at, say, tone = {}, mark = {}, vars = {}) => ({
          at, say, vars, tree: { cells, tone: { kept: done, pair: open, ...tone }, notes: { ...notes } }, way: { cells: open.map((i) => cells[i]), tone: mark },
          found: { rows: found, tone: { good: found.flatMap((w, r) => w.map((_, c) => [r, c])) } },
        })
        const last = () => [open.length - 1], fits = (i, rest) => cells[i] <= rest
        yield draw('begin', cells.length ? `Wanted are ways with ${pagesOf(pages)}. The list is empty, and it stays the only one.` : 'The book has no chapter, so there is no way through it.')
        function* read(i, rest) {
          const v = cells[i], below = kids[i].filter((k) => k !== null)
          if (!fits(i, rest)) { yield draw('skip', `${open.length ? `Next would be ${v}, but ${rest ? `only ${pagesOf(rest)}` : 'no page'} ${rest < 2 ? 'is' : 'are'} left` : `The first chapter has ${pagesOf(v)}, more than you want`}. ${below.length ? 'Leave it out, with all that follows.' : rest === 0 ? 'The number was reached before the end, so this way does not fit.' : 'Do not open it.'}`, { bad: [i] }, {}, { rest }); done.push(i); return }
          open.push(i)
          rest -= v
          notes[i] = rest
          if (below.length) yield draw(['write', 'down'], `Write down ${v}. Pages left: ${rest}. Go on with ${below.map((k) => cells[k]).join(', then ')}.`, { now: [i], pair: open.slice(0, -1) }, { now: last() }, { rest })
          else {
            if (rest === 0) found.push(open.map((k) => cells[k]))
            yield draw(['write', 'fits', ...(rest === 0 ? ['keep'] : [])], rest === 0 ? `Write down ${v}. The story ends and no page is left. Copy the list into the answer.` : `Write down ${v}. The story ends, but ${pagesOf(rest)} ${rest === 1 ? 'is' : 'are'} missing.`, rest === 0 ? { good: [...open], pair: [] } : { bad: [i], pair: open.slice(0, -1) }, rest === 0 ? { good: open.map((_, k) => k) } : { bad: last() }, { rest })
          }
          for (const k of below) yield* read(k, rest)
          yield draw('erase', `${below.length ? `Everything below ${v} is read` : `Leave ${v}`}. Cross it out, ${open.length > 1 ? `and the list ends with ${cells[open.at(-2)]} again.` : 'and the list is empty as in the beginning.'}`, { now: [i], pair: open.slice(0, -1) }, { gone: last() }, { rest })
          open.pop()
          delete notes[i]
          done.push(i)
        }
        if (cells.length) yield* read(0, pages)
        yield draw('done', found.length ? `The book is through. ${found.length === 1 ? 'One copy is' : `${found.length} copies are`} the answer.` : 'No way fits, so the answer is empty.')
        return found
      },
      code: {
        python: `
def readings_of_length(root, pages):
    found, way = [], []

    def read(node, rest):
        if not node or node.value > rest:
            return                          #@ skip
        way.append(node.value)              #@ write
        rest -= node.value
        if not node.left and not node.right and rest == 0:    #@ fits
            found.append(way[:])            #@ keep
        read(node.left, rest)               #@ down
        read(node.right, rest)              #@ down
        way.pop()                           #@ erase

    read(root, pages)                       #@ begin
    return found                            #@ done
`,
        js: `
function readingsOfLength(root, pages) {
  const found = [], way = [];
  function read(node, rest) {
    if (!node || node.value > rest) return;                                 //@ skip
    way.push(node.value);                                                   //@ write
    rest -= node.value;
    if (!node.left && !node.right && rest === 0) found.push(way.slice());   //@ fits keep
    read(node.left, rest);                                                  //@ down
    read(node.right, rest);                                                 //@ down
    way.pop();                                                              //@ erase
  }
  read(root, pages);                                                        //@ begin
  return found;                                                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> found;
  static List<Integer> way;

  static List<List<Integer>> readingsOfLength(TreeNode root, int pages) {
    found = new ArrayList<>();
    way = new ArrayList<>();
    read(root, pages);                                     //@ begin
    return found;                                          //@ done
  }

  static void read(TreeNode node, int rest) {
    if (node == null || node.value > rest) return;         //@ skip
    way.add(node.value);                                   //@ write
    rest -= node.value;
    if (node.left == null && node.right == null && rest == 0) {   //@ fits
      found.add(new ArrayList<>(way));                     //@ keep
    }
    read(node.left, rest);                                 //@ down
    read(node.right, rest);                                //@ down
    way.remove(way.size() - 1);                            //@ erase
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void read(TreeNode* node, int rest, vector<int>& way, vector<vector<int>>& found) {
  if (!node || node->value > rest) return;                                //@ skip
  way.push_back(node->value);                                             //@ write
  rest -= node->value;
  if (!node->left && !node->right && rest == 0) found.push_back(way);     //@ fits keep
  read(node->left, rest, way, found);                                     //@ down
  read(node->right, rest, way, found);                                    //@ down
  way.pop_back();                                                         //@ erase
}

vector<vector<int>> readingsOfLength(TreeNode* root, int pages) {
  vector<vector<int>> found;
  vector<int> way;
  read(root, pages, way, found);                                          //@ begin
  return found;                                                           //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the list itself into the answer, not a copy',
      js: `
function readingsOfLength(root, pages) {
  const found = [], way = [];
  function read(node, rest) {
    if (!node) return;
    way.push(node.value);
    if (!node.left && !node.right && rest === node.value) found.push(way);
    read(node.left, rest - node.value);
    read(node.right, rest - node.value);
    way.pop();
  }
  read(root, pages);
  return found;
}
`,
    },
    {
      name: 'Turns back at an end that fits without crossing it out',
      js: `
function readingsOfLength(root, pages) {
  const found = [], way = [];
  function read(node, rest) {
    if (!node) return;
    way.push(node.value);
    if (!node.left && !node.right && rest === node.value) {
      found.push([...way]);
      return;
    }
    read(node.left, rest - node.value);
    read(node.right, rest - node.value);
    way.pop();
  }
  read(root, pages);
  return found;
}
`,
    },
    {
      name: 'Takes every chapter where the pages are used up',
      js: `
function readingsOfLength(root, pages) {
  const found = [];
  function read(node, way, rest) {
    if (!node) return;
    way = [...way, node.value];
    rest -= node.value;
    if (rest === 0) found.push(way);
    read(node.left, way, rest);
    read(node.right, way, rest);
  }
  read(root, [], pages);
  return found;
}
`,
    },
    {
      name: 'Stops after the first way that fits',
      js: `
function readingsOfLength(root, pages) {
  function read(node, way, rest) {
    if (!node) return null;
    way = [...way, node.value];
    rest -= node.value;
    if (!node.left && !node.right) return rest === 0 ? way : null;
    return read(node.left, way, rest) || read(node.right, way, rest);
  }
  const way = read(root, [], pages);
  return way ? [way] : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Handing in the list and not a copy', text: 'In JavaScript, Python and Java the answer then holds the same list several times. The search goes on and crosses everything out, so in the end the answer is full of empty lists.', wrong: 'Puts the list itself into the answer, not a copy', shows: { root: [3, 2, 2], pages: 5 } },
    { title: 'Leaving by a side door', text: 'A `return` right after the hit jumps over the line that crosses the chapter out. It stays in the list and turns up in all later ways. Write down and cross out have to come in pairs.', wrong: 'Turns back at an end that fits without crossing it out', shows: { root: [4, 1, 1], pages: 5 } },
    { title: 'Not asking whether the story ends', text: 'The right number of pages in the middle of the book is no complete way. Check that nothing follows before you compare the sum.', wrong: 'Takes every chapter where the pages are used up', shows: { root: [8, 2], pages: 8 } },
    { title: 'Returning true as in the yes or no question', text: 'If a hit is handed up and stops the search, all other ways are lost. Here the function gives nothing back, it only adds to the answer.', wrong: 'Stops after the first way that fits', shows: { root: [1, 2, 2, 4, null, 4], pages: 7 } },
  ],
  questions: [
    { q: 'Why is the copy at the end not slow?', a: 'It is part of the answer. If a way with 400 chapters is asked for, somebody has to write 400 numbers. The first approach copies at all chapters, also on the ways that lead nowhere.' },
    { q: 'What changes if values can be negative or zero?', a: 'Then you may not skip a chapter only because it is longer than what is left. A later one could bring the sum down again. Everything else stays as it is.' },
    { q: 'How large can the answer get?', a: 'In a full tree half of all nodes are leaves, and in the worst case each of them fits. That makes about n / 2 ways with up to h numbers each.' },
    { q: 'Why must every write have its cross-out?', a: 'All calls share one list. A call may assume that it finds the list as its parent left it, and it owes the same to the next one. If a single entry stays behind, every way after it is wrong.' },
    { q: 'How do I only count the ways that fit?', a: 'Then you need no list at all. Carry the number of missing pages along and add 1 at each end where it is 0.' },
  ],
  related: ['does-a-path-to-a-leaf-have-this-sum', 'numbers-that-add-up-to-a-target', 'all-selections-of-a-list'],
}
