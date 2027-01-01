const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 3,
  title: 'Longest stretch without a repeated letter',
  also: ['longest substring with distinct characters', 'longest substring without duplicates'],
  level: 'medium',
  sections: ['hashing', 'strings'],
  tags: ['sliding window', 'hash set', 'hash map'],
  topics: ['hash-tables', 'arrays'],
  about: 'Find how long the longest piece of a text is in which no letter comes twice.',

  task: [
    'You get a `text`. Look at all pieces of it that stand together, without gaps, and find the longest one in which no letter appears twice.',
    'Return its length. An empty text has the length 0. Upper and lower case count as different letters. Digits, signs and spaces count as letters too.',
  ],
  call: {
    name: 'longestStretch',
    takes: { text: { type: 'string', label: 'Text', least: 0, upTo: 100000, most: 14 } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'twilight' }, out: 5, why: 'The piece “light” has 5 letters and none of them twice. The 6 different letters of the word never stand together.' },
    { in: { text: 'aaaa' }, out: 1, why: 'Any piece of two letters already holds an a twice.' },
    { in: { text: 'tomato' }, out: 4, why: 'Both “toma” and “mato” have 4 letters. Only the length is asked for.' },
  ],
  limits: [
    { is: '0 to 100,000 letters', so: 'There are 5 billion pieces, too many to look at each one. But a start is done at its first repeat, so even the simple way skips most of them.' },
    { is: 'Letters, digits, signs and spaces, 95 different ones', so: 'The answer can never be more than 95.', met: ({ text }) => new Set(text).size === 95 },
  ],
  hints: [
    'Say you have a good piece and the next letter repeats one in it. Which starts can you forget from now on?',
    'Keep one piece and move only its two ends, both always to the right.',
    'A set tells you whether the new letter is inside. If it is, let letters go on the left until it is not.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}, span) => ({ say, text: { cells: text, tone, span: span ? { piece: span } : {} } })
      yield draw('You get a text and look at pieces of it.')
      yield draw('A piece has no gaps. Taking w, l and g and leaving out what is between does not count.', { bad: [1, 3, 5] })
      yield draw('“wili” is a piece, but i comes twice in it. That is not allowed.', { bad: [2, 4] }, [1, 4])
      yield draw('“twil” is allowed: four letters, all different.', { pair: [0, 1, 2, 3] }, [0, 3])
      yield draw('“light” is allowed too, and longer. One more letter on the left would bring a second i.', { good: [3, 4, 5, 6, 7] }, [3, 7])
      yield draw('Nothing longer works. Asked for is the length, not the piece: 5.', { good: [3, 4, 5, 6, 7] }, [3, 7])
    },
  },
  hidden: [
    { name: 'Empty text', in: { text: '' }, breaks: 'Code that starts its answer at 1, or reads the first letter without looking whether there is one.', catches: ['Starts its answer at one letter'] },
    { name: 'One letter', in: { text: 'x' }, breaks: 'Code that only compares neighbours and never counts a letter that has none.', catches: ['Measures the window one too short'] },
    { name: 'All different', in: { text: 'planet' }, breaks: 'Code that writes down a length only when a repeat comes. Here none ever does.', catches: ['Writes the length down only at a repeat'] },
    { name: 'The repeat lies outside', in: { text: 'abba' }, breaks: 'A left end that jumps back to an old copy of the letter, which the window has left long ago.', catches: ['Lets the left end move backwards'] },
    { name: 'One letter again and again', in: { text: 'abacada' }, breaks: 'Throwing the whole window away at a repeat, although the letters after the first copy may stay.', catches: ['Starts afresh at every repeat'] },
    { name: 'Upper and lower case', in: { text: 'aAbBaA' }, breaks: 'Taking a and A for the same letter.', catches: ['Takes large and small letters for the same'] },
    { name: 'The same word, large and small', in: { text: 'planetPLANET' }, breaks: 'The same once more: twelve different letters stand here in one piece.', catches: ['Takes large and small letters for the same'] },
    { name: 'Spaces and signs', in: { text: 'a b, c d' }, breaks: 'Counting how many different signs there are, and a list with room for the letters a to z only.', catches: ['Counts the different letters'] },
    { name: 'The best piece stands at the very end', size: 2000, make: (r, n) => ({ text: `${r.word(n - 20, 'abc')}abcdefghijklmnopqrst` }), breaks: 'Code that stops before the last window is measured, or only measures it when a repeat ends it.', catches: ['Writes the length down only at a repeat'] },
    { name: 'Largest size, few letters', size: 100000, make: (r, n) => ({ text: r.word(n, 'abcdefghijkl') }), breaks: 'Code that copies or searches the rest of the text for every letter.' },
    { name: 'Largest size, all 95 signs in turn', size: 100000, make: 'worst', breaks: 'Starting again at every letter and reading up to 95 letters each time, which is right but reads 9 million of them.' },
  ],
  random: (r, n = r.int(0, 14)) => ({ text: r.word(n, r.pick(['abc', 'abcdefgh', 'abcdefghijkl'])) }),
  worst: (n) => ({ text: Array.from({ length: n }, (_, i) => String.fromCharCode(32 + (i % 95))).join('') }),

  approaches: [
    {
      id: 'every-start',
      name: 'Try every start',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'Each of the n starts runs until the first repeat, which comes after at most k letters if there are k different ones.',
      growth: false,
      idea: 'Start at the first letter and go right as long as every letter is new. At the first repeat, write down the length, and begin again one letter further.',
      right: 'For each start, a longer piece would contain the repeated letter, so the run stops at the longest piece that begins there. The best over all starts is the best of all.',
      use: 'Good for short texts, and to check the faster ways against.',
      views: { text: { type: 'row', label: 'text' }, letters: { type: 'set', label: 'letters in this piece' } },
      *steps({ text }) {
        let best = 0, looks = 0
        for (let start = 0; start < text.length; start++) {
          const letters = new Set()
          let end = start
          if (!start) yield { at: 'start', say: 'Begin a piece at place 0 and go right as long as every letter is new.', vars: { start, best }, text: { cells: text, at: { start }, tone: { gone: range(0, start) } }, letters: { cells: letters } }
          while (end < text.length && !letters.has(text[end])) {
            letters.add(text[end])
            end++
          }
          best = Math.max(best, end - start)
          const repeat = end < text.length
          looks += end - start + (repeat ? 1 : 0)
          yield { at: start ? ['start', 'run'] : 'run', say: `${start ? `From place ${start}: ` : ''}“${text.slice(start, end)}” has ${end - start} ${end - start === 1 ? 'letter' : 'letters'}. ${repeat ? `The next one, ${text[end]}, is a repeat.` : 'The text ends here.'}`, vars: { start, best, end }, text: { cells: text, at: { start }, span: { piece: [start, end - 1] }, tone: { gone: range(0, start), bad: repeat ? [end] : [] } }, letters: { cells: letters, tone: { bad: repeat ? [text[end]] : [] } } }
        }
        yield { at: 'end', say: `Every start is tried. The longest piece has ${best} ${best === 1 ? 'letter' : 'letters'}.${looks > text.length ? ` That took ${looks} looks at ${text.length} letters, because each start reads the same letters again.` : ''}`, vars: { best }, text: { cells: text }, letters: { cells: [] } }
        return best
      },
      code: {
        python: `
def longest_stretch(text):
    best = 0
    for start in range(len(text)):       #@ start
        letters = set()                  #@ start
        end = start
        while end < len(text) and text[end] not in letters:   #@ run
            letters.add(text[end])       #@ run
            end += 1                     #@ run
        best = max(best, end - start)    #@ run
    return best                          #@ end
`,
        js: `
function longestStretch(text) {
  let best = 0;
  for (let start = 0; start < text.length; start++) {          //@ start
    const letters = new Set();                                 //@ start
    let end = start;
    while (end < text.length && !letters.has(text[end])) {     //@ run
      letters.add(text[end]);                                  //@ run
      end++;                                                   //@ run
    }
    best = Math.max(best, end - start);                        //@ run
  }
  return best;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestStretch(String text) {
    int best = 0;
    for (int start = 0; start < text.length(); start++) {      //@ start
      Set<Character> letters = new HashSet<>();                //@ start
      int end = start;
      while (end < text.length() && letters.add(text.charAt(end))) {   //@ run
        end++;                                                 //@ run
      }
      best = Math.max(best, end - start);                      //@ run
    }
    return best;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <bitset>
#include <string>
using namespace std;

int longestStretch(const string& text) {
  int best = 0, n = text.size();
  for (int start = 0; start < n; start++) {                    //@ start
    bitset<128> letters;                                       //@ start
    int end = start;
    while (end < n && !letters[text[end]]) {                   //@ run
      letters.set(text[end]);                                  //@ run
      end++;                                                   //@ run
    }
    best = max(best, end - start);                             //@ run
  }
  return best;                                                 //@ end
}
`,
      },
    },
    {
      id: 'window',
      name: 'Slide a window',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each letter enters the window once and leaves it at most once. The set holds at most the k different letters that occur.',
      idea: [
        'Keep a window over the text in which no letter is repeated, and a set of the letters in it. Move its right end one letter at a time.',
        'If the new letter is already inside, take letters away on the left until it is gone. Then the new one may enter.',
      ],
      right: 'A piece that contains the repeat can never become good again by growing, so every start up to and including the earlier copy is finished for good. After each move the window is the longest good piece that ends at `right`, and the best of all ends is the answer.',
      use: 'The general form: it also works when the rule is “at most two repeats” or “at most three different letters”.',
      views: { text: { type: 'row', label: 'text' }, inside: { type: 'set', label: 'letters in the window' } },
      *steps({ text }) {
        const inside = new Set()
        let left = 0, best = 0
        const draw = (at, say, right, tone = {}, chips = {}) => ({ at, say, vars: { best, left, right }, text: { cells: text, at: { left: Math.min(left, text.length - 1), right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...tone } }, inside: { cells: inside, tone: chips } })
        yield { at: 'begin', say: text ? 'The window is empty and stands before the first letter.' : 'The text is empty.', vars: { best, left }, text: { cells: text }, inside: { cells: [] } }
        for (let right = 0; right < text.length; right++) {
          const letter = text[right]
          let first = true
          while (inside.has(letter)) {
            const out = text[left], copy = text.indexOf(letter, left)
            yield draw('shrink', out === letter
              ? `${first ? `${letter} is in the window already, at its left end. That copy leaves` : `Now the first ${letter} itself leaves, at place ${left}`}, and no letter is there twice any more.`
              : first ? `${letter} is in the window already, at place ${copy}. Every piece from this ${out} to here has ${letter} twice, so ${out} can go for good.` : `The same for ${out}: from there on ${letter} is still there twice.`, right, { bad: [left], now: [right], ...(copy > left && { pair: [copy] }) }, { bad: [out], now: out === letter ? [] : [letter] })
            inside.delete(out)
            first = false
            left++
          }
          inside.add(letter)
          const long = right - left + 1, more = long > best
          best = Math.max(best, long)
          yield draw('grow', `${letter} is new and enters. The window has ${long} ${long === 1 ? 'letter' : 'letters'}${more ? ', the longest so far.' : `, the best stays ${best}.`}`, right, more ? { good: range(left, right + 1) } : { now: [right] }, { good: [letter] })
        }
        yield { at: 'end', say: `The right end is through the text. The longest window had ${best} ${best === 1 ? 'letter' : 'letters'}.`, vars: { best, left }, text: { cells: text }, inside: { cells: inside } }
        return best
      },
      code: {
        python: `
def longest_stretch(text):
    inside = set()                             #@ begin
    left = best = 0                            #@ begin
    for right, letter in enumerate(text):
        while letter in inside:                #@ shrink
            inside.remove(text[left])          #@ shrink
            left += 1                          #@ shrink
        inside.add(letter)                     #@ grow
        best = max(best, right - left + 1)     #@ grow
    return best                                #@ end
`,
        js: `
function longestStretch(text) {
  const inside = new Set();                        //@ begin
  let left = 0, best = 0;                          //@ begin
  for (let right = 0; right < text.length; right++) {
    while (inside.has(text[right])) {              //@ shrink
      inside.delete(text[left]);                   //@ shrink
      left++;                                      //@ shrink
    }
    inside.add(text[right]);                       //@ grow
    best = Math.max(best, right - left + 1);       //@ grow
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestStretch(String text) {
    Set<Character> inside = new HashSet<>();       //@ begin
    int left = 0, best = 0;                        //@ begin
    for (int right = 0; right < text.length(); right++) {
      char letter = text.charAt(right);
      while (inside.contains(letter)) {            //@ shrink
        inside.remove(text.charAt(left));          //@ shrink
        left++;                                    //@ shrink
      }
      inside.add(letter);                          //@ grow
      best = Math.max(best, right - left + 1);     //@ grow
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_set>
using namespace std;

int longestStretch(const string& text) {
  unordered_set<char> inside;                      //@ begin
  int left = 0, best = 0;                          //@ begin
  for (int right = 0; right < (int)text.size(); right++) {
    while (inside.count(text[right])) {            //@ shrink
      inside.erase(text[left]);                    //@ shrink
      left++;                                      //@ shrink
    }
    inside.insert(text[right]);                    //@ grow
    best = max(best, right - left + 1);            //@ grow
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'jump',
      name: 'Jump past the last copy',
      time: 'O(n)', space: 'O(k)',
      cost: 'One lookup and one entry per letter. The left end jumps instead of walking, so there is no inner loop.',
      idea: [
        'The window from before moves its left end step by step, although it is clear where it has to go: right behind the earlier copy of the letter.',
        'So remember for each letter where it stood last. When a letter comes again and its last place lies inside the window, set `left` to the place after it.',
        'A letter that has not been seen yet counts as last seen at place -1. That is left of every window, so nothing jumps. In C++ a list with a place for each of the 256 possible signs does the work of the map.',
      ],
      right: 'Everything up to the earlier copy has to leave, and nothing after it is repeated, because the window was good before. A copy that lies left of the window does not matter any more, which is why `left` must never move backwards.',
      use: 'When speed counts and the rule is exactly “no repeats”.',
      views: { text: { type: 'row', label: 'text' }, last: { type: 'map', label: 'last place of each letter' } },
      *steps({ text }) {
        const last = new Map()
        let left = 0, best = 0
        yield { at: 'begin', say: text ? 'No letter has been seen, the window starts at place 0.' : 'The text is empty.', vars: { best, left }, text: { cells: text }, last: { pairs: last } }
        for (let right = 0; right < text.length; right++) {
          const letter = text[right], before = last.get(letter)
          if (before !== undefined && before >= left) {
            yield { at: 'jump', say: `${letter} stood at place ${before}, inside the window. Jump with left to ${before + 1}.`, vars: { best, left: before + 1, right }, text: { cells: text, at: { left: before + 1, right }, span: { window: [before + 1, right] }, tone: { gone: range(0, before), bad: [before], now: [right] } }, last: { pairs: last, tone: { bad: [letter] } } }
            left = before + 1
          }
          last.set(letter, right)
          const long = right - left + 1, more = long > best
          best = Math.max(best, long)
          const old = before !== undefined && before < left - 1 ? `The ${letter} at place ${before} lies outside. ` : ''
          yield { at: 'grow', say: `${old}Write down ${letter} at place ${right}. The window has ${long} ${long === 1 ? 'letter' : 'letters'}${more ? ', a new best.' : `, the best stays ${best}.`}`, vars: { best, left, right }, text: { cells: text, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...(more ? { good: range(left, right + 1) } : { now: [right] }) } }, last: { pairs: last, tone: { good: [letter] } } }
        }
        yield { at: 'end', say: `Done after one walk. The longest window had ${best} ${best === 1 ? 'letter' : 'letters'}.`, vars: { best, left }, text: { cells: text }, last: { pairs: last } }
        return best
      },
      code: {
        python: `
def longest_stretch(text):
    last = {}                                  #@ begin
    left = best = 0                            #@ begin
    for right, letter in enumerate(text):
        if last.get(letter, -1) >= left:       #@ jump
            left = last[letter] + 1            #@ jump
        last[letter] = right                   #@ grow
        best = max(best, right - left + 1)     #@ grow
    return best                                #@ end
`,
        js: `
function longestStretch(text) {
  const last = new Map();                                  //@ begin
  let left = 0, best = 0;                                  //@ begin
  for (let right = 0; right < text.length; right++) {
    const before = last.get(text[right]) ?? -1;
    if (before >= left) left = before + 1;                 //@ jump
    last.set(text[right], right);                          //@ grow
    best = Math.max(best, right - left + 1);               //@ grow
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestStretch(String text) {
    Map<Character, Integer> last = new HashMap<>();        //@ begin
    int left = 0, best = 0;                                //@ begin
    for (int right = 0; right < text.length(); right++) {
      int before = last.getOrDefault(text.charAt(right), -1);
      if (before >= left) left = before + 1;               //@ jump
      last.put(text.charAt(right), right);                 //@ grow
      best = Math.max(best, right - left + 1);             //@ grow
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestStretch(const string& text) {
  vector<int> last(256, -1);                               //@ begin
  int left = 0, best = 0;                                  //@ begin
  for (int right = 0; right < (int)text.size(); right++) {
    int before = last[(unsigned char)text[right]];
    if (before >= left) left = before + 1;                 //@ jump
    last[(unsigned char)text[right]] = right;              //@ grow
    best = max(best, right - left + 1);                    //@ grow
  }
  return best;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the different letters',
      js: `
function longestStretch(text) {
  return new Set(text).size;
}
`,
    },
    {
      name: 'Starts afresh at every repeat',
      js: `
function longestStretch(text) {
  let letters = new Set(), best = 0;
  for (const letter of text) {
    if (letters.has(letter)) letters = new Set();
    letters.add(letter);
    best = Math.max(best, letters.size);
  }
  return best;
}
`,
    },
    {
      name: 'Lets the left end move backwards',
      js: `
function longestStretch(text) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < text.length; right++) {
    if (last.has(text[right])) left = last.get(text[right]) + 1;
    last.set(text[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Starts its answer at one letter',
      why: 'Only the empty text shows it, every other one has a piece of one letter.',
      js: `
function longestStretch(text) {
  const last = new Map();
  let left = 0, best = 1;
  for (let right = 0; right < text.length; right++) {
    left = Math.max(left, (last.get(text[right]) ?? -1) + 1);
    last.set(text[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Measures the window one too short',
      js: `
function longestStretch(text) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < text.length; right++) {
    left = Math.max(left, (last.get(text[right]) ?? -1) + 1);
    last.set(text[right], right);
    best = Math.max(best, right - left);
  }
  return best;
}
`,
    },
    {
      name: 'Writes the length down only at a repeat',
      js: `
function longestStretch(text) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < text.length; right++) {
    const before = last.get(text[right]) ?? -1;
    if (before >= left) {
      best = Math.max(best, right - left);
      left = before + 1;
    }
    last.set(text[right], right);
  }
  return best;
}
`,
    },
    {
      name: 'Takes large and small letters for the same',
      js: `
function longestStretch(text) {
  const last = new Map(), all = text.toLowerCase();
  let left = 0, best = 0;
  for (let right = 0; right < all.length; right++) {
    left = Math.max(left, (last.get(all[right]) ?? -1) + 1);
    last.set(all[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the different letters', text: 'How many different letters a text has says nothing about where they stand. In “twilight” there are 6, but no piece holds more than 5 of them without a repeat.', wrong: 'Counts the different letters', shows: { text: 'twilight' } },
    { title: 'Moving left backwards', text: 'With remembered places, an old copy may lie before the window. `left = last + 1` without the check would pull the window open again and let repeats in.', wrong: 'Lets the left end move backwards', shows: { text: 'abba' } },
    { title: 'Clearing the whole window at a repeat', text: 'Starting afresh at the repeated letter throws good letters away. In “twilight” the second i would drop the l, which may stay, and “light” is never found.', wrong: 'Starts afresh at every repeat', shows: { text: 'twilight' } },
    { title: 'Measuring one too short', text: 'Both ends belong to the window, so its length is `right - left + 1`.' },
  ],
  questions: [
    { q: 'Why is the window fast although it has two loops?', a: 'Because the inner loop only moves `left`, and `left` never goes back. Over the whole run it moves at most n times, so both loops together take at most 2n steps.' },
    { q: 'How do I get the piece itself, not only its length?', a: 'Keep the value of `left` whenever the best length grows. At the end the piece starts there and has the best length.' },
    { q: 'What changes if a letter may appear twice?', a: 'Count the letters in a map instead of keeping a set, and shrink the window while the new letter is in it twice already. Everything else stays the same.' },
    { q: 'What does O(k) memory mean here?', a: 'The set or map holds each different letter at most once. For English text that is a small fixed number, however long the text is.' },
  ],
  related: ['pair-with-given-sum', 'longest-increasing-subsequence'],
}
