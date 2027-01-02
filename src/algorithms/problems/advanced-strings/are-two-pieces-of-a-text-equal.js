const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (text, a, length) => `“${text.slice(a, a + length)}”`
const yes = (same) => (same ? 'yes' : 'no')
const BASE = 31

// Small fingerprints for the drawing, with a prime under which no question of this input is answered wrongly
function smallPrints(text, questions) {
  for (const prime of [997, 991, 983, 977, 971, 967, 953, 947, 941, 937]) {
    const prints = [0], power = [1]
    for (const x of text) { prints.push((prints.at(-1) * BASE + x.charCodeAt(0) - 96) % prime); power.push((power.at(-1) * BASE) % prime) }
    const of = (a, length) => (prints[a + length] - ((prints[a] * power[length]) % prime) + prime) % prime
    if (questions.every(([a, b, n]) => (of(a, n) === of(b, n)) === (text.slice(a, a + n) === text.slice(b, b + n)))) return { prime, prints, power, of }
  }
}

export default {
  rank: 222,
  title: 'Are two pieces of a text equal, asked many times',
  known: ['prefix hashes', 'rolling hash'],
  also: ['substring equality queries', 'compare substrings in constant time', 'string hashing queries'],
  level: 'medium',
  tags: ['rolling hash', 'prefix sums', 'remainders'],
  topics: ['hash-tables'],
  about: 'For many pairs of places and a length say whether both pieces of the text are the same.',

  task: [
    'A researcher has one long text without spaces and points at two places again and again: are the next letters here the same as there?',
    'You get the `text` and a list of `questions`. Each question `[a, b, length]` asks whether the piece of `length` letters that starts at place `a` is equal to the one that starts at place `b`. Return `true` or `false` for each question, in the same order. The two pieces may overlap, and the text never changes.',
  ],
  call: {
    name: 'samePieces',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 200000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      questions: { type: 'int[][]', label: 'Questions', min: 0, max: 200000, least: 0, upTo: 100000, most: 5 },
    },
    gives: 'bool[]',
    valid({ text, questions }) {
      if (questions.some((q) => q.length !== 3)) return 'Questions: each needs two places and a length, such as [0, 6, 3].'
      if (questions.some((q) => q[2] < 1)) return 'Questions: a piece has at least one letter.'
      const far = questions.find(([a, b, length]) => Math.max(a, b) + length > text.length)
      if (far) return `Questions: a piece of [${far.join(', ')}] goes beyond the end of the text.`
    },
  },
  examples: [
    { in: { text: 'tomatotom', questions: [[0, 6, 3], [0, 4, 3], [0, 5, 2], [4, 6, 2]] }, out: [true, false, false, true], why: '“tom” is “tom”. “tom” is not “tot”. “to” is not “ot”, although the letters are the same. “to” is “to”.' },
    { in: { text: 'lalala', questions: [[0, 2, 4], [1, 3, 3], [0, 1, 2]] }, out: [true, true, false], why: 'The pieces from 0 and from 2 overlap, and both read “lala”.' },
    { in: { text: 'kiwi', questions: [[1, 3, 1], [0, 0, 4]] }, out: [true, true], why: 'Both single letters are an i. And a piece is always equal to itself.' },
  ],
  limits: [
    { is: '1 to 200,000 letters', so: 'One comparison letter by letter can take 200,000 steps.' },
    { is: '0 to 100,000 questions', so: 'With long pieces that adds up to 10 billion comparisons. The text is always the same, so prepare something.' },
  ],
  hints: [
    'If the questions were about sums of numbers, you could prepare the sums of all beginnings. What could take the place of a sum for letters, so that the order counts too?',
    'Read the letters as digits of a number. From the numbers for “tomato” and “tom”, how do you get that of “ato”?',
    'The numbers get far too long. Is it enough to compare their remainders? What does it mean if two remainders are equal, and what if they are not?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, answer: { type: 'row', label: 'answers', index: false } },
    *steps({ text, questions }) {
      const answer = ['yes', 'no', 'no', 'yes']
      const draw = (say, q, tone, done = q + 1) => ({ say, text: { cells: text, span: q >= 0 ? { a: [questions[q][0], questions[q][0] + questions[q][2] - 1], b: [questions[q][1], questions[q][1] + questions[q][2] - 1] } : {}, tone }, answer: { cells: answer.map((x, i) => (i < done ? x : '')), tone: q >= 0 && done > q ? { now: [q] } : {} } })
      yield draw('You get a text and four questions about it. Each one names two places and a length.', -1, {})
      yield draw('[0, 6, 3]: three letters from place 0 and three from place 6. Both are “tom”, so yes.', 0, { good: [0, 1, 2, 6, 7, 8] })
      yield draw('[0, 4, 3]: “tom” and “tot”. The last letters differ, so no.', 1, { good: [0, 1, 4, 5], bad: [2, 6] })
      yield draw('[0, 5, 2]: “to” and “ot” have the same letters, but not in the same order. So no.', 2, { bad: [0, 1, 5, 6] })
      yield draw('[4, 6, 2]: “to” and “to”, so yes. Asked for are the answers in the order of the questions.', 3, { good: [4, 5, 6, 7] })
    },
  },
  hidden: [
    { name: 'One letter, asked against itself', in: { text: 'k', questions: [[0, 0, 1]] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'No question', in: { text: 'melon', questions: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Only the last letter differs', in: { text: 'plumsplumb', questions: [[0, 5, 5], [0, 5, 4]] }, breaks: 'Code that covers only the front of a piece with a known length.', catches: ['Takes the third number for the place where the piece ends', 'Subtracts the beginning without moving it up', 'Covers only the front of a piece with a known length'] },
    { name: 'Only the first letter differs', in: { text: 'hatscats', questions: [[0, 4, 4], [1, 5, 3]] }, breaks: 'Code that takes the third number for the place where the piece ends.', catches: ['Takes the third number for the place where the piece ends', 'Subtracts the beginning without moving it up'] },
    { name: 'The same letters in another order', in: { text: 'listensilent', questions: [[0, 6, 6]] }, breaks: 'Code that compares only which letters occur, not their order.', catches: ['Compares only which letters occur, not their order'] },
    { name: 'All letters equal', in: { text: 'aaaaaaaa', questions: [[0, 1, 7], [0, 5, 3], [2, 3, 1]] }, breaks: 'Code that subtracts the beginning without moving it up.', catches: ['Takes the third number for the place where the piece ends', 'Subtracts the beginning without moving it up'] },
    { name: 'The second piece stands in front', in: { text: 'papaya', questions: [[2, 0, 2], [3, 1, 3], [5, 1, 1]] }, breaks: 'Code that takes the third number for the place where the piece ends, or that subtracts the beginning without moving it up.', catches: ['Takes the third number for the place where the piece ends', 'Subtracts the beginning without moving it up'] },
    { name: 'A difference in the middle', in: { text: 'abcdefgabcxefg', questions: [[0, 7, 7], [0, 7, 3], [4, 11, 3]] }, breaks: 'Code that takes the third number for the place where the piece ends, or that subtracts the beginning without moving it up.', catches: ['Takes the third number for the place where the piece ends', 'Subtracts the beginning without moving it up'] },
    { name: 'Random, size 200,000', size: 200000, make: 'random', breaks: 'Code that compares only which letters occur, not their order.', catches: ['Compares only which letters occur, not their order', 'Takes the third number for the place where the piece ends', 'Subtracts the beginning without moving it up', 'Covers only the front of a piece with a known length'], near: ['letter-by-letter: js, python, java'] },
    { name: 'Hardest, size 200,000', size: 200000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare letter by letter” runs out of time here.', catches: ['letter-by-letter', 'Takes the third number for the place where the piece ends', 'Subtracts the beginning without moving it up', 'Covers only the front of a piece with a known length'] },
  ],
  random(r, n = r.int(2, 9)) {
    const big = n > 9, period = r.int(1, big ? 40 : 4), piece = r.word(period, 'abc')
    const letters = [...piece.repeat(Math.ceil(n / period))].slice(0, n)
    for (let k = 0; k < (big ? n / 5000 + 3 : 1); k++) letters[r.int(0, n - 1)] = r.pick(['a', 'b', 'z'])
    const one = () => { const a = r.int(0, n - 1), b = r.chance(0.7) ? (a + period * r.int(1, 3)) % n : r.int(0, n - 1); return [a, b, r.int(1, n - Math.max(a, b))] }
    return { text: letters.join(''), questions: r.list(big ? Math.floor(n / 2) : r.int(1, 4), one) }
  },
  worst: (n) => ({ text: `${'a'.repeat(n - 1)}b`, questions: Array.from({ length: Math.floor(n / 2) }, (_, i) => [i % (n >> 2), (n >> 1) - (i % 2), n - (n >> 1)]) }),

  approaches: [
    {
      id: 'letter-by-letter',
      name: 'Compare letter by letter',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'With q questions: a piece can have up to n letters, and equal pieces are read to the end. The answers themselves are not counted as space.',
      idea: 'For each question put one finger on place a and one on place b. Compare the letters under them and move both on. At the first difference the answer is no. If `length` pairs are equal, it is yes.',
      right: 'Two pieces of the same length are equal exactly if they agree at every place, and that is what is checked. It needs no preparation and makes no error, so it can check the quicker ways.',
      use: 'For few questions or short pieces. In ordinary text most pieces differ within the first letters, and then this is hard to beat.',
      views: { text: { type: 'row', label: 'text' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ text, questions }) {
        const answer = questions.map(() => ''), out = []
        yield { at: 'begin', say: questions.length ? 'Wanted is a yes or a no for each question. Nothing is prepared, so read both pieces each time.' : 'There is no question, so the list of answers stays empty.', vars: {}, text: { cells: text }, answer: { cells: answer } }
        for (const [q, [a, b, length]] of questions.entries()) {
          let k = 0
          while (k < length && text[a + k] === text[b + k]) k++
          const same = k === length
          out.push(same)
          answer[q] = yes(same)
          yield { at: same ? ['compare', 'write'] : ['compare', 'differ', 'write'], say: `${quote(text, a, length)} from ${a} and ${quote(text, b, length)} from ${b}: ${same ? `${length === 1 ? 'the letter is' : `${length === 2 ? 'both' : `all ${length}`} letters are`} the same. Yes.` : `${k ? `${k} ${k === 1 ? 'pair is' : 'pairs are'} equal, then ` : ''}${text[a + k]} and ${text[b + k]} differ. No.`}`, vars: { a, b, length }, text: { cells: text, at: a === b ? { a } : { a, b }, span: { a: [a, a + length - 1], b: [b, b + length - 1] }, tone: { good: [...range(a, a + k), ...range(b, b + k)], bad: same ? [] : [a + k, b + k] } }, answer: { cells: answer, tone: { now: [q] } } }
        }
        yield { at: 'end', say: `${out.length === 1 ? 'The one question is' : 'All questions are'} answered.`.replace('All questions are answered.', out.length ? 'All questions are answered.' : 'Nothing is left to do.'), vars: {}, text: { cells: text, at: {}, span: {}, tone: {} }, answer: { cells: answer, tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
def same_pieces(text, questions):
    answer = []                                           #@ begin
    for a, b, length in questions:
        same = True
        for k in range(length):
            if text[a + k] != text[b + k]:                #@ compare
                same = False                              #@ differ
                break
        answer.append(same)                               #@ write
    return answer                                         #@ end
`,
        js: `
function samePieces(text, questions) {
  const answer = [];                                      //@ begin
  for (const [a, b, length] of questions) {
    let same = true;
    for (let k = 0; k < length; k++) {
      if (text[a + k] !== text[b + k]) {                  //@ compare
        same = false;                                     //@ differ
        break;
      }
    }
    answer.push(same);                                    //@ write
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static boolean[] samePieces(String text, int[][] questions) {
    boolean[] answer = new boolean[questions.length];     //@ begin
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1], length = questions[q][2];
      boolean same = true;
      for (int k = 0; k < length; k++) {
        if (text.charAt(a + k) != text.charAt(b + k)) {   //@ compare
          same = false;                                   //@ differ
          break;
        }
      }
      answer[q] = same;                                   //@ write
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<bool> samePieces(const string& text, const vector<vector<int>>& questions) {
  vector<bool> answer;                                    //@ begin
  for (const auto& question : questions) {
    int a = question[0], b = question[1], length = question[2];
    bool same = true;
    for (int k = 0; k < length; k++) {
      if (text[a + k] != text[b + k]) {                   //@ compare
        same = false;                                     //@ differ
        break;
      }
    }
    answer.push_back(same);                               //@ write
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'names-for-pieces',
      name: 'Give equal pieces the same name',
      time: 'O(n log n + q)', space: 'O(n log n)',
      cost: 'There are about log n lengths, and for each one every place gets a number with one look into a map. A question then takes two comparisons.',
      idea: [
        'Give every piece of length 1, 2, 4, 8 and so on a number as its name, so that equal pieces get the same number. For single letters the letter itself will do.',
        'A piece of length 4 consists of two halves of length 2, and those have names already. So its name depends on this pair only: a new pair gets the next free number, a known pair the number it had before.',
        'A question about 7 letters is answered with pieces of length 4: the one from the front and the one up to the end. They overlap, but together they cover all 7 letters.',
      ],
      right: 'Two pieces of double length are equal exactly if their first halves are equal and their second halves are too. So from right names for one length come right names for the next. For a question, the front piece and the end piece together contain every letter, so if both agree, all letters do. If one of them differs, there is a letter that differs.',
      use: 'When a wrong answer is not allowed at all and there is room for the table. The same names also serve to sort all endings of a text.',
      views: { names: { type: 'grid', label: 'name of the piece that starts here, by length' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ text, questions }) {
        const n = text.length, names = [], out = [], answer = questions.map(() => ''), sizes = []
        const name = (keys) => { const book = new Map(); return keys.map((key) => { if (!book.has(key)) book.set(key, book.size + 1); return book.get(key) }) }
        const grid = (tone = {}) => ({ rows: names.map((row) => [...row, ...Array(n - row.length).fill('')]), top: [...text], left: sizes, tone })
        names.push(name([...text]))
        sizes.push('1')
        yield { at: 'letters', say: 'Wanted is a number for each piece, the same for equal pieces only. Length 1 is easy: equal letters get equal numbers.', vars: {}, names: grid({ now: range(0, n).map((c) => [0, c]) }), answer: { cells: answer } }
        for (let size = 1; 2 * size <= n; size *= 2) {
          const last = names.at(-1), row = name(range(0, n - 2 * size + 1).map((i) => `${last[i]},${last[i + size]}`))
          names.push(row)
          sizes.push(String(2 * size))
          const level = names.length - 1, twice = row.findIndex((x, i) => row.indexOf(x) < i), first = row.indexOf(row[twice])
          yield { at: 'double', say: `Length ${2 * size}: the name comes from the two halves of length ${size}. ${twice < 0 ? `No two pieces are equal here, so all numbers differ.` : `${quote(text, first, 2 * size)} stands at ${first} and at ${twice}, both times the halves are ${last[first]} and ${last[first + size]}, so both get ${row[first]}.`}`, vars: { size }, names: grid({ now: range(0, row.length).map((c) => [level, c]), ...(twice < 0 ? {} : { good: [[level, first], [level, twice]], pair: [[level - 1, first], [level - 1, first + size], [level - 1, twice], [level - 1, twice + size]] }) }), answer: { cells: answer } }
        }
        for (const [q, [a, b, length]] of questions.entries()) {
          const level = Math.floor(Math.log2(length)), size = 2 ** level, rest = length - size, row = names[level]
          const front = row[a] === row[b], back = row[a + rest] === row[b + rest], same = front && back
          out.push(same)
          answer[q] = yes(same)
          const cell = (i) => [level, i]
          const say = rest
            ? `${quote(text, a, length)} and ${quote(text, b, length)}: pieces of ${size} cover them. In front the names are ${row[a]} and ${row[b]}, at the end ${row[a + rest]} and ${row[b + rest]}. ${same ? 'Both pairs agree: yes.' : 'Not both pairs agree: no.'}`
            : `${quote(text, a, length)} and ${quote(text, b, length)}: there is a row for length ${length}. The names are ${row[a]} and ${row[b]}, so ${yes(same)}.`
          yield { at: ['row', 'ask'], say, vars: { a, b, length }, names: grid({ good: [...(front ? [cell(a), cell(b)] : []), ...(back ? [cell(a + rest), cell(b + rest)] : [])], bad: [...(front ? [] : [cell(a), cell(b)]), ...(back ? [] : [cell(a + rest), cell(b + rest)])] }), answer: { cells: answer, tone: { now: [q] } } }
        }
        yield { at: 'end', say: 'Each question looked at two or four numbers, however long its pieces are.', vars: {}, names: grid(), answer: { cells: answer, tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
def same_pieces(text, questions):
    n, size = len(text), 1
    names = [[ord(letter) for letter in text]]            #@ letters
    while 2 * size <= n:
        last, row, book = names[-1], [], {}
        for i in range(n - 2 * size + 1):
            halves = (last[i], last[i + size])            #@ double
            row.append(book.setdefault(halves, len(book)))   #@ double
        names.append(row)
        size *= 2

    answer = []
    for a, b, length in questions:
        level = length.bit_length() - 1                   #@ row
        row, rest = names[level], length - 2 ** level     #@ row
        answer.append(row[a] == row[b] and row[a + rest] == row[b + rest])   #@ ask
    return answer                                         #@ end
`,
        js: `
function samePieces(text, questions) {
  const n = text.length;
  const names = [Array.from(text, (letter) => letter.charCodeAt(0))];   //@ letters
  for (let size = 1; 2 * size <= n; size *= 2) {
    const last = names[names.length - 1], row = [], book = new Map();
    for (let i = 0; i + 2 * size <= n; i++) {
      const halves = last[i] * 1000000 + last[i + size];  //@ double
      if (!book.has(halves)) book.set(halves, book.size);
      row.push(book.get(halves));                         //@ double
    }
    names.push(row);
  }

  return questions.map(([a, b, length]) => {              //@ end
    const level = 31 - Math.clz32(length);                //@ row
    const row = names[level], rest = length - 2 ** level; //@ row
    return row[a] === row[b] && row[a + rest] === row[b + rest];   //@ ask
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] samePieces(String text, int[][] questions) {
    int n = text.length();
    List<int[]> names = new ArrayList<>();
    names.add(text.chars().toArray());                    //@ letters
    for (int size = 1; 2 * size <= n; size *= 2) {
      int[] last = names.get(names.size() - 1), row = new int[n - 2 * size + 1];
      Map<Long, Integer> book = new HashMap<>();
      for (int i = 0; i < row.length; i++) {
        long halves = last[i] * 1000000L + last[i + size];   //@ double
        Integer known = book.putIfAbsent(halves, book.size());
        row[i] = known == null ? book.size() - 1 : known;   //@ double
      }
      names.add(row);
    }

    boolean[] answer = new boolean[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1], length = questions[q][2];
      int level = 31 - Integer.numberOfLeadingZeros(length);   //@ row
      int rest = length - (1 << level);                   //@ row
      int[] row = names.get(level);                       //@ row
      answer[q] = row[a] == row[b] && row[a + rest] == row[b + rest];   //@ ask
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<bool> samePieces(const string& text, const vector<vector<int>>& questions) {
  int n = text.size();
  vector<vector<int>> names = {vector<int>(text.begin(), text.end())};   //@ letters
  for (int size = 1; 2 * size <= n; size *= 2) {
    const vector<int>& last = names.back();
    vector<int> row;
    unordered_map<long long, int> book;
    for (int i = 0; i + 2 * size <= n; i++) {
      long long halves = last[i] * 1000000LL + last[i + size];   //@ double
      int next = book.size();
      row.push_back(book.emplace(halves, next).first->second);   //@ double
    }
    names.push_back(row);
  }

  vector<bool> answer;
  for (const auto& question : questions) {
    int a = question[0], b = question[1], length = question[2], level = 0;
    while (2 << level <= length) level++;                 //@ row
    int rest = length - (1 << level);                     //@ row
    const vector<int>& row = names[level];                //@ row
    answer.push_back(row[a] == row[b] && row[a + rest] == row[b + rest]);   //@ ask
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'prints-of-beginnings',
      name: 'Fingerprints of all beginnings',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'One walk over the text prepares the fingerprints and the powers. Each question takes two subtractions, two multiplications and one comparison, no matter how long the pieces are.',
      idea: [
        'Read letters as digits of a number in base 31, a = 1 to z = 26, and keep only the remainder by a large prime. This is the fingerprint of a text. Work it out for every beginning of the text: one letter more means times 31, plus the new digit. The drawing uses a small prime such as 997, so that the numbers stay short.',
        'The number of “tomato” is that of “tom”, moved up by three places, plus that of “ato”. So the fingerprint of a piece is that of the beginning up to its end, minus that of the beginning before it times 31 to the power of its length.',
        'Two pieces with different fingerprints are different. With equal ones they are taken for equal.',
      ],
      right: 'Equal pieces have the same number and so the same remainder: a no is always right. Different pieces have the same remainder only if the difference of their numbers is a multiple of the prime. With a prime near a billion that happens about once in a billion questions, if nobody has chosen the text to make it happen. So a yes is right with a probability near one, not for certain.',
      use: 'When there are many questions and a tiny risk is fine, or when a yes is checked once more letter by letter. For more safety compare two fingerprints with different primes.',
      views: { prints: { type: 'row', label: 'fingerprint of the first 0, 1, 2 … letters' }, cut: { type: 'grid', label: 'how a piece is cut out' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ text, questions }) {
        const n = text.length, { prime, prints, power, of } = smallPrints(text, questions), out = [], answer = questions.map(() => ''), cells = Array(n + 1).fill('')
        const line = (string, value) => [...string.padEnd(n)].map((x) => (x === ' ' ? '' : x)).concat(value)
        const cut = (rows, tone = {}) => ({ rows: [...rows, ...Array(3 - rows.length).fill(line('', ''))], left: ['text', 'minus', 'piece'], top: [...Array(n).fill(''), 'print'], tone })
        cells[0] = 0
        yield { at: 'begin', say: 'Wanted is one number for each piece, so that a question compares two numbers and no letters. Begin with the numbers of the beginnings.', vars: {}, prints: { cells, tone: { now: [0] } }, cut: cut([]), answer: { cells: answer } }
        for (let i = 0; i < n; i++) {
          cells[i + 1] = prints[i + 1]
          const digit = text.charCodeAt(i) - 96, full = prints[i] * BASE + digit
          if (i < 3 || i === n - 1) yield { at: 'build', say: i > 2 ? `The other letters go in the same way. The whole text has the fingerprint ${prints[n]}.` : `${quote(text, 0, i + 1)}: ${i ? `${prints[i]} moves up one place, times 31, and` : ''} ${text[i]} adds ${digit}. That makes ${full}${full < prime ? '' : `, and the remainder by ${prime} is ${prints[i + 1]}`}.`.replace(':  ', ': '), vars: {}, prints: { cells, tone: { good: [i + 1], pair: [i] } }, cut: cut([line(text.slice(0, i + 1), prints[i + 1])], { now: [[0, i]] }), answer: { cells: answer } }
        }
        for (const [q, [a, b, length]] of questions.entries()) {
          const one = of(a, length), two = of(b, length), same = one === two
          for (const start of a === b ? [a] : [a, b]) {
            const before = (prints[start] * power[length]) % prime, value = of(start, length), end = start + length
            const rows = [line(text.slice(0, end), prints[end]), line(text.slice(0, start) + (start ? '0'.repeat(length) : ''), start ? before : 0), line(' '.repeat(start) + text.slice(start, end), value)]
            yield { at: 'piece', say: start ? `${quote(text, start, length)}: from ${quote(text, 0, end)} take off ${quote(text, 0, start)}, moved up ${length === 1 ? 'one place' : `${length} places`}. ${prints[start]} becomes ${before}, and ${prints[end]} − ${before} ${prints[end] < before ? `+ ${prime} ` : ''}= ${value}.` : `${quote(text, 0, length)} is a beginning, nothing stands before it. Its fingerprint is ready: ${value}.`, vars: { start, length }, prints: { cells, tone: { pair: start ? [start, end] : [end] } }, cut: cut(rows, { gone: start ? [0, 1].flatMap((r) => range(0, start).map((c) => [r, c])) : [], good: [0, 2].flatMap((r) => range(start, end).map((c) => [r, c])), now: [[2, n]] }), answer: { cells: answer } }
          }
          out.push(same)
          answer[q] = yes(same)
          yield { at: 'ask', say: `${quote(text, a, length)} has ${one}, ${quote(text, b, length)} has ${two}. ${same ? 'Equal numbers: yes.' : 'Different numbers cannot come from equal pieces: no.'}`, vars: {}, prints: { cells, tone: {} }, cut: cut([line(' '.repeat(a) + text.slice(a, a + length), one), line(' '.repeat(b) + text.slice(b, b + length), two)], { [same ? 'good' : 'bad']: [[0, n], [1, n]] }), answer: { cells: answer, tone: { now: [q] } } }
        }
        yield { at: 'end', say: 'After the first walk no letter was read again, however long the pieces are.', vars: {}, prints: { cells, tone: {} }, cut: cut([]), answer: { cells: answer, tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
PRIME, BASE = 1000000007, 31


def same_pieces(text, questions):
    prints, power = [0], [1]                              #@ begin
    for letter in text:
        digit = ord(letter) - ord("a") + 1
        prints.append((prints[-1] * BASE + digit) % PRIME)   #@ build
        power.append(power[-1] * BASE % PRIME)

    def piece(start, length):
        before = prints[start] * power[length]            #@ piece
        return (prints[start + length] - before) % PRIME  #@ piece

    answer = []
    for a, b, length in questions:
        answer.append(piece(a, length) == piece(b, length))   #@ ask
    return answer                                         #@ end
`,
        js: `
const PRIME = 1000000007, BASE = 31;
// A product of two remainders has up to 60 bits. Two parts keep it exact.
const times = (a, b) => (((a * (b >>> 16)) % PRIME) * 65536 + a * (b & 65535)) % PRIME;

function samePieces(text, questions) {
  const prints = [0], power = [1];                        //@ begin
  for (let i = 0; i < text.length; i++) {
    const digit = text.charCodeAt(i) - 96;
    prints.push((prints[i] * BASE + digit) % PRIME);      //@ build
    power.push((power[i] * BASE) % PRIME);
  }

  function piece(start, length) {
    const before = times(prints[start], power[length]);   //@ piece
    return (prints[start + length] - before + PRIME) % PRIME;   //@ piece
  }

  const answer = [];
  for (const [a, b, length] of questions) {
    answer.push(piece(a, length) === piece(b, length));   //@ ask
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static final long PRIME = 1000000007, BASE = 31;

  static long piece(long[] prints, long[] power, int start, int length) {
    long before = prints[start] * power[length] % PRIME;  //@ piece
    return (prints[start + length] - before + PRIME) % PRIME;   //@ piece
  }

  static boolean[] samePieces(String text, int[][] questions) {
    int n = text.length();
    long[] prints = new long[n + 1], power = new long[n + 1];
    power[0] = 1;                                         //@ begin
    for (int i = 0; i < n; i++) {
      int digit = text.charAt(i) - 'a' + 1;
      prints[i + 1] = (prints[i] * BASE + digit) % PRIME; //@ build
      power[i + 1] = power[i] * BASE % PRIME;
    }

    boolean[] answer = new boolean[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1], length = questions[q][2];
      answer[q] = piece(prints, power, a, length) == piece(prints, power, b, length);   //@ ask
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const long long PRIME = 1000000007, BASE = 31;

vector<bool> samePieces(const string& text, const vector<vector<int>>& questions) {
  vector<long long> prints = {0}, power = {1};            //@ begin
  for (char letter : text) {
    int digit = letter - 'a' + 1;
    prints.push_back((prints.back() * BASE + digit) % PRIME);   //@ build
    power.push_back(power.back() * BASE % PRIME);
  }

  auto piece = [&](int start, int length) {
    long long before = prints[start] * power[length] % PRIME;   //@ piece
    return (prints[start + length] - before + PRIME) % PRIME;   //@ piece
  };

  vector<bool> answer;
  for (const auto& question : questions) {
    int a = question[0], b = question[1], length = question[2];
    answer.push_back(piece(a, length) == piece(b, length));   //@ ask
  }
  return answer;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only which letters occur, not their order',
      js: `
function samePieces(text, questions) {
  const sums = [0];
  for (const x of text) sums.push(sums[sums.length - 1] + (x.charCodeAt(0) - 96) ** 5);
  return questions.map(([a, b, length]) => sums[a + length] - sums[a] === sums[b + length] - sums[b]);
}
`,
    },
    {
      name: 'Takes the third number for the place where the piece ends',
      js: `
function samePieces(text, questions) {
  return questions.map(([a, b, end]) => text.slice(a, end) === text.slice(b, end));
}
`,
    },
    {
      name: 'Subtracts the beginning without moving it up',
      js: `
function samePieces(text, questions) {
  const PRIME = 1000000007, prints = [0];
  for (const x of text) prints.push((prints[prints.length - 1] * 31 + x.charCodeAt(0) - 96) % PRIME);
  const piece = (a, length) => (prints[a + length] - prints[a] + PRIME) % PRIME;
  return questions.map(([a, b, length]) => piece(a, length) === piece(b, length));
}
`,
    },
    {
      name: 'Covers only the front of a piece with a known length',
      js: `
function samePieces(text, questions) {
  return questions.map(([a, b, length]) => {
    let size = 1;
    while (2 * size <= length) size *= 2;
    return text.slice(a, a + size) === text.slice(b, b + size);
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up letters instead of digits', text: 'With sums of all beginnings the order gets lost: “to” and “ot” have the same sum. The place has to count, and that is why each letter more multiplies everything before it by the base.', wrong: 'Compares only which letters occur, not their order', shows: { text: 'toot', questions: [[0, 2, 2]] } },
    { title: 'Mixing up length and end', text: 'The third number says how many letters a piece has. It ends before place a + length. If it is read as the end, the piece from 6 with 3 letters becomes empty.', wrong: 'Takes the third number for the place where the piece ends', shows: { text: 'tomatotom', questions: [[0, 6, 3]] } },
    { title: 'Forgetting the power', text: 'In the fingerprint of the longer beginning, the letters before the piece stand `length` places higher than in their own. So multiply their fingerprint by that power of the base before you subtract.', wrong: 'Subtracts the beginning without moving it up', shows: { text: 'tomatotom', questions: [[0, 6, 3]] } },
    { title: 'Leaving the end uncovered', text: 'With names for lengths 1, 2, 4, 8, a piece of 3 letters needs two of them: one from its start and one up to its end. The first alone says nothing about the last letter.', wrong: 'Covers only the front of a piece with a known length', shows: { text: 'tomatotom', questions: [[0, 4, 3]] } },
    { title: 'A negative remainder', text: 'The subtraction can go below zero. In Python the remainder is positive all the same, in JavaScript, Java and C++ it is not. Then equal pieces look different. Add the prime once before taking the remainder.' },
  ],
  questions: [
    { q: 'How sure is an answer with fingerprints?', a: 'A no is certain. For a yes the risk is about one to a billion for each question, if the text was not made to trick you. With two different primes, or one near 2 to the power of 61, it becomes so small that a broken memory chip is more likely.' },
    { q: 'What if somebody builds a text on purpose to get a wrong yes?', a: 'With a fixed base and prime that is possible. Draw the base by chance when the program starts. Then nobody can know beforehand which texts collide.' },
    { q: 'What if the text changes between the questions?', a: 'One changed letter changes the fingerprints of all longer beginnings. Then keep the fingerprints of blocks in a segment tree: a change and a question both take about log n steps.' },
    { q: 'Can I also find out how far two pieces agree?', a: 'Yes, by halving: if the first 8 letters are equal, try 12, otherwise 4. That takes about log n questions of this kind, and the letter behind the common part tells which piece comes first in a dictionary.' },
    { q: 'Why not store all pieces in a map?', a: 'A text of 200,000 letters has about 20 billion pieces. The table with names keeps only those with a length of 1, 2, 4, 8 and so on, and two of them cover any other.' },
  ],
  related: ['fingerprint-of-a-text', 'sum-of-a-range-many-questions', 'find-a-word-in-a-text'],
}
