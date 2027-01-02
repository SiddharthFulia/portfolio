const show = (n) => (n || 0).toLocaleString('en-US').replace('-', '−')
const some = (n, one) => `${show(n)} ${one}${n === 1 ? '' : 's'}`
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const inRow = (ds) => ds.length > 2 && ds.at(-1) - ds[0] === ds.length - 1
const span = (ds) => (inRow(ds) ? `${ds[0]} to ${ds.at(-1)}` : list(ds).replace(' and ', ' or '))
const lettersOf = (words) => [...new Set(words.join(''))]
const valueOf = (word, digit) => [...word].reduce((n, c) => n * 10 + digit[c], 0)
// In how many ways can k letters get different digits when free ones are left
const ways = (free, k) => (k < 1 ? 1 : free * ways(free - 1, k - 1))

// The three numbers under each other, letters replaced as soon as their digit is known
function sheet(words, digit, tone = {}, carry) {
  const width = Math.max(...words.map((w) => w.length)), rows = words.map((w) => [...w.padStart(width, ' ')].map((c) => (c === ' ' ? '' : String(digit[c] ?? c))))
  return { rows: carry ? [carry.slice(0, width).map((c) => c ?? ''), ...rows] : rows, left: [...(carry ? ['carry'] : []), '', '+', '='], tone }
}
const cellsWith = (words, some, shift = 0) => {
  const width = Math.max(...words.map((w) => w.length))
  return words.flatMap((w, r) => [...w.padStart(width, ' ')].flatMap((c, x) => (some.includes(c) ? [[r + shift, x]] : [])))
}

// The digits given out so far as a tree that grows. A red circle stands for digits that do not fit, its note says how many rows hang there.
function sprout() {
  const cells = [''], kids = [[]], lost = {}
  const add = (under, text, note) => { const id = cells.push(text) - 1; kids.push([]); kids[under].push(id); if (note) lost[id] = note; return id }
  const below = (id) => (lost[id] ?? 0) + kids[id].reduce((sum, k) => sum + below(k), 0)
  // A phone has room for eight ends and five levels. So only what hangs beside the way down stays open, and a long way loses its beginning.
  // A closed branch shows the sum of the red circles in it.
  const draw = (way, tone) => {
    const top = way.length > 5 ? way.at(-5) : 0
    const leaves = (id) => (kids[id].length ? kids[id].reduce((sum, k) => sum + leaves(k), 0) : 1), fold = leaves(top) > 8
    const ids = [top], links = []
    for (let i = 0; i < ids.length; i++) links.push((fold && !way.includes(ids[i]) ? [] : kids[ids[i]]).map((k) => ids.push(k) - 1))
    return {
      cells: ids.map((id) => cells[id]), kids: links,
      notes: Object.fromEntries(ids.map((id, i) => [i, id]).filter(([i, id]) => !links[i].length && below(id)).map(([i, id]) => [i, `−${show(below(id))}`])),
      tone: Object.fromEntries(Object.entries(tone).map(([look, some]) => [look, some.map((id) => ids.indexOf(id)).filter((i) => i > -1)])),
    }
  }
  return { add, draw }
}

function isRight(got, { first, second, total }) {
  const words = [first, second, total], digit = {}, by = {}
  if (got.length !== 3 || got[0] + got[1] !== got[2]) return false
  return words.every((word, i) => {
    const text = String(got[i])
    return text.length === word.length && text[0] !== '0' && [...word].every((c, x) => (digit[c] ??= text[x]) === text[x] && (by[text[x]] ??= c) === c)
  })
}

export default {
  rank: 555,
  title: 'Letters that stand for digits',
  known: ['verbal arithmetic', 'cryptarithm', 'alphametic'],
  also: ['send more money', 'cryptarithmetic puzzle'],
  level: 'hard',
  tags: ['backtracking', 'digit by digit', 'maths'],
  topics: ['stacks'],
  about: 'In an addition every digit was replaced by a letter. Find digits that make it right again.',

  task: [
    'Ida writes an addition on the board and then replaces every digit by a letter. The same digit always gets the same letter, and different digits get different letters. Her friends have to find the numbers.',
    'You get the three words: `first` plus `second` is `total`. Give each letter a digit from 0 to 9, so that the addition is right. No two letters may have the same digit, and no number may begin with 0.',
    'Return the three numbers as a list. If there are several solutions, any of them will do. If there is none, return an empty list.',
  ],
  call: {
    name: 'letterSum',
    takes: {
      first: { type: 'string', label: 'First word', least: 1, upTo: 7, most: 4, letters: 'A-Z', lettersSay: 'only capital letters' },
      second: { type: 'string', label: 'Second word', least: 1, upTo: 7, most: 4, letters: 'A-Z', lettersSay: 'only capital letters' },
      total: { type: 'string', label: 'Word for the result', least: 1, upTo: 8, most: 5, letters: 'A-Z', lettersSay: 'only capital letters' },
    },
    gives: 'int[]',
    valid: ({ first, second, total }) => (lettersOf([first, second, total]).length > 10 ? 'There are only ten digits, so use at most 10 different letters.' : undefined),
  },
  same: (got, want, input) => Array.isArray(got) && (want.length ? isRight(got, input) : got.length === 0),
  examples: [
    { in: { first: 'TWO', second: 'TWO', total: 'WOOD' }, out: [612, 612, 1224], why: 'T is 6, W is 1, O is 2 and D is 4. Then 612 + 612 = 1224, and no other choice of digits works.' },
    { in: { first: 'ON', second: 'ON', total: 'EYE' }, out: [], why: '15 + 15 = 030 would fit, but no number may begin with 0.' },
    { in: { first: 'A', second: 'B', total: 'C' }, out: [1, 2, 3], why: 'There are many solutions, such as 1 + 2 = 3 or 5 + 4 = 9. Any of them is right.' },
  ],
  limits: [
    { is: 'Words of 1 to 7 letters, the result up to 8', so: 'The numbers fit into an ordinary whole number of 32 bits.', met: ({ first, second, total }) => first.length === 7 && second.length === 7 && total.length === 8 },
    { is: 'At most 10 different letters', so: 'Ten letters can get the ten digits in 3,628,800 ways.', met: ({ first, second, total }) => lettersOf([first, second, total]).length === 10 },
  ],
  hints: [
    'How do you add on paper? Which letters matter in the column on the right, and which do not matter yet?',
    'If you know the two upper digits of a column and the carry, is there still anything to choose for the digit below?',
    'In TWO + TWO = WOOD the W stands in the thousands of the result. Can it be a 2, if both numbers above have only three digits?',
  ],
  asks: {
    views: { sum: { type: 'grid', label: 'the addition' } },
    *steps() {
      const words = ['TWO', 'TWO', 'WOOD'], draw = (say, digit, tone) => ({ say, sum: sheet(words, digit, tone) }), right = { T: 6, W: 1, O: 2, D: 4 }
      yield draw('TWO + TWO = WOOD. Behind each letter there is a digit. The same letter always means the same digit.', {}, { now: cellsWith(words, ['O']) })
      yield draw('If O is 2, then every O is a 2.', { O: 2 }, { now: cellsWith(words, ['O']) })
      yield draw('W and O cannot both be 1. Different letters need different digits.', { W: 1, O: 1 }, { bad: cellsWith(words, ['W', 'O']) })
      yield draw('T cannot be 0 and W cannot be 0, because no number begins with 0.', { T: 0 }, { bad: cellsWith(words, ['T']) })
      yield draw('612 + 612 = 1224. All rules are kept. Return the three numbers.', right, { good: cellsWith(words, ['T', 'W', 'O', 'D']) })
    },
  },
  hidden: [
    { name: 'Words of different length', in: { first: 'SEE', second: 'SO', total: 'NONE' }, breaks: 'Code that does not free a digit when it is taken back.', catches: ['Forgets the carry', 'Does not free a digit when it is taken back'] },
    { name: 'A carry in every column', in: { first: 'OFF', second: 'OFF', total: 'NONE' }, breaks: 'Code that forgets the carry.', catches: ['Forgets the carry', 'Does not free a digit when it is taken back'] },
    { name: 'Right only if two letters share a digit', in: { first: 'TEN', second: 'TEN', total: 'FEE' }, breaks: 'Code that gives two letters the same digit.', catches: ['Gives two letters the same digit', 'Forgets the carry'] },
    { name: 'The result is too short', in: { first: 'EGGS', second: 'EGG', total: 'ICE' }, breaks: 'Code that lets a number begin with 0.', catches: ['Lets a number begin with 0'] },
    { name: 'No carry at the end', in: { first: 'HEN', second: 'HEN', total: 'EGG' }, breaks: 'Code that gives two letters the same digit, or that does not free a digit when it is taken back.', catches: ['Gives two letters the same digit', 'Forgets the carry', 'Does not free a digit when it is taken back'] },
    { name: 'One letter only', in: { first: 'A', second: 'A', total: 'A' }, breaks: 'Code that lets a number begin with 0.', catches: ['Lets a number begin with 0'] },
    { name: 'Six letters', in: { first: 'BED', second: 'RED', total: 'BALL' }, breaks: 'Code that forgets the carry, or that lets a number begin with 0.', catches: ['Gives two letters the same digit', 'Lets a number begin with 0', 'Forgets the carry', 'Does not free a digit when it is taken back'] },
    { name: 'Six letters, longer words', in: { first: 'SEED', second: 'ADD', total: 'APPLE' }, breaks: 'Code that does not free a digit when it is taken back, or that forgets the carry.', catches: ['Forgets the carry', 'Does not free a digit when it is taken back'] },
    { name: 'Random, size 10', size: 10, make: 'random', breaks: 'Code that does not free a digit when it is taken back, or that forgets the carry.', catches: ['Forgets the carry', 'Does not free a digit when it is taken back'], near: ['every-row-of-digits: js, python'] },
    { name: 'Hardest, size 10', size: 10, make: 'worst', breaks: 'Code that gives two letters the same digit, or that does not free a digit when it is taken back.', catches: ['Forgets the carry', 'Does not free a digit when it is taken back'], near: ['every-row-of-digits: js, python'] },
  ],
  random: (r, n) => {
    const code = r.shuffle([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']), word = (x) => [...String(x)].map((d) => code[d]).join(''), num = (len) => r.int(10 ** (len - 1), 10 ** len - 1)
    if (!n && r.int(0, 3) === 0) { const [first, second] = [1, 2].map(() => Array.from({ length: r.int(1, 3) }, () => code[r.int(0, 3)]).join('')); return { first, second, total: Array.from({ length: r.int(1, 3) }, () => code[r.int(0, 4)]).join('') } }
    for (;;) {
      const a = num(n ? 7 : r.int(1, 3)), b = num(n ? 7 : r.int(1, 3)), words = [a, b, a + b].map(word), k = lettersOf(words).length
      if (n ? k === n && (n < 10 || a + b > 9999999) : k < 7) return { first: words[0], second: words[1], total: words[2] }
    }
  },
  worst: (n) => (n > 8 ? { first: 'HLYNYHL', second: 'IHEUIC', total: 'HDCVUEC' } : { first: 'KYAMVHV', second: 'MQVMAVK', total: 'YRHAVMR' }),

  approaches: [
    {
      id: 'every-row-of-digits',
      name: 'Give out digits, add at the end',
      time: 'O(n · 10ᵏ)', space: 'O(k)',
      growth: false,
      cost: 'k is the number of different letters, n the length of the longest word. The first letter has 10 digits to choose from, the next 9, then 8. That makes 5,040 rows for 4 letters and 3,628,800 for 10, and for each row three numbers are put together.',
      idea: [
        'Go through the letters one after the other and give each a digit that is still free. When all letters have one, read the three words as numbers and add.',
        'If the sum is wrong or a number begins with 0, take the last digit back and try the next one. When a letter has no digit left, go back to the letter before.',
      ],
      right: 'Digits are only given out while they are free, so no two letters share one. Every possible way to give them out comes up once, and each is checked against all rules. So if there is a solution, it is found.',
      use: 'With up to six letters or so. It is also handy for checking another solution, because it is easy to get right.',
      views: { sum: { type: 'grid', label: 'the addition' }, digits: { type: 'map', label: 'digit for each letter' } },
      *steps({ first, second, total }) {
        const words = [first, second, total], letters = lettersOf(words), k = letters.length, all = ways(10, k), digit = {}, used = Array(10).fill(false)
        const heads = words.map((w) => w[0]), weight = letters.map((c) => words.reduce((sum, w, i) => sum + [...w].reverse().reduce((s, x, p) => (x === c ? s + 10 ** p : s), 0) * (i < 2 ? 1 : -1), 0))
        let row = 0, zeros = 0, sums = 0
        const draw = (at, say, look, on = letters) => ({ at, say, vars: { row }, sum: sheet(words, digit, { [look]: cellsWith(words, on) }), digits: { pairs: letters.map((c) => [c, digit[c] ?? '']), tone: { [look]: on } } })
        const text = () => letters.map((c) => `${c} = ${digit[c]}`).join(', ')
        yield draw('give', `${some(k, 'different letter')}: ${list(letters)}. There are ${show(all)} ways to give them digits.`, 'now', [])
        function* go(i, balance) {
          if (i === k) {
            row++
            const zero = heads.find((c) => digit[c] === 0), fits = balance === 0 && zero === undefined
            if (fits) { yield draw(['read', 'check'], `Row ${show(row)}: ${text()}. ${words.map((w) => valueOf(w, digit)).join(' + ').replace(/ \+ (\d+)$/, ' = $1')}. That is right.`, 'good'); return true }
            if (zero !== undefined ? zeros++ < 3 : sums++ < 2) yield draw(['read', 'check', 'back'], `Row ${row}: ${k < 7 ? `${text()}. ` : ''}${zero !== undefined ? `A number would begin with ${zero} = 0.` : `${valueOf(first, digit)} + ${valueOf(second, digit)} is not ${valueOf(total, digit)}.`} Take the last digit back.`, 'bad', zero !== undefined ? [zero] : letters)
            return false
          }
          for (let d = 0; d < 10; d++) {
            if (used[d]) continue
            digit[letters[i]] = d; used[d] = true
            if (yield* go(i + 1, balance + d * weight[i])) return true
            used[d] = false
            if (!i && k > 1) yield draw('back', `None of the ${show(all / 10)} rows with ${letters[0]} = ${d} is right. Take ${letters[0]} back.`, 'bad', [letters[0]])
            delete digit[letters[i]]
          }
          return false
        }
        const ok = yield* go(0, 0)
        yield draw('end', ok ? `Found in row ${show(row)} of ${show(all)}. All rows before it were filled in to the last letter and added up for nothing.` : `All ${show(all)} rows are done, and none of them is right. There is no solution.`, ok ? 'good' : 'bad')
        return ok ? words.map((w) => valueOf(w, digit)) : []
      },
      code: {
        python: `
def letter_sum(first, second, total):
    words = [first, second, total]
    letters = list(dict.fromkeys(first + second + total))
    digit = {}

    def number(word):
        n = 0
        for letter in word:
            n = n * 10 + digit[letter]
        return n

    def go(i, free):
        if i == len(letters):
            a, b, c = map(number, words)                    #@ read
            zero = any(digit[word[0]] == 0 for word in words)
            return [a, b, c] if a + b == c and not zero else []   #@ check
        for d in free:                                      #@ back
            digit[letters[i]] = d                           #@ give
            found = go(i + 1, [x for x in free if x != d])
            if found:
                return found
        return []

    return go(0, list(range(10)))                           #@ end
`,
        js: `
function letterSum(first, second, total) {
  const words = [first, second, total];
  const letters = [...new Set(first + second + total)];
  const digit = {}, used = Array(10).fill(false);

  function number(word) {
    let n = 0;
    for (const letter of word) n = n * 10 + digit[letter];
    return n;
  }

  function go(i) {
    if (i === letters.length) {
      const [a, b, c] = words.map(number);                  //@ read
      const zero = words.some((word) => digit[word[0]] === 0);
      return a + b === c && !zero ? [a, b, c] : [];         //@ check
    }
    for (let d = 0; d < 10; d++) {
      if (used[d]) continue;
      digit[letters[i]] = d;                                //@ give
      used[d] = true;
      const found = go(i + 1);
      if (found.length) return found;
      used[d] = false;                                      //@ back
    }
    return [];
  }

  return go(0);                                             //@ end
}
`,
        java: `
class Solution {
  static String[] words;
  static String letters;
  static int[] digit;
  static boolean[] used;

  static int[] letterSum(String first, String second, String total) {
    words = new String[]{first, second, total};
    letters = "";
    for (char c : (first + second + total).toCharArray()) {
      if (letters.indexOf(c) < 0) letters += c;
    }
    digit = new int[128];
    used = new boolean[10];
    return go(0);                                           //@ end
  }

  static int number(String word) {
    int n = 0;
    for (int x = 0; x < word.length(); x++) n = n * 10 + digit[word.charAt(x)];
    return n;
  }

  static int[] go(int i) {
    if (i == letters.length()) {
      int a = number(words[0]), b = number(words[1]), c = number(words[2]);   //@ read
      boolean zero = false;
      for (String word : words) zero |= digit[word.charAt(0)] == 0;
      return a + b == c && !zero ? new int[]{a, b, c} : new int[0];   //@ check
    }
    for (int d = 0; d < 10; d++) {
      if (used[d]) continue;
      digit[letters.charAt(i)] = d;                         //@ give
      used[d] = true;
      int[] found = go(i + 1);
      if (found.length > 0) return found;
      used[d] = false;                                      //@ back
    }
    return new int[0];
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Puzzle {
  vector<string> words;
  string letters;
  int digit[128] = {};
  bool used[10] = {};

  int number(const string& word) {
    int n = 0;
    for (char letter : word) n = n * 10 + digit[letter];
    return n;
  }

  vector<int> go(size_t i) {
    if (i == letters.size()) {
      int a = number(words[0]), b = number(words[1]), c = number(words[2]);   //@ read
      bool zero = false;
      for (auto& word : words) zero |= digit[word[0]] == 0;
      if (a + b == c && !zero) return {a, b, c};            //@ check
      return {};
    }
    for (int d = 0; d < 10; d++) {
      if (used[d]) continue;
      digit[letters[i]] = d;                                //@ give
      used[d] = true;
      auto found = go(i + 1);
      if (!found.empty()) return found;
      used[d] = false;                                      //@ back
    }
    return {};
  }
};

vector<int> letterSum(string first, string second, string total) {
  Puzzle puzzle{{first, second, total}};
  for (char c : first + second + total) {
    if (puzzle.letters.find(c) == string::npos) puzzle.letters += c;
  }
  return puzzle.go(0);                                      //@ end
}
`,
      },
    },
    {
      id: 'column-after-column',
      name: 'Column after column with the carry',
      time: 'O(10ᵏ)', space: 'O(n + k)',
      growth: false,
      cost: 'The bound counts all k letters as free. But the lower digit of a column is never chosen, and a wrong column ends the branch at once. On SEND + MORE = MONEY it gives out 5,247 digits, while there are 1,814,400 rows to fill in.',
      idea: [
        'Add as on paper, from the right. Only the letters of the column at hand get digits. Those further to the left can wait.',
        'For the two upper letters try the free digits. The digit below is no choice any more: it is the last digit of their sum plus the carry. So only two of the three letters in a column can branch.',
        'If the letter below has another digit already, or its digit is taken, the column does not fit. Then nothing further to the left has to be looked at. Take the last digit back and try the next one.',
      ],
      right: 'The column on the right depends only on its own letters and the carry, and nothing that comes later can repair it. So a branch is left only when it cannot become right. All other branches are followed to the last column, where no carry may be left over.',
      use: 'Whenever a rule can be checked piece by piece: check each piece as soon as its last part is known, and choose the order so that this happens early.',
      views: { sum: { type: 'grid', label: 'the addition' }, tree: { type: 'tree', label: 'red: does not fit, with the rows saved' } },
      *steps({ first, second, total }) {
        const words = [first, second, total], k = lettersOf(words).length, width = Math.max(...words.map((w) => w.length)), rows = words.map((w) => w.padStart(width, '.')), heads = words.map((w) => w[0])
        const digit = { '.': 0 }, by = {}, carry = Array(width).fill(undefined), way = [0], gone = [], cut = [], tree = sprout()
        let given = 0, told = 0, furthest = 0
        const column = (x, look) => ({ [look]: rows.flatMap((w, r) => (w[x] && w[x] !== '.' ? [[r + 1, x]] : [])) })
        const picture = (tone) => sheet(words, { ...digit }, tone, [...carry])
        const draw = (at, say, sum, look = 'now', count = given) => ({ at, say, vars: { given: count }, sum, tree: tree.draw(way, { gone, bad: cut, [look]: way.slice(1) }) })
        const loud = () => { const more = way.length > furthest; furthest = Math.max(furthest, way.length); return told++ < 45 || more }
        const put = (c, d) => { digit[c] = d; by[d] = c }
        const drop = (cs) => cs.forEach((c) => { delete by[digit[c]]; delete digit[c] })
        const adds = (x) => `${[...(carry[x] ? [carry[x]] : []), ...[rows[0][x], rows[1][x]].filter((c) => c !== '.').map((c) => digit[c])].join(' + ') || 0}`
        // Goes on while there is nothing to choose
        function run(x, row, count) {
          const set = []
          for (;;) {
            if (x < 0) return count ? { end: 'fail', why: 'left', x: 0, set } : { end: 'done', x: 0, set }
            const c = rows[row][x], has = digit[c]
            if (row < 2) { if (has === undefined) return { end: 'choice', x, row, count, set }; count += has; row++; continue }
            const d = count % 10
            if (has !== undefined ? has !== d : by[d] !== undefined || (d === 0 && heads.includes(c))) return { end: 'fail', why: has !== undefined ? 'other' : by[d] !== undefined ? 'taken' : 'zero', x, c, d, count, set }
            if (has === undefined) { put(c, d); set.push(c) }
            count = (count - d) / 10; x--; row = 0
            if (x >= 0) carry[x] = count
          }
        }
        const wipe = (x) => { for (let i = 0; i < x; i++) carry[i] = undefined }
        const reason = (f) => ({
          left: () => 'A 1 is left over at the front, and there is no place for it.',
          other: () => (f.c === '.' ? `${adds(f.x)} = ${f.count}, but the result has no digit there.` : `${adds(f.x)} = ${f.count} ends with ${f.d}, but ${f.c} is ${digit[f.c]}.`),
          taken: () => `${adds(f.x)} = ${f.count}, so ${f.c} would be ${f.d}. But ${by[f.d]} is ${f.d} already.`,
          zero: () => `${adds(f.x)} = ${f.count}, so ${f.c} would be 0 at the front of a number.`,
        })[f.why]()
        function* go({ x, row, count }, lead) {
          const c = rows[row][x], free = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => by[d] === undefined && (d || !heads.includes(c))), left = k + 1 - Object.keys(digit).length, unused = 10 - Object.keys(by).length
          let fails = []
          function* flush() {
            if (!fails.length) return
            const ds = fails.map((f) => f.d), one = fails.length === 1, whys = new Set(fails.map((f) => `${f.why}${f.c ?? ''}`)), id = tree.add(way.at(-1), one ? `${c}=${ds[0]}` : inRow(ds) ? `${ds[0]}–${ds.at(-1)}` : ds.length > 2 ? `${ds.length}×` : ds.join(), ds.length * ways(unused - 1, left - 1))
            const f = fails[0], all = whys.size > 1 ? 'Each time a column does not fit, or a digit is taken.' : { left: 'Each time a 1 is left over at the front.', other: f.c === '.' ? 'The result has no digit for what comes out.' : `The column never ends with ${f.c}${digit[f.c] === undefined ? ' then' : ` = ${digit[f.c]}`}.`, taken: `Each time ${f.c} would get a digit that is taken.`, zero: `Each time ${f.c} would be 0 at the front.` }[f.why]
            cut.push(id)
            if (loud()) yield draw(lead ? ['back', 'forced', 'fits'] : ['give', 'forced', 'fits'], `${lead}${c} = ${span(ds)}${one ? '.' : ':'} ${one ? f.say : all[0].toLowerCase() + all.slice(1)}`, one ? f.picture : picture({ bad: cellsWith(words, [c], 1) }), 'now', fails.at(-1).given)
            lead = ''; fails = []
          }
          for (const d of free) {
            put(c, d); given++
            const r = run(x, row, count)
            given += r.set.length
            if (r.end === 'fail') { fails.push({ d, given, why: r.why, c: r.c, say: reason(r), picture: picture(column(r.x, 'bad')) }); drop([...r.set, c]); wipe(x); continue }
            const saved = Object.fromEntries([...r.set, c].map((q) => [q, digit[q]])), carries = [...carry]
            drop([...r.set, c]); wipe(x); yield* flush()
            Object.entries(saved).forEach(([q, v]) => put(q, v)); carries.forEach((v, i) => { carry[i] = v })
            const before = way.length
            way.push(tree.add(way.at(-1), `${c}=${d}`)); r.set.forEach((q) => way.push(tree.add(way.at(-1), `${q}=${digit[q]}`)))
            const forced = r.set.length ? ` So ${list(r.set.map((q) => `${q} is ${digit[q]}`))}, that is no choice.` : ''
            const back = lead ? ['back'] : [], say = `${lead}${c} = ${d}.${r.x < x || r.end === 'done' ? ` ${adds(x)} = ${adds(x).split(' + ').reduce((s, v) => s + Number(v), 0)}.` : ''}${forced}`
            lead = ''
            if (r.end === 'done') { yield draw(['give', 'forced', 'fits'], `${say} All columns fit.`, picture({ good: cellsWith(words, lettersOf(words), 1) }), 'good'); return true }
            if (loud()) yield draw([...back, 'give', ...(r.x < x && !back.length ? ['forced'] : []), 'next'], `${say} ${r.x < x ? 'This column fits. ' : ''}Next is ${rows[r.row][r.x]}.`, picture(column(r.x, 'now')))
            if (yield* go(r, '')) return true
            lead = `Nothing fits below. Take ${list([...r.set, c])} back. `
            gone.push(...way.splice(before)); drop([...r.set, c]); wipe(x)
          }
          yield* flush()
          return false
        }
        carry[width - 1] = 0
        yield draw('begin', `Begin with the column on the right, as on paper. There ${[...new Set(rows.map((w) => w[width - 1]))].length === 1 ? 'is only the letter' : 'are the letters'} ${list([...new Set(rows.map((w) => w[width - 1]))])}.`, picture(column(width - 1, 'now')))
        const ok = yield* go(run(width - 1, 0, 0), '')
        yield draw(ok ? 'end' : 'none', `${ok ? `${words.map((w) => valueOf(w, digit)).join(' + ').replace(/ \+ (\d+)$/, ' = $1')}.` : 'No digit is left for the first letter, so there is no solution.'} ${some(given, 'digit')} given out, for a puzzle with ${show(ways(10, k))} rows.`, picture({ [ok ? 'good' : 'bad']: cellsWith(words, lettersOf(words), 1) }), ok ? 'good' : 'now')
        return ok ? words.map((w) => valueOf(w, digit)) : []
      },
      code: {
        python: `
def letter_sum(first, second, total):
    width = max(len(first), len(second), len(total))
    rows = [word.rjust(width, ".") for word in (first, second, total)]
    heads = {first[0], second[0], total[0]}
    digit, used = {".": 0}, set()

    def go(x, row, count):
        if x < 0:
            return count == 0
        letter = rows[row][x]
        known = letter in digit
        for d in range(10) if row < 2 else [count % 10]:    #@ forced
            if known and digit[letter] != d:                #@ fits
                continue
            if not known:
                if d in used or (d == 0 and letter in heads):
                    continue
                digit[letter] = d                           #@ give
                used.add(d)
            if row < 2 and go(x, row + 1, count + d):       #@ next
                return True
            if row == 2 and go(x - 1, 0, count // 10):
                return True
            if not known:
                del digit[letter]                           #@ back
                used.remove(d)
        return False

    if not go(width - 1, 0, 0):                             #@ begin
        return []                                           #@ none
    return [int("".join(str(digit[c]) for c in word)) for word in rows]   #@ end
`,
        js: `
function letterSum(first, second, total) {
  const width = Math.max(first.length, second.length, total.length);
  const rows = [first, second, total].map((word) => word.padStart(width, '.'));
  const heads = first[0] + second[0] + total[0];
  const digit = { '.': 0 }, used = Array(10).fill(false);

  function go(x, row, count) {
    if (x < 0) return count === 0;
    const letter = rows[row][x], known = letter in digit;
    const from = row < 2 ? 0 : count % 10, to = row < 2 ? 9 : from;   //@ forced
    for (let d = from; d <= to; d++) {
      if (known && digit[letter] !== d) continue;           //@ fits
      if (!known) {
        if (used[d] || (d === 0 && heads.includes(letter))) continue;
        digit[letter] = d;                                  //@ give
        used[d] = true;
      }
      const carry = Math.floor(count / 10);
      if (row < 2 ? go(x, row + 1, count + d) : go(x - 1, 0, carry)) return true;   //@ next
      if (!known) {
        delete digit[letter];                               //@ back
        used[d] = false;
      }
    }
    return false;
  }

  if (!go(width - 1, 0, 0)) return [];                      //@ begin none
  return rows.map((word) => [...word].reduce((n, c) => n * 10 + digit[c], 0));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] rows;
  static String heads;
  static int[] digit;
  static boolean[] used;

  static int[] letterSum(String first, String second, String total) {
    int width = Math.max(total.length(), Math.max(first.length(), second.length()));
    rows = new String[]{first, second, total};
    heads = "" + first.charAt(0) + second.charAt(0) + total.charAt(0);
    for (int r = 0; r < 3; r++) rows[r] = ".".repeat(width - rows[r].length()) + rows[r];
    digit = new int[128];
    Arrays.fill(digit, -1);
    digit['.'] = 0;
    used = new boolean[10];
    if (!go(width - 1, 0, 0)) return new int[0];            //@ begin
    int[] numbers = new int[3];                             //@ begin none
    for (int r = 0; r < 3; r++) {
      for (char c : rows[r].toCharArray()) numbers[r] = numbers[r] * 10 + digit[c];
    }
    return numbers;                                         //@ end
  }

  static boolean go(int x, int row, int count) {
    if (x < 0) return count == 0;
    char letter = rows[row].charAt(x);
    boolean known = digit[letter] >= 0;
    int from = row < 2 ? 0 : count % 10, to = row < 2 ? 9 : from;   //@ forced
    for (int d = from; d <= to; d++) {
      if (known && digit[letter] != d) continue;            //@ fits
      if (!known) {
        if (used[d] || (d == 0 && heads.indexOf(letter) >= 0)) continue;
        digit[letter] = d;                                  //@ give
        used[d] = true;
      }
      if (row < 2 ? go(x, row + 1, count + d) : go(x - 1, 0, count / 10)) return true;   //@ next
      if (!known) {
        digit[letter] = -1;                                 //@ back
        used[d] = false;
      }
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Puzzle {
  vector<string> rows;
  string heads;
  vector<int> digit = vector<int>(128, -1);
  bool used[10] = {};

  bool go(int x, int row, int count) {
    if (x < 0) return count == 0;
    char letter = rows[row][x];
    bool known = digit[letter] >= 0;
    int from = row < 2 ? 0 : count % 10, to = row < 2 ? 9 : from;   //@ forced
    for (int d = from; d <= to; d++) {
      if (known && digit[letter] != d) continue;            //@ fits
      if (!known) {
        if (used[d] || (d == 0 && heads.find(letter) != string::npos)) continue;
        digit[letter] = d;                                  //@ give
        used[d] = true;
      }
      if (row < 2 ? go(x, row + 1, count + d) : go(x - 1, 0, count / 10)) return true;   //@ next
      if (!known) {
        digit[letter] = -1;                                 //@ back
        used[d] = false;
      }
    }
    return false;
  }
};

vector<int> letterSum(string first, string second, string total) {
  size_t width = max({first.size(), second.size(), total.size()});
  Puzzle puzzle{{first, second, total}, {first[0], second[0], total[0]}};
  for (auto& word : puzzle.rows) word = string(width - word.size(), '.') + word;
  puzzle.digit['.'] = 0;
  if (!puzzle.go(width - 1, 0, 0)) return {};               //@ begin none
  vector<int> numbers;
  for (auto& word : puzzle.rows) {
    int n = 0;
    for (char c : word) n = n * 10 + puzzle.digit[c];
    numbers.push_back(n);
  }
  return numbers;                                           //@ end
}
`,
      },
    },
    {
      id: 'letters-on-a-scale',
      name: 'Weigh the letters, the heaviest first',
      time: 'O(k · 10ᵏ)', space: 'O(k)',
      growth: false,
      cost: 'For each digit the k letters are gone through once to see what they can still add. In return few digits are tried: 82 on SEND + MORE = MONEY, where the columns need 5,247. With ten letters in 7-letter words it is some hundred to a few thousand.',
      idea: [
        'Bring everything to one side: first + second − total has to be 0. Then the columns do not matter any more. Each letter has a weight, the sum of the places where it stands, with a minus for those in the result.',
        'In TWO + TWO = WOOD the W stands twice in the tens and once in the thousands of the result: 10 + 10 − 1000 = −980. If W is 3, that makes 3 · −980.',
        'Give the heaviest letter its digit first. After each digit ask what the lighter letters can still add or take away at most, if they were all 9. If 0 is out of reach, turn round.',
      ],
      right: 'The sum of digit times weight is just another way to write first + second − total, so it is 0 exactly for the right additions. The most that is left is counted with 9 for every letter, which is never too little. So a branch is left only if it cannot get back to 0.',
      use: 'When parts of very different size have to add up to something exact. Place the large ones first: they decide, and the small ones cannot repair a mistake.',
      views: { scale: { type: 'grid', label: 'weights, the heaviest first' }, tree: { type: 'tree', label: 'red: 0 is out of reach, with the rows saved' } },
      *steps({ first, second, total }) {
        const words = [first, second, total], terms = {}, weight = {}
        words.forEach((w, i) => [...w].reverse().forEach((c, p) => { (terms[c] ??= []).push((i < 2 ? 1 : -1) * 10 ** p); weight[c] = (weight[c] ?? 0) + (i < 2 ? 1 : -1) * 10 ** p }))
        const letters = Object.keys(weight).sort((a, b) => Math.abs(weight[b]) - Math.abs(weight[a])), k = letters.length, heads = words.map((w) => w[0]), digit = {}, used = Array(10).fill(false)
        const way = [0], gone = [], cut = [], tree = sprout()
        let given = 0, told = 0, furthest = 0, sum = 0
        const draw = (at, say, on, look = 'now', count = given) => ({
          at, say, vars: { sum: show(sum), given: count },
          scale: { top: letters, left: ['weight', 'digit', 'makes'], rows: [letters.map((c) => show(weight[c])), letters.map((c) => digit[c] ?? ''), letters.map((c) => (digit[c] === undefined ? '' : show(digit[c] * weight[c])))], tone: { [look]: on.flatMap((c) => [0, 1, 2].map((r) => [r, letters.indexOf(c)])) } },
          tree: tree.draw(way, { gone, bad: cut, [look === 'good' ? 'good' : 'now']: way.slice(1) }),
        })
        const loud = () => { const more = way.length > furthest; furthest = Math.max(furthest, way.length); return told++ < 45 || more }
        const range = (i) => letters.slice(i).reduce(([low, high], c) => (weight[c] > 0 ? [low, high + 9 * weight[c]] : [low + 9 * weight[c], high]), [0, 0])
        const W = letters[0], parts = terms[W].map((t, i) => (i ? `${t < 0 ? '−' : '+'} ${show(Math.abs(t))}` : show(t))).join(' ')
        yield draw('weigh', `What does each letter weigh in first + second − total? ${W}: ${parts}${terms[W].length > 1 ? ` = ${show(weight[W])}` : ''}.`, [W])
        yield draw('sort', `Put the heaviest first: ${list(letters)}. Digit times weight, all added up, has to give 0.`, letters, 'pair')
        function* go(i, lead) {
          if (i === k) return true
          const c = letters[i], start = sum, [low, high] = range(i + 1), free = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !used[d] && (d || !heads.includes(c))), others = letters.slice(i + 1), unused = used.filter((x) => !x).length
          let fails = []
          function* flush() {
            if (!fails.length) return
            const ds = fails.map((f) => f.d), below = fails[0].below, near = below ? Math.max(...fails.map((f) => f.now)) : Math.min(...fails.map((f) => f.now)), one = ds.length === 1
            cut.push(tree.add(way.at(-1), one ? `${c}=${ds[0]}` : inRow(ds) ? `${ds[0]}–${ds.at(-1)}` : ds.length > 2 ? `${ds.length}×` : ds.join(), ds.length * ways(unused - 1, others.length)))
            const rest = !others.length ? 'That is not 0.' : below ? (high ? `${list(others)} can add at most ${show(high)}. Never 0 again.` : `${list(others)} cannot add anything. Never 0 again.`) : low ? `${list(others)} can take away at most ${show(-low)}. Never 0 again.` : `${list(others)} cannot take anything away. Never 0 again.`
            if (loud()) { digit[c] = one ? ds[0] : undefined; yield draw(['give', 'reach', 'back'], `${lead}${c} = ${span(ds)}: the sum is ${show(near)}${one ? '' : below ? ' or less' : ' or more'}. ${rest}`, [c], 'bad', fails.at(-1).given); delete digit[c] }
            lead = ''; fails = []
          }
          for (const d of free) {
            const now = start + d * weight[c], below = now + high < 0
            given++
            if (below || now + low > 0) { if (fails.length && fails[0].below !== below) yield* flush(); fails.push({ d, now, below, given }); continue }
            yield* flush()
            digit[c] = d; used[d] = true; sum = now
            way.push(tree.add(way.at(-1), `${c}=${d}`))
            const say = `${lead}${c} = ${d} makes ${show(d * weight[c])}, the sum is ${show(now)}.`
            lead = ''
            if (i === k - 1) { yield draw(['give', 'reach', 'done'], `${say} Every letter has its digit, and the scale is level.`, letters, 'good'); return true }
            if (loud()) yield draw(['give', 'reach'], `${say} ${list(others)} can change it by ${show(low)} to ${show(high)}, so 0 is in reach.`, [c])
            if (yield* go(i + 1, '')) return true
            used[d] = false; delete digit[c]; sum = start; gone.push(way.pop())
            lead = `Nothing fits below ${c} = ${d}. Take it back. `
          }
          yield* flush()
          return false
        }
        const ok = yield* go(0, '')
        yield draw(ok ? 'end' : 'none', `${ok ? `${words.map((w) => valueOf(w, digit)).join(' + ').replace(/ \+ (\d+)$/, ' = $1')}.` : 'No digit fits, so there is no solution.'} ${some(given, 'digit')} tried, for a puzzle with ${show(ways(10, k))} rows.`, ok ? letters : [], ok ? 'good' : 'now')
        return ok ? words.map((w) => valueOf(w, digit)) : []
      },
      code: {
        python: `
def letter_sum(first, second, total):
    weight = {}
    for word, sign in (first, 1), (second, 1), (total, -1):
        for place, letter in enumerate(reversed(word)):
            weight[letter] = weight.get(letter, 0) + sign * 10 ** place   #@ weigh
    letters = sorted(weight, key=lambda letter: -abs(weight[letter]))   #@ sort
    heads = {first[0], second[0], total[0]}
    digit = {}

    def go(i, balance):
        rest = [9 * weight[letter] for letter in letters[i:]]
        most = balance + sum(w for w in rest if w > 0)
        least = balance + sum(w for w in rest if w < 0)
        if most < 0 or least > 0:                           #@ reach
            return False
        if i == len(letters):
            return True                                     #@ done
        letter = letters[i]
        for d in range(10):
            if d in digit.values() or (d == 0 and letter in heads):
                continue
            digit[letter] = d                               #@ give
            if go(i + 1, balance + d * weight[letter]):
                return True
            del digit[letter]                               #@ back
        return False

    if not go(0, 0):
        return []                                           #@ none
    return [int("".join(str(digit[c]) for c in word)) for word in (first, second, total)]   #@ end
`,
        js: `
function letterSum(first, second, total) {
  const words = [first, second, total], weight = {};
  words.forEach((word, i) => {
    let place = i < 2 ? 1 : -1;
    for (const letter of [...word].reverse()) {
      weight[letter] = (weight[letter] ?? 0) + place;       //@ weigh
      place *= 10;
    }
  });
  const heavy = (letter) => Math.abs(weight[letter]);
  const letters = Object.keys(weight).sort((a, b) => heavy(b) - heavy(a));   //@ sort
  const heads = first[0] + second[0] + total[0];
  const digit = {}, used = Array(10).fill(false);

  function go(i, balance) {
    let most = balance, least = balance;
    for (const letter of letters.slice(i)) {
      if (weight[letter] > 0) most += 9 * weight[letter];
      else least += 9 * weight[letter];
    }
    if (most < 0 || least > 0) return false;                //@ reach
    if (i === letters.length) return true;                  //@ done
    const letter = letters[i];
    for (let d = 0; d < 10; d++) {
      if (used[d] || (d === 0 && heads.includes(letter))) continue;
      digit[letter] = d;                                    //@ give
      used[d] = true;
      if (go(i + 1, balance + d * weight[letter])) return true;
      used[d] = false;                                      //@ back
    }
    return false;
  }

  if (!go(0, 0)) return [];                                 //@ none
  return words.map((word) => [...word].reduce((n, c) => n * 10 + digit[c], 0));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<Character, Integer> weight;
  static List<Character> letters;
  static String heads;
  static int[] digit;
  static boolean[] used;

  static int[] letterSum(String first, String second, String total) {
    String[] words = {first, second, total};
    weight = new HashMap<>();
    for (int i = 0; i < 3; i++) {
      int place = i < 2 ? 1 : -1;
      for (int x = words[i].length() - 1; x >= 0; x--) {
        weight.merge(words[i].charAt(x), place, Integer::sum);   //@ weigh
        place *= 10;
      }
    }
    letters = new ArrayList<>(weight.keySet());
    letters.sort(Comparator.comparingInt(c -> -Math.abs(weight.get(c))));   //@ sort
    heads = "" + first.charAt(0) + second.charAt(0) + total.charAt(0);
    digit = new int[128];
    used = new boolean[10];
    if (!go(0, 0)) return new int[0];                       //@ none
    int[] numbers = new int[3];
    for (int i = 0; i < 3; i++) {
      for (char c : words[i].toCharArray()) numbers[i] = numbers[i] * 10 + digit[c];
    }
    return numbers;                                         //@ end
  }

  static boolean go(int i, int balance) {
    int most = balance, least = balance;
    for (char letter : letters.subList(i, letters.size())) {
      int w = weight.get(letter);
      if (w > 0) most += 9 * w;
      else least += 9 * w;
    }
    if (most < 0 || least > 0) return false;                //@ reach
    if (i == letters.size()) return true;                   //@ done
    char letter = letters.get(i);
    for (int d = 0; d < 10; d++) {
      if (used[d] || (d == 0 && heads.indexOf(letter) >= 0)) continue;
      digit[letter] = d;                                    //@ give
      used[d] = true;
      if (go(i + 1, balance + d * weight.get(letter))) return true;
      used[d] = false;                                      //@ back
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

struct Puzzle {
  int weight[128] = {}, digit[128] = {};
  bool used[10] = {};
  string letters, heads;

  bool go(size_t i, int balance) {
    int most = balance, least = balance;
    for (size_t j = i; j < letters.size(); j++) {
      int w = weight[letters[j]];
      if (w > 0) most += 9 * w;
      else least += 9 * w;
    }
    if (most < 0 || least > 0) return false;                //@ reach
    if (i == letters.size()) return true;                   //@ done
    char letter = letters[i];
    for (int d = 0; d < 10; d++) {
      if (used[d] || (d == 0 && heads.find(letter) != string::npos)) continue;
      digit[letter] = d;                                    //@ give
      used[d] = true;
      if (go(i + 1, balance + d * weight[letter])) return true;
      used[d] = false;                                      //@ back
    }
    return false;
  }
};

vector<int> letterSum(string first, string second, string total) {
  Puzzle p;
  vector<string> words = {first, second, total};
  for (int i = 0; i < 3; i++) {
    int place = i < 2 ? 1 : -1;
    for (int x = words[i].size() - 1; x >= 0; x--) {
      p.weight[words[i][x]] += place;                       //@ weigh
      if (p.letters.find(words[i][x]) == string::npos) p.letters += words[i][x];
      place *= 10;
    }
    p.heads += words[i][0];
  }
  sort(p.letters.begin(), p.letters.end(), [&](char a, char b) {
    return abs(p.weight[a]) > abs(p.weight[b]);             //@ sort
  });
  if (!p.go(0, 0)) return {};                               //@ none
  vector<int> numbers(3);
  for (int i = 0; i < 3; i++) {
    for (char c : words[i]) numbers[i] = numbers[i] * 10 + p.digit[c];
  }
  return numbers;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives two letters the same digit',
      js: `
function letterSum(first, second, total) {
  const words = [first, second, total], letters = [...new Set(words.join(''))], digit = {};
  const weight = letters.map((c) => words.reduce((s, w, i) => s + [...w].reverse().reduce((t, x, p) => t + (x === c ? 10 ** p : 0), 0) * (i < 2 ? 1 : -1), 0));
  const go = (i, sum) => {
    if (i === letters.length) return sum === 0;
    for (let d = words.some((w) => w[0] === letters[i]) ? 1 : 0; d < 10; d++) { digit[letters[i]] = d; if (go(i + 1, sum + d * weight[i])) return true; }
    return false;
  };
  return go(0, 0) ? words.map((w) => [...w].reduce((n, c) => n * 10 + digit[c], 0)) : [];
}
`,
    },
    {
      name: 'Lets a number begin with 0',
      js: `
function letterSum(first, second, total) {
  const words = [first, second, total], letters = [...new Set(words.join(''))], digit = {}, used = [];
  const weight = letters.map((c) => words.reduce((s, w, i) => s + [...w].reverse().reduce((t, x, p) => t + (x === c ? 10 ** p : 0), 0) * (i < 2 ? 1 : -1), 0));
  const go = (i, sum) => {
    if (i === letters.length) return sum === 0;
    for (let d = 0; d < 10; d++) { if (used[d]) continue; digit[letters[i]] = d; used[d] = true; if (go(i + 1, sum + d * weight[i])) return true; used[d] = false; }
    return false;
  };
  return go(0, 0) ? words.map((w) => [...w].reduce((n, c) => n * 10 + digit[c], 0)) : [];
}
`,
    },
    {
      name: 'Forgets the carry',
      js: `
function letterSum(first, second, total) {
  const width = Math.max(first.length, second.length, total.length), rows = [first, second, total].map((w) => w.padStart(width, '.')), digit = { '.': 0 }, used = [];
  const go = (x, row, count) => {
    if (x < 0) return true;
    const c = rows[row][x], known = c in digit;
    for (let d = row < 2 ? 0 : count % 10; d <= (row < 2 ? 9 : count % 10); d++) {
      if (known ? digit[c] !== d : used[d] || (d === 0 && (first[0] + second[0] + total[0]).includes(c))) continue;
      if (!known) { digit[c] = d; used[d] = true; }
      if (row < 2 ? go(x, row + 1, count + d) : go(x - 1, 0, 0)) return true;
      if (!known) { delete digit[c]; used[d] = false; }
    }
    return false;
  };
  return go(width - 1, 0, 0) ? rows.map((w) => [...w].reduce((n, c) => n * 10 + digit[c], 0)) : [];
}
`,
    },
    {
      name: 'Does not free a digit when it is taken back',
      js: `
function letterSum(first, second, total) {
  const words = [first, second, total], letters = [...new Set(words.join(''))], digit = {}, used = [];
  const weight = letters.map((c) => words.reduce((s, w, i) => s + [...w].reverse().reduce((t, x, p) => t + (x === c ? 10 ** p : 0), 0) * (i < 2 ? 1 : -1), 0));
  const go = (i, sum) => {
    if (i === letters.length) return sum === 0;
    for (let d = words.some((w) => w[0] === letters[i]) ? 1 : 0; d < 10; d++) { if (used[d]) continue; digit[letters[i]] = d; used[d] = true; if (go(i + 1, sum + d * weight[i])) return true; }
    return false;
  };
  return go(0, 0) ? words.map((w) => [...w].reduce((n, c) => n * 10 + digit[c], 0)) : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Not checking whether a digit is free', text: 'Without this check TEN + TEN = FEE seems to have a solution: 100 + 100 = 200. But then E and N are both 0, and that is against the rules.', wrong: 'Gives two letters the same digit', shows: { first: 'TEN', second: 'TEN', total: 'FEE' } },
    { title: 'Overlooking the first letters', text: 'The first letter of each word must not be 0, also when the word has only two letters. It is easiest to leave the 0 out where the digit is given.', wrong: 'Lets a number begin with 0', shows: { first: 'ON', second: 'ON', total: 'EYE' } },
    { title: 'Losing the carry', text: 'Each column hands a 0 or a 1 on to the left. At the very front no 1 may be left over, or the result would need one more digit.', wrong: 'Forgets the carry', shows: { first: 'TWO', second: 'TWO', total: 'WOOD' } },
    { title: 'Taking back only half', text: 'A digit that is taken back has to be free again for the letters after it. If it stays marked, all digits are soon used up.', wrong: 'Does not free a digit when it is taken back', shows: { first: 'TWO', second: 'TWO', total: 'WOOD' } },
  ],
  questions: [
    { q: 'Can the carry be larger than 1?', a: 'Not with two numbers. The most a column can make is 9 + 9 + 1 = 19. With three numbers it can be 2, and with ten numbers even 9. The method with columns works for these too, with one more row for each number.' },
    { q: 'Why is the heaviest letter so often settled at once?', a: 'If the result is longer than both numbers, its first letter is a carry, so it can only be 1. On the scale one sees the same thing without thinking of carries: any other digit is so heavy that the rest cannot make up for it.' },
    { q: 'How do I find all solutions?', a: 'Do not stop at the first one. Note it, take the last digit back as after a mistake, and go on. A good puzzle has exactly one solution, and this is how its author checks that.' },
    { q: 'Does it work for more than ten letters?', a: 'Not with ordinary digits, since there are only ten. In a number system with 16 digits up to 16 letters are possible. The code stays the same, with 16 in place of 10.' },
  ],
  related: ['fill-a-number-puzzle', 'put-signs-between-digits', 'place-n-queens', 'numbers-that-add-up-to-a-target'],
}
