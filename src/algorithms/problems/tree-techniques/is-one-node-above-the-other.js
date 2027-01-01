const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// What stands in each box, and every box after the one around it
function boxes(outer) {
  const content = outer.map(() => []), crate = outer.indexOf(-1), order = crate < 0 ? [] : [crate]
  outer.forEach((p, i) => content[p]?.push(i))
  for (let i = 0; i < order.length; i++) order.push(...content[order[i]])
  const deep = outer.map(() => 0)
  for (const v of order.slice(1)) deep[v] = deep[outer[v]] + 1
  return { content, crate, order, deep, tree: (tone = {}) => ({ cells: range(0, outer.length), kids: content, root: crate, tone }) }
}
const around = (outer, v) => { const out = []; for (; v >= 0; v = outer[v]) out.push(v); return out }
const ASKED = { type: 'grid', label: 'the questions, and whether a must be opened' }
const asked = (questions, answers, i) => ({ rows: [questions.map((q) => q[0]), questions.map((q) => q[1]), questions.map((q, k) => (answers[k] === undefined || answers[k] === null ? null : answers[k] ? 'yes' : 'no'))], left: ['a', 'b', 'open?'], tone: i === undefined ? {} : { pair: [[0, i], [1, i]], [answers[i] === true ? 'good' : answers[i] === false ? 'bad' : 'now']: [[2, i]] } })

export default {
  rank: 292,
  title: 'Is one node above the other',
  known: ['ancestor check with entry and exit times'],
  also: ['is ancestor query', 'tin tout', 'Euler tour intervals', 'descendant check'],
  level: 'easy',
  tags: ['tree', 'depth-first search', 'intervals', 'stack'],
  topics: ['trees', 'graph-traversal'],
  about: 'For many pairs of nodes in a tree: does the first one lie on the way from the second one up to the root?',

  task: [
    'You have moved house, and everything is packed in boxes inside of boxes. `outer[i]` is the box in which box `i` stands directly. The large crate around everything has -1 there.',
    'Each entry `[a, b]` in `questions` asks: do you have to open box `a` to get at what lies in box `b`? The answer is yes if `b` stands somewhere in `a`, no matter how many boxes are between them. It is also yes if both are the same box. Return the answers in the order of the questions.',
  ],
  call: {
    name: 'mustBeOpened',
    takes: {
      outer: { type: 'int[]', label: 'Box around each box', min: -1, max: 49999, least: 1, upTo: 50000, most: 8 },
      questions: { type: 'int[][]', label: 'Questions: box a, box b', min: 0, max: 49999, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'bool[]',
    valid({ outer, questions }) {
      const n = outer.length
      if (outer.filter((p) => p === -1).length !== 1) return 'There is exactly one crate around everything. Write -1 there.'
      if (outer.some((p) => p >= n)) return `The boxes have the numbers 0 to ${n - 1}.`
      if (boxes(outer).order.length < n) return 'Some boxes would stand in each other in a circle. Every box has to be in the crate somehow.'
      if (questions.some((q) => q.length !== 2)) return 'Each question names two boxes.'
      if (questions.some((q) => q.some((v) => v >= n))) return `A question names a box that is not there. The last one is ${n - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { outer: [2, 6, 5, 7, 6, -1, 2, 5], questions: [[2, 4], [7, 1], [4, 6], [5, 3]] }, out: [true, false, false, true], why: 'Box 4 stands in 6, 6 in 2 and 2 in 5. So 2 must be opened for 4. Box 7 is another branch, and 4 stands in 6, not the other way round.' },
    { in: { outer: [-1, 0, 1, 2], questions: [[0, 3], [3, 0], [2, 2]] }, out: [true, false, true], why: 'All in a row. The outer box 0 has to be opened for 3, but 3 not for 0. For a box itself the answer is yes.' },
    { in: { outer: [3, 3, 0, -1, 1], questions: [[0, 1], [0, 2], [1, 2], [3, 4]] }, out: [false, true, false, true], why: 'Boxes 0 and 1 stand side by side in the crate 3. In 0 is box 2, in 1 is box 4.' },
  ],
  limits: [
    { is: '1 to 50,000 boxes', so: 'They may stand in each other one by one. Then the way outwards has 50,000 steps.' },
    { is: '1 to 50,000 questions', so: 'Taking the whole way for each of them would be 2.5 billion steps. Something has to be prepared once for all questions.' },
  ],
  hints: [
    'Take the inner box `b` and go outwards: which box is around it, and which one around that? What does it mean if you meet `a`?',
    'Now unpack everything once: open a box, empty all boxes in it, close it again. Which boxes stand open at the moment when you open `b`?',
    'Note a time for each opening and each closing. How do the times of `a` and `b` lie if `b` stands in `a`? And how if both stand side by side?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'a line leads from each box to the boxes in it' }, asked: ASKED },
    *steps({ outer, questions }) {
      const { tree } = boxes(outer), draw = (say, tone, k, i) => ({ say, tree: tree(tone), asked: asked(questions, [true, false, false, true].slice(0, k), i) })
      yield draw('Eight boxes. In the crate 5 stand 2 and 7. In 2 stand 0 and 6, and so on. Below are the four questions.', { now: [5] }, 0)
      yield draw('Must 2 be opened for 4? From 4 outwards come 6, 2 and 5. Box 2 is among them, so yes.', { now: [2], pair: [4, 6, 5] }, 1, 0)
      yield draw('Must 7 be opened for 1? From 1 outwards come 6, 2 and 5. Box 7 stands beside them, so no.', { bad: [7], pair: [1, 6, 2, 5] }, 2, 1)
      yield draw('Must 4 be opened for 6? No. 4 stands in 6, and it is only asked whether 6 stands in 4.', { bad: [4], pair: [6, 2, 5] }, 3, 2)
      yield draw('The crate 5 has to be opened for everything, so also for 3.', { now: [5], pair: [3, 7] }, 4, 3)
    },
  },
  cases: [
    { name: 'Only the crate', in: { outer: [-1], questions: [[0, 0]] } },
    { name: 'All boxes side by side', in: { outer: [4, 4, 4, 4, -1], questions: [[4, 0], [0, 4], [1, 2], [3, 3]] } },
    { name: 'All in each other, all pairs', in: { outer: [1, 2, 3, -1], questions: range(0, 16).map((i) => [i >> 2, i % 4]) } },
    { name: 'Same depth, other branch', in: { outer: [-1, 0, 0, 1, 2], questions: [[1, 4], [2, 3], [3, 4], [1, 3], [2, 4]] } },
    { name: 'Outer boxes with large numbers', in: { outer: [5, 0, 0, 2, 2, 6, -1], questions: [[5, 3], [6, 4], [0, 1], [2, 1], [2, 4]] } },
    { name: 'Every question twice', in: { outer: [2, 2, -1, 0, 0], questions: [[0, 3], [1, 3], [0, 3], [1, 3]] } },
    { name: 'Nine boxes, all pairs', in: { outer: range(0, 9).map((i) => (i ? (i - 1) >> 1 : -1)), questions: range(0, 81).map((i) => [Math.floor(i / 9), i % 9]) } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const small = n === undefined, count = small ? r.int(1, 8) : n, near = small ? r.chance(0.5) : true, names = r.shuffle(range(0, count)), outer = Array(count).fill(-1)
    for (let i = 1; i < count; i++) outer[names[i]] = names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)]
    const questions = r.list(small ? r.int(1, 5) : n, () => {
      const a = r.int(0, count - 1)
      let b = r.int(0, count - 1)
      if (r.chance(0.5)) return [a, b]
      for (let k = r.int(0, 6); k > 0 && outer[b] >= 0; k--) b = outer[b]
      return r.chance(0.7) ? [b, a] : [a, b]
    })
    return { outer, questions }
  },
  worst: (n) => ({ outer: range(0, n).map((i) => (i ? Math.max(0, i - 2) : -1)), questions: range(0, n).map((i) => [i % 3 ? Math.max(0, n - 2 - (i % 2)) : 0, n - 1]) }),

  approaches: [
    {
      id: 'go-outwards-for-each-question',
      name: 'Go outwards for each question',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'A question takes as many steps as there are boxes around `b`, at most n. With q questions that adds up to n · q.',
      idea: [
        'Begin at `b` and go from box to box outwards. If you meet `a` on the way, the answer is yes.',
        'If you leave the crate without having met `a`, the answer is no.',
      ],
      right: 'From each box there is only one way outwards, and exactly the boxes on it have to be opened. The box `b` itself is the first one we look at, so the case that both are the same is covered as well.',
      use: 'For few questions, or if the boxes are never deep in each other. Nothing has to be prepared, and the boxes may be moved between two questions.',
      views: { tree: { type: 'tree', label: 'in blue the way outwards from b' }, asked: ASKED },
      *steps({ outer, questions }) {
        const { tree } = boxes(outer), answers = []
        for (const [i, [a, b]] of questions.entries()) {
          const seen = []
          for (let v = b; ; v = outer[v]) {
            seen.push(v)
            if (v === a) {
              answers.push(true)
              yield { at: 'same', say: a === b ? `Here a and b are the same box ${a}. It has to be opened, so yes.` : `This is box ${a}. So it lies on the way to ${b} and has to be opened. The answer is yes.`, vars: { a, b, v }, tree: tree({ good: [v], pair: seen.slice(0, -1) }), asked: asked(questions, answers, i) }
              break
            }
            if (outer[v] < 0) {
              answers.push(false)
              yield { at: 'out', say: `${v === b ? `Box ${b} is the crate itself` : `This is the crate ${v}`}, nothing is around it. Box ${a} was not on the way, so it can stay closed. No.`, vars: { a, b, v }, tree: tree({ pair: seen, bad: [a] }), asked: asked(questions, answers, i) }
              break
            }
            yield { at: v === b ? ['ask', 'go'] : 'go', say: v === b ? `Must ${a} be opened for ${b}? Look for ${a} on the way from ${b} outwards. Around ${b} is box ${outer[v]}.` : `${v} is not ${a} either. Around it is box ${outer[v]}.`, vars: { a, b, v }, tree: tree({ now: [v], pair: seen.slice(0, -1) }), asked: asked(questions, answers, i) }
          }
        }
        return answers
      },
      code: {
        python: `
def must_be_opened(outer, questions):
    def on_the_way(a, v):
        while v >= 0:
            if v == a:
                return True               #@ same
            v = outer[v]                  #@ go
        return False                      #@ out

    return [on_the_way(a, b) for a, b in questions]   #@ ask
`,
        js: `
function mustBeOpened(outer, questions) {
  function onTheWay(a, v) {
    while (v >= 0) {
      if (v === a) return true;                     //@ same
      v = outer[v];                                 //@ go
    }
    return false;                                   //@ out
  }
  return questions.map(([a, b]) => onTheWay(a, b)); //@ ask
}
`,
        java: `
class Solution {
  static boolean[] mustBeOpened(int[] outer, int[][] questions) {
    boolean[] answer = new boolean[questions.length];
    for (int i = 0; i < questions.length; i++) {
      answer[i] = onTheWay(outer, questions[i][0], questions[i][1]);   //@ ask
    }
    return answer;
  }

  static boolean onTheWay(int[] outer, int a, int v) {
    while (v >= 0) {
      if (v == a) return true;                      //@ same
      v = outer[v];                                 //@ go
    }
    return false;                                   //@ out
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool onTheWay(const vector<int>& outer, int a, int v) {
  while (v >= 0) {
    if (v == a) return true;                        //@ same
    v = outer[v];                                   //@ go
  }
  return false;                                     //@ out
}

vector<bool> mustBeOpened(const vector<int>& outer, const vector<vector<int>>& questions) {
  vector<bool> answer;
  for (const vector<int>& q : questions) answer.push_back(onTheWay(outer, q[0], q[1]));   //@ ask
  return answer;
}
`,
      },
    },
    {
      id: 'answer-while-unpacking',
      name: 'Answer while everything is unpacked once',
      time: 'O(n + q)', space: 'O(n + q)',
      cost: 'Each box is opened once and closed once, each question is looked at once when its box `b` is opened.',
      idea: [
        'Unpack everything once: open a box, deal with all boxes in it one after the other, then close it. For each box note whether it stands open right now.',
        'At the moment when `b` is opened, exactly the boxes around it stand open, and `b` itself. So look at that moment whether `a` is open.',
        'For that, sort the questions beforehand: each one waits at its box `b`.',
      ],
      right: 'A box is closed only after everything in it is done. So as long as we are at `b`, all boxes around it are still open. A box that stands beside them is either closed again already or was not opened yet. So “open” and “around `b`” mean the same at this moment.',
      use: 'When all questions are known from the start. One mark for each box is enough, and the way of thinking helps with many other questions about trees.',
      views: { tree: { type: 'tree', label: 'in blue the boxes that stand open' }, asked: ASKED },
      *steps({ outer, questions }) {
        const { tree, content, crate } = boxes(outer), answers = questions.map(() => null), open = [], done = []
        const draw = (at, say, tone, vars = {}, i) => ({ at, say, vars, tree: tree({ kept: [...done], pair: [...open], ...tone }), asked: asked(questions, answers, i) })
        yield draw('wait', 'Every question waits at its second box, b. When we open b, we look whether a stands open.', {})
        function* unpack(v) {
          open.push(v)
          yield draw('open', `Open ${v}${content[v].length ? '' : ', there is no box in it'}. ${open.length === 1 ? 'It is the only open one.' : `Open are now ${open.join(', ')}.`}`, { now: [v] }, { v })
          for (const [i, [a, b]] of questions.entries()) {
            if (b !== v) continue
            answers[i] = open.includes(a)
            yield draw('answer', a === b ? `Must ${a} be opened for ${b}? It is the same box, opened a moment ago. Yes.` : answers[i] ? `Must ${a} be opened for ${b}? Box ${a} stands open. That can only be because ${b} is in it. Yes.` : `Must ${a} be opened for ${b}? Box ${a} is ${done.includes(a) ? 'closed again already' : 'not opened yet'}. So ${b} does not stand in it. No.`, { [answers[i] ? 'good' : 'bad']: [a], ...(a === b ? {} : { now: [v] }) }, { v, a }, i)
          }
          for (const w of content[v]) yield* unpack(w)
          open.pop()
          done.push(v)
          yield draw('close', `${content[v].length ? `All boxes in ${v} are done. Close ${v}.` : `Close ${v} again.`} ${open.length ? '' : 'Everything is unpacked, and every question has met its answer.'}`.trim(), {}, { v })
        }
        yield* unpack(crate)
        return answers
      },
      code: {
        python: `
def must_be_opened(outer, questions):
    n = len(outer)
    content, waiting = [[] for _ in range(n)], [[] for _ in range(n)]
    for i in range(n - 1, -1, -1):
        if outer[i] >= 0:
            content[outer[i]].append(i)
    for i, (a, b) in enumerate(questions):
        waiting[b].append(i)              #@ wait

    is_open, answer = [False] * n, [False] * len(questions)
    todo = [outer.index(-1)]
    while todo:
        v = todo.pop()
        if v < 0:                         # -1 - v means: close box v
            is_open[-1 - v] = False       #@ close
            continue
        is_open[v] = True                 #@ open
        for i in waiting[v]:
            answer[i] = is_open[questions[i][0]]     #@ answer
        todo.append(-1 - v)
        todo.extend(content[v])
    return answer
`,
        js: `
function mustBeOpened(outer, questions) {
  const n = outer.length, content = outer.map(() => []), waiting = outer.map(() => []);
  for (let i = n - 1; i >= 0; i--) if (outer[i] >= 0) content[outer[i]].push(i);
  questions.forEach(([a, b], i) => waiting[b].push(i));   //@ wait

  const isOpen = Array(n).fill(false), answer = [];
  const todo = [outer.indexOf(-1)];
  while (todo.length) {
    const v = todo.pop();
    if (v < 0) {                                    // -1 - v means: close box v
      isOpen[-1 - v] = false;                       //@ close
      continue;
    }
    isOpen[v] = true;                               //@ open
    for (const i of waiting[v]) answer[i] = isOpen[questions[i][0]];   //@ answer
    todo.push(-1 - v);
    for (const w of content[v]) todo.push(w);
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] mustBeOpened(int[] outer, int[][] questions) {
    int n = outer.length, end = 0;
    List<List<Integer>> content = new ArrayList<>(), waiting = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      content.add(new ArrayList<>());
      waiting.add(new ArrayList<>());
    }
    int[] todo = new int[2 * n];
    for (int i = n - 1; i >= 0; i--) {
      if (outer[i] < 0) todo[end++] = i;
      else content.get(outer[i]).add(i);
    }
    for (int i = 0; i < questions.length; i++) waiting.get(questions[i][1]).add(i);   //@ wait

    boolean[] isOpen = new boolean[n], answer = new boolean[questions.length];
    while (end > 0) {
      int v = todo[--end];
      if (v < 0) {                                  // -1 - v means: close box v
        isOpen[-1 - v] = false;                     //@ close
        continue;
      }
      isOpen[v] = true;                             //@ open
      for (int i : waiting.get(v)) answer[i] = isOpen[questions[i][0]];   //@ answer
      todo[end++] = -1 - v;
      for (int w : content.get(v)) todo[end++] = w;
    }
    return answer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> mustBeOpened(const vector<int>& outer, const vector<vector<int>>& questions) {
  int n = outer.size();
  vector<vector<int>> content(n), waiting(n);
  vector<int> todo;
  for (int i = n - 1; i >= 0; i--) {
    if (outer[i] < 0) todo.push_back(i);
    else content[outer[i]].push_back(i);
  }
  for (size_t i = 0; i < questions.size(); i++) waiting[questions[i][1]].push_back(i);   //@ wait

  vector<bool> isOpen(n), answer(questions.size());
  while (!todo.empty()) {
    int v = todo.back();
    todo.pop_back();
    if (v < 0) {                                    // -1 - v means: close box v
      isOpen[-1 - v] = false;                       //@ close
      continue;
    }
    isOpen[v] = true;                               //@ open
    for (int i : waiting[v]) answer[i] = isOpen[questions[i][0]];   //@ answer
    todo.push_back(-1 - v);
    for (int w : content[v]) todo.push_back(w);
  }
  return answer;
}
`,
      },
    },
    {
      id: 'times-of-opening-and-closing',
      name: 'Note when each box is opened and closed',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'Unpacking once takes 2 · n moments. After that each question is answered with two comparisons.',
      idea: [
        'Unpack everything once, as before, and let a clock run. It goes on by 1 with each opening and each closing. Note both times for every box.',
        'If `b` stands in `a`, then `a` is opened before `b` and closed after it: the time of `b` lies inside of the time of `a`. If they stand side by side, one is closed before the other is opened.',
        'So for each question compare the two times of `a` with those of `b`.',
      ],
      right: 'The times of two boxes never overlap by halves, because a box is closed only when all boxes in it are closed. So there are two possibilities: one time lies inside of the other, and then the boxes stand in each other. Or both times are apart, and then neither stands in the other.',
      use: 'When questions come in one by one, without end. The two numbers for each box also turn a part of a tree into a part of a list, which other methods build on.',
      views: { tree: { type: 'tree', label: 'in blue the boxes that stand open' }, times: { type: 'intervals', label: 'when each box stands open' }, asked: ASKED },
      *steps({ outer, questions }) {
        const { tree, content, crate, deep, order } = boxes(outer), n = outer.length, answers = [], opened = Array(n).fill(null), closed = Array(n).fill(null), open = [], done = []
        let clock = 0
        const bar = (v) => [opened[v], closed[v] ?? Math.max(clock, opened[v]), `${v}`]
        const draw = (at, say, tone, vars, i) => {
          const there = order.filter((v) => opened[v] !== null), mark = tone ?? { kept: [...done], pair: [...open] }
          return { at, say, vars, tree: tree(mark), times: { bars: there.map(bar), row: there.map((v) => deep[v]), tone: Object.fromEntries(Object.entries(mark).map(([k, list]) => [k, list.map((v) => there.indexOf(v)).filter((x) => x >= 0)])) }, asked: asked(questions, answers, i) }
        }
        const mark = (extra) => ({ kept: [...done], pair: [...open], ...extra })
        function* unpack(v) {
          opened[v] = ++clock
          open.push(v)
          if (!content[v].length) {
            closed[v] = ++clock
            yield draw(['open', 'close'], `Open ${v} at ${opened[v]}. There is no box in it, so close it at ${closed[v]}.`, mark({ now: [v] }), { v, clock })
          } else {
            yield draw('open', v === crate ? `Unpack everything once and let a clock count each opening and closing. The crate ${v} is opened at 1.` : `Open ${v} at ${opened[v]}. Box ${outer[v]} is still open, so ${v} lies inside of its time.`, mark({ now: [v] }), { v, clock })
            for (const w of content[v]) yield* unpack(w)
            closed[v] = ++clock
            yield draw('close', `All in ${v} is done. Close ${v} at ${closed[v]}.`, mark({ now: [v] }), { v, clock })
          }
          open.pop()
          done.push(v)
        }
        yield* unpack(crate)
        for (const [i, [a, b]] of questions.entries()) {
          const yes = opened[a] <= opened[b] && closed[b] <= closed[a], turned = opened[b] < opened[a] && closed[a] < closed[b]
          answers.push(yes)
          yield draw('ask', a === b ? `Must ${a} be opened for ${b}? The same box and the same time. Yes.` : `Must ${a} be opened for ${b}? ${a} was open from ${opened[a]} to ${closed[a]}, ${b} from ${opened[b]} to ${closed[b]}. ${yes ? `So ${b} came while ${a} was open. Yes.` : turned ? `It is the other way round, ${a} lies inside of ${b}. No.` : 'These times are apart. No.'}`, a === b ? { good: [a] } : { [yes ? 'good' : 'bad']: [a], now: [b] }, { a, b }, i)
        }
        return answers
      },
      code: {
        python: `
def must_be_opened(outer, questions):
    n = len(outer)
    content = [[] for _ in range(n)]
    for i in range(n - 1, -1, -1):
        if outer[i] >= 0:
            content[outer[i]].append(i)

    opened, closed, clock = [0] * n, [0] * n, 0
    todo = [outer.index(-1)]
    while todo:
        v = todo.pop()
        clock += 1
        if v < 0:                         # -1 - v means: close box v
            closed[-1 - v] = clock        #@ close
            continue
        opened[v] = clock                 #@ open
        todo.append(-1 - v)
        todo.extend(content[v])

    return [opened[a] <= opened[b] and closed[b] <= closed[a]    #@ ask
            for a, b in questions]
`,
        js: `
function mustBeOpened(outer, questions) {
  const n = outer.length, content = outer.map(() => []);
  for (let i = n - 1; i >= 0; i--) if (outer[i] >= 0) content[outer[i]].push(i);

  const opened = Array(n).fill(0), closed = Array(n).fill(0);
  const todo = [outer.indexOf(-1)];
  let clock = 0;
  while (todo.length) {
    const v = todo.pop();
    clock++;
    if (v < 0) {                                    // -1 - v means: close box v
      closed[-1 - v] = clock;                       //@ close
      continue;
    }
    opened[v] = clock;                              //@ open
    todo.push(-1 - v);
    for (const w of content[v]) todo.push(w);
  }

  return questions.map(([a, b]) =>
    opened[a] <= opened[b] && closed[b] <= closed[a]);   //@ ask
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] mustBeOpened(int[] outer, int[][] questions) {
    int n = outer.length, end = 0, clock = 0;
    List<List<Integer>> content = new ArrayList<>();
    for (int i = 0; i < n; i++) content.add(new ArrayList<>());
    int[] todo = new int[2 * n], opened = new int[n], closed = new int[n];
    for (int i = n - 1; i >= 0; i--) {
      if (outer[i] < 0) todo[end++] = i;
      else content.get(outer[i]).add(i);
    }

    while (end > 0) {
      int v = todo[--end];
      clock++;
      if (v < 0) {                                  // -1 - v means: close box v
        closed[-1 - v] = clock;                     //@ close
        continue;
      }
      opened[v] = clock;                            //@ open
      todo[end++] = -1 - v;
      for (int w : content.get(v)) todo[end++] = w;
    }

    boolean[] answer = new boolean[questions.length];
    for (int i = 0; i < answer.length; i++) {
      int a = questions[i][0], b = questions[i][1];
      answer[i] = opened[a] <= opened[b] && closed[b] <= closed[a];   //@ ask
    }
    return answer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> mustBeOpened(const vector<int>& outer, const vector<vector<int>>& questions) {
  int n = outer.size(), clock = 0;
  vector<vector<int>> content(n);
  vector<int> todo, opened(n), closed(n);
  for (int i = n - 1; i >= 0; i--) {
    if (outer[i] < 0) todo.push_back(i);
    else content[outer[i]].push_back(i);
  }

  while (!todo.empty()) {
    int v = todo.back();
    todo.pop_back();
    clock++;
    if (v < 0) {                                    // -1 - v means: close box v
      closed[-1 - v] = clock;                       //@ close
      continue;
    }
    opened[v] = clock;                              //@ open
    todo.push_back(-1 - v);
    for (int w : content[v]) todo.push_back(w);
  }

  vector<bool> answer;
  for (const vector<int>& q : questions) {
    answer.push_back(opened[q[0]] <= opened[q[1]] && closed[q[1]] <= closed[q[0]]);   //@ ask
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at the box directly around',
      js: `
function mustBeOpened(outer, questions) {
  return questions.map(([a, b]) => a === b || outer[b] === a);
}
`,
    },
    {
      name: 'Says yes in both directions',
      js: `
function mustBeOpened(outer, questions) {
  const inside = (a, v) => {
    while (v >= 0) {
      if (v === a) return true;
      v = outer[v];
    }
    return false;
  };
  return questions.map(([a, b]) => inside(a, b) || inside(b, a));
}
`,
    },
    {
      name: 'Compares only how deep the boxes stand',
      js: `
function mustBeOpened(outer, questions) {
  const content = outer.map(() => []), deep = outer.map(() => 0), order = [outer.indexOf(-1)];
  outer.forEach((p, i) => { if (p >= 0) content[p].push(i); });
  for (const v of order) for (const w of content[v]) { deep[w] = deep[v] + 1; order.push(w); }
  return questions.map(([a, b]) => a === b || deep[a] < deep[b]);
}
`,
    },
    {
      name: 'Says no for one and the same box',
      js: `
function mustBeOpened(outer, questions) {
  return questions.map(([a, b]) => {
    let v = outer[b];
    while (v >= 0 && v !== a) v = outer[v];
    return v === a;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Only one step outwards', text: 'Box `b` may stand several boxes deep in `a`. The entry in `outer` names only the next one. Go on until you meet `a` or are out of the crate.', wrong: 'Looks only at the box directly around', shows: { outer: [-1, 0, 1], questions: [[0, 2]] } },
    { title: 'Mixing up inner and outer', text: 'The question has a direction. If `a` stands in `b`, you can open `b` without touching `a`. With times: `a` has to be opened first and closed last.', wrong: 'Says yes in both directions', shows: { outer: [-1, 0], questions: [[1, 0]] } },
    { title: 'Comparing only the depth', text: 'A box that stands less deep need not be around the other one, it can belong to another branch. Depth says how far out a box is, not where.', wrong: 'Compares only how deep the boxes stand', shows: { outer: [-1, 0, 0, 1], questions: [[2, 3]] } },
    { title: 'Forgetting that a and b can be equal', text: 'Here the answer for the same box is yes. Begin the way outwards at `b` itself, and compare the times with “at most”, not with “less than”.', wrong: 'Says no for one and the same box', shows: { outer: [-1], questions: [[0, 0]] } },
  ],
  questions: [
    { q: 'What is an ancestor of a node?', a: 'Every node on the way from it up to the root: its parent, the parent of the parent, and so on. The other direction is called descendant. Many texts count a node among its own ancestors, some do not, so look at how the question is meant.' },
    { q: 'Is one of the two times enough?', a: 'The time of opening alone is not. A box beside `a` that comes later is opened after it too. You need to know when `a` ends. Instead of the closing time you can also note how many boxes stand in `a`, at any depth. Each of them takes two moments, so `a` is closed 2 · number + 1 moments after it is opened.' },
    { q: 'What does the -1 - v in the list mean?', a: 'It is a note to ourselves: close box v when everything put on the list after it is done. As box numbers are never negative, such notes can be told apart from boxes. For box 0 the note is -1, for box 5 it is -6.' },
    { q: 'What if boxes are moved in between?', a: 'Then the times are no longer right, and unpacking again costs O(n). If that happens often and boxes do not stand deep, going outwards is better. For very many changes there are special trees that can be cut and joined.' },
    { q: 'Where else is this used?', a: 'With the times every subtree becomes one stretch of a list. Then a question like “how much weigh all things in this box” turns into the sum of a stretch, and for that there are fast methods.' },
  ],
  related: ['k-th-node-above', 'common-ancestor-for-many-pairs', 'size-of-every-subtree', 'are-the-brackets-closed-properly'],
}
