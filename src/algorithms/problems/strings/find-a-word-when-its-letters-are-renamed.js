const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const ending = (xs) => (xs.length ? `The word can stand at ${xs.length === 1 ? 'place' : 'places'} ${listed(xs)}.` : 'The word can stand nowhere.')
const signs = (n) => (n === 1 ? '1 sign' : `${n} signs`)
const kept = (n) => (n === 0 ? 'none of them' : n === 1 ? 'only the last sign' : `the last ${n} signs`)
const backSaid = (n) => (n === 1 ? 'right in front' : `${n} places back`)

// How many steps back the last equal sign stands, 0 if there is none
function stepsBack(row) {
  const last = new Map()
  return row.map((sign, i) => { const steps = i - (last.get(sign) ?? i); last.set(sign, i); return steps })
}

export default {
  rank: 5015,
  title: 'Find a word when its letters are renamed',
  known: ['parameterized pattern matching'],
  also: ['isomorphic substrings', 'crack a substitution cipher with a known word', 'find copied code with renamed variables'],
  level: 'very hard',
  sections: ['advanced-strings', 'hashing'],
  parts: { strings: 'pattern-search', 'advanced-strings': 'rolling-hash' },
  tags: ['string matching', 'rolling hash', 'hash map'],
  topics: ['kmp', 'hash-tables'],
  about: 'In a secret message each letter has been replaced by a sign of its own. At which places can a word you guess be hidden?',

  task: [
    'In a secret message every letter has been replaced by a sign: equal letters by equal signs, different letters by different signs. `message` holds the signs as numbers. You guess that a certain word is in it, and `word` holds its letters as numbers too. The numbers say nothing about which sign belongs to which letter.',
    'Return all places at which the word can begin, in rising order and counted from 0. A place is possible if its letters can get signs so that exactly this piece of the message comes out. Judge every place by itself: at another place a letter may have another sign. If there is no such place, return an empty list.',
  ],
  call: {
    name: 'placesOfWord',
    takes: {
      message: { type: 'int[]', label: 'Signs of the message', min: 1, max: 100000, least: 1, upTo: 200000, most: 10 },
      word: { type: 'int[]', label: 'Letters of the word', min: 1, max: 100000, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { message: [1, 3, 2, 3, 2, 4, 2, 1, 3], word: [8, 5, 18, 5] }, out: [0, 3], why: 'The word is “here”, each letter as its number in the alphabet. At place 0 stand 1, 3, 2, 3 and at place 3 stand 3, 2, 4, 2. In both the second and the last sign are equal, and the others differ.' },
    { in: { message: [7, 7, 7], word: [1, 2] }, out: [], why: 'The word has two different letters, and they cannot both have become a 7.' },
    { in: { message: [2, 9, 9, 2, 2, 9], word: [15, 20, 20, 15] }, out: [0, 2], why: 'The word is “otto”. At place 0 the o is a 2 and the t a 9, at place 2 it is the other way round.' },
  ],
  limits: [
    { is: 'message: 1 to 200,000 signs', so: 'There are up to 200,000 pieces, and each one can have its own way to replace the letters.' },
    { is: 'word: 1 to 100,000 letters', so: 'Reading every piece from its first sign makes up to 10 billion steps.' },
    { is: 'Signs and letters: numbers from 1 to 100,000', so: 'There are far more than 26 different ones, so trying out who replaces whom is hopeless.' },
  ],
  hints: [
    'The signs themselves don’t matter, only where equal ones stand. How can you write that down, so that renaming changes nothing?',
    'Write for every sign how many steps back the last equal one stands, and 0 if there is none. Two rows with the same list can be turned into each other.',
    'In a piece of the message a copy in front of the piece must not count. So its steps have to become 0, and that depends on where the piece begins. Ask this again at every comparison, also after going back.',
  ],
  asks: {
    views: { message: { type: 'row', label: 'message' }, word: { type: 'row', label: 'word' } },
    *steps({ message, word }) {
      const draw = (say, start, tone = {}, low = {}) => ({ say, message: { cells: message, tone, span: start >= 0 ? { piece: [start, start + word.length - 1] } : {} }, word: { cells: word, shift: Math.max(0, start), tone: low } })
      yield draw('Nine signs of a secret message. You guess that “here” is in it: h is 8, e is 5, r is 18.', -1)
      yield draw('At place 0 it can be: 1 for h, 3 for e, 2 for r. The two e have the same sign.', 0, { good: range(0, 4) }, { pair: [1, 3] })
      yield draw('At place 1 it cannot: the 3 would stand for h and for r.', 1, { bad: [1, 3] }, { bad: [0, 2] })
      yield draw('At place 2 it cannot either: the two e would be a 3 and a 4.', 2, { bad: [3, 5] }, { bad: [1, 3] })
      yield draw('At place 3 it can: now 2 stands for e. That it was r at place 0 does not matter.', 3, { good: range(3, 7) }, { pair: [1, 3] })
      yield draw('Nowhere else. Return 0 and 3.', -1, { good: [0, 3] })
    },
  },
  hidden: [
    { name: 'One letter', in: { message: [5, 5, 3], word: [9] }, breaks: 'Asking for a copy that lies in front of the piece. One letter can be any sign, so every place works.', catches: ['Counts copies in front of the piece', 'Cuts the steps only once'] },
    { name: 'More word than message', in: { message: [4], word: [1, 2] }, breaks: 'Reading signs that do not exist. One sign cannot hide two letters.' },
    { name: 'Two letters, one sign', in: { message: [6, 7, 7], word: [1, 2] }, breaks: 'Looking only from letter to sign. At place 1 both letters would be a 7.', catches: ['Lets two letters share a sign'] },
    { name: 'One letter, two signs', in: { message: [7, 8, 8], word: [3, 3] }, breaks: 'Looking only from sign to letter. At place 0 the same letter would be a 7 and an 8.', catches: ['Lets a letter have two signs'] },
    { name: 'The copy stands in front', in: { message: [5, 6, 5], word: [1, 2] }, breaks: 'Comparing steps that leave the piece. At place 1 the 5 is new, although another one stands two steps back.', catches: ['Counts copies in front of the piece', 'Renames the whole message at once'] },
    { name: 'The cut comes with going back', in: { message: [5, 6, 5, 7], word: [1, 2, 3] }, breaks: 'Cutting the steps once per sign. With 5, 6 in front the last 5 has a copy, and after going back to 6 it has none.', catches: ['Cuts the steps only once'] },
    { name: 'Two places that overlap', in: { message: [4, 4, 4, 6], word: [2, 2] }, breaks: 'Beginning anew after a hit. The second 4 ends the first place and begins the next one.', catches: ['Begins anew after a hit'] },
    { name: 'Smallest and largest number', in: { message: [100000, 1, 100000, 100000, 1], word: [1, 100000, 1] }, breaks: 'A table for the last copies that ends one number too early. 100,000 is allowed in both rows.' },
    { name: 'Long message, short word', size: 200000, make: (r, n) => ({ message: r.ints(n, 1, 3), word: [1, 2, 1, 3, 1] }), breaks: 'Losing a place after a hit or a failure. With three signs there are about 5,000 places, and some hundred of them overlap.', catches: ['Lets two letters share a sign', 'Counts copies in front of the piece', 'Cuts the steps only once', 'Begins anew after a hit'] },
    { name: 'Largest size, one sign only', size: 200000, make: (r, n) => ({ message: Array(n).fill(7), word: Array(n >> 1).fill(3) }), want: ({ message, word }) => range(0, message.length - word.length + 1), breaks: 'Reading each piece from its first sign. All of them fit, so each is read to the end.', catches: ['maps-at-every-place'] },
    { name: 'Largest size, no sign comes twice', size: 200000, make: (r, n) => ({ message: range(0, n).map((i) => (i % (n >> 1)) + 1), word: range(0, n >> 1).map((i) => (n >> 1) - i) }), want: ({ message, word }) => range(0, message.length - word.length + 1), breaks: 'Counting the copy exactly 100,000 steps back. It always stands just in front of the piece, so every place works.', catches: ['maps-at-every-place', 'Counts copies in front of the piece'] },
    { name: 'Largest size, only the end is wrong', size: 200000, make: (r, n) => ({ message: range(0, n).map((i) => (i % 1000) + 1), word: [...range(0, (n >> 1) - 1).map((i) => (i % 1000) + 1), 5000] }), want: () => [], breaks: 'Reading each piece from its first sign. Each fails, but only at the last of 100,000 letters.', catches: ['maps-at-every-place'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Missing the one place where the word was taken from the message. Its letters have other numbers there.', catches: ['Counts copies in front of the piece'] },
  ],
  // A piece of the message with other names, or a word by chance
  random(r, n = r.int(1, 10)) {
    const big = n > 10, kinds = big ? 10 : r.int(1, 4), message = r.ints(n, 1, kinds), m = big ? n >> 1 : r.int(1, Math.min(n + 1, 5))
    const names = r.shuffle(range(1, 27)), from = r.int(0, Math.max(0, n - m))
    return { message, word: m <= n && (big || r.chance(0.7)) ? message.slice(from, from + m).map((sign) => names[sign]) : r.ints(m, 1, 3) }
  },
  worst: (n) => ({ message: Array(n).fill(7), word: Array(Math.max(1, n >> 1)).fill(3) }),

  approaches: [
    {
      id: 'maps-at-every-place',
      name: 'Two maps at every place',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'The message has n signs and the word m letters. Each of up to n places reads at most m signs. The two maps hold up to m pairs each and begin empty at every place.',
      idea: [
        'Lay the word on the message and read both together. Note for each letter which sign it has, and for each sign which letter it stands for.',
        'If a letter comes again with another sign, or a sign with another letter, the place is out. If the word comes to its end, the place is possible.',
      ],
      right: 'The first map makes sure that equal letters have equal signs, the second one that different letters have different signs. These are the two rules of the message, and nothing else is asked for.',
      use: 'When the word is short, or the letters repeat so early that most places fail after a few signs.',
      views: { message: { type: 'row', label: 'message' }, word: { type: 'row', label: 'word' }, names: { type: 'map', label: 'letter and its sign' } },
      *steps({ message, word }) {
        const m = word.length, found = []
        if (m > message.length) yield { at: 'end', say: `The word has ${m} letters and the message only ${signs(message.length)}. It fits nowhere.`, vars: {}, message: { cells: message }, word: { cells: word }, names: { pairs: [] } }
        for (let start = 0; start + m <= message.length; start++) {
          const signOf = new Map(), letterOf = new Map()
          let i = 0, clash = ''
          for (; i < m && !clash; i++) {
            const letter = word[i], sign = message[start + i], had = signOf.get(letter), stands = letterOf.get(sign)
            if (had !== undefined && had !== sign) clash = `${letter} has the sign ${had} already, so it cannot be ${sign}`
            else if (stands !== undefined && stands !== letter) clash = `${sign} stands for ${stands} already, so it cannot be ${letter}`
            else { signOf.set(letter, sign); letterOf.set(sign, letter) }
          }
          const last = i - 1, first = clash ? range(0, last).find((j) => word[j] === word[last] || message[start + j] === message[start + last]) : -1
          if (!clash) found.push(start)
          yield { at: ['piece', 'read', ...(clash ? ['clash'] : []), 'whole', ...(clash ? [] : ['found'])], say: clash ? `Place ${start}: ${clash}.` : `Place ${start}: every letter has one sign and every sign one letter. The word can stand here.`, vars: { start }, message: { cells: message, tone: clash ? { bad: [start + first, start + last] } : { good: range(start, start + m) }, span: { piece: [start, start + m - 1] } }, word: { cells: word, shift: start, tone: clash ? { bad: [first, last] } : {} }, names: { pairs: [...signOf] } }
        }
        if (m <= message.length) yield { at: 'end', say: `Every place is checked. ${ending(found)}`, vars: {}, message: { cells: message, tone: { good: found } }, word: { cells: word }, names: { pairs: [] } }
        return found
      },
      code: {
        python: `
def places_of_word(message, word):
    m, places = len(word), []
    for start in range(len(message) - m + 1):        #@ piece
        sign_of, letter_of, i = {}, {}, 0            #@ piece
        while i < m:                                 #@ read
            letter, sign = word[i], message[start + i]           #@ read
            one_sign = sign_of.setdefault(letter, sign) == sign  #@ read
            one_letter = letter_of.setdefault(sign, letter) == letter   #@ read
            if not one_sign or not one_letter:       #@ read
                break                                #@ clash
            i += 1                                   #@ read
        if i == m:                                   #@ whole
            places.append(start)                     #@ found
    return places                                    #@ end
`,
        js: `
function placesOfWord(message, word) {
  const m = word.length, places = [];
  for (let start = 0; start + m <= message.length; start++) {   //@ piece
    const signOf = new Map(), letterOf = new Map();  //@ piece
    let i = 0;                                       //@ piece
    while (i < m) {                                  //@ read
      const letter = word[i], sign = message[start + i];   //@ read
      if (!signOf.has(letter)) signOf.set(letter, sign);   //@ read
      if (!letterOf.has(sign)) letterOf.set(sign, letter);   //@ read
      if (signOf.get(letter) !== sign || letterOf.get(sign) !== letter) {   //@ read
        break;                                       //@ clash
      }
      i++;                                           //@ read
    }
    if (i === m) {                                   //@ whole
      places.push(start);                            //@ found
    }
  }
  return places;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] placesOfWord(int[] message, int[] word) {
    int m = word.length;
    List<Integer> places = new ArrayList<>();
    for (int start = 0; start + m <= message.length; start++) {   //@ piece
      Map<Integer, Integer> signOf = new HashMap<>(), letterOf = new HashMap<>();   //@ piece
      int i = 0;                                     //@ piece
      while (i < m) {                                //@ read
        int letter = word[i], sign = message[start + i];   //@ read
        signOf.putIfAbsent(letter, sign);            //@ read
        letterOf.putIfAbsent(sign, letter);          //@ read
        if (signOf.get(letter) != sign || letterOf.get(sign) != letter) {   //@ read
          break;                                     //@ clash
        }
        i++;                                         //@ read
      }
      if (i == m) {                                  //@ whole
        places.add(start);                           //@ found
      }
    }
    return places.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> placesOfWord(const vector<int>& message, const vector<int>& word) {
  int n = message.size(), m = word.size();
  vector<int> places;
  for (int start = 0; start + m <= n; start++) {     //@ piece
    unordered_map<int, int> signOf, letterOf;        //@ piece
    int i = 0;                                       //@ piece
    while (i < m) {                                  //@ read
      int letter = word[i], sign = message[start + i];   //@ read
      signOf.emplace(letter, sign);                  //@ read
      letterOf.emplace(sign, letter);                //@ read
      if (signOf[letter] != sign || letterOf[sign] != letter) {   //@ read
        break;                                       //@ clash
      }
      i++;                                           //@ read
    }
    if (i == m) {                                    //@ whole
      places.push_back(start);                       //@ found
    }
  }
  return places;                                     //@ end
}
`,
      },
    },
    {
      id: 'fingerprint-of-steps',
      name: 'A fingerprint of the steps back',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Every sign comes into the fingerprint once, is cut to 0 at most once and leaves as a 0. All that is done twice, with two different moduli. The steps, the next copies and the powers are kept in lists.',
      idea: [
        'Replace every sign by the number of steps back to the last equal one, or by 0 if there is none. Equal lists mean that one row can be turned into the other.',
        'Turn the list of a piece into one number, its fingerprint, by reading it as digits in a large base. When the piece moves on by one, the number changes at only a few places.',
        'A sign that leaves is the first of its piece, so it counts 0 and takes nothing with it. But its next copy loses its partner. Take the steps of that one out of the fingerprint, so that they become 0.',
      ],
      right: 'Inside a piece the list has a 0 where a sign is new and otherwise leads to its last copy. So it fixes completely which signs are equal, and two rows with the same list can be renamed into each other. The fingerprint always belongs to the cut list, because a copy is lost only when its partner leaves. Different lists can have the same fingerprint, but that two of them agree for both moduli by chance is as good as impossible. Who wants to be sure checks the places found with two maps.',
      use: 'When many words of the same length are searched in one message: the fingerprints of the message are needed only once.',
      views: { message: { type: 'row', label: 'message' }, steps: { type: 'row', label: 'steps back inside the piece', index: false }, word: { type: 'row', label: 'steps back in the word', index: false } },
      *steps({ message, word }) {
        const n = message.length, m = word.length, row = stepsBack(message), pattern = stepsBack(word), mod = 67108859, base = 1234567, found = []
        const print = (list) => list.reduce((h, x) => (h * base + x) % mod, 0), goal = print(pattern)
        const inside = (start, at) => range(0, n).map((i) => (i < start || i > at ? '' : row[i] <= i - start ? row[i] : 0))
        yield { at: ['steps', 'goal'], say: `Write for each letter how many steps back the last equal one stands, or 0: ${pattern.join(', ')}. One number, the fingerprint, stands for this list.`, vars: { goal }, message: { cells: message }, steps: { cells: inside(0, -1) }, word: { cells: pattern, tone: { now: range(0, m) } } }
        if (m > n) yield { at: ['enter', 'compare'], say: `The message has only ${signs(n)}, and the word has ${m} letters. No piece is long enough.`, vars: { goal }, message: { cells: message }, steps: { cells: inside(0, n - 1) }, word: { cells: pattern } }
        for (let at = m - 1; at < n; at++) {
          const start = at - m + 1, out = start - 1, now = inside(start, at), value = print(now.slice(start, at + 1)), same = value === goal
          const next = out >= 0 ? message.indexOf(message[out], out + 1) : -1, cut = next > 0 && next < at
          if (same) found.push(start)
          const came = out < 0 ? `The first ${signs(m)} give ${now.slice(0, m).join(', ')}.` : `${message[out]} leaves${cut ? `, and the next ${message[out]} has no copy any more: ${next - out} becomes 0` : ''}. ${message[at]} comes in with ${now[at]}.`
          yield { at: ['enter', ...(cut ? ['zero'] : []), 'compare', ...(same ? ['found'] : [])], say: `${came} ${same ? `The fingerprints are equal: place ${start}.` : 'Another fingerprint.'}`, vars: { at, value, goal }, message: { cells: message, tone: { [same ? 'good' : 'now']: same ? range(start, at + 1) : [at], ...(out >= 0 ? { gone: [out] } : {}), ...(cut && !same ? { pair: [next] } : {}) }, span: { piece: [start, at] } }, steps: { cells: now, tone: { ...(same ? { good: range(start, at + 1) } : { bad: range(start, at + 1).filter((i) => now[i] !== pattern[i - start]) }) } }, word: { cells: pattern, shift: start } }
        }
        yield { at: 'both', say: `The same walk with another base and modulus must agree. ${ending(found)}`, vars: { goal }, message: { cells: message, tone: { good: found } }, steps: { cells: inside(0, -1) }, word: { cells: pattern } }
        return found
      },
      code: {
        python: `
def steps_back(row):
    last, steps = {}, []
    for i, sign in enumerate(row):                   #@ steps
        steps.append(i - last.get(sign, i))          #@ steps
        last[sign] = i                               #@ steps
    return steps

def matches(row, pattern, mod, base):
    n, m = len(row), len(pattern)
    ahead, power, fits = [0] * n, [1] * m, [False] * n
    for i in range(n):
        if row[i] > 0:
            ahead[i - row[i]] = row[i]
    for i in range(1, m):
        power[i] = power[i - 1] * base % mod
    goal = value = 0
    for step in pattern:                             #@ goal
        goal = (goal * base + step) % mod            #@ goal
    for at in range(n):                              #@ enter
        out = at - m                                 #@ enter
        if out >= 0 and 0 < ahead[out] < m:          #@ enter
            value = (value - ahead[out] * power[m - 1 - ahead[out]]) % mod   #@ zero
        value = (value * base + (row[at] if row[at] < m else 0)) % mod       #@ enter
        if at >= m - 1 and value == goal:            #@ compare
            fits[at - m + 1] = True                  #@ found
    return fits

def places_of_word(message, word):
    row, pattern = steps_back(message), steps_back(word)
    first = matches(row, pattern, 67108859, 1234567)
    second = matches(row, pattern, 67108837, 7654321)
    return [i for i in range(len(row)) if first[i] and second[i]]   #@ both
`,
        js: `
function stepsBack(row) {
  const last = new Map();
  return row.map((sign, i) => {                      //@ steps
    const steps = i - (last.get(sign) ?? i);         //@ steps
    last.set(sign, i);                               //@ steps
    return steps;                                    //@ steps
  });
}

function matches(row, pattern, mod, base) {
  const n = row.length, m = pattern.length;
  const ahead = new Array(n).fill(0), power = [1], fits = new Array(n).fill(false);
  row.forEach((steps, i) => {
    if (steps > 0) ahead[i - steps] = steps;
  });
  for (let i = 1; i < m; i++) power.push(power[i - 1] * base % mod);
  let goal = 0, value = 0;
  for (const steps of pattern) goal = (goal * base + steps) % mod;   //@ goal
  for (let at = 0; at < n; at++) {                   //@ enter
    const out = at - m;                              //@ enter
    if (out >= 0 && ahead[out] > 0 && ahead[out] < m) {   //@ enter
      value = (value + (mod - ahead[out]) * power[m - 1 - ahead[out]]) % mod;   //@ zero
    }
    value = (value * base + (row[at] < m ? row[at] : 0)) % mod;   //@ enter
    if (at >= m - 1 && value === goal) {             //@ compare
      fits[at - m + 1] = true;                       //@ found
    }
  }
  return fits;
}

function placesOfWord(message, word) {
  const row = stepsBack(message), pattern = stepsBack(word);
  const first = matches(row, pattern, 67108859, 1234567);
  const second = matches(row, pattern, 67108837, 7654321);
  return [...row.keys()].filter((i) => first[i] && second[i]);   //@ both
}
`,
        java: `
import java.util.*;
import java.util.stream.*;

class Solution {
  static int[] stepsBack(int[] row) {
    int[] last = new int[100001], steps = new int[row.length];
    Arrays.fill(last, -1);
    for (int i = 0; i < row.length; i++) {           //@ steps
      steps[i] = last[row[i]] < 0 ? 0 : i - last[row[i]];   //@ steps
      last[row[i]] = i;                              //@ steps
    }
    return steps;
  }

  static boolean[] matches(int[] row, int[] pattern, long mod, long base) {
    int n = row.length, m = pattern.length;
    int[] ahead = new int[n];
    long[] power = new long[m];
    boolean[] fits = new boolean[n];
    for (int i = 0; i < n; i++) {
      if (row[i] > 0) ahead[i - row[i]] = row[i];
    }
    power[0] = 1;
    for (int i = 1; i < m; i++) power[i] = power[i - 1] * base % mod;
    long goal = 0, value = 0;
    for (int steps : pattern) goal = (goal * base + steps) % mod;   //@ goal
    for (int at = 0; at < n; at++) {                 //@ enter
      int out = at - m;                              //@ enter
      if (out >= 0 && ahead[out] > 0 && ahead[out] < m) {   //@ enter
        value = (value + (mod - ahead[out]) * power[m - 1 - ahead[out]]) % mod;   //@ zero
      }
      value = (value * base + (row[at] < m ? row[at] : 0)) % mod;   //@ enter
      if (at >= m - 1 && value == goal) {            //@ compare
        fits[at - m + 1] = true;                     //@ found
      }
    }
    return fits;
  }

  static int[] placesOfWord(int[] message, int[] word) {
    int[] row = stepsBack(message), pattern = stepsBack(word);
    boolean[] first = matches(row, pattern, 67108859, 1234567);
    boolean[] second = matches(row, pattern, 67108837, 7654321);
    return IntStream.range(0, row.length).filter(i -> first[i] && second[i]).toArray();   //@ both
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> stepsBack(const vector<int>& row) {
  vector<int> last(100001, -1), steps(row.size());
  for (int i = 0; i < (int)row.size(); i++) {        //@ steps
    steps[i] = last[row[i]] < 0 ? 0 : i - last[row[i]];   //@ steps
    last[row[i]] = i;                                //@ steps
  }
  return steps;
}

vector<bool> matches(const vector<int>& row, const vector<int>& pattern,
                     long long mod, long long base) {
  int n = row.size(), m = pattern.size();
  vector<int> ahead(n, 0);
  vector<long long> power(m, 1);
  vector<bool> fits(n, false);
  for (int i = 0; i < n; i++) {
    if (row[i] > 0) ahead[i - row[i]] = row[i];
  }
  for (int i = 1; i < m; i++) power[i] = power[i - 1] * base % mod;
  long long goal = 0, value = 0;
  for (int steps : pattern) goal = (goal * base + steps) % mod;   //@ goal
  for (int at = 0; at < n; at++) {                   //@ enter
    int out = at - m;                                //@ enter
    if (out >= 0 && ahead[out] > 0 && ahead[out] < m) {   //@ enter
      value = (value + (mod - ahead[out]) * power[m - 1 - ahead[out]]) % mod;   //@ zero
    }
    value = (value * base + (row[at] < m ? row[at] : 0)) % mod;   //@ enter
    if (at >= m - 1 && value == goal) {              //@ compare
      fits[at - m + 1] = true;                       //@ found
    }
  }
  return fits;
}

vector<int> placesOfWord(const vector<int>& message, const vector<int>& word) {
  vector<int> row = stepsBack(message), pattern = stepsBack(word), places;
  vector<bool> first = matches(row, pattern, 67108859, 1234567);
  vector<bool> second = matches(row, pattern, 67108837, 7654321);
  for (int i = 0; i < (int)row.size(); i++) {        //@ both
    if (first[i] && second[i]) places.push_back(i);  //@ both
  }
  return places;                                     //@ both
}
`,
      },
    },
    {
      id: 'search-with-cut-steps',
      name: 'Search the steps, and cut them each time',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'The steps and the table take one walk each. In the search the match grows by 1 per sign and can only shrink as often as it grew, so each sign costs a fixed amount of work on average. Kept are the steps and the table.',
      idea: [
        'Again write the steps back to the last equal sign. Then search the steps of the word in the steps of the message, with the search of Knuth, Morris and Pratt.',
        'The comparison needs one rule more. If k signs match so far, the piece began k signs ago. Steps larger than k lead out of it and count as 0.',
        'On a failure the table gives a smaller k. Then the piece begins later, and the same sign may have lost its copy. So cut its steps again before comparing it again.',
      ],
      right: 'With the cut, k matching signs mean exactly this: the last k signs of the message can be renamed into the first k letters. Such a match stays one when signs are taken away in front, as long as both sides are cut anew. So everything the table needs is true: a later place begins inside the match, its first part is a beginning of the word and an ending of what was read, and the table holds the longest of these. And no two letters can share a sign, because the second one would find a copy where the word has a 0.',
      use: 'Always when one word is searched. Nothing is left to chance, and the signs may even come one by one.',
      views: { message: { type: 'row', label: 'message' }, steps: { type: 'row', label: 'steps back inside the match', index: false }, word: { type: 'row', label: 'steps back in the word', index: false }, back: { type: 'row', label: 'signs to keep after a failure', index: false } },
      *steps({ message, word }) {
        const n = message.length, m = word.length, row = stepsBack(message), pattern = stepsBack(word), back = Array(m).fill(0), found = []
        const cut = (steps, k) => (steps <= k ? steps : 0), table = (upTo) => range(0, m).map((i) => (i < upTo ? back[i] : ''))
        const under = (cells, start) => ({ cells: cells.slice(0, Math.max(0, n - start)), shift: start })
        const plain = (upTo, tone = {}, low = {}) => ({ message: { cells: message }, steps: { cells: range(0, n).map(() => '') }, word: { cells: pattern, tone }, back: { cells: table(upTo), tone: low } })
        yield { at: 'steps', say: `Write for each letter how many steps back the last equal one stands, or 0 if it is new: ${pattern.join(', ')}.`, vars: {}, ...plain(1, { now: range(0, m) }) }
        let k = 0
        for (let at = 1; at < m; at++) {
          let fell = false
          while (cut(pattern[at], k) !== pattern[k]) { k = back[k - 1]; fell = true }
          back[at] = ++k
          yield { at: ['table', 'cut', ...(fell ? ['shorter'] : []), 'enter'], say: `If the word fails after ${at + 1} letters, ${k === 1 ? 'the last one alone can' : `the last ${k} can`} still be a beginning. Write down ${k}.`, vars: { k }, ...plain(at + 1, { now: range(at - k + 1, at + 1), pair: range(0, k).filter((i) => i < at - k + 1) }, { now: [at] }) }
        }
        k = 0
        for (let at = 0; at < n; at++) {
          const sign = message[at]
          const draw = (k, tone) => {
            const start = at - k, steps = cut(row[at], k), copy = steps ? [at - steps] : []
            return {
              message: { cells: message, tone: { [tone]: [at], pair: copy, kept: range(start, at).filter((i) => !copy.includes(i)) }, span: k ? { match: [start, at - 1] } : {} },
              steps: { cells: range(0, n).map((i) => (i < start || i > at ? '' : cut(row[i], i - start))), tone: k < m ? { [tone]: [at] } : {} },
              word: { ...under(pattern, start), tone: k < m ? { [tone]: [k], kept: range(0, k) } : { kept: range(0, m) } },
            }
          }
          while (k === m || cut(row[at], k) !== pattern[k]) {
            const old = k, full = k === m, steps = cut(row[at], k), wants = pattern[k]
            k = back[k - 1]
            const is = steps ? `${sign} has a copy ${backSaid(steps)}` : row[at] ? `The last ${sign} lies in front of the match, so ${sign} is new` : `${sign} is new`
            const say = full ? `The word is complete. For the next place keep ${kept(k)}, as the table says.` : `${is}, but the word wants ${wants ? `a copy ${backSaid(wants)}` : 'a new sign'}. Keep ${kept(k)}.`
            yield { at: ['next', ...(full ? [] : ['cut']), 'back'], say, vars: { at, k }, ...draw(old, full ? 'now' : 'bad'), back: { ...under(table(m), at - old), tone: { now: [old - 1].filter((i) => i < n - at + old) } } }
          }
          const steps = cut(row[at], k), lost = row[at] > k, before = draw(k, 'good'), start = at - k, hit = ++k === m
          if (hit) found.push(start)
          const say = `${steps ? `${sign} has a copy ${backSaid(steps)}, as in the word` : lost ? `The last ${sign} lies in front of the match, so its ${row[at]} becomes 0: new, as in the word` : `${sign} is new, as in the word`}. ${signs(k)} ${k === 1 ? 'matches' : 'match'}${hit ? `: place ${start}` : ''}.`
          yield { at: ['next', 'cut', 'grow', ...(hit ? ['found'] : [])], say, vars: { at, k }, ...before, back: under(table(m), start) }
        }
        yield { at: 'end', say: `The message is read. ${ending(found)}`, vars: {}, message: { cells: message, tone: { good: found } }, steps: { cells: range(0, n).map(() => '') }, word: { cells: pattern }, back: { cells: table(m) } }
        return found
      },
      code: {
        python: `
def steps_back(row):
    last, steps = {}, []
    for i, sign in enumerate(row):                   #@ steps
        steps.append(i - last.get(sign, i))          #@ steps
        last[sign] = i                               #@ steps
    return steps

def places_of_word(message, word):
    m, row, pattern = len(word), steps_back(message), steps_back(word)

    def fits(steps, k):
        inside = steps if steps <= k else 0          #@ cut
        return inside == pattern[k]                  #@ cut

    back, k = [0] * m, 0
    for at in range(1, m):                           #@ table
        while not fits(pattern[at], k):              #@ table
            k = back[k - 1]                          #@ shorter
        k += 1                                       #@ enter
        back[at] = k                                 #@ enter
    places, k = [], 0
    for at in range(len(row)):                       #@ next
        while k == m or not fits(row[at], k):        #@ next
            k = back[k - 1]                          #@ back
        k += 1                                       #@ grow
        if k == m:                                   #@ grow
            places.append(at - m + 1)                #@ found
    return places                                    #@ end
`,
        js: `
function stepsBack(row) {
  const last = new Map();
  return row.map((sign, i) => {                      //@ steps
    const steps = i - (last.get(sign) ?? i);         //@ steps
    last.set(sign, i);                               //@ steps
    return steps;                                    //@ steps
  });
}

function placesOfWord(message, word) {
  const m = word.length, row = stepsBack(message), pattern = stepsBack(word);
  const fits = (steps, k) => {
    const inside = steps <= k ? steps : 0;           //@ cut
    return inside === pattern[k];                    //@ cut
  };
  const back = new Array(m).fill(0), places = [];
  for (let at = 1, k = 0; at < m; at++) {            //@ table
    while (!fits(pattern[at], k)) {                  //@ table
      k = back[k - 1];                               //@ shorter
    }
    back[at] = ++k;                                  //@ enter
  }
  for (let at = 0, k = 0; at < row.length; at++) {   //@ next
    while (k === m || !fits(row[at], k)) {           //@ next
      k = back[k - 1];                               //@ back
    }
    k++;                                             //@ grow
    if (k === m) {                                   //@ grow
      places.push(at - m + 1);                       //@ found
    }
  }
  return places;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] stepsBack(int[] row) {
    int[] last = new int[100001], steps = new int[row.length];
    Arrays.fill(last, -1);
    for (int i = 0; i < row.length; i++) {           //@ steps
      steps[i] = last[row[i]] < 0 ? 0 : i - last[row[i]];   //@ steps
      last[row[i]] = i;                              //@ steps
    }
    return steps;
  }

  static boolean fits(int steps, int k, int[] pattern) {
    int inside = steps <= k ? steps : 0;             //@ cut
    return inside == pattern[k];                     //@ cut
  }

  static int[] placesOfWord(int[] message, int[] word) {
    int m = word.length;
    int[] row = stepsBack(message), pattern = stepsBack(word), back = new int[m];
    for (int at = 1, k = 0; at < m; at++) {          //@ table
      while (!fits(pattern[at], k, pattern)) {       //@ table
        k = back[k - 1];                             //@ shorter
      }
      back[at] = ++k;                                //@ enter
    }
    List<Integer> places = new ArrayList<>();
    for (int at = 0, k = 0; at < row.length; at++) {   //@ next
      while (k == m || !fits(row[at], k, pattern)) {   //@ next
        k = back[k - 1];                             //@ back
      }
      k++;                                           //@ grow
      if (k == m) {                                  //@ grow
        places.add(at - m + 1);                      //@ found
      }
    }
    return places.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> stepsBack(const vector<int>& row) {
  vector<int> last(100001, -1), steps(row.size());
  for (int i = 0; i < (int)row.size(); i++) {        //@ steps
    steps[i] = last[row[i]] < 0 ? 0 : i - last[row[i]];   //@ steps
    last[row[i]] = i;                                //@ steps
  }
  return steps;
}

bool fits(int steps, int k, const vector<int>& pattern) {
  int inside = steps <= k ? steps : 0;               //@ cut
  return inside == pattern[k];                       //@ cut
}

vector<int> placesOfWord(const vector<int>& message, const vector<int>& word) {
  int n = message.size(), m = word.size();
  vector<int> row = stepsBack(message), pattern = stepsBack(word), back(m, 0), places;
  for (int at = 1, k = 0; at < m; at++) {            //@ table
    while (!fits(pattern[at], k, pattern)) {         //@ table
      k = back[k - 1];                               //@ shorter
    }
    back[at] = ++k;                                  //@ enter
  }
  for (int at = 0, k = 0; at < n; at++) {            //@ next
    while (k == m || !fits(row[at], k, pattern)) {   //@ next
      k = back[k - 1];                               //@ back
    }
    k++;                                             //@ grow
    if (k == m) {                                    //@ grow
      places.push_back(at - m + 1);                  //@ found
    }
  }
  return places;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets two letters share a sign',
      js: `
function placesOfWord(message, word) {
  const places = [];
  for (let start = 0; start + word.length <= message.length; start++) {
    const signOf = new Map();
    const fits = word.every((letter, i) => {
      if (!signOf.has(letter)) signOf.set(letter, message[start + i]);
      return signOf.get(letter) === message[start + i];
    });
    if (fits) places.push(start);
  }
  return places;
}
`,
    },
    {
      name: 'Lets a letter have two signs',
      js: `
function placesOfWord(message, word) {
  const places = [];
  for (let start = 0; start + word.length <= message.length; start++) {
    const letterOf = new Map();
    const fits = word.every((letter, i) => {
      if (!letterOf.has(message[start + i])) letterOf.set(message[start + i], letter);
      return letterOf.get(message[start + i]) === letter;
    });
    if (fits) places.push(start);
  }
  return places;
}
`,
    },
    {
      name: 'Renames the whole message at once',
      js: `
function placesOfWord(message, word) {
  const rename = (row) => {
    const names = new Map();
    return row.map((sign) => {
      if (!names.has(sign)) names.set(sign, names.size);
      return names.get(sign);
    });
  };
  const row = rename(message), wanted = rename(word), places = [];
  for (let start = 0; start + word.length <= row.length; start++) {
    if (wanted.every((name, i) => row[start + i] === name)) places.push(start);
  }
  return places;
}
`,
    },
    {
      name: 'Counts copies in front of the piece',
      js: `
function placesOfWord(message, word) {
  const stepsBack = (row) => {
    const last = new Map();
    return row.map((sign, i) => {
      const steps = i - (last.get(sign) ?? i);
      last.set(sign, i);
      return steps;
    });
  };
  const m = word.length, row = stepsBack(message), pattern = stepsBack(word), back = [0], places = [];
  for (let at = 1, k = 0; at < m; at++) {
    while (k > 0 && pattern[at] !== pattern[k]) k = back[k - 1];
    if (pattern[at] === pattern[k]) k++;
    back[at] = k;
  }
  for (let at = 0, k = 0; at < row.length; at++) {
    while (k > 0 && (k === m || row[at] !== pattern[k])) k = back[k - 1];
    if (row[at] === pattern[k]) k++;
    if (k === m) places.push(at - m + 1);
  }
  return places;
}
`,
    },
    {
      name: 'Cuts the steps only once',
      js: `
function placesOfWord(message, word) {
  const stepsBack = (row) => {
    const last = new Map();
    return row.map((sign, i) => {
      const steps = i - (last.get(sign) ?? i);
      last.set(sign, i);
      return steps;
    });
  };
  const m = word.length, row = stepsBack(message), pattern = stepsBack(word), back = [0], places = [];
  for (let at = 1, k = 0; at < m; at++) {
    const inside = pattern[at] <= k ? pattern[at] : 0;
    while (k > 0 && inside !== pattern[k]) k = back[k - 1];
    if (inside === pattern[k]) k++;
    back[at] = k;
  }
  for (let at = 0, k = 0; at < row.length; at++) {
    const inside = row[at] <= k ? row[at] : 0;
    while (k > 0 && (k === m || inside !== pattern[k])) k = back[k - 1];
    if (inside === pattern[k]) k++;
    if (k === m) places.push(at - m + 1);
  }
  return places;
}
`,
    },
    {
      name: 'Begins anew after a hit',
      js: `
function placesOfWord(message, word) {
  const stepsBack = (row) => {
    const last = new Map();
    return row.map((sign, i) => {
      const steps = i - (last.get(sign) ?? i);
      last.set(sign, i);
      return steps;
    });
  };
  const m = word.length, row = stepsBack(message), pattern = stepsBack(word), back = [0], places = [];
  const fits = (steps, k) => (steps <= k ? steps : 0) === pattern[k];
  for (let at = 1, k = 0; at < m; at++) {
    while (!fits(pattern[at], k)) k = back[k - 1];
    back[at] = ++k;
  }
  for (let at = 0, k = 0; at < row.length; at++) {
    while (!fits(row[at], k)) k = back[k - 1];
    if (++k === m) {
      places.push(at - m + 1);
      k = 0;
    }
  }
  return places;
}
`,
    },
  ],
  mistakes: [
    { title: 'Checking only one direction', text: 'A map from letter to sign finds a letter with two signs. It does not find two letters with the same sign, as in 7, 7 for a word with two different letters. Keep the second map as well, or compare the steps back, which see both.', wrong: 'Lets two letters share a sign', shows: { message: [6, 7, 7], word: [1, 2] } },
    { title: 'Counting a copy outside the piece', text: 'In 5, 6, 5 the last 5 has a copy two steps back. For the piece 6, 5 this copy does not exist, and the 5 is new. Steps that are larger than the part matched so far count as 0.', wrong: 'Counts copies in front of the piece', shows: { message: [5, 6, 5], word: [1, 2] } },
    { title: 'Cutting too early', text: 'After a failure the match gets shorter and begins later. The sign is the same, but its copy may now lie in front. So the cut belongs into the comparison and not in front of the loop.', wrong: 'Cuts the steps only once', shows: { message: [5, 6, 5, 7], word: [1, 2, 3] } },
    { title: 'One new name for the whole message', text: 'Numbering the signs in the order in which they first come gives the right list only for the place where the numbering begins. Every other piece would need a numbering of its own.', wrong: 'Renames the whole message at once', shows: { message: [5, 6, 5], word: [1, 2] } },
  ],
  questions: [
    { q: 'Why are the steps back better than numbering the letters?', a: 'When the piece moves on, a numbering changes everywhere, because the first sign gives its number to the next. Of the steps back only one changes: the next copy of the sign that left becomes 0.' },
    { q: 'Why does one list of steps check both directions?', a: 'Equal letters have a step that leads to the last copy, so the signs there must be equal. A letter that is new has a 0, and a sign that stands for another letter already would have a step there. So both rules are in the one list.' },
    { q: 'Where is this needed outside of secret messages?', a: 'When programs are searched for copied parts. Who copies code often gives the variables other names. Written as steps back to the last use, the copy looks like the original again.' },
    { q: 'What changes if some signs are not secret, such as spaces?', a: 'Then these signs must be equal themselves. Write them into the list as negative numbers, which are never cut and match only the same sign. All other signs keep their steps back.' },
  ],
  related: ['find-a-word-in-a-text', 'find-a-row-with-the-same-ups-and-downs', 'longest-border-of-every-beginning', 'group-words-with-the-same-letters'],
}
