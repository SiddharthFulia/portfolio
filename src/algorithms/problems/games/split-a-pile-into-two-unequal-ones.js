const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const nuts = (n) => (n === 1 ? '1 nut' : `${n} nuts`)
const ways = (n) => (n === 1 ? '1 split' : `${n} splits`)
// All ways to cut a heap into two of different size, the smaller one first
const cuts = (heap) => upTo(Math.floor((heap - 1) / 2)).map((i) => [i + 1, heap - i - 1])
const worthsUpTo = (largest) => {
  const worth = [0]
  for (let size = 1; size <= largest; size++) { const seen = new Set(cuts(size).map(([a, b]) => worth[a] ^ worth[b])); worth[size] = 0; while (seen.has(worth[size])) worth[size]++ }
  return worth
}
// Heaps of one or two nuts never move again, so a table is written without them
const tidy = (heaps) => heaps.filter((h) => h > 2).sort((a, b) => a - b)
const nameOf = (table) => table.join(' ') || 'none'
const HEAPS = { type: 'row', label: 'nuts in each heap', index: false }
// The splits of one size with the worths of both parts and what they are together
const splitTable = (heap, worth, goal) => {
  const all = cuts(heap)
  return { rows: [all.map(([a, b]) => `${a}+${b}`), all.map(([a, b]) => `${worth[a]}^${worth[b]}`), all.map(([a, b]) => worth[a] ^ worth[b])], left: ['split', 'worths', 'both'], top: all.map(() => ''), tone: goal === undefined ? { pair: all.map((_, c) => [2, c]) } : { good: all.flatMap(([a, b], c) => ((worth[a] ^ worth[b]) === goal ? [[0, c], [1, c], [2, c]] : [])) } }
}

export default {
  rank: 23024,
  title: 'Split a pile into two unequal ones',
  known: ["Grundy's game", 'Sprague-Grundy theorem'],
  also: ['splitting game with unequal heaps', 'grundy numbers of a splitting game', 'mex and xor of two parts'],
  level: 'hard',
  sections: ['dp-sequences'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'dynamic programming', 'hash set', 'memoization'],
  topics: [],
  about: 'A turn cuts one heap of nuts into two of different size. Whoever cannot cut any more loses. How many first turns win for certain?',

  task: [
    'Walnuts lie on the table in heaps, and `heaps` says how many are in each. You and your brother take turns. In a turn you choose one heap and push it apart into two heaps that are **not** equally large. No nut leaves the table, and each part has at least one nut.',
    'So a heap of 1 or 2 nuts can never be split, and a heap of 4 only into 1 and 3. Whoever finds no heap that can be split loses.',
    'You begin, and your brother plays as well as possible. Return the number of first turns with which you can win for certain. Two turns are different if they split another heap or leave other sizes. Which part lies on the left does not matter.',
  ],
  call: {
    name: 'winningSplits',
    takes: { heaps: { type: 'int[]', label: 'Nuts in each heap', min: 1, max: 3000, least: 1, upTo: 1000, most: 4 } },
    gives: 'int',
  },
  examples: [
    { in: { heaps: [5, 6] }, out: 2, why: 'Two of the four possible turns win: the 5 into 2 and 3, or the 6 into 1 and 5. In the second case two heaps of 5 lie there, and you can copy each turn of your brother.' },
    { in: { heaps: [11] }, out: 2, why: 'Good are 1 and 10, and 4 and 7. The splits into 2 and 9, 3 and 8, 5 and 6 all lose.' },
    { in: { heaps: [4, 7] }, out: 0, why: 'Each of the four turns leaves a table from which your brother can win.' },
    { in: { heaps: [3, 2, 1] }, out: 1, why: 'Only the 3 can be split, into 1 and 2. That is the last turn of the game.' },
  ],
  limits: [
    { is: '1 to 1,000 heaps', so: 'All heaps together can be in far more states than any memory holds. So each heap has to be judged on its own.' },
    { is: '1 to 3,000 nuts in a heap', so: 'A heap of 3,000 has 1,499 splits. Looking at all splits of all sizes up to there is about 2 million looks.' },
  ],
  hints: [
    'Which heaps are lost if they lie there alone? Try 1 to 7. Then put two heaps together that are both won, such as 3 and 5. Is the table won?',
    'Give each size a number that says more than won or lost: the smallest one that none of its splits has. But a split leaves two heaps. What is the number of two heaps together?',
    'Two heaps side by side are worth the XOR of their numbers, just like two piles of stones. Work the numbers out from small sizes to large ones. Which number must the two new heaps have for the whole table to come to 0?',
  ],
  asks: {
    views: { heaps: HEAPS },
    *steps() {
      const show = (say, cells, tone = {}) => ({ say, heaps: { cells, tone } })
      yield show('Two heaps, one with 5 nuts and one with 6. It is your turn.', [5, 6])
      yield show('You may push the 6 apart into 2 and 4. All nuts stay on the table.', [5, 2, 4], { now: [1, 2] })
      yield show('Two parts of 3 are not allowed, because they are equally large.', [5, 3, 3], { bad: [1, 2] })
      yield show('With heaps of 1 and 2 only, nothing can be split any more. Whose turn it is then has lost.', [1, 2, 1, 2, 1, 2, 2], { gone: [0, 1, 2, 3, 4, 5, 6] })
      yield show('The 6 into 1 and 5 is a good first turn: whatever your brother does to one 5, you do to the other.', [5, 1, 5], { good: [0, 2] })
      yield show('The 5 into 2 and 3 wins as well, and the other two turns do not. Return 2.', [2, 3, 6], { good: [0, 1] })
    },
  },
  hidden: [
    { name: 'One nut', in: { heaps: [1] }, breaks: 'Code that looks for the first split without asking whether there is one.' },
    { name: 'Two nuts', in: { heaps: [2] }, breaks: 'Splitting 2 into 1 and 1. The parts would be equally large, so there is no turn at all.', catches: ['Allows equal halves'] },
    { name: 'Two heaps that are won alone', in: { heaps: [3, 3] }, breaks: 'Believing that one heap that is won makes the whole table won. Here the other 3 answers the first one.', catches: ['Asks each heap alone'] },
    { name: 'The worth is no size', in: { heaps: [8, 3] }, breaks: 'Taking the number of nuts for the worth, as with piles from which nuts are taken away.', catches: ['Plays as with piles of stones'] },
    { name: 'Four good splits of one heap', in: { heaps: [13, 3] }, breaks: 'Trusting the pattern 1, 0, 2 that the worths show from 3 to 12 nuts. At 13 it ends, and this table looks lost.', catches: ['Trusts the pattern 1, 0, 2', 'Counts one turn for each heap'] },
    { name: 'Two parts of equal worth', in: { heaps: [2, 9] }, breaks: 'Adding the worths of the two parts. 3 and 6 are worth 1 each, and side by side they cancel out.', catches: ['Adds the worths of two parts'] },
    { name: 'The parts in either order', in: { heaps: [9, 4, 1] }, breaks: 'Counting 1 and 8 once more as 8 and 1. That is the same turn.', catches: ['Counts each split twice'] },
    { name: 'One heap of 3,000', size: 3000, make: (r, n) => ({ heaps: [n] }), breaks: 'Following every game to its end. Even a single heap breaks up in more ways than can be counted.', catches: ['play-every-table', 'Trusts the pattern 1, 0, 2'] },
    { name: 'Most heaps, each size twice', size: 1000, make: (r, n) => { const half = r.ints(n >> 1, 1, 3000); return { heaps: r.shuffle([...half, ...half]) } }, want: () => 0, breaks: 'Any judgement by single heaps. Nearly all of them are won alone, but together they cancel out.', catches: ['play-every-table', 'Asks each heap alone'] },
    { name: 'Most heaps, by chance', size: 1000, make: (r, n) => ({ heaps: r.ints(n, 1, 3000) }), breaks: 'Keeping whole tables in memory. The worths of 3,000 sizes are enough to judge every one of them.', catches: ['play-every-table', 'Adds the worths of two parts', 'Counts each split twice'] },
    { name: 'Most heaps, all large', size: 1000, make: (r, n) => ({ heaps: [...Array(n - 1).fill(3000), 2999] }), breaks: 'Working out the worth of a size again for each heap. 1,000 times 2 million looks are too many.', catches: ['play-every-table'] },
  ],
  random: (r, n) => ({ heaps: n ? r.ints(n, 1, 3000) : r.ints(r.int(1, 3), 1, r.pick([6, 9, 13])) }),

  approaches: [
    {
      id: 'play-every-table',
      name: 'Play every table to the end',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)', growth: false,
      cost: 'With n nuts on the table there are about as many states as ways to write n as a sum of smaller numbers. For 30 nuts that is thousands, for 100 nuts 190 million.',
      idea: [
        'A table is lost if nothing can be split, or if every split gives the other one a table that is won. It is won if one split leads to a lost table.',
        'Write a function that tries all splits and asks itself about what comes out. Heaps of 1 and 2 are left out of the picture and the others sorted, so that equal tables are recognised. Each result is kept.',
        'For the answer try the first splits one by one, and count those that leave a lost table.',
      ],
      right: 'Each split makes one heap more, and the nuts do not get more, so every game ends. The function looks at all splits of all heaps and expects no mistake from either side. Leaving out heaps of 1 and 2 changes nothing, because nobody can use them.',
      use: 'For tables with about 30 nuts, and as a check for the quick way.',
      views: { table: { type: 'row', label: 'heaps that can still be split', index: false }, lost: { type: 'set', label: 'lost tables, the latest ones' } },
      *steps({ heaps }) {
        const known = new Map(), lost = []
        const latest = (look) => { const cells = lost.slice(-24); return { cells, tone: { now: cells.filter((x) => x === look) } } }
        const after = (table) => table.flatMap((h, i) => cuts(h).map(([a, b]) => [tidy([...table.slice(0, i), ...table.slice(i + 1), a, b]), h, a, b]))
        const show = (at, say, table, count, tone = {}, look) => ({ at, say, vars: { count }, table: { cells: table, tone }, lost: latest(look) })
        function* wins(table) {
          const key = nameOf(table)
          if (known.has(key)) return known.get(key)
          for (const [next] of after(table)) if (!(yield* wins(next))) { known.set(key, true); return true }
          known.set(key, false); lost.push(key)
          const n = after(table).length
          yield { at: 'lost', say: n ? `${key}: ${n === 1 ? 'the only split leaves' : `${n === 2 ? 'both' : `all ${n}`} splits leave`} a won table to the other one, so this is lost.` : 'Nothing can be split any more. Whoever has to move here has lost.', table: { cells: table, tone: { bad: upTo(table.length) } }, lost: latest(key) }
          return false
        }
        let count = 0
        const all = after(heaps)
        yield show('begin', `${spoken(heaps)}: there ${all.length === 1 ? 'is' : 'are'} ${ways(all.length)} for the first turn. Play each one to the end.`, heaps, count)
        for (const [next, h, a, b] of all) {
          const won = yield* wins(next)
          if (!won) count++
          yield show(won ? ['first'] : ['first', 'count'], `The ${h} into ${a} and ${b}: ${won ? 'your brother can win from there, so this turn does not count.' : 'this table is lost for your brother. Count this turn.'}`, next, count, {}, nameOf(next))
        }
        yield show('end', `All first turns are tried. Return ${count}.`, tidy(heaps), count)
        return count
      },
      code: {
        python: `
def winning_splits(heaps):
    known = {}

    def splits(table):
        for i, heap in enumerate(table):
            for a in range(1, (heap + 1) // 2):
                parts = table[:i] + table[i + 1:] + (a, heap - a)
                yield tuple(sorted(h for h in parts if h > 2))

    def wins(table):
        if table not in known:
            known[table] = any(not wins(after) for after in splits(table))   #@ lost
        return known[table]

    count = 0                                        #@ begin
    for after in splits(tuple(heaps)):
        if not wins(after):                          #@ first
            count += 1                               #@ count
    return count                                     #@ end
`,
        js: `
function winningSplits(heaps) {
  const known = new Map();
  function splits(table) {
    const all = [];
    table.forEach((heap, i) => {
      for (let a = 1; 2 * a < heap; a++) {
        const parts = [...table.slice(0, i), ...table.slice(i + 1), a, heap - a];
        all.push(parts.filter((h) => h > 2).sort((x, y) => x - y));
      }
    });
    return all;
  }
  function wins(table) {
    const key = table.join(' ');
    if (!known.has(key)) known.set(key, splits(table).some((after) => !wins(after)));   //@ lost
    return known.get(key);
  }
  let count = 0;                                     //@ begin
  for (const after of splits(heaps)) {
    if (!wins(after)) count++;                       //@ first count
  }
  return count;                                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static final Map<List<Integer>, Boolean> known = new HashMap<>();

  static List<Integer> split(List<Integer> table, int i, int a) {
    List<Integer> parts = new ArrayList<>(table);
    int heap = parts.remove(i);
    parts.add(a);
    parts.add(heap - a);
    parts.removeIf(h -> h <= 2);
    Collections.sort(parts);
    return parts;
  }

  static boolean wins(List<Integer> table) {
    Boolean mark = known.get(table);
    if (mark != null) return mark;
    boolean won = false;
    for (int i = 0; i < table.size() && !won; i++) {
      for (int a = 1; 2 * a < table.get(i) && !won; a++) won = !wins(split(table, i, a));
    }
    known.put(table, won);                           //@ lost
    return won;
  }

  static int winningSplits(int[] heaps) {
    known.clear();
    List<Integer> table = new ArrayList<>();
    for (int heap : heaps) table.add(heap);
    int count = 0;                                   //@ begin
    for (int i = 0; i < heaps.length; i++) {
      for (int a = 1; 2 * a < heaps[i]; a++) {
        if (!wins(split(table, i, a))) count++;      //@ first count
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

vector<int> split(const vector<int>& table, int i, int a) {
  vector<int> parts;
  for (int k = 0; k < (int)table.size(); k++) {
    if (k != i && table[k] > 2) parts.push_back(table[k]);
  }
  if (a > 2) parts.push_back(a);
  if (table[i] - a > 2) parts.push_back(table[i] - a);
  sort(parts.begin(), parts.end());
  return parts;
}

bool wins(const vector<int>& table, map<vector<int>, bool>& known) {
  auto mark = known.find(table);
  if (mark != known.end()) return mark->second;
  bool won = false;
  for (int i = 0; i < (int)table.size() && !won; i++) {
    for (int a = 1; 2 * a < table[i] && !won; a++) won = !wins(split(table, i, a), known);
  }
  return known[table] = won;                         //@ lost
}

int winningSplits(const vector<int>& heaps) {
  map<vector<int>, bool> known;
  int count = 0;                                     //@ begin
  for (int i = 0; i < (int)heaps.size(); i++) {
    for (int a = 1; 2 * a < heaps[i]; a++) {
      if (!wins(split(heaps, i, a), known)) count++; //@ first count
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'a-worth-for-each-size',
      name: 'Give each size a worth, join them with XOR',
      time: 'O(m² + n · m)', space: 'O(m)', growth: false,
      cost: 'With m nuts in the largest heap, the sizes up to m have about m² / 4 splits together, 2.25 million for 3,000 nuts. Then each of the n heaps is looked through once more.',
      idea: [
        'Compare each heap with a pile of stones from which any number may be taken. A pile of 2 can become 1 or 0. If the splits of a heap lead to tables that behave like piles of 0 and 1, but never like 2, then the heap behaves like a pile of 2. Call this its **worth**: the smallest number that no split has.',
        'A split leaves two heaps, so two games lie side by side. Two piles of stones count like one pile whose size is the XOR of both, and for worths it is the same. So a split into a and b is worth `worth[a] ^ worth[b]`.',
        'Both parts are smaller than the heap, so the table is filled from 1 upwards. The whole table is worth the XOR of all heaps, the `total`, and at 0 the one to move has lost. For a winning split the two parts have to be worth `total ^ worth[heap]`, because then everything cancels out.',
      ],
      right: 'If the total is 0, each split changes the worth of one heap, as no split of a heap has the worth of the heap itself. So the total is not 0 afterwards. If it is not 0, some heap has a worth that gets smaller by XOR with the total, and every smaller worth is reached by one of its splits. So the one who gets a 0 can never give a 0 away, and at the end, when nothing can be split, the total is 0. The count takes each split exactly once, as the first part is the smaller one.',
      use: 'Whenever a move leaves several parts that no longer touch each other. The table can be kept for many questions.',
      views: { heaps: HEAPS, worth: { type: 'row', label: 'worth of each size, from 0 nuts on' }, splits: { type: 'grid', look: 'table', label: 'splits of this size' } },
      *steps({ heaps }) {
        const largest = Math.max(...heaps), worth = worthsUpTo(largest), blank = { rows: [['']], left: ['split'], top: [''] }, cells = (k) => worth.map((w, i) => (i <= k ? w : '')), first = Math.min(2, largest)
        yield { at: 'begin', say: `Work out a worth for each size from 1 to ${largest}. Heaps of 1 and 2 cannot be split, so they are worth 0, like a pile without stones.`, vars: {}, heaps: { cells: heaps }, worth: { cells: cells(first), tone: { now: upTo(first + 1).slice(1) } }, splits: blank }
        for (let size = 3; size <= largest; size++) {
          const seen = [...new Set(cuts(size).map(([a, b]) => worth[a] ^ worth[b]))].sort((a, b) => a - b)
          yield { at: ['seen', 'worth'], say: `${nuts(size)}: ${cuts(size).length === 1 ? 'the only split is' : 'the splits are'} worth ${spoken(seen)}. The smallest number that is missing is ${worth[size]}, and that is the worth of ${size}.`, worth: { cells: cells(size), tone: { now: [size] } }, splits: splitTable(size, worth) }
        }
        const total = heaps.reduce((x, h) => x ^ worth[h], 0)
        yield { at: 'total', say: `On the table lie ${heaps.length === 1 ? 'only' : ''} ${spoken(heaps)}, worth ${heaps.map((h) => worth[h]).join(' ^ ')}${heaps.length > 1 ? ` = ${total}` : ''}. ${total ? 'That is not 0, so you can win.' : 'A total of 0 means that you have lost.'}`.replace('lie  ', 'lie '), vars: { total }, heaps: { cells: heaps, tone: { now: upTo(heaps.length) } }, worth: { cells: worth, tone: { pair: [...new Set(heaps)] } }, splits: blank }
        let count = 0
        for (const [i, heap] of heaps.entries()) {
          const goal = total ^ worth[heap], good = cuts(heap).filter(([a, b]) => (worth[a] ^ worth[b]) === goal)
          count += good.length
          yield { at: ['goal', ...(good.length ? ['count'] : [])], vars: { total, goal, count }, heaps: { cells: heaps, tone: { now: [i] } }, worth: { cells: worth, tone: { pair: [heap] } }, splits: cuts(heap).length ? splitTable(heap, worth, goal) : blank, say: !cuts(heap).length ? `The heap of ${heap} cannot be split.` : `The heap of ${heap} has to come to ${total} ^ ${worth[heap]} = ${goal}. ${good.length ? `${good.length < 4 ? `${spoken(good.map(([a, b]) => `${a} + ${b}`))} ${good.length === 1 ? 'does' : 'do'}` : `${good.length} splits do`} that.` : 'None of its splits does that.'}` }
        }
        yield { at: 'end', say: `Every heap is looked at. Return ${count}.`, vars: { total, count }, heaps: { cells: heaps } }
        return count
      },
      code: {
        python: `
def winning_splits(heaps):
    worth = [0] * (max(heaps) + 1)                   #@ begin
    for size in range(3, len(worth)):
        half = (size + 1) // 2
        seen = {worth[a] ^ worth[size - a] for a in range(1, half)}   #@ seen
        while worth[size] in seen:                   #@ worth
            worth[size] += 1
    total = 0
    for heap in heaps:
        total ^= worth[heap]                         #@ total
    count = 0
    for heap in heaps:
        goal = total ^ worth[heap]                   #@ goal
        for a in range(1, (heap + 1) // 2):
            if worth[a] ^ worth[heap - a] == goal:
                count += 1                           #@ count
    return count                                     #@ end
`,
        js: `
function winningSplits(heaps) {
  const worth = Array(Math.max(...heaps) + 1).fill(0);   //@ begin
  for (let size = 3; size < worth.length; size++) {
    const seen = new Set();
    for (let a = 1; 2 * a < size; a++) seen.add(worth[a] ^ worth[size - a]);   //@ seen
    while (seen.has(worth[size])) worth[size]++;     //@ worth
  }
  let total = 0, count = 0;
  for (const heap of heaps) total ^= worth[heap];    //@ total
  for (const heap of heaps) {
    const goal = total ^ worth[heap];                //@ goal
    for (let a = 1; 2 * a < heap; a++) {
      if ((worth[a] ^ worth[heap - a]) === goal) count++;   //@ count
    }
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int winningSplits(int[] heaps) {
    int largest = 0, total = 0, count = 0;
    for (int heap : heaps) largest = Math.max(largest, heap);
    int[] worth = new int[largest + 1];              //@ begin
    int[] seen = new int[2 * Integer.highestOneBit(largest)];
    for (int size = 3; size <= largest; size++) {
      for (int a = 1; 2 * a < size; a++) seen[worth[a] ^ worth[size - a]] = size;   //@ seen
      while (seen[worth[size]] == size) worth[size]++;   //@ worth
    }
    for (int heap : heaps) total ^= worth[heap];     //@ total
    for (int heap : heaps) {
      int goal = total ^ worth[heap];                //@ goal
      for (int a = 1; 2 * a < heap; a++) {
        if ((worth[a] ^ worth[heap - a]) == goal) count++;   //@ count
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int winningSplits(const vector<int>& heaps) {
  int largest = *max_element(heaps.begin(), heaps.end()), power = 1, total = 0, count = 0;
  while (power <= largest) power *= 2;
  vector<int> worth(largest + 1, 0), seen(power, 0); //@ begin
  for (int size = 3; size <= largest; size++) {
    for (int a = 1; 2 * a < size; a++) seen[worth[a] ^ worth[size - a]] = size;   //@ seen
    while (seen[worth[size]] == size) worth[size]++; //@ worth
  }
  for (int heap : heaps) total ^= worth[heap];       //@ total
  for (int heap : heaps) {
    int goal = total ^ worth[heap];                  //@ goal
    for (int a = 1; 2 * a < heap; a++) {
      if ((worth[a] ^ worth[heap - a]) == goal) count++;   //@ count
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Allows equal halves',
      js: `
function winningSplits(heaps) {
  const worth = [0, 0];
  for (let size = 2; size <= Math.max(...heaps); size++) {
    const seen = new Set();
    for (let a = 1; 2 * a <= size; a++) seen.add(worth[a] ^ worth[size - a]);
    worth[size] = 0;
    while (seen.has(worth[size])) worth[size]++;
  }
  const total = heaps.reduce((x, h) => x ^ worth[h], 0);
  let count = 0;
  for (const heap of heaps) for (let a = 1; 2 * a <= heap; a++) {
    if ((worth[a] ^ worth[heap - a]) === (total ^ worth[heap])) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Asks each heap alone',
      js: `
function winningSplits(heaps) {
  const won = [false, false, false];
  let count = 0;
  for (let size = 3; size <= Math.max(...heaps); size++) {
    won[size] = false;
    for (let a = 1; 2 * a < size; a++) if (!won[a] && !won[size - a]) won[size] = true;
  }
  for (const heap of heaps) for (let a = 1; 2 * a < heap; a++) if (!won[a] && !won[heap - a]) count++;
  return count;
}
`,
    },
    {
      name: 'Adds the worths of two parts',
      js: `
function winningSplits(heaps) {
  const worth = [0, 0, 0];
  for (let size = 3; size <= Math.max(...heaps); size++) {
    const seen = new Set();
    for (let a = 1; 2 * a < size; a++) seen.add(worth[a] + worth[size - a]);
    worth[size] = 0;
    while (seen.has(worth[size])) worth[size]++;
  }
  const total = heaps.reduce((x, h) => x ^ worth[h], 0);
  let count = 0;
  for (const heap of heaps) for (let a = 1; 2 * a < heap; a++) {
    if (worth[a] + worth[heap - a] === (total ^ worth[heap])) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Plays as with piles of stones',
      js: `
function winningSplits(heaps) {
  const total = heaps.reduce((x, h) => x ^ h, 0);
  let count = 0;
  for (const heap of heaps) for (let a = 1; 2 * a < heap; a++) {
    if ((total ^ heap ^ a ^ (heap - a)) === 0) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Trusts the pattern 1, 0, 2',
      js: `
function winningSplits(heaps) {
  const worth = [0, 0, 0];
  for (let size = 3; size <= Math.max(...heaps); size++) worth[size] = [1, 0, 2][size % 3];
  const total = heaps.reduce((x, h) => x ^ worth[h], 0);
  let count = 0;
  for (const heap of heaps) for (let a = 1; 2 * a < heap; a++) {
    if ((worth[a] ^ worth[heap - a]) === (total ^ worth[heap])) count++;
  }
  return total ? count : 0;
}
`,
    },
    {
      name: 'Counts one turn for each heap',
      js: `
function winningSplits(heaps) {
  const worth = [0, 0, 0];
  for (let size = 3; size <= Math.max(...heaps); size++) {
    const seen = new Set();
    for (let a = 1; 2 * a < size; a++) seen.add(worth[a] ^ worth[size - a]);
    worth[size] = 0;
    while (seen.has(worth[size])) worth[size]++;
  }
  const total = heaps.reduce((x, h) => x ^ worth[h], 0);
  return heaps.filter((heap) => (worth[heap] ^ total) < worth[heap]).length;
}
`,
    },
    {
      name: 'Counts each split twice',
      js: `
function winningSplits(heaps) {
  const worth = [0, 0, 0];
  for (let size = 3; size <= Math.max(...heaps); size++) {
    const seen = new Set();
    for (let a = 1; 2 * a < size; a++) seen.add(worth[a] ^ worth[size - a]);
    worth[size] = 0;
    while (seen.has(worth[size])) worth[size]++;
  }
  const total = heaps.reduce((x, h) => x ^ worth[h], 0);
  let count = 0;
  for (const heap of heaps) for (let a = 1; a < heap; a++) {
    if (2 * a !== heap && (worth[a] ^ worth[heap - a]) === (total ^ worth[heap])) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Judging each heap by itself', text: 'Two heaps of 3 are both won if they lie there alone. Together they are lost, because every turn in one can be copied in the other. “Won” is too little to know about a part of a game.', wrong: 'Asks each heap alone', shows: { heaps: [3, 6] } },
    { title: 'Letting 2 become 1 and 1', text: 'The two parts must differ. If equal halves were allowed, all worths from 2 on would change, and not only those of even heaps.', wrong: 'Allows equal halves', shows: { heaps: [2, 5] } },
    { title: 'Believing in a short pattern', text: 'From 3 to 12 nuts the worths are 1, 0, 2 again and again, and then 13 is worth 3. Even billions of worths have shown no pattern that stays, so the table has to be filled.', wrong: 'Trusts the pattern 1, 0, 2', shows: { heaps: [6, 13] } },
    { title: 'Counting heaps instead of turns', text: 'A heap can have several good splits. From 11 nuts both 1 and 10 and 4 and 7 win, so it counts twice.', wrong: 'Counts one turn for each heap', shows: { heaps: [11, 2] } },
  ],
  questions: [
    { q: 'Why is the worth the smallest missing number and not the largest one plus 1?', a: 'If the splits are worth 0 and 2, somebody who needs a 1 cannot get it here. So the heap behaves like a pile of 1, from which only 0 can be reached. The 2 does not help: if somebody goes up to it, the other one brings it back to 1.' },
    { q: 'Is there a formula for the worths?', a: 'None is known. The worths of this game have been worked out far into the billions, and nobody has found a period, nor a proof that there is none. That is why the limit for a heap is so low.' },
    { q: 'What do I answer if only the winner is asked for?', a: 'The XOR of the worths of all heaps: 0 means that the one who begins loses, anything else that he wins. The count of turns is then not needed.' },
    { q: 'How would the same plan look if nuts are taken as well as split?', a: 'Only the list of moves changes. For each size go through everything one turn can leave behind, take the XOR of the parts, and give the size the smallest number that does not occur.' },
  ],
  related: ['knock-down-one-or-two-pins', 'smallest-number-that-cannot-be-reached', 'piles-with-allowed-moves', 'which-first-move-wins'],
}
