const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isVowel = (letter) => 'aeiou'.includes(letter)
const vowels = (n) => (n === 0 ? 'no vowel' : n === 1 ? '1 vowel' : `${n} vowels`)

export default {
  rank: 4002,
  title: 'Most vowels in a window',
  also: ['maximum number of vowels in a substring of given length', 'count vowels sliding window'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'sliding-window': 'counts-in-a-window' },
  tags: ['sliding window', 'counting'],
  topics: ['arrays'],
  about: 'Look at all pieces of exactly k letters in a text and find out how many vowels the best of them has.',

  task: [
    'A choir can hold a long note only on a vowel. The line to be sung is the `text`, written in small letters without spaces. The conductor wants a piece of exactly `k` letters that stand side by side, with as many vowels in it as possible.',
    'Return how many vowels the best piece has. The vowels are a, e, i, o and u. The letter y is not one of them.',
  ],
  call: {
    name: 'mostVowels',
    takes: {
      text: { type: 'string', label: 'Text', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 12 },
      k: { type: 'int', label: 'Letters in the piece k', min: 1, max: 200000, most: 12 },
    },
    gives: 'int',
    valid: ({ text, k }) => (k > text.length ? `Letters in the piece k: the text has only ${text.length}, so k can be ${text.length} at most.` : undefined),
  },
  examples: [
    { in: { text: 'layoutidea', k: 4 }, out: 3, why: 'The piece “ayou” has a, o and u. “outi” and “idea” have three vowels as well, and no piece has four.' },
    { in: { text: 'crispyonion', k: 5 }, out: 3, why: 'In “onion” the vowels are o, i and o. The same vowel may count more than once.' },
    { in: { text: 'crypt', k: 2 }, out: 0, why: 'The word has no a, e, i, o or u at all, so every piece has 0.' },
  ],
  limits: [
    { is: '1 to 200,000 letters, k from 1 to their number', so: 'Reading every piece from its first to its last letter can take 10 billion looks.', met: ({ text, k }) => text.length === 200000 && k === 100000 },
  ],
  hints: [
    'Write a 1 under each vowel and a 0 under each other letter. What is the question now about?',
    'Two pieces that begin one letter apart have all letters in common except for two. When does the number of vowels change, and by how much?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}, piece) => ({ say, text: { cells: text, tone, span: piece ? { piece } : {} } })
      yield draw('You get a text and a length, here ten letters and k = 4.')
      yield draw('These are the vowels. The y is none, here only a, e, i, o and u count.', { good: [1, 3, 4, 6, 8, 9], bad: [2] })
      yield draw('A piece has exactly four letters side by side. “layo” has two vowels.', { good: [1, 3] }, [0, 3])
      yield draw('Picking a, o, u and i on their own is not allowed. They do not stand together.', { bad: [1, 3, 4, 6] })
      yield draw('“ayou” has three vowels, and no piece of four letters has more. The answer is 3.', { good: [1, 3, 4] }, [1, 4])
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'y', k: 1 }, breaks: 'Taking y for a vowel. The task names five, and y is not among them.', catches: ['Takes y for a vowel'] },
    { name: 'The same vowel four times', in: { text: 'baaaab', k: 3 }, breaks: 'Counting how many different vowels there are. The three a in the window are three vowels.', catches: ['Counts different vowels', 'Makes the window one too wide'] },
    { name: 'Vowels and others take turns', in: { text: 'banana', k: 5 }, breaks: 'Looking for vowels that stand directly side by side. No two do here, but “anana” has three.', catches: ['Looks for vowels side by side'] },
    { name: 'The best piece comes first', in: { text: 'aeixxoxx', k: 3 }, breaks: 'Comparing only once the window has moved. “aei” stands at the very beginning and does not come back.', catches: ['Forgets the first piece'] },
    { name: 'The best piece comes last', in: { text: 'oxxexxooa', k: 3 }, breaks: 'A loop that ends one piece too early and never sees “ooa”.', catches: ['Stops before the last piece'] },
    { name: 'The whole text', in: { text: 'museum', k: 6 }, breaks: 'A loop that never runs when k is the length of the text. There is one piece, with three vowels.', catches: ['Stops before the last piece', 'Forgets the first piece'] },
    { name: 'One vowel just outside', in: { text: 'zoazzuez', k: 4 }, breaks: 'A window that is one letter too wide. Five letters can hold three of these vowels, four only two.', catches: ['Makes the window one too wide', 'Never lets a letter go'] },
    { name: 'Largest size, twenty letters', size: 200000, make: (r, n) => ({ text: r.word(n, 'aeioubcdfghjklmnpqrstvwxyz'), k: Math.min(20, n) }), breaks: 'Small slips at the edges of the window. The best of nearly 200,000 pieces has to be exact.', catches: ['Takes y for a vowel', 'Never lets a letter go'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Reading 100,000 letters again for each of the 100,001 pieces.', catches: ['read-each-piece', 'Never lets a letter go'] },
    { name: 'Largest size, vowels at the end', size: 200000, make: (r, n, k = n >> 1) => ({ text: 'n'.repeat(k) + 'o'.repeat(k), k }), want: ({ k }) => k, breaks: 'Code that stops as soon as the count has not grown for a while, or that drops the last piece.', catches: ['read-each-piece', 'Stops before the last piece', 'Counts different vowels'] },
    { name: 'Largest size, one piece', size: 200000, make: (r, n, pairs = n >> 1) => ({ text: 'ab'.repeat(pairs), k: 2 * pairs }), want: ({ k }) => k / 2, breaks: 'A window that lets a letter go before it is full. Here it never has to move.', catches: ['Looks for vowels side by side'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ text: r.word(n, n > 12 ? 'abcdefghijklmnopqrstuvwxyz' : r.pick(['aeiouyxz', 'aeixy', 'abcdeyo'])), k: n > 12 ? n >> 1 : r.int(1, n) }),
  worst: (n) => ({ text: Array.from({ length: n }, (_, i) => 'abcdefghijklmnopqrstuvwxyz'[(i * 7) % 26]).join(''), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'read-each-piece',
      name: 'Read every piece',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'There are n − k + 1 pieces with k letters each. Ten letters and k = 4 make 28 looks, for a text with only 10 letters.',
      idea: 'Let the piece begin at every place from which `k` letters still fit. Count its vowels from the first to the last letter, and keep the largest number.',
      right: 'Each piece of `k` letters has one first letter, and all possible first letters are tried. The vowels of a piece are counted directly, so the largest count is the one asked for.',
      use: 'For a single line of text this is fast enough.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text, k }) {
        const n = text.length
        let best = 0
        yield { at: 'begin', say: `${n === k ? 'One piece' : `${n - k + 1} pieces`} of ${k} ${k === 1 ? 'letter' : 'letters'} ${n === k ? 'fits' : 'fit'} into the text. Read each of them.`, vars: { k, best }, text: { cells: text } }
        for (let start = 0; start + k <= n; start++) {
          const inside = range(start, start + k), good = inside.filter((i) => isVowel(text[i])), better = good.length > best
          best = Math.max(best, good.length)
          yield { at: ['count', ...(better ? ['best'] : [])], say: `“${text.slice(start, start + k)}” has ${vowels(good.length)}${better ? ', the most so far.' : good.length === best ? `. ${best} is the best already.` : `, fewer than ${best}.`}`, vars: { k, start, best }, text: { cells: text, at: { start }, span: { piece: [start, start + k - 1] }, tone: { good, gone: range(0, start) } } }
        }
        yield { at: 'end', say: `All pieces are read. The best one has ${vowels(best)}.`, vars: { k, best }, text: { cells: text } }
        return best
      },
      code: {
        python: `
def most_vowels(text, k):
    best = 0                                 #@ begin
    for start in range(len(text) - k + 1):
        count = 0                            #@ count
        for i in range(start, start + k):    #@ count
            if text[i] in "aeiou":           #@ count
                count += 1                   #@ count
        if count > best:
            best = count                     #@ best
    return best                              #@ end
`,
        js: `
function mostVowels(text, k) {
  let best = 0;                                      //@ begin
  for (let start = 0; start + k <= text.length; start++) {
    let count = 0;                                   //@ count
    for (let i = start; i < start + k; i++) {        //@ count
      if ('aeiou'.includes(text[i])) count++;        //@ count
    }
    if (count > best) best = count;                  //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int mostVowels(String text, int k) {
    int best = 0;                                    //@ begin
    for (int start = 0; start + k <= text.length(); start++) {
      int count = 0;                                 //@ count
      for (int i = start; i < start + k; i++) {      //@ count
        if ("aeiou".indexOf(text.charAt(i)) >= 0) count++;  //@ count
      }
      if (count > best) best = count;                //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool isVowel(char c) {
  return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
}

int mostVowels(const string& text, int k) {
  int best = 0, n = text.size();                     //@ begin
  for (int start = 0; start + k <= n; start++) {
    int count = 0;                                   //@ count
    for (int i = start; i < start + k; i++) {        //@ count
      if (isVowel(text[i])) count++;                 //@ count
    }
    if (count > best) best = count;                  //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'one-in-one-out',
      name: 'One letter in, one letter out',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each letter is looked at twice at most: when it comes in, and `k` letters later when it goes out.',
      idea: [
        'Under each vowel stands a 1 and under every other letter a 0. The number of vowels in a piece is then the sum of `k` neighbours, and a sum can be carried along.',
        'When the window moves on by one letter, the count goes up by one if the new letter is a vowel, and down by one if the letter that leaves was one. The letters in between are not read again.',
      ],
      right: 'The count is right for the first window, because its letters are counted one by one. Each move changes the window at exactly two places, and both are settled. So the count stays right, and the largest one over all windows is the answer.',
      use: 'For long texts, and for any yes-or-no property of the letters: digits, capitals, letters out of a given list.',
      views: { text: { type: 'row', label: 'text' }, marks: { type: 'row', label: '1 for a vowel, 0 for any other letter', index: false } },
      *steps({ text, k }) {
        const n = text.length, marks = [...text].map((c) => (isVowel(c) ? 1 : 0))
        let count = 0, best = 0
        yield { at: 'begin', say: 'Write a 1 under each vowel. Now a piece with many vowels is a piece with a large sum.', vars: { k, count, best }, text: { cells: text, tone: { good: range(0, n).filter((i) => marks[i]) } }, marks: { cells: marks, tone: { good: range(0, n).filter((i) => marks[i]) } } }
        for (let i = 0; i < n; i++) {
          const first = Math.max(0, i - k + 1), full = i >= k - 1, out = i >= k ? text[i - k] : null, before = count
          count += marks[i]
          if (out !== null) count -= marks[i - k]
          const better = full && count > best
          if (better) best = count
          const says = [`${text[i]} comes in: ${marks[i] ? 'plus 1' : 'no vowel'}.`]
          if (out !== null) says.push(`${out} goes out: ${marks[i - k] ? 'minus 1' : 'it was none'}.`)
          says.push(!full ? `${count} so far, but the window is not full.` : count === before && out !== null ? `The count stays ${count}.` : `The count is ${count}${better ? ', a new best' : ''}.`)
          yield { at: ['enter', ...(marks[i] ? ['plus'] : []), ...(out !== null ? ['leave', ...(marks[i - k] ? ['minus'] : [])] : []), ...(better ? ['best'] : [])], say: says.join(' '), vars: { k, count, best }, text: { cells: text, span: { window: [first, i] }, tone: { now: [i], ...(out !== null ? { bad: [i - k], gone: range(0, i - k) } : {}) } }, marks: { cells: marks, tone: { good: range(first, i + 1).filter((j) => marks[j]), ...(out !== null ? { bad: marks[i - k] ? [i - k] : [], gone: range(0, i - k + (marks[i - k] ? 0 : 1)) } : {}) } } }
        }
        yield { at: 'end', say: `The window is at the end. At most ${vowels(best)} stood in it at once.`, vars: { k, best }, text: { cells: text }, marks: { cells: marks } }
        return best
      },
      code: {
        python: `
def most_vowels(text, k):
    count = best = 0                                 #@ begin
    for i, letter in enumerate(text):
        if letter in "aeiou":                        #@ enter
            count += 1                               #@ plus
        if i >= k and text[i - k] in "aeiou":        #@ leave
            count -= 1                               #@ minus
        if i >= k - 1 and count > best:
            best = count                             #@ best
    return best                                      #@ end
`,
        js: `
function mostVowels(text, k) {
  let count = 0, best = 0;                           //@ begin
  for (let i = 0; i < text.length; i++) {
    if ('aeiou'.includes(text[i])) count++;          //@ enter plus
    if (i >= k && 'aeiou'.includes(text[i - k])) count--;  //@ leave minus
    if (i >= k - 1 && count > best) best = count;    //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int mostVowels(String text, int k) {
    int count = 0, best = 0;                         //@ begin
    for (int i = 0; i < text.length(); i++) {
      if (isVowel(text.charAt(i))) count++;          //@ enter plus
      if (i >= k && isVowel(text.charAt(i - k))) count--;  //@ leave minus
      if (i >= k - 1 && count > best) best = count;  //@ best
    }
    return best;                                     //@ end
  }

  static boolean isVowel(char letter) {
    return "aeiou".indexOf(letter) >= 0;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool isVowel(char c) {
  return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
}

int mostVowels(const string& text, int k) {
  int count = 0, best = 0, n = text.size();          //@ begin
  for (int i = 0; i < n; i++) {
    if (isVowel(text[i])) count++;                   //@ enter plus
    if (i >= k && isVowel(text[i - k])) count--;     //@ leave minus
    if (i >= k - 1 && count > best) best = count;    //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Never lets a letter go',
      js: `
function mostVowels(text, k) {
  let count = 0, best = 0;
  for (let i = 0; i < text.length; i++) {
    if ('aeiou'.includes(text[i])) count++;
    if (i >= k - 1) best = Math.max(best, count);
  }
  return Math.min(best, k);
}
`,
    },
    {
      name: 'Takes y for a vowel',
      js: `
function mostVowels(text, k) {
  let count = 0, best = 0;
  for (let i = 0; i < text.length; i++) {
    if ('aeiouy'.includes(text[i])) count++;
    if (i >= k && 'aeiouy'.includes(text[i - k])) count--;
    if (i >= k - 1) best = Math.max(best, count);
  }
  return best;
}
`,
    },
    {
      name: 'Looks for vowels side by side',
      js: `
function mostVowels(text, k) {
  let run = 0, best = 0;
  for (const letter of text) {
    run = 'aeiou'.includes(letter) ? run + 1 : 0;
    best = Math.max(best, Math.min(run, k));
  }
  return best;
}
`,
    },
    {
      name: 'Counts different vowels',
      js: `
function mostVowels(text, k) {
  const seen = { a: 0, e: 0, i: 0, o: 0, u: 0 };
  let kinds = 0, best = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] in seen && seen[text[i]]++ === 0) kinds++;
    if (i >= k && text[i - k] in seen && --seen[text[i - k]] === 0) kinds--;
    if (i >= k - 1) best = Math.max(best, kinds);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the first piece',
      js: `
function mostVowels(text, k) {
  let count = 0, best = 0;
  for (let i = 0; i < k; i++) if ('aeiou'.includes(text[i])) count++;
  for (let i = k; i < text.length; i++) {
    if ('aeiou'.includes(text[i])) count++;
    if ('aeiou'.includes(text[i - k])) count--;
    best = Math.max(best, count);
  }
  return best;
}
`,
    },
    {
      name: 'Stops before the last piece',
      js: `
function mostVowels(text, k) {
  let count = 0, best = 0;
  for (let i = 0; i < text.length - 1; i++) {
    if ('aeiou'.includes(text[i])) count++;
    if (i >= k && 'aeiou'.includes(text[i - k])) count--;
    if (i >= k - 1) best = Math.max(best, count);
  }
  return best;
}
`,
    },
    {
      name: 'Makes the window one too wide',
      js: `
function mostVowels(text, k) {
  let count = 0, best = 0;
  for (let i = 0; i < text.length; i++) {
    if ('aeiou'.includes(text[i])) count++;
    if (i > k && 'aeiou'.includes(text[i - k - 1])) count--;
    best = Math.max(best, count);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'The leaving letter is never taken off', text: 'Without `count--` the count only grows and ends at all vowels of the text. In “zoazzuez” with k = 4 it reaches 4, but no piece of four letters has more than two.', wrong: 'Never lets a letter go', shows: { text: 'zoazzuez', k: 4 } },
    { title: 'Looking for vowels side by side', text: 'The piece has to be without gaps, but the vowels in it need not touch. In “banana” no two vowels stand together, and “anana” still has three of them.', wrong: 'Looks for vowels side by side', shows: { text: 'banana', k: 5 } },
    { title: 'Counting each vowel once', text: 'A set of the vowels in the window says how many different ones there are. For “baaaab” that is 1, but the window “aaa” has three.', wrong: 'Counts different vowels', shows: { text: 'baaaab', k: 3 } },
    { title: 'A window that is one letter too wide', text: 'When the letter at place `i` comes in, the one at place `i − k` has to go. With `i − k − 1` the window holds k + 1 letters.', wrong: 'Makes the window one too wide', shows: { text: 'zoazzuez', k: 4 } },
  ],
  questions: [
    { q: 'Can the search end early?', a: 'Yes. When a window has only vowels, the count is k, and more is impossible. So the loop may stop there. In the worst case that never happens, and the time stays O(n).' },
    { q: 'How do I return the piece itself?', a: 'Remember `i` whenever the best count grows. The piece then starts at place `i − k + 1` and has k letters. If several are equally good, this gives the first of them.' },
    { q: 'What changes for capital letters?', a: 'Only the test for a vowel: put the capitals into the list as well, or turn each letter into a small one before it is tested. The window does not notice.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'where-the-shuffled-word-hides', 'different-values-in-every-window', 'stretches-with-all-three-letters'],
}
