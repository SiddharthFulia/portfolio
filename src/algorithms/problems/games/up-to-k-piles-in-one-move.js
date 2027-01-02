const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const plates = (n) => (n === 1 ? '1 plate' : `${n} plates`)
// The groups 1, 2, 4, … that the largest plate needs, largest first
const groupsOf = (all) => { const out = [1]; while (out[0] * 2 <= Math.max(...all)) out.unshift(out[0] * 2); return out }
const onesIn = (all, group) => upTo(all.length).filter((i) => Math.floor(all[i] / group) % 2)
const balanced = (all, k) => upTo(30).every((b) => onesIn(all, 2 ** b).length % (k + 1) === 0)
const PLATES = { type: 'row', label: 'biscuits on each plate', index: false }
// Plates as sums of 1, 2, 4, … below each other, and under them how often each group occurs
const split = (all, groups, tone = {}) => ({ rows: [...all.map((p) => groups.map((g) => (Math.floor(p / g) % 2 ? g : ''))), groups.map((g) => onesIn(all, g).length)], top: groups.map((g) => `${g}s`), left: [...all.map((p) => `${p} =`), 'how many'], tone: { kept: groups.map((_, c) => [all.length, c]), ...tone } })

export default {
  rank: 23026,
  title: 'Up to k piles in one move',
  known: ["Moore's Nim"],
  also: ['nim with up to k heaps', 'nim-k', 'moore nim winning move', 'binary digits modulo k plus one'],
  level: 'hard',
  sections: ['bits', 'number-theory'],
  parts: { games: 'first-moves' },
  tags: ['game theory', 'bit tricks', 'remainders'],
  topics: [],
  about: 'In one turn you may take biscuits from several plates at once, but from no more than k. Find a first turn after which you cannot lose.',

  task: [
    'After a party some plates of biscuits are left, and `plates` says how many lie on each. You and your cousin take turns. In a turn one takes biscuits from at least one and at most `k` plates, and from each of these plates as many as one likes, but at least one. Whoever takes the very last biscuit wins.',
    'You begin, and your cousin makes no mistakes. Find a first turn with which you win for certain, and return what then lies on the plates, in the same order as before. If there are several such turns, any of them is right. If no turn wins, return an empty list.',
  ],
  call: {
    name: 'platesAfterTurn',
    takes: {
      plates: { type: 'int[]', label: 'Biscuits on each plate', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 5 },
      k: { type: 'int', label: 'Most plates in one turn', min: 1, max: 50, most: 50 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { plates: [5, 4, 1], k: 2 }, out: [1, 1, 1], why: 'Take 4 from the first plate and 3 from the second. Three plates with one biscuit are left. Your cousin empties one or two of them, and you take the rest.' },
    { in: { plates: [3, 2, 2, 1, 1], k: 2 }, out: [], why: 'Your cousin has a good answer to every turn here, although no two plates can be paired off with a copy for each.' },
    { in: { plates: [4, 9], k: 3 }, out: [0, 0], why: 'You may take from three plates, and there are only two. So take everything at once.' },
    { in: { plates: [0, 6, 2], k: 1 }, out: [0, 2, 2], why: 'With `k` = 1 this is the usual game with piles of stones. Two equal plates are lost for the other one.' },
  ],
  limits: [
    { is: '1 to 100,000 plates', so: 'There are far too many states to remember. The turn has to be built from the numbers on the plates.' },
    { is: '0 to 1,000,000,000 biscuits on a plate', so: 'Trying all numbers that could be left on a plate is too slow. 30 binary digits are enough to write each of them.' },
    { is: '`k` from 1 to 50', so: '`k` can be larger than the number of plates. Then the first turn ends the game.' },
  ],
  hints: [
    'Put one biscuit on each plate. With how many plates is the game lost for the one who begins, if two plates may be emptied in a turn? What about any `k`?',
    'Write all plates below each other as sums of 1, 2, 4, 8 and so on. Count in each column how many plates have this number. For `k` = 1 every count has to be even. What takes the place of “even” for a larger `k`?',
    'Go through the columns from the largest number down. A plate that has become smaller at one column may hold anything at the later ones, so let such plates fill up what is missing before you touch a new one.',
  ],
  same: (got, want, { plates: old, k }) => {
    if (!Array.isArray(got)) return false
    if (!got.length || !want.length) return got.length === want.length
    const taken = got.filter((p, i) => p !== old[i]).length
    return got.length === old.length && taken > 0 && taken <= k && got.every((p, i) => Number.isInteger(p) && p >= 0 && p <= old[i]) && balanced(got, k)
  },
  asks: {
    views: { plates: PLATES },
    *steps() {
      const show = (say, cells, tone = {}) => ({ say, plates: { cells, tone } })
      yield show('Three plates hold 5, 4 and 1 biscuits. k = 2, so a turn may use one plate or two.', [5, 4, 1])
      yield show('Taking 2 from the first plate and 1 from the second is one turn.', [3, 3, 1], { now: [0, 1] })
      yield show('Taking from all three plates at once is not allowed here.', [4, 3, 0], { bad: [0, 1, 2] })
      yield show('Whoever takes the last biscuit wins. So from two plates you can always win at once: take everything.', [0, 0, 0], { gone: [0, 1, 2] })
      yield show('A good first turn leaves 1, 1 and 1. Your cousin takes one or two biscuits, and you take what is left.', [1, 1, 1], { good: [0, 1, 2] })
      yield show('Return the plates after this turn: [1, 1, 1].', [1, 1, 1], { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'One biscuit', in: { plates: [1], k: 1 }, breaks: 'Dividing by k. 1 divides every number, so nothing seems to be wrong with this table.', catches: ['Divides by k instead of k + 1'] },
    { name: 'Nothing on the plates', in: { plates: [0, 0, 0], k: 2 }, breaks: 'Returning the plates as they are. Nobody can take anything, so no turn wins and the list has to be empty.' },
    { name: 'More plates allowed than there are', in: { plates: [8, 3, 5], k: 50 }, breaks: 'Code that wants to find k plates to take from. All three can be emptied at once.', catches: ['Uses the rule for one pile'] },
    { name: 'Equal pairs, but k is 2', in: { plates: [5, 5, 2, 2], k: 2 }, breaks: 'Pairing equal plates off as with one pile. Your cousin may take from two plates, so copying does not help.', catches: ['Uses the rule for one pile'] },
    { name: 'The sum can be divided by 3', in: { plates: [6, 2, 1], k: 2 }, breaks: 'Looking at the sum of all biscuits. 9 can be divided by 3, and still there is a turn that wins.', catches: ['Looks at the sum of all plates'] },
    { name: 'Three plates, none empty', in: { plates: [7, 7, 3], k: 2 }, breaks: 'Counting plates that are not empty. That is right only if each holds the same.', catches: ['Counts the plates that are not empty'] },
    { name: 'One plate pays for two columns', in: { plates: [6, 5, 3, 1], k: 2 }, breaks: 'Mending each column with new plates. Then the turn uses three of them, and only two are allowed.', catches: ['Mends each column by itself'] },
    { name: 'Just k + 1 plates', in: { plates: [9, 4, 4, 9], k: 3 }, breaks: 'Taking k instead of k + 1 as the number that has to divide each count.', catches: ['Divides by k instead of k + 1'] },
    { name: 'One full plate', make: () => ({ plates: [1000000000], k: 1 }), want: () => [0], breaks: 'Trying every number that can be left. Taking all at once wins, and 30 binary digits are enough to see that.', catches: ['play-every-table'] },
    { name: 'Most plates, all full', size: 100000, make: (r, n) => ({ plates: Array(n).fill(1000000000), k: 50 }), want: ({ plates: all, k }) => all.map((p, i) => (i < all.length % (k + 1) ? 0 : p)), breaks: 'Playing the game through. 100,000 full plates can be in more states than there are atoms.', catches: ['play-every-table'] },
    { name: 'Most plates, already in balance', size: 100000, make: (r, n) => { const k = Math.min(49, n - 1), all = []; while (all.length + k + 1 <= n) all.push(...Array(k + 1).fill(r.int(1, 1000000000))); while (all.length < n) all.push(0); return { plates: r.shuffle(all), k } }, want: () => [], breaks: 'Always naming a turn. Every number lies there 50 times, so each column fits for k = 49, and no turn wins.', catches: ['play-every-table'] },
    { name: 'Most plates, by chance', size: 100000, make: (r, n) => ({ plates: r.ints(n, 0, 1000000000), k: 50 }), breaks: 'Using more plates than allowed. All 30 columns need mending here, and 50 plates have to do for them.', catches: ['play-every-table', 'Mends each column by itself'] },
    { name: 'Most plates, one in a turn', size: 100000, make: (r, n) => ({ plates: r.ints(n, 0, 1000000000), k: 1 }), breaks: 'Dividing by k. With k = 1 every number can be divided by 1, and nothing seems to need mending.', catches: ['play-every-table', 'Divides by k instead of k + 1'] },
  ],
  random: (r, n) => { if (n) return { plates: r.ints(n, 0, 1000000000), k: r.int(1, 50) }; const m = r.int(1, 5); return { plates: r.ints(m, 0, [0, 9, 7, 7, 4, 2][m]), k: r.int(1, 3) } },
  worst: (n) => ({ plates: Array(n).fill(1000000000), k: 50 }),

  approaches: [
    {
      id: 'play-every-table',
      name: 'Play every table to the end',
      time: 'O(p²ⁿ)', space: 'O(pⁿ)', growth: false,
      cost: 'With n plates of up to p biscuits there are about pⁿ tables, and up to pⁿ turns lead away from each when k is large. Five plates with 20 biscuits each are too much already.',
      idea: [
        'The empty table is lost for the one who has to move, because the other one took the last biscuit. Any other table is won if some turn leads to a lost one, and lost if none does.',
        'Build the turns plate by plate: leave it as it is, or take something off it, which uses up one of the k plates of this turn.',
        'The order of the plates does not matter for who wins, so the tables are kept sorted. Then go through your own first turns and return the first one that leaves a lost table.',
      ],
      right: 'Each turn takes at least one biscuit away, so the game ends, and each table gets its mark from tables with fewer biscuits. All turns are tried, those with one plate and those with k.',
      use: 'To find the rule in the first place. Print the lost tables for a small k and look at their binary digits.',
      views: { table: { type: 'row', label: 'table that is looked at', index: false }, lost: { type: 'set', label: 'lost tables, the latest ones' } },
      *steps({ plates: start, k }) {
        const known = new Map(), lost = []
        const turns = (table, left) => (table.length ? upTo(table[0] + 1).reverse().filter((x) => x === table[0] || left).flatMap((x) => turns(table.slice(1), left - (x < table[0])).map((rest) => [x, ...rest])) : [[]])
        const after = (table) => turns(table, k).slice(1), sorted = (t) => [...t].sort((a, b) => a - b)
        const seen = (look) => { const cells = lost.slice(-20); return { cells, tone: { now: cells.filter((x) => x === look) } } }
        function* wins(table) {
          const key = table.join(' ')
          if (known.has(key)) return known.get(key)
          for (const next of after(table)) if (!(yield* wins(sorted(next)))) { known.set(key, true); return true }
          known.set(key, false); lost.push(key)
          const n = after(table).length
          yield { at: 'lost', say: n ? `${key}: each of the ${n} turns leaves a table that is won for the other one. So it is lost.` : 'Nothing is left. The other one took the last biscuit, so whoever has to move here has lost.', table: { cells: table, tone: { bad: upTo(table.length) } }, lost: seen(key) }
          return false
        }
        const all = after(start)
        yield { at: 'begin', say: `From ${spoken(start)} you have ${all.length === 1 ? '1 turn' : `${all.length} turns`}. Play them one after the other until one of them wins.`, vars: { k }, table: { cells: start }, lost: seen() }
        let tried = 0
        for (const next of all) {
          tried++
          if (yield* wins(sorted(next))) continue
          yield { at: 'found', say: `${tried === 1 ? 'The first turn' : `Turn number ${tried}`} leaves ${spoken(next)}. That is lost for your cousin, so return it.`, vars: { k }, table: { cells: next, tone: { good: upTo(next.length) } }, lost: seen(sorted(next).join(' ')) }
          return next
        }
        yield { at: 'none', say: all.length ? 'All turns are tried, and each of them leaves a won table. Return an empty list.' : 'There is no turn at all. Return an empty list.', vars: { k }, table: { cells: start, tone: { bad: upTo(start.length) } }, lost: seen() }
        return []
      },
      code: {
        python: `
def plates_after_turn(plates, k):
    known = {}

    def turns(table, left):
        if not table:
            yield ()
            return
        for first in range(table[0], -1, -1):
            if first == table[0] or left:
                for rest in turns(table[1:], left - (first < table[0])):
                    yield (first,) + rest

    def wins(table):
        if table not in known:
            others = (tuple(sorted(t)) for t in turns(table, k) if t != table)
            known[table] = any(not wins(t) for t in others)   #@ lost
        return known[table]

    start = tuple(plates)                            #@ begin
    for after in turns(start, k):
        if after != start and not wins(tuple(sorted(after))):
            return list(after)                       #@ found
    return []                                        #@ none
`,
        js: `
function platesAfterTurn(plates, k) {
  const known = new Map();
  // Calls see() for each table after a turn, until it says true
  function turns(table, see, i = 0, left = k, after = []) {
    if (i === table.length) return left < k && see([...after]);
    for (let x = table[i]; x >= 0; x--) {
      if (x < table[i] && !left) break;
      after[i] = x;
      if (turns(table, see, i + 1, left - (x < table[i] ? 1 : 0), after)) return true;
    }
    return false;
  }
  function wins(table) {
    const sorted = [...table].sort((a, b) => a - b), key = sorted.join(' ');
    if (!known.has(key)) known.set(key, turns(sorted, (after) => !wins(after)));   //@ lost
    return known.get(key);
  }
  let answer = [];                                   //@ begin
  turns(plates, (after) => {
    if (wins(after)) return false;
    answer = after;                                  //@ found
    return true;
  });
  return answer;                                     //@ none
}
`,
        java: `
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static final Map<String, Boolean> known = new HashMap<>();
  static int k;

  // The first table after a turn that is lost, or null
  static int[] find(int[] table, int i, int left, int[] after) {
    if (i == table.length) return left < k && !wins(after) ? after.clone() : null;
    for (int x = table[i]; x >= 0; x--) {
      if (x < table[i] && left == 0) break;
      after[i] = x;
      int[] lost = find(table, i + 1, left - (x < table[i] ? 1 : 0), after);
      if (lost != null) return lost;
    }
    return null;
  }

  static boolean wins(int[] table) {
    int[] sorted = table.clone();
    Arrays.sort(sorted);
    String key = Arrays.toString(sorted);
    Boolean mark = known.get(key);
    if (mark == null) {
      mark = find(sorted, 0, k, new int[sorted.length]) != null;
      known.put(key, mark);                          //@ lost
    }
    return mark;
  }

  static int[] platesAfterTurn(int[] plates, int most) {
    known.clear();                                   //@ begin
    k = most;                                        //@ begin
    int[] after = find(plates, 0, k, new int[plates.length]);
    if (after != null) return after;                 //@ found
    return new int[0];                               //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

struct Game {
  int k;
  map<vector<int>, bool> known;

  // Leaves in after the first table after a turn that is lost
  bool find(const vector<int>& table, size_t i, int left, vector<int>& after) {
    if (i == table.size()) return left < k && !wins(after);
    for (int x = table[i]; x >= 0; x--) {
      if (x < table[i] && left == 0) break;
      after[i] = x;
      if (find(table, i + 1, left - (x < table[i]), after)) return true;
    }
    return false;
  }

  bool wins(vector<int> table) {
    sort(table.begin(), table.end());
    auto mark = known.find(table);
    if (mark != known.end()) return mark->second;
    vector<int> after(table.size());
    bool won = find(table, 0, k, after);
    return known[table] = won;                       //@ lost
  }
};

vector<int> platesAfterTurn(const vector<int>& plates, int k) {
  Game game{k, {}};                                  //@ begin
  vector<int> after(plates.size());                  //@ begin
  if (game.find(plates, 0, k, after)) return after;  //@ found
  return {};                                         //@ none
}
`,
      },
    },
    {
      id: 'mend-the-columns',
      name: 'Mend the columns from the largest down',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each of the 30 columns is counted with one walk over the plates. For 100,000 plates that is 3 million looks, and at most k plates are changed.',
      idea: [
        'Write each plate as a sum of 1, 2, 4, 8 and so on, one below the other. The table is **balanced** if each of these numbers occurs on so many plates that k + 1 divides the count. For k = 1 that means even, which is the rule for ordinary piles.',
        'You want to hand over a balanced table. Go from the largest number down. If a count is `over` by some plates, there are two ways to mend it: take the number away from `over` plates, or add it to k + 1 − `over` others.',
        'Adding is possible only on a plate that has lost a larger number before, since it has become smaller for good and may hold anything in the columns below. Such plates are `free`. Use them as long as there are enough, and lower new plates only if not.',
      ],
      right: 'New plates are lowered only when fewer than k + 1 − `over` plates are free. Then the free ones and the `over` new ones are at most k together, so the turn is allowed. And from a balanced table nobody can reach another balanced one: in the largest column that changes, all changed plates can only lose this number, and as they are 1 to k, k + 1 no longer divides the count. So your cousin always leaves something to mend, and the empty table, which is balanced, comes from you.',
      use: 'For this game with any k. With k = 1 it finds the move of the usual game with piles.',
      views: { plates: PLATES, columns: { type: 'grid', look: 'table', label: 'plates as sums of 1, 2, 4, …' } },
      *steps({ plates: start, k }) {
        const after = [...start], free = [], groups = groupsOf(start)
        const show = (at, say, vars, tone = {}, mark = {}) => ({ at, say, vars, plates: { cells: [...after], tone: { kept: [...free], ...tone } }, columns: split(after, groups, mark) })
        yield show('begin', `Write the plates as sums of ${spoken([...groups].reverse())}. With k = ${k}, the count below each column has to be a multiple of ${k + 1}.`, { k })
        for (const [c, group] of groups.entries()) {
          const ones = onesIn(after, group), over = ones.length % (k + 1), here = { now: [[after.length, c]] }, missing = k + 1 - over, many = ones.length === 1 ? '1 plate has' : `${ones.length || 'no'} plates have`
          if (!over) { yield show('count', `${many} a ${group}. ${ones.length ? `That is a multiple of ${k + 1}, so this column fits.` : 'The column fits.'}`.replace(/^no/, 'No'), { k, group, over }, {}, here); continue }
          if (missing <= free.length) {
            const use = free.slice(0, missing)
            for (const i of use) after[i] += group
            yield show(['count', 'fill'], `${many} a ${group}, so ${missing} ${missing === 1 ? 'is' : 'are'} missing. ${missing === 1 ? 'A free plate gets' : `${missing} free plates get`} it, and nothing new has to be touched.`, { k, group, over }, { good: use }, { ...here, good: use.map((i) => [i, c]) })
          } else {
            const use = ones.slice(0, over)
            for (const i of use) { after[i] -= after[i] % (2 * group); free.push(i) }
            yield show(['count', 'lower'], `${many} a ${group}, ${over} too many. Take it from ${plates(over)}, with everything smaller. ${over === 1 ? 'This plate is' : 'These plates are'} free from now on.`, { k, group, over }, { now: use }, { ...here, bad: use.map((i) => [i, c]) })
          }
        }
        yield show('end', free.length ? `All columns fit. ${plates(free.length)} ${free.length === 1 ? 'has' : 'have'} changed, and ${k} ${k === 1 ? 'is' : 'are'} allowed. Return ${spoken(after)}.` : 'All columns fit from the start, so every turn would spoil it. Return an empty list.', { k }, free.length ? { kept: [], good: upTo(after.length) } : {})
        return free.length ? after : []
      },
      code: {
        python: `
def plates_after_turn(plates, k):
    after = list(plates)                             #@ begin
    free = []                                        #@ begin
    for b in range(29, -1, -1):
        group = 1 << b                               #@ count
        ones = [i for i, p in enumerate(after) if p & group]   #@ count
        over = len(ones) % (k + 1)                   #@ count
        if over == 0:
            continue
        missing = k + 1 - over
        if missing <= len(free):
            for i in free[:missing]:
                after[i] += group                    #@ fill
        else:
            for i in ones[:over]:
                after[i] -= after[i] % (2 * group)   #@ lower
                free.append(i)                       #@ lower
    return after if free else []                     #@ end
`,
        js: `
function platesAfterTurn(plates, k) {
  const after = [...plates], free = [];              //@ begin
  for (let b = 29; b >= 0; b--) {
    const group = 1 << b, ones = [];                 //@ count
    for (let i = 0; i < after.length; i++) {
      if (after[i] & group) ones.push(i);            //@ count
    }
    const over = ones.length % (k + 1);              //@ count
    if (over === 0) continue;
    const missing = k + 1 - over;
    if (missing <= free.length) {
      for (let j = 0; j < missing; j++) after[free[j]] += group;   //@ fill
    } else {
      for (let j = 0; j < over; j++) {
        after[ones[j]] -= after[ones[j]] % (2 * group);   //@ lower
        free.push(ones[j]);                          //@ lower
      }
    }
  }
  return free.length ? after : [];                   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] platesAfterTurn(int[] plates, int k) {
    int[] after = plates.clone();                    //@ begin
    List<Integer> free = new ArrayList<>();          //@ begin
    int[] ones = new int[after.length];
    for (int b = 29; b >= 0; b--) {
      int group = 1 << b, count = 0;                 //@ count
      for (int i = 0; i < after.length; i++) {
        if ((after[i] & group) != 0) ones[count++] = i;   //@ count
      }
      int over = count % (k + 1);                    //@ count
      if (over == 0) continue;
      int missing = k + 1 - over;
      if (missing <= free.size()) {
        for (int j = 0; j < missing; j++) after[free.get(j)] += group;   //@ fill
      } else {
        for (int j = 0; j < over; j++) {
          after[ones[j]] &= ~(2 * group - 1);        //@ lower
          free.add(ones[j]);                         //@ lower
        }
      }
    }
    return free.isEmpty() ? new int[0] : after;      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> platesAfterTurn(const vector<int>& plates, int k) {
  vector<int> after = plates, free, ones;            //@ begin
  for (int b = 29; b >= 0; b--) {
    const int group = 1 << b;                        //@ count
    ones.clear();
    for (int i = 0; i < (int)after.size(); i++) {
      if (after[i] & group) ones.push_back(i);       //@ count
    }
    const int over = ones.size() % (k + 1);          //@ count
    if (over == 0) continue;
    const int missing = k + 1 - over;
    if (missing <= (int)free.size()) {
      for (int j = 0; j < missing; j++) after[free[j]] += group;   //@ fill
    } else {
      for (int j = 0; j < over; j++) {
        after[ones[j]] &= -2 * group;                //@ lower
        free.push_back(ones[j]);                     //@ lower
      }
    }
  }
  return free.empty() ? vector<int>{} : after;       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Uses the rule for one pile',
      js: `
function platesAfterTurn(plates, k) {
  let total = 0;
  for (const p of plates) total ^= p;
  for (let i = 0; i < plates.length; i++) {
    if ((plates[i] ^ total) < plates[i]) {
      const after = [...plates];
      after[i] ^= total;
      return after;
    }
  }
  return [];
}
`,
    },
    {
      name: 'Looks at the sum of all plates',
      js: `
function platesAfterTurn(plates, k) {
  let sum = 0;
  for (const p of plates) sum += p;
  let take = sum % (k + 1);
  if (!take) return [];
  const after = [...plates];
  for (let i = 0; i < after.length; i++) {
    const here = Math.min(take, after[i]);
    after[i] -= here;
    take -= here;
  }
  return after;
}
`,
    },
    {
      name: 'Counts the plates that are not empty',
      js: `
function platesAfterTurn(plates, k) {
  const full = plates.map((p, i) => i).filter((i) => plates[i] > 0), over = full.length % (k + 1);
  if (!over) return [];
  const after = [...plates];
  for (const i of full.slice(0, over)) after[i] = 0;
  return after;
}
`,
    },
    {
      name: 'Divides by k instead of k + 1',
      js: `
function platesAfterTurn(plates, k) {
  const after = [...plates], free = [];
  for (let b = 29; b >= 0; b--) {
    const group = 1 << b, ones = [];
    for (let i = 0; i < after.length; i++) if (after[i] & group) ones.push(i);
    const over = ones.length % k;
    if (over === 0) continue;
    if (k - over <= free.length) {
      for (const i of free.slice(0, k - over)) after[i] += group;
    } else {
      for (const i of ones.slice(0, over)) {
        after[i] -= after[i] % (2 * group);
        free.push(i);
      }
    }
  }
  return free.length ? after : [];
}
`,
    },
    {
      name: 'Mends each column by itself',
      js: `
function platesAfterTurn(plates, k) {
  const after = [...plates];
  let changed = false;
  for (let b = 29; b >= 0; b--) {
    const group = 1 << b, ones = [];
    for (let i = 0; i < after.length; i++) if (after[i] & group) ones.push(i);
    for (const i of ones.slice(0, ones.length % (k + 1))) {
      after[i] -= group;
      changed = true;
    }
  }
  return changed ? after : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining the plates with XOR', text: 'XOR asks whether each group occurs an even number of times. That is right when a turn touches one plate. With two plates in a turn, two equal plates are no longer safe: the other one can take both at once.', wrong: 'Uses the rule for one pile', shows: { plates: [3, 3], k: 2 } },
    { title: 'Dividing the sum', text: 'With one pile, from which 1 to k may be taken, a multiple of k + 1 is lost. Here a turn can take any number of biscuits, so their sum says nothing. Only the columns of the binary digits do.', wrong: 'Looks at the sum of all plates', shows: { plates: [4, 2], k: 1 } },
    { title: 'Spending a new plate on every column', text: 'A plate that has lost its 4 may still keep or get a 2 and a 1. Whoever does not use this needs too many plates, and the turn is not allowed.', wrong: 'Mends each column by itself', shows: { plates: [4, 2, 1, 0], k: 2 } },
    { title: 'Begin with the small columns', text: 'If a plate loses its 8 after you have put the 1 and the 2 in order, nothing in those columns needs to stay. But if you lower a plate only in a small column, it cannot pay for a larger one later. So the largest column comes first.' },
  ],
  questions: [
    { q: 'Why k + 1 and not k?', a: 'Think of plates with one biscuit each. If k + 1 of them are there, the one who begins takes 1 to k, and the other one takes the rest. So k + 1 plates are lost, and so is every multiple of it. The same happens in each column.' },
    { q: 'Can I mend the counts in another order of plates?', a: 'Yes. It does not matter which of the plates with this group are lowered, nor which free plates are filled. That is why many different turns can be right.' },
    { q: 'What if whoever takes the last biscuit loses?', a: 'Then play the same way as long as some plate holds two or more. When your turn would leave only plates with one biscuit or none, make the number of ones leave the remainder 1 when divided by k + 1.' },
    { q: 'How do I answer only who wins?', a: 'Count each column once. The one who begins loses exactly if k + 1 divides all 30 counts. That needs no list of free plates.' },
  ],
  related: ['piles-of-stones', 'which-first-move-wins', 'one-value-among-triples', 'last-stone-loses', 'take-one-to-k-stones'],
}
