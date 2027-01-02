const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const quoted = (w) => (w ? `“${w}”` : 'nothing')
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// off[i][j]: fewest letters to switch off in what is left of the words from place i and place j on
const tableOf = (first, second) => {
  const n = first.length, m = second.length, off = upTo(n + 1).map((i) => upTo(m + 1).map((j) => (i === n ? m - j : n - i)))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) off[i][j] = first[i] === second[j] ? off[i + 1][j + 1] : 1 + Math.min(off[i + 1][j], off[i][j + 1])
  return off
}
// All calls of the plain recursion as a tree, size: how many calls belong to each. In a large tree a pair
// that was asked for before stays a single node.
const callsFor = (first, second, cut = false) => {
  const at = [], kids = [], size = [], seen = new Map()
  const add = (i, j) => {
    const id = at.push([i, j]) - 1, open = i < first.length && j < second.length, key = `${i},${j}`
    kids[id] = []
    size[id] = 1
    if (open && cut && seen.has(key)) { size[id] = size[seen.get(key)]; return id }
    if (!open) return id
    kids[id] = first[i] === second[j] ? [add(i + 1, j + 1)] : [add(i + 1, j), add(i, j + 1)]
    size[id] += kids[id].reduce((s, k) => s + size[k], 0)
    seen.set(key, id)
    return id
  }
  add(0, 0)
  if (size[0] > 45 && !cut) return callsFor(first, second, true)
  while (kids[0].length < 3) kids[0].push(null) // three places: the leaves share the width, and an only child stands straight below
  return { at, kids, size }
}
// The two words, with what is dealt with already in grey
const rests = (first, second, i, j, look) => {
  const open = look && i < first.length && j < second.length
  return { first: { cells: first, tone: { gone: upTo(i), ...(open && { [look]: [i] }) } }, second: { cells: second, tone: { gone: upTo(j), ...(open && { [look]: [j] }) } } }
}
const words = { first: { type: 'row', label: 'first', index: false }, second: { type: 'row', label: 'second', index: false } }

export default {
  rank: 143,
  title: 'Fewest deletions until two words match',
  known: ['indel distance'],
  also: ['delete operation for two strings', 'make two words equal by deleting letters'],
  level: 'easy',
  tags: ['dynamic programming', 'memoization', 'recursion'],
  topics: ['dp-lcs'],
  about: 'Two words, and the only thing you may do is delete letters, in either of them. How few deletions make both the same?',

  task: [
    'Two shop signs hang side by side, each made of glowing letters. One shows `first`, the other `second`. You can switch off single letters on both signs, but not exchange or move them.',
    'Return the smallest number of letters to switch off until both signs read the same. Gaps between the letters do not matter. If everything is dark, the signs read the same too.',
  ],
  call: {
    name: 'fewestOff',
    takes: {
      first: { type: 'string', label: 'First sign', least: 0, upTo: 400, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      second: { type: 'string', label: 'Second sign', least: 0, upTo: 400, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: 'tea', second: 'eat' }, out: 2, why: 'Switch off the t on both signs. Then both read “ea”.' },
    { in: { first: 'hat', second: 'hot' }, out: 2, why: 'The a and the o go off, and “ht” is left on both. A letter cannot be exchanged for another.' },
    { in: { first: 'up', second: 'on' }, out: 4, why: 'No letter is on both signs, so all four go off.' },
  ],
  limits: [
    { is: '0 to 400 letters on each sign', so: 'What is left of the two signs is one of 401 · 401 = 160,801 pairs. Whoever forgets their answers is already too slow with 20 letters on each.' },
  ],
  hints: [
    'Compare the first letters of the two signs. When can both stay on?',
    'If they differ, one of them has to go off. Then a smaller question of the same kind is left. Which two are there?',
    'A question is known by two numbers: from which letter on you still look at each sign. Do not answer the same pair twice.',
  ],
  asks: {
    views: words,
    *steps({ first, second }) {
      const draw = (say, a = {}, b = {}) => ({ say, first: { cells: first, tone: a }, second: { cells: second, tone: b } })
      yield draw('Two signs with the same three letters. But they do not read the same.')
      yield draw('A letter cannot move to another place. So the t at the front of tea is no use for the t at the end of eat.', { bad: [0] }, { bad: [2] })
      yield draw('You could leave only the t on. Then four letters are off.', { gone: [1, 2], pair: [0] }, { gone: [0, 1], pair: [2] })
      yield draw('Better: switch off only the t on both signs. Now both read “ea”.', { gone: [0], good: [1, 2] }, { gone: [2], good: [0, 1] })
      yield draw('Count the dark letters on both signs together: 1 + 1. Return 2.', { gone: [0], good: [1, 2] }, { gone: [2], good: [0, 1] })
    },
  },
  hidden: [
    { name: 'Both signs are empty', in: { first: '', second: '' }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One sign is empty', in: { first: 'cafe', second: '' }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'They read the same already', in: { first: 'open', second: 'open' }, breaks: 'Code that subtracts the letters that stay on only once.', catches: ['Subtracts the letters that stay on only once'] },
    { name: 'One word at the end of the other', in: { first: 'bar', second: 'minibar' }, breaks: 'Code that compares place by place and switches off both letters at a difference.', catches: ['Compares place by place and switches off both letters at a difference', 'Subtracts the letters that stay on only once'] },
    { name: 'One word at the front of the other', in: { first: 'bakery', second: 'bake' }, breaks: 'Code that subtracts the letters that stay on only once.', catches: ['Subtracts the letters that stay on only once'] },
    { name: 'The same letters turned round', in: { first: 'abcd', second: 'dcba' }, breaks: 'Code that counts the letters that are missing on the other sign, in any order.', catches: ['Counts the letters that are missing on the other sign, in any order', 'Exchanges a letter for another and counts that as one', 'Compares place by place and switches off both letters at a difference', 'Subtracts the letters that stay on only once'] },
    { name: 'One letter in different numbers', in: { first: 'ooooo', second: 'oo' }, breaks: 'Code that subtracts the letters that stay on only once.', catches: ['Subtracts the letters that stay on only once'] },
    { name: 'A letter in front shifts all the others', in: { first: 'xabcde', second: 'abcde' }, breaks: 'Code that compares place by place and switches off both letters at a difference, or that subtracts the letters that stay on only once.', catches: ['Compares place by place and switches off both letters at a difference', 'Subtracts the letters that stay on only once'] },
    { name: 'The first equal letter is a trap', in: { first: 'abcda', second: 'xabcd' }, breaks: 'Code that compares place by place and switches off both letters at a difference, or that subtracts the letters that stay on only once.', catches: ['Compares place by place and switches off both letters at a difference', 'Subtracts the letters that stay on only once'] },
    { name: 'Letters in between on both signs', in: { first: 'pizzeria', second: 'pfizeraa' }, breaks: 'Code that exchanges a letter for another and counts that as one.', catches: ['Exchanges a letter for another and counts that as one', 'Compares place by place and switches off both letters at a difference', 'Subtracts the letters that stay on only once'] },
    { name: 'Random, size 400', size: 400, make: 'random', breaks: 'Ways that are right but too slow. “Switch off here or there” runs out of time here.', catches: ['here-or-there', 'Counts the letters that are missing on the other sign, in any order', 'Exchanges a letter for another and counts that as one', 'Compares place by place and switches off both letters at a difference', 'Subtracts the letters that stay on only once'] },
    { name: 'Hardest, size 400', size: 400, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Switch off here or there” runs out of time here.', catches: ['here-or-there', 'Exchanges a letter for another and counts that as one'] },
  ],
  random: (r, n) => {
    const size = () => (n ? n - r.int(0, 4) : r.int(1, 4)), pool = n ? 'abcdefg' : r.pick(['ab', 'aet', 'abcd'])
    return { first: r.word(size(), pool), second: r.word(size(), pool) }
  },
  worst: (n) => ({ first: upTo(n).map((i) => 'abcdefghijkl'[i % 12]).join(''), second: upTo(n).map((i) => 'mnopqrstuvwx'[i % 12]).join('') }),

  approaches: [
    {
      id: 'here-or-there',
      name: 'Switch off here or there',
      time: 'O(2^(n + m))', space: 'O(n + m)',
      cost: 'n and m are the lengths of the two words. At each difference one question becomes two, and up to n + m letters can go off one after the other.',
      idea: [
        'Read both signs from the left. If the next letters are equal, leave both on and go one place further on both signs.',
        'If they differ, at least one of the two has to go off. Try the one on the first sign, then the one on the second, and take the way that needs fewer. If one sign is at its end, everything that is left on the other goes off.',
      ],
      right: 'Two equal letters at the front may always stay on. If a solution uses only one of them, it can use this pair instead and needs no more letters. If they differ, they cannot both be the first letter of the result, so one of them is off, and both ways are tried.',
      use: 'To see the rule. For signs of more than about 12 letters it takes too long.',
      views: { ...words, calls: { type: 'tree', label: 'letters left on both signs, answer below' } },
      *steps({ first, second }) {
        const { at: place, kids, size } = callsFor(first, second), off = tableOf(first, second), n = first.length, m = second.length, cells = place.map(() => ''), notes = {}, seen = new Set(), done = [], waiting = []
        let calls = 0
        const draw = (at, say, id, look, tone = {}) => ({ at, say, vars: { calls }, ...rests(first, second, ...place[id], look), calls: { cells, kids, notes, tone: { kept: done, pair: waiting, ...tone } } })
        function* ask(id) {
          const [i, j] = place[id], a = first.slice(i), b = second.slice(j), key = `${i},${j}`, again = seen.has(key) && i < n && j < m
          seen.add(key)
          cells[id] = `${n - i},${m - j}`
          calls++
          if (again && !kids[id].length) { // stands for all its calls
            calls += size[id] - 1
            notes[id] = off[i][j]
            yield draw(['same', 'off'], `${quoted(a)} and ${quoted(b)} were asked for before, but nobody wrote the ${notes[id]} down. So ${size[id]} calls are made once more.`, id, 'now', { bad: [id] })
          } else if (i === n || j === m) {
            notes[id] = i === n ? m - j : n - i
            yield draw(i === n ? 'empty' : 'over', notes[id] ? `${i === n ? 'The first sign' : 'The second sign'} is at its end. ${quoted(a || b)} on the other one has to go off: ${notes[id]}.` : 'Both signs are at their end. Nothing has to go off: 0.', id, 'now', { good: [id] })
          } else if (first[i] === second[j]) {
            yield draw('same', `${quoted(a)} and ${quoted(b)} both begin with ${first[i]}.${again ? ' This pair was asked for before.' : ''} It stays on, on both signs. Look at the rest.`, id, 'good', { [again ? 'bad' : 'now']: [id] })
            waiting.push(id)
            notes[id] = yield* ask(kids[id][0])
            waiting.pop()
          } else {
            yield draw('off', `${quoted(a)} and ${quoted(b)}: ${first[i]} and ${second[j]} differ.${again ? ' This pair was asked for before.' : ''} First try it without the ${first[i]}, then without the ${second[j]}.`, id, 'bad', { [again ? 'bad' : 'now']: [id] })
            waiting.push(id)
            const x = yield* ask(kids[id][0]), y = yield* ask(kids[id][1])
            waiting.pop()
            notes[id] = 1 + Math.min(x, y)
            yield draw('less', `Back at ${quoted(a)} and ${quoted(b)}. Without the ${first[i]} it is ${x} more, without the ${second[j]} ${y} more. The smaller one and this letter make ${notes[id]}.`, id, 'now', { good: [id], now: kids[id].filter((k) => k !== null) })
          }
          done.push(id)
          return notes[id]
        }
        const answer = yield* ask(0)
        yield draw('end', `${letters(answer)} must go off at least. ${calls === 1 ? 'One call was enough.' : `That took ${calls} calls for ${seen.size} different pairs.`}`, 0, 'now', { good: [0] })
        return answer
      },
      code: {
        python: `
def fewest_off(first, second):
    def off(i, j):
        if i == len(first):
            return len(second) - j                   #@ empty
        if j == len(second):
            return len(first) - i                    #@ over
        if first[i] == second[j]:
            return off(i + 1, j + 1)                 #@ same
        here = off(i + 1, j)                         #@ off
        there = off(i, j + 1)                        #@ off
        return 1 + min(here, there)                  #@ less

    return off(0, 0)                                 #@ end
`,
        js: `
function fewestOff(first, second) {
  function off(i, j) {
    if (i === first.length) return second.length - j;   //@ empty
    if (j === second.length) return first.length - i;   //@ over
    if (first[i] === second[j]) return off(i + 1, j + 1);   //@ same
    const here = off(i + 1, j);                      //@ off
    const there = off(i, j + 1);                     //@ off
    return 1 + Math.min(here, there);                //@ less
  }
  return off(0, 0);                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestOff(String first, String second) {
    return off(first, second, 0, 0);                 //@ end
  }

  static int off(String first, String second, int i, int j) {
    if (i == first.length()) return second.length() - j;   //@ empty
    if (j == second.length()) return first.length() - i;   //@ over
    if (first.charAt(i) == second.charAt(j)) return off(first, second, i + 1, j + 1);   //@ same
    int here = off(first, second, i + 1, j);         //@ off
    int there = off(first, second, i, j + 1);        //@ off
    return 1 + Math.min(here, there);                //@ less
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int off(const string& first, const string& second, size_t i, size_t j) {
  if (i == first.size()) return second.size() - j;   //@ empty
  if (j == second.size()) return first.size() - i;   //@ over
  if (first[i] == second[j]) return off(first, second, i + 1, j + 1);   //@ same
  int here = off(first, second, i + 1, j);           //@ off
  int there = off(first, second, i, j + 1);          //@ off
  return 1 + min(here, there);                       //@ less
}

int fewestOff(const string& first, const string& second) {
  return off(first, second, 0, 0);                   //@ end
}
`,
      },
    },
    {
      id: 'remember-each-pair',
      name: 'Write down the answer for each pair',
      time: 'O(n · m)', space: 'O(n · m)',
      cost: 'n and m are the lengths of the two words. There are n · m pairs of places, and each is worked out at most once, with one comparison and a look at two answers.',
      idea: [
        'The recursion stays as it is. But before a pair is worked out, look it up on a sheet with one cell for each pair. If there is a number, take it.',
        'If the cell is empty, work the answer out as before and write it into the cell. In the picture the row says where you are on the first sign, the column where you are on the second.',
      ],
      right: 'What has to go off from here on depends only on the two places, not on the way that led there. So a number written down once is right for every later call with the same pair. The rule itself has not changed.',
      use: 'When you have the recursion already: two more lines make it fast. The calls are nested up to n + m deep, so very long words can exceed the limit for nested calls.',
      views: { ...words, sheet: { type: 'grid', label: 'answers for each pair of places' } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, rows = upTo(n + 1).map(() => Array(m + 1).fill('')), waiting = []
        let calls = 0, hits = 0
        const draw = (at, say, i, j, look, tone = {}, arrows = []) => ({ at, say, vars: { calls }, ...rests(first, second, i, j, look), sheet: { rows, top: [...second, 'end'], left: [...first, 'end'], tone: { pair: waiting, ...tone }, arrows } })
        function* ask(i, j) {
          calls++
          const a = quoted(first.slice(i)), b = quoted(second.slice(j))
          if (i === n || j === m) {
            const rest = i === n ? m - j : n - i
            rows[i][j] = rest
            yield draw(i === n ? 'empty' : 'over', rest ? `One sign is at its end, ${quoted(first.slice(i) || second.slice(j))} is left on the other. All of it goes off: ${rest}.` : 'Both signs are at their end: 0.', i, j, 'now', { good: [[i, j]] })
            return rest
          }
          if (rows[i][j] !== '' && rows[i][j] !== '?') {
            hits++
            yield draw('known', `${a} and ${b} stand on the sheet already: ${rows[i][j]}. No further call is needed.`, i, j, 'now', { good: [[i, j]] })
            return rows[i][j]
          }
          rows[i][j] = '?'
          const same = first[i] === second[j]
          yield draw(same ? 'same' : 'off', same ? `${a} and ${b}: the ${first[i]} stays on. The answer is the one for the pair after it.` : `${a} and ${b}: ${first[i]} and ${second[j]} differ. Ask for the pair without the ${first[i]}, then for the one without the ${second[j]}.`, i, j, same ? 'good' : 'bad', { now: [[i, j]] })
          waiting.push([i, j])
          const from = same ? [[i + 1, j + 1]] : [[i + 1, j], [i, j + 1]], got = []
          for (const [p, q] of from) got.push(yield* ask(p, q))
          waiting.pop()
          rows[i][j] = same ? got[0] : 1 + Math.min(...got)
          yield draw('write', same ? `Write ${rows[i][j]} down for ${a} and ${b}, the same as for the pair after it.` : `The smaller of ${got[0]} and ${got[1]}, and 1 for the letter that goes off. Write ${rows[i][j]} down for ${a} and ${b}.`, i, j, 'now', { good: [[i, j]], now: from }, from.map((q) => [q, [i, j]]))
          return rows[i][j]
        }
        const answer = yield* ask(0, 0)
        yield draw('end', `The cell of both whole words says ${answer}. ${calls === 1 ? 'One call was enough.' : `It took ${calls} calls, and ${hits || 'none'} of them found the number on the sheet.`}`, 0, 0, 'now', { good: [[0, 0]] })
        return answer
      },
      code: {
        python: `
def fewest_off(first, second):
    known = {}

    def off(i, j):
        if i == len(first):
            return len(second) - j                   #@ empty
        if j == len(second):
            return len(first) - i                    #@ over
        if (i, j) in known:
            return known[i, j]                       #@ known
        if first[i] == second[j]:
            answer = off(i + 1, j + 1)               #@ same
        else:
            answer = 1 + min(off(i + 1, j), off(i, j + 1))   #@ off
        known[i, j] = answer                         #@ write
        return answer

    return off(0, 0)                                 #@ end
`,
        js: `
function fewestOff(first, second) {
  const known = Array.from({ length: first.length }, () => []);
  function off(i, j) {
    if (i === first.length) return second.length - j;   //@ empty
    if (j === second.length) return first.length - i;   //@ over
    if (known[i][j] !== undefined) return known[i][j];   //@ known
    let answer;
    if (first[i] === second[j]) {
      answer = off(i + 1, j + 1);                    //@ same
    } else {
      answer = 1 + Math.min(off(i + 1, j), off(i, j + 1));   //@ off
    }
    known[i][j] = answer;                            //@ write
    return answer;
  }
  return off(0, 0);                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestOff(String first, String second) {
    Integer[][] known = new Integer[first.length()][second.length()];
    return off(first, second, 0, 0, known);          //@ end
  }

  static int off(String first, String second, int i, int j, Integer[][] known) {
    if (i == first.length()) return second.length() - j;   //@ empty
    if (j == second.length()) return first.length() - i;   //@ over
    if (known[i][j] != null) return known[i][j];     //@ known
    int answer;
    if (first.charAt(i) == second.charAt(j)) {
      answer = off(first, second, i + 1, j + 1, known);   //@ same
    } else {
      int here = off(first, second, i + 1, j, known);   //@ off
      int there = off(first, second, i, j + 1, known);   //@ off
      answer = 1 + Math.min(here, there);
    }
    known[i][j] = answer;                            //@ write
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

using Sheet = vector<vector<int>>;

int off(const string& first, const string& second, size_t i, size_t j, Sheet& known) {
  if (i == first.size()) return second.size() - j;   //@ empty
  if (j == second.size()) return first.size() - i;   //@ over
  if (known[i][j] >= 0) return known[i][j];          //@ known
  int answer;
  if (first[i] == second[j]) {
    answer = off(first, second, i + 1, j + 1, known);   //@ same
  } else {
    int here = off(first, second, i + 1, j, known);   //@ off
    int there = off(first, second, i, j + 1, known);   //@ off
    answer = 1 + min(here, there);
  }
  known[i][j] = answer;                              //@ write
  return answer;
}

int fewestOff(const string& first, const string& second) {
  Sheet known(first.size(), vector<int>(second.size(), -1));
  return off(first, second, 0, 0, known);            //@ end
}
`,
      },
    },
    {
      id: 'table-from-the-end',
      name: 'Fill the table from the end',
      time: 'O(n · m)', space: 'O(n · m)',
      cost: 'n and m are the lengths of the two words. Each of the (n + 1) · (m + 1) cells is filled once, with a look at no more than two others.',
      idea: [
        'The sheet can be filled without any calls. A cell needs only cells further down or further to the right. So begin at the end of both signs and go backwards.',
        'The last row and the last column belong to a sign that is at its end. There the number is how many letters are left on the other one. Then come the other cells, row by row from the bottom, each row from right to left.',
      ],
      right: 'It is the same rule with the same numbers as before, only the order is fixed in advance. When a cell has its turn, the one below, the one on the right and the one diagonally below are filled already. The cell at the top left stands for both whole words.',
      use: 'When you want to know which letters go off: start at the top left and follow the numbers downwards. No nested calls, so the length of the words is no problem.',
      views: { ...words, table: { type: 'grid', label: 'letters to switch off from each pair of places' } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, off = tableOf(first, second), rows = off.map((row, i) => row.map((v, j) => (i === n || j === m ? v : '')))
        const draw = (at, say, i, j, look, tone = {}, arrows = []) => ({ at, say, ...rests(first, second, i, j, look), table: { rows, top: [...second, 'end'], left: [...first, 'end'], tone, arrows } })
        yield draw('edge', 'If one sign is at its end, the whole rest of the other goes off. That fills the last row and the last column.', 0, 0, undefined, { good: [...upTo(m + 1).map((j) => [n, j]), ...upTo(n).map((i) => [i, m])] })
        for (let i = n - 1; i >= 0; i--) {
          for (let j = m - 1; j >= 0; j--) {
            const same = first[i] === second[j], down = off[i + 1][j], right = off[i][j + 1], a = quoted(first.slice(i)), b = quoted(second.slice(j))
            rows[i][j] = off[i][j]
            const from = same ? [[i + 1, j + 1]] : down < right ? [[i + 1, j]] : down > right ? [[i, j + 1]] : [[i + 1, j], [i, j + 1]]
            yield draw(same ? 'same' : 'differ', same ? `${a} and ${b}: ${first[i]} stays on, on both signs. Take over the ${off[i][j]} from diagonally below.` : `${a} and ${b}: without the ${first[i]} it is ${down}, without the ${second[j]} it is ${right}. The smaller one plus 1 is ${off[i][j]}.`, i, j, same ? 'good' : 'bad', { pair: from, [same ? 'good' : 'now']: [[i, j]] }, from.map((q) => [q, [i, j]]))
          }
        }
        const way = [], dark = []
        for (let i = 0, j = 0; ;) {
          way.push([i, j])
          if (i === n || j === m) { dark.push(...first.slice(i), ...second.slice(j)); break }
          if (first[i] === second[j]) { i++; j++ } else if (off[i + 1][j] <= off[i][j + 1]) dark.push(first[i++]); else dark.push(second[j++])
        }
        yield draw('end', `The answer stands at the top left: ${off[0][0]}.${dark.length ? ` Following the numbers from there, ${spoken(dark)} ${dark.length === 1 ? 'goes' : 'go'} off.` : ' Every letter stays on.'}`, 0, 0, undefined, { good: way })
        return off[0][0]
      },
      code: {
        python: `
def fewest_off(first, second):
    n, m = len(first), len(second)
    off = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        off[i][m] = n - i                            #@ edge
    for j in range(m + 1):
        off[n][j] = m - j                            #@ edge
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            if first[i] == second[j]:
                off[i][j] = off[i + 1][j + 1]        #@ same
            else:
                off[i][j] = 1 + min(off[i + 1][j], off[i][j + 1])   #@ differ
    return off[0][0]                                 #@ end
`,
        js: `
function fewestOff(first, second) {
  const n = first.length, m = second.length;
  const off = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) off[i][m] = n - i;    //@ edge
  for (let j = 0; j <= m; j++) off[n][j] = m - j;    //@ edge
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (first[i] === second[j]) {
        off[i][j] = off[i + 1][j + 1];               //@ same
      } else {
        off[i][j] = 1 + Math.min(off[i + 1][j], off[i][j + 1]);   //@ differ
      }
    }
  }
  return off[0][0];                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestOff(String first, String second) {
    int n = first.length(), m = second.length();
    int[][] off = new int[n + 1][m + 1];
    for (int i = 0; i <= n; i++) off[i][m] = n - i;  //@ edge
    for (int j = 0; j <= m; j++) off[n][j] = m - j;  //@ edge
    for (int i = n - 1; i >= 0; i--) {
      for (int j = m - 1; j >= 0; j--) {
        if (first.charAt(i) == second.charAt(j)) {
          off[i][j] = off[i + 1][j + 1];             //@ same
        } else {
          off[i][j] = 1 + Math.min(off[i + 1][j], off[i][j + 1]);   //@ differ
        }
      }
    }
    return off[0][0];                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestOff(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  vector<vector<int>> off(n + 1, vector<int>(m + 1, 0));
  for (int i = 0; i <= n; i++) off[i][m] = n - i;    //@ edge
  for (int j = 0; j <= m; j++) off[n][j] = m - j;    //@ edge
  for (int i = n - 1; i >= 0; i--) {
    for (int j = m - 1; j >= 0; j--) {
      if (first[i] == second[j]) {
        off[i][j] = off[i + 1][j + 1];               //@ same
      } else {
        off[i][j] = 1 + min(off[i + 1][j], off[i][j + 1]);   //@ differ
      }
    }
  }
  return off[0][0];                                  //@ end
}
`,
      },
    },
    {
      id: 'count-what-stays-on',
      name: 'Count what stays on, with one row',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'n and m are the lengths of the two words. Every pair of letters is compared once, and only one row with m + 1 numbers is kept.',
      idea: [
        'Turn the question round: how many letters can stay on? They are the same on both signs, so each of them counts twice, once here and once there. Everything else goes off.',
        'The most that can stay on is the longest common subsequence of the two words. One row is enough for it: `best[j]` is the number for the letters of `first` so far and the first `j` letters of `second`. The old value to the left is needed too, so it is put aside in `corner` before it is overwritten.',
      ],
      right: 'If k letters stay on, n − k go off on the first sign and m − k on the second, together n + m − 2k. That is least when k is largest. In the row, `best[j]` still holds the old number when it is looked at, `best[j - 1]` the new one, and `corner` the old one from the left: the three neighbours the full table would have.',
      use: 'When only the number is asked for. It keeps a single row of numbers, and you need to know just one table by heart.',
      views: { first: words.first, second: { type: 'row', label: 'second', index: false }, best: { type: 'row', label: 'best: letters that stay on' } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, best = Array(m + 1).fill(0)
        const draw = (at, say, vars, i, j, tone = {}) => ({ at, say, vars, first: { cells: first, shift: 1, tone: i === undefined ? {} : { kept: upTo(i), now: [i] } }, second: { cells: second, shift: 1, tone: j === undefined ? {} : { now: [j - 1] } }, best: { cells: best, tone } })
        yield draw('begin', 'As long as no letter of the first sign was looked at, none can stay on: only zeros.', {}, undefined, undefined, { good: upTo(m + 1) })
        for (const i of upTo(n)) {
          let corner = 0
          yield draw('letter', `The first sign goes on with ${first[i]}. The corner begins with 0.`, { corner }, i)
          for (let j = 1; j <= m; j++) {
            const old = best[j], same = first[i] === second[j - 1], was = corner
            best[j] = same ? corner + 1 : Math.max(old, best[j - 1])
            corner = old
            yield draw(same ? 'same' : 'differ', same ? `${first[i]} is on both signs. One more than the corner, ${was} + 1 = ${best[j]}. The old ${old} is the next corner.` : `${first[i]} and ${second[j - 1]} differ. The larger of the old ${old} and the ${best[j - 1]} on the left is ${best[j]}. The old ${old} is the next corner.`, { corner }, i, j, { [same ? 'good' : 'now']: [j], pair: [j - 1] })
          }
        }
        const stay = best[m], answer = n + m - 2 * stay
        yield draw('end', `${letters(stay)} can stay on. ${n} + ${m} letters without 2 · ${stay} leaves ${answer} to switch off.`, {}, undefined, undefined, { good: [m] })
        return answer
      },
      code: {
        python: `
def fewest_off(first, second):
    best = [0] * (len(second) + 1)                   #@ begin
    for x in first:
        corner = 0                                   #@ letter
        for j, y in enumerate(second, 1):
            old = best[j]
            if x == y:
                best[j] = corner + 1                 #@ same
            else:
                best[j] = max(old, best[j - 1])      #@ differ
            corner = old                             #@ same differ
    return len(first) + len(second) - 2 * best[-1]   #@ end
`,
        js: `
function fewestOff(first, second) {
  const best = new Array(second.length + 1).fill(0);   //@ begin
  for (const x of first) {
    let corner = 0;                                  //@ letter
    for (let j = 1; j <= second.length; j++) {
      const old = best[j];
      if (x === second[j - 1]) {
        best[j] = corner + 1;                        //@ same
      } else {
        best[j] = Math.max(old, best[j - 1]);        //@ differ
      }
      corner = old;                                  //@ same differ
    }
  }
  return first.length + second.length - 2 * best[second.length];   //@ end
}
`,
        java: `
class Solution {
  static int fewestOff(String first, String second) {
    int m = second.length();
    int[] best = new int[m + 1];                     //@ begin
    for (int i = 0; i < first.length(); i++) {
      char x = first.charAt(i);
      int corner = 0;                                //@ letter
      for (int j = 1; j <= m; j++) {
        int old = best[j];
        if (x == second.charAt(j - 1)) {
          best[j] = corner + 1;                      //@ same
        } else {
          best[j] = Math.max(old, best[j - 1]);      //@ differ
        }
        corner = old;                                //@ same differ
      }
    }
    return first.length() + m - 2 * best[m];         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestOff(const string& first, const string& second) {
  int m = second.size();
  vector<int> best(m + 1, 0);                        //@ begin
  for (char x : first) {
    int corner = 0;                                  //@ letter
    for (int j = 1; j <= m; j++) {
      int old = best[j];
      if (x == second[j - 1]) {
        best[j] = corner + 1;                        //@ same
      } else {
        best[j] = max(old, best[j - 1]);             //@ differ
      }
      corner = old;                                  //@ same differ
    }
  }
  return first.size() + m - 2 * best[m];             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the letters that are missing on the other sign, in any order',
      js: `
function fewestOff(first, second) {
  const left = [...second];
  let off = 0;
  for (const x of first) { const i = left.indexOf(x); if (i < 0) off++; else left.splice(i, 1); }
  return off + left.length;
}
`,
    },
    {
      name: 'Exchanges a letter for another and counts that as one',
      js: `
function fewestOff(first, second) {
  const n = first.length, m = second.length;
  let row = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const next = [i];
    for (let j = 1; j <= m; j++) next.push(first[i - 1] === second[j - 1] ? row[j - 1] : 1 + Math.min(row[j - 1], row[j], next[j - 1]));
    row = next;
  }
  return row[m];
}
`,
    },
    {
      name: 'Compares place by place and switches off both letters at a difference',
      js: `
function fewestOff(first, second) {
  const both = Math.min(first.length, second.length);
  let off = first.length + second.length - 2 * both;
  for (let i = 0; i < both; i++) if (first[i] !== second[i]) off += 2;
  return off;
}
`,
    },
    {
      name: 'Subtracts the letters that stay on only once',
      js: `
function fewestOff(first, second) {
  let above = new Array(second.length + 1).fill(0);
  for (const x of first) {
    const row = [0];
    for (let j = 1; j <= second.length; j++) row.push(x === second[j - 1] ? above[j - 1] + 1 : Math.max(above[j], row[j - 1]));
    above = row;
  }
  return first.length + second.length - above[second.length];
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the order', text: 'That a letter is on both signs is not enough. The letters that stay on must follow each other in the same order, and nothing can be moved.', wrong: 'Counts the letters that are missing on the other sign, in any order', shows: { first: 'on', second: 'no' } },
    { title: 'Exchanging a letter', text: 'In the edit distance a letter may be replaced in one step. Here the old one goes off on one sign and the other one on the second sign, and that makes 2.', wrong: 'Exchanges a letter for another and counts that as one', shows: { first: 'pen', second: 'pin' } },
    { title: 'Comparing the same places', text: 'One letter more at the front, and all others stand one place further. Then no place agrees any more, although only a single letter has to go.', wrong: 'Compares place by place and switches off both letters at a difference', shows: { first: 'swan', second: 'wan' } },
    { title: 'Subtracting only once', text: 'A letter that stays on is counted in both lengths. So it has to be taken away from both, that is twice.', wrong: 'Subtracts the letters that stay on only once', shows: { first: 'a', second: 'a' } },
  ],
  questions: [
    { q: 'What is the difference to the edit distance?', a: 'There you may also put letters in and replace them. Putting one in on one side has the same effect as deleting it on the other, so that changes nothing. Replacing does: one replacement does the work of two deletions here, one on each sign. So the edit distance can be smaller than the answer here, but never larger.' },
    { q: 'How do I find out which letters go off?', a: 'Use the table that is filled from the end and start at the top left. At equal letters go diagonally down. Otherwise go to the smaller of the two neighbours: down means that the letter of the first word goes off, right means the one of the second.' },
    { q: 'Can the answer be odd?', a: 'Only if the two lengths add up to an odd number. The letters that stay on come in pairs, one on each sign, and taking away pairs never changes whether a number is even or odd.' },
    { q: 'Is remembering slower than the table?', a: 'Both take time in the order of n · m. Remembering works out only the pairs that are really asked for, which can be far fewer if the words are alike. The table needs no nested calls and no look at whether a number is there already, so each of its steps is faster.' },
  ],
  related: ['longest-common-subsequence', 'fewest-edits-between-two-words', 'longest-palindrome-by-crossing-out'],
}
