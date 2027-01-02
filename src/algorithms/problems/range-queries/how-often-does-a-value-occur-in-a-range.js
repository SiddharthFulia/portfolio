const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (k) => (k === 0 ? 'never' : k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`)
const and = (list) => list.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const places = (list) => `${list.length === 1 ? 'place' : 'places'} ${and(list)}`
const ROW = { type: 'row', label: 'songs in the order in which they were played' }
// The places of each song, one line per song. `tone` names cells as [song, entry].
const lists = (where, tone = {}) => {
  const songs = [...where.keys()].sort((a, b) => a - b)
  return { rows: songs.map((s) => where.get(s)), left: songs.map((s) => `song ${s}`), tone: Object.fromEntries(Object.entries(tone).map(([t, cells]) => [t, cells.map(([s, k]) => [songs.indexOf(s), k])])) }
}

export default {
  rank: 28012,
  title: 'How often was this song played',
  known: ['binary search', 'range queries'],
  also: ['count occurrences in range', 'range frequency queries', 'positions list and bisect'],
  level: 'medium',
  sections: ['hashing', 'binary-search'],
  parts: { 'range-queries': 'count-and-rank' },
  tags: ['hash map', 'binary search', 'counting'],
  topics: ['hash-tables', 'searching'],
  about: 'A radio station has a long list of songs. Say for many questions how often one song occurs between two places.',

  task: [
    'A radio station writes down what it plays. `plays[i]` is the number of the song at place `i`, and the first song has place 0. The musicians are paid by how often their song was on the air.',
    'An entry `[first, last, song]` of `questions` asks: how often was this song played from place `first` to place `last`, both included? Return one count for each question, in the same order. For a song that does not occur there the count is 0.',
  ],
  call: {
    name: 'countPlays',
    takes: {
      plays: { type: 'int[]', label: 'Songs in the order played', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 10 },
      questions: { type: 'int[][]', label: 'First place, last place, song', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 5 },
    },
    gives: 'int[]',
    valid({ plays, questions }) {
      for (const q of questions) {
        if (q.length !== 3) return 'Each question has three numbers: first place, last place, song.'
        if (q[0] > q[1]) return 'The first place may not be larger than the last one.'
        if (q[1] >= plays.length) return `The last place on the list is ${plays.length - 1}.`
        if (q[2] < 1) return 'Songs have numbers from 1 on.'
      }
      return undefined
    },
  },
  examples: [
    { in: { plays: [7, 3, 7, 5, 3, 7, 7, 2], questions: [[1, 6, 7], [0, 2, 7], [3, 7, 3], [2, 5, 9]] }, out: [3, 2, 1, 0], why: 'Song 7 is at the places 0, 2, 5 and 6. Three of them lie between 1 and 6, two between 0 and 2. Song 3 is at 1 and 4, and only 4 counts. Song 9 was never played.' },
    { in: { plays: [12, 12, 12, 12], questions: [[1, 2, 12], [3, 3, 12], [0, 3, 21]] }, out: [2, 1, 0], why: 'Both ends count. A question may also be about one place only.' },
    { in: { plays: [4, 8, 4], questions: [[0, 2, 4], [1, 1, 4]] }, out: [2, 0], why: 'The song comes before and after place 1, but not there.' },
  ],
  limits: [
    { is: '1 to 200,000 songs on the list', so: 'The list does not change. So it is worth preparing something before the first question.', met: ({ plays }) => plays.length === 200000 },
    { is: '1 to 200,000 questions', so: 'If each of them walks through 200,000 places, that makes 40 billion steps.', met: ({ questions }) => questions.length === 200000 },
    { is: 'Song numbers from 1 to 1,000,000,000', so: 'A table with a place for every possible number would be far too large. Only the songs on the list matter.' },
  ],
  hints: [
    'For a question about song 7 you look at many places with other songs. What would you have to write down to see only its own?',
    'Put down the places of each song in a list of its own. In which order do they come if you walk through `plays` once?',
    'The places of a song are sorted. How many are smaller than `first`, and how many are not larger than `last`?',
  ],
  asks: {
    views: { plays: ROW },
    *steps({ plays }) {
      yield { say: 'Eight songs were played. Song 7 was on the air most often.', plays: { cells: plays, tone: { pair: [0, 2, 5, 6] } } }
      yield { say: 'How often was song 7 played from place 1 to place 6? At 2, 5 and 6, so three times.', plays: { cells: plays, tone: { good: [2, 5, 6], gone: [0, 7] }, span: { asked: [1, 6] } } }
      yield { say: 'From place 0 to 2 it was played twice. Both ends of the range count.', plays: { cells: plays, tone: { good: [0, 2], gone: range(3, 8) }, span: { asked: [0, 2] } } }
      yield { say: 'Song 3 from place 3 on: the one at place 1 is too early, the one at place 4 counts.', plays: { cells: plays, tone: { good: [4], bad: [1], gone: [0, 2] }, span: { asked: [3, 7] } } }
      yield { say: 'Nobody played song 9, so its count is 0. Return 3, 2, 1, 0.', plays: { cells: plays, span: { asked: [2, 5] } } }
    },
  },
  hidden: [
    { name: 'A single song', in: { plays: [1], questions: [[0, 0, 1], [0, 0, 1000000000]] }, breaks: 'Code that stops with an error when a song does not occur at all.', catches: ['Leaves out the place last'] },
    { name: 'At the very beginning and end', in: { plays: [9, 1, 1, 9], questions: [[0, 3, 9], [0, 0, 9], [3, 3, 9], [1, 2, 9]] }, breaks: 'Leaving out one of the two ends. The song is exactly there.', catches: ['Leaves out the place last', 'Leaves out the place first'] },
    { name: 'Between two times', in: { plays: [2, 5, 5, 5, 2], questions: [[1, 3, 2], [1, 4, 2], [0, 3, 2], [2, 2, 5]] }, breaks: 'Counting in the whole list. The song is there, but outside the range.', catches: ['Counts in the whole list', 'Counts everything up to last'] },
    { name: 'One question only', in: { plays: [8, 2, 2, 8], questions: [[1, 3, 8]] }, breaks: 'Forgetting to take away what was played before the range. Only the second time counts.', catches: ['Counts everything up to last', 'Counts in the whole list'] },
    { name: 'Other songs in between', in: { plays: [6, 1, 2, 3, 4, 6], questions: [[0, 5, 6], [0, 4, 6], [1, 5, 6]] }, breaks: 'Taking the way from the first time to the last time for the count.', catches: ['Takes the distance between two times'] },
    { name: 'The same song all the time', in: { plays: [3, 3, 3, 3, 3, 3, 3], questions: [[0, 6, 3], [2, 4, 3], [6, 6, 3], [0, 0, 3]] }, breaks: 'A search that stops at any entry instead of the first one that fits.', catches: ['Leaves out the place first', 'Counts everything up to last'] },
    { name: 'Very large song numbers', in: { plays: [1000000000, 999999999, 1000000000, 1], questions: [[0, 3, 1000000000], [1, 2, 999999999], [0, 3, 500000000]] }, breaks: 'A table with one place for each possible number.' },
    { name: 'A thousand songs, by chance', size: 1000, make: 'random', breaks: 'Anything that is only right for a few places.', catches: ['Takes the distance between two times', 'Counts in the whole list'] },
    { name: 'Largest size, one song only', size: 200000, make: (r, n) => ({ plays: Array(n).fill(77), questions: r.list(n, () => [r.int(0, Math.floor(n / 9)), n - 1 - r.int(0, Math.floor(n / 9)), 77]) }), want: ({ questions }) => questions.map(([a, b]) => b - a + 1), breaks: 'Walking through the range, and also walking through all places of the song.', catches: ['walk-through-the-range'] },
    { name: 'Largest size, each song once', size: 200000, make: (r, n) => { const plays = r.shuffle(range(1, n + 1)); return { plays, questions: r.list(n, () => [r.int(0, Math.floor(n / 9)), n - 1 - r.int(0, Math.floor(n / 9)), r.int(1, n)]) } }, breaks: 'Going through all different songs for each question. There are 200,000 of them.', catches: ['walk-through-the-range'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Ranges of every length with songs that come back again and again.', catches: ['walk-through-the-range'] },
  ],
  random: (r, n) => {
    const count = n ?? r.int(1, 10), songs = r.ints(n === undefined ? r.int(1, 4) : Math.ceil(count / 50), 1, n === undefined ? 9 : 1000000000), plays = r.list(count, () => r.pick(songs))
    return { plays, questions: r.list(n ?? r.int(1, 5), () => { const a = r.int(0, count - 1), b = r.int(0, count - 1); return [Math.min(a, b), Math.max(a, b), r.chance(0.1) ? r.int(1, 9) : r.pick(songs)] }) }
  },
  worst: (n) => ({ plays: Array(n).fill(1), questions: Array.from({ length: n }, () => [0, n - 1, 1]) }),

  approaches: [
    {
      id: 'walk-through-the-range',
      name: 'Walk through each range',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'For q questions. 200,000 questions about the whole list are 40 billion comparisons, the same ones over and over.',
      idea: [
        'For each question go from place `first` to place `last` and compare every song with the one that is asked for.',
        'Each hit counts one. Nothing is prepared, and the next question starts from the beginning.',
      ],
      right: 'Every place of the range is looked at exactly once, and no place outside of it. So the counter has just the number of hits in the range.',
      use: 'For a handful of questions. Then preparing a list for each song would be more work than the questions themselves.',
      views: { plays: ROW },
      *steps({ plays, questions }) {
        const out = []
        for (const [first, last, song] of questions) {
          const hits = range(first, last + 1).filter((i) => plays[i] === song)
          out.push(hits.length)
          yield { at: hits.length ? ['begin', 'compare', 'hit', 'write'] : ['begin', 'compare', 'write'], say: `Places ${first} to ${last}, ${last - first + 1} ${last === first ? 'comparison' : 'comparisons'}: song ${song} is ${hits.length ? `at ${places(hits)}. Played ${times(hits.length)}.` : 'not among them, so 0.'}`, vars: { first, last, song, count: hits.length }, plays: { cells: plays, tone: { good: hits, now: range(first, last + 1).filter((i) => !hits.includes(i)) }, span: { asked: [first, last] } } }
        }
        yield { at: 'done', say: `One count for each question: ${out.join(', ')}.`, vars: {}, plays: { cells: plays } }
        return out
      },
      code: {
        python: `
def count_plays(plays, questions):
    counts = []
    for first, last, song in questions:
        count = 0                            #@ begin
        for i in range(first, last + 1):
            if plays[i] == song:             #@ compare
                count += 1                   #@ hit
        counts.append(count)                 #@ write
    return counts                            #@ done
`,
        js: `
function countPlays(plays, questions) {
  const counts = [];
  for (const [first, last, song] of questions) {
    let count = 0;                           //@ begin
    for (let i = first; i <= last; i++) {
      if (plays[i] === song) {               //@ compare
        count++;                             //@ hit
      }
    }
    counts.push(count);                      //@ write
  }
  return counts;                             //@ done
}
`,
        java: `
class Solution {
  static int[] countPlays(int[] plays, int[][] questions) {
    int[] counts = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int first = questions[q][0], last = questions[q][1], song = questions[q][2];
      int count = 0;                         //@ begin
      for (int i = first; i <= last; i++) {
        if (plays[i] == song) {              //@ compare
          count++;                           //@ hit
        }
      }
      counts[q] = count;                     //@ write
    }
    return counts;                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> countPlays(vector<int>& plays, vector<vector<int>>& questions) {
  vector<int> counts;
  for (auto& q : questions) {
    int first = q[0], last = q[1], song = q[2];
    int count = 0;                           //@ begin
    for (int i = first; i <= last; i++) {
      if (plays[i] == song) {                //@ compare
        count++;                             //@ hit
      }
    }
    counts.push_back(count);                 //@ write
  }
  return counts;                             //@ done
}
`,
      },
    },
    {
      id: 'the-places-of-each-song',
      name: 'A list of places for each song',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'One walk puts n places into lists. A question needs two searches, and even if one song was played 200,000 times, each takes 18 steps at most.',
      idea: [
        'Walk through `plays` once and write each place into the list of its song. A hash map leads from the song to its list.',
        'The places come in rising order, so each list is sorted by itself. Therefore a binary search can tell how many entries are smaller than a given place.',
        'A question is the difference of two such numbers: the places before `last` + 1, less the places before `first`. What is left lies in the range.',
      ],
      right: 'A place of the song lies in the range exactly if it is smaller than `last` + 1 and not smaller than `first`. Every place before `first` is also before `last` + 1, so the subtraction takes away just the ones that came too early. A song without a list was never played.',
      use: 'For a list that stays as it is, and for questions that come one at a time. New plays at the end are no trouble either: add the place to its list.',
      views: { plays: ROW, where: { type: 'grid', label: 'at which places each song was played' } },
      *steps({ plays, questions }) {
        const where = new Map(), out = []
        for (const [i, song] of plays.entries()) {
          const known = where.has(song)
          if (!known) where.set(song, [])
          where.get(song).push(i)
          yield { at: 'note', say: `Place ${i} has song ${song}. ${known ? `Add ${i} to its list, behind ${where.get(song).at(-2)}.` : 'It is new, so it gets a list of its own.'}`, vars: { i }, plays: { cells: plays, tone: { now: [i], gone: range(0, i) } }, where: lists(where, { now: [[song, where.get(song).length - 1]] }) }
        }
        for (const [first, last, song] of questions) {
          const own = where.get(song), draw = (at, say, vars, tone = {}) => ({ at, say, vars: { first, last, song, ...vars }, plays: { cells: plays, span: { asked: [first, last] }, tone: { good: (own ?? []).filter((i) => i >= first && i <= last) } }, where: lists(where, tone) })
          if (!own) {
            out.push(0)
            yield draw('none', `Song ${song} has no list, so it was never played. The count is 0.`, {})
            continue
          }
          const upTo = own.filter((i) => i <= last).length, early = own.filter((i) => i < first).length
          yield draw('last', `Song ${song} up to place ${last}: ${upTo === 0 ? 'no entry is' : upTo < own.length ? `${upTo} of the ${own.length} entries ${upTo === 1 ? 'is' : 'are'}` : upTo === 1 ? 'its only entry is' : upTo === 2 ? 'both entries are' : `all ${upTo} entries are`} smaller than ${last + 1}.`, { upTo }, { now: range(0, upTo).map((k) => [song, k]) })
          out.push(upTo - early)
          yield draw('first', `${early === 0 ? `No entry is smaller than ${first}` : `${early} of them ${early === 1 ? 'is' : 'are'} smaller than ${first}`}, so ${upTo} − ${early} = ${upTo - early}.`, { upTo, early }, { good: range(early, upTo).map((k) => [song, k]), bad: range(0, early).map((k) => [song, k]) })
        }
        yield { at: 'done', say: `The answers in the order of the questions: ${out.join(', ')}.`, vars: {}, plays: { cells: plays }, where: lists(where) }
        return out
      },
      code: {
        python: `
from bisect import bisect_left

def count_plays(plays, questions):
    where = {}
    for i, song in enumerate(plays):
        where.setdefault(song, []).append(i)     #@ note
    counts = []
    for first, last, song in questions:
        own = where.get(song)
        if own is None:
            counts.append(0)                     #@ none
            continue
        up_to = bisect_left(own, last + 1)       #@ last
        counts.append(up_to - bisect_left(own, first))  #@ first
    return counts                                #@ done
`,
        js: `
// How many entries of a sorted list are smaller than x
function smaller(list, x) {
  let low = 0, high = list.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (list[mid] < x) low = mid + 1;
    else high = mid;
  }
  return low;
}

function countPlays(plays, questions) {
  const where = new Map();
  plays.forEach((song, i) => {
    if (!where.has(song)) where.set(song, []);
    where.get(song).push(i);                     //@ note
  });
  return questions.map(([first, last, song]) => {  //@ done
    const own = where.get(song);
    if (!own) return 0;                          //@ none
    const upTo = smaller(own, last + 1);         //@ last
    return upTo - smaller(own, first);           //@ first
  });
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  // How many entries of a sorted list are smaller than x
  static int smaller(List<Integer> list, int x) {
    int low = 0, high = list.size();
    while (low < high) {
      int mid = (low + high) / 2;
      if (list.get(mid) < x) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static int[] countPlays(int[] plays, int[][] questions) {
    Map<Integer, List<Integer>> where = new HashMap<>();
    for (int i = 0; i < plays.length; i++) {
      where.computeIfAbsent(plays[i], s -> new ArrayList<>()).add(i);  //@ note
    }
    int[] counts = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int first = questions[q][0], last = questions[q][1];
      List<Integer> own = where.get(questions[q][2]);
      if (own == null) continue;                 //@ none
      int upTo = smaller(own, last + 1);         //@ last
      counts[q] = upTo - smaller(own, first);    //@ first
    }
    return counts;                               //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> countPlays(vector<int>& plays, vector<vector<int>>& questions) {
  unordered_map<int, vector<int>> where;
  for (int i = 0; i < (int)plays.size(); i++) {
    where[plays[i]].push_back(i);                //@ note
  }
  vector<int> counts(questions.size(), 0);
  for (int q = 0; q < (int)questions.size(); q++) {
    int first = questions[q][0], last = questions[q][1];
    auto found = where.find(questions[q][2]);
    if (found == where.end()) continue;          //@ none
    vector<int>& own = found->second;
    auto upTo = lower_bound(own.begin(), own.end(), last + 1);  //@ last
    counts[q] = upTo - lower_bound(own.begin(), own.end(), first);  //@ first
  }
  return counts;                                 //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves out the place last',
      js: `
function countPlays(plays, questions) {
  const where = new Map();
  plays.forEach((song, i) => (where.has(song) ? where.get(song).push(i) : where.set(song, [i])));
  const smaller = (list, x) => {
    let low = 0, high = list.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (list[mid] < x) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  return questions.map(([first, last, song]) => {
    const own = where.get(song) ?? [];
    return smaller(own, last) - smaller(own, first);
  });
}
`,
    },
    {
      name: 'Leaves out the place first',
      js: `
function countPlays(plays, questions) {
  const where = new Map();
  plays.forEach((song, i) => (where.has(song) ? where.get(song).push(i) : where.set(song, [i])));
  const smaller = (list, x) => {
    let low = 0, high = list.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (list[mid] < x) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  return questions.map(([first, last, song]) => {
    const own = where.get(song) ?? [];
    return smaller(own, last + 1) - smaller(own, first + 1);
  });
}
`,
    },
    {
      name: 'Counts in the whole list',
      js: `
function countPlays(plays, questions) {
  const counts = new Map();
  for (const song of plays) counts.set(song, (counts.get(song) ?? 0) + 1);
  return questions.map(([first, last, song]) => Math.min(last - first + 1, counts.get(song) ?? 0));
}
`,
    },
    {
      name: 'Counts everything up to last',
      js: `
function countPlays(plays, questions) {
  const where = new Map();
  plays.forEach((song, i) => (where.has(song) ? where.get(song).push(i) : where.set(song, [i])));
  return questions.map(([, last, song]) => {
    const own = where.get(song) ?? [];
    let low = 0, high = own.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (own[mid] <= last) low = mid + 1;
      else high = mid;
    }
    return low;
  });
}
`,
    },
    {
      name: 'Takes the distance between two times',
      js: `
function countPlays(plays, questions) {
  const where = new Map();
  plays.forEach((song, i) => (where.has(song) ? where.get(song).push(i) : where.set(song, [i])));
  const smaller = (list, x) => {
    let low = 0, high = list.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (list[mid] < x) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  return questions.map(([first, last, song]) => {
    const own = where.get(song) ?? [];
    const a = smaller(own, first), b = smaller(own, last + 1) - 1;
    return b < a ? 0 : own[b] - own[a] + 1;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing one of the ends', text: 'Both ends belong to the range. Count the places smaller than `last` + 1, and take away those smaller than `first`. With “smaller than `last`” the song at the end is missing.', wrong: 'Leaves out the place last', shows: { plays: [8, 8], questions: [[0, 1, 8]] } },
    { title: 'Subtracting places instead of numbers of places', text: 'The search gives a position in the list of the song. Two positions tell how many entries lie between them. The entries themselves are places on the air, and other songs were played in between.', wrong: 'Takes the distance between two times', shows: { plays: [5, 1, 5], questions: [[0, 2, 5]] } },
    { title: 'One counter per song', text: 'A single counter says how often a song was played in all. It knows nothing about when. Keep the places, then every range can be answered.', wrong: 'Counts in the whole list', shows: { plays: [4, 6, 4, 6], questions: [[0, 1, 4], [1, 3, 4]] } },
    { title: 'Creating lists while asking', text: 'In C++ `where[song]` makes an empty list for a song that has none. The answer stays right, but the map grows with each such question. Use `find`, or `get` in the other languages.' },
  ],
  questions: [
    { q: 'Can it be done without a binary search?', a: 'Yes, if all questions are known beforehand. Walk through the list once and keep a counter per song. For each question read the counter of its song just before `first` and just after `last`, and subtract. That takes n + q steps, but it cannot answer a question that comes later.' },
    { q: 'What if songs at old places change?', a: 'Then a place has to leave one list and enter the middle of another, and that moves many entries. Use a sorted set that can count, or a Fenwick tree for each song over its own places.' },
    { q: 'Does a segment tree help?', a: 'It would have to keep a counter for each song in every node. A node near the top knows many songs, so this needs much more room, and each question has to ask about 2 · 17 nodes.' },
  ],
  related: ['most-frequent-value-in-a-range', 'value-at-a-point-in-time', 'sum-of-a-range-many-questions'],
}
