const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const partsOf = (pattern) => pattern.split('*').filter(Boolean)
const placesOf = (text, part, from = 0) => range(from, text.length - part.length + 1).filter((i) => text.startsWith(part, i))
const bordersOf = (word) => {
  const border = [0]
  for (let i = 1, k = 0; i < word.length; i++) {
    while (k && word[i] !== word[k]) k = border[k - 1]
    if (word[i] === word[k]) k++
    border[i] = k
  }
  return border
}

export default {
  rank: 584,
  title: 'Search with stars in the pattern',
  known: ['wildcard search'],
  also: ['substring matching with wildcards', 'find a glob pattern inside a string', 'ordered parts in a string'],
  level: 'medium',
  tags: ['string matching', 'greedy'],
  topics: ['kmp'],
  about: 'You remember only pieces of a passage and write a star for every gap. Does such a passage stand somewhere in the text?',

  task: [
    'You look for a passage in a `text`, but you remember only pieces of it. In the `pattern` you write down the pieces in their order, with a * for each gap. A star stands for any number of letters, also for none.',
    'Return true if the pattern fits a piece of the text, and false if not. The piece may stand anywhere, and letters in front of it and behind it do not matter.',
  ],
  call: {
    name: 'hasPassage',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      pattern: { type: 'string', label: 'Pattern', least: 1, upTo: 25000, most: 9, letters: 'a-z*', lettersSay: 'only small letters and *' },
    },
    gives: 'bool',
  },
  examples: [
    { in: { text: 'bananabun', pattern: 'b*anab*n' }, out: true, why: 'Read it as b, an, anab, u, n. The first star stands for “an”, the second one for “u”.' },
    { in: { text: 'lemontea', pattern: 'tea*lemon' }, out: false, why: 'Both pieces are there, but “tea” comes behind “lemon” and not in front of it.' },
    { in: { text: 'tomato', pattern: 'tom*mato' }, out: false, why: 'Both pieces would need the same m. A letter can be used only once.' },
    { in: { text: 'carpet', pattern: 'ar*pe' }, out: true, why: 'The star stands for nothing here. The c and the t are left over, and that is allowed.' },
  ],
  limits: [
    { is: '1 to 50,000 letters in the text', so: 'A piece can stand at thousands of places. Trying every place together with every place of the next piece takes far too long.' },
    { is: '1 to 25,000 signs in the pattern', so: 'It can have thousands of pieces, or a single long one that nearly fits everywhere.' },
  ],
  hints: [
    'The stars cut the pattern into pieces. What has to hold for the places of the pieces in the text?',
    'A piece stands at three places, and all three are allowed. Which one leaves the most text for the pieces that follow?',
    'Is there anything behind a later place that is not behind the first one as well?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, laid: { type: 'row', label: 'pattern, laid below', index: false } },
    *steps({ text }) {
      const draw = (say, tone = {}, laid = '', shift = 0, low = {}) => ({ say, text: { cells: text, tone }, laid: { cells: laid, shift, tone: low } })
      yield draw('You remember three pieces of a passage: b, anab and n. For each gap you wrote a star.', {}, 'b*anab*n', 0, { now: [0, 2, 3, 4, 5, 7], gone: [1, 6] })
      yield draw('A star stands for any number of letters. If the first one stands for “an”, then “anab” fits.', { good: [0, 3, 4, 5, 6], pair: [1, 2] }, 'b**anab', 0, { good: [0, 3, 4, 5, 6], pair: [1, 2] })
      yield draw('Now n would have to come. Here a u comes first, so the second star stands for the u.', { good: [0, 3, 4, 5, 6, 8], pair: [1, 2, 7] }, 'b**anab*n', 0, { good: [0, 3, 4, 5, 6, 8], pair: [1, 2, 7] })
      yield draw('The n at place 4 does not count for the last piece. It lies inside “anab”, not behind it.', { bad: [4] }, 'n', 4, { bad: [0] })
      yield draw('All three pieces have their place, in the right order. Return true.', { good: [0, 3, 4, 5, 6, 8] }, 'b**anab*n', 0, { good: [0, 3, 4, 5, 6, 8] })
    },
  },
  cases: [
    { name: 'Only a star', in: { text: 'k', pattern: '*' } },
    { name: 'No star at all', in: { text: 'window', pattern: 'ind' } },
    { name: 'Stars at both ends, two side by side', in: { text: 'garden', pattern: '**ard*' } },
    { name: 'Two pieces want the same letter', in: { text: 'level', pattern: 'lev*vel' } },
    { name: 'The pieces are longer than the text', in: { text: 'aaa', pattern: 'aa*aa' } },
    { name: 'The first place is the only good one', in: { text: 'abcab', pattern: 'ab*c' } },
    { name: 'Two equal pieces side by side', in: { text: 'cocoa', pattern: 'co*co' } },
    { name: 'A piece begins in a false start', in: { text: 'baaab', pattern: 'b*aab' } },
    { name: 'Falling back twice at one letter', in: { text: 'aabaa', pattern: 'aaa' } },
    { name: 'A false start that keeps nothing', in: { text: 'aabaacabaacd', pattern: 'aabaacd' } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const long = n ?? r.int(1, 9), text = r.word(long, n ? 'aaab' : 'ab')
    const parts = []
    let at = r.int(0, Math.min(2, long - 1))
    while (at < long && parts.join('*').length < Math.min(n ? 25000 : 8, long) - 6) { const size = r.int(1, n ? 12 : 3); parts.push(text.slice(at, at + size)); at += size + r.int(0, n ? 20 : 2) }
    if (!parts.length) parts.push(r.word(r.int(1, 3), 'ab'))
    if (r.chance(0.4)) parts.push(r.word(n ? 30 : 2, 'ab'))
    if (!n && r.chance(0.3)) parts.reverse()
    return { text, pattern: `${r.chance(0.2) ? '*' : ''}${parts.join('*')}`.slice(0, n ? 25000 : 8) }
  },
  worst: (n) => ({ text: 'a'.repeat(n), pattern: `${'a'.repeat(Math.max(0, (n >> 1) - 1))}b` }),

  approaches: [
    {
      id: 'every-possible-end',
      name: 'Keep every place where a piece can end',
      time: 'O(n² · m)', space: 'O(n)', growth: false,
      cost: 'n is the number of letters in the text, m that of the pattern. Each piece can end at up to n places, and from each of them the next piece is tried at up to n places.',
      idea: [
        'Cut the pattern at its stars. What is left are pieces that must stand in the text one behind the other, without sharing letters.',
        'For the first piece note all places where it can end. For the next one begin behind each of these ends, look for it everywhere, and note its ends in turn. If a piece has no end at all, the answer is false.',
      ],
      right: 'After each piece the list holds exactly the ends that can be reached with all pieces so far in their order. If the last piece has an end, the pieces have places. If one piece has none, no choice for the pieces before it can help.',
      use: 'When all places are wanted, not only a yes or no. For the question here most of the list is never needed.',
      views: { places: { type: 'grid', look: 'table', label: 'below the text the places of each piece' } },
      *steps({ text, pattern }) {
        const n = text.length, parts = partsOf(pattern), left = parts.map((p) => (p.length > 4 ? `${p.slice(0, 3)}…` : p)), rows = parts.length ? parts.map(() => Array(n).fill('')) : [Array(n).fill('')]
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, places: { rows: rows.map((r) => [...r]), top: [...text], left: parts.length ? left : ['*'], tone } })
        yield draw('begin', parts.length ? `The stars cut the pattern into ${parts.length === 1 ? 'one piece' : `${parts.length} pieces`}: ${spoken(parts)}. Each gets a line below the text.` : 'There are only stars, so there is no piece to look for.')
        let ends = [0]
        for (const [j, part] of parts.entries()) {
          const next = [], old = []
          for (const end of ends) {
            const places = placesOf(text, part, end), kept = range(0, next.length)
            for (const p of places) { for (const q of range(p, p + part.length)) rows[j][q] = text[q]; if (!next.includes(p + part.length)) next.push(p + part.length) }
            const here = places.flatMap((p) => range(p, p + part.length))
            yield draw(places.length ? ['try', 'note'] : 'try', `${j === 0 ? `Look for “${part}” everywhere` : end < n ? `Behind the end at ${end - 1} look for “${part}” from place ${end} on` : `Behind the end at ${end - 1} nothing is left for “${part}”`}. ${places.length ? `It stands at ${places.length === 1 ? 'place' : 'the places'} ${spoken(places)}.` : end < n ? 'It is not there.' : ''}`.trim(), { good: [...new Set(here)].map((q) => [j, q]), ...(j ? { now: [[j - 1, end - 1]] } : {}), ...(old.length ? { kept: old.map((q) => [j, q]).filter(([, q]) => !here.includes(q)) } : {}) }, { part })
            old.push(...here, ...kept.filter(() => false))
          }
          ends = next.sort((a, b) => a - b)
          if (!ends.length) { yield draw('none', `“${part}” has no end anywhere. The answer is false.`, {}, { part }); return false }
        }
        yield draw('end', parts.length ? 'The last piece can end somewhere, so all pieces have a place. The answer is true.' : 'The answer is true.', parts.length ? { good: ends.map((e) => [parts.length - 1, e - 1]) } : {})
        return true
      },
      code: {
        python: `
def has_passage(text, pattern):
    ends = {0}                                       #@ begin
    for part in pattern.split("*"):
        after = set()
        for end in ends:
            for i in range(end, len(text) - len(part) + 1):   #@ try
                if text.startswith(part, i):         #@ try
                    after.add(i + len(part))         #@ note
        if not after:
            return False                             #@ none
        ends = after
    return True                                      #@ end
`,
        js: `
function hasPassage(text, pattern) {
  let ends = new Set([0]);                           //@ begin
  for (const part of pattern.split('*')) {
    const after = new Set();
    for (const end of ends) {
      for (let i = end; i + part.length <= text.length; i++) {   //@ try
        if (text.startsWith(part, i)) {              //@ try
          after.add(i + part.length);                //@ note
        }
      }
    }
    if (after.size === 0) return false;              //@ none
    ends = after;
  }
  return true;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasPassage(String text, String pattern) {
    Set<Integer> ends = new HashSet<>(List.of(0));   //@ begin
    for (String part : pattern.split("\\\\*")) {
      Set<Integer> after = new HashSet<>();
      for (int end : ends) {
        for (int i = end; i + part.length() <= text.length(); i++) {   //@ try
          if (text.startsWith(part, i)) {            //@ try
            after.add(i + part.length());            //@ note
          }
        }
      }
      if (after.isEmpty()) return false;             //@ none
      ends = after;
    }
    return true;                                     //@ end
  }
}
`,
        cpp: `
#include <set>
#include <sstream>
#include <string>
using namespace std;

bool hasPassage(const string& text, const string& pattern) {
  int n = text.size();
  set<int> ends = {0};                               //@ begin
  stringstream pieces(pattern);
  string part;
  while (getline(pieces, part, '*')) {
    int m = part.size();
    set<int> after;
    for (int end : ends) {
      for (int i = end; i + m <= n; i++) {           //@ try
        if (text.compare(i, m, part) == 0) {         //@ try
          after.insert(i + m);                       //@ note
        }
      }
    }
    if (after.empty()) return false;                 //@ none
    ends = after;
  }
  return true;                                       //@ end
}
`,
      },
    },
    {
      id: 'the-first-place-is-enough',
      name: 'The first place is always good enough',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'n is the number of letters in the text, m that of the pattern. The search never goes back in front of a piece it has placed. Inside one search a long piece can nearly fit at many places, that is where the m comes from.',
      idea: [
        'Of all the ends of a piece only one matters: the one furthest left. What lies behind a later end lies behind the first one too, and some more letters with it.',
        'So look for the first piece from the front and take the first place where it stands. Look for the next piece behind it, take the first place again, and so on. Nothing is ever taken back.',
        'If a piece is not found, the answer is false. No other choice could have left more text for it.',
      ],
      right: 'Take any way to place the pieces. Its first piece ends no earlier than ours. So its second piece stands behind our first one as well, and ours, being the first there, ends no later. It goes on like this to the last piece. So whenever there is a way at all, ours finds one.',
      use: 'As the normal answer. The built-in search does the work, and the rest is a loop of four lines.',
      views: { text: { type: 'row', label: 'text' }, laid: { type: 'row', label: 'pattern, laid below', index: false }, later: { type: 'row', label: 'the same piece at a later place', index: false } },
      *steps({ text, pattern }) {
        const n = text.length, parts = partsOf(pattern), laid = Array(n).fill(''), used = []
        let i = 0
        const nothing = { cells: '', shift: 0, tone: {} }
        const base = () => { const from = used[0] ?? 0, to = (used.at(-1) ?? -1) + 1; return { cells: laid.slice(from, to), shift: from } }
        const draw = (at, say, tone = {}, now = [], more = {}) => {
          const b = base(), stars = range(b.shift, b.shift + b.cells.length).filter((q) => laid[q] === '*')
          return { at, say, vars: { i }, text: { cells: text, at: { i }, tone: { kept: used.filter((q) => !now.includes(q)), good: now, ...tone } }, laid: { ...b, tone: { kept: used.filter((q) => !now.includes(q)).map((q) => q - b.shift), good: now.map((q) => q - b.shift), gone: stars.map((q) => q - b.shift) } }, later: nothing, ...more }
        }
        yield draw('begin', parts.length ? `The pieces are ${spoken(parts)}. Look for them one after the other, each behind the one before it.` : 'There are only stars, so there is no piece to look for.')
        for (const [j, part] of parts.entries()) {
          const from = i, place = text.indexOf(part, from)
          if (place < 0) {
            yield draw('none', `${from < n ? `“${part}” is not in “${text.slice(from)}”` : `Nothing is left for “${part}”`}. ${j ? 'No other choice would have left more text. ' : ''}The answer is false.`, from < n ? { bad: range(from, n) } : {})
            return false
          }
          const here = range(place, place + part.length)
          if (j) for (const q of range(from, place)) laid[q] = '*'
          for (const q of here) laid[q] = text[q]
          used.push(...here)
          i = place + part.length
          const gap = text.slice(from, place)
          yield draw(['find', 'behind'], `${j ? `From place ${from} on “${part}” stands first at ${place}` : `“${part}” stands first at place ${place}`}. Take it. ${j ? `The star before it stands for ${gap ? `“${gap}”` : 'nothing'}.` : `Go on from place ${i}.`}`, {}, here)
          const others = placesOf(text, part, place + 1), other = others.at(-1)
          if (other === undefined) continue
          const then = other + part.length, rest = text.slice(then)
          const step = draw('find', `“${part}” stands at ${other} too. But behind that is only ${rest ? `“${rest}”` : 'the end of the text'}. ${rest ? 'All of that lies behind our place as well, so we lose nothing.' : 'Our place leaves more.'}`, {}, here, { later: { cells: part, shift: other, tone: { bad: range(0, part.length) } } })
          if (i < n) step.text = { ...step.text, span: { 'behind ours': [i, n - 1, 'good'], ...(rest ? { 'behind it': [then, n - 1, 'bad'] } : {}) } }
          yield step
        }
        yield draw('end', parts.length ? 'Every piece has a place, one behind the other. The answer is true.' : 'The answer is true.', { kept: [], good: used }, [], { laid: { ...base(), tone: { good: used.map((q) => q - (used[0] ?? 0)) } } })
        return true
      },
      code: {
        python: `
def has_passage(text, pattern):
    i = 0                                            #@ begin
    for part in pattern.split("*"):
        place = text.find(part, i)                   #@ find
        if place < 0:
            return False                             #@ none
        i = place + len(part)                        #@ behind
    return True                                      #@ end
`,
        js: `
function hasPassage(text, pattern) {
  let i = 0;                                         //@ begin
  for (const part of pattern.split('*')) {
    const place = text.indexOf(part, i);             //@ find
    if (place < 0) return false;                     //@ none
    i = place + part.length;                         //@ behind
  }
  return true;                                       //@ end
}
`,
        java: `
class Solution {
  static boolean hasPassage(String text, String pattern) {
    int i = 0;                                       //@ begin
    for (String part : pattern.split("\\\\*")) {
      int place = text.indexOf(part, i);             //@ find
      if (place < 0) return false;                   //@ none
      i = place + part.length();                     //@ behind
    }
    return true;                                     //@ end
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
using namespace std;

bool hasPassage(const string& text, const string& pattern) {
  size_t i = 0;                                      //@ begin
  stringstream pieces(pattern);
  string part;
  while (getline(pieces, part, '*')) {
    size_t place = text.find(part, i);               //@ find
    if (place == string::npos) return false;         //@ none
    i = place + part.size();                         //@ behind
  }
  return true;                                       //@ end
}
`,
      },
    },
    {
      id: 'read-the-text-once',
      name: 'First places, and each letter read once',
      time: 'O(n + m)', space: 'O(m)',
      cost: 'n letters in the text, m signs in the pattern. `i` moves on with each letter and never back. `k` grows by one per letter at most, so it cannot fall back more often than that. The tables of all pieces together have m entries.',
      idea: [
        'The choice stays the same. Only the search for a piece may read letters again and again, if the piece nearly fits. A table of borders for each piece stops that. It is filled in the same way: the piece is read against its own beginning.',
        '`k` letters of the piece fit up to here. If the next letter does not, `border` says how many of them can stay. When the piece is complete, take the next one with `k` = 0, because no letter may serve two pieces.',
      ],
      right: '`k` is always the longest beginning of the piece that ends at this letter and does not reach back into the piece before it. So the first letter at which k is the whole piece is the end of its first copy, exactly what the way before looks for.',
      use: 'When pieces can be long and the text repeats itself, for example in measured data. For normal text the way before is as fast.',
      views: { text: { type: 'row', label: 'text' }, piece: { type: 'row', label: 'piece that is looked for', index: false }, border: { type: 'row', label: 'letters that stay if the next one does not fit', index: false } },
      *steps({ text, pattern }) {
        const n = text.length, parts = partsOf(pattern), used = []
        let i = 0, k = 0
        const row = (part, border, tone, line = {}) => ({ piece: { cells: part, shift: i - k, tone }, border: { cells: border, shift: i - k, tone: line } })
        const draw = (at, say, part, border, tone, line, size = k) => ({ at, say, vars: { i, k: size }, text: { cells: text, at: { i }, tone: { gone: used, ...Object.fromEntries(Object.entries(tone).map(([t, qs]) => [t, qs.map((q) => q + i - k)])) } }, ...row(part, border, tone, line) })
        if (!parts.length) { yield { at: 'end', say: 'There are only stars, so there is no piece to look for. The answer is true.', vars: {}, text: { cells: text }, piece: { cells: '' }, border: { cells: '' } }; return true }
        for (const [j, part] of parts.entries()) {
          const border = bordersOf(part), long = border.findIndex((b) => b > 0)
          k = 0
          yield { at: 'table', say: `${j ? 'The next piece' : 'The first piece'} is “${part}”. ${part.length === 1 ? 'With one letter there is nothing to fall back to.' : long < 0 || long === part.length - 1 ? 'If a letter does not fit, nothing of it can stay.' : `After “${part.slice(0, long + 1)}” a wrong letter still leaves ${letters(border[long])}: it ends the way it starts.`}`, vars: { i, k }, text: { cells: text, at: { i }, tone: { gone: [...used] } }, ...row(part, border, { now: range(0, part.length) }) }
          while (k < part.length) {
            if (i === n) { yield { at: 'none', say: `The text is over, but “${part}” is not complete. The answer is false.`, vars: { i, k }, text: { cells: text, at: {}, tone: { good: [...used] } }, ...row(part, border, { bad: range(k, part.length), kept: range(0, k) }) }; return false }
            const x = text[i]
            while (k && x !== part[k]) {
              const next = border[k - 1]
              yield draw('back', `${x} is not ${part[k]}. ${next ? `Of “${part.slice(0, k)}” the end “${part.slice(0, next)}” can stay and is not read again.` : `Of “${part.slice(0, k)}” nothing can stay.`}`, part, border, { kept: range(0, k), bad: [k] }, { pair: [k - 1] }, next)
              k = next
            }
            if (x !== part[k]) { yield draw('fit', `${x} is not ${part[0]}, the first letter of the piece. Read on.`, part, border, { bad: [0] }); i++; continue }
            const whole = k + 1 === part.length
            yield draw(['fit', 'grow'], `${x} fits. ${whole ? `“${part}” is complete, and this is its first copy ${j ? 'behind the piece before it' : 'in the text'}.` : `${letters(k + 1)} of the piece ${k ? 'lie' : 'lies'} here now.`}`, part, border, whole ? { good: range(0, k + 1) } : { kept: range(0, k), now: [k] }, {}, k + 1)
            if (whole) used.push(...range(i - k, i + 1))
            k++
            i++
          }
        }
        yield { at: 'end', say: `All pieces are found, and ${i === n ? 'each letter was read once' : `the last ${letters(n - i)} need not be read`}. The answer is true.`, vars: {}, text: { cells: text, at: {}, tone: { good: used } }, piece: { cells: '', shift: 0, tone: {} }, border: { cells: '', shift: 0, tone: {} } }
        return true
      },
      code: {
        python: `
def borders_of(part):
    border = [0] * len(part)
    k = 0
    for i in range(1, len(part)):
        while k > 0 and part[i] != part[k]:
            k = border[k - 1]
        if part[i] == part[k]:
            k += 1
        border[i] = k
    return border

def has_passage(text, pattern):
    i = 0
    for part in pattern.split("*"):
        border = borders_of(part)                    #@ table
        k = 0                                        #@ table
        while k < len(part):
            if i == len(text):
                return False                         #@ none
            while k > 0 and text[i] != part[k]:      #@ back
                k = border[k - 1]                    #@ back
            if text[i] == part[k]:                   #@ fit
                k += 1                               #@ grow
            i += 1
    return True                                      #@ end
`,
        js: `
function bordersOf(part) {
  const border = new Array(part.length).fill(0);
  for (let i = 1, k = 0; i < part.length; i++) {
    while (k > 0 && part[i] !== part[k]) k = border[k - 1];
    if (part[i] === part[k]) k++;
    border[i] = k;
  }
  return border;
}

function hasPassage(text, pattern) {
  let i = 0;
  for (const part of pattern.split('*')) {
    const border = bordersOf(part);                  //@ table
    let k = 0;                                       //@ table
    while (k < part.length) {
      if (i === text.length) return false;           //@ none
      while (k > 0 && text[i] !== part[k]) {         //@ back
        k = border[k - 1];                           //@ back
      }
      if (text[i] === part[k]) k++;                  //@ fit grow
      i++;
    }
  }
  return true;                                       //@ end
}
`,
        java: `
class Solution {
  static int[] bordersOf(String part) {
    int[] border = new int[part.length()];
    for (int i = 1, k = 0; i < part.length(); i++) {
      while (k > 0 && part.charAt(i) != part.charAt(k)) k = border[k - 1];
      if (part.charAt(i) == part.charAt(k)) k++;
      border[i] = k;
    }
    return border;
  }

  static boolean hasPassage(String text, String pattern) {
    int i = 0;
    for (String part : pattern.split("\\\\*")) {
      int[] border = bordersOf(part);                //@ table
      int k = 0;                                     //@ table
      while (k < part.length()) {
        if (i == text.length()) return false;        //@ none
        while (k > 0 && text.charAt(i) != part.charAt(k)) {   //@ back
          k = border[k - 1];                         //@ back
        }
        if (text.charAt(i) == part.charAt(k)) k++;   //@ fit grow
        i++;
      }
    }
    return true;                                     //@ end
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

vector<int> bordersOf(const string& part) {
  vector<int> border(part.size(), 0);
  for (int i = 1, k = 0; i < (int)part.size(); i++) {
    while (k > 0 && part[i] != part[k]) k = border[k - 1];
    if (part[i] == part[k]) k++;
    border[i] = k;
  }
  return border;
}

bool hasPassage(const string& text, const string& pattern) {
  size_t i = 0;
  stringstream pieces(pattern);
  string part;
  while (getline(pieces, part, '*')) {
    vector<int> border = bordersOf(part);            //@ table
    size_t k = 0;                                    //@ table
    while (k < part.size()) {
      if (i == text.size()) return false;            //@ none
      while (k > 0 && text[i] != part[k]) {          //@ back
        k = border[k - 1];                           //@ back
      }
      if (text[i] == part[k]) k++;                   //@ fit grow
      i++;
    }
  }
  return true;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Wants the whole text to fit',
      js: `
function hasPassage(text, pattern) {
  const parts = pattern.split('*'), first = parts[0], last = parts[parts.length - 1];
  if (parts.length === 1) return text === pattern;
  if (!text.startsWith(first) || text.length < first.length + last.length) return false;
  let i = first.length;
  for (const part of parts.slice(1, -1)) {
    const place = text.indexOf(part, i);
    if (place < 0) return false;
    i = place + part.length;
  }
  return i <= text.length - last.length && text.endsWith(last);
}
`,
    },
    {
      name: 'Looks for each piece from the front',
      js: `
function hasPassage(text, pattern) {
  return pattern.split('*').every((part) => text.includes(part));
}
`,
    },
    {
      name: 'Lets two pieces share letters',
      js: `
function hasPassage(text, pattern) {
  let i = 0;
  for (const part of pattern.split('*').filter(Boolean)) {
    const place = text.indexOf(part, i);
    if (place < 0) return false;
    i = place + 1;
  }
  return true;
}
`,
    },
    {
      name: 'Takes the last place of each piece',
      js: `
function hasPassage(text, pattern) {
  let i = 0;
  for (const part of pattern.split('*')) {
    const place = text.lastIndexOf(part);
    if (place < i) return false;
    i = place + part.length;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the order', text: 'That all pieces occur is not enough. The search for the next piece has to begin behind the one before it.', wrong: 'Looks for each piece from the front', shows: { text: 'teapot', pattern: 'pot*tea' } },
    { title: 'Going on one place further only', text: 'Then the next piece may begin inside the one before it. Go on behind the last letter of the piece that was found.', wrong: 'Lets two pieces share letters', shows: { text: 'aba', pattern: 'ab*ba' } },
    { title: 'Letting a piece wait for a later place', text: 'A later copy looks just as good, but it uses up text. Whatever could stand behind it can also stand behind the first one, never the other way round.', wrong: 'Takes the last place of each piece', shows: { text: 'abcab', pattern: 'ab*c' } },
    { title: 'Fitting the whole text', text: 'Here the pattern may stand in the middle. With a star added in front and behind, both questions become the same.', wrong: 'Wants the whole text to fit', shows: { text: 'window', pattern: 'ind' } },
    { title: 'Stumbling over empty pieces', text: 'Two stars side by side, or one at the end, leave an empty piece when the pattern is cut. It is found at once and moves nothing. Code that reads its first letter breaks.' },
  ],
  questions: [
    { q: 'What if the pattern has to fit the whole text?', a: 'Then the first piece has to stand at the very front and the last one at the very end. Check these two, make sure that they do not overlap, and place the ones between them as here.' },
    { q: 'What if a ? stands for exactly one letter?', a: 'The first place is still enough. But the table of borders no longer works, because “fits” is not the same as “equal” then. Compare letter by letter, which is quick enough for short pieces.' },
    { q: 'Would the last place work, going from the right?', a: 'Yes. Begin with the last piece, take its last place, and go to the left. Seen from that side it is the same choice: leave as much text as possible for the pieces that are still to come.' },
    { q: 'How do I find the shortest passage that fits?', a: 'Then the first place is not enough for the first piece. Try each of its places, place the others as early as possible behind it, and keep the shortest result.' },
    { q: 'Is a star here the same as in regular expressions?', a: 'No. There “a*” means the letter a, any number of times. The star of this task is written “.*” there: any letter, any number of times.' },
  ],
  related: ['match-with-star-and-question-mark', 'find-a-word-in-a-text', 'how-many-copies-can-be-cut-out'],
}
