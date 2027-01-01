const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const square = (x) => (x < 0 ? `(${x})² = ${x * x}` : `${x}² = ${x * x}`)

export default {
  rank: 197,
  title: 'Squares of a sorted list in order',
  also: ['squares of a sorted array', 'sorted squares'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['two pointers', 'sorting'],
  topics: ['arrays', 'sorting'],
  about: 'Square every number of a rising list, negative ones too, and give the squares back in rising order.',

  task: [
    'A saw cuts boards, and none of them is exactly right. The list `errors` says for each board by how many tenths of a millimetre it is too long. A board that is too short has a negative number. The list is in rising order, and numbers may repeat.',
    'The penalty for a board is the square of its error. Return the penalties of all boards in rising order, one for each board, also when some are equal.',
  ],
  call: {
    name: 'penalties',
    takes: { errors: { type: 'int[]', label: 'Errors', min: -10000, max: 10000, least: 1, upTo: 100000, most: 9 } },
    gives: 'int[]',
    valid: ({ errors }) => (errors.some((x, i) => i > 0 && x < errors[i - 1]) ? 'Errors: the numbers have to be in rising order.' : undefined),
  },
  examples: [
    { in: { errors: [-7, -4, -1, 2, 4, 5] }, out: [1, 4, 16, 16, 25, 49], why: 'The smallest penalty comes from -1, in the middle of the list. 4 and -4 both give 16, and both are listed.' },
    { in: { errors: [-5, -2, -1] }, out: [1, 4, 25], why: 'With negative numbers only, the order turns around: -5 is the smallest error and has the largest square.' },
    { in: { errors: [0, 3, 10] }, out: [0, 9, 100], why: 'Without negative numbers the squares are in order from the start.' },
  ],
  limits: [
    { is: '1 to 100,000 boards', so: 'Sorting the squares anew can take about 17 rounds over the list. One round is enough if you use that the errors are sorted.' },
    { is: 'Each error between -10,000 and 10,000', so: 'The largest square is 100,000,000 and fits into a 32-bit number.' },
  ],
  hints: [
    'Square the numbers of a small list that has negative ones in it, and look at the result. Where do the large squares stand, where the small ones?',
    'Only two numbers can have the largest square. Which two?',
    'Compare the two ends of the list without their signs. Write the larger square at the very end of the answer, take that number out of play and ask again.',
  ],
  asks: {
    views: { errors: { type: 'row', label: 'errors' }, answer: { type: 'row', label: 'penalties', index: false } },
    *steps({ errors }) {
      const draw = (say, tone = {}, cells = [], marks = {}) => ({ say, errors: { cells: errors, tone }, answer: { cells, tone: marks } })
      const squares = errors.map((x) => x * x)
      yield draw('Six boards, and by how much each one is too long. The -7 at the front is too short by 7. The list is in rising order.')
      yield draw('The penalty is the square, so the sign does not matter any more. -7 costs 49, and 5 costs only 25.', { pair: [0, 5] }, squares, { pair: [0, 5] })
      yield draw('These are the right numbers, but in the wrong order: 49 stands in front of 16.', {}, squares, { bad: [0, 1] })
      yield draw('In rising order they are the answer. The 16 is there twice, because two boards cost that much.', { pair: [1, 4] }, inOrder(squares), { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'One board', in: { errors: [-3] } },
    { name: 'All exactly right', in: { errors: [0, 0, 0] } },
    { name: 'Same size, both signs', in: { errors: [-6, -6, 6, 6] } },
    { name: 'Only one negative', in: { errors: [-8, 1, 2, 3] } },
    { name: 'Only one positive', in: { errors: [-3, -2, -1, 9] } },
    { name: 'One, two and three digits', in: { errors: [-11, -10, -9, 2, 3] } },
    { name: 'Largest values', in: { errors: [-10000, -9999, 1, 10000] } },
    { name: 'Equal negatives', in: { errors: [-4, -4, -1] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => { const far = n > 9 ? 10000 : r.pick([4, 9, 15]), low = r.pick([-far, -far, -far, -1, -far - 5]), high = low < -far ? -1 : far; return { errors: inOrder(r.ints(n, Math.max(low, -10000), high)) } },
  worst: (n) => ({ errors: range(0, n).map((i) => Math.round(-10000 + (20000 * i) / Math.max(1, n - 1))) }),

  approaches: [
    {
      id: 'square-and-sort',
      name: 'Square everything, then sort',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Squaring takes n steps, sorting up to n log n. The code makes no use of the order the list came in, only the sort of some languages notices it.',
      idea: ['Square each number and write the result into a new list. The signs are gone then.', 'As the squares are out of order now, sort them.'],
      right: 'The answer is meant to hold exactly the squares of all numbers, in rising order. The first step makes these squares, one for each number, and the second puts them into order without adding or losing any.',
      use: 'Short, and quick enough most of the time. Also the only way of the three if the list was not sorted.',
      views: { errors: { type: 'row', label: 'errors' }, squares: { type: 'row', label: 'squares' } },
      *steps({ errors }) {
        const squares = []
        for (const [i, x] of errors.entries()) {
          squares.push(x * x)
          yield { at: 'square', say: `${square(x)}. Write it into the new list.`, vars: { i }, errors: { cells: errors, at: { i }, tone: { now: [i], gone: range(0, i) } }, squares: { cells: squares, tone: { now: [i] } } }
        }
        const out = squares.findIndex((x, i) => i > 0 && x < squares[i - 1])
        yield { at: 'square', say: out < 0 ? 'All numbers are squared, and by chance the squares are in order already.' : `All numbers are squared. But ${squares[out]} stands behind ${squares[out - 1]}, so they are not in order.`, vars: {}, errors: { cells: errors }, squares: { cells: squares, tone: out < 0 ? {} : { bad: [out - 1, out] } } }
        squares.sort((a, b) => a - b)
        yield { at: 'sort', say: 'Sort the squares from small to large. That is the answer.', vars: {}, errors: { cells: errors }, squares: { cells: squares, tone: { good: range(0, squares.length) } } }
        return squares
      },
      code: {
        python: `
def penalties(errors):
    squares = [error * error for error in errors]    #@ square
    squares.sort()                                   #@ sort
    return squares
`,
        js: `
function penalties(errors) {
  const squares = errors.map((error) => error * error);   //@ square
  squares.sort((a, b) => a - b);                          //@ sort
  return squares;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] penalties(int[] errors) {
    int[] squares = new int[errors.length];
    for (int i = 0; i < errors.length; i++) {
      squares[i] = errors[i] * errors[i];                 //@ square
    }
    Arrays.sort(squares);                                 //@ sort
    return squares;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> penalties(const vector<int>& errors) {
  vector<int> squares;
  for (int error : errors) {
    squares.push_back(error * error);                     //@ square
  }
  sort(squares.begin(), squares.end());                   //@ sort
  return squares;
}
`,
      },
    },
    {
      id: 'from-the-middle',
      name: 'Start where the signs change, go outwards',
      time: 'O(n)', space: 'O(n)',
      cost: 'Finding the first number that is not negative takes up to n steps, and then each number is taken once. The answer is the only new list.',
      idea: ['The small squares belong to the numbers around 0. Find the first number that is not negative. From there one finger goes to the right, the other one starts beside it and goes to the left.', 'Both see their squares in rising order. So compare the two, write down the smaller one and move that finger. When one side is used up, the rest of the other follows.'],
      right: 'To the right of the change the squares get larger with the numbers, to the left of it they get larger as the numbers fall. So each finger always holds the smallest square that is left on its side, and the smaller of the two is the smallest of all that are left.',
      use: 'When you want the squares one by one from the small end, for example only the first ten. Otherwise the next way needs fewer special cases.',
      views: { errors: { type: 'row', label: 'errors' }, answer: { type: 'row', label: 'answer' } },
      *steps({ errors }) {
        const n = errors.length, answer = []
        let right = 0
        while (right < n && errors[right] < 0) right++
        let left = right - 1
        const used = () => range(left + 1, right)
        yield { at: 'change', say: right === n ? 'There is no number from 0 upwards. Only the left finger has something to do.' : right ? `${errors[right]} is the first number that is not negative. Near it the squares are smallest. The fingers begin there and at ${errors[left]}, right before it.` : 'No number is negative, so there is nothing for the left finger.', vars: { left, right }, errors: { cells: errors, at: { left: left < 0 ? null : left, right } }, answer: { cells: answer } }
        while (left >= 0 || right < n) {
          const takeLeft = right === n || (left >= 0 && -errors[left] <= errors[right])
          const both = left >= 0 && right < n, x = takeLeft ? errors[left] : errors[right], other = takeLeft ? errors[right] : errors[left], spot = takeLeft ? left : right
          answer.push(x * x)
          if (takeLeft) left--
          else right++
          yield {
            at: takeLeft ? 'left' : 'right',
            say: both ? `${Math.abs(x) === Math.abs(other) ? `${x} and ${other} are equally far from 0. Take` : `${x} is closer to 0 than ${other}, so take`} ${square(x)}${takeLeft ? ' and go left' : ' and go right'}.` : `Only the ${takeLeft ? 'left' : 'right'} side is left. Take ${square(x)}.`,
            vars: { left, right },
            errors: { cells: errors, at: { left: left < 0 ? null : left, right }, tone: { gone: used().filter((i) => i !== spot), good: [spot] } },
            answer: { cells: answer, tone: { good: [answer.length - 1] } },
          }
        }
        yield { at: 'end', say: 'Both sides are used up. The answer is complete and in order.', vars: {}, errors: { cells: errors, tone: { gone: range(0, n) } }, answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def penalties(errors):
    n, right = len(errors), 0
    while right < n and errors[right] < 0:           #@ change
        right += 1                                   #@ change
    left = right - 1                                 #@ change
    answer = []
    while left >= 0 or right < n:
        if right == n or (left >= 0 and -errors[left] <= errors[right]):
            answer.append(errors[left] ** 2)         #@ left
            left -= 1                                #@ left
        else:
            answer.append(errors[right] ** 2)        #@ right
            right += 1                               #@ right
    return answer                                    #@ end
`,
        js: `
function penalties(errors) {
  const n = errors.length, answer = [];
  let right = 0;
  while (right < n && errors[right] < 0) right++;    //@ change
  let left = right - 1;                              //@ change
  while (left >= 0 || right < n) {
    if (right === n || (left >= 0 && -errors[left] <= errors[right])) {
      answer.push(errors[left] ** 2);                //@ left
      left--;                                        //@ left
    } else {
      answer.push(errors[right] ** 2);               //@ right
      right++;                                       //@ right
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] penalties(int[] errors) {
    int n = errors.length, right = 0;
    while (right < n && errors[right] < 0) right++;  //@ change
    int left = right - 1;                            //@ change
    int[] answer = new int[n];
    for (int i = 0; i < n; i++) {
      if (right == n || (left >= 0 && -errors[left] <= errors[right])) {
        answer[i] = errors[left] * errors[left];     //@ left
        left--;                                      //@ left
      } else {
        answer[i] = errors[right] * errors[right];   //@ right
        right++;                                     //@ right
      }
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> penalties(const vector<int>& errors) {
  int n = errors.size(), right = 0;
  while (right < n && errors[right] < 0) right++;    //@ change
  int left = right - 1;                              //@ change
  vector<int> answer;
  while (left >= 0 || right < n) {
    if (right == n || (left >= 0 && -errors[left] <= errors[right])) {
      answer.push_back(errors[left] * errors[left]);    //@ left
      left--;                                        //@ left
    } else {
      answer.push_back(errors[right] * errors[right]);  //@ right
      right++;                                       //@ right
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'larger-end-first',
      name: 'Take the larger end, fill from the back',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each step compares two numbers and writes one square, n steps in all. The answer is the only new list.',
      idea: ['The largest square can only come from one of the two ends: from the most negative number or from the largest positive one. So put a finger on each end.', 'Compare the two numbers without their signs. The larger one fills the last free place of the answer, and its finger moves inwards. Go on until the answer is full.'],
      right: 'Between the fingers no number is further from 0 than both ends, because the list is sorted. So the larger end has the largest square of all numbers that are left, and the last free place is the one where it belongs. After that the same holds for the shorter list. With equal sizes either end may go first.',
      use: 'The usual choice. No search for the change of sign, no rest to copy, and lists with one kind of sign need no extra rule.',
      views: { errors: { type: 'row', label: 'errors' }, answer: { type: 'row', label: 'answer, filled from the back' } },
      *steps({ errors }) {
        const n = errors.length, answer = Array(n).fill(null)
        let lo = 0, hi = n - 1
        yield { at: 'begin', say: `Far from 0 means a large square, and the numbers furthest from 0 stand at the ends. So put a finger on each end, and fill the answer from the back.`, vars: { lo, hi }, errors: { cells: errors, at: { lo, hi } }, answer: { cells: answer } }
        for (let place = n - 1; place >= 0; place--) {
          const a = errors[lo], b = errors[hi], left = Math.abs(a) > Math.abs(b), x = left ? a : b, spot = left ? lo : hi, vars = { lo, hi, place }
          answer[place] = x * x
          yield {
            at: left ? 'left' : 'right',
            say: lo === hi ? `Only ${x} is left. ${square(x)} goes to place ${place}.` : `${left ? `${a} is further from 0 than ${b}` : Math.abs(a) === Math.abs(b) ? `${a} and ${b} are equally far from 0. Take the right one` : `${b} is further from 0 than ${a}`}, so ${square(x)} goes to place ${place}.`,
            vars,
            errors: { cells: errors, at: { lo, hi }, tone: { gone: [...range(0, lo), ...range(hi + 1, n)], pair: lo === hi ? [] : [left ? hi : lo], good: [spot] } },
            answer: { cells: answer, tone: { good: [place], kept: range(place + 1, n) } },
          }
          if (left) lo++
          else hi--
        }
        yield { at: 'end', say: 'The front place is filled as well. The answer is in rising order.', vars: {}, errors: { cells: errors, tone: { gone: range(0, n) } }, answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def penalties(errors):
    lo, hi = 0, len(errors) - 1                      #@ begin
    answer = [0] * len(errors)                       #@ begin
    for place in range(len(errors) - 1, -1, -1):
        if abs(errors[lo]) > abs(errors[hi]):
            answer[place] = errors[lo] ** 2          #@ left
            lo += 1                                  #@ left
        else:
            answer[place] = errors[hi] ** 2          #@ right
            hi -= 1                                  #@ right
    return answer                                    #@ end
`,
        js: `
function penalties(errors) {
  const answer = Array(errors.length);               //@ begin
  let lo = 0, hi = errors.length - 1;                //@ begin
  for (let place = errors.length - 1; place >= 0; place--) {
    if (Math.abs(errors[lo]) > Math.abs(errors[hi])) {
      answer[place] = errors[lo] ** 2;               //@ left
      lo++;                                          //@ left
    } else {
      answer[place] = errors[hi] ** 2;               //@ right
      hi--;                                          //@ right
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] penalties(int[] errors) {
    int[] answer = new int[errors.length];           //@ begin
    int lo = 0, hi = errors.length - 1;              //@ begin
    for (int place = errors.length - 1; place >= 0; place--) {
      if (Math.abs(errors[lo]) > Math.abs(errors[hi])) {
        answer[place] = errors[lo] * errors[lo];     //@ left
        lo++;                                        //@ left
      } else {
        answer[place] = errors[hi] * errors[hi];     //@ right
        hi--;                                        //@ right
      }
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> penalties(const vector<int>& errors) {
  vector<int> answer(errors.size());                 //@ begin
  int lo = 0, hi = (int)errors.size() - 1;           //@ begin
  for (int place = hi; place >= 0; place--) {
    if (abs(errors[lo]) > abs(errors[hi])) {
      answer[place] = errors[lo] * errors[lo];       //@ left
      lo++;                                          //@ left
    } else {
      answer[place] = errors[hi] * errors[hi];       //@ right
      hi--;                                          //@ right
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Squares the numbers and leaves them in their old order',
      js: `
function penalties(errors) {
  return errors.map((x) => x * x);
}
`,
    },
    {
      name: 'Sorts the squares as if they were words',
      js: `
function penalties(errors) {
  return errors.map((x) => x * x).sort();
}
`,
    },
    {
      name: 'Lists equal squares only once',
      js: `
function penalties(errors) {
  return [...new Set(errors.map((x) => x * x))].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Ends the walk when the two ends meet',
      js: `
function penalties(errors) {
  const answer = Array(errors.length).fill(0);
  let lo = 0, hi = errors.length - 1, place = hi;
  while (lo < hi) {
    if (Math.abs(errors[lo]) > Math.abs(errors[hi])) answer[place--] = errors[lo++] ** 2;
    else answer[place--] = errors[hi--] ** 2;
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the old order', text: 'The numbers rise, but their squares first fall and then rise, as soon as there is a negative one. The largest square may even stand at the very front.', wrong: 'Squares the numbers and leaves them in their old order', shows: { errors: [-2, 1] } },
    { title: 'Sorting as text', text: 'In JavaScript `sort()` without a comparison compares letters, and then 100 stands before 9. Hand over `(a, b) => a - b`.', wrong: 'Sorts the squares as if they were words', shows: { errors: [3, 10] } },
    { title: 'Merging equal squares', text: 'Each board has its own penalty. -4 and 4 give 16 twice, so a set is the wrong container for the answer.', wrong: 'Lists equal squares only once', shows: { errors: [-4, 4] } },
    { title: 'Forgetting the last number', text: 'When both fingers stand on the same number, it still has to be written down. Count the places of the answer instead, then the loop ends at the right moment by itself.', wrong: 'Ends the walk when the two ends meet', shows: { errors: [2, 3] } },
    { title: 'Filling from the front', text: 'The ends give the largest squares first. Whoever appends them to a list gets a falling order and has to turn it around at the end.' },
  ],
  questions: [
    { q: 'Why not fill the answer from the front?', a: 'Because the smallest square lies somewhere in the middle and has to be searched for. The largest one is always at one of the ends, so it is there without a search.' },
    { q: 'Can it be done without a second list?', a: 'Hardly in n steps. The place where a square belongs may still hold a number that is needed later. If memory matters more than time, square in place and sort in place.' },
    { q: 'What if the list is not sorted?', a: 'Then the ends say nothing about the numbers between them. Square first and sort the squares afterwards, as in the first solution.' },
    { q: 'Does it work for other functions than the square?', a: 'For each one that falls first and then rises, such as the distance from a given number. But compare the values of the function at both ends, not the numbers without their signs. If it is the other way round, first rising and then falling, the smallest value is at an end, and the answer is filled from the front.' },
  ],
  related: ['pair-sum-in-a-sorted-list', 'two-walls-that-hold-the-most-water', 'merge-sort'],
}
