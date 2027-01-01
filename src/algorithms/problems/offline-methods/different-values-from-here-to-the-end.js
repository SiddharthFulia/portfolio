const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const artists = (n) => (n === 1 ? 'one artist' : `${n} artists`)

export default {
  rank: 413,
  title: 'Different values from here to the end',
  known: ['suffix precomputation', 'offline queries'],
  also: ['distinct elements in suffix', 'count distinct from index to end', 'suffix distinct count'],
  level: 'easy',
  sections: ['hashing'],
  tags: ['offline queries', 'hash set', 'prefix sums', 'sorting'],
  topics: ['hash-tables', 'arrays', 'sorting'],
  about: 'For many places of a list: how many different values stand from there to its end? One walk from the back answers all.',

  task: [
    'At a party the songs run in a fixed order. The list `songs` holds the number of the artist for each song, beginning with song 0. The same artist can be played several times.',
    'Every guest arrives when a certain song begins and stays until the last one is over. The list `arrivals` names this song for each guest. Return, in the order of the guests, how many different artists each of them hears.',
  ],
  call: {
    name: 'artistsHeard',
    takes: {
      songs: { type: 'int[]', label: 'Artist of each song', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      arrivals: { type: 'int[]', label: 'First song of each guest', min: 0, max: 99999, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ songs, arrivals }) {
      const late = arrivals.find((a) => a >= songs.length)
      if (late !== undefined) return `First song of each guest: there is no song ${late}. The last one is ${songs.length - 1}.`
    },
  },
  examples: [
    { in: { songs: [4, 2, 4, 7, 2, 2], arrivals: [0, 3, 5, 2] }, out: [3, 2, 1, 3], why: 'The first guest hears all songs, by the artists 4, 2 and 7. The second one comes for song 3 and hears 7, 2, 2, so two artists. The third one hears only the last song.' },
    { in: { songs: [6, 6, 1, 6], arrivals: [1, 2, 1] }, out: [2, 2, 2], why: 'From song 1 on it is 6, 1, 6, from song 2 on it is 1, 6. Both times two artists. Several guests can come at the same song.' },
  ],
  limits: [
    { is: '1 to 100,000 songs', so: 'One walk through the list is nothing. One walk for each guest is a lot.' },
    { is: '1 to 100,000 guests', so: 'If all come early, separate walks look at 10 billion songs.' },
    { is: 'Artists with numbers up to 1,000,000,000', so: 'Too large for a list with a place for each artist. A hash set holds only those who are played.' },
  ],
  hints: [
    'Two guests come right after each other, one for song 4 and one for song 5. What does the first one hear that the second one does not?',
    'So one answer nearly gives the next. Which guest is the easiest to begin with, the one who comes first or the one who comes last?',
    'Walk from the last song to the first and collect the artists. At each song the size of the collection is the answer for everybody who arrives there.',
  ],
  asks: {
    views: { songs: { type: 'row', label: 'songs: the artist of each one' }, heard: { type: 'set', label: 'artists this guest hears' } },
    *steps({ songs }) {
      const guest = (say, from, extra = {}) => ({ say, vars: {}, songs: { cells: songs, span: from === null ? {} : { hears: [from, 5] }, tone: { gone: range(0, from ?? 0), ...extra } }, heard: { cells: from === null ? [] : new Set(songs.slice(from)) } })
      yield guest('Six songs. The number is the artist, and 4 and 2 are played more than once.', null)
      yield guest('A guest who comes for song 3 hears three songs, by 7, 2 and 2. Those are two different artists.', 3, { good: [3, 4], bad: [5] })
      yield guest('Another one comes one song earlier. That guest hears everything the first one hears, and song 2 on top.', 2, { now: [2], pair: [3, 4, 5] })
      yield guest('Artist 4 of song 2 is not played later, so it is one artist more: three.', 2, { good: [2] })
      yield guest('Whoever is there from the start hears no more than that. The artists 4 and 2 of the first two songs come again later.', 0, { bad: [0, 1] })
      yield { ...guest('Asked for is this number for each guest. Four guests who come for the songs 0, 3, 5 and 2 get 3, 2, 1 and 3.', null) }
    },
  },
  cases: [
    { name: 'One song, one guest', in: { songs: [12], arrivals: [0] } },
    { name: 'One artist all evening', in: { songs: [3, 3, 3, 3], arrivals: [3, 0, 2] } },
    { name: 'Nobody is played twice', in: { songs: [8, 5, 1, 9, 2], arrivals: [0, 1, 2, 3, 4] } },
    { name: 'Two artists in turn', in: { songs: [1, 2, 1, 2, 1, 2], arrivals: [4, 5, 0, 1] } },
    { name: 'All guests come for the last song', in: { songs: [4, 9, 4], arrivals: [2, 2, 2] } },
    { name: 'The first artist closes the evening', in: { songs: [5, 1, 2, 3, 5], arrivals: [1, 0, 4] } },
    { name: 'Guests in mixed order', in: { songs: [1, 1, 2, 2, 3, 3], arrivals: [3, 0, 5, 1, 4, 2] } },
    { name: 'Largest artist number', in: { songs: [1000000000, 999999999, 1000000000, 1], arrivals: [3, 1, 0] } },
  ],
  large: [1000, 100000],
  random(r, size) {
    const n = size ?? r.int(1, 8), top = size === undefined ? r.pick([2, 4, 9]) : r.pick([Math.max(3, size >> 5), 1000000000])
    return { songs: r.ints(n, 1, top), arrivals: r.ints(size ?? r.int(1, 6), 0, n - 1) }
  },
  worst: (n) => ({ songs: range(0, n).map((i) => 1 + ((i * 7919) % 1000003) * 900), arrivals: range(0, n).map((i) => i % 3) }),

  approaches: [
    {
      id: 'follow-each-guest',
      name: 'Follow each guest on their own',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'n songs and q guests. A guest who comes at the start hears all n songs, so up to n · q songs are looked at.',
      idea: ['For each guest take an empty hash set, a collection that holds nothing twice. Walk from the song of arrival to the end and put every artist into it. Its size is the answer.'],
      right: 'The walk visits precisely the songs this guest hears. An artist who is played again is in the set already and changes nothing, so the size is the number of different artists.',
      use: 'For a few guests. The drawing shows what is wasted: the same songs at the end are looked at again for everybody.',
      views: { songs: { type: 'row', label: 'songs' }, looks: { type: 'row', label: 'how often each song was looked at', index: false }, heard: { type: 'set', label: 'artists this guest hears' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ songs, arrivals }) {
        const n = songs.length, looks = Array(n).fill(0), answer = arrivals.map(() => null)
        yield { at: 'begin', say: `Looked for: the number of different artists for ${arrivals.length === 1 ? 'one guest' : `each of ${arrivals.length} guests`}. Take them one after the other.`, vars: {}, songs: { cells: songs }, looks: { cells: looks }, heard: { cells: [] }, answer: { cells: answer } }
        for (const [g, from] of arrivals.entries()) {
          const heard = new Set(songs.slice(from))
          for (let i = from; i < n; i++) looks[i]++
          answer[g] = heard.size
          yield { at: ['walk', 'size'], say: `Guest ${g + 1} comes for song ${from} and hears ${n - from === 1 ? 'one song' : `${n - from} songs`}, by ${heard.size === 1 ? `artist ${songs[from]} only` : `the artists ${words([...heard])}`}. The answer is ${heard.size}.`, vars: { guest: g + 1, from }, songs: { cells: songs, span: { hears: [from, n - 1] }, tone: { gone: range(0, from) } }, looks: { cells: looks, tone: { now: range(from, n) } }, heard: { cells: heard }, answer: { cells: answer, tone: { good: [g] } } }
        }
        yield { at: 'end', say: looks[n - 1] > 1 ? `The last song was looked at ${looks[n - 1]} times, once for each guest. That is the work a better way can save.` : 'There was only one guest, so no song was looked at twice.', vars: {}, songs: { cells: songs }, looks: { cells: looks, tone: { bad: range(0, n).filter((i) => looks[i] > 1) } }, heard: { cells: [] }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def artists_heard(songs, arrivals):
    answer = []                                  #@ begin
    for start in arrivals:
        heard = set()
        for i in range(start, len(songs)):       #@ walk
            heard.add(songs[i])                  #@ walk
        answer.append(len(heard))                #@ size
    return answer                                #@ end
`,
        js: `
function artistsHeard(songs, arrivals) {
  const answer = [];                             //@ begin
  for (const start of arrivals) {
    const heard = new Set();
    for (let i = start; i < songs.length; i++) {   //@ walk
      heard.add(songs[i]);                       //@ walk
    }
    answer.push(heard.size);                     //@ size
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] artistsHeard(int[] songs, int[] arrivals) {
    int[] answer = new int[arrivals.length];     //@ begin
    for (int g = 0; g < arrivals.length; g++) {
      Set<Integer> heard = new HashSet<>();
      for (int i = arrivals[g]; i < songs.length; i++) {   //@ walk
        heard.add(songs[i]);                     //@ walk
      }
      answer[g] = heard.size();                  //@ size
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> artistsHeard(const vector<int>& songs, const vector<int>& arrivals) {
  vector<int> answer;                            //@ begin
  for (int start : arrivals) {
    unordered_set<int> heard;
    for (size_t i = start; i < songs.size(); i++) {   //@ walk
      heard.insert(songs[i]);                    //@ walk
    }
    answer.push_back(heard.size());              //@ size
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'latest-guest-first',
      name: 'Take the latest guest first and keep the set',
      time: 'O(n + q log q)', space: 'O(n + q)',
      cost: 'Sorting the q guests takes q log q steps. After that every song is put into the set once, no matter how many guests hear it.',
      idea: [
        'Whoever comes earlier hears the same songs as a later guest, and a few before them. So begin with the guest who comes last. For the next one keep the set and add only the songs in between.',
        'All guests are known from the start, so nobody has to be served in order. Sort their numbers by the song of arrival, latest first, and write each answer at the place of its guest.',
      ],
      right: 'When a guest is served, the set was filled with every song from the end down to that arrival and with nothing else: later guests needed only songs further back. So its size is the right number. It would not work the other way round, because the set cannot tell whether an artist who leaves at the front comes again.',
      use: 'When the same trick is needed for more than a size, for example with a structure that can take in values but cannot give them back.',
      views: { songs: { type: 'row', label: 'songs' }, heard: { type: 'set', label: 'the one set for all guests' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ songs, arrivals }) {
        const n = songs.length, order = range(0, arrivals.length).sort((a, b) => arrivals[b] - arrivals[a]), heard = new Set(), answer = arrivals.map(() => null)
        yield { at: 'sort', say: arrivals.length === 1 ? 'There is only one guest, so nothing has to be sorted.' : `Sort the guests by arrival, latest first. They come for the songs ${words(order.map((g) => arrivals[g]))}.`, vars: {}, songs: { cells: songs }, heard: { cells: heard }, answer: { cells: answer } }
        let i = n
        for (const g of order) {
          const from = arrivals[g], old = i, fresh = []
          while (i > from) { i--; if (!heard.has(songs[i])) fresh.push(songs[i]); heard.add(songs[i]) }
          answer[g] = heard.size
          const added = old - from, kept = n - old
          yield { at: added ? ['add', 'size'] : 'size', say: !added ? `Guest ${g + 1} comes for song ${from} as well. Nothing has to be added, the answer is ${heard.size} again.` : `Guest ${g + 1} comes for song ${from}. ${kept ? `${kept === 1 ? 'One song is' : `${kept} songs are`} in the set already. ` : ''}Add ${added === 1 ? 'one song' : `${added} songs`}: ${fresh.length ? `artist${fresh.length > 1 ? 's' : ''} ${words(fresh)} ${fresh.length > 1 ? 'are' : 'is'} new` : 'no new artist'}. That makes ${heard.size}.`, vars: { guest: g + 1, i, size: heard.size }, songs: { cells: songs, at: { i }, span: { hears: [from, n - 1] }, tone: { now: range(from, old), kept: range(old, n) } }, heard: { cells: heard, tone: { good: fresh } }, answer: { cells: answer, tone: { good: [g] } } }
        }
        yield { at: 'end', say: i ? `${i === 1 ? 'Song 0 was' : `The first ${i} songs were`} never looked at, nobody hears ${i === 1 ? 'it' : 'them'}. The others were taken in once each.` : 'Every song was taken in once, for all guests together.', vars: {}, songs: { cells: songs, tone: { gone: range(0, i) } }, heard: { cells: heard }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def artists_heard(songs, arrivals):
    order = sorted(range(len(arrivals)),
                   key=lambda g: -arrivals[g])   #@ sort
    answer = [0] * len(arrivals)
    heard, i = set(), len(songs)
    for g in order:
        while i > arrivals[g]:                   #@ add
            i -= 1
            heard.add(songs[i])                  #@ add
        answer[g] = len(heard)                   #@ size
    return answer                                #@ end
`,
        js: `
function artistsHeard(songs, arrivals) {
  const order = arrivals.map((_, g) => g);
  order.sort((a, b) => arrivals[b] - arrivals[a]);   //@ sort
  const answer = Array(arrivals.length).fill(0), heard = new Set();
  let i = songs.length;
  for (const g of order) {
    while (i > arrivals[g]) {                    //@ add
      heard.add(songs[--i]);                     //@ add
    }
    answer[g] = heard.size;                      //@ size
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] artistsHeard(int[] songs, int[] arrivals) {
    Integer[] order = new Integer[arrivals.length];
    for (int g = 0; g < order.length; g++) order[g] = g;
    Arrays.sort(order, (a, b) -> arrivals[b] - arrivals[a]);   //@ sort
    int[] answer = new int[arrivals.length];
    Set<Integer> heard = new HashSet<>();
    int i = songs.length;
    for (int g : order) {
      while (i > arrivals[g]) {                  //@ add
        heard.add(songs[--i]);                   //@ add
      }
      answer[g] = heard.size();                  //@ size
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> artistsHeard(const vector<int>& songs, const vector<int>& arrivals) {
  vector<int> order(arrivals.size()), answer(arrivals.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) {
    return arrivals[a] > arrivals[b];            //@ sort
  });
  unordered_set<int> heard;
  int i = songs.size();
  for (int g : order) {
    while (i > arrivals[g]) {                    //@ add
      heard.insert(songs[--i]);                  //@ add
    }
    answer[g] = heard.size();                    //@ size
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'note-it-at-every-song',
      name: 'Walk back once and note the size at every song',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'One walk over the n songs, and then a single look for each guest.',
      idea: [
        'There are at most n different answers, one for each song at which somebody can arrive. So work them all out beforehand, whether a guest comes there or not.',
        'Go from the last song to the first. If the artist is not in the set yet, one more is heard from here on than from the next song on. Otherwise it is the same number. Note it at the song. A guest then only reads the note at the song of arrival.',
      ],
      right: 'From song `i` on one hears song `i` and everything that is heard from song `i + 1` on. The number grows by one exactly when the artist of song `i` does not come later, and those who come later are the ones in the set. So every note follows from the one to its right.',
      use: 'The best choice here: no sort, and guests who are asked about later get their answer at once. It works because every question ends at the same place.',
      views: { songs: { type: 'row', label: 'songs' }, note: { type: 'row', label: 'artists from here to the end' }, heard: { type: 'set', label: 'artists so far, from the back' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ songs, arrivals }) {
        const n = songs.length, note = Array(n).fill(null), heard = new Set(), answer = arrivals.map((a) => new Set(songs.slice(a)).size)
        yield { at: 'begin', say: 'Looked for: a note at every song that says how many artists are heard from there on. Guests come into it only at the end.', vars: {}, songs: { cells: songs }, note: { cells: note }, heard: { cells: heard } }
        for (let i = n - 1; i >= 0; i--) {
          const x = songs[i], known = heard.has(x)
          heard.add(x)
          note[i] = heard.size
          yield { at: ['add', 'note'], say: i === n - 1 ? `Begin with the last song. Whoever comes for song ${i} hears only artist ${x}. Note 1.` : known ? `Song ${i} is by artist ${x}, who comes again later. Whoever is here already hears nobody new, so ${note[i]} as at song ${i + 1}.` : `Song ${i} is by artist ${x}, who does not come later. One more than at song ${i + 1}: ${note[i]}.`, vars: { i, size: heard.size }, songs: { cells: songs, span: { heard: [i, n - 1] }, tone: { now: [i], pair: known ? range(i + 1, n).filter((j) => songs[j] === x) : [] } }, note: { cells: note, tone: { [known ? 'kept' : 'good']: [i] } }, heard: { cells: heard, tone: { [known ? 'pair' : 'good']: [x] } } }
        }
        yield { at: 'read', say: `Now each guest reads the note at the song of arrival. ${arrivals.length === 1 ? `Song ${arrivals[0]} says ${answer[0]}` : `The songs ${words(arrivals)} say ${words(answer)}`}.`, vars: {}, songs: { cells: songs }, note: { cells: note, tone: { good: [...new Set(arrivals)] } }, heard: { cells: heard }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def artists_heard(songs, arrivals):
    note = [0] * len(songs)                      #@ begin
    heard = set()
    for i in range(len(songs) - 1, -1, -1):
        heard.add(songs[i])                      #@ add
        note[i] = len(heard)                     #@ note
    return [note[a] for a in arrivals]           #@ read
`,
        js: `
function artistsHeard(songs, arrivals) {
  const note = Array(songs.length).fill(0);      //@ begin
  const heard = new Set();
  for (let i = songs.length - 1; i >= 0; i--) {
    heard.add(songs[i]);                         //@ add
    note[i] = heard.size;                        //@ note
  }
  return arrivals.map((a) => note[a]);           //@ read
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] artistsHeard(int[] songs, int[] arrivals) {
    int[] note = new int[songs.length];          //@ begin
    Set<Integer> heard = new HashSet<>();
    for (int i = songs.length - 1; i >= 0; i--) {
      heard.add(songs[i]);                       //@ add
      note[i] = heard.size();                    //@ note
    }
    int[] answer = new int[arrivals.length];
    for (int g = 0; g < answer.length; g++) answer[g] = note[arrivals[g]];   //@ read
    return answer;                               //@ read
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> artistsHeard(const vector<int>& songs, const vector<int>& arrivals) {
  vector<int> note(songs.size());                //@ begin
  unordered_set<int> heard;
  for (int i = (int)songs.size() - 1; i >= 0; i--) {
    heard.insert(songs[i]);                      //@ add
    note[i] = heard.size();                      //@ note
  }
  vector<int> answer;
  for (int a : arrivals) answer.push_back(note[a]);   //@ read
  return answer;                                 //@ read
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes away the artists who were played before',
      js: `
function artistsHeard(songs, arrivals) {
  const all = new Set(songs).size;
  return arrivals.map((a) => all - new Set(songs.slice(0, a)).size);
}
`,
    },
    {
      name: 'Begins with the song after the arrival',
      js: `
function artistsHeard(songs, arrivals) {
  const note = Array(songs.length + 1).fill(0), heard = new Set();
  for (let i = songs.length - 1; i >= 0; i--) { note[i] = heard.size; heard.add(songs[i]); }
  return arrivals.map((a) => note[a]);
}
`,
    },
    {
      name: 'Serves the guests by arrival and forgets their order',
      js: `
function artistsHeard(songs, arrivals) {
  const heard = new Set(), answer = [];
  let i = songs.length;
  for (const a of [...arrivals].sort((x, y) => y - x)) {
    while (i > a) heard.add(songs[--i]);
    answer.push(heard.size);
  }
  return answer;
}
`,
    },
    {
      name: 'Compares only with the next song',
      js: `
function artistsHeard(songs, arrivals) {
  const note = Array(songs.length).fill(1);
  for (let i = songs.length - 2; i >= 0; i--) note[i] = note[i + 1] + (songs[i] !== songs[i + 1] ? 1 : 0);
  return arrivals.map((a) => note[a]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Subtracting what was before', text: 'All artists minus those before the arrival leaves only artists who appear for the first time after it. One who is played before and after is lost, although the guest hears them.', wrong: 'Takes away the artists who were played before', shows: { songs: [9, 9], arrivals: [1] } },
    { title: 'Noting before adding', text: 'The guest hears the song of arrival too. Put its artist into the set first and note the size afterwards.', wrong: 'Begins with the song after the arrival', shows: { songs: [1, 2], arrivals: [0] } },
    { title: 'Handing out answers in the wrong order', text: 'After sorting, the first answer belongs to the latest guest, not to the first in the list. Sort numbers of guests and write to `answer[g]`.', wrong: 'Serves the guests by arrival and forgets their order', shows: { songs: [1, 2, 3], arrivals: [0, 2] } },
    { title: 'Looking only at the neighbour', text: 'With the songs 1, 2, 1 the first artist differs from the second, but comes again at the end. Whether somebody is new can only be said by all songs behind, and that is what the set is for.', wrong: 'Compares only with the next song', shows: { songs: [1, 2, 1], arrivals: [0] } },
  ],
  questions: [
    { q: 'Why does one walk from the back answer everybody?', a: 'Because all questions share their end. The songs of a late guest are part of the songs of every earlier one, so the answers build on each other. From the front there is no such order.' },
    { q: 'What if guests also leave at different times?', a: 'Then the ranges no longer lie inside each other, and one note for each song is not enough. That is the question about different values in any range, and it takes a cleverer order or a tree.' },
    { q: 'Can I walk from the front instead?', a: 'Yes, if you know for every artist the last song. Start with the number of all artists and take one away after each song that is the last one of its artist. It needs two walks where the other way needs one.' },
    { q: 'When is sorting the guests worth it, if noting everything is faster?', a: 'When a note for every place would take too much memory, or when the list comes from a file that is read once from the back. Then only the running set and the answers have to be kept.' },
    { q: 'What if a song is added at the end of the evening?', a: 'Then the notes of many songs can change at once: every place after the last song of that artist gets one more. If songs are added often, keep a mark at the last song of each artist in a Fenwick tree and count marks from the arrival on.' },
  ],
}
