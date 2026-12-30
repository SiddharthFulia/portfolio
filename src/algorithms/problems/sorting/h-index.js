const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

const songs = (n) => (n === 1 ? '1 song' : `${n} songs`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const atLeast = (plays, h) => plays.flatMap((p, i) => (p >= h ? [i] : []))

export default {
  rank: 228,
  title: 'Largest h with h values of at least h',
  known: ['h-index', 'Eddington number', 'Durfee square'],
  also: ['Hirsch index', 'h index of an author', 'band number'],
  level: 'medium',
  tags: ['sorting', 'counting'],
  topics: ['sorting'],
  about: 'Find the largest number h so that at least h values of a list are h or more. One hit is not enough, and neither are many small values.',

  task: [
    'A band wants to put its success into one number. A single hit should not count for much, and neither should a hundred songs that nobody plays. So they take the largest `h` for which this is true: at least `h` of their songs were played at least `h` times each.',
    'You get the list `plays` with one number for each song. Return `h`. It is 0 if no song was ever played. It does not have to be one of the numbers in the list.',
  ],
  call: {
    name: 'bandNumber',
    takes: { plays: { type: 'int[]', label: 'Plays per song', min: 0, max: 1000000, least: 0, upTo: 100000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { plays: [12, 3, 25, 4, 0, 5, 4] }, out: 4, why: 'Five songs were played at least 4 times, that is enough for 4. For 5, only 12, 25 and 5 are left, and three songs are too few.' },
    { in: { plays: [30, 11, 28] }, out: 3, why: 'All three were played at least 3 times. More than 3 is impossible with three songs, so the 28 and the 30 do not help.' },
    { in: { plays: [1, 1, 0, 1] }, out: 1, why: 'One song with at least one play is enough for 1. No song was played twice.' },
  ],
  limits: [
    { is: '0 to 100,000 songs', so: 'The answer is never larger than the number of songs. Testing each `h` with a walk of its own can take 10 billion steps.' },
    { is: 'Each song played 0 to 1,000,000 times', so: 'Values above the number of songs all mean the same: more than enough.' },
  ],
  hints: [
    'Is 1 possible? Is 2? Once a number does not work, can a larger one work?',
    'If the songs stood in order, the most played first, which song would have to decide whether 4 is possible?',
    'With `n` songs the answer lies between 0 and `n`. So it does not matter whether a song was played `n` times or a million times. How many counters are enough then?',
  ],
  asks: {
    views: { plays: { type: 'row', label: 'plays' } },
    *steps({ plays }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, plays: { cells: plays, tone } })
      yield draw('Seven songs, and how often each was played.')
      yield draw('Is 3 possible? At least three songs need at least 3 plays. Six songs have that.', { good: [0, 1, 2, 3, 5, 6] }, { h: 3 })
      yield draw('4 is possible as well. Five songs have 4 plays or more, and one more than needed does no harm.', { good: [0, 2, 3, 5, 6] }, { h: 4 })
      yield draw('5 is not. Only 12, 25 and 5 reach it. That is three songs, and five are asked for.', { bad: [0, 2, 5] }, { h: 5 })
      yield draw('The 25 is the largest value, but one hit alone only makes 1 possible.', { bad: [2] })
      yield draw('So the answer is 4. Asked for is this number, not the songs.', { good: [0, 2, 3, 5, 6] }, { answer: 4 })
    },
  },
  cases: [
    { name: 'No songs', in: { plays: [] } },
    { name: 'Nobody listens', in: { plays: [0, 0, 0] } },
    { name: 'One hit', in: { plays: [900] } },
    { name: 'As many plays as songs', in: { plays: [5, 5, 5, 5, 5] } },
    { name: 'One play short for each song', in: { plays: [4, 4, 4, 4, 4] } },
    { name: 'Rising by one', in: { plays: [1, 2, 3, 4, 5, 6, 7] } },
    { name: 'Two hits and many small songs', in: { plays: [2, 1, 1, 50, 1, 2, 1, 60, 1] } },
    { name: 'Two digits among one digit', in: { plays: [10, 9, 8, 11, 7, 12, 6, 5] } },
    { name: 'The largest value', in: { plays: [1000000, 1000000, 0, 1] } },
  ],
  large: [1000, 100000],
  random(r, n) { return { plays: n === undefined ? r.ints(r.int(0, 9), 0, r.pick([3, 7, 12])) : r.ints(n, 0, Math.min(1000000, Math.round(n * 1.5))) } },
  worst: (n) => ({ plays: Array(n).fill(1000000) }),

  approaches: [
    {
      id: 'test-each-h',
      name: 'Test 1, 2, 3 and so on',
      time: 'O(n²)', space: 'O(1)',
      cost: 'One walk through the list for each number that is tested. The answer can be as large as n, so in the worst case that is n walks of n steps.',
      idea: [
        'Start with `h` at 0 and ask whether one more is possible. For that count the songs with at least `h + 1` plays. If there are enough, `h` goes up by one, otherwise stop.',
      ],
      right: 'The first number that fails ends the search. That is safe: a larger number needs more songs, and each of them needs more plays, so fewer songs qualify. If five songs with 5 plays do not exist, six songs with 6 plays do not either.',
      use: 'When the answer is known to be small, or the list is short. It needs no extra memory and does not change the list.',
      views: { plays: { type: 'row', label: 'plays' } },
      *steps({ plays }) {
        let h = 0
        yield { at: 'begin', say: plays.length ? 'Looked for: the largest h for which h songs have at least h plays each. 0 is always possible. Try to get higher, one by one.' : 'Without songs the answer is 0.', vars: { h }, plays: { cells: plays } }
        for (;;) {
          const need = h + 1, good = atLeast(plays, need), enough = good.length >= need
          yield { at: enough ? ['count', 'raise'] : 'count', say: enough ? `${songs(good.length)} ${good.length === 1 ? 'was' : 'were'} played at least ${times(need)}. ${need === 1 ? 'One is' : `${need} are`} needed, so h goes up to ${need}.` : `${good.length ? `Only ${songs(good.length)}` : 'No song'} ${good.length > 1 ? 'were' : 'was'} played at least ${times(need)}, but ${need === 1 ? 'one is' : `${need} are`} needed. ${need} is not possible.`, vars: { h: enough ? need : h, count: good.length }, plays: { cells: plays, tone: { [enough ? 'good' : 'bad']: good } } }
          if (!enough) break
          h = need
        }
        yield { at: 'end', say: `Everything above is even harder. The answer is ${h}.`, vars: { h }, plays: { cells: plays, tone: h ? { good: atLeast(plays, h) } : {} } }
        return h
      },
      code: {
        python: `
def band_number(plays):
    h = 0                                        #@ begin
    while sum(1 for p in plays if p >= h + 1) >= h + 1:   #@ count
        h += 1                                   #@ raise
    return h                                     #@ end
`,
        js: `
function bandNumber(plays) {
  let h = 0;                                     //@ begin
  while (countAtLeast(plays, h + 1) >= h + 1) {  //@ count
    h++;                                         //@ raise
  }
  return h;                                      //@ end
}

function countAtLeast(plays, least) {
  let count = 0;
  for (const p of plays) {
    if (p >= least) count++;                     //@ count
  }
  return count;
}
`,
        java: `
class Solution {
  static int bandNumber(int[] plays) {
    int h = 0;                                   //@ begin
    while (countAtLeast(plays, h + 1) >= h + 1) {   //@ count
      h++;                                       //@ raise
    }
    return h;                                    //@ end
  }

  static int countAtLeast(int[] plays, int least) {
    int count = 0;
    for (int p : plays) {
      if (p >= least) count++;                   //@ count
    }
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countAtLeast(const vector<int>& plays, int least) {
  int count = 0;
  for (int p : plays) {
    if (p >= least) count++;                     //@ count
  }
  return count;
}

int bandNumber(const vector<int>& plays) {
  int h = 0;                                     //@ begin
  while (countAtLeast(plays, h + 1) >= h + 1) {  //@ count
    h++;                                         //@ raise
  }
  return h;                                      //@ end
}
`,
      },
    },
    {
      id: 'sort-and-walk',
      name: 'Sort, then walk while the songs reach it',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort takes nearly all of it, about 1.7 million comparisons for 100,000 songs. The walk after it is one step per song at most.',
      idea: [
        'Sort the songs by plays, the most played first. Then the first four songs are the best four, and the weakest of them is the fourth. So 4 is possible exactly when the fourth song has at least 4 plays.',
        'Walk from the front and compare each song with its place, counted from 1. The last place whose song reaches it is the answer.',
      ],
      right: 'If any four songs have at least 4 plays, the four most played ones do too, so only these need a look. From place to place the plays fall or stay, while the place goes up. Once a song is below its place, all behind it are too, and the walk can stop.',
      use: 'When the values are sorted already or have to be sorted anyway. It is also the one to draw: the answer is the side of the largest square under the falling bars.',
      views: { sorted: { type: 'row', label: 'plays, most played first', bars: true, index: false }, place: { type: 'row', label: 'place, counted from 1', index: false } },
      *steps({ plays }) {
        const sorted = [...plays].sort((a, b) => b - a), n = sorted.length, place = range(1, n + 1)
        let h = 0
        yield { at: 'sort', say: n ? 'Looked for: how far the best songs reach. Put the most played ones in front. If any h songs will do, then the first h will. Below stands the place.' : 'There are no songs to sort.', vars: { h }, sorted: { cells: sorted }, place: { cells: place } }
        while (h < n && sorted[h] >= h + 1) {
          h++
          yield { at: 'reach', say: h === 1 ? `The most played song has ${sorted[0] === 1 ? '1 play' : `${sorted[0]} plays`}, and 1 is needed. So 1 is possible.` : `Place ${h} has ${sorted[h - 1]} plays, and ${h} are needed. ${h === 2 ? 'The song before it has' : `The ${h - 1} songs before it have`} as many or more, so ${h} is possible.`, vars: { h }, sorted: { cells: sorted, tone: { good: range(0, h - 1), now: [h - 1] } }, place: { cells: place, tone: { good: range(0, h - 1), now: [h - 1] } } }
        }
        if (h < n) yield { at: 'stop', say: `Place ${h + 1} has only ${sorted[h] === 1 ? '1 play' : `${sorted[h]} plays`}. So the best ${h + 1} songs are not enough for ${h + 1}, and no other ${h + 1} are better.`, vars: { h }, sorted: { cells: sorted, tone: { good: range(0, h), bad: [h] } }, place: { cells: place, tone: { good: range(0, h), bad: [h] } } }
        yield { at: 'end', say: h === n ? `The walk came to the end of the list. The answer is ${h}, the number of songs.` : `The answer is ${h}, the last place that was reached.`, vars: { h }, sorted: { cells: sorted, tone: { good: range(0, h), gone: range(h, n) } }, place: { cells: place, tone: { good: range(0, h), gone: range(h, n) } } }
        return h
      },
      code: {
        python: `
def band_number(plays):
    falling = sorted(plays, reverse=True)        #@ sort
    h = 0
    while h < len(falling) and falling[h] >= h + 1:   #@ reach stop
        h += 1                                   #@ reach
    return h                                     #@ end
`,
        js: `
function bandNumber(plays) {
  const sorted = [...plays].sort((a, b) => b - a);   //@ sort
  let h = 0;
  while (h < sorted.length && sorted[h] >= h + 1) {  //@ reach stop
    h++;                                         //@ reach
  }
  return h;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int bandNumber(int[] plays) {
    int[] rising = plays.clone();
    Arrays.sort(rising);                         //@ sort
    int n = rising.length, h = 0;
    while (h < n && rising[n - 1 - h] >= h + 1) {   //@ reach stop
      h++;                                       //@ reach
    }
    return h;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bandNumber(vector<int> plays) {
  sort(plays.rbegin(), plays.rend());            //@ sort
  int n = plays.size(), h = 0;
  while (h < n && plays[h] >= h + 1) {           //@ reach stop
    h++;                                         //@ reach
  }
  return h;                                      //@ end
}
`,
      },
    },
    {
      id: 'count-up-to-n',
      name: 'Count the plays, everything above n as n',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to fill n + 1 counters and at most n + 1 steps back down. No sorting, however large the values are.',
      idea: [
        'With `n` songs the answer is at most `n`. So a song with `n` plays or more helps in every case, and it does not matter how many more. Count such songs in the last counter, and all others in the counter for their plays.',
        'Now test from the top. At `h = n` only the last counter qualifies. Each step down adds the songs with exactly `h` plays. The first `h` for which the sum is large enough is the answer.',
      ],
      right: 'At every `h` the sum is the number of songs with at least `h` plays, because all counters from `h` up have been added. The walk comes from above, so the first number that works is the largest one. Cutting the values off at `n` changes nothing: a song with more than `n` plays is counted for every `h` up to `n` either way.',
      use: 'For long lists. The thought behind it helps often: if an answer cannot exceed n, larger values can be cut off at n, and then counting beats sorting.',
      views: { plays: { type: 'row', label: 'plays' }, counts: { type: 'row', label: 'songs with that many plays, last place: or more' } },
      *steps({ plays }) {
        const n = plays.length, counts = Array(n + 1).fill(0)
        yield { at: 'begin', say: n ? `Looked for: how many songs have at least h plays, for each h. ${songs(n)}, so h is at most ${n}, and the counters 0 to ${n} are enough.` : 'No songs, so there is a single counter, for 0.', vars: { n }, plays: { cells: plays }, counts: { cells: counts } }
        for (let i = 0; i < n; i++) {
          const p = plays[i], at = Math.min(p, n)
          counts[at]++
          yield { at: 'count', say: p > n ? `${p} plays are more than ${n}. That is enough for every possible answer, so count the song at place ${n}.` : `A song with ${p === 1 ? '1 play' : `${p} plays`}. The counter at place ${p} goes up to ${counts[p]}.`, vars: { n, p }, plays: { cells: plays, tone: { gone: range(0, i), now: [i] } }, counts: { cells: counts, tone: { now: [at] } } }
        }
        let h = n, total = counts[n]
        const draw = (tone) => ({ plays: { cells: plays, tone: { pair: atLeast(plays, h) } }, counts: { cells: counts, at: { h }, tone: { pair: range(h + 1, n + 1), ...tone } } })
        while (total < h) {
          yield { at: 'down', say: `${total ? `Only ${songs(total)} ${total === 1 ? 'has' : 'have'}` : 'No song has'} at least ${h} plays, but ${h} ${h === 1 ? 'is' : 'are'} needed. Go down to ${h - 1} and add its ${counts[h - 1]}.`, vars: { h, total }, ...draw({ now: [h] }) }
          h--
          total += counts[h]
        }
        yield { at: 'end', say: h ? `${songs(total)} ${total === 1 ? 'has' : 'have'} at least ${h === 1 ? '1 play' : `${h} plays`}, and ${h} ${h === 1 ? 'is' : 'are'} needed. Coming from above, ${h} is the first that works.` : 'At 0 nothing is needed any more. The answer is 0.', vars: { h, total }, ...draw({ good: range(h, n + 1) }) }
        return h
      },
      code: {
        python: `
def band_number(plays):
    n = len(plays)
    counts = [0] * (n + 1)                       #@ begin
    for p in plays:                              #@ count
        counts[min(p, n)] += 1                   #@ count
    h, total = n, counts[n]
    while total < h:                             #@ down
        h -= 1                                   #@ down
        total += counts[h]                       #@ down
    return h                                     #@ end
`,
        js: `
function bandNumber(plays) {
  const n = plays.length, counts = Array(n + 1).fill(0);   //@ begin
  for (const p of plays) {                       //@ count
    counts[Math.min(p, n)]++;                    //@ count
  }
  let h = n, total = counts[n];
  while (total < h) {                            //@ down
    h--;                                         //@ down
    total += counts[h];                          //@ down
  }
  return h;                                      //@ end
}
`,
        java: `
class Solution {
  static int bandNumber(int[] plays) {
    int n = plays.length;
    int[] counts = new int[n + 1];               //@ begin
    for (int p : plays) {                        //@ count
      counts[Math.min(p, n)]++;                  //@ count
    }
    int h = n, total = counts[n];
    while (total < h) {                          //@ down
      h--;                                       //@ down
      total += counts[h];                        //@ down
    }
    return h;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bandNumber(const vector<int>& plays) {
  int n = plays.size();
  vector<int> counts(n + 1);                     //@ begin
  for (int p : plays) {                          //@ count
    counts[min(p, n)]++;                         //@ count
  }
  int h = n, total = counts[n];
  while (total < h) {                            //@ down
    h--;                                         //@ down
    total += counts[h];                          //@ down
  }
  return h;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns the plays at the last good place, not the place',
      js: `
function bandNumber(plays) {
  const sorted = [...plays].sort((a, b) => b - a);
  let h = 0;
  while (h < sorted.length && sorted[h] >= h + 1) h++;
  return h ? sorted[h - 1] : 0;
}
`,
    },
    {
      name: 'Asks for more than h plays instead of at least h',
      js: `
function bandNumber(plays) {
  const sorted = [...plays].sort((a, b) => b - a);
  let h = 0;
  while (h < sorted.length && sorted[h] > h + 1) h++;
  return h;
}
`,
    },
    {
      name: 'Compares with the place counted from 0',
      js: `
function bandNumber(plays) {
  const sorted = [...plays].sort((a, b) => b - a);
  let h = 0;
  while (h < sorted.length && sorted[h] >= h) h++;
  return h;
}
`,
    },
    {
      name: 'Sorts the plays as text',
      js: `
function bandNumber(plays) {
  const sorted = [...plays].sort().reverse();
  let h = 0;
  while (h < sorted.length && sorted[h] >= h + 1) h++;
  return h;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the answer among the values', text: 'The answer is a number of songs. With two songs of 40 and 50 plays it is 2, and no song has 2 plays.', wrong: 'Returns the plays at the last good place, not the place', shows: { plays: [40, 50] } },
    { title: 'Mixing up the place and the index', text: 'The first song stands at index 0, but it is one song. Compare `sorted[h]` with `h + 1`. With `h` alone the answer often comes out one too high.', wrong: 'Compares with the place counted from 0', shows: { plays: [0] } },
    { title: 'Reading “at least” as “more than”', text: 'Four songs with exactly 4 plays make 4 possible. Whoever asks for more than 4 plays misses it.', wrong: 'Asks for more than h plays instead of at least h', shows: { plays: [4, 4, 4, 4] } },
    { title: 'Letting JavaScript sort numbers as text', text: 'Without a comparison `sort()` takes 2 for more than 10. Then the weakest song stands in front, where it passes, and the answer comes out too high.', wrong: 'Sorts the plays as text', shows: { plays: [2, 10, 11] } },
    { title: 'Making a counter for every possible value', text: 'A song can have a million plays. The counters only need to go up to `n`, and everything above belongs into the last one.' },
  ],
  questions: [
    { q: 'What is this number used for?', a: 'For authors: h papers that were cited at least h times each, which is the h-index. For cyclists: h days on which they rode at least h miles, the Eddington number. Both reward many good results more than a single huge one.' },
    { q: 'Can the number go down when a new song is added?', a: 'No. A new song or more plays can only add to the count for each h. To get from h to h + 1, though, every song that counts needs h + 1 plays, so it grows more and more slowly.' },
    { q: 'What does the square in the drawing mean?', a: 'Draw one bar per song, the tallest first. A square with side h fits under the bars exactly when the first h of them are at least h high. The largest such square has the answer as its side.' },
    { q: 'How do I find it if the list is already sorted?', a: 'With a binary search in O(log n). For each place ask whether the song there reaches its place. The answers are yes up to some place and no after it, and that border is what you look for.' },
    { q: 'How can I keep the number up to date while plays come in?', a: 'Remember how many songs have more than h plays, and keep a counter for each number of plays. When that number comes to h + 1, raise h by one and take the songs with exactly h + 1 plays out of the count.' },
  ],
}
