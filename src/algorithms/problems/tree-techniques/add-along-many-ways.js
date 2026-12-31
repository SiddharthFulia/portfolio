const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const signed = (x) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '')
const people = (x) => (x === 1 ? '1 person' : `${x} people`)
// The huts as a tree with hut 0 on top
function mountain(inward) {
  const kids = inward.map(() => [])
  inward.forEach((p, i) => { if (p >= 0) kids[p].push(i) })
  return (tone = {}, notes) => ({ cells: range(0, inward.length), kids, root: 0, tone, ...(notes ? { notes: Object.fromEntries(notes.map((x, i) => [i, x]).filter(([, x]) => x !== '')) } : {}) })
}
// Both arms of the way and the hut where they meet
function wayOf(inward, a, b) {
  const left = [], right = []
  while (a !== b) { if (a > b) { left.push(a); a = inward[a] } else { right.push(b); b = inward[b] } }
  return { all: [...left, a, ...right.reverse()], meet: a }
}
// Chains: every hut goes on to the kid with the most huts behind it
function chainsOf(inward) {
  const n = inward.length, size = Array(n).fill(1), heavy = Array(n).fill(-1), head = Array(n).fill(0), row = []
  for (let v = n - 1; v > 0; v--) { const p = inward[v]; size[p] += size[v]; if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v }
  for (let v = 0; v < n; v++) if (!v || heavy[inward[v]] !== v) for (let w = v; w >= 0; w = heavy[w]) { head[w] = v; row.push(w) }
  const place = Array(n); row.forEach((v, i) => { place[v] = i })
  return { head, row, place, chains: range(0, n).filter((v) => head[v] === v).map((h) => row.filter((v) => head[v] === h)) }
}
const TREE = { type: 'tree', label: 'huts, below each one its book' }

export default {
  rank: 501,
  title: 'Add a number along many ways',
  known: ['difference array on a tree', 'heavy-light decomposition'],
  also: ['tree difference', 'path update on a tree', 'count paths through every node', 'add on path, query node'],
  level: 'hard',
  tags: ['tree', 'difference array', 'lowest common ancestor', 'heavy paths', 'prefix sums'],
  topics: ['trees', 'segment-trees'],
  about: 'Many ways through a tree each add a number to all nodes they pass. Find the sum at every node without walking the ways.',

  task: [
    'The huts of a mountain region are numbered from 0. From every other hut `i` one trail leads towards hut 0, to the hut `inward[i]`, which has a smaller number. For hut 0 the list says -1. So there is exactly one way between any two huts.',
    'Each entry `[a, b, count]` of `walks` is a group of `count` people who walked from hut `a` to hut `b`. In every hut on their way each of them signed the guest book once, in the first and the last hut as well. Return the number of signatures in each hut.',
  ],
  call: {
    name: 'signatures',
    takes: {
      inward: { type: 'int[]', label: 'Trail towards hut 0', min: -1, max: 29999, least: 1, upTo: 30000, most: 8 },
      walks: { type: 'int[][]', label: 'Walks: from, to, people', min: 0, max: 29999, least: 1, upTo: 30000, most: 4 },
    },
    gives: 'int[]',
    valid({ inward, walks }) {
      if (inward[0] !== -1) return 'Hut 0 has no trail further in, so its entry is -1.'
      const odd = inward.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The trail from hut ${odd} has to lead to a hut with a smaller number, 0 to ${odd - 1}.`
      if (walks.some((w) => w.length !== 3)) return 'Each walk needs three numbers: from, to and people.'
      if (walks.some(([a, b]) => a >= inward.length || b >= inward.length)) return `Walks: the last hut is number ${inward.length - 1}.`
      if (walks.some((w) => w[2] < 1 || w[2] > 10000)) return 'A group has 1 to 10,000 people.'
      return undefined
    },
  },
  examples: [
    { in: { inward: [-1, 0, 0, 1, 1, 2, 4, 4], walks: [[6, 3, 2], [5, 7, 1], [4, 6, 3]] }, out: [1, 3, 1, 2, 6, 1, 5, 1], why: 'The first group goes from 6 over 4 and 1 to 3, the second from 5 over 2, 0, 1 and 4 to 7, the third from 4 straight to 6. All three pass hut 4, so its book has 2 + 1 + 3 = 6 signatures.' },
    { in: { inward: [-1, 0, 1, 2], walks: [[0, 3, 10], [2, 2, 5]] }, out: [10, 10, 15, 10], why: 'The second group stayed in hut 2. Its 5 people signed there once.' },
    { in: { inward: [-1, 0, 0], walks: [[1, 2, 4], [2, 1, 6]] }, out: [10, 10, 10], why: 'Both groups pass all three huts, in opposite directions.' },
  ],
  limits: [
    { is: '1 to 30,000 huts', so: 'They may lie one behind the other. Then a single walk passes 30,000 huts.' },
    { is: '1 to 30,000 walks', so: 'Going along each way can take 900 million steps.' },
    { is: 'Groups may be large', so: 'With 10,000 people in each of 30,000 groups one book gets 300 million signatures. A normal whole number is enough for that.' },
  ],
  hints: [
    'Nobody asks for a book before all walks are through. So a walk may leave a few marks, and the counting is done once at the end.',
    'Imagine all huts in a single row. A group signs from place 3 to place 7. Which two marks are enough, if you go through the row once at the end and add up?',
    'Now on the tree: put a mark at each end of the way and let the marks run towards hut 0, adding up. From which hut on are there too many, and what must be taken away there?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'huts, below each one its signatures' } },
    *steps({ inward }) {
      const tree = mountain(inward), draw = (say, tone, notes) => ({ say, tree: tree(tone, notes) })
      yield draw('Eight huts. The trails lead up to hut 0 in the drawing, and there is one way between any two huts.')
      yield draw('Two people walk from 6 to 3. Their way goes over 4 and 1, and in each of the four huts they sign.', { good: [6, 4, 1, 3] }, ['', 2, '', 2, 2, '', 2, ''])
      yield draw('Hut 0 is not on this way. The two turn off at hut 1, so they do not sign in 0.', { good: [6, 4, 1, 3], bad: [0] }, ['', 2, '', 2, 2, '', 2, ''])
      yield draw('One person walks from 5 to 7, over 2, 0, 1 and 4. The new signature is added to those that are there.', { good: [5, 2, 0, 1, 4, 7] }, [1, 3, 1, 2, 3, 1, 2, 1])
      yield draw('Three people walk from 4 to 6 and sign in these two huts.', { good: [4, 6] }, [1, 3, 1, 2, 6, 1, 5, 1])
      yield draw('Return the signatures of all huts in the order of their numbers: 1, 3, 1, 2, 6, 1, 5, 1.', {}, [1, 3, 1, 2, 6, 1, 5, 1])
    },
  },
  cases: [
    { name: 'One hut', in: { inward: [-1], walks: [[0, 0, 10000]] } },
    { name: 'Nobody leaves the hut', in: { inward: [-1, 0, 0, 1], walks: [[3, 3, 2], [0, 0, 5], [1, 1, 1]] } },
    { name: 'The ways meet in hut 0', in: { inward: [-1, 0, 0, 1, 2], walks: [[3, 4, 7], [4, 1, 2]] } },
    { name: 'One end lies on the way of the other', in: { inward: [-1, 0, 1, 2, 3], walks: [[1, 4, 3], [3, 2, 4]] } },
    { name: 'The same walk four times', in: { inward: [-1, 0, 1, 1], walks: [[2, 3, 1], [2, 3, 1], [3, 2, 1], [2, 3, 1]] } },
    { name: 'All huts around hut 0', in: { inward: [-1, 0, 0, 0, 0], walks: [[1, 2, 5], [3, 4, 6], [1, 0, 7]] } },
    { name: 'A long arm and short sides', in: { inward: [-1, 0, 1, 2, 0, 1, 2, 3], walks: [[7, 4, 1], [5, 6, 2], [6, 7, 3], [0, 3, 4]] } },
  ],
  large: [1000, 30000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 8) : n, near = r.chance(0.5)
    return {
      inward: r.list(count, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)),
      walks: r.list(n === undefined ? r.int(1, 4) : n, () => [r.int(0, count - 1), r.int(0, count - 1), r.int(1, n === undefined ? 9 : 10000)]),
    }
  },
  worst: (n) => ({ inward: range(-1, n - 1), walks: range(0, n).map((i) => [Math.min(i % 7, n - 1), Math.max(0, n - 1 - (i % 5)), 1 + (i % 9)]) }),

  approaches: [
    {
      id: 'walk-every-way',
      name: 'Walk along every way',
      time: 'O(n · q)', space: 'O(n)', growth: false,
      cost: 'With n huts and q walks, each walk may pass almost all huts, and every hut on the way gets its own addition.',
      idea: [
        'Stand at both ends of the way. Of the two huts the one with the larger number cannot lie on the way of the other towards hut 0. So its people sign, and you move this end one hut inwards.',
        'Do that until both ends stand in the same hut. That is where the two arms of the way meet. The people sign there once as well.',
      ],
      right: 'Trails lead to smaller numbers. So if the ends differ, the one with the larger number is not the meeting hut and has to move inwards. Every hut that is left behind was signed exactly once, and the meeting hut is signed at the end.',
      use: 'For a few walks, or when somebody wants to read a book between two walks.',
      views: { tree: TREE },
      *steps({ inward, walks }) {
        const tree = mountain(inward), book = Array(inward.length).fill(0)
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, tree: tree(tone, [...book]) })
        yield draw('begin', 'All books are empty. Take the walks one after the other.', {})
        for (const [from, to, count] of walks) {
          let a = from, b = to
          const done = []
          while (a !== b) {
            const v = Math.max(a, b), w = inward[v], other = Math.min(a, b)
            book[v] += count
            yield draw(v === a ? 'climb' : 'climb-b', `Walk from ${from} to ${to}: the ends are at ${a} and ${b}. The larger is ${v}. Add ${count} there and move on to ${w}.`, { kept: [...done], now: [v], pair: [other] }, { a, b, count })
            done.push(v)
            if (a > b) a = w; else b = w
          }
          book[a] += count
          yield draw('meet', `Both ends are in hut ${a}. Add ${count} there once. This walk is done.`, { kept: [...done], good: [a] }, { a, b, count })
        }
        yield draw('end', `All walks are through. The books have ${said(book)} signature${book.length === 1 && book[0] === 1 ? '' : 's'}.`, {})
        return book
      },
      code: {
        python: `
def signatures(inward, walks):
    book = [0] * len(inward)                  #@ begin
    for a, b, count in walks:
        while a != b:
            if a > b:
                book[a] += count              #@ climb
                a = inward[a]
            else:
                book[b] += count              #@ climb-b
                b = inward[b]
        book[a] += count                      #@ meet
    return book                               #@ end
`,
        js: `
function signatures(inward, walks) {
  const book = Array(inward.length).fill(0);   //@ begin
  for (let [a, b, count] of walks) {
    while (a !== b) {
      if (a > b) {
        book[a] += count;                     //@ climb
        a = inward[a];
      } else {
        book[b] += count;                     //@ climb-b
        b = inward[b];
      }
    }
    book[a] += count;                         //@ meet
  }
  return book;                                //@ end
}
`,
        java: `
class Solution {
  static int[] signatures(int[] inward, int[][] walks) {
    int[] book = new int[inward.length];            //@ begin
    for (int[] walk : walks) {
      int a = walk[0], b = walk[1], count = walk[2];
      while (a != b) {
        if (a > b) {
          book[a] += count;                         //@ climb
          a = inward[a];
        } else {
          book[b] += count;                         //@ climb-b
          b = inward[b];
        }
      }
      book[a] += count;                             //@ meet
    }
    return book;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> signatures(const vector<int>& inward, const vector<vector<int>>& walks) {
  vector<int> book(inward.size());                  //@ begin
  for (const vector<int>& walk : walks) {
    int a = walk[0], b = walk[1], count = walk[2];
    while (a != b) {
      if (a > b) {
        book[a] += count;                           //@ climb
        a = inward[a];
      } else {
        book[b] += count;                           //@ climb-b
        b = inward[b];
      }
    }
    book[a] += count;                               //@ meet
  }
  return book;                                      //@ end
}
`,
      },
    },
    {
      id: 'lay-the-huts-in-a-row',
      name: 'Lay the huts in a row, chain by chain',
      time: 'O(n + q log n)', space: 'O(n)', growth: false,
      cost: 'Leaving a chain means coming into a part with at least twice as many huts. So a way has at most about 2 · log₂ n stretches, and each needs only two marks.',
      idea: [
        'In a single row the work would be small: a mark `+count` at the first place of the way and `−count` behind the last. Adding up from left to right at the end gives all sums.',
        'So cut the tree into chains. From each hut the chain goes on to the neighbour further out that has the most huts behind it. Write the chains one after the other into a row.',
        'A way is then made of a few stretches of this row. As long as the ends lie in different chains, take the chain that begins with the larger number: mark the stretch from its first hut to the end that lies in it, and go on from the hut before the chain. In the same chain the last stretch lies between the two ends.',
      ],
      right: 'A chain lies in the row without gaps, so a piece of it is a stretch. The chain with the larger first number cannot contain the meeting hut, or the chain of the other end would begin with a still larger number. So its piece is on the way as a whole, and the end may jump over it.',
      use: 'When books are read between the walks. Then a Fenwick tree over the row takes the marks, and each question is quick as well.',
      views: { tree: { type: 'tree', label: 'huts, orange: the stretch' }, row: { type: 'row', label: 'the huts, chain after chain' }, marks: { type: 'row', label: 'marks, added up at the end' } },
      *steps({ inward, walks }) {
        const tree = mountain(inward), n = inward.length, { head, row, place, chains } = chainsOf(inward), marks = Array(n + 1).fill(0), book = Array(n).fill(0)
        const draw = (at, say, tone, vars = {}, cells = marks.map(signed), part, edge = []) => ({ at, say, vars, tree: tree(tone), row: { cells: row, tone: part ? { now: range(part[0], part[1] + 1) } : {} }, marks: { cells, tone: edge.length ? { good: edge } : {} } })
        yield draw('chain', chains.length === 1 ? 'All huts lie in one chain, so the row is the chain itself.' : `Cut the tree into chains and write them into a row: ${chains.length > 4 ? `${chains.length} chains` : said(chains.map((c) => c.join('–')))}. ${chains[0].length > 1 ? `The first follows the side with the most huts.` : ''}`.trim(), { kept: chains[0] })
        for (const [from, to, count] of walks) {
          let a = from, b = to
          const done = []
          while (head[a] !== head[b]) {
            if (head[a] < head[b]) [a, b] = [b, a]
            const h = head[a], part = [place[h], place[a]]
            marks[part[0]] += count; marks[part[1] + 1] -= count
            const huts = row.slice(part[0], part[1] + 1)
            yield draw('leave', `Walk ${from} to ${to}: ${a} and ${b} are in different chains. ${huts.length > 1 ? `The huts ${said(huts)} are` : `Hut ${a} is`} on the way: +${count} at place ${part[0]}, −${count} at ${part[1] + 1}. Go on at ${inward[h]}.`, { kept: [...done], now: huts, pair: [b] }, { a, b, count }, undefined, part, [part[0], part[1] + 1])
            done.push(...huts)
            a = inward[h]
          }
          const [lo, hi] = a < b ? [a, b] : [b, a], part = [place[lo], place[hi]], huts = row.slice(part[0], part[1] + 1)
          marks[part[0]] += count; marks[part[1] + 1] -= count
          yield draw('last', `Walk ${from} to ${to}: ${a === b ? `both ends are at ${a}` : `${a} and ${b} are in the same chain`}. Mark ${huts.length > 1 ? `the stretch ${huts.join('–')}` : `this one hut`}: +${count} at place ${part[0]}, −${count} at ${part[1] + 1}.`, { kept: done, now: huts }, { a, b, count }, undefined, part, [part[0], part[1] + 1])
        }
        let sum = 0
        const sums = row.map((v, i) => { sum += marks[i]; return (book[v] = sum) })
        yield draw('sum', `All walks are marked. Go through the row once and add up the marks. Each place now has the signatures of its hut.`, {}, {}, [...sums, ''])
        yield draw('end', `Read them off in the order of the hut numbers: ${book.join(', ')}.`, { good: range(0, n) }, {}, [...sums, ''])
        return book
      },
      code: {
        python: `
def signatures(inward, walks):
    n = len(inward)
    size, heavy = [1] * n, [-1] * n
    for v in range(n - 1, 0, -1):
        p = inward[v]
        size[p] += size[v]
        if heavy[p] < 0 or size[v] >= size[heavy[p]]:
            heavy[p] = v
    head, place, count_placed = [0] * n, [0] * n, 0
    for v in range(n):
        if v > 0 and heavy[inward[v]] == v:
            continue
        w = v
        while w >= 0:                         #@ chain
            head[w], place[w] = v, count_placed
            count_placed += 1
            w = heavy[w]

    marks = [0] * (n + 1)
    for a, b, count in walks:
        while head[a] != head[b]:
            if head[a] < head[b]:
                a, b = b, a
            marks[place[head[a]]] += count    #@ leave
            marks[place[a] + 1] -= count      #@ leave
            a = inward[head[a]]
        marks[place[min(a, b)]] += count      #@ last
        marks[place[max(a, b)] + 1] -= count  #@ last

    for i in range(1, n):
        marks[i] += marks[i - 1]              #@ sum
    return [marks[place[v]] for v in range(n)]   #@ end
`,
        js: `
function signatures(inward, walks) {
  const n = inward.length, size = Array(n).fill(1), heavy = Array(n).fill(-1);
  for (let v = n - 1; v > 0; v--) {
    const p = inward[v];
    size[p] += size[v];
    if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v;
  }
  const head = Array(n), place = Array(n);
  let placed = 0;
  for (let v = 0; v < n; v++) {
    if (v > 0 && heavy[inward[v]] === v) continue;
    for (let w = v; w >= 0; w = heavy[w]) {   //@ chain
      head[w] = v;
      place[w] = placed++;
    }
  }

  const marks = Array(n + 1).fill(0);
  for (let [a, b, count] of walks) {
    while (head[a] !== head[b]) {
      if (head[a] < head[b]) [a, b] = [b, a];
      marks[place[head[a]]] += count;         //@ leave
      marks[place[a] + 1] -= count;           //@ leave
      a = inward[head[a]];
    }
    marks[place[Math.min(a, b)]] += count;    //@ last
    marks[place[Math.max(a, b)] + 1] -= count;   //@ last
  }

  for (let i = 1; i < n; i++) marks[i] += marks[i - 1];   //@ sum
  return place.map((i) => marks[i]);          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] signatures(int[] inward, int[][] walks) {
    int n = inward.length;
    int[] size = new int[n], heavy = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(heavy, -1);
    for (int v = n - 1; v > 0; v--) {
      int p = inward[v];
      size[p] += size[v];
      if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v;
    }
    int[] head = new int[n], place = new int[n];
    int placed = 0;
    for (int v = 0; v < n; v++) {
      if (v > 0 && heavy[inward[v]] == v) continue;
      for (int w = v; w >= 0; w = heavy[w]) {       //@ chain
        head[w] = v;
        place[w] = placed++;
      }
    }

    int[] marks = new int[n + 1];
    for (int[] walk : walks) {
      int a = walk[0], b = walk[1], count = walk[2];
      while (head[a] != head[b]) {
        if (head[a] < head[b]) {
          int other = a;
          a = b;
          b = other;
        }
        marks[place[head[a]]] += count;             //@ leave
        marks[place[a] + 1] -= count;               //@ leave
        a = inward[head[a]];
      }
      marks[place[Math.min(a, b)]] += count;        //@ last
      marks[place[Math.max(a, b)] + 1] -= count;    //@ last
    }

    for (int i = 1; i < n; i++) marks[i] += marks[i - 1];   //@ sum
    int[] book = new int[n];
    for (int v = 0; v < n; v++) book[v] = marks[place[v]];
    return book;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> signatures(const vector<int>& inward, const vector<vector<int>>& walks) {
  int n = inward.size();
  vector<int> size(n, 1), heavy(n, -1);
  for (int v = n - 1; v > 0; v--) {
    int p = inward[v];
    size[p] += size[v];
    if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v;
  }
  vector<int> head(n), place(n);
  int placed = 0;
  for (int v = 0; v < n; v++) {
    if (v > 0 && heavy[inward[v]] == v) continue;
    for (int w = v; w >= 0; w = heavy[w]) {         //@ chain
      head[w] = v;
      place[w] = placed++;
    }
  }

  vector<int> marks(n + 1);
  for (const vector<int>& walk : walks) {
    int a = walk[0], b = walk[1], count = walk[2];
    while (head[a] != head[b]) {
      if (head[a] < head[b]) swap(a, b);
      marks[place[head[a]]] += count;               //@ leave
      marks[place[a] + 1] -= count;                 //@ leave
      a = inward[head[a]];
    }
    marks[place[min(a, b)]] += count;               //@ last
    marks[place[max(a, b)] + 1] -= count;           //@ last
  }

  for (int i = 1; i < n; i++) marks[i] += marks[i - 1];   //@ sum
  vector<int> book(n);
  for (int v = 0; v < n; v++) book[v] = marks[place[v]];
  return book;                                      //@ end
}
`,
      },
    },
    {
      id: 'four-marks-on-the-tree',
      name: 'Four marks for each way, added up from outside',
      time: 'O(n + q log n)', space: 'O(n)', growth: false,
      cost: 'A way costs four marks and the search for its meeting hut, at most about 2 · log₂ n jumps from chain to chain. The adding up at the end looks at every hut once.',
      idea: [
        'Let the marks run on the tree itself. At the end every hut hands its sum on to the hut further in. So a mark of `+count` at `a` counts for `a` and for all huts from there to hut 0.',
        'Do that at both ends. The two marks run along the two arms and come together at the meeting hut. There they count twice, so put `−count` at this hut. From the next hut further in they must not count at all, so put `−count` there too.',
        'The meeting hut is found as in the way before: jump from chain to chain until both ends are in the same one. The smaller number is the meeting hut.',
      ],
      right: 'A hut gets all marks that lie in it or further out. On an arm that is one `+count`. In the meeting hut it is two of them and one `−count`, together one. Further in it is two and two, together 0. Huts beside the way get none of the marks. So each walk adds `count` exactly on its way.',
      use: 'The one to write when all ways are known before the first question. Four marks and one loop are easy to remember, and any method for the meeting hut will do.',
      views: { tree: { type: 'tree', label: 'below: first the marks, then the sums' } },
      *steps({ inward, walks }) {
        const tree = mountain(inward), n = inward.length, { head, chains } = chainsOf(inward), book = Array(n).fill(0), done = []
        const notes = () => book.map((x, i) => (done.includes(i) ? x : signed(x)))
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, tree: tree(tone, notes()) })
        yield draw('chain', chains.length === 1 ? 'All huts lie in one chain. The meeting hut is always the end with the smaller number.' : `Cut the tree into chains for quick jumps: ${chains.length > 4 ? `${chains.length} chains` : said(chains.map((c) => c.join('–')))}. No marks yet.`, { kept: chains[0] })
        for (const [from, to, count] of walks) {
          const { all, meet } = wayOf(inward, from, to), jumps = [], arms = new Set()
          let a = from, b = to
          while (head[a] !== head[b]) { if (head[a] > head[b]) { a = inward[head[a]]; jumps.push(a); arms.add('jump') } else { b = inward[head[b]]; jumps.push(b); arms.add('jump-b') } }
          book[from] += count; book[to] += count
          yield draw(['ends', ...arms], `Walk from ${from} to ${to}, ${people(count)}: put +${count} at ${from === to ? `${from}, twice` : 'both ends'}. The two arms meet in hut ${meet}${jumps.length ? `, found with ${jumps.length === 1 ? 'one jump' : `${jumps.length} jumps`}` : ', in the same chain'}.`, { now: [from, to], pair: all.filter((v) => v !== from && v !== to) }, { a: from, b: to, count })
          book[meet] -= count
          if (meet) book[inward[meet]] -= count
          yield draw(meet ? ['back', 'further'] : 'back', `In ${meet} both marks would count, so put −${count} there. ${meet ? `And from ${inward[meet]} on nobody of this group has signed, so −${count} there too.` : 'Nothing lies further in than 0, so that is all.'}`, { bad: meet ? [meet, inward[meet]] : [meet], pair: all.filter((v) => v !== meet) }, { a: from, b: to, count })
        }
        for (let v = n - 1; v > 0; v--) {
          const p = inward[v]
          done.push(v)
          book[p] += book[v]
          yield draw('add', `Hut ${v} is complete with ${book[v]}. Hand the ${book[v]} on to ${p}.`, { good: [...done].filter((x) => x !== v), now: [v], pair: [p] }, { v })
        }
        done.push(0)
        yield draw('end', `Hut 0 is complete with ${book[0]}. The books have ${said(book)}.`, { good: range(0, n) })
        return book
      },
      code: {
        python: `
def signatures(inward, walks):
    n = len(inward)
    size, heavy = [1] * n, [-1] * n
    for v in range(n - 1, 0, -1):
        p = inward[v]
        size[p] += size[v]
        if heavy[p] < 0 or size[v] >= size[heavy[p]]:
            heavy[p] = v
    head = list(range(n))
    for v in range(1, n):
        if heavy[inward[v]] == v:
            head[v] = head[inward[v]]         #@ chain

    book = [0] * n
    for a, b, count in walks:
        book[a] += count                      #@ ends
        book[b] += count                      #@ ends
        while head[a] != head[b]:
            if head[a] > head[b]:
                a = inward[head[a]]           #@ jump
            else:
                b = inward[head[b]]           #@ jump-b
        meet = min(a, b)
        book[meet] -= count                   #@ back
        if meet > 0:
            book[inward[meet]] -= count       #@ further

    for v in range(n - 1, 0, -1):
        book[inward[v]] += book[v]            #@ add
    return book                               #@ end
`,
        js: `
function signatures(inward, walks) {
  const n = inward.length, size = Array(n).fill(1), heavy = Array(n).fill(-1);
  for (let v = n - 1; v > 0; v--) {
    const p = inward[v];
    size[p] += size[v];
    if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v;
  }
  const head = inward.map((_, v) => v);
  for (let v = 1; v < n; v++) {
    if (heavy[inward[v]] === v) head[v] = head[inward[v]];   //@ chain
  }

  const book = Array(n).fill(0);
  for (let [a, b, count] of walks) {
    book[a] += count;                         //@ ends
    book[b] += count;                         //@ ends
    while (head[a] !== head[b]) {
      if (head[a] > head[b]) a = inward[head[a]];   //@ jump
      else b = inward[head[b]];               //@ jump-b
    }
    const meet = Math.min(a, b);
    book[meet] -= count;                      //@ back
    if (meet > 0) book[inward[meet]] -= count;   //@ further
  }

  for (let v = n - 1; v > 0; v--) book[inward[v]] += book[v];   //@ add
  return book;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] signatures(int[] inward, int[][] walks) {
    int n = inward.length;
    int[] size = new int[n], heavy = new int[n], head = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(heavy, -1);
    for (int v = n - 1; v > 0; v--) {
      int p = inward[v];
      size[p] += size[v];
      if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v;
    }
    for (int v = 1; v < n; v++) {
      head[v] = heavy[inward[v]] == v ? head[inward[v]] : v;   //@ chain
    }

    int[] book = new int[n];
    for (int[] walk : walks) {
      int a = walk[0], b = walk[1], count = walk[2];
      book[a] += count;                             //@ ends
      book[b] += count;                             //@ ends
      while (head[a] != head[b]) {
        if (head[a] > head[b]) a = inward[head[a]];   //@ jump
        else b = inward[head[b]];                   //@ jump-b
      }
      int meet = Math.min(a, b);
      book[meet] -= count;                          //@ back
      if (meet > 0) book[inward[meet]] -= count;    //@ further
    }

    for (int v = n - 1; v > 0; v--) book[inward[v]] += book[v];   //@ add
    return book;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> signatures(const vector<int>& inward, const vector<vector<int>>& walks) {
  int n = inward.size();
  vector<int> size(n, 1), heavy(n, -1), head(n);
  for (int v = n - 1; v > 0; v--) {
    int p = inward[v];
    size[p] += size[v];
    if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v;
  }
  for (int v = 1; v < n; v++) {
    head[v] = heavy[inward[v]] == v ? head[inward[v]] : v;   //@ chain
  }

  vector<int> book(n);
  for (const vector<int>& walk : walks) {
    int a = walk[0], b = walk[1], count = walk[2];
    book[a] += count;                               //@ ends
    book[b] += count;                               //@ ends
    while (head[a] != head[b]) {
      if (head[a] > head[b]) a = inward[head[a]];   //@ jump
      else b = inward[head[b]];                     //@ jump-b
    }
    int meet = min(a, b);
    book[meet] -= count;                            //@ back
    if (meet > 0) book[inward[meet]] -= count;      //@ further
  }

  for (int v = n - 1; v > 0; v--) book[inward[v]] += book[v];   //@ add
  return book;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hands the sums on before they are complete',
      js: `
function signatures(inward, walks) {
  const book = Array(inward.length).fill(0);
  for (let [a, b, count] of walks) {
    book[a] += count; book[b] += count;
    while (a !== b) { if (a > b) a = inward[a]; else b = inward[b]; }
    book[a] -= count;
    if (a > 0) book[inward[a]] -= count;
  }
  for (let v = 1; v < inward.length; v++) book[inward[v]] += book[v];
  return book;
}
`,
    },
    {
      name: 'Forgets the hut further in than the meeting hut',
      js: `
function signatures(inward, walks) {
  const book = Array(inward.length).fill(0);
  for (let [a, b, count] of walks) {
    book[a] += count; book[b] += count;
    while (a !== b) { if (a > b) a = inward[a]; else b = inward[b]; }
    book[a] -= count;
  }
  for (let v = inward.length - 1; v > 0; v--) book[inward[v]] += book[v];
  return book;
}
`,
    },
    {
      name: 'Compares the huts and not the starts of their chains',
      js: `
function signatures(inward, walks) {
  const n = inward.length, size = Array(n).fill(1), heavy = Array(n).fill(-1), book = Array(n).fill(0), head = [0];
  for (let v = n - 1; v > 0; v--) { const p = inward[v]; size[p] += size[v]; if (heavy[p] < 0 || size[v] >= size[heavy[p]]) heavy[p] = v; }
  for (let v = 1; v < n; v++) head[v] = heavy[inward[v]] === v ? head[inward[v]] : v;
  for (let [a, b, count] of walks) {
    book[a] += count; book[b] += count;
    while (head[a] !== head[b]) { if (a > b) a = inward[head[a]]; else b = inward[head[b]]; }
    const meet = Math.min(a, b);
    if (meet >= 0) book[meet] -= count;
    if (meet > 0) book[inward[meet]] -= count;
  }
  for (let v = n - 1; v > 0; v--) book[inward[v]] += book[v];
  return book;
}
`,
    },
    {
      name: 'Signs twice when a group stays in one hut',
      js: `
function signatures(inward, walks) {
  const book = Array(inward.length).fill(0);
  for (let [a, b, count] of walks) {
    book[a] += count; book[b] += count;
    if (a === b) continue;
    while (true) {
      if (a > b) { a = inward[a]; if (a === b) break; book[a] += count; } else { b = inward[b]; if (a === b) break; book[b] += count; }
    }
  }
  return book;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up in the wrong direction', text: 'A hut may hand its sum on only when all huts further out have handed theirs to it. So go from the last number to the first. In the other direction a mark comes only one hut far.', wrong: 'Hands the sums on before they are complete', shows: { inward: [-1, 0, 1], walks: [[2, 0, 4]] } },
    { title: 'Leaving a mark running', text: 'If only the meeting hut gets a minus, one mark runs on to hut 0 and counts in every hut on its way. Take it away in the next hut further in than the meeting hut. Only if they meet in hut 0 there is no such hut.', wrong: 'Forgets the hut further in than the meeting hut', shows: { inward: [-1, 0, 1, 1], walks: [[2, 3, 4]] } },
    { title: 'Jumping with the wrong end', text: 'With single steps the hut with the larger number moves. With jumps over whole chains the two first huts have to be compared. A hut with a large number may lie in a chain that begins at 0, and its jump would go past the meeting hut.', wrong: 'Compares the huts and not the starts of their chains', shows: { inward: [-1, 0, 1, 1, 3], walks: [[4, 2, 3]] } },
    { title: 'Forgetting the walk that stays', text: 'From a hut to itself the way has one hut and is signed once. The four marks take care of it: twice plus, once minus.', wrong: 'Signs twice when a group stays in one hut', shows: { inward: [-1], walks: [[0, 0, 5]] } },
  ],
  questions: [
    { q: 'What is a difference array?', a: 'A row that holds changes and not values. To add a number from one place to another, write plus at the first place and minus behind the last. Going through once and adding up turns the changes into values. On a tree the adding up runs from the ends to the top.' },
    { q: 'What are heavy paths?', a: 'Chains in a tree that always go on to the side with the most nodes. Whoever leaves a chain on the way up comes into a part at least twice as large. So any way touches only about log₂ n chains on each side.' },
    { q: 'What if the lines get the number and not the nodes?', a: 'Let each node stand for the line above it. Then the meeting node must not count at all, for its line is not on the way. So take away twice the number at the meeting node and nothing above it.' },
    { q: 'Can I ask for a book between two walks?', a: 'Not with marks that are added up only once at the end. Lay the huts in a row chain by chain and keep the marks in a Fenwick tree. Then a walk costs about log₂ n · log₂ n steps, and a question about log₂ n.' },
    { q: 'Do I need the chains for the meeting hut?', a: 'No, every method for the first common node above two others works, for example a table of jumps of 1, 2, 4, 8 huts. The chains need less memory: one number for each hut.' },
  ],
  related: ['common-ancestor-for-many-pairs', 'largest-line-between-two-nodes', 'add-to-a-range-ask-for-one-place', 'sums-below-a-node-while-values-change'],
}
