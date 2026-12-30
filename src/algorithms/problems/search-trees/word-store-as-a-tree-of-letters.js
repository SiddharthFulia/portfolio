const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
const list = (letters) => [...letters].join(', ')

export default {
  rank: 42,
  title: 'Word store as a tree of letters',
  known: ['trie', 'prefix tree'],
  also: ['implement trie', 'dictionary with prefix search', 'digital tree'],
  level: 'medium',
  tags: ['trie', 'design', 'hash map', 'tree'],
  topics: ['tries', 'hash-tables'],
  about: 'Build a store for words that also knows at once whether any word begins with the letters you have so far.',

  task: [
    'In a word game you lay letters one after another. The game has to know whether the row is a word already, and whether it can still become one. Build the class `WordStore` for it.',
    '`add(word)` puts a word into the store. `has(word)` returns true if exactly this word was added before. `begins(text)` returns true if at least one stored word begins with `text`. A word also begins with itself. Adding a word twice changes nothing.',
  ],
  call: {
    kind: 'class',
    name: 'WordStore',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', least: 1, upTo: 50000, most: 10 } },
    does: { add: { takes: { word: 'string' } }, has: { takes: { word: 'string' }, gives: 'bool' }, begins: { takes: { text: 'string' }, gives: 'bool' } },
    valid: ({ calls }) => (calls.some(([, x]) => !/^[a-z]{1,10}$/.test(x)) ? 'Each word needs 1 to 10 small letters from a to z.' : undefined),
  },
  examples: [
    { in: { calls: [['add', 'pear'], ['has', 'pea'], ['begins', 'pea'], ['add', 'pea'], ['has', 'pea'], ['add', 'plum'], ['begins', 'pl'], ['has', 'plums']] }, out: [null, false, true, null, true, null, true, false], why: 'After `pear` was added, `pea` is only a beginning. It becomes a word when it is added itself. No stored word is as long as `plums`.' },
    { in: { calls: [['add', 'sand'], ['add', 'sandal'], ['has', 'sand'], ['begins', 'sandal'], ['begins', 'and']] }, out: [null, null, true, true, false], why: 'The longer word does not push out the shorter one. `sandal` begins with itself. `and` stands inside of both words, but not at the beginning.' },
    { in: { calls: [['has', 'a'], ['begins', 'a'], ['add', 'a'], ['has', 'a']] }, out: [false, false, null, true], why: 'An empty store knows no word and no beginning.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'With 25,000 words and as many questions, comparing each with each means 625 million comparisons.' },
    { is: 'Words of 1 to 10 small letters, a to z', so: 'Work that depends only on the length of a word is at most 10 steps for each call.', met: ({ calls }) => calls.some(([, x]) => x.length === 10) && calls.some(([, x]) => x.length === 1) },
  ],
  hints: [
    'A set of all words answers `has` at once. Why does it not help with `begins`?',
    '`pear`, `pea` and `peach` share their first three letters. How often do you have to store `pea`?',
    'Let every letter be a step to the next node. Words with the same beginning walk the same way until they part. How do you see in a node that a word ends there?',
  ],
  asks: {
    views: { words: { type: 'set', label: 'words added so far' }, text: { type: 'row', label: 'the word of the call', index: false } },
    *steps() {
      const draw = (say, words, text, tone, wordsTone = {}, vars = {}) => ({ say, vars, words: { cells: words, tone: wordsTone }, text: { cells: text, tone: { [tone]: [...text].map((_, i) => i) } } })
      yield draw('add puts a word into the store. It gives nothing back.', ['pear'], 'pear', 'good', { good: ['pear'] })
      yield draw('has asks for the whole word. pear is there, pea was never added. So the answer is false.', ['pear'], 'pea', 'bad', {}, { answer: false })
      yield draw('begins asks whether a word starts like this. pear does, so the answer is true.', ['pear'], 'pea', 'good', { pair: ['pear'] }, { answer: true })
      yield draw('Now pea is added as a word of its own. From here on has answers true for it.', ['pear', 'pea'], 'pea', 'good', { good: ['pea'] }, { answer: true })
      yield draw('plum starts with pl, so begins answers true.', ['pear', 'pea', 'plum'], 'pl', 'good', { pair: ['plum'] }, { answer: true })
      yield draw('plums is longer than any word here. A stored word that is part of it does not count.', ['pear', 'pea', 'plum'], 'plums', 'bad', { bad: ['plum'] }, { answer: false })
    },
  },
  cases: [
    { name: 'Questions to an empty store', in: { calls: [['begins', 'x'], ['has', 'xy']] } },
    { name: 'The same word twice', in: { calls: [['add', 'oak'], ['add', 'oak'], ['has', 'oak'], ['begins', 'oa'], ['has', 'oa']] } },
    { name: 'Short word after the long one', in: { calls: [['add', 'fern'], ['add', 'fe'], ['has', 'fe'], ['has', 'fern'], ['has', 'fer']] } },
    { name: 'Long word after the short one', in: { calls: [['add', 'fe'], ['add', 'fern'], ['has', 'fe'], ['has', 'fern'], ['has', 'fer']] } },
    { name: 'A word is its own beginning', in: { calls: [['add', 'elm'], ['begins', 'elm'], ['begins', 'elms'], ['has', 'elm']] } },
    { name: 'Same end, other beginning', in: { calls: [['add', 'rose'], ['begins', 'ose'], ['has', 'ose'], ['begins', 'r']] } },
    { name: 'One letter ten times', in: { calls: [['add', 'zzzzzzzzzz'], ['has', 'z'], ['has', 'zzzzzzzzzz'], ['begins', 'zzzzzzzzz'], ['has', 'zzzzzzzzz']] } },
    { name: 'All words with two letters', in: { calls: [['add', 'aa'], ['add', 'ba'], ['add', 'bb'], ['has', 'ab'], ['begins', 'a'], ['has', 'ba'], ['begins', 'ab']] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 10)) {
    const big = n > 10, word = () => (big ? r.word(r.int(1, 10), 'aeinrst') : r.word(r.int(1, 4), r.chance(0.6) ? 'ab' : 'abc'))
    return { calls: r.list(n, () => [r.pick(['add', 'has', 'begins']), word()]) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => { let x = i * 7919, word = ''; while (word.length < 10) { word += LETTERS[x % 26]; x = Math.floor(x / 26) } return [i < n / 2 ? 'add' : i % 2 ? 'has' : 'begins', word] }) }),

  approaches: [
    {
      id: 'list-of-words',
      name: 'Keep a list and compare with every word',
      time: 'O(n² · k)', space: 'O(n · k)',
      growth: false,
      cost: 'For n calls with words of up to k letters. Each call may have to look at every word in the list, and comparing two words takes up to k steps.',
      idea: 'Put the words into a list. For `has`, go through the list and look for the same word. For `begins`, go through it and look for a word whose first letters are the text.',
      right: 'The list holds exactly the words that were added. Every one of them is looked at, so an equal word or a fitting beginning cannot be missed.',
      use: 'For a few hundred words, where nobody notices the search. Also good as a check while you build something faster.',
      views: { words: { type: 'set', label: 'words in the list' }, text: { type: 'row', label: 'the word of the call', index: false } },
      *steps({ calls }) {
        const words = [], out = []
        const draw = (at, say, call, tone, textTone, answer) => ({ at, say, vars: { call: call.join(' '), ...(answer === undefined ? {} : { answer }) }, words: { cells: words, tone }, text: { cells: call[1], tone: { [textTone]: [...call[1]].map((_, i) => i) } } })
        for (const call of calls) {
          const [verb, x] = call
          if (verb === 'add') {
            const known = words.includes(x)
            if (!known) words.push(x)
            out.push(null)
            yield draw('add', known ? `add ${x}: it is in the list already. Nothing changes.` : `add ${x}: it is not in the list yet, so it goes to the end.`, call, { [known ? 'kept' : 'good']: [x] }, 'now')
            continue
          }
          const fits = (w) => (verb === 'has' ? w === x : w.startsWith(x))
          let answer = false
          for (const w of words) {
            answer = fits(w)
            yield draw(verb, verb === 'has' ? `has ${x}: compare it with ${w}. ${answer ? 'The same word. The answer is true.' : 'Not the same.'}` : `begins ${x}: look at ${w}. ${answer ? `It starts with ${x}. The answer is true.` : 'It starts in another way.'}`, call, { [answer ? 'good' : 'bad']: [w] }, 'now', answer || undefined)
            if (answer) break
          }
          out.push(answer)
          if (!answer) yield draw(verb, `${words.length ? 'The list is at its end and nothing fitted' : `${verb} ${x}: the list is empty`}. The answer is false.`, call, {}, 'bad', false)
        }
        yield { at: 'begin', say: `All ${calls.length === 1 ? 'calls are' : `${calls.length} calls are`} answered. The list holds ${words.length} ${words.length === 1 ? 'word' : 'words'}.`, vars: {}, words: { cells: words } }
        return out
      },
      code: {
        python: `
class WordStore:
    def __init__(self):
        self.words = []                                 #@ begin

    def add(self, word):
        if word not in self.words:                      #@ add
            self.words.append(word)                     #@ add

    def has(self, word):
        return word in self.words                       #@ has

    def begins(self, text):
        return any(word.startswith(text) for word in self.words)   #@ begins
`,
        js: `
class WordStore {
  constructor() {
    this.words = [];                                    //@ begin
  }
  add(word) {
    if (!this.words.includes(word)) this.words.push(word);   //@ add
  }
  has(word) {
    return this.words.includes(word);                   //@ has
  }
  begins(text) {
    return this.words.some((word) => word.startsWith(text));   //@ begins
  }
}
`,
        java: `
import java.util.*;

class WordStore {
  private final List<String> words = new ArrayList<>();     //@ begin

  void add(String word) {
    if (!words.contains(word)) words.add(word);             //@ add
  }

  boolean has(String word) {
    return words.contains(word);                            //@ has
  }

  boolean begins(String text) {
    for (String word : words) {                             //@ begins
      if (word.startsWith(text)) return true;               //@ begins
    }
    return false;                                           //@ begins
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

class WordStore {
  vector<string> words;                                     //@ begin

 public:
  void add(const string& word) {
    if (!has(word)) words.push_back(word);                  //@ add
  }

  bool has(const string& word) {
    for (const string& w : words) {                         //@ has
      if (w == word) return true;                           //@ has
    }
    return false;                                           //@ has
  }

  bool begins(const string& text) {
    for (const string& w : words) {                         //@ begins
      if (w.compare(0, text.size(), text) == 0) return true;   //@ begins
    }
    return false;                                           //@ begins
  }
};
`,
      },
    },
    {
      id: 'set-of-beginnings',
      name: 'Write every beginning into a set',
      time: 'O(n · k²)', space: 'O(n · k²)',
      growth: false,
      cost: 'A word with k letters has k beginnings, and together they are about k²/2 letters long. All of them are built and stored. A question is a single look into a set.',
      idea: [
        'A set can only say whether something is in it. So put into it what will be asked for: when `pear` is added, `p`, `pe`, `pea` and `pear` go into a set of beginnings.',
        'The word itself also goes into a second set, the set of words. `has` looks into that one, `begins` into the first.',
      ],
      right: 'A text is the beginning of a stored word exactly when it was written down with that word, because all beginnings were written down. The second set keeps apart what is a word and what is only the start of one.',
      use: 'Quick to write and quick to ask, as long as the words are short. With long texts the many copies of the same letters fill the memory.',
      views: { words: { type: 'set', label: 'words' }, starts: { type: 'set', label: 'all beginnings' } },
      *steps({ calls }) {
        const words = new Set(), starts = new Set(), out = []
        const draw = (at, say, call, wordsTone, startsTone, answer) => ({ at, say, vars: { call: call.join(' '), ...(answer === undefined ? {} : { answer }) }, words: { cells: words, tone: wordsTone }, starts: { cells: starts, tone: startsTone } })
        for (const call of calls) {
          const [verb, x] = call
          if (verb === 'add') {
            const all = [...x].map((_, i) => x.slice(0, i + 1)), fresh = all.filter((s) => !starts.has(s))
            words.add(x)
            yield draw('word', `add ${x}: the word itself goes into the set of words.`, call, { good: [x] }, {})
            all.forEach((s) => starts.add(s))
            out.push(null)
            yield draw('starts', fresh.length === all.length ? `Its beginnings go into the other set: ${list(all)}.` : fresh.length ? `Of its beginnings ${list(all.filter((s) => !fresh.includes(s)))} ${all.length - fresh.length === 1 ? 'is' : 'are'} there already. New: ${list(fresh)}.` : 'All of its beginnings are there already.', call, {}, { kept: all.filter((s) => !fresh.includes(s)), good: fresh })
          } else {
            const set = verb === 'has' ? words : starts, answer = set.has(x), tone = answer ? { good: [x] } : {}
            out.push(answer)
            yield draw(verb, verb === 'has' ? `has ${x}: look only into the set of words. It is ${answer ? 'there' : 'not there'}, the answer is ${answer}.` : `begins ${x}: look into the set of beginnings. It is ${answer ? 'there' : 'not there'}, the answer is ${answer}.`, call, verb === 'has' ? tone : {}, verb === 'has' ? {} : tone, answer)
          }
        }
        yield { at: 'begin', say: `Done. For ${words.size} ${words.size === 1 ? 'word' : 'words'} the second set holds ${starts.size} ${starts.size === 1 ? 'entry' : 'entries'}.`, vars: {}, words: { cells: words }, starts: { cells: starts } }
        return out
      },
      code: {
        python: `
class WordStore:
    def __init__(self):
        self.words = set()                              #@ begin
        self.starts = set()                             #@ begin

    def add(self, word):
        self.words.add(word)                            #@ word
        for length in range(1, len(word) + 1):          #@ starts
            self.starts.add(word[:length])              #@ starts

    def has(self, word):
        return word in self.words                       #@ has

    def begins(self, text):
        return text in self.starts                      #@ begins
`,
        js: `
class WordStore {
  constructor() {
    this.words = new Set();                             //@ begin
    this.starts = new Set();                            //@ begin
  }
  add(word) {
    this.words.add(word);                               //@ word
    for (let length = 1; length <= word.length; length++) {   //@ starts
      this.starts.add(word.slice(0, length));           //@ starts
    }
  }
  has(word) {
    return this.words.has(word);                        //@ has
  }
  begins(text) {
    return this.starts.has(text);                       //@ begins
  }
}
`,
        java: `
import java.util.*;

class WordStore {
  private final Set<String> words = new HashSet<>();        //@ begin
  private final Set<String> starts = new HashSet<>();       //@ begin

  void add(String word) {
    words.add(word);                                        //@ word
    for (int length = 1; length <= word.length(); length++) {   //@ starts
      starts.add(word.substring(0, length));                //@ starts
    }
  }

  boolean has(String word) {
    return words.contains(word);                            //@ has
  }

  boolean begins(String text) {
    return starts.contains(text);                           //@ begins
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

class WordStore {
  unordered_set<string> words, starts;                      //@ begin

 public:
  void add(const string& word) {
    words.insert(word);                                     //@ word
    for (int length = 1; length <= (int)word.size(); length++) {   //@ starts
      starts.insert(word.substr(0, length));                //@ starts
    }
  }

  bool has(const string& word) {
    return words.count(word) > 0;                           //@ has
  }

  bool begins(const string& text) {
    return starts.count(text) > 0;                          //@ begins
  }
};
`,
      },
    },
    {
      id: 'tree-of-letters',
      name: 'One node per letter',
      time: 'O(n · k)', space: 'O(n · k)',
      growth: false,
      cost: 'A call follows at most k letters, one node for each. How many words are stored does not matter. A new word needs at most k new nodes, and fewer the more it shares with others.',
      idea: [
        'Begin with an empty root. Every letter leads from one node to the next, so a word is a way down through the tree. Words with the same beginning use the same nodes until they part.',
        'To add a word, follow its letters and build the nodes that are missing. In the last node make a mark: a word ends here.',
        'Both questions follow the letters in the same way. If a node is missing, the answer is false. If you get through, `begins` is content. `has` also looks for the mark.',
      ],
      right: 'Each node stands for exactly one text, the letters on the way from the root down to it. A node is only built when a word passes through, so it exists exactly when some word begins with its text. The mark is set only where a word ended, and nothing ever takes it away.',
      use: 'Whenever words are looked up letter by letter: suggestions while typing, word games, spell checking, the longest fitting route in a network.',
      views: { tree: { type: 'tree', label: 'tree of letters, a word ends at the marked nodes' }, text: { type: 'row', label: 'the word of the call', index: false } },
      *steps({ calls }) {
        // A third, empty child keeps the drawing from taking it for a left and a right side.
        const cells = [''], kids = [[null]], ends = new Set(), out = []
        const find = (node, letter) => kids[node].find((j) => j !== null && cells[j] === letter)
        const draw = (at, say, call, path, read, tone = 'now', answer) => ({
          at, say, vars: call ? { call: call.join(' '), ...(answer === undefined ? {} : { answer }) } : {},
          tree: { cells, kids: kids.map((k) => [...k, null, null]), tone: { kept: [...ends], [tone]: path }, notes: Object.fromEntries([...ends].map((i) => [i, 'end'])) },
          ...(call ? { text: { cells: call[1], tone: { [tone]: [...call[1]].map((_, i) => i).filter((i) => i < read), ...(answer === false && read < call[1].length ? { bad: [read] } : {}) } } } : {}),
        })
        yield { ...draw('begin', 'The tree begins with a root that has no letter. It stands for the empty beginning.', null, [0], 0), text: { cells: calls[0][1] } }
        for (const call of calls) {
          const [verb, x] = call, path = [0]
          let read = 0
          for (let next; read < x.length && (next = find(path.at(-1), x[read])) !== undefined; read++) path.push(next)
          const walked = x.slice(0, read)
          if (verb === 'add') {
            if (read) yield draw('shared', `add ${x}: the way for ${list(walked)} is there already. Follow it down.`, call, path, read)
            for (; read < x.length; read++) {
              cells.push(x[read]); kids.push([null])
              kids[path.at(-1)].push(cells.length - 1)
              path.push(cells.length - 1)
              yield draw('new', `${read ? `Below ${x[read - 1]} there is` : `add ${x}: the root has`} no way for ${x[read]} yet. Build a node for it.`, call, path, read + 1, 'good')
            }
            const known = ends.has(path.at(-1))
            ends.add(path.at(-1))
            out.push(null)
            yield draw('end', known ? `The mark at the last letter is there already, ${x} was added before.` : `The word is through. Mark the last node: ${x} ends here.`, call, path, read, 'good')
            continue
          }
          yield draw('follow', read === x.length ? `${verb} ${x}: follow ${list(walked)} from the root. Every node is there.` : read ? `${verb} ${x}: follow ${list(walked)}, as far as there are nodes.` : `${verb} ${x}: look for ${x[0]} below the root.`, call, path, read)
          const there = read === x.length, answer = there && (verb === 'begins' || ends.has(path.at(-1)))
          out.push(answer)
          if (!there) yield draw('missing', `There is no way for ${x[read]} here. No stored word goes on like this, so the answer is false.`, call, path, read, 'now', false)
          else if (verb === 'begins') yield draw('begins', `This node was built for some word, so a word begins with ${x}. The answer is true.`, call, path, read, 'good', true)
          else yield draw('has', answer ? `The last node has a mark. ${x} was added, the answer is true.` : `The last node has no mark. ${x} is only a beginning, the answer is false.`, call, path, read, answer ? 'good' : 'bad', answer)
        }
        return out
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.next = {}
        self.ends = False


class WordStore:
    def __init__(self):
        self.root = Node()                              #@ begin

    def add(self, word):
        node = self.root
        for letter in word:                             #@ shared
            if letter not in node.next:
                node.next[letter] = Node()              #@ new
            node = node.next[letter]                    #@ shared
        node.ends = True                                #@ end

    def has(self, word):
        node = self.follow(word)
        return node is not None and node.ends           #@ has

    def begins(self, text):
        return self.follow(text) is not None            #@ begins

    def follow(self, text):
        node = self.root
        for letter in text:                             #@ follow
            node = node.next.get(letter)                #@ follow
            if node is None:
                return None                             #@ missing
        return node
`,
        js: `
class Node {
  constructor() {
    this.next = new Map();
    this.ends = false;
  }
}

class WordStore {
  constructor() {
    this.root = new Node();                             //@ begin
  }
  add(word) {
    let node = this.root;
    for (const letter of word) {                        //@ shared
      if (!node.next.has(letter)) node.next.set(letter, new Node());   //@ new
      node = node.next.get(letter);                     //@ shared
    }
    node.ends = true;                                   //@ end
  }
  has(word) {
    const node = this.follow(word);
    return node !== null && node.ends;                  //@ has
  }
  begins(text) {
    return this.follow(text) !== null;                  //@ begins
  }
  follow(text) {
    let node = this.root;
    for (const letter of text) {                        //@ follow
      node = node.next.get(letter);                     //@ follow
      if (!node) return null;                           //@ missing
    }
    return node;
  }
}
`,
        java: `
class WordStore {
  private static class Node {
    final Node[] next = new Node[26];
    boolean ends;
  }

  private final Node root = new Node();                     //@ begin

  void add(String word) {
    Node node = root;
    for (char letter : word.toCharArray()) {                //@ shared
      int i = letter - 'a';
      if (node.next[i] == null) node.next[i] = new Node();  //@ new
      node = node.next[i];                                  //@ shared
    }
    node.ends = true;                                       //@ end
  }

  boolean has(String word) {
    Node node = follow(word);
    return node != null && node.ends;                       //@ has
  }

  boolean begins(String text) {
    return follow(text) != null;                            //@ begins
  }

  private Node follow(String text) {
    Node node = root;
    for (char letter : text.toCharArray()) {                //@ follow
      node = node.next[letter - 'a'];                       //@ follow
      if (node == null) return null;                        //@ missing
    }
    return node;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

class WordStore {
  struct Node {
    Node* next[26] = {};
    bool ends = false;
  };
  Node* root = new Node();                                  //@ begin

  Node* follow(const string& text) {
    Node* node = root;
    for (char letter : text) {                              //@ follow
      node = node->next[letter - 'a'];                      //@ follow
      if (!node) return nullptr;                            //@ missing
    }
    return node;
  }

 public:
  void add(const string& word) {
    Node* node = root;
    for (char letter : word) {                              //@ shared
      Node*& next = node->next[letter - 'a'];
      if (!next) next = new Node();                         //@ new
      node = next;                                          //@ shared
    }
    node->ends = true;                                      //@ end
  }

  bool has(const string& word) {
    Node* node = follow(word);
    return node && node->ends;                              //@ has
  }

  bool begins(const string& text) {
    return follow(text) != nullptr;                         //@ begins
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every beginning for a word',
      js: `
class WordStore {
  constructor() { this.root = {}; }
  add(word) { let node = this.root; for (const c of word) node = node[c] ??= {}; }
  has(word) { let node = this.root; for (const c of word) { node = node[c]; if (!node) return false; } return true; }
  begins(text) { return this.has(text); }
}
`,
    },
    {
      name: 'Moves the mark when a longer word passes',
      js: `
class WordStore {
  constructor() { this.root = { next: {} }; }
  add(word) {
    let node = this.root;
    for (let i = 0; i < word.length; i++) { node = node.next[word[i]] ??= { next: {} }; node.ends = i === word.length - 1; }
  }
  follow(text) { let node = this.root; for (const c of text) { node = node.next[c]; if (!node) return null; } return node; }
  has(word) { return !!this.follow(word)?.ends; }
  begins(text) { return this.follow(text) !== null; }
}
`,
    },
    {
      name: 'Wants at least one more letter behind a beginning',
      js: `
class WordStore {
  constructor() { this.words = new Set(); this.starts = new Set(); }
  add(word) { this.words.add(word); for (let i = 1; i < word.length; i++) this.starts.add(word.slice(0, i)); }
  has(word) { return this.words.has(word); }
  begins(text) { return this.starts.has(text); }
}
`,
    },
    {
      name: 'Finds the text anywhere in a word',
      js: `
class WordStore {
  constructor() { this.words = new Set(); }
  add(word) { this.words.add(word); }
  has(word) { return this.words.has(word); }
  begins(text) { return [...this.words].some((word) => word.includes(text)); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the mark for the end', text: 'Without it `pea` and `pear` cannot be told apart from a store that only holds `pear`. That the way exists says that a word passes here, not that one ends here.', wrong: 'Takes every beginning for a word', shows: { calls: [['add', 'cart'], ['has', 'car']] } },
    { title: 'Overwriting marks on the way', text: 'Only the last node of the new word gets a mark. If the nodes before it are set to “no end”, a shorter word that was added earlier is lost.', wrong: 'Moves the mark when a longer word passes', shows: { calls: [['add', 'car'], ['add', 'cart'], ['has', 'car']] } },
    { title: 'Not counting a word as its own beginning', text: 'The task says that a word begins with itself. Whoever stores only the shorter beginnings answers false for a text that is a complete word.', wrong: 'Wants at least one more letter behind a beginning', shows: { calls: [['add', 'fig'], ['begins', 'fig']] } },
    { title: 'Searching inside of the words', text: 'A test such as “contains” also finds letters in the middle. The comparison has to start at the first letter.', wrong: 'Finds the text anywhere in a word', shows: { calls: [['add', 'grape'], ['begins', 'rap']] } },
  ],
  questions: [
    { q: 'What does the word trie mean?', a: 'It is taken from “retrieval”, finding again. Many people say it like “try”, so that it does not sound like “tree”. Prefix tree means the same thing.' },
    { q: 'Is a trie faster than a hash set?', a: 'For whole words hardly, both have to read all letters of the word. The trie wins as soon as you ask for beginnings, for the next possible letters, or for all words below a node.' },
    { q: 'Should a node hold a map or an array of 26 places?', a: 'The array is quicker and simple when only the letters a to z occur, but most of its places stay empty. A map needs room only for letters that are there, and it takes any sign.' },
    { q: 'How would a word be deleted?', a: 'Take the mark away at its last node. Then go back up and remove every node that has neither a mark nor children, because no other word uses it.' },
  ],
  related: ['count-words-with-a-given-beginning', 'suggest-words-while-typing'],
}
