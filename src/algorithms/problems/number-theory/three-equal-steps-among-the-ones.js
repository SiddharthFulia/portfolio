const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const placesOf = (beats) => range(0, beats.length).filter((i) => beats[i] === '1')
const triplesAt = (beats, m) => range(1, Math.min(m, beats.length - 1 - m) + 1).filter((d) => beats[m] === '1' && beats[m - d] === '1' && beats[m + d] === '1')
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : `${words[0]}`)
// A full row of n beats: the middle m has as many pairs as there are beats on its shorter side
const fullRow = (n) => Math.floor(((n - 1) * (n - 1)) / 4)
// Two beats and a pause, again and again: a beat is regular with steps of 3, 6, 9 … and with no others
const twoAndAPause = (n) => range(0, n).reduce((sum, m) => sum + (m % 3 === 2 ? 0 : Math.floor(Math.min(m, n - 1 - m) / 3)), 0)

// The quick way in JavaScript, with a place for each slip
const quick = ({ wide = 6, silent = "if (beats[m] !== '1') continue;", count = '(pairs(2 * m) - 1) / 2' } = {}) => `
function regularTriples(beats) {
  const n = beats.length, wide = ${wide};
  let text = '';
  for (let i = n - 1; i >= 0; i--) text += beats[i].padStart(wide, '0');
  const number = BigInt('0x' + text);
  const square = (number * number).toString(16).padStart(2 * n * wide, '0');
  const pairs = (sum) => {
    const end = square.length - sum * wide;
    return parseInt(square.slice(end - wide, end), 16);
  };
  let count = 0;
  for (let m = 0; m < n; m++) {
    ${silent}
    count += ${count};
  }
  return count;
}
`

export default {
  rank: 26023,
  title: 'Three equal steps among the ones',
  known: ['convolution', 'fast Fourier transform', 'Kronecker substitution'],
  also: ['arithmetic progressions of length three in a binary string', 'count evenly spaced triples', 'fft counting pairs by sum', 'number with itself'],
  level: 'very hard',
  sections: ['arrays', 'bits'],
  parts: { 'number-theory': 'polynomials' },
  tags: ['divide and conquer', 'counting', 'maths'],
  topics: [],
  about: 'A drum pattern of beats and pauses. How often does one beat fall exactly halfway between two others, in a row of 150,000 places?',

  task: [
    'A drum machine plays a pattern that is written as a text `beats`. A `1` is a beat and a `0` is a pause, and every sign lasts equally long.',
    'Three beats sound regular if the middle one falls exactly halfway between the other two. It does not matter how far apart they are, or whether there are pauses or other beats in between. Return how many groups of three beats sound regular. Two groups are different if at least one of their beats is different.',
  ],
  call: {
    name: 'regularTriples',
    takes: { beats: { type: 'string', label: 'Beats and pauses', least: 1, upTo: 150000, most: 8, letters: '01', lettersSay: 'only 0 and 1' } },
    gives: 'long',
  },
  examples: [
    { in: { beats: '11101' }, out: 2, why: 'The first three beats follow each other at once. The first, the third and the fifth sign are a group too, with steps of 2.' },
    { in: { beats: '1001001' }, out: 1, why: 'All three beats, with two pauses between each of them.' },
    { in: { beats: '110011' }, out: 0, why: 'Halfway between the first and the fifth sign is a pause, and so it is between the second and the last. All other pairs are an odd number of steps apart, so no sign is halfway.' },
    { in: { beats: '11111' }, out: 4, why: 'Three groups with steps of 1, and one with steps of 2.' },
  ],
  limits: [
    { is: '1 to 150,000 signs', so: 'If all of them are beats, there are 11 billion pairs that could be the outer two.' },
  ],
  hints: [
    'Count the places from 0. When do the beats at the places a and b have their middle at the place m? Write it without a division.',
    'So for every m you need the number of pairs with the sum 2 · m, and all sums are wanted at once. In which everyday calculation is everything from one row combined with everything from another, and sorted by the sum of the places?',
    'Multiply 11101 by 11101 on paper, without carrying. What does the number in a column count? How much room does a place need so that nothing is carried, and which pairs are in the column that you do not want?',
  ],
  asks: {
    views: { beats: { type: 'row', index: false, label: 'the pattern' } },
    *steps({ beats }) {
      yield { say: 'Five signs, and four of them are beats.', beats: { cells: [...beats] } }
      yield { say: 'These three are regular: one step to the middle, and one step further.', beats: { cells: [...beats], tone: { good: [0, 1, 2] } } }
      yield { say: 'These are regular too, with two steps each. The beat in between does not disturb them.', beats: { cells: [...beats], tone: { good: [0, 2, 4] } } }
      yield { say: 'These are not. From the first to the second is one step, and then come three.', beats: { cells: [...beats], tone: { bad: [0, 1, 4] } } }
      yield { say: 'In the middle of these two is a pause, so they have no third beat. That makes two groups. Return 2.', vars: { answer: 2 }, beats: { cells: [...beats], tone: { bad: [3], pair: [2, 4] } } }
    },
  },
  hidden: [
    { name: 'A single beat', in: { beats: '1' }, breaks: 'Counting a beat as the middle between itself and itself. Its place plus its place is twice its place as well.' },
    { name: 'Nothing in the middle', in: { beats: '10001' }, breaks: 'Counting pairs for every middle, also for a pause. Two beats are not three.', catches: ['Counts silent middles too'] },
    { name: 'No sign in the middle', in: { beats: '1101' }, breaks: 'Rounding the middle. Between the first and the last sign there are two in the middle, and neither is halfway.', catches: ['Rounds the middle'] },
    { name: 'Beats in between', in: { beats: '1101011' }, breaks: 'Comparing only beats that follow each other. The first, the fourth and the last are a group as well.', catches: ['Only looks at beats that follow each other'] },
    { name: 'First, middle and last', in: { beats: `1${'0'.repeat(60)}1${'0'.repeat(60)}1` }, breaks: 'Counting the pair once as first and last and once as last and first.', catches: ['Counts each pair twice'] },
    { name: 'Three hundred beats', in: { beats: '1'.repeat(300) }, breaks: 'Giving each place of the long number a single byte. Here a column counts up to 300 pairs, and the surplus runs into the next place.', catches: ['Gives each place one byte', 'Counts one group for each middle'] },
    { name: 'Six thousand signs', size: 6000, make: 'random', breaks: 'Pairs with an odd distance, pauses in the middle and too little room for a place, all at once.', catches: ['Gives each place one byte', 'Rounds the middle', 'Counts silent middles too'] },
    { name: 'Largest size, long pauses', size: 150000, make: (r, n) => { const signs = Array(n).fill('0'); for (let i = 0; i < Math.min(1500, n); i++) signs[r.int(0, n - 1)] = '1'; return { beats: signs.join('') } }, breaks: 'Comparing only beats that follow each other, or looking only at short distances. Most regular groups here are spread over the whole pattern.', catches: ['Only looks at beats that follow each other'] },
    { name: 'Largest size, no pause at all', size: 150000, make: (r, n) => ({ beats: '1'.repeat(n) }), want: ({ beats }) => fullRow(beats.length), breaks: 'Going through all pairs. There are 11 billion of them, and the answer does not fit into 32 bits.', catches: ['every-two-beats', 'Gives each place one byte'] },
    { name: 'Largest size, every third a pause', size: 150000, make: (r, n) => ({ beats: range(0, n).map((i) => (i % 3 === 2 ? '0' : '1')).join('') }), want: ({ beats }) => twoAndAPause(beats.length), breaks: 'Going through all pairs. There are 100,000 beats, and that still makes 5 billion pairs.', catches: ['every-two-beats', 'Counts silent middles too', 'Gives each place one byte'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ beats: Array.from({ length: n }, () => (r.chance(0.65) ? '1' : '0')).join('') }),
  worst: (n) => ({ beats: '1'.repeat(n) }),

  approaches: [
    {
      id: 'every-two-beats',
      name: 'Take every two beats and look halfway',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With k beats there are k · (k - 1) / 2 pairs. For 150,000 beats that is 11 billion, and in a second a program gets through one or two billion.',
      idea: [
        'The outer two beats already say where the middle has to be. So take every two beats, and add their places.',
        'If the sum is odd, there is no sign halfway. If it is even, half of it is the place in the middle, and a look at the pattern tells if there is a beat.',
      ],
      right: 'Every regular group has exactly one first and one last beat, and the two are taken together once. Their middle is a single place, so each pair gives one group or none.',
      use: 'For up to some thousand beats, or when there are few beats in a long pattern.',
      views: { beats: { type: 'row', label: 'beats, places counted from 0' } },
      *steps({ beats }) {
        const places = placesOf(beats), cells = [...beats]
        let count = 0
        yield { at: 'list', say: places.length ? `${places.length === 1 ? 'A single beat' : `The beats`}, at ${places.length === 1 ? 'the place' : 'the places'} ${list(places)}.` : 'There is no beat at all.', vars: { count }, beats: { cells, tone: { pair: places } } }
        for (let i = 0; i < places.length - 1; i++) {
          const a = places[i], others = places.slice(i + 1), hits = others.filter((b) => (a + b) % 2 === 0 && beats[(a + b) / 2] === '1'), odd = others.filter((b) => (a + b) % 2), pause = others.filter((b) => (a + b) % 2 === 0 && beats[(a + b) / 2] !== '1')
          count += hits.length
          yield {
            at: ['pair', ...(hits.length ? ['count'] : [])],
            say: `${a} as the first. ${[hits.length ? `With ${list(hits)} there is a beat halfway, at ${list(hits.map((b) => (a + b) / 2))}.` : '', pause.length ? `With ${list(pause)} there is a pause.` : '', odd.length ? `With ${list(odd)} the sum is odd.` : ''].filter(Boolean).join(' ')}`,
            vars: { a, count }, beats: { cells, tone: { now: [a], good: [...new Set(hits.flatMap((b) => [b, (a + b) / 2]))], gone: others.filter((b) => !hits.includes(b) && !hits.some((h) => (a + h) / 2 === b)) } },
          }
        }
        yield { at: 'end', say: `All pairs have been taken. Return ${count}.`, vars: { count }, beats: { cells } }
        return count
      },
      code: {
        python: `
def regular_triples(beats):
    places = [i for i, sign in enumerate(beats) if sign == "1"]   #@ list
    count = 0                                    #@ list
    for i, a in enumerate(places):
        for b in places[i + 1:]:
            if (a + b) % 2 == 0 and beats[(a + b) // 2] == "1":   #@ pair
                count += 1                       #@ count
    return count                                 #@ end
`,
        js: `
function regularTriples(beats) {
  const places = [];                             //@ list
  for (let i = 0; i < beats.length; i++) {
    if (beats[i] === '1') places.push(i);        //@ list
  }
  let count = 0;                                 //@ list
  for (let i = 0; i < places.length; i++) {
    for (let j = i + 1; j < places.length; j++) {
      const sum = places[i] + places[j];         //@ pair
      if (sum % 2 === 0 && beats[sum / 2] === '1') {   //@ pair
        count++;                                 //@ count
      }
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long regularTriples(String beats) {
    int[] places = new int[beats.length()];      //@ list
    int k = 0;                                   //@ list
    for (int i = 0; i < beats.length(); i++) {
      if (beats.charAt(i) == '1') places[k++] = i;   //@ list
    }
    long count = 0;                              //@ list
    for (int i = 0; i < k; i++) {
      for (int j = i + 1; j < k; j++) {
        int sum = places[i] + places[j];         //@ pair
        if (sum % 2 == 0 && beats.charAt(sum / 2) == '1') {   //@ pair
          count++;                               //@ count
        }
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long regularTriples(const string& beats) {
  vector<int> places;                            //@ list
  for (int i = 0; i < (int)beats.size(); i++) {
    if (beats[i] == '1') places.push_back(i);    //@ list
  }
  long long count = 0;                           //@ list
  for (size_t i = 0; i < places.size(); i++) {
    for (size_t j = i + 1; j < places.size(); j++) {
      int sum = places[i] + places[j];           //@ pair
      if (sum % 2 == 0 && beats[sum / 2] == '1') {   //@ pair
        count++;                                 //@ count
      }
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'square-a-long-number',
      name: 'Multiply the pattern by itself as a long number',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One product of two numbers with 450,000 bytes. JavaScript and Java have quick ways for it built in, Python a slower one that still takes less than a second. C++ has no long numbers, so there the product goes over values at 524,288 points.',
      idea: [
        'The beats at a and b have their middle at m exactly when `a + b` is `2 · m`. So for every m one number is enough: how many pairs have the sum `2 · m`.',
        'A **multiplication on paper** counts just that. Each 1 of the lower number writes a copy of the upper one, moved by its own place. What stands in column s comes from two places with the sum s. So multiply the pattern by itself, add up the columns without carrying, and all sums are counted at once.',
        'Nothing is carried if every place has room enough. Give it three bytes: they hold 16 million, and no column counts more than 150,000. Then the computer can multiply the pattern as one long number.',
      ],
      right: 'Column `2 · m` counts every pair of places a and b with a beat at both and m halfway. If there is a beat at m, the pair m and m is among them, once. All other pairs come twice, as a and b and as b and a. So the count without 1, halved, is the number of regular groups with this middle. Every group has one middle, and the sum over all beats m counts it once.',
      use: 'Whenever pairs are counted by their sum, for all sums at once: throws of dice, prices, distances between equal letters.',
      views: { beats: { type: 'row', label: 'beats, places counted from 0' }, sheet: { type: 'grid', look: 'map', label: 'the pattern times itself, sums below' } },
      *steps({ beats }) {
        const n = beats.length, cells = [...beats], places = placesOf(beats), wide = 2 * n - 1
        const sums = Array(wide).fill(0)
        for (const a of places) for (const b of places) sums[a + b]++
        const copies = places.map((a) => range(0, wide).map((c) => (c >= a && c < a + n ? beats[c - a] : '')))
        const sheet = (rows, tone = {}) => ({ sheet: { rows, top: range(0, wide).map(String), tone } })
        const blank = range(0, Math.max(1, places.length) + 1).map(() => Array(wide).fill(''))
        const full = [...(copies.length ? copies : [Array(wide).fill('')]), sums], last = full.length - 1
        yield { at: [], say: 'The middle of a and b is m when a + b is 2 · m. So count the pairs for each sum, all at once.', beats: { cells, tone: { pair: places } }, ...sheet(blank) }
        yield { at: 'write', say: 'Write the pattern as a long number, with three bytes for each sign. Here every sign is one box.', beats: { cells }, ...sheet(places.length ? [range(0, wide).map((c) => (c < n ? beats[c] : '')), ...blank.slice(1)] : blank) }
        yield { at: 'square', say: `Multiply it by itself as on paper: for each beat a copy of the row, moved by its place. The last row adds up the columns.`, beats: { cells, tone: { pair: places } }, ...sheet(full, { pair: places.map((a, r) => [r, a]), now: range(0, wide).map((c) => [last, c]) }) }
        let count = 0
        for (const m of places) {
          const pairs = sums[2 * m], more = (pairs - 1) / 2
          count += more
          yield { at: ['beat', 'count'], say: `The beat at ${m}: column ${2 * m} counts ${pairs === 1 ? 'only 1 pair, the beat with itself. No group has its middle here' : `${pairs} pairs. Without the beat itself there are ${pairs - 1}, each one twice. So ${more} ${more === 1 ? 'group' : 'groups'}`}.`, vars: { m, count }, beats: { cells, tone: { now: [m], good: triplesAt(beats, m).flatMap((d) => [m - d, m + d]) } }, ...sheet(full, { now: [[last, 2 * m]], good: places.flatMap((a, r) => (a !== m && beats[2 * m - a] === '1' ? [[r, 2 * m]] : [])), gone: places.flatMap((a, r) => (a === m ? [[r, 2 * m]] : [])) }) }
        }
        yield { at: 'end', say: `${places.length ? 'Every beat was the middle once' : 'There is no beat that could be a middle'}. Return ${count}.`, vars: { count }, beats: { cells }, ...sheet(full, { good: places.map((m) => [last, 2 * m]) }) }
        return count
      },
      code: {
        python: `
def regular_triples(beats):
    n = len(beats)
    places = bytearray(3 * n)                    #@ write
    for i, sign in enumerate(beats):
        places[3 * i] = int(sign)                #@ write
    number = int.from_bytes(places, "little")    #@ write
    square = (number * number).to_bytes(6 * n, "little")   #@ square
    count = 0
    for m in range(n):
        if beats[m] == "1":                      #@ beat
            pairs = int.from_bytes(square[6 * m:6 * m + 3], "little")   #@ count
            count += (pairs - 1) // 2            #@ count
    return count                                 #@ end
`,
        js: `
function regularTriples(beats) {
  const n = beats.length, places = [];           //@ write
  for (let i = n - 1; i >= 0; i--) {
    places.push(beats[i].padStart(6, '0'));      //@ write
  }
  const number = BigInt('0x' + places.join(''));   //@ write
  const square = (number * number).toString(16).padStart(12 * n, '0');   //@ square
  const columns = square.match(/.{12}/g);        // two in each piece, the last ones first
  let count = 0;
  for (let m = 0; m < n; m++) {
    if (beats[m] === '1') {                      //@ beat
      const pairs = parseInt(columns[n - 1 - m].slice(6), 16);   //@ count
      count += (pairs - 1) / 2;                  //@ count
    }
  }
  return count;                                  //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static long regularTriples(String beats) {
    int n = beats.length();
    byte[] places = new byte[3 * n];             //@ write
    for (int i = 0; i < n; i++) {
      places[3 * (n - i) - 1] = (byte) (beats.charAt(i) - '0');   //@ write
    }
    BigInteger number = new BigInteger(1, places);   //@ write
    byte[] square = number.multiply(number).toByteArray();   //@ square
    long count = 0;
    for (int m = 0; m < n; m++) {
      if (beats.charAt(m) == '1') {              //@ beat
        long pairs = 0;                          //@ count
        int end = square.length - 6 * m;         //@ count
        for (int i = Math.max(0, end - 3); i < end; i++) {   //@ count
          pairs = pairs * 256 + (square[i] & 255);   //@ count
        }
        count += (pairs - 1) / 2;                //@ count
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

const long long P = 7340033;

long long power(long long base, long long exponent) {
  long long result = 1;
  for (; exponent > 0; exponent /= 2) {
    if (exponent % 2 == 1) result = result * base % P;
    base = base * base % P;
  }
  return result;
}

// From a row to its values at the powers of a root of 1, and back again
void transform(vector<long long>& row, bool back) {
  int n = row.size();
  for (int i = 1, j = 0; i < n; i++) {
    int bit = n / 2;
    for (; j & bit; bit /= 2) j -= bit;
    j += bit;
    if (i < j) swap(row[i], row[j]);
  }
  for (int half = 1; half < n; half *= 2) {
    long long w = power(3, (P - 1) / (2 * half));
    if (back) w = power(w, P - 2);
    vector<long long> turn(half, 1);
    for (int i = 1; i < half; i++) turn[i] = turn[i - 1] * w % P;
    for (int start = 0; start < n; start += 2 * half) {
      for (int i = 0; i < half; i++) {
        long long a = row[start + i], b = row[start + half + i] * turn[i] % P;
        row[start + i] = a + b < P ? a + b : a + b - P;
        row[start + half + i] = a < b ? a - b + P : a - b;
      }
    }
  }
  long long share = power(n, P - 2);
  if (back) for (long long& x : row) x = x * share % P;
}

long long regularTriples(const string& beats) {
  int n = beats.size(), size = 1;
  while (size < 2 * n) size *= 2;
  vector<long long> square(size, 0);             //@ write
  for (int i = 0; i < n; i++) square[i] = beats[i] - '0';   //@ write
  transform(square, false);                      //@ square
  for (long long& x : square) x = x * x % P;     //@ square
  transform(square, true);                       //@ square
  long long count = 0;
  for (int m = 0; m < n; m++) {
    if (beats[m] == '1') {                       //@ beat
      long long pairs = square[2 * m];           //@ count
      count += (pairs - 1) / 2;                  //@ count
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only looks at beats that follow each other',
      js: `
function regularTriples(beats) {
  const places = [];
  for (let i = 0; i < beats.length; i++) if (beats[i] === '1') places.push(i);
  let count = 0;
  for (let i = 2; i < places.length; i++) {
    if (places[i] - places[i - 1] === places[i - 1] - places[i - 2]) count++;
  }
  return count;
}
`,
    },
    { name: 'Counts each pair twice', js: quick({ count: 'pairs(2 * m) - 1' }) },
    { name: 'Counts one group for each middle', js: quick({ count: '(pairs(2 * m) > 1 ? 1 : 0)' }) },
    { name: 'Counts silent middles too', js: quick({ silent: '', count: 'Math.floor(pairs(2 * m) / 2)' }) },
    { name: 'Rounds the middle', js: quick({ count: '(pairs(2 * m) - 1 + pairs(2 * m + 1)) / 2' }) },
    { name: 'Gives each place one byte', js: quick({ wide: 2, count: 'Math.floor((pairs(2 * m) - 1) / 2)' }) },
  ],
  mistakes: [
    { title: 'Comparing neighbours only', text: 'Between the three beats there may be others. With four beats in a row that is no problem, but with five of them the first, the third and the last are a group as well.', wrong: 'Only looks at beats that follow each other', shows: { beats: '1111101' } },
    { title: 'Each pair is there twice', text: 'The product counts a and b, and also b and a. Both are the same two beats.', wrong: 'Counts each pair twice', shows: { beats: '1110' } },
    { title: 'The middle with itself', text: 'A beat at m adds the pair m and m to column 2 · m. Take it away before you halve. If there is a pause at m, this pair is missing, but then the column is not needed at all.' },
    { title: 'Forgetting to look at the middle', text: 'The column only knows the outer two. Two beats around a pause are counted there as well, so ask the pattern whether there is a beat at m.', wrong: 'Counts silent middles too', shows: { beats: '01010' } },
    { title: 'Places that are too small', text: 'If a column counts more than its place can hold, the rest is carried into the next column, and both are wrong. One byte is enough up to 255 beats, and short tests notice nothing. The total needs 64 bits: for a full row it is above 5 billion.' },
  ],
  questions: [
    { q: 'Why is a multiplication of long numbers so much quicker than all pairs?', a: 'On paper it is not: n places times n places are n² small products. But one can turn both numbers into values at clever points, multiply these one by one, and go back. That takes about n · log n steps, and large numbers in many languages use it or something similar.' },
    { q: 'What if the language has no long numbers?', a: 'Then do the product yourself, as in C++ here. The neighbour question on multiplying polynomials shows step by step how the values at the points come about.' },
    { q: 'Could I move the pattern and compare 64 signs at once?', a: 'Yes. Turn the pattern around, move it so that m lies above m, and count the bits that both have. That is still n²/64 steps, but 350 million of them in all are possible in C++. With a million signs it is too slow again.' },
    { q: 'How do I count groups of four equal steps?', a: 'Not with one product. A group of three is fixed by one sum, but a fourth beat is a second condition that does not follow from it. For that there are only slower ways.' },
    { q: 'Is there always a regular group if there are enough beats?', a: 'In a long row, yes: if a fixed part of all signs are beats, then from some length on there are always three regular ones. Roth proved it in 1953. Without a pause every pattern of three signs already has one.' },
  ],
  related: ['multiply-polynomials-fast', 'multiply-long-numbers-with-three-products', 'pair-with-given-sum'],
}
