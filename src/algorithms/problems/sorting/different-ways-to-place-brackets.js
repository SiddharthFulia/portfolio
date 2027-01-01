const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const SHOWN = { '-': '−', '*': '·', '+': '+' }
const tokens = (line) => line.match(/\d+|[-+*]/g) // number, sign, number, sign, number
const shown = (parts) => parts.map((t) => SHOWN[t] ?? t)
const work = (a, sign, b) => (sign === '+' ? a + b : sign === '-' ? a - b : a * b) + 0
const signed = (x) => String(x).replace('-', '−')
const inside = (x) => (x < 0 ? `(${signed(x)})` : String(x))
const several = (n) => (n === 1 ? '1 result' : `${n} results`)
// What one split gives, as a sentence that stays short
const sums = (left, sign, right) => {
  const all = left.flatMap((a) => right.map((b) => `${inside(a)} ${SHOWN[sign]} ${inside(b)} = ${signed(work(a, sign, b))}`))
  return all.length < 3 ? all.join(' and ') : `${all[0]} and so on, ${all.length} results`
}

export default {
  rank: 715,
  title: 'Different results from placing brackets',
  also: ['different ways to add parentheses', 'all results of an expression with brackets', 'evaluate every parenthesization'],
  level: 'medium',
  sections: ['backtracking'],
  tags: ['divide and conquer', 'recursion', 'memoization'],
  topics: ['divide-conquer'],
  about: 'A line of numbers and signs may be bracketed in every possible way. Collect all results, by asking which sign is worked out last.',

  task: [
    'Somebody has chalked `7-3-2*4` on a wall. A group of friends argues about the result. No rule says which sign comes first, so each of them sets brackets in another way, and nearly everybody gets another number.',
    '`line` holds such a calculation: whole numbers with one of the signs `+`, `-` or `*` between any two of them, without spaces. Return the results of all ways to place the brackets, in any order. If several ways lead to the same number, it is in the list several times.',
  ],
  call: {
    name: 'allResults',
    takes: { line: { type: 'string', label: 'Line', least: 1, upTo: 29, most: 9, letters: '0-9+*\\-', lettersSay: 'only digits and the signs + - *' } },
    gives: 'long[]',
    valid({ line }) {
      if (!/^\d+([-+*]\d+)*$/.test(line)) return 'Numbers with one sign between any two of them, please, such as 7-3-2*4.'
      const numbers = tokens(line).filter((_, i) => i % 2 === 0)
      if (numbers.length > 10) return `At most 10 numbers, please. These are ${numbers.length}.`
      return numbers.find((t) => +t > 20 || String(+t) !== t) === undefined ? undefined : 'The numbers go from 0 to 20 and have no zeros in front.'
    },
  },
  same: 'any order',
  examples: [
    { in: { line: '7-3-2*4' }, out: [12, 3, -4, 24, 8], why: '7 − (3 − (2 · 4)) = 12, 7 − ((3 − 2) · 4) = 3, (7 − 3) − (2 · 4) = −4, (7 − (3 − 2)) · 4 = 24 and ((7 − 3) − 2) · 4 = 8.' },
    { in: { line: '5+5+5' }, out: [15, 15], why: 'There are two ways, (5 + 5) + 5 and 5 + (5 + 5). Both give 15, so 15 is there twice.' },
    { in: { line: '12*4-10' }, out: [-72, 38], why: '12 · (4 − 10) = −72 and (12 · 4) − 10 = 38. A number may have two digits.' },
  ],
  limits: [
    { is: '1 to 10 numbers', met: ({ line }) => tokens(line).length === 19, so: 'For 10 numbers there are 4,862 ways, for 20 already more than a billion. So the lines are short.' },
    { is: 'Each number between 0 and 20', met: ({ line }) => tokens(line).includes('20'), so: 'Ten numbers of 20 multiplied make 10,240,000,000,000. That needs a 64-bit type.' },
  ],
  hints: [
    'However the brackets are placed, one sign is worked out last. What stands to the left of it, and what to the right?',
    'Choose the last sign. Then the left part is a line of its own, and so is the right part. Each of them has a list of possible results. How do you get the results of the whole line from the two lists?',
    'The part 2*4 at the end is needed for several choices of the last sign. Does it have to be worked out each time?',
  ],
  asks: {
    views: { line: { type: 'row', label: 'line', index: false }, order: { type: 'tree', label: 'one way: the last sign is at the top' } },
    *steps({ line }) {
      const cells = shown(tokens(line))
      const one = { cells: ['·', '−', '4', '−', '2', '7', '3'], kids: [[1, 2], [3, 4], [null, null], [5, 6], [null, null], [null, null], [null, null]], root: 0 }
      const two = { cells: ['−', '−', '·', '7', '3', '2', '4'], kids: [[1, 2], [3, 4], [5, 6], [null, null], [null, null], [null, null], [null, null]], root: 0 }
      const three = { cells: ['−', '7', '−', '3', '·', '2', '4'], kids: [[1, 2], [null, null], [3, 4], [null, null], [5, 6], [null, null], [null, null]], root: 0 }
      const draw = (say, sign, tree, vars = {}) => ({ say, vars, line: { cells, tone: { now: [sign] } }, order: { ...tree, tone: { now: [0] } } })
      yield draw('Four numbers, three signs. From left to right: ((7 − 3) − 2) · 4 = 8. The sign that is worked out last is the dot.', 5, one)
      yield draw('Other brackets: (7 − 3) − (2 · 4) = −4. Now the second minus comes last.', 3, two)
      yield draw('And 7 − (3 − (2 · 4)) = 12. Here the first minus comes last.', 1, three)
      yield draw('Not drawn here: 7 − ((3 − 2) · 4) = 3 and (7 − (3 − 2)) · 4 = 24. That makes five results. The order in the list does not matter.', 1, three, { answer: '12, 3, -4, 24, 8' })
    },
  },
  cases: [
    { name: 'A single number', in: { line: '17' } },
    { name: 'Two numbers', in: { line: '3-11' } },
    { name: 'Only minus signs', in: { line: '9-4-3-2' } },
    { name: 'Zeros', in: { line: '0*5-0*3' } },
    { name: 'Two digits everywhere', in: { line: '10+20*11-15' } },
    { name: 'Five numbers with all signs', in: { line: '2*3-4*5+1' } },
    { name: 'All signs are the same', in: { line: '1+1+1+1+1+1' } },
    { name: 'Ten numbers', in: { line: '20-19*18+17-16*15+14-13*12+11' } },
    { name: 'Ten times the largest number', in: { line: '20*20*20*20*20*20*20*20*20*20' } },
    { name: 'Only a number', in: { line: '7' } },
  ],
  random(r, n = r.int(1, 5)) {
    const top = r.pick([5, 9, 20])
    const parts = range(0, n).map((i) => `${i ? r.pick(['+', '-', '*']) : ''}${r.int(0, top)}`)
    while (parts.join('').length > 9) parts.pop()
    return { line: parts.join('') }
  },

  approaches: [
    {
      id: 'choose-the-last-sign',
      name: 'Let each sign be the last one',
      time: 'O(4ⁿ)', space: 'O(4ⁿ)', growth: false,
      cost: 'With n numbers there are up to 4ⁿ results, and each of them has to be written down. The function calls itself 3ⁿ⁻¹ times, that is 19,683 calls for 10 numbers.',
      idea: [
        'Do not ask where the brackets go. Ask which sign is worked out last. It cuts the line in two: everything to the left of it has to be finished before, and everything to the right as well.',
        'So both parts are lines of the same kind, only shorter. Collect all results of the left part and all results of the right part, and join each one on the left with each one on the right. Do that for every sign. A part without a sign is a number and has one result, itself.',
      ],
      right: 'Every way to place the brackets has exactly one last sign, so it belongs to exactly one of the splits. On both sides of that sign it is a complete way for this part, and any way on the left goes with any way on the right. So each way is counted once, none is left out and none comes twice.',
      use: 'For lines of up to about 10 numbers it is quick enough, and it is short.',
      views: { line: { type: 'row', label: 'line', index: false }, results: { type: 'items', label: 'results of this part so far' } },
      *steps({ line }) {
        const all = tokens(line), cells = shown(all), text = (i, j) => all.slice(2 * i, 2 * j + 1).join('')
        let step = 0
        function* solve(i, j) {
          if (i === j) return [+all[2 * i]]
          const results = []
          for (let s = i; s < j; s++) {
            const left = yield* solve(i, s), right = yield* solve(s + 1, j), sign = all[2 * s + 1], old = results.length
            for (const a of left) for (const b of right) results.push(work(a, sign, b))
            const single = i === s && s + 1 === j, part = shown(all.slice(2 * i, 2 * j + 1)).join(' ')
            const say = single ? `${step ? '' : 'To get there, short parts come first. '}Part ${part}: two single numbers and one sign. ${sums(left, sign, right)}.` : `Part ${part}: sign ${s - i + 1} is worked out last. ${sums(left, sign, right)}.`
            step++
            yield { at: single ? ['number', 'join'] : 'join', say, vars: { part: text(i, j) }, line: { cells, span: { left: [2 * i, 2 * s], right: [2 * s + 2, 2 * j] }, tone: { now: [2 * s + 1], gone: [...range(0, 2 * i), ...range(2 * j + 1, cells.length)] } }, results: { cells: results.map(signed), tone: { good: range(old, results.length) } } }
          }
          return results
        }
        const last = (all.length - 1) / 2
        if (!last) { yield { at: 'number', say: `There is no sign in ${line}. The only result is the number itself.`, vars: { part: line }, line: { cells }, results: { cells: [line] } }; return [+line] }
        yield { at: 'split', say: `${last === 1 ? 'There is only one sign, so it is the last one.' : `Each of the ${last} signs can be the last one. For each of them both sides have to be solved first.`}`, vars: { part: line }, line: { cells, tone: { now: range(0, last).map((s) => 2 * s + 1) } }, results: { cells: [] } }
        const results = yield* solve(0, last)
        yield { at: 'end', say: `Every sign has been the last one. The line has ${several(results.length)}.`, vars: { part: line }, line: { cells }, results: { cells: results.map(signed) } }
        return results
      },
      code: {
        python: `
def all_results(line):
    if line.isdigit():
        return [int(line)]                       #@ number
    results = []
    for i, sign in enumerate(line):
        if sign.isdigit():
            continue
        left = all_results(line[:i])             #@ split
        right = all_results(line[i + 1:])        #@ split
        for a in left:
            for b in right:
                results.append(join(a, sign, b)) #@ join
    return results                               #@ end

def join(a, sign, b):
    return a + b if sign == '+' else a - b if sign == '-' else a * b
`,
        js: `
function allResults(line) {
  if (/^\\d+$/.test(line)) return [Number(line)]; //@ number
  const results = [];
  for (let i = 0; i < line.length; i++) {
    const sign = line[i];
    if (sign >= '0') continue;
    const left = allResults(line.slice(0, i));   //@ split
    const right = allResults(line.slice(i + 1)); //@ split
    for (const a of left) {
      for (const b of right) {
        results.push(join(a, sign, b));          //@ join
      }
    }
  }
  return results;                                //@ end
}

const join = (a, sign, b) => (sign === '+' ? a + b : sign === '-' ? a - b : a * b);
`,
        java: `
import java.util.*;

class Solution {
  static List<Long> allResults(String line) {
    List<Long> results = new ArrayList<>();
    for (int i = 0; i < line.length(); i++) {
      char sign = line.charAt(i);
      if (Character.isDigit(sign)) continue;
      List<Long> left = allResults(line.substring(0, i));     //@ split
      List<Long> right = allResults(line.substring(i + 1));   //@ split
      for (long a : left) {
        for (long b : right) {
          results.add(join(a, sign, b));         //@ join
        }
      }
    }
    if (results.isEmpty()) results.add(Long.parseLong(line)); //@ number
    return results;                              //@ end
  }

  static long join(long a, char sign, long b) {
    return sign == '+' ? a + b : sign == '-' ? a - b : a * b;
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

long long join(long long a, char sign, long long b) {
  return sign == '+' ? a + b : sign == '-' ? a - b : a * b;
}

vector<long long> allResults(const string& line) {
  vector<long long> results;
  for (size_t i = 0; i < line.size(); i++) {
    if (isdigit(line[i])) continue;
    auto left = allResults(line.substr(0, i));   //@ split
    auto right = allResults(line.substr(i + 1)); //@ split
    for (long long a : left) {
      for (long long b : right) {
        results.push_back(join(a, line[i], b));  //@ join
      }
    }
  }
  if (results.empty()) results.push_back(stoll(line));   //@ number
  return results;                                //@ end
}
`,
      },
    },
    {
      id: 'solve-each-part-once',
      name: 'Solve each part once and keep its results',
      time: 'O(4ⁿ)', space: 'O(4ⁿ)', growth: false,
      cost: 'For 10 numbers 55 parts are solved in place of 19,683. But the numbers that are joined only fall from 26,928 to 9,891, as the answer alone has 4,862 of them. With the calls that fall away it is six to seven times as fast when measured, not 300 times.',
      idea: [
        'Whichever sign is chosen, the parts are always neighbours in the line. A line of 4 numbers has only 10 such parts, single numbers included. Yet the first solution makes 27 calls, so it solves many of them again.',
        'Keep the results of each part in a map, with the text of the part as the key. When a part is asked for that is already there, read its list instead of working it out.',
      ],
      right: 'The results of a part depend on its text alone, not on what stands beside it. So a list that was worked out once is right wherever the same text comes up. Everything else is as in the first solution.',
      use: 'Whenever parts of a problem come up more than once. How much it saves depends on how long the answers are.',
      views: { line: { type: 'row', label: 'line', index: false }, known: { type: 'map', label: 'known: part and its results' } },
      *steps({ line }) {
        const all = tokens(line), cells = shown(all), known = new Map(), nice = (t) => shown(tokens(t)).join('')
        const pairs = () => [...known].filter(([t]) => /[-+*]/.test(t)).map(([t, list]) => [nice(t), list.length > 5 ? `${several(list.length)}` : list.map(signed).join(', ')])
        const row = (i, j, s) => ({ cells, ...(s === undefined ? { span: { part: [2 * i, 2 * j] } } : { span: { left: [2 * i, 2 * s], right: [2 * s + 2, 2 * j] } }), tone: { ...(s !== undefined && { now: [2 * s + 1] }), gone: [...range(0, 2 * i), ...range(2 * j + 1, cells.length)] } })
        function* solve(i, j) {
          const part = all.slice(2 * i, 2 * j + 1).join('')
          if (known.has(part)) {
            if (i < j) yield { at: 'known', say: `Part ${shown(tokens(part)).join(' ')} comes up again. It is in the map, so nothing has to be worked out.`, vars: { part }, line: row(i, j), known: { pairs: pairs(), tone: { good: [nice(part)] } } }
            return known.get(part)
          }
          let results = []
          for (let s = i; s < j; s++) {
            const left = yield* solve(i, s), right = yield* solve(s + 1, j), sign = all[2 * s + 1], done = s === j - 1
            results = [...results, ...left.flatMap((a) => right.map((b) => work(a, sign, b)))]
            if (done) known.set(part, results)
            yield { at: done ? ['join', 'keep'] : 'join', say: `Part ${shown(tokens(part)).join(' ')}, sign ${s - i + 1} last: ${sums(left, sign, right)}.${done ? ` That was its ${j - i === 1 ? 'only' : 'last'} sign, so keep the list.` : ''}`, vars: { part }, line: row(i, j, s), known: { pairs: pairs(), tone: done ? { now: [nice(part)] } : {} } }
          }
          if (i === j) { results = [+part]; known.set(part, results) }
          return results
        }
        const last = (all.length - 1) / 2
        yield { at: 'begin', say: last ? 'The map is empty. Single numbers go into it too, but here only parts with a sign are drawn.' : `There is no sign in ${line}. The only result is the number itself.`, vars: { part: line }, line: { cells }, known: { pairs: [] } }
        const results = yield* solve(0, last)
        yield { at: 'end', say: last > 1 ? `The last list belongs to the whole line: ${several(results.length)}. ${known.size} different parts were solved.` : `That is all: ${several(results.length)}.`, vars: { part: line }, line: { cells }, known: { pairs: pairs(), tone: { good: last ? [nice(line)] : [] } } }
        return results
      },
      code: {
        python: `
def all_results(line):
    known = {}                                   #@ begin

    def solve(part):
        if part in known:
            return known[part]                   #@ known
        results = [int(part)] if part.isdigit() else []
        for i, sign in enumerate(part):
            if sign.isdigit():
                continue
            left, right = solve(part[:i]), solve(part[i + 1:])
            results += [join(a, sign, b) for a in left for b in right]   #@ join
        known[part] = results                    #@ keep
        return results

    return solve(line)                           #@ end

def join(a, sign, b):
    return a + b if sign == '+' else a - b if sign == '-' else a * b
`,
        js: `
function allResults(line) {
  const known = new Map();                       //@ begin
  const join = (a, sign, b) => (sign === '+' ? a + b : sign === '-' ? a - b : a * b);
  const solve = (part) => {
    if (known.has(part)) return known.get(part); //@ known
    const results = /^\\d+$/.test(part) ? [Number(part)] : [];
    for (let i = 0; i < part.length; i++) {
      if (part[i] >= '0') continue;
      const left = solve(part.slice(0, i)), right = solve(part.slice(i + 1));
      for (const a of left) {
        for (const b of right) results.push(join(a, part[i], b));   //@ join
      }
    }
    known.set(part, results);                    //@ keep
    return results;
  };
  return solve(line);                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Long> allResults(String line) {
    Map<String, List<Long>> known = new HashMap<>();   //@ begin
    return solve(line, known);                   //@ end
  }

  static List<Long> solve(String part, Map<String, List<Long>> known) {
    if (known.containsKey(part)) return known.get(part);   //@ known
    List<Long> results = new ArrayList<>();
    for (int i = 0; i < part.length(); i++) {
      char sign = part.charAt(i);
      if (Character.isDigit(sign)) continue;
      List<Long> left = solve(part.substring(0, i), known);
      List<Long> right = solve(part.substring(i + 1), known);
      for (long a : left) {
        for (long b : right) results.add(join(a, sign, b));   //@ join
      }
    }
    if (results.isEmpty()) results.add(Long.parseLong(part));
    known.put(part, results);                    //@ keep
    return results;
  }

  static long join(long a, char sign, long b) {
    return sign == '+' ? a + b : sign == '-' ? a - b : a * b;
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

using Known = unordered_map<string, vector<long long>>;

long long join(long long a, char sign, long long b) {
  return sign == '+' ? a + b : sign == '-' ? a - b : a * b;
}

const vector<long long>& solve(const string& part, Known& known) {
  if (auto it = known.find(part); it != known.end()) return it->second;   //@ known
  vector<long long> results;
  for (size_t i = 0; i < part.size(); i++) {
    if (isdigit(part[i])) continue;
    const auto& left = solve(part.substr(0, i), known);
    const auto& right = solve(part.substr(i + 1), known);
    for (long long a : left) {
      for (long long b : right) results.push_back(join(a, part[i], b));   //@ join
    }
  }
  if (results.empty()) results.push_back(stoll(part));
  return known[part] = results;                  //@ keep
}

vector<long long> allResults(const string& line) {
  Known known;                                   //@ begin
  return solve(line, known);                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Works only from left to right',
      js: `
function allResults(line) {
  const parts = line.match(/\\d+|[-+*]/g);
  let x = +parts[0];
  for (let i = 1; i < parts.length; i += 2) x = parts[i] === '+' ? x + +parts[i + 1] : parts[i] === '-' ? x - parts[i + 1] : x * parts[i + 1];
  return [x];
}
`,
    },
    {
      name: 'Works out the signs in every possible order',
      js: `
function allResults(line) {
  const out = [];
  const go = (list) => {
    if (list.length === 1) return void out.push(list[0]);
    for (let i = 1; i < list.length; i += 2) {
      const a = list[i - 1], b = list[i + 1], x = list[i] === '+' ? a + b : list[i] === '-' ? a - b : a * b;
      go([...list.slice(0, i - 1), x, ...list.slice(i + 2)]);
    }
  };
  go(line.match(/\\d+|[-+*]/g).map((t, i) => (i % 2 ? t : +t)));
  return line.length > 18 ? out.slice(0, 5000) : out;
}
`,
    },
    {
      name: 'Keeps each result only once',
      js: `
function allResults(line) {
  if (/^\\d+$/.test(line)) return [Number(line)];
  const results = new Set();
  for (let i = 0; i < line.length; i++) {
    if (line[i] >= '0') continue;
    for (const a of allResults(line.slice(0, i))) for (const b of allResults(line.slice(i + 1))) results.add(line[i] === '+' ? a + b : line[i] === '-' ? a - b : a * b);
  }
  return [...results];
}
`,
    },
    {
      name: 'Takes every digit for a number',
      js: `
function allResults(line) {
  const parts = line.match(/\\d|[-+*]/g).filter((t, i, all) => !(t >= '0' && all[i + 1] >= '0'));
  const solve = (i, j) => {
    if (i === j) return [+parts[i]];
    const out = [];
    for (let s = i + 1; s < j; s += 2) for (const a of solve(i, s - 1)) for (const b of solve(s + 1, j)) out.push(parts[s] === '+' ? a + b : parts[s] === '-' ? a - b : a * b);
    return out;
  };
  return solve(0, parts.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Going through the line once', text: 'From left to right is only one of the ways. The brackets may also begin in the middle or at the end.', wrong: 'Works only from left to right', shows: { line: '4-2-1' } },
    { title: 'Trying every order of the signs', text: 'In (9 − 1) − (2 · 3) the minus on the left can be worked out before the dot or after it. Both orders belong to the same brackets, and the result is counted twice. From four numbers on there are too many results.', wrong: 'Works out the signs in every possible order', shows: { line: '9-1-2*3' } },
    { title: 'Collecting the results in a set', text: 'Two different ways may give the same number, and then it has to be in the list twice. This matters inside as well: a part that has 0 twice gives twice as many results further up.', wrong: 'Keeps each result only once', shows: { line: '1+2+3' } },
    { title: 'Cutting numbers apart', text: 'In 12*4 the 1 and the 2 belong together. Cut only at signs, or split the line into numbers and signs before anything else.', wrong: 'Takes every digit for a number', shows: { line: '12*4' } },
  ],
  questions: [
    { q: 'How many ways are there?', a: 'For 1, 2, 3, 4, 5 numbers there are 1, 1, 2, 5 and 14 ways. These are the Catalan numbers. They also count the valid rows of brackets, and each one is less than four times the one before.' },
    { q: 'Why does the map save so little here?', a: 'It saves nearly all calls, but not the writing. The whole line of 10 numbers has 4,862 results, and each of them must be produced. If only the largest result were asked for, one or two numbers per part would do, and the map would change everything.' },
    { q: 'What if only the largest and the smallest result are wanted?', a: 'Keep just these two for each part. The largest product may come from two negative numbers, so both are needed. That takes about n³ steps, so hundreds of numbers are quick. But from 15 numbers on the result can be too large for 64 bits, and you need a type for big numbers.' },
    { q: 'Can the lists be built without a function that calls itself?', a: 'Yes. Solve all single numbers first, then all parts of two numbers, then of three, up to the whole line. When a part is on its turn, its shorter parts are there.' },
    { q: 'Do the usual rules, dot before minus, play a role?', a: 'No. Brackets overrule them. The usual reading is one of the ways, so its result is in the list.' },
  ],
  related: ['calculator-with-brackets', 'all-valid-rows-of-brackets', 'put-signs-between-digits', 'merge-sort'],
}
