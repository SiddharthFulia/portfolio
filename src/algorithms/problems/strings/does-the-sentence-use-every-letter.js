const ABC = 'abcdefghijklmnopqrstuvwxyz'
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const isAre = (xs) => (xs.length === 1 ? 'is' : 'are')
// The words of a sentence, very long ones in pieces, so that they fit into the picture.
const wordsOf = (sentence) => sentence.match(/\S{1,10}/g) ?? []
const lettersOf = (word) => [...new Set(word.toLowerCase())].filter((c) => ABC.includes(c))
const without = (c) => ABC.replace(c, '')
// The alphabet as a board of three lines, and the place of a letter on it
const BOARD = [0, 9, 18].map((k) => [...ABC.slice(k, k + 9)])
const spot = (c) => [Math.floor(ABC.indexOf(c) / 9), ABC.indexOf(c) % 9]

export default {
  rank: 5001,
  title: 'Does the sentence use every letter',
  known: ['pangram'],
  also: ['check if a sentence is a pangram', 'all letters of the alphabet'],
  level: 'easy',
  sections: ['hashing', 'bits'],
  parts: { strings: 'read-and-rewrite', hashing: 'duplicates-and-sets', bits: 'bitmasks' },
  tags: ['hash set', 'bit tricks', 'bitmask'],
  topics: ['hash-tables'],
  about: 'Find out whether a sentence contains each letter from a to z, no matter if small or capital.',

  task: [
    'A sign painter has a new style of letters and looks for one sentence that shows all of them. You get a `sentence`. Does each of the 26 letters from a to z occur in it at least once?',
    'A capital counts like the small letter, and it does not matter how often a letter comes. Spaces, commas and dots are no letters. Return `true` if all 26 are there and `false` if one or more are missing.',
  ],
  call: {
    name: 'usesEveryLetter',
    takes: { sentence: { type: 'string', label: 'Sentence', letters: 'a-zA-Z ,.', lettersSay: 'only letters from a to z, small or capital, spaces, commas and dots', least: 1, upTo: 100000, most: 60 } },
    gives: 'bool',
  },
  examples: [
    { in: { sentence: 'Javi quickly fixed my warped bronze tap hinges' }, out: true, why: 'All 26 letters are there. The only j is a capital, and that counts.' },
    { in: { sentence: 'Javi quickly fixed my warped front hinges, bit by bit.' }, out: false, why: 'This sentence is longer, but it has no z.' },
    { in: { sentence: 'No, no, no.' }, out: false, why: 'Only n and o occur. The other 24 letters are missing.' },
  ],
  limits: [
    { is: '1 to 100,000 signs', so: 'Reading the sentence a few times is quick. Copying it once for every sign would take 10 billion steps.' },
    { is: 'Letters, small and capital, spaces, commas and dots', so: 'Only 26 letters have to be remembered, however long the sentence is.' },
  ],
  hints: [
    'Imagine the alphabet on a sheet of paper. What do you do with it while you read the sentence, and what do you look for at the end?',
    'A letter that comes a second time changes nothing. Which kind of collection ignores what it already holds?',
    'Turn capitals into small letters first and skip everything that is no letter. Then a single number about the collection gives the answer.',
  ],
  asks: {
    views: { words: { type: 'items', label: 'sentence' }, board: { type: 'grid', look: 'table', label: 'letters it has to show' } },
    *steps({ sentence }) {
      const words = wordsOf(sentence)
      yield { say: 'You get a sentence. Every letter on the board should occur in it.', words: { cells: words }, board: { rows: BOARD } }
      yield { say: '“Javi” shows j, a, v and i. The capital J counts as a j.', words: { cells: words, tone: { now: [0] } }, board: { rows: BOARD, tone: { good: [...'javi'].map(spot) } } }
      yield { say: '“quickly” has an i too, but i was there already. Coming twice neither helps nor harms.', words: { cells: words, tone: { now: [1], kept: [0] } }, board: { rows: BOARD, tone: { good: [...'javquckly'].map(spot), now: [spot('i')] } } }
      yield { say: 'After the last word all 26 letters have been there. The answer is true.', words: { cells: words, tone: { good: words.map((_, i) => i) } }, board: { rows: BOARD, tone: { good: [...ABC].map(spot) } } }
      yield { say: 'If the hinges were not of bronze, there would be no z. One missing letter makes it false.', words: { cells: words.map((w) => (w === 'bronze' ? 'front' : w)) }, board: { rows: BOARD, tone: { good: [...without('z')].map(spot), bad: [spot('z')] } } }
    },
  },
  hidden: [
    { name: 'One letter', in: { sentence: 'A' }, breaks: 'A flag that starts as true and is never set to false, because the loop only looks at letters that are there.' },
    { name: 'Nothing but signs', in: { sentence: ' ., ., ' }, breaks: 'Code that expects a letter in every sentence. Here the collection stays empty.' },
    { name: 'The alphabet in capitals', in: { sentence: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' }, breaks: 'Searching for small letters without changing the capitals first. Not one of the 26 would be found.', catches: ['Looks for small letters only'] },
    { name: 'Every letter small and large', in: { sentence: 'aAbBcCdDeEfFgGhHiIjJkKlLmMnNoOpPqQrRsStTuUvVwWxXyYzZ' }, breaks: 'Taking a and A for two letters. Then 52 different ones are found, and 52 is not 26.', catches: ['Counts capital and small letters apart', 'Turns bits over with XOR'] },
    { name: 'The alphabet without its end', in: { sentence: 'abcdefghijklmnopqrstuvwxy' }, breaks: 'A loop over the alphabet that ends one letter too early and never asks for the z.', catches: ['Never asks for the z'] },
    { name: 'A dot where the n should be', in: { sentence: 'abcdefghijklm.opqrstuvwxyz' }, breaks: 'Counting the dot as a letter: there are 26 different signs here, but only 25 letters.', catches: ['Counts every different sign', 'Lets signs switch on bits'] },
    { name: 'Commas, but no l', in: { sentence: 'Six drab quartz wigs, much above for, never just joking, pay.' }, breaks: 'A shift by a negative number. A comma minus the code of a is -53, which lands on the bit of the l in JavaScript and Java.', catches: ['Lets signs switch on bits'] },
    { name: 'Many letters, few different ones', in: { sentence: 'Banana, banana, banana, banana, banana.' }, breaks: 'Counting how many letters there are. Thirty of them stand here, but only three different ones.', catches: ['Counts all letters, also those that come again'] },
    { name: 'Largest size, the last sign decides', size: 100000, make: (r, n) => ({ sentence: `${without('q')}${r.word(Math.max(0, n - 26), without('q'))}Q`.slice(-n) }), want: ({ sentence }) => sentence.length >= 26, breaks: 'Stopping one sign too early. The only q is a capital and stands at the very end.', catches: ['Looks for small letters only'] },
    { name: 'Largest size, no z', size: 100000, make: (r, n) => ({ sentence: r.word(n, `${without('z')}${without('z').toUpperCase()}  ,.`) }), want: () => false, breaks: 'Changing the whole sentence to small letters again for every sign: 100,000 times 100,000 letters.', catches: ['Never asks for the z', 'Counts every different sign'] },
    { name: 'Largest size, dots but no n', size: 100000, make: 'worst', want: () => false, breaks: 'Taking signs for letters once more. Every sign has to be read, because the n never comes.', catches: ['Lets signs switch on bits', 'Counts all letters, also those that come again'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Comparing the number of different signs with 26. Small and capital letters, the space, the comma and the dot make 55 here.', catches: ['Counts capital and small letters apart'] },
  ],
  // Nearly the whole alphabet, and in half of them exactly one letter is missing.
  random: (r, n = r.int(18, 48)) => {
    const both = (c) => (r.chance(0.3) ? c.toUpperCase() : c)
    if (n > 60) return { sentence: r.word(n, `${ABC}${ABC.toUpperCase()}   ,.`) }
    const some = r.chance(0.5) ? without(ABC[r.int(0, 25)]) : ABC
    return { sentence: r.shuffle([...some, ...r.word(Math.max(0, n - some.length), `${some}    ,.`)]).slice(0, n).map(both).join('') }
  },
  worst: (n) => ({ sentence: Array.from({ length: n }, (_, i) => (i % 9 === 8 ? ' .'[(i / 9 & 1)] : without('n')[(i * 7) % 25])).join('') }),

  approaches: [
    {
      id: 'search-each-letter',
      name: 'Search the sentence for each letter',
      time: 'O(n)', space: 'O(n)',
      cost: 'The sentence is searched 26 times, each time up to the first copy of the letter. That is at most 26 · n steps, and 26 stays the same for longer sentences. The copy in small letters takes n places.',
      idea: [
        'Go through the alphabet, not through the sentence. Is there an a? Is there a b? Every language has a search for that, which starts at the front and stops at the first hit.',
        'The first letter that is not found settles it: `false`. Turn the sentence into small letters beforehand, or each search would have to look for two signs.',
      ],
      right: 'The question is a list of 26 conditions, one for each letter, and the loop checks them one by one. If a search finds nothing, that condition fails and so does the whole. If the loop gets through, all 26 hold.',
      use: 'When it has to be short to write. Also good if you want to know which letter is missing.',
      views: { words: { type: 'items', label: 'sentence in small letters' }, board: { type: 'grid', look: 'table', label: 'letters found' } },
      *steps({ sentence }) {
        const words = wordsOf(sentence.toLowerCase()), home = (c) => words.findIndex((w) => w.includes(c)), draw = (c, tone) => ({ words: { cells: words, tone: home(c) < 0 ? {} : { now: [home(c)], gone: words.map((_, i) => i).filter((i) => i < home(c)) } }, board: { rows: BOARD, tone } })
        const upTo = (k) => [...ABC.slice(0, k)].map(spot)
        yield { at: 'begin', say: 'Write everything in small letters first. Then one search is enough for each letter.', words: { cells: words }, board: { rows: BOARD } }
        for (let k = 0, first = 0; k < 26; k++) {
          const letter = ABC[k], gone = home(letter) < 0
          if ((gone && first < k) || (!gone && (k < 2 || k % 9 === 8 || k === 25))) {
            const last = gone ? k - 1 : k, at = home(ABC[last])
            yield {
              at: 'search',
              say: last === first
                ? `${ABC[last]} is found in “${words[at]}”. ${at ? `The search ran past ${at} ${at === 1 ? 'word' : 'words'} before.` : 'Tick it and go on with the next letter.'}`
                : `${ABC[first]} to ${ABC[last]} are there too, each found by a new search from the front. Ticked: ${last + 1}.`,
              vars: { letter: ABC[last] }, ...draw(ABC[last], { good: upTo(first), now: [...ABC.slice(first, last + 1)].map(spot) }),
            }
            first = last + 1
          }
          if (gone) {
            yield { at: ['search', 'missing'], say: `${letter} is in no word. One missing letter is enough, so the answer is false.`, vars: { letter }, words: { cells: words, tone: { gone: words.map((_, i) => i) } }, board: { rows: BOARD, tone: { good: upTo(k), bad: [spot(letter)] } } }
            return false
          }
        }
        yield { at: 'end', say: 'All 26 searches had a hit. No letter is missing, so the answer is true.', words: { cells: words }, board: { rows: BOARD, tone: { good: upTo(26) } } }
        return true
      },
      code: {
        python: `
def uses_every_letter(sentence):
    small = sentence.lower()                         #@ begin
    for letter in 'abcdefghijklmnopqrstuvwxyz':
        if letter not in small:                      #@ search
            return False                             #@ missing
    return True                                      #@ end
`,
        js: `
function usesEveryLetter(sentence) {
  const small = sentence.toLowerCase();              //@ begin
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    if (!small.includes(letter)) {                   //@ search
      return false;                                  //@ missing
    }
  }
  return true;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean usesEveryLetter(String sentence) {
    String small = sentence.toLowerCase(Locale.ROOT);   //@ begin
    for (char letter = 'a'; letter <= 'z'; letter++) {
      if (small.indexOf(letter) < 0) {               //@ search
        return false;                                //@ missing
      }
    }
    return true;                                     //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

bool usesEveryLetter(const string& sentence) {
  string small;                                      //@ begin
  for (char sign : sentence) small += tolower(sign);   //@ begin
  for (char letter = 'a'; letter <= 'z'; letter++) {
    if (small.find(letter) == string::npos) {        //@ search
      return false;                                  //@ missing
    }
  }
  return true;                                       //@ end
}
`,
      },
    },
    {
      id: 'collect-in-a-set',
      name: 'Collect the letters in a set',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each sign is looked at once and put into the set in constant time. The set never holds more than 26 letters, so the memory does not grow with the sentence.',
      idea: [
        'Read the sentence once and throw every letter into a set. A set holds each value only once, so letters that come again change nothing.',
        'At the end you do not have to ask for single letters. Only how many there are counts: 26 or fewer.',
      ],
      right: 'Only letters from a to z get into the set, and there are 26 of them. So the set has 26 entries exactly when each letter has come at least once. With fewer entries at least one of them was never seen.',
      use: 'The usual way, and the one that also works when the signs are not known beforehand.',
      views: { words: { type: 'items', label: 'sentence' }, seen: { type: 'set', label: 'letters seen' } },
      *steps({ sentence }) {
        const words = wordsOf(sentence), seen = new Set()
        yield { at: 'begin', say: 'Read the sentence once, from left to right. No letter has been seen yet.', words: { cells: words }, seen: { cells: [] } }
        for (const [i, word] of words.entries()) {
          const own = lettersOf(word), fresh = own.filter((c) => !seen.has(c)), old = own.filter((c) => seen.has(c))
          fresh.forEach((c) => seen.add(c))
          const say = !own.length ? `“${word}” holds no letter, so nothing goes into the set.` : !fresh.length ? `“${word}” brings nothing new. The set stays as it is.` : `“${word}”: ${listed(fresh)} ${isAre(fresh)} new.${old.length ? ` ${listed(old)} ${isAre(old)} in the set already.` : ''}`
          yield { at: own.length ? ['look', 'add'] : 'look', say, vars: { size: seen.size }, words: { cells: words, tone: { now: [i], kept: words.map((_, j) => j).filter((j) => j < i) } }, seen: { cells: seen, tone: { good: fresh, pair: old } } }
        }
        const missing = 26 - seen.size
        yield { at: 'end', say: missing ? `The set holds ${seen.size} different ${seen.size === 1 ? 'letter' : 'letters'}, so ${missing} of the 26 ${missing === 1 ? 'is' : 'are'} missing: false.` : 'The set holds 26 letters. More than these do not exist, so none is missing: true.', vars: { size: seen.size }, words: { cells: words }, seen: { cells: seen, tone: { [missing ? 'bad' : 'good']: [...seen] } } }
        return !missing
      },
      code: {
        python: `
def uses_every_letter(sentence):
    seen = set()                                     #@ begin
    for sign in sentence.lower():
        if 'a' <= sign <= 'z':                       #@ look
            seen.add(sign)                           #@ add
    return len(seen) == 26                           #@ end
`,
        js: `
function usesEveryLetter(sentence) {
  const seen = new Set();                            //@ begin
  for (const sign of sentence.toLowerCase()) {
    if (sign >= 'a' && sign <= 'z') {                //@ look
      seen.add(sign);                                //@ add
    }
  }
  return seen.size === 26;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean usesEveryLetter(String sentence) {
    Set<Character> seen = new HashSet<>();           //@ begin
    for (int i = 0; i < sentence.length(); i++) {
      char sign = Character.toLowerCase(sentence.charAt(i));
      if (sign >= 'a' && sign <= 'z') {              //@ look
        seen.add(sign);                              //@ add
      }
    }
    return seen.size() == 26;                        //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <unordered_set>
using namespace std;

bool usesEveryLetter(const string& sentence) {
  unordered_set<char> seen;                          //@ begin
  for (char capital : sentence) {
    char sign = tolower(capital);
    if (sign >= 'a' && sign <= 'z') {                //@ look
      seen.insert(sign);                             //@ add
    }
  }
  return seen.size() == 26;                          //@ end
}
`,
      },
    },
    {
      id: 'one-bit-each',
      name: 'One bit for each letter',
      time: 'O(n)', space: 'O(1)',
      cost: 'One shift, one OR and one comparison for each letter. All that is remembered is a single whole number, and the walk ends as soon as the last letter has come.',
      idea: [
        'The set answers 26 questions with yes or no. That fits into 26 bits of one whole number: bit 0 for a, bit 1 for b, up to bit 25 for z.',
        'OR switches a bit on and leaves it on, however often the letter comes. When all 26 bits are on, the number is 2^26 - 1, and the rest of the sentence need not be read.',
      ],
      right: 'A bit can only be switched on by its own letter, and nothing ever switches it off. So at every moment the bits that are on are exactly the letters that have come. The number 2^26 - 1 is the only one with all 26 bits on and no others, so the comparison is true at the moment the last missing letter arrives, and never before.',
      use: 'When speed or memory counts, or when many sets of letters have to be compared with each other.',
      views: { words: { type: 'items', label: 'sentence' }, bits: { type: 'grid', look: 'table', label: 'one bit under each letter' } },
      *steps({ sentence }) {
        const words = wordsOf(sentence), on = new Set(), lit = (c) => { const [r, k] = spot(c); return [2 * r + 1, k] }
        const board = (tone = {}) => ({ rows: BOARD.flatMap((line) => [line, line.map((c) => (on.has(c) ? 1 : 0))]), tone })
        yield { at: 'begin', say: 'Under each letter stands its bit. All 26 are 0.', words: { cells: words }, bits: board() }
        for (const [i, word] of words.entries()) {
          const own = lettersOf(word), fresh = own.filter((c) => !on.has(c)), before = [...on], left = words.length - 1 - i
          fresh.forEach((c) => on.add(c))
          const full = on.size === 26
          const say = full ? `“${word}” switches on the last ${fresh.length === 1 ? 'bit' : `${fresh.length} bits`}. All 26 are 1, so the answer is true${left ? `, and ${left} more ${left === 1 ? 'word' : 'words'} need not be read` : ''}.`
            : !own.length ? `“${word}” holds no letter. No bit may change.` : !fresh.length ? `The bits for “${word}” are all 1 already, and OR leaves them as they are.` : `“${word}” switches on the ${fresh.length === 1 ? 'bit' : 'bits'} for ${listed(fresh)}.${fresh.length === own.length ? '' : ' The rest of it was on already.'} ${on.size} of 26 are 1.`
          yield { at: ['tick', ...(own.length ? ['bit'] : []), ...(full ? ['full'] : [])], say, words: { cells: words, tone: { now: [i], kept: words.map((_, j) => j).filter((j) => j < i), gone: full ? words.map((_, j) => j).filter((j) => j > i) : [] } }, bits: board(full ? { good: [...on].map(lit) } : { now: fresh.map(lit), good: before.map(lit) }) }
          if (full) return true
        }
        const missing = [...ABC].filter((c) => !on.has(c))
        yield { at: 'end', say: `The sentence is over, and the ${missing.length === 1 ? `bit for ${missing[0]} is` : `bits for ${missing.length} letters are`} still 0. The answer is false.`, words: { cells: words }, bits: board({ good: [...on].map(lit), bad: missing.map(lit) }) }
        return false
      },
      code: {
        python: `
def uses_every_letter(sentence):
    seen, every = 0, (1 << 26) - 1                   #@ begin
    for sign in sentence.lower():
        if 'a' <= sign <= 'z':                       #@ tick
            seen |= 1 << (ord(sign) - 97)            #@ bit
            if seen == every:
                return True                          #@ full
    return False                                     #@ end
`,
        js: `
function usesEveryLetter(sentence) {
  const small = sentence.toLowerCase();
  const every = (1 << 26) - 1;                       //@ begin
  let seen = 0;                                      //@ begin
  for (let i = 0; i < small.length; i++) {
    const place = small.charCodeAt(i) - 97;          //@ tick
    if (place >= 0 && place < 26) {                  //@ tick
      seen |= 1 << place;                            //@ bit
      if (seen === every) return true;               //@ full
    }
  }
  return false;                                      //@ end
}
`,
        java: `
class Solution {
  static boolean usesEveryLetter(String sentence) {
    int seen = 0, every = (1 << 26) - 1;             //@ begin
    for (int i = 0; i < sentence.length(); i++) {
      int place = Character.toLowerCase(sentence.charAt(i)) - 'a';   //@ tick
      if (place >= 0 && place < 26) {                //@ tick
        seen |= 1 << place;                          //@ bit
        if (seen == every) return true;              //@ full
      }
    }
    return false;                                    //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

bool usesEveryLetter(const string& sentence) {
  int seen = 0, every = (1 << 26) - 1;               //@ begin
  for (char sign : sentence) {
    int place = tolower(sign) - 'a';                 //@ tick
    if (place >= 0 && place < 26) {                  //@ tick
      seen |= 1 << place;                            //@ bit
      if (seen == every) return true;                //@ full
    }
  }
  return false;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for small letters only',
      js: `
function usesEveryLetter(sentence) {
  return [...'abcdefghijklmnopqrstuvwxyz'].every((letter) => sentence.includes(letter));
}
`,
    },
    {
      name: 'Counts every different sign',
      js: `
function usesEveryLetter(sentence) {
  return new Set(sentence.toLowerCase()).size >= 26;
}
`,
    },
    {
      name: 'Counts capital and small letters apart',
      js: `
function usesEveryLetter(sentence) {
  const seen = new Set();
  for (const sign of sentence) if (/[a-zA-Z]/.test(sign)) seen.add(sign);
  return seen.size === 26;
}
`,
    },
    {
      name: 'Counts all letters, also those that come again',
      js: `
function usesEveryLetter(sentence) {
  let count = 0;
  for (const sign of sentence) if (/[a-zA-Z]/.test(sign)) count++;
  return count >= 26;
}
`,
    },
    {
      name: 'Never asks for the z',
      js: `
function usesEveryLetter(sentence) {
  const small = sentence.toLowerCase();
  for (let code = 97; code < 122; code++) {
    if (!small.includes(String.fromCharCode(code))) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Lets signs switch on bits',
      js: `
function usesEveryLetter(sentence) {
  const every = (1 << 26) - 1;
  let seen = 0;
  for (const sign of sentence.toLowerCase()) seen |= 1 << (sign.charCodeAt(0) - 97);
  return (seen & every) === every;
}
`,
    },
    {
      name: 'Turns bits over with XOR',
      js: `
function usesEveryLetter(sentence) {
  const every = (1 << 26) - 1;
  let seen = 0;
  for (const sign of sentence.toLowerCase()) {
    if (sign >= 'a' && sign <= 'z') seen ^= 1 << (sign.charCodeAt(0) - 97);
  }
  return seen === every;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that J is a j', text: 'A sentence begins with a capital, and a rare letter may stand only there. Change the whole sentence to small letters once, before you search or collect.', wrong: 'Looks for small letters only', shows: { sentence: 'Javi quickly fixed my warped bronze tap hinges' } },
    { title: 'Putting spaces and commas into the set', text: 'If every sign goes into the set, a space and a comma stand in for two missing letters, and the size still comes out as 26 or more. Only letters may enter.', wrong: 'Counts every different sign', shows: { sentence: 'Javi quickly fixed my warped front hinges, bit by bit.' } },
    { title: 'Shifting by a negative number', text: 'The code of a dot lies 51 below that of an a. JavaScript and Java use only the last five bits of the distance, which makes 13 of it, the bit of the n. So test that it is a letter before you shift.', wrong: 'Lets signs switch on bits', shows: { sentence: 'abcdefghijklm.opqrstuvwxyz' } },
    { title: 'XOR instead of OR', text: 'XOR turns a bit over, so the second copy of a letter switches it off again. OR switches it on and leaves it on.', wrong: 'Turns bits over with XOR', shows: { sentence: 'abcdefghijklmnopqrstuvwxyza' } },
  ],
  questions: [
    { q: 'What is a sentence with every letter called?', a: 'A pangram, from the Greek words for “all” and “letter”. Type designers use such sentences to show a whole alphabet in one line.' },
    { q: 'How do I find out which letters are missing?', a: 'Go through the alphabet at the end and keep every letter that is not in the set. With bits, the missing ones are those where `every ^ seen` has a 1.' },
    { q: 'Is the first way slower, because it reads the sentence 26 times?', a: 'In the worst case yes, but only by a fixed factor. In practice most letters are found after a few words, and the built-in search is very fast.' },
    { q: 'What about letters such as ä, é or ñ?', a: 'Here they do not occur. For another alphabet write down its letters, count them, and compare the size of the set with that number. Bits still work as long as there are at most 32 letters, or 64 with a larger type.' },
  ],
  related: ['two-words-without-common-letters', 'does-a-value-occur-twice', 'build-a-word-from-given-letters', 'first-letter-that-occurs-once'],
}
