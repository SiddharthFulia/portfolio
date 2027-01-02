const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const rising = (spots) => [...spots].sort((a, b) => a - b)
// The places in the sorted list that are taken when everybody keeps the distance
const taken = (sorted, distance) => {
  const out = [0]
  sorted.forEach((x, i) => { if (x - sorted[out.at(-1)] >= distance && i) out.push(i) })
  return out
}
const some = (xs) => (xs.length > 5 ? `${xs.slice(0, 5).join(', ')} and more` : listed(xs))
// For the drawing: where spots are passed over because they are too close to the last person.
// Only as many as have room for their names side by side
const keptFree = (sorted, places, distance) => {
  const out = {}, end = sorted.at(-1), room = end - sorted[0]
  let last = -Infinity
  for (const i of places) if (sorted[i + 1] < sorted[i] + distance && sorted[i] - last >= 0.2 * room && end - sorted[i] >= 0.15 * room) { last = sorted[i]; out[`${last} + ${distance}`] = [last, Math.min(end, last + distance), 'pair'] }
  return out
}
const passed = (sorted, places) => range(0, sorted.length).filter((i) => !places.includes(i))
// The two neighbours of a choice that stand closest to each other
const closest = (sorted, places) => places.slice(1).map((i, n) => [sorted[places[n]], sorted[i]]).reduce((a, b) => (b[1] - b[0] < a[1] - a[0] ? b : a))

export default {
  rank: 238,
  title: 'Largest distance between k chosen places',
  known: ['p-dispersion problem'],
  also: ['aggressive cows', 'magnetic force between balls', 'maximize the minimum distance'],
  level: 'medium',
  tags: ['binary search', 'greedy', 'sorting', 'backtracking'],
  topics: ['searching', 'greedy-intervals'],
  about: 'Choose k of the given places on a line so that even the two closest ones are as far apart as possible.',

  task: [
    'Along a straight canal there are spots where you can fish. `spots` holds their distances from the lock in metres, in no particular order, and no two spots are the same.',
    'A club comes with `anglers` people, each of whom takes a spot of their own. So that the lines do not get tangled, the two people who stand closest to each other should still be as far apart as possible. Return this distance.',
  ],
  call: {
    name: 'widestGap',
    takes: {
      spots: { type: 'int[]', label: 'Spots, metres from the lock', min: 0, max: 1000000, least: 2, upTo: 100000, most: 8 },
      anglers: { type: 'int', label: 'Anglers', min: 2, max: 100000, most: 8 },
    },
    gives: 'int',
    valid({ spots, anglers }) {
      if (new Set(spots).size < spots.length) return 'Spots: no two of them may be the same.'
      if (anglers > spots.length) return `Anglers: there are only ${spots.length} spots.`
    },
  },
  examples: [
    { in: { spots: [11, 2, 18, 0, 13, 15], anglers: 4 }, out: 3, why: 'With the spots 0, 11, 15 and 18 the closest two are 3 metres apart, 15 and 18. No other choice of four does better.' },
    { in: { spots: [5, 9, 1], anglers: 2 }, out: 8, why: 'Two people take the two ends, 1 and 9.' },
    { in: { spots: [4, 8, 6, 2, 10], anglers: 5 }, out: 2, why: 'All five spots are needed, so there is nothing to choose.' },
  ],
  limits: [
    { is: '2 to 100,000 spots', so: 'For half of 40 spots there are already 137 billion choices. Going along the canal once for a given distance costs one step per spot.' },
    { is: '0 to 1,000,000 metres from the lock', so: 'The distance cannot be larger than the length of the canal divided by the number of gaps.' },
    { is: 'At least 2 anglers, at most one per spot', so: 'So there is always a closest pair, and everybody finds a spot.', met: ({ spots, anglers }) => anglers === 2 || anglers === spots.length },
  ],
  hints: [
    'Suppose somebody tells you: keep 5 metres apart. How do you find out whether there is room for everybody? Where does the first one stand?',
    'If there is room for everybody at 5 metres, there is also room at 4. What does that say about all the distances you could try?',
    'The distances answer the question “is there room for all?” with yes up to some value and with no from there on. This time you are looking for the last yes.',
  ],
  asks: {
    views: { canal: { type: 'line', label: 'the canal, in metres from the lock' }, spots: { type: 'row', label: 'spots, sorted' } },
    *steps({ spots }) {
      const sorted = rising(spots), all = { from: 0, to: 20, points: sorted }
      const draw = (say, places, tone, canal = {}) => ({ say, spots: { cells: sorted, tone: { [tone]: places } }, canal: { ...all, tone: { [tone]: places.map((i) => sorted[i]) }, ...canal } })
      yield draw('Six spots along a canal, from 0 to 18 metres. Four anglers want to share them.', [], 'now')
      yield draw('With 0, 2, 11 and 13 everybody has a spot, but two pairs stand only 2 metres apart.', [0, 1, 2, 3], 'bad')
      yield draw('Equal gaps would be 6 metres wide. That does not count: at 6 and at 12 there is no spot.', [0, 5], 'pair', { at: { a: 6, b: 12 } })
      yield draw('With 0, 11, 15 and 18 the gaps are 11, 4 and 3. The smallest one counts: 3 metres.', [0, 2, 4, 5], 'good', { span: { closest: [15, 18] } })
      yield draw('No choice leaves more than 3 between all of them. Return 3, not the spots.', [0, 2, 4, 5], 'good')
    },
  },
  hidden: [
    { name: 'Two spots', in: { spots: [7, 3], anglers: 2 }, breaks: 'Code that counts the gaps and takes them for the people.', catches: ['Goes through the spots in the order of the list', 'Counts the gaps and takes them for the people'] },
    { name: 'Everything taken, one tight gap', in: { spots: [20, 1, 9, 10], anglers: 4 }, breaks: 'Code that divides the length by the number of gaps.', catches: ['Divides the length by the number of gaps'] },
    { name: 'The first spot is far away', in: { spots: [50, 40, 44, 58], anglers: 3 }, breaks: 'Code that goes through the spots in the order of the list.', catches: ['Divides the length by the number of gaps', 'Goes through the spots in the order of the list', 'Counts the gaps and takes them for the people'] },
    { name: 'Two crowds with a gap between', in: { spots: [1, 2, 3, 30, 31, 32], anglers: 3 }, breaks: 'Code that divides the length by the number of gaps.', catches: ['Divides the length by the number of gaps'] },
    { name: 'Even spacing', in: { spots: [0, 3, 6, 9, 12, 15, 18], anglers: 4 }, breaks: 'Code that counts the gaps and takes them for the people.', catches: ['Counts the gaps and takes them for the people'] },
    { name: 'The even gap is just missed', in: { spots: [0, 4, 11, 15], anglers: 3 }, breaks: 'Code that divides the length by the number of gaps.', catches: ['Divides the length by the number of gaps'] },
    { name: 'Listed from far to near', in: { spots: [19, 14, 12, 7, 3], anglers: 3 }, breaks: 'Code that goes through the spots in the order of the list, or that counts the gaps and takes them for the people.', catches: ['Divides the length by the number of gaps', 'Goes through the spots in the order of the list', 'Counts the gaps and takes them for the people'] },
    { name: 'Both ends of the longest canal', in: { spots: [1000000, 0, 499999], anglers: 3 }, breaks: 'Code that goes through the spots in the order of the list, or that counts the gaps and takes them for the people.', catches: ['Divides the length by the number of gaps', 'Goes through the spots in the order of the list', 'Counts the gaps and takes them for the people'] },
    { name: 'Numbers with one, two and three digits', in: { spots: [100, 9, 10, 55, 200], anglers: 3 }, breaks: 'Code that skips the same number of spots each time.', catches: ['Divides the length by the number of gaps', 'Goes through the spots in the order of the list', 'Skips the same number of spots each time', 'Counts the gaps and takes them for the people'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try every choice of spots” runs out of time here.', catches: ['every-choice', 'Divides the length by the number of gaps', 'Goes through the spots in the order of the list', 'Skips the same number of spots each time'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every choice of spots” runs out of time here.', catches: ['every-choice', 'Divides the length by the number of gaps', 'Goes through the spots in the order of the list'] },
  ],
  random(r, n) {
    const size = n ?? r.int(2, 7), spots = new Set()
    while (spots.size < size) spots.add(r.int(0, n ? 1000000 : 25))
    return { spots: r.shuffle([...spots]), anglers: n ? Math.max(2, Math.floor(n / 5)) : r.int(2, size) }
  },
  // From far to near, so that they have to be sorted
  worst: (n) => ({ spots: range(0, n).map((i) => 10 * (n - i)), anglers: Math.max(2, Math.floor(n * 0.4)) }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Try every choice of spots',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'k is the number of anglers. Every way to choose k of the n spots is built up once. For 20 spots and 10 anglers these are 184,756 ways, for 40 and 20 about 137 billion.',
      idea: [
        'Sort the spots first. Then the closest pair of a choice is always a pair of neighbours in it, and nobody has to be compared with everybody.',
        'Choose the spots from left to right and carry along the smallest gap so far. When all anglers have a spot, compare this gap with the best one.',
      ],
      right: 'Every choice of k spots is made exactly once, in rising order. For each of them the smallest gap between neighbours is its closest pair, because everybody else is even further apart. The best over all choices is therefore the answer.',
      use: 'For up to about 20 spots, and to check the faster ways with small examples.',
      views: { canal: { type: 'line', label: 'the canal' }, spots: { type: 'row', label: 'spots, sorted' } },
      *steps({ spots, anglers }) {
        const sorted = rising(spots), n = sorted.length, line = { from: sorted[0], to: sorted[n - 1], points: sorted }
        let best = 0
        yield { at: 'sort', say: `Sort the spots: ${sorted.slice(0, 6).join(', ')}${n > 6 ? ' and so on' : ''}. Now try every way to choose ${anglers} of them.`, vars: { anglers, best }, canal: line, spots: { cells: sorted } }
        function* choose(places, start) {
          if (places.length === anglers) {
            const pair = closest(sorted, places), gap = pair[1] - pair[0], better = gap > best, old = best
            if (better) best = gap
            const tone = better ? 'good' : 'now'
            yield { at: 'full', say: `${listed(places.map((i) => sorted[i]))}: the closest two are ${pair[0]} and ${pair[1]}, ${gap} apart. ${better ? (old ? `That is more than ${old}, so the best is now ${best}.` : `This is the first choice, so the best is ${best}.`) : `The best stays ${best}.`}`, vars: { anglers, gap, best }, canal: { ...line, span: { closest: [...pair, 'pair'] }, tone: { [tone]: places.map((i) => sorted[i]) } }, spots: { cells: sorted, tone: { [tone]: places } } }
            return
          }
          for (let i = start; i <= n - (anglers - places.length); i++) yield* choose([...places, i], i + 1)
        }
        yield* choose([], 0)
        yield { at: 'done', say: `Every choice was tried. The answer is ${best}.`, vars: { best }, canal: line, spots: { cells: sorted } }
        return best
      },
      code: {
        python: `
def widest_gap(spots, anglers):
    spots = sorted(spots)                     #@ sort
    best = 0

    def choose(start, left, last, gap):
        nonlocal best
        if left == 0:
            best = max(best, gap)             #@ full
            return
        for i in range(start, len(spots) - left + 1):
            choose(i + 1, left - 1, spots[i], min(gap, spots[i] - last))

    choose(0, anglers, -10**9, 10**9)
    return best                               #@ done
`,
        js: `
function widestGap(spots, anglers) {
  const sorted = [...spots].sort((a, b) => a - b);   //@ sort
  let best = 0;

  function choose(start, left, last, gap) {
    if (left === 0) {
      best = Math.max(best, gap);             //@ full
      return;
    }
    for (let i = start; i <= sorted.length - left; i++) {
      choose(i + 1, left - 1, sorted[i], Math.min(gap, sorted[i] - last));
    }
  }

  choose(0, anglers, -Infinity, Infinity);
  return best;                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int best;

  static int widestGap(int[] spots, int anglers) {
    int[] sorted = spots.clone();
    Arrays.sort(sorted);                      //@ sort
    best = 0;
    choose(sorted, 0, anglers, -1000000000, 1000000000);
    return best;                              //@ done
  }

  static void choose(int[] sorted, int start, int left, int last, int gap) {
    if (left == 0) {
      best = Math.max(best, gap);             //@ full
      return;
    }
    for (int i = start; i <= sorted.length - left; i++) {
      choose(sorted, i + 1, left - 1, sorted[i], Math.min(gap, sorted[i] - last));
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void choose(const vector<int>& spots, int start, int left, int last, int gap, int& best) {
  if (left == 0) {
    best = max(best, gap);                    //@ full
    return;
  }
  for (int i = start; i <= (int)spots.size() - left; i++) {
    choose(spots, i + 1, left - 1, spots[i], min(gap, spots[i] - last), best);
  }
}

int widestGap(vector<int> spots, int anglers) {
  sort(spots.begin(), spots.end());           //@ sort
  int best = 0;
  choose(spots, 0, anglers, -1000000000, 1000000000, best);
  return best;                                //@ done
}
`,
      },
    },
    {
      id: 'lower-the-distance',
      name: 'Lower the distance until all find room',
      time: 'O(n log n + n · D / k)', space: 'O(n)', growth: false,
      cost: 'D is the length of the canal, k the number of anglers. The first distance tried is D / (k − 1), so there are at most that many rounds, with one step for each spot.',
      idea: [
        'Fix a distance and place the anglers from left to right: the first one at the first spot, each next one at the first spot that is far enough from the last person. Spots that are too close are passed over. Count how many find room.',
        'Begin with the largest distance that could be possible: the whole length divided by the number of gaps. As long as not all find room, take one metre less.',
      ],
      right: 'Whoever takes the first spot that is far enough leaves the most canal for those who come after. So if this way does not make room for all, no other way does. The distances are tried from above without a gap, and the first one that has room for all is the largest.',
      use: 'When there are many anglers on a short canal, because then few distances come into question.',
      views: { canal: { type: 'line', label: 'the canal, and where spots are too close' }, spots: { type: 'row', label: 'spots, sorted' } },
      *steps({ spots, anglers }) {
        const sorted = rising(spots), n = sorted.length, line = { from: sorted[0], to: sorted[n - 1], points: sorted }, length = sorted[n - 1] - sorted[0]
        let distance = Math.floor(length / (anglers - 1))
        yield { at: 'begin', say: `Look for the largest distance that works. ${length} metres and ${anglers === 2 ? 'a single gap' : `${anglers - 1} gaps`}: more than ${distance} is not possible for all of them, so begin with ${distance}.`, vars: { anglers, distance }, canal: line, spots: { cells: sorted } }
        for (;;) {
          const places = taken(sorted, distance), enough = places.length >= anglers, look = enough ? 'good' : 'now', out = passed(sorted, places)
          yield { at: enough ? 'done' : 'less', say: `Distance ${distance}: there is room at ${some(places.map((i) => sorted[i]))}, for ${places.length === 1 ? '1 person' : `${places.length} people`}. ${enough ? `That is enough, and every larger distance failed. The answer is ${distance}.` : `${anglers} have come, so take one metre less.`}`, vars: { anglers, distance, placed: places.length }, canal: { ...line, span: keptFree(sorted, places, distance), tone: { [look]: places.map((i) => sorted[i]), gone: out.map((i) => sorted[i]) } }, spots: { cells: sorted, tone: { [look]: places, gone: out } } }
          if (enough) return distance
          distance--
        }
      },
      code: {
        python: `
def widest_gap(spots, anglers):
    spots = sorted(spots)                     #@ begin
    distance = (spots[-1] - spots[0]) // (anglers - 1)   #@ begin
    while placed(spots, distance) < anglers:
        distance -= 1                         #@ less
    return distance                           #@ done

def placed(spots, distance):
    count, last = 1, spots[0]
    for spot in spots:
        if spot - last >= distance:
            count += 1
            last = spot
    return count
`,
        js: `
function widestGap(spots, anglers) {
  const sorted = [...spots].sort((a, b) => a - b);   //@ begin
  const length = sorted[sorted.length - 1] - sorted[0];   //@ begin
  let distance = Math.floor(length / (anglers - 1));   //@ begin
  while (placed(sorted, distance) < anglers) {
    distance--;                               //@ less
  }
  return distance;                            //@ done
}

function placed(sorted, distance) {
  let count = 1, last = sorted[0];
  for (const spot of sorted) {
    if (spot - last >= distance) {
      count++;
      last = spot;
    }
  }
  return count;
}
`,
        java: `
import java.util.*;

class Solution {
  static int widestGap(int[] spots, int anglers) {
    int[] sorted = spots.clone();
    Arrays.sort(sorted);                      //@ begin
    int length = sorted[sorted.length - 1] - sorted[0];   //@ begin
    int distance = length / (anglers - 1);    //@ begin
    while (placed(sorted, distance) < anglers) {
      distance--;                             //@ less
    }
    return distance;                          //@ done
  }

  static int placed(int[] sorted, int distance) {
    int count = 1, last = sorted[0];
    for (int spot : sorted) {
      if (spot - last >= distance) {
        count++;
        last = spot;
      }
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int placed(const vector<int>& spots, int distance) {
  int count = 1, last = spots[0];
  for (int spot : spots) {
    if (spot - last >= distance) {
      count++;
      last = spot;
    }
  }
  return count;
}

int widestGap(vector<int> spots, int anglers) {
  sort(spots.begin(), spots.end());           //@ begin
  int distance = (spots.back() - spots[0]) / (anglers - 1);   //@ begin
  while (placed(spots, distance) < anglers) {
    distance--;                               //@ less
  }
  return distance;                            //@ done
}
`,
      },
    },
    {
      id: 'halve-the-distances',
      name: 'Halve the range of distances',
      time: 'O(n log n + n log D)', space: 'O(n)',
      cost: 'D is the length of the canal. Sorting comes first. Then each try walks along all spots once and halves the range of distances. For a million metres that is at most 20 tries.',
      idea: [
        'Keep two distances: with `lo` all anglers find room, with `hi` they do not. One metre is always possible, because no two spots are the same. One more than the length divided by the number of gaps is never possible.',
        'Try the distance in the middle by placing everybody from left to right. If there is room for all, it becomes `lo`, otherwise `hi`. When the two are neighbours, `lo` is the answer.',
      ],
      right: 'Whoever keeps 5 metres apart also keeps 4, so a distance that works makes all smaller ones work, and one that fails makes all larger ones fail. One try therefore settles a whole side of the range. `lo` always works and `hi` never does. With nothing between them, `lo` is the largest distance that works.',
      use: 'Whenever something should be as large as possible while everybody still fits. It is the mirror image of looking for the smallest rate: here the last yes is wanted and not the first.',
      views: { range: { type: 'line', label: 'distances still possible' }, canal: { type: 'line', label: 'the canal, and where spots are too close' }, spots: { type: 'row', label: 'spots, sorted' } },
      *steps({ spots, anglers }) {
        const sorted = rising(spots), n = sorted.length, line = { from: sorted[0], to: sorted[n - 1], points: sorted }, length = sorted[n - 1] - sorted[0]
        let lo = 1, hi = Math.floor(length / (anglers - 1)) + 1
        const scale = { from: lo, to: hi }
        const draw = (at, say, vars, given, places = [], look = 'now', distance = 0) => {
          const out = distance ? passed(sorted, places) : []
          return { at, say, vars: { anglers, lo, hi, ...vars }, range: { ...scale, ...given }, canal: { ...line, span: distance ? keptFree(sorted, places, distance) : {}, tone: { [look]: places.map((i) => sorted[i]), gone: out.map((i) => sorted[i]) } }, spots: { cells: sorted, tone: { [look]: places, gone: out } } }
        }
        yield draw('begin', `Look for the largest distance that works. lo = 1 does, because no two spots are the same. hi = ${hi} fails: ${length} metres have no room for ${anglers === 2 ? 'a gap' : `${anglers - 1} gaps`} of ${hi}.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { good: [lo], bad: [hi] } })
        while (hi - lo > 1) {
          const distance = (lo + hi) >> 1, places = taken(sorted, distance), fits = places.length >= anglers, was = { lo, hi }
          if (fits) lo = distance; else hi = distance
          yield draw(fits ? 'fits' : 'tight', `Distance ${distance}: there is room at ${some(places.map((i) => sorted[i]))}. ${fits ? `All ${anglers} fit, and a smaller distance fits them too: lo moves up to ${lo}` : `Only ${places.length} fit, and a larger distance fits no more: hi moves down to ${hi}`}.`, { distance },
            { at: { distance }, points: [was.lo, distance, was.hi], span: { open: [was.lo, was.hi] }, tone: { good: fits ? [was.lo, distance] : [was.lo], bad: fits ? [was.hi] : [distance, was.hi] } }, places, fits ? 'good' : 'now', distance)
        }
        yield draw('done', `${lo} works and ${hi} fails, with nothing in between. The answer is ${lo}.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { good: [lo], bad: [hi] } }, taken(sorted, lo), 'good', lo)
        return lo
      },
      code: {
        python: `
def widest_gap(spots, anglers):
    spots = sorted(spots)
    length = spots[-1] - spots[0]
    lo, hi = 1, length // (anglers - 1) + 1   #@ begin
    while hi - lo > 1:
        distance = (lo + hi) // 2
        if placed(spots, distance) >= anglers:
            lo = distance                     #@ fits
        else:
            hi = distance                     #@ tight
    return lo                                 #@ done

def placed(spots, distance):
    count, last = 1, spots[0]
    for spot in spots:
        if spot - last >= distance:
            count += 1
            last = spot
    return count
`,
        js: `
function widestGap(spots, anglers) {
  const sorted = [...spots].sort((a, b) => a - b);
  const length = sorted[sorted.length - 1] - sorted[0];
  let lo = 1, hi = Math.floor(length / (anglers - 1)) + 1;   //@ begin
  while (hi - lo > 1) {
    const distance = (lo + hi) >> 1;
    if (placed(sorted, distance) >= anglers) lo = distance;   //@ fits
    else hi = distance;                       //@ tight
  }
  return lo;                                  //@ done
}

function placed(sorted, distance) {
  let count = 1, last = sorted[0];
  for (const spot of sorted) {
    if (spot - last >= distance) {
      count++;
      last = spot;
    }
  }
  return count;
}
`,
        java: `
import java.util.*;

class Solution {
  static int widestGap(int[] spots, int anglers) {
    int[] sorted = spots.clone();
    Arrays.sort(sorted);
    int length = sorted[sorted.length - 1] - sorted[0];
    int lo = 1, hi = length / (anglers - 1) + 1;   //@ begin
    while (hi - lo > 1) {
      int distance = (lo + hi) / 2;
      if (placed(sorted, distance) >= anglers) lo = distance;   //@ fits
      else hi = distance;                     //@ tight
    }
    return lo;                                //@ done
  }

  static int placed(int[] sorted, int distance) {
    int count = 1, last = sorted[0];
    for (int spot : sorted) {
      if (spot - last >= distance) {
        count++;
        last = spot;
      }
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int placed(const vector<int>& spots, int distance) {
  int count = 1, last = spots[0];
  for (int spot : spots) {
    if (spot - last >= distance) {
      count++;
      last = spot;
    }
  }
  return count;
}

int widestGap(vector<int> spots, int anglers) {
  sort(spots.begin(), spots.end());
  int length = spots.back() - spots[0];
  int lo = 1, hi = length / (anglers - 1) + 1;   //@ begin
  while (hi - lo > 1) {
    int distance = (lo + hi) / 2;
    if (placed(spots, distance) >= anglers) lo = distance;   //@ fits
    else hi = distance;                       //@ tight
  }
  return lo;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides the length by the number of gaps',
      js: `
function widestGap(spots, anglers) {
  let low = Infinity, high = 0;
  for (const spot of spots) { low = Math.min(low, spot); high = Math.max(high, spot); }
  return Math.floor((high - low) / (anglers - 1));
}
`,
    },
    {
      name: 'Goes through the spots in the order of the list',
      js: `
function widestGap(spots, anglers) {
  let lo = 1, hi = 1000001;
  while (hi - lo > 1) {
    const distance = (lo + hi) >> 1;
    let count = 1, last = spots[0];
    for (const spot of spots) if (spot - last >= distance) { count++; last = spot; }
    if (count >= anglers) lo = distance; else hi = distance;
  }
  return lo;
}
`,
    },
    {
      name: 'Skips the same number of spots each time',
      js: `
function widestGap(spots, anglers) {
  const sorted = [...spots].sort((a, b) => a - b), step = (sorted.length - 1) / (anglers - 1);
  let gap = Infinity;
  for (let i = 1; i < anglers; i++) gap = Math.min(gap, sorted[Math.round(i * step)] - sorted[Math.round((i - 1) * step)]);
  return gap;
}
`,
    },
    {
      name: 'Counts the gaps and takes them for the people',
      js: `
function widestGap(spots, anglers) {
  const sorted = [...spots].sort((a, b) => a - b);
  let lo = 1, hi = 1000001;
  while (hi - lo > 1) {
    const distance = (lo + hi) >> 1;
    let count = 0, last = sorted[0];
    for (const spot of sorted) if (spot - last >= distance) { count++; last = spot; }
    if (count >= anglers) lo = distance; else hi = distance;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking equal gaps for granted', text: 'The length divided by the number of gaps can never be beaten, but it is reached only if spots happen to lie there. Use it as the upper end of the search, not as the answer.', wrong: 'Divides the length by the number of gaps', shows: { spots: [0, 1, 10], anglers: 3 } },
    { title: 'Forgetting to sort', text: 'Walking along the canal only works in the order of the canal. In the order of the list the next spot may lie far behind you.', wrong: 'Goes through the spots in the order of the list', shows: { spots: [8, 0, 4], anglers: 2 } },
    { title: 'Spreading the people over the list', text: 'Every second spot of the list sounds fair, but the spots are not evenly spaced. Where many lie close together, people would stand close together as well.', wrong: 'Skips the same number of spots each time', shows: { spots: [0, 1, 2, 9, 20], anglers: 3 } },
    { title: 'Being one off when counting', text: 'Three gaps belong to four people. The one at the first spot has no gap behind them, so the count starts with 1.', wrong: 'Counts the gaps and takes them for the people', shows: { spots: [0, 5, 10], anglers: 2 } },
  ],
  questions: [
    { q: 'Why may the first angler take the first spot?', a: 'Take any choice that keeps the distance, and move its first person to the very first spot. The gap to the second one gets larger or stays as it is, and nobody else is touched. So nothing is lost.' },
    { q: 'How do I get the spots and not only the distance?', a: 'Place the people once more from left to right with the answer as the distance, and write down the first `anglers` spots. If there is room for more people, leave the rest out.' },
    { q: 'What if two spots may be the same?', a: 'Then even distance 1 can fail, for example with three people and the spots 4, 4 and 9. Start with `lo = 0`, which always works.' },
    { q: 'Why is it `>=` and not `>` in the placing?', a: 'Because a gap that is exactly as wide as the distance is allowed. With `>` the answer comes out one too small.' },
    { q: 'What if the canal were a ring?', a: 'Then the first spot is no longer special, and the gap back to the start counts as well. The halving stays, but the check has to be made for several first spots.' },
  ],
  related: ['slowest-rate-that-finishes-in-time', 'split-a-list-so-the-largest-part-is-small'],
}
