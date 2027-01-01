const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const placesIn = (a, b) => (a === b ? `place ${a}` : `places ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const stay = (c) => (c === 0 ? 'nobody' : c === 1 ? 'one singer' : `${c} singers`)
const BOARD = { type: 'grid', label: 'the notes of the jury, and the final places' }
const board = (better, place, tone = {}) => ({ rows: [better, place], left: ['better', 'place'], top: range(0, better.length), tone })

export default {
  rank: 619,
  title: 'Order from counts of larger ones',
  known: ['reconstruct a permutation from its inversion table', 'Lehmer code'],
  also: ['decode an inversion sequence', 'permutation from smaller counts', 'k-th free position'],
  level: 'medium',
  tags: ['segment tree', 'counting', 'design'],
  topics: ['segment-trees', 'fenwick-trees'],
  about: 'Of each number you only know how many larger ones stand before it. Find out the order of all of them.',

  task: [
    'Singers perform one after the other in a contest. The jury never finds two of them equally good. After each song it writes down one number: how many of the **earlier** singers were better than this one. `better[i]` is the note for singer `i`.',
    'In the evening somebody loses the ranking, only the notes are left. Return the final place of each singer among all of them, in the order in which they sang. The best one has place 1.',
  ],
  call: {
    name: 'finalPlaces',
    takes: { better: { type: 'int[]', label: 'Earlier singers who were better', min: 0, max: 49999, least: 1, upTo: 50000, most: 7 } },
    gives: 'int[]',
    valid({ better }) {
      const i = better.findIndex((c, k) => c > k)
      return i < 0 ? undefined : `Better: only ${i === 0 ? 'nobody' : i} sang before singer ${i}, so ${better[i]} cannot be right.`
    },
  },
  examples: [
    { in: { better: [0, 0, 2, 1, 0, 3, 2] }, out: [6, 2, 7, 4, 1, 5, 3], why: 'Singer 6 came last and two of all the others were better, so it is place 3. Singer 4 beat everybody before and nobody later was better either: place 1.' },
    { in: { better: [0, 1, 1, 0] }, out: [2, 4, 3, 1], why: 'After three songs the places were 1, 3 and 2. Then the last singer beat them all, and each one moved down by one.' },
    { in: { better: [0, 1, 2] }, out: [1, 2, 3], why: 'Each one was worse than all before. The places are the order of the songs.' },
  ],
  limits: [
    { is: '1 to 50,000 singers', so: 'A list from which one entry after the other is removed may have to shift more than a billion entries.' },
    { is: '`better[i]` is at most `i`', so: 'There are only `i` singers before singer `i`. Each such list of notes fits exactly one ranking.' },
  ],
  hints: [
    'Which singer can you give a final place at once, without knowing anything about the others?',
    'The last singer was compared with everybody. Give out this place and take it away. Who is now the last one that was compared with everybody who is left?',
    'So it goes from the back to the front, and each singer takes the free place with a certain number of free places before it. How do you find that one without counting through all of them?',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ better }) {
      const place = [6, 2, 7, 4, 1, 5, 3], none = better.map(() => null)
      const draw = (say, shown, tone) => ({ say, board: board(better, shown, tone) })
      yield draw('Seven singers. Below each one stands the note of the jury. The places are missing.', none)
      yield draw('Singer 0 has a 0. That says nothing, there was nobody before.', none, { now: [[0, 0]] })
      yield draw('Singer 2 was worse than both singers before. But what the later ones did to this place, the note does not say.', none, { now: [[0, 2]] })
      yield draw('Here are the places we look for. Check singer 5: the note says 3.', place, { now: [[0, 5], [1, 5]] })
      yield draw('Of the singers before, those on the places 2, 4 and 1 are better than place 5. That makes 3, the note is right.', place, { now: [[1, 5]], good: [[1, 1], [1, 3], [1, 4]] })
      yield draw('Only this one ranking fits all seven notes. Return it.', place, { good: range(0, 7).map((i) => [1, i]) })
    },
  },
  cases: [
    { name: 'A single singer', in: { better: [0] } },
    { name: 'Better every time', in: { better: [0, 0, 0, 0, 0, 0] } },
    { name: 'Worse every time', in: { better: [0, 1, 2, 3, 4, 5, 6] } },
    { name: 'The last one wins', in: { better: [0, 1, 2, 3, 0] } },
    { name: 'The first one falls to the end', in: { better: [0, 0, 1, 2, 3] } },
    { name: 'Always in the middle', in: { better: [0, 1, 1, 2, 2, 3, 3] } },
    { name: 'First and last in turn', in: { better: [0, 1, 0, 3, 0, 5, 0] } },
    { name: 'One more than a power of two', in: { better: [0, 1, 0, 2, 4, 3, 1, 7, 5, 0, 10, 6, 6, 2, 13, 9, 16] } },
    { name: 'Each one is beaten by all before', in: { better: [0, 1, 2, 3, 4] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 7)) { return { better: range(0, n).map((i) => r.int(0, i)) } },
  worst: (n) => ({ better: range(0, n).map(() => 0) }),

  approaches: [
    {
      id: 'insert-from-the-front',
      name: 'Follow the contest from the front',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each new singer is put into the ranking, and all who are worse move on by one. If everybody is better than all before, that adds up to n · n / 2 moves.',
      idea: [
        'Do what the jury did. Keep the ranking of all singers so far, the best one in front. A new singer with the note 3 has three better ones, so put the new one behind the first three.',
        'Everybody behind that moves down by one. That is why no place is final before the last song. Only then go through the ranking and write down who stands where.',
      ],
      right: 'If the ranking of the earlier singers is right, the better ones among them are the first `better[i]` entries. So the new singer belongs exactly behind them. After the last one the ranking holds everybody in the right order.',
      use: 'For a few thousand singers, or if you want to see the ranking after each song.',
      views: { board: BOARD, ranking: { type: 'row', index: false, label: 'ranking so far, by number of the singer' } },
      *steps({ better }) {
        const ranking = [], none = better.map(() => null)
        yield { at: 'begin', say: 'The ranking is empty. The best singer will always stand in front.', vars: {}, board: board(better, none), ranking: { cells: [] } }
        for (const [i, c] of better.entries()) {
          const moved = ranking.slice(c)
          ranking.splice(c, 0, i)
          yield { at: 'insert', say: `Singer ${i}: ${stay(c)} better${c === 0 ? '' : ' so far'}, so ${c === 0 ? 'go to the very front' : `stand behind the first ${c === 1 ? 'one' : c}`}. ${moved.length ? `${moved.length === 1 ? `Singer ${moved[0]} moves` : `Singers ${list(moved)} move`} down.` : i ? 'Nobody has to move.' : ''}`.trim(), vars: { i }, board: board(better, none, { now: [[0, i]] }), ranking: { cells: [...ranking], tone: { now: [c], pair: range(c + 1, ranking.length) } } }
        }
        const place = Array(better.length)
        ranking.forEach((i, k) => { place[i] = k + 1 })
        yield { at: 'read', say: `Now nobody can move any more. Singer ${ranking[0]} stands in front and has place 1, and so on. Write each place below its singer.`, vars: {}, board: board(better, place, { good: place.map((_, i) => [1, i]) }), ranking: { cells: [...ranking], tone: { good: range(0, ranking.length) } } }
        return place
      },
      code: {
        python: `
def final_places(better):
    ranking = []                              #@ begin
    for i, count in enumerate(better):
        ranking.insert(count, i)              #@ insert
    place = [0] * len(better)
    for k, i in enumerate(ranking):
        place[i] = k + 1                      #@ read
    return place
`,
        js: `
function finalPlaces(better) {
  const ranking = [];                         //@ begin
  better.forEach((count, i) => ranking.splice(count, 0, i));   //@ insert
  const place = Array(better.length);
  ranking.forEach((i, k) => { place[i] = k + 1; });   //@ read
  return place;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] finalPlaces(int[] better) {
    List<Integer> ranking = new ArrayList<>();   //@ begin
    for (int i = 0; i < better.length; i++) ranking.add(better[i], i);   //@ insert
    int[] place = new int[better.length];
    for (int k = 0; k < place.length; k++) place[ranking.get(k)] = k + 1;   //@ read
    return place;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> finalPlaces(const vector<int>& better) {
  vector<int> ranking;                        //@ begin
  for (int i = 0; i < (int)better.size(); i++) {
    ranking.insert(ranking.begin() + better[i], i);   //@ insert
  }
  vector<int> place(better.size());
  for (int k = 0; k < (int)place.size(); k++) place[ranking[k]] = k + 1;   //@ read
  return place;
}
`,
      },
    },
    {
      id: 'give-out-places-from-the-back',
      name: 'Give out the places from the back',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each place is found at once in the list of free ones. But taking it out closes a gap, and for that up to n entries move.',
      idea: [
        'The last singer was compared with everybody. So the note is final: with 2 better ones it is place 3, whatever the others did.',
        'Give out this place and forget the last singer. Now the one before is the last one, compared with everybody who is left. The note counts only these, so count only free places: with 3 better ones, skip three free places and take the next.',
        'That goes on to the front. Each place is final at the moment it is given out.',
      ],
      right: 'When singer `i` gets a place, all later singers have theirs already. What is free belongs to singer `i` and the earlier ones. Exactly `better[i]` of them are better, so exactly that many free places have to stay in front of this one. There is only one free place like that.',
      use: 'When the code has to be short. Up to some ten thousand singers moving the entries is no trouble for a machine.',
      views: { board: BOARD, free: { type: 'row', label: 'free places' } },
      *steps({ better }) {
        const n = better.length, place = Array(n).fill(null), free = range(1, n + 1)
        yield { at: 'begin', say: `At first all places from 1 to ${n} are free. Begin with the last singer.`, vars: {}, board: board(better, [...place]), free: { cells: [...free] } }
        for (let i = n - 1; i >= 0; i--) {
          const c = better[i], p = free[c]
          place[i] = p
          const why = i === n - 1 ? `Singer ${i} was compared with everybody, and ${stay(c)} ${c === 1 ? 'was' : 'were'} better. So it is place ${p} for sure.`.replace('nobody were', 'nobody was') : i === 0 ? `Singer 0 takes the only place that is left, ${p}.` : `Singer ${i}: ${stay(c)} of those before ${c > 1 ? 'were' : 'was'} better. ${c ? `Leave ${c === 1 ? 'one free place' : `${c} free places`} for ${c === 1 ? 'it' : 'them'} and take the next one: ${p}.` : `Take the first free place: ${p}.`}`
          yield { at: ['find', 'give'], say: why, vars: { i }, board: board(better, [...place], { now: [[0, i], [1, i]], gone: range(i + 1, n).map((k) => [0, k]) }), free: { cells: [...free], tone: { pair: range(0, c), now: [c] } } }
          free.splice(c, 1)
        }
        yield { at: 'end', say: 'All places are given out, and none of them was ever changed.', vars: {}, board: board(better, [...place], { good: place.map((_, i) => [1, i]) }), free: { cells: [] } }
        return place
      },
      code: {
        python: `
def final_places(better):
    free = list(range(1, len(better) + 1))    #@ begin
    place = [0] * len(better)
    for i in range(len(better) - 1, -1, -1):
        place[i] = free.pop(better[i])        #@ find give
    return place                              #@ end
`,
        js: `
function finalPlaces(better) {
  const free = better.map((_, i) => i + 1);   //@ begin
  const place = Array(better.length);
  for (let i = better.length - 1; i >= 0; i--) {
    place[i] = free[better[i]];               //@ find
    free.splice(better[i], 1);                //@ give
  }
  return place;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] finalPlaces(int[] better) {
    List<Integer> free = new ArrayList<>();
    for (int p = 1; p <= better.length; p++) free.add(p);   //@ begin
    int[] place = new int[better.length];
    for (int i = better.length - 1; i >= 0; i--) {
      place[i] = free.remove(better[i]);      //@ find give
    }
    return place;                             //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> finalPlaces(const vector<int>& better) {
  vector<int> free(better.size()), place(better.size());
  iota(free.begin(), free.end(), 1);          //@ begin
  for (int i = (int)better.size() - 1; i >= 0; i--) {
    place[i] = free[better[i]];               //@ find
    free.erase(free.begin() + better[i]);     //@ give
  }
  return place;                               //@ end
}
`,
      },
    },
    {
      id: 'from-the-back-with-a-tree',
      name: 'From the back, with a tree of free places',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each singer one way from the top to the bottom of the tree. With 50,000 places that is 16 levels, and nothing is moved.',
      idea: [
        'Again from the back to the front. Only the list of free places is replaced: nothing shall move when a place is taken.',
        'Halve the places again and again, and store for each part how many of its places are free. To skip c free places, look at the left half. If it has more than c, the place is in there. If not, skip all of its free places at once and go on in the right half with the rest.',
        'On the way down count 1 off in each part you enter. That takes the place out.',
      ],
      right: 'In every part on the way the wanted place is the one with `skip` free places of this part before it. That is true at the top, and each turn to the left or right keeps it true. The order from back to front is the same as before, so each place found is final.',
      use: 'For long lists, and when the notes come from a machine and there are hundreds of thousands of them.',
      views: { parts: { type: 'intervals', label: 'free places in each part' }, board: BOARD },
      *steps({ better }) {
        const n = better.length, place = Array(n).fill(null)
        let size = 1
        while (size < n) size *= 2
        const levelOf = (p) => 31 - Math.clz32(p), wide = (p) => size / 2 ** levelOf(p), start = (p) => (p - 2 ** levelOf(p)) * wide(p) + 1
        const free = Array(2 * size).fill(0), all = range(1, 2 * size).filter((p) => start(p) <= n), at = new Map(all.map((p, k) => [p, k]))
        for (let p = 0; p < n; p++) free[size + p] = 1
        for (let p = size - 1; p > 0; p--) free[p] = free[2 * p] + free[2 * p + 1]
        const name = (p) => placesIn(start(p), Math.min(n, start(p) + wide(p) - 1))
        const draw = (mark, say, vars, tone, marks) => ({ at: mark, say, vars, parts: { bars: all.map((p) => [start(p), start(p) + wide(p), `${free[p]}`]), row: all.map(levelOf), tone: Object.fromEntries(Object.entries({ ...tone, gone: [...(tone.gone ?? []), ...all.filter((p) => free[p] === 0 && !Object.values(tone).flat().includes(p))] }).map(([t, l]) => [t, l.filter((p) => at.has(p)).map((p) => at.get(p))])) }, board: board(better, [...place], marks) })
        const later = (i) => range(i + 1, n).map((k) => [0, k])
        yield draw('begin', `All ${n} places are free. Each part stores how many free ones it has, the bars at the bottom are single places.`, {}, {}, {})
        for (let i = n - 1; i >= 0; i--) {
          let part = 1, skip = better[i]
          const way = []
          let head = `Singer ${i}, ${skip === 0 ? 'nobody' : skip} better: `
          while (part < size) {
            const l = 2 * part, left = free[l]
            way.push(part)
            free[part]--
            if (skip < left) {
              yield draw(['down', 'left'], `${head}${head ? 'the' : 'The'} left half, ${name(l)}, has ${left} free. ${skip === 0 ? 'The first one is wanted' : `Only ${skip} ${skip === 1 ? 'is' : 'are'} skipped`}, so the place is in there.`, { i, skip }, { pair: [...way], now: [l] }, { now: [[0, i]], gone: later(i) })
              part = l
            } else {
              yield draw(['down', 'right'], `${head}${head ? 'the' : 'The'} left half, ${name(l)}, has ${left ? `only ${left} free. Skip ${left === 1 ? 'it' : 'them all'} at once. In the right half ${skip === left ? 'the first free place is wanted' : `skip ${skip - left} more`}` : 'nothing free. Go to the right half'}.`, { i, skip: skip - left }, { pair: [...way], bad: [l], now: [l + 1] }, { now: [[0, i]], gone: later(i) })
              skip -= left
              part = l + 1
            }
            head = ''
          }
          free[part]--
          place[i] = start(part)
          yield draw('give', `${head}${head ? 'only' : 'Only'} place ${place[i]} remains. Singer ${i} gets it for good, and each part on the way has counted 1 off.`, { i }, { pair: way, good: [part] }, { now: [[0, i]], good: [[1, i]], gone: later(i) })
        }
        yield draw('end', 'Nothing is free any more. Each place was final when it was given out.', {}, {}, { good: place.map((_, i) => [1, i]) })
        return place
      },
      code: {
        python: `
def final_places(better):
    n = len(better)
    size = 1
    while size < n:
        size *= 2
    free = [0] * size + [1] * n + [0] * (size - n)
    for p in range(size - 1, 0, -1):
        free[p] = free[2 * p] + free[2 * p + 1]   #@ begin
    place = [0] * n
    for i in range(n - 1, -1, -1):
        part, skip = 1, better[i]
        while part < size:
            free[part] -= 1                   #@ down
            part *= 2                         #@ left
            if skip >= free[part]:
                skip -= free[part]            #@ right
                part += 1                     #@ right
        free[part] -= 1                       #@ give
        place[i] = part - size + 1            #@ give
    return place                              #@ end
`,
        js: `
function finalPlaces(better) {
  const n = better.length;
  let size = 1;
  while (size < n) size *= 2;
  const free = new Int32Array(2 * size);
  for (let p = 0; p < n; p++) free[size + p] = 1;
  for (let p = size - 1; p > 0; p--) free[p] = free[2 * p] + free[2 * p + 1];   //@ begin
  const place = Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let part = 1, skip = better[i];
    while (part < size) {
      free[part]--;                           //@ down
      part *= 2;                              //@ left
      if (skip >= free[part]) {
        skip -= free[part];                   //@ right
        part++;                               //@ right
      }
    }
    free[part]--;                             //@ give
    place[i] = part - size + 1;               //@ give
  }
  return place;                               //@ end
}
`,
        java: `
class Solution {
  static int[] finalPlaces(int[] better) {
    int n = better.length, size = 1;
    while (size < n) size *= 2;
    int[] free = new int[2 * size], place = new int[n];
    for (int p = 0; p < n; p++) free[size + p] = 1;
    for (int p = size - 1; p > 0; p--) free[p] = free[2 * p] + free[2 * p + 1];   //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int part = 1, skip = better[i];
      while (part < size) {
        free[part]--;                         //@ down
        part *= 2;                            //@ left
        if (skip >= free[part]) {
          skip -= free[part];                 //@ right
          part++;                             //@ right
        }
      }
      free[part]--;                           //@ give
      place[i] = part - size + 1;             //@ give
    }
    return place;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> finalPlaces(const vector<int>& better) {
  int n = better.size(), size = 1;
  while (size < n) size *= 2;
  vector<int> free(2 * size), place(n);
  for (int p = 0; p < n; p++) free[size + p] = 1;
  for (int p = size - 1; p > 0; p--) free[p] = free[2 * p] + free[2 * p + 1];   //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int part = 1, skip = better[i];
    while (part < size) {
      free[part]--;                           //@ down
      part *= 2;                              //@ left
      if (skip >= free[part]) {
        skip -= free[part];                   //@ right
        part++;                               //@ right
      }
    }
    free[part]--;                             //@ give
    place[i] = part - size + 1;               //@ give
  }
  return place;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives out the places from the front',
      js: `
function finalPlaces(better) {
  const free = better.map((_, i) => i + 1);
  return better.map((count) => free.splice(count, 1)[0] ?? free.pop());
}
`,
    },
    {
      name: 'Takes the place right after the song as the final one',
      js: `
function finalPlaces(better) {
  return better.map((count) => count + 1);
}
`,
    },
    {
      name: 'Returns who stands on each place',
      js: `
function finalPlaces(better) {
  const ranking = [];
  better.forEach((count, i) => ranking.splice(count, 0, i + 1));
  return ranking;
}
`,
    },
    {
      name: 'Counts the free places from the end',
      js: `
function finalPlaces(better) {
  const free = better.map((_, i) => i + 1), place = [];
  for (let i = better.length - 1; i >= 0; i--) place[i] = free.splice(free.length - 1 - better[i], 1)[0];
  return place;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with the first singer', text: 'The note of the first singer is always 0. If this one gets place 1 at once, every better singer later on finds it taken. The first note says the least, the last one says everything.', wrong: 'Gives out the places from the front', shows: { better: [0, 0] } },
    { title: 'Forgetting those who sing later', text: 'Note plus 1 is the place at that moment. Each later singer who is better pushes it down by one.', wrong: 'Takes the place right after the song as the final one', shows: { better: [0, 0] } },
    { title: 'Mixing up ranking and places', text: 'A ranking lists the singers from the best to the worst. Asked for is the other direction: for singer 0, singer 1 and so on the place. With small examples both can look the same.', wrong: 'Returns who stands on each place', shows: { better: [0, 1, 0] } },
    { title: 'Leaving the places at the wrong end', text: 'Better singers have smaller numbers as places. So the free places that are skipped lie at the beginning. Whoever thinks of points and not of places turns this round.', wrong: 'Counts the free places from the end', shows: { better: [0, 1] } },
  ],
  questions: [
    { q: 'Why does going from the back work, and from the front not?', a: 'A note compares a singer with the earlier ones only. For the last singer these are all others, for the first one nobody. If you remove the last singer, the rest is the same task with one singer less, and again the last one is certain.' },
    { q: 'Does each list of notes have an answer?', a: 'Yes, if the note of singer i is between 0 and i. The way from the back always finds a free place, and it never has a choice. So there is exactly one ranking for each list of notes.' },
    { q: 'How does it go the other way, from the places to the notes?', a: 'For each singer count the earlier ones with a smaller place. A Fenwick tree does that in O(n log n), as on the page about how many scored better.' },
    { q: 'What if the notes count the later singers?', a: 'Then the first singer was compared with everybody. Go from the front to the back, everything else stays the same.' },
    { q: 'Can a Fenwick tree do it too?', a: 'Yes. It stores the free places in fewer cells, and the place is found by jumps of 16, 8, 4 and so on that do not skip too many. The time is the same.' },
  ],
  related: ['how-many-scored-better', 'the-k-th-number-still-in-the-row', 'count-the-inversions', 'smaller-numbers-to-the-right'],
}
