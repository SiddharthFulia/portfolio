const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => (piece ? `“${piece}”` : 'nothing')
const plain = (js) => js.replace(/ *\/\/@.*$/gm, '')
const letters = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`
// Cells of the word under which a piece of the note is laid
const under = (n, piece, from) => range(0, n).map((i) => (i >= from && i < from + piece.length ? piece[i - from] : ''))

const CUT = `
function noteFits(note, password) {
  const star = note.indexOf('*');                         //@ find
  if (star < 0) {
    return note === password;                             //@ whole
  }
  const front = note.slice(0, star), back = note.slice(star + 1);  //@ cut
  if (password.length < front.length + back.length) {     //@ length
    return false;                                         //@ short
  }
  return password.startsWith(front) && password.endsWith(back);  //@ ends
}
`

export default {
  rank: 6011,
  title: 'Does a word with one star fit',
  known: ['wildcard matching'],
  also: ['pattern with a single wildcard', 'match a string with one asterisk', 'check prefix and suffix of a string'],
  level: 'easy',
  sections: ['strings', 'two-pointers'],
  parts: { 'advanced-strings': 'fuzzy-and-compression', strings: 'compare-words', 'two-pointers': 'from-both-ends' },
  tags: ['string matching', 'two pointers'],
  topics: ['arrays'],
  about: 'On a slip of paper a password is noted with a star for the part nobody should read. Can this password be the one that is meant?',

  task: [
    'Grandfather notes his passwords on slips of paper, but not in full: for some neighbouring letters he writes a single star. The star stands for any letters, for many, for one or for none at all. On some slips there is no star, and then the whole password is written there.',
    'You get the `note` with at most one `*` and a `password`. Return true if the note can stand for the whole password, and false if not. Every letter on the slip is a letter of its own in the password, so what stands in front of the star and what stands behind it cannot share one.',
  ],
  call: {
    name: 'noteFits',
    takes: {
      note: { type: 'string', label: 'Note', least: 1, upTo: 100000, most: 9, letters: 'a-z*', lettersSay: 'only small letters and one star' },
      password: { type: 'string', label: 'Password', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'bool',
    valid: ({ note }) => (note.indexOf('*') !== note.lastIndexOf('*') ? 'Note: at most one star is allowed.' : undefined),
  },
  examples: [
    { in: { note: 'mar*de', password: 'marmalade' }, out: true, why: 'The password begins with “mar” and ends with “de”. The star stands for “mala”.' },
    { in: { note: 'pap*apa', password: 'papa' }, out: false, why: 'The password begins with “pap” and ends with “apa”, but together these are six letters, and it has only four.' },
    { in: { note: 'tul*ip', password: 'tulip' }, out: true, why: 'Front and back fill the whole password. The star stands for no letter.' },
    { in: { note: 'rose', password: 'roses' }, out: false, why: 'There is no star on the slip, so the password would have to be exactly “rose”.' },
  ],
  limits: [
    { is: 'A note of 1 to 100,000 signs', so: 'Each of its letters has to be compared at most once.' },
    { is: 'A password of 1 to 100,000 letters', so: 'The letters under the star never have to be read.' },
  ],
  hints: [
    'If there is a star, what do you know for certain about the first letters of the password, and what about the last ones?',
    'Front and back must not share a letter. How long does the password have to be at least?',
    'Three questions are enough: is the password at least as long as front and back together, does it begin with the front, and does it end with the back? Without a star both texts have to be equal.',
  ],
  asks: {
    views: { note: { type: 'row', label: 'note', index: false }, password: { type: 'row', label: 'password', index: false } },
    *steps({ note, password }) {
      yield { say: 'The slip says “mar”, then a star, then “de”.', note: { cells: note, tone: { now: [3] } }, password: { cells: password } }
      yield { say: 'The password begins with “mar”, as it has to.', note: { cells: note, tone: { good: [0, 1, 2] } }, password: { cells: password, tone: { good: [0, 1, 2] } } }
      yield { say: 'And it ends with “de”.', note: { cells: note, tone: { good: [0, 1, 2, 4, 5] } }, password: { cells: password, tone: { good: [0, 1, 2, 7, 8] } } }
      yield { say: 'For the star “mala” is left. It may be anything, so the answer is true.', note: { cells: note, tone: { good: [0, 1, 2, 4, 5], pair: [3] } }, password: { cells: password, tone: { good: [0, 1, 2, 7, 8], pair: [3, 4, 5, 6] } } }
    },
  },
  hidden: [
    { name: 'Only a star', in: { note: '*', password: 'q' }, breaks: 'Stumbling over an empty front and an empty back. The star alone fits every password.' },
    { name: 'The star for nothing', in: { note: 'sun*', password: 'sun' }, breaks: 'Wanting at least one letter for the star. It may stand for none.', catches: ['Wants a letter for the star', 'Takes the star for exactly one letter'] },
    { name: 'The star for many letters', in: { note: 'c*t', password: 'chocolat' }, breaks: 'Taking the star for exactly one letter.', catches: ['Takes the star for exactly one letter'] },
    { name: 'Both parts share a letter', in: { note: 'lev*vel', password: 'level' }, breaks: 'Looking only at the beginning and the end. The v in the middle would be used twice.', catches: ['Lets front and back share letters'] },
    { name: 'The note is longer', in: { note: 'aaa*aaa', password: 'aaaa' }, breaks: 'Looking only at the beginning and the end. Both fit, but six letters do not go into four.', catches: ['Lets front and back share letters'] },
    { name: 'Letters behind the end', in: { note: 'bl*k', password: 'blinks' }, breaks: 'Being content when the back comes somewhere behind the front. After the k there is one more letter.', catches: ['Finds the back anywhere'] },
    { name: 'The back in the middle', in: { note: '*lo', password: 'colour' }, breaks: 'Searching for the back from the left. “lo” is inside, but the password ends with “ur”.', catches: ['Finds the back anywhere'] },
    { name: 'No star, one letter more', in: { note: 'moon', password: 'moons' }, breaks: 'Asking only whether the password begins with the note. Without a star nothing may be left over.', catches: ['Is content with a beginning without a star'] },
    { name: 'No star, all equal', in: { note: 'dew', password: 'dew' }, breaks: 'Expecting a star on every slip. Here the note is the password itself.' },
    { name: 'The star in front', in: { note: '*berry', password: 'blueberry' }, breaks: 'Comparing letter by letter from the left, although nothing is known about the first ones.', catches: ['Takes the star for exactly one letter'] },
    { name: 'Largest size, one letter too few', size: 100000, make: (r, n) => ({ note: `${'a'.repeat(n >> 1)}*${'a'.repeat(Math.max(1, n - (n >> 1) - 1))}`, password: 'a'.repeat(Math.max(1, n - 2)) }), want: () => false, breaks: 'Letting front and back share a letter. Everything is an a, and only the length says no.', catches: ['Lets front and back share letters'] },
    { name: 'Largest size, just long enough', size: 100000, make: (r, n) => ({ note: `${'a'.repeat(n >> 1)}*${'a'.repeat(Math.max(1, n - (n >> 1) - 1))}`, password: 'a'.repeat(n - 1) }), want: () => true, breaks: 'Asking for more letters than front and back have together. The star stands for nothing here.', catches: ['Wants a letter for the star'] },
    { name: 'Largest size, the end one too late', size: 100000, make(r, n) { const back = r.word(Math.max(1, n >> 1), 'xy'); return { note: `a*c${back}`, password: `${'a'.repeat(Math.max(1, n - back.length - 2))}c${back}z` } }, want: () => false, breaks: 'Searching for the back from the left. All 50,000 letters of it are there, and then comes one more.', catches: ['Finds the back anywhere'] },
    { name: 'Largest size, no star', size: 100000, make(r, n) { const password = r.word(n, 'uvw'); return { note: password.slice(0, n - 1), password } }, want: () => false, breaks: 'Asking only whether the password begins with the note. 99,999 letters agree and one is left over.', catches: ['Is content with a beginning without a star'] },
  ],
  random(r, n = r.int(1, 8)) {
    const alphabet = r.pick(['ab', 'ab', 'a', 'abc']), password = r.word(n, alphabet), most = n > 10 ? n : 8
    if (r.chance(0.2)) return { note: (r.chance(0.5) ? password : password.slice(0, r.int(1, n)) + r.word(r.int(0, 1), alphabet)).slice(0, most), password }
    const front = password.slice(0, r.int(0, n)), back = password.slice(r.int(0, n)), swap = (piece) => (piece && r.chance(0.2) ? piece.slice(0, -1) + r.pick([...alphabet]) : piece)
    return { note: `${swap(front).slice(0, most >> 1)}*${swap(back).slice(0, (most >> 1) - 1)}`, password }
  },

  approaches: [
    {
      id: 'cut-the-note-at-the-star',
      name: 'Cut the note at the star',
      time: 'O(n + m)', space: 'O(m)', growth: false,
      cost: 'Looking for the star and cutting reads the m signs of the note once, and comparing both parts reads them once more. Front and back are copies with up to m letters together.',
      idea: [
        'Look for the star. If there is none, the note has to be the password itself.',
        'Otherwise cut the note into what stands in front of the star and what stands behind it. The password fits when it is at least as long as both together, begins with the front and ends with the back.',
      ],
      right: 'If the three conditions hold, front and back lie in the password without touching the same letter, and what is between them belongs to the star, which may be anything. The other way round, a password the note stands for always has the front at its beginning and the back at its end, one behind the other, so it is long enough.',
      use: 'In daily work, because every language has ready-made functions for beginnings and endings. Three short conditions are easy to read later.',
      views: { note: { type: 'row', label: 'note', index: false }, password: { type: 'row', label: 'password', index: false }, front: { type: 'row', label: 'front, laid at the beginning', index: false }, back: { type: 'row', label: 'back, laid at the end', index: false } },
      *steps({ note, password }) {
        const star = note.indexOf('*'), n = password.length, blank = Array(n).fill('')
        const at = (from, piece) => range(from, from + piece.length)
        yield { at: 'find', say: star < 0 ? 'There is no star on the slip.' : `The star is sign ${star + 1} of the note.`, vars: { star }, note: { cells: note, tone: star < 0 ? {} : { now: [star] } }, password: { cells: password }, front: { cells: blank }, back: { cells: blank } }
        if (star < 0) {
          const same = note === password
          yield { at: 'whole', say: `So the password has to be exactly ${quote(note)}: ${same}.`, vars: {}, note: { cells: note, tone: { [same ? 'good' : 'bad']: range(0, note.length) } }, password: { cells: password, tone: { [same ? 'good' : 'bad']: range(0, n) } } }
          return same
        }
        const front = note.slice(0, star), back = note.slice(star + 1), need = front.length + back.length
        yield { at: 'cut', say: `In front of it stands ${quote(front)}, behind it ${quote(back)}.`, vars: { front, back }, note: { cells: note, tone: { good: range(0, star), pair: at(star + 1, back) } } }
        if (n < need) {
          yield { at: ['length', 'short'], say: `Together they have ${letters(need)}, but the password has only ${n}. They would share some: false.`, vars: {}, password: { cells: password, tone: { bad: range(0, n) } } }
          return false
        }
        yield { at: 'length', say: `Together they have ${letters(need)}, and the password has ${n}. That is enough.`, vars: {}, password: { cells: password, tone: {} } }
        const begins = password.startsWith(front), ends = password.endsWith(back), from = n - back.length
        yield { at: 'ends', say: `It ${begins ? 'begins' : 'does not begin'} with ${quote(front)}${begins ? ` and ${ends ? 'ends' : 'does not end'} with ${quote(back)}` : ''}: ${begins && ends}.`, vars: {}, password: { cells: password, tone: { [begins ? 'good' : 'bad']: range(0, front.length), ...(begins ? { [ends ? 'pair' : 'gone']: at(from, back) } : {}) } }, front: { cells: under(n, front, 0), tone: { [begins ? 'good' : 'bad']: range(0, front.length) } }, back: { cells: under(n, back, from), tone: begins ? { [ends ? 'pair' : 'bad']: at(from, back) } : {} } }
        return begins && ends
      },
      code: {
        python: `
def note_fits(note, password):
    star = note.find("*")                                 #@ find
    if star < 0:
        return note == password                           #@ whole
    front, back = note[:star], note[star + 1:]            #@ cut
    if len(password) < len(front) + len(back):            #@ length
        return False                                      #@ short
    return password.startswith(front) and password.endswith(back)  #@ ends
`,
        js: CUT,
        java: `
class Solution {
  static boolean noteFits(String note, String password) {
    int star = note.indexOf('*');                         //@ find
    if (star < 0) {
      return note.equals(password);                       //@ whole
    }
    String front = note.substring(0, star), back = note.substring(star + 1);  //@ cut
    if (password.length() < front.length() + back.length()) {  //@ length
      return false;                                       //@ short
    }
    return password.startsWith(front) && password.endsWith(back);  //@ ends
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool noteFits(const string& note, const string& password) {
  const size_t star = note.find('*');                     //@ find
  if (star == string::npos) {
    return note == password;                              //@ whole
  }
  const string front = note.substr(0, star), back = note.substr(star + 1);  //@ cut
  const size_t n = password.size();                       //@ length
  if (n < front.size() + back.size()) {                   //@ length
    return false;                                         //@ short
  }
  return password.compare(0, front.size(), front) == 0    //@ ends
      && password.compare(n - back.size(), back.size(), back) == 0;  //@ ends
}
`,
      },
    },
    {
      id: 'from-both-ends-to-the-star',
      name: 'Read from both ends towards the star',
      time: 'O(m)', space: 'O(1)', growth: false,
      cost: 'Each letter of the note is compared at most once, and the walk ends at the first that differs. Nothing is copied, only two numbers are kept.',
      idea: [
        'First the lengths: a note with a star has m − 1 letters, so a shorter password cannot fit. Then put one finger on the first sign of the note and one on the last.',
        'The left finger moves to the right as long as its letter agrees with the password, counted from the front. The right finger does the same from the back. Each of them stops at the star.',
        'If both reach the star, the note fits. If the left one runs through the whole note without meeting a star, there is none, and the lengths have to be equal.',
      ],
      right: 'The letters in front of the star have fixed places counted from the beginning, those behind it have fixed places counted from the end. Each is compared with the only letter it can stand for. And since the password has at least m − 1 letters, the two walks never meet on the same one.',
      use: 'When the texts are long, when nothing should be copied, or when they come from a place where only single letters can be read.',
      views: { note: { type: 'row', label: 'note', index: false }, password: { type: 'row', label: 'password', index: false } },
      *steps({ note, password }) {
        const m = note.length, n = password.length
        yield { at: 'length', say: n < m - 1 ? `Even with a star the note has at least ${letters(m - 1)}, and the password only ${n}: false.` : `The note has ${m} signs and the password ${letters(n)}. That can fit.`, vars: {}, note: { cells: note }, password: { cells: password } }
        if (n < m - 1) return false
        const seen = [], there = []
        const tone = (list, i, name) => ({ kept: [...list], ...(i === undefined ? {} : { [name]: [i] }) })
        let left = 0
        for (; left < m && note[left] !== '*'; left++) {
          const fits = note[left] === password[left]
          yield { at: ['left', ...(fits ? [] : ['differ'])], say: fits ? `From the left: both have ${note[left]}.` : left < n ? `From the left: ${note[left]} on the slip, ${password[left]} in the password. They differ: false.` : `The password is over, but the slip has one more ${note[left]}: false.`, vars: { left }, note: { cells: note, tone: tone(seen, left, fits ? 'good' : 'bad') }, password: { cells: password, tone: tone(there, left < n ? left : undefined, fits ? 'good' : 'bad') } }
          if (!fits) return false
          seen.push(left)
          there.push(left)
        }
        if (left === m) {
          yield { at: 'whole', say: `There was no star. The note has ${letters(m)}, the password ${n}: ${m === n}.`, vars: { left }, note: { cells: note, tone: { [m === n ? 'good' : 'kept']: range(0, m) } }, password: { cells: password, tone: { [m === n ? 'good' : 'kept']: range(0, m), ...(m === n ? {} : { bad: range(m, n) }) } } }
          return m === n
        }
        for (let right = 1; note[m - right] !== '*'; right++) {
          const fits = note[m - right] === password[n - right]
          yield { at: ['right', ...(fits ? [] : ['differ'])], say: fits ? `From the right: both have ${note[m - right]}.` : `From the right: ${note[m - right]} on the slip, ${password[n - right]} in the password. They differ: false.`, vars: { right }, note: { cells: note, tone: tone(seen, m - right, fits ? 'good' : 'bad') }, password: { cells: password, tone: tone(there, n - right, fits ? 'good' : 'bad') } }
          if (!fits) return false
          seen.push(m - right)
          there.push(n - right)
        }
        const rest = range(0, n).filter((i) => !there.includes(i))
        yield { at: 'end', say: `Both fingers are at the star. For it ${rest.length ? `${quote(rest.map((i) => password[i]).join(''))} is left` : 'no letter is left'}, and that is allowed: true.`, vars: {}, note: { cells: note, tone: { good: seen, pair: [left] } }, password: { cells: password, tone: { good: there, pair: rest } } }
        return true
      },
      code: {
        python: `
def note_fits(note, password):
    m, n = len(note), len(password)                       #@ length
    if n < m - 1:                                         #@ length
        return False                                      #@ length
    left = 0
    while left < m and note[left] != "*":                 #@ left
        if left == n or note[left] != password[left]:     #@ left
            return False                                  #@ differ
        left += 1
    if left == m:
        return m == n                                     #@ whole
    right = 1
    while note[-right] != "*":                            #@ right
        if note[-right] != password[-right]:              #@ right
            return False                                  #@ differ
        right += 1
    return True                                           #@ end
`,
        js: `
function noteFits(note, password) {
  const m = note.length, n = password.length;             //@ length
  if (n < m - 1) return false;                            //@ length
  let left = 0;
  while (left < m && note[left] !== '*') {                //@ left
    if (left === n || note[left] !== password[left]) {    //@ left
      return false;                                       //@ differ
    }
    left++;
  }
  if (left === m) {
    return m === n;                                       //@ whole
  }
  let right = 1;
  while (note[m - right] !== '*') {                       //@ right
    if (note[m - right] !== password[n - right]) {        //@ right
      return false;                                       //@ differ
    }
    right++;
  }
  return true;                                            //@ end
}
`,
        java: `
class Solution {
  static boolean noteFits(String note, String password) {
    int m = note.length(), n = password.length();         //@ length
    if (n < m - 1) return false;                          //@ length
    int left = 0;
    while (left < m && note.charAt(left) != '*') {        //@ left
      if (left == n || note.charAt(left) != password.charAt(left)) {  //@ left
        return false;                                     //@ differ
      }
      left++;
    }
    if (left == m) {
      return m == n;                                      //@ whole
    }
    int right = 1;
    while (note.charAt(m - right) != '*') {               //@ right
      if (note.charAt(m - right) != password.charAt(n - right)) {  //@ right
        return false;                                     //@ differ
      }
      right++;
    }
    return true;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool noteFits(const string& note, const string& password) {
  const int m = note.size(), n = password.size();         //@ length
  if (n < m - 1) return false;                            //@ length
  int left = 0;
  while (left < m && note[left] != '*') {                 //@ left
    if (left == n || note[left] != password[left]) {      //@ left
      return false;                                       //@ differ
    }
    left++;
  }
  if (left == m) {
    return m == n;                                        //@ whole
  }
  int right = 1;
  while (note[m - right] != '*') {                        //@ right
    if (note[m - right] != password[n - right]) {         //@ right
      return false;                                       //@ differ
    }
    right++;
  }
  return true;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Lets front and back share letters', js: plain(CUT).replace('password.length < front.length + back.length', 'false') },
    { name: 'Is content with a beginning without a star', js: plain(CUT).replace('note === password', 'password.startsWith(note)') },
    { name: 'Wants a letter for the star', js: plain(CUT).replace('password.length < front', 'password.length <= front') },
    { name: 'Takes the star for exactly one letter', js: plain(CUT).replace('password.length < front', 'password.length !== 1 + front') },
    { name: 'Finds the back anywhere', js: plain(CUT).replace('password.endsWith(back)', 'password.includes(back, front.length)') },
  ],
  mistakes: [
    { title: 'Front and back on the same letters', text: 'With `pap*apa` the password “papa” begins as it should and ends as it should. But both parts lie on the two letters in the middle. Compare the lengths first: front and back together must not be longer than the password.', wrong: 'Lets front and back share letters', shows: { note: 'ab*ba', password: 'aba' } },
    { title: 'A star that needs a letter', text: 'The star may stand for nothing. So `tul*ip` fits “tulip”, and the password may be exactly as long as front and back together, one letter shorter than the note.', wrong: 'Wants a letter for the star', shows: { note: 'i*ce', password: 'ice' } },
    { title: 'Forgetting slips without a star', text: 'Without a star there is nothing that could stand for letters left over. Then the note and the password have to be equal, and a password that only begins with the note is another one.', wrong: 'Is content with a beginning without a star', shows: { note: 'pin', password: 'pine' } },
    { title: 'Looking for the back from the left', text: 'The first place at which the back is found behind the front need not be the end of the password. The back has one fixed place, counted from the end, so that is where to look.', wrong: 'Finds the back anywhere', shows: { note: 's*a', password: 'salad' } },
  ],
  questions: [
    { q: 'Why do I not have to look at the letters under the star?', a: 'Because the star allows every letter and every number of them. Once front and back have their places, whatever lies between them is right.' },
    { q: 'What changes with two or more stars?', a: 'The first part still belongs to the beginning and the last one to the end. The parts in the middle may lie anywhere between them, as long as they keep their order. Taking the first possible place for each of them, from left to right, is enough.' },
    { q: 'Can I use a ready-made pattern for this?', a: 'Yes, a star is written `.*` in most of them. But then letters with a meaning of their own have to be marked, and the pattern must cover the whole text, not only a piece. Three conditions are shorter and quicker.' },
    { q: 'Is an empty front or back a special case?', a: 'No. Every text begins and ends with the empty text, so the conditions hold by themselves. A single star fits every password.' },
  ],
  related: ['match-with-star-and-question-mark', 'search-with-stars-in-the-pattern', 'wrong-letters-at-every-place', 'find-a-word-when-jokers-stand-on-both-sides', 'match-with-repeated-letters'],
}
