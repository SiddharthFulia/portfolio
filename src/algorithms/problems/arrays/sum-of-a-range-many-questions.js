const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)

export default {
  rank: 101,
  title: 'Sum of a range, asked many times',
  known: ['prefix sums'],
  also: ['range sum query', 'range sum query immutable', 'cumulative sum', 'running totals'],
  level: 'easy',
  tags: ['prefix sums'],
  topics: ['arrays'],
  about: 'Answer many questions for the total between two places of a list that never changes.',

  task: [
    'A hike has many stages. `nums[i]` says how many metres higher you are after stage `i`, or how many lower if it is negative.',
    'Each question `[from, to]` asks how much higher you are after the stages `from` to `to`, both of them included. Return the answers in the order of the questions.',
  ],
  call: {
    name: 'sumRanges',
    takes: {
      nums: { type: 'int[]', label: 'Metres per stage', min: -1000, max: 1000, least: 1, upTo: 100000, most: 8 },
      questions: { type: 'int[][]', label: 'Questions', min: 0, max: 99999, least: 0, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ nums, questions }) {
      if (questions.some((q) => q.length !== 2)) return 'Questions: each needs two places, such as [1, 3].'
      const odd = questions.find(([a, b]) => a > b)
      if (odd) return `Questions: [${odd.join(', ')}] ends before it begins.`
      const far = questions.find(([, b]) => b >= nums.length)
      if (far) return `Questions: there is no place ${far[1]}. The last one is ${nums.length - 1}.`
    },
  },
  examples: [
    { in: { nums: [3, -1, 4, 2, -5, 6], questions: [[1, 3], [0, 5], [2, 2], [3, 4]] }, out: [5, 9, 4, -3], why: '−1 + 4 + 2 = 5. The whole list makes 9. From 2 to 2 there is only the 4. And 2 − 5 = −3.' },
    { in: { nums: [7, 7, 7], questions: [[0, 1], [1, 2]] }, out: [14, 14], why: 'Both ends belong to the range, so each question covers two numbers.' },
    { in: { nums: [-4], questions: [[0, 0]] }, out: [-4], why: 'One stage, and it goes down.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers' },
    { is: '0 to 100,000 questions', so: 'Adding up again for each question can take 10 billion additions.' },
    { is: 'Each number between -1,000 and 1,000', so: 'No sum goes beyond 100 million.' },
  ],
  hints: [
    'If two questions overlap, much of the adding is done twice. Which sums could you prepare so that every question can use them?',
    'Think of the counter in a car. You read it when you leave and when you arrive. How do you get the distance in between?',
    'Prepare the sum of the first 0, 1, 2 … n numbers. A range is the difference of two of these sums. Work out on a small example which two.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, answer: { type: 'row', label: 'answers', index: false } },
    *steps({ nums, questions }) {
      const wanted = questions.map(([a, b]) => sum(nums.slice(a, b + 1)))
      const draw = (say, n, span, tone = {}) => ({ say, nums: { cells: nums, tone, span: span ? { range: span } : {} }, answer: { cells: wanted.map((x, i) => (i < n ? x : '')), tone: n && span ? { good: [n - 1] } : {} } })
      yield draw('You get a list that does not change, and four questions about it.', 0)
      yield draw('The first asks for places 1 to 3: −1 + 4 + 2 = 5.', 1, [1, 3], { good: [1, 2, 3] })
      yield draw('Both ends belong to it. 4 alone, only what lies between places 1 and 3, would be wrong.', 1, undefined, { bad: [2] })
      yield draw('The second asks for places 0 to 5, the whole list: 9.', 2, [0, 5], { good: range(0, 6) })
      yield draw('From 2 to 2 is allowed as well. That is one number, 4.', 3, [2, 2], { good: [2] })
      yield draw('Places 3 to 4 make −3. Asked for are the answers in the order of the questions.', 4, [3, 4], { good: [3, 4] })
    },
  },
  cases: [
    { name: 'No question', in: { nums: [1, 2, 3], questions: [] } },
    { name: 'Only the first number', in: { nums: [5, 1, 1], questions: [[0, 0]] } },
    { name: 'Only the last number', in: { nums: [1, 1, 5], questions: [[2, 2]] } },
    { name: 'The same question twice', in: { nums: [2, 3, 4], questions: [[0, 1], [0, 1]] } },
    { name: 'The sum is 0', in: { nums: [4, -4, 0, 3], questions: [[0, 1], [2, 2], [0, 2]] } },
    { name: 'All ranges of three numbers', in: { nums: [1, 10, 100], questions: [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]] } },
    { name: 'Largest numbers', in: { nums: [1000, 1000, -1000, -1000], questions: [[0, 1], [2, 3], [1, 2]] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const big = n > 8, nums = r.ints(n, big ? -1000 : -9, big ? 1000 : 9)
    return { nums, questions: r.list(big ? n : r.int(1, 5), () => { const a = r.int(0, n - 1); return [a, r.int(a, n - 1)] }) }
  },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 3 ? 7 : -5)), questions: Array.from({ length: n }, (_, i) => [i, n - 1]) }),

  approaches: [
    {
      id: 'add-each-time',
      name: 'Add up again for each question',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'With q questions: each may cover the whole list, and then all n numbers are added for it.',
      idea: 'Take the questions one by one. For each, start with 0 and add all numbers from place `from` up to and including place `to`.',
      right: 'This is the question itself: each number of the range is added once, nothing else is. Whatever faster way you find has to give the same answers.',
      use: 'For a handful of questions. Preparing something only pays off when many questions follow.',
      views: { nums: { type: 'row', label: 'nums' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ nums, questions }) {
        const answer = Array(questions.length).fill('')
        if (!questions.length) yield { at: 'end', say: 'There is no question, so there are no answers.', vars: {}, nums: { cells: nums }, answer: { cells: [] } }
        for (const [q, [from, to]] of questions.entries()) {
          let total = 0
          for (let i = from; i <= to; i++) {
            total += nums[i]
            yield { at: i === from ? ['next', 'add'] : 'add', say: i === from ? `Question ${q + 1}: places ${from} to ${to}. Begin with the ${nums[i]}.` : `Add ${nums[i]}. The sum is ${total}.`, vars: { from, to, total }, nums: { cells: nums, at: { i }, span: { range: [from, to] }, tone: { pair: range(from, i), now: [i] } }, answer: { cells: answer } }
          }
          answer[q] = total
          yield { at: 'note', say: `Place ${to} is the last one that belongs to it. The answer is ${total}.`, vars: { from, to, total }, nums: { cells: nums, span: { range: [from, to] }, tone: { good: range(from, to + 1) } }, answer: { cells: answer, tone: { good: [q] } } }
        }
        if (questions.length) yield { at: 'end', say: `All ${questions.length === 1 ? 'questions are' : `${questions.length} questions are`} answered.`, vars: {}, nums: { cells: nums }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def sum_ranges(nums, questions):
    answer = []
    for start, end in questions:            #@ next
        total = 0                           #@ next
        for i in range(start, end + 1):
            total += nums[i]                #@ add
        answer.append(total)                #@ note
    return answer                           #@ end
`,
        js: `
function sumRanges(nums, questions) {
  const answer = [];
  for (const [from, to] of questions) {     //@ next
    let total = 0;                          //@ next
    for (let i = from; i <= to; i++) {
      total += nums[i];                     //@ add
    }
    answer.push(total);                     //@ note
  }
  return answer;                            //@ end
}
`,
        java: `
class Solution {
  static int[] sumRanges(int[] nums, int[][] questions) {
    int[] answer = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {                  //@ next
      int total = 0;                                              //@ next
      for (int i = questions[q][0]; i <= questions[q][1]; i++) {
        total += nums[i];                                         //@ add
      }
      answer[q] = total;                                          //@ note
    }
    return answer;                                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sumRanges(const vector<int>& nums, const vector<vector<int>>& questions) {
  vector<int> answer;
  for (const auto& question : questions) {                 //@ next
    int total = 0;                                         //@ next
    for (int i = question[0]; i <= question[1]; i++) {
      total += nums[i];                                    //@ add
    }
    answer.push_back(total);                               //@ note
  }
  return answer;                                           //@ end
}
`,
      },
    },
    {
      id: 'running-totals',
      name: 'Prepare the running totals once',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'With q questions: n additions to prepare, then a single subtraction per question, however long the range is.',
      idea: [
        'The counter in a car never says how long a trip was. You read it at the start and at the end and take the difference. A running total is such a counter for the list.',
        'Let `totals[i]` be the sum of the first `i` numbers. `totals[0]` is 0, because no number is in it yet. Each next total is the one before plus one more number.',
        'The numbers from `from` to `to` are the first `to + 1` numbers without the first `from` ones. So the answer is `totals[to + 1] - totals[from]`.',
      ],
      right: 'Both totals begin at the front of the list, so everything before `from` is contained in both and disappears in the difference. What remains is exactly the range, with both of its ends. It holds for negative numbers too, because nothing but adding and subtracting is used.',
      use: 'Whenever many ranges of a list are asked for and the list stays as it is. When numbers change in between, take a Fenwick tree or a segment tree.',
      views: { nums: { type: 'row', label: 'nums' }, totals: { type: 'row', label: 'totals[i]: sum of the first i numbers' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ nums, questions }) {
        const totals = [0], answer = Array(questions.length).fill('')
        yield { at: 'begin', say: 'The sum of the first 0 numbers is 0.', vars: {}, nums: { cells: nums }, totals: { cells: totals, tone: { now: [0] } }, answer: { cells: answer } }
        for (let i = 0; i < nums.length; i++) {
          totals.push(totals[i] + nums[i])
          yield { at: 'build', say: `${totals[i]} ${nums[i] < 0 ? '−' : '+'} ${Math.abs(nums[i])} = ${totals[i + 1]}. That is the sum of the first ${i ? `${i + 1} numbers` : 'number'}.`, vars: { i }, nums: { cells: nums, at: { i }, tone: { pair: range(0, i), now: [i] } }, totals: { cells: totals, tone: { pair: [i], now: [i + 1] } }, answer: { cells: answer } }
        }
        for (const [q, [from, to]] of questions.entries()) {
          answer[q] = totals[to + 1] - totals[from]
          const less = totals[from] < 0 ? `(${totals[from]})` : totals[from]
          yield { at: 'ask', say: `Places ${from} to ${to}: the first ${to + 1} make ${totals[to + 1]}, ${from ? `the ${from === 1 ? 'one' : from} before the range ${from === 1 ? 'makes' : 'make'} ${totals[from]}` : 'nothing stands before the range'}. ${totals[to + 1]} − ${less} = ${answer[q]}.`, vars: { from, to }, nums: { cells: nums, span: { range: [from, to] }, tone: { gone: range(0, from), good: range(from, to + 1) } }, totals: { cells: totals, at: { from, 'to + 1': to + 1 }, tone: { gone: [from], good: [to + 1] } }, answer: { cells: answer, tone: { good: [q] } } }
        }
        yield { at: 'end', say: questions.length ? 'Every question took one subtraction, short range or long.' : 'There is no question, so there are no answers.', vars: {}, nums: { cells: nums }, totals: { cells: totals }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def sum_ranges(nums, questions):
    totals = [0]                                #@ begin
    for number in nums:
        totals.append(totals[-1] + number)      #@ build
    answer = []
    for start, end in questions:
        answer.append(totals[end + 1] - totals[start])   #@ ask
    return answer                               #@ end
`,
        js: `
function sumRanges(nums, questions) {
  const totals = [0];                                 //@ begin
  for (const number of nums) {
    totals.push(totals[totals.length - 1] + number);  //@ build
  }
  const answer = [];
  for (const [from, to] of questions) {
    answer.push(totals[to + 1] - totals[from]);       //@ ask
  }
  return answer;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] sumRanges(int[] nums, int[][] questions) {
    int[] totals = new int[nums.length + 1];          //@ begin
    for (int i = 0; i < nums.length; i++) {
      totals[i + 1] = totals[i] + nums[i];            //@ build
    }
    int[] answer = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int from = questions[q][0], to = questions[q][1];
      answer[q] = totals[to + 1] - totals[from];      //@ ask
    }
    return answer;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sumRanges(const vector<int>& nums, const vector<vector<int>>& questions) {
  vector<int> totals{0};                                  //@ begin
  for (int number : nums) {
    totals.push_back(totals.back() + number);             //@ build
  }
  vector<int> answer;
  for (const auto& question : questions) {
    int from = question[0], to = question[1];
    answer.push_back(totals[to + 1] - totals[from]);      //@ ask
  }
  return answer;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the number at the right end',
      js: `
function sumRanges(nums, questions) {
  const totals = [0];
  for (const x of nums) totals.push(totals.at(-1) + x);
  return questions.map(([from, to]) => totals[to] - totals[from]);
}
`,
    },
    {
      name: 'Takes away the number at the left end as well',
      js: `
function sumRanges(nums, questions) {
  const totals = [];
  let total = 0;
  for (const x of nums) totals.push(total += x);
  return questions.map(([from, to]) => totals[to] - totals[from]);
}
`,
    },
    {
      name: 'Has no total for ranges that begin at place 0',
      js: `
function sumRanges(nums, questions) {
  const totals = [];
  let total = 0;
  for (const x of nums) totals.push(total += x);
  return questions.map(([from, to]) => totals[to] - totals[from - 1]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the right end', text: 'The range contains place `to`, so the larger total must contain it too. That is `totals[to + 1]`, the sum of the first `to + 1` numbers.', wrong: 'Leaves out the number at the right end', shows: { nums: [1, 10, 100], questions: [[0, 1]] } },
    { title: 'Losing the left end', text: 'If a total already contains the number at its own place, subtracting `totals[from]` removes the first number of the range.', wrong: 'Takes away the number at the left end as well', shows: { nums: [1, 10, 100], questions: [[0, 2]] } },
    { title: 'Having no total before the first number', text: 'With `totals[from - 1]` a range from place 0 asks for place −1. A 0 at the front of the totals makes every range the same case.', wrong: 'Has no total for ranges that begin at place 0', shows: { nums: [5, 1], questions: [[0, 0]] } },
    { title: 'Changing the list afterwards', text: 'Each total contains all numbers before it. If one number changes, all totals behind it are wrong and have to be worked out again.' },
  ],
  questions: [
    { q: 'What are prefix sums?', a: 'The sums of the first 0, 1, 2 … numbers of a list. A prefix is a beginning. With these sums every range of the list is the difference of two beginnings.' },
    { q: 'When does the preparation pay off?', a: 'Almost at once. Preparing costs about as much as one question over the whole list. From the second long question on you are ahead.' },
    { q: 'What if numbers change between the questions?', a: 'Then one change would touch up to n totals. A Fenwick tree or a segment tree keeps totals for pieces of different size, and both a change and a question take about log n steps.' },
    { q: 'Does this work for other things than sums?', a: 'It works when a beginning can be taken away again: counts, sums, XOR. The smallest number of a range does not work this way, because you cannot take a minimum back out.' },
    { q: 'Can the same be done for a grid?', a: 'Yes. Prepare the sum of the rectangle from the top left corner to each cell. A smaller rectangle is then put together from four of these sums, two added and two taken away.' },
  ],
  related: ['count-stretches-with-given-sum', 'product-of-all-other-numbers', 'largest-sum-of-a-stretch'],
}
