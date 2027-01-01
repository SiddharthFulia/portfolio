const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const waysOf = (n) => (n < 0 ? [] : n ? [...waysOf(n - 1).map((w) => [1, ...w]), ...waysOf(n - 2).map((w) => [2, ...w])] : [[]])
const row = (way) => (way.length ? way.join(', ') : 'nothing')
const steps = (n) => (n === 1 ? '1 step' : `${n} steps`)
// The whole search as a tree: each point is a place on the stairs and shows how many steps are left.
function treeOf(n) {
  const cells = [], kids = [], child = []
  const add = (left) => { const v = cells.push(left) - 1; kids.push([]); child.push({}); for (const s of [1, 2]) if (s <= left) { child[v][s] = add(left - s); kids[v].push(child[v][s]) } return v }
  add(n)
  return { cells, kids, child }
}

export default {
  rank: 18002,
  title: 'Write out all ways up the stairs',
  also: ['list all ways to climb a staircase', 'compositions of a number into ones and twos', 'print every path up the steps'],
  level: 'easy',
  sections: ['dp-sequences'],
  parts: { backtracking: 'recursion', 'dp-sequences': 'climbing-stairs' },
  tags: ['backtracking', 'recursion'],
  topics: ['stacks'],
  about: 'Go up with steps of one or two and list every way there is: choose, go on, take the choice back.',

  task: [
    'A lighthouse keeper goes up the same stairs every evening. With each stride he takes one step or two. He wants to go another way each day until he has used them all.',
    'You get the number of steps `n`. Return all ways to the top, each as the list of its strides. A way with a 1 comes before a way with a 2 at the first place where the two differ. For 0 steps there is one way, the empty list: he is there already.',
  ],
  call: {
    name: 'allWaysUp',
    takes: { n: { type: 'int', label: 'Number of steps', min: 0, max: 20, most: 5 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { n: 4 }, out: [[1, 1, 1, 1], [1, 1, 2], [1, 2, 1], [2, 1, 1], [2, 2]], why: 'Five ways. 1, 1, 2 and 1, 2, 1 and 2, 1, 1 have the same strides, but he touches other steps each time.' },
    { in: { n: 1 }, out: [[1]], why: 'A stride of 2 would end above the top, so there is one way.' },
  ],
  limits: [
    { is: 'n from 0 to 20', so: 'For 20 steps there are 10,946 ways to write down. Each further step makes that about 1.6 times as many.' },
  ],
  hints: [
    'Forget the whole way. What can the first stride be, and what is left to do after it?',
    'After a stride of 1 the same question waits with one step less, after a stride of 2 with two less. When is a way finished?',
    'Keep one list with the strides so far. Put a stride in, go on from there, and take it out again before you try the other one.',
  ],
  asks: {
    views: { stairs: { type: 'row', bars: true, index: false, label: 'the stairs, coloured where he treads' } },
    *steps({ n }) {
      const draw = (say, way, extra = {}) => { let at = 0; const on = way.map((s) => (at += s) - 1); return { say, stairs: { cells: range(1, n + 1), tone: { good: on, ...extra } } } }
      yield draw('Stairs with 4 steps. He stands on the floor in front of them and wants to get to the top.', [])
      yield draw('He can take one step with each stride. That is the way 1, 1, 1, 1.', [1, 1, 1, 1])
      yield draw('A stride of 2 leaves out a step. With 2, 2 he treads on two of them only.', [2, 2], { gone: [0, 2] })
      yield draw('1, 2, 1 is another way.', [1, 2, 1], { gone: [1] })
      yield draw('So is 2, 1, 1. The strides are the same as before, but their order is not, and that counts.', [2, 1, 1], { gone: [0] })
      yield draw('No stride may lead above the top. After 1, 2 one step is left, so the next stride can only be a 1.', [1, 2], { now: [3], gone: [1] })
      yield draw('Return all five ways: 1, 1, 1, 1, then 1, 1, 2, then 1, 2, 1, then 2, 1, 1 and at last 2, 2.', [])
    },
  },
  hidden: [
    { name: 'No step at all', in: { n: 0 }, breaks: 'Returning no way. He stands at the top already, and that is one way whose list of strides is empty.', catches: ['Finds no way for 0 steps'] },
    { name: 'Two steps', in: { n: 2 }, breaks: 'Leaving a stride in the list after trying it. The way with the 2 would come out as 1, 1, 2.', catches: ['Does not take a stride back', 'Tries the large stride first'] },
    { name: 'Three steps', in: { n: 3 }, breaks: 'Letting the strides only grow. 2, 1 is missing then, and it is a way of its own beside 1, 2.', catches: ['Lets the strides only grow'] },
    { name: 'Five steps', in: { n: 5 }, breaks: 'Storing one and the same list eight times. It goes on changing, and in the end all eight entries are empty.', catches: ['Stores the one list, not a copy'] },
    { name: 'Six steps', in: { n: 6 }, breaks: 'The right ways in the wrong order, such as all those with a 2 in front at the top of the list.', catches: ['Tries the large stride first'] },
    { name: 'Nine steps', in: { n: 9 }, breaks: 'A search that ends with a way too high. All 55 ways have to add up to 9.', catches: ['Strides past the top'] },
    { name: 'The highest stairs', make: () => ({ n: 20 }), breaks: 'Keeping only rows that go up in size. Of the 10,946 ways just 11 would be left.', catches: ['Lets the strides only grow', 'Tries the large stride first'] },
  ],
  random: (r) => ({ n: r.int(0, 5) }),

  approaches: [
    {
      id: 'from-shorter-stairs',
      name: 'Put a stride in front of the shorter ways',
      time: 'O(n · φⁿ)', space: 'O(n · φⁿ)',
      cost: 'The ways for n are as many as those for the two numbers below it together, so each step makes them φ times as many, about 1.6. Each one is copied stride by stride. All lists for shorter stairs stay in memory.',
      idea: [
        'Every way begins with a 1 or with a 2. What follows a 1 is a way up stairs with one step less. What follows a 2 is a way up stairs with two steps less.',
        'So begin with the shortest stairs and write down their lists. Each next list is made from the two before it: a 1 in front of everything in the last one, then a 2 in front of everything in the one before that.',
      ],
      right: 'Cut the first stride off any way for n steps. What is left is a way for n − 1 or n − 2 steps, and that stands in one of the two lists, once. So no way is missing and none comes twice. The ones with a 1 in front are written first, and inside both groups the order of the shorter list stays, so the order is right too.',
      use: 'When the lists for all shorter stairs are wanted as well, or to see where the number of ways comes from.',
      views: { shorter: { type: 'grid', label: 'ways for the stairs they are made from' }, found: { type: 'grid', label: 'ways for these stairs' } },
      *steps({ n }) {
        const all = [[[]]], show = (list) => list.map((w) => (w.length ? w : ['']))
        yield { at: 'begin', say: 'For 0 steps there is one way, an empty list. Everything else grows out of it.', vars: { steps: 0 }, shorter: { rows: [] }, found: { rows: show(all[0]), left: ['0'] } }
        for (let k = 1; k <= n; k++) {
          const one = all[k - 1].map((w) => [1, ...w]), two = k > 1 ? all[k - 2].map((w) => [2, ...w]) : [], both = [...one, ...two]
          const from = [...all[k - 1], ...(k > 1 ? all[k - 2] : [])], left = from.map((_, i) => (i < one.length ? `${k - 1}` : `${k - 2}`))
          const cellsOf = (list, a, b) => list.flatMap((w, r) => (r >= a && r < b ? w.map((_, c) => [r, c]) : []))
          yield { at: 'one', say: `For ${steps(k)}: a 1 in front of ${one.length === 1 ? 'the only way' : `each of the ${one.length} ways`} for ${k - 1}.`, vars: { steps: k }, shorter: { rows: show(from), left, tone: { pair: cellsOf(show(from), 0, one.length) } }, found: { rows: show(one), left: one.map(() => `${k}`), tone: { now: one.map((_, r) => [r, 0]), pair: one.flatMap((w, r) => range(1, w.length).map((c) => [r, c])) } } }
          if (k > 1) yield { at: 'two', say: `And a 2 in front of ${two.length === 1 ? 'the only way' : `each of the ${two.length} ways`} for ${k - 2}. That makes ${one.length} + ${two.length} = ${both.length}.`, vars: { steps: k }, shorter: { rows: show(from), left, tone: { pair: cellsOf(show(from), one.length, from.length) } }, found: { rows: show(both), left: both.map(() => `${k}`), tone: { now: two.map((_, r) => [one.length + r, 0]), pair: two.flatMap((w, r) => range(1, w.length).map((c) => [one.length + r, c])) } } }
          all.push(both)
        }
        yield { at: 'end', say: `The list for ${steps(n)} holds ${all[n].length === 1 ? 'the 1 way' : `all ${all[n].length} ways`}.`, vars: {}, shorter: { rows: [] }, found: { rows: show(all[n]), left: all[n].map(() => `${n}`), tone: { good: all[n].flatMap((w, r) => w.map((_, c) => [r, c])) } } }
        return all[n]
      },
      code: {
        python: `
def all_ways_up(n):
    ways = [[[]]]                                            #@ begin
    for steps in range(1, n + 1):
        found = [[1] + way for way in ways[steps - 1]]       #@ one
        if steps > 1:
            found += [[2] + way for way in ways[steps - 2]]  #@ two
        ways.append(found)
    return ways[n]                                           #@ end
`,
        js: `
function allWaysUp(n) {
  const ways = [[[]]];                                          //@ begin
  for (let steps = 1; steps <= n; steps++) {
    const found = [];
    for (const way of ways[steps - 1]) found.push([1, ...way]);   //@ one
    if (steps > 1) {
      for (const way of ways[steps - 2]) found.push([2, ...way]); //@ two
    }
    ways.push(found);
  }
  return ways[n];                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] allWaysUp(int n) {
    List<List<int[]>> ways = new ArrayList<>();
    ways.add(List.of(new int[0]));                              //@ begin
    for (int steps = 1; steps <= n; steps++) {
      List<int[]> found = new ArrayList<>();
      for (int[] way : ways.get(steps - 1)) found.add(inFront(1, way));     //@ one
      if (steps > 1) {
        for (int[] way : ways.get(steps - 2)) found.add(inFront(2, way));   //@ two
      }
      ways.add(found);
    }
    return ways.get(n).toArray(new int[0][]);                   //@ end
  }

  static int[] inFront(int stride, int[] way) {
    int[] longer = new int[way.length + 1];
    longer[0] = stride;
    System.arraycopy(way, 0, longer, 1, way.length);
    return longer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> inFront(int stride, const vector<int>& way) {
  vector<int> longer{stride};
  longer.insert(longer.end(), way.begin(), way.end());
  return longer;
}

vector<vector<int>> allWaysUp(int n) {
  vector<vector<vector<int>>> ways{{{}}};                       //@ begin
  for (int steps = 1; steps <= n; steps++) {
    vector<vector<int>> found;
    for (auto& way : ways[steps - 1]) found.push_back(inFront(1, way));     //@ one
    if (steps > 1) {
      for (auto& way : ways[steps - 2]) found.push_back(inFront(2, way));   //@ two
    }
    ways.push_back(found);
  }
  return ways[n];                                               //@ end
}
`,
      },
    },
    {
      id: 'choose-and-take-back',
      name: 'Choose, go on, take it back',
      time: 'O(n · φⁿ)', space: 'O(n)',
      cost: 'φ is about 1.6, the factor by which the ways grow. Each one is copied once when it is finished. Apart from the answer there is a single list of at most n strides.',
      idea: [
        'Walk up with a notebook. At each place you have at most two choices. Take the first one, write it down and go on from there as if nothing else existed.',
        'At the top, copy the page. Then go back to the last place with a choice left, cross out what you wrote since, and take the other stride. This walking back and trying again is called **backtracking**.',
      ],
      right: 'At every place both strides are tried whenever they fit, so each way to the top is walked exactly once. Before the second stride is tried, the first one is crossed out. So the notebook always holds the strides from the floor to the place where he stands, and nothing else. Since the 1 is tried first everywhere, the ways come in the right order.',
      use: 'The usual way for “list all …”. The same three lines fit for choosing numbers, putting letters in order or walking through a maze.',
      views: { places: { type: 'tree', label: 'steps left, 1 to the left and 2 to the right' }, path: { type: 'row', index: false, label: 'path: the strides so far' }, ways: { type: 'map', label: 'copied at the top' } },
      *steps({ n }) {
        const { cells, kids, child } = treeOf(n), path = [], on = [0], ways = [], tops = [], dead = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { left: cells[on.at(-1)] }, places: { cells, kids, tone: { pair: on.slice(0, -1), now: on.slice(-1), good: tops.filter((v) => v !== on.at(-1)), gone: dead, ...tone } }, path: { cells: [...path], tone: { now: path.length ? [path.length - 1] : [] } }, ways: { pairs: ways.map((w, i) => [`${i + 1}`, row(w)]) } })
        const found = () => { ways.push([...path]); tops.push(on.at(-1)) }
        if (!n) { found(); yield draw('found', 'No step is left right at the start. Copy the empty path, that is the only way.', { now: [], good: [0] }); return ways }
        yield draw([], `He stands on the floor with ${steps(n)} above him. The notebook is empty.`)
        let lost = null
        function* climb(v, left) {
          if (!left) return
          for (const stride of [1, 2]) {
            if (stride > left) continue
            path.push(stride); on.push(child[v][stride])
            const rest = left - stride
            if (!rest) found()
            yield draw([...(lost === null ? [] : ['back']), 'choose', ...(rest ? [] : ['found'])], `${lost === null ? `Take a ${stride}` : `Cross out back to where ${left} are left and take the ${stride}`}. ${rest ? `${steps(rest)} ${rest === 1 ? 'is' : 'are'} left.` : `That is the top. Copy the path: ${row(path)}.`}`, rest ? {} : { now: [], good: [...tops] })
            lost = null
            yield* climb(child[v][stride], rest)
            path.pop(); on.pop()
            lost = true
          }
        }
        yield* climb(0, n)
        yield draw('end', `Back on the floor, and no stride is left to try. ${ways.length === 1 ? 'There is 1 way' : `There are ${ways.length} ways`}.`, { now: [], good: tops })
        return ways
      },
      code: {
        python: `
def all_ways_up(n):
    ways, path = [], []

    def climb(left):
        if left == 0:
            ways.append(path[:])      #@ found
            return                    #@ found
        for stride in (1, 2):
            if stride <= left:        #@ choose
                path.append(stride)   #@ choose
                climb(left - stride)  #@ choose
                path.pop()            #@ back

    climb(n)
    return ways                       #@ end
`,
        js: `
function allWaysUp(n) {
  const ways = [], path = [];

  function climb(left) {
    if (left === 0) {
      ways.push([...path]);           //@ found
      return;                         //@ found
    }
    for (const stride of [1, 2]) {
      if (stride > left) continue;    //@ choose
      path.push(stride);              //@ choose
      climb(left - stride);           //@ choose
      path.pop();                     //@ back
    }
  }

  climb(n);
  return ways;                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] allWaysUp(int n) {
    List<int[]> ways = new ArrayList<>();
    climb(n, new ArrayList<>(), ways);
    return ways.toArray(new int[0][]);   //@ end
  }

  static void climb(int left, List<Integer> path, List<int[]> ways) {
    if (left == 0) {
      ways.add(path.stream().mapToInt(s -> s).toArray());   //@ found
      return;                            //@ found
    }
    for (int stride = 1; stride <= 2; stride++) {
      if (stride > left) continue;       //@ choose
      path.add(stride);                  //@ choose
      climb(left - stride, path, ways);  //@ choose
      path.remove(path.size() - 1);      //@ back
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void climb(int left, vector<int>& path, vector<vector<int>>& ways) {
  if (left == 0) {
    ways.push_back(path);                //@ found
    return;                              //@ found
  }
  for (int stride = 1; stride <= 2; stride++) {
    if (stride > left) continue;         //@ choose
    path.push_back(stride);              //@ choose
    climb(left - stride, path, ways);    //@ choose
    path.pop_back();                     //@ back
  }
}

vector<vector<int>> allWaysUp(int n) {
  vector<vector<int>> ways;
  vector<int> path;
  climb(n, path, ways);
  return ways;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the strides only grow',
      js: `
function allWaysUp(n) {
  const ways = [], path = [];
  function climb(left, least) {
    if (left === 0) { ways.push([...path]); return; }
    for (let stride = least; stride <= 2; stride++) {
      if (stride > left) continue;
      path.push(stride);
      climb(left - stride, stride);
      path.pop();
    }
  }
  climb(n, 1);
  return ways;
}
`,
    },
    {
      name: 'Does not take a stride back',
      js: `
function allWaysUp(n) {
  const ways = [], path = [];
  function climb(left) {
    if (left === 0) { ways.push([...path]); return; }
    for (const stride of [1, 2]) {
      if (stride > left) continue;
      path.push(stride);
      climb(left - stride);
    }
  }
  climb(n);
  return ways;
}
`,
    },
    {
      name: 'Stores the one list, not a copy',
      js: `
function allWaysUp(n) {
  const ways = [], path = [];
  function climb(left) {
    if (left === 0) { ways.push(path); return; }
    for (const stride of [1, 2]) {
      if (stride > left) continue;
      path.push(stride);
      climb(left - stride);
      path.pop();
    }
  }
  climb(n);
  return ways;
}
`,
    },
    {
      name: 'Tries the large stride first',
      js: `
function allWaysUp(n) {
  const ways = [], path = [];
  function climb(left) {
    if (left === 0) { ways.push([...path]); return; }
    for (const stride of [2, 1]) {
      if (stride > left) continue;
      path.push(stride);
      climb(left - stride);
      path.pop();
    }
  }
  climb(n);
  return ways;
}
`,
    },
    {
      name: 'Strides past the top',
      js: `
function allWaysUp(n) {
  const ways = [], path = [];
  function climb(left) {
    if (left <= 0) { ways.push([...path]); return; }
    for (const stride of [1, 2]) {
      path.push(stride);
      climb(left - stride);
      path.pop();
    }
  }
  climb(n);
  return ways;
}
`,
    },
    {
      name: 'Finds no way for 0 steps',
      js: `
function allWaysUp(n) {
  const ways = [], path = [];
  function climb(left) {
    for (const stride of [1, 2]) {
      if (stride > left) continue;
      path.push(stride);
      if (stride === left) ways.push([...path]);
      else climb(left - stride);
      path.pop();
    }
  }
  climb(n);
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving the last stride in the list', text: 'After the call comes back, the stride you tried is still in `path`. Without the line that takes it out, the next try is written behind it, and the lists grow longer and longer.', wrong: 'Does not take a stride back', shows: { n: 2 } },
    { title: 'Putting the list itself into the answer', text: '`ways.push(path)` stores no strides, only the address of the one list. The search goes on and empties it, so the answer ends as a row of empty lists. Store a copy.', wrong: 'Stores the one list, not a copy', shows: { n: 3 } },
    { title: 'Treating 1, 2 and 2, 1 as one way', text: 'When you choose numbers for a sum, the order does not matter, and a rule like “never smaller than the last one” avoids repeats. On stairs the order is the way.', wrong: 'Lets the strides only grow', shows: { n: 3 } },
    { title: 'Checking too late whether a stride fits', text: 'If the end is `left <= 0`, a stride of 2 over the last single step counts as an arrival. Look before the stride whether it fits, or throw the way away below 0.', wrong: 'Strides past the top', shows: { n: 1 } },
  ],
  questions: [
    { q: 'What is the difference between recursion and backtracking?', a: 'Recursion only means that a function calls itself. Backtracking is what you do with it here: change something, call, and undo the change, so that the next try begins from the same state.' },
    { q: 'How many ways are there, without listing them?', a: 'Add the numbers for the two shorter stairs: 1, 1, 2, 3, 5, 8 and so on. For the number alone two variables are enough, and a hundred steps are no problem. Listing them all would never end.' },
    { q: 'What if he can also take three steps at once?', a: 'Put the 3 into the loop over the strides. The check whether the stride fits and the line that takes it back stay as they are.' },
    { q: 'Why does the order come out right without sorting?', a: 'Because the 1 is tried before the 2 at every place. Everything that begins like the path so far and goes on with a 1 is finished before the first way with a 2 there is written.' },
  ],
  related: ['ways-to-climb-the-stairs', 'numbers-that-add-up-to-a-target', 'all-groups-of-k-numbers', 'rows-of-zeros-and-ones'],
}
