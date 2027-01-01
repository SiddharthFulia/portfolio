const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// Which birds hang on each one, and everything that hangs on it in any depth
function crowd(above) {
  const below = above.map(() => [])
  above.forEach((p, i) => { if (i) below[p].push(i) })
  const branch = (v) => [v, ...below[v].flatMap(branch)]
  return { below, branch }
}
const TONE = ['', 'now', 'pair', 'good', 'kept']
const show = (above) => { const { below } = crowd(above), cells = range(0, above.length); return (colours, tone) => ({ cells, kids: below, root: 0, notes: [...colours], tone: tone ?? dyed(colours) }) }
// Small colours have a tone of their own in the picture
const dyed = (colours) => { const tone = {}; colours.forEach((c, i) => { if (TONE[c]) (tone[TONE[c]] ??= []).push(i) }); return tone }
const hanging = (n, on, colour) => ({ above: range(0, n).map((i) => (i ? on(i) : -1)), wish: range(0, n).map(colour) })

export default {
  rank: 14005,
  title: 'Fewest strokes to colour a tree',
  also: ['colour a tree by subtree painting', 'minimum subtree paint operations', 'count nodes that differ from their parent'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'greedy', 'counting'],
  topics: ['trees'],
  about: 'Dye runs down through a mobile of paper birds and colours everything below. How many strokes does the wished pattern need?',

  task: [
    'A mobile of white paper birds hangs from the ceiling. `above[i]` is the bird on whose thread bird `i` hangs. Bird 0 is the top one, there stands -1, and every other bird hangs on one with a smaller number.',
    'With one stroke you put dye on any bird. The dye runs down all threads, so this bird and everything that hangs below it in any depth get the new colour. It covers whatever was there before.',
    '`wish[i]` is the colour that bird `i` should have in the end. The colours are numbers from 1 on, and 0 is white. There is white dye too. Return the smallest number of strokes that makes the whole mobile look as wished.',
  ],
  call: {
    name: 'fewestStrokes',
    takes: {
      above: { type: 'int[]', label: 'Bird i hangs on', min: -1, max: 99998, least: 1, upTo: 100000, most: 9 },
      wish: { type: 'int[]', label: 'Wished colour', min: 0, max: 1000, least: 1, upTo: 100000, most: 9 },
    },
    gives: 'int',
    valid({ above, wish }) {
      if (above.length !== wish.length) return 'Both rows need the same length, one entry for each bird.'
      if (above[0] !== -1) return 'Bird 0 hangs on the ceiling, so `above` has to begin with -1.'
      const i = above.findIndex((p, v) => v && (p < 0 || p >= v))
      if (i > 0) return `Bird ${i} has to hang on one of the birds 0 to ${i - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { above: [-1, 0, 0, 1, 1, 2, 2, 4], wish: [1, 1, 3, 1, 2, 3, 0, 1] }, out: 5, why: 'Bird 0 first: everything is 1. Then bird 2 in colour 3, bird 4 in colour 2, bird 6 in white and bird 7 in colour 1. The strokes on 6 and 7 cover what ran down from above.' },
    { in: { above: [-1, 0, 1], wish: [0, 0, 5] }, out: 1, why: 'The two upper birds may stay white. One stroke on the lowest is enough.' },
    { in: { above: [-1, 0, 0, 0], wish: [7, 4, 4, 4] }, out: 4, why: 'Three birds want the same colour, but none of them hangs below another. Each one needs its own stroke.' },
  ],
  limits: [
    { is: '1 to 100,000 birds', so: 'To paint each branch bird by bird can take 5 billion steps when all hang on one long thread.' },
    { is: '`wish[i]` from 0 to 1,000', so: 'Every bird can be wished in white. Then nothing has to be done at all.' },
  ],
  hints: [
    'In which order would you work? If you colour a low bird first, what does a later stroke further up do to it?',
    'Suppose everything above a bird is finished, and nobody has touched this one. Which colour does it have at that moment?',
    'So a bird needs a stroke of its own exactly if its wish differs from one other number. Which one? And what is that number for bird 0?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'below each bird: its colour' } },
    *steps({ above, wish }) {
      const tree = show(above), { branch } = crowd(above), now = above.map(() => 0)
      const dye = (v, c) => { for (const w of branch(v)) now[w] = c }
      yield { say: 'This is the wish: a colour for each of the eight birds. The number below a bird says which one.', tree: tree(wish) }
      yield { say: 'And so it begins: everything is white, colour 0.', tree: tree(now) }
      dye(0, 1)
      yield { say: 'A stroke in colour 1 on bird 0. The dye runs down to all others.', tree: tree(now) }
      dye(2, 3)
      yield { say: 'Colour 3 on bird 2. Birds 5 and 6 below it change as well.', tree: tree(now) }
      dye(4, 2); dye(6, 0); dye(7, 1)
      yield { say: 'Bird 4 in colour 2, bird 6 in white, bird 7 in colour 1. Now all birds look as wished.', tree: tree(now) }
      yield { say: 'These were 5 strokes, and fewer do not do it. Return this number.', tree: tree(now) }
    },
  },
  hidden: [
    { name: 'One bird that stays white', in: { above: [-1], wish: [0] }, breaks: 'Counting a first stroke in any case. The bird is white already, so the answer is 0.', catches: ['Always dyes the top bird'] },
    { name: 'One bird with a colour', in: { above: [-1], wish: [3] }, breaks: 'Comparing only birds that hang on another one. Nobody is above bird 0, and it still needs its stroke.', catches: ['Forgets the top bird'] },
    { name: 'Two colours by turns', in: { above: [-1, 0, 1, 2], wish: [1, 2, 1, 2] }, breaks: 'Counting the colours. There are two, but each bird differs from the one above, so four strokes are needed.', catches: ['Counts the colours'] },
    { name: 'The same colour far apart', in: { above: [-1, 0, 0, 1, 2], wish: [0, 6, 0, 6, 6] }, breaks: 'One stroke for each colour. Birds 1 and 4 both begin a patch of colour 6, and neither hangs below the other.', catches: ['Counts the colours', 'Counts all birds that are not white'] },
    { name: 'White below a colour', in: { above: [-1, 0, 1], wish: [2, 0, 0] }, breaks: 'Thinking that white needs no stroke. The dye from bird 0 has run over the others, so bird 1 has to be dyed white again.', catches: ['Counts all birds that are not white', 'White needs no stroke'] },
    { name: 'Neighbours in the list', in: { above: [-1, 0, 0, 1, 2], wish: [1, 1, 4, 1, 4] }, breaks: 'Comparing each bird with the one before it in the list. Bird 3 stands after bird 2, but it hangs on bird 1.', catches: ['Compares with the bird before it in the list'] },
    { name: 'Everything white', in: { above: [-1, 0, 0, 1], wish: [0, 0, 0, 0] }, breaks: 'A count that begins at 1. Nothing has to be done here.', catches: ['Always dyes the top bird'] },
    { name: 'Largest size, two colours by turns', size: 100000, make: (r, n) => hanging(n, (i) => i - 1, (i) => 1 + (i % 2)), want: ({ above: { length: n } }) => n, breaks: 'Dyeing each branch bird by bird: 100,000 strokes, with 50,000 birds each on average. A recursion would go 100,000 birds deep.', catches: ['dye-from-the-top', 'Counts the colours'] },
    { name: 'Largest size, patches on a long thread', size: 100000, make: (r, n) => hanging(n, (i) => Math.max(0, i - 1 - (i % 7 ? 0 : 1)), (i) => Math.floor(i / 3) % 5), breaks: 'Long branches again. Patches of three birds follow each other down the thread, with side birds in between.', catches: ['dye-from-the-top'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const above = [-1], wish = [r.int(0, 1000)]; for (let i = 1; i < n; i++) { above.push(r.int(0, i - 1)); wish.push(r.chance(0.5) ? wish[above[i]] : r.int(0, 1000)) } return { above, wish } }, breaks: 'A wide tree in many colours, where about half of the birds look like the one above.', catches: ['Compares with the bird before it in the list', 'Counts all birds that are not white'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), top = r.int(1, 3), above = [-1], wish = [r.int(0, top)], like = r.int(0, 2) / 3
    for (let i = 1; i < n; i++) { above.push(r.int(near ? Math.max(0, i - 3) : 0, i - 1)); wish.push(r.chance(like) ? wish[above[i]] : r.int(0, top)) }
    return { above, wish }
  },
  worst: (n) => hanging(n, (i) => i - 1, (i) => 1 + (i % 2)),

  approaches: [
    {
      id: 'dye-from-the-top',
      name: 'Really dye, from the top down',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each stroke goes over its whole branch. On one thread of 100,000 birds that change their colour every time, this makes 5 billion birds to dye.',
      idea: [
        'Do it as you would with a brush. A stroke high up spoils what is finished below. So begin at the top: whatever you touch there cannot be spoiled any more, because nothing above it comes later.',
        'Look at each bird in the order of the numbers, which is from the top down. If it has its wished colour already, go on. If not, dye it, and with it everything that hangs below.',
      ],
      right: 'When a bird has its turn, everything above it is finished. Only a stroke on this bird or above it can change its colour, and those above are not to be touched again. So if the colour is wrong, the stroke here is necessary. No stroke is made without need, and in the end each bird is right.',
      use: 'When you also need to see the colours in between. For the number alone it does far too much.',
      views: { tree: { type: 'tree', label: 'below each bird: its colour now' }, wish: { type: 'row', label: 'wish' } },
      *steps({ above, wish }) {
        const tree = show(above), { below, branch } = crowd(above), now = above.map(() => 0)
        let strokes = 0
        yield { at: 'begin', say: 'All birds are white. Go through them from the top down and compare each one with its wish.', vars: { strokes }, tree: tree(now), wish: { cells: wish } }
        for (let v = 0; v < wish.length; v++) {
          if (now[v] === wish[v]) { yield { at: 'same', say: `Bird ${v} has colour ${now[v]} already, as wished.`, vars: { bird: v, strokes }, tree: tree(now), wish: { cells: wish, tone: { kept: [v] } } }; continue }
          strokes++
          const was = now[v], all = branch(v)
          for (const w of all) now[w] = wish[v]
          yield { at: ['count', 'dye'], say: `Bird ${v} has ${was} and wants ${wish[v]}. Stroke ${strokes}: dye it${below[v].length ? `, and everything below gets ${wish[v]} as well` : ', nothing hangs below'}.`, vars: { bird: v, strokes }, tree: tree(now), wish: { cells: wish, tone: { now: [v] } } }
        }
        yield { at: 'end', say: `All birds look as wished after ${many(strokes, 'stroke')}.`, vars: { strokes }, tree: tree(now), wish: { cells: wish, tone: { good: range(0, wish.length) } } }
        return strokes
      },
      code: {
        python: `
def fewest_strokes(above, wish):
    below = [[] for _ in above]
    for bird in range(1, len(above)):
        below[above[bird]].append(bird)
    colour = [0] * len(above)                     #@ begin
    strokes = 0                                   #@ begin
    for bird in range(len(above)):
        if colour[bird] == wish[bird]:
            continue                              #@ same
        strokes += 1                              #@ count
        waiting = [bird]
        while waiting:
            v = waiting.pop()
            colour[v] = wish[bird]                #@ dye
            waiting.extend(below[v])
    return strokes                                #@ end
`,
        js: `
function fewestStrokes(above, wish) {
  const below = above.map(() => []);
  for (let bird = 1; bird < above.length; bird++) below[above[bird]].push(bird);
  const colour = above.map(() => 0);              //@ begin
  let strokes = 0;                                //@ begin
  for (let bird = 0; bird < above.length; bird++) {
    if (colour[bird] === wish[bird]) continue;    //@ same
    strokes++;                                    //@ count
    const waiting = [bird];
    while (waiting.length > 0) {
      const v = waiting.pop();
      colour[v] = wish[bird];                     //@ dye
      for (const w of below[v]) waiting.push(w);
    }
  }
  return strokes;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestStrokes(int[] above, int[] wish) {
    int n = above.length;
    List<List<Integer>> below = new ArrayList<>();
    for (int i = 0; i < n; i++) below.add(new ArrayList<>());
    for (int i = 1; i < n; i++) below.get(above[i]).add(i);
    int[] colour = new int[n], waiting = new int[n];         //@ begin
    int strokes = 0;                              //@ begin
    for (int bird = 0; bird < n; bird++) {
      if (colour[bird] == wish[bird]) continue;   //@ same
      strokes++;                                  //@ count
      int size = 1;
      waiting[0] = bird;
      while (size > 0) {
        int v = waiting[--size];
        colour[v] = wish[bird];                   //@ dye
        for (int w : below.get(v)) waiting[size++] = w;
      }
    }
    return strokes;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestStrokes(const vector<int>& above, const vector<int>& wish) {
  int n = above.size();
  vector<vector<int>> below(n);
  for (int i = 1; i < n; i++) below[above[i]].push_back(i);
  vector<int> colour(n);                          //@ begin
  int strokes = 0;                                //@ begin
  for (int bird = 0; bird < n; bird++) {
    if (colour[bird] == wish[bird]) continue;     //@ same
    strokes++;                                    //@ count
    vector<int> waiting = {bird};
    while (!waiting.empty()) {
      int v = waiting.back();
      waiting.pop_back();
      colour[v] = wish[bird];                     //@ dye
      for (int w : below[v]) waiting.push_back(w);
    }
  }
  return strokes;                                 //@ end
}
`,
      },
    },
    {
      id: 'compare-with-the-one-above',
      name: 'Only compare with the bird above',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each bird. 100,000 birds are 100,000 comparisons, whatever the mobile looks like.',
      idea: [
        'If you work from the top down, you know what a bird looks like when its turn comes: it has the colour of the bird it hangs on. Because that one is finished, and its last dye ran down to here.',
        'So nobody has to dye anything. A bird needs a stroke of its own exactly if its wish differs from the wish of the bird above. Bird 0 is compared with white. Count these birds.',
      ],
      right: 'Take a thread between two birds with different wishes. A stroke further up gives both the same colour, one further down changes neither. So whatever the order, the last dye on the lower bird must have been put on it directly. This gives one stroke for each such bird, and the same for bird 0 if it is not to stay white. Working from the top down needs no more than these.',
      use: 'Always here. The same way of looking works for settings that are handed down: a folder that changes nothing needs no entry of its own.',
      views: { tree: { type: 'tree', label: 'below each bird: its wished colour' } },
      *steps({ above, wish }) {
        const tree = show(above), plain = above.map((_, v) => (wish[v] === (v ? wish[above[v]] : 0) ? 0 : 1))
        let strokes = wish[0] === 0 ? 0 : 1
        const marked = strokes ? [0] : []
        yield { at: 'begin', say: `${strokes ? `Bird 0 should be ${wish[0]} and is white. That is the first stroke.` : 'Bird 0 should stay white. No stroke so far.'}`, vars: { strokes }, tree: tree(wish, strokes ? { now: [0] } : { kept: [0] }) }
        // Birds that hang on the same one are told together
        for (let v = 0; v < wish.length; v++) {
          const kids = range(v + 1, wish.length).filter((w) => above[w] === v)
          for (const w of kids) {
            if (plain[w]) { strokes++; marked.push(w) }
            yield { at: plain[w] ? ['look', 'count'] : 'look', say: `Bird ${w} hangs on ${v}. Wishes ${wish[w]} and ${wish[v]}: ${plain[w] ? `different, so stroke ${strokes}.` : 'the same, the dye runs down by itself.'}`, vars: { strokes }, tree: tree(wish, { now: [w], pair: [v], good: marked.filter((m) => m !== w && m !== v) }) }
          }
        }
        yield { at: 'end', say: marked.length ? `${marked.length === 1 ? 'One bird begins' : `${marked.length} birds begin`} a new colour. So many strokes are needed.` : 'No bird begins a new colour. Nothing has to be done.', vars: { strokes }, tree: tree(wish, { good: marked }) }
        return strokes
      },
      code: {
        python: `
def fewest_strokes(above, wish):
    strokes = 1 if wish[0] != 0 else 0            #@ begin
    for bird in range(1, len(wish)):
        if wish[bird] != wish[above[bird]]:       #@ look
            strokes += 1                          #@ count
    return strokes                                #@ end
`,
        js: `
function fewestStrokes(above, wish) {
  let strokes = wish[0] !== 0 ? 1 : 0;            //@ begin
  for (let bird = 1; bird < wish.length; bird++) {
    if (wish[bird] !== wish[above[bird]]) {       //@ look
      strokes++;                                  //@ count
    }
  }
  return strokes;                                 //@ end
}
`,
        java: `
class Solution {
  static int fewestStrokes(int[] above, int[] wish) {
    int strokes = wish[0] != 0 ? 1 : 0;           //@ begin
    for (int bird = 1; bird < wish.length; bird++) {
      if (wish[bird] != wish[above[bird]]) {      //@ look
        strokes++;                                //@ count
      }
    }
    return strokes;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestStrokes(const vector<int>& above, const vector<int>& wish) {
  int strokes = wish[0] != 0 ? 1 : 0;             //@ begin
  for (size_t bird = 1; bird < wish.size(); bird++) {
    if (wish[bird] != wish[above[bird]]) {        //@ look
      strokes++;                                  //@ count
    }
  }
  return strokes;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the colours',
      js: `
function fewestStrokes(above, wish) {
  const colours = new Set(wish);
  if (wish[0] === 0) colours.delete(0);
  return colours.size;
}
`,
    },
    {
      name: 'Forgets the top bird',
      js: `
function fewestStrokes(above, wish) {
  return wish.filter((c, i) => i > 0 && c !== wish[above[i]]).length;
}
`,
    },
    {
      name: 'Always dyes the top bird',
      js: `
function fewestStrokes(above, wish) {
  return 1 + wish.filter((c, i) => i > 0 && c !== wish[above[i]]).length;
}
`,
    },
    {
      name: 'Counts all birds that are not white',
      js: `
function fewestStrokes(above, wish) {
  return wish.filter((c) => c !== 0).length;
}
`,
    },
    {
      name: 'White needs no stroke',
      js: `
function fewestStrokes(above, wish) {
  return wish.filter((c, i) => c !== 0 && (i === 0 || c !== wish[above[i]])).length;
}
`,
    },
    {
      name: 'Compares with the bird before it in the list',
      js: `
function fewestStrokes(above, wish) {
  return wish.filter((c, i) => c !== (i ? wish[i - 1] : 0)).length;
}
`,
    },
  ],
  mistakes: [
    { title: 'One stroke for each colour', text: 'The dye only runs down. Two patches of the same colour that do not hang on each other need two strokes, and so do two patches with another colour between them.', wrong: 'Counts the colours', shows: { above: [-1, 0, 0, 0], wish: [7, 4, 4, 4] } },
    { title: 'Forgetting bird 0', text: 'It has nobody above it to compare with. Put an invisible white bird above it in your mind: then bird 0 needs a stroke exactly if its wish is not 0.', wrong: 'Forgets the top bird', shows: { above: [-1], wish: [3] } },
    { title: 'White that comes for free', text: 'The mobile is white only in the beginning. Below a coloured bird the dye has covered it, and a white patch there needs white dye.', wrong: 'White needs no stroke', shows: { above: [-1, 0, 1], wish: [2, 0, 0] } },
    { title: 'Beginning at the bottom', text: 'If you dye the lowest birds first, every later stroke further up runs over them, and the work begins again. For the number of strokes it does not matter where you begin to count, for the work itself it does.' },
  ],
  questions: [
    { q: 'Do the birds have to come in a certain order for the count?', a: 'Not for the second way. It compares two wishes and uses nothing that was worked out before, so any order will do. Only the first way needs the bird above to be finished.' },
    { q: 'What if the birds are numbered at random?', a: 'For the count nothing changes, except that the top bird is the one with -1. For real dyeing you need a round from the top down first, which a queue gives you.' },
    { q: 'And if a stroke costs more for a larger branch?', a: 'The same birds have to be dyed in any case, each at least once, and from the top down once is enough. So the cheapest way stays the same, and you add up the sizes of their branches instead of ones.' },
    { q: 'What if a stroke only reaches the birds on one way down, not the whole branch?', a: 'Then the question is a different one. Two threads below the same bird can no longer be dyed together, and you have to decide which of them continues the stroke from above. That calls for two numbers for each bird, handed up from the leaves.' },
  ],
  related: ['fewest-nodes-that-touch-every-line', 'size-of-every-subtree', 'largest-sum-without-neighbours-in-a-tree'],
}
