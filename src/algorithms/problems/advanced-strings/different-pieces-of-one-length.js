const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const plain = (js) => js.replace(/ *\/\/@.*$/gm, '')
const SMALL = 'abcdefghijklmnopqrstuvwxyz'
// The words of Fibonacci: a, ab, aba, abaab ... They repeat themselves everywhere and still never fall into a fixed turn.
const fibonacci = (n) => { let [a, b] = ['a', 'ab']; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }

const SET = `
function differentPictures(flags, k) {
  const cards = new Set();                                //@ begin
  for (let i = 0; i + k <= flags.length; i++) {
    const picture = flags.slice(i, i + k);                //@ look
    cards.add(picture);                                   //@ look
  }
  return cards.size;                                      //@ end
}
`

export default {
  rank: 6009,
  title: 'Different pieces of one length',
  known: ['distinct substrings of length k'],
  also: ['count distinct substrings of size k', 'number of different k-mers', 'different windows of a string'],
  level: 'easy',
  sections: ['hashing', 'sliding-window'],
  parts: { 'advanced-strings': 'first-tools', hashing: 'duplicates-and-sets', 'sliding-window': 'fixed-size' },
  tags: ['hash set', 'sliding window', 'string matching'],
  topics: ['hash-tables', 'searching'],
  about: 'Through a frame one sees k flags of a long line at a time. How many different pictures can appear in the frame?',

  task: [
    'Along the wall of a harbour hangs a long line of signal flags. In the text `flags` each kind of flag is a small letter. A sailor learns them with a wooden frame through which he sees exactly `k` flags that hang side by side. He holds it at every place where it is full, and for each picture that he has not had yet he writes a card.',
    'Return how many cards he has at the end. If the line has fewer than `k` flags, the frame is never full, and he writes none.',
  ],
  call: {
    name: 'differentPictures',
    takes: {
      flags: { type: 'string', label: 'Flags', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      k: { type: 'int', label: 'Flags in the frame', min: 1, max: 50, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { flags: 'banaban', k: 2 }, out: 4, why: 'The frame shows ba, an, na, ab, ba and an. The last two have cards already, so there are four.' },
    { in: { flags: 'rrrgrrr', k: 3 }, out: 4, why: 'The pictures are rrr, rrg, rgr, grr and once more rrr. Four of them are different.' },
    { in: { flags: 'sos', k: 5 }, out: 0, why: 'Only three flags hang there, so a frame for five is never full.' },
  ],
  limits: [
    { is: 'A line of 1 to 100,000 flags', so: 'Comparing each picture with all earlier cards can be 5 billion comparisons.' },
    { is: '1 to 50 flags in the frame', so: 'All pictures together have at most 5 million letters, so they can be written down.' },
  ],
  hints: [
    'With n flags, which is the last place at which a frame for k flags is still full? Count the places from 0.',
    'For each picture you have to know whether there is a card for it already. Going through all cards each time takes too long when there are many.',
    'A set answers this question at once, and it keeps every text only once. At the end its size is the answer.',
  ],
  asks: {
    views: { flags: { type: 'row', label: 'flags', index: false }, cards: { type: 'items', label: 'cards' } },
    *steps({ flags, k }) {
      const show = (say, i, cards, tone) => ({ say, flags: { cells: flags, span: { frame: [i, i + k - 1] } }, cards: { cells: cards, tone } })
      yield show('The frame shows two flags. The first picture is ba, and the sailor writes a card for it.', 0, ['ba'], { now: [0] })
      yield show('One flag further he sees an, then na, then ab. All of them are new.', 3, ['ba', 'an', 'na', 'ab'], { now: [1, 2, 3] })
      yield show('Now ba comes again. There is a card for it, so no new one is written.', 4, ['ba', 'an', 'na', 'ab'], { pair: [0] })
      yield show('The last picture is an, and it is known as well. There are 4 cards.', 5, ['ba', 'an', 'na', 'ab'], { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'One flag', in: { flags: 'w', k: 1 }, breaks: 'Running over the places with `<` where `<=` is needed. The first place is the last one here.', catches: ['Forgets the last place'] },
    { name: 'The frame is too wide', in: { flags: 'keel', k: 9 }, breaks: 'Cutting out what is left of the line and taking it for a picture, or returning a number below zero.', catches: ['Takes pictures that are not full', 'Counts the places'] },
    { name: 'The frame is as wide as the line', in: { flags: 'mast', k: 4 }, breaks: 'Forgetting the only place there is.', catches: ['Forgets the last place'] },
    { name: 'Something new at the very end', in: { flags: 'ababac', k: 2 }, breaks: 'Stopping one place too early. The picture ac is only at the end of the line.', catches: ['Forgets the last place'] },
    { name: 'The same flags in another order', in: { flags: 'stoptops', k: 4 }, breaks: 'Asking only which flags are in the frame. “stop” and “tops” have the same ones and are two pictures.', catches: ['Does not look at the order'] },
    { name: 'Equal flags all the way', in: { flags: 'yyyyyyyy', k: 3 }, breaks: 'Counting places. There are six of them, and all show the same.', catches: ['Counts the places'] },
    { name: 'Pictures that overlap', in: { flags: 'abcabcab', k: 3 }, breaks: 'Moving the frame on by its whole width. Then bca and cab are never seen.', catches: ['Moves the frame by its whole width'] },
    { name: '300 flags of two kinds', size: 300, make: (r, n) => ({ flags: r.word(n, 'ab'), k: 4 }), breaks: 'Losing a picture on the way. Of the 16 that are possible nearly all come.', catches: ['Does not look at the order'] },
    { name: 'Largest size, nearly all different', size: 100000, make: (r, n) => ({ flags: r.word(n, SMALL), k: Math.min(50, n) }), breaks: 'Going through all cards for each picture. There are nearly 100,000 of them in the end.', catches: ['a-list-of-cards'] },
    { name: 'Largest size, two kinds of flags', size: 100000, make: (r, n) => ({ flags: r.word(n, 'ab'), k: Math.min(30, n) }), breaks: 'Going through all cards for each picture. With thirty flags in the frame hardly any picture comes twice.', catches: ['a-list-of-cards', 'Moves the frame by its whole width'] },
    { name: 'Largest size, one kind of flag', size: 100000, make: (r, n) => ({ flags: 'a'.repeat(n), k: Math.min(50, n) }), want: () => 1, breaks: 'Counting places instead of pictures. All 99,951 places show the same.', catches: ['Counts the places'] },
    { name: 'Largest size, always nearly the same', size: 100000, make: (r, n) => ({ flags: fibonacci(n), k: Math.min(50, n) }), breaks: 'Forgetting pictures between two that are equal. This line repeats itself everywhere, but never with a fixed step.', catches: ['Counts the places'] },
  ],
  random(r, n = r.int(1, 8)) {
    return { flags: r.word(n, r.pick(['ab', 'ab', 'abc'])), k: n > 10 ? r.int(1, 50) : r.chance(0.12) ? n + r.int(1, 2) : r.int(1, Math.max(1, Math.min(4, n))) }
  },

  approaches: [
    {
      id: 'a-list-of-cards',
      name: 'Look through all cards each time',
      time: 'O(n² · k)', space: 'O(n · k)', growth: false,
      cost: 'For each of up to n pictures all cards written so far are read, and two pictures of k flags are compared. If nearly all are different, 100,000 flags make 5 billion comparisons.',
      idea: [
        'Hold the frame at place 0, 1, 2 and so on, as long as it is full. The last place is n − k.',
        'At each place go through the cards. If one shows the same picture, nothing is to do. If none does, write a new card. At the end count them.',
      ],
      right: 'A card is written only when no equal one is there, so there are never two with the same picture. And each picture of the line gets one, at the first place where it comes.',
      use: 'When only a few pictures can be different, for example with a small frame and two kinds of flags. Then the list stays short.',
      views: { flags: { type: 'row', label: 'flags' }, cards: { type: 'items', label: 'list of cards' } },
      *steps({ flags, k }) {
        const cards = []
        yield { at: 'begin', say: k > flags.length ? `The frame needs ${k} flags, and there are only ${flags.length}.` : `The frame is full from place 0 to place ${flags.length - k}. There is no card yet.`, vars: {}, flags: { cells: flags }, cards: { cells: [] } }
        for (let i = 0; i + k <= flags.length; i++) {
          const picture = flags.slice(i, i + k), at = cards.indexOf(picture), before = cards.length
          if (at < 0) cards.push(picture)
          yield { at: ['look', ...(at < 0 ? ['write'] : [])], say: at < 0 ? `${quote(picture)}: ${before ? `${before} ${before === 1 ? 'card is' : 'cards are'} read, none shows it. It gets a card.` : 'the first picture gets the first card.'}` : `${quote(picture)}: card ${at + 1} shows the same. Nothing is written.`, vars: { i, picture }, flags: { cells: flags, span: { frame: [i, i + k - 1] }, tone: {} }, cards: { cells: [...cards], tone: at < 0 ? { good: [before], gone: range(0, before) } : { pair: [at], gone: range(0, at) } } }
        }
        yield { at: 'end', say: `${cards.length} ${cards.length === 1 ? 'card has' : 'cards have'} been written.`, vars: {}, flags: { cells: flags, tone: {} }, cards: { cells: [...cards], tone: { good: range(0, cards.length) } } }
        return cards.length
      },
      code: {
        python: `
def different_pictures(flags, k):
    cards = []                                            #@ begin
    for i in range(len(flags) - k + 1):
        picture = flags[i:i + k]                          #@ look
        if picture not in cards:                          #@ look
            cards.append(picture)                         #@ write
    return len(cards)                                     #@ end
`,
        js: `
function differentPictures(flags, k) {
  const cards = [];                                       //@ begin
  for (let i = 0; i + k <= flags.length; i++) {
    const picture = flags.slice(i, i + k);                //@ look
    if (!cards.includes(picture)) {                       //@ look
      cards.push(picture);                                //@ write
    }
  }
  return cards.length;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int differentPictures(String flags, int k) {
    List<String> cards = new ArrayList<>();               //@ begin
    for (int i = 0; i + k <= flags.length(); i++) {
      String picture = flags.substring(i, i + k);         //@ look
      if (!cards.contains(picture)) {                     //@ look
        cards.add(picture);                               //@ write
      }
    }
    return cards.size();                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int differentPictures(const string& flags, int k) {
  vector<string> cards;                                   //@ begin
  const int n = flags.size();
  for (int i = 0; i + k <= n; i++) {
    const string picture = flags.substr(i, k);            //@ look
    if (find(cards.begin(), cards.end(), picture) == cards.end()) {  //@ look
      cards.push_back(picture);                           //@ write
    }
  }
  return cards.size();                                    //@ end
}
`,
      },
    },
    {
      id: 'a-set-of-cards',
      name: 'Keep the pictures in a set',
      time: 'O(n · k)', space: 'O(n · k)', growth: false,
      cost: 'At each place k flags are read twice: once to cut the picture out, once to find its box in the set. For the largest input that is about 10 million letters.',
      idea: [
        'A set keeps every text only once. To put something in, it makes a number of the text, looks into the box with this number, and compares only with what is in there.',
        'So put the picture of each place into the set and do not ask whether it is known. At the end the size of the set is the number of cards.',
      ],
      right: 'The frame is held at each place from 0 to n − k, so every picture of the line goes into the set, and nothing else does. Equal pictures count once there, and different ones are kept apart even when they share a box, because the texts themselves are compared.',
      use: 'Whenever the question is how many different things there are: words of a book, visitors of a day, pieces of a text. For very long pieces one keeps only a number for each, its fingerprint.',
      views: { flags: { type: 'row', label: 'flags' }, cards: { type: 'set', label: 'set of pictures' } },
      *steps({ flags, k }) {
        const cards = new Set()
        yield { at: 'begin', say: k > flags.length ? `There is no place for a frame of ${k} flags. The set stays empty.` : `An empty set, and ${flags.length - k + 1} ${flags.length === k ? 'place' : 'places'} for the frame.`, vars: {}, flags: { cells: flags }, cards: { cells: [] } }
        for (let i = 0; i + k <= flags.length; i++) {
          const picture = flags.slice(i, i + k), known = cards.has(picture)
          cards.add(picture)
          yield { at: 'look', say: known ? `${quote(picture)} is in the set already. It does not change.` : `${quote(picture)} is new to the set. It holds ${cards.size} now.`, vars: { i, picture }, flags: { cells: flags, span: { frame: [i, i + k - 1] }, tone: {} }, cards: { cells: [...cards], tone: { [known ? 'pair' : 'good']: [picture] } } }
        }
        yield { at: 'end', say: `The size of the set is the answer: ${cards.size}.`, vars: {}, flags: { cells: flags, tone: {} }, cards: { cells: [...cards], tone: { good: [...cards] } } }
        return cards.size
      },
      code: {
        python: `
def different_pictures(flags, k):
    cards = set()                                         #@ begin
    for i in range(len(flags) - k + 1):
        picture = flags[i:i + k]                          #@ look
        cards.add(picture)                                #@ look
    return len(cards)                                     #@ end
`,
        js: SET,
        java: `
import java.util.*;

class Solution {
  static int differentPictures(String flags, int k) {
    Set<String> cards = new HashSet<>();                  //@ begin
    for (int i = 0; i + k <= flags.length(); i++) {
      String picture = flags.substring(i, i + k);         //@ look
      cards.add(picture);                                 //@ look
    }
    return cards.size();                                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

int differentPictures(const string& flags, int k) {
  unordered_set<string> cards;                            //@ begin
  const int n = flags.size();
  for (int i = 0; i + k <= n; i++) {
    const string picture = flags.substr(i, k);            //@ look
    cards.insert(picture);                                //@ look
  }
  return cards.size();                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts the places', js: 'function differentPictures(flags, k) {\n  return flags.length - k + 1;\n}' },
    { name: 'Forgets the last place', js: plain(SET).replace('i + k <= flags.length', 'i + k < flags.length') },
    { name: 'Takes pictures that are not full', js: plain(SET).replace('i + k <= flags.length', 'i < flags.length') },
    { name: 'Moves the frame by its whole width', js: plain(SET).replace('i++', 'i += k') },
    { name: 'Does not look at the order', js: plain(SET).replace('flags.slice(i, i + k)', "[...flags.slice(i, i + k)].sort().join('')") },
  ],
  mistakes: [
    { title: 'Counting places instead of pictures', text: 'There are n − k + 1 places for the frame, but the same picture may come at several of them. And when the frame is wider than the line by two flags or more, this number is below zero.', wrong: 'Counts the places', shows: { flags: 'gogogo', k: 2 } },
    { title: 'Leaving out the last place', text: 'The last place is n − k, and it belongs to the loop. With `i + k < n` the picture at the end of the line is never looked at, and that is noticed only when it comes nowhere else.', wrong: 'Forgets the last place', shows: { flags: 'aab', k: 2 } },
    { title: 'Pictures that hang over the end', text: 'Python and JavaScript cut out a shorter piece without a word when the line is at its end. So a loop over all n places puts pieces with fewer than k flags into the set.', wrong: 'Takes pictures that are not full', shows: { flags: 'tip', k: 2 } },
    { title: 'Sorting the flags of a picture', text: 'Sorting is right when the order does not count, as for words with the same letters. Here “tar” and “rat” look different in the frame, so they need two cards.', wrong: 'Does not look at the order', shows: { flags: 'otto', k: 2 } },
  ],
  questions: [
    { q: 'How many different pictures can there be at most?', a: 'Never more than there are places, n − k + 1, and never more than there are texts of k letters. With two kinds of flags and k = 3 that is 8, however long the line is.' },
    { q: 'What if k is very large?', a: 'Then the pictures themselves get heavy: with 100,000 flags and k = 50,000 they would have 2.5 billion letters. One keeps a number for each picture instead, its fingerprint, and gets the next one from the last with a few steps.' },
    { q: 'How would I count the pictures that come only once?', a: 'Take a map from each picture to its number of places instead of the set. At the end count the entries with a 1.' },
    { q: 'Where is this question used?', a: 'Programs that read genes cut them into all pieces of k letters and count the different ones. From their number they guess how long the whole is, and mistakes in reading show up as pieces that come only once.' },
  ],
  related: ['how-many-different-pieces', 'fingerprints-of-all-windows', 'count-windows-of-k-different-letters', 'wrong-letters-at-every-place', 'shortest-text-that-does-not-occur'],
}
