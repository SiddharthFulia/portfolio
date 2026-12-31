const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 47,
  title: 'Next larger value to the right',
  also: ['next greater element', 'next larger number', 'daily temperatures'],
  level: 'medium',
  tags: ['monotonic stack', 'stack'],
  topics: ['stacks', 'arrays'],
  about: 'Find for every number of a list the first one behind it that is larger, all of them in a single walk.',

  task: [
    'You get a list `nums`. Each number looks to the right and searches for the first one that is larger than itself. How far away it stands and how much larger it is does not matter.',
    'Return a list of the same length. At each place stands the larger number that was found, or -1 if none follows. An equal number is not larger.',
  ],
  call: {
    name: 'nextLarger',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [5, 3, 3, 4, 8, 2, 6] }, out: [8, 4, 4, 8, -1, 6, -1], why: 'Both 3 find the 4, the 5 and the 4 have to look on to the 8. Nothing larger than 8 follows, and nothing at all follows the 6.' },
    { in: { nums: [7, 5, 2] }, out: [-1, -1, -1], why: 'The numbers only fall, so nobody finds a larger one.' },
    { in: { nums: [2, 6, 2, 9] }, out: [6, 9, 9, -1], why: 'The first larger one counts. For the first 2 that is 6, for the second one 9.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'If the numbers fall all the way, each of them looks at all the others behind it. That is about 5 billion looks.' },
    { is: 'Each number between 0 and 1,000,000,000', so: 'No number is negative, so -1 can only mean that there is none.' },
  ],
  hints: [
    'In 5, 3, 3, 4 the numbers 5, 3 and 3 have not found anything yet. What does the 4 mean for each of them?',
    'Turn the question round: not “which one is my larger number”, but “for whom am I the first larger one”.',
    'Keep the numbers that are still searching. In which order do they stand, and which of them does a new number meet first?',
  ],
  asks: {
    views: { nums: { type: 'row', bars: true, label: 'nums' }, answer: { type: 'row', label: 'what is asked for' } },
    *steps({ nums }) {
      const draw = (say, tone = {}, answer = [], now = []) => ({ say, nums: { cells: nums, tone }, answer: { cells: nums.map((_, i) => answer[i] ?? null), tone: { good: now } } })
      yield draw('Seven numbers. Each one looks to the right for the first number that is larger.')
      yield draw('The 5 passes 3, 3 and 4, because they are smaller. The 8 is the first larger one.', { now: [0], gone: [1, 2, 3], good: [4] }, [8], [0])
      yield draw('The first 3 meets another 3. Equal is not larger, so that one does not count.', { now: [1], bad: [2] }, [8])
      yield draw('It finds the 4. The 8 is larger too, but it comes later.', { now: [1], good: [3], gone: [4] }, [8, 4], [1])
      yield draw('Nothing larger than the 8 follows. Its answer is -1.', { now: [4], gone: [5, 6] }, [8, 4, null, null, -1], [4])
      yield draw('The answer is a list with one entry for each number.', {}, [8, 4, 4, 8, -1, 6, -1], range(0, 7))
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [] } },
    { name: 'One number', in: { nums: [4] } },
    { name: 'All the same', in: { nums: [2, 2, 2, 2] } },
    { name: 'Rising all the way', in: { nums: [1, 2, 3, 4, 5, 6] } },
    { name: 'One large number ends the wait of all', in: { nums: [9, 7, 5, 3, 1, 12] } },
    { name: 'Larger than the last, not than the first', in: { nums: [6, 2, 4, 1, 5] } },
    { name: 'The largest comes first', in: { nums: [9, 1, 2, 1, 3] } },
    { name: 'Up and down', in: { nums: [1, 5, 2, 6, 3, 7, 4] } },
    { name: 'The same number finds different ones', in: { nums: [3, 4, 3, 7, 3] } },
    { name: 'Smallest and largest values', in: { nums: [0, 1000000000, 0, 999999999] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => ({ nums: r.ints(n, 0, n > 10 ? 999 : r.pick([3, 9, 20])) }),
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => n - i) }),

  approaches: [
    {
      id: 'search-forward',
      name: 'Let each number search forward',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A number may have to look at everything behind it. In a falling list each one does so, and that makes n · (n − 1) / 2 looks. The answer itself is not counted as space.',
      idea: ['For each place go to the right, one step at a time, as long as the numbers are not larger. Write down the number at which the search stops, or -1 if the list ends first.'],
      right: 'The search passes only numbers that are smaller or equal. So the one it stops at is larger, and no larger one stands before it.',
      use: 'For short lists, or when the next larger number is never far away.',
      views: { nums: { type: 'row', bars: true, label: 'nums' }, answer: { type: 'row', label: 'answer' } },
      *steps({ nums }) {
        const answer = nums.map(() => -1), n = nums.length
        yield { at: 'begin', say: n ? 'Every answer is -1 until a larger number is found.' : 'There are no numbers, so the answer is empty.', nums: { cells: nums }, answer: { cells: answer } }
        for (let i = 0; i < n; i++) {
          let j = i + 1
          while (j < n && nums[j] <= nums[i]) j++
          const passed = range(i + 1, j), found = j < n
          if (found) answer[i] = nums[j]
          yield {
            at: ['look', ...(passed.length ? ['pass'] : []), ...(found ? ['found'] : [])],
            say: found ? `${nums[i]} looks to the right${passed.length ? `, passes ${passed.map((k) => nums[k]).join(', ')}` : ''} and stops at ${nums[j]}, the first larger one.` : passed.length ? `Behind ${nums[i]} nothing is larger. That took ${passed.length === 1 ? 'one look' : `${passed.length} looks`}, and the answer stays -1.` : `Nothing stands behind ${nums[i]}, so the answer stays -1.`,
            vars: { i, j }, nums: { cells: nums, at: { i, j }, tone: { now: [i], gone: passed, good: found ? [j] : [] } }, answer: { cells: answer, tone: { [found ? 'good' : 'now']: [i] } },
          }
        }
        yield { at: 'end', say: `All ${n} numbers have searched on their own.`, nums: { cells: nums }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def next_larger(nums):
    n = len(nums)
    answer = [-1] * n                            #@ begin
    for i in range(n):
        j = i + 1
        while j < n and nums[j] <= nums[i]:      #@ look
            j += 1                               #@ pass
        if j < n:                                #@ found
            answer[i] = nums[j]                  #@ found
    return answer                                #@ end
`,
        js: `
function nextLarger(nums) {
  const n = nums.length;
  const answer = Array(n).fill(-1);              //@ begin
  for (let i = 0; i < n; i++) {
    let j = i + 1;
    while (j < n && nums[j] <= nums[i]) j++;     //@ look pass
    if (j < n) answer[i] = nums[j];              //@ found
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextLarger(int[] nums) {
    int n = nums.length;
    int[] answer = new int[n];                   //@ begin
    Arrays.fill(answer, -1);                     //@ begin
    for (int i = 0; i < n; i++) {
      int j = i + 1;
      while (j < n && nums[j] <= nums[i]) j++;   //@ look pass
      if (j < n) answer[i] = nums[j];            //@ found
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextLarger(const vector<int>& nums) {
  int n = nums.size();
  vector<int> answer(n, -1);                     //@ begin
  for (int i = 0; i < n; i++) {
    int j = i + 1;
    while (j < n && nums[j] <= nums[i]) j++;     //@ look pass
    if (j < n) answer[i] = nums[j];              //@ found
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'jump-from-the-right',
      name: 'Go from the right and jump over answers',
      time: 'O(n)', space: 'O(n)',
      cost: 'A place that was jumped over is hidden behind the higher one in front of it, so nobody looks at it again. Each place is passed at most once and stopped at at most once per number.',
      idea: [
        'Begin at the last number. Then for each number everything behind it is already answered, and those answers can be used.',
        'Say the neighbour is not larger. Everything up to the neighbour’s own next larger number is not larger than the neighbour, so it is no use here either. Jump straight to that place, and from there on in the same way.',
      ],
      right: 'A jump goes from a place j to the first number larger than nums[j]. All numbers between are at most nums[j], and that is at most nums[i]. So no number that could be the answer is jumped over, and the first place that is larger is really the first.',
      use: 'When the whole list is there from the beginning. It needs no stack, only the list of places that it fills anyway.',
      views: { nums: { type: 'row', bars: true, label: 'nums' }, next: { type: 'row', label: 'place of the next larger number' } },
      *steps({ nums }) {
        const n = nums.length, next = nums.map(() => null)
        const draw = (at, say, i, j, tone = {}, chips = {}) => ({ at, say, vars: { i, j }, nums: { cells: nums, at: { i, j }, tone }, next: { cells: next, tone: chips } })
        yield { at: 'begin', say: n ? `Begin at the end. Where no larger number follows, ${n} is written down, the place behind the list.` : 'There are no numbers, so the answer is empty.', nums: { cells: nums }, next: { cells: next } }
        for (let i = n - 1; i >= 0; i--) {
          let j = i + 1
          const passed = []
          while (j < n && nums[j] <= nums[i]) {
            const to = next[j]
            yield draw('jump', to === n ? `The ${nums[j]} is not larger than the ${nums[i]}, and nothing behind it is larger than ${nums[j]}. So nothing there can help.` : to === j + 1 ? `The ${nums[j]} is not larger than the ${nums[i]}. Its own next larger number stands right behind it, so go on to place ${to}.` : `The ${nums[j]} is not larger than the ${nums[i]}. Nothing up to its own next larger number can help either, so jump to place ${to}.`, i, j, { now: [i], bad: [j], gone: [...passed, ...range(j + 1, to)] }, { pair: [j] })
            passed.push(...range(j, to))
            j = to
          }
          next[i] = j
          yield draw('found', j < n ? `${nums[j]} is larger than ${nums[i]}. Write down place ${j}.` : passed.length ? `The end is reached, nothing is larger than ${nums[i]}. Write down ${n}.` : `Nothing stands behind ${nums[i]}. Write down ${n}, the end.`, i, j, { now: [i], good: j < n ? [j] : [], gone: passed }, { good: [i] })
        }
        const answer = next.map((j) => (j < n ? nums[j] : -1))
        yield { at: 'end', say: n ? `Put the numbers in for the places: ${answer.join(', ')}.` : 'Nothing had to be done.', nums: { cells: nums }, next: { cells: next } }
        return answer
      },
      code: {
        python: `
def next_larger(nums):
    n = len(nums)
    next_place = [n] * n                         #@ begin
    for i in range(n - 1, -1, -1):
        j = i + 1
        while j < n and nums[j] <= nums[i]:      #@ jump
            j = next_place[j]                    #@ jump
        next_place[i] = j                        #@ found
    return [nums[j] if j < n else -1 for j in next_place]   #@ end
`,
        js: `
function nextLarger(nums) {
  const n = nums.length;
  const next = Array(n).fill(n);                 //@ begin
  for (let i = n - 1; i >= 0; i--) {
    let j = i + 1;
    while (j < n && nums[j] <= nums[i]) {        //@ jump
      j = next[j];                               //@ jump
    }
    next[i] = j;                                 //@ found
  }
  return next.map((j) => (j < n ? nums[j] : -1));   //@ end
}
`,
        java: `
class Solution {
  static int[] nextLarger(int[] nums) {
    int n = nums.length;
    int[] next = new int[n], answer = new int[n];   //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int j = i + 1;
      while (j < n && nums[j] <= nums[i]) {      //@ jump
        j = next[j];                             //@ jump
      }
      next[i] = j;                               //@ found
      answer[i] = j < n ? nums[j] : -1;          //@ end
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextLarger(const vector<int>& nums) {
  int n = nums.size();
  vector<int> next(n), answer(n);                //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int j = i + 1;
    while (j < n && nums[j] <= nums[i]) {        //@ jump
      j = next[j];                               //@ jump
    }
    next[i] = j;                                 //@ found
    answer[i] = j < n ? nums[j] : -1;            //@ end
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'stack-of-waiting',
      name: 'Keep the waiting numbers on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each number goes onto the stack once and leaves it at most once. That makes at most 2n moves, although one loop stands inside the other.',
      idea: [
        'Walk from left to right and keep all numbers that have not found a larger one yet. They wait on a stack.',
        'A new number is the answer for every waiting number that is smaller. These lie on top: take them off one after the other and write the new number down for each. Then the new number waits too.',
        'What is still waiting at the end has no larger number behind it. The stack holds places, so that it is clear where an answer belongs. The drawing shows the numbers at these places.',
      ],
      right: 'Before a number is put on the stack, everything smaller is taken off. So the waiting numbers never rise from bottom to top, and if the top is not smaller than the new number, none of the others is. That is why looking at the top is enough. And a number is taken off by the first larger one that comes along, because every number after it was compared with the stack in turn.',
      use: 'The usual way. It also works while the numbers are still arriving, and a small change gives the next smaller number, the distance, or the nearest one on the left.',
      views: { nums: { type: 'row', bars: true, label: 'nums' }, waiting: { type: 'stack', label: 'numbers that wait' }, answer: { type: 'row', label: 'answer' } },
      *steps({ nums }) {
        const n = nums.length, answer = nums.map(() => -1), waiting = []
        const draw = (at, say, i, tone, top, good = []) => ({ at, say, vars: i < n ? { i } : {}, nums: { cells: nums, at: i < n ? { i } : {}, tone: { pair: waiting, ...tone } }, waiting: { cells: waiting.map((k) => nums[k]), tone: waiting.length && top ? { [top]: [waiting.length - 1] } : {} }, answer: { cells: answer, tone: { good } } })
        yield draw('begin', n ? 'Nobody waits yet. Every answer is -1 until a larger number comes.' : 'There are no numbers, so the answer is empty.', n)
        for (let i = 0; i < n; i++) {
          while (waiting.length && nums[waiting.at(-1)] < nums[i]) {
            const k = waiting.at(-1)
            answer[k] = nums[i]
            yield draw('answer', `${nums[i]} is larger than the ${nums[k]} on top. It is the first larger one for place ${k}, so that wait is over.`, i, { now: [i], good: [k] }, 'good', [k])
            waiting.pop()
          }
          const top = waiting.length ? nums[waiting.at(-1)] : null
          waiting.push(i)
          yield draw('wait', top === null ? `${i ? 'The stack is empty again' : 'The stack is empty'}. ${nums[i]} goes straight on it and waits for a larger number.` : top === nums[i] ? `The ${top} on top is equal, not smaller, so it goes on waiting. This ${nums[i]} waits on top of it.` : `The ${top} on top is larger than ${nums[i]} and goes on waiting. ${nums[i]} waits on top of it.`, i, { now: [i] }, 'now')
        }
        yield draw('end', n ? `The list ends. ${waiting.map((k) => nums[k]).join(', ')} ${waiting.length === 1 ? 'still waits and keeps its' : 'still wait and keep their'} -1.` : 'Nothing had to be done.', n)
        return answer
      },
      code: {
        python: `
def next_larger(nums):
    answer = [-1] * len(nums)                    #@ begin
    waiting = []                                 #@ begin
    for i, x in enumerate(nums):
        while waiting and nums[waiting[-1]] < x: #@ answer
            answer[waiting.pop()] = x            #@ answer
        waiting.append(i)                        #@ wait
    return answer                                #@ end
`,
        js: `
function nextLarger(nums) {
  const answer = Array(nums.length).fill(-1);    //@ begin
  const waiting = [];                            //@ begin
  for (let i = 0; i < nums.length; i++) {
    while (waiting.length && nums[waiting.at(-1)] < nums[i]) {   //@ answer
      answer[waiting.pop()] = nums[i];           //@ answer
    }
    waiting.push(i);                             //@ wait
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextLarger(int[] nums) {
    int[] answer = new int[nums.length];         //@ begin
    Arrays.fill(answer, -1);                     //@ begin
    Deque<Integer> waiting = new ArrayDeque<>(); //@ begin
    for (int i = 0; i < nums.length; i++) {
      while (!waiting.isEmpty() && nums[waiting.peek()] < nums[i]) {   //@ answer
        answer[waiting.pop()] = nums[i];         //@ answer
      }
      waiting.push(i);                           //@ wait
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <stack>
#include <vector>
using namespace std;

vector<int> nextLarger(const vector<int>& nums) {
  int n = nums.size();
  vector<int> answer(n, -1);                     //@ begin
  stack<int> waiting;                            //@ begin
  for (int i = 0; i < n; i++) {
    while (!waiting.empty() && nums[waiting.top()] < nums[i]) {   //@ answer
      answer[waiting.top()] = nums[i];           //@ answer
      waiting.pop();                             //@ answer
    }
    waiting.push(i);                             //@ wait
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only looks at the direct neighbour',
      js: `
function nextLarger(nums) {
  return nums.map((x, i) => (nums[i + 1] > x ? nums[i + 1] : -1));
}
`,
    },
    {
      name: 'Takes the largest number behind instead of the first larger one',
      js: `
function nextLarger(nums) {
  let most = -1;
  const answer = Array(nums.length).fill(-1);
  for (let i = nums.length - 1; i >= 0; i--) {
    if (most > nums[i]) answer[i] = most;
    most = Math.max(most, nums[i]);
  }
  return answer;
}
`,
    },
    {
      name: 'Counts an equal number as larger',
      js: `
function nextLarger(nums) {
  const answer = Array(nums.length).fill(-1), waiting = [];
  nums.forEach((x, i) => {
    while (waiting.length && nums[waiting.at(-1)] <= x) answer[waiting.pop()] = x;
    waiting.push(i);
  });
  return answer;
}
`,
    },
    {
      name: 'Remembers the answers by number, not by place',
      js: `
function nextLarger(nums) {
  const found = new Map(), waiting = [];
  for (const x of nums) {
    while (waiting.length && waiting.at(-1) < x) found.set(waiting.pop(), x);
    waiting.push(x);
  }
  return nums.map((x) => found.get(x) ?? -1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the largest instead of the first', text: 'If you go from the right and only remember the largest number so far, you lose the nearer ones that would do.', wrong: 'Takes the largest number behind instead of the first larger one', shows: { nums: [1, 4, 8] } },
    { title: 'Writing if instead of while', text: 'One new number can end the wait of several others. With `if` only the top is asked, and that is always the number just before. The stack then does no more than comparing neighbours.', wrong: 'Only looks at the direct neighbour', shows: { nums: [3, 2, 7] } },
    { title: 'Comparing with <= on the stack', text: 'Then a number is taken off by its equal and gets that as an answer. Only a truly larger one may end the wait.', wrong: 'Counts an equal number as larger', shows: { nums: [3, 3, 4] } },
    { title: 'Putting the numbers on the stack instead of their places', text: 'When a number is taken off you have to know where its answer belongs. The same number can stand at several places and find a different larger one each time.', wrong: 'Remembers the answers by number, not by place', shows: { nums: [2, 5, 2, 9] } },
  ],
  questions: [
    { q: 'Why is it fast although a while loop stands inside a for loop?', a: 'Count the moves, not the loops. Each round of the inner loop takes one number off the stack, and every number was put on only once. So over the whole run the inner loop makes at most n rounds.' },
    { q: 'How do I get the distance instead of the number?', a: 'Write `i - k` as the answer, where `k` is the place that is taken off. This tells for example how many days you have to wait for a warmer one.' },
    { q: 'How do I find the next smaller number?', a: 'Turn the comparison round. Then the waiting numbers rise from bottom to top, and a new number ends the wait of all that are larger than it.' },
    { q: 'Can I get the nearest larger number on the left as well?', a: 'Yes, in the same walk. When the smaller ones are gone and before the new number is put on, look at the top. If it is larger, it is the answer. If it is equal, take over the left answer of that place. If the stack is empty, it is -1.' },
    { q: 'What if the list is a ring and goes on at the beginning?', a: 'Walk through it twice and use the place modulo n. In the second round no number has to be put on the stack again, it only ends waits.' },
  ],
}
