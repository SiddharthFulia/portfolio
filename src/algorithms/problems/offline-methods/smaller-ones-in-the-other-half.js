const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const inOrder = (list) => list.every((x, i) => i === 0 || list[i - 1] <= x)
const byWeight = (list) => list.sort((a, b) => a - b)

// The walk with one pointer once more, with one slip in it
const slip = ({ move = 'while (i < first.length && first[i] < weight) i++;', note = 'i' }) => `
function lighterOnes(first, second) {
  let i = 0, old = 0;
  return second.map((weight, k) => {
    old = i;
    ${move}
    return ${note};
  });
}
`

export default {
  rank: 29013,
  title: 'Smaller ones in the other half',
  known: ['merge step', 'CDQ divide and conquer'],
  also: ['count smaller elements in another sorted array', 'merge step of counting inversions', 'rank of each element in the other list', 'two pointers on two sorted lists'],
  level: 'easy',
  sections: ['sorting', 'two-pointers'],
  parts: { 'offline-methods': 'grid-compression-cdq' },
  tags: ['two pointers', 'counting', 'divide and conquer'],
  topics: ['sorting', 'divide-conquer', 'arrays'],
  about: 'Two lists are sorted already. For each number of the second list count how many numbers of the first one are smaller, in a single walk.',

  task: [
    'Two farms bring their pumpkins to a contest. Each farm has laid its pumpkins in a row by weight, the lightest first. `first` and `second` list the weights in grams.',
    'Return for each pumpkin of the second farm how many pumpkins of the first farm are **lighter** than it. Pumpkins of the same weight do not count as lighter.',
  ],
  call: {
    name: 'lighterOnes',
    takes: {
      first: { type: 'int[]', label: 'First farm, lightest first', min: 1, max: 1000000, least: 1, upTo: 200000, most: 8 },
      second: { type: 'int[]', label: 'Second farm, lightest first', min: 1, max: 1000000, least: 1, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid({ first, second }) {
      if (!inOrder(first)) return 'First farm: the weights have to go from light to heavy.'
      if (!inOrder(second)) return 'Second farm: the weights have to go from light to heavy.'
    },
  },
  examples: [
    { in: { first: [2, 5, 5, 8, 11], second: [5, 6, 6, 12, 14] }, out: [1, 3, 3, 5, 5], why: 'Only the 2 is lighter than the first 5, since the other two fives weigh the same. Three are lighter than 6, and all five are lighter than 12 and 14.' },
    { in: { first: [7, 9], second: [3, 7, 8] }, out: [0, 0, 1], why: 'Nothing is lighter than 3, and 7 is not lighter than 7.' },
  ],
  limits: [
    { is: '1 to 200,000 pumpkins on each farm', so: 'Counting anew for each one can take 40 billion looks.' },
    { is: 'Weights from 1 to 1,000,000 grams', so: 'Many can weigh the same.' },
  ],
  hints: [
    'You know how many are lighter than the first pumpkin of the second farm. The next one is at least as heavy. Which pumpkins do you have to look at again?',
    'Lay a finger on the first pumpkin that is not lighter. Can it ever have to go back?',
  ],
  asks: {
    views: { first: { type: 'row', bars: true, label: 'first farm, green: lighter' }, second: { type: 'row', bars: true, label: 'second farm' }, answer: { type: 'row', label: 'lighter ones of the first farm' } },
    *steps({ first, second }) {
      const answer = []
      yield { say: 'Both rows go from light to heavy. How many of the first farm are lighter than each pumpkin of the second farm?', first: { cells: first }, second: { cells: second }, answer: { cells: [] } }
      for (const [k, weight] of second.slice(0, 7).entries()) {
        const light = range(0, first.length).filter((i) => first[i] < weight), same = range(0, first.length).filter((i) => first[i] === weight)
        answer.push(light.length)
        yield { say: k && weight === second[k - 1] ? `Another ${weight}. The same pumpkins are lighter, so the answer is ${light.length} again.` : `${light.length === 0 ? 'None is' : light.length === first.length ? `All ${first.length} are` : light.length === 1 ? 'One is' : `${light.length} are`} lighter than ${weight}.${same.length ? ` ${same.length === 1 ? 'One weighs' : `${same.length} weigh`} the same and ${same.length === 1 ? 'does' : 'do'} not count.` : ''}`, first: { cells: first, tone: { good: light, bad: same } }, second: { cells: second, tone: { now: [k] } }, answer: { cells: [...answer], tone: { now: [k] } } }
      }
    },
  },
  hidden: [
    { name: 'One on each farm', in: { first: [4], second: [4] }, breaks: 'Counting a pumpkin of the same weight.', catches: ['Counts equal ones too'] },
    { name: 'Several become lighter at once', in: { first: [1, 2, 3, 4, 9], second: [5, 5] }, breaks: 'Moving on by one pumpkin only for each of the second farm. Four are lighter than the first 5 at once.', catches: ['Moves one step for each'] },
    { name: 'The first farm runs out', in: { first: [1, 2], second: [3, 4, 5] }, breaks: 'Stopping when one of the rows is through. The rest of the second farm still needs its answers, 2 each.', catches: ['Leaves zeros for the rest'] },
    { name: 'Nobody is lighter', in: { first: [6, 7, 8], second: [1, 2, 6] }, breaks: 'Expecting at least one lighter pumpkin. Three times the answer is 0.' },
    { name: 'The same weight again and again', in: { first: [2, 3], second: [4, 4, 4] }, breaks: 'Counting only what has come in since the last pumpkin. All three have the same two before them.', catches: ['Counts only the new ones'] },
    { name: 'Many lighter ones at home', in: { first: [5], second: [1, 2, 3, 6] }, breaks: 'Counting the lighter ones of both farms. Only the first farm matters, so the last answer is 1.', catches: ['Counts both farms'] },
    { name: 'The heaviest allowed', in: { first: [999999, 1000000, 1000000], second: [1000000] }, breaks: 'A pumpkin of a million grams that is counted as lighter than another one of a million grams.', catches: ['Counts equal ones too'] },
    { name: 'Largest size, in turn', size: 200000, make: (r, n) => ({ first: range(0, n).map((i) => 2 * i + 1), second: range(0, n).map((i) => 2 * i + 2) }), want: ({ second }) => second.map((_, k) => k + 1), breaks: 'Counting from the front for each pumpkin. The weights lie between each other like the teeth of a zip.', catches: ['count-from-the-front', 'Counts both farms'] },
    { name: 'Largest size, all lighter', size: 200000, make: (r, n) => ({ first: range(0, n).map(() => 1), second: range(0, n).map(() => 1000000) }), want: ({ first, second }) => second.map(() => first.length), breaks: 'Counting from the front for each pumpkin. All 200,000 are lighter than each of them, which makes 40 billion looks.', catches: ['count-from-the-front', 'Moves one step for each', 'Leaves zeros for the rest', 'Counts only the new ones'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Counting from the front for each pumpkin. On average half of the first farm is looked at.', catches: ['count-from-the-front', 'Counts equal ones too'] },
  ],
  random(r, size) {
    const far = size ? 1000000 : r.pick([5, 12])
    return { first: byWeight(r.list(size ?? r.int(1, 8), () => r.int(1, far))), second: byWeight(r.list(size ?? r.int(1, 8), () => r.int(1, far))) }
  },
  worst: (n) => ({ first: range(0, n).map((i) => i + 1), second: range(0, n).map(() => n + 1) }),

  approaches: [
    {
      id: 'count-from-the-front',
      name: 'Count from the front for each one',
      time: 'O(n · m)', space: 'O(1)', growth: false,
      cost: 'For each of the m pumpkins up to n are counted. If all of the first farm are lighter, that is 200,000 · 200,000 = 40 billion looks.',
      idea: [
        'Take a pumpkin of the second farm and go along the first row. Count as long as the pumpkins are lighter.',
        'The row is sorted, so stop at the first one that is not lighter. Nothing behind it can be lighter either.',
      ],
      right: 'All lighter pumpkins stand in one piece at the front of the first row, because it is sorted. The count runs exactly through this piece.',
      use: 'When only one or two answers are needed.',
      views: { first: { type: 'row', bars: true, label: 'first farm, blue: counted' }, second: { type: 'row', bars: true, label: 'second farm' }, answer: { type: 'row', label: 'answers' } },
      *steps({ first, second }) {
        const answer = []
        let looks = 0
        yield { at: 'begin', say: 'No pumpkin is counted yet.', vars: {}, first: { cells: first }, second: { cells: second }, answer: { cells: [] } }
        for (const [k, weight] of second.entries()) {
          const lighter = first.filter((x) => x < weight).length, stop = lighter < first.length
          answer.push(lighter)
          looks += lighter + (stop ? 1 : 0)
          yield { at: ['next', 'count', 'note'], say: `${k && weight === second[k - 1] ? `Once more from the front for the next ${weight}` : `From the front for ${weight}`}: ${lighter ? `${words(first.slice(0, lighter))} ${lighter === 1 ? 'is' : 'are'} lighter` : 'nothing is lighter'}${stop ? `, and ${first[lighter]} is not` : ', and the row ends'}. Answer ${lighter}.`, vars: { weight, lighter }, first: { cells: first, tone: { pair: range(0, lighter), bad: stop ? [lighter] : [] } }, second: { cells: second, tone: { now: [k] } }, answer: { cells: [...answer], tone: { now: [k] } } }
        }
        yield { at: 'end', say: `That took ${looks} looks for ${first.length} + ${second.length} pumpkins, because the front was counted again each time.`, vars: {}, first: { cells: first }, second: { cells: second }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def lighter_ones(first, second):
    answers = []                                      #@ begin
    for weight in second:                             #@ next
        lighter = 0                                   #@ next
        while lighter < len(first) and first[lighter] < weight:  #@ count
            lighter += 1
        answers.append(lighter)                       #@ note
    return answers                                    #@ end
`,
        js: `
function lighterOnes(first, second) {
  const answers = [];                                 //@ begin
  for (const weight of second) {                      //@ next
    let lighter = 0;                                  //@ next
    while (lighter < first.length && first[lighter] < weight) {  //@ count
      lighter++;
    }
    answers.push(lighter);                            //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] lighterOnes(int[] first, int[] second) {
    int[] answers = new int[second.length];           //@ begin
    for (int k = 0; k < second.length; k++) {         //@ next
      int weight = second[k], lighter = 0;            //@ next
      while (lighter < first.length && first[lighter] < weight) {  //@ count
        lighter++;
      }
      answers[k] = lighter;                           //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lighterOnes(const vector<int>& first, const vector<int>& second) {
  vector<int> answers;                                //@ begin
  for (int weight : second) {                         //@ next
    int lighter = 0;                                  //@ next
    while (lighter < (int)first.size() && first[lighter] < weight) {  //@ count
      lighter++;
    }
    answers.push_back(lighter);                       //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'one-pointer',
      name: 'One pointer that never goes back',
      time: 'O(n + m)', space: 'O(1)', growth: false,
      cost: 'The pointer passes each pumpkin of the first farm at most once, and each one of the second farm writes one answer. That is at most 400,000 steps.',
      idea: [
        'Whatever is lighter than one pumpkin of the second farm is lighter than all that follow, because they weigh at least as much.',
        'So do not begin at the front again. Leave the pointer on the first pumpkin that was not lighter, and go on from there for the next one. The place of the pointer is the number of pumpkins it has passed, and this is the answer.',
      ],
      right: 'The pointer stops at the first pumpkin that is not lighter. All before it are lighter, and as the row is sorted, all behind it are not. For the next pumpkin of the second farm those before the pointer stay lighter, so nothing that was passed has to be looked at again.',
      use: 'On every level of a halving. There both halves are sorted, and the sum of these answers counts pairs in the whole list.',
      views: { first: { type: 'row', bars: true, label: 'first farm, blue: passed by the pointer' }, second: { type: 'row', bars: true, label: 'second farm' }, answer: { type: 'row', label: 'answers' } },
      *steps({ first, second }) {
        const answer = [], at = (i) => (i < first.length ? { i } : {})
        let i = 0
        yield { at: 'begin', say: 'The pointer begins at the lightest pumpkin of the first farm. It has passed none.', vars: { i }, first: { cells: first, at: at(i) }, second: { cells: second }, answer: { cells: [] } }
        for (const [k, weight] of second.entries()) {
          const from = i
          while (i < first.length && first[i] < weight) i++
          answer.push(i)
          const moved = i > from
          yield { at: ['next', ...(moved ? ['move'] : []), 'note'], say: `${moved ? `The pointer passes ${words(first.slice(from, i))}, lighter than ${weight}.` : from === first.length ? `All are passed already, and ${weight} is at least as heavy as the one before it.` : `For ${weight} it stays, as ${first[i]} is not lighter.`} Passed so far: ${i}.`, vars: { weight, i }, first: { cells: first, at: at(i), tone: { pair: range(0, from), now: range(from, i) } }, second: { cells: second, tone: { now: [k], gone: range(0, k) } }, answer: { cells: [...answer], tone: { now: [k] } } }
        }
        yield { at: 'end', say: `The pointer took ${i} ${i === 1 ? 'step' : 'steps'} in all and never went back.`, vars: { i }, first: { cells: first, at: at(i) }, second: { cells: second }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def lighter_ones(first, second):
    answers, i = [], 0                                #@ begin
    for weight in second:                             #@ next
        while i < len(first) and first[i] < weight:
            i += 1                                    #@ move
        answers.append(i)                             #@ note
    return answers                                    #@ end
`,
        js: `
function lighterOnes(first, second) {
  const answers = [];                                 //@ begin
  let i = 0;                                          //@ begin
  for (const weight of second) {                      //@ next
    while (i < first.length && first[i] < weight) {
      i++;                                            //@ move
    }
    answers.push(i);                                  //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] lighterOnes(int[] first, int[] second) {
    int[] answers = new int[second.length];           //@ begin
    int i = 0;                                        //@ begin
    for (int k = 0; k < second.length; k++) {         //@ next
      while (i < first.length && first[i] < second[k]) {
        i++;                                          //@ move
      }
      answers[k] = i;                                 //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lighterOnes(const vector<int>& first, const vector<int>& second) {
  vector<int> answers;                                //@ begin
  int i = 0;                                          //@ begin
  for (int weight : second) {                         //@ next
    while (i < (int)first.size() && first[i] < weight) {
      i++;                                            //@ move
    }
    answers.push_back(i);                             //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts equal ones too', js: slip({ move: 'while (i < first.length && first[i] <= weight) i++;' }) },
    { name: 'Moves one step for each', js: slip({ move: 'if (i < first.length && first[i] < weight) i++;' }) },
    {
      name: 'Leaves zeros for the rest',
      js: `
function lighterOnes(first, second) {
  const answers = second.map(() => 0);
  let i = 0, k = 0;
  while (i < first.length && k < second.length) {
    if (first[i] < second[k]) i++;
    else answers[k++] = i;
  }
  return answers;
}
`,
    },
    { name: 'Counts only the new ones', js: slip({ note: 'i - old' }) },
    { name: 'Counts both farms', js: slip({ note: 'i + k' }) },
  ],
  mistakes: [
    { title: 'Lighter or just as heavy', text: 'Passing pumpkins of equal weight gives the number of those that are not heavier. One sign decides: `<` and not `<=`.', wrong: 'Counts equal ones too', shows: { first: [3, 3, 6], second: [3, 9] } },
    { title: 'The end of the first row', text: 'When the pointer has passed the whole first farm, the second farm may have more to come. Each of these still gets an answer, namely the full number.', wrong: 'Leaves zeros for the rest', shows: { first: [1], second: [2, 2] } },
    { title: 'If instead of while', text: 'Between two pumpkins of the second farm any number of the first one may fit. The pointer has to go on until it meets one that is not lighter.', wrong: 'Moves one step for each', shows: { first: [1, 1, 1], second: [8] } },
    { title: 'Setting the counter back', text: 'The answer is how many were passed since the beginning, and not since the last pumpkin. So the pointer is never set back to 0.', wrong: 'Counts only the new ones', shows: { first: [2, 4], second: [3, 5] } },
  ],
  questions: [
    { q: 'What is this step good for?', a: 'Cut a list in two halves and sort each one. For every number on the right this walk tells how many smaller ones stand on the left, and so before it in the list. Do the same inside both halves, and in the end every pair of places has been counted once.' },
    { q: 'How do I count the heavier ones instead?', a: 'Pass the equal ones too, with `<=`, and take the place of the pointer away from the length of the first list. What is left are the heavier ones.' },
    { q: 'Would a search by halving do as well?', a: 'Yes, with about 18 looks for each number. That pays when the second list is very short and the first one long. If both are about equally long, the walk needs only a few steps for each number.' },
  ],
  related: ['count-the-inversions', 'merge-two-sorted-lists-in-place', 'smaller-in-three-ways', 'in-which-strip-does-a-point-lie'],
}
