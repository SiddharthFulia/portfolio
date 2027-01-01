const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const bordersOf = (word) => {
  const border = [0]
  for (let i = 1, k = 0; i < word.length; i++) {
    while (k && word[i] !== word[k]) k = border[k - 1]
    if (word[i] === word[k]) k++
    border[i] = k
  }
  return border
}

export default {
  rank: 582,
  title: 'How often does every beginning occur',
  also: ['number of occurrences of each prefix', 'count prefixes in a string', 'prefix frequency'],
  level: 'medium',
  sections: ['advanced-strings'],
  tags: ['string matching', 'counting', 'tree'],
  topics: ['kmp'],
  about: 'For each beginning of a text, count at how many places of the text it stands. Copies may overlap.',

  task: [
    'Somebody types a `text`. After each letter there is a beginning: “m”, “ma”, “mam” and so on, up to the whole text. For each beginning you want to know how often it occurs in the finished text.',
    'The copy at the very front counts, and copies that share letters all count. Return a list with one number for each beginning, the one with 1 letter first.',
  ],
  call: {
    name: 'countBeginnings',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 20000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { text: 'mammamia' }, out: [4, 2, 2, 1, 1, 1, 1, 1], why: '“m” stands at 4 places, “ma” and “mam” at the places 0 and 3. All longer beginnings stand only at the front.' },
    { in: { text: 'tttt' }, out: [4, 3, 2, 1], why: '“tt” stands at the places 0, 1 and 2. The copies overlap, and all three count.' },
    { in: { text: 'cloud' }, out: [1, 1, 1, 1, 1], why: 'The first letter does not come again, so no beginning can stand anywhere else.' },
  ],
  limits: [
    { is: '1 to 20,000 letters', so: 'There are 20,000 beginnings. A search of its own for each one takes far too long, so the numbers have to help each other.' },
  ],
  hints: [
    'If “mam” stands at a place, which other beginnings stand at the same place?',
    'Now look at the end instead. “mammam” ends with “mam”. If “mammam” occurs 5 times, what do you know about “mam”?',
    'The longest border of a beginning is a shorter beginning that stands at its end. Go from the longest to the shortest, and let each one hand its number on to its border.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, count: { type: 'row', label: 'copies of the beginning up to here', index: false } },
    *steps({ text }) {
      const out = [4, 2, 2, 1, 1, 1, 1, 1]
      const draw = (say, tone, known, line = {}) => ({ say, text: { cells: text, tone }, count: { cells: out.map((x, i) => (i < known ? x : '')), tone: line } })
      yield draw('The beginnings of this text are “m”, “ma”, “mam” and so on, up to the whole text.', {}, 0)
      yield draw('“m” stands at four places. Write 4 below the first letter.', { good: [0, 2, 3, 5] }, 1, { now: [0] })
      yield draw('“ma” stands at the places 0 and 3. The copy at the front counts too, so 2.', { good: [0, 1, 3, 4] }, 2, { now: [1] })
      yield draw('“am” occurs twice as well, but the text does not begin with it. It is not asked for.', { bad: [1, 2, 4, 5] }, 2)
      yield draw('“mam” stands at 0 and 3: 2.', { good: [0, 1, 2, 3, 4, 5] }, 3, { now: [2] })
      yield draw('All longer beginnings stand only at the front. Return the whole list.', {}, 8, { good: range(0, 8) })
    },
  },
  cases: [
    { name: 'One letter', in: { text: 'k' } },
    { name: 'Two equal letters', in: { text: 'ee' } },
    { name: 'The same piece three times', in: { text: 'tatata' } },
    { name: 'Overlapping copies', in: { text: 'ababab' } },
    { name: 'Two ends of the same kind', in: { text: 'onion' } },
    { name: 'The first letter again and again', in: { text: 'abacada' } },
    { name: 'Falling back twice at one letter', in: { text: 'aabaaab' } },
    { name: 'Falling back to nothing', in: { text: 'aabaac' } },
    { name: 'Handed on three times', in: { text: 'aaabaaa' } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(1, 8)) {
    if (n < 5 || r.chance(0.4)) return { text: r.word(n, r.pick(['ab', 'aab', 'aaabc'])) }
    const piece = r.word(r.int(1, n > 20 ? 40 : 4), 'aab'), text = [...piece.repeat(Math.ceil(n / piece.length)).slice(0, n)]
    text[r.int(n >> 1, n - 1)] = r.pick(['a', 'b', 'c'])
    return { text: text.join('') }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'one-search-for-each',
      name: 'One search for each beginning',
      time: 'O(n³)', space: 'O(1)',
      cost: 'n is the number of letters. There are n beginnings, each is tried at up to n places, and each try compares up to n letters.',
      idea: [
        'Take the beginnings one after the other. Lay each one at every place of the text where it has room, and compare letter by letter.',
        'Whenever all its letters agree, add 1.',
      ],
      right: 'For each beginning all places are tried, so no copy is missed. Each place is tried once, so none is counted twice.',
      use: 'As a check for the other ways, or for a text of a few hundred letters.',
      views: { text: { type: 'row', label: 'text' }, piece: { type: 'row', label: 'beginning', index: false }, count: { type: 'row', label: 'copies of the beginning up to here', index: false } },
      *steps({ text }) {
        const n = text.length, count = []
        const row = () => range(0, n).map((i) => count[i] ?? '')
        yield { at: 'begin', say: 'Take the beginnings one after the other, the shortest first.', vars: {}, text: { cells: text }, piece: { cells: '' }, count: { cells: row() } }
        for (let size = 1; size <= n; size++) {
          const piece = text.slice(0, size), places = range(0, n - size + 1).filter((i) => text.startsWith(piece, i))
          count.push(places.length)
          const tries = n - size + 1
          yield { at: ['try', 'add'], say: `“${piece}” has room at ${tries === 1 ? '1 place' : `${tries} places`}. It stands at ${places.length === 1 ? `place ${places[0]} only` : `the places ${places.slice(0, -1).join(', ')} and ${places.at(-1)}`}: ${places.length}.`, vars: { size }, text: { cells: text, tone: { good: [...new Set(places.flatMap((p) => range(p, p + size)))] } }, piece: { cells: piece, tone: { now: range(0, size) } }, count: { cells: row(), tone: { now: [size - 1] } } }
        }
        yield { at: 'end', say: `Each beginning has its number. ${n > 1 ? 'But the front of the text was read again for every single one.' : ''}`.trim(), vars: {}, text: { cells: text, tone: {} }, piece: { cells: '' }, count: { cells: row(), tone: { good: range(0, n) } } }
        return count
      },
      code: {
        python: `
def count_beginnings(text):
    n = len(text)
    count = []                                       #@ begin
    for size in range(1, n + 1):
        found = 0
        for i in range(n - size + 1):
            k = 0
            while k < size and text[i + k] == text[k]:   #@ try
                k += 1
            if k == size:
                found += 1                           #@ add
        count.append(found)
    return count                                     #@ end
`,
        js: `
function countBeginnings(text) {
  const n = text.length;
  const count = [];                                  //@ begin
  for (let size = 1; size <= n; size++) {
    let found = 0;
    for (let i = 0; i + size <= n; i++) {
      let k = 0;
      while (k < size && text[i + k] === text[k]) k++;   //@ try
      if (k === size) found++;                       //@ add
    }
    count.push(found);
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] countBeginnings(String text) {
    int n = text.length();
    int[] count = new int[n];                        //@ begin
    for (int size = 1; size <= n; size++) {
      for (int i = 0; i + size <= n; i++) {
        int k = 0;
        while (k < size && text.charAt(i + k) == text.charAt(k)) k++;   //@ try
        if (k == size) count[size - 1]++;            //@ add
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> countBeginnings(const string& text) {
  int n = text.size();
  vector<int> count(n, 0);                           //@ begin
  for (int size = 1; size <= n; size++) {
    for (int i = 0; i + size <= n; i++) {
      int k = 0;
      while (k < size && text[i + k] == text[k]) k++;   //@ try
      if (k == size) count[size - 1]++;              //@ add
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'how-far-from-each-place',
      name: 'How far does each place agree with the front',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of letters. From each of the n places up to n letters are compared, and each letter that agrees adds 1 to one number.',
      idea: [
        'If “mam” stands at a place, then “ma” and “m” stand there too. So one comparison answers the question for many beginnings at once.',
        'Lay the text on itself, moved to place `i`, and read as long as the letters agree. With each letter that agrees one more beginning is complete at this place, so its number grows by 1.',
      ],
      right: 'A beginning stands at place i exactly when all its letters agree there. Reading from the left, that is the case for all lengths up to the first difference, and for none behind it.',
      use: 'When the text rarely looks like its own front. Then each comparison ends after one or two letters, and this way is hard to beat.',
      views: { text: { type: 'row', label: 'text' }, front: { type: 'row', label: 'the same text, moved to place i', index: false }, count: { type: 'row', label: 'copies of the beginning up to here', index: false } },
      *steps({ text }) {
        const n = text.length, count = Array(n).fill(0)
        yield { at: 'begin', say: 'All numbers begin at 0. Now go from place to place.', vars: {}, text: { cells: text, at: {} }, front: { cells: '' }, count: { cells: count } }
        for (let i = 0; i < n; i++) {
          let k = 0
          while (i + k < n && text[i + k] === text[k]) { count[k]++; k++ }
          const over = i + k === n, end = over ? 'then the text is over' : `then ${text[i + k]} and ${text[k]} differ`
          yield { at: 'add', say: i === 0 ? 'At place 0 the text agrees with itself. Each beginning stands here: all numbers are 1.' : k === 0 ? `Place ${i}: ${text[i]} is not ${text[0]}. No beginning stands here.` : `Place ${i}: ${letters(k)} ${k === 1 ? 'agrees' : 'agree'}, ${end}. ${k === 1 ? `“${text[0]}” stands` : `So the first ${k} beginnings stand`} here: 1 more${k === 1 ? '' : ' for each'}.`, vars: { i, k }, text: { cells: text, at: { i }, tone: { good: range(i, i + k), bad: over ? [] : [i + k] } }, front: { cells: text.slice(0, n - i), shift: i, tone: { good: range(0, k), bad: over ? [] : [k] } }, count: { cells: [...count], tone: { now: range(0, k) } } }
        }
        yield { at: 'end', say: 'All places are done. The numbers are the answer.', vars: {}, text: { cells: text, at: {}, tone: {} }, front: { cells: '', shift: 0, tone: {} }, count: { cells: [...count], tone: { good: range(0, n) } } }
        return count
      },
      code: {
        python: `
def count_beginnings(text):
    n = len(text)
    count = [0] * n                                  #@ begin
    for i in range(n):
        k = 0
        while i + k < n and text[i + k] == text[k]:   #@ add
            count[k] += 1                            #@ add
            k += 1                                   #@ add
    return count                                     #@ end
`,
        js: `
function countBeginnings(text) {
  const n = text.length;
  const count = new Array(n).fill(0);                //@ begin
  for (let i = 0; i < n; i++) {
    for (let k = 0; i + k < n && text[i + k] === text[k]; k++) {   //@ add
      count[k]++;                                    //@ add
    }
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] countBeginnings(String text) {
    int n = text.length();
    int[] count = new int[n];                        //@ begin
    for (int i = 0; i < n; i++) {
      for (int k = 0; i + k < n && text.charAt(i + k) == text.charAt(k); k++) {   //@ add
        count[k]++;                                  //@ add
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> countBeginnings(const string& text) {
  int n = text.size();
  vector<int> count(n, 0);                           //@ begin
  for (int i = 0; i < n; i++) {
    for (int k = 0; i + k < n && text[i + k] == text[k]; k++) {   //@ add
      count[k]++;                                    //@ add
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'hand-it-to-the-border',
      name: 'Hand each number on to the border',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of letters. The table of borders needs O(n) steps, and then each beginning hands its number on once.',
      idea: [
        'Think of the ends. “mammam” begins with “mam” and ends with it too. Such a piece is called a border. So wherever “mammam” stands, a “mam” stands at its end: every copy of the long one brings a copy of the short one.',
        'To find the borders, go letter by letter and try to lengthen the last border by one. If the letter does not fit, try the border of that border, and so on.',
        'Hang each beginning below its longest border. This gives a tree, with the empty beginning 0 at the top. At first each one has the number 1, for its copy at the front of the text.',
        'Then go from the longest beginning to the shortest. Each adds its whole number to the one above it. When its turn comes, all that hang below it have already handed theirs on.',
      ],
      right: 'Take any copy of a beginning B, and read the text from the front up to the end of this copy. That is a beginning too, and it ends with B, so it is B itself or it hangs somewhere below B. Each beginning has one end, so it stands for one copy. The number of B is therefore the number of circles in its branch, with itself.',
      use: 'For long texts. The borders are quick to find, and the same handing on works for sums and largest values too.',
      views: { text: { type: 'row', label: 'text' }, count: { type: 'row', label: 'copies of the beginning up to here', index: false }, tree: { type: 'tree', label: 'letters in the circle, how often below it' } },
      *steps({ text }) {
        const n = text.length, border = bordersOf(text), count = [0, ...Array(n).fill(1)], kids = range(0, n + 1).map((v) => range(1, n + 1).filter((len) => border[len - 1] === v))
        const draw = (at, say, vars, tone, line, node, numbers = true) => ({ at, say, vars, text: { cells: text, tone }, count: { cells: numbers ? count.slice(1) : Array(n).fill(''), tone: line }, tree: { cells: range(0, n + 1), kids, root: 0, tone: node, notes: numbers ? Object.fromEntries(range(1, n + 1).map((v) => [v, String(count[v])])) : {} } })
        const long = border.reduce((best, b, i) => (b > border[best] ? i : best), 0)
        yield draw('table', border[long] ? `Hang each beginning below its longest border. “${text.slice(0, long + 1)}” ends with “${text.slice(0, border[long])}”, so ${long + 1} hangs below ${border[long]}.` : 'No beginning has a border. So all of them hang below 0, the empty one.', {}, border[long] ? { pair: [...new Set([...range(0, border[long]), ...range(long + 1 - border[long], long + 1)])] } : {}, {}, border[long] ? { now: [long + 1], pair: [border[long]] } : {}, false)
        yield draw('one', 'Each beginning stands at the front of the text. So each has the number 1.', {}, {}, { now: range(0, n) }, { now: range(1, n + 1) })
        for (let size = n; size > 0; size--) {
          const up = border[size - 1], piece = text.slice(0, size), done = range(size + 1, n + 1), before = count[up]
          if (!up) { yield draw('hand', `“${piece}” occurs ${times(count[size])}. It has no border and hangs below 0, so there is nobody to hand it to.`, { size }, { now: range(0, size) }, { now: [size - 1], kept: done.map((v) => v - 1) }, { now: [size], kept: done }); continue }
          count[up] += count[size]
          yield draw('hand', `“${piece}” occurs ${times(count[size])} and ends with “${text.slice(0, up)}”. So “${text.slice(0, up)}” gets ${count[size]} more: ${before} + ${count[size]} = ${count[up]}.`, { size }, { pair: range(size - up, size), now: range(0, size - up) }, { now: [size - 1], pair: [up - 1], kept: done.map((v) => v - 1) }, { now: [size], pair: [up], kept: done })
        }
        yield draw('end', 'Every number has been handed on. Each one is now the number of circles in its branch.', {}, {}, { good: range(0, n) }, { good: range(1, n + 1) })
        return count.slice(1)
      },
      code: {
        python: `
def count_beginnings(text):
    n = len(text)
    border = [0] * n
    k = 0
    for i in range(1, n):
        while k > 0 and text[i] != text[k]:
            k = border[k - 1]
        if text[i] == text[k]:
            k += 1
        border[i] = k                                #@ table
    count = [1] * (n + 1)                            #@ one
    for size in range(n, 0, -1):
        count[border[size - 1]] += count[size]       #@ hand
    return count[1:]                                 #@ end
`,
        js: `
function countBeginnings(text) {
  const n = text.length;
  const border = new Array(n).fill(0);
  for (let i = 1, k = 0; i < n; i++) {
    while (k > 0 && text[i] !== text[k]) k = border[k - 1];
    if (text[i] === text[k]) k++;
    border[i] = k;                                   //@ table
  }
  const count = new Array(n + 1).fill(1);            //@ one
  for (let size = n; size > 0; size--) {
    count[border[size - 1]] += count[size];          //@ hand
  }
  return count.slice(1);                             //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] countBeginnings(String text) {
    int n = text.length();
    int[] border = new int[n];
    for (int i = 1, k = 0; i < n; i++) {
      while (k > 0 && text.charAt(i) != text.charAt(k)) k = border[k - 1];
      if (text.charAt(i) == text.charAt(k)) k++;
      border[i] = k;                                 //@ table
    }
    int[] count = new int[n + 1];
    Arrays.fill(count, 1);                           //@ one
    for (int size = n; size > 0; size--) {
      count[border[size - 1]] += count[size];        //@ hand
    }
    return Arrays.copyOfRange(count, 1, n + 1);      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> countBeginnings(const string& text) {
  int n = text.size();
  vector<int> border(n, 0);
  for (int i = 1, k = 0; i < n; i++) {
    while (k > 0 && text[i] != text[k]) k = border[k - 1];
    if (text[i] == text[k]) k++;
    border[i] = k;                                   //@ table
  }
  vector<int> count(n + 1, 1);                       //@ one
  for (int size = n; size > 0; size--) {
    count[border[size - 1]] += count[size];          //@ hand
  }
  return vector<int>(count.begin() + 1, count.end());   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only copies that do not overlap',
      js: `
function countBeginnings(text) {
  return [...text].map((_, i) => text.split(text.slice(0, i + 1)).length - 1);
}
`,
    },
    {
      name: 'Hands on a 1 and not the whole number',
      js: `
function countBeginnings(text) {
  const border = [0], count = new Array(text.length + 1).fill(1);
  for (let i = 1, k = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== text[k]) k = border[k - 1];
    if (text[i] === text[k]) k++;
    border[i] = k;
  }
  for (const b of border) count[b]++;
  return count.slice(1);
}
`,
    },
    {
      name: 'Jumps over the letters that agreed',
      js: `
function countBeginnings(text) {
  const n = text.length, count = new Array(n).fill(1);
  let i = 1;
  while (i < n) {
    let k = 0;
    while (i + k < n && text[i + k] === text[k]) count[k++]++;
    i += Math.max(1, k);
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out copies that overlap', text: 'The usual commands for splitting and counting go on behind a hit. In “ababab” the beginning “abab” stands at 0 and at 2, but such a command sees it once.', wrong: 'Counts only copies that do not overlap', shows: { text: 'ababab' } },
    { title: 'Handing on 1 instead of the whole number', text: '“aaa” ends with “aa”, and “aa” ends with “a”. If “aa” occurs twice, that means two more copies of “a”, not one. So the number itself has to be handed on.', wrong: 'Hands on a 1 and not the whole number', shows: { text: 'aaa' } },
    { title: 'Going from short to long', text: 'Then “a” gets its share from “aa” before “aa” has got anything from “aaa”. What comes later never arrives. A border is always shorter, so going from long to short is enough to be right.' },
    { title: 'Going on behind the letters that agreed', text: 'At place 2 of “ababab” four letters agree with the front. Whoever goes on behind them never stands at place 4, and one “ab” is missing. Shorter beginnings can begin inside a longer one.', wrong: 'Jumps over the letters that agreed', shows: { text: 'ababab' } },
  ],
  questions: [
    { q: 'Why is it enough to hand on to the longest border?', a: 'The next shorter border of a beginning is the longest border of its border. So it hangs one step higher, and the number gets there when it is handed on again. Giving it to all borders at once would count copies twice.' },
    { q: 'How do I count the beginnings of one text in another text?', a: 'Read the other text and keep the longest beginning that ends at each letter, as in the search for a word. Add 1 to its number each time, starting from 0. Then hand on from long to short, exactly as here.' },
    { q: 'Can the numbers grow again further to the right?', a: 'No. Wherever a longer beginning stands, the shorter ones stand at the same place. So each number is at most as large as the one before it. That is a good check for an answer.' },
    { q: 'How many copies are there in total?', a: 'Add up the list. This is the number of all places and lengths at which the text agrees with its own front, so also the sum of what the second way reads. For n equal letters it is n · (n + 1) / 2.' },
  ],
  related: ['longest-border-of-every-beginning', 'how-often-does-a-word-occur', 'smallest-period-of-every-beginning'],
}
