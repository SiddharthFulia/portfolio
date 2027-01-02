const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cards = (n) => (n === 1 ? 'one card' : `${n} cards`)
// All boxes and cards as one tree: `box[b]` is the node of box b, `at[b][i]` that of its i-th thing.
function treeOf(boxes) {
  const cells = [], kids = [], box = [], at = boxes.map(() => [])
  const add = (text) => { cells.push(text); kids.push([]); return cells.length - 1 }
  const walk = (b) => { box[b] = add(`B${b}`); boxes[b].forEach((x, i) => { at[b][i] = x < 0 ? walk(-x) : add(x); kids[box[b]].push(at[b][i]) }); return box[b] }
  walk(0)
  return { cells, kids, box, at }
}
// What lies in a box that nobody has opened is drawn faint.
const hidden = (t, boxes, opened) => boxes.flatMap((_, b) => (opened.has(b) ? [] : t.at[b]))
const TREE = { type: 'tree', label: 'B1 is box 1, faint: nobody has looked at it yet' }
const inWords = (list) => list.map((x) => (x < 0 ? `box ${-x}` : x)).join(', ')

export default {
  rank: 641,
  title: 'Walk through lists in lists',
  known: ['lazy iterator', 'flattening'],
  also: ['flatten nested list iterator', 'nested list', 'iterator over nested lists'],
  level: 'medium',
  tags: ['design', 'stack', 'depth-first search', 'tree'],
  topics: ['stacks'],
  about: 'Boxes hold numbered cards and further boxes. Hand out one card per call, and open no box before it is needed.',

  task: [
    'For a treasure hunt, boxes were packed into boxes. Row b of `boxes` says what lies in box b, from front to back: a number from 0 on is a card with that number, and a negative number -j is box j. Box 0 stands in front of you. Every other box lies in exactly one box, whose number is smaller.',
    'Build a class `BoxWalk(boxes)`. `next()` returns the next card, or -1 when none is left. You go from front to back, and a box is emptied at the place where it lies before you go on behind it. `more()` says whether there is still a card, and takes none away.',
  ],
  call: {
    kind: 'class',
    name: 'BoxWalk',
    takes: {
      boxes: { type: 'int[][]', label: 'What lies in each box', min: -19999, max: 1000000000, least: 1, upTo: 20000, most: 7 },
      calls: { type: 'calls', label: 'Calls, one after the other', least: 1, upTo: 50000, most: 12 },
    },
    does: { next: { gives: 'int' }, more: { gives: 'bool' } },
    valid({ boxes }) {
      const deep = [1]
      for (const [b, list] of boxes.entries()) {
        for (const x of list) {
          if (x >= 0) continue
          if (-x >= boxes.length) return `Box ${b} holds box ${-x}, but the last box is ${boxes.length - 1}.`
          if (-x <= b) return `Box ${-x} lies in box ${b}. A box can only lie in one with a smaller number.`
          if (deep[-x]) return `Box ${-x} lies in two places.`
          deep[-x] = deep[b] + 1
          if (deep[-x] > 500) return 'More than 500 boxes lie inside each other.'
        }
        if (!deep[b]) return `Box ${b} lies nowhere.`
      }
    },
  },
  examples: [
    { in: { boxes: [[4, -1, 9, -3], [7, -2, 5], [], [8, -4], [6, 1]], calls: [['next'], ['next'], ['next'], ['next'], ['more'], ['next']] }, out: [4, 7, 5, 9, true, 8], why: 'Box 1 lies before the 9, so 7 and 5 come first. Box 2 is empty and is passed over. Nobody asks for the 6 and the 1.' },
    { in: { boxes: [[3, -1], [-2, -3], [], []], calls: [['next'], ['more'], ['next']] }, out: [3, false, -1], why: 'After the 3 there are still three boxes, but no card in any of them.' },
    { in: { boxes: [[-1], [-2], [0, 2]], calls: [['more'], ['more'], ['next'], ['next'], ['more']] }, out: [true, true, 0, 2, false], why: 'Asking twice takes nothing away. The first card lies three boxes deep and has the number 0.' },
  ],
  limits: [
    { is: 'Up to 20,000 boxes and 50,000 calls', so: 'Beginning again at the front for each call would pass billions of things.' },
    { is: 'Up to 500 boxes inside each other', so: 'You have to find the way back out of 500 boxes, each time to the place where you went in.', met: ({ boxes }) => { const deep = [1]; boxes.forEach((list, b) => list.forEach((x) => { if (x < 0) deep[-x] = deep[b] + 1 })); return Math.max(...deep) === 500 } },
    { is: 'Card numbers from 0 to 1,000,000,000', so: 'A card is never negative. So -1 as an answer always means that nothing is left.', met: ({ boxes }) => boxes.some((list) => list.includes(0)) && boxes.some((list) => list.includes(1000000000)) },
  ],
  hints: [
    'You could write down all cards at the beginning. What was that good for if only the first three are ever asked for?',
    'You stand in front of a box that lies in a box. What do you have to note before you look into it, so that you can go on at the right place later?',
    'Every box you have gone into and not finished yet needs such a note. Which of these notes do you need first when a box is empty?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'B1 is box 1, a number is a card' } },
    *steps({ boxes }) {
      const t = treeOf(boxes), draw = (say, tone = {}, vars = {}) => ({ say, vars, tree: { cells: t.cells, kids: t.kids, tone } })
      yield draw('Box 0 stands in front of you. In it lie, from front to back, the card 4, box 1, the card 9 and box 3.', { now: [t.box[0]], pair: t.at[0] })
      yield draw('In the input a box is a negative number. Row 0 is 4, -1, 9, -3, and row 1 is 7, -2, 5.', { pair: [t.box[1], ...t.at[1]] })
      yield draw('The first next returns the 4. The next thing in box 0 is a box, so what is in there comes next: 7.', { good: [t.at[0][0], t.at[1][0]] }, { answer: 7 })
      yield draw('Box 2 is empty and gives nothing. The third card is the 5.', { good: [t.at[1][2]], bad: [t.box[2]] }, { answer: 5 })
      yield draw('Only then comes the 9. A box is emptied where it lies, not after all cards beside it.', { good: [t.at[0][2]], kept: [t.at[0][0], t.at[1][0], t.at[1][2]] }, { answer: 9 })
      yield draw('more returns true, because there are cards left, and takes none of them. next then returns the 8.', { good: [t.at[3][0]] }, { answer: 8 })
      yield draw('The 6 and the 1 were never asked for. So why should box 4 have been opened at all?', { gone: t.at[4], now: [t.box[4]] })
    },
  },
  hidden: [
    { name: 'One empty box', in: { boxes: [[]], calls: [['more'], ['next'], ['more']] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'No box inside', in: { boxes: [[5, 3, 5]], calls: [['next'], ['next'], ['more'], ['next'], ['more']] }, breaks: 'Code that loses the card it finds when only asked for more.', catches: ['Loses the card it finds when only asked for more'] },
    { name: 'Empty boxes in front', in: { boxes: [[-1, -2, 7], [], [-3], []], calls: [['more'], ['next'], ['next']] }, breaks: 'Code that takes an empty box for the end.', catches: ['Takes an empty box for the end', 'Loses the card it finds when only asked for more'] },
    { name: 'Only empty boxes are left', in: { boxes: [[1, -1], [-2, -3], [], [-4], []], calls: [['more'], ['next'], ['more'], ['more'], ['next']] }, breaks: 'Code that says there is more as long as a box is left.', catches: ['Says there is more as long as a box is left', 'Loses the card it finds when only asked for more'] },
    { name: 'Two full boxes side by side', in: { boxes: [[-1, -2, 5], [1, 2], [3, -3], [4]], calls: [['next'], ['next'], ['next'], ['next'], ['next'], ['next']] }, breaks: 'Code that hands out the cards of a box before its inner boxes.', catches: ['Hands out the cards of a box before its inner boxes'] },
    { name: 'Empty boxes in the middle', in: { boxes: [[1, -1, -2, -3, 2], [], [], []], calls: [['next'], ['more'], ['next'], ['more']] }, breaks: 'Code that takes an empty box for the end, or that loses the card it finds when only asked for more.', catches: ['Takes an empty box for the end', 'Loses the card it finds when only asked for more'] },
    { name: 'Cards behind an inner box', in: { boxes: [[1, -1, 6], [2, -2, 5], [3, 4]], calls: [['next'], ['next'], ['next'], ['next'], ['next'], ['next'], ['next']] }, breaks: 'Code that hands out the cards of a box before its inner boxes.', catches: ['Hands out the cards of a box before its inner boxes'] },
    { name: 'One box in the other', in: { boxes: [[-1], [-2], [-3], [-4], [9]], calls: [['next'], ['more'], ['next']] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Asked again after the end', in: { boxes: [[2, -1], []], calls: [['next'], ['next'], ['next'], ['more'], ['more']] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Smallest and largest card', in: { boxes: [[1000000000, -1], [0]], calls: [['next'], ['more'], ['next'], ['next']] }, breaks: 'Code that loses the card it finds when only asked for more.', catches: ['Loses the card it finds when only asked for more'] },
    { name: 'A single empty box', in: { boxes: [[]], calls: [['more']] }, breaks: 'Code that says there is more because there is a box. It holds no card.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that takes an empty box for the end, or that hands out the cards of a box before its inner boxes.', catches: ['Hands out the cards of a box before its inner boxes', 'Takes an empty box for the end', 'Loses the card it finds when only asked for more'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Code that hands out the cards of a box before its inner boxes, or that loses the card it finds when only asked for more.', catches: ['Hands out the cards of a box before its inner boxes', 'Loses the card it finds when only asked for more'] },
  ],
  random(r, n = r.int(4, 9)) {
    const small = n < 13, m = small ? r.int(1, 5) : Math.floor(n * 0.4), boxes = Array.from({ length: m }, () => [])
    for (let b = 1; b < m; b++) boxes[small ? r.int(0, b - 1) : r.int(Math.max(0, b - 200), b - 1)].push(-b)
    for (let c = small ? r.int(0, 5) : Math.floor(n * 0.6); c > 0; c--) { const list = boxes[r.int(0, m - 1)]; list.splice(r.int(0, list.length), 0, r.int(0, 9)) }
    return { boxes, calls: r.list(n, () => (r.chance(0.7) ? ['next'] : ['more'])) }
  },
  worst(n) {
    const m = Math.floor(n * 0.4), boxes = Array.from({ length: m }, (_, b) => (b % 2 ? [b % 1000, (b * 7) % 1000] : [b % 1000]))
    for (let b = 1; b < m; b++) boxes[(b - 1) % 499 ? b - 1 : 0].splice(1, 0, -b)
    return { boxes, calls: Array.from({ length: n }, (_, i) => (i % 3 === 2 ? ['more'] : ['next'])) }
  },

  approaches: [
    {
      id: 'write-out-all-cards',
      name: 'Write out all cards before the first call',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls, cards and boxes together. The slow step is the making of the object: it opens every box before anybody has asked. After that each call takes one step.',
      idea: 'At the very beginning go through all boxes from front to back and write the numbers of the cards into one list. When a box comes, do the same with it first and then go on behind it. A function that calls itself for each inner box does just that. After that, `next()` takes the next entry of the list, and `more()` looks whether one is left.',
      right: 'An inner box is unpacked at the moment when its place is reached. So its cards stand in the list behind all cards before it and in front of all cards after it, and that is the order asked for.',
      use: 'If all cards are needed anyway and there is room for a second list. If only a few are wanted, or if opening a box is expensive, it does far too much.',
      views: { tree: TREE, list: { type: 'row', label: 'all cards, written out' } },
      *steps({ boxes, calls }) {
        const t = treeOf(boxes), list = [], nodes = [], opened = new Set(), out = []
        let i = 0
        const draw = (at, say, tone = {}, vars = {}, pointer = null, shown = null, wasted = false) => ({ at, say, vars, tree: { cells: t.cells, kids: t.kids, tone: { ...tone, gone: hidden(t, boxes, opened) } }, list: { cells: list, tone: { kept: range(0, i).filter((k) => k !== shown), ...(shown === null ? {} : { good: [shown] }), ...(wasted ? { bad: range(i, list.length) } : {}) }, at: { i: pointer } } })
        function* unpack(b) {
          opened.add(b)
          yield draw('unpack', `Nobody has asked for a card yet, but box ${b} is opened: ${boxes[b].length ? `${inWords(boxes[b])}.` : 'it is empty.'}`, { now: [t.box[b]] })
          for (const [k, x] of boxes[b].entries()) {
            if (x < 0) yield* unpack(-x); else { list.push(x); nodes.push(t.at[b][k]) }
          }
        }
        yield* unpack(0)
        yield draw('begin', `${boxes.length === 1 ? 'The box is' : boxes.length === 2 ? 'Both boxes are' : `All ${boxes.length} boxes are`} open, and ${cards(list.length)} ${list.length === 1 ? 'is' : 'are'} written down. Only now the first call can come.`, { pair: nodes }, { i }, 0)
        for (const [verb] of calls) {
          if (verb === 'more') {
            out.push(i < list.length)
            yield draw('more', `more: place ${i} is ${i < list.length ? 'still in the list, so true' : 'behind the end of the list, so false'}.`, { kept: nodes.slice(0, i) }, { i, answer: out.at(-1) }, i)
          } else if (i < list.length) {
            out.push(list[i])
            i++
            yield draw(['next', 'card'], `next: the card at place ${i - 1} is the ${list[i - 1]}.`, { good: [nodes[i - 1]], kept: nodes.slice(0, i - 1) }, { i, answer: list[i - 1] }, i, i - 1)
          } else {
            out.push(-1)
            yield draw(['next', 'none'], 'next: the list is finished. The answer is -1.', { kept: nodes }, { i, answer: -1 }, i)
          }
        }
        const left = list.length - i
        yield draw([], left ? `${left === 1 ? 'One card was' : `${left} cards were`} written down for nothing, nobody has asked for ${left === 1 ? 'it' : 'them'}.` : 'Every card was needed this time.', { kept: nodes.slice(0, i), bad: nodes.slice(i) }, { i }, null, null, true)
        return out
      },
      code: {
        python: `
class BoxWalk:
    def __init__(self, boxes):
        self.boxes = boxes
        self.cards = []
        self.unpack(0)
        self.i = 0                                  #@ begin

    def unpack(self, box):
        for x in self.boxes[box]:                   #@ unpack
            if x < 0:                               #@ unpack
                self.unpack(-x)
            else:
                self.cards.append(x)

    def next(self):
        if self.i == len(self.cards):               #@ next
            return -1                               #@ none
        self.i += 1                                 #@ card
        return self.cards[self.i - 1]               #@ card

    def more(self):
        return self.i < len(self.cards)             #@ more
`,
        js: `
class BoxWalk {
  constructor(boxes) {
    this.boxes = boxes;
    this.cards = [];
    this.unpack(0);
    this.i = 0;                                     //@ begin
  }
  unpack(box) {
    for (const x of this.boxes[box]) {              //@ unpack
      if (x < 0) this.unpack(-x);                   //@ unpack
      else this.cards.push(x);
    }
  }
  next() {
    return this.i < this.cards.length ? this.cards[this.i++] : -1;   //@ next card none
  }
  more() {
    return this.i < this.cards.length;              //@ more
  }
}
`,
        java: `
import java.util.*;

class BoxWalk {
  private final int[][] boxes;
  private final List<Integer> cards = new ArrayList<>();
  private int i;

  BoxWalk(int[][] boxes) {
    this.boxes = boxes;
    unpack(0);
    i = 0;                                          //@ begin
  }

  private void unpack(int box) {
    for (int x : boxes[box]) {                      //@ unpack
      if (x < 0) unpack(-x);                        //@ unpack
      else cards.add(x);
    }
  }

  int next() {
    return i < cards.size() ? cards.get(i++) : -1;  //@ next card none
  }

  boolean more() {
    return i < cards.size();                        //@ more
  }
}
`,
        cpp: `
#include <cstddef>
#include <vector>
using namespace std;

class BoxWalk {
  vector<vector<int>> boxes;
  vector<int> cards;
  size_t i;

  void unpack(int box) {
    for (int x : boxes[box]) {                      //@ unpack
      if (x < 0) unpack(-x);                        //@ unpack
      else cards.push_back(x);
    }
  }

 public:
  BoxWalk(const vector<vector<int>>& boxes) : boxes(boxes) {
    unpack(0);
    i = 0;                                          //@ begin
  }

  int next() {
    return i < cards.size() ? cards[i++] : -1;      //@ next card none
  }

  bool more() {
    return i < cards.size();                        //@ more
  }
};
`,
      },
    },
    {
      id: 'open-only-when-asked',
      name: 'Open a box only when somebody asks',
      time: 'O(n)', space: 'O(d)',
      cost: 'For n calls, cards and boxes together, with at most d boxes inside each other. Each box is opened once and closed once. One call may pass many empty boxes, but no later call passes them again.',
      idea: [
        'Do nothing at the beginning but stand in front of box 0. When a card is asked for, go on from where you stopped the last time, only as far as the next card.',
        'If a box lies there, you go into it. So that you find back, keep a bookmark for every open box: the place where to go on in it. The bookmarks form a stack, the innermost box on top.',
        'If the box on top is finished, close it: its bookmark goes, and the one below says where to go on in the box around it. Both `next()` and `more()` go as far as the next card, but only `next()` moves the bookmark past it.',
      ],
      right: 'The bookmarks tell exactly which things have been passed: in every open box those before the bookmark. The next card in the order lies in the innermost open box at or behind its bookmark, or, if nothing is left there, in the box around it. That is just the way the walk goes, so no card is skipped and none comes twice.',
      use: 'When the inner lists are large, come from far away or are only half needed. Reading folders in folders or a long answer with parts in parts works like this.',
      views: { tree: TREE, open: { type: 'grid', label: 'open boxes, the innermost below' } },
      *steps({ boxes, calls }) {
        const t = treeOf(boxes), open = [[0, 0]], opened = new Set([0]), done = [], out = []
        const text = (x) => (x < 0 ? `B${-x}` : x)
        const draw = (at, say, tone = {}, vars = {}, good = false) => ({ at, say, vars, tree: { cells: t.cells, kids: t.kids, tone: { ...tone, kept: done.filter((x) => !Object.values(tone).flat().includes(x)), gone: hidden(t, boxes, opened) } },
          open: { rows: open.map(([b]) => boxes[b].map(text)), left: open.map(([b]) => `B${b}`), tone: { kept: open.flatMap(([, p], r) => range(0, p).map((c) => [r, c])), now: open.flatMap(([b, p], r) => (p < boxes[b].length && !(good && r === open.length - 1) ? [[r, p]] : [])), good: good ? [[open.length - 1, open.at(-1)[1]]] : [] } } })
        yield draw('begin', `Only the bookmark of box 0 is there, before its first thing. No other box is opened, and no card is written down.`, { now: [t.box[0]] })
        function* reach(verb) {
          while (open.length) {
            const top = open.at(-1), [b, p] = top, x = boxes[b][p]
            if (p === boxes[b].length) {
              open.pop()
              yield draw('close', `${verb}: nothing is left in box ${b}, so close it. ${open.length ? `The bookmark of box ${open.at(-1)[0]} says where to go on.` : 'That was the outermost one, everything is finished.'}`, { bad: [t.box[b]] })
            } else if (x < 0) {
              top[1]++
              open.push([-x, 0])
              opened.add(-x)
              yield draw('open', `${verb}: box ${-x} lies here. Move the bookmark of box ${b} behind it, then open box ${-x}: ${boxes[-x].length ? `${inWords(boxes[-x])}.` : 'it is empty.'}`, { now: [t.box[-x]] })
            } else return x
          }
          return -1
        }
        for (const [verb] of calls) {
          const x = yield* reach(verb), found = open.length > 0
          if (verb === 'more') {
            out.push(found)
            yield draw('more', found ? `more: a card lies at the bookmark, so true. The card stays there for the next call.` : 'more: no box is open any more, so false.', found ? { now: [t.at[open.at(-1)[0]][open.at(-1)[1]]] } : {}, { answer: found })
            continue
          }
          out.push(x)
          if (!found) { yield draw('next', 'next: no box is open any more. The answer is -1.', {}, { answer: -1 }); continue }
          const top = open.at(-1), node = t.at[top[0]][top[1]]
          yield draw(['next', 'take'], `next: the card ${x} lies at the bookmark. Hand it out and move the bookmark behind it.`, { good: [node] }, { answer: x }, true)
          done.push(node)
          top[1]++
        }
        const shut = boxes.map((_, b) => b).filter((b) => !opened.has(b))
        yield draw([], shut.length ? `${shut.length === 1 ? `Box ${shut[0]} was` : `${shut.length} boxes were`} never opened, because nobody has asked for what is inside.` : 'Each box was opened only when a call came to it.')
        return out
      },
      code: {
        python: `
class BoxWalk:
    def __init__(self, boxes):
        self.boxes = boxes                          #@ begin
        self.open = [[0, 0]]                        #@ begin

    def reach(self):
        while self.open:
            box, place = self.open[-1]
            if place == len(self.boxes[box]):       #@ close
                self.open.pop()                     #@ close
                continue
            x = self.boxes[box][place]
            if x >= 0:
                return x
            self.open[-1][1] += 1                   #@ open
            self.open.append([-x, 0])               #@ open
        return -1

    def next(self):
        card = self.reach()                         #@ next
        if card >= 0:
            self.open[-1][1] += 1                   #@ take
        return card

    def more(self):
        return self.reach() >= 0                    #@ more
`,
        js: `
class BoxWalk {
  constructor(boxes) {
    this.boxes = boxes;                             //@ begin
    this.open = [{ box: 0, place: 0 }];             //@ begin
  }
  reach() {
    const { boxes, open } = this;
    while (open.length) {
      const top = open[open.length - 1], list = boxes[top.box];
      if (top.place === list.length) {              //@ close
        open.pop();                                 //@ close
        continue;
      }
      const x = list[top.place];
      if (x >= 0) return x;
      top.place++;                                  //@ open
      open.push({ box: -x, place: 0 });             //@ open
    }
    return -1;
  }
  next() {
    const card = this.reach();                      //@ next
    if (card >= 0) this.open[this.open.length - 1].place++;   //@ take
    return card;
  }
  more() {
    return this.reach() >= 0;                       //@ more
  }
}
`,
        java: `
import java.util.*;

class BoxWalk {
  private final int[][] boxes;
  private final Deque<int[]> open = new ArrayDeque<>();   //@ begin

  BoxWalk(int[][] boxes) {
    this.boxes = boxes;                             //@ begin
    open.push(new int[]{0, 0});                     //@ begin
  }

  private int reach() {
    while (!open.isEmpty()) {
      int[] top = open.peek(), list = boxes[top[0]];
      if (top[1] == list.length) {                  //@ close
        open.pop();                                 //@ close
        continue;
      }
      int x = list[top[1]];
      if (x >= 0) return x;
      top[1]++;                                     //@ open
      open.push(new int[]{-x, 0});                  //@ open
    }
    return -1;
  }

  int next() {
    int card = reach();                             //@ next
    if (card >= 0) open.peek()[1]++;                //@ take
    return card;
  }

  boolean more() {
    return reach() >= 0;                            //@ more
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class BoxWalk {
  vector<vector<int>> boxes;                        //@ begin
  vector<pair<int, int>> open = {{0, 0}};           //@ begin

  int reach() {
    while (!open.empty()) {
      auto& [box, place] = open.back();
      if (place == (int)boxes[box].size()) {        //@ close
        open.pop_back();                            //@ close
        continue;
      }
      int x = boxes[box][place];
      if (x >= 0) return x;
      place++;                                      //@ open
      open.push_back({-x, 0});                      //@ open
    }
    return -1;
  }

 public:
  BoxWalk(const vector<vector<int>>& boxes) : boxes(boxes) {}   //@ begin

  int next() {
    int card = reach();                             //@ next
    if (card >= 0) open.back().second++;            //@ take
    return card;
  }

  bool more() {
    return reach() >= 0;                            //@ more
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Says there is more as long as a box is left',
      js: `
class BoxWalk {
  constructor(boxes) { this.boxes = boxes; this.rest = [...boxes[0]].reverse(); }
  next() {
    while (this.rest.length) {
      const x = this.rest.pop();
      if (x >= 0) return x;
      this.rest.push(...[...this.boxes[-x]].reverse());
    }
    return -1;
  }
  more() { return this.rest.length > 0; }
}
`,
    },
    {
      name: 'Hands out the cards of a box before its inner boxes',
      js: `
class BoxWalk {
  constructor(boxes) {
    this.cards = [];
    const line = [0];
    for (const b of line) for (const x of boxes[b]) if (x < 0) line.push(-x); else this.cards.push(x);
    this.i = 0;
  }
  next() { return this.i < this.cards.length ? this.cards[this.i++] : -1; }
  more() { return this.i < this.cards.length; }
}
`,
    },
    {
      name: 'Takes an empty box for the end',
      js: `
class BoxWalk {
  constructor(boxes) { this.boxes = boxes; this.rest = [...boxes[0]].reverse(); }
  look() {
    while (this.rest.length && this.rest[this.rest.length - 1] < 0) {
      const inner = this.boxes[-this.rest.pop()];
      if (!inner.length) return -1;
      this.rest.push(...[...inner].reverse());
    }
    return this.rest.length ? this.rest[this.rest.length - 1] : -1;
  }
  next() { const x = this.look(); if (x >= 0) this.rest.pop(); return x; }
  more() { return this.look() >= 0; }
}
`,
    },
    {
      name: 'Loses the card it finds when only asked for more',
      js: `
class BoxWalk {
  constructor(boxes) { this.boxes = boxes; this.rest = [...boxes[0]].reverse(); }
  next() {
    while (this.rest.length) {
      const x = this.rest.pop();
      if (x >= 0) return x;
      this.rest.push(...[...this.boxes[-x]].reverse());
    }
    return -1;
  }
  more() { return this.next() >= 0; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Believing that a box means a card', text: 'What is left may be empty boxes only, even boxes full of empty boxes. So `more()` has to open boxes until it sees a card, or until nothing is left.', wrong: 'Says there is more as long as a box is left', shows: { boxes: [[-1], []], calls: [['more']] } },
    { title: 'Emptying the outer box first', text: 'If inner boxes are put aside for later, their cards come too late. A box is emptied where it lies: what is in it comes before the things behind it.', wrong: 'Hands out the cards of a box before its inner boxes', shows: { boxes: [[-1, 2], [1]], calls: [['next']] } },
    { title: 'Stopping at an empty box', text: 'An empty box ends only itself. The way goes on in the box around it, and there may be cards behind.', wrong: 'Takes an empty box for the end', shows: { boxes: [[-1, 6], []], calls: [['next']] } },
    { title: 'Taking a card just to look', text: '`more()` may open boxes, but the card it finds must still be there for the next call. Leave the bookmark in front of it.', wrong: 'Loses the card it finds when only asked for more', shows: { boxes: [[3, 4]], calls: [['more'], ['next']] } },
    { title: 'Moving the bookmark too late', text: 'When you open an inner box, the bookmark of the outer one has to stand behind it already. Otherwise you come back, see the same box again and open it for ever.' },
  ],
  questions: [
    { q: 'What does lazy mean here?', a: 'That work is done only when its result is needed. Making the object opens no box, and each call goes only as far as the next card. If nobody calls, nothing happens.' },
    { q: 'One call can open many boxes. Is that still quick?', a: 'Over all calls together, yes. Each box is opened once and closed once, so n calls with all their boxes take about n steps. A single call can be longer if a lot of empty boxes lie in its way.' },
    { q: 'Why does the stack stay so small?', a: 'It holds one bookmark for every box that is open now, and those lie inside each other. With a million cards in boxes three deep it never has more than three entries. The written list would have a million.' },
    { q: 'Can I put the things themselves on the stack instead of bookmarks?', a: 'Yes. Put all things of a box on the stack, the last one first, and replace a box on top by what is in it. That is shorter to write. But a box with 10,000 things then puts 10,000 entries on the stack at once.' },
    { q: 'Is there help in the languages?', a: 'Python and JavaScript have generators. A function that calls itself for each inner box and hands out cards with `yield` stops after each card and goes on there at the next call. The stack with the bookmarks is kept by the language then.' },
  ],
  related: ['step-through-a-search-tree', 'decode-nested-repeats', 'postorder-walk-without-recursion', 'flatten-a-tree-into-a-line'],
}
