const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => (x === Infinity ? '' : x)
const FIRST = [[2, 3, 3], [0, 1, 5], [4, 6, 6], [1, 2, 4], [3, 4, 4], [2, 0, 7], [4, 5, 2], [6, 3, 5]]
const spots = (passages) => (String(passages) === String(FIRST) ? { pos: [[0, 1.5], [0.5, 0], [1.2, 1.5], [2.3, 1.5], [2.9, 0.3], [4, 0], [3.9, 1.5]] } : {})
const picture = (n, passages) => ({ nodes: range(0, n), edges: passages, ...spots(passages) })
const ends = (list) => list.map(([a, b]) => [a, b])
const connected = (n, passages) => parts(n, passages).tree.length === n - 1
// The passages that connect something new, and the ones that close a ring
function parts(n, passages) {
  const group = range(0, n), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v }, tree = [], extra = []
  for (const passage of passages) { const a = find(passage[0]), b = find(passage[1]); if (a === b) extra.push(passage); else { group[a] = b; tree.push(passage) } }
  return { tree, extra }
}
// Shortest lengths from one hall, and for each hall the one before it. Only for small caves
function search(n, passages, start) {
  const best = Array(n).fill(Infinity), before = Array(n).fill(-1), done = Array(n).fill(false), order = []
  best[start] = 0
  for (;;) {
    let v = -1
    for (let w = 0; w < n; w++) if (!done[w] && best[w] < Infinity && (v < 0 || best[w] < best[v])) v = w
    if (v < 0) return { best, before, order }
    done[v] = true
    order.push(v)
    for (const [a, b, length] of passages) for (const [x, y] of [[a, b], [b, a]]) if (x === v && best[v] + length < best[y]) { best[y] = best[v] + length; before[y] = v }
  }
}
const way = (before, goal) => { const list = []; for (let v = goal; before[v] >= 0; v = before[v]) list.push([before[v], v]); return list }
// A cave of n halls: a tree, `extra` more passages, and q questions
function cave(r, n, extra, q, { row = false, length, more = length }) {
  const name = r.shuffle(range(0, n)), passages = range(1, n).map((v) => [name[row ? v - 1 : r.int(0, v - 1)], name[v], length(v)])
  for (let i = 0; i < extra; i++) { const a = r.int(0, n - 1); passages.push([a, (a + r.int(1, n - 1)) % n, more(i)]) }
  return { n, passages: r.shuffle(passages), questions: r.list(q, () => [r.int(0, n - 1), r.int(0, n - 1)]) }
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ meet = '- 2 * far[meeting(a, b)]', over = 'for (const t of tables) best = Math.min(best, t[a] + t[b]);', first = 'far[a] + far[b]', lines = '', take = 'todo.sort((x, y) => x[0] - y[0]).shift()', later = '' }) => `
function caveLengths(n, passages, questions) {
  const group = Array.from({ length: n }, (_, v) => v), find = (v) => { while (group[v] !== v) v = group[v]; return v; };
  const near = group.map(() => []), tree = group.map(() => []), extra = [];
  for (const [a, b, x] of passages) {
    near[a].push([b, x]); near[b].push([a, x]);
    if (find(a) === find(b)) extra.push([a, b, x]); else { group[find(a)] = find(b); tree[a].push([b, x]); tree[b].push([a, x]); }
  }
  const depth = Array(n).fill(-1), far = Array(n).fill(0), up = Array(n).fill(0), order = [0];
  depth[0] = 0;
  for (const v of order) for (const [w, x] of tree[v]) if (depth[w] < 0) { depth[w] = depth[v] + 1; far[w] = far[v] + x; up[w] = v; order.push(w); }
  const meeting = (a, b) => { while (a !== b) { if (depth[a] < depth[b]) b = up[b]; else a = up[a]; } return a; };
  const inTree = (a, b) => far[a] + far[b] - 2 * far[meeting(a, b)];
  const search = (start) => {
    const best = Array(n).fill(Infinity), todo = [[0, start]], seen = Array(n).fill(false);
    best[start] = 0;
    while (todo.length) {
      const [x, v] = ${take};
      if (seen[v]) continue;
      seen[v] = true;
      for (const [w, y] of near[v]) if (!seen[w] && x + y < best[w]) { best[w] = x + y; todo.push([x + y, w]); ${later} }
    }
    return best;
  };
  const tables = extra.map((x) => search(x[0]));
  ${lines}
  return questions.map(([a, b]) => {
    let best = ${first} ${meet};
    ${over}
    return best;
  });
}
`

export default {
  rank: 16027,
  title: 'Many questions in a network with few extra roads',
  known: ['shortest paths in a tree plus k edges', 'lowest common ancestor'],
  also: ['distance queries on an almost-tree', 'small cyclomatic number', 'n + k edges shortest path queries'],
  level: 'very hard',
  sections: ['tree-techniques', 'graph-search'],
  parts: { 'shortest-paths': 'all-pairs' },
  tags: ['shortest path', 'lowest common ancestor', 'tree', 'binary lifting', 'heap'],
  topics: ['dijkstra-bellman', 'trees', 'graph-traversal'],
  about: 'A cave has 30,000 halls and only a handful of ways round. Tell 30,000 visitors how long their way from one hall to another is.',

  task: [
    'A cave has `n` halls, numbered from 0 to `n - 1`. An entry `[a, b, length]` of `passages` is a passage between the halls `a` and `b` that can be walked in both directions. You can get from every hall to every other one.',
    'The cave branches like a tree, and ways round are rare: there are **at most 10 passages more** than the `n - 1` that are needed to connect all halls. Two passages may join the same two halls.',
    'Each entry `[a, b]` of `questions` asks for the length of the shortest way from `a` to `b`. Return the answers in the order of the questions.',
  ],
  call: {
    name: 'caveLengths',
    takes: {
      n: { type: 'int', label: 'Halls', min: 1, max: 30000, most: 8 },
      passages: { type: 'int[][]', label: 'Passages (two halls, length)', min: 0, max: 1000000000, least: 0, upTo: 30009, most: 10 },
      questions: { type: 'int[][]', label: 'Questions (from, to)', min: 0, max: 29999, least: 1, upTo: 30000, most: 5 },
    },
    gives: 'long[]',
    valid({ n, passages, questions }) {
      for (const passage of passages) {
        if (passage.length !== 3) return 'Each passage needs two halls and a length, such as [0, 2, 15].'
        if (passage[0] >= n || passage[1] >= n) return `There is no hall ${Math.max(passage[0], passage[1])}. With ${n} halls the last one is ${n - 1}.`
        if (passage[0] === passage[1]) return `A passage leads from hall ${passage[0]} to itself.`
        if (passage[2] < 1) return 'Each passage is at least 1 long.'
      }
      for (const question of questions) {
        if (question.length !== 2) return 'Each question needs two halls, such as [0, 3].'
        if (question[0] >= n || question[1] >= n) return `There is no hall ${Math.max(question[0], question[1])}. With ${n} halls the last one is ${n - 1}.`
      }
      if (passages.length > n + 9) return `With ${n} halls there can be at most ${n + 9} passages.`
      if (!connected(n, passages)) return 'Some halls cannot be reached from the others. All have to be connected.'
    },
  },
  examples: [
    { in: { n: 7, passages: FIRST, questions: [[0, 6], [5, 6], [1, 6]] }, out: [15, 8, 12], why: 'From 0 to 6 it is best to go 0-2-3-6, with 7 + 3 + 5. From 5 to 6 the way over 4 takes 2 + 6. From 1 to 6 it is 1-2-3-6 with 4 + 3 + 5.' },
    { in: { n: 2, passages: [[0, 1, 9], [1, 0, 4]], questions: [[1, 0], [1, 1]] }, out: [4, 0], why: 'The shorter of the two passages counts. Who stays in hall 1 walks nothing.' },
    { in: { n: 4, passages: [[3, 1, 2], [0, 1, 8], [1, 2, 6]], questions: [[0, 3], [2, 3]] }, out: [10, 8], why: 'Without a way round there is only one way each, and both lead through hall 1.' },
  ],
  limits: [
    { is: '1 to 30,000 halls', so: 'A table for all pairs would need 900 million entries.' },
    { is: '`n - 1` to `n + 9` passages', so: 'So at most 10 passages close a ring. Here is the key to the question.', met: ({ n, passages }) => passages.length === n + 9 },
    { is: '1 to 30,000 questions', so: 'A search through the whole cave for each of them takes billions of steps.' },
    { is: 'Each passage is 1 to 1,000,000,000 long', so: 'A way can be 29,999,000,000,000 long. It needs 64 bits.', met: ({ passages }) => passages.some((x) => x[2] === 1) && passages.some((x) => x[2] === 1000000000) },
  ],
  hints: [
    'If there were no extra passage at all, the cave would be a tree. How do you get the length between two halls there, without walking?',
    'Now take a few extra passages. A shortest way either uses none of them, or it uses at least one. What do you know about it in the second case?',
    'Then it goes through an end of an extra passage. There are at most 10 such passages, so you can afford a full search from one end of each.',
  ],
  asks: {
    views: { cave: { type: 'graph', label: 'halls and passages with their lengths' } },
    *steps({ n, passages }) {
      const draw = (say, paths = {}, tone = {}, vars = {}) => ({ say, vars, cave: { ...picture(n, passages), paths, tone } })
      yield draw('Seven halls and eight passages. Six would be enough to connect the halls, so two are extra.')
      yield draw('The first question: how far is it from 0 to 6? Through 1, 2, 3 and 4 it is 5 + 4 + 3 + 4 + 6 = 22.', { bad: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6]] }, { now: [0], pair: [6] }, { length: 22 })
      yield draw('With 0-2 and 3-6 it is 7 + 3 + 5 = 15. This is the shortest way.', { good: [[0, 2], [2, 3], [3, 6]] }, { now: [0], pair: [6] }, { length: 15 })
      yield draw('From 5 to 6 it is 2 + 6 = 8. Over hall 3 it would be 11.', { good: [[4, 5], [4, 6]] }, { now: [5], pair: [6] }, { length: 8 })
      yield draw('From 1 to 6 it is 4 + 3 + 5 = 12. The answers are 15, 8 and 12.', { good: [[1, 2], [2, 3], [3, 6]] }, { now: [1], pair: [6] }, { length: 12 })
    },
  },
  hidden: [
    { name: 'One hall', in: { n: 1, passages: [], questions: [[0, 0]] }, breaks: 'Going wrong in a cave without passages. The answer is 0.' },
    { name: 'No way round', in: { n: 6, passages: [[2, 0, 3], [2, 1, 4], [2, 3, 5], [3, 4, 6], [3, 5, 7]], questions: [[4, 5], [0, 1], [1, 5], [4, 3]] }, breaks: 'Walking up to hall 0 and down again. 4 and 5 meet in hall 3, so it is 6 + 7 = 13.', catches: ['Always walks over hall 0'] },
    { name: 'The ends are far away', in: { n: 6, passages: [[0, 1, 2], [1, 2, 2], [2, 0, 2], [2, 3, 50], [3, 4, 1], [3, 5, 1]], questions: [[4, 5], [3, 5], [0, 4]] }, breaks: 'Asking only for ways over an extra passage. From 4 to 5 that would be a detour of 100.', catches: ['Looks only at ways over the ends of extra passages', 'Always walks over hall 0'] },
    { name: 'Two short cuts on one way', in: { n: 7, passages: [[0, 1, 10], [1, 2, 10], [2, 3, 10], [3, 4, 10], [4, 5, 10], [5, 6, 10], [0, 2, 1], [3, 6, 1]], questions: [[0, 6], [6, 1], [5, 0]] }, breaks: 'Allowing one extra passage at most. From 0 to 6 both are needed: 1 + 10 + 1.', catches: ['Takes at most one extra passage', 'Never uses an extra passage'] },
    { name: 'Three short cuts in a row', in: { n: 7, passages: [[0, 1, 9], [1, 2, 9], [2, 3, 9], [3, 4, 9], [4, 5, 9], [5, 6, 9], [0, 2, 2], [2, 4, 2], [4, 6, 2]], questions: [[0, 6], [1, 5], [6, 2]] }, breaks: 'Combining two extra passages and stopping there. 0-2-4-6 needs three and takes 6.', catches: ['Takes at most one extra passage', 'Never uses an extra passage'] },
    { name: 'Few passages, long way', in: { n: 5, passages: [[0, 4, 30], [0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2], [1, 3, 20]], questions: [[0, 4], [4, 1], [3, 0]] }, breaks: 'Counting passages in place of lengths. 0-4 is one passage with 30, and the four others take 8.', catches: ['Searches as if all passages were equally long', 'Never uses an extra passage'] },
    { name: 'A long passage first', in: { n: 6, passages: [[3, 0, 40], [0, 1, 1], [1, 2, 1], [3, 2, 1], [3, 4, 1], [4, 5, 7], [5, 0, 30]], questions: [[0, 3], [5, 0], [1, 5], [1, 2]] }, breaks: 'Closing a hall when it is seen for the first time. Hall 3 is next to 0 with 40, but 3 away.', catches: ['Searches as if all passages were equally long', 'Looks only at ways over the ends of extra passages'] },
    { name: 'Three passages side by side', in: { n: 3, passages: [[0, 1, 8], [1, 0, 5], [0, 1, 6], [1, 2, 3]], questions: [[0, 2], [0, 1]] }, breaks: 'Keeping the first passage between two halls. The second one is the shortest.', catches: ['Never uses an extra passage'] },
    { name: 'Three hundred halls', size: 300, make: (r, n) => cave(r, n, 10, 200, { row: true, length: () => r.int(1, 50), more: () => r.int(1, 400) }), breaks: 'Being right only in a small cave. Ten short cuts cross a long row in all ways.' },
    { name: 'Largest size, by chance', size: 30000, make: 'random', breaks: 'A search through the cave for each question, nearly a billion halls in all.', catches: ['every-question'] },
    { name: 'Largest size, one long row', size: 30000, make: 'worst', breaks: 'Walking from hall to hall up to the place where two ways meet. It can be thousands of halls away.', catches: ['every-question'] },
    { name: 'Largest size, longest ways', size: 30000, make: (r, n) => ({ n, passages: [...range(1, n).map((v) => [v - 1, v, 1000000000]).reverse(), ...range(0, 10).map((i) => [i, i + 1, 1000000000])], questions: range(0, n).map((i) => (i % 2 ? [0, n - 1 - (i >> 1)] : [n - 1, i >> 1])) }), want: ({ questions }) => questions.map(([a, b]) => Math.abs(a - b) * 1000000000), breaks: 'Adding up in 32 bits. From one end to the other it is 29,999,000,000,000.', catches: ['every-question'] },
  ],
  random(r, n) {
    if (n) return cave(r, n, 10, n, { length: (v) => (v === 1 ? 1 : v === 2 ? 1000000000 : r.int(1, 1000000000)) })
    const size = r.int(2, 6), alike = ([a, b], [x, y]) => a + b === x + y && a * b === x * y, made = cave(r, size, r.int(0, 3), r.int(1, 4), { row: r.chance(0.6), length: () => r.int(1, 9) })
    const passages = made.passages.filter((x, i, all) => all.slice(0, i).filter((y) => alike(x, y)).length < 2)
    return { ...made, passages }
  },
  worst: (n) => ({ n, passages: [...range(1, n).map((v) => [v - 1, v, 1 + (v % 1000)]).reverse(), ...(n > 40 ? range(1, 11).map((i) => [Math.floor((i * n) / 24), n - 1 - i, 1000000 + i]) : [])], questions: range(0, n).map((i) => (i % 2 ? [0, n - 1 - ((i * 7) % Math.ceil(n / 9))] : [n - 1, (i * 5) % Math.ceil(n / 9)])) }),

  approaches: [
    {
      id: 'every-question',
      name: 'A search for each question',
      time: 'O(q · n log n)', space: 'O(n)', growth: false,
      cost: 'Each of the q questions starts a search with a heap that may go through all n halls before it reaches the goal. For 30,000 questions and 30,000 halls that is up to 900 million halls.',
      idea: [
        'Answer one question after the other. Begin at the first hall with length 0 and always go on from the hall that is nearest to it. A heap hands out this hall.',
        'When a hall comes out of the heap, its length is final. So stop as soon as it is the goal. That there are so few ways round does not matter here.',
      ],
      right: 'All passages are longer than 0. So whatever is still in the heap leads to ways that are at least as long as the one that comes out. Nothing found later can be shorter.',
      use: 'For a few questions, or when each comes with another network.',
      views: { cave: { type: 'graph', label: 'halls, with their length from the start' } },
      *steps({ n, passages, questions }) {
        const answer = []
        yield { at: 'near', say: `There are ${questions.length} questions. Each one starts a search of its own.`, vars: { answer: '[]' }, cave: picture(n, passages) }
        for (const [a, b] of questions) {
          const { best, before, order } = search(n, passages, a), closed = order.slice(0, order.indexOf(b) + 1)
          answer.push(best[b])
          yield { at: ['start', 'goal', ...(closed.length > 1 ? ['on'] : [])], say: a === b ? `From ${a} to ${a} nobody has to walk.` : `From ${a} the halls are closed in the order ${closed.join(', ')}. Hall ${b} is ${best[b]} away.`, vars: { answer: `[${answer.join(', ')}]` }, cave: { ...picture(n, passages), notes: best.map((x, v) => (closed.includes(v) ? x : '')), tone: { now: [a], good: a === b ? [] : [b], kept: closed.filter((v) => v !== a && v !== b) }, paths: { good: way(before, b) } } }
        }
        yield { at: 'end', say: 'All questions have their answer. Every search has seen much the same halls.', vars: { answer: `[${answer.join(', ')}]` }, cave: { ...picture(n, passages), notes: [], tone: {}, paths: {} } }
        return answer
      },
      code: {
        python: `
import heapq


def cave_lengths(n, passages, questions):
    near = [[] for _ in range(n)]                    #@ near
    for a, b, length in passages:
        near[a].append((b, length))                  #@ near
        near[b].append((a, length))                  #@ near

    def search(start, goal):
        best = [float("inf")] * n                    #@ start
        best[start] = 0                              #@ start
        heap = [(0, start)]                          #@ start
        while heap:
            length, v = heapq.heappop(heap)
            if v == goal:
                return length                        #@ goal
            if length > best[v]:
                continue
            for w, more in near[v]:
                if length + more < best[w]:
                    best[w] = length + more          #@ on
                    heapq.heappush(heap, (best[w], w))         #@ on

    return [search(a, b) for a, b in questions]      #@ end
`,
        js: `
// A small heap of pairs, the shortest length on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLeast(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function caveLengths(n, passages, questions) {
  const near = Array.from({ length: n }, () => []);  //@ near
  for (const [a, b, length] of passages) {
    near[a].push([b, length]);                       //@ near
    near[b].push([a, length]);                       //@ near
  }

  function search(start, goal) {
    const best = Array(n).fill(Infinity), heap = [[0, start]]; //@ start
    best[start] = 0;                                 //@ start
    while (heap.length) {
      const [length, v] = takeLeast(heap);
      if (v === goal) return length;                 //@ goal
      if (length > best[v]) continue;
      for (const [w, more] of near[v]) {
        if (length + more < best[w]) {
          best[w] = length + more;                   //@ on
          add(heap, [best[w], w]);                   //@ on
        }
      }
    }
  }

  return questions.map(([a, b]) => search(a, b));    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long search(List<List<int[]>> near, int start, int goal) {
    long[] best = new long[near.size()];
    Arrays.fill(best, Long.MAX_VALUE);               //@ start
    best[start] = 0;                                 //@ start
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, start});                 //@ start
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      long length = top[0];
      int v = (int) top[1];
      if (v == goal) return length;                  //@ goal
      if (length > best[v]) continue;
      for (int[] passage : near.get(v)) {
        int w = passage[0];
        if (length + passage[1] < best[w]) {
          best[w] = length + passage[1];             //@ on
          heap.add(new long[] {best[w], w});         //@ on
        }
      }
    }
    return -1;
  }

  static long[] caveLengths(int n, int[][] passages, int[][] questions) {
    List<List<int[]>> near = new ArrayList<>();      //@ near
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] passage : passages) {
      near.get(passage[0]).add(new int[] {passage[1], passage[2]});    //@ near
      near.get(passage[1]).add(new int[] {passage[0], passage[2]});    //@ near
    }

    long[] answer = new long[questions.length];
    for (int i = 0; i < answer.length; i++) {
      answer[i] = search(near, questions[i][0], questions[i][1]);
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

using Near = vector<vector<pair<int, int>>>;

long long search(const Near& near, int start, int goal) {
  vector<long long> best(near.size(), LLONG_MAX);    //@ start
  best[start] = 0;                                   //@ start
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  heap.push({0, start});                             //@ start
  while (!heap.empty()) {
    auto [length, v] = heap.top();
    heap.pop();
    if (v == goal) return length;                    //@ goal
    if (length > best[v]) continue;
    for (auto [w, more] : near[v]) {
      if (length + more < best[w]) {
        best[w] = length + more;                     //@ on
        heap.push({best[w], w});                     //@ on
      }
    }
  }
  return -1;
}

vector<long long> caveLengths(int n, const vector<vector<int>>& passages,
                              const vector<vector<int>>& questions) {
  Near near(n);                                      //@ near
  for (const auto& passage : passages) {
    near[passage[0]].push_back({passage[1], passage[2]});      //@ near
    near[passage[1]].push_back({passage[0], passage[2]});      //@ near
  }

  vector<long long> answer;
  for (const auto& question : questions) {
    answer.push_back(search(near, question[0], question[1]));
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'few-ends',
      name: 'A tree, and one search for each extra passage',
      time: 'O(k · n log n + q · (k + log n))', space: 'O(n · (k + log n))', growth: false,
      cost: 'k is the number of extra passages, at most 10. That makes 10 searches through 30,000 halls, once. Each question then needs at most about 30 jumps in the tree and 10 looks into a table, together about a million steps.',
      idea: [
        'Go through the passages and set those aside that close a ring. The rest is a tree, with exactly one way between two halls. Hang it from hall 0 and note how far each hall is from there. The way from `a` to `b` goes up to the hall where both ways to the top meet, and down again. So its length is `far[a] + far[b] - 2 · far[meeting]`, and jumps of 1, 2, 4, 8 … steps find the meeting hall quickly.',
        'The true shortest way may also use extra passages. But if it uses one, it goes **through the ends of this passage**. So search the whole cave once from one end of each extra passage, and keep the lengths. A way from `a` to `b` through the end `e` takes at least `length from e to a` plus `length from e to b`.',
        'The answer is the smallest of these few numbers: the way in the tree, and one way through each of the ends.',
      ],
      right: [
        'Each of the numbers belongs to a way that exists, so none is too small. And the shortest way is among them. If it uses no extra passage, it stays in the tree, and there only one way without a detour exists. If it uses one, cut it at the end `e` of this passage. Both pieces are shortest ways themselves, and the search from `e` has measured them in the whole cave, with all other extra passages in it.',
        'So it does not matter how many extra passages the way uses, and in which order. Any one of them is enough to find it. One end for each passage is enough as well, because whoever walks through a passage is at both ends.',
      ],
      use: 'When a network is nearly a tree: caves, rivers with few canals, cable networks with a few links as a reserve. The price rises with the number of extra roads, so it stops paying at some hundreds.',
      views: { cave: { type: 'graph', label: 'halls and passages' }, tables: { type: 'grid', label: 'lengths from the ends, in the whole cave' } },
      *steps({ n, passages, questions }) {
        const { tree, extra } = parts(n, passages), depth = Array(n).fill(-1), up = Array(n).fill(0), far = Array(n).fill(0), order = [0], rows = [], left = [], answer = []
        const draw = (at, say, notes, paths = {}, tone = {}, cells = {}) => ({ at, say, vars: { answer: `[${answer.join(', ')}]` }, cave: { ...picture(n, passages), notes, paths, tone }, tables: { rows: rows.length ? rows.map((x) => x.map(text)) : [range(0, n).map(() => '')], top: range(0, n), left: rows.length ? [...left] : [extra.length ? extra[0][0] : 'none'], tone: cells } })
        yield draw('split', extra.length ? `${extra.map(([a, b]) => `${a}-${b}`).join(' and ')} ${extra.length === 1 ? 'closes a ring' : 'close rings'}. The other ${tree.length} passages are a tree.` : 'No passage closes a ring. The cave is a tree.', [], { good: ends(tree), now: ends(extra) })
        depth[0] = 0
        for (const v of order) for (const [a, b, length] of tree) if ((a === v && depth[b] < 0) || (b === v && depth[a] < 0)) { const w = a + b - v; depth[w] = depth[v] + 1; up[w] = v; far[w] = far[v] + length; order.push(w) }
        yield draw('hang', 'Hang the tree from hall 0. Beside each hall stands its length from there, in the tree only.', far, { good: ends(tree) }, { now: [0] })
        for (const [a, b] of extra) {
          rows.push(search(n, passages, a).best)
          left.push(a)
          yield draw('tables', `Who uses ${a}-${b} comes through hall ${a}. So measure from ${a} to all halls, with every passage allowed.`, rows.at(-1), { now: [[a, b]] }, { now: [a] }, { now: range(0, n).map((c) => [rows.length - 1, c]) })
        }
        for (const [a, b] of questions) {
          const route = []
          let x = a, y = b
          while (x !== y) { if (depth[x] < depth[y]) { route.push([up[y], y]); y = up[y] } else { route.push([up[x], x]); x = up[x] } }
          const inTree = far[a] + far[b] - 2 * far[x], over = rows.map((row) => row[a] + row[b]), best = Math.min(inTree, ...over)
          yield draw('tree', a === b ? `From ${a} to ${a} the tree says 0.` : `From ${a} to ${b} in the tree: both ways up meet in hall ${x}. ${far[a]} + ${far[b]} − 2 · ${far[x]} = ${inTree}.`, far, { good: route }, { now: [a, b], pair: x === a || x === b ? [] : [x] })
          answer.push(best)
          if (rows.length) yield draw('over', `${over.map((z, i) => `Through ${left[i]}: ${rows[i][a]} + ${rows[i][b]} = ${z}`).join('. ')}. The smallest number is ${best}.`, [], best < inTree ? { good: way(search(n, passages, a).before, b) } : { good: route }, { now: [a, b] }, { now: rows.flatMap((_, i) => (a === b ? [[i, a]] : [[i, a], [i, b]])) })
        }
        yield draw('end', `All questions have their answer: ${answer.join(', ')}.`, [])
        return answer
      },
      code: {
        python: `
import heapq


def cave_lengths(n, passages, questions):
    group = list(range(n))

    def find(v):
        while group[v] != v:
            group[v] = group[group[v]]
            v = group[v]
        return v

    near, tree, ends = [[] for _ in range(n)], [[] for _ in range(n)], []
    for a, b, length in passages:
        near[a].append((b, length))
        near[b].append((a, length))
        if find(a) == find(b):
            ends.append(a)                           #@ split
        else:
            group[find(a)] = find(b)
            tree[a].append((b, length))              #@ split
            tree[b].append((a, length))              #@ split

    depth, far, up = [-1] * n, [0] * n, [[0] * n]
    depth[0], order = 0, [0]
    for v in order:                                  #@ hang
        for w, length in tree[v]:
            if depth[w] < 0:
                depth[w], far[w], up[0][w] = depth[v] + 1, far[v] + length, v    #@ hang
                order.append(w)
    while 1 << len(up) < n:  # jumps of 2, 4, 8 … steps
        up.append([up[-1][v] for v in up[-1]])

    def meeting(a, b):
        if depth[a] < depth[b]:
            a, b = b, a
        for k in reversed(range(len(up))):
            if depth[a] - depth[b] >= 1 << k:
                a = up[k][a]
        if a == b:
            return a
        for row in reversed(up):
            if row[a] != row[b]:
                a, b = row[a], row[b]
        return up[0][a]

    def search(start):
        best, heap = [float("inf")] * n, [(0, start)]
        best[start] = 0
        while heap:
            length, v = heapq.heappop(heap)
            if length > best[v]:
                continue
            for w, more in near[v]:
                if length + more < best[w]:
                    best[w] = length + more
                    heapq.heappush(heap, (best[w], w))
        return best

    tables = [search(v) for v in ends]               #@ tables
    answer = []
    for a, b in questions:
        best = far[a] + far[b] - 2 * far[meeting(a, b)]        #@ tree
        for table in tables:
            best = min(best, table[a] + table[b])    #@ over
        answer.append(best)
    return answer                                    #@ end
`,
        js: `
// A small heap of pairs, the shortest length on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLeast(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}
function search(near, start) {
  const best = near.map(() => Infinity), heap = [[0, start]];
  best[start] = 0;
  while (heap.length) {
    const [length, v] = takeLeast(heap);
    if (length > best[v]) continue;
    for (const [w, more] of near[v]) {
      if (length + more < best[w]) add(heap, [(best[w] = length + more), w]);
    }
  }
  return best;
}

function caveLengths(n, passages, questions) {
  const group = Array.from({ length: n }, (_, v) => v);
  const find = (v) => {
    while (group[v] !== v) v = group[v] = group[group[v]];
    return v;
  };
  const near = group.map(() => []), tree = group.map(() => []), ends = [];
  for (const [a, b, length] of passages) {
    near[a].push([b, length]);
    near[b].push([a, length]);
    if (find(a) === find(b)) {
      ends.push(a);                                  //@ split
    } else {
      group[find(a)] = find(b);
      tree[a].push([b, length]);                     //@ split
      tree[b].push([a, length]);                     //@ split
    }
  }

  const depth = Array(n).fill(-1), far = Array(n).fill(0), order = [0];
  const up = [Array(n).fill(0)];
  depth[0] = 0;
  for (const v of order) {                           //@ hang
    for (const [w, length] of tree[v]) {
      if (depth[w] >= 0) continue;
      depth[w] = depth[v] + 1;                       //@ hang
      far[w] = far[v] + length;                      //@ hang
      up[0][w] = v;                                  //@ hang
      order.push(w);
    }
  }
  // Jumps of 2, 4, 8 … steps
  for (let k = 1; 1 << k < n; k++) up.push(up[k - 1].map((v) => up[k - 1][v]));

  function meeting(a, b) {
    if (depth[a] < depth[b]) [a, b] = [b, a];
    for (let k = up.length - 1; k >= 0; k--) {
      if (depth[a] - depth[b] >= 1 << k) a = up[k][a];
    }
    if (a === b) return a;
    for (let k = up.length - 1; k >= 0; k--) {
      if (up[k][a] !== up[k][b]) [a, b] = [up[k][a], up[k][b]];
    }
    return up[0][a];
  }

  const tables = ends.map((v) => search(near, v));   //@ tables
  return questions.map(([a, b]) => {
    let best = far[a] + far[b] - 2 * far[meeting(a, b)];       //@ tree
    for (const table of tables) best = Math.min(best, table[a] + table[b]);      //@ over
    return best;                                     //@ end
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(int[] group, int v) {
    while (group[v] != v) v = group[v] = group[group[v]];
    return v;
  }

  static long[] search(List<List<int[]>> near, int start) {
    long[] best = new long[near.size()];
    Arrays.fill(best, Long.MAX_VALUE);
    best[start] = 0;
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, start});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int v = (int) top[1];
      if (top[0] > best[v]) continue;
      for (int[] x : near.get(v)) {
        if (top[0] + x[1] >= best[x[0]]) continue;
        best[x[0]] = top[0] + x[1];
        heap.add(new long[] {best[x[0]], x[0]});
      }
    }
    return best;
  }

  static int meeting(int[][] up, int[] depth, int a, int b) {
    if (depth[a] < depth[b]) return meeting(up, depth, b, a);
    int top = up.length - 1;
    for (int k = top; k >= 0; k--) if (depth[a] - depth[b] >= 1 << k) a = up[k][a];
    for (int k = top; k >= 0; k--) {
      if (up[k][a] == up[k][b]) continue;
      a = up[k][a];
      b = up[k][b];
    }
    return a == b ? a : up[0][a];
  }

  static long[] caveLengths(int n, int[][] passages, int[][] questions) {
    int[] group = new int[n], depth = new int[n], order = new int[n];
    List<List<int[]>> near = new ArrayList<>(), tree = new ArrayList<>();
    for (int v = 0; v < n; v++) {
      group[v] = v;
      near.add(new ArrayList<>());
      tree.add(new ArrayList<>());
    }
    List<Integer> ends = new ArrayList<>();
    for (int[] x : passages) {
      boolean ring = find(group, x[0]) == find(group, x[1]);
      if (ring) ends.add(x[0]);                      //@ split
      group[find(group, x[0])] = find(group, x[1]);
      for (List<List<int[]>> lists : ring ? List.of(near) : List.of(near, tree)) {         //@ split
        lists.get(x[0]).add(new int[] {x[1], x[2]});
        lists.get(x[1]).add(new int[] {x[0], x[2]});
      }
    }

    long[] far = new long[n];
    int[][] up = new int[Math.max(1, 32 - Integer.numberOfLeadingZeros(n - 1))][n];
    for (int i = 0, size = 1; i < size; i++) {       //@ hang
      int v = order[i];
      for (int[] x : tree.get(v)) {
        if (x[0] == 0 || depth[x[0]] > 0) continue;
        depth[x[0]] = depth[v] + 1;                  //@ hang
        far[x[0]] = far[v] + x[1];                   //@ hang
        up[0][x[0]] = v;                             //@ hang
        order[size++] = x[0];
      }
    }
    for (int k = 1; k < up.length; k++) {  // jumps of 2, 4, 8 … steps
      for (int v = 0; v < n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
    }

    List<long[]> tables = new ArrayList<>();
    for (int v : ends) tables.add(search(near, v));  //@ tables
    long[] answer = new long[questions.length];
    for (int i = 0; i < answer.length; i++) {
      int a = questions[i][0], b = questions[i][1];
      answer[i] = far[a] + far[b] - 2 * far[meeting(up, depth, a, b)]; //@ tree
      for (long[] table : tables) answer[i] = Math.min(answer[i], table[a] + table[b]);    //@ over
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

using Near = vector<vector<pair<int, int>>>;

int find(vector<int>& group, int v) {
  while (group[v] != v) v = group[v] = group[group[v]];
  return v;
}

vector<long long> search(const Near& near, int start) {
  vector<long long> best(near.size(), LLONG_MAX);
  best[start] = 0;
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  heap.push({0, start});
  while (!heap.empty()) {
    auto [length, v] = heap.top();
    heap.pop();
    if (length > best[v]) continue;
    for (auto [w, more] : near[v]) {
      if (length + more < best[w]) heap.push({best[w] = length + more, w});
    }
  }
  return best;
}

vector<long long> caveLengths(int n, const vector<vector<int>>& passages,
                              const vector<vector<int>>& questions) {
  vector<int> group(n), ends;
  for (int v = 0; v < n; v++) group[v] = v;
  Near near(n), tree(n);
  for (const auto& x : passages) {
    near[x[0]].push_back({x[1], x[2]});
    near[x[1]].push_back({x[0], x[2]});
    if (find(group, x[0]) == find(group, x[1])) {
      ends.push_back(x[0]);                          //@ split
    } else {
      group[find(group, x[0])] = find(group, x[1]);
      tree[x[0]].push_back({x[1], x[2]});            //@ split
      tree[x[1]].push_back({x[0], x[2]});            //@ split
    }
  }

  vector<int> depth(n, -1), order = {0};
  vector<long long> far(n, 0);
  vector<vector<int>> up(1, vector<int>(n, 0));
  depth[0] = 0;
  for (int i = 0; i < (int)order.size(); i++) {      //@ hang
    int v = order[i];
    for (auto [w, length] : tree[v]) {
      if (depth[w] >= 0) continue;
      depth[w] = depth[v] + 1;                       //@ hang
      far[w] = far[v] + length;                      //@ hang
      up[0][w] = v;                                  //@ hang
      order.push_back(w);
    }
  }
  for (int k = 1; 1 << k < n; k++) {  // jumps of 2, 4, 8 … steps
    up.push_back(up[k - 1]);
    for (int v = 0; v < n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
  }
  int rows = up.size();
  auto meeting = [&](int a, int b) {
    if (depth[a] < depth[b]) swap(a, b);
    for (int k = rows - 1; k >= 0; k--) if (depth[a] - depth[b] >= 1 << k) a = up[k][a];
    for (int k = rows - 1; k >= 0; k--) {
      if (up[k][a] != up[k][b]) a = up[k][a], b = up[k][b];
    }
    return a == b ? a : up[0][a];
  };

  vector<vector<long long>> tables;
  for (int v : ends) tables.push_back(search(near, v));        //@ tables
  vector<long long> answer;
  for (const auto& question : questions) {
    int a = question[0], b = question[1];
    long long best = far[a] + far[b] - 2 * far[meeting(a, b)]; //@ tree
    for (const auto& table : tables) best = min(best, table[a] + table[b]);      //@ over
    answer.push_back(best);
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Never uses an extra passage', js: changed({ over: '' }) },
    { name: 'Takes at most one extra passage', js: changed({ over: 'for (const [u, v, x] of extra) best = Math.min(best, inTree(a, u) + x + inTree(v, b), inTree(a, v) + x + inTree(u, b));' }) },
    { name: 'Looks only at ways over the ends of extra passages', js: changed({ lines: 'const none = tables.length === 0;', over: 'if (!none && a !== b) best = Math.min(...tables.map((t) => t[a] + t[b]));' }) },
    { name: 'Always walks over hall 0', js: changed({ meet: '' }) },
    { name: 'Searches as if all passages were equally long', js: changed({ take: 'todo.shift()', later: 'seen[w] = true;' }).replace('if (seen[v]) continue;', '') },
  ],
  mistakes: [
    { title: 'Allowing only one extra passage', text: 'Trying each extra passage once, with tree ways to it and from it, misses ways that use several. The tables do not have this problem, because each search already knows all passages.', wrong: 'Takes at most one extra passage', shows: { n: 5, passages: [[0, 1, 6], [1, 2, 6], [2, 3, 6], [3, 4, 6], [0, 2, 1], [2, 4, 1]], questions: [[0, 4]] } },
    { title: 'Forgetting the way in the tree', text: 'Two halls in a side branch may be far from every ring. Their shortest way touches no extra passage, and no table knows it.', wrong: 'Looks only at ways over the ends of extra passages', shows: { n: 5, passages: [[0, 1, 3], [0, 1, 4], [1, 2, 9], [2, 3, 1], [2, 4, 1]], questions: [[3, 4]] } },
    { title: 'Adding the two lengths from the top', text: '`far[a] + far[b]` is the way over hall 0. Up to the meeting hall both share the same piece, and nobody walks it. So take it off twice.', wrong: 'Always walks over hall 0', shows: { n: 4, passages: [[0, 1, 20], [1, 2, 3], [1, 3, 4]], questions: [[2, 3]] } },
    { title: 'A plain queue for the tables', text: 'The passages have lengths, so the hall that is seen first need not be the nearest. The searches from the ends need a heap.', wrong: 'Searches as if all passages were equally long', shows: { n: 3, passages: [[2, 0, 15], [0, 1, 2], [2, 1, 2]], questions: [[0, 2]] } },
  ],
  questions: [
    { q: 'Does it matter which passages become the tree?', a: 'No. Another order of the list gives another tree and other extra passages, but always the same number of them. The argument holds for every choice, and the answers are the same.' },
    { q: 'Why not one table for each end of each extra passage?', a: 'It would be right, but twice the work. A way that uses a passage is at both of its ends, so one of them is enough. If two extra passages share an end, even one search serves both.' },
    { q: 'Could I keep only the halls on rings and forget the side branches?', a: 'Yes, that is another way: cut off all side branches, shorten long corridors without a fork, and at most 27 corridors between 18 forks are left. A small table for these forks is enough then. It is faster for many extra passages, but there are more cases.' },
    { q: 'What if a question may also close a passage?', a: 'Then the tables are no longer right, because they may have used it. For a passage of the tree the whole picture changes. Such questions need another method, often one that reads all of them before it answers.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'shortest-paths-between-all-pairs', 'all-lengths-in-a-thin-network-with-negative-arrows', 'nearest-of-many-starts'],
}
