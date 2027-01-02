const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const pairsSaid = (n) => (n === 1 ? '1 pair' : `${n} pairs`)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
// The worths within reach of a row of n pins, and the worths of all rows up to N
const reachOf = (digits, worth, n) => {
  const seen = new Set()
  digits.forEach((d, i) => {
    const rest = n - i - 1
    if (rest === 0 && d & 1) seen.add(0)
    if (rest > 0 && d & 2) seen.add(worth[rest])
    if (d & 4) for (let a = 1; 2 * a <= rest; a++) seen.add(worth[a] ^ worth[rest - a])
  })
  return seen
}
const worthsOf = (rule, N) => { const digits = [...rule].map(Number), worth = [0]; for (let n = 1; n <= N; n++) { const seen = reachOf(digits, worth, n); let w = 0; while (seen.has(w)) w++; worth.push(w) } return worth }
const TOP = 1200, known = new Map()
// Where the pattern starts and how long it is, if 1,200 rows are enough to prove it
const patternOf = (rule) => {
  if (!known.has(rule)) {
    const worth = worthsOf(rule, TOP)
    let found
    for (let p = 1; p < TOP && !found; p++) {
      let start = TOP - p + 1
      while (start > 0 && worth[start - 1] === worth[start - 1 + p]) start--
      if (2 * start + 2 * p + rule.length <= TOP) found = { worth, start, p }
    }
    known.set(rule, found)
  }
  return known.get(rule)
}
const ROWS = { type: 'row', label: 'pins in each row' }
const WORTHS = { type: 'row', label: 'worth by the number of pins' }
const rowsView = (rows, tone = {}) => ({ cells: rows, tone })
const spell = (d) => (d === 0 ? 'nothing' : spoken([d & 1 && 'a whole row', d & 2 && 'the end of a row', d & 4 && 'the middle'].filter(Boolean), 'or'))
const RULES = ['3', '33', '7', '77', '147', '15', '4', '73', '07', '5', '2', '05', '137', '1044', '55']

export default {
  rank: 23041,
  title: 'A row of a billion pins',
  known: ['Octal game', 'Guy-Smith periodicity theorem', "Kayles and Dawson's chess"],
  also: ['octal games', 'grundy values that become periodic', 'period of a nim sequence', 'taking and breaking games'],
  level: 'very hard',
  sections: ['number-theory'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'dynamic programming', 'remainders'],
  topics: [],
  about: 'A rule of four digits says which throws are allowed, and a row may have a million billion pins. With which pairs of rows does the beginner lose?',

  task: [
    'Two giants go bowling. In a row the pins stand side by side without a gap, and a row may have up to a million billion of them. The giants throw in turn. Each throw knocks down some neighbouring pins of **one** row, and whoever cannot make an allowed throw loses.',
    '`rule` has up to four digits. Digit k, counted from the left, is for throws that knock down exactly k pins. It is the sum of what is allowed: 1 for clearing a whole row of k pins, 2 for taking k pins from an end so that one shorter row stays, and 4 for taking k pins from the middle so that two rows stay. So with 7 all such throws are allowed, and with 0 none.',
    'For a game, two of the given `rows` are set up. Return the number of pairs of rows with which the giant who begins loses if neither makes a mistake. Two rows of the same length are still two different rows.',
  ],
  call: {
    name: 'lostPairs',
    takes: {
      rule: { type: 'string', label: 'Rule', letters: '01234567', lettersSay: 'only digits from 0 to 7', least: 1, upTo: 4, most: 4 },
      rows: { type: 'long[]', label: 'Pins in each row', min: 1, max: 1000000000000000, least: 1, upTo: 1000, most: 6 },
    },
    gives: 'int',
    valid: ({ rule }) => (patternOf(rule) ? undefined : 'For this rule no pattern is proven within the first 1,200 rows. Try another one, such as 77.'),
  },
  examples: [
    { in: { rule: '147', rows: [4, 5, 3, 1, 2, 9] }, out: 4, why: 'With 3 and 1 each giant has one throw, and then the first one is stuck. The same is true for 3 and 9, for 1 and 9, and for 4 and 5. With the other pairs the first one can win.' },
    { in: { rule: '3', rows: [4, 7, 2, 9] }, out: 2, why: 'Each throw takes one pin from an end. So the game lasts 4 + 2 or 7 + 9 throws, an even number. With an even and an odd row the first giant makes the last throw.' },
    { in: { rule: '77', rows: [2, 7, 10] }, out: 3, why: 'One pin or two neighbouring ones may fall, anywhere. Each of the three pairs is lost for the one who begins, although no two rows are of the same length.' },
  ],
  limits: [
    { is: '1 to 1,000 rows', so: 'There are up to 499,500 pairs. Playing for each of them is out of the question, one number for each row is not.' },
    { is: 'Up to 1,000,000,000,000,000 pins in a row', so: 'No table can have a place for each length. A pattern is needed, and a reason why it goes on forever.' },
    { is: 'Rules of 1 to 4 digits', met: ({ rule }) => rule.length === 4, so: 'For some rules nobody has found a pattern yet. They do not occur here: the first 1,200 rows are enough to see the pattern and to prove it.' },
  ],
  hints: [
    'Two rows do not touch each other. Give each row length a number so that two rows are lost for the one who begins if their numbers are equal. What is the number when a throw leaves two parts?',
    'The worth of a row is the smallest number that no throw leads to, and two parts together are worth the XOR of their worths. Write down the worths of the first hundred rows for the rule 77 and look for a repeat.',
    'Say the worths repeat with period p from some start on. A throw leaves a part that is at least nearly half as long as the row. When is this part long enough to be made p shorter without a change?',
  ],
  asks: {
    views: { lane: { type: 'row', label: 'the lane, I is a pin', index: false } },
    *steps() {
      const show = (say, text, tone = {}) => ({ say, lane: { cells: [...text].map((c) => (c === '.' ? '' : c)), tone } })
      yield show('The rule is 147. A row of 5 pins and a row of 4 are set up.', 'IIIII.IIII')
      yield show('The first digit is 1: a single pin may be taken only if it stands alone.', 'IIIII.IIII', { bad: [0, 4, 6, 9] })
      yield show('The second digit is 4: two pins may fall in the middle, so that a row stays on both sides.', 'I..II.IIII', { now: [1, 2] })
      yield show('The third digit is 7: three pins may fall anywhere. Here one pin stays of the other row.', 'I..II.I...', { now: [7, 8, 9] })
      yield show('The single pins can be taken. The two pins that stand together cannot, because nothing would stay.', 'I..II.I...', { good: [0, 6], bad: [3, 4] })
      yield show('Whoever cannot throw loses. With 5 and 4 that is the giant who began, so this pair counts.', '...II.....', { bad: [3, 4] })
    },
  },
  hidden: [
    { name: 'Only one row', in: { rule: '77', rows: [5] }, breaks: 'Counting a row with itself. One row gives no pair, so the answer is 0.' },
    { name: 'No throw at all', in: { rule: '4', rows: [1, 2, 3, 2] }, breaks: 'Letting a throw from the middle leave only one row. From 1 or 2 pins nothing can be taken here.', catches: ['Lets one side of the middle be empty'] },
    { name: 'The first lengths are different', in: { rule: '147', rows: [8, 7, 8] }, breaks: 'Dividing by the period from 0 on. A row of 8 pins is not worth the same as no row at all.', catches: ['Starts the pattern at 0'] },
    { name: 'Two parts that are alike', in: { rule: '07', rows: [9, 4, 2, 3, 7] }, breaks: 'Adding the worths of the two parts. Two equal parts are worth nothing together.', catches: ['Adds the two parts'] },
    { name: 'Rows that end in a 4', in: { rule: '1044', rows: [6, 9, 5, 1, 8] }, breaks: 'Mixing up the digits. Two pins may never fall, and three or four only in the middle.' },
    { name: 'All rows alike', size: 1000, make: (r, n) => ({ rule: '77', rows: Array(n).fill(1000000000000000) }), want: ({ rows }) => (rows.length * (rows.length - 1)) / 2, breaks: 'Playing at all. The second giant can copy each throw in the other row, so all pairs are lost.', catches: ['play-with-both-rows', 'worths-up-to-the-longest-row'] },
    { name: 'Rows up to 3,000 pins', size: 1000, make: (r, n) => ({ rule: '77', rows: r.ints(n, 1, 3000) }), breaks: 'Playing each pair. Already two rows of 50 pins can stand in millions of ways.', catches: ['play-with-both-rows', 'Starts the pattern at 0', 'Counts only rows of equal length'] },
    { name: 'The latest pattern, short rows', size: 1000, make: (r, n) => ({ rule: '0155', rows: r.ints(n, 1, 3000) }), breaks: 'Believing in a pattern too early. Here it begins with row 405 and has a length of 190.', catches: ['play-with-both-rows', 'Trusts the first 100 rows'] },
    { name: 'Longest rows, both throws allowed', size: 1000, make: 'random', breaks: 'A table up to the longest row. Nobody has room for a million billion numbers.', catches: ['play-with-both-rows', 'worths-up-to-the-longest-row', 'Adds the two parts'] },
    { name: 'Longest rows, the latest pattern', size: 1000, make: (r, n) => ({ rule: '0155', rows: r.ints(n, 999999999000000, 1000000000000000) }), breaks: 'Working out the remainder from the wrong start. Each row is far behind it, so one wrong place spoils all.', catches: ['play-with-both-rows', 'worths-up-to-the-longest-row', 'Trusts the first 100 rows', 'Starts the pattern at 0'] },
    { name: 'A late start and a short period', size: 1000, make: (r, n) => ({ rule: '451', rows: r.ints(n, 1, 2000) }), breaks: 'Looking for the pattern among the first rows. It has a length of 20 only, but it does not begin before row 498.', catches: ['play-with-both-rows', 'Trusts the first 100 rows'] },
  ],
  random: (r, n) => (n ? { rule: '77', rows: r.ints(n, 1, 1000000000000000) } : { rule: r.pick(RULES), rows: r.ints(r.int(1, 6), 1, 9) }),
  worst: (n) => ({ rule: '77', rows: upTo(n).map((i) => 1000000000000000 - i * 7919) }),

  approaches: [
    {
      id: 'play-with-both-rows',
      name: 'Play through each pair of rows',
      time: 'O(n² · ways)', space: 'O(ways)', growth: false,
      cost: 'n rows make n · (n − 1) / 2 pairs. The pins that stand can be split into rows in many ways: 20 pins in 627, and 100 pins in about 190 million.',
      idea: [
        'Write a position as the sorted list of all rows that stand. A throw takes one row out of the list and puts back no row, one or two.',
        'A position is won if some throw leads to a lost one. If no throw is allowed, or if all lead to won positions, it is lost. Keep the marks, because the same lists turn up again and again.',
        'Ask for each pair of rows, and count the lost ones.',
      ],
      right: 'The marks follow the rules directly. With each throw at least one pin falls, so the lists get smaller and the game ends. Sorting loses nothing, since the order of the rows on the lane has no meaning.',
      use: 'For rows of up to some 20 pins, and to check the worths of a new rule.',
      views: { rows: ROWS, lost: { type: 'set', label: 'lost positions, the latest ones' } },
      *steps({ rule, rows }) {
        const digits = [...rule].map(Number), marks = new Map(), lost = []
        const wins = (state) => {
          const key = state.join(' ')
          if (marks.has(key)) return marks.get(key)
          let won = false
          for (let i = 0; i < state.length && !won; i++) for (let k = 1; k <= digits.length && k <= state[i] && !won; k++) {
            const others = state.filter((_, j) => j !== i), rest = state[i] - k, d = digits[k - 1], next = (...parts) => !wins([...others, ...parts].sort((a, b) => a - b))
            if (rest === 0) won = (d & 1) > 0 && next()
            else { won = (d & 2) > 0 && next(rest); if (d & 4) for (let a = 1; 2 * a <= rest && !won; a++) won = next(a, rest - a) }
          }
          marks.set(key, won)
          if (!won) lost.push(key || 'none')
          return won
        }
        let count = 0
        yield { at: 'begin', say: `The rule is ${rule}. ${digits.slice(0, 2).map((d, i) => `${i ? 'For 2 pins' : 'For 1 pin'}: ${spell(d)}.`).join(' ')} Play through each pair.`, vars: { count }, rows: rowsView(rows), lost: { cells: [] } }
        for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
          const won = wins([rows[i], rows[j]].sort((a, b) => a - b))
          if (!won) count++
          yield { at: won ? 'pair' : ['pair', 'count'], say: `${rows[i]} and ${rows[j]}: ${won ? 'the giant who begins can win.' : 'every throw leads to a won position, or there is none. Count this pair.'}`, vars: { i, j, count }, rows: rowsView(rows, { [won ? 'now' : 'good']: [i, j] }), lost: { cells: lost.slice(-12), tone: {} } }
        }
        yield { at: 'end', say: `All pairs are played. Return ${count}.`, vars: { count }, rows: rowsView(rows), lost: { cells: lost.slice(-12), tone: {} } }
        return count
      },
      code: {
        python: `
def lost_pairs(rule, rows):
    known = {}

    def after(state):
        for i, n in enumerate(state):
            others = state[:i] + state[i + 1:]
            for k in range(1, min(len(rule), n) + 1):
                d, rest = int(rule[k - 1]), n - k
                if rest == 0 and d & 1:
                    yield others
                if rest > 0 and d & 2:
                    yield others + [rest]
                if d & 4:
                    for a in range(1, rest // 2 + 1):
                        yield others + [a, rest - a]

    def wins(state):
        key = tuple(sorted(state))
        if key not in known:
            known[key] = any(not wins(next_one) for next_one in after(list(key)))
        return known[key]

    count = 0                                        #@ begin
    for i in range(len(rows)):
        for j in range(i + 1, len(rows)):
            if not wins([rows[i], rows[j]]):         #@ pair
                count += 1                           #@ count
    return count                                     #@ end
`,
        js: `
function lostPairs(rule, rows) {
  const known = new Map();
  function* after(state) {
    for (let i = 0; i < state.length; i++) {
      const others = state.filter((_, j) => j !== i);
      for (let k = 1; k <= rule.length && k <= state[i]; k++) {
        const d = Number(rule[k - 1]), rest = state[i] - k;
        if (rest === 0 && d & 1) yield others;
        if (rest > 0 && d & 2) yield [...others, rest];
        if (d & 4) {
          for (let a = 1; 2 * a <= rest; a++) yield [...others, a, rest - a];
        }
      }
    }
  }
  function wins(state) {
    state.sort((a, b) => a - b);
    const key = state.join(' ');
    if (known.has(key)) return known.get(key);
    let won = false;
    for (const next of after(state)) {
      if (!wins(next)) { won = true; break; }
    }
    known.set(key, won);
    return won;
  }
  let count = 0;                                     //@ begin
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (!wins([rows[i], rows[j]])) count++;        //@ pair count
    }
  }
  return count;                                      //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static final Map<String, Boolean> known = new HashMap<>();

  // Row i is replaced by the parts a and b. A 0 means: no such part
  static boolean loses(long[] state, int i, long a, long b, String rule) {
    long[] next = Arrays.copyOf(state, state.length + 1);
    next[i] = a;
    next[state.length] = b;
    Arrays.sort(next);
    int zeros = 0;
    while (zeros < next.length && next[zeros] == 0) zeros++;
    return !wins(Arrays.copyOfRange(next, zeros, next.length), rule);
  }

  static boolean wins(long[] state, String rule) {
    String key = Arrays.toString(state);
    Boolean mark = known.get(key);
    if (mark != null) return mark;
    boolean won = false;
    for (int i = 0; i < state.length && !won; i++) {
      for (int k = 1; k <= rule.length() && k <= state[i] && !won; k++) {
        int d = rule.charAt(k - 1) - '0';
        long rest = state[i] - k;
        if (rest == 0 && (d & 1) > 0) won = loses(state, i, 0, 0, rule);
        if (rest > 0 && (d & 2) > 0) won = loses(state, i, rest, 0, rule);
        if ((d & 4) > 0) {
          for (long a = 1; 2 * a <= rest && !won; a++) {
            won = loses(state, i, a, rest - a, rule);
          }
        }
      }
    }
    known.put(key, won);
    return won;
  }

  static int lostPairs(String rule, long[] rows) {
    known.clear();
    int count = 0;                                   //@ begin
    for (int i = 0; i < rows.length; i++) {
      for (int j = i + 1; j < rows.length; j++) {
        long[] pair = {Math.min(rows[i], rows[j]), Math.max(rows[i], rows[j])};
        if (!wins(pair, rule)) count++;              //@ pair count
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <string>
#include <vector>
using namespace std;

struct Lane {
  const string& rule;
  map<vector<long long>, bool> known;

  // Row i is replaced by the parts a and b. A 0 means: no such part
  bool loses(vector<long long> state, size_t i, long long a, long long b) {
    state[i] = a;
    state.push_back(b);
    state.erase(remove(state.begin(), state.end(), 0LL), state.end());
    return !wins(state);
  }

  bool wins(vector<long long> state) {
    sort(state.begin(), state.end());
    auto mark = known.find(state);
    if (mark != known.end()) return mark->second;
    bool won = false;
    for (size_t i = 0; i < state.size() && !won; i++) {
      for (int k = 1; k <= (int)rule.size() && k <= state[i] && !won; k++) {
        const int d = rule[k - 1] - '0';
        const long long rest = state[i] - k;
        if (rest == 0 && (d & 1)) won = loses(state, i, 0, 0);
        if (rest > 0 && (d & 2)) won = loses(state, i, rest, 0);
        if (d & 4) {
          for (long long a = 1; 2 * a <= rest && !won; a++) {
            won = loses(state, i, a, rest - a);
          }
        }
      }
    }
    return known[state] = won;
  }
};

int lostPairs(const string& rule, const vector<long long>& rows) {
  Lane lane{rule, {}};
  int count = 0;                                     //@ begin
  for (size_t i = 0; i < rows.size(); i++) {
    for (size_t j = i + 1; j < rows.size(); j++) {
      if (!lane.wins({rows[i], rows[j]})) count++;   //@ pair count
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'worths-up-to-the-longest-row',
      name: 'Fill a table of worths up to the longest row',
      time: 'O(m² · k + n)', space: 'O(m)', growth: false,
      cost: 'm is the length of the longest row, k the number of digits. For each length up to m all ways to leave two parts are tried. That is quick for 3,000 pins and hopeless for a billion.',
      idea: [
        'Two rows are two games side by side. Give each length a **worth**, the smallest number out of 0, 1, 2 … that no throw leads to. With two rows the one who begins loses exactly if both have the same worth.',
        'A throw that clears the row leads to 0. A throw from the end leads to the worth of the rest. A throw from the middle leaves two games, and together they are worth the XOR of their worths.',
        'Go through the lengths 1, 2, 3 and so on, and everything that is needed is there already. Then count how often each worth occurs among the rows: c rows with the same worth make c · (c − 1) / 2 pairs.',
      ],
      right: 'From a row worth w some throw leads to each smaller worth, and none leads to w. So the one who finds two equal worths always spoils the balance, and the other one can restore it. If the worths differ, the first throw makes them equal. This is why the whole game is described by one number for each row.',
      use: 'When the rows are short or when no pattern is known for the rule.',
      views: { worth: WORTHS, rows: ROWS },
      *steps({ rule, rows }) {
        const digits = [...rule].map(Number), m = Math.max(...rows), worth = [0]
        yield { at: 'begin', say: `The longest row has ${m === 1 ? '1 pin' : `${m} pins`}. A row without pins is worth 0.`, vars: {}, worth: { cells: [0] }, rows: rowsView(rows) }
        for (let n = 1; n <= m; n++) {
          const seen = reachOf(digits, worth, n), list = [...seen].sort((a, b) => a - b)
          let w = 0
          while (seen.has(w)) w++
          worth.push(w)
          yield { at: ['seen', 'worth'], say: `${n === 1 ? '1 pin' : `${n} pins`}: ${list.length ? `throws lead to the ${list.length === 1 ? 'worth' : 'worths'} ${spoken(list)}. The smallest number that is missing is ${w}.` : 'no throw is allowed, so the worth is 0.'}`, vars: { n }, worth: { cells: [...worth], tone: { now: [n] } }, rows: rowsView(rows) }
        }
        const counts = new Map()
        rows.forEach((x) => counts.set(worth[x], (counts.get(worth[x]) ?? 0) + 1))
        const pairs = sum([...counts.values()].map((c) => (c * (c - 1)) / 2)), same = [...counts].filter(([, c]) => c > 1)
        yield { at: 'pairs', say: same.length ? `${same.map(([w, c]) => `Worth ${w}: ${c} rows, ${pairsSaid((c * (c - 1)) / 2)}`).join('. ')}. Return ${pairs}.` : 'No worth occurs twice among the rows, so return 0.', vars: {}, worth: { cells: [...worth], tone: { good: [...new Set(rows.filter((x) => counts.get(worth[x]) > 1))] } }, rows: rowsView(rows, { good: upTo(rows.length).filter((i) => counts.get(worth[rows[i]]) > 1) }) }
        return pairs
      },
      code: {
        python: `
def lost_pairs(rule, rows):
    worth = [0]                                      #@ begin
    for n in range(1, max(rows) + 1):
        seen = set()
        for k in range(1, min(len(rule), n) + 1):
            d, rest = int(rule[k - 1]), n - k
            if rest == 0 and d & 1:
                seen.add(0)                          #@ seen
            if rest > 0 and d & 2:
                seen.add(worth[rest])                #@ seen
            if d & 4:
                for a in range(1, rest // 2 + 1):
                    seen.add(worth[a] ^ worth[rest - a])   #@ seen
        w = 0
        while w in seen:
            w += 1
        worth.append(w)                              #@ worth
    count = {}
    for row in rows:
        count[worth[row]] = count.get(worth[row], 0) + 1
    return sum(c * (c - 1) // 2 for c in count.values())   #@ pairs
`,
        js: `
function lostPairs(rule, rows) {
  const longest = Math.max(...rows), worth = [0];    //@ begin
  for (let n = 1; n <= longest; n++) {
    const seen = new Set();
    for (let k = 1; k <= rule.length && k <= n; k++) {
      const d = Number(rule[k - 1]), rest = n - k;
      if (rest === 0 && d & 1) seen.add(0);          //@ seen
      if (rest > 0 && d & 2) seen.add(worth[rest]);  //@ seen
      if (d & 4) {
        for (let a = 1; 2 * a <= rest; a++) seen.add(worth[a] ^ worth[rest - a]);   //@ seen
      }
    }
    let w = 0;
    while (seen.has(w)) w++;
    worth.push(w);                                   //@ worth
  }
  const count = new Map();
  for (const row of rows) count.set(worth[row], (count.get(worth[row]) || 0) + 1);
  let pairs = 0;
  for (const c of count.values()) pairs += c * (c - 1) / 2;   //@ pairs
  return pairs;                                      //@ pairs
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int lostPairs(String rule, long[] rows) {
    long longest = 0;
    for (long row : rows) longest = Math.max(longest, row);
    List<Integer> worth = new ArrayList<>(List.of(0));   //@ begin
    int[] seen = new int[1024];   // the worths stay far below this
    for (int n = 1; n <= longest; n++) {
      for (int k = 1; k <= rule.length() && k <= n; k++) {
        int d = rule.charAt(k - 1) - '0', rest = n - k;
        if (rest == 0 && (d & 1) > 0) seen[0] = n;   //@ seen
        if (rest > 0 && (d & 2) > 0) seen[worth.get(rest)] = n;   //@ seen
        if ((d & 4) > 0) {
          for (int a = 1; 2 * a <= rest; a++) seen[worth.get(a) ^ worth.get(rest - a)] = n;   //@ seen
        }
      }
      int w = 0;
      while (seen[w] == n) w++;
      worth.add(w);                                  //@ worth
    }
    Map<Integer, Integer> count = new HashMap<>();
    int pairs = 0;
    for (long row : rows) {
      int before = count.merge(worth.get((int) row), 1, Integer::sum) - 1;
      pairs += before;                               //@ pairs
    }
    return pairs;                                    //@ pairs
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <string>
#include <vector>
using namespace std;

int lostPairs(const string& rule, const vector<long long>& rows) {
  const long long longest = *max_element(rows.begin(), rows.end());
  vector<int> worth{0};                              //@ begin
  vector<long long> seen(1024, 0);   // the worths stay far below this
  for (long long n = 1; n <= longest; n++) {
    for (int k = 1; k <= (int)rule.size() && k <= n; k++) {
      const int d = rule[k - 1] - '0';
      const long long rest = n - k;
      if (rest == 0 && (d & 1)) seen[0] = n;         //@ seen
      if (rest > 0 && (d & 2)) seen[worth[rest]] = n;   //@ seen
      if (d & 4) {
        for (long long a = 1; 2 * a <= rest; a++) seen[worth[a] ^ worth[rest - a]] = n;   //@ seen
      }
    }
    int w = 0;
    while (seen[w] == n) w++;
    worth.push_back(w);                              //@ worth
  }
  map<int, int> count;
  int pairs = 0;
  for (long long row : rows) pairs += count[worth[row]]++;   //@ pairs
  return pairs;                                      //@ pairs
}
`,
      },
    },
    {
      id: 'a-pattern-that-is-proven',
      name: 'Find the pattern and prove that it goes on',
      time: 'O(T² · k + n)', space: 'O(T)', growth: false,
      cost: 'T is the size of the table, here 1,200, and k the number of digits. Filling it takes at most 1.5 million looks. After that each row costs one division, however long it is.',
      idea: [
        'Fill the table of worths for the first 1,200 lengths only. Then look for a period p: compare each worth with the one p places further on, from the end of the table backwards, and stop where two differ. This gives the start of the pattern.',
        'Seeing a repeat is not enough, it could break off later. But there is a length up to which it has to hold, and then it holds forever: **2 · start + 2 · p + k**. So take the first p for which this is still inside the table.',
        'The worth of a row before the start is read from the table. For a longer one take `start + (row - start) % p`. Then count the pairs of equal worths.',
      ],
      right: [
        'Take a row n that is longer than this bound. A throw knocks down at most k pins, so the longer part that stays has at least (n − k) / 2 pins, which is more than start + p. Make this part p shorter, and its worth is the same, as the pattern holds there.',
        'So each throw from n has a partner from n − p with the same worth, and the other way round too. Both rows have the same worths within reach, and hence the same worth. With n settled the next row follows in the same way, and so on without end.',
      ],
      use: 'For any game on rows in which a throw takes a few neighbouring pins. For some rules a period is known only after a million rows, for others none was ever found.',
      views: { table: { type: 'grid', label: 'the first worths, one line for each period' }, rows: ROWS },
      *steps({ rule, rows }) {
        const { worth, start, p } = patternOf(rule), wide = p < 3 ? 6 : p <= 12 ? p : 12, tall = 5
        const grid = (tone = {}) => ({ rows: upTo(tall).map((r) => upTo(wide).map((c) => worth[r * wide + c])), left: upTo(tall).map((r) => String(r * wide)), top: upTo(wide).map(String), tone })
        const cell = (n) => (n < wide * tall ? [[Math.floor(n / wide), n % wide]] : []), early = upTo(Math.min(start, wide * tall)).flatMap(cell)
        yield { at: 'table', say: `Work out the worths of the first 1,200 lengths for the rule ${rule}. Here are the first ${wide * tall}, row 0 at the top left.`, vars: {}, table: grid(), rows: rowsView(rows) }
        yield { at: 'start', say: `Compared from the end backwards, each worth is the same ${p === 1 ? 'as the next one' : `${p} places further on`}, down to the length ${start}.${start > 0 ? ` Before it there ${start === 1 ? 'is an exception' : 'are exceptions'}.` : ''}`, vars: { p, start }, table: grid({ gone: early }), rows: rowsView(rows) }
        yield { at: 'proof', say: `Is it proven? 2 · ${start} + 2 · ${p} + ${rule.length} = ${2 * start + 2 * p + rule.length}, and the table goes up to 1,200. So the pattern goes on forever.`, vars: { p, start }, table: grid({ gone: early }), rows: rowsView(rows) }
        const count = new Map()
        let pairs = 0
        for (let i = 0; i < rows.length; i++) {
          const place = rows[i] < start ? rows[i] : start + ((rows[i] - start) % p), w = worth[place], before = count.get(w) ?? 0
          pairs += before; count.set(w, before + 1)
          yield { at: ['place', 'pairs'], say: `${rows[i] === 1 ? '1 pin' : `${rows[i]} pins`}: ${rows[i] < start ? 'this is before the start, so look it up' : place === rows[i] ? 'this is within the first period' : `this is like ${place}`}. The worth is ${w}, and ${before === 0 ? 'no row before has it' : before === 1 ? '1 row before has it too' : `${before} rows before have it too`}.`, vars: { p, start, pairs }, table: grid({ gone: early, now: cell(place) }), rows: rowsView(rows, { now: [i], good: upTo(i).filter((j) => worth[rows[j]] === w) }) }
        }
        yield { at: 'end', say: `Return ${pairs}.`, vars: { p, start, pairs }, table: grid({ gone: early }), rows: rowsView(rows) }
        return pairs
      },
      code: {
        python: `
def lost_pairs(rule, rows):
    top, k = 1200, len(rule)
    worth = [0] * (top + 1)
    for n in range(1, top + 1):
        seen = set()
        for taken in range(1, min(k, n) + 1):
            d, rest = int(rule[taken - 1]), n - taken
            if rest == 0 and d & 1:
                seen.add(0)
            if rest > 0 and d & 2:
                seen.add(worth[rest])
            if d & 4:
                for a in range(1, rest // 2 + 1):
                    seen.add(worth[a] ^ worth[rest - a])
        while worth[n] in seen:
            worth[n] += 1                            #@ table
    for p in range(1, top):
        start = top - p + 1
        while start > 0 and worth[start - 1] == worth[start - 1 + p]:
            start -= 1                               #@ start
        if 2 * start + 2 * p + k <= top:             #@ proof
            break
    count, pairs = {}, 0
    for row in rows:
        place = row if row < start else start + (row - start) % p   #@ place
        before = count.get(worth[place], 0)
        pairs += before                              #@ pairs
        count[worth[place]] = before + 1
    return pairs                                     #@ end
`,
        js: `
function lostPairs(rule, rows) {
  const top = 1200, k = rule.length, worth = [0];
  for (let n = 1; n <= top; n++) {
    const seen = new Set();
    for (let taken = 1; taken <= k && taken <= n; taken++) {
      const d = Number(rule[taken - 1]), rest = n - taken;
      if (rest === 0 && d & 1) seen.add(0);
      if (rest > 0 && d & 2) seen.add(worth[rest]);
      if (d & 4) {
        for (let a = 1; 2 * a <= rest; a++) seen.add(worth[a] ^ worth[rest - a]);
      }
    }
    worth[n] = 0;
    while (seen.has(worth[n])) worth[n]++;           //@ table
  }
  let p = 0, start = top;
  do {
    p++;
    start = top - p + 1;
    while (start > 0 && worth[start - 1] === worth[start - 1 + p]) start--;   //@ start
  } while (2 * start + 2 * p + k > top);             //@ proof
  const count = new Map();
  let pairs = 0;
  for (const row of rows) {
    const place = row < start ? row : start + (row - start) % p;   //@ place
    const before = count.get(worth[place]) || 0;
    pairs += before;                                 //@ pairs
    count.set(worth[place], before + 1);
  }
  return pairs;                                      //@ end
}
`,
        java: `
class Solution {
  static int lostPairs(String rule, long[] rows) {
    int top = 1200, k = rule.length();
    int[] worth = new int[top + 1], seen = new int[1024], count = new int[1024];
    for (int n = 1; n <= top; n++) {
      for (int taken = 1; taken <= k && taken <= n; taken++) {
        int d = rule.charAt(taken - 1) - '0', rest = n - taken;
        if (rest == 0 && (d & 1) > 0) seen[0] = n;
        if (rest > 0 && (d & 2) > 0) seen[worth[rest]] = n;
        if ((d & 4) > 0) {
          for (int a = 1; 2 * a <= rest; a++) seen[worth[a] ^ worth[rest - a]] = n;
        }
      }
      while (seen[worth[n]] == n) worth[n]++;        //@ table
    }
    int p = 0, start;
    do {
      p++;
      start = top - p + 1;
      while (start > 0 && worth[start - 1] == worth[start - 1 + p]) start--;   //@ start
    } while (2 * start + 2 * p + k > top);           //@ proof
    int pairs = 0;
    for (long row : rows) {
      int place = row < start ? (int) row : start + (int) ((row - start) % p);   //@ place
      pairs += count[worth[place]]++;                //@ pairs
    }
    return pairs;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int lostPairs(const string& rule, const vector<long long>& rows) {
  const int top = 1200, k = rule.size();
  vector<int> worth(top + 1, 0), seen(1024, 0), before(1024, 0);
  for (int n = 1; n <= top; n++) {
    for (int taken = 1; taken <= k && taken <= n; taken++) {
      const int d = rule[taken - 1] - '0', rest = n - taken;
      if (rest == 0 && (d & 1)) seen[0] = n;
      if (rest > 0 && (d & 2)) seen[worth[rest]] = n;
      if (d & 4) {
        for (int a = 1; 2 * a <= rest; a++) seen[worth[a] ^ worth[rest - a]] = n;
      }
    }
    while (seen[worth[n]] == n) worth[n]++;          //@ table
  }
  int p = 0, start = top;
  do {
    p++;
    start = top - p + 1;
    while (start > 0 && worth[start - 1] == worth[start - 1 + p]) start--;   //@ start
  } while (2 * start + 2 * p + k > top);             //@ proof
  int pairs = 0;
  for (long long row : rows) {
    const long long place = row < start ? row : start + (row - start) % p;   //@ place
    pairs += before[worth[place]]++;                 //@ pairs
  }
  return pairs;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Counts only rows of equal length', 'worth[a] ^ worth[rest - a]', 1, 1200, 'row'],
    ['Lets one side of the middle be empty', 'worth[a] ^ worth[rest - a]', 0, 1200, 'worth[row < start ? row : start + (row - start) % p]'],
    ['Adds the two parts', 'worth[a] + worth[rest - a]', 1, 1200, 'worth[row < start ? row : start + (row - start) % p]'],
    ['Starts the pattern at 0', 'worth[a] ^ worth[rest - a]', 1, 1200, 'worth[row % p]'],
    ['Trusts the first 100 rows', 'worth[a] ^ worth[rest - a]', 1, 100, 'worth[row < start ? row : start + (row - start) % p]'],
  ].map(([name, two, least, top, value]) => ({
    name,
    js: `
function lostPairs(rule, rows) {
  const top = ${top}, worth = [0];
  for (let n = 1; n <= top; n++) {
    const seen = new Set();
    for (let taken = 1; taken <= rule.length && taken <= n; taken++) {
      const d = Number(rule[taken - 1]), rest = n - taken;
      if (rest === 0 && d & 1) seen.add(0);
      if (rest > 0 && d & 2) seen.add(worth[rest]);
      if (d & 4 && rest > 0) for (let a = ${least}; 2 * a <= rest; a++) seen.add(${two});
    }
    worth[n] = 0;
    while (seen.has(worth[n])) worth[n]++;
  }
  let p = 0, start = top;
  do {
    p++;
    start = top - p + 1;
    while (start > 0 && worth[start - 1] === worth[start - 1 + p]) start--;
  } while (start + 2 * p > top && p < top / 2);
  const count = new Map();
  let pairs = 0;
  for (const row of rows) {
    const key = ${value};
    pairs += count.get(key) || 0;
    count.set(key, (count.get(key) || 0) + 1);
  }
  return pairs;
}
`,
  })),
  mistakes: [
    { title: 'Counting only rows of equal length', text: 'With two equal rows the second giant copies each throw, so this pair is lost for sure. But rows of different length can be worth the same too, and with a long list of rows these are most of the pairs.', wrong: 'Counts only rows of equal length', shows: { rule: '77', rows: [2, 7] } },
    { title: 'Adding the worths of two parts', text: 'Two rows that stand side by side are worth the XOR of their worths, not the sum. Two parts of the same length cancel each other out.', wrong: 'Adds the two parts', shows: { rule: '77', rows: [2, 7, 10] } },
    { title: 'Starting the pattern at 0', text: 'Nearly every rule has exceptions in the beginning. Keep their worths in the table and use the remainder only from the start of the pattern on, counted from there.', wrong: 'Starts the pattern at 0', shows: { rule: '147', rows: [7, 8] } },
    { title: 'Giving the middle an empty side', text: 'The 4 needs pins on both sides. Taking pins at the end, so that one row stays, belongs to the 2, and clearing a row belongs to the 1. If a loop over the parts begins with 0, it mixes these up.', wrong: 'Lets one side of the middle be empty', shows: { rule: '4', rows: [1, 2] } },
  ],
  questions: [
    { q: 'What if I return a pattern that I only see?', a: 'It may be right, but there are rules whose worths seem to repeat for a while and then break off. For the rule 77 the last exception is row 70, and the period of 12 cannot be trusted before that. The bound turns what you see into a proof.' },
    { q: 'Why does the bound have the start twice?', a: 'A throw can leave two parts, and only the longer one is sure to be long. It has at least half of the pins that stay. To be behind the start with room for a period, the whole row must have more than twice as many.' },
    { q: 'How would I answer for three rows or more?', a: 'Join the worths of all rows with XOR. The one who begins loses if the result is 0. For two rows that means that both worths are equal, and this is why counting equal worths is enough here.' },
    { q: 'Which well-known games are among these rules?', a: 'With 77 one or two neighbouring pins fall, which is called Kayles. With 137 you get a game of Dawson that was invented with pawns on a chess board. And 3 is the plain game in which the number of pins alone decides.' },
  ],
  related: ['knock-down-one-or-two-pins', 'split-a-pile-into-two-unequal-ones', 'won-or-lost-for-any-allowed-moves', 'piles-with-allowed-moves'],
}
