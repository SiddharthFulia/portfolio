const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const treesOf = (n) => `${n} ${n === 1 ? 'tree' : 'trees'}`
const blooming = (n) => `${n} in blossom`
const placesOf = (trees) => range(0, trees.length).filter((i) => trees[i])
const nth = (i) => `${i + 1}${(i + 1) % 100 > 10 && (i + 1) % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][(i + 1) % 10] ?? 'th'}`

export default {
  rank: 4009,
  title: 'Shortest stretch that holds k ones',
  also: ['shortest substring with k ones', 'smallest window with k ones in a binary array', 'minimum length subarray with exactly k ones'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { 'sliding-window': 'shortest-window', 'two-pointers': 'ends-of-a-stretch' },
  tags: ['sliding window', 'counting', 'two pointers'],
  topics: ['arrays'],
  about: 'In a row of zeros and ones, find the length of the shortest run of neighbours that contains exactly k ones.',

  task: [
    'Along a road stands a row of cherry trees. The list `trees` has a 1 for each tree in blossom and a 0 for each tree that is still bare. A photographer wants a picture with exactly `k` trees in blossom.',
    'A picture shows a stretch of the row without gaps, so bare trees between the others are on it too. Return how many trees the shortest stretch has. If fewer than `k` trees are in blossom, return 0.',
  ],
  call: {
    name: 'shortestPicture',
    takes: {
      trees: { type: 'int[]', label: 'Trees, 1 in blossom, 0 bare', min: 0, max: 1, least: 1, upTo: 200000, most: 10 },
      k: { type: 'int', label: 'Trees in blossom k', min: 1, max: 200000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { trees: [0, 1, 0, 0, 1, 0, 1, 1, 0, 1], k: 3 }, out: 4, why: 'The stretch 1, 0, 1, 1 in the middle has three trees in blossom and one bare tree. Three in a row do not exist.' },
    { in: { trees: [1, 0, 0, 1, 0], k: 3 }, out: 0, why: 'Only two trees are in blossom.' },
    { in: { trees: [0, 0, 1, 0, 0], k: 1 }, out: 1, why: 'The one tree in blossom is enough, the bare ones beside it are not needed.' },
  ],
  limits: [
    { is: '1 to 200,000 trees', so: 'Walking on from every tree in blossom can take 10 billion steps.' },
    { is: 'k from 1 to 200,000', so: 'Also more than there are trees. Then the answer is 0.' },
  ],
  hints: [
    'Can the shortest stretch begin or end with a bare tree?',
    'So it begins with a tree in blossom and ends with one. If you know which one is the first, which one is the last?',
    'Write down only the places of the trees in blossom. Which two entries of this list belong together?',
  ],
  asks: {
    views: { trees: { type: 'row', label: 'trees, 1 is in blossom' } },
    *steps({ trees, k }) {
      const draw = (say, tone = {}, stretch) => ({ say, trees: { cells: trees, tone, span: stretch ? { picture: stretch } : {} } })
      yield draw(`Ten trees, five of them in blossom. The picture should show ${k}.`, { pair: placesOf(trees) })
      yield draw('Three of them from anywhere are not allowed. The picture has no gaps.', { bad: [1, 4, 9] })
      yield draw('This stretch has three trees in blossom, but it is six trees long.', { pair: [1, 4, 6], gone: [] }, [1, 6])
      yield draw('Here four trees are enough. One of them is bare, and that is fine.', { good: [4, 6, 7] }, [4, 7])
      yield draw('Three neighbours that are all in blossom do not exist. Return 4.', { good: [4, 6, 7] }, [4, 7])
    },
  },
  hidden: [
    { name: 'One tree in blossom', in: { trees: [1], k: 1 }, breaks: 'Taking the difference of two places for the number of trees. From a tree to itself the difference is 0, but the stretch has one tree.', catches: ['Forgets to count both ends'] },
    { name: 'Nothing in blossom', in: { trees: [0, 0, 0, 0, 0], k: 2 }, breaks: 'Returning a start value such as the length of the row. Without any blossom the answer is 0.', catches: ['Returns the whole row when there are too few'] },
    { name: 'One too few', in: { trees: [1, 1, 0, 1], k: 4 }, breaks: 'Reading behind the end of the list of places. Three trees are in blossom, four are wanted.', catches: ['Returns the whole row when there are too few'] },
    { name: 'Exactly enough', in: { trees: [0, 1, 1, 0, 1, 0], k: 3 }, breaks: 'A loop that waits for one more tree in blossom. There is one stretch, from the first of the three to the last.', catches: ['Looks one tree too far', 'Keeps bare trees at the left edge'] },
    { name: 'The last ones stand closest', in: { trees: [1, 0, 0, 1, 0, 1, 1], k: 2 }, breaks: 'Stopping at the first stretch with enough trees. It has four, the two at the end stand side by side.', catches: ['Takes the first k'] },
    { name: 'Bare trees in front', in: { trees: [0, 0, 0, 1, 1], k: 2 }, breaks: 'A window that only gives something back when it holds too many. The three bare trees would stay in the picture.', catches: ['Keeps bare trees at the left edge'] },
    { name: 'Never side by side', in: { trees: [1, 0, 1, 0, 1, 0, 1], k: 2 }, breaks: 'Looking for a run of trees in blossom. There is none of two, but 1, 0, 1 holds two.', catches: ['Looks for k side by side'] },
    { name: 'All in blossom', in: { trees: [1, 1, 1, 1, 1, 1], k: 6 }, breaks: 'A loop that never runs when k is the number of trees. The stretch is the whole row.', catches: ['Looks one tree too far', 'Forgets to count both ends'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Walking on from every tree in blossom until the k-th one comes. For the starts in the first half that is about 100,000 trees each.', catches: ['from-every-blossom', 'Takes the first k', 'Keeps bare trees at the left edge'] },
    { name: 'Largest size, one too few', size: 200000, make: (r, n, half = n >> 1) => ({ trees: Array.from({ length: n }, (_, i) => (i < half * 2 ? i % 2 : 0)), k: half + 1 }), want: () => 0, breaks: 'Walking to the end of the row from every start, each time for nothing. 100,000 are in blossom, 100,001 are wanted.', catches: ['from-every-blossom', 'Returns the whole row when there are too few'] },
    { name: 'Largest size, a wide gap', size: 200000, make: (r, n, q = n >> 2) => ({ trees: Array.from({ length: n }, (_, i) => (i < q || i >= n - q ? 1 : 0)), k: q + 1 }), want: ({ trees, k }) => trees.length - k + 2, breaks: 'Looking for trees side by side. The k-th one always stands on the other side of 100,000 bare trees.', catches: ['from-every-blossom', 'Looks for k side by side'] },
    { name: 'Largest size, k for every tree', size: 200000, make: (r, n) => ({ trees: Array(n).fill(1), k: n }), want: ({ k }) => k, breaks: 'Walking to the end of the row from every tree, and a window that gives trees back too early. All 200,000 are needed.', catches: ['from-every-blossom', 'Looks one tree too far'] },
  ],
  random: (r, n = r.int(1, 10)) => (n > 10 ? { trees: r.list(n, () => r.int(0, 1)), k: Math.max(1, n >> 2) } : { trees: r.list(n, () => (r.chance(0.55) ? 1 : 0)), k: r.int(1, 4) }),
  worst: (n) => ({ trees: Array.from({ length: n }, (_, i) => (i % 3 ? 1 : 0)), k: Math.max(1, n >> 2) }),

  approaches: [
    {
      id: 'from-every-blossom',
      name: 'Walk on from every tree in blossom',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There can be as many starts as trees, and each walk goes on until the k-th tree in blossom. With a large k that is a good part of the row each time.',
      idea: 'A shortest stretch begins with a tree in blossom, a bare one in front would only make it longer. So start at each of them, walk right and count until the `k`-th one comes.',
      right: 'For a given first tree the stretch has to reach the k-th tree in blossom, and it may end right there. So each start gets its shortest stretch. If a walk comes to the end of the row before, no stretch with k begins there.',
      use: 'To check the other two, or when `k` is small: then the walks are short.',
      views: { trees: { type: 'row', label: 'trees' } },
      *steps({ trees, k }) {
        const n = trees.length, places = placesOf(trees)
        let best = 0
        yield { at: 'begin', say: `${places.length ? `${blooming(places.length)}, and each of them is a start` : 'No tree is in blossom'}. Wanted: ${k}.`, vars: { k, best }, trees: { cells: trees, tone: { pair: places } } }
        for (let p = 0; p < places.length; p++) {
          const start = places[p], end = places[p + k - 1], found = end !== undefined, size = found ? end - start + 1 : 0, better = found && (best === 0 || size < best)
          if (better) best = size
          yield { at: ['walk', ...(found ? ['full'] : []), ...(better ? ['best'] : [])], say: found ? `From the ${nth(start)} tree the ${k === 1 ? 'first one in blossom is the start itself' : `${nth(k - 1)} one in blossom is the ${nth(end)}`}: a stretch of ${size}.${better ? ' The shortest so far.' : ''}` : `From the ${nth(start)} tree on, only ${places.length - p} ${places.length - p === 1 ? 'is' : 'are'} in blossom. Not enough.`, vars: { k, best }, trees: { cells: trees, span: { picture: [start, found ? end : n - 1] }, tone: { [found ? 'good' : 'bad']: places.slice(p, p + k), gone: range(0, start) } } }
        }
        yield { at: 'end', say: best ? `All starts are tried. The shortest stretch has ${treesOf(best)}.` : 'No start was enough, so return 0.', vars: { k, best }, trees: { cells: trees } }
        return best
      },
      code: {
        python: `
def shortest_picture(trees, k):
    n, best = len(trees), 0                          #@ begin
    for start in range(n):
        if trees[start] == 0:
            continue
        count = 0                                    #@ walk
        for end in range(start, n):                  #@ walk
            count += trees[end]                      #@ walk
            if count == k:                           #@ walk
                size = end - start + 1               #@ full
                if best == 0 or size < best:         #@ full
                    best = size                      #@ best
                break
    return best                                      #@ end
`,
        js: `
function shortestPicture(trees, k) {
  const n = trees.length;                            //@ begin
  let best = 0;                                      //@ begin
  for (let start = 0; start < n; start++) {
    if (trees[start] === 0) continue;
    let count = 0;                                   //@ walk
    for (let end = start; end < n; end++) {          //@ walk
      count += trees[end];                           //@ walk
      if (count === k) {                             //@ walk
        const size = end - start + 1;                //@ full
        if (best === 0 || size < best) best = size;  //@ full best
        break;
      }
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int shortestPicture(int[] trees, int k) {
    int n = trees.length, best = 0;                  //@ begin
    for (int start = 0; start < n; start++) {
      if (trees[start] == 0) continue;
      int count = 0;                                 //@ walk
      for (int end = start; end < n; end++) {        //@ walk
        count += trees[end];                         //@ walk
        if (count == k) {                            //@ walk
          int size = end - start + 1;                //@ full
          if (best == 0 || size < best) best = size; //@ full best
          break;
        }
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestPicture(const vector<int>& trees, int k) {
  int n = trees.size(), best = 0;                    //@ begin
  for (int start = 0; start < n; start++) {
    if (trees[start] == 0) continue;
    int count = 0;                                   //@ walk
    for (int end = start; end < n; end++) {          //@ walk
      count += trees[end];                           //@ walk
      if (count == k) {                              //@ walk
        int size = end - start + 1;                  //@ full
        if (best == 0 || size < best) best = size;   //@ full best
        break;
      }
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'grow-and-shrink',
      name: 'Grow on the right, shrink on the left',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each tree comes into the window once and leaves it once at most, so at most 400,000 steps for the longest row.',
      idea: [
        'Let a window grow to the right and count the trees in blossom inside. As soon as there are `k`, it is a picture.',
        'Then give back trees on the left as long as `k` of them stay: the bare ones cost nothing. When the first one in blossom goes, the window has one too few and has to grow again.',
      ],
      right: 'For each right end the loop goes on until the window holds fewer than k. So right before that it was as short as a stretch with this right end can be, and that length was noted. A tree that was given back is never needed again: a later right end has at least as many trees in blossom behind it.',
      use: 'The general tool. It works the same way when trees have sizes instead of 0 and 1 and a sum has to be reached.',
      views: { trees: { type: 'row', label: 'trees' } },
      *steps({ trees, k }) {
        const n = trees.length
        let left = 0, count = 0, best = 0
        yield { at: 'begin', say: 'The window is empty.', vars: { k, count, best }, trees: { cells: trees } }
        for (let right = 0; right < n; right++) {
          count += trees[right]
          const inside = () => range(left, right + 1).filter((i) => trees[i])
          yield { at: 'take', say: trees[right] ? `A tree in blossom comes in, now there ${count === 1 ? 'is 1' : `are ${count}`}.${count === k ? ' Enough for a picture.' : ''}` : `A bare tree comes in. Still ${count} in blossom.`, vars: { k, count, best }, trees: { cells: trees, span: { window: [left, right] }, tone: { [count === k ? 'good' : 'kept']: inside(), gone: range(0, left) } } }
          if (count < k) continue
          const from = left
          while (count === k) { const size = right - left + 1; if (best === 0 || size < best) best = size; count -= trees[left++] }
          const bare = left - 1 - from, last = right - left + 2
          yield { at: ['note', 'back'], say: `${bare ? `${bare === 1 ? 'The bare tree' : `The ${bare} bare trees`} on the left can go, ${treesOf(last)} ${last === 1 ? 'is' : 'are'} enough.` : `On the left no bare tree stands, so ${treesOf(last)}.`} Then give back one in blossom as well and go on.`, vars: { k, count, best }, trees: { cells: trees, span: left <= right ? { window: [left, right] } : {}, tone: { bad: [left - 1], kept: inside(), gone: range(0, left - 1) } } }
        }
        yield { at: 'end', say: best ? `The row is at its end. The shortest window had ${treesOf(best)}.` : `The row is at its end, and there were never ${k} inside. Return 0.`, vars: { best }, trees: { cells: trees } }
        return best
      },
      code: {
        python: `
def shortest_picture(trees, k):
    left = count = best = 0                          #@ begin
    for right, tree in enumerate(trees):
        count += tree                                #@ take
        while count == k:                            #@ take
            size = right - left + 1                  #@ note
            if best == 0 or size < best:             #@ note
                best = size
            count -= trees[left]                     #@ back
            left += 1                                #@ back
    return best                                      #@ end
`,
        js: `
function shortestPicture(trees, k) {
  let left = 0, count = 0, best = 0;                 //@ begin
  for (let right = 0; right < trees.length; right++) {
    count += trees[right];                           //@ take
    while (count === k) {                            //@ take
      const size = right - left + 1;                 //@ note
      if (best === 0 || size < best) best = size;    //@ note
      count -= trees[left];                          //@ back
      left++;                                        //@ back
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int shortestPicture(int[] trees, int k) {
    int left = 0, count = 0, best = 0;               //@ begin
    for (int right = 0; right < trees.length; right++) {
      count += trees[right];                         //@ take
      while (count == k) {                           //@ take
        int size = right - left + 1;                 //@ note
        if (best == 0 || size < best) best = size;   //@ note
        count -= trees[left];                        //@ back
        left++;                                      //@ back
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestPicture(const vector<int>& trees, int k) {
  int left = 0, count = 0, best = 0, n = trees.size();  //@ begin
  for (int right = 0; right < n; right++) {
    count += trees[right];                           //@ take
    while (count == k) {                             //@ take
      int size = right - left + 1;                   //@ note
      if (best == 0 || size < best) best = size;     //@ note
      count -= trees[left];                          //@ back
      left++;                                        //@ back
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'places-only',
      name: 'Look only at the places of the ones',
      time: 'O(n)', space: 'O(n)',
      cost: 'One pass writes down the places. Then there is one subtraction for each group of k neighbours in that list.',
      idea: [
        'The shortest stretch begins with a tree in blossom and ends with one. The bare trees only say how far apart these two stand, and their places tell you that as well.',
        'So write down the places of all trees in blossom, in order. Entry `i` and the one `k − 1` further on are the two ends of a picture, and from one to the other it is their difference plus 1.',
      ],
      right: 'Between entry i and entry i + k − 1 of the list stand exactly the k − 2 entries in between, so the stretch holds exactly k trees in blossom. Every stretch that begins and ends in blossom and holds k of them is one of these pairs. If a stretch has a bare tree at an edge, a shorter one lies inside it.',
      use: 'The way to keep when only a few places count, and when you are asked for many values of `k`: the list stays the same.',
      views: { trees: { type: 'row', label: 'trees' }, places: { type: 'row', label: 'places of the trees in blossom, from 0', index: false } },
      *steps({ trees, k }) {
        const places = placesOf(trees)
        yield { at: 'list', say: places.length ? `Write down where the trees in blossom stand, counted from 0: ${places.length > 8 ? `${places.slice(0, 8).join(', ')}, …` : places.join(', ')}.` : 'No tree is in blossom, so the list is empty.', vars: { k }, trees: { cells: trees, tone: { pair: places } }, places: { cells: places, tone: { pair: range(0, places.length) } } }
        if (places.length < k) { yield { at: 'few', say: `The list has ${places.length} ${places.length === 1 ? 'entry' : 'entries'}, and ${k} are needed. Return 0.`, vars: { k }, trees: { cells: trees }, places: { cells: places, tone: { bad: range(0, places.length) } } }; return 0 }
        let best = trees.length
        for (let i = 0; i + k <= places.length; i++) {
          const a = places[i], b = places[i + k - 1], size = b - a + 1, better = size < best
          best = Math.min(best, size)
          yield { at: 'pair', say: `${k === 1 ? 'One entry' : `${k} entries`} side by side: from ${a} to ${b} it is ${b} − ${a} + 1 = ${size}.${better ? ' The shortest so far.' : ''}`, vars: { k, best }, trees: { cells: trees, span: { picture: [a, b] }, tone: { [better ? 'good' : 'kept']: places.slice(i, i + k) } }, places: { cells: places, span: { window: [i, i + k - 1] }, tone: { now: [...new Set([i, i + k - 1])], kept: range(i + 1, i + k - 1) } } }
        }
        yield { at: 'end', say: `All groups are seen. The shortest stretch has ${treesOf(best)}.`, vars: { k, best }, trees: { cells: trees }, places: { cells: places } }
        return best
      },
      code: {
        python: `
def shortest_picture(trees, k):
    places = [i for i, tree in enumerate(trees) if tree == 1]   #@ list
    if len(places) < k:                              #@ list
        return 0                                     #@ few
    best = len(trees)                                #@ list
    for i in range(len(places) - k + 1):
        best = min(best, places[i + k - 1] - places[i] + 1)     #@ pair
    return best                                      #@ end
`,
        js: `
function shortestPicture(trees, k) {
  const places = [];                                 //@ list
  trees.forEach((tree, i) => { if (tree === 1) places.push(i); });  //@ list
  if (places.length < k) return 0;                   //@ list few
  let best = trees.length;                           //@ list
  for (let i = 0; i + k <= places.length; i++) {
    best = Math.min(best, places[i + k - 1] - places[i] + 1);  //@ pair
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int shortestPicture(int[] trees, int k) {
    int[] places = new int[trees.length];            //@ list
    int many = 0, best = trees.length;               //@ list
    for (int i = 0; i < trees.length; i++) {         //@ list
      if (trees[i] == 1) places[many++] = i;         //@ list
    }
    if (many < k) return 0;                          //@ list few
    for (int i = 0; i + k <= many; i++) {
      best = Math.min(best, places[i + k - 1] - places[i] + 1);  //@ pair
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int shortestPicture(const vector<int>& trees, int k) {
  int n = trees.size(), best = n;                    //@ list
  vector<int> places;                                //@ list
  for (int i = 0; i < n; i++) {                      //@ list
    if (trees[i] == 1) places.push_back(i);          //@ list
  }
  int many = places.size();                          //@ list
  if (many < k) return 0;                            //@ list few
  for (int i = 0; i + k <= many; i++) {
    best = min(best, places[i + k - 1] - places[i] + 1);  //@ pair
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks for k side by side',
      js: `
function shortestPicture(trees, k) {
  let run = 0;
  for (const tree of trees) {
    run = tree === 1 ? run + 1 : 0;
    if (run === k) return k;
  }
  return 0;
}
`,
    },
    {
      name: 'Keeps bare trees at the left edge',
      js: `
function shortestPicture(trees, k) {
  let left = 0, count = 0, best = 0;
  for (let right = 0; right < trees.length; right++) {
    count += trees[right];
    while (count > k) count -= trees[left++];
    if (count === k && (best === 0 || right - left + 1 < best)) best = right - left + 1;
  }
  return best;
}
`,
    },
    {
      name: 'Takes the first k',
      js: `
function shortestPicture(trees, k) {
  let first = -1, count = 0;
  for (let i = 0; i < trees.length; i++) {
    if (trees[i] === 0) continue;
    if (first < 0) first = i;
    count++;
    if (count === k) return i - first + 1;
  }
  return 0;
}
`,
    },
    {
      name: 'Looks one tree too far',
      js: `
function shortestPicture(trees, k) {
  const places = [];
  trees.forEach((tree, i) => { if (tree === 1) places.push(i); });
  let best = 0;
  for (let i = 0; i + k < places.length; i++) {
    const size = places[i + k] - places[i];
    if (best === 0 || size < best) best = size;
  }
  return best;
}
`,
    },
    {
      name: 'Forgets to count both ends',
      js: `
function shortestPicture(trees, k) {
  const places = [];
  trees.forEach((tree, i) => { if (tree === 1) places.push(i); });
  if (places.length < k) return 0;
  let best = trees.length;
  for (let i = 0; i + k <= places.length; i++) {
    best = Math.min(best, places[i + k - 1] - places[i]);
  }
  return best;
}
`,
    },
    {
      name: 'Returns the whole row when there are too few',
      js: `
function shortestPicture(trees, k) {
  let left = 0, count = 0, best = trees.length;
  for (let right = 0; right < trees.length; right++) {
    count += trees[right];
    while (count === k) {
      best = Math.min(best, right - left + 1);
      count -= trees[left++];
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for a run of ones', text: 'Nobody says that the trees in blossom have to be neighbours. Bare trees between them are allowed, they only make the stretch longer.', wrong: 'Looks for k side by side', shows: { trees: [1, 0, 1, 0, 1, 0, 1], k: 2 } },
    { title: 'Bare trees at the edge', text: 'A window that shrinks only when it holds **more** than `k` keeps the zeros on its left. Shrink as long as `k` is still reached, and note the length before each step.', wrong: 'Keeps bare trees at the left edge', shows: { trees: [0, 0, 0, 1, 1], k: 2 } },
    { title: 'A difference is no length', text: 'From place 4 to place 7 it is a difference of 3, but four trees stand there. Both ends belong to the stretch, so add 1.', wrong: 'Forgets to count both ends', shows: { trees: [1], k: 1 } },
    { title: 'Forgetting that there may be too few', text: 'If the best length starts with the length of the row, a row without enough blossom returns that. Ask for it, or start with 0 as a sign for “none yet”.', wrong: 'Returns the whole row when there are too few', shows: { trees: [0, 0, 0, 0, 0], k: 2 } },
  ],
  questions: [
    { q: 'Does it make a difference whether exactly k or at least k ones are asked for?', a: 'Not for the shortest stretch. If one holds more than `k`, you can cut it at one side until exactly `k` are left, and it gets shorter by that.' },
    { q: 'And for the longest stretch with exactly k ones?', a: 'There it does. The longest one reaches from just behind the one before its first tree in blossom up to just in front of the next one after its last. The list of places gives both.' },
    { q: 'How do I return the stretch itself?', a: 'Keep the entry `i` with the best length. The stretch goes from `places[i]` to `places[i + k - 1]`. If several are equally short, decide which one you want, mostly the first.' },
    { q: 'Which way is better for a stream of trees?', a: 'Keep only the last `k` places in a queue. When a new one comes, the oldest in the queue is the left end of its stretch.' },
  ],
  related: ['shortest-stretch-with-enough-sum', 'count-stretches-with-k-odd-numbers', 'longest-run-of-ones-with-k-flips', 'smallest-window-with-all-letters'],
}
