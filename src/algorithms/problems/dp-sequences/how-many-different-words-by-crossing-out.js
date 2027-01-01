const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n) => (n === 1 ? '1 word' : `${n} words`)
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
const MOD = 1000000007

export default {
  rank: 19023,
  title: 'How many different words by crossing out',
  known: ['distinct subsequences'],
  also: ['count distinct subsequences', 'number of different subsequences of a string', 'unique subsequences'],
  level: 'hard',
  sections: ['strings'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'counting', 'remainders', 'hash map'],
  topics: [],
  about: 'Unhook wagons of a letter train and read what is left. Count the different words without writing them all down.',

  task: [
    'A wooden toy train carries one small letter on each wagon. `train` is the word it shows. A child may unhook any wagons and take them away, but not all of them. The others roll together in their old order and show a new word, whether it means something or not.',
    'Return how many different words the train can show. The full train counts as well. If the same word comes up with different wagons, it counts once.',
    'The number can get huge, so return the remainder after dividing it by 1,000,000,007.',
  ],
  call: {
    name: 'countWords',
    takes: { train: { type: 'string', label: 'Letters on the wagons', least: 1, upTo: 100000, most: 5, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { train: 'papa' }, out: 11, why: 'One letter: p, a. Two: pp, pa, ap, aa. Three: ppa, pap, paa, apa. And papa itself. Each p alone shows the same word, so it counts once.' },
    { in: { train: 'zoo' }, out: 5, why: 'z, o, zo, oo and zoo. There are 7 ways to leave wagons, but zo and o each come up twice.' },
    { in: { train: 'lamp' }, out: 15, why: 'All letters differ, so each choice of wagons shows another word: 2 · 2 · 2 · 2, less the empty train.' },
  ],
  limits: [
    { is: 'The train has 1 to 100,000 wagons', so: 'Each wagon stays or goes, which makes up to 2 to the power of 100,000 choices. Words can be counted, but not listed.' },
    { is: 'The count is given as a remainder', so: 'The full number can have 30,000 digits. Take the remainder after every step, and mind that a difference can fall below 0.', met: ({ train }) => train.length > 1000 },
  ],
  hints: [
    'Suppose you know all words of “pap”. The next wagon is an a. Which words can you build with it at the end?',
    'The a goes behind each word so far, and it can stand alone. Some of these words were there before. What do all of them have in common?',
    'They end with a, so they were made when the last a came. If you wrote down how many words that a made, you know how many to take off now.',
  ],
  asks: {
    views: { train: { type: 'row', label: 'the wagons, and the ones that stay' }, words: { type: 'set', label: 'different words so far' } },
    *steps({ train }) {
      const all = ['p', 'pa', 'aa', 'papa', 'a', 'pp', 'ap', 'ppa', 'pap', 'paa', 'apa']
      const draw = (say, stay, upTo, tone = {}) => ({ say, train: { cells: train, tone: stay ? { now: stay, gone: range(0, 4).filter((i) => !stay.includes(i)) } : {} }, words: { cells: all.slice(0, upTo), tone } })
      yield draw('A train of four wagons: p, a, p, a. Unhook some and read what is left.', null, 0)
      yield draw('Only the first wagon stays. The word is p.', [0], 1, { now: ['p'] })
      yield draw('Only the third wagon stays. That is p again, and it does not count twice.', [2], 1, { bad: ['p'] })
      yield draw('The first and the last wagon stay and roll together: pa.', [0, 3], 2, { now: ['pa'] })
      yield draw('The order never changes. Both a together show aa.', [1, 3], 3, { now: ['aa'] })
      yield draw('No wagon is taken away: papa counts as well. An empty train does not.', [0, 1, 2, 3], 4, { now: ['papa'] })
      yield draw('With all others there are 11 different words. Return 11.', null, 11, { good: all })
    },
  },
  hidden: [
    { name: 'A single wagon', in: { train: 'x' }, breaks: 'Counting the train without wagons too. One wagon shows one word.' },
    { name: 'The same letter six times', in: { train: 'eeeeee' }, breaks: 'Counting choices and not words. 63 choices of wagons show just 6 words, one for each length.', catches: ['Counts every choice of wagons', 'Takes off one word for a letter that came before'] },
    { name: 'Two letters in a row', in: { train: 'ballon' }, breaks: 'Forgetting that a second l makes more than the word l again. bl, al and bal come up twice as well.', catches: ['Takes off one word for a letter that came before'] },
    { name: 'The same letter further away', in: { train: 'tea' + 'pot' }, breaks: 'Comparing a wagon only with the one in front of it. The two t stand far apart and still make the same word t.', catches: ['Looks only at the wagon in front'] },
    { name: 'A letter for the third time', in: { train: 'dadad' }, breaks: 'Taking off what the first d made. By the third d it is the second one whose words come up again, and it made more.', catches: ['Takes off what the first copy made'] },
    { name: 'A letter that comes back', in: { train: 'level' }, breaks: 'Taking off all words that were there after the last copy. Only those that end with this letter come up again.', catches: ['Takes off all words up to the last copy'] },
    { name: 'The whole alphabet', make: () => ({ train: LETTERS }), want: () => 67108863, breaks: 'Keeping all words in memory. 26 different letters already show 67 million of them.', catches: ['collect-them'] },
    { name: 'Ten letters, four times', make: () => ({ train: 'abcdefghij'.repeat(4) }), want: () => 455284834, breaks: 'A remainder below 0. After taking off, the number can be negative, and then 1,000,000,007 has to be added.', catches: ['collect-them', 'Lets the remainder fall below 0'] },
    { name: 'Nine letters, five times', make: () => ({ train: 'zyxwvutsr'.repeat(5) }), want: () => 172140846, breaks: 'The same slip at another place. In Java, C++ and JavaScript the remainder of a negative number is negative.', catches: ['collect-them', 'Lets the remainder fall below 0'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Taking the remainder only at the end. The count has tens of thousands of digits long before that.', catches: ['collect-them', 'Counts every choice of wagons'] },
    { name: 'Largest size, one letter', size: 100000, make: (r, n) => ({ train: 'o'.repeat(n) }), want: ({ train }) => train.length, breaks: 'Taking off too little. With each o all older words come up again, and only one is new. Writing out these 100,000 words takes 5 billion letters.', catches: ['collect-them', 'Counts every choice of wagons', 'Takes off one word for a letter that came before'] },
    { name: 'Largest size, alphabet after alphabet', size: 100000, make: (r, n) => ({ train: LETTERS.repeat(Math.ceil(n / 26)).slice(0, n) }), breaks: 'Keeping the number of the first copy. Each letter comes almost 4,000 times here, and only the copy before counts.', catches: ['collect-them', 'Takes off what the first copy made'] },
  ],
  random: (r, n = null) => ({ train: n ? r.word(n, LETTERS) : r.word(r.int(1, 5), r.pick(['ab', 'abc', 'nose'])) }),
  worst: (n) => ({ train: range(0, n).map((i) => LETTERS[i % 26]).join('') }),

  approaches: [
    {
      id: 'collect-them',
      name: 'Collect all words in a set',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      cost: 'With each new letter the set can double. A train of 20 different letters shows a million words, one of 26 already 67 million.',
      idea: [
        'Hook the wagons on one after the other. Every word so far stays, and it also comes with the new letter behind it. The letter alone is a word too.',
        'Put them all into a set. It keeps equal words only once, so its size is the answer.',
      ],
      right: 'A word of the longer train either leaves the new wagon out, then it was there before. Or it ends with the new wagon, then the part in front of it is an older word or nothing. Both kinds go into the set, and a set never holds a word twice.',
      use: 'For trains of up to about 15 wagons, and to check the other ways.',
      views: { train: { type: 'row', label: 'the wagons' }, words: { type: 'set', label: 'words so far' } },
      *steps({ train }) {
        let words = []
        yield { at: 'begin', say: 'No wagon is there yet, and the set is empty.', vars: {}, train: { cells: train }, words: { cells: [] } }
        for (let i = 0; i < train.length; i++) {
          const letter = train[i], made = [letter, ...words.map((w) => w + letter)], fresh = made.filter((w) => !words.includes(w)), old = made.filter((w) => words.includes(w))
          words = [...words, ...fresh]
          yield { at: 'grow', say: `The ${letter} ${i ? `goes behind ${i === 1 ? 'the word' : `each of the ${words.length - fresh.length} words`} and stands alone` : 'stands alone'}. ${fresh.length === 1 ? '1 word is' : `${fresh.length} words are`} new${old.length ? `. ${spoken(old)} ${old.length === 1 ? 'was' : 'were'} there already` : ''}.`, vars: {}, train: { cells: train, tone: { now: [i], gone: range(i + 1, train.length) } }, words: { cells: words, tone: { now: fresh, bad: old } } }
        }
        yield { at: 'end', say: `The set holds ${many(words.length)}.`, vars: {}, train: { cells: train }, words: { cells: words, tone: { good: words } } }
        return words.length % MOD
      },
      code: {
        python: `
def count_words(train):
    words = set()                                      #@ begin
    for letter in train:
        words |= {word + letter for word in words} | {letter}  #@ grow
    return len(words) % 1_000_000_007                  #@ end
`,
        js: `
function countWords(train) {
  const words = new Set();                             //@ begin
  for (const letter of train) {
    for (const word of [...words]) words.add(word + letter);  //@ grow
    words.add(letter);                                 //@ grow
  }
  return words.size % 1000000007;                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Set;

class Solution {
  static int countWords(String train) {
    Set<String> words = new HashSet<>();               //@ begin
    for (char letter : train.toCharArray()) {
      for (String word : new ArrayList<>(words)) words.add(word + letter);  //@ grow
      words.add(String.valueOf(letter));               //@ grow
    }
    return words.size() % 1000000007;                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

int countWords(string train) {
  unordered_set<string> words;                         //@ begin
  for (char letter : train) {
    vector<string> older(words.begin(), words.end());  //@ grow
    for (const string& word : older) words.insert(word + letter);  //@ grow
    words.insert(string(1, letter));                   //@ grow
  }
  return words.size() % 1000000007;                    //@ end
}
`,
      },
    },
    {
      id: 'nearest-copies',
      name: 'Read each word at its nearest wagons',
      time: 'O(26 · n)', space: 'O(26)',
      cost: 'For each wagon the counts of up to 26 letters are added up. That makes 2.6 million additions for 100,000 wagons.',
      idea: [
        'A word can be found in the train in many places. Agree on one of them: take the first wagon with its first letter, then from there the nearest wagon with its second letter, and so on. Now each word has exactly one place.',
        'So ask for each wagon: how many words begin here and go on like that? The word can stop at once. Or it jumps to the nearest copy of some letter further right, and everything that begins there can follow.',
        'Go from right to left. Then the counts of all nearest copies are known, one for each letter.',
      ],
      right: 'If a word fits into the train at all, taking the nearest wagon each time never hurts, because it leaves the most wagons for the rest. And at every step there is only one nearest wagon for a letter, so two different walks always spell two different words. Counting the walks means counting the words.',
      use: 'When you want more than the count, for example the words in the order of a dictionary. The walk from copy to copy is also the way to test many words against one long text.',
      views: { walks: { type: 'grid', label: 'words that begin at each wagon' } },
      *steps({ train }) {
        const n = train.length, counts = Array(n).fill(''), near = new Map()
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, walks: { rows: [[...train], [...counts]], left: ['wagon', 'words'], tone, arrows } })
        yield draw('begin', 'Go from right to left. For each wagon count the words that begin there and always jump to the nearest copy of the next letter.', {})
        for (let i = n - 1; i >= 0; i--) {
          const next = [...near].sort((a, b) => a[1] - b[1])
          counts[i] = next.reduce((sum, [, j]) => sum + counts[j], 1) % MOD
          near.set(train[i], i)
          const jumps = next.length ? `or go on at ${spoken(next.map(([c, j]) => `the ${c === train[i] ? 'next ' : ''}${c} (${counts[j]})`), 'or')}: 1 + ${next.map(([, j]) => counts[j]).join(' + ')} = ${counts[i]}.` : 'there is nothing behind it. 1 word.'
          yield draw('count', `A word that begins with this ${train[i]} can stop ${next.length ? 'at once ' : 'at once, and '}${jumps}`, {}, { now: [[0, i], [1, i]], pair: next.map(([, j]) => [1, j]), gone: range(i + 1, n).filter((j) => !next.some(([, k]) => k === j)).flatMap((j) => [[0, j], [1, j]]) }, next.map(([, j]) => [[1, i], [1, j]]))
        }
        const firsts = [...near.values()].sort((a, b) => a - b), total = firsts.reduce((sum, j) => sum + counts[j], 0) % MOD
        yield draw('end', `A word begins at the first copy of its first letter: ${firsts.map((j) => `${counts[j]} with ${train[j]}`).join(' + ')}${firsts.length > 1 ? `, together ${total}` : ''}.`, {}, { good: firsts.flatMap((j) => [[0, j], [1, j]]) })
        return total
      },
      code: {
        python: `
def count_words(train):
    MOD = 1_000_000_007
    begins = {}                                        #@ begin
    for letter in reversed(train):
        begins[letter] = (1 + sum(begins.values())) % MOD  #@ count
    return sum(begins.values()) % MOD                  #@ end
`,
        js: `
function countWords(train) {
  const MOD = 1000000007;
  const begins = new Array(26).fill(0);                //@ begin
  for (let i = train.length - 1; i >= 0; i--) {
    let count = 1;                                     //@ count
    for (const other of begins) count += other;        //@ count
    begins[train.charCodeAt(i) - 97] = count % MOD;    //@ count
  }
  return begins.reduce((sum, count) => sum + count, 0) % MOD;  //@ end
}
`,
        java: `
class Solution {
  static int countWords(String train) {
    final int MOD = 1000000007;
    long[] begins = new long[26];                      //@ begin
    for (int i = train.length() - 1; i >= 0; i--) {
      long count = 1;                                  //@ count
      for (long other : begins) count += other;        //@ count
      begins[train.charAt(i) - 'a'] = count % MOD;     //@ count
    }
    long total = 0;                                    //@ end
    for (long count : begins) total += count;          //@ end
    return (int) (total % MOD);                        //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <string>
#include <vector>
using namespace std;

int countWords(string train) {
  const int MOD = 1000000007;
  vector<long long> begins(26, 0);                     //@ begin
  for (int i = (int)train.size() - 1; i >= 0; i--) {
    long long count = accumulate(begins.begin(), begins.end(), 1LL);  //@ count
    begins[train[i] - 'a'] = count % MOD;              //@ count
  }
  return accumulate(begins.begin(), begins.end(), 0LL) % MOD;  //@ end
}
`,
      },
    },
    {
      id: 'take-off-the-last',
      name: 'Double, and take off what came up before',
      time: 'O(n)', space: 'O(26)',
      cost: 'One addition, one subtraction and one remainder for each wagon. Besides the total there is one number for each letter.',
      idea: [
        'Keep the number of words so far. The next letter makes one word out of each of them, and one more by standing alone. That nearly doubles the total.',
        'But a word that was there before counts only once. Which of the made words are old ones? They end with this letter, so they were made when the last copy of the letter came. And all words of that time come up again, because everything that could stand in front then can still stand there now.',
        'So write down for each letter how many words its last copy made. Add the new ones, and take off that number.',
      ],
      right: 'The made words all differ from each other, because the parts in front of the letter do. An old word is among them exactly when it ends with this letter. Every old word with this ending was made by the last copy of the letter: with its last letter taken from there, the part in front still fits. So the number that was written down then is exactly the number of repeated words now.',
      use: 'Here. The thought carries over to other counts of different things: group them by how they end, and replace the whole group when something new makes it again.',
      views: { train: { type: 'row', label: 'the wagons' }, words: { type: 'set', label: 'words so far' }, made: { type: 'set', label: 'made with the new letter, old ones in red' } },
      *steps({ train }) {
        const last = new Map()
        let words = [], total = 0
        yield { at: 'begin', say: 'No wagon is there yet, so there are 0 words.', vars: { total }, train: { cells: train }, words: { cells: [] }, made: { cells: [] } }
        for (let i = 0; i < train.length; i++) {
          const letter = train[i], list = [letter, ...words.map((w) => w + letter)], old = list.filter((w) => words.includes(w)), before = last.get(letter)
          const made = total + 1, again = old.length, sum = `${total} + ${made}${again ? ` − ${again}` : ''} = ${total + made - again}`
          yield {
            at: 'make', say: `The ${letter} ${total ? `goes behind ${total === 1 ? 'the word' : `all ${total} words`} and stands alone` : 'stands alone'}: ${many(made)} made. ${again ? `The ${letter} before made ${again} of them already: ${again > 4 ? `${old.slice(0, 3).join(', ')} and so on` : spoken(old)}.` : `No ${letter} came before, so all are new.`}`,
            vars: { total, made }, train: { cells: train, tone: { now: [i], pair: before === undefined ? [] : [before], gone: range(i + 1, train.length) } }, words: { cells: words, tone: { bad: old } }, made: { cells: list, tone: { bad: old, good: list.filter((w) => !old.includes(w)) } },
          }
          words = [...words, ...list.filter((w) => !old.includes(w))]
          total += made - again
          last.set(letter, i)
          yield { at: 'add', say: `${sum}. For the next ${letter} write down that this one made ${made}.`, vars: { total, made }, words: { cells: words, tone: { now: list } }, made: { cells: [] } }
        }
        yield { at: 'end', say: `All wagons are on. The train can show ${many(total)}.`, vars: { total }, train: { cells: train }, words: { cells: words, tone: { good: words } }, made: { cells: [] } }
        return total % MOD
      },
      code: {
        python: `
def count_words(train):
    MOD = 1_000_000_007
    total = 0                                          #@ begin
    last = {}                                          #@ begin
    for letter in train:
        made = total + 1                               #@ make
        again = last.get(letter, 0)                    #@ make
        total = (total + made - again) % MOD           #@ add
        last[letter] = made                            #@ add
    return total                                       #@ end
`,
        js: `
function countWords(train) {
  const MOD = 1000000007;
  let total = 0;                                       //@ begin
  const last = new Array(26).fill(0);                  //@ begin
  for (let i = 0; i < train.length; i++) {
    const letter = train.charCodeAt(i) - 97;
    const made = total + 1, again = last[letter];      //@ make
    total = (total + made - again + MOD) % MOD;        //@ add
    last[letter] = made;                               //@ add
  }
  return total;                                        //@ end
}
`,
        java: `
class Solution {
  static int countWords(String train) {
    final int MOD = 1000000007;
    long total = 0;                                    //@ begin
    long[] last = new long[26];                        //@ begin
    for (char letter : train.toCharArray()) {
      long made = total + 1, again = last[letter - 'a'];  //@ make
      total = (total + made - again + MOD) % MOD;      //@ add
      last[letter - 'a'] = made;                       //@ add
    }
    return (int) total;                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countWords(string train) {
  const int MOD = 1000000007;
  long long total = 0;                                 //@ begin
  vector<long long> last(26, 0);                       //@ begin
  for (char letter : train) {
    long long made = total + 1, again = last[letter - 'a'];  //@ make
    total = (total + made - again + MOD) % MOD;        //@ add
    last[letter - 'a'] = made;                         //@ add
  }
  return total;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts every choice of wagons',
      js: `
function countWords(train) {
  let ways = 1;
  for (let i = 0; i < train.length; i++) ways = (ways * 2) % 1000000007;
  return (ways + 1000000006) % 1000000007;
}
`,
    },
    {
      name: 'Takes off one word for a letter that came before',
      js: `
function countWords(train) {
  const MOD = 1000000007, seen = new Set();
  let total = 0;
  for (const letter of train) {
    total = (2 * total + (seen.has(letter) ? 0 : 1)) % MOD;
    seen.add(letter);
  }
  return total;
}
`,
    },
    {
      name: 'Looks only at the wagon in front',
      js: `
function countWords(train) {
  const MOD = 1000000007;
  let total = 0, before = 0;
  for (let i = 0; i < train.length; i++) {
    const made = total + 1, again = i && train[i] === train[i - 1] ? before : 0;
    total = (total + made - again + MOD) % MOD;
    before = made;
  }
  return total;
}
`,
    },
    {
      name: 'Takes off what the first copy made',
      js: `
function countWords(train) {
  const MOD = 1000000007, first = new Map();
  let total = 0;
  for (const letter of train) {
    const made = total + 1;
    total = (total + made - (first.get(letter) ?? 0) + MOD) % MOD;
    if (!first.has(letter)) first.set(letter, made);
  }
  return total;
}
`,
    },
    {
      name: 'Takes off all words up to the last copy',
      js: `
function countWords(train) {
  const MOD = 1000000007, last = new Map();
  let total = 0;
  for (const letter of train) {
    total = (2 * total + 1 - (last.get(letter) ?? 0) + MOD) % MOD;
    last.set(letter, total);
  }
  return total;
}
`,
    },
    {
      name: 'Lets the remainder fall below 0',
      js: `
function countWords(train) {
  const MOD = 1000000007, last = new Map();
  let total = 0;
  for (const letter of train) {
    const made = total + 1;
    total = (total + made - (last.get(letter) ?? 0)) % MOD;
    last.set(letter, made);
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting choices instead of words', text: 'Two to the power of n counts which wagons stay. Different choices can show the same word as soon as a letter occurs twice, and then the count is too high.', wrong: 'Counts every choice of wagons', shows: { train: 'eeeee' } },
    { title: 'Taking off a single word', text: 'When a letter comes again, not only the word of this one letter repeats. Every word the last copy made comes up again, because all older words still stand in front of the new wagon.', wrong: 'Takes off one word for a letter that came before', shows: { train: 'zoo' } },
    { title: 'Comparing with the wagon in front', text: 'The last copy may be far away. Keep a number for each of the 26 letters and look it up, however many wagons stand in between.', wrong: 'Looks only at the wagon in front', shows: { train: 'tent' } },
    { title: 'Forgetting to write the new number down', text: 'After each wagon the entry of its letter is replaced. If the first number stays, the third copy takes off too little.', wrong: 'Takes off what the first copy made', shows: { train: 'dadad' } },
    { title: 'A negative remainder', text: 'The total is a remainder, so it can be smaller than the number to take off. Add 1,000,000,007 before you divide. Python does this by itself, the other three languages don’t.' },
  ],
  questions: [
    { q: 'How do I count the empty word too?', a: 'Add 1 at the end. Or count it from the start: then the total begins with 1, and each new letter doubles it, less the words that come up again.' },
    { q: 'Which train shows the most words?', a: 'One in which equal letters are as far apart as possible, so the alphabet again and again. Up to 26 wagons all letters can differ, and then there are 2 to the power of n words, less the empty one.' },
    { q: 'What is the difference to substrings?', a: 'A substring is made of neighbours. A train of n wagons has at most n · (n + 1) / 2 of them, and they are counted with other tools, such as a suffix array.' },
    { q: 'How do I find the k-th of these words?', a: 'Count from right to left how many words begin at each wagon, as in the second way. Then walk down letter by letter, and skip whole blocks of words that come before.' },
  ],
  related: ['the-k-th-word-by-crossing-out', 'how-often-is-a-word-hidden', 'ways-to-read-digits-as-letters', 'can-a-text-be-cut-into-words'],
}
