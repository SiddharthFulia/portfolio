const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const places = (n) => `${n} ${n === 1 ? 'place' : 'places'}`
const stretch = (a, b) => (b - a === 1 ? `place ${a}` : `${a} to ${b - 1}`)

/** The fast way, for the tests that have to know which addresses are lent, and for the pictures. */
function memoryOf(size) {
  let leaves = 1
  while (leaves < size) leaves *= 2
  const longest = Array(2 * leaves).fill(0), taken = Array(size).fill(0), begin = Array(size + 1).fill(-1)
  const put = (start, length) => {
    let i = leaves + start
    longest[i] = length
    if (length) begin[start + length] = start
    while (i > 1) {
      i >>= 1
      const best = Math.max(longest[2 * i], longest[2 * i + 1])
      if (longest[i] === best) break
      longest[i] = best
    }
  }
  put(0, size)
  return {
    leaves, longest, taken,
    lend(count) {
      if (longest[1] < count) return -1
      let i = 1
      while (i < leaves) { i *= 2; if (longest[i] < count) i++ }
      const address = i - leaves, gap = longest[i]
      put(address, 0)
      if (gap > count) put(address + count, gap - count)
      taken[address] = count
      return address
    },
    giveBack(address) {
      if (address >= size || !taken[address]) return -1
      let start = address, end = address + taken[address]
      taken[address] = 0
      const behind = end < size ? longest[leaves + end] : 0
      if (behind) { put(end, 0); end += behind }
      const left = begin[address]
      if (left >= 0 && longest[leaves + left] === address - left) start = left
      put(start, end - start)
      return end - start
    },
  }
}
/** The fast way once more as a text. Each wrong answer is this text with one or two places changed, so that it is fast enough for the large tests. */
const FAST = `
class Memory {
  constructor(size) {
    this.size = size;
    this.leaves = 1;
    while (this.leaves < size) this.leaves *= 2;
    this.longest = new Int32Array(2 * this.leaves);
    this.taken = new Int32Array(size);
    this.begin = new Int32Array(size + 1).fill(-1);
    this.put(0, size);
  }
  put(start, length) {
    let i = this.leaves + start;
    this.longest[i] = length;
    if (length) this.begin[start + length] = start;
    while (i > 1) {
      i >>= 1;
      this.longest[i] = Math.max(this.longest[2 * i], this.longest[2 * i + 1]);
    }
  }
  lend(count) {
    if (this.longest[1] < count) return -1;
    let i = 1;
    while (i < this.leaves) {
      i *= 2;
      if (this.longest[i] < count) i++;
    }
    const address = i - this.leaves, gap = this.longest[i];
    this.put(address, 0);
    if (gap > count) this.put(address + count, gap - count);
    this.taken[address] = count;
    return address;
  }
  giveBack(address) {
    if (address >= this.size || !this.taken[address]) return -1;
    let start = address, end = address + this.taken[address];
    this.taken[address] = 0;
    const behind = end < this.size ? this.longest[this.leaves + end] : 0;
    if (behind) { this.put(end, 0); end += behind; }
    const left = this.begin[address];
    if (left >= 0 && this.longest[this.leaves + left] === address - left) start = left;
    this.put(start, end - start);
    return end - start;
  }
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), FAST)
const ALONE = ['if (left >= 0 && this.longest[this.leaves + left] === address - left) start = left;', '']

/** Blocks get the letters A, B, C in the order in which they are lent. */
const letters = 'ABCDEFGHIJKLMNOP'

export default {
  rank: 9021,
  title: 'Memory that is lent and given back',
  known: ['First fit', 'Free list'],
  also: ['design a memory allocator', 'malloc and free', 'allocate and free blocks of memory', 'heap allocator'],
  level: 'hard',
  sections: ['design', 'range-queries'],
  parts: { 'linked-lists': 'lists-inside-structures' },
  tags: ['linked list', 'design', 'segment tree', 'simulation'],
  topics: ['linked-lists', 'segment-trees'],
  about: 'Programs borrow neighbouring places of a memory and give them back. Always take the first gap that is large enough.',

  task: [
    'The memory of a small computer is a row of `size` places, counted from 0. Programs borrow blocks of places that lie side by side, and give them back in any order. Build the class `Memory(size)` that keeps the books. At first everything is free.',
    '`lend(count)` looks for the **first** gap from the left with at least `count` free places side by side. The block begins at the first place of this gap. Return this place, the address of the block, or -1 if no gap is large enough.',
    '`giveBack(address)` frees the block that begins at `address` and returns how long the gap is in which its places lie now, free neighbours on both sides included. If no lent block begins at `address`, nothing changes and the answer is -1.',
  ],
  call: {
    kind: 'class',
    name: 'Memory',
    takes: {
      size: { type: 'int', label: 'Places of the memory', min: 1, max: 1000000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000, least: 1, upTo: 60000, most: 12 },
    },
    does: { lend: { takes: { count: 'int' }, gives: 'int' }, giveBack: { takes: { address: 'int' }, gives: 'int' } },
    valid: ({ calls }) => (calls.some(([verb, x]) => verb === 'lend' && x < 1) ? 'A program has to ask for at least one place.' : undefined),
  },
  examples: [
    { in: { size: 8, calls: [['lend', 3], ['lend', 2], ['lend', 2], ['giveBack', 0], ['lend', 2], ['giveBack', 3], ['lend', 3], ['giveBack', 4], ['lend', 2]] }, out: [0, 3, 5, 3, 0, 3, 2, -1, -1], why: 'The fourth block takes places 0 and 1, so place 2 stays free. When the block at 3 comes back, 2, 3 and 4 are one gap of 3, and the next block fits into it. No block begins at 4, and at the end only place 7 is free.' },
    { in: { size: 5, calls: [['giveBack', 0], ['lend', 5], ['lend', 1], ['giveBack', 0], ['lend', 6], ['lend', 4]] }, out: [-1, 0, -1, 5, -1, 0], why: 'At first nothing is lent, so nothing can come back. A block of 5 fills the whole memory, and 6 places never fit.' },
  ],
  limits: [
    { is: 'Up to 60,000 calls', so: 'Tens of thousands of blocks can be lent at once. Walking past all of them in each call takes more than a billion steps.' },
    { is: 'A memory of 1 to 1,000,000 places', so: 'Going through the places one by one is out of the question. A few numbers for each place are fine.' },
  ],
  hints: [
    'Hang the lent blocks on a list in the order of their addresses. Where are the gaps then, and what happens to them when a block is taken out?',
    'That is right, but a list has to be walked. What would you have to know about the left half of the memory to skip it in one step?',
    'Write the length of each gap at the place where it begins, and keep the largest number for every half, quarter and so on. For joining you also need to know, at the end of a gap, where it began.',
  ],
  asks: {
    views: { memory: { type: 'row', label: 'the memory, with the letters of the blocks' } },
    *steps() {
      const draw = (say, text, tone = {}) => ({ say, memory: { cells: [...text].map((x) => (x === '.' ? '' : x)), tone } })
      yield draw('Three programs borrow 3, 2 and 2 places. The blocks begin at 0, 3 and 5.', 'AAABBCC.')
      yield draw('Block A comes back. Its places are a gap of 3 now, because B lies right behind it.', '...BBCC.', { good: [0, 1, 2] })
      yield draw('Somebody wants 2 places. The first gap is large enough, and place 2 is left over.', 'DD.BBCC.', { now: [0, 1], good: [2] })
      yield draw('B comes back. Place 2 was free already, so this is one gap of 3 and not of 2.', 'DD...CC.', { good: [2, 3, 4] })
      yield draw('3 places are wanted, and they fit in there.', 'DDEEECC.', { now: [2, 3, 4] })
      yield draw('Somebody gives back address 4. A block lies there, but it begins at 2. The answer is -1.', 'DDEEECC.', { bad: [4] })
      yield draw('2 more places are wanted. Only place 7 is free, so the answer is -1.', 'DDEEECC.', { bad: [7] })
    },
  },
  hidden: [
    { name: 'A memory of one place', in: { size: 1, calls: [['lend', 2], ['lend', 1], ['lend', 1], ['giveBack', 0], ['lend', 1]] }, breaks: 'Asking for a gap that is longer than the block. One place has to do for one place, and a tree of one node has to work.', catches: ['Wants a gap longer than the block'] },
    { name: 'Free on both sides', in: { size: 6, calls: [['lend', 2], ['lend', 2], ['lend', 2], ['giveBack', 0], ['giveBack', 4], ['giveBack', 2], ['lend', 6]] }, breaks: 'Joining a returned block with one neighbour only, or with none. All 6 places are one gap in the end.', catches: ['Leaves gaps side by side', 'Joins only with the gap behind'] },
    { name: 'More than there is', in: { size: 3, calls: [['lend', 4]] }, breaks: 'Handing out a block that runs over the end. 4 places do not fit into a memory of 3.' },
    { name: 'From the front to the back', in: { size: 7, calls: [['lend', 2], ['lend', 2], ['lend', 2], ['giveBack', 0], ['giveBack', 2], ['giveBack', 4], ['giveBack', 0]] }, breaks: 'Looking only behind the returned block. The free places lie before it each time, and the gap grows to 2, 4 and 7. Then a block comes back twice.', catches: ['Joins only with the gap behind', 'Takes a block back twice'] },
    { name: 'The end of the memory is tighter', in: { size: 6, calls: [['lend', 3], ['giveBack', 2], ['lend', 1], ['giveBack', 0], ['lend', 2], ['giveBack', 1], ['lend', 2]] }, breaks: 'Choosing the two places at the end, since they fit exactly. The gap of 3 at the front comes first.', catches: ['Takes the gap that fits best', 'Takes any address inside a block'] },
    { name: 'An address in the middle', in: { size: 5, calls: [['lend', 3], ['giveBack', 1], ['giveBack', 2], ['lend', 3], ['giveBack', 0]] }, breaks: 'Freeing the block that lies over the address. It has to **begin** there.', catches: ['Takes any address inside a block'] },
    { name: 'A tighter gap farther right', in: { size: 8, calls: [['lend', 3], ['lend', 1], ['lend', 2], ['lend', 2], ['giveBack', 0], ['giveBack', 4], ['lend', 2], ['lend', 2]] }, breaks: 'Choosing the gap with the fewest places left over. The gap at 4 fits exactly, but the one at 0 comes first.', catches: ['Takes the gap that fits best'] },
    { name: 'Three gaps to choose from', in: { size: 8, calls: [['lend', 3], ['lend', 1], ['lend', 2], ['lend', 1], ['giveBack', 0], ['giveBack', 4], ['lend', 1], ['lend', 2], ['lend', 2]] }, breaks: 'Any other order than from the left. Gaps of 3, 2 and 1 are there, and a single place is wanted: it comes from the gap of 3.', catches: ['Takes the gap that fits best'] },
    { name: 'The gap before it is used up', in: { size: 6, calls: [['lend', 2], ['lend', 2], ['giveBack', 0], ['lend', 2], ['giveBack', 2]] }, breaks: 'An old note about a gap. Places 0 and 1 were free once, but they are lent again, so the gap has 4 places and not 6.', catches: ['Believes an old note about a gap'] },
    { name: 'Addresses beyond the end', in: { size: 3, calls: [['giveBack', 3], ['giveBack', 1000000], ['lend', 1000000], ['lend', 2], ['giveBack', 2]] }, breaks: 'Reading behind the last place. Anybody may name any address, and the answer is -1.' },
    { name: '5,000 calls, by chance', size: 5000, make: 'random', breaks: 'Not noting that a block has come back, or freeing a block by an address in its middle. Some calls name addresses at which nothing begins.', catches: ['Takes a block back twice', 'Takes any address inside a block', 'Leaves gaps side by side'] },
    { name: 'Largest size, one place each', size: 60000, make: (r, n) => ({ size: 1000000, calls: range(0, n).map(() => ['lend', 1]) }), want: ({ calls }) => calls.map((_, i) => i), breaks: 'Walking past all blocks to the first gap. In the end 59,999 blocks lie before it, and all walks together have 1.8 billion steps.', catches: ['chain-of-blocks'] },
    { name: 'Largest size, gaps too small', size: 60000, make(r, n) {
      const blocks = Math.ceil(n / 2), back = Math.floor(n / 4)
      return { size: 1000000, calls: range(0, n).map((i) => (i < blocks ? ['lend', 3] : i < blocks + back ? ['giveBack', 6 * (i - blocks)] : ['lend', 4])) }
    }, breaks: 'Looking at the gaps one by one. 15,000 gaps of 3 places lie in front, and then blocks of 4 are wanted.', catches: ['chain-of-blocks'] },
    { name: 'Largest size, everything comes back', size: 60000, make(r, n) {
      const blocks = (n - 1) >> 1, longs = r.ints(blocks, 1, 33), memory = memoryOf(1000000), at = longs.map((x) => memory.lend(x)), rest = n - 1 - 2 * blocks
      return { size: 1000000, calls: [...longs.map((x) => ['lend', x]), ...r.shuffle(at).map((a) => ['giveBack', a]), ...range(0, rest).map(() => ['giveBack', 7]), ['lend', 1000000]] }
    }, breaks: 'A single gap that is not joined with its neighbour. At the very end one program wants the whole memory.', catches: ['chain-of-blocks', 'Leaves gaps side by side', 'Joins only with the gap behind'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Any wrong note: thousands of blocks come back in no order, and each later address depends on all gaps before it.', catches: ['chain-of-blocks', 'Leaves gaps side by side', 'Joins only with the gap behind', 'Takes a block back twice', 'Believes an old note about a gap'] },
  ],
  random(r, n = r.int(7, 12)) {
    const small = n <= 12, size = small ? r.int(4, 8) : 1000000, memory = memoryOf(size), lent = []
    let gone = 0
    const calls = r.list(n, () => {
      if (lent.length && r.chance(small ? 0.45 : 0.42)) {
        const i = r.int(0, lent.length - 1), address = lent[i]
        if (r.chance(0.15)) {
          const odd = r.chance(0.5) ? gone : r.int(0, size)
          return ['giveBack', lent.includes(odd) ? size : odd]
        }
        lent[i] = lent[lent.length - 1]
        lent.pop()
        memory.giveBack(address)
        gone = address
        return ['giveBack', address]
      }
      const count = small ? r.int(1, r.chance(0.5) ? 2 : 4) : r.chance(0.01) ? r.int(1000, 50000) : r.int(1, 120), address = memory.lend(count)
      if (address >= 0) lent.push(address)
      return ['lend', count]
    })
    return { size, calls }
  },
  worst: (n) => ({ size: 1000000, calls: range(0, n).map(() => ['lend', 1]) }),

  approaches: [
    {
      id: 'chain-of-blocks',
      name: 'A chain of the lent blocks',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Each call walks along the chain up to its place, and there can be as many blocks as calls. The size of the memory plays no part.',
      idea: [
        'Keep only the lent blocks, as a linked list in the order of their addresses. Nobody has to write down the gaps: each one lies between the end of a block and the start of the next. One empty block in front and one behind the last place save the special cases.',
        'To lend, walk until the next block begins far enough away, and tie a new block in there. To take back, walk to the block that begins at the address and untie it.',
      ],
      right: 'The list is sorted and no two blocks overlap, so between a block and the next one everything is free, and no other free places exist. The first gap met on the walk is the first from the left. When a block is untied, the gap before it, its own places and the gap behind it lie between the same two blocks. So they are one gap without any joining.',
      use: 'For some thousand blocks. Small systems work like this, mostly with the free parts on the list.',
      views: { memory: { type: 'row', label: 'the memory' }, chain: { type: 'list', label: 'the lent blocks between two empty ones' } },
      *steps({ size, calls }) {
        const blocks = [{ name: 'start', start: 0, end: 0 }, { name: 'end', start: size, end: size }], out = []
        let count = 0
        const draw = (at, say, node, tone = {}, mark = {}) => ({
          at, say, vars: {},
          memory: { cells: range(0, size).map((i) => blocks.find((b) => b.start <= i && i < b.end)?.name ?? ''), tone: mark },
          chain: { cells: blocks.map((b) => b.name), tone, at: node === null ? {} : { node } },
        })
        yield draw('begin', `All ${places(size)} are free. The chain has only its two ends.`, null)
        for (const [verb, x] of calls) {
          let k = 0
          if (verb === 'lend') {
            while (k + 1 < blocks.length && blocks[k + 1].start - blocks[k].end < x) k++
            if (k + 1 === blocks.length) {
              out.push(-1)
              yield draw(['walk', 'none'], `Lend ${x}: between no two blocks are ${places(x)} free. The answer is -1.`, null, { bad: range(0, blocks.length) })
              continue
            }
            const from = blocks[k], gap = blocks[k + 1].start - from.end
            out.push(from.end)
            blocks.splice(k + 1, 0, { name: letters[count++] ?? '?', start: from.end, end: from.end + x })
            yield draw([...(k ? ['walk'] : []), 'tie'], `Lend ${x}: ${k ? `behind ${from.name}` : 'at the start'} ${gap === 1 ? 'is 1 place' : `are ${gap} places`} free. Tie ${blocks[k + 1].name} in there, at address ${from.end}.`, k, { kept: range(0, k), good: [k + 1] }, { good: range(from.end, from.end + x) })
          } else {
            while (k + 1 < blocks.length && blocks[k + 1].start < x) k++
            const gone = blocks[k + 1]
            if (!gone || gone.start !== x || gone.name === 'end') {
              out.push(-1)
              yield draw([...(k ? ['seek'] : []), 'stranger'], `Give back ${x}: no block begins at ${x}. The answer is -1.`, k, { kept: range(0, k) }, x < size ? { bad: [x] } : {})
              continue
            }
            blocks.splice(k + 1, 1)
            const from = blocks[k], to = blocks[k + 1]
            out.push(to.start - from.end)
            yield draw([...(k ? ['seek'] : []), 'untie'], `Give back ${x}: untie ${gone.name}. Between ${k ? from.name : 'the start'} and ${to.name === 'end' ? 'the end' : to.name} ${to.start - from.end === 1 ? 'is 1 place' : `are ${to.start - from.end} places`} free now.`, k, { kept: range(0, k) }, { good: range(from.end, to.start) })
          }
        }
        yield draw([], 'All calls are answered.', null)
        return out
      },
      code: {
        python: `
class Block:
    def __init__(self, start, end, after):
        self.start = start
        self.end = end
        self.next = after

class Memory:
    def __init__(self, size):
        self.front = Block(0, 0, Block(size, size, None))     #@ begin

    def lend(self, count):
        node = self.front
        while node.next and node.next.start - node.end < count:
            node = node.next                                  #@ walk
        if not node.next:
            return -1                                         #@ none
        node.next = Block(node.end, node.end + count, node.next)   #@ tie
        return node.end                                       #@ tie

    def give_back(self, address):
        node = self.front
        while node.next and node.next.start < address:
            node = node.next                                  #@ seek
        gone = node.next
        if not gone or gone.start != address or not gone.next:
            return -1                                         #@ stranger
        node.next = gone.next                                 #@ untie
        return node.next.start - node.end                     #@ untie
`,
        js: `
class Memory {
  constructor(size) {
    const last = { start: size, end: size, next: null };      //@ begin
    this.front = { start: 0, end: 0, next: last };            //@ begin
  }
  lend(count) {
    let node = this.front;
    while (node.next && node.next.start - node.end < count) {
      node = node.next;                                       //@ walk
    }
    if (!node.next) return -1;                                //@ none
    node.next = { start: node.end, end: node.end + count, next: node.next };   //@ tie
    return node.end;                                          //@ tie
  }
  giveBack(address) {
    let node = this.front;
    while (node.next && node.next.start < address) {
      node = node.next;                                       //@ seek
    }
    const gone = node.next;
    if (!gone || gone.start !== address || !gone.next) return -1;   //@ stranger
    node.next = gone.next;                                    //@ untie
    return node.next.start - node.end;                        //@ untie
  }
}
`,
        java: `
class Memory {
  private static class Block {
    int start, end;
    Block next;
    Block(int start, int end, Block next) {
      this.start = start;
      this.end = end;
      this.next = next;
    }
  }

  private final Block front;

  Memory(int size) {
    front = new Block(0, 0, new Block(size, size, null));     //@ begin
  }

  int lend(int count) {
    Block node = front;
    while (node.next != null && node.next.start - node.end < count) {
      node = node.next;                                       //@ walk
    }
    if (node.next == null) return -1;                         //@ none
    node.next = new Block(node.end, node.end + count, node.next);   //@ tie
    return node.end;                                          //@ tie
  }

  int giveBack(int address) {
    Block node = front;
    while (node.next != null && node.next.start < address) {
      node = node.next;                                       //@ seek
    }
    Block gone = node.next;
    if (gone == null || gone.start != address || gone.next == null) return -1;   //@ stranger
    node.next = gone.next;                                    //@ untie
    return node.next.start - node.end;                        //@ untie
  }
}
`,
        cpp: `
class Memory {
  struct Block {
    int start, end;
    Block* next;
  };
  Block* front;

 public:
  Memory(int size) {
    front = new Block{0, 0, new Block{size, size, nullptr}};  //@ begin
  }

  int lend(int count) {
    Block* node = front;
    while (node->next && node->next->start - node->end < count) {
      node = node->next;                                      //@ walk
    }
    if (!node->next) return -1;                               //@ none
    node->next = new Block{node->end, node->end + count, node->next};   //@ tie
    return node->end;                                         //@ tie
  }

  int giveBack(int address) {
    Block* node = front;
    while (node->next && node->next->start < address) {
      node = node->next;                                      //@ seek
    }
    Block* gone = node->next;
    if (!gone || gone->start != address || !gone->next) return -1;   //@ stranger
    node->next = gone->next;                                  //@ untie
    delete gone;                                              //@ untie
    return node->next->start - node->end;                     //@ untie
  }
};
`,
      },
    },
    {
      id: 'tree-of-the-longest-gaps',
      name: 'A tree that knows the longest gap',
      time: 'O(n log m)', space: 'O(m)',
      cost: 'For n calls and a memory of m places. A call goes down the tree once and changes at most two leaves. With a million places that is 20 levels each time, however many blocks are lent.',
      idea: [
        'Write the length of each gap at the place where the gap **begins**, and 0 everywhere else. Over these numbers stands a tree in which every node holds the largest number below it. To lend, start at the top: if the left half has a number that is large enough, go left, else right. At the bottom is the first gap that fits.',
        'The block takes the front of the gap, and the rest becomes a gap that begins farther right. When a block comes back, look at its two ends. Behind it the number tells whether a gap begins there. For the front, note at the end of each gap where it began, and check that this gap still has the right length.',
      ],
      right: 'A node answers in one look whether any gap that begins below it is large enough. So going left whenever possible leads to the leftmost one. Gaps never lie side by side, because a returned block is joined at once with the gap before and the gap behind. An old note does no harm: it only counts if the gap that it names reaches exactly up to the block.',
      use: 'For many blocks at once. The notes at both ends of a block are also how real programs for lending memory join gaps without walking.',
      views: { memory: { type: 'row', label: 'the memory' }, tree: { type: 'tree', label: 'longest gap that begins below' } },
      *steps({ size, calls }) {
        const memory = memoryOf(size), { leaves, longest } = memory, names = Array(size).fill(''), out = []
        let count = 0
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: {}, memory: { cells: [...names], tone: mark }, tree: { cells: longest.slice(1), tone } })
        const up = (place) => { const way = []; for (let i = leaves + place; i; i >>= 1) way.push(i - 1); return way }
        yield draw('begin', `One gap of ${places(size)} begins at 0. Every node above it knows that.`, { now: up(0) })
        for (const [verb, x] of calls) {
          if (verb === 'lend') {
            if (longest[1] < x) {
              out.push(memory.lend(x))
              yield draw('none', `Lend ${x}: the longest gap of all has ${places(longest[1])}. The answer is -1.`, { bad: [0] })
              continue
            }
            let i = 1
            while (i < leaves) { i *= 2; if (longest[i] < x) i++ }
            const address = i - leaves, gap = longest[i], way = up(address).reverse().slice(1).map((k) => (k % 2 ? 'left' : 'right')).join(', ')
            if (leaves > 1) yield draw('down', `Lend ${x}: the top says ${longest[1]}, so it fits somewhere. ${way[0].toUpperCase()}${way.slice(1)}: at place ${address} begins the first such gap.`, { now: up(address) }, { pair: range(address, address + gap) })
            out.push(memory.lend(x))
            names.fill(letters[count++] ?? '?', address, address + x)
            yield draw(['take', ...(gap > x ? ['rest'] : [])], `${names[address]} gets ${stretch(address, address + x)}. ${gap > x ? `The gap begins at ${address + x} now and has ${places(gap - x)}.` : 'Nothing is left over, so the number there is 0.'}`, { now: [leaves + address - 1], ...(gap > x ? { good: [leaves + address + x - 1] } : {}) }, { now: range(address, address + x) })
          } else {
            const length = x < size ? memory.taken[x] : 0
            if (!length) {
              out.push(memory.giveBack(x))
              yield draw('stranger', `Give back ${x}: no block begins at ${x}. The answer is -1.`, {}, x < size ? { bad: [x] } : {})
              continue
            }
            const behind = x + length < size ? longest[leaves + x + length] : 0, total = memory.giveBack(x), name = names[x]
            out.push(total)
            const start = range(0, x + 1).find((i) => longest[leaves + i] && i + longest[leaves + i] > x)
            names.fill('', x, x + length)
            yield draw(['free', ...(behind ? ['behind'] : []), ...(start < x ? ['before'] : []), 'gap'], `${name} comes back. ${behind && start < x ? 'Both neighbours are free' : behind ? `Behind it ${places(behind)} ${behind === 1 ? 'is' : 'are'} free` : start < x ? `Before it ${places(x - start)} ${x - start === 1 ? 'is' : 'are'} free` : 'No neighbour is free'}, so the gap is ${stretch(start, start + total)}: ${places(total)}.`, { good: [leaves + start - 1] }, { good: range(start, start + total) })
          }
        }
        yield draw([], 'All calls are answered.')
        return out
      },
      code: {
        python: `
class Memory:
    def __init__(self, size):
        self.size, self.leaves = size, 1
        while self.leaves < size:
            self.leaves *= 2
        self.longest = [0] * (2 * self.leaves)
        self.taken = [0] * size
        self.begin = [-1] * (size + 1)
        self.put(0, size)                                     #@ begin

    def put(self, start, length):
        longest, i = self.longest, self.leaves + start
        longest[i] = length
        if length:
            self.begin[start + length] = start
        while i > 1:
            i //= 2
            best = max(longest[2 * i], longest[2 * i + 1])
            if longest[i] == best:
                break
            longest[i] = best

    def lend(self, count):
        if self.longest[1] < count:
            return -1                                         #@ none
        i = 1
        while i < self.leaves:
            i *= 2                                            #@ down
            if self.longest[i] < count:                       #@ down
                i += 1
        address, gap = i - self.leaves, self.longest[i]
        self.put(address, 0)                                  #@ take
        if gap > count:
            self.put(address + count, gap - count)            #@ rest
        self.taken[address] = count                           #@ take
        return address                                        #@ take

    def give_back(self, address):
        if address >= self.size or not self.taken[address]:
            return -1                                         #@ stranger
        start, end = address, address + self.taken[address]
        self.taken[address] = 0                               #@ free
        behind = self.longest[self.leaves + end] if end < self.size else 0
        if behind:
            self.put(end, 0)                                  #@ behind
            end += behind                                     #@ behind
        left = self.begin[address]
        if left >= 0 and self.longest[self.leaves + left] == address - left:
            start = left                                      #@ before
        self.put(start, end - start)                          #@ gap
        return end - start                                    #@ gap
`,
        js: `
class Memory {
  constructor(size) {
    this.size = size;
    this.leaves = 1;
    while (this.leaves < size) this.leaves *= 2;
    this.longest = new Int32Array(2 * this.leaves);
    this.taken = new Int32Array(size);
    this.begin = new Int32Array(size + 1).fill(-1);
    this.put(0, size);                                        //@ begin
  }
  put(start, length) {
    const longest = this.longest;
    let i = this.leaves + start;
    longest[i] = length;
    if (length) this.begin[start + length] = start;
    while (i > 1) {
      i >>= 1;
      const best = Math.max(longest[2 * i], longest[2 * i + 1]);
      if (longest[i] === best) break;
      longest[i] = best;
    }
  }
  lend(count) {
    if (this.longest[1] < count) return -1;                   //@ none
    let i = 1;
    while (i < this.leaves) {
      i *= 2;                                                 //@ down
      if (this.longest[i] < count) i++;                       //@ down
    }
    const address = i - this.leaves, gap = this.longest[i];
    this.put(address, 0);                                     //@ take
    if (gap > count) this.put(address + count, gap - count);  //@ rest
    this.taken[address] = count;                              //@ take
    return address;                                           //@ take
  }
  giveBack(address) {
    if (address >= this.size || !this.taken[address]) return -1;   //@ stranger
    let start = address, end = address + this.taken[address];
    this.taken[address] = 0;                                  //@ free
    const behind = end < this.size ? this.longest[this.leaves + end] : 0;
    if (behind) {
      this.put(end, 0);                                       //@ behind
      end += behind;                                          //@ behind
    }
    const left = this.begin[address];
    if (left >= 0 && this.longest[this.leaves + left] === address - left) {
      start = left;                                           //@ before
    }
    this.put(start, end - start);                             //@ gap
    return end - start;                                       //@ gap
  }
}
`,
        java: `
import java.util.*;

class Memory {
  private final int size;
  private int leaves = 1;
  private final int[] longest, taken, begin;

  Memory(int size) {
    this.size = size;
    while (leaves < size) leaves *= 2;
    longest = new int[2 * leaves];
    taken = new int[size];
    begin = new int[size + 1];
    Arrays.fill(begin, -1);
    put(0, size);                                             //@ begin
  }

  private void put(int start, int length) {
    int i = leaves + start;
    longest[i] = length;
    if (length > 0) begin[start + length] = start;
    while (i > 1) {
      i /= 2;
      int best = Math.max(longest[2 * i], longest[2 * i + 1]);
      if (longest[i] == best) break;
      longest[i] = best;
    }
  }

  int lend(int count) {
    if (longest[1] < count) return -1;                        //@ none
    int i = 1;
    while (i < leaves) {
      i *= 2;                                                 //@ down
      if (longest[i] < count) i++;                            //@ down
    }
    int address = i - leaves, gap = longest[i];
    put(address, 0);                                          //@ take
    if (gap > count) put(address + count, gap - count);       //@ rest
    taken[address] = count;                                   //@ take
    return address;                                           //@ take
  }

  int giveBack(int address) {
    if (address >= size || taken[address] == 0) return -1;    //@ stranger
    int start = address, end = address + taken[address];
    taken[address] = 0;                                       //@ free
    int behind = end < size ? longest[leaves + end] : 0;
    if (behind > 0) {
      put(end, 0);                                            //@ behind
      end += behind;                                          //@ behind
    }
    int left = begin[address];
    if (left >= 0 && longest[leaves + left] == address - left) {
      start = left;                                           //@ before
    }
    put(start, end - start);                                  //@ gap
    return end - start;                                       //@ gap
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class Memory {
  int size, leaves = 1;
  vector<int> longest, taken, begin;

  void put(int start, int length) {
    int i = leaves + start;
    longest[i] = length;
    if (length) begin[start + length] = start;
    while (i > 1) {
      i /= 2;
      int best = max(longest[2 * i], longest[2 * i + 1]);
      if (longest[i] == best) break;
      longest[i] = best;
    }
  }

 public:
  Memory(int size) : size(size), taken(size), begin(size + 1, -1) {
    while (leaves < size) leaves *= 2;
    longest.assign(2 * leaves, 0);
    put(0, size);                                             //@ begin
  }

  int lend(int count) {
    if (longest[1] < count) return -1;                        //@ none
    int i = 1;
    while (i < leaves) {
      i *= 2;                                                 //@ down
      if (longest[i] < count) i++;                            //@ down
    }
    int address = i - leaves, gap = longest[i];
    put(address, 0);                                          //@ take
    if (gap > count) put(address + count, gap - count);       //@ rest
    taken[address] = count;                                   //@ take
    return address;                                           //@ take
  }

  int giveBack(int address) {
    if (address >= size || !taken[address]) return -1;        //@ stranger
    int start = address, end = address + taken[address];
    taken[address] = 0;                                       //@ free
    int behind = end < size ? longest[leaves + end] : 0;
    if (behind) {
      put(end, 0);                                            //@ behind
      end += behind;                                          //@ behind
    }
    int left = begin[address];
    if (left >= 0 && longest[leaves + left] == address - left) {
      start = left;                                           //@ before
    }
    put(start, end - start);                                  //@ gap
    return end - start;                                       //@ gap
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Leaves gaps side by side', js: but(['if (behind) { this.put(end, 0); end += behind; }', ''], ALONE) },
    { name: 'Joins only with the gap behind', js: but(ALONE) },
    {
      name: 'Takes the gap that fits best',
      js: `
class Memory {
  constructor(size) { this.size = size; this.blocks = []; }
  gaps() {
    const all = [];
    let end = 0;
    for (const b of this.blocks) { all.push([end, b.start]); end = b.start + b.count; }
    all.push([end, this.size]);
    return all;
  }
  lend(count) {
    let best = null;
    for (const [from, to] of this.gaps()) if (to - from >= count && (!best || to - from < best[1] - best[0])) best = [from, to];
    if (!best) return -1;
    this.blocks.push({ start: best[0], count });
    this.blocks.sort((a, b) => a.start - b.start);
    return best[0];
  }
  giveBack(address) {
    const i = this.blocks.findIndex((b) => b.start === address);
    if (i < 0) return -1;
    this.blocks.splice(i, 1);
    const [from, to] = this.gaps()[i];
    return to - from;
  }
}
`,
    },
    { name: 'Takes a block back twice', js: but(['this.taken[address] = 0;', '']) },
    {
      name: 'Takes any address inside a block',
      js: but(['giveBack(address) {', `giveBack(address) {
    if (address >= this.size) return -1;
    for (let a = address; a >= 0; a--) if (this.taken[a]) { if (a + this.taken[a] > address) address = a; break; }`]),
    },
    { name: 'Wants a gap longer than the block', js: but(['this.longest[1] < count', 'this.longest[1] <= count'], ['this.longest[i] < count', 'this.longest[i] <= count']) },
    { name: 'Believes an old note about a gap', js: but([' && this.longest[this.leaves + left] === address - left', '']) },
  ],
  mistakes: [
    { title: 'Gaps that stay cut in pieces', text: 'If a returned block only becomes a gap of its own, the memory falls into small pieces over time. Then a large block is refused although enough places lie free side by side.', wrong: 'Leaves gaps side by side', shows: { size: 4, calls: [['lend', 2], ['lend', 2], ['giveBack', 0], ['giveBack', 2], ['lend', 4]] } },
    { title: 'Forgetting the gap in front', text: 'The gap behind a block is quick to find, since it begins where the block ends. The one in front is known only by its start. So leave a note at its end as well, or keep arrows in both directions.', wrong: 'Joins only with the gap behind', shows: { size: 4, calls: [['lend', 2], ['lend', 2], ['giveBack', 0], ['giveBack', 2]] } },
    { title: 'Trusting a note that is out of date', text: 'The note says that a gap ends here and where it began. When that gap is lent, the note stays behind. Delete it then, or check whether the gap at the noted start is still as long as it should be.', wrong: 'Believes an old note about a gap', shows: { size: 5, calls: [['lend', 2], ['lend', 1], ['giveBack', 0], ['lend', 2], ['giveBack', 2]] } },
    { title: 'Looking for the best gap', text: 'The smallest gap that is large enough sounds thrifty. But the task asks for the first one, and from the first different address on all later ones differ too.', wrong: 'Takes the gap that fits best', shows: { size: 6, calls: [['lend', 3], ['lend', 1], ['giveBack', 0], ['lend', 1]] } },
    { title: 'Freeing what is free', text: 'A program may hand in the same address twice, or one that was never lent. Take the block out of your books when it comes back, and ask the books first each time.', wrong: 'Takes a block back twice', shows: { size: 2, calls: [['lend', 1], ['giveBack', 0], ['giveBack', 0]] } },
  ],
  questions: [
    { q: 'Why does the tree hold the gap only at its beginning?', a: 'Then lending changes two leaves at most, whatever the length of the block. If every place knew its gap, a block of 50,000 places would change 50,000 numbers.' },
    { q: 'Would a list of the gaps alone be faster?', a: 'To lend, often yes, because lent blocks are not walked past. But there can be as many gaps as blocks, and if all of them are too small, the walk is as long as before.' },
    { q: 'Is taking the first gap a good rule?', a: 'It is quick and keeps the far end free for large blocks. Small leftovers gather at the front, though. Real systems often keep separate lists for blocks of similar size, so that a search begins among the right ones.' },
    { q: 'What if the memory had billions of places?', a: 'Then an array with a few numbers for each place is too much. Keep the gaps in a balanced search tree by address, and in each node the longest gap below it. The walk down stays the same.' },
  ],
  related: ['room-for-one-more-booking', 'set-of-number-ranges', 'list-in-levels'],
}
