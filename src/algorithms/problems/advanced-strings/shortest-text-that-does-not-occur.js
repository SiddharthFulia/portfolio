const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

// The text number 0, 1, 2 … among all texts of this length, in dictionary order
function spell(number, size, kinds) {
  let piece = ''
  for (let k = 0; k < size; k++) { piece = LETTERS[number % kinds] + piece; number = Math.floor(number / kinds) }
  return piece
}
const shelf = (size, kinds) => range(0, kinds ** size).map((x) => spell(x, size, kinds))
// One row of boxes for each length, twice (or three times) as many as in the row above
const picture = (size, kinds, taken, tone = {}) => ({
  rows: range(1, size + 1).map((k) => shelf(k, kinds)), left: range(1, size + 1).map(String), top: range(0, kinds ** size).map(String),
  tone: { ...tone, kept: range(1, size + 1).flatMap((k) => shelf(k, kinds).flatMap((x, c) => (taken.has(x) ? [[k - 1, c]] : []))) },
})
const boxOf = (piece, kinds) => [piece.length - 1, [...piece].reduce((v, x) => v * kinds + LETTERS.indexOf(x), 0)]
const lettersOf = (n) => (n === 1 ? '1 letter' : `${n} letters`)

// A row of a and b in which every text of the largest possible length stands
function fullRow(n) {
  let size = 1
  while (2 ** (size + 1) + size <= n) size++
  const word = Array(size + 1).fill(0), out = []
  const walk = (t, p) => {
    if (t > size) { if (size % p === 0) for (let k = 1; k <= p; k++) out.push(word[k]); return }
    word[t] = word[t - p]
    walk(t + 1, p)
    if (!word[t - p]) { word[t] = 1; walk(t + 1, t) }
  }
  walk(1, 1)
  return range(0, n).map((i) => 'ab'[out[i % out.length]]).join('')
}

export default {
  rank: 762,
  title: 'Shortest text that does not occur',
  known: ['pigeonhole principle'],
  also: ['shortest absent word', 'minimal absent string', 'shortest non-occurring substring', 'de bruijn sequence'],
  level: 'medium',
  tags: ['counting', 'string matching', 'remainders'],
  topics: ['hash-tables', 'tries'],
  about: 'Find the shortest row of letters that stands nowhere in a long text, the first one in dictionary order.',

  task: [
    'Two friends live on two hills and write to each other with a lamp that can flash in a few colours. They note each colour as a letter: `a`, `b` and so on. Now they need an alarm sign. It must never have come up in their log, not even by chance in the middle of something else. And it should be as short as possible.',
    'You get the log as `text`, and `kinds`, the number of colours: the lamp can send the first `kinds` letters of the alphabet. Return the shortest text of these letters that stands nowhere in the log as a run of neighbouring letters. If several are equally short, return the first one in dictionary order.',
  ],
  call: {
    name: 'shortestMissing',
    takes: {
      text: { type: 'string', label: 'Log', least: 1, upTo: 50000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      kinds: { type: 'int', label: 'Kinds of letters', min: 2, max: 26, most: 3 },
    },
    gives: 'string',
    valid({ text, kinds }) {
      const far = [...text].find((x) => LETTERS.indexOf(x) >= kinds)
      return far && `Log: ${kinds} kinds of letters go from a to ${LETTERS[kinds - 1]}, so there can be no ${far}.`
    },
  },
  examples: [
    { in: { text: 'abaaabbba', kinds: 2 }, out: 'bab', why: 'Both letters came up, and so did aa, ab, ba and bb. Of the texts with three letters only bab is nowhere in the log.' },
    { in: { text: 'abba', kinds: 3 }, out: 'c', why: 'The lamp can send c as well, and it never did.' },
    { in: { text: 'babbaaab', kinds: 2 }, out: 'aba', why: 'Of the texts with three letters aba and bbb are missing. aba comes first in the dictionary.' },
    { in: { text: 'aaaa', kinds: 2 }, out: 'b', why: 'ab and aaaaa are missing too, but b is shorter.' },
  ],
  limits: [
    { is: '1 to 50,000 letters', so: 'There are 65,536 texts of 16 letters a and b, more than places in the log. So 16 letters are always enough.' },
    { is: '2 to 26 kinds of letters', so: 'The more kinds there are, the shorter the answer: with 26 of them four letters are always enough.' },
  ],
  hints: [
    'How many different texts of one, two, three and four letters are there, if the lamp has two colours?',
    'At how many places of a log with 9 letters can a piece of three letters begin? Compare this number with the last one.',
    'You could look for every text of a certain length in the log. Or you walk over the log once and note what is there. What tells you then that something is missing?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the log' }, sign: { type: 'row', label: 'an idea for the sign', index: false } },
    *steps({ text }) {
      const draw = (say, sign, tone, look) => ({ say, text: { cells: text, tone }, sign: { cells: sign, tone: look ? { [look]: range(0, sign.length) } : {} } })
      yield draw('The log of two friends. Their lamp has two colours, a and b. They want an alarm sign that never came up in it.', '', {})
      yield draw('“ba” will not do. It came up at place 1 and at the very end.', 'ba', { bad: [1, 2, 7, 8] }, 'bad')
      yield draw('“aaaa” never came up. But there is something shorter.', 'aaaa', {}, 'bad')
      yield draw('“bab” never came up either, and all texts with one or two letters did. So it is as short as it gets.', 'bab', {}, 'good')
      yield draw('Return “bab”. If several of this length were free, the first one in the dictionary would count.', 'bab', {}, 'good')
    },
  },
  hidden: [
    { name: 'A log of one letter', in: { text: 'a', kinds: 2 }, breaks: 'Code that builds texts only from letters that stand in the log.', catches: ['Builds texts only from letters that stand in the log', 'Takes the first missing text of the dictionary, not the shortest'] },
    { name: 'The first letter never came', in: { text: 'bbb', kinds: 2 }, breaks: 'Code that goes at once to the length where the count proves a gap.', catches: ['Builds texts only from letters that stand in the log', 'Goes at once to the length where the count proves a gap'] },
    { name: 'The last piece fills the last box', in: { text: 'aabba', kinds: 2 }, breaks: 'Code that cuts the log into blocks instead of beginning at every place.', catches: ['Cuts the log into blocks instead of beginning at every place'] },
    { name: 'The first piece stands there only once', in: { text: 'baabb', kinds: 2 }, breaks: 'Code that cuts the log into blocks instead of beginning at every place.', catches: ['Cuts the log into blocks instead of beginning at every place'] },
    { name: 'All texts of three letters', in: { text: 'aaababbbaa', kinds: 2 }, breaks: 'Code that cuts the log into blocks instead of beginning at every place.', catches: ['Cuts the log into blocks instead of beginning at every place'] },
    { name: 'Only the last text is missing', in: { text: 'aaababbaa', kinds: 2 }, breaks: 'Code that takes the first missing text of the dictionary, not the shortest.', catches: ['Takes the first missing text of the dictionary, not the shortest', 'Cuts the log into blocks instead of beginning at every place'] },
    { name: 'Seven of nine pairs', in: { text: 'abcacbaab', kinds: 3 }, breaks: 'Code that takes the first missing text of the dictionary, not the shortest.', catches: ['Takes the first missing text of the dictionary, not the shortest', 'Cuts the log into blocks instead of beginning at every place'] },
    { name: 'All pairs of three letters', in: { text: 'aabacbbcca', kinds: 3 }, breaks: 'Code that cuts the log into blocks instead of beginning at every place.', catches: ['Cuts the log into blocks instead of beginning at every place'] },
    { name: 'Only z is missing', in: { text: 'thequickbrownfoxjumpsoverthelayydog', kinds: 26 }, breaks: 'Code that builds texts only from letters that stand in the log, or that goes at once to the length where the count proves a gap.', catches: ['Builds texts only from letters that stand in the log', 'Takes the first missing text of the dictionary, not the shortest', 'Goes at once to the length where the count proves a gap'] },
    { name: 'All 26 letters', in: { text: 'zyxwvutsrqponmlkjihgfedcba', kinds: 26 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that goes at once to the length where the count proves a gap.', catches: ['Takes the first missing text of the dictionary, not the shortest', 'Goes at once to the length where the count proves a gap', 'Cuts the log into blocks instead of beginning at every place'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Look for one text after the other” runs out of time here in some languages.', catches: ['text-by-text: cpp', 'Cuts the log into blocks instead of beginning at every place'], near: ['text-by-text: js, python'] },
  ],
  random(r, n = r.int(1, 9)) {
    const kinds = n > 9 ? r.pick([2, 3, 4, 26]) : r.pick([2, 2, 3])
    return { text: r.word(n, LETTERS.slice(0, kinds)), kinds }
  },
  worst: (n) => ({ text: fullRow(n), kinds: 2 }),

  approaches: [
    {
      id: 'text-by-text',
      name: 'Look for one text after the other',
      time: 'O(n² log n)', space: 'O(log n)',
      cost: 'Every text that is found takes up a place of its own in the log, so at most about 3n texts are tried. Each search goes over up to n places and compares up to log n letters there.',
      idea: 'Go through all texts, first those with one letter, then those with two and so on, each length in dictionary order. Look for each one in the log. The first one that is not there is the answer.',
      right: 'All shorter texts were tried before, and all those of the same length that stand further to the front in the dictionary. Every one of them was found in the log. So nothing better can be missing.',
      use: 'For a short log or many kinds of letters, where a gap comes early. In 50,000 letters all 65,534 texts of 1 to 15 letters a and b can be there. Then each of them costs a walk over the log before the gap is reached.',
      views: { text: { type: 'row', label: 'the log' }, boxes: { type: 'grid', label: 'texts by length, violet: in the log' } },
      *steps({ text, kinds }) {
        const taken = new Set(), draw = (at, say, size, place, tone, vars = {}) => ({ at, say, vars: { size, ...vars }, text: { cells: text, tone: place < 0 ? {} : { now: range(place, place + size) } }, boxes: picture(size, kinds, taken, tone) })
        yield draw('begin', `Wanted is the shortest text that is not in the log. Begin with the ${kinds} texts of one letter.`, 1, -1, {})
        for (let size = 1; ; size++) {
          if (size > 1) yield draw('longer', `${kinds ** (size - 1) === 2 ? 'Both' : `All ${kinds ** (size - 1)}`} texts with ${lettersOf(size - 1)} are in the log. With ${size} letters there are ${kinds ** size} texts.`, size, -1, {})
          for (const piece of shelf(size, kinds)) {
            const place = text.indexOf(piece), box = boxOf(piece, kinds)
            if (place < 0) {
              yield draw(['search', 'end'], `${quote(piece)} is nowhere in the log. All that come before it are there, so this is the answer.`, size, -1, { good: [box] }, { piece })
              return piece
            }
            yield draw('search', `${quote(piece)}: found at place ${place}.`, size, place, { now: [box] }, { piece })
            taken.add(piece)
          }
        }
      },
      code: {
        python: `
LETTERS = "abcdefghijklmnopqrstuvwxyz"


def spell(number, size, kinds):
    piece = ""
    for _ in range(size):
        piece = LETTERS[number % kinds] + piece
        number //= kinds
    return piece


def shortest_missing(text, kinds):
    size = 1                                              #@ begin
    while True:
        for number in range(kinds ** size):
            piece = spell(number, size, kinds)
            if piece not in text:                         #@ search
                return piece                              #@ end
        size += 1                                         #@ longer
`,
        js: `
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

function spell(number, size, kinds) {
  let piece = '';
  for (let k = 0; k < size; k++) {
    piece = LETTERS[number % kinds] + piece;
    number = Math.floor(number / kinds);
  }
  return piece;
}

function shortestMissing(text, kinds) {
  let size = 1;                                           //@ begin
  while (true) {
    for (let number = 0; number < kinds ** size; number++) {
      const piece = spell(number, size, kinds);
      if (!text.includes(piece)) {                        //@ search
        return piece;                                     //@ end
      }
    }
    size++;                                               //@ longer
  }
}
`,
        java: `
class Solution {
  static String spell(int number, int size, int kinds) {
    char[] piece = new char[size];
    for (int k = size - 1; k >= 0; k--) {
      piece[k] = (char) ('a' + number % kinds);
      number /= kinds;
    }
    return new String(piece);
  }

  static String shortestMissing(String text, int kinds) {
    int size = 1, count = kinds;                          //@ begin
    while (true) {
      for (int number = 0; number < count; number++) {
        String piece = spell(number, size, kinds);
        if (!text.contains(piece)) {                      //@ search
          return piece;                                   //@ end
        }
      }
      size++;                                             //@ longer
      count *= kinds;
    }
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string spell(int number, int size, int kinds) {
  string piece(size, 'a');
  for (int k = size - 1; k >= 0; k--) {
    piece[k] += number % kinds;
    number /= kinds;
  }
  return piece;
}

string shortestMissing(const string& text, int kinds) {
  int size = 1, count = kinds;                            //@ begin
  while (true) {
    for (int number = 0; number < count; number++) {
      string piece = spell(number, size, kinds);
      if (text.find(piece) == string::npos) {             //@ search
        return piece;                                     //@ end
      }
    }
    size++;                                               //@ longer
    count *= kinds;
  }
}
`,
      },
    },
    {
      id: 'more-boxes-than-places',
      name: 'Drop the pieces into boxes and find the gap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The boxes at least double with each length, so after about log n lengths there are more boxes than places. Each length takes one walk over the log and one over the boxes. The space is for a fixed number of kinds.',
      idea: [
        'Turn the question round and ask the log which pieces it has. One walk gives all pieces of a length. Think of a shelf with a box for every text of this length. Each piece falls into its box, and a box that stays empty is what we want.',
        'Count before you search. In a log of 9 letters a piece of 3 can begin at 7 places. But there are 8 texts of 3 letters a and b. Seven pieces cannot fill eight boxes, so **one box stays empty**, whatever the log looks like. With each length the boxes double, so this comes soon.',
        'The boxes have numbers in dictionary order. Count a as 0 and b as 1, then “aba” is 0 · 4 + 1 · 2 + 0 = 2. For the next piece every letter moves one place to the front and counts twice as much. Then add the new one: 2 · 2 + 0 = 4 is “baa”. Once more: 4 · 2 + 0 = 8. The b in front counts 8 now, exactly the number of boxes. So the remainder by 8 leaves it out: “aaa” lies in box 0.',
      ],
      right: 'A length is left behind only when all its boxes were filled, so each text of this length came up. The first length with a gap is therefore the shortest one possible. The boxes stand in dictionary order, so the first empty one is the right one. And a gap must come: n letters hold at most n pieces of one length, and at some length there are more texts than that.',
      use: 'For every log. The answer stays short: at most 16 letters if the log has 50,000 letters a and b, 17 if it has twice as many, and 30 for a billion.',
      views: { text: { type: 'row', label: 'the log' }, boxes: { type: 'grid', label: 'a box for each text, violet: filled' } },
      *steps({ text, kinds }) {
        const n = text.length, taken = new Set()
        const draw = (at, say, size, tone, look = {}, vars = {}) => ({ at, say, vars: { size, places: n - size + 1, boxes: kinds ** size, ...vars }, text: { cells: text, tone }, boxes: picture(size, kinds, taken, look) })
        for (let size = 1; ; size++) {
          const places = n - size + 1, boxes = kinds ** size, pieces = range(0, places).map((i) => text.slice(i, i + size)), full = new Set(pieces).size === boxes
          const room = `${places} ${places === 1 ? 'place, 0' : `places, 0 to ${places - 1}`}`, from = size > 1 ? `${Array(size).fill(kinds).join(' · ')} = ` : ''
          const say = size === 1 ? `Wanted is a text that is not in the log. With one letter there are ${boxes} boxes, and the log has ${places === 1 ? '1 place' : `${places} places`}.` : `With ${size} letters there are ${from}${boxes} boxes, ${boxes > places ? 'but a piece can begin at only' : 'and a piece can begin at'} ${room}.`
          yield draw(size === 1 ? 'begin' : 'longer', `${say} ${boxes > places ? 'So one box stays empty. That is certain before looking.' : 'So all of them could be filled.'}`, size, {})
          if (full) {
            pieces.forEach((x) => taken.add(x))
            yield draw(['collect', 'gap'], `Walk over the log once. ${boxes === 2 ? 'Both boxes are' : `All ${boxes} boxes are`} filled, so every text with ${lettersOf(size)} came up. Go on.`, size, {})
            continue
          }
          const before = taken.size
          for (const [i, x] of pieces.entries()) {
            const again = taken.has(x), box = boxOf(x, kinds), digits = [...x].map((c) => LETTERS.indexOf(c)), last = i ? boxOf(pieces[i - 1], kinds)[1] : 0, sum = last * kinds + digits.at(-1)
            const why = size === 1 ? `${quote(x)} counts ${box[1]}`
              : i ? `${i === 1 ? `every letter counts ${kinds === 2 ? 'twice' : `${kinds} times`} as much now, then add the new ${x.at(-1)}. ` : ''}${last} · ${kinds} + ${digits.at(-1)} = ${sum}${sum === box[1] ? '' : i === 1 ? `, remainder by ${boxes}: ${box[1]}` : `. The ${pieces[i - 1][0]} in front counts ${sum - box[1]} now, and the remainder by ${boxes} leaves it out: ${box[1]}`}. So ${quote(x)}`
                : `with a = 0, b = 1${kinds > 2 ? ' and so on' : ''}, ${quote(x)} is ${digits.map((d, k) => (k < size - 1 ? `${d} · ${kinds ** (size - 1 - k)}` : d)).join(' + ')} = ${box[1]}. It`
            yield draw(['slide', 'collect'], `Place ${i}: ${why} ${size === 1 ? 'and ' : ''}${again ? `belongs to box ${box[1]}, which is filled already.` : `falls into box ${box[1]}. ${taken.size - before + 1} of ${boxes} ${taken.size === before ? 'is' : 'are'} filled.`}`, size, { now: range(i, i + size) }, { now: [box] }, { number: box[1] })
            taken.add(x)
          }
          const gap = shelf(size, kinds).findIndex((x) => !taken.has(x)), answer = spell(gap, size, kinds)
          yield draw(['gap', 'end'], `${gap ? `From the left, box ${gap} is the first empty one.` : 'The very first box is empty.'} ${size > 1 && gap ? `${gap} = ${[...answer].map((c, k) => (k < size - 1 ? `${LETTERS.indexOf(c)} · ${kinds ** (size - 1 - k)}` : LETTERS.indexOf(c))).join(' + ')}, read as letters: ${[...answer].join(', ')}.` : `It is the box of ${quote(answer)}.`} Nothing shorter is missing, so ${size > 1 && gap ? `${quote(answer)} is` : 'that is'} the answer.`, size, {}, { good: [boxOf(answer, kinds)] }, { gap })
          return answer
        }
      },
      code: {
        python: `
LETTERS = "abcdefghijklmnopqrstuvwxyz"


# The letters of a box: 5 = 1 * 4 + 0 * 2 + 1 is b, a, b
def spell(number, size, kinds):
    piece = ""
    for _ in range(size):
        piece = LETTERS[number % kinds] + piece
        number //= kinds
    return piece


def shortest_missing(text, kinds):
    size, boxes = 1, kinds                                #@ begin
    while True:
        filled, number = [False] * boxes, 0
        for i, letter in enumerate(text):
            number = (number * kinds + ord(letter) - 97) % boxes   #@ slide
            if i >= size - 1:
                filled[number] = True                     #@ collect
        if False in filled:                               #@ gap
            return spell(filled.index(False), size, kinds)   #@ end
        size += 1                                         #@ longer
        boxes *= kinds
`,
        js: `
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// The letters of a box: 5 = 1 * 4 + 0 * 2 + 1 is b, a, b
function spell(number, size, kinds) {
  let piece = '';
  for (let k = 0; k < size; k++) {
    piece = LETTERS[number % kinds] + piece;
    number = Math.floor(number / kinds);
  }
  return piece;
}

function shortestMissing(text, kinds) {
  let size = 1, boxes = kinds;                            //@ begin
  while (true) {
    const filled = new Array(boxes).fill(false);
    let number = 0;
    for (let i = 0; i < text.length; i++) {
      number = (number * kinds + text.charCodeAt(i) - 97) % boxes;   //@ slide
      if (i >= size - 1) {
        filled[number] = true;                            //@ collect
      }
    }
    const gap = filled.indexOf(false);
    if (gap >= 0) {                                       //@ gap
      return spell(gap, size, kinds);                     //@ end
    }
    size++;                                               //@ longer
    boxes *= kinds;
  }
}
`,
        java: `
class Solution {
  // The letters of a box: 5 = 1 * 4 + 0 * 2 + 1 is b, a, b
  static String spell(int number, int size, int kinds) {
    char[] piece = new char[size];
    for (int k = size - 1; k >= 0; k--) {
      piece[k] = (char) ('a' + number % kinds);
      number /= kinds;
    }
    return new String(piece);
  }

  static String shortestMissing(String text, int kinds) {
    int size = 1, boxes = kinds;                          //@ begin
    while (true) {
      boolean[] filled = new boolean[boxes];
      int number = 0;
      for (int i = 0; i < text.length(); i++) {
        number = (number * kinds + text.charAt(i) - 'a') % boxes;   //@ slide
        if (i >= size - 1) {
          filled[number] = true;                          //@ collect
        }
      }
      int gap = 0;
      while (gap < boxes && filled[gap]) gap++;
      if (gap < boxes) {                                  //@ gap
        return spell(gap, size, kinds);                   //@ end
      }
      size++;                                             //@ longer
      boxes *= kinds;
    }
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

// The letters of a box: 5 = 1 * 4 + 0 * 2 + 1 is b, a, b
string spell(int number, int size, int kinds) {
  string piece(size, 'a');
  for (int k = size - 1; k >= 0; k--) {
    piece[k] += number % kinds;
    number /= kinds;
  }
  return piece;
}

string shortestMissing(const string& text, int kinds) {
  int size = 1, boxes = kinds;                            //@ begin
  while (true) {
    vector<bool> filled(boxes, false);
    int number = 0;
    for (int i = 0; i < (int)text.size(); i++) {
      number = (number * kinds + text[i] - 'a') % boxes;  //@ slide
      if (i >= size - 1) {
        filled[number] = true;                            //@ collect
      }
    }
    int gap = 0;
    while (gap < boxes && filled[gap]) gap++;
    if (gap < boxes) {                                    //@ gap
      return spell(gap, size, kinds);                     //@ end
    }
    size++;                                               //@ longer
    boxes *= kinds;
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Builds texts only from letters that stand in the log',
      js: `
function shortestMissing(text, kinds) {
  const letters = [...new Set(text)].sort();
  let row = [''];
  while (true) {
    row = row.flatMap((x) => letters.map((letter) => x + letter));
    const free = row.find((x) => !text.includes(x));
    if (free) return free;
  }
}
`,
    },
    {
      name: 'Takes the first missing text of the dictionary, not the shortest',
      js: `
function shortestMissing(text, kinds) {
  let piece = 'a';
  while (text.includes(piece)) piece += 'a';
  return piece;
}
`,
    },
    {
      name: 'Goes at once to the length where the count proves a gap',
      js: `
function shortestMissing(text, kinds) {
  let size = 1;
  while (kinds ** size <= text.length - size + 1) size++;
  for (let number = 0; ; number++) {
    let piece = '', rest = number;
    for (let k = 0; k < size; k++) { piece = String.fromCharCode(97 + (rest % kinds)) + piece; rest = Math.floor(rest / kinds); }
    if (!text.includes(piece)) return piece;
  }
}
`,
    },
    {
      name: 'Cuts the log into blocks instead of beginning at every place',
      js: `
function shortestMissing(text, kinds) {
  for (let size = 1, row = ['']; ; size++) {
    const seen = new Set();
    for (let i = 0; i + size <= text.length; i += size) seen.add(text.slice(i, i + size));
    row = row.flatMap((x) => Array.from({ length: kinds }, (_, k) => x + String.fromCharCode(97 + k)));
    const free = row.find((x) => !seen.has(x));
    if (free) return free;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting a letter that never came up', text: 'The lamp can send c, but in the log there is none. Then c itself is the answer. So take the letters from `kinds`, not from the text.', wrong: 'Builds texts only from letters that stand in the log', shows: { text: 'abba', kinds: 3 } },
    { title: 'Sorting by the dictionary first', text: 'In a dictionary “aaaa” stands before “bab”. But the shortest text is wanted, and the dictionary only decides between texts of the same length. So go through the lengths, and inside of a length through the dictionary.', wrong: 'Takes the first missing text of the dictionary, not the shortest', shows: { text: 'abaaabbba', kinds: 2 } },
    { title: 'Taking the proof for the answer', text: 'The count says where a gap has to be at the latest. In “aaaa” it promises one with two letters, but b is missing already. So check the shorter lengths as well.', wrong: 'Goes at once to the length where the count proves a gap', shows: { text: 'aaaa', kinds: 2 } },
    { title: 'Cutting the log into blocks', text: 'Pieces may overlap. In “aabba” the pairs begin at places 0, 1, 2 and 3: aa, ab, bb and ba. Cut into blocks there are only two of them, aa and bb.', wrong: 'Cuts the log into blocks instead of beginning at every place', shows: { text: 'aabba', kinds: 2 } },
    { title: 'Leaving out the last place', text: 'A log of n letters has n − size + 1 places for a piece, not n − size. In “aabba” only the last place holds “ba”. Without it “ba” would be returned, although it is there.' }, { title: 'Counting a piece that is not complete', text: 'While the first letters are read, the number belongs to a piece that is still too short. A missing digit in front counts as 0, so the “ba” at the start of “babbaaab” looks like “aba” and fills its box. Then the right answer is lost. Begin with the letter that completes the first piece.' },
  ],
  questions: [
    { q: 'How long can the answer be?', a: 'For two kinds of letters look for the first power of two that is larger than the number of places: at most 4 letters for a log of 16, 10 for 1,000, 16 for 50,000 and 30 for a billion. In a log that looks like chance the gap comes a few letters earlier.' },
    { q: 'What is the pigeonhole principle?', a: 'If more pigeons come than there are holes, two share a hole. Read the other way round: with fewer pigeons than holes, a hole stays empty. That is the count used here, with pieces for pigeons and boxes for holes.' },
    { q: 'What if there is only one kind of letter?', a: 'Then the count does not help, because there is just one box for each length. A log of n letters a holds every shorter row of a, and the answer has n + 1 letters. With two kinds or more the boxes double, and that changes everything.' },
    { q: 'Is there a log that holds all texts of a length without wasting a place?', a: 'Yes, for every length. Such rows are named after the mathematician de Bruijn. “aaababbbaa” holds all 8 texts of three letters at its 8 places, each exactly once.' },
    { q: 'Does one walk over the log do as well?', a: 'Yes. Walk once at the length where a gap is certain. Each piece that occurs brings its own beginnings with it, so the shorter lengths can be read off the longer one. Only the last few letters of the log need a look of their own. Then O(n) steps are enough.' },
    { q: 'Where does this question come up?', a: 'When several texts are written into one file, the mark between them must not stand in any of them. And biologists look for the shortest pieces that are missing in the genome of a species.' },
  ],
  related: ['how-many-different-pieces', 'find-a-word-in-a-text', 'word-store-as-a-tree-of-letters'],
}
