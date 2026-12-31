const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const stay = ([a, b]) => `${a} to ${b}`
const photosAre = (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`
const guestsAre = (n) => `${n} ${n === 1 ? 'guest' : 'guests'}`
const isIn = ([a, b], t) => a <= t && t <= b
// The photos as upright lines, at most three of them with a name of their own
const marks = (photos) => Object.fromEntries(photos.slice(-3).map((t, k) => [`photo ${Math.max(0, photos.length - 3) + k + 1}`, t]))
const PARTY = { type: 'intervals', label: 'guests, from when to when' }

export default {
  rank: 360,
  title: 'Fewest points that hit every range',
  known: ['interval stabbing', 'interval point cover'],
  also: ['minimum number of arrows to burst balloons', 'stabbing intervals with points'],
  level: 'medium',
  tags: ['greedy', 'intervals', 'sorting'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'Choose as few points on a line as possible so that every given range contains at least one of them.',

  task: [
    'A photographer takes group photos at a party. Each photo shows everybody who is there at that moment. `guests` holds a pair `[from, to]` for each guest: when they come and when they leave.',
    'Return the smallest number of photos after which every guest is on at least one. Who comes or leaves at the very moment of a photo is still on it. Without guests the answer is 0.',
  ],
  call: {
    name: 'fewestPhotos',
    takes: { guests: { type: 'int[][]', label: 'Guests: from, to', min: 0, max: 1000000, least: 0, upTo: 20000, most: 8 } },
    gives: 'int',
    valid({ guests }) {
      const odd = guests.find((x) => x.length !== 2 || x[0] > x[1])
      if (odd) return `[${odd.join(', ')}] is no guest. Write two numbers, coming before leaving.`
    },
  },
  examples: [
    { in: { guests: [[3, 7], [0, 2], [1, 5], [10, 12], [1, 4], [6, 9], [4, 8]] }, out: 3, why: 'Photos at 2, 7 and 12 show everybody. The guests from 0 to 2, 3 to 7 and 10 to 12 never meet, so two photos are not enough.' },
    { in: { guests: [[1, 4], [4, 6], [4, 9]] }, out: 1, why: 'At 4 all three are there: one is just leaving, two are just coming.' },
    { in: { guests: [[0, 9], [1, 3], [5, 8]] }, out: 2, why: 'The guest from 0 to 9 is on any photo. The other two never meet, so each of them needs one.' },
  ],
  limits: [
    { is: '0 to 20,000 guests', so: 'Sorting them takes about 300,000 steps. Going through all guests again for each photo can mean 400 million.' },
    { is: 'Times from 0 to 1,000,000, from <= to', so: 'Some come only for a moment. Then the photo has to be at exactly that time.', met: ({ guests }) => guests.some(([a, b]) => a === 0 || b === 1000000) },
  ],
  hints: [
    'Only a few moments are worth thinking about. Suppose a photo is taken a little later than planned. Until when does nobody get lost by that?',
    'Look at the guest who leaves first of all. There has to be a photo with this guest. When is the best moment for it?',
    'After that photo, cross off everybody who is on it. What does the question look like for the rest?',
  ],
  asks: {
    views: { guests: PARTY },
    *steps({ guests }) {
      const draw = (say, tone = {}, at) => ({ say, guests: { bars: guests, tone, ...(at ? { at } : {}) } })
      yield draw('Seven guests. Each bar shows from when to when somebody is at the party.')
      yield draw('A photo at 4 shows four of them. One is just leaving and one is just coming, both count.', { good: [0, 2, 4, 6] }, { photo: 4 })
      yield draw('No other moment has more guests. But the three others never meet, so each needs a photo. That makes 4 in all.', { kept: [0, 2, 4, 6], bad: [1, 3, 5] }, { photo: 4 })
      yield draw('Photos at 2, 7 and 12 do it with three: everybody is on at least one.', { good: range(0, 7) }, marks([2, 7, 12]))
      yield draw('Two cannot be enough, because no two of these three guests are ever there together. The answer is 3.', { now: [0, 1, 3] })
    },
  },
  cases: [
    { name: 'No guest', in: { guests: [] } },
    { name: 'One guest', in: { guests: [[2, 7]] } },
    { name: 'Nobody meets anybody', in: { guests: [[8, 9], [0, 1], [4, 6]] } },
    { name: 'All there at the same time', in: { guests: [[0, 9], [3, 6], [5, 12], [2, 5]] } },
    { name: 'Inside each other', in: { guests: [[0, 20], [1, 9], [2, 3], [5, 6], [12, 15]] } },
    { name: 'A chain that touches', in: { guests: [[0, 2], [2, 4], [4, 6], [6, 8]] } },
    { name: 'Only for a moment', in: { guests: [[3, 3], [1, 5], [5, 5], [4, 8]] } },
    { name: 'A crowd in the middle', in: { guests: [[0, 2], [1, 4], [1, 5], [3, 7], [4, 8], [6, 9]] } },
    { name: 'Couples come and go together', in: { guests: [[3, 6], [1, 4], [0, 1], [1, 4], [6, 7], [3, 6]] } },
    { name: 'First and last possible time', in: { guests: [[0, 1000000], [0, 0], [1000000, 1000000]] } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    if (n) return { guests: r.list(n, () => { const a = r.int(0, 990000); return [a, a + r.int(0, 600)] }) }
    return { guests: r.list(r.int(0, 8), () => { const a = r.int(0, 11); return [a, a + r.int(0, 5)] }) }
  },
  worst: (n) => ({ guests: range(0, n).map((i) => (i * 7919) % n).map((k) => [3 * k, 3 * k + 1]) }),

  approaches: [
    {
      id: 'sets-of-moments',
      name: 'Try every set of moments',
      time: 'O(n² · 2ⁿ)', space: 'O(n)',
      cost: 'n guests have up to n different times of leaving, and these have 2ⁿ sets. For each set it is checked for all guests whether one of the photos shows them.',
      idea: [
        'A photo can always be moved to a time when **somebody leaves**. Move it later until the first guest on it is about to go: nobody has been lost up to then. So only the times of leaving are worth trying.',
        'Try all sets of them, first those with one moment, then those with two, and so on. The first set that shows every guest is the smallest.',
      ],
      right: 'Moving the photos of any plan as described keeps their number or lowers it, so a best plan is among the sets that are tried. Smaller sets come first, so the first one that is enough has the fewest photos. The set of all times shows everybody at the moment of leaving, so the search always comes to an end.',
      use: 'To check another solution with a handful of guests.',
      views: { guests: PARTY },
      *steps({ guests }) {
        const n = guests.length, moments = [...new Set(guests.map((g) => g[1]))].sort((a, b) => a - b)
        const missed = (set) => range(0, n).filter((i) => !set.some((t) => isIn(guests[i], t)))
        const draw = (at, say, vars, set = [], bad = []) => ({ at, say, vars, guests: { bars: guests, tone: { good: set.length ? range(0, n).filter((i) => !bad.includes(i)) : [], bad }, ...(set.length ? { at: marks(set) } : {}) } })
        if (!n) { yield draw('found', 'There is no guest, so even an empty set of photos is enough. The answer is 0.', {}); return 0 }
        yield draw('moments', `Looked for is the smallest set of moments that shows every guest. Only times when somebody leaves are worth trying: ${words(moments)}.`, {})
        yield draw(['size', 'more'], 'Begin without any photo. Then every guest is missing, so at least one photo is needed.', { count: 0 }, [], range(0, n))
        for (let count = 1; count <= moments.length; count++) {
          const sets = []
          const pick = (set, from) => { if (set.length === count) { sets.push([...set]); return } for (let i = from; i < moments.length; i++) pick([...set, moments[i]], i + 1) }
          pick([], 0)
          const hit = sets.findIndex((s) => !missed(s).length), tried = hit < 0 ? sets.length : hit
          for (const s of sets.slice(0, Math.min(3, tried))) yield draw(['size', 'check'], `Sets of ${count}: ${count === 1 ? 'a photo' : 'photos'} at ${words(s)}. ${guestsAre(missed(s).length)} ${missed(s).length === 1 ? 'is' : 'are'} on none, so this is not enough.`, { count }, s, missed(s))
          if (hit >= 0) {
            yield draw(['check', 'found'], `${tried > 3 ? `The other sets of ${count} before this one fail as well. ` : ''}${count === 1 ? 'A photo' : 'Photos'} at ${words(sets[hit])} ${count === 1 ? 'shows' : 'show'} everybody. No smaller set did, so the answer is ${count}.`, { count }, sets[hit])
            return count
          }
          const best = sets.reduce((a, b) => (missed(b).length < missed(a).length ? b : a))
          yield draw(['size', 'more'], `All ${sets.length} sets of ${count} are tried. The best one still misses ${guestsAre(missed(best).length)}, so ${count === 1 ? 'one photo is' : `${count} photos are`} not enough.`, { count }, best, missed(best))
        }
        return 0
      },
      code: {
        python: `
def fewest_photos(guests):
    moments = sorted({leave for _, leave in guests})            #@ moments

    def pick(left, start, photos):
        if left == 0:
            return all(any(come <= t <= leave for t in photos)  #@ check
                       for come, leave in guests)               #@ check
        for i in range(start, len(moments)):
            photos.append(moments[i])
            if pick(left - 1, i + 1, photos):
                return True
            photos.pop()
        return False

    count = 0
    while not pick(count, 0, []):                               #@ size
        count += 1                                              #@ more
    return count                                                #@ found
`,
        js: `
function fewestPhotos(guests) {
  const moments = [...new Set(guests.map((guest) => guest[1]))];      //@ moments
  const showsAll = (photos) =>
    guests.every(([come, leave]) => photos.some((t) => come <= t && t <= leave));   //@ check
  const pick = (left, start, photos) => {
    if (left === 0) return showsAll(photos);                          //@ check
    for (let i = start; i < moments.length; i++) {
      photos.push(moments[i]);
      if (pick(left - 1, i + 1, photos)) return true;
      photos.pop();
    }
    return false;
  };
  let count = 0;
  while (!pick(count, 0, [])) count++;                                //@ size more
  return count;                                                       //@ found
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestPhotos(int[][] guests) {
    TreeSet<Integer> ends = new TreeSet<>();
    for (int[] guest : guests) ends.add(guest[1]);                    //@ moments
    List<Integer> moments = new ArrayList<>(ends);                    //@ moments
    int count = 0;
    while (!pick(guests, moments, count, 0, new ArrayList<>())) count++;   //@ size more
    return count;                                                     //@ found
  }

  static boolean pick(int[][] guests, List<Integer> moments, int left, int start,
                      List<Integer> photos) {
    if (left == 0) {
      for (int[] guest : guests) {                                    //@ check
        boolean seen = false;
        for (int t : photos) seen |= guest[0] <= t && t <= guest[1];  //@ check
        if (!seen) return false;                                      //@ check
      }
      return true;
    }
    for (int i = start; i < moments.size(); i++) {
      photos.add(moments.get(i));
      if (pick(guests, moments, left - 1, i + 1, photos)) return true;
      photos.remove(photos.size() - 1);
    }
    return false;
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

bool pick(const vector<vector<int>>& guests, const vector<int>& moments, int left,
          size_t start, vector<int>& photos) {
  if (left == 0) {
    for (const auto& guest : guests) {                                //@ check
      bool seen = false;
      for (int t : photos) seen = seen || (guest[0] <= t && t <= guest[1]);   //@ check
      if (!seen) return false;                                        //@ check
    }
    return true;
  }
  for (size_t i = start; i < moments.size(); i++) {
    photos.push_back(moments[i]);
    if (pick(guests, moments, left - 1, i + 1, photos)) return true;
    photos.pop_back();
  }
  return false;
}

int fewestPhotos(const vector<vector<int>>& guests) {
  set<int> ends;
  for (const auto& guest : guests) ends.insert(guest[1]);             //@ moments
  vector<int> moments(ends.begin(), ends.end()), photos;              //@ moments
  int count = 0;
  while (!pick(guests, moments, count, 0, photos)) count++;           //@ size more
  return count;                                                       //@ found
}
`,
      },
    },
    {
      id: 'who-leaves-first',
      name: 'Photograph whoever leaves first, again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each photo all guests who are left are looked at twice. If nobody meets anybody, there are n photos.',
      idea: [
        'The guest who leaves **first of all** needs a photo before that. Take it at the last possible moment, when this guest leaves: by then most of the others have come.',
        'Cross off everybody who is on this photo. For the guests who are left the question is the same as before, only smaller. Go on until nobody is left.',
      ],
      right: 'Take any best plan. It has a photo at some time t with the guest who leaves first, at time e, so t is not later than e. Everybody on it stays at least until e, since nobody leaves earlier. So the photo can be moved from t to e without losing anyone. Taking the photo at e is therefore never worse than any other choice, and the same holds again for the guests who are left.',
      use: 'To understand the idea. It also works when the guests cannot be sorted, for example because the list keeps changing.',
      views: { guests: PARTY },
      *steps({ guests }) {
        const n = guests.length, photos = [], done = []
        const draw = (at, say, tone = {}, extra = null) => ({ at, say, vars: { photos: photos.length }, guests: { bars: guests, tone: { gone: [...done], ...tone }, ...(photos.length || extra !== null ? { at: extra !== null ? { ...marks(photos), leaves: extra } : marks(photos) } : {}) } })
        yield draw('left', n ? 'Looked for are as few photos as possible. Nobody is on a photo yet, so all guests are left.' : 'There is no guest, so no photo is needed.')
        while (done.length < n) {
          const left = range(0, n).filter((i) => !done.includes(i)), first = left.reduce((a, b) => (guests[b][1] < guests[a][1] ? b : a)), t = guests[first][1]
          yield draw('first', `${left.length === 1 ? `Only the guest from ${stay(guests[first])} is left.` : `Of the ${guestsAre(left.length)}${done.length ? ' who are left' : ''}, the one from ${stay(guests[first])} leaves first.`} A photo with this guest has to be taken at ${t} at the latest.`, { now: [first] })
          const on = left.filter((i) => isIn(guests[i], t)), more = on.filter((i) => i !== first)
          photos.push(t)
          yield draw(['photo', 'cross'], `Take it at ${t}. ${more.length ? `${words(more.map((i) => stay(guests[i])))} ${more.length > 1 ? 'are' : 'is'} on it as well. Earlier it could not have been more: nobody who was there has left yet.` : 'Nobody else who is left has come yet, so this guest is alone on it.'}`, { good: on })
          done.push(...on)
        }
        yield draw('end', `Nobody is left. It took ${photosAre(photos.length)}.`)
        return photos.length
      },
      code: {
        python: `
def fewest_photos(guests):
    left = guests                                     #@ left
    photos = 0
    while left:
        t = min(leave for _, leave in left)           #@ first
        photos += 1                                   #@ photo
        left = [guest for guest in left if guest[0] > t]     #@ cross
    return photos                                     #@ end
`,
        js: `
function fewestPhotos(guests) {
  let left = guests, photos = 0;                      //@ left
  while (left.length) {
    let t = left[0][1];
    for (const [, leave] of left) {                   //@ first
      if (leave < t) t = leave;                       //@ first
    }
    photos++;                                         //@ photo
    left = left.filter(([come]) => come > t);         //@ cross
  }
  return photos;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestPhotos(int[][] guests) {
    List<int[]> left = new ArrayList<>(Arrays.asList(guests));   //@ left
    int photos = 0;
    while (!left.isEmpty()) {
      int first = Integer.MAX_VALUE;
      for (int[] guest : left) first = Math.min(first, guest[1]);   //@ first
      int t = first;
      photos++;                                       //@ photo
      left.removeIf(guest -> guest[0] <= t);          //@ cross
    }
    return photos;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestPhotos(const vector<vector<int>>& guests) {
  vector<vector<int>> left = guests;                  //@ left
  int photos = 0;
  while (!left.empty()) {
    int t = left[0][1];
    for (const auto& guest : left) t = min(t, guest[1]);   //@ first
    photos++;                                         //@ photo
    left.erase(remove_if(left.begin(), left.end(),    //@ cross
      [t](const vector<int>& guest) { return guest[0] <= t; }), left.end());
  }
  return photos;                                      //@ end
}
`,
      },
    },
    {
      id: 'sorted-by-leaving',
      name: 'Sort by leaving, take a photo only when needed',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. After that every guest is looked at once and compared with one number, the time of the last photo.',
      idea: [
        'Sort the guests by the time when they leave and go through them. Whoever has come by the time of the **last photo** is on it, because they leave later than that. Go on to the next one.',
        'If someone came only after the last photo, a new one is needed. Of all who still need one, this guest leaves first. So take it when this guest leaves.',
      ],
      right: [
        'A guest who comes up later in the list leaves no earlier than the last photo was taken. So only the coming has to be compared. Those who are on it are never looked at again.',
        'The guests for whom a photo was taken never meet each other: each of them came only after the photo at which the one before left. So every plan needs a photo of its own for each of them. There are just as many here, so no plan has fewer.',
      ],
      use: 'As a rule. It is the same walk as for accepting the most ranges that do not overlap, and the two numbers are equal except for ranges that only touch.',
      views: { guests: { ...PARTY, label: 'guests, sorted by leaving' } },
      *steps({ guests }) {
        const n = guests.length, order = [...guests].sort((a, b) => a[1] - b[1]), photos = [], done = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { photos: photos.length, last: photos.at(-1) ?? 'none' }, guests: { bars: order, tone: { kept: done.filter((i) => !Object.values(tone).flat().includes(i)), ...tone }, ...(photos.length ? { at: marks(photos) } : {}) } })
        yield draw('sort', n ? 'Looked for are as few photos as possible. Sort the guests: who leaves first stands on top. There is no photo yet, `last` will be the time of the latest one.' : 'There is no guest, so no photo is needed.')
        for (let i = 0; i < n; i++) {
          const [come, leave] = order[i], last = photos.at(-1)
          if (photos.length && come <= last) {
            done.push(i)
            yield draw('on', `${stay(order[i])}: came at ${come}, not after the photo at ${last}, and leaves no earlier. So this guest is on it.`, { good: [i] })
          } else {
            photos.push(leave); done.push(i)
            yield draw(['on', 'photo'], `${stay(order[i])}: ${last === undefined ? 'there is no photo yet' : `came at ${come}, after the photo at ${last}`}. Of all who need one this guest leaves first, so take a photo at ${leave}.`, { now: [i] })
          }
        }
        if (n) yield draw('end', `Everybody is on a photo. It took ${photosAre(photos.length)}.`)
        return photos.length
      },
      code: {
        python: `
def fewest_photos(guests):
    photos, last = 0, -1
    for come, leave in sorted(guests, key=lambda guest: guest[1]):   #@ sort
        if come > last:                             #@ on
            photos += 1                             #@ photo
            last = leave                            #@ photo
    return photos                                   #@ end
`,
        js: `
function fewestPhotos(guests) {
  const order = [...guests].sort((a, b) => a[1] - b[1]);   //@ sort
  let photos = 0, last = -1;
  for (const [come, leave] of order) {
    if (come > last) {                              //@ on
      photos++;                                     //@ photo
      last = leave;                                 //@ photo
    }
  }
  return photos;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestPhotos(int[][] guests) {
    int[][] order = guests.clone();
    Arrays.sort(order, (a, b) -> Integer.compare(a[1], b[1]));   //@ sort
    int photos = 0, last = -1;
    for (int[] guest : order) {
      if (guest[0] > last) {                        //@ on
        photos++;                                   //@ photo
        last = guest[1];                            //@ photo
      }
    }
    return photos;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestPhotos(vector<vector<int>> guests) {
  sort(guests.begin(), guests.end(), [](const vector<int>& a, const vector<int>& b) {
    return a[1] < b[1];                             //@ sort
  });
  int photos = 0, last = -1;
  for (const auto& guest : guests) {
    if (guest[0] > last) {                          //@ on
      photos++;                                     //@ photo
      last = guest[1];                              //@ photo
    }
  }
  return photos;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the moment with the most guests first',
      js: `
function fewestPhotos(guests) {
  let left = guests, photos = 0;
  while (left.length) {
    let best = 0, moment = 0;
    for (const [, t] of left) {
      const on = left.filter(([a, b]) => a <= t && t <= b).length;
      if (on > best) {
        best = on;
        moment = t;
      }
    }
    photos++;
    left = left.filter(([a, b]) => moment < a || b < moment);
  }
  return photos;
}
`,
    },
    {
      name: 'Sorts by coming and keeps the time of the first one',
      js: `
function fewestPhotos(guests) {
  let photos = 0, last = -1;
  for (const [come, leave] of [...guests].sort((a, b) => a[0] - b[0])) {
    if (come > last) {
      photos++;
      last = leave;
    }
  }
  return photos;
}
`,
    },
    {
      name: 'Counts someone who comes at that very moment as not there',
      js: `
function fewestPhotos(guests) {
  let photos = 0, last = -1;
  for (const [come, leave] of [...guests].sort((a, b) => a[1] - b[1])) {
    if (come >= last) {
      photos++;
      last = leave;
    }
  }
  return photos;
}
`,
    },
    {
      name: 'Counts one photo for each chain of overlapping stays',
      js: `
function fewestPhotos(guests) {
  let photos = 0, end = -1;
  for (const [come, leave] of [...guests].sort((a, b) => a[0] - b[0])) {
    if (come > end) photos++;
    end = Math.max(end, leave);
  }
  return photos;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the most crowded moment first', text: 'It sounds clever, but the crowd may come from two sides. In the first sample the photo at 4 shows four guests, and the one before and the ones after still need three more. The crowd would have been shown by the other photos anyway.', wrong: 'Takes the moment with the most guests first', shows: { guests: [[0, 2], [1, 4], [1, 5], [3, 7], [4, 8], [6, 9]] } },
    { title: 'Sorting by the time of coming', text: 'Then a guest who stays long comes first and sets the photo at the end of a long stay. Others have come and gone in the meantime. If you want to sort that way, move the photo earlier whenever someone leaves sooner.', wrong: 'Sorts by coming and keeps the time of the first one', shows: { guests: [[0, 9], [1, 3], [5, 8]] } },
    { title: 'One photo for a whole chain', text: 'If A meets B and B meets C, that does not mean that A and C meet. A chain of stays that overlap can need many photos.', wrong: 'Counts one photo for each chain of overlapping stays', shows: { guests: [[0, 3], [2, 6], [5, 8]] } },
    { title: 'Treating the ends as outside', text: 'Here the moments of coming and leaving belong to the stay. So a new photo is only needed for `come > last`, not for `come >= last`.', wrong: 'Counts someone who comes at that very moment as not there', shows: { guests: [[1, 4], [4, 6]] } },
  ],
  questions: [
    { q: 'Why is the latest possible moment the best one?', a: 'Until the first guest leaves, nobody leaves. So waiting loses nobody, and more guests may still come. After that moment it is too late for the first one.' },
    { q: 'How do I get the moments themselves?', a: 'Put `leave` into a list each time a photo is taken. These are times when somebody leaves. Other moments can be just as good, so there are usually several right lists.' },
    { q: 'What does it have to do with ranges that do not overlap?', a: 'Guests who never meet need a photo each. So the largest group of guests of whom no two meet is a lower limit. The walk finds just as many photos, so both numbers are the same.' },
    { q: 'What if each photo can show only a few people?', a: 'Then being there at the right moment is not enough, somebody may have to be left out. The simple rule does not settle that any more, and you have to plan who goes on which photo.' },
    { q: 'Does it work with fractions of an hour?', a: 'Yes. Nothing in it needs whole numbers, times are only compared with each other.' },
  ],
  related: ['most-ranges-without-overlap', 'how-many-rooms-are-needed', 'merge-overlapping-intervals', 'can-one-person-attend-everything'],
}
