const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const BUTTONS = [2, 3, 5]
const WIDE = 6
const inRows = (n) => range(0, Math.ceil(n / WIDE)).map((r) => range(r * WIDE + 1, Math.min(n, r * WIDE + WIDE) + 1))
const spots = (list) => list.map((k) => [Math.floor((k - 1) / WIDE), (k - 1) % WIDE])

export default {
  rank: 386,
  title: 'Numbers made of two, three and five',
  known: ['Hamming numbers', 'regular numbers'],
  also: ['ugly number', 'ugly numbers', '5-smooth numbers', 'multiples of 2 3 and 5 only'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['maths', 'primes', 'heap', 'dynamic programming'],
  topics: ['heaps'],
  about: 'List the first n numbers that have no prime factor except 2, 3 and 5, in rising order.',

  task: [
    'A copier has three buttons. They make a picture two, three or five times as wide. You begin with a picture that is 1 cm wide and may press the buttons as often as you like, in any order. You may also leave the picture as it is.',
    'Return the first `n` widths you can reach this way, from the smallest to the largest. Each width stands in the list only once, even if several ways lead to it. A width of 6 cm comes from 2 and then 3, or from 3 and then 2. A width of 7 cm cannot be reached.',
  ],
  call: {
    name: 'copyWidths',
    takes: { n: { type: 'int', label: 'How many widths', min: 1, max: 1600, most: 15 } },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 10 }, out: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12], why: '7 and 11 cannot be reached. 6, 10 and 12 can be reached in several ways and still stand there once.' },
    { in: { n: 13 }, out: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18], why: '14 is even, but it is 2 · 7, and no button brings a 7. So it is missing.' },
    { in: { n: 1 }, out: [1], why: 'The picture as it is counts too, with 1 cm.' },
  ],
  limits: [
    { is: 'n from 1 to 1,600', so: 'The 1,600th width is 1,399,680,000 already. Testing one number after the other up to there takes far too long.' },
  ],
  hints: [
    'Every width except 1 was made from a smaller one. From which ones can the next width come?',
    'If you always take the smallest width that is waiting and press all three buttons on it, what do you have to watch out for?',
    'Think of three lists: all widths times 2, all times 3 and all times 5. Each one is sorted. How do you merge them while the widths are still growing?',
  ],
  asks: {
    views: { widths: { type: 'grid', label: 'widths in cm' } },
    *steps() {
      const rows = inRows(12), good = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12]
      const draw = (say, tone) => ({ say, widths: { rows, tone } })
      yield draw('You begin with a width of 1. One press gives 2, 3 or 5.', { now: spots([1]), good: spots([2, 3, 5]) })
      yield draw('Two presses give 4, 6, 9 and 10, and also 15 and 25. Those two are not in the picture.', { kept: spots([1, 2, 3, 5]), good: spots([4, 6, 9, 10]) })
      yield draw('6 can be reached as 2 · 3 and as 3 · 2. It counts once.', { kept: spots([1, 2, 3, 4, 5, 9, 10]), now: spots([6]) })
      yield draw('7 and 11 are prime. No button brings them, so they are missing.', { bad: spots([7, 11]) })
      yield draw('For n = 10 return the ten smallest widths, from 1 to 12.', { good: spots(good), gone: spots([7, 11]) })
    },
  },
  cases: [
    { name: 'Up to the first press', in: { n: 2 } },
    { name: 'The first width with two ways', in: { n: 6 } },
    { name: 'The first gap', in: { n: 7 } },
    { name: 'Three ways to 30', in: { n: 18 } },
    { name: 'Up to 60', in: { n: 26 } },
    { name: 'Up to 1,536', in: { n: 100 } },
    { name: 'Up to 16,200', in: { n: 200 } },
  ],
  large: [500, 1600],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 15) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'test-every-number',
      name: 'Test one number after the other',
      time: 'O(V log V)', space: 'O(1)',
      growth: false,
      cost: 'V is the last width in the list. For n = 200 that is 16,200, and that is quick. For n = 1,600 it is 1.4 billion, and nearly all numbers are tested in vain.',
      idea: [
        'Go through 1, 2, 3 and so on. For each number undo the presses: divide by 2 as long as it works, then by 3, then by 5. If 1 is left, the buttons can make this number. If something else is left, they cannot.',
        'Stop when `n` numbers have passed.',
      ],
      right: 'What the buttons make is a product of twos, threes and fives. Dividing takes exactly these factors out, and the order does not matter. If anything above 1 is left, it has a prime factor that no button brings. The numbers come in rising order by themselves.',
      use: 'To check a single number, or for a small `n`. The test for one number is quick, there are only too many numbers.',
      views: { numbers: { type: 'grid', label: 'numbers tested one by one' } },
      *steps({ n }) {
        const good = [], out = []
        let last = 0
        for (let x = 1, c = 0; c < n; x++) { let k = x; for (const f of BUTTONS) while (k % f === 0) k /= f; if (k === 1) c++; last = x }
        const rows = inRows(last)
        const draw = (at, say, tone, vars) => ({ at, say, vars, numbers: { rows, tone: { kept: spots(good), gone: spots(out), ...tone } } })
        for (let x = 1; good.length < n; x++) {
          let k = x
          const way = []
          for (const f of BUTTONS) while (k % f === 0) { k /= f; way.push(f) }
          if (k === 1) {
            yield draw('fits', x === 1 ? '1 is the picture as it is. It counts.' : `${x} is ${way.length > 1 ? way.join(' · ') : 'one of the buttons itself'}. Nothing else is left, so it is width number ${good.length + 1}.`, { good: spots([x]) }, { x, left: 1 })
            good.push(x)
          } else {
            yield draw([way.length ? 'undo' : 'test', 'left'], `${x}: ${way.length ? `take out ${way.join(' · ')}, and ${k} is left` : `neither 2 nor 3 nor 5 divides it`}. No button brings ${k}.`, { bad: spots([x]) }, { x, left: k })
            out.push(x)
          }
        }
        yield draw('end', `${n === 1 ? 'One width is' : `${n} widths are`} found. The last one is ${good.at(-1)}.`, { good: spots(good), kept: [] }, {})
        return good
      },
      code: {
        python: `
def can_be_made(x):
    for factor in (2, 3, 5):
        while x % factor == 0:               #@ test
            x //= factor                     #@ undo
    return x == 1                            #@ left

def copy_widths(n):
    widths = []
    x = 1
    while len(widths) < n:
        if can_be_made(x):
            widths.append(x)                 #@ fits
        x += 1
    return widths                            #@ end
`,
        js: `
function canBeMade(x) {
  for (const factor of [2, 3, 5]) {
    while (x % factor === 0) x /= factor;    //@ undo test
  }
  return x === 1;                            //@ left
}

function copyWidths(n) {
  const widths = [];
  for (let x = 1; widths.length < n; x++) {
    if (canBeMade(x)) widths.push(x);        //@ fits
  }
  return widths;                             //@ end
}
`,
        java: `
class Solution {
  static boolean canBeMade(int x) {
    for (int factor : new int[] {2, 3, 5}) {
      while (x % factor == 0) x /= factor;   //@ undo test
    }
    return x == 1;                           //@ left
  }

  static int[] copyWidths(int n) {
    int[] widths = new int[n];
    int count = 0;
    for (int x = 1; count < n; x++) {
      if (canBeMade(x)) widths[count++] = x; //@ fits
    }
    return widths;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBeMade(int x) {
  for (int factor : {2, 3, 5}) {
    while (x % factor == 0) x /= factor;     //@ undo test
  }
  return x == 1;                             //@ left
}

vector<int> copyWidths(int n) {
  vector<int> widths;
  for (int x = 1; (int)widths.size() < n; x++) {
    if (canBeMade(x)) widths.push_back(x);   //@ fits
  }
  return widths;                             //@ end
}
`,
      },
    },
    {
      id: 'smallest-waiting-width',
      name: 'Always take the smallest waiting width',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each of the n widths comes out of the heap once and puts at most three others in. A step in the heap costs O(log n).',
      idea: [
        'Make the widths instead of searching for them. Whatever has been made goes into a heap, which always gives back the smallest one. Take it out, write it down, press all three buttons on it and put the results in.',
        'Many widths are made more than once. 6 comes from the 2 and from the 3. So keep a set of all widths that have been in the heap, and put in only new ones.',
      ],
      right: 'Every width above 1 comes from a smaller one by a single press. This smaller one leaves the heap earlier, so the larger one is waiting in time. All that is made later is larger than the width it is made from. So the smallest waiting one is really the next in the list.',
      use: 'When there are many buttons, or when they are not known before. It is also the easier way to write down.',
      views: { widths: { type: 'row', label: 'widths so far' }, waiting: { type: 'set', label: 'waiting in the heap' } },
      *steps({ n }) {
        const widths = [], waiting = new Set([1]), seen = new Set([1])
        const sorted = () => [...waiting].sort((a, b) => a - b)
        const draw = (at, say, tones, tone, vars) => ({ at, say, vars, widths: { cells: [...widths], tone: tones }, waiting: { cells: sorted(), tone } })
        yield draw('begin', 'Only the picture as it is, with width 1, waits in the heap.', {}, { now: [1] }, {})
        while (widths.length < n) {
          const w = sorted()[0], made = BUTTONS.map((f) => f * w), fresh = made.filter((x) => !seen.has(x)), old = made.filter((x) => seen.has(x))
          waiting.delete(w)
          widths.push(w)
          for (const x of fresh) { seen.add(x); waiting.add(x) }
          yield draw(['take', 'add'], `The smallest is ${w}. Write it down and press the buttons: ${listed(made)}.${old.length ? ` ${listed(old)} ${old.length > 1 ? 'were' : 'was'} there before.` : ''}`, { now: [widths.length - 1] }, { good: fresh, ...(old.length && { gone: old.filter((x) => waiting.has(x)) }) }, { width: w })
        }
        yield draw('end', `${n === 1 ? 'One width is' : `${n} widths are`} written down. What still waits is not needed.`, { good: range(0, n) }, { gone: sorted() }, {})
        return widths
      },
      code: {
        python: `
from heapq import heappush, heappop

def copy_widths(n):
    widths = []
    waiting, seen = [1], {1}                 #@ begin
    while len(widths) < n:
        width = heappop(waiting)             #@ take
        widths.append(width)                 #@ take
        for factor in (2, 3, 5):
            made = width * factor
            if made not in seen:
                seen.add(made)
                heappush(waiting, made)      #@ add
    return widths                            #@ end
`,
        js: `
function copyWidths(n) {
  const widths = [], waiting = [1], seen = new Set([1]);   //@ begin
  while (widths.length < n) {
    const width = takeSmallest(waiting);     //@ take
    widths.push(width);                      //@ take
    for (const factor of [2, 3, 5]) {
      const made = width * factor;
      if (seen.has(made)) continue;
      seen.add(made);
      add(waiting, made);                    //@ add
    }
  }
  return widths;                             //@ end
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] copyWidths(int n) {
    int[] widths = new int[n];
    PriorityQueue<Long> waiting = new PriorityQueue<>(List.of(1L));   //@ begin
    Set<Long> seen = new HashSet<>(waiting);
    for (int i = 0; i < n; i++) {
      long width = waiting.poll();           //@ take
      widths[i] = (int) width;               //@ take
      for (int factor : new int[] {2, 3, 5}) {
        long made = width * factor;
        if (seen.add(made)) waiting.add(made);   //@ add
      }
    }
    return widths;                           //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> copyWidths(int n) {
  vector<int> widths;
  priority_queue<long long, vector<long long>, greater<long long>> waiting;
  unordered_set<long long> seen = {1};
  waiting.push(1);                           //@ begin
  while ((int)widths.size() < n) {
    long long width = waiting.top();         //@ take
    waiting.pop();
    widths.push_back((int)width);            //@ take
    for (int factor : {2, 3, 5}) {
      long long made = width * factor;
      if (seen.insert(made).second) waiting.push(made);   //@ add
    }
  }
  return widths;                             //@ end
}
`,
      },
    },
    {
      id: 'three-pointers',
      name: 'Merge three growing lists',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each new width needs three products and three comparisons. Besides the answer only three places are stored.',
      idea: [
        'The list of widths feeds itself: every later width is an earlier one times 2, times 3 or times 5. So give each button a pointer into the list. It stands at the first width that has not been used with this button yet.',
        'The next width is the smallest of the three products. Then every pointer whose product was this number moves on one place. If two products are equal, both pointers move, and so nothing comes twice.',
      ],
      right: [
        'Take one button, for example the 2. The widths are sorted, so their doubles are sorted too. All doubles before the pointer are in the list already, and all behind it are larger than the one at the pointer.',
        'So the smallest product of the three is the smallest number that can be made and is not in the list yet. As a pointer moves on when its product goes in, each product is offered exactly once.',
      ],
      use: 'When you need the first `n` numbers and the buttons are few and fixed. With `k` buttons each number costs O(k).',
      views: { widths: { type: 'row', label: 'widths so far, with a pointer for each button' }, products: { type: 'grid', label: 'what each button offers' } },
      *steps({ n }) {
        const widths = [1], place = [0, 0, 0], names = ['two', 'three', 'five']
        const offers = () => BUTTONS.map((f, i) => f * widths[place[i]])
        const draw = (at, say, tones, tone, vars = {}, shown = offers()) => ({ at, say, vars, widths: { cells: [...widths], at: Object.fromEntries(names.map((name, i) => [name, place[i]])), tone: tones }, products: { rows: BUTTONS.map((f, i) => [shown[i] / f, f, shown[i]]), top: ['width', 'times', 'offer'], left: names, tone } })
        yield draw('begin', `The list begins with 1. All three pointers stand there and offer ${listed(offers())}.`, { now: [0] }, {})
        while (widths.length < n) {
          const made = offers(), best = Math.min(...made), hit = range(0, 3).filter((i) => made[i] === best)
          widths.push(best)
          yield draw('next', `The offers are ${listed(made)}. The smallest is ${best}, so it is width number ${widths.length}.`, { good: [widths.length - 1] }, { good: hit.map((i) => [i, 2]) }, { best }, made)
          for (const i of hit) place[i]++
          yield draw('move', hit.length === 1 ? `${best} came from times ${BUTTONS[hit[0]]}. This pointer moves on to ${widths[place[hit[0]]]} and now offers ${offers()[hit[0]]}.` : `${best} came from times ${hit.map((i) => BUTTONS[i]).join(' and times ')}. ${hit.length === 2 ? 'Both' : 'All three'} pointers move on, or else ${best} would come again.`, { now: hit.map((i) => place[i]) }, { now: hit.flatMap((i) => [[i, 0], [i, 2]]) }, { best })
        }
        yield draw('end', `The list has ${n === 1 ? 'its one width' : `all ${n} widths`}. The last one is ${widths.at(-1)}.`, { good: range(0, n) }, {})
        return widths
      },
      code: {
        python: `
def copy_widths(n):
    widths = [1]                             #@ begin
    two = three = five = 0
    while len(widths) < n:
        a, b, c = 2 * widths[two], 3 * widths[three], 5 * widths[five]
        best = min(a, b, c)
        widths.append(best)                  #@ next
        two += a == best                     #@ move
        three += b == best                   #@ move
        five += c == best                    #@ move
    return widths                            #@ end
`,
        js: `
function copyWidths(n) {
  const widths = [1];                        //@ begin
  let two = 0, three = 0, five = 0;
  while (widths.length < n) {
    const a = 2 * widths[two], b = 3 * widths[three], c = 5 * widths[five];
    const best = Math.min(a, b, c);
    widths.push(best);                       //@ next
    if (a === best) two++;                   //@ move
    if (b === best) three++;                 //@ move
    if (c === best) five++;                  //@ move
  }
  return widths;                             //@ end
}
`,
        java: `
class Solution {
  static int[] copyWidths(int n) {
    int[] widths = new int[n];
    widths[0] = 1;                           //@ begin
    int two = 0, three = 0, five = 0;
    for (int i = 1; i < n; i++) {
      int a = 2 * widths[two], b = 3 * widths[three], c = 5 * widths[five];
      int best = Math.min(a, Math.min(b, c));
      widths[i] = best;                      //@ next
      if (a == best) two++;                  //@ move
      if (b == best) three++;                //@ move
      if (c == best) five++;                 //@ move
    }
    return widths;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> copyWidths(int n) {
  vector<int> widths = {1};                  //@ begin
  int two = 0, three = 0, five = 0;
  while ((int)widths.size() < n) {
    int a = 2 * widths[two], b = 3 * widths[three], c = 5 * widths[five];
    int best = min({a, b, c});
    widths.push_back(best);                  //@ next
    if (a == best) two++;                    //@ move
    if (b == best) three++;                  //@ move
    if (c == best) five++;                   //@ move
  }
  return widths;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves only one pointer when two offers are equal',
      js: `
function copyWidths(n) {
  const widths = [1];
  let two = 0, three = 0, five = 0;
  while (widths.length < n) {
    const a = 2 * widths[two], b = 3 * widths[three], c = 5 * widths[five];
    const best = Math.min(a, b, c);
    widths.push(best);
    if (a === best) two++;
    else if (b === best) three++;
    else five++;
  }
  return widths;
}
`,
    },
    {
      name: 'Takes every number that 2, 3 or 5 divides',
      js: `
function copyWidths(n) {
  const widths = [1];
  for (let x = 2; widths.length < n; x++) {
    if (x % 2 === 0 || x % 3 === 0 || x % 5 === 0) widths.push(x);
  }
  return widths;
}
`,
    },
    {
      name: 'Stops as soon as n widths were made, and sorts them',
      js: `
function copyWidths(n) {
  const made = new Set([1]);
  for (const width of made) {
    for (const factor of [2, 3, 5]) {
      if (made.size < n) made.add(width * factor);
    }
    if (made.size >= n) break;
  }
  return [...made].sort((a, b) => a - b);
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving only one pointer', text: 'The 6 is offered by the 2 and by the 3 at the same moment. If only one of the pointers moves on, the other one offers the 6 again, and it stands in the list twice. So use three separate `if`, not `else if`.', wrong: 'Moves only one pointer when two offers are equal', shows: { n: 10 } },
    { title: 'Asking only whether 2, 3 or 5 divides', text: '14 can be divided by 2, but the 7 in it comes from no button. All factors have to be 2, 3 or 5, not just one of them.', wrong: 'Takes every number that 2, 3 or 5 divides', shows: { n: 13 } },
    { title: 'Making n widths and sorting them', text: 'The first widths you make are not the smallest ones. If you press the buttons on the widths in the order in which they were made, the 25 is among the first ten and the 8 is missing. A width is safe only when nothing smaller can still come.', wrong: 'Stops as soon as n widths were made, and sorts them', shows: { n: 10 } },
    { title: 'Forgetting the 1', text: 'With no press at all the picture has a width of 1. It belongs to the list, and everything else is made from it.' },
    { title: 'A heap with 32-bit numbers', text: 'The widths of the answer fit into 32 bits, but the heap also holds products that are up to five times as large. In Java and C++ these need 64 bits, or they turn negative and come out first.' },
  ],
  questions: [
    { q: 'Why do the pointers never have to go back?', a: 'A pointer stands at the first width that was not used with its button. The list only grows at the end and is sorted, so all products to the left are smaller than what was written last. They are done for good.' },
    { q: 'How rare are these numbers?', a: 'Very rare. Up to 100 there are 34 of them, up to 1.4 billion only about 1,600. That is why testing one number after the other gets slower and slower.' },
    { q: 'What changes with other buttons?', a: 'Keep a list of buttons and one pointer for each. The next number is the smallest of all products, and all pointers that offered it move on. The buttons do not even have to be prime.' },
    { q: 'Is there a way to get the 1,600th width without the others?', a: 'You can count how many widths are at most `x`: go through all powers of 5 and 3 up to there and see how many doublings still fit. With a binary search over `x` you find the wanted one and store nothing.' },
  ],
  related: ['many-sorted-lists-into-one', 'smallest-prime-factor-of-every-number', 'split-a-number-into-primes'],
}
