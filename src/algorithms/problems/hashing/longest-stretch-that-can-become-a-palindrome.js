const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const wagonsOf = (n) => (n === 1 ? '1 wagon' : `${n} wagons`)
const ABC = 'abcdefghijklmnopqrstuvwxyz'
const kindsOf = (wagons) => [...new Set(wagons)]
// The colours that are there an odd number of times after 0, 1, 2 … wagons, as one number with a bit for each colour
const oddsOf = (wagons) => [...wagons].reduce((all, c) => [...all, all.at(-1) ^ (1 << ABC.indexOf(c))], [0])
const namesOf = (odd) => [...ABC].filter((_, i) => odd & (1 << i))
const few = (odd) => (odd & (odd - 1)) === 0
// The table under the wagons: a 1 for an odd number, a 0 for an even one
const table = (wagons, odds, known, tone = {}) => ({ top: odds.map((_, i) => i), left: kindsOf(wagons), rows: kindsOf(wagons).map((c) => odds.map((odd, i) => (i < known ? (odd >> ABC.indexOf(c)) & 1 : ''))), tone })
const column = (wagons, i) => kindsOf(wagons).map((_, row) => [row, i])

export default {
  rank: 2008,
  title: 'Longest stretch that can become a palindrome',
  also: ['longest substring that can be rearranged into a palindrome', 'longest substring with at most one odd count', 'palindrome permutation of a substring'],
  level: 'hard',
  sections: ['bits', 'strings'],
  parts: { hashing: 'longest-runs', bits: 'bitmasks', strings: 'palindromes' },
  tags: ['bitmask', 'prefix sums', 'hash map', 'bit tricks'],
  topics: ['hash-tables'],
  about: 'Wagons in 26 colours stand on a track. Find the longest section that can be shunted into a train with two equal ends.',

  task: [
    'Wagons stand on a track, one behind the other. The text `wagons` holds the colour of each as a small letter.',
    'You may uncouple one section of neighbouring wagons and shunt them into any order you like. The new train has to look the same from both ends, so the first wagon has the colour of the last one, the second that of the last but one, and so on.',
    'Return how many wagons the longest section has from which such a train can be made. A single wagon always looks the same from both ends.',
  ],
  call: {
    name: 'longestSection',
    takes: { wagons: { type: 'string', label: 'Colours of the wagons', least: 1, upTo: 150000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { wagons: 'rgbrrgyr' }, out: 5, why: 'The section gbrrg holds two g, two r and one b. Shunted into grbrg it looks the same from both ends. Every longer section has two or more colours without a partner.' },
    { in: { wagons: 'byby' }, out: 4, why: 'All four wagons, as byyb. On the track they do not look the same from both ends yet, but they may be shunted.' },
    { in: { wagons: 'rgb' }, out: 1, why: 'Three different colours. Only one wagon by itself works.' },
  ],
  limits: [
    { is: '1 to 150,000 wagons', so: 'There are 11 billion sections. Even one small step for each is too much.' },
    { is: '26 colours, a to z', met: ({ wagons }) => new Set(wagons).size === 26, so: 'One bit for each colour fits into a number, and 27 looks per wagon are fine.' },
  ],
  hints: [
    'When can wagons be shunted into such a train at all? Each needs a partner of its colour on the other side, and only the middle can do without.',
    'So it matters only whether the number of each colour is even or odd. Write that down for the wagons from the beginning up to every place. What does it say about the section between two places?',
    'A section works when the patterns in front of it and behind it are equal or differ in a single colour. For each place these are 27 patterns to look for. Where did each of them come first?',
  ],
  asks: {
    views: { wagons: { type: 'row', label: 'wagons' }, train: { type: 'row', label: 'shunted', index: false } },
    *steps({ wagons }) {
      const cells = [...wagons], draw = (say, train, tone = {}, span = {}, shape = {}) => ({ say, wagons: { cells, tone, span }, train: { cells: [...train], tone: shape } })
      yield draw('Eight wagons on a track: red, green, blue and yellow.', '')
      yield draw('Take out these five and shunt them. Now the train looks the same from both ends.', 'grbrg', { good: range(1, 6) }, { section: [1, 5] }, { pair: [0, 1, 3, 4], good: [2] })
      yield draw('With the next wagon there is one b and one y. Both would have to stand in the middle.', 'grbyrg', { bad: [2, 6] }, { section: [1, 6] }, { bad: [2, 3] })
      yield draw('The two r at the ends cannot be added to the five. The wagons of a section have to be neighbours.', '', { bad: [0, 7] }, { section: [1, 5] })
      yield draw('No longer section works, so the answer is 5.', 'grbrg', { good: range(1, 6) }, { section: [1, 5] })
    },
  },
  hidden: [
    { name: 'One wagon', in: { wagons: 'k' }, breaks: 'Asking that every colour comes an even number of times. One wagon may stand in the middle alone.', catches: ['Allows no wagon in the middle'] },
    { name: 'Two and two', in: { wagons: 'ppqq' }, breaks: 'Looking only for sections that look the same already. Shunted into pqqp all four work.', catches: ['Only takes sections that look the same already'] },
    { name: 'All of them', in: { wagons: 'mnopmnop' }, breaks: 'Forgetting the place in front of the first wagon. Without it the best is 7.', catches: ['Forgets the empty beginning'] },
    { name: 'Equal wagons far apart', in: { wagons: 'xabcx' }, breaks: 'Picking wagons with a partner from anywhere. x, a and x would work, but b and c stand in between.', catches: ['Picks the wagons from anywhere'] },
    { name: 'First worse, then better', in: { wagons: 'stuts' }, breaks: 'Ending a section at the first misfit. stu has three colours without a partner, and two wagons later all is well.', catches: ['Ends a section at the first misfit'] },
    { name: 'The same pattern again and again', in: { wagons: 'hhhhhh' }, breaks: 'Writing down the last place of a pattern. Then no section is longer than 2.', catches: ['Keeps the last place instead of the first'] },
    { name: 'There and back again', in: { wagons: 'vwwvvw' }, breaks: 'Keeping the newest place of a pattern. Only v is odd after 1, 3 and 5 wagons, and the place 1 gives the longest section.', catches: ['Keeps the last place instead of the first'] },
    { name: 'The last letter in the middle', in: { wagons: 'dezde' }, breaks: 'Leaving out one of the 26 colours in the looks with one difference. Here the single wagon is a z.' },
    { name: 'Largest size, by chance', size: 150000, make: 'random', breaks: 'Going on from every wagon to the end of the track. Those are 11 billion steps.', catches: ['every-start'] },
    { name: 'Largest size, nothing fits', size: 150000, make: (r, n) => { const seen = new Set([0]), out = []; let odd = 0; while (out.length < n) { const c = r.int(0, 25), next = odd ^ (1 << c); let near = seen.has(next); for (let i = 0; i < 26 && !near; i++) if (i !== c) near = seen.has(next ^ (1 << i)); if (near) continue; out.push(ABC[c]); odd = next; seen.add(odd) } return { wagons: out.join('') } }, want: () => 1, breaks: 'Trying the longest sections first and hoping for an early hit. Here only single wagons work.', catches: ['every-start', 'longest-first', 'Allows no wagon in the middle'] },
    { name: 'Largest size, the whole track', size: 150000, make: (r, n) => { const half = r.list(n >> 1, () => r.int(0, 25)).map((i) => ABC[i]); return { wagons: [...half, ...(n & 1 ? ['q'] : []), ...r.shuffle(half)].join('') } }, want: ({ wagons }) => wagons.length, breaks: 'Forgetting the place in front of the first wagon. The second half brings a partner for each wagon of the first.', catches: ['every-start'] },
    { name: 'Largest size, one colour', size: 150000, make: (r, n) => ({ wagons: 'e'.repeat(n) }), want: ({ wagons }) => wagons.length, breaks: 'Going back through all earlier places of a pattern. There are only two patterns, each in 75,000 places.', catches: ['every-start'] },
  ],
  random: (r, n = 0) => ({ wagons: r.word(n || r.int(1, 8), n ? ABC.slice(0, 24) : r.pick(['ab', 'abc', 'abcd', 'abcde'])) }),
  worst: (n) => ({ wagons: range(0, n).map((i) => ABC[(i * i + 5 * i) % 26]).join('') }),

  approaches: [
    {
      id: 'every-start',
      name: 'Go on from every wagon and flip bits',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n · (n + 1) / 2 sections costs one flip and one check. That is fine for some thousand wagons, but 150,000 wagons make 11 billion sections.',
      idea: [
        'In the new train every wagon has a partner of its colour, except perhaps the one in the middle. So a section works exactly when at most one colour is there an odd number of times.',
        'Keep one bit for each colour, 1 for odd and 0 for even. A new wagon flips the bit of its colour. Begin at each wagon once, go on to the end, and check after each step whether at most one bit is set.',
      ],
      right: 'With at most one odd colour the wagons can be dealt out in pairs to both ends, and the one that is left goes into the middle. With two odd colours two wagons would need the middle. Every section is checked once, so the longest is among them.',
      use: 'For short tracks, and to see that the rule about odd numbers is right.',
      views: { wagons: { type: 'row', label: 'wagons' }, odd: { type: 'set', label: 'odd colours in the best section from here' } },
      *steps({ wagons }) {
        const cells = [...wagons], n = wagons.length, odds = oddsOf(wagons)
        let best = 0
        yield { at: 'begin', say: 'A section works when at most one colour is odd. Begin at each wagon once. The places count from 0.', vars: { best }, wagons: { cells }, odd: { cells: [] } }
        for (const left of range(0, n)) {
          const right = range(left, n).filter((i) => few(odds[left] ^ odds[i + 1])).at(-1), size = right - left + 1, better = size > best, names = namesOf(odds[left] ^ odds[right + 1])
          best = Math.max(best, size)
          yield { at: ['start', 'flip', ...(better ? ['best'] : [])], say: `From place ${left} the longest one is ${wagons.slice(left, right + 1)}, ${wagonsOf(size)} with ${names.length ? `only ${names[0]} odd` : 'nothing odd'}. ${better ? 'The best so far' : `The best stays ${best}`}.`, vars: { left, best }, wagons: { cells, tone: { gone: range(0, left), good: range(left, right + 1) }, span: { section: [left, right] } }, odd: { cells: names, tone: { now: names } } }
        }
        yield { at: 'end', say: `All beginnings were tried. The longest section has ${wagonsOf(best)}.`, vars: { best }, wagons: { cells }, odd: { cells: [] } }
        return best
      },
      code: {
        python: `
def longest_section(wagons):
    bits = [1 << (ord(c) - 97) for c in wagons]    #@ begin
    best = 0                                       #@ begin
    for left in range(len(bits)):
        odd = 0                                    #@ start
        for right in range(left, len(bits)):       #@ flip
            odd ^= bits[right]                     #@ flip
            if odd & (odd - 1) == 0 and right - left + 1 > best:
                best = right - left + 1            #@ best
    return best                                    #@ end
`,
        js: `
function longestSection(wagons) {
  const bits = Int32Array.from(wagons, (c) => 1 << (c.charCodeAt(0) - 97));        //@ begin
  let best = 0;                                    //@ begin
  for (let left = 0; left < bits.length; left++) {
    let odd = 0;                                   //@ start
    for (let right = left; right < bits.length; right++) { //@ flip
      odd ^= bits[right];                          //@ flip
      if ((odd & (odd - 1)) === 0 && right - left + 1 > best) {
        best = right - left + 1;                   //@ best
      }
    }
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int longestSection(String wagons) {
    int n = wagons.length(), best = 0;             //@ begin
    int[] bits = new int[n];                       //@ begin
    for (int i = 0; i < n; i++) bits[i] = 1 << (wagons.charAt(i) - 'a');       //@ begin
    for (int left = 0; left < n; left++) {
      int odd = 0;                                 //@ start
      for (int right = left; right < n; right++) { //@ flip
        odd ^= bits[right];                        //@ flip
        if ((odd & (odd - 1)) == 0 && right - left + 1 > best) {
          best = right - left + 1;                 //@ best
        }
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int longestSection(const string& wagons) {
  int n = wagons.size(), best = 0;                 //@ begin
  vector<int> bits;                                //@ begin
  for (char c : wagons) bits.push_back(1 << (c - 'a'));    //@ begin
  for (int left = 0; left < n; left++) {
    int odd = 0;                                   //@ start
    for (int right = left; right < n; right++) {   //@ flip
      odd ^= bits[right];                          //@ flip
      if ((odd & (odd - 1)) == 0 && right - left + 1 > best) {
        best = right - left + 1;                   //@ best
      }
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'longest-first',
      name: 'Try the longest sections first',
      time: 'O(n · d)', space: 'O(n)',
      growth: false,
      cost: 'With d sizes tried, each takes at most n checks. By chance a long section works soon, after about 1,000 sizes for 24 colours. But if only single wagons work, d is n, and that is 11 billion checks.',
      idea: [
        'Write down the pattern of odd colours after 0, 1, 2 and more wagons. The pattern of any section is then the XOR of the two at its ends: what is odd on one side only changed in between.',
        'So each section takes a single check. Push a section of full length along, then one that is one shorter, and so on. The first that works is the answer.',
      ],
      right: 'The XOR of two beginnings has a 1 exactly for the colours that come an odd number of times between them. The sizes are tried from large to small and each size completely, so nothing longer than the first hit can work.',
      use: 'When the answer is known to be long. Nothing but a list is needed, and it stops as soon as it has found one.',
      views: { wagons: { type: 'row', label: 'wagons' }, odds: { type: 'grid', label: '1 if the colour is odd after 0, 1, 2 … wagons' } },
      *steps({ wagons }) {
        const cells = [...wagons], n = wagons.length, odds = oddsOf(wagons)
        yield { at: 'begin', say: 'Write down after each wagon which colours are odd. Column 0 stands for no wagon yet.', vars: { n }, wagons: { cells }, odds: table(wagons, odds, n + 1) }
        for (let size = n; size > 0; size--) {
          const lefts = range(0, n - size + 1), left = lefts.find((i) => few(odds[i] ^ odds[i + size])), hit = left !== undefined, differ = namesOf(odds[left ?? 0] ^ odds[(left ?? 0) + size])
          yield {
            at: ['size', 'check', ...(hit ? ['end'] : [])], vars: { size },
            say: hit ? `Size ${size}: the columns ${left} and ${left + size} ${differ.length ? `differ only in ${differ[0]}` : 'are equal'}. So ${wagons.slice(left, left + size)} works, and nothing longer did.` : `Size ${size}: ${lefts.length === 1 ? `columns 0 and ${size} differ in ${join(differ)}` : `${lefts.length} pairs of columns, each differs in two colours or more`}. That does not work.`,
            wagons: { cells, tone: { [hit ? 'good' : 'bad']: range(left ?? 0, (left ?? 0) + size) }, span: { section: [left ?? 0, (left ?? 0) + size - 1] } },
            odds: table(wagons, odds, n + 1, { [hit ? 'good' : 'bad']: [...column(wagons, left ?? 0), ...column(wagons, (left ?? 0) + size)] }),
          }
          if (hit) return size
        }
        return 0
      },
      code: {
        python: `
def longest_section(wagons):
    n, odds = len(wagons), [0]                     #@ begin
    for c in wagons:
        odds.append(odds[-1] ^ (1 << (ord(c) - 97)))       #@ begin
    for size in range(n, 0, -1):                   #@ size
        for left in range(n - size + 1):           #@ check
            differ = odds[left] ^ odds[left + size]        #@ check
            if differ & (differ - 1) == 0:         #@ check
                return size                        #@ end
`,
        js: `
function longestSection(wagons) {
  const n = wagons.length, odds = new Int32Array(n + 1);   //@ begin
  for (let i = 0; i < n; i++) {
    odds[i + 1] = odds[i] ^ (1 << (wagons.charCodeAt(i) - 97));    //@ begin
  }
  for (let size = n; size > 0; size--) {           //@ size
    for (let left = 0; left + size <= n; left++) { //@ check
      const differ = odds[left] ^ odds[left + size];       //@ check
      if ((differ & (differ - 1)) === 0) return size;      //@ check end
    }
  }
}
`,
        java: `
class Solution {
  static int longestSection(String wagons) {
    int n = wagons.length();                       //@ begin
    int[] odds = new int[n + 1];                   //@ begin
    for (int i = 0; i < n; i++) {
      odds[i + 1] = odds[i] ^ (1 << (wagons.charAt(i) - 'a'));     //@ begin
    }
    for (int size = n; size > 0; size--) {         //@ size
      for (int left = 0; left + size <= n; left++) {       //@ check
        int differ = odds[left] ^ odds[left + size];       //@ check
        if ((differ & (differ - 1)) == 0) return size;     //@ check end
      }
    }
    return 0;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int longestSection(const string& wagons) {
  int n = wagons.size();                           //@ begin
  vector<int> odds(n + 1);                         //@ begin
  for (int i = 0; i < n; i++) odds[i + 1] = odds[i] ^ (1 << (wagons[i] - 'a'));    //@ begin
  for (int size = n; size > 0; size--) {           //@ size
    for (int left = 0; left + size <= n; left++) { //@ check
      int differ = odds[left] ^ odds[left + size]; //@ check
      if ((differ & (differ - 1)) == 0) return size;       //@ check end
    }
  }
  return 0;
}
`,
      },
    },
    {
      id: 'first-places',
      name: 'Look up 27 patterns for each place',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each wagon one flip, one look for the same pattern and 26 looks with one colour changed. For 150,000 wagons that is 4 million looks, however the wagons stand.',
      idea: [
        'Carry the pattern of odd colours along. A section that ends here works if the pattern in front of it is the same as now, or differs in one colour.',
        'You do not have to go back for that. There are only 27 patterns that fit: the one you have, and it with each of the 26 bits flipped.',
        'For a long section the front should be as early as possible. So write into a map for each pattern where it came **first**, and never change that.',
      ],
      right: 'The patterns at both ends differ exactly in the colours that are odd in between. At most one may be odd, so the 27 looks name every possible front, and the first place of each gives the longest section. The empty beginning counts as a front too.',
      use: 'The best way here. It fits every question in which only odd or even matters and a small difference is allowed.',
      views: { wagons: { type: 'row', label: 'wagons' }, odds: { type: 'grid', label: '1 if the colour is odd after 0, 1, 2 … wagons' } },
      *steps({ wagons }) {
        const cells = [...wagons], n = wagons.length, odds = oddsOf(wagons), first = new Map([[0, 0]])
        let best = 0
        yield { at: 'begin', say: 'Before the first wagon every colour is even. Note this pattern for 0 wagons.', vars: { best }, wagons: { cells }, odds: table(wagons, odds, 1, { now: column(wagons, 0) }) }
        for (const i of range(1, n + 1)) {
          const odd = odds[i], known = first.has(odd)
          if (!known) first.set(odd, i)
          const from = Math.min(...[odd, ...range(0, 26).map((c) => odd ^ (1 << c))].filter((x) => first.has(x)).map((x) => first.get(x))), differ = namesOf(odd ^ odds[from]), better = i - from > best, row = kindsOf(wagons).indexOf(differ[0])
          best = Math.max(best, i - from)
          yield {
            at: ['flip', known ? 'same' : 'note', 'one'], vars: { best },
            say: `${wagons[i - 1]} turns ${odd & (1 << ABC.indexOf(wagons[i - 1])) ? 'odd' : 'even'}. The earliest fitting column is ${from}, ${differ.length ? `only ${differ[0]} differs` : 'it is the same'}: ${wagonsOf(i - from)}${better ? '' : `, the best stays ${best}`}.`,
            wagons: { cells, tone: { good: range(from, i) }, span: { section: [from, i - 1] } },
            odds: table(wagons, odds, i + 1, { good: [...column(wagons, from), ...column(wagons, i)].filter(([r]) => !differ.length || r !== row), ...(differ.length && { now: [[row, from], [row, i]] }) }),
          }
        }
        yield { at: 'end', say: `The track is at its end. The longest section has ${wagonsOf(best)}.`, vars: { best }, wagons: { cells }, odds: table(wagons, odds, n + 1) }
        return best
      },
      code: {
        python: `
def longest_section(wagons):
    first = {0: 0}                                 #@ begin
    odd = best = 0                                 #@ begin
    for i, c in enumerate(wagons, 1):
        odd ^= 1 << (ord(c) - 97)                  #@ flip
        if odd in first:
            best = max(best, i - first[odd])       #@ same
        else:
            first[odd] = i                         #@ note
        for colour in range(26):                   #@ one
            place = first.get(odd ^ (1 << colour), i)              #@ one
            if i - place > best:                   #@ one
                best = i - place
    return best                                    #@ end
`,
        js: `
function longestSection(wagons) {
  const first = new Map([[0, 0]]);                 //@ begin
  let odd = 0, best = 0;                           //@ begin
  for (let i = 1; i <= wagons.length; i++) {
    odd ^= 1 << (wagons.charCodeAt(i - 1) - 97);   //@ flip
    if (first.has(odd)) best = Math.max(best, i - first.get(odd));         //@ same
    else first.set(odd, i);                        //@ note
    for (let colour = 0; colour < 26; colour++) {  //@ one
      const place = first.get(odd ^ (1 << colour));        //@ one
      if (place !== undefined && i - place > best) best = i - place;       //@ one
    }
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestSection(String wagons) {
    Map<Integer, Integer> first = new HashMap<>(); //@ begin
    first.put(0, 0);                               //@ begin
    int odd = 0, best = 0;                         //@ begin
    for (int i = 1; i <= wagons.length(); i++) {
      odd ^= 1 << (wagons.charAt(i - 1) - 'a');    //@ flip
      if (first.containsKey(odd)) best = Math.max(best, i - first.get(odd));   //@ same
      else first.put(odd, i);                      //@ note
      for (int colour = 0; colour < 26; colour++) {        //@ one
        Integer place = first.get(odd ^ (1 << colour));    //@ one
        if (place != null) best = Math.max(best, i - place);       //@ one
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
using namespace std;

int longestSection(const string& wagons) {
  unordered_map<int, int> first = {{0, 0}};        //@ begin
  int odd = 0, best = 0;                           //@ begin
  for (int i = 1; i <= (int)wagons.size(); i++) {
    odd ^= 1 << (wagons[i - 1] - 'a');             //@ flip
    if (first.count(odd)) best = max(best, i - first[odd]);        //@ same
    else first[odd] = i;                           //@ note
    for (int colour = 0; colour < 26; colour++) {  //@ one
      auto found = first.find(odd ^ (1 << colour));        //@ one
      if (found != first.end()) best = max(best, i - found->second);       //@ one
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only takes sections that look the same already',
      js: `
function longestSection(wagons) {
  let best = 0;
  for (let middle = 0; middle < wagons.length; middle++) {
    for (const even of [0, 1]) {
      let left = middle, right = middle + even;
      while (left >= 0 && right < wagons.length && wagons[left] === wagons[right]) { left--; right++; }
      best = Math.max(best, right - left - 1);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Allows no wagon in the middle',
      js: `
function longestSection(wagons) {
  const first = new Map([[0, 0]]);
  let odd = 0, best = 0;
  for (let i = 1; i <= wagons.length; i++) {
    odd ^= 1 << (wagons.charCodeAt(i - 1) - 97);
    if (first.has(odd)) best = Math.max(best, i - first.get(odd));
    else first.set(odd, i);
  }
  return best;
}
`,
    },
    {
      name: 'Picks the wagons from anywhere',
      js: `
function longestSection(wagons) {
  const count = new Map();
  for (const c of wagons) count.set(c, (count.get(c) ?? 0) + 1);
  let pairs = 0;
  for (const many of count.values()) pairs += Math.floor(many / 2);
  return Math.min(wagons.length, 2 * pairs + 1);
}
`,
    },
    {
      name: 'Forgets the empty beginning',
      js: `
function longestSection(wagons) {
  const first = new Map();
  let odd = 0, best = 1;
  for (let i = 1; i <= wagons.length; i++) {
    odd ^= 1 << (wagons.charCodeAt(i - 1) - 97);
    if (!first.has(odd)) first.set(odd, i);
    best = Math.max(best, i - first.get(odd));
    for (let colour = 0; colour < 26; colour++) {
      const place = first.get(odd ^ (1 << colour));
      if (place !== undefined) best = Math.max(best, i - place);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the last place instead of the first',
      js: `
function longestSection(wagons) {
  const last = new Map([[0, 0]]);
  let odd = 0, best = 0;
  for (let i = 1; i <= wagons.length; i++) {
    odd ^= 1 << (wagons.charCodeAt(i - 1) - 97);
    if (last.has(odd)) best = Math.max(best, i - last.get(odd));
    for (let colour = 0; colour < 26; colour++) {
      const place = last.get(odd ^ (1 << colour));
      if (place !== undefined) best = Math.max(best, i - place);
    }
    last.set(odd, i);
  }
  return best;
}
`,
    },
    {
      name: 'Ends a section at the first misfit',
      js: `
function longestSection(wagons) {
  let best = 0;
  for (let left = 0; left < wagons.length; left++) {
    let odd = 0;
    for (let right = left; right < wagons.length; right++) {
      odd ^= 1 << (wagons.charCodeAt(right) - 97);
      if (odd & (odd - 1)) break;
      best = Math.max(best, right - left + 1);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for a section that is a palindrome already', text: 'The wagons may be shunted, so their order on the track plays no part. ppqq does not read the same from both ends, but pqqp can be made of it. Only how often each colour is there counts.', wrong: 'Only takes sections that look the same already', shows: { wagons: 'ppqq' } },
    { title: 'Forgetting the wagon in the middle', text: 'In a train with an odd number of wagons one stands in the middle and needs no partner. So the patterns at both ends may differ in one colour, and the look for the equal pattern alone is not enough.', wrong: 'Allows no wagon in the middle', shows: { wagons: 'aba' } },
    { title: 'Giving up too early', text: 'A section with three odd colours can still become a good one when their partners follow. The number of odd colours goes up and down, so no start may be dropped at the first misfit.', wrong: 'Ends a section at the first misfit', shows: { wagons: 'abcab' } },
    { title: 'Overwriting the first place', text: 'When a pattern comes back, the map must keep the older place. The newer one would only give shorter sections from then on.', wrong: 'Keeps the last place instead of the first', shows: { wagons: 'hhhhhh' } },
    { title: 'Leaving out the empty beginning', text: 'If the whole track works, the front of the section lies before the first wagon. That is the pattern 0 at place 0, and it has to be in the map before the walk begins.', wrong: 'Forgets the empty beginning', shows: { wagons: 'abab' } },
  ],
  questions: [
    { q: 'Why is a bit for each colour enough?', a: 'For a train with equal ends it does not matter whether there are two or twenty wagons of a colour, only whether one is left over when they are paired. That is one yes or no for each colour, and 26 of them fit into one number.' },
    { q: 'Why 27 looks and not one?', a: 'One look finds the fronts with the same pattern, that is sections in which every colour is even. The other 26 find the sections in which exactly one colour is odd, one look for each colour.' },
    { q: 'How do I get the train itself and not only its length?', a: 'Remember the front and the end of the best section. Then count its colours, put half of each colour on the left, the same in reverse on the right, and a wagon that is left over into the middle.' },
    { q: 'Could an array replace the map?', a: 'One with 2²⁶ places would need 256 MB. For ten colours it would be 1,024 places, and then the array is the faster choice.' },
  ],
  related: ['longest-palindrome-from-given-letters', 'count-stretches-with-given-xor', 'longest-palindrome-inside-a-text', 'longest-stretch-with-as-many-of-each-letter', 'longest-stretch-with-as-many-zeros-as-ones'],
}
