const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const boxesSaid = (x) => (x === 1 ? '1 box' : `${x} boxes`)
// The village: which crossings lie right below each one. Street i joins crossing i and up[i]
function village(up) {
  const below = up.map(() => []), streets = range(1, up.length)
  up.forEach((p, i) => { if (p >= 0) below[p].push(i) })
  const salted = (boxes) => streets.filter((i) => boxes.includes(i) || boxes.includes(up[i]))
  return { streets, salted, tree: (tone = {}) => ({ cells: range(0, up.length), kids: below, root: 0, tone }) }
}
const street = (up, i) => `${i}–${up[i]}`
const LIST = { type: 'grid', label: 'the streets, by their lower and upper end' }
const listed = (up, tone = {}) => ({ rows: [range(1, up.length), up.slice(1)], left: ['low', 'high'], tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((i) => [[0, i - 1], [1, i - 1]])])) })

export default {
  rank: 496,
  title: 'Fewest nodes that touch every line',
  known: ['minimum vertex cover of a tree'],
  also: ['vertex cover on a tree', 'cover all edges of a tree', 'smallest set of nodes that touches all edges', 'greedy from the leaves'],
  level: 'easy',
  sections: ['greedy'],
  tags: ['tree', 'greedy', 'depth-first search'],
  topics: ['trees'],
  about: 'Choose as few nodes of a tree as possible, so that every line of the tree has a chosen node at one of its two ends.',

  task: [
    'In a village on a hill every street needs salt in winter. The salt lies in boxes at the crossings, and a street is taken care of if there is a box at one of its two ends or at both.',
    'The crossings are numbered from 0, the highest one. From every other crossing `i` one street leads uphill to crossing `up[i]`, which has a smaller number. For crossing 0 the list says -1. There are no other streets. Return the smallest number of boxes that is enough for all streets. A village with one crossing and no street needs none.',
  ],
  call: {
    name: 'fewestBoxes',
    takes: { up: { type: 'int[]', label: 'Uphill from each crossing', min: -1, max: 19999, least: 1, upTo: 20000, most: 9 } },
    gives: 'int',
    valid({ up }) {
      if (up[0] !== -1) return 'Crossing 0 is the highest one, so its entry is -1.'
      const odd = up.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd > 0 ? `From crossing ${odd} the street has to lead to a smaller number, from 0 to ${odd - 1}.` : undefined
    },
  },
  examples: [
    { in: { up: [-1, 0, 0, 1, 1, 2, 4, 4, 4] }, out: 3, why: 'Boxes at 1, 2 and 4. The one at 4 serves its streets to 1, 6, 7 and 8, the one at 1 those to 0 and 3, the one at 2 those to 0 and 5.' },
    { in: { up: [-1, 0, 1, 2, 3] }, out: 2, why: 'Four streets in a row. Boxes at 1 and 3 have one end of each street.' },
    { in: { up: [-1, 0, 0, 0] }, out: 1, why: 'All three streets end at crossing 0, so one box there is enough.' },
  ],
  limits: [
    { is: '1 to 20,000 crossings', so: 'With 20 crossings there are a million ways to place boxes, with 40 over a trillion. So a rule is needed that places each box once.' },
    { is: 'The streets make no round', so: 'There is always a dead end, a crossing with a single street. That is where the choice is easiest.', met: () => true },
  ],
  hints: [
    'Stand at a dead end. Its only street needs a box at one of its two ends. Which end is never the worse choice?',
    'Put the box at the inner end and strike out all streets that have salt now. What does the village look like after that, and where can you go on?',
    'You need not search for dead ends. Every street leads to a smaller number. So which crossing can you begin with, and in which order do you go on?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the village, crossing 0 on top of the hill' }, streets: LIST },
    *steps({ up }) {
      const { tree, salted, streets } = village(up)
      const draw = (say, boxes = [], tone) => { const ok = salted(boxes); return { say, tree: tree({ good: boxes }), streets: listed(up, tone ?? (boxes.length ? { good: ok, bad: streets.filter((i) => !ok.includes(i)) } : {})) } }
      yield draw('Nine crossings and eight streets. The circles are crossings, the lines are streets. Below, each column is one street with its two ends.')
      yield draw('A box at crossing 4 is enough for four streets: 4–1, 6–4, 7–4 and 8–4 all have an end there.', [4])
      yield draw('A street needs only one box. Boxes at both ends of 4–1 would be allowed, but the second one does nothing new for it.', [4, 1], { good: [4] })
      yield draw('Boxes at 0 and 4 leave two streets without salt: 3–1 and 5–2 have no box at either end. So this does not count.', [0, 4])
      yield draw('With boxes at 1, 2 and 4 every street has one. Two boxes are never enough here, so the answer is 3.', [1, 2, 4])
    },
  },
  cases: [
    { name: 'No street at all', in: { up: [-1] } },
    { name: 'A single street', in: { up: [-1, 0] } },
    { name: 'Two streets in a row', in: { up: [-1, 0, 1] } },
    { name: 'Six streets in a row', in: { up: range(-1, 6) } },
    { name: 'Crossing 0 is a dead end too', in: { up: [-1, 0, 1, 1, 1] } },
    { name: 'A side street at every crossing', in: { up: [-1, 0, 1, 2, 0, 1, 2, 3] } },
    { name: 'Long arms from one crossing', in: { up: [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6] } },
    { name: 'Two busy crossings side by side', in: { up: [-1, 0, 0, 0, 0, 1, 1, 1] } },
    { name: 'Two streets down from everywhere', in: { up: range(0, 15).map((i) => (i ? (i - 1) >> 1 : -1)) } },
  ],
  large: [1000, 20000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 9) : n, near = r.chance(0.6)
    return { up: r.list(count, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)) }
  },
  worst: (n) => ({ up: range(-1, n - 1) }),

  approaches: [
    {
      id: 'try-all-choices',
      name: 'Try every choice of crossings',
      time: 'O(n · 2ⁿ)', space: 'O(1)',
      cost: 'Every crossing has a box or not, that makes 2ⁿ choices, and each is checked against all streets. One crossing more means twice the work.',
      idea: [
        'Go through all ways to place boxes. For each one look at every street: is there a box at one of its ends? If a street is without salt, the choice is out.',
        'Of the choices that are left keep the one with the fewest boxes. A choice is written as a number in base two, one digit for each crossing, so counting upwards brings all of them.',
      ],
      right: 'No way to place boxes is left out, so the best one is among them. And a choice counts only after every street was checked, so the number found is really enough.',
      use: 'For small villages, and to check a quicker rule. It does not mind if the streets go round in a circle.',
      views: { tree: { type: 'tree', label: 'green: a box stands here' }, streets: LIST },
      *steps({ up }) {
        const { tree, salted, streets } = village(up), n = up.length, all = range(0, n)
        let best = n, how = all, most = -1
        const draw = (at, say, boxes, vars) => { const ok = salted(boxes); return { at, say, vars, tree: tree({ good: boxes }), streets: listed(up, { good: ok, bad: streets.filter((i) => !ok.includes(i)) }) } }
        yield draw('begin', `A box at every crossing is always enough, that would be ${boxesSaid(n)}. Now go through all ${2 ** n} choices.`, all, { best })
        for (let chosen = 0; chosen < 2 ** n; chosen++) {
          const boxes = all.filter((i) => (chosen >> i) & 1), ok = salted(boxes).length, left = streets.length - ok
          if (!left && boxes.length < best) {
            best = boxes.length; how = boxes; most = ok
            yield draw('better', boxes.length ? `Boxes at ${said(boxes)}: every street has one. That takes ${best}, fewer than before. Keep it.` : 'No boxes at all: there is no street, so nothing is missing. Keep the 0.', boxes, { boxes: best, best })
          } else if (left && ok > most) {
            most = ok
            yield draw('check', `${boxes.length ? `Box${boxes.length > 1 ? 'es' : ''} at ${said(boxes)}` : 'No box yet'}: ${left === 1 ? 'one street is' : `${left} streets are`} without salt. This choice is out.`, boxes, { boxes: boxes.length, best })
          }
        }
        yield draw('end', `All ${2 ** n} choices are through. ${best ? `None with fewer than ${boxesSaid(best)} was enough.` : 'The answer is 0.'}`, how, { best })
        return best
      },
      code: {
        python: `
def fewest_boxes(up):
    n = len(up)
    best = n                                  #@ begin
    for chosen in range(1 << n):
        boxes = bin(chosen).count("1")
        enough = all(chosen >> i & 1 or chosen >> up[i] & 1 #@ check
                     for i in range(1, n))    #@ check
        if enough and boxes < best:
            best = boxes                      #@ better
    return best                               #@ end
`,
        js: `
function fewestBoxes(up) {
  const n = up.length;
  let best = n;                               //@ begin
  for (let chosen = 0; chosen < 2 ** n; chosen++) {
    let boxes = 0, enough = true;
    for (let i = 0; i < n; i++) {
      if (chosen >> i & 1) boxes++;
      else if (i > 0 && !(chosen >> up[i] & 1)) enough = false;   //@ check
    }
    if (enough && boxes < best) best = boxes;   //@ better
  }
  return best;                                //@ end
}
`,
        java: `
class Solution {
  static int fewestBoxes(int[] up) {
    int n = up.length;
    int best = n;                                   //@ begin
    for (int chosen = 0; chosen < 1 << n; chosen++) {
      int boxes = 0;
      boolean enough = true;
      for (int i = 0; i < n; i++) {
        if ((chosen >> i & 1) == 1) boxes++;
        else if (i > 0 && (chosen >> up[i] & 1) == 0) enough = false;   //@ check
      }
      if (enough && boxes < best) best = boxes;     //@ better
    }
    return best;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestBoxes(const vector<int>& up) {
  int n = up.size();
  int best = n;                                     //@ begin
  for (int chosen = 0; chosen < 1 << n; chosen++) {
    int boxes = 0;
    bool enough = true;
    for (int i = 0; i < n; i++) {
      if (chosen >> i & 1) boxes++;
      else if (i > 0 && !(chosen >> up[i] & 1)) enough = false;   //@ check
    }
    if (enough && boxes < best) best = boxes;       //@ better
  }
  return best;                                      //@ end
}
`,
      },
    },
    {
      id: 'one-dead-end-after-the-other',
      name: 'Look for a dead end, again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each box the open streets are counted at every crossing anew, that is up to n steps. In a long row there are n / 2 boxes.',
      idea: [
        'Keep a list of the streets that still need salt. Count how many of them end at each crossing. A crossing with exactly one is a dead end.',
        'The street of a dead end needs a box. Put it at the other end of this street, because there it may help further streets, and at the dead end it cannot.',
        'Strike out all streets that touch the box. New dead ends come up by that. Go on until no street is left.',
      ],
      right: 'The street of the dead end has to get a box at one of its two ends. Whoever puts it at the dead end may move it to the inner end: this street is still served, and no other one was served by the box before. So there is always a best choice with the box at the inner end. What is left is a smaller village with the same question.',
      use: 'To do it by hand on paper. It shows the rule as it is, before any order of the numbers comes into it.',
      views: { tree: { type: 'tree', label: 'green: a box, orange: the dead end' }, streets: LIST },
      *steps({ up }) {
        const { tree, streets: all } = village(up), n = up.length, boxes = []
        let streets = all
        const done = () => all.filter((i) => !streets.includes(i)), over = () => range(0, n).filter((v) => !boxes.includes(v) && !streets.some((i) => i === v || up[i] === v))
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars: { boxes: boxes.length, ...vars }, tree: tree({ gone: over(), good: [...boxes], ...tone }), streets: listed(up, { gone: done(), ...marks }) })
        yield draw('begin', n === 1 ? 'There is no street, so no box is needed.' : `All ${n - 1} streets need salt. Look for a crossing at which only one of them ends.`)
        while (streets.length) {
          const ends = Array(n).fill(0)
          for (const i of streets) { ends[i]++; ends[up[i]]++ }
          const i = streets.find((s) => ends[s] === 1 || ends[up[s]] === 1), box = ends[i] === 1 ? up[i] : i, dead = box === i ? up[i] : i
          yield draw(['count', 'find'], `Crossing ${dead} is a dead end: only the street ${street(up, i)} ends there. It needs a box at ${dead} or at ${box}.`, { now: [dead], pair: [box] }, { now: [i] }, { dead })
          boxes.push(box)
          const served = streets.filter((s) => s === box || up[s] === box)
          streets = streets.filter((s) => s !== box && up[s] !== box)
          yield draw(['box', 'strike'], `${served.length > 1 ? `A box at ${box} serves ${served.length} streets at once: ${said(served.map((s) => street(up, s)))}. At ${dead} it would serve one.` : `At ${box} the box serves this one street too, so nothing is lost.`} ${streets.length ? `${streets.length === 1 ? 'One is' : `${streets.length} are`} left.` : 'None is left.'}`, {}, { good: served }, { dead, box })
        }
        yield draw('end', boxes.length ? `Every street has salt. The boxes stand at ${said(boxes)}, so the answer is ${boxes.length}.` : 'The answer is 0.')
        return boxes.length
      },
      code: {
        python: `
def fewest_boxes(up):
    streets = list(range(1, len(up)))       #@ begin
    boxes = 0
    while streets:
        ends = [0] * len(up)
        for i in streets:
            ends[i] += 1                      #@ count
            ends[up[i]] += 1                #@ count
        for i in streets:
            if ends[i] == 1 or ends[up[i]] == 1:   #@ find
                box = up[i] if ends[i] == 1 else i   #@ box
                break
        boxes += 1
        streets = [i for i in streets if i != box and up[i] != box]   #@ strike
    return boxes                              #@ end
`,
        js: `
function fewestBoxes(up) {
  let streets = up.map((_, i) => i).slice(1), boxes = 0;   //@ begin
  while (streets.length) {
    const ends = Array(up.length).fill(0);
    for (const i of streets) {
      ends[i]++;                              //@ count
      ends[up[i]]++;                        //@ count
    }
    const i = streets.find((s) => ends[s] === 1 || ends[up[s]] === 1);   //@ find
    const box = ends[i] === 1 ? up[i] : i;  //@ box
    boxes++;
    streets = streets.filter((s) => s !== box && up[s] !== box);   //@ strike
  }
  return boxes;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestBoxes(int[] up) {
    List<Integer> streets = new ArrayList<>();      //@ begin
    for (int i = 1; i < up.length; i++) streets.add(i);
    int boxes = 0;
    while (!streets.isEmpty()) {
      int[] ends = new int[up.length];
      for (int i : streets) {
        ends[i]++;                                  //@ count
        ends[up[i]]++;                            //@ count
      }
      int box = 0;
      for (int i : streets) {
        if (ends[i] != 1 && ends[up[i]] != 1) continue;   //@ find
        box = ends[i] == 1 ? up[i] : i;           //@ box
        break;
      }
      boxes++;
      List<Integer> left = new ArrayList<>();
      for (int i : streets) if (i != box && up[i] != box) left.add(i);   //@ strike
      streets = left;
    }
    return boxes;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestBoxes(const vector<int>& up) {
  vector<int> streets;                              //@ begin
  for (size_t i = 1; i < up.size(); i++) streets.push_back(i);
  int boxes = 0;
  while (!streets.empty()) {
    vector<int> ends(up.size());
    for (int i : streets) {
      ends[i]++;                                    //@ count
      ends[up[i]]++;                              //@ count
    }
    int box = 0;
    for (int i : streets) {
      if (ends[i] != 1 && ends[up[i]] != 1) continue;   //@ find
      box = ends[i] == 1 ? up[i] : i;             //@ box
      break;
    }
    boxes++;
    vector<int> left;
    for (int i : streets) if (i != box && up[i] != box) left.push_back(i);   //@ strike
    streets = left;
  }
  return boxes;                                     //@ end
}
`,
      },
    },
    {
      id: 'from-the-last-crossing-back',
      name: 'Go from the last crossing back to the first',
      time: 'O(n)', space: 'O(n)',
      cost: 'One look at every street. For each crossing it is noted whether a box stands there, nothing else.',
      idea: [
        'The crossing with the largest number is a dead end, because every street leads up to a smaller number, so none can come from below. The search can be left out: go through the crossings from the last to the first.',
        'At crossing `i` look at the street up to `up[i]`. If a box stands at one of the two ends, go on. If not, put one at `up[i]`, the upper end.',
      ],
      right: 'When we come to crossing `i`, all streets from further down have salt already. So `i` is a dead end as far as open streets go, and the box belongs to the other end. And no box is wasted: the streets for which one was placed have no crossing in common. Each of them would need a box of its own in any solution, so fewer are not possible.',
      use: 'The one to write. If the crossings are not numbered this way, walk through the village once from any crossing and use the order of this walk backwards.',
      views: { tree: { type: 'tree', label: 'green: a box, orange: the street in question' }, streets: LIST },
      *steps({ up }) {
        const { tree, streets } = village(up), n = up.length, box = Array(n).fill(false), called = []
        const boxes = () => range(0, n).filter((v) => box[v]), done = (i) => streets.filter((s) => s > i)
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars: { boxes: boxes().length, ...vars }, tree: tree({ ...tone, good: boxes() }), streets: listed(up, marks) })
        yield draw('begin', n === 1 ? 'There is no street, so no box is needed.' : `Crossing ${n - 1} has the largest number, so no street comes up to it from below. Begin there and go back number by number.`, n === 1 ? {} : { now: [n - 1] })
        for (let i = n - 1; i > 0; i--) {
          const p = up[i], has = [i, p].filter((v) => box[v])
          if (has.length) { yield draw('has', `Street ${street(up, i)}: there is a box at ${said(has)} already. Go on.`, { now: [i, p] }, { kept: done(i), now: [i] }, { i }); continue }
          box[p] = true; called.push(i)
          yield draw('box', `Street ${street(up, i)}: no box at either end. All streets below ${i} have salt, so only this one is left there. Put the box at ${p}, where it may serve others too.`, { now: [i] }, { kept: done(i), now: [i] }, { i })
        }
        yield draw('end', called.length > 1 ? `Boxes were called for by ${said(called.map((i) => street(up, i)))}. These streets share no crossing, so each needs its own. Fewer than ${called.length} is not possible.` : called.length ? 'One box is enough for all streets.' : 'The answer is 0.', {}, { good: called })
        return boxes().length
      },
      code: {
        python: `
def fewest_boxes(up):
    box = [False] * len(up)                 #@ begin
    boxes = 0
    for i in range(len(up) - 1, 0, -1):
        if box[i] or box[up[i]]:
            continue                          #@ has
        box[up[i]] = True                   #@ box
        boxes += 1                            #@ box
    return boxes                              #@ end
`,
        js: `
function fewestBoxes(up) {
  const box = Array(up.length).fill(false);   //@ begin
  let boxes = 0;
  for (let i = up.length - 1; i > 0; i--) {
    if (box[i] || box[up[i]]) continue;     //@ has
    box[up[i]] = true;                      //@ box
    boxes++;                                  //@ box
  }
  return boxes;                               //@ end
}
`,
        java: `
class Solution {
  static int fewestBoxes(int[] up) {
    boolean[] box = new boolean[up.length];       //@ begin
    int boxes = 0;
    for (int i = up.length - 1; i > 0; i--) {
      if (box[i] || box[up[i]]) continue;         //@ has
      box[up[i]] = true;                          //@ box
      boxes++;                                      //@ box
    }
    return boxes;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestBoxes(const vector<int>& up) {
  vector<bool> box(up.size());                    //@ begin
  int boxes = 0;
  for (int i = (int)up.size() - 1; i > 0; i--) {
    if (box[i] || box[up[i]]) continue;           //@ has
    box[up[i]] = true;                            //@ box
    boxes++;                                        //@ box
  }
  return boxes;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts a box at every crossing of every second level',
      js: `
function fewestBoxes(up) {
  const level = [0], count = [1, 0];
  for (let i = 1; i < up.length; i++) { level[i] = 1 - level[up[i]]; count[level[i]]++; }
  return Math.min(count[0], count[1]);
}
`,
    },
    {
      name: 'Always takes the crossing with the most open streets',
      js: `
function fewestBoxes(up) {
  let streets = up.map((_, i) => i).slice(1), boxes = 0;
  while (streets.length) {
    const ends = Array(up.length).fill(0);
    for (const i of streets) { ends[i]++; ends[up[i]]++; }
    const box = ends.indexOf(Math.max(...ends));
    streets = streets.filter((i) => i !== box && up[i] !== box);
    boxes++;
  }
  return boxes;
}
`,
    },
    {
      name: 'Puts a box wherever a street comes up from below',
      js: `
function fewestBoxes(up) {
  return new Set(up.slice(1)).size;
}
`,
    },
    {
      name: 'Puts the box at the dead end and not at the other end',
      js: `
function fewestBoxes(up) {
  const box = Array(up.length).fill(false);
  let boxes = 0;
  for (let i = up.length - 1; i > 0; i--) {
    if (box[i] || box[up[i]]) continue;
    box[i] = true;
    boxes++;
  }
  return boxes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking every second level', text: 'It serves every street, and in a single row it is even the best. But different arms of the village may want different levels. Each dead end decides for itself.', wrong: 'Puts a box at every crossing of every second level', shows: { up: [-1, 0, 0, 0, 1, 1] } },
    { title: 'Beginning at the busiest crossing', text: 'A crossing with many streets looks like a good place, but the streets behind it need their boxes anyway, and those boxes may serve the busy one’s streets too. Begin at the dead ends, there nothing has to be guessed.', wrong: 'Always takes the crossing with the most open streets', shows: { up: [-1, 0, 0, 0, 1, 2, 3] } },
    { title: 'Not looking whether there is salt already', text: 'A crossing with streets from below does not need a box if all those streets have one at their lower end. Look at both ends before you place anything.', wrong: 'Puts a box wherever a street comes up from below', shows: { up: [-1, 0, 1, 2] } },
    { title: 'Placing the box at the wrong end', text: 'At a dead end the box serves one street only. At the other end it serves the same street and all others that end there.', wrong: 'Puts the box at the dead end and not at the other end', shows: { up: [-1, 0, 0] } },
  ],
  questions: [
    { q: 'What is a vertex cover?', a: 'A choice of points of a network that touches every line at one end at least. The boxes are such a choice for the streets. In a tree the smallest one is found with one walk. For networks with rounds nobody knows a method that is quick in every case.' },
    { q: 'Is it the same as posting guards who watch every node?', a: 'No. Here every line has to be touched, there every node has to be chosen or have a chosen neighbour. In a row of ten crossings it takes five boxes to touch all nine streets, but four guards see all ten crossings.' },
    { q: 'How is it linked to choosing nodes that are not neighbours?', a: 'The crossings without a box are never joined by a street, or that street would have no salt. So the fewest boxes and the largest group without neighbours together make up all crossings. In the first sample that is 3 and 6 out of 9.' },
    { q: 'What if a box costs more at some crossings than at others?', a: 'Then the exchange at the dead end no longer works, since the inner end may be too expensive. Note two sums for each crossing with everything below it: the cheapest with a box there and the cheapest without. Add them up from the last crossing to the first.' },
    { q: 'Is there always only one best choice?', a: 'No. For a single street both ends are equally good. The number is the same for all best choices, and that is why only the number is asked for.' },
  ],
  related: ['fewest-guards-for-a-tree', 'largest-sum-without-neighbours-in-a-tree', 'size-of-every-subtree'],
}
