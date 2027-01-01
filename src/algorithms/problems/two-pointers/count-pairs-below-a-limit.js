const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const pairsOf = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`

// The sums of all pairs: the shorter song on the left, the longer one above. Row i, column j - 1
const table = (s) => ({ rows: s.slice(0, -1).map((a, i) => s.slice(1).map((b, j) => (j >= i ? a + b : ''))), left: s.slice(0, -1), top: s.slice(1) })
const SUMS = { type: 'grid', label: 'sums of the pairs' }

export default {
  rank: 693,
  title: 'How many pairs stay below a limit',
  also: ['count pairs whose sum is less than target', 'count pairs with sum less than k', 'pairs with a smaller sum'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['two pointers', 'sorting', 'counting', 'prefix sums'],
  topics: ['arrays', 'sorting'],
  about: 'Count the pairs of numbers in a list that together stay under a given limit, without looking at every pair.',

  task: [
    'A radio host has `time` seconds left until the news and wants to play two different songs. `songs` holds the lengths of all songs on the shelf in seconds, in any order.',
    'Both songs together have to be **shorter** than `time`, because she still has to say good evening. A pair that fills the time exactly does not fit.',
    'Return how many different pairs she can choose from. The order in which the two are played does not matter. Two songs of equal length are still two different songs.',
  ],
  call: {
    name: 'pairsThatFit',
    takes: {
      songs: { type: 'int[]', label: 'Lengths of the songs', min: 1, max: 10000, least: 0, upTo: 100000, most: 7 },
      time: { type: 'int', label: 'Time until the news', min: 1, max: 20000, most: 20 },
    },
    gives: 'long',
  },
  examples: [
    { in: { songs: [4, 7, 2, 5, 9, 3], time: 10 }, out: 7, why: 'The song of 2 fits with 3, 4, 5 and 7, the 3 also with 4 and 5, and the 4 with 5. The songs of 3 and 7 fill the 10 seconds exactly, so they are out.' },
    { in: { songs: [6, 6, 6], time: 12 }, out: 0, why: 'Any two of them make 12, and that is not shorter than 12.' },
    { in: { songs: [5, 1, 5, 1], time: 7 }, out: 5, why: 'Each 5 fits with each 1, that is four pairs, and the two songs of 1 fit as well. The two songs of 5 are too long together.' },
  ],
  limits: [
    { is: '0 to 100,000 songs', so: 'There may be almost 5 billion pairs. So looking at each of them is too slow, and the answer itself is too large for 32 bits.' },
    { is: 'Lengths from 1 to 10,000 seconds, a time from 1 to 20,000' },
  ],
  hints: [
    'The task asks how many, not which ones. Does the order of the songs on the shelf play any part? If not, which order would help you?',
    'Sort the songs and add the shortest and the longest. If even this pair is too long, what does that say about the longest song?',
    'And if the two fit: what do you know about the shortest song together with each of the others? Count all these pairs at once.',
  ],
  asks: {
    views: { songs: { type: 'row', label: 'songs' }, pairs: { type: 'items', label: 'pairs that fit' } },
    *steps({ songs, time }) {
      const draw = (say, tone, pairs) => ({ say, vars: { time }, songs: { cells: songs, tone }, ...(pairs ? { pairs: { cells: pairs } } : {}) })
      yield draw(`Six songs, and ${time} seconds until the news. Two songs together have to be shorter than that.`, {}, [])
      yield draw('4 and 5 make 9. There is a second left, so this pair fits.', { good: [0, 3] }, ['4 + 5'])
      yield draw('5 and 4 is the same pair again. It counts once.', { pair: [3, 0] })
      yield draw('7 and 3 make exactly 10. That is not shorter than 10, so it does not count.', { bad: [1, 5] })
      yield draw('Two different songs, so 4 and 4 is not a pair here. The song is there only once.', { bad: [0] })
      yield draw('These are all pairs that fit. The answer is their number, 7.', {}, ['4 + 5', '4 + 2', '4 + 3', '7 + 2', '2 + 5', '2 + 3', '5 + 3'])
    },
  },
  cases: [
    { name: 'No songs', in: { songs: [], time: 5 } },
    { name: 'A single song', in: { songs: [2], time: 9 } },
    { name: 'Two songs, just too long', in: { songs: [4, 3], time: 7 } },
    { name: 'Two songs, just short enough', in: { songs: [4, 3], time: 8 } },
    { name: 'Every pair fits', in: { songs: [3, 1, 2, 1, 3], time: 7 } },
    { name: 'One song alone is too long', in: { songs: [30, 2, 3, 2], time: 6 } },
    { name: 'One, two and three digits', in: { songs: [100, 9, 10, 95, 8], time: 106 } },
    { name: 'A single second', in: { songs: [1, 1, 1], time: 1 } },
    { name: 'Longest songs and longest time', in: { songs: [10000, 10000, 9999], time: 20000 } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n !== undefined) return { songs: r.ints(n, 1, 10000), time: r.int(6000, 14000) }
    const most = r.pick([4, 9])
    return { songs: r.ints(r.int(0, 7), 1, most), time: r.int(2, 2 * most) }
  },
  worst: (n) => ({ songs: range(0, n).map(() => 180), time: 400 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Add up every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each song is added to every later one. For n songs these are n · (n − 1) / 2 sums.',
      idea: ['Take the first song and add each later one to it. If the sum is below the time, count the pair. Then take the second song, and so on.'],
      right: 'With the second song always further back in the list than the first, each pair of two different songs comes up once: never twice in both orders, and never a song with itself.',
      use: 'For a few thousand songs, or when you need the pairs themselves and there are few of them.',
      views: { songs: { type: 'row', label: 'songs' } },
      *steps({ songs, time }) {
        let count = 0
        yield { at: 'begin', say: songs.length > 1 ? 'Add every song to each song behind it and compare the sum with the time.' : 'There are not even two songs, so there is no pair.', vars: { count, time }, songs: { cells: songs } }
        for (let i = 0; i < songs.length; i++) for (let j = i + 1; j < songs.length; j++) {
          const sum = songs[i] + songs[j], fits = sum < time
          if (fits) count++
          yield { at: fits ? ['add', 'fits'] : 'add', say: `${songs[i]} + ${songs[j]} = ${sum}. ${fits ? 'That is short enough.' : sum === time ? 'That fills the time exactly, so it does not fit.' : 'Too long.'}`, vars: { sum, count, time }, songs: { cells: songs, at: { i, j }, tone: { gone: range(0, i), [fits ? 'good' : 'bad']: [i, j] } } }
        }
        yield { at: 'end', say: `All pairs have been added up. The answer is ${count}.`, vars: { count, time }, songs: { cells: songs } }
        return count
      },
      code: {
        python: `
def pairs_that_fit(songs, time):
    count = 0                                  #@ begin
    for i in range(len(songs)):
        for j in range(i + 1, len(songs)):
            if songs[i] + songs[j] < time:     #@ add
                count += 1                     #@ fits
    return count                               #@ end
`,
        js: `
function pairsThatFit(songs, time) {
  let count = 0;                               //@ begin
  for (let i = 0; i < songs.length; i++) {
    for (let j = i + 1; j < songs.length; j++) {
      if (songs[i] + songs[j] < time) {        //@ add
        count++;                               //@ fits
      }
    }
  }
  return count;                                //@ end
}
`,
        java: `
class Solution {
  static long pairsThatFit(int[] songs, int time) {
    long count = 0;                            //@ begin
    for (int i = 0; i < songs.length; i++) {
      for (int j = i + 1; j < songs.length; j++) {
        if (songs[i] + songs[j] < time) {      //@ add
          count++;                             //@ fits
        }
      }
    }
    return count;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long pairsThatFit(const vector<int>& songs, int time) {
  long long count = 0;                         //@ begin
  for (size_t i = 0; i < songs.size(); i++) {
    for (size_t j = i + 1; j < songs.size(); j++) {
      if (songs[i] + songs[j] < time) {        //@ add
        count++;                               //@ fits
      }
    }
  }
  return count;                                //@ end
}
`,
      },
    },
    {
      id: 'table-of-lengths',
      name: 'A table: how many songs are shorter',
      time: 'O(n + t)', space: 'O(t)',
      cost: 't is the time. The table has t + 1 places, and filling it takes n + t steps. After that each song costs a single look.',
      idea: [
        'Take one song. Its partner has to be shorter than what is left, `time - song`. So the question is always the same: how many songs are shorter than so and so many seconds?',
        'Work that out once for every length. Count how many songs have each length, then add up from the left. Now `shorter[x]` says how many songs are shorter than `x`.',
        'Go through the songs and add what the table says. If a song is itself shorter than what is left, it has been counted as its own partner, so take one off. At the end every pair has been found from both sides. Halve the number.',
      ],
      right: 'The table is right because a song is shorter than `x` exactly if its length is one of those before `x`. Each pair that fits is counted once from the first song and once from the second, so exactly twice. The pairs of a song with itself have been taken off one by one.',
      use: 'When the lengths are small numbers and the time is asked for again and again. With lengths up to a billion the table would not fit into memory.',
      views: { songs: { type: 'row', label: 'songs' }, shorter: { type: 'row', label: 'shorter[x]: songs shorter than x' } },
      *steps({ songs, time }) {
        const many = Array(time + 1).fill(0), shorter = Array(time + 1).fill(0)
        for (const song of songs) if (song < time) many[song + 1]++
        for (let x = 1; x <= time; x++) shorter[x] = shorter[x - 1] + many[x]
        const cells = shorter.slice(0, time)
        let count = 0
        const upTo = (x) => cells.map((c, k) => (k <= x ? c : ''))
        yield { at: 'count', say: `For each number of seconds x: how many songs are shorter than x? No song is shorter than ${time > 1 ? '0 or 1' : '0'}.`, vars: { count, time }, songs: { cells: songs }, shorter: { cells: upTo(1) } }
        const steps = range(2, time).filter((x) => many[x])
        for (const x of steps) yield { at: 'fill', say: `x = ${x}: ${many[x] === 1 ? `one song has the length ${x - 1}` : `${many[x]} songs have the length ${x - 1}`}. ${shorter[x - 1] ? `With the ${shorter[x - 1]} that ${shorter[x - 1] === 1 ? 'is' : 'are'} even shorter that makes ${shorter[x]}` : `None is even shorter, so that makes ${shorter[x]}`}.`, vars: { count, time }, songs: { cells: songs, tone: { pair: songs.flatMap((s, k) => (s === x - 1 ? [k] : [])) } }, shorter: { cells: upTo(x), at: { x }, tone: { now: [x] } } }
        yield { at: 'fill', say: `Where no song has exactly this length, the number stays the same. Now the table is ready.`, vars: { count, time }, songs: { cells: songs }, shorter: { cells } }
        for (const [i, song] of songs.entries()) {
          const left = time - song, self = song < left
          if (left <= 0) { yield { at: 'song', say: `Song ${song}: nothing is left of the ${time} seconds, so it has no partner.`, vars: { count, time }, songs: { cells: songs, tone: { bad: [i] } }, shorter: { cells } }; continue }
          count += shorter[left] - (self ? 1 : 0)
          yield { at: self ? ['song', 'look', 'self'] : ['song', 'look'], say: `Song ${song}: ${left === 1 ? '1 second is' : `${left} seconds are`} left, and ${shorter[left] === 1 ? '1 song is' : `${shorter[left] || 'no'} songs are`} shorter than that.${self ? ` It is one of them itself, so add ${shorter[left] - 1}.` : shorter[left] ? ` Add ${shorter[left]}.` : ' Nothing to add.'}`, vars: { left, count, time }, songs: { cells: songs, tone: { gone: range(0, i), now: [i], good: songs.flatMap((x, k) => (k !== i && x < left ? [k] : [])) } }, shorter: { cells, at: { left }, tone: { pair: [left] } } }
        }
        yield { at: 'half', say: `Each pair was found from both of its songs. Half of ${count} is ${count / 2}, the answer.`, vars: { count, time }, songs: { cells: songs }, shorter: { cells } }
        return count / 2
      },
      code: {
        python: `
def pairs_that_fit(songs, time):
    shorter = [0] * (time + 1)
    for song in songs:
        if song < time:
            shorter[song + 1] += 1        #@ count
    for x in range(1, time + 1):
        shorter[x] += shorter[x - 1]      #@ fill
    count = 0
    for song in songs:
        left = time - song                #@ song
        if left > 0:
            count += shorter[left]        #@ look
        if song < left:
            count -= 1                    #@ self
    return count // 2                     #@ half
`,
        js: `
function pairsThatFit(songs, time) {
  const shorter = new Array(time + 1).fill(0);
  for (const song of songs) {
    if (song < time) shorter[song + 1]++;   //@ count
  }
  for (let x = 1; x <= time; x++) {
    shorter[x] += shorter[x - 1];           //@ fill
  }
  let count = 0;
  for (const song of songs) {
    const left = time - song;               //@ song
    if (left > 0) count += shorter[left];   //@ look
    if (song < left) count--;               //@ self
  }
  return count / 2;                         //@ half
}
`,
        java: `
class Solution {
  static long pairsThatFit(int[] songs, int time) {
    int[] shorter = new int[time + 1];
    for (int song : songs) {
      if (song < time) shorter[song + 1]++;   //@ count
    }
    for (int x = 1; x <= time; x++) {
      shorter[x] += shorter[x - 1];           //@ fill
    }
    long count = 0;
    for (int song : songs) {
      int left = time - song;                 //@ song
      if (left > 0) count += shorter[left];   //@ look
      if (song < left) count--;               //@ self
    }
    return count / 2;                         //@ half
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long pairsThatFit(const vector<int>& songs, int time) {
  vector<int> shorter(time + 1, 0);
  for (int song : songs) {
    if (song < time) shorter[song + 1]++;   //@ count
  }
  for (int x = 1; x <= time; x++) {
    shorter[x] += shorter[x - 1];           //@ fill
  }
  long long count = 0;
  for (int song : songs) {
    int left = time - song;                 //@ song
    if (left > 0) count += shorter[left];   //@ look
    if (song < left) count--;               //@ self
  }
  return count / 2;                         //@ half
}
`,
      },
    },
    {
      id: 'close-in',
      name: 'Close in from both ends, count in groups',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. After it each look settles one song, so n − 1 looks are enough. The sorted copy takes n places.',
      idea: [
        'Sort the songs. `lo` stands at the shortest, `hi` at the longest.',
        'If the two are too long together, the longest song is out: it was just tried with the shortest partner there is. `hi` moves down.',
        'If they fit, the shortest song fits with **every** song up to `hi`, because none of them is longer. These are `hi - lo` pairs, counted with one look. The shortest song is settled, and `lo` moves up.',
      ],
      right: 'Each look settles one song for good. When `hi` goes, all its partners would make the sum even longer. When `lo` goes, all its pairs with the songs still in play are counted, and the songs beyond `hi` do not fit with it, because each of them has already failed with a song that is no longer. So every pair is counted once or ruled out.',
      use: 'The way to go, for numbers of any size. The same step works whenever you are asked how many pairs lie under or over a limit.',
      views: { songs: { type: 'row', label: 'songs, sorted' }, sums: SUMS },
      *steps({ songs, time }) {
        const s = inOrder(songs), n = s.length, t = table(s)
        let lo = 0, hi = n - 1, count = 0
        const good = [], bad = []
        const draw = (at, say, tone = {}, now = {}) => ({ at, say, vars: { count, time }, songs: { cells: s, at: n ? { lo, hi } : {}, tone: { gone: range(0, n).filter((i) => i < lo || i > hi), ...tone } }, sums: { ...(n > 1 ? t : { rows: [['']] }), tone: { good, gone: bad, ...now } } })
        yield draw('sort', n > 1 ? 'Sort the songs. The table shows the sums of all pairs, but we look at one per step only.' : 'There are not even two songs, so there is no pair.')
        while (lo < hi) {
          const a = s[lo], b = s[hi], sum = a + b, fits = sum < time, group = hi - lo
          const cells = fits ? range(lo + 1, hi + 1).map((j) => [lo, j - 1]) : range(lo, hi).map((i) => [i, hi - 1])
          if (fits) count += group
          yield fits
            ? draw(['look', 'fits'], `${a} + ${b} = ${sum} fits. ${group === 1 ? `Nothing lies between them, so add 1.` : `The songs between them are no longer than ${b}, so they fit with the ${a} too. Add ${group} at once.`}`, { now: [lo], good: range(lo + 1, hi + 1) }, { good: [...good, ...cells] })
            : draw(['look', 'out'], `${a} + ${b} = ${sum} ${sum === time ? 'fills the time exactly' : 'is too long'}. ${a} is the shortest partner left for the ${b}, so the ${b} is out.`, { pair: [lo], bad: [hi] }, { bad: cells })
          ;(fits ? good : bad).push(...cells)
          if (fits) lo++
          else hi--
        }
        if (n > 1) yield draw('end', `The pointers have met, and every sum in the table is settled. The answer is ${count}.`, { gone: range(0, n) })
        else yield { at: 'end', say: 'The answer is 0.', vars: { count, time } }
        return count
      },
      code: {
        python: `
def pairs_that_fit(songs, time):
    s = sorted(songs)                  #@ sort
    lo, hi = 0, len(s) - 1
    count = 0
    while lo < hi:
        if s[lo] + s[hi] < time:       #@ look
            count += hi - lo           #@ fits
            lo += 1                    #@ fits
        else:
            hi -= 1                    #@ out
    return count                       #@ end
`,
        js: `
function pairsThatFit(songs, time) {
  const s = [...songs].sort((a, b) => a - b);   //@ sort
  let lo = 0, hi = s.length - 1, count = 0;
  while (lo < hi) {
    if (s[lo] + s[hi] < time) {        //@ look
      count += hi - lo;                //@ fits
      lo++;                            //@ fits
    } else {
      hi--;                            //@ out
    }
  }
  return count;                        //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long pairsThatFit(int[] songs, int time) {
    int[] s = songs.clone();
    Arrays.sort(s);                    //@ sort
    int lo = 0, hi = s.length - 1;
    long count = 0;
    while (lo < hi) {
      if (s[lo] + s[hi] < time) {      //@ look
        count += hi - lo;              //@ fits
        lo++;                          //@ fits
      } else {
        hi--;                          //@ out
      }
    }
    return count;                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long pairsThatFit(const vector<int>& songs, int time) {
  vector<int> s = songs;
  sort(s.begin(), s.end());            //@ sort
  int lo = 0, hi = (int)s.size() - 1;
  long long count = 0;
  while (lo < hi) {
    if (s[lo] + s[hi] < time) {        //@ look
      count += hi - lo;                //@ fits
      lo++;                            //@ fits
    } else {
      hi--;                            //@ out
    }
  }
  return count;                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts pairs that fill the time exactly',
      js: `
function pairsThatFit(songs, time) {
  const s = [...songs].sort((a, b) => a - b);
  let lo = 0, hi = s.length - 1, count = 0;
  while (lo < hi) {
    if (s[lo] + s[hi] <= time) { count += hi - lo; lo++; } else hi--;
  }
  return count;
}
`,
    },
    {
      name: 'Counts only the pair under the two pointers',
      js: `
function pairsThatFit(songs, time) {
  const s = [...songs].sort((a, b) => a - b);
  let lo = 0, hi = s.length - 1, count = 0;
  while (lo < hi) {
    if (s[lo] + s[hi] < time) { count++; lo++; } else hi--;
  }
  return count;
}
`,
    },
    {
      name: 'Closes in on a list that is not sorted',
      js: `
function pairsThatFit(songs, time) {
  let lo = 0, hi = songs.length - 1, count = 0;
  while (lo < hi) {
    if (songs[lo] + songs[hi] < time) { count += hi - lo; lo++; } else hi--;
  }
  return count;
}
`,
    },
    {
      name: 'Counts each pair in both orders',
      js: `
function pairsThatFit(songs, time) {
  let count = 0;
  for (let i = 0; i < songs.length; i++) {
    for (let j = 0; j < songs.length; j++) {
      if (i !== j && songs[i] + songs[j] < time) count++;
    }
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting the limit itself pass', text: 'The task says shorter than `time`. With `<=` every pair that fills the time exactly slips in, and the host has no second left to speak.', wrong: 'Counts pairs that fill the time exactly', shows: { songs: [3, 4], time: 7 } },
    { title: 'Adding one instead of a whole group', text: 'After a hit `lo` moves on and never comes back. Its pairs with all songs up to `hi` have to be counted in this step, not only the one that was just added up.', wrong: 'Counts only the pair under the two pointers', shows: { songs: [1, 2, 3], time: 9 } },
    { title: 'Skipping the sorting', text: 'In a list in any order a song between the two pointers may be longer than the one at `hi`. Then “all of them fit” is no longer true.', wrong: 'Closes in on a list that is not sorted', shows: { songs: [1, 9, 2], time: 5 } },
    { title: 'Counting a pair from both sides', text: 'Two loops that both start at the front find 2 and 5 as well as 5 and 2, and also 2 with itself. Let the second loop begin behind the first one. Or skip each song with itself and halve the result.', wrong: 'Counts each pair in both orders', shows: { songs: [2, 5], time: 8 } },
    { title: 'A counter that is too small', text: 'With 100,000 short songs there are 4,999,950,000 pairs. In Java and C++ a counter of type `int` runs over at about 2.1 billion, so it has to be a `long` in Java and a `long long` in C++.' },
  ],
  questions: [
    { q: 'Why may all songs in between be counted without adding them up?', a: 'Because the list is sorted. A song between `lo` and `hi` is at most as long as the one at `hi`. If the longest partner fits, each shorter one fits as well.' },
    { q: 'Am I allowed to change the order of the list?', a: 'Yes, as long as only the number of pairs is asked for. A pair has the same sum wherever its songs stand. If the old places are asked for, sort pairs of length and place instead.' },
    { q: 'How do I count the pairs above a limit, or between two limits?', a: 'Above works the other way round: if the sum is large enough, all songs from `lo` up to `hi` fit with the one at `hi`. For a range, count the pairs below the upper limit and take off those below the lower one. Pairs that hit the lower limit exactly are then counted, those that hit the upper one are not.' },
    { q: 'Can I list all these pairs just as quickly?', a: 'No. Writing down each pair takes a step of its own, and there may be billions of them. Counting is quicker because one subtraction stands for a whole group.' },
  ],
  related: ['pair-sum-in-a-sorted-list', 'count-possible-triangles', 'two-per-boat', 'count-pairs-with-given-difference'],
}
