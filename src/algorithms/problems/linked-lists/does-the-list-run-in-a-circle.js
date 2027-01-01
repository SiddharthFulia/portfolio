// The stations as a drawing: the way in as a line, the circle as a ring, stations you never come to below.
function trail(next) {
  const way = []
  let at = 0
  while (at !== -1 && !way.includes(at)) { way.push(at); at = next[at] }
  const lead = at === -1 ? way.length : way.indexOf(at), ring = way.slice(lead), pos = []
  const R = ring.length < 2 ? 0 : 0.5 / Math.sin(Math.PI / ring.length)
  ring.forEach((s, k) => { const turn = Math.PI * (1 + (2 * k) / ring.length); pos[s] = [R + R * Math.cos(turn), R * Math.sin(turn)] })
  way.slice(0, lead).reverse().forEach((s, k) => { pos[s] = k < 4 ? [-1 - k, 0] : [k - 8, -1] })
  const left = Math.min(...way.map((s) => pos[s][0]))
  next.map((_, i) => i).filter((i) => !way.includes(i)).forEach((s, k) => { pos[s] = [left + (k % 4), R + 1.1 + Math.floor(k / 4)] })
  return { nodes: next.map((_, i) => i), edges: next.flatMap((to, i) => (to === -1 ? [] : [[i, to]])), pos }
}
const on = (i) => (i === -1 ? null : i)
const steps = (n) => `${n} ${n === 1 ? 'step' : 'steps'}`

export default {
  rank: 18,
  title: 'Does a linked list run in a circle',
  known: ["Floyd's cycle finding", 'tortoise and hare'],
  also: ['linked list cycle', 'cycle detection in a linked list', 'loop in a linked list'],
  level: 'easy',
  sections: ['hashing', 'two-pointers'],
  tags: ['linked list', 'cycle finding', 'fast and slow pointers', 'hash set'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'Follow the arrows of a linked list and say whether they ever come to an end.',

  task: [
    'On a treasure hunt every station has a slip of paper with the number of the next one. `next[i]` is the number on the slip at station i, and -1 means that the hunt is over there. You begin at station 0.',
    'Return `true` if the slips lead you round in a circle for ever, and `false` if you reach an end. There may be stations that you never come to.',
    'A linked list lies in memory in just this way: the places have numbers, and an arrow is the number of the next place.',
  ],
  call: {
    name: 'runsInCircle',
    takes: { next: { type: 'int[]', label: 'Next station for each station', min: -1, max: 99999, least: 1, upTo: 100000, most: 8 } },
    gives: 'bool',
    valid: ({ next }) => (next.some((x) => x >= next.length) ? `Next station for each station: there are only stations 0 to ${next.length - 1}.` : undefined),
  },
  examples: [
    { in: { next: [3, 5, 1, 1, -1, 2] }, out: true, why: 'The way is 0, 3, 1, 5, 2 and then 1 again. The end at station 4 is never reached.' },
    { in: { next: [2, 0, 3, -1] }, out: false, why: 'The way is 0, 2, 3 and ends there. Station 1 leads back to 0, but you never come to it.' },
    { in: { next: [1, 2, 0] }, out: true, why: 'After station 2 you are back at the start.' },
    { in: { next: [-1] }, out: false, why: 'The first slip says already that the hunt is over.' },
  ],
  limits: [
    { is: '1 to 100,000 stations', so: 'A set of the stations you have seen can grow to 100,000 entries. The last way needs two numbers.' },
    { is: 'A slip names a station or says -1', so: 'So there are two ways a hunt can go: it reaches a -1, or it never stops.', met: ({ next }) => next.includes(-1) && next.some((x) => x >= 0) },
  ],
  hints: [
    'If you ever stand at a station for the second time, what happens after that?',
    'Remembering every station works, but takes memory. Could a second person on the same trail tell you something?',
    'Send two people from the start, one of them twice as fast. What becomes of the distance between them if the trail has no end?',
  ],
  asks: {
    views: { next: { type: 'row', label: 'next, the slip at each station' }, hunt: { type: 'graph', directed: true, label: 'where the slips lead' } },
    *steps({ next }) {
      const look = trail(next)
      const draw = (say, tone = {}, way = [], as = 'now') => ({ say, next: { cells: next, tone }, hunt: { ...look, tone: { [as]: way } } })
      yield draw('Six stations. You begin at station 0, where the slip says 3.', { now: [0] }, [0])
      yield draw('Station 3 sends you to 1, and from there it goes on to 5 and to 2.', { now: [3, 1, 5] }, [3, 1, 5])
      yield draw('The slip at station 2 says 1, and there you were already.', { good: [2] }, [2, 1], 'good')
      yield draw('From here it goes 1, 5, 2, 1, 5, 2 without an end. The answer is true.', { good: [1, 5, 2] }, [1, 5, 2], 'good')
      yield draw('The hunt would end at station 4, but no slip on your way sends you there. It does not count.', { bad: [4] }, [4], 'bad')
    },
  },
  cases: [
    { name: 'A station that sends you to itself', in: { next: [0] } },
    { name: 'The last station points to itself', in: { next: [1, 2, 3, 3] } },
    { name: 'Two stations, to and fro', in: { next: [1, 0] } },
    { name: 'Two stations with an end', in: { next: [1, -1] } },
    { name: 'A circle you never come to', in: { next: [2, 3, -1, 1] } },
    { name: 'All stations in one line', in: { next: [1, 2, 3, 4, 5, 6, -1] } },
    { name: 'Backwards to an end', in: { next: [6, -1, 1, 2, 3, 4, 5] } },
    { name: 'A long way, then a small circle', in: { next: [1, 2, 3, 4, 5, 6, 7, 6] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const way = [0, ...r.shuffle(r.list(n - 1, (i) => i + 1))].slice(0, n > 8 ? n - r.int(0, 9) : r.int(1, n))
    const next = r.list(n, () => r.int(-1, n - 1))
    way.forEach((at, k) => { next[at] = k + 1 < way.length ? way[k + 1] : r.chance(0.5) ? -1 : r.pick(way) })
    return { next }
  },
  worst: (n) => ({ next: Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : -1)) }),

  approaches: [
    {
      id: 'visited',
      name: 'Remember every station you have seen',
      time: 'O(n)', space: 'O(n)',
      cost: 'At most n stations are visited before one repeats. Each needs one look into the set and one entry.',
      idea: [
        'Walk along the slips and put every station into a set. Before you add one, ask whether it is in there already.',
        'If it is, you walk in a circle. If a slip says -1, the hunt has an end.',
      ],
      right: 'A slip never changes. When you stand at a station for the second time, the same way begins once more, and once more after that. If no station repeats, each step leads to a new one, and since there are only n of them, the way must end.',
      use: 'When memory does not matter. It also tells you where the circle begins: at the first station that is in the set already.',
      views: { hunt: { type: 'graph', directed: true, label: 'where the slips lead' }, seen: { type: 'set', label: 'seen' } },
      *steps({ next }) {
        const look = trail(next), seen = new Set()
        const draw = (name, say, at, tone = {}, mark = {}) => ({ at: name, say, vars: { at }, hunt: { ...look, at: { at: on(at) }, tone: { kept: [...seen], ...tone } }, seen: { cells: seen, tone: mark } })
        let at = 0
        while (at !== -1) {
          if (seen.has(at)) { yield draw('again', `Station ${at} is in the set. You were here before, so the way repeats for ever.`, at, { good: [at] }, { good: [at] }); return true }
          seen.add(at)
          yield draw('add', `Station ${at} is new. Add it to the set. Its slip ${next[at] === -1 ? 'says -1' : `leads to ${next[at]}`}.`, at, { now: [at] }, { now: [at] })
          at = next[at]
        }
        yield draw('end', `The hunt is over after ${seen.size === 1 ? 'one station' : `${seen.size} stations, and none came twice`}.`, at)
        return false
      },
      code: {
        python: `
def runs_in_circle(next):
    seen = set()
    at = 0
    while at != -1:
        if at in seen:   #@ again
            return True  #@ again
        seen.add(at)     #@ add
        at = next[at]    #@ add
    return False         #@ end
`,
        js: `
function runsInCircle(next) {
  const seen = new Set();
  let at = 0;
  while (at !== -1) {
    if (seen.has(at)) return true;  //@ again
    seen.add(at);                   //@ add
    at = next[at];                  //@ add
  }
  return false;                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean runsInCircle(int[] next) {
    Set<Integer> seen = new HashSet<>();
    int at = 0;
    while (at != -1) {
      if (seen.contains(at)) return true;  //@ again
      seen.add(at);                        //@ add
      at = next[at];                       //@ add
    }
    return false;                          //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

bool runsInCircle(const vector<int>& next) {
  unordered_set<int> seen;
  int at = 0;
  while (at != -1) {
    if (seen.count(at)) return true;  //@ again
    seen.insert(at);                  //@ add
    at = next[at];                    //@ add
  }
  return false;                       //@ end
}
`,
      },
    },
    {
      id: 'count',
      name: 'Count the steps until there are too many',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most n steps, and one counter. In a circle of two stations it still takes all n steps to be sure.',
      idea: [
        'You know how many stations there are. A way without repetition cannot visit more than that.',
        'So walk n steps. If the hunt is still not over, some station must have come twice.',
      ],
      right: 'After n steps you have stood at n + 1 stations, the start included. There are only n different ones, so at least one came twice, and from there the way repeats. A way that ends has at most n stations and is over by then.',
      use: 'When you know the number of nodes or a sure upper limit for it. A linked list alone does not tell you its length, and then this way is closed.',
      views: { hunt: { type: 'graph', directed: true, label: 'where the slips lead' } },
      *steps({ next }) {
        const look = trail(next), n = next.length
        const draw = (name, say, at, step, tone = 'now') => ({ at: name, say, vars: { step, at }, hunt: { ...look, at: { at: on(at) }, tone: at === -1 ? {} : { [tone]: [at] } } })
        let at = 0
        yield draw('begin', `There ${n === 1 ? 'is one station' : `are ${n} stations`}. A way that ends is over after ${steps(n)} at the latest.`, at, 0)
        for (let step = 1; step <= n; step++) {
          const from = at
          at = next[at]
          if (at === -1) { yield draw('end', `Step ${step}: the slip at station ${from} says -1. The hunt is over, there is no circle.`, at, step); return false }
          yield draw('step', `Step ${step} of ${n}: from station ${from} to ${at}.`, at, step)
        }
        yield draw('circle', `After ${steps(n)} the hunt still goes on. You stood at ${n + 1} stations, but there ${n === 1 ? 'is only 1' : `are only ${n}`}: one came twice.`, at, n, 'good')
        return true
      },
      code: {
        python: `
def runs_in_circle(next):
    at = 0                #@ begin
    for _ in range(len(next)):
        at = next[at]     #@ step
        if at == -1:      #@ end
            return False  #@ end
    return True           #@ circle
`,
        js: `
function runsInCircle(next) {
  let at = 0;                     //@ begin
  for (let step = 1; step <= next.length; step++) {
    at = next[at];                //@ step
    if (at === -1) return false;  //@ end
  }
  return true;                    //@ circle
}
`,
        java: `
class Solution {
  static boolean runsInCircle(int[] next) {
    int at = 0;                    //@ begin
    for (int step = 1; step <= next.length; step++) {
      at = next[at];               //@ step
      if (at == -1) return false;  //@ end
    }
    return true;                   //@ circle
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool runsInCircle(const vector<int>& next) {
  int at = 0;                    //@ begin
  for (size_t step = 1; step <= next.size(); step++) {
    at = next[at];               //@ step
    if (at == -1) return false;  //@ end
  }
  return true;                   //@ circle
}
`,
      },
    },
    {
      id: 'slow-and-fast',
      name: 'A slow and a fast walker',
      time: 'O(n)', space: 'O(1)',
      cost: 'The slow one takes at most n steps until they meet, the fast one twice as many. Two numbers are all the memory.',
      idea: [
        'Two people start together. In each round the slow one goes one station further and the fast one two.',
        'If the hunt has an end, the fast one gets there first and they never meet again. If it runs in a circle, the fast one comes round and catches the slow one from behind.',
      ],
      right: 'Once both are in the circle, look at how many steps the fast one has to go to reach the slow one. In each round the slow one adds one to it and the fast one takes away two, so it shrinks by exactly one. It cannot jump over 0, so they stand at the same station at last. On a way with an end the fast one is always ahead, so they cannot meet.',
      use: 'For real linked lists, whose length nobody knows, and for any rule that makes the next state out of the last one, such as a random number generator.',
      views: { hunt: { type: 'graph', directed: true, label: 'where the slips lead' } },
      *steps({ next }) {
        const look = trail(next)
        let slow = 0, fast = 0
        const draw = (name, say, tone) => ({ at: name, say, vars: { slow, fast }, hunt: { ...look, at: { slow: on(slow), fast: on(fast) }, tone } })
        yield draw('begin', 'Both start at station 0.', { now: [0] })
        while (fast !== -1 && next[fast] !== -1) {
          const middle = next[fast], from = slow
          slow = next[slow]
          fast = next[middle]
          const met = slow === fast
          yield draw('move', `Slow goes from ${from} to ${slow}, fast over ${middle} ${fast === -1 ? 'and out of the hunt' : `to ${fast}`}.${met ? '' : fast === -1 ? '' : ' They stand apart.'}`, { kept: [slow], now: fast === -1 ? [] : [fast] })
          if (met) { yield draw('met', `Both stand at station ${slow}. Fast has caught up from behind, and that works only in a circle.`, { good: [slow] }); return true }
        }
        yield draw('end', fast === -1 ? 'Fast has left the hunt, so it has an end.' : `The slip at station ${fast} says -1, so fast cannot take two steps. The hunt has an end.`, { bad: fast === -1 ? [] : [fast] })
        return false
      },
      code: {
        python: `
def runs_in_circle(next):
    slow = fast = 0              #@ begin
    while fast != -1 and next[fast] != -1:
        slow = next[slow]        #@ move
        fast = next[next[fast]]  #@ move
        if slow == fast:         #@ met
            return True          #@ met
    return False                 #@ end
`,
        js: `
function runsInCircle(next) {
  let slow = 0, fast = 0;            //@ begin
  while (fast !== -1 && next[fast] !== -1) {
    slow = next[slow];               //@ move
    fast = next[next[fast]];         //@ move
    if (slow === fast) return true;  //@ met
  }
  return false;                      //@ end
}
`,
        java: `
class Solution {
  static boolean runsInCircle(int[] next) {
    int slow = 0, fast = 0;           //@ begin
    while (fast != -1 && next[fast] != -1) {
      slow = next[slow];              //@ move
      fast = next[next[fast]];        //@ move
      if (slow == fast) return true;  //@ met
    }
    return false;                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool runsInCircle(const vector<int>& next) {
  int slow = 0, fast = 0;           //@ begin
  while (fast != -1 && next[fast] != -1) {
    slow = next[slow];              //@ move
    fast = next[next[fast]];        //@ move
    if (slow == fast) return true;  //@ met
  }
  return false;                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Checks only whether it comes back to the start',
      js: `
function runsInCircle(next) {
  let at = next[0];
  for (let i = 0; i < next.length && at !== -1; i++) {
    if (at === 0) return true;
    at = next[at];
  }
  return false;
}
`,
    },
    {
      name: 'Takes any arrow back to a smaller number for a circle',
      js: `
function runsInCircle(next) {
  return next.some((to, i) => to !== -1 && to <= i);
}
`,
    },
    {
      name: 'Compares the walkers before they have moved',
      js: `
function runsInCircle(next) {
  let slow = 0, fast = 0;
  while (fast !== -1 && next[fast] !== -1) {
    if (slow === fast) return true;
    slow = next[slow];
    fast = next[next[fast]];
  }
  return false;
}
`,
    },
    {
      name: 'Lets the fast walker step beyond the end',
      js: `
function runsInCircle(next) {
  let slow = 0, fast = 0;
  while (fast !== -1) {
    slow = next[slow];
    fast = next[next[fast]];
    if (slow === fast) return true;
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Waiting for the start to come again', text: 'The way can run in first and then circle somewhere behind. The start is not part of the circle then, and you wait for it for ever.', wrong: 'Checks only whether it comes back to the start', shows: { next: [1, 2, 1] } },
    { title: 'Comparing too early', text: 'Before the first round both stand at the start, so they are equal without any circle. Let them move, then compare.', wrong: 'Compares the walkers before they have moved', shows: { next: [1, -1] } },
    { title: 'Looking at the numbers instead of the way', text: 'An arrow to a smaller number is no circle. The numbers only say where a node lies, not when you come past it.', wrong: 'Takes any arrow back to a smaller number for a circle', shows: { next: [2, -1, 1] } },
    { title: 'Forgetting that the fast one takes two steps', text: 'Check the station of the fast one and also the next one. Otherwise it reads the slip at place -1. In Python that is the last entry of the list, so nobody even notices.', wrong: 'Lets the fast walker step beyond the end', shows: { next: [-1] } },
  ],
  questions: [
    { q: 'Can the fast walker jump over the slow one?', a: 'No. If it is one station behind, the next round takes both to the same one: the slow one goes one ahead, the fast one two. If it is two behind, it is one behind after the round. The gap closes by one each time.' },
    { q: 'How does this look with real nodes?', a: 'The same, with `slow = slow.next` and `fast = fast.next.next`, and with the empty node in place of -1. The loop runs while `fast` and `fast.next` exist. Here the nodes have numbers, so that a circle can be typed in.' },
    { q: 'Why not three steps for the fast walker?', a: 'It would work too, but the gap would then shrink by two each round. The fast one can jump past the slow one and has to come round again, so it takes a longer argument to show that they meet. With two steps it is plain to see.' },
    { q: 'Can I compare values to find the circle?', a: 'Only if they are all different. Two nodes with the same value are still two nodes. Compare the nodes themselves, or their numbers as here.' },
    { q: 'How do I mark visited nodes without a set?', a: 'You could turn each arrow back to the start after using it. That needs no extra memory, but it destroys the list, and nobody else may be reading it meanwhile.' },
  ],
}
