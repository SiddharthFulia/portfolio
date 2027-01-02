const PRIME = 1000000007
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'
const digitOf = (letter) => letter.charCodeAt(0) - 96
const printOf = (piece) => [...piece].reduce((value, letter) => (value * 31 + digitOf(letter)) % PRIME, 0)
const powerOf = (times) => Array.from({ length: times }).reduce((p) => (p * 31) % PRIME, 1)
const t = (x) => `${x}`.replace('-', '−')
// A cell holds four digits. What is longer is drawn by its size only, such as 8·10⁸.
const short = (x) => (x < 10000 ? x : `${String(x)[0]}·10${'⁴⁵⁶⁷⁸⁹'[String(x).length - 5]}`)
// What each letter in the window is worth, as digit times power, with blanks around it.
const worthOf = (text, k, at) => [...text].map((letter, i) => (i >= at && i < at + k ? short((digitOf(letter) * powerOf(at + k - 1 - i)) % PRIME) : ''))

export default {
  rank: 6001,
  title: 'Fingerprints of all windows',
  known: ['rolling hash'],
  also: ['hash of every substring of length k', 'sliding window hash', 'rabin karp rolling hash by hand'],
  level: 'easy',
  sections: ['sliding-window', 'hashing'],
  parts: { 'sliding-window': 'fixed-size', 'advanced-strings': 'rolling-hash' },
  tags: ['rolling hash', 'remainders', 'sliding window'],
  topics: ['hash-tables'],
  about: 'A reader sees k letters of a long strip at a time. Write down the fingerprint of what it sees at every stop.',

  task: [
    'A strip with a long `text` is pulled through a reader that shows `k` letters at a time. After each pull by one letter the reader writes down a number for what it sees, the fingerprint.',
    'For the fingerprint each letter is a digit: a = 1, b = 2, up to z = 26. The `k` digits are read as a number in base 31, just as 274 means 2 · 10² + 7 · 10 + 4 in base 10. What counts is the remainder of this number after dividing it by 1,000,000,007.',
    'Return the fingerprints of all pieces of `k` neighbouring letters, from the front of the text to its end.',
  ],
  call: {
    name: 'allFingerprints',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      k: { type: 'int', label: 'Letters in the window', min: 1, max: 100000, most: 10 },
    },
    gives: 'int[]',
    valid: ({ text, k }) => (k <= text.length ? undefined : 'The window cannot be longer than the text.'),
  },
  examples: [
    { in: { text: 'badcab', k: 3 }, out: [1957, 1088, 3938, 2916], why: '“bad” is 2 · 961 + 1 · 31 + 4 = 1957. Then come “adc”, “dca” and “cab”.' },
    { in: { text: 'zebra', k: 1 }, out: [26, 5, 2, 18, 1], why: 'With one letter in the window the fingerprint is the digit itself.' },
    { in: { text: 'nanana', k: 2 }, out: [435, 45, 435, 45, 435], why: '“na” is 14 · 31 + 1 and “an” is 1 · 31 + 14. Equal windows are listed each time.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'With a window of 50,000 letters there are 50,001 windows. Reading each one in full takes 2.5 billion steps.' },
    { is: 'k from 1 to the length of the text', so: 'There are always n − k + 1 windows. When k is the whole length, there is one.' },
  ],
  hints: [
    'Two neighbouring windows have almost all letters in common. Which one leaves, and which one comes in?',
    'In “bad” the b is worth 2 · 961. Take that away. What has to happen with the digits that stay, so that a new one fits behind them?',
    'The power in front of the leaving letter is the same for every window, so work it out once. And what if the difference falls below 0?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, prints: { type: 'row', label: 'fingerprints', index: false } },
    *steps({ text, k }) {
      const all = [1957, 1088, 3938, 2916]
      const draw = (say, from, done, tone = {}) => ({ say, text: { cells: text, span: from < 0 ? {} : { window: [from, from + k - 1] }, tone }, prints: { cells: all.map((x, i) => (i < done ? x : '')), tone: done && from >= 0 ? { now: [done - 1] } : {} } })
      yield draw('Six letters pass the reader, and it shows three of them at a time.', -1, 0)
      yield draw('It begins with b, a, d. That is 2 · 961 + 1 · 31 + 4 = 1957, because 961 is 31 · 31.', 0, 1, { now: [0, 1, 2] })
      yield draw('One pull further it shows a, d, c: 1 · 961 + 4 · 31 + 3 = 1088.', 1, 2, { now: [1, 2, 3] })
      yield draw('With c, a, b at the end of the strip the reader is done. “ab” alone is too short for a window.', 3, 4, { now: [3, 4, 5] })
      yield draw('Asked for are all four numbers, in this order.', -1, 4)
    },
  },
  hidden: [
    { name: 'A single letter', in: { text: 'q', k: 1 }, breaks: 'Counting n − k windows. Here that would be none, but one letter is one window.' },
    { name: 'The window is the whole text', in: { text: 'melon', k: 5 }, breaks: 'Waiting for a letter that leaves before anything is written down. Here nothing ever leaves.', catches: ['Gives the first letter the smallest place'] },
    { name: 'One letter at a time', in: { text: 'azcb', k: 1 }, breaks: 'Taking the leaving letter with 31 to the power of k. In a window of one letter it is worth just its digit.', catches: ['Takes the leaving letter one power too high'] },
    { name: 'Only the letter a', in: { text: 'aaaaa', k: 2 }, breaks: 'Listing a fingerprint only when it is new. The four windows are equal, and still each one gets its number.', catches: ['Lists equal windows only once'] },
    { name: 'Seven of nine letters', in: { text: 'raindrops', k: 7 }, breaks: 'Forgetting that the difference of two remainders can be negative. It is, as soon as the first letter is taken out.', catches: ['Keeps a negative remainder'] },
    { name: 'The largest digits', in: { text: 'zzzzzzzzz', k: 7 }, breaks: 'Multiplying in 32 bits. 31 times a remainder can reach 31 billion, and the upper bits get lost.', catches: ['Multiplies in 32 bits'] },
    { name: 'The same piece again and again', in: { text: 'dadadadad', k: 4 }, breaks: 'Skipping windows that were there before, as in a search for different pieces. Here only two kinds take turns.', catches: ['Lists equal windows only once'] },
    { name: 'Largest size, half the text seen', size: 100000, make: (r, n) => ({ text: r.word(n, ALPHABET), k: n >> 1 }), breaks: 'Reading every window from its first letter on: 50,001 windows of 50,000 letters each.', catches: ['each-window-anew', 'Keeps a negative remainder', 'Multiplies in 32 bits'] },
    { name: 'Largest size, z all through', size: 100000, make: (r, n) => ({ text: 'z'.repeat(n), k: Math.max(1, Math.floor(n * 0.4)) }), breaks: 'Any slip that adds up over many pulls. All windows are equal here, so all numbers have to be as well.', catches: ['each-window-anew', 'Takes the leaving letter one power too high', 'Lists equal windows only once'] },
    { name: 'Largest size, one window', size: 100000, make: (r, n) => ({ text: r.word(n, ALPHABET), k: n }), breaks: 'Keeping the products in 32 bits. Every one of the 100,000 steps multiplies a remainder of up to a billion by 31.', catches: ['Multiplies in 32 bits'] },
    { name: 'Largest size, two letters seen', size: 100000, make: (r, n) => ({ text: r.word(n, ALPHABET), k: 2 }), breaks: 'Listing each number once. Of 99,999 windows with two letters at most 676 are different.', catches: ['Lists equal windows only once', 'Takes the leaving letter one power too high'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ text: r.word(n, n > 10 ? ALPHABET : 'abcz'), k: n > 10 ? r.int(1, n) : r.chance(0.5) ? Math.max(1, n - r.int(0, 3)) : r.int(1, n) }),
  worst: (n) => ({ text: Array.from({ length: n }, (_, i) => 'zyxab'[i % 5]).join(''), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'each-window-anew',
      name: 'Read every window from its first letter',
      time: 'O(n · k)', space: 'O(1)',
      growth: false,
      cost: 'There are n − k + 1 windows with k letters each. That is most when the window is half as long as the text: 2.5 billion steps for 100,000 letters. The returned list is not counted as space.',
      idea: [
        'A fingerprint can be read off letter by letter. Begin with 0. For each letter multiply what you have by 31, which moves all digits up by one place, and add the new digit.',
        'Take the remainder after every letter, so that the number stays small. Then begin again at 0 for the next window.',
      ],
      right: 'After every letter the value is the remainder of the number read so far. Multiplying by 31 and adding a digit is how a number in base 31 grows, and dropping multiples of the prime on the way changes nothing in the last remainder. Every window gets this reading once.',
      use: 'For short windows, and to check the quick way on a few lines of text.',
      views: { text: { type: 'row', label: 'text' }, prints: { type: 'row', label: 'fingerprints', index: false } },
      *steps({ text, k }) {
        const count = text.length - k + 1, prints = []
        const cells = () => Array.from({ length: count }, (_, i) => (i < prints.length ? short(prints[i]) : ''))
        yield { at: 'begin', say: `${text.length} letters and a window of ${k}: the reader stops at ${count === 1 ? 'one place' : `${count} places`}.`, vars: {}, text: { cells: text }, prints: { cells: cells() } }
        for (let from = 0; from < count; from++) {
          const piece = text.slice(from, from + k), parts = []
          let value = 0
          for (const letter of piece) { parts.push(value ? `${value} · 31 + ${digitOf(letter)}` : `${digitOf(letter)}`); value = (value * 31 + digitOf(letter)) % PRIME }
          prints.push(value)
          const last = parts.at(-1)
          yield { at: ['read', 'write'], say: k === 1 ? `“${piece}” alone is the digit ${value}.` : `“${piece}” from its first letter on: ${k === 2 ? last : k === 3 ? `${parts[1]} = ${printOf(piece.slice(0, 2))}, then ${last}` : `${k} letters, the last step is ${last}`} ${k > 6 && value < PRIME && piece.length > 6 ? `and leaves ${value}` : `= ${value}`}.`, vars: { value }, text: { cells: text, span: { window: [from, from + k - 1] }, tone: { now: Array.from({ length: k }, (_, i) => from + i) } }, prints: { cells: cells(), tone: { now: [from] } } }
        }
        yield { at: 'end', say: `One pull more, and the window would hang over the end. So ${count === 1 ? 'there is only this number' : `these ${count} numbers are all`}.`, vars: {}, text: { cells: text, span: {}, tone: {} }, prints: { cells: cells(), tone: { good: prints.map((_, i) => i) } } }
        return prints
      },
      code: {
        python: `
def all_fingerprints(text, k):
    prime = 1000000007                                       #@ begin
    prints = []                                              #@ begin
    for start in range(len(text) - k + 1):
        value = 0                                            #@ read
        for i in range(start, start + k):                    #@ read
            value = (value * 31 + ord(text[i]) - 96) % prime  #@ read
        prints.append(value)                                 #@ write
    return prints                                            #@ end
`,
        js: `
function allFingerprints(text, k) {
  const prime = 1000000007;                                  //@ begin
  const prints = [];                                         //@ begin
  for (let start = 0; start + k <= text.length; start++) {
    let value = 0;                                           //@ read
    for (let i = start; i < start + k; i++) {                //@ read
      value = (value * 31 + text.charCodeAt(i) - 96) % prime;  //@ read
    }
    prints.push(value);                                      //@ write
  }
  return prints;                                             //@ end
}
`,
        java: `
class Solution {
  static int[] allFingerprints(String text, int k) {
    final long prime = 1000000007;                           //@ begin
    int[] prints = new int[text.length() - k + 1];           //@ begin
    for (int start = 0; start < prints.length; start++) {
      long value = 0;                                        //@ read
      for (int i = start; i < start + k; i++) {              //@ read
        value = (value * 31 + text.charAt(i) - 96) % prime;  //@ read
      }
      prints[start] = (int) value;                           //@ write
    }
    return prints;                                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> allFingerprints(const string& text, int k) {
  const long long prime = 1000000007;                        //@ begin
  vector<int> prints(text.size() - k + 1);                   //@ begin
  for (int start = 0; start < (int)prints.size(); start++) {
    long long value = 0;                                     //@ read
    for (int i = start; i < start + k; i++) {                //@ read
      value = (value * 31 + text[i] - 96) % prime;           //@ read
    }
    prints[start] = value;                                   //@ write
  }
  return prints;                                             //@ end
}
`,
      },
    },
    {
      id: 'one-out-one-in',
      name: 'Let one letter out and one in',
      time: 'O(n)', space: 'O(1)',
      cost: 'The first window takes k steps, and so does the power. Every further window takes two multiplications, whether it holds 3 letters or 50,000. The returned list is not counted as space.',
      idea: [
        'The next window has the same letters as this one, without the first and with one more at the end. So its number can be made from the old one.',
        'The letter in front is worth its digit times 31 to the power of k − 1. Take that away. All others stand one place higher in the next window, so multiply what is left by 31. Then add the digit that comes in.',
        'The power is the same for every window and is worked out once. With remainders the difference may fall below 0. Then add the prime once.',
      ],
      right: 'In the full number only the first digit has the power k − 1, so taking away its share leaves exactly the number of the other k − 1 letters. Times 31 plus the new digit is the number of the next window. Sums, differences and products keep the right remainder when a multiple of the prime is dropped, so each new fingerprint is as right as the one before, and the first one was read in full.',
      use: 'Whenever pieces of the same length are compared, for example to find a word in a long text or two equal pieces. It is the heart of the search by Rabin and Karp.',
      views: { text: { type: 'row', label: 'text' }, worth: { type: 'row', label: 'what each letter is worth here', index: false }, prints: { type: 'row', label: 'fingerprints', index: false } },
      *steps({ text, k }) {
        const count = text.length - k + 1, prints = [printOf(text.slice(0, k))], top = powerOf(k - 1)
        const cells = () => Array.from({ length: count }, (_, i) => (i < prints.length ? short(prints[i]) : ''))
        let value = prints[0]
        yield { at: 'first', say: `Only the first window is read in full: “${text.slice(0, k)}” gives ${value}.`, vars: { value }, text: { cells: text, span: { window: [0, k - 1] } }, worth: { cells: worthOf(text, k, 0) }, prints: { cells: cells(), tone: { now: [0] } } }
        yield { at: 'top', say: `The letter in front always stands ${k === 1 ? 'alone, so it is worth 1 times its digit' : `before ${k - 1} other${k === 2 ? '' : 's'}, so it is worth ${top} times its digit`}.`, vars: { value, top }, text: { cells: text, span: { window: [0, k - 1] }, tone: { now: [0] } }, worth: { cells: worthOf(text, k, 0), tone: { now: [0] } } }
        for (let i = k; i < text.length; i++) {
          const gone = digitOf(text[i - k]), share = (gone * top) % PRIME, rest = value - share, clean = rest < 0 ? rest + PRIME : rest, next = (clean * 31 + digitOf(text[i])) % PRIME
          yield { at: 'out', say: `${text[i - k]} leaves with its ${share}. ${value} − ${share} = ${t(rest)}${rest < 0 ? ', below 0, so add the prime' : k === 1 ? '' : ` is what the other${k === 2 ? ' is' : 's are'} worth`}.`, vars: { value, top, rest: clean }, text: { cells: text, span: { window: [i - k, i - 1] }, tone: { bad: [i - k] } }, worth: { cells: worthOf(text, k, i - k), tone: { bad: [i - k] } } }
          value = next
          prints.push(value)
          yield { at: 'in', say: `Everything left moves up, times 31, and ${text[i]} brings ${digitOf(text[i])}: ${value}.`, vars: { value, top, rest: clean }, text: { cells: text, span: { window: [i - k + 1, i] }, tone: { good: [i], gone: [i - k] } }, worth: { cells: worthOf(text, k, i - k + 1), tone: { good: [i] } }, prints: { cells: cells(), tone: { now: [i - k + 1] } } }
        }
        yield { at: 'end', say: `The window stands at the end of the text. ${count === 1 ? 'There was only one place for it' : 'Each letter came in once and left at most once'}.`, vars: { value, top }, text: { cells: text, span: {}, tone: {} }, worth: { cells: [...text].map(() => '') }, prints: { cells: cells(), tone: { good: prints.map((_, i) => i) } } }
        return prints
      },
      code: {
        python: `
def all_fingerprints(text, k):
    prime, value, top = 1000000007, 0, 1                     #@ first
    for letter in text[:k]:                                  #@ first
        value = (value * 31 + ord(letter) - 96) % prime      #@ first
    prints = [value]                                         #@ first
    for i in range(k - 1):                                   #@ top
        top = top * 31 % prime                               #@ top
    for i in range(k, len(text)):
        rest = (value - (ord(text[i - k]) - 96) * top) % prime  #@ out
        value = (rest * 31 + ord(text[i]) - 96) % prime      #@ in
        prints.append(value)                                 #@ in
    return prints                                            #@ end
`,
        js: `
function allFingerprints(text, k) {
  const prime = 1000000007;                                  //@ first
  let value = 0, top = 1;                                    //@ first
  for (let i = 0; i < k; i++) {                              //@ first
    value = (value * 31 + text.charCodeAt(i) - 96) % prime;  //@ first
  }
  const prints = [value];                                    //@ first
  for (let i = 1; i < k; i++) top = (top * 31) % prime;      //@ top
  for (let i = k; i < text.length; i++) {
    let rest = value - (((text.charCodeAt(i - k) - 96) * top) % prime);  //@ out
    if (rest < 0) rest += prime;                             //@ out
    value = (rest * 31 + text.charCodeAt(i) - 96) % prime;   //@ in
    prints.push(value);                                      //@ in
  }
  return prints;                                             //@ end
}
`,
        java: `
class Solution {
  static int[] allFingerprints(String text, int k) {
    final long prime = 1000000007;                           //@ first
    long value = 0, top = 1;                                 //@ first
    for (int i = 0; i < k; i++) {                            //@ first
      value = (value * 31 + text.charAt(i) - 96) % prime;    //@ first
    }
    int[] prints = new int[text.length() - k + 1];           //@ first
    prints[0] = (int) value;                                 //@ first
    for (int i = 1; i < k; i++) top = top * 31 % prime;      //@ top
    for (int i = k; i < text.length(); i++) {
      long rest = value - (text.charAt(i - k) - 96) * top % prime;  //@ out
      if (rest < 0) rest += prime;                           //@ out
      value = (rest * 31 + text.charAt(i) - 96) % prime;     //@ in
      prints[i - k + 1] = (int) value;                       //@ in
    }
    return prints;                                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> allFingerprints(const string& text, int k) {
  const long long prime = 1000000007;                        //@ first
  const int n = text.size();
  long long value = 0, top = 1;                              //@ first
  for (int i = 0; i < k; i++) {                              //@ first
    value = (value * 31 + text[i] - 96) % prime;             //@ first
  }
  vector<int> prints(n - k + 1);                             //@ first
  prints[0] = value;                                         //@ first
  for (int i = 1; i < k; i++) top = top * 31 % prime;        //@ top
  for (int i = k; i < n; i++) {
    long long rest = value - (text[i - k] - 96) * top % prime;  //@ out
    if (rest < 0) rest += prime;                             //@ out
    value = (rest * 31 + text[i] - 96) % prime;              //@ in
    prints[i - k + 1] = value;                               //@ in
  }
  return prints;                                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives the first letter the smallest place',
      js: `
function allFingerprints(text, k) {
  const prints = [];
  for (let start = 0; start + k <= text.length; start++) {
    let value = 0, place = 1;
    for (let i = start; i < start + k; i++) {
      value = (value + (text.charCodeAt(i) - 96) * place) % 1000000007;
      place = (place * 31) % 1000000007;
    }
    prints.push(value);
  }
  return prints;
}
`,
    },
    {
      name: 'Takes the leaving letter one power too high',
      js: `
function allFingerprints(text, k) {
  const prime = 1000000007;
  let value = 0, top = 1;
  for (let i = 0; i < k; i++) {
    value = (value * 31 + text.charCodeAt(i) - 96) % prime;
    top = (top * 31) % prime;
  }
  const prints = [value];
  for (let i = k; i < text.length; i++) {
    const rest = (value - ((text.charCodeAt(i - k) - 96) * top) % prime + prime) % prime;
    value = (rest * 31 + text.charCodeAt(i) - 96) % prime;
    prints.push(value);
  }
  return prints;
}
`,
    },
    {
      name: 'Keeps a negative remainder',
      js: `
function allFingerprints(text, k) {
  const prime = 1000000007;
  let value = 0, top = 1;
  for (let i = 0; i < k; i++) value = (value * 31 + text.charCodeAt(i) - 96) % prime;
  for (let i = 1; i < k; i++) top = (top * 31) % prime;
  const prints = [value];
  for (let i = k; i < text.length; i++) {
    const rest = value - ((text.charCodeAt(i - k) - 96) * top) % prime;
    value = (rest * 31 + text.charCodeAt(i) - 96) % prime;
    prints.push(value);
  }
  return prints;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function allFingerprints(text, k) {
  const prime = 1000000007, times = (a, b) => Math.imul(a, b) % prime;
  let value = 0, top = 1;
  for (let i = 0; i < k; i++) value = (times(value, 31) + text.charCodeAt(i) - 96) % prime;
  for (let i = 1; i < k; i++) top = times(top, 31);
  const prints = [value];
  for (let i = k; i < text.length; i++) {
    const rest = (value - times(text.charCodeAt(i - k) - 96, top)) % prime;
    value = (times(rest, 31) + text.charCodeAt(i) - 96) % prime;
    prints.push(value);
  }
  return prints;
}
`,
    },
    {
      name: 'Lists equal windows only once',
      js: `
function allFingerprints(text, k) {
  const prime = 1000000007;
  let value = 0, top = 1;
  for (let i = 0; i < k; i++) value = (value * 31 + text.charCodeAt(i) - 96) % prime;
  for (let i = 1; i < k; i++) top = (top * 31) % prime;
  const prints = new Set([value]);
  for (let i = k; i < text.length; i++) {
    const rest = (value - ((text.charCodeAt(i - k) - 96) * top) % prime + prime) % prime;
    value = (rest * 31 + text.charCodeAt(i) - 96) % prime;
    prints.add(value);
  }
  return [...prints];
}
`,
    },
  ],
  mistakes: [
    { title: 'The places the wrong way round', text: 'Adding up digit · 31 to the power of i from the front gives the first letter the smallest place. That is a fingerprint too, but another one. In this task the first letter stands highest, as the first digit of a number does.', wrong: 'Gives the first letter the smallest place', shows: { text: 'melon', k: 5 } },
    { title: 'The wrong power for the letter that leaves', text: 'Behind the first of k letters stand k − 1 others, so its digit was multiplied by 31 only k − 1 times. With 31 to the power of k you take away too much.', wrong: 'Takes the leaving letter one power too high', shows: { text: 'azcb', k: 1 } },
    { title: 'A negative remainder', text: 'Two remainders can be subtracted, but the larger one may be the second. In JavaScript, Java and C++ the sign % then gives a negative number. Add the prime once when that happens. In Python % is never negative here.', wrong: 'Keeps a negative remainder', shows: { text: 'raindrops', k: 7 } },
  ],
  questions: [
    { q: 'Why is it called a rolling hash?', a: 'Hash is another word for a fingerprint. It rolls because the window moves on like a wheel: in front a letter comes in, behind one leaves, and the number is brought up to date instead of being worked out again.' },
    { q: 'Why are a to z counted from 1 and not from 0?', a: 'With a = 0 the letter a in front would change nothing, as 007 is the same number as 7. Inside windows of one length that does no harm, but “a” and “aaa” would share a fingerprint. With 1 to 26 the full numbers of different texts are always different.' },
    { q: 'Can two different pieces have the same fingerprint?', a: 'Yes. There are more pieces of seven letters than remainders. With texts nobody has chosen on purpose it happens about once in a billion comparisons. Whoever needs to be certain compares the letters when two fingerprints agree.' },
    { q: 'Why must the products have 64 bits?', a: 'A remainder can be as large as a billion, and 26 or 31 times that no longer fits into 32 bits. In Java and C++ take long or long long. The numbers of JavaScript are exact up to about 9 · 10¹⁵, which is plenty here.' },
  ],
  related: ['fingerprint-of-a-text', 'are-two-pieces-of-a-text-equal', 'find-a-small-picture-in-a-large-one', 'longest-piece-that-occurs-twice'],
}
