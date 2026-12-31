const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const swapsOf = (n) => (n === 1 ? '1 swap' : `${n} swaps`)
const homesOf = (row) => new Map([...row].sort((a, b) => a - b).map((x, i) => [x, i]))
// Follow the wishes: from each picture to the one that hangs in its place.
const circlesOf = (row) => {
  const home = homesOf(row), seen = new Set(), out = []
  for (const start of row.keys()) {
    const circle = []
    for (let p = start; !seen.has(p); p = home.get(row[p])) { seen.add(p); circle.push(p) }
    if (circle.length) out.push(circle)
  }
  return out
}
// Each circle as a ring of its own, side by side, pictures without a wish at the end.
const ringsOf = (row) => {
  const circles = circlesOf(row), pos = Array(row.length), alone = circles.filter((c) => c.length === 1)
  let x = 0
  for (const c of circles.filter((c) => c.length > 1).sort((a, b) => b.length - a.length)) {
    const radius = 0.5 / Math.sin(Math.PI / c.length), spots = c.map((_, i) => (2 * Math.PI * i) / c.length - Math.PI / 2).map((a) => [radius * Math.cos(a), radius * Math.sin(a)])
    const left = Math.min(...spots.map((q) => q[0])), right = Math.max(...spots.map((q) => q[0]))
    c.forEach((p, i) => { pos[p] = [x + spots[i][0] - left, spots[i][1]] })
    x += right - left + 1
  }
  alone.forEach(([p], i) => { pos[p] = [x + (i >> 1), i % 2 ? 0.5 : alone.length - 1 === i ? 0 : -0.5] })
  return pos
}

export default {
  rank: 708,
  title: 'Fewest swaps to sort a list',
  known: ['cycles of a permutation'],
  also: ['minimum swaps to sort an array', 'minimum number of swaps', 'cycle decomposition', 'transposition distance'],
  level: 'medium',
  tags: ['sorting', 'cycle finding', 'graph'],
  topics: ['sorting', 'graphs'],
  about: 'Any two places of a list may change their numbers. Find out how few such swaps bring the whole list in order.',

  task: [
    'After cleaning, the pictures of a museum hang in the wrong order. Each has its own number, and they should hang by number, the smallest on the left. `pictures` lists the numbers as they hang now, from left to right.',
    'One swap takes two pictures down and hangs each of them in the place of the other. The two may hang far apart. Return the smallest number of swaps after which all pictures hang in order.',
  ],
  call: {
    name: 'fewestSwaps',
    takes: { pictures: { type: 'int[]', label: 'Pictures', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 8 } },
    gives: 'int',
    valid: ({ pictures }) => (new Set(pictures).size < pictures.length ? 'Pictures: all numbers are different.' : undefined),
  },
  examples: [
    { in: { pictures: [60, 80, 90, 30, 70, 20, 50] }, out: 4, why: 'Six of the seven hang wrong. Swap 60 and 20, then 80 and 30, then 90 and 50, then 80 and 60. Three swaps cannot do it.' },
    { in: { pictures: [40, 30, 20, 10] }, out: 2, why: '40 and 10 want each other’s place, and so do 30 and 20. Each swap brings two pictures home.' },
    { in: { pictures: [20, 30, 40, 10] }, out: 3, why: 'Again all four hang wrong, but no two of them want each other’s place. The first two swaps bring home one picture each, the last one two.' },
  ],
  limits: [
    { is: '1 to 50,000 pictures', so: 'Searching the right picture for every place would look at more than a billion pictures.' },
    { is: 'All numbers are different, from 1 to 1,000,000,000', so: 'So every picture has exactly one place where it belongs.', met: ({ pictures }) => pictures.includes(1) && pictures.includes(1000000000) },
  ],
  hints: [
    'Every picture has one place where it belongs, and another picture may hang there. Take one picture and follow the wishes from place to place. Where do you end up?',
    'You always come back to the start. How many swaps does such a circle of four pictures need, if each swap sends one of them home?',
    'A swap inside a circle can only split it. Think about how many circles there are at the start and how many when everything is in order.',
  ],
  asks: {
    views: { pictures: { type: 'row', label: 'pictures' } },
    *steps({ pictures }) {
      const draw = (say, cells = pictures, tone = {}, vars = {}) => ({ say, vars, pictures: { cells, tone } })
      yield draw('Seven pictures hang in a hall. By number they should hang 20, 30, 50, 60, 70, 80, 90.')
      yield draw('One swap takes two pictures, here 60 and 20 …', pictures, { now: [0, 5] })
      yield draw('… and hangs each in the place of the other. 20 hangs right now, 60 does not yet.', [20, 80, 90, 30, 70, 60, 50], { good: [0], now: [5] })
      yield draw('Taking 60 out and pushing the others along is not a swap. Exactly two pictures change places.', pictures, { bad: [0] })
      yield draw('70 hangs right from the start. The other six do not.', pictures, { good: [4] })
      yield draw('Asked for is only a number: how few swaps are enough. Here it is 4.', [20, 30, 50, 60, 70, 80, 90], { good: range(0, 7) }, { answer: 4 })
    },
  },
  cases: [

    { name: 'One picture', in: { pictures: [5] } },
    { name: 'Already in order', in: { pictures: [11, 12, 15, 20, 31] } },
    { name: 'The largest hangs first', in: { pictures: [60, 10, 20, 30, 40, 50] } },
    { name: 'The smallest hangs last', in: { pictures: [20, 30, 40, 50, 60, 10] } },
    { name: 'Exactly the other way round', in: { pictures: [80, 70, 60, 50, 40, 30, 20, 10] } },
    { name: 'Two circles of three', in: { pictures: [20, 30, 10, 50, 60, 40] } },
    { name: 'Numbers of different length', in: { pictures: [100, 9, 20, 3] } },
    { name: 'Smallest and largest number', in: { pictures: [1000000000, 1, 999999999, 2] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const top = n > 8 ? 1000000000 : 99, all = new Set()
    while (all.size < n) all.add(r.int(10, top))
    const row = [...all]
    if (n < 9 && r.chance(0.4)) { row.sort((a, b) => a - b); for (let i = r.int(1, 2); i > 0; i--) { const a = r.int(0, n - 1), b = r.int(0, n - 1); [row[a], row[b]] = [row[b], row[a]] } }
    return { pictures: row }
  },
  worst: (n) => ({ pictures: range(0, n).map((i) => (i ? i : n)) }),

  approaches: [
    {
      id: 'search-the-right-one',
      name: 'Search the right picture for each place',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For every place the rest of the row is searched for its smallest number. Together that is n · (n − 1) / 2 looks, though there are fewer than n swaps.',
      idea: [
        'Go from left to right. At each place the smallest picture that is left has to hang. Search it in the rest of the row.',
        'If it hangs there already, go on. If not, swap it with the one that is in its way and count one.',
      ],
      right: 'After place `i` is done, the pictures 0 to `i` hang right and are never touched again, so the row ends in order. Why are there no fewer swaps? Each swap here is between two pictures that depend on each other: the one belongs where the other hangs. The last solution shows that such a swap never wastes anything.',
      use: 'For rows of a few thousand, and to see the swaps themselves and not only their number.',
      views: { row: { type: 'row', label: 'the row now' } },
      *steps({ pictures }) {
        const row = [...pictures], n = row.length
        let swaps = 0
        yield { at: 'begin', say: 'No swap yet. Start at the left, where the smallest number has to hang.', vars: { swaps }, row: { cells: row } }
        for (let place = 0; place < n; place++) {
          let least = place
          for (let i = place + 1; i < n; i++) if (row[i] < row[least]) least = i
          const left = n - place
          if (least === place) {
            yield { at: ['search', 'check'], say: left === 1 ? `Only ${row[place]} is left, so it hangs right.` : `The smallest of the ${left} left is ${row[place]}, and it hangs at place ${place} already. No swap.`, vars: { swaps, place }, row: { cells: row, at: { place }, tone: { kept: range(0, place), good: [place] } } }
            continue
          }
          const a = row[place], b = row[least]
          yield { at: ['search', 'lower', 'check'], say: `The smallest of the ${left} left is ${b}. It hangs at place ${least}, but it belongs here, where ${a} hangs.`, vars: { swaps, place, least }, row: { cells: row, at: { place, least }, tone: { kept: range(0, place), now: [place], pair: [least] } } }
          ;[row[place], row[least]] = [b, a]
          swaps++
          yield { at: ['swap', 'count'], say: `Swap ${a} and ${b}. Place ${place} is done, that makes ${swapsOf(swaps)}.`, vars: { swaps, place, least }, row: { cells: row, at: { place, least }, tone: { kept: range(0, place), good: [place], pair: [least] } } }
        }
        yield { at: 'end', say: `The row is in order after ${swapsOf(swaps)}.`, vars: { swaps }, row: { cells: row, tone: { good: range(0, n) } } }
        return swaps
      },
      code: {
        python: `
def fewest_swaps(pictures):
    row = list(pictures)
    swaps = 0                                    #@ begin
    for place in range(len(row)):
        least = place
        for i in range(place + 1, len(row)):
            if row[i] < row[least]:              #@ search
                least = i                        #@ lower
        if least != place:                       #@ check
            row[place], row[least] = row[least], row[place]   #@ swap
            swaps += 1                           #@ count
    return swaps                                 #@ end
`,
        js: `
function fewestSwaps(pictures) {
  const row = [...pictures];
  let swaps = 0;                                 //@ begin
  for (let place = 0; place < row.length; place++) {
    let least = place;
    for (let i = place + 1; i < row.length; i++) {
      if (row[i] < row[least]) least = i;        //@ search lower
    }
    if (least !== place) {                       //@ check
      [row[place], row[least]] = [row[least], row[place]];   //@ swap
      swaps++;                                   //@ count
    }
  }
  return swaps;                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(int[] pictures) {
    int[] row = pictures.clone();
    int swaps = 0;                               //@ begin
    for (int place = 0; place < row.length; place++) {
      int least = place;
      for (int i = place + 1; i < row.length; i++) {
        if (row[i] < row[least]) least = i;      //@ search lower
      }
      if (least != place) {                      //@ check
        int moved = row[place];
        row[place] = row[least];                 //@ swap
        row[least] = moved;                      //@ swap
        swaps++;                                 //@ count
      }
    }
    return swaps;                                //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int fewestSwaps(vector<int> row) {
  int swaps = 0, n = row.size();                 //@ begin
  for (int place = 0; place < n; place++) {
    int least = place;
    for (int i = place + 1; i < n; i++) {
      if (row[i] < row[least]) least = i;        //@ search lower
    }
    if (least != place) {                        //@ check
      swap(row[place], row[least]);              //@ swap
      swaps++;                                   //@ count
    }
  }
  return swaps;                                  //@ end
}
`,
      },
    },
    {
      id: 'send-each-one-home',
      name: 'Send each picture straight home',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting a copy tells where each picture belongs. After that every swap brings one home for good, so there are fewer than n of them.',
      idea: [
        'Sort a copy of the numbers. A picture’s place in the copy is its home. Now nothing has to be searched any more.',
        'Draw an arrow from each picture to the one that hangs in its place. The arrows form circles. Look at a place: as long as the picture there is not at home, swap it to its home. It drops out of the circle, and the one it finds there comes back to you.',
      ],
      right: 'Every picture has one home, so one arrow leaves it, and one arrow arrives, because its own place is the home of exactly one. Such arrows can only form closed circles. A swap sends one member home and makes the circle one smaller. A circle of two is done with one swap, since then the second one is at home as well. So a circle of k pictures takes k − 1 swaps.',
      use: 'When the list has to be put in order with few moves, because each move is expensive, such as heavy boxes in a store.',
      views: { row: { type: 'row', label: 'the row now' }, wishes: { type: 'graph', label: 'who hangs where I belong', directed: true } },
      *steps({ pictures }) {
        const row = [...pictures], n = row.length, home = homesOf(row), names = [...pictures], pos = ringsOf(pictures), at = new Map(names.map((x, i) => [x, i]))
        const edges = () => names.flatMap((x, i) => (row[home.get(x)] === x ? [] : [[i, at.get(row[home.get(x)])]]))
        const atHome = () => names.flatMap((x, i) => (row[home.get(x)] === x ? [i] : []))
        const wishes = (tone = {}, paths = {}) => ({ nodes: names, edges: edges(), pos, tone: { good: atHome(), ...tone }, paths })
        const right = () => range(0, n).filter((p) => home.get(row[p]) === p)
        let swaps = 0

        yield { at: 'home', say: edges().length ? 'Sort a copy to learn where each picture belongs. An arrow leads from each to the one that hangs in its place.' : 'Sort a copy to learn where each picture belongs. All hang there already, so there is no arrow.', vars: { swaps }, row: { cells: row, tone: { good: right() } }, wishes: wishes() }
        for (let place = 0; place < n; place++) {
          if (home.get(row[place]) === place) { yield { at: 'check', say: `Place ${place}: ${row[place]} is at home. Go on.`, vars: { swaps, place }, row: { cells: row, at: { place }, tone: { good: right() } }, wishes: wishes() }; continue }
          while (home.get(row[place]) !== place) {
            const x = row[place], other = home.get(x), y = row[other], both = home.get(y) === place
            yield { at: 'check', say: `Place ${place}: ${x} belongs at place ${other}, and ${y} hangs there.`, vars: { swaps, place, other }, row: { cells: row, at: { place, other }, tone: { good: right(), now: [place], pair: [other] } }, wishes: wishes({ now: [at.get(x)], pair: [at.get(y)] }, { now: [[at.get(x), at.get(y)]] }) }
            ;[row[place], row[other]] = [y, x]
            swaps++
            yield { at: 'swap', say: both ? `Swap ${x} and ${y}. Both are at home now, the circle is gone. ${swapsOf(swaps)} so far.` : `Swap them. ${x} is at home and drops out of the circle, ${y} takes its place there. ${swapsOf(swaps)} so far.`, vars: { swaps, place, other }, row: { cells: row, at: { place, other }, tone: { good: right() } }, wishes: wishes() }
          }
        }
        yield { at: 'end', say: `No arrow is left. It took ${swapsOf(swaps)}.`, vars: { swaps }, row: { cells: row, tone: { good: range(0, n) } }, wishes: wishes() }
        return swaps
      },
      code: {
        python: `
def fewest_swaps(pictures):
    row = list(pictures)
    home = {x: place for place, x in enumerate(sorted(row))}   #@ home
    swaps = 0
    for place in range(len(row)):
        while home[row[place]] != place:         #@ check
            other = home[row[place]]
            row[place], row[other] = row[other], row[place]   #@ swap
            swaps += 1                           #@ swap
    return swaps                                 #@ end
`,
        js: `
function fewestSwaps(pictures) {
  const row = [...pictures];
  const sorted = [...row].sort((a, b) => a - b);
  const home = new Map(sorted.map((x, place) => [x, place]));   //@ home
  let swaps = 0;
  for (let place = 0; place < row.length; place++) {
    while (home.get(row[place]) !== place) {     //@ check
      const other = home.get(row[place]);
      [row[place], row[other]] = [row[other], row[place]];   //@ swap
      swaps++;                                   //@ swap
    }
  }
  return swaps;                                  //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int fewestSwaps(int[] pictures) {
    int[] row = pictures.clone(), sorted = pictures.clone();
    Arrays.sort(sorted);
    Map<Integer, Integer> home = new HashMap<>();
    for (int i = 0; i < sorted.length; i++) home.put(sorted[i], i);   //@ home
    int swaps = 0;
    for (int place = 0; place < row.length; place++) {
      while (home.get(row[place]) != place) {    //@ check
        int other = home.get(row[place]);
        int moved = row[place];
        row[place] = row[other];                 //@ swap
        row[other] = moved;                      //@ swap
        swaps++;                                 //@ swap
      }
    }
    return swaps;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int fewestSwaps(vector<int> row) {
  vector<int> sorted = row;
  sort(sorted.begin(), sorted.end());
  unordered_map<int, int> home;
  int swaps = 0, n = row.size();
  for (int i = 0; i < n; i++) home[sorted[i]] = i;   //@ home
  for (int place = 0; place < n; place++) {
    while (home[row[place]] != place) {          //@ check
      int other = home[row[place]];
      swap(row[place], row[other]);              //@ swap
      swaps++;                                   //@ swap
    }
  }
  return swaps;                                  //@ end
}
`,
      },
    },
    {
      id: 'count-the-circles',
      name: 'Count the circles and swap nothing',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort, then one walk in which every picture is visited once.',
      idea: [
        'A circle of k pictures costs k − 1 swaps. So each circle saves exactly one swap compared to its number of pictures. A picture that hangs right is a circle of one and costs nothing, which fits the same rule.',
        'Add that up over all circles: the answer is the number of pictures minus the number of circles. Follow the arrows, mark who was visited, and count how often you had to start anew.',
      ],
      right: 'No row of swaps can do better. Look at one swap of any two pictures. If they are in the same circle, it falls into two. If they are in different circles, these two become one. So a swap adds at most one circle. In order there are n circles of one picture each. Starting with c circles, at least n − c swaps are needed, and k − 1 swaps for each circle reach exactly that.',
      use: 'When only the number is asked for, and as the proof that the other two solutions waste nothing.',
      views: { row: { type: 'row', label: 'pictures' }, wishes: { type: 'graph', label: 'who hangs where I belong', directed: true } },
      *steps({ pictures }) {
        const n = pictures.length, home = homesOf(pictures), pos = ringsOf(pictures), edges = pictures.flatMap((x, i) => (home.get(x) === i ? [] : [[i, home.get(x)]])), seen = new Set()
        let circles = 0

        const draw = (at, say, circle = [], vars = {}) => {
          const done = [...seen].filter((p) => !circle.includes(p)), now = circle.slice(-1), way = circle.slice(1).map((p, i) => [circle[i], p])
          return { at, say, vars: { circles, ...vars }, row: { cells: pictures, tone: { kept: done, pair: circle, now } }, wishes: { nodes: pictures, edges, pos, tone: { kept: done, pair: circle, now }, paths: { pair: way } } }
        }
        yield draw('home', edges.length ? 'An arrow leads from each picture to the one that hangs in its place. How many circles do the arrows form?' : 'Every picture hangs in its place, so there is no arrow at all.')
        for (let start = 0; start < n; start++) {
          if (seen.has(start)) continue
          const circle = []
          circles++
          let place = start
          while (!seen.has(place)) {
            seen.add(place); circle.push(place)
            const x = pictures[place], next = home.get(x), first = place === start
            yield draw(first ? ['circle', 'follow'] : 'follow', next === place ? `${x} hangs in its own place. That is circle number ${circles}, with one picture.` : seen.has(next) ? `The place of ${x} is where we started, at ${pictures[next]}. The circle is closed: ${circle.length} pictures, ${swapsOf(circle.length - 1)}.` : first ? `${x} was not visited yet, so circle number ${circles} begins. In its place hangs ${pictures[next]}.` : `In the place of ${x} hangs ${pictures[next]}. Go on there.`, circle, { place })
            place = next
          }
        }
        yield { ...draw('end', `${n} ${n === 1 ? 'picture' : 'pictures'} in ${circles} ${circles === 1 ? 'circle' : 'circles'}: ${n} − ${circles} = ${swapsOf(n - circles)}, and none was carried out.`), vars: { circles, answer: n - circles } }
        return n - circles
      },
      code: {
        python: `
def fewest_swaps(pictures):
    home = {x: place for place, x in enumerate(sorted(pictures))}   #@ home
    seen = [False] * len(pictures)
    circles = 0
    for start in range(len(pictures)):
        if seen[start]:
            continue
        circles += 1                             #@ circle
        place = start
        while not seen[place]:
            seen[place] = True
            place = home[pictures[place]]        #@ follow
    return len(pictures) - circles               #@ end
`,
        js: `
function fewestSwaps(pictures) {
  const sorted = [...pictures].sort((a, b) => a - b);
  const home = new Map(sorted.map((x, place) => [x, place]));   //@ home
  const seen = Array(pictures.length).fill(false);
  let circles = 0;
  for (let start = 0; start < pictures.length; start++) {
    if (seen[start]) continue;
    circles++;                                   //@ circle
    let place = start;
    while (!seen[place]) {
      seen[place] = true;
      place = home.get(pictures[place]);         //@ follow
    }
  }
  return pictures.length - circles;              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestSwaps(int[] pictures) {
    int[] sorted = pictures.clone();
    Arrays.sort(sorted);                         //@ home
    boolean[] seen = new boolean[pictures.length];
    int circles = 0;
    for (int start = 0; start < pictures.length; start++) {
      if (seen[start]) continue;
      circles++;                                 //@ circle
      int place = start;
      while (!seen[place]) {
        seen[place] = true;
        place = Arrays.binarySearch(sorted, pictures[place]);   //@ follow
      }
    }
    return pictures.length - circles;            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSwaps(const vector<int>& pictures) {
  vector<int> sorted = pictures;
  sort(sorted.begin(), sorted.end());            //@ home
  int n = pictures.size(), circles = 0;
  vector<bool> seen(n);
  for (int start = 0; start < n; start++) {
    if (seen[start]) continue;
    circles++;                                   //@ circle
    int place = start;
    while (!seen[place]) {
      seen[place] = true;
      auto home = lower_bound(sorted.begin(), sorted.end(), pictures[place]);
      place = home - sorted.begin();             //@ follow
    }
  }
  return n - circles;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the pictures that hang wrong and halves them',
      js: `
function fewestSwaps(pictures) {
  const sorted = [...pictures].sort((a, b) => a - b);
  return Math.ceil(pictures.filter((x, i) => x !== sorted[i]).length / 2);
}
`,
    },
    {
      name: 'Takes one swap for every picture that hangs wrong',
      js: `
function fewestSwaps(pictures) {
  const sorted = [...pictures].sort((a, b) => a - b);
  return pictures.filter((x, i) => x !== sorted[i]).length;
}
`,
    },
    {
      name: 'Swaps only neighbours',
      js: `
function fewestSwaps(pictures) {
  let count = 0;
  for (let i = 0; i < pictures.length; i++)
    for (let j = i + 1; j < pictures.length; j++) if (pictures[i] > pictures[j]) count++;
  return count;
}
`,
    },
    {
      name: 'Swaps at each place once and goes on',
      js: `
function fewestSwaps(pictures) {
  const row = [...pictures], sorted = [...row].sort((a, b) => a - b);
  const home = new Map(sorted.map((x, i) => [x, i]));
  let swaps = 0;
  for (let i = 0; i < row.length; i++) {
    const j = home.get(row[i]);
    if (j !== i) { [row[i], row[j]] = [row[j], row[i]]; swaps++; }
  }
  return swaps;
}
`,
    },
  ],
  mistakes: [
    { title: 'Believing that a swap always repairs two places', text: 'It does only when two pictures want each other’s place. In 20, 30, 10 all three hang wrong and no two of them do, so two swaps are needed. Half of the wrong places is only a lower limit.', wrong: 'Counts the pictures that hang wrong and halves them', shows: { pictures: [20, 30, 40, 50, 10] } },
    { title: 'Counting one swap per wrong picture', text: 'The last swap of every circle brings two pictures home at once. So each circle needs one swap less than it has pictures.', wrong: 'Takes one swap for every picture that hangs wrong', shows: { pictures: [20, 10] } },
    { title: 'Mixing it up with swaps of neighbours', text: 'If only pictures side by side may change places, the answer is the number of pairs in the wrong order. Here any two may, and 30, 20, 10 needs one swap, not three.', wrong: 'Swaps only neighbours', shows: { pictures: [30, 20, 10] } },
    { title: 'An if where a while is needed', text: 'After a swap another picture hangs at the same place, and it is usually not at home either. Stay at the place until the right one has arrived.', wrong: 'Swaps at each place once and goes on', shows: { pictures: [30, 40, 20, 10] } },
  ],
  questions: [
    { q: 'What does a circle mean here?', a: 'Start with a picture and ask who hangs in its place. Then ask the same about that one, and so on. After some pictures you are back at the first. All that you met form a circle, and nobody outside is concerned by their wishes.' },
    { q: 'Why do the arrows never run into a side branch?', a: 'For that, two arrows would have to end at the same picture. But an arrow ends where its picture belongs, and no two pictures belong at the same place, because all numbers are different.' },
    { q: 'What is the largest answer for n pictures?', a: 'n − 1, when all of them form one circle. It happens for example when the largest picture hangs first and all others are moved on by one place.' },
    { q: 'What changes when numbers may be equal?', a: 'Then two equal pictures can share two homes, and you may choose who goes where. The best choice is the one with the most circles. For many equal numbers no quick method is known that always finds it.' },
    { q: 'Is this a good way to sort in general?', a: 'It moves each thing at most about once, which is good when moving is expensive. But it has to know the homes first, and for that something else has to do the sorting.' },
  ],
  related: ['count-the-inversions', 'three-simple-ways-to-sort', 'replace-numbers-by-their-rank', 'find-the-repeated-number'],
}
