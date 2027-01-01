const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const kids = (k) => (k === 1 ? '1 child' : `${k} children`)
const throwsOf = (k) => (k === 1 ? '1 throw' : `${k} throws`)
const aNumber = (k) => (/^8|^1[18]$/.test(k) ? `an ${k}` : `a ${k}`)
const FIRST = [3, 4, 6, 1, 7, 2, 8, 1, 5, 5]
// Three children in a triangle with two before it, four in a square with one before it
const spotsOf = (next) => (JSON.stringify(next) === JSON.stringify(FIRST) ? [[0, 0], [1, 0.9], [3, 0], [0, 0.9], [2, 0.9], [4, 0], [3, 0.9], [1.5, 0], [4, 0.9], [5, 0]] : undefined)
const yard = (next, tone = {}, paths = {}) => ({ nodes: upTo(next.length), edges: next.map((to, i) => [i, to]), pos: spotsOf(next), tone, paths })
const arrows = (next, from) => from.map((i) => [i, next[i]])
// The children of the loop that contains this one
const loopOf = (next, child) => { const loop = [child]; for (let x = next[child]; x !== child; x = next[x]) loop.push(x); return loop }

export default {
  rank: 444,
  title: 'The longest loop of single arrows',
  known: ['cycle detection', 'functional graph'],
  also: ['longest cycle in a graph', 'cycles of a function'],
  level: 'medium',
  sections: ['advanced-graphs'],
  tags: ['cycle finding', 'graph', 'topological order'],
  topics: ['topological-sort', 'graphs', 'linked-lists'],
  about: 'In the yard each child throws the ball always to the same other child. How many children can stay in the game for good?',

  task: [
    '`n` children stand in the yard, numbered from 0 to `n - 1`. Each of them has a favourite: child `i` always throws the ball to child `next[i]`, and never to anybody else. Nobody throws to themselves.',
    'The ball goes on from child to child. Sooner or later it comes to somebody who has had it before, and from then on the same children throw it round for ever. They form a loop.',
    'You may choose who gets the ball first. Return the number of children in the longest loop there is.',
  ],
  call: {
    name: 'longestLoop',
    takes: { next: { type: 'int[]', label: 'To whom each child throws', min: 0, max: 49999, least: 2, upTo: 50000, most: 10 } },
    gives: 'int',
    valid({ next }) {
      const n = next.length, far = next.findIndex((to) => to >= n), own = next.findIndex((to, i) => to === i)
      if (far >= 0) return `With ${n} children the last one is ${n - 1}, so child ${far} cannot throw to ${next[far]}.`
      if (own >= 0) return `Child ${own} throws to itself. Everybody has to throw to somebody else.`
    },
  },
  examples: [
    { in: { next: FIRST }, out: 4, why: 'There are two loops: 1, 4, 7 and 2, 6, 8, 5. The children 0, 3 and 9 throw the ball into a loop, but nobody in the loop throws it back to them.' },
    { in: { next: [1, 0, 1, 2] }, out: 2, why: 'Only 0 and 1 throw to each other. Wherever the ball begins, it ends with these two.' },
    { in: { next: [2, 0, 4, 1, 3] }, out: 5, why: '0 throws to 2, 2 to 4, 4 to 3, 3 to 1, and 1 to 0 again. All five are in one loop.' },
  ],
  limits: [
    { is: '2 to 50,000 children', so: 'Following the ball anew from each child can take 2.5 billion throws.' },
    { is: 'Everybody throws to exactly one child', so: 'So there is never a choice where to go. Following an arrow is a plain step, no search is needed.' },
    { is: 'All children can be in a single loop', met: ({ next }) => { let x = 0, k = 0; do { x = next[x]; k++ } while (x && k < next.length); return !x && k > 2 && k === next.length } },
  ],
  hints: [
    'Give the ball to some child and follow it. When do you know that you are in a loop, and which of the children you have seen belong to it?',
    'A child nobody throws to is in no loop for certain. What if you send this child home, and then look again who gets no ball any more?',
    'Or write a running number on each child when the ball arrives. If it comes back to a child of the same walk, what does the difference of two numbers tell you?',
  ],
  asks: {
    views: { yard: { type: 'graph', label: 'an arrow leads to the child who gets the ball', directed: true } },
    *steps({ next }) {
      const draw = (say, tone, paths) => ({ say, yard: yard(next, tone, paths) })
      yield draw('Ten children. Each one throws to exactly one other, so exactly one arrow leaves every child.')
      yield draw('Several may throw to the same child. 3 and 7 both throw to 1.', { now: [1], pair: [3, 7] }, { pair: arrows(next, [3, 7]) })
      yield draw('Give the ball to 0. It goes to 3, 1, 4 and 7, and then to 1 again.', { now: [0, 3, 1, 4, 7] }, { now: arrows(next, [0, 3, 1, 4, 7]) })
      yield draw('From now on only 1, 4 and 7 throw it. They are a loop of 3. The ball never comes back to 0 and 3.', { good: [1, 4, 7], gone: [0, 3] }, { good: arrows(next, [1, 4, 7]) })
      yield draw('If the ball begins with 9, it gets into another loop: 5, 2, 6 and 8.', { now: [9], good: [5, 2, 6, 8] }, { now: arrows(next, [9]), good: arrows(next, [5, 2, 6, 8]) })
      yield draw('There are no more loops. The longest one has 4 children, so return 4. Child 9 does not count.', { good: [5, 2, 6, 8], kept: [1, 4, 7], gone: [0, 3, 9] }, { good: arrows(next, [5, 2, 6, 8]) })
    },
  },
  cases: [
    { name: 'Two children', in: { next: [1, 0] } },
    { name: 'A long way into a small loop', in: { next: [1, 2, 3, 4, 5, 6, 5] } },
    { name: 'Three pairs', in: { next: [1, 0, 3, 2, 5, 4] } },
    { name: 'All throw to the same child', in: { next: [3, 3, 3, 1, 3, 3] } },
    { name: 'Later ones throw into an earlier loop', in: { next: [1, 2, 0, 0, 3, 4, 5] } },
    { name: 'A long way into the end of a loop', in: { next: [1, 0, 3, 4, 1] } },
    { name: 'The longer loop comes last', in: { next: [1, 0, 3, 4, 5, 2] } },
    { name: 'The longer loop comes first', in: { next: [2, 4, 1, 5, 0, 3] } },
    { name: 'Two ways meet before the loop', in: { next: [2, 2, 3, 4, 5, 6, 4] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const size = n || r.int(2, 9), order = r.shuffle(upTo(size)), next = Array(size), kind = r.pick(['any', 'loops', 'loops', 'ways'])
    if (kind === 'any') return { next: upTo(size).map((i) => { const to = r.int(0, size - 2); return to >= i ? to + 1 : to }) }
    // Loops of some lengths, and for "ways" about half of the children stand before a loop
    let k = 0
    const inside = kind === 'ways' ? Math.max(2, Math.floor(size / 2)) : size
    while (k < inside) {
      let long = Math.min(inside - k, r.int(2, Math.max(2, Math.ceil(inside * 0.6))))
      if (inside - k - long === 1) long++
      for (let i = 0; i < long; i++) next[order[k + i]] = order[k + ((i + 1) % long)]
      k += long
    }
    for (; k < size; k++) next[order[k]] = order[r.int(Math.max(0, k - 5), k - 1)]
    return { next }
  },
  // One long way that ends in a loop of half of the children
  worst: (n) => { const m = Math.max(2, n); return { next: upTo(m).map((i) => (i + 1 < m ? i + 1 : Math.floor((m - 1) / 2))) } },

  approaches: [
    {
      id: 'follow-from-each-child',
      name: 'Follow the ball from each child',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n children the ball is followed for up to n throws. With 50,000 children that can be 2.5 billion throws.',
      idea: [
        'A child is in a loop exactly when its own ball comes back to it. So give the ball to each child in turn and follow it.',
        'If it comes back after `k` throws, this child is in a loop of `k` children. If it has not come back after `n` throws, it never will: a loop cannot have more than `n` children. Keep the largest `k`.',
      ],
      right: 'From each child of a loop, the ball visits every child of the loop once and then returns. So the number of throws is the length. From a child outside, the ball never returns, and that is certain after n throws. As every child gets a turn, no loop is missed.',
      use: 'For a few dozen children, or when there is no room for notes. It needs nothing but a few variables.',
      views: { yard: { type: 'graph', label: 'an arrow leads to the child who gets the ball', directed: true } },
      *steps({ next }) {
        const n = next.length
        let longest = 0, best = []
        yield { at: 'begin', say: `Wanted is the longest loop among ${kids(n)}. Give each child the ball once and see whether it comes back.`, vars: { longest }, yard: yard(next) }
        for (const start of upTo(n)) {
          const way = [start]
          let child = next[start], count = 1
          while (child !== start && count < n) { if (!way.includes(child)) way.push(child); child = next[child]; count++ }
          const back = child === start, more = back && count > longest
          if (more) { longest = count; best = way }
          const names = way.slice(1), text = names.length > 5 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : list(names)
          yield {
            at: back ? ['throw', 'back'] : 'throw',
            say: back ? `Begin with ${start}. The ball goes to ${text} and comes back: ${throwsOf(count)}, so a loop of ${count}.${more ? ' That is the longest so far.' : ''}` : `Begin with ${start}. The ball goes to ${text}. After ${throwsOf(n)} it is not back, so ${start} is in no loop.`,
            vars: { start, throws: count, longest },
            yard: yard(next, back ? { good: way } : { now: [start], pair: names }, back ? { good: arrows(next, way) } : { pair: arrows(next, way) }),
          }
        }
        yield { at: 'end', say: `Every child has had the ball first. The longest loop has ${kids(longest)}.`, vars: { longest }, yard: yard(next, { good: best }, { good: arrows(next, best) }) }
        return longest
      },
      code: {
        python: `
def longest_loop(next):
    n = len(next)
    longest = 0                                #@ begin
    for start in range(n):
        child = next[start]
        throws = 1
        while child != start and throws < n:   #@ throw
            child = next[child]                #@ throw
            throws += 1
        if child == start:
            longest = max(longest, throws)     #@ back
    return longest                             #@ end
`,
        js: `
function longestLoop(next) {
  const n = next.length;
  let longest = 0;                             //@ begin
  for (let start = 0; start < n; start++) {
    let child = next[start], throws = 1;
    while (child !== start && throws < n) {    //@ throw
      child = next[child];                     //@ throw
      throws++;
    }
    if (child === start) {
      longest = Math.max(longest, throws);     //@ back
    }
  }
  return longest;                              //@ end
}
`,
        java: `
class Solution {
  static int longestLoop(int[] next) {
    int n = next.length;
    int longest = 0;                           //@ begin
    for (int start = 0; start < n; start++) {
      int child = next[start], count = 1;
      while (child != start && count < n) {    //@ throw
        child = next[child];                   //@ throw
        count++;
      }
      if (child == start) {
        longest = Math.max(longest, count);    //@ back
      }
    }
    return longest;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestLoop(const vector<int>& next) {
  int n = next.size();
  int longest = 0;                             //@ begin
  for (int start = 0; start < n; start++) {
    int child = next[start], count = 1;
    while (child != start && count < n) {      //@ throw
      child = next[child];                     //@ throw
      count++;
    }
    if (child == start) {
      longest = max(longest, count);           //@ back
    }
  }
  return longest;                              //@ end
}
`,
      },
    },
    {
      id: 'send-home-who-gets-no-ball',
      name: 'Send home whoever gets no ball',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each of the n children is sent home at most once, with one look at its favourite. Those who are left are counted once.',
      idea: [
        'If nobody throws to a child, the ball never gets there again, so this child is in no loop. Send it home. Its favourite now gets one ball less, and perhaps none at all. Then that child goes home too.',
        'For that you only need a number for each child: how many throw to it. A list keeps those whose number has come down to 0.',
        'When nobody has to leave any more, only the loops are left, without anything around them. Go round each of them once and count.',
      ],
      right: 'Nobody in a loop is ever sent home, for the child before it in the loop still throws to it. And everybody outside goes in the end: each child that is left still gets a ball from one who is left. So there are as many throwers as catchers, everybody gets exactly one ball, and that is only possible in loops.',
      use: 'When you want to know all loops or all children outside them. It is also the method for putting tasks into an order. There the loops are left over, and with them all tasks that wait for a loop.',
      views: { yard: { type: 'graph', label: 'the yard, faint ones have gone home', directed: true }, count: { type: 'row', label: 'for each child: how many throw to it' } },
      *steps({ next }) {
        const n = next.length, count = Array(n).fill(0), gone = [], counted = []
        for (const to of next) count[to]++
        const line = upTo(n).filter((i) => !count[i])
        const draw = (at, say, tone = {}, paths = {}, more = {}, cells = {}) => ({ at, say, vars: { ...more }, yard: yard(next, { gone: [...gone], ...tone }, { gone: arrows(next, gone), ...paths }), count: { cells: [...count], tone: { gone: [...gone], ...cells } } })
        yield draw('count', `Wanted is the longest loop. First count for each child how many throw to it. ${line.length ? `Nobody throws to ${list(line)}.` : 'Everybody gets a ball, so nobody has to leave.'}`, { now: line }, {}, {}, { now: [...line] })
        for (const child of line) {
          const to = next[child]
          count[to]--
          const free = !count[to]
          if (free) line.push(to)
          gone.push(child)
          yield draw(free ? ['leave', 'free'] : 'leave', `${child} gets no ball and goes home. ${free ? `Now nobody throws to ${to} any more, so ${to} has to go home too.` : `${to} still gets a ball from ${count[to] === 1 ? '1 other child' : `${count[to]} others`} and stays.`}`, { gone: gone.slice(0, -1), now: [child], pair: [to] }, { gone: arrows(next, gone.slice(0, -1)), now: arrows(next, [child]) }, {}, { gone: gone.slice(0, -1), now: [child], pair: [to] })
        }
        let longest = 0, best = []
        for (const start of upTo(n)) {
          if (gone.includes(start) || counted.includes(start)) continue
          const loop = loopOf(next, start), more = loop.length > longest
          if (more) { longest = loop.length; best = loop }
          yield draw('loop', `${counted.length ? 'The next loop' : 'Only loops are left'}: go round from ${start} and count ${kids(loop.length)}.${more ? ' That is the longest so far.' : ''}`, { good: loop, kept: [...counted] }, { good: arrows(next, loop) }, { longest }, { good: loop, kept: [...counted] })
          counted.push(...loop)
        }
        yield draw('end', `All loops are counted. The longest one has ${kids(longest)}.`, { kept: counted.filter((x) => !best.includes(x)), good: best }, { good: arrows(next, best) }, { longest }, { kept: counted.filter((x) => !best.includes(x)), good: best })
        return longest
      },
      code: {
        python: `
def longest_loop(next):
    n = len(next)
    count = [0] * n
    for to in next:
        count[to] += 1                         #@ count

    home = [child for child in range(n) if count[child] == 0]
    for child in home:                         #@ leave
        to = next[child]
        count[to] -= 1                         #@ leave
        if count[to] == 0:
            home.append(to)                    #@ free

    longest = 0
    for start in range(n):
        size = 0
        child = start
        while count[child] > 0:                #@ loop
            count[child] = 0
            size += 1                          #@ loop
            child = next[child]
        longest = max(longest, size)
    return longest                             #@ end
`,
        js: `
function longestLoop(next) {
  const n = next.length, count = Array(n).fill(0);
  for (const to of next) count[to]++;          //@ count

  const home = [];
  for (let child = 0; child < n; child++) if (count[child] === 0) home.push(child);
  for (const child of home) {                  //@ leave
    const to = next[child];
    count[to]--;                               //@ leave
    if (count[to] === 0) home.push(to);        //@ free
  }

  let longest = 0;
  for (let start = 0; start < n; start++) {
    let size = 0;
    for (let child = start; count[child] > 0; child = next[child]) {          //@ loop
      count[child] = 0;
      size++;                                  //@ loop
    }
    longest = Math.max(longest, size);
  }
  return longest;                              //@ end
}
`,
        java: `
class Solution {
  static int longestLoop(int[] next) {
    int n = next.length;
    int[] count = new int[n];
    for (int to : next) count[to]++;           //@ count

    int[] home = new int[n];
    int waiting = 0;
    for (int child = 0; child < n; child++) if (count[child] == 0) home[waiting++] = child;
    for (int i = 0; i < waiting; i++) {        //@ leave
      int to = next[home[i]];
      count[to]--;                             //@ leave
      if (count[to] == 0) home[waiting++] = to;          //@ free
    }

    int longest = 0;
    for (int start = 0; start < n; start++) {
      int size = 0;
      for (int child = start; count[child] > 0; child = next[child]) {        //@ loop
        count[child] = 0;
        size++;                                //@ loop
      }
      longest = Math.max(longest, size);
    }
    return longest;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestLoop(const vector<int>& next) {
  int n = next.size();
  vector<int> count(n, 0), home;
  for (int to : next) count[to]++;             //@ count

  for (int child = 0; child < n; child++) if (count[child] == 0) home.push_back(child);
  for (size_t i = 0; i < home.size(); i++) {   //@ leave
    int to = next[home[i]];
    count[to]--;                               //@ leave
    if (count[to] == 0) home.push_back(to);    //@ free
  }

  int longest = 0;
  for (int start = 0; start < n; start++) {
    int size = 0;
    for (int child = start; count[child] > 0; child = next[child]) {          //@ loop
      count[child] = 0;
      size++;                                  //@ loop
    }
    longest = max(longest, size);
  }
  return longest;                              //@ end
}
`,
      },
    },
    {
      id: 'write-running-numbers',
      name: 'Write a running number on each child',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each of the n children gets its number once, and every walk ends at the first child that has one. So the ball is thrown n times in all.',
      idea: [
        'Follow the ball and write a running number on everybody it comes to: 1, 2, 3 and so on. Do not begin again at 1 for the next walk, count on.',
        'Each walk ends at a child that has a number already. Now look when this number was written. If it is from **this** walk, the ball has gone in a loop, and its length is the next running number minus the number on that child.',
        'If it is from an earlier walk, the ball has only run into something that is known. That walk brings nothing new. Then begin with the next child that has no number.',
      ],
      right: 'The numbers of one walk follow each other without a gap. So between the first and the second visit to the same child, the difference is the number of throws, and that is the length of the loop. Each loop is found by the walk that enters it first, because at that time none of its children has a number.',
      use: 'The usual choice: one pass, one list, and the length falls out by a subtraction. It also works when some children keep the ball.',
      views: { yard: { type: 'graph', label: 'an arrow leads to the child who gets the ball', directed: true }, stamp: { type: 'row', label: 'the running number on each child' } },
      *steps({ next }) {
        const n = next.length, stamp = Array(n).fill(''), done = []
        let step = 0, longest = 0, best = []
        yield { at: 'begin', say: `Wanted is the longest loop. Whoever gets the ball gets the next number: 1, 2, 3 and so on.`, vars: { longest }, yard: yard(next), stamp: { cells: [...stamp] } }
        for (const start of upTo(n)) {
          if (stamp[start]) continue
          const first = step + 1, way = []
          let child = start
          while (!stamp[child]) {
            stamp[child] = ++step
            way.push(child)
            yield { at: ['walk', 'write'], say: way.length === 1 ? `${start ? `${start} has no number yet. ` : ''}Give the ball to ${start} and write ${aNumber(step)} on it. This walk begins with ${step}.` : `${way.at(-2)} throws to ${child}: write ${aNumber(step)} on it.`, vars: { first, longest }, yard: yard(next, { kept: [...done], pair: way.slice(0, -1), now: [child] }, { pair: arrows(next, way.slice(0, -1)) }), stamp: { cells: [...stamp], tone: { kept: [...done], pair: way.slice(0, -1), now: [child] } } }
            child = next[child]
          }
          const own = stamp[child] >= first, size = step + 1 - stamp[child], more = own && size > longest
          const loop = own ? way.slice(way.indexOf(child)) : []
          if (more) { longest = size; best = loop }
          yield {
            at: own ? ['same', 'length'] : 'same',
            say: own ? `${way.at(-1)} throws to ${child}, which has ${aNumber(stamp[child])} from this walk. The next number would be ${step + 1}, so the loop has ${step + 1} - ${stamp[child]} = ${size}.` : `${way.at(-1)} throws to ${child}, which has ${aNumber(stamp[child])}. That is less than ${first}, so it is from an earlier walk: no new loop.`,
            vars: { first, longest },
            yard: yard(next, own ? { kept: [...done], pair: way.filter((x) => !loop.includes(x)), good: loop } : { kept: done.filter((x) => x !== child), pair: way, bad: [child] }, own ? { good: arrows(next, loop) } : { pair: arrows(next, way) }),
            stamp: { cells: [...stamp], tone: own ? { kept: [...done], pair: way.filter((x) => !loop.includes(x)), good: loop } : { kept: done.filter((x) => x !== child), pair: way, bad: [child] } },
          }
          done.push(...way)
        }
        yield { at: 'end', say: `Everybody has a number. The longest loop has ${kids(longest)}.`, vars: { longest }, yard: yard(next, { kept: done.filter((x) => !best.includes(x)), good: best }, { good: arrows(next, best) }), stamp: { cells: [...stamp], tone: { kept: done.filter((x) => !best.includes(x)), good: best } } }
        return longest
      },
      code: {
        python: `
def longest_loop(next):
    n = len(next)
    stamp = [0] * n                            #@ begin
    step = longest = 0                         #@ begin
    for start in range(n):
        first = step + 1
        child = start
        while stamp[child] == 0:               #@ walk
            step += 1
            stamp[child] = step                #@ write
            child = next[child]
        if stamp[child] >= first:              #@ same
            longest = max(longest, step + 1 - stamp[child])        #@ length
    return longest                             #@ end
`,
        js: `
function longestLoop(next) {
  const n = next.length, stamp = Array(n).fill(0);       //@ begin
  let step = 0, longest = 0;                   //@ begin
  for (let start = 0; start < n; start++) {
    const first = step + 1;
    let child = start;
    while (stamp[child] === 0) {               //@ walk
      step++;
      stamp[child] = step;                     //@ write
      child = next[child];
    }
    if (stamp[child] >= first) {               //@ same
      longest = Math.max(longest, step + 1 - stamp[child]);        //@ length
    }
  }
  return longest;                              //@ end
}
`,
        java: `
class Solution {
  static int longestLoop(int[] next) {
    int n = next.length;
    int[] stamp = new int[n];                  //@ begin
    int step = 0, longest = 0;                 //@ begin
    for (int start = 0; start < n; start++) {
      int first = step + 1;
      int child = start;
      while (stamp[child] == 0) {              //@ walk
        step++;
        stamp[child] = step;                   //@ write
        child = next[child];
      }
      if (stamp[child] >= first) {             //@ same
        longest = Math.max(longest, step + 1 - stamp[child]);      //@ length
      }
    }
    return longest;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestLoop(const vector<int>& next) {
  int n = next.size();
  vector<int> stamp(n, 0);                     //@ begin
  int step = 0, longest = 0;                   //@ begin
  for (int start = 0; start < n; start++) {
    int first = step + 1;
    int child = start;
    while (stamp[child] == 0) {                //@ walk
      step++;
      stamp[child] = step;                     //@ write
      child = next[child];
    }
    if (stamp[child] >= first) {               //@ same
      longest = max(longest, step + 1 - stamp[child]);   //@ length
    }
  }
  return longest;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts everybody the ball has come to',
      js: `
function longestLoop(next) {
  const done = new Set();
  let longest = 0;
  for (let start = 0; start < next.length; start++) {
    const seen = new Set();
    let child = start;
    while (!seen.has(child) && !done.has(child)) { seen.add(child); child = next[child]; }
    if (seen.has(child)) longest = Math.max(longest, seen.size);
    for (const x of seen) done.add(x);
  }
  return longest;
}
`,
    },
    {
      name: 'Follows the ball only from child 0',
      js: `
function longestLoop(next) {
  let child = 0;
  for (let i = 0; i < next.length; i++) child = next[child];
  const start = child;
  let size = 0;
  do { child = next[child]; size++; } while (child !== start);
  return size;
}
`,
    },
    {
      name: 'Takes a number from an earlier walk for a loop',
      js: `
function longestLoop(next) {
  const stamp = Array(next.length).fill(0);
  let step = 0, longest = 0;
  for (let start = 0; start < next.length; start++) {
    if (stamp[start]) continue;
    let child = start;
    while (!stamp[child]) { stamp[child] = ++step; child = next[child]; }
    longest = Math.max(longest, step + 1 - stamp[child]);
  }
  return longest;
}
`,
    },
    {
      name: 'Sends home only those who get no ball at the start',
      js: `
function longestLoop(next) {
  const count = Array(next.length).fill(0);
  for (const to of next) count[to]++;
  const left = count.map((k) => k > 0);
  let longest = 0;
  for (let start = 0; start < next.length; start++) {
    let size = 0;
    for (let child = start; left[child]; child = next[child]) { left[child] = false; size++; }
    longest = Math.max(longest, size);
  }
  return longest;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the way into the loop', text: 'The ball may pass some children before it gets into the loop, and they never see it again. Count only from the first visit of the child that gets the ball twice.', wrong: 'Counts everybody the ball has come to', shows: { next: [1, 2, 1] } },
    { title: 'Following only one ball', text: 'From one child the ball gets into one loop. There can be others that no way from here ever leads to. So every child has to be reached by some walk.', wrong: 'Follows the ball only from child 0', shows: { next: [1, 0, 3, 4, 2] } },
    { title: 'Mixing up this walk with an earlier one', text: 'A child with a number does not always mean a loop. If the number is from an earlier walk, the ball has only run into known ground. Compare it with the first number of this walk.', wrong: 'Takes a number from an earlier walk for a loop', shows: { next: [1, 0, 0] } },
    { title: 'Looking for the ones without a ball only once', text: 'When a child goes home, its favourite may get no ball any more either. So go on until nobody has to leave, or the ends of long ways will be counted as part of a loop.', wrong: 'Sends home only those who get no ball at the start', shows: { next: [1, 2, 3, 2] } },
  ],
  questions: [
    { q: 'Why does the ball always end in a loop?', a: 'There are only n children. After n throws somebody must have had the ball twice. And as each child always throws to the same one, everything after that repeats.' },
    { q: 'Can two loops share a child?', a: 'No. From a shared child the ball would have to go on in two ways, but only one arrow leaves each child. For the same reason every group of connected children has exactly one loop.' },
    { q: 'What if some children keep the ball?', a: 'Then some ways end without a loop, and there may be none at all. In the program with the running numbers you only add that a walk also stops at such a child.' },
    { q: 'What has this to do with linked lists?', a: 'A linked list is the same thing: each node knows one next node. The question whether a list runs in a circle is this one with a single start. New are the many starts and the ways that run into each other.' },
    { q: 'Why is this harder when children throw to several others?', a: 'Then you have a choice at each child, and the number of loops can become huge. Finding the longest loop in such a graph is one of the problems for which nobody knows a fast way.' },
  ],
  related: ['is-there-a-circle-of-arrows', 'points-that-never-run-in-a-circle', 'where-does-the-circle-begin', 'order-tasks-by-what-they-need'],
}
