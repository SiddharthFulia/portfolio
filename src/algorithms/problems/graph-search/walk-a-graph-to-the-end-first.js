const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// Neighbour lists out of pairs, each in rising order
const lists = (n, pairs) => {
  const near = Array.from({ length: n }, () => [])
  for (const [a, b] of pairs) { near[a].push(b); near[b].push(a) }
  return near.map((l) => l.sort((a, b) => a - b))
}
const pairsOf = (near) => near.flatMap((l, a) => l.filter((b) => a < b).map((b) => [a, b]))
const nodesOf = (near) => near.map((_, i) => i)
const places = (xs) => xs.map((_, i) => i)
const links = (path) => path.slice(1).map((b, i) => [path[i], b])

export default {
  rank: 50,
  title: 'Walk a graph, each way to its end',
  known: ['depth-first search'],
  also: ['dfs', 'preorder walk of a graph', 'iterative dfs'],
  level: 'easy',
  tags: ['depth-first search', 'graph', 'stack', 'recursion'],
  topics: ['graph-traversal', 'stacks', 'graphs'],
  about: 'Explore a cave: always go on into a new chamber, and turn back only when there is none. In which order do you see them?',

  task: [
    'A cave has chambers, numbered from 0. `near[i]` lists the chambers that a passage connects with chamber `i`, smaller numbers first. You come in at chamber `entrance`.',
    'You explore by a fixed rule. If passages lead from your chamber to some you have not seen yet, go into the one with the smallest number. If there are none, go back through the passage by which you first came in. The walk is over when you are back at the entrance and nothing new is left there.',
    'Return the chambers in the order in which you see them for the first time. Chambers that cannot be reached are left out.',
  ],
  call: {
    name: 'exploreCave',
    takes: {
      near: { type: 'int[][]', label: 'Neighbours of each chamber', min: 0, max: 19999, least: 1, upTo: 20000, most: 9 },
      entrance: { type: 'int', label: 'Entrance', min: 0, max: 19999 },
    },
    gives: 'int[]',
    valid({ near, entrance }) {
      const n = near.length
      if (entrance >= n) return `There is no chamber ${entrance}. With ${n} chambers the last one is ${n - 1}.`
      const passages = new Set()
      for (let a = 0; a < n; a++) for (let i = 0; i < near[a].length; i++) {
        const b = near[a][i]
        if (b >= n) return `There is no chamber ${b}. With ${n} chambers the last one is ${n - 1}.`
        if (a === b) return `Chamber ${a} cannot be its own neighbour.`
        if (i && near[a][i - 1] >= b) return `The neighbours of ${a} have to stand in rising order.`
        passages.add(a * n + b)
      }
      for (let a = 0; a < n; a++) for (const b of near[a]) if (!passages.has(b * n + a)) return `${b} is a neighbour of ${a}, so ${a} has to be one of ${b} too.`
    },
  },
  examples: [
    { in: { near: lists(6, [[3, 0], [3, 4], [0, 5], [0, 2], [2, 4], [4, 1]]), entrance: 3 }, out: [3, 0, 2, 4, 1, 5], why: 'From 3 you go to 0, 2, 4 and 1, where the way ends. Only back in 0 is there another new chamber: 5.' },
    { in: { near: [[1], [0, 2], [1], []], entrance: 1 }, out: [1, 0, 2], why: 'Chamber 0 is a dead end. You go back to 1 and then on to 2. No passage leads to 3, so it is left out.' },
    { in: { near: lists(5, [[0, 2], [2, 1], [1, 3], [3, 4], [4, 0]]), entrance: 0 }, out: [0, 2, 1, 3, 4], why: 'The passages form a ring. You walk all the way round, although 4 lies right next to the entrance.' },
  ],
  limits: [
    { is: '1 to 20,000 chambers', so: 'If they lie one behind the other, a function that calls itself goes 20,000 calls deep. Many languages give up before that.' },
    { is: 'Up to 40,000 passages', so: 'You may look into each passage from both ends, but not search the whole cave again after every step.', met: ({ near }) => near.reduce((sum, l) => sum + l.length, 0) === 80000 },
  ],
  hints: [
    'Two things have to be remembered: which chambers you have seen, and how you get back. Which one changes when you turn round?',
    'On the way back you always need the passage you took last. What do you know that hands out the latest thing first?',
    'When you come back to a chamber, you do not have to check all its neighbours again. Note for each chamber how far you had got.',
  ],
  asks: {
    views: { cave: { type: 'graph', label: 'chambers and passages' }, order: { type: 'row', label: 'seen, in this order', index: false } },
    *steps({ near }) {
      const nodes = nodesOf(near), edges = pairsOf(near)
      const draw = (say, order, tone = {}, paths = {}, marks) => ({ say, cave: { nodes, edges, tone: { good: order, ...tone }, paths }, order: { cells: order, tone: marks ?? { good: places(order) } } })
      yield draw('A cave with 6 chambers. The lines are passages. You come in at 3.', [3], { now: [3] })
      yield draw('Passages lead from 3 to 0 and to 4. You take the smaller number, so you go to 0.', [3, 0], { now: [0], pair: [4] }, { now: [[3, 0]] })
      yield draw('From 0 on to 2, from there to 4, and then to 1. Always deeper, as long as there is something new.', [3, 0, 2, 4, 1], { now: [1] }, { now: [[3, 0], [0, 2], [2, 4], [4, 1]] })
      yield draw('4 lies right next to the entrance. Yet you do not go there second: the way over 0 comes first, to its end.', [3, 0, 4], { bad: [4] }, { bad: [[3, 4]] }, { bad: [2] })
      yield draw('1 is a dead end. You go back over 4 and 2 to 0, because there one chamber is still new: 5.', [3, 0, 2, 4, 1, 5], { now: [5], pair: [1, 4, 2, 0] }, { pair: [[4, 1], [2, 4], [0, 2]], now: [[0, 5]] })
      yield draw('Asked for is this list. Each chamber stands in it once, and the ways back are not written down.', [3, 0, 2, 4, 1, 5])
    },
  },
  cases: [
    { name: 'One chamber', in: { near: [[]], entrance: 0 } },
    { name: 'A chain, entered at its end', in: { near: lists(6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]), entrance: 5 } },
    { name: 'All around one chamber', in: { near: lists(6, [[2, 0], [2, 1], [2, 3], [2, 4], [2, 5]]), entrance: 2 } },
    { name: 'Everything is connected', in: { near: lists(5, [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]), entrance: 3 } },
    { name: 'A neighbour that comes last', in: { near: lists(6, [[0, 1], [0, 5], [1, 2], [2, 3], [3, 4], [4, 5]]), entrance: 0 } },
    { name: 'Two ways to the same chamber', in: { near: lists(4, [[0, 1], [0, 2], [1, 2], [1, 3]]), entrance: 0 } },
    { name: 'Two dead ends', in: { near: lists(7, [[0, 6], [6, 1], [6, 2], [1, 3], [2, 4], [4, 5]]), entrance: 0 } },
    { name: 'The entrance has the largest number', in: { near: lists(8, [[7, 2], [7, 5], [2, 6], [6, 0], [5, 1], [1, 3], [3, 4]]), entrance: 7 } },
  ],
  large: [2000, 20000],
  random(r, n) {
    const size = n ?? r.int(2, 9), most = n ? 2 * n : r.int(1, Math.min(10, (size * (size - 1)) / 2)), pairs = new Map()
    while (pairs.size < most) { const a = r.int(0, size - 1), b = r.int(0, size - 1); if (a !== b) pairs.set(Math.min(a, b) * size + Math.max(a, b), [a, b]) }
    return { near: lists(size, [...pairs.values()]), entrance: r.int(0, size - 1) }
  },
  worst: (n) => ({ near: Array.from({ length: n }, (_, i) => [i - 1, i + 1].filter((x) => x >= 0 && x < n)), entrance: 0 }),

  approaches: [
    {
      id: 'recursion',
      name: 'Let the function call itself',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'One call for each chamber, and in it one look at each neighbour. With m passages that is 2 · m looks. The open calls need memory too, up to n of them.',
      idea: [
        'Exploring from a chamber means: write it down, and then explore from each neighbour that is new. That is the same task again, one passage further in. So the function calls itself.',
        'The way back comes for free. When a call ends, the program goes on in the call before it, exactly where that one had stopped.',
      ],
      right: 'A call ends only when none of its neighbours is new. So you never leave a chamber behind while a passage from it still leads to something unseen, and every chamber with a way to it gets its call. The mark keeps it from getting a second one. The lists are in rising order, so the first new neighbour is also the smallest.',
      use: 'The shortest way to write it, for caves that are not too deep. In a chain of 20,000 chambers Python stops at about 1,000 open calls and JavaScript at around ten thousand.',
      views: { cave: { type: 'graph', label: 'chambers and passages' }, calls: { type: 'stack', label: 'calls that are still open' }, order: { type: 'row', label: 'seen, in this order', index: false } },
      *steps({ near, entrance }) {
        const nodes = nodesOf(near), edges = pairsOf(near), seen = new Set(), order = [], calls = []
        const draw = (at, say, tone = {}, paths = {}) => ({
          at, say, cave: { nodes, edges, tone: { good: order, pair: calls, ...tone }, paths: { pair: links(calls), ...paths } },
          calls: { cells: calls, tone: { pair: places(calls) } }, order: { cells: order, tone: { good: places(order) } },
        })
        yield draw('begin', `No chamber has been seen. Call the function for the entrance, ${entrance}.`, { now: [entrance] })
        function* explore(here, from) {
          seen.add(here)
          order.push(here)
          calls.push(here)
          yield draw(from === undefined ? 'enter' : ['go', 'enter'], from === undefined ? `The call for ${here}: mark it and write it down.` : `${here} is the smallest neighbour of ${from} that is new. So call the function for ${here}, and write ${here} down.`, { now: [here] })
          for (const other of near[here]) if (!seen.has(other)) yield* explore(other, here)
          calls.pop()
          yield draw('back', `${near[here].length ? `All neighbours of ${here} have been seen` : `${here} has no neighbours`}, so its call ends. ${from === undefined ? 'It was the first call, so the walk is over.' : `The call for ${from} goes on where it had stopped.`}`, { now: [here] })
        }
        yield* explore(entrance)
        const left = nodes.filter((i) => !seen.has(i))
        yield draw('end', left.length ? `${order.length} of ${near.length} chambers were seen. Nothing leads to ${list(left)}.` : `All calls have ended, and every chamber was seen once.`, { gone: left })
        return order
      },
      code: {
        python: `
def explore_cave(near, entrance):
    seen = [False] * len(near)                 #@ begin
    order = []                                 #@ begin

    def explore(here):
        seen[here] = True                      #@ enter
        order.append(here)                     #@ enter
        for other in near[here]:               #@ back
            if not seen[other]:                #@ go
                explore(other)                 #@ go

    explore(entrance)                          #@ begin
    return order                               #@ end
`,
        js: `
function exploreCave(near, entrance) {
  const seen = Array(near.length).fill(false);   //@ begin
  const order = [];                            //@ begin

  function explore(here) {
    seen[here] = true;                         //@ enter
    order.push(here);                          //@ enter
    for (const other of near[here]) {          //@ back
      if (!seen[other]) explore(other);        //@ go
    }
  }

  explore(entrance);                           //@ begin
  return order;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> exploreCave(int[][] near, int entrance) {
    boolean[] seen = new boolean[near.length]; //@ begin
    List<Integer> order = new ArrayList<>();   //@ begin
    explore(near, entrance, seen, order);      //@ begin
    return order;                              //@ end
  }

  static void explore(int[][] near, int here, boolean[] seen, List<Integer> order) {
    seen[here] = true;                         //@ enter
    order.add(here);                           //@ enter
    for (int other : near[here]) {             //@ back
      if (!seen[other]) explore(near, other, seen, order);   //@ go
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void explore(const vector<vector<int>>& near, int here,
             vector<bool>& seen, vector<int>& order) {
  seen[here] = true;                           //@ enter
  order.push_back(here);                       //@ enter
  for (int other : near[here]) {               //@ back
    if (!seen[other]) explore(near, other, seen, order);   //@ go
  }
}

vector<int> exploreCave(const vector<vector<int>>& near, int entrance) {
  vector<bool> seen(near.size(), false);       //@ begin
  vector<int> order;                           //@ begin
  explore(near, entrance, seen, order);        //@ begin
  return order;                                //@ end
}
`,
      },
    },
    {
      id: 'stack-of-new-neighbours',
      name: 'Put all new neighbours on a stack',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'A chamber can be put on the stack once for each passage that leads to it, so the stack may hold up to m entries. Only the first time it is taken off does it cause work.',
      idea: [
        'Use a list of your own instead of open calls. Take the top chamber, write it down, and put its new neighbours on the stack. The next one you take is then a neighbour of the latest chamber, so the walk goes on into the depth.',
        'Put the neighbours on in falling order, so that the smallest lies on top. A chamber may be there several times. Mark it only when you take it off, and skip it if it carries a mark already.',
      ],
      right: 'What was put on last lies on top. So all neighbours of the latest chamber come before anything older, and that is just the rule of the walk. If a chamber is there twice, the upper entry comes from the later visit, and that is the one that counts. When the lower one turns up, the mark is set.',
      use: 'Short, without deep calls, and close to the code of the walk in rings. But the queue becomes a stack, a chamber is checked and marked when you take it off, and the neighbours are put on in reverse.',
      views: { cave: { type: 'graph', label: 'chambers and passages' }, stack: { type: 'stack', label: 'still to visit' }, order: { type: 'row', label: 'seen, in this order', index: false } },
      *steps({ near, entrance }) {
        const nodes = nodesOf(near), edges = pairsOf(near), seen = new Set(), order = [], stack = [entrance]
        const draw = (at, say, tone = {}, tops = {}, paths = {}) => ({
          at, say, cave: { nodes, edges, tone: { pair: stack.filter((x) => !seen.has(x)), good: order, ...tone }, paths },
          stack: { cells: stack, tone: { pair: places(stack), ...tops } }, order: { cells: order, tone: { good: places(order) } },
        })
        yield draw('begin', `Only the entrance ${entrance} lies on the stack.`)
        while (stack.length) {
          const here = stack.pop()
          if (seen.has(here)) { yield draw('skip', `Take ${here} from the top. It was seen in the meantime, on a longer way. Skip it.`, { now: [here] }); continue }
          seen.add(here)
          order.push(here)
          yield draw('take', `Take ${here} from the top. It is new, so mark it and write it down.`, { now: [here] })
          const fresh = near[here].filter((x) => !seen.has(x)).reverse()
          stack.push(...fresh)
          yield draw(fresh.length ? ['put', 'push'] : 'put', fresh.length > 1 ? `New neighbours of ${here}: ${list(fresh)}. Put the larger number on first, so that ${fresh.at(-1)} lies on top.` : fresh.length ? `The only new neighbour of ${here} is ${fresh[0]}. Put it on top.` : `${here} leads to nothing new. The next one on the stack belongs to an earlier chamber, so this is the way back.`, { now: [here] }, { now: fresh.map((_, i) => stack.length - 1 - i) }, { now: fresh.map((x) => [here, x]) })
        }
        const left = nodes.filter((i) => !seen.has(i))
        yield draw('end', `The stack is empty, so nothing new is left.${left.length ? ` Nothing leads to ${list(left)}.` : ''}`, { gone: left })
        return order
      },
      code: {
        python: `
def explore_cave(near, entrance):
    seen = [False] * len(near)                 #@ begin
    order = []                                 #@ begin
    stack = [entrance]                         #@ begin

    while stack:
        here = stack.pop()                     #@ take skip
        if seen[here]:                         #@ skip
            continue                           #@ skip
        seen[here] = True                      #@ take
        order.append(here)                     #@ take
        for other in reversed(near[here]):     #@ put
            if not seen[other]:                #@ put
                stack.append(other)            #@ push

    return order                               #@ end
`,
        js: `
function exploreCave(near, entrance) {
  const seen = Array(near.length).fill(false);   //@ begin
  const order = [];                            //@ begin
  const stack = [entrance];                    //@ begin

  while (stack.length > 0) {
    const here = stack.pop();                  //@ take skip
    if (seen[here]) continue;                  //@ skip
    seen[here] = true;                         //@ take
    order.push(here);                          //@ take
    for (let i = near[here].length - 1; i >= 0; i--) {   //@ put
      const other = near[here][i];             //@ put
      if (!seen[other]) stack.push(other);     //@ put push
    }
  }

  return order;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> exploreCave(int[][] near, int entrance) {
    boolean[] seen = new boolean[near.length]; //@ begin
    List<Integer> order = new ArrayList<>();   //@ begin
    Deque<Integer> stack = new ArrayDeque<>(); //@ begin
    stack.push(entrance);                      //@ begin

    while (!stack.isEmpty()) {
      int here = stack.pop();                  //@ take skip
      if (seen[here]) continue;                //@ skip
      seen[here] = true;                       //@ take
      order.add(here);                         //@ take
      for (int i = near[here].length - 1; i >= 0; i--) {   //@ put
        int other = near[here][i];             //@ put
        if (!seen[other]) stack.push(other);   //@ put push
      }
    }

    return order;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> exploreCave(const vector<vector<int>>& near, int entrance) {
  vector<bool> seen(near.size(), false);       //@ begin
  vector<int> order;                           //@ begin
  vector<int> stack{entrance};                 //@ begin

  while (!stack.empty()) {
    int here = stack.back();                   //@ take skip
    stack.pop_back();                          //@ take skip
    if (seen[here]) continue;                  //@ skip
    seen[here] = true;                         //@ take
    order.push_back(here);                     //@ take
    for (int i = (int)near[here].size() - 1; i >= 0; i--) {   //@ put
      int other = near[here][i];               //@ put
      if (!seen[other]) stack.push_back(other);   //@ put push
    }
  }

  return order;                                //@ end
}
`,
      },
    },
    {
      id: 'stack-of-the-way-back',
      name: 'Keep the way back on a stack',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each chamber goes onto the stack once and leaves it once. The places in the lists only move forward, 2 · m times in total.',
      idea: [
        'Do by hand what the open calls do in the first way. The stack holds the chambers between the entrance and you. The top one is where you stand.',
        'For each chamber, `place` says which neighbour is looked at next. If that one is new, go there and put it on the stack. If the list of the chamber is through, take it off the stack, and you are back in the chamber before it.',
      ],
      right: 'The stack is always exactly the way from the entrance to you, because going on adds one chamber and going back removes the last. When you come back to a chamber, its `place` still stands behind the neighbour you had tried last, so nothing is looked at twice and nothing is left out.',
      use: 'For deep graphs, and whenever you need the current way itself, for example to notice that you have come round in a circle.',
      views: { cave: { type: 'graph', label: 'chambers and passages' }, path: { type: 'stack', label: 'the way from the entrance to here' }, near: { type: 'row', label: 'neighbours of the chamber you look from', index: false } },
      *steps({ near, entrance }) {
        const nodes = nodesOf(near), edges = pairsOf(near), seen = new Set([entrance]), place = near.map(() => 0), order = [entrance], path = [entrance]
        const draw = (at, say, tone = {}, paths = {}, row = path.at(-1), marks = {}) => ({
          at, say, vars: { order }, cave: { nodes, edges, tone: { good: order, pair: path, ...tone }, paths: { pair: links(path), ...paths } },
          path: { cells: path, tone: { pair: places(path) } }, near: { cells: near[row] ?? [], at: { place: row === undefined ? null : place[row] }, tone: marks },
        })
        yield draw('begin', `You stand at the entrance ${entrance}. Write it down.`, { now: [entrance] })
        while (path.length) {
          const here = path.at(-1)
          if (place[here] === near[here].length) {
            path.pop()
            yield draw('back', `The list of ${here} is through. Take ${here} off the stack${path.length ? `, and you are back in ${path.at(-1)}.` : '. It was the entrance, so the walk is over.'}`, { now: [here] })
            continue
          }
          const other = near[here][place[here]++]
          if (seen.has(other)) { yield draw('look', `The next neighbour of ${here} is ${other}. You have been there, so only move on in the list.`, { now: [here] }, { bad: [[here, other]] }, here, { bad: [place[here] - 1] }); continue }
          const state = draw(['look', 'go'], `The next neighbour of ${here} is ${other}, and it is new. Go there and write it down.`, { now: [other] }, { now: [[here, other]] }, here, { now: [place[here] - 1] })
          seen.add(other)
          order.push(other)
          path.push(other)
          yield { ...state, cave: { ...state.cave, tone: { ...state.cave.tone, pair: path, now: [other] } }, path: { cells: path, tone: { pair: places(path) } } }
        }
        const left = nodes.filter((i) => !seen.has(i))
        yield draw('end', `The stack is empty. ${left.length ? `Nothing leads to ${list(left)}. ` : ''}The list holds ${order.length} ${order.length === 1 ? 'chamber' : 'chambers'}.`, { gone: left })
        return order
      },
      code: {
        python: `
def explore_cave(near, entrance):
    seen = [False] * len(near)                 #@ begin
    seen[entrance] = True                      #@ begin
    place = [0] * len(near)                    #@ begin
    order, path = [entrance], [entrance]       #@ begin

    while path:
        here = path[-1]
        if place[here] == len(near[here]):     #@ back
            path.pop()                         #@ back
            continue
        other = near[here][place[here]]        #@ look
        place[here] += 1                       #@ look
        if not seen[other]:
            seen[other] = True                 #@ go
            order.append(other)                #@ go
            path.append(other)                 #@ go

    return order                               #@ end
`,
        js: `
function exploreCave(near, entrance) {
  const seen = Array(near.length).fill(false);   //@ begin
  seen[entrance] = true;                       //@ begin
  const place = Array(near.length).fill(0);    //@ begin
  const order = [entrance], path = [entrance]; //@ begin

  while (path.length > 0) {
    const here = path[path.length - 1];
    if (place[here] === near[here].length) {   //@ back
      path.pop();                              //@ back
      continue;
    }
    const other = near[here][place[here]];     //@ look
    place[here]++;                             //@ look
    if (!seen[other]) {
      seen[other] = true;                      //@ go
      order.push(other);                       //@ go
      path.push(other);                        //@ go
    }
  }

  return order;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> exploreCave(int[][] near, int entrance) {
    boolean[] seen = new boolean[near.length]; //@ begin
    seen[entrance] = true;                     //@ begin
    int[] place = new int[near.length];        //@ begin
    List<Integer> order = new ArrayList<>(List.of(entrance));   //@ begin
    Deque<Integer> path = new ArrayDeque<>(List.of(entrance));  //@ begin

    while (!path.isEmpty()) {
      int here = path.peek();
      if (place[here] == near[here].length) {  //@ back
        path.pop();                            //@ back
        continue;
      }
      int other = near[here][place[here]];     //@ look
      place[here]++;                           //@ look
      if (!seen[other]) {
        seen[other] = true;                    //@ go
        order.add(other);                      //@ go
        path.push(other);                      //@ go
      }
    }

    return order;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> exploreCave(const vector<vector<int>>& near, int entrance) {
  vector<bool> seen(near.size(), false);       //@ begin
  seen[entrance] = true;                       //@ begin
  vector<int> place(near.size(), 0);           //@ begin
  vector<int> order{entrance}, path{entrance}; //@ begin

  while (!path.empty()) {
    int here = path.back();
    if (place[here] == (int)near[here].size()) {   //@ back
      path.pop_back();                         //@ back
      continue;
    }
    int other = near[here][place[here]];       //@ look
    place[here]++;                             //@ look
    if (!seen[other]) {
      seen[other] = true;                      //@ go
      order.push_back(other);                  //@ go
      path.push_back(other);                   //@ go
    }
  }

  return order;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Marks a chamber when it is put on the stack',
      js: `
function exploreCave(near, entrance) {
  const seen = near.map((_, i) => i === entrance), stack = [entrance], order = [];
  while (stack.length) {
    const here = stack.pop();
    order.push(here);
    for (const other of [...near[here]].reverse()) if (!seen[other]) { seen[other] = true; stack.push(other); }
  }
  return order;
}
`,
    },
    {
      name: 'Visits all neighbours before going deeper',
      js: `
function exploreCave(near, entrance) {
  const seen = near.map((_, i) => i === entrance), order = [entrance];
  for (const here of order) for (const other of near[here]) if (!seen[other]) { seen[other] = true; order.push(other); }
  return order;
}
`,
    },
    {
      name: 'Puts the smallest neighbour on the stack first',
      js: `
function exploreCave(near, entrance) {
  const seen = near.map(() => false), stack = [entrance], order = [];
  while (stack.length) {
    const here = stack.pop();
    if (seen[here]) continue;
    seen[here] = true;
    order.push(here);
    for (const other of near[here]) if (!seen[other]) stack.push(other);
  }
  return order;
}
`,
    },
    {
      name: 'Writes a chamber down again on every way back',
      js: `
function exploreCave(near, entrance) {
  const seen = near.map(() => false), order = [];
  const explore = (here) => {
    seen[here] = true;
    order.push(here);
    for (const other of near[here]) if (!seen[other]) { explore(other); order.push(here); }
  };
  explore(entrance);
  return order;
}
`,
    },
  ],
  mistakes: [
    { title: 'Marking a chamber when it goes onto the stack', text: 'In the walk with a queue that is right, here it is not. A chamber that was put on early may be reached on a deeper way first. If it is marked already, that way stops in front of it. Mark it when you take it off.', wrong: 'Marks a chamber when it is put on the stack', shows: { near: lists(4, [[0, 1], [0, 2], [1, 2], [1, 3]]), entrance: 0 } },
    { title: 'Taking a queue', text: 'A queue goes on with the oldest find, and so the walk moves in rings around the entrance. To get into the depth you have to go on with the latest one.', wrong: 'Visits all neighbours before going deeper', shows: { near: lists(4, [[0, 1], [0, 2], [1, 3]]), entrance: 0 } },
    { title: 'Forgetting that a stack turns the order round', text: 'What goes on first comes off last. If you put the neighbours on in rising order, you visit the largest first. Go through the list backwards.', wrong: 'Puts the smallest neighbour on the stack first', shows: { near: lists(3, [[0, 1], [0, 2]]), entrance: 0 } },
    { title: 'Writing down the ways back too', text: 'On the way back you pass through chambers again. They stand in the list already. Write a chamber down at one place in the code only, right where it gets its mark.', wrong: 'Writes a chamber down again on every way back', shows: { near: lists(3, [[1, 0], [1, 2]]), entrance: 1 } },
  ],
  questions: [
    { q: 'What is depth-first search good for?', a: 'For questions about ways and what lies behind them: is there a circle, what hangs together, in which order do things depend on each other, how does a maze go on. The short name is DFS.' },
    { q: 'Does it find the shortest way?', a: 'No. In the third sample it walks through the whole ring to get to 4, which lies next to the entrance. For the fewest steps you need the walk in rings.' },
    { q: 'Recursion or a stack of my own?', a: 'Recursion is shorter and good for graphs that are not deep, such as balanced trees. If the longest way can have many thousands of points, use your own stack. It is only limited by the memory.' },
    { q: 'Do the two ways with a stack always give the same order?', a: 'Yes, if you mark on taking off and put the neighbours on in reverse. The first one holds everything that is still to be tried, up to m entries. The second one holds only the way back, never more than n.' },
    { q: 'What if the graph has several parts?', a: 'Then start again from the next point without a mark, until every point has one. The number of starts is the number of parts.' },
  ],
  related: ['walk-a-graph-in-rings', 'is-there-a-circle-of-links', 'count-connected-groups', 'neighbour-lists-from-links'],
}
