const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const range = (a, b) => upTo(b - a).map((i) => a + i)
const quoted = (w) => `“${w}”`
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
// The words as a tree of letters: { cells, kids, ends } for the drawing, node 0 is the start
const treeOf = (words) => {
  const cells = ['·'], kids = [[]], ends = new Set()
  for (const word of words) {
    let at = 0
    for (const letter of word) {
      let to = kids[at].find((k) => cells[k] === letter)
      if (to === undefined) { to = cells.push(letter) - 1; kids.push([]); kids[at].push(to) }
      at = to
    }
    ends.add(at)
  }
  return { cells, kids, ends }
}

export default {
  rank: 76,
  title: 'Can a text be cut into words',
  known: ['text segmentation'],
  also: ['word break', 'split a string into dictionary words'],
  level: 'medium',
  tags: ['dynamic programming', 'trie', 'hash set', 'recursion'],
  topics: ['tries', 'hash-tables'],
  about: 'A text without spaces and a list of words are given. Can it be cut so that every piece is a word of the list?',

  task: [
    'On an old sign the words were painted without any gaps. You get this `text` and a list of `words` that might be on it. Can the text be cut so that each piece is one of the words?',
    'Every letter belongs to exactly one piece. A word may be used as often as you like, and not every word has to occur. Return `true` or `false`.',
  ],
  call: {
    name: 'canBeCut',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 100, most: 5 },
    },
    gives: 'bool',
    valid: ({ words }) => (words.some((w) => !/^[a-z]{1,20}$/.test(w)) ? 'Words: each needs 1 to 20 small letters from a to z.' : undefined),
  },
  examples: [
    { in: { text: 'seasonly', words: ['sea', 'season', 'son', 'seas', 'only'] }, out: true, why: '“seas” and “only”. After “season”, or after “sea” and “son”, there is “ly” left, and that is no word.' },
    { in: { text: 'tealeaf', words: ['teal', 'leaf'] }, out: false, why: 'Both words are in the text, but both need the same l. Behind “teal” only “eaf” is left.' },
    { in: { text: 'papaya', words: ['ya', 'pa'] }, out: true, why: '“pa”, “pa”, “ya”. The word “pa” is used twice.' },
  ],
  limits: [
    { is: '1 to 50,000 letters', so: 'There are 49,999 places between the letters, and at each one you can cut or not. Nobody can try all of that.' },
    { is: '1 to 100 words', so: 'The same word can fit at thousands of places, so it pays to prepare the list once.' },
    { is: 'Each word has 1 to 20 letters', so: 'From any place only pieces of up to 20 letters can be words. Longer ones need no look.', met: ({ words }) => [1, 20].every((n) => words.some((w) => w.length === n)) },
  ],
  hints: [
    'Try a word that fits at the beginning. What is the question for the rest of the text?',
    'Two different cuts can lead to the same rest. Does it matter for the rest how the front was cut?',
    'So there is only one yes or no for each place in the text: can everything before it be cut? Which place is certainly a yes, and how does one yes lead to the next?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, words: { type: 'set', label: 'words' } },
    *steps({ text, words }) {
      const draw = (say, tone = {}, used = {}) => ({ say, text: { cells: text, tone }, words: { cells: words, tone: used } })
      yield draw('A text without gaps, and a list of words. Can it be cut into words of the list?')
      yield draw('It begins with “season”, the longest word that fits. But then “ly” is left over, and that is no word.', { pair: range(0, 6), bad: [6, 7] }, { pair: ['season'] })
      yield draw('“seas” and “son” may not share a letter. Every letter belongs to one piece.', { now: range(0, 3), bad: [3], pair: [4, 5] }, { bad: ['seas', 'son'] })
      yield draw('“seas” and “only” together make the whole text. That works.', { good: range(0, 4), pair: range(4, 8) }, { good: ['seas'], pair: ['only'] })
      yield draw('The other words are not needed. One way to cut is enough, so the answer is true.', { good: range(0, 4), pair: range(4, 8) }, { good: ['seas'], pair: ['only'] })
    },
  },
  cases: [
    { name: 'One letter, one word', in: { text: 'a', words: ['a'] } },
    { name: 'The text is shorter than the word', in: { text: 'ma', words: ['map'] } },
    { name: 'The short word is the wrong one', in: { text: 'notebook', words: ['no', 'book', 'note'] } },
    { name: 'The long word is the wrong one', in: { text: 'bedside', words: ['bed', 'be', 'beds', 'side'] } },
    { name: 'A letter too many at the end', in: { text: 'treesx', words: ['tree', 'trees', 's'] } },
    { name: 'Two words that share letters', in: { text: 'banana', words: ['bana', 'nana'] } },
    { name: 'Two words that would close up', in: { text: 'noted', words: ['te', 'nod'] } },
    { name: 'The same word three times', in: { text: 'tototo', words: ['toto', 'to'] } },
    { name: 'A gap in the middle', in: { text: 'sunxday', words: ['sun', 'day', 'sund'] } },
    { name: 'Words that overlap in a chain', in: { text: 'abcde', words: ['abc', 'cde', 'bcd'] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    if (!n) {
      const words = [...new Set(r.list(r.int(1, 5), () => r.word(r.int(1, 3), 'ab')))], size = r.int(1, 9)
      let text = r.chance(0.3) ? r.word(size, 'ab') : ''
      while (!text) { const more = r.list(r.int(1, 4), () => r.pick(words)).join(''); if (more.length < 10) text = more }
      return { text, words }
    }
    // Many words that begin alike, and a text made of them. The last piece becomes a word too.
    const words = r.list(Math.min(99, 6 + (n >> 4)), () => r.word(r.int(2, 20), 'abc'))
    let text = ''
    while (text.length < n - 20) text += r.pick(words)
    const rest = r.word(Math.max(1, n - text.length), 'abc').slice(0, 20)
    return { text: (text + rest).slice(0, n), words: [...words, rest] }
  },
  worst: (n) => ({ text: `${'a'.repeat(n - 1)}b`, words: upTo(Math.min(20, n)).map((i) => 'a'.repeat(i + 1)) }),

  approaches: [
    {
      id: 'try-every-word',
      name: 'Try every word at the front',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'In a text such as aaaa…b with the words a, aa, aaa each letter more doubles the number of ways to cut, and all of them fail at the b.',
      idea: [
        'Some word has to stand at the front. Try each one that fits, cut it off, and ask the same question for the rest. If nothing is left, the whole text is cut.',
        'If no word fits at the front of the rest, or all of them lead nowhere, this rest cannot be cut. Go back and try the next word before it.',
      ],
      right: 'If the text can be cut, the first piece is one of the words, and it is tried. The rest behind it can then be cut as well, so the search finds that too. It says no only after every word that fits has been tried at the front and has failed.',
      use: 'For short texts. For anything longer it needs a memory, and then it turns into the next way.',
      views: { text: { type: 'row', label: 'text' }, pieces: { type: 'map', label: 'pieces so far, each with its first place' } },
      *steps({ text, words }) {
        const n = text.length, pieces = [], asked = new Map()
        let calls = 0
        const draw = (at, say, tone = {}, bad = false) => {
          let from = 0
          const old = pieces.map((w) => { const place = range(from, from + w.length); from += w.length; return place })
          return { at, say, vars: { start: from }, text: { cells: text, tone: { kept: old.slice(0, -1).flat(), pair: old.at(-1) ?? [], ...tone } }, pieces: { pairs: pieces.map((w, i) => [old[i][0], w]), tone: { [bad ? 'bad' : 'pair']: old.length ? [old.at(-1)[0]] : [] } } }
        }
        function* cutFrom(start) {
          calls++
          const before = asked.get(start) ?? 0
          asked.set(start, before + 1)
          if (start === n) { yield draw('done', `Nothing is left. The pieces are ${spoken(pieces.map(quoted))}, so the answer is true.`, { good: upTo(n) }); return true }
          const rest = text.slice(start), fits = words.filter((w) => rest.startsWith(w))
          yield draw('fits', fits.length ? `${start ? `The rest is ${quoted(rest)}.` : 'Begin at the front.'} ${fits.length === 1 ? `Only ${quoted(fits[0])} fits here.` : `Here ${spoken(fits.map(quoted))} fit. Try them in this order.`}` : `${start ? `The rest is ${quoted(rest)}, and` : 'At the front'} no word begins like that.${before ? ' This rest was looked at before, with the same result.' : ''}`, fits.length ? { now: range(start, start + Math.max(...fits.map((w) => w.length))) } : { bad: range(start, n) })
          for (const word of fits) {
            pieces.push(word)
            yield draw('go', `Cut off ${quoted(word)} and ask the same question for ${start + word.length === n ? 'the empty rest' : quoted(text.slice(start + word.length))}.`)
            if (yield* cutFrom(start + word.length)) return true
            pieces.pop()
          }
          yield draw('dead', `So ${start ? `the rest ${quoted(rest)}` : 'the text'} cannot be cut.${pieces.length ? ` Take ${quoted(pieces.at(-1))} back.` : ' The answer is false.'}`, { bad: range(start, n) }, true)
          return false
        }
        return yield* cutFrom(0)
      },
      code: {
        python: `
def can_be_cut(text, words):
    def cut_from(start):
        if start == len(text):
            return True                              #@ done
        for word in words:
            if text.startswith(word, start):         #@ fits
                if cut_from(start + len(word)):      #@ go
                    return True
        return False                                 #@ dead

    return cut_from(0)
`,
        js: `
function canBeCut(text, words) {
  function cutFrom(start) {
    if (start === text.length) return true;          //@ done
    for (const word of words) {
      if (text.startsWith(word, start)) {            //@ fits
        if (cutFrom(start + word.length)) return true;   //@ go
      }
    }
    return false;                                    //@ dead
  }
  return cutFrom(0);
}
`,
        java: `
class Solution {
  static boolean canBeCut(String text, String[] words) {
    return cutFrom(text, words, 0);
  }

  static boolean cutFrom(String text, String[] words, int start) {
    if (start == text.length()) return true;         //@ done
    for (String word : words) {
      if (text.startsWith(word, start)) {            //@ fits
        if (cutFrom(text, words, start + word.length())) return true;   //@ go
      }
    }
    return false;                                    //@ dead
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool cutFrom(const string& text, const vector<string>& words, size_t start) {
  if (start == text.size()) return true;             //@ done
  for (const string& word : words) {
    if (text.compare(start, word.size(), word) == 0) {   //@ fits
      if (cutFrom(text, words, start + word.size())) return true;   //@ go
    }
  }
  return false;                                      //@ dead
}

bool canBeCut(const string& text, const vector<string>& words) {
  return cutFrom(text, words, 0);
}
`,
      },
    },
    {
      id: 'places-that-can-be-reached',
      name: 'Mark every place that can be reached',
      time: 'O(n · k²)', space: 'O(n)', growth: false,
      cost: 'k is the length of the longest word. From each of the n places up to k pieces are cut out and looked up, and each of these has up to k letters. The set holds the words besides.',
      idea: [
        'Whether a rest can be cut does not depend on how the front was cut. So one mark for each place is enough: `can[i]` says whether the first `i` letters can be cut into words.',
        'The place before the first letter is marked from the start. Then go from left to right. From each marked place look at the pieces that begin there. If a piece is a word, mark the place behind it.',
      ],
      right: 'Every cut of the first `i` letters has a last word, and the place before this word can be reached with shorter cuts. It lies further left, so it was finished earlier. The mark therefore gets from place to place along each possible cut. The other way round, a mark is only set behind a word, so it never promises too much.',
      use: 'The usual answer when the words are short or stand in a set anyway.',
      views: { text: { type: 'row', label: 'text' }, can: { type: 'row', label: 'can: the first i letters can be cut' } },
      *steps({ text, words }) {
        const n = text.length, set = new Set(words), longest = Math.max(...words.map((w) => w.length)), can = Array(n + 1).fill('')
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, text: { cells: text, shift: 1, tone }, can: { cells: can, tone: { kept: upTo(n + 1).filter((i) => can[i]), ...marks } } })
        can[0] = 'yes'
        yield draw('begin', `Nothing before the first letter is left to cut, so place 0 gets a yes. The longest word has ${longest} ${longest === 1 ? 'letter' : 'letters'}.`, { longest }, {}, { good: [0] })
        for (let start = 0; start < n; start++) {
          if (!can[start]) { yield draw('skip', `Place ${start} has no mark: the first ${start === 1 ? 'letter' : `${start} letters`} cannot be cut. Begin no word here.`, { start }, { gone: upTo(start) }, { bad: [start] }); continue }
          const found = []
          for (let end = start + 1; end <= Math.min(n, start + longest); end++) if (set.has(text.slice(start, end))) { found.push(end); can[end] = 'yes' }
          const last = Math.min(n, start + longest)
          yield draw(found.length ? ['look', 'mark'] : 'look', found.length ? `From place ${start} ${found.length === 1 ? `the word ${quoted(text.slice(start, found[0]))} leads` : `the words ${spoken(found.map((e) => quoted(text.slice(start, e))))} lead`} to ${found.length === 1 ? 'place' : 'the places'} ${spoken(found)}.` : `Place ${start} has a mark, but no word begins with ${quoted(text[start])} and fits here.`, { start }, { gone: upTo(start), now: range(start, last) }, { now: [start], good: found })
        }
        yield draw('end', can[n] ? `Place ${n} is behind the last letter, and it has a mark. The text can be cut: true.` : `Place ${n} is behind the last letter. It has no mark, so the text cannot be cut: false.`, {}, {}, { [can[n] ? 'good' : 'bad']: [n] })
        return can[n] === 'yes'
      },
      code: {
        python: `
def can_be_cut(text, words):
    known = set(words)
    longest = max(len(word) for word in words)
    can = [True] + [False] * len(text)                   #@ begin
    for start in range(len(text)):
        if not can[start]:
            continue                                     #@ skip
        for end in range(start + 1, min(len(text), start + longest) + 1):
            if text[start:end] in known:                 #@ look
                can[end] = True                          #@ mark
    return can[-1]                                       #@ end
`,
        js: `
function canBeCut(text, words) {
  const known = new Set(words);
  const longest = words.reduce((most, word) => Math.max(most, word.length), 0);
  const can = new Array(text.length + 1).fill(false);
  can[0] = true;                                         //@ begin
  for (let start = 0; start < text.length; start++) {
    if (!can[start]) continue;                           //@ skip
    const last = Math.min(text.length, start + longest);
    for (let end = start + 1; end <= last; end++) {
      if (known.has(text.slice(start, end))) can[end] = true;   //@ look mark
    }
  }
  return can[text.length];                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canBeCut(String text, String[] words) {
    Set<String> known = new HashSet<>(Arrays.asList(words));
    int longest = 0;
    for (String word : words) longest = Math.max(longest, word.length());
    boolean[] can = new boolean[text.length() + 1];
    can[0] = true;                                       //@ begin
    for (int start = 0; start < text.length(); start++) {
      if (!can[start]) continue;                         //@ skip
      int last = Math.min(text.length(), start + longest);
      for (int end = start + 1; end <= last; end++) {
        if (known.contains(text.substring(start, end))) can[end] = true;   //@ look mark
      }
    }
    return can[text.length()];                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

bool canBeCut(const string& text, const vector<string>& words) {
  unordered_set<string> known(words.begin(), words.end());
  int n = text.size(), longest = 0;
  for (const string& word : words) longest = max(longest, (int)word.size());
  vector<bool> can(n + 1, false);
  can[0] = true;                                         //@ begin
  for (int start = 0; start < n; start++) {
    if (!can[start]) continue;                           //@ skip
    int last = min(n, start + longest);
    for (int end = start + 1; end <= last; end++) {
      if (known.count(text.substr(start, end - start))) can[end] = true;   //@ look mark
    }
  }
  return can[n];                                         //@ end
}
`,
      },
    },
    {
      id: 'walk-down-a-trie',
      name: 'Read all words at once in a tree of letters',
      time: 'O(n · k)', space: 'O(n + w)', growth: false,
      cost: 'k is the length of the longest word and w the number of letters in all words. From each place at most k letters are read, and each is one step down the tree. Most walks end after two or three.',
      idea: [
        'The second way cuts out s, se, sea, seas and so on, and reads the front of the text again for every piece. Put the words into a tree of letters instead, in which words with the same beginning share their path.',
        'From each marked place walk down the tree with the letters of the text. Where a word ends in the tree, mark the place in the text. When the tree has no branch for the next letter, no word goes on like this, and the walk is over.',
      ],
      right: 'The walk from a place follows exactly the beginnings of words that the text has there. So it passes the end of each word that fits, and no other end. That sets the same marks as looking up every piece, only without reading a letter twice from the same place.',
      use: 'For many or long words with common beginnings, and when a lot of texts are checked against the same list. The tree is built once.',
      views: { text: { type: 'row', label: 'text' }, can: { type: 'row', label: 'can: the first i letters can be cut' }, trie: { type: 'tree', label: 'the words as a tree' } },
      *steps({ text, words }) {
        const n = text.length, { cells, kids, ends } = treeOf(words), can = Array(n + 1).fill('')
        const draw = (at, say, vars, tone = {}, marks = {}, path = []) => ({ at, say, vars, text: { cells: text, shift: 1, tone }, can: { cells: can, tone: { kept: upTo(n + 1).filter((i) => can[i]), ...marks } }, trie: { cells, kids, tone: { kept: [...ends], now: path, good: path.filter((x) => ends.has(x)) } } })
        yield draw('build', `Put the ${words.length === 1 ? 'word' : `${words.length} words`} into the tree. The coloured nodes are the last letters of words.`, {})
        can[0] = 'yes'
        yield draw('begin', 'Place 0 gets a yes: before the first letter there is nothing to cut.', {}, {}, { good: [0] })
        for (let start = 0; start < n; start++) {
          if (!can[start]) { yield draw('skip', `Place ${start} has no mark, so no word begins here.`, { start }, { gone: upTo(start) }, { bad: [start] }); continue }
          const path = [], found = []
          let end = start, node = 0
          for (; end < n; end++) {
            const next = kids[node].find((k) => cells[k] === text[end])
            if (next === undefined) break
            node = next
            path.push(node)
            if (ends.has(node)) { can[end + 1] = 'yes'; found.push(end + 1) }
          }
          const walked = text.slice(start, end), stop = end === n ? 'the text ends' : walked ? `no word goes on with ${quoted(text[end])}` : `no word begins with ${quoted(text[end])}`
          yield draw(found.length ? ['walk', 'mark', 'stop'] : ['walk', 'stop'], walked ? `From place ${start} the tree follows ${quoted(walked)}, then ${stop}. ${found.length ? `${found.length === 1 ? 'The word' : 'The words'} ${spoken(found.map((e) => quoted(text.slice(start, e))))} ended on the way: mark ${spoken(found)}.` : 'No word ended on the way.'}` : `At place ${start} ${stop}, so the walk is over at once.`, { start, end }, { gone: upTo(start), now: range(start, end) }, { now: [start], good: found }, path)
        }
        yield draw('end', can[n] ? `The place behind the last letter has a mark, so the answer is true.` : 'The place behind the last letter was never marked, so the answer is false.', {}, {}, { [can[n] ? 'good' : 'bad']: [n] })
        return can[n] === 'yes'
      },
      code: {
        python: `
def can_be_cut(text, words):
    trie = {}
    for word in words:
        node = trie
        for letter in word:
            node = node.setdefault(letter, {})           #@ build
        node["end"] = True                               #@ build

    n = len(text)
    can = [True] + [False] * n                           #@ begin
    for start in range(n):
        if not can[start]:
            continue                                     #@ skip
        node, end = trie, start
        while end < n:
            node = node.get(text[end])                   #@ walk
            if node is None:                             #@ stop
                break                                    #@ stop
            end += 1
            if "end" in node:
                can[end] = True                          #@ mark
    return can[n]                                        #@ end
`,
        js: `
function canBeCut(text, words) {
  const trie = { next: new Map(), end: false };
  for (const word of words) {
    let node = trie;
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), end: false });   //@ build
      node = node.next.get(letter);
    }
    node.end = true;                                     //@ build
  }

  const can = new Array(text.length + 1).fill(false);
  can[0] = true;                                         //@ begin
  for (let start = 0; start < text.length; start++) {
    if (!can[start]) continue;                           //@ skip
    let node = trie;
    for (let end = start; end < text.length; end++) {
      node = node.next.get(text[end]);                   //@ walk
      if (!node) break;                                  //@ stop
      if (node.end) can[end + 1] = true;                 //@ mark
    }
  }
  return can[text.length];                               //@ end
}
`,
        java: `
class Solution {
  static class Node {
    Node[] next = new Node[26];
    boolean end;
  }

  static boolean canBeCut(String text, String[] words) {
    Node trie = new Node();
    for (String word : words) {
      Node node = trie;
      for (char letter : word.toCharArray()) {
        if (node.next[letter - 'a'] == null) node.next[letter - 'a'] = new Node();   //@ build
        node = node.next[letter - 'a'];
      }
      node.end = true;                                   //@ build
    }

    int n = text.length();
    boolean[] can = new boolean[n + 1];
    can[0] = true;                                       //@ begin
    for (int start = 0; start < n; start++) {
      if (!can[start]) continue;                         //@ skip
      Node node = trie;
      for (int end = start; end < n; end++) {
        node = node.next[text.charAt(end) - 'a'];        //@ walk
        if (node == null) break;                         //@ stop
        if (node.end) can[end + 1] = true;               //@ mark
      }
    }
    return can[n];                                       //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

bool canBeCut(const string& text, const vector<string>& words) {
  vector<array<int, 26>> next(1, array<int, 26>{});
  vector<bool> ends(1, false);
  for (const string& word : words) {
    int node = 0;
    for (char letter : word) {
      if (!next[node][letter - 'a']) {
        next[node][letter - 'a'] = next.size();          //@ build
        next.push_back(array<int, 26>{});
        ends.push_back(false);
      }
      node = next[node][letter - 'a'];
    }
    ends[node] = true;                                   //@ build
  }

  int n = text.size();
  vector<bool> can(n + 1, false);
  can[0] = true;                                         //@ begin
  for (int start = 0; start < n; start++) {
    if (!can[start]) continue;                           //@ skip
    int node = 0;
    for (int end = start; end < n; end++) {
      node = next[node][text[end] - 'a'];                //@ walk
      if (!node) break;                                  //@ stop
      if (ends[node]) can[end + 1] = true;               //@ mark
    }
  }
  return can[n];                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always cuts off the longest word that fits',
      js: `
function canBeCut(text, words) {
  const longFirst = [...words].sort((a, b) => b.length - a.length);
  let at = 0;
  while (at < text.length) {
    const word = longFirst.find((w) => text.startsWith(w, at));
    if (!word) return false;
    at += word.length;
  }
  return true;
}
`,
    },
    {
      name: 'Checks only that each letter is covered by some word',
      js: `
function canBeCut(text, words) {
  const covered = new Array(text.length).fill(false);
  for (const word of words) {
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
      for (let k = 0; k < word.length; k++) covered[i + k] = true;
    }
  }
  return covered.every(Boolean);
}
`,
    },
    {
      name: 'Uses each word only once',
      js: `
function canBeCut(text, words) {
  const used = words.map(() => false);
  const from = (at) => {
    if (at === text.length) return true;
    return words.some((word, i) => {
      if (used[i] || !text.startsWith(word, at)) return false;
      used[i] = true;
      const fine = from(at + word.length);
      used[i] = false;
      return fine;
    });
  };
  return from(0);
}
`,
    },
    {
      name: 'Cuts the words out one by one and lets the rest close up',
      js: `
function canBeCut(text, words) {
  for (const word of words) text = text.split(word).join('');
  return text === '';
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting off the longest word', text: 'A long word can use up letters that the next one needs. The shortest word is no better choice. Only trying all words that fit, or marking all places, is safe.', wrong: 'Always cuts off the longest word that fits', shows: { text: 'seasonly', words: ['season', 'seas', 'only'] } },
    { title: 'Being content with covered letters', text: 'It is not enough that every letter lies in some word. In “tealeaf” the two words overlap, and one letter cannot belong to both pieces.', wrong: 'Checks only that each letter is covered by some word', shows: { text: 'tealeaf', words: ['teal', 'leaf'] } },
    { title: 'Using up the words', text: 'The list says which words exist, not how many of each. A word may come again and again.', wrong: 'Uses each word only once', shows: { text: 'tototo', words: ['to'] } },
    { title: 'Removing words from the text', text: 'If a word is taken out of the middle, the letters on both sides move together and can form a word that was never there.', wrong: 'Cuts the words out one by one and lets the rest close up', shows: { text: 'noted', words: ['te', 'nod'] } },
  ],
  questions: [
    { q: 'How do I get the words themselves?', a: 'Remember for each marked place where the word began that marked it. From the end of the text go back along these notes, and you read one cut from right to left.' },
    { q: 'And if I want all possible cuts?', a: 'There can be a huge number of them, so no method is fast on every input. Fill the marks first, then run the recursion from the end backwards and only through places with a mark. It then never enters a dead end.' },
    { q: 'Is remembering in the recursion just as good?', a: 'Yes. Store for each start whether the rest from there can be cut, and ask each one once. That gives the same number of steps. In Python a long text can then reach the limit of nested calls, which a loop cannot.' },
    { q: 'Can I count the ways instead?', a: 'Store a number in place of yes and no. Place 0 gets a 1, and each word adds the number at its start to the place behind it. The last place then holds the number of cuts, which can get very large.' },
    { q: 'Where is this used?', a: 'In languages that are written without spaces, such as Chinese or Thai, and for tags and web addresses in which words are run together. Real programs also weigh how common each word is, to choose between several cuts.' },
  ],
  related: ['ways-to-climb-the-stairs'],
}
