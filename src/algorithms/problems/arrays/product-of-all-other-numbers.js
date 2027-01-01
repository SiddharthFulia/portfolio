const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (list) => list.reduce((a, b) => a * b, 1)
const MOST = 1000000000
const named = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const piece = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.join(' · ')} = ${times(xs)}`)

export default {
  rank: 25,
  title: 'Product of all the other numbers',
  known: ['prefix and suffix products'],
  also: ['product of array except self', 'product without division'],
  level: 'medium',
  tags: ['prefix sums'],
  topics: ['arrays'],
  about: 'For each place of a list, give the product of all numbers except the one that stands there.',

  task: [
    'Cards with whole numbers lie in a row on the table, and `nums` names them from left to right. One card is covered, and you multiply all the others. Then the next card is covered instead, and so on.',
    'Return a list of the same length. At each place it holds the product of all numbers of `nums` except the one at this place. Do it without dividing. Zeros and negative numbers may occur. No answer gets too large: even when you multiply all numbers except the zeros, the result lies between minus one billion and one billion.',
  ],
  call: {
    name: 'productOfOthers',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -100, max: 100, least: 2, upTo: 100000, most: 8 } },
    gives: 'int[]',
    valid: ({ nums }) => (Math.abs(times(nums.filter((x) => x !== 0))) > MOST ? 'Numbers: multiplied together they go beyond 1,000,000,000.' : undefined),
  },
  examples: [
    { in: { nums: [3, 2, -1, 4, 5] }, out: [-40, -60, 120, -30, -24], why: 'The first entry leaves out the 3: 2 · −1 · 4 · 5 = −40. The third leaves out the −1, so it is the only one above 0.' },
    { in: { nums: [6, 0, 2, 5] }, out: [0, 60, 0, 0], why: 'Only the place of the 0 has no 0 among the others: 6 · 2 · 5 = 60.' },
    { in: { nums: [4, 0, 7, 0] }, out: [0, 0, 0, 0], why: 'Two zeros: whichever number is left out, a 0 remains among the others.' },
  ],
  limits: [
    { is: '2 to 100,000 numbers', so: 'Multiplying all the others again for each place would take 10 billion steps.' },
    { is: 'Each number between -100 and 100' },
    { is: 'No division, and zeros are allowed', so: 'Dividing the whole product by each number fails anyway as soon as a 0 is in the list.', met: ({ nums }) => nums.includes(0) },
  ],
  hints: [
    'Leave out one number and look at what remains. It falls apart into two pieces. Which ones?',
    'Everything to the left and everything to the right. How does the product of the left piece change when you move one place on?',
    'Work out all left products in one walk from the left and all right products in one walk from the right. The answer at a place is one times the other.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, answer: { type: 'row', label: 'answer' } },
    *steps({ nums }) {
      const wanted = nums.map((_, i) => times(nums.filter((_, k) => k !== i)))
      const draw = (say, tone, n, mark = {}) => ({ say, nums: { cells: nums, tone }, answer: { cells: wanted.map((x, i) => (i < n ? x : '')), tone: mark } })
      yield draw('Five cards lie in a row. One after the other is covered, and the rest is multiplied. The answer has one entry for each card.', {}, 0)
      yield draw('For place 0, cover the 3 and multiply all the others: 2 · −1 · 4 · 5 = −40.', { gone: [0], pair: [1, 2, 3, 4] }, 1, { good: [0] })
      yield draw('For place 1, cover the 2: 3 · −1 · 4 · 5 = −60.', { gone: [1], pair: [0, 2, 3, 4] }, 2, { good: [1] })
      yield draw('For place 2, cover the −1. Its two neighbours alone, 2 · 4 = 8, are not enough: the 3 and the 5 belong to it too.', { gone: [2], bad: [1, 3], pair: [0, 4] }, 2, { now: [2] })
      yield draw('3 · 2 · 4 · 5 = 120 is right. The last two places work the same way.', { gone: [2], pair: [0, 1, 3, 4] }, 5, { good: [2] })
      yield draw('It is tempting to multiply all cards, −120, and to divide by the covered one. But if a card shows 0, you would divide by 0, and that has no result.', {}, 5, {})
      yield draw('So dividing is not allowed. Asked for is this list.', {}, 5, { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'Two numbers', in: { nums: [7, 3] }, breaks: 'Code that lets the number join before its own place is written.', catches: ['Lets the number join before its own place is written'] },
    { name: 'Two zeros and nothing else', in: { nums: [0, 0] }, breaks: 'Code that leaves out the zeros, and forgets that there may be two.', catches: ['Divides the whole product by each number', 'Leaves out the zeros, and forgets that there may be two'] },
    { name: 'More zeros than numbers', in: { nums: [0, 0, 3, 0] }, breaks: 'Code that divides the whole product by each number.', catches: ['Divides the whole product by each number', 'Leaves out the zeros, and forgets that there may be two', 'Multiplies only the two neighbours'] },
    { name: 'Zero at the start', in: { nums: [0, 4, 5] }, breaks: 'Code that multiplies only the two neighbours.', catches: ['Divides the whole product by each number', 'Multiplies only the two neighbours', 'Lets the number join before its own place is written'] },
    { name: 'Zero at the end', in: { nums: [4, 5, 0] }, breaks: 'Code that divides the whole product by each number, or that multiplies only the two neighbours.', catches: ['Divides the whole product by each number', 'Multiplies only the two neighbours', 'Lets the number join before its own place is written'] },
    { name: 'All ones', in: { nums: [1, 1, 1, 1] }, breaks: 'Code that adds where it should multiply: then each answer would be 3.' },
    { name: 'An odd number of minus signs', in: { nums: [-1, -2, -3, 2] }, breaks: 'Code that lets the number join before its own place is written, or that multiplies only the two neighbours.', catches: ['Multiplies only the two neighbours', 'Lets the number join before its own place is written'] },
    { name: 'Largest numbers', in: { nums: [100, -100, 100, 100] }, breaks: 'Code that lets the number join before its own place is written, or that multiplies only the two neighbours.', catches: ['Multiplies only the two neighbours', 'Lets the number join before its own place is written'] },
    { name: 'Smaller towards the end', in: { nums: [5, 4, 3, 2] }, breaks: 'Code that lets the number join before its own place is written, or that multiplies only the two neighbours.', catches: ['Multiplies only the two neighbours', 'Lets the number join before its own place is written'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Multiply again for each place” runs out of time here.', catches: ['each-place', 'Multiplies only the two neighbours', 'Lets the number join before its own place is written'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Multiply again for each place” runs out of time here.', catches: ['each-place', 'Multiplies only the two neighbours', 'Lets the number join before its own place is written'] },
  ],
  random(r, n = r.int(2, 7)) {
    const many = n > 7, nums = many ? r.list(n, () => r.pick([1, 1, -1])) : r.list(n, () => r.pick([1, 2, 3, 4, 5, -1, -2, -3, 2, 3]))
    if (many) for (let i = 0; i < 9; i++) nums[r.int(0, n - 1)] = r.pick([2, 3, -4, 5])
    if (r.chance(0.3)) nums[r.int(0, n - 1)] = 0
    return { nums }
  },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % Math.ceil(n / 8) === 1 ? 7 : i % 2 ? -1 : 1)) }),

  approaches: [
    {
      id: 'each-place',
      name: 'Multiply again for each place',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n places the other n − 1 numbers are multiplied. Apart from the answer, nothing is stored.',
      idea: 'Do what the question says. For each place start with 1, go through the whole list and multiply with every number, except when you come to the place itself.',
      right: 'For each place the inner loop meets every number of the list once and skips exactly one of them, the one that has to be left out. Zeros need no special care, they are multiplied like the rest.',
      use: 'For short lists, and to check a faster version.',
      views: { nums: { type: 'row', label: 'nums' }, answer: { type: 'row', label: 'answer' } },
      *steps({ nums }) {
        const n = nums.length, answer = Array(n).fill(''), rest = (i) => range(0, n).filter((j) => j !== i)
        yield { at: 'place', say: `Place 0 is next. Cover the ${nums[0]} and start with 1.`, vars: { i: 0, product: 1 }, nums: { cells: nums, at: { i: 0 }, tone: { gone: [0] } }, answer: { cells: answer, tone: { now: [0] } } }
        for (let i = 0; i < Math.min(n, 2); i++) {
          answer[i] = times(rest(i).map((j) => nums[j]))
          const what = n > 2 ? piece(rest(i).map((j) => nums[j])) : `Only the ${answer[i]} is left`
          yield { at: i ? ['place', 'times', 'write'] : ['times', 'write'], say: i ? `Now cover the ${nums[1]}${n > 2 ? ':' : '.'} ${what}.${n > 3 ? ` Only two cards have changed, the ${nums[0]} and the ${nums[1]}. Still all the others are multiplied once more.` : ''}` : `${what}. Write it to place 0.`, vars: { i, product: answer[i] }, nums: { cells: nums, at: { i }, tone: { gone: [i], pair: rest(i) } }, answer: { cells: answer, tone: { good: [i] } } }
        }
        if (n > 2) {
          for (let i = 2; i < n; i++) answer[i] = times(rest(i).map((j) => nums[j]))
          yield { at: ['place', 'times', 'write'], say: n > 3 ? `The same for the other places, each time from the start: ${named(answer.slice(2))}.` : `At last cover the ${nums[2]}: ${piece(nums.slice(0, 2))}.`, vars: { i: n - 1, product: answer[n - 1] }, nums: { cells: nums, at: { i: n - 1 }, tone: { gone: [n - 1], pair: rest(n - 1) } }, answer: { cells: answer, tone: { good: range(2, n) } } }
        }
        yield { at: 'end', say: `${n} places with ${n - 1} ${n > 2 ? 'numbers' : 'number'} each: ${n * (n - 1)} ${n * (n - 1) > 1 ? 'multiplications' : 'multiplication'}. With 100,000 cards it would be 10 billion.`, vars: {}, nums: { cells: nums }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def product_of_others(nums):
    answer = []
    for i in range(len(nums)):          #@ place
        product = 1                     #@ place
        for j in range(len(nums)):
            if j != i:                  #@ times
                product *= nums[j]      #@ times
        answer.append(product)          #@ write
    return answer                       #@ end
`,
        js: `
function productOfOthers(nums) {
  const answer = [];
  for (let i = 0; i < nums.length; i++) {     //@ place
    let product = 1;                          //@ place
    for (let j = 0; j < nums.length; j++) {
      if (j !== i) product *= nums[j];        //@ times
    }
    answer.push(product);                     //@ write
  }
  return answer;                              //@ end
}
`,
        java: `
class Solution {
  static int[] productOfOthers(int[] nums) {
    int[] answer = new int[nums.length];
    for (int i = 0; i < nums.length; i++) {     //@ place
      int product = 1;                          //@ place
      for (int j = 0; j < nums.length; j++) {
        if (j != i) product *= nums[j];         //@ times
      }
      answer[i] = product;                      //@ write
    }
    return answer;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> productOfOthers(const vector<int>& nums) {
  int n = nums.size();
  vector<int> answer(n);
  for (int i = 0; i < n; i++) {         //@ place
    int product = 1;                    //@ place
    for (int j = 0; j < n; j++) {
      if (j != i) product *= nums[j];   //@ times
    }
    answer[i] = product;                //@ write
  }
  return answer;                        //@ end
}
`,
      },
    },
    {
      id: 'left-and-right',
      name: 'Products from the left and from the right',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three walks through the list with one multiplication per place. The two lists of products need room for 2n numbers.',
      idea: [
        'Cover the card at place `i`, and the row falls into two pieces: what lies to the left of it and what lies to the right. The answer is the product of the left piece times the product of the right piece.',
        'The left products build on each other. `left[i]` is `left[i - 1]` times the number that has just moved to the left side. So one walk gives all of them, and a walk from the other end gives all right products.',
      ],
      right: '`left[i]` contains exactly the numbers before place `i`, `right[i]` exactly those after it. Together that is every number but the one at `i`, each of them once. Before the first and after the last place there is nothing, and a product of nothing is 1.',
      use: 'When you want to see the idea clearly, or need the left and right products for something else as well.',
      views: { nums: { type: 'row', label: 'nums' }, left: { type: 'row', label: 'left: product of all numbers before', index: false }, right: { type: 'row', label: 'right: product of all numbers after', index: false }, answer: { type: 'row', label: 'answer: left times right', index: false } },
      *steps({ nums }) {
        const n = nums.length, left = Array(n).fill(''), right = Array(n).fill(''), answer = Array(n).fill('')
        if (n > 2) {
          // One place first, then the next one: the left piece only grows by one card
          const m = Math.floor((n - 1) / 2), before = nums.slice(0, m), after = nums.slice(m + 1), one = (k, x) => Array(n).fill('').map((_, i) => (i === k ? x : ''))
          const apart = { cells: nums, tone: { gone: [m], pair: range(0, n).filter((k) => k !== m) }, span: { left: [0, m - 1], right: [m + 1, n - 1] } }, l = times(before), r = times(after)
          yield { at: [], say: `Take one place first and cover the ${nums[m]}. The row falls into two pieces: ${named(before)} on the left, ${named(after)} on the right.`, vars: {}, nums: apart, left: { cells: left }, right: { cells: right }, answer: { cells: answer } }
          yield { at: [], say: `The left piece makes ${piece(before)}, the right one ${piece(after)}. Together that is ${l} · ${r} = ${l * r || 0}.`, vars: {}, nums: apart, left: { cells: one(m, l), tone: { now: [m] } }, right: { cells: one(m, r), tone: { now: [m] } }, answer: { cells: one(m, l * r || 0), tone: { good: [m] } } }
          yield { at: [], say: `Now cover the next card, the ${nums[m + 1]}. The left piece has only gained the ${nums[m]}: ${l} · ${nums[m]} = ${l * nums[m] || 0}. So one walk gives all left pieces.`, vars: {}, nums: { cells: nums, tone: { gone: [m + 1], pair: range(0, m), now: [m] }, span: { left: [0, m] } }, left: { cells: one(m, l).map((x, i) => (i === m + 1 ? l * nums[m] || 0 : x)), tone: { now: [m], good: [m + 1] } } }
        }
        left[0] = 1
        yield { at: 'first', say: 'Start at the left end. Nothing stands before place 0, and a product of nothing is 1, because 1 changes nothing.', vars: {}, nums: { cells: nums, tone: { gone: [0] } }, left: { cells: left, tone: { good: [0] } }, right: { cells: right }, answer: { cells: answer } }
        for (let i = 1; i < n; i++) {
          left[i] = left[i - 1] * nums[i - 1]
          yield { at: 'fromLeft', say: `Before place ${i} the ${nums[i - 1]} is new: ${left[i - 1]} · ${nums[i - 1]} = ${left[i]}.`, vars: { i }, nums: { cells: nums, tone: { gone: [i], now: [i - 1], pair: range(0, i - 1) }, span: { left: [0, i - 1] } }, left: { cells: left, tone: { now: [i - 1], good: [i] } } }
        }
        right[n - 1] = 1
        yield { at: 'last', say: `Now from the other end. Nothing stands after place ${n - 1}, so its right product is 1.`, vars: {}, nums: { cells: nums, tone: { gone: [n - 1] } }, left: { cells: left }, right: { cells: right, tone: { good: [n - 1] } } }
        for (let i = n - 2; i >= 0; i--) {
          right[i] = right[i + 1] * nums[i + 1] || 0
          if (i && i < n - 2) continue
          const many = n > 3 && !i
          yield { at: 'fromRight', say: many ? n < 6 ? `One more card each time. ${range(0, n - 2).reverse().map((k) => `Place ${k}: ${right[k + 1]} · ${nums[k + 1]} = ${right[k]}.`).join(' ')}` : `Step by step one more card joins the right piece, up to the ${nums[1]}: ${named(right.slice(0, n - 2).reverse())}.` : `After place ${i} the ${nums[i + 1]} is new: ${right[i + 1]} · ${nums[i + 1]} = ${right[i]}.`, vars: { i }, nums: { cells: nums, tone: { gone: [i], now: [i + 1], pair: range(i + 2, n) }, span: { right: [i + 1, n - 1] } }, right: { cells: right, tone: { now: [many ? n - 2 : i + 1], good: many ? range(0, n - 2) : [i] } } }
        }
        for (let i = 0; i < n; i++) {
          answer[i] = left[i] * right[i] || 0
          if (i > 1 && i < n - 1) continue
          const many = n > 3 && i === n - 1, cut = { ...(i && { left: [0, i - 1] }), ...(i < n - 1 && { right: [i + 1, n - 1] }) }
          yield { at: 'join', say: many ? `The same at the other places. Left times right is all that is left to do: ${named(answer.slice(2))}.` : `Place ${i}: everything before it makes ${left[i]}, everything after it ${right[i]}. Together ${answer[i]}.`, vars: { i }, nums: { cells: nums, tone: { gone: [i], pair: range(0, n).filter((k) => k !== i) }, span: cut }, left: { cells: left, tone: { now: many ? range(2, n) : [i] } }, right: { cells: right, tone: { now: many ? range(2, n) : [i] } }, answer: { cells: answer, tone: { good: many ? range(2, n) : [i] } } }
        }
        yield { at: 'end', say: 'Every place has its product after three multiplications at most, and nothing was divided.', vars: {}, nums: { cells: nums }, left: { cells: left }, right: { cells: right }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def product_of_others(nums):
    n = len(nums)
    left = [1] * n                              #@ first
    for i in range(1, n):
        left[i] = left[i - 1] * nums[i - 1]     #@ fromLeft
    right = [1] * n                             #@ last
    for i in range(n - 2, -1, -1):
        right[i] = right[i + 1] * nums[i + 1]   #@ fromRight
    answer = [0] * n
    for i in range(n):
        answer[i] = left[i] * right[i]          #@ join
    return answer                               #@ end
`,
        js: `
function productOfOthers(nums) {
  const n = nums.length;
  const left = Array(n).fill(1);              //@ first
  for (let i = 1; i < n; i++) {
    left[i] = left[i - 1] * nums[i - 1];      //@ fromLeft
  }
  const right = Array(n).fill(1);             //@ last
  for (let i = n - 2; i >= 0; i--) {
    right[i] = right[i + 1] * nums[i + 1];    //@ fromRight
  }
  const answer = Array(n);
  for (let i = 0; i < n; i++) {
    answer[i] = left[i] * right[i];           //@ join
  }
  return answer;                              //@ end
}
`,
        java: `
class Solution {
  static int[] productOfOthers(int[] nums) {
    int n = nums.length;
    int[] left = new int[n], right = new int[n];
    left[0] = 1;                                //@ first
    for (int i = 1; i < n; i++) {
      left[i] = left[i - 1] * nums[i - 1];      //@ fromLeft
    }
    right[n - 1] = 1;                           //@ last
    for (int i = n - 2; i >= 0; i--) {
      right[i] = right[i + 1] * nums[i + 1];    //@ fromRight
    }
    int[] answer = new int[n];
    for (int i = 0; i < n; i++) {
      answer[i] = left[i] * right[i];           //@ join
    }
    return answer;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> productOfOthers(const vector<int>& nums) {
  int n = nums.size();
  vector<int> left(n, 1);                     //@ first
  for (int i = 1; i < n; i++) {
    left[i] = left[i - 1] * nums[i - 1];      //@ fromLeft
  }
  vector<int> right(n, 1);                    //@ last
  for (int i = n - 2; i >= 0; i--) {
    right[i] = right[i + 1] * nums[i + 1];    //@ fromRight
  }
  vector<int> answer(n);
  for (int i = 0; i < n; i++) {
    answer[i] = left[i] * right[i];           //@ join
  }
  return answer;                              //@ end
}
`,
      },
    },
    {
      id: 'one-running-product',
      name: 'Carry the right product along',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two walks through the list. Besides the answer itself there is only one running product.',
      idea: [
        'The lists `left` and `right` of the way before are read only once each. So they do not have to exist at the same time.',
        'Write the left products straight into the answer. Then walk back from the end with a single number, the product of everything to the right, and multiply it onto each place. After a place is done, its own number joins the running product.',
      ],
      right: 'When the walk back comes to place `i`, the answer there still holds the product of all numbers before it, and the running product holds all numbers after it. The number at `i` joins only afterwards, so it is never part of its own entry.',
      use: 'When memory counts. It gives the same answers with one list instead of three.',
      views: { nums: { type: 'row', label: 'nums' }, answer: { type: 'row', label: 'answer' } },
      *steps({ nums }) {
        const n = nums.length, answer = Array(n).fill('')
        let before = 1, after = 1
        yield { at: 'begin', say: 'Walk from the left and carry the product of all numbers already passed. At first that is 1.', vars: { before }, nums: { cells: nums }, answer: { cells: answer } }
        for (let i = 0; i < n; i++) {
          answer[i] = before
          before *= nums[i]
          yield { at: 'forward', say: `Place ${i} gets ${answer[i]}, ${i ? 'the product of all before it' : 'as nothing stands before it'}. Then the ${nums[i]} joins in: ${before}.`, vars: { before, i }, nums: { cells: nums, tone: { pair: range(0, i), now: [i] }, span: i ? { left: [0, i - 1] } : {} }, answer: { cells: answer, tone: { good: [i] } } }
        }
        yield { at: 'turn', say: 'Every place knows its left side. Walk back and carry the product of the right side, again from 1.', vars: { after }, nums: { cells: nums }, answer: { cells: answer } }
        for (let i = n - 1; i >= 0; i--) {
          const old = answer[i], was = after
          answer[i] = old * after || 0
          after = after * nums[i] || 0
          yield { at: 'back', say: `Place ${i}: ${old} from the left times ${was} from the right is ${answer[i]}. ${i === n - 1 ? `Only then the ${nums[i]} joins in: ${after}. A moment earlier, and it would have counted itself.` : `Then the ${nums[i]} joins in: ${after}.`}`, vars: { after, i }, nums: { cells: nums, tone: { pair: range(i + 1, n), now: [i] }, span: i < n - 1 ? { right: [i + 1, n - 1] } : {} }, answer: { cells: answer, tone: { good: range(i, n) } } }
        }
        yield { at: 'end', say: 'Back at the start. Each entry is now left side times right side.', vars: {}, nums: { cells: nums }, answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def product_of_others(nums):
    answer = [1] * len(nums)
    before = 1                               #@ begin
    for i in range(len(nums)):
        answer[i] = before                   #@ forward
        before *= nums[i]                    #@ forward
    after = 1                                #@ turn
    for i in range(len(nums) - 1, -1, -1):
        answer[i] *= after                   #@ back
        after *= nums[i]                     #@ back
    return answer                            #@ end
`,
        js: `
function productOfOthers(nums) {
  const answer = Array(nums.length);
  let before = 1;                                 //@ begin
  for (let i = 0; i < nums.length; i++) {
    answer[i] = before;                           //@ forward
    before *= nums[i];                            //@ forward
  }
  let after = 1;                                  //@ turn
  for (let i = nums.length - 1; i >= 0; i--) {
    answer[i] *= after;                           //@ back
    after *= nums[i];                             //@ back
  }
  return answer;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] productOfOthers(int[] nums) {
    int[] answer = new int[nums.length];
    int before = 1;                                 //@ begin
    for (int i = 0; i < nums.length; i++) {
      answer[i] = before;                           //@ forward
      before *= nums[i];                            //@ forward
    }
    int after = 1;                                  //@ turn
    for (int i = nums.length - 1; i >= 0; i--) {
      answer[i] *= after;                           //@ back
      after *= nums[i];                             //@ back
    }
    return answer;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> productOfOthers(const vector<int>& nums) {
  int n = nums.size();
  vector<int> answer(n);
  int before = 1;                     //@ begin
  for (int i = 0; i < n; i++) {
    answer[i] = before;               //@ forward
    before *= nums[i];                //@ forward
  }
  int after = 1;                      //@ turn
  for (int i = n - 1; i >= 0; i--) {
    answer[i] *= after;               //@ back
    after *= nums[i];                 //@ back
  }
  return answer;                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides the whole product by each number',
      js: `
function productOfOthers(nums) {
  const all = nums.reduce((a, b) => a * b, 1);
  return nums.map((x) => all / x);
}
`,
    },
    {
      name: 'Leaves out the zeros, and forgets that there may be two',
      js: `
function productOfOthers(nums) {
  const rest = nums.filter((x) => x !== 0).reduce((a, b) => a * b, 1);
  return nums.map((x) => (x === 0 ? rest : nums.includes(0) ? 0 : rest / x));
}
`,
    },
    {
      name: 'Multiplies only the two neighbours',
      js: `
function productOfOthers(nums) {
  return nums.map((_, i) => (nums[i - 1] ?? 1) * (nums[i + 1] ?? 1));
}
`,
    },
    {
      name: 'Lets the number join before its own place is written',
      js: `
function productOfOthers(nums) {
  const answer = [];
  let before = 1, after = 1;
  for (let i = 0; i < nums.length; i++) {
    answer[i] = before;
    before *= nums[i];
  }
  for (let i = nums.length - 1; i >= 0; i--) {
    after *= nums[i];
    answer[i] *= after;
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing the product of all numbers', text: 'It looks shorter, but with a 0 in the list you divide 0 by 0. It is also not allowed here.', wrong: 'Divides the whole product by each number', shows: { nums: [6, 0, 2] } },
    { title: 'Treating a zero as a special case', text: 'With one 0 only its own place is not 0. With two zeros every place is 0. Left and right products get both right without asking.', wrong: 'Leaves out the zeros, and forgets that there may be two', shows: { nums: [4, 0, 0] } },
    { title: 'Changing the running product too early', text: 'First use it for the place, then multiply the number of this place onto it. In the other order the number counts itself.', wrong: 'Lets the number join before its own place is written', shows: { nums: [3, 2] } },
    { title: 'Starting with 0 instead of 1', text: 'A sum starts at 0 because adding 0 changes nothing. For a product the number that changes nothing is 1.' },
  ],
  questions: [
    { q: 'Why is division not allowed?', a: 'Because it breaks as soon as a 0 is in the list, and because the point is to see the two sides. Without division the same idea also works where nothing can be divided, for example for the largest value of all others.' },
    { q: 'How many zeros make a difference?', a: 'None: no entry is 0. One: only its own place is not 0. Two or more: every entry is 0. The walks from both sides handle all three without a special case.' },
    { q: 'Does the answer count as extra memory?', a: 'Usually not. The answer has to be returned anyway, so O(1) means that nothing that grows with the list is kept besides it.' },
    { q: 'Where else do left and right walks help?', a: 'Whenever a place needs to know something about everything before it and everything after it: the highest wall on both sides, the nearest smaller number, or whether the list is cut into equal sums there.' },
  ],
  related: ['largest-sum-of-a-stretch'],
}
