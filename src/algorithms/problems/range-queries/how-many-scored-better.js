const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const adds = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${xs.reduce((a, b) => a + b, 0)}` : `${xs[0] ?? 0}`)
const betterText = (b) => (b === 0 ? 'Nobody was better' : b === 1 ? 'One was better' : `${b} were better`)
// The players who have finished, in the order in which they came
const board = (points, places, tone) => ({ rows: [points, places], left: ['points', 'place'], top: range(0, points.length), tone })
const BOARD = { type: 'grid', label: 'the games, in the order they were played' }

export default {
  rank: 409,
  title: 'How many scored better so far',
  known: ['Fenwick tree over values', 'online rank'],
  also: ['count greater elements to the left', 'live leaderboard rank', 'rank from a data stream', 'counting smaller numbers before self'],
  level: 'medium',
  tags: ['fenwick tree', 'counting', 'binary search', 'sorting'],
  topics: ['fenwick-trees', 'sorting'],
  about: 'Results arrive one after another. Say after each one which place it takes among all that have arrived up to now.',

  task: [
    'In an arcade stands an old pinball machine. When a game is over, it shows the points and the place: how good was this game among all that were played today, up to this moment?',
    '`points[i]` are the points of game `i`, in the order in which they were played. The place is 1 plus the number of earlier games with more points. Games with equally many points share a place. Return the place that was shown after each game. Later games change nothing about it.',
  ],
  call: {
    name: 'placesShown',
    takes: { points: { type: 'int[]', label: 'Points of each game', min: 1, max: 1000000, least: 1, upTo: 50000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { points: [5, 8, 5, 3, 9, 7] }, out: [1, 1, 2, 4, 1, 3], why: 'The second 5 comes after an 8, so it is on place 2. The 3 has three better games before it: 5, 8 and 5. Before the 7 only 8 and 9 were better.' },
    { in: { points: [4, 4, 6, 4] }, out: [1, 1, 1, 2], why: 'The first two share place 1. After the 6 another 4 is only on place 2.' },
    { in: { points: [100, 300, 200, 300, 50] }, out: [1, 1, 2, 1, 5], why: 'The second 300 is as good as the first one, so both are on place 1. All four are better than 50.' },
  ],
  limits: [
    { is: '1 to 50,000 games', so: 'Looking back through all earlier games takes more than a billion comparisons.' },
    { is: '1 to 1,000,000 points', so: 'That is few enough to keep a count for every possible number of points.', met: ({ points }) => points.includes(1000000) },
  ],
  hints: [
    'For one game it is enough to count the earlier ones with more points. What does it cost to do that for all games?',
    'It does not matter which game had how many points, only how many games had each number of points. Which sum of such counts do you need?',
    'Count all earlier games and subtract those with at most as many points. That is a sum over the beginning of a list whose entries change all the time. Which structure is made for this?',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ points }) {
      const places = [1, 1, 2, 4, 1, 3], draw = (say, k, tone = {}) => ({ say, board: board(points, places.map((x, i) => (i < k ? x : null)), tone) })
      yield draw('Six games, one after the other. The machine shows a place after each of them.', 0)
      yield draw('Game 0 is the first of the day, so it is on place 1. Game 1 has more points and is on place 1 too.', 2, { good: [[1, 0], [1, 1]] })
      yield draw('Game 2 has 5 points. The 8 was better, the other 5 was not. One better game means place 2.', 3, { now: [[0, 2]], bad: [[0, 1]], pair: [[0, 0]], good: [[1, 2]] })
      yield draw('Game 3 has 3 points. All three before it were better, so it is on place 4.', 4, { now: [[0, 3]], bad: [[0, 0], [0, 1], [0, 2]], good: [[1, 3]] })
      yield draw('Game 4 beats all. What was shown before stays as it was, only earlier games count.', 5, { now: [[0, 4]], good: [[1, 4]] })
      yield draw('Before game 5 two games were better than 7. Return the second line: 1, 1, 2, 4, 1, 3.', 6, { now: [[0, 5]], bad: [[0, 1], [0, 4]], good: [[1, 5]] })
    },
  },
  cases: [
    { name: 'A single game', in: { points: [7] } },
    { name: 'All games equal', in: { points: [6, 6, 6, 6, 6] } },
    { name: 'Better every time', in: { points: [1, 2, 3, 4, 5, 6, 7] } },
    { name: 'Worse every time', in: { points: [8, 7, 6, 5, 4, 3, 2] } },
    { name: 'Equal ones in front and behind', in: { points: [5, 9, 9, 5, 9, 5, 1] } },
    { name: 'Fewest and most points possible', in: { points: [1, 1000000, 1, 999999, 1000000] } },
    { name: 'Powers of two and their neighbours', in: { points: [8, 7, 9, 16, 15, 17, 4, 3, 8, 16] } },
    { name: 'Up and down', in: { points: range(0, 40).map((i) => (i * 17) % 23 + 1) } },
  ],
  large: [1000, 50000],
  random(r, size) {
    const n = size ?? r.int(1, 8), top = size === undefined ? r.pick([3, 10, 16]) : 1000000
    return { points: r.list(n, () => r.int(1, top)) }
  },
  worst: (n) => ({ points: range(0, n).map((i) => 1000000 - n + 1 + i) }),

  approaches: [
    {
      id: 'look-back-through-all-games',
      name: 'Look back through all earlier games',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Game 1 looks at one game, game 2 at two, the last one at n − 1. Together that is about n² / 2.',
      idea: ['For each game go through all that were played before and count those with more points. The place is one more than this count.'],
      right: 'This is the definition of the place, word for word. Games with equally many points are not counted, so they share a place. Later games are never looked at.',
      use: 'For a few thousand games it is quick enough. It is also a good check for the other ways.',
      views: { board: BOARD },
      *steps({ points }) {
        const places = points.map(() => null), draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, board: board(points, places, tone) })
        yield draw('begin', 'The place of a game is 1 plus the number of better games before it. So look at all of these for each game.')
        for (const [i, p] of points.entries()) {
          const better = range(0, i).filter((j) => points[j] > p), rest = range(0, i).filter((j) => points[j] <= p)
          places[i] = better.length + 1
          yield draw(better.length ? ['game', 'count', 'more', 'place'] : ['game', 'count', 'place'], i === 0 ? `Game 0 has ${p}. There is no game before it, so it is on place 1.` : `Game ${i} has ${p}. ${better.length ? `Before it ${better.length === 1 ? 'only ' : ''}${list(better.map((j) => points[j]))} ${better.length === 1 ? 'was' : 'were'} more, that is ${better.length} of ${i}` : `None of the ${i === 1 ? 'games' : `${i} games`} before it had more`}. Place ${better.length + 1}.`, { now: [[0, i]], bad: better.map((j) => [0, j]), kept: rest.map((j) => [0, j]), good: [[1, i]] }, { i, better: better.length })
        }
        return places
      },
      code: {
        python: `
def places_shown(points):
    places = []                               #@ begin
    for i, p in enumerate(points):            #@ game
        better = 0
        for j in range(i):
            if points[j] > p:                 #@ count
                better += 1                   #@ more
        places.append(better + 1)             #@ place
    return places
`,
        js: `
function placesShown(points) {
  const places = [];                          //@ begin
  for (let i = 0; i < points.length; i++) {   //@ game
    let better = 0;
    for (let j = 0; j < i; j++) {
      if (points[j] > points[i]) better++;    //@ count more
    }
    places.push(better + 1);                  //@ place
  }
  return places;
}
`,
        java: `
class Solution {
  static int[] placesShown(int[] points) {
    int[] places = new int[points.length];    //@ begin
    for (int i = 0; i < points.length; i++) { //@ game
      int better = 0;
      for (int j = 0; j < i; j++) {
        if (points[j] > points[i]) better++;  //@ count more
      }
      places[i] = better + 1;                 //@ place
    }
    return places;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placesShown(const vector<int>& points) {
  vector<int> places;                         //@ begin
  for (size_t i = 0; i < points.size(); i++) {   //@ game
    int better = 0;
    for (size_t j = 0; j < i; j++) {
      if (points[j] > points[i]) better++;    //@ count more
    }
    places.push_back(better + 1);             //@ place
  }
  return places;
}
`,
      },
    },
    {
      id: 'keep-a-sorted-list',
      name: 'Keep a sorted list of the best',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Finding the place takes only log₂ n comparisons. But all worse games have to move down by one, and if every game is the best so far, that is all of them.',
      idea: [
        'Keep all games of the day in a list, the best on top. In a sorted list nothing has to be counted: whoever stands at position 2 has two better ones above.',
        'Find the first position whose points are not more than the new ones. Halve the range each time, as in a dictionary.',
        'Put the new game there. Everything from this position on moves down by one.',
      ],
      right: 'All games above the position found have more points, all from there on have as many or fewer. So the position, counted from 0, is just the number of better games. After putting the new one in there, the list is sorted again.',
      use: 'When the list itself is to be shown, like the ten best of the day. Moving entries in memory is very fast, so this is good up to about a hundred thousand games.',
      views: { best: { type: 'row', label: 'all games so far, the best first' }, board: BOARD },
      *steps({ points }) {
        const places = points.map(() => null), best = []
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars, best: { cells: best, tone }, board: board(points, places, marks) })
        yield draw('begin', 'If all earlier games are sorted, the best first, then the place can be read off from where the new game belongs.')
        for (const [i, p] of points.entries()) {
          const at = best.filter((x) => x > p).length
          if (best.length) yield draw('find', `Game ${i} has ${p}. ${at === 0 ? 'No game is better, so it belongs to the top' : at === best.length ? 'All games are better, so it belongs to the end' : `The first ${at === 1 ? 'one is' : `${at} are`} better, position ${at} is not`}. ${at === best.length ? 'Nothing has to move.' : `${best.length - at === 1 ? 'One game moves' : `${best.length - at} games move`} down for it.`}`, { bad: range(0, at), now: at < best.length ? [at] : [], pair: range(at + 1, best.length) }, { now: [[0, i]] }, { i, position: at })
          best.splice(at, 0, p)
          places[i] = at + 1
          yield draw(['put', 'place'], `${best.length === 1 ? `Game 0 has ${p}. The list is empty, so it is on top` : `Put the ${p} at position ${at}`}. ${betterText(at)}, so the place is ${at + 1}.`, { good: [at], bad: range(0, at) }, { now: [[0, i]], good: [[1, i]] }, { i, position: at })
        }
        return places
      },
      code: {
        python: `
def places_shown(points):
    best, places = [], []                     #@ begin
    for p in points:
        low, high = 0, len(best)
        while low < high:
            middle = (low + high) // 2
            if best[middle] > p:              #@ find
                low = middle + 1              #@ find
            else:
                high = middle                 #@ find
        best.insert(low, p)                   #@ put
        places.append(low + 1)                #@ place
    return places
`,
        js: `
function placesShown(points) {
  const best = [], places = [];               //@ begin
  for (const p of points) {
    let low = 0, high = best.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (best[middle] > p) low = middle + 1; //@ find
      else high = middle;                     //@ find
    }
    for (let i = best.length; i > low; i--) best[i] = best[i - 1];
    best[low] = p;                            //@ put
    places.push(low + 1);                     //@ place
  }
  return places;
}
`,
        java: `
class Solution {
  static int[] placesShown(int[] points) {
    int[] best = new int[points.length], places = new int[points.length];   //@ begin
    for (int count = 0; count < points.length; count++) {
      int p = points[count], low = 0, high = count;
      while (low < high) {
        int middle = (low + high) / 2;
        if (best[middle] > p) low = middle + 1;   //@ find
        else high = middle;                   //@ find
      }
      for (int i = count; i > low; i--) best[i] = best[i - 1];
      best[low] = p;                          //@ put
      places[count] = low + 1;                //@ place
    }
    return places;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placesShown(const vector<int>& points) {
  vector<int> best, places;                   //@ begin
  for (int p : points) {
    int low = 0, high = best.size();
    while (low < high) {
      int middle = (low + high) / 2;
      if (best[middle] > p) low = middle + 1; //@ find
      else high = middle;                     //@ find
    }
    best.insert(best.begin() + low, p);       //@ put
    places.push_back(low + 1);                //@ place
  }
  return places;
}
`,
      },
    },
    {
      id: 'fenwick-tree-over-the-points',
      name: 'Fenwick tree over the points',
      time: 'O(V + n log V)', space: 'O(V)',
      cost: 'V is the largest number of points. Each game looks at 20 cells at most and changes 20 at most, even with a million points. The list with V cells is set up once.',
      idea: [
        'Do not sort the games but count them: how many had 1 point, how many had 2, and so on. The games that are not better are those with 1 up to p points. All others before are better.',
        'So we need sums over the beginning of a list of counts, and after every game one count changes. A Fenwick tree does both quickly.',
        'Its cell `i` counts the games in a stretch of points that ends at `i`. The lowest 1 of `i` in binary is the length: cell 5 = 101 counts only games with 5 points, cell 4 = 100 those with 1 to 4.',
        'To count up to p, take cell p, subtract the lowest 1, take that cell, until 0 is reached. To enter a game, start at p and add the lowest 1 each time.',
      ],
      right: 'The cells for a count follow each other without gap or overlap from p back to 1, so every game with at most p points is counted once. Entering a game changes exactly those cells whose stretch contains p. As a game is entered only after its place was read, it is compared with earlier games only.',
      use: 'When results arrive without end and a place is wanted at once. If the points can be much larger or have decimals, first replace them by their positions in the sorted list.',
      views: { cells: { type: 'intervals', label: 'games counted by each cell, over the points' }, board: BOARD },
      *steps({ points }) {
        const V = Math.max(...points), cell = Array(V + 1).fill(0), places = points.map(() => null), small = V <= 16, top = Math.floor(Math.log2(V))
        const down = (i) => { const out = []; for (; i > 0; i -= lowest(i)) out.push(i); return out }
        const up = (i) => { const out = []; for (; i <= V; i += lowest(i)) out.push(i); return out }
        const covers = (i) => (lowest(i) === 1 ? `${i}` : `${i - lowest(i) + 1} to ${i}`)
        const draw = (at, say, touched, tone, marks = {}, vars = {}) => {
          const shown = small ? range(1, V + 1) : touched
          return { at, say, vars, cells: { bars: shown.map((i) => [i - lowest(i), i, `${cell[i]}`]), row: shown.map((i) => top - Math.log2(lowest(i))), tone: tone ? { [tone]: touched.map((i) => shown.indexOf(i)) } : {} }, board: board(points, places, marks) }
        }
        yield draw('begin', `Each bar is one cell and counts the games whose points lie below it on the scale. No game was played yet.${small ? '' : ` Of the ${V} cells only those in use are drawn.`}`, small ? [] : [V], null)
        for (const [i, p] of points.entries()) {
          const take = down(p), upto = take.reduce((s, c) => s + cell[c], 0), better = i - upto
          places[i] = better + 1
          yield draw(['count', 'place'], i === 0 ? `Game 0 has ${p}. No game is counted yet, so nobody was better. Place 1.` : `Game ${i} has ${p}. The green cells count all games with 1 to ${p} points: ${adds(take.length < 6 ? take.map((c) => cell[c]) : [upto])}. ${better ? `So ${i} − ${upto} = ${better} of the ${i} before ${better === 1 ? 'was' : 'were'} better` : `That is every game before it, so none was better`}. Place ${better + 1}.`, take, 'good', { now: [[0, i]], good: [[1, i]], kept: range(0, i).filter((j) => points[j] <= p).map((j) => [0, j]), bad: range(0, i).filter((j) => points[j] > p).map((j) => [0, j]) }, { i, p, upto })
          const enter = up(p)
          for (const c of enter) cell[c]++
          yield draw('enter', `Now enter the ${p}. ${enter.length === 1 ? `Only cell ${p} contains it` : enter.length < 6 ? `Cells ${list(enter)} contain it` : `${enter.length} cells contain it, from cell ${p} to ${enter.at(-1)}`}, ${enter.length === 1 ? 'it' : 'each'} counts one more. The others stay as they are.`, enter, 'now', { now: [[0, i]] }, { i, p })
        }
        return places
      },
      code: {
        python: `
def places_shown(points):
    top = max(points)
    cell = [0] * (top + 1)                    #@ begin
    places = []
    for i, p in enumerate(points):
        up_to, c = 0, p
        while c > 0:
            up_to += cell[c]                  #@ count
            c -= c & -c
        places.append(i - up_to + 1)          #@ place
        c = p
        while c <= top:
            cell[c] += 1                      #@ enter
            c += c & -c
    return places
`,
        js: `
function placesShown(points) {
  let top = 0;
  for (const p of points) top = Math.max(top, p);
  const cell = new Int32Array(top + 1);       //@ begin

  return points.map((p, i) => {
    let upTo = 0;
    for (let c = p; c > 0; c -= c & -c) upTo += cell[c];   //@ count
    for (let c = p; c <= top; c += c & -c) cell[c]++;      //@ enter
    return i - upTo + 1;                      //@ place
  });
}
`,
        java: `
class Solution {
  static int[] placesShown(int[] points) {
    int top = 0;
    for (int p : points) top = Math.max(top, p);
    int[] cell = new int[top + 1], places = new int[points.length];   //@ begin

    for (int i = 0; i < points.length; i++) {
      int upTo = 0;
      for (int c = points[i]; c > 0; c -= c & -c) upTo += cell[c];    //@ count
      places[i] = i - upTo + 1;               //@ place
      for (int c = points[i]; c <= top; c += c & -c) cell[c]++;       //@ enter
    }
    return places;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> placesShown(const vector<int>& points) {
  int top = *max_element(points.begin(), points.end());
  vector<int> cell(top + 1), places;          //@ begin
  for (int p : points) {
    int upTo = 0, before = places.size();
    for (int c = p; c > 0; c -= c & -c) upTo += cell[c];   //@ count
    places.push_back(before - upTo + 1);      //@ place
    for (int c = p; c <= top; c += c & -c) cell[c]++;      //@ enter
  }
  return places;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts equal points as better',
      js: `
function placesShown(points) {
  return points.map((p, i) => {
    let better = 0;
    for (let j = 0; j < i; j++) if (points[j] >= p) better++;
    return better + 1;
  });
}
`,
    },
    {
      name: 'Compares with later games as well',
      js: `
function placesShown(points) {
  const sorted = [...points].sort((a, b) => b - a);
  const first = new Map();
  sorted.forEach((p, i) => { if (!first.has(p)) first.set(p, i + 1); });
  return points.map((p) => first.get(p));
}
`,
    },
    {
      name: 'Counts each better number of points only once',
      js: `
function placesShown(points) {
  const seen = new Set();
  return points.map((p) => {
    let better = 0;
    for (const x of seen) if (x > p) better++;
    seen.add(p);
    return better + 1;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Ranking equal results one after the other', text: 'If two games have the same points, neither is better. Count only those with strictly more. In the tree: count up to p, not up to p − 1.', wrong: 'Counts equal points as better', shows: { points: [6, 6] } },
    { title: 'Sorting everything at the start', text: 'The sorted list of all games gives the places at the end of the day. But the machine shows the place right after a game, and later ones are not known then.', wrong: 'Compares with later games as well', shows: { points: [4, 9] } },
    { title: 'Numbering only the different results', text: 'If two games share place 1, the next one is on place 3, because two games are better. Whoever counts each number of points only once gets place 2 here.', wrong: 'Counts each better number of points only once', shows: { points: [8, 8, 5] } },
    { title: 'Entering the game before asking', text: 'If a game is entered first, it is found when counting up to its own points. Then i − count is too small by one. Ask first and enter afterwards, or take it into account.' },
  ],
  questions: [
    { q: 'What does one cell of this Fenwick tree stand for?', a: 'For the number of games whose points lie in one stretch, for example from 9 to 12. The cell has the number of the end of its stretch, here 12, and the lowest 1 in binary gives the length: 12 = 1100, so 4.' },
    { q: 'Why not one count for each number of points, without a tree?', a: 'Then entering a game is one step, but for a place up to a million counts have to be added up. The other way round, with ready running totals, asking is one step and entering is slow. The tree needs about 20 steps for either.' },
    { q: 'What if the points have no upper limit?', a: 'If all games are known in advance, sort the different values and use their positions instead. If they really come one by one, a balanced search tree that counts its nodes does the same in O(log n).' },
    { q: 'What is the link to inversions?', a: 'An inversion is a pair in which the larger number comes first. The better games before each game are just such pairs. So the sum of all places minus n is the number of inversions of the list.' },
    { q: 'Would two heaps or a hash map help?', a: 'No. A heap knows only the best one, a hash map only how often a certain number of points occurred. The question is how many are larger, and for that the values need an order.' },
  ],
  related: ['range-sums-while-values-change', 'the-k-th-number-still-in-the-row', 'cells-of-a-fenwick-tree-for-a-sum'],
}
