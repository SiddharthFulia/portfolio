const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const sum = (list) => list.reduce((a, b) => a + b, 0)
const common = (text, a, b) => { let k = 0; while (Math.max(a, b) + k < text.length && text[a + k] === text[b + k]) k++; return k }
const sortedEndings = (text) => range(0, text.length).sort((a, b) => (text.slice(a) < text.slice(b) ? -1 : 1))

// Endings as lines of a grid. The last column holds a number for each line. A place of null is a line that is still empty.
const picture = (text, order, numbers = [], tone = {}) => ({
  rows: order.map((i, k) => (i === null ? Array(text.length + 1).fill('') : [...text.slice(i), ...Array(i).fill(''), numbers[k] ?? ''])),
  top: [...Array(text.length).fill(''), 'same'], left: order.map((i) => (i === null ? '' : String(i))), tone,
})
const part = (k, from, to) => range(from, to).map((c) => [k, c])
// “arb” to “arbara”: the beginnings of an ending from one length to another
const beginnings = (text, i, from) => {
  const end = text.slice(i), last = end.length
  if (from > last) return ''
  return last === from ? quote(end) : last === from + 1 ? `${quote(end.slice(0, from))} and ${quote(end)}` : `${quote(end.slice(0, from))} to ${quote(end)}`
}

export default {
  rank: 588,
  title: 'How many different pieces has a text',
  known: ['suffix array', 'LCP array'],
  also: ['number of distinct substrings', 'count unique substrings', 'distinct substrings of a string'],
  level: 'hard',
  tags: ['suffix array', 'hash set', 'counting'],
  topics: ['tries', 'sorting'],
  about: 'Count the different texts that can be cut out of a given text as a run of neighbouring letters.',

  task: [
    'A workshop makes rubber stamps. For every piece that can be cut out of a given word it wants one stamp in the box. A piece is a run of neighbouring letters, from a single letter up to the whole word. If the same piece can be cut out at two places, one stamp is enough for both.',
    'You get the `text`. Return how many stamps the box needs, so how many different pieces the text has. The empty piece does not count.',
  ],
  call: {
    name: 'countPieces',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 20000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'barbara' }, out: 21, why: 'There are 28 ways to cut out a piece. But a comes three times, b, r, “ba”, “ar” and “bar” come twice each. That leaves 28 − 7 = 21 different ones.' },
    { in: { text: 'kiwi' }, out: 9, why: 'Of the 10 pieces only the letter i comes twice.' },
    { in: { text: 'mmmmm' }, out: 5, why: 'All pieces of one length are equal here, so each of the lengths 1 to 5 gives one stamp.' },
  ],
  limits: [
    { is: '1 to 20,000 letters from a to z', so: 'Such a text can be cut in 200 million ways. Written out, the pieces would take a trillion letters.' },
  ],
  hints: [
    'Pieces of different lengths are always different. So how would you count those of one length?',
    'Every piece is the beginning of an ending: “rb” begins “rbara”. If you go through the endings one by one, how many of its beginnings are new each time?',
    'It depends only on the ending seen before that shares the most letters with this one. In which order do you go through them, so that you find it without searching?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, box: { type: 'set', label: 'some of the stamps' } },
    *steps({ text }) {
      yield { say: 'You get a text, and you want one stamp for every different piece of it.', text: { cells: text }, box: { cells: [] } }
      yield { say: 'A piece is a run of neighbouring letters. “rba” is one, so it gets a stamp.', text: { cells: text, tone: { good: [2, 3, 4] } }, box: { cells: ['rba'], tone: { good: ['rba'] } } }
      yield { say: '“bar” stands at two places. One stamp is enough for both, so it counts once.', text: { cells: text, tone: { good: [0, 1, 2], pair: [3, 4, 5] } }, box: { cells: ['rba', 'bar'], tone: { good: ['bar'] } } }
      yield { say: '“bb” takes two letters that are not neighbours. That is no piece of the text.', text: { cells: text, tone: { bad: [0, 3] } }, box: { cells: ['rba', 'bar'] } }
      yield { say: 'Single letters and the whole text count as well. Asked for is only the number: 21.', text: { cells: text, tone: { good: range(0, 7) } }, box: { cells: ['rba', 'bar', 'a', 'b', 'r', 'barbara', '15 more'], tone: { good: ['a', 'b', 'r', 'barbara'] } } }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two equal letters', in: { text: 'oo' }, breaks: 'Code that counts only pieces that stand at a single place.', catches: ['Counts a piece at every place where it stands', 'Counts only pieces that stand at a single place'] },
    { name: 'All letters different', in: { text: 'mirage' }, breaks: 'Code that allows letters to be left out in between.', catches: ['Allows letters to be left out in between'] },
    { name: 'A word twice', in: { text: 'cancan' }, breaks: 'Code that compares each ending only with the one a letter shorter.', catches: ['Counts a piece at every place where it stands', 'Compares each ending only with the one a letter shorter', 'Counts only pieces that stand at a single place', 'Allows letters to be left out in between'] },
    { name: 'Two letters in turn', in: { text: 'hahaha' }, breaks: 'Code that counts a piece at every place where it stands.', catches: ['Counts a piece at every place where it stands', 'Compares each ending only with the one a letter shorter', 'Counts only pieces that stand at a single place', 'Allows letters to be left out in between'] },
    { name: 'The same piece far apart', in: { text: 'plumxyzplum' }, breaks: 'Code that compares each ending only with the one a letter shorter, or that allows letters to be left out in between.', catches: ['Counts a piece at every place where it stands', 'Compares each ending only with the one a letter shorter', 'Counts only pieces that stand at a single place', 'Allows letters to be left out in between'] },
    { name: 'A piece three times', in: { text: 'tatatar' }, breaks: 'Code that counts only pieces that stand at a single place, or that counts a piece at every place where it stands.', catches: ['Counts a piece at every place where it stands', 'Compares each ending only with the one a letter shorter', 'Counts only pieces that stand at a single place', 'Allows letters to be left out in between'] },
    { name: 'The first line is shared by all others', in: { text: 'eeeeee' }, breaks: 'Code that counts only pieces that stand at a single place, or that counts a piece at every place where it stands.', catches: ['Counts a piece at every place where it stands', 'Counts only pieces that stand at a single place'] },
    { name: 'All pieces twice but the longest', in: { text: 'abcabdabcabe' }, breaks: 'Code that compares each ending only with the one a letter shorter, or that allows letters to be left out in between.', catches: ['Counts a piece at every place where it stands', 'Compares each ending only with the one a letter shorter', 'Counts only pieces that stand at a single place', 'Allows letters to be left out in between'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Ways that are right but too slow. “Collect the pieces of each length in a set” and “Which beginnings does each ending bring” run out of time here in some languages.', catches: ['length-by-length', 'new-beginnings: python', 'Counts a piece at every place where it stands', 'Compares each ending only with the one a letter shorter', 'Allows letters to be left out in between'], near: ['new-beginnings: js'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: '“Collect the pieces of each length in a set” and “Which beginnings does each ending bring” run out of time here in some languages.', catches: ['length-by-length', 'new-beginnings: python', 'Counts a piece at every place where it stands'], near: ['new-beginnings: js'] },
  ],
  random(r, n = r.int(1, 7)) {
    const piece = r.word(r.int(1, n > 20 ? 200 : 3), n > 20 ? 'abcde' : 'abc')
    let text = ''
    while (text.length < n) text += r.chance(0.6) ? piece : r.word(r.int(1, n > 20 ? 60 : 3), 'abcd')
    return { text: text.slice(0, n) }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'length-by-length',
      name: 'Collect the pieces of each length in a set',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n² / 2 pieces, and to put one into the set all its letters are read, up to n. The set holds one length at a time, that is up to n pieces of up to n letters.',
      idea: 'Take one length after the other. Cut out the piece of this length at every place and put it into a set, which keeps equal ones only once. The size of the set is the number of different pieces of this length. Add up all lengths.',
      right: 'Every piece has a length and a place where it begins, and all pairs of these are gone through. Two pieces of different lengths are never equal, so nothing is counted in two of the sets. Inside one set equal pieces fall together.',
      use: 'For texts up to a few hundred letters, and to check the faster ways.',
      views: { text: { type: 'row', label: 'text' }, pieces: { type: 'items', label: 'pieces of this length, from left to right' } },
      *steps({ text }) {
        const n = text.length
        let count = 0
        yield { at: 'begin', say: 'Wanted is the number of different pieces. Pieces of different lengths are never equal, so count each length on its own.', vars: { count }, text: { cells: text }, pieces: { cells: [] } }
        for (let length = 1; length <= n; length++) {
          const all = range(0, n - length + 1).map((i) => text.slice(i, i + length)), fresh = range(0, all.length).filter((i) => all.indexOf(all[i]) === i), twice = all.length - fresh.length
          count += fresh.length
          const again = twice ? all[all.findIndex((x, i) => all.indexOf(x) < i)] : ''
          yield { at: ['cut', 'add'], say: `Length ${length}: ${all.length === 1 ? 'only one piece fits, the whole text' : `${all.length} pieces, ${twice ? `but ${quote(again)}${twice > 1 ? ' and others have' : ' has'} been there before. ${fresh.length} ${fresh.length === 1 ? 'is' : 'are'} different` : 'all different'}`}. That makes ${count}.`, vars: { length, count }, text: { cells: text, span: { 'first piece': [0, length - 1] } }, pieces: { cells: all, tone: { good: fresh, gone: range(0, all.length).filter((i) => !fresh.includes(i)) } } }
        }
        yield { at: 'end', say: `${count} different pieces. Nearly all letters were read many times, since each longer piece holds the shorter ones.`, vars: { count }, text: { cells: text, span: {} }, pieces: { cells: [text] } }
        return count
      },
      code: {
        python: `
def count_pieces(text):
    n, count = len(text), 0                               #@ begin
    for length in range(1, n + 1):
        pieces = set()
        for i in range(n - length + 1):
            pieces.add(text[i:i + length])                #@ cut
        count += len(pieces)                              #@ add
    return count                                          #@ end
`,
        js: `
function countPieces(text) {
  const n = text.length;
  let count = 0;                                          //@ begin
  for (let length = 1; length <= n; length++) {
    const pieces = new Set();
    for (let i = 0; i + length <= n; i++) {
      pieces.add(text.slice(i, i + length));              //@ cut
    }
    count += pieces.size;                                 //@ add
  }
  return count;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countPieces(String text) {
    int n = text.length(), count = 0;                     //@ begin
    for (int length = 1; length <= n; length++) {
      Set<String> pieces = new HashSet<>();
      for (int i = 0; i + length <= n; i++) {
        pieces.add(text.substring(i, i + length));        //@ cut
      }
      count += pieces.size();                             //@ add
    }
    return count;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

int countPieces(const string& text) {
  int n = text.size(), count = 0;                         //@ begin
  for (int length = 1; length <= n; length++) {
    unordered_set<string> pieces;
    for (int i = 0; i + length <= n; i++) {
      pieces.insert(text.substr(i, length));              //@ cut
    }
    count += pieces.size();                               //@ add
  }
  return count;                                           //@ end
}
`,
      },
    },
    {
      id: 'new-beginnings',
      name: 'Which beginnings does each ending bring',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each ending is held against all shorter ones, about n² / 2 pairs. A pair takes one step, because the number of the pair one letter further on is known.',
      idea: [
        'A piece begins at some place, so it is the beginning of the ending from there. An ending with 6 letters has 6 beginnings. Go through the endings from the shortest to the longest and count only beginnings that have not been there yet.',
        'If the beginning with 3 letters has been there, those with 1 and 2 letters have been too. So one number says it all: the most letters that this ending shares with one that was there before. All longer beginnings are new.',
        'Two endings share one letter more than the same two without their first letter, if these first letters are equal, and none otherwise. So keep in `same[j]` what the current ending shares with the one from j, and take the new value from the old one of j + 1.',
      ],
      right: 'A beginning has been there before exactly if some earlier ending begins with it, so if it shares at least that many letters with this one. The largest shared number is therefore the border between known and new. Every piece is counted once, at the first ending that begins with it.',
      use: 'For some thousand letters, when the sorting is too much to write. It needs one list and no set at all.',
      views: { lines: { type: 'grid', label: 'endings so far, on the left where they start' } },
      *steps({ text }) {
        const n = text.length, order = Array(n).fill(null), green = [], seen = []
        let same = Array(n + 1).fill(0), count = 0
        yield { at: 'begin', say: `Every piece is the beginning of an ending${n > 2 ? `, as ${quote(text.slice(1, n - 1))} is of ${quote(text.slice(1))}` : ''}. So take the endings, the shortest first, and count their new beginnings.`, vars: { count }, lines: picture(text, order) }
        for (let i = n - 1; i >= 0; i--) {
          const next = Array(n + 1).fill(0)
          for (let j = i + 1; j < n; j++) next[j] = text[i] === text[j] ? same[j + 1] + 1 : 0
          same = next
          const known = Math.max(0, ...same.slice(i + 1, n)), fresh = n - i - known, k = n - 1 - i, partner = known ? n - 1 - range(i + 1, n).find((j) => same[j] === known) : null
          order[k] = i
          count += fresh
          const free = ([a, b]) => !(a === partner && b < known), keep = green.filter(free), faint = seen.filter(free)
          green.push(...part(k, known, n - i))
          seen.push(...part(k, 0, known))
          const numbers = order.map((j, q) => (q < k ? same[j] : ''))
          const say = k === 0 ? `${quote(text.slice(i))}: nothing was there before, so this first piece is new.`
            : known ? `${quote(text.slice(i))} shares the most with ${quote(text.slice(order[partner]))}: ${known === 1 ? 'one letter' : `${known} letters`}. So ${known === 1 ? `${quote(text[i])} is` : `the first ${known} beginnings are`} known. New: ${beginnings(text, i, known + 1)}, that is ${fresh}.`
              : `${quote(text.slice(i))} shares nothing with the endings before. ${fresh === 2 ? 'Both' : `All ${fresh}`} beginnings are new: ${beginnings(text, i, 1)}.`
          yield { at: k ? ['same', 'known', 'new'] : 'new', say, vars: { i, known, count }, lines: picture(text, order, numbers, { good: [...keep, ...part(k, known, n - i)], pair: [...part(k, 0, known), ...(known ? part(partner, 0, known) : [])], gone: faint }) }
        }
        yield { at: 'end', say: `Each green letter stands for one piece: the line from its front up to this letter. ${count} green letters, so ${count} pieces.`, vars: { count }, lines: picture(text, order, [], { good: green, gone: seen }) }
        return count
      },
      code: {
        python: `
def count_pieces(text):
    n, count = len(text), 0
    same = [0] * (n + 1)                                  #@ begin
    for i in range(n - 1, -1, -1):
        known = 0
        for j in range(i + 1, n):
            same[j] = same[j + 1] + 1 if text[i] == text[j] else 0   #@ same
            known = max(known, same[j])                   #@ known
        count += n - i - known                            #@ new
    return count                                          #@ end
`,
        js: `
function countPieces(text) {
  const n = text.length;
  const same = new Array(n + 1).fill(0);                  //@ begin
  let count = 0;
  for (let i = n - 1; i >= 0; i--) {
    let known = 0;
    for (let j = i + 1; j < n; j++) {
      same[j] = text[i] === text[j] ? same[j + 1] + 1 : 0;   //@ same
      if (same[j] > known) known = same[j];               //@ known
    }
    count += n - i - known;                               //@ new
  }
  return count;                                           //@ end
}
`,
        java: `
class Solution {
  static int countPieces(String text) {
    int n = text.length(), count = 0;
    int[] same = new int[n + 1];                          //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int known = 0;
      for (int j = i + 1; j < n; j++) {
        same[j] = text.charAt(i) == text.charAt(j) ? same[j + 1] + 1 : 0;   //@ same
        known = Math.max(known, same[j]);                 //@ known
      }
      count += n - i - known;                             //@ new
    }
    return count;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int countPieces(const string& text) {
  int n = text.size(), count = 0;
  vector<int> same(n + 1, 0);                             //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int known = 0;
    for (int j = i + 1; j < n; j++) {
      same[j] = text[i] == text[j] ? same[j + 1] + 1 : 0;   //@ same
      known = max(known, same[j]);                        //@ known
    }
    count += n - i - known;                               //@ new
  }
  return count;                                           //@ end
}
`,
      },
    },
    {
      id: 'sorted-endings',
      name: 'Sort the endings, then look one line up',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'Sorting takes nearly all of it: about log n rounds, each sorts n numbers. The common letters of neighbours take one walk over the text, and adding up one over the lines.',
      idea: [
        'The search for the ending that shares the most is what costs time. Put all endings into dictionary order first. Endings that begin alike then stand next to each other, and the best partner is the line directly above.',
        'So each line brings as many new pieces as it is longer than what it shares with the line above. Add that up over all lines.',
        'Both parts are problems of their own here: how to sort all endings of a text by ranks for 1, 2, 4, 8 letters, and how to get the common beginnings of all neighbours in one walk. The code holds both in short form.',
      ],
      right: 'Take any line further up. Between it and the current line the list is sorted, so every line in between begins with all letters that these two share. So the line directly above shares at least as much, and no beginning longer than that has been there. Each piece is counted once, in the first line that begins with it.',
      use: 'For long texts. The sorted endings also help with other questions about the same text, such as searching a word in it.',
      views: { lines: { type: 'grid', label: 'sorted endings, on the left where they start' } },
      *steps({ text }) {
        const n = text.length, order = sortedEndings(text), same = order.map((i, k) => (k ? common(text, i, order[k - 1]) : 0)), green = []
        let count = 0, told = false
        yield { at: 'sort', say: 'Every piece is the beginning of an ending. In dictionary order, endings that begin alike stand next to each other.', vars: {}, lines: picture(text, order) }
        yield { at: 'same', say: 'Count for every line how many letters it shares with the line above. These beginnings are known already, so they are faint here.', vars: {}, lines: picture(text, order, same, { gone: order.flatMap((_, k) => part(k, 0, same[k])) }) }
        const faint = (from) => range(from, n).flatMap((k) => part(k, 0, same[k]))
        for (let k = 0; k < n; k++) {
          const i = order[k], fresh = n - i - same[k], up = range(0, k - 1).findLast((q) => same[k] > 1 && common(text, i, order[q]) > 0)
          count += fresh
          const above = part(k - 1, 0, same[k]), taken = new Set(above.map(String)), keep = green.filter((c) => !taken.has(String(c)))
          green.push(...part(k, same[k], n - i))
          const further = !told && up !== undefined && k ? ` Further up, ${quote(text.slice(order[up]))} shares only ${common(text, i, order[up])}.` : ''
          if (further) told = true
          const say = !k ? `${quote(text.slice(i))} is the first line, so nothing is known. ${fresh === 1 ? 'Its one beginning is' : `${fresh === 2 ? 'Both' : `All ${fresh}`} beginnings are`} new: ${beginnings(text, i, 1)}.`
            : same[k] ? `${quote(text.slice(i))} shares ${quote(text.slice(i, i + same[k]))} with the line above.${further} New: ${beginnings(text, i, same[k] + 1)}, that is ${fresh}.`
              : `${quote(text.slice(i))} shares nothing with the line above, so ${fresh === 1 ? 'its one beginning is' : `${fresh === 2 ? 'both' : `all ${fresh}`} beginnings are`} new: ${beginnings(text, i, 1)}.`
          yield { at: 'new', say, vars: { k, count }, lines: picture(text, order, same, { good: [...keep, ...part(k, same[k], n - i)], pair: [...above, ...part(k, 0, same[k])], gone: [...faint(k + 1), ...range(0, k).flatMap((q) => part(q, 0, same[q])).filter((c) => !taken.has(String(c)))] }) }
        }
        yield { at: 'end', say: `All letters of all endings are ${n * (n + 1) / 2}, and ${sum(same)} of them ${sum(same) === 1 ? 'is' : 'are'} shared with the line above. So ${count} different pieces, one for each green letter.`, vars: { count }, lines: picture(text, order, same, { good: green, gone: faint(0) }) }
        return count
      },
      code: {
        python: `
def sort_endings(text):
    n, size = len(text), 1
    rank = [ord(letter) for letter in text]
    while True:
        after = rank[size:] + [0] * size
        keys = [(r * (n + 200) + a) * n + i
                for i, (r, a) in enumerate(zip(rank, after))]
        keys.sort()
        groups, last = 0, -1
        for key in keys:
            groups += key // n != last
            last = key // n
            rank[key % n] = groups
        if groups == n:
            return [key % n for key in keys]
        size *= 2


def common_beginnings(text, order):
    n, same = len(text), 0
    line, shared = [0] * n, [0] * n
    for k, i in enumerate(order):
        line[i] = k
    for i in range(n):
        if line[i] > 0:
            j = order[line[i] - 1]
            while max(i, j) + same < n and text[i + same] == text[j + same]:
                same += 1
            shared[line[i]] = same
            same = max(0, same - 1)
    return shared


def count_pieces(text):
    order = sort_endings(text)                            #@ sort
    same = common_beginnings(text, order)                 #@ same
    count = 0
    for k, i in enumerate(order):
        count += len(text) - i - same[k]                  #@ new
    return count                                          #@ end
`,
        js: `
function sortEndings(text) {
  const n = text.length;
  const rank = Array.from(text, (letter) => letter.charCodeAt(0));
  for (let size = 1; ; size *= 2) {
    const keys = rank.map((r, i) => {
      const after = i + size < n ? rank[i + size] : 0;
      return (r * (n + 200) + after) * n + i;
    });
    keys.sort((a, b) => a - b);
    let groups = 0, last = -1;
    for (const key of keys) {
      const pair = Math.floor(key / n);
      if (pair !== last) groups++;
      last = pair;
      rank[key % n] = groups;
    }
    if (groups === n) return keys.map((key) => key % n);
  }
}

function commonBeginnings(text, order) {
  const n = text.length, line = [], shared = new Array(n).fill(0);
  order.forEach((i, k) => { line[i] = k; });
  let same = 0;
  for (let i = 0; i < n; i++) {
    if (line[i] === 0) continue;
    const j = order[line[i] - 1];
    while (Math.max(i, j) + same < n && text[i + same] === text[j + same]) same++;
    shared[line[i]] = same;
    same = Math.max(0, same - 1);
  }
  return shared;
}

function countPieces(text) {
  const order = sortEndings(text);                        //@ sort
  const same = commonBeginnings(text, order);             //@ same
  let count = 0;
  for (let k = 0; k < order.length; k++) {
    count += text.length - order[k] - same[k];            //@ new
  }
  return count;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortEndings(String text) {
    int n = text.length();
    long[] rank = text.chars().asLongStream().toArray(), keys = new long[n];
    for (int size = 1; ; size *= 2) {
      for (int i = 0; i < n; i++) {
        long after = i + size < n ? rank[i + size] : 0;
        keys[i] = (rank[i] * (n + 200) + after) * n + i;
      }
      Arrays.sort(keys);
      long groups = 0, last = -1;
      for (long key : keys) {
        if (key / n != last) groups++;
        last = key / n;
        rank[(int) (key % n)] = groups;
      }
      if (groups == n) break;
    }
    return Arrays.stream(keys).mapToInt(key -> (int) (key % n)).toArray();
  }

  static int[] commonBeginnings(String text, int[] order) {
    int n = text.length(), same = 0;
    int[] line = new int[n], shared = new int[n];
    for (int k = 0; k < n; k++) line[order[k]] = k;
    for (int i = 0; i < n; i++) {
      if (line[i] == 0) continue;
      int j = order[line[i] - 1], most = n - Math.max(i, j);
      while (same < most && text.charAt(i + same) == text.charAt(j + same)) same++;
      shared[line[i]] = same;
      same = Math.max(0, same - 1);
    }
    return shared;
  }

  static int countPieces(String text) {
    int[] order = sortEndings(text);                      //@ sort
    int[] same = commonBeginnings(text, order);           //@ same
    int count = 0;
    for (int k = 0; k < order.length; k++) {
      count += text.length() - order[k] - same[k];        //@ new
    }
    return count;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> sortEndings(const string& text) {
  long long n = text.size();
  vector<long long> rank(text.begin(), text.end()), keys(n);
  for (int size = 1; ; size *= 2) {
    for (int i = 0; i < n; i++) {
      long long after = i + size < n ? rank[i + size] : 0;
      keys[i] = (rank[i] * (n + 200) + after) * n + i;
    }
    sort(keys.begin(), keys.end());
    long long groups = 0, last = -1;
    for (long long key : keys) {
      if (key / n != last) groups++;
      last = key / n;
      rank[key % n] = groups;
    }
    if (groups == n) break;
  }
  vector<int> order;
  for (long long key : keys) order.push_back(key % n);
  return order;
}

vector<int> commonBeginnings(const string& text, const vector<int>& order) {
  int n = text.size(), same = 0;
  vector<int> line(n), shared(n, 0);
  for (int k = 0; k < n; k++) line[order[k]] = k;
  for (int i = 0; i < n; i++) {
    if (line[i] == 0) continue;
    int j = order[line[i] - 1];
    while (max(i, j) + same < n && text[i + same] == text[j + same]) same++;
    shared[line[i]] = same;
    same = max(0, same - 1);
  }
  return shared;
}

int countPieces(const string& text) {
  vector<int> order = sortEndings(text);                  //@ sort
  vector<int> same = commonBeginnings(text, order);       //@ same
  int n = text.size(), count = 0;
  for (int k = 0; k < n; k++) {
    count += n - order[k] - same[k];                      //@ new
  }
  return count;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a piece at every place where it stands',
      js: `
function countPieces(text) {
  return text.length * (text.length + 1) / 2;
}
`,
    },
    {
      name: 'Compares each ending only with the one a letter shorter',
      js: `
function countPieces(text) {
  const n = text.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    let same = 0;
    while (i + 1 + same < n && text[i + same] === text[i + 1 + same]) same++;
    count += n - i - same;
  }
  return count;
}
`,
    },
    {
      name: 'Counts only pieces that stand at a single place',
      js: `
function countPieces(text) {
  const n = text.length;
  let count = 0;
  for (let length = 1; length <= n; length++) {
    const times = new Map();
    for (let i = 0; i + length <= n; i++) {
      const piece = text.slice(i, i + length);
      times.set(piece, (times.get(piece) ?? 0) + 1);
    }
    for (const t of times.values()) if (t === 1) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Allows letters to be left out in between',
      js: `
function countPieces(text) {
  const last = {};
  let total = 1;
  for (const x of text) {
    const before = last[x] ?? 0;
    last[x] = total;
    total = 2 * total - before;
  }
  return total - 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting places instead of pieces', text: 'n letters can be cut in n(n + 1) / 2 ways. That is only the answer if no letter occurs twice. In “noon” there are 10 ways, but o and n come out twice each.', wrong: 'Counts a piece at every place where it stands', shows: { text: 'noon' } },
    { title: 'Looking at the next ending without sorting', text: 'The neighbour is the best partner only in dictionary order. In the order of the text “baba” stands next to “aba” and shares nothing with it. That it begins with all of “ba” is overlooked, so b and “ba” are counted twice.', wrong: 'Compares each ending only with the one a letter shorter', shows: { text: 'baba' } },
    { title: 'Taking “different” for “only once”', text: 'A piece that occurs twice still needs one stamp. Only the second one is saved. In “zzz” the pieces z and “zz” both occur twice or more, and still the answer is 3.', wrong: 'Counts only pieces that stand at a single place', shows: { text: 'zzz' } },
    { title: 'Leaving letters out', text: 'A piece is a run of neighbours. “kw” is no piece of “kiwi”, and in “tea” the letters t and a do not form one either. With gaps allowed the numbers get much larger: that is another question, about selections.', wrong: 'Allows letters to be left out in between', shows: { text: 'tea' } },
    { title: 'Keeping all pieces at once', text: 'A text of 20,000 letters has up to 200 million pieces with 6,700 letters on average. No memory holds them. The fast way never writes a piece down, it only counts how many begin in each line.' },
  ],
  questions: [
    { q: 'What is the largest number a text of n letters can reach?', a: 'n(n + 1) / 2, if all letters are different. With the letters a to z that works up to 26 letters. In longer texts some letter comes twice, and that is at least one piece less.' },
    { q: 'What does this have to do with a tree of all endings?', a: 'Put all endings into a trie, a tree in which each step down is one letter. Every node except the top one then stands for one different piece. The sorted lines are this tree read from top to bottom, and each green letter is a node that was not there yet. The tree itself needs up to n² / 2 nodes.' },
    { q: 'Is there a linear method?', a: 'Yes, the suffix automaton. It is a small network of at most 2n states that accepts every piece of the text. It grows letter by letter, and with each new letter it shows directly how many new pieces that letter brings.' },
    { q: 'How do I find the k-th piece in dictionary order?', a: 'Go through the sorted endings and subtract the number of new pieces of each line from k, until it would fall to zero or below. The piece is a beginning of this line, because the new pieces come in dictionary order.' },
    { q: 'What does the number tell about a text?', a: 'How much it repeats itself. If it is far below n(n + 1) / 2, long pieces occur again and again, and the text can be stored in little space.' },
  ],
  related: ['common-beginnings-of-sorted-endings', 'sort-all-endings-of-a-text', 'find-many-words-in-one-walk'],
}
