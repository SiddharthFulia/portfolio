const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const KINDS = ['paintings', 'vases', 'books'], LETTERS = ['P', 'V', 'B']
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const boxes = { type: 'grid', label: 'boxes that wait' }
// Every box of a kind in its row. A box that has gone up shows the number of its ride.
const draw = (count, rides = [], tone = {}) => ({ rows: count.map((n, kind) => range(0, n).map((i) => rides[kind]?.[i] ?? LETTERS[kind])), left: KINDS, tone })
const cellsOf = (count, kind) => range(0, count[kind]).map((i) => [kind, i])
// All boxes in one line, kind after kind, folded so that each column is one ride
function folded(count, rides) {
  const line = count.flatMap((n, kind) => Array(n).fill(LETTERS[kind]))
  return { rows: [line.slice(0, rides), line.slice(rides)], left: ['first', 'second'], tone: { good: line.map((_, i) => [i < rides ? 0 : 1, i % rides]) } }
}
// The wrong answers go ride by ride with another choice or another end
const rideByRide = ({ order = '(a, b) => b - a', end = 'return rides + kinds[0];' }) => `
function fewestRides(paintings, vases, books) {
  let kinds = [paintings, vases, books], rides = 0;
  for (;;) {
    kinds = kinds.filter((count) => count > 0).sort(${order});
    if (kinds.length === 0) return rides;
    if (kinds.length === 1) {
      ${end}
    }
    kinds[0]--;
    kinds[1]--;
    rides++;
  }
}
`

export default {
  rank: 11012,
  title: 'Lift for three kinds of boxes',
  also: ['pair up items of different kinds', 'fewest rounds with two different items', 'three piles, take from two', 'fill two at a time'],
  level: 'easy',
  sections: ['greedy'],
  parts: { heaps: 'greedy' },
  tags: ['heap', 'greedy', 'maths'],
  topics: ['heaps'],
  about: 'A small lift takes one box, or two of different kinds. Bring up paintings, vases and books with as few rides as possible.',

  task: [
    'A museum gets its treasures out of the cellar. There are boxes with `paintings`, with `vases` and with `books`, and the three numbers say how many of each. The lift has room for two boxes. If it gets stuck or shakes, no two pieces of the same kind shall be in danger, so **two boxes of the same kind never ride together**.',
    'In each ride the lift takes one box, or two boxes of different kinds. Return the fewest rides that bring up all boxes. If there is no box, that is 0.',
  ],
  call: {
    name: 'fewestRides',
    takes: {
      paintings: { type: 'int', label: 'Boxes with paintings', min: 0, max: 100000, most: 6 },
      vases: { type: 'int', label: 'Boxes with vases', min: 0, max: 100000, most: 6 },
      books: { type: 'int', label: 'Boxes with books', min: 0, max: 100000, most: 6 },
    },
    gives: 'int',
  },
  examples: [
    { in: { paintings: 4, vases: 3, books: 4 }, out: 6, why: 'There are 11 boxes. Five rides with two boxes bring up ten of them, and the last one rides alone.' },
    { in: { paintings: 2, vases: 1, books: 6 }, out: 6, why: 'No two boxes with books may ride together, so 6 rides are needed. The three others ride along.' },
    { in: { paintings: 0, vases: 2, books: 0 }, out: 2, why: 'Both boxes are of the same kind. Each has to ride alone.' },
  ],
  limits: [
    { is: '0 to 100,000 boxes of each kind', so: 'That makes 150,000 rides or fewer, so going through them one by one is quick enough. It can also be worked out without a single one.' },
  ],
  hints: [
    'When does a box have to ride alone? Think of what is left at the end if you choose badly at the beginning.',
    'Take one box each from the two kinds of which most are left. Which two these are can change after every ride.',
    'Two things force a number of rides: the lift holds two boxes, and equal boxes never ride together. How many rides does each of them ask for at least?',
  ],
  asks: {
    views: { boxes, rides: { type: 'grid', label: 'six rides, one in each column' } },
    *steps({ paintings, vases, books }) {
      const count = [paintings, vases, books]
      yield { say: '4 boxes with paintings, 3 with vases and 4 with books. The lift has room for two.', boxes: draw(count), rides: { rows: [[], []], left: ['first', 'second'] } }
      yield { say: 'A painting and a vase may ride together. Two paintings may not.', boxes: draw(count, [], { good: [[0, 0], [1, 0]], bad: [[0, 2], [0, 3]] }), rides: { rows: [['P'], ['V']], left: ['first', 'second'], tone: { good: [[0, 0], [1, 0]] } } }
      yield { say: 'One way to do it: in each column are two different letters, and only the last box rides alone.', boxes: draw(count), rides: { rows: [['P', 'P', 'P', 'P', 'V', 'B'], ['V', 'B', 'B', 'V', 'B']], left: ['first', 'second'] } }
      yield { say: 'That is 6 rides. With 5 rides only ten boxes could go up, and there are eleven. So the answer is 6.', boxes: draw(count, [], { good: KINDS.flatMap((_, kind) => cellsOf(count, kind)) }), rides: { rows: [['P', 'P', 'P', 'P', 'V', 'B'], ['V', 'B', 'B', 'V', 'B']], left: ['first', 'second'], tone: { pair: [[0, 5]] } } }
    },
  },
  hidden: [
    { name: 'Nothing to carry', in: { paintings: 0, vases: 0, books: 0 }, breaks: 'Sending the lift once before looking whether a box is there.' },
    { name: 'A single box', in: { paintings: 0, vases: 0, books: 1 }, breaks: 'Counting only rides with two boxes. One box needs a ride as well.', catches: ['Forgets the boxes that are left alone'] },
    { name: 'Only one kind', in: { paintings: 0, vases: 7, books: 0 }, breaks: 'Dividing by two. Seven boxes of the same kind need seven rides.', catches: ['Half of the boxes, rounded up', 'Forgets the boxes that are left alone'] },
    { name: 'One of each', in: { paintings: 1, vases: 1, books: 1 }, breaks: 'Looking only at the largest number. Three boxes do not fit into one ride.', catches: ['Only the fullest kind', 'Rounds the half down'] },
    { name: 'The third kind has to help', in: { paintings: 3, vases: 3, books: 2 }, breaks: 'Bringing up paintings and vases together first. Then the two boxes with books ride alone.', catches: ['First the first two kinds, then the rest', 'Empties the two fullest kinds together', 'Takes the two emptiest kinds first'] },
    { name: 'One kind is exactly half', in: { paintings: 6, vases: 2, books: 4 }, breaks: 'Putting vases and books together. Every one of them is needed beside a painting.', catches: ['Takes the two emptiest kinds first'] },
    { name: 'One kind is more than half', in: { paintings: 2, vases: 9, books: 3 }, breaks: 'Dividing 14 boxes by two. The nine vases need nine rides.', catches: ['Half of the boxes, rounded up', 'Takes the two emptiest kinds first'] },
    { name: 'The fullest kind has nearly half', in: { paintings: 6, vases: 4, books: 3 }, breaks: 'Stopping at the six paintings. There are seven other boxes, one more than can ride beside them.', catches: ['Adds half of the third kind to the second', 'Only the fullest kind', 'Rounds the half down'] },
    { name: 'Three different numbers', in: { paintings: 5, vases: 9, books: 6 }, breaks: 'A formula that was tried only on kinds with equally many boxes. Twenty boxes need ten rides, not nine.', catches: ['Adds half of the third kind to the second', 'Only the fullest kind'] },
    { name: 'One kind is missing', in: { paintings: 4, vases: 0, books: 6 }, breaks: 'Taking a box of a kind that has none, or stopping as soon as one kind is empty.', catches: ['Half of the boxes, rounded up', 'Forgets the boxes that are left alone'] },
    { name: 'All equal and odd', in: { paintings: 5, vases: 5, books: 5 }, breaks: 'Rounding 7.5 rides down, or emptying two kinds first and then the third one.', catches: ['Rounds the half down', 'Only the fullest kind', 'First the first two kinds, then the rest', 'Empties the two fullest kinds together'] },
    { name: 'Largest size, all full', size: 300000, make: (r, n) => ({ paintings: Math.floor(n / 3), vases: Math.floor(n / 3), books: Math.floor(n / 3) }), want: ({ paintings }) => Math.ceil((3 * paintings) / 2), breaks: 'Looking at one kind only, or emptying two kinds first. Half of all boxes is the number here.', catches: ['Only the fullest kind', 'Empties the two fullest kinds together', 'First the first two kinds, then the rest'] },
    { name: 'Largest size, one box less', size: 300000, make: (r, n) => ({ paintings: Math.floor(n / 3), vases: Math.floor(n / 3) - 1, books: Math.floor(n / 3) }), breaks: 'Losing the last box when a number is odd. 299,999 boxes need 150,000 rides.', catches: ['Only the fullest kind', 'First the first two kinds, then the rest'] },
    { name: 'Largest size, three different numbers', size: 300000, make: (r, n) => { const most = Math.floor(n / 3); return { paintings: Math.floor(most * 0.6), vases: most, books: Math.floor(most * 0.7) } }, breaks: 'A formula that fits only if two kinds are equal. Half of 230,000 boxes is more than the 100,000 vases.', catches: ['Adds half of the third kind to the second', 'Only the fullest kind'] },
    { name: 'Largest size, one kind alone', size: 300000, make: (r, n) => ({ paintings: 0, vases: 0, books: Math.floor(n / 3) }), want: ({ books }) => books, breaks: 'Dividing by two. Every box rides alone.', catches: ['Half of the boxes, rounded up', 'Forgets the boxes that are left alone'] },
  ],
  random(r, n) {
    const high = n ? Math.min(100000, Math.ceil(n / 3)) : r.pick([2, 4, 6])
    return { paintings: r.int(0, high), vases: r.int(0, high), books: r.int(0, high) }
  },
  worst: (n) => ({ paintings: Math.min(100000, Math.ceil(n / 3)), vases: Math.min(100000, Math.ceil(n / 3)), books: Math.min(100000, Math.ceil(n / 3)) }),

  approaches: [
    {
      id: 'two-fullest-kinds',
      name: 'Always from the two fullest kinds',
      time: 'O(n)', space: 'O(1)',
      cost: 'One round for each ride, and for n boxes there are at most n rides. Finding the two fullest of three kinds takes two or three comparisons each time.',
      idea: [
        'A ride with one box is wasted room. It happens when only one kind is left, so no kind should be left over at the end. That is why each ride takes from the two kinds of which most are left.',
        'After a ride another kind can be the fullest. A heap with the largest number on top gives the two fullest each time. For three numbers, sorting them again does the same, and the JavaScript version does that.',
        'If only one kind is left, its boxes ride one by one.',
      ],
      right: 'If one kind has at least as many boxes as the two others together, each ride takes one of it, and the others ride along. Its number is the answer, and fewer rides are not possible. If no kind has that many, it stays like this after each ride, until nothing or one single box is left. So every ride is full, except perhaps the last one, and no way can do better than that.',
      use: 'When you want to know the rides themselves, or when there are many kinds. With a heap a ride among k kinds costs about log k steps.',
      views: { boxes: { type: 'grid', label: 'boxes, gone ones with their ride' } },
      *steps({ paintings, vases, books }) {
        const count = [paintings, vases, books], left = [...count], gone = [[], [], []]
        const at = () => gone.flatMap((list, kind) => list.map((_, i) => [kind, i]))
        let rides = 0
        yield { at: 'fill', say: `The three numbers are ${count.join(', ')}. For every ride we want the two largest of them.`, vars: { rides }, boxes: draw(count) }
        for (;;) {
          const [a, b] = [0, 1, 2].sort((x, y) => left[y] - left[x] || x - y), before = at()
          if (!left[a]) break
          const pair = left[b] > 0, was = [left[a], left[b]]
          rides++
          for (const kind of pair ? [a, b] : [a]) { gone[kind].push(rides); left[kind]-- }
          yield { at: ['choose', 'ride'], say: pair ? `Ride ${rides}: most are left of ${KINDS[a]} (${was[0]}) and ${KINDS[b]} (${was[1]}). One box of each goes up, and ${left.join(', ')} are left.` : `Ride ${rides}: only ${KINDS[a]} are left, so one box rides alone. ${left[a] ? `${left[a]} more to go.` : 'That was the last one.'}`, vars: { rides }, boxes: draw(count, gone, { gone: before, now: (pair ? [a, b] : [a]).map((kind) => [kind, gone[kind].length - 1]) }) }
        }
        yield { at: 'done', say: `All boxes are up after ${many(rides, 'ride')}.`, vars: { rides }, boxes: draw(count, gone, { good: at() }) }
        return rides
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def fewest_rides(paintings, vases, books):
    heap = [-paintings, -vases, -books]                  #@ fill
    heapify(heap)                                        #@ fill
    rides = 0                                            #@ fill
    while heap[0] < 0:
        first = heappop(heap)                            #@ choose
        second = heappop(heap)                           #@ choose
        heappush(heap, first + 1)                        #@ ride
        heappush(heap, min(0, second + 1))               #@ ride
        rides += 1                                       #@ ride
    return rides                                         #@ done
`,
        js: `
function fewestRides(paintings, vases, books) {
  const kinds = [paintings, vases, books];               //@ fill
  let rides = 0;                                         //@ fill
  for (;;) {
    kinds.sort((a, b) => b - a);                         //@ choose
    if (kinds[0] === 0) return rides;                    //@ done
    kinds[0]--;                                          //@ ride
    if (kinds[1] > 0) kinds[1]--;                        //@ ride
    rides++;                                             //@ ride
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestRides(int paintings, int vases, int books) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.reverseOrder());   //@ fill
    heap.addAll(List.of(paintings, vases, books));       //@ fill
    int rides = 0;                                       //@ fill
    while (heap.peek() > 0) {
      int first = heap.poll(), second = heap.poll();     //@ choose
      heap.add(first - 1);                               //@ ride
      heap.add(Math.max(0, second - 1));                 //@ ride
      rides++;                                           //@ ride
    }
    return rides;                                        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
using namespace std;

int fewestRides(int paintings, int vases, int books) {
  priority_queue<int> heap;                              //@ fill
  for (int count : {paintings, vases, books}) heap.push(count);   //@ fill
  int rides = 0;                                         //@ fill
  while (heap.top() > 0) {
    int first = heap.top();                              //@ choose
    heap.pop();                                          //@ choose
    int second = heap.top();                             //@ choose
    heap.pop();                                          //@ choose
    heap.push(first - 1);                                //@ ride
    heap.push(max(0, second - 1));                       //@ ride
    rides++;                                             //@ ride
  }
  return rides;                                          //@ done
}
`,
      },
    },
    {
      id: 'the-larger-of-two-limits',
      name: 'The larger one of two limits',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two additions, one division and two comparisons, no matter whether there are three boxes or 300,000.',
      idea: [
        'Two things force a number of rides. The lift holds two boxes, so at least half of all boxes, rounded up, is needed. And boxes of the same kind never ride together, so the fullest kind needs as many rides as it has boxes.',
        'Fewer rides than the larger one of these two numbers are impossible. And that many are always enough, so this is the answer.',
      ],
      right: 'Call the larger limit R. Write all boxes in one line, kind after kind, and let ride 1 take box 1 and box R + 1, ride 2 take box 2 and box R + 2, and so on. There are at most 2R boxes, so R rides take them all. Two boxes of the same kind in one ride would need R + 1 boxes of this kind in a row, but no kind has more than R.',
      use: 'When only the number counts. It works for any number of kinds, you only need the sum and the largest one.',
      views: { boxes, rides: { type: 'grid', label: 'each column is one ride' } },
      *steps({ paintings, vases, books }) {
        const count = [paintings, vases, books], sum = paintings + vases + books, half = Math.ceil(sum / 2), fullest = Math.max(...count), kind = count.indexOf(fullest), rides = Math.max(half, fullest), none = { rows: [[], []], left: ['first', 'second'] }
        yield { at: 'half', say: `${many(sum, 'box', 'boxes')} in all, and two fit into the lift. So there ${half === 1 ? 'is' : 'are'} at least ${many(half, 'ride')}.`, vars: { half }, boxes: draw(count, [], { pair: count.flatMap((_, k) => cellsOf(count, k)) }), rides: none }
        yield { at: 'largest', say: sum ? `The fullest kind is ${KINDS[kind]} with ${fullest}. ${fullest === 1 ? 'It needs at least 1 ride.' : `They never ride together, so there are at least ${fullest} rides.`}` : 'The fullest kind has 0 boxes.', vars: { half, fullest }, boxes: draw(count, [], { now: cellsOf(count, kind) }), rides: none }
        yield { at: 'end', say: `The larger one of ${half} and ${fullest} is ${rides}. It cannot be fewer.`, vars: { half, fullest }, boxes: draw(count), rides: none }
        yield { at: 'end', say: sum ? `And ${rides === 1 ? 'one is' : `${rides} are`} enough: write all boxes in one line and go on below after ${rides}. No column has two equal letters.` : 'And without boxes there is no ride.', vars: { half, fullest }, boxes: draw(count, [], { gone: count.flatMap((_, k) => cellsOf(count, k)) }), rides: sum ? folded(count, rides) : none }
        return rides
      },
      code: {
        python: `
def fewest_rides(paintings, vases, books):
    half = (paintings + vases + books + 1) // 2          #@ half
    fullest = max(paintings, vases, books)               #@ largest
    return max(half, fullest)                            #@ end
`,
        js: `
function fewestRides(paintings, vases, books) {
  const half = Math.ceil((paintings + vases + books) / 2);   //@ half
  const fullest = Math.max(paintings, vases, books);     //@ largest
  return Math.max(half, fullest);                        //@ end
}
`,
        java: `
class Solution {
  static int fewestRides(int paintings, int vases, int books) {
    int half = (paintings + vases + books + 1) / 2;      //@ half
    int fullest = Math.max(paintings, Math.max(vases, books));   //@ largest
    return Math.max(half, fullest);                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int fewestRides(int paintings, int vases, int books) {
  int half = (paintings + vases + books + 1) / 2;        //@ half
  int fullest = max({paintings, vases, books});          //@ largest
  return max(half, fullest);                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only the fullest kind',
      js: `
function fewestRides(paintings, vases, books) {
  return Math.max(paintings, vases, books);
}
`,
    },
    {
      name: 'Half of the boxes, rounded up',
      js: `
function fewestRides(paintings, vases, books) {
  return Math.ceil((paintings + vases + books) / 2);
}
`,
    },
    {
      name: 'Rounds the half down',
      js: `
function fewestRides(paintings, vases, books) {
  return Math.max(paintings, vases, books, Math.floor((paintings + vases + books) / 2));
}
`,
    },
    {
      name: 'First the first two kinds, then the rest',
      js: `
function fewestRides(paintings, vases, books) {
  const both = Math.min(paintings, vases);
  const left = Math.max(paintings, vases) - both;
  return both + Math.max(left, books);
}
`,
    },
    {
      name: 'Empties the two fullest kinds together',
      js: `
function fewestRides(paintings, vases, books) {
  const [most, middle, least] = [paintings, vases, books].sort((a, b) => b - a);
  return middle + Math.max(most - middle, least);
}
`,
    },
    {
      name: 'Adds half of the third kind to the second',
      js: `
function fewestRides(paintings, vases, books) {
  const [most, middle, least] = [paintings, vases, books].sort((a, b) => b - a);
  return Math.max(most, middle + Math.ceil(least / 2));
}
`,
    },
    { name: 'Takes the two emptiest kinds first', js: rideByRide({ order: '(a, b) => a - b' }) },
    { name: 'Forgets the boxes that are left alone', js: rideByRide({ end: 'return rides;' }) },
  ],
  mistakes: [
    { title: 'Dividing by two and stopping there', text: 'Half of the boxes is right only if no kind has more than the two others together. Otherwise the fullest kind decides.', wrong: 'Half of the boxes, rounded up', shows: { paintings: 1, vases: 6, books: 2 } },
    { title: 'Emptying two kinds first', text: 'Choosing the two fullest kinds once and staying with them leaves the third kind alone at the end. Look again after every ride.', wrong: 'Empties the two fullest kinds together', shows: { paintings: 3, vases: 3, books: 2 } },
    { title: 'A formula that fits only some numbers', text: 'The second kind plus half of the third is right if the two fullest kinds are equal, because then it is half of all boxes. With 6, 4 and 3 it says 6, but 13 boxes need seven rides. Try a formula on three different numbers too.', wrong: 'Adds half of the third kind to the second', shows: { paintings: 6, vases: 4, books: 3 } },
    { title: 'Losing the last box', text: 'With an odd number of boxes one rides alone. Whole number division rounds down, so add 1 before you divide.', wrong: 'Rounds the half down', shows: { paintings: 1, vases: 1, books: 1 } },
    { title: 'Getting the small numbers out of the way', text: 'The kinds with few boxes are the partners of the fullest kind. If they ride with each other, the fullest one has to ride alone.', wrong: 'Takes the two emptiest kinds first', shows: { paintings: 6, vases: 2, books: 4 } },
  ],
  questions: [
    { q: 'Does this work for ten kinds as well?', a: 'Yes, both ways do. The formula takes the sum and the largest number, and nothing in its reason depends on three. For the rides themselves the heap holds ten numbers.' },
    { q: 'What if three boxes fit into the lift, all of different kinds?', a: 'Then the limits are a third of all boxes, rounded up, and the fullest kind. Writing the boxes in one line works again, this time in three rows below each other.' },
    { q: 'Why go ride by ride at all if there is a formula?', a: 'The formula gives only the number. Somebody has to tell the people in the cellar which boxes come next, and going ride by ride gives them that list.' },
  ],
  related: ['smash-the-two-heaviest', 'no-equal-letters-side-by-side', 'tasks-with-a-pause-between-equal-ones', 'halve-the-largest-until-half-is-gone'],
}
