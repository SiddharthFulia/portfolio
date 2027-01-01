const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const SCALE = { type: 'line', label: 'their widths on one scale' }

// One jar and one lid on the scale, with the gap between them
function scale(jars, lids, a, b, tone) {
  const all = [...jars, ...lids]
  return { from: Math.min(...all), to: Math.max(...all), points: [...new Set([a, b])], at: { jar: a, lid: b }, span: { gap: [Math.min(a, b), Math.max(a, b), tone] }, tone: { [tone]: [a, b] } }
}

export default {
  rank: 691,
  title: 'The closest two numbers from two lists',
  also: ['smallest difference between two arrays', 'minimum difference pair', 'closest pair from two sorted lists'],
  level: 'medium',
  tags: ['two pointers', 'sorting', 'binary search'],
  topics: ['arrays', 'sorting', 'searching'],
  about: 'One number from each of two lists: how near can the two be to each other? Find the smallest possible difference.',

  task: [
    'At a flea market stand a crate of jars and a crate of lids, all mixed up. `jars` and `lids` hold their widths in tenths of a millimetre, in any order.',
    'You may take one jar and one lid, and they should fit as well as possible. Return the smallest difference between the width of a jar and the width of a lid. It does not matter which of the two is wider. If a width is in both crates, the answer is 0.',
  ],
  call: {
    name: 'closestFit',
    takes: {
      jars: { type: 'int[]', label: 'Widths of the jars', min: 1, max: 1000000, least: 1, upTo: 100000, most: 6 },
      lids: { type: 'int[]', label: 'Widths of the lids', min: 1, max: 1000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int',
  },
  examples: [
    { in: { jars: [62, 20, 83, 45], lids: [54, 28, 97, 34, 66] }, out: 4, why: 'The jar with 62 and the lid with 66 are 4 apart. No other pair is closer, the next best ones are 8 apart: 20 and 28, 62 and 54.' },
    { in: { jars: [40, 75], lids: [58, 36, 90] }, out: 4, why: 'The jar with 40 and the lid with 36. Here the jar is the wider one, and that is just as good.' },
    { in: { jars: [31, 12, 7], lids: [50, 5, 12] }, out: 0, why: 'The width 12 is in both crates.' },
  ],
  limits: [
    { is: '1 to 100,000 jars and as many lids', so: 'That makes 10 billion pairs. Sorting both lists takes less than 4 million comparisons.' },
    { is: 'Widths from 1 to 1,000,000' },
  ],
  hints: [
    'Hold one jar. If the lids stood in order of their width, how many of them would you have to look at?',
    'Now put the jars in order too, and take the narrowest jar and the narrowest lid. One of the two is smaller. What happens to the difference if you change the larger one for the next in its row?',
    'The larger one can only get larger. So with this partner the smaller one has had its best chance, and only it moves on.',
  ],
  asks: {
    views: { jars: { type: 'row', label: 'jars' }, lids: { type: 'row', label: 'lids' }, scale: SCALE },
    *steps({ jars, lids }) {
      yield { say: 'Four jars and five lids, given by their widths. No width is in both rows.', jars: { cells: jars }, lids: { cells: lids } }
      yield { say: 'Take one of each. The jar with 45 and the lid with 54 are 9 apart.', jars: { cells: jars, tone: { pair: [3] } }, lids: { cells: lids, tone: { pair: [0] } }, scale: scale(jars, lids, 45, 54, 'pair') }
      yield { say: 'Which of them is wider does not count. 45 and 34 are 11 apart, and here the jar is the wider one.', jars: { cells: jars, tone: { pair: [3] } }, lids: { cells: lids, tone: { pair: [3] } }, scale: scale(jars, lids, 45, 34, 'pair') }
      yield { say: 'Two lids can be as close as they like, 28 and 34 are only 6 apart. It has to be one jar and one lid.', jars: { cells: jars }, lids: { cells: lids, tone: { bad: [1, 3] } }, scale: { from: 20, to: 97, points: [28, 34], tone: { bad: [28, 34] } } }
      yield { say: '62 and 66 are 4 apart, and nothing is closer. Return the 4, not the two widths.', jars: { cells: jars, tone: { good: [0] } }, lids: { cells: lids, tone: { good: [4] } }, scale: scale(jars, lids, 62, 66, 'good') }
    },
  },
  cases: [
    { name: 'One of each', in: { jars: [7], lids: [3] } },
    { name: 'The only jar is wider than all lids', in: { jars: [90], lids: [40, 71, 55] } },
    { name: 'All jars are narrower than all lids', in: { jars: [3, 9, 6], lids: [30, 21, 45] } },
    { name: 'The best pair comes last', in: { jars: [10, 30, 50, 71], lids: [20, 40, 60, 72] } },
    { name: 'The same width at different places', in: { jars: [5, 8, 80], lids: [90, 6, 80] } },
    { name: 'The best lid is a little narrower', in: { jars: [90, 52], lids: [70, 51, 120] } },
    { name: 'Equal widths within each crate', in: { jars: [6, 6, 6], lids: [9, 9] } },
    { name: 'One, two and three digits', in: { jars: [9, 100], lids: [10, 80] } },
    { name: 'Narrowest and widest', in: { jars: [1], lids: [1000000] } },
    { name: 'As far apart as they can be', in: { jars: [1000000], lids: [1] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n === undefined) return { jars: r.ints(r.int(1, 6), 1, r.pick([20, 90])), lids: r.ints(r.int(1, 6), 1, r.pick([20, 90])) }
    // Jars at the tens, lids near the fives, and one lid that is closer than all others
    const jars = r.list(n, () => 10 * r.int(1, 99999)), lids = r.list(n, () => 10 * r.int(1, 99999) + r.int(4, 6))
    lids[r.int(0, n - 1)] = r.pick(jars) + r.pick([-3, -2, 2, 3])
    return { jars, lids }
  },
  worst: (n) => ({ jars: range(0, n).map((i) => 9 * i + 1).reverse(), lids: range(0, n).map((i) => 9 * i + (i === n - 1 ? 3 : 5)) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Hold every lid against every jar',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'Each of the n jars is compared with each of the m lids. Only the smallest difference so far is stored.',
      idea: ['Take a jar and hold one lid after another against it. Note the difference whenever it is smaller than the best one so far. Then take the next jar.'],
      right: 'Every pair of one jar and one lid is looked at once, so the closest pair is among them. The difference is taken without its sign, so it does not matter which of the two is wider.',
      use: 'For small crates, or when only one of the two lists is long and the other has two or three entries.',
      views: { jars: { type: 'row', label: 'jars' }, lids: { type: 'row', label: 'lids' }, scale: SCALE },
      *steps({ jars, lids }) {
        let best = Infinity, pair = [0, 0]
        yield { at: 'begin', say: 'Compare every jar with every lid and keep the smallest difference.', vars: { best }, jars: { cells: jars }, lids: { cells: lids } }
        for (const [i, a] of jars.entries()) for (const [j, b] of lids.entries()) {
          const gap = Math.abs(a - b), better = gap < best
          if (better) { best = gap; pair = [i, j] }
          yield { at: better ? ['look', 'better'] : 'look', say: `Jar ${a}, lid ${b}: ${gap} apart. ${better ? 'That is the closest pair so far.' : `The best is still ${best}.`}`, vars: { gap, best }, jars: { cells: jars, tone: { [better ? 'good' : 'pair']: [i], gone: range(0, i) } }, lids: { cells: lids, tone: { [better ? 'good' : 'pair']: [j] } }, scale: scale(jars, lids, a, b, better ? 'good' : 'pair') }
        }
        yield { at: 'end', say: `All pairs have been compared. The smallest difference is ${best}.`, vars: { best }, jars: { cells: jars, tone: { good: [pair[0]] } }, lids: { cells: lids, tone: { good: [pair[1]] } }, scale: scale(jars, lids, jars[pair[0]], lids[pair[1]], 'good') }
        return best
      },
      code: {
        python: `
def closest_fit(jars, lids):
    best = float("inf")              #@ begin
    for jar in jars:
        for lid in lids:
            gap = abs(jar - lid)     #@ look
            if gap < best:
                best = gap           #@ better
    return best                      #@ end
`,
        js: `
function closestFit(jars, lids) {
  let best = Infinity;                         //@ begin
  for (const jar of jars) {
    for (const lid of lids) {
      const gap = jar > lid ? jar - lid : lid - jar;   //@ look
      if (gap < best) {
        best = gap;                            //@ better
      }
    }
  }
  return best;                                 //@ end
}
`,
        java: `
class Solution {
  static int closestFit(int[] jars, int[] lids) {
    int best = Integer.MAX_VALUE;              //@ begin
    for (int jar : jars) {
      for (int lid : lids) {
        int gap = Math.abs(jar - lid);         //@ look
        if (gap < best) {
          best = gap;                          //@ better
        }
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int closestFit(const vector<int>& jars, const vector<int>& lids) {
  int best = INT_MAX;                          //@ begin
  for (int jar : jars) {
    for (int lid : lids) {
      int gap = abs(jar - lid);                //@ look
      if (gap < best) {
        best = gap;                            //@ better
      }
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'between-two-lids',
      name: 'Sort the lids, find the place of each jar',
      time: 'O((n + m) log m)', space: 'O(m)',
      cost: 'Sorting m lids, and then one search by halving for each of the n jars. The sorted copy of the lids takes m places.',
      idea: [
        'Put only the lids in order. Then ask for each jar where it would stand among them.',
        'It lands between two lids: the last one that is narrower and the first one that is not. Only these two can be the closest, because all others lie behind one of them. So two comparisons are enough for each jar, and halving finds the place.',
      ],
      right: 'On the scale the lids to the right of the jar get further away with every step to the right, and so do those on the left to the left. So the nearest lid is always one of the two neighbours. Each jar gets its nearest lid, and the best of these is the best of all pairs.',
      use: 'When one list is much shorter than the other, or stays the same while single numbers come in one after another.',
      views: { jars: { type: 'row', label: 'jars' }, lids: { type: 'row', label: 'lids, sorted' }, scale: { type: 'line', label: 'the lids on a scale, and the jar' } },
      *steps({ jars, lids }) {
        const s = inOrder(lids), all = [...jars, ...lids], from = Math.min(...all), to = Math.max(...all), points = [...new Set(s)]
        let best = Infinity
        yield { at: 'sort', say: 'Sort the lids. Now every jar has a place among them, between two lids or at one of the ends.', vars: { best }, jars: { cells: jars }, lids: { cells: s }, scale: { from, to, points } }
        for (const [i, jar] of jars.entries()) {
          let place = 0
          while (place < s.length && s[place] < jar) place++
          const near = [place - 1, place].filter((k) => k >= 0 && k < s.length), gap = Math.min(...near.map((k) => Math.abs(s[k] - jar))), before = best, better = gap < best
          if (better) best = gap
          const draw = (at, say, vars, tone, dots) => ({ at, say, vars, jars: { cells: jars, tone: { gone: range(0, i), now: [i] } }, lids: { cells: s, at: { place }, tone }, scale: { from, to, points, at: { jar }, tone: dots } })
          yield draw('search', near.length === 2 ? `The jar with ${jar}: halving finds place ${place}. It lands between the lids ${s[place - 1]} and ${s[place]}.` : place ? `The jar with ${jar} is wider than all lids, so it lands behind the last one.` : `The jar with ${jar}: no lid is narrower, so it lands at place 0.`, { place, best: before }, { pair: near }, { pair: near.map((k) => s[k]) })
          const told = better ? `The best is now ${best}.` : `The best is still ${best}.`, hit = near.filter((k) => Math.abs(s[k] - jar) === gap), rest = near.filter((k) => !hit.includes(k))
          yield draw([...(place < s.length ? ['right'] : []), ...(place ? ['left'] : [])], `${near.length === 2 ? `The two lids are ${jar - s[place - 1]} and ${s[place] - jar} away.` : `Only the lid with ${s[near[0]]} is near, ${gap} away.`} ${told}`, { place, best }, { pair: rest, [better ? 'good' : 'pair']: better ? hit : near }, better ? { pair: rest.map((k) => s[k]), good: hit.map((k) => s[k]) } : { pair: near.map((k) => s[k]) })
        }
        yield { at: 'end', say: `Every jar has met the lids next to it. The smallest difference is ${best}.`, vars: { best }, jars: { cells: jars }, lids: { cells: s }, scale: { from, to, points } }
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def closest_fit(jars, lids):
    s = sorted(lids)                                #@ sort
    best = float("inf")
    for jar in jars:
        place = bisect_left(s, jar)                 #@ search
        if place < len(s):
            best = min(best, s[place] - jar)        #@ right
        if place > 0:
            best = min(best, jar - s[place - 1])    #@ left
    return best                                     #@ end
`,
        js: `
function closestFit(jars, lids) {
  const s = [...lids].sort((a, b) => a - b);        //@ sort
  let best = Infinity;
  for (const jar of jars) {
    let place = 0, end = s.length;
    while (place < end) {                           //@ search
      const mid = (place + end) >> 1;
      if (s[mid] < jar) place = mid + 1;
      else end = mid;
    }
    if (place < s.length) {
      best = Math.min(best, s[place] - jar);        //@ right
    }
    if (place > 0) {
      best = Math.min(best, jar - s[place - 1]);    //@ left
    }
  }
  return best;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int closestFit(int[] jars, int[] lids) {
    int[] s = lids.clone();
    Arrays.sort(s);                                 //@ sort
    int best = Integer.MAX_VALUE;
    for (int jar : jars) {
      int place = Arrays.binarySearch(s, jar);      //@ search
      if (place < 0) place = -place - 1;
      if (place < s.length) {
        best = Math.min(best, s[place] - jar);      //@ right
      }
      if (place > 0) {
        best = Math.min(best, jar - s[place - 1]);  //@ left
      }
    }
    return best;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int closestFit(const vector<int>& jars, const vector<int>& lids) {
  vector<int> s = lids;
  sort(s.begin(), s.end());                         //@ sort
  int best = INT_MAX;
  for (int jar : jars) {
    auto place = lower_bound(s.begin(), s.end(), jar);   //@ search
    if (place != s.end()) {
      best = min(best, *place - jar);               //@ right
    }
    if (place != s.begin()) {
      best = min(best, jar - *(place - 1));         //@ left
    }
  }
  return best;                                      //@ end
}
`,
      },
    },
    {
      id: 'smaller-one-moves',
      name: 'Sort both, the smaller one moves on',
      time: 'O(n log n + m log m)', space: 'O(n + m)',
      cost: 'Nearly all the time goes into sorting. The walk after it makes at most n + m steps, because each one leaves a jar or a lid behind.',
      idea: [
        'Sort both lists and begin with the narrowest jar and the narrowest lid. Note their difference.',
        'Now one of the two has to move on. If the larger one moved, it would only get larger and go further away. So it has to be the smaller one: it steps towards the other, or past it.',
        'Go on like this until one list is used up. The difference may grow on the way and shrink again later, so do not stop early. Only at 0 nothing better can come.',
      ],
      right: 'Say the jar is the smaller one. The lids after the current one are wider still, so they are further away from this jar. Each lid before it was left behind at a jar at least as wide as that lid and not wider than this jar. So a pair at least as close has been noted already. This jar can go, and no closer pair goes with it. For a lid it is the same.',
      use: 'The way to go for two long lists, and all the more when they come sorted. Then the walk alone is left, without any extra memory.',
      views: { jars: { type: 'row', label: 'jars, sorted' }, lids: { type: 'row', label: 'lids, sorted' }, scale: SCALE },
      *steps({ jars, lids }) {
        const a = inOrder(jars), b = inOrder(lids)
        let i = 0, j = 0, best = Infinity, top = null
        yield { at: 'sort', say: 'Sort both rows. Begin with the narrowest jar and the narrowest lid.', vars: { best }, jars: { cells: a, at: { i } }, lids: { cells: b, at: { j } } }
        while (i < a.length && j < b.length && best > 0) {
          const jar = a[i], lid = b[j], gap = Math.abs(jar - lid), better = gap < best, moves = jar < lid
          if (better) { best = gap; top = [i, j] }
          const tone = better ? 'good' : 'pair', old = (k, n, here) => ({ gone: range(0, here), ...(top[k] < here ? { good: [top[k]] } : {}), [tone]: [here] })
          const next = moves ? i + 1 < a.length : j + 1 < b.length
          const say = gap === 0 ? `Jar ${jar}, lid ${lid}: equal. Nothing can be closer than 0, so stop here.`
            : `Jar ${jar}, lid ${lid}: ${gap} apart${better ? ', the closest so far' : ''}. ${moves ? `The jar is smaller, wider lids only get further away. ${next ? 'Next jar.' : 'It was the last jar.'}` : `The lid is smaller, wider jars only get further away. ${next ? 'Next lid.' : 'It was the last lid.'}`}`
          yield { at: ['look', ...(better ? ['better'] : []), ...(gap ? [moves ? 'jar' : 'lid'] : [])], say, vars: { gap, best }, jars: { cells: a, at: { i }, tone: old(0, a.length, i) }, lids: { cells: b, at: { j }, tone: old(1, b.length, j) }, scale: scale(jars, lids, jar, lid, tone) }
          if (moves) i++
          else j++
        }
        yield { at: 'end', say: `${best ? 'One row is used up, and what is left in the other is further away. ' : ''}The smallest difference is ${best}.`, vars: { best }, jars: { cells: a, tone: { good: [top[0]] } }, lids: { cells: b, tone: { good: [top[1]] } }, scale: scale(jars, lids, a[top[0]], b[top[1]], 'good') }
        return best
      },
      code: {
        python: `
def closest_fit(jars, lids):
    a, b = sorted(jars), sorted(lids)                    #@ sort
    i = j = 0
    best = float("inf")
    while i < len(a) and j < len(b) and best > 0:
        gap = abs(a[i] - b[j])                           #@ look
        if gap < best:
            best = gap                                   #@ better
        if a[i] < b[j]:
            i += 1                                       #@ jar
        else:
            j += 1                                       #@ lid
    return best                                          #@ end
`,
        js: `
function closestFit(jars, lids) {
  const a = [...jars].sort((x, y) => x - y);             //@ sort
  const b = [...lids].sort((x, y) => x - y);             //@ sort
  let i = 0, j = 0, best = Infinity;
  while (i < a.length && j < b.length && best > 0) {
    const gap = Math.abs(a[i] - b[j]);                   //@ look
    if (gap < best) best = gap;                          //@ better
    if (a[i] < b[j]) i++;                                //@ jar
    else j++;                                            //@ lid
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int closestFit(int[] jars, int[] lids) {
    int[] a = jars.clone(), b = lids.clone();
    Arrays.sort(a);                                      //@ sort
    Arrays.sort(b);                                      //@ sort
    int i = 0, j = 0, best = Integer.MAX_VALUE;
    while (i < a.length && j < b.length && best > 0) {
      int gap = Math.abs(a[i] - b[j]);                   //@ look
      if (gap < best) best = gap;                        //@ better
      if (a[i] < b[j]) i++;                              //@ jar
      else j++;                                          //@ lid
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int closestFit(const vector<int>& jars, const vector<int>& lids) {
  vector<int> a = jars, b = lids;
  sort(a.begin(), a.end());                              //@ sort
  sort(b.begin(), b.end());                              //@ sort
  size_t i = 0, j = 0;
  int best = INT_MAX;
  while (i < a.size() && j < b.size() && best > 0) {
    int gap = abs(a[i] - b[j]);                          //@ look
    if (gap < best) best = gap;                          //@ better
    if (a[i] < b[j]) i++;                                //@ jar
    else j++;                                            //@ lid
  }
  return best;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Walks along both lists without sorting them',
      js: `
function closestFit(jars, lids) {
  let i = 0, j = 0, best = Infinity;
  while (i < jars.length && j < lids.length) {
    best = Math.min(best, Math.abs(jars[i] - lids[j]));
    if (jars[i] < lids[j]) i++; else j++;
  }
  return best;
}
`,
    },
    {
      name: 'Stops as soon as the difference grows',
      js: `
function closestFit(jars, lids) {
  const a = [...jars].sort((x, y) => x - y), b = [...lids].sort((x, y) => x - y);
  let i = 0, j = 0, best = Infinity;
  while (i < a.length && j < b.length) {
    const gap = Math.abs(a[i] - b[j]);
    if (gap > best) break;
    best = gap;
    if (a[i] < b[j]) i++; else j++;
  }
  return best;
}
`,
    },
    {
      name: 'Compares only the same places of the sorted lists',
      js: `
function closestFit(jars, lids) {
  const a = [...jars].sort((x, y) => x - y), b = [...lids].sort((x, y) => x - y);
  let best = Infinity;
  for (let i = 0; i < a.length && i < b.length; i++) best = Math.min(best, Math.abs(a[i] - b[i]));
  return best;
}
`,
    },
    {
      name: 'Tries only the first lid that is wide enough',
      js: `
function closestFit(jars, lids) {
  const s = [...lids].sort((x, y) => x - y);
  let best = Infinity;
  for (const jar of jars) {
    const lid = s.find((x) => x >= jar);
    best = Math.min(best, lid === undefined ? jar - s[s.length - 1] : lid - jar);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to sort', text: 'The step of the smaller one is right only if everything after it is larger. In a crate that is not in order the next number may be anything, and good pairs are passed by.', wrong: 'Walks along both lists without sorting them', shows: { jars: [9, 1], lids: [2, 30] } },
    { title: 'Stopping when it gets worse', text: 'The difference goes up and down on the way. In the first sample it is 8, then 17, 11, 9, 8 and only then 4. A step that makes it worse says nothing about the pairs still to come.', wrong: 'Stops as soon as the difference grows', shows: { jars: [1, 20], lids: [3, 21] } },
    { title: 'Pairing the first with the first', text: 'The third jar need not belong to the third lid. One crate may have many small ones, and then the two rows are shifted against each other.', wrong: 'Compares only the same places of the sorted lists', shows: { jars: [5, 40], lids: [1, 2, 41] } },
    { title: 'Looking to one side only', text: 'A search by halving returns the first lid that is not narrower than the jar. The one before it may be much closer, so both neighbours have to be compared.', wrong: 'Tries only the first lid that is wide enough', shows: { jars: [50], lids: [49, 70] } },
  ],
  questions: [
    { q: 'Why does the smaller one move and not the larger one?', a: 'Because only that can bring them closer. After a step the larger one is as large as before or larger, so the difference to the smaller one cannot shrink. The smaller one steps towards the other. It may jump past it, and then the roles are swapped.' },
    { q: 'How do I return the pair and not only the difference?', a: 'Note the two widths whenever the difference is better than before. If their old places in the crates are asked for, sort pairs of width and place.' },
    { q: 'Would a hash set be faster?', a: 'It answers only whether exactly this width is there, so it finds a difference of 0. For the nearest width you would have to ask for one more, one less, two more and so on. Order is what helps here.' },
    { q: 'What if both lists come sorted?', a: 'Then only the walk is left. It takes n + m steps and stores two places and the best difference, so it even works on two streams that are read once.' },
    { q: 'How does it go on with three or more lists?', a: 'Keep one number of each list and look at the distance from the smallest to the largest of them. Again only the smallest one can improve it, so it moves on. A heap finds the smallest one quickly.' },
  ],
  related: ['smallest-range-with-one-of-each-list', 'values-in-both-lists', 'three-numbers-closest-to-a-target', 'where-would-it-be-inserted'],
}
