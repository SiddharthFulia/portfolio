const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const lettersOf = (words) => [...new Set(words.join(''))]
// Where two words differ for the first time. null: one is the beginning of the other.
const firstDifference = (one, two) => { for (let i = 0; i < one.length && i < two.length; i++) if (one[i] !== two[i]) return i; return null }
const holds = (one, two, order) => { const i = firstDifference(one, two); return i === null ? one.length <= two.length : order.indexOf(one[i]) < order.indexOf(two[i]) }
const isSortedBy = (words, order) => words.every((w, i) => !i || holds(words[i - 1], w, order))
const byAlphabet = (order) => (a, b) => { const i = firstDifference(a, b); return i === null ? a.length - b.length : order.indexOf(a[i]) - order.indexOf(b[i]) }
const spots = (letters) => (letters.join('') === 'anter' ? { pos: [[0, 0], [1, 0], [0.5, 0.5], [2, 0], [1.5, 0.5]] } : {})
const rowsOf = (words) => words.map((w) => [...w])
const inWords = (say, words, letters, arrows, more = {}) => ({ say, words: { rows: rowsOf(words), tone: more.words ?? {} }, letters: { nodes: letters, edges: arrows, ...spots(letters), tone: more.tone ?? {}, paths: more.paths ?? {} } })

export default {
  rank: 296,
  title: 'Order of the letters from sorted words',
  known: ['topological sort', "Kahn's algorithm"],
  also: ['alien dictionary', 'unknown alphabet', 'alphabet from a sorted word list'],
  level: 'hard',
  tags: ['topological order', 'graph', 'depth-first search', 'backtracking'],
  topics: ['topological-sort', 'graphs', 'graph-traversal'],
  about: 'The code words of a club are sorted, but by an alphabet of its own. Work out an order of the letters that explains the list.',

  task: [
    'A secret club writes with the small letters from a to z, but its alphabet has them in another order. The list `words` holds its code words, sorted by this alphabet the way a dictionary is: the first letter that differs decides, and a word stands before all longer words that begin with it.',
    'Return a text with every letter that occurs in the words, each once, in an order that fits the list. If several orders fit, any of them is right. If no order can explain the list, return an empty text.',
  ],
  call: {
    name: 'letterOrder',
    takes: { words: { type: 'string[]', label: 'Code words, sorted by the club', least: 1, upTo: 10000, most: 6 } },
    gives: 'string',
    valid({ words }) {
      if (words.some((w) => !/^[a-z]{1,20}$/.test(w))) return 'Each word has 1 to 20 small letters from a to z.'
    },
  },
  examples: [
    { in: { words: ['ant', 'neat', 'near', 'eat'] }, out: 'atnre', why: 'a comes before n, t before r, and n before e. The order atnre fits, and so do anetr and eight others.' },
    { in: { words: ['sunny', 'sun'] }, out: '', why: 'A word stands before every longer word that begins with it, in any alphabet. Here it is the other way round.' },
    { in: { words: ['top', 'pot', 'tip'] }, out: '', why: 'The first two words say t before p, the last two say p before t. No alphabet can do both.' },
    { in: { words: ['moon', 'mood'] }, out: 'mond', why: 'All we learn is that n comes before d. The letters m and o may stand anywhere, but they may not be missing.' },
  ],
  limits: [
    { is: '1 to 10,000 words', so: 'Comparing each word with every other one would be 50 million pairs. Neighbours are enough.' },
    { is: '1 to 20 letters in each word', met: ({ words }) => words.some((w) => w.length === 20) },
    { is: 'Up to 26 different letters', so: 'They can be put in order in more than 10²⁶ ways, far too many to try.', met: ({ words }) => lettersOf(words).length === 26 },
  ],
  hints: [
    'Take two words that follow each other. Which single letter of each decides why the first one stands first?',
    'Each pair of neighbours tells at most one thing: this letter comes before that one. Draw it as an arrow between the two letters.',
    'Which letter can come first in the alphabet? One that no arrow leads to. What changes when you have written it down?',
  ],
  asks: {
    views: { words: { type: 'grid', label: 'the list of the club' }, letters: { type: 'graph', label: 'what comes before what', directed: true } },
    *steps({ words }) {
      const letters = lettersOf(words), a = letters.indexOf('a'), n = letters.indexOf('n'), t = letters.indexOf('t'), e = letters.indexOf('e'), r = letters.indexOf('r')
      yield inWords('Four code words, sorted by an alphabet we do not know. Wanted is an order of its letters a, n, t, e and r that explains this list.', words, letters, [])
      yield inWords('ant stands before neat. They differ at the first letter, so in this alphabet a comes before n.', words, letters, [[a, n]], { words: { good: [[0, 0], [1, 0]] }, paths: { good: [[a, n]] } })
      yield inWords('The letters after it say nothing. That t stands above a here does not mean that t comes before a.', words, letters, [[a, n]], { words: { good: [[0, 0], [1, 0]], bad: [[0, 1], [0, 2], [1, 1], [1, 2], [1, 3]] } })
      yield inWords('neat and near are the same up to the last letter. That one decides: t comes before r.', words, letters, [[a, n], [t, r]], { words: { gone: [[1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], good: [[1, 3], [2, 3]] }, paths: { good: [[t, r]] } })
      yield inWords('near and eat say that n comes before e. More than these three things nobody can know.', words, letters, [[a, n], [t, r], [n, e]], { words: { good: [[2, 0], [3, 0]] }, paths: { good: [[n, e]] } })
      yield inWords('The answer is any order that keeps all three, such as atnre. If there is none, it is an empty text.', words, letters, [[a, n], [t, r], [n, e]], { tone: { good: [0, 1, 2, 3, 4] }, paths: { good: [[a, n], [t, r], [n, e]] } })
    },
  },
  cases: [
    { name: 'A single word', in: { words: ['hello'] } },
    { name: 'The same word twice', in: { words: ['bee', 'bee'] } },
    { name: 'A word and a longer one', in: { words: ['sea', 'seal', 'seat'] } },
    { name: 'The shorter word comes too late', in: { words: ['cab', 'cat', 'ca'] } },
    { name: 'A circle of three letters', in: { words: ['w', 'x', 'y', 'z', 'x'] } },
    { name: 'A circle deep inside the words', in: { words: ['db', 'ab', 'ac', 'ba', 'bc', 'cb', 'ca'] } },
    { name: 'The order is backwards', in: { words: ['e', 'd', 'c', 'b', 'a'] } },
    { name: 'The same thing is said twice', in: { words: ['aa', 'ab', 'ba', 'bb'] } },
    { name: 'Longest words', in: { words: ['abababababababababab', 'ababababababababaaab'] } },
  ],
  large: [10000],
  random(r, n = r.int(2, 6)) {
    const size = n > 6 ? 26 : r.int(2, 5), hidden = r.shuffle([...'abcdefghijklmnopqrstuvwxyz'].slice(0, size)).join('')
    const words = r.list(n, () => r.word(n > 6 ? r.int(1, 10) : r.int(1, 3), hidden)).sort(byAlphabet(hidden))
    if (n <= 6 && r.chance(0.3)) { const i = r.int(0, n - 2); [words[i], words[i + 1]] = [words[i + 1], words[i]] }
    return { words }
  },
  // Four letters that count up in a hidden alphabet: all 26 letters, and only one order fits
  worst(n) {
    const hidden = 'qwertyuiopasdfghjklzxcvbnm'
    return { words: Array.from({ length: n }, (_, i) => { let x = Math.floor((i * 26 ** 4) / n), w = ''; for (let k = 0; k < 4; k++) { w = hidden[x % 26] + w; x = Math.floor(x / 26) } return w }) }
  },
  same(got, want, { words }) {
    if (typeof got !== 'string' || want === '') return got === want
    const letters = lettersOf(words)
    return got.length === letters.length && letters.every((c) => got.includes(c)) && isSortedBy(words, got)
  },

  approaches: [
    {
      id: 'every-alphabet',
      name: 'Try every alphabet',
      time: 'O(S · a!)', space: 'O(a)',
      cost: 'S is the number of letters in all words, a the number of different letters. These can be ordered in 1 · 2 · … · a ways (a!). That is 120 for five letters and over 3 million for ten.',
      idea: [
        'Write the letters down in every possible order. For each one check the list: does every word stand before the next one if this is the alphabet?',
        'For two words, find the first place where they differ. The letter of the first word has to come earlier in the alphabet. If they do not differ anywhere, the first word must not be the longer one. The first alphabet that passes all pairs is an answer.',
      ],
      right: 'Every order of the letters gets its turn, so one that fits cannot be missed. It is enough to compare neighbours: if the first word stands before the second and the second before the third, then the first stands before the third too. If no order passes, there is none.',
      use: 'Up to about eight letters. It is also a good check for the faster ways, because it does nothing but read the task.',
      views: { words: { type: 'grid', label: 'the list of the club' }, order: { type: 'row', label: 'the alphabet that is tried', index: false } },
      *steps({ words }) {
        const letters = lettersOf(words).sort(), a = letters.length, rows = rowsOf(words), SHOWN = 24
        const draw = (at, say, vars, order, tone = {}, marks = {}) => ({ at, say, vars, words: { rows, tone }, order: { cells: order, tone: marks } })
        yield draw('begin', `Wanted is an order of the letters ${list(letters)} that explains the list. Try them all, beginning with the usual one.`, {}, letters)
        let tried = 0
        const orders = function* (front, rest) { if (!rest.length) yield front; for (const c of rest) yield* orders([...front, c], rest.filter((x) => x !== c)) }
        for (const order of orders([], letters)) {
          tried++
          const w = words.findIndex((two, k) => k && !holds(words[k - 1], two, order))
          if (w < 0) {
            yield draw('found', `Alphabet ${order.join('')}: every word stands before the next one. This order explains the list, so it is an answer.`, { tried }, order, {}, { good: order.map((_, k) => k) })
            return order.join('')
          }
          if (tried > SHOWN) continue
          const one = words[w - 1], two = words[w], i = firstDifference(one, two)
          yield i === null
            ? draw('check', `Alphabet ${order.join('')}: ${one} stands before ${two}, though ${two} is its beginning. That is wrong in every alphabet.`, { tried }, order, { bad: [...one].map((_, k) => [w - 1, k]) })
            : draw('check', `Alphabet ${order.join('')}: ${one} before ${two} needs ${one[i]} before ${two[i]}, but here ${two[i]} comes first. Rejected.`, { tried }, order, { bad: [[w - 1, i], [w, i]] }, { bad: [order.indexOf(one[i]), order.indexOf(two[i])] })
        }
        yield draw('none', `${tried > SHOWN ? `The other ${tried - SHOWN} orders fail in the same way. ` : ''}All ${tried} orders of the ${a} letters are tried, and none explains the list. The answer is an empty text.`, { tried }, letters)
        return ''
      },
      code: {
        python: `
from itertools import permutations

def letter_order(words):
    letters = sorted(set("".join(words)))          #@ begin

    def explains(order):
        place = {c: i for i, c in enumerate(order)}
        for one, two in zip(words, words[1:]):
            i = 0
            while i < len(one) and i < len(two) and one[i] == two[i]:
                i += 1
            if i == len(one):
                continue
            if i == len(two) or place[one[i]] > place[two[i]]:   #@ check
                return False                       #@ check
        return True

    for order in permutations(letters):
        if explains(order):
            return "".join(order)                  #@ found
    return ""                                      #@ none
`,
        js: `
function letterOrder(words) {
  const letters = [...new Set(words.join(""))].sort();   //@ begin

  function explains(order) {
    const place = new Map(order.map((c, i) => [c, i]));
    for (let w = 1; w < words.length; w++) {
      const one = words[w - 1], two = words[w];
      let i = 0;
      while (i < one.length && i < two.length && one[i] === two[i]) i++;
      if (i === one.length) continue;
      if (i === two.length || place.get(one[i]) > place.get(two[i])) return false;   //@ check
    }
    return true;
  }

  function tryAll(order, rest) {
    if (rest.length === 0) return explains(order) ? order.join("") : null;   //@ found
    for (const c of rest) {
      const found = tryAll([...order, c], rest.filter((x) => x !== c));
      if (found !== null) return found;
    }
    return null;
  }

  return tryAll([], letters) ?? "";                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean explains(String[] words, String order) {
    for (int w = 1; w < words.length; w++) {
      String one = words[w - 1], two = words[w];
      int i = 0;
      while (i < one.length() && i < two.length() && one.charAt(i) == two.charAt(i)) i++;
      if (i == one.length()) continue;
      if (i == two.length()) return false;               //@ check
      if (order.indexOf(one.charAt(i)) > order.indexOf(two.charAt(i))) return false;   //@ check
    }
    return true;
  }

  static String tryAll(String[] words, String order, String rest) {
    if (rest.isEmpty()) return explains(words, order) ? order : null;   //@ found
    for (int i = 0; i < rest.length(); i++) {
      String left = rest.substring(0, i) + rest.substring(i + 1);
      String found = tryAll(words, order + rest.charAt(i), left);
      if (found != null) return found;
    }
    return null;
  }

  static String letterOrder(String[] words) {
    TreeSet<Character> letters = new TreeSet<>();        //@ begin
    for (String word : words) for (char c : word.toCharArray()) letters.add(c);
    StringBuilder all = new StringBuilder();
    for (char c : letters) all.append(c);
    String found = tryAll(words, "", all.toString());
    return found == null ? "" : found;                   //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <string>
#include <vector>
using namespace std;

bool explains(const vector<string>& words, const string& order) {
  for (size_t w = 1; w < words.size(); w++) {
    const string &one = words[w - 1], &two = words[w];
    size_t i = 0;
    while (i < one.size() && i < two.size() && one[i] == two[i]) i++;
    if (i == one.size()) continue;
    if (i == two.size()) return false;                   //@ check
    if (order.find(one[i]) > order.find(two[i])) return false;   //@ check
  }
  return true;
}

string letterOrder(const vector<string>& words) {
  set<char> letters;                                     //@ begin
  for (const string& word : words) letters.insert(word.begin(), word.end());
  string order(letters.begin(), letters.end());
  do {
    if (explains(words, order)) return order;            //@ found
  } while (next_permutation(order.begin(), order.end()));
  return "";                                             //@ none
}
`,
      },
    },
    {
      id: 'free-letters',
      name: 'Draw arrows, take the free letters',
      time: 'O(S)', space: 'O(a²)',
      cost: 'Each pair of neighbours is read up to its first difference, together at most all S letters. There are at most as many arrows as words, and each is removed once.',
      idea: [
        'Two neighbours in the list tell one thing: at the first place where they differ, the letter of the first word comes before that of the second. Draw this as an arrow. If they do not differ and the first word is longer, no alphabet can help.',
        'A letter that no arrow leads to is free: nothing has to come before it. Write it down and remove its arrows. That may free other letters. If in the end some letters were never free, they wait for each other in a circle, and there is no order.',
      ],
      right: 'A list is sorted exactly when each pair of neighbours is right, and a pair is right exactly when its arrow is respected. So every order that respects all arrows is an answer. A letter is written down only after all letters with an arrow to it, so all arrows are respected. And if no letter is free, each one left has another one before it, which can never end.',
      use: 'The usual way for any question of the kind “this before that”. You can also pick among the free letters, for instance always the smallest.',
      views: { words: { type: 'grid', label: 'the list of the club' }, letters: { type: 'graph', label: 'arrows: this letter comes before that one', directed: true }, order: { type: 'row', label: 'the alphabet so far', index: false } },
      *steps({ words }) {
        const letters = lettersOf(words), id = (c) => letters.indexOf(c), arrows = [], order = [], rows = rowsOf(words)
        let missing = null
        const draw = (at, say, vars, tone = {}, more = {}, paths = {}) => ({ at, say, vars, words: { rows, tone }, letters: { nodes: letters, edges: arrows, ...spots(letters), tone: { gone: order.map(id), ...more }, paths: { gone: arrows.filter(([p]) => order.includes(letters[p])), ...paths }, ...(missing && { notes: missing.map((k, i) => (order.includes(letters[i]) ? '' : k)) }) }, order: { cells: order } })
        yield draw('begin', `Wanted is an order of the letters ${list(letters)} that explains the list. Nothing is known about it yet.`, {})
        for (let w = 1; w < words.length; w++) {
          const one = words[w - 1], two = words[w], i = firstDifference(one, two)
          if (i === null) {
            if (one.length > two.length) {
              yield draw('longer', `${one} stands before ${two}, and ${two} is its beginning. In a sorted list the shorter one comes first. No order can explain this.`, { one, two }, { bad: [...one].map((_, k) => [w - 1, k]) })
              return ''
            }
            yield draw('compare', `${one} is the beginning of ${two}, so it stands first in any alphabet. This pair tells nothing about the letters.`, { one, two }, { gone: [...one].flatMap((_, k) => [[w - 1, k], [w, k]]) })
            continue
          }
          const arrow = [id(one[i]), id(two[i])], known = arrows.some(([p, q]) => p === arrow[0] && q === arrow[1])
          if (!known) arrows.push(arrow)
          yield draw(['compare', 'arrow'], `${one} and ${two}: the first difference is ${one[i]} and ${two[i]}. So ${one[i]} comes before ${two[i]}${known ? ', which we knew' : ''}. The letters after that say nothing.`, { one, two }, { now: [[w - 1, i], [w, i]] }, { now: arrow }, { now: [arrow] })
        }
        missing = letters.map((_, i) => arrows.filter(([, q]) => q === i).length)
        const free = letters.filter((_, i) => !missing[i])
        yield draw('free', free.length ? `Count the arrows that lead to each letter. ${free.length > 1 ? `${list(free)} have 0: nothing has to come before them, so they are free` : `${free[0]} has 0: nothing has to come before it, so it is free`}.` : 'Count the arrows that lead to each letter. Every letter has one, so none can be the first.', { free: free.join(' ') }, {}, { good: free.map(id) })
        for (let next = 0; next < free.length; next++) {
          const c = free[next], fresh = []
          order.push(c)
          const out = arrows.filter(([p]) => p === id(c))
          for (const [, q] of out) if (--missing[q] === 0) { free.push(letters[q]); fresh.push(letters[q]) }
          yield draw(out.length ? ['take', 'cross'] : 'take', `${c} is free, so write it down. ${out.length ? `Its ${out.length > 1 ? 'arrows' : 'arrow'} to ${list(out.map(([, q]) => letters[q]))} ${out.length > 1 ? 'fall' : 'falls'} away${fresh.length ? `, and nothing is left before ${list(fresh)}: free now` : ', but others still come before'}.` : 'No arrow leaves it.'}`, { free: free.slice(next + 1).join(' ') }, {}, { good: free.slice(next + 1).map(id) })
        }
        const whole = order.length === letters.length
        yield draw('end', whole ? `All ${letters.length} letters are written down, each after everything that has to come before it. An answer is ${order.join('')}.` : `${list(letters.filter((c) => !order.includes(c)))} were never free: each waits for another one, in a circle. No order fits, so the answer is an empty text.`, {}, {}, whole ? {} : { bad: letters.map((_, i) => i).filter((i) => !order.includes(letters[i])) })
        return whole ? order.join('') : ''
      },
      code: {
        python: `
def letter_order(words):
    later = {c: set() for word in words for c in word}     #@ begin
    missing = {c: 0 for c in later}                        #@ begin
    for one, two in zip(words, words[1:]):
        i = 0
        while i < len(one) and i < len(two) and one[i] == two[i]:   #@ compare
            i += 1
        if i == len(one):
            continue
        if i == len(two):                                  #@ longer
            return ""                                      #@ longer
        if two[i] not in later[one[i]]:
            later[one[i]].add(two[i])                      #@ arrow
            missing[two[i]] += 1                           #@ arrow

    free = [c for c in later if missing[c] == 0]           #@ free
    for c in free:                                         #@ take
        for other in later[c]:                             #@ take
            missing[other] -= 1                            #@ cross
            if missing[other] == 0:
                free.append(other)
    return "".join(free) if len(free) == len(later) else ""   #@ end
`,
        js: `
function letterOrder(words) {
  const later = new Map(), missing = new Map();                     //@ begin
  for (const word of words) for (const c of word) later.set(c, new Set());
  for (const c of later.keys()) missing.set(c, 0);                  //@ begin

  for (let w = 1; w < words.length; w++) {
    const one = words[w - 1], two = words[w];
    let i = 0;
    while (i < one.length && i < two.length && one[i] === two[i]) i++;   //@ compare
    if (i === one.length) continue;
    if (i === two.length) return "";                                //@ longer
    if (!later.get(one[i]).has(two[i])) {
      later.get(one[i]).add(two[i]);                                //@ arrow
      missing.set(two[i], missing.get(two[i]) + 1);                 //@ arrow
    }
  }

  const free = [...later.keys()].filter((c) => missing.get(c) === 0);   //@ free
  for (const c of free) {                                           //@ take
    for (const other of later.get(c)) {                             //@ take
      missing.set(other, missing.get(other) - 1);                   //@ cross
      if (missing.get(other) === 0) free.push(other);
    }
  }
  return free.length === later.size ? free.join("") : "";           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String letterOrder(String[] words) {
    boolean[] used = new boolean[26];                      //@ begin
    boolean[][] later = new boolean[26][26];               //@ begin
    int[] missing = new int[26];                           //@ begin
    for (String word : words) for (char c : word.toCharArray()) used[c - 'a'] = true;

    for (int w = 1; w < words.length; w++) {
      String one = words[w - 1], two = words[w];
      int i = 0;
      int least = Math.min(one.length(), two.length());
      while (i < least && one.charAt(i) == two.charAt(i)) i++;   //@ compare
      if (i == one.length()) continue;
      if (i == two.length()) return "";                    //@ longer
      int a = one.charAt(i) - 'a', b = two.charAt(i) - 'a';
      if (!later[a][b]) {
        later[a][b] = true;                                //@ arrow
        missing[b]++;                                      //@ arrow
      }
    }

    List<Integer> free = new ArrayList<>();
    int letters = 0;
    for (int c = 0; c < 26; c++) {
      if (used[c]) letters++;
      if (used[c] && missing[c] == 0) free.add(c);         //@ free
    }
    StringBuilder order = new StringBuilder();
    for (int next = 0; next < free.size(); next++) {
      int c = free.get(next);                              //@ take
      order.append((char) ('a' + c));                      //@ take
      for (int other = 0; other < 26; other++) {
        if (later[c][other] && --missing[other] == 0) free.add(other);   //@ take cross
      }
    }
    return order.length() == letters ? order.toString() : "";   //@ end
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <string>
#include <vector>
using namespace std;

string letterOrder(const vector<string>& words) {
  map<char, set<char>> later;                              //@ begin
  map<char, int> missing;                                  //@ begin
  for (const string& word : words) for (char c : word) later[c], missing[c] = 0;

  for (size_t w = 1; w < words.size(); w++) {
    const string &one = words[w - 1], &two = words[w];
    size_t i = 0;
    while (i < one.size() && i < two.size() && one[i] == two[i]) i++;   //@ compare
    if (i == one.size()) continue;
    if (i == two.size()) return "";                        //@ longer
    if (later[one[i]].insert(two[i]).second) {             //@ arrow
      missing[two[i]]++;                                   //@ arrow
    }
  }

  string order;
  for (const auto& [c, count] : missing) {
    if (count == 0) order += c;                            //@ free
  }
  for (size_t next = 0; next < order.size(); next++) {     //@ take
    for (char other : later[order[next]]) {                //@ take
      if (--missing[other] == 0) order += other;           //@ cross
    }
  }
  return order.size() == later.size() ? order : "";        //@ end
}
`,
      },
    },
    {
      id: 'from-the-end',
      name: 'Build the alphabet from its end',
      time: 'O(S)', space: 'O(a²)',
      cost: 'The words are read once. After that each letter is entered once and each arrow followed once, and there are at most as many arrows as words.',
      idea: [
        'The arrows are drawn as before, from neighbours in the list. But now ask the other way round: which letter can come last? One whose arrows all lead to letters that are placed already.',
        'Begin at any letter and follow its arrows as far as they go. The last letter of such a walk has nothing after it, so it takes the last free place in the alphabet. Then step back: a letter gets its place as soon as everything behind its arrows has one.',
        'While you walk, the letters between the start and you are **open**. If an arrow leads to an open letter, the walk has run in a circle, and there is no order.',
      ],
      right: 'A letter gets its place in front of all letters placed so far, and only when every letter behind its arrows is among those. So each arrow points to the right in the finished alphabet. If the letters contain a circle, the walk that enters it first comes back to a letter that is still open, and notices it.',
      use: 'When you like to think in recursion. There are only 26 letters, so it never goes deep. With many thousand points take the free ones instead.',
      views: { letters: { type: 'graph', label: 'arrows: this letter comes before that one', directed: true }, open: { type: 'stack', label: 'open: from the start to where you are' }, order: { type: 'row', label: 'the end of the alphabet so far', index: false } },
      *steps({ words }) {
        const letters = lettersOf(words), id = (c) => letters.indexOf(c), arrows = [], order = [], open = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars, letters: { nodes: letters, edges: arrows, ...spots(letters), tone: { good: order.map(id), kept: open.map(id), ...tone }, paths }, open: { cells: open }, order: { cells: order } })
        yield draw('begin', `Wanted is an order of the letters ${list(letters)} that explains the list. First draw what the neighbours in the list tell.`)
        for (let w = 1; w < words.length; w++) {
          const one = words[w - 1], two = words[w], i = firstDifference(one, two)
          if (i === null && one.length <= two.length) continue
          if (i === null) { yield draw('longer', `${one} stands before ${two}, though ${two} is its beginning. No order can explain this, so the answer is an empty text.`, { one, two }); return '' }
          if (!arrows.some(([p, q]) => letters[p] === one[i] && letters[q] === two[i])) arrows.push([id(one[i]), id(two[i])])
        }
        yield draw('arrow', arrows.length ? `The first differences give ${arrows.length > 1 ? `${arrows.length} arrows` : '1 arrow'}: ${arrows.slice(0, 5).map(([p, q]) => `${letters[p]} before ${letters[q]}`).join(', ')}${arrows.length > 5 ? ' and so on' : ''}.` : 'No pair of neighbours tells anything about the letters, so there are no arrows.', {}, {}, { now: arrows })
        const visit = function* (c, from) {
          open.push(c)
          yield draw('enter', from ? `${from} comes before ${c}, and ${c} has no place yet. So go to ${c} first.` : `${c} has no place yet. Begin a walk there: what comes after ${c}?`, { c }, { now: [id(c)] }, from ? { now: [[id(from), id(c)]] } : {})
          const out = arrows.filter(([p]) => p === id(c)).map(([, q]) => letters[q])
          for (const other of out) {
            if (open.includes(other)) { yield draw('circle', `${c} comes before ${other}, but ${other} is still open: we came from there. A circle, so no order fits. The answer is an empty text.`, { c }, { bad: open.slice(open.indexOf(other)).map(id) }, { bad: [[id(c), id(other)]] }); return false }
            if (!order.includes(other) && !(yield* visit(other, c))) return false
          }
          open.pop()
          order.unshift(c)
          yield draw('place', `${out.length ? `Everything that comes after ${c} has its place: ${list(out)}` : `Nothing has to come after ${c}`}. So ${c} takes the last free place${order.length > 1 ? `, before ${order[1]}` : ', the very last one'}.`, { c }, { now: [id(c)] })
          return true
        }
        for (const c of letters) if (!order.includes(c) && !(yield* visit(c, null))) return ''
        yield draw('end', `All ${letters.length} letters have a place, and every arrow points to a letter further right. An answer is ${order.join('')}.`)
        return order.join('')
      },
      code: {
        python: `
def letter_order(words):
    later = {c: set() for word in words for c in word}     #@ begin
    for one, two in zip(words, words[1:]):
        i = 0
        while i < len(one) and i < len(two) and one[i] == two[i]:
            i += 1
        if i == len(one):
            continue
        if i == len(two):                                  #@ longer
            return ""                                      #@ longer
        later[one[i]].add(two[i])                          #@ arrow

    OPEN, PLACED = 1, 2
    state = {}
    order = []

    def visit(c):
        if c in state:
            return state[c] == PLACED                      #@ circle
        state[c] = OPEN                                    #@ enter
        for other in later[c]:
            if not visit(other):
                return False
        state[c] = PLACED                                  #@ place
        order.append(c)                                    #@ place
        return True

    if not all(visit(c) for c in later):
        return ""
    return "".join(reversed(order))                        #@ end
`,
        js: `
function letterOrder(words) {
  const later = new Map();                                          //@ begin
  for (const word of words) for (const c of word) later.set(c, new Set());
  for (let w = 1; w < words.length; w++) {
    const one = words[w - 1], two = words[w];
    let i = 0;
    while (i < one.length && i < two.length && one[i] === two[i]) i++;
    if (i === one.length) continue;
    if (i === two.length) return "";                                //@ longer
    later.get(one[i]).add(two[i]);                                  //@ arrow
  }

  const OPEN = 1, PLACED = 2;
  const state = new Map(), order = [];
  function visit(c) {
    if (state.has(c)) return state.get(c) === PLACED;               //@ circle
    state.set(c, OPEN);                                             //@ enter
    for (const other of later.get(c)) if (!visit(other)) return false;
    state.set(c, PLACED);                                           //@ place
    order.push(c);                                                  //@ place
    return true;
  }

  for (const c of later.keys()) if (!visit(c)) return "";
  return order.reverse().join("");                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int OPEN = 1, PLACED = 2;
  static Map<Character, Set<Character>> later;
  static Map<Character, Integer> state;
  static StringBuilder order;

  static boolean visit(char c) {
    if (state.containsKey(c)) return state.get(c) == PLACED;        //@ circle
    state.put(c, OPEN);                                             //@ enter
    for (char other : later.get(c)) if (!visit(other)) return false;
    state.put(c, PLACED);                                           //@ place
    order.append(c);                                                //@ place
    return true;
  }

  static String letterOrder(String[] words) {
    later = new TreeMap<>();                                        //@ begin
    state = new HashMap<>();
    order = new StringBuilder();
    for (String word : words) {
      for (char c : word.toCharArray()) later.put(c, new TreeSet<>());
    }
    for (int w = 1; w < words.length; w++) {
      String one = words[w - 1], two = words[w];
      int i = 0;
      while (i < one.length() && i < two.length() && one.charAt(i) == two.charAt(i)) i++;
      if (i == one.length()) continue;
      if (i == two.length()) return "";                             //@ longer
      later.get(one.charAt(i)).add(two.charAt(i));                  //@ arrow
    }
    for (char c : later.keySet()) if (!visit(c)) return "";
    return order.reverse().toString();                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <set>
#include <string>
#include <vector>
using namespace std;

enum State { NEW, OPEN, PLACED };

bool visit(char c, map<char, set<char>>& later, map<char, State>& state, string& order) {
  if (state[c] != NEW) return state[c] == PLACED;                   //@ circle
  state[c] = OPEN;                                                  //@ enter
  for (char other : later[c]) {
    if (!visit(other, later, state, order)) return false;
  }
  state[c] = PLACED;                                                //@ place
  order += c;                                                       //@ place
  return true;
}

string letterOrder(const vector<string>& words) {
  map<char, set<char>> later;                                       //@ begin
  for (const string& word : words) for (char c : word) later[c];
  for (size_t w = 1; w < words.size(); w++) {
    const string &one = words[w - 1], &two = words[w];
    size_t i = 0;
    while (i < one.size() && i < two.size() && one[i] == two[i]) i++;
    if (i == one.size()) continue;
    if (i == two.size()) return "";                                 //@ longer
    later[one[i]].insert(two[i]);                                   //@ arrow
  }
  map<char, State> state;
  string order;
  for (const auto& entry : later) {
    if (!visit(entry.first, later, state, order)) return "";
  }
  reverse(order.begin(), order.end());                              //@ end
  return order;                                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Draws an arrow at every place where two words differ',
      js: `
function letterOrder(words) {
  const later = new Map(), missing = new Map();
  for (const word of words) for (const c of word) { later.set(c, new Set()); missing.set(c, 0); }
  for (let w = 1; w < words.length; w++) {
    const one = words[w - 1], two = words[w];
    if (one.length > two.length && one.startsWith(two)) return "";
    for (let i = 0; i < one.length && i < two.length; i++) {
      if (one[i] === two[i] || later.get(one[i]).has(two[i])) continue;
      later.get(one[i]).add(two[i]);
      missing.set(two[i], missing.get(two[i]) + 1);
    }
  }
  const free = [...later.keys()].filter((c) => missing.get(c) === 0);
  for (const c of free) for (const other of later.get(c)) {
    missing.set(other, missing.get(other) - 1);
    if (missing.get(other) === 0) free.push(other);
  }
  return free.length === later.size ? free.join("") : "";
}
`,
    },
    {
      name: 'Accepts a word that stands before its own beginning',
      js: `
function letterOrder(words) {
  const later = new Map(), missing = new Map();
  for (const word of words) for (const c of word) { later.set(c, new Set()); missing.set(c, 0); }
  for (let w = 1; w < words.length; w++) {
    const one = words[w - 1], two = words[w];
    let i = 0;
    while (i < one.length && i < two.length && one[i] === two[i]) i++;
    if (i === one.length || i === two.length || later.get(one[i]).has(two[i])) continue;
    later.get(one[i]).add(two[i]);
    missing.set(two[i], missing.get(two[i]) + 1);
  }
  const free = [...later.keys()].filter((c) => missing.get(c) === 0);
  for (const c of free) for (const other of later.get(c)) {
    missing.set(other, missing.get(other) - 1);
    if (missing.get(other) === 0) free.push(other);
  }
  return free.length === later.size ? free.join("") : "";
}
`,
    },
    {
      name: 'Leaves out the letters without an arrow',
      js: `
function letterOrder(words) {
  const later = new Map(), missing = new Map();
  const add = (c) => { if (!later.has(c)) { later.set(c, new Set()); missing.set(c, 0); } };
  for (let w = 1; w < words.length; w++) {
    const one = words[w - 1], two = words[w];
    let i = 0;
    while (i < one.length && i < two.length && one[i] === two[i]) i++;
    if (i === one.length) continue;
    if (i === two.length) return "";
    add(one[i]);
    add(two[i]);
    if (later.get(one[i]).has(two[i])) continue;
    later.get(one[i]).add(two[i]);
    missing.set(two[i], missing.get(two[i]) + 1);
  }
  const free = [...later.keys()].filter((c) => missing.get(c) === 0);
  for (const c of free) for (const other of later.get(c)) {
    missing.set(other, missing.get(other) - 1);
    if (missing.get(other) === 0) free.push(other);
  }
  return free.length === later.size ? free.join("") : "";
}
`,
    },
    {
      name: 'Returns what it has when the letters run in a circle',
      js: `
function letterOrder(words) {
  const later = new Map(), missing = new Map();
  for (const word of words) for (const c of word) { later.set(c, new Set()); missing.set(c, 0); }
  for (let w = 1; w < words.length; w++) {
    const one = words[w - 1], two = words[w];
    let i = 0;
    while (i < one.length && i < two.length && one[i] === two[i]) i++;
    if (i === one.length) continue;
    if (i === two.length) return "";
    if (later.get(one[i]).has(two[i])) continue;
    later.get(one[i]).add(two[i]);
    missing.set(two[i], missing.get(two[i]) + 1);
  }
  const free = [...later.keys()].filter((c) => missing.get(c) === 0);
  for (const c of free) for (const other of later.get(c)) {
    missing.set(other, missing.get(other) - 1);
    if (missing.get(other) === 0) free.push(other);
  }
  return free.join("");
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading on after the first difference', text: 'Once two letters differ, the order of the words is settled. Whatever stands behind that place may be in any order. An arrow for it is invented and can even make a circle where none is.', wrong: 'Draws an arrow at every place where two words differ', shows: { words: ['ab', 'ba'] } },
    { title: 'Forgetting the shorter word', text: 'If two neighbours do not differ anywhere, the shorter one has to stand first. If it does not, the list is wrong, whatever the alphabet looks like. No arrow shows this, so it needs its own check.', wrong: 'Accepts a word that stands before its own beginning', shows: { words: ['cats', 'cat'] } },
    { title: 'Leaving out letters nobody compares', text: 'Many letters never decide anything. They still belong into the answer, at any place. So collect the letters from the words first, not from the arrows.', wrong: 'Leaves out the letters without an arrow', shows: { words: ['by', 'be'] } },
    { title: 'Not noticing the circle', text: 'Letters in a circle never become free, so they are missing at the end. Compare the number of letters written down with the number there are.', wrong: 'Returns what it has when the letters run in a circle', shows: { words: ['c', 'a', 'b', 'a'] } },
    { title: 'Counting the same arrow twice', text: 'If two pairs of words say the same, the count of a letter goes up twice but comes down only once, and the letter never gets free. Look whether the arrow is there already.' },
  ],
  questions: [
    { q: 'Why is it enough to compare neighbours?', a: 'If each word stands before the next one, all of them are in order, because “before” passes on from word to word. A pair further apart can only repeat what follows from the pairs in between.' },
    { q: 'What if I need the smallest possible order?', a: 'Keep the free letters in a heap and always take the one that comes first in our alphabet. A letter that is taken early never blocks another one, so this gives the smallest order.' },
    { q: 'How can I tell whether the order is the only one?', a: 'Look at the free letters: if there is never more than one to choose from, there was no choice, and the order is the only one. The number of words does not tell you that.' },
    { q: 'What is a topological sort?', a: 'Exactly this: points with arrows between them are put in a row so that every arrow points to the right. It works if and only if no circle of arrows exists. Schedules, build steps and spreadsheets need the same.' },
    { q: 'Why do letters inside one word tell nothing?', a: 'The list is sorted by words, not by letters. In a word any letter may follow any other one, as in every language. Only the comparison of two words uses the alphabet.' },
  ],
  related: ['order-tasks-by-what-they-need', 'is-there-a-circle-of-arrows', 'does-the-order-break-a-rule'],
}
