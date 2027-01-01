const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const turn = (whole, i) => whole.slice(i) + whole.slice(0, i)
// The places of a text with its sign, in the order of the turns that begin there
const sorted = (whole) => range(0, whole.length).sort((a, b) => (turn(whole, a) < turn(whole, b) ? -1 : 1))

export default {
  rank: 592,
  title: 'Last letters of the sorted turns',
  known: ['Burrows-Wheeler transform'],
  also: ['BWT', 'block-sorting compression', 'sort all rotations of a string'],
  level: 'medium',
  tags: ['suffix array', 'sorting'],
  topics: ['sorting'],
  about: 'Sort all turns of a text and read their last letters downwards. Equal letters come to stand side by side.',

  task: [
    'A telegraph office charges for “aaaa” no more than for two signs, since it goes out as “4a”. Ordinary texts have few such runs. So the office first mixes the letters, in a way that brings equal ones together and that can be undone at the other end.',
    'You get a `text`. Put the sign `$` behind it, which comes before all letters in the dictionary. A turn of the result begins at some place, goes on to the end and then from the front. Sort all turns and return their last letters, from the first line to the last one, as one text.',
  ],
  call: {
    name: 'lastLetters',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 10000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'murmur' }, out: 'rr$uumm', why: 'The sorted turns are “$murmur”, “mur$mur”, “murmur$”, “r$murmu”, “rmur$mu”, “ur$murm” and “urmur$m”. Their last letters are three pairs and the sign.' },
    { in: { text: 'tattoo' }, out: 'otot$ta', why: 'Here no equal letters come together. It works well for texts in which the same pieces return often.' },
    { in: { text: 'ooo' }, out: 'ooo$', why: 'The turns are “$ooo”, “o$oo”, “oo$o” and “ooo$”. Without the sign all of them would be equal.' },
  ],
  limits: [
    { is: '1 to 10,000 letters from a to z', so: 'All turns written out have 100 million letters. That fits into memory just about, but no longer for a text ten times as long.' },
  ],
  hints: [
    'With the sign there are n + 1 turns. For a short text you can write them all down and sort them.',
    'Compare two of the turns letter by letter. The sign stands at a different place in each of them. What happens as soon as you reach it?',
    'So only the part up to the sign counts, and that is an ending of the text. Say an ending begins at place 5. Which letter is the last one of the turn that begins there?',
  ],
  asks: {
    views: { turns: { type: 'grid', label: 'the turns, on the left where they begin' } },
    *steps({ text }) {
      const whole = `${text}$`, n = whole.length, order = sorted(whole)
      const grid = (list, tone = {}) => ({ rows: list.map((i) => [...turn(whole, i)]), left: list.map(String), tone })
      yield { say: 'Put the sign $ behind the text. Line 0 is the text itself, and each line further down begins one letter later.', turns: grid(range(0, n)) }
      yield { say: 'What is cut off at the front goes to the end. So the turn from place 2 is “rmur$mu”.', turns: grid(range(0, n), { pair: [[2, 5], [2, 6]], now: range(0, 5).map((c) => [2, c]) }) }
      yield { say: 'Sort the lines as in a dictionary. The sign comes before all letters.', turns: grid(order) }
      yield { say: 'Read the last column downwards: “rr$uumm”. The two r, the two u and the two m stand side by side.', turns: grid(order, { good: range(0, n).map((r) => [r, n - 1]) }) }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two letters', in: { text: 'ba' }, breaks: 'Code that leaves out the turn that begins with the end mark.' },
    { name: 'Falling letters', in: { text: 'zyxw' }, breaks: 'Code that keeps the turns in the order in which it makes them. Sorted, they stand exactly the other way round.' },
    { name: 'Rising letters', in: { text: 'fghij' }, breaks: 'Code that sorts the end mark behind the letters. It has to come before all of them.' },
    { name: 'One piece three times', in: { text: 'rarara' }, breaks: 'Code that sorts the turns of the text without the sign.', catches: ['Sorts the turns of the text without the sign', 'Sorts by the first letter of each turn only', 'Puts the longer one first if one ending begins the other'] },
    { name: 'Three equal letters come together', in: { text: 'alabama' }, breaks: 'Code that sorts by the first letter of each turn only.', catches: ['Sorts by the first letter of each turn only', 'Puts the longer one first if one ending begins the other'] },
    { name: 'The front would go on well', in: { text: 'abaab' }, breaks: 'Code that puts the longer one first if one ending begins the other.', catches: ['Sorts the turns of the text without the sign', 'Sorts by the first letter of each turn only', 'Puts the longer one first if one ending begins the other'] },
    { name: 'The same words again and again', in: { text: 'shesellsseashellssheshellsseasells' }, breaks: 'Code that sorts the turns of the text without the sign, or that sorts by the first letter of each turn only.', catches: ['Sorts the turns of the text without the sign', 'Sorts by the first letter of each turn only', 'Puts the longer one first if one ending begins the other'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Code that puts the longer one first if one ending begins the other, or that sorts the turns of the text without the sign.', catches: ['Sorts the turns of the text without the sign', 'Sorts by the first letter of each turn only', 'Puts the longer one first if one ending begins the other'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Code that sorts by the first letter of each turn only, or that puts the longer one first if one ending begins the other.', catches: ['Sorts the turns of the text without the sign', 'Sorts by the first letter of each turn only', 'Puts the longer one first if one ending begins the other'] },
  ],
  random(r, n = r.int(1, 7)) {
    if (n <= 20) return { text: r.word(n, r.pick(['ab', 'abc', 'abcd'])) }
    const words = r.list(30, () => r.word(r.int(2, 8), 'abcdefgh'))
    let text = ''
    while (text.length < n) text += r.pick(words)
    return { text: text.slice(0, n) }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'write-all-turns',
      name: 'Write down all turns and sort them',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'There are n + 1 turns with n + 1 letters each. Sorting takes about n log n comparisons, and one of them can run over n letters.',
      idea: 'Do what the task says. Put the sign behind the text, build every turn from two cuts, the part from place i on and the part before it, and sort the list. Then take the last letter of each line.',
      right: 'Each place begins one turn, so none is missing. The sign occurs only once, so no two turns are equal and there is only one order.',
      use: 'For short texts and to check a faster way. A text of a million letters would need a million times a million letters of memory.',
      views: { turns: { type: 'grid', label: 'the turns, on the left where they begin' } },
      *steps({ text }) {
        const whole = `${text}$`, n = whole.length, order = sorted(whole), made = []
        const grid = (list, tone = {}) => ({ rows: range(0, n).map((r) => (r < list.length ? [...turn(whole, list[r])] : Array(n).fill(''))), left: range(0, n).map((r) => String(list[r] ?? '')), tone })
        yield { at: 'sign', say: `Put the sign behind the text: ${quote(whole)}. Wanted are all turns of it, sorted.`, vars: {}, turns: grid([]) }
        for (let i = 0; i < n; i++) {
          made.push(i)
          if (i < 3 || i === n - 1) yield { at: 'turn', say: `The turn from place ${i}: ${i ? `first ${quote(whole.slice(i))}, then what stands before it, ${quote(whole.slice(0, i))}.` : 'that is the whole text with the sign at the end.'}`, vars: { i }, turns: grid(made, { now: range(0, n - i).map((c) => [i, c]), pair: range(n - i, n).map((c) => [i, c]) }) }
        }
        yield { at: 'sort', say: `Sort the lines. ${quote(turn(whole, order[0]))} is first, since the sign comes before all letters.`, vars: {}, turns: grid(order, { now: [[0, 0]] }) }
        const last = order.map((i) => turn(whole, i).at(-1)), same = range(1, n).filter((r) => whole[order[r]] === whole[order[r - 1]] && last[r] === last[r - 1]).at(-1)
        yield { at: 'last', say: `Take the last letter of each line, from top to bottom: ${quote(last.join(''))}.`, vars: {}, turns: grid(order, { good: range(0, n).map((r) => [r, n - 1]) }) }
        if (same) yield { at: 'last', say: `Why do equal ones meet? The last letter stands before the first one in the text. Lines with ${whole[order[same]]} in front are neighbours, and before ${whole[order[same]]} there is often ${last[same]}.`, vars: {}, turns: grid(order, { pair: range(0, n).filter((r) => whole[order[r]] === whole[order[same]]).map((r) => [r, 0]), good: range(0, n).filter((r) => whole[order[r]] === whole[order[same]] && last[r] === last[same]).map((r) => [r, n - 1]) }) }
        return last.join('')
      },
      code: {
        python: `
def last_letters(text):
    whole = text + "$"                                    #@ sign
    turns = [whole[i:] + whole[:i] for i in range(len(whole))]   #@ turn
    turns.sort()                                          #@ sort
    return "".join(turn[-1] for turn in turns)            #@ last
`,
        js: `
function lastLetters(text) {
  const whole = text + '$';                               //@ sign
  const turns = Array.from(whole, (_, i) => whole.slice(i) + whole.slice(0, i));   //@ turn
  turns.sort();                                           //@ sort
  return turns.map((turn) => turn.at(-1)).join('');       //@ last
}
`,
        java: `
import java.util.*;

class Solution {
  static String lastLetters(String text) {
    String whole = text + "$";                            //@ sign
    int n = whole.length();
    String[] turns = new String[n];
    for (int i = 0; i < n; i++) {
      turns[i] = whole.substring(i) + whole.substring(0, i);   //@ turn
    }
    Arrays.sort(turns);                                   //@ sort
    StringBuilder last = new StringBuilder();
    for (String turn : turns) last.append(turn.charAt(n - 1));   //@ last
    return last.toString();
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string lastLetters(const string& text) {
  string whole = text + "$";                              //@ sign
  vector<string> turns;
  for (size_t i = 0; i < whole.size(); i++) {
    turns.push_back(whole.substr(i) + whole.substr(0, i));   //@ turn
  }
  sort(turns.begin(), turns.end());                       //@ sort
  string last;
  for (const string& turn : turns) last += turn.back();   //@ last
  return last;
}
`,
      },
    },
    {
      id: 'letter-before-each-ending',
      name: 'Sort the endings and take the letter before each',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'Sorting the endings takes about log n rounds, each with n numbers to sort. After that one look into the text gives the last letter of a line. No turn is ever written down.',
      idea: [
        'Compare two turns from left to right. The sign stands at a different place in each, so at the latest where one of them has it the two differ. What stands behind the sign never decides anything.',
        'So sorting the turns is the same as sorting the endings of the text, together with the sign. There is a fast way for that, by ranks for 1, 2, 4, 8 letters. It is a problem of its own here, and the code holds it in short form.',
        'And the last letter of a turn? A turn that begins at place i has gone round once and ends right before i. So it is the letter at place i − 1. Only the turn from place 0 ends in the sign.',
      ],
      right: 'Two turns first differ at or before the first sign that comes up in one of them, and up to there they are the same as the two endings. So both orders agree. The letters of a turn from i are those at i, i + 1 and so on around the ring, so the last of them is the one before i.',
      use: 'For long texts. Packing programs work in this way on blocks of some hundred thousand letters.',
      views: { turns: { type: 'grid', label: 'the turns, on the left where they begin' }, text: { type: 'row', label: 'text with the sign' } },
      *steps({ text }) {
        const whole = `${text}$`, n = whole.length, order = sorted(whole), found = Array(n).fill('')
        const line = (i, r) => range(0, n).map((c) => (i + c < n ? whole[i + c] : c === n - 1 ? found[r] : ''))
        const grid = (tone = {}) => ({ rows: order.map(line), left: order.map(String), tone })
        const behind = order.flatMap((i, r) => range(n - i, n).map((c) => [r, c]))
        yield { at: 'sign', say: 'These are the sorted turns. The sign stands in another column in each line, so every comparison is over there at the latest.', vars: {}, turns: { rows: order.map((i) => [...turn(whole, i)]), left: order.map(String), tone: { now: order.map((i, r) => [r, n - 1 - i]), gone: behind } }, text: { cells: whole } }
        yield { at: 'sort', say: 'So what stands behind the sign is not needed for sorting. Leave it out, and the endings of the text remain, sorted by their starts.', vars: {}, turns: grid(), text: { cells: whole } }
        for (const [r, i] of order.entries()) {
          const before = (i + n - 1) % n, c = whole[before]
          found[r] = c
          yield { at: 'before', say: i ? `This turn begins at ${i} and goes round once. So it ends right before ${i}, with the letter at place ${before}: ${c}.` : 'This turn begins at 0. It is the text itself, and it ends in the sign.', vars: { i }, turns: grid({ now: [[r, 0]], good: range(0, r + 1).map((x) => [x, n - 1]) }), text: { cells: whole, at: { i }, tone: { now: [i], good: [before] } } }
        }
        yield { at: 'before', say: `The last column is complete: ${quote(found.join(''))}. The empty places in between were never needed.`, vars: {}, turns: grid({ good: range(0, n).map((r) => [r, n - 1]) }), text: { cells: whole } }
        return found.join('')
      },
      code: {
        python: `
def sort_endings(text):
    n, size = len(text), 1
    rank = [ord(letter) for letter in text]
    while True:
        after = rank[size:] + [0] * size
        keys = [(r * (n + 200) + a) * n + i
                for i, (r, a) in enumerate(zip(rank, after))]
        keys.sort()
        groups, last = 0, -1
        for key in keys:
            groups += key // n != last
            last = key // n
            rank[key % n] = groups
        if groups == n:
            return [key % n for key in keys]
        size *= 2


def last_letters(text):
    whole = text + "$"                                    #@ sign
    order = sort_endings(whole)                           #@ sort
    return "".join(whole[i - 1] for i in order)           #@ before
`,
        js: `
function sortEndings(text) {
  const n = text.length;
  const rank = Array.from(text, (letter) => letter.charCodeAt(0));
  for (let size = 1; ; size *= 2) {
    const keys = rank.map((r, i) => {
      const after = i + size < n ? rank[i + size] : 0;
      return (r * (n + 200) + after) * n + i;
    });
    keys.sort((a, b) => a - b);
    let groups = 0, last = -1;
    for (const key of keys) {
      const pair = Math.floor(key / n);
      if (pair !== last) groups++;
      last = pair;
      rank[key % n] = groups;
    }
    if (groups === n) return keys.map((key) => key % n);
  }
}

function lastLetters(text) {
  const whole = text + '$';                               //@ sign
  const order = sortEndings(whole);                       //@ sort
  return order.map((i) => (i ? whole[i - 1] : '$')).join('');   //@ before
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortEndings(String text) {
    int n = text.length();
    long[] rank = text.chars().asLongStream().toArray(), keys = new long[n];
    for (int size = 1; ; size *= 2) {
      for (int i = 0; i < n; i++) {
        long after = i + size < n ? rank[i + size] : 0;
        keys[i] = (rank[i] * (n + 200) + after) * n + i;
      }
      Arrays.sort(keys);
      long groups = 0, last = -1;
      for (long key : keys) {
        if (key / n != last) groups++;
        last = key / n;
        rank[(int) (key % n)] = groups;
      }
      if (groups == n) break;
    }
    return Arrays.stream(keys).mapToInt(key -> (int) (key % n)).toArray();
  }

  static String lastLetters(String text) {
    String whole = text + "$";                            //@ sign
    int[] order = sortEndings(whole);                     //@ sort
    StringBuilder last = new StringBuilder();
    for (int i : order) last.append(i > 0 ? whole.charAt(i - 1) : '$');   //@ before
    return last.toString();
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> sortEndings(const string& text) {
  long long n = text.size();
  vector<long long> rank(text.begin(), text.end()), keys(n);
  for (int size = 1; ; size *= 2) {
    for (int i = 0; i < n; i++) {
      long long after = i + size < n ? rank[i + size] : 0;
      keys[i] = (rank[i] * (n + 200) + after) * n + i;
    }
    sort(keys.begin(), keys.end());
    long long groups = 0, last = -1;
    for (long long key : keys) {
      if (key / n != last) groups++;
      last = key / n;
      rank[key % n] = groups;
    }
    if (groups == n) break;
  }
  vector<int> order;
  for (long long key : keys) order.push_back(key % n);
  return order;
}

string lastLetters(const string& text) {
  string whole = text + "$";                              //@ sign
  vector<int> order = sortEndings(whole);                 //@ sort
  string last;
  for (int i : order) last += i > 0 ? whole[i - 1] : '$';   //@ before
  return last;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sorts the turns of the text without the sign',
      js: `
function lastLetters(text) {
  const turn = (i) => text.slice(i) + text.slice(0, i);
  const order = Array.from(text, (_, i) => i).sort((a, b) => (turn(a) < turn(b) ? -1 : turn(a) > turn(b) ? 1 : a - b));
  return text.at(-1) + order.map((i) => (i ? text[i - 1] : '$')).join('');
}
`,
    },
    {
      name: 'Sorts by the first letter of each turn only',
      js: `
function lastLetters(text) {
  const whole = text + '$';
  const order = Array.from(whole, (_, i) => i).sort((a, b) => whole.charCodeAt(a) - whole.charCodeAt(b) || a - b);
  return order.map((i) => (i ? whole[i - 1] : '$')).join('');
}
`,
    },
    {
      name: 'Puts the longer one first if one ending begins the other',
      js: `
function lastLetters(text) {
  const key = (i) => text.slice(i) + '~';
  const order = Array.from(text, (_, i) => i).sort((a, b) => (key(a) < key(b) ? -1 : 1));
  return text.at(-1) + order.map((i) => (i ? text[i - 1] : '$')).join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving the sign out of the comparison', text: 'Without the sign an ending goes on at the front of the text, and the order becomes another one. In “abaab” the ending “ab” then reads “ababa” and moves behind “abaab”.', wrong: 'Sorts the turns of the text without the sign', shows: { text: 'abaab' } },
    { title: 'Looking at the first letter only', text: 'Lines with the same first letter are sorted among themselves too, by the second letter, then the third. How many letters it takes depends on the text.', wrong: 'Sorts by the first letter of each turn only', shows: { text: 'murmur' } },
    { title: 'A sign that comes behind the letters', text: 'The sign has to be smaller than every letter. In most tables of characters `$` is, but `~` and `|` are not. Then “mur” would stand behind “murmur”.', wrong: 'Puts the longer one first if one ending begins the other', shows: { text: 'murmur' } },
    { title: 'The letter before place 0', text: 'For the turn from place 0 there is no letter at place −1. Its last letter is the sign. Python counts from the end there and gets the sign by itself; in JavaScript, Java and C++ it needs a case of its own.' },
  ],
  questions: [
    { q: 'Why do equal letters come together?', a: 'The lines are sorted by what follows the last letter. In an English text all lines that begin with “he ” stand in one block, and the letter before “he ” is nearly always t or s. So the last column has a long stretch of t and s there. The more often the same pieces return, the longer the runs.' },
    { q: 'How do you get the text back?', a: 'From the last letters alone, and that is the surprising part. The next problem of this group is about it.' },
    { q: 'Is the result shorter than the text?', a: 'No, it has the same letters and one sign more. It is only easier to pack: a run becomes one letter and a number. The program bzip2 works like this, with blocks of up to 900,000 letters.' },
    { q: 'Can I do without the sign?', a: 'Yes, if you also pass on in which line the text itself stands. Without either it cannot be undone: “ab” and “ba” have the same turns and so the same last letters.' },
    { q: 'What else is it used for?', a: 'For searching. With the last letters and a few counts a word can be looked up in the packed text without unpacking it. Programs that compare the DNA of a patient with the whole human genome do this.' },
  ],
  related: ['text-from-the-last-letters-of-its-turns', 'sort-all-endings-of-a-text', 'shorten-runs-of-letters', 'first-turn-in-the-dictionary'],
}
