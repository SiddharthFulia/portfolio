const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const apart = (n) => `${n} ${n === 1 ? 'place' : 'places'} apart`

export default {
  rank: 194,
  title: 'Same value within k places',
  also: ['contains duplicate ii', 'nearby duplicate', 'repeated number at distance at most k'],
  level: 'easy',
  sections: ['sliding-window'],
  tags: ['hash map', 'hash set', 'sliding window'],
  topics: ['hash-tables', 'arrays'],
  about: 'Decide whether some number of a list comes again so soon that the two are at most k places apart.',

  task: [
    'A radio station keeps a list `songs` of the song numbers in the order in which they will be played. Listeners complain when a song comes back too soon.',
    'Return `true` if some song stands at two different places that are at most `k` apart, otherwise `false`. Neighbours are 1 apart, the places 2 and 5 are 3 apart. With `k` = 0 the answer is always `false`.',
  ],
  call: {
    name: 'backTooSoon',
    takes: {
      songs: { type: 'int[]', label: 'Songs', min: 0, max: 1000000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Distance k', min: 0, max: 100000 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { songs: [4, 8, 1, 6, 4, 9, 6], k: 3 }, out: true, why: 'Song 6 is at place 3 and again at place 6. That is 3 apart, and 3 is still too soon. The two 4s are 4 apart, that would be fine.' },
    { in: { songs: [2, 7, 5, 2, 7, 5], k: 2 }, out: false, why: 'Every song comes twice, but always 3 places later.' },
    { in: { songs: [5, 1, 8, 5, 3, 5], k: 2 }, out: true, why: 'From the first 5 to the second it is 3 places. But the second and the third are only 2 apart.' },
    { in: { songs: [9, 9], k: 0 }, out: false, why: 'Two different places are at least 1 apart, so nothing can be within 0.' },
  ],
  limits: [
    { is: '1 to 100,000 songs', so: 'Each song has to be dealt with in about one step.' },
    { is: 'k between 0 and 100,000', so: 'k can be as large as the list. Looking back k places from every song would then be 5 billion steps.' },
    { is: 'Each song number between 0 and 1,000,000', so: 'The size of a number does not matter, only whether two are equal.' },
  ],
  hints: [
    'Stand on one song. Which of the earlier copies of it is the only one you have to look at?',
    'If the closest copy before it is too far away, all others are too. So one note for each song is enough. What stands in it?',
    'There is also a way with less memory: whatever lies more than k places back can never matter again. So throw it out while you walk on.',
  ],
  asks: {
    views: { songs: { type: 'row', label: 'songs' } },
    *steps({ songs, k }) {
      const draw = (say, tone = {}, span) => ({ say, vars: { k }, songs: { cells: songs, tone, span: span ? { apart: span } : {} } })
      yield draw('The songs in the order in which they are played. The number k says how close two equal ones may not be, here 3.')
      yield draw('Song 4 is played at place 0 and at place 4. That is 4 apart, more than k. Nobody minds.', { bad: [0, 4] }, [0, 4])
      yield draw('Song 6 is at place 3 and at place 6. That is 3 apart. “At most k” takes in k itself, so this is too soon.', { good: [3, 6] }, [3, 6])
      yield draw('One such pair is enough. The answer is true, and which pair it was is not asked.', { good: [3, 6] })
    },
  },
  cases: [
    { name: 'One song', in: { songs: [3], k: 5 } },
    { name: 'Side by side', in: { songs: [1, 2, 2, 3], k: 1 } },
    { name: 'Closer than k', in: { songs: [8, 5, 6, 5, 7, 9], k: 4 } },
    { name: 'One place too far', in: { songs: [6, 1, 2, 3, 4, 6], k: 4 } },
    { name: 'k larger than the list', in: { songs: [1, 7, 4, 1], k: 100 } },
    { name: 'All different, large k', in: { songs: [5, 3, 8, 1], k: 9 } },
    { name: 'Song number 0', in: { songs: [0, 4, 0], k: 2 } },
    { name: 'Far from the first, near to the second', in: { songs: [3, 8, 1, 3, 3], k: 1 } },
    { name: 'Four copies, only the last are close', in: { songs: [6, 2, 4, 6, 5, 9, 6, 1, 6], k: 2 } },
    { name: 'Largest number', in: { songs: [1000000, 0, 999999, 1000000], k: 3 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    if (n <= 10) return { songs: r.ints(n, 1, 7), k: r.int(0, 4) }
    // All different but for one pair near the end
    const songs = r.shuffle(range(0, n)).map((x) => x * 7), k = Math.min(20000, n >> 1), at = n - r.int(1, 9)
    songs[at] = songs[at - k]
    return { songs, k }
  },
  worst: (n) => ({ songs: range(0, n), k: n }),

  approaches: [
    {
      id: 'look-back',
      name: 'Look back k places from every song',
      time: 'O(n · k)', space: 'O(1)', growth: false,
      cost: 'Each of the n songs is compared with up to k songs before it. No memory is needed. If k is as large as the list, that is every pair.',
      idea: ['Go through the list. At each song look at the one before it, then at the one before that, and so on, at most k places back.', 'If one of them has the same number, the answer is `true`. If no song finds a copy, it is `false`.'],
      right: 'Two places that are at most k apart have a later one. When the walk stands on it, the earlier one is among the k places it looks back to. So every pair that would count is compared, and no pair that is further apart.',
      use: 'When k is small, up to about ten. Then it is as fast as the others and shorter.',
      views: { songs: { type: 'row', label: 'songs' } },
      *steps({ songs, k }) {
        for (let i = 0; i < songs.length; i++) {
          const from = Math.max(0, i - k)
          if (from === i) yield { at: 'song', say: `${songs[i]} at place ${i} has ${i ? 'no place to look back to, because k is 0' : 'nothing before it'}. ${i ? 'Go on.' : `For all others, look for the same song up to ${k} ${k === 1 ? 'place' : 'places'} before.`}`, vars: { k, i }, songs: { cells: songs, at: { i }, tone: { now: [i] } } }
          for (let j = i - 1; j >= from; j--) {
            const hit = songs[j] === songs[i]
            const look = { cells: songs, at: { i, j }, span: { 'k back': [from, i] }, tone: hit ? { good: [i, j] } : { now: [i], bad: [j], gone: range(j + 1, i) } }
            if (hit) {
              yield { at: ['back', 'yes'], say: `${songs[i]} at place ${i} meets another ${songs[j]} at place ${j}, ${apart(i - j)}. The answer is true.`, vars: { k, i, j }, songs: look }
              return true
            }
            yield { at: 'back', say: `${songs[i]} at place ${i}, compared with ${songs[j]} at place ${j}: not the same song.${j === from ? ` ${j ? `Further back is more than ${k}` : 'That was the first place'}, so go on.` : ''}`, vars: { k, i, j }, songs: look }
          }
        }
        yield { at: 'no', say: `No song has a copy within ${k} places before it. The answer is false.`, vars: { k }, songs: { cells: songs, tone: { gone: range(0, songs.length) } } }
        return false
      },
      code: {
        python: `
def back_too_soon(songs, k):
    for i in range(len(songs)):                      #@ song
        for j in range(i - 1, max(0, i - k) - 1, -1):  #@ back
            if songs[j] == songs[i]:                 #@ back
                return True                          #@ yes
    return False                                     #@ no
`,
        js: `
function backTooSoon(songs, k) {
  for (let i = 0; i < songs.length; i++) {           //@ song
    const from = Math.max(0, i - k);
    for (let j = i - 1; j >= from; j--) {            //@ back
      if (songs[j] === songs[i]) return true;        //@ back yes
    }
  }
  return false;                                      //@ no
}
`,
        java: `
class Solution {
  static boolean backTooSoon(int[] songs, int k) {
    for (int i = 0; i < songs.length; i++) {         //@ song
      int from = Math.max(0, i - k);
      for (int j = i - 1; j >= from; j--) {          //@ back
        if (songs[j] == songs[i]) return true;       //@ back yes
      }
    }
    return false;                                    //@ no
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool backTooSoon(const vector<int>& songs, int k) {
  int n = songs.size();
  for (int i = 0; i < n; i++) {                      //@ song
    int from = max(0, i - k);
    for (int j = i - 1; j >= from; j--) {            //@ back
      if (songs[j] == songs[i]) return true;         //@ back yes
    }
  }
  return false;                                      //@ no
}
`,
      },
    },
    {
      id: 'last-place',
      name: 'Remember the last place of each song',
      time: 'O(n)', space: 'O(n)',
      cost: 'One lookup and one note for each song, whatever k is. The map gets an entry for each different song.',
      idea: ['Keep a map from song to the place where it was played last. At each song look up that place first.', 'If there is one and it is at most k back, the answer is `true`. If not, write the current place into the map, over the old one.'],
      right: 'Of all earlier copies the last one is the closest. If it is more than k away, the others are even further, so nothing is lost by keeping only this one place. The note is changed after the lookup, so a song never meets itself.',
      use: 'The usual way. It can also tell how far apart the two are, and it finds the closest pair of all with a small change.',
      views: { songs: { type: 'row', label: 'songs' }, last: { type: 'map', label: 'last: song → its last place' } },
      *steps({ songs, k }) {
        const last = new Map()
        yield { at: 'begin', say: `Wanted is a song that comes back after at most ${k} ${k === 1 ? 'place' : 'places'}. The map will hold the last place of each song. It is still empty.`, vars: { k }, songs: { cells: songs }, last: { pairs: last } }
        for (let i = 0; i < songs.length; i++) {
          const song = songs[i], old = last.get(song)
          if (old !== undefined && i - old <= k) {
            yield { at: ['look', 'yes'], say: `${song} was last at place ${old}, now it is at place ${i}. That is ${apart(i - old)}, not more than ${k}. The answer is true.`, vars: { k, i, song }, songs: { cells: songs, at: { i }, tone: { good: [old, i] } }, last: { pairs: last, tone: { good: [song] } } }
            return true
          }
          last.set(song, i)
          yield {
            at: ['look', 'note'],
            say: old === undefined ? `${song} is not in the map. Note place ${i} for it.` : `${song} was last at place ${old}, which is ${i - old} ${i - old === 1 ? 'place' : 'places'} back and so far enough. From now on only place ${i} counts for it.`,
            vars: { k, i, song }, songs: { cells: songs, at: { i }, tone: { now: [i], ...(old === undefined ? {} : { bad: [old] }) } }, last: { pairs: last, tone: { now: [song] } },
          }
        }
        yield { at: 'no', say: `The list is through, and no song came back within ${k} places. The answer is false.`, vars: { k }, songs: { cells: songs, tone: { gone: range(0, songs.length) } }, last: { pairs: last } }
        return false
      },
      code: {
        python: `
def back_too_soon(songs, k):
    last = {}                                        #@ begin
    for i, song in enumerate(songs):
        if song in last and i - last[song] <= k:     #@ look
            return True                              #@ yes
        last[song] = i                               #@ note
    return False                                     #@ no
`,
        js: `
function backTooSoon(songs, k) {
  const last = new Map();                                    //@ begin
  for (let i = 0; i < songs.length; i++) {
    const song = songs[i];
    if (last.has(song) && i - last.get(song) <= k) {         //@ look
      return true;                                           //@ yes
    }
    last.set(song, i);                                       //@ note
  }
  return false;                                              //@ no
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean backTooSoon(int[] songs, int k) {
    Map<Integer, Integer> last = new HashMap<>();            //@ begin
    for (int i = 0; i < songs.length; i++) {
      int song = songs[i];
      if (last.containsKey(song) && i - last.get(song) <= k) {  //@ look
        return true;                                         //@ yes
      }
      last.put(song, i);                                     //@ note
    }
    return false;                                            //@ no
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

bool backTooSoon(const vector<int>& songs, int k) {
  unordered_map<int, int> last;                              //@ begin
  for (int i = 0; i < (int)songs.size(); i++) {
    int song = songs[i];
    auto old = last.find(song);
    if (old != last.end() && i - old->second <= k) {         //@ look
      return true;                                           //@ yes
    }
    last[song] = i;                                          //@ note
  }
  return false;                                              //@ no
}
`,
      },
    },
    {
      id: 'last-k-songs',
      name: 'Keep a set of the last k songs',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each song goes into the set once and out of it once. The set never holds more than k songs between two steps, however long the list is.',
      idea: ['Only the last k songs matter for the next one. So keep a set with just these, a window that moves along with the walk.', 'If the new song is in the set, it comes back too soon. If not, put it in. When the set has more than k songs, throw out the oldest: the one k places back.'],
      right: 'Before the song at place i is looked up, the set holds the songs of the places i − k to i − 1 and no others. So “it is in the set” means exactly “a copy is at most k back”. All songs in the set are different, because otherwise the walk would have ended before, so throwing out one song never removes a copy that still counts.',
      use: 'When the list is long or never ends, such as a stream of messages: the memory depends on k alone.',
      views: { songs: { type: 'row', label: 'songs' }, recent: { type: 'set', label: 'recent: the last k songs' } },
      *steps({ songs, k }) {
        const recent = new Set()
        yield { at: 'begin', say: `Wanted is a song that comes back after at most ${k} ${k === 1 ? 'place' : 'places'}. So the set only has to know the last ${k === 1 ? 'song' : `${k} songs`}. It starts empty.`, vars: { k }, songs: { cells: songs }, recent: { cells: recent } }
        for (let i = 0; i < songs.length; i++) {
          const song = songs[i], from = Math.max(0, i - k)
          const span = i > from ? { recent: [from, i - 1] } : {}
          if (recent.has(song)) {
            yield { at: ['look', 'yes'], say: `${song} is in the set, so it was played within the last ${k} places. The answer is true.`, vars: { k, i, song }, songs: { cells: songs, at: { i }, span, tone: { good: [i, songs.lastIndexOf(song, i - 1)] } }, recent: { cells: recent, tone: { good: [song] } } }
            return true
          }
          recent.add(song)
          const full = recent.size > k
          yield { at: ['look', 'add'], say: `${song} is not among the recent songs, so it goes in.${full && k ? ` Now there are ${recent.size}, one too many.` : ''}`, vars: { k, i, song }, songs: { cells: songs, at: { i }, span, tone: { now: [i], gone: range(0, from) } }, recent: { cells: recent, tone: { now: [song] } } }
          if (!full) continue
          const old = songs[i - k]
          recent.delete(old)
          yield { at: 'drop', say: k ? `The song at place ${i - k}, the ${old}, goes out. For place ${i + 1} it would be ${k + 1} back, and that is too far to matter.` : `k is 0, so even ${old} has to go out at once.`, vars: { k, i, song }, songs: { cells: songs, at: { i }, span: k ? { recent: [i - k + 1, i] } : {}, tone: { bad: [i - k], gone: range(0, i - k) } }, recent: { cells: recent } }
        }
        yield { at: 'no', say: 'No song was in the set when its turn came. The answer is false.', vars: { k }, songs: { cells: songs, tone: { gone: range(0, songs.length) } }, recent: { cells: recent } }
        return false
      },
      code: {
        python: `
def back_too_soon(songs, k):
    recent = set()                                   #@ begin
    for i, song in enumerate(songs):
        if song in recent:                           #@ look
            return True                              #@ yes
        recent.add(song)                             #@ add
        if len(recent) > k:
            recent.remove(songs[i - k])              #@ drop
    return False                                     #@ no
`,
        js: `
function backTooSoon(songs, k) {
  const recent = new Set();                          //@ begin
  for (let i = 0; i < songs.length; i++) {
    if (recent.has(songs[i])) return true;           //@ look yes
    recent.add(songs[i]);                            //@ add
    if (recent.size > k) {
      recent.delete(songs[i - k]);                   //@ drop
    }
  }
  return false;                                      //@ no
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean backTooSoon(int[] songs, int k) {
    Set<Integer> recent = new HashSet<>();           //@ begin
    for (int i = 0; i < songs.length; i++) {
      if (recent.contains(songs[i])) return true;    //@ look yes
      recent.add(songs[i]);                          //@ add
      if (recent.size() > k) {
        recent.remove(songs[i - k]);                 //@ drop
      }
    }
    return false;                                    //@ no
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

bool backTooSoon(const vector<int>& songs, int k) {
  unordered_set<int> recent;                         //@ begin
  for (int i = 0; i < (int)songs.size(); i++) {
    if (recent.count(songs[i])) return true;         //@ look yes
    recent.insert(songs[i]);                         //@ add
    if ((int)recent.size() > k) {
      recent.erase(songs[i - k]);                    //@ drop
    }
  }
  return false;                                      //@ no
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Says yes to any repeat, however far apart',
      js: `
function backTooSoon(songs, k) {
  return new Set(songs).size < songs.length;
}
`,
    },
    {
      name: 'Keeps the first place of a song, not the last',
      js: `
function backTooSoon(songs, k) {
  const first = new Map();
  for (let i = 0; i < songs.length; i++) {
    if (!first.has(songs[i])) first.set(songs[i], i);
    else if (i - first.get(songs[i]) <= k) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Takes “at most k apart” for “less than k apart”',
      js: `
function backTooSoon(songs, k) {
  const last = new Map();
  for (let i = 0; i < songs.length; i++) {
    if (last.has(songs[i]) && i - last.get(songs[i]) < k) return true;
    last.set(songs[i], i);
  }
  return false;
}
`,
    },
    {
      name: 'Compares only places that are exactly k apart',
      js: `
function backTooSoon(songs, k) {
  for (let i = 0; i + k < songs.length; i++) if (k > 0 && songs[i] === songs[i + k]) return true;
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the distance', text: 'That a song comes twice is allowed, it only has to be long enough ago. A plain set of all songs so far cannot tell how long that is.', wrong: 'Says yes to any repeat, however far apart', shows: { songs: [6, 2, 6], k: 1 } },
    { title: 'Holding on to the first place', text: 'When a song comes back late enough, its note has to move to the new place. Otherwise the third copy is measured from the first one, although the second is much closer.', wrong: 'Keeps the first place of a song, not the last', shows: { songs: [8, 1, 8, 8], k: 1 } },
    { title: 'One place too few', text: '“At most k” includes k. With `i - last < k` the pair that is exactly k apart slips through. In the way with the set, the song k places back has to be still in it.', wrong: 'Takes “at most k apart” for “less than k apart”', shows: { songs: [7, 7], k: 1 } },
    { title: 'Testing one distance only', text: 'The two may also be closer than k. Comparing `songs[i]` with `songs[i + k]` alone misses neighbours.', wrong: 'Compares only places that are exactly k apart', shows: { songs: [4, 4, 1], k: 2 } },
    { title: 'Asking “is there a place” with a place', text: 'In JavaScript `if (last.get(song) && …)` fails for a song that was at place 0, because 0 counts as false. Ask `last.has(song)`.' },
  ],
  questions: [
    { q: 'Which of the two quick ways is better?', a: 'Both take n steps. The set needs room for k songs only, the map for all different ones. The map can say where the other copy was, the set can only say that there is one.' },
    { q: 'What if the two numbers need not be equal, only close?', a: 'Then a set does not help, because it answers only “exactly this one”. Keep the last k numbers in a sorted structure and look for the nearest one, or sort them into boxes as wide as the allowed difference. With boxes, compare with the numbers in the same box and in the two beside it, because close numbers can lie on both sides of an edge.' },
    { q: 'How do I find the smallest distance between equal numbers?', a: 'Use the map of last places, but do not stop at a hit. For each song take `i - last` if there is a note, and keep the smallest of these values.' },
    { q: 'Does the order of the list matter?', a: 'Yes, the question is about places. If you sort the list first, the places are lost, unless you carry them along with the numbers.' },
  ],
  related: ['does-a-value-occur-twice', 'longest-stretch-without-repeats', 'pair-with-given-sum'],
}
