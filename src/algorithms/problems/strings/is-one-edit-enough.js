const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const without = (text, place) => text.slice(0, place) + text.slice(place + 1)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// The longer word above, the other one below it. Of a shorter one the letters from `gap` on stand one place further right.
const gapped = (word, gap) => [...word.slice(0, gap), '', ...word.slice(gap)]

export default {
  rank: 217,
  title: 'Is one edit enough',
  known: ['edit distance', 'Levenshtein distance'],
  also: ['one edit distance', 'one away', 'at most one typo'],
  level: 'medium',
  tags: ['two pointers', 'dynamic programming'],
  topics: ['dp-lcs'],
  about: 'Can one letter inserted, removed or replaced turn the first word into the second?',

  task: [
    'A name is typed in at the door, and the guest list has nearly the same one. Is it a slip of one letter, or somebody else?',
    'You get two words, `word` and `other`. One edit is: insert one letter anywhere, remove one letter, or replace one letter by another. Return true if at most one edit turns the first word into the second, else false. If both are equal already, no edit is needed, so the answer is true as well. A word may be empty.',
  ],
  call: {
    name: 'oneEditEnough',
    takes: {
      word: { type: 'string', label: 'First word', least: 0, upTo: 20000, most: 8 },
      other: { type: 'string', label: 'Second word', least: 0, upTo: 20000, most: 8 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { word: 'stream', other: 'steam' }, out: true, why: 'Without the r, “stream” is “steam”. All letters behind it move up by one place.' },
    { in: { word: 'form', other: 'from' }, out: false, why: 'The letters are the same, but o and r have changed places. That takes two edits.' },
    { in: { word: 'card', other: 'card' }, out: true, why: 'Nothing has to be changed, and that is less than one edit.' },
    { in: { word: 'plan', other: 'planet' }, out: false, why: 'Two letters are missing at the end, so one edit is not enough.' },
  ],
  limits: [
    { is: '0 to 20,000 letters in each word', so: 'A full table of edits would have 400 million cells. Building a new word for each place copies as much.' },
    { is: 'The lengths may differ by any number', so: 'One edit changes the length by one at most. If they differ by more, the answer is false at once.', met: ({ word, other }) => Math.abs(word.length - other.length) > 100 },
  ],
  hints: [
    'What do the two lengths tell you before you have looked at a single letter?',
    'Go through both words side by side to the first place where they differ. Everything in front of it is fine as it is.',
    'At that place the one edit has to happen. Which letters must then agree with which, if the lengths are equal, and which if one word is longer?',
  ],
  asks: {
    views: { word: { type: 'row', label: 'first word' }, other: { type: 'row', label: 'second word' } },
    *steps({ word, other }) {
      const draw = (say, upper = {}, lower = {}, cells = other) => ({ say, word: { cells: word, tone: upper }, other: { cells, tone: lower } })
      yield draw('You get two words. Can the first become the second with one edit?')
      yield draw('Side by side they differ at four places. But that is not what is asked.', { pair: [0, 1], bad: [2, 3, 4, 5] }, { pair: [0, 1], bad: [2, 3, 4] })
      yield draw('Take the r out of “stream”. That is one edit.', { bad: [2] }, {}, gapped(other, 2))
      yield draw('Now all letters agree. An edit moves the letters behind it, and this costs nothing.', { good: [0, 1, 3, 4, 5], bad: [2] }, { good: [0, 1, 3, 4, 5] }, gapped(other, 2))
      yield draw('Asked for is yes or no. Here the answer is true. With no edit at all it would be true too.', { good: range(0, 6) }, { good: range(0, 5) })
    },
  },
  cases: [
    { name: 'Both empty', in: { word: '', other: '' } },
    { name: 'One letter from nothing', in: { word: '', other: 'a' } },
    { name: 'Two letters from nothing', in: { word: 'ab', other: '' } },
    { name: 'First letter replaced', in: { word: 'hand', other: 'sand' } },
    { name: 'One letter put in front', in: { word: 'lack', other: 'black' } },
    { name: 'One letter taken off the end', in: { word: 'cart', other: 'car' } },
    { name: 'A double letter', in: { word: 'hoping', other: 'hopping' } },
    { name: 'The first letter moved to the end', in: { word: 'spot', other: 'pots' } },
    { name: 'Removed and replaced', in: { word: 'stream', other: 'stead' } },
    { name: 'Lengths far apart', in: { word: 'k'.repeat(150), other: 'k' } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(0, 7)) {
    const word = r.word(n, 'abc')
    let other = word
    for (let edits = r.pick([0, 1, 1, 1, 2, 2, 3]); edits; edits--) {
      const at = r.int(0, other.length), kind = r.int(0, 2), x = r.pick([...'abc'])
      if (kind === 0 && other.length < Math.max(8, n)) other = other.slice(0, at) + x + other.slice(at)
      else if (kind === 1) other = without(other, at)
      else other = other.slice(0, at) + (at < other.length ? x : '') + other.slice(at + 1)
    }
    return { word, other }
  },
  worst: (n) => ({ word: `${'a'.repeat(Math.max(0, n - 2))}bc`.slice(0, n), other: `${'a'.repeat(Math.max(0, n - 2))}cb`.slice(0, n) }),

  approaches: [
    {
      id: 'try-every-place',
      name: 'Try the edit at every place',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the length of the longer word. For each of its places new words are put together and compared, and that takes up to n steps each time.',
      idea: [
        'There are not many places for a single edit. So try them all and look whether the two words are equal afterwards.',
        'Removing a letter from one word is the same as inserting it into the other. So always remove from the longer word. If both are equally long, one letter was replaced: then leave out the letter at the same place in both words and compare the rest.',
      ],
      right: 'If one edit is enough, it happens at some place, and this place gets its turn. If the longer word has a letter too many, removing exactly this one makes both equal. If a letter was replaced, all others agree, and that shows when this place is left out in both. If no place works, no single edit does.',
      use: 'For short names and lists of spelling mistakes, where the plain way is quick enough.',
      views: { longer: { type: 'row', label: 'longer word, or the first' }, shorter: { type: 'row', label: 'the other word' } },
      *steps({ word, other }) {
        const [longer, shorter] = word.length >= other.length ? [word, other] : [other, word]
        const n = longer.length, m = shorter.length
        yield { at: n - m > 1 ? ['length', 'too-far'] : 'length', say: n - m > 1 ? `${letters(n)} and ${m}: the lengths differ by ${n - m}. One edit changes the length by one at most, so the answer is false.` : `${letters(n)} and ${m}. ${n === m ? 'Equally long, so one letter could have been replaced' : 'The longer word has one letter too many, so one must go'}.`, vars: {}, longer: { cells: longer }, shorter: { cells: shorter } }
        if (n - m > 1) return false
        if (longer === shorter) {
          yield { at: 'equal', say: 'Both words are the same. No edit is needed, so the answer is true.', vars: {}, longer: { cells: longer, tone: { good: range(0, n) } }, shorter: { cells: shorter, tone: { good: range(0, m) } } }
          return true
        }
        for (let place = 0; place < n; place++) {
          const rest = without(longer, place), partner = n === m ? without(shorter, place) : shorter, good = rest === partner
          const under = n === m ? [...shorter] : gapped(shorter, place), off = range(0, n).find((i) => i !== place && longer[i] !== under[i])
          const say = `Without ${n === m && longer[place] !== shorter[place] ? `${longer[place]} and ${shorter[place]}` : longer[place]} at place ${place}${n === m ? ' in both' : ''}: “${rest}” and “${partner}”. ${good ? 'They are equal, so the answer is true.' : `${longer[off]} and ${under[off]} differ, try the next place.`}`
          const tone = good ? { good: range(0, n).filter((i) => i !== place), gone: [place] } : { bad: [off], gone: [place] }
          yield { at: ['cut', ...(n === m ? ['both'] : []), ...(good ? ['same'] : [])], say, vars: { place }, longer: { cells: longer, tone }, shorter: { cells: under, tone } }
          if (good) return true
        }
        yield { at: 'no', say: 'At no place did a single edit help. The answer is false.', vars: {}, longer: { cells: longer, tone: {} }, shorter: { cells: shorter, tone: {} } }
        return false
      },
      code: {
        python: `
def one_edit_enough(word, other):
    longer, shorter = (word, other) if len(word) >= len(other) else (other, word)
    if len(longer) - len(shorter) > 1:                          #@ length
        return False                                            #@ too-far
    if longer == shorter:
        return True                                             #@ equal
    for place in range(len(longer)):
        rest = longer[:place] + longer[place + 1:]              #@ cut
        partner = shorter
        if len(longer) == len(shorter):
            partner = shorter[:place] + shorter[place + 1:]     #@ both
        if rest == partner:
            return True                                         #@ same
    return False                                                #@ no
`,
        js: `
function oneEditEnough(word, other) {
  const [longer, shorter] = word.length >= other.length ? [word, other] : [other, word];
  if (longer.length - shorter.length > 1) return false;         //@ length too-far
  if (longer === shorter) return true;                          //@ equal
  for (let place = 0; place < longer.length; place++) {
    const rest = longer.slice(0, place) + longer.slice(place + 1);   //@ cut
    let partner = shorter;
    if (longer.length === shorter.length) {
      partner = shorter.slice(0, place) + shorter.slice(place + 1);   //@ both
    }
    if (rest === partner) return true;                          //@ same
  }
  return false;                                                 //@ no
}
`,
        java: `
class Solution {
  static boolean oneEditEnough(String word, String other) {
    String longer = word.length() >= other.length() ? word : other;
    String shorter = word.length() >= other.length() ? other : word;
    if (longer.length() - shorter.length() > 1) return false;   //@ length too-far
    if (longer.equals(shorter)) return true;                    //@ equal
    for (int place = 0; place < longer.length(); place++) {
      String rest = longer.substring(0, place) + longer.substring(place + 1);   //@ cut
      String partner = shorter;
      if (longer.length() == shorter.length()) {
        partner = shorter.substring(0, place) + shorter.substring(place + 1);   //@ both
      }
      if (rest.equals(partner)) return true;                    //@ same
    }
    return false;                                               //@ no
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool oneEditEnough(const string& word, const string& other) {
  const string& longer = word.size() >= other.size() ? word : other;
  const string& shorter = word.size() >= other.size() ? other : word;
  if (longer.size() - shorter.size() > 1) return false;         //@ length too-far
  if (longer == shorter) return true;                           //@ equal
  for (size_t place = 0; place < longer.size(); place++) {
    string rest = longer.substr(0, place) + longer.substr(place + 1);   //@ cut
    string partner = shorter;
    if (longer.size() == shorter.size()) partner.erase(place, 1);   //@ both
    if (rest == partner) return true;                           //@ same
  }
  return false;                                                 //@ no
}
`,
      },
    },
    {
      id: 'middle-of-the-table',
      name: 'Fill only the middle of the table of edits',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three cells for each letter of the first word instead of a whole line. Only the line before is needed, so six numbers are stored.',
      idea: [
        'The general question is: how many edits turn one word into the other? For that there is a table. The cell in line i and column j says how many edits turn the first i letters of one word into the first j letters of the other.',
        'Each cell follows from three neighbours. From the upper left: both last letters are used, for free if they are equal, else for one edit. From above: remove a letter, one edit. From the left: insert a letter, one edit. The least of them counts.',
        'We only ask whether the last cell is at most 1. A cell where i and j differ by two or more needs at least two edits, so it is of no use. That leaves three cells in each line, in the middle of the table.',
      ],
      right: 'The last letters of both beginnings are either matched with each other, or one of them is removed or inserted, and all three ways are compared. So each cell holds the least number. Leaving cells out cannot spoil an answer of 0 or 1: the way to it never passes a cell with a value of 2 or more, because the numbers along a way only grow.',
      use: 'When you may need more than one edit later. For k edits fill 2k + 1 cells in each line, the rest stays the same.',
      views: { table: { type: 'grid', label: 'edits from the left word to the upper one' } },
      *steps({ word, other }) {
        const n = word.length, m = other.length, top = ['', ...other], left = ['', ...word]
        const rows = Array.from({ length: n + 1 }, () => Array(m + 1).fill(''))
        const grid = (tone = {}, arrows = []) => ({ rows, top, left, tone, arrows })
        if (Math.abs(n - m) > 1) {
          yield { at: 'length', say: `${letters(n)} and ${m}: the last cell lies too far from the middle. So more than one edit is needed, the answer is false.`, vars: {}, table: grid() }
          return false
        }
        const about = [0, 1].filter((j) => j <= m)
        for (const j of about) rows[0][j] = j
        yield { at: 'begin', say: `A cell says how many edits turn the letters so far on the left into those above. Two places off the middle it takes 2 or more, so these stay empty.`, vars: {}, table: grid({ now: about.map((j) => [0, j]) }) }
        for (let i = 1; i <= n; i++) {
          for (let j = i - 1; j <= Math.min(m, i + 1); j++) {
            const x = word[i - 1], y = other[j - 1], a = word.slice(0, i), b = other.slice(0, j)
            const read = (r, c) => (r >= 0 && c >= 0 && rows[r][c] !== '' ? rows[r][c] : 9)
            const ways = [[read(i - 1, j - 1) + (x === y ? 0 : 1), i - 1, j - 1], [read(i - 1, j) + 1, i - 1, j], [j > i - 1 ? read(i, j - 1) + 1 : 10, i, j - 1]].filter((w) => w[0] < 9)
            const best = ways.reduce((p, q) => (q[0] < p[0] ? q : p)), [value, r, c] = best
            rows[i][j] = value
            const why = r < i && c < j ? (x === y ? `both end with ${x}, so it stays at ${value} from the upper left` : `${x} and ${y} differ, replace one: ${value - 1} + 1 = ${value}`) : c === j ? `remove the ${x}: ${value - 1} from above + 1 = ${value}` : `insert the ${y}: ${value - 1} from the left + 1 = ${value}`
            yield { at: 'cell', say: `${a ? `“${a}”` : 'Nothing'} into ${b ? `“${b}”` : 'nothing'}: ${why}.`, vars: { i, j }, table: grid({ [value < 2 ? 'good' : 'bad']: [[i, j]], pair: [[r, c]] }, [[[r, c], [i, j]]]) }
          }
        }
        const last = rows[n][m]
        yield { at: 'end', say: `The last cell says ${last}. ${last < 2 ? 'One edit is enough, so the answer is true.' : 'That is more than one edit, so the answer is false.'}`, vars: {}, table: grid({ [last < 2 ? 'good' : 'bad']: [[n, m]] }) }
        return last < 2
      },
      code: {
        python: `
def one_edit_enough(word, other):
    n, m = len(word), len(other)
    if abs(n - m) > 1:
        return False                                    #@ length
    line = [9, 0, 1]                                    #@ begin
    for i in range(1, n + 1):
        following = [9, 9, 9]
        for k in range(3):
            j = i + k - 1
            if j > m:
                continue
            least = 9
            if j > 0:
                least = line[k] + (word[i - 1] != other[j - 1])   #@ cell
            if k < 2:
                least = min(least, line[k + 1] + 1)     #@ cell
            if k > 0:
                least = min(least, following[k - 1] + 1)   #@ cell
            following[k] = least
        line = following
    return line[m - n + 1] <= 1                         #@ end
`,
        js: `
function oneEditEnough(word, other) {
  const n = word.length, m = other.length;
  if (Math.abs(n - m) > 1) return false;                //@ length
  let line = [9, 0, 1];                                 //@ begin
  for (let i = 1; i <= n; i++) {
    const following = [9, 9, 9];
    for (let k = 0; k < 3; k++) {
      const j = i + k - 1;
      if (j > m) continue;
      let least = 9;
      if (j > 0) least = line[k] + (word[i - 1] === other[j - 1] ? 0 : 1);   //@ cell
      if (k < 2) least = Math.min(least, line[k + 1] + 1);   //@ cell
      if (k > 0) least = Math.min(least, following[k - 1] + 1);   //@ cell
      following[k] = least;
    }
    line = following;
  }
  return line[m - n + 1] <= 1;                          //@ end
}
`,
        java: `
class Solution {
  static boolean oneEditEnough(String word, String other) {
    int n = word.length(), m = other.length();
    if (Math.abs(n - m) > 1) return false;              //@ length
    int[] line = {9, 0, 1};                             //@ begin
    for (int i = 1; i <= n; i++) {
      int[] following = {9, 9, 9};
      for (int k = 0; k < 3; k++) {
        int j = i + k - 1;
        if (j > m) continue;
        int least = 9;
        if (j > 0) least = line[k] + (word.charAt(i - 1) == other.charAt(j - 1) ? 0 : 1);   //@ cell
        if (k < 2) least = Math.min(least, line[k + 1] + 1);   //@ cell
        if (k > 0) least = Math.min(least, following[k - 1] + 1);   //@ cell
        following[k] = least;
      }
      line = following;
    }
    return line[m - n + 1] <= 1;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

bool oneEditEnough(const string& word, const string& other) {
  int n = word.size(), m = other.size();
  if (abs(n - m) > 1) return false;                     //@ length
  vector<int> line = {9, 0, 1};                         //@ begin
  for (int i = 1; i <= n; i++) {
    vector<int> following = {9, 9, 9};
    for (int k = 0; k < 3; k++) {
      int j = i + k - 1;
      if (j > m) continue;
      int least = 9;
      if (j > 0) least = line[k] + (word[i - 1] == other[j - 1] ? 0 : 1);   //@ cell
      if (k < 2) least = min(least, line[k + 1] + 1);   //@ cell
      if (k > 0) least = min(least, following[k - 1] + 1);   //@ cell
      following[k] = least;
    }
    line = following;
  }
  return line[m - n + 1] <= 1;                          //@ end
}
`,
      },
    },
    {
      id: 'first-difference',
      name: 'Go to the first difference, compare the rest',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each letter of the longer word is looked at once, and nothing is copied. If the lengths differ by more than one, it is over at once.',
      idea: [
        'Go through both words together as long as their letters are equal. If one edit is enough at all, it can be made at the first difference.',
        'If both words are equally long, the letter was replaced. So go on one place further in both. If one word is longer, its letter is too many. So go on one place further only there.',
        'From then on every letter has to agree. A second difference means false.',
      ],
      right: 'Suppose one edit is enough. In front of the first difference nothing has to be changed. If the lengths are equal, the differing letters can only be replaced. If one word is longer by one, removing a later letter would leave this difference. And if removing an earlier one works, so does removing this one: the letters in between are then all equal to their neighbours. So one attempt at this one place decides everything.',
      use: 'The answer for this question. For two edits or more it becomes a search with several ways at each difference, and the table is better.',
      views: { longer: { type: 'row', label: 'longer word, or the first' }, shorter: { type: 'row', label: 'the other word' } },
      *steps({ word, other }) {
        const [longer, shorter] = word.length >= other.length ? [word, other] : [other, word]
        const n = longer.length, m = shorter.length
        yield { at: n - m > 1 ? ['length', 'too-far'] : 'length', say: n - m > 1 ? `The lengths are ${n} and ${m}. No single edit bridges that, so the answer is false.` : `The lengths are ${n} and ${m}. ${n === m ? 'So only replacing a letter comes into question.' : 'So one letter of the longer word has to go.'}`, vars: {}, longer: { cells: longer }, shorter: { cells: shorter } }
        if (n - m > 1) return false
        let place = 0
        while (place < m && longer[place] === shorter[place]) {
          yield { at: 'equal', say: `${longer[place]} and ${shorter[place]} are equal at place ${place}. Go on.`, vars: { place }, longer: { cells: longer, at: { place }, tone: { kept: range(0, place), good: [place] } }, shorter: { cells: shorter, tone: { kept: range(0, place), good: [place] } } }
          place++
        }
        const under = n === m ? [...shorter] : gapped(shorter, place), before = { kept: range(0, place) }
        if (place < n) yield { at: 'skip', say: place === m ? `“${shorter}” is over, only ${longer[place]} is left. This one letter is the edit.` : n === m ? `${longer[place]} and ${shorter[place]} differ. This is the edit: one was replaced by the other. Go on behind both.` : `${longer[place]} and ${shorter[place]} differ. This is the edit: the ${longer[place]} is too many. Only the longer word moves on.`, vars: { place }, longer: { cells: longer, at: { place }, tone: { ...before, bad: [place] } }, shorter: { cells: under, tone: { ...before, bad: n === m ? [place] : [] } } }
        for (let i = place + 1; i < n; i++) {
          const good = longer[i] === under[i], done = range(place + 1, i)
          yield { at: good ? 'rest' : ['rest', 'second'], say: good ? `${longer[i]} and ${under[i]} are equal${n > m ? ', now that the letters are moved' : ''}.` : `${longer[i]} and ${under[i]} differ as well. That is a second edit, so the answer is false.`, vars: { place, i }, longer: { cells: longer, at: { i }, tone: { kept: [...range(0, place), ...done], gone: [place], [good ? 'good' : 'bad']: [i] } }, shorter: { cells: under, tone: { kept: [...range(0, place), ...done], ...(n === m ? { gone: [place] } : {}), [good ? 'good' : 'bad']: [i] } } }
          if (!good) return false
        }
        yield { at: 'end', say: `${place < n ? 'There is no second difference' : 'There is no difference at all'}, so the answer is true.`, vars: {}, longer: { cells: longer, at: {}, tone: { good: range(0, n).filter((i) => i !== place), gone: place < n ? [place] : [] } }, shorter: { cells: under, tone: { good: range(0, n).filter((i) => i !== place), gone: n === m && place < n ? [place] : [] } } }
        return true
      },
      code: {
        python: `
def one_edit_enough(word, other):
    longer, shorter = (word, other) if len(word) >= len(other) else (other, word)
    n, m = len(longer), len(shorter)
    if n - m > 1:                                               #@ length
        return False                                            #@ too-far
    place = 0
    while place < m and longer[place] == shorter[place]:        #@ equal
        place += 1                                              #@ equal
    j = place + 1 if n == m else place                          #@ skip
    for i in range(place + 1, n):
        if longer[i] != shorter[j]:                             #@ rest
            return False                                        #@ second
        j += 1
    return True                                                 #@ end
`,
        js: `
function oneEditEnough(word, other) {
  const [longer, shorter] = word.length >= other.length ? [word, other] : [other, word];
  const n = longer.length, m = shorter.length;
  if (n - m > 1) return false;                                  //@ length too-far
  let place = 0;
  while (place < m && longer[place] === shorter[place]) {       //@ equal
    place++;                                                    //@ equal
  }
  let j = n === m ? place + 1 : place;                          //@ skip
  for (let i = place + 1; i < n; i++, j++) {
    if (longer[i] !== shorter[j]) return false;                 //@ rest second
  }
  return true;                                                  //@ end
}
`,
        java: `
class Solution {
  static boolean oneEditEnough(String word, String other) {
    String longer = word.length() >= other.length() ? word : other;
    String shorter = word.length() >= other.length() ? other : word;
    int n = longer.length(), m = shorter.length();
    if (n - m > 1) return false;                                //@ length too-far
    int place = 0;
    while (place < m && longer.charAt(place) == shorter.charAt(place)) {   //@ equal
      place++;                                                  //@ equal
    }
    int j = n == m ? place + 1 : place;                         //@ skip
    for (int i = place + 1; i < n; i++, j++) {
      if (longer.charAt(i) != shorter.charAt(j)) return false;   //@ rest second
    }
    return true;                                                //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool oneEditEnough(const string& word, const string& other) {
  const string& longer = word.size() >= other.size() ? word : other;
  const string& shorter = word.size() >= other.size() ? other : word;
  size_t n = longer.size(), m = shorter.size();
  if (n - m > 1) return false;                                  //@ length too-far
  size_t place = 0;
  while (place < m && longer[place] == shorter[place]) {        //@ equal
    place++;                                                    //@ equal
  }
  size_t j = n == m ? place + 1 : place;                        //@ skip
  for (size_t i = place + 1; i < n; i++, j++) {
    if (longer[i] != shorter[j]) return false;                  //@ rest second
  }
  return true;                                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the places where the letters differ',
      js: `
function oneEditEnough(word, other) {
  let edits = 0;
  for (let i = 0; i < Math.max(word.length, other.length); i++) if (word[i] !== other[i]) edits++;
  return edits <= 1;
}
`,
    },
    {
      name: 'Compares only how often each letter occurs',
      js: `
function oneEditEnough(word, other) {
  const left = new Map();
  for (const x of word) left.set(x, (left.get(x) ?? 0) + 1);
  for (const x of other) left.set(x, (left.get(x) ?? 0) - 1);
  let more = 0, less = 0;
  for (const n of left.values()) { if (n > 0) more += n; else less -= n; }
  return more <= 1 && less <= 1;
}
`,
    },
    {
      name: 'Does not look any further behind the first difference',
      js: `
function oneEditEnough(word, other) {
  if (Math.abs(word.length - other.length) > 1) return false;
  let i = 0;
  while (i < word.length && word[i] === other[i]) i++;
  return word.slice(i + 1).length <= other.length - i || word[word.length - 1] === other[other.length - 1];
}
`,
    },
    {
      name: 'Says no when both words are equal',
      js: `
function oneEditEnough(word, other) {
  if (word === other) return false;
  const [longer, shorter] = word.length >= other.length ? [word, other] : [other, word];
  if (longer.length - shorter.length > 1) return false;
  let i = 0;
  while (i < shorter.length && longer[i] === shorter[i]) i++;
  return longer.slice(i + 1) === shorter.slice(longer.length === shorter.length ? i + 1 : i);
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing place by place to the end', text: 'One letter too many moves all letters behind it. Then “stream” and “steam” seem to differ at four places, although one edit is enough. After the difference only the longer word may move on.', wrong: 'Counts the places where the letters differ', shows: { word: 'stream', other: 'steam' } },
    { title: 'Looking at the letters without their order', text: 'Two words with the same letters can be far apart. “spot” and “pots” need two edits: remove the s in front and insert it at the end.', wrong: 'Compares only how often each letter occurs', shows: { word: 'spot', other: 'pots' } },
    { title: 'Being content after the first difference', text: 'One difference is allowed, a second one is not. So the rest has to be compared up to the last letter, not only its length.', wrong: 'Does not look any further behind the first difference', shows: { word: 'hand', other: 'song' } },
    { title: 'Forgetting equal words', text: 'The task asks whether one edit is enough, not whether exactly one is needed. For equal words the answer is true. If you want exactly one, test for equality first.', wrong: 'Says no when both words are equal', shows: { word: 'card', other: 'card' } },
  ],
  questions: [
    { q: 'What is the edit distance?', a: 'The least number of letters that have to be inserted, removed or replaced to turn one word into another. It is also called Levenshtein distance. This task only asks whether it is at most 1.' },
    { q: 'How do I test for two or three edits?', a: 'With the middle of the table: for k edits fill the 2k + 1 cells around the diagonal in each line. That takes about n · k steps instead of n².' },
    { q: 'Why does swapping two neighbours count as two edits?', a: 'Because only inserting, removing and replacing are allowed here. Some spell checkers count a swap as one edit of its own. Then “form” and “from” would be one apart.' },
    { q: 'Do I have to treat inserting and removing separately?', a: 'No. A letter inserted into the first word is the same as this letter removed from the second. If you always name the longer word first, one case is left.' },
    { q: 'How do I find all words of a dictionary that are one edit away?', a: 'For short words make all versions with one edit and look each up in a hash set. For a big dictionary a trie is walked with the lines of the table, so that common beginnings are worked out once.' },
  ],
  related: ['longest-common-beginning-of-words'],
}
