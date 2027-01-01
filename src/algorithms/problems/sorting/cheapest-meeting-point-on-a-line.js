const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const rising = (list) => [...list].sort((a, b) => a - b)
const costAt = (homes, meet) => homes.reduce((sum, x) => sum + Math.abs(x - meet), 0)
const roadOf = (homes) => { const all = rising(new Set(homes)); return { from: all[0], to: all.at(-1), points: all } }

export default {
  rank: 232,
  title: 'Cheapest meeting point on a line',
  known: ['median', 'one-dimensional Weber problem'],
  also: ['best meeting point', 'minimum moves to equal array elements', 'median minimises the sum of distances'],
  level: 'medium',
  sections: ['geometry'],
  tags: ['sorting', 'divide and conquer', 'maths'],
  topics: ['sorting'],
  about: 'Friends live along one road and want to meet. Find the place for which all their ways together are as short as possible.',

  task: [
    'Some friends live along one straight road. The list `homes` says at which kilometre each of them lives. Kilometres before the old town gate are negative. They want to meet somewhere on the road, and everybody walks there from home.',
    'Return the smallest number of kilometres that all of them together have to walk. The place itself is not asked for. Several friends can live at the same kilometre.',
  ],
  call: {
    name: 'shortestTotalWay',
    takes: { homes: { type: 'int[]', label: 'Homes, in kilometres', min: -1000000000, max: 1000000000, least: 1, upTo: 100000, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { homes: [18, 4, 30, 1, 6] }, out: 43, why: 'They meet at kilometre 6. The ways are 12, 2, 24, 5 and 0. At 12, close to the average of 11.8, it would be 49.' },
    { in: { homes: [10, 20, 40, 70] }, out: 80, why: 'Anywhere between 20 and 40 costs the same: at 20 it is 10 + 0 + 20 + 50, at 40 it is 30 + 20 + 0 + 30.' },
    { in: { homes: [25, 5, 5, 5] }, out: 20, why: 'Three live at the same place. Only the fourth has to walk.' },
  ],
  limits: [
    { is: '1 to 100,000 friends', so: 'Trying every home and adding up all ways each time takes 10 billion steps.' },
    { is: 'Homes from -1,000,000,000 to 1,000,000,000', so: 'All ways together can be 100,000,000,000,000 kilometres. The sum needs 64 bits.' },
  ],
  hints: [
    'Suppose they have agreed on a place and move it by one kilometre to the right. For whom does the way get longer, and for whom shorter?',
    'As long as more friends live to the right than to the left, moving right pays off. When does it stop paying off?',
    'Look at only two friends, the ones who live furthest out. How much do these two walk together if the place lies between them? And if it does not?',
  ],
  asks: {
    views: { homes: { type: 'row', label: 'homes', index: false }, ways: { type: 'row', label: 'way of each friend', index: false }, road: { type: 'line', label: 'the road' } },
    *steps({ homes }) {
      const at = (say, meet, tone, vars = {}) => ({ say, vars: meet === null ? {} : { meet, ...vars }, homes: { cells: homes }, ways: { cells: homes.map((x) => (meet === null ? null : Math.abs(x - meet))), tone: meet === null ? {} : { [tone]: range(0, 5) } }, road: { ...roadOf(homes), at: meet === null ? {} : { meet } } })
      yield at('Five friends live along one road, at the kilometres 1, 4, 6, 18 and 30.', null)
      yield at('If they meet at 12, close to the average of 11.8, they walk 6, 8, 18, 11 and 6 kilometres. Together that is 49.', 12, 'now', { total: 49 })
      yield at('Halfway between the two outermost homes is no better. At 15 it is 52.', 15, 'bad', { total: 52 })
      yield at('At 6 the ways are 12, 2, 24, 5 and 0. That makes 43, and no place on the road costs less.', 6, 'good', { total: 43 })
      yield at('One friend walks 24 kilometres and another none. That it is unfair does not count, only the sum.', 6, 'pair', { total: 43 })
      yield at('Asked for is this sum, 43.', 6, 'good', { answer: 43 })
    },
  },
  cases: [
    { name: 'One friend', in: { homes: [77] } },
    { name: 'Two friends', in: { homes: [90, 20] } },
    { name: 'All at the same place', in: { homes: [8, 8, 8, 8] } },
    { name: 'One lives far away', in: { homes: [1, 2, 3, 4, 1000] } },
    { name: 'On both sides of the gate', in: { homes: [-30, 12, -5, 0, 7, -5] } },
    { name: 'Already in order', in: { homes: [2, 9, 11, 20, 45, 80, 81] } },
    { name: 'One, two and three digits', in: { homes: [100, 9, 20, 3, 11] } },
    { name: 'Furthest apart', in: { homes: [1000000000, -1000000000, 1000000000, -1000000000, 999999999] } },
  ],
  large: [1000, 100000],
  random(r, n) { const most = n === undefined ? r.pick([5, 40, 300]) : 1000000000; return { homes: r.ints(n ?? r.int(1, 7), r.chance(0.6) && n === undefined ? 0 : -most, most) } },
  worst: (n) => ({ homes: Array.from({ length: n }, (_, i) => ((i * 7919) % 1000003) * 1900 - 950000000) }),

  approaches: [
    {
      id: 'try-every-home',
      name: 'Try every home as the meeting point',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n places are tried, and each one adds up n ways. For 100,000 friends that is 10 billion additions.',
      idea: [
        'There are endlessly many places on the road, but it is enough to try the homes. For each home add up the ways of all friends to it, and keep the smallest sum.',
      ],
      right: 'Move the meeting point along the road between two neighbouring homes. Each kilometre to the right costs one more for everybody who lives on the left, and saves one for everybody on the right. As long as no home is passed, these two groups stay the same. So the sum rises evenly, falls evenly or does not change, and its smallest value is reached at one of the two homes.',
      use: 'For a few hundred friends. The thought that only the given places have to be tried is worth remembering for other tasks.',
      views: { homes: { type: 'row', label: 'homes', index: false }, ways: { type: 'row', label: 'way of each friend', index: false }, road: { type: 'line', label: 'the road' } },
      *steps({ homes }) {
        let best = Infinity, place = null
        yield { at: 'begin', say: homes.length > 1 ? `Looked for: the place where all ways together are shortest. It is enough to try the homes, that makes ${homes.length} places.` : 'One friend only. There is one place to try.', vars: { best }, homes: { cells: homes }, ways: { cells: homes.map(() => null) }, road: roadOf(homes) }
        for (const [i, meet] of homes.entries()) {
          const ways = homes.map((x) => Math.abs(x - meet)), total = costAt(homes, meet), better = total < best
          const before = best
          if (better) { best = total; place = meet }
          yield { at: better ? ['add', 'keep'] : 'add', say: `Meeting at ${meet} costs ${ways.length > 1 ? `${ways.join(' + ')} = ${total}` : total}. ${before === Infinity ? 'That is the best so far.' : better ? `That is less than ${before}, so keep it.` : `${before} is ${total === before ? 'the same' : 'less'}.`}`, vars: { meet, total, best }, homes: { cells: homes, tone: { now: [i] } }, ways: { cells: ways, tone: { [better ? 'good' : 'gone']: range(0, ways.length) } }, road: { ...roadOf(homes), at: { meet }, tone: { now: [meet] } } }
        }
        yield { at: 'end', say: `All homes were tried. ${place} is the best place, and the answer is ${best}.`, vars: { best }, homes: { cells: homes }, ways: { cells: homes.map((x) => Math.abs(x - place)), tone: { good: range(0, homes.length) } }, road: { ...roadOf(homes), at: { meet: place }, tone: { good: [place] } } }
        return best
      },
      code: {
        python: `
def shortest_total_way(homes):
    best = float("inf")                          #@ begin
    for meet in homes:
        total = sum(abs(x - meet) for x in homes)   #@ add
        best = min(best, total)                  #@ keep
    return best                                  #@ end
`,
        js: `
function shortestTotalWay(homes) {
  let best = Infinity;                           //@ begin
  for (const meet of homes) {
    let total = 0;
    for (const x of homes) {
      total += x > meet ? x - meet : meet - x;   //@ add
    }
    if (total < best) best = total;              //@ keep
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static long shortestTotalWay(int[] homes) {
    long best = Long.MAX_VALUE;                  //@ begin
    for (int meet : homes) {
      long total = 0;
      for (int x : homes) {
        total += Math.abs((long) x - meet);      //@ add
      }
      best = Math.min(best, total);              //@ keep
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

long long shortestTotalWay(const vector<int>& homes) {
  long long best = LLONG_MAX;                    //@ begin
  for (long long meet : homes) {
    long long total = 0;
    for (long long x : homes) {
      total += x > meet ? x - meet : meet - x;   //@ add
    }
    if (total < best) best = total;              //@ keep
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'pairs-from-outside',
      name: 'Sort, then pair up from the outside',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort takes the most time. After it there are only n / 2 subtractions.',
      idea: [
        'Sort the homes and look at the two outermost friends. If the meeting point lies between them, their two ways together are exactly the stretch from one home to the other, no matter where it is. Outside of that stretch they walk more.',
        'The same is true for the next two, further inside, and so on. The home in the middle, the **median**, lies between the two of every pair. So there all pairs walk their least at the same time, and the answer is the sum of all stretches.',
      ],
      right: 'No meeting point can cost a pair less than the stretch between their homes. So the sum of the stretches is a floor that no place gets below. The middle home reaches it, because it is inside of every stretch. With an odd number of friends the one in the middle has no partner and walks 0.',
      use: 'Short and safe. It explains as well why the average is wrong: a friend who moves even further away changes the average, but not the best place.',
      views: { sorted: { type: 'row', label: 'homes, sorted', index: false }, road: { type: 'line', label: 'the road' } },
      *steps({ homes }) {
        const sorted = rising(homes), n = sorted.length
        let total = 0
        yield { at: 'sort', say: n > 1 ? 'Looked for: a place that is best for two friends at a time. Sort the homes and begin with the two who live furthest out.' : 'One home is sorted already.', vars: { total }, sorted: { cells: sorted }, road: roadOf(homes) }
        for (let i = 0; i < n >> 1; i++) {
          const a = sorted[i], b = sorted[n - 1 - i]
          total += b - a
          yield { at: 'pair', say: a === b ? `Two friends live at ${a}. If they meet there, both walk 0. Still ${total}.` : `${a} and ${b}: wherever they meet in between, these two walk ${b - a} together. That makes ${total}.`, vars: { a, b, total }, sorted: { cells: sorted, tone: { gone: [...range(0, i), ...range(n - i, n)], now: [i, n - 1 - i] } }, road: { ...roadOf(homes), span: { pair: [a, b] }, tone: { now: [a, b] } } }
        }
        const middle = sorted[n >> 1]
        yield { at: 'end', say: n === 1 ? 'Nobody has to walk. The answer is 0.' : `${n % 2 ? `The one at ${middle} is left over and lives` : `The home at ${middle} lies`} between the two of every pair. Meeting there costs exactly ${total}.`, vars: { total }, sorted: { cells: sorted, tone: { good: [n >> 1] } }, road: { ...roadOf(homes), at: { meet: middle }, tone: { good: [middle] } } }
        return total
      },
      code: {
        python: `
def shortest_total_way(homes):
    ordered = sorted(homes)                      #@ sort
    total, i, j = 0, 0, len(ordered) - 1
    while i < j:                                 #@ pair
        total += ordered[j] - ordered[i]         #@ pair
        i, j = i + 1, j - 1                      #@ pair
    return total                                 #@ end
`,
        js: `
function shortestTotalWay(homes) {
  const sorted = [...homes].sort((a, b) => a - b);   //@ sort
  let total = 0;
  for (let i = 0, j = sorted.length - 1; i < j; i++, j--) {   //@ pair
    total += sorted[j] - sorted[i];              //@ pair
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long shortestTotalWay(int[] homes) {
    int[] sorted = homes.clone();
    Arrays.sort(sorted);                         //@ sort
    long total = 0;
    for (int i = 0, j = sorted.length - 1; i < j; i++, j--) {   //@ pair
      total += (long) sorted[j] - sorted[i];     //@ pair
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long shortestTotalWay(vector<int> homes) {
  sort(homes.begin(), homes.end());              //@ sort
  long long total = 0;
  for (int i = 0, j = (int)homes.size() - 1; i < j; i++, j--) {   //@ pair
    total += (long long)homes[j] - homes[i];     //@ pair
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'find-the-middle',
      name: 'Find the middle home by splitting',
      time: 'O(n)', space: 'O(n)',
      cost: 'On average each split leaves a good deal less than the whole list, so all splits together take a few times n steps. A bad order makes it n². Homes that first rise and then fall are already enough for that.',
      idea: [
        'Only one home of the sorted order is needed, the one in the middle. So do not sort everything. Pick some home and split the others into those before it, those at the same place and those behind it.',
        'Counting the three groups tells in which of them the middle one is. Throw the other groups away and split again, until the middle one is the picked home itself. Then add up all ways to it.',
      ],
      right: 'The sorted order would be: first all before the picked home, then those at the same place, then all behind it. So the sizes of the groups say where place `k` falls, and in the group behind it is `k` less the two groups in front. The group gets smaller each time, because the picked home is never in the two outer ones. Meeting at the middle home is best, since as many friends live on its left as on its right, give or take one.',
      use: 'When the list is very long or only the middle is wanted. In C++ `nth_element` does it.',
      views: { homes: { type: 'row', label: 'homes', index: false }, list: { type: 'row', label: 'still possible, at the end the ways' }, groups: { type: 'map', label: 'before, same place, behind' } },
      *steps({ homes }) {
        let list = [...homes], k = homes.length >> 1, meet
        const text = (group) => (group.length ? group.join(', ') : 'none')
        yield { at: 'begin', say: `Looked for: the home in the middle, where as many live to the left as to the right. In sorted order it has place ${k}, ${k ? `so ${k === 1 ? 'one comes' : `${k} come`} before it` : 'the only one'}.`, vars: { k }, homes: { cells: homes }, list: { cells: list }, groups: { pairs: [] } }
        for (;;) {
          const pick = list[list.length >> 1], before = list.filter((x) => x < pick), behind = list.filter((x) => x > pick), same = list.length - before.length - behind.length
          const side = k < before.length ? 'before' : k < before.length + same ? 'same' : 'behind', seen = { k, pick }
          const draw = { homes: { cells: homes }, list: { cells: list, tone: { now: list.flatMap((x, i) => (x === pick ? [i] : [])), pair: side === 'same' ? [] : list.flatMap((x, i) => ((side === 'before' ? x < pick : x > pick) ? [i] : [])) } }, groups: { pairs: [['before', text(before)], ['same', text(Array(same).fill(pick))], ['behind', text(behind)]], tone: { [side === 'same' ? 'good' : 'pair']: [side] } } }
          yield { at: ['split', side], say: side === 'before' ? `Split around ${pick}. ${before.length} ${before.length === 1 ? 'is' : 'are'} before it, so place ${k} is among them.` : side === 'behind' ? `Split around ${pick}. ${before.length + same === 1 ? 'One home lies' : `${before.length + same} homes lie`} there or before it. Place ${k} is further on: place ${k - before.length - same} among those behind.` : `Split around ${pick}. ${before.length ? `${before.length} ${before.length === 1 ? 'is' : 'are'}` : 'None is'} before it, so place ${k} is ${pick} itself.`, vars: seen, ...draw }
          if (side === 'same') { meet = pick; break }
          if (side === 'before') list = before
          else { list = behind; k -= before.length + same }
        }
        const total = costAt(homes, meet), ways = homes.map((x) => Math.abs(x - meet))
        yield { at: 'add', say: `They meet at ${meet}. The ways are ${words(ways)}${ways.length > 1 ? `, together ${total}` : ''}.`, vars: { meet, total }, homes: { cells: homes, tone: { good: homes.flatMap((x, i) => (x === meet ? [i] : [])) } }, list: { cells: ways, tone: { good: range(0, ways.length) } }, groups: { pairs: [] } }
        return total
      },
      code: {
        python: `
def shortest_total_way(homes):
    rest, k = homes, len(homes) // 2             #@ begin
    while True:
        pick = rest[len(rest) // 2]              #@ split
        before = [x for x in rest if x < pick]   #@ split
        behind = [x for x in rest if x > pick]   #@ split
        same = len(rest) - len(before) - len(behind)
        if k < len(before):                      #@ before
            rest = before                        #@ before
        elif k < len(before) + same:             #@ same
            break                                #@ same
        else:
            k -= len(before) + same              #@ behind
            rest = behind                        #@ behind
    return sum(abs(x - pick) for x in homes)     #@ add
`,
        js: `
function shortestTotalWay(homes) {
  const meet = middleOf(homes);
  let total = 0;
  for (const x of homes) total += Math.abs(x - meet);   //@ add
  return total;                                  //@ add
}

function middleOf(homes) {
  let list = homes, k = homes.length >> 1;       //@ begin
  for (;;) {
    const pick = list[list.length >> 1];         //@ split
    const before = list.filter((x) => x < pick);   //@ split
    const behind = list.filter((x) => x > pick);   //@ split
    const same = list.length - before.length - behind.length;
    if (k < before.length) {                     //@ before
      list = before;                             //@ before
    } else if (k < before.length + same) {       //@ same
      return pick;                               //@ same
    } else {
      k -= before.length + same;                 //@ behind
      list = behind;                             //@ behind
    }
  }
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long shortestTotalWay(int[] homes) {
    int meet = middleOf(homes);
    long total = 0;
    for (int x : homes) total += Math.abs((long) x - meet);   //@ add
    return total;                                //@ add
  }

  static int middleOf(int[] homes) {
    int[] list = homes;                          //@ begin
    int k = homes.length / 2;                    //@ begin
    while (true) {
      int pick = list[list.length / 2];          //@ split
      int[] before = Arrays.stream(list).filter(x -> x < pick).toArray();   //@ split
      int[] behind = Arrays.stream(list).filter(x -> x > pick).toArray();   //@ split
      int same = list.length - before.length - behind.length;
      if (k < before.length) {                   //@ before
        list = before;                           //@ before
      } else if (k < before.length + same) {     //@ same
        return pick;                             //@ same
      } else {
        k -= before.length + same;               //@ behind
        list = behind;                           //@ behind
      }
    }
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

int middleOf(vector<int> list) {
  size_t k = list.size() / 2;                    //@ begin
  while (true) {
    int pick = list[list.size() / 2];            //@ split
    vector<int> before, behind;
    for (int x : list) {
      if (x < pick) before.push_back(x);         //@ split
      if (x > pick) behind.push_back(x);         //@ split
    }
    size_t same = list.size() - before.size() - behind.size();
    if (k < before.size()) {                     //@ before
      list = before;                             //@ before
    } else if (k < before.size() + same) {       //@ same
      return pick;                               //@ same
    } else {
      k -= before.size() + same;                 //@ behind
      list = behind;                             //@ behind
    }
  }
}

long long shortestTotalWay(const vector<int>& homes) {
  long long meet = middleOf(homes), total = 0;
  for (int x : homes) total += llabs(x - meet);  //@ add
  return total;                                  //@ add
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Meets at the average',
      js: `
function shortestTotalWay(homes) {
  let sum = 0;
  for (const x of homes) sum += x;
  const meet = Math.round(sum / homes.length);
  return homes.reduce((total, x) => total + Math.abs(x - meet), 0);
}
`,
    },
    {
      name: 'Takes the middle of the list without sorting it',
      js: `
function shortestTotalWay(homes) {
  const meet = homes[homes.length >> 1];
  return homes.reduce((total, x) => total + Math.abs(x - meet), 0);
}
`,
    },
    {
      name: 'Meets halfway between the two outermost homes',
      js: `
function shortestTotalWay(homes) {
  let low = Infinity, high = -Infinity;
  for (const x of homes) { low = Math.min(low, x); high = Math.max(high, x); }
  const meet = Math.floor((low + high) / 2);
  return homes.reduce((total, x) => total + Math.abs(x - meet), 0);
}
`,
    },
    {
      name: 'Adds up in a 32-bit number',
      js: `
function shortestTotalWay(homes) {
  const sorted = [...homes].sort((a, b) => a - b);
  let total = 0;
  for (let i = 0, j = sorted.length - 1; i < j; i++, j--) total = (total + sorted[j] - sorted[i]) | 0;
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Meeting at the average', text: 'The average makes the sum of the squared ways small, not the sum of the ways. One friend far out pulls it along: with homes at 1, 2 and 30 it is 11, and then two friends walk far for one.', wrong: 'Meets at the average', shows: { homes: [1, 2, 30] } },
    { title: 'Meeting halfway between the ends', text: 'That keeps the longest single way short, which is another question. Here it counts how many live on each side, not how far the outermost ones are apart.', wrong: 'Meets halfway between the two outermost homes', shows: { homes: [0, 0, 0, 10] } },
    { title: 'Taking the middle of an unsorted list', text: 'The middle one means the middle along the road. In a list without order, `homes[n / 2]` can be anybody, even the one who lives furthest out.', wrong: 'Takes the middle of the list without sorting it', shows: { homes: [3, 50, 4] } },
    { title: 'Letting the sum run over', text: 'Two friends at -1,000,000,000 and 1,000,000,000 and a second such pair walk 4 billion kilometres. In Java and C++ the sum has to be a 64-bit number. The difference of two homes is at most 2 billion and still fits into 32 bits.' },
  ],
  questions: [
    { q: 'What if the number of friends is even?', a: 'Then every place from the left one to the right one of the two in the middle is best, and all of them cost the same. Moving in between makes the way longer for one half and shorter for the other, by the same amount.' },
    { q: 'Why does it not matter how far away the last friend lives?', a: 'The best place depends only on how many live on each side. If the last one moves 100 kilometres further out, that way grows by 100, but the middle home stays the middle home. That is why the median is trusted when a few values are far off.' },
    { q: 'What is the same task with numbers instead of homes?', a: 'All numbers of a list shall become equal, and one step raises or lowers a single number by one. The fewest steps are reached by making all of them equal to the median.' },
    { q: 'What changes in a city, with streets in two directions?', a: 'If everybody walks along the streets, the way is the difference across plus the difference up. Both can be handled on their own: the median of all first coordinates and the median of all second ones.' },
    { q: 'And if some places count more than others?', a: 'Then take the weighted middle. Sort the homes and add up the weights from the left until half of the whole weight is reached. The home where that happens is the best place.' },
  ],
}
