const ABC = 'abcdefghijklmnopqrstuvwxyz'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The longest border of each beginning of the text, the way the list is made
const bordersOf = (text) => { const out = []; let k = 0; for (let i = 0; i < text.length; i++) { while (k && text[i] !== text[k]) k = out[k - 1]; if (i && text[i] === text[k]) k++; out.push(k) } return out }
// abacabadabacaba: a new letter at the places 1, 2, 4, 8 and so on, each as late as it can be forced
const doubled = (n) => { let text = ''; for (let k = 0; text.length < n; k++) text += ABC[k] + text; return text.slice(0, n) }

export default {
  rank: 5017,
  title: 'Smallest text for a table of borders',
  also: ['inverse prefix function', 'string from its border array', 'border array reconstruction', 'text from a failure table', 'smallest string with a given prefix function'],
  level: 'very hard',
  sections: ['greedy'],
  parts: { strings: 'borders-and-periods', greedy: 'best-first' },
  tags: ['string matching', 'greedy'],
  topics: ['kmp'],
  about: 'The text is lost, only the list with the longest border of every beginning is left. Find the smallest text that fits this list.',

  task: [
    'A border of a text is a piece that stands at its beginning and at its end and is shorter than the text itself. The longest border of `abcab` is `ab`, and `abc` has none.',
    'Somebody took a text of small letters and wrote a list: the length of the longest border of its first letter, of its first two letters, of its first three, and so on up to the whole text. A 0 means that there is no border. Now the text is lost, and only the list `borders` is left.',
    'Return the text that fits the list. If there are several, return the one that comes first in the dictionary. If no text fits, somebody made a mistake. Then return an empty text.',
  ],
  call: {
    name: 'textFromBorders',
    takes: { borders: { type: 'int[]', label: 'Border lengths', min: 0, max: 200000, least: 1, upTo: 200000, most: 10 } },
    gives: 'string',
  },
  examples: [
    { in: { borders: [0, 0, 1, 1, 2, 3, 0] }, out: 'abaabac', why: 'The last number is 0. An a there would make the border “abaa”, and a b the border “ab”. So c is the first letter that is possible.' },
    { in: { borders: [0, 1, 0, 1, 2, 2] }, out: 'aabaaa', why: 'The second number is 1, so the text begins with two equal letters. The last number makes the last two letters an “aa” again.' },
    { in: { borders: [0, 1, 1] }, out: '', why: 'The text begins with “aa”. For a border of 1 the third letter would have to be an a, but then “aa” is a border, and the number would be 2.' },
  ],
  limits: [
    { is: '1 to 200,000 numbers', so: 'Checking all borders again after each letter takes far too long. Every number has to be used for what it says.' },
    { is: 'Each number from 0 to 200,000', so: 'Nothing promises that the list is possible. A number can be larger than the beginning it belongs to.' },
  ],
  hints: [
    'Say the fifth number is 2. Then letters 4 and 5 are the same as letters 1 and 2. Which letter do you know by that, without any choice?',
    'At a 0 no border may come into being. A border that is there one letter earlier would grow by one if the right letter followed. Which letters are forbidden by that?',
    'The longest border has a longest border itself, and this one has one too. Where do all these lengths stand? And how can you tell in the end whether the list was possible?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text', index: false }, borders: { type: 'row', label: 'borders', index: false } },
    *steps({ borders }) {
      const n = borders.length, draw = (say, upTo, tone, now = [upTo - 1]) => ({ say, text: { cells: [...'abaabac'.slice(0, upTo)], tone }, borders: { cells: borders, tone: { now } } })
      yield draw('Only the list is given. It has 7 numbers, so the lost text had 7 letters.', 0, {}, range(0, n))
      yield draw('The third number is 1. So the first three letters begin and end with the same letter, for example in “aba”.', 3, { good: [0, 2] })
      yield draw('The fifth number is 2. “abaab” begins with “ab” and ends with “ab”.', 5, { good: [0, 1, 3, 4] })
      yield draw('The sixth number is 3. The two copies of a border may overlap, here they only touch: “aba” and “aba”.', 6, { good: range(0, 6) })
      yield draw('The last number is 0, and “abaabac” has no border at all. Every number fits.', 7, { now: [6] })
      yield draw('“babbabc” fits as well, but “abaabac” comes first in the dictionary. So that is the answer.', 7, { good: range(0, 7) }, [])
    },
  },
  hidden: [
    { name: 'One letter', in: { borders: [0] }, breaks: 'Beginning with the second letter and returning nothing. One letter has no border, and the smallest is a.' },
    { name: 'A border as long as its text', in: { borders: [1, 0] }, breaks: 'Skipping the first number because it always is 0. A single letter cannot have a border, so no text fits.' },
    { name: 'A number far too large', in: { borders: [0, 200000, 1] }, breaks: 'Reading the letter at place 200,000 of a text that has one letter so far.' },
    { name: 'Nothing but zeros', in: { borders: [0, 0, 0, 0] }, breaks: 'Taking a new letter at each 0. Only the a is forbidden here, so b may come again and again.', catches: ['A new letter at each 0', 'Only different from the letter before'] },
    { name: 'The third letter of the alphabet', in: { borders: [0, 0, 1, 0] }, breaks: 'Believing that two letters are enough. After “aba” an a makes a border, and so does a b.', catches: ['Always b at a 0'] },
    { name: 'Forbidden further down the chain', in: { borders: [0, 0, 1, 0, 1, 2, 3, 0] }, breaks: 'Forbidding only the letter behind the longest border. Behind “aba” stands a c, but behind the shorter border “a” stands a b.', catches: ['Looks only behind the longest border', 'Always b at a 0'] },
    { name: 'Up by two', in: { borders: [0, 0, 2] }, breaks: 'Copying the second letter without a look at the number before. From one place to the next a border grows by one letter at most.' },
    { name: 'A longer border is there as well', in: { borders: [0, 0, 1, 2, 1] }, breaks: 'Being content that the number is the length of some border. “ababa” has a border of 1, but also one of 3.', catches: ['Accepts a border that is not the longest', 'Trusts the list'] },
    { name: 'A run that stops growing', in: { borders: [0, 1, 2, 2] }, breaks: 'Copying the second letter after “aaa” and being content with a border of 2. “aaaa” has one of 3.', catches: ['Accepts a border that is not the longest', 'Trusts the list'] },
    { name: 'No border of this length', in: { borders: [0, 0, 1, 1, 2, 3, 3] }, breaks: 'Copying the letter and trusting the number. The third letter at the end gives “abaabaa”, and its longest border has 4 letters.', catches: ['Trusts the list'] },
    { name: 'Largest size, two letters in turn', size: 200000, make: 'worst', want: ({ borders }) => 'ab'.repeat(borders.length).slice(0, borders.length), breaks: 'Trying an a first at every place. At every second one it walks through up to 100,000 borders before it fails.', catches: ['every-letter-every-length', 'every-letter-along-the-chain'] },
    { name: 'Largest size, letters up to r', size: 200000, make: (r, n) => ({ borders: bordersOf(doubled(n)) }), want: ({ borders }) => doubled(borders.length), breaks: 'Keeping room for a few letters only. 18 of them are needed here, and the last one first at place 131,072.', catches: ['every-letter-every-length', 'Always b at a 0'] },
    { name: 'Largest size, up and down', size: 200000, make: (r, n) => { const q = Math.max(1, n >> 2), borders = bordersOf(`${'a'.repeat(q)}b${'a'.repeat(q)}`); while (borders.length < n) borders.push(borders.at(-1) ? 0 : q); return { borders } }, want: () => '', breaks: 'Leaving impossible jumps to the check at the end. Then nearly 50,000 zeros walk down the same chain of 50,000 borders.', catches: ['every-letter-every-length'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ borders: bordersOf(r.word(n, 'abc')) }), breaks: 'Writing the lost text as it was. It can have a c where a b is allowed, and then another text comes first.', catches: ['every-letter-every-length'] },
    { name: 'Largest size, last number wrong', size: 200000, make: (r, n) => { const piece = `ab${r.word(n >> 2, 'ab')}`, borders = bordersOf(piece.repeat(5).slice(0, n)); borders[n - 1] -= borders[n - 1] > 0 ? 1 : -n; return { borders } }, want: () => '', breaks: 'Stopping the check before the last number. All numbers but this one belong to a real text.', catches: ['every-letter-every-length', 'Trusts the list'] },
  ],
  // Lists of real texts, a part of them with one number changed
  random(r, n = r.int(1, 10)) {
    const abc = r.pick(['ab', 'ab', 'abc']), piece = r.word(r.int(1, Math.max(1, n >> 1)), abc)
    const text = [...(r.chance(0.4) ? r.word(n, abc) : piece.repeat(n).slice(0, n))]
    if (r.chance(0.5)) text[r.int(0, n - 1)] = r.pick(['a', 'b', 'c'])
    const borders = bordersOf(text)
    if (r.chance(0.25)) { const i = r.int(0, n - 1); borders[i] = r.int(0, Math.max(1, i)) }
    return { borders }
  },
  worst: (n) => ({ borders: range(0, n).map((i) => Math.max(0, i - 1)) }),

  approaches: [
    {
      id: 'every-letter-every-length',
      name: 'Try letters and compare both ends',
      time: 'O(n³)', space: 'O(n)',
      cost: 'For each of n places a few letters are tried. For each letter up to n lengths are tested, and comparing two pieces takes up to n steps.',
      idea: [
        'Build the text from left to right. At each place try a, then b, then c, and work out the longest border of the text you have with this letter at the end.',
        'For that, compare the first letters with the last ones for every length, and keep the longest length that agrees. The first letter of the alphabet that gives the number in the list stays. If no letter does, no text fits.',
      ],
      right: 'Letters are tried in the order of the alphabet, so each place gets the smallest one that gives its number. Could a larger letter be needed there for the sake of a later place? No: which numbers can come later depends only on the numbers before, not on the letters that were chosen for them. The third way shows why.',
      use: 'For lists of up to a few hundred numbers, and to check a quicker way.',
      views: { borders: { type: 'row', label: 'borders', index: false }, text: { type: 'row', label: 'text with the letter that is tried', index: false }, front: { type: 'row', label: 'its first letters, laid under the end', index: false } },
      *steps({ borders }) {
        const n = borders.length
        let text = ''
        for (let i = 0; i < n; i++) {
          let found = ''
          for (const letter of ABC) {
            const next = text + letter, size = bordersOf(next)[i], fits = size === borders[i], fresh = !text.includes(letter)
            const now = `${i ? `Letter ${i + 1} as ${letter}: ` : 'The first letter as a: '}${i ? (size ? `“${next}” begins and ends with “${next.slice(0, size)}”, so ${size}.` : `“${next}” has no border, so 0.`) : 'one letter alone has no border, so 0.'}`
            yield { at: ['try', 'compare', ...(size ? ['border'] : []), ...(fits ? ['keep'] : [])], say: `${now} ${fits ? 'That is the number in the list.' : `The list says ${borders[i]}.`}`, vars: { wanted: borders[i] }, borders: { cells: borders, tone: { now: [i] } }, text: { cells: next, tone: { [fits ? 'good' : 'bad']: [i] } }, front: { cells: next.slice(0, size), shift: i + 1 - size, tone: { [fits ? 'good' : 'bad']: range(0, size) } } }
            if (fits) { found = letter; break }
            if (fresh) break
          }
          if (!found) {
            yield { at: 'fail', say: `All other letters are new ones too and give the same. No letter gives ${borders[i]}, so no text fits.`, vars: { wanted: borders[i] }, borders: { cells: borders, tone: { bad: [i] } }, text: { cells: text }, front: { cells: [] } }
            return ''
          }
          text += found
        }
        yield { at: 'end', say: `Every number has its letter. The text is “${text}”.`, vars: {}, borders: { cells: borders }, text: { cells: text, tone: { good: range(0, n) } }, front: { cells: [] } }
        return text
      },
      code: {
        python: `
LETTERS = 'abcdefghijklmnopqrstuvwxyz'

def longest_border(text):
    longest = 0                                          #@ compare
    for size in range(1, len(text)):                     #@ compare
        start, same = len(text) - size, 0                #@ compare
        while same < size and text[same] == text[start + same]:   #@ compare
            same += 1
        if same == size:                                 #@ compare
            longest = size                               #@ border
    return longest                                       #@ compare

def text_from_borders(borders):
    text = ''
    for wanted in borders:                               #@ try
        found = ''                                       #@ try
        for letter in LETTERS:                           #@ try
            if longest_border(text + letter) == wanted:  #@ try
                found = letter                           #@ keep
                break                                    #@ keep
        if found == '':
            return ''                                    #@ fail
        text += found                                    #@ keep
    return text                                          #@ end
`,
        js: `
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

function longestBorder(text) {
  let longest = 0;                                       //@ compare
  for (let size = 1; size < text.length; size++) {       //@ compare
    const start = text.length - size;                    //@ compare
    let same = 0;                                        //@ compare
    while (same < size && text[same] === text[start + same]) same++;       //@ compare
    if (same === size) longest = size;                   //@ compare border
  }
  return longest;                                        //@ compare
}

function textFromBorders(borders) {
  let text = '';
  for (const wanted of borders) {                        //@ try
    let found = '';                                      //@ try
    for (const letter of LETTERS) {                      //@ try
      if (longestBorder(text + letter) === wanted) {     //@ try
        found = letter;                                  //@ keep
        break;                                           //@ keep
      }
    }
    if (found === '') return '';                         //@ fail
    text += found;                                       //@ keep
  }
  return text;                                           //@ end
}
`,
        java: `
class Solution {
  static int longestBorder(String text) {
    int longest = 0;                                     //@ compare
    for (int size = 1; size < text.length(); size++) {   //@ compare
      int start = text.length() - size, same = 0;        //@ compare
      while (same < size && text.charAt(same) == text.charAt(start + same)) same++;   //@ compare
      if (same == size) longest = size;                  //@ compare border
    }
    return longest;                                      //@ compare
  }

  static String textFromBorders(int[] borders) {
    String text = "";
    for (int wanted : borders) {                         //@ try
      String found = "";                                 //@ try
      for (char letter = 'a'; letter <= 'z'; letter++) { //@ try
        if (longestBorder(text + letter) == wanted) {    //@ try
          found = String.valueOf(letter);                //@ keep
          break;                                         //@ keep
        }
      }
      if (found.isEmpty()) return "";                    //@ fail
      text += found;                                     //@ keep
    }
    return text;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int longestBorder(const string& text) {
  int longest = 0;                                       //@ compare
  for (int size = 1; size < (int)text.size(); size++) {  //@ compare
    int start = text.size() - size, same = 0;            //@ compare
    while (same < size && text[same] == text[start + same]) same++;        //@ compare
    if (same == size) longest = size;                    //@ compare border
  }
  return longest;                                        //@ compare
}

string textFromBorders(const vector<int>& borders) {
  string text;
  for (int wanted : borders) {                           //@ try
    string found;                                        //@ try
    for (char letter = 'a'; letter <= 'z'; letter++) {   //@ try
      if (longestBorder(text + letter) == wanted) {      //@ try
        found = letter;                                  //@ keep
        break;                                           //@ keep
      }
    }
    if (found.empty()) return "";                        //@ fail
    text += found;                                       //@ keep
  }
  return text;                                           //@ end
}
`,
      },
    },
    {
      id: 'every-letter-along-the-chain',
      name: 'Try letters along the chain of borders',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of n places a few letters are tried, and each one may walk down a chain of up to n / 2 borders. The list and the text take n places each.',
      idea: [
        'The new border is an old one that has grown by one letter. So do not compare pieces. Take the longest border of the text before, and look at the letter that stands behind it at the beginning of the text.',
        'If it is the letter you try, this border grows. If not, go on with the next shorter border. That is the longest border of the longest border, and its length stands in the list as well.',
        'When no border is left, only the first letter of the text can still agree. Then the length is 1, otherwise 0.',
      ],
      right: 'Take the last letter off a border of the new text, and a border of the old text is left, or nothing. So all candidates are old borders, and the chain goes through them from long to short. The first one with the right letter behind it gives the longest new border, and that number is compared with the list.',
      use: 'When letters come one at a time and you need to know after each one whether it is allowed.',
      views: { borders: { type: 'row', label: 'borders', index: false }, text: { type: 'row', label: 'text with the letter that is tried', index: false } },
      *steps({ borders }) {
        const n = borders.length
        let text = ''
        for (let i = 0; i < n; i++) {
          let found = ''
          for (const letter of ABC) {
            const fresh = !text.includes(letter), passed = []
            let k = i ? borders[i - 1] : 0
            while (k > 0 && text[k] !== letter) { passed.push(k); k = borders[k - 1] }
            const hit = i > 0 && text[k] === letter, size = hit ? k + 1 : 0, fits = size === borders[i]
            const way = passed.length > 2 ? `Behind ${passed.length} borders stands another letter. ` : passed.length ? `${passed.map((p, q) => `${q ? 'behind' : 'Behind'} “${text.slice(0, p)}” stands ${text[p]}`).join(', ')}. ` : ''
            const end = hit ? (k ? `Behind “${text.slice(0, k)}” stands ${letter}, so it grows to ${size}.` : `The text begins with ${letter}, so 1.`) : `The text begins with ${text[0]}, not with ${letter}, so 0.`
            yield { at: ['try', ...(passed.length ? ['down'] : []), ...(hit ? ['grow'] : []), ...(fits ? ['keep'] : [])], say: `${i ? `Letter ${i + 1} as ${letter}: ${way}${end}` : 'The first letter as a: alone it has no border, so 0.'}  ${fits ? 'That fits.' : `The list says ${borders[i]}.`}`.replace('  ', ' '), vars: { wanted: borders[i] }, borders: { cells: borders, tone: { now: [i] } }, text: { cells: text + letter, tone: { [fits ? 'good' : 'bad']: [i], ...(i ? { gone: passed, pair: hit || !passed.includes(k) ? [k] : [] } : {}) } } }
            if (fits) { found = letter; break }
            if (fresh) break
          }
          if (!found) {
            yield { at: 'fail', say: `A letter that is not in the text yet always gives 0. No letter gives ${borders[i]}, so no text fits.`, vars: { wanted: borders[i] }, borders: { cells: borders, tone: { bad: [i] } }, text: { cells: text } }
            return ''
          }
          text += found
        }
        yield { at: 'end', say: `Every number has its letter. The text is “${text}”.`, vars: {}, borders: { cells: borders }, text: { cells: text, tone: { good: range(0, n) } } }
        return text
      },
      code: {
        python: `
LETTERS = 'abcdefghijklmnopqrstuvwxyz'

def text_from_borders(borders):
    text = []
    for i in range(len(borders)):                        #@ try
        found = ''                                       #@ try
        for letter in LETTERS:                           #@ try
            k = borders[i - 1] if i > 0 else 0           #@ try
            while k > 0 and text[k] != letter:           #@ try
                k = borders[k - 1]                       #@ down
            if i > 0 and text[k] == letter:              #@ try
                k += 1                                   #@ grow
            if k == borders[i]:                          #@ try
                found = letter                           #@ keep
                break                                    #@ keep
        if found == '':
            return ''                                    #@ fail
        text.append(found)                               #@ keep
    return ''.join(text)                                 #@ end
`,
        js: `
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

function textFromBorders(borders) {
  const text = [];
  for (let i = 0; i < borders.length; i++) {             //@ try
    let found = '';                                      //@ try
    for (const letter of LETTERS) {                      //@ try
      let k = i > 0 ? borders[i - 1] : 0;                //@ try
      while (k > 0 && text[k] !== letter) {              //@ try
        k = borders[k - 1];                              //@ down
      }
      if (i > 0 && text[k] === letter) {                 //@ try
        k++;                                             //@ grow
      }
      if (k === borders[i]) {                            //@ try
        found = letter;                                  //@ keep
        break;                                           //@ keep
      }
    }
    if (found === '') return '';                         //@ fail
    text.push(found);                                    //@ keep
  }
  return text.join('');                                  //@ end
}
`,
        java: `
class Solution {
  static String textFromBorders(int[] borders) {
    StringBuilder text = new StringBuilder();
    for (int i = 0; i < borders.length; i++) {           //@ try
      char found = ' ';                                  //@ try
      for (char letter = 'a'; letter <= 'z'; letter++) { //@ try
        int k = i > 0 ? borders[i - 1] : 0;              //@ try
        while (k > 0 && text.charAt(k) != letter) {      //@ try
          k = borders[k - 1];                            //@ down
        }
        if (i > 0 && text.charAt(k) == letter) {         //@ try
          k++;                                           //@ grow
        }
        if (k == borders[i]) {                           //@ try
          found = letter;                                //@ keep
          break;                                         //@ keep
        }
      }
      if (found == ' ') return "";                       //@ fail
      text.append(found);                                //@ keep
    }
    return text.toString();                              //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string textFromBorders(const vector<int>& borders) {
  string text;
  for (int i = 0; i < (int)borders.size(); i++) {        //@ try
    char found = ' ';                                    //@ try
    for (char letter = 'a'; letter <= 'z'; letter++) {   //@ try
      int k = i > 0 ? borders[i - 1] : 0;                //@ try
      while (k > 0 && text[k] != letter) {               //@ try
        k = borders[k - 1];                              //@ down
      }
      if (i > 0 && text[k] == letter) {                  //@ try
        k++;                                             //@ grow
      }
      if (k == borders[i]) {                             //@ try
        found = letter;                                  //@ keep
        break;                                           //@ keep
      }
    }
    if (found == ' ') return "";                         //@ fail
    text += found;                                       //@ keep
  }
  return text;                                           //@ end
}
`,
      },
    },
    {
      id: 'copy-forbid-check',
      name: 'Copy, forbid, and check at the end',
      time: 'O(n)', space: 'O(n)',
      cost: 'A 0 walks down a chain, but after it the border is gone, and it grows by at most one per place. So all walks together have at most n steps. A list that jumps up by more is given back at once. The check takes about 2n.',
      idea: [
        'A number b above 0 leaves no choice. The last letter of the border is the letter at place b of the text, so copy it.',
        'At a 0 no old border may grow. The letter behind each of them is forbidden, and so is the first letter of the text. Follow the chain once, collect these letters, and take the smallest one that is left.',
        'So far nobody has asked whether the list is possible. Work out the borders of the finished text and compare them with the list. One difference means that no text fits.',
      ],
      right: [
        'A letter at a 0 makes a border exactly if it stands behind an old border or at the beginning, so all letters that are left are allowed, and the smallest is the best for this place. It never spoils a later one. Later places only ask whether the letters behind two old borders are equal. The shorter one is a border of the longer one, so the list has answered that already: they are equal exactly if the longer one, with its next letter, has the shorter one plus a letter as a border.',
        'So all texts for the same list allow the same numbers afterwards. If any text fits, the one built here does.',
      ],
      use: 'For lists of any length. The same walk also counts the texts that fit: multiply the number of free letters at each 0.',
      views: { table: { type: 'grid', look: 'table', label: 'list and text' }, forbidden: { type: 'set', label: 'forbidden here' } },
      *steps({ borders }) {
        const n = borders.length, text = []
        const draw = (tone = {}, arrows = []) => ({ rows: [borders, range(0, n).map((i) => text[i] ?? '')], top: range(1, n + 1), left: ['border', 'letter'], tone, arrows })
        for (let i = 1; i <= n; i++) {
          const size = borders[i - 1], before = i > 1 ? borders[i - 2] : 0, here = [0, i - 1]
          if (size > 0 && (size >= i || size > before + 1)) {
            yield { at: ['read', 'copy', 'jump'], say: size >= i ? `Place ${i} asks for a border of ${size}. But a border is shorter than its text, so no text fits.` : `From place ${i - 1} to place ${i} the border would grow from ${before} to ${size}. One letter more can add only one, so no text fits.`, vars: { i, size }, table: draw({ bad: [here] }), forbidden: { cells: [] } }
            return ''
          }
          if (size > 0) {
            text.push(text[size - 1])
            yield { at: ['read', 'copy'], say: `Place ${i} has a border of ${size}. So its letter is the same as letter ${size}, ${text[i - 1]}.`, vars: { i, size }, table: draw({ now: [here, [1, i - 1]], pair: [[1, size - 1]] }, [[here, [1, size - 1]]]), forbidden: { cells: [] } }
            continue
          }
          const chain = []
          for (let k = before; k > 0; k = borders[k - 1]) chain.push(k)
          const taken = new Set([...chain.map((k) => text[k]), ...text.slice(0, 1)]), letter = [...ABC].find((c) => !taken.has(c))
          const old = text.join('')
          const why = i === 1 ? 'Nothing is forbidden yet' : `${chain.length > 2 ? `Behind its ${chain.length} borders stand only ${listed([...new Set(chain.map((k) => old[k]))])}` : chain.map((k, q) => `${q ? 'behind' : 'Behind'} “${old.slice(0, k)}” stands ${old[k]}`).join(', ')}${chain.length ? `, and the text begins with ${old[0]}` : `“${old}” has no border, only the first letter ${old[0]} is forbidden`}`
          text.push(letter)
          yield { at: ['read', 'board', ...(chain.length ? ['down'] : []), 'choose', ...(letter === 'a' ? [] : ['next'])], say: `Place ${i} has a 0. ${why}. Take ${letter}.`, vars: { i, size }, table: draw({ now: [here, [1, i - 1]], ...(i > 1 ? { bad: [[1, 0], ...chain.map((k) => [1, k])] } : {}) }), forbidden: { cells: [...taken].sort() } }
        }
        const word = text.join(''), real = bordersOf(word), at = real.findIndex((b, i) => b !== borders[i])
        yield { at: 'check', say: at < 0 ? `Work out the borders of “${word}”. ${n === 1 ? 'The number agrees' : `All ${n} numbers agree`}, so this is the text.` : `Work out the borders of “${word}”. At place ${at + 1} the longest one has ${real[at] || 'no'} letter${real[at] === 1 ? '' : 's'}, the list says ${borders[at]}. No text fits.`, vars: {}, table: draw(at < 0 ? { good: range(0, n).flatMap((c) => [[0, c], [1, c]]) } : { bad: [[0, at], [1, at]] }), forbidden: { cells: [] } }
        return at < 0 ? word : ''
      },
      code: {
        python: `
LETTERS = 'abcdefghijklmnopqrstuvwxyz'

def longest_borders(text):
    out, k = [], 0
    for i in range(len(text)):
        while k > 0 and text[i] != text[k]:
            k = out[k - 1]
        if i > 0 and text[i] == text[k]:
            k += 1
        out.append(k)
    return out

def text_from_borders(borders):
    border, text = [0] + borders, []
    for i in range(1, len(border)):                      #@ read
        size = border[i]                                 #@ read
        if size > 0:                                     #@ read
            if size >= i or size > border[i - 1] + 1:    #@ copy
                return ''                                #@ jump
            text.append(text[size - 1])                  #@ copy
            continue                                     #@ copy
        forbidden, k = set(text[:1]), border[i - 1]      #@ board
        while k > 0:                                     #@ board
            forbidden.add(text[k])                       #@ down
            k = border[k]                                #@ down
        letter = 0                                       #@ choose
        while LETTERS[letter] in forbidden:              #@ choose
            letter += 1                                  #@ next
        text.append(LETTERS[letter])                     #@ choose
    return ''.join(text) if longest_borders(text) == borders else ''   #@ check
`,
        js: `
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

function longestBorders(text) {
  const out = [];
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== text[k]) k = out[k - 1];
    if (i > 0 && text[i] === text[k]) k++;
    out.push(k);
  }
  return out;
}

function textFromBorders(borders) {
  const border = [0, ...borders], text = [];
  for (let i = 1; i < border.length; i++) {              //@ read
    const size = border[i];                              //@ read
    if (size > 0) {                                      //@ read
      if (size >= i || size > border[i - 1] + 1) {       //@ copy
        return '';                                       //@ jump
      }
      text.push(text[size - 1]);                         //@ copy
      continue;                                          //@ copy
    }
    const forbidden = new Set(text.slice(0, 1));         //@ board
    for (let k = border[i - 1]; k > 0; k = border[k]) {  //@ board
      forbidden.add(text[k]);                            //@ down
    }
    let letter = 0;                                      //@ choose
    while (forbidden.has(LETTERS[letter])) letter++;     //@ choose next
    text.push(LETTERS[letter]);                          //@ choose
  }
  const real = longestBorders(text);                     //@ check
  return real.every((size, i) => size === borders[i]) ? text.join('') : '';   //@ check
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestBorders(char[] text) {
    int[] out = new int[text.length];
    int k = 0;
    for (int i = 1; i < text.length; i++) {
      while (k > 0 && text[i] != text[k]) k = out[k - 1];
      if (text[i] == text[k]) k++;
      out[i] = k;
    }
    return out;
  }

  static String textFromBorders(int[] borders) {
    char[] text = new char[borders.length];
    for (int i = 1; i <= borders.length; i++) {          //@ read
      int size = borders[i - 1], before = i > 1 ? borders[i - 2] : 0;      //@ read
      if (size > 0) {                                    //@ read
        if (size >= i || size > before + 1) {            //@ copy
          return "";                                     //@ jump
        }
        text[i - 1] = text[size - 1];                    //@ copy
        continue;                                        //@ copy
      }
      boolean[] forbidden = new boolean[27];             //@ board
      if (i > 1) forbidden[text[0] - 'a'] = true;        //@ board
      for (int k = before; k > 0; k = borders[k - 1]) {  //@ board
        forbidden[text[k] - 'a'] = true;                 //@ down
      }
      int letter = 0;                                    //@ choose
      while (forbidden[letter]) letter++;                //@ choose next
      text[i - 1] = (char) ('a' + letter);               //@ choose
    }
    return Arrays.equals(longestBorders(text), borders) ? new String(text) : "";   //@ check
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> longestBorders(const string& text) {
  vector<int> out(text.size(), 0);
  int k = 0;
  for (size_t i = 1; i < text.size(); i++) {
    while (k > 0 && text[i] != text[k]) k = out[k - 1];
    if (text[i] == text[k]) k++;
    out[i] = k;
  }
  return out;
}

string textFromBorders(const vector<int>& borders) {
  string text;
  for (int i = 1; i <= (int)borders.size(); i++) {       //@ read
    int size = borders[i - 1], before = i > 1 ? borders[i - 2] : 0;        //@ read
    if (size > 0) {                                      //@ read
      if (size >= i || size > before + 1) {              //@ copy
        return "";                                       //@ jump
      }
      text += text[size - 1];                            //@ copy
      continue;                                          //@ copy
    }
    vector<bool> forbidden(27, false);                   //@ board
    if (i > 1) forbidden[text[0] - 'a'] = true;          //@ board
    for (int k = before; k > 0; k = borders[k - 1]) {    //@ board
      forbidden[text[k] - 'a'] = true;                   //@ down
    }
    int letter = 0;                                      //@ choose
    while (forbidden[letter]) letter++;                  //@ choose next
    text += char('a' + letter);                          //@ choose
  }
  return longestBorders(text) == borders ? text : "";    //@ check
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always b at a 0',
      js: `
function textFromBorders(borders) {
  const text = ['a'];
  for (let i = 1; i < borders.length; i++) text.push(borders[i] > 0 ? text[borders[i] - 1] : 'b');
  const out = [];
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== text[k]) k = out[k - 1];
    if (i > 0 && text[i] === text[k]) k++;
    out.push(k);
  }
  return out.every((size, i) => size === borders[i]) ? text.join('') : '';
}
`,
    },
    {
      name: 'Trusts the list',
      js: `
function textFromBorders(borders) {
  const border = [0, ...borders], text = [];
  for (let i = 1; i < border.length; i++) {
    if (border[i] >= i || border[i] > border[i - 1] + 1) return '';
    if (border[i] > 0) {
      text.push(text[border[i] - 1]);
      continue;
    }
    const forbidden = new Set(text.slice(0, 1));
    for (let k = border[i - 1]; k > 0; k = border[k]) forbidden.add(text[k]);
    text.push([...'abcdefghijklmnopqrstuvwxyz'].find((letter) => !forbidden.has(letter)));
  }
  return text.join('');
}
`,
    },
    {
      name: 'Accepts a border that is not the longest',
      js: `
function textFromBorders(borders) {
  const border = [0, ...borders], text = [];
  for (let i = 1; i < border.length; i++) {
    if (border[i] >= i || border[i] > border[i - 1] + 1) return '';
    if (border[i] > 0) {
      let k = border[i - 1];
      while (k > border[i] - 1) k = border[k];
      if (k !== border[i] - 1) return '';
      text.push(text[border[i] - 1]);
      continue;
    }
    const forbidden = new Set(text.slice(0, 1));
    for (let k = border[i - 1]; k > 0; k = border[k]) forbidden.add(text[k]);
    text.push([...'abcdefghijklmnopqrstuvwxyz'].find((letter) => !forbidden.has(letter)));
  }
  return text.join('');
}
`,
    },
    {
      name: 'Looks only behind the longest border',
      js: `
function textFromBorders(borders) {
  const text = [], out = [];
  for (let i = 0; i < borders.length; i++) {
    if (borders[i] > 0) {
      text.push(text[borders[i] - 1]);
      continue;
    }
    const forbidden = i > 0 ? [text[0], text[borders[i - 1]]] : [];
    text.push([...'abcdefghijklmnopqrstuvwxyz'].find((letter) => !forbidden.includes(letter)));
  }
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== text[k]) k = out[k - 1];
    if (i > 0 && text[i] === text[k]) k++;
    out.push(k);
  }
  return out.every((size, i) => size === borders[i]) ? text.join('') : '';
}
`,
    },
    {
      name: 'A new letter at each 0',
      js: `
function textFromBorders(borders) {
  const text = [], out = [];
  let used = 0;
  for (const size of borders) text.push(size > 0 ? text[size - 1] : String.fromCharCode(97 + used++));
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== text[k]) k = out[k - 1];
    if (i > 0 && text[i] === text[k]) k++;
    out.push(k);
  }
  return out.every((size, i) => size === borders[i]) ? text.join('') : '';
}
`,
    },
    {
      name: 'Only different from the letter before',
      js: `
function textFromBorders(borders) {
  const text = [], out = [];
  for (const size of borders) text.push(size > 0 ? text[size - 1] : text.at(-1) === 'a' ? 'b' : 'a');
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== text[k]) k = out[k - 1];
    if (i > 0 && text[i] === text[k]) k++;
    out.push(k);
  }
  return out.every((size, i) => size === borders[i]) ? text.join('') : '';
}
`,
    },
  ],
  mistakes: [
    { title: 'Two letters are not always enough', text: 'After “aba” an a makes the border “a”, and a b makes the border “ab”. For a 0 there you need a c. Later a d can become necessary, and so on.', wrong: 'Always b at a 0', shows: { borders: [0, 0, 1, 0] } },
    { title: 'Returning a text for an impossible list', text: 'Copying always gives some letter, also when the number is wrong. Only the borders of the finished text show whether it has the list that was asked for.', wrong: 'Trusts the list', shows: { borders: [0, 1, 1] } },
    { title: 'Stopping after the first border of the chain', text: 'The shorter borders could grow as well. Behind “aba” in “abacaba” stands a c, behind “a” stands a b, and both are forbidden for the next letter.', wrong: 'Looks only behind the longest border', shows: { borders: [0, 0, 1, 0, 1, 2, 3, 0] } },
    { title: 'Using a new letter without need', text: 'A 0 forbids only the letters that would make a border. A letter that is in the text already is fine, and the smallest one is asked for.', wrong: 'A new letter at each 0', shows: { borders: [0, 0, 0] } },
    { title: 'A border, but not the longest', text: 'It is not enough that the number belongs to the chain of borders. For a 1 after “abab” the letter would be an a, but this a makes “aba” a border too.', wrong: 'Accepts a border that is not the longest', shows: { borders: [0, 0, 1, 2, 1] } },
  ],
  questions: [
    { q: 'Do 26 letters always suffice?', a: 'Yes. A letter is only new if all smaller ones stand behind borders, and each further letter needs a beginning about twice as long. The letter number k comes at place 2 to the power of k − 1 at the earliest. So 200,000 places never need more than 18 letters.' },
    { q: 'Could a larger letter now save me trouble later?', a: 'No. Later numbers only ask whether two letters further left are equal, and the list has fixed that for every text that fits. The choice at a 0 changes the names of the letters, not the pattern.' },
    { q: 'Is there a way to find a mistake in the list at once?', a: 'Yes. A number b above 0 needs b − 1 in the chain of the number before it, and behind no longer border of this chain may stand the same letter. That is one more walk for each number, and the check at the end does the same with less to write.' },
    { q: 'What if the list held periods in place of borders?', a: 'The smallest period of a beginning is its length minus its longest border. Subtract each number from its place, and you have the list of this question.' },
  ],
  related: ['longest-border-of-every-beginning', 'smallest-period-of-every-beginning', 'shortest-stamp-that-prints-a-text', 'order-from-counts-of-larger-ones', 'smallest-text-by-repeating-a-beginning'],
}
