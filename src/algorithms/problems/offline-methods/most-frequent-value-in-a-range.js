const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (q) => 'ABCDEFGH'[q]
const often = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const nth = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`
const places = (list) => `${list.length === 1 ? 'place' : 'places'} ${words(list)}`
// The questions as a table, one column each, in the order asked. `turns` says when one is answered
function table(spans, answer, tone = {}, turns) {
  const rows = [spans.map(([a, b]) => `${a}-${b}`), ...(turns ? [turns] : []), answer]
  return { rows, top: spans.map((_, q) => name(q)), left: ['places', ...(turns ? ['turn'] : []), 'word'], tone: { now: (tone.now ?? []).flatMap((q) => range(0, rows.length - 1).map((r) => [r, q])), good: (tone.good ?? []).map((q) => [rows.length - 1, q]) } }
}
// The counts of a stretch as a map, the smallest word first
function counts(list) {
  const map = new Map()
  for (const w of [...list].sort((a, b) => a - b)) map.set(w, (map.get(w) ?? 0) + 1)
  return map
}
const leader = (map) => { let word = 0, times = 0; for (const [w, c] of map) if (c > times || (c === times && w < word)) { word = w; times = c } return [word, times] }

export default {
  rank: 627,
  title: 'Most frequent value in a range',
  known: ['square root decomposition', "mo's algorithm"],
  also: ['range mode query', 'mode of a subarray', 'most common element in a range', 'mo with rollback'],
  level: 'hard',
  tags: ['offline queries', 'square root blocks', 'hash map', 'counting', 'sorting'],
  topics: ['hash-tables', 'sorting'],
  about: 'Answer many questions about one list: which value occurs most often between two places? If several do, the smallest one counts.',

  task: [
    'A parrot talks all day. Somebody has written down each word it said, as the number of the word: `said[i]` is what came at place `i`. The same word can come again and again.',
    'The family wants to know its favourite words. Each question in the list `spans` is a pair `[first, last]`: which word did the parrot say **most often** from place `first` to place `last`, both included? If several words are level, the one with the smallest number counts.',
    'Return the word for each question, in the order of the list `spans`. The day is over, so all words and all questions are known.',
  ],
  call: {
    name: 'favouriteWords',
    takes: {
      said: { type: 'int[]', label: 'Words, by their numbers', min: 1, max: 1000000, least: 1, upTo: 20000, most: 10 },
      spans: { type: 'int[][]', label: 'Questions: [first, last]', min: 0, max: 19999, least: 1, upTo: 20000, most: 5 },
    },
    gives: 'int[]',
    valid({ said, spans }) {
      for (const s of spans) {
        if (s.length !== 2) return 'Questions: each one needs two places, such as [1, 4].'
        if (s[0] > s[1]) return `Questions: ${s[0]} lies behind ${s[1]}.`
        if (s[1] >= said.length) return `Questions: there is no place ${s[1]}. The last one is ${said.length - 1}.`
      }
    },
  },
  examples: [
    { in: { said: [3, 1, 3, 2, 2, 1, 3, 3, 1, 3], spans: [[1, 9], [3, 8], [2, 5], [4, 6]] }, out: [3, 1, 2, 1], why: 'From place 1 to 9 word 3 comes four times. From 3 to 8 all three words come twice, so the smallest number counts, and that is 1.' },
    { in: { said: [7, 7, 5], spans: [[0, 2], [1, 2], [1, 1]] }, out: [7, 5, 7], why: 'With all three places 7 is ahead. In the last two 7 and 5 are level, and 5 is the smaller number.' },
  ],
  limits: [
    { is: '1 to 20,000 words, 1 to 20,000 questions', so: 'Counting anew for each question can take 400 million steps, each with a look into a table.' },
    { is: 'Word numbers from 1 to 1,000,000', so: 'The numbers are larger than the list is long. Count in a map, or number the words anew.' },
    { is: 'Places run from 0 to n - 1, both ends of a span belong to it' },
  ],
  hints: [
    'You know the favourite of a stretch, and how often it comes there. Now the stretch gets longer by two or three words. Which words could be the favourite now?',
    'Cut the list into blocks of about √n places. Most of a long span is made of whole blocks, and what sticks out at its ends is short.',
    'Counts are easy to take back, but the favourite is not: after a word has left, you do not know who comes second. So do not let anything leave the middle, and add the short left end last, only for a moment.',
  ],
  asks: {
    views: { said: { type: 'row', label: 'words, in the order they were said' }, count: { type: 'map', label: 'how often each word comes in the span' }, spans: { type: 'grid', label: 'questions, in the order of the list' } },
    *steps({ said, spans }) {
      const out = [3, 1, 2, 1]
      const draw = (say, q, known, tone, look) => ({ say, vars: {}, said: { cells: said, tone, span: q === null ? {} : { span: spans[q] } }, count: { pairs: q === null ? [] : counts(said.slice(spans[q][0], spans[q][1] + 1)), tone: look ?? {} }, spans: table(spans, out.map((x, i) => (known.includes(i) ? x : null)), q === null ? { good: known } : { now: [q], good: known.filter((x) => x === q) }) })
      yield draw('Ten words, and only three different ones: 1, 2 and 3. Four questions, A to D, each about a stretch of the day.', null, [], {})
      yield draw('Question A is about places 1 to 9. Word 3 comes there four times, more often than 1 and 2. So the answer is 3.', 0, [0], { good: [2, 6, 7, 9] }, { good: [3] })
      yield draw('The word 3 at place 0 lies outside. It does not count for A.', 0, [0], { bad: [0], good: [2, 6, 7, 9] }, { good: [3] })
      yield draw('In question B, places 3 to 8, all three words come twice. The smallest number decides, so the answer is 1.', 1, [0, 1], { good: [5, 8], pair: [3, 4, 6, 7] }, { good: [1], pair: [2, 3] })
      yield draw('Asked for is the word, not how often it came. One word for each question, in the order of the list.', null, [0, 1, 2, 3], {})
    },
  },
  cases: [
    { name: 'A single word', in: { said: [9], spans: [[0, 0]] } },
    { name: 'All words the same', in: { said: [4, 4, 4, 4, 4, 4], spans: [[0, 5], [2, 3], [5, 5]] } },
    { name: 'All words different', in: { said: [6, 2, 9, 4, 8, 1, 7], spans: [[0, 6], [0, 4], [2, 3], [4, 4], [4, 6]] } },
    { name: 'Second in each block, first in all', in: { said: [1, 1, 5, 2, 2, 5, 3, 3, 5], spans: [[0, 8], [0, 5], [3, 8]] } },
    { name: 'The ends decide', in: { said: [8, 8, 1, 2, 1, 2, 3, 1, 8, 8, 5, 6], spans: [[1, 9], [0, 8], [2, 7], [0, 9]] } },
    { name: 'A late word draws level and is smaller', in: { said: [6, 6, 6, 2, 9, 2, 9, 2], spans: [[0, 7], [0, 6], [1, 7], [2, 7]] } },
    { name: 'An early word draws level and is smaller', in: { said: [2, 9, 2, 6, 6, 6, 9, 2, 9], spans: [[0, 8], [1, 8], [0, 7], [1, 1], [2, 7]] } },
    { name: 'The same question twice', in: { said: [1, 2, 2, 3, 3, 3, 1, 1], spans: [[3, 7], [0, 7], [3, 7], [1, 4]] } },
    { name: 'The largest number', in: { said: [1000000, 999999, 1000000, 999999, 1], spans: [[0, 4], [0, 2], [1, 3], [3, 4]] } },
  ],
  large: [1000, 20000],
  random(r, size) {
    const n = size ?? r.int(1, 10), kinds = size === undefined ? r.pick([2, 3, 5]) : r.pick([40, 400]), wide = size === undefined ? 1 : 997
    return {
      said: r.list(n, () => wide * r.int(1, kinds)),
      spans: r.list(size ?? r.int(1, 5), () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return [Math.min(a, b), Math.max(a, b)] }),
    }
  },
  // Long spans whose ends never meet the edge of a block for long
  worst: (n) => ({ said: range(0, n).map((i) => 1 + ((i * 7919) % 211)), spans: range(0, n).map((q) => [(q * 31) % (n >> 2), n - 1 - ((q * 17) % (n >> 2))]) }),

  approaches: [
    {
      id: 'count-for-each-question',
      name: 'Count the words for each question',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'n words and q questions. A question walks through its whole span and counts in a map, which has at most one entry for each word of the span.',
      idea: [
        'Walk from `first` to `last` and keep in a map how often each word has come. Whenever a count grows, compare it with the best one so far. The word leads if it came more often, or just as often with a smaller number.',
        'For the next question begin with an empty map.',
      ],
      right: 'After each step the map holds the counts of all words so far, and only the count that has just grown can change who leads. So the leader is right after every place, and at the end of the span it is the answer.',
      use: 'For a few questions or short spans. It needs nothing but the span itself, and the words may change between two questions.',
      views: { said: { type: 'row', label: 'words, in the order they were said' }, count: { type: 'map', label: 'how often each word comes in the span' }, spans: { type: 'grid', label: 'questions, in the order of the list' } },
      *steps({ said, spans }) {
        const answer = spans.map(() => null)
        let walked = 0
        yield { at: 'begin', say: 'Looked for: the word that comes most often in a span. Take the questions as they come, and count for each one from the beginning.', vars: {}, said: { cells: said }, count: { pairs: [] }, spans: table(spans, answer) }
        for (const [q, [first, last]] of spans.entries()) {
          const map = counts(said.slice(first, last + 1)), [word, times] = leader(map), level = [...map].filter(([, c]) => c === times).map(([w]) => w)
          answer[q] = word
          walked += last - first + 1
          yield { at: ['add', 'save'], say: `${name(q)}, places ${first} to ${last}: walk through ${last === first ? 'one word' : `${last - first + 1} words`} and count. ${level.length > 1 ? `${words(level)} are level, each one came ${often(times)}. The smallest is ${word}.` : `${word} leads, it came ${often(times)}.`}`, vars: { first, last, word, times }, said: { cells: said, span: { span: [first, last] }, tone: { good: range(first, last + 1).filter((i) => said[i] === word), pair: range(first, last + 1).filter((i) => said[i] !== word) } }, count: { pairs: map, tone: { good: [word] } }, spans: table(spans, answer, { now: [q], good: [q] }) }
        }
        yield { at: 'end', say: `${walked} steps for a list of ${said.length === 1 ? 'one word' : `${said.length} words`}. Spans that overlap were counted again and again.`, vars: {}, said: { cells: said }, count: { pairs: [] }, spans: table(spans, answer, { good: range(0, spans.length) }) }
        return answer
      },
      code: {
        python: `
def favourite_words(said, spans):
    answer = []                          #@ begin
    for first, last in spans:
        count, word, times = {}, 0, 0
        for i in range(first, last + 1):
            w = said[i]
            c = count.get(w, 0) + 1      #@ add
            count[w] = c                 #@ add
            if c > times or c == times and w < word:   #@ add
                word, times = w, c
        answer.append(word)              #@ save
    return answer                        #@ end
`,
        js: `
function favouriteWords(said, spans) {
  return spans.map(([first, last]) => {  //@ begin end
    const count = new Map();
    let word = 0, times = 0;
    for (let i = first; i <= last; i++) {
      const w = said[i], c = (count.get(w) ?? 0) + 1;   //@ add
      count.set(w, c);                   //@ add
      if (c > times || (c === times && w < word)) {   //@ add
        word = w;
        times = c;
      }
    }
    return word;                         //@ save
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] favouriteWords(int[] said, int[][] spans) {
    int[] answer = new int[spans.length];   //@ begin
    for (int q = 0; q < spans.length; q++) {
      Map<Integer, Integer> count = new HashMap<>();
      int word = 0, times = 0;
      for (int i = spans[q][0]; i <= spans[q][1]; i++) {
        int w = said[i];
        int c = count.merge(w, 1, Integer::sum);     //@ add
        if (c > times || (c == times && w < word)) {   //@ add
          word = w;
          times = c;
        }
      }
      answer[q] = word;                  //@ save
    }
    return answer;                       //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> favouriteWords(const vector<int>& said, const vector<vector<int>>& spans) {
  vector<int> answer;                    //@ begin
  for (const vector<int>& s : spans) {
    unordered_map<int, int> count;
    int word = 0, times = 0;
    for (int i = s[0]; i <= s[1]; i++) {
      int w = said[i], c = ++count[w];   //@ add
      if (c > times || (c == times && w < word)) {   //@ add
        word = w;
        times = c;
      }
    }
    answer.push_back(word);              //@ save
  }
  return answer;                         //@ end
}
`,
      },
    },
    {
      id: 'middle-grows-left-end-visits',
      name: 'Grow the middle, let the left end visit',
      time: 'O((n + q)√n)', space: 'O(n + q)',
      cost: 'With blocks of √n places the middle grows over the list once for each block, at most n steps each time. Each question adds a left end of at most √n words and takes it back.',
      idea: [
        'Who leads is easy to keep while words only come. When one leaves, it is not: if the leader loses a count, somebody else may be ahead, and nobody knows who. So choose an order of the questions in which **the middle only grows**.',
        'Cut the list into blocks of about √n places and put together the questions that begin in the same block, those with the earliest end first. For them the middle begins where this block ends and grows to the right, from question to question.',
        'What is missing is the short piece from `first` to the end of the block. Note who leads, add these few words, read off the answer. Then take their counts away again and put back the noted leader. For the next block begin with an empty middle.',
      ],
      right: 'Middle and left end together are exactly the span, and every word in it has been counted once when the answer is read. Taking back the left end restores the counts, and the note restores the leader, so the middle is as if nobody had visited. Within a block the ends only get later, so the middle never has to shrink.',
      use: 'For all kinds of “best of a range” in which adding is easy and taking away is not, such as the largest sum or the longest run. All questions have to be known.',
      views: { said: { type: 'row', label: 'middle and left end of the span' }, count: { type: 'map', label: 'how often each word was counted' }, spans: { type: 'grid', label: 'questions as asked, and whose turn it is' } },
      *steps({ said, spans }) {
        const n = said.length, size = Math.floor(Math.sqrt(n)), block = (q) => Math.floor(spans[q][0] / size)
        const order = range(0, spans.length).sort((a, b) => block(a) - block(b) || spans[a][1] - spans[b][1]), turns = [], answer = spans.map(() => null)
        order.forEach((q, i) => { turns[q] = i + 1 })
        const draw = (at, say, tone, list, look, more = {}, vars = {}) => ({ at, say, vars, said: { cells: said, tone, span: more.span ?? {} }, count: { pairs: counts(list.map((i) => said[i])), tone: look }, spans: table(spans, answer, more, turns) })
        yield draw('order', `Looked for: the word that comes most often. Cut the list into blocks of ${size}. Sorted by the block they begin in, then by their end, the questions are ${order.map(name).join(', ')}.`, {}, [], {})
        let border = -1, next = 0
        for (const q of order) {
          const [first, last] = spans[q], end = (block(q) + 1) * size, fresh = end !== border
          if (fresh) { border = end; next = end }
          const from = next
          while (next <= last) next++
          const middle = range(border, next), come = range(from, next), left = range(first, Math.min(border, last + 1)), [w, c] = leader(counts(middle.map((i) => said[i])))
          const start = fresh ? `${name(q)} begins in block ${block(q)}. The middle is empty and starts at place ${border}. ` : ''
          yield draw(fresh ? ['fresh', 'grow'] : 'grow', `${start}${come.length ? `${fresh ? 'It' : `For ${name(q)} the middle`} grows by ${places(come.length > 3 ? [come[0], come.at(-1)] : come).replace(' and ', come.length > 3 ? ' to ' : ' and ')}. ${w} leads with ${c}.` : middle.length ? `${name(q)} ends where the middle ends already. Nothing to add.` : 'The question ends before that, so the middle stays empty.'}`, { pair: middle.filter((i) => i < from), now: come }, middle, c ? { pair: [w] } : {}, { now: [q], span: { span: [first, last] } }, { word: w, times: c })
          const all = [...left, ...middle], [word, times] = leader(counts(all.map((i) => said[i])))
          answer[q] = word
          yield draw(['visit', 'read'], `The left end, ${places(left.length > 3 ? [left[0], left.at(-1)] : left).replace(' and ', left.length > 3 ? ' to ' : ' and ')}, comes to visit. Now ${word} ${word === w ? 'still leads' : 'leads'} with ${times}, so this is the answer to ${name(q)}.`, { pair: middle, now: left }, all, { good: [word] }, { now: [q], good: [q], span: { span: [first, last] } }, { word, times })
          yield draw('back', `Take the left end back out of the counts. ${c ? `The middle is as before, and the note says who led in it: ${w} with ${c}.` : 'The middle is empty again.'}`, { pair: middle, gone: left }, middle, c ? { pair: [w] } : {}, { good: [q] }, { word: w, times: c })
        }
        yield draw('end', 'The middle never had to give a word away. The answers stand in the order of the list.', {}, [], {}, { good: range(0, spans.length) })
        return answer
      },
      code: {
        python: `
from math import isqrt

def favourite_words(said, spans):
    size = isqrt(len(said))
    order = sorted(range(len(spans)), key=lambda q: (spans[q][0] // size, spans[q][1]))   #@ order
    answer, border = [0] * len(spans), -1
    for q in order:
        first, last = spans[q]
        end = (first // size + 1) * size
        if end != border:
            border = i = end                             #@ fresh
            count, word, times = {}, 0, 0                #@ fresh
        while i <= last:
            w = said[i]
            c = count[w] = count.get(w, 0) + 1           #@ grow
            if c > times or c == times and w < word:     #@ grow
                word, times = w, c
            i += 1
        note = word, times
        left = said[first:min(border, last + 1)]
        for w in left:
            c = count[w] = count.get(w, 0) + 1           #@ visit
            if c > times or c == times and w < word:     #@ visit
                word, times = w, c
        answer[q] = word                                 #@ read
        for w in left:
            count[w] -= 1                                #@ back
        word, times = note                               #@ back
    return answer                                        #@ end
`,
        js: `
function favouriteWords(said, spans) {
  const size = Math.floor(Math.sqrt(said.length));
  const block = (q) => Math.floor(spans[q][0] / size);
  const order = spans.map((_, q) => q);
  order.sort((a, b) => block(a) - block(b) || spans[a][1] - spans[b][1]);   //@ order
  const answer = Array(spans.length).fill(0);
  let count = new Map(), word = 0, times = 0, border = -1, next = 0;
  function add(w) {
    const c = (count.get(w) ?? 0) + 1;
    count.set(w, c);
    if (c > times || (c === times && w < word)) [word, times] = [w, c];
  }

  for (const q of order) {
    const [first, last] = spans[q], end = (block(q) + 1) * size;
    if (end !== border) {
      border = next = end;                               //@ fresh
      count = new Map();                                 //@ fresh
      word = times = 0;                                  //@ fresh
    }
    while (next <= last) add(said[next++]);              //@ grow
    const note = [word, times], stop = Math.min(border, last + 1);
    for (let i = first; i < stop; i++) add(said[i]);     //@ visit
    answer[q] = word;                                    //@ read
    for (let i = first; i < stop; i++) count.set(said[i], count.get(said[i]) - 1);   //@ back
    [word, times] = note;                                //@ back
  }
  return answer;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<Integer, Integer> count;
  static int word, times;

  static int[] favouriteWords(int[] said, int[][] spans) {
    int size = (int) Math.floor(Math.sqrt(said.length));
    Integer[] order = new Integer[spans.length];
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(order, Comparator.<Integer>comparingInt(q -> spans[q][0] / size)
        .thenComparingInt(q -> spans[q][1]));            //@ order
    int[] answer = new int[spans.length];
    int border = -1, next = 0;
    for (int q : order) {
      int first = spans[q][0], last = spans[q][1], end = (first / size + 1) * size;
      if (end != border) {
        border = next = end;                             //@ fresh
        count = new HashMap<>();                         //@ fresh
        word = times = 0;                                //@ fresh
      }
      while (next <= last) add(said[next++]);            //@ grow
      int oldWord = word, oldTimes = times, stop = Math.min(border, last + 1);
      for (int i = first; i < stop; i++) add(said[i]);   //@ visit
      answer[q] = word;                                  //@ read
      for (int i = first; i < stop; i++) count.merge(said[i], -1, Integer::sum);   //@ back
      word = oldWord;                                    //@ back
      times = oldTimes;                                  //@ back
    }
    return answer;                                       //@ end
  }

  static void add(int w) {
    int c = count.merge(w, 1, Integer::sum);
    if (c > times || (c == times && w < word)) {
      word = w;
      times = c;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <numeric>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> favouriteWords(const vector<int>& said, const vector<vector<int>>& spans) {
  int size = sqrt(said.size());
  vector<int> order(spans.size()), answer(spans.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) {   //@ order
    int x = spans[a][0] / size, y = spans[b][0] / size;
    return x != y ? x < y : spans[a][1] < spans[b][1];
  });
  unordered_map<int, int> count;
  int word = 0, times = 0, border = -1, next = 0;
  auto add = [&](int w) {
    int c = ++count[w];
    if (c > times || (c == times && w < word)) word = w, times = c;
  };

  for (int q : order) {
    int first = spans[q][0], last = spans[q][1], end = (first / size + 1) * size;
    if (end != border) {
      border = next = end;                               //@ fresh
      count.clear();                                     //@ fresh
      word = times = 0;                                  //@ fresh
    }
    while (next <= last) add(said[next++]);              //@ grow
    int oldWord = word, oldTimes = times, stop = min(border, last + 1);
    for (int i = first; i < stop; i++) add(said[i]);     //@ visit
    answer[q] = word;                                    //@ read
    for (int i = first; i < stop; i++) count[said[i]]--;   //@ back
    word = oldWord, times = oldTimes;                    //@ back
  }
  return answer;                                         //@ end
}
`,
      },
    },
    {
      id: 'winners-of-whole-blocks',
      name: 'Winners of whole blocks, rivals from the ends',
      time: 'O((n + q)√n)', space: 'O(n)',
      cost: 'With blocks of √n places the table of winners is filled by √n walks over the list. A question looks at fewer than 2√n words at its ends, with one or two looks into a list of places for each.',
      idea: [
        'Prepare a table: which word leads from block b to block c, and how often does it come there? One walk to the right from the beginning of each block fills it. Note besides, for each word, the list of its places.',
        'A question takes the winner of the whole blocks in its middle from the table. **Only this winner or a word from the two short ends can be the answer.** Anybody else has all his places in the middle, and there the winner is at least as good.',
        'So test each word at the ends: does it come often enough to win? No counting is needed. From its place i go forward in its own list of places by as many as it needs to win. If that place still lies in the span, it leads, and maybe with one more. For the right end the same goes backwards.',
      ],
      right: 'A word that is not at the ends has the same count in the span as in the middle. The winner of the middle has at least this count there and may only gain at the ends, and if both are level it has the smaller number. So nobody else can win. A word at the ends is counted fully where the span meets it first, at the left end from there on, at the right end from there back.',
      use: 'When the questions come one at a time and the list stays as it is. If all questions are known, the way before this one needs no table.',
      views: { said: { type: 'row', label: 'middle and ends of the span' }, table: { type: 'grid', label: 'winners: from block (left) to block (top)' }, places: { type: 'map', label: 'places of each word' }, spans: { type: 'grid', label: 'questions, in the order of the list' } },
      *steps({ said, spans }) {
        const n = said.length, size = Math.floor(Math.sqrt(n)), whole = Math.floor(n / size), answer = spans.map(() => null)
        const own = new Map([...new Set(said)].sort((a, b) => a - b).map((w) => [w, range(0, n).filter((i) => said[i] === w)])), winner = range(0, whole).map(() => range(0, whole).map(() => null))
        const draw = (at, say, tone = {}, more = {}, vars = {}) => ({ at, say, vars, said: { cells: said, tone, span: more.span ?? {} }, table: { rows: winner.map((row) => row.map((x) => x && `${x[0]} ×${x[1]}`)), top: range(0, whole), left: range(0, whole), tone: more.table ?? {} }, places: { pairs: [...own].map(([w, list]) => [w, list.join(' ')]), tone: more.places ?? {} }, spans: table(spans, answer, more) })
        yield draw('places', `Looked for: the word that comes most often in a span. First note the places of each word. Then cut the list into blocks of ${size === 1 ? 'one place' : `${size} places`}.`)
        for (let b = 0; b < whole; b++) {
          for (let c = b; c < whole; c++) winner[b][c] = leader(counts(said.slice(b * size, (c + 1) * size)))
          yield draw('table', `Walk once from the beginning of block ${b}, at place ${b * size}, and note the winner at the end of each block: ${words(range(b, whole).map((c) => `${winner[b][c][0]} with ${winner[b][c][1]}`))}.`, { now: range(b * size, whole * size) }, { table: { now: range(b, whole).map((c) => [b, c]) } })
        }
        for (const [q, [first, last]] of spans.entries()) {
          const b = Math.ceil(first / size), c = Math.floor((last + 1) / size), span = { span: [first, last] }
          let word = 0, times = 0
          const middle = b < c ? range(b * size, c * size) : [], from = Math.min(b * size, last + 1), left = range(first, from), right = range(Math.max(b, c) * size, last + 1), ends = [...left, ...right]
          if (b < c) [word, times] = winner[b][c - 1]
          yield draw(b < c ? 'middle' : 'start', b < c ? `${name(q)}, places ${first} to ${last}: ${c - b === 1 ? `block ${b} lies` : `the blocks ${b} ${c - b === 2 ? 'and' : 'to'} ${c - 1} lie`} inside. The table says ${word}, ${often(times)}. ${ends.length ? `Rivals can only come from the ends, ${places(ends)}.` : 'There are no ends, so no rivals.'}` : `${name(q)}, places ${first} to ${last}: no whole block lies inside. All of it is an end, and nobody leads yet.`, { pair: middle, now: ends }, { now: [q], span, table: b < c ? { pair: [[b, c - 1]] } : {} }, { word, times })
          for (const [side, list, step] of [['left', left, 1], ['right', right, -1]]) for (const i of list) {
            const w = said[i], mine = own.get(w), k = mine.indexOf(i), old = word, level = w < word
            let need = level ? times : times + 1
            const goal = need, spot = mine[k + step * (goal - 1)]
            const fits = (x) => x !== undefined && first <= x && x <= last
            while (fits(mine[k + step * (need - 1)])) { word = w; times = need++ }
            const won = times >= goal && word === w && fits(spot), dir = step > 0 ? 'on' : 'back'
            const target = level ? `needs ${goal} to draw level with ${old}, being the smaller number` : old === w ? `leads already and would gain with ${goal}` : `needs ${goal} to lead`
            const hit = goal === 1 ? 'It is there' : `From here ${dir}, its ${nth(goal)} place is ${spot}, inside`
            yield draw([side, ...(won ? [`${side}win`] : [])], `Place ${i}, word ${w}: it ${target}. ${won ? `${hit}${times > goal ? `, and even its ${nth(times)}, ${mine[k + step * (times - 1)]}` : ''}. So ${w} leads with ${times}.` : spot === undefined ? `From here ${dir} it has only ${step > 0 ? mine.length - k : k + 1}. ${old} stays ahead.` : `From here ${dir}, its ${nth(goal)} place is ${spot}, outside. ${old} stays ahead.`}`, { pair: middle, now: [i], ...(won ? { good: range(0, times).map((x) => mine[k + step * x]).filter((x) => x !== i && !middle.includes(x)) } : {}) }, { now: [q], span, places: { [won ? 'good' : 'bad']: [w] } }, { word, times })
          }
          answer[q] = word
          yield draw('read', `Nobody else can win, so the answer to ${name(q)} is ${word}. It came ${often(times)}.`, { good: range(first, last + 1).filter((i) => said[i] === word) }, { good: [q], span }, { word, times })
        }
        yield draw('end', 'Every question looked at the table once and at the words of its two ends. The middle was never counted again.', {}, { good: range(0, spans.length) })
        return answer
      },
      code: {
        python: `
from math import isqrt

def favourite_words(said, spans):
    n, size = len(said), isqrt(len(said))
    places, rank = {}, []
    for i, w in enumerate(said):
        rank.append(len(places.setdefault(w, [])))
        places[w].append(i)                              #@ places
    winner = []
    for start in range(0, n - size + 1, size):
        count, word, times, row = {}, 0, 0, []
        for i in range(start, n):
            w = said[i]
            c = count[w] = count.get(w, 0) + 1           #@ table
            if c > times or c == times and w < word:     #@ table
                word, times = w, c
            if (i + 1) % size == 0:
                row.append((word, times))                #@ table
        winner.append(row)
    answer = []
    for first, last in spans:
        b, c = (first + size - 1) // size, (last + 1) // size
        word, times = 0, 0                               #@ start
        if b < c:
            word, times = winner[b][c - 1 - b]           #@ middle
        for i in range(first, min(b * size, last + 1)):
            w, own = said[i], places[said[i]]
            k = rank[i] + times - (w < word)             #@ left
            while k < len(own) and own[k] <= last:       #@ left
                word, times = w, k - rank[i] + 1         #@ leftwin
                k += 1
        for i in range(max(b, c) * size, last + 1):
            w, own = said[i], places[said[i]]
            k = rank[i] - times + (w < word)             #@ right
            while k >= 0 and own[k] >= first:            #@ right
                word, times = w, rank[i] - k + 1         #@ rightwin
                k -= 1
        answer.append(word)                              #@ read
    return answer                                        #@ end
`,
        js: `
function favouriteWords(said, spans) {
  const n = said.length, size = Math.floor(Math.sqrt(n)), places = new Map();
  const rank = said.map((w, i) => {
    if (!places.has(w)) places.set(w, []);
    return places.get(w).push(i) - 1;                    //@ places
  });
  const winner = [];
  for (let start = 0; start + size <= n; start += size) {
    const count = new Map(), row = [];
    let word = 0, times = 0;
    for (let i = start; i < n; i++) {
      const w = said[i], c = (count.get(w) ?? 0) + 1;    //@ table
      count.set(w, c);
      if (c > times || (c === times && w < word)) [word, times] = [w, c];   //@ table
      if ((i + 1) % size === 0) row.push([word, times]);   //@ table
    }
    winner.push(row);
  }
  return spans.map(([first, last]) => {                  //@ end
    const b = Math.ceil(first / size), c = Math.floor((last + 1) / size);
    let word = 0, times = 0;                             //@ start
    if (b < c) [word, times] = winner[b][c - 1 - b];     //@ middle
    for (let i = first; i < Math.min(b * size, last + 1); i++) {
      const w = said[i], own = places.get(w);
      let k = rank[i] + times - (w < word ? 1 : 0);      //@ left
      for (; k < own.length && own[k] <= last; k++) {    //@ left
        [word, times] = [w, k - rank[i] + 1];            //@ leftwin
      }
    }
    for (let i = Math.max(b, c) * size; i <= last; i++) {
      const w = said[i], own = places.get(w);
      let k = rank[i] - times + (w < word ? 1 : 0);      //@ right
      for (; k >= 0 && own[k] >= first; k--) {           //@ right
        [word, times] = [w, rank[i] - k + 1];            //@ rightwin
      }
    }
    return word;                                         //@ read
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] favouriteWords(int[] said, int[][] spans) {
    int n = said.length, size = (int) Math.floor(Math.sqrt(n)), blocks = n / size;
    Map<Integer, List<Integer>> places = new HashMap<>();
    int[] rank = new int[n], answer = new int[spans.length];
    for (int i = 0; i < n; i++) {
      List<Integer> own = places.computeIfAbsent(said[i], w -> new ArrayList<>());
      rank[i] = own.size();
      own.add(i);                                        //@ places
    }
    int[][][] winner = new int[blocks][blocks][];
    for (int b = 0; b < blocks; b++) {
      Map<Integer, Integer> count = new HashMap<>();
      int word = 0, times = 0;
      for (int i = b * size; i < blocks * size; i++) {
        int w = said[i], c = count.merge(w, 1, Integer::sum);   //@ table
        if (c > times || (c == times && w < word)) {     //@ table
          word = w;
          times = c;
        }
        if ((i + 1) % size == 0) winner[b][i / size] = new int[] {word, times};   //@ table
      }
    }
    for (int q = 0; q < spans.length; q++) {
      int first = spans[q][0], last = spans[q][1];
      int b = (first + size - 1) / size, c = (last + 1) / size;
      int word = 0, times = 0;                           //@ start
      if (b < c) {
        word = winner[b][c - 1][0];                      //@ middle
        times = winner[b][c - 1][1];                     //@ middle
      }
      for (int i = first; i < Math.min(b * size, last + 1); i++) {
        List<Integer> own = places.get(said[i]);
        int k = rank[i] + times - (said[i] < word ? 1 : 0);   //@ left
        for (; k < own.size() && own.get(k) <= last; k++) {   //@ left
          word = said[i];                                //@ leftwin
          times = k - rank[i] + 1;                       //@ leftwin
        }
      }
      for (int i = Math.max(b, c) * size; i <= last; i++) {
        List<Integer> own = places.get(said[i]);
        int k = rank[i] - times + (said[i] < word ? 1 : 0);   //@ right
        for (; k >= 0 && own.get(k) >= first; k--) {     //@ right
          word = said[i];                                //@ rightwin
          times = rank[i] - k + 1;                       //@ rightwin
        }
      }
      answer[q] = word;                                  //@ read
    }
    return answer;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <tuple>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

vector<int> favouriteWords(const vector<int>& said, const vector<vector<int>>& spans) {
  int n = said.size(), size = sqrt(n), blocks = n / size;
  unordered_map<int, vector<int>> places;
  vector<int> rank(n), answer;
  for (int i = 0; i < n; i++) {
    rank[i] = places[said[i]].size();
    places[said[i]].push_back(i);                        //@ places
  }
  vector<vector<pair<int, int>>> winner(blocks, vector<pair<int, int>>(blocks));
  for (int b = 0; b < blocks; b++) {
    unordered_map<int, int> count;
    int word = 0, times = 0;
    for (int i = b * size; i < blocks * size; i++) {
      int w = said[i], c = ++count[w];                   //@ table
      if (c > times || (c == times && w < word)) word = w, times = c;   //@ table
      if ((i + 1) % size == 0) winner[b][i / size] = {word, times};   //@ table
    }
  }
  for (const vector<int>& s : spans) {
    int first = s[0], last = s[1], b = (first + size - 1) / size, c = (last + 1) / size;
    int word = 0, times = 0;                             //@ start
    if (b < c) tie(word, times) = winner[b][c - 1];      //@ middle
    for (int i = first; i < min(b * size, last + 1); i++) {
      const vector<int>& own = places[said[i]];
      int k = rank[i] + times - (said[i] < word);        //@ left
      for (; k < int(own.size()) && own[k] <= last; k++) {   //@ left
        word = said[i], times = k - rank[i] + 1;         //@ leftwin
      }
    }
    for (int i = max(b, c) * size; i <= last; i++) {
      const vector<int>& own = places[said[i]];
      int k = rank[i] - times + (said[i] < word);        //@ right
      for (; k >= 0 && own[k] >= first; k--) {           //@ right
        word = said[i], times = rank[i] - k + 1;         //@ rightwin
      }
    }
    answer.push_back(word);                              //@ read
  }
  return answer;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the word that got there first when several are level',
      js: `
function favouriteWords(said, spans) {
  return spans.map(([first, last]) => {
    const count = new Map();
    let word = 0, times = 0;
    for (let i = first; i <= last; i++) {
      const c = (count.get(said[i]) ?? 0) + 1;
      count.set(said[i], c);
      if (c > times) { word = said[i]; times = c; }
    }
    return word;
  });
}
`,
    },
    {
      name: 'Lets only the winners of the single blocks compete',
      js: `
function favouriteWords(said, spans) {
  const size = Math.floor(Math.sqrt(said.length));
  const best = (list, only) => { let word = 0, times = 0; for (const w of only) { const c = list.filter((x) => x === w).length; if (c > times || (c === times && w < word)) { word = w; times = c; } } return word; };
  return spans.map(([first, last]) => {
    const all = said.slice(first, last + 1), winners = [];
    for (let i = first; i <= last;) { const end = Math.min(last + 1, (Math.floor(i / size) + 1) * size), part = said.slice(i, end); winners.push(best(part, part)); i = end; }
    return best(all, winners);
  });
}
`,
    },
    {
      name: 'Trusts the winner of the whole blocks and forgets the ends',
      js: `
function favouriteWords(said, spans) {
  const size = Math.floor(Math.sqrt(said.length));
  return spans.map(([first, last]) => {
    let from = Math.ceil(first / size) * size, to = Math.floor((last + 1) / size) * size;
    if (from >= to) { from = first; to = last + 1; }
    const part = said.slice(from, to), often = (w) => part.filter((x) => x === w).length;
    return part.reduce((a, b) => (often(b) > often(a) || (often(b) === often(a) && b < a) ? b : a));
  });
}
`,
    },
    {
      name: 'Returns how often instead of which word',
      js: `
function favouriteWords(said, spans) {
  return spans.map(([first, last]) => {
    const count = new Map();
    for (let i = first; i <= last; i++) count.set(said[i], (count.get(said[i]) ?? 0) + 1);
    return Math.max(...count.values());
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the winners of the blocks together', text: 'A sum of a range is the sum of its parts, but the favourite is not one of the favourites of the parts. In the input below 5 comes second in each block and wins the whole. That is why the table needs an entry for each pair of blocks.', wrong: 'Lets only the winners of the single blocks compete', shows: { said: [1, 1, 5, 2, 2, 5, 3, 3, 5], spans: [[0, 8]] } },
    { title: 'Forgetting the ends', text: 'The few words outside the whole blocks can turn the result around. Each of them has to be tested, and it is counted in the whole span, not only at the end where it stands.', wrong: 'Trusts the winner of the whole blocks and forgets the ends', shows: { said: [8, 1, 1, 2, 3, 4, 8, 8, 8], spans: [[0, 7]] } },
    { title: 'Keeping the first of several that are level', text: 'With `>` alone the word stays ahead that reached the count first. A word that draws level takes the lead if its number is smaller. This holds for the table, for the middle and for the ends.', wrong: 'Takes the word that got there first when several are level', shows: { said: [4, 2], spans: [[0, 1]] } },
    { title: 'Returning the count', text: 'Asked for is the word. The number of times is only needed to compare, so keep both side by side.', wrong: 'Returns how often instead of which word', shows: { said: [5, 5], spans: [[0, 1]] } },
    { title: 'Letting words leave the middle', text: 'When the leader loses a count, the next best word is unknown, and to find it you have to look through all counts. The noted leader avoids that: add the left end last, read the answer, and put back what the note says.' },
  ],
  questions: [
    { q: 'Why do blocks of √n places fit best?', a: 'Large blocks mean long ends, small blocks mean many walks over the list. With n words and blocks of size s there are about n / s walks of n steps, and each question has ends of up to 2s words. With as many questions as words the two are in balance at s = √n.' },
    { q: 'Is there a tree that does this in log n steps?', a: 'None is known. A segment tree needs a rule that makes the answer of a range out of the answers of its halves, and the favourite of the whole can be second in both. For this question about √n steps per span is close to the best anybody has found.' },
    { q: 'What if I only want words that fill more than half of the span?', a: 'Then a segment tree works. A word with more than half of the whole has more than half of at least one part, so two candidates are enough at each node. A search in its list of places tells whether one of them really makes it.' },
    { q: 'What if the words change in between?', a: 'The table of winners would have to be filled anew after each change. If the changes are known as well, the questions can be put in an order by left block, right block and time. That takes about n to the power of 5/3 steps.' },
    { q: 'Which of the two fast ways should I write?', a: 'If all questions are known, the growing middle: it is shorter and needs no table. If somebody waits for each answer before he asks the next question, only the prepared winners will do.' },
  ],
  related: ['different-values-in-a-range', 'sum-of-every-k-th-place', 'value-that-fills-more-than-half', 'smallest-missing-number-in-a-range'],
}
