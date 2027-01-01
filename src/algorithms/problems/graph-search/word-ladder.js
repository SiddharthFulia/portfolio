const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const times = (k) => (k === 1 ? '1 change' : `${k} changes`)
const oneApart = (a, b) => [...a].filter((c, i) => c !== b[i]).length === 1
const gapsOf = (word) => [...word].map((_, i) => `${word.slice(0, i)}_${word.slice(i + 1)}`)
// Where the words of the first sample stand: each column is one change further from sand
const SPOTS = { 'sand band bond send lend bald bold gold fold': [[0, 1.5], [1, 0.6], [2, 0], [1, 2.4], [2, 2.9], [2, 1.4], [3, 0.6], [4, 0.1], [4, 1.9]] }
function picture(first, words) {
  const nodes = [...new Set([first, ...words])], at = new Map(nodes.map((w, i) => [w, i]))
  const edges = nodes.flatMap((a, i) => nodes.slice(i + 1).flatMap((b, k) => (oneApart(a, b) ? [[i, i + 1 + k]] : [])))
  return { nodes, edges, pos: SPOTS[nodes.join(' ')], at: (w) => at.get(w), places: (ws) => [...ws].filter((w) => at.has(w)).map((w) => at.get(w)) }
}
// The words that fit into the gaps of one word, without itself
const fitting = (word, words) => gapsOf(word).map((gap, i) => [gap, words.filter((w) => w !== word && gapsOf(w)[i] === gap)])

export default {
  rank: 301,
  title: 'From one word to another, letter by letter',
  known: ['word ladder', 'Doublets', 'bidirectional search'],
  also: ['shortest transformation sequence', 'word chain by changing one letter'],
  level: 'hard',
  sections: ['hashing', 'shortest-paths'],
  tags: ['breadth-first search', 'hash map', 'graph', 'string matching'],
  topics: ['graph-traversal', 'queues', 'hash-tables'],
  about: 'Change one letter at a time, and every step has to be a word of the list. How few changes lead from one word to another?',

  task: [
    'A sign shows the word `first`. You can exchange one letter at a time, but after each change the sign has to show a word from the list `words`. The goal is to show the word `last`.',
    'Return the smallest number of changes. If there is no such chain, return -1. If the sign shows the right word from the beginning, the answer is 0.',
    '`first` need not be in the list, all later words have to be, and that includes `last`. All words have the same length and small letters only.',
  ],
  call: {
    name: 'fewestChanges',
    takes: {
      first: { type: 'string', label: 'First word', least: 1, upTo: 6, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      last: { type: 'string', label: 'Last word', least: 1, upTo: 6, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      words: { type: 'string[]', label: 'Listed words', least: 1, upTo: 5000, most: 8 },
    },
    gives: 'int',
    valid({ first, last, words }) {
      const odd = [last, ...words].find((w) => w.length !== first.length)
      if (odd !== undefined) return `All words need the same length. “${first}” has ${first.length}, “${odd}” has ${odd.length}.`
      const other = words.find((w) => !/^[a-z]+$/.test(w))
      if (other !== undefined) return `“${other}”: only small letters from a to z.`
      if (new Set(words).size < words.length) return 'Each word may be in the list once.'
    },
  },
  examples: [
    { in: { first: 'sand', last: 'gold', words: ['band', 'bond', 'send', 'lend', 'bald', 'bold', 'gold', 'fold'] }, out: 4, why: 'sand, band, bond, bold, gold. Only three letters are different, but no listed chain manages with three changes.' },
    { in: { first: 'pit', last: 'top', words: ['pot', 'pop', 'tip', 'lot'] }, out: -1, why: 'The sign can show pop, one letter away from top. But top itself is not in the list, so it may never be shown.' },
    { in: { first: 'cap', last: 'cup', words: ['cop', 'cup', 'cap'] }, out: 1, why: 'One change is enough. The word cop is not needed.' },
  ],
  limits: [
    { is: '1 to 5,000 words, each only once', so: 'Comparing every word with every other one means 25 million pairs, letter by letter.' },
    { is: '1 to 6 letters in each word', so: 'A word has few places where it can change. That is much less than the list has words.' },
  ],
  hints: [
    'Draw each word as a point and connect two words if they differ in one letter. Which question about this drawing is the task?',
    'All words that are one change away, then all that are two changes away: if you go outward like this, when may you stop?',
    'To find the neighbours of a word you need not look at the whole list. Cover one letter with your thumb. Which words look the same now?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'a line joins words that differ in one letter' }, chain: { type: 'row', label: 'one chain', index: false } },
    *steps({ first, last, words }) {
      const p = picture(first, words)
      const draw = (say, tone = {}, chain = [], tones = {}, paths = {}) => ({ say, net: { nodes: p.nodes, edges: p.edges, pos: p.pos, tone: Object.fromEntries(Object.entries(tone).map(([k, ws]) => [k, p.places(ws)])), paths: Object.fromEntries(Object.entries(paths).map(([k, ws]) => [k, ws.slice(1).map((w, i) => [p.at(ws[i]), p.at(w)])])) }, chain: { cells: chain, tone: tones } })
      yield draw('The sign shows sand. Next to it are the 8 words of the list. They are the only words the sign may show from now on.', { now: ['sand'] }, ['sand'], { now: [0] })
      yield draw('Wanted is the smallest number of changes that lead from sand to gold.', { now: ['sand'], good: ['gold'] }, ['sand'], { now: [0] })
      yield draw('One change exchanges one letter. From sand you can go to band, or to send.', { now: ['sand'], pair: ['band', 'send'] }, ['sand', 'band'], { pair: [1] }, { pair: ['band', 'sand', 'send'] })
      yield draw('sand and gold differ in three letters. But a chain with three changes would begin with gand, sond or sald, and none of them is in the list.', { bad: ['sand', 'gold'] }, ['sand', 'sond'], { bad: [1] })
      yield draw('This chain is allowed: sand, band, bond, bold, gold. Every step changes one letter and shows a listed word.', { good: ['sand', 'band', 'bond', 'bold', 'gold'] }, ['sand', 'band', 'bond', 'bold', 'gold'], { good: [0, 1, 2, 3, 4] }, { good: ['sand', 'band', 'bond', 'bold', 'gold'] })
      yield draw('Counted are the changes, not the words: 5 words, 4 changes. No chain is shorter, so the answer is 4.', { good: ['sand', 'band', 'bond', 'bold', 'gold'] }, ['sand', 'band', 'bond', 'bold', 'gold'], { good: [0, 1, 2, 3, 4] }, { good: ['sand', 'band', 'bond', 'bold', 'gold'] })
    },
  },
  cases: [
    { name: 'The sign is right already', in: { first: 'moss', last: 'moss', words: ['mast', 'most'] } },
    { name: 'The last word is not listed', in: { first: 'ab', last: 'cd', words: ['ad', 'cb', 'aa'] } },
    { name: 'One change, but not listed', in: { first: 'sun', last: 'fun', words: ['run', 'gun'] } },
    { name: 'Words of one letter', in: { first: 'a', last: 'z', words: ['q', 'z', 'k'] } },
    { name: 'A gap in the chain', in: { first: 'aaa', last: 'bbb', words: ['aab', 'bbb', 'caa', 'bcb'] } },
    { name: 'The long way comes first', in: { first: 'aa', last: 'bb', words: ['ca', 'cc', 'bc', 'ba', 'bb'] } },
    { name: 'A letter changes twice', in: { first: 'aaa', last: 'bba', words: ['aac', 'abc', 'bbc', 'bba'] } },
    { name: 'The first word is in the list', in: { first: 'tin', last: 'war', words: ['tin', 'tan', 'wan', 'war', 'win'] } },
    { name: 'Longer words', in: { first: 'waiter', last: 'warden', words: ['wairer', 'warrer', 'warder', 'warden', 'waider'] } },
    { name: 'A single word in the list', in: { first: 'a', last: 'b', words: ['b'] } },
  ],
  large: [500, 5000],
  random(r, n) {
    if (n) {
      const letters = 'abcdefghij', words = new Set()
      while (words.size < n) words.add(r.word(5, letters))
      return { first: r.word(5, letters), last: [...words][r.int(0, n - 1)], words: [...words] }
    }
    const size = r.int(2, 3), letters = 'abc', words = [...new Set(r.list(r.int(1, 8), () => r.word(size, letters)))]
    return { first: r.word(size, letters), last: r.chance(0.85) ? r.pick(words) : r.word(size, letters), words }
  },
  worst(n) {
    const base = Math.ceil(n ** 0.2 + 1e-9), word = (i) => Array.from({ length: 5 }, (_, k) => 'abcdefghijklmnop'[Math.floor(i / base ** k) % base]).join('')
    const words = Array.from({ length: n }, (_, i) => word(i))
    return { first: 'zaaaa', last: words[n - 1], words }
  },

  approaches: [
    {
      id: 'compare-with-every-word',
      name: 'Compare each word with the whole list',
      time: 'O(n² · k)', space: 'O(n)',
      growth: false,
      cost: 'With words of k letters: each of the n words can get its turn, and then it is compared with n others, letter by letter.',
      idea: [
        'Think of the words as points and join two points if one letter is different. A chain of changes is a way through this network, and the shortest way is wanted.',
        'So go outward from the first word: first all words that are one change away, then those that are two away, and so on. The words found wait in a line, and `changes` remembers for each how many changes it takes.',
        'To find the neighbours of a word, compare it with every word of the list that has no number yet.',
      ],
      right: 'The words leave the line in the order of their numbers: all with 1 before all with 2, because they were put there in this order. So when a word is found for the first time, no shorter chain to it can turn up later. When the last word has its turn, its number is final.',
      use: 'For short lists, up to about a thousand words. It needs no preparation, and any other rule for “one step” can be put in its place.',
      views: { net: { type: 'graph', label: 'the links found so far' }, line: { type: 'queue', label: 'found, waiting for their turn' } },
      *steps({ first, last, words }) {
        const p = picture(first, words), changes = new Map([[first, 0]]), line = [first], links = [], done = []
        const draw = (at, say, tone = {}, extra = {}, vars = {}) => ({ at, say, vars, net: { nodes: p.nodes, edges: links, pos: p.pos, notes: Object.fromEntries(p.nodes.map((w, i) => [i, changes.has(w) ? changes.get(w) : ''])), tone: { good: p.places(done), pair: p.places(line), ...Object.fromEntries(Object.entries(tone).map(([k, ws]) => [k, p.places(ws)])) }, paths: extra }, line: { cells: line } })
        yield draw('begin', `Wanted is the shortest chain from ${first} to ${last}. \`changes\` holds the number of changes to each word found, the number beside it. ${first} has 0.`)
        while (line.length) {
          const word = line.shift(), so = changes.get(word)
          if (word === last) {
            yield draw('goal', `Next in line is ${word}, the last word. All words nearer than ${times(so)} had their turn before, so no chain is shorter. The answer is ${so}.`, { now: [word] })
            return so
          }
          const open = words.filter((w) => !changes.has(w)), fresh = open.filter((w) => oneApart(word, w)), now = []
          for (const other of fresh) { changes.set(other, so + 1); line.push(other); links.push([p.at(word), p.at(other)]); now.push([p.at(word), p.at(other)]) }
          yield draw(fresh.length ? ['take', 'found'] : 'take', fresh.length ? `Next in line is ${word}. Compare it with all ${open.length} words without a number. One letter differs in ${list(fresh)}: ${times(so + 1)}.` : open.length ? `Next in line is ${word}. Compare it with all ${open.length === 1 ? 'words, one is left,' : `${open.length} words`} without a number: none is one letter away.` : `Next in line is ${word}. Every word of the list has its number already, so nothing is left to compare.`, { now: [word], pair: [...line] }, { now })
          done.push(word)
        }
        yield draw('none', `The line is empty, and ${last} was never found. No chain leads there: -1.`, words.includes(last) ? { bad: [last] } : {})
        return -1
      },
      code: {
        python: `
def fewest_changes(first, last, words):
    def one_apart(a, b):
        return sum(x != y for x, y in zip(a, b)) == 1

    changes = {first: 0}                       #@ begin
    line = [first]                             #@ begin
    for word in line:                          #@ take
        if word == last:                       #@ goal
            return changes[word]               #@ goal
        for other in words:                    #@ take
            if other not in changes and one_apart(word, other):   #@ take
                changes[other] = changes[word] + 1   #@ found
                line.append(other)             #@ found
    return -1                                  #@ none
`,
        js: `
function fewestChanges(first, last, words) {
  function oneApart(a, b) {
    let different = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) different++;
    return different === 1;
  }

  const changes = new Map([[first, 0]]);       //@ begin
  const line = [first];                        //@ begin
  for (const word of line) {                   //@ take
    if (word === last) return changes.get(word);   //@ goal
    for (const other of words) {               //@ take
      if (!changes.has(other) && oneApart(word, other)) {   //@ take
        changes.set(other, changes.get(word) + 1);   //@ found
        line.push(other);                      //@ found
      }
    }
  }
  return -1;                                   //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean oneApart(String a, String b) {
    int different = 0;
    for (int i = 0; i < a.length(); i++) if (a.charAt(i) != b.charAt(i)) different++;
    return different == 1;
  }

  static int fewestChanges(String first, String last, String[] words) {
    Map<String, Integer> changes = new HashMap<>();   //@ begin
    changes.put(first, 0);                     //@ begin
    Deque<String> line = new ArrayDeque<>();
    line.add(first);                           //@ begin
    while (!line.isEmpty()) {
      String word = line.poll();               //@ take
      int next = changes.get(word) + 1;
      if (word.equals(last)) return next - 1;  //@ goal
      for (String other : words) {             //@ take
        if (!changes.containsKey(other) && oneApart(word, other)) {   //@ take
          changes.put(other, next);            //@ found
          line.add(other);                     //@ found
        }
      }
    }
    return -1;                                 //@ none
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

bool oneApart(const string& a, const string& b) {
  int different = 0;
  for (size_t i = 0; i < a.size(); i++) if (a[i] != b[i]) different++;
  return different == 1;
}

int fewestChanges(string first, string last, const vector<string>& words) {
  unordered_map<string, int> changes{{first, 0}};   //@ begin
  queue<string> line;
  line.push(first);                            //@ begin
  while (!line.empty()) {
    string word = line.front();                //@ take
    line.pop();
    int next = changes[word] + 1;
    if (word == last) return next - 1;         //@ goal
    for (const string& other : words) {        //@ take
      if (!changes.count(other) && oneApart(word, other)) {   //@ take
        changes[other] = next;                 //@ found
        line.push(other);                      //@ found
      }
    }
  }
  return -1;                                   //@ none
}
`,
      },
    },
    {
      id: 'words-with-one-gap',
      growth: false,
      name: 'Find neighbours through words with one gap',
      time: 'O(n · k²)', space: 'O(n · k²)',
      cost: 'With words of k letters: each word has k gaps, and writing one down takes k steps. A gap can only be filled in 26 ways, so no list behind it is longer than that.',
      idea: [
        'Cover one letter of band and you see `_and`. Every word that looks the same with this letter covered is one change away: sand, land, hand. So words that belong together can be put into the same drawer.',
        'Go through the list once and put each word into its k drawers, one for each letter you can cover. This is the map `fits`, from a word with a gap to the words that fit into it.',
        'Then go outward from the first word as before, all words with one change, then those with two. But the neighbours of a word now come out of its own k drawers, and nobody looks at the rest of the list.',
      ],
      right: 'Two words differ in exactly one place when they look the same with this place covered. So the k drawers of a word hold all its neighbours, and nothing but neighbours and the word itself. The order in the line is the same as when comparing with everybody, so the first number a word gets is again the smallest.',
      use: 'Whenever the list is long. The drawers are filled once and can then answer the question for any two words.',
      views: { net: { type: 'graph', label: 'the links found so far' }, gaps: { type: 'map', label: 'the drawers of the word: gap, who fits' }, line: { type: 'queue', label: 'found, waiting for their turn' } },
      *steps({ first, last, words }) {
        const p = picture(first, words), changes = new Map([[first, 0]]), line = [first], links = [], done = []
        const draw = (at, say, tone = {}, now = [], pairs = []) => ({ at, say, net: { nodes: p.nodes, edges: links, pos: p.pos, notes: Object.fromEntries(p.nodes.map((w, i) => [i, changes.has(w) ? changes.get(w) : ''])), tone: { good: p.places(done), pair: p.places(line), ...Object.fromEntries(Object.entries(tone).map(([k, ws]) => [k, p.places(ws)])) }, paths: { now } }, gaps: { pairs: pairs.map(([gap, ws]) => [gap, ws.join(', ') || 'nobody']), tone: { pair: pairs.filter(([, ws]) => ws.length).map(([gap]) => gap) } }, line: { cells: line } })
        yield draw('fill', `Wanted is the shortest chain from ${first} to ${last}. First put every listed word into its drawers: ${words[0]} goes into ${list(gapsOf(words[0]))}.`, { now: [words[0]] }, [], fitting(words[0], words).map(([gap, ws]) => [gap, [words[0], ...ws]]))
        yield draw('begin', `Now go outward from ${first}. \`changes\` holds the number of changes to each word found, the number beside it. ${first} has 0.`, {}, [], [])
        while (line.length) {
          const word = line.shift(), so = changes.get(word)
          if (word === last) {
            yield draw('goal', `Next in line is ${word}, the last word. Everybody with fewer changes had a turn before, so ${so} is the smallest number. That is the answer.`, { now: [word] })
            return so
          }
          const pairs = fitting(word, words), all = [...new Set(pairs.flatMap(([, ws]) => ws))], fresh = all.filter((w) => !changes.has(w)), known = all.filter((w) => changes.has(w)), now = []
          for (const other of fresh) { changes.set(other, so + 1); line.push(other); links.push([p.at(word), p.at(other)]); now.push([p.at(word), p.at(other)]) }
          const more = known.length ? ` ${list(known)} ${known.length === 1 ? 'was' : 'were'} found before, over a chain at most as long, so skip ${known.length === 1 ? 'it' : 'them'}.` : ''
          yield draw(['take', ...(all.length ? ['test'] : []), ...(fresh.length ? ['found'] : [])], fresh.length ? `Next is ${word}. New in its drawers: ${list(fresh)}, ${times(so + 1)}.${more || ' Whoever is not in there differs in more than one letter, so nobody has to look at the rest.'}` : `Next is ${word}. ${known.length ? `Its drawers hold nothing new.${more}` : 'Nobody else is in its drawers, so no change is possible here.'}`, { now: [word], pair: [...line] }, now, pairs)
          done.push(word)
        }
        yield draw('none', `The line is empty, and ${last} was never found. No chain leads there: -1.`, words.includes(last) ? { bad: [last] } : {})
        return -1
      },
      code: {
        python: `
def fewest_changes(first, last, words):
    fits = {}                                  #@ fill
    for word in words:                         #@ fill
        for i in range(len(word)):
            gap = word[:i] + "_" + word[i + 1:]
            fits.setdefault(gap, []).append(word)   #@ fill

    changes = {first: 0}                       #@ begin
    line = [first]                             #@ begin
    for word in line:                          #@ take
        if word == last:                       #@ goal
            return changes[word]               #@ goal
        for i in range(len(word)):
            gap = word[:i] + "_" + word[i + 1:]
            for other in fits.get(gap, []):    #@ take
                if other not in changes:       #@ test
                    changes[other] = changes[word] + 1   #@ found
                    line.append(other)         #@ found
    return -1                                  #@ none
`,
        js: `
function fewestChanges(first, last, words) {
  const gapAt = (word, i) => word.slice(0, i) + "_" + word.slice(i + 1);

  const fits = new Map();                      //@ fill
  for (const word of words) {                  //@ fill
    for (let i = 0; i < word.length; i++) {
      const gap = gapAt(word, i);
      if (!fits.has(gap)) fits.set(gap, []);
      fits.get(gap).push(word);                //@ fill
    }
  }

  const changes = new Map([[first, 0]]);       //@ begin
  const line = [first];                        //@ begin
  for (const word of line) {                   //@ take
    if (word === last) return changes.get(word);   //@ goal
    for (let i = 0; i < word.length; i++) {
      for (const other of fits.get(gapAt(word, i)) ?? []) {   //@ take
        if (changes.has(other)) continue;      //@ test
        changes.set(other, changes.get(word) + 1);   //@ found
        line.push(other);                      //@ found
      }
    }
  }
  return -1;                                   //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static String gapAt(String word, int i) {
    return word.substring(0, i) + "_" + word.substring(i + 1);
  }

  static int fewestChanges(String first, String last, String[] words) {
    Map<String, List<String>> fits = new HashMap<>();   //@ fill
    for (String word : words) {                //@ fill
      for (int i = 0; i < word.length(); i++) {
        fits.computeIfAbsent(gapAt(word, i), k -> new ArrayList<>()).add(word);   //@ fill
      }
    }

    Map<String, Integer> changes = new HashMap<>();   //@ begin
    changes.put(first, 0);                     //@ begin
    Deque<String> line = new ArrayDeque<>();
    line.add(first);                           //@ begin
    while (!line.isEmpty()) {
      String word = line.poll();               //@ take
      int next = changes.get(word) + 1;
      if (word.equals(last)) return next - 1;  //@ goal
      for (int i = 0; i < word.length(); i++) {
        for (String other : fits.getOrDefault(gapAt(word, i), List.of())) {   //@ take
          if (changes.containsKey(other)) continue;   //@ test
          changes.put(other, next);            //@ found
          line.add(other);                     //@ found
        }
      }
    }
    return -1;                                 //@ none
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

string gapAt(string word, int i) {
  word[i] = '_';
  return word;
}

int fewestChanges(string first, string last, const vector<string>& words) {
  int k = first.size();
  unordered_map<string, vector<string>> fits;  //@ fill
  for (const string& word : words) {           //@ fill
    for (int i = 0; i < k; i++) fits[gapAt(word, i)].push_back(word);   //@ fill
  }

  unordered_map<string, int> changes{{first, 0}};   //@ begin
  queue<string> line;
  line.push(first);                            //@ begin
  while (!line.empty()) {
    string word = line.front();                //@ take
    line.pop();
    int next = changes[word] + 1;
    if (word == last) return next - 1;         //@ goal
    for (int i = 0; i < k; i++) {
      for (const string& other : fits[gapAt(word, i)]) {   //@ take
        if (changes.count(other)) continue;    //@ test
        changes[other] = next;                 //@ found
        line.push(other);                      //@ found
      }
    }
  }
  return -1;                                   //@ none
}
`,
      },
    },
    {
      id: 'from-both-ends',
      growth: false,
      name: 'Go outward from both ends',
      time: 'O(n · k²)', space: 'O(n · k²)',
      cost: 'With words of k letters: filling the drawers takes the same time as before. The search itself often looks at a small part of the words only, because two short searches meet in the middle.',
      idea: [
        'The number of words grows quickly with each ring around the start: 10 neighbours have up to 100 neighbours, and those up to 1,000. Two searches of 3 rings see far fewer words than one with 6.',
        'A change can be undone, so you can just as well start at the last word. Keep two rings of words: those found last from the front, and those found last from the back. Always extend the **smaller** one by one more change.',
        'Every word found carries a mark, from which side it was reached. As soon as one side comes to a word with the mark of the other, the two chains are tied together. The number of rings made so far is the number of changes.',
      ],
      right: 'Say the front has made a rings and the back b. Then every word up to a changes from the start is marked by the front, and every word up to b changes from the end by the back. If a chain with a + b changes existed, the word after its first a changes would lie in both, and the sides would have met. So the first meeting gives the shortest chain.',
      use: 'When both ends are known and the network is wide: chains of words, moves of a puzzle, people who know each other. It does not help when you want the way to all words.',
      views: { net: { type: 'graph', label: 'found from the front and from the back' }, rings: { type: 'map', label: 'the outer ring of each side' } },
      *steps({ first, last, words }) {
        const p = picture(first, words), side = new Map([[first, 'front'], [last, 'back']]), links = [], from = new Map()
        const wayTo = (w) => (from.has(w) ? [...wayTo(from.get(w)), w] : [w])
        let here = [first], there = [last], steps = 0
        const ring = (name) => (side.get(here[0]) === name ? here : side.get(there[0]) === name ? there : [])
        const draw = (at, say, tone = {}, now = []) => ({ at, say, vars: { steps }, net: { nodes: p.nodes, edges: links, pos: p.pos, tone: { good: p.nodes.flatMap((w, i) => (side.get(w) === 'front' ? [i] : [])), pair: p.nodes.flatMap((w, i) => (side.get(w) === 'back' ? [i] : [])), ...Object.fromEntries(Object.entries(tone).map(([k, ws]) => [k, p.places(ws)])) }, paths: { now } }, rings: { pairs: [['front', ring('front').join(', ') || 'nobody'], ['back', ring('back').join(', ') || 'nobody']], tone: { good: ['front'], pair: ['back'] } } })
        if (first === last) {
          side.set(first, 'front')
          yield draw('same', `Wanted is the shortest chain from ${first} to ${last}. That is the same word, so 0 changes are needed.`)
          return 0
        }
        if (!words.includes(last)) {
          yield draw('missing', `Wanted is the shortest chain from ${first} to ${last}. But ${last} is not in the list, so the sign may never show it: -1.`)
          return -1
        }
        yield draw('fill', `Wanted is the shortest chain from ${first} to ${last}. Fill the drawers with the gaps again. Then search from both ends. The ring of a side holds the words it found last.`)
        while (here.length && there.length) {
          const [a, b] = [here.length, there.length]
          if (a > b) [here, there] = [there, here]
          const mine = side.get(here[0]), next = [], now = [], other = mine === 'front' ? 'back' : 'front'
          steps++
          const why = a === b ? `Both rings are equally large, so ${steps === 1 ? 'begin' : 'stay'} at the ${mine}` : `The ring at the ${mine} is smaller, ${here.length} against ${there.length}. Extend it`
          for (const word of here) for (const [, ws] of fitting(word, words)) for (const w of ws) {
            const who = side.get(w)
            if (who === undefined) { side.set(w, mine); from.set(w, word); next.push(w); links.push([p.at(word), p.at(w)]); now.push([p.at(word), p.at(w)]) }
            else if (who !== mine) {
              links.push([p.at(word), p.at(w)])
              yield draw('meet', `${why}: from ${word} you come to ${w}, and ${w} was found from the ${other}. The two sides have met.`, { now: [word, w] }, [[p.at(word), p.at(w)]])
              const one = wayTo(word), two = wayTo(w).reverse(), chain = mine === 'front' ? [...one, ...two] : [...one, ...two].reverse(), unseen = words.filter((x) => !side.has(x))
              yield draw('meet', `${chain.length < 6 ? `The chain is ${list(chain)}. ` : ''}Each of the ${steps === 1 ? 'one' : steps} rings made it one change longer, so the answer is ${steps}.${unseen.length && unseen.length < 4 ? ` ${list(unseen)} ${unseen.length === 1 ? 'was' : 'were'} never looked at.` : ''}`, { now: chain }, chain.slice(1).map((x, i) => [p.at(chain[i]), p.at(x)]))
              return steps
            }
          }
          const old = here
          here = next
          yield draw(['smaller', ...(a > b ? ['swap'] : []), ...(next.length ? ['grow'] : [])], next.length ? `${why}: ${list(old)} ${old.length === 1 ? 'leads' : 'lead'} to ${list(next)}. Nobody there has the mark of the other side, so go on.` : `${why}. But ${list(old)} ${old.length === 1 ? 'leads' : 'lead'} to nothing new.`, { now: next }, now)
        }
        yield draw('none', 'One of the rings is empty. This side has seen all words it can reach, and the other end is not among them: -1.')
        return -1
      },
      code: {
        python: `
def fewest_changes(first, last, words):
    if first == last:                          #@ same
        return 0                               #@ same
    if last not in words:                      #@ missing
        return -1                              #@ missing

    fits = {}                                  #@ fill
    for word in words:                         #@ fill
        for i in range(len(word)):
            gap = word[:i] + "_" + word[i + 1:]
            fits.setdefault(gap, []).append(word)   #@ fill

    side = {first: 1, last: 2}
    here, there, steps = [first], [last], 0
    while here and there:
        if len(here) > len(there):             #@ smaller
            here, there = there, here          #@ swap
        steps += 1
        ring = []
        for word in here:
            for i in range(len(word)):
                gap = word[:i] + "_" + word[i + 1:]
                for other in fits.get(gap, []):
                    if other not in side:      #@ grow
                        side[other] = side[word]   #@ grow
                        ring.append(other)
                    elif side[other] != side[word]:   #@ meet
                        return steps           #@ meet
        here = ring
    return -1                                  #@ none
`,
        js: `
function fewestChanges(first, last, words) {
  if (first === last) return 0;                //@ same
  if (!words.includes(last)) return -1;        //@ missing

  const gapAt = (word, i) => word.slice(0, i) + "_" + word.slice(i + 1);
  const fits = new Map();                      //@ fill
  for (const word of words) {                  //@ fill
    for (let i = 0; i < word.length; i++) {
      const gap = gapAt(word, i);
      if (!fits.has(gap)) fits.set(gap, []);
      fits.get(gap).push(word);                //@ fill
    }
  }

  const side = new Map([[first, 1], [last, 2]]);
  let here = [first], there = [last], steps = 0;
  while (here.length > 0 && there.length > 0) {
    if (here.length > there.length) [here, there] = [there, here];   //@ smaller swap
    steps++;
    const ring = [];
    for (const word of here) {
      for (let i = 0; i < word.length; i++) {
        for (const other of fits.get(gapAt(word, i)) ?? []) {
          if (!side.has(other)) {              //@ grow
            side.set(other, side.get(word));   //@ grow
            ring.push(other);
          } else if (side.get(other) !== side.get(word)) {   //@ meet
            return steps;                      //@ meet
          }
        }
      }
    }
    here = ring;
  }
  return -1;                                   //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static String gapAt(String word, int i) {
    return word.substring(0, i) + "_" + word.substring(i + 1);
  }

  static int fewestChanges(String first, String last, String[] words) {
    if (first.equals(last)) return 0;          //@ same
    if (!Arrays.asList(words).contains(last)) return -1;   //@ missing

    Map<String, List<String>> fits = new HashMap<>();   //@ fill
    for (String word : words) {                //@ fill
      for (int i = 0; i < word.length(); i++) {
        fits.computeIfAbsent(gapAt(word, i), k -> new ArrayList<>()).add(word);   //@ fill
      }
    }

    Map<String, Integer> side = new HashMap<>(Map.of(first, 1, last, 2));
    List<String> here = List.of(first), there = List.of(last);
    int steps = 0;
    while (!here.isEmpty() && !there.isEmpty()) {
      if (here.size() > there.size()) {        //@ smaller
        List<String> t = here; here = there; there = t;   //@ swap
      }
      steps++;
      List<String> ring = new ArrayList<>();
      for (String word : here) {
        for (int i = 0; i < word.length(); i++) {
          for (String other : fits.getOrDefault(gapAt(word, i), List.of())) {
            if (!side.containsKey(other)) {    //@ grow
              side.put(other, side.get(word)); //@ grow
              ring.add(other);
            } else if (!side.get(other).equals(side.get(word))) {   //@ meet
              return steps;                    //@ meet
            }
          }
        }
      }
      here = ring;
    }
    return -1;                                 //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

string gapAt(string word, int i) {
  word[i] = '_';
  return word;
}

int fewestChanges(string first, string last, const vector<string>& words) {
  if (first == last) return 0;                 //@ same
  if (find(words.begin(), words.end(), last) == words.end()) return -1;   //@ missing

  int k = first.size();
  unordered_map<string, vector<string>> fits;  //@ fill
  for (const string& word : words) {           //@ fill
    for (int i = 0; i < k; i++) fits[gapAt(word, i)].push_back(word);   //@ fill
  }

  unordered_map<string, int> side{{first, 1}, {last, 2}};
  vector<string> here{first}, there{last};
  int steps = 0;
  while (!here.empty() && !there.empty()) {
    if (here.size() > there.size()) swap(here, there);   //@ smaller swap
    steps++;
    int mine = side[here[0]];
    vector<string> ring;
    for (const string& word : here) {
      for (int i = 0; i < k; i++) {
        for (const string& other : fits[gapAt(word, i)]) {
          int& mark = side[other];
          if (mark == 0) {                     //@ grow
            mark = mine;                       //@ grow
            ring.push_back(other);
          } else if (mark != mine) {           //@ meet
            return steps;                      //@ meet
          }
        }
      }
    }
    here = ring;
  }
  return -1;                                   //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the letters that are different',
      js: `
function fewestChanges(first, last, words) {
  if (first === last) return 0;
  if (!words.includes(last)) return -1;
  return [...first].filter((c, i) => c !== last[i]).length;
}
`,
    },
    {
      name: 'Counts the words of the chain instead of the changes',
      js: `
function fewestChanges(first, last, words) {
  const count = new Map([[first, 1]]), line = [first];
  for (const word of line) {
    if (word === last) return count.get(word);
    for (const w of words) if (!count.has(w) && [...w].filter((c, i) => c !== word[i]).length === 1) { count.set(w, count.get(word) + 1); line.push(w); }
  }
  return -1;
}
`,
    },
    {
      name: 'Follows one chain to its end and takes the first that arrives',
      js: `
function fewestChanges(first, last, words) {
  const seen = new Set([first]);
  const go = (word, so) => {
    if (word === last) return so;
    for (const w of words) {
      if (seen.has(w) || [...w].filter((c, i) => c !== word[i]).length !== 1) continue;
      seen.add(w);
      const found = go(w, so + 1);
      if (found >= 0) return found;
    }
    return -1;
  };
  return go(first, 0);
}
`,
    },
    {
      name: 'Does not ask whether the last word is in the list',
      js: `
function fewestChanges(first, last, words) {
  const all = [...words, last], count = new Map([[first, 0]]), line = [first];
  for (const word of line) {
    if (word === last) return count.get(word);
    for (const w of all) if (!count.has(w) && [...w].filter((c, i) => c !== word[i]).length === 1) { count.set(w, count.get(word) + 1); line.push(w); }
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the letters that differ', text: 'That number is only the least it could be. The words between have to be in the list, and often a letter must change to something else first and change once more later.', wrong: 'Counts the letters that are different', shows: { first: 'aa', last: 'bb', words: ['ca', 'cb', 'bb'] } },
    { title: 'Going deep instead of outward', text: 'A search that follows one chain to its end finds some way, not the shortest. All words with one change have to come before any word with two.', wrong: 'Follows one chain to its end and takes the first that arrives', shows: { first: 'a', last: 'c', words: ['b', 'c'] } },
    { title: 'Being off by one', text: 'A chain of 5 words has 4 changes. Start the count at the first word with 0, and it comes out right, also when both words are the same.', wrong: 'Counts the words of the chain instead of the changes', shows: { first: 'on', last: 'in', words: ['in'] } },
    { title: 'Forgetting that the last word must be listed', text: 'If you add the last word to the search by hand, you may step onto a word the sign is not allowed to show.', wrong: 'Does not ask whether the last word is in the list', shows: { first: 'at', last: 'it', words: ['as'] } },
    { title: 'Stopping too late or too early with two searches', text: 'Finish the test for each neighbour while a ring is being made, and always extend a whole ring. If single words are taken in turn from both sides, the first meeting need not be on a shortest chain.' },
  ],
  questions: [
    { q: 'Who invented this puzzle?', a: 'Lewis Carroll, the author of Alice in Wonderland. He called it Doublets and published it in 1879. The task was to join two words that belong together, such as head and tail.' },
    { q: 'Why is a chain of words a graph problem?', a: 'Because only two things count: which words there are and which can follow each other. Words are points, single changes are links, and the shortest chain is the way with the fewest links.' },
    { q: 'Can I try all 26 letters at each place instead?', a: 'Yes. For a word of k letters that gives 25 · k candidates, and each is looked up in a set of the listed words. It needs less memory than the drawers and is about as fast, as long as the alphabet is small.' },
    { q: 'How much faster is the search from both ends?', a: 'With 10 new neighbours per word and a chain of 6 changes, one search looks at about a million words, two with 3 changes each at about 2,000. In a short list the rings soon hold all words, and then there is little to gain.' },
    { q: 'How do I get the chain itself?', a: 'Write down for each word from which one it was found. From the last word go back over these notes. With two searches, do this from the meeting point in both directions.' },
  ],
  related: ['fewest-links-between-two-points', 'walk-a-graph-in-rings', 'is-there-a-way-between-two-points'],
}
