const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const quoted = (w) => `“${w}”`
const spell = (letters) => [...letters].join('-')

export default {
  rank: 492,
  title: 'Which words are made of other words',
  known: ['trie', 'compound words'],
  also: ['concatenated words', 'find compound words in a list', 'word break for a whole dictionary'],
  level: 'hard',
  sections: ['advanced-strings', 'dp-sequences'],
  tags: ['trie', 'dynamic programming', 'hash set', 'sorting', 'recursion'],
  topics: ['tries', 'hash-tables', 'sorting'],
  about: 'A dictionary wants to list compounds like teapot apart from the rest. Find all words that can be put together from other words of the list.',

  task: [
    'You are making a small dictionary. Compounds such as `teapot` are to get a list of their own, because `tea` and `pot` are explained already.',
    'You get the `words`, all different. A word is a compound if it can be cut into two or more pieces and each piece is a word of the list. The same piece may occur more than once. Every letter belongs to exactly one piece.',
    'Return all compounds, in the order in which they stand in `words`.',
  ],
  call: {
    name: 'findCompounds',
    takes: { words: { type: 'string[]', label: 'Words', least: 1, upTo: 10000, most: 6 } },
    gives: 'string[]',
    valid({ words }) {
      const odd = words.find((x) => !/^[a-z]{1,20}$/.test(x))
      if (odd !== undefined) return `“${odd}” is not allowed. Take 1 to 20 small letters from a to z.`
      if (new Set(words).size < words.length) return 'Every word may stand in the list only once.'
    },
  },
  examples: [
    { in: { words: ['teapotlid', 'lid', 'teapot', 'tea', 'pot', 'lido'] }, out: ['teapotlid', 'teapot'], why: 'teapot is tea and pot. teapotlid is tea, pot and lid, or teapot and lid. lido begins with lid, but the o that is left is no word.' },
    { in: { words: ['bon', 'bonbon', 'bonbons'] }, out: ['bonbon'], why: 'The same piece may be used twice. For bonbons the s is missing in the list.' },
    { in: { words: ['to', 'too', 'one', 'toone'] }, out: ['toone'], why: 'After too only ne is left, and that is no word. With to and one it works.' },
  ],
  limits: [
    { is: '1 to 10,000 words', so: 'Trying all pairs of words as pieces would make 100 million pairs, and then come the threes.' },
    { is: '1 to 20 letters from a to z', so: 'A word with 20 letters has 19 gaps, so there are 524,288 ways to cut it. For one word that is possible, for 10,000 it is not.', met: ({ words }) => [1, 20].every((n) => words.some((w) => w.length === n)) },
  ],
  hints: [
    'Take one word. Which question about its front, say its first six letters, would help you to decide about the whole word?',
    'So go through the places of a word and note after which letter a cut is possible. From each such place every word that fits there leads to another one.',
    'A piece is always shorter than the word it stands in. In which order would you look at the words? And do you still need “teapot” as a piece once you have “tea” and “pot”?',
  ],
  asks: {
    views: { words: { type: 'set', label: 'words of the dictionary' }, word: { type: 'row', label: 'word that is looked at' } },
    *steps({ words }) {
      const draw = (say, word, tone, used) => ({ say, words: { cells: words, tone: used }, word: { cells: word, tone } })
      yield draw('Six words are in the dictionary. Which of them can be put together from others?', '', {}, {})
      yield draw('“teapot” can be cut into “tea” and “pot”. Both are in the list, so it is a compound.', 'teapot', { pair: range(0, 3), good: range(3, 6) }, { now: ['teapot'], pair: ['tea'], good: ['pot'] })
      yield draw('“teapotlid” has three pieces: “tea”, “pot” and “lid”. That is a compound too.', 'teapotlid', { pair: range(0, 3), good: range(3, 6), kept: range(6, 9) }, { now: ['teapotlid'], pair: ['tea'], good: ['pot'], kept: ['lid'] })
      yield draw('“lido” begins with “lid”, but then an “o” is left over. Every letter has to belong to a piece.', 'lido', { kept: range(0, 3), bad: [3] }, { now: ['lido'], kept: ['lid'] })
      yield draw('Return the two compounds in the order of the list: “teapotlid”, “teapot”.', '', {}, { good: ['teapotlid', 'teapot'] })
    },
  },
  cases: [
    { name: 'A single word', in: { words: ['a'] } },
    { name: 'No compound at all', in: { words: ['day', 'week', 'end', 'ending'] } },
    { name: 'Three pieces, but no two', in: { words: ['red', 'hot', 'dog', 'redhotdog', 'hotredd'] } },
    { name: 'One letter again and again', in: { words: ['a', 'aa', 'aaa', 'aaaab'] } },
    { name: 'A compound with a foreign letter', in: { words: ['sun', 'day', 'sunxday', 'sunday'] } },
    { name: 'Long piece or short piece', in: { words: ['be', 'bed', 'room', 'bedroom', 'fortune', 'tune', 'fort', 'for'] } },
    { name: 'A long piece spoils the rest', in: { words: ['car', 'cart', 'ton', 'carton'] } },
    { name: 'Compounds before their pieces', in: { words: ['raincoatrack', 'coatrack', 'raincoat', 'rack', 'rain', 'coat'] } },
    { name: 'Pieces that share a letter', in: { words: ['heart', 'tear', 'heartear', 'art'] } },
    { name: 'Twenty letters', in: { words: ['b', 'abab', 'ba', 'abababababababababab'] } },
  ],
  large: [500, 10000],
  random(r, n) {
    const small = n === undefined, letters = small ? 'ab' : 'aeinrst', out = new Set(r.list(small ? r.int(1, 3) : n >> 2, () => r.word(small ? r.int(1, 3) : r.int(3, 7), letters)))
    const pieces = [...out]
    for (let tries = small ? r.int(1, 3) : n - pieces.length; tries > 0; tries--) {
      let x = r.list(r.int(2, small ? 3 : 5), () => r.pick(pieces)).join('')
      if (r.chance(0.4)) x += r.word(1, letters)
      out.add(x.slice(0, small ? 9 : 20))
    }
    return { words: r.shuffle([...out]) }
  },
  // a, aa, aaa … fit everywhere in the front half, and the end is made of letters that no short word has
  worst(n) {
    const end = (i) => range(0, 8).map((k) => 'bcde'[(i >> (2 * k)) & 3]).join('')
    return { words: [...range(1, 13).map((k) => 'a'.repeat(k)), ...range(12, n).map((i) => 'a'.repeat(12) + end(i))] }
  },

  approaches: [
    {
      id: 'try-all-cuts',
      name: 'Try all cuts of every word',
      time: 'O(n · 2ᵏ)', space: 'O(n · k)',
      growth: false,
      cost: 'k is the number of letters in the longest word. Between them are k - 1 gaps, each can be cut or not. In a word such as aaaa…b with the pieces a, aa, aaa and so on, up to the longest, all of these ways are tried.',
      idea: [
        'Put the words into a hash set. Then take each word and look for a piece at its front that is in the set.',
        'Cut it off and ask the same question for the rest. If nothing is left, the word is a compound. If no piece leads to the end, go back and take a longer piece before it.',
        'The word itself is in the set too. It must not count as a piece, so leave out the cut that takes the whole word.',
      ],
      right: 'If a word is a compound, its first piece is one of the fronts that are tried, and the rest behind it can be cut as well. The search goes through all fronts and all rests, so it finds a way if there is one.',
      use: 'For a few short words. With longer ones the same rest is looked at again and again, and that is what the next approach avoids.',
      views: { word: { type: 'row', label: 'word, cut into pieces' }, words: { type: 'set', label: 'set of all words' } },
      *steps({ words }) {
        const known = new Set(words), out = []
        for (const word of words) {
          const pieces = [], n = word.length
          const draw = (at, say, tone = {}, start = 0) => {
            let from = 0
            const places = pieces.map((p) => range(from, from += p.length))
            return { at, say, vars: { start }, word: { cells: word, tone: { kept: places.slice(0, -1).flat(), pair: places.at(-1) ?? [], ...tone } }, words: { cells: words, tone: { now: [word], pair: [...new Set(pieces)] } } }
          }
          function* cut(start) {
            const intro = start ? '' : `${quoted(word)}: `, rest = word.slice(start)
            if (start === n) { yield draw('end', `Nothing is left of ${quoted(word)}. It is made of ${and(pieces.map(quoted))}.`, { kept: [], pair: [], good: range(0, n) }, n); return true }
            const fits = range(1, rest.length + 1).map((k) => rest.slice(0, k)).filter((p) => p.length < n && known.has(p))
            if (!fits.length) { yield draw('none', start ? `The rest ${quoted(rest)} begins with no word. This way fails.` : `${intro}no shorter word stands at its front. It is no compound.`, { bad: range(start, n) }, start); return false }
            for (const [i, piece] of fits.entries()) {
              pieces.push(piece)
              yield draw('piece', `${intro && !i ? intro : ''}${i ? `Go back and take ${quoted(piece)} instead.` : piece === rest ? `The rest ${quoted(rest)} is a word. Take it as the last piece.` : `${start ? `The rest ${quoted(rest)} begins` : 'it begins'} with ${and(fits.map(quoted))}. Cut off ${quoted(piece)}.`}`, {}, start)
              if (yield* cut(start + piece.length)) return true
              pieces.pop()
            }
            return false
          }
          if (yield* cut(0)) out.push(word)
        }
        yield { at: 'word', say: out.length ? `All words were tried. The compounds are ${and(out.map(quoted))}.` : 'All words were tried. None is a compound.', word: { cells: '' }, words: { cells: words, tone: { good: out } } }
        return out
      },
      code: {
        python: `
def find_compounds(words):
    known = set(words)

    def cut(word, start):
        if start == len(word):
            return True                          #@ end
        for end in range(start + 1, len(word) + 1):
            if end - start < len(word) and word[start:end] in known and cut(word, end):   #@ piece
                return True
        return False                             #@ none

    return [word for word in words if cut(word, 0)]   #@ word
`,
        js: `
function findCompounds(words) {
  const known = new Set(words);
  function cut(word, start) {
    if (start === word.length) return true;      //@ end
    for (let end = start + 1; end <= word.length; end++) {
      if (end - start === word.length) break;
      if (known.has(word.slice(start, end)) && cut(word, end)) return true;   //@ piece
    }
    return false;                                //@ none
  }
  return words.filter((word) => cut(word, 0));   //@ word
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> findCompounds(String[] words) {
    Set<String> known = new HashSet<>(Arrays.asList(words));
    List<String> compounds = new ArrayList<>();
    for (String word : words) {
      if (cut(known, word, 0)) compounds.add(word);   //@ word
    }
    return compounds;
  }

  static boolean cut(Set<String> known, String word, int start) {
    int n = word.length();
    if (start == n) return true;                 //@ end
    for (int end = start + 1; end <= n && end - start < n; end++) {
      if (known.contains(word.substring(start, end)) && cut(known, word, end)) return true;   //@ piece
    }
    return false;                                //@ none
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

bool cut(const unordered_set<string>& known, const string& word, size_t start) {
  size_t n = word.size();
  if (start == n) return true;                   //@ end
  for (size_t end = start + 1; end <= n && end - start < n; end++) {
    if (known.count(word.substr(start, end - start)) && cut(known, word, end)) return true;   //@ piece
  }
  return false;                                  //@ none
}

vector<string> findCompounds(vector<string> words) {
  unordered_set<string> known(words.begin(), words.end());
  vector<string> compounds;
  for (const string& word : words) {
    if (cut(known, word, 0)) compounds.push_back(word);   //@ word
  }
  return compounds;
}
`,
      },
    },
    {
      id: 'note-possible-cuts',
      name: 'Note after which letters a cut is possible',
      time: 'O(n · k³)', space: 'O(n · k)',
      growth: false,
      cost: 'A word with k letters has about k² / 2 pieces, and copying one and looking it up takes up to k steps. All that is done once for each of the n words.',
      idea: [
        'For one word keep a row `ok`: after which letter may a cut stand, so that all before it consists of words? The start is such a place from the beginning.',
        'Go through the places from left to right. From each one that is ok, look at all pieces that begin there. If a piece is in the set, its end is ok as well.',
        'If the end of the word is ok, it is a compound. Again the word as a whole does not count as a piece.',
      ],
      right: 'It does not matter for the rest how the front was cut. It only counts that it can be cut, so one yes or no for each place is enough. Every place gets its yes from an earlier one, and going from left to right that one is finished in time.',
      use: 'When words are not very long. It needs nothing but a set and one short row.',
      views: { word: { type: 'row', label: 'word that is looked at' }, ok: { type: 'row', label: 'ok: a cut is possible after this letter', index: false }, words: { type: 'set', label: 'set of all words' } },
      *steps({ words }) {
        const known = new Set(words), out = []
        for (const word of words) {
          const n = word.length, ok = range(0, n + 1).map((i) => i === 0), row = () => ok.slice(1).map((x) => (x ? 'ok' : ''))
          let steps = 0
          for (let start = 0; start < n; start++) {
            if (!ok[start]) continue
            const ends = range(start + 1, n + 1).filter((end) => end - start < n && known.has(word.slice(start, end))), pieces = ends.map((end) => word.slice(start, end))
            for (const end of ends) ok[end] = true
            const from = start ? `From place ${start}` : `${quoted(word)}, from the start`, far = ends.length ? ends.at(-1) : start
            yield { at: ends.length ? ['start', 'piece'] : 'start', say: `${from}: ${ends.length ? `${and(pieces.map(quoted))} ${pieces.length === 1 ? 'is a word' : 'are words'}, so a cut is possible after ${pieces.length === 1 ? 'it' : 'each of them'}.` : `no piece is a word${start ? '' : ', apart from the whole'}.`}`, vars: { start }, word: { cells: word, at: { start }, tone: { kept: range(0, start), pair: range(start, far) } }, ok: { cells: row(), tone: { good: ends.map((e) => e - 1), kept: range(1, n + 1).filter((e) => ok[e] && !ends.includes(e)).map((e) => e - 1) } }, words: { cells: words, tone: { now: [word], pair: pieces } } }
            steps++
          }
          if (ok[n]) out.push(word)
          if (steps > 1 || ok[n]) yield { at: ok[n] ? ['last', 'yes'] : 'last', say: ok[n] ? `The last letter of ${quoted(word)} is ok. So it is a compound.` : `The last letter of ${quoted(word)} is not ok. No way of cutting reaches the end.`, word: { cells: word, tone: { [ok[n] ? 'good' : 'bad']: range(0, n) } }, ok: { cells: row(), tone: { [ok[n] ? 'good' : 'bad']: [n - 1] } }, words: { cells: words, tone: { now: [word], good: out.filter((x) => x !== word) } } }
        }
        yield { at: 'done', say: out.length ? `All words are done. The compounds are ${and(out.map(quoted))}.` : 'All words are done. None is a compound.', word: { cells: '' }, ok: { cells: [] }, words: { cells: words, tone: { good: out } } }
        return out
      },
      code: {
        python: `
def find_compounds(words):
    known = set(words)
    compounds = []
    for word in words:
        n = len(word)
        ok = [True] + [False] * n
        for start in range(n):
            if not ok[start]:                    #@ start
                continue
            for end in range(start + 1, n + 1):
                if end - start < n and word[start:end] in known:
                    ok[end] = True               #@ piece
        if ok[n]:                                #@ last
            compounds.append(word)               #@ yes
    return compounds                             #@ done
`,
        js: `
function findCompounds(words) {
  const known = new Set(words);
  const compounds = [];
  for (const word of words) {
    const n = word.length, ok = new Array(n + 1).fill(false);
    ok[0] = true;
    for (let start = 0; start < n; start++) {
      if (!ok[start]) continue;                  //@ start
      for (let end = start + 1; end <= n && end - start < n; end++) {
        if (known.has(word.slice(start, end))) ok[end] = true;   //@ piece
      }
    }
    if (ok[n]) {                                 //@ last
      compounds.push(word);                      //@ yes
    }
  }
  return compounds;                              //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> findCompounds(String[] words) {
    Set<String> known = new HashSet<>(Arrays.asList(words));
    List<String> compounds = new ArrayList<>();
    for (String word : words) {
      int n = word.length();
      boolean[] ok = new boolean[n + 1];
      ok[0] = true;
      for (int start = 0; start < n; start++) {
        if (!ok[start]) continue;                //@ start
        for (int end = start + 1; end <= n && end - start < n; end++) {
          if (known.contains(word.substring(start, end))) ok[end] = true;   //@ piece
        }
      }
      if (ok[n]) {                               //@ last
        compounds.add(word);                     //@ yes
      }
    }
    return compounds;                            //@ done
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

vector<string> findCompounds(vector<string> words) {
  unordered_set<string> known(words.begin(), words.end());
  vector<string> compounds;
  for (const string& word : words) {
    size_t n = word.size();
    vector<bool> ok(n + 1, false);
    ok[0] = true;
    for (size_t start = 0; start < n; start++) {
      if (!ok[start]) continue;                  //@ start
      for (size_t end = start + 1; end <= n && end - start < n; end++) {
        if (known.count(word.substr(start, end - start))) ok[end] = true;   //@ piece
      }
    }
    if (ok[n]) {                                 //@ last
      compounds.push_back(word);                 //@ yes
    }
  }
  return compounds;                              //@ done
}
`,
      },
    },
    {
      id: 'short-words-first',
      name: 'Short words first, and keep only the basic ones',
      time: 'O(n · k² + n log n)', space: 'O(n · k)',
      growth: false,
      cost: 'From each of the k places of a word one walk goes down the tree, at most k letters deep, without copying a piece. Sorting the words by length adds n · log n steps.',
      idea: [
        'Sort the words by length. A piece is always shorter than its compound, so when a word has its turn, all its possible pieces were already there.',
        'Keep the basic words in a tree of letters, a trie. For a new word use the row `ok` again: from each place that is ok walk down the tree with the letters that follow. At each mark a basic word ends, and that place is ok too.',
        'If the end is ok, the word is a compound and is not stored. Otherwise it is basic and goes into the tree.',
      ],
      right: 'A compound that is a piece of a longer word can be replaced by its own pieces, and those by theirs, until only basic words are left. So nothing is missed when compounds are not stored. The word itself is not in the tree while it is tested, so whatever reaches the end has at least two pieces.',
      use: 'For large dictionaries. The tree stays small, and a walk stops at the first letter with which no basic word goes on.',
      views: { tree: { type: 'tree', label: 'basic words as a tree of letters' }, word: { type: 'row', label: 'word that is looked at' }, ok: { type: 'row', label: 'ok: a cut is possible after this letter', index: false } },
      *steps({ words }) {
        const cells = [''], kids = [[]], ends = new Set(), compounds = new Set()
        const find = (node, letter) => kids[node].find((j) => cells[j] === letter)
        const tree = (tone) => ({ cells, kids: kids.map((k) => [...k, null, null]), notes: Object.fromEntries([...ends].map((e) => [e, 'end'])), tone })
        const sorted = [...words].sort((a, b) => a.length - b.length)
        yield { at: 'sort', say: `Sort by length: ${and(sorted)}. The tree of basic words is still empty.`, tree: tree({}), word: { cells: '' }, ok: { cells: [] } }
        for (const word of sorted) {
          const n = word.length, ok = range(0, n + 1).map((i) => i === 0), row = () => ok.slice(1).map((x) => (x ? 'ok' : ''))
          for (let start = 0; start < n; start++) {
            if (!ok[start]) continue
            const way = [], hits = []
            let node = 0, at = start
            for (; at < n; at++) {
              const next = find(node, word[at])
              if (next === undefined) break
              node = next
              way.push(node)
              if (ends.has(node)) { ok[at + 1] = true; hits.push(at + 1) }
            }
            const from = start ? `From place ${start}` : `${quoted(word)}, from the start`, text = word.slice(start, at), found = hits.map((e) => quoted(word.slice(start, e)))
            if (kids[0].length) yield { at: hits.length ? ['walk', 'hit'] : 'walk', say: `${from}: ${way.length ? `walk down ${spell(text)}. ${hits.length ? `${and(found)} ${hits.length === 1 ? 'ends' : 'end'} at a mark, so a cut is possible there.` : 'No basic word ends on this way.'}` : `no basic word begins with ${word[start]}.`}`, vars: { start }, tree: tree({ now: way.filter((j) => !ends.has(j)), good: way.filter((j) => ends.has(j)) }), word: { cells: word, tone: { kept: range(0, start), now: range(start, at), ...(at < n ? { bad: [at] } : {}) } }, ok: { cells: row(), tone: { good: hits.map((e) => e - 1), kept: range(1, n + 1).filter((e) => ok[e] && !hits.includes(e)).map((e) => e - 1) } } }
          }
          const fresh = []
          if (ok[n]) compounds.add(word)
          else {
            let node = 0
            for (const letter of word) {
              let next = find(node, letter)
              if (next === undefined) { next = cells.length; cells.push(letter); kids.push([]); kids[node].push(next); fresh.push(next) }
              node = next
            }
            ends.add(node)
          }
          yield { at: ok[n] ? 'compound' : 'basic', say: ok[n] ? `The end of ${quoted(word)} is ok: a compound. Do not store it, its pieces are enough for longer words.` : `${kids[0].length === 1 && ends.size === 1 ? 'The tree is empty, so' : 'The end is not ok, so'} ${quoted(word)} is a basic word. Store it in the tree.`, tree: tree(ok[n] ? {} : { now: fresh }), word: { cells: word, tone: { [ok[n] ? 'good' : 'kept']: range(0, n) } }, ok: { cells: row(), tone: { [ok[n] ? 'good' : 'bad']: [n - 1] } } }
        }
        const out = words.filter((w) => compounds.has(w))
        yield { at: 'done', say: out.length ? `All words are done. In the order of the list the compounds are ${and(out.map(quoted))}.` : 'All words are done. Every one is basic, there is no compound.', tree: tree({ kept: [...ends] }), word: { cells: '' }, ok: { cells: [] } }
        return out
      },
      code: {
        python: `
def find_compounds(words):
    root, compounds = {}, set()
    for word in sorted(words, key=len):          #@ sort
        if can_be_cut(root, word):
            compounds.add(word)                  #@ compound
            continue
        node = root
        for letter in word:
            node = node.setdefault(letter, {})   #@ basic
        node["end"] = True
    return [word for word in words if word in compounds]   #@ done


def can_be_cut(root, word):
    n = len(word)
    ok = [True] + [False] * n
    for start in range(n):
        if not ok[start]:
            continue
        node = root
        for at in range(start, n):
            node = node.get(word[at])            #@ walk
            if node is None:
                break
            if "end" in node:
                ok[at + 1] = True                #@ hit
    return ok[n]
`,
        js: `
function findCompounds(words) {
  const root = { kids: new Map(), end: false }, compounds = new Set();
  for (const word of [...words].sort((a, b) => a.length - b.length)) {   //@ sort
    if (canBeCut(root, word)) {
      compounds.add(word);                       //@ compound
      continue;
    }
    let node = root;
    for (const letter of word) {
      if (!node.kids.has(letter)) node.kids.set(letter, { kids: new Map(), end: false });   //@ basic
      node = node.kids.get(letter);
    }
    node.end = true;
  }
  return words.filter((word) => compounds.has(word));   //@ done
}

function canBeCut(root, word) {
  const n = word.length, ok = new Array(n + 1).fill(false);
  ok[0] = true;
  for (let start = 0; start < n; start++) {
    if (!ok[start]) continue;
    let node = root;
    for (let at = start; at < n; at++) {
      node = node.kids.get(word[at]);            //@ walk
      if (!node) break;
      if (node.end) ok[at + 1] = true;           //@ hit
    }
  }
  return ok[n];
}
`,
        java: `
import java.util.*;

class Solution {
  static class Node {
    Node[] kids = new Node[26];
    boolean end;
  }

  static List<String> findCompounds(String[] words) {
    Node root = new Node();
    Set<String> compounds = new HashSet<>();
    String[] sorted = words.clone();
    Arrays.sort(sorted, (a, b) -> a.length() - b.length());   //@ sort
    for (String word : sorted) {
      if (canBeCut(root, word)) {
        compounds.add(word);                     //@ compound
        continue;
      }
      Node node = root;
      for (char letter : word.toCharArray()) {
        if (node.kids[letter - 'a'] == null) node.kids[letter - 'a'] = new Node();   //@ basic
        node = node.kids[letter - 'a'];
      }
      node.end = true;
    }
    List<String> answer = new ArrayList<>();
    for (String word : words) if (compounds.contains(word)) answer.add(word);   //@ done
    return answer;
  }

  static boolean canBeCut(Node root, String word) {
    int n = word.length();
    boolean[] ok = new boolean[n + 1];
    ok[0] = true;
    for (int start = 0; start < n; start++) {
      if (!ok[start]) continue;
      Node node = root;
      for (int at = start; at < n; at++) {
        node = node.kids[word.charAt(at) - 'a'];   //@ walk
        if (node == null) break;
        if (node.end) ok[at + 1] = true;         //@ hit
      }
    }
    return ok[n];
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

struct Node {
  Node* kids[26] = {};
  bool end = false;
};

bool canBeCut(Node* root, const string& word) {
  size_t n = word.size();
  vector<bool> ok(n + 1, false);
  ok[0] = true;
  for (size_t start = 0; start < n; start++) {
    if (!ok[start]) continue;
    Node* node = root;
    for (size_t at = start; at < n; at++) {
      node = node->kids[word[at] - 'a'];         //@ walk
      if (!node) break;
      if (node->end) ok[at + 1] = true;          //@ hit
    }
  }
  return ok[n];
}

vector<string> findCompounds(vector<string> words) {
  Node* root = new Node();
  unordered_set<string> compounds;
  vector<string> sorted = words;
  sort(sorted.begin(), sorted.end(), [](const string& a, const string& b) {
    return a.size() < b.size();                  //@ sort
  });
  for (const string& word : sorted) {
    if (canBeCut(root, word)) {
      compounds.insert(word);                    //@ compound
      continue;
    }
    Node* node = root;
    for (char letter : word) {
      if (!node->kids[letter - 'a']) node->kids[letter - 'a'] = new Node();   //@ basic
      node = node->kids[letter - 'a'];
    }
    node->end = true;
  }
  vector<string> answer;
  for (const string& word : words) {
    if (compounds.count(word)) answer.push_back(word);   //@ done
  }
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Is content when a word begins with another one',
      js: `
function findCompounds(words) {
  return words.filter((word) => words.some((piece) => piece !== word && word.startsWith(piece)));
}
`,
    },
    {
      name: 'Always takes the longest piece and never goes back',
      js: `
function findCompounds(words) {
  const known = new Set(words);
  return words.filter((word) => {
    let start = 0;
    while (start < word.length) {
      let end = word.length;
      while (end > start && (end - start === word.length || !known.has(word.slice(start, end)))) end--;
      if (end === start) return false;
      start = end;
    }
    return true;
  });
}
`,
    },
    {
      name: 'Uses every piece only once',
      js: `
function findCompounds(words) {
  const known = new Set(words);
  const cut = (word, start, used) => {
    if (start === word.length) return true;
    for (let end = start + 1; end <= word.length; end++) {
      const piece = word.slice(start, end);
      if (piece !== word && known.has(piece) && !used.includes(piece) && cut(word, end, [...used, piece])) return true;
    }
    return false;
  };
  return words.filter((word) => cut(word, 0, []));
}
`,
    },
    {
      name: 'Looks only for two pieces',
      js: `
function findCompounds(words) {
  const known = new Set(words);
  return words.filter((word) => {
    for (let i = 1; i < word.length; i++) if (known.has(word.slice(0, i)) && known.has(word.slice(i))) return true;
    return false;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Finding the word itself', text: 'Every word is in the set. If the whole word may be a piece, each one looks like a compound. Leave out that one cut, or test the word before you store it.' },
    { title: 'Forgetting the rest', text: 'That a word begins with another one is not enough. What is left behind the piece has to consist of words too, down to the last letter.', wrong: 'Is content when a word begins with another one', shows: { words: ['ink', 'inks'] } },
    { title: 'Always cutting off as much as possible', text: 'A long piece can leave a rest that nobody can use, while a shorter one fits. So all pieces at a place have to be tried, or noted.', wrong: 'Always takes the longest piece and never goes back', shows: { words: ['to', 'too', 'one', 'toone'] } },
    { title: 'Crossing out used pieces', text: 'The list says which pieces exist, not how many there are of each. The same word may stand in a compound twice.', wrong: 'Uses every piece only once', shows: { words: ['bon', 'bonbon'] } },
    { title: 'Stopping at two pieces', text: 'Two pieces are only the least. If a compound of three has no shorter compound in it that is on the list, two halves are never found.', wrong: 'Looks only for two pieces', shows: { words: ['red', 'hot', 'dog', 'redhotdog'] } },
  ],
  questions: [
    { q: 'Why is it enough to store the basic words?', a: 'Because a compound is only a shorter way to write its pieces. If “teapotlid” can use “teapot”, it can use “tea” and “pot” as well. So the yes or no stays the same, and the tree has fewer ways to follow.' },
    { q: 'Would sorting by the alphabet do as well?', a: 'No. A piece can come later in the alphabet than its compound, as “rack” comes after “coatrack”. Only the length makes sure that all pieces were there before.' },
    { q: 'How do I get the pieces too?', a: 'Note at each place that becomes ok where the piece began that led there. From the end of the word follow these notes back to the start and turn the order round.' },
    { q: 'How is this different from cutting a single text into words?', a: 'The question for one word is the same. New is that the words ask about each other: a word must not find itself, and answers for short words save work for long ones.' },
    { q: 'What if the words were very long?', a: 'Then k² hurts, because each place starts its own walk. A tree of letters with extra links for the endings finds all pieces in a single walk through the word.' },
  ],
  related: ['can-a-text-be-cut-into-words', 'word-store-as-a-tree-of-letters', 'find-many-words-in-one-walk', 'replace-words-by-their-stem'],
}
