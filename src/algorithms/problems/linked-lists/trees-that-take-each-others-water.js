const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const treesOf = (n) => `${n} ${n === 1 ? 'tree' : 'trees'}`
const names = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)

export default {
  rank: 9020,
  title: 'Trees that take each other’s water',
  also: ['elimination rounds in a line', 'remove all at once each round', 'neighbours weaken each other simulation', 'who drops out in each round'],
  level: 'hard',
  sections: ['stacks-and-queues', 'arrays'],
  parts: { 'linked-lists': 'neighbours-that-change' },
  tags: ['linked list', 'queue', 'simulation'],
  topics: ['linked-lists', 'queues'],
  about: 'Every year the trees in a row take water from their neighbours, and the weak ones die together. Count how many die in each year.',

  task: [
    'Trees stand in a row, and their roots take water from each other. Every year each tree loses as much water as the two next to it drink, a tree at the end only as much as its one neighbour. Tree `i`, counted from 0, drinks `drink[i]` litres a year and can stand a loss of up to `stand[i]` litres.',
    'A tree that loses **more** in a year than it can stand dies. All these trees die at the same moment, at the end of the year. Then the roots of the others reach across the gaps, and the trees on both sides of a gap are neighbours. In winter every tree recovers, so each year counts for itself.',
    'It is over after the first year in which no tree dies. Return how many trees died in each year before that one. If none dies at all, the list is empty.',
  ],
  call: {
    name: 'dyingEachYear',
    takes: {
      drink: { type: 'int[]', label: 'Litres each tree drinks', min: 0, max: 2000000000, least: 1, upTo: 200000, most: 8 },
      stand: { type: 'int[]', label: 'Loss each tree can stand', min: 0, max: 2000000000, least: 1, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid: ({ drink, stand }) => (drink.length === stand.length ? undefined : 'Every tree drinks something and can stand something, so both lists have the same length.'),
  },
  examples: [
    { in: { drink: [2, 5, 8, 4, 8, 9, 1], stand: [12, 7, 14, 3, 15, 13, 15] }, out: [2, 1], why: 'Counted from 0, tree 1 loses 2 + 8 = 10 and can stand 7, tree 3 loses 16 and can stand 3. They die together. Now tree 4 stands beside 2 and 5 and loses 8 + 9 = 17, more than its 15. In the third year no tree dies.' },
    { in: { drink: [4, 4, 4, 4], stand: [1, 1, 1, 1] }, out: [4], why: 'Every tree loses too much in the first year, also the two at the ends. That a neighbour dies as well helps none of them: it happens at the same moment.' },
    { in: { drink: [3, 9, 6], stand: [9, 9, 9] }, out: [], why: 'The trees lose 9, 9 and 9 litres. Each of them can stand exactly that much, so none dies.' },
  ],
  limits: [
    { is: '1 to 200,000 trees', so: 'It can take nearly as many years as there are trees. Looking at every tree in each year would be 20 billion looks.' },
    { is: 'Each number between 0 and 2,000,000,000', so: 'Two neighbours together can drink 4,000,000,000 litres. That does not fit into 32 bits.' },
  ],
  hints: [
    'Play a long row with a pencil. Which trees do you look at again in year 2, and for which can nothing have changed?',
    'Only a tree that has got a new neighbour can be in danger. Which trees get a new neighbour when one dies?',
    'Let every tree know the one before and the one behind it. Then a gap is closed without moving anything, and the two trees at its edges are the only ones to ask in the next year.',
  ],
  asks: {
    views: { trees: { type: 'grid', label: 'the trees in their row, counted from 0' } },
    *steps({ drink, stand }) {
      const draw = (say, loss, tone = {}) => ({ say, trees: { rows: [drink, loss, stand], top: drink.map((_, i) => i), left: ['drinks', 'loses', 'stands'], tone } })
      const none = drink.map(() => ''), off = (...cols) => cols.flatMap((c) => [[0, c], [1, c], [2, c]])
      yield draw('Seven trees, counted from 0. The top row is what each one drinks, the bottom row the loss it can stand.', none)
      yield draw('Trees 0 and 2 take water from tree 1: 2 + 8 = 10 litres. It can stand a loss of only 7.', ['', 10, '', '', '', '', ''], { pair: [[0, 0], [0, 2]], bad: [[2, 1], [1, 1]] })
      yield draw('No tree is dead yet. In this year tree 2 still loses water to 1 and 3: 9 litres, and it can stand 14.', ['', 10, 9, '', '', '', ''], { pair: [[0, 1], [0, 3]], good: [[2, 2], [1, 2]] })
      yield draw('At the end of the year 1 and 3 die, both at once. That makes 2.', [5, 10, 9, 16, 13, 9, 9], { bad: [[1, 1], [1, 3]] })
      yield draw('The roots reach across the gaps. Tree 4 stands between 2 and 5 now and loses 17 litres, more than 15.', ['', '', '', '', 17, '', ''], { gone: off(1, 3), pair: [[0, 2], [0, 5]], bad: [[2, 4], [1, 4]] })
      yield draw('So 1 tree dies in year 2. In year 3 none does, and it is over. Return 2, 1.', [8, '', 11, '', '', 9, 9], { gone: off(1, 3, 4) })
    },
  },
  hidden: [
    { name: 'A tree alone', in: { drink: [7], stand: [0] }, breaks: 'Code that lets a tree die of a loss it can just stand. This one has no neighbour: it loses 0 litres, and it can stand 0.', catches: ['Lets a tree die of a loss it can just stand'] },
    { name: 'Between two gaps', in: { drink: [9, 5, 2, 5, 9], stand: [20, 1, 12, 1, 20] }, breaks: 'A list of trees to ask without a check for doubles. The tree in the middle stands beside two gaps, is noted twice and then counted twice.', catches: ['Asks one tree twice'] },
    { name: 'The gap opens to the left', in: { drink: [1, 1, 1, 1, 9], stand: [5, 5, 5, 5, 20] }, breaks: 'Asking only the tree behind each gap. Here the last tree drinks a lot, and the row before it dies from the back to the front.', catches: ['Asks only the tree behind a gap'] },
    { name: 'They recover in winter', in: { drink: [3, 1, 9, 1, 3], stand: [9, 14, 1, 14, 9] }, breaks: 'Adding up what a tree has lost since the first year. Only the one in the middle dies. After it no tree loses more than 4 litres in one year.', catches: ['Lets the loss add up over the years'] },
    { name: 'All at once', in: { drink: [6, 6, 6, 6, 6], stand: [3, 3, 3, 3, 3] }, breaks: 'Taking trees out during the year. Then the last one stands alone before it is asked, and nobody takes its water any more.', catches: ['Takes trees out during the year'] },
    { name: 'Two that drink a lot', in: { drink: [2000000000, 0, 2000000000], stand: [0, 2000000000, 5] }, breaks: 'Adding two amounts in 32 bits. 4,000,000,000 becomes a negative number there, and the tree in the middle lives on.', catches: ['Adds two drinkers in 32 bits'] },
    { name: 'Largest size, one in each year', size: 200000, make: 'worst', want: ({ drink }) => Array(drink.length - 1).fill(1), breaks: 'Asking the whole row again in every year. Each year begins with one tree less, and trees die in 199,999 years.', catches: ['look-at-all'] },
    { name: 'Largest size, from the back', size: 200000, make: (r, n) => ({ drink: range(0, n).map((i) => (i === n - 1 ? 10 : 1)), stand: range(0, n).map((i) => (i === n - 1 ? 100 : 5)) }), want: ({ drink }) => Array(drink.length - 1).fill(1), breaks: 'Asking every tree in each year, and also going on only to the right. Here the trees die one by one from the back to the front.', catches: ['look-at-all', 'Asks only the tree behind a gap'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Sums beyond 32 bits, a tree asked twice, one side of a gap forgotten: among so many trees and years each of these slips shows.', catches: ['look-at-all: python', 'Adds two drinkers in 32 bits', 'Asks one tree twice', 'Asks only the tree behind a gap'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n <= 8) return { drink: r.ints(n, 0, 9), stand: r.ints(n, r.pick([0, 3]), r.pick([8, 14])) }
    return { drink: r.list(n, () => r.int(0, r.chance(0.3) ? 2000000000 : 900000000)), stand: r.ints(n, 1100000000, 2000000000) }
  },
  worst: (n) => ({ drink: range(0, n).map((i) => (i ? 1 : 10)), stand: range(0, n).map((i) => (i ? 5 : 100)) }),

  approaches: [
    {
      id: 'look-at-all',
      name: 'Ask the whole row in every year',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One year costs as many looks as trees are left. If a single tree dies each time, there are n years: for 200,000 trees 20 billion looks.',
      idea: 'Keep the row of the living trees. In each year ask every tree what its left and its right neighbour drink, and write the ones that live on into a new row. No tree leaves the old row before all have been asked. When the new row is as long as the old one, it is over.',
      right: 'It goes through the years word for word. All trees are judged by the same row, and only then the new row takes its place, so dying at the same moment is kept.',
      use: 'When few years are expected or the row is short. In a row by chance most trees die in the first years, and then it is quick as well.',
      views: { trees: { type: 'grid', label: 'trees, counted from 0' }, counts: { type: 'row', label: 'died in each year', index: false } },
      *steps({ drink, stand }) {
        const n = drink.length, counts = [], gone = [], off = () => gone.flatMap((c) => [[0, c], [1, c], [2, c]])
        const rowView = (loss, tone) => ({ rows: [drink, loss, stand], top: range(0, n), left: ['drinks', 'loses', 'stands'], tone: { gone: off(), ...tone } })
        const empty = drink.map(() => '')
        let row = range(0, n), looks = 0
        yield { at: 'begin', say: n === 1 ? 'One tree stands there alone.' : `All ${n} trees stand in the row.`, vars: {}, trees: rowView(empty), counts: { cells: [] } }
        for (;;) {
          const loss = [...empty]
          row.forEach((i, k) => { loss[i] = (k ? drink[row[k - 1]] : 0) + (k + 1 < row.length ? drink[row[k + 1]] : 0) })
          const dry = row.filter((i) => loss[i] > stand[i])
          looks += row.length
          yield { at: ['ask', ...(dry.length < row.length ? ['stay'] : [])], say: `Year ${counts.length + 1}: ask ${row.length === 1 ? 'the only tree' : row.length === 2 ? 'both trees' : `all ${row.length} trees`}. ${dry.length ? `The loss is too much for ${names(dry)}.` : 'No tree loses too much.'}`, vars: { row: row.length, looks }, trees: rowView(loss, { now: row.filter((i) => !dry.includes(i)).map((i) => [1, i]), bad: dry.flatMap((i) => [[2, i], [1, i]]) }), counts: { cells: [...counts] } }
          if (!dry.length) break
          gone.push(...dry)
          row = row.filter((i) => !dry.includes(i))
          counts.push(dry.length)
          yield { at: 'count', say: `${treesOf(dry.length)} ${dry.length === 1 ? 'dies' : 'die'}. The next year begins with ${row.length ? `a row of ${row.length}` : 'no tree at all'}.`, vars: { row: row.length, looks }, trees: rowView(empty), counts: { cells: [...counts], tone: { good: [counts.length - 1] } } }
          if (!row.length) break
        }
        yield { at: 'end', say: `No tree dies any more, after ${looks} ${looks === 1 ? 'look' : 'looks'}. Return the counts.`, vars: {}, trees: rowView(empty), counts: { cells: [...counts], tone: { good: range(0, counts.length) } } }
        return counts
      },
      code: {
        python: `
def dying_each_year(drink, stand):
    row, counts = list(range(len(drink))), []            #@ begin
    while True:
        rest = []
        for k, i in enumerate(row):                      #@ ask
            left = drink[row[k - 1]] if k > 0 else 0     #@ ask
            right = drink[row[k + 1]] if k + 1 < len(row) else 0   #@ ask
            if left + right <= stand[i]:                 #@ ask
                rest.append(i)                           #@ stay
        if len(rest) == len(row):
            return counts                                #@ end
        counts.append(len(row) - len(rest))              #@ count
        row = rest                                       #@ count
`,
        js: `
function dyingEachYear(drink, stand) {
  const counts = [];
  let row = drink.map((_, i) => i);                      //@ begin
  while (true) {
    const rest = [];
    for (let k = 0; k < row.length; k++) {               //@ ask
      const left = k > 0 ? drink[row[k - 1]] : 0;        //@ ask
      const right = k + 1 < row.length ? drink[row[k + 1]] : 0;   //@ ask
      if (left + right <= stand[row[k]]) rest.push(row[k]);        //@ ask stay
    }
    if (rest.length === row.length) return counts;       //@ end
    counts.push(row.length - rest.length);               //@ count
    row = rest;                                          //@ count
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] dyingEachYear(int[] drink, int[] stand) {
    List<Integer> counts = new ArrayList<>();
    int size = drink.length;
    int[] row = new int[size];
    for (int i = 0; i < size; i++) row[i] = i;             //@ begin
    while (true) {
      int[] rest = new int[size];
      int kept = 0;
      for (int k = 0; k < size; k++) {                     //@ ask
        long left = k > 0 ? drink[row[k - 1]] : 0;         //@ ask
        long right = k + 1 < size ? drink[row[k + 1]] : 0;   //@ ask
        if (left + right <= stand[row[k]]) rest[kept++] = row[k];   //@ ask stay
      }
      if (kept == size) break;
      counts.add(size - kept);                             //@ count
      row = rest;                                          //@ count
      size = kept;                                         //@ count
    }
    return counts.stream().mapToInt(x -> x).toArray();     //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> dyingEachYear(vector<int>& drink, vector<int>& stand) {
  vector<int> row(drink.size()), counts;
  iota(row.begin(), row.end(), 0);                         //@ begin
  while (true) {
    vector<int> rest;
    for (size_t k = 0; k < row.size(); k++) {              //@ ask
      long long left = k > 0 ? drink[row[k - 1]] : 0;      //@ ask
      long long right = k + 1 < row.size() ? drink[row[k + 1]] : 0;   //@ ask
      if (left + right <= stand[row[k]]) rest.push_back(row[k]);       //@ ask stay
    }
    if (rest.size() == row.size()) return counts;          //@ end
    counts.push_back(row.size() - rest.size());            //@ count
    row = rest;                                            //@ count
  }
}
`,
      },
    },
    {
      id: 'ask-at-the-gaps',
      name: 'Ask only beside the gaps',
      time: 'O(n)', space: 'O(n)',
      cost: 'The first year asks n trees. After that each tree that dies causes two questions at most, and every tree dies only once. So all years together are at most 3n questions.',
      idea: [
        'What a tree loses depends only on its two neighbours. If both are the same as in the year before, it loses the same amount, and it could stand that. So from the second year on only trees with a new neighbour are of interest: those at the edges of a gap.',
        'Let each tree know the one before and the one behind it. When a tree dies, these two are tied together, and nothing has to move up. Exactly these two go onto the list for the next year.',
        'Judge the whole list first and take the trees out afterwards. And since one tree can stand between two gaps, note for each one in which year it was written down, so that it gets onto the list only once.',
      ],
      right: 'Say a tree dies in year r, with r larger than 1. In year r − 1 it lived on, so it lost less then than now. The loss can only change with a neighbour, so one of its neighbours died at the end of year r − 1. When that one was taken out, this tree was tied to the far side of the gap and written down. So no tree that has to die is ever missed, and an empty list means that it is over.',
      use: 'Whenever a step changes little and the next step can only matter near the change: falling rows, games on a board, waiting jobs.',
      views: { trees: { type: 'grid', label: 'trees, counted from 0' }, counts: { type: 'row', label: 'died in each year', index: false } },
      *steps({ drink, stand }) {
        const n = drink.length, counts = [], gone = Array(n).fill(false)
        const before = range(0, n).map((i) => i - 1), after = range(0, n).map((i) => (i + 1 < n ? i + 1 : -1))
        const off = () => range(0, n).filter((c) => gone[c]).flatMap((c) => [[0, c], [1, c], [2, c]])
        const view = (loss, tone = {}, arrows) => ({ rows: [drink, loss, stand], top: range(0, n), left: ['drinks', 'loses', 'stands'], tone: { gone: off(), ...tone }, ...(arrows ? { arrows } : {}) })
        const empty = drink.map(() => '')
        const beside = (i) => [before[i], after[i]].filter((j) => j >= 0)
        let ask = range(0, n), asked = 0
        yield { at: 'begin', say: `Each tree knows the one before and the one behind it. In year 1 ${n === 1 ? 'the only tree' : n === 2 ? 'both trees' : `all ${n} trees`} must be asked.`, vars: { ask: names(ask) }, trees: view(empty), counts: { cells: [] } }
        for (;;) {
          const loss = [...empty]
          for (const i of ask) loss[i] = beside(i).reduce((sum, j) => sum + drink[j], 0)
          asked += ask.length
          const dry = ask.filter((i) => loss[i] > stand[i]), fine = ask.filter((i) => loss[i] <= stand[i])
          const arrows = counts.length && dry.length < 3 ? dry.flatMap((i) => beside(i).map((j) => [[0, j], [1, i]])) : undefined
          const one = dry.length === 1 && counts.length ? ` Tree ${dry[0]} loses ${loss[dry[0]]} to ${names(beside(dry[0]))} and can stand ${stand[dry[0]]}.` : ''
          const left = gone.filter((x) => !x).length
          yield { at: 'judge', say: `Year ${counts.length + 1}: ${!ask.length ? 'no tree is left to be asked.' : counts.length ? `ask ${names(ask)}${ask.length < left ? `, not all ${left}` : ''}.` : 'ask every tree.'}${one || (dry.length ? ` The loss is too much for ${names(dry)}.` : ask.length ? ' No tree loses too much.' : '')}`, vars: { asked }, trees: view(loss, { now: fine.map((i) => [1, i]), bad: dry.flatMap((i) => [[2, i], [1, i]]) }, arrows), counts: { cells: [...counts] } }
          if (!dry.length) break
          counts.push(dry.length)
          for (const i of dry) {
            gone[i] = true
            if (before[i] >= 0) after[before[i]] = after[i]
            if (after[i] >= 0) before[after[i]] = before[i]
          }
          ask = [...new Set(dry.flatMap(beside).filter((j) => !gone[j]))]
          yield { at: ['count', 'leave', 'next', ...(ask.length ? ['note'] : [])], say: `${treesOf(dry.length)} ${dry.length === 1 ? 'dies' : 'die'} and the gap${dry.length === 1 ? '' : 's'} close${dry.length === 1 ? 's' : ''}. ${ask.length ? `Only ${names(ask)} ${ask.length === 1 ? 'has' : 'have'} a new neighbour.` : 'No tree is left.'}`, vars: { asked, ask: ask.length ? names(ask) : '' }, trees: view(empty, { pair: ask.map((i) => [0, i]) }), counts: { cells: [...counts], tone: { good: [counts.length - 1] } } }
        }
        yield { at: 'end', say: `It is over after ${asked} ${asked === 1 ? 'question' : 'questions'}. Return the counts.`, vars: { asked }, trees: view(empty), counts: { cells: [...counts], tone: { good: range(0, counts.length) } } }
        return counts
      },
      code: {
        python: `
def dying_each_year(drink, stand):
    n = len(drink)
    thirst, limit = [0] + drink + [0], [0] + stand + [0]   #@ begin
    before = list(range(-1, n + 1))                        #@ begin
    after = list(range(1, n + 3))                          #@ begin
    gone = [True] + [False] * n + [True]                   #@ begin
    noted, ask, counts = [0] * (n + 2), list(range(1, n + 1)), []   #@ begin
    while True:
        dry = [i for i in ask                              #@ judge
               if thirst[before[i]] + thirst[after[i]] > limit[i]]   #@ judge
        if not dry:
            return counts                                  #@ end
        counts.append(len(dry))                            #@ count
        for i in dry:                                      #@ leave
            gone[i] = True                                 #@ leave
            after[before[i]] = after[i]                    #@ leave
            before[after[i]] = before[i]                   #@ leave
        ask = []                                           #@ next
        for i in dry:                                      #@ next
            for j in (before[i], after[i]):                #@ next
                if not gone[j] and noted[j] < len(counts):   #@ next
                    noted[j] = len(counts)                 #@ note
                    ask.append(j)                          #@ note
`,
        js: `
function dyingEachYear(drink, stand) {
  const n = drink.length, counts = [];
  const thirst = [0, ...drink, 0], limit = [0, ...stand, 0];           //@ begin
  const before = thirst.map((_, i) => i - 1);                          //@ begin
  const after = thirst.map((_, i) => i + 1);                           //@ begin
  const gone = thirst.map((_, i) => i === 0 || i === n + 1);           //@ begin
  const noted = Array(n + 2).fill(0);                                  //@ begin
  let ask = drink.map((_, i) => i + 1);                                //@ begin
  while (true) {
    const dry = ask.filter((i) => thirst[before[i]] + thirst[after[i]] > limit[i]);   //@ judge
    if (!dry.length) return counts;                                    //@ end
    counts.push(dry.length);                                           //@ count
    for (const i of dry) {                                             //@ leave
      gone[i] = true;                                                  //@ leave
      after[before[i]] = after[i];                                     //@ leave
      before[after[i]] = before[i];                                    //@ leave
    }
    ask = [];                                                          //@ next
    for (const i of dry) {                                             //@ next
      for (const j of [before[i], after[i]]) {                         //@ next
        if (gone[j] || noted[j] === counts.length) continue;           //@ next
        noted[j] = counts.length;                                      //@ note
        ask.push(j);                                                   //@ note
      }
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] dyingEachYear(int[] drink, int[] stand) {
    int n = drink.length;
    long[] thirst = new long[n + 2];                                   //@ begin
    int[] before = new int[n + 2], after = new int[n + 2], noted = new int[n + 2];
    boolean[] gone = new boolean[n + 2];
    gone[0] = gone[n + 1] = true;                                      //@ begin
    List<Integer> ask = new ArrayList<>(), counts = new ArrayList<>();
    for (int i = 0; i <= n + 1; i++) {                                 //@ begin
      before[i] = i - 1;                                               //@ begin
      after[i] = i + 1;                                                //@ begin
      if (gone[i]) continue;                                           //@ begin
      thirst[i] = drink[i - 1];                                        //@ begin
      ask.add(i);                                                      //@ begin
    }
    while (true) {
      List<Integer> dry = new ArrayList<>();
      for (int i : ask) {                                              //@ judge
        if (thirst[before[i]] + thirst[after[i]] > stand[i - 1]) dry.add(i);   //@ judge
      }
      if (dry.isEmpty()) break;
      counts.add(dry.size());                                          //@ count
      for (int i : dry) {                                              //@ leave
        gone[i] = true;                                                //@ leave
        after[before[i]] = after[i];                                   //@ leave
        before[after[i]] = before[i];                                  //@ leave
      }
      ask = new ArrayList<>();                                         //@ next
      for (int i : dry) {                                              //@ next
        for (int j : new int[] {before[i], after[i]}) {                //@ next
          if (gone[j] || noted[j] == counts.size()) continue;          //@ next
          noted[j] = counts.size();                                    //@ note
          ask.add(j);                                                  //@ note
        }
      }
    }
    return counts.stream().mapToInt(x -> x).toArray();                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> dyingEachYear(vector<int>& drink, vector<int>& stand) {
  int n = drink.size();
  vector<long long> thirst(n + 2);                                     //@ begin
  vector<int> before(n + 2), after(n + 2), noted(n + 2), ask, counts;
  vector<bool> gone(n + 2);
  gone[0] = gone[n + 1] = true;                                        //@ begin
  for (int i = 0; i <= n + 1; i++) {                                   //@ begin
    before[i] = i - 1;                                                 //@ begin
    after[i] = i + 1;                                                  //@ begin
    if (gone[i]) continue;                                             //@ begin
    thirst[i] = drink[i - 1];                                          //@ begin
    ask.push_back(i);                                                  //@ begin
  }
  while (true) {
    vector<int> dry;
    for (int i : ask) {                                                //@ judge
      if (thirst[before[i]] + thirst[after[i]] > stand[i - 1]) dry.push_back(i);   //@ judge
    }
    if (dry.empty()) return counts;                                    //@ end
    counts.push_back(dry.size());                                      //@ count
    for (int i : dry) {                                                //@ leave
      gone[i] = true;                                                  //@ leave
      after[before[i]] = after[i];                                     //@ leave
      before[after[i]] = before[i];                                    //@ leave
    }
    ask.clear();                                                       //@ next
    for (int i : dry) {                                                //@ next
      for (int j : {before[i], after[i]}) {                            //@ next
        if (gone[j] || noted[j] == (int)counts.size()) continue;       //@ next
        noted[j] = counts.size();                                      //@ note
        ask.push_back(j);                                              //@ note
      }
    }
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes trees out during the year',
      js: `
function dyingEachYear(drink, stand) {
  const n = drink.length, counts = [];
  const thirst = [0, ...drink, 0], limit = [0, ...stand, 0];
  const before = thirst.map((_, i) => i - 1), after = thirst.map((_, i) => i + 1);
  while (true) {
    let died = 0;
    for (let i = after[0]; i <= n; i = after[i]) {
      if (thirst[before[i]] + thirst[after[i]] <= limit[i]) continue;
      after[before[i]] = after[i];
      before[after[i]] = before[i];
      died++;
    }
    if (!died || counts.length > 30000) return counts;
    counts.push(died);
  }
}
`,
    },
    {
      name: 'Asks one tree twice',
      js: `
function dyingEachYear(drink, stand) {
  const n = drink.length, counts = [];
  const thirst = [0, ...drink, 0], limit = [0, ...stand, 0];
  const before = thirst.map((_, i) => i - 1), after = thirst.map((_, i) => i + 1);
  const gone = thirst.map((_, i) => i === 0 || i === n + 1);
  let ask = drink.map((_, i) => i + 1);
  while (true) {
    const dry = ask.filter((i) => thirst[before[i]] + thirst[after[i]] > limit[i]);
    if (!dry.length) return counts;
    counts.push(dry.length);
    for (const i of dry) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = [];
    for (const i of dry) for (const j of [before[i], after[i]]) if (!gone[j]) ask.push(j);
  }
}
`,
    },
    {
      name: 'Asks only the tree behind a gap',
      js: `
function dyingEachYear(drink, stand) {
  const n = drink.length, counts = [];
  const thirst = [0, ...drink, 0], limit = [0, ...stand, 0];
  const before = thirst.map((_, i) => i - 1), after = thirst.map((_, i) => i + 1);
  const gone = thirst.map((_, i) => i === 0 || i === n + 1);
  let ask = drink.map((_, i) => i + 1);
  while (true) {
    const dry = ask.filter((i) => thirst[before[i]] + thirst[after[i]] > limit[i]);
    if (!dry.length) return counts;
    counts.push(dry.length);
    for (const i of dry) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = dry.map((i) => after[i]).filter((j) => !gone[j]);
  }
}
`,
    },
    {
      name: 'Lets the loss add up over the years',
      js: `
function dyingEachYear(drink, stand) {
  const counts = [], lost = drink.map(() => 0);
  let row = drink.map((_, i) => i);
  while (counts.length < 2000) {
    row.forEach((i, k) => { lost[i] += (k ? drink[row[k - 1]] : 0) + (k + 1 < row.length ? drink[row[k + 1]] : 0); });
    const rest = row.filter((i) => lost[i] <= stand[i]);
    if (rest.length === row.length) break;
    counts.push(row.length - rest.length);
    row = rest;
  }
  return counts;
}
`,
    },
    {
      name: 'Lets a tree die of a loss it can just stand',
      js: `
function dyingEachYear(drink, stand) {
  const n = drink.length, counts = [];
  const thirst = [0, ...drink, 0], limit = [0, ...stand, 0];
  const before = thirst.map((_, i) => i - 1), after = thirst.map((_, i) => i + 1);
  const gone = thirst.map((_, i) => i === 0 || i === n + 1);
  let ask = drink.map((_, i) => i + 1);
  while (true) {
    const dry = ask.filter((i) => thirst[before[i]] + thirst[after[i]] >= limit[i]);
    if (!dry.length) return counts;
    counts.push(dry.length);
    for (const i of dry) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = [...new Set(dry.flatMap((i) => [before[i], after[i]]))].filter((j) => !gone[j]);
  }
}
`,
    },
    {
      name: 'Adds two drinkers in 32 bits',
      js: `
function dyingEachYear(drink, stand) {
  const n = drink.length, counts = [];
  const thirst = [0, ...drink, 0], limit = [0, ...stand, 0];
  const before = thirst.map((_, i) => i - 1), after = thirst.map((_, i) => i + 1);
  const gone = thirst.map((_, i) => i === 0 || i === n + 1);
  let ask = drink.map((_, i) => i + 1);
  while (true) {
    const dry = ask.filter((i) => ((thirst[before[i]] + thirst[after[i]]) | 0) > limit[i]);
    if (!dry.length) return counts;
    counts.push(dry.length);
    for (const i of dry) { gone[i] = true; after[before[i]] = after[i]; before[after[i]] = before[i]; }
    ask = [...new Set(dry.flatMap((i) => [before[i], after[i]]))].filter((j) => !gone[j]);
  }
}
`,
      why: 'In JavaScript it takes a trick to get it wrong, in Java and C++ it happens by itself. It shows only when two neighbours drink more than 2,147,483,647 litres together.',
    },
  ],
  mistakes: [
    { title: 'Closing a gap in the middle of a year', text: 'Then the next tree loses water to one that stood two places away when the year began, or to none at all. First judge all, then take them out.', wrong: 'Takes trees out during the year', shows: { drink: [5, 5], stand: [2, 2] } },
    { title: 'Writing a tree down twice', text: 'A tree between two gaps has two new neighbours and is reached from both sides. Without a note it is asked twice, counted twice and taken out twice.', wrong: 'Asks one tree twice', shows: { drink: [8, 3, 1, 3, 8], stand: [20, 0, 10, 0, 20] } },
    { title: 'Looking in one direction only', text: 'The tree before the gap has a new neighbour as well. If you go through the row from left to right, it is easy to forget, because you have just passed it.', wrong: 'Asks only the tree behind a gap', shows: { drink: [1, 1, 1, 9], stand: [5, 5, 5, 20] } },
    { title: 'Carrying a loss into the next year', text: 'Every tree recovers in winter. What counts is the loss of one year, not the sum since the beginning.', wrong: 'Lets the loss add up over the years', shows: { drink: [2, 1, 9, 1, 2], stand: [9, 12, 1, 12, 9] } },
  ],
  questions: [
    { q: 'Why can a tree be in danger later if it was safe before?', a: 'When a neighbour that drinks little dies, one that drinks more may take its place. In the first example tree 4, counted from 0, first stands beside a 4 and later beside an 8. Safe in one year says nothing about the next.' },
    { q: 'Do I need a queue?', a: 'Two lists are enough: the one asked now and the one for the next year. A queue works too if each entry carries the number of its year, because all of one year must be judged before the first tree is taken out.' },
    { q: 'In how many years can trees die?', a: 'In up to n − 1 years. Put a tree that drinks a lot and can stand a lot at the front, and weak ones behind it: each year the next one stands beside the strong tree and dies.' },
    { q: 'Could the trees that live on at the end be found faster?', a: 'Not in general without going through the years, because which trees die depends on which died before. But as each tree dies only once, that costs no more than reading the input a few times.' },
  ],
  related: ['numbers-that-run-into-each-other', 'closest-earlier-value-for-every-day'],
}
