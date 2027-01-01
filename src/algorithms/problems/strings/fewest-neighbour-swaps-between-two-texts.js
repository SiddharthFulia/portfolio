const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
const withAn = (c) => `${'aefhilmnorsx'.includes(c) ? 'an' : 'a'} ${c}`
const agree = (rail, word) => [...rail].sort().join('') === [...word].sort().join('')
// Which place of the word each letter on the rail gets: the first l the first place with an l, and so on
const ordersOf = (rail, word) => { const used = {}; return [...rail].map((c) => { used[c] = word.indexOf(c, (used[c] ?? -1) + 1); return used[c] }) }
// The rail above, the word below, and a thread from each letter to its place. `paths` names threads by their lower end
const threads = (rail, word, order, paths = {}, tone = {}) => {
  const n = rail.length, edge = (to) => [order.indexOf(to), n + to]
  return { nodes: [...rail, ...word], pos: [...range(0, n).map((i) => [i, 0]), ...range(0, n).map((i) => [i, 1.9])], edges: order.map((to, i) => [i, n + to]), tone, paths: Object.fromEntries(Object.entries(paths).map(([t, list]) => [t, list.map(edge)])) }
}
const shuffled = (r, n, letters) => { const word = r.word(n, letters); return { rail: r.shuffle([...word]).join(''), word } }

export default {
  rank: 5009,
  title: 'Fewest neighbour swaps between two texts',
  also: ['minimum adjacent swaps to make strings equal', 'adjacent swaps to turn one string into another', 'bubble one word into another'],
  level: 'hard',
  sections: ['sorting', 'range-queries'],
  parts: { strings: 'rearrange-letters', sorting: 'inversions', 'range-queries': 'count-and-rank' },
  tags: ['greedy', 'fenwick tree', 'divide and conquer'],
  topics: ['fenwick-trees', 'divide-conquer'],
  about: 'Wooden letters hang on a rail and only neighbours can change places. How many moves does it take until they spell a word?',

  task: [
    'Wooden letters hang on a rail in a shop window. `rail` is what they spell now, from left to right. They should spell `word`.',
    'No letter can be taken off. In one move, two letters that hang side by side change places. Return the fewest moves until the rail spells the word. If the letters on the rail are not exactly the letters of the word, return -1.',
  ],
  call: {
    name: 'fewestMoves',
    takes: {
      rail: { type: 'string', label: 'Letters on the rail', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 8 },
      word: { type: 'string', label: 'Word they should spell', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 8 },
    },
    gives: 'long',
  },
  examples: [
    { in: { rail: 'gallery', word: 'largely' }, out: 7, why: 'Bring the first l to the front (2 moves), then the a (1), the r (3) and the e (1). By then g, the second l and y hang where they should.' },
    { in: { rail: 'santa', word: 'satan' }, out: 2, why: 'The t passes the n, then the last a passes it too.' },
    { in: { rail: 'tree', word: 'terr' }, out: -1, why: 'The word needs a second r, and there is a second e left over.' },
  ],
  limits: [
    { is: 'rail: 1 to 200,000 letters', so: 'More than 19 billion moves can be needed. They cannot be made one by one, and the number does not fit into 32 bits.' },
    { is: 'word: 1 to 200,000 letters', so: 'It can be longer or shorter than the rail. Then the answer is -1.' },
  ],
  hints: [
    'Two equal letters never have to pass each other. So which l on the rail becomes the first l of the word?',
    'Write the word below the rail and join each letter with its place by a line. What does one move change in this drawing?',
    'Number the letters on the rail by their places in the word. Two lines cross where a larger number stands before a smaller one, and merge sort can count such pairs in groups.',
  ],
  asks: {
    views: { rail: { type: 'row', label: 'rail' }, word: { type: 'row', label: 'word' } },
    *steps({ rail, word }) {
      const first = range(0, rail.length), draw = (say, cells, ids, tone = {}) => ({ say, rail: { cells, ids, tone }, word: { cells: word } })
      yield draw('Seven letters hang on a rail. Below is the word they should spell.', rail, first)
      yield draw('Two letters side by side may change places. That is one move.', 'aglle'.concat('ry'), [1, 0, 2, 3, 4, 5, 6], { now: [0, 1] })
      yield draw('g and r hang far apart. They cannot change places in one move.', rail, first, { bad: [0, 5] })
      yield draw('After 7 moves the rail spells the word. It cannot be done with fewer, so the answer is 7.', 'largely', [2, 1, 5, 0, 4, 3, 6], { good: first })
    },
  },
  hidden: [
    { name: 'A single letter', in: { rail: 'm', word: 'm' }, breaks: 'Looking for a neighbour that is not there. One letter that is right already needs no move.' },
    { name: 'One letter left over', in: { rail: 'boots', word: 'boot' }, breaks: 'Looking only at the letters of the word. All four are found at once, but the s has no place.', catches: ['Does not look whether the letters agree'] },
    { name: 'The same letters, other numbers', in: { rail: 'noon', word: 'nnon' }, breaks: 'Comparing only which letters there are. Both have n and o, but the rail has two n and the word needs three.', catches: ['Looks only at which letters there are', 'Does not look whether the letters agree'] },
    { name: 'Right already, with many equal letters', in: { rail: 'assesses', word: 'assesses' }, breaks: 'Giving the last s on the rail the first place for an s. Equal letters would pass each other for nothing.', catches: ['Pairs equal letters crosswise'] },
    { name: 'Back to front', in: { rail: 'stone', word: 'enots' }, breaks: 'Measuring the ways in the row as it hung at first. That gives 6, but everybody has to pass everybody: 10.', catches: ['Measures the ways in the first row', 'Counts the letters that hang wrong', 'Swaps letters that are no neighbours'] },
    { name: 'Two letters, far apart', in: { rail: 'zooooq', word: 'qooooz' }, breaks: 'Swapping the two ends in one move. Only neighbours may change places, and that makes 9 moves.', catches: ['Swaps letters that are no neighbours', 'Counts the letters that hang wrong', 'Measures the ways in the first row'] },
    { name: 'One letter walks to the front', in: { rail: 'eeeeex', word: 'xeeeee' }, breaks: 'Counting a move for every letter that hangs wrong. Here two letters hang wrong, and the x walks past five.', catches: ['Counts the letters that hang wrong', 'Swaps letters that are no neighbours', 'Pairs equal letters crosswise'] },
    { name: '20,000 letters, by chance', size: 20000, make: 'random', breaks: 'Adding up distances in the row as it hung at first. Each walk pushes others back, so the sum comes out too small.', catches: ['Measures the ways in the first row', 'Pairs equal letters crosswise'] },
    { name: 'Largest size, nothing to do', size: 200000, make: (r, n) => { const text = r.word(n, 'abcdefghijklmnopqrstuvwxyz'); return { rail: text, word: text } }, want: () => 0, breaks: 'Giving equal letters their places from the end. 200,000 letters hang right, and then they would all begin to walk.', catches: ['Pairs equal letters crosswise'] },
    { name: 'Largest size, one letter too many', size: 200000, make: (r, n) => { const rest = r.word(n - 1, 'abcdefghijklmnopqrstuvwxyz'); return { rail: `${rest}k`, word: `${rest}j` } }, want: () => -1, breaks: 'Noticing only at the very end that the last letter does not fit, or not at all.', catches: ['Looks only at which letters there are', 'Does not look whether the letters agree'] },
    { name: 'Largest size, two blocks change places', size: 200000, make: (r, n) => ({ rail: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)), word: 'b'.repeat(n - (n >> 1)) + 'a'.repeat(n >> 1) }), want: ({ rail }) => (rail.length >> 1) * (rail.length - (rail.length >> 1)), breaks: 'Making the moves one by one. Each of 100,000 b passes 100,000 a, which makes 10 billion.', catches: ['walk-the-letters', 'Counts in 32 bits'] },
    { name: 'Largest size, sorted and backwards', size: 200000, make: 'worst', want: ({ rail }) => { const sizes = [...new Set(rail)].map((c) => rail.lastIndexOf(c) - rail.indexOf(c) + 1); return (rail.length ** 2 - sizes.reduce((s, x) => s + x * x, 0)) / 2 }, breaks: 'The most moves there can be, over 19 billion. Any two letters that differ have to pass each other.', catches: ['walk-the-letters', 'Counts in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => { const front = [...r.word(n >> 1, 'abcdefghijklm')], back = [...r.word(n - (n >> 1), 'nopqrstuvwxyz')]; return { rail: [...front, ...back].join(''), word: [...r.shuffle(back), ...r.shuffle(front)].join('') } }, breaks: 'Walking step by step. The front half belongs behind and the back half in front, in any order. That makes over 10 billion moves.', catches: ['walk-the-letters', 'Counts in 32 bits'] },
  ],
  // Mostly the same letters in another order
  random(r, n = r.int(1, 8)) {
    if (n > 8) return shuffled(r, n, 'abcdefghijklmnopqrstuvwxyz')
    if (r.chance(0.12)) return { rail: r.word(n, 'ab'), word: r.word(r.int(1, 8), 'ab') }
    return shuffled(r, n, r.pick(['ab', 'abc', 'abcde', 'abcdefgh']))
  },
  worst(n) {
    const rail = range(0, n).map((i) => String.fromCharCode(97 + Math.floor((i * 26) / n)))
    return { rail: rail.join(''), word: rail.reverse().join('') }
  },

  approaches: [
    {
      id: 'walk-the-letters',
      name: 'Walk the letters to their places',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n letters can walk past nearly all others, and every move is made. For 200,000 letters that can be 19 billion.',
      idea: [
        'Spell the word from left to right. Which letter does the first place need? Take the nearest one on the rail and walk it there, move by move.',
        'Then this place is done and nobody passes it any more. Go on with the second place.',
        'The nearest one is always right. Any other letter of the same kind hangs behind it and would have to pass it on the way.',
      ],
      right: 'The letter that walks passes only letters that belong further right, because all places before it are filled. So no two letters pass each other twice, and each pair does it only if it has to. Equal letters keep their order, since the nearest one always goes first.',
      use: 'For words, not for books. It also gives you the moves themselves, one after the other.',
      views: { letters: { type: 'row', label: 'rail' }, word: { type: 'row', label: 'word' } },
      *steps({ rail, word }) {
        const n = word.length, letters = [...rail], ids = letters.map((_, i) => i), done = (i) => ({ cells: word, tone: { kept: range(0, i), ...(i < n ? { now: [i] } : {}) } })
        if (!agree(rail, word)) {
          yield { at: 'check', say: `Sorted, the rail is “${[...rail].sort().join('')}” and the word is “${[...word].sort().join('')}”. These are not the same letters.`, letters: { cells: letters }, word: { cells: word } }
          yield { at: 'stuck', say: 'However long they are moved, the rail cannot spell this word. Return -1.' }
          return -1
        }
        let moves = 0
        yield { at: 'check', say: 'Rail and word have the same letters, so it can be done.', vars: { moves }, letters: { cells: letters, ids }, word: { cells: word } }
        for (let i = 0; i < n; i++) {
          let at = i
          while (letters[at] !== word[i]) at++
          if (at === i) { yield { at: 'find', say: `The word goes on with ${word[i]}, and there it hangs already.`, vars: { i, moves }, letters: { cells: letters, ids, tone: { kept: range(0, i), good: [i] } }, word: done(i) }; continue }
          yield { at: ['find', 'next'], say: `The word ${i ? 'goes on' : 'begins'} with ${word[i]}. The nearest one hangs ${many(at - i, 'place')} further right.`, vars: { i, moves }, letters: { cells: letters, ids, tone: { kept: range(0, i), now: [at], pair: range(i, at) } }, word: done(i) }
          const way = at - i
          for (; at > i; at--) { [letters[at], letters[at - 1]] = [letters[at - 1], letters[at]]; [ids[at], ids[at - 1]] = [ids[at - 1], ids[at]]; moves++ }
          yield { at: 'walk', say: `It passes ${listed(letters.slice(i + 1, i + 1 + way))}. That ${way === 1 ? 'is 1 move' : `makes ${way} moves`}, ${moves} so far.`, vars: { i, moves }, letters: { cells: letters, ids, tone: { kept: range(0, i), good: [i], pair: range(i + 1, i + 1 + way) } }, word: done(i) }
        }
        yield { at: 'end', say: `The rail spells “${word}” after ${many(moves, 'move')}.`, vars: { moves }, letters: { cells: letters, ids, tone: { good: range(0, n) } }, word: done(n) }
        return moves
      },
      code: {
        python: `
def fewest_moves(rail, word):
    if sorted(rail) != sorted(word):                     #@ check
        return -1                                        #@ stuck
    letters, moves = list(rail), 0
    for i in range(len(word)):
        at = i                                           #@ find
        while letters[at] != word[i]:                    #@ find
            at += 1                                      #@ next
        while at > i:                                    #@ walk
            letters[at], letters[at - 1] = letters[at - 1], letters[at]   #@ walk
            at -= 1                                      #@ walk
            moves += 1                                   #@ walk
    return moves                                         #@ end
`,
        js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) {   //@ check
    return -1;                                           //@ stuck
  }
  const letters = [...rail];
  let moves = 0;
  for (let i = 0; i < word.length; i++) {
    let at = i;                                          //@ find
    while (letters[at] !== word[i]) {                    //@ find
      at++;                                              //@ next
    }
    while (at > i) {                                     //@ walk
      letters[at] = letters[at - 1];                     //@ walk
      letters[at - 1] = word[i];                         //@ walk
      at--;                                              //@ walk
      moves++;                                           //@ walk
    }
  }
  return moves;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestMoves(String rail, String word) {
    char[] letters = rail.toCharArray();
    char[] one = rail.toCharArray(), other = word.toCharArray();
    Arrays.sort(one);                                    //@ check
    Arrays.sort(other);                                  //@ check
    if (!Arrays.equals(one, other)) {                    //@ check
      return -1;                                         //@ stuck
    }
    long moves = 0;
    for (int i = 0; i < letters.length; i++) {
      int at = i;                                        //@ find
      while (letters[at] != word.charAt(i)) {            //@ find
        at++;                                            //@ next
      }
      while (at > i) {                                   //@ walk
        letters[at] = letters[at - 1];                   //@ walk
        letters[at - 1] = word.charAt(i);                //@ walk
        at--;                                            //@ walk
        moves++;                                         //@ walk
      }
    }
    return moves;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
using namespace std;

long long fewestMoves(const string& rail, const string& word) {
  string letters = rail, one = rail, other = word;
  sort(one.begin(), one.end());                          //@ check
  sort(other.begin(), other.end());                      //@ check
  if (one != other) {                                    //@ check
    return -1;                                           //@ stuck
  }
  long long moves = 0;
  for (int i = 0; i < (int)word.size(); i++) {
    int at = i;                                          //@ find
    while (letters[at] != word[i]) {                     //@ find
      at++;                                              //@ next
    }
    while (at > i) {                                     //@ walk
      swap(letters[at], letters[at - 1]);                //@ walk
      at--;                                              //@ walk
      moves++;                                           //@ walk
    }
  }
  return moves;                                          //@ end
}
`,
      },
    },
    {
      id: 'who-still-hangs-in-front',
      name: 'Count who still hangs in front',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each letter a Fenwick tree adds up at most 18 cells to count and changes at most 18 to take the letter off. That is for 200,000 letters.',
      idea: [
        'Nobody has to walk. The first place needs an l: the moves it costs are the letters that hang in front of the nearest l.',
        'Then cross this l out. Its walk pushed others along, but it did not change their order. So for the next letter count those in front of it again, in the old row, without the ones crossed out.',
        'Counting one by one would be slow. A Fenwick tree keeps a 1 for every letter that still hangs and gives the sum in front of any place in a few steps.',
      ],
      right: 'When it is the turn of a letter, every letter crossed out hangs to the left of it in its final place. The others hang in their old order behind those. So the walk passes exactly the letters that stood in front of it at the beginning and are not crossed out yet.',
      use: 'When you want to know for each letter how far it walks, or when letters have to be taken from a long row again and again.',
      views: { rail: { type: 'row', label: 'rail, as it hung at first' }, word: { type: 'row', label: 'word' } },
      *steps({ rail, word }) {
        const n = word.length, show = (i) => ({ cells: word, tone: { kept: range(0, i), ...(i < n ? { now: [i] } : {}) } })
        if (!agree(rail, word)) {
          yield { at: 'check', say: 'Sort the letters of both and compare. They are not the same.', rail: { cells: rail }, word: { cells: word } }
          yield { at: 'stuck', say: 'One letter is missing or left over, so the answer is -1.' }
          return -1
        }
        const order = ordersOf(rail, word), off = []
        let moves = 0
        yield { at: ['check', 'chain', 'tree'], say: 'The letters agree. All of them still hang, so the tree holds a 1 for each.', vars: { moves }, rail: { cells: rail }, word: { cells: word } }
        for (let i = 0; i < n; i++) {
          const place = order.indexOf(i), front = range(0, place).filter((j) => !off.includes(j))
          moves += front.length
          yield { at: ['take', 'count', 'off'], say: `${word[i]}: the next one hangs at index ${place}. ${front.length ? `In front of it ${front.length === 1 ? 'hangs' : 'hang'} ${listed(front.map((j) => rail[j]))}, so ${many(front.length, 'move')}` : 'Nobody is left in front of it, so no move'}. Cross it out.`, vars: { i, place, moves }, rail: { cells: rail, tone: { now: [place], pair: front, gone: [...off] } }, word: show(i) }
          off.push(place)
        }
        yield { at: 'end', say: `All letters are crossed out. Together that makes ${many(moves, 'move')}.`, vars: { moves }, rail: { cells: rail, tone: { gone: off } }, word: { cells: word, tone: { good: range(0, n) } } }
        return moves
      },
      code: {
        python: `
def fewest_moves(rail, word):
    if sorted(rail) != sorted(word):                     #@ check
        return -1                                        #@ stuck
    n, nearest, after = len(rail), {}, [-1] * len(rail)  #@ chain
    for i in range(n - 1, -1, -1):                       #@ chain
        after[i] = nearest.get(rail[i], -1)              #@ chain
        nearest[rail[i]] = i                             #@ chain
    tree = [at & -at for at in range(n + 1)]             #@ tree
    moves = 0
    for letter in word:                                  #@ take
        place = nearest[letter]                          #@ take
        nearest[letter] = after[place]                   #@ take
        at = place                                       #@ count
        while at > 0:                                    #@ count
            moves += tree[at]                            #@ count
            at -= at & -at                               #@ count
        at = place + 1                                   #@ off
        while at <= n:                                   #@ off
            tree[at] -= 1                                #@ off
            at += at & -at                               #@ off
    return moves                                         #@ end
`,
        js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) {   //@ check
    return -1;                                           //@ stuck
  }
  const n = rail.length, nearest = new Map(), after = new Array(n);   //@ chain
  for (let i = n - 1; i >= 0; i--) {                     //@ chain
    after[i] = nearest.get(rail[i]) ?? -1;               //@ chain
    nearest.set(rail[i], i);                             //@ chain
  }
  const tree = Array.from({ length: n + 1 }, (_, at) => at & -at);   //@ tree
  let moves = 0;
  for (const letter of word) {                           //@ take
    const place = nearest.get(letter);                   //@ take
    nearest.set(letter, after[place]);                   //@ take
    for (let at = place; at > 0; at -= at & -at) moves += tree[at];   //@ count
    for (let at = place + 1; at <= n; at += at & -at) tree[at]--;     //@ off
  }
  return moves;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestMoves(String rail, String word) {
    char[] one = rail.toCharArray(), other = word.toCharArray();
    Arrays.sort(one);                                    //@ check
    Arrays.sort(other);                                  //@ check
    if (!Arrays.equals(one, other)) {                    //@ check
      return -1;                                         //@ stuck
    }
    int n = rail.length();                               //@ chain
    int[] nearest = new int[26], after = new int[n];     //@ chain
    Arrays.fill(nearest, -1);                            //@ chain
    for (int i = n - 1; i >= 0; i--) {                   //@ chain
      after[i] = nearest[rail.charAt(i) - 'a'];          //@ chain
      nearest[rail.charAt(i) - 'a'] = i;                 //@ chain
    }
    int[] tree = new int[n + 1];                         //@ tree
    for (int at = 1; at <= n; at++) tree[at] = at & -at; //@ tree
    long moves = 0;
    for (char letter : word.toCharArray()) {             //@ take
      int place = nearest[letter - 'a'];                 //@ take
      nearest[letter - 'a'] = after[place];              //@ take
      for (int at = place; at > 0; at -= at & -at) moves += tree[at];   //@ count
      for (int at = place + 1; at <= n; at += at & -at) tree[at]--;     //@ off
    }
    return moves;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

long long fewestMoves(const string& rail, const string& word) {
  string one = rail, other = word;
  sort(one.begin(), one.end());                          //@ check
  sort(other.begin(), other.end());                      //@ check
  if (one != other) {                                    //@ check
    return -1;                                           //@ stuck
  }
  int n = rail.size();                                   //@ chain
  vector<int> nearest(26, -1), after(n);                 //@ chain
  for (int i = n - 1; i >= 0; i--) {                     //@ chain
    after[i] = nearest[rail[i] - 'a'];                   //@ chain
    nearest[rail[i] - 'a'] = i;                          //@ chain
  }
  vector<int> tree(n + 1);                               //@ tree
  for (int at = 1; at <= n; at++) tree[at] = at & -at;   //@ tree
  long long moves = 0;
  for (char letter : word) {                             //@ take
    int place = nearest[letter - 'a'];                   //@ take
    nearest[letter - 'a'] = after[place];                //@ take
    for (int at = place; at > 0; at -= at & -at) moves += tree[at];   //@ count
    for (int at = place + 1; at <= n; at += at & -at) tree[at]--;     //@ off
  }
  return moves;                                          //@ end
}
`,
      },
    },
    {
      id: 'count-the-crossings',
      name: 'Count where the threads cross',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Numbering the letters takes one walk. Then pieces of 1, 2, 4 … numbers are put together, which is 18 rounds over the list for 200,000 letters.',
      idea: [
        'Stretch a thread from each letter on the rail to its place in the word. The first l goes to the first place for an l, the second to the second, so threads of equal letters never cross.',
        'When two neighbours change places, only their two threads can begin or stop to cross. So each move takes away one crossing at most, and the crossings are the answer.',
        'Write down the places as numbers. Two threads cross when the larger number comes first. Merge sort counts such pairs: when a number from the right piece goes first, it passes all that are still left in the left piece.',
      ],
      right: 'As long as any threads cross, somewhere two neighbours hang in the wrong order, and swapping them takes away exactly one crossing. So the crossings are enough moves, and with fewer it cannot be done. Another way to join equal letters would only add a crossing between them. In the merge every pair is met once, in the round in which its two numbers come into the same piece.',
      use: 'Whenever the goal of each thing in a row is known. It needs nothing but a list, and sorting and counting are one and the same walk.',
      views: { threads: { type: 'graph', label: 'the rail above, the word below' }, order: { type: 'row', label: 'place in the word', index: false } },
      *steps({ rail, word }) {
        const n = rail.length
        if (!agree(rail, word)) {
          const both = { nodes: [...rail, ...word], pos: [...range(0, rail.length).map((i) => [i, 0]), ...range(0, word.length).map((i) => [i, 1.9])], edges: [] }
          yield { at: 'check', say: 'Not every letter finds its like, so the threads cannot be stretched.', threads: both, order: { cells: [] } }
          yield { at: 'stuck', say: 'Some letter is missing or left over. Return -1.' }
          return -1
        }
        const all = ordersOf(rail, word), twice = [...rail].find((c, i) => rail.indexOf(c) < i), same = twice ? range(0, n).filter((i) => rail[i] === twice) : []
        let order = all, moves = 0
        yield { at: ['check', 'chain', 'places'], say: `Each letter on the rail gets the number of its place in the word, counted from 0.${twice ? ` The first ${twice} gets ${all[same[0]]}, the first place with ${withAn(twice)}.` : ''}`, vars: { moves }, threads: threads(rail, word, all, twice ? { now: same.map((i) => all[i]) } : {}), order: { cells: all, ids: all, ...(twice ? { tone: { now: same } } : {}) } }
        if (n > 1) yield { at: [], say: 'Where two threads cross, two letters have to pass each other. Each crossing is one move, so count them.', vars: { moves }, threads: threads(rail, word, all), order: { cells: all, ids: all } }
        for (let width = 1; width < n; width *= 2) for (let left = 0; left + width < n; left += 2 * width) {
          const a = order.slice(left, left + width), b = order.slice(left + width, left + 2 * width), passes = b.map((x) => [x, a.filter((y) => y > x)]).filter(([, over]) => over.length), here = passes.reduce((s, [, over]) => s + over.length, 0)
          moves += here
          order = [...order.slice(0, left), ...[...a, ...b].sort((x, y) => x - y), ...order.slice(left + 2 * width)]
          const how = passes.length > 2 ? passes.map(([x, over]) => `${x} passes ${over.length}`) : passes.map(([x, over]) => `${x} passes ${listed(over)}`)
          yield { at: ['merge', 'jump'], say: `Put ${listed(a)} together with ${listed(b)}. ${here ? `${how.join(', ')}: ${many(here, 'crossing')}.` : 'They are in order, nothing crosses.'}`, vars: { moves }, threads: threads(rail, word, all, { bad: [...new Set(passes.flatMap(([x, over]) => [x, ...over]))] }), order: { cells: order, ids: order, tone: { now: range(left, left + a.length + b.length) } } }
        }
        yield { at: 'end', say: `The numbers are sorted, and every crossing has been met once: ${many(moves, 'move')}.`, vars: { moves }, threads: threads(rail, word, all), order: { cells: order, ids: order, tone: { good: range(0, n) } } }
        return moves
      },
      code: {
        python: `
def fewest_moves(rail, word):
    if sorted(rail) != sorted(word):                     #@ check
        return -1                                        #@ stuck
    n, nearest, after = len(word), {}, [-1] * len(word)  #@ chain
    for i in range(n - 1, -1, -1):                       #@ chain
        after[i] = nearest.get(word[i], -1)              #@ chain
        nearest[word[i]] = i                             #@ chain
    order = []                                           #@ places
    for letter in rail:                                  #@ places
        order.append(nearest[letter])                    #@ places
        nearest[letter] = after[nearest[letter]]         #@ places
    moves, width = 0, 1
    while width < n:
        merged = []
        for left in range(0, n, 2 * width):              #@ merge
            i, middle = left, min(left + width, n)       #@ merge
            j, end = middle, min(left + 2 * width, n)    #@ merge
            while i < middle or j < end:                 #@ merge
                if j == end or (i < middle and order[i] < order[j]):   #@ merge
                    merged.append(order[i])              #@ merge
                    i += 1                               #@ merge
                else:
                    moves += middle - i                  #@ jump
                    merged.append(order[j])              #@ jump
                    j += 1                               #@ jump
        order, width = merged, 2 * width
    return moves                                         #@ end
`,
        js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) {   //@ check
    return -1;                                           //@ stuck
  }
  const n = word.length, nearest = new Map(), after = new Array(n);   //@ chain
  for (let i = n - 1; i >= 0; i--) {                     //@ chain
    after[i] = nearest.get(word[i]) ?? -1;               //@ chain
    nearest.set(word[i], i);                             //@ chain
  }
  let order = [], moves = 0;                             //@ places
  for (const letter of rail) {                           //@ places
    order.push(nearest.get(letter));                     //@ places
    nearest.set(letter, after[nearest.get(letter)]);     //@ places
  }
  for (let width = 1; width < n; width *= 2) {
    const merged = new Array(n);
    for (let left = 0; left < n; left += 2 * width) {    //@ merge
      const middle = Math.min(left + width, n), end = Math.min(left + 2 * width, n);   //@ merge
      let i = left, j = middle, k = left;                //@ merge
      while (i < middle || j < end) {                    //@ merge
        if (j === end || (i < middle && order[i] < order[j])) {   //@ merge
          merged[k++] = order[i++];                      //@ merge
        } else {
          moves += middle - i;                           //@ jump
          merged[k++] = order[j++];                      //@ jump
        }
      }
    }
    order = merged;
  }
  return moves;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestMoves(String rail, String word) {
    char[] one = rail.toCharArray(), other = word.toCharArray();
    Arrays.sort(one);                                    //@ check
    Arrays.sort(other);                                  //@ check
    if (!Arrays.equals(one, other)) {                    //@ check
      return -1;                                         //@ stuck
    }
    int n = word.length();                               //@ chain
    int[] nearest = new int[26], after = new int[n];     //@ chain
    Arrays.fill(nearest, -1);                            //@ chain
    for (int i = n - 1; i >= 0; i--) {                   //@ chain
      after[i] = nearest[word.charAt(i) - 'a'];          //@ chain
      nearest[word.charAt(i) - 'a'] = i;                 //@ chain
    }
    int[] order = new int[n];                            //@ places
    for (int k = 0; k < n; k++) {                        //@ places
      int letter = rail.charAt(k) - 'a';                 //@ places
      order[k] = nearest[letter];                        //@ places
      nearest[letter] = after[nearest[letter]];          //@ places
    }
    long moves = 0;
    for (int width = 1; width < n; width *= 2) {
      int[] merged = new int[n];
      for (int left = 0; left < n; left += 2 * width) {  //@ merge
        int middle = Math.min(left + width, n), end = Math.min(left + 2 * width, n);   //@ merge
        int i = left, j = middle, k = left;              //@ merge
        while (i < middle || j < end) {                  //@ merge
          if (j == end || (i < middle && order[i] < order[j])) {   //@ merge
            merged[k++] = order[i++];                    //@ merge
          } else {
            moves += middle - i;                         //@ jump
            merged[k++] = order[j++];                    //@ jump
          }
        }
      }
      order = merged;
    }
    return moves;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

long long fewestMoves(const string& rail, const string& word) {
  string one = rail, other = word;
  sort(one.begin(), one.end());                          //@ check
  sort(other.begin(), other.end());                      //@ check
  if (one != other) {                                    //@ check
    return -1;                                           //@ stuck
  }
  int n = word.size();                                   //@ chain
  vector<int> nearest(26, -1), after(n);                 //@ chain
  for (int i = n - 1; i >= 0; i--) {                     //@ chain
    after[i] = nearest[word[i] - 'a'];                   //@ chain
    nearest[word[i] - 'a'] = i;                          //@ chain
  }
  vector<int> order, merged;                             //@ places
  for (char letter : rail) {                             //@ places
    int place = nearest[letter - 'a'];                   //@ places
    order.push_back(place);                              //@ places
    nearest[letter - 'a'] = after[place];                //@ places
  }
  long long moves = 0;
  for (int width = 1; width < n; width *= 2) {
    merged.clear();
    for (int left = 0; left < n; left += 2 * width) {    //@ merge
      int middle = min(left + width, n), end = min(left + 2 * width, n);   //@ merge
      int i = left, j = middle;                          //@ merge
      while (i < middle || j < end) {                    //@ merge
        if (j == end || (i < middle && order[i] < order[j])) {   //@ merge
          merged.push_back(order[i]);                    //@ merge
          i++;                                           //@ merge
        } else {
          moves += middle - i;                           //@ jump
          merged.push_back(order[j]);                    //@ jump
          j++;                                           //@ jump
        }
      }
    }
    order.swap(merged);
  }
  return moves;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Measures the ways in the first row',
      js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) return -1;
  const last = {};
  let moves = 0;
  for (let i = 0; i < word.length; i++) {
    const at = rail.indexOf(word[i], (last[word[i]] ?? -1) + 1);
    last[word[i]] = at;
    moves += Math.max(0, at - i);
  }
  return moves;
}
`,
    },
    {
      name: 'Pairs equal letters crosswise',
      js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) return -1;
  const n = rail.length, next = {}, after = [];
  for (let i = 0; i < n; i++) {
    after[i] = next[rail[i]];
    next[rail[i]] = i;
  }
  const tree = Array.from({ length: n + 1 }, (_, at) => at & -at);
  let moves = 0;
  for (const letter of word) {
    const place = next[letter];
    next[letter] = after[place];
    for (let at = place; at > 0; at -= at & -at) moves += tree[at];
    for (let at = place + 1; at <= n; at += at & -at) tree[at]--;
  }
  return moves;
}
`,
    },
    {
      name: 'Swaps letters that are no neighbours',
      js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) return -1;
  const letters = [...rail];
  let moves = 0;
  for (let i = 0; i < word.length; i++) {
    if (letters[i] === word[i]) continue;
    const at = letters.indexOf(word[i], i + 1);
    letters[at] = letters[i];
    letters[i] = word[i];
    moves++;
  }
  return moves;
}
`,
    },
    {
      name: 'Counts the letters that hang wrong',
      js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) return -1;
  let wrong = 0;
  for (let i = 0; i < word.length; i++) if (rail[i] !== word[i]) wrong++;
  return wrong;
}
`,
    },
    {
      name: 'Does not look whether the letters agree',
      js: `
function fewestMoves(rail, word) {
  const n = rail.length, next = {}, after = [];
  for (let i = n - 1; i >= 0; i--) {
    after[i] = next[rail[i]];
    next[rail[i]] = i;
  }
  const tree = Array.from({ length: n + 1 }, (_, at) => at & -at);
  let moves = 0;
  for (const letter of word) {
    const place = next[letter];
    if (place === undefined) continue;
    next[letter] = after[place];
    for (let at = place; at > 0; at -= at & -at) moves += tree[at];
    for (let at = place + 1; at <= n; at += at & -at) tree[at]--;
  }
  return moves;
}
`,
    },
    {
      name: 'Looks only at which letters there are',
      js: `
function fewestMoves(rail, word) {
  if (rail.length !== word.length) return -1;
  for (const letter of new Set(word)) if (!rail.includes(letter)) return -1;
  const n = rail.length, next = {}, after = [];
  for (let i = n - 1; i >= 0; i--) {
    after[i] = next[rail[i]];
    next[rail[i]] = i;
  }
  const tree = Array.from({ length: n + 1 }, (_, at) => at & -at);
  let moves = 0;
  for (const letter of word) {
    const place = next[letter];
    if (place === undefined) continue;
    next[letter] = after[place];
    for (let at = place; at > 0; at -= at & -at) moves += tree[at];
    for (let at = place + 1; at <= n; at += at & -at) tree[at]--;
  }
  return moves;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function fewestMoves(rail, word) {
  if ([...rail].sort().join('') !== [...word].sort().join('')) return -1;
  const n = rail.length, nearest = {}, after = [];
  for (let i = n - 1; i >= 0; i--) {
    after[i] = nearest[rail[i]];
    nearest[rail[i]] = i;
  }
  const tree = Array.from({ length: n + 1 }, (_, at) => at & -at);
  let moves = 0;
  for (const letter of word) {
    const place = nearest[letter];
    nearest[letter] = after[place];
    for (let at = place; at > 0; at -= at & -at) moves = (moves + tree[at]) | 0;
    for (let at = place + 1; at <= n; at += at & -at) tree[at]--;
  }
  return moves;
}
`,
    },
  ],
  mistakes: [
    { title: 'Measuring the ways in the first row', text: 'Whoever walks to the front pushes others one place back, and these have a longer way then. In “gallery” the distances at the beginning add up to 5 moves, but it takes 7.', wrong: 'Measures the ways in the first row', shows: { rail: 'gallery', word: 'largely' } },
    { title: 'Taking any letter of the right kind', text: 'There are two a in “santa” behind the s. If the last one takes the first place for an a, it passes the other a for nothing. Always take the nearest.', wrong: 'Pairs equal letters crosswise', shows: { rail: 'santa', word: 'satan' } },
    { title: 'Swapping across a distance', text: 'If any two letters could change places, two swaps would turn “stone” into “enots”. Neighbours need 10 moves, because every pair has to pass.', wrong: 'Swaps letters that are no neighbours', shows: { rail: 'stone', word: 'enots' } },
    { title: 'Forgetting to compare the letters', text: 'If a letter is missing, the search runs off the end of the rail. If one is left over, nobody notices. Compare how often each letter comes before anything else.', wrong: 'Does not look whether the letters agree', shows: { rail: 'boots', word: 'boot' } },
  ],
  questions: [
    { q: 'Why may the k-th a always go to the k-th place for an a?', a: 'Suppose two equal letters went to their places crosswise. Then they would have to pass each other at some point. Leave that move out: the rail looks the same, and a move is saved.' },
    { q: 'What is this number called?', a: 'The pairs in the wrong order are the inversions of a list. Without equal letters, the fewest neighbour swaps between two orders are also known as the Kendall tau distance.' },
    { q: 'Does it matter in which order the moves are made?', a: 'No, as long as each move swaps two neighbours that hang in the wrong order. Every such move takes away one crossing, and after the last one the word is there.' },
    { q: 'Can it be done without a tree and without sorting?', a: 'With only 26 letters, yes. Keep for each place how often each letter occurs before it, and for every letter compare these 26 numbers on the rail and in the word. That is 26 · n steps, but the table is large.' },
  ],
  related: ['count-the-inversions', 'fewest-neighbour-swaps-to-a-palindrome', 'fewest-swaps-to-sort', 'is-one-word-a-turn-of-the-other', 'order-from-counts-of-larger-ones'],
}
