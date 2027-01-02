const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const songsOf = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`

export default {
  rank: 4015,
  title: 'Most songs in a row for the time',
  also: ['longest subarray with sum at most s', 'longest stretch within a budget', 'two pointers on positive numbers'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { 'sliding-window': 'longest-window', 'two-pointers': 'ends-of-a-stretch' },
  tags: ['sliding window', 'two pointers'],
  topics: ['arrays'],
  about: 'The songs of a list play one after the other. Choose the start so that most of them fit into the time you have.',

  task: [
    'On the bus you listen to a list of songs. `songs` holds the length of each one in seconds, and the ride takes `time` seconds.',
    'You choose with which song to begin. After that the songs play in the order of the list, without a break and without skipping any. Behind the last one the music ends.',
    'Return the largest number of songs you can hear from beginning to end during the ride. If no song is short enough, return 0.',
  ],
  call: {
    name: 'mostSongs',
    takes: {
      songs: { type: 'int[]', label: 'Length of each song', min: 1, max: 10000, least: 1, upTo: 200000, most: 9 },
      time: { type: 'int', label: 'Seconds on the bus', min: 1, max: 2000000000, most: 100000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { songs: [90, 290, 110, 250, 60, 210, 100, 120], time: 730 }, out: 5, why: 'Begin with the third song: 110 + 250 + 60 + 210 + 100 = 730. The fifth one ends exactly when the ride does. No six songs in a row are that short.' },
    { in: { songs: [300, 240], time: 200 }, out: 0, why: 'Both songs are longer than the ride.' },
    { in: { songs: [150, 80, 200], time: 1000 }, out: 3, why: 'There is time for the whole list, and it ends before the ride does.' },
  ],
  limits: [
    { is: '1 to 200,000 songs', so: 'If half of them fit into the ride, playing the list from each song anew takes 15 billion additions.', met: ({ songs }) => songs.length === 200000 },
    { is: 'Each song from 1 to 10,000 seconds', so: 'No song takes 0 seconds, so each further song makes the sum larger.' },
    { is: 'A ride from 1 to 2,000,000,000 seconds', so: 'That is as long as the longest list. The sums fit into 32 bits.' },
  ],
  hints: [
    'Say the songs 3 to 7 fit, but with song 8 it is too long. Do the songs 4 to 7 fit as well? Do you have to add them up again?',
    'Keep a stretch of songs and its sum. What do you do when the next song makes it too long?',
  ],
  asks: {
    views: { songs: { type: 'row', label: 'seconds' } },
    *steps({ songs }) {
      const draw = (say, tone = {}, ride) => ({ say, songs: { cells: songs, tone, span: ride ? { ride } : {} } })
      yield draw('Eight songs, and the ride takes 730 seconds.')
      yield draw('Beginning with the first one: 90 + 290 + 110 = 490. The next song would make it 740, ten seconds too long.', { pair: [0, 1, 2], bad: [3] }, [0, 2])
      yield draw('Beginning with the second one it is 290 + 110 + 250 + 60 = 710. That makes four songs.', { pair: [1, 2, 3, 4] }, [1, 4])
      yield draw('The third one is better still. 110 + 250 + 60 + 210 + 100 = 730 fits exactly.', { good: range(2, 7) }, [2, 6])
      yield draw('Picking only short songs is not allowed. They play in the order of the list.', { bad: [0, 2, 4, 6, 7] })
      yield draw('Five songs are the most. Return 5.', { good: range(2, 7) }, [2, 6])
    },
  },
  hidden: [
    { name: 'One song, just in time', in: { songs: [180], time: 180 }, breaks: 'Asking for less than the time. A song that ends together with the ride was heard to the end.', catches: ['Wants time to be left over'] },
    { name: 'One song, one second short', in: { songs: [181], time: 180 }, breaks: 'Counting a song that has only begun. The last second is missing.', catches: ['Counts a song that is cut off'] },
    { name: 'The best ones come late', in: { songs: [200, 190, 50, 40, 60, 30], time: 210 }, breaks: 'Always beginning with the first song. It fills the ride alone, and the last four fit together.', catches: ['Begins with the first song'] },
    { name: 'A long one in the middle', in: { songs: [40, 50, 900, 30, 20, 60, 10], time: 120 }, breaks: 'Going on with a stretch that holds the 900. No ride with this song is short enough, so the stretch becomes empty.' },
    { name: 'Short ones far apart', in: { songs: [20, 300, 30, 300, 10, 300], time: 100 }, breaks: 'Sorting the songs and taking the shortest. 20, 30 and 10 do not follow each other.', catches: ['Takes the shortest songs'] },
    { name: 'Begin one song later', in: { songs: [80, 30, 40, 50, 20], time: 140 }, breaks: 'Starting empty with the next song after it got too long. Only the 80 has to go, 30 and 40 can stay.', catches: ['Drops everything when it is too long'] },
    { name: 'The start of the list', in: { songs: [10, 20, 30, 100, 90], time: 70 }, breaks: 'Keeping only the last stretch. The best one was the first, and it must not be forgotten.', catches: ['Returns the last stretch'] },
    { name: 'All songs alike', in: { songs: [60, 60, 60, 60, 60, 60], time: 200 }, breaks: 'Rounding up. Three songs take 180 seconds, and for the fourth one only 20 are left.', catches: ['Counts a song that is cut off'] },
    { name: 'A ride of one second', in: { songs: [1, 2, 1], time: 1 }, breaks: 'Beginning with a best value of 0 and a sum that already holds the first song. One song fits here, never two.' },
    { name: 'Largest size, half of them fit', size: 200000, make: 'worst', want: ({ songs }) => songs.length >> 1, breaks: 'Playing the list again from each song on. From the first 100,000 songs it runs for 100,000 songs each time.', catches: ['each-start-anew', 'Wants time to be left over'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Starting from nothing at each song, when tens of thousands fit into the ride.', catches: ['each-start-anew: python, js, cpp', 'Begins with the first song', 'Takes the shortest songs'], near: ['each-start-anew: java'] },
    { name: 'Largest size, the whole list', size: 200000, make: (r, n) => ({ songs: Array(n).fill(10000), time: 2000000000 }), want: ({ songs }) => songs.length, breaks: 'Starting again at each song although nothing ever gets too long. The sum reaches 2,000,000,000.', catches: ['each-start-anew'] },
    { name: 'Largest size, short rides', size: 200000, make: (r, n) => ({ songs: r.ints(n, 1, 10000), time: 10000 }), breaks: 'Small slips when the stretch becomes empty. Many songs fill nearly the whole ride alone.', catches: ['Drops everything when it is too long', 'Returns the last stretch'] },
  ],
  random: (r, n = r.int(1, 9)) => (n > 9 ? { songs: r.ints(n, 1, 10000), time: n * 2000 } : { songs: r.list(n, () => r.int(1, 30) * 10), time: r.int(1, 60) * 10 }),
  worst: (n) => ({ songs: Array(n).fill(10000), time: Math.max(1, n >> 1) * 10000 }),

  approaches: [
    {
      id: 'each-start-anew',
      name: 'Play the list from every song',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each song on, add up until the ride is over. If half of the 200,000 songs fit, that is 100,000 additions for each of the first 100,000 songs, and 5 billion more for the others.',
      idea: [
        'Try each song as the first one. Add the lengths one after the other, as long as the sum is not above `time`, and count how many songs that were.',
        'The largest of these counts is the answer. It begins at 0, for the case that no song fits.',
      ],
      right: 'For a fixed first song more songs only make the sum larger, because every length is above 0. So the first song that is too much ends the ride, and nothing behind it can fit either. Every possible first song is tried.',
      use: 'When only a few songs fit into the time. Then each walk is short, and nothing else is quicker.',
      views: { songs: { type: 'row', label: 'seconds' } },
      *steps({ songs, time }) {
        const n = songs.length
        let best = 0
        yield { at: 'begin', say: `The ride takes ${time} seconds. No song is heard yet.`, vars: { time, best }, songs: { cells: songs } }
        for (let first = 0; first < n; first++) {
          let sum = 0, next = first
          while (next < n && sum + songs[next] <= time) sum += songs[next++]
          const count = next - first, better = count > best
          best = Math.max(best, count)
          yield { at: ['play', 'best'], say: `From song ${first}: ${count ? `${songsOf(count)} take ${sum} seconds`.replace(/^1 song take/, '1 song takes') : `${songs[first]} alone is too long`}${next < n ? (count ? `, ${songs[next]} more would be too long` : '') : ', and then the list ends'}.${better && first ? ' The most so far.' : ''}`, vars: { time, best }, songs: { cells: songs, span: count ? { ride: [first, next - 1] } : {}, tone: { [better ? 'good' : 'pair']: range(first, next), ...(next < n ? { bad: [next] } : {}) } } }
        }
        yield { at: 'end', say: `Every song was the first one once. The most was ${songsOf(best)}.`, vars: { time, best }, songs: { cells: songs } }
        return best
      },
      code: {
        python: `
def most_songs(songs, time):
    best = 0                                     #@ begin
    for first in range(len(songs)):
        total, after = 0, first                  #@ play
        while after < len(songs) and total + songs[after] <= time:   #@ play
            total += songs[after]                #@ play
            after += 1                           #@ play
        best = max(best, after - first)          #@ best
    return best                                  #@ end
`,
        js: `
function mostSongs(songs, time) {
  let best = 0;                                      //@ begin
  for (let first = 0; first < songs.length; first++) {
    let total = 0, after = first;                    //@ play
    while (after < songs.length && total + songs[after] <= time) {  //@ play
      total += songs[after];                         //@ play
      after++;                                       //@ play
    }
    best = Math.max(best, after - first);            //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int mostSongs(int[] songs, int time) {
    int best = 0;                                    //@ begin
    for (int first = 0; first < songs.length; first++) {
      int total = 0, after = first;                  //@ play
      while (after < songs.length && total + songs[after] <= time) {  //@ play
        total += songs[after];                       //@ play
        after++;                                     //@ play
      }
      best = Math.max(best, after - first);          //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostSongs(const vector<int>& songs, int time) {
  int best = 0, n = songs.size();                    //@ begin
  for (int first = 0; first < n; first++) {
    int total = 0, after = first;                    //@ play
    while (after < n && total + songs[after] <= time) {  //@ play
      total += songs[after];                         //@ play
      after++;                                       //@ play
    }
    best = max(best, after - first);                 //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'let-the-first-go',
      name: 'Let songs go at the front',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each song comes into the stretch once and leaves it at most once. That is at most 400,000 additions and subtractions for the longest list.',
      idea: [
        'Keep a stretch of songs that fits, and its sum. Bring in the next song at the back.',
        'If the sum is above `time` now, let songs go at the **front** until it fits again. All others can stay, so nothing is added up a second time.',
        'After each song compare the length of the stretch with the best one.',
      ],
      right: 'After each song the stretch is the longest one that ends with it and fits. An earlier start was given up only when it was too long already, and with more songs it cannot become shorter again. So no start that was given up is ever needed later, and the best end is among those that were compared.',
      use: 'Always when the numbers are not negative and the longest stretch with a sum up to a limit is wanted.',
      views: { songs: { type: 'row', label: 'seconds' } },
      *steps({ songs, time }) {
        let first = 0, total = 0, best = 0
        yield { at: 'begin', say: `The stretch is empty. There are ${time} seconds to fill.`, vars: { time, total, best }, songs: { cells: songs } }
        for (let last = 0; last < songs.length; last++) {
          const old = first
          total += songs[last]
          const before = total
          while (total > time) total -= songs[first++]
          const count = last - first + 1, better = count > best, out = songs.slice(old, first)
          best = Math.max(best, count)
          const fit = count === 0 ? 'Nothing is left.' : `${songsOf(count)}${better ? ', the most so far' : ''}.`
          yield { at: ['come', ...(out.length ? ['go'] : []), 'best'], say: `${songs[last]} comes in: ${before} seconds${out.length ? `, too long. ${out.length > 4 ? `${out.length} songs go` : `${out.join(' and ')} ${out.length === 1 ? 'goes' : 'go'}`} at the front, ${total} left. ${fit}` : `. That fits. ${fit}`}`, vars: { time, total, best }, songs: { cells: songs, span: count ? { ride: [first, last] } : {}, tone: { gone: range(0, old), bad: range(old, first), ...(better ? { good: range(first, last + 1) } : { pair: range(first, last), now: count ? [last] : [] }) } } }
        }
        yield { at: 'end', say: `The list ends. At most ${songsOf(best)} can be heard in a row.`, vars: { time, total, best }, songs: { cells: songs } }
        return best
      },
      code: {
        python: `
def most_songs(songs, time):
    first = total = best = 0                     #@ begin
    for last, song in enumerate(songs):
        total += song                            #@ come
        while total > time:
            total -= songs[first]                #@ go
            first += 1                           #@ go
        best = max(best, last - first + 1)       #@ best
    return best                                  #@ end
`,
        js: `
function mostSongs(songs, time) {
  let first = 0, total = 0, best = 0;                //@ begin
  for (let last = 0; last < songs.length; last++) {
    total += songs[last];                            //@ come
    while (total > time) {
      total -= songs[first];                         //@ go
      first++;                                       //@ go
    }
    best = Math.max(best, last - first + 1);         //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int mostSongs(int[] songs, int time) {
    int first = 0, total = 0, best = 0;              //@ begin
    for (int last = 0; last < songs.length; last++) {
      total += songs[last];                          //@ come
      while (total > time) {
        total -= songs[first];                       //@ go
        first++;                                     //@ go
      }
      best = Math.max(best, last - first + 1);       //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostSongs(const vector<int>& songs, int time) {
  int first = 0, total = 0, best = 0, n = songs.size();   //@ begin
  for (int last = 0; last < n; last++) {
    total += songs[last];                            //@ come
    while (total > time) {
      total -= songs[first];                         //@ go
      first++;                                       //@ go
    }
    best = max(best, last - first + 1);              //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Begins with the first song',
      js: `
function mostSongs(songs, time) {
  let total = 0, count = 0;
  for (const song of songs) {
    total += song;
    if (total > time) break;
    count++;
  }
  return count;
}
`,
    },
    {
      name: 'Takes the shortest songs',
      js: `
function mostSongs(songs, time) {
  let total = 0, count = 0;
  for (const song of [...songs].sort((a, b) => a - b)) {
    total += song;
    if (total > time) break;
    count++;
  }
  return count;
}
`,
    },
    {
      name: 'Drops everything when it is too long',
      js: `
function mostSongs(songs, time) {
  let total = 0, count = 0, best = 0;
  for (const song of songs) {
    if (total + song > time) {
      total = 0;
      count = 0;
    }
    if (song <= time) {
      total += song;
      count++;
    }
    best = Math.max(best, count);
  }
  return best;
}
`,
    },
    {
      name: 'Counts a song that is cut off',
      js: `
function mostSongs(songs, time) {
  let first = 0, total = 0, best = 0;
  for (let last = 0; last < songs.length; last++) {
    total += songs[last];
    while (total - songs[last] >= time) {
      total -= songs[first];
      first++;
    }
    best = Math.max(best, last - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Wants time to be left over',
      js: `
function mostSongs(songs, time) {
  let first = 0, total = 0, best = 0;
  for (let last = 0; last < songs.length; last++) {
    total += songs[last];
    while (total >= time && first <= last) {
      total -= songs[first];
      first++;
    }
    best = Math.max(best, last - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Returns the last stretch',
      js: `
function mostSongs(songs, time) {
  let first = 0, total = 0;
  for (let last = 0; last < songs.length; last++) {
    total += songs[last];
    while (total > time) {
      total -= songs[first];
      first++;
    }
  }
  return songs.length - first;
}
`,
    },
  ],
  mistakes: [
    { title: 'Throwing away the whole stretch', text: 'When a song makes it too long, only the front has to go, song by song. Whoever begins empty with the next song misses all stretches that lie across this border.', wrong: 'Drops everything when it is too long', shows: { songs: [80, 30, 40, 50, 20], time: 140 } },
    { title: 'Choosing the shortest songs', text: 'That would be right if you could pick songs freely. Here they play in a row, and the short ones may be far apart.', wrong: 'Takes the shortest songs', shows: { songs: [20, 300, 30, 300, 10, 300], time: 100 } },
    { title: 'Being off by one at the limit', text: 'A sum that is equal to the time still fits. So the front goes only while the sum is larger, not while it is equal.', wrong: 'Wants time to be left over', shows: { songs: [180], time: 180 } },
  ],
  questions: [
    { q: 'There is a loop inside the loop. Why is that not n times n?', a: 'Look at a single song. It is added once and taken off once at most. The inner loop may run often for one song, but then it has little to do for the others. In total it runs at most n times.' },
    { q: 'Can I do without the inner loop?', a: 'Yes, because only the longest stretch counts. When it is too long, let one single song go. The stretch then never gets shorter, it only moves on, and its length at the end is the answer.' },
    { q: 'What if a song could have a negative length, as with gains and losses?', a: 'Then the window fails: a start that was too long could fit again later. For that you need sums from the beginning of the list and a search among them.' },
  ],
  related: ['shortest-stretch-with-enough-sum', 'most-things-for-the-money', 'longest-run-of-ones-with-k-flips', 'longest-stretch-with-at-most-k-kinds'],
}
