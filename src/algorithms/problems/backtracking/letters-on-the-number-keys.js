const KEYS = { 2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz' }
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const name = (word) => word || 'nothing'
const pressed = (digits) => [...new Set(digits)].map((d) => [d, KEYS[d]])
const many = (n) => (n === 1 ? '1 word' : `${n} words`)

// The branches beside the current word: every beginning on the way shows the letters that can follow.
function branches(digits, word) {
  const cells = ['start'], kids = [[]], at = { '': 0 }
  for (let place = 0; place <= word.length && place < digits.length; place++) {
    const begin = word.slice(0, place)
    for (const letter of KEYS[digits[place]]) {
      at[begin + letter] = cells.push(letter) - 1
      kids.push([]); kids[at[begin]].push(at[begin + letter])
    }
  }
  return { cells, kids, at }
}

export default {
  rank: 327,
  title: 'Words from the number keys',
  known: ['telephone keypad'],
  also: ['letter combinations of a phone number', 'telephone keypad words', 'phone number words', 'T9'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'queue', 'combinations'],
  topics: ['stacks', 'queues'],
  about: 'Each key of a telephone stands for three or four letters. List all rows of letters that some digits can mean.',

  task: [
    'On an old telephone the keys 2 to 9 carry letters as well: 2 abc, 3 def, 4 ghi, 5 jkl, 6 mno, 7 pqrs, 8 tuv, 9 wxyz. A friend sends you a word, but presses each key only once for each letter. So a 4 can mean g, h or i, and you see nothing but the row `digits`.',
    'Return every row of letters that `digits` can stand for, in any order. Each digit gives exactly one letter, and the letters stand in the order of the digits. The rows need not be real words. Write small letters.',
  ],
  call: {
    name: 'possibleWords',
    takes: { digits: { type: 'string', label: 'Keys pressed', least: 1, upTo: 7, most: 3, letters: '2-9', lettersSay: 'only the digits 2 to 9 carry letters' } },
    gives: 'string[]',
  },
  examples: [
    { in: { digits: '43' }, out: ['gd', 'ge', 'gf', 'hd', 'he', 'hf', 'id', 'ie', 'if'], why: 'Three letters on the 4 and three on the 3: 3 · 3 = 9 rows. Three of them are words: he, id and if.' },
    { in: { digits: '7' }, out: ['p', 'q', 'r', 's'], why: 'The 7 carries four letters, as the 9 does.' },
    { in: { digits: '55' }, out: ['jj', 'jk', 'jl', 'kj', 'kk', 'kl', 'lj', 'lk', 'll'], why: 'The same key twice, but each press may mean another letter.' },
  ],
  limits: [
    { is: '1 to 7 digits', so: 'Seven digits have between 2,187 and 16,384 rows. Each further digit makes it three or four times as many.' },
    { is: 'Only the digits 2 to 9', met: ({ digits }) => /[79]/.test(digits), so: 'The keys 0 and 1 have no letters. The 7 and the 9 have four, so do not count on three.' },
  ],
  hints: [
    'With one digit the answer is the letters on its key. What happens to each of them when a second digit follows?',
    'Imagine you have to say the rows aloud, one after the other, and may keep only one row in your head. What do you change to get from “gd” to the next one?',
    'The word so far has some letters already. Which key do you look at next, and when are you finished?',
  ],
  asks: {
    views: { keys: { type: 'map', label: 'the keys that were pressed' }, word: { type: 'row', label: 'one row of letters', index: false }, found: { type: 'set', label: 'possible rows' } },
    *steps({ digits }) {
      const all = ['he', 'gd', 'ge', 'gf', 'hd', 'hf', 'id', 'ie', 'if']
      const draw = (say, word, tone, n, now, good = []) => ({ say, keys: { pairs: pressed(digits), tone: { now } }, word: { cells: word, tone }, found: { cells: all.slice(0, n), tone: { good } } })
      yield draw('Your friend pressed the 4 and then the 3. The 4 means g, h or i, the 3 means d, e or f.', ['', ''], {}, 0, [])
      yield draw('One letter from each key, in this order: h from the 4, e from the 3. So “he” is possible.', ['h', 'e'], { good: [0, 1] }, 1, ['4', '3'], ['he'])
      yield draw('“eh” is not possible. The 4 came first, and there is no e on it.', ['e', 'h'], { bad: [0, 1] }, 1, ['4'])
      yield draw('“h” alone is not an answer either. Two digits always make two letters.', ['h', ''], { bad: [1] }, 1, ['3'])
      yield draw('Nobody asks for real words, so “gf” counts too. All 9 rows are wanted, in any order.', ['g', 'f'], { good: [0, 1] }, 9, [], all)
    },
  },
  hidden: [
    { name: 'One key with three letters', in: { digits: '2' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Both keys with four letters', in: { digits: '97' }, breaks: 'Code that puts the new letter in front of the others.', catches: ['Also returns beginnings that are not finished', 'Gives every key three letters', 'Puts the new letter in front of the others'] },
    { name: 'Three different keys', in: { digits: '843' }, breaks: 'Code that also returns beginnings that are not finished.', catches: ['Also returns beginnings that are not finished', 'Gives every key three letters', 'Puts the new letter in front of the others'] },
    { name: 'The last key twice', in: { digits: '899' }, breaks: 'Code that always reads the same key as the same letter.', catches: ['Also returns beginnings that are not finished', 'Gives every key three letters', 'Always reads the same key as the same letter', 'Puts the new letter in front of the others'] },
    { name: 'Five digits', in: { digits: '46783' }, breaks: 'Code that gives every key three letters.', catches: ['Also returns beginnings that are not finished', 'Gives every key three letters', 'Puts the new letter in front of the others'] },
    { name: 'Seven keys, three letters each', in: { digits: '2345682' }, breaks: 'Code that always reads the same key as the same letter, or that puts the new letter in front of the others.', catches: ['Also returns beginnings that are not finished', 'Gives every key three letters', 'Always reads the same key as the same letter', 'Puts the new letter in front of the others'] },
    { name: 'Seven times four letters, 16,384 rows', in: { digits: '7979797' }, breaks: 'Code that also returns beginnings that are not finished, or that gives every key three letters.', catches: ['Also returns beginnings that are not finished', 'Gives every key three letters', 'Always reads the same key as the same letter'] },
  ],
  same: 'any order',
  random: (r) => ({ digits: r.word(r.int(1, 3), r.pick(['23', '4579', '23456789'])) }),

  approaches: [
    {
      id: 'extend-all-beginnings',
      name: 'Extend all beginnings by one letter',
      time: 'O(n · 4ⁿ)', space: 'O(n · 4ⁿ)',
      cost: 'With four letters on each of n keys there are 4ⁿ rows of n letters. All of them have to be written, so no way can be quicker. The shorter beginnings before that are fewer together than the finished rows.',
      idea: [
        'Before any key is read there is one beginning, the empty one. Now read the first digit. Every beginning gets as many copies as the key has letters, and each copy takes another letter.',
        'The longer rows are the beginnings for the next digit. After the last digit they are the answer.',
      ],
      right: 'After k digits the list holds every row that the first k digits can mean, each once. That is true for k = 0. When the next digit comes, every longer row is one of the old ones and one letter of the new key behind it, and exactly these are made.',
      use: 'When you want a loop without recursion and all rows have to be in memory anyway. It is the same as going through a tree level by level.',
      views: { keys: { type: 'map', label: 'the keys that were pressed' }, words: { type: 'set', label: 'beginnings so far' }, longer: { type: 'set', label: 'one letter longer' } },
      *steps({ digits }) {
        let words = [''], made = 1
        const draw = (at, say, vars, longer, tone = {}, good = [], now = []) => ({ at, say, vars, keys: { pairs: pressed(digits), tone: { now } }, words: { cells: words.map(name), tone }, longer: { cells: longer, tone: { good } } })
        yield draw('begin', 'We look for every row the digits can mean. words holds the beginnings we have. No key is read yet, so there is one, without a letter.', {}, [], { now: ['nothing'] })
        for (const digit of digits) {
          const longer = []
          for (const word of words) {
            const fresh = [...KEYS[digit]].map((letter) => word + letter)
            longer.push(...fresh)
            yield draw(['key', 'add'], word ? `Behind “${word}” can stand ${spoken([...KEYS[digit]], 'or')}. That makes ${spoken(fresh)}.` : `Read the ${digit}. The first letter is ${spoken([...KEYS[digit]], 'or')}, and each of them begins a row of its own.`, { digit }, longer, { now: [name(word)] }, fresh, [digit])
          }
          const before = words.length
          words = longer
          made = words.length
          yield draw('next', `${before === 1 ? '1 beginning' : `${before} beginnings`} times ${KEYS[digit].length} letters makes ${made}. The shorter ones are not needed any more.`, { digit }, [], { kept: words }, [], [digit])
        }
        yield draw('end', `No digit is left, so these ${made} rows are finished. At the end all of them lie in memory at the same time.`, {}, [], { good: words })
        return words
      },
      code: {
        python: `
LETTERS = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
           "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}

def possible_words(digits):
    words = [""]                              #@ begin
    for digit in digits:                      #@ key
        longer = []
        for word in words:
            for letter in LETTERS[digit]:
                longer.append(word + letter)  #@ add
        words = longer                        #@ next
    return words                              #@ end
`,
        js: `
const LETTERS = {
  2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz',
};

function possibleWords(digits) {
  let words = [''];                           //@ begin
  for (const digit of digits) {               //@ key
    const longer = [];
    for (const word of words) {
      for (const letter of LETTERS[digit]) {
        longer.push(word + letter);           //@ add
      }
    }
    words = longer;                           //@ next
  }
  return words;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final String[] LETTERS = {
    "", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"
  };

  static List<String> possibleWords(String digits) {
    List<String> words = List.of("");         //@ begin
    for (char digit : digits.toCharArray()) { //@ key
      List<String> longer = new ArrayList<>();
      for (String word : words) {
        for (char letter : LETTERS[digit - '0'].toCharArray()) {
          longer.add(word + letter);          //@ add
        }
      }
      words = longer;                         //@ next
    }
    return words;                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const vector<string> LETTERS = {
  "", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"
};

vector<string> possibleWords(const string& digits) {
  vector<string> words = {""};                //@ begin
  for (char digit : digits) {                 //@ key
    vector<string> longer;
    for (const string& word : words) {
      for (char letter : LETTERS[digit - '0']) {
        longer.push_back(word + letter);      //@ add
      }
    }
    words = longer;                           //@ next
  }
  return words;                               //@ end
}
`,
      },
    },
    {
      id: 'one-word-letter-by-letter',
      name: 'One word, the last letter is taken back',
      time: 'O(n · 4ⁿ)', space: 'O(n)',
      cost: 'Every finished row is copied once, n steps for each of up to 4ⁿ rows. Apart from the answer there is only one word of at most n letters. If you print the rows instead of storing them, seven digits need room for seven letters.',
      idea: [
        'Keep a single word. Its length says which key comes next: with two letters written, look at place 2 of the digits.',
        'Try the letters of this key one after the other. Write one down and go on with the next key. When you come back, take the letter off again and write the next one of the same key.',
        'When the word is as long as the row of digits, it is finished. Copy it, and go back.',
      ],
      right: 'At each place every letter of the right key gets its turn, and behind each of them the rest is tried completely. So every row of letters comes up. Two of them differ at some place, where the search took two different letters one after the other, so none comes up twice.',
      use: 'The way to go when rows are used one at a time, or when bad beginnings can be dropped. With a list of real words you would stop as soon as no word begins with these letters.',
      views: { digits: { type: 'row', label: 'digits' }, tree: { type: 'tree', label: 'the letters of the next key' }, found: { type: 'set', label: 'finished rows' } },
      *steps({ digits }) {
        const n = digits.length, words = [], done = new Set()
        let word = ''
        const draw = (at, say, tone, good = []) => {
          const { cells, kids, at: spot } = branches(digits, word)
          return {
            at, say, vars: { word: word || 'empty', place: word.length },
            digits: { cells: digits, at: { place: word.length } },
            tree: { cells, kids, tone: { kept: Object.keys(spot).filter((k) => done.has(k)).map((k) => spot[k]), [tone]: [...word].map((_, i) => spot[word.slice(0, i + 1)]) } },
            found: { cells: words, tone: { good } },
          }
        }
        yield draw('begin', `We look for every row the digits can mean, but keep only one word in hand. place is the digit whose key comes next, here the ${digits[0]}.`, 'now')
        function* write() {
          const place = word.length
          let before = ''
          for (const letter of KEYS[digits[place]]) {
            word += letter
            const back = before && `Take the ${before} off again and write ${letter} instead.`
            if (word.length === n) {
              words.push(word)
              yield draw(['add', 'full'], `${back || `Write ${letter}.`} “${word}” has a letter for every digit: finished, note it down.`, 'good', [word])
            } else {
              yield draw('add', `${back || `Write ${letter}.`} Next comes the ${digits[place + 1]}, with ${spoken([...KEYS[digits[place + 1]]])}.${back ? ' All of them are tried again behind the new letter.' : ''}`, 'now')
              yield* write()
              if (letter !== KEYS[digits[place]].at(-1)) yield draw('back', `The ${digits[place + 1]} has no more letters. Everything that begins with “${word}” is done, so step back to place ${place}.`, 'now')
            }
            done.add(word)
            word = word.slice(0, -1)
            before = letter
          }
        }
        yield* write()
        yield draw('end', `The first key has no letter left either: ${many(words.length)}. No beginning was a dead end, so every letter written was of use.`, 'now', words)
        return words
      },
      code: {
        python: `
LETTERS = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
           "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}

def possible_words(digits):
    words = []
    word = []                                 #@ begin

    def write(place):
        if place == len(digits):
            words.append("".join(word))       #@ full
            return
        for letter in LETTERS[digits[place]]:
            word.append(letter)               #@ add
            write(place + 1)
            word.pop()                        #@ back

    write(0)
    return words                              #@ end
`,
        js: `
const LETTERS = {
  2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz',
};

function possibleWords(digits) {
  const words = [], word = [];                //@ begin

  function write(place) {
    if (place === digits.length) {
      words.push(word.join(''));              //@ full
      return;
    }
    for (const letter of LETTERS[digits[place]]) {
      word.push(letter);                      //@ add
      write(place + 1);
      word.pop();                             //@ back
    }
  }

  write(0);
  return words;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final String[] LETTERS = {
    "", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"
  };

  static List<String> possibleWords(String digits) {
    List<String> words = new ArrayList<>();
    write(digits, 0, new StringBuilder(), words);   //@ begin
    return words;                                   //@ end
  }

  static void write(String digits, int place, StringBuilder word, List<String> words) {
    if (place == digits.length()) {
      words.add(word.toString());                   //@ full
      return;
    }
    for (char letter : LETTERS[digits.charAt(place) - '0'].toCharArray()) {
      word.append(letter);                          //@ add
      write(digits, place + 1, word, words);
      word.setLength(place);                        //@ back
    }
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const vector<string> LETTERS = {
  "", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"
};

void write(const string& digits, size_t place, string& word, vector<string>& words) {
  if (place == digits.size()) {
    words.push_back(word);                          //@ full
    return;
  }
  for (char letter : LETTERS[digits[place] - '0']) {
    word.push_back(letter);                         //@ add
    write(digits, place + 1, word, words);
    word.pop_back();                                //@ back
  }
}

vector<string> possibleWords(const string& digits) {
  vector<string> words;
  string word;                                      //@ begin
  write(digits, 0, word, words);
  return words;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Also returns beginnings that are not finished',
      js: `
function possibleWords(digits) {
  const keys = { 2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz' }, words = [];
  const write = (word) => {
    if (word) words.push(word);
    if (word.length === digits.length) return;
    for (const letter of keys[digits[word.length]]) write(word + letter);
  };
  write('');
  return words;
}
`,
    },
    {
      name: 'Gives every key three letters',
      js: `
function possibleWords(digits) {
  let words = [''];
  for (const digit of digits) {
    const first = 97 + 3 * (digit - 2), longer = [];
    for (const word of words) for (let i = 0; i < 3; i++) longer.push(word + String.fromCharCode(first + i));
    words = longer;
  }
  return words;
}
`,
    },
    {
      name: 'Always reads the same key as the same letter',
      js: `
function possibleWords(digits) {
  const keys = { 2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz' }, words = [], chosen = {};
  const write = (word) => {
    if (word.length === digits.length) { words.push(word); return; }
    const digit = digits[word.length];
    if (chosen[digit]) { write(word + chosen[digit]); return; }
    for (const letter of keys[digit]) { chosen[digit] = letter; write(word + letter); }
    delete chosen[digit];
  };
  write('');
  return words;
}
`,
    },
    {
      name: 'Puts the new letter in front of the others',
      js: `
function possibleWords(digits) {
  const keys = { 2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz' };
  let words = [''];
  for (const digit of digits) words = words.flatMap((word) => [...keys[digit]].map((letter) => letter + word));
  return words;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing down every beginning', text: 'A row counts only when it has a letter for each digit. Note it down at the end of the digits, not each time a letter is added.', wrong: 'Also returns beginnings that are not finished', shows: { digits: '43' } },
    { title: 'Working out the letters with a formula', text: 'Three letters per key fits from 2 to 6. The 7 has four, so everything behind it moves by one, and the z is on the 9. A small table is shorter and right.', wrong: 'Gives every key three letters', shows: { digits: '7' } },
    { title: 'Tying a key to one letter', text: 'Each press is a choice of its own. In 55 the first can mean j and the second l. Do not remember letters by digit but by place.', wrong: 'Always reads the same key as the same letter', shows: { digits: '55' } },
    { title: 'Building the word from the wrong end', text: 'If a new letter goes in front, the word comes out backwards: for 43 you get “eh”, and there is no e on the 4.', wrong: 'Puts the new letter in front of the others', shows: { digits: '43' } },
  ],
  questions: [
    { q: 'How many rows are there?', a: 'Multiply the number of letters over all keys pressed. 43 has 3 · 3 = 9, and 79 has 4 · 4 = 16. You can say this number without making a single row.' },
    { q: 'Is there anything to cut off here?', a: 'Not in this task: each beginning can always be finished, so the search never runs into a dead end. That changes as soon as only certain words count. Then you ask after each letter whether any word begins like this, and leave the branch if none does. At the end the whole row has to be a word itself, not only the beginning of one.' },
    { q: 'How did telephones guess the right word?', a: 'They went the other way round. Each word of a dictionary was turned into its digits once, and the words were stored under these digits. For 43 the phone looked up the entry and offered he, id and if, the most frequent one first.' },
    { q: 'Why does the search use so much less memory?', a: 'It finishes one word before it begins the next. At any moment only one path from the start to a letter is open, and that is as long as the digits. The first way holds a whole level at once.' },
    { q: 'What about an empty row of digits?', a: 'It is not allowed here. By the counting rule there is one result, the row without letters. Some programs return an empty list instead, so read the task before you decide.' },
  ],
  related: ['rows-of-zeros-and-ones', 'all-selections-of-a-list', 'trace-a-word-in-a-grid'],
}
