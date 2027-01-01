const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const partsOf = (version) => version.split('.').map(Number)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// How many parts of 19 digits a text of n letters is made of, at most 100
const partsIn = (n) => Math.min(100, Math.max(1, Math.floor((n + 1) / 20)))

export default {
  rank: 5002,
  title: 'Which version is newer',
  also: ['compare version numbers', 'version comparison', 'sort software versions', 'semantic version order'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { strings: 'compare-words', 'two-pointers': 'side-by-side' },
  tags: ['two pointers', 'simulation'],
  topics: [],
  about: 'Two phones show the same app with versions such as 4.0.9.1 and 4.0.10. Decide which one is newer, part by part.',

  task: [
    'Two phones have the same app, but perhaps not the same version. `first` and `second` are the two version numbers. A version is made of whole numbers with dots in between, and the number furthest left counts most.',
    'Return the version that is newer, exactly as it is written. If both stand for the same version, return `same`. Zeros in front of a number mean nothing, and a part that is not there counts as 0. So `3.12.08` and `3.12.8.0` are the same.',
  ],
  call: {
    name: 'newerVersion',
    takes: {
      first: { type: 'string', label: 'Version on the first phone', letters: '0-9.', lettersSay: 'only digits and dots', least: 1, upTo: 2000, most: 9 },
      second: { type: 'string', label: 'Version on the second phone', letters: '0-9.', lettersSay: 'only digits and dots', least: 1, upTo: 2000, most: 9 },
    },
    gives: 'string',
    valid: ({ first, second }) => {
      for (const version of [first, second]) {
        const parts = version.split('.')
        if (parts.some((part) => part === '')) return 'Between two dots, at the beginning and at the end there has to be a number.'
        if (parts.length > 100) return 'A version has at most 100 parts.'
        if (parts.some((part) => Number(part) > 1e9)) return 'A part is at most 1,000,000,000.'
      }
      return undefined
    },
  },
  examples: [
    { in: { first: '4.0.9.1', second: '4.0.10' }, out: '4.0.10', why: '4 and 0 are equal. Then 10 is more than 9, and that decides. The 1 at the end of the first version is no longer looked at.' },
    { in: { first: '3.12.08', second: '3.12.8.0' }, out: 'same', why: '08 is the number 8. The first version has no fourth part, so a 0 stands against the 0.' },
    { in: { first: '7.2', second: '7.2.0.1' }, out: '7.2.0.1', why: 'The first version goes on with 0 and 0. The fourth part is 0 against 1.' },
  ],
  limits: [
    { is: 'Each version has 1 to 100 parts', met: ({ second }) => second.split('.').length === 100, so: 'The two can have different numbers of parts. Then the shorter one goes on with zeros.' },
    { is: 'Each part is a number from 0 to 1,000,000,000', met: ({ first }) => first.split('.').some((part) => +part === 1e9), so: 'One part fits into 32 bits. All parts pressed into a single number do not.' },
    { is: 'Each version is written with 1 to 2,000 letters', so: 'Zeros in front can make a part longer than its value needs.' },
  ],
  hints: [
    'How would you explain to a child that version 1.10 comes after version 1.9? It is not the rule of the dictionary.',
    'Take the first number of both, then the second of both, and so on. Which pair settles the matter?',
    'When one version has run out of parts, go on with a 0 for it until the other one has ended too.',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first' }, second: { type: 'row', label: 'second' } },
    *steps({ first, second }) {
      const draw = (say, a = {}, b = {}) => ({ say, first: { cells: first, tone: a }, second: { cells: second, tone: b } })
      yield draw('Two phones, one app. Which of the two versions is newer?')
      yield draw('The dots cut each version into numbers. The first has the four parts 4, 0, 9 and 1.', { now: [0, 2, 4, 6], gone: [1, 3, 5] }, { now: [0, 2, 4, 5], gone: [1, 3] })
      yield draw('In a dictionary the sign 9 comes after the sign 1. That is not the question here.', { bad: [4] }, { bad: [4] })
      yield draw('1 and 0 together are the number ten, and ten is more than nine.', { pair: [4] }, { good: [4, 5] })
      yield draw('So the second version is newer, and “4.0.10” is returned as it stands there.', {}, { good: range(0, second.length) })
    },
  },
  hidden: [
    { name: 'Nothing but a zero', in: { first: '0', second: '0' }, breaks: 'Naming a winner in every case. Two equal versions have none.' },
    { name: 'One digit more', in: { first: '3.99.8', second: '3.100' }, breaks: 'Comparing signs, not numbers. The sign 9 comes after the sign 1, but 99 is less than 100.', catches: ['Compares the two texts as a dictionary does', 'Cuts at the dots, but compares text'] },
    { name: 'Zeros in front', in: { first: '6.007', second: '6.7' }, breaks: 'Comparing the parts as text. “007” and “7” look different and are the same number.', catches: ['Cuts at the dots, but compares text', 'Compares the two texts as a dictionary does'] },
    { name: 'Zeros behind', in: { first: '5', second: '5.0.0' }, breaks: 'Taking the longer version for the newer one. The two parts more are both 0.', catches: ['Takes the longer one when the rest is equal', 'Leaves out the dots', 'Compares the two texts as a dictionary does'] },
    { name: 'Something left at the end', in: { first: '8.1.0.0.2', second: '8.1' }, breaks: 'Stopping where the shorter version ends. The 2 in the fifth place is still to come.', catches: ['Stops where the shorter one ends'] },
    { name: 'The very first version', in: { first: '0', second: '0.0.0.1' }, breaks: 'Calling both the same because the first one has ended. Three parts later a 1 stands against nothing.', catches: ['Stops where the shorter one ends'] },
    { name: 'One early win, then only losses', in: { first: '2.0.1.0', second: '1.7.3.9' }, breaks: 'Going on after the first difference. The second version is ahead in three parts, and it does not help.', catches: ['Counts who is ahead in more parts'] },
    { name: 'Few parts against large ones', in: { first: '12.1000', second: '13.5' }, breaks: 'Leaving out the dots. That compares 121000 with 135, although 13 is more than 12.', catches: ['Leaves out the dots'] },
    { name: 'A part of a million', in: { first: '1.0.1000000', second: '1.1.0' }, breaks: 'Packing the parts into one number with three digits for each. The million runs over into the parts before it.', catches: ['Gives three digits to each part'] },
    { name: 'The largest part there can be', in: { first: '1000000000', second: '999999999' }, breaks: 'Comparing from the left sign by sign. A billion begins with a 1 and is still the larger number.', catches: ['Compares the two texts as a dictionary does', 'Cuts at the dots, but compares text'] },
    { name: 'Longest text, the last part decides', size: 2000, make: (r, n) => { const front = range(0, partsIn(n) - 1).map(() => String(r.int(0, 1e9)).padStart(19, '0')), rest = n - 20 * front.length; return { first: [...front, '7'.padStart(rest, '0')].join('.'), second: [...front, '8'.padStart(rest, '0')].join('.') } }, want: ({ second }) => second, breaks: 'Looking only at the first few parts, or losing digits. 99 parts are equal, and the last is 7 against 8.' },
    { name: 'Longest text, and still the same', size: 2000, make: (r, n) => { const zeros = range(0, partsIn(n) - 1).map(() => '0'.repeat(19)); return { first: '7', second: ['7'.padStart(n - 20 * zeros.length, '0'), ...zeros].join('.') } }, want: () => 'same', breaks: 'Judging by the length. 1 sign stands against 2,000, and all that is written there more is zeros.', catches: ['Takes the longer one when the rest is equal', 'Compares the two texts as a dictionary does'] },
  ],
  // Two versions with a common beginning, now and then with zeros in front or behind
  random(r, n) {
    if (n) { const part = () => String(r.int(0, 999)).padStart(3, '0'), all = range(0, Math.max(1, n >> 2)).map(part); return { first: all.join('.'), second: [...all.slice(0, -1), part()].join('.') } }
    const part = () => `${r.chance(0.15) ? '0' : ''}${r.pick([0, 0, 1, 2, 9, 10, 11])}`, front = range(0, r.int(0, 2)).map(part)
    const end = () => range(0, r.int(front.length ? 0 : 1, 2)).map(part)
    const a = [...front, ...end()], b = r.chance(0.2) ? [...a.map((x) => (r.chance(0.3) ? `0${x}` : x)), ...range(0, r.int(0, 2)).map(() => '0')] : [...front, ...end()]
    const fit = (xs) => { const text = xs.join('.'); return text.length > 9 ? fit(xs.slice(0, -1)) : text }
    return r.chance(0.5) ? { first: fit(a), second: fit(b) } : { first: fit(b), second: fit(a) }
  },
  worst(n) { const version = '12.'.repeat(Math.ceil(n / 3)).slice(0, -1); return { first: version, second: version } },

  approaches: [
    {
      id: 'two-lists',
      name: 'Cut at the dots and compare the lists',
      time: 'O(n)', space: 'O(n)',
      cost: 'n stands for the letters of both versions. They are read once to cut them, and the two lists hold at most 100 numbers each.',
      idea: [
        'Cut both texts at the dots and turn each part into a number. Then `08` becomes 8 by itself.',
        'Now go along both lists at once. Where one list has ended, take a 0.',
        'The first place where the numbers differ decides. If there is none, the versions are the same.',
      ],
      right: 'The part further left always counts more. So as long as the parts are equal nothing is decided, and as soon as two differ nothing after them can change it. Zeros that are added at the end stand for parts that are not there, so they change no version.',
      use: 'For nearly every real program. It is short, and a list of numbers can be used again, for example to sort many versions.',
      views: { mine: { type: 'row', label: 'parts of first' }, other: { type: 'row', label: 'parts of second' } },
      *steps({ first, second }) {
        const a = partsOf(first), b = partsOf(second), most = Math.max(a.length, b.length), fill = (xs, i) => [...xs, ...range(xs.length, i + 1).map(() => 0)]
        const draw = (i, ta, tb) => ({ mine: { cells: fill(a, i), tone: { kept: range(0, i), ...ta } }, other: { cells: fill(b, i), tone: { kept: range(0, i), ...tb } } })
        yield { at: 'cut', say: `Cut at the dots. As numbers the parts are ${listed(a)} on the first phone, ${listed(b)} on the second.`, vars: {}, mine: { cells: a }, other: { cells: b } }
        for (let i = 0; i < most; i++) {
          const x = a[i] ?? 0, y = b[i] ?? 0, gap = i >= a.length ? 'The first version has no part here, so it counts as 0. ' : i >= b.length ? 'The second version has no part here, so it counts as 0. ' : ''
          if (x === y) { yield { at: 'look', say: `${gap}${x} and ${y} are equal. Nothing is decided yet.`, vars: { i }, ...draw(i, { now: [i] }, { now: [i] }) }; continue }
          yield { at: 'look', say: `${gap}${x} against ${y}: here the versions differ for the first time.`, vars: { i }, ...draw(i, { now: [i] }, { now: [i] }) }
          const newer = x > y ? first : second, win = range(0, i + 1)
          yield { at: 'decide', say: `${Math.max(x, y)} is more, so “${newer}” is newer.${i < most - 1 ? ' The parts behind it no longer count.' : ''}`, vars: { i }, mine: { cells: fill(a, i), tone: { ...(x > y ? { good: win } : { pair: [i] }), gone: range(i + 1, a.length) } }, other: { cells: fill(b, i), tone: { ...(y > x ? { good: win } : { pair: [i] }), gone: range(i + 1, b.length) } } }
          return newer
        }
        yield { at: 'end', say: 'Every pair was equal, so both phones have the same version.', vars: {}, mine: { cells: fill(a, most - 1), tone: { good: range(0, most) } }, other: { cells: fill(b, most - 1), tone: { good: range(0, most) } } }
        return 'same'
      },
      code: {
        python: `
def newer_version(first, second):
    mine = [int(part) for part in first.split('.')]      #@ cut
    other = [int(part) for part in second.split('.')]    #@ cut
    for i in range(max(len(mine), len(other))):          #@ look
        a = mine[i] if i < len(mine) else 0              #@ look
        b = other[i] if i < len(other) else 0            #@ look
        if a != b:                                       #@ look
            return first if a > b else second            #@ decide
    return 'same'                                        #@ end
`,
        js: `
function newerVersion(first, second) {
  const mine = first.split('.').map(Number);             //@ cut
  const other = second.split('.').map(Number);           //@ cut
  const most = Math.max(mine.length, other.length);
  for (let i = 0; i < most; i++) {                       //@ look
    const a = i < mine.length ? mine[i] : 0;             //@ look
    const b = i < other.length ? other[i] : 0;           //@ look
    if (a !== b) {                                       //@ look
      return a > b ? first : second;                     //@ decide
    }
  }
  return 'same';                                         //@ end
}
`,
        java: `
class Solution {
  static String newerVersion(String first, String second) {
    String[] mine = first.split("\\\\.");                  //@ cut
    String[] other = second.split("\\\\.");                //@ cut
    int most = Math.max(mine.length, other.length);
    for (int i = 0; i < most; i++) {                     //@ look
      int a = i < mine.length ? Integer.parseInt(mine[i]) : 0;     //@ look
      int b = i < other.length ? Integer.parseInt(other[i]) : 0;   //@ look
      if (a != b) {                                      //@ look
        return a > b ? first : second;                   //@ decide
      }
    }
    return "same";                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

vector<int> partsOf(const string& version) {
  vector<int> parts;
  stringstream text(version);
  string part;
  while (getline(text, part, '.')) {                     //@ cut
    parts.push_back(stoi(part));                         //@ cut
  }
  return parts;
}

string newerVersion(const string& first, const string& second) {
  vector<int> mine = partsOf(first);                     //@ cut
  vector<int> other = partsOf(second);                   //@ cut
  int most = max(mine.size(), other.size());
  for (int i = 0; i < most; i++) {                       //@ look
    int a = i < (int)mine.size() ? mine[i] : 0;          //@ look
    int b = i < (int)other.size() ? other[i] : 0;        //@ look
    if (a != b) {                                        //@ look
      return a > b ? first : second;                     //@ decide
    }
  }
  return "same";                                         //@ end
}
`,
      },
    },
    {
      id: 'read-side-by-side',
      name: 'Read both texts side by side',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each letter of the two texts is read at most once, and nothing is stored except two places and two numbers.',
      idea: [
        'The lists are not needed. Put one finger on each text and read a number with both, digit by digit, until a dot or the end comes.',
        'A new digit moves the others one place to the left: the number so far times 10, plus the digit. Zeros in front leave it at 0.',
        'If a text has ended, its finger reads nothing and the number stays 0. That is just what a missing part should be.',
      ],
      right: 'After each round both fingers stand behind the same number of dots, so parts with the same place meet. They have been equal so far, otherwise the walk would be over. The round ends only when both texts have ended, so a 1 far behind in the longer version is seen too.',
      use: 'When versions are compared very often, or when memory is short. You also learn from it how a number is read from a text.',
      views: { first: { type: 'row', label: 'first' }, second: { type: 'row', label: 'second' } },
      *steps({ first, second }) {
        let i = 0, j = 0
        const upTo = (text, from) => { let end = from; while (end < text.length && text[end] !== '.') end++; return end }
        yield { at: 'begin', say: 'Put one finger on the beginning of each version.', vars: { i, j }, first: { cells: first, at: { i } }, second: { cells: second, at: { j } } }
        while (i < first.length || j < second.length) {
          const p = upTo(first, i), q = upTo(second, j), a = +first.slice(i, p), b = +second.slice(j, q)
          const row = (text, from, to, name, tone, on = to) => ({ cells: text, at: { [name]: Math.min(on, text.length) }, tone: { kept: range(0, Math.min(from, text.length)), [tone]: range(from, to) } })
          const gone = i >= first.length ? 'The first text has ended, so a stays 0. ' : j >= second.length ? 'The second text has ended, so b stays 0. ' : ''
          const marks = ['read', ...(i < p ? ['one'] : []), ...(j < q ? ['two'] : [])]
          if (a !== b) {
            const newer = a > b ? first : second
            yield { at: marks, say: `${gone}Up to the next dot or the end: ${a} and ${b}. They differ.`, vars: { i: p, j: q, a, b }, first: row(first, i, p, 'i', 'now'), second: row(second, j, q, 'j', 'now') }
            yield { at: 'decide', say: `${Math.max(a, b)} is more than ${Math.min(a, b)}, so return “${newer}”.${p < first.length || q < second.length ? ' The rest is not even read.' : ''}`, vars: { i: p, j: q, a, b }, first: { cells: first, tone: a > b ? { good: range(0, first.length) } : {} }, second: { cells: second, tone: b > a ? { good: range(0, second.length) } : {} } }
            return newer
          }
          yield { at: [...marks, 'skip'], say: `${gone}Up to the next dot or the end: ${a} and ${b}. Equal, so go on behind the dots.`, vars: { i: p + 1, j: q + 1, a, b }, first: row(first, i, p, 'i', 'now', p + 1), second: row(second, j, q, 'j', 'now', q + 1) }
          i = p + 1; j = q + 1
        }
        yield { at: 'end', say: 'Both texts have ended without a difference. It is the same version.', vars: {}, first: { cells: first, tone: { good: range(0, first.length) } }, second: { cells: second, tone: { good: range(0, second.length) } } }
        return 'same'
      },
      code: {
        python: `
def newer_version(first, second):
    i, j = 0, 0                                          #@ begin
    while i < len(first) or j < len(second):             #@ read
        a, b = 0, 0                                      #@ read
        while i < len(first) and first[i] != '.':        #@ read
            a = a * 10 + int(first[i])                   #@ one
            i += 1                                       #@ one
        while j < len(second) and second[j] != '.':      #@ read
            b = b * 10 + int(second[j])                  #@ two
            j += 1                                       #@ two
        if a != b:                                       #@ read
            return first if a > b else second            #@ decide
        i += 1                                           #@ skip
        j += 1                                           #@ skip
    return 'same'                                        #@ end
`,
        js: `
function newerVersion(first, second) {
  let i = 0, j = 0;                                      //@ begin
  while (i < first.length || j < second.length) {        //@ read
    let a = 0, b = 0;                                    //@ read
    while (i < first.length && first[i] !== '.') {       //@ read
      a = a * 10 + Number(first[i]);                     //@ one
      i++;                                               //@ one
    }
    while (j < second.length && second[j] !== '.') {     //@ read
      b = b * 10 + Number(second[j]);                    //@ two
      j++;                                               //@ two
    }
    if (a !== b) {                                       //@ read
      return a > b ? first : second;                     //@ decide
    }
    i++;                                                 //@ skip
    j++;                                                 //@ skip
  }
  return 'same';                                         //@ end
}
`,
        java: `
class Solution {
  static String newerVersion(String first, String second) {
    int i = 0, j = 0;                                    //@ begin
    while (i < first.length() || j < second.length()) {  //@ read
      int a = 0, b = 0;                                  //@ read
      while (i < first.length() && first.charAt(i) != '.') {     //@ read
        a = a * 10 + (first.charAt(i) - '0');            //@ one
        i++;                                             //@ one
      }
      while (j < second.length() && second.charAt(j) != '.') {   //@ read
        b = b * 10 + (second.charAt(j) - '0');           //@ two
        j++;                                             //@ two
      }
      if (a != b) {                                      //@ read
        return a > b ? first : second;                   //@ decide
      }
      i++;                                               //@ skip
      j++;                                               //@ skip
    }
    return "same";                                       //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string newerVersion(const string& first, const string& second) {
  size_t i = 0, j = 0;                                   //@ begin
  while (i < first.size() || j < second.size()) {        //@ read
    int a = 0, b = 0;                                    //@ read
    while (i < first.size() && first[i] != '.') {        //@ read
      a = a * 10 + (first[i] - '0');                     //@ one
      i++;                                               //@ one
    }
    while (j < second.size() && second[j] != '.') {      //@ read
      b = b * 10 + (second[j] - '0');                    //@ two
      j++;                                               //@ two
    }
    if (a != b) {                                        //@ read
      return a > b ? first : second;                     //@ decide
    }
    i++;                                                 //@ skip
    j++;                                                 //@ skip
  }
  return "same";                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares the two texts as a dictionary does',
      js: `
function newerVersion(first, second) {
  if (first === second) return 'same';
  return first > second ? first : second;
}
`,
    },
    {
      name: 'Cuts at the dots, but compares text',
      js: `
function newerVersion(first, second) {
  const mine = first.split('.'), other = second.split('.');
  for (let i = 0; i < Math.max(mine.length, other.length); i++) {
    const a = mine[i] ?? '0', b = other[i] ?? '0';
    if (a !== b) return a > b ? first : second;
  }
  return 'same';
}
`,
    },
    {
      name: 'Takes the longer one when the rest is equal',
      js: `
function newerVersion(first, second) {
  const mine = first.split('.').map(Number), other = second.split('.').map(Number);
  for (let i = 0; i < Math.min(mine.length, other.length); i++) {
    if (mine[i] !== other[i]) return mine[i] > other[i] ? first : second;
  }
  if (mine.length === other.length) return 'same';
  return mine.length > other.length ? first : second;
}
`,
    },
    {
      name: 'Stops where the shorter one ends',
      js: `
function newerVersion(first, second) {
  const mine = first.split('.').map(Number), other = second.split('.').map(Number);
  for (let i = 0; i < Math.min(mine.length, other.length); i++) {
    if (mine[i] !== other[i]) return mine[i] > other[i] ? first : second;
  }
  return 'same';
}
`,
    },
    {
      name: 'Counts who is ahead in more parts',
      js: `
function newerVersion(first, second) {
  const mine = first.split('.').map(Number), other = second.split('.').map(Number);
  let ahead = 0;
  for (let i = 0; i < Math.max(mine.length, other.length); i++) {
    ahead += Math.sign((mine[i] ?? 0) - (other[i] ?? 0));
  }
  return ahead === 0 ? 'same' : ahead > 0 ? first : second;
}
`,
    },
    {
      name: 'Leaves out the dots',
      js: `
function newerVersion(first, second) {
  const a = Number(first.split('.').join('')), b = Number(second.split('.').join(''));
  return a === b ? 'same' : a > b ? first : second;
}
`,
    },
    {
      name: 'Gives three digits to each part',
      why: 'It goes wrong only when a part has more than three digits, and real versions seldom do.',
      js: `
function newerVersion(first, second) {
  const mine = first.split('.').map(Number), other = second.split('.').map(Number);
  let a = 0n, b = 0n;
  for (let i = 0; i < Math.max(mine.length, other.length); i++) {
    a = a * 1000n + BigInt(mine[i] ?? 0);
    b = b * 1000n + BigInt(other[i] ?? 0);
  }
  return a === b ? 'same' : a > b ? first : second;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing text', text: 'Programming languages compare texts sign by sign, like a dictionary. There “4.0.9.1” comes after “4.0.10”, because the sign 9 comes after the sign 1. Turn each part into a number first.', wrong: 'Compares the two texts as a dictionary does', shows: { first: '4.0.9.1', second: '4.0.10' } },
    { title: 'Cutting, but forgetting the numbers', text: 'After cutting at the dots the parts are still texts. “08” and “8” are then different, and “10” is smaller than “9”. One call that turns the part into a number is missing.', wrong: 'Cuts at the dots, but compares text', shows: { first: '12.08', second: '12.8' } },
    { title: 'Letting the length decide', text: 'More parts do not make a version newer. 5 and 5.0.0 are the same, and only a part above 0 makes a difference.', wrong: 'Takes the longer one when the rest is equal', shows: { first: '5', second: '5.0.0' } },
    { title: 'Ending with the shorter version', text: 'In 7.2 and 7.2.0.1 the difference comes only after the shorter one has ended. Walk along to the end of the longer one.', wrong: 'Stops where the shorter one ends', shows: { first: '7.2', second: '7.2.0.1' } },
  ],
  questions: [
    { q: 'Why is version 1.10 newer than 1.9?', a: 'The dot is not a decimal point. It only separates two counters: after the ninth small step of version 1 comes the tenth one, and its name is 1.10.' },
    { q: 'Are 1.0 and 1.0.0 really the same version?', a: 'In this task yes, because missing parts count as 0. Python packages follow the same rule. Semantic versioning avoids the question: it always asks for exactly three numbers.' },
    { q: 'How do I sort a whole list of versions?', a: 'Give this comparison to the sort function. Or turn each version into a list of numbers, take away the zeros at its end, and sort the lists: most languages then compare number by number.' },
    { q: 'What about names such as 2.0-beta?', a: 'They do not occur here. In semantic versioning whatever stands behind the hyphen marks a trial version, and it comes before the finished one: 2.0.0-beta is older than 2.0.0.' },
  ],
  related: ['compare-texts-with-delete-keys', 'add-two-long-numbers', 'longest-common-beginning-of-words', 'is-it-a-subsequence', 'sort-records-by-two-keys'],
}
