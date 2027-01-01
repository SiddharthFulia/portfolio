const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The words as a tree: node 0 is the root, `piece` is what the way to a node spells
function wordTree(words) {
  const tree = { cells: ['•'], kids: [[]], piece: [''], ends: [], root: 0 }
  words.forEach((word, number) => {
    let node = 0
    for (const letter of word) {
      let next = tree.kids[node].find((k) => tree.cells[k] === letter)
      if (next === undefined) { next = tree.cells.length; tree.cells.push(letter); tree.kids.push([]); tree.piece.push(tree.piece[node] + letter); tree.kids[node].push(next) }
      node = next
    }
    tree.ends[node] = number
  })
  return tree
}
const kidOf = (tree, node, letter) => tree.kids[node].find((k) => tree.cells[k] === letter)
// The nodes from the root down to this one, without the root
const pathTo = (tree, node) => range(1, tree.cells.length).filter((k) => tree.piece[node].startsWith(tree.piece[k]))
const marksOf = (tree) => tree.ends.flatMap((number, node) => (number === undefined ? [] : [node]))
const quote = (piece) => (piece ? `“${piece}”` : 'nothing')
const hitName = (words, [end, number]) => `${end} ${words[number]}`
// The last hits, the newest ones in green. Older ones make room
const latest = (names, fresh = 0) => {
  const cells = names.length > 6 ? ['…', ...names.slice(-5)] : [...names]
  return { cells, tone: { good: range(Math.max(0, cells.length - fresh), cells.length) } }
}

export default {
  rank: 224,
  title: 'Find many words in one walk',
  known: ['Aho-Corasick', 'trie'],
  also: ['multi pattern matching', 'dictionary matching', 'find all keywords in a text'],
  level: 'hard',
  sections: ['strings', 'search-trees'],
  tags: ['trie', 'string matching', 'queue'],
  topics: ['tries', 'kmp'],
  about: 'List every place in a text where a word of a list ends, together with the word.',

  task: [
    'A radio amateur listens to an endless row of letters and has a list of code words. As soon as one of them is complete, a bell should ring, also if two words overlap or one is hidden inside another.',
    'You get the `text` and the `words`, all of them different. Return a pair `[end, number]` for every place where a word occurs: `end` is the place of its last letter in the text, `number` its place in the list of words. The order of the pairs does not matter.',
  ],
  call: {
    name: 'findWords',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 200, most: 4 },
    },
    gives: 'int[][]',
    valid({ words }) {
      const odd = words.find((word) => !/^[a-z]{1,20}$/.test(word))
      if (odd !== undefined) return `Words: “${odd}” must have 1 to 20 small letters from a to z.`
      if (new Set(words).size < words.length) return 'Words: each one may stand in the list only once.'
    },
  },
  same: 'any order',
  examples: [
    { in: { text: 'teatea', words: ['tea', 'eat', 'at'] }, out: [[2, 0], [3, 1], [3, 2], [5, 0]], why: '“tea” ends at 2 and at 5. At place 3 two words end at once, “eat” and “at”.' },
    { in: { text: 'ooo', words: ['oo', 'o', 'ooo'] }, out: [[0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2]], why: 'Every occurrence counts, also those that overlap. At place 2 all three words end.' },
    { in: { text: 'lemon', words: ['melon', 'on'] }, out: [[4, 1]], why: '“melon” has the same letters, but it does not occur.' },
  ],
  limits: [
    { is: '1 to 100,000 letters in the text' },
    { is: '1 to 200 different words', so: 'Going through the text once for each word makes up to 20 million places to try.' },
    { is: '1 to 20 letters in each word', so: 'All words together have at most 4,000 letters.', met: ({ words }) => words.some((word) => word.length === 20) },
  ],
  hints: [
    'Many words may begin with the same letters. How could you store them so that a common beginning is compared only once?',
    'You have read “tea” and the next letter is t. No word goes on like that. Which of the letters you have just read may still be the beginning of another word?',
    'For every beginning of a word you can work out beforehand where to go on when the next letter does not fit. Which of its endings do you want: the longest or the shortest one that begins a word?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, words: { type: 'row', label: 'words with their numbers' }, hits: { type: 'items', label: 'found: end and word' } },
    *steps({ text, words }) {
      const all = [[2, 0], [3, 1], [3, 2], [5, 0]].map((hit) => hitName(words, hit))
      const draw = (say, n, tone, word) => ({ say, text: { cells: text, tone }, words: { cells: words, tone: word === undefined ? {} : { now: [word] } }, hits: { cells: all.slice(0, n), tone: n ? { good: [n - 1] } : {} } })
      yield draw('You get a text and a list of words. Wanted is every place where one of the words ends.', 0, {})
      yield draw('“tea” has the number 0 and ends at place 2. That is the pair [2, 0].', 1, { good: [0, 1, 2] }, 0)
      yield draw('“eat” overlaps with it and counts as well. It ends at 3.', 2, { good: [1, 2, 3] }, 1)
      yield draw('“at” is hidden inside “eat”. It counts too, so there are two pairs for place 3.', 3, { good: [2, 3] }, 2)
      yield draw('t and e at the front and the a at place 5 are no “tea”. The letters have to stand side by side.', 3, { bad: [0, 1, 5] })
      yield draw('“tea” ends once more at 5. Asked for are the pairs of numbers, in any order.', 4, { good: [3, 4, 5] }, 0)
    },
  },
  hidden: [
    { name: 'One letter, found', in: { text: 'k', words: ['k'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'No word occurs', in: { text: 'melon', words: ['nut', 'lime'] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'The word is longer than the text', in: { text: 'pea', words: ['peanut'] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'A word inside an unfinished one', in: { text: 'abce', words: ['abcd', 'bc'] }, breaks: 'Code that gives the place where a word begins.', catches: ['Gives the place where a word begins'] },
    { name: 'Hidden behind two ways back', in: { text: 'xabc', words: ['abcd', 'bcx', 'c'] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Several steps back for one letter', in: { text: 'aaaaab', words: ['aaaac', 'ab', 'b'] }, breaks: 'Code that notes only the longest word that ends at a place.', catches: ['Notes only the longest word that ends at a place', 'Gives the place where a word begins'] },
    { name: 'A word at the end of a long one', in: { text: 'aaaab', words: ['aaaab', 'ab'] }, breaks: 'Code that notes only the longest word that ends at a place, or that gives the place where a word begins.', catches: ['Notes only the longest word that ends at a place', 'Gives the place where a word begins'] },
    { name: 'One word begins with the other', in: { text: 'carpet', words: ['car', 'carpet', 'pet'] }, breaks: 'Code that notes only the longest word that ends at a place, or that gives the place where a word begins.', catches: ['Notes only the longest word that ends at a place', 'Gives the place where a word begins'] },
    { name: 'Again right after the end', in: { text: 'nanana', words: ['na', 'nana', 'an'] }, breaks: 'Code that goes on behind a hit and misses overlaps.', catches: ['Notes only the longest word that ends at a place', 'Goes back to the root whenever a letter does not fit', 'Gives the place where a word begins', 'Goes on behind a hit and misses overlaps'] },
    { name: 'Words with 20 letters', in: { text: 'incomprehensibilitiesdeinstitutionalized', words: ['incomprehensibilitie', 'incomprehensibleness', 'institutional', 'on'] }, breaks: 'Code that gives the place where a word begins.', catches: ['Gives the place where a word begins'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that goes back to the root whenever a letter does not fit.', catches: ['Goes back to the root whenever a letter does not fit', 'Gives the place where a word begins'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that goes back to the root whenever a letter does not fit, or that notes only the longest word that ends at a place.', catches: ['Notes only the longest word that ends at a place', 'Goes back to the root whenever a letter does not fit', 'Gives the place where a word begins'] },
  ],
  random(r, n = r.int(2, 9)) {
    const big = n > 9, letters = big ? 'abcd' : r.pick(['ab', 'abc']), text = r.word(n, letters)
    const word = () => { const long = big ? r.int(8, 20) : r.int(1, Math.min(4, n)); if (!r.chance(0.6)) return r.word(long, letters); const at = r.int(0, n - long); return text.slice(at, at + long) }
    const words = new Set([word()])
    for (let k = big ? 5000 : r.int(0, 3); k > 0 && words.size < 200; k--) words.add(word())
    return { text, words: [...words] }
  },
  worst: (n) => ({ text: Array.from({ length: n }, (_, i) => (i % 2500 === 2499 ? 'b' : 'a')).join(''), words: range(0, 20).map((k) => `${'a'.repeat(k)}b`) }),

  approaches: [
    {
      id: 'word-by-word',
      name: 'Look for each word on its own',
      time: 'O(n · S)', space: 'O(1)',
      growth: false,
      cost: 'n is the length of the text, S the number of letters in all words together. At each place each word may be compared up to its last letter. The answer is not counted as space.',
      idea: 'Take one word after the other. Lay it at every place of the text and compare. If all its letters agree, write down the place of the last one and the number of the word.',
      right: 'Every word is laid at every place where it has room, so no occurrence can be missed, and overlaps do no harm because each try stands alone.',
      use: 'For a few words. A good text search for a single word is hard to beat, and calling it five times is fine.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word, laid at its places', index: false }, hits: { type: 'items', label: 'found: end and word' } },
      *steps({ text, words }) {
        const n = text.length, hits = [], names = []
        yield { at: 'begin', say: `Wanted is every place where one of the ${words.length === 1 ? 'words' : `${words.length} words`} ends. Go through the text once for each word, that is the plain way.`, vars: {}, text: { cells: text }, word: { cells: words[0] }, hits: latest(names) }
        for (const [number, word] of words.entries()) {
          const last = n - word.length
          if (last < 0) yield { at: 'lay', say: `“${word}” is longer than the text, so it cannot occur.`, vars: { number }, text: { cells: text, at: {}, tone: {} }, word: { cells: word, shift: 0, tone: { gone: range(0, word.length) } }, hits: latest(names) }
          for (let i = 0; i <= last; i++) {
            let k = 0
            while (k < word.length && text[i + k] === word[k]) k++
            const hit = k === word.length
            if (hit) { hits.push([i + k - 1, number]); names.push(hitName(words, hits.at(-1))) }
            yield { at: hit ? ['lay', 'hit'] : 'lay', say: hit ? `“${word}” at place ${i}: all letters agree. It ends at ${i + k - 1}, so write down [${i + k - 1}, ${number}].` : `“${word}” at place ${i}: ${text[i + k]} is not ${word[k]}. ${k ? `${k === 1 ? 'One letter was' : `${k} letters were`} compared for nothing.` : 'Go on to the next place.'}`, vars: { number, i }, text: { cells: text, at: { i }, tone: { good: range(i, i + k), bad: hit ? [] : [i + k] } }, word: { cells: word, shift: i, tone: { good: range(0, k), bad: hit ? [] : [k] } }, hits: latest(names, hit ? 1 : 0) }
          }
        }
        yield { at: 'end', say: `The text was gone through once for each word. ${hits.length === 1 ? 'One place was' : `${hits.length} places were`} found.`, vars: {}, text: { cells: text, at: {}, tone: {} }, word: { cells: [], shift: 0, tone: {} }, hits: latest(names, names.length) }
        return hits
      },
      code: {
        python: `
def find_words(text, words):
    hits = []                                             #@ begin
    for number, word in enumerate(words):
        size = len(word)
        for i in range(len(text) - size + 1):
            if text[i:i + size] == word:                  #@ lay
                hits.append([i + size - 1, number])       #@ hit
    return hits                                           #@ end
`,
        js: `
function findWords(text, words) {
  const hits = [];                                        //@ begin
  words.forEach((word, number) => {
    for (let i = 0; i + word.length <= text.length; i++) {
      if (text.startsWith(word, i)) {                     //@ lay
        hits.push([i + word.length - 1, number]);         //@ hit
      }
    }
  });
  return hits;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] findWords(String text, String[] words) {
    List<int[]> hits = new ArrayList<>();                 //@ begin
    for (int number = 0; number < words.length; number++) {
      String word = words[number];
      for (int i = 0; i + word.length() <= text.length(); i++) {
        if (text.startsWith(word, i)) {                   //@ lay
          hits.add(new int[] {i + word.length() - 1, number});   //@ hit
        }
      }
    }
    return hits.toArray(new int[0][]);                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> findWords(const string& text, const vector<string>& words) {
  vector<vector<int>> hits;                               //@ begin
  int n = text.size();
  for (int number = 0; number < (int)words.size(); number++) {
    const string& word = words[number];
    int size = word.size();
    for (int i = 0; i + size <= n; i++) {
      if (text.compare(i, size, word) == 0) {             //@ lay
        hits.push_back({i + size - 1, number});           //@ hit
      }
    }
  }
  return hits;                                            //@ end
}
`,
      },
    },
    {
      id: 'tree-from-every-place',
      name: 'A tree of all words, from every place',
      time: 'O(n · k + S + H)', space: 'O(S)',
      growth: false,
      cost: 'k is the length of the longest word, S the letters of all words, H the number of hits. From each place at most k letters are followed, no matter how many words there are.',
      idea: [
        'Put all words into one tree, a trie. Each step down is a letter, and words with the same beginning share the way as far as they agree. Where a word ends, note its number.',
        'Go to every place of the text and walk down the tree from there, letter by letter. At each node with a number a word ends. If there is no step for the next letter, no word goes on like this, so begin anew at the next place.',
      ],
      right: 'A word occurs at place i exactly if the walk from i follows its letters down to its end. All words that begin at i lie on this one walk, the short ones on the way to the long ones. Since a walk starts at every place, none is missed.',
      use: 'When the words are short, or when only the words from one place are needed, as in cutting a text into words.',
      views: { text: { type: 'row', label: 'text' }, tree: { type: 'tree', label: 'all words, letter by letter' }, hits: { type: 'items', label: 'found: end and word' } },
      *steps({ text, words }) {
        const n = text.length, tree = wordTree(words), hits = [], names = [], marks = marksOf(tree), { cells, kids, root } = tree
        const draw = (tone = {}) => ({ cells, kids, root, notes: Object.fromEntries(marks.map((node) => [node, `ends ${tree.ends[node]}`])), tone: { kept: marks, ...tone } })
        yield { at: 'tree', say: `Put all words into one tree. ${words.length === 1 ? 'The mark says' : 'The marks say'} where a word ends and which one it is.`, vars: {}, text: { cells: text }, tree: draw(), hits: latest(names) }
        for (let i = 0; i < n; i++) {
          let node = 0, j = i
          const found = []
          while (j < n) {
            const next = kidOf(tree, node, text[j])
            if (next === undefined) break
            node = next
            if (tree.ends[node] !== undefined) { hits.push([j, tree.ends[node]]); names.push(hitName(words, hits.at(-1))); found.push(names.length - 1) }
            j++
          }
          const over = j === n, piece = tree.piece[node], got = found.map((f) => `“${words[hits[f][1]]}”`).join(' and ')
          const stop = over ? 'Then the text is over.' : kids[node].length ? `${piece ? 'Then no' : 'No'} step for ${text[j]}.` : 'The tree ends here.'
          yield { at: found.length ? ['start', 'step', 'hit'] : ['start', 'step'], say: `From place ${i}: ${piece ? `the way ${quote(piece)}` : `no word begins with ${text[i]}`}${found.length ? `, and ${got} ${found.length === 1 ? 'is' : 'are'} complete` : ''}. ${piece ? stop : 'Go on to the next place.'}`, vars: { i }, text: { cells: text, at: { i }, tone: { good: range(i, j), bad: over || (piece && !kids[node].length) ? [] : [j] } }, tree: draw({ good: pathTo(tree, node).concat(piece ? [] : [0]) }), hits: latest(names, found.length) }
        }
        yield { at: 'end', say: `Every place had its walk. The letters behind a place were read again from the next one.`, vars: {}, text: { cells: text, at: {}, tone: {} }, tree: draw(), hits: latest(names, names.length) }
        return hits
      },
      code: {
        python: `
def find_words(text, words):
    kids, ends = [{}], [-1]
    for number, word in enumerate(words):
        node = 0
        for letter in word:
            if letter not in kids[node]:
                kids[node][letter] = len(kids)            #@ tree
                kids.append({})
                ends.append(-1)
            node = kids[node][letter]
        ends[node] = number                               #@ tree

    hits = []
    for i in range(len(text)):
        node = 0                                          #@ start
        for j in range(i, len(text)):
            node = kids[node].get(text[j], 0)             #@ step
            if node == 0:
                break
            if ends[node] >= 0:
                hits.append([j, ends[node]])              #@ hit
    return hits                                           #@ end
`,
        js: `
function findWords(text, words) {
  const kids = [new Map()], ends = [-1];
  words.forEach((word, number) => {
    let node = 0;
    for (const letter of word) {
      if (!kids[node].has(letter)) {
        kids[node].set(letter, kids.length);              //@ tree
        kids.push(new Map());
        ends.push(-1);
      }
      node = kids[node].get(letter);
    }
    ends[node] = number;                                  //@ tree
  });

  const hits = [];
  for (let i = 0; i < text.length; i++) {
    let node = 0;                                         //@ start
    for (let j = i; j < text.length; j++) {
      node = kids[node].get(text[j]) ?? 0;                //@ step
      if (node === 0) break;
      if (ends[node] >= 0) hits.push([j, ends[node]]);    //@ hit
    }
  }
  return hits;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] findWords(String text, String[] words) {
    List<int[]> kids = new ArrayList<>(List.of(new int[26]));
    List<Integer> ends = new ArrayList<>(List.of(-1));
    for (int number = 0; number < words.length; number++) {
      int node = 0;
      for (char letter : words[number].toCharArray()) {
        if (kids.get(node)[letter - 'a'] == 0) {
          kids.get(node)[letter - 'a'] = kids.size();     //@ tree
          kids.add(new int[26]);
          ends.add(-1);
        }
        node = kids.get(node)[letter - 'a'];
      }
      ends.set(node, number);                             //@ tree
    }

    List<int[]> hits = new ArrayList<>();
    for (int i = 0; i < text.length(); i++) {
      int node = 0;                                       //@ start
      for (int j = i; j < text.length(); j++) {
        node = kids.get(node)[text.charAt(j) - 'a'];      //@ step
        if (node == 0) break;
        if (ends.get(node) >= 0) hits.add(new int[] {j, ends.get(node)});   //@ hit
      }
    }
    return hits.toArray(new int[0][]);                    //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> findWords(const string& text, const vector<string>& words) {
  vector<array<int, 26>> kids(1, array<int, 26>{});
  vector<int> ends = {-1};
  for (int number = 0; number < (int)words.size(); number++) {
    int node = 0;
    for (char letter : words[number]) {
      if (kids[node][letter - 'a'] == 0) {
        kids[node][letter - 'a'] = kids.size();           //@ tree
        kids.push_back({});
        ends.push_back(-1);
      }
      node = kids[node][letter - 'a'];
    }
    ends[node] = number;                                  //@ tree
  }

  vector<vector<int>> hits;
  int n = text.size();
  for (int i = 0; i < n; i++) {
    int node = 0;                                         //@ start
    for (int j = i; j < n; j++) {
      node = kids[node][text[j] - 'a'];                   //@ step
      if (node == 0) break;
      if (ends[node] >= 0) hits.push_back({j, ends[node]});   //@ hit
    }
  }
  return hits;                                            //@ end
}
`,
      },
    },
    {
      id: 'ways-back',
      name: 'One walk, with ways back in the tree',
      time: 'O(n + S + H)', space: 'O(S)',
      growth: false,
      cost: 'Each letter of the text leads at most one step down, and a way back always leads up. So there are no more steps back than letters. S is for building the tree, H for writing down the hits.',
      idea: [
        'Read the text once and always stand at the node that spells the longest beginning of a word that ends right here.',
        'If the next letter fits, go down. If not, let go of letters in front until the rest is the beginning of a word again, and try from there. After “tea” comes t: “tea” does not go on with it, but its ending “ea” does.',
        'This jump does not depend on the text, so work it out beforehand for each node: its way back leads to the longest shorter ending that is in the tree. Go through the tree level by level. The way back of “tea” is found from that of “te” by adding the same letter a.',
        'A word may be hidden at the end of what has been read, as “at” in “eat”. So after each letter follow the ways back that lead to ends of words, and write all of them down.',
      ],
      right: 'What is dropped at a jump cannot matter: a word that began at one of the dropped places would have to go on from a longer ending than the one kept, and that one would be in the tree. So every word that is still possible is always in hand, and when its last letter is read, it is at the current node or on its ways back.',
      use: 'For hundreds of words and long texts: filters, virus scanners, search in genomes. With one word it is the search of Knuth, Morris and Pratt.',
      views: { text: { type: 'row', label: 'text' }, tree: { type: 'tree', label: 'all words, with the ways back' }, hits: { type: 'items', label: 'found: end and word' } },
      *steps({ text, words }) {
        const n = text.length, tree = wordTree(words), { cells, kids, root, piece, ends } = tree, marks = marksOf(tree)
        const back = cells.map(() => 0), shorter = cells.map(() => 0), notes = {}, hits = [], names = []
        const draw = (tone = {}, at = {}) => ({ cells, kids, root, notes: { ...notes }, at, tone: { kept: marks, ...tone } })
        const say2 = (node) => (back[node] ? piece[back[node]] : 'root')
        const line = [...kids[0]]
        for (const kid of line) notes[kid] = '→ root'
        yield { at: 'first', say: 'Wanted: for each node a way back, where to go on if the next letter does not fit. From a single letter only the root is left.', vars: {}, text: { cells: text }, tree: draw({ now: kids[0] }), hits: latest(names) }
        for (const node of line) for (const kid of kids[node]) {
          const letter = cells[kid]
          let at = back[node]
          const tried = [at]
          while (at && kidOf(tree, at, letter) === undefined) { at = back[at]; tried.push(at) }
          back[kid] = kidOf(tree, at, letter) ?? 0
          shorter[kid] = ends[back[kid]] !== undefined ? back[kid] : shorter[back[kid]]
          notes[kid] = `→ ${say2(kid)}`
          line.push(kid)
          yield { at: 'build', say: `“${piece[kid]}”: “${piece[node]}” leads back to ${back[node] ? `“${piece[back[node]]}”` : 'the root'}. ${tried.length === 1 ? `Add the same ${letter}: ${back[kid] ? `“${piece[back[kid]]}” is in the tree, so go there` : `“${letter}” begins no word, so back to the root`}` : back[kid] ? `That does not go on with ${letter}, but ${at ? `“${piece[at]}”` : 'the root'} does. So go to “${piece[back[kid]]}”` : `Neither that nor a shorter ending goes on with ${letter}, so back to the root`}.`, vars: {}, text: { cells: text }, tree: draw({ now: [kid], pair: [node], good: [back[kid]] }), hits: latest(names) }
        }
        let node = 0
        for (let i = 0; i < n; i++) {
          const letter = text[i]
          while (node && kidOf(tree, node, letter) === undefined) {
            const old = node
            node = back[node]
            const from = i - piece[old].length, keep = i - piece[node].length
            yield { at: 'back', say: `${letter} comes, but “${piece[old]}” does not go on with it. ${node ? `Its ending “${piece[node]}” may, so let go of ${quote(text.slice(from, keep))} in front.` : 'No ending of it is in the tree, so back to the root.'}`, vars: { i }, text: { cells: text, at: { i }, span: {}, tone: { gone: range(0, keep), good: range(keep, i), bad: [i] } }, tree: draw({ bad: [old], good: pathTo(tree, node).concat(node ? [] : [0]) }), hits: latest(names) }
          }
          node = kidOf(tree, node, letter) ?? 0
          const found = []
          let end = ends[node] !== undefined ? node : shorter[node]
          while (end) { hits.push([i, ends[end]]); names.push(hitName(words, hits.at(-1))); found.push(end); end = shorter[end] }
          const keep = i + 1 - piece[node].length, list = found.map((e) => `“${piece[e]}”`)
          const say = !node ? `No word begins with ${letter}, so stay at the root.`
            : `${letter} fits: we hold “${piece[node]}”. ${!found.length ? 'No word ends here.' : found[0] === node ? `That is a word.${list.length > 1 ? ` The ways back lead to ${list.slice(1).join(' and ')}, also ${list.length === 2 ? 'a word' : 'words'}.` : ''}` : `It is no word yet, but the ways back lead to ${list.join(' and ')}.`}`
          yield { at: found.length ? ['go', 'hit'] : 'go', say, vars: { i }, text: { cells: text, at: { i }, tone: { gone: range(0, keep), good: range(keep, i + 1) } }, tree: draw({ good: pathTo(tree, node).concat(node ? [] : [0]), pair: found.filter((e) => e !== node && !pathTo(tree, node).includes(e)) }), hits: latest(names, found.length) }
        }
        yield { at: 'end', say: 'The text is over. Every letter of it was taken in once, and the pointer in the text never went back.', vars: {}, text: { cells: text, at: {}, tone: {} }, tree: draw(), hits: latest(names, names.length) }
        return hits
      },
      code: {
        python: `
def find_words(text, words):
    kids, ends = [{}], [-1]
    for number, word in enumerate(words):
        node = 0
        for letter in word:
            if letter not in kids[node]:
                kids[node][letter] = len(kids)
                kids.append({})
                ends.append(-1)
            node = kids[node][letter]
        ends[node] = number

    back, shorter = [0] * len(kids), [0] * len(kids)
    line = list(kids[0].values())                         #@ first
    for node in line:
        for letter, kid in kids[node].items():
            at = back[node]
            while at and letter not in kids[at]:
                at = back[at]
            back[kid] = kids[at].get(letter, 0)           #@ build
            shorter[kid] = back[kid] if ends[back[kid]] >= 0 else shorter[back[kid]]
            line.append(kid)

    hits, node = [], 0
    for i, letter in enumerate(text):
        while node and letter not in kids[node]:
            node = back[node]                             #@ back
        node = kids[node].get(letter, 0)                  #@ go
        end = node if ends[node] >= 0 else shorter[node]
        while end:
            hits.append([i, ends[end]])                   #@ hit
            end = shorter[end]
    return hits                                           #@ end
`,
        js: `
function findWords(text, words) {
  const kids = [new Map()], ends = [-1];
  words.forEach((word, number) => {
    let node = 0;
    for (const letter of word) {
      if (!kids[node].has(letter)) {
        kids[node].set(letter, kids.length);
        kids.push(new Map());
        ends.push(-1);
      }
      node = kids[node].get(letter);
    }
    ends[node] = number;
  });

  const back = new Array(kids.length).fill(0), shorter = new Array(kids.length).fill(0);
  const line = [...kids[0].values()];                     //@ first
  for (const node of line) {
    for (const [letter, kid] of kids[node]) {
      let at = back[node];
      while (at && !kids[at].has(letter)) at = back[at];
      back[kid] = kids[at].get(letter) ?? 0;              //@ build
      shorter[kid] = ends[back[kid]] >= 0 ? back[kid] : shorter[back[kid]];
      line.push(kid);
    }
  }

  const hits = [];
  let node = 0;
  for (let i = 0; i < text.length; i++) {
    const letter = text[i];
    while (node && !kids[node].has(letter)) node = back[node];   //@ back
    node = kids[node].get(letter) ?? 0;                   //@ go
    let end = ends[node] >= 0 ? node : shorter[node];
    while (end) {
      hits.push([i, ends[end]]);                          //@ hit
      end = shorter[end];
    }
  }
  return hits;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] findWords(String text, String[] words) {
    List<int[]> kids = new ArrayList<>(List.of(new int[26]));
    List<Integer> ends = new ArrayList<>(List.of(-1));
    for (int number = 0; number < words.length; number++) {
      int node = 0;
      for (char letter : words[number].toCharArray()) {
        if (kids.get(node)[letter - 'a'] == 0) {
          kids.get(node)[letter - 'a'] = kids.size();
          kids.add(new int[26]);
          ends.add(-1);
        }
        node = kids.get(node)[letter - 'a'];
      }
      ends.set(node, number);
    }

    int[] back = new int[kids.size()], shorter = new int[kids.size()];
    Queue<Integer> line = new ArrayDeque<>();
    for (int kid : kids.get(0)) if (kid > 0) line.add(kid);   //@ first
    while (!line.isEmpty()) {
      int node = line.remove();
      for (int c = 0; c < 26; c++) {
        int kid = kids.get(node)[c], at = back[node];
        if (kid == 0) continue;
        while (at > 0 && kids.get(at)[c] == 0) at = back[at];
        back[kid] = kids.get(at)[c];                      //@ build
        shorter[kid] = ends.get(back[kid]) >= 0 ? back[kid] : shorter[back[kid]];
        line.add(kid);
      }
    }

    List<int[]> hits = new ArrayList<>();
    int node = 0;
    for (int i = 0; i < text.length(); i++) {
      int c = text.charAt(i) - 'a';
      while (node > 0 && kids.get(node)[c] == 0) node = back[node];   //@ back
      node = kids.get(node)[c];                           //@ go
      int end = ends.get(node) >= 0 ? node : shorter[node];
      while (end > 0) {
        hits.add(new int[] {i, ends.get(end)});           //@ hit
        end = shorter[end];
      }
    }
    return hits.toArray(new int[0][]);                    //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> findWords(const string& text, const vector<string>& words) {
  vector<array<int, 26>> kids(1, array<int, 26>{});
  vector<int> ends = {-1};
  for (int number = 0; number < (int)words.size(); number++) {
    int node = 0;
    for (char letter : words[number]) {
      if (kids[node][letter - 'a'] == 0) {
        kids[node][letter - 'a'] = kids.size();
        kids.push_back({});
        ends.push_back(-1);
      }
      node = kids[node][letter - 'a'];
    }
    ends[node] = number;
  }

  vector<int> back(kids.size(), 0), shorter(kids.size(), 0), line;
  for (int kid : kids[0]) if (kid) line.push_back(kid);   //@ first
  for (size_t k = 0; k < line.size(); k++) {
    int node = line[k];
    for (int c = 0; c < 26; c++) {
      int kid = kids[node][c], at = back[node];
      if (!kid) continue;
      while (at && !kids[at][c]) at = back[at];
      back[kid] = kids[at][c];                            //@ build
      shorter[kid] = ends[back[kid]] >= 0 ? back[kid] : shorter[back[kid]];
      line.push_back(kid);
    }
  }

  vector<vector<int>> hits;
  int node = 0;
  for (int i = 0; i < (int)text.size(); i++) {
    int c = text[i] - 'a';
    while (node && !kids[node][c]) node = back[node];     //@ back
    node = kids[node][c];                                 //@ go
    int end = ends[node] >= 0 ? node : shorter[node];
    while (end) {
      hits.push_back({i, ends[end]});                     //@ hit
      end = shorter[end];
    }
  }
  return hits;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Notes only the longest word that ends at a place',
      js: `
function findWords(text, words) {
  const hits = [];
  for (let i = 0; i < text.length; i++) {
    let best = -1;
    words.forEach((word, number) => {
      if (text.slice(0, i + 1).endsWith(word) && (best < 0 || word.length > words[best].length)) best = number;
    });
    if (best >= 0) hits.push([i, best]);
  }
  return hits;
}
`,
    },
    {
      name: 'Goes back to the root whenever a letter does not fit',
      js: `
function findWords(text, words) {
  const starts = new Set(words.flatMap((word) => Array.from(word, (_, k) => word.slice(0, k + 1)))), hits = [];
  let held = '';
  for (let i = 0; i < text.length; i++) {
    held = starts.has(held + text[i]) ? held + text[i] : starts.has(text[i]) ? text[i] : '';
    words.forEach((word, number) => { if (held.endsWith(word)) hits.push([i, number]); });
  }
  return hits;
}
`,
    },
    {
      name: 'Gives the place where a word begins',
      js: `
function findWords(text, words) {
  const hits = [];
  words.forEach((word, number) => {
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) hits.push([i, number]);
  });
  return hits;
}
`,
    },
    {
      name: 'Goes on behind a hit and misses overlaps',
      js: `
function findWords(text, words) {
  const hits = [];
  words.forEach((word, number) => {
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + word.length)) hits.push([i + word.length - 1, number]);
  });
  return hits;
}
`,
    },
  ],
  mistakes: [
    { title: 'Overlooking the shorter word', text: 'At one place several words can end. Whoever holds “eat” has also read “at”. So look not only at the node itself, but follow the ways back to all ends of words.', wrong: 'Notes only the longest word that ends at a place', shows: { text: 'eat', words: ['eat', 'at'] } },
    { title: 'Giving up too much', text: 'If “tea” does not go on with t, the letters e and a are not lost. They may be the beginning of “eat”. Going straight back to the root forgets them, and the word is missed.', wrong: 'Goes back to the root whenever a letter does not fit', shows: { text: 'teat', words: ['tea', 'eat'] } },
    { title: 'Mixing up begin and end', text: 'In one walk a word is noticed at its last letter, and that is the place asked for. For the first letter subtract the length of the word and add 1.', wrong: 'Gives the place where a word begins', shows: { text: 'lemon', words: ['on'] } },
    { title: 'Jumping behind the hit', text: 'The next occurrence may begin inside the last one. In “ooo” the word “oo” occurs twice. So after a hit nothing is thrown away.', wrong: 'Goes on behind a hit and misses overlaps', shows: { text: 'ooo', words: ['oo'] } },
    { title: 'Building the ways back in the wrong order', text: 'The way back of a node leads to a node on a higher level, and it is worked out from ways that must be ready. Depth first some of them are not. So go level by level, with a queue.' },
  ],
  questions: [
    { q: 'Why are the steps back so few?', a: 'Each letter of the text leads down by one level at most, and each step back leads up by at least one. You cannot climb more levels than you went down. So there are at most n steps back in the whole walk.' },
    { q: 'What does the second kind of way, `shorter`, save?', a: 'Following every way back after each letter can take up to k steps without a single hit. The second way leads directly to the next end of a word, so every step of it writes down a hit.' },
    { q: 'How is this related to Knuth, Morris and Pratt?', a: 'It is the same thought. The border table says for one word which beginning is still in hand after a letter that does not fit. Here the beginning may belong to another word, and that is why the table hangs in a tree.' },
    { q: 'Can the number of hits be large?', a: 'Yes. With words such as “a”, “aa” and “aaa” nearly every place ends several of them. If only the number is wanted, add up for each node how many words end on its ways back, and the hits need not be listed.' },
    { q: 'What if words are added later?', a: 'Then many ways back change. For a list that changes all the time the tree without ways back is easier, or a few such trees of doubling size, of which only the small ones are built anew.' },
  ],
  related: ['find-a-word-in-a-text', 'how-often-does-a-word-occur'],
}
