const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const outside = (lo, hi, n) => [...range(0, lo), ...range(hi + 1, n)]
const listed = (xs) => (xs.length > 5 ? `${xs.slice(0, 5).join(', ')} and so on` : xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// Questions above, answers below. What is not known yet stays empty
const sheet = (asked, answers, tone) => ({ rows: [asked, asked.map((_, i) => answers[i] ?? '')], left: ['asked', 'answer'], tone })

export default {
  rank: 240,
  title: 'How many are smaller, asked many times',
  also: ['count of smaller elements', 'rank of a value', 'lower bound for many queries', 'answering queries on an unsorted list'],
  level: 'easy',
  sections: ['search-trees', 'offline-methods'],
  tags: ['binary search', 'sorting', 'offline queries', 'two pointers'],
  topics: ['searching', 'sorting'],
  about: 'A list in no order, and many numbers. For each of them, say how many entries of the list are smaller.',

  task: [
    'After a fun run, `times` holds the time of each runner in seconds. The runners started one by one, so the list is in no order, and a time may occur several times.',
    'At the information desk people ask: “With this time, how many runners would have been faster than me?” `asked` holds the times they name. Return a list with the answer to each question, in the order in which they were asked. Somebody with exactly the same time was not faster.',
  ],
  call: {
    name: 'howManyFaster',
    takes: {
      times: { type: 'int[]', label: 'Times of the runners', min: 0, max: 1000000, least: 0, upTo: 100000, most: 9 },
      asked: { type: 'int[]', label: 'Times that are asked for', min: 0, max: 1000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { times: [52, 47, 61, 47, 58, 70, 44], asked: [58, 47, 80, 40] }, out: [4, 1, 7, 0], why: 'Faster than 58 were 52, 47, 47 and 44. Faster than 47 was only the 44. All seven were faster than 80, and nobody was faster than 40.' },
    { in: { times: [35, 35, 35, 35], asked: [35, 36] }, out: [0, 4], why: 'An equal time does not count as faster. One second later all four are ahead.' },
    { in: { times: [100, 9, 20], asked: [10, 99] }, out: [1, 2], why: 'Only 9 is smaller than 10. Smaller than 99 are 9 and 20.' },
  ],
  limits: [
    { is: '0 to 100,000 runners and 1 to 100,000 questions', so: 'Comparing every question with every runner takes 10 billion steps. Sorted once, each question needs about 17.' },
    { is: 'Times from 0 to 1,000,000 seconds', so: 'Both ends may be asked for. Nobody is faster than 0, and the answer may be the number of all runners.' },
  ],
  hints: [
    'For a single question you go through all times once. What could you prepare if you knew that thousands of questions will follow?',
    'If the times were sorted, where would all the faster ones stand? What does the place of the first one that is not faster tell you?',
    'You need not find the time itself, it may not be there. You need the first place whose time is not smaller. In front of it, all are smaller.',
  ],
  asks: {
    views: { times: { type: 'row', label: 'times' }, sheet: { type: 'grid', look: 'table', label: 'questions and answers' } },
    *steps({ times, asked }) {
      const draw = (say, tone, answers, sheetTone = {}) => ({ say, times: { cells: times, tone }, sheet: sheet(asked, answers, sheetTone) })
      yield draw('Seven runners with their times in seconds, in no order. Four people ask a question.', {}, [])
      yield draw('58 is asked. 52, 47, 47 and 44 are smaller, so four runners were faster.', { good: [0, 1, 3, 6] }, [4], { now: [[0, 0]], good: [[1, 0]] })
      yield draw('47 is asked. Two runners have the same time. They were not faster and do not count.', { bad: [1, 3], good: [6] }, [4, 1], { now: [[0, 1]], good: [[1, 1]] })
      yield draw('80 and 40 are not in the list. That does no harm: seven runners were faster than 80, none than 40.', {}, [4, 1, 7, 0], { now: [[0, 2], [0, 3]], good: [[1, 2], [1, 3]] })
      yield draw('Return the answers in the order of the questions: 4, 1, 7, 0.', {}, [4, 1, 7, 0], { good: range(0, 4).map((i) => [1, i]) })
    },
  },
  hidden: [
    { name: 'No runners', in: { times: [], asked: [5, 0] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One runner, asked before, at and after', in: { times: [8], asked: [7, 8, 9] }, breaks: 'Code that counts equal times as faster.', catches: ['Counts equal times as faster'] },
    { name: 'All with the same time', in: { times: [6, 6, 6, 6, 6], asked: [6, 5, 7] }, breaks: 'Code that takes any place at which the time stands.', catches: ['Counts equal times as faster', 'Takes any place at which the time stands'] },
    { name: 'The same question twice', in: { times: [4, 1, 9, 3], asked: [4, 4] }, breaks: 'Code that counts equal times as faster.', catches: ['Counts equal times as faster'] },
    { name: 'Sorted from slow to fast', in: { times: [90, 70, 50, 30, 10], asked: [50, 20, 95] }, breaks: 'Code that gives the answers in the order of the sorted questions.', catches: ['Counts equal times as faster', 'Halves a list that is not sorted', 'Gives the answers in the order of the sorted questions'] },
    { name: 'Questions from large to small', in: { times: [5, 12, 7, 12, 3], asked: [13, 12, 7, 3, 1] }, breaks: 'Code that halves a list that is not sorted.', catches: ['Counts equal times as faster', 'Halves a list that is not sorted', 'Gives the answers in the order of the sorted questions'] },
    { name: 'Between two equal groups', in: { times: [2, 8, 2, 8, 2, 8], asked: [5, 8, 2] }, breaks: 'Code that takes any place at which the time stands, or that gives the answers in the order of the sorted questions.', catches: ['Counts equal times as faster', 'Halves a list that is not sorted', 'Takes any place at which the time stands', 'Gives the answers in the order of the sorted questions'] },
    { name: 'Smallest and largest time', in: { times: [1000000, 0, 500], asked: [0, 1000000] }, breaks: 'Code that halves a list that is not sorted, or that counts equal times as faster.', catches: ['Counts equal times as faster', 'Halves a list that is not sorted'] },
    { name: 'A single question', in: { times: [5, 3, 8], asked: [8] }, breaks: 'Code that counts equal times too: only 5 and 3 are smaller than 8.', catches: ['Counts equal times as faster'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Count anew for each question” runs out of time here in some languages.', catches: ['count-each-time: js, python, java', 'Counts equal times as faster', 'Halves a list that is not sorted', 'Takes any place at which the time stands', 'Gives the answers in the order of the sorted questions'], near: ['count-each-time: cpp'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Count anew for each question” runs out of time here in some languages.', catches: ['count-each-time: js, python, java', 'Counts equal times as faster', 'Halves a list that is not sorted', 'Gives the answers in the order of the sorted questions'], near: ['count-each-time: cpp'] },
  ],
  random(r, n) {
    const top = n ? 1000000 : 15
    return { times: r.ints(n ?? r.int(0, 9), 0, top), asked: r.ints(n ?? r.int(1, 5), 0, top) }
  },
  worst: (n) => ({ times: range(0, n).map((i) => 2 * (n - i)), asked: range(0, n).map((i) => (7919 * i) % (2 * n + 1)) }),

  approaches: [
    {
      id: 'count-each-time',
      name: 'Count anew for each question',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n is the number of runners, q the number of questions. Every question goes through the whole list. The answers themselves are not counted as memory.',
      idea: ['For each question go through all times and count those that are smaller. Then forget everything and take the next question.'],
      right: 'Each runner is compared with the time that was asked for, exactly once per question. Smaller ones are counted, equal and larger ones are not, and that is just how the question is put.',
      use: 'For a handful of questions. Up to about log n of them this is even less work than sorting first.',
      views: { times: { type: 'row', label: 'times' }, sheet: { type: 'grid', look: 'table', label: 'questions and answers' } },
      *steps({ times, asked }) {
        const answers = []
        yield { at: 'begin', say: `${asked.length === 1 ? '1 question' : `${asked.length} questions`} and ${times.length === 1 ? '1 runner' : `${times.length} runners`}. Take one question after the other.`, vars: {}, times: { cells: times }, sheet: sheet(asked, answers, {}) }
        for (const [i, time] of asked.entries()) {
          const less = range(0, times.length).filter((j) => times[j] < time)
          answers.push(less.length)
          yield { at: !times.length ? 'write' : less.length ? ['look', 'smaller', 'write'] : ['look', 'write'], say: `${time} is asked. ${times.length ? `Compare it with every time: ${!less.length ? 'none is smaller' : less.length === times.length && less.length > 1 ? 'all are smaller' : `${listed(less.map((j) => times[j]))} ${less.length === 1 ? 'is' : 'are'} smaller`}` : 'There is no time to compare it with'}. The answer is ${less.length}.`, vars: { time, count: less.length }, times: { cells: times, tone: { good: less, gone: range(0, times.length).filter((j) => times[j] >= time) } }, sheet: sheet(asked, answers, { now: [[0, i]], good: [[1, i]] }) }
        }
        yield { at: 'done', say: 'All questions are answered. Nothing was kept from one to the next, so every time was read again and again.', vars: {}, times: { cells: times }, sheet: sheet(asked, answers, { good: asked.map((_, i) => [1, i]) }) }
        return answers
      },
      code: {
        python: `
def how_many_faster(times, asked):
    answers = []                              #@ begin
    for time in asked:
        count = 0
        for other in times:
            if other < time:                  #@ look
                count += 1                    #@ smaller
        answers.append(count)                 #@ write
    return answers                            #@ done
`,
        js: `
function howManyFaster(times, asked) {
  const answers = [];                         //@ begin
  for (const time of asked) {
    let count = 0;
    for (const other of times) {
      if (other < time) count++;              //@ look smaller
    }
    answers.push(count);                      //@ write
  }
  return answers;                             //@ done
}
`,
        java: `
class Solution {
  static int[] howManyFaster(int[] times, int[] asked) {
    int[] answers = new int[asked.length];    //@ begin
    for (int i = 0; i < asked.length; i++) {
      int count = 0;
      for (int other : times) {
        if (other < asked[i]) count++;        //@ look smaller
      }
      answers[i] = count;                     //@ write
    }
    return answers;                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> howManyFaster(const vector<int>& times, const vector<int>& asked) {
  vector<int> answers;                        //@ begin
  for (int time : asked) {
    int count = 0;
    for (int other : times) {
      if (other < time) count++;              //@ look smaller
    }
    answers.push_back(count);                 //@ write
  }
  return answers;                             //@ done
}
`,
      },
    },
    {
      id: 'sort-both',
      name: 'Sort the questions too and walk once',
      time: 'O(n log n + q log q)', space: 'O(n + q)',
      cost: 'Both lists are sorted, runners and questions. After that one walk is enough, in which each runner is passed once and each question is answered once.',
      idea: [
        'Sort the times. Then put the questions into rising order as well, but remember for each one where it came from.',
        'Take the questions in this order and walk through the times. Pass all times that are smaller than the question. The number of times passed is the answer, and you write it where the question came from. For the next question you carry on from the same place.',
      ],
      right: 'When a question is reached, all times passed so far were smaller than an earlier question, which was not larger. So they are smaller than this one too, and nobody has to go back. The walk then passes the remaining smaller ones and stops at the first that is not. Exactly the faster runners are behind you.',
      use: 'When all questions are known beforehand and lie in memory together. It does not work for people who come to the desk one after the other and want to know at once.',
      views: { times: { type: 'row', label: 'times, sorted' }, sheet: { type: 'grid', look: 'table', label: 'questions and answers' } },
      *steps({ times, asked }) {
        const sorted = [...times].sort((a, b) => a - b), n = sorted.length, answers = []
        const order = asked.map((_, i) => i).sort((a, b) => asked[a] - asked[b])
        const draw = (at, say, vars, view, tone) => ({ at, say, vars, times: { cells: sorted, ...view }, sheet: sheet(asked, answers, tone) })
        let passed = 0
        yield draw('sort', `Sort the times${n > 1 ? '' : ', if there is anything to sort'}, and take the questions in rising order: ${order.map((i) => asked[i]).join(', ')}.`, { passed }, { at: { passed }, tone: {} }, {})
        for (const i of order) {
          const from = passed
          while (passed < n && sorted[passed] < asked[i]) passed++
          answers[i] = passed
          yield draw(passed > from ? ['pass', 'write'] : 'write', `${asked[i]} is next. ${passed > from ? `Pass ${listed(sorted.slice(from, passed))}, ${passed < n ? `and stop before ${sorted[passed]}, which is not smaller` : 'and the list is at its end'}. Times passed in all: ${passed}. That is the answer.` : `${passed < n ? `${sorted[passed]} is not smaller, so no further time is passed` : 'All times are behind you already'}. The answer is ${passed}.`}`, { time: asked[i], passed }, { at: { passed }, tone: { kept: range(0, from), good: range(from, passed) } }, { now: [[0, i]], good: [[1, i]] })
        }
        yield draw('done', 'Every answer stands under its own question. So the order of the questions is as it was.', { passed }, { at: { passed }, tone: { kept: range(0, passed) } }, { good: asked.map((_, i) => [1, i]) })
        return answers
      },
      code: {
        python: `
def how_many_faster(times, asked):
    times = sorted(times)                     #@ sort
    order = sorted(range(len(asked)), key=lambda i: asked[i])   #@ sort
    answers = [0] * len(asked)
    passed = 0
    for i in order:
        while passed < len(times) and times[passed] < asked[i]:
            passed += 1                       #@ pass
        answers[i] = passed                   #@ write
    return answers                            #@ done
`,
        js: `
function howManyFaster(times, asked) {
  const sorted = [...times].sort((a, b) => a - b);   //@ sort
  const order = asked.map((_, i) => i).sort((a, b) => asked[a] - asked[b]);   //@ sort
  const answers = Array(asked.length).fill(0);
  let passed = 0;
  for (const i of order) {
    while (passed < sorted.length && sorted[passed] < asked[i]) {
      passed++;                               //@ pass
    }
    answers[i] = passed;                      //@ write
  }
  return answers;                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] howManyFaster(int[] times, int[] asked) {
    int[] sorted = times.clone();
    Arrays.sort(sorted);                      //@ sort
    Integer[] order = new Integer[asked.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> Integer.compare(asked[a], asked[b]));   //@ sort
    int[] answers = new int[asked.length];
    int passed = 0;
    for (int i : order) {
      while (passed < sorted.length && sorted[passed] < asked[i]) {
        passed++;                             //@ pass
      }
      answers[i] = passed;                    //@ write
    }
    return answers;                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> howManyFaster(vector<int> times, const vector<int>& asked) {
  sort(times.begin(), times.end());           //@ sort
  vector<int> order(asked.size()), answers(asked.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) { return asked[a] < asked[b]; });   //@ sort
  int passed = 0;
  for (int i : order) {
    while (passed < (int)times.size() && times[passed] < asked[i]) {
      passed++;                               //@ pass
    }
    answers[i] = passed;                      //@ write
  }
  return answers;                             //@ done
}
`,
      },
    },
    {
      id: 'sort-once',
      name: 'Sort once, then halve for each question',
      time: 'O((n + q) log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps and is done once. Then each of the q questions takes about log n looks, at most 17 for 100,000 runners.',
      idea: [
        'Sort the times. All faster runners now stand at the front, and their number is the place of the first one who was not faster.',
        'Find this place by halving. `lo` is the first place that is still possible and `hi` the last one. Look at the middle. If the time there is smaller, the place comes after it, so `lo` moves behind the middle. If not, it is this one or an earlier one, so `hi` moves to the middle.',
      ],
      right: 'In the sorted list the question “is this time smaller?” is answered yes up to some place and no from there on. Halving finds the first no, whether the time that was asked for is in the list or not. Places are counted from 0, so exactly as many runners stand before it as its number says. Equal times count as no, and that keeps them out.',
      use: 'When many questions come for a list that does not change. Each one is answered at once, without waiting for the others.',
      views: { times: { type: 'row', label: 'times, sorted' }, sheet: { type: 'grid', look: 'table', label: 'questions and answers' } },
      *steps({ times, asked }) {
        const sorted = [...times].sort((a, b) => a - b), n = sorted.length, answers = []
        const draw = (at, say, vars, view, tone) => ({ at, say, vars, times: { cells: sorted, ...view }, sheet: sheet(asked, answers, tone) })
        yield draw('sort', n ? 'Sort the times, once for all questions. Then the answer is the place of the first time that is not smaller: all in front of it are faster.' : 'There are no times to sort. Every answer will be 0.', {}, {}, {})
        for (const [i, time] of asked.entries()) {
          let lo = 0, hi = n
          if (!i && n) yield draw('range', `Look for the first time that is not smaller than ${time}. It can stand at any place from lo = 0 to hi = ${n}, which is one behind the last. Look at the middle.`, { time, lo, hi }, { at: { lo, hi } }, { now: [[0, i]] })
          while (lo < hi) {
            const middle = (lo + hi) >> 1, x = sorted[middle], less = x < time, was = { lo, middle, hi }
            if (less) lo = middle + 1; else hi = middle
            yield draw(less ? 'right' : 'left', `${time} is asked. ${x} in the middle is ${less ? `smaller, and so are all before it: lo moves to ${lo}` : `${x === time ? 'equal, so' : ''}${x === time ? ' not smaller' : 'larger'}, and nothing from here on is smaller: hi moves to ${hi}`}.`, { time, lo, hi, middle }, { at: { lo, middle, hi }, tone: { gone: outside(was.lo, was.hi - 1, n), now: [middle], [less ? 'kept' : 'bad']: less ? range(was.lo, middle) : range(middle + 1, was.hi) } }, { now: [[0, i]] })
          }
          answers.push(lo)
          yield draw('write', `lo and hi meet at place ${lo}: ${lo === 0 ? 'no time is' : lo === 1 ? 'only the one before it is' : `the ${lo} times before it are`} smaller than ${time}. The answer is ${lo}.`, { time, lo, hi }, { at: { lo, hi }, tone: { good: range(0, lo) } }, { now: [[0, i]], good: [[1, i]] })
        }
        yield draw('done', `All questions are answered. The list was sorted only once.`, {}, { tone: {} }, { good: asked.map((_, i) => [1, i]) })
        return answers
      },
      code: {
        python: `
def how_many_faster(times, asked):
    times = sorted(times)                     #@ sort
    answers = []
    for time in asked:
        lo, hi = 0, len(times)                #@ range
        while lo < hi:
            middle = (lo + hi) // 2
            if times[middle] < time:
                lo = middle + 1               #@ right
            else:
                hi = middle                   #@ left
        answers.append(lo)                    #@ write
    return answers                            #@ done
`,
        js: `
function howManyFaster(times, asked) {
  const sorted = [...times].sort((a, b) => a - b);   //@ sort
  const answers = [];
  for (const time of asked) {
    let lo = 0, hi = sorted.length;           //@ range
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (sorted[middle] < time) lo = middle + 1;   //@ right
      else hi = middle;                       //@ left
    }
    answers.push(lo);                         //@ write
  }
  return answers;                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] howManyFaster(int[] times, int[] asked) {
    int[] sorted = times.clone();
    Arrays.sort(sorted);                      //@ sort
    int[] answers = new int[asked.length];
    for (int i = 0; i < asked.length; i++) {
      int lo = 0, hi = sorted.length;         //@ range
      while (lo < hi) {
        int middle = (lo + hi) / 2;
        if (sorted[middle] < asked[i]) lo = middle + 1;   //@ right
        else hi = middle;                     //@ left
      }
      answers[i] = lo;                        //@ write
    }
    return answers;                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> howManyFaster(vector<int> times, const vector<int>& asked) {
  sort(times.begin(), times.end());           //@ sort
  vector<int> answers;
  for (int time : asked) {
    int lo = 0, hi = times.size();            //@ range
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (times[middle] < time) lo = middle + 1;   //@ right
      else hi = middle;                       //@ left
    }
    answers.push_back(lo);                    //@ write
  }
  return answers;                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts equal times as faster',
      js: `
function howManyFaster(times, asked) {
  const sorted = [...times].sort((a, b) => a - b);
  return asked.map((time) => {
    let lo = 0, hi = sorted.length;
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (sorted[middle] <= time) lo = middle + 1; else hi = middle;
    }
    return lo;
  });
}
`,
    },
    {
      name: 'Halves a list that is not sorted',
      js: `
function howManyFaster(times, asked) {
  return asked.map((time) => {
    let lo = 0, hi = times.length;
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (times[middle] < time) lo = middle + 1; else hi = middle;
    }
    return lo;
  });
}
`,
    },
    {
      name: 'Takes any place at which the time stands',
      js: `
function howManyFaster(times, asked) {
  const sorted = [...times].sort((a, b) => a - b);
  return asked.map((time) => {
    let lo = 0, hi = sorted.length - 1;
    while (lo <= hi) {
      const middle = (lo + hi) >> 1;
      if (sorted[middle] === time) return middle;
      if (sorted[middle] < time) lo = middle + 1; else hi = middle - 1;
    }
    return lo;
  });
}
`,
    },
    {
      name: 'Gives the answers in the order of the sorted questions',
      js: `
function howManyFaster(times, asked) {
  const sorted = [...times].sort((a, b) => a - b);
  let passed = 0;
  return [...asked].sort((a, b) => a - b).map((time) => {
    while (passed < sorted.length && sorted[passed] < time) passed++;
    return passed;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting equal times', text: 'With `<=` in the test the search ends behind the last equal time, not before the first. That answers another question: how many were at least as fast?', wrong: 'Counts equal times as faster', shows: { times: [30, 40], asked: [40] } },
    { title: 'Stopping at a hit', text: 'When several runners have the same time, halving can meet any of them. Only the first of them has nothing but faster ones in front of it. So go on searching on the left after a hit.', wrong: 'Takes any place at which the time stands', shows: { times: [5, 5, 5], asked: [5] } },
    { title: 'Forgetting to sort', text: 'In a list without order a time in the middle says nothing about the times to its left and right. The search ends somewhere, without any sign that the answer is wrong.', wrong: 'Halves a list that is not sorted', shows: { times: [9, 1, 5], asked: [6] } },
    { title: 'Losing the order of the questions', text: 'Sorting the questions is allowed, but everybody wants their own answer. Keep the place of each question and write the answer there.', wrong: 'Gives the answers in the order of the sorted questions', shows: { times: [3, 6], asked: [7, 4] } },
    { title: 'Sorting numbers as text in JavaScript', text: 'Without a comparison, `sort()` puts 100 before 9, because it compares letter by letter. For numbers it needs `(a, b) => a - b`.' },
  ],
  questions: [
    { q: 'Is there a ready function for the search?', a: 'Python has `bisect_left`, C++ has `lower_bound`. Both give the first place that is not smaller. In Java `Arrays.binarySearch` may stop at any of several equal numbers, so it is not enough when times repeat.' },
    { q: 'From how many questions on does sorting pay off?', a: 'Roughly from log n on, about 17 for 100,000 runners. Below that, counting for each question touches fewer numbers than sorting does.' },
    { q: 'What if the times are small numbers?', a: 'Then you can do without halving. Count how often each time occurs, and add the counts up from the left. The sum before a time is the answer, in one step per question.' },
    { q: 'How do I find out how many are larger?', a: 'Find the first place whose time is larger, with `<=` in the test. All runners from there on are slower, so subtract the place from the number of runners.' },
    { q: 'What if runners are added between the questions?', a: 'Inserting into a sorted list moves up to n entries each time. A balanced search tree that knows the size of its parts, or a Fenwick tree over the times, does both in log n steps.' },
  ],
  related: ['first-and-last-place-of-a-value', 'where-would-it-be-inserted', 'sum-of-a-range-many-questions'],
}
