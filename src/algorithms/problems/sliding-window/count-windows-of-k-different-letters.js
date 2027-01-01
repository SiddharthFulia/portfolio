const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const ALL = 'abcdefghijklmnopqrstuvwxyz'
const beadsOf = (n) => `${n} ${n === 1 ? 'bead' : 'beads'}`
const piecesOf = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`

export default {
  rank: 4004,
  title: 'Count windows of k different letters',
  also: ['substrings of size k with distinct characters', 'count substrings of length k with no repeated characters'],
  level: 'easy',
  sections: ['strings', 'hashing'],
  parts: { 'sliding-window': 'counts-in-a-window', hashing: 'longest-runs' },
  tags: ['sliding window', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Count the places in a text where a piece of exactly k letters begins in which no letter occurs twice.',

  task: [
    'A long string of coloured beads is written down as the text `beads`, one small letter for each colour. For a bracelet you cut out exactly `k` beads that hang side by side, and no colour may be in it twice.',
    'Return at how many places you could cut out such a piece. Two places count twice, even when the pieces look the same. If the string has fewer than `k` beads, the answer is 0.',
  ],
  call: {
    name: 'countPieces',
    takes: {
      beads: { type: 'string', label: 'Colours of the beads', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 12 },
      k: { type: 'int', label: 'Beads in a bracelet k', min: 1, max: 26, most: 26 },
    },
    gives: 'int',
  },
  examples: [
    { in: { beads: 'carpetrap', k: 5 }, out: 4, why: '“carpe”, “arpet”, “petra” and “etrap” have five different letters. “rpetr” has two r. What begins further right is shorter than five.' },
    { in: { beads: 'tomtom', k: 3 }, out: 4, why: '“tom”, “omt”, “mto” and “tom” once more. The last one looks like the first, but it hangs at another place.' },
    { in: { beads: 'pearl', k: 7 }, out: 0, why: 'Five beads are not enough for a bracelet of seven.' },
  ],
  limits: [
    { is: '1 to 200,000 beads', so: 'One walk along the string is enough, whatever k is.' },
    { is: 'k from 1 to 26', so: 'There are only 26 letters, so a longer piece always has one of them twice.' },
  ],
  hints: [
    'When the piece moves on by one bead, one colour comes in and one goes out. Which colours can have become double or single by that?',
    'Keep a count for each colour and one more number: how many colours are in the piece more than once. A piece is good when that number is 0.',
  ],
  asks: {
    views: { beads: { type: 'row', label: 'colours of the beads' } },
    *steps({ beads }) {
      const draw = (say, tone = {}, piece) => ({ say, beads: { cells: beads, tone, span: piece ? { piece } : {} } })
      yield draw('Nine beads, each letter is a colour. A bracelet has five beads that hang side by side.')
      yield draw('“carpe” is good, all five are different.', { good: [0, 1, 2, 3, 4] }, [0, 4])
      yield draw('“rpetr” is not: r is in it twice. That the two hang far apart does not help.', { bad: [2, 6] }, [2, 6])
      yield draw('“petra” is good again, because the first r is outside.', { good: [3, 4, 5, 6, 7], gone: [2] }, [3, 7])
      yield draw('“trap” has only four beads. That is no bracelet.', { bad: [5, 6, 7, 8] }, [5, 8])
      yield draw('With “arpet” and “etrap” there are four places. Return 4.', { pair: [0, 1, 3, 4] })
    },
  },
  hidden: [
    { name: 'One bead', in: { beads: 'x', k: 1 }, breaks: 'Code that compares neighbours and finds none. A single bead is a good piece.' },
    { name: 'Fewer beads than asked for', in: { beads: 'ab', k: 5 }, breaks: 'Taking what is left when the string ends. “ab” has no double, but it is no piece of five.', catches: ['Counts pieces that are too short'] },
    { name: 'The double leaves', in: { beads: 'aabc', k: 3 }, breaks: 'Noting a double when it comes and forgetting to cross it out when it goes. “abc” is good.', catches: ['Never forgets a double'] },
    { name: 'Equal beads far apart', in: { beads: 'abcadb', k: 4 }, breaks: 'Comparing each bead only with the next one. In “abca” the two a hang at the ends.', catches: ['Looks only at neighbours'] },
    { name: 'Good beads behind a double', in: { beads: 'abcadef', k: 4 }, breaks: 'Starting to count from 1 again at every double. Behind the first a, “bcad” is good already.', catches: ['Starts afresh at every double'] },
    { name: 'An old copy lies outside', in: { beads: 'cbbc', k: 3 }, breaks: 'Letting the left border jump back. At the last c the other c is long gone, and the border has to stay behind the first b.', catches: ['Lets the left border jump back'] },
    { name: 'Three times the same', in: { beads: 'cccb', k: 2 }, breaks: 'Raising the number of doubles at each further copy and lowering it only once. “cb” at the end is good.', catches: ['Counts a third copy as a new double'] },
    { name: 'The same piece again and again', in: { beads: 'xyxyxy', k: 2 }, breaks: 'Collecting the pieces in a set. There are only two different ones, but five places.', catches: ['Counts equal pieces once'] },
    { name: 'All different', in: { beads: 'planet', k: 3 }, breaks: 'Counting longer pieces as well. Only the four with exactly three beads are asked for.', catches: ['Counts longer pieces too'] },
    { name: 'The whole alphabet', in: { beads: ALL, k: 26 }, breaks: 'A list of counts without room for the last letter, or a loop that ends before the only place.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Any slip in the counts that shows only once in a while. All 26 colours come and go.', catches: ['Never forgets a double', 'Starts afresh at every double'] },
    { name: 'Largest size, the alphabet in turn', size: 200000, make: 'worst', want: ({ beads }) => beads.length - 25, breaks: 'Copying the rest of the string at every place. All 26 letters have to be read to know that a piece is good.', catches: ['Counts equal pieces once'] },
    { name: 'Largest size, one colour', size: 200000, make: (r, n) => ({ beads: 'q'.repeat(n), k: 2 }), want: () => 0, breaks: 'Counting doubles without end. Every piece has the same colour twice, so the answer is 0.', catches: ['Counts pieces that are too short'] },
  ],
  random: (r, n = r.int(1, 10)) => (n > 12 ? { beads: r.word(n, ALL), k: 8 } : { beads: r.word(n, r.pick(['abc', 'abcdef', 'abcdefghij'])), k: r.int(1, 5) }),
  worst: (n) => ({ beads: Array.from({ length: n }, (_, i) => ALL[i % 26]).join(''), k: 26 }),

  approaches: [
    {
      id: 'set-at-each-place',
      name: 'Put each piece into a set',
      time: 'O(n · k)', space: 'O(k)',
      growth: false,
      cost: 'Each of the n − k + 1 places reads up to k beads. Since k is at most 26, that is never more than about 5 million looks.',
      idea: 'Take every place from which `k` beads still fit. Put the beads one by one into an empty set of colours. If one is in there already, this place is out. If all `k` go in, count it.',
      right: 'A set refuses a colour exactly when it has it already, so all `k` beads get in only if they are different. Each place is looked at once, and those too near to the end are left out, because no whole piece fits there.',
      use: 'Good enough here, because k is small. For long pieces take one of the other two.',
      views: { beads: { type: 'row', label: 'colours of the beads' }, seen: { type: 'set', label: 'colours in this piece' } },
      *steps({ beads, k }) {
        const n = beads.length
        let pieces = 0
        yield { at: 'begin', say: n < k ? `${beadsOf(n)}, but ${k} are needed. There is no place to cut.` : `Pieces of ${beadsOf(k)} can begin at the places 0 to ${n - k}.`, vars: { k, pieces }, beads: { cells: beads }, seen: { cells: [] } }
        for (let start = 0; start + k <= n; start++) {
          const seen = new Set()
          let i = start
          while (i < start + k && !seen.has(beads[i])) { seen.add(beads[i]); i++ }
          const hit = seen.size === k
          if (hit) pieces++
          yield { at: ['read', ...(hit ? ['hit'] : [])], say: hit ? `“${beads.slice(start, start + k)}”: all ${k} go into the set. ${piecesOf(pieces)} so far.` : `“${beads.slice(start, start + k)}”: the set has ${beads[i]} already, so this place is out.`, vars: { k, start, pieces }, beads: { cells: beads, span: { piece: [start, start + k - 1] }, tone: hit ? { good: range(start, i) } : { kept: range(start, i).filter((j) => beads[j] !== beads[i]), bad: [beads.indexOf(beads[i], start), i] } }, seen: { cells: seen, tone: hit ? { good: [...seen] } : { bad: [beads[i]] } } }
        }
        yield { at: 'end', say: `${n < k ? 'So the answer is 0.' : `No place is left. ${piecesOf(pieces)} can be cut out.`}`, vars: { k, pieces }, beads: { cells: beads }, seen: { cells: [] } }
        return pieces
      },
      code: {
        python: `
def count_pieces(beads, k):
    pieces = 0                                   #@ begin
    for start in range(len(beads) - k + 1):
        seen = set(beads[start:start + k])       #@ read
        if len(seen) == k:                       #@ read
            pieces += 1                          #@ hit
    return pieces                                #@ end
`,
        js: `
function countPieces(beads, k) {
  let pieces = 0;                                    //@ begin
  for (let start = 0; start + k <= beads.length; start++) {
    const seen = new Set();                          //@ read
    let i = start;                                   //@ read
    while (i < start + k && !seen.has(beads[i])) {   //@ read
      seen.add(beads[i]);                            //@ read
      i++;                                           //@ read
    }
    if (i === start + k) pieces++;                   //@ hit
  }
  return pieces;                                     //@ end
}
`,
        java: `
class Solution {
  static int countPieces(String beads, int k) {
    int pieces = 0;                                  //@ begin
    for (int start = 0; start + k <= beads.length(); start++) {
      boolean[] seen = new boolean[128];             //@ read
      int i = start;                                 //@ read
      while (i < start + k && !seen[beads.charAt(i)]) {  //@ read
        seen[beads.charAt(i)] = true;                //@ read
        i++;                                         //@ read
      }
      if (i == start + k) pieces++;                  //@ hit
    }
    return pieces;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countPieces(const string& beads, int k) {
  int pieces = 0, n = beads.size();                  //@ begin
  for (int start = 0; start + k <= n; start++) {
    vector<bool> seen(128, false);                   //@ read
    int i = start;                                   //@ read
    while (i < start + k && !seen[beads[i]]) {       //@ read
      seen[beads[i]] = true;                         //@ read
      i++;                                           //@ read
    }
    if (i == start + k) pieces++;                    //@ hit
  }
  return pieces;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-the-doubles',
      name: 'Count how many colours are double',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each bead comes in once and goes out at most once, with a few steps each time. There are at most 26 counts.',
      idea: [
        'Slide a window of `k` beads along the string and keep a count for each colour in it. Asking all counts after every move would be slow, so keep one more number, `doubles`: how many colours are in the window more than once.',
        'It goes up when a count rises to 2, and down when a count falls back to 1. Whenever it is 0 and the window is full, all beads in it are different.',
      ],
      right: 'A colour becomes double only when its count goes from 1 to 2, and single again only when it goes from 2 to 1. Nothing else can change that, and both moments are noticed. So `doubles` is 0 exactly for the pieces without a repeat.',
      use: 'Also for rules such as “at most three colours may be double”, because the number tells more than yes or no.',
      views: { beads: { type: 'row', label: 'colours of the beads' }, count: { type: 'map', label: 'beads of each colour in the window' } },
      *steps({ beads, k }) {
        const count = new Map(), many = () => [...count].filter(([, c]) => c > 1).map(([b]) => b), inside = () => new Map([...count].filter(([, c]) => c))
        let doubles = 0, pieces = 0
        yield { at: 'begin', say: `The window is empty, no colour is double. It will hold ${beadsOf(k)}.`, vars: { k, doubles, pieces }, beads: { cells: beads }, count: { pairs: [] } }
        for (let i = 0; i < beads.length; i++) {
          const bead = beads[i], first = Math.max(0, i - k + 1), at = ['enter'], says = []
          count.set(bead, (count.get(bead) ?? 0) + 1)
          if (count.get(bead) === 2) { doubles++; at.push('double') }
          says.push(count.get(bead) > 1 ? `${bead} comes in and is there ${count.get(bead)} times now.` : `${bead} comes in.`)
          if (i >= k) {
            const out = beads[i - k], left = count.get(out) - 1
            count.set(out, left); at.push('leave')
            if (left === 1) { doubles--; at.push('single') }
            says.push(left === 1 ? `An ${out} goes out, the other ${out} is alone again.`.replace(/^An (?![aefhilmnorsx])/, 'A ') : `${out} goes out.`)
          }
          const full = i >= k - 1, hit = full && !doubles
          if (hit) { pieces++; at.push('hit') }
          says.push(!full ? `The window is not full yet.` : hit ? `No double, so count this piece: ${pieces}.` : `${many().join(', ')} ${doubles === 1 ? 'is' : 'are'} double, no piece.`)
          yield { at, say: says.join(' '), vars: { k, doubles, pieces }, beads: { cells: beads, span: { window: [first, i] }, tone: hit ? { good: range(first, i + 1), gone: range(0, first) } : { bad: range(first, i + 1).filter((j) => many().includes(beads[j])), now: many().includes(bead) ? [] : [i], gone: range(0, first) } }, count: { pairs: inside(), tone: { bad: many(), now: count.get(bead) === 1 ? [bead] : [] } } }
        }
        yield { at: 'end', say: `The window has reached the end. ${piecesOf(pieces)} had no double.`, vars: { k, pieces }, beads: { cells: beads }, count: { pairs: inside() } }
        return pieces
      },
      code: {
        python: `
def count_pieces(beads, k):
    count = {}                                   #@ begin
    doubles = pieces = 0                         #@ begin
    for i, bead in enumerate(beads):
        count[bead] = count.get(bead, 0) + 1     #@ enter
        if count[bead] == 2:
            doubles += 1                         #@ double
        if i >= k:
            out = beads[i - k]                   #@ leave
            count[out] -= 1                      #@ leave
            if count[out] == 1:
                doubles -= 1                     #@ single
        if i >= k - 1 and doubles == 0:
            pieces += 1                          #@ hit
    return pieces                                #@ end
`,
        js: `
function countPieces(beads, k) {
  const count = new Map();                           //@ begin
  let doubles = 0, pieces = 0;                       //@ begin
  for (let i = 0; i < beads.length; i++) {
    const c = (count.get(beads[i]) ?? 0) + 1;        //@ enter
    count.set(beads[i], c);                          //@ enter
    if (c === 2) doubles++;                          //@ double
    if (i >= k) {
      const out = beads[i - k], left = count.get(out) - 1;  //@ leave
      count.set(out, left);                          //@ leave
      if (left === 1) doubles--;                     //@ single
    }
    if (i >= k - 1 && doubles === 0) pieces++;       //@ hit
  }
  return pieces;                                     //@ end
}
`,
        java: `
class Solution {
  static int countPieces(String beads, int k) {
    int[] count = new int[128];                      //@ begin
    int doubles = 0, pieces = 0;                     //@ begin
    for (int i = 0; i < beads.length(); i++) {
      int c = ++count[beads.charAt(i)];              //@ enter
      if (c == 2) doubles++;                         //@ double
      if (i >= k) {
        int left = --count[beads.charAt(i - k)];     //@ leave
        if (left == 1) doubles--;                    //@ single
      }
      if (i >= k - 1 && doubles == 0) pieces++;      //@ hit
    }
    return pieces;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countPieces(const string& beads, int k) {
  vector<int> count(128, 0);                         //@ begin
  int doubles = 0, pieces = 0, n = beads.size();     //@ begin
  for (int i = 0; i < n; i++) {
    int c = ++count[beads[i]];                       //@ enter
    if (c == 2) doubles++;                           //@ double
    if (i >= k) {
      int left = --count[beads[i - k]];              //@ leave
      if (left == 1) doubles--;                      //@ single
    }
    if (i >= k - 1 && doubles == 0) pieces++;        //@ hit
  }
  return pieces;                                     //@ end
}
`,
      },
    },
    {
      id: 'how-far-back',
      name: 'Remember where each colour was last',
      time: 'O(n)', space: 'O(1)',
      cost: 'One lookup and one comparison for each bead. The list of last places has at most 26 entries.',
      idea: [
        'Stand on a bead and ask: how far can you go back before a colour comes twice? If that stretch has `k` beads or more, the piece of `k` beads that ends here is good. Nothing has to be read again.',
        'The stretch begins at `left`. When a colour comes that is in the stretch already, `left` jumps to the place behind its last bead.',
      ],
      right: 'From `left` to here all beads are different, and one bead further back would bring a repeat. The last `k` beads are part of that stretch when it is long enough, so they are different. When it is shorter, they contain the repeat. Each piece ends at one bead, so it is counted once.',
      use: 'The shortest code of the three, and it answers the question for every k at once: count how many stretches have at least k beads.',
      views: { beads: { type: 'row', label: 'colours of the beads' }, last: { type: 'map', label: 'last place of each colour' } },
      *steps({ beads, k }) {
        const last = new Map()
        let left = 0, pieces = 0
        yield { at: 'begin', say: 'No colour has been seen. The stretch without a double begins at place 0.', vars: { k, left, pieces }, beads: { cells: beads }, last: { pairs: [] } }
        for (let i = 0; i < beads.length; i++) {
          const bead = beads[i], before = last.get(bead) ?? -1, jump = before >= left
          if (jump) left = before + 1
          last.set(bead, i)
          const size = i - left + 1, hit = size >= k
          if (hit) pieces++
          yield { at: ['look', ...(jump ? ['jump'] : []), 'note', ...(hit ? ['hit'] : [])], say: `${jump ? `${bead} hung at place ${before} already, so the stretch begins behind it.` : before >= 0 ? `The ${bead} at place ${before} is outside, no matter.` : `${bead} is new.`} ${beadsOf(size)} without a double${hit ? `: ${size > k ? `the last ${k} are` : 'that is'} piece number ${pieces}.` : `, ${k} are needed.`}`, vars: { k, left, pieces }, beads: { cells: beads, at: { left }, span: { different: [left, i] }, tone: { ...(hit ? { good: range(i - k + 1, i + 1) } : { now: [i] }), bad: jump ? [before] : [], gone: range(0, left).filter((j) => !jump || j !== before) } }, last: { pairs: last, tone: { now: [bead] } } }
        }
        yield { at: 'end', say: `All beads are through. ${piecesOf(pieces)} can be cut out.`, vars: { k, pieces }, beads: { cells: beads }, last: { pairs: last } }
        return pieces
      },
      code: {
        python: `
def count_pieces(beads, k):
    last = {}                                    #@ begin
    left = pieces = 0                            #@ begin
    for i, bead in enumerate(beads):
        before = last.get(bead, -1)              #@ look
        if before >= left:
            left = before + 1                    #@ jump
        last[bead] = i                           #@ note
        if i - left + 1 >= k:
            pieces += 1                          #@ hit
    return pieces                                #@ end
`,
        js: `
function countPieces(beads, k) {
  const last = new Map();                            //@ begin
  let left = 0, pieces = 0;                          //@ begin
  for (let i = 0; i < beads.length; i++) {
    const before = last.get(beads[i]) ?? -1;         //@ look
    if (before >= left) left = before + 1;           //@ jump
    last.set(beads[i], i);                           //@ note
    if (i - left + 1 >= k) pieces++;                 //@ hit
  }
  return pieces;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int countPieces(String beads, int k) {
    int[] last = new int[128];                       //@ begin
    Arrays.fill(last, -1);                           //@ begin
    int left = 0, pieces = 0;                        //@ begin
    for (int i = 0; i < beads.length(); i++) {
      int before = last[beads.charAt(i)];            //@ look
      if (before >= left) left = before + 1;         //@ jump
      last[beads.charAt(i)] = i;                     //@ note
      if (i - left + 1 >= k) pieces++;               //@ hit
    }
    return pieces;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countPieces(const string& beads, int k) {
  vector<int> last(128, -1);                         //@ begin
  int left = 0, pieces = 0, n = beads.size();        //@ begin
  for (int i = 0; i < n; i++) {
    int before = last[beads[i]];                     //@ look
    if (before >= left) left = before + 1;           //@ jump
    last[beads[i]] = i;                              //@ note
    if (i - left + 1 >= k) pieces++;                 //@ hit
  }
  return pieces;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts pieces that are too short',
      js: `
function countPieces(beads, k) {
  let pieces = 0;
  for (let start = 0; start < beads.length; start++) {
    const piece = beads.slice(start, start + k);
    if (new Set(piece).size === piece.length) pieces++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Never forgets a double',
      js: `
function countPieces(beads, k) {
  const count = new Map();
  let doubles = 0, pieces = 0;
  for (let i = 0; i < beads.length; i++) {
    const c = (count.get(beads[i]) ?? 0) + 1;
    count.set(beads[i], c);
    if (c === 2) doubles++;
    if (i >= k) count.set(beads[i - k], count.get(beads[i - k]) - 1);
    if (i >= k - 1 && doubles === 0) pieces++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Lets the left border jump back',
      js: `
function countPieces(beads, k) {
  const last = new Map();
  let left = 0, pieces = 0;
  for (let i = 0; i < beads.length; i++) {
    if (last.has(beads[i])) left = last.get(beads[i]) + 1;
    last.set(beads[i], i);
    if (i - left + 1 >= k) pieces++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Counts a third copy as a new double',
      js: `
function countPieces(beads, k) {
  const count = new Map();
  let doubles = 0, pieces = 0;
  for (let i = 0; i < beads.length; i++) {
    const c = (count.get(beads[i]) ?? 0) + 1;
    count.set(beads[i], c);
    if (c > 1) doubles++;
    if (i >= k) {
      const rest = count.get(beads[i - k]) - 1;
      count.set(beads[i - k], rest);
      if (rest === 1) doubles--;
    }
    if (i >= k - 1 && doubles === 0) pieces++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Looks only at neighbours',
      js: `
function countPieces(beads, k) {
  let run = 0, pieces = 0;
  for (let i = 0; i < beads.length; i++) {
    run = i && beads[i] === beads[i - 1] ? 1 : run + 1;
    if (run >= k) pieces++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Starts afresh at every double',
      js: `
function countPieces(beads, k) {
  let seen = new Set(), pieces = 0;
  for (const bead of beads) {
    if (seen.has(bead)) seen = new Set();
    seen.add(bead);
    if (seen.size >= k) pieces++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Counts equal pieces once',
      js: `
function countPieces(beads, k) {
  const pieces = new Set();
  for (let start = 0; start + k <= beads.length; start++) {
    const piece = beads.slice(start, start + k);
    if (new Set(piece).size === k) pieces.add(piece);
  }
  return pieces.size;
}
`,
    },
    {
      name: 'Counts longer pieces too',
      js: `
function countPieces(beads, k) {
  const last = new Map();
  let left = 0, pieces = 0;
  for (let i = 0; i < beads.length; i++) {
    left = Math.max(left, (last.get(beads[i]) ?? -1) + 1);
    last.set(beads[i], i);
    pieces += Math.max(0, i - left + 1 - k + 1);
  }
  return pieces;
}
`,
    },
  ],
  mistakes: [
    { title: 'A double that is never crossed out', text: 'When a bead leaves, its colour may become single again. Without that step “aabc” looks bad for ever after the first two beads, although “abc” is a good piece.', wrong: 'Never forgets a double', shows: { beads: 'aabc', k: 3 } },
    { title: 'Counting what is left at the end', text: 'Cutting out of a text does not fail near its end, it gives a shorter piece. Stop at the place `n − k`, or compare the size of the set with `k` and not with the length of the piece.', wrong: 'Counts pieces that are too short', shows: { beads: 'ab', k: 5 } },
    { title: 'Throwing the stretch away at a double', text: 'Only the beads up to the first copy have to go. In “abcadef” the stretch “bcad” stays good when the second a comes, and a fresh start would miss it.', wrong: 'Starts afresh at every double', shows: { beads: 'abcadef', k: 4 } },
    { title: 'A left border that goes back', text: 'The last place of a colour can lie in front of the border, left over from long ago. Jumping behind it would take beads in again that are out. So move the border only when the new place is further right.', wrong: 'Lets the left border jump back', shows: { beads: 'cbbc', k: 3 } },
    { title: 'Counting different pieces', text: 'The question is about places, not about how the pieces look. In “xyxyxy” there are five places for two beads, but only “xy” and “yx” as pieces.', wrong: 'Counts equal pieces once', shows: { beads: 'xyxyxy', k: 2 } },
  ],
  questions: [
    { q: 'Why does k end at 26?', a: 'The beads have only 26 colours. A piece of 27 beads must have one of them twice, so the answer would always be 0. A check `if k > 26` at the start would say the same.' },
    { q: 'How do I find all pieces of any length without a double?', a: 'For each bead, the stretch without a double that ends there has some length. Every piece that ends at this bead and is not longer is good too, so add up these lengths over all beads.' },
    { q: 'Would one bit for each colour do instead of counts?', a: 'For one piece, yes: 26 bits fit into one number. But a bit can’t tell whether a colour is there once or twice, so you would not know what to do when a bead leaves.' },
  ],
  related: ['longest-stretch-without-repeats', 'different-values-in-every-window', 'where-the-shuffled-word-hides', 'most-frequent-value-in-every-window'],
}
