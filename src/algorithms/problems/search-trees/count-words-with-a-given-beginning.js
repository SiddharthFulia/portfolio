const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (letters) => [...letters].join(', ')
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

export default {
  rank: 153,
  title: 'Count words with a given beginning',
  known: ['trie with counters', 'prefix tree'],
  also: ['prefix count', 'number of strings with prefix', 'startsWith count'],
  level: 'easy',
  sections: ['advanced-strings'],
  tags: ['trie', 'counting', 'sorting', 'binary search', 'hash map'],
  topics: ['tries', 'sorting', 'searching'],
  about: 'Say for many beginnings how many words of a list start with them, without comparing each word every time.',

  task: [
    'A library has a list of `words`, one for each book, namely the first word of its title. Visitors type some letters, and the screen shows how many books are left.',
    'For each entry of `beginnings` count the words that start with it. Return the counts in the same order. A word that occurs several times counts each time, and a word also starts with itself.',
  ],
  call: {
    name: 'countBeginnings',
    takes: {
      words: { type: 'string[]', label: 'Words', letters: 'a-z', least: 1, upTo: 50000, most: 6 },
      beginnings: { type: 'string[]', label: 'Beginnings', letters: 'a-z', least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[]',
    valid({ words, beginnings }) {
      const odd = [...words, ...beginnings].find((x) => !/^[a-z]{1,10}$/.test(x))
      return odd === undefined ? undefined : `“${odd}” is not allowed. Take 1 to 10 small letters from a to z.`
    },
  },
  examples: [
    { in: { words: ['sea', 'sun', 'seal', 'see', 'sea'], beginnings: ['se', 'sea', 'ea'] }, out: [4, 3, 0], why: 'With se begin sea, seal, see and the second sea. With sea begin sea, seal and sea again. ea stands inside of some words, but no word begins with it.' },
    { in: { words: ['a', 'ab', 'abc'], beginnings: ['abcd', 'abc', 'ab', 'a'] }, out: [0, 1, 2, 3], why: 'No word is long enough for abcd. The shorter the beginning, the more words fit.' },
    { in: { words: ['oak'], beginnings: ['o', 'o', 'b'] }, out: [1, 1, 0], why: 'The same question may come twice and gets the same answer.' },
  ],
  limits: [
    { is: '1 to 50,000 words' },
    { is: '1 to 50,000 beginnings', so: 'Comparing each beginning with each word makes 2.5 billion comparisons.' },
    { is: '1 to 10 small letters each', so: 'Work for each letter is cheap: all words together have at most 500,000 letters.', met: ({ words, beginnings }) => words.some((w) => w.length === 10) && beginnings.some((w) => w.length === 1) },
  ],
  hints: [
    'If the words are sorted, where do all those stand that begin with se?',
    'The words with the same beginning form a block. Its two ends are enough to know how many there are.',
    'Or prepare the answers: a word such as sea is counted for exactly three beginnings, s, se and sea. How can words with the same first letters share their counters?',
  ],
  asks: {
    views: { words: { type: 'row', label: 'words' }, text: { type: 'row', label: 'beginning', index: false } },
    *steps({ words, beginnings }) {
      const fits = (b) => words.flatMap((w, i) => (w.startsWith(b) ? [i] : [])), draw = (say, b, tone, vars = {}) => ({ say, vars, words: { cells: words, tone }, text: { cells: b ?? '' } })
      yield draw('You get a list of words and some beginnings. For each beginning you count.', null, {})
      yield draw('Four words begin with se. sun does not, its second letter is another one.', 'se', { good: fits('se'), gone: [1] }, { count: 4 })
      yield draw('sea itself counts for sea, and since it is there twice, it counts twice.', 'sea', { good: fits('sea') }, { count: 3 })
      yield draw('ea stands in the middle of sea and seal. That is no beginning, so the count is 0.', 'ea', { bad: [0, 2, 4] }, { count: 0 })
      yield draw(`The answer holds one number for each beginning: ${beginnings.map((b) => fits(b).length).join(', ')}.`, null, {})
    },
  },
  cases: [
    { name: 'One word, one letter', in: { words: ['x'], beginnings: ['x', 'y'] } },
    { name: 'All words the same', in: { words: ['bee', 'bee', 'bee'], beginnings: ['b', 'bee', 'bees'] } },
    { name: 'The beginning is the longest word', in: { words: ['go', 'gold', 'golden'], beginnings: ['golden', 'gold'] } },
    { name: 'First and last letter of the alphabet', in: { words: ['zz', 'a', 'z', 'aa', 'zebra'], beginnings: ['z', 'a', 'zz'] } },
    { name: 'Beginning inside of a word only', in: { words: ['banana', 'nab'], beginnings: ['ana', 'na', 'ban'] } },
    { name: 'Between two words', in: { words: ['ant', 'cat'], beginnings: ['b', 'c', 'an'] } },
    { name: 'Long words', in: { words: ['sunlight', 'sun', 'sunlight'], beginnings: ['sunlight', 'sunligh', 's'] } },
    { name: 'Words that end in z', in: { words: ['az', 'azz', 'b', 'ba'], beginnings: ['az', 'a', 'b'] } },
    { name: 'A single question', in: { words: ['oak', 'oat'], beginnings: ['oa'] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const big = n !== undefined, word = (long) => (big ? r.word(r.int(1, 10), 'aeinrst') : r.word(r.int(1, long), 'ab'))
    return { words: r.list(n ?? r.int(1, 6), () => word(4)), beginnings: r.list(n ?? r.int(1, 5), () => word(3)) }
  },
  worst(n) {
    const word = (i, long) => { let x = i * 7919, w = ''; while (w.length < long) { w += LETTERS[x % 26]; x = Math.floor(x / 26) } return w }
    return { words: range(0, n).map((i) => word(i, 10)), beginnings: range(0, n).map((i) => word(i * 3, 10 - (i % 3))) }
  },

  approaches: [
    {
      id: 'compare-with-each-word',
      name: 'Compare each beginning with each word',
      time: 'O(n · m · k)', space: 'O(1)',
      growth: false,
      cost: 'n words, m beginnings and up to k letters in each. Every pair is compared. Besides the answer only a counter is needed.',
      idea: 'Do it as a person with paper would. Take the first beginning, go through all words and count those whose first letters are the same. Then take the next beginning and go through all words again.',
      right: 'Every word is looked at for every beginning, and it is counted just when its first letters agree. Equal words are looked at one by one, so each of them counts.',
      use: 'For a few questions to a list this is all you need. Preparing something only pays off with many questions.',
      views: { words: { type: 'row', label: 'words' }, text: { type: 'row', label: 'beginning', index: false } },
      *steps({ words, beginnings }) {
        const counts = []
        const draw = (at, say, text, vars, tone, textTone) => ({ at, say, vars, words: { cells: words, tone }, text: { cells: text, tone: { [textTone]: range(0, text.length) } } })
        for (const text of beginnings) {
          let count = 0
          const good = [], gone = []
          for (const [i, word] of words.entries()) {
            const fits = word.startsWith(text)
            if (fits) count++
            yield draw(fits ? ['compare', 'match'] : 'compare', `${i ? '' : `Beginning ${text}: `}${word} ${fits ? `begins with ${text}. That makes ${count}` : word.length < text.length ? 'is too short for it' : `begins with ${word.slice(0, text.length)}, so it does not count`}.`, text, { count }, { good: [...good], gone: [...gone], now: [i] }, 'now')
            ;(fits ? good : gone).push(i)
          }
          counts.push(count)
          yield draw('note', `All words are compared. ${count ? `${count} of them ${count === 1 ? 'begins' : 'begin'}` : 'None begins'} with ${text}.`, text, { count }, { good, gone }, count ? 'good' : 'bad')
        }
        return counts
      },
      code: {
        python: `
def count_beginnings(words, beginnings):
    counts = []
    for text in beginnings:
        count = 0
        for word in words:
            if word.startswith(text):                   #@ compare
                count += 1                              #@ match
        counts.append(count)                            #@ note
    return counts
`,
        js: `
function countBeginnings(words, beginnings) {
  const counts = [];
  for (const text of beginnings) {
    let count = 0;
    for (const word of words) {
      if (word.startsWith(text)) count++;               //@ compare match
    }
    counts.push(count);                                 //@ note
  }
  return counts;
}
`,
        java: `
class Solution {
  static int[] countBeginnings(String[] words, String[] beginnings) {
    int[] counts = new int[beginnings.length];
    for (int i = 0; i < beginnings.length; i++) {
      int count = 0;
      for (String word : words) {
        if (word.startsWith(beginnings[i])) count++;        //@ compare match
      }
      counts[i] = count;                                    //@ note
    }
    return counts;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> countBeginnings(const vector<string>& words, const vector<string>& beginnings) {
  vector<int> counts;
  for (const string& text : beginnings) {
    int count = 0;
    for (const string& word : words) {
      if (word.compare(0, text.size(), text) == 0) count++;   //@ compare match
    }
    counts.push_back(count);                                //@ note
  }
  return counts;
}
`,
      },
    },
    {
      id: 'ends-of-the-block',
      name: 'Sort the words and find both ends of the block',
      time: 'O((n + m) log n · k)', space: 'O(n)',
      growth: false,
      cost: 'n words, m beginnings and up to k letters in each. Sorting takes n log n comparisons, each question two searches by halves with about log₂ n comparisons each.',
      idea: [
        'Sort the words by the alphabet. Then all words with the same beginning stand next to each other.',
        'Search by halves for the place where the block begins: the first word that does not come before the text. Then search in the same way for the first word behind the block. For that add a sign to the text that comes after every letter, such as se~. All words with se come before it.',
      ],
      right: 'A word that begins with se comes after se, or is se itself, and before se followed by a sign larger than z. Every other word lies outside of these two bounds. So the block holds exactly the words wanted, and the two places tell how long it is.',
      use: 'When the words do not change and memory is short. A sorted list is all there is to store.',
      views: { words: { type: 'row', label: 'sorted words' }, text: { type: 'row', label: 'beginning', index: false } },
      *steps({ words, beginnings }) {
        const sorted = [...words].sort(), n = sorted.length, counts = []
        const draw = (at, say, text, vars, tone = {}, marks = {}, span = {}) => ({ at, say, vars, words: { cells: sorted, tone, at: marks, span }, text: { cells: text } })
        yield draw('sort', 'Sort the words. Those with the same beginning are neighbours now.', beginnings[0], {})
        for (const text of beginnings) {
          const ends = []
          for (const [which, wanted] of [['begin', text], ['end', `${text}~`]]) {
            let lo = 0, hi = n
            while (lo < hi) {
              const mid = (lo + hi) >> 1, before = sorted[mid] < wanted
              yield draw(`find-${which}`, `${which === 'begin' ? `Where does the block of ${text} begin?` : 'And where does it end?'} ${sorted[mid]} in the middle ${which === 'begin' ? (before ? `comes before ${text}, so go on behind it.` : `does not come before ${text}, so it begins here or further left.`) : before ? 'is not behind the block yet, so go on to the right.' : 'is behind the block, so it ends here or further left.'}`, text, { lo, hi, mid }, { now: [mid], gone: [...range(0, lo), ...range(hi, n)] }, { mid })
              if (before) lo = mid + 1; else hi = mid
            }
            ends.push(lo)
          }
          const [first, end] = ends
          counts.push(end - first)
          yield draw('note', first === end ? `Both searches end at place ${first}. The block is empty, so the count is 0.` : `The block goes from place ${first} to ${end - 1}. That makes ${end} − ${first} = ${end - first}.`, text, { first, end }, { good: range(first, end) }, {}, {})
        }
        return counts
      },
      code: {
        python: `
from bisect import bisect_left


def count_beginnings(words, beginnings):
    words = sorted(words)                               #@ sort
    counts = []
    for text in beginnings:
        first = bisect_left(words, text)                #@ find-begin
        end = bisect_left(words, text + "~")            #@ find-end
        counts.append(end - first)                      #@ note
    return counts
`,
        js: `
function countBeginnings(words, beginnings) {
  words = [...words].sort();                            //@ sort
  const place = (wanted) => {
    let lo = 0, hi = words.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;                       //@ find-begin find-end
      if (words[mid] < wanted) lo = mid + 1;            //@ find-begin find-end
      else hi = mid;                                    //@ find-begin find-end
    }
    return lo;
  };
  return beginnings.map((text) => place(text + '~') - place(text));   //@ note
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] countBeginnings(String[] words, String[] beginnings) {
    String[] sorted = words.clone();
    Arrays.sort(sorted);                                    //@ sort
    int[] counts = new int[beginnings.length];
    for (int i = 0; i < counts.length; i++) {
      String text = beginnings[i];
      counts[i] = place(sorted, text + "~") - place(sorted, text);   //@ note
    }
    return counts;
  }

  static int place(String[] words, String wanted) {
    int lo = 0, hi = words.length;
    while (lo < hi) {
      int mid = (lo + hi) / 2;                              //@ find-begin find-end
      if (words[mid].compareTo(wanted) < 0) lo = mid + 1;   //@ find-begin find-end
      else hi = mid;                                        //@ find-begin find-end
    }
    return lo;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> countBeginnings(vector<string> words, const vector<string>& beginnings) {
  sort(words.begin(), words.end());                         //@ sort
  vector<int> counts;
  for (const string& text : beginnings) {
    auto first = lower_bound(words.begin(), words.end(), text);        //@ find-begin
    auto end = lower_bound(words.begin(), words.end(), text + "~");    //@ find-end
    counts.push_back(end - first);                          //@ note
  }
  return counts;
}
`,
      },
    },
    {
      id: 'counters-in-a-tree',
      name: 'Let a tree of letters count the words that pass',
      time: 'O((n + m) · k)', space: 'O(n · k)',
      growth: false,
      cost: 'n words, m beginnings and up to k letters in each. Each letter of each word and of each question is one step. In the worst case every letter gets its own node.',
      idea: [
        'Build a tree in which each step down is a letter. Words with the same beginning go the same way until they part. Every node has a counter, and each word raises the counter of all nodes it passes.',
        'For a question walk down along its letters. The counter of the node where you arrive is the answer. If there is no way for a letter, no word begins like that and the answer is 0.',
      ],
      right: 'Each node stands for one beginning, the letters on the way to it. A word passes this node exactly if it starts with these letters, and it passes it once. So the counter holds the number of such words, equal ones included.',
      use: 'When many questions come, or when words are added in between: a new word raises a few counters, and nothing has to be sorted again.',
      views: { tree: { type: 'tree', label: 'tree of letters, below each node its counter' }, text: { type: 'row', label: 'word or beginning', index: false } },
      *steps({ words, beginnings }) {
        const cells = [''], kids = [[]], passed = [0], counts = []
        const find = (node, letter) => kids[node].find((j) => cells[j] === letter)
        // Empty children keep the drawing from taking one for a left and a right side.
        const draw = (at, say, text, path, read, tone, vars = {}, bad = []) => ({
          at, say, vars, tree: { cells, kids: kids.map((k) => [...k, null, null, null]), notes: Object.fromEntries(passed.map((n, i) => [i, i ? `${n}` : '']).slice(1)), tone: { [tone]: path } },
          text: { cells: text, tone: { [tone]: range(0, read), bad } },
        })
        for (const word of words) {
          const path = [0]
          let fresh = 0
          for (const letter of word) {
            let next = find(path.at(-1), letter)
            if (next === undefined) { next = cells.length; cells.push(letter); kids.push([]); passed.push(0); kids[path.at(-1)].push(next); fresh++ }
            passed[next]++
            path.push(next)
          }
          const old = word.length - fresh
          yield draw(fresh ? ['new', 'pass'] : 'pass', `${word} goes down${old ? ` along ${list(word.slice(0, old))}` : ''}${fresh ? `${old ? ' and' : ''} on new nodes for ${list(word.slice(old))}` : ', every node is there already'}. ${word.length === 1 ? 'Its node counts' : 'Each node on the way counts'} one more.`, word, path.slice(1), word.length, 'now')
        }
        for (const text of beginnings) {
          const path = [0]
          let read = 0
          for (let next; read < text.length && (next = find(path.at(-1), text[read])) !== undefined; read++) path.push(next)
          const there = read === text.length, count = there ? passed[path.at(-1)] : 0
          counts.push(count)
          yield draw(there ? ['follow', 'read'] : 'missing', there ? `Beginning ${text}: follow ${list(text)} from the root. The counter there says ${count}.` : `Beginning ${text}: ${read ? `after ${list(text.slice(0, read))} there` : 'at the root there'} is no way for ${text[read]}. So no word begins like that, the answer is 0.`, text, path.slice(1), read, 'good', { count }, there ? [] : [read])
        }
        return counts
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.next = {}
        self.passed = 0


def count_beginnings(words, beginnings):
    root = Node()
    for word in words:
        node = root
        for letter in word:
            if letter not in node.next:
                node.next[letter] = Node()              #@ new
            node = node.next[letter]                    #@ pass
            node.passed += 1                            #@ pass
    return [ask(root, text) for text in beginnings]


def ask(node, text):
    for letter in text:
        if letter not in node.next:
            return 0                                    #@ missing
        node = node.next[letter]                        #@ follow
    return node.passed                                  #@ read
`,
        js: `
function countBeginnings(words, beginnings) {
  const root = { next: new Map(), passed: 0 };
  for (const word of words) {
    let node = root;
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), passed: 0 });   //@ new
      node = node.next.get(letter);                     //@ pass
      node.passed++;                                    //@ pass
    }
  }
  return beginnings.map((text) => ask(root, text));
}

function ask(node, text) {
  for (const letter of text) {
    if (!node.next.has(letter)) return 0;               //@ missing
    node = node.next.get(letter);                       //@ follow
  }
  return node.passed;                                   //@ read
}
`,
        java: `
class Solution {
  static class Node {
    Node[] next = new Node[26];
    int passed = 0;
  }

  static int[] countBeginnings(String[] words, String[] beginnings) {
    Node root = new Node();
    for (String word : words) {
      Node node = root;
      for (char letter : word.toCharArray()) {
        if (node.next[letter - 'a'] == null) node.next[letter - 'a'] = new Node();   //@ new
        node = node.next[letter - 'a'];                     //@ pass
        node.passed++;                                      //@ pass
      }
    }
    int[] counts = new int[beginnings.length];
    for (int i = 0; i < counts.length; i++) counts[i] = ask(root, beginnings[i]);
    return counts;
  }

  static int ask(Node node, String text) {
    for (char letter : text.toCharArray()) {
      node = node.next[letter - 'a'];                       //@ follow
      if (node == null) return 0;                           //@ missing
    }
    return node.passed;                                     //@ read
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Node {
  Node* next[26] = {};
  int passed = 0;
};

int ask(Node* node, const string& text) {
  for (char letter : text) {
    node = node->next[letter - 'a'];                        //@ follow
    if (!node) return 0;                                    //@ missing
  }
  return node->passed;                                      //@ read
}

vector<int> countBeginnings(const vector<string>& words, const vector<string>& beginnings) {
  Node* root = new Node();
  for (const string& word : words) {
    Node* node = root;
    for (char letter : word) {
      if (!node->next[letter - 'a']) node->next[letter - 'a'] = new Node();   //@ new
      node = node->next[letter - 'a'];                      //@ pass
      node->passed++;                                       //@ pass
    }
  }
  vector<int> counts;
  for (const string& text : beginnings) counts.push_back(ask(root, text));
  return counts;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts words that hold the text anywhere',
      js: `
function countBeginnings(words, beginnings) {
  return beginnings.map((text) => words.filter((word) => word.includes(text)).length);
}
`,
    },
    {
      name: 'Counts equal words only once',
      js: `
function countBeginnings(words, beginnings) {
  const all = [...new Set(words)];
  return beginnings.map((text) => all.filter((word) => word.startsWith(text)).length);
}
`,
    },
    {
      name: 'Leaves out the word that is the beginning itself',
      js: `
function countBeginnings(words, beginnings) {
  return beginnings.map((text) => words.filter((word) => word.startsWith(text) && word.length > text.length).length);
}
`,
    },
    {
      name: 'Counts only words that end at the node',
      js: `
function countBeginnings(words, beginnings) {
  return beginnings.map((text) => words.filter((word) => word === text).length);
}
`,
    },
  ],
  mistakes: [
    { title: 'Searching anywhere in the word', text: 'Many ready-made functions for “contains” find a text at any place. Here only the first letters count.', wrong: 'Counts words that hold the text anywhere', shows: { words: ['sea'], beginnings: ['ea'] } },
    { title: 'Putting the words into a set', text: 'A set forgets how often a word was there. The list may hold a word twice, and then both count.', wrong: 'Counts equal words only once', shows: { words: ['sea', 'sea'], beginnings: ['s'] } },
    { title: 'Forgetting the word itself', text: 'A word begins with itself. If only longer words are counted, the exact hit is missing.', wrong: 'Leaves out the word that is the beginning itself', shows: { words: ['sea'], beginnings: ['sea'] } },
    { title: 'Counting only at the last node', text: 'If only the last letter of a word raises a counter, you know how often this very word occurs. For beginnings all nodes on the way have to count.', wrong: 'Counts only words that end at the node', shows: { words: ['sea'], beginnings: ['se'] } },
  ],
  questions: [
    { q: 'Would a hash map do instead of the tree?', a: 'Yes. Count every beginning of every word in one map: s, se and sea for sea. Then a question is a single look. The map stores the letters of each beginning anew, though, which the tree avoids.' },
    { q: 'What if words can be removed again?', a: 'Walk the same way as for adding and lower each counter by one. The answers are right at once. Nodes with the counter 0 can stay or be taken out.' },
    { q: 'Why ~ as the sign for the end of the block?', a: 'In the usual order of signs it comes after all letters from a to z. So sea~ is larger than every word that begins with sea. With other alphabets take the largest sign there is, or count up the last letter.' },
    { q: 'Which of the two fast ways should I take?', a: 'For a fixed list the sorted one: it needs little memory, and in Python and C++ both searches are in the library. The tree is the better choice if words come and go, or if a question grows letter by letter.' },
  ],
  related: ['word-store-as-a-tree-of-letters'],
}
