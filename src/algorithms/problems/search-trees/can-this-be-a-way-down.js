const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The way as a tree: each sign hangs on the left or on the right of the one before, as the search for `wanted` goes
const wayOf = (wanted, signs) => signs.map((s, i) => (i + 1 === signs.length ? [null, null] : wanted < s ? [i + 1, null] : [null, i + 1]))
// n different numbers in rising order, with gaps of up to `gap`
const rising = (r, n, gap) => { let x = 0; return r.list(n, () => { x += r.int(1, gap); return x }) }
// A way that can be right: smaller signs in rising order and larger ones in falling order, woven by chance
const weave = (r, small, large) => {
  const out = [], a = [...small].reverse(), b = [...large]
  while (a.length || b.length) out.push(r.int(1, a.length + b.length) <= a.length ? a.pop() : b.pop())
  return out
}
// The signs on a scale, with the room that is still open
const scale = (wanted, signs, seen, tone, low, high) => {
  const all = [wanted, ...signs], least = Math.min(...all), most = Math.max(...all), pad = Math.max(1, Math.round((most - least) / 12)), from = least - pad, to = most + pad
  return { from, to, points: signs.slice(0, seen), tone, at: { wanted }, span: { open: [Math.max(from, low), Math.min(to, high)] } }
}

export default {
  rank: 13001,
  title: 'Can this be a way down',
  also: ['validate a search path in a BST', 'possible search sequence in a binary search tree', 'is this sequence a search path'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'search-trees': 'search-from-the-root' },
  tags: ['tree', 'binary search'],
  topics: ['bst'],
  about: 'Somebody looked for a number in a search tree and noted every number on the way. Find out whether these notes can be right.',

  task: [
    'A cellar is laid out as a search tree. At every fork hangs a sign with a number. Further down on the left there are only smaller numbers, on the right only larger ones, and no number hangs there twice.',
    'Somebody looks for the number `wanted`. If a sign shows it, they stop. If not, they go left when `wanted` is smaller than the sign, and right when it is larger, as long as there is a way.',
    'You get `wanted` and the `signs` they say they have read, from the entrance on, all different. Return true if there can be a cellar where the search reads exactly these signs, else false. It may also end without finding `wanted`.',
  ],
  call: {
    name: 'canBeTheWay',
    takes: {
      wanted: { type: 'int', label: 'Number looked for', min: 1, max: 1000000000, most: 999 },
      signs: { type: 'int[]', label: 'Signs on the way', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 },
    },
    gives: 'bool',
    valid: ({ signs }) => (new Set(signs).size === signs.length ? undefined : 'Signs on the way: no number may stand there twice.'),
  },
  examples: [
    { in: { wanted: 33, signs: [90, 12, 60, 20, 71, 35] }, out: false, why: 'At 60 the search goes left, and all numbers there are smaller than 60. So 71 cannot come later, although it is larger than the 20 before it, as it should be.' },
    { in: { wanted: 33, signs: [90, 20, 60, 48, 29, 33] }, out: true, why: 'Each sign fits to all before it, and the search ends at 33.' },
    { in: { wanted: 9, signs: [4, 15, 11] }, out: true, why: 'At 11 the search would go left, but there is no way. So 9 is not in the cellar, and the notes can be right.' },
    { in: { wanted: 12, signs: [25, 12, 7] }, out: false, why: 'The search stops at 12. Nobody reads a 7 after that.' },
  ],
  limits: [
    { is: '1 to 200,000 signs', so: 'Comparing each sign with all later ones takes up to 20 billion comparisons.' },
    { is: 'Numbers from 1 to 1,000,000,000, all signs different', so: 'They fit into 32 bits. Two equal signs never have to be told apart.' },
  ],
  hints: [
    'At a sign the search goes left. What does that say about all signs after it, not only about the next one?',
    'Write down what you know after each sign: the numbers still to come are larger than … and smaller than … Which of the two bounds does a new sign move?',
    'If a sign lies outside of what is still open, the notes are wrong. And what is still open after the sign that shows `wanted`?',
  ],
  asks: {
    views: { way: { type: 'tree', label: 'the way through the cellar' } },
    *steps({ wanted, signs }) {
      const kids = wayOf(wanted, signs)
      const draw = (say, seen, tone = {}) => ({ say, way: { cells: signs, kids: kids.map((k) => k.map((c) => (c !== null && c < seen ? c : null))), root: 0, tone } })
      yield draw('Somebody looks for 33. The first sign shows 90. 33 is smaller, so they go left.', 1, { now: [0] })
      yield draw('Next they read 12. That fits, it is smaller than 90. Now 33 is larger, so they go right.', 2, { kept: [0], now: [1] })
      yield draw('Then 60 and 20, which fit as well: left at the 60, right at the 20.', 4, { kept: [0, 1], now: [2, 3] })
      yield draw('The next sign is said to show 71. It is larger than 20, as it should be on the right.', 5, { kept: [0, 1, 2, 3], now: [4] })
      yield draw('But all of this hangs on the left of the 60, where only smaller numbers are. 71 cannot be there.', 5, { kept: [0, 1, 3], pair: [2], bad: [4] })
      yield draw('There is no cellar with this way. The notes are wrong, so the answer is false.', 6, { pair: [2], bad: [4], gone: [5] })
    },
  },
  hidden: [
    { name: 'One sign, and it is another number', in: { wanted: 1000000000, signs: [1] }, breaks: 'Demanding that the search finds its number. The 1 is the only sign, and nothing hangs on its right.', catches: ['Demands that the number is found'] },
    { name: 'Found at once', in: { wanted: 1, signs: [1] }, breaks: 'Calling a way of one sign too short. The first sign shows the number, so this is all there is to read.' },
    { name: 'Too small after two turns', in: { wanted: 30, signs: [20, 50, 10] }, breaks: 'Comparing 10 only with the 50 before it. At 20 the search went right, so nothing below 20 can come.', catches: ['Compares a sign only with the one before'] },
    { name: 'Too large after two turns', in: { wanted: 30, signs: [50, 20, 60] }, breaks: 'Keeping an eye on the small numbers only. The 60 breaks the rule of the 50, where the search went left.', catches: ['Watches only the lower bound', 'Compares a sign only with the one before'] },
    { name: 'Found, and then one more', in: { wanted: 40, signs: [70, 40, 55] }, breaks: 'Going on behind the wanted number. 55 lies between 40 and 70, but the search has stopped at 40.', catches: ['Goes on after the number was found'] },
    { name: 'One step further away', in: { wanted: 50, signs: [90, 45, 80] }, breaks: 'Demanding that each sign is closer to 50 than the one before. 80 is further away than 45, and that is allowed.', catches: ['Demands that each sign comes closer', 'Demands that the number is found'] },
    { name: 'Found, and then a smaller one', in: { wanted: 40, signs: [70, 10, 40, 25] }, breaks: 'Making 40 only the upper bound. Then 25 still seems open, but behind the wanted number nothing is.', catches: ['Goes on after the number was found'] },
    { name: 'Away from the number again', in: { wanted: 5, signs: [80, 30, 55] }, breaks: 'Forgetting the turn to the left at the 30. Everything after it has to be smaller, and 55 is not.', catches: ['Watches only the lower bound'] },
    { name: 'The last sign breaks the rule', in: { wanted: 60, signs: [10, 99, 30, 80, 50, 70, 40] }, breaks: 'Stopping one sign too early. 40 comes last, and the search went right at 50.', catches: ['Compares a sign only with the one before'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => { const all = rising(r, n + 1, Math.floor(999999999 / (n + 1))), k = r.int(1, n - 1); return { wanted: all[k], signs: weave(r, all.slice(0, k), all.slice(k + 1)) } }, want: () => true, breaks: 'Comparing each sign with all later ones. Everything fits, so none of the 20 billion comparisons can be left out.', catches: ['check-all-later-signs', 'Demands that the number is found'] },
    { name: 'Largest size, left and right by turns', size: 200000, make: 'worst', want: () => true, breaks: 'Comparing each sign with all later ones. The way changes its side at every fork until the two sides meet.', catches: ['check-all-later-signs'] },
    { name: 'Largest size, wrong at the very end', size: 200000, make: (r, n) => { const all = range(1, n + 2).map((i) => i * 4000), k = n >> 1, signs = weave(r, all.slice(0, k), all.slice(k + 1)).filter((s) => s !== all[k - 1]); return { wanted: all[k], signs: [...signs, all[k - 2] - 1] } }, want: () => false, breaks: 'Looking at the beginning only, or comparing all pairs. The last sign breaks one single rule, set by a sign near the end.', catches: ['check-all-later-signs'] },
  ],
  random(r, n = r.int(1, 7)) {
    const all = rising(r, n + 1, n > 20 ? 4000 : 6), k = r.int(0, n), wanted = all[k], signs = weave(r, all.slice(0, k), all.slice(k + 1))
    const what = r.int(0, 5)
    if (what < 2 && n > 1) { const i = r.int(0, n - 2); [signs[i], signs[i + 1]] = [signs[i + 1], signs[i]] }
    else if (what === 2) signs[n - 1] = wanted
    else if (what === 3) signs[r.int(0, n - 1)] = wanted
    return { wanted, signs }
  },
  worst(n) {
    const signs = range(0, n).map((i) => (i % 2 ? 1000000000 - (i >> 1) : 1 + (i >> 1)))
    return { wanted: 500000000, signs }
  },

  approaches: [
    {
      id: 'check-all-later-signs',
      name: 'Hold every sign against all later ones',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first sign is compared with n - 1 others, the next with n - 2, and so on. With 200,000 signs that is up to 20 billion comparisons.',
      idea: [
        'At each sign the search turns left or right, and it never comes back. So the sign says something about every number after it: all smaller when the turn went left, all larger when it went right.',
        'Check just that. Take one sign after the other and look at all later ones. If the sign shows `wanted` itself, no sign may follow at all.',
      ],
      right: 'If every check passes, hang each sign below the one before, on the side to which the search turns. This is a search tree, because every number is on the right side of all above it. If one check fails, two signs contradict each other in every cellar.',
      use: 'For a short way, or when you want to name the two signs that contradict each other.',
      views: { way: { type: 'tree', label: 'the way as it was noted' }, row: { type: 'row', label: 'signs, in the order of the way' } },
      *steps({ wanted, signs }) {
        const kids = wayOf(wanted, signs), n = signs.length, cells = signs
        yield { at: [], say: `The search is for ${wanted}. Each sign has to agree with all that come after it.`, vars: { wanted }, way: { cells, kids, root: 0 }, row: { cells } }
        for (const [i, sign] of signs.entries()) {
          const later = range(i + 1, n), draw = (tone) => ({ way: { cells, kids, root: 0, tone }, row: { cells, tone } })
          if (sign === wanted) {
            yield { at: 'found', say: later.length ? `${sign} is the number looked for. The search stops here, but ${later.length === 1 ? `a ${signs[i + 1]} follows` : `${later.length} more signs follow`}: false.` : `${sign} is the number looked for, and no sign follows. That is how it should be: true.`, ...draw({ kept: range(0, i), [later.length ? 'pair' : 'good']: [i], bad: later }) }
            return !later.length
          }
          const left = wanted < sign, odd = later.find((j) => signs[j] < sign !== left), side = left ? 'smaller' : 'larger'
          if (odd !== undefined) {
            yield { at: ['turn', 'check', 'no'], say: `At ${sign} the search goes ${left ? 'left' : 'right'}, so all later signs must be ${side}. ${signs[odd]} is not, and the notes are wrong.`, ...draw({ kept: range(0, i), now: [i], pair: range(i + 1, odd), bad: [odd] }) }
            return false
          }
          yield { at: ['turn', ...(later.length ? ['check'] : [])], say: `At ${sign} the search goes ${left ? 'left' : 'right'}. ${later.length ? `${later.length === 1 ? `The later sign ${signs[n - 1]} is` : `All later signs are`} ${side}, as it should be.` : 'No sign follows, so the way ends there.'}`, ...draw({ kept: range(0, i), now: [i], pair: later }) }
        }
        yield { at: 'yes', say: 'No two signs contradict each other. There can be such a cellar: true.', way: { cells, kids, root: 0, tone: { good: range(0, n) } }, row: { cells, tone: { good: range(0, n) } } }
        return true
      },
      code: {
        python: `
def can_be_the_way(wanted, signs):
    n = len(signs)
    for i in range(n):
        if signs[i] == wanted:
            return i == n - 1                      #@ found
        left = wanted < signs[i]                   #@ turn
        for j in range(i + 1, n):
            if (signs[j] < signs[i]) != left:      #@ check
                return False                       #@ no
    return True                                    #@ yes
`,
        js: `
function canBeTheWay(wanted, signs) {
  const n = signs.length;
  for (let i = 0; i < n; i++) {
    if (signs[i] === wanted) return i === n - 1;   //@ found
    const left = wanted < signs[i];                //@ turn
    for (let j = i + 1; j < n; j++) {
      if (signs[j] < signs[i] !== left) {          //@ check
        return false;                              //@ no
      }
    }
  }
  return true;                                     //@ yes
}
`,
        java: `
class Solution {
  static boolean canBeTheWay(int wanted, int[] signs) {
    int n = signs.length;
    for (int i = 0; i < n; i++) {
      if (signs[i] == wanted) return i == n - 1;   //@ found
      boolean left = wanted < signs[i];            //@ turn
      for (int j = i + 1; j < n; j++) {
        if (signs[j] < signs[i] != left) {         //@ check
          return false;                            //@ no
        }
      }
    }
    return true;                                   //@ yes
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBeTheWay(int wanted, vector<int>& signs) {
  int n = signs.size();
  for (int i = 0; i < n; i++) {
    if (signs[i] == wanted) return i == n - 1;     //@ found
    bool left = wanted < signs[i];                 //@ turn
    for (int j = i + 1; j < n; j++) {
      if ((signs[j] < signs[i]) != left) {         //@ check
        return false;                              //@ no
      }
    }
  }
  return true;                                     //@ yes
}
`,
      },
    },
    {
      id: 'two-rows',
      name: 'Two rows: the smaller and the larger signs',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every sign is put into one of two rows, and then it is compared with its neighbour there. Both rows together hold at most n numbers.',
      idea: [
        'Put the signs that are smaller than `wanted` into one row and the larger ones into another, each in the order of the way.',
        'At a smaller sign the search goes right, so everything after it is larger than this sign. Then the smaller signs must rise from one to the next. In the same way the larger ones must fall.',
        'The number itself can only be the last sign, because the search stops there.',
      ],
      right: 'Take any two signs. If one is smaller than `wanted` and the other larger, they never contradict each other: the later one is on the side of `wanted`, where the search went. If both are smaller, the later one must be larger than the earlier one, and for larger signs it is the other way round. In a row it is enough that neighbours are in order.',
      use: 'When you want to see at one glance why notes are wrong. The rule “one row rises, the other falls” is short to remember.',
      views: { signs: { type: 'row', label: 'signs, in the order of the way', index: false }, smaller: { type: 'row', label: 'smaller than wanted: must rise', index: false }, larger: { type: 'row', label: 'larger than wanted: must fall', index: false } },
      *steps({ wanted, signs }) {
        const n = signs.length, smaller = [], larger = []
        const draw = (i, a = {}, b = {}) => ({ signs: { cells: signs, tone: i === null ? {} : { gone: range(0, i), now: [i] } }, smaller: { cells: [...smaller], tone: a }, larger: { cells: [...larger], tone: b } })
        for (const [i, sign] of signs.entries()) {
          if (sign === wanted && i < n - 1) {
            yield { at: 'found', say: `${sign} is the number looked for. The search stops here, but the notes go on: false.`, vars: { wanted }, ...draw(i) }
            return false
          }
          if (sign === wanted) { yield { at: [], say: `The last sign shows ${sign}, the number looked for. It belongs to neither row.`, vars: { wanted }, ...draw(i) }; continue }
          const low = sign < wanted
          ;(low ? smaller : larger).push(sign)
          yield { at: low ? 'small' : 'large', say: `${sign} is ${low ? 'smaller' : 'larger'} than ${wanted}. Put it into the ${low ? 'upper' : 'lower'} row.`, vars: { wanted }, ...draw(i, low ? { now: [smaller.length - 1] } : {}, low ? {} : { now: [larger.length - 1] }) }
        }
        for (const [name, row, wrong, mark, no] of [['smaller', smaller, (a, b) => b < a, 'rise', 'dip'], ['larger', larger, (a, b) => b > a, 'fall', 'jump']]) {
          const i = row.findIndex((x, k) => k && wrong(row[k - 1], x)), on = (tone) => (name === 'smaller' ? [tone, {}] : [{}, tone])
          if (i > 0) {
            yield { at: [mark, no], say: `After the ${row[i - 1]} comes ${row[i]}. This row has to ${mark}, and here it does not: false.`, ...draw(null, ...on({ kept: range(0, i - 1), pair: [i - 1], bad: [i] })) }
            return false
          }
          yield { at: row.length > 1 ? mark : [], say: row.length > 1 ? `${listed(row)}: the ${name} ones only ${mark}, as they should.` : `The row of the ${name} ones has ${row.length ? 'a single number' : 'no number'}, so nothing can be wrong there.`, ...draw(null, ...on({ kept: range(0, row.length) })) }
        }
        yield { at: 'yes', say: 'Both rows are in order, so no two signs contradict each other: true.', ...draw(null, { good: range(0, smaller.length) }, { good: range(0, larger.length) }) }
        return true
      },
      code: {
        python: `
def can_be_the_way(wanted, signs):
    smaller, larger = [], []
    for i, sign in enumerate(signs):
        if sign < wanted:
            smaller.append(sign)                   #@ small
        elif sign > wanted:
            larger.append(sign)                    #@ large
        elif i < len(signs) - 1:
            return False                           #@ found
    for i in range(1, len(smaller)):
        if smaller[i] < smaller[i - 1]:            #@ rise
            return False                           #@ dip
    for i in range(1, len(larger)):
        if larger[i] > larger[i - 1]:              #@ fall
            return False                           #@ jump
    return True                                    #@ yes
`,
        js: `
function canBeTheWay(wanted, signs) {
  const smaller = [], larger = [];
  for (let i = 0; i < signs.length; i++) {
    if (signs[i] < wanted) {
      smaller.push(signs[i]);                      //@ small
    } else if (signs[i] > wanted) {
      larger.push(signs[i]);                       //@ large
    } else if (i < signs.length - 1) {
      return false;                                //@ found
    }
  }
  for (let i = 1; i < smaller.length; i++) {
    if (smaller[i] < smaller[i - 1]) {             //@ rise
      return false;                                //@ dip
    }
  }
  for (let i = 1; i < larger.length; i++) {
    if (larger[i] > larger[i - 1]) {               //@ fall
      return false;                                //@ jump
    }
  }
  return true;                                     //@ yes
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canBeTheWay(int wanted, int[] signs) {
    List<Integer> smaller = new ArrayList<>(), larger = new ArrayList<>();
    for (int i = 0; i < signs.length; i++) {
      if (signs[i] < wanted) {
        smaller.add(signs[i]);                     //@ small
      } else if (signs[i] > wanted) {
        larger.add(signs[i]);                      //@ large
      } else if (i < signs.length - 1) {
        return false;                              //@ found
      }
    }
    for (int i = 1; i < smaller.size(); i++) {
      if (smaller.get(i) < smaller.get(i - 1)) {   //@ rise
        return false;                              //@ dip
      }
    }
    for (int i = 1; i < larger.size(); i++) {
      if (larger.get(i) > larger.get(i - 1)) {     //@ fall
        return false;                              //@ jump
      }
    }
    return true;                                   //@ yes
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBeTheWay(int wanted, vector<int>& signs) {
  vector<int> smaller, larger;
  for (size_t i = 0; i < signs.size(); i++) {
    if (signs[i] < wanted) {
      smaller.push_back(signs[i]);                 //@ small
    } else if (signs[i] > wanted) {
      larger.push_back(signs[i]);                  //@ large
    } else if (i < signs.size() - 1) {
      return false;                                //@ found
    }
  }
  for (size_t i = 1; i < smaller.size(); i++) {
    if (smaller[i] < smaller[i - 1]) {             //@ rise
      return false;                                //@ dip
    }
  }
  for (size_t i = 1; i < larger.size(); i++) {
    if (larger[i] > larger[i - 1]) {               //@ fall
      return false;                                //@ jump
    }
  }
  return true;                                     //@ yes
}
`,
      },
    },
    {
      id: 'two-bounds',
      name: 'Keep what is still open between two bounds',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each sign is compared with two bounds and moves one of them. 200,000 signs need about 400,000 comparisons and two numbers of memory.',
      idea: [
        'All rules of the signs so far can be said with two numbers: what comes now is larger than `low` and smaller than `high`. At first everything is open.',
        'A sign has to lie between the two. Then it becomes a bound itself: a smaller one than `wanted` is the new `low`, a larger one the new `high`. What is open only shrinks.',
        'The sign that shows `wanted` becomes both at once. Nothing lies between a number and itself, so after it every sign is refused, without a special case.',
      ],
      right: 'Each sign that was passed on the left of `wanted` asks for larger numbers, each on the right for smaller ones. Of all these rules the last one on each side is the strictest, because the sign that set it lay between the older bounds. So a new sign keeps all rules exactly when it keeps these two.',
      use: 'The one to take. It reads the signs one at a time, so it can stop at the first wrong one.',
      views: { signs: { type: 'row', label: 'signs, in the order of the way', index: false }, scale: { type: 'line', label: 'numbers that are still open' } },
      *steps({ wanted, signs }) {
        let low = 0, high = 1000000001
        const n = signs.length, name = (x) => (x === 0 || x === 1000000001 ? 'open' : x)
        yield { at: 'begin', say: `The search is for ${wanted}. Before the first sign every number can come.`, vars: { wanted }, signs: { cells: signs }, scale: scale(wanted, signs, 0, {}, low, high) }
        for (const [i, sign] of signs.entries()) {
          const out = sign <= low ? low : sign >= high ? high : null, seen = signs.slice(0, i)
          if (out !== null) {
            yield { at: ['check', 'no'], say: low === high ? `The search has ended at ${wanted}, and nothing is open any more. But a ${sign} follows: false.` : `${sign} lies outside. At ${out} the search went ${out === low ? 'right' : 'left'}, so only ${out === low ? 'larger' : 'smaller'} numbers can come: false.`, vars: { low: name(low), high: name(high) }, signs: { cells: signs, tone: { kept: range(0, i), bad: [i] } }, scale: scale(wanted, signs, i + 1, { kept: seen.filter((s) => s !== out), pair: [out], bad: [sign] }, low, high) }
            return false
          }
          const marks = ['check', ...(sign <= wanted ? ['low'] : []), ...(sign >= wanted ? ['high'] : [])]
          if (sign <= wanted) low = sign
          if (sign >= wanted) high = sign
          yield { at: marks, say: sign === wanted ? `${sign} is open, and it is the number looked for. Now it is both bounds, and nothing can follow.` : `${sign} is still open. It is ${sign < wanted ? 'smaller' : 'larger'} than ${wanted}, so everything after it is ${sign < wanted ? 'larger' : 'smaller'} than ${sign}.`, vars: { low: name(low), high: name(high) }, signs: { cells: signs, tone: { kept: range(0, i), now: [i] } }, scale: scale(wanted, signs, i + 1, { kept: seen, now: [sign] }, low, high) }
        }
        yield { at: 'yes', say: 'Every sign was open when it came. There can be such a cellar: true.', vars: { low: name(low), high: name(high) }, signs: { cells: signs, tone: { good: range(0, n) } }, scale: scale(wanted, signs, n, { good: signs }, low, high) }
        return true
      },
      code: {
        python: `
def can_be_the_way(wanted, signs):
    low, high = 0, 1000000001                      #@ begin
    for sign in signs:
        if sign <= low or sign >= high:            #@ check
            return False                           #@ no
        if sign <= wanted:
            low = sign                             #@ low
        if sign >= wanted:
            high = sign                            #@ high
    return True                                    #@ yes
`,
        js: `
function canBeTheWay(wanted, signs) {
  let low = 0, high = 1000000001;                  //@ begin
  for (const sign of signs) {
    if (sign <= low || sign >= high) {             //@ check
      return false;                                //@ no
    }
    if (sign <= wanted) low = sign;                //@ low
    if (sign >= wanted) high = sign;               //@ high
  }
  return true;                                     //@ yes
}
`,
        java: `
class Solution {
  static boolean canBeTheWay(int wanted, int[] signs) {
    int low = 0, high = 1000000001;                //@ begin
    for (int sign : signs) {
      if (sign <= low || sign >= high) {           //@ check
        return false;                              //@ no
      }
      if (sign <= wanted) low = sign;              //@ low
      if (sign >= wanted) high = sign;             //@ high
    }
    return true;                                   //@ yes
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBeTheWay(int wanted, vector<int>& signs) {
  int low = 0, high = 1000000001;                  //@ begin
  for (int sign : signs) {
    if (sign <= low || sign >= high) {             //@ check
      return false;                                //@ no
    }
    if (sign <= wanted) low = sign;                //@ low
    if (sign >= wanted) high = sign;               //@ high
  }
  return true;                                     //@ yes
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares a sign only with the one before',
      js: `
function canBeTheWay(wanted, signs) {
  for (let i = 0; i + 1 < signs.length; i++) {
    if (signs[i] === wanted) return false;
    if (signs[i + 1] < signs[i] !== wanted < signs[i]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Goes on after the number was found',
      js: `
function canBeTheWay(wanted, signs) {
  let low = 0, high = Infinity;
  for (const sign of signs) {
    if (sign <= low || sign >= high) return false;
    if (sign < wanted) low = sign;
    if (sign > wanted) high = sign;
  }
  return true;
}
`,
    },
    {
      name: 'Demands that the number is found',
      js: `
function canBeTheWay(wanted, signs) {
  let low = 0, high = Infinity;
  for (const sign of signs) {
    if (sign <= low || sign >= high) return false;
    if (sign <= wanted) low = sign;
    if (sign >= wanted) high = sign;
  }
  return signs[signs.length - 1] === wanted;
}
`,
    },
    {
      name: 'Watches only the lower bound',
      js: `
function canBeTheWay(wanted, signs) {
  let low = 0;
  for (let i = 0; i < signs.length; i++) {
    if (signs[i] <= low) return false;
    if (signs[i] === wanted) return i === signs.length - 1;
    if (signs[i] < wanted) low = signs[i];
  }
  return true;
}
`,
    },
    {
      name: 'Demands that each sign comes closer',
      js: `
function canBeTheWay(wanted, signs) {
  for (let i = 1; i < signs.length; i++) {
    if (Math.abs(signs[i] - wanted) >= Math.abs(signs[i - 1] - wanted)) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only one sign back', text: 'A turn to the left at the entrance counts for the whole way, not only for the next fork. A later sign can fit to its neighbour and still be impossible because of a turn long ago. Two bounds remember all turns.', wrong: 'Compares a sign only with the one before', shows: { wanted: 30, signs: [20, 50, 10] } },
    { title: 'Reading on behind the goal', text: 'When a sign shows the number, the search is over. A test that only asks “smaller or larger” does nothing at the number itself and lets more signs pass.', wrong: 'Goes on after the number was found', shows: { wanted: 40, signs: [70, 40, 55] } },
    { title: 'Believing that every search finds something', text: 'Most trees do not hold every number. A search that ends at an empty place is a right one, and the last sign is then any number.', wrong: 'Demands that the number is found', shows: { wanted: 9, signs: [4, 15, 11] } },
    { title: 'Mixing up “closer” and “between”', text: 'The open stretch shrinks with each sign, but the sign itself may lie further away than the one before, just on the other side. Compare with the bounds and not with the distance.', wrong: 'Demands that each sign comes closer', shows: { wanted: 50, signs: [90, 45, 80] } },
  ],
  questions: [
    { q: 'Why is there always a tree when the check passes?', a: 'Hang each sign below the one before, on the left or right as the search turns. Every number then lies on the correct side of all above it, and that is all a search tree asks for. Other branches can stay empty.' },
    { q: 'How many different trees have this way?', a: 'Without end, if other numbers may hang beside the way. Of the trees that hold only these signs there is exactly one, a single branch.' },
    { q: 'Is that the same as halving a sorted list?', a: 'It is the same thinking. Halving also keeps two bounds and looks at a number between them. There it is the one in the middle, here the tree decides which number it is.' },
    { q: 'What if equal numbers are allowed on one side?', a: 'Then one of the two comparisons lets the bound itself pass. If equal ones hang on the left, a later sign may be as large as `high`, and the search may go on when it looks for all copies.' },
  ],
  related: ['search-in-a-search-tree', 'can-this-be-a-root-first-walk', 'is-it-a-search-tree'],
}
