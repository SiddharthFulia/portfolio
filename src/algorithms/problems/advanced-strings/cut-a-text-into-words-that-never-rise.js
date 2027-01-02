const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const simple = (word) => range(1, word.length).every((i) => word < word.slice(i))
// The first place from which the ending of a word comes before the word itself, or 0
const breaksAt = (word) => range(1, word.length).find((i) => word.slice(i) < word) ?? 0
// A long word in the list of parts is shortened.
const short = (word) => (word.length > 9 ? `${word.slice(0, 8)}…` : word)
// A word of two letters that never comes back to itself: each one is the last two put together.
const grown = (n) => { let a = 'b', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }

export default {
  rank: 6013,
  title: 'Cut a text into words that never rise',
  known: ['Lyndon factorization', "Duval's algorithm"],
  also: ['Lyndon words', 'Chen-Fox-Lyndon theorem', 'standard factorization of a string'],
  level: 'hard',
  sections: ['greedy', 'strings'],
  parts: { 'advanced-strings': 'rotations', greedy: 'neighbours', strings: 'borders-and-periods' },
  tags: ['string matching', 'greedy', 'two pointers'],
  topics: ['kmp'],
  about: 'A goods train has a letter on every wagon. Cut it into simple words, so that no word comes behind the one in front of it in the dictionary.',

  task: [
    'Every wagon of a goods train carries a small letter, and `wagons` holds them from front to back. A piece of the train is a simple word if it comes before each of its own endings in dictionary order. “an” is simple, for it comes before “n”. “ana” is not, for its ending “a” comes before it. A single wagon is always simple.',
    'Cut the whole train into simple words, so that from front to back no word is larger than the one in front of it. Equal neighbours are allowed. This works in exactly one way for every train. Return the lengths of the words, from front to back.',
  ],
  call: {
    name: 'cutTrain',
    takes: { wagons: { type: 'string', label: 'Letters on the wagons', least: 1, upTo: 200000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { wagons: 'anagram' }, out: [2, 5], why: 'The words are “an” and “agram”. Both are simple, and “agram” comes before “an”. The cut “an”, “a”, “gram” is wrong, because “gram” is larger than “a”.' },
    { in: { wagons: 'cocoa' }, out: [2, 2, 1], why: '“co”, “co” and “a”. The piece “coco” is not simple: its ending “co” comes before it.' },
    { in: { wagons: 'abacus' }, out: [6], why: 'The whole train is one simple word. All its endings are larger, also “acus”.' },
  ],
  limits: [
    { is: '1 to 200,000 wagons', so: 'There are 20 billion pieces, and even comparing each ending of the train with one other can take 20 billion steps.' },
  ],
  hints: [
    'Suppose the first cuts are right. How would you find the next word with brute force: should it be as short or as long as possible?',
    'Walk from front to back. The open stretch looks like equal copies of one simple word, with a beginning of one more copy behind them. What are the three things the next letter can do to that?',
    'Let one finger run in front and a second one exactly one copy behind it. If the next letter is larger than the one under the second finger, everything open melts into one word. If it is smaller, the whole copies are final. What has to be looked at again then?',
  ],
  asks: {
    views: { wagons: { type: 'row', label: 'wagons' }, words: { type: 'items', label: 'words' } },
    *steps({ wagons }) {
      const draw = (say, tone, words = [], span = {}) => ({ say, wagons: { cells: wagons, tone, span }, words: { cells: words } })
      yield draw('A train with seven wagons.', {})
      yield draw('“an” is simple. Its only real ending is “n”, and “an” comes before it.', { good: [0, 1] }, ['an'])
      yield draw('“ana” is not simple. Its ending “a” is the beginning of “ana”, so it comes first.', { now: [0, 1], bad: [2] }, [])
      yield draw('“agram” is simple: it comes before “gram”, “ram”, “am” and “m”.', { good: range(2, 7) }, ['an', 'agram'])
      yield draw('“agram” comes before “an”, so the words never rise. Return their lengths, 2 and 5.', { pair: [0, 1], good: range(2, 7) }, ['an', 'agram'])
    },
  },
  hidden: [
    { name: 'One wagon', in: { wagons: 'w' }, breaks: 'Code that closes a word only when a smaller letter comes. Here none comes.' },
    { name: 'The rest is looked at again', in: { wagons: 'dodder' }, breaks: 'Cutting off the rest behind the copies as a word of its own. “do” is final when the third d comes, but the second d is the beginning of “dder”.', catches: ['Cuts off the rest as a word of its own'] },
    { name: 'The first letter comes again', in: { wagons: 'gigolo' }, breaks: 'Beginning a new word whenever the first letter comes again. “gigolo” is one simple word.', catches: ['Looks only at the first letter of the word'] },
    { name: 'A copy that breaks late', in: { wagons: 'abcabca' }, breaks: 'Putting equal copies into one word, or losing the last letter. “abc” stands there twice, and an a is left over.', catches: ['Puts equal copies into one word', 'Forgets the rest at the end'] },
    { name: 'Letters that only fall', in: { wagons: 'spoke' }, breaks: 'Waiting for a letter that makes a longer word. Here each one is smaller than the one before, so every wagon is a word.' },
    { name: 'A fall inside a word', in: { wagons: 'acbab' }, breaks: 'Cutting wherever a letter falls. “acb” is simple, although b is smaller than c.', catches: ['Starts a new word at every letter that falls'] },
    { name: '200 wagons with two letters', size: 200, make: (r, n) => ({ wagons: r.word(n, 'ab') }), breaks: 'Any slip with the second finger. With two letters, beginnings of a copy break off all the time.', catches: ['Cuts off the rest as a word of its own', 'Looks only at the first letter of the word', 'Starts a new word at every letter that falls'] },
    { name: 'Largest size, one letter all through', size: 200000, make: (r, n) => ({ wagons: 'e'.repeat(n) }), want: ({ wagons }) => range(0, wagons.length).map(() => 1), breaks: 'Comparing endings letter by letter. Each one is the beginning of the one before, and that shows only at the last wagon.', catches: ['longest-simple-word-first', 'smallest-ending-so-far', 'Puts equal copies into one word'] },
    { name: 'Largest size, a larger letter at the end', size: 200000, make: (r, n) => ({ wagons: `${'e'.repeat(n - 1)}f` }), want: ({ wagons }) => [wagons.length], breaks: 'Cutting too early. The last wagon makes one word out of 199,999 single ones.', catches: ['smallest-ending-so-far', 'Looks only at the first letter of the word'], near: ['longest-simple-word-first'] },
    { name: 'Largest size, copies and a rest', size: 200000, make: (r, n) => { const long = Math.max(1, n >> 2), word = `${'a'.repeat(long)}b`, whole = Math.floor((n - 1) / word.length); return { wagons: word.repeat(whole) + 'a'.repeat(n - whole * word.length) } }, want: ({ wagons }) => { const size = wagons.indexOf('b') + 1 || 1, whole = Math.floor(wagons.length / size); return [...range(0, whole).map(() => size), ...range(whole * size, wagons.length).map(() => 1)] }, breaks: 'Going back to the front of the open stretch for each letter of the rest. Behind three copies of 50,001 wagons stand 49,997 letters a.', catches: ['longest-simple-word-first', 'smallest-ending-so-far: python, js', 'Forgets the rest at the end'], near: ['smallest-ending-so-far: java, cpp'] },
    { name: 'Largest size, two letters by chance', size: 200000, make: (r, n) => ({ wagons: r.word(n, 'ab') }), breaks: 'Trying all lengths for the next word. The second word already can have 200,000 of them.', catches: ['longest-simple-word-first', 'Cuts off the rest as a word of its own'] },
    { name: 'Largest size, a word that grows', size: 200000, make: (r, n) => ({ wagons: grown(n) }), breaks: 'Trying all lengths for the next word. Each stretch of this train comes back a little later with another end.', catches: ['longest-simple-word-first', 'Cuts off the rest as a word of its own'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ wagons: r.word(n, r.pick(['ab', 'ab', 'abc', 'abcd'])) }),
  worst: (n) => ({ wagons: 'e'.repeat(n) }),

  approaches: [
    {
      id: 'longest-simple-word-first',
      name: 'Always the longest simple word',
      time: 'O(n³)', space: 'O(n)',
      cost: 'For each word all lengths are tried, from the whole rest downwards, and a try compares the piece with its endings. With equal letters that makes n words, up to n tries and up to n letters for the first ending.',
      idea: [
        'The first word has to be the longest simple beginning of the train. Were it shorter, the next word would be larger than it.',
        'So try the whole rest first, then one wagon less, and so on. Compare each piece with all of its endings. Cut off the first one that is simple and go on behind it.',
      ],
      right: 'Suppose the right cut splits the longest simple beginning. Look at the last word that starts inside it. This word is not larger than the first one, with which the whole begins. So the ending that starts there is not larger than the whole. But a simple word comes before all its endings, so this cannot be. A single wagon is always simple, so there is always something to cut off.',
      use: 'To see what is asked for, and to check the quicker ways with short trains.',
      views: { wagons: { type: 'row', label: 'wagons' }, words: { type: 'items', label: 'words' } },
      *steps({ wagons }) {
        const n = wagons.length, words = [], answer = []
        yield { at: 'begin', say: 'No word is cut off yet.', vars: {}, wagons: { cells: wagons }, words: { cells: [] } }
        for (let start = 0; start < n;) {
          let end = n
          while (!simple(wagons.slice(start, end))) end--
          const word = wagons.slice(start, end), next = wagons.slice(start, end + 1)
          if (end < n) yield { at: 'try', say: `From place ${start} (counted from 0): ${quote(next)} is not simple. Its ending ${quote(next.slice(breaksAt(next)))} comes before it.`, vars: { start }, wagons: { cells: wagons, tone: { kept: range(0, start), now: range(start, end + 1), bad: range(start + breaksAt(next), end + 1) } } }
          words.push(short(word)); answer.push(end - start)
          yield { at: 'cut', say: `${quote(word)} is ${word.length === 1 ? 'a single wagon and so' : end === n && !start ? 'the whole train and' : 'the longest beginning that is'} simple. Cut it off.`, vars: { start }, wagons: { cells: wagons, tone: { kept: range(0, start), good: range(start, end) } }, words: { cells: [...words], tone: { now: [words.length - 1] } } }
          start = end
        }
        yield { at: 'end', say: `Nothing is left. The lengths are ${list(answer)}.`, vars: {}, wagons: { cells: wagons, tone: {} }, words: { cells: words, tone: { good: range(0, words.length) } } }
        return answer
      },
      code: {
        python: `
def cut_train(wagons):
    lengths, rest = [], wagons                            #@ begin
    while rest:
        size = len(rest)                                  #@ try
        while any(rest[i:size] < rest[:size] for i in range(1, size)):  #@ try
            size -= 1                                     #@ try
        lengths.append(size)                              #@ cut
        rest = rest[size:]                                #@ cut
    return lengths                                        #@ end
`,
        js: `
function cutTrain(wagons) {
  const isSimple = (word) => {                            //@ try
    for (let i = 1; i < word.length; i++) {               //@ try
      if (word.slice(i) < word) return false;             //@ try
    }
    return true;                                          //@ cut
  };
  const lengths = [];                                     //@ begin
  for (let start = 0; start < wagons.length;) {
    let end = wagons.length;                              //@ try
    while (!isSimple(wagons.slice(start, end))) end--;    //@ try
    lengths.push(end - start);                            //@ cut
    start = end;                                          //@ cut
  }
  return lengths;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isSimple(String word) {                  //@ try
    for (int i = 1; i < word.length(); i++) {             //@ try
      if (word.substring(i).compareTo(word) < 0) return false;  //@ try
    }
    return true;                                          //@ cut
  }

  static int[] cutTrain(String wagons) {
    List<Integer> lengths = new ArrayList<>();            //@ begin
    for (int start = 0; start < wagons.length();) {
      int end = wagons.length();                          //@ try
      while (!isSimple(wagons.substring(start, end))) end--;  //@ try
      lengths.add(end - start);                           //@ cut
      start = end;                                        //@ cut
    }
    return lengths.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool isSimple(const string& word) {                       //@ try
  for (size_t i = 1; i < word.size(); i++) {              //@ try
    if (word.compare(i, string::npos, word) < 0) return false;  //@ try
  }
  return true;                                            //@ cut
}

vector<int> cutTrain(const string& wagons) {
  vector<int> lengths;                                    //@ begin
  for (size_t start = 0; start < wagons.size();) {
    size_t end = wagons.size();                           //@ try
    while (!isSimple(wagons.substr(start, end - start))) end--;  //@ try
    lengths.push_back(end - start);                       //@ cut
    start = end;                                          //@ cut
  }
  return lengths;                                         //@ end
}
`,
      },
    },
    {
      id: 'smallest-ending-so-far',
      name: 'Cut before every new smallest ending',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Every place is compared once with the smallest ending so far. By chance that is decided after a few letters, but with equal letters it runs to the end of the train: n² / 2 steps.',
      idea: [
        'Look at the whole rest of the train from each place on. A word begins exactly where this rest is smaller than the rests from all places before.',
        'So remember the place with the smallest rest so far, which is the beginning of the open word. Compare the rest from each next place with it. If it is smaller, cut there.',
      ],
      right: 'Inside a simple word no place can begin a smaller rest, for the word comes before all its endings. And at the beginning of the next word the rest is smaller: that word is not larger than the one before, and if both are equal, the same question is decided one word later, at last by the shorter end of the train. So the new smallest rests are exactly the cuts.',
      use: 'For trains without long repeats it is quick and only a few lines long. It also shows that the last word is the smallest ending of the whole train.',
      views: { wagons: { type: 'row', label: 'wagons' }, words: { type: 'items', label: 'words' } },
      *steps({ wagons }) {
        const n = wagons.length, words = [], answer = []
        let start = 0
        yield { at: 'begin', say: `The smallest rest so far is the whole train. It begins at place 0.`, vars: { start }, wagons: { cells: wagons, at: { start: 0 } }, words: { cells: [] } }
        for (let place = 1; place < n; place++) {
          const best = wagons.slice(start), rest = wagons.slice(place)
          let same = 0
          while (place + same < n && wagons[place + same] === wagons[start + same]) same++
          const over = place + same === n, less = over || rest < best
          const tone = { now: [place], pair: [start], good: [...new Set(range(0, same).flatMap((k) => [start + k, place + k]))] }
          const why = over ? `is the beginning of ${quote(best)}, so it is smaller` : `against ${quote(best)}: ${wagons[place + same]} ${less ? 'comes before' : 'comes behind'} ${wagons[start + same]}`
          if (less) {
            words.push(short(wagons.slice(start, place))); answer.push(place - start)
            yield { at: ['compare', 'cut'], say: `${quote(rest)} ${why}. Cut off ${quote(wagons.slice(start, place))}.`, vars: { start: place, place }, wagons: { cells: wagons, at: { start: place }, tone: same ? tone : { now: [place], pair: [start] } }, words: { cells: [...words], tone: { now: [words.length - 1] } } }
            start = place
          } else yield { at: 'compare', say: `${quote(rest)} ${why}. Nothing is cut here.`, vars: { start, place }, wagons: { cells: wagons, at: { start }, tone: same ? tone : { now: [place], pair: [start] } }, words: { cells: [...words], tone: {} } }
        }
        words.push(short(wagons.slice(start))); answer.push(n - start)
        yield { at: 'end', say: `The train is over. The last word is ${quote(wagons.slice(start))}, and the lengths are ${list(answer)}.`, vars: { start }, wagons: { cells: wagons, at: {}, tone: {} }, words: { cells: words, tone: { good: range(0, words.length) } } }
        return answer
      },
      code: {
        python: `
def cut_train(wagons):
    n, start, lengths = len(wagons), 0, []                #@ begin
    for place in range(1, n):
        same = 0                                          #@ compare
        while place + same < n and wagons[place + same] == wagons[start + same]:  #@ compare
            same += 1                                     #@ compare
        if place + same == n or wagons[place + same] < wagons[start + same]:  #@ compare
            lengths.append(place - start)                 #@ cut
            start = place                                 #@ cut
    return lengths + [n - start]                          #@ end
`,
        js: `
function cutTrain(wagons) {
  const n = wagons.length, lengths = [];                  //@ begin
  const at = (i) => wagons.charCodeAt(i);
  let start = 0;                                          //@ begin
  for (let place = 1; place < n; place++) {
    let same = 0;                                         //@ compare
    while (place + same < n && at(place + same) === at(start + same)) same++;  //@ compare
    if (place + same === n || at(place + same) < at(start + same)) {  //@ compare
      lengths.push(place - start);                        //@ cut
      start = place;                                      //@ cut
    }
  }
  lengths.push(n - start);                                //@ end
  return lengths;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cutTrain(String wagons) {
    char[] w = wagons.toCharArray();                      //@ begin
    int n = w.length, start = 0;                          //@ begin
    List<Integer> lengths = new ArrayList<>();            //@ begin
    for (int place = 1; place < n; place++) {
      int same = 0;                                       //@ compare
      while (place + same < n && w[place + same] == w[start + same]) same++;  //@ compare
      if (place + same == n || w[place + same] < w[start + same]) {  //@ compare
        lengths.add(place - start);                       //@ cut
        start = place;                                    //@ cut
      }
    }
    lengths.add(n - start);                               //@ end
    return lengths.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> cutTrain(const string& wagons) {
  const int n = wagons.size();                            //@ begin
  int start = 0;                                          //@ begin
  vector<int> lengths;                                    //@ begin
  for (int place = 1; place < n; place++) {
    int same = 0;                                         //@ compare
    while (place + same < n && wagons[place + same] == wagons[start + same]) same++;  //@ compare
    if (place + same == n || wagons[place + same] < wagons[start + same]) {  //@ compare
      lengths.push_back(place - start);                   //@ cut
      start = place;                                      //@ cut
    }
  }
  lengths.push_back(n - start);                           //@ end
  return lengths;                                         //@ end
}
`,
      },
    },
    {
      id: 'two-fingers-one-copy-apart',
      name: 'Two fingers, one copy apart',
      time: 'O(n)', space: 'O(1)',
      cost: 'A rest that is looked at again is shorter than the copies that were just cut off. So in all rounds together the front finger makes fewer than 2 · n steps, and the cuts take at most n more.',
      idea: [
        'The open stretch always consists of equal copies of one simple word and a beginning of one more copy, which may be empty. `front` stands at the next letter, `back` exactly one copy before it.',
        'If both letters are equal, the copy goes on: move both fingers.',
        'If the front letter is larger, all that is open becomes one simple word. So `back` returns to the start of the stretch.',
        'If it is smaller, or the train is over, the whole copies are final. Cut them off. The beginning of the copy that broke off is looked at again as a new stretch.',
      ],
      right: 'A larger letter makes the stretch a simple word: each ending agrees with the beginning up to that letter at most, and is larger there. A smaller letter shows that no longer simple word can begin at the start, because the piece that ends with it would be smaller than the whole. So the copies are the longest simple words, one after the other. What follows is smaller than them, so the words never rise.',
      use: 'For this cut always. The same walk finds the smallest turn of a ring of letters and the smallest ending of a text.',
      views: { wagons: { type: 'row', label: 'wagons' }, words: { type: 'items', label: 'words' } },
      *steps({ wagons }) {
        const n = wagons.length, words = [], answer = []
        let start = 0
        yield { at: 'begin', say: 'No word is cut off yet.', vars: { start }, wagons: { cells: wagons }, words: { cells: [] } }
        while (start < n) {
          let back = start, front = start + 1
          yield { at: 'open', say: `A new stretch begins with ${wagons[start]} at place ${start} (counted from 0).`, vars: { start, back, front }, wagons: { cells: wagons, at: { back, front: front < n ? front : null }, tone: { kept: range(0, start), now: [start] } }, words: { cells: [...words] } }
          while (front < n && wagons[back] <= wagons[front]) {
            const x = wagons[front], y = wagons[back], larger = y < x, size = front - back
            if (larger) back = start
            else back++
            front++
            const open = wagons.slice(start, front)
            yield { at: larger ? 'larger' : 'equal', say: larger ? `${x} is larger than ${y}. So ${quote(open)} is one simple word now, and back returns to its start.` : `${x} and ${y} are equal. ${quote(wagons.slice(start, start + size))} may be coming once more, so both fingers move on.`, vars: { start, back, front }, wagons: { cells: wagons, at: { back, front: front < n ? front : null }, tone: { kept: range(0, start), now: range(start, front) } } }
          }
          const size = front - back, copies = Math.floor((back - start) / size) + 1, word = wagons.slice(start, start + size), from = start
          const reason = front < n ? `${wagons[front]} is smaller than ${wagons[back]}.` : 'The train is over.'
          const fingers = { back, front: front < n ? front : null }
          while (start <= back) { words.push(short(word)); answer.push(size); start += size }
          const rest = wagons.slice(start, front)
          yield { at: 'cut', say: `${reason} ${copies === 1 ? `${quote(word)} is final.` : `${copies} times ${quote(word)} is final.`}${rest ? ` ${quote(rest)} behind it is looked at again.` : ''}`, vars: { start, back, front }, wagons: { cells: wagons, at: fingers, tone: { kept: range(0, from), good: range(from, start), now: range(start, front) } }, words: { cells: [...words], tone: { now: range(words.length - copies, words.length) } } }
        }
        yield { at: 'end', say: `All wagons are in a word. The lengths are ${list(answer)}.`, vars: { start }, wagons: { cells: wagons, at: {}, tone: {} }, words: { cells: words, tone: { good: range(0, words.length) } } }
        return answer
      },
      code: {
        python: `
def cut_train(wagons):
    n, start, lengths = len(wagons), 0, []                #@ begin
    while start < n:
        back, front = start, start + 1                    #@ open
        while front < n and wagons[back] <= wagons[front]:
            if wagons[back] < wagons[front]:
                back = start                              #@ larger
            else:
                back += 1                                 #@ equal
            front += 1                                    #@ larger equal
        size = front - back                               #@ cut
        while start <= back:                              #@ cut
            lengths.append(size)                          #@ cut
            start += size                                 #@ cut
    return lengths                                        #@ end
`,
        js: `
function cutTrain(wagons) {
  const n = wagons.length, lengths = [];                  //@ begin
  let start = 0;                                          //@ begin
  while (start < n) {
    let back = start, front = start + 1;                  //@ open
    while (front < n && wagons[back] <= wagons[front]) {
      if (wagons[back] < wagons[front]) back = start;     //@ larger
      else back++;                                        //@ equal
      front++;                                            //@ larger equal
    }
    const size = front - back;                            //@ cut
    while (start <= back) {                               //@ cut
      lengths.push(size);                                 //@ cut
      start += size;                                      //@ cut
    }
  }
  return lengths;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cutTrain(String wagons) {
    char[] w = wagons.toCharArray();                      //@ begin
    int n = w.length, start = 0, count = 0;               //@ begin
    int[] lengths = new int[n];                           //@ begin
    while (start < n) {
      int back = start, front = start + 1;                //@ open
      while (front < n && w[back] <= w[front]) {
        if (w[back] < w[front]) back = start;             //@ larger
        else back++;                                      //@ equal
        front++;                                          //@ larger equal
      }
      int size = front - back;                            //@ cut
      while (start <= back) {                             //@ cut
        lengths[count++] = size;                          //@ cut
        start += size;                                    //@ cut
      }
    }
    return Arrays.copyOf(lengths, count);                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> cutTrain(const string& wagons) {
  const int n = wagons.size();                            //@ begin
  int start = 0;                                          //@ begin
  vector<int> lengths;                                    //@ begin
  while (start < n) {
    int back = start, front = start + 1;                  //@ open
    while (front < n && wagons[back] <= wagons[front]) {
      if (wagons[back] < wagons[front]) back = start;     //@ larger
      else back++;                                        //@ equal
      front++;                                            //@ larger equal
    }
    const int size = front - back;                        //@ cut
    while (start <= back) {                               //@ cut
      lengths.push_back(size);                            //@ cut
      start += size;                                      //@ cut
    }
  }
  return lengths;                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Cuts off the rest as a word of its own',
      js: `
function cutTrain(wagons) {
  const n = wagons.length, lengths = [];
  let start = 0;
  while (start < n) {
    let back = start, front = start + 1;
    while (front < n && wagons[back] <= wagons[front]) {
      back = wagons[back] < wagons[front] ? start : back + 1;
      front++;
    }
    const size = front - back;
    while (start <= back) {
      lengths.push(size);
      start += size;
    }
    if (start < front) lengths.push(front - start);
    start = front;
  }
  return lengths;
}
`,
    },
    {
      name: 'Puts equal copies into one word',
      js: `
function cutTrain(wagons) {
  const n = wagons.length, lengths = [];
  let start = 0;
  while (start < n) {
    let back = start, front = start + 1;
    while (front < n && wagons[back] <= wagons[front]) {
      back = wagons[back] < wagons[front] ? start : back + 1;
      front++;
    }
    const size = front - back, whole = size * (Math.floor((back - start) / size) + 1);
    lengths.push(whole);
    start += whole;
  }
  return lengths;
}
`,
    },
    {
      name: 'Looks only at the first letter of the word',
      js: `
function cutTrain(wagons) {
  const lengths = [];
  let start = 0;
  for (let i = 1; i <= wagons.length; i++) {
    if (i === wagons.length || wagons[i] <= wagons[start]) {
      lengths.push(i - start);
      start = i;
    }
  }
  return lengths;
}
`,
    },
    {
      name: 'Starts a new word at every letter that falls',
      js: `
function cutTrain(wagons) {
  const lengths = [];
  let start = 0;
  for (let i = 1; i <= wagons.length; i++) {
    if (i === wagons.length || wagons[i] < wagons[i - 1] || wagons[i] === wagons[start]) {
      lengths.push(i - start);
      start = i;
    }
  }
  return lengths;
}
`,
    },
    {
      name: 'Forgets the rest at the end',
      js: `
function cutTrain(wagons) {
  const n = wagons.length, lengths = [];
  let start = 0, front = 0;
  while (front < n) {
    let back = start;
    front = start + 1;
    while (front < n && wagons[back] <= wagons[front]) {
      back = wagons[back] < wagons[front] ? start : back + 1;
      front++;
    }
    const size = front - back;
    while (start <= back) {
      lengths.push(size);
      start += size;
    }
  }
  return lengths;
}
`,
    },
  ],
  mistakes: [
    { title: 'The rest as a word of its own', text: 'When a smaller letter comes, only the whole copies are final. The beginning of the copy that broke off belongs to what follows. In “dodder” the second d is not a word. It is the beginning of “dder”, and only a new look at it can tell.', wrong: 'Cuts off the rest as a word of its own', shows: { wagons: 'dodder' } },
    { title: 'Equal copies as one word', text: 'A word that is written twice is never simple, because its second half is an ending that comes before it. The open stretch has to be cut into all its copies.', wrong: 'Puts equal copies into one word', shows: { wagons: 'cocoa' } },
    { title: 'Cutting at single letters', text: 'Whether a word goes on is not decided by its first letter, nor by the letter just before. In “anagram” the second a begins a new word, but the third one does not.', wrong: 'Looks only at the first letter of the word', shows: { wagons: 'anagram' } },
    { title: 'Stopping when the front finger is at the end', text: 'The front finger can reach the end of the train while a copy has only begun. Then the whole copies are cut off, but the rest behind them has to be looked at again. So the outer loop ends with `start`, not with `front`.', wrong: 'Forgets the rest at the end', shows: { wagons: 'abcabca' } },
  ],
  questions: [
    { q: 'Why is there exactly one way?', a: 'The last word has to be the smallest ending of the whole train, and the smallest ending is unique. Cut it off, and the same is true for the train that is left.' },
    { q: 'What has this to do with turning a text?', a: 'Write a ring of letters twice in a row and do this cut. The last word that begins inside the first copy begins at a place from which the ring reads smallest.' },
    { q: 'Why does looking again at the rest not cost n² steps?', a: 'The rest is shorter than one copy, and at least one whole copy was cut off in the same round. So the wagons that are passed again are never more than those that are gone for good.' },
    { q: 'Which trains stay in one piece?', a: 'Those that are smaller than all their own turns, where the front is moved to the back. Such a word is never made of equal copies. In the literature it is called a Lyndon word.' },
  ],
  related: ['first-turn-in-the-dictionary', 'longest-border-of-every-beginning', 'sort-all-endings-of-a-text', 'is-the-text-one-piece-repeated'],
}
