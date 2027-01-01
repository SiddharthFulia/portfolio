const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lightOf = (lamps, reach) => lamps.map((_, i) => lamps.slice(Math.max(0, i - reach), i + reach + 1).reduce((a, b) => a + b, 0))
const count = (n) => (n === 1 ? '1 lamp' : `${n} lamps`)
const places = (a, b) => (a === b ? `place ${a}` : b === a + 1 ? `places ${a} and ${b}` : `places ${a} to ${b}`)

// one try: where lamps are missing, what is put up and how the light looks after it
function tryIt(light, reach, k, guess) {
  const n = light.length, now = [...light], added = Array(n).fill(0), events = []
  let left = k
  for (let i = 0; i < n; i++) {
    const have = now[i], missing = guess - have, gone = i - 2 * reach - 1, out = gone >= 0 && added[gone] > 0
    if (missing <= 0) continue
    if (missing > left) return { ok: false, events, i, have, missing, left, now, added, out, gone }
    const place = Math.min(i + reach, n - 1), a = Math.max(0, place - reach), b = Math.min(n - 1, place + reach)
    left -= missing
    added[i] = missing
    for (let j = a; j <= b; j++) now[j] += missing
    events.push({ i, have, missing, left, place, a, b, now: [...now], added: [...added], out, gone })
  }
  return { ok: true, events, left, now, added }
}

export default {
  rank: 8013,
  title: 'Raise the weakest place with k new lamps',
  known: ['binary search on the answer', 'difference array'],
  also: ['largest possible minimum after k range additions', 'raise the minimum with k ranges of fixed length', 'maximise the darkest point'],
  level: 'hard',
  sections: ['sliding-window', 'greedy'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'greedy', 'difference array', 'sliding window'],
  topics: ['searching', 'arrays'],
  about: 'Each lamp lights its place and some on both sides. Put up k more lamps so that the darkest place of the path gets as bright as possible.',

  task: [
    'The places of a footpath are numbered from 0, and at place `i` stand `lamps[i]` lamps. Each lamp lights its own place and `reach` places on both sides. A place is as bright as the number of lamps that light it.',
    'You may put up `k` more lamps, each at any place of the path, and several at the same place if you like. Return how bright the darkest place can be in the end.',
  ],
  call: {
    name: 'darkestPlace',
    takes: {
      lamps: { type: 'int[]', label: 'Lamps at each place', min: 0, max: 100000, least: 1, upTo: 100000, most: 7 },
      reach: { type: 'int', label: 'Places lit on each side', min: 0, max: 100000, most: 7 },
      k: { type: 'int', label: 'New lamps, k', min: 0, max: 1000000000, most: 9 },
    },
    gives: 'long',
  },
  examples: [
    { in: { lamps: [1, 0, 0, 1, 0, 0], reach: 1, k: 3 }, out: 2, why: 'New lamps on places 1, 4 and 5, counted from 0, give every place 2 or more. For a brightness of 3 everywhere it would take five new lamps.' },
    { in: { lamps: [0, 2, 0, 0], reach: 0, k: 4 }, out: 1, why: 'Each lamp lights only its own place. Three lamps bring the dark places to 1, and the fourth cannot light all of them once more.' },
    { in: { lamps: [1, 1, 1], reach: 2, k: 2 }, out: 5, why: 'Every lamp lights the whole path, so all five count at every place.' },
  ],
  limits: [
    { is: '1 to 100,000 places', so: 'Adding the light of each new lamp place by place can take billions of steps in a single try.' },
    { is: '0 to 100,000 lamps at each place, a reach of 0 to 100,000', so: 'A place can be lit by 10 billion lamps, which does not fit into 32 bits.' },
    { is: 'k from 0 to 1,000,000,000', so: 'There is no time to put up the lamps one at a time. Halving needs 30 tries for a billion.' },
  ],
  hints: [
    'Turn the question around: somebody wants a brightness of 7 everywhere. How many new lamps does that take? If you can answer this, you can search for the best brightness.',
    'Go along the path from the left. At the first place that is too dark something has to be done. Which position for the new lamp lights it and helps the places still to come the most?',
    'The light of a new lamp begins at one place and ends at another. It is enough to keep one number for the new light and to take it back where it ends.',
  ],
  asks: {
    views: { lamps: { type: 'row', label: 'lamps' }, light: { type: 'row', label: 'how many lamps light each place', index: false } },
    *steps({ lamps, reach, k }) {
      const light = lightOf(lamps, reach), none = lamps.map(() => '')
      yield { say: 'A path with six places, counted from 0. A lamp stands at place 0 and one at place 3.', vars: { reach, k }, lamps: { cells: lamps, tone: { now: [0, 3] } }, light: { cells: none } }
      yield { say: 'reach = 1: the lamp at place 3 lights its own place and one on each side.', vars: { reach, k }, lamps: { cells: lamps, tone: { now: [3] }, span: { light: [2, 4] } }, light: { cells: none.map((_, i) => (i >= 2 && i <= 4 ? 1 : '')), tone: { now: [2, 3, 4] } } }
      yield { say: 'Counted for all places: five have 1, and place 5 lies in the dark. So the darkest place has 0.', vars: { reach, k }, lamps: { cells: lamps, tone: {}, span: {} }, light: { cells: light, tone: { bad: [5] } } }
      yield { say: 'k = 3 new lamps may be put anywhere. All on place 5 would be a waste: the others stay at 1.', vars: { reach, k }, lamps: { cells: [1, 0, 0, 1, 0, 3], tone: { bad: [5] } }, light: { cells: [1, 1, 1, 1, 4, 3], tone: { bad: [0, 1, 2, 3] } } }
      yield { say: 'On places 1, 4 and 5 they give every place 2 or more. Brighter than 2 is not possible, so the answer is 2.', vars: { reach, k }, lamps: { cells: [1, 1, 0, 1, 1, 1], tone: { good: [1, 4, 5] } }, light: { cells: lightOf([1, 1, 0, 1, 1, 1], 1), tone: { good: [0, 1, 2, 3, 5] } } }
    },
  },
  hidden: [
    { name: 'A single place', in: { lamps: [0], reach: 0, k: 5 }, breaks: 'A search that ends at the brightest place there is. It has 0 now, and with five new lamps it has 5.', catches: ['Never goes above the brightest place'] },
    { name: 'No new lamps', in: { lamps: [2, 0, 1, 0, 3], reach: 1, k: 0 }, breaks: 'Looking at the lamps and not at the light. The second and the fourth place have no lamp, but each is lit by three or more.', catches: ['Takes the lamps of a place for its light'] },
    { name: 'Reach 0', in: { lamps: [3, 1, 2], reach: 0, k: 3 }, breaks: 'New light that goes on to the next place. With a reach of 0 it ends where it begins.', catches: ['The new light never goes out'] },
    { name: 'A reach longer than the path', in: { lamps: [1, 0, 2], reach: 7, k: 4 }, breaks: 'Reading a lamp seven places away. All lamps light all three places, so the answer is 3 + 4.' },
    { name: 'Dark for a long way', in: { lamps: [0, 0, 0, 0, 0, 0], reach: 1, k: 2 }, breaks: 'Putting the new lamp on the dark place itself. Two lamps do for six places, if each stands in the middle of its three.', catches: ['Puts the lamps on the dark place itself'] },
    { name: 'The light ends just in time', in: { lamps: [0, 0, 0, 0, 0], reach: 2, k: 1 }, breaks: 'Taking the new light back one place too early. One lamp in the middle reaches both ends.', catches: ['The new light ends one place too early'] },
    { name: 'The last lamp counts', in: { lamps: [4, 0, 0, 4], reach: 0, k: 4 }, breaks: 'Calling it impossible when no lamp is left over. Two for each dark place are exactly four.', catches: ['Wants to have a lamp left over'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ lamps: r.ints(n, 0, 100000), reach: 500, k: r.int(100000000, 1000000000) }), breaks: 'Putting up one lamp after the other, and looking for the darkest place again each time. There are hundreds of millions.', catches: ['lamp-by-lamp', 'light-every-place: python'] },
    { name: 'Largest size, two heights', size: 100000, make: 'worst', breaks: 'Adding new light place by place. In the second half every single place lacks one more lamp, and each lights thousands.', catches: ['lamp-by-lamp', 'light-every-place'] },
    { name: 'Largest size, no lamp yet', size: 100000, make: (r, n) => ({ lamps: Array(n).fill(0), reach: r.int(20, 60), k: 1000000000 }), want: ({ lamps, reach, k }) => Math.floor(k / Math.ceil(lamps.length / (2 * reach + 1))), breaks: 'An upper end for the search that comes from the lamps. There are none, and still every place can get hundreds of thousands.', catches: ['lamp-by-lamp'] },
    { name: 'Largest numbers everywhere', size: 100000, make: (r, n) => ({ lamps: Array(n).fill(100000), reach: 100000, k: 1000000000 }), want: ({ lamps, k }) => lamps.length * 100000 + k, breaks: 'Counting the light in 32 bits. Every place is lit by all lamps, 11 billion in the end.', catches: ['lamp-by-lamp'] },
  ],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { lamps: r.ints(n, 0, 100000), reach: r.int(1, 1000), k: r.int(100000000, 1000000000) }
    return { lamps: r.ints(n, 0, r.pick([1, 3, 6])), reach: r.int(0, 3), k: r.int(0, 9) }
  },
  // from the middle on each place is a little darker than the one before, so every one of them asks for a lamp
  worst(n) { const reach = Math.floor(n / 4); return { lamps: range(0, n).map((i) => (i <= 2 * reach ? 2 : 1)), reach, k: 1000000000 } },

  approaches: [
    {
      id: 'lamp-by-lamp',
      name: 'Put up one lamp at a time',
      time: 'O(n · (k + r))', space: 'O(n)',
      growth: false,
      cost: 'r is the reach. For each of the k lamps the whole path is searched for the darkest place. With a billion lamps and 100,000 places that is 100 trillion steps.',
      idea: [
        'Count the light of every place. Then find the darkest one, the first from the left if there are several. This one needs a lamp, or the darkest place stays as it is.',
        'Put the lamp as far to the right as it still lights that place. Everything further left is brighter already, so the light is of more use on the right. Repeat this `k` times.',
      ],
      right: 'The darkest brightness only rises when each of its places gets new light. Look at the first of them: some new lamp has to light it. The rightmost position that does so lights every other dark place that any other such position would light, because there is none further left. So this choice is never worse, and the same holds for the next lamp.',
      use: 'When only a few lamps are to be put up, or when you want to see after each lamp how far you have come.',
      views: { lamps: { type: 'row', label: 'lamps' }, light: { type: 'row', label: 'light: lamps that reach each place', index: false } },
      *steps({ lamps, reach, k }) {
        const n = lamps.length, now = lightOf(lamps, reach), all = [...lamps]
        yield { at: 'light', say: `Count for each place the lamps that are at most ${reach} away. That is its light.`, vars: { reach, k }, lamps: { cells: all }, light: { cells: now } }
        for (let lamp = 1; lamp <= k; lamp++) {
          const dark = now.indexOf(Math.min(...now)), had = now[dark], place = Math.min(dark + reach, n - 1), a = Math.max(0, place - reach), b = Math.min(n - 1, place + reach)
          all[place]++
          for (let i = a; i <= b; i++) now[i]++
          yield { at: ['dark', 'add'], say: `Lamp ${lamp}: ${n === 1 ? 'place 0 is' : `place ${dark} is the ${now.filter((x, i) => (i >= a && i <= b ? x - 1 : x) === had).length > 1 ? 'first of the darkest' : 'darkest'}`}, with ${had}. ${place === dark ? 'The lamp goes there' : `The lamp goes on place ${place}`} and lights ${places(a, b)}.`, vars: { lamp, dark }, lamps: { cells: all, tone: { now: [place] }, span: { light: [a, b] } }, light: { cells: now, tone: { bad: now.flatMap((x, i) => (x === Math.min(...now) && !(i >= a && i <= b) ? [i] : [])), now: range(a, b + 1) } } }
        }
        const low = Math.min(...now)
        yield { at: 'done', say: `${k ? 'No lamp is left' : 'There is no lamp to put up'}. The darkest place has ${low}.`, vars: { k }, lamps: { cells: all, tone: {}, span: {} }, light: { cells: now, tone: { good: now.flatMap((x, i) => (x === low ? [i] : [])) } } }
        return low
      },
      code: {
        python: `
def darkest_place(lamps, reach, k):
    n = len(lamps)
    light = [sum(lamps[max(0, i - reach):i + reach + 1]) for i in range(n)]   #@ light
    for _ in range(k):
        dark = light.index(min(light))             #@ dark
        place = min(dark + reach, n - 1)           #@ dark
        for i in range(max(0, place - reach), min(n, place + reach + 1)):
            light[i] += 1                          #@ add
    return min(light)                              #@ done
`,
        js: `
function darkestPlace(lamps, reach, k) {
  const n = lamps.length, light = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = Math.max(0, i - reach); j <= Math.min(n - 1, i + reach); j++) {
      light[i] += lamps[j];                                    //@ light
    }
  }
  const darkest = () => {
    let dark = 0;
    for (let i = 1; i < n; i++) if (light[i] < light[dark]) dark = i;
    return dark;
  };
  for (let lamp = 0; lamp < k; lamp++) {
    const place = Math.min(darkest() + reach, n - 1);          //@ dark
    for (let i = Math.max(0, place - reach); i <= Math.min(n - 1, place + reach); i++) {
      light[i]++;                                              //@ add
    }
  }
  return light[darkest()];                                     //@ done
}
`,
        java: `
class Solution {
  static long darkestPlace(int[] lamps, int reach, int k) {
    int n = lamps.length;
    long[] light = new long[n];
    for (int i = 0; i < n; i++) {
      for (int j = Math.max(0, i - reach); j <= Math.min(n - 1, i + reach); j++) {
        light[i] += lamps[j];                                  //@ light
      }
    }
    for (int lamp = 0; lamp < k; lamp++) {
      int place = Math.min(darkest(light) + reach, n - 1);     //@ dark
      for (int i = Math.max(0, place - reach); i <= Math.min(n - 1, place + reach); i++) {
        light[i]++;                                            //@ add
      }
    }
    return light[darkest(light)];                              //@ done
  }

  static int darkest(long[] light) {
    int dark = 0;
    for (int i = 1; i < light.length; i++) if (light[i] < light[dark]) dark = i;
    return dark;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long darkestPlace(const vector<int>& lamps, int reach, int k) {
  int n = lamps.size();
  vector<long long> light(n, 0);
  for (int i = 0; i < n; i++) {
    for (int j = max(0, i - reach); j <= min(n - 1, i + reach); j++) light[i] += lamps[j];   //@ light
  }
  for (int lamp = 0; lamp < k; lamp++) {
    int dark = min_element(light.begin(), light.end()) - light.begin();   //@ dark
    int place = min(dark + reach, n - 1);                      //@ dark
    for (int i = max(0, place - reach); i <= min(n - 1, place + reach); i++) {
      light[i]++;                                              //@ add
    }
  }
  return *min_element(light.begin(), light.end());             //@ done
}
`,
      },
    },
    {
      id: 'light-every-place',
      name: 'Guess the brightness and light place by place',
      time: 'O(n · r · log k)', space: 'O(n)',
      growth: false,
      cost: 'r is the reach. 30 guesses are enough for a billion lamps. But in one try each of 100,000 places may ask for lamps, and each of these lights up to 2r + 1 places.',
      idea: [
        'Guess how bright the darkest place shall be. Then it is clear how many lamps each place lacks, and the lamps can be put up in bundles instead of one by one.',
        'Go from the left. Where something is missing, put exactly that many lamps as far to the right as they still light this place, and add their light to all places they reach. Count the lamps.',
        'If they are enough, try a higher brightness, otherwise a lower one. `k` lamps raise the darkest place by `k` at most, so the guesses go from its light now up to `k` more.',
      ],
      right: 'When you come to a place, all earlier ones are bright enough. What it lacks must come from new lamps that light it. Any such lamp could be moved to the rightmost position without darkening a place still to come, so no plan does with fewer lamps. And who reaches a brightness with k lamps reaches every lower one too. So yes turns into no only once, and halving finds the place.',
      use: 'When the reach is small. Then the inner loop is short, and the code says what it does.',
      views: { target: { type: 'line', label: 'brightness of the darkest place' }, light: { type: 'row', label: 'light, with the new lamps' } },
      *steps({ lamps, reach, k }) {
        const n = lamps.length, light = lightOf(lamps, reach)
        let lo = Math.min(...light), hi = lo + k
        const scale = { from: lo, to: Math.max(hi, lo + 1) }
        const line = (more = {}) => ({ ...scale, points: [...new Set([lo, hi])], at: { lo, hi }, span: { open: [lo, hi] }, ...more })
        yield { at: ['light', 'begin'], say: `The darkest place has ${lo} now. ${k ? `${k === 1 ? 'One new lamp makes' : `${k} new lamps make`} it brighter by ${k} at most, so the answer lies between ${lo} and ${hi}.` : 'Without new lamps it stays like that.'}`, vars: { k, lo, hi }, target: line(), light: { cells: light, tone: { bad: light.flatMap((x, i) => (x === lo ? [i] : [])) } } }
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2), t = tryIt(light, reach, k, guess)
          yield { at: 'guess', say: `Can every place get ${guess}? Begin with the light as it is now and go from the left.`, vars: { guess, left: k }, target: line({ points: [...new Set([lo, guess, hi])], at: { guess }, tone: { now: [guess] } }), light: { cells: light, tone: { bad: light.flatMap((x, i) => (x < guess ? [i] : [])) }, span: {} } }
          for (const e of t.events) yield { at: ['missing', 'lit'], say: `Place ${e.i} has ${e.have}, ${e.missing} too few. Put ${count(e.missing)} on place ${e.place} and add ${e.missing} to ${places(e.a, e.b)}.`, vars: { guess, left: e.left }, light: { cells: e.now, at: { lamp: e.place }, tone: { now: range(e.a, e.b + 1), kept: range(0, e.a), bad: e.now.flatMap((x, i) => (i > e.b && x < guess ? [i] : [])) }, span: { [`+${e.missing}`]: [e.a, e.b] } } }
          if (t.ok) { lo = guess; yield { at: 'yes', say: `Every place has ${guess} or more, and ${t.left ? `${count(t.left)} ${t.left === 1 ? 'is' : 'are'} left over` : 'the lamps were just enough'}. So lo goes up to ${guess}.`, vars: { guess, left: t.left, lo, hi }, target: line({ tone: { good: [lo] } }), light: { cells: t.now, tone: { good: range(0, n) }, span: {}, at: {} } } } else { hi = guess - 1; yield { at: ['missing', 'short', 'no'], say: `Place ${t.i} has ${t.have}, ${t.missing} too few, but ${t.left ? `only ${count(t.left)} ${t.left === 1 ? 'is' : 'are'} left` : 'no lamp is left'}. ${guess} is too much, so hi comes down to ${hi}.`, vars: { guess, left: t.left, lo, hi }, target: line({ tone: { bad: [guess] }, points: [...new Set([lo, hi, guess])] }), light: { cells: t.now, tone: { bad: [t.i] }, span: {}, at: {} } } }
        }
        const end = tryIt(light, reach, k, lo)
        yield { at: 'done', say: `lo and hi have met. The darkest place can get a brightness of ${lo}.`, vars: { k, lo, hi }, target: line({ points: [lo], at: { lo }, tone: { good: [lo] }, span: {} }), light: { cells: end.now, tone: { good: end.now.flatMap((x, i) => (x === lo ? [i] : [])) }, span: {}, at: {} } }
        return lo
      },
      code: {
        python: `
def darkest_place(lamps, reach, k):
    n, sums = len(lamps), [0]
    for lamp in lamps:
        sums.append(sums[-1] + lamp)
    light = [sums[min(n, i + reach + 1)] - sums[max(0, i - reach)] for i in range(n)]   #@ light
    lo, hi = min(light), min(light) + k            #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                 #@ guess
        if is_enough(light, reach, k, guess):
            lo = guess                             #@ yes
        else:
            hi = guess - 1                         #@ no
    return lo                                      #@ done

def is_enough(light, reach, left, guess):
    n, now = len(light), light[:]
    for i in range(n):
        missing = guess - now[i]                   #@ missing
        if missing <= 0:
            continue
        if missing > left:
            return False                           #@ short
        left -= missing
        for j in range(i, min(n, i + 2 * reach + 1)):
            now[j] += missing                      #@ lit
    return True
`,
        js: `
function darkestPlace(lamps, reach, k) {
  const n = lamps.length, sums = [0], light = [];
  for (const lamp of lamps) sums.push(sums[sums.length - 1] + lamp);
  let lo = Infinity;
  for (let i = 0; i < n; i++) {
    light.push(sums[Math.min(n, i + reach + 1)] - sums[Math.max(0, i - reach)]);   //@ light
    lo = Math.min(lo, light[i]);                   //@ begin
  }
  let hi = lo + k;                                 //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);   //@ guess
    if (isEnough(light, reach, k, guess)) lo = guess;   //@ yes
    else hi = guess - 1;                           //@ no
  }
  return lo;                                       //@ done
}

function isEnough(light, reach, left, guess) {
  const n = light.length, now = light.slice();
  for (let i = 0; i < n; i++) {
    const missing = guess - now[i];                //@ missing
    if (missing <= 0) continue;
    if (missing > left) return false;              //@ short
    left -= missing;
    const stop = Math.min(n, i + 2 * reach + 1);
    for (let j = i; j < stop; j++) now[j] += missing;   //@ lit
  }
  return true;
}
`,
        java: `
class Solution {
  static long darkestPlace(int[] lamps, int reach, int k) {
    int n = lamps.length;
    long[] sums = new long[n + 1], light = new long[n];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + lamps[i];
    long lo = Long.MAX_VALUE;
    for (int i = 0; i < n; i++) {
      light[i] = sums[Math.min(n, i + reach + 1)] - sums[Math.max(0, i - reach)];   //@ light
      lo = Math.min(lo, light[i]);                   //@ begin
    }
    long hi = lo + k;                                //@ begin
    while (lo < hi) {
      long guess = (lo + hi + 1) / 2;                //@ guess
      if (isEnough(light, reach, k, guess)) lo = guess;   //@ yes
      else hi = guess - 1;                           //@ no
    }
    return lo;                                       //@ done
  }

  static boolean isEnough(long[] light, int reach, long left, long guess) {
    int n = light.length;
    long[] now = light.clone();
    for (int i = 0; i < n; i++) {
      long missing = guess - now[i];                 //@ missing
      if (missing <= 0) continue;
      if (missing > left) return false;              //@ short
      left -= missing;
      int stop = Math.min(n, i + 2 * reach + 1);
      for (int j = i; j < stop; j++) now[j] += missing;   //@ lit
    }
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool isEnough(const vector<long long>& light, int reach, long long left, long long guess) {
  int n = light.size();
  vector<long long> now = light;
  for (int i = 0; i < n; i++) {
    long long missing = guess - now[i];            //@ missing
    if (missing <= 0) continue;
    if (missing > left) return false;              //@ short
    left -= missing;
    int stop = min(n, i + 2 * reach + 1);
    for (int j = i; j < stop; j++) now[j] += missing;   //@ lit
  }
  return true;
}

long long darkestPlace(const vector<int>& lamps, int reach, int k) {
  int n = lamps.size();
  vector<long long> sums(n + 1, 0), light(n);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + lamps[i];
  for (int i = 0; i < n; i++) {
    light[i] = sums[min(n, i + reach + 1)] - sums[max(0, i - reach)];   //@ light
  }
  long long lo = *min_element(light.begin(), light.end()), hi = lo + k;   //@ begin
  while (lo < hi) {
    long long guess = (lo + hi + 1) / 2;           //@ guess
    if (isEnough(light, reach, k, guess)) lo = guess;   //@ yes
    else hi = guess - 1;                           //@ no
  }
  return lo;                                       //@ done
}
`,
      },
    },
    {
      id: 'carry-the-light',
      name: 'Guess the brightness and carry the light along',
      time: 'O(n · log k)', space: 'O(n)',
      cost: 'One try is a single walk along the path, whatever the reach is. With 30 tries for a billion lamps, 100,000 places take 3 million steps.',
      idea: [
        'The search for the brightness stays. Only the walk gets quicker: a place does not have to know which lamps light it, only how much new light there is right now.',
        'Keep this in one number, `carry`. Where lamps are put up, it grows by their count. Note the count in `added` at the place that asked for them.',
        'These lamps stand `reach` places further on and light `reach` places beyond that. So their light is gone `2 · reach + 1` places after the one that asked. There the noted count is taken off again.',
      ],
      right: 'New lamps for place i stand at i + reach, so from i on they light the places up to i + 2 · reach. That is how long their count stays in `carry`. At every place `carry` is therefore the sum of all new lamps that light it, just what adding place by place would give. What has to be put up, and where, is the same as before.',
      use: 'Whenever a stretch of equal length is added again and again while you walk from left to right. Flipping neighbours and booking seats work in the same way.',
      views: { target: { type: 'line', label: 'brightness of the darkest place' }, light: { type: 'row', label: 'light, with the new lamps' }, added: { type: 'row', label: 'added: new lamps each place asked for', index: false } },
      *steps({ lamps, reach, k }) {
        const n = lamps.length, light = lightOf(lamps, reach), none = Array(n).fill('')
        let lo = Math.min(...light), hi = lo + k, tries = 0
        const scale = { from: lo, to: Math.max(hi, lo + 1) }, note = (added, upTo) => added.map((x, i) => (i <= upTo ? x : ''))
        const line = (more = {}) => ({ ...scale, points: [...new Set([lo, hi])], at: { lo, hi }, span: { open: [lo, hi] }, ...more })
        yield { at: 'light', say: `Each place has the light of all lamps at most ${reach} away. Running totals of \`lamps\` give that with one subtraction per place.`, vars: { reach, k }, target: { ...scale, points: [], at: {}, span: {} }, light: { cells: light }, added: { cells: none } }
        yield { at: 'begin', say: k ? `The darkest place has ${lo}. With ${count(k)} it cannot get more than ${hi}.` : `The darkest place has ${lo}, and there is no lamp to change that.`, vars: { k, lo, hi }, target: line(), light: { cells: light, tone: { bad: light.flatMap((x, i) => (x === lo ? [i] : [])) } } }
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2), t = tryIt(light, reach, k, guess), detail = tries++ < 2
          const mid = { target: line({ points: [...new Set([lo, guess, hi])], at: { guess }, tone: { now: [guess] } }) }
          if (detail) {
            let carry = 0, last = -1
            yield { at: 'guess', say: `${tries === 1 ? 'Try' : 'Now try'} ${guess} for every place. ${light.filter((x) => x < guess).length === n ? 'All of them are' : `${light.filter((x) => x < guess).length} of ${n} are`} too dark now.`, vars: { guess, left: k, carry: 0 }, ...mid, light: { cells: light, tone: { bad: light.flatMap((x, i) => (x < guess ? [i] : [])) }, span: {} }, added: { cells: none, tone: {} } }
            for (const e of t.events) {
              const ended = range(Math.max(0, last - 2 * reach), Math.max(0, e.i - 2 * reach)).filter((j) => e.added[j] > 0), off = ended.reduce((s, j) => s + e.added[j], 0)
              carry += e.missing - off
              last = e.i
              yield { at: [...(off ? ['out'] : []), 'missing', 'put'], say: `Place ${e.i} has ${e.have}${off ? `, as the light noted at place ${ended.at(-1)} ends before it` : ''}. ${count(e.missing)} ${e.missing === 1 ? 'is' : 'are'} missing${e.place === e.i ? `, and place ${e.i} itself is as far right as possible` : `. The furthest place that still lights it is ${e.place}`}.`, vars: { guess, left: e.left, carry }, light: { cells: e.now, at: { lamp: e.place }, tone: { now: range(e.i, e.b + 1), kept: range(0, e.i) }, span: { [`+${e.missing}`]: [e.i, e.b] } }, added: { cells: note(e.added, e.i), tone: { now: [e.i], gone: range(0, Math.max(0, e.i - 2 * reach)) } } }
            }
          }
          if (t.ok) {
            lo = guess
            yield { at: [...(detail ? [] : ['guess']), 'yes'], say: `${detail ? '' : `Try ${guess}. `}${t.left ? `${k - t.left} of ${count(k)} ${k - t.left === 1 ? 'is' : 'are'} enough` : `All ${count(k)} are used, and it is enough`}. So ${guess} is possible, and lo goes up.`.replace('All 1 lamp are', 'The one lamp is'), vars: { guess, left: t.left, lo, hi }, target: line({ tone: { good: [lo] } }), light: { cells: t.now, tone: { good: range(0, n) }, span: {}, at: {} }, added: { cells: t.added, tone: {} } }
          } else {
            hi = guess - 1
            yield { at: [...(detail ? [] : ['guess']), ...(t.out ? ['out'] : []), 'missing', 'short', 'no'], say: `${detail ? '' : `Try ${guess}. `}Place ${t.i} has ${t.have} and lacks ${t.missing}, but ${t.left ? `only ${t.left}` : 'no lamp'} ${t.left > 1 ? 'are' : 'is'} left. So ${guess} is not possible, and hi comes down.`, vars: { guess, left: t.left, lo, hi }, target: line({ points: [...new Set([lo, hi, guess])], tone: { bad: [guess] } }), light: { cells: t.now, tone: { bad: [t.i], kept: range(0, t.i) }, span: {}, at: {} }, added: { cells: note(t.added, t.i - 1), tone: { bad: [t.i], gone: range(0, Math.max(0, t.i - 2 * reach)) } } }
          }
        }
        const end = tryIt(light, reach, k, lo)
        yield { at: 'done', say: `Only ${lo} is left between lo and hi. That is the best brightness for the darkest place.`, vars: { k, lo, hi }, target: line({ points: [lo], at: { lo }, tone: { good: [lo] }, span: {} }), light: { cells: end.now, tone: { good: end.now.flatMap((x, i) => (x === lo ? [i] : [])) }, span: {}, at: {} }, added: { cells: end.added, tone: {} } }
        return lo
      },
      code: {
        python: `
def darkest_place(lamps, reach, k):
    n, sums = len(lamps), [0]
    for lamp in lamps:
        sums.append(sums[-1] + lamp)
    light = [sums[min(n, i + reach + 1)] - sums[max(0, i - reach)] for i in range(n)]   #@ light
    lo, hi = min(light), min(light) + k            #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                 #@ guess
        if is_enough(light, reach, k, guess):
            lo = guess                             #@ yes
        else:
            hi = guess - 1                         #@ no
    return lo                                      #@ done

def is_enough(light, reach, left, guess):
    added, carry = [0] * len(light), 0
    for i, now in enumerate(light):
        if i > 2 * reach:
            carry -= added[i - 2 * reach - 1]      #@ out
        missing = guess - now - carry              #@ missing
        if missing <= 0:
            continue
        if missing > left:
            return False                           #@ short
        left -= missing                            #@ put
        added[i] = missing                         #@ put
        carry += missing                           #@ put
    return True
`,
        js: `
function darkestPlace(lamps, reach, k) {
  const n = lamps.length, sums = [0], light = [];
  for (const lamp of lamps) sums.push(sums[sums.length - 1] + lamp);
  let lo = Infinity;
  for (let i = 0; i < n; i++) {
    light.push(sums[Math.min(n, i + reach + 1)] - sums[Math.max(0, i - reach)]);   //@ light
    lo = Math.min(lo, light[i]);                   //@ begin
  }
  let hi = lo + k;                                 //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);   //@ guess
    if (isEnough(light, reach, k, guess)) lo = guess;   //@ yes
    else hi = guess - 1;                           //@ no
  }
  return lo;                                       //@ done
}

function isEnough(light, reach, left, guess) {
  const added = new Array(light.length).fill(0);
  let carry = 0;
  for (let i = 0; i < light.length; i++) {
    if (i > 2 * reach) carry -= added[i - 2 * reach - 1];   //@ out
    const missing = guess - light[i] - carry;      //@ missing
    if (missing <= 0) continue;
    if (missing > left) return false;              //@ short
    left -= missing;                               //@ put
    added[i] = missing;                            //@ put
    carry += missing;                              //@ put
  }
  return true;
}
`,
        java: `
class Solution {
  static long darkestPlace(int[] lamps, int reach, int k) {
    int n = lamps.length;
    long[] sums = new long[n + 1], light = new long[n];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + lamps[i];
    long lo = Long.MAX_VALUE;
    for (int i = 0; i < n; i++) {
      light[i] = sums[Math.min(n, i + reach + 1)] - sums[Math.max(0, i - reach)];   //@ light
      lo = Math.min(lo, light[i]);                   //@ begin
    }
    long hi = lo + k;                                //@ begin
    while (lo < hi) {
      long guess = (lo + hi + 1) / 2;                //@ guess
      if (isEnough(light, reach, k, guess)) lo = guess;   //@ yes
      else hi = guess - 1;                           //@ no
    }
    return lo;                                       //@ done
  }

  static boolean isEnough(long[] light, int reach, long left, long guess) {
    long[] added = new long[light.length];
    long carry = 0;
    for (int i = 0; i < light.length; i++) {
      if (i > 2 * reach) carry -= added[i - 2 * reach - 1];   //@ out
      long missing = guess - light[i] - carry;       //@ missing
      if (missing <= 0) continue;
      if (missing > left) return false;              //@ short
      left -= missing;                               //@ put
      added[i] = missing;                            //@ put
      carry += missing;                              //@ put
    }
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool isEnough(const vector<long long>& light, int reach, long long left, long long guess) {
  int n = light.size();
  vector<long long> added(n, 0);
  long long carry = 0;
  for (int i = 0; i < n; i++) {
    if (i > 2 * reach) carry -= added[i - 2 * reach - 1];   //@ out
    long long missing = guess - light[i] - carry;  //@ missing
    if (missing <= 0) continue;
    if (missing > left) return false;              //@ short
    left -= missing;                               //@ put
    added[i] = missing;                            //@ put
    carry += missing;                              //@ put
  }
  return true;
}

long long darkestPlace(const vector<int>& lamps, int reach, int k) {
  int n = lamps.size();
  vector<long long> sums(n + 1, 0), light(n);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + lamps[i];
  for (int i = 0; i < n; i++) {
    light[i] = sums[min(n, i + reach + 1)] - sums[max(0, i - reach)];   //@ light
  }
  long long lo = *min_element(light.begin(), light.end()), hi = lo + k;   //@ begin
  while (lo < hi) {
    long long guess = (lo + hi + 1) / 2;           //@ guess
    if (isEnough(light, reach, k, guess)) lo = guess;   //@ yes
    else hi = guess - 1;                           //@ no
  }
  return lo;                                       //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts the lamps on the dark place itself',
      js: `
function darkestPlace(lamps, reach, k) {
  const light = lamps.map((_, i) => lamps.slice(Math.max(0, i - reach), i + reach + 1).reduce((a, b) => a + b, 0));
  let lo = light.reduce((a, b) => Math.min(a, b)), hi = lo + k;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2), added = lamps.map(() => 0);
    let left = k, carry = 0;
    for (let i = 0; i < lamps.length; i++) {
      if (i > reach) carry -= added[i - reach - 1];
      const missing = guess - light[i] - carry;
      if (missing > 0) { left -= missing; added[i] = missing; carry += missing; }
    }
    if (left >= 0) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'The new light never goes out',
      js: `
function darkestPlace(lamps, reach, k) {
  const light = lamps.map((_, i) => lamps.slice(Math.max(0, i - reach), i + reach + 1).reduce((a, b) => a + b, 0));
  let lo = light.reduce((a, b) => Math.min(a, b)), hi = lo + k;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let left = k, carry = 0;
    for (const now of light) {
      const missing = guess - now - carry;
      if (missing > 0) { left -= missing; carry += missing; }
    }
    if (left >= 0) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Takes the lamps of a place for its light',
      js: `
function darkestPlace(lamps, reach, k) {
  let lo = lamps.reduce((a, b) => Math.min(a, b)), hi = lo + k;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2), added = lamps.map(() => 0);
    let left = k, carry = 0;
    for (let i = 0; i < lamps.length; i++) {
      if (i > 2 * reach) carry -= added[i - 2 * reach - 1];
      const missing = guess - lamps[i] - carry;
      if (missing > 0) { left -= missing; added[i] = missing; carry += missing; }
    }
    if (left >= 0) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'The new light ends one place too early',
      js: `
function darkestPlace(lamps, reach, k) {
  const light = lamps.map((_, i) => lamps.slice(Math.max(0, i - reach), i + reach + 1).reduce((a, b) => a + b, 0));
  let lo = light.reduce((a, b) => Math.min(a, b)), hi = lo + k;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2), added = lamps.map(() => 0);
    let left = k, carry = 0;
    for (let i = 0; i < lamps.length; i++) {
      if (i >= 2 * reach) carry -= added[i - 2 * reach];
      const missing = guess - light[i] - carry;
      if (missing > 0) { left -= missing; added[i] = missing; carry += missing; }
    }
    if (left >= 0) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Never goes above the brightest place',
      js: `
function darkestPlace(lamps, reach, k) {
  const light = lamps.map((_, i) => lamps.slice(Math.max(0, i - reach), i + reach + 1).reduce((a, b) => a + b, 0));
  let lo = light.reduce((a, b) => Math.min(a, b)), hi = light.reduce((a, b) => Math.max(a, b));
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2), added = lamps.map(() => 0);
    let left = k, carry = 0;
    for (let i = 0; i < lamps.length; i++) {
      if (i > 2 * reach) carry -= added[i - 2 * reach - 1];
      const missing = guess - light[i] - carry;
      if (missing > 0) { left -= missing; added[i] = missing; carry += missing; }
    }
    if (left >= 0) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Wants to have a lamp left over',
      js: `
function darkestPlace(lamps, reach, k) {
  const light = lamps.map((_, i) => lamps.slice(Math.max(0, i - reach), i + reach + 1).reduce((a, b) => a + b, 0));
  let lo = light.reduce((a, b) => Math.min(a, b)), hi = lo + k;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2), added = lamps.map(() => 0);
    let left = k, carry = 0;
    for (let i = 0; i < lamps.length; i++) {
      if (i > 2 * reach) carry -= added[i - 2 * reach - 1];
      const missing = guess - light[i] - carry;
      if (missing > 0) { left -= missing; added[i] = missing; carry += missing; }
    }
    if (left > 0) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the lamp on the dark place itself', text: 'Half of its light then falls on places further left, and those are bright enough already. Put it as far to the right as it still lights the dark place.', wrong: 'Puts the lamps on the dark place itself', shows: { lamps: [1, 0, 0, 1, 0, 0], reach: 1, k: 3 } },
    { title: 'Light that goes on for ever', text: 'A running count of new lamps has to shrink again. Each bundle lights 2 · reach + 1 places, counted from the one that asked for it. Without that the far end seems to be lit although nobody put a lamp there.', wrong: 'The new light never goes out', shows: { lamps: [3, 1, 2], reach: 0, k: 3 } },
    { title: 'An upper end that is too low', text: 'The darkest place can end up brighter than the brightest one is now. The safe upper end is the light of the darkest place plus k, since one lamp adds at most 1 to any place.', wrong: 'Never goes above the brightest place', shows: { lamps: [1, 1, 1], reach: 2, k: 2 } },
    { title: 'Mixing up lamps and light', text: 'A place without a lamp can be the brightest of all, if many stand around it. First work out the light from `lamps` and `reach`, then look for the minimum.', wrong: 'Takes the lamps of a place for its light', shows: { lamps: [2, 0, 1, 0, 3], reach: 1, k: 0 } },
    { title: 'Counting in 32 bits', text: '100,000 places with 100,000 lamps each and a long reach put 10 billion on one place. In Java and C++ the light, the guess and the running totals need `long` or `long long`. In JavaScript halve with `Math.floor`, not with a shift.' },
  ],
  questions: [
    { q: 'Why is halving allowed here?', a: 'Because the answers are in order. If k lamps are enough for a brightness of 7, the same lamps are enough for 6. So there is one border between possible and impossible, and each guess tells on which side of it you are.' },
    { q: 'Why add 1 before halving?', a: 'When lo and hi are neighbours, (lo + hi) / 2 rounded down is lo. A yes would then set lo to lo again, and the loop would never end. Rounded up, each answer shrinks the range.' },
    { q: 'What if the new lamp would stand behind the end of the path?', a: 'Then put it on the last place. It lights the dark place all the same, and no place to the right of it gets lost. In the count nothing changes, so the code need not treat it specially.' },
    { q: 'Could each new lamp have a reach of its own?', a: 'Then it is another question. With equal lamps only the position matters. With different ones you also have to choose which lamp goes where, and the first one from the left no longer has an obvious best choice.' },
    { q: 'How do I find out where the lamps stand?', a: 'Run the check once more for the answer. Every entry `added[i]` above 0 stands for that many lamps at place i + reach, or on the last place if the path ends before.' },
  ],
  related: ['largest-distance-between-k-places', 'fewest-flips-of-k-neighbours', 'split-a-list-so-the-largest-part-is-small', 'machines-that-make-k-pieces'],
}
