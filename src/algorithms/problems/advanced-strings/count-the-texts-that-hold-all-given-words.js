const LIMIT = 1000000007
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const strips = (n) => (n === 1 ? '1 strip' : `${n} strips`)
const boxed = (n) => (n === 1 ? '1 box' : `${n} boxes`)
const usedIn = (words) => [...new Set(words.join(''))].sort()

// What is known of the end of a strip: every beginning of a word is a state. seen has a bit for each word that ends there.
function machineOf(words) {
  const names = [''], go = [{}], seen = [0], link = [0], letters = usedIn(words)
  words.forEach((word, k) => {
    let at = 0
    for (const c of word) { if (go[at][c] === undefined) { go[at][c] = names.length; names.push(names[at] + c); go.push({}); seen.push(0); link.push(0) } at = go[at][c] }
    seen[at] |= 1 << k
  })
  const queue = [0], grown = go.map((x) => new Set(Object.keys(x)))
  for (const at of queue) for (const c of letters) {
    const via = at ? go[link[at]][c] : 0
    if (grown[at].has(c)) { const kid = go[at][c]; link[kid] = via; seen[kid] |= seen[via]; queue.push(kid) } else go[at][c] = via
  }
  return { names, go, seen, letters, grown }
}
// Names of the sets of seen words, short enough for the head of a column
function setNames(words) {
  const all = (1 << words.length) - 1, plain = words.length < 3 && words.every((w) => w.length < 5)
  return range(0, all + 1).map((set) => (!set ? 'none' : set === all && words.length > 1 ? 'all' : range(0, words.length).filter((k) => (set >> k) & 1).map((k) => (plain ? words[k] : k + 1)).join('+')))
}
const filled = (row) => row.map((x) => x || '')
const cellsOf = (ways, good) => ways.flatMap((row, r) => row.map((x, c) => [x, [r, c]])).filter(([x, [, c]]) => x && good(c)).map(([, at]) => at)
const toned = (ways) => { const all = ways[0].length - 1; return { now: cellsOf(ways, (c) => c === 0), pair: cellsOf(ways, (c) => c > 0 && c < all), good: cellsOf(ways, (c) => c === all) } }

// Ways to fill n boxes with letters so that each of k different single letters is there: no set of them is left out.
function withAll(n, k) {
  const big = (a, e) => { let x = 1n; for (let i = 0; i < e; i++) x *= BigInt(a); return x }
  let sum = 0n, choose = 1n
  for (let out = 0; out <= k; out++) { sum += (out % 2 ? -1n : 1n) * choose * big(26 - out, n); choose = (choose * BigInt(k - out)) / BigInt(out + 1) }
  return Number(sum % BigInt(LIMIT))
}
// Some pieces of one run, so that they lie far over each other
const piecesOf = (run, size, k) => range(0, k).map((i) => run.slice(i, i + size))

const SOLUTION = ({ inherit = 'seen[kid] |= seen[via];', via = 'at ? go[link[at]][letter] : 0', start = '[[0, 0]]', move = 'to', set = 'have | seen[to]', full = 'have === (1 << words.length) - 1', rest = '% 1000000007', last = '' }) => `
function countStrips(boxes, words) {
  const go = [{}], seen = [0], link = [0];
  const letters = [...new Set(words.join(''))];
  words.forEach((word, k) => {
    let at = 0;
    for (const letter of word) {
      if (go[at][letter] === undefined) { go[at][letter] = go.length; go.push({}); seen.push(0); link.push(0); }
      at = go[at][letter];
    }
    seen[at] |= 1 << k;
  });
  const queue = [0];
  for (const at of queue) {
    for (const letter of letters) {
      const via = ${via}, kid = go[at][letter];
      if (kid === undefined) go[at][letter] = via;
      else { link[kid] = via; ${inherit} queue.push(kid); }
    }
  }
  let ways = new Map(${start}.map(([at, have]) => [at + ',' + have, 1]));
  for (let box = 0; box < boxes; box++) {
    const after = new Map();
    for (const [key, count] of ways) {
      const [at, have] = key.split(',').map(Number);
      const add = (spot, now, more) => after.set(spot + ',' + now, ((after.get(spot + ',' + now) || 0) + more) ${rest});
      add(0, have, count * (26 - letters.length));
      for (const letter of letters) { const to = go[at][letter]; add(${move}, ${set}, count); }
    }
    ways = after;
  }
  let sum = 0;
  for (const [key, count] of ways) { const have = Number(key.split(',')[1]); if (${full}) sum = (sum + count) ${rest}; }
  return sum ${last};
}
`

export default {
  rank: 6020,
  title: 'Count the texts that hold all given words',
  known: ['Aho-Corasick', 'bitmask dynamic programming'],
  also: ['count strings containing all patterns', 'number of strings of length n with every word as a substring', 'automaton with a set of matched words'],
  level: 'very hard',
  sections: ['dp-advanced', 'bits'],
  parts: { 'advanced-strings': 'string-automata', 'dp-advanced': 'bitmask-dp', bits: 'bitmasks' },
  tags: ['trie', 'string matching', 'dynamic programming', 'bitmask', 'counting'],
  topics: ['tries', 'kmp'],
  about: 'In how many ways can a strip of boxes be filled with letters, if every word of a list has to stand in it somewhere?',

  task: [
    'For a puzzle page somebody fills a strip of `boxes` side by side, one small letter from a to z in each. Everybody who solves it has to find all given `words` in the strip, read from left to right in neighbouring boxes.',
    'Words may share boxes, and one may lie inside another. A word may also be there several times. If it is given twice, one place is enough. Return how many different strips hold all the words, as the remainder by 1,000,000,007.',
  ],
  call: {
    name: 'countStrips',
    takes: {
      boxes: { type: 'int', label: 'Boxes', min: 1, max: 25, most: 4 },
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 8, most: 3 },
    },
    gives: 'int',
    valid({ words }) {
      if (words.some((word) => !/^[a-z]{1,10}$/.test(word))) return 'Words: each one needs 1 to 10 small letters from a to z.'
    },
  },
  examples: [
    { in: { boxes: 3, words: ['on', 'no'] }, out: 2, why: '“non” and “ono” hold both words. They share the letter in the middle.' },
    { in: { boxes: 4, words: ['oak', 'a'] }, out: 52, why: 'Every strip with “oak” has an a already. “oak” begins in the first or in the second box, and one box is free for 26 letters.' },
    { in: { boxes: 2, words: ['i', 'i'] }, out: 51, why: 'The i is given twice, but one is enough: 26 strips begin with i, 26 end with it, and “ii” must not count twice.' },
    { in: { boxes: 4, words: ['fig', 'plum'] }, out: 0, why: '“plum” takes all four boxes, and there is no “fig” in it.' },
  ],
  limits: [
    { is: '1 to 25 boxes', so: 'There are 26²⁵ strips, a number with 36 digits. Nobody can list them.' },
    { is: '1 to 8 words', so: 'Which of them were seen already is one of 256 cases.' },
    { is: 'Words of 1 to 10 letters', so: 'The last nine letters of a strip can still become part of a word. That alone makes 5 trillion endings.', met: ({ words }) => words.some((word) => word.length === 10) },
  ],
  hints: [
    'Fill the strip from left to right. Two strips with the same number of boxes need not be told apart if everything that can still happen to them is the same. What has to be known for that?',
    'Which words were seen is one half. The other half is the end of the strip. Not all of it counts: only the longest ending that is the beginning of a word.',
    'These beginnings are the nodes of a tree of letters. Give each node an arrow for every letter, also for those that do not go on with the word. And mind a word that ends inside another one.',
  ],
  asks: {
    views: { strip: { type: 'row', label: 'a strip', index: false }, found: { type: 'items', label: 'words in it' } },
    *steps({ words }) {
      const show = (say, strip, tone, found) => ({ say, strip: { cells: strip, tone }, found: { cells: found } })
      yield show('Three boxes, and “on” and “no” must both stand in them.', ['', '', ''], {}, [])
      yield show('“one” holds only the first word, so it does not count.', 'one', { good: [0, 1], bad: [2] }, [words[0]])
      yield show('In “ono” both words stand there. They share the n.', 'ono', { good: [0, 1, 2] }, words)
      yield show('In “non” they share the o. No other strip has both, so return 2.', 'non', { good: [0, 1, 2] }, [words[1], words[0]])
    },
  },
  hidden: [
    { name: 'One box', in: { boxes: 1, words: ['x'] }, breaks: 'A start or an end that is off by one box. Only the strip “x” counts.' },
    { name: 'Too long for the strip', in: { boxes: 3, words: ['snow'] }, breaks: 'Counting before asking whether the word fits. It needs four boxes, and there are three: 0.' },
    { name: 'At the end of another word', in: { boxes: 4, words: ['card', 'ard', 'rd'] }, breaks: 'Looking only at the longest word that ends here, or only one step further. With the last letter of “card” both “ard” and “rd” are complete too.', catches: ['Misses a word that ends inside another', 'Looks only one step to the shorter beginnings'] },
    { name: 'In the middle of another word', in: { boxes: 5, words: ['plane', 'lan', 'an'] }, breaks: 'Looking for words only where a word of the list ends. After “plan” two shorter ones are complete.', catches: ['Misses a word that ends inside another', 'Looks only one step to the shorter beginnings'] },
    { name: 'Four words that end together', in: { boxes: 6, words: ['tuned', 'ned', 'ed', 'd'] }, breaks: 'Going only one step to the shorter beginnings. The last letter of “tuned” completes four words.', catches: ['Looks only one step to the shorter beginnings'] },
    { name: 'The same letter again', in: { boxes: 3, words: ['a', 'b'] }, breaks: 'Counting how many words were complete. “aab” has both, “aaa” has one of them three times.', catches: ['Counts finished words, not which ones'] },
    { name: 'One word, many places', in: { boxes: 4, words: ['ee'] }, breaks: 'Adding up the strips for each place of the word. “eeee” has it at three places and counts once.', catches: ['Puts the words side by side and fills the gaps'] },
    { name: 'A wrong letter that still helps', in: { boxes: 4, words: ['aab'] }, breaks: 'Beginning from nothing after a letter that does not fit. In “aaab” the third a is wrong, but the last two still count.', catches: ['Begins again after a letter that does not fit'] },
    { name: 'Words that share letters', in: { boxes: 4, words: ['ada', 'dad'] }, breaks: 'Beginning from nothing when a word is complete. “adad” and “dada” hold both words with two letters in common.', catches: ['Begins again after a complete word', 'Puts the words side by side and fills the gaps'] },
    { name: 'Three letters, all in', in: { boxes: 4, words: ['u', 'v', 'w'] }, breaks: 'Counting strips that hold at least one of the words. Here all three letters have to be there.', catches: ['Is content with one of the words', 'Counts finished words, not which ones'] },
    { name: '25 boxes, one word of 10 letters', size: 25, make: (r, n) => ({ boxes: Math.min(25, n), words: ['abcdefghij'.slice(0, Math.min(10, n))] }), breaks: 'Keeping the last nine letters of every strip: there are far too many different endings.', catches: ['Puts the words side by side and fills the gaps', 'Takes the remainder only at the end', 'remember-the-last-letters'] },
    { name: '25 boxes, eight single letters', size: 25, make: (r, n) => ({ boxes: Math.min(25, n), words: [...'stuvwxyz'] }), want: ({ boxes, words }) => withAll(boxes, words.length), breaks: 'Taking the remainder only at the end. The numbers on the way have up to 36 digits.', catches: ['Takes the remainder only at the end', 'Is content with one of the words'] },
    { name: '25 boxes, eight short words', size: 25, make: (r, n) => ({ boxes: Math.min(25, n), words: range(0, 8).map(() => r.word(3, 'abc')) }), breaks: 'Losing what a wrong letter or a complete word leaves behind. Over three letters that happens all the time.', catches: ['Begins again after a letter that does not fit', 'Begins again after a complete word', 'Takes the remainder only at the end'] },
    { name: '25 boxes, eight pieces of one run', size: 25, make: (r, n) => { const size = Math.max(1, Math.min(10, n >> 1)); return { boxes: Math.min(25, n), words: piecesOf(r.word(size + 7, 'abc'), size, 8) } }, breaks: 'Beginning from nothing when a word is complete. Each word shares nine of its ten letters with the next one.', catches: ['Begins again after a complete word', 'Puts the words side by side and fills the gaps', 'remember-the-last-letters'] },
  ],
  random(r, n = r.int(1, 4)) {
    const letters = r.pick(['ab', 'ab', 'abc'])
    return { boxes: Math.min(25, n), words: range(0, r.int(1, 3)).map(() => r.word(r.int(1, 3), letters)) }
  },

  approaches: [
    {
      id: 'remember-the-last-letters',
      name: 'Remember the last letters and the words seen',
      time: 'O(n · 26ᴸ · 2ᵏ)', space: 'O(26ᴸ · 2ᵏ)',
      cost: 'L is the length of the longest word less one, k the number of words. With words of ten letters nine have to be remembered. Even if only three different letters are used in the words, there are 4⁹ = 262,144 endings.',
      idea: [
        'Fill the boxes from left to right. For what is still to come, only two things count: the last letters, because a word may have begun there, and which words were complete already.',
        'So do not keep single strips. Keep for each pair of ending and seen words how many strips have it. The next box adds a letter to each ending and looks which words end there.',
        'Letters that are in no word are all alike. One dot stands for them, and it counts as often as there are such letters.',
      ],
      right: 'A word that is completed later begins at most L boxes before the next one, so the last L letters are all it can still use. Two strips with the same ending and the same seen words have exactly the same ways to go on. So adding them up loses nothing, and every strip is in exactly one of the counters.',
      use: 'For words of two or three letters, and as a check of the quicker way.',
      views: { ways: { type: 'grid', look: 'table', label: 'strips by their last letters and seen words' } },
      *steps({ boxes, words }) {
        const keep = Math.max(...words.map((w) => w.length)) - 1, letters = usedIn(words), others = 26 - letters.length, all = (1 << words.length) - 1, top = setNames(words)
        let ways = new Map([['', { 0: 1 }]])
        const draw = () => {
          const ends = [...ways.keys()].sort((a, b) => [...ways.get(b) ? Object.values(ways.get(b)) : []].reduce((x, y) => x + y, 0) - Object.values(ways.get(a)).reduce((x, y) => x + y, 0) || (a < b ? -1 : 1)).slice(0, 8)
          const table = ends.map((end) => range(0, all + 1).map((set) => ways.get(end)[set] ?? 0))
          return { rows: table.map(filled), left: ends.map((x) => x || '–'), top, tone: toned(table) }
        }
        const total = () => [...ways.values()].reduce((s, x) => s + (x[all] ?? 0), 0)
        yield { at: 'begin', say: keep ? `The longest word has ${keep + 1} letters, so the last ${keep === 1 ? 'letter is' : `${keep} letters are`} all that counts of a strip. A dot means any other letter.` : 'Every word has one letter, so nothing of the end has to be remembered.', vars: { keep }, ways: draw() }
        for (let box = 1; box <= boxes; box++) {
          const after = new Map()
          for (const [tail, sets] of ways) for (const [have, count] of Object.entries(sets)) for (const letter of [...letters, '.']) {
            const text = tail + letter, now = words.reduce((set, word, k) => (text.endsWith(word) ? set | (1 << k) : set), +have), end = text.slice(Math.max(0, text.length - keep)), more = count * (letter === '.' ? others : 1)
            if (!after.has(end)) after.set(end, {})
            after.get(end)[now] = ((after.get(end)[now] ?? 0) + more) % LIMIT
          }
          ways = after
          const many = [...ways.values()].reduce((s, x) => s + Object.keys(x).length, 0)
          yield { at: 'add', say: `${boxed(box)} filled: ${26 ** box} strips, but only ${many} different ${many === 1 ? 'case' : 'cases'}. ${total() ? `${strips(total())} ${total() === 1 ? 'has' : 'have'} seen every word.` : 'None has seen every word yet.'}`, vars: { keep }, ways: draw() }
        }
        yield { at: 'end', say: `Add up the column where every word was seen: ${total()}.`, vars: {}, ways: draw() }
        return total() % LIMIT
      },
      code: {
        python: `
def count_strips(boxes, words):
    limit = 1_000_000_007
    keep = max(len(word) for word in words) - 1           #@ begin
    letters = sorted(set("".join(words)))                 #@ begin
    others = 26 - len(letters)                            #@ begin
    ways = {("", 0): 1}                                   #@ begin
    for _ in range(boxes):
        after = {}                                        #@ add
        for (tail, have), count in ways.items():          #@ add
            for letter in letters + ["."]:                #@ add
                text, now = tail + letter, have           #@ add
                for k, word in enumerate(words):          #@ add
                    if text.endswith(word):
                        now |= 1 << k
                key = (text[max(0, len(text) - keep):], now)  #@ add
                more = count * others if letter == "." else count
                after[key] = (after.get(key, 0) + more) % limit  #@ add
        ways = after                                      #@ add
    full = (1 << len(words)) - 1                          #@ end
    return sum(count for (_, have), count in ways.items() if have == full) % limit  #@ end
`,
        js: `
function countStrips(boxes, words) {
  const limit = 1000000007, full = (1 << words.length) - 1;
  const keep = Math.max(...words.map((word) => word.length)) - 1;  //@ begin
  const letters = [...new Set(words.join(''))];           //@ begin
  const others = 26 - letters.length;                     //@ begin
  let ways = new Map([['0 ', 1]]);                        //@ begin
  for (let box = 0; box < boxes; box++) {
    const after = new Map();                              //@ add
    for (const [state, count] of ways) {                  //@ add
      const [have, tail] = state.split(' ');
      for (const letter of [...letters, '.']) {           //@ add
        const text = tail + letter;                       //@ add
        let now = Number(have);                           //@ add
        for (let k = 0; k < words.length; k++) {          //@ add
          if (text.endsWith(words[k])) now |= 1 << k;     //@ add
        }
        const key = \`\${now} \${text.slice(Math.max(0, text.length - keep))}\`;  //@ add
        const more = letter === '.' ? count * others : count;
        after.set(key, ((after.get(key) || 0) + more) % limit);  //@ add
      }
    }
    ways = after;                                         //@ add
  }
  let sum = 0;                                            //@ end
  for (const [state, count] of ways) {                    //@ end
    if (Number(state.split(' ')[0]) === full) sum = (sum + count) % limit;  //@ end
  }
  return sum;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countStrips(int boxes, String[] words) {
    int limit = 1_000_000_007, full = (1 << words.length) - 1, keep = 0;  //@ begin
    Set<String> letters = new TreeSet<>();                //@ begin
    for (String word : words) {                           //@ begin
      keep = Math.max(keep, word.length() - 1);           //@ begin
      letters.addAll(Arrays.asList(word.split("")));      //@ begin
    }
    int others = 26 - letters.size();                     //@ begin
    letters.add(".");
    Map<String, Long> ways = new HashMap<>(Map.of("0 ", 1L));  //@ begin
    for (int box = 0; box < boxes; box++) {
      Map<String, Long> after = new HashMap<>();          //@ add
      for (var state : ways.entrySet()) {                 //@ add
        int gap = state.getKey().indexOf(' ');
        int have = Integer.parseInt(state.getKey().substring(0, gap));
        for (String letter : letters) {                   //@ add
          String text = state.getKey().substring(gap + 1) + letter;  //@ add
          int now = have;                                 //@ add
          for (int k = 0; k < words.length; k++) {        //@ add
            if (text.endsWith(words[k])) now |= 1 << k;   //@ add
          }
          String key = now + " " + text.substring(Math.max(0, text.length() - keep));  //@ add
          long more = state.getValue() * (letter.equals(".") ? others : 1);
          after.merge(key, more % limit, (a, b) -> (a + b) % limit);  //@ add
        }
      }
      ways = after;                                       //@ add
    }
    long sum = 0;                                         //@ end
    for (var state : ways.entrySet()) {                   //@ end
      if (state.getKey().startsWith(full + " ")) sum += state.getValue();  //@ end
    }
    return (int) (sum % limit);                           //@ end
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

int countStrips(int boxes, const vector<string>& words) {
  const long long limit = 1000000007;
  size_t keep = 0;                                        //@ begin
  set<char> letters;                                      //@ begin
  for (const string& word : words) {                      //@ begin
    keep = max(keep, word.size() - 1);                    //@ begin
    letters.insert(word.begin(), word.end());             //@ begin
  }
  const int others = 26 - letters.size(), full = (1 << words.size()) - 1;  //@ begin
  letters.insert('.');
  map<pair<string, int>, long long> ways = {{{"", 0}, 1}};  //@ begin
  for (int box = 0; box < boxes; box++) {
    map<pair<string, int>, long long> after;              //@ add
    for (const auto& [state, count] : ways) {             //@ add
      for (char letter : letters) {                       //@ add
        const string text = state.first + letter;         //@ add
        int now = state.second;                           //@ add
        for (size_t k = 0; k < words.size(); k++) {       //@ add
          size_t at = text.rfind(words[k]);               //@ add
          if (at != string::npos && at + words[k].size() == text.size()) now |= 1 << k;
        }
        const size_t from = text.size() > keep ? text.size() - keep : 0;  //@ add
        long long& sum = after[{text.substr(from), now}];  //@ add
        sum = (sum + count * (letter == '.' ? others : 1)) % limit;  //@ add
      }
    }
    ways = after;                                         //@ add
  }
  long long sum = 0;                                      //@ end
  for (const auto& [state, count] : ways) {               //@ end
    if (state.second == full) sum += count;               //@ end
  }
  return sum % limit;                                     //@ end
}
`,
      },
    },
    {
      id: 'beginnings-and-seen-words',
      name: 'Count by the begun word and the set of seen ones',
      time: 'O(n · s · 2ᵏ · 26)', space: 'O(s · 2ᵏ)',
      cost: 's is the number of different beginnings of the words, at most 81 with the empty one. So at most 81 · 256 counters are carried over 25 boxes, and each one goes along up to 26 arrows: 13 million steps.',
      idea: [
        'Of the end of a strip only the part counts that can still grow into a word: its longest ending that is the beginning of a word. Write all beginnings as a tree of letters. Each node is a state, and there are at most 81 of them.',
        'Give each state an arrow for every letter. If the letter goes on in the tree, take that node. If not, the letters behind the first one may still be a beginning: that node is found already, one step nearer to the root, and its arrow is copied.',
        'A state also knows which words end there. Besides its own word it takes over those of the node for its longest shorter ending, because a short word may be the end of a longer piece.',
        'Now carry counters from box to box, one for each state and each set of seen words, written as the bits of a number. Going along an arrow switches on the bits of the state it leads to.',
      ],
      right: 'Whether a word is completed by the next letters depends only on the longest ending that is a beginning of some word: a word that is still growing is itself such an ending, so it is never longer. The copied arrows keep this true after every letter. The words that end at a place are all endings of that piece, and the links pass through each of them. So every strip is counted once, under its true state and its true set, and the full set is what is asked for.',
      use: 'To count or to build texts in which several words must or must not occur. With one word it is the same table with two sets.',
      views: { moves: { type: 'grid', look: 'table', label: 'state, next letter: new state' }, ways: { type: 'grid', look: 'table', label: 'strips by state and seen words' } },
      *steps({ boxes, words }) {
        const { names, go, seen, letters, grown } = machineOf(words), n = names.length, all = (1 << words.length) - 1, top = setNames(words)
        const named = (v) => (v ? names[v] : '–'), left = names.map((_, v) => named(v)), others = 26 - letters.length
        const cells = (copied) => names.map((_, v) => letters.map((c) => (grown[v].has(c) || copied ? named(go[v][c]) : '')))
        const heads = letters, step = (copied, tone = {}) => ({ rows: cells(copied), left, top: heads, tone })
        const spots = (is) => names.flatMap((_, v) => letters.map((c, x) => [v, x, c])).filter(([v, , c]) => is(v, c)).map(([v, x]) => [v, x])
        let ways = names.map(() => Array(all + 1).fill(0))
        const table = (tone = toned(ways)) => ({ rows: ways.map(filled), left, top, tone })
        yield { at: 'tree', say: `Every beginning of a word is a state, – is the empty one. The tree says where a word goes on.`, vars: {}, moves: step(false, { kept: spots((v, c) => grown[v].has(c)) }), ways: table({}) }
        const back = names.flatMap((name, v) => letters.filter((c) => !grown[v].has(c) && go[v][c]).map((c) => [v, c])).sort((a, b) => b[0] - a[0])[0]
        yield { at: 'links', say: back ? `All other letters get an arrow too. ${quote(names[back[0]])} and then ${back[1]}: the longest ending that begins a word is ${quote(names[go[back[0]][back[1]]])}.` : 'All other letters lead back to the empty state, because no ending begins a word.', vars: {}, moves: step(true, { kept: spots((v, c) => grown[v].has(c)), now: back ? [[back[0], letters.indexOf(back[1])]] : [] }) }
        ways[0][0] = 1
        yield { at: 'start', say: 'Before the first box there is one empty strip: nothing begun, no word seen.', vars: {}, moves: step(true), ways: table() }
        for (let box = 1; box <= boxes; box++) {
          const after = names.map(() => Array(all + 1).fill(0))
          let risen = 0
          ways.forEach((row, v) => row.forEach((count, have) => {
            if (!count) return
            after[0][have] = (after[0][have] + count * others) % LIMIT
            for (const c of letters) { const to = go[v][c], now = have | seen[to]; if (now !== have) risen += count; after[to][now] = (after[to][now] + count) % LIMIT }
          }))
          ways = after
          yield { at: 'step', say: `Box ${box}: each strip goes along the arrows of its state${others ? `, and ${others} other letters lead to –` : ''}. ${risen ? `${strips(risen)} ${risen === 1 ? 'gets' : 'get'} a new word and ${risen === 1 ? 'moves' : 'move'} to the right.` : 'No new word is complete.'}`, vars: {}, ways: table() }
        }
        const sum = ways.reduce((s, row) => (s + row[all]) % LIMIT, 0)
        yield { at: 'end', say: `The last column holds the strips with every word. Together: ${sum}.`, vars: {}, ways: table({ good: cellsOf(ways, (c) => c === all) }) }
        return sum
      },
      code: {
        python: `
def count_strips(boxes, words):
    limit, letters = 1_000_000_007, set("".join(words))
    go, seen, link = [{}], [0], [0]                       #@ tree
    for k, word in enumerate(words):                      #@ tree
        at = 0                                            #@ tree
        for letter in word:                               #@ tree
            if letter not in go[at]:                      #@ tree
                go[at][letter] = len(go)                  #@ tree
                go.append({})
                seen.append(0)
                link.append(0)
            at = go[at][letter]                           #@ tree
        seen[at] |= 1 << k                                #@ tree

    queue = [0]                                           #@ links
    for at in queue:                                      #@ links
        for letter in letters:                            #@ links
            via = go[link[at]][letter] if at else 0       #@ links
            if letter in go[at]:                          #@ links
                kid = go[at][letter]
                link[kid] = via                           #@ links
                seen[kid] |= seen[via]                    #@ links
                queue.append(kid)                         #@ links
            else:
                go[at][letter] = via                      #@ links

    full, others = (1 << len(words)) - 1, 26 - len(letters)
    ways = [[0] * (full + 1) for _ in go]                 #@ start
    ways[0][0] = 1                                        #@ start
    for _ in range(boxes):
        after = [[0] * (full + 1) for _ in go]            #@ step
        for at, row in enumerate(ways):                   #@ step
            for have, count in enumerate(row):            #@ step
                if count == 0:
                    continue
                after[0][have] = (after[0][have] + count * others) % limit  #@ step
                for to in go[at].values():                #@ step
                    now = have | seen[to]                 #@ step
                    after[to][now] = (after[to][now] + count) % limit  #@ step
        ways = after                                      #@ step
    return sum(row[full] for row in ways) % limit         #@ end
`,
        js: `
function countStrips(boxes, words) {
  const limit = 1000000007;
  const letters = [...new Set(words.join(''))].map((letter) => letter.charCodeAt(0) - 97);
  const go = [new Int32Array(26)], seen = [0], link = [0];  //@ tree
  words.forEach((word, k) => {                            //@ tree
    let at = 0;                                           //@ tree
    for (const letter of word) {                          //@ tree
      const c = letter.charCodeAt(0) - 97;                //@ tree
      if (!go[at][c]) {                                   //@ tree
        go[at][c] = go.length;                            //@ tree
        go.push(new Int32Array(26));
        seen.push(0);
        link.push(0);
      }
      at = go[at][c];                                     //@ tree
    }
    seen[at] |= 1 << k;                                   //@ tree
  });

  const queue = [0];                                      //@ links
  for (const at of queue) {                               //@ links
    for (const c of letters) {                            //@ links
      const via = at ? go[link[at]][c] : 0, kid = go[at][c];  //@ links
      if (kid) {                                          //@ links
        link[kid] = via;                                  //@ links
        seen[kid] |= seen[via];                           //@ links
        queue.push(kid);                                  //@ links
      } else go[at][c] = via;                             //@ links
    }
  }

  const sets = 1 << words.length, others = 26 - letters.length;
  let ways = go.map(() => new Float64Array(sets));        //@ start
  ways[0][0] = 1;                                         //@ start
  for (let box = 0; box < boxes; box++) {
    const after = go.map(() => new Float64Array(sets));   //@ step
    for (let at = 0; at < go.length; at++) {              //@ step
      for (let have = 0; have < sets; have++) {           //@ step
        const count = ways[at][have];                     //@ step
        if (count === 0) continue;
        after[0][have] = (after[0][have] + count * others) % limit;  //@ step
        for (const c of letters) {                        //@ step
          const to = go[at][c], now = have | seen[to];    //@ step
          after[to][now] = (after[to][now] + count) % limit;  //@ step
        }
      }
    }
    ways = after;                                         //@ step
  }
  return ways.reduce((sum, row) => (sum + row[sets - 1]) % limit, 0);  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countStrips(int boxes, String[] words) {
    int limit = 1_000_000_007, count = 1, sets = 1 << words.length;
    int[][] go = new int[82][26];                         //@ tree
    int[] seen = new int[82], link = new int[82], queue = new int[82];  //@ tree
    int[] letters = String.join("", words).chars().map(c -> c - 'a').distinct().toArray();
    for (int k = 0; k < words.length; k++) {              //@ tree
      int at = 0;                                         //@ tree
      for (char letter : words[k].toCharArray()) {        //@ tree
        if (go[at][letter - 'a'] == 0) go[at][letter - 'a'] = count++;  //@ tree
        at = go[at][letter - 'a'];                        //@ tree
      }
      seen[at] |= 1 << k;                                 //@ tree
    }

    for (int i = 0, end = 1; i < end; i++) {              //@ links
      int at = queue[i];                                  //@ links
      for (int c : letters) {                             //@ links
        int via = at > 0 ? go[link[at]][c] : 0, kid = go[at][c];  //@ links
        if (kid > 0) {                                    //@ links
          link[kid] = via;                                //@ links
          seen[kid] |= seen[via];                         //@ links
          queue[end++] = kid;                             //@ links
        } else go[at][c] = via;                           //@ links
      }
    }

    int others = 26 - letters.length;
    long[][] ways = new long[count][sets];                //@ start
    ways[0][0] = 1;                                       //@ start
    for (int box = 0; box < boxes; box++) {
      long[][] after = new long[count][sets];             //@ step
      for (int at = 0; at < count; at++) {                //@ step
        for (int have = 0; have < sets; have++) {         //@ step
          long many = ways[at][have];                     //@ step
          if (many == 0) continue;
          after[0][have] = (after[0][have] + many * others) % limit;  //@ step
          for (int c : letters) {                         //@ step
            int to = go[at][c], now = have | seen[to];    //@ step
            after[to][now] = (after[to][now] + many) % limit;  //@ step
          }
        }
      }
      ways = after;                                       //@ step
    }
    long sum = 0;                                         //@ end
    for (long[] row : ways) sum += row[sets - 1];         //@ end
    return (int) (sum % limit);                           //@ end
  }
}
`,
        cpp: `
#include <array>
#include <set>
#include <string>
#include <vector>
using namespace std;

int countStrips(int boxes, const vector<string>& words) {
  const long long limit = 1000000007;
  const int sets = 1 << words.size();
  set<int> letters;
  vector<array<int, 26>> go(1);                           //@ tree
  vector<int> seen(1), link(1), queue = {0};              //@ tree
  for (size_t k = 0; k < words.size(); k++) {             //@ tree
    int at = 0;                                           //@ tree
    for (char letter : words[k]) {                        //@ tree
      int c = letter - 'a';                               //@ tree
      letters.insert(c);
      if (!go[at][c]) {                                   //@ tree
        go[at][c] = go.size();                            //@ tree
        go.push_back({});
        seen.push_back(0);
        link.push_back(0);
      }
      at = go[at][c];                                     //@ tree
    }
    seen[at] |= 1 << k;                                   //@ tree
  }

  for (size_t i = 0; i < queue.size(); i++) {             //@ links
    const int at = queue[i];                              //@ links
    for (int c : letters) {                               //@ links
      int via = at ? go[link[at]][c] : 0, kid = go[at][c];  //@ links
      if (kid) {                                          //@ links
        link[kid] = via;                                  //@ links
        seen[kid] |= seen[via];                           //@ links
        queue.push_back(kid);                             //@ links
      } else go[at][c] = via;                             //@ links
    }
  }

  const int others = 26 - letters.size();
  vector<vector<long long>> ways(go.size(), vector<long long>(sets));  //@ start
  ways[0][0] = 1;                                         //@ start
  for (int box = 0; box < boxes; box++) {
    vector<vector<long long>> after(go.size(), vector<long long>(sets));  //@ step
    for (size_t at = 0; at < go.size(); at++) {           //@ step
      for (int have = 0; have < sets; have++) {           //@ step
        const long long count = ways[at][have];           //@ step
        if (count == 0) continue;
        after[0][have] = (after[0][have] + count * others) % limit;  //@ step
        for (int c : letters) {                           //@ step
          int to = go[at][c], now = have | seen[to];      //@ step
          after[to][now] = (after[to][now] + count) % limit;  //@ step
        }
      }
    }
    ways = after;                                         //@ step
  }
  long long sum = 0;                                      //@ end
  for (const auto& row : ways) sum += row[sets - 1];      //@ end
  return sum % limit;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Misses a word that ends inside another', js: SOLUTION({ inherit: '' }) },
    { name: 'Looks only one step to the shorter beginnings', js: SOLUTION({ inherit: '(link.own ??= [...seen]); seen[kid] |= link.own[via];' }) },
    { name: 'Begins again after a letter that does not fit', js: SOLUTION({ via: '0' }) },
    { name: 'Begins again after a complete word', js: SOLUTION({ move: 'seen[to] ? 0 : to' }) },
    { name: 'Counts finished words, not which ones', js: SOLUTION({ set: 'have + seen[to].toString(2).replace(/0/g, "").length', full: 'have >= words.length' }) },
    { name: 'Is content with one of the words', js: SOLUTION({ full: 'have > 0' }) },
    { name: 'Takes the remainder only at the end', js: SOLUTION({ rest: '', last: '% 1000000007' }) },
    {
      name: 'Puts the words side by side and fills the gaps',
      js: `
function countStrips(boxes, words) {
  const limit = 1000000007n;
  const free = boxes - words.join('').length;
  if (free < 0) return 0;
  let ways = 1n;
  for (let i = free + 1; i <= free + words.length; i++) ways = ways * BigInt(i) % limit;
  for (let i = 0; i < free; i++) ways = ways * 26n % limit;
  return Number(ways);
}
`,
    },
  ],
  mistakes: [
    { title: 'A word inside another one', text: 'When “oak” is being read, the a in the middle is a whole word too. The state for “oa” belongs to “oak”, so it has to take over what its shorter endings complete. Otherwise the a only counts if it stands somewhere else once more.', wrong: 'Misses a word that ends inside another', shows: { boxes: 3, words: ['era', 'r'] } },
    { title: 'Back to nothing after a wrong letter', text: 'If a letter does not go on with the word, part of what was read may still be a beginning. After “aa” a third a leaves “aa” again and not nothing.', wrong: 'Begins again after a letter that does not fit', shows: { boxes: 4, words: ['oof'] } },
    { title: 'Back to nothing after a complete word', text: 'A word that is complete does not use up its letters. Its end may be the beginning of the next word, and then the two need fewer boxes.', wrong: 'Begins again after a complete word', shows: { boxes: 3, words: ['hi', 'it'] } },
    { title: 'Counting words instead of remembering them', text: 'Two complete words can be the same one twice. Only a switch for each word tells whether all of them are there.', wrong: 'Counts finished words, not which ones', shows: { boxes: 2, words: ['s', 't'] } },
    { title: 'Multiplying places and free letters', text: 'Choosing a place for each word and filling the other boxes with any letters counts a strip once for every way to find the words in it. It also misses all strips in which words share boxes.', wrong: 'Puts the words side by side and fills the gaps', shows: { boxes: 2, words: ['m'] } },
  ],
  questions: [
    { q: 'Could I count the strips without some word and subtract?', a: 'Yes. Take for every set of words the strips that avoid all of them, and add and subtract these numbers in turn. That is right as well, but it needs a machine of its own for each of the 256 sets. Carrying the set along does it with one.' },
    { q: 'Why are the sets written as bits of a number?', a: 'Eight switches are a number from 0 to 255. Switching some on is a single “or”, and the number is at once the place in the table. A list or a set of words as a key does the same and takes more time.' },
    { q: 'What if there are far more boxes, say a billion?', a: 'The step from box to box is always the same, so it can be written as a matrix, and powers of a matrix are found by squaring. That only works while there are few states, because the matrix has as many rows as there are pairs of state and set.' },
    { q: 'Can the whole thing also give one such strip?', a: 'Yes. Keep the counters of every box. Then go through the boxes once more and take at each one a letter from which the full set can still be reached.' },
  ],
  related: ['how-many-texts-avoid-a-word', 'find-many-words-in-one-walk', 'smallest-team-with-all-skills', 'cross-out-forbidden-words-until-none-is-left'],
}
