const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const NAMES = 'ABCDEFGH'
const FIRST = [[4, 2], [0, 5], [2, 5], [1, 6], [4, 5], [6, 0]], PLACES = [[1.2, 1.2], [3.4, 1.2], [1.2, 0], [4.4, 0.6], [0, 0], [0, 1.2], [2.3, 1.2]]
const spots = (n, meetings) => (n === 7 && String(meetings) === String(FIRST) ? { pos: PLACES } : {})
const top = (up, x) => { while (up[x] !== x) x = up[x]; return x }
// Smaller group under the larger one, as in the best way. For the drawing: the finished trees, and a place for everybody in them.
function hang(n, meetings) {
  const up = range(0, n), size = Array(n).fill(1), since = Array(n).fill(0)
  meetings.forEach(([a, b], i) => {
    let large = top(up, a), small = top(up, b)
    if (large === small) return
    if (size[large] < size[small]) [large, small] = [small, large]
    up[small] = large; size[large] += size[small]; since[small] = i + 1
  })
  const pos = []
  let leaf = 0
  const place = (x, depth) => { const xs = range(0, n).filter((y) => y !== x && up[y] === x).map((y) => place(y, depth + 1)), at = xs.length ? (xs[0] + xs.at(-1)) / 2 : leaf++; pos[x] = [at, depth]; return at }
  range(0, n).filter((x) => up[x] === x).forEach((x) => place(x, 0))
  return { up, since, pos }
}
// Groups of two, four, eight and so on: the trees get as high as they can
const doubling = (n) => { const meetings = []; for (let step = 1; step < n; step *= 2) for (let x = 0; x + step < n; x += 2 * step) meetings.push([x, x + step]); return meetings }
// The first k meetings as numbered lines. Who meets again gets no second line.
const lines = (meetings, k) => { const seen = new Set(); return meetings.slice(0, k).flatMap(([a, b], i) => { const key = `${Math.min(a, b)},${Math.max(a, b)}`; if (seen.has(key)) return []; seen.add(key); return [[a, b, i + 1]] }) }
const ask = (r, n, k) => r.list(k, () => [r.int(0, n - 1), r.int(0, n - 1)])

// The best way with one line changed, for the wrong answers
const changed = ({ shorten = '', mark = 'i + 1', same = '', first = 'since[a] > since[b]' }) => `
function connectedSince(n, meetings, questions) {
  const parent = Array.from({ length: n }, (_, x) => x), size = Array(n).fill(1), since = Array(n).fill(Infinity);
  const top = (x) => { let y = x; while (parent[y] !== y) y = parent[y]; ${shorten} return y; };
  meetings.forEach(([a, b], i) => {
    let large = top(a), small = top(b);
    if (large === small) return;
    if (size[large] < size[small]) [large, small] = [small, large];
    parent[small] = large; size[large] += size[small]; since[small] = ${mark};
  });
  return questions.map(([a, b]) => {
    ${same}
    let moment = 0;
    while (a !== b) {
      if (${first}) [a, b] = [b, a];
      if (since[a] === Infinity) return -1;
      moment = since[a];
      a = parent[a];
    }
    return moment;
  });
}
`

export default {
  rank: 15011,
  title: 'Since when are two people connected',
  known: ['union by size', 'union-find without path compression', 'small to large'],
  also: ['earliest time two nodes are connected', 'road queries over time', 'kruskal reconstruction tree', 'persistent union-find'],
  level: 'hard',
  sections: ['offline-methods', 'tree-techniques'],
  parts: { 'graph-search': 'union-find', 'offline-methods': 'offline-union-find', 'tree-techniques': 'paths-between-nodes' },
  tags: ['union-find', 'tree', 'offline queries'],
  topics: ['dsu', 'trees', 'graphs'],
  about: 'In a new street strangers become friends, one pair after another. From which meeting on can a message get from one person to another?',

  task: [
    'In a new street live `n` people, numbered from 0 to `n - 1`, and at first nobody knows anybody. Then two of them meet at a time, in the order of the list `meetings`. Those who have met can pass on messages to each other from then on.',
    'Each entry `[a, b]` in `questions` asks: after which meeting can a message get from `a` to `b` for the first time, straight or by way of others? Return the answers as a list in the order of the questions.',
    'The meetings are counted from 1. If a message can never get from `a` to `b`, the answer is -1. If both are the same person, it is 0.',
  ],
  call: {
    name: 'connectedSince',
    takes: {
      n: { type: 'int', label: 'People', min: 1, max: 60000, most: 8 },
      meetings: { type: 'int[][]', label: 'Who meets whom, in order', min: 0, max: 59999, least: 0, upTo: 60000, most: 9 },
      questions: { type: 'int[][]', label: 'Pairs to ask about', min: 0, max: 59999, least: 1, upTo: 60000, most: 6 },
    },
    gives: 'int[]',
    valid({ n, meetings, questions }) {
      if (meetings.some((x) => x.length !== 2 || x[0] === x[1])) return 'Each meeting needs two different people, such as [0, 1].'
      if (questions.some((x) => x.length !== 2)) return 'Each question needs two people, such as [0, 1].'
      const far = [...meetings, ...questions].flat().find((x) => x >= n)
      if (far !== undefined) return `There is no person ${far}. With ${n} people the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 7, meetings: FIRST, questions: [[5, 2], [6, 5], [0, 3], [5, 0]] }, out: [3, 6, -1, 2], why: '5 and 2 meet themselves, third in the list. 6 and 5 are connected by way of 0, when 6 and 0 meet. Nobody ever meets person 3.' },
    { in: { n: 3, meetings: [[2, 1], [1, 2], [0, 1]], questions: [[2, 1], [2, 0], [0, 0]] }, out: [1, 3, 0], why: 'The second meeting changes nothing, as 1 and 2 know each other since the first.' },
    { in: { n: 4, meetings: [[0, 1], [2, 3]], questions: [[1, 2], [3, 2]] }, out: [-1, 2], why: 'There are two pairs in the end, and no message gets from one to the other.' },
  ],
  limits: [
    { is: '1 to 60,000 people', so: 'The group of a person has to be found in a few steps, not by walking through the street.' },
    { is: '0 to 60,000 meetings', met: ({ meetings }) => meetings.length === 60000 },
    { is: '1 to 60,000 questions', met: ({ questions }) => questions.length === 60000, so: 'With one look at all meetings for each question it would be 3.6 billion looks.' },
  ],
  hints: [
    'For a single question you would add the meetings one by one until both are in the same group. What is done again and again when there are many questions?',
    'Join groups by hanging one under the other, and write the number of the meeting on the new arrow. What do the numbers on the way upwards look like?',
    'The trees stay low if the smaller group always goes under the larger one. Then a question can climb from both people until they meet. Who should climb first?',
  ],
  asks: {
    views: { street: { type: 'graph', label: 'lines: the meetings, numbered in order' } },
    *steps({ n, meetings }) {
      const draw = (say, k, tone = {}, lit = {}) => ({ say, street: { nodes: range(0, n), ...spots(n, meetings), edges: lines(meetings, k), tone, paths: lit } })
      yield draw('Seven people, and nobody knows anybody. Since when can a message get from 5 to 2?', 0, { now: [5, 2] })
      yield draw('Meetings 1 and 2: 4 with 2, and 0 with 5. These are two groups, so it cannot yet.', 2, { now: [5, 2], pair: [4, 0] })
      yield draw('Meeting 3 joins them: 2 and 5 meet. The answer to the first question is 3.', 3, { good: [5, 2] }, { good: [[2, 5]] })
      yield draw('Meeting 4 brings 1 and 6 together. Meeting 5 changes nothing: 4 and 5 have been in one group before.', 5, { bad: [4, 5] }, { bad: [[4, 5]] })
      yield draw('From 6 to 5 a message gets by way of 0, since meeting 6. The two themselves never meet.', 6, { good: [6, 0, 5] }, { good: [[6, 0], [0, 5]] })
      yield draw('3 never meets anybody, so the answer for 0 and 3 is −1. All answers together: 3, 6, −1, 2.', 6, { bad: [3], now: [0] })
    },
  },
  hidden: [
    { name: 'Alone in the street', in: { n: 1, meetings: [], questions: [[0, 0]] }, breaks: 'Expecting at least one meeting. Nobody has to meet so that a person knows their own message.' },
    { name: 'The same person, then a meeting', in: { n: 2, meetings: [[0, 1]], questions: [[1, 1], [0, 1]] }, breaks: 'Adding a meeting first and testing afterwards. Then the answer for 1 and 1 is 1 instead of 0.', catches: ['Tests only after a meeting was added'] },
    { name: 'They meet twice', in: { n: 2, meetings: [[1, 0], [0, 1]], questions: [[0, 1], [1, 0]] }, breaks: 'Writing down the last meeting of a pair. They can talk since the first one.', catches: ['Counts the meetings from 0'] },
    { name: 'They meet when it is old news', in: { n: 3, meetings: [[0, 1], [1, 2], [0, 2]], questions: [[0, 2], [2, 0]] }, breaks: 'Looking for the meeting of exactly these two. It is the third, but by way of 1 a message gets there after the second.', catches: ['Looks for the meeting of these two'] },
    { name: 'Two groups of two', in: { n: 4, meetings: [[0, 1], [2, 3], [0, 2]], questions: [[1, 3], [3, 1], [1, 2]] }, breaks: 'Looking at the way upwards from one person only. On one side the arrow says 1, and only the other side has the 3.', catches: ['Climbs from the first person only'] },
    { name: 'Asked again after a shortcut', in: { n: 5, meetings: [[0, 1], [2, 3], [1, 3], [4, 3]], questions: [[3, 0], [3, 2], [4, 3]] }, breaks: 'Hanging 3 straight under the head of its group. Its arrow still says 2, but it came to this group with meeting 3.', catches: ['Shortens the ways'] },
    { name: 'Nobody meets', in: { n: 3, meetings: [], questions: [[0, 1], [2, 2], [2, 0]] }, breaks: 'Returning 0 for people who are never connected. Only a question about the same person gets 0.' },
    { name: 'The last meeting counts', in: { n: 6, meetings: [[0, 1], [1, 2], [3, 4], [4, 5], [5, 0]], questions: [[2, 3], [0, 2], [3, 5]] }, breaks: 'Stopping one meeting too early. 2 and 3 are only connected by the very last one.', catches: ['Counts the meetings from 0', 'Climbs from the first person only'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Beginning anew for each question. That is 60,000 times up to 60,000 meetings.', catches: ['anew-for-each-question', 'Shortens the ways'] },
    { name: 'Largest size, everybody meets the next', size: 60000, make: (r, n) => ({ n, meetings: range(1, n).map((x) => [x - 1, x]), questions: ask(r, n, n) }), breaks: 'Hanging groups together without looking at their size. The tree becomes one chain of 60,000 people, and each question climbs it.', catches: ['anew-for-each-question', 'Looks for the meeting of these two'] },
    { name: 'Largest size, groups that double', size: 60000, make: 'worst', breaks: 'Looking at one side only. Here the trees are as high as they can be, and the last arrow is on either side.', catches: ['anew-for-each-question', 'Climbs from the first person only'] },
    { name: 'Largest size, two halves of the street', size: 60000, make: (r, n, h = n >> 1) => ({ n, meetings: [...r.shuffle([...range(1, h).map((x) => [r.int(0, x - 1), x]), ...range(h + 1, n).map((x) => [r.int(h, x - 1), x])]), [0, 1], [n - 1, 0]], questions: r.list(n, () => r.shuffle([r.int(0, h - 1), r.int(h, n - 1)])) }), want: ({ meetings, questions }) => questions.map(() => meetings.length), breaks: 'Stopping before the last meeting. Every question is about both halves, and only meeting 60,000 joins them.', catches: ['anew-for-each-question', 'Counts the meetings from 0'] },
    { name: 'Largest size, never connected', size: 60000, make: (r, n, h = n >> 1) => ({ n, meetings: r.list(n, () => { const low = r.chance(0.5), a = low ? r.int(0, h - 1) : r.int(h, n - 1), b = low ? r.int(0, h - 1) : r.int(h, n - 1); return a === b ? [a, a > (low ? 0 : h) ? a - 1 : a + 1] : [a, b] }), questions: r.list(n, () => [r.int(0, h - 1), r.int(h, n - 1)]) }), want: ({ questions }) => questions.map(() => -1), breaks: 'Going through all meetings in vain, for each question again. Nobody of the first half ever meets somebody of the second.', catches: ['anew-for-each-question'] },
  ],
  random(r, n) {
    if (n) return { n, meetings: n < 2 ? [] : r.list(n, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }), questions: ask(r, n, n) }
    const few = r.int(1, 7)
    return { n: few, meetings: few < 2 ? [] : r.list(r.int(0, 8), () => { const a = r.int(0, few - 1); return [a, (a + r.int(1, few - 1)) % few] }), questions: ask(r, few, r.int(1, 5)) }
  },
  worst: (n) => ({ n, meetings: doubling(n), questions: range(0, n).map((x) => [n - 1 - x, (x * 7 + 3) % n]) }),

  approaches: [
    {
      id: 'anew-for-each-question',
      name: 'Add the meetings anew for each question',
      time: 'O(q · (n + m))', space: 'O(n)',
      growth: false,
      cost: 'For each of the q questions all n people begin alone, and up to m meetings are added. With 60,000 of each that is 7.2 billion steps.',
      idea: [
        'For one question play the evening through. At first everybody is a group of their own. Each meeting joins two groups, and after it you test whether `a` and `b` are in the same one.',
        'The first time this is the case, the number of the meeting is the answer. If it never happens, the answer is -1.',
        'To join groups quickly, let each person point to another one of the group. Whoever points to themselves is the head, and two people belong together if they have the same head.',
      ],
      right: 'After k joins two people have the same head exactly if the first k meetings connect them. People who are connected once stay connected. So there is one moment at which the answer turns from no to yes, and going through the meetings in order finds just this one.',
      use: 'For a single question, or to check a faster way.',
      views: { street: { type: 'graph', label: 'the meetings that were needed' } },
      *steps({ n, meetings, questions }) {
        const answer = []
        const draw = (at, say, k, tone = {}, lit = {}) => ({ at, say, vars: {}, street: { nodes: range(0, n), ...spots(n, meetings), edges: lines(meetings, k), tone, paths: lit } })
        for (const [q, [a, b]] of questions.entries()) {
          const up = range(0, n), name = `Question ${NAMES[q] ?? q + 1}, ${a} and ${b}`
          if (a === b) { answer.push(0); yield draw(['begin', 'same'], `${name}: that is the same person, so the answer is 0.`, 0, { good: [a] }); continue }
          let k = 0, before = 0
          while (k < meetings.length && top(up, a) !== top(up, b)) { const [x, y] = meetings[k++]; if (top(up, x) !== top(up, y)) before++; up[top(up, x)] = top(up, y) }
          const group = (x) => range(0, n).filter((y) => top(up, y) === top(up, x))
          if (top(up, a) === top(up, b)) { answer.push(k); yield draw(['begin', 'join', 'found'], `${name}: ${q ? `all begin alone again. Meeting ${k} brings these two into one group.` : `everybody begins alone. With meeting ${k} both are in one group, so the answer is ${k}.`}`, k, { good: [a, b], pair: group(a).filter((x) => x !== a && x !== b) }, { good: [meetings[k - 1]] }) }
          else { answer.push(-1); yield draw(['begin', ...(before ? ['join'] : []), 'never'], `${name}: ${meetings.length ? `after all ${meetings.length} meetings` : 'there are no meetings, and'} they are still in two groups. The answer is −1.`, k, { now: [a, b], pair: group(a).filter((x) => x !== a), kept: group(b).filter((x) => x !== b) }) }
        }
        yield draw('end', `All questions are done. The answers are ${list(answer.map((x) => String(x).replace('-', '−')))}.`, meetings.length)
        return answer
      },
      code: {
        python: `
def connected_since(n, meetings, questions):
    def head(parent, x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def first_moment(a, b):
        parent = list(range(n))                  #@ begin
        if a == b:
            return 0                             #@ same
        for i, (x, y) in enumerate(meetings):
            parent[head(parent, x)] = head(parent, y)    #@ join
            if head(parent, a) == head(parent, b):
                return i + 1                     #@ found
        return -1                                #@ never

    return [first_moment(a, b) for a, b in questions]    #@ end
`,
        js: `
function connectedSince(n, meetings, questions) {
  const parent = Array(n);

  function head(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  function firstMoment(a, b) {
    for (let x = 0; x < n; x++) parent[x] = x;   //@ begin
    if (a === b) return 0;                       //@ same
    for (let i = 0; i < meetings.length; i++) {
      const [x, y] = meetings[i];
      parent[head(x)] = head(y);                 //@ join
      if (head(a) === head(b)) return i + 1;     //@ found
    }
    return -1;                                   //@ never
  }

  return questions.map(([a, b]) => firstMoment(a, b));    //@ end
}
`,
        java: `
class Solution {
  static int head(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int firstMoment(int n, int[][] meetings, int a, int b) {
    int[] parent = new int[n];
    for (int x = 0; x < n; x++) parent[x] = x;   //@ begin
    if (a == b) return 0;                        //@ same
    for (int i = 0; i < meetings.length; i++) {
      parent[head(parent, meetings[i][0])] = head(parent, meetings[i][1]);    //@ join
      if (head(parent, a) == head(parent, b)) return i + 1;    //@ found
    }
    return -1;                                   //@ never
  }

  static int[] connectedSince(int n, int[][] meetings, int[][] questions) {
    int[] answer = new int[questions.length];
    for (int q = 0; q < answer.length; q++) {
      answer[q] = firstMoment(n, meetings, questions[q][0], questions[q][1]);
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int head(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int firstMoment(int n, const vector<vector<int>>& meetings, int a, int b) {
  vector<int> parent(n);
  iota(parent.begin(), parent.end(), 0);         //@ begin
  if (a == b) return 0;                          //@ same
  for (int i = 0; i < (int)meetings.size(); i++) {
    const int x = head(parent, meetings[i][0]), y = head(parent, meetings[i][1]);
    parent[x] = y;                               //@ join
    if (head(parent, a) == head(parent, b)) return i + 1;    //@ found
  }
  return -1;                                     //@ never
}

vector<int> connectedSince(int n, const vector<vector<int>>& meetings,
                           const vector<vector<int>>& questions) {
  vector<int> answer;
  for (const auto& q : questions) answer.push_back(firstMoment(n, meetings, q[0], q[1]));
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'questions-wait-in-groups',
      name: 'Let the questions wait in the groups',
      time: 'O((n + m + q) · log n)', space: 'O(n + q)',
      growth: false,
      cost: 'A question changes its group only into one that has at least as many waiting. So it is carried at most 16 times for 60,000 questions, and the meetings are gone through a single time.',
      idea: [
        'Turn it round: go through the meetings once and let the **questions** wait. Each question waits with both of its people.',
        'When a meeting joins two groups, a question that waits in both of them has its answer: this meeting. All others go on waiting in the joined group.',
        'To find them it is enough to go through the **shorter** of the two waiting lists. What is not answered there moves over to the longer one.',
      ],
      right: 'A question waits in the group of `a` and in the group of `b`, until these are the same. The first meeting that joins them finds the question in both lists, so also in the shorter one. And each time a question is moved, its list is at least twice as long as before, which cannot happen often.',
      use: 'When all questions are known beforehand. It also works for questions about more than two people.',
      views: { street: { type: 'graph', label: 'the meetings so far' }, waiting: { type: 'grid', look: 'table', label: 'groups and their questions, faded: answered' } },
      *steps({ n, meetings, questions }) {
        const up = range(0, n), waiting = range(0, n).map(() => []), answer = questions.map(([a, b]) => (a === b ? 0 : -1)), name = (q) => NAMES[q] ?? String(q + 1)
        questions.forEach(([a, b], q) => { if (a !== b) { waiting[a].push(q); waiting[b].push(q) } })
        const draw = (at, say, k, tone = {}, lit = {}, mark = {}) => {
          const heads = range(0, n).filter((x) => up[x] === x && waiting[x].length)
          return { at, say, vars: {}, street: { nodes: range(0, n), ...spots(n, meetings), edges: lines(meetings, k), tone, paths: lit }, waiting: heads.length ? { rows: heads.map((x) => waiting[x].map(name)), left: heads.map((x) => range(0, n).filter((y) => top(up, y) === x).join(' ')), tone: Object.fromEntries(Object.entries({ ...mark, gone: range(0, questions.length).filter((q) => answer[q] >= 0 && !(mark.good ?? []).includes(q)) }).map(([t, qs]) => [t, heads.flatMap((x, row) => waiting[x].flatMap((q, c) => (qs.includes(q) ? [[row, c]] : [])))])) } : { rows: [['none']], left: ['waiting'] } }
        }
        yield draw('begin', `${questions.length > 1 ? `The ${questions.length} questions are called ${list(questions.map((_, q) => name(q)))}.` : 'There is one question, A.'} Each waits with both of its people.`, 0)
        for (const [i, [a, b]] of meetings.entries()) {
          let few = top(up, a), many = top(up, b)
          if (few === many) { yield draw('known', `Meeting ${i + 1}: ${a} and ${b} are in one group already. No question can be settled by that.`, i + 1, { gone: [a, b] }, { gone: [[a, b]] }); continue }
          if (waiting[few].length > waiting[many].length) [few, many] = [many, few]
          up[few] = many
          const done = [], moved = []
          for (const q of waiting[few]) { if (answer[q] >= 0) continue; if (top(up, questions[q][0]) === top(up, questions[q][1])) { answer[q] = i + 1; done.push(q) } else { waiting[many].push(q); moved.push(q) } }
          const k = waiting[few].length
          waiting[few] = []
          yield draw(['join', ...(done.length ? ['settle'] : []), ...(moved.length ? ['carry'] : [])], `Meeting ${i + 1}: ${a} and ${b}. ${!k ? 'In one of the two groups nobody waits, so there is nothing to do.' : `${done.length ? `${list(done.map(name))} waited in both groups, so the answer is ${i + 1}.` : ''}${moved.length ? `${done.length ? ' ' : ''}${list(moved.map(name))} ${moved.length > 1 ? 'move' : 'moves'} to the longer list.` : ''}${!done.length && !moved.length ? 'In the shorter list all are answered already.' : ''}`}`, i + 1, { pair: range(0, n).filter((x) => top(up, x) === many && x !== a && x !== b), now: [a, b] }, { now: [[a, b]] }, { good: done, now: moved })
        }
        yield draw('end', `All meetings are over. Who still waits for an answer gets −1. The answers are ${list(answer.map((x) => String(x).replace('-', '−')))}.`, meetings.length)
        return answer
      },
      code: {
        python: `
def connected_since(n, meetings, questions):
    parent = list(range(n))
    waiting = [[] for _ in range(n)]
    answer = [-1] * len(questions)
    for q, (a, b) in enumerate(questions):
        if a == b:
            answer[q] = 0
        else:
            waiting[a].append(q)                 #@ begin
            waiting[b].append(q)                 #@ begin

    def head(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i, (a, b) in enumerate(meetings):
        few, many = head(a), head(b)
        if few == many:
            continue                             #@ known
        if len(waiting[few]) > len(waiting[many]):
            few, many = many, few
        parent[few] = many                       #@ join
        for q in waiting[few]:
            x, y = questions[q]
            if answer[q] < 0 and head(x) == head(y):
                answer[q] = i + 1                #@ settle
            elif answer[q] < 0:
                waiting[many].append(q)          #@ carry
        waiting[few] = []
    return answer                                #@ end
`,
        js: `
function connectedSince(n, meetings, questions) {
  const parent = Array.from({ length: n }, (_, x) => x);
  const waiting = Array.from({ length: n }, () => []);
  const answer = questions.map(([a, b]) => (a === b ? 0 : -1));
  questions.forEach(([a, b], q) => {
    if (a === b) return;
    waiting[a].push(q);                          //@ begin
    waiting[b].push(q);                          //@ begin
  });

  function head(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  meetings.forEach(([a, b], i) => {
    let few = head(a), many = head(b);
    if (few === many) return;                    //@ known
    if (waiting[few].length > waiting[many].length) [few, many] = [many, few];
    parent[few] = many;                          //@ join
    for (const q of waiting[few]) {
      const [x, y] = questions[q];
      if (answer[q] >= 0) continue;
      if (head(x) === head(y)) answer[q] = i + 1;    //@ settle
      else waiting[many].push(q);                //@ carry
    }
    waiting[few] = [];
  });
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int head(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int[] connectedSince(int n, int[][] meetings, int[][] questions) {
    int[] parent = new int[n], answer = new int[questions.length];
    List<List<Integer>> waiting = new ArrayList<>();
    for (int x = 0; x < n; x++) {
      parent[x] = x;
      waiting.add(new ArrayList<>());
    }
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1];
      if (a == b) continue;
      answer[q] = -1;
      waiting.get(a).add(q);                     //@ begin
      waiting.get(b).add(q);                     //@ begin
    }

    for (int i = 0; i < meetings.length; i++) {
      int few = head(parent, meetings[i][0]), many = head(parent, meetings[i][1]);
      if (few == many) continue;                 //@ known
      if (waiting.get(few).size() > waiting.get(many).size()) {
        int keep = few;
        few = many;
        many = keep;
      }
      parent[few] = many;                        //@ join
      for (int q : waiting.get(few)) {
        if (answer[q] >= 0) continue;
        boolean both = head(parent, questions[q][0]) == head(parent, questions[q][1]);
        if (both) answer[q] = i + 1;             //@ settle
        else waiting.get(many).add(q);           //@ carry
      }
      waiting.set(few, new ArrayList<>());
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int head(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

vector<int> connectedSince(int n, const vector<vector<int>>& meetings,
                           const vector<vector<int>>& questions) {
  vector<int> parent(n), answer(questions.size(), 0);
  iota(parent.begin(), parent.end(), 0);
  vector<vector<int>> waiting(n);
  for (int q = 0; q < (int)questions.size(); q++) {
    const int a = questions[q][0], b = questions[q][1];
    if (a == b) continue;
    answer[q] = -1;
    waiting[a].push_back(q);                     //@ begin
    waiting[b].push_back(q);                     //@ begin
  }

  for (int i = 0; i < (int)meetings.size(); i++) {
    int few = head(parent, meetings[i][0]), many = head(parent, meetings[i][1]);
    if (few == many) continue;                   //@ known
    if (waiting[few].size() > waiting[many].size()) swap(few, many);
    parent[few] = many;                          //@ join
    for (int q : waiting[few]) {
      if (answer[q] >= 0) continue;
      bool both = head(parent, questions[q][0]) == head(parent, questions[q][1]);
      if (both) answer[q] = i + 1;               //@ settle
      else waiting[many].push_back(q);           //@ carry
    }
    waiting[few].clear();
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'moments-on-the-arrows',
      name: 'Write the moment on each arrow and climb',
      time: 'O((n + m + q) · log n)', space: 'O(n)',
      growth: false,
      cost: 'A tree of n people is at most log₂ n arrows high, 15 for 60,000. So each meeting and each question climbs 30 arrows at most, and mostly far fewer.',
      idea: [
        'When two groups join, hang the head of the **smaller** group under the head of the larger one, and write the number of the meeting on this arrow. Never change an arrow again.',
        'A head gets its arrow only after all the arrows below it. So the numbers **grow on every way upwards**.',
        'For a question climb from both people until they stand on the same one. Always move the one whose next arrow has the **smaller** number. The last number you pass is the answer. If both have reached a head and these differ, it is -1.',
      ],
      right: 'The two people are connected as soon as all arrows between them exist, so since the largest number on the way between them. Climbing by the smaller number never goes too far: if one of them already stands where the ways meet, its next arrow is younger than all that the other one still has below it. So the other one moves, until both stand together, and the last number is the largest.',
      use: 'When the questions come one after the other and need an answer at once, also in between the meetings.',
      views: { trees: { type: 'graph', directed: true, label: 'an arrow: joined in this meeting' } },
      *steps({ n, meetings, questions }) {
        const { pos } = hang(n, meetings), up = range(0, n), size = Array(n).fill(1), since = Array(n).fill(Infinity), answer = []
        const draw = (at, say, vars, tone = {}, lit = {}) => ({ at, say, vars, trees: { nodes: range(0, n), pos, edges: range(0, n).filter((x) => up[x] !== x).map((x) => [x, up[x], since[x]]), tone, paths: lit } })
        yield draw('begin', 'Everybody is a group of their own, and there are no arrows yet.', {})
        for (const [i, [a, b]] of meetings.entries()) {
          let large = top(up, a), small = top(up, b)
          if (large === small) { yield draw('known', `Meeting ${i + 1}: ${a} and ${b} have the same head, ${large}. Nothing new, no arrow.`, {}, { gone: [a, b], pair: [large] }); continue }
          const even = size[large] === size[small]
          if (size[large] < size[small]) [large, small] = [small, large]
          up[small] = large; since[small] = i + 1
          const text = [a, b].includes(large) && [a, b].includes(small) ? `Meeting ${i + 1}: ${a} and ${b}.` : `Meeting ${i + 1}: ${a} and ${b}. The heads of their groups are ${Math.min(large, small)} and ${Math.max(large, small)}.`
          yield draw('join', `${text} ${even ? `Both groups are equally large, so ${small} goes under ${large}.` : `${small} has the smaller group and goes under ${large}.`}`, {}, { now: [small], pair: [large] }, { now: [[small, large]] })
          size[large] += size[small]
        }
        for (const [q, [p0, q0]] of questions.entries()) {
          let a = p0, b = q0, moment = 0
          const used = [], values = []
          while (a !== b) {
            if (since[a] > since[b]) [a, b] = [b, a]
            if (since[a] === Infinity) break
            moment = since[a]
            used.push([a, up[a]]); values.push(moment)
            a = up[a]
          }
          const name = `${p0} and ${q0}`
          if (p0 === q0) { answer.push(0); yield draw('answer', `Question ${q + 1}, ${name}: both stand on the same person already, so the answer is 0.`, { moment: 0 }, { good: [a] }) }
          else if (a !== b) { answer.push(-1); yield draw([...(used.length ? ['climb'] : []), 'never'], `Question ${q + 1}, ${name}: ${used.length ? 'both climb to the top, but' : 'both are at the top, and'} ${Math.min(a, b)} and ${Math.max(a, b)} are two different heads. The answer is −1.`, { moment }, { bad: [a, b], now: [p0, q0].filter((x) => x !== a && x !== b) }, { now: used }) }
          else { answer.push(moment); yield draw(['climb', 'answer'], `Question ${q + 1}, ${name}: ${q ? '' : 'climb by the smaller number first. '}${values.length > 1 ? `${q ? 'the' : 'The'} arrows are ${list(values)}, and they meet at ${a}.` : `${q ? 'a' : 'A'} single arrow leads from one to the other.`} The answer is ${moment}.`, { moment }, { good: [a], now: [p0, q0].filter((x) => x !== a), pair: [...new Set(used.flat())].filter((x) => x !== a && x !== p0 && x !== q0) }, { now: used.slice(0, -1), good: used.slice(-1) }) }
        }
        return answer
      },
      code: {
        python: `
def connected_since(n, meetings, questions):
    parent, size = list(range(n)), [1] * n       #@ begin
    since = [float('inf')] * n                   #@ begin

    def head(x):
        while parent[x] != x:
            x = parent[x]
        return x

    for i, (a, b) in enumerate(meetings):
        large, small = head(a), head(b)
        if large == small:
            continue                             #@ known
        if size[large] < size[small]:
            large, small = small, large
        parent[small] = large                    #@ join
        since[small] = i + 1                     #@ join
        size[large] += size[small]

    def first_moment(a, b):
        moment = 0
        while a != b:
            if since[a] > since[b]:
                a, b = b, a
            if parent[a] == a:
                return -1                        #@ never
            moment = since[a]                    #@ climb
            a = parent[a]                        #@ climb
        return moment                            #@ answer

    return [first_moment(a, b) for a, b in questions]
`,
        js: `
function connectedSince(n, meetings, questions) {
  const parent = Array.from({ length: n }, (_, x) => x);    //@ begin
  const size = Array(n).fill(1), since = Array(n).fill(Infinity);    //@ begin

  function head(x) {
    while (parent[x] !== x) x = parent[x];
    return x;
  }

  meetings.forEach(([a, b], i) => {
    let large = head(a), small = head(b);
    if (large === small) return;                 //@ known
    if (size[large] < size[small]) [large, small] = [small, large];
    parent[small] = large;                       //@ join
    since[small] = i + 1;                        //@ join
    size[large] += size[small];
  });

  function firstMoment(a, b) {
    let moment = 0;
    while (a !== b) {
      if (since[a] > since[b]) [a, b] = [b, a];
      if (parent[a] === a) return -1;            //@ never
      moment = since[a];                         //@ climb
      a = parent[a];                             //@ climb
    }
    return moment;                               //@ answer
  }

  return questions.map(([a, b]) => firstMoment(a, b));
}
`,
        java: `
import java.util.*;

class Solution {
  static int head(int[] parent, int x) {
    while (parent[x] != x) x = parent[x];
    return x;
  }

  static int firstMoment(int[] parent, int[] since, int a, int b) {
    int moment = 0;
    while (a != b) {
      if (since[a] > since[b]) {
        int keep = a;
        a = b;
        b = keep;
      }
      if (parent[a] == a) return -1;             //@ never
      moment = since[a];                         //@ climb
      a = parent[a];                             //@ climb
    }
    return moment;                               //@ answer
  }

  static int[] connectedSince(int n, int[][] meetings, int[][] questions) {
    int[] parent = new int[n], size = new int[n], since = new int[n];
    Arrays.fill(size, 1);                        //@ begin
    Arrays.fill(since, Integer.MAX_VALUE);       //@ begin
    for (int x = 0; x < n; x++) parent[x] = x;   //@ begin

    for (int i = 0; i < meetings.length; i++) {
      int large = head(parent, meetings[i][0]), small = head(parent, meetings[i][1]);
      if (large == small) continue;              //@ known
      if (size[large] < size[small]) {
        int keep = large;
        large = small;
        small = keep;
      }
      parent[small] = large;                     //@ join
      since[small] = i + 1;                      //@ join
      size[large] += size[small];
    }

    int[] answer = new int[questions.length];
    for (int q = 0; q < answer.length; q++) {
      answer[q] = firstMoment(parent, since, questions[q][0], questions[q][1]);
    }
    return answer;
  }
}
`,
        cpp: `
#include <climits>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int head(const vector<int>& parent, int x) {
  while (parent[x] != x) x = parent[x];
  return x;
}

int firstMoment(const vector<int>& parent, const vector<int>& since, int a, int b) {
  int moment = 0;
  while (a != b) {
    if (since[a] > since[b]) swap(a, b);
    if (parent[a] == a) return -1;               //@ never
    moment = since[a];                           //@ climb
    a = parent[a];                               //@ climb
  }
  return moment;                                 //@ answer
}

vector<int> connectedSince(int n, const vector<vector<int>>& meetings,
                           const vector<vector<int>>& questions) {
  vector<int> parent(n), size(n, 1), since(n, INT_MAX);    //@ begin
  iota(parent.begin(), parent.end(), 0);         //@ begin
  for (int i = 0; i < (int)meetings.size(); i++) {
    int large = head(parent, meetings[i][0]), small = head(parent, meetings[i][1]);
    if (large == small) continue;                //@ known
    if (size[large] < size[small]) swap(large, small);
    parent[small] = large;                       //@ join
    since[small] = i + 1;                        //@ join
    size[large] += size[small];
  }

  vector<int> answer;
  for (const auto& q : questions) {
    answer.push_back(firstMoment(parent, since, q[0], q[1]));
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Shortens the ways', js: changed({ shorten: 'while (parent[x] !== y && x !== y) { const z = parent[x]; parent[x] = y; x = z; }' }) },
    {
      name: 'Looks for the meeting of these two',
      js: `
function connectedSince(n, meetings, questions) {
  const met = new Map();
  meetings.forEach(([a, b], i) => { for (const key of [a * n + b, b * n + a]) if (!met.has(key)) met.set(key, i + 1); });
  return questions.map(([a, b]) => (a === b ? 0 : met.get(a * n + b) ?? -1));
}
`,
    },
    {
      name: 'Climbs from the first person only',
      js: `
function connectedSince(n, meetings, questions) {
  const parent = Array.from({ length: n }, (_, x) => x), size = Array(n).fill(1), since = Array(n).fill(0);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  meetings.forEach(([a, b], i) => {
    let large = top(a), small = top(b);
    if (large === small) return;
    if (size[large] < size[small]) [large, small] = [small, large];
    parent[small] = large; size[large] += size[small]; since[small] = i + 1;
  });
  return questions.map(([a, b]) => {
    if (top(a) !== top(b)) return -1;
    const above = new Set([b]);
    for (let x = b; parent[x] !== x; x = parent[x]) above.add(parent[x]);
    let moment = 0;
    for (let x = a; !above.has(x); x = parent[x]) moment = since[x];
    return moment;
  });
}
`,
    },
    { name: 'Tests only after a meeting was added', js: changed({ same: 'if (a === b) return meetings.length > 0 ? 1 : -1;' }) },
    { name: 'Counts the meetings from 0', js: changed({ mark: 'i' }) },
  ],
  mistakes: [
    { title: 'Shortening the ways as usual', text: 'In most tasks with groups everybody is hung straight under the head to save steps. Here this destroys the answer: the arrow then says when somebody joined an earlier group, not when they came to this head.', wrong: 'Shortens the ways', shows: { n: 4, meetings: [[0, 1], [2, 3], [1, 3], [0, 3]], questions: [[3, 0]] } },
    { title: 'Only one of the two sides', text: 'The arrow that came last can be on the way of either person. Climb from both, and always take the smaller number next.', wrong: 'Climbs from the first person only', shows: { n: 4, meetings: [[0, 1], [2, 3], [0, 2]], questions: [[1, 3]] } },
    { title: 'Waiting for these two to meet', text: 'Most pairs never meet themselves. They are connected through others, and that often happens before they shake hands.', wrong: 'Looks for the meeting of these two', shows: { n: 3, meetings: [[0, 1], [1, 2]], questions: [[0, 2]] } },
    { title: 'Ignoring the sizes', text: 'If the first group always goes under the second one, the answers stay right, but the tree can become a chain. With 60,000 people who each meet the next one, every question climbs up to 60,000 arrows.' },
  ],
  questions: [
    { q: 'Why is the tree never higher than log₂ n?', a: 'A person gets one arrow further from the top only when their group goes under one that is at least as large. So with each new arrow above them their group at least doubles, and for 60,000 people that can happen 15 times.' },
    { q: 'Can the questions come between the meetings?', a: 'Yes, with the arrows. They never change, so a question can be answered at any time. It is then about all meetings so far.' },
    { q: 'What if the meetings have dates instead of numbers?', a: 'Sort them by date and write the date on the arrow. Nothing else changes, and equal dates do no harm.' },
    { q: 'Is binary search another way?', a: 'Yes. For one question ask whether both are connected after half of the meetings, then halve again. If all questions do their halving together, the meetings are gone through 16 times in all.' },
    { q: 'How many people are in the group of a at a certain moment?', a: 'Climb from `a` as long as the arrow is not younger than that moment. At the person where you stop, look up how large the group was then. For this, each head has to keep a list of its sizes with the moments.' },
  ],
  related: ['when-is-everybody-connected', 'largest-line-between-two-nodes', 'are-two-points-in-one-group', 'connected-below-a-limit', 'largest-group-after-each-link'],
}
