const ABC = 'abcdefghijklmnopqrstuvwxyz'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lettersOf = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`
const counted = (piece) => { const many = new Map(); for (const c of piece) many.set(c, (many.get(c) ?? 0) + 1); return [...many].sort() }

export default {
  rank: 4006,
  title: 'Longest stretch with no letter more than twice',
  also: ['maximum length substring with two occurrences', 'at most two of each character', 'longest substring with each letter at most twice'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'sliding-window': 'longest-window' },
  tags: ['sliding window', 'counting', 'hash map'],
  topics: ['arrays', 'hash-tables'],
  about: 'Find the length of the longest connected piece of a text in which every letter occurs once or twice, never three times.',

  task: [
    'A café has a board with wooden letters to stick on. In the box lie exactly **two** of each letter from a to z. You want to put a piece of a `text` on the board, and its letters have to follow each other there just as they do in the text.',
    'Return how many letters the longest piece has that you can lay with the box. So no letter may occur in it more than twice.',
  ],
  call: {
    name: 'longestSign',
    takes: { text: { type: 'string', label: 'Text', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 100000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'tomorrow' }, out: 6, why: 'The whole word needs three o. “tomorr” stops before the third one, “morrow” leaves out the first one. Both have six letters.' },
    { in: { text: 'hmmmm' }, out: 3, why: 'Only two m are in the box: “hmm”.' },
    { in: { text: 'kayak' }, out: 5, why: 'No letter occurs more than twice, so the whole text can be laid.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'The text has about 5 billion pieces. Counting the letters of each one is out of the question.' },
    { is: 'Only small letters from a to z', so: 'With 26 letters, two of each, no piece is ever longer than 52. So even a walk from every letter ends early.' },
  ],
  hints: [
    'Lay the letters one after the other. Which letter stops you, and where in the piece do you find the two others of its kind?',
    'When the third o comes, one of the earlier two has to go, and with it everything in front of it. Nothing else has to change.',
    'Count the letters in a window. If the newest letter is there three times, take letters away on the left until one of its kind is gone.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}, piece) => ({ say, text: { cells: text, tone, span: piece ? { piece } : {} } })
      yield draw('You get a text, and the box has two of each letter.')
      yield draw('The whole word cannot be laid. It has three o.', { bad: [1, 3, 6] })
      yield draw('Leaving out the last o inside the word is not allowed: the letters of a piece stand side by side.', { gone: [6], bad: [6] })
      yield draw('“orrow” can be laid: two o, two r and a w.', { good: [3, 4, 5, 6, 7] }, [3, 7])
      yield draw('With the m in front it is still fine and has six letters.', { good: [2, 3, 4, 5, 6, 7] }, [2, 7])
      yield draw('One letter more would bring in the third o. The answer is 6.', { good: [2, 3, 4, 5, 6, 7], bad: [1] }, [2, 7])
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Noting a length only when a letter comes for the third time. That never happens here.', catches: ['Notes a piece only when a letter is too many'] },
    { name: 'The third letter', in: { text: 'baaab' }, breaks: 'Taking away one letter at the left and going on. That is the b here, and all three a are still inside.', catches: ['Takes away one letter only'] },
    { name: 'Most of it may stay', in: { text: 'attractions' }, breaks: 'Beginning anew with the third letter. Only “a” and the first t have to go, “tractions” can be laid as a whole.', catches: ['Begins anew with the third letter'] },
    { name: 'Long ago', in: { text: 'aabbbccaa' }, breaks: 'Letting the left end jump back. When the third a comes, the first two have left the window long ago.', catches: ['Lets the left end jump back'] },
    { name: 'Twice is fine', in: { text: 'level' }, breaks: 'Allowing each letter only once. Two l and two e are in the box.', catches: ['Allows each letter only once'] },
    { name: 'One letter all the way', in: { text: 'zzzzzz' }, breaks: 'Allowing a letter three times: an if that asks for more than 3 instead of more than 2.', catches: ['Allows three of a kind'] },
    { name: 'The best piece at the end', in: { text: 'oooabcdef' }, breaks: 'Noting a piece only when it breaks. “ooabcdef” runs up to the end of the text.', catches: ['Notes a piece only when a letter is too many'] },
    { name: 'Two of each', in: { text: 'aaabbbccc' }, breaks: 'Picking two of each letter from anywhere, that makes six. Side by side no more than four can be laid, such as “aabb”.', catches: ['Picks two of each letter from anywhere'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Small slips that need many steps: a letter is there for the third time at nearly every place.', catches: ['Takes away one letter only', 'Picks two of each letter from anywhere', 'Lets the left end jump back'] },
    { name: 'Largest size, the alphabet repeated', size: 100000, make: 'worst', want: ({ text }) => Math.min(52, text.length), breaks: 'Counting every piece from scratch. Here each start gets as far as it can: 52 letters.', catches: ['Allows each letter only once', 'Allows three of a kind'] },
    { name: 'Largest size, one letter', size: 100000, make: (r, n) => ({ text: 'x'.repeat(n) }), want: () => 2, breaks: 'A count that is off by one. Of 100,000 equal letters exactly two can be laid, not one and not three.', catches: ['Allows each letter only once', 'Allows three of a kind'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ text: r.word(n, n > 12 ? ABC : r.pick(['ab', 'abc', 'abcd', 'aaabcde'])) }),
  worst: (n) => ({ text: Array.from({ length: n }, (_, i) => ABC[i % 26]).join('') }),

  approaches: [
    {
      id: 'from-every-letter',
      name: 'Lay letters from every start',
      time: 'O(n · a)', space: 'O(a)', growth: false,
      cost: 'a is the number of different letters, here 26. A start gets at most 2a = 52 letters far, so the largest text needs about 5 million steps.',
      idea: 'Take each letter of the text as the beginning once, always with a full box. Lay one letter after the other until one is asked for the third time. Note how far you came.',
      right: 'A piece that has a letter three times does not get better by being longer, so the walk may stop there. Up to that point everything can be laid. Each start gets its longest piece, and the longest of all starts is the answer.',
      use: 'Short to write and quick enough with few kinds of letters. With numbers instead of letters there is no limit of 52, and then this way takes n² steps.',
      views: { text: { type: 'row', label: 'text' }, count: { type: 'map', label: 'laid so far' } },
      *steps({ text }) {
        const n = text.length
        let best = 0
        yield { at: 'begin', say: `Each of the ${lettersOf(n)} is the beginning once.`, vars: { best }, text: { cells: text }, count: { pairs: [] } }
        for (let start = 0; start < n; start++) {
          let end = start
          const many = {}
          while (end < n && (many[text[end]] ?? 0) < 2) { many[text[end]] = (many[text[end]] ?? 0) + 1; end++ }
          const better = end - start > best
          best = Math.max(best, end - start)
          yield { at: ['walk', 'lay', ...(better ? ['best'] : [])], say: `“${text.slice(start, end)}” has ${lettersOf(end - start)}. ${end < n ? `Then ${text[end]} would be there three times.` : 'The text ends here.'}${better ? ' The longest so far.' : ''}`, vars: { start, best }, text: { cells: text, span: { piece: [start, end - 1] }, tone: { good: range(start, end), bad: end < n ? [end] : [], gone: range(0, start) } }, count: { pairs: counted(text.slice(start, end)), tone: end < n ? { bad: [text[end]] } : {} } }
        }
        yield { at: 'end', say: `All beginnings are tried. The longest piece has ${lettersOf(best)}.`, vars: { best }, text: { cells: text }, count: { pairs: [] } }
        return best
      },
      code: {
        python: `
from collections import defaultdict

def longest_sign(text):
    n, best = len(text), 0                           #@ begin
    for start in range(n):
        count, end = defaultdict(int), start         #@ walk
        while end < n and count[text[end]] < 2:      #@ walk
            count[text[end]] += 1                    #@ lay
            end += 1                                 #@ lay
        if end - start > best:
            best = end - start                       #@ best
    return best                                      #@ end
`,
        js: `
function longestSign(text) {
  const n = text.length;                             //@ begin
  let best = 0;                                      //@ begin
  for (let start = 0; start < n; start++) {
    const count = new Array(26).fill(0);             //@ walk
    let end = start;                                 //@ walk
    while (end < n && count[text.charCodeAt(end) - 97] < 2) {  //@ walk
      count[text.charCodeAt(end) - 97]++;            //@ lay
      end++;                                         //@ lay
    }
    if (end - start > best) best = end - start;      //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestSign(String text) {
    int n = text.length(), best = 0;                 //@ begin
    for (int start = 0; start < n; start++) {
      int[] count = new int[128];                    //@ walk
      int end = start;                               //@ walk
      while (end < n && count[text.charAt(end)] < 2) {  //@ walk
        count[text.charAt(end)]++;                   //@ lay
        end++;                                       //@ lay
      }
      if (end - start > best) best = end - start;    //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
using namespace std;

int longestSign(const string& text) {
  int n = text.size(), best = 0;                     //@ begin
  for (int start = 0; start < n; start++) {
    array<int, 128> count{};                         //@ walk
    int end = start;                                 //@ walk
    while (end < n && count[text[end]] < 2) {        //@ walk
      count[text[end]]++;                            //@ lay
      end++;                                         //@ lay
    }
    if (end - start > best) best = end - start;      //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'last-two-places',
      name: 'Remember the last two places',
      time: 'O(n)', space: 'O(a)',
      cost: 'For each letter one look at two notes and two new notes. a is the number of different letters, 26 at most.',
      idea: [
        'Write down for each letter where it stood the last time and the time before. When it comes again, the older of the two places tells at once where the piece has to begin: right behind it.',
        'That place may lie in front of the window already. Then it does not matter any more, and the left end stays where it is.',
      ],
      right: 'A piece that ends here holds three of this letter exactly when it reaches back to the older of the two places. So the left end has to be behind it, and for the other letters it has to stay behind what was found for them before. The larger of the two is the first place that is allowed by all letters.',
      use: 'When you want to jump instead of counting, or when the texts come in one letter at a time and old letters are not kept.',
      views: { text: { type: 'row', label: 'text' }, places: { type: 'map', label: 'letter → its last two places, from 0' } },
      *steps({ text }) {
        const older = {}, newer = {}
        let left = 0, best = 0
        const notes = () => Object.keys(newer).sort().map((c) => [c, older[c] === undefined ? `${newer[c]}` : `${older[c]}, ${newer[c]}`])
        yield { at: 'begin', say: 'No letter has been seen yet, and the piece begins at the first letter.', vars: { left, best }, text: { cells: text }, places: { pairs: [] } }
        for (let i = 0; i < text.length; i++) {
          const c = text[i], third = older[c], jump = third !== undefined && third + 1 > left
          if (jump) left = third + 1
          if (newer[c] !== undefined) older[c] = newer[c]
          newer[c] = i
          const better = i - left + 1 > best
          best = Math.max(best, i - left + 1)
          yield { at: ['jump', 'note', 'best'], say: third === undefined ? `${c} comes for the ${older[c] === undefined ? 'first' : 'second'} time. The piece grows to ${lettersOf(i - left + 1)}${better ? '' : ', no new best'}.` : jump ? `${c} was there twice, the older one at place ${third}, counted from 0. The piece begins behind it and has ${lettersOf(i - left + 1)}.` : `The older ${c} stood at place ${third}, counted from 0. That is in front of the piece already, so it stays: ${lettersOf(i - left + 1)}.`, vars: { left, best }, text: { cells: text, span: { piece: [left, i] }, tone: { now: [i], good: range(left, i), ...(jump ? { bad: [third], gone: range(0, third) } : { gone: range(0, left) }) } }, places: { pairs: notes(), tone: { now: [c] } } }
        }
        yield { at: 'end', say: `The text is at its end. The longest piece had ${lettersOf(best)}.`, vars: { best }, text: { cells: text }, places: { pairs: notes() } }
        return best
      },
      code: {
        python: `
def longest_sign(text):
    older, newer = {}, {}                            #@ begin
    left = best = 0                                  #@ begin
    for i, letter in enumerate(text):
        left = max(left, older.get(letter, -1) + 1)  #@ jump
        older[letter] = newer.get(letter, -1)        #@ note
        newer[letter] = i                            #@ note
        best = max(best, i - left + 1)               #@ best
    return best                                      #@ end
`,
        js: `
function longestSign(text) {
  const older = {}, newer = {};                      //@ begin
  let left = 0, best = 0;                            //@ begin
  for (let i = 0; i < text.length; i++) {
    const letter = text[i];
    left = Math.max(left, (older[letter] ?? -1) + 1);  //@ jump
    older[letter] = newer[letter] ?? -1;             //@ note
    newer[letter] = i;                               //@ note
    best = Math.max(best, i - left + 1);             //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int longestSign(String text) {
    int[] older = new int[128], newer = new int[128];  //@ begin
    Arrays.fill(older, -1);                          //@ begin
    Arrays.fill(newer, -1);                          //@ begin
    int left = 0, best = 0;                          //@ begin
    for (int i = 0; i < text.length(); i++) {
      char letter = text.charAt(i);
      left = Math.max(left, older[letter] + 1);      //@ jump
      older[letter] = newer[letter];                 //@ note
      newer[letter] = i;                             //@ note
      best = Math.max(best, i - left + 1);           //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestSign(const string& text) {
  vector<int> older(128, -1), newer(128, -1);        //@ begin
  int left = 0, best = 0, n = text.size();           //@ begin
  for (int i = 0; i < n; i++) {
    char letter = text[i];
    left = max(left, older[letter] + 1);             //@ jump
    older[letter] = newer[letter];                   //@ note
    newer[letter] = i;                               //@ note
    best = max(best, i - left + 1);                  //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'count-and-give-back',
      name: 'Count in a window and give letters back',
      time: 'O(n)', space: 'O(a)',
      cost: 'Each letter comes into the window once and leaves it once at most, so 200,000 small steps for the longest text. a is the number of different letters.',
      idea: [
        'Lay the letters one after the other and keep count of them. Only the letter that has just come can be there three times, because all counts were fine before.',
        'Then give letters back on the left, one by one, until one of this kind is among them. Now the window is fine again, and it is the longest one that ends here.',
      ],
      right: 'The window never holds a letter three times after the loop, so every length that is noted can really be laid. And it gives back no letter too many: as long as the third one is still in the window, no piece that begins there and ends here is allowed. So for each right end the longest piece is found, and one of these is the answer.',
      use: 'The way to learn. The same loop works for every rule that only gets worse when letters are added: another number for each letter, a sum, a number of kinds.',
      views: { text: { type: 'row', label: 'text' }, count: { type: 'map', label: 'letters in the window' } },
      *steps({ text }) {
        const many = {}
        let left = 0, best = 0
        yield { at: 'begin', say: 'The window is empty, and so is the board.', vars: { left, best }, text: { cells: text }, count: { pairs: [] } }
        for (let right = 0; right < text.length; right++) {
          const c = text[right]
          many[c] = (many[c] ?? 0) + 1
          if (many[c] > 2) {
            yield { at: 'take', say: `${c} is there three times now. One of them has to go back into the box.`, vars: { left, best }, text: { cells: text, span: { window: [left, right] }, tone: { bad: range(left, right + 1).filter((i) => text[i] === c), kept: range(left, right + 1).filter((i) => text[i] !== c), gone: range(0, left) } }, count: { pairs: counted(text.slice(left, right + 1)), tone: { bad: [c] } } }
            const from = left
            while (many[c] > 2) many[text[left++]]--
            const back = [...text.slice(from, left)]
            best = Math.max(best, right - left + 1)
            yield { at: ['back', 'best'], say: `Give back ${back.length > 1 ? `${back.slice(0, -1).join(', ')} and ${back.at(-1)}` : back[0]} from the left. Two ${c} are left, and the window has ${lettersOf(right - left + 1)}.`, vars: { left, best }, text: { cells: text, span: { window: [left, right] }, tone: { good: range(left, right + 1), bad: range(from, left), gone: range(0, from) } }, count: { pairs: counted(text.slice(left, right + 1)) } }
          } else {
            const better = right - left + 1 > best
            best = Math.max(best, right - left + 1)
            yield { at: ['take', 'best'], say: `${c} comes in${many[c] === 2 ? ', now there are two of it' : ''}. ${lettersOf(right - left + 1)}${better ? ', the most so far' : ''}.`, vars: { left, best }, text: { cells: text, span: { window: [left, right] }, tone: { now: [right], good: range(left, right), gone: range(0, left) } }, count: { pairs: counted(text.slice(left, right + 1)), tone: { now: [c] } } }
          }
        }
        yield { at: 'end', say: `No letter is left. The longest window had ${lettersOf(best)}.`, vars: { best }, text: { cells: text }, count: { pairs: [] } }
        return best
      },
      code: {
        python: `
from collections import defaultdict

def longest_sign(text):
    count = defaultdict(int)                         #@ begin
    left = best = 0                                  #@ begin
    for right, letter in enumerate(text):
        count[letter] += 1                           #@ take
        while count[letter] > 2:                     #@ take
            count[text[left]] -= 1                   #@ back
            left += 1                                #@ back
        best = max(best, right - left + 1)           #@ best
    return best                                      #@ end
`,
        js: `
function longestSign(text) {
  const count = {};                                  //@ begin
  let left = 0, best = 0;                            //@ begin
  for (let right = 0; right < text.length; right++) {
    const letter = text[right];                      //@ take
    count[letter] = (count[letter] ?? 0) + 1;        //@ take
    while (count[letter] > 2) {                      //@ take
      count[text[left]]--;                           //@ back
      left++;                                        //@ back
    }
    best = Math.max(best, right - left + 1);         //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestSign(String text) {
    int[] count = new int[128];                      //@ begin
    int left = 0, best = 0;                          //@ begin
    for (int right = 0; right < text.length(); right++) {
      char letter = text.charAt(right);              //@ take
      count[letter]++;                               //@ take
      while (count[letter] > 2) {                    //@ take
        count[text.charAt(left)]--;                  //@ back
        left++;                                      //@ back
      }
      best = Math.max(best, right - left + 1);       //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestSign(const string& text) {
  vector<int> count(128, 0);                         //@ begin
  int left = 0, best = 0, n = text.size();           //@ begin
  for (int right = 0; right < n; right++) {
    char letter = text[right];                       //@ take
    count[letter]++;                                 //@ take
    while (count[letter] > 2) {                      //@ take
      count[text[left]]--;                           //@ back
      left++;                                        //@ back
    }
    best = max(best, right - left + 1);              //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes away one letter only',
      js: `
function longestSign(text) {
  const count = {};
  let left = 0, best = 0;
  for (let right = 0; right < text.length; right++) {
    count[text[right]] = (count[text[right]] ?? 0) + 1;
    if (count[text[right]] > 2) {
      count[text[left]]--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Picks two of each letter from anywhere',
      js: `
function longestSign(text) {
  const count = {};
  for (const letter of text) count[letter] = Math.min(2, (count[letter] ?? 0) + 1);
  return Object.values(count).reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Begins anew with the third letter',
      js: `
function longestSign(text) {
  let count = {}, size = 0, best = 0;
  for (const letter of text) {
    if ((count[letter] ?? 0) === 2) {
      count = {};
      size = 0;
    }
    count[letter] = (count[letter] ?? 0) + 1;
    size++;
    best = Math.max(best, size);
  }
  return best;
}
`,
    },
    {
      name: 'Lets the left end jump back',
      js: `
function longestSign(text) {
  const older = {}, newer = {};
  let left = 0, best = 0;
  for (let i = 0; i < text.length; i++) {
    const letter = text[i];
    if (older[letter] !== undefined) left = older[letter] + 1;
    if (newer[letter] !== undefined) older[letter] = newer[letter];
    newer[letter] = i;
    best = Math.max(best, i - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Allows each letter only once',
      js: `
function longestSign(text) {
  const last = {};
  let left = 0, best = 0;
  for (let i = 0; i < text.length; i++) {
    if (last[text[i]] >= left) left = last[text[i]] + 1;
    last[text[i]] = i;
    best = Math.max(best, i - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Allows three of a kind',
      js: `
function longestSign(text) {
  const count = {};
  let left = 0, best = 0;
  for (let right = 0; right < text.length; right++) {
    count[text[right]] = (count[text[right]] ?? 0) + 1;
    while (count[text[right]] > 3) count[text[left++]]--;
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Notes a piece only when a letter is too many',
      js: `
function longestSign(text) {
  const count = {};
  let left = 0, best = 0;
  for (let right = 0; right < text.length; right++) {
    const letter = text[right];
    count[letter] = (count[letter] ?? 0) + 1;
    if (count[letter] > 2) {
      best = Math.max(best, right - left);
      while (count[letter] > 2) count[text[left++]]--;
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'An if where a loop is needed', text: 'The letter at the left edge is often another one than the one that is there too often. Go on giving back until the count of the new letter is down to 2 again.', wrong: 'Takes away one letter only', shows: { text: 'baaab' } },
    { title: 'Throwing everything away', text: 'Beginning anew with the third letter loses what stands between the earlier ones. Only the oldest of the three has to go, together with what is in front of it.', wrong: 'Begins anew with the third letter', shows: { text: 'attractions' } },
    { title: 'A left end that goes back', text: 'With remembered places the older one may lie in front of the window. Take the larger of the old left end and the new one, otherwise letters come back that had to go because of another letter.', wrong: 'Lets the left end jump back', shows: { text: 'aabbbccaa' } },
    { title: 'Forgetting the last piece', text: 'The longest piece can reach up to the end of the text, and no third letter comes there to end it. Compare after every letter, or once more behind the loop.', wrong: 'Notes a piece only when a letter is too many', shows: { text: 'oooabcdef' } },
  ],
  questions: [
    { q: 'Why does the left end never have to go back?', a: 'If a piece that ends at some letter may not begin further left, a piece that ends later may not either: it holds all of it and more. So both ends only move to the right.' },
    { q: 'What if each letter may occur k times?', a: 'Write `k` instead of 2 in the loop. With remembered places you would need the last k places of each letter, a small queue for each.' },
    { q: 'What if the box has a different number of each letter?', a: 'Compare the count of the new letter with its own number. Nothing else changes, because still only the new letter can be too many.' },
    { q: 'How do I return the piece itself?', a: 'When `best` grows, note the left end too. At the end, cut out the piece with the best length from there.' },
  ],
  related: ['longest-stretch-without-repeats', 'longest-stretch-with-at-most-k-kinds', 'count-windows-of-k-different-letters', 'smallest-window-with-all-letters'],
}
