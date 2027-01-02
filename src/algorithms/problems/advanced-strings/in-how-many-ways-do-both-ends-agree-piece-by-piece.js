const LIMIT = 1000000007
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const listed = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const counted = (n) => `${n} ${n === 1 ? 'way' : 'ways'}`
const mirror = (piece) => range(0, piece.length >> 1).every((i) => piece[i] === piece[piece.length - 1 - i])
const fibonacci = (n) => { let a = 'a', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }
// First, last, second, second last, and the other way round
const weave = (lines) => range(0, lines.length >> 1).map((i) => lines[i] + lines[lines.length - 1 - i]).join('')
const unweave = (woven) => [...woven].filter((_, i) => i % 2 === 0).join('') + [...woven].filter((_, i) => i % 2).reverse().join('')
// A poem of n lines made of verses that stand at both ends
const ring = (r, n, longest, letters) => {
  let left = '', right = ''
  while (2 * left.length + 2 <= n) { const verse = r.word(Math.min(r.int(1, longest), (n >> 1) - left.length), letters); left += verse; right = verse + right }
  return left + (n % 2 ? r.pick([...letters]) : '') + right
}

// The quick solution in JavaScript. Some of the mistakes are made out of it below.
const QUICK = `
function ringPoems(lines) {
  const M = 1000000007, n = lines.length, woven = [];
  for (let i = 0; i < n >> 1; i++) woven.push(lines[i], lines[n - 1 - i]);  //@ weave
  const size = [-1, 0], link = [0, 0], go = [new Map(), new Map()];
  const step = [0, 0], jump = [0, 0], part = [0, 0];
  const ways = new Array(woven.length + 1).fill(0);       //@ weave
  ways[0] = 1;                                            //@ weave
  let best = 1, total = 1;

  for (let i = 0; i < woven.length; i++) {
    const x = woven[i];
    while (i <= size[best] || woven[i - size[best] - 1] !== x) best = link[best];  //@ search
    if (!go[best].has(x)) {                               //@ search
      let inner = 1;
      if (best > 0) {
        inner = link[best];
        while (woven[i - size[inner] - 1] !== x) inner = link[inner];
        inner = go[inner].get(x);
      }
      const card = size.length;
      size.push(size[best] + 2);                          //@ search
      link.push(inner);                                   //@ search
      step.push(size[card] - size[inner]);                //@ search
      jump.push(step[card] === step[inner] ? jump[inner] : inner);  //@ search
      part.push(0);
      go.push(new Map());
      go[best].set(x, card);
    }
    best = go[best].get(x);                               //@ search

    let here = 0;
    for (let v = best; v > 1; v = jump[v]) {              //@ series
      part[v] = ways[i + 1 - size[jump[v]] - step[v]];    //@ series
      if (jump[v] !== link[v]) part[v] += part[link[v]];  //@ series
      here += part[v];                                    //@ series
    }
    if (i % 2 === 1) {                                    //@ place
      ways[i + 1] = here % M;                             //@ place
      total += ways[i + 1];                               //@ place
    }
  }
  return total % M;                                       //@ end
}
`
const plain = QUICK.replace(/ *\/\/@.*$/gm, '')
// Tries every verse at both ends. What is wrong is put in.
const TRY = ({ most = '(n - 2 * i) >> 1', same = 'lines.slice(i, i + m) === lines.slice(n - i - m, n - i)', then = '', last = 'half', rest = '% 1000000007' }) => `
function ringPoems(lines) {
  const n = lines.length, half = n >> 1, ways = new Array(n + 1).fill(0);
  ways[0] = 1;
  let total = 0;
  for (let i = 0; i <= ${last}; i++) {
    if (ways[i] === 0) continue;
    total = (total + ways[i]) ${rest};
    for (let m = 1; m <= ${most}; m++) {
      if (${same}) { ways[i + m] = (ways[i + m] + ways[i]) ${rest}; ${then} }
    }
  }
  return total % 1000000007;
}
`

export default {
  rank: 6027,
  title: 'In how many ways do both ends agree piece by piece',
  known: ['palindromic series links', 'palindromic tree'],
  also: ['palindrome partition with equal outer parts', 'number of chunked palindrome decompositions', 'weave first and last letters'],
  level: 'very hard',
  sections: ['two-pointers', 'dp-sequences'],
  parts: { 'advanced-strings': 'z-array-and-manacher', 'two-pointers': 'from-both-ends', 'dp-sequences': 'split-a-string' },
  tags: ['string matching', 'dynamic programming', 'two pointers', 'counting'],
  topics: ['kmp', 'trees'],
  about: 'In a ring poem the first verse comes again at the end, the second as the second last. In how many ways can the lines be cut so?',

  task: [
    'In a ring poem the first verse comes again as the last one, the second verse as the second last, and so on. In the middle one verse may stand alone. In an old book such a poem is printed without gaps, and nobody knows where the verses begin.',
    'You get the `lines` of the poem as a text, one letter for each line. Equal lines have the same letter. Cut them into verses of one or more lines, so that the first verse equals the last, the second the second last, and so on. The whole poem as one single verse counts too.',
    'Return in how many ways this can be done. The number can be very long, so return its remainder after division by 1,000,000,007.',
  ],
  call: {
    name: 'ringPoems',
    takes: { lines: { type: 'string', label: 'Lines', least: 1, upTo: 200000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { lines: 'aabaa' }, out: 4, why: 'The four ways are aabaa, a|aba|a, aa|b|aa and a|a|b|a|a.' },
    { in: { lines: 'abaaba' }, out: 5, why: 'Besides abaaba, a|baab|a and a|b|aa|b|a there are two ways without a verse in the middle: aba|aba and a|b|a|a|b|a.' },
    { in: { lines: 'abba' }, out: 3, why: 'These are abba, a|bb|a and a|b|b|a. The cut ab|ba is wrong: the verse “ab” comes again as “ba”.' },
  ],
  limits: [
    { is: '1 to 200,000 lines', so: 'Trying every verse length at every place takes billions of steps. And there can be far more ways than you could write down one by one.' },
    { is: 'The remainder by 1,000,000,007', met: ({ lines }) => lines.length > 100 && new Set(lines).size === 1, so: 'Take it after every sum, or the numbers get thousands of digits.' },
  ],
  hints: [
    'Work from both ends to the middle. If the same number of lines is used at both ends, what is left can always be the middle verse. So add up the ways for every such state.',
    'Write the lines from both ends in turn: first, last, second, second last, and so on. What does a verse that stands at both ends look like in this new text?',
    'It becomes a palindrome of even length. Now count in how many ways a beginning of the new text falls apart into such palindromes. Those that end at one place form a few series with equal steps, and the sum of a series can be handed on.',
  ],
  asks: {
    views: { lines: { type: 'row', label: 'lines' }, ways: { type: 'items', label: 'ways' } },
    *steps({ lines }) {
      const draw = (say, tone, ways) => ({ say, lines: { cells: lines, tone }, ways: { cells: ways } })
      yield draw('The whole poem as one verse is always a way.', { kept: range(0, 5) }, ['aabaa'])
      yield draw('The first line equals the last. The three lines between them are the middle verse.', { good: [0, 4], kept: [1, 2, 3] }, ['aabaa', 'a|aba|a'])
      yield draw('Two lines at both ends agree as well: “aa” and “aa”, with b in the middle.', { good: [0, 1, 3, 4], kept: [2] }, ['aabaa', 'a|aba|a', 'aa|b|aa'])
      yield draw('Or the same lines cut into single ones. A third line on both sides is not there, so these are all: 4.', { good: [0, 4], pair: [1, 3], kept: [2] }, ['aabaa', 'a|aba|a', 'aa|b|aa', 'a|a|b|a|a'])
    },
  },
  hidden: [
    { name: 'One line', in: { lines: 'x' }, breaks: 'Looking for a pair where there is none. The poem is one verse, and that is one way.' },
    { name: 'Two equal lines', in: { lines: 'oo' }, breaks: 'Demanding a verse in the middle. “oo” and “o|o” are both ways.', catches: ['Always wants a verse in the middle'] },
    { name: 'Nothing agrees', in: { lines: 'abcd' }, breaks: 'Starting from 0. The poem as one verse counts, also if its ends differ.' },
    { name: 'Six equal lines', in: { lines: 'eeeeee' }, breaks: 'Taking only the shortest verse each time, or letting the two verses lie over each other.', catches: ['Takes only the shortest verse each time', 'Lets the two verses overlap', 'Always wants a verse in the middle'] },
    { name: 'Long verses without a middle', in: { lines: 'tomtom' }, breaks: 'Comparing line by line from the two ends. The first line is a t, the last an m, and still “tom” comes twice.', catches: ['Turns the second verse round', 'Always wants a verse in the middle'] },
    { name: 'A verse that reads the same backwards', in: { lines: 'abacaba' }, breaks: 'Turning the second verse round. Here it makes a difference for “ab” and “ba”, but not for “aba”.', catches: ['Turns the second verse round', 'Takes only the shortest verse each time'] },
    { name: 'Odd palindromes in the woven text', in: { lines: 'aaabaaa' }, breaks: 'Counting woven palindromes of odd length. Three equal letters in a row are no verse at both ends.', catches: ['Counts odd palindromes of the woven text'] },
    { name: '41 lines, short verses', size: 41, make: (r, n) => ({ lines: ring(r, n, 3, 'ab') }), breaks: 'Every rule that leaves out a length, or takes one that does not fit.', catches: ['Counts odd palindromes of the woven text', 'Takes only the shortest verse each time', 'Turns the second verse round'] },
    { name: '60 lines, longer verses', size: 60, make: (r, n) => ({ lines: ring(r, n, 8, 'ab') }), breaks: 'Missing the long verses. They can begin with a shorter one that fits as well.', catches: ['Takes only the shortest verse each time', 'Turns the second verse round', 'Always wants a verse in the middle'] },
    { name: 'Largest size, equal lines', size: 200000, make: (r, n) => ({ lines: 'a'.repeat(n) }), want: ({ lines }) => { let all = 1; for (let i = 0; i < lines.length >> 1; i++) all = (2 * all) % LIMIT; return all }, breaks: 'Going through all palindromes that end at a letter, up to 200,000 of them. And numbers with 30,000 digits.', catches: ['every-border-of-the-rest', 'Takes the remainder only at the end'] },
    { name: 'Largest size, two lines in turn', size: 200000, make: (r, n) => ({ lines: 'ab'.repeat(n).slice(0, n & ~1) }), breaks: 'Going through all borders of what is left, again for each place.', catches: ['every-border-of-the-rest', 'Takes the remainder only at the end'] },
    { name: 'Largest size, runs of equal lines', size: 200000, make: (r, n) => ({ lines: unweave(`${'a'.repeat(498)}bb`.repeat(Math.ceil(n / 500)).slice(0, n & ~1)) }), breaks: 'Series that stop and begin again. The sum of one series must not be added to another.', catches: ['every-border-of-the-rest', 'Takes the remainder only at the end'] },
    { name: 'Largest size, woven words of Fibonacci', size: 200000, make: (r, n) => ({ lines: unweave(fibonacci(n & ~1)) }), breaks: 'Many series at one place. In this text there are more of them than in any of the others here.', catches: ['every-border-of-the-rest'] },
    { name: 'Largest size, lines by chance', size: 200000, make: (r, n) => ({ lines: ring(r, n, 6, 'ab') }), breaks: 'Keeping the sum of a series from a place where it did not stand one step earlier.', catches: ['every-border-of-the-rest'] },
  ],
  random(r, n = r.int(1, 9)) {
    return { lines: r.chance(0.3) ? r.word(n, 'ab') : ring(r, n, 3, r.pick(['ab', 'ab', 'abc'])) }
  },
  worst: (n) => ({ lines: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'every-border-of-the-rest',
      name: 'From both ends, with all borders of what is left',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each number of used lines all that is left is read once to find its borders. With equal lines that is 200,000 letters, then 199,998, and so on: 10 billion steps.',
      idea: [
        'Keep in `ways` in how many ways `i` lines at the front and `i` lines at the back can be cut into equal verses. At the start that is one way for no lines at all.',
        'The next verse is a piece that stands at the beginning and at the end of what is left, a border. `back` gives the longest border of every beginning, and from border to border you get all of them. Only those of at most half the length can be used, because the two verses must not overlap.',
        'For each such border of k lines the ways of `i` go on to `i + k`. And what is left can always be the middle verse, so `total` adds up the ways of all states.',
      ],
      right: 'Every cut is made of pairs from outside to inside and perhaps a middle verse. Each pair is a border of what was left before it, so the cut is found on exactly one path through the states. It is counted at the state where the middle verse begins, or at the last state if there is none.',
      use: 'For poems of a few thousand lines, or when the single ways are wanted and not only their number.',
      views: { lines: { type: 'row', label: 'lines' }, ways: { type: 'row', label: 'ways for so many lines at each end' } },
      *steps({ lines }) {
        const n = lines.length, half = n >> 1, ways = Array(half + 1).fill(0)
        let total = 0
        ways[0] = 1
        const row = (i, tone = {}) => ({ cells: lines, tone: { gone: [...range(0, i), ...range(n - i, n)], ...tone } })
        yield { at: 'begin', say: 'No line is used yet. There is one way to do that.', vars: { total }, lines: row(0), ways: { cells: [...ways], tone: { now: [0] } } }
        for (let i = 0; i <= half; i++) {
          if (!ways[i]) continue
          const rest = lines.slice(i, n - i)
          total += ways[i]
          yield { at: 'rest', say: rest ? `${i ? `With ${i} at each end, ${quote(rest)} is left` : `All of ${quote(rest)} is left`}. It can be the middle verse: ${ways[i]} more.` : `Nothing is left. ${ways[i]} more without a middle verse.`, vars: { i, total }, lines: row(i, { now: range(i, n - i) }), ways: { cells: [...ways], tone: { now: [i] } } }
          for (const k of range(1, (rest.length >> 1) + 1).reverse()) {
            if (rest.slice(0, k) !== rest.slice(-k)) continue
            ways[i + k] += ways[i]
            yield { at: 'border', say: `${quote(rest.slice(0, k))} stands at both ends of ${quote(rest)}. So ${i + k} at each end can be reached in ${counted(ways[i])} more.`, vars: { i, k, total }, lines: row(i, { good: [...range(i, i + k), ...range(n - i - k, n - i)] }), ways: { cells: [...ways], tone: { pair: [i], good: [i + k] } } }
          }
        }
        yield { at: 'end', say: `All states have been used. There are ${counted(total)}.`, vars: { total }, lines: row(0), ways: { cells: [...ways], tone: { good: range(0, half + 1).filter((i) => ways[i]) } } }
        return total % LIMIT
      },
      code: {
        python: `
def ring_poems(lines):
    M, n = 1_000_000_007, len(lines)
    ways, total = [1] + [0] * (n // 2), 0                 #@ begin
    for i in range(n // 2 + 1):
        if ways[i] == 0:
            continue
        total += ways[i]                                  #@ rest
        rest = lines[i:n - i]                             #@ rest
        back, k = [0] * (len(rest) + 1), 0
        for j in range(1, len(rest)):
            while k > 0 and rest[j] != rest[k]:
                k = back[k]
            if rest[j] == rest[k]:
                k += 1
            back[j + 1] = k
        while k > 0:                                      #@ border
            if 2 * k <= len(rest):                        #@ border
                ways[i + k] = (ways[i + k] + ways[i]) % M  #@ border
            k = back[k]                                   #@ border
    return total % M                                      #@ end
`,
        js: `
function ringPoems(lines) {
  const M = 1000000007, n = lines.length;
  const ways = new Array((n >> 1) + 1).fill(0);           //@ begin
  ways[0] = 1;                                            //@ begin
  let total = 0;                                          //@ begin
  for (let i = 0; 2 * i <= n; i++) {
    if (ways[i] === 0) continue;
    total = (total + ways[i]) % M;                        //@ rest
    const rest = lines.slice(i, n - i);                   //@ rest
    const back = new Int32Array(rest.length + 1);
    let k = 0;
    for (let j = 1; j < rest.length; j++) {
      while (k > 0 && rest[j] !== rest[k]) k = back[k];
      if (rest[j] === rest[k]) k++;
      back[j + 1] = k;
    }
    for (; k > 0; k = back[k]) {                          //@ border
      if (2 * k <= rest.length) ways[i + k] = (ways[i + k] + ways[i]) % M;  //@ border
    }
  }
  return total;                                           //@ end
}
`,
        java: `
class Solution {
  static int ringPoems(String lines) {
    final int M = 1000000007, n = lines.length();
    long[] ways = new long[n / 2 + 1];                    //@ begin
    ways[0] = 1;                                          //@ begin
    long total = 0;                                       //@ begin
    for (int i = 0; 2 * i <= n; i++) {
      if (ways[i] == 0) continue;
      total += ways[i];                                   //@ rest
      String rest = lines.substring(i, n - i);            //@ rest
      int m = rest.length(), k = 0;
      int[] back = new int[m + 1];
      for (int j = 1; j < m; j++) {
        while (k > 0 && rest.charAt(j) != rest.charAt(k)) k = back[k];
        if (rest.charAt(j) == rest.charAt(k)) k++;
        back[j + 1] = k;
      }
      for (; k > 0; k = back[k]) {                        //@ border
        if (2 * k <= m) ways[i + k] = (ways[i + k] + ways[i]) % M;  //@ border
      }
    }
    return (int) (total % M);                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int ringPoems(const string& lines) {
  const int M = 1000000007, n = lines.size();
  vector<long long> ways(n / 2 + 1);                      //@ begin
  ways[0] = 1;                                            //@ begin
  long long total = 0;                                    //@ begin
  for (int i = 0; 2 * i <= n; i++) {
    if (ways[i] == 0) continue;
    total += ways[i];                                     //@ rest
    const string rest = lines.substr(i, n - 2 * i);       //@ rest
    const int m = rest.size();
    vector<int> back(m + 1);
    int k = 0;
    for (int j = 1; j < m; j++) {
      while (k > 0 && rest[j] != rest[k]) k = back[k];
      if (rest[j] == rest[k]) k++;
      back[j + 1] = k;
    }
    for (; k > 0; k = back[k]) {                          //@ border
      if (2 * k <= m) ways[i + k] = (ways[i + k] + ways[i]) % M;  //@ border
    }
  }
  return total % M;                                       //@ end
}
`,
      },
    },
    {
      id: 'weave-and-hand-on-series',
      name: 'Weave both ends and hand on whole series',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The tree of palindromes takes a few steps for each letter. From one series to the next the length shrinks by a third or more, so at most about 30 series end at a letter, and mostly one or two. That makes a few million steps.',
      idea: [
        'Weave the lines: first, last, second, second last, and so on. A verse a b c at both ends turns into a c b b c a. It reads the same from both sides and has an even length. The other way round every such palindrome comes from a verse at both ends.',
        'So `ways` counts for each beginning of the woven text in how many ways it falls apart into palindromes of even length. The numbers at odd places stay 0. Then a palindrome of odd length adds nothing, and nobody has to sort it out.',
        'The palindromes that end at a letter hang on a chain of links, from long to short. Several in a row are shorter by the same `step`: a series. `jump` leads to the first one behind it.',
        'One step earlier the same series stood there without its longest palindrome, and with the same beginnings. So its sum is known. Only the beginning of the shortest one is new.',
      ],
      right: [
        'Say a series has the lengths L, L − d, and so on, at place i. The second of them is a palindrome at the beginning of the first too, so it ended d letters earlier. Its own series there has the lengths L − d, L − 2d, and so on, and they begin where the first ones here begin. The shortest one here has no partner there, so its beginning is added.',
        'It was the last time that this palindrome ended anywhere, or its number would have been written anew. If it had ended again in between, there would be a palindrome between L − d and L, and the link would lead to that one.',
      ],
      use: 'When a text is cut into palindromes and a sum or a smallest number over all of them is needed at every place. The weaving turns equal pieces at both ends into palindromes.',
      views: { lines: { type: 'row', label: 'lines' }, woven: { type: 'row', label: 'woven: first, last, second, second last' }, ways: { type: 'row', label: 'ways up to each place' } },
      *steps({ lines }) {
        const n = lines.length, half = n >> 1, woven = weave(lines), ways = Array(2 * half + 1).fill('')
        let total = 1
        ways[0] = 1
        const both = (m, tone = 'kept') => ({ cells: lines, tone: { [tone]: [...range(0, m), ...range(n - m, n)] } })
        const up = (tone = {}) => ({ cells: [...ways], tone })
        yield { at: 'weave', say: half ? `From both ends in turn the lines become ${quote(woven)}${n % 2 ? `. The ${lines[half]} in the middle is left over` : ''}. One way for no letters.` : 'With one line there is nothing to weave, and one way.', vars: { total }, lines: both(half, 'pair'), woven: { cells: woven || [''] }, ways: up({ now: [0] }) }
        for (let i = 0; i < woven.length; i++) {
          const ends = range(0, i + 1).filter((a) => mirror(woven.slice(a, i + 1))).map((a) => i + 1 - a)
          const row = (tone) => ({ cells: woven, tone: { gone: range(i + 1, woven.length), ...tone } })
          yield { at: 'search', say: `${ends.length === 1 ? `Only “${woven[i]}” alone is a palindrome that ends here.` : `The palindromes that end here have ${listed(ends)} letters.`}`, vars: { i, total }, lines: both((i + 1) >> 1), woven: row({ now: [i], pair: range(i + 1 - ends[0], i) }), ways: up() }
          const steps = ends.map((m, j) => m - (ends[j + 1] ?? 0))
          let sum = 0
          for (let a = 0; a < ends.length;) {
            let b = a
            while (b + 1 < ends.length && steps[b + 1] === steps[a]) b++
            const places = ends.slice(a, b + 1).map((m) => i + 1 - m), part = places.reduce((all, p) => all + (ways[p] || 0), 0)
            sum += part
            const old = places.slice(0, -1), fresh = places.at(-1)
            const say = old.length ? `Lengths ${listed(ends.slice(a, b + 1))} are a series, step ${steps[a]}. ${old.length === 1 ? `Place ${old[0]} was` : `Places ${listed(old)} were`} added up ${steps[a]} earlier, ${fresh} is new: ${part}.` : `Length ${ends[a]} is a series of its own. It begins behind place ${fresh}: ${part}.`
            yield { at: 'series', say, vars: { i, here: sum, total }, lines: both((i + 1) >> 1), woven: row({ now: [i], pair: range(i + 1 - ends[a], i) }), ways: up({ kept: old, now: [fresh] }) }
            a = b + 1
          }
          const even = i % 2 === 1, m = (i + 1) >> 1
          ways[i + 1] = even ? sum : 0
          if (even) total += sum
          const middle = lines.slice(m, n - m)
          yield { at: 'place', say: even ? `${counted(sum)} up to place ${i + 1}, ${middle ? `with ${quote(middle)} as the middle verse` : 'without a middle verse'}. Together ${total}.` : `Place ${i + 1} is odd. One end would have a line more, so it stays 0.`, vars: { i, here: sum, total }, lines: both(m, even ? 'good' : 'kept'), woven: row({ [even ? 'good' : 'bad']: [i] }), ways: up({ [even ? 'good' : 'bad']: [i + 1] }) }
        }
        yield { at: 'end', say: `All even places together: ${counted(total)}.`, vars: { total }, lines: { cells: lines, tone: {} }, woven: { cells: woven || [''], tone: {} }, ways: up({ good: range(0, half + 1).map((m) => 2 * m) }) }
        return total % LIMIT
      },
      code: {
        python: `
def ring_poems(lines):
    M, half = 1_000_000_007, len(lines) // 2
    woven = [x for pair in zip(lines[:half], lines[::-1]) for x in pair]  #@ weave
    size, link, go = [-1, 0], [0, 0], {}
    step, jump, part = [0, 0], [0, 0], [0, 0]
    ways, best, total = [1] + [0] * len(woven), 1, 1      #@ weave

    for i, x in enumerate(woven):
        while i <= size[best] or woven[i - size[best] - 1] != x:  #@ search
            best = link[best]
        if (best, x) not in go:                           #@ search
            inner = 1
            if best > 0:
                inner = link[best]
                while woven[i - size[inner] - 1] != x:
                    inner = link[inner]
                inner = go[inner, x]
            card = go[best, x] = len(size)
            size.append(size[best] + 2)                   #@ search
            link.append(inner)                            #@ search
            step.append(size[card] - size[inner])         #@ search
            jump.append(jump[inner] if step[card] == step[inner] else inner)  #@ search
            part.append(0)
        best = go[best, x]                                #@ search

        v, here = best, 0
        while v > 1:                                      #@ series
            part[v] = ways[i + 1 - size[jump[v]] - step[v]]  #@ series
            if jump[v] != link[v]:                        #@ series
                part[v] += part[link[v]]                  #@ series
            here += part[v]                               #@ series
            v = jump[v]                                   #@ series
        if i % 2 == 1:                                    #@ place
            ways[i + 1] = here % M                        #@ place
            total += ways[i + 1]                          #@ place
    return total % M                                      #@ end
`,
        js: QUICK,
        java: `
class Solution {
  static int ringPoems(String lines) {
    final int M = 1000000007, n = lines.length(), m = n / 2 * 2;
    char[] woven = new char[m];                           //@ weave
    for (int i = 0; i < m; i++) woven[i] = lines.charAt(i % 2 == 0 ? i / 2 : n - 1 - i / 2);  //@ weave
    int[] size = new int[m + 2], link = new int[m + 2], go = new int[26 * (m + 2)];
    int[] step = new int[m + 2], jump = new int[m + 2];
    long[] part = new long[m + 2], ways = new long[m + 1];  //@ weave
    ways[0] = 1;                                          //@ weave
    size[0] = -1;
    int cards = 2, best = 1;
    long total = 1;

    for (int i = 0; i < m; i++) {
      int x = woven[i] - 'a';
      while (i <= size[best] || woven[i - size[best] - 1] != woven[i]) best = link[best];  //@ search
      if (go[26 * best + x] == 0) {                       //@ search
        int inner = 1;
        if (best > 0) {
          inner = link[best];
          while (woven[i - size[inner] - 1] != woven[i]) inner = link[inner];
          inner = go[26 * inner + x];
        }
        size[cards] = size[best] + 2;                     //@ search
        link[cards] = inner;                              //@ search
        step[cards] = size[cards] - size[inner];          //@ search
        jump[cards] = step[cards] == step[inner] ? jump[inner] : inner;  //@ search
        go[26 * best + x] = cards++;
      }
      best = go[26 * best + x];                           //@ search

      long here = 0;
      for (int v = best; v > 1; v = jump[v]) {            //@ series
        part[v] = ways[i + 1 - size[jump[v]] - step[v]];  //@ series
        if (jump[v] != link[v]) part[v] += part[link[v]];  //@ series
        here += part[v];                                  //@ series
      }
      if (i % 2 == 1) {                                   //@ place
        ways[i + 1] = here % M;                           //@ place
        total += ways[i + 1];                             //@ place
      }
    }
    return (int) (total % M);                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int ringPoems(const string& lines) {
  const int M = 1000000007, n = lines.size(), m = n / 2 * 2;
  string woven;                                           //@ weave
  for (int i = 0; i < n / 2; i++) { woven += lines[i]; woven += lines[n - 1 - i]; }  //@ weave
  vector<int> size(m + 2), link(m + 2), step(m + 2), jump(m + 2), go(26 * (m + 2));
  vector<long long> part(m + 2), ways(m + 1);             //@ weave
  ways[0] = 1;                                            //@ weave
  size[0] = -1;
  int cards = 2, best = 1;
  long long total = 1;

  for (int i = 0; i < m; i++) {
    const int x = woven[i] - 'a';
    while (i <= size[best] || woven[i - size[best] - 1] != woven[i]) best = link[best];  //@ search
    if (go[26 * best + x] == 0) {                         //@ search
      int inner = 1;
      if (best > 0) {
        inner = link[best];
        while (woven[i - size[inner] - 1] != woven[i]) inner = link[inner];
        inner = go[26 * inner + x];
      }
      size[cards] = size[best] + 2;                       //@ search
      link[cards] = inner;                                //@ search
      step[cards] = size[cards] - size[inner];            //@ search
      jump[cards] = step[cards] == step[inner] ? jump[inner] : inner;  //@ search
      go[26 * best + x] = cards++;
    }
    best = go[26 * best + x];                             //@ search

    long long here = 0;
    for (int v = best; v > 1; v = jump[v]) {              //@ series
      part[v] = ways[i + 1 - size[jump[v]] - step[v]];    //@ series
      if (jump[v] != link[v]) part[v] += part[link[v]];   //@ series
      here += part[v];                                    //@ series
    }
    if (i % 2 == 1) {                                     //@ place
      ways[i + 1] = here % M;                             //@ place
      total += ways[i + 1];                               //@ place
    }
  }
  return total % M;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts odd palindromes of the woven text', js: plain.replace('if (i % 2 === 1) {\n      ways[i + 1] = here % M;\n      total += ways[i + 1];\n    }', 'ways[i + 1] = here % M;\n    if (i % 2 === 1) total += ways[i + 1];') },
    { name: 'Takes only the shortest verse each time', js: TRY({ then: 'break;' }) },
    { name: 'Turns the second verse round', js: TRY({ same: '[...lines.slice(i, i + m)].reverse().join("") === lines.slice(n - i - m, n - i)' }) },
    { name: 'Always wants a verse in the middle', js: TRY({ last: '(n - 1) >> 1' }) },
    { name: 'Lets the two verses overlap', js: TRY({ most: 'n - 2 * i - 1', last: 'n' }) },
    { name: 'Takes the remainder only at the end', js: plain.replace('here % M', 'here') },
  ],
  mistakes: [
    { title: 'The second verse is not turned round', text: 'The verse “ab” has to come again as “ab”. Whoever walks from both ends and compares letter by letter asks for “ba” instead. That is the same only for a verse that reads the same from both sides.', wrong: 'Turns the second verse round', shows: { lines: 'yoyo' } },
    { title: 'The shortest verse is not the only one', text: 'To get as many verses as possible it is enough to take the shortest each time. Here all ways count, so a longer verse is another way, also if a shorter one fits first.', wrong: 'Takes only the shortest verse each time', shows: { lines: 'eeee' } },
    { title: 'Odd palindromes in the woven text', text: 'A woven palindrome of odd length takes one line more from the front than from the back. It is no verse at both ends. If the numbers at odd places stay 0, such palindromes add nothing.', wrong: 'Counts odd palindromes of the woven text', shows: { lines: 'eeee' } },
    { title: 'Verses that share a line', text: 'In “aaa” the piece “aa” stands at the front and at the end, but both need the line in the middle. Only borders of at most half the length can be two verses.', wrong: 'Lets the two verses overlap', shows: { lines: 'aaa' } },
  ],
  questions: [
    { q: 'Why does a verse at both ends become a palindrome?', a: 'Say the verse has m lines. In the woven text its line j from the front stands next to line m − 1 − j from the back copy, counted from 0. Read from the other side the same pairs come in the other order and turned round, and that is the same row of letters.' },
    { q: 'How can one find the largest number of verses instead?', a: 'Put a largest number in place of the sum, it can be handed on in the same way. But there is a shorter way: take the shortest verse that fits at both ends each time. It never spoils anything.' },
    { q: 'Why are there so few series?', a: 'If a palindrome has at least two thirds of the length of the next longer one, the text repeats itself there, and the one after it is shorter by the same step. So a new step can only come where the length drops by more than a third. After about 30 such drops nothing is left of 200,000 letters.' },
    { q: 'Would fingerprints help with the first way?', a: 'They tell quickly whether two verses are equal, but the number of pairs to ask for stays the same: about n² / 4 for a poem of n lines. The borders find the same verses without any chance of a mistake.' },
  ],
  related: ['same-pieces-from-both-ends', 'cut-into-the-fewest-palindromes', 'how-many-different-palindromes', 'all-borders-of-a-text'],
}
