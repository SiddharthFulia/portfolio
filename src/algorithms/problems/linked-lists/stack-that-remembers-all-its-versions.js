const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const nth = (k) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`

/** One fast right answer as a text. Each wrong answer is this text with one or two places changed. */
const FAST = `
class Towers {
  constructor() {
    this.tops = [0]; this.below = [0]; this.jump = [0]; this.height = [0]; this.colour = [-1];
  }
  put(tower, colour) {
    const under = this.tops[tower], far = this.jump[under], block = this.colour.length;
    this.below.push(under);
    this.height.push(this.height[under] + 1);
    this.colour.push(colour);
    this.jump.push(this.height[under] - this.height[far] === this.height[far] - this.height[this.jump[far]] ? this.jump[far] : under);
    this.tops.push(block);
    return this.tops.length - 1;
  }
  takeOff(tower) {
    const rest = this.below[this.tops[tower]];
    this.tops.push(rest);
    return this.tops.length - 1;
  }
  fromTop(tower, k) {
    let block = this.tops[tower], want = this.height[block] - k + 1;
    if (want < 1) return -1;
    while (this.height[block] > want) block = this.height[this.jump[block]] >= want ? this.jump[block] : this.below[block];
    return this.colour[block];
  }
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), FAST)

/** The blocks as a tree for the pictures: block 0 is the ground. */
function towersOf() {
  const below = [0], height = [0], colour = ['ground'], tops = [0]
  return {
    below, height, colour, tops,
    put(tower, x) { const under = tops[tower]; below.push(under); height.push(height[under] + 1); colour.push(x); tops.push(colour.length - 1) },
    takeOff(tower) { tops.push(below[tops[tower]]) },
    drawn(tone = {}, notes = {}) {
      const kids = colour.map(() => [])
      for (let b = 1; b < below.length; b++) kids[below[b]].push(b)
      return { cells: [...colour], kids, root: 0, tone, notes }
    },
    row: (tone = {}) => ({ cells: tops.map((b) => (b ? colour[b] : '')), tone }),
  }
}
const BLOCKS = { type: 'tree', label: 'all blocks, each hangs on the one below it' }
const TOPS = { type: 'row', label: 'colour on top of tower 0, 1, 2 …' }

export default {
  rank: 9024,
  title: 'Stack that remembers all its versions',
  known: ['Persistent stack', 'Jump pointers'],
  also: ['persistent stack with k-th element query', 'fully persistent stack', 'immutable stack with versions'],
  level: 'hard',
  sections: ['stacks-and-queues', 'design'],
  parts: { 'linked-lists': 'lists-inside-structures', design: 'undo-and-versions' },
  tags: ['linked list', 'stack', 'binary lifting', 'tree', 'design'],
  topics: ['linked-lists', 'stacks', 'trees'],
  about: 'Every change makes a new version of a stack, and all old ones stay. Read the k-th value from the top of any of them.',

  task: [
    'In a building game children put coloured blocks on towers. The game forgets nothing: every tower that was ever built stays in the album, and you can go on from any of them. Build the class `Towers`. At first the album holds only tower 0, which is empty.',
    '`put(tower, colour)` adds a new tower to the album: a copy of `tower` with one more block on top. `takeOff(tower)` adds a copy of `tower` without its top block; a copy of an empty tower is empty too. The old tower never changes. Both return the number of the new tower: 1, 2, 3 and so on.',
    '`fromTop(tower, k)` returns the colour of the `k`-th block from the top, where 1 is the top block itself, or -1 if the tower has fewer than `k` blocks.',
  ],
  call: {
    kind: 'class',
    name: 'Towers',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 12 } },
    does: {
      put: { takes: { tower: 'int', colour: 'int' }, gives: 'int' },
      takeOff: { takes: { tower: 'int' }, gives: 'int' },
      fromTop: { takes: { tower: 'int', k: 'int' }, gives: 'int' },
    },
    valid({ calls }) {
      let towers = 1
      for (const [verb, tower, x] of calls) {
        if (tower >= towers) return `There is no tower ${tower} yet when it is named.`
        if (verb === 'fromTop' && x < 1) return 'k counts from 1, the top block.'
        if (verb !== 'fromTop') towers++
      }
    },
  },
  examples: [
    { in: { calls: [['put', 0, 5], ['put', 1, 8], ['put', 2, 3], ['put', 3, 9], ['put', 4, 6], ['takeOff', 3], ['put', 6, 7], ['fromTop', 5, 4], ['fromTop', 7, 3], ['fromTop', 3, 1], ['fromTop', 6, 3]] }, out: [1, 2, 3, 4, 5, 6, 7, 8, 5, 3, -1], why: 'From the ground up, tower 5 is 5, 8, 3, 9, 6, and its fourth block from the top is the 8. Tower 7 is 5, 8, 7. Tower 3 still has its 3 on top. Tower 6 has only two blocks.' },
    { in: { calls: [['takeOff', 0], ['put', 1, 4], ['fromTop', 2, 1], ['takeOff', 2], ['fromTop', 3, 1]] }, out: [1, 2, 4, 3, -1], why: 'Without a block there is nothing to take off, and still a new empty tower comes into the album.' },
  ],
  limits: [
    { is: 'Up to 100,000 calls', so: 'Towers of 50,000 blocks are possible. Copying one for every call would take billions of blocks.' },
    { is: 'Colours from 0 to 1,000,000,000', so: '-1 is no colour, so it is free as an answer. `k` can be just as large, far larger than any tower.' },
  ],
  hints: [
    'Two towers that differ only in the top block: what do they have in common, and do you have to store it twice?',
    'Let each block know only the block below it. Then a tower is known by its top block, and a new one costs one block. But how far is it to the `k`-th one?',
    'The blocks form a tree that grows from the ground. Besides the block directly below, each block could know some that lie much deeper. Which ones would bring you to any depth in a few jumps?',
  ],
  asks: {
    views: { now: { type: 'stack', label: 'the tower of this step, ground on the left' }, album: { type: 'row', label: 'blocks of tower 0, 1, 2 …' } },
    *steps() {
      const heights = [0, 1, 2, 3, 4, 5, 2, 3]
      const draw = (say, cells, towers, tone = {}, mark = {}) => ({ say, now: { cells, tone }, album: { cells: heights.slice(0, towers), tone: mark } })
      yield draw('Five blocks are put on top of each other. Each time a new tower comes into the album.', [5, 8, 3, 9, 6], 6, {}, { now: [5] })
      yield draw('Take the top block off tower 3, which was 5, 8, 3. That gives tower 6.', [5, 8], 7, {}, { now: [6], pair: [3] })
      yield draw('Put a 7 on tower 6, and it becomes tower 7.', [5, 8, 7], 8, { now: [2] }, { now: [7], pair: [6] })
      yield draw('The fourth block from the top of tower 5 is the 8.', [5, 8, 3, 9, 6], 8, { good: [1] }, { now: [5] })
      yield draw('Tower 3 has not changed. Its top block is still the 3.', [5, 8, 3], 8, { good: [2] }, { now: [3] })
      yield draw('Tower 6 has two blocks. There is no third one, so the answer is -1.', [5, 8], 8, {}, { bad: [6] })
    },
  },
  hidden: [
    { name: 'The empty tower', in: { calls: [['fromTop', 0, 1]] }, breaks: 'Reading a top block that is not there. Nothing was ever built, and the answer is -1.' },
    { name: 'Nothing to take off', in: { calls: [['takeOff', 0], ['takeOff', 1], ['put', 1, 7], ['fromTop', 3, 1], ['fromTop', 2, 1]] }, breaks: 'Leaving out the number of a tower that is empty. The copy of an empty tower counts, so the 7 lies on tower 3.', catches: ['Gives no number to an empty copy'] },
    { name: 'The old tower is asked', in: { calls: [['put', 0, 5], ['put', 1, 6], ['takeOff', 2], ['fromTop', 2, 1], ['fromTop', 1, 1], ['fromTop', 3, 1]] }, breaks: 'Changing the tower that a call names. Tower 2 keeps its 6, although a copy without it was made.', catches: ['Changes the old tower as well'] },
    { name: 'Two on the same one', in: { calls: [['put', 0, 1], ['put', 1, 2], ['put', 1, 3], ['fromTop', 2, 1], ['fromTop', 3, 1], ['fromTop', 3, 2], ['fromTop', 3, 3]] }, breaks: 'Going on from the newest tower. Both the 2 and the 3 lie directly on the 1, and tower 3 has two blocks.', catches: ['Goes on from the newest tower', 'Changes the old tower as well'] },
    { name: 'The lowest block and one more', in: { calls: [['put', 0, 4], ['put', 1, 9], ['fromTop', 2, 2], ['fromTop', 2, 3], ['fromTop', 2, 1000000000]] }, breaks: 'Stopping at the ground without noticing. The second block is the lowest, and the third one does not exist.', catches: ['Stops at the lowest block', 'Counts k from 0'] },
    { name: 'Eight blocks, colours 0 and up', in: { calls: [['put', 0, 0], ...range(1, 8).map((i) => ['put', i, i * 125000000]), ['fromTop', 8, 8], ['fromTop', 8, 2], ['fromTop', 8, 5], ['fromTop', 7, 7]] }, breaks: 'Taking a colour 0 for “no block”. It lies at the very bottom and is asked for twice.', catches: ['Counts from the ground', 'Counts k from 0'] },
    { name: 'Largest colour', in: { calls: [['put', 0, 1000000000], ['put', 1, 3], ['takeOff', 2], ['fromTop', 3, 1], ['fromTop', 2, 2]] }, breaks: 'Counting from the ground or from 0. Both questions are for the lowest block, once as the first and once as the second.', catches: ['Counts from the ground', 'Counts k from 0'] },
    { name: 'Largest size, one tall tower', size: 100000, make: 'worst', breaks: 'Walking down block by block. The tower has 50,000 blocks, and the lowest is asked for again and again: 2.5 billion steps.', catches: ['walk-down'] },
    { name: 'Largest size, many on one tower', size: 100000, make(r, n) {
      const tall = Math.floor(n / 3)
      return { calls: range(0, n).map((i) => (i < tall ? ['put', i, r.int(0, 1000000000)] : i % 2 ? ['put', tall, i] : ['fromTop', r.int(tall, tall + ((i - tall) >> 1)), r.int(Math.max(1, tall >> 1), tall)])) }
    }, breaks: 'Copying the tower. 33,000 times a block is put on the same tower of 33,333 blocks: a billion blocks to copy.', catches: ['walk-down', 'Changes the old tower as well', 'Goes on from the newest tower'] },
    { name: 'Largest size, up and down', size: 100000, make(r, n) {
      let towers = 1, height = 0
      return { calls: range(0, n).map((i) => {
        if (i % 3 === 2) return ['fromTop', towers - 1, r.int(1, height + 1)]
        const down = height > 0 && r.chance(i % 2000 < 1000 ? 0.15 : 0.85)
        height += down ? -1 : 1
        return down ? ['takeOff', towers++ - 1] : ['put', towers++ - 1, r.int(0, 1000000000)]
      }) }
    }, breaks: 'Jumps that are not set anew after a block was taken off. The next block lies on an old one, and its way down is that of the old one.', catches: ['Counts from the ground', 'Stops at the lowest block'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going on from the newest tower, or changing an old one: every call names one of thousands of earlier towers.', catches: ['Changes the old tower as well', 'Goes on from the newest tower', 'Counts from the ground', 'Gives no number to an empty copy'] },
  ],
  random(r, n = r.int(5, 12)) {
    const small = n <= 12, heights = [0]
    return { calls: r.list(n, () => {
      const old = r.chance(small ? 0.5 : 0.8) ? r.int(Math.max(0, heights.length - 4), heights.length - 1) : r.int(0, heights.length - 1), dice = r.int(1, 100)
      if (dice <= 40 && heights.length > 1) return ['fromTop', old, r.int(1, heights[old] + 1)]
      if (dice <= 52) { heights.push(Math.max(0, heights[old] - 1)); return ['takeOff', old] }
      heights.push(heights[old] + 1)
      return ['put', old, small ? r.int(1, 9) : r.int(0, 1000000000)]
    }) }
  },
  worst: (n) => ({ calls: range(0, n).map((i) => (i < n >> 1 ? ['put', i, 3 * i + 1] : ['fromTop', n >> 1, n >> 1])) }),

  approaches: [
    {
      id: 'walk-down',
      name: 'Share the blocks and walk down',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Building is quick, one block for each call at most. But `fromTop` walks over k − 1 blocks, and with a tower of 50,000 blocks that can be 50,000 steps for one question.',
      idea: [
        'Two towers that were built from the same one share everything below. So store every block once and let it know the block **below** it. A tower is then no more than an arrow to its top block.',
        '`put` makes one block that points at the top of the old tower. `takeOff` makes no block at all: the new tower begins at the block below the old top. For the `k`-th block follow the arrows k − 1 times.',
      ],
      right: 'A block never changes its arrow after it was made. So what hangs below an old top stays as it was, however many towers are built on it later. That is why no call can spoil an old tower. Following the arrows from the top gives the blocks in the order from top to ground.',
      use: 'When only the blocks near the top are asked for, as with undo. Many languages keep their unchangeable lists in this way.',
      views: { blocks: BLOCKS, tops: TOPS },
      *steps({ calls }) {
        const t = towersOf(), out = []
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: {}, blocks: t.drawn(tone), tops: t.row(mark) })
        yield draw('begin', 'Only the ground is there. Tower 0 has no block.')
        for (const [verb, tower, x] of calls) {
          const top = t.tops[tower]
          if (verb === 'put') {
            t.put(tower, x)
            out.push(t.tops.length - 1)
            yield draw('put', `Tower ${t.tops.length - 1}: a new block ${x} that points at ${top ? `the ${t.colour[top]}, the top of tower ${tower}` : 'the ground'}.`, { now: [t.colour.length - 1], pair: [top] }, { now: [t.tops.length - 1] })
          } else if (verb === 'takeOff') {
            t.takeOff(tower)
            const now = t.tops.at(-1)
            out.push(t.tops.length - 1)
            yield draw('take', `Tower ${t.tops.length - 1} is tower ${tower} without its top. ${now ? `It begins at the ${t.colour[now]}` : 'It is empty'}, and no new block is needed.`, { now: [now], pair: top ? [top] : [] }, { now: [t.tops.length - 1] })
          } else {
            const way = []
            for (let b = top; b && way.length < x; b = t.below[b]) way.push(b)
            const found = way.length === x
            out.push(found ? t.colour[way.at(-1)] : -1)
            yield draw([...(x > 1 && way.length ? ['walk'] : []), 'answer'], `Tower ${tower}, ${nth(x)} block: ${found ? `${x > 1 ? `walk down ${some(x - 1, 'step')} from the ${t.colour[top]} and read` : 'that is the top,'} ${t.colour[way.at(-1)]}.` : `after ${some(way.length, 'block')} comes the ground. The answer is -1.`}`, { kept: way, [found ? 'good' : 'bad']: [found ? way.at(-1) : 0] }, { pair: [tower] })
          }
        }
        yield draw([], `All calls are answered. ${some(t.colour.length - 1, 'block')} were enough for ${some(t.tops.length, 'tower')}.`)
        return out
      },
      code: {
        python: `
class Block:
    def __init__(self, colour, below):
        self.colour = colour
        self.below = below

class Towers:
    def __init__(self):
        self.tops = [None]                             #@ begin

    def put(self, tower, colour):
        self.tops.append(Block(colour, self.tops[tower]))   #@ put
        return len(self.tops) - 1                      #@ put

    def take_off(self, tower):
        top = self.tops[tower]                         #@ take
        self.tops.append(top.below if top else None)   #@ take
        return len(self.tops) - 1                      #@ take

    def from_top(self, tower, k):
        block = self.tops[tower]
        while block and k > 1:
            block = block.below                        #@ walk
            k -= 1                                     #@ walk
        return block.colour if block else -1           #@ answer
`,
        js: `
class Towers {
  constructor() {
    this.tops = [null];                                //@ begin
  }
  put(tower, colour) {
    this.tops.push({ colour, below: this.tops[tower] });   //@ put
    return this.tops.length - 1;                       //@ put
  }
  takeOff(tower) {
    const top = this.tops[tower];                      //@ take
    this.tops.push(top ? top.below : null);            //@ take
    return this.tops.length - 1;                       //@ take
  }
  fromTop(tower, k) {
    let block = this.tops[tower];
    while (block && k > 1) {
      block = block.below;                             //@ walk
      k--;                                             //@ walk
    }
    return block ? block.colour : -1;                  //@ answer
  }
}
`,
        java: `
import java.util.*;

class Towers {
  private static class Block {
    final int colour;
    final Block below;
    Block(int colour, Block below) { this.colour = colour; this.below = below; }
  }

  private final List<Block> tops = new ArrayList<>();

  Towers() {
    tops.add(null);                                    //@ begin
  }

  int put(int tower, int colour) {
    tops.add(new Block(colour, tops.get(tower)));      //@ put
    return tops.size() - 1;                            //@ put
  }

  int takeOff(int tower) {
    Block top = tops.get(tower);                       //@ take
    tops.add(top == null ? null : top.below);          //@ take
    return tops.size() - 1;                            //@ take
  }

  int fromTop(int tower, int k) {
    Block block = tops.get(tower);
    while (block != null && k > 1) {
      block = block.below;                             //@ walk
      k--;                                             //@ walk
    }
    return block == null ? -1 : block.colour;          //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Towers {
  struct Block {
    int colour;
    Block* below;
  };
  vector<Block*> tops;

 public:
  Towers() {
    tops.push_back(nullptr);                           //@ begin
  }

  int put(int tower, int colour) {
    tops.push_back(new Block{colour, tops[tower]});    //@ put
    return tops.size() - 1;                            //@ put
  }

  int takeOff(int tower) {
    Block* top = tops[tower];                          //@ take
    tops.push_back(top ? top->below : nullptr);        //@ take
    return tops.size() - 1;                            //@ take
  }

  int fromTop(int tower, int k) {
    Block* block = tops[tower];
    while (block && k > 1) {
      block = block->below;                            //@ walk
      k--;                                             //@ walk
    }
    return block ? block->colour : -1;                 //@ answer
  }
};
`,
      },
    },
    {
      id: 'jumps-of-1-2-4',
      name: 'Jumps of 1, 2, 4, 8 … blocks',
      time: 'O(n log n)', space: 'O(n log n)',
      cost: 'For n calls in total. A new block gets up to 16 jumps, and a question uses at most one of each length.',
      idea: [
        'Every block also knows the blocks that lie 2, 4, 8 … places below it. These are quick to find when a block is put down: the one 4 below is the one 2 below the one 2 below.',
        'To get k − 1 blocks down, write this number as a sum of powers of two, which is what its bits say, and take one jump for each. Keep the height of each block too. Then you know at once whether there is a `k`-th one.',
      ],
      right: 'The jumps of the lower block are complete when the new one is made, so a jump of twice the length is two jumps that are already known. Every whole number is a sum of different powers of two, so the jumps add up to exactly k − 1 blocks. The order of the jumps does not matter, because each block has only one way down.',
      use: 'When many questions go deep. It works in the same way for every tree that only grows at its leaves.',
      views: { blocks: BLOCKS, tops: TOPS, jumps: { type: 'map', label: 'blocks down and where the jump ends' } },
      *steps({ calls }) {
        const t = towersOf(), out = [], down = [[]]
        const draw = (at, say, tone = {}, mark = {}, block = 0) => ({ at, say, vars: {}, blocks: t.drawn(tone), tops: t.row(mark), jumps: { pairs: down[block].map((b, j) => [2 ** j, t.colour[b]]) } })
        yield draw('begin', 'Only the ground is there, at height 0. It has no jumps.')
        for (const [verb, tower, x] of calls) {
          const top = t.tops[tower]
          if (verb === 'put') {
            const jumps = [top]
            for (let j = 0; j < down[jumps[j]].length; j++) jumps.push(down[jumps[j]][j])
            down.push(jumps)
            t.put(tower, x)
            const block = t.colour.length - 1
            out.push(t.tops.length - 1)
            yield draw(['put', ...(jumps.length > 1 ? ['double'] : [])], `Tower ${t.tops.length - 1}: block ${x} at height ${t.height[block]}. ${jumps.length > 1 ? jumps.length > 2 ? `It gets jumps of ${jumps.slice(1).map((_, j) => 2 ** (j + 1)).join(' and ')} as well, each made of two shorter ones.` : 'It gets a jump of 2 as well, made of two short ones.' : 'It knows only the ground below it.'}`, { now: [block], pair: jumps }, { now: [t.tops.length - 1] }, block)
          } else if (verb === 'takeOff') {
            t.takeOff(tower)
            const now = t.tops.at(-1)
            out.push(t.tops.length - 1)
            yield draw('take', `Tower ${t.tops.length - 1} begins at ${now ? `the ${t.colour[now]}, which has all its jumps already` : 'the ground'}.`, { now: [now] }, { now: [t.tops.length - 1] }, now)
          } else if (x > t.height[top]) {
            out.push(-1)
            yield draw('short', `Tower ${tower}, ${nth(x)} block: the height is only ${t.height[top]}. The answer is -1.`, { bad: [top] }, { pair: [tower] }, top)
          } else {
            const way = [top], parts = []
            for (let steps = x - 1, j = 0; steps; steps >>= 1, j++) if (steps & 1) { way.push(down[way.at(-1)][j]); parts.push(2 ** j) }
            const found = way.at(-1)
            out.push(t.colour[found])
            yield draw([...(parts.length ? ['jump'] : []), 'answer'], `Tower ${tower}, ${nth(x)} block: ${parts.length ? `${x - 1} down ${parts.length > 1 ? `is ${parts.join(' + ')}` : 'is a single jump'}. ${way.map((b) => t.colour[b]).join(', then ')}.` : `that is the top, ${t.colour[found]}.`}`, { kept: way, good: [found] }, { pair: [tower] }, top)
          }
        }
        yield draw([], 'All calls are answered.')
        return out
      },
      code: {
        python: `
class Towers:
    def __init__(self):
        self.tops = [0]                                #@ begin
        self.colour, self.height, self.down = [-1], [0], [[]]   #@ begin

    def put(self, tower, colour):
        jumps = [self.tops[tower]]                     #@ put
        while len(jumps) <= len(self.down[jumps[-1]]):
            jumps.append(self.down[jumps[-1]][len(jumps) - 1])   #@ double
        self.tops.append(len(self.colour))             #@ put
        self.height.append(self.height[jumps[0]] + 1)  #@ put
        self.colour.append(colour)                     #@ put
        self.down.append(jumps)                        #@ put
        return len(self.tops) - 1                      #@ put

    def take_off(self, tower):
        top = self.tops[tower]                         #@ take
        self.tops.append(self.down[top][0] if top else 0)   #@ take
        return len(self.tops) - 1                      #@ take

    def from_top(self, tower, k):
        block = self.tops[tower]
        if k > self.height[block]:
            return -1                                  #@ short
        steps, j = k - 1, 0
        while steps:
            if steps & 1:
                block = self.down[block][j]            #@ jump
            steps >>= 1
            j += 1
        return self.colour[block]                      #@ answer
`,
        js: `
class Towers {
  constructor() {
    this.tops = [0];                                   //@ begin
    this.colour = [-1];                                //@ begin
    this.height = [0];                                 //@ begin
    this.down = [[]];                                  //@ begin
  }
  put(tower, colour) {
    const jumps = [this.tops[tower]];                  //@ put
    for (let j = 0; j < this.down[jumps[j]].length; j++) {
      jumps.push(this.down[jumps[j]][j]);              //@ double
    }
    this.tops.push(this.colour.length);                //@ put
    this.height.push(this.height[jumps[0]] + 1);       //@ put
    this.colour.push(colour);                          //@ put
    this.down.push(jumps);                             //@ put
    return this.tops.length - 1;                       //@ put
  }
  takeOff(tower) {
    const top = this.tops[tower];                      //@ take
    this.tops.push(top ? this.down[top][0] : 0);       //@ take
    return this.tops.length - 1;                       //@ take
  }
  fromTop(tower, k) {
    let block = this.tops[tower];
    if (k > this.height[block]) return -1;             //@ short
    for (let steps = k - 1, j = 0; steps > 0; steps >>= 1, j++) {
      if (steps & 1) block = this.down[block][j];      //@ jump
    }
    return this.colour[block];                         //@ answer
  }
}
`,
        java: `
import java.util.*;

class Towers {
  private final List<Integer> tops = new ArrayList<>(), colours = new ArrayList<>();
  private final List<Integer> heights = new ArrayList<>();
  private final List<int[]> down = new ArrayList<>();

  Towers() {
    tops.add(0);                                       //@ begin
    colours.add(-1);                                   //@ begin
    heights.add(0);                                    //@ begin
    down.add(new int[0]);                              //@ begin
  }

  int put(int tower, int colour) {
    int[] jumps = new int[17];
    int count = 1;
    jumps[0] = tops.get(tower);                        //@ put
    while (count <= down.get(jumps[count - 1]).length) {
      jumps[count] = down.get(jumps[count - 1])[count - 1];   //@ double
      count++;                                         //@ double
    }
    tops.add(colours.size());                          //@ put
    heights.add(heights.get(jumps[0]) + 1);            //@ put
    colours.add(colour);                               //@ put
    down.add(Arrays.copyOf(jumps, count));             //@ put
    return tops.size() - 1;                            //@ put
  }

  int takeOff(int tower) {
    int top = tops.get(tower);                         //@ take
    tops.add(top == 0 ? 0 : down.get(top)[0]);         //@ take
    return tops.size() - 1;                            //@ take
  }

  int fromTop(int tower, int k) {
    int block = tops.get(tower);
    if (k > heights.get(block)) return -1;             //@ short
    for (int steps = k - 1, j = 0; steps > 0; steps >>= 1, j++) {
      if ((steps & 1) == 1) block = down.get(block)[j];   //@ jump
    }
    return colours.get(block);                         //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Towers {
  vector<int> tops{0}, colours{-1}, heights{0};        //@ begin
  vector<vector<int>> down{vector<int>()};             //@ begin

 public:
  int put(int tower, int colour) {
    vector<int> jumps{tops[tower]};                    //@ put
    for (int j = 0; j < (int)down[jumps[j]].size(); j++) {
      jumps.push_back(down[jumps[j]][j]);              //@ double
    }
    tops.push_back(colours.size());                    //@ put
    heights.push_back(heights[jumps[0]] + 1);          //@ put
    colours.push_back(colour);                         //@ put
    down.push_back(jumps);                             //@ put
    return tops.size() - 1;                            //@ put
  }

  int takeOff(int tower) {
    int top = tops[tower];                             //@ take
    tops.push_back(top ? down[top][0] : 0);            //@ take
    return tops.size() - 1;                            //@ take
  }

  int fromTop(int tower, int k) {
    int block = tops[tower];
    if (k > heights[block]) return -1;                 //@ short
    for (int steps = k - 1, j = 0; steps > 0; steps >>= 1, j++) {
      if (steps & 1) block = down[block][j];           //@ jump
    }
    return colours[block];                             //@ answer
  }
};
`,
      },
    },
    {
      id: 'one-far-jump',
      name: 'One far jump for each block',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls in total. A new block costs the same few steps at any height. A question makes at most about 3 · log n moves, near 50 for the tallest tower.',
      idea: [
        'A block needs no list of jumps. Two arrows are enough: one to the block below and one **far** arrow. If the last two far jumps under the new block are equally long, join them: its far arrow leads to where the second one ends. Otherwise it leads to the block directly below.',
        'For a question calculate the height of the wanted block. Then go down: take the far arrow as long as it does not lead below that height, and the short one if it would.',
      ],
      right: 'Both arrows lead down in the same tower, and the walk never goes below the wanted height. Each move gets closer, so it ends exactly there. It is quick because the lengths of the far jumps grow like 1, 3, 7, 15 when they are joined. Of each length only a few are needed before a longer or a shorter one fits.',
      use: 'When there are very many versions and memory counts. Two numbers more for each block, and no logarithm in the space.',
      views: { blocks: BLOCKS, tops: TOPS, far: { type: 'row', label: 'how far each block jumps, the oldest first', index: false } },
      *steps({ calls }) {
        const t = towersOf(), out = [], far = [0]
        const draw = (at, say, tone = {}, mark = {}, lit = {}) => ({ at, say, vars: {}, blocks: t.drawn(tone), tops: t.row(mark), far: { cells: far.slice(1).map((b, i) => t.height[i + 1] - t.height[b]), tone: lit } })
        yield draw('begin', 'Only the ground is there, at height 0. Its far arrow leads to itself.')
        for (const [verb, tower, x] of calls) {
          const top = t.tops[tower]
          if (verb === 'put') {
            const middle = far[top], one = t.height[top] - t.height[middle], two = t.height[middle] - t.height[far[middle]], same = one === two
            far.push(same ? far[middle] : top)
            t.put(tower, x)
            const block = t.colour.length - 1
            out.push(t.tops.length - 1)
            yield draw(['put', same ? 'join' : 'near'], `Tower ${t.tops.length - 1}: block ${x}. ${top === 0 ? 'Its far arrow can only lead to the ground.' : same ? `The two far jumps below are ${one} and ${two} long, so join them: far is ${far[block] ? t.colour[far[block]] : 'the ground'}.` : `The two far jumps below are ${one} and ${two} long, so far is the block below, ${t.colour[top]}.`}`, { now: [block], pair: [far[block]] }, { now: [t.tops.length - 1] }, { now: [block - 1] })
          } else if (verb === 'takeOff') {
            t.takeOff(tower)
            const now = t.tops.at(-1)
            out.push(t.tops.length - 1)
            yield draw('take', `Tower ${t.tops.length - 1} begins at ${now ? `the ${t.colour[now]}. Its arrows stay as they are` : 'the ground'}.`, { now: [now] }, { now: [t.tops.length - 1] })
          } else {
            const want = t.height[top] - x + 1
            if (want < 1) {
              out.push(-1)
              yield draw('short', `Tower ${tower}, ${nth(x)} block: the height is only ${t.height[top]}. The answer is -1.`, { bad: [top] }, { pair: [tower] })
              continue
            }
            const way = [top]
            let jumps = 0, steps = 0
            while (t.height[way.at(-1)] > want) {
              const b = way.at(-1), ok = t.height[far[b]] >= want
              way.push(ok ? far[b] : t.below[b])
              if (ok) jumps++
              else steps++
            }
            const found = way.at(-1)
            out.push(t.colour[found])
            yield draw([...(jumps ? ['leap'] : []), ...(steps ? ['step'] : []), 'answer'], `Tower ${tower}, ${nth(x)} block, so height ${want}. ${way.length > 1 ? `${jumps ? `Far arrows: ${jumps}` : 'No far arrow fits'}${steps ? `, short ones: ${steps}` : ''}. The way is ${way.map((b) => t.colour[b]).join(', ')}.` : `That is the top, ${t.colour[found]}.`}`, { kept: way, good: [found] }, { pair: [tower] })
          }
        }
        yield draw([], 'All calls are answered.')
        return out
      },
      code: {
        python: `
class Towers:
    def __init__(self):
        self.tops, self.colour, self.height = [0], [-1], [0]   #@ begin
        self.below, self.far = [0], [0]                #@ begin

    def put(self, tower, colour):
        under = self.tops[tower]                       #@ put
        middle = self.far[under]                       #@ put
        end = self.far[middle]                         #@ put
        height = self.height                           #@ put
        if height[under] - height[middle] == height[middle] - height[end]:
            self.far.append(end)                       #@ join
        else:
            self.far.append(under)                     #@ near
        self.tops.append(len(self.colour))             #@ put
        self.below.append(under)                       #@ put
        self.height.append(height[under] + 1)          #@ put
        self.colour.append(colour)                     #@ put
        return len(self.tops) - 1                      #@ put

    def take_off(self, tower):
        self.tops.append(self.below[self.tops[tower]])   #@ take
        return len(self.tops) - 1                      #@ take

    def from_top(self, tower, k):
        block = self.tops[tower]
        want = self.height[block] - k + 1
        if want < 1:
            return -1                                  #@ short
        while self.height[block] > want:
            if self.height[self.far[block]] >= want:
                block = self.far[block]                #@ leap
            else:
                block = self.below[block]              #@ step
        return self.colour[block]                      #@ answer
`,
        js: `
class Towers {
  constructor() {
    this.tops = [0];                                   //@ begin
    this.colour = [-1];                                //@ begin
    this.height = [0];                                 //@ begin
    this.below = [0];                                  //@ begin
    this.far = [0];                                    //@ begin
  }
  put(tower, colour) {
    const height = this.height, under = this.tops[tower];   //@ put
    const middle = this.far[under], end = this.far[middle]; //@ put
    if (height[under] - height[middle] === height[middle] - height[end]) {
      this.far.push(end);                              //@ join
    } else {
      this.far.push(under);                            //@ near
    }
    this.tops.push(this.colour.length);                //@ put
    this.below.push(under);                            //@ put
    height.push(height[under] + 1);                    //@ put
    this.colour.push(colour);                          //@ put
    return this.tops.length - 1;                       //@ put
  }
  takeOff(tower) {
    this.tops.push(this.below[this.tops[tower]]);      //@ take
    return this.tops.length - 1;                       //@ take
  }
  fromTop(tower, k) {
    let block = this.tops[tower];
    const want = this.height[block] - k + 1;
    if (want < 1) return -1;                           //@ short
    while (this.height[block] > want) {
      if (this.height[this.far[block]] >= want) {
        block = this.far[block];                       //@ leap
      } else {
        block = this.below[block];                     //@ step
      }
    }
    return this.colour[block];                         //@ answer
  }
}
`,
        java: `
import java.util.*;

class Towers {
  private static class Block {
    int colour, height;
    Block below, far;
  }

  private final List<Block> tops = new ArrayList<>();

  Towers() {
    Block ground = new Block();                        //@ begin
    ground.below = ground.far = ground;                //@ begin
    tops.add(ground);                                  //@ begin
  }

  int put(int tower, int colour) {
    Block under = tops.get(tower), block = new Block();   //@ put
    Block middle = under.far, end = middle.far;        //@ put
    if (under.height - middle.height == middle.height - end.height) {
      block.far = end;                                 //@ join
    } else {
      block.far = under;                               //@ near
    }
    block.below = under;                               //@ put
    block.height = under.height + 1;                   //@ put
    block.colour = colour;                             //@ put
    tops.add(block);                                   //@ put
    return tops.size() - 1;                            //@ put
  }

  int takeOff(int tower) {
    tops.add(tops.get(tower).below);                   //@ take
    return tops.size() - 1;                            //@ take
  }

  int fromTop(int tower, int k) {
    Block block = tops.get(tower);
    int want = block.height - k + 1;
    if (want < 1) return -1;                           //@ short
    while (block.height > want) {
      if (block.far.height >= want) {
        block = block.far;                             //@ leap
      } else {
        block = block.below;                           //@ step
      }
    }
    return block.colour;                               //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Towers {
  struct Block {
    int colour, height;
    Block *below, *far;
  };
  vector<Block*> tops;

 public:
  Towers() {
    Block* ground = new Block{-1, 0, nullptr, nullptr};   //@ begin
    ground->below = ground->far = ground;              //@ begin
    tops.push_back(ground);                            //@ begin
  }

  int put(int tower, int colour) {
    Block* under = tops[tower];                        //@ put
    Block* block = new Block{colour, under->height + 1, under, under};   //@ put
    Block *middle = under->far, *end = middle->far;    //@ put
    if (under->height - middle->height == middle->height - end->height) {
      block->far = end;                                //@ join
    } else {
      block->far = under;                              //@ near
    }
    tops.push_back(block);                             //@ put
    return tops.size() - 1;                            //@ put
  }

  int takeOff(int tower) {
    tops.push_back(tops[tower]->below);                //@ take
    return tops.size() - 1;                            //@ take
  }

  int fromTop(int tower, int k) {
    Block* block = tops[tower];
    int want = block->height - k + 1;
    if (want < 1) return -1;                           //@ short
    while (block->height > want) {
      if (block->far->height >= want) {
        block = block->far;                            //@ leap
      } else {
        block = block->below;                          //@ step
      }
    }
    return block->colour;                              //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Changes the old tower as well', js: but(['this.tops.push(block);', 'this.tops[tower] = block; this.tops.push(block);'], ['this.tops.push(rest);', 'this.tops[tower] = rest; this.tops.push(rest);']) },
    { name: 'Goes on from the newest tower', js: but(['under = this.tops[tower]', 'under = this.tops[this.tops.length - 1]'], ['this.below[this.tops[tower]]', 'this.below[this.tops[this.tops.length - 1]]']) },
    { name: 'Counts from the ground', js: but(['want = this.height[block] - k + 1;', 'want = k > this.height[block] ? 0 : k;']) },
    { name: 'Counts k from 0', js: but(['want = this.height[block] - k + 1;', 'want = this.height[block] - k;']) },
    { name: 'Stops at the lowest block', js: but(['if (want < 1) return -1;', 'if (want < 1) want = 1;']) },
    { name: 'Gives no number to an empty copy', js: but(['    this.tops.push(rest);', '    if (this.tops[tower] === 0) return tower;\n    this.tops.push(rest);']) },
  ],
  mistakes: [
    { title: 'Changing what others still use', text: 'If a list is handed on to the new tower and then changed, the old tower changes with it, because both names mean the same list. Make a new block and leave all old ones alone.', wrong: 'Changes the old tower as well', shows: { calls: [['put', 0, 1], ['put', 1, 2], ['fromTop', 1, 1]] } },
    { title: 'Always going on from the newest', text: 'With an ordinary undo that is right. Here every call names the tower it starts from, and that can be one from long ago.', wrong: 'Goes on from the newest tower', shows: { calls: [['put', 0, 1], ['put', 0, 2], ['fromTop', 2, 2]] } },
    { title: 'Counting from the wrong end', text: 'Heights count from the ground, `k` counts from the top. The wanted height is height − k + 1, and the 1 is there because the top block is the first and not the one numbered 0.', wrong: 'Counts from the ground', shows: { calls: [['put', 0, 1], ['put', 1, 2], ['fromTop', 2, 1]] } },
    { title: 'Jumping past the ground', text: 'If the ground points at itself, a walk that is too long ends there without an error. Compare `k` with the height before you start, and answer -1.', wrong: 'Stops at the lowest block', shows: { calls: [['put', 0, 1], ['fromTop', 1, 2]] } },
    { title: 'No tower for an empty copy', text: '`takeOff` on an empty tower changes nothing, but it still adds a tower to the album. Without it all later numbers are wrong by one.', wrong: 'Gives no number to an empty copy', shows: { calls: [['takeOff', 0], ['put', 0, 3]] } },
  ],
  questions: [
    { q: 'Would a list of all changes be enough?', a: 'You could play the changes again from the start for each question, or go back from the newest state. With towers that branch off from old ones, that takes as many steps as there were changes in between, up to 100,000 for one question.' },
    { q: 'Can all questions be answered at the end instead?', a: 'Yes. Build the tree, walk through it once from the ground and keep the way to the present block in an array. The k-th block from the top is then read off directly. That only works if nobody waits for an answer.' },
    { q: 'Is the memory of the blocks ever freed?', a: 'Not while the album holds a tower that uses them. In Java, Python and JavaScript a block goes away by itself when no tower and no block leads to it any more. In C++ you would count the arrows to each block, for instance with `shared_ptr`.' },
    { q: 'Does a queue work in the same way?', a: 'Not quite. A queue changes at both ends, and the arrow of an old last element would have to change. Two such stacks can be put together to a queue that keeps its versions, but it takes some care to keep every step short.' },
  ],
  related: ['undo-and-redo', 'k-th-node-above', 'list-with-numbered-states'],
}
