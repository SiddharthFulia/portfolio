const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// How many pairs fit from the outside inwards, and whether all of them do
const outside = (s) => { let d = 0; while (d < s.length - 1 - d && s[d] === s[s.length - 1 - d]) d++; return { d, whole: d >= s.length - 1 - d } }
const both = (d, n) => [...range(0, d), ...range(n - d, n)]
const mirror = (half, middle = '') => half + middle + [...half].reverse().join('')
const put = (s, at, c) => s.slice(0, at) + c + s.slice(at)

export default {
  rank: 202,
  title: 'Palindrome after one deletion',
  also: ['valid palindrome ii', 'almost a palindrome', 'palindrome with one removal'],
  level: 'easy',
  sections: ['strings', 'greedy'],
  tags: ['two pointers', 'recursion', 'greedy'],
  topics: ['arrays'],
  about: 'Does a word read the same from both ends once you take out at most one letter? Close in from both sides.',

  task: [
    'Beads lie in a row on the table, ready to be threaded. The string `beads` holds one small letter for the colour of each bead. The row should be a palindrome, that means its colours read the same from the left and from the right.',
    'You may take out one bead, no matter where, and the others close the gap. Return `true` if the row can be made to read the same from both ends that way, otherwise `false`. If it does so already, no bead has to go, and the answer is `true` as well.',
  ],
  call: {
    name: 'canBeMirrored',
    takes: { beads: { type: 'string', label: 'Beads', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'bool',
  },
  examples: [
    { in: { beads: 'ygrrgry' }, out: true, why: 'Without the r at place 5 the row is y, g, r, r, g, y. That is the same from both ends.' },
    { in: { beads: 'rgbyr' }, out: false, why: 'The two r at the ends match, but g, b, y in between are three different colours. One of them can go, not two.' },
    { in: { beads: 'rbbr' }, out: true, why: 'It reads the same from both ends already. Nothing has to be taken out.' },
    { in: { beads: 'bbgrgb' }, out: true, why: 'There is one b too many on the left. Without it the row is b, g, r, g, b.' },
  ],
  limits: [
    { is: '1 to 100,000 beads', so: 'Taking out each bead and reading the whole row again would be up to 5 billion comparisons. Reading the row two or three times is nothing.' },
  ],
  hints: [
    'Compare the first bead with the last one, then go inwards. As long as the two are equal, there is nothing to decide.',
    'At the first pair that differs, think of a bead somewhere else. Would it help to take that one out?',
    'So only two beads come into question, the two that differ. You cannot see from the next bead which of them is the right one, so check both ways to the end.',
  ],
  asks: {
    views: { beads: { type: 'row', label: 'beads' }, after: { type: 'row', label: 'one bead less', index: false } },
    *steps({ beads }) {
      const draw = (say, tone = {}, cells = [], marks = {}) => ({ say, beads: { cells: beads, tone }, after: { cells, tone: marks } })
      yield draw('Seven beads in yellow, green and red. Read from the left it is y, g, r, r and so on.')
      yield draw('From the right it begins with y, r. The second bead from the left is g, so the two directions differ.', { good: [0, 6], bad: [1, 5] })
      yield draw('You may take out one bead, and the rest moves together. Without the g at place 1 it still does not fit.', { gone: [1] }, 'yrrgry', { good: [0, 1, 4, 5], bad: [2, 3] })
      yield draw('Painting a bead or swapping two of them is not allowed. Only taking out, and only one.', { bad: [1, 5] })
      yield draw('Without the r at place 5 the row reads the same from both ends. One such bead is enough, so the answer is true.', { gone: [5] }, 'ygrrgy', { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'One bead', in: { beads: 'b' } },
    { name: 'Two different beads', in: { beads: 'rg' } },
    { name: 'Three different beads', in: { beads: 'rgb' } },
    { name: 'One bead too many at the end', in: { beads: 'ryyrg' } },
    { name: 'Two pairs side by side', in: { beads: 'rrgg' } },
    { name: 'The next bead points the wrong way', in: { beads: 'gbrbgb' } },
    { name: 'Two beads too many in front', in: { beads: 'gyrbbr' } },
    { name: 'Left one is the right choice', in: { beads: 'yrgrrgy' } },
    { name: 'Both neighbours fit at first', in: { beads: 'rgbbgbr' } },
    { name: 'Two flaws, one behind the other', in: { beads: 'rgbbyygr' } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const size = n ?? r.int(1, 8), half = r.word(size >> 1, 'rgb')
    let s = mirror(half, size % 2 ? r.pick(['r', 'g', 'b']) : '')
    if (n) { s = put(s, r.int(0, n), 'y'); return { beads: (r.chance(0.5) ? s : put(s, r.int(0, n), 'g')).slice(0, n) } }
    for (let k = r.int(0, 2); k > 0; k--) s = put(s, r.int(0, s.length), r.pick(['r', 'g', 'b']))
    return { beads: s.slice(0, 10) }
  },
  worst(n) {
    if (n < 4) return { beads: 'r'.repeat(n) }
    const h = (n - 4) >> 1
    return { beads: `${'r'.repeat(h)}bbgg${'r'.repeat(n - 4 - h)}` }
  },

  approaches: [
    {
      id: 'each-in-turn',
      name: 'Take out each bead in turn',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n beads to try, and each try may read up to half of the row. The row without the bead is written down anew each time, that takes n places.',
      idea: ['First look whether the row reads the same from both ends as it is.', 'If not, take out the first bead and read again, then put it back and take out the second, and so on. As soon as one try fits, the answer is `true`.'],
      right: 'Every bead that could go is tried, so a bead that helps cannot be missed. And if no try fits, no single bead helps.',
      use: 'For short words, and to check the faster ways. Watch how the outer beads are compared again in each try, although they never change.',
      views: { beads: { type: 'row', label: 'beads' }, after: { type: 'row', label: 'without that bead', index: false } },
      *steps({ beads }) {
        const n = beads.length
        const tell = (s) => { const { d, whole } = outside(s); return whole ? 'Now it reads the same from both ends.' : d ? `The outer ${d === 1 ? 'pair fits' : `${d} pairs fit`}, then ${s[d]} meets ${s[s.length - 1 - d]}.` : `Already the outer two differ, ${s[0]} and ${s.at(-1)}.` }
        const tone = (s) => { const { d, whole } = outside(s); return whole ? { good: range(0, s.length) } : { good: both(d, s.length), bad: [d, s.length - 1 - d] } }
        const { whole } = outside(beads)
        yield { at: whole ? ['asis', 'whole'] : 'asis', say: `Wanted is a row that reads the same from both ends. ${whole ? 'This one does so already, so the answer is true.' : `As it is, this one does not: ${beads[outside(beads).d]} meets ${beads[n - 1 - outside(beads).d]}.`}`, vars: {}, beads: { cells: beads, tone: tone(beads) }, after: { cells: [] } }
        if (whole) return true
        for (let k = 0; k < n; k++) {
          const rest = beads.slice(0, k) + beads.slice(k + 1), ok = outside(rest).whole
          yield { at: ok ? ['take', 'fits'] : 'take', say: `Take out the ${beads[k]} at place ${k}. ${tell(rest)}${ok ? ' The answer is true.' : ''}`, vars: { k }, beads: { cells: beads, at: { k }, tone: { gone: [k] } }, after: { cells: rest, tone: tone(rest) } }
          if (ok) return true
        }
        yield { at: 'none', say: 'Every bead was taken out once, and it never fitted. The answer is false.', vars: {}, beads: { cells: beads }, after: { cells: [] } }
        return false
      },
      code: {
        python: `
def can_be_mirrored(beads):
    if beads == beads[::-1]:                     #@ asis
        return True                              #@ whole
    for k in range(len(beads)):
        rest = beads[:k] + beads[k + 1:]         #@ take
        if rest == rest[::-1]:                   #@ take
            return True                          #@ fits
    return False                                 #@ none
`,
        js: `
function canBeMirrored(beads) {
  if (mirrored(beads)) return true;                //@ asis whole
  for (let k = 0; k < beads.length; k++) {
    const rest = beads.slice(0, k) + beads.slice(k + 1);  //@ take
    if (mirrored(rest)) return true;               //@ fits
  }
  return false;                                  //@ none
}

function mirrored(row) {
  for (let lo = 0, hi = row.length - 1; lo < hi; lo++, hi--) {
    if (row[lo] !== row[hi]) return false;
  }
  return true;
}
`,
        java: `
class Solution {
  static boolean canBeMirrored(String beads) {
    if (mirrored(beads)) return true;              //@ asis whole
    for (int k = 0; k < beads.length(); k++) {
      String rest = beads.substring(0, k) + beads.substring(k + 1);  //@ take
      if (mirrored(rest)) return true;             //@ fits
    }
    return false;                                //@ none
  }

  static boolean mirrored(String row) {
    for (int lo = 0, hi = row.length() - 1; lo < hi; lo++, hi--) {
      if (row.charAt(lo) != row.charAt(hi)) return false;
    }
    return true;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool mirrored(const string& row) {
  for (int lo = 0, hi = (int)row.size() - 1; lo < hi; lo++, hi--) {
    if (row[lo] != row[hi]) return false;
  }
  return true;
}

bool canBeMirrored(const string& beads) {
  if (mirrored(beads)) return true;                //@ asis whole
  for (size_t k = 0; k < beads.size(); k++) {
    string rest = beads.substr(0, k) + beads.substr(k + 1);  //@ take
    if (mirrored(rest)) return true;               //@ fits
  }
  return false;                                  //@ none
}
`,
      },
    },
    {
      id: 'first-difference',
      name: 'Close in, and decide at the first difference',
      time: 'O(n)', space: 'O(1)',
      cost: 'The walk inwards and the two checks compare at most n pairs together. Nothing is copied, a few places in the row are all that is stored.',
      idea: ['Put one finger on the first bead and one on the last. While the two beads are equal, move both inwards.', 'At the first pair that differs, one of these two has to go. Try it without the left one and read what lies between the fingers. If that does not fit, try it without the right one.', 'If neither fits, the answer is `false`. If the fingers meet without any difference, no bead has to go at all.'],
      right: 'Suppose a bead between the fingers is taken out. Then the two that differ are still equally far from their ends and still meet each other, so it does not help. Suppose a bead further out goes. Then everything behind it moves up by one, and this only fits if all beads from there to the finger have the same colour. But then the row is the same as without the bead under the finger. So the two under the fingers are the only ones worth a try.',
      use: 'The usual choice when a single letter may go. It reads the row in place and never decides anything twice.',
      views: { beads: { type: 'row', label: 'beads' }, rest: { type: 'row', label: 'between the fingers, one bead less', index: false } },
      *steps({ beads }) {
        const n = beads.length, fit = []
        let lo = 0, hi = n - 1
        yield { at: 'begin', say: n > 1 ? 'Wanted is a row that reads the same from both ends. Put a finger on each end and compare.' : 'A single bead reads the same from both ends.', vars: { lo, hi }, beads: { cells: beads, at: { lo, hi }, tone: { now: [...new Set([lo, hi])] } }, rest: { cells: [] } }
        while (lo < hi) {
          if (beads[lo] === beads[hi]) {
            fit.push(lo, hi)
            yield { at: 'same', say: `${beads[lo]} and ${beads[hi]} are equal. This pair is fine, whatever happens further in. Both fingers move.`, vars: { lo, hi }, beads: { cells: beads, at: { lo, hi }, tone: { good: [...fit] } }, rest: { cells: [] } }
            lo++
            hi--
            continue
          }
          yield { at: 'differ', say: `${beads[lo]} meets ${beads[hi]}. If any bead between them goes, they still meet each other. So one of these two has to go.`, vars: { lo, hi }, beads: { cells: beads, at: { lo, hi }, tone: { good: [...fit], bad: [lo, hi], gone: range(lo + 1, hi) } }, rest: { cells: [] } }
          let answer = false
          for (const [at, out, side] of [['left', lo, 'left'], ['right', hi, 'right']]) {
            const rest = at === 'left' ? beads.slice(lo + 1, hi + 1) : beads.slice(lo, hi), { d, whole } = outside(rest)
            yield {
              at: whole && at === 'left' ? ['left', 'works'] : at,
              say: `Without the ${side} one, ${[...rest].join(' ')} is left. ${whole ? 'That reads the same from both ends, so the answer is true.' : `${rest[d]} meets ${rest[rest.length - 1 - d]}, and no second bead may go. ${at === 'left' ? 'This way fails.' : 'This way fails too.'}`}`,
              vars: { lo, hi },
              beads: { cells: beads, at: { lo, hi }, tone: { good: [...fit], gone: [out], pair: range(lo, hi + 1).filter((x) => x !== out) } },
              rest: { cells: rest, tone: whole ? { good: range(0, rest.length) } : { good: both(d, rest.length), bad: [d, rest.length - 1 - d] } },
            }
            if (whole) { answer = true; break }
          }
          if (!answer) yield { at: 'right', say: 'Neither of the two helps, and no other bead can. The answer is false.', vars: { lo, hi }, beads: { cells: beads, at: { lo, hi }, tone: { good: [...fit], bad: [lo, hi] } }, rest: { cells: [] } }
          return answer
        }
        yield { at: 'end', say: 'The fingers have met without a difference. No bead has to go, and the answer is true.', vars: { lo, hi }, beads: { cells: beads, tone: { good: range(0, n) } }, rest: { cells: [] } }
        return true
      },
      code: {
        python: `
def can_be_mirrored(beads):
    def mirrored(lo, hi):
        while lo < hi:
            if beads[lo] != beads[hi]:
                return False
            lo, hi = lo + 1, hi - 1
        return True

    lo, hi = 0, len(beads) - 1                   #@ begin
    while lo < hi:
        if beads[lo] != beads[hi]:               #@ differ
            if mirrored(lo + 1, hi):              #@ left
                return True                      #@ works
            return mirrored(lo, hi - 1)           #@ right
        lo, hi = lo + 1, hi - 1                  #@ same
    return True                                  #@ end
`,
        js: `
function canBeMirrored(beads) {
  let lo = 0, hi = beads.length - 1;             //@ begin
  while (lo < hi) {
    if (beads[lo] !== beads[hi]) {               //@ differ
      if (mirrored(beads, lo + 1, hi)) return true;  //@ left works
      return mirrored(beads, lo, hi - 1);          //@ right
    }
    lo++;                                        //@ same
    hi--;                                        //@ same
  }
  return true;                                   //@ end
}

function mirrored(beads, lo, hi) {
  for (; lo < hi; lo++, hi--) {
    if (beads[lo] !== beads[hi]) return false;
  }
  return true;
}
`,
        java: `
class Solution {
  static boolean canBeMirrored(String beads) {
    int lo = 0, hi = beads.length() - 1;         //@ begin
    while (lo < hi) {
      if (beads.charAt(lo) != beads.charAt(hi)) {  //@ differ
        if (mirrored(beads, lo + 1, hi)) return true;  //@ left works
        return mirrored(beads, lo, hi - 1);        //@ right
      }
      lo++;                                      //@ same
      hi--;                                      //@ same
    }
    return true;                                 //@ end
  }

  static boolean mirrored(String beads, int lo, int hi) {
    for (; lo < hi; lo++, hi--) {
      if (beads.charAt(lo) != beads.charAt(hi)) return false;
    }
    return true;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool mirrored(const string& beads, int lo, int hi) {
  for (; lo < hi; lo++, hi--) {
    if (beads[lo] != beads[hi]) return false;
  }
  return true;
}

bool canBeMirrored(const string& beads) {
  int lo = 0, hi = (int)beads.size() - 1;        //@ begin
  while (lo < hi) {
    if (beads[lo] != beads[hi]) {                //@ differ
      if (mirrored(beads, lo + 1, hi)) return true;  //@ left works
      return mirrored(beads, lo, hi - 1);          //@ right
    }
    lo++;                                        //@ same
    hi--;                                        //@ same
  }
  return true;                                   //@ end
}
`,
      },
    },
    {
      id: 'carry-the-allowance',
      name: 'Carry along how many beads may still go',
      time: 'O(n)', space: 'O(1)',
      cost: 'With one free bead there are at most three walks, each no longer than the row. With k free beads each difference splits the way in two, so there can be 2ᵏ walks. The calls lie k deep.',
      idea: ['The last way has one rule for the time before the first difference and another one for the time after. One number makes a single rule of it: `free`, the beads that may still go.', 'Walk inwards while the two beads are equal. At a difference, `free` decides. If it is 0, this way has failed. Otherwise go on without the left bead or without the right one, each time with one free bead less.'],
      right: 'It is the same thought as before: at a difference only the two beads that meet can help. What is left after taking one out is the same question on a shorter row with a smaller allowance. The function answers it with the same rule, down to the point where nothing may go any more.',
      use: 'When two or three beads may go. Only the first value of `free` changes then, not a line of the walk.',
      views: { beads: { type: 'row', label: 'beads' }, tries: { type: 'set', label: 'ways tried' } },
      *steps({ beads }) {
        const n = beads.length, tries = [], failed = []
        const show = (lo, hi, gone, tone) => ({ cells: beads, at: { lo: lo < n ? lo : null, hi: hi >= 0 ? hi : null }, tone: { good: [...range(0, lo), ...range(hi + 1, n)].filter((x) => x !== gone), ...(gone === null ? {} : { gone: [gone] }), ...tone } })
        const ways = (good = []) => ({ cells: [...tries], tone: { bad: [...failed], good } })
        yield { at: 'begin', say: 'Wanted is a row that reads the same from both ends. The fingers begin at the ends, and one bead may go.', vars: { lo: 0, hi: n - 1, free: 1 }, beads: show(0, n - 1, null, {}), tries: ways() }
        function* fits(lo, hi, free, gone, way) {
          const from = lo
          while (lo < hi && beads[lo] === beads[hi]) { lo++; hi-- }
          const vars = { lo, hi, free }, moved = lo - from
          if (moved) yield { at: 'walk', say: `${moved === 1 ? `One pair is equal, ${beads[from]} and ${beads[from]}.` : `${moved} pairs are equal.`} The fingers walk inwards past ${moved === 1 ? 'it' : 'them'}.`, vars, beads: show(lo, hi, gone, {}), tries: ways() }
          if (lo >= hi) {
            yield { at: 'met', say: free ? 'The fingers have met, and the free bead was not even needed. The answer is true.' : 'The fingers have met, so everything else fits. The answer is true.', vars, beads: show(lo, hi, gone, { good: range(0, n).filter((x) => x !== gone) }), tries: ways(way ? [way] : []) }
            return true
          }
          if (free === 0) {
            failed.push(way)
            yield { at: 'empty', say: `${beads[lo]} meets ${beads[hi]}, and no bead is free any more. This way has failed.`, vars, beads: show(lo, hi, gone, { bad: [lo, hi] }), tries: ways() }
            return false
          }
          for (const [at, out] of [['left', lo], ['right', hi]]) {
            const name = `without place ${out}`
            tries.push(name)
            yield { at, say: at === 'left' ? `${beads[lo]} meets ${beads[hi]}. One of these two has to go, no other bead can help. First try it without the ${beads[lo]} at place ${lo}.` : `Back to the difference. Put the ${beads[lo]} back and take out the ${beads[hi]} at place ${hi} instead.`, vars: { lo, hi, free: free - 1 }, beads: show(lo, hi, out, { bad: at === 'left' ? [hi] : [], now: at === 'left' ? [] : [lo] }), tries: { cells: [...tries], tone: { bad: [...failed], now: [name] } } }
            if (yield* fits(at === 'left' ? lo + 1 : lo, at === 'left' ? hi : hi - 1, free - 1, out, name)) return true
          }
          yield { at: 'right', say: 'Both ways have failed, and there is no third one. The answer is false.', vars, beads: show(lo, hi, null, { bad: [lo, hi] }), tries: ways() }
          return false
        }
        return yield* fits(0, n - 1, 1, null, null)
      },
      code: {
        python: `
def can_be_mirrored(beads):
    def fits(lo, hi, free):
        while lo < hi and beads[lo] == beads[hi]:    #@ walk
            lo, hi = lo + 1, hi - 1                  #@ walk
        if lo >= hi:
            return True                              #@ met
        if free == 0:
            return False                             #@ empty
        if fits(lo + 1, hi, free - 1):               #@ left
            return True
        return fits(lo, hi - 1, free - 1)            #@ right

    return fits(0, len(beads) - 1, 1)                #@ begin
`,
        js: `
function canBeMirrored(beads) {
  function fits(lo, hi, free) {
    while (lo < hi && beads[lo] === beads[hi]) {     //@ walk
      lo++;                                          //@ walk
      hi--;                                          //@ walk
    }
    if (lo >= hi) return true;                       //@ met
    if (free === 0) return false;                    //@ empty
    if (fits(lo + 1, hi, free - 1)) return true;     //@ left
    return fits(lo, hi - 1, free - 1);               //@ right
  }
  return fits(0, beads.length - 1, 1);               //@ begin
}
`,
        java: `
class Solution {
  static boolean canBeMirrored(String beads) {
    return fits(beads, 0, beads.length() - 1, 1);    //@ begin
  }

  static boolean fits(String beads, int lo, int hi, int free) {
    while (lo < hi && beads.charAt(lo) == beads.charAt(hi)) {  //@ walk
      lo++;                                          //@ walk
      hi--;                                          //@ walk
    }
    if (lo >= hi) return true;                       //@ met
    if (free == 0) return false;                     //@ empty
    if (fits(beads, lo + 1, hi, free - 1)) return true;  //@ left
    return fits(beads, lo, hi - 1, free - 1);        //@ right
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool fits(const string& beads, int lo, int hi, int free) {
  while (lo < hi && beads[lo] == beads[hi]) {        //@ walk
    lo++;                                            //@ walk
    hi--;                                            //@ walk
  }
  if (lo >= hi) return true;                         //@ met
  if (free == 0) return false;                       //@ empty
  if (fits(beads, lo + 1, hi, free - 1)) return true;  //@ left
  return fits(beads, lo, hi - 1, free - 1);          //@ right
}

bool canBeMirrored(const string& beads) {
  return fits(beads, 0, (int)beads.size() - 1, 1);   //@ begin
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the next bead alone decide which one goes',
      js: `
function canBeMirrored(beads) {
  let lo = 0, hi = beads.length - 1, free = 1;
  while (lo < hi) {
    if (beads[lo] === beads[hi]) { lo++; hi--; continue; }
    if (free === 0) return false;
    free--;
    if (beads[lo + 1] === beads[hi]) lo++;
    else hi--;
  }
  return true;
}
`,
    },
    {
      name: 'Tries it without the left bead only',
      js: `
function canBeMirrored(beads) {
  let lo = 0, hi = beads.length - 1, free = 1;
  while (lo < hi) {
    if (beads[lo] === beads[hi]) { lo++; hi--; continue; }
    if (free === 0) return false;
    free--;
    lo++;
  }
  return true;
}
`,
    },
    {
      name: 'Allows one pair that differs',
      js: `
function canBeMirrored(beads) {
  let differ = 0;
  for (let lo = 0, hi = beads.length - 1; lo < hi; lo++, hi--) {
    if (beads[lo] !== beads[hi]) differ++;
  }
  return differ <= 1;
}
`,
    },
    {
      name: 'Only counts the beads of each colour',
      js: `
function canBeMirrored(beads) {
  const count = {};
  for (const c of beads) count[c] = (count[c] || 0) + 1;
  return Object.values(count).filter((x) => x % 2).length <= 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only one bead ahead', text: 'Both neighbours may fit at first, and still only one of the two ways holds to the end. Check each way through, or remember to come back to the other.', wrong: 'Lets the next bead alone decide which one goes', shows: { beads: 'gbbgb' } },
    { title: 'Trying one side only', text: 'The bead that is too many can lie on the left or on the right. With one side alone you find about half of the cases.', wrong: 'Tries it without the left bead only', shows: { beads: 'rbbrg' } },
    { title: 'Counting pairs that differ', text: 'One pair that differs could be mended by painting a bead. Taking one out is something else: all beads behind it move up and meet other partners.', wrong: 'Allows one pair that differs', shows: { beads: 'rbgyr' } },
    { title: 'Forgetting the places', text: 'The number of beads of each colour tells you whether they could be laid in such a row. Here they lie fixed, and only one can go.', wrong: 'Only counts the beads of each colour', shows: { beads: 'bbrr' } },
    { title: 'Letting both ways take from one shared counter', text: 'Each of the two ways begins with the same allowance. If the first way uses it up in a variable that both share, the second way has nothing left.' },
  ],
  questions: [
    { q: 'Must a bead be taken out if the row fits already?', a: 'No, but it would do no harm. Without its middle bead such a row still reads the same from both ends, so “at most one” and “exactly one” have the same answer here.' },
    { q: 'What if up to k beads may go?', a: 'For a small k let the allowance begin with k. For a large one the number of ways grows too fast. Then find the longest palindrome that can be made by crossing out, and see whether at most k beads are missing.' },
    { q: 'How do I find out which bead has to go?', a: 'It is the one that was taken out on the way that held. If the row fits already, name the middle one or none.' },
    { q: 'Why does the time stay O(n) although there are two ways?', a: 'The row splits only once, because after that no bead is free. So there are three walks at most: up to the first difference, and one for each side.' },
  ],
  related: ['is-a-sentence-a-palindrome', 'longest-palindrome-by-crossing-out', 'longest-palindrome-inside-a-text', 'is-it-a-subsequence'],
}
