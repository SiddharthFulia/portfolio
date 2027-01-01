const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const countOf = (text) => { const m = new Map(); for (const c of text) m.set(c, (m.get(c) ?? 0) + 1); return m }
const holds = (piece, letters) => { const has = countOf(piece); return [...countOf(letters)].every(([c, n]) => (has.get(c) ?? 0) >= n) }
const size = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`

export default {
  rank: 72,
  title: 'Smallest window that holds all letters',
  also: ['minimum window substring', 'shortest substring containing all characters'],
  level: 'hard',
  sections: ['hashing', 'strings'],
  tags: ['sliding window', 'hash map', 'counting', 'binary search'],
  topics: ['hash-tables', 'arrays'],
  about: 'Find the shortest piece of a text that contains every letter of a second word, as often as it occurs there.',

  task: [
    'You get a `text` and a word `letters`. Look for a piece of the text, without gaps, from which you could cut out all the letters of the word. A letter that the word has twice must be in the piece at least twice.',
    'The order of the letters does not matter, and other letters may be in the piece too. Capital and small letters are different.',
    'Return the shortest such piece. If several are equally short, any of them is right. If there is none, return an empty text.',
  ],
  call: {
    name: 'smallestWindow',
    takes: {
      text: { type: 'string', label: 'Text', least: 0, upTo: 100000, most: 14 },
      letters: { type: 'string', label: 'Letters', least: 1, upTo: 100000, most: 6 },
    },
    gives: 'string',
  },
  examples: [
    { in: { text: 'teetotal', letters: 'ott' }, out: 'tot', why: '“teeto” has an o and two t as well, but “tot” is shorter. “to” is not enough, because one t is missing.' },
    { in: { text: 'plain', letters: 'pp' }, out: '', why: 'The word needs two p, and the whole text has only one.' },
    { in: { text: 'Mama', letters: 'am' }, out: 'am', why: '“ma” at the end would be right too. “Ma” would not: M is another letter than m.' },
  ],
  limits: [
    { is: 'A text of 0 to 100,000 letters', so: 'It has 5 billion pieces. You cannot look at each one, let alone count its letters.' },
    { is: 'A word of 1 to 100,000 letters', so: 'Comparing the counts of all its letters at every step is far more work than needed. One number can say whether something is missing.' },
  ],
  hints: [
    'Suppose a piece holds everything. Which other pieces with the same left end are then of no interest?',
    'Let the right end run until nothing is missing. Then pull the left end after it, as long as nothing gets lost.',
    'Keep for each letter how many are still needed, and one number for how many letters are missing in all. A letter that enters or leaves changes both in one step.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, letters: { type: 'row', label: 'letters', index: false } },
    *steps({ text, letters }) {
      const draw = (say, tone = {}, piece, marks = {}) => ({ say, text: { cells: text, tone, span: piece ? { piece } : {} }, letters: { cells: letters, tone: marks } })
      yield draw('You get a text and a word, here “ott”.')
      yield draw('“teeto” is a piece that holds all its letters: one o and two t. The two e do no harm.', { pair: [0, 3, 4] }, [0, 4], { pair: [0, 1, 2] })
      yield draw('“to” does not count. The word has two t, and here is only one.', { bad: [3, 4] }, [3, 4], { pair: [0, 1], bad: [2] })
      yield draw('“tot” holds all three. That they stand in another order than in the word does not matter.', { good: [3, 4, 5] }, [3, 5], { good: [0, 1, 2] })
      yield draw('No piece with fewer letters can hold three. Return the piece itself: “tot”.', { good: [3, 4, 5] }, [3, 5], { good: [0, 1, 2] })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '', letters: 'a' } },
    { name: 'One letter that fits', in: { text: 'k', letters: 'k' } },
    { name: 'The whole text is needed', in: { text: 'abcda', letters: 'aad' } },
    { name: 'A letter that never comes', in: { text: 'balloon', letters: 'box' } },
    { name: 'The word is longer than the text', in: { text: 'ab', letters: 'abab' } },
    { name: 'The best one comes last', in: { text: 'axxbxxab', letters: 'ab' } },
    { name: 'The best one comes first', in: { text: 'baxxabxxa', letters: 'aab' } },
    { name: 'A shorter one in the middle', in: { text: 'abxcabcxxa', letters: 'abc' } },
    { name: 'The same letter only', in: { text: 'aaaa', letters: 'aa' } },
    { name: 'Much to spare on the left', in: { text: 'aaaaaab', letters: 'ab' } },
  ],
  large: [1000, 100000],
  same: (got, want, { text, letters }) => got.length === want.length && (want === '' || (text.includes(got) && holds(got, letters))),
  random(r, n = r.int(0, 12)) {
    if (n > 12) return { text: r.word(n, 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'), letters: r.word(r.int(20, 40), 'abcdefghijklmnopqrstuvwxyz') }
    const kinds = r.pick(['ab', 'abc', 'abcd'])
    return { text: r.word(n, kinds), letters: r.word(r.int(1, 4), kinds) }
  },
  worst: (n) => { const text = Array.from({ length: n }, (_, i) => 'abcdefghijklmnopqrstuvwxyz'[(i * 7) % 26]).join(''); return { text, letters: [...text].reverse().join('') } },

  approaches: [
    {
      id: 'every-start',
      name: 'Run on from every start',
      time: 'O(n²)', space: 'O(k)',
      cost: 'Each of the n starts may run to the end of the text. The counts of the k different letters are copied for every start, and k is small.',
      idea: ['Count how often each letter is needed. Then begin at the first place of the text and go right, crossing off what is needed, until nothing is missing. The piece up to there is the shortest one with this start.', 'Do the same from every other start and keep the shortest piece of all.'],
      right: 'With a fixed start, the piece can only gain letters on its way to the right. So the first moment at which nothing is missing gives the shortest piece for this start, and the best piece has one of the starts that are tried.',
      use: 'For short texts, and for checking the window against.',
      views: { text: { type: 'row', label: 'text' }, letters: { type: 'row', label: 'letters', index: false } },
      *steps({ text, letters }) {
        let best = ''
        yield { at: 'count', say: `Write down what is needed: ${[...countOf(letters)].map(([c, n]) => `${c} ${n === 1 ? 'once' : `${n} times`}`).join(', ')}.`, vars: { best }, text: { cells: text }, letters: { cells: letters } }
        for (let start = 0; start < text.length; start++) {
          const need = countOf(letters)
          let missing = letters.length, end = start
          while (end < text.length && missing) {
            const n = need.get(text[end]) ?? 0
            if (n > 0) missing--
            need.set(text[end], n - 1)
            end++
          }
          const piece = text.slice(start, end)
          if (missing) {
            yield { at: 'run', say: `From place ${start} on, the text ends before all letters are found. Still missing: ${missing}.`, vars: { start, missing, best }, text: { cells: text, at: { start }, span: { piece: [start, end - 1] }, tone: { gone: span(0, start), bad: span(start, end) } } }
            continue
          }
          const more = !best || piece.length < best.length
          if (more) best = piece
          yield { at: more ? ['run', 'keep', 'best'] : ['run', 'keep'], say: `From place ${start}, “${piece}” is the first piece with everything. ${size(piece.length)}${more ? ', the shortest so far.' : `, not shorter than “${best}”.`}`, vars: { start, missing, best }, text: { cells: text, at: { start }, span: { piece: [start, end - 1] }, tone: { gone: span(0, start), [more ? 'good' : 'pair']: span(start, end) } } }
        }
        yield { at: 'end', say: best ? `Every start is tried. The shortest piece is “${best}”.` : 'No start leads to a piece with all letters. The answer is an empty text.', vars: { best }, text: { cells: text }, letters: { cells: letters } }
        return best
      },
      code: {
        python: `
from collections import Counter

def smallest_window(text, letters):
    wanted = Counter(letters)                             #@ count
    best = ""
    for start in range(len(text)):
        need, missing = wanted.copy(), len(letters)
        for end in range(start, len(text)):
            if need[text[end]] > 0:                       #@ run
                missing -= 1                              #@ run
            need[text[end]] -= 1                          #@ run
            if missing == 0:
                if not best or end - start + 1 < len(best):   #@ keep
                    best = text[start:end + 1]            #@ best
                break
    return best                                           #@ end
`,
        js: `
function smallestWindow(text, letters) {
  const wanted = new Map();
  for (const c of letters) wanted.set(c, (wanted.get(c) ?? 0) + 1);   //@ count
  let best = "";
  for (let start = 0; start < text.length; start++) {
    const need = new Map(wanted);
    let missing = letters.length;
    for (let end = start; end < text.length; end++) {
      const n = need.get(text[end]) ?? 0;                             //@ run
      if (n > 0) missing--;                                           //@ run
      need.set(text[end], n - 1);                                     //@ run
      if (missing === 0) {
        if (!best || end - start + 1 < best.length) {                 //@ keep
          best = text.slice(start, end + 1);                          //@ best
        }
        break;
      }
    }
  }
  return best;                                                        //@ end
}
`,
        java: `
class Solution {
  static String smallestWindow(String text, String letters) {
    int[] wanted = new int[128];
    for (int i = 0; i < letters.length(); i++) wanted[letters.charAt(i)]++;   //@ count
    String best = "";
    for (int start = 0; start < text.length(); start++) {
      int[] need = wanted.clone();
      int missing = letters.length();
      for (int end = start; end < text.length(); end++) {
        if (need[text.charAt(end)]-- > 0) missing--;                  //@ run
        if (missing == 0) {
          if (best.isEmpty() || end - start + 1 < best.length()) {    //@ keep
            best = text.substring(start, end + 1);                    //@ best
          }
          break;
        }
      }
    }
    return best;                                                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string smallestWindow(const string& text, const string& letters) {
  vector<int> wanted(128);
  for (char c : letters) wanted[c]++;                                 //@ count
  string best;
  int n = text.size();
  for (int start = 0; start < n; start++) {
    vector<int> need = wanted;
    int missing = letters.size();
    for (int end = start; end < n; end++) {
      if (need[text[end]]-- > 0) missing--;                           //@ run
      if (missing == 0) {
        if (best.empty() || end - start + 1 < (int)best.size()) {     //@ keep
          best = text.substr(start, end - start + 1);                 //@ best
        }
        break;
      }
    }
  }
  return best;                                                        //@ end
}
`,
      },
    },
    {
      id: 'guess-the-length',
      name: 'Guess the length, slide a fixed window',
      time: 'O((n + m) log n)', space: 'O(k)',
      cost: 'About log n lengths are tried, and each try slides over the text once. In each step one letter enters and one leaves. Counting the word of m letters comes on top.',
      idea: [
        'Turn the question around: is there a piece with exactly 5 letters that holds everything? That is easier, because the window keeps its length. For each step to the right, one letter comes in and one goes out.',
        'If there is one, a shorter length may work too. If there is none, only a longer one can. So the right length is found by halving.',
      ],
      right: 'If a piece holds everything, it still does with one more letter on either side. So from the shortest possible length on, all lengths work, and below it none does. Where the answer changes once from no to yes, halving finds the place.',
      use: 'When a window of changing length is hard to handle but one of fixed length is easy to check. The trick works for many tasks of the kind “the shortest” or “the longest”.',
      views: { text: { type: 'row', label: 'text' }, need: { type: 'map', label: 'still needed (below 0: to spare)' } },
      *steps({ text, letters }) {
        const wanted = countOf(letters), kinds = [...wanted.keys()]
        let lo = letters.length, hi = text.length, best = ''
        if (lo > hi) yield { at: 'end', say: `The word has ${size(letters.length)}, the text only ${text.length}. No piece can hold everything.`, vars: { lo, hi, best }, text: { cells: text }, need: { pairs: wanted } }
        while (lo <= hi) {
          const long = (lo + hi) >> 1, need = new Map(wanted)
          let missing = letters.length, start = -1
          yield { at: 'guess', say: lo === hi ? `Only the length ${long} is left to try. Slide a window of ${size(long)} over the text.` : `The lengths ${lo} to ${hi} are still open. Try the middle one with a window of ${size(long)}.`, vars: { lo, hi, size: long, best }, text: { cells: text }, need: { pairs: wanted } }
          for (let right = 0; right < text.length && start < 0; right++) {
            const c = text[right], n = need.get(c) ?? 0
            if (n > 0) missing--
            need.set(c, n - 1)
            if (right >= long) {
              const out = text[right - long], m = need.get(out)
              if (m >= 0) missing++
              need.set(out, m + 1)
            }
            if (missing === 0) start = Math.max(0, right - long + 1)
            if (right < long - 1 && missing) continue
            const from = Math.max(0, right - long + 1), to = from + long - 1, moved = right >= long
            yield { at: missing ? 'slide' : ['slide', 'fits'], say: `${moved ? `${text[right - long]} leaves, ${c} enters. ` : ''}“${text.slice(from, to + 1)}” ${missing ? `is not enough, ${missing === 1 ? 'one letter is' : `${missing} letters are`} missing.` : `holds everything. So ${size(long)} ${long === 1 ? 'is' : 'are'} enough. ${long === lo ? 'No shorter length is open.' : 'Try a shorter length.'}`}`, vars: { lo, hi: missing ? hi : long - 1, size: long, missing, best: missing ? best : text.slice(from, to + 1) }, text: { cells: text, span: { window: [from, to] }, tone: { [missing ? 'pair' : 'good']: span(from, to + 1) } }, need: { pairs: kinds.map((k) => [k, need.get(k)]), tone: { bad: kinds.filter((k) => need.get(k) > 0) } } }
          }
          if (start >= 0) {
            best = text.slice(start, start + long)
            hi = long - 1
          } else {
            yield { at: 'none', say: `No window of ${size(long)} holds everything, so it has to be longer.`, vars: { lo: long + 1, hi, size: long, best }, text: { cells: text, tone: { gone: span(0, text.length) } } }
            lo = long + 1
          }
        }
        yield { at: 'end', say: best ? `All lengths are settled. The shortest piece is “${best}” with ${size(best.length)}.` : 'No length works. The answer is an empty text.', vars: { best }, text: { cells: text }, need: { pairs: wanted } }
        return best
      },
      code: {
        python: `
from collections import Counter

def smallest_window(text, letters):
    wanted = Counter(letters)

    def find(size):                               #@ guess
        need, missing = wanted.copy(), len(letters)
        for right, c in enumerate(text):
            if need[c] > 0:                       #@ slide
                missing -= 1                      #@ slide
            need[c] -= 1                          #@ slide
            if right >= size:                     #@ slide
                out = text[right - size]          #@ slide
                if need[out] >= 0:                #@ slide
                    missing += 1                  #@ slide
                need[out] += 1                    #@ slide
            if missing == 0:
                return max(0, right - size + 1)   #@ fits
        return -1                                 #@ none

    lo, hi, best = len(letters), len(text), ""
    while lo <= hi:
        size = (lo + hi) // 2                     #@ guess
        start = find(size)                        #@ guess
        if start >= 0:
            best = text[start:start + size]       #@ fits
            hi = size - 1                         #@ fits
        else:
            lo = size + 1                         #@ none
    return best                                   #@ end
`,
        js: `
function smallestWindow(text, letters) {
  const wanted = new Map();
  for (const c of letters) wanted.set(c, (wanted.get(c) ?? 0) + 1);

  const find = (size) => {                                     //@ guess
    const need = new Map(wanted);
    let missing = letters.length;
    for (let right = 0; right < text.length; right++) {
      const n = need.get(text[right]) ?? 0;                    //@ slide
      if (n > 0) missing--;                                    //@ slide
      need.set(text[right], n - 1);                            //@ slide
      if (right >= size) {                                     //@ slide
        const out = need.get(text[right - size]);              //@ slide
        if (out >= 0) missing++;                               //@ slide
        need.set(text[right - size], out + 1);                 //@ slide
      }
      if (missing === 0) return Math.max(0, right - size + 1); //@ fits
    }
    return -1;                                                 //@ none
  };

  let lo = letters.length, hi = text.length, best = "";
  while (lo <= hi) {
    const size = (lo + hi) >> 1, start = find(size);           //@ guess
    if (start >= 0) {
      best = text.slice(start, start + size);                  //@ fits
      hi = size - 1;                                           //@ fits
    } else lo = size + 1;                                      //@ none
  }
  return best;                                                 //@ end
}
`,
        java: `
class Solution {
  static String smallestWindow(String text, String letters) {
    int[] wanted = new int[128];
    for (int i = 0; i < letters.length(); i++) wanted[letters.charAt(i)]++;
    int lo = letters.length(), hi = text.length();
    String best = "";
    while (lo <= hi) {
      int size = (lo + hi) / 2;                                //@ guess
      int start = find(text, wanted, letters.length(), size);  //@ guess
      if (start >= 0) {
        best = text.substring(start, start + size);            //@ fits
        hi = size - 1;                                         //@ fits
      } else lo = size + 1;                                    //@ none
    }
    return best;                                               //@ end
  }

  static int find(String text, int[] wanted, int missing, int size) {
    int[] need = wanted.clone();
    for (int right = 0; right < text.length(); right++) {
      if (need[text.charAt(right)]-- > 0) missing--;           //@ slide
      if (right >= size) {                                     //@ slide
        if (need[text.charAt(right - size)]++ >= 0) missing++; //@ slide
      }
      if (missing == 0) return Math.max(0, right - size + 1);  //@ fits
    }
    return -1;                                                 //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int findStart(const string& text, vector<int> need, int missing, int size) {
  for (int right = 0; right < (int)text.size(); right++) {
    if (need[text[right]]-- > 0) missing--;                    //@ slide
    if (right >= size) {                                       //@ slide
      if (need[text[right - size]]++ >= 0) missing++;          //@ slide
    }
    if (missing == 0) return max(0, right - size + 1);         //@ fits
  }
  return -1;                                                   //@ none
}

string smallestWindow(const string& text, const string& letters) {
  vector<int> wanted(128);
  for (char c : letters) wanted[c]++;
  int lo = letters.size(), hi = text.size();
  string best;
  while (lo <= hi) {
    int size = (lo + hi) / 2;                                  //@ guess
    int start = findStart(text, wanted, letters.size(), size); //@ guess
    if (start >= 0) {
      best = text.substr(start, size);                         //@ fits
      hi = size - 1;                                           //@ fits
    } else lo = size + 1;                                      //@ none
  }
  return best;                                                 //@ end
}
`,
      },
    },
    {
      id: 'stretch-and-shrink',
      name: 'Stretch on the right, shrink on the left',
      time: 'O(n + m)', space: 'O(k)',
      cost: 'The word is counted once. After that every letter of the text enters the window once and leaves it at most once. The counts take one entry for each of the k different letters.',
      idea: [
        'Move the right end and cross off what comes in. A letter that is not needed any more goes below 0: that many are to spare. `missing` says how many letters of the word are still not covered.',
        'When `missing` is 0, the window holds everything. Write it down if it is the shortest so far, and take the letter at the left end out. Repeat that until something is missing again. Then the right end goes on.',
      ],
      right: 'For every right end there is one best left end: the last place from which nothing is missing. When the right end moves on, that place never moves back, because one more letter on the right takes nothing away. So the left end may walk in one direction only. It passes every one of these best places, and each time the window is measured before the letter leaves.',
      use: 'The usual choice. The same frame solves every task that asks for the shortest stretch in which something is complete.',
      views: { text: { type: 'row', label: 'text' }, need: { type: 'map', label: 'still needed (below 0: to spare)' } },
      *steps({ text, letters }) {
        const need = countOf(letters), kinds = [...need.keys()]
        let missing = letters.length, left = 0, best = ''
        const pairs = () => kinds.map((k) => [k, need.get(k)])
        const draw = (at, say, right, tone, chips) => ({ at, say, vars: { left, right, missing, best }, text: { cells: text, at: { left, right }, span: { window: [left, right] }, tone: { gone: span(0, left), ...tone } }, need: { pairs: pairs(), tone: chips } })
        yield { at: 'count', say: `Count what the word needs. ${missing === 1 ? 'One letter is' : `${missing} letters are`} missing, the window is empty.`, vars: { left, missing }, text: { cells: text }, need: { pairs: pairs() } }
        for (let right = 0; right < text.length; right++) {
          const c = text[right], n = need.get(c) ?? 0, wanted = kinds.includes(c)
          if (n > 0) missing--
          need.set(c, n - 1)
          yield draw(n > 0 ? ['take', 'found'] : 'take', n > 0 ? `${c} comes in and is needed. ${missing ? `Still missing: ${missing}.` : 'Nothing is missing any more.'}` : wanted ? `Another ${c} comes in. There are enough of them, so it is to spare.${missing ? ` Still missing: ${missing}.` : ''}` : `${c} comes in. The word does not need it.${missing ? ` Still missing: ${missing}.` : ''}`, right, { [n > 0 ? 'good' : 'now']: [right] }, wanted ? { [n > 0 ? 'good' : 'now']: [c] } : {})
          while (missing === 0) {
            const piece = text.slice(left, right + 1), more = !best || piece.length < best.length
            if (more) best = piece
            yield draw(more ? ['keep', 'best'] : 'keep', `“${piece}” holds everything. ${size(piece.length)}${more ? ', the shortest so far.' : `, no better than “${best}”.`} Can it do without ${text[left]} on the left?`, right, { [more ? 'good' : 'pair']: span(left, right + 1) }, {})
            const out = text[left], m = need.get(out)
            need.set(out, m + 1)
            if (m === 0) missing++
            left++
            const row = { cells: text, at: { left, right }, span: { window: [left, right] }, tone: { gone: span(0, left - 1), bad: [left - 1] } }
            yield { at: m === 0 ? ['drop', 'short'] : 'drop', say: m === 0 ? `No. Without this ${out} one is missing, so the right end has to go on.` : `Yes. ${kinds.includes(out) ? `There was a ${out} to spare` : `The word does not need ${out}`}, and nothing is missing.`, vars: { left, right, missing, best }, text: row, need: { pairs: pairs(), tone: kinds.includes(out) ? { [m === 0 ? 'bad' : 'now']: [out] } : {} } }
          }
        }
        yield { at: 'end', say: best ? `The text is through. The shortest window was “${best}”.` : 'The text is through and the window was never complete. The answer is an empty text.', vars: { best }, text: { cells: text }, need: { pairs: pairs() } }
        return best
      },
      code: {
        python: `
from collections import Counter

def smallest_window(text, letters):
    need, missing = Counter(letters), len(letters)       #@ count
    left, start, size = 0, 0, len(text) + 1
    for right, c in enumerate(text):
        if need[c] > 0:                                  #@ take
            missing -= 1                                 #@ found
        need[c] -= 1                                     #@ take
        while missing == 0:
            if right - left + 1 < size:                  #@ keep
                start, size = left, right - left + 1     #@ best
            need[text[left]] += 1                        #@ drop
            if need[text[left]] > 0:                     #@ drop
                missing += 1                             #@ short
            left += 1                                    #@ drop
    return text[start:start + size] if size <= len(text) else ""   #@ end
`,
        js: `
function smallestWindow(text, letters) {
  const need = new Map();
  for (const c of letters) need.set(c, (need.get(c) ?? 0) + 1);   //@ count
  let missing = letters.length;                                   //@ count
  let left = 0, start = 0, size = text.length + 1;
  for (let right = 0; right < text.length; right++) {
    const n = need.get(text[right]) ?? 0;                         //@ take
    if (n > 0) missing--;                                         //@ take found
    need.set(text[right], n - 1);                                 //@ take
    while (missing === 0) {
      if (right - left + 1 < size) {                              //@ keep
        start = left;                                             //@ best
        size = right - left + 1;                                  //@ best
      }
      const out = need.get(text[left]) + 1;                       //@ drop
      need.set(text[left], out);                                  //@ drop
      if (out > 0) missing++;                                     //@ drop short
      left++;                                                     //@ drop
    }
  }
  return size <= text.length ? text.slice(start, start + size) : "";   //@ end
}
`,
        java: `
class Solution {
  static String smallestWindow(String text, String letters) {
    int[] need = new int[128];
    for (int i = 0; i < letters.length(); i++) need[letters.charAt(i)]++;   //@ count
    int missing = letters.length();                               //@ count
    int left = 0, start = 0, size = text.length() + 1;
    for (int right = 0; right < text.length(); right++) {
      if (need[text.charAt(right)] > 0) missing--;                //@ take found
      need[text.charAt(right)]--;                                 //@ take
      while (missing == 0) {
        if (right - left + 1 < size) {                            //@ keep
          start = left;                                           //@ best
          size = right - left + 1;                                //@ best
        }
        need[text.charAt(left)]++;                                //@ drop
        if (need[text.charAt(left)] > 0) missing++;               //@ drop short
        left++;                                                   //@ drop
      }
    }
    return size <= text.length() ? text.substring(start, start + size) : "";   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string smallestWindow(const string& text, const string& letters) {
  vector<int> need(128);
  for (char c : letters) need[c]++;                               //@ count
  int missing = letters.size(), n = text.size();                  //@ count
  int left = 0, start = 0, size = n + 1;
  for (int right = 0; right < n; right++) {
    if (need[text[right]] > 0) missing--;                         //@ take found
    need[text[right]]--;                                          //@ take
    while (missing == 0) {
      if (right - left + 1 < size) {                              //@ keep
        start = left;                                             //@ best
        size = right - left + 1;                                  //@ best
      }
      need[text[left]]++;                                         //@ drop
      if (need[text[left]] > 0) missing++;                        //@ drop short
      left++;                                                     //@ drop
    }
  }
  return size <= n ? text.substr(start, size) : "";               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that a letter may be needed twice',
      js: `
function smallestWindow(text, letters) {
  const kinds = new Set(letters), last = new Map();
  let best = "";
  for (let right = 0; right < text.length; right++) {
    if (!kinds.has(text[right])) continue;
    last.set(text[right], right);
    if (last.size < kinds.size) continue;
    const left = Math.min(...last.values());
    if (!best || right - left + 1 < best.length) best = text.slice(left, right + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the first complete window and stops',
      js: `
function smallestWindow(text, letters) {
  const need = new Map();
  for (const c of letters) need.set(c, (need.get(c) ?? 0) + 1);
  let missing = letters.length, left = 0;
  for (let right = 0; right < text.length; right++) {
    const n = need.get(text[right]) ?? 0;
    if (n > 0) missing--;
    need.set(text[right], n - 1);
    if (missing > 0) continue;
    while (need.get(text[left]) < 0) {
      need.set(text[left], need.get(text[left]) + 1);
      left++;
    }
    return text.slice(left, right + 1);
  }
  return "";
}
`,
    },
    {
      name: 'Wants the letters in the order of the word',
      js: `
function smallestWindow(text, letters) {
  let best = "";
  for (let start = 0; start < text.length; start++) {
    let found = 0;
    for (let end = start; end < text.length; end++) {
      if (text[end] === letters[found]) found++;
      if (found === letters.length) {
        if (!best || end - start + 1 < best.length) best = text.slice(start, end + 1);
        break;
      }
    }
  }
  return best;
}
`,
    },
    {
      name: 'Shrinks by one letter only before going on',
      js: `
function smallestWindow(text, letters) {
  const need = new Map();
  for (const c of letters) need.set(c, (need.get(c) ?? 0) + 1);
  let missing = letters.length, left = 0, best = "";
  for (let right = 0; right < text.length; right++) {
    const n = need.get(text[right]) ?? 0;
    if (n > 0) missing--;
    need.set(text[right], n - 1);
    if (missing === 0) {
      if (!best || right - left + 1 < best.length) best = text.slice(left, right + 1);
      const out = need.get(text[left]) + 1;
      need.set(text[left], out);
      if (out > 0) missing++;
      left++;
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Treating the word as a set', text: 'If the word has a letter twice, the piece needs it twice. A set only knows whether a letter occurs, so count the letters.', wrong: 'Forgets that a letter may be needed twice', shows: { text: 'noon', letters: 'nno' } },
    { title: 'Being content with the first one', text: 'The first complete window is only one of many. A shorter one may come much later, so the right end has to run to the end of the text.', wrong: 'Takes the first complete window and stops', shows: { text: 'axxbab', letters: 'ab' } },
    { title: 'An if where a while belongs', text: 'When the last missing letter comes in, several letters on the left may have become useless. Keep taking them out until something is missing, not just one.', wrong: 'Shrinks by one letter only before going on', shows: { text: 'aaaab', letters: 'ab' } },
    { title: 'Counting a letter that is to spare', text: '`missing` may only go down when the letter is still needed, and only go up when none is left to spare. If it changes for every letter of the word, a third t would make up for a missing o.' },
    { title: 'Insisting on the order', text: 'The word is only a bag of letters here. If they had to appear in its order, it would be another task, and this window would not solve it.', wrong: 'Wants the letters in the order of the word', shows: { text: 'ba', letters: 'ab' } },
  ],
  questions: [
    { q: 'Why does the window need no comparison of all counts?', a: 'Because one letter at a time comes or goes, and only its own count changes. Whether that completes or breaks the window can be read from this one count, and `missing` carries the result along.' },
    { q: 'What does a count below zero mean?', a: 'That the window has more of this letter than the word asks for. −2 means that two of them may leave before one is missing. Letters that the word does not contain are always at 0 or below.' },
    { q: 'Is it still O(n) with a loop inside a loop?', a: 'Yes. The inner loop moves the left end, and that never goes back. Over the whole run it can take out at most n letters, however they are spread over the rounds.' },
    { q: 'What is different for the longest window?', a: 'Then you shrink when a rule is broken and measure after the shrinking. For the shortest window it is the other way round: you shrink while the rule holds and measure before each step.' },
    { q: 'How do I return the place and not the text?', a: 'The code already stores the start and the length of the best window and cuts the text only at the end. Return these two numbers. It also avoids copying a piece of text at every improvement.' },
  ],
  related: ['longest-stretch-without-repeats', 'shortest-stretch-with-enough-sum'],
}
