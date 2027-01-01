const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const and = (list) => (list.length < 2 ? list.join() : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const quoted = (text) => (text ? `“${text}”` : 'an empty text')
const shape = (words) => ({ rows: words.map((w) => [...(w || ' ')]), top: range(0, Math.max(1, ...words.map((w) => w.length))), left: range(0, words.length) })

export default {
  rank: 106,
  title: 'Longest common beginning of many words',
  known: ['common prefix', 'trie'],
  also: ['longest common prefix', 'LCP of strings', 'prefix tree'],
  level: 'easy',
  sections: ['advanced-strings', 'search-trees'],
  tags: ['string matching', 'divide and conquer', 'trie'],
  topics: ['tries', 'divide-conquer'],
  about: 'Find the longest beginning that all words of a list share, letter by letter from the front.',

  task: [
    'You get a list of `words`. Find the longest text with which every one of them begins, and return it.',
    'All words have to agree, not only some of them. If they differ in the first letter already, return an empty text. A word may be empty too, and then the answer is empty. If one word is the beginning of all others, it is the answer itself.',
  ],
  call: {
    name: 'commonBeginning',
    takes: { words: { type: 'string[]', label: 'Words', least: 1, upTo: 10000, most: 5 } },
    gives: 'string',
    valid: ({ words }) => (words.some((w) => !/^[a-z]{0,100}$/.test(w)) ? 'Words: up to 100 small letters from a to z in each.' : words.join('').length > 100000 ? 'Words: at most 100,000 letters in all of them together.' : undefined),
  },
  examples: [
    { in: { words: ['cloud', 'clover', 'clap', 'clout'] }, out: 'cl', why: '“cloud” and “clout” share four letters, but “clap” goes another way after “cl”.' },
    { in: { words: ['cart', 'car', 'carbon'] }, out: 'car', why: 'The word “car” is the beginning of the two others. It ends there, so nothing longer is possible.' },
    { in: { words: ['boat', 'goat', 'coat'] }, out: '', why: 'They share “oat”, but at the end. The first letters are all different.' },
  ],
  limits: [
    { is: '1 to 10,000 words', so: 'Every word has to be looked at once, because each of them can shorten the answer.' },
    { is: '0 to 100 letters in each word', so: 'An empty word is allowed. The code must not reach behind the end of a word.', met: ({ words }) => words.some((w) => !w) || words.some((w) => w.length === 100) },
    { is: 'At most 100,000 letters in all words', so: 'Reading each letter a few times takes a moment only.', met: ({ words }) => words.join('').length === 100000 },
  ],
  hints: [
    'How would you do it with a pencil? Write the words one below the other and look at the columns.',
    'The answer can never be longer than the shortest word. What happens in your code when a word ends?',
    'Another way: suppose you know the common beginning of one half of the words and that of the other half. How do you get the one of all words?',
  ],
  asks: {
    views: { words: { type: 'grid', label: 'words' } },
    *steps({ words }) {
      const draw = (say, tone = {}) => ({ say, words: { ...shape(words), tone } })
      const block = (rows, n) => rows.flatMap((row) => range(0, n).map((k) => [row, k]))
      yield draw('You get a list of words. How many letters from the front do all of them share?')
      yield draw('“cloud” and “clout” share “clou”. That is long, but only two of the words have it.', { bad: block([0, 3], 4) })
      yield draw('“clap” begins with “cl” and then goes on with a, not with o.', { bad: [[2, 2]] })
      yield draw('All four words begin with “cl”. Longer is not possible.', { good: block([0, 1, 2, 3], 2) })
      yield draw('Asked for is this beginning as a text: “cl”. With nothing in common it would be an empty text.', { good: block([0, 1, 2, 3], 2) })
    },
  },
  cases: [
    { name: 'Only one word', in: { words: ['maple'] } },
    { name: 'The same word again', in: { words: ['fern', 'fern', 'fern'] } },
    { name: 'An empty word among them', in: { words: ['moss', '', 'moth'] } },
    { name: 'The shortest word comes last', in: { words: ['sunrise', 'sunset', 'sun'] } },
    { name: 'Equal again after the difference', in: { words: ['plate', 'prate', 'plate'] } },
    { name: 'Only one word is different', in: { words: ['marble', 'marble', 'mantle', 'marble'] } },
    { name: 'One letter each', in: { words: ['a', 'a'] } },
    { name: 'Six words of a hundred letters', in: { words: [...Array(5).fill('ab'.repeat(50)), `${'ab'.repeat(49)}ac`] } },
  ],
  large: [1000, 10000],
  random(r, n = r.int(1, 5)) {
    const many = n > 20, start = r.word(many ? 5 : r.int(0, 3), 'ab')
    return { words: r.list(n, () => (r.chance(many ? 0.0005 : 0.15) ? r.word(r.int(0, 3), 'ab') : start + r.word(r.int(0, many ? 5 : 3), 'ab'))) }
  },
  worst: (n) => ({ words: Array(n).fill('meadowlark') }),

  approaches: [
    {
      id: 'column-by-column',
      name: 'Go column by column',
      time: 'O(S)', space: 'O(1)',
      cost: 'S is the number of letters in all words together. Each letter is looked at once at most, and the walk stops at the first difference, often long before.',
      idea: [
        'Write the words one below the other. Then all first letters stand in one column, all second letters in the next.',
        'Take the first word as the pattern. For each of its letters go down the column. If a word has another letter there, or has ended, everything before this column is the answer.',
      ],
      right: 'A beginning of k letters is shared by all words exactly when the first k columns hold only equal letters. The columns are checked from the left, so when the first bad one turns up, all before it are good and no longer beginning can be.',
      use: 'Nearly always. It is short, needs no extra room and stops as soon as the answer is known.',
      views: { words: { type: 'grid', label: 'words' } },
      *steps({ words }) {
        const first = words[0], n = words.length
        const draw = (tone) => ({ words: { ...shape(words), tone } })
        const done = (k) => words.flatMap((_, row) => range(0, k).map((j) => [row, j]))
        for (let k = 0; k < first.length; k++) {
          yield { at: 'column', say: `The first word has ${first[k]} at place ${k}. ${n > 1 ? 'Do all others have it too?' : 'There is no other word to compare.'}`, vars: { k }, ...draw({ kept: done(k), now: [[0, k]] }) }
          const row = words.findIndex((w) => w[k] !== first[k])
          if (row > 0) {
            const w = words[row], ended = k >= w.length
            yield { at: ['look', 'stop'], say: `${w ? `“${w}”` : 'The empty word'} ${ended ? `has no letter at place ${k}, it has ended` : `has ${w[k]} there`}. So ${k ? `only the ${k === 1 ? 'letter' : 'letters'} before count: “${first.slice(0, k)}”` : 'not even one letter is shared, the answer is an empty text'}.`, vars: { k }, ...draw({ good: done(k), pair: range(0, row).map((j) => [j, k]), bad: [[row, ended ? Math.max(0, w.length - 1) : k]] }) }
            return first.slice(0, k)
          }
          if (n > 1) yield { at: 'look', say: `Yes, ${n === 2 ? 'the other word has' : `all ${n} words have`} ${first[k]} there. The common beginning is at least “${first.slice(0, k + 1)}”.`, vars: { k }, ...draw({ kept: done(k), pair: words.map((_, j) => [j, k]) }) }
        }
        yield { at: 'all', say: first ? `The first word is at its end and nobody disagreed. So all of “${first}” is the answer.` : 'The first word is empty, so the answer is empty too.', vars: { k: first.length }, ...draw({ good: done(first.length) }) }
        return first
      },
      code: {
        python: `
def common_beginning(words):
    first = words[0]
    for k in range(len(first)):                          #@ column
        for word in words:                               #@ look
            if k == len(word) or word[k] != first[k]:    #@ look
                return first[:k]                         #@ stop
    return first                                         #@ all
`,
        js: `
function commonBeginning(words) {
  const first = words[0];
  for (let k = 0; k < first.length; k++) {               //@ column
    for (const word of words) {                          //@ look
      if (k === word.length || word[k] !== first[k]) {   //@ look
        return first.slice(0, k);                        //@ stop
      }
    }
  }
  return first;                                          //@ all
}
`,
        java: `
class Solution {
  static String commonBeginning(String[] words) {
    String first = words[0];
    for (int k = 0; k < first.length(); k++) {           //@ column
      for (String word : words) {                        //@ look
        if (k == word.length() || word.charAt(k) != first.charAt(k)) {   //@ look
          return first.substring(0, k);                  //@ stop
        }
      }
    }
    return first;                                        //@ all
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string commonBeginning(const vector<string>& words) {
  const string& first = words[0];
  for (size_t k = 0; k < first.size(); k++) {            //@ column
    for (const string& word : words) {                   //@ look
      if (k == word.size() || word[k] != first[k]) {     //@ look
        return first.substr(0, k);                       //@ stop
      }
    }
  }
  return first;                                          //@ all
}
`,
      },
    },
    {
      id: 'join-two-halves',
      name: 'Halve the list and join the answers',
      time: 'O(S)', space: 'O(log n)',
      cost: 'Two answers are compared for at most as many letters as the shorter one has. On each level there are half as many of them as on the level below, so all levels together stay below S steps. The calls nest log n deep, n being the number of words.',
      idea: [
        'Split the list into two halves and find the common beginning of each half in the same way. A half with a single word is done: the word itself is its answer.',
        'Then join: what both halves share is the common beginning of their two answers. So one comparison of two texts is enough.',
        'An answer need not be copied. It is always a beginning of the first word in its part, so its length says everything.',
      ],
      right: 'A text is a beginning of all words exactly when it is a beginning of all words on the left and of all on the right. That means it is a beginning of both answers. The longest such text is what the two answers share from the front.',
      use: 'When several machines or threads share the work, each with its own part of the words. The answers of the parts are all they have to exchange.',
      views: { words: { type: 'grid', label: 'words' }, found: { type: 'map', label: 'words → what they share' } },
      *steps({ words }) {
        const found = new Map(), name = (low, high) => (low === high ? `${low}` : `${low} to ${high}`)
        const cells = (low, high, n, from = 0) => range(low, high + 1).flatMap((row) => range(from, n).map((k) => [row, k]))
        function* shared(low, high) {
          if (low === high) return words[low].length
          const mid = (low + high) >> 1
          const part = (a, b) => (a === b ? `word ${a}` : `words ${a} ${b - a === 1 ? 'and' : 'to'} ${b}`)
          yield { at: 'split', say: high - low === 1 ? `Only two words are left here, “${words[low]}” and “${words[high]}”. Each one alone is its own answer.` : `Split the list: on one side ${part(low, mid)}, on the other ${part(mid + 1, high)}. Each part gets its own answer first.`, vars: { low, mid, high }, words: { ...shape(words), tone: { now: range(low, mid + 1).flatMap((row) => range(0, words[row].length).map((k) => [row, k])), pair: range(mid + 1, high + 1).flatMap((row) => range(0, words[row].length).map((k) => [row, k])) } }, found: { pairs: [...found], tone: {} } }
          const left = yield* shared(low, mid), right = yield* shared(mid + 1, high)
          const a = words[low].slice(0, left), b = words[mid + 1].slice(0, right), most = Math.min(left, right)
          let k = 0
          while (k < most && a[k] === b[k]) k++
          const key = name(low, high)
          found.set(key, a.slice(0, k) || '(empty)')
          yield { at: [...(high - low === 1 ? ['single'] : []), 'join', ...(k ? ['same'] : [])], say: `Join ${quoted(a)} and ${quoted(b)}. ${k < most ? (k ? `After “${a.slice(0, k)}” they differ, ${a[k]} against ${b[k]}` : `${a[0]} and ${b[0]} differ at once, so nothing is shared`) : a === b ? 'They are the same' : most ? `The shorter one ends after ${letters(most)}` : 'Nothing can be shared with it'}. Words ${low} ${high - low === 1 ? 'and' : 'to'} ${high} share ${quoted(a.slice(0, k))}.`, vars: { low, mid, high, k }, words: { ...shape(words), tone: { good: cells(low, high, k), bad: k < most ? [[low, k], [mid + 1, k]] : [] } }, found: { pairs: [...found], tone: { now: [key] } } }
          return k
        }
        const n = words.length, k = yield* shared(0, n - 1)
        if (n === 1) yield { at: 'single', say: 'There is only one word. It shares all of its letters with itself.', words: { ...shape(words) }, found: { pairs: [] } }
        yield { at: 'done', say: `The answer for the whole list is ${quoted(words[0].slice(0, k))}, ${k ? `the first ${letters(k)} of “${words[0]}”` : 'because no first letter is shared'}.`, words: { ...shape(words), tone: { good: cells(0, n - 1, k) } }, found: { pairs: [...found], tone: { good: n > 1 ? [name(0, n - 1)] : [] } } }
        return words[0].slice(0, k)
      },
      code: {
        python: `
def common_beginning(words):
    def shared(low, high):
        if low == high:
            return len(words[low])                       #@ single
        mid = (low + high) // 2                          #@ split
        most = min(shared(low, mid), shared(mid + 1, high))   #@ split
        k = 0
        while k < most and words[low][k] == words[mid + 1][k]:   #@ join
            k += 1                                       #@ same
        return k                                         #@ join

    return words[0][:shared(0, len(words) - 1)]          #@ done
`,
        js: `
function commonBeginning(words) {
  function shared(low, high) {
    if (low === high) return words[low].length;          //@ single
    const mid = (low + high) >> 1;                       //@ split
    const most = Math.min(shared(low, mid), shared(mid + 1, high));   //@ split
    let k = 0;
    while (k < most && words[low][k] === words[mid + 1][k]) k++;   //@ join same
    return k;                                            //@ join
  }
  return words[0].slice(0, shared(0, words.length - 1)); //@ done
}
`,
        java: `
class Solution {
  static String commonBeginning(String[] words) {
    return words[0].substring(0, shared(words, 0, words.length - 1));   //@ done
  }

  static int shared(String[] words, int low, int high) {
    if (low == high) return words[low].length();         //@ single
    int mid = (low + high) / 2;                          //@ split
    int most = Math.min(shared(words, low, mid), shared(words, mid + 1, high));   //@ split
    int k = 0;
    while (k < most && words[low].charAt(k) == words[mid + 1].charAt(k)) k++;   //@ join same
    return k;                                            //@ join
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int shared(const vector<string>& words, int low, int high) {
  if (low == high) return words[low].size();             //@ single
  int mid = (low + high) / 2;                            //@ split
  int most = min(shared(words, low, mid), shared(words, mid + 1, high));   //@ split
  int k = 0;
  while (k < most && words[low][k] == words[mid + 1][k]) k++;   //@ join same
  return k;                                              //@ join
}

string commonBeginning(const vector<string>& words) {
  return words[0].substr(0, shared(words, 0, (int)words.size() - 1));   //@ done
}
`,
      },
    },
    {
      id: 'walk-down-a-trie',
      name: 'Walk down a trie',
      time: 'O(S)', space: 'O(S)',
      cost: 'Putting the words in takes one step per letter, and in the worst case each letter gets a node of its own. The walk at the end is as long as the answer.',
      idea: [
        'A trie is a tree of letters. Each word is a way down from the root, and words with the same beginning go the same way until they part.',
        'Put all words in and count in each node how many words come through it.',
        'Then walk down along the first word as long as every word came through. The first node with a smaller number is no longer shared by all.',
      ],
      right: 'The node after k letters is reached by exactly those words that begin with these k letters. So its number is equal to the number of words only when all of them share this beginning. A word that ends early does not count further down, so short words need no special care.',
      use: 'When the list stays and more questions follow: how many words begin with “clo”, or which beginning do at least half of them share? For a single question it is too much work.',
      views: { trie: { type: 'tree', label: 'trie, with the number of words through each node' } },
      *steps({ words }) {
        const cells = ['·'], kids = [[]], count = [0], n = words.length
        const draw = (tone) => ({ trie: { cells: [...cells], kids: kids.map((k) => [...k]), root: 0, tone, notes: Object.fromEntries(count.map((c, i) => [i, `${c}`]).slice(1)) } })
        const way = []
        for (const [w, word] of words.entries()) {
          let node = 0, old = 0
          const path = []
          for (const x of word) {
            let next = kids[node].find((c) => cells[c] === x)
            if (next === undefined) {
              next = cells.length
              cells.push(x), kids.push([]), count.push(0), kids[node].push(next)
            } else old++
            count[next]++
            path.push(next)
            node = next
          }
          if (!w) way.push(...path)
          const say = !word ? 'The empty word stays at the root and is counted nowhere.'
            : !old ? `Put in “${word}”. Every letter gets a new node, and each counts 1 word.`
              : old === word.length ? `“${word}” finds all its letters. Each node on the way counts one word more.`
                : `“${word}” goes along “${word.slice(0, old)}” and counts there. ${word.length - old === 1 ? `Then ${word[old]} gets a new node` : `Then ${and([...word.slice(old)])} get new nodes`}.`
          yield { at: !word ? [] : old < word.length ? ['new', 'put'] : 'put', say, vars: { word }, ...draw({ pair: path.slice(0, old), now: path.slice(old) }) }
        }
        let k = 0
        while (k < way.length) {
          const x = cells[way[k]], c = count[way[k]]
          if (c < n) {
            yield { at: ['walk', 'part'], say: `Through the next node ${x} ${c === 1 ? 'came only 1 word' : `came only ${c} words`} of ${n}. Here they part, so the answer is ${quoted(words[0].slice(0, k))}.`, vars: { count: c }, ...draw({ good: way.slice(0, k), bad: [way[k]] }) }
            return words[0].slice(0, k)
          }
          k++
          yield { at: 'walk', say: `${k === 1 ? 'Now walk down along the first word. ' : ''}${n === 1 ? 'The only word' : `All ${n} words`} came through ${x}, so ${k === 1 ? 'they share' : 'it grows to'} “${words[0].slice(0, k)}”.`, vars: { count: c }, ...draw({ good: way.slice(0, k) }) }
        }
        yield { at: 'end', say: words[0] ? `The first word ends here, and all words came this far. The answer is “${words[0]}”.` : 'The first word is empty, so there is no way to walk. The answer is an empty text.', ...draw({ good: way }) }
        return words[0]
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.next = {}
        self.count = 0

def common_beginning(words):
    root = Node()
    for word in words:
        node = root
        for letter in word:
            if letter not in node.next:
                node.next[letter] = Node() #@ new
            node = node.next[letter] #@ put
            node.count += 1                        #@ put
    node = root
    for k, letter in enumerate(words[0]):
        node = node.next[letter]                   #@ walk
        if node.count < len(words):                #@ walk
            return words[0][:k]                    #@ part
    return words[0]                                #@ end
`,
        js: `
function commonBeginning(words) {
  const root = { next: new Map(), count: 0 };
  for (const word of words) {
    let node = root;
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), count: 0 }); //@ new
      node = node.next.get(letter); //@ put
      node.count++;                                //@ put
    }
  }
  let node = root;
  for (let k = 0; k < words[0].length; k++) {
    node = node.next.get(words[0][k]);             //@ walk
    if (node.count < words.length) {               //@ walk
      return words[0].slice(0, k);                 //@ part
    }
  }
  return words[0];                                 //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static class Node {
    Map<Character, Node> next = new HashMap<>();
    int count = 0;
  }

  static String commonBeginning(String[] words) {
    Node root = new Node();
    for (String word : words) {
      Node node = root;
      for (char letter : word.toCharArray()) {
        node = node.next.computeIfAbsent(letter, x -> new Node()); //@ new put
        node.count++;                              //@ put
      }
    }
    Node node = root;
    for (int k = 0; k < words[0].length(); k++) {
      node = node.next.get(words[0].charAt(k));    //@ walk
      if (node.count < words.length) {             //@ walk
        return words[0].substring(0, k);           //@ part
      }
    }
    return words[0];                               //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

struct Node {
  unordered_map<char, int> next;
  int count = 0;
};

string commonBeginning(const vector<string>& words) {
  vector<Node> trie(1);
  for (const string& word : words) {
    int node = 0;
    for (char letter : word) {
      if (!trie[node].next.count(letter)) {
        trie[node].next[letter] = trie.size(); //@ new
        trie.push_back(Node()); //@ new
      }
      node = trie[node].next[letter]; //@ put
      trie[node].count++;                          //@ put
    }
  }
  int node = 0;
  for (size_t k = 0; k < words[0].size(); k++) {
    node = trie[node].next[words[0][k]];           //@ walk
    if (trie[node].count < (int)words.size()) {    //@ walk
      return words[0].substr(0, k);                //@ part
    }
  }
  return words[0];                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only the first and the last word',
      js: `
function commonBeginning(words) {
  const a = words[0], b = words[words.length - 1];
  let k = 0;
  while (k < a.length && k < b.length && a[k] === b[k]) k++;
  return a.slice(0, k);
}
`,
    },
    {
      name: 'Goes on after the first difference',
      js: `
function commonBeginning(words) {
  let answer = '';
  for (let k = 0; k < words[0].length; k++) {
    if (words.every((w) => w[k] === words[0][k])) answer += words[0][k];
  }
  return answer;
}
`,
    },
    {
      name: 'Never takes a whole word',
      js: `
function commonBeginning(words) {
  let k = 0;
  while (words.every((w) => k < w.length - 1 && w[k] === words[0][k])) k++;
  return words[0].slice(0, k);
}
`,
    },
    {
      name: 'Takes what any two neighbours share',
      js: `
function commonBeginning(words) {
  let best = words.length === 1 ? words[0] : '';
  for (let i = 1; i < words.length; i++) {
    let k = 0;
    while (k < words[i].length && words[i][k] === words[i - 1][k]) k++;
    if (k > best.length) best = words[i].slice(0, k);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reaching behind the end of a word', text: 'The first word need not be the shortest. Ask whether a word has ended before you read its letter, or Java stops with an error and C++ reads something that is not yours.' },
    { title: 'Looking at two words only', text: 'The first and the last word of the list can agree while one in the middle does not. That works only after sorting, because then the two most different words stand at the ends.', wrong: 'Compares only the first and the last word', shows: { words: ['pine', 'palm', 'pine'] } },
    { title: 'Not stopping at the first difference', text: 'After a bad column the letters may be equal again. They do not belong to the beginning any more, so leave the loop at once.', wrong: 'Goes on after the first difference', shows: { words: ['bent', 'bolt'] } },
    { title: 'Losing the last letter of a short word', text: 'If the shortest word is the beginning of all others, the whole word is the answer. A loop that ends one letter before its end gives too little.', wrong: 'Never takes a whole word', shows: { words: ['ink', 'inkpot'] } },
  ],
  questions: [
    { q: 'Would sorting the words help?', a: 'It makes the rest short: after sorting, the first and the last word share the least, so comparing these two is enough. But sorting alone costs more than going through the columns once.' },
    { q: 'Can I search for the length by halving?', a: 'Yes. If all words share k letters, they share every smaller number too, so a binary search over the length works. Each test reads up to k letters of all words, so nothing is gained over the plain walk.' },
    { q: 'All three ways cost O(S). Which one should I hand in?', a: 'The first. It needs no extra room and stops early. The other two are worth knowing for the ideas: joining two answers into one, and sharing beginnings in a tree.' },
    { q: 'What about the longest common ending?', a: 'Turn every word around, find the common beginning and turn the answer around again. Or walk the columns from the right, with places counted from the end of each word.' },
  ],
  related: ['find-a-word-in-a-text', 'group-words-with-the-same-letters'],
}
