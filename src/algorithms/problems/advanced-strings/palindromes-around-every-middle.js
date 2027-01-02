const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The text with an empty cell for each gap: middle m is the letter m / 2, or the gap behind it
const spread = (text) => [...text].flatMap((x, i) => (i ? ['', x] : [x]))
// All middles that a palindrome of this length covers
const covered = (m, length) => range(m - length + 1, m + length)
const nameOf = (text, m) => (m % 2 ? `the gap between ${text[(m - 1) / 2]} and ${text[(m + 1) / 2]}` : `the letter ${text[m / 2]}`)
const pieceOf = (text, m, length) => text.slice((m - length + 1) / 2, (m + length + 1) / 2)
const LETTERS = 'letters, and an empty cell for each gap'

export default {
  rank: 220,
  title: 'Longest palindrome around every middle',
  known: ["Manacher's algorithm"],
  also: ['all palindromic radii', 'longest palindromic substring in linear time', 'palindrome lengths at every center'],
  level: 'hard',
  sections: ['two-pointers', 'strings'],
  tags: ['two pointers', 'rolling hash', 'binary search'],
  topics: ['searching'],
  about: 'For every letter and every gap of a text give the length of the longest palindrome that has its middle there.',

  task: [
    'A folded strip of paper shows where a text is symmetric: fold it at some place and look how far the letters on both sides lie on their like.',
    'You get a `text` of n letters. It can be folded at each letter and at each gap between two letters, which makes 2n − 1 middles from left to right. For each one find the longest piece that has its middle there and reads the same from both sides. Return the lengths in a list. At a letter the length is at least 1. At a gap between two different letters it is 0.',
  ],
  call: {
    name: 'mirrorLengths',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 7 } },
    gives: 'int[]',
  },
  examples: [
    { in: { text: 'noono' }, out: [1, 0, 1, 4, 1, 0, 3, 0, 1], why: 'The 4 belongs to the gap between the two o in the front part: “noon”. The 3 belongs to the second n: “ono”.' },
    { in: { text: 'refer' }, out: [1, 0, 1, 0, 5, 0, 1, 0, 1], why: 'Only around the f there is more than the letter itself, and that is the whole word.' },
    { in: { text: 'zzz' }, out: [1, 2, 3, 2, 1], why: 'Here every fold works, as far as the letters reach.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'That is up to 199,999 middles. If all letters are equal, growing from each one takes five billion steps.' },
  ],
  hints: [
    'You have found a long palindrome. To the right of its middle the letters stand in the mirrored order of those to the left. What does that say about small palindromes inside it?',
    'Each middle in the right half has a partner in the left half whose number you know. When may you take it over, and when may it be longer or shorter?',
    'If the partner’s palindrome stays inside the big one, the number is the same. If it touches the edge, you know only the part up to the edge and have to read on from there.',
  ],
  asks: {
    views: { text: { type: 'row', label: LETTERS }, lengths: { type: 'row', label: 'longest palindrome around it', index: false } },
    *steps({ text }) {
      const cells = spread(text), out = [1, 0, 1, 4, 1, 0, 3, 0, 1]
      const draw = (say, m, length, bad = [], known = m + 1) => ({ say, text: { cells, tone: { good: covered(m, length), bad } }, lengths: { cells: out.map((x, i) => (i < known ? x : '')), tone: m >= 0 ? { now: [m] } : {} } })
      yield { say: 'You get a text of 5 letters. The empty cells are the gaps between them, so there are 9 middles.', text: { cells }, lengths: { cells: Array(9).fill('') } }
      yield draw('Fold at the first n. Nothing stands to its left, so only the letter itself counts: 1.', 0, 1)
      yield draw('Fold at the gap between n and o. The two letters differ, so there is no palindrome: 0.', 1, 0, [0, 2])
      yield draw('Fold at the gap between o and o. Both pairs lie on their like: “noon”, 4 letters.', 3, 4)
      yield draw('Fold at the o behind it. Left of it stands o, right of it n. They differ, so it stays at 1.', 4, 1, [2, 6])
      yield draw('Fold at the second n. On both sides stands o: “ono”, 3 letters.', 6, 3)
      yield { say: 'Asked for is the list of all 9 lengths, letters and gaps in turn.', text: { cells, tone: {} }, lengths: { cells: out, tone: { good: range(0, 9) } } }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'k' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two equal letters', in: { text: 'ee' }, breaks: 'Code that gives numbers for the letters only, not for the gaps.', catches: ['Gives numbers for the letters only, not for the gaps'] },
    { name: 'Two different letters', in: { text: 'no' }, breaks: 'Code that gives numbers for the letters only, not for the gaps.', catches: ['Gives numbers for the letters only, not for the gaps'] },
    { name: 'All letters equal', in: { text: 'aaaaaaa' }, breaks: 'Code that takes over the number of the partner and reads no further.', catches: ['Gives numbers for the letters only, not for the gaps', 'Takes over the number of the partner and reads no further'] },
    { name: 'The partner reaches over the edge', in: { text: 'abababx' }, breaks: 'Code that trusts the partner beyond the edge.', catches: ['Gives numbers for the letters only, not for the gaps', 'Takes over the number of the partner and reads no further', 'Trusts the partner beyond the edge'] },
    { name: 'It goes on behind the edge', in: { text: 'babcbabcbaccba' }, breaks: 'Code that goes on counting equal pairs behind a difference.', catches: ['Gives numbers for the letters only, not for the gaps', 'Takes over the number of the partner and reads no further', 'Trusts the partner beyond the edge', 'Goes on counting equal pairs behind a difference'] },
    { name: 'Equal pairs behind a difference', in: { text: 'abcda' }, breaks: 'Code that goes on counting equal pairs behind a difference.', catches: ['Gives numbers for the letters only, not for the gaps', 'Goes on counting equal pairs behind a difference'] },
    { name: 'A palindrome inside a palindrome', in: { text: 'xabaxabax' }, breaks: 'Code that takes over the number of the partner and reads no further, or that goes on counting equal pairs behind a difference.', catches: ['Gives numbers for the letters only, not for the gaps', 'Takes over the number of the partner and reads no further', 'Goes on counting equal pairs behind a difference'] },
    { name: 'Capital letters and spaces', in: { text: 'A a A' }, breaks: 'Code that gives numbers for the letters only, not for the gaps.', catches: ['Gives numbers for the letters only, not for the gaps'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that trusts the partner beyond the edge, or that takes over the number of the partner and reads no further.', catches: ['Gives numbers for the letters only, not for the gaps', 'Takes over the number of the partner and reads no further', 'Trusts the partner beyond the edge'], near: ['halve-the-arm: python'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Grow from every middle” runs out of time here.', catches: ['grow-from-every-middle', 'Takes over the number of the partner and reads no further'], near: ['halve-the-arm: python'] },
  ],
  random(r, n = r.int(1, 7)) {
    let text = r.word(Math.max(1, n >> 2), r.pick(['ab', 'aab', 'abc']))
    while (text.length < n) text += r.chance(0.6) ? [...text].reverse().join('').slice(r.int(0, 1)) + r.pick(['', 'a', 'c']) : r.word(r.int(1, 3), 'abc')
    return { text: text.slice(0, n) }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'grow-from-every-middle',
      name: 'Grow from every middle',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are 2n − 1 middles, and from each one the walk can go on to the nearer end of the text. The space is for the answer.',
      idea: [
        'Go to one middle after the other. At a letter begin with this letter alone, at a gap with nothing.',
        'Then look at the next letter on each side. If they are equal, the palindrome gets two letters longer. If they differ, or one side has no letter left, write down the length and go on to the next middle.',
      ],
      right: 'A palindrome stays one if its two outer letters are taken off. So all palindromes around one middle lie inside each other, and none is left out by growing in steps of one pair. At the first pair that differs no larger one is possible, because it would hold this pair too.',
      use: 'For texts of some thousand letters, and for longer ones that hold only short palindromes.',
      views: { text: { type: 'row', label: LETTERS }, lengths: { type: 'row', label: 'longest palindrome around it', index: false } },
      *steps({ text }) {
        const n = text.length, cells = spread(text), out = Array(2 * n - 1).fill('')
        yield { at: 'begin', say: n === 1 ? 'There is one letter, so there is one middle.' : `Wanted for each middle: the longest palindrome around it. ${n} letters and ${n - 1} ${n === 2 ? 'gap' : 'gaps'} make ${2 * n - 1} middles.`, vars: {}, text: { cells }, lengths: { cells: out } }
        for (let m = 0; m < 2 * n - 1; m++) {
          let left = Math.floor(m / 2), right = Math.floor((m + 1) / 2)
          while (left >= 0 && right < n && text[left] === text[right]) { left--; right++ }
          const length = right - left - 1, end = left < 0 || right >= n
          out[m] = length
          const stop = end ? 'there is no letter left on one side' : `${text[left]} and ${text[right]} differ`
          yield { at: length ? ['grow', 'wider', 'write'] : ['grow', 'write'], say: `Middle ${m}, ${nameOf(text, m)}: ${length > 1 ? `grows to “${pieceOf(text, m, length)}”, then ${stop}` : length ? `it stays alone, ${stop}` : 'they differ, so nothing grows'}. Write ${length}.`, vars: { m, left, right }, text: { cells, at: { m }, tone: { good: covered(m, length), bad: end ? [] : [2 * left, 2 * right] } }, lengths: { cells: out, tone: { now: [m] } } }
        }
        yield { at: 'end', say: 'Every middle has its number, the list is complete.', vars: {}, text: { cells, at: {}, tone: {} }, lengths: { cells: out, tone: { good: range(0, 2 * n - 1) } } }
        return out
      },
      code: {
        python: `
def mirror_lengths(text):
    n = len(text)
    lengths = []                                            #@ begin
    for middle in range(2 * n - 1):
        left, right = middle // 2, (middle + 1) // 2
        while left >= 0 and right < n and text[left] == text[right]:   #@ grow
            left -= 1                                       #@ wider
            right += 1
        lengths.append(right - left - 1)                    #@ write
    return lengths                                          #@ end
`,
        js: `
function mirrorLengths(text) {
  const n = text.length;
  const lengths = [];                                       //@ begin
  for (let middle = 0; middle < 2 * n - 1; middle++) {
    let left = middle >> 1, right = (middle + 1) >> 1;
    while (left >= 0 && right < n && text[left] === text[right]) {   //@ grow
      left--;                                               //@ wider
      right++;
    }
    lengths.push(right - left - 1);                         //@ write
  }
  return lengths;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] mirrorLengths(String text) {
    int n = text.length();
    int[] lengths = new int[2 * n - 1];                     //@ begin
    for (int middle = 0; middle < 2 * n - 1; middle++) {
      int left = middle / 2, right = (middle + 1) / 2;
      while (left >= 0 && right < n && text.charAt(left) == text.charAt(right)) {   //@ grow
        left--;                                             //@ wider
        right++;
      }
      lengths[middle] = right - left - 1;                   //@ write
    }
    return lengths;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> mirrorLengths(const string& text) {
  int n = text.size();
  vector<int> lengths;                                      //@ begin
  for (int middle = 0; middle < 2 * n - 1; middle++) {
    int left = middle / 2, right = (middle + 1) / 2;
    while (left >= 0 && right < n && text[left] == text[right]) {   //@ grow
      left--;                                               //@ wider
      right++;
    }
    lengths.push_back(right - left - 1);                    //@ write
  }
  return lengths;                                           //@ end
}
`,
      },
    },
    {
      id: 'halve-the-arm',
      name: 'Halve the length of the arms',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two tables with one number for each beginning are made in one walk each. Then every middle needs about log n comparisons of two fingerprints, each a few multiplications.',
      idea: [
        'A palindrome has two arms: from the middle to the right, and from the middle to the left. It is one as long as both arms read the same going outwards.',
        'If arms of length 5 are the same, those of length 4 are as well. So the longest arm can be found by halving: try one in the middle of what is possible, then keep the upper or the lower half.',
        'To compare two arms in one step, work out fingerprints: read the letters as digits of a large number and keep the remainder by a prime. One table for the text from the left and one for the text from the right give the fingerprint of every arm by one subtraction.',
      ],
      right: 'Shorter arms are parts of longer ones, so there is one point up to which all lengths work and behind which none does. Halving finds it. Equal arms always have equal fingerprints. Different arms could have the same one by chance, with a probability of about one to a billion for each comparison. If nothing may be left to chance, use the third way.',
      use: 'When you have fingerprints of the text anyway. The same idea also finds how far two endings of a text agree.',
      views: { text: { type: 'row', label: LETTERS }, lengths: { type: 'row', label: 'longest palindrome around it', index: false } },
      *steps({ text }) {
        const n = text.length, cells = spread(text), out = Array(2 * n - 1).fill('')
        yield { at: 'tables', say: 'Wanted for each middle: the longest arms that read the same outwards. Fingerprints of all beginnings, from both sides, compare two arms at once.', vars: {}, text: { cells }, lengths: { cells: out } }
        for (let m = 0; m < 2 * n - 1; m++) {
          const left = Math.floor(m / 2), right = Math.floor((m + 1) / 2), odd = m % 2 === 0
          let low = 0, high = Math.min(left + 1, n - right)
          const top = high, tried = []
          while (low < high) {
            const arm = Math.ceil((low + high) / 2), a = text.slice(right, right + arm), b = [...text.slice(left - arm + 1, left + 1)].reverse().join(''), same = a === b
            tried.push([arm, same])
            const arms = { [same ? 'good' : 'bad']: [...range(right, right + arm), ...range(left - arm + 1, left + 1)].map((i) => 2 * i) }
            if (same) low = arm
            else high = arm - 1
            const done = low === high
            if (done) out[m] = right - left - 1 + 2 * low
            yield { at: ['half', same ? 'longer' : 'shorter', ...(done ? ['write'] : [])], say: `Middle ${m}, at most ${top}: try arms of ${arm}. “${a}” to the right, “${b}” to the left: ${same ? 'the same' : 'not the same'}. ${done ? `The longest arm is ${low}, so write ${out[m]}${odd && low ? ', the middle letter counts once' : ''}.` : same ? 'Try longer ones.' : 'Try shorter ones.'}`, vars: { m, low, high }, text: { cells, at: { m }, tone: arms }, lengths: { cells: out, tone: done ? { now: [m] } : {} } }
          }
          if (!tried.length) { out[m] = right - left - 1 }
        }
        yield { at: 'end', say: 'All middles are done. Each took only a few comparisons, however long the arms are.', vars: {}, text: { cells, at: {}, tone: {} }, lengths: { cells: out, tone: { good: range(0, 2 * n - 1) } } }
        return out
      },
      code: {
        python: `
PRIME, BASE = 1000000007, 256


def fingerprints(text):
    prints = [0]
    for letter in text:
        prints.append((prints[-1] * BASE + ord(letter)) % PRIME)
    return prints


def mirror_lengths(text):
    n = len(text)
    ahead, back = fingerprints(text), fingerprints(text[::-1])   #@ tables
    power = [1]
    for _ in range(n):
        power.append(power[-1] * BASE % PRIME)

    def piece(prints, start, size):
        return (prints[start + size] - prints[start] * power[size]) % PRIME

    lengths = []
    for middle in range(2 * n - 1):
        left, right = middle // 2, (middle + 1) // 2
        low, high = 0, min(left + 1, n - right)
        while low < high:
            arm = (low + high + 1) // 2                          #@ half
            if piece(ahead, right, arm) == piece(back, n - 1 - left, arm):   #@ half
                low = arm                                        #@ longer
            else:
                high = arm - 1                                   #@ shorter
        lengths.append(right - left - 1 + 2 * low)               #@ write
    return lengths                                               #@ end
`,
        js: `
const PRIME = 1000000007, BASE = 256;
// A product of two such numbers has up to 60 bits. Two parts keep it exact.
const times = (a, b) => (((a * (b >>> 16)) % PRIME) * 65536 + a * (b & 65535)) % PRIME;

function fingerprints(letters) {
  const prints = [0];
  for (const letter of letters) {
    prints.push((prints[prints.length - 1] * BASE + letter.charCodeAt(0)) % PRIME);
  }
  return prints;
}

function mirrorLengths(text) {
  const n = text.length, letters = [...text];
  const ahead = fingerprints(letters), back = fingerprints(letters.reverse());   //@ tables
  const power = [1];
  for (let i = 0; i < n; i++) power.push((power[i] * BASE) % PRIME);
  const piece = (prints, start, size) =>
    (prints[start + size] - times(prints[start], power[size]) + PRIME) % PRIME;

  const lengths = [];
  for (let middle = 0; middle < 2 * n - 1; middle++) {
    const left = middle >> 1, right = (middle + 1) >> 1;
    let low = 0, high = Math.min(left + 1, n - right);
    while (low < high) {
      const arm = (low + high + 1) >> 1;                         //@ half
      if (piece(ahead, right, arm) === piece(back, n - 1 - left, arm)) low = arm;   //@ half longer
      else high = arm - 1;                                       //@ shorter
    }
    lengths.push(right - left - 1 + 2 * low);                    //@ write
  }
  return lengths;                                                //@ end
}
`,
        java: `
class Solution {
  static final long PRIME = 1000000007, BASE = 256;

  static long[] fingerprints(String text) {
    long[] prints = new long[text.length() + 1];
    for (int i = 0; i < text.length(); i++) {
      prints[i + 1] = (prints[i] * BASE + text.charAt(i)) % PRIME;
    }
    return prints;
  }

  static long piece(long[] prints, long[] power, int start, int size) {
    return (prints[start + size] - prints[start] * power[size] % PRIME + PRIME) % PRIME;
  }

  static int[] mirrorLengths(String text) {
    int n = text.length();
    long[] ahead = fingerprints(text);                           //@ tables
    long[] back = fingerprints(new StringBuilder(text).reverse().toString());   //@ tables
    long[] power = new long[n + 1];
    power[0] = 1;
    for (int i = 0; i < n; i++) power[i + 1] = power[i] * BASE % PRIME;

    int[] lengths = new int[2 * n - 1];
    for (int middle = 0; middle < 2 * n - 1; middle++) {
      int left = middle / 2, right = (middle + 1) / 2;
      int low = 0, high = Math.min(left + 1, n - right);
      while (low < high) {
        int arm = (low + high + 1) / 2;                          //@ half
        long out = piece(ahead, power, right, arm);              //@ half
        if (out == piece(back, power, n - 1 - left, arm)) low = arm;   //@ half longer
        else high = arm - 1;                                     //@ shorter
      }
      lengths[middle] = right - left - 1 + 2 * low;              //@ write
    }
    return lengths;                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

const long long PRIME = 1000000007, BASE = 256;

vector<long long> fingerprints(const string& text) {
  vector<long long> prints = {0};
  for (char letter : text) prints.push_back((prints.back() * BASE + letter) % PRIME);
  return prints;
}

vector<int> mirrorLengths(const string& text) {
  int n = text.size();
  vector<long long> ahead = fingerprints(text);                  //@ tables
  vector<long long> back = fingerprints(string(text.rbegin(), text.rend()));   //@ tables
  vector<long long> power = {1};
  for (int i = 0; i < n; i++) power.push_back(power[i] * BASE % PRIME);
  auto piece = [&](const vector<long long>& prints, int start, int size) {
    return (prints[start + size] - prints[start] * power[size] % PRIME + PRIME) % PRIME;
  };

  vector<int> lengths;
  for (int middle = 0; middle < 2 * n - 1; middle++) {
    int left = middle / 2, right = (middle + 1) / 2;
    int low = 0, high = min(left + 1, n - right);
    while (low < high) {
      int arm = (low + high + 1) / 2;                            //@ half
      if (piece(ahead, right, arm) == piece(back, n - 1 - left, arm)) low = arm;   //@ half longer
      else high = arm - 1;                                       //@ shorter
    }
    lengths.push_back(right - left - 1 + 2 * low);               //@ write
  }
  return lengths;                                                //@ end
}
`,
      },
    },
    {
      id: 'mirror-what-is-known',
      name: 'Mirror what is known',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every pair that is found equal by reading moves the farthest end on, and it moves n letters at most. All other middles are settled by one look at their partner.',
      idea: [
        'Keep the palindrome that reaches farthest to the right. Call its middle `center` and the first cell behind it `end`. Inside it the right half is the mirror image of the left half.',
        'A middle in the right half has a partner in the left half, just as far from `center`. If the palindrome of the partner lies inside the known one, there is the same around the new middle. Take over the number.',
        'If the partner reaches the edge or goes over it, only the part up to the edge is certain. Begin with this part and compare on behind the edge, pair by pair.',
        'If the new palindrome reaches farther than the old one, it becomes the known one. A middle outside of it begins with its letter alone, or with nothing at a gap.',
      ],
      right: 'Mirroring turns a palindrome into itself, only at the mirrored place. So as long as the partner stays inside, the same letters stand around the new middle. This holds for the pair that stopped it too, so it stops in the same way. If the partner reaches the edge, everything up to the edge is mirrored for certain, and what lies behind is read. Nothing is assumed about letters that were not seen.',
      use: 'When the text is long and the answer has to be certain. It finds the longest palindrome of a text and the number of all palindromes on the way.',
      views: { text: { type: 'row', label: LETTERS }, lengths: { type: 'row', label: 'longest palindrome around it', index: false } },
      *steps({ text }) {
        const n = text.length, cells = spread(text), out = Array(2 * n - 1).fill('')
        let center = 0, end = 0
        const span = () => (end ? { known: [center - out[center] + 1, center + out[center] - 1] } : {})
        yield { at: 'begin', say: 'Wanted for each middle: the longest palindrome around it. Inside a known palindrome the right half mirrors the left one, so look there first.', vars: { center, end }, text: { cells }, lengths: { cells: out } }
        for (let m = 0; m < 2 * n - 1; m++) {
          const inside = m < end, partner = 2 * center - m, room = end - m
          const sure = inside ? Math.min(out[partner], room) : m % 2 ? 0 : 1, ready = inside && out[partner] < room
          if (inside) yield { at: 'partner', say: ready ? `Middle ${m} lies in the known palindrome “${pieceOf(text, center, out[center])}”. Its partner ${partner} has ${out[partner]} and stays inside. So it is ${out[partner]} here too.` : `Middle ${m} lies in the known palindrome. Its partner ${partner} has ${out[partner]}${out[partner] > room ? ', more than fits here' : ''} and reaches the edge. So ${sure} is certain, and behind the edge we have to read.`, vars: { m, center, end }, text: { cells, at: { m, partner }, span: span(), tone: { kept: [...covered(partner, sure), ...covered(m, sure)] } }, lengths: { cells: out, tone: { pair: [partner] } } }
          let length = sure
          const leftOf = () => (m - length - 1) / 2, rightOf = () => (m + length + 1) / 2
          while (leftOf() >= 0 && rightOf() < n && text[leftOf()] === text[rightOf()]) length += 2
          out[m] = length
          const over = leftOf() < 0 || rightOf() >= n, far = m + length > end, grown = (length - sure) / 2
          const stop = over ? 'no letter is left on one side' : `${text[leftOf()]} and ${text[rightOf()]} differ`
          if (ready) { yield { at: ['grow', 'write'], say: `Write ${length} below middle ${m}. Nothing is added: the pair that stopped the partner stops this one too.`, vars: { m, center, end }, text: { cells, at: { m }, span: span(), tone: { good: covered(m, length) } }, lengths: { cells: out, tone: { now: [m] } } }; continue }
          if (far) { center = m; end = m + length }
          yield { at: far ? ['grow', 'write', 'keep'] : ['grow', 'write'], say: `${inside ? 'Behind the edge' : `Middle ${m}, ${nameOf(text, m)}`}: ${grown ? `${grown === 1 ? 'one pair is' : `${grown} pairs are`} equal, then ${stop}` : stop}. Write ${length}.${far && length ? ` “${pieceOf(text, m, length)}” reaches farthest now, so keep it.` : ''}`, vars: { m, center, end }, text: { cells, at: { m }, span: span(), tone: { good: covered(m, length), bad: over ? [] : [2 * leftOf(), 2 * rightOf()] } }, lengths: { cells: out, tone: { now: [m] } } }
        }
        yield { at: 'end', say: 'The list is complete. The known end went through the text once and never back.', vars: {}, text: { cells, at: {}, span: {}, tone: {} }, lengths: { cells: out, tone: { good: range(0, 2 * n - 1) } } }
        return out
      },
      code: {
        python: `
def mirror_lengths(text):
    n = len(text)
    lengths = [0] * (2 * n - 1)
    center = end = 0                                        #@ begin
    for middle in range(2 * n - 1):
        length = 1 - middle % 2
        if middle < end:
            length = min(lengths[2 * center - middle], end - middle)   #@ partner
        left, right = (middle - length - 1) // 2, (middle + length + 1) // 2
        while left >= 0 and right < n and text[left] == text[right]:   #@ grow
            length += 2
            left -= 1
            right += 1
        lengths[middle] = length                            #@ write
        if middle + length > end:
            center, end = middle, middle + length           #@ keep
    return lengths                                          #@ end
`,
        js: `
function mirrorLengths(text) {
  const n = text.length;
  const lengths = new Array(2 * n - 1).fill(0);
  let center = 0, end = 0;                                  //@ begin
  for (let middle = 0; middle < 2 * n - 1; middle++) {
    let length = 1 - (middle % 2);
    if (middle < end) {
      length = Math.min(lengths[2 * center - middle], end - middle);   //@ partner
    }
    let left = (middle - length - 1) / 2, right = (middle + length + 1) / 2;
    while (left >= 0 && right < n && text[left] === text[right]) {   //@ grow
      length += 2;
      left--;
      right++;
    }
    lengths[middle] = length;                               //@ write
    if (middle + length > end) {
      center = middle;                                      //@ keep
      end = middle + length;
    }
  }
  return lengths;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] mirrorLengths(String text) {
    int n = text.length();
    int[] lengths = new int[2 * n - 1];
    int center = 0, end = 0;                                //@ begin
    for (int middle = 0; middle < 2 * n - 1; middle++) {
      int length = 1 - middle % 2;
      if (middle < end) {
        length = Math.min(lengths[2 * center - middle], end - middle);   //@ partner
      }
      int left = (middle - length - 1) / 2, right = (middle + length + 1) / 2;
      while (left >= 0 && right < n && text.charAt(left) == text.charAt(right)) {   //@ grow
        length += 2;
        left--;
        right++;
      }
      lengths[middle] = length;                             //@ write
      if (middle + length > end) {
        center = middle;                                    //@ keep
        end = middle + length;
      }
    }
    return lengths;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> mirrorLengths(const string& text) {
  int n = text.size();
  vector<int> lengths(2 * n - 1, 0);
  int center = 0, end = 0;                                  //@ begin
  for (int middle = 0; middle < 2 * n - 1; middle++) {
    int length = 1 - middle % 2;
    if (middle < end) {
      length = min(lengths[2 * center - middle], end - middle);   //@ partner
    }
    int left = (middle - length - 1) / 2, right = (middle + length + 1) / 2;
    while (left >= 0 && right < n && text[left] == text[right]) {   //@ grow
      length += 2;
      left--;
      right++;
    }
    lengths[middle] = length;                               //@ write
    if (middle + length > end) {
      center = middle;                                      //@ keep
      end = middle + length;
    }
  }
  return lengths;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives numbers for the letters only, not for the gaps',
      js: `
function mirrorLengths(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    let k = 0;
    while (i - k >= 0 && i + k < text.length && text[i - k] === text[i + k]) k++;
    out.push(2 * k - 1);
  }
  return out;
}
`,
    },
    {
      name: 'Takes over the number of the partner and reads no further',
      js: `
function mirrorLengths(text) {
  const n = text.length, lengths = [];
  let center = 0, end = 0;
  for (let m = 0; m < 2 * n - 1; m++) {
    if (m < end) { lengths.push(Math.min(lengths[2 * center - m], end - m)); continue; }
    let length = 1 - (m % 2), left = (m - length - 1) / 2, right = (m + length + 1) / 2;
    while (left >= 0 && right < n && text[left--] === text[right++]) length += 2;
    lengths.push(length);
    if (m + length > end) { center = m; end = m + length; }
  }
  return lengths;
}
`,
    },
    {
      name: 'Trusts the partner beyond the edge',
      js: `
function mirrorLengths(text) {
  const n = text.length, lengths = [];
  let center = 0, end = 0;
  for (let m = 0; m < 2 * n - 1; m++) {
    let length = m < end ? lengths[2 * center - m] : 1 - (m % 2);
    let left = (m - length - 1) / 2, right = (m + length + 1) / 2;
    while (left >= 0 && right < n && text[left--] === text[right++]) length += 2;
    lengths.push(length);
    if (m + length > end) { center = m; end = m + length; }
  }
  return lengths;
}
`,
    },
    {
      name: 'Goes on counting equal pairs behind a difference',
      js: `
function mirrorLengths(text) {
  const n = text.length, out = [];
  for (let m = 0; m < 2 * n - 1; m++) {
    let length = 1 - (m % 2);
    for (let left = (m - length - 1) / 2, right = (m + length + 1) / 2; left >= 0 && right < n; left--, right++) {
      if (text[left] === text[right]) length += 2;
    }
    out.push(length);
  }
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the gaps', text: 'Palindromes with an even number of letters have their middle between two letters. A list with n numbers has no place for them. In “ee” the longest one stands at the gap.', wrong: 'Gives numbers for the letters only, not for the gaps', shows: { text: 'ee' } },
    { title: 'Not reading on behind the edge', text: 'If the partner reaches the edge of the known palindrome, the new one may go on behind it. In “noono” the partner of the second n has 1, but “ono” has 3 letters.', wrong: 'Takes over the number of the partner and reads no further', shows: { text: 'noono' } },
    { title: 'Forgetting the edge', text: 'The partner may be longer than the room that is left up to the edge. Behind the edge nothing is mirrored. In “abab” the partner of the last b has 3, but there is room for 1 only. Take the smaller of the two.', wrong: 'Trusts the partner beyond the edge', shows: { text: 'abab' } },
    { title: 'Counting pairs that are cut off', text: 'In “abcda” the outer letters are equal, but between them b and d are not. The palindrome around c ends there. Pairs further out do not count any more.', wrong: 'Goes on counting equal pairs behind a difference', shows: { text: 'abcda' } },
  ],
  questions: [
    { q: 'Why is it linear although there is a loop inside the loop?', a: 'The inner loop goes on only when two letters are equal, and then the known end moves one letter to the right. The end never goes back, so this happens at most n times in the whole run, plus one failed comparison for each middle.' },
    { q: 'Do I have to put # between the letters?', a: 'Many versions do, so that every palindrome gets an odd length. It is not needed. If letters have even numbers as middles and gaps odd ones, the places of the letters can be worked out from middle and length.' },
    { q: 'How do I get the longest palindrome of the text from this?', a: 'Take the middle m with the largest number k. The piece begins at place (m − k + 1) / 2 and has k letters. If several are equally long, the first one is the leftmost.' },
    { q: 'How do I count all palindromes with the list?', a: 'Around a middle with the number k there are k / 2 of them, rounded up: each one two letters shorter than the one before. Add this up for all middles.' },
    { q: 'How does it compare to the search in one step per place, the Z function?', a: 'Both keep the stretch that reaches farthest and take over numbers from a twin inside it. There the twin stands in the same direction, at the beginning of the text. Here it is mirrored.' },
  ],
  related: ['longest-palindrome-inside-a-text', 'count-palindromes-inside-a-text', 'how-far-does-each-ending-match-the-beginning'],
}
