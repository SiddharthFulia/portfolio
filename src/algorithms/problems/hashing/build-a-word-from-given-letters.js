const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LETTERS = { letters: 'a-z', lettersSay: 'only small letters from a to z' }

export default {
  rank: 193,
  title: 'Build a word from given letters',
  also: ['ransom note', 'can construct', 'word from letter tiles', 'enough letters for a word'],
  level: 'easy',
  sections: ['strings'],
  tags: ['hash map', 'counting'],
  topics: ['hash-tables'],
  about: 'Are there enough letters in a box to lay a word, when every letter can be used only once?',

  task: [
    'A shop puts up its name in plastic letters, and somebody has to look into the box first: is everything there that the new sign needs?',
    'You get the letters in the box as a string `box`, in any order, and the word for the sign as a string `sign`. Return `true` if the word can be laid with letters from the box, otherwise `false`.',
    'Each letter in the box is one piece of plastic and can be used once. Letters may be left over.',
  ],
  call: {
    name: 'canLay',
    takes: {
      box: { type: 'string', label: 'Letters in the box', ...LETTERS, least: 1, upTo: 50000, most: 12 },
      sign: { type: 'string', label: 'Word for the sign', ...LETTERS, least: 1, upTo: 50000, most: 9 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { box: 'spoonteas', sign: 'stoop' }, out: true, why: 'The box has two s, two o, one t and one p. The sign needs one s, one t, two o and one p, so it can be laid.' },
    { in: { box: 'planet', sign: 'apple' }, out: false, why: 'Every letter of apple is in the box, but p only once. The sign needs it twice.' },
    { in: { box: 'cat', sign: 'coat' }, out: false, why: 'There is no o in the box.' },
  ],
  limits: [
    { is: '1 to 50,000 letters in the box and on the sign', so: 'Searching the box again for each letter of the sign can take more than a billion steps.' },
    { is: 'Only the small letters a to z', so: 'A list of the stock has at most 26 lines.' },
  ],
  hints: [
    'If you laid the sign by hand, what would you do with a letter after taking it out of the box?',
    'Does it matter where in the box a letter lies? What is the only thing you have to know about each letter?',
  ],
  asks: {
    views: { sign: { type: 'row', label: 'sign' }, box: { type: 'row', label: 'box', index: false } },
    *steps({ box, sign }) {
      const draw = (say, onSign = {}, inBox = {}) => ({ say, sign: { cells: sign, tone: onSign }, box: { cells: box, tone: inBox } })
      yield draw('Above the word for the sign, below the letters in the box.')
      yield draw('The s and the t are there. A second s would even be left over.', { good: [0, 1] }, { good: [0, 5] })
      yield draw('The sign needs two o. The box has two, so each place gets its own piece.', { good: [2, 3] }, { good: [2, 3] })
      yield draw('With a single o in the box it would not work: one piece cannot hang at two places.', { good: [2], bad: [3] }, { good: [2], gone: [3] })
      yield draw('The p is there too. Every place has its piece, so the answer is true. n, e, a and one s stay in the box.', { good: range(0, 5) }, { good: [0, 1, 2, 3, 5], gone: [4, 6, 7, 8] })
    },
  },
  cases: [
    { name: 'One letter, the right one', in: { box: 'k', sign: 'k' } },
    { name: 'One letter, the wrong one', in: { box: 'k', sign: 'm' } },
    { name: 'The box is the sign turned around', in: { box: 'nomel', sign: 'lemon' } },
    { name: 'The sign is longer than the box', in: { box: 'aab', sign: 'aabb' } },
    { name: 'One letter many times, one too few', in: { box: 'zzzz', sign: 'zzzzz' } },
    { name: 'The missing piece is needed last', in: { box: 'markets', sign: 'streets' } },
    { name: 'Enough letters, but the wrong ones', in: { box: 'aaaaaaaa', sign: 'ab' } },
    { name: 'The letters lie in another order', in: { box: 'odor', sign: 'door' } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 9)) {
    const abc = 'abcdefghijklmnopqrstuvwxyz', few = n > 9 ? abc : abc.slice(0, r.int(2, 6)), sign = [...r.word(n, few)]
    const spare = [...r.word(r.int(1, n > 9 ? n : 3), few)]
    // Half of the time a piece is taken out of the box again
    const box = r.shuffle([...sign, ...spare])
    if (r.chance(0.5)) box.splice(box.indexOf(r.pick(sign)), n > 9 ? 1 : r.int(1, 3))
    return { box: (box.length ? box : [...'a']).slice(0, n > 9 ? n : 12).join(''), sign: sign.join('') }
  },
  worst: (n) => ({ box: 'b'.repeat(Math.floor(n / 2)) + 'a'.repeat(n - Math.floor(n / 2)), sign: 'a'.repeat(n - Math.floor(n / 2)) }),

  approaches: [
    {
      id: 'take-from-the-box',
      name: 'Take piece after piece out of the box',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'For each of the n letters of the sign up to m pieces in the box are looked at. A mark for each piece says whether it is used.',
      idea: [
        'Do it as in the shop. For each letter of the sign go through the box from the front until a piece with this letter turns up that is still free, and take it out.',
        'If the end of the box is reached without a find, the letter is missing and the sign cannot be laid.',
      ],
      right: 'A piece that is taken gets a mark and is not taken again, so every place of the sign gets a piece of its own. Which of several equal pieces is taken does not matter, since they are the same for every later letter. So a search without a find really means that there are too few.',
      use: 'For a handful of letters, or when it matters which piece goes where.',
      views: { sign: { type: 'row', label: 'sign' }, box: { type: 'row', label: 'box' } },
      *steps({ box, sign }) {
        const m = box.length, used = new Set()
        yield { at: 'begin', say: `All ${m === 1 ? 'pieces' : `${m} pieces`} in the box are free.`.replace('All pieces in the box are free.', 'The only piece in the box is free.'), vars: {}, sign: { cells: sign }, box: { cells: box } }
        for (let i = 0; i < sign.length; i++) {
          const c = sign[i], hit = range(0, m).find((k) => box[k] === c && !used.has(k)), passed = range(0, hit ?? m).filter((k) => !used.has(k)), taken = [...used]
          if (hit === undefined) {
            const had = box.split(c).length - 1
            yield { at: ['search', 'missing'], say: `Look for ${c}. ${had ? `The box had ${had === 1 ? 'one' : had}, and ${had === 1 ? 'it is' : 'all are'} used.` : 'There is none in the box.'} The answer is false.`, vars: { i, c }, sign: { cells: sign, at: { i }, tone: { kept: range(0, i), bad: [i] } }, box: { cells: box, tone: { gone: taken, bad: passed } } }
            return false
          }
          used.add(hit)
          yield { at: ['search', 'take'], say: `Look for ${c}. ${passed.length ? `After ${passed.length} other ${passed.length === 1 ? 'piece' : 'pieces'} there is one` : 'The first free piece is one'}, at place ${hit}. Take it out.`, vars: { i, c, k: hit }, sign: { cells: sign, at: { i }, tone: { kept: range(0, i), good: [i] } }, box: { cells: box, at: { k: hit }, tone: { gone: taken, good: [hit], pair: passed } } }
        }
        const left = m - used.size
        yield { at: 'end', say: `Every place of the sign has a piece. ${left ? `${left} ${left === 1 ? 'stays' : 'stay'} in the box.` : 'The box is empty.'} The answer is true.`, vars: {}, sign: { cells: sign, tone: { good: range(0, sign.length) } }, box: { cells: box, tone: { gone: [...used] } } }
        return true
      },
      code: {
        python: `
def can_lay(box, sign):
    used = [False] * len(box)                    #@ begin
    for c in sign:
        k = 0
        while k < len(box) and (used[k] or box[k] != c):    #@ search
            k += 1                               #@ search
        if k == len(box):
            return False                         #@ missing
        used[k] = True                           #@ take
    return True                                  #@ end
`,
        js: `
function canLay(box, sign) {
  const used = new Array(box.length).fill(false);              //@ begin
  for (const c of sign) {
    let k = 0;
    while (k < box.length && (used[k] || box[k] !== c)) k++;   //@ search
    if (k === box.length) {
      return false;                                            //@ missing
    }
    used[k] = true;                                            //@ take
  }
  return true;                                                 //@ end
}
`,
        java: `
class Solution {
  static boolean canLay(String box, String sign) {
    int m = box.length();
    boolean[] used = new boolean[m];                            //@ begin
    for (int i = 0; i < sign.length(); i++) {
      char c = sign.charAt(i);
      int k = 0;
      while (k < m && (used[k] || box.charAt(k) != c)) k++;     //@ search
      if (k == m) {
        return false;                                           //@ missing
      }
      used[k] = true;                                           //@ take
    }
    return true;                                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool canLay(const string& box, const string& sign) {
  size_t m = box.size();
  vector<bool> used(m, false);                          //@ begin
  for (char c : sign) {
    size_t k = 0;
    while (k < m && (used[k] || box[k] != c)) k++;      //@ search
    if (k == m) {
      return false;                                     //@ missing
    }
    used[k] = true;                                     //@ take
  }
  return true;                                          //@ end
}
`,
      },
    },
    {
      id: 'write-a-stock-list',
      name: 'Write a stock list, then cross off',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'The box is read once and the sign once. The stock list has at most 26 lines, however full the box is.',
      idea: [
        'Pieces with the same letter are all alike, so nobody has to know where they lie. It is enough to know how many there are of each.',
        'Go through the box once and write a stock list: this many a, this many b. Then read the sign and take one off the list for each letter. If the list says 0 for a letter that is needed, or does not have it at all, the sign cannot be laid.',
      ],
      right: 'The number on the list is always the number of pieces of this letter that are still free: it starts with all of them and goes down by one with each use. The walk stops exactly when a letter is needed and no free piece is left. If it never stops, every place has got its own piece.',
      use: 'The usual choice. The list can also be written while the letters are still coming in, and one list serves many signs if you copy it each time.',
      views: { box: { type: 'row', label: 'box', index: false }, stock: { type: 'map', label: 'stock: letter → pieces left' }, sign: { type: 'row', label: 'sign' } },
      *steps({ box, sign }) {
        const stock = new Map()
        for (let k = 0; k < box.length; k++) {
          const c = box[k], now = (stock.get(c) ?? 0) + 1
          stock.set(c, now)
          yield { at: 'count', say: `${k ? '' : 'Only the number of each letter matters, so count the box first. '}${now === 1 ? `A new letter, ${c}. Put it on the list with 1.` : `Another ${c}, that makes ${now}.`}`, vars: { c }, box: { cells: box, tone: { gone: range(0, k), now: [k] } }, stock: { pairs: stock, tone: { now: [c] } }, sign: { cells: sign } }
        }
        for (let i = 0; i < sign.length; i++) {
          const c = sign[i], left = stock.get(c) ?? 0, row = (tone) => ({ cells: sign, at: { i }, tone: { kept: range(0, i), [tone]: [i] } })
          if (left === 0) {
            yield { at: ['ask', 'missing'], say: `${i ? '' : 'Now the sign. '}It needs ${i && sign.slice(0, i).includes(c) ? 'another' : 'the letter'} ${c}, but ${stock.has(c) ? 'the list says 0' : `${c} is not on the list`}. The answer is false.`, vars: { c }, box: { cells: box }, stock: { pairs: stock, tone: stock.has(c) ? { bad: [c] } : {} }, sign: row('bad') }
            return false
          }
          stock.set(c, left - 1)
          yield { at: ['ask', 'use'], say: `${i ? '' : 'Now the sign. '}It needs the letter ${c}. The list says ${left}, so use one: ${left - 1} left.`, vars: { c }, box: { cells: box }, stock: { pairs: stock, tone: { good: [c] } }, sign: row('good') }
        }
        yield { at: 'end', say: 'The sign is read to the end and nothing was missing. The answer is true.', vars: {}, box: { cells: box }, stock: { pairs: stock }, sign: { cells: sign, tone: { good: range(0, sign.length) } } }
        return true
      },
      code: {
        python: `
def can_lay(box, sign):
    stock = {}
    for c in box:
        stock[c] = stock.get(c, 0) + 1    #@ count
    for c in sign:
        if stock.get(c, 0) == 0:          #@ ask
            return False                  #@ missing
        stock[c] -= 1                     #@ use
    return True                           #@ end
`,
        js: `
function canLay(box, sign) {
  const stock = new Map();
  for (const c of box) {
    stock.set(c, (stock.get(c) ?? 0) + 1);    //@ count
  }
  for (const c of sign) {
    const left = stock.get(c) ?? 0;           //@ ask
    if (left === 0) {
      return false;                           //@ missing
    }
    stock.set(c, left - 1);                   //@ use
  }
  return true;                                //@ end
}
`,
        java: `
class Solution {
  static boolean canLay(String box, String sign) {
    int[] stock = new int[26];
    for (int i = 0; i < box.length(); i++) {
      stock[box.charAt(i) - 'a']++;           //@ count
    }
    for (int i = 0; i < sign.length(); i++) {
      char c = sign.charAt(i);
      if (stock[c - 'a'] == 0) {              //@ ask
        return false;                         //@ missing
      }
      stock[c - 'a']--;                       //@ use
    }
    return true;                              //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
using namespace std;

bool canLay(const string& box, const string& sign) {
  array<int, 26> stock{};
  for (char c : box) {
    stock[c - 'a']++;                         //@ count
  }
  for (char c : sign) {
    if (stock[c - 'a'] == 0) {                //@ ask
      return false;                           //@ missing
    }
    stock[c - 'a']--;                         //@ use
  }
  return true;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks only whether each letter is in the box',
      js: `
function canLay(box, sign) {
  const there = new Set(box);
  return [...sign].every((c) => there.has(c));
}
`,
    },
    {
      name: 'Wants the box to be used up',
      js: `
function canLay(box, sign) {
  return [...box].sort().join('') === [...sign].sort().join('');
}
`,
    },
    {
      name: 'Takes the letters only in the order of the box',
      js: `
function canLay(box, sign) {
  let k = 0;
  for (const c of sign) {
    while (k < box.length && box[k] !== c) k++;
    if (k === box.length) return false;
    k++;
  }
  return true;
}
`,
    },
    {
      name: 'Compares only the number of letters',
      js: `
function canLay(box, sign) {
  return box.length >= sign.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking whether, not how many', text: 'A set knows that there is a p in the box, but not that there is only one. As soon as the sign needs a letter twice, you need the number.', wrong: 'Asks only whether each letter is in the box', shows: { box: 'planet', sign: 'apple' } },
    { title: 'Expecting an empty box', text: 'Letters may be left over. Comparing the two sorted words answers another question: whether both have exactly the same letters.', wrong: 'Wants the box to be used up', shows: { box: 'spoonteas', sign: 'stoop' } },
    { title: 'Walking through the box only once', text: 'A finger that moves only forward passes pieces that a later letter needs. The order in the box means nothing, so either start from the front each time or count.', wrong: 'Takes the letters only in the order of the box', shows: { box: 'nomel', sign: 'lemon' } },
    { title: 'Testing after taking away', text: 'If you first take one off and then ask whether the list says 0, the last piece already counts as missing. Ask first, or test for less than 0 afterwards.' },
  ],
  questions: [
    { q: 'How do I find out which letters have to be ordered?', a: 'Do not stop at the first missing piece. Let the numbers go below 0, and let a letter that is not on the list start at 0. At the end every letter with a negative number has to be bought, as many times as the number says.' },
    { q: 'Why does the space not grow with the box?', a: 'The list has one line per kind of letter, and there are only 26 kinds. With letters from all scripts of the world it would grow with the number of different letters.' },
    { q: 'Should I count the box or the sign?', a: 'Both work. If the box is huge and the sign short, count the sign and cross off while reading the box. Then you can stop as soon as nothing is missing any more.' },
    { q: 'How often could the sign be laid from one box?', a: 'Count both. For each letter of the sign divide the stock by the need and round down. The smallest of these results is the answer.' },
  ],
}
