const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (letters) => [...letters].join(', ').replace(/, (?=[^,]*$)/, ' and ')
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

export default {
  rank: 282,
  title: 'Replace words by their stem',
  known: ['trie', 'prefix tree'],
  also: ['replace words', 'shortest root of a word', 'shortest prefix from a dictionary'],
  level: 'medium',
  tags: ['trie', 'hash set', 'string matching'],
  topics: ['tries', 'hash-tables'],
  about: 'Each word of a text may be cut down to the shortest entry of a list with which it begins. Cut as much as you can.',

  task: [
    'A telegram costs money for every letter. So sender and receiver have agreed on a list of short forms, the `stems`. If a word of the `text` begins with one of them, only this stem is sent. If several fit, the shortest one is taken. A word that begins with none of them is sent as it is.',
    'Return the text that is sent. It has as many words as before, in the same order, with one space between them. All words and stems consist of small letters.',
  ],
  call: {
    name: 'shorten',
    takes: {
      stems: { type: 'string[]', label: 'Stems', least: 1, upTo: 1000, most: 4 },
      text: { type: 'string', label: 'Text, one space between words', least: 1, upTo: 100000, most: 32 },
    },
    gives: 'string',
    valid({ stems, text }) {
      const odd = stems.find((x) => !/^[a-z]{1,20}$/.test(x))
      if (odd !== undefined) return `Stem “${odd}” is not allowed. Take 1 to 20 small letters from a to z.`
      return /^[a-z]+( [a-z]+)*$/.test(text) ? undefined : 'Text: small letters from a to z only, one space between two words, none at the beginning or the end.'
    },
  },
  examples: [
    { in: { stems: ['bake', 'fl', 'bak', 'sug'], text: 'bakers sift flour and sugar' }, out: 'bak sift fl and sug', why: 'bakers begins with bake and with bak, and bak is shorter. No stem fits sift or and, so they stay.' },
    { in: { stems: ['art', 'arti', 'par'], text: 'smart artists party' }, out: 'smart art par', why: 'There is an art in smart, but smart does not begin with it.' },
    { in: { stems: ['tea', 'teapot'], text: 'tea te teas' }, out: 'tea te tea', why: 'tea begins with itself. te is shorter than each of the stems, so none can fit.' },
  ],
  limits: [
    { is: '1 to 1,000 stems', so: 'Comparing each word with each stem can take 1,000 comparisons for a single word.' },
    { is: 'Up to 20 letters in a stem', so: 'Only the first 20 letters of a word matter. After that it is certain that no stem fits.', met: ({ stems }) => stems.some((x) => x.length === 20) },
    { is: 'Up to 100,000 letters in the text', so: 'That can be 50,000 words, each with one letter. All of them together against all stems make 50 million comparisons.' },
  ],
  hints: [
    'Take one word. Which entries of the list could be its stem at all? They have to be beginnings of the word, and a word with 6 letters has only 6 of those.',
    'Try the beginnings from the short to the long one. Why may you stop at the first one that is in the list?',
    'For bak you look up b, then ba, then bak, and read the b three times. How would the stems have to be stored so that each letter is read only once?',
  ],
  asks: {
    views: { words: { type: 'row', label: 'text', index: false }, stems: { type: 'row', label: 'stems', index: false } },
    *steps({ stems, text }) {
      const words = text.split(' '), draw = (say, tone, marks, cells = words) => ({ say, words: { cells, tone }, stems: { cells: stems, tone: marks } })
      yield draw('A telegram with five words, and a list of stems. Each letter costs money.', {}, {})
      yield draw('bakers begins with bak. So bak is enough, the receiver has the same list.', { now: [0] }, { good: [2] })
      yield draw('It begins with bake too. But the shortest stem that fits is taken, whatever its place in the list.', { now: [0] }, { good: [2], bad: [0] })
      yield draw('sift begins with s, as sug does. That is not enough: the whole stem has to stand at the beginning. So sift stays.', { bad: [1] }, { pair: [3] })
      yield draw('This text is sent: bak sift fl and sug. The number of words and their order are as before.', { good: [0, 2, 4], kept: [1, 3] }, {}, ['bak', 'sift', 'fl', 'and', 'sug'])
    },
  },
  cases: [
    { name: 'One word that is a stem', in: { stems: ['sun'], text: 'sun' } },
    { name: 'The stem is longer than the word', in: { stems: ['window'], text: 'win wind windows' } },
    { name: 'A single letter is a stem', in: { stems: ['ba', 'b', 'bab'], text: 'baby abba b' } },
    { name: 'No stem fits', in: { stems: ['x', 'yz'], text: 'the box is yellow' } },
    { name: 'Stem inside and at the end', in: { stems: ['on', 'to'], text: 'onion balloon button tonic' } },
    { name: 'The same word three times', in: { stems: ['gre', 'gree'], text: 'green green green' } },
    { name: 'The letters part at the very last one', in: { stems: ['abca', 'abcb'], text: 'abcc abcbb abc' } },
    { name: 'The same stem twice', in: { stems: ['no', 'no'], text: 'nobody knows' } },
    { name: 'A single letter', in: { stems: ['a'], text: 'a' } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n === undefined) return { stems: r.list(r.int(1, 4), () => r.word(r.chance(0.2) ? 1 : r.int(2, 3), 'ab')), text: r.list(r.int(1, 5), () => r.word(r.int(1, 5), 'ab')).join(' ') }
    const words = []
    for (let left = n; left > 0; left -= words.at(-1).length + 1) words.push(r.word(Math.min(left, r.int(1, 9)), 'aeinrst'))
    return { stems: r.list(Math.min(1000, n), () => r.word(r.int(3, 8), 'aeinrst')), text: words.join(' ') }
  },
  // Stems of 20 letters that differ only at the end, and words that come very close to them
  worst(n) {
    const end = (i) => LETTERS[i % 26] + LETTERS[Math.floor(i / 26) % 26] + LETTERS[Math.floor(i / 676) % 26], close = 'a'.repeat(17)
    let text = ''
    for (let i = 0; text.length < n; i++) text += `${text && ' '}${close}${i % 5 ? 'zz' : end(i % 900)}${i % 3 ? 'z' : ''}`
    return { stems: range(0, Math.min(1000, Math.max(1, n))).map((i) => close + end(i)), text: text.slice(0, Math.max(1, n)).trim() }
  },

  approaches: [
    {
      id: 'compare-with-every-stem',
      name: 'Compare each word with every stem',
      time: 'O(n · L)', space: 'O(L)',
      growth: false,
      cost: 'n is the number of stems, L the number of letters in the text. For each stem the letters of the whole text are read once at worst. The new text needs room too.',
      idea: [
        'Take one word after the other. Go through the whole list and look which stems stand at its beginning.',
        'Remember the shortest one so far in `best`. At first this is the word itself, because without a stem it stays as it is.',
      ],
      right: 'Every stem is compared with every word, so none that fits is overlooked. `best` only changes when a shorter one is found, so at the end it holds the shortest.',
      use: 'For a short list. With ten stems nothing is gained by preparing anything.',
      views: { word: { type: 'row', label: 'word', index: false }, stems: { type: 'row', label: 'stems', index: false }, sent: { type: 'row', label: 'to send', index: false } },
      *steps({ stems, text }) {
        const sent = []
        let first = true
        for (const word of text.split(' ')) {
          let best = word
          const gone = []
          let good = []
          const draw = (at, say, tone, letters = {}) => ({ at, say, vars: { best }, word: { cells: word, tone: letters }, stems: { cells: stems, tone: { gone, good, ...tone } }, sent: { cells: [...sent] } })
          yield draw('word', `${first ? 'For every word the shortest stem with which it begins is wanted. ' : ''}The word is ${word}. No stem was found yet, so best is the word itself.`, {})
          first = false
          for (const [i, stem] of stems.entries()) {
            const same = [...stem].findIndex((x, j) => x !== word[j]), fits = same < 0
            const tone = fits ? { good: range(0, stem.length) } : { good: range(0, same), bad: same < word.length ? [same] : [] }
            if (fits && stem.length < best.length) {
              gone.push(...good)
              best = stem
              good = [i]
              yield draw(['compare', 'shorter'], `${word} begins with ${stem}. That is shorter than what we had, so best is ${stem}.`, {}, tone)
              continue
            }
            const why = fits ? `${word} begins with ${stem}, but best is not longer: ${best} stays.` : same >= word.length ? `${stem} has more letters than ${word}. It cannot fit.` : `${stem} does not fit: letter ${same + 1} is ${word[same]} in the word and ${stem[same]} in the stem.`
            yield draw('compare', why, { [fits ? 'pair' : 'bad']: [i] }, tone)
            gone.push(i)
          }
          sent.push(best)
          yield draw('take', best === word ? `The list is through, and nothing shorter was found. Send ${word} as it is.` : `The list is through. Send ${best} instead of ${word}.`, {}, { good: range(0, best.length), gone: range(best.length, word.length) })
        }
        return sent.join(' ')
      },
      code: {
        python: `
def shorten(stems, text):
    sent = []
    for word in text.split(" "):
        best = word                                            #@ word
        for stem in stems:
            if len(stem) < len(best) and word.startswith(stem):   #@ compare
                best = stem                                    #@ shorter
        sent.append(best)                                      #@ take
    return " ".join(sent)
`,
        js: `
function shorten(stems, text) {
  const sent = [];
  for (const word of text.split(' ')) {
    let best = word;                                           //@ word
    for (const stem of stems) {
      if (stem.length < best.length && word.startsWith(stem)) best = stem;   //@ compare shorter
    }
    sent.push(best);                                           //@ take
  }
  return sent.join(' ');
}
`,
        java: `
import java.util.*;

class Solution {
  static String shorten(String[] stems, String text) {
    List<String> sent = new ArrayList<>();
    for (String word : text.split(" ")) {
      String best = word;                                      //@ word
      for (String stem : stems) {
        if (stem.length() < best.length() && word.startsWith(stem)) best = stem;   //@ compare shorter
      }
      sent.add(best);                                          //@ take
    }
    return String.join(" ", sent);
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

string shorten(vector<string>& stems, string text) {
  string sent, word;
  stringstream words(text);
  while (words >> word) {
    string best = word;                                        //@ word
    for (const string& stem : stems) {
      if (stem.size() < best.size() && word.compare(0, stem.size(), stem) == 0) best = stem;   //@ compare shorter
    }
    sent += (sent.empty() ? "" : " ") + best;                  //@ take
  }
  return sent;
}
`,
      },
    },
    {
      id: 'try-each-beginning',
      name: 'Look up each beginning of the word in a set',
      time: 'O(S + L · k)', space: 'O(S + L)',
      growth: false,
      cost: 'S counts the letters of all stems, L those of the text, and k is the length of the longest stem. To look up a beginning all its letters are read, and there are at most k beginnings for a word.',
      idea: [
        'Turn the question round. Do not ask which stems fit the word, ask which beginnings of the word are stems. The word bakers has only six: b, ba, bak, bake, baker, bakers.',
        'Put all stems into a hash set. It says in one step whether a text is in it, however many stems there are.',
        'Look up the beginnings from the shortest on, and stop at the first hit. No stem has more letters than the `longest` one, so you can stop there as well.',
      ],
      right: 'A stem fits exactly when it is one of the beginnings of the word. These are tried in the order of their length, so the first hit is the shortest stem that fits, and longer ones need not be looked at.',
      use: 'The shortest code for a long list. As long as the stems are short, it is hardly slower than a tree of letters.',
      views: { word: { type: 'row', label: 'word, the beginning so far is marked', index: false }, stems: { type: 'set', label: 'set of all stems' }, sent: { type: 'row', label: 'to send', index: false } },
      *steps({ stems, text }) {
        const all = [...new Set(stems)], sent = [], longest = Math.max(...stems.map((x) => x.length))
        const draw = (at, say, vars, word, letters = {}, tone = {}) => ({ at, say, vars, word: { cells: word, tone: letters }, stems: { cells: all, tone }, sent: { cells: [...sent] } })
        yield draw('set', `Which stem is the shortest one at the beginning of each word? Put all stems into a set, so that one look tells whether a text is a stem. The longest has ${longest} ${longest === 1 ? 'letter' : 'letters'}.`, { longest }, '')
        for (const word of text.split(' ')) {
          let found = false
          for (let end = 1; end <= Math.min(word.length, longest); end++) {
            const start = word.slice(0, end), here = range(0, end)
            if (all.includes(start)) {
              sent.push(start)
              found = true
              yield draw('hit', `${start} is a stem. All shorter beginnings were tried before, so it is the shortest one. Send ${start} and leave the rest out.`, { start }, word, { good: here, gone: range(end, word.length) }, { good: [start] })
              break
            }
            yield draw('look', `${end === 1 ? `The word is ${word}. Its shortest beginning is` : 'One letter more:'} ${start}. That is no stem.`, { start }, word, { now: here })
          }
          if (!found) {
            sent.push(word)
            yield draw('none', `${word.length > longest ? `Longer beginnings need no look, because no stem has more than ${longest} ${longest === 1 ? 'letter' : 'letters'}` : 'That was the whole word'}. No stem fits, so send ${word} as it is.`, {}, word, { kept: range(0, word.length) })
          }
        }
        return sent.join(' ')
      },
      code: {
        python: `
def shorten(stems, text):
    known = set(stems)                              #@ set
    longest = max(len(stem) for stem in stems)      #@ set

    def cut(word):
        for end in range(1, min(len(word), longest) + 1):
            start = word[:end]                      #@ look
            if start in known:                      #@ look
                return start                        #@ hit
        return word                                 #@ none

    return " ".join(cut(word) for word in text.split(" "))
`,
        js: `
function shorten(stems, text) {
  const known = new Set(stems);                     //@ set
  const longest = Math.max(...stems.map((stem) => stem.length));   //@ set

  function cut(word) {
    for (let end = 1; end <= word.length && end <= longest; end++) {
      const start = word.slice(0, end);             //@ look
      if (known.has(start)) return start;           //@ hit
    }
    return word;                                    //@ none
  }

  return text.split(' ').map(cut).join(' ');
}
`,
        java: `
import java.util.*;

class Solution {
  static String shorten(String[] stems, String text) {
    Set<String> known = new HashSet<>(Arrays.asList(stems));   //@ set
    int longest = 0;
    for (String stem : stems) longest = Math.max(longest, stem.length());   //@ set
    String[] words = text.split(" ");
    for (int i = 0; i < words.length; i++) words[i] = cut(words[i], known, longest);
    return String.join(" ", words);
  }

  static String cut(String word, Set<String> known, int longest) {
    for (int end = 1; end <= Math.min(word.length(), longest); end++) {
      String start = word.substring(0, end);        //@ look
      if (known.contains(start)) return start;      //@ hit
    }
    return word;                                    //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <sstream>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

string cut(const string& word, const unordered_set<string>& known, size_t longest) {
  for (size_t end = 1; end <= min(word.size(), longest); end++) {
    string start = word.substr(0, end);             //@ look
    if (known.count(start)) return start;           //@ hit
  }
  return word;                                      //@ none
}

string shorten(vector<string>& stems, string text) {
  unordered_set<string> known(stems.begin(), stems.end());   //@ set
  size_t longest = 0;
  for (const string& stem : stems) longest = max(longest, stem.size());   //@ set
  string sent, word;
  stringstream words(text);
  while (words >> word) sent += (sent.empty() ? "" : " ") + cut(word, known, longest);
  return sent;
}
`,
      },
    },
    {
      id: 'tree-of-letters',
      name: 'A tree of letters, stop at the first mark',
      time: 'O(S + L)', space: 'O(S + L)',
      growth: false,
      cost: 'S counts the letters of all stems, L those of the text. Each letter of a stem is stored once at most, and each letter of the text is read once at most, many are not read at all.',
      idea: [
        'Store the stems in a tree of letters, a trie. Each step down adds one letter, and stems with the same beginning share their way. Where a stem ends, the node gets a mark.',
        'Read a word letter by letter and go down along with it. At the first mark stop: the letters read so far are the stem.',
        'If no child has the next letter, no stem fits, and the word stays as it is. The same holds if the word ends before a mark was reached.',
      ],
      right: 'The way from the root to a node spells exactly one beginning. So while you go down, the letters read are always the beginning of at least one stem. Marks are met in the order of length, so the first one belongs to the shortest stem that fits. If the way breaks off, no stem begins like this word, and further letters cannot mend that.',
      use: 'When the stems are many or long, or when the text comes in letter by letter. At each letter you know whether a stem is still possible.',
      views: { tree: { type: 'tree', label: 'stems as a tree of letters' }, word: { type: 'row', label: 'word' }, sent: { type: 'row', label: 'to send', index: false } },
      *steps({ stems, text }) {
        const cells = [''], kids = [[]], ends = new Set(), sent = []
        const find = (node, letter) => kids[node].find((j) => cells[j] === letter)
        const below = (i) => kids[i].flatMap((j) => [j, ...below(j)])
        // What hangs below a mark is never reached
        const lost = () => [...ends].flatMap(below)
        const draw = (at, say, tone, word = '', read, letters = {}) => ({
          at, say,
          tree: { cells, kids: kids.map((k) => [...k, null, null]), notes: Object.fromEntries([...ends].filter((i) => !lost().includes(i)).map((i) => [i, 'end'])), tone: { kept: [...ends], ...tone, gone: lost() } },
          word: { cells: word, at: read === undefined ? {} : { read }, tone: letters }, sent: { cells: [...sent] },
        })
        for (const [n, stem] of stems.entries()) {
          const path = [0], intro = n ? '' : 'To find the shortest stem quickly, store them letter by letter. '
          let fresh = 0, stopped = false
          for (const letter of stem) {
            if (ends.has(path.at(-1))) { stopped = true; break }
            let next = find(path.at(-1), letter)
            if (next === undefined) { next = cells.length; cells.push(letter); kids.push([]); kids[path.at(-1)].push(next); fresh++ }
            path.push(next)
          }
          const node = path.at(-1), old = path.length - 1 - fresh, way = path.slice(1)
          if (stopped) { yield draw('stop', `${intro}${stem}: on the way there is a mark already, after ${stem.slice(0, way.length)}. Every word that begins with ${stem} stops there, so ${stem} is not needed.`, { pair: way }, stem, undefined, { good: range(0, way.length), gone: range(way.length, stem.length) }); continue }
          ends.add(node)
          const under = below(node), had = stem.slice(0, old), news = stem.slice(old)
          yield draw([...(fresh ? ['add'] : []), 'step', 'mark'], `${intro}${stem}: ${old ? `${list(had)} ${old === 1 ? 'is' : 'are'} there already${fresh ? `, ${list(news)} ${fresh === 1 ? 'is' : 'are'} new` : ''}` : `${fresh === 1 ? `hang ${stem} below the root` : `hang ${list(stem)} below each other`}`}. The last one gets a mark, for an end.${under.length ? ' What hangs below it will never be reached.' : ''}`, { now: way, good: [node] }, stem)
        }
        for (const word of text.split(' ')) {
          const path = []
          let node = 0, i = 0, result = word
          for (; i < word.length; i++) {
            const next = find(node, word[i]), start = i ? '' : `The word is ${word}. `
            if (next === undefined) {
              sent.push(word)
              yield draw('none', `${start}${i ? `Below ${word.slice(0, i)} no way leads to ${word[i]}` : `No stem begins with ${word[0]}`}. So none fits, and the other letters need no look. Send ${word}.`, { now: path }, word, i, { good: range(0, i), bad: [i] })
              break
            }
            node = next
            path.push(node)
            if (ends.has(node)) {
              result = word.slice(0, i + 1)
              sent.push(result)
              yield draw('found', `${start}${word[i]} has a mark: ${result} is a stem, and no shorter one was met. ${result === word ? `Send ${result}.` : `Send ${result}, the rest need not be read.`}`, { now: path, good: [node] }, word, i, { good: range(0, i + 1), gone: range(i + 1, word.length) })
              break
            }
            yield draw('read', `${start}Go down to ${word[i]}. There is no mark, so ${word.slice(0, i + 1)} is only the beginning of a stem. Read on.`, { now: path }, word, i, { good: range(0, i + 1) })
          }
          if (i === word.length) {
            sent.push(word)
            yield draw('none', `The word is over and no mark was met. Every stem on this way is longer than ${word}. Send it as it is.`, { now: path }, word, undefined, { kept: range(0, word.length) })
          }
        }
        return sent.join(' ')
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.next = {}
        self.end = False


def shorten(stems, text):
    root = Node()
    for stem in stems:
        add(root, stem)
    return " ".join(cut(root, word) for word in text.split(" "))


def add(root, stem):
    node = root
    for letter in stem:
        if node.end:
            return                               #@ stop
        if letter not in node.next:
            node.next[letter] = Node()           #@ add
        node = node.next[letter]                 #@ step
    node.end = True                              #@ mark


def cut(root, word):
    node = root
    for i, letter in enumerate(word):
        if letter not in node.next:              #@ none
            return word                          #@ none
        node = node.next[letter]                 #@ read
        if node.end:
            return word[:i + 1]                  #@ found
    return word                                  #@ none
`,
        js: `
function shorten(stems, text) {
  const root = { next: new Map(), end: false };
  for (const stem of stems) add(root, stem);
  return text.split(' ').map((word) => cut(root, word)).join(' ');
}

function add(root, stem) {
  let node = root;
  for (const letter of stem) {
    if (node.end) return;                        //@ stop
    if (!node.next.has(letter)) {
      node.next.set(letter, { next: new Map(), end: false });   //@ add
    }
    node = node.next.get(letter);                //@ step
  }
  node.end = true;                               //@ mark
}

function cut(root, word) {
  let node = root;
  for (let i = 0; i < word.length; i++) {
    if (!node.next.has(word[i])) return word;    //@ none
    node = node.next.get(word[i]);               //@ read
    if (node.end) return word.slice(0, i + 1);   //@ found
  }
  return word;                                   //@ none
}
`,
        java: `
class Solution {
  static class Node {
    Node[] next = new Node[26];
    boolean end;
  }

  static String shorten(String[] stems, String text) {
    Node root = new Node();
    for (String stem : stems) add(root, stem);
    String[] words = text.split(" ");
    for (int i = 0; i < words.length; i++) words[i] = cut(root, words[i]);
    return String.join(" ", words);
  }

  static void add(Node root, String stem) {
    Node node = root;
    for (char letter : stem.toCharArray()) {
      if (node.end) return;                      //@ stop
      if (node.next[letter - 'a'] == null) {
        node.next[letter - 'a'] = new Node();    //@ add
      }
      node = node.next[letter - 'a'];            //@ step
    }
    node.end = true;                             //@ mark
  }

  static String cut(Node root, String word) {
    Node node = root;
    for (int i = 0; i < word.length(); i++) {
      node = node.next[word.charAt(i) - 'a'];    //@ read
      if (node == null) return word;             //@ none
      if (node.end) return word.substring(0, i + 1);   //@ found
    }
    return word;                                 //@ none
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

struct Node {
  Node* next[26] = {};
  bool end = false;
};

void add(Node* root, const string& stem) {
  Node* node = root;
  for (char letter : stem) {
    if (node->end) return;                       //@ stop
    Node*& child = node->next[letter - 'a'];
    if (!child) child = new Node();              //@ add
    node = child;                                //@ step
  }
  node->end = true;                              //@ mark
}

string cut(Node* root, const string& word) {
  Node* node = root;
  for (size_t i = 0; i < word.size(); i++) {
    node = node->next[word[i] - 'a'];            //@ read
    if (!node) return word;                      //@ none
    if (node->end) return word.substr(0, i + 1); //@ found
  }
  return word;                                   //@ none
}

string shorten(vector<string>& stems, string text) {
  Node root;
  for (const string& stem : stems) add(&root, stem);
  string sent, word;
  stringstream words(text);
  while (words >> word) sent += (sent.empty() ? "" : " ") + cut(&root, word);
  return sent;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first stem of the list that fits',
      js: `
function shorten(stems, text) {
  return text.split(' ').map((word) => stems.find((stem) => word.startsWith(stem)) ?? word).join(' ');
}
`,
    },
    {
      name: 'Also takes a stem that stands inside of the word',
      js: `
function shorten(stems, text) {
  const sorted = [...stems].sort((a, b) => a.length - b.length);
  return text.split(' ').map((word) => sorted.find((stem) => word.includes(stem)) ?? word).join(' ');
}
`,
    },
    {
      name: 'Has no end marks and cuts where the word leaves the tree of letters',
      js: `
function shorten(stems, text) {
  return text.split(' ').map((word) => {
    let end = 0;
    while (end < word.length && stems.some((stem) => stem.startsWith(word.slice(0, end + 1)))) end++;
    return end ? word.slice(0, end) : word;
  }).join(' ');
}
`,
    },
    {
      name: 'Leaves out words for which there is no stem',
      js: `
function shorten(stems, text) {
  const sorted = [...stems].sort((a, b) => a.length - b.length);
  return text.split(' ').map((word) => sorted.find((stem) => word.startsWith(stem))).filter(Boolean).join(' ');
}
`,
    },
  ],
  mistakes: [
    { title: 'Being content with the first hit in the list', text: 'The order of the list says nothing about length. Compare with all stems, or try the beginnings of the word from the short to the long one.', wrong: 'Takes the first stem of the list that fits', shows: { stems: ['ab', 'a'], text: 'abc' } },
    { title: 'Searching the whole word', text: 'A function such as `includes` also finds a stem in the middle or at the end. Here only the beginning counts.', wrong: 'Also takes a stem that stands inside of the word', shows: { stems: ['ear'], text: 'pear' } },
    { title: 'Leaving out the marks', text: 'Without a mark the tree does not know which ways are whole stems. If two stems share letters or a word has only the first letters of one, it is cut in the wrong place.', wrong: 'Has no end marks and cuts where the word leaves the tree of letters', shows: { stems: ['sun'], text: 'sea' } },
    { title: 'Dropping words without a stem', text: 'They stay as they are. The text that is sent has as many words as the one you got.', wrong: 'Leaves out words for which there is no stem', shows: { stems: ['b'], text: 'a boat' } },
    { title: 'Making every beginning of a long word', text: 'A word with 100,000 letters has as many beginnings, and together they have five billion letters. Stop at the length of the longest stem.' },
  ],
  questions: [
    { q: 'What changes if the longest stem is wanted?', a: 'Then store every stem in full: take the early return out of `add`. And do not stop at the first mark, but remember it and go on as long as there is a way. The last mark you have met is the longest stem. Routers find the way for an address like this.' },
    { q: 'Is the tree of letters always faster than the set?', a: 'No. With short stems the set reads only a few letters twice, and a look into it is quick. The tree gains when the stems are long, and it uses more memory: a node for each letter that is not shared.' },
    { q: 'Could I sort the stems instead?', a: 'Yes. In sorted order the shorter stem stands before the longer one with the same beginning. Throw away every stem that begins with the one kept before it. Then for each word only one is left to compare, the last one that is not larger, and halving finds it.' },
    { q: 'Do search engines shorten words like this?', a: 'They do something similar so that baker and bakers are found together. But they mostly use rules for endings and exceptions, not a list of beginnings, because too short a stem throws different words together.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'count-words-with-a-given-beginning', 'suggest-words-while-typing', 'is-any-number-the-start-of-another'],
}
