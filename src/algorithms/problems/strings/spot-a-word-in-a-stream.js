const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const nth = (n) => (n < 5 ? ['', 'first', 'second', 'third', 'fourth'][n] : `${n}th`)
const hears = (stream) => [...stream].map((x) => ['hear', x])
const bordersOf = (word) => {
  const border = [0]
  for (let i = 1, k = 0; i < word.length; i++) {
    while (k && word[i] !== word[k]) k = border[k - 1]
    if (word[i] === word[k]) k++
    border[i] = k
  }
  return border
}
// The stream up to letter i. What is not kept any more is a dot, what has not come yet stays empty
const heard = (calls, i, from = i) => calls.map(([, x], q) => (q > i ? '' : q < from ? '·' : x))
const PAST = 'stream, a dot is a letter that is not kept'

export default {
  rank: 586,
  title: 'Spot a word in a stream',
  known: ['online string matching'],
  also: ['stream of characters', 'detect a pattern in a character stream', 'keyword spotting'],
  level: 'medium',
  sections: ['advanced-strings', 'design'],
  tags: ['string matching', 'design'],
  topics: ['kmp'],
  about: 'Letters arrive one at a time and cannot be read again. Say after each one if the last letters are the secret word.',

  task: [
    'A door listens. Letters are spoken one after the other, without gaps and without an end. Whenever the last letters are the secret word, the door opens for a moment.',
    'Build a class `Door` with the secret `word`. `hear(letter)` takes the next letter and returns true if the word is complete with exactly this letter, and false if not. The end of one copy may be the beginning of the next. The letters come only once, so nobody can go back in the stream.',
  ],
  call: {
    kind: 'class',
    name: 'Door',
    takes: {
      word: { type: 'string', label: 'Secret word', least: 1, upTo: 10000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      calls: { type: 'calls', label: 'Letters, one after the other', least: 1, upTo: 20000, most: 10 },
    },
    does: { hear: { takes: { letter: 'char' }, gives: 'bool' } },
    valid: ({ calls }) => (calls.some(([, x]) => !/^[a-z]$/.test(x)) ? 'Each letter is a small one from a to z.' : undefined),
  },
  examples: [
    { in: { word: 'mimosa', calls: hears('mimimosa') }, out: [false, false, false, false, false, false, false, true], why: 'The word begins with the third letter and is complete with the last one. After “mimi” it looked as if it had gone wrong.' },
    { in: { word: 'aha', calls: hears('ahaha') }, out: [false, false, true, false, true], why: 'The a in the middle ends the first copy and begins the second one.' },
    { in: { word: 'yes', calls: hears('yeas') }, out: [false, false, false, false], why: 'All three letters come in this order, but an a comes in between.' },
  ],
  limits: [
    { is: 'Up to 20,000 letters are heard', so: 'The answer must come after each letter, before the next one is spoken.' },
    { is: '1 to 10,000 letters in the word', so: 'Comparing the whole word after each letter can take 200 million comparisons.' },
  ],
  hints: [
    'What is the least you have to remember between two letters? Do you need the letters themselves?',
    'Suppose the last 3 letters were the beginning of the word. Then you know these letters without having kept them. Where are they written?',
    'If the next letter does not fit, a shorter beginning of the word may still end here. It is the end of what fitted. You can look for it in the word alone, before the first letter is spoken.',
  ],
  asks: {
    views: { stream: { type: 'row', label: 'stream' }, word: { type: 'row', label: 'secret word', index: false } },
    *steps({ word, calls }) {
      const draw = (say, i, tone = {}, shift = 0, low = {}) => ({ say, stream: { cells: heard(calls, i, 0), tone }, word: { cells: word, shift, tone: low } })
      yield draw('A door knows its secret word. The letters are spoken one at a time.', -1)
      yield draw('After “mim” the door has heard half of the word. It stays shut: false.', 2, { now: [0, 1, 2] }, 0, { now: [0, 1, 2] })
      yield draw('Now an i comes and not an o. This copy of the word has failed.', 3, { bad: [3] }, 0, { bad: [3] })
      yield draw('But the last letters “mi” may be the beginning of another copy.', 3, { pair: [2, 3] }, 2, { pair: [0, 1] })
      yield draw('And so it is. With the last a the word is complete, and the door opens: true.', 7, { good: range(2, 8) }, 2, { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'A word of one letter', in: { word: 'k', calls: hears('kok') } },
    { name: 'The word is longer than the stream', in: { word: 'open', calls: hears('ope') } },
    { name: 'All letters equal', in: { word: 'ooo', calls: hears('ooooo') } },
    { name: 'Two copies that touch', in: { word: 'go', calls: hears('gogo') } },
    { name: 'One letter too many at the start', in: { word: 'eel', calls: hears('eeel') } },
    { name: 'Two letters are shared', in: { word: 'nono', calls: hears('nononono') } },
    { name: 'Falling back twice at one letter', in: { word: 'aab', calls: hears('aacabaab') } },
    { name: 'After a hit comes a wrong letter', in: { word: 'aha', calls: hears('ahaxaha') } },
    { name: 'The wrong letter begins the word', in: { word: 'sun', calls: hears('susun') } },
    { name: 'A false start that keeps nothing', in: { word: 'aabaacd', calls: hears('aabaacabaacd') } },
    { name: 'The first letter is the whole word', in: { word: 'a', calls: [['hear', 'a']] } },
    { name: 'Three alike, then a wrong one', in: { word: 'oo', calls: hears('oooxo') } },
  ],
  large: [1000, 20000],
  random(r, n) {
    const long = n ?? r.int(1, 10), word = n ? r.word(n > 5000 ? 200 : 6, 'aab') : r.word(r.int(1, 4), r.pick(['ab', 'aab']))
    let stream = ''
    while (stream.length < long) stream += r.chance(0.6) ? word.slice(0, r.int(1, word.length)) : r.chance(0.5) ? word : r.word(1, 'ab')
    return { word, calls: hears(stream.slice(0, long)) }
  },
  worst: (n) => ({ word: `${'a'.repeat(Math.max(0, (n >> 1) - 1))}b`, calls: hears('a'.repeat(n)) }),

  approaches: [
    {
      id: 'keep-the-last-letters',
      name: 'Keep the last letters and compare',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'n letters are heard, the word has m. After each letter up to m letters are moved up and compared.',
      idea: [
        'The word has m letters, so only the last m letters of the stream can matter. Keep them. When a new one comes, append it and drop the oldest.',
        'Then compare what you have kept with the word.',
      ],
      right: 'The answer depends only on the last m letters, and exactly these are kept. As long as fewer have been heard, the kept text is shorter than the word, and the answer is false.',
      use: 'For a short word. Two lines are enough, and there is little that can go wrong.',
      views: { stream: { type: 'row', label: PAST }, word: { type: 'row', label: 'secret word, laid below the last letters', index: false } },
      *steps({ word, calls }) {
        const m = word.length, out = []
        yield { at: 'begin', say: `The word has ${letters(m)}. Keep the last ${m === 1 ? 'one' : m} of the stream, and nothing else.`, vars: {}, stream: { cells: heard(calls, -1) }, word: { cells: word, shift: 0, tone: {} } }
        for (const [i, [, x]] of calls.entries()) {
          const from = Math.max(0, i + 1 - m), last = calls.slice(from, i + 1).map(([, y]) => y).join(''), few = last.length < m
          const k = [...last].findIndex((y, q) => y !== word[q])
          const say = few ? `${x} comes. ${last.length === 1 ? 'One letter is' : `${letters(last.length)} are`} kept, the word has ${m}: false.` : `${x} comes${from ? ', and the oldest letter is dropped' : ''}. ${k < 0 ? `The last ${m === 1 ? 'letter is' : `${letters(m)} are`} “${word}”: true.` : `Compare “${last}” with the word: the ${nth(k + 1)} letter differs, so false.`}`
          out.push(!few && k < 0)
          yield { at: ['keep', 'compare'], say, vars: { answer: !few && k < 0 }, stream: { cells: heard(calls, i, from), tone: few ? { now: [i] } : k < 0 ? { good: range(from, i + 1) } : { good: range(from, from + k), bad: [from + k] } }, word: { cells: word, shift: from, tone: few ? {} : k < 0 ? { good: range(0, m) } : { good: range(0, k), bad: [k] } } }
        }
        return out
      },
      code: {
        python: `
class Door:
    def __init__(self, word):
        self.word = word
        self.last = ""                               #@ begin

    def hear(self, letter):
        self.last = (self.last + letter)[-len(self.word):]   #@ keep
        return self.last == self.word                #@ compare
`,
        js: `
class Door {
  constructor(word) {
    this.word = word;
    this.last = '';                                  //@ begin
  }

  hear(letter) {
    this.last = (this.last + letter).slice(-this.word.length);   //@ keep
    return this.last === this.word;                  //@ compare
  }
}
`,
        java: `
class Door {
  private final String word;
  private final StringBuilder last = new StringBuilder();   //@ begin

  Door(String word) {
    this.word = word;
  }

  boolean hear(char letter) {
    last.append(letter);                             //@ keep
    if (last.length() > word.length()) last.deleteCharAt(0);   //@ keep
    return word.contentEquals(last);                 //@ compare
  }
}
`,
        cpp: `
#include <string>
using namespace std;

class Door {
  string word, last;                                 //@ begin

 public:
  Door(const string& word) : word(word) {}

  bool hear(char letter) {
    last += letter;                                  //@ keep
    if (last.size() > word.size()) last.erase(0, 1);   //@ keep
    return last == word;                             //@ compare
  }
};
`,
      },
    },
    {
      id: 'follow-every-copy',
      name: 'Follow every copy that has begun',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'n letters are heard, the word has m. At any moment up to m copies can be on their way, and each letter is held against all of them.',
      idea: [
        'Do not keep letters, keep how far each copy of the word has come. A copy that has come k letters far waits for letter `word[k]`.',
        'When a letter arrives, every copy that waits for it moves on by one. All others are given up. And at each moment a new copy may begin, so one always waits for the first letter.',
        'If a copy has moved past the last letter, the word is complete.',
      ],
      right: 'A copy is on its way exactly if all its letters so far have come in a row up to now. Each new letter either goes on with this or ends it. Since a new copy is started at every letter, none can be missed.',
      use: 'When the pattern is more than a word, for example with places where several letters are allowed. The way after this one needs letters that are either equal or not.',
      views: { stream: { type: 'row', label: PAST }, word: { type: 'row', label: 'secret word', index: false }, open: { type: 'row', label: '● a copy waits for the letter above', index: false } },
      *steps({ word, calls }) {
        const m = word.length, out = []
        let open = [0]
        const marks = () => range(0, m).map((k) => (open.includes(k) ? '●' : ''))
        const copies = (n) => (n === 1 ? '1 copy' : `${n} copies`)
        yield { at: 'begin', say: `No letter has come yet. One copy waits for the first letter, ${word[0]}.`, vars: {}, stream: { cells: heard(calls, -1) }, word: { cells: word, tone: {} }, open: { cells: marks(), tone: { now: [0] } } }
        for (const [i, [, x]] of calls.entries()) {
          const on = open.filter((k) => word[k] === x), off = open.filter((k) => word[k] !== x), hit = on.includes(m - 1), moved = on.map((k) => k + 1).filter((k) => k < m)
          open = [...moved, 0]
          out.push(hit)
          const first = on.length ? `${copies(on.length)} waited for it and ${on.length === 1 ? 'moves' : 'move'} on.` : 'No copy waited for it.'
          const passed = !hit ? '' : on.length === 1 ? ' It has passed the last letter: true.' : ' The longest has passed the last letter: true.'
          const second = passed + (off.length ? ` ${copies(off.length)} waited for ${off.length === 1 ? 'another letter and is' : 'other letters and are'} given up.` : '')
          yield { at: ['move', ...(moved.length ? ['on'] : []), 'new', ...(hit ? ['hit'] : [])], say: `${x} comes. ${first}${second} A new one waits for ${word[0]}.`, vars: { answer: hit }, stream: { cells: heard(calls, i), tone: { now: [i] } }, word: { cells: word, tone: { good: on, bad: off } }, open: { cells: marks(), tone: { now: moved } } }
        }
        return out
      },
      code: {
        python: `
class Door:
    def __init__(self, word):
        self.word = word
        self.open = [0]                              #@ begin

    def hear(self, letter):
        after, hit = [], False
        for k in self.open:
            if self.word[k] == letter:               #@ move
                if k + 1 == len(self.word):
                    hit = True                       #@ hit
                else:
                    after.append(k + 1)              #@ on
        after.append(0)                              #@ new
        self.open = after
        return hit
`,
        js: `
class Door {
  constructor(word) {
    this.word = word;
    this.open = [0];                                 //@ begin
  }

  hear(letter) {
    const after = [];
    let hit = false;
    for (const k of this.open) {
      if (this.word[k] !== letter) continue;         //@ move
      if (k + 1 === this.word.length) hit = true;    //@ hit
      else after.push(k + 1);                        //@ on
    }
    after.push(0);                                   //@ new
    this.open = after;
    return hit;
  }
}
`,
        java: `
class Door {
  private final String word;
  private int[] open;
  private int size = 1;                              //@ begin

  Door(String word) {
    this.word = word;
    open = new int[word.length() + 1];               //@ begin
  }

  boolean hear(char letter) {
    int kept = 0;
    boolean hit = false;
    for (int i = 0; i < size; i++) {
      int k = open[i];
      if (word.charAt(k) != letter) continue;        //@ move
      if (k + 1 == word.length()) hit = true;        //@ hit
      else open[kept++] = k + 1;                     //@ on
    }
    open[kept++] = 0;                                //@ new
    size = kept;
    return hit;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

class Door {
  string word;
  vector<int> open = {0};                            //@ begin

 public:
  Door(const string& word) : word(word) {}

  bool hear(char letter) {
    vector<int> after;
    bool hit = false;
    for (int k : open) {
      if (word[k] != letter) continue;               //@ move
      if (k + 1 == (int)word.size()) hit = true;     //@ hit
      else after.push_back(k + 1);                   //@ on
    }
    after.push_back(0);                              //@ new
    open = after;
    return hit;
  }
};
`,
      },
    },
    {
      id: 'only-the-longest-copy',
      name: 'Follow only the longest copy',
      time: 'O(n + m)', space: 'O(m)',
      cost: 'n letters are heard, the word has m. The table takes O(m) steps, once. `k` grows by one per letter at most, so over the whole stream it cannot fall back more often than n times. One single letter can still take up to m steps.',
      idea: [
        'Among all copies on their way only the longest is needed. If it has come `k` letters far, the last k letters of the stream were the beginning of the word. So they need not be kept: the word itself says what they were.',
        'All shorter copies are hidden in this part. They are its ends that look like its beginning, its borders. The table `border` lists the longest one for each length, and it comes from the word alone, before the first letter is spoken.',
        'When a letter does not fit, fall back to the next shorter copy: `k` = `border[k - 1]`. Try the letter there. The stream is not asked, only the word.',
      ],
      right: '`k` is always the length of the longest copy on its way. If the letter fits it, no longer one can exist. If not, the next shorter one is tried, in the order of the table, and none is left out. When k is the whole word, the word has just been completed.',
      use: 'When the past cannot be read again, as with a network line or a microphone, and also for texts that are too long for the memory.',
      views: { stream: { type: 'row', label: PAST }, word: { type: 'row', label: 'secret word, it remembers what fitted', index: false }, border: { type: 'row', label: 'letters that stay if the next one does not fit', index: false } },
      *steps({ word, calls }) {
        const m = word.length, border = bordersOf(word), long = border.findIndex((b) => b > 0), out = []
        let k = 0
        const draw = (at, say, i, answer, tone, line = {}, size = k) => ({ at, say, vars: { k: size, answer }, stream: { cells: heard(calls, i), tone: { now: i >= 0 ? [i] : [] } }, word: { cells: word, shift: Math.max(0, i - k), tone }, border: { cells: border, shift: Math.max(0, i - k), tone: line } })
        yield draw('table', long < 0 ? 'Before the first letter comes, look at the word alone. No beginning of it ends the way it starts, so nothing can ever stay.' : `Before the first letter comes, look at the word alone. “${word.slice(0, long + 1)}” ends with “${word.slice(0, border[long])}”, so after it a wrong letter still leaves ${border[long]}.`, -1, '–', long < 0 ? {} : { pair: [...new Set([...range(0, border[long]), ...range(long + 1 - border[long], long + 1)])] }, long < 0 ? {} : { now: [long] })
        for (const [i, [, x]] of calls.entries()) {
          if (k === m) {
            const next = border[m - 1]
            yield draw('again', `${x} comes, but the word is complete already. ${next ? `Its end “${word.slice(0, next)}” may begin the next copy, so k falls to ${next}.` : 'None of its ends can begin the next copy, so k falls to 0.'}`, i, '–', { kept: range(0, m) }, { pair: [m - 1] })
            k = next
          }
          while (k && x !== word[k]) {
            const next = border[k - 1]
            yield draw('back', `${x} comes, not ${word[k]}. The ${k === 1 ? 'letter' : `${k} letters`} before it ${k === 1 ? 'was' : 'were'} “${word.slice(0, k)}”, the word says so. ${next ? `Its end “${word.slice(0, next)}” can stay: k falls to ${next}.` : 'Nothing of that can stay: k falls to 0.'}`, i, '–', { kept: range(0, k), bad: [k] }, { pair: [k - 1] }, next)
            k = next
          }
          out.push(x === word[k] && k + 1 === m)
          if (x !== word[k]) { yield draw(['fit', 'say'], `${x} is not ${word[0]} either, so no copy is on its way. Answer false.`, i, false, { bad: [0] }); continue }
          const whole = k + 1 === m
          yield draw(['fit', 'grow', 'say'], whole ? `${x} fits, and the word is complete. The door opens: true.` : `${x} fits. The longest copy has come ${letters(k + 1)} far. Answer false.`, i, whole, whole ? { good: range(0, m) } : { kept: range(0, k), now: [k] }, {}, k + 1)
          k++
        }
        return out
      },
      code: {
        python: `
class Door:
    def __init__(self, word):
        self.word = word
        self.border = [0] * len(word)
        self.k = k = 0
        for i in range(1, len(word)):
            while k > 0 and word[i] != word[k]:
                k = self.border[k - 1]
            if word[i] == word[k]:
                k += 1
            self.border[i] = k                       #@ table

    def hear(self, letter):
        k = self.k
        if k == len(self.word):
            k = self.border[k - 1]                   #@ again
        while k > 0 and letter != self.word[k]:      #@ back
            k = self.border[k - 1]                   #@ back
        if letter == self.word[k]:                   #@ fit
            k += 1                                   #@ grow
        self.k = k
        return k == len(self.word)                   #@ say
`,
        js: `
class Door {
  constructor(word) {
    this.word = word;
    this.border = new Array(word.length).fill(0);
    this.k = 0;
    for (let i = 1, k = 0; i < word.length; i++) {
      while (k > 0 && word[i] !== word[k]) k = this.border[k - 1];
      if (word[i] === word[k]) k++;
      this.border[i] = k;                            //@ table
    }
  }

  hear(letter) {
    let k = this.k;
    if (k === this.word.length) {
      k = this.border[k - 1];                        //@ again
    }
    while (k > 0 && letter !== this.word[k]) {       //@ back
      k = this.border[k - 1];                        //@ back
    }
    if (letter === this.word[k]) k++;                //@ fit grow
    this.k = k;
    return k === this.word.length;                   //@ say
  }
}
`,
        java: `
class Door {
  private final String word;
  private final int[] border;
  private int k = 0;

  Door(String word) {
    this.word = word;
    border = new int[word.length()];
    for (int i = 1, j = 0; i < word.length(); i++) {
      while (j > 0 && word.charAt(i) != word.charAt(j)) j = border[j - 1];
      if (word.charAt(i) == word.charAt(j)) j++;
      border[i] = j;                                 //@ table
    }
  }

  boolean hear(char letter) {
    if (k == word.length()) {
      k = border[k - 1];                             //@ again
    }
    while (k > 0 && letter != word.charAt(k)) {      //@ back
      k = border[k - 1];                             //@ back
    }
    if (letter == word.charAt(k)) k++;               //@ fit grow
    return k == word.length();                       //@ say
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

class Door {
  string word;
  vector<int> border;
  int k = 0;

 public:
  Door(const string& word) : word(word), border(word.size(), 0) {
    for (int i = 1, j = 0; i < (int)word.size(); i++) {
      while (j > 0 && word[i] != word[j]) j = border[j - 1];
      if (word[i] == word[j]) j++;
      border[i] = j;                                 //@ table
    }
  }

  bool hear(char letter) {
    if (k == (int)word.size()) {
      k = border[k - 1];                             //@ again
    }
    while (k > 0 && letter != word[k]) {             //@ back
      k = border[k - 1];                             //@ back
    }
    if (letter == word[k]) k++;                      //@ fit grow
    return k == (int)word.size();                    //@ say
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets everything after a wrong letter',
      js: `
class Door {
  constructor(word) { this.word = word; this.k = 0; this.end = 0; }
  hear(letter) {
    if (this.k === this.word.length) this.k = 0;
    if (letter !== this.word[this.k]) this.k = 0;
    if (letter === this.word[this.k]) this.k++;
    return this.k === this.word.length;
  }
}
`,
    },
    {
      name: 'Begins from nothing after the word was heard',
      js: `
class Door {
  constructor(word) { this.word = word; this.last = ''; }
  hear(letter) {
    this.last += letter;
    if (!this.last.endsWith(this.word)) return false;
    this.last = '';
    return true;
  }
}
`,
    },
    {
      name: 'Skips letters that do not fit',
      js: `
class Door {
  constructor(word) { this.word = word; this.k = 0; }
  hear(letter) {
    if (letter === this.word[this.k]) this.k++;
    if (this.k < this.word.length) return false;
    this.k = 0;
    return true;
  }
}
`,
    },
    {
      name: 'Falls back one time only',
      js: `
class Door {
  constructor(word) {
    this.word = word; this.border = [0]; this.k = 0;
    for (let i = 1, k = 0; i < word.length; i++) {
      while (k > 0 && word[i] !== word[k]) k = this.border[k - 1];
      if (word[i] === word[k]) k++;
      this.border[i] = k;
    }
  }
  hear(letter) {
    if (this.k > 0 && letter !== this.word[this.k]) this.k = this.border[this.k - 1];
    if (letter === this.word[this.k]) this.k++;
    return this.k === this.word.length;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting again from nothing', text: 'After “ee” a third e comes. The first copy has failed, but the last two e are the beginning of another one. Whoever forgets them does not open the door.', wrong: 'Forgets everything after a wrong letter', shows: { word: 'eel', calls: hears('eeel') } },
    { title: 'Clearing the memory after a hit', text: 'The last letter of one copy may be the first of the next. After the word is complete, its border stays, as after a wrong letter.', wrong: 'Begins from nothing after the word was heard', shows: { word: 'aha', calls: hears('ahaha') } },
    { title: 'Waiting patiently for the right letter', text: 'The letters have to come without a gap. A wrong letter in between ends the copy, even if the right one comes after it.', wrong: 'Skips letters that do not fit', shows: { word: 'go', calls: hears('gxo') } },
    { title: 'Falling back only once', text: 'The shorter copy may wait for a different letter as well. After “aa” a c comes: 2 falls to 1, and the second letter is no c either, so on to 0. That takes a loop.', wrong: 'Falls back one time only', shows: { word: 'aab', calls: hears('aacab') } },
  ],
  questions: [
    { q: 'How can I go back if the stream is gone?', a: 'You do not go back in the stream but in the word. If k letters fitted, the last k letters heard were the first k letters of the word. They are still written there, so nothing has to be heard again.' },
    { q: 'Can one letter take much longer than the others?', a: 'Yes. With a long word one letter may cause many steps back. Over the whole stream they are few, but one answer can be late. Whoever needs the same time for each letter works out a table before: for each k and each letter the next k.' },
    { q: 'How do I listen for several words at once?', a: 'Put the words into a tree of letters and store for each node the longest shorter ending that is in the tree too. Then one place in the tree is enough, in the same way as one number k is enough here.' },
    { q: 'What if copies must not overlap?', a: 'Set k to 0 after a hit. That is the right thing if each letter may be used for one copy only, for example when copies are cut out of a strip.' },
    { q: 'How much memory does the door need?', a: 'The word, its table and one number. That does not grow with the stream, however long people speak.' },
  ],
  related: ['how-often-does-a-word-occur', 'longest-border-of-every-beginning', 'search-with-stars-in-the-pattern', 'find-many-words-in-one-walk'],
}
