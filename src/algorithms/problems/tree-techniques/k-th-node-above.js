const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kidsOf = (inside) => { const kids = inside.map(() => []); inside.forEach((p, i) => { if (p >= 0) kids[p].push(i) }); return kids }
const times = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`)
const powersOf = (k) => range(0, 20).filter((j) => (k >> j) & 1).map((j) => 2 ** j)
const folders = (k) => (k === 1 ? 'one folder' : `${k} folders`)
const picture = (inside) => { const kids = kidsOf(inside), root = inside.indexOf(-1), cells = range(0, inside.length); return (tone = {}, at = {}) => ({ cells, kids, root, tone, at }) }
// Do all folders lie in the one that lies in none?
function oneOutermost(inside) {
  const kids = kidsOf(inside), seen = [inside.indexOf(-1)]
  for (let i = 0; i < seen.length; i++) seen.push(...kids[seen[i]] ?? [])
  return inside.filter((p) => p === -1).length === 1 && seen.length === inside.length
}

export default {
  rank: 286,
  title: 'The k-th node above',
  known: ['level ancestor', 'binary lifting', 'jump pointers'],
  also: ['k-th ancestor of a tree node', 'kth parent', 'ancestor queries', 'level ancestor problem'],
  level: 'medium',
  sections: ['offline-methods'],
  tags: ['tree', 'binary lifting', 'offline queries', 'depth-first search', 'stack'],
  topics: ['trees', 'stacks'],
  about: 'For many nodes of a tree, name the one that is k steps nearer to the root, or say that there is none.',

  task: [
    'On a computer every folder lies inside of another one, only the outermost lies in none. The folders are numbered from 0. `inside[i]` is the folder in which folder `i` lies, and -1 for the outermost one, which can have any number.',
    'Somebody opens folder `v` and presses the button “one folder up” `k` times. In which folder is this person now? Answer for each question `[v, k]` in `questions`. If there are fewer than `k` folders around `v`, the answer is -1. With `k` = 0 it is `v` itself.',
  ],
  call: {
    name: 'foldersAbove',
    takes: {
      inside: { type: 'int[]', label: 'Each folder lies in', min: -1, max: 49999, least: 1, upTo: 50000, most: 9 },
      questions: { type: 'int[][]', label: 'Questions: folder, steps up', min: 0, max: 50000, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[]',
    valid({ inside, questions }) {
      const n = inside.length
      if (inside.filter((p) => p === -1).length !== 1) return 'Exactly one folder is the outermost, with the entry -1.'
      if (inside.some((p) => p >= n)) return `There is no folder ${Math.max(...inside)}. The last one is ${n - 1}.`
      if (!oneOutermost(inside)) return 'Some folders lie in each other in a circle. All have to lie in the outermost one.'
      if (questions.some((q) => q.length !== 2)) return 'Each question is a folder and a number of steps.'
      if (questions.some(([v]) => v >= n)) return `Questions: the last folder is number ${n - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { inside: [7, 3, 8, -1, 2, 7, 8, 3, 0], questions: [[4, 5], [6, 3], [5, 4], [2, 0]] }, out: [3, 7, -1, 2], why: 'From 4 it goes up through 2, 8, 0, 7 to 3, that is five steps. Folder 5 has only 7 and 3 around it, so four steps are too many.' },
    { in: { inside: [1, 2, 3, 4, -1], questions: [[0, 3], [0, 4], [0, 5], [3, 1]] }, out: [3, 4, -1, 4], why: 'Each folder lies in the next one. Four steps from folder 0 just reach the outermost, the fifth leads nowhere.' },
    { in: { inside: [2, 2, -1, 0, 0], questions: [[1, 1], [3, 1], [4, 2], [2, 0]] }, out: [2, 0, 2, 2], why: 'The answers stand in the order of the questions. Zero steps from folder 2 is folder 2.' },
  ],
  limits: [
    { is: '1 to 50,000 folders', so: 'Up to 49,999 of them may lie around a single one.' },
    { is: '1 to 50,000 questions', so: 'Going up step by step can take more than a billion steps in all.' },
    { is: '0 to 50,000 steps up', so: 'A sum of at most 16 powers of two makes up any such number.' },
  ],
  hints: [
    'You go up from the same folders again and again. What could you write down for each folder so that two steps cost only one?',
    '13 steps are 8, then 4, then 1. Which lists do you need for that, and how does one come out of the one before?',
    'If all questions are known beforehand, you can choose their order. What do you know about the folders above when you are just walking through the tree and arrive at `v`?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'which folder lies in which' } },
    *steps({ inside }) {
      const tree = picture(inside), draw = (say, tone, at) => ({ say, tree: tree(tone, at) })
      yield draw('Nine folders. A line leads from each one up to the folder it lies in. Folder 3 is the outermost.', { kept: [3] })
      yield draw('Question [4, 5]: open folder 4 and go one folder up, five times.', { now: [4] }, { v: 4 })
      yield draw('The way leads through 2, 8, 0 and 7. After five steps you are in folder 3, the answer.', { now: [4], pair: [2, 8, 0, 7], good: [3] }, { v: 4 })
      yield draw('Question [6, 3]: through 8 and 0 to 7. Only the folders above count, not 2 beside it.', { now: [6], pair: [8, 0], good: [7], bad: [2] }, { v: 6 })
      yield draw('Question [5, 4]: only 7 and 3 are above folder 5. Four steps lead out of everything, so the answer is -1.', { bad: [5], pair: [7, 3] }, { v: 5 })
      yield draw('Question [2, 0]: no step at all. The answer is folder 2 itself.', { good: [2] }, { v: 2 })
    },
  },
  cases: [
    { name: 'A single folder, many steps', in: { inside: [-1], questions: [[0, 0], [0, 1], [0, 50000]] } },
    { name: 'No steps at all', in: { inside: [1, -1, 1, 0], questions: [[3, 0], [1, 0], [2, 0]] } },
    { name: 'All in the outermost', in: { inside: [2, 2, -1, 2, 2], questions: [[0, 1], [4, 1], [3, 2], [1, 0]] } },
    { name: 'A long chain, all distances', in: { inside: range(-1, 20), questions: range(0, 22).map((k) => [20, k]) } },
    { name: 'The same folder with different steps', in: { inside: [3, 0, 1, -1, 2, 1], questions: [[4, 2], [4, 1], [4, 4], [4, 3], [4, 5]] } },
    { name: 'Seven steps, all three jumps', in: { inside: [1, 2, 3, 4, 5, 6, 7, 8, -1], questions: [[0, 7], [1, 7], [2, 7]] } },
    { name: 'Two branches of equal depth', in: { inside: [-1, 0, 0, 1, 2, 3, 4, 5, 6], questions: [[7, 2], [8, 2], [8, 3], [7, 3]] } },
    { name: 'Questions from the bottom to the top', in: { inside: [-1, 0, 1, 1, 3, 0], questions: [[4, 1], [3, 1], [2, 2], [5, 1], [1, 1]] } },
    { name: 'Only the outermost folder', in: { inside: [-1], questions: [[0, 1]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const small = n === undefined, size = small ? r.int(1, 9) : n, near = r.chance(0.7), names = r.shuffle(range(0, size)), inside = Array(size)
    for (let i = 0; i < size; i++) inside[names[i]] = i ? names[r.int(near ? Math.max(0, i - 2) : 0, i - 1)] : -1
    return { inside, questions: r.list(small ? r.int(1, 4) : n, () => [r.int(0, size - 1), small ? r.pick([0, 1, 1, 2, 2, 3, 3, 4, 5, 6]) : r.int(0, n >> 1)]) }
  },
  worst: (n) => ({ inside: range(0, n).map((i) => (i + 1 < n ? i + 1 : -1)), questions: range(0, n).map((i) => [i % 7 % n, Math.max(0, n - 4 - (i % 5))]) }),

  approaches: [
    {
      id: 'one-folder-at-a-time',
      name: 'Go up one folder at a time',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'For q questions. The largest useful k is n − 1, and each question walks its whole way alone. Nothing is stored besides the answers.',
      idea: [
        'Begin at `v` and replace it by the folder it lies in. Count each step. After `k` steps you stand in the answer.',
        'If you are already outside of the outermost folder, stop at once with -1. More steps change nothing.',
      ],
      right: 'Each folder lies in exactly one other, so there is only one way up and no choice to make. After each step `v` is the folder that is one further up than before. The list says -1 for the outermost one, and that is just what the task wants when the steps go beyond it.',
      use: 'When there are only a few questions or the folders do not lie deep. For a tree on a real disk this is all you need.',
      views: { tree: { type: 'tree', label: 'folders' } },
      *steps({ inside, questions }) {
        const tree = picture(inside), out = []
        for (const [start, steps] of questions) {
          let v = start, k = steps
          const past = [], draw = (at, say, tone) => ({ at, say, vars: { v, k }, tree: tree(tone, v < 0 ? {} : { v }) })
          yield draw('ask', k ? `Open folder ${v}. Wanted is the folder ${k === 1 ? 'right around it' : `that is ${k} steps further up`}.` : `Open folder ${v} and take no step.`, { now: [v] })
          while (v >= 0 && k > 0) {
            past.push(v)
            v = inside[v]
            k--
            yield draw('up', v < 0 ? `Folder ${past.at(-1)} is the outermost, it lies in none. ${k ? `With ${k} more to go, this` : 'This last step'} leads outside.` : `Folder ${past.at(-1)} lies in ${v}. ${k ? `${k} more to go.` : 'That was the last step.'}`, { kept: [...past], now: v < 0 ? [] : [v] })
          }
          out.push(v)
          yield draw('found', v < 0 ? `There are only ${past.length - 1 ? folders(past.length - 1) : 'no folders'} around ${start}. The answer is -1.` : past.length ? `The answer is folder ${v}, after ${past.length === 1 ? 'one look' : `${past.length} looks`} at the list.` : `The answer is folder ${v} itself.`, { kept: [...past], good: v < 0 ? [] : [v] })
        }
        return out
      },
      code: {
        python: `
def folders_above(inside, questions):
    out = []
    for v, k in questions:       #@ ask
        while v >= 0 and k > 0:
            v = inside[v]        #@ up
            k -= 1               #@ up
        out.append(v)            #@ found
    return out
`,
        js: `
function foldersAbove(inside, questions) {
  const out = [];
  for (let [v, k] of questions) {  //@ ask
    while (v >= 0 && k > 0) {
      v = inside[v];               //@ up
      k--;                         //@ up
    }
    out.push(v);                   //@ found
  }
  return out;
}
`,
        java: `
class Solution {
  static int[] foldersAbove(int[] inside, int[][] questions) {
    int[] out = new int[questions.length];
    for (int i = 0; i < questions.length; i++) {
      int v = questions[i][0], k = questions[i][1];  //@ ask
      while (v >= 0 && k > 0) {
        v = inside[v];                               //@ up
        k--;                                         //@ up
      }
      out[i] = v;                                    //@ found
    }
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> foldersAbove(const vector<int>& inside, const vector<vector<int>>& questions) {
  vector<int> out;
  for (const vector<int>& question : questions) {
    int v = question[0], k = question[1];  //@ ask
    while (v >= 0 && k > 0) {
      v = inside[v];                       //@ up
      k--;                                 //@ up
    }
    out.push_back(v);                      //@ found
  }
  return out;
}
`,
      },
    },
    {
      id: 'lists-for-1-2-4-8',
      name: 'Keep lists for 1, 2, 4, 8 steps',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      cost: 'Sixteen lists of n entries reach over every k up to 50,000. A question uses each of them once at most.',
      idea: [
        'The given list says where one step leads. Ask it twice and you have a list for two steps. Ask that one twice and you have four, then eight, and so on.',
        'A question puts its `k` together from these numbers: 5 is 4 + 1, 13 is 8 + 4 + 1. For each part one look into the right list is enough. If a jump leads outside, the rest leads nowhere either.',
      ],
      right: 'Each number is a sum of different powers of two, its digits in base two say which. And going up is only a matter of how many steps, not of how they are grouped: first 1 and then 4 ends in the same folder as five single ones. The list for 2 · j steps is right because j steps and j steps more are just that.',
      use: 'When questions come one after another and each has to be answered at once. Finding a common ancestor uses the same lists.',
      views: { tree: { type: 'tree', label: 'folders' }, up: { type: 'grid', label: 'left: steps up, top: from which folder' } },
      *steps({ inside, questions }) {
        const tree = picture(inside), n = inside.length, top = Math.max(...questions.map((q) => q[1])), up = [inside], out = [], names = range(0, n)
        const grid = (tone = {}) => ({ rows: up, left: up.map((_, j) => 2 ** j), top: names, tone })
        yield { at: 'one', say: 'Long ways take many steps, so prepare longer steps. The given list is the first row: where one step up leads from each folder.', tree: tree(), up: grid({ now: names.map((i) => [0, i]) }) }
        while (2 ** up.length <= top) {
          const last = up.at(-1), j = up.length, half = 2 ** (j - 1)
          up.push(last.map((x) => (x < 0 ? -1 : last[x])))
          const v = names.filter((i) => up[j][i] >= 0).at(-1) ?? n - 1, mid = last[v], end = up[j][v]
          yield { at: 'twice', say: end < 0 ? `${2 * half} steps are ${half} and then ${half} again. No folder lies that deep, so row ${2 * half} holds only -1.` : `${2 * half} steps are ${half} and then ${half} again. From ${v} row ${half} leads to ${mid}, and from ${mid} on to ${end}. So row ${2 * half} gets a ${end} below ${v}.`, tree: tree(end < 0 ? {} : { now: [v], pair: [mid], good: [end] }), up: grid(end < 0 ? { now: [[j, v]] } : { now: [[j - 1, v]], pair: [[j - 1, mid]], good: [[j, v]] }) }
        }
        for (const [start, k] of questions) {
          let v = start
          const past = [], parts = powersOf(k)
          yield { at: 'ask', say: k ? `Question [${v}, ${k}]: ${parts.length > 1 ? `${k} is ${[...parts].reverse().join(' + ')}, so ${parts.length} jumps are enough` : `${k} is a power of two, so one jump is enough`}.` : `Question [${v}, 0]: no jump is needed.`, vars: { v, k }, tree: tree({ now: [v] }, { v }), up: grid() }
          for (const [i, step] of parts.entries()) {
            const j = Math.log2(step), from = v
            v = up[j][v]
            past.push(from)
            yield { at: 'jump', say: `Row ${step} says: from ${from} it goes to ${v < 0 ? '-1, so there are not that many folders above' : v}.${v >= 0 && i + 1 < parts.length ? ` Still ${parts.slice(i + 1).reverse().join(' + ')} to go.` : ''}`, vars: { v, step }, tree: tree({ kept: [...past], ...(v < 0 ? {} : { now: [v] }) }, v < 0 ? {} : { v }), up: grid({ [v < 0 ? 'bad' : 'now']: [[j, from]] }) }
            if (v < 0) break
          }
          out.push(v)
          yield { at: 'found', say: v < 0 ? 'Outside there is nothing, however many steps are left. The answer is -1.' : `The answer is folder ${v}${k > 2 ? `, with ${times(parts.length) === 'once' ? 'one look' : `${parts.length} looks`} instead of ${k}` : ''}.`, vars: { v }, tree: tree({ kept: [...past], ...(v < 0 ? {} : { good: [v] }) }), up: grid() }
        }
        return out
      },
      code: {
        python: `
def folders_above(inside, questions):
    top = max(k for v, k in questions)
    up = [inside]                                     #@ one
    while 2 ** len(up) <= top:
        last = up[-1]
        up.append([-1 if x < 0 else last[x] for x in last])   #@ twice

    out = []
    for v, k in questions:                            #@ ask
        for row in up:
            if v >= 0 and k & 1:                      #@ jump
                v = row[v]                            #@ jump
            k >>= 1
        out.append(v)                                 #@ found
    return out
`,
        js: `
function foldersAbove(inside, questions) {
  let top = 0;
  for (const [, k] of questions) if (k > top) top = k;
  const up = [inside];                                //@ one
  while (2 ** up.length <= top) {
    const last = up[up.length - 1];
    up.push(last.map((x) => (x < 0 ? -1 : last[x])));   //@ twice
  }

  const out = [];
  for (let [v, k] of questions) {                     //@ ask
    for (const row of up) {
      if (v >= 0 && k & 1) v = row[v];                //@ jump
      k >>= 1;
    }
    out.push(v);                                      //@ found
  }
  return out;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] foldersAbove(int[] inside, int[][] questions) {
    int top = 0;
    for (int[] question : questions) top = Math.max(top, question[1]);
    List<int[]> up = new ArrayList<>();
    up.add(inside);                                   //@ one
    while (1 << up.size() <= top) {
      int[] last = up.get(up.size() - 1), next = new int[last.length];
      for (int i = 0; i < last.length; i++) next[i] = last[i] < 0 ? -1 : last[last[i]];   //@ twice
      up.add(next);
    }

    int[] out = new int[questions.length];
    for (int i = 0; i < questions.length; i++) {
      int v = questions[i][0], k = questions[i][1];   //@ ask
      for (int[] row : up) {
        if (v >= 0 && (k & 1) == 1) v = row[v];       //@ jump
        k >>= 1;
      }
      out[i] = v;                                     //@ found
    }
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> foldersAbove(const vector<int>& inside, const vector<vector<int>>& questions) {
  int top = 0;
  for (const vector<int>& question : questions) top = max(top, question[1]);
  vector<vector<int>> up = {inside};                  //@ one
  while (1 << up.size() <= top) {
    vector<int> last = up.back(), next;
    for (int x : last) next.push_back(x < 0 ? -1 : last[x]);   //@ twice
    up.push_back(next);
  }

  vector<int> out;
  for (const vector<int>& question : questions) {
    int v = question[0], k = question[1];             //@ ask
    for (const vector<int>& row : up) {
      if (v >= 0 && k & 1) v = row[v];                //@ jump
      k >>= 1;
    }
    out.push_back(v);                                 //@ found
  }
  return out;
}
`,
      },
    },
    {
      id: 'answer-during-one-walk',
      name: 'Answer everything during one walk',
      time: 'O(n + q)', space: 'O(n + q)',
      cost: 'Every folder is entered once and every question is answered with one look into a list. Sorting the questions by their folder is one pass over them.',
      idea: [
        'Write each question beside the folder it begins at. Then walk through the tree from the outermost folder, always finishing one branch before the next.',
        'Keep a list `way` with the folders you are inside of: the outermost at place 0, the one you just entered at the end. A folder at depth `d` goes to place `d` and replaces what an earlier branch left there.',
        'When you enter a folder, answer its questions: the folder `k` steps up stands `k` places further left in the list.',
      ],
      right: 'When the walk enters a folder at depth `d`, it has come through all folders around it, and since then it has only been in deeper ones. Those write to places behind them and never touch the front. So places 0 to `d` hold exactly the way from the outermost folder to this one, in order. Counting back `k` places is the same as going up `k` steps.',
      use: 'When all questions are known before you start. It is the fastest of the three and needs no tables, but it cannot answer a question that comes later.',
      views: { tree: { type: 'tree', label: 'folders' }, way: { type: 'row', label: 'way: the folders you are inside of' } },
      *steps({ inside, questions }) {
        const tree = picture(inside), kids = kidsOf(inside), n = inside.length, depth = Array(n).fill(0), way = [], out = Array(questions.length).fill(-1), asked = kids.map(() => [])
        questions.forEach(([v], i) => asked[v].push(i))
        yield { at: 'sort', say: `Do not take the questions in their order. Write each beside its folder, here ${[...new Set(questions.map((q) => q[0]))].join(', ')}, and answer it when the walk comes there.`, vars: {}, tree: tree({ pair: questions.map((q) => q[0]) }), way: { cells: [], tone: {} } }
        const waiting = [inside.indexOf(-1)]
        while (waiting.length) {
          const v = waiting.pop(), d = inside[v] < 0 ? 0 : depth[inside[v]] + 1, old = way.slice(d)
          depth[v] = d
          way.length = d
          way.push(v)
          yield { at: 'visit', say: d === 0 ? `Begin in the outermost folder ${v}. It goes to place 0 of the list.` : old.length ? `Folder ${v} lies in ${inside[v]}, at place ${d - 1}. So it goes to place ${d}. The ${old.length > 1 ? `entries ${old.join(', ')} belong` : `entry ${old[0]} belongs`} to a branch that is done.` : `Enter folder ${v}, which lies in ${inside[v]}. It goes to place ${d}, behind it.`, vars: { v, depth: d }, tree: tree({ kept: way.slice(0, d), now: [v] }), way: { cells: way, tone: { now: [d] } } }
          for (const i of asked[v]) {
            const k = questions[i][1]
            if (k <= d) {
              out[i] = way[d - k]
              yield { at: 'answer', say: k ? `Question [${v}, ${k}]: ${k === 1 ? 'one place' : `${k} places`} to the left of ${v} stands folder ${out[i]}. That is the answer.` : `Question [${v}, 0]: no place to the left, so the answer is ${v} itself.`, vars: { v, k, depth: d }, tree: tree({ kept: way.slice(0, d), now: [v], good: [out[i]] }), way: { cells: way, tone: { now: [d], pair: range(d - k + 1, d), good: [d - k] } } }
            } else yield { at: 'past', say: `Question [${v}, ${k}]: only ${d === 0 ? 'nothing stands' : d === 1 ? 'one place is' : `${d} places are`} to the left. ${k} steps lead outside, the answer stays -1.`.replace('only nothing stands', 'nothing stands'), vars: { v, k, depth: d }, tree: tree({ kept: way.slice(0, d), bad: [v] }), way: { cells: way, tone: { bad: [d] } } }
          }
          waiting.push(...[...kids[v]].reverse())
        }
        yield { at: 'end', say: `Every folder was entered once. The answers go back in the order of the questions: ${out.join(', ')}.`, vars: {}, tree: tree() }
        return out
      },
      code: {
        python: `
def folders_above(inside, questions):
    n = len(inside)
    kids = [[] for _ in range(n)]
    for i in range(n - 1, -1, -1):
        if inside[i] >= 0:
            kids[inside[i]].append(i)
    asked = [[] for _ in range(n)]
    for i, (v, k) in enumerate(questions):
        asked[v].append(i)                    #@ sort

    depth, way = [0] * n, [0] * n
    out = [-1] * len(questions)
    waiting = [inside.index(-1)]
    while waiting:
        v = waiting.pop()
        if inside[v] >= 0:                    #@ visit
            depth[v] = depth[inside[v]] + 1   #@ visit
        way[depth[v]] = v                     #@ visit
        for i in asked[v]:
            k = questions[i][1]
            if k <= depth[v]:                 #@ past
                out[i] = way[depth[v] - k]    #@ answer
        waiting += kids[v]
    return out                                #@ end
`,
        js: `
function foldersAbove(inside, questions) {
  const n = inside.length, kids = inside.map(() => []);
  for (let i = n - 1; i >= 0; i--) {
    if (inside[i] >= 0) kids[inside[i]].push(i);
  }
  const asked = inside.map(() => []);
  questions.forEach(([v], i) => asked[v].push(i));            //@ sort

  const depth = Array(n).fill(0), way = Array(n).fill(0);
  const out = Array(questions.length).fill(-1);
  const waiting = [inside.indexOf(-1)];
  while (waiting.length) {
    const v = waiting.pop();
    if (inside[v] >= 0) depth[v] = depth[inside[v]] + 1;      //@ visit
    way[depth[v]] = v;                                        //@ visit
    for (const i of asked[v]) {
      const k = questions[i][1];
      if (k <= depth[v]) {                                    //@ past
        out[i] = way[depth[v] - k];                           //@ answer
      }
    }
    for (const kid of kids[v]) waiting.push(kid);
  }
  return out;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] foldersAbove(int[] inside, int[][] questions) {
    int n = inside.length;
    List<List<Integer>> kids = new ArrayList<>(), asked = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      kids.add(new ArrayList<>());
      asked.add(new ArrayList<>());
    }
    Deque<Integer> waiting = new ArrayDeque<>();
    for (int i = n - 1; i >= 0; i--) {
      if (inside[i] >= 0) kids.get(inside[i]).add(i);
      else waiting.push(i);
    }
    for (int i = 0; i < questions.length; i++) asked.get(questions[i][0]).add(i);   //@ sort

    int[] depth = new int[n], way = new int[n], out = new int[questions.length];
    Arrays.fill(out, -1);
    while (!waiting.isEmpty()) {
      int v = waiting.pop();
      if (inside[v] >= 0) depth[v] = depth[inside[v]] + 1;    //@ visit
      way[depth[v]] = v;                                      //@ visit
      for (int i : asked.get(v)) {
        int k = questions[i][1];
        if (k <= depth[v]) {                                  //@ past
          out[i] = way[depth[v] - k];                         //@ answer
        }
      }
      for (int kid : kids.get(v)) waiting.push(kid);
    }
    return out;                                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> foldersAbove(const vector<int>& inside, const vector<vector<int>>& questions) {
  int n = inside.size();
  vector<vector<int>> kids(n), asked(n);
  vector<int> waiting;
  for (int i = n - 1; i >= 0; i--) {
    if (inside[i] >= 0) kids[inside[i]].push_back(i);
    else waiting.push_back(i);
  }
  for (size_t i = 0; i < questions.size(); i++) asked[questions[i][0]].push_back(i);   //@ sort

  vector<int> depth(n), way(n), out(questions.size(), -1);
  while (!waiting.empty()) {
    int v = waiting.back();
    waiting.pop_back();
    if (inside[v] >= 0) depth[v] = depth[inside[v]] + 1;      //@ visit
    way[depth[v]] = v;                                        //@ visit
    for (int i : asked[v]) {
      int k = questions[i][1];
      if (k <= depth[v]) {                                    //@ past
        out[i] = way[depth[v] - k];                           //@ answer
      }
    }
    for (int kid : kids[v]) waiting.push_back(kid);
  }
  return out;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stays in the outermost folder instead of answering -1',
      js: `
function foldersAbove(inside, questions) {
  return questions.map(([v, k]) => {
    while (k-- > 0 && inside[v] >= 0) v = inside[v];
    return v;
  });
}
`,
    },
    {
      name: 'Counts the folder itself as the first step',
      js: `
function foldersAbove(inside, questions) {
  return questions.map(([v, k]) => {
    for (let step = 1; step < k && v >= 0; step++) v = inside[v];
    return v;
  });
}
`,
    },
    {
      name: 'Uses only the longest jump that fits into k',
      js: `
function foldersAbove(inside, questions) {
  return questions.map(([v, k]) => {
    let jump = 1;
    while (2 * jump <= k) jump *= 2;
    if (k === 0) return v;
    for (; jump > 0 && v >= 0; jump--) v = inside[v];
    return v;
  });
}
`,
    },
    {
      name: 'Gives the answers in the order of the walk',
      js: `
function foldersAbove(inside, questions) {
  const kids = inside.map(() => []), asked = inside.map(() => []), out = [];
  inside.forEach((p, i) => { if (p >= 0) kids[p].push(i); });
  for (const [v, k] of questions) asked[v].push(k);
  const waiting = [[inside.indexOf(-1), 0]], way = [];
  while (waiting.length) {
    const [v, d] = waiting.pop();
    way[d] = v;
    for (const k of asked[v]) out.push(k <= d ? way[d - k] : -1);
    for (const kid of kids[v]) waiting.push([kid, d + 1]);
  }
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Staying at the top', text: 'A real file window stays in the outermost folder when you press on. Here the task wants -1 as soon as one step leads outside. In the table this works by itself if -1 is kept as -1 in all longer jumps.', wrong: 'Stays in the outermost folder instead of answering -1', shows: { inside: [-1, 0], questions: [[1, 2]] } },
    { title: 'Counting one step too few', text: 'The folder you begin in is step 0, not step 1. With `k` = 1 you want the folder right around it.', wrong: 'Counts the folder itself as the first step', shows: { inside: [-1, 0], questions: [[1, 1]] } },
    { title: 'Forgetting the rest after the first jump', text: 'After a jump over 4 steps out of 7 there are 3 left. Go through all digits of `k`, not only the first one.', wrong: 'Uses only the longest jump that fits into k', shows: { inside: [-1, 0, 1, 2], questions: [[3, 3]] } },
    { title: 'Losing the order of the questions', text: 'If you answer during a walk, the answers appear in the order of the folders. Keep the number of each question, and write its answer to that place.', wrong: 'Gives the answers in the order of the walk', shows: { inside: [-1, 0, 1], questions: [[2, 1], [0, 0]] } },
  ],
  questions: [
    { q: 'Why not store the whole way for each folder?', a: 'Then each question would be one look, but in a chain of 50,000 folders the ways together have more than a billion entries. The lists for 1, 2, 4, 8 steps need only 16 times n.' },
    { q: 'How many lists are needed?', a: 'As many as the largest k has digits in base two. For 50,000 that is 16, since 2 to the power of 16 is 65,536. A k that is not smaller than the number of folders always gives -1.' },
    { q: 'Can a question be answered in two looks?', a: 'Yes, but the table stays. Cut the tree into long branches and store each as a list, twice as long upwards as the branch itself. Then one jump from the table and one look into such a list are enough. For most programs the simple table is quick enough.' },
    { q: 'What if new folders are added?', a: 'The table can grow: a new folder fills its own column from the columns of the folders above it, that is one entry per list. The walk that answers everything at once has to be done again.' },
    { q: 'What is the difference to a common ancestor?', a: 'Here you know how far to go up, and look for the folder. With a common ancestor you look for how far to go. The same lists help: jump as long as the two ways are still apart.' },
  ],
  related: ['common-ancestor-for-many-pairs', 'power-by-halving', 'depth-of-a-binary-tree'],
}
