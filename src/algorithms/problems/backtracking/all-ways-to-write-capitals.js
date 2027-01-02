const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isLetter = (c) => /[a-z]/i.test(c)
const flip = (c) => (isLetter(c) ? String.fromCharCode(c.charCodeAt(0) ^ 32) : c)
const some = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`

export default {
  rank: 551,
  title: 'All ways to write capitals and small letters',
  also: ['letter case permutation', 'upper and lower case combinations', 'toggle case'],
  level: 'easy',
  tags: ['backtracking', 'recursion', 'bit tricks'],
  topics: ['stacks'],
  about: 'A code has been written down without care for capitals. List every version of it that could be meant.',

  task: [
    'In a holiday flat the code for the wifi hangs on a slip of paper. The handwriting is so poor that nobody can say which letters are capitals and which are small ones.',
    '`note` holds the code as you would type it at first sight. Return every version that could be meant: each letter as a capital or as a small letter, and each digit as it is. The versions can come in any order, but each one only once.',
  ],
  call: {
    name: 'allSpellings',
    takes: { note: { type: 'string', label: 'Code on the slip', least: 1, upTo: 12, most: 4, letters: 'a-zA-Z0-9', lettersSay: 'only letters and digits' } },
    gives: 'string[]',
  },
  examples: [
    { in: { note: 'b7Rt' }, out: ['b7Rt', 'b7RT', 'b7rt', 'b7rT', 'B7Rt', 'B7RT', 'B7rt', 'B7rT'], why: 'Three letters with two forms each make 2 · 2 · 2 = 8 versions. The 7 is a 7 in all of them.' },
    { in: { note: 'Zoo' }, out: ['Zoo', 'ZoO', 'ZOo', 'ZOO', 'zoo', 'zoO', 'zOo', 'zOO'], why: 'The capital Z on the slip is no safer than the rest. And the two letters o are chosen one by one.' },
    { in: { note: '404' }, out: ['404'], why: 'No letters, no doubt.' },
  ],
  limits: [
    { is: '1 to 12 characters', so: 'With 12 letters there are 4,096 versions, and each further letter doubles their number.' },
    { is: 'Letters a to z and A to Z, digits 0 to 9', met: ({ note }) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])/.test(note) },
  ],
  hints: [
    'How many versions does one letter have, and how many has a digit? What about a letter behind a digit?',
    'You have all versions of the first three characters. What do you do with them when a fourth one follows?',
    'Suppose the letters on the right have just been through all their versions and stand there in some mixed form. Do you have to tidy them up before you change a letter further left?',
  ],
  asks: {
    views: { note: { type: 'row', label: 'code on the slip', index: false }, found: { type: 'set', label: 'versions' } },
    *steps({ note }) {
      const all = ['b7Rt', 'B7RT', 'b7rt', 'B7rt', 'b7RT', 'b7rT', 'B7Rt', 'B7rT']
      const draw = (say, tone, n, chips = {}) => ({ say, note: { cells: [...note], tone }, found: { cells: all.slice(0, n), tone: chips } })
      yield draw('The slip says b7Rt. But is the first letter a small b or a capital B? The writing does not tell.', { now: [0] }, 0)
      yield draw('Perhaps it is meant just as it looks. That is one version.', {}, 1, { good: ['b7Rt'] })
      yield draw('Perhaps all three letters are capitals.', { now: [0, 2, 3] }, 2, { good: ['B7RT'] })
      yield draw('A digit has no second form. The 7 stays a 7 and makes no new version.', { bad: [1] }, 2)
      yield draw('Three letters, two forms each: 8 versions. Return them in any order.', { good: [0, 2, 3] }, 8, { good: all })
    },
  },
  hidden: [
    { name: 'One small letter', in: { note: 'a' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One digit', in: { note: '5' }, breaks: 'Code that forks at digits as well.', catches: ['Forks at digits as well'] },
    { name: 'All capitals', in: { note: 'QZ' }, breaks: 'Code that trusts the capitals on the slip.', catches: ['Trusts the capitals on the slip', 'Changes only one letter at a time'] },
    { name: 'Digits at both ends', in: { note: '1m2' }, breaks: 'Code that forks at digits as well.', catches: ['Forks at digits as well'] },
    { name: 'The same letter twice', in: { note: 'aA' }, breaks: 'Code that changes equal letters together.', catches: ['Trusts the capitals on the slip', 'Changes only one letter at a time', 'Changes equal letters together'] },
    { name: 'Digits between letters', in: { note: 'x10y' }, breaks: 'Code that changes only one letter at a time.', catches: ['Forks at digits as well', 'Changes only one letter at a time'] },
    { name: 'First and last letter of the alphabet', in: { note: 'azAZ09' }, breaks: 'Code that changes equal letters together, or that trusts the capitals on the slip.', catches: ['Forks at digits as well', 'Trusts the capitals on the slip', 'Changes only one letter at a time', 'Changes equal letters together'] },
    { name: 'Random, size 12', size: 12, make: 'random', breaks: 'Code that changes only one letter at a time, or that changes equal letters together.', catches: ['Forks at digits as well', 'Trusts the capitals on the slip', 'Changes only one letter at a time', 'Changes equal letters together'] },
    { name: 'Hardest, size 12', size: 12, make: 'worst', breaks: 'Code that trusts the capitals on the slip, or that changes only one letter at a time.', catches: ['Trusts the capitals on the slip', 'Changes only one letter at a time'] },
  ],
  same: 'any order',
  random: (r, n = r.int(1, 4)) => ({ note: r.word(n, n > 4 ? 'abcdefgABCDEFGxyzXYZ27' : 'abkmzABKMZ379') }),
  worst: (n) => ({ note: range(0, n).map((i) => 'aBcDeFgHiJkL'[i % 12]).join('') }),

  approaches: [
    {
      id: 'copy-at-each-letter',
      name: 'Double the list at each letter',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'n is the number of characters. With each letter the list doubles, and every beginning in it is copied. The last round alone writes 2ⁿ versions of n characters, and all rounds before it together write fewer than that.',
      idea: [
        'Keep a list of all versions of the part you have read. At the start it holds one version, the empty one.',
        'When a digit comes, hang it on every version. When a letter comes, every version is needed twice: once with the small letter, once with the capital.',
      ],
      right: 'After each character the list holds every version of the part read so far, each once. A digit does not change their number. A letter splits each version into two that differ in this very place, so no two can become equal.',
      use: 'When the list is wanted as a whole and there is room for it. It needs no recursion.',
      views: { note: { type: 'row', label: 'code on the slip' }, list: { type: 'set', label: 'versions of the part read so far' } },
      *steps({ note }) {
        let list = ['']
        const draw = (at, say, tone, vars, look = {}) => ({ at, say, vars, note: { cells: [...note], tone }, list: { cells: list.map((x) => x || '-'), tone: look } })
        yield draw('begin', 'Nothing is read yet. There is one version, the empty one.', {}, { versions: 1 })
        for (let i = 0; i < note.length; i++) {
          const c = note[i], small = c.toLowerCase(), large = c.toUpperCase(), before = list.length
          list = list.flatMap((x) => (isLetter(c) ? [x + small, x + large] : [x + c]))
          yield draw(isLetter(c) ? 'letter' : 'digit', isLetter(c) ? `${large} is a letter. Copy each version once with ${small} and once with ${large}: ${before} · 2 = ${before * 2}.` : `${c} is a digit. Hang it on every version, their number stays ${before}.`, { now: [i], kept: range(0, i) }, { versions: list.length })
        }
        yield draw('end', `The note is read to its end. ${some(list.length, 'version')} in the list.`, { kept: range(0, note.length) }, { versions: list.length }, { good: list })
        return list
      },
      code: {
        python: `
def all_spellings(note):
    versions = [""]                                     #@ begin
    for c in note:
        if c.isalpha():
            versions = [v + form for v in versions for form in (c.lower(), c.upper())]   #@ letter
        else:
            versions = [v + c for v in versions]        #@ digit
    return versions                                     #@ end
`,
        js: `
function allSpellings(note) {
  let versions = [''];                                  //@ begin
  for (const c of note) {
    const small = c.toLowerCase(), large = c.toUpperCase();
    if (small !== large) {
      versions = versions.flatMap((v) => [v + small, v + large]);   //@ letter
    } else {
      versions = versions.map((v) => v + c);            //@ digit
    }
  }
  return versions;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> allSpellings(String note) {
    List<String> versions = List.of("");                //@ begin
    for (char c : note.toCharArray()) {
      List<String> longer = new ArrayList<>();
      for (String v : versions) {
        if (Character.isLetter(c)) {
          longer.add(v + Character.toLowerCase(c));     //@ letter
          longer.add(v + Character.toUpperCase(c));
        } else {
          longer.add(v + c);                            //@ digit
        }
      }
      versions = longer;
    }
    return versions;                                    //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

vector<string> allSpellings(const string& note) {
  vector<string> versions = {""};                       //@ begin
  for (char c : note) {
    vector<string> longer;
    for (const string& v : versions) {
      if (isalpha(c)) {
        longer.push_back(v + (char)tolower(c));         //@ letter
        longer.push_back(v + (char)toupper(c));
      } else {
        longer.push_back(v + c);                        //@ digit
      }
    }
    versions = longer;
  }
  return versions;                                      //@ end
}
`,
      },
    },
    {
      id: 'fork-at-letters',
      name: 'One text, a fork at each letter',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'With k letters the tree has 2ᵏ ends, and at each of them n characters are copied into the answer. Apart from the answer there is only one text and the way down, at most n deep. Each fork writes two letters.',
      idea: [
        'Take one text and go through it from left to right. At a letter the way forks: write the small form and go on, and when everything behind it is done, write the capital in the same place and go on again.',
        'At a digit there is nothing to decide, so the way goes straight on. A code with half as many letters has a tree that is far smaller, not half as large: 2⁶ instead of 2¹² ends.',
      ],
      right: 'At each letter both forms are tried, and behind each of them all versions of the rest. So every combination of forms is one way down. Two ways part at some letter and differ there, so no version comes twice.',
      use: 'The pattern for any list of choices that do not disturb each other. If each version is only to be tried and not stored, it needs hardly any room.',
      views: { text: { type: 'row', label: 'the one text', index: false }, tree: { type: 'tree', label: 'forks at letters only' }, found: { type: 'set', label: 'versions' } },
      *steps({ note }) {
        const n = note.length, text = [...note], cells = [''], kids = [[]], way = [0], done = [], found = []
        let writes = 0, forks = 0
        const draw = (at, say, i, fresh = [], look = 'now') => ({ at, say, vars: { writes }, text: { cells: [...text], tone: { [look]: i, kept: range(0, i.length ? i[0] : 0) } }, tree: { cells: [...cells], kids: kids.map((k) => [...k]), tone: { kept: [...done], [look]: way.slice(1) } }, found: { cells: [...found], tone: { good: fresh } } })
        const step = (c) => { const id = cells.push(c) - 1; kids.push([]); kids[way.at(-1)].push(id); way.push(id) }
        yield draw('begin', `Begin at the left with the text as it stands on the slip.`, [])
        function* go(i) {
          if (i === n) { found.push(text.join('')); return }
          const letter = isLetter(note[i]), last = i === n - 1
          if (letter) forks++
          for (const c of letter ? [note[i].toLowerCase(), note[i].toUpperCase()] : [note[i]]) {
            text[i] = c
            if (letter) writes++
            step(c)
            if (last) yield* go(n)
            const say = !letter ? `${c} is a digit. Nothing to decide, go straight on.` : c === note[i].toLowerCase() ? `${i ? `Next comes a letter: write` : 'The first character is a letter: write'} the small ${c}.` : `Step back to this letter and write the capital ${c}.`
            yield draw([letter ? (c === note[i].toLowerCase() ? 'small' : 'capital') : 'digit', ...(last ? ['write'] : [])], `${say}${last ? ` The end is reached, note down ${text.join('')}.` : ''}`, [i], last ? [found.at(-1)] : [], last ? 'good' : 'now')
            if (!last) yield* go(i + 1)
            done.push(way.pop())
          }
        }
        yield* go(0)
        yield draw('end', `All forks are done. ${some(found.length, 'version')}${writes ? `, and ${some(writes, 'letter')} written at ${some(forks, 'fork')}` : ''}.`, [], [...found])
        return found
      },
      code: {
        python: `
def all_spellings(note):
    text, found = list(note), []                #@ begin

    def go(i):
        if i == len(text):
            found.append("".join(text))         #@ write
            return
        if not text[i].isalpha():
            go(i + 1)                           #@ digit
            return
        text[i] = text[i].lower()               #@ small
        go(i + 1)
        text[i] = text[i].upper()               #@ capital
        go(i + 1)

    go(0)
    return found                                #@ end
`,
        js: `
function allSpellings(note) {
  const text = [...note], found = [];           //@ begin

  function go(i) {
    if (i === text.length) {
      found.push(text.join(''));                //@ write
      return;
    }
    if (text[i] >= '0' && text[i] <= '9') {
      go(i + 1);                                //@ digit
      return;
    }
    text[i] = text[i].toLowerCase();            //@ small
    go(i + 1);
    text[i] = text[i].toUpperCase();            //@ capital
    go(i + 1);
  }

  go(0);
  return found;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> allSpellings(String note) {
    List<String> found = new ArrayList<>();
    go(note.toCharArray(), 0, found);           //@ begin
    return found;                               //@ end
  }

  static void go(char[] text, int i, List<String> found) {
    if (i == text.length) {
      found.add(new String(text));              //@ write
      return;
    }
    if (Character.isDigit(text[i])) {
      go(text, i + 1, found);                   //@ digit
      return;
    }
    text[i] = Character.toLowerCase(text[i]);   //@ small
    go(text, i + 1, found);
    text[i] = Character.toUpperCase(text[i]);   //@ capital
    go(text, i + 1, found);
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

void go(string& text, size_t i, vector<string>& found) {
  if (i == text.size()) {
    found.push_back(text);                      //@ write
    return;
  }
  if (isdigit(text[i])) {
    go(text, i + 1, found);                     //@ digit
    return;
  }
  text[i] = tolower(text[i]);                   //@ small
  go(text, i + 1, found);
  text[i] = toupper(text[i]);                   //@ capital
  go(text, i + 1, found);
}

vector<string> allSpellings(string note) {
  vector<string> found;
  go(note, 0, found);                           //@ begin
  return found;                                 //@ end
}
`,
      },
    },
    {
      id: 'flip-and-leave',
      name: 'Flip one letter and never put it back',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'With k letters each version but the first needs one flip, so 2ᵏ − 1 flips instead of twice as many written letters. Copying n characters into the answer for each version is what remains.',
      idea: [
        'Behind a fork everything on the right goes through all its versions. In which form it begins does not matter, because all forms come up anyway. So nothing has to be put back.',
        'At each letter, first go on with the form that stands there. Then flip the letter, small to capital or the other way, and go on once more. The letters on the right stay as the first round has left them.',
        'In the character codes a small letter and its capital differ by exactly 32, which is one binary digit: a is 97 and A is 65. So one operation flips either form into the other.',
      ],
      right: 'Say the letters on the right run through all their versions once, whatever they look like at the start. Then with the letter in front it is the same: all versions with one form, one flip, all versions with the other form. For the last letter alone it is clear, so it holds for all.',
      use: 'When changing something is the expensive part, such as moving a piece or switching a device. Neighbours in the list differ in one letter only.',
      views: { text: { type: 'row', label: 'the one text' }, flips: { type: 'row', label: 'how often it was flipped', index: false }, found: { type: 'set', label: 'versions' } },
      *steps({ note }) {
        const n = note.length, text = [...note], flips = text.map((c) => (isLetter(c) ? 0 : '')), found = [text.join('')], letters = range(0, n).filter((i) => isLetter(note[i]))
        const draw = (at, say, i, fresh) => ({ at, say, vars: { flips: flips.reduce((a, b) => a + (b || 0), 0) }, text: { cells: [...text], tone: { now: i } }, flips: { cells: [...flips], tone: { now: i } }, found: { cells: [...found], tone: { good: fresh } } })
        yield draw(['begin', 'write'], `Go to the end without changing anything and note down ${found[0]}. ${letters.length ? 'Now every step flips one letter.' : 'There is no letter to flip.'}`, [], [found[0]])
        function* go(k) {
          if (k === letters.length) return
          yield* go(k + 1)
          const i = letters[k], old = text[i]
          text[i] = flip(old); flips[i]++; found.push(text.join(''))
          const behind = letters.length - 1 - k
          yield draw(['flip', 'write'], `${behind ? `${behind === 1 ? 'The letter' : `The ${behind} letters`} to the right of ${old} ${behind === 1 ? 'has' : 'have'} been through all forms. ` : ''}Flip ${old} to ${text[i]}${behind ? ' and leave the rest as it is' : ''}: ${found.at(-1)}.`, [i], [found.at(-1)])
          yield* go(k + 1)
        }
        yield* go(0)
        yield draw('end', `${some(found.length, 'version')} with ${some(found.length - 1, 'flip')}.${found.length > 2 ? ' Each differs from the one before it in one letter only.' : ''}`, [], [...found])
        return found
      },
      code: {
        python: `
def all_spellings(note):
    text, found = list(note), []                #@ begin

    def go(i):
        if i == len(text):
            found.append("".join(text))         #@ write
            return
        go(i + 1)
        if text[i].isalpha():
            text[i] = chr(ord(text[i]) ^ 32)    #@ flip
            go(i + 1)

    go(0)
    return found                                #@ end
`,
        js: `
function allSpellings(note) {
  const text = [...note], found = [];           //@ begin

  function go(i) {
    if (i === text.length) {
      found.push(text.join(''));                //@ write
      return;
    }
    go(i + 1);
    if (text[i] >= 'A') {
      text[i] = String.fromCharCode(text[i].charCodeAt(0) ^ 32);   //@ flip
      go(i + 1);
    }
  }

  go(0);
  return found;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> allSpellings(String note) {
    List<String> found = new ArrayList<>();
    go(note.toCharArray(), 0, found);           //@ begin
    return found;                               //@ end
  }

  static void go(char[] text, int i, List<String> found) {
    if (i == text.length) {
      found.add(new String(text));              //@ write
      return;
    }
    go(text, i + 1, found);
    if (Character.isLetter(text[i])) {
      text[i] ^= 32;                            //@ flip
      go(text, i + 1, found);
    }
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

void go(string& text, size_t i, vector<string>& found) {
  if (i == text.size()) {
    found.push_back(text);                      //@ write
    return;
  }
  go(text, i + 1, found);
  if (isalpha(text[i])) {
    text[i] ^= 32;                              //@ flip
    go(text, i + 1, found);
  }
}

vector<string> allSpellings(string note) {
  vector<string> found;
  go(note, 0, found);                           //@ begin
  return found;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forks at digits as well',
      js: `
function allSpellings(note) {
  let versions = [''];
  for (const c of note) versions = versions.flatMap((v) => [v + c.toLowerCase(), v + c.toUpperCase()]);
  return versions;
}
`,
    },
    {
      name: 'Trusts the capitals on the slip',
      js: `
function allSpellings(note) {
  let versions = [''];
  for (const c of note) versions = versions.flatMap((v) => (c >= 'a' && c <= 'z' ? [v + c, v + c.toUpperCase()] : [v + c]));
  return versions;
}
`,
    },
    {
      name: 'Changes only one letter at a time',
      js: `
function allSpellings(note) {
  const found = [note];
  for (let i = 0; i < note.length; i++) {
    if (note[i] >= 'A') found.push(note.slice(0, i) + String.fromCharCode(note.charCodeAt(i) ^ 32) + note.slice(i + 1));
  }
  return found;
}
`,
    },
    {
      name: 'Changes equal letters together',
      js: `
function allSpellings(note) {
  let versions = [note.toLowerCase()];
  for (const c of new Set(note.toLowerCase())) {
    if (c >= 'a') versions = versions.flatMap((v) => [v, v.split(c).join(c.toUpperCase())]);
  }
  return versions;
}
`,
    },
  ],
  mistakes: [
    { title: 'Making a fork at digits', text: 'The capital of 7 is 7 again. If a digit forks like a letter, every version behind it is listed twice.', wrong: 'Forks at digits as well', shows: { note: 'b7' } },
    { title: 'Believing the capitals', text: 'A letter that looks like a capital can be a small one written large. Both forms have to be tried for each letter, whatever the slip shows.', wrong: 'Trusts the capitals on the slip', shows: { note: 'Rt' } },
    { title: 'Changing single letters only', text: 'From the text on the slip one change leads to one version per letter. Versions in which two or more letters differ are missing then.', wrong: 'Changes only one letter at a time', shows: { note: 'ab' } },
    { title: 'Treating equal letters as one', text: 'In zoo the first o can be small and the second one large. Each place is a choice of its own.', wrong: 'Changes equal letters together', shows: { note: 'Zoo' } },
  ],
  questions: [
    { q: 'Why is it safe not to put the letter back?', a: 'Because nobody further up relies on it. A fork on the left only needs that all versions of the right part come up once, and that works from any starting form. In puzzles where a leftover mark blocks later ways, the step back is necessary.' },
    { q: 'What happens if I flip a digit by mistake?', a: 'The character code of 7 is 55, and with the binary digit for 32 changed it becomes 23, a control character that cannot be typed. So test for a letter before you flip.' },
    { q: 'Does it work for letters such as ä or é?', a: 'In Python, Java and JavaScript the functions for small and capital letters know most of them. In C++ `tolower` and `toupper` know only a to z, and the trick with 32 does not work in general. And some letters have no single capital: the German ß becomes SS in Python and JavaScript.' },
    { q: 'How many versions can there be at most?', a: 'Twice as many for each letter: 12 letters give 4,096, 20 letters more than a million. That is why a long code with mixed letters is hard to guess.' },
  ],
  related: ['all-selections-of-a-list', 'rows-that-change-one-bit', 'letters-on-the-number-keys', 'sums-of-all-selections'],
}
