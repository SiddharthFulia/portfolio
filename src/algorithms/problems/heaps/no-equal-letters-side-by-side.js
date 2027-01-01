const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const countsOf = (text) => { const counts = new Map(); for (const c of [...text].sort()) counts.set(c, (counts.get(c) ?? 0) + 1); return counts }
const times = (n) => ['', 'once', 'twice'][n] ?? `${n} times`
const sorted = (text) => [...text].sort().join('')

export default {
  rank: 262,
  title: 'No equal letters side by side',
  also: ['reorganize string', 'rearrange characters so that no two adjacent are equal'],
  level: 'medium',
  sections: ['greedy'],
  tags: ['heap', 'greedy', 'counting'],
  topics: ['heaps', 'greedy-knapsack'],
  about: 'Rearrange the letters of a word so that no two equal ones are neighbours, or find out that it cannot be done.',

  task: [
    'Beads are to be threaded in a row. `word` names them, each letter is a colour. Two beads of the same colour must not touch, and every bead has to be used.',
    'Return a row that follows the rule. Usually there are several, and each of them counts. If there is none, return the empty text.',
  ],
  call: {
    name: 'threadBeads',
    takes: { word: { type: 'string', label: 'Beads', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  same(got, want, { word }) {
    const can = Math.max(...countsOf(word).values()) <= Math.ceil(word.length / 2)
    if (!can) return got === ''
    if (typeof got !== 'string' || got.length !== word.length || sorted(got) !== sorted(word)) return false
    for (let i = 1; i < got.length; i++) if (got[i] === got[i - 1]) return false
    return true
  },
  examples: [
    { in: { word: 'success' }, out: 'scsusec', why: 'Three s, two c, one u and one e are all there, and no letter stands beside its own kind. Other rows are right as well.' },
    { in: { word: 'ooops' }, out: 'oposo', why: 'Three o in a row of five just fit: at both ends and in the middle.' },
    { in: { word: 'hmmmm' }, out: '', why: 'One h can keep only two m apart. With four of them two always touch.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'The number of orders has hundreds of thousands of digits. Trying them is out of the question.' },
    { is: 'Only the 26 small letters', so: 'A list of 26 counts says all there is to know about the word.', met: ({ word }) => new Set(word).size === 26 },
  ],
  hints: [
    'Which letter causes the trouble, a rare one or a frequent one? So which one should be used up first?',
    'If you always thread the most frequent colour, what stops you from doing that twice in a row? And which colour comes in between?',
    'Two places that are both even are never neighbours. How many beads of one colour can you place that way, and what does that say about when it is impossible?',
  ],
  asks: {
    views: { word: { type: 'row', label: 'beads as they came' }, row: { type: 'row', label: 'threaded' } },
    *steps({ word }) {
      const draw = (say, tone = {}, row = '', mark = {}) => ({ say, word: { cells: word, tone }, row: { cells: row, tone: mark } })
      yield draw('Seven beads, each letter is a colour. All of them are to be threaded in a row.')
      yield draw('As they came, c touches c and s touches s. That is not allowed.', { bad: [2, 3, 5, 6] })
      yield draw('In this row nobody touches its own colour, and all seven beads are used. It is a right answer.', {}, 'scsusec', { good: range(0, 7) })
      yield draw('This one is right too. Any row that follows the rule counts.', {}, 'csescsu', { good: range(0, 7) })
      yield draw('This one is wrong: no two equal letters touch, but one s and one c were left out.', {}, 'scsue', { bad: range(0, 5) })
    },
  },
  cases: [
    { name: 'One bead', in: { word: 'k' } },
    { name: 'Two equal beads', in: { word: 'ee' } },
    { name: 'Right from the start', in: { word: 'abcab' } },
    { name: 'All equal ones at the end', in: { word: 'abccc' } },
    { name: 'One too many of one colour', in: { word: 'aabbbbb' } },
    { name: 'Exactly half of one colour', in: { word: 'abbbcd' } },
    { name: 'The frequent one is in the middle', in: { word: 'mnnno' } },
    { name: 'Two colours, equally many', in: { word: 'yyyxxx' } },
    { name: 'All colours twice', in: { word: 'aabbccdd' } },
    { name: 'The whole alphabet', in: { word: 'abcdefghijklmnopqrstuvwxyzz' } },
  ],
  large: [100000],
  random(r, n = null) {
    if (n) return { word: r.word(n, r.pick(['abcdefghijklmnopqrstuvwxyz', 'aaaabcde'])) }
    return { word: r.word(r.int(1, 9), r.pick(['ab', 'aab', 'aabc', 'abc', 'abcd'])) }
  },
  worst: (n) => ({ word: 'z'.repeat(Math.ceil(n / 2)) + 'abcdefg'.repeat(n).slice(0, Math.floor(n / 2)) }),

  approaches: [
    {
      id: 'try-and-take-back',
      name: 'Try each letter, take it back when stuck',
      time: 'O(aⁿ)', space: 'O(n)',
      cost: 'At each of the n places up to a different letters are tried. When a frequent letter is left over at the end, a long part of the row is tried again and again.',
      idea: [
        'Fill the places from left to right. At each place try the letters that are still there, in the order of the alphabet, and leave out the one that was used just before.',
        'If no letter fits, the row is stuck. Take back the last letter and try the next one in its place. If all are tried at the first place, there is no answer.',
      ],
      right: 'Every row that follows the rule is built letter by letter somewhere among these tries, because at each place all allowed letters get their turn. So if there is one, it is found, and if none is found, there is none.',
      use: 'For very short words, or to list all rows. For the question as asked it is far too slow.',
      views: { left: { type: 'map', label: 'letters that are left' }, row: { type: 'row', label: 'row so far' } },
      *steps({ word }) {
        const left = countsOf(word), row = [], letters = [...left.keys()], n = word.length
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { place: row.length }, left: { pairs: left, tone: { gone: letters.filter((c) => !left.get(c)), ...tone } }, row: { cells: row, tone: mark } })
        let shown = 0
        yield draw('count', `Looked for is one row of all ${n === 1 ? 'one bead' : `${n} beads`} in which no two equal ones touch. Count the letters and begin at place 0.`)
        function* fill() {
          if (row.length === n) return true
          const last = row.at(-1), fits = letters.filter((c) => left.get(c) && c !== last), place = row.length
          if (!fits.length && ++shown < 60) yield draw('back', `Stuck at place ${place}: only ${last} is left, and ${last} stands just before. Take back the last letter.`, { bad: [last] }, { bad: [place - 1] })
          for (const [k, c] of fits.entries()) {
            left.set(c, left.get(c) - 1); row.push(c)
            if (++shown < 60) yield draw('try', `Place ${place}: ${k ? `the row did not work out with ${fits[k - 1]}, so try ${c}` : last && left.get(last) && last < c ? `${last} may not follow itself, so try ${c}` : `try ${c}, the first letter that is left${last ? ' and allowed' : ''}`}.`, { now: [c] }, { now: [place] })
            if (yield* fill()) return true
            row.pop(); left.set(c, left.get(c) + 1)
          }
          return false
        }
        const found = yield* fill()
        yield draw('end', found ? 'All beads are threaded, and no two equal ones touch. This row is an answer.' : 'Every way was tried and all of them got stuck. There is no such row, so the answer is the empty text.', {}, { good: range(0, row.length) })
        return found ? row.join('') : ''
      },
      code: {
        python: `
def thread_beads(word):
    left = {letter: word.count(letter) for letter in sorted(set(word))}   #@ count
    row = []

    def fill():
        if len(row) == len(word):
            return True
        for letter in left:
            if left[letter] > 0 and row[-1:] != [letter]:     #@ try
                left[letter] -= 1                             #@ try
                row.append(letter)                            #@ try
                if fill():
                    return True
                row.pop()                                     #@ back
                left[letter] += 1                             #@ back
        return False

    return "".join(row) if fill() else ""                     #@ end
`,
        js: `
function threadBeads(word) {
  const left = new Map();
  for (const letter of [...word].sort()) {                    //@ count
    left.set(letter, (left.get(letter) ?? 0) + 1);            //@ count
  }
  const row = [];
  const fill = () => {
    if (row.length === word.length) return true;
    for (const letter of left.keys()) {
      if (left.get(letter) > 0 && row[row.length - 1] !== letter) {   //@ try
        left.set(letter, left.get(letter) - 1);               //@ try
        row.push(letter);                                     //@ try
        if (fill()) return true;
        row.pop();                                            //@ back
        left.set(letter, left.get(letter) + 1);               //@ back
      }
    }
    return false;
  };
  return fill() ? row.join('') : '';                          //@ end
}
`,
        java: `
class Solution {
  static String threadBeads(String word) {
    int[] left = new int[26];
    for (char letter : word.toCharArray()) left[letter - 'a']++;   //@ count
    char[] row = new char[word.length()];
    return fill(left, row, 0) ? new String(row) : "";         //@ end
  }

  static boolean fill(int[] left, char[] row, int place) {
    if (place == row.length) return true;
    for (char letter = 'a'; letter <= 'z'; letter++) {
      if (left[letter - 'a'] > 0 && (place == 0 || row[place - 1] != letter)) {   //@ try
        left[letter - 'a']--;                                 //@ try
        row[place] = letter;                                  //@ try
        if (fill(left, row, place + 1)) return true;
        left[letter - 'a']++;                                 //@ back
      }
    }
    return false;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool fill(vector<int>& left, string& row, size_t length) {
  if (row.size() == length) return true;
  for (char letter = 'a'; letter <= 'z'; letter++) {
    if (left[letter - 'a'] > 0 && (row.empty() || row.back() != letter)) {   //@ try
      left[letter - 'a']--;                                   //@ try
      row.push_back(letter);                                  //@ try
      if (fill(left, row, length)) return true;
      row.pop_back();                                         //@ back
      left[letter - 'a']++;                                   //@ back
    }
  }
  return false;
}

string threadBeads(const string& word) {
  vector<int> left(26, 0);
  for (char letter : word) left[letter - 'a']++;              //@ count
  string row;
  return fill(left, row, word.size()) ? row : "";             //@ end
}
`,
      },
    },
    {
      id: 'most-frequent-other-letter',
      name: 'Always the most frequent other letter',
      time: 'O(n log a)', space: 'O(n)',
      cost: 'Each of the n beads takes one letter off the heap and puts one back. The heap holds at most a = 26 letters, the row all n beads.',
      idea: [
        'Only a frequent letter can be left over at the end. So thread the letter of which **most are left**, as early as possible. The one used just before is not allowed and has to sit out one round.',
        'A heap has the letter with the highest count on top. Take it, thread it, and hold it back. After the next bead it goes into the heap again, with a count that is one lower.',
      ],
      right: 'A rest of beads can only fail when one letter fills more than half of it. The letter nearest to that is the most frequent one. If it is allowed, it is threaded now and its count falls together with the rest. If it is not allowed, it was threaded one bead ago, so its count has just gone down. No letter that began with at most half, rounded up, can therefore get ahead of the rest. So the heap runs empty early only if one letter had too many from the start.',
      use: 'When letters keep coming in, or when a letter has to sit out more than one round: then a queue holds back several of them.',
      views: { heap: { type: 'heap', label: 'letters and how many are left' }, held: { type: 'set', label: 'sits out this round' }, row: { type: 'row', label: 'row so far' } },
      *steps({ word }) {
        const left = countsOf(word), heap = [], row = []
        let held = null
        const more = (a, b) => left.get(a) > left.get(b) || (left.get(a) === left.get(b) && a < b)
        const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }
        const push = (c) => { let i = heap.push(c) - 1; while (i > 0 && more(heap[i], heap[(i - 1) >> 1])) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) heap[0] = last; for (let i = 0; ;) { const kid = [2 * i + 1, 2 * i + 2].filter((k) => k < heap.length).sort((a, b) => (more(heap[a], heap[b]) ? -1 : 1))[0]; if (kid === undefined || more(heap[i], heap[kid])) return top; swap(i, kid); i = kid } }
        const name = (c) => `${c} ${left.get(c)}`
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { held: held ?? 'none' }, heap: { cells: heap.map(name), tone }, held: { cells: held ? [name(held)] : [], tone: { bad: held ? [name(held)] : [] } }, row: { cells: row, tone: mark } })
        for (const c of left.keys()) push(c)
        yield draw('count', `Looked for is a row without equal neighbours. The heap has the letter on top of which most are left: ${heap[0]}, ${times(left.get(heap[0]))}.`, { now: [0] })
        while (heap.length) {
          const c = pop(), back = held
          row.push(c)
          if (back) push(back)
          left.set(c, left.get(c) - 1)
          held = left.get(c) ? c : null
          yield draw(back ? ['thread', 'again'] : 'thread', `The top is ${c}. Thread it.${held ? ` ${c} sits out now, with ${left.get(c)} left` : ` That was the last ${c}`}${back ? `, and ${back} may play again` : ''}.${back && heap.length ? ` The top is ${heap[0]}.` : ''}`, back ? { good: [heap.indexOf(back)] } : {}, { now: [row.length - 1] })
        }
        const ok = row.length === word.length
        yield draw(ok ? 'end' : ['stuck', 'end'], ok ? 'The heap is empty and all beads are threaded. No letter could follow itself, because it always sat out one round.' : `The heap is empty, but ${left.get(held)} ${held} ${left.get(held) === 1 ? 'is' : 'are'} left over and may not follow ${held}. There is no such row, so the answer is the empty text.`, {}, ok ? { good: range(0, row.length) } : { bad: [row.length - 1] })
        return ok ? row.join('') : ''
      },
      code: {
        python: `
import heapq
from collections import Counter

def thread_beads(word):
    heap = [(-count, letter) for letter, count in Counter(word).items()]   #@ count
    heapq.heapify(heap)                                 #@ count
    row, held = [], None
    while heap:                                         #@ stuck
        count, letter = heapq.heappop(heap)             #@ thread
        row.append(letter)                              #@ thread
        if held:                                        #@ thread
            heapq.heappush(heap, held)                  #@ again
        held = (count + 1, letter) if count < -1 else None   #@ thread
    return "".join(row) if len(row) == len(word) else ""     #@ end
`,
        js: `
function threadBeads(word) {
  const counts = new Map(), heap = [], row = [];
  for (const letter of word) counts.set(letter, (counts.get(letter) ?? 0) + 1);   //@ count
  for (const [letter, count] of counts) push(heap, [count, letter]);              //@ count
  let held = null;
  while (heap.length) {                                 //@ stuck
    const [count, letter] = pop(heap);                  //@ thread
    row.push(letter);                                   //@ thread
    if (held) push(heap, held);                         //@ again
    held = count > 1 ? [count - 1, letter] : null;      //@ thread
  }
  return row.length === word.length ? row.join('') : '';   //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i][0] > heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] > heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] <= heap[i][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static String threadBeads(String word) {
    int[] counts = new int[26];
    for (char letter : word.toCharArray()) counts[letter - 'a']++;       //@ count
    PriorityQueue<Integer> heap = new PriorityQueue<>((a, b) -> counts[b] - counts[a]);
    for (int i = 0; i < 26; i++) if (counts[i] > 0) heap.add(i);         //@ count
    StringBuilder row = new StringBuilder();
    int held = -1;
    while (!heap.isEmpty()) {                           //@ stuck
      int letter = heap.poll();                         //@ thread
      row.append((char) ('a' + letter));                //@ thread
      if (held >= 0) heap.add(held);                                     //@ again
      counts[letter]--;
      held = counts[letter] > 0 ? letter : -1;                           //@ thread
    }
    return row.length() == word.length() ? row.toString() : "";          //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

string threadBeads(const string& word) {
  vector<int> counts(26, 0);
  for (char letter : word) counts[letter - 'a']++;      //@ count
  priority_queue<pair<int, char>> heap;
  for (int i = 0; i < 26; i++) {
    if (counts[i] > 0) heap.push({counts[i], char('a' + i)});            //@ count
  }
  string row;
  pair<int, char> held = {0, ' '};
  while (!heap.empty()) {                               //@ stuck
    auto [count, letter] = heap.top();                  //@ thread
    heap.pop();
    row += letter;                                      //@ thread
    if (held.first > 0) heap.push(held);                //@ again
    held = {count - 1, letter};                         //@ thread
  }
  return row.size() == word.size() ? row : "";          //@ end
}
`,
      },
    },
    {
      id: 'every-other-place',
      name: 'Every other place, the most frequent first',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to fill the n places. Counting takes one more, in Python one for each different letter. Only the most frequent letter has to be known, the others need no order.',
      idea: [
        'The places 0, 2, 4 and so on never touch each other. Put the **most frequent** letter there first, one after the other. If it needs more places than there are even ones, no row exists.',
        'Go on with the other letters, each kind in one go. When the even places are used up, continue with 1, 3, 5.',
      ],
      right: 'Equal letters are always two places apart. The only doubt is a kind that begins at the last even places and goes on at place 1. To touch itself there, it would need as many beads as there are even places. But then the most frequent letter would have at least as many and would have filled all even places alone. And a letter with more beads than even places cannot be kept apart in any row, since each two of them need a bead between them.',
      use: 'As a rule. It needs no heap, and it says in one comparison whether there is an answer.',
      views: { left: { type: 'map', label: 'letters and their counts' }, row: { type: 'row', label: 'places of the row' } },
      *steps({ word }) {
        const n = word.length, counts = countsOf(word), most = [...counts.keys()].reduce((a, b) => (counts.get(b) > counts.get(a) ? b : a)), half = Math.ceil(n / 2), row = Array(n).fill('')
        const even = range(0, n).filter((i) => i % 2 === 0), done = []
        const draw = (at, say, tone = {}, mark = {}, vars = {}) => ({ at, say, vars, left: { pairs: counts, tone: { kept: done, ...tone } }, row: { cells: row, tone: mark } })
        yield draw('count', `Looked for is a row without equal neighbours. The most frequent letter is the hardest to place: ${most}, ${times(counts.get(most))}.`, { now: [most] }, {}, { most })
        yield draw('check', `Places with one place between them do not touch. Of the ${n} places ${half} are even${n > 1 ? `: ${words(even)}` : ''}.${counts.get(most) > half ? '' : ` The ${counts.get(most)} ${most} fit there.`}`, { now: [most] }, { pair: even }, { most })
        if (counts.get(most) > half) { yield draw(['check', 'no'], `${counts.get(most)} ${most} are more than ${half}. However you thread them, two would touch. The answer is the empty text.`, { bad: [most] }, { bad: even }, { most }); return '' }
        let place = 0
        for (const c of [most, ...[...counts.keys()].filter((x) => x !== most)]) {
          const mine = []
          for (let k = 0; k < counts.get(c); k++) { if (place >= n) place = 1; row[place] = c; mine.push(place); place += 2 }
          const wraps = mine.some((p, i) => i && p < mine[i - 1]), k = mine.length
          yield draw(wraps || place >= n ? ['fill', 'wrap'] : 'fill', `${c === most ? `${c} goes first, to ${k === 1 ? 'place' : 'the places'} ${words(mine)}.` : wraps ? `${c} takes the last even ${mine.filter((p) => p % 2 === 0).length === 1 ? 'place' : 'places'} and goes on at place 1: ${words(mine)}. The two ends are far enough apart.` : `${c} goes to the next free ${k === 1 ? 'place' : 'places'}, ${words(mine)}.`}${place >= n && row.includes('') && !wraps ? ' The even places are full, so go on at place 1.' : ''}`, { now: [c] }, { now: mine }, { most, place: place >= n ? 1 : place })
          done.push(c)
        }
        yield draw('end', `All ${n === 1 ? 'one bead is' : `${n} beads are`} threaded: ${row.join('')}. Equal ones are never neighbours.`, {}, { good: range(0, n) }, { most })
        return row.join('')
      },
      code: {
        python: `
def thread_beads(word):
    n = len(word)
    counts = {letter: word.count(letter) for letter in sorted(set(word))}   #@ count
    most = max(counts, key=counts.get)                  #@ count
    if counts[most] > (n + 1) // 2:                     #@ check
        return ""                                       #@ no
    row = [""] * n
    place = 0
    for letter in [most] + [c for c in counts if c != most]:
        for _ in range(counts[letter]):
            row[place] = letter                         #@ fill
            place += 2                                  #@ fill
            if place >= n:                              #@ fill
                place = 1                               #@ wrap
    return "".join(row)                                 #@ end
`,
        js: `
function threadBeads(word) {
  const n = word.length, counts = new Map();
  for (const letter of word) {                          //@ count
    counts.set(letter, (counts.get(letter) ?? 0) + 1);  //@ count
  }
  let most = word[0];
  for (const [letter, count] of counts) {               //@ count
    if (count > counts.get(most)) most = letter;
  }
  if (counts.get(most) > (n + 1) >> 1) return '';       //@ check no
  const row = new Array(n);
  let place = 0;
  const thread = (letter) => {
    for (let k = counts.get(letter); k > 0; k--) {
      row[place] = letter;                              //@ fill
      place += 2;                                       //@ fill
      if (place >= n) place = 1;                        //@ fill wrap
    }
  };
  thread(most);
  for (const letter of counts.keys()) if (letter !== most) thread(letter);
  return row.join('');                                  //@ end
}
`,
        java: `
class Solution {
  static String threadBeads(String word) {
    int n = word.length(), most = 0, place = 0;
    int[] counts = new int[26];
    for (char letter : word.toCharArray()) counts[letter - 'a']++;   //@ count
    for (int i = 0; i < 26; i++) if (counts[i] > counts[most]) most = i;   //@ count
    if (counts[most] > (n + 1) / 2) return "";          //@ check no
    char[] row = new char[n];
    for (int i = -1; i < 26; i++) {
      int letter = i < 0 ? most : i;
      while (counts[letter] > 0) {
        row[place] = (char) ('a' + letter);             //@ fill
        counts[letter]--;
        place += 2;                                     //@ fill
        if (place >= n) place = 1;                      //@ fill wrap
      }
    }
    return new String(row);                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string threadBeads(const string& word) {
  int n = word.size(), most = 0, place = 0;
  vector<int> counts(26, 0);
  for (char letter : word) counts[letter - 'a']++;      //@ count
  for (int i = 0; i < 26; i++) if (counts[i] > counts[most]) most = i;   //@ count
  if (counts[most] > (n + 1) / 2) return "";            //@ check no
  string row(n, ' ');
  for (int i = -1; i < 26; i++) {
    int letter = i < 0 ? most : i;
    while (counts[letter] > 0) {
      row[place] = 'a' + letter;                        //@ fill
      counts[letter]--;
      place += 2;                                       //@ fill
      if (place >= n) place = 1;                        //@ fill wrap
    }
  }
  return row;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Swaps a letter with the next different one',
      js: `
function threadBeads(word) {
  const row = [...word];
  for (let i = 1; i < row.length; i++) {
    if (row[i] !== row[i - 1]) continue;
    const j = row.findIndex((c, k) => k > i && c !== row[i]);
    if (j < 0) return '';
    [row[i], row[j]] = [row[j], row[i]];
  }
  return row.join('');
}
`,
    },
    {
      name: 'Takes any letter that differs from the last one',
      js: `
function threadBeads(word) {
  const left = [...word].sort(), row = [];
  while (left.length) {
    const i = left.findIndex((c) => c !== row[row.length - 1]);
    if (i < 0) return '';
    row.push(...left.splice(i, 1));
  }
  return row.join('');
}
`,
    },
    {
      name: 'Rounds half of an odd number down',
      js: `
function threadBeads(word) {
  const n = word.length, counts = {};
  for (const c of word) counts[c] = (counts[c] ?? 0) + 1;
  const order = Object.keys(counts).sort((a, b) => counts[b] - counts[a]), row = [];
  if (n > 1 && counts[order[0]] > Math.floor(n / 2)) return '';
  let place = 0;
  for (const c of order) for (let k = 0; k < counts[c]; k++) {
    if (place >= n) place = 1;
    row[place] = c;
    place += 2;
  }
  return row.join('');
}
`,
    },
    {
      name: 'Fills every other place in alphabetical order',
      js: `
function threadBeads(word) {
  const n = word.length, counts = {}, row = [];
  for (const c of word) counts[c] = (counts[c] ?? 0) + 1;
  if (Math.max(...Object.values(counts)) > Math.ceil(n / 2)) return '';
  let place = 0;
  for (const c of [...word].sort()) {
    if (place >= n) place = 1;
    row[place] = c;
    place += 2;
  }
  return row.join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Repairing from left to right', text: 'Swapping a letter with the next different one works until none is left behind it. When equal letters gather at the end, the beads that could keep them apart are already used up in front.', wrong: 'Swaps a letter with the next different one', shows: { word: 'abcc' } },
    { title: 'Taking any letter that is allowed', text: 'It follows the rule at every place and still gets stuck. With abccc the row a, b, c leaves two c over, while c, a, c, b, c works. Rare letters are what keeps the frequent ones apart, so they must not be spent early.', wrong: 'Takes any letter that differs from the last one', shows: { word: 'abccc' } },
    { title: 'Saying no at more than half', text: 'In a row of five there are three even places, 0, 2 and 4. So three equal letters of five are fine. The limit is half of the length, rounded up.', wrong: 'Rounds half of an odd number down', shows: { word: 'ooops' } },
    { title: 'Filling the even places in any order', text: 'If a frequent letter comes later, it takes the last even places and goes on at place 1, and there it can meet itself. Let the most frequent one go first.', wrong: 'Fills every other place in alphabetical order', shows: { word: 'abbbc' } },
  ],
  questions: [
    { q: 'When is there no answer?', a: 'Exactly when one letter occurs more often than half of the length, rounded up. Between each two of them another bead has to stand, so k equal ones need k - 1 others.' },
    { q: 'Why does it not hurt to use up the frequent letter first?', a: 'It is the only one that can be left over. A rare letter can still be placed later, because it finds enough different ones around it. The other way round, rare letters used early are missing later as separators.' },
    { q: 'What if equal letters have to be k places apart?', a: 'Then hold back each used letter for k - 1 rounds in a queue. Two places apart is one round, as now. In the heap way only the lines with `held` change. The way with the even places does not work any more.' },
    { q: 'How do I test my own solution when several answers are right?', a: 'Check the row itself, not whether it equals another one: does it have the same letters with the same counts, and does no letter stand beside its own kind? The tests here do the same.' },
  ],
  related: ['tasks-with-a-pause-between-equal-ones', 'k-most-frequent-values', 'same-letters-in-another-order'],
}
