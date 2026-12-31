const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (k) => (k === 1 ? 'word' : 'words')
// The children on a circle, child 1 at the top. `next` has the arrows of those who are still in it.
function circle(n, next, out) {
  const pos = from(0, n).map((i) => { const turn = 2 * Math.PI * (i / n - 0.25); return n < 2 ? [0, 0] : [Math.cos(turn), Math.sin(turn)] })
  return { nodes: from(1, n + 1), pos, edges: from(1, n + 1).filter((c) => !out.includes(c) && next[c] !== c).map((c) => [c - 1, next[c] - 1]) }
}
const at = (children) => children.map((c) => c - 1)

export default {
  rank: 731,
  title: 'The last one in the counting ring',
  known: ['Josephus problem'],
  also: ['find the winner of the circular game', 'last person standing in a circle', 'counting out game'],
  level: 'medium',
  tags: ['linked list', 'simulation', 'remainders'],
  topics: ['linked-lists', 'queues'],
  about: 'Children stand in a ring, and every k-th one leaves. Find out who stays to the end, without playing the whole game.',

  task: [
    'Children stand in a ring and count out who has to go. Their numbers are 1 to `n`, and the rhyme has `k` words. Child 1 gets the first word, child 2 the next, and so on around the ring.',
    'Whoever gets the last word leaves the ring. The rhyme begins again with the next child. This goes on until one child is left. Return the number of this child.',
  ],
  call: {
    name: 'lastChild',
    takes: {
      n: { type: 'int', label: 'Children', min: 1, max: 100000, most: 9 },
      k: { type: 'int', label: 'Words of the rhyme', min: 1, max: 1000000000, most: 99 },
    },
    gives: 'int',
  },
  examples: [
    { in: { n: 6, k: 4 }, out: 5, why: 'The children leave in this order: 4, 2, 1, 3, 6. Child 5 is left.' },
    { in: { n: 7, k: 3 }, out: 4, why: 'Every third one leaves: 3, 6, 2, 7, 5, 1.' },
    { in: { n: 4, k: 1 }, out: 4, why: 'With one word the child who begins leaves at once: 1, 2, 3.' },
    { in: { n: 1, k: 8 }, out: 1, why: 'Child 1 is alone from the beginning.' },
  ],
  limits: [
    { is: '1 to 100,000 children', so: 'Walking half a round for each child who leaves takes up to 2.5 billion steps.' },
    { is: 'A rhyme of 1 to 1,000,000,000 words', so: 'Saying every word is out of the question. Full rounds have to be skipped.' },
  ],
  hints: [
    'Three children are left and the rhyme has 4 words. Which shorter rhyme would end at the same child?',
    'You only want the last child, not the order. Do you have to know who stands at the other places?',
    'After one child has left, it is the same game with one child fewer, only the places have moved. Suppose you know where the last one stands in the smaller ring. Where does it stand in the larger one?',
  ],
  asks: {
    views: { ring: { type: 'graph', directed: true, label: 'the children in a ring' } },
    *steps({ n }) {
      const next = [0, ...from(2, n + 1), 1], out = []
      const draw = (say, begins, tone = {}) => ({ say, ring: { ...circle(n, next, out), notes: from(1, n + 1).map((c) => (c === begins ? 'begins' : undefined)), tone: { gone: at(out), ...tone } } })
      const leave = (c) => { let b = c; while (next[b] !== c) b = next[b]; next[b] = next[c]; out.push(c) }
      yield draw('Six children stand in a ring. The rhyme has 4 words, and child 1 gets the first one.', 1, { now: [0] })
      yield draw('The words go to 1, 2, 3 and 4. Child 4 gets the last one and has to go.', 1, { pair: [0, 1, 2], bad: [3] })
      leave(4)
      yield draw('The ring closes. The rhyme begins again with child 5, the next one.', 5, { now: [4] })
      yield draw('The words go to 5, 6, 1 and 2. So child 2 has to go.', 5, { pair: [4, 5, 0], bad: [1] })
      leave(2)
      yield draw('Then it begins with child 3: the words go to 3, 5, 6 and 1. Child 1 has to go.', 3, { pair: [2, 4, 5], bad: [0] })
      for (const c of [1, 3, 6]) leave(c)
      yield draw('After that 3 and 6 leave. Child 5 is the last one, so the answer is 5.', 0, { good: [4] })
    },
  },
  cases: [
    { name: 'Two children, an even rhyme', in: { n: 2, k: 2 } },
    { name: 'Two children, an odd rhyme', in: { n: 2, k: 3 } },
    { name: 'As many words as children', in: { n: 5, k: 5 } },
    { name: 'One word more than children', in: { n: 7, k: 8 } },
    { name: 'Eight children, two words', in: { n: 8, k: 2 } },
    { name: '41 children, three words', in: { n: 41, k: 3 } },
    { name: 'The longest rhyme', in: { n: 9, k: 1000000000 } },
    { name: '1,000 children, seven words', in: { n: 1000, k: 7 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => ({ n, k: n > 9 ? r.int(1, 1000000000) : r.int(1, 12) }),
  worst: (n) => ({ n, k: 999999937 }),

  approaches: [
    {
      id: 'ring',
      name: 'Play the game on a ring',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n − 1 children leave, and for each of them the walk goes up to once around those who are left.',
      idea: [
        'Build the ring: `next[c]` is the child who stands behind child c, and the last one leads back to child 1.',
        'Stand on the child before the one who begins. Go on until the next one is the child with the last word. Let the arrow skip this child. The next rhyme begins right behind.',
        'A full round changes nothing. With `left` children in the ring, `(k - 1) % left` steps are enough, however long the rhyme is.',
      ],
      right: 'The arrows always lead around exactly the children who are still in the game, in their order. After `left` steps you are where you began, so only the remainder decides who gets the last word. Each round takes out this child, as the task says, until one is left.',
      use: 'When you want to see the game, or need the order in which the children leave. In a ring somebody can go without all others moving up.',
      views: { ring: { type: 'graph', directed: true, label: 'the children in a ring' } },
      *steps({ n, k }) {
        const next = [0, ...from(2, n + 1), 1], out = []
        let before = n
        const draw = (mark, say, tone = {}, notes = {}, vars = {}) => ({ at: mark, say, vars, ring: { ...circle(n, next, out), notes: from(1, n + 1).map((c) => notes[c]), tone: { gone: at(out), ...tone } } })
        yield draw('ring', n === 1 ? 'There is only one child in the ring.' : `Close the ring of ${n} children. Stand on child ${n}, right before the one who begins.`, { now: [n - 1] }, { [n]: 'before' }, { k })
        for (let left = n; left > 1; left--) {
          const steps = (k - 1) % left, begins = next[before], said = []
          for (let s = 0; s < steps; s++) { before = next[before]; said.push(before) }
          const gone = next[before]
          yield draw('count', k <= left ? `The rhyme begins with child ${begins}. ${k === 1 ? 'Its only word' : `Of its ${k} words the last one`} goes to child ${gone}.` : `Only ${left} are left, so ${k} words end where ${steps + 1} ${words(steps + 1)} would end. From child ${begins} on that is child ${gone}.`, { pair: at(said), bad: [gone - 1] }, { [before]: 'before' }, { left, steps })
          next[before] = next[gone]
          out.push(gone)
          yield draw('out', left === 2 ? `Child ${gone} leaves the ring. Child ${before} leads to itself now.` : `Child ${gone} leaves the ring: ${before} leads to ${next[before]} now, and ${next[before]} begins.`, { now: [before - 1] }, { [before]: 'before' }, { left: left - 1 })
        }
        yield draw('end', `Child ${before} is the last one in the ring.`, { good: [before - 1] })
        return before
      },
      code: {
        python: `
def last_child(n, k):
    next = list(range(1, n + 2))            #@ ring
    next[n] = 1                             #@ ring
    before = n                              #@ ring
    for left in range(n, 1, -1):
        for _ in range((k - 1) % left):     #@ count
            before = next[before]
        next[before] = next[next[before]]   #@ out
    return before                           #@ end
`,
        js: `
function lastChild(n, k) {
  const next = Array.from({ length: n + 1 }, (_, c) => c + 1);  //@ ring
  next[n] = 1;                                                  //@ ring
  let before = n;                                               //@ ring
  for (let left = n; left > 1; left--) {
    for (let steps = (k - 1) % left; steps > 0; steps--)        //@ count
      before = next[before];
    next[before] = next[next[before]];                          //@ out
  }
  return before;                                                //@ end
}
`,
        java: `
class Solution {
  static int lastChild(int n, int k) {
    int[] next = new int[n + 1];
    for (int c = 1; c < n; c++) next[c] = c + 1;              //@ ring
    next[n] = 1;                                              //@ ring
    int before = n;                                           //@ ring
    for (int left = n; left > 1; left--) {
      for (int steps = (k - 1) % left; steps > 0; steps--)    //@ count
        before = next[before];
      next[before] = next[next[before]];                      //@ out
    }
    return before;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int lastChild(int n, int k) {
  vector<int> next(n + 1);
  for (int c = 1; c < n; c++) next[c] = c + 1;                //@ ring
  next[n] = 1;                                                //@ ring
  int before = n;                                             //@ ring
  for (int left = n; left > 1; left--) {
    for (int steps = (k - 1) % left; steps > 0; steps--)      //@ count
      before = next[before];
    next[before] = next[next[before]];                        //@ out
  }
  return before;                                              //@ end
}
`,
      },
    },
    {
      id: 'row',
      name: 'Jump to the place in a row',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Finding the child is one calculation. But when it leaves, all behind it move up by one place, up to n of them.',
      idea: [
        'Put the children into an array and think of its end as joined to its beginning. `place` says where the next rhyme begins.',
        'The last word falls k − 1 places further on. Beyond the end it goes on at the front: divide place + k − 1 by the number of children who are left, and take the remainder.',
        'Take this child out. The others move up, so the next child now stands at the same `place`, and the rhyme begins there.',
      ],
      right: 'The row always holds the children who are left, in the order of the ring. A step from the last place to the first one is a step in the ring, so the remainder finds the right child. After it was taken out, its place belongs to the one behind it, and if it was the last in the row, the next remainder leads to the front.',
      use: 'A good answer for up to some ten thousand children. Moving numbers up inside an array is fast, so with a long rhyme it beats the ring, although both are O(n²). With a rhyme of few words the ring is faster.',
      views: { row: { type: 'row', label: 'the children who are left' } },
      *steps({ n, k }) {
        const row = from(1, n + 1)
        let place = 0
        yield { at: 'row', say: n === 1 ? 'There is only one child in the row.' : `Write the ${n} children in a row. The rhyme begins at place 0.`, vars: { place, k }, row: { cells: row, at: { place } } }
        while (row.length > 1) {
          const begin = place, left = row.length
          place = (begin + k - 1) % left
          yield { at: 'jump', say: `${begin === left ? `Place ${begin} is behind the end, the same as place 0. ` : ''}(${begin} + ${k} − 1) % ${left} = ${place}. The last word goes to child ${row[place]}.`, vars: { place }, row: { cells: row, at: { place }, tone: { bad: [place] } } }
          const [gone] = row.splice(place, 1)
          yield { at: 'out', say: place < row.length ? `Child ${gone} is out, and those behind it move up. Child ${row[place]} stands at place ${place} now and begins.` : `Child ${gone} was the last in the row. Nobody has to move, and child ${row[0]} at the front begins.`, vars: { place }, row: { cells: row, at: place < row.length ? { place } : {}, tone: { now: [place % row.length] } } }
        }
        yield { at: 'end', say: `Only child ${row[0]} is left in the row.`, vars: {}, row: { cells: row, tone: { good: [0] } } }
        return row[0]
      },
      code: {
        python: `
def last_child(n, k):
    row = list(range(1, n + 1))               #@ row
    place = 0                                 #@ row
    while len(row) > 1:
        place = (place + k - 1) % len(row)    #@ jump
        row.pop(place)                        #@ out
    return row[0]                             #@ end
`,
        js: `
function lastChild(n, k) {
  const row = Array.from({ length: n }, (_, i) => i + 1);  //@ row
  let place = 0;                                           //@ row
  while (row.length > 1) {
    place = (place + k - 1) % row.length;                  //@ jump
    row.splice(place, 1);                                  //@ out
  }
  return row[0];                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastChild(int n, int k) {
    List<Integer> row = new ArrayList<>();
    for (int c = 1; c <= n; c++) row.add(c);               //@ row
    int place = 0;                                         //@ row
    while (row.size() > 1) {
      place = (place + k - 1) % row.size();                //@ jump
      row.remove(place);                                   //@ out
    }
    return row.get(0);                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int lastChild(int n, int k) {
  vector<int> row;
  for (int c = 1; c <= n; c++) row.push_back(c);           //@ row
  int place = 0;                                           //@ row
  while (row.size() > 1) {
    place = (place + k - 1) % (int)row.size();             //@ jump
    row.erase(row.begin() + place);                        //@ out
  }
  return row[0];                                           //@ end
}
`,
      },
    },
    {
      id: 'place',
      name: 'Follow only the place of the last one',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one remainder for each size of the ring from 2 to n. No child is stored at all.',
      idea: [
        'Forget the numbers of the children. Count places from the child who begins: 0, 1, 2 and so on. Where does the last one stand?',
        'In a ring of m the child at place (k − 1) % m leaves. The one behind it begins, so place k % m turns into place 0 of the smaller ring, the place after it into 1, and so on. Whoever has place p there had place (p + k) % m before.',
        'In a ring of one child the last one has place 0. From there go back to 2 children, 3 children, up to n, and work out the place each time.',
      ],
      right: 'After one child has left, the rest play the same game with one child fewer, so the same child is the last one in both. Only its place is counted from another start, k places further on. If the place is right for m − 1 children, (place + k) % m is right for m. For one child it is right, so it is right for all sizes.',
      use: 'When only the last one is asked for. The order in which the others leave cannot be read from it.',
      views: { rounds: { type: 'grid', label: 'one row for each ring, by place' } },
      *steps({ n, k }) {
        // Row r is the ring of n - r children, each one read from the child who begins.
        const rows = [from(1, n + 1)]
        while (rows.at(-1).length > 1) { const row = rows.at(-1), out = (k - 1) % row.length; rows.push([...row.slice(out + 1), ...row.slice(0, out)]) }
        const outs = rows.slice(0, -1).map((row, r) => [r, (k - 1) % row.length]), known = []
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, rounds: { rows, top: from(0, n), left: rows.map((row) => row.length), tone: { bad: outs, kept: known.slice(), ...tone }, arrows } })
        let place = 0
        if (n > 1) yield draw([], 'Each row is one ring, read from the child who begins. The red one leaves and is missing in the row below.', { k })
        yield draw('one', `The code knows only places, no children. ${n > 1 ? 'Go from the bottom up: in' : 'In'} a ring of 1 the last one has place 0.`, { place }, { good: [[n - 1, 0]] })
        for (let m = 2; m <= n; m++) {
          const old = place
          known.push([n - m + 1, old])
          place = (place + k) % m
          yield draw(['size', 'back'], `One row up, in a ring of ${m}, each child stands ${k} ${k === 1 ? 'place' : 'places'} further on: (${old} + ${k}) % ${m} = ${place}.`, { m, place }, { good: [[n - m, place]] }, [[[n - m + 1, old], [n - m, place]]])
        }
        yield draw('end', `In the ring of ${n} the last one has place ${place}. The children count from 1, so it is child ${place + 1}.`, { place }, { good: [[0, place]] })
        return place + 1
      },
      code: {
        python: `
def last_child(n, k):
    place = 0                    #@ one
    for m in range(2, n + 1):    #@ size
        place = (place + k) % m  #@ back
    return place + 1             #@ end
`,
        js: `
function lastChild(n, k) {
  let place = 0;                 //@ one
  for (let m = 2; m <= n; m++)   //@ size
    place = (place + k) % m;     //@ back
  return place + 1;              //@ end
}
`,
        java: `
class Solution {
  static int lastChild(int n, int k) {
    int place = 0;                 //@ one
    for (int m = 2; m <= n; m++)   //@ size
      place = (place + k) % m;     //@ back
    return place + 1;              //@ end
  }
}
`,
        cpp: `
int lastChild(int n, int k) {
  int place = 0;                 //@ one
  for (int m = 2; m <= n; m++)   //@ size
    place = (place + k) % m;     //@ back
  return place + 1;              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins again with child 1 after each rhyme',
      js: `
function lastChild(n, k) {
  const row = Array.from({ length: n }, (_, i) => i + 1);
  while (row.length > 1) row.splice((k - 1) % row.length, 1);
  return row[0];
}
`,
    },
    {
      name: 'Skips the child behind the one who left',
      js: `
function lastChild(n, k) {
  const row = Array.from({ length: n }, (_, i) => i + 1);
  let place = (k - 1) % n;
  while (row.length > 1) {
    row.splice(place, 1);
    place = (place + k) % row.length;
  }
  return row[0];
}
`,
    },
    {
      name: 'Takes the remainder by n in every round',
      js: `
function lastChild(n, k) {
  let place = 0;
  for (let m = 2; m <= n; m++) place = (place + k) % n;
  return place + 1;
}
`,
    },
    {
      name: 'Knows only the rhyme with two words',
      js: `
function lastChild(n, k) {
  let power = 1;
  while (power * 2 <= n) power *= 2;
  return 2 * (n - power) + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Always starting with child 1', text: 'The rhyme goes on behind the child who has just left. Whoever begins at the front again plays another game, and other children stay.', wrong: 'Begins again with child 1 after each rhyme', shows: { n: 3, k: 2 } },
    { title: 'Counting the gap as a child', text: 'In a row the next child moves up into the place that became free. So it already stands at `place`, and it gets the first word. From there it is k − 1 places to the last word, not k.', wrong: 'Skips the child behind the one who left', shows: { n: 4, k: 2 } },
    { title: 'The wrong size in the remainder', text: 'The ring gets smaller with every round, and a full round gets shorter too. In each calculation the remainder belongs to the size of the ring at that moment, not to the size at the beginning.', wrong: 'Takes the remainder by n in every round', shows: { n: 5, k: 3 } },
    { title: 'A formula for one rhyme only', text: 'For k = 2 there is a neat formula with powers of two, and it is quoted often. For every other k it is wrong.', wrong: 'Knows only the rhyme with two words', shows: { n: 6, k: 3 } },
  ],
  questions: [
    { q: 'Why does the calculation begin with one child, at the end of the game?', a: 'Because there you know the answer without any thought: the only child stands at place 0. From each size you get the next larger one with a single step, and the last size is the ring you were asked about.' },
    { q: 'How does the formula for k = 2 work?', a: 'Take the largest power of two that is not above n, and let r be what is left over. The last one is child 2r + 1. With 5 children that is 4 and r = 1, so child 3. If n is a power of two, child 1 always stays.' },
    { q: 'What if I need the order in which all of them leave?', a: 'Then every child has to be found while the game goes on. The ring and the row do that. A tree that counts who is left finds each place in about log n steps, so all of them in O(n log n).' },
    { q: 'What does this have to do with recursion?', a: 'The answer for n is written with the answer for n − 1, so it is a recursion: f(n) = (f(n − 1) + k) % n. The loop works it out from the small end, and so no call waits for another one.' },
  ],
  related: ['turn-a-linked-list-by-k', 'where-does-the-circle-begin', 'insert-into-a-sorted-ring'],
}
