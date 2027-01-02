const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (letters) => [...letters].join(', ')
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k }
// What has to be done between two words: [plates off, plates on, photo]
const between = (board, word) => { const k = shared(board, word); return ['<'.repeat(board.length - k), word.slice(k), '*'] }
const write = (order) => order.map((word, i) => between(order[i - 1] ?? '', word).join('')).join('')
// The moves as a table with one line for each photo
const table = (order, now) => ({ top: ['off', 'on', 'photo'], left: order, rows: order.map((word, i) => between(order[i - 1] ?? '', word)), tone: now === undefined ? {} : { now: [[now, 0], [now, 1], [now, 2]] } })

export default {
  rank: 13013,
  title: 'Show all words on a board, fewest moves',
  known: ['trie', 'depth-first walk'],
  also: ['type and erase words with the fewest keys', 'printing words with a stack of letters', 'trie with the longest branch last'],
  level: 'hard',
  sections: ['strings', 'greedy'],
  parts: { 'search-trees': 'tries' },
  tags: ['trie', 'greedy', 'depth-first search', 'sorting', 'stack'],
  topics: ['tries'],
  about: 'A café photographs every dish on a board made of letter plates. Hang and take off as few plates as possible.',

  task: [
    'A café wants a photo of each dish on its menu. The words are made of plates that slide into a rail, and the rail is open only on the right. So you can hang a plate at the end of the word, take the last plate off, or take a photo. Each of these is one move. The rail is empty at the beginning.',
    'Given the list `words`, photograph each of them in any order with the fewest moves. If a word stands in the list twice, one photo of it is enough. At the end plates may stay in the rail. Return the moves as a text: a letter hangs its plate at the end, `<` takes the last plate off, and `*` takes a photo. If several texts are equally short, return any of them.',
  ],
  call: {
    name: 'photographAll',
    takes: { words: { type: 'string[]', label: 'Dishes', letters: 'a-z', least: 1, upTo: 20000, most: 6 } },
    gives: 'string',
    valid({ words }) {
      if (words.some((word) => !word.length)) return 'A word needs at least one letter.'
      return words.reduce((sum, word) => sum + word.length, 0) > 400000 ? 'All words together may have at most 400,000 letters.' : undefined
    },
  },
  same(got, want, { words }) {
    if (typeof got !== 'string' || got.length !== want.length) return false
    const open = new Set(words), board = []
    for (const move of got) {
      if (move === '<') { if (!board.length) return false; board.pop() }
      else if (move !== '*') board.push(move)
      else if (!open.delete(board.join(''))) return false
    }
    return open.size === 0
  },
  examples: [
    { in: { words: ['lime', 'mint', 'lilac', 'li'] }, out: 'mint*<<<<li*me*<<lac*', why: 'That is 21 moves. In the order of the alphabet it would be 22, because then only the 4 plates of mint stay in the rail at the end, and not the 5 of lilac.' },
    { in: { words: ['bun', 'bun', 'bu'] }, out: 'bu*n*', why: 'bu is photographed on the way to bun. bun is there twice and needs only one photo.' },
    { in: { words: ['rye', 'egg'] }, out: 'rye*<<<egg*', why: 'These are 11 moves. Beginning with egg takes as many, so that is right too.' },
  ],
  limits: [
    { is: '1 to 20,000 words', so: 'There are far too many orders to try them out.' },
    { is: '400,000 letters in all words together at most', so: 'Work for each letter is fine, and the answer has fewer than 820,001 letters.', met: ({ words }) => words.length > 800 && words.join('').length > 390000 },
    { is: 'A single word can have 100,000 letters', so: 'A tree of letters is then just as deep. Walk it without recursion.', met: ({ words }) => words.some((word) => word.length === 100000) },
  ],
  hints: [
    'Two words that begin in the same way can share plates. How often does the plate for one shared beginning have to be hung up at least?',
    'Put all words into a tree in which equal beginnings share their nodes. A walk around the whole tree hangs every plate once and takes it off once.',
    'Only the way back from the very last word can be saved. Which word should be the last one, and what does that mean at each fork on the way to it?',
  ],
  asks: {
    views: { moves: { type: 'grid', label: 'moves, one line for each photo', look: 'table' }, rail: { type: 'row', label: 'plates in the rail', index: false } },
    *steps() {
      yield { say: 'The rail is open on the right only. Hang m, i, n and t, then take a photo: 5 moves.', moves: table(['mint'], 0), rail: { cells: 'mint', tone: { now: range(0, 4) } } }
      yield { say: 'lime begins with another letter. All four plates have to come off before it can be hung up.', moves: table(['mint', 'lime'], 1), rail: { cells: 'lime', tone: { now: range(0, 4) } } }
      yield { say: 'The photo of li was missed on the way. Going back for it costs two plates and is worse than stopping there before.', moves: table(['mint', 'lime', 'li'], 2), rail: { cells: 'li', tone: { bad: [0, 1] } } }
      yield { say: 'Better: stop at li for a photo and then go on. lilac keeps the first two plates of lime.', moves: table(['mint', 'li', 'lime', 'lilac'], 3), rail: { cells: 'lilac', tone: { pair: [0, 1], now: [2, 3, 4] } } }
      yield { say: 'The plates of lilac may stay. That makes 21 moves, and nobody can do it with fewer.', moves: table(['mint', 'li', 'lime', 'lilac']), rail: { cells: 'lilac', tone: { good: range(0, 5) } } }
    },
  },
  hidden: [
    { name: 'A single letter', in: { words: ['z'] }, breaks: 'Clearing the rail at the end. The plate may stay, so two moves are enough.' },
    { name: 'The longest comes first', in: { words: ['apricot', 'fig'] }, breaks: 'Following the alphabet. Then the 7 plates of apricot come off again, and only the 3 of fig stay.', catches: ['Goes by the alphabet'] },
    { name: 'Words inside of words', in: { words: ['north', 'no', 'nor'] }, breaks: 'Taking photos only where a way ends. no and nor end in the middle of the way to north.', catches: ['Takes photos only at the end of a way'] },
    { name: 'The same word again', in: { words: ['ox', 'yak', 'ox', 'ox'] }, breaks: 'Taking three photos of ox. One is enough, each more is a wasted move.', catches: ['Photographs equal words again'] },
    { name: 'Long words that part late', in: { words: ['salad', 'sat', 'bee'] }, breaks: 'Choosing the last branch only at the first letter. Within s the word salad has to wait for sat as well.', catches: ['Chooses the last way only at the first letter', 'Goes by the alphabet'] },
    { name: 'A relative in between', in: { words: ['pepper', 'pea', 'rye'] }, breaks: 'Only moving pepper to the end. After pea comes rye then, and the p and e of pepper are hung up a second time.', catches: ['Moves only the longest word to the end'] },
    { name: 'Only the last letter differs', in: { words: ['card', 'cart', 'care'] }, breaks: 'Emptying the rail after every photo. Three plates can stay the whole time.', catches: ['Clears the rail for each word'] },
    { name: 'Short ones of two families', in: { words: ['fa', 'so', 'fast', 'sofa'] }, breaks: 'Going from the shortest to the longest. So fa and so are both left and built up again.', catches: ['Goes from short to long'] },
    { name: 'Two words of the same length', in: { words: ['tea', 'pie', 'te'] }, breaks: 'Going from the shortest word to the longest. Then te is taken down for pie and hung up again for tea.', catches: ['Goes from short to long'] },
    { name: 'The longest way forks twice', in: { words: ['bbaab', 'bbb', 'bc', 'bbaac', 'a'] }, breaks: 'Keeping the alphabet somewhere on the way to the longest word. At each fork its branch has to be the last one.', catches: ['Goes by the alphabet', 'Chooses the last way only at the first letter'] },
    { name: 'Largest size, by chance', size: 20000, make: 'random', breaks: 'Trying out orders. 20,000 words have more orders than any computer can count.', catches: ['every-order', 'Goes by the alphabet'] },
    { name: 'Each word one letter longer', size: 890, make: (r, n) => ({ words: r.shuffle(range(1, n + 1).map((k) => 'a'.repeat(k))) }), want: ({ words }) => 'a*'.repeat(words.length), breaks: 'Taking photos only at the end of a way. Here 889 of 890 words end in the middle of it.', catches: ['every-order', 'Takes photos only at the end of a way'] },
    { name: 'Words of 100,000 letters', size: 100000, make: (r, n) => ({ words: ['b'.repeat(n), ...'cdefghijklmn', `${'a'.repeat(n - 1)}c`, `${'b'.repeat(n - 1)}a`] }), breaks: 'Walking through the tree by recursion. It would be 100,000 calls deep.', catches: ['every-order', 'Goes by the alphabet'] },
    { name: 'Largest size, one family', size: 20000, make: (r, n) => ({ words: range(0, n).map((i) => `${'soup'.repeat(3)}${String.fromCharCode(97 + Math.floor(i / 676) % 26, 97 + Math.floor(i / 26) % 26, 97 + i % 26)}${'z'.repeat(i === 30 ? 5 : 0)}`) }), breaks: 'Emptying the rail after every photo. All words share their first twelve plates.', catches: ['every-order', 'Clears the rail for each word'] },
  ],
  random(r, n) {
    if (n !== undefined) return { words: r.list(n, () => r.word(r.int(1, 38), 'abcdefgh')) }
    const few = r.pick(['ab', 'abc'])
    return { words: r.list(r.int(1, 5), () => r.word(r.int(1, 5), few)) }
  },
  worst: (n) => ({ words: range(0, n).map((i) => `${'a'.repeat(i % 15)}${String.fromCharCode(97 + Math.floor(i / 676) % 26, 97 + Math.floor(i / 26) % 26, 97 + i % 26)}`) }),

  approaches: [
    {
      id: 'every-order',
      name: 'Try every order of the words',
      time: 'O(n · n!)', space: 'O(n)', growth: false,
      cost: 'For the first place there are n words, for the second n − 1, and so on. 10 words have 3.6 million orders, 20 words already more than 2 billion billion.',
      idea: [
        'Once the order is fixed, nothing is left to decide. Between two words take off the plates that do not fit and hang up what is missing. What both words begin with stays.',
        'So count the moves for every order and keep the best one. Only then write the moves down.',
      ],
      right: 'Each way to photograph all words has some order of first photos. Between two photos it cannot do with fewer moves than taking off what differs and hanging up the rest. So the best of all orders is at least as good as any other way.',
      use: 'For a handful of words, or to check a quicker way on small lists.',
      views: { costs: { type: 'grid', label: 'moves from word to word, with the photo', look: 'table' }, order: { type: 'row', label: 'best order so far', index: false } },
      *steps({ words: given }) {
        const words = [...new Set(given)], order = []
        let best = Infinity, bestOrder = []
        const cost = (a, b) => between(a, b).join('').length
        const draw = (at, say, tone = {}) => ({ at, say, vars: Number.isFinite(best) ? { best } : {}, costs: { top: words, left: ['empty', ...words], rows: ['', ...words].map((a) => words.map((b) => (a === b ? '' : cost(a, b)))), tone }, order: { cells: bestOrder } })
        const cellsOf = (way) => way.map((word, i) => [i ? words.indexOf(way[i - 1]) + 1 : 0, words.indexOf(word)])
        yield draw('begin', `${count(words.length, 'different word')}. The table says how many moves it takes from one word to the next, each with its photo.`)
        function* go(board, moves) {
          if (order.length === words.length) {
            if (moves < best) {
              best = moves; bestOrder = [...order]
              yield draw('best', `${order.join(', ')}: ${moves} moves. ${words.length === 1 ? 'There is no other order.' : 'That is the best order so far.'}`, { good: cellsOf(order) })
            }
            return
          }
          for (const word of words) {
            if (order.includes(word)) continue
            order.push(word)
            yield* go(word, moves + cost(board, word))
            order.pop()
            if (!order.length && words.length > 1) yield draw('go', `All orders that begin with ${word} are counted. The best number is ${best}.`, { good: cellsOf(bestOrder), pair: bestOrder[0] === word ? [] : [[0, words.indexOf(word)]] })
          }
        }
        yield* go('', 0)
        yield draw('write', `Write down the moves for ${bestOrder.join(', ')}. They are ${best}.`, { good: cellsOf(bestOrder) })
        return write(bestOrder)
      },
      code: {
        python: `
def photograph_all(words):
    words = list(dict.fromkeys(words))           #@ begin
    best, best_order, order = float("inf"), [], []   #@ begin

    def go(board, moves):
        nonlocal best, best_order
        if len(order) == len(words):
            if moves < best:
                best, best_order = moves, order[:]   #@ best
            return
        for word in words:
            if word not in order:
                off_and_on = len(board) + len(word) - 2 * shared(board, word)   #@ go
                order.append(word)               #@ go
                go(word, moves + off_and_on + 1)   #@ go
                order.pop()                      #@ go

    go("", 0)
    return write(best_order)                     #@ write


def shared(a, b):
    k = 0
    while k < len(a) and k < len(b) and a[k] == b[k]:
        k += 1
    return k


def write(order):
    moves, board = [], ""
    for word in order:
        keep = shared(board, word)
        moves.append("<" * (len(board) - keep) + word[keep:] + "*")
        board = word
    return "".join(moves)
`,
        js: `
function photographAll(words) {
  words = [...new Set(words)];                   //@ begin
  let best = Infinity, bestOrder = [];           //@ begin
  const order = [], used = words.map(() => false);   //@ begin

  function go(board, moves) {
    if (order.length === words.length) {
      if (moves < best) {
        best = moves;                            //@ best
        bestOrder = [...order];                  //@ best
      }
      return;
    }
    for (let i = 0; i < words.length; i++) {
      if (used[i]) continue;
      const word = words[i];                     //@ go
      const offAndOn = board.length + word.length - 2 * shared(board, word);   //@ go
      used[i] = true;                            //@ go
      order.push(word);                          //@ go
      go(word, moves + offAndOn + 1);            //@ go
      order.pop();                               //@ go
      used[i] = false;                           //@ go
    }
  }

  go('', 0);
  return write(bestOrder);                       //@ write
}

function shared(a, b) {
  let k = 0;
  while (k < a.length && k < b.length && a[k] === b[k]) k++;
  return k;
}

function write(order) {
  const moves = [];
  let board = '';
  for (const word of order) {
    const keep = shared(board, word);
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');
    board = word;
  }
  return moves.join('');
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> words, order, bestOrder;
  static boolean[] used;
  static int best;

  static String photographAll(String[] given) {
    words = new ArrayList<>(new LinkedHashSet<>(List.of(given)));   //@ begin
    order = new ArrayList<>();                   //@ begin
    bestOrder = new ArrayList<>();               //@ begin
    used = new boolean[words.size()];            //@ begin
    best = Integer.MAX_VALUE;                    //@ begin
    go("", 0);
    return write(bestOrder);                     //@ write
  }

  static void go(String board, int moves) {
    if (order.size() == words.size()) {
      if (moves < best) {
        best = moves;                            //@ best
        bestOrder = new ArrayList<>(order);      //@ best
      }
      return;
    }
    for (int i = 0; i < words.size(); i++) {
      if (used[i]) continue;
      String word = words.get(i);                //@ go
      int offAndOn = board.length() + word.length() - 2 * shared(board, word);   //@ go
      used[i] = true;                            //@ go
      order.add(word);                           //@ go
      go(word, moves + offAndOn + 1);            //@ go
      order.remove(order.size() - 1);            //@ go
      used[i] = false;                           //@ go
    }
  }

  static int shared(String a, String b) {
    int k = 0;
    while (k < a.length() && k < b.length() && a.charAt(k) == b.charAt(k)) k++;
    return k;
  }

  static String write(List<String> order) {
    StringBuilder moves = new StringBuilder();
    String board = "";
    for (String word : order) {
      int keep = shared(board, word);
      moves.append("<".repeat(board.length() - keep));
      moves.append(word.substring(keep)).append('*');
      board = word;
    }
    return moves.toString();
  }
}
`,
        cpp: `
#include <climits>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

int shared(const string& a, const string& b) {
  size_t k = 0;
  while (k < a.size() && k < b.size() && a[k] == b[k]) k++;
  return k;
}

string write(const vector<string>& order) {
  string moves, board;
  for (const string& word : order) {
    int keep = shared(board, word);
    moves += string(board.size() - keep, '<') + word.substr(keep) + '*';
    board = word;
  }
  return moves;
}

struct Orders {
  vector<string> words, order, bestOrder;
  vector<bool> used;
  int best = INT_MAX;

  void go(const string& board, int moves) {
    if (order.size() == words.size()) {
      if (moves < best) {
        best = moves;                            //@ best
        bestOrder = order;                       //@ best
      }
      return;
    }
    for (size_t i = 0; i < words.size(); i++) {
      if (used[i]) continue;
      const string& word = words[i];             //@ go
      int offAndOn = board.size() + word.size() - 2 * shared(board, word);   //@ go
      used[i] = true;                            //@ go
      order.push_back(word);                     //@ go
      go(word, moves + offAndOn + 1);            //@ go
      order.pop_back();                          //@ go
      used[i] = false;                           //@ go
    }
  }
};

string photographAll(const vector<string>& given) {
  Orders all;                                    //@ begin
  unordered_set<string> seen;                    //@ begin
  for (const string& word : given) {
    if (seen.insert(word).second) all.words.push_back(word);   //@ begin
  }
  all.used.resize(all.words.size());             //@ begin
  all.go("", 0);
  return write(all.bestOrder);                   //@ write
}
`,
      },
    },
    {
      id: 'sort-by-parting',
      name: 'Sort by how long a word stays with the longest',
      time: 'O(s log n)', space: 'O(s)', growth: false,
      cost: 'With s letters in all words together, each of the log₂ n rounds of sorting compares at most s letters. Writing down the moves looks at each letter about twice.',
      idea: [
        'The plates of the last word stay in the rail, so the longest word should be the last one. All others have to come before it, in an order that never tears down what is still needed.',
        'Look how many first letters each word shares with the longest one. Words that share few leave its way early, and they come first. Words that share many come late. Within the same number the alphabet decides, so that equal beginnings stand side by side.',
        'Then go through this order. Between two words only the plates that differ come off.',
      ],
      right: 'While the words with k shared letters are on, the first k plates of the longest word stay in the rail, and later words need them too. So a plate of its way never comes off. Within one such group the alphabet keeps all words with the same beginning together, so every other beginning is hung up once as well. That is the least possible, and the longest word is the last.',
      use: 'When the words fit into memory but a node for every letter does not. It is also the shortest to write.',
      views: { order: { type: 'grid', label: 'letters shared with the longest word', look: 'table' }, moves: { type: 'grid', label: 'moves, one line for each photo', look: 'table' } },
      *steps({ words: given }) {
        const words = [...new Set(given)], longest = given.reduce((a, b) => (b.length > a.length ? b : a)), share = words.map((w) => shared(w, longest))
        const rows = (all, now) => ({ top: ['shared'], left: all, rows: all.map((w) => [shared(w, longest)]), tone: now === undefined ? {} : { now: [[now, 0]] } })
        yield { at: 'longest', say: `${longest} is ${given.some((w) => w.length === longest.length && w !== longest) ? 'one of the longest words' : words.length > 1 ? 'the longest word' : 'the only word'}. It comes last, so its ${count(longest.length, 'plate')} can stay.`, vars: { longest }, order: rows([]), moves: table([]) }
        for (const [i, word] of words.entries()) {
          if (word === longest) continue
          yield { at: 'sort', say: `${word} ${share[i] ? `goes along with ${longest} for ${list(word.slice(0, share[i]))}${share[i] === word.length ? ' and ends there' : ''}. That makes ${share[i]}.` : `has another first letter than ${longest}, so it shares 0.`}`, vars: { longest }, order: rows(words.slice(0, i + 1), i), moves: table([]) }
        }
        const order = [...words].sort((a, b) => shared(a, longest) - shared(b, longest) || (a < b ? -1 : 1))
        if (words.length > 1) yield { at: 'sort', say: `Sort by this number, and where it is equal by the alphabet: ${order.join(', ')}.`, vars: { longest }, order: rows(order), moves: table([]) }
        for (const [i, word] of order.entries()) {
          const keep = shared(order[i - 1] ?? '', word), off = (order[i - 1] ?? '').length - keep
          yield { at: 'write', say: `${word}: ${off ? `take ${count(off, 'plate')} off, ` : ''}${keep ? `keep ${list(word.slice(0, keep))}, ` : ''}hang up ${list(word.slice(keep))} and take the photo.`, vars: { longest }, order: rows(order, i), moves: table(order.slice(0, i + 1), i) }
        }
        const answer = write(order)
        yield { at: 'done', say: `All photos are taken, with ${answer.length} moves.`, vars: { longest }, order: rows(order), moves: table(order) }
        return answer
      },
      code: {
        python: `
def photograph_all(words):
    longest = max(words, key=len)                #@ longest
    order = sorted(set(words), key=lambda word: (shared(word, longest), word))   #@ sort
    moves, board = [], ""
    for word in order:
        keep = shared(board, word)               #@ write
        moves.append("<" * (len(board) - keep) + word[keep:] + "*")   #@ write
        board = word                             #@ write
    return "".join(moves)                        #@ done


def shared(a, b):
    k = 0
    while k < len(a) and k < len(b) and a[k] == b[k]:
        k += 1
    return k
`,
        js: `
function photographAll(words) {
  let longest = '';
  for (const word of words) if (word.length > longest.length) longest = word;   //@ longest
  const order = [...new Set(words)].sort((a, b) =>   //@ sort
    shared(a, longest) - shared(b, longest) || (a < b ? -1 : 1));   //@ sort
  const moves = [];
  let board = '';
  for (const word of order) {
    const keep = shared(board, word);            //@ write
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');   //@ write
    board = word;                                //@ write
  }
  return moves.join('');                         //@ done
}

function shared(a, b) {
  let k = 0;
  while (k < a.length && k < b.length && a[k] === b[k]) k++;
  return k;
}
`,
        java: `
import java.util.*;

class Solution {
  static String photographAll(String[] words) {
    String longest = "";
    for (String word : words) if (word.length() > longest.length()) longest = word;   //@ longest
    String last = longest;
    List<String> order = new ArrayList<>(new HashSet<>(Arrays.asList(words)));
    order.sort((a, b) -> {                       //@ sort
      int early = shared(a, last), late = shared(b, last);   //@ sort
      return early != late ? early - late : a.compareTo(b);   //@ sort
    });
    StringBuilder moves = new StringBuilder();
    String board = "";
    for (String word : order) {
      int keep = shared(board, word);            //@ write
      moves.append("<".repeat(board.length() - keep));   //@ write
      moves.append(word.substring(keep)).append('*');   //@ write
      board = word;                              //@ write
    }
    return moves.toString();                     //@ done
  }

  static int shared(String a, String b) {
    int k = 0;
    while (k < a.length() && k < b.length() && a.charAt(k) == b.charAt(k)) k++;
    return k;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int shared(const string& a, const string& b) {
  size_t k = 0;
  while (k < a.size() && k < b.size() && a[k] == b[k]) k++;
  return k;
}

string photographAll(vector<string> order) {
  string longest;
  for (const string& word : order) if (word.size() > longest.size()) longest = word;   //@ longest
  sort(order.begin(), order.end(), [&](const string& a, const string& b) {   //@ sort
    int early = shared(a, longest), late = shared(b, longest);   //@ sort
    return early != late ? early < late : a < b;   //@ sort
  });
  order.erase(unique(order.begin(), order.end()), order.end());
  string moves, board;
  for (const string& word : order) {
    int keep = shared(board, word);              //@ write
    moves += string(board.size() - keep, '<') + word.substr(keep) + '*';   //@ write
    board = word;                                //@ write
  }
  return moves;                                  //@ done
}
`,
      },
    },
    {
      id: 'longest-way-last',
      name: 'Walk around a tree of letters, longest way last',
      time: 'O(s)', space: 'O(s)', growth: false,
      cost: 'With s letters in all words together the tree has at most s nodes besides the root. Each is entered once and left at most once, and nothing has to be sorted.',
      idea: [
        'Put all words into a tree of letters. Words with the same beginning go the same way until they part, so each node stands for one beginning, and for one plate.',
        'A walk around the tree is exactly what you do at the rail: a step down hangs a plate, a step up takes it off. Where a word ends, take a photo.',
        'The way back from the last word can be left out. So mark the way to the longest word, and at every fork leave the marked branch for the end.',
      ],
      right: 'The rail has to show each beginning of each word at least once, so every node costs one plate going up. All of them come off again, except those that hang at the end, and these are never worth more than the longest word. So two moves for each node, minus the length of the longest word, plus the photos, is the least possible. This walk needs exactly that.',
      use: 'When words come and go, or when there are many of them: the tree is built letter by letter and can be used again.',
      views: { tree: { type: 'tree', label: 'tree of letters, * where a word ends' }, moves: { type: 'grid', label: 'moves, one line for each photo', look: 'table' } },
      *steps({ words }) {
        const cells = [''], kids = [[]], ends = [false], keep = [false], up = [0]
        const draw = (at, say, tone = {}, rows = table([])) => ({ at, say, tree: { cells, kids: kids.map((k) => [...k, null, null, null]), notes: Object.fromEntries(ends.flatMap((end, i) => (end ? [[i, '*']] : []))), tone }, moves: rows })
        const wayTo = (word) => { const way = [0]; for (const c of word) way.push(kids[way.at(-1)].find((k) => cells[k] === c)); return way }
        let longest = ''
        for (const word of words) {
          let node = 0, old = 0
          for (const c of word) {
            let child = kids[node].find((k) => cells[k] === c)
            if (child === undefined) { child = cells.length; cells.push(c); kids.push([]); ends.push(false); keep.push(false); up[child] = node; kids[node].push(child) } else old++
            node = child
          }
          const again = ends[node], fresh = word.length - old
          ends[node] = true
          if (word.length > longest.length) longest = word
          yield draw(['way', ...(fresh ? ['new'] : []), 'end'], again ? `${word} is there already. Nothing is added.` : `${word}: ${old ? `${list(word.slice(0, old))} ${old === 1 ? 'is' : 'are'} there already${fresh ? ', ' : '. Only the star is new'}` : ''}${fresh ? `${count(fresh, 'new node')} for ${list(word.slice(old))}` : ''}.`, { now: wayTo(word).slice(1) })
        }
        const marked = wayTo(longest).slice(1)
        for (const i of marked) keep[i] = true
        yield draw('keep', `Mark the way to the longest word, ${longest}. At each fork it has to wait until all others are done.`, { good: marked })
        const pile = [0], moves = [], order = [], done = [], textOf = (i) => (i ? textOf(up[i]) + cells[i] : '')
        let lit = new Set(), fresh = []
        while (pile.length) {
          const node = pile.pop()
          if (node < 0) { moves.push('<'); lit.add('back'); continue }
          if (node) { moves.push(cells[node]); lit.add('hang'); fresh.push(node) }
          if (ends[node]) {
            moves.push('*'); lit.add('photo')
            const word = textOf(node), last = order.at(-1) ?? '', off = last.length - shared(last, word)
            order.push(word)
            yield draw([...lit], `${off ? `${count(off, 'step')} up, then down` : 'Down'} to ${word}${word.length === fresh.length ? '' : ` with ${count(fresh.length, 'new plate')}`}, and a photo. ${word === longest ? 'Its plates stay.' : kids[node].length ? 'The way goes on from here.' : ''}`.trim(), { good: marked.filter((i) => !fresh.includes(i)), gone: done.filter((i) => !wayTo(word).includes(i)), now: [...fresh] }, table(order, order.length - 1))
            done.push(...fresh)
            lit = new Set(); fresh = []
          }
          for (const child of kids[node]) if (keep[child]) pile.push(child)
          for (const child of kids[node]) if (!keep[child]) pile.push(-1, child)
        }
        yield draw('done', `${moves.length} moves: ${cells.length - 1} plates on, ${moves.filter((m) => m === '<').length} off and ${count(order.length, 'photo')}.`, { good: marked }, table(order))
        return moves.join('')
      },
      code: {
        python: `
def photograph_all(words):
    below, letters, ends, keep = [{}], [""], [False], [False]
    longest = ""
    for word in words:
        node = 0
        for c in word:
            if c not in below[node]:
                below[node][c] = len(below)      #@ new
                below.append({})                 #@ new
                letters.append(c)                #@ new
                ends.append(False)               #@ new
                keep.append(False)               #@ new
            node = below[node][c]                #@ way
        ends[node] = True                        #@ end
        if len(word) > len(longest):
            longest = word
    node = 0
    for c in longest:
        node = below[node][c]                    #@ keep
        keep[node] = True                        #@ keep
    moves, pile = [], [0]
    while pile:
        node = pile.pop()
        if node < 0:
            moves.append("<")                    #@ back
            continue
        if node:
            moves.append(letters[node])          #@ hang
        if ends[node]:
            moves.append("*")                    #@ photo
        for child in below[node].values():
            if keep[child]:
                pile.append(child)
        for child in below[node].values():
            if not keep[child]:
                pile += [-1, child]
    return "".join(moves)                        #@ done
`,
        js: `
function photographAll(words) {
  let room = 1, nodes = 1, longest = '';
  for (const word of words) room += word.length;
  const below = new Int32Array(26 * room), letters = [''], ends = [], keep = [];
  for (const word of words) {
    let node = 0;
    for (const c of word) {
      const way = 26 * node + c.charCodeAt(0) - 97;
      if (below[way] === 0) {
        letters[nodes] = c;                      //@ new
        below[way] = nodes++;                    //@ new
      }
      node = below[way];                         //@ way
    }
    ends[node] = true;                           //@ end
    if (word.length > longest.length) longest = word;
  }
  let on = 0;
  for (const c of longest) {
    on = below[26 * on + c.charCodeAt(0) - 97];   //@ keep
    keep[on] = true;                             //@ keep
  }
  const moves = [], pile = [0];
  while (pile.length > 0) {
    const node = pile.pop();
    if (node < 0) {
      moves.push('<');                           //@ back
      continue;
    }
    if (node > 0) moves.push(letters[node]);     //@ hang
    if (ends[node]) moves.push('*');             //@ photo
    for (let way = 26 * node; way < 26 * node + 26; way++) {
      if (below[way] && keep[below[way]]) pile.push(below[way]);
    }
    for (let way = 26 * node; way < 26 * node + 26; way++) {
      if (below[way] && !keep[below[way]]) pile.push(-1, below[way]);
    }
  }
  return moves.join('');                         //@ done
}
`,
        java: `
class Solution {
  static String photographAll(String[] words) {
    int room = 1, nodes = 1;
    String longest = "";
    for (String word : words) room += word.length();
    int[] below = new int[26 * room], pile = new int[2 * room + 26];
    char[] letters = new char[room];
    boolean[] ends = new boolean[room], keep = new boolean[room];
    for (String word : words) {
      int node = 0;
      for (int i = 0; i < word.length(); i++) {
        int way = 26 * node + word.charAt(i) - 'a';
        if (below[way] == 0) {
          letters[nodes] = word.charAt(i);       //@ new
          below[way] = nodes++;                  //@ new
        }
        node = below[way];                       //@ way
      }
      ends[node] = true;                         //@ end
      if (word.length() > longest.length()) longest = word;
    }
    for (int i = 0, node = 0; i < longest.length(); i++) {
      node = below[26 * node + longest.charAt(i) - 'a'];   //@ keep
      keep[node] = true;                         //@ keep
    }
    StringBuilder moves = new StringBuilder();
    int size = 1;
    while (size > 0) {
      int node = pile[--size];
      if (node < 0) {
        moves.append('<');                       //@ back
        continue;
      }
      if (node > 0) moves.append(letters[node]);   //@ hang
      if (ends[node]) moves.append('*');         //@ photo
      for (int way = 26 * node; way < 26 * node + 26; way++) {
        if (below[way] > 0 && keep[below[way]]) pile[size++] = below[way];
      }
      for (int way = 26 * node; way < 26 * node + 26; way++) {
        if (below[way] > 0 && !keep[below[way]]) {
          pile[size++] = -1;
          pile[size++] = below[way];
        }
      }
    }
    return moves.toString();                     //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string photographAll(const vector<string>& words) {
  int room = 1, nodes = 1, on = 0;
  string longest;
  for (const string& word : words) room += word.size();
  vector<int> below(26 * room), pile = {0};
  string letters(room, ' ');
  vector<bool> ends(room), keep(room);
  for (const string& word : words) {
    int node = 0;
    for (char c : word) {
      int way = 26 * node + c - 'a';
      if (below[way] == 0) {
        letters[nodes] = c;                      //@ new
        below[way] = nodes++;                    //@ new
      }
      node = below[way];                         //@ way
    }
    ends[node] = true;                           //@ end
    if (word.size() > longest.size()) longest = word;
  }
  for (char c : longest) {
    on = below[26 * on + c - 'a'];               //@ keep
    keep[on] = true;                             //@ keep
  }
  string moves;
  while (!pile.empty()) {
    int node = pile.back();
    pile.pop_back();
    if (node < 0) {
      moves += '<';                              //@ back
      continue;
    }
    if (node > 0) moves += letters[node];        //@ hang
    if (ends[node]) moves += '*';                //@ photo
    for (int way = 26 * node; way < 26 * node + 26; way++) {
      if (below[way] && keep[below[way]]) pile.push_back(below[way]);
    }
    for (int way = 26 * node; way < 26 * node + 26; way++) {
      if (below[way] && !keep[below[way]]) {
        pile.push_back(-1);
        pile.push_back(below[way]);
      }
    }
  }
  return moves;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes by the alphabet',
      js: `
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
function photographAll(words) {
  const moves = [];
  let board = '';
  for (const word of [...new Set(words)].sort()) {
    const keep = shared(board, word);
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');
    board = word;
  }
  return moves.join('');
}
`,
    },
    {
      name: 'Moves only the longest word to the end',
      js: `
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
function photographAll(words) {
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a)), moves = [];
  let board = '';
  for (const word of [...[...new Set(words)].sort().filter((w) => w !== longest), longest]) {
    const keep = shared(board, word);
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');
    board = word;
  }
  return moves.join('');
}
`,
    },
    {
      name: 'Chooses the last way only at the first letter',
      js: `
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
function photographAll(words) {
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a)), moves = [];
  const all = [...new Set(words)].sort(), last = (w) => w[0] === longest[0];
  let board = '';
  for (const word of [...all.filter((w) => !last(w)), ...all.filter(last)]) {
    const keep = shared(board, word);
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');
    board = word;
  }
  return moves.join('');
}
`,
    },
    {
      name: 'Clears the rail for each word',
      js: `
function photographAll(words) {
  const order = [...new Set(words)].sort((a, b) => a.length - b.length), moves = [];
  let hanging = 0;
  for (const word of order) {
    moves.push('<'.repeat(hanging), word, '*');
    hanging = word.length;
  }
  return moves.join('');
}
`,
    },
    {
      name: 'Goes from short to long',
      js: `
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
function photographAll(words) {
  const moves = [];
  let board = '';
  for (const word of [...new Set(words)].sort((a, b) => a.length - b.length || (a < b ? -1 : 1))) {
    const keep = shared(board, word);
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');
    board = word;
  }
  return moves.join('');
}
`,
    },
    {
      name: 'Takes photos only at the end of a way',
      js: `
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
function photographAll(words) {
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a)), moves = [];
  const all = [...new Set(words)].sort((a, b) => shared(a, longest) - shared(b, longest) || (a < b ? -1 : 1));
  const inside = new Set([...all].sort().filter((w, i, sorted) => i + 1 < sorted.length && sorted[i + 1].startsWith(w)));
  let board = '';
  for (const word of all) {
    if (inside.has(word)) continue;
    const keep = shared(board, word);
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');
    board = word;
  }
  return moves.join('');
}
`,
    },
    {
      name: 'Photographs equal words again',
      js: `
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
function photographAll(words) {
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a)), moves = [];
  let board = '';
  for (const word of [...words].sort((a, b) => shared(a, longest) - shared(b, longest) || (a < b ? -1 : a > b ? 1 : 0))) {
    const keep = shared(board, word);
    moves.push('<'.repeat(board.length - keep), word.slice(keep), '*');
    board = word;
  }
  return moves.join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping wherever the alphabet ends', text: 'Sorted words share their plates as well as possible, but the last one is then a matter of luck. Only the plates of the last word are saved, so the longest word has to be there.', wrong: 'Goes by the alphabet', shows: { words: ['olives', 'rice'] } },
    { title: 'Tearing the longest word out of its family', text: 'If just this one word moves to the end, the plates it shares with its relatives are hung up twice. The whole branch has to move, and inside of it the next branch, down to the word itself.', wrong: 'Moves only the longest word to the end', shows: { words: ['cocoa', 'cod', 'egg'] } },
    { title: 'Deciding only at the root', text: 'Leaving the right first letter for the end is not enough. At the next fork on the way the same question comes again, and there too the longest way has to wait.', wrong: 'Chooses the last way only at the first letter', shows: { words: ['salsa', 'soy'] } },
    { title: 'Looking for words only at leaves', text: 'A word can end in the middle of the way to another one. So each node needs a mark of its own that says whether a word ends there.', wrong: 'Takes photos only at the end of a way', shows: { words: ['pita', 'pi'] } },
  ],
  questions: [
    { q: 'How many moves are needed, without writing them down?', a: 'Twice the number of nodes in the tree of letters, without the root, minus the length of the longest word, plus the number of different words. For the first sample that is 2 · 11 − 5 + 4 = 21.' },
    { q: 'What if several words are the longest?', a: 'Take any of them. Each saves the same number of plates, and the rest of the count does not depend on the order.' },
    { q: 'What changes if the rail has to be empty at the end?', a: 'Then every plate comes off again, and the order of the branches no longer matters. Any walk around the tree is best, for example the order of the alphabet.' },
    { q: 'Why is a greedy choice right here?', a: 'Because the only thing that can be saved is the way back from the last word. Everything else costs the same in every walk around the tree, so a longer last word is always better, and nothing is lost elsewhere.' },
    { q: 'Could plates be saved by leaving the tree?', a: 'No. A row of plates that no word begins with helps no photo, and all plates beyond it have to come off again. Such moves only make the text longer.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'count-words-with-a-given-beginning', 'longest-common-beginning-of-words', 'suggest-words-while-typing'],
}
