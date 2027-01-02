const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const mirrored = (piece) => [...piece].reverse().join('')
const quote = (piece) => `“${piece}”`
const houses = (k) => (k === 1 ? '1 house' : `${k} houses`)

export default {
  rank: 6006,
  title: 'How far the palindrome around a place reaches',
  also: ['expand around the center', 'longest palindrome with a given middle', 'odd and even palindromes'],
  level: 'easy',
  sections: ['strings', 'two-pointers'],
  parts: { 'advanced-strings': 'first-tools', strings: 'palindromes', 'two-pointers': 'two-walkers' },
  tags: ['two pointers'],
  topics: ['arrays'],
  about: 'Two friends start at one spot of a street and walk away from each other while the houses on both sides have equal colours.',

  task: [
    'The houses of a street stand in a row, and `street` holds one letter for the colour of each. Two friends start at the same spot and walk in opposite directions, equally fast. They go on as long as both see a house of the same colour at the same time.',
    'If `between` is false, they start in front of the house with the number `house`, counted from 0. Both see this house first, so it always fits. If `between` is true, they start at the gap between this house and the next one.',
    'Return how many houses lie in the stretch that looks the same in both directions from the start. It is 0 if the two houses at the gap already differ.',
  ],
  call: {
    name: 'mirrorStretch',
    takes: {
      street: { type: 'string', label: 'Colours of the houses', least: 1, upTo: 400000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      house: { type: 'int', label: 'House at the start', min: 0, max: 399999, most: 9 },
      between: { type: 'bool', label: 'Start at the gap behind it' },
    },
    gives: 'int',
    valid({ street, house, between }) {
      if (house >= street.length) return 'There is no house with this number.'
      return between && house + 1 === street.length ? 'Behind the last house there is no gap.' : undefined
    },
  },
  examples: [
    { in: { street: 'brggrby', house: 2, between: true }, out: 6, why: 'On both sides of the gap comes g, then r, then b. On the left the street is over now, so 6 houses lie in the stretch “brggrb”.' },
    { in: { street: 'wywyr', house: 2, between: false }, out: 3, why: 'Both friends see house 2, then a y on each side. Then w stands against r. The stretch is “ywy”.' },
    { in: { street: 'rgb', house: 0, between: true }, out: 0, why: 'At the gap r stands against g.' },
  ],
  limits: [
    { is: '1 to 400,000 houses', so: 'Checking each longer stretch from its beginning again can take billions of steps.' },
    { is: 'house from 0 to 399,999, and it is there', so: 'With a gap, the next house is there as well.' },
  ],
  hints: [
    'The start splits the street into two sides. Which two houses are seen first if there is a house in the middle, and which two at a gap?',
    'Use two numbers, one for each friend. One goes down by 1, the other up by 1. When do they have to stop? There are three reasons.',
    'At the end both stand one house too far. How many houses lie between them?',
  ],
  asks: {
    views: { street: { type: 'row', label: 'street' } },
    *steps({ street }) {
      const draw = (say, tone, span = {}) => ({ say, street: { cells: street, tone, span } })
      yield draw('Seven houses. The friends start at the gap between house 2 and house 3, counted from 0.', {}, { start: [2, 3] })
      yield draw('Both see a g first. That fits.', { now: [2, 3] })
      yield draw('Then both see an r, and then both see a b.', { good: [1, 2, 3, 4], now: [0, 5] })
      yield draw('On the left the street is over. The y on the right has no partner.', { good: range(0, 6), bad: [6] })
      yield draw('The stretch has 6 houses. That is the answer.', { good: range(0, 6) }, { stretch: [0, 5] })
    },
  },
  hidden: [
    { name: 'One house', in: { street: 'k', house: 0, between: false }, breaks: 'Going on behind the end of the street. One house is a stretch of its own.', catches: ['Counts the house in the middle twice', 'Returns the steps and not the houses'] },
    { name: 'The whole street', in: { street: 'pqrsrqp', house: 3, between: false }, breaks: 'Stopping before the first and the last house. Both friends reach the end at the same time, and all 7 houses fit.', catches: ['Leaves out the first and the last house'] },
    { name: 'A gap in the middle of the street', in: { street: 'mnnmm', house: 1, between: true }, breaks: 'Starting at a house although there is a gap, or at the gap on the other side.', catches: ['Takes the gap for a house', 'Takes the gap before the house'] },
    { name: 'The last gap', in: { street: 'gwgrr', house: 3, between: true }, breaks: 'Looking at a house behind the last one. The two r fit, and then the street is over on the right.', catches: ['Takes the gap for a house', 'Returns the steps and not the houses'] },
    { name: 'At the front', in: { street: 'aabaa', house: 0, between: false }, breaks: 'Looking at a house before the first one. On the left there is none, so only house 0 counts.', catches: ['Counts the house in the middle twice', 'Returns the steps and not the houses'] },
    { name: 'Equal colours behind a difference', in: { street: 'xyabcayx', house: 3, between: true }, breaks: 'Going on although two houses differ. Behind b and c more pairs are equal, but the friends have stopped.' },
    { name: '300 houses, two colours', size: 300, make: (r, n) => { const half = r.word(Math.max(1, (n >> 1) - 2), 'ab'); return { street: `a${half}${mirrored(half)}b`, house: half.length, between: true } }, breaks: 'Every slip at the gap. All houses but the first and the last lie in the stretch.', catches: ['Takes the gap for a house', 'Takes the gap before the house', 'Returns the steps and not the houses'] },
    { name: 'Largest size, one colour', size: 400000, make: (r, n) => ({ street: 'e'.repeat(n), house: Math.max(0, (n >> 1) - 1), between: n > 1 }), want: ({ street }) => (street.length > 1 ? 2 * (street.length >> 1) : 1), breaks: 'Checking each longer stretch from its beginning. Here 200,000 stretches fit, up to the whole street.', catches: ['every-stretch-anew', 'Leaves out the first and the last house', 'Takes the gap for a house'] },
    { name: 'Largest size, the same from both ends', size: 400000, make: (r, n) => { const half = r.word(Math.max(1, (n - 1) >> 1), 'abcdefgh'); return { street: `${half}z${mirrored(half)}`, house: half.length, between: false } }, want: ({ street }) => street.length, breaks: 'Counting the house in the middle twice. The stretch has an odd number of houses, 399,999.', catches: ['every-stretch-anew', 'Counts the house in the middle twice', 'Leaves out the first and the last house'] },
    { name: 'Largest size, start at the last house', size: 400000, make: (r, n) => ({ street: 'e'.repeat(n), house: n - 1, between: false }), breaks: 'Going over the end. All houses are equal, and still the stretch has only one house.', catches: ['Counts the house in the middle twice', 'Returns the steps and not the houses'] },
    { name: 'Largest size, colours by chance', size: 400000, make: (r, n) => ({ street: r.word(n, 'ab'), house: r.int(0, Math.max(0, n - 2)), between: n > 1 && r.chance(0.5) }), breaks: 'Not stopping at the first difference. By chance the friends do not get far.' },
  ],
  random: (r, n = r.int(1, 10)) => {
    const half = r.word(n >> 1, 'ab'), street = r.chance(0.6) ? `${half}${n % 2 ? r.pick(['a', 'b', 'c']) : ''}${mirrored(half)}` : r.word(n, 'ab')
    const house = r.chance(0.6) ? Math.max(0, n % 2 ? n >> 1 : (n >> 1) - 1) : r.int(0, n - 1)
    return { street, house, between: house + 1 < n && (n % 2 ? r.chance(0.3) : r.chance(0.8)) }
  },
  worst: (n) => ({ street: 'e'.repeat(n), house: n >> 1, between: false }),

  approaches: [
    {
      id: 'every-stretch-anew',
      name: 'Turn round each longer stretch',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are up to n / 2 stretches, and each one is copied, turned round and compared in full. In a street of one colour that is 2 + 4 + 6 and so on, 40 billion letters for 400,000 houses.',
      idea: [
        'A stretch looks the same in both directions if it is equal to itself written backwards.',
        'Begin with the smallest stretch around the start: one house, or the two at the gap. As long as it fits, write down its length and take one house more on each side.',
        'Stop when a stretch does not fit or would go over an end of the street.',
      ],
      right: 'If a stretch reads the same from both ends, all smaller ones with the same middle do so too: they only lose a pair of equal houses. So the first one that does not fit ends the search, and the one before it is the longest.',
      use: 'To check the quick way with short streets. It compares the same houses again and again.',
      views: { street: { type: 'row', label: 'street' } },
      *steps({ street, house, between }) {
        const n = street.length
        let left = house, right = between ? house + 1 : house, longest = 0
        yield { at: 'begin', say: between ? `The smallest stretch around the gap has 2 houses, ${left} and ${right} (counted from 0).` : `The smallest stretch is house ${house} alone (counted from 0).`, vars: { longest }, street: { cells: street, span: { stretch: [left, right] } } }
        while (left >= 0 && right < n) {
          const piece = street.slice(left, right + 1), turned = mirrored(piece), fits = piece === turned
          if (fits) longest = piece.length
          yield { at: ['turn', fits ? 'grow' : 'differ'], say: piece.length === 1 ? `${quote(piece)} is the same from both sides. That is 1 house.` : fits ? `${quote(piece)} backwards is the same. That makes ${houses(longest)}.` : `${quote(piece)} backwards is ${quote(turned)}. That does not fit.`, vars: { longest }, street: { cells: street, span: { stretch: [left, right] }, tone: fits ? { good: range(left, right + 1) } : { bad: [left, right], good: range(left + 1, right) } } }
          if (!fits) break
          left--
          right++
        }
        const out = left < 0 || right >= n
        yield { at: 'end', say: `${out ? 'A longer stretch would go over the end of the street. ' : ''}The longest one has ${houses(longest)}.`, vars: { longest }, street: { cells: street, span: longest ? { stretch: [left + 1, right - 1] } : {}, tone: { good: range(left + 1, right) } } }
        return longest
      },
      code: {
        python: `
def mirror_stretch(street, house, between):
    left, longest = house, 0                              #@ begin
    right = house + 1 if between else house               #@ begin
    while left >= 0 and right < len(street):
        piece = street[left:right + 1]                    #@ turn
        if piece != piece[::-1]:                          #@ turn
            break                                         #@ differ
        longest = len(piece)                              #@ grow
        left, right = left - 1, right + 1                 #@ grow
    return longest                                        #@ end
`,
        js: `
function mirrorStretch(street, house, between) {
  let left = house, right = between ? house + 1 : house;  //@ begin
  let longest = 0;                                        //@ begin
  while (left >= 0 && right < street.length) {
    const piece = street.slice(left, right + 1);          //@ turn
    if (piece !== [...piece].reverse().join('')) break;   //@ turn differ
    longest = piece.length;                               //@ grow
    left--;                                               //@ grow
    right++;                                              //@ grow
  }
  return longest;                                         //@ end
}
`,
        java: `
class Solution {
  static int mirrorStretch(String street, int house, boolean between) {
    int left = house, right = between ? house + 1 : house;  //@ begin
    int longest = 0;                                      //@ begin
    while (left >= 0 && right < street.length()) {
      String piece = street.substring(left, right + 1);   //@ turn
      String turned = new StringBuilder(piece).reverse().toString();  //@ turn
      if (!piece.equals(turned)) break;                   //@ turn differ
      longest = piece.length();                           //@ grow
      left--;                                             //@ grow
      right++;                                            //@ grow
    }
    return longest;                                       //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int mirrorStretch(const string& street, int house, bool between) {
  const int n = street.size();
  int left = house, right = between ? house + 1 : house;  //@ begin
  int longest = 0;                                        //@ begin
  while (left >= 0 && right < n) {
    string piece = street.substr(left, right - left + 1);  //@ turn
    string turned(piece.rbegin(), piece.rend());          //@ turn
    if (piece != turned) break;                           //@ turn differ
    longest = piece.size();                               //@ grow
    left--;                                               //@ grow
    right++;                                              //@ grow
  }
  return longest;                                         //@ end
}
`,
      },
    },
    {
      id: 'walk-in-both-directions',
      name: 'Walk in both directions',
      time: 'O(n)', space: 'O(1)',
      cost: 'With every step both friends see one new house each, and no house is looked at twice. So it takes at most n / 2 steps, and two numbers are all there is to remember.',
      idea: [
        'Let `left` and `right` be the houses the two friends see next. With a house in the middle both begin there. With a gap, `right` begins one house further.',
        'As long as both are still in the street and the colours are equal, go one house on with each.',
        'When they stop, both stand on the first house that does not belong to the stretch. Between them lie `right − left − 1` houses.',
      ],
      right: 'After each step the houses between the two friends look the same from both ends, because every pair that was added is equal. They stop at the first pair that differs or has no partner. Each longer stretch with this middle would contain that pair, so none can fit.',
      use: 'Always when the middle is known. Done for all 2n − 1 middles it finds the longest palindrome of a text in n² steps.',
      views: { street: { type: 'row', label: 'street' } },
      *steps({ street, house, between }) {
        const n = street.length
        let left = house, right = between ? house + 1 : house
        const at = () => ({ left: left >= 0 ? left : null, right: right < n ? right : null })
        yield { at: 'begin', say: between ? `There is a gap in the middle. The friends see house ${left} and house ${right} first (counted from 0).` : `There is a house in the middle. Both friends see house ${house} first (counted from 0).`, vars: { left, right }, street: { cells: street, at: at() } }
        while (left >= 0 && right < n && street[left] === street[right]) {
          const a = left, b = right
          left--
          right++
          yield { at: 'walk', say: a === b ? `Both see the same house, so ${street[a]} fits. Each goes one house on.` : `${street[a]} on the left, ${street[b]} on the right: equal. Each goes one house on.`, vars: { left, right }, street: { cells: street, at: at(), tone: { good: range(a + 1, b), now: [...new Set([a, b])] } } }
        }
        const inside = left >= 0 && right < n
        yield { at: 'stop', say: inside ? `${street[left]} on the left, ${street[right]} on the right: they differ. The friends stop.` : `${left < 0 && right >= n ? 'The street is over on both sides' : left < 0 ? 'On the left the street is over' : 'On the right the street is over'}. The friends stop.`, vars: { left, right }, street: { cells: street, at: at(), tone: { good: range(left + 1, right), bad: inside ? [left, right] : [] } } }
        yield { at: 'end', say: `Between them lie ${right} − ${left < 0 ? `(−1)` : left} − 1 = ${houses(right - left - 1)}.`, vars: { left, right }, street: { cells: street, at: at(), tone: { good: range(left + 1, right) } } }
        return right - left - 1
      },
      code: {
        python: `
def mirror_stretch(street, house, between):
    left = house                                          #@ begin
    right = house + 1 if between else house               #@ begin
    while left >= 0 and right < len(street) and street[left] == street[right]:  #@ walk stop
        left -= 1                                         #@ walk
        right += 1                                        #@ walk
    return right - left - 1                               #@ end
`,
        js: `
function mirrorStretch(street, house, between) {
  let left = house;                                       //@ begin
  let right = between ? house + 1 : house;                //@ begin
  while (left >= 0 && right < street.length && street[left] === street[right]) {  //@ walk stop
    left--;                                               //@ walk
    right++;                                              //@ walk
  }
  return right - left - 1;                                //@ end
}
`,
        java: `
class Solution {
  static int mirrorStretch(String street, int house, boolean between) {
    int n = street.length(), left = house;                //@ begin
    int right = between ? house + 1 : house;              //@ begin
    while (left >= 0 && right < n && street.charAt(left) == street.charAt(right)) {  //@ walk stop
      left--;                                             //@ walk
      right++;                                            //@ walk
    }
    return right - left - 1;                              //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int mirrorStretch(const string& street, int house, bool between) {
  const int n = street.size();                            //@ begin
  int left = house, right = between ? house + 1 : house;  //@ begin
  while (left >= 0 && right < n && street[left] == street[right]) {  //@ walk stop
    left--;                                               //@ walk
    right++;                                              //@ walk
  }
  return right - left - 1;                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the gap for a house',
      js: `
function mirrorStretch(street, house) {
  let left = house, right = house;
  while (left >= 0 && right < street.length && street[left] === street[right]) {
    left--;
    right++;
  }
  return right - left - 1;
}
`,
    },
    {
      name: 'Leaves out the first and the last house',
      js: `
function mirrorStretch(street, house, between) {
  let left = house, right = between ? house + 1 : house;
  if (street[left] !== street[right]) return 0;
  while (left > 1 && right < street.length - 2 && street[left - 1] === street[right + 1]) {
    left--;
    right++;
  }
  return right - left + 1;
}
`,
    },
    {
      name: 'Returns the steps and not the houses',
      js: `
function mirrorStretch(street, house, between) {
  const other = between ? house + 1 : house;
  let steps = between ? 0 : 1;
  while (house - steps >= 0 && other + steps < street.length && street[house - steps] === street[other + steps]) steps++;
  return between ? steps : steps - 1;
}
`,
    },
    {
      name: 'Takes the gap before the house',
      js: `
function mirrorStretch(street, house, between) {
  let left = between ? house - 1 : house, right = house;
  while (left >= 0 && right < street.length && street[left] === street[right]) {
    left--;
    right++;
  }
  return right - left - 1;
}
`,
    },
    {
      name: 'Counts the house in the middle twice',
      js: `
function mirrorStretch(street, house, between) {
  let left = house, right = between ? house + 1 : house, seen = 0;
  while (left >= 0 && right < street.length && street[left] === street[right]) {
    seen += 2;
    left--;
    right++;
  }
  return seen;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only odd lengths', text: 'With a house in the middle the stretch has 1, 3, 5 … houses. With a gap it has 0, 2, 4 and so on. Who always begins at a house never finds “noon” around its gap. Only the start differs, the walk is the same.', wrong: 'Takes the gap for a house', shows: { street: 'mnnmm', house: 1, between: true } },
    { title: 'The ends of the street', text: 'House 0 and the last house may belong to the stretch. The walk ends when a friend is outside, at −1 or n, not when one has reached the last house.', wrong: 'Leaves out the first and the last house', shows: { street: 'pqrsrqp', house: 3, between: false } },
    { title: 'The house in the middle', text: 'Adding 2 for each step counts the middle house twice, because both friends see the same one first. Working out the length from the two ends avoids this.', wrong: 'Counts the house in the middle twice', shows: { street: 'aabaa', house: 0, between: false } },
    { title: 'One side instead of both', text: 'The steps of one friend are only about half of the houses. Asked for is the length of the whole stretch.', wrong: 'Returns the steps and not the houses', shows: { street: 'gwgrr', house: 3, between: true } },
  ],
  questions: [
    { q: 'Why right − left − 1?', a: 'Both friends stand one house outside the stretch. From left to right there are right − left + 1 houses with both of these, and without them two fewer.' },
    { q: 'How many middles does a text have?', a: 'With n letters there are n letters and n − 1 gaps, so 2n − 1 middles. Trying all of them finds the longest palindrome, but with equal letters that takes n² steps.' },
    { q: 'Is there a quicker way for all middles?', a: 'Yes. Inside a large palindrome the left half tells what to expect in the right half, so most of the walking can be skipped. This way is named after Manacher and takes n steps for all middles together.' },
  ],
  related: ['is-a-sentence-a-palindrome', 'longest-palindrome-inside-a-text', 'pairs-of-palindromes-that-overlap'],
}
