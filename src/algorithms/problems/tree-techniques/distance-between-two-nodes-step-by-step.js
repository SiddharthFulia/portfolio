const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const twigs = (n) => `${n === 0 ? 'no' : n} ${n === 1 ? 'twig' : 'twigs'}`
const downFrom = (grows, v) => { const way = [v]; while (grows[way.at(-1)] >= 0) way.push(grows[way.at(-1)]); return way }
function bush(grows) {
  const n = grows.length, kids = range(0, n).map(() => []), ground = grows.indexOf(-1)
  grows.forEach((p, v) => kids[p]?.push(v))
  return (tone = {}, at, notes) => ({ cells: range(0, n), kids, root: ground, tone, ...(at ? { at } : {}), ...(notes ? { notes } : {}) })
}
// A bush from the fork below each one, with new names for all of them
function planted(r, below, pair) {
  const names = r.shuffle(range(0, below.length)), grows = Array(below.length)
  below.forEach((p, i) => { grows[names[i]] = p < 0 ? -1 : names[p] })
  return { grows, start: names[pair[0]], goal: names[pair[1]] }
}
const BUSH = { type: 'tree', label: 'the bush, its lowest fork drawn at the top' }

export default {
  rank: 14009,
  title: 'Distance between two nodes, step by step',
  known: ['lowest common ancestor'],
  also: ['distance between two nodes with parent pointers', 'number of edges between two tree nodes', 'path length in a tree given by parents'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { 'tree-techniques': 'paths-between-nodes' },
  tags: ['tree', 'lowest common ancestor', 'simulation'],
  topics: ['trees'],
  about: 'A ladybird crawls through a bush from one fork to another. It only knows the way down. How many twigs does it crawl along?',

  task: [
    'A bush has forks, numbered from 0 in no special order. From the lowest fork everything else grows. For each other fork `i` a twig leads down to fork `grows[i]`. For the lowest fork the list says -1, and it can have any number.',
    'A ladybird sits at the fork `start` and wants to get to the fork `goal`. It can only crawl along twigs, up and down, and it never crawls along the same one twice.',
    'Return how many twigs it crawls along. If it is there already, that is 0.',
  ],
  call: {
    name: 'twigsBetween',
    takes: {
      grows: { type: 'int[]', label: 'Twig down to fork', min: -1, max: 99999, least: 1, upTo: 100000, most: 9 },
      start: { type: 'int', label: 'From fork', min: 0, max: 99999 },
      goal: { type: 'int', label: 'To fork', min: 0, max: 99999 },
    },
    gives: 'int',
    valid({ grows, start, goal }) {
      const n = grows.length
      if (grows.filter((p) => p < 0).length !== 1) return 'Exactly one fork is the lowest, and its entry is -1.'
      if (grows.some((p) => p >= n)) return `The last fork is number ${n - 1}.`
      if (start >= n || goal >= n) return `The ladybird stays in the bush: 0 to ${n - 1}.`
      const fine = Array(n).fill(false)
      fine[grows.indexOf(-1)] = true
      for (let i = 0; i < n; i++) {
        const way = []
        for (let v = i; !fine[v]; v = grows[v]) { if (way.length > n) return 'Some twigs form a ring and never lead down.'; way.push(v) }
        for (const v of way) fine[v] = true
      }
      return undefined
    },
  },
  examples: [
    { in: { grows: [3, 5, 1, 5, 1, -1, 3, 0], start: 7, goal: 6 }, out: 3, why: 'From 7 down to 0 and on to 3, and from there up to 6. It does not have to go down to the lowest fork, which is 5.' },
    { in: { grows: [2, 2, -1, 0], start: 3, goal: 2 }, out: 2, why: 'The goal lies right on the way down: 3, 0, 2.' },
    { in: { grows: [1, -1, 1], start: 0, goal: 0 }, out: 0, why: 'The ladybird is at its goal already.' },
  ],
  limits: [
    { is: '1 to 100,000 forks', so: 'All of them may be on one long branch, so the way can have nearly 100,000 twigs. A function that calls itself for each twig goes too deep.' },
  ],
  hints: [
    'You only know the way down. Where do the way down from the start and the way down from the goal come together?',
    'If both were equally far above the ground, how could you find this place without writing anything down?',
    'So first let the higher one come down until both are at the same height. How do you find out which one is higher, and by how much?',
  ],
  asks: {
    views: { bush: BUSH },
    *steps({ grows, start, goal }) {
      const draw = bush(grows)
      yield { say: 'Eight forks. The lowest one is 5, and it is drawn at the top. So down in the bush is up in this picture.', bush: draw({ now: [5] }) }
      yield { say: 'The ladybird sits at 7 and wants to get to 6.', bush: draw({}, { start, goal }) }
      yield { say: 'It crawls down to 0 and to 3. From 3 a twig leads up to 6.', bush: draw({ good: [7, 0, 3, 6] }, { start, goal }) }
      yield { say: 'These are 3 twigs. Going on from 3 to the lowest fork would be for nothing.', bush: draw({ good: [7, 0, 3, 6], bad: [5] }, { start, goal }) }
    },
  },
  hidden: [
    { name: 'A single fork', in: { grows: [-1], start: 0, goal: 0 }, breaks: 'Going down from the lowest fork, to a place that does not exist.' },
    { name: 'From the lowest fork up', in: { grows: [-1, 0, 1, 2], start: 0, goal: 3 }, breaks: 'Going down from the start as well, where the entry is -1. It is the lowest fork already, so only the goal has a way to go.' },
    { name: 'Different heights', in: { grows: [4, 0, 0, 1, -1], start: 3, goal: 2 }, breaks: 'Going down one twig with both in every round. Then they pass each other on different heights.', catches: ['Goes down with both at once'] },
    { name: 'They meet high up', in: { grows: [-1, 0, 1, 2, 2], start: 3, goal: 4 }, breaks: 'Going down to the lowest fork every time. Both grow from fork 2, so two twigs are enough.', catches: ['Always goes down to the lowest fork'] },
    { name: 'The lowest fork is not 0', in: { grows: [1, 2, 3, -1, 0], start: 4, goal: 1 }, breaks: 'Believing that fork 0 is the lowest one and stopping there. Here it is in the middle of the bush.', catches: ['Takes fork 0 for the lowest one'] },
    { name: 'Numbers that say nothing', in: { grows: [5, 5, 0, 1, 0, -1], start: 2, goal: 3 }, breaks: 'Moving the one with the larger number. That only works if the numbers grow from the ground upwards.', catches: ['Moves the one with the larger number'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => planted(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 6), i - 1) : -1)), [n - 1 - r.int(0, n >> 3), r.int(n >> 1, n - 2)]), breaks: 'Every one of these slips once more, on two long ways that run together far from the ground.', catches: ['Goes down with both at once', 'Always goes down to the lowest fork', 'Moves the one with the larger number'] },
    { name: 'Largest size, one long branch', size: 100000, make: (r, n) => planted(r, range(-1, n - 1), [0, n - 1]), want: ({ grows }) => grows.length - 1, breaks: 'A function that calls itself from fork to fork. That would be 99,999 calls deep.', catches: ['Moves the one with the larger number'] },
    { name: 'Largest size, a short and a long arm', size: 100000, make: (r, n) => planted(r, range(-1, n - 1).map((p) => (p === (n >> 2) ? 0 : p)), [n >> 2, n - 1]), want: ({ grows }) => grows.length - 1, breaks: 'Searching a list of noted forks from the front each time. One arm has 25,000 forks, the other one 75,000.' },
    { name: 'Largest size, both on one stem', size: 100000, make: (r, n) => planted(r, range(-1, n - 1).map((p, i) => (i === n - 1 ? n - 3 : p)), [n - 1, n - 2]), want: () => 2, breaks: 'Adding both heights. The two are neighbours at the end of a very long stem, two twigs apart.', catches: ['Always goes down to the lowest fork'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.6)
    return planted(r, range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)), [r.int(0, n - 1), r.int(0, n - 1)])
  },
  worst: (n) => ({ grows: range(-1, n - 1), start: n - 1, goal: 0 }),

  approaches: [
    {
      id: 'note-the-way-down',
      name: 'Note the way down and look for it',
      time: 'O(n)', space: 'O(n)',
      cost: 'Both ways down have at most n forks, and each fork is looked at once. For the notes every fork needs a place.',
      idea: [
        'Crawl from the start down to the lowest fork. Write at each fork on this way how many twigs it is from the start.',
        'Then crawl down from the goal and count the twigs, until you come to a fork with a number on it. There the two ways run together. Your own twigs plus the number at this fork are the answer.',
      ],
      right: 'The lowest fork has got a number for sure, so the second way always finds one. The first fork with a number is the highest one that lies on both ways down. Below it the ways are the same, and the ladybird would only crawl down and up again for nothing.',
      use: 'When you also want to name the forks on the way, or when many goals are asked for the same start.',
      views: { bush: { type: 'tree', label: 'below the forks: twigs from the start' } },
      *steps({ grows, start, goal }) {
        const draw = bush(grows), noted = Array(grows.length).fill(''), on = () => range(0, grows.length).filter((v) => noted[v] !== '')
        for (const [k, v] of downFrom(grows, start).entries()) {
          noted[v] = k
          yield { at: 'note', say: k ? `One twig further down is fork ${v}. Note ${k}.` : `The ladybird begins at ${v}. Note 0 there.`, vars: { steps: k }, bush: draw({ good: on(), now: [v] }, { v }, [...noted]) }
        }
        let v = goal, steps = 0
        while (noted[v] === '') {
          yield { at: 'down', say: `Now from the goal. Fork ${v} has no number, so go down to ${grows[v]}.`, vars: { steps: steps + 1 }, bush: draw({ good: on(), pair: [v] }, { v: grows[v] }, [...noted]) }
          v = grows[v]
          steps++
        }
        yield { at: 'meet', say: `Fork ${v} has the number ${noted[v]}. ${steps} from the goal and ${noted[v]} from the start make ${steps + noted[v]}.`, vars: { steps }, bush: draw({ good: on(), now: [v] }, { v }, [...noted]) }
        return steps + noted[v]
      },
      code: {
        python: `
def twigs_between(grows, start, goal):
    noted = [-1] * len(grows)
    v, steps = start, 0
    while v >= 0:
        noted[v] = steps                          #@ note
        v = grows[v]
        steps += 1
    v, steps = goal, 0
    while noted[v] < 0:
        v = grows[v]                              #@ down
        steps += 1
    return steps + noted[v]                       #@ meet
`,
        js: `
function twigsBetween(grows, start, goal) {
  const noted = Array(grows.length).fill(-1);
  let steps = 0;
  for (let v = start; v >= 0; v = grows[v]) {
    noted[v] = steps++;                           //@ note
  }
  let v = goal;
  steps = 0;
  while (noted[v] < 0) {
    v = grows[v];                                 //@ down
    steps++;
  }
  return steps + noted[v];                        //@ meet
}
`,
        java: `
import java.util.*;

class Solution {
  static int twigsBetween(int[] grows, int start, int goal) {
    int[] noted = new int[grows.length];
    Arrays.fill(noted, -1);
    int steps = 0;
    for (int v = start; v >= 0; v = grows[v]) {
      noted[v] = steps++;                         //@ note
    }
    int v = goal;
    steps = 0;
    while (noted[v] < 0) {
      v = grows[v];                               //@ down
      steps++;
    }
    return steps + noted[v];                      //@ meet
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int twigsBetween(const vector<int>& grows, int start, int goal) {
  vector<int> noted(grows.size(), -1);
  int steps = 0;
  for (int v = start; v >= 0; v = grows[v]) {
    noted[v] = steps++;                           //@ note
  }
  int v = goal;
  steps = 0;
  while (noted[v] < 0) {
    v = grows[v];                                 //@ down
    steps++;
  }
  return steps + noted[v];                        //@ meet
}
`,
      },
    },
    {
      id: 'same-height-first',
      name: 'Same height first, then down together',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each of the two ways is walked at most twice: once to measure the height, once to come down. Besides two fingers and two counters nothing is stored.',
      idea: [
        'Put one finger on the start and one on the goal. Count for both how many twigs it is to the lowest fork. This is their height.',
        'The higher finger comes down until both are at the same height. It has to do that anyway, because the meeting point cannot be higher than the lower one of the two.',
        'Now move both down, one twig each, until they are at the same fork. Every move of a finger is a twig on the way of the ladybird.',
      ],
      right: 'At the same height both fingers are equally far from every fork that lies below both. So they reach the highest of these in the same round and cannot pass each other. Before that they are at different forks, so they stop at the right place, and no twig is counted twice.',
      use: 'For a single pair, when you have no room or no wish for notes.',
      views: { bush: BUSH },
      *steps({ grows, start, goal }) {
        const draw = bush(grows), high = (v) => downFrom(grows, v).length - 1
        let a = start, b = goal, steps = 0
        const ha = high(a), hb = high(b), passed = [], view = () => draw({ good: [...passed], now: [...new Set([a, b])] }, { a, b })
        yield { at: 'measure', say: `From ${a} it is ${twigs(ha)} to the lowest fork, from ${b} it is ${hb}.${ha === hb ? ' They are equally high.' : ''}`, vars: { steps }, bush: view() }
        if (ha !== hb) {
          const gap = Math.abs(ha - hb), [who, from] = ha > hb ? ['a', a] : ['b', b]
          for (let k = 0; k < gap; k++) { if (who === 'a') { passed.push(a); a = grows[a] } else { passed.push(b); b = grows[b] } steps++ }
          yield { at: who === 'a' ? 'lowerA' : 'lowerB', say: `${from} is higher by ${gap}. Come down ${twigs(gap)} to ${who === 'a' ? a : b}. Now both are at the same height.`, vars: { steps }, bush: view() }
        }
        while (a !== b) {
          const [x, y] = [a, b]
          passed.push(a, b)
          a = grows[a]; b = grows[b]; steps += 2
          yield { at: 'both', say: `${x} and ${y} are different forks. Both go down one twig, to ${a === b ? `the same fork ${a}` : said([a, b])}.`, vars: { steps }, bush: view() }
        }
        yield { at: 'meet', say: `Both fingers are at ${a}. They have gone along ${twigs(steps)} together.`, vars: { steps }, bush: view() }
        return steps
      },
      code: {
        python: `
def twigs_between(grows, start, goal):
    def height(v):
        twigs = 0
        while grows[v] >= 0:
            v = grows[v]
            twigs += 1
        return twigs

    a, b = start, goal
    up, other = height(a), height(b)
    steps = abs(up - other)                       #@ measure
    for _ in range(up - other):
        a = grows[a]                              #@ lowerA
    for _ in range(other - up):
        b = grows[b]                              #@ lowerB
    while a != b:
        a, b = grows[a], grows[b]                 #@ both
        steps += 2
    return steps                                  #@ meet
`,
        js: `
function twigsBetween(grows, start, goal) {
  const height = (v) => {
    let twigs = 0;
    for (; grows[v] >= 0; v = grows[v]) twigs++;
    return twigs;
  };
  let a = start, b = goal, steps = 0;
  const gap = height(a) - height(b);              //@ measure
  for (let k = 0; k < gap; k++) {
    a = grows[a];                                 //@ lowerA
    steps++;
  }
  for (let k = 0; k < -gap; k++) {
    b = grows[b];                                 //@ lowerB
    steps++;
  }
  while (a !== b) {
    a = grows[a];                                 //@ both
    b = grows[b];                                 //@ both
    steps += 2;
  }
  return steps;                                   //@ meet
}
`,
        java: `
class Solution {
  static int height(int[] grows, int v) {
    int twigs = 0;
    for (; grows[v] >= 0; v = grows[v]) twigs++;
    return twigs;
  }

  static int twigsBetween(int[] grows, int start, int goal) {
    int a = start, b = goal, steps = 0;
    int gap = height(grows, a) - height(grows, b); //@ measure
    for (int k = 0; k < gap; k++) {
      a = grows[a];                               //@ lowerA
      steps++;
    }
    for (int k = 0; k < -gap; k++) {
      b = grows[b];                               //@ lowerB
      steps++;
    }
    while (a != b) {
      a = grows[a];                               //@ both
      b = grows[b];                               //@ both
      steps += 2;
    }
    return steps;                                 //@ meet
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int height(const vector<int>& grows, int v) {
  int twigs = 0;
  for (; grows[v] >= 0; v = grows[v]) twigs++;
  return twigs;
}

int twigsBetween(const vector<int>& grows, int start, int goal) {
  int a = start, b = goal, steps = 0;
  int gap = height(grows, a) - height(grows, b);  //@ measure
  for (int k = 0; k < gap; k++) {
    a = grows[a];                                 //@ lowerA
    steps++;
  }
  for (int k = 0; k < -gap; k++) {
    b = grows[b];                                 //@ lowerB
    steps++;
  }
  while (a != b) {
    a = grows[a];                                 //@ both
    b = grows[b];                                 //@ both
    steps += 2;
  }
  return steps;                                   //@ meet
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Goes down with both at once',
      js: `
function twigsBetween(grows, start, goal) {
  let a = start, b = goal, steps = 0;
  while (a !== b) {
    const one = grows[a] >= 0, two = grows[b] >= 0;
    if (one) { a = grows[a]; steps++; }
    if (two) { b = grows[b]; steps++; }
  }
  return steps;
}
`,
    },
    {
      name: 'Always goes down to the lowest fork',
      js: `
function twigsBetween(grows, start, goal) {
  if (start === goal) return 0;
  let steps = 0;
  for (let v = start; grows[v] >= 0; v = grows[v]) steps++;
  for (let v = goal; grows[v] >= 0; v = grows[v]) steps++;
  return steps;
}
`,
    },
    {
      name: 'Takes fork 0 for the lowest one',
      js: `
function twigsBetween(grows, start, goal) {
  const height = (v) => { let twigs = 0; while (v > 0) { v = grows[v]; twigs++; } return twigs; };
  let a = start, b = goal, steps = 0;
  const gap = height(a) - height(b);
  for (let k = 0; k < gap && a >= 0; k++) { a = grows[a]; steps++; }
  for (let k = 0; k < -gap && b >= 0; k++) { b = grows[b]; steps++; }
  while (a !== b && a >= 0 && b >= 0) { a = grows[a]; b = grows[b]; steps += 2; }
  return steps;
}
`,
    },
    {
      name: 'Moves the one with the larger number',
      js: `
function twigsBetween(grows, start, goal) {
  let a = start, b = goal, steps = 0;
  while (a !== b) {
    if (a > b) a = grows[a]; else b = grows[b];
    if (a < 0 || b < 0) return steps;
    steps++;
  }
  return steps;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting down with both at once', text: 'If one finger begins higher, it is still on its way when the other one has long passed the meeting point. They only meet at the lowest fork then, or not at all. Bring both to the same height first.', wrong: 'Goes down with both at once', shows: { grows: [-1, 0, 1, 2, 1], start: 3, goal: 4 } },
    { title: 'Always going to the lowest fork', text: 'Adding both heights is only right when the ways meet at the very bottom. Every twig that both ways have in common would be counted twice.', wrong: 'Always goes down to the lowest fork', shows: { grows: [1, 3, 1, -1], start: 0, goal: 2 } },
    { title: 'Reading something into the numbers', text: 'In many exercises the numbers grow from the root on, and then the larger one may always move. Here the forks are numbered as somebody has found them.', wrong: 'Moves the one with the larger number', shows: { grows: [2, 2, -1], start: 0, goal: 1 } },
  ],
  questions: [
    { q: 'What is the fork called where both ways meet?', a: 'The lowest common ancestor. In a tree that is drawn with its root at the top, it is the lowest node that lies above both. In this bush it is the highest fork below both.' },
    { q: 'What if thousands of pairs are asked?', a: 'Then going down twig by twig is too slow on a long branch. Work out the heights once and prepare jumps of 1, 2, 4, 8 and more twigs for each fork. So each pair takes only a few jumps.' },
    { q: 'Is there a way without measuring the heights?', a: 'Yes. Let both fingers go down, and when one has passed the lowest fork, put it on the fork where the other one began. After that both have the same way left, so they meet at the right fork.' },
  ],
  related: ['lowest-common-ancestor', 'distance-between-many-pairs', 'widest-family-and-its-depth'],
}
