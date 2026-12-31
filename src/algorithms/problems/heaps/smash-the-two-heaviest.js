const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const swap = (list, a, b) => { [list[a], list[b]] = [list[b], list[a]] }
function rise(heap, i) { while (i > 0 && heap[i] > heap[(i - 1) >> 1]) { swap(heap, i, (i - 1) >> 1); i = (i - 1) >> 1 } return i }
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) heap[0] = last
  for (let i = 0; ;) {
    const kid = [2 * i + 1, 2 * i + 2].filter((k) => k < heap.length).sort((a, b) => heap[b] - heap[a])[0]
    if (kid === undefined || heap[kid] <= heap[i]) return top
    swap(heap, i, kid)
    i = kid
  }
}
const ROUNDS = ['heavy', 'light', 'left']

export default {
  rank: 259,
  title: 'Smash the two heaviest',
  also: ['last stone weight', 'last block standing'],
  level: 'easy',
  tags: ['heap', 'simulation'],
  topics: ['heaps'],
  about: 'The two heaviest blocks meet and only their difference stays. Repeat until at most one block is left. How heavy is it?',

  task: [
    'Blocks of ice lie on a frozen lake, and `blocks` tells how heavy each of them is. In every round the two heaviest are pushed against each other. The lighter one bursts, and the heavier one loses as much weight as the lighter one had. If both weigh the same, both are gone.',
    'The rounds go on until at most one block is left. Return its weight, or 0 when none is left.',
  ],
  call: {
    name: 'lastBlock',
    takes: { blocks: { type: 'int[]', label: 'Blocks', min: 1, max: 1000000, least: 0, upTo: 20000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { blocks: [6, 8, 7, 1, 9, 6] }, out: 3, why: '9 meets 8 and 1 stays. 7 meets 6 and 1 stays. 6 meets 1, then 5 meets 1, then 4 meets 1. A block of 3 is left.' },
    { in: { blocks: [5, 2, 5, 2] }, out: 0, why: 'The two 5 destroy each other, then the two 2 do the same. The lake is empty.' },
    { in: { blocks: [10, 4, 3] }, out: 3, why: '10 meets 4 and 6 stays. That is still the heaviest, so it also meets 3.' },
  ],
  limits: [
    { is: '0 to 20,000 blocks', so: 'There are up to 19,999 rounds. Sorting 20,000 blocks anew in each of them is hundreds of millions of steps.' },
    { is: 'Each weight between 1 and 1,000,000', so: 'Weights only get smaller, so an `int` is always enough.' },
  ],
  hints: [
    'Play a few rounds by hand. Which blocks do you have to know in a round, and which ones can lie around in any order?',
    'The piece that stays is a block like any other. It may be the heaviest again, or land somewhere in the middle. Your store has to cope with both.',
    'You need three things: take out the largest, take out the next largest, put something in. One structure does each of them in a few steps.',
  ],
  asks: {
    views: { blocks: { type: 'row', label: 'blocks on the lake' }, rounds: { type: 'grid', label: 'rounds so far' } },
    *steps({ blocks }) {
      const rounds = [[9, 8, 1], [7, 6, 1], [6, 1, 5], [5, 1, 4], [4, 1, 3]], draw = (say, cells, tone = {}, n = 0, mark = []) => ({ say, blocks: { cells, tone }, rounds: { top: ROUNDS, rows: rounds.slice(0, n), tone: { good: mark } } })
      yield draw('Six blocks of ice and their weights. Always the two heaviest meet.', blocks)
      yield draw('9 and 8 are the heaviest. 8 bursts, and 9 loses 8 of its weight.', blocks, { now: [4, 1] })
      yield draw('A block of 1 is left of them. It lies on the lake like all the others and can be hit again.', [6, 1, 7, 1, 6], { good: [1] }, 1, [[0, 2]])
      yield draw('The small ones do not meet yet. 1 and 1 are the lightest, and only the two heaviest count.', [6, 1, 7, 1, 6], { bad: [1, 3], now: [2, 0] }, 1)
      yield draw('After five rounds a single block is left. Its weight is asked for: 3.', [3], { good: [0] }, 5, [[4, 2]])
    },
  },
  cases: [
    { name: 'No block at all', in: { blocks: [] } },
    { name: 'One block', in: { blocks: [7] } },
    { name: 'Two of the same weight', in: { blocks: [4, 4] } },
    { name: 'One heavy block and many light ones', in: { blocks: [20, 1, 2, 3, 1] } },
    { name: 'Three of the same weight', in: { blocks: [8, 8, 8] } },
    { name: 'A fairer split would leave less', in: { blocks: [4, 4, 5, 6, 7] } },
    { name: 'One, two and three digits', in: { blocks: [9, 100, 30, 8] } },
    { name: 'As heavy as possible', in: { blocks: [1000000, 1, 1000000, 999999] } },
  ],
  large: [1000, 20000],
  random: (r, n = r.int(0, 10)) => ({ blocks: r.ints(n, 1, n > 10 ? 1000000 : r.pick([6, 14, 40])) }),
  worst: (n) => ({ blocks: range(0, n).map((i) => 500000 + ((i * 7919) % 400009)) }),

  approaches: [
    {
      id: 'sort-before-every-round',
      name: 'Sort before every round',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'Every round destroys at least one block, so there are up to n - 1 rounds, and each one sorts everything that is left.',
      idea: [
        'Sort the blocks by weight. The two heaviest stand at the end, take them away. If something stays, put it behind the others.',
        'Now the last one is most likely at the wrong place. So sort again before the next round, until at most one block is left.',
      ],
      right: 'It does what the task says, word by word: after sorting, the last two are the heaviest. Each round makes the list shorter by one or two, so it comes to an end.',
      use: 'For a few dozen blocks, and to check a faster solution.',
      views: { blocks: { type: 'row', label: 'blocks, sorted by weight' }, rounds: { type: 'grid', label: 'rounds so far' } },
      *steps({ blocks }) {
        const list = [...blocks], rounds = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, blocks: { cells: list, tone }, rounds: { top: ROUNDS, rows: rounds, tone: { now: rounds.length && at !== 'end' ? [[rounds.length - 1, 2]] : [] } } })
        list.sort((a, b) => a - b)
        yield draw('sort', list.length > 1 ? 'Looked for are the two heaviest blocks. Sort all of them, then these two stand at the end.' : `${list.length ? 'There is only one block' : 'The lake is empty'}, so nothing can meet.`, { now: range(Math.max(0, list.length - 2), list.length) })
        while (list.length > 1) {
          const heavy = list.pop(), light = list.pop(), rest = heavy - light
          rounds.push([heavy, light, rest])
          if (rest) list.push(rest)
          yield draw('smash', rest ? `${heavy} meets ${light}. ${heavy} − ${light} = ${rest} stays and goes to the end of the list${list.length > 1 && rest < list.at(-2) ? ', where it is at the wrong place' : ''}.` : `${heavy} meets ${light}. They weigh the same, so both are gone.`, rest ? { good: [list.length - 1] } : {}, { heavy, light })
          if (list.length < 2) break
          const tidy = list.every((x, i) => !i || list[i - 1] <= x)
          list.sort((a, b) => a - b)
          yield draw('sort', `Sort all ${list.length} again${tidy ? '. Nobody had to move this time, but that is only known afterwards' : ', only because of one piece'}. The heaviest are ${list.at(-1)} and ${list.at(-2)} now.`, { now: [list.length - 2, list.length - 1] })
        }
        yield draw('end', list.length ? `One block is left. It weighs ${list[0]}.` : 'No block is left, so the answer is 0.', { good: list.length ? [0] : [] })
        return list[0] ?? 0
      },
      code: {
        python: `
def last_block(blocks):
    left = sorted(blocks)              #@ sort
    while len(left) > 1:
        heavy = left.pop()             #@ smash
        light = left.pop()             #@ smash
        if heavy > light:              #@ smash
            left.append(heavy - light) #@ smash
        left.sort()                    #@ sort
    return left[0] if left else 0      #@ end
`,
        js: `
function lastBlock(blocks) {
  const left = [...blocks].sort((a, b) => a - b);    //@ sort
  while (left.length > 1) {
    const heavy = left.pop();                        //@ smash
    const light = left.pop();                        //@ smash
    if (heavy > light) left.push(heavy - light);     //@ smash
    left.sort((a, b) => a - b);                      //@ sort
  }
  return left.length ? left[0] : 0;                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastBlock(int[] blocks) {
    List<Integer> left = new ArrayList<>();
    for (int weight : blocks) left.add(weight);
    Collections.sort(left);                          //@ sort
    while (left.size() > 1) {
      int heavy = left.remove(left.size() - 1);      //@ smash
      int light = left.remove(left.size() - 1);      //@ smash
      if (heavy > light) left.add(heavy - light);    //@ smash
      Collections.sort(left);                        //@ sort
    }
    return left.isEmpty() ? 0 : left.get(0);         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lastBlock(vector<int> blocks) {
  sort(blocks.begin(), blocks.end());                //@ sort
  while (blocks.size() > 1) {
    int heavy = blocks.back();                       //@ smash
    blocks.pop_back();
    int light = blocks.back();                       //@ smash
    blocks.pop_back();
    if (heavy > light) blocks.push_back(heavy - light);   //@ smash
    sort(blocks.begin(), blocks.end());              //@ sort
  }
  return blocks.empty() ? 0 : blocks[0];             //@ end
}
`,
      },
    },
    {
      id: 'heaviest-on-top',
      name: 'A heap with the heaviest on top',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Up to n - 1 rounds, each with two blocks taken off and one put in. Each of these moves a value over at most log n levels.',
      idea: [
        'Sorting works out the full order of all blocks, but a round asks only for the two heaviest. A **heap** promises just that: the largest is on top, and below it the order is loose. Taking the top off or putting a value in touches one way down the tree, not all blocks.',
        'Put all blocks into such a heap. In each round take the top off twice and put the difference back in. The heap in Python has the smallest on top, so the weights go in with a minus there.',
      ],
      right: 'The top is the heaviest at any time, and after it is taken off, the next top is the second heaviest. The piece that stays goes in like any other block and rises exactly as high as it belongs. So every round is the one the task describes, only found faster.',
      use: 'Whenever the largest of a changing collection is needed again and again and new values come in between.',
      views: { heap: { type: 'heap', label: 'blocks on the lake, the heaviest on top' }, rounds: { type: 'grid', label: 'rounds so far' } },
      *steps({ blocks }) {
        const heap = [], rounds = []
        for (const x of blocks) { heap.push(x); rise(heap, heap.length - 1) }
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, heap: { cells: heap, tone }, rounds: { top: ROUNDS, rows: rounds, tone: { now: rounds.length && at !== 'end' ? [[rounds.length - 1, 2]] : [] } } })
        yield draw('fill', heap.length ? `Looked for are the two heaviest blocks, round after round. In a heap the heaviest is always on top: ${heap[0]}.` : 'The lake is empty, and so is the heap.', { now: heap.length ? [0] : [] })
        if (heap.length > 2) yield draw('fill', 'The others are only loosely ordered: nobody is heavier than the block above. More order is not needed, and it would cost time.', { pair: range(1, heap.length) })
        while (heap.length > 1) {
          const heavy = takeTop(heap), light = heap[0]
          yield draw('take', `Take off ${heavy}, the heaviest. Then ${light} moves to the top, the second heaviest. These two meet.`, { now: [0] }, { heavy, light })
          takeTop(heap)
          const rest = heavy - light
          rounds.push([heavy, light, rest])
          if (!rest) { yield draw('put', `${heavy} and ${light} weigh the same, so both are gone.${heap.length ? ` The heaviest is ${heap[0]} now.` : ''}`, { now: heap.length ? [0] : [] }, { heavy, light }); continue }
          heap.push(rest)
          const at = rise(heap, heap.length - 1)
          yield draw(['put', 'rest'], heap.length === 1 ? `${heavy} − ${light} = ${rest} goes back in, and there is nobody else.` : at ? `${heavy} − ${light} = ${rest} goes back in at the end. Above it stands ${heap[(at - 1) >> 1]}, which is not lighter, so that is far enough. Nobody else is compared.` : `${heavy} − ${light} = ${rest} goes back in and rises to the top. It is still the heaviest.`, { good: [at] }, { heavy, light })
        }
        yield draw('end', heap.length ? `Only one block is left. It weighs ${heap[0]}.` : 'No block is left, so the answer is 0.', { good: heap.length ? [0] : [] })
        return heap[0] ?? 0
      },
      code: {
        python: `
import heapq

def last_block(blocks):
    heap = [-weight for weight in blocks]             #@ fill
    heapq.heapify(heap)                               #@ fill
    while len(heap) > 1:
        heavy = -heapq.heappop(heap)                  #@ take
        light = -heapq.heappop(heap)                  #@ take
        if heavy > light:                             #@ put
            heapq.heappush(heap, -(heavy - light))    #@ rest
    return -heap[0] if heap else 0                    #@ end
`,
        js: `
function lastBlock(blocks) {
  const heap = [];
  for (const weight of blocks) push(heap, weight);    //@ fill
  while (heap.length > 1) {
    const heavy = pop(heap);                          //@ take
    const light = pop(heap);                          //@ take
    if (heavy > light) push(heap, heavy - light);     //@ put rest
  }
  return heap.length ? heap[0] : 0;                   //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] > heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (child >= heap.length || heap[child] <= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastBlock(int[] blocks) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
    for (int weight : blocks) heap.add(weight);       //@ fill
    while (heap.size() > 1) {
      int heavy = heap.poll();                        //@ take
      int light = heap.poll();                        //@ take
      if (heavy > light) heap.add(heavy - light);     //@ put rest
    }
    return heap.isEmpty() ? 0 : heap.peek();          //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int lastBlock(const vector<int>& blocks) {
  priority_queue<int> heap(blocks.begin(), blocks.end());   //@ fill
  while (heap.size() > 1) {
    int heavy = heap.top();                           //@ take
    heap.pop();
    int light = heap.top();                           //@ take
    heap.pop();
    if (heavy > light) heap.push(heavy - light);      //@ put rest
  }
  return heap.empty() ? 0 : heap.top();               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sorts once and goes on with the piece that stays',
      js: `
function lastBlock(blocks) {
  const sorted = [...blocks].sort((a, b) => b - a);
  let piece = 0;
  for (const weight of sorted) piece = Math.abs(piece - weight);
  return piece;
}
`,
    },
    {
      name: 'Lets neighbours of the list meet',
      js: `
function lastBlock(blocks) {
  const left = [...blocks];
  while (left.length > 1) {
    const a = left.shift(), b = left.shift();
    if (a !== b) left.unshift(Math.abs(a - b));
  }
  return left.length ? left[0] : 0;
}
`,
    },
    {
      name: 'Looks for the smallest piece that could be left',
      js: `
function lastBlock(blocks) {
  let sums = new Set([0]);
  for (const x of blocks) {
    const next = new Set();
    for (const s of sums) { next.add(s + x); next.add(Math.abs(s - x)); }
    if (next.size > 5000) return -1;
    sums = next;
  }
  return Math.min(...sums);
}
`,
    },
    {
      name: 'Forgets that nothing may be left',
      js: `
function lastBlock(blocks) {
  const left = [...blocks].sort((a, b) => a - b);
  while (left.length > 1) {
    left.push(left.pop() - left.pop());
    if (left.length === 1 && left[0] === 0) return -1;
    left.sort((a, b) => a - b);
  }
  return left.length ? left[0] : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting only once', text: 'The piece that stays belongs somewhere else in the order. If it goes on fighting right away, it meets the next block although two heavier ones are waiting. The order has to be right again before each round.', wrong: 'Sorts once and goes on with the piece that stays', shows: { blocks: [9, 8, 8, 7, 6] } },
    { title: 'Letting neighbours meet', text: 'Which blocks lie side by side says nothing about their weights. The rule asks for the two heaviest of all.', wrong: 'Lets neighbours of the list meet', shows: { blocks: [1, 5, 9] } },
    { title: 'Looking for the best result', text: 'Here nobody chooses. The rule says who meets, and only what comes out of it is asked for. Leaving as little as possible is another question, and a much harder one.', wrong: 'Looks for the smallest piece that could be left', shows: { blocks: [4, 4, 5, 6, 7] } },
    { title: 'Reading the last block without looking', text: 'Two blocks of the same weight destroy each other, and then the heap may be empty. Ask for that before you read the top, and return 0.', wrong: 'Forgets that nothing may be left', shows: { blocks: [6, 6] } },
  ],
  questions: [
    { q: 'Why is a heap faster than sorting again?', a: 'Sorting puts all blocks into order, though only one of them is new. The heap keeps just enough order to know the heaviest. To put a value in or take the top off, it moves a value along one way of the tree: with 20,000 blocks that is at most 14 swaps.' },
    { q: 'Would a sorted list do if the piece is put at the right place?', a: 'Yes, and halving finds the place quickly. But then all heavier blocks have to move over by one place. In the worst case that is n steps for each round, so n² all together.' },
    { q: 'Does the order of the input matter?', a: 'No. Who meets depends only on the weights. With blocks of the same weight it makes no difference which one of them is taken.' },
    { q: 'What if I may choose who meets?', a: 'Then you want to split the blocks into two groups with sums as close as possible. The two heaviest first is not the best plan for that. It is solved with a table over all sums.' },
  ],
  related: ['build-a-min-heap', 'k-th-largest-in-a-stream', 'can-some-numbers-reach-the-sum'],
}
