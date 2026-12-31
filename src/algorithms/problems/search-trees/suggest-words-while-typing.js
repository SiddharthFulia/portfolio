const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

export default {
  rank: 152,
  title: 'Suggest words while typing',
  known: ['autocomplete', 'typeahead', 'trie'],
  also: ['search suggestions system', 'search box suggestions', 'prefix search'],
  level: 'medium',
  tags: ['trie', 'sorting', 'binary search', 'two pointers'],
  topics: ['tries', 'sorting', 'searching'],
  about: 'Show the first three fitting words after every letter somebody types, as the search field of a shop does.',

  task: [
    'The search field of a shop knows a list of `words`, all of them different. Somebody types the text `typed`, letter by letter. After each letter the field shows up to three words that begin with everything typed so far.',
    'If more than three words fit, take the three that come first in the alphabet. Return one list for each letter, with its words in alphabetical order. If no word fits, the list for this letter is empty.',
  ],
  call: {
    name: 'suggest',
    takes: {
      words: { type: 'string[]', label: 'Words', letters: 'a-z', least: 1, upTo: 10000, most: 6 },
      typed: { type: 'string', label: 'What is typed', letters: 'a-z', least: 1, upTo: 20, most: 8 },
    },
    gives: 'string[][]',
    valid({ words, typed }) {
      const odd = [...words, typed].find((x) => !/^[a-z]{1,20}$/.test(x))
      if (odd !== undefined) return `“${odd}” is not allowed. Take 1 to 20 small letters from a to z.`
      const seen = new Set(), twice = words.find((w) => seen.has(w) || !seen.add(w))
      return twice === undefined ? undefined : `Words: ${twice} is in the list twice.`
    },
  },
  examples: [
    { in: { words: ['moss', 'mug', 'mop', 'milk', 'moon', 'mole'], typed: 'most' }, out: [['milk', 'mole', 'moon'], ['mole', 'moon', 'mop'], ['moss'], []], why: 'After m all six words fit, and the first three are shown. After mo there are four, after mos only one. No word begins with most.' },
    { in: { words: ['ocean', 'canoe', 'can'], typed: 'can' }, out: [['can', 'canoe'], ['can', 'canoe'], ['can', 'canoe']], why: 'There is a c in ocean, but it does not begin with it. can fits as well when it is typed to the end, and it comes before canoe.' },
    { in: { words: ['tea'], typed: 'xt' }, out: [[], []], why: 'Nothing begins with x, so nothing can begin with xt either.' },
  ],
  limits: [
    { is: '1 to 10,000 words', so: 'Looking through all of them after each letter means 200,000 words for a text of 20 letters.' },
    { is: '1 to 20 small letters in each word and in the text', so: 'Up to 20 lists are asked for, and each has at most three words.', met: ({ words, typed }) => typed.length === 20 && words.some((w) => w.length === 20) },
  ],
  hints: [
    'Which words can still fit after the second letter, if you know those that fit after the first one?',
    'Sort the words first. Where do the words stand that fit, and where the three that are wanted?',
    'Or prepare everything before anybody types: which three words does each possible beginning show? How would you store that without writing every beginning in full?',
  ],
  asks: {
    views: { typed: { type: 'row', label: 'typed so far', index: false }, words: { type: 'set', label: 'words' } },
    *steps({ words, typed }) {
      const draw = (say, k, tone = {}) => ({ say, typed: { cells: typed.slice(0, k), tone: k ? { now: [k - 1] } : {} }, words: { cells: words, tone } })
      const fits = (k) => words.filter((w) => w.startsWith(typed.slice(0, k))), shown = (k) => [...fits(k)].sort().slice(0, 3)
      yield draw('A list of words in any order. Nothing is typed yet.', 0)
      yield draw(`The first letter is m. All six words fit, but only three are shown: ${list(shown(1))}.`, 1, { pair: fits(1), good: shown(1) })
      yield draw(`After mo four words fit. The first three in the alphabet are ${list(shown(2))}. mop was not shown before.`, 2, { pair: fits(2), good: shown(2), gone: words.filter((w) => !fits(2).includes(w)) })
      yield draw('After mos only moss is left. A shorter list is fine.', 3, { good: shown(3), gone: words.filter((w) => !fits(3).includes(w)) })
      yield draw('Nothing begins with most. This letter gets an empty list, it is not left out.', 4, { gone: words })
    },
  },
  cases: [
    { name: 'One word, typed in full', in: { words: ['fig'], typed: 'fig' } },
    { name: 'More letters than the word has', in: { words: ['fig', 'figs'], typed: 'figsx' } },
    { name: 'Each word the beginning of the next', in: { words: ['abcd', 'abc', 'ab', 'a'], typed: 'abcd' } },
    { name: 'The first three stand last in the list', in: { words: ['rz', 'ry', 'rx', 'rc', 'rb', 'ra'], typed: 'r' } },
    { name: 'Nothing fits after the first letter', in: { words: ['lime', 'lemon', 'leek'], typed: 'lac' } },
    { name: 'Letters that occur later in a word', in: { words: ['bread', 'red', 'read', 'dare'], typed: 're' } },
    { name: 'Exactly three fit', in: { words: ['nut', 'nuts', 'nutmeg', 'kale'], typed: 'nut' } },
    { name: 'First and last letter of the alphabet', in: { words: ['za', 'zz', 'az', 'aa', 'zaz'], typed: 'za' } },
  ],
  large: [100, 10000],
  random(r, n) {
    const big = n !== undefined, letters = big ? 'aeinrst' : 'ab'
    const words = [...new Set(r.list(n ?? r.int(2, 6), () => r.word(r.int(1, big ? 20 : 4), letters)))]
    return { words, typed: (r.chance(0.7) ? r.pick(words) : r.word(r.int(1, 4), letters)) }
  },
  worst(n) {
    return { words: range(0, n).map((i) => { let x = (i * 7919) % 456976, end = ''; for (let k = 0; k < 4; k++) { end += LETTERS[x % 26]; x = Math.floor(x / 26) } return `${'a'.repeat(16)}${end}` }), typed: 'a'.repeat(20) }
  },

  approaches: [
    {
      id: 'search-and-sort-each-time',
      name: 'After each letter collect, sort and take three',
      time: 'O(k² · n log n)', space: 'O(n)',
      growth: false,
      cost: 'n words, k typed letters and as many in each word. Comparing two words takes up to k steps, so one sorting takes k · n log n. In the worst case all words fit each time, and it is done k times.',
      idea: 'After each letter go through all words, collect those that begin with the text so far, sort them, and cut the list off after three.',
      right: 'Nothing is carried over from one letter to the next. For each letter every word is checked, so none is missing, and after sorting the first three are the ones that are asked for.',
      use: 'With a few hundred words nobody will notice the difference. It is also the right start if the words change all the time.',
      views: { typed: { type: 'row', label: 'typed so far', index: false }, words: { type: 'set', label: 'words' }, fit: { type: 'row', label: 'words that fit' } },
      *steps({ words, typed }) {
        const answer = []
        for (let k = 1; k <= typed.length; k++) {
          const text = typed.slice(0, k), fit = words.filter((w) => w.startsWith(text)), row = { cells: text, tone: { now: [k - 1] } }, tone = { pair: fit, gone: words.filter((w) => !fit.includes(w)) }
          yield { at: 'collect', say: fit.length ? `${text} is typed. ${fit.length === words.length && fit.length > 1 ? `All ${fit.length} words begin` : `Of ${words.length === 1 ? 'one word' : `${words.length} words`}, ${fit.length === 1 ? 'one begins' : `${fit.length} begin`}`} with it.` : `${text} is typed. No word begins with it, so the list for this letter is empty.`, vars: { text }, typed: row, words: { cells: words, tone }, fit: { cells: fit } }
          fit.sort()
          const shown = fit.slice(0, 3)
          answer.push(shown)
          if (fit.length) yield { at: 'take', say: fit.length === 1 ? `There is nothing to sort. Show ${fit[0]}.` : `Sort them and take ${fit.length > 3 ? `the first three of ${fit.length}` : 'all of them'}: ${list(shown)}.`, vars: { text }, typed: row, words: { cells: words, tone: { ...tone, good: shown } }, fit: { cells: fit, tone: { good: range(0, shown.length), gone: range(3, fit.length) } } }
        }
        return answer
      },
      code: {
        python: `
def suggest(words, typed):
    answer = []
    for k in range(1, len(typed) + 1):
        text = typed[:k]
        fit = [w for w in words if w.startswith(text)]  #@ collect
        answer.append(sorted(fit)[:3])                  #@ take
    return answer
`,
        js: `
function suggest(words, typed) {
  const answer = [];
  for (let k = 1; k <= typed.length; k++) {
    const text = typed.slice(0, k);
    const fit = words.filter((w) => w.startsWith(text));   //@ collect
    answer.push(fit.sort().slice(0, 3));                //@ take
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> suggest(String[] words, String typed) {
    List<List<String>> answer = new ArrayList<>();
    for (int k = 1; k <= typed.length(); k++) {
      String text = typed.substring(0, k);
      List<String> fit = new ArrayList<>();
      for (String w : words) {
        if (w.startsWith(text)) fit.add(w);                 //@ collect
      }
      Collections.sort(fit);                                //@ take
      answer.add(fit.subList(0, Math.min(3, fit.size())));  //@ take
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> suggest(const vector<string>& words, const string& typed) {
  vector<vector<string>> answer;
  for (size_t k = 1; k <= typed.size(); k++) {
    vector<string> fit;
    for (const string& w : words) {
      if (w.compare(0, k, typed, 0, k) == 0) fit.push_back(w);   //@ collect
    }
    sort(fit.begin(), fit.end());                           //@ take
    fit.resize(min<size_t>(3, fit.size()));                 //@ take
    answer.push_back(fit);                                  //@ take
  }
  return answer;
}
`,
      },
    },
    {
      id: 'two-ends-move-in',
      name: 'Sort once, then move two ends inwards',
      time: 'O(k · n log n)', space: 'O(n)',
      growth: false,
      cost: 'Comparing two words takes up to k letters, so sorting n words takes k · n log n steps. After that the typing is cheap: both ends together move past each word at most once.',
      idea: [
        'Sort the words. All that begin with the same letters stand side by side then, and the first three of this block are the ones to show.',
        'At the start the block is the whole list. After each letter compare only the letter at this place: move the left end on while the word there has another one, and the right end back in the same way.',
      ],
      right: 'All words of the block agree in the letters typed so far, so among them the next letter alone decides the order. Those with the wanted letter are therefore neighbours. What drops out on the left or right does not fit and can never fit again, since the text only grows.',
      use: 'When the words are fixed and one person types. It needs no memory besides the sorted list.',
      views: { typed: { type: 'row', label: 'typed so far', index: false }, words: { type: 'row', label: 'sorted words' } },
      *steps({ words, typed }) {
        const sorted = [...words].sort(), n = sorted.length, answer = []
        let lo = 0, hi = n - 1
        const draw = (at, say, k, tone = {}) => ({ at, say, vars: { lo, hi }, typed: { cells: typed.slice(0, k), tone: k ? { now: [k - 1] } : {} }, words: { cells: sorted, at: { ...(lo < n ? { lo } : {}), ...(hi >= 0 ? { hi } : {}) }, tone: { gone: [...range(0, lo), ...range(hi + 1, n)], ...tone } } })
        yield draw('sort', `Sort the words. ${n === 1 ? 'There is only one' : `The block of fitting words is still the whole list, from ${sorted[0]} to ${sorted[n - 1]}`}.`, 0)
        for (let i = 0; i < typed.length; i++) {
          const letter = typed[i], k = i + 1, start = lo, end = hi
          const what = (w) => (w.length === i ? `${w} ends before this letter` : `${w} has ${w[i]} there`)
          while (lo <= hi && sorted[lo][i] !== letter) lo++
          if (lo > start) yield draw('left', `Letter ${k} is ${letter}. On the left ${lo - start === 1 ? `${what(sorted[start])}. It drops out` : `${what(sorted[start])}. ${lo - start} words drop out`}.`, k, { bad: range(start, lo) })
          while (lo <= hi && sorted[hi][i] !== letter) hi--
          if (hi < end) yield draw('right', `${lo > start ? `On the right ${what(sorted[end])}` : `Letter ${k} is ${letter}. On the right ${what(sorted[end])}`}. ${end - hi === 1 ? 'It drops out' : `${end - hi} words drop out`}.`, k, { bad: range(hi + 1, end + 1) })
          const shown = sorted.slice(lo, Math.min(lo + 3, hi + 1))
          answer.push(shown)
          yield draw('take', shown.length ? `${lo === start && hi === end ? `Letter ${k} is ${letter}, and all words of the block have it. ` : ''}Show ${hi - lo + 1 > 3 ? `the first three of ${hi - lo + 1}` : hi === lo ? 'the only one left' : `the ${hi - lo + 1} words of the block`}: ${list(shown)}.` : `The two ends have passed each other, so no word begins with ${typed.slice(0, k)}. The list is empty.`, k, { good: range(lo, lo + shown.length) })
        }
        return answer
      },
      code: {
        python: `
def suggest(words, typed):
    words = sorted(words)                               #@ sort
    lo, hi = 0, len(words) - 1                          #@ sort
    answer = []
    for i, letter in enumerate(typed):
        while lo <= hi and words[lo][i:i + 1] != letter:
            lo += 1                                     #@ left
        while lo <= hi and words[hi][i:i + 1] != letter:
            hi -= 1                                     #@ right
        answer.append(words[lo:min(lo + 3, hi + 1)])    #@ take
    return answer
`,
        js: `
function suggest(words, typed) {
  words = [...words].sort();                            //@ sort
  let lo = 0, hi = words.length - 1;                    //@ sort
  const answer = [];
  for (let i = 0; i < typed.length; i++) {
    while (lo <= hi && words[lo][i] !== typed[i]) lo++; //@ left
    while (lo <= hi && words[hi][i] !== typed[i]) hi--; //@ right
    answer.push(words.slice(lo, Math.min(lo + 3, hi + 1)));   //@ take
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> suggest(String[] words, String typed) {
    String[] sorted = words.clone();
    Arrays.sort(sorted);                                    //@ sort
    int lo = 0, hi = sorted.length - 1;                     //@ sort
    List<List<String>> answer = new ArrayList<>();
    for (int i = 0; i < typed.length(); i++) {
      while (lo <= hi && !fits(sorted[lo], typed, i)) lo++; //@ left
      while (lo <= hi && !fits(sorted[hi], typed, i)) hi--; //@ right
      answer.add(Arrays.asList(sorted).subList(lo, Math.min(lo + 3, hi + 1)));   //@ take
    }
    return answer;
  }

  static boolean fits(String word, String typed, int i) {
    return i < word.length() && word.charAt(i) == typed.charAt(i);
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> suggest(vector<string> words, const string& typed) {
  sort(words.begin(), words.end());                         //@ sort
  int lo = 0, hi = (int)words.size() - 1;                   //@ sort
  vector<vector<string>> answer;
  for (size_t i = 0; i < typed.size(); i++) {
    auto fits = [&](const string& w) { return i < w.size() && w[i] == typed[i]; };
    while (lo <= hi && !fits(words[lo])) lo++;              //@ left
    while (lo <= hi && !fits(words[hi])) hi--;              //@ right
    auto first = words.begin() + lo;                        //@ take
    answer.push_back({first, first + min(3, hi + 1 - lo)}); //@ take
  }
  return answer;
}
`,
      },
    },
    {
      id: 'three-words-in-each-node',
      name: 'Keep three words in each node of a letter tree',
      time: 'O(k · n log n)', space: 'O(n · k)',
      growth: false,
      cost: 'Sorting n words of up to k letters costs most and happens once. Building the tree is one step per letter of each word. After that each typed letter is a single step, however many words there are.',
      idea: [
        'Build a tree in which each step down is a letter, so every node stands for one beginning. Let each node keep the words that are to be shown for it.',
        'Insert the words in alphabetical order. On the way down every node that holds fewer than three takes the word. Whoever types walks down one node per letter and gets the three words that lie ready there. If there is no way, this and all later lists are empty.',
      ],
      right: 'A word passes exactly those nodes whose letters it begins with. Since the words come in alphabetical order, the first three that pass a node are the first three in the alphabet for this beginning. Later ones may be ignored.',
      use: 'When many people type and the list of words is large but rarely changes. The work is done beforehand, and each key press is answered at once.',
      views: { tree: { type: 'tree', label: 'tree of letters' }, typed: { type: 'row', label: 'word or typed text', index: false }, kept: { type: 'set', label: 'words kept in this node' } },
      *steps({ words, typed }) {
        const cells = [''], kids = [[]], kept = [[]], answer = [], sorted = [...words].sort()
        const find = (node, letter) => kids[node].find((j) => cells[j] === letter)
        // Empty children keep the drawing from taking one for a left and a right side.
        const draw = (at, say, tone, text, textTone, node) => ({ at, say, vars: {}, tree: { cells, kids: kids.map((k) => [...k, null, null, null]), tone }, typed: { cells: text, tone: textTone }, kept: { cells: node === undefined ? [] : kept[node] } })
        yield draw('sort', 'Sort the words, so that they are inserted in alphabetical order. The tree is only its root.', { now: [0] }, '', {})
        for (const word of sorted) {
          let node = 0
          const path = [], took = []
          for (const letter of word) {
            let next = find(node, letter)
            if (next === undefined) { next = cells.length; cells.push(letter); kids.push([]); kept.push([]); kids[node].push(next) }
            if (kept[next].length < 3) { kept[next].push(word); took.push(next) }
            path.push(next); node = next
          }
          const full = path.length - took.length
          yield draw(['insert', 'keep'], `Insert ${word}. ${full ? `${full === 1 ? `Node ${cells[path[0]]} has` : `The first ${full} nodes have`} three words already. ${full === path.length ? 'Nobody keeps it.' : 'The rest of the way keeps it.'}` : path.length === 1 ? 'Its node keeps it.' : 'Every node on its way keeps it.'}`, { now: [path[0]], good: took.filter((i) => i !== path[0]), gone: path.slice(1).filter((i) => !took.includes(i)) }, word, { now: range(0, word.length) }, path[0])
        }
        let node = 0
        const path = []
        for (const [i, letter] of [...typed].entries()) {
          const text = typed.slice(0, i + 1), next = node === undefined ? undefined : find(node, letter), lost = node === undefined
          node = next
          if (next !== undefined) path.push(next)
          answer.push(next === undefined ? [] : [...kept[next]])
          yield draw(next === undefined ? 'missing' : 'step', next === undefined ? (lost ? `${letter} is typed. The way was lost before, so this list is empty too.` : `${letter} is typed, but there is no way for ${letter} here. Nothing begins with ${text}, the list is empty.`) : `${letter} is typed. Go down one step. This node keeps ${list(kept[next])}.`, next === undefined ? { pair: path } : { pair: path.slice(0, -1), now: [next] }, text, { [next === undefined ? 'bad' : 'now']: [i] }, next)
        }
        return answer
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.next = {}
        self.kept = []


def suggest(words, typed):
    root = Node()
    for word in sorted(words):                          #@ sort
        node = root
        for letter in word:
            if letter not in node.next:
                node.next[letter] = Node()              #@ insert
            node = node.next[letter]                    #@ insert
            if len(node.kept) < 3:
                node.kept.append(word)                  #@ keep
    answer, node = [], root
    for letter in typed:
        node = node.next.get(letter) if node else None  #@ step
        answer.append(node.kept if node else [])        #@ missing
    return answer
`,
        js: `
function suggest(words, typed) {
  const root = { next: new Map(), kept: [] };
  for (const word of [...words].sort()) {               //@ sort
    let node = root;
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), kept: [] });   //@ insert
      node = node.next.get(letter);                     //@ insert
      if (node.kept.length < 3) node.kept.push(word);   //@ keep
    }
  }
  const answer = [];
  let node = root;
  for (const letter of typed) {
    node = node ? node.next.get(letter) : null;         //@ step
    answer.push(node ? node.kept : []);                 //@ missing
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static class Node {
    Node[] next = new Node[26];
    List<String> kept = new ArrayList<>();
  }

  static List<List<String>> suggest(String[] words, String typed) {
    String[] sorted = words.clone();
    Arrays.sort(sorted);                                    //@ sort
    Node root = new Node();
    for (String word : sorted) {
      Node node = root;
      for (char letter : word.toCharArray()) {
        if (node.next[letter - 'a'] == null) node.next[letter - 'a'] = new Node();   //@ insert
        node = node.next[letter - 'a'];                     //@ insert
        if (node.kept.size() < 3) node.kept.add(word);      //@ keep
      }
    }
    List<List<String>> answer = new ArrayList<>();
    Node node = root;
    for (char letter : typed.toCharArray()) {
      node = node == null ? null : node.next[letter - 'a']; //@ step
      answer.add(node == null ? List.of() : node.kept);     //@ missing
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Node {
  Node* next[26] = {};
  vector<const string*> kept;
};

vector<vector<string>> suggest(vector<string> words, const string& typed) {
  sort(words.begin(), words.end());                         //@ sort
  Node* root = new Node();
  for (const string& word : words) {
    Node* node = root;
    for (char letter : word) {
      if (!node->next[letter - 'a']) node->next[letter - 'a'] = new Node();   //@ insert
      node = node->next[letter - 'a'];                      //@ insert
      if (node->kept.size() < 3) node->kept.push_back(&word);   //@ keep
    }
  }
  vector<vector<string>> answer;
  Node* node = root;
  for (char letter : typed) {
    if (node) node = node->next[letter - 'a'];              //@ step
    answer.emplace_back();                                  //@ missing
    if (node) for (const string* word : node->kept) answer.back().push_back(*word);
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Shows the first three in the order of the list',
      js: `
function suggest(words, typed) {
  return [...typed].map((_, i) => words.filter((w) => w.startsWith(typed.slice(0, i + 1))).slice(0, 3));
}
`,
    },
    {
      name: 'Searches only among the three words shown before',
      js: `
function suggest(words, typed) {
  let shown = [...words].sort();
  return [...typed].map((_, i) => (shown = shown.filter((w) => w.startsWith(typed.slice(0, i + 1))).slice(0, 3)));
}
`,
    },
    {
      name: 'Stops when no word fits any more',
      js: `
function suggest(words, typed) {
  const sorted = [...words].sort(), answer = [];
  for (let k = 1; k <= typed.length; k++) {
    const fit = sorted.filter((w) => w.startsWith(typed.slice(0, k)));
    if (!fit.length) break;
    answer.push(fit.slice(0, 3));
  }
  return answer;
}
`,
    },
    {
      name: 'Finds the letters anywhere in the word',
      js: `
function suggest(words, typed) {
  const sorted = [...words].sort();
  return [...typed].map((_, i) => sorted.filter((w) => w.includes(typed.slice(0, i + 1))).slice(0, 3));
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the alphabet', text: 'The words come in any order. The three that stand first in the list are not the three that stand first in the alphabet.', wrong: 'Shows the first three in the order of the list', shows: { words: ['d', 'dc', 'db', 'da'], typed: 'd' } },
    { title: 'Going on with the three shown words', text: 'More words than three may have fitted. After the next letter some of those that were not shown move up, so all fitting words have to be kept in mind.', wrong: 'Searches only among the three words shown before', shows: { words: ['aa', 'ab', 'ac', 'ad'], typed: 'ad' } },
    { title: 'Returning too few lists', text: 'Every typed letter needs its list, also when it is empty. Otherwise the field would still show old words that do not fit any more.', wrong: 'Stops when no word fits any more', shows: { words: ['tea'], typed: 'tx' } },
    { title: 'Letters in the middle', text: 'Only words that begin with the text are wanted. A search for “contains” finds more.', wrong: 'Finds the letters anywhere in the word', shows: { words: ['ab'], typed: 'b' } },
    { title: 'Reading behind the end of a word', text: 'A word may be shorter than the text. In Java and C++ asking for a letter it does not have is a fault, so check its length first.' },
  ],
  questions: [
    { q: 'Why have the last two the same time, if the tree answers each letter in one step?', a: 'Because both sort the words once, and that costs most. What is left for the typing is small in both. The tree pays off when many people type into the same list: it is built once and never changes while they do.' },
    { q: 'How would I show the words that are bought most often?', a: 'Insert the words in this order instead of the alphabetical one. Each node keeps the first three that pass it, so these are the most popular ones for its beginning.' },
    { q: 'What if somebody deletes a letter?', a: 'With the tree, remember the nodes on the way and go back one. With the two ends keep the pair of places for each letter. Then nothing has to be searched again.' },
    { q: 'Does the tree not need a lot of memory?', a: 'At most one node per letter of all words. Each holds up to three words and its ways down, in Java and C++ 26 places. That is far more than the list. If it is too much, take the sorted list with two searches by halves for each letter.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'count-words-with-a-given-beginning'],
}
