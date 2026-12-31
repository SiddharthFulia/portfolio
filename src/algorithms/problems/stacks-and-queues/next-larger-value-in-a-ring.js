const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const steps = (n) => (n === 1 ? 'one step' : `${n} steps`)
// The towers as points on a circle, place 0 at the top, then clockwise
const shore = (heights) => {
  const n = heights.length, turn = (i) => (2 * Math.PI * i) / n
  return { nodes: heights, edges: n < 2 ? [] : range(0, n).map((i) => [i, (i + 1) % n]), pos: range(0, n).map((i) => [Math.sin(turn(i)), -Math.cos(turn(i))]) }
}
// The path along the shore from place a, k steps on
const path = (a, k, n) => range(a, a + k).map((i) => [i % n, (i + 1) % n])

export default {
  rank: 249,
  title: 'Next larger value in a ring',
  also: ['next greater element in a circular array', 'circular next greater'],
  level: 'medium',
  tags: ['monotonic stack', 'stack'],
  topics: ['stacks', 'arrays'],
  about: 'The numbers stand in a circle. Find for each one the first larger number after it, also across the end of the list.',

  task: [
    'Towers stand all around a lake. The list `heights` gives their heights in metres, clockwise. After the last tower the first one follows again.',
    'From each tower somebody walks clockwise along the shore until they reach the first tower that is taller than their own. Return for each tower the height at which this walk ends, or -1 if no tower at the lake is taller. A tower of the same height is not taller.',
  ],
  call: {
    name: 'nextTaller',
    takes: { heights: { type: 'int[]', label: 'Heights of the towers', min: 1, max: 999, least: 1, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { heights: [5, 3, 9, 7, 7, 2, 4] }, out: [9, 9, -1, 9, 9, 4, 5], why: 'The 4 is the last one in the list. The next tower on the shore is the 5 at place 0, and it is taller. Both 7 walk nearly around the whole lake to get to the 9.' },
    { in: { heights: [6, 6, 6] }, out: [-1, -1, -1], why: 'All towers are equally tall, so nobody finds a taller one.' },
    { in: { heights: [8, 2, 1] }, out: [-1, 8, 8], why: 'The heights only fall, so in an ordinary list nobody would find anything. On the shore both small ones come to the 8.' },
  ],
  limits: [
    { is: '1 to 100,000 towers', so: 'If the heights only fall, nearly everybody has to walk on to the tallest one. That makes about 5 billion steps.' },
    { is: 'Heights from 1 to 999 metres', so: 'Many towers can share a height, and -1 cannot be mixed up with one.' },
  ],
  hints: [
    'How far does a walk go at most before it is clear that no tower is taller?',
    'Imagine you walk around the lake once and take along everybody who is still searching. Who is still with you when you are back at the start?',
    'These few need only one more round. Which tower ends the last search?',
  ],
  asks: {
    views: { shore: { type: 'graph', directed: true, label: 'the towers around the lake' } },
    *steps({ heights }) {
      const n = heights.length, ring = shore(heights)
      const draw = (say, tone = {}, paths = {}, notes) => ({ say, shore: { ...ring, tone, paths, ...(notes && { notes }) } })
      yield draw('Seven towers around a lake, clockwise from the 5 at the top. For each one we look for the first taller tower that follows.')
      yield draw('From the 3 the next tower is the 9. It is taller, so the walk ends there.', { now: [1], good: [2] }, { good: path(1, 1, n) })
      yield draw('From the lower 7 on the right: the next one is a 7 too. Equal is not taller, so it goes on.', { now: [3], bad: [4] }, { now: path(3, 1, n) })
      yield draw('The 4 is the last one in the list, but the shore goes on. The 5 comes next and is taller.', { now: [6], good: [0] }, { good: path(6, 1, n) })
      yield draw('No tower is taller than the 9. Its answer is -1.', { bad: [2] })
      yield draw('Asked for is one number for each tower, in the order of the list: 9, 9, -1, 9, 9, 4, 5.', {}, {}, Object.fromEntries([9, 9, -1, 9, 9, 4, 5].map((x, i) => [i, `${x}`])))
    },
  },
  cases: [
    { name: 'One tower', in: { heights: [40] } },
    { name: 'Two towers', in: { heights: [12, 30] } },
    { name: 'Rising all the way', in: { heights: [1, 2, 3, 4, 5, 6] } },
    { name: 'Falling all the way', in: { heights: [6, 5, 4, 3, 2, 1] } },
    { name: 'The tallest one twice', in: { heights: [9, 4, 9, 6, 2] } },
    { name: 'The answer stands right behind its back', in: { heights: [3, 8, 7, 1, 2, 5] } },
    { name: 'The tallest one comes last', in: { heights: [2, 7, 1, 8] } },
    { name: 'The same height finds different ones', in: { heights: [4, 5, 4, 8, 4] } },
    { name: 'Smallest and largest height', in: { heights: [999, 1, 998, 1] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ heights: r.ints(n, 1, n > 10 ? 999 : r.pick([4, 9, 30])) }),
  worst: (n) => ({ heights: Array.from({ length: n }, (_, i) => 999 - Math.floor((i * 998) / n)) }),

  approaches: [
    {
      id: 'walk-from-each',
      name: 'Walk from each tower',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n walks may take up to n − 1 steps. The answer itself is not counted as space.',
      idea: 'Do what the task says. Go clockwise from each tower until a taller one stands there. After the last place the next one is place 0. The remainder of a division does that by itself: place (i + step) % n. After n − 1 steps every other tower has been seen, and the walk ends without a find.',
      right: 'The walk passes only towers that are not taller, so the one where it stops is the first taller one. If it does not stop within n − 1 steps, it has met all the others, and none of them is taller.',
      use: 'For up to a few thousand numbers, or when only one single number asks.',
      views: { shore: { type: 'graph', directed: true, label: 'the towers around the lake' }, answer: { type: 'row', label: 'answer' } },
      *steps({ heights }) {
        const n = heights.length, ring = shore(heights), answer = heights.map(() => -1)
        yield { at: 'begin', say: 'Every answer is -1 until a walk finds a taller tower.', shore: ring, answer: { cells: answer } }
        for (let i = 0; i < n; i++) {
          let step = 1
          while (step < n && heights[(i + step) % n] <= heights[i]) step++
          const found = step < n, at = (i + step) % n, over = found && at < i
          if (found) answer[i] = heights[at]
          yield {
            at: found ? 'found' : 'walk',
            say: found ? `The ${heights[i]} at place ${i} walks ${steps(step)}${over ? ', past the end of the list,' : ''} to the ${heights[at]}.${step > 1 ? ` ${step === 2 ? 'The tower' : `All ${step - 1} towers`} in between ${step === 2 ? 'is' : 'are'} not taller.` : ' That one is taller already.'}` : n === 1 ? `There is no other tower, so the ${heights[i]} keeps its -1.` : `The ${heights[i]} at place ${i} walks past all the others. None is taller, so its answer stays -1.`,
            vars: { i, step: found ? step : n - 1 }, shore: { ...ring, tone: { now: [i], gone: range(1, step).map((k) => (i + k) % n), good: found ? [at] : [] }, paths: { [found ? 'good' : 'now']: path(i, found ? step : n - 1, n) } }, answer: { cells: answer, tone: { [found ? 'good' : 'now']: [i] } },
          }
        }
        yield { at: 'end', say: 'Everybody has walked on their own. The same towers were passed again and again.', shore: ring, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def next_taller(heights):
    n = len(heights)
    answer = [-1] * n                            #@ begin
    for i in range(n):
        for step in range(1, n):                 #@ walk
            other = heights[(i + step) % n]      #@ walk
            if other > heights[i]:               #@ found
                answer[i] = other                #@ found
                break
    return answer                                #@ end
`,
        js: `
function nextTaller(heights) {
  const n = heights.length;
  const answer = Array(n).fill(-1);              //@ begin
  for (let i = 0; i < n; i++) {
    for (let step = 1; step < n; step++) {       //@ walk
      const other = heights[(i + step) % n];     //@ walk
      if (other > heights[i]) {                  //@ found
        answer[i] = other;                       //@ found
        break;
      }
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextTaller(int[] heights) {
    int n = heights.length;
    int[] answer = new int[n];                   //@ begin
    Arrays.fill(answer, -1);                     //@ begin
    for (int i = 0; i < n; i++) {
      for (int step = 1; step < n; step++) {     //@ walk
        int other = heights[(i + step) % n];     //@ walk
        if (other > heights[i]) {                //@ found
          answer[i] = other;                     //@ found
          break;
        }
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextTaller(const vector<int>& heights) {
  int n = heights.size();
  vector<int> answer(n, -1);                     //@ begin
  for (int i = 0; i < n; i++) {
    for (int step = 1; step < n; step++) {       //@ walk
      int other = heights[(i + step) % n];       //@ walk
      if (other > heights[i]) {                  //@ found
        answer[i] = other;                       //@ found
        break;
      }
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'two-rounds',
      name: 'One group, two rounds',
      time: 'O(n)', space: 'O(n)',
      cost: 'The group passes 2n towers. Each tower joins it once and leaves it at most once. A single step may send many home, but over the whole walk there are no more than n of them.',
      idea: [
        'Instead of n people walking alone, one group walks. At each tower somebody joins who is still searching. Before that, the new tower is shown to those who are there already: everybody with a shorter one is done and goes home.',
        'Who joined last asks first. If the new tower is not taller than theirs, it is not taller for anybody else either, because the others started at towers at least as tall. So the group is a stack: put on top, take from the top.',
        'After one round, those are left whose taller tower stands before them in the list. Go around a second time. Now nobody joins any more, the towers only answer.',
      ],
      right: 'A shorter tower never lies below a taller one that joined later, since it would have gone home at that moment. So the top is always the shortest, and looking at it is enough. In two rounds each tower that waits meets all the others, in the order of the shore. The first one that is taller sends it home, and whoever is left at the end has the largest height.',
      use: 'The usual way for a ring. Going round twice turns nearly every method for a list into one for a ring, for example for the next smaller number too.',
      views: { shore: { type: 'graph', directed: true, label: 'the towers around the lake' }, waiting: { type: 'stack', label: 'still searching, last one on top' }, answer: { type: 'row', label: 'answer' } },
      *steps({ heights }) {
        const n = heights.length, ring = shore(heights), answer = heights.map(() => -1), waiting = [], tallest = Math.max(...heights)
        const draw = (at, say, vars, tone, chips = {}, good = [], paths = {}) => ({ at, say, vars, shore: { ...ring, tone, paths }, waiting: { cells: waiting.map((k) => heights[k]), tone: chips }, answer: { cells: answer, tone: { good } } })
        yield draw('begin', 'The group is still empty. Every answer is -1 until somebody goes home.', {}, {})
        for (let i = 0; i < 2 * n; i++) {
          const at = i % n, h = heights[at], done = [], first = i < n
          if (!first && waiting.every((k) => heights[k] === tallest)) {
            yield draw('answer', `Only ${waiting.length === 1 ? `the ${tallest} is` : `towers with ${tallest} are`} left, the tallest height. The rest of the second round cannot change anything.`, { i, at }, { bad: waiting })
            break
          }
          while (waiting.length && heights[waiting.at(-1)] < h) { const k = waiting.pop(); answer[k] = h; done.push(k) }
          const top = waiting.at(-1), who = listed(done.map((k) => heights[k])), way = i ? { now: [[(at + n - 1) % n, at]] } : {}
          const home = done.length ? `${who} ${done.length === 1 ? 'is shorter and goes home with this answer' : 'are shorter and go home with this answer'}.` : ''
          const rest = top === undefined ? '' : top === at && !first ? `It is still searching itself.` : `The ${heights[top]} on top is ${heights[top] === h ? 'equal' : 'taller'}${waiting.length > 1 ? `, and those below it are no shorter. Nobody ${done.length ? 'else ' : ''}goes home.` : `, so nobody ${done.length ? 'else ' : ''}goes home.`}`
          if (first) waiting.push(at)
          const say = first ? `The group comes to the ${h}. ${[home, rest].filter(Boolean).join(' ')}${home || rest ? ' ' : 'Nobody is there to ask. '}The ${h} joins.` : `Second round, the ${h} again. ${[home, rest].filter(Boolean).join(' ')}`
          yield draw(first ? (done.length ? ['answer', 'home', 'join'] : 'join') : done.length ? ['answer', 'home'] : 'answer', say, { i, at }, { now: [at], pair: waiting.filter((k) => k !== at), good: done }, first ? { now: [waiting.length - 1] } : {}, done, way)
        }
        yield draw('end', `Two rounds are enough: each tower has met all the others.`, {}, { bad: waiting }, {})
        return answer
      },
      code: {
        python: `
def next_taller(heights):
    n = len(heights)
    answer = [-1] * n                            #@ begin
    waiting = []                                 #@ begin
    for i in range(2 * n):
        at = i % n
        while waiting and heights[waiting[-1]] < heights[at]:   #@ answer
            answer[waiting.pop()] = heights[at]  #@ home
        if i < n:
            waiting.append(at)                   #@ join
    return answer                                #@ end
`,
        js: `
function nextTaller(heights) {
  const n = heights.length;
  const answer = Array(n).fill(-1);              //@ begin
  const waiting = [];                            //@ begin
  for (let i = 0; i < 2 * n; i++) {
    const at = i % n;
    while (waiting.length && heights[waiting.at(-1)] < heights[at]) {   //@ answer
      answer[waiting.pop()] = heights[at];       //@ home
    }
    if (i < n) waiting.push(at);                 //@ join
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextTaller(int[] heights) {
    int n = heights.length;
    int[] answer = new int[n];                   //@ begin
    Arrays.fill(answer, -1);                     //@ begin
    Deque<Integer> waiting = new ArrayDeque<>(); //@ begin
    for (int i = 0; i < 2 * n; i++) {
      int at = i % n;
      while (!waiting.isEmpty() && heights[waiting.peek()] < heights[at]) {   //@ answer
        answer[waiting.pop()] = heights[at];     //@ home
      }
      if (i < n) waiting.push(at);               //@ join
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextTaller(const vector<int>& heights) {
  int n = heights.size();
  vector<int> answer(n, -1), waiting;            //@ begin
  for (int i = 0; i < 2 * n; i++) {
    int at = i % n;
    while (!waiting.empty() && heights[waiting.back()] < heights[at]) {   //@ answer
      answer[waiting.back()] = heights[at];      //@ home
      waiting.pop_back();                        //@ home
    }
    if (i < n) waiting.push_back(at);            //@ join
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'cut-behind-the-tallest',
      name: 'Cut the ring behind the tallest tower',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to find the tallest tower and one round with the stack. Each tower is put on once and taken off at most once.',
      idea: [
        'A walk never goes past the tallest tower, because everybody shorter stops there at the latest. So behind it the ring can be cut open, and no walk is cut through.',
        'That leaves an ordinary list. It begins with the tower behind the tallest one and ends with the tallest itself. Go through it once with the stack of those who are still searching. The last tower answers all who are left.',
      ],
      right: 'Take any shorter tower. In the opened list the tallest one stands somewhere behind it, and all towers between the two are in the same order as on the shore. So its first taller tower is found within the list, without a second round. Towers as tall as the tallest rightly keep their -1.',
      use: 'When you want to see why a ring is no harder than a list. The trick helps wherever one element is a wall that nothing gets past.',
      views: { opened: { type: 'row', bars: true, index: false, label: 'heights, cut open' }, waiting: { type: 'stack', label: 'still searching, last one on top' }, answer: { type: 'row', index: false, label: 'answers in the same order' } },
      *steps({ heights }) {
        const n = heights.length, answer = heights.map(() => -1), waiting = []
        let top = 0
        heights.forEach((h, i) => { if (h > heights[top]) top = i })
        const order = range(1, n + 1).map((s) => (top + s) % n), where = (k) => (k - top - 1 + n) % n
        const show = (list) => order.map((k) => list[k])
        yield { at: ['tallest', 'begin'], say: `The tallest tower is the ${heights[top]} at place ${top}. Nobody walks past it, so the ring may be cut behind it.`, vars: { top }, opened: { cells: heights, tone: { good: [top] } }, waiting: { cells: [] }, answer: { cells: heights.map(() => null) } }
        yield { at: 'next', say: n === 1 ? 'It is the only one, so it is the whole list.' : `Opened, the list begins with the ${heights[order[0]]} from place ${order[0]} and ends with the ${heights[top]}. What stood in front has moved behind the end.`, vars: { top }, opened: { cells: show(heights), tone: { good: [n - 1], pair: top < n - 1 ? range(n - 1 - top, n - 1) : [] } }, waiting: { cells: [] }, answer: { cells: show(answer) } }
        for (let step = 1; step <= n; step++) {
          const at = (top + step) % n, h = heights[at], done = []
          while (waiting.length && heights[waiting.at(-1)] < h) { const k = waiting.pop(); answer[k] = h; done.push(k) }
          const over = waiting.at(-1), who = listed(done.map((k) => heights[k]))
          waiting.push(at)
          const told = done.length ? `${h} is the first taller one for ${who}.${over === undefined ? '' : ` The ${heights[over]} below is not shorter and waits on.`}` : over === undefined ? `The stack is empty, so nobody asks.` : `The ${heights[over]} on top is ${heights[over] === h ? 'just as tall' : 'taller'}, so ${h} is no answer for anybody.`
          yield { at: done.length ? ['answer', 'join'] : 'join', say: `${told} ${step === n ? 'That was the tallest one, and the list is over.' : `${h} waits too.`}`, vars: { step, at }, opened: { cells: show(heights), tone: { pair: waiting.slice(0, -1).map(where), good: done.map(where), now: [step - 1] } }, waiting: { cells: waiting.map((k) => heights[k]), tone: { now: [waiting.length - 1] } }, answer: { cells: show(answer), tone: { good: done.map(where) } } }
        }
        yield { at: 'end', say: `Every answer was written at the place its tower has in heights: ${n > 10 ? `${answer.slice(0, 8).join(', ')} …` : answer.join(', ')}.`, vars: { top }, opened: { cells: heights }, waiting: { cells: waiting.map((k) => heights[k]) }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def next_taller(heights):
    n = len(heights)
    top = heights.index(max(heights))            #@ tallest
    answer = [-1] * n                            #@ begin
    waiting = []                                 #@ begin
    for step in range(1, n + 1):                 #@ next
        at = (top + step) % n                    #@ next
        while waiting and heights[waiting[-1]] < heights[at]:   #@ answer
            answer[waiting.pop()] = heights[at]  #@ answer
        waiting.append(at)                       #@ join
    return answer                                #@ end
`,
        js: `
function nextTaller(heights) {
  const n = heights.length;
  let top = 0;                                   //@ tallest
  for (let i = 1; i < n; i++) {                  //@ tallest
    if (heights[i] > heights[top]) top = i;      //@ tallest
  }
  const answer = Array(n).fill(-1);              //@ begin
  const waiting = [];                            //@ begin
  for (let step = 1; step <= n; step++) {        //@ next
    const at = (top + step) % n;                 //@ next
    while (waiting.length && heights[waiting.at(-1)] < heights[at]) {   //@ answer
      answer[waiting.pop()] = heights[at];       //@ answer
    }
    waiting.push(at);                            //@ join
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextTaller(int[] heights) {
    int n = heights.length, top = 0;             //@ tallest
    for (int i = 1; i < n; i++) {                //@ tallest
      if (heights[i] > heights[top]) top = i;    //@ tallest
    }
    int[] answer = new int[n];                   //@ begin
    Arrays.fill(answer, -1);                     //@ begin
    Deque<Integer> waiting = new ArrayDeque<>(); //@ begin
    for (int step = 1; step <= n; step++) {      //@ next
      int at = (top + step) % n;                 //@ next
      while (!waiting.isEmpty() && heights[waiting.peek()] < heights[at]) {   //@ answer
        answer[waiting.pop()] = heights[at];     //@ answer
      }
      waiting.push(at);                          //@ join
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextTaller(const vector<int>& heights) {
  int n = heights.size(), top = 0;               //@ tallest
  for (int i = 1; i < n; i++) {                  //@ tallest
    if (heights[i] > heights[top]) top = i;      //@ tallest
  }
  vector<int> answer(n, -1), waiting;            //@ begin
  for (int step = 1; step <= n; step++) {        //@ next
    int at = (top + step) % n;                   //@ next
    while (!waiting.empty() && heights[waiting.back()] < heights[at]) {   //@ answer
      answer[waiting.back()] = heights[at];      //@ answer
      waiting.pop_back();                        //@ answer
    }
    waiting.push_back(at);                       //@ join
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the end of the list',
      js: `
function nextTaller(heights) {
  return heights.map((h, i) => heights.slice(i + 1).find((x) => x > h) ?? -1);
}
`,
    },
    {
      name: 'Gives everybody the tallest tower',
      js: `
function nextTaller(heights) {
  const tallest = Math.max(...heights.slice(0, 5000), ...heights.slice(-5000));
  return heights.map((h) => (h < tallest ? tallest : -1));
}
`,
    },
    {
      name: 'Stops at a tower of the same height',
      js: `
function nextTaller(heights) {
  const n = heights.length, answer = Array(n).fill(-1), waiting = [];
  for (let i = 0; i < 2 * n; i++) {
    const at = i % n;
    while (waiting.length && waiting.at(-1) !== at && heights[waiting.at(-1)] <= heights[at]) {
      answer[waiting.pop()] = heights[at];
    }
    if (i < n) waiting.push(at);
  }
  return answer;
}
`,
    },
    {
      name: 'Gives up one tower too early',
      js: `
function nextTaller(heights) {
  const n = heights.length;
  return heights.map((h, i) => {
    for (let step = 1; step < n - 1; step++) {
      if (heights[(i + step) % n] > h) return heights[(i + step) % n];
    }
    return -1;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Treating the ring as a list', text: 'The end of the list is not the end of the shore. Whoever has found nothing by then has to go on at place 0.', wrong: 'Stops at the end of the list', shows: { heights: [8, 2] } },
    { title: 'Looking for the tallest instead of the next taller', text: 'The walk ends at the first tower that is taller. That is the tallest one only if nothing taller stands before it.', wrong: 'Gives everybody the tallest tower', shows: { heights: [1, 2, 3] } },
    { title: 'Sending people home at an equal tower', text: 'With <= instead of < a tower gets its own height as an answer. Equal ones have to stay on the stack together until something truly taller comes.', wrong: 'Stops at a tower of the same height', shows: { heights: [7, 7, 9] } },
    { title: 'Counting the steps wrong', text: 'There are n − 1 other towers, and the one straight behind your back is the last of them. It is reached only after n − 1 steps.', wrong: 'Gives up one tower too early', shows: { heights: [9, 7, 2] } },
  ],
  questions: [
    { q: 'Why does nobody join in the second round?', a: 'They have all joined already. If they joined again, the answers would still be right, but the stack would hold every tower up to two times, and the same answer would be written twice.' },
    { q: 'Do I have to copy the list behind itself?', a: 'No. A doubled list gives the same walk and is easy to imagine, but it needs twice the space. The place `i % n` reads the same number without a copy.' },
    { q: 'Can the second round stop earlier?', a: 'Yes, at the tallest tower. After it, only towers of the largest height are left on the stack, and nothing can send them home. That is exactly the thought behind the cut.' },
    { q: 'How do I return the number of steps instead of the height?', a: 'Write `(at - k + n) % n` for the tower `k` that goes home. The remainder makes it right when `at` stands before `k` in the list.' },
    { q: 'What if there are two towers of the largest height?', a: 'Cut behind either of them. The other one then stands inside the list and answers for the shorter ones before it. Both keep -1, because no tower is taller.' },
  ],
  related: ['next-larger-value-to-the-right', 'largest-rectangle-under-a-skyline'],
}
