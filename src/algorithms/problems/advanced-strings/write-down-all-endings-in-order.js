const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
// One line of the list: the number of dark letters and what can still be read
const line = (sign, dark) => `${dark} ${sign.slice(dark)}`

export default {
  rank: 6002,
  title: 'Write down all endings in order',
  known: ['suffix array'],
  also: ['sort all suffixes', 'suffix sorting for a short text'],
  level: 'easy',
  sections: ['sorting', 'strings'],
  parts: { 'advanced-strings': 'first-tools', sorting: 'custom-order', strings: 'compare-words' },
  tags: ['sorting', 'suffix array'],
  topics: ['sorting'],
  about: 'Each night one more letter of a neon sign goes dark, from the front on. Sort the nights by what can still be read.',

  task: [
    'A shop has a neon sign with the word `sign`. On the first night all letters are lit. On each night after that one more letter is dark, always the first one that is still lit, until only the last letter is left. So with 0, 1, 2 … dark letters one can read all the endings of the word.',
    'Sort what can be read on these nights as a dictionary would. A text that is the beginning of another one comes before it. Return the numbers of dark letters in this order, not the texts.',
  ],
  call: {
    name: 'nightsInOrder',
    takes: { sign: { type: 'string', label: 'Word on the sign', least: 1, upTo: 1000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { sign: 'tomato' }, out: [3, 2, 5, 1, 4, 0], why: 'In order: “ato”, “mato”, “o”, “omato”, “to”, “tomato”. Here “o” comes before “omato” and “to” before “tomato”, because the shorter one is the beginning of the longer one.' },
    { in: { sign: 'hotel' }, out: [3, 0, 4, 1, 2], why: '“el”, “hotel”, “l”, “otel”, “tel”. The whole word, with 0 dark letters, takes the second place.' },
    { in: { sign: 'eee' }, out: [2, 1, 0], why: '“e”, “ee”, “eee”: each one is the beginning of the next.' },
  ],
  limits: [
    { is: '1 to 1,000 letters', so: 'All endings together have about 500,000 letters. Sorting them with a plain comparison is quick enough.' },
  ],
  hints: [
    'What you can read with i dark letters is the ending that begins at place i, counted from 0. Which numbers do you have to sort then?',
    'Do not sort the texts themselves, or you lose the numbers. Sort the numbers from 0 to n − 1 and compare the endings that belong to them.',
    'Can you do without comparing whole endings? Both lose their first letter, and what is left are two shorter endings again. What if those were sorted already?',
  ],
  asks: {
    views: { sign: { type: 'row', label: 'sign' }, order: { type: 'items', label: 'dark letters and what can be read' } },
    *steps({ sign }) {
      const all = range(0, sign.length), order = [3, 2, 5, 1, 4, 0]
      const draw = (say, dark, cells, tone = {}) => ({ say, sign: { cells: sign, tone: { gone: range(0, dark), good: dark ? range(dark, sign.length) : [] } }, order: { cells: cells.map((d) => line(sign, d)), tone } })
      yield draw('On the first night the whole word is lit: 0 dark letters.', 0, [0], { now: [0] })
      yield draw('Night by night one letter more goes dark. With 3 dark letters one reads “ato”.', 3, all.slice(0, 4), { now: [3] })
      yield draw('After six nights there are six texts, one for each number from 0 to 5.', 5, all, { now: [5] })
      yield draw('In dictionary order “ato” comes first. “to” stands before “tomato”, because “tomato” begins with it.', 0, order, { now: [0], good: [4, 5] })
      yield draw('Asked for are the numbers only: 3, 2, 5, 1, 4, 0.', 0, order, { good: all })
    },
  },
  hidden: [
    { name: 'A single letter', in: { sign: 'x' }, breaks: 'Stopping before the last night. With one letter there is one night, and 0 letters are dark.' },
    { name: 'The short one is the beginning', in: { sign: 'papa' }, breaks: 'Putting the longer text first when one begins the other. “a” comes before “apa”, and “pa” before “papa”.', catches: ['Puts the longer one first when one begins the other'] },
    { name: 'The first letter decides nothing', in: { sign: 'lullaby' }, breaks: 'Sorting by the first letter only. Three of the texts begin with l, and the letter behind it has to decide.', catches: ['Sorts by the first letter only'] },
    { name: 'The place of each night', in: { sign: 'garden' }, breaks: 'Returning for each night its place in the order. Asked for is the other way round: which night stands at each place.', catches: ['Returns the place of each night'] },
    { name: 'Twelve equal letters', in: { sign: 'nnnnnnnnnnnn' }, breaks: 'Comparing only ten letters. Here the texts with ten, eleven and twelve letters differ behind that.', catches: ['Compares ten letters and no more'] },
    { name: '60 letters, one piece again and again', size: 60, make: (r, n) => ({ sign: 'bongo'.repeat(Math.ceil(n / 5)).slice(0, n) }), breaks: 'Stopping a comparison too early. Texts that begin five letters apart agree until the shorter one is over.', catches: ['Compares ten letters and no more', 'Puts the longer one first when one begins the other', 'Sorts by the first letter only', 'Returns the place of each night'] },
    { name: 'Largest size, letters by chance', size: 1000, make: (r, n) => ({ sign: r.word(n, ALPHABET) }), breaks: 'Sorting by the first letter. Each of the 26 letters begins about 38 of the texts.', catches: ['Sorts by the first letter only', 'Returns the place of each night'] },
    { name: 'Largest size, one letter all through', size: 1000, make: (r, n) => ({ sign: 'e'.repeat(n) }), breaks: 'Any shortcut in the comparison. Each text is the beginning of all longer ones, so every comparison runs to the end.', catches: ['Compares ten letters and no more', 'Puts the longer one first when one begins the other'] },
    { name: 'Largest size, two letters', size: 1000, make: (r, n) => ({ sign: r.word(n, 'ab') }), breaks: 'Comparing ten letters only. With two letters many of the 1,000 texts agree for longer than that.', catches: ['Compares ten letters and no more', 'Sorts by the first letter only'] },
    { name: 'Largest size, another letter at the end', size: 1000, make: (r, n) => ({ sign: `${'b'.repeat(n - 1)}a` }), breaks: 'Mixing up the order when only the last letter differs. The a comes first, then the texts from short to long.', catches: ['Compares ten letters and no more'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ sign: r.word(n, r.pick(['ab', 'abc', 'abcdefgh'])) }),
  worst: (n) => ({ sign: 'e'.repeat(n) }),

  approaches: [
    {
      id: 'sort-the-numbers',
      name: 'Sort the numbers by their endings',
      time: 'O(n² · log n)', space: 'O(n)',
      cost: 'Sorting n numbers takes about n · log n comparisons. Each one reads two endings until they differ, which is up to n letters. Python and JavaScript keep all endings as texts of their own, or cut them out for each comparison.',
      idea: [
        'The number of dark letters is the place where the text begins that can still be read. So begin with the list 0, 1, 2 up to n − 1.',
        'Hand this list to the sort of your language, and tell it to compare the endings that belong to two numbers instead of the numbers.',
      ],
      right: 'Each night has one number, and all numbers are in the list from the beginning. Sorting only changes their order. No two endings are equal, because they have different lengths, so there is exactly one right order, and comparing the texts as a dictionary does leads to it.',
      use: 'For texts of a few thousand letters this is all you need, and it is three lines long.',
      views: { sign: { type: 'row', label: 'sign' }, order: { type: 'items', label: 'dark letters and what can be read' } },
      *steps({ sign }) {
        const n = sign.length, order = range(0, n)
        const draw = (tone = {}) => ({ cells: order.map((d) => line(sign, d)), tone })
        yield { at: 'begin', say: `The list begins with the numbers from 0 to ${n - 1}, in the order of the nights.`, vars: {}, sign: { cells: sign }, order: draw() }
        // The library sorts out of sight. Drawn is a simple sort that puts each number where it belongs.
        for (let i = 1; i < n; i++) {
          const dark = order[i], text = sign.slice(dark)
          let at = i
          while (at > 0 && sign.slice(order[at - 1]) > text) at--
          order.splice(i, 1)
          order.splice(at, 0, dark)
          const above = at ? sign.slice(order[at - 1]) : '', below = at < i ? sign.slice(order[at + 1]) : ''
          const where = above && text.startsWith(above) ? `comes behind ${quote(above)}, with which it begins` : above && below ? `belongs between ${quote(above)} and ${quote(below)}` : above ? `comes behind ${quote(above)} and stays at the end` : below.startsWith(text) ? `comes before ${quote(below)}, because it is the beginning of it` : `comes before ${quote(below)}`
          yield { at: 'sort', say: `${quote(text)} ${where}.`, vars: {}, sign: { cells: sign, tone: { gone: range(0, dark), now: range(dark, n) } }, order: draw({ now: [at], good: range(0, i + 1).filter((k) => k !== at) }) }
        }
        yield { at: 'end', say: n === 1 ? 'With one letter there is one night, and 0 letters are dark.' : `All texts are in order. Returned are the numbers ${list(order)}.`, vars: {}, sign: { cells: sign, tone: {} }, order: draw({ good: range(0, n) }) }
        return order
      },
      code: {
        python: `
def nights_in_order(sign):
    nights = range(len(sign))                             #@ begin
    return sorted(nights, key=lambda dark: sign[dark:])   #@ sort end
`,
        js: `
function nightsInOrder(sign) {
  const texts = [...sign].map((_, dark) => sign.slice(dark));  //@ begin
  const nights = texts.map((_, dark) => dark);            //@ begin
  nights.sort((a, b) => (texts[a] < texts[b] ? -1 : 1));  //@ sort
  return nights;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nightsInOrder(String sign) {
    Integer[] nights = new Integer[sign.length()];        //@ begin
    for (int i = 0; i < nights.length; i++) nights[i] = i;  //@ begin
    Arrays.sort(nights, (a, b) -> sign.substring(a).compareTo(sign.substring(b)));  //@ sort
    return Arrays.stream(nights).mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<int> nightsInOrder(const string& sign) {
  vector<int> nights(sign.size());                        //@ begin
  iota(nights.begin(), nights.end(), 0);                  //@ begin
  sort(nights.begin(), nights.end(), [&](int a, int b) {  //@ sort
    return sign.compare(a, string::npos, sign, b, string::npos) < 0;  //@ sort
  });
  return nights;                                          //@ end
}
`,
      },
    },
    {
      id: 'from-the-last-letter-on',
      name: 'Begin with the last letter',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n endings, and each one is led past at most all that are in the list. One look takes a comparison of two letters and of two places, however long the texts are.',
      idea: [
        'Go through the nights backwards. The text “to” is a t with “o” behind it, and “o” is in the list already.',
        'To compare two texts, look at their first letters. If they differ, the order is clear. If they are equal, compare what follows. These are two shorter texts, and where they stand in the list tells which comes first.',
        'So keep the place of each text in the list. Walk down until the next one is larger, and put the new one in there.',
      ],
      right: 'When a text is put in, all shorter endings are in the list, in the right order. If the first letters are equal, the order of the two texts is the order of what follows, and both of these are shorter endings. Nothing stands behind the last letter, and nothing comes before everything else, so it gets the place −1. So each comparison is right, and the list stays sorted.',
      use: 'To see the idea behind the quick ways for long texts: shorter endings that are sorted already help with the longer ones.',
      views: { sign: { type: 'row', label: 'sign' }, order: { type: 'items', label: 'dark letters and what can be read' } },
      *steps({ sign }) {
        const n = sign.length, order = [], place = Array(n + 1).fill(-1)
        const draw = (tone = {}) => ({ cells: order.map((d) => line(sign, d)), tone })
        yield { at: 'begin', say: 'The list is empty. The last night is put in first, and the whole word comes last.', vars: {}, sign: { cells: sign }, order: draw() }
        for (let dark = n - 1; dark >= 0; dark--) {
          let at = 0
          while (at < order.length && (sign[order[at]] < sign[dark] || (sign[order[at]] === sign[dark] && place[order[at] + 1] < place[dark + 1]))) at++
          const twin = order.find((d) => sign[d] === sign[dark]), text = sign.slice(dark)
          const rest = (d) => quote(sign.slice(d + 1)), first = twin !== undefined && place[dark + 1] < place[twin + 1]
          order.splice(at, 0, dark)
          order.forEach((d, i) => { place[d] = i })
          const why = order.length === 1 ? `${quote(text)} is the first text in the list.`
            : twin === undefined ? `${quote(text)}: no other text begins with ${text[0]}, so the letter alone decides.`
              : `${quote(text)} and ${quote(sign.slice(twin))} begin with ${text[0]}. ${twin === n - 1 ? `${quote(text[0])} is over then, so it comes first.` : `Behind it ${first ? rest(dark) : rest(twin)} comes before ${first ? rest(twin) : rest(dark)}.`}`
          yield { at: ['walk', 'put'], say: why, vars: { dark }, sign: { cells: sign, tone: { gone: range(0, dark), now: [dark], good: range(dark + 1, n) } }, order: draw({ now: [at], pair: twin === undefined ? [] : [order.indexOf(twin)] }) }
        }
        yield { at: 'end', say: `The whole word is in the list as well. Returned ${n === 1 ? 'is the number 0' : `are the numbers ${list(order)}`}.`, vars: {}, sign: { cells: sign, tone: {} }, order: draw({ good: range(0, n) }) }
        return order
      },
      code: {
        python: `
def nights_in_order(sign):
    n = len(sign)                                         #@ begin
    order, place = [], [-1] * (n + 1)                     #@ begin
    for dark in range(n - 1, -1, -1):
        mine = (sign[dark], place[dark + 1])              #@ walk
        at = 0                                            #@ walk
        while at < len(order) and (sign[order[at]], place[order[at] + 1]) < mine:  #@ walk
            at += 1                                       #@ walk
        order.insert(at, dark)                            #@ put
        for i in range(at, len(order)):                   #@ put
            place[order[i]] = i                           #@ put
    return order                                          #@ end
`,
        js: `
function nightsInOrder(sign) {
  const order = [];                                       //@ begin
  const place = Array(sign.length + 1).fill(-1);          //@ begin
  const before = (a, b) => (sign[a] === sign[b]           //@ walk
    ? place[a + 1] < place[b + 1]                         //@ walk
    : sign[a] < sign[b]);                                 //@ walk
  for (let dark = sign.length - 1; dark >= 0; dark--) {
    let at = 0;                                           //@ walk
    while (at < order.length && before(order[at], dark)) at++;  //@ walk
    order.splice(at, 0, dark);                            //@ put
    for (let i = at; i < order.length; i++) place[order[i]] = i;  //@ put
  }
  return order;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nightsInOrder(String sign) {
    int n = sign.length(), count = 0;                     //@ begin
    int[] order = new int[n], place = new int[n + 1];     //@ begin
    place[n] = -1;                                        //@ begin
    for (int dark = n - 1; dark >= 0; dark--) {
      int at = count++;                                   //@ walk
      while (at > 0 && before(sign, place, dark, order[at - 1])) {  //@ walk
        order[at] = order[at - 1];                        //@ put
        place[order[at]] = at--;                          //@ put
      }
      order[at] = dark;                                   //@ put
      place[dark] = at;                                   //@ put
    }
    return order;                                         //@ end
  }

  static boolean before(String sign, int[] place, int a, int b) {
    if (sign.charAt(a) != sign.charAt(b)) return sign.charAt(a) < sign.charAt(b);  //@ walk
    return place[a + 1] < place[b + 1];                   //@ walk
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> nightsInOrder(const string& sign) {
  const int n = sign.size();                              //@ begin
  vector<int> order, place(n + 1, -1);                    //@ begin
  auto before = [&](int a, int b) {                       //@ walk
    if (sign[a] != sign[b]) return sign[a] < sign[b];     //@ walk
    return place[a + 1] < place[b + 1];                   //@ walk
  };
  for (int dark = n - 1; dark >= 0; dark--) {
    int at = 0;                                           //@ walk
    while (at < (int)order.size() && before(order[at], dark)) at++;  //@ walk
    order.insert(order.begin() + at, dark);               //@ put
    for (int i = at; i < (int)order.size(); i++) place[order[i]] = i;  //@ put
  }
  return order;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts the longer one first when one begins the other',
      js: `
function nightsInOrder(sign) {
  const key = (dark) => sign.slice(dark) + '~';
  return [...sign].map((_, dark) => dark).sort((a, b) => (key(a) < key(b) ? -1 : 1));
}
`,
    },
    {
      name: 'Sorts by the first letter only',
      js: `
function nightsInOrder(sign) {
  const nights = [...sign].map((_, dark) => dark);
  return nights.sort((a, b) => sign.charCodeAt(a) - sign.charCodeAt(b));
}
`,
    },
    {
      name: 'Returns the place of each night',
      js: `
function nightsInOrder(sign) {
  const nights = [...sign].map((_, dark) => dark);
  nights.sort((a, b) => (sign.slice(a) < sign.slice(b) ? -1 : 1));
  const places = [];
  nights.forEach((dark, place) => { places[dark] = place; });
  return places;
}
`,
    },
    {
      name: 'Compares ten letters and no more',
      js: `
function nightsInOrder(sign) {
  const key = (dark) => sign.slice(dark, dark + 10);
  const nights = [...sign].map((_, dark) => dark);
  return nights.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}
`,
    },
  ],
  mistakes: [
    { title: 'The longer one first', text: 'When one text is the beginning of another, the shorter one comes first, as “to” stands before “tomato” in every dictionary. The comparison of most languages does that by itself. Who compares letter by letter has to think of the end of the shorter one.', wrong: 'Puts the longer one first when one begins the other', shows: { sign: 'papa' } },
    { title: 'The place of each night', text: 'There are two lists that belong together: which night stands at each place, and at which place each night stands. Asked for is the first one. Both hold the numbers from 0 to n − 1, so a mix-up does not catch the eye.', wrong: 'Returns the place of each night', shows: { sign: 'garden' } },
    { title: 'Looking at the first letter only', text: 'Equal first letters decide nothing. Then the second ones have to be compared, then the third ones, until there is a difference or one text is over.', wrong: 'Sorts by the first letter only', shows: { sign: 'lullaby' } },
  ],
  questions: [
    { q: 'What is this list good for?', a: 'It is called a suffix array. All places where a word occurs in the text stand next to each other in it, because these endings begin with the same letters. So a word can be found by halving the list, without reading the text.' },
    { q: 'Can two endings be equal?', a: 'No. They all have different lengths. That is why there is only one right answer, and why it does not matter what the sort does with equal entries.' },
    { q: 'What if the text has a million letters?', a: 'Then comparing whole endings takes too long as soon as pieces repeat. The quick ways sort by the first 1, 2, 4, 8 … letters and use the last round for the next one. That is a question of its own.' },
  ],
  related: ['sort-all-endings-of-a-text', 'find-a-word-in-the-sorted-endings', 'join-numbers-to-the-largest-one'],
}
