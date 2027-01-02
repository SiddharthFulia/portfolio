const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const away = (x, wish) => Math.abs(x - wish)
const looks = (n) => (n === 1 ? '1 look' : `${n} looks`)
// Two bars that reach from the wish to the two rents that are compared
const reach = (wish, a, b) => [a, b].map((x) => [Math.min(x, wish), Math.max(x, wish), String(away(x, wish))])
const ROWS = [0, 1]

export default {
  rank: 720,
  title: 'The k numbers closest to x',
  also: ['find k closest elements', 'k nearest values in a sorted array', 'k closest numbers to a target'],
  level: 'medium',
  sections: ['two-pointers'],
  tags: ['binary search', 'sorting', 'two pointers', 'sliding window'],
  topics: ['searching'],
  about: 'Pick the k numbers of a sorted list that lie nearest to x. They stand side by side, so only the start of their window is unknown.',

  task: [
    'A site for flat hunters keeps all rents sorted in the list `rents`, in hundreds of euros a month. You type in what you would like to pay, your `wish`, and the site shows the `k` flats whose rents are closest to it, cheaper or dearer.',
    'If two rents are equally far from your wish, the cheaper one is taken first. Return the `k` rents from the lowest to the highest. Several flats can cost the same, and each of them counts.',
  ],
  call: {
    name: 'nearestRents',
    takes: {
      rents: { type: 'int[]', label: 'Rents, sorted', min: 0, max: 1000000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'How many, k', min: 1, max: 100000 },
      wish: { type: 'int', label: 'Your wish', min: 0, max: 1000000 },
    },
    gives: 'int[]',
    valid({ rents, k }) {
      if (rents.some((x, i) => i && rents[i - 1] > x)) return 'Rents, sorted: no rent may be lower than the one before it.'
      if (k > rents.length) return `How many, k: there ${rents.length === 1 ? 'is only 1 flat' : `are only ${rents.length} flats`}.`
    },
  },
  examples: [
    { in: { rents: [3, 4, 6, 10, 13, 14, 15, 20, 22], k: 4, wish: 12 }, out: [10, 13, 14, 15], why: 'They are 2, 1, 2 and 3 away from 12. The next one would be the 6, and that is 6 away.' },
    { in: { rents: [4, 6, 8, 10], k: 3, wish: 7 }, out: [4, 6, 8], why: '4 and 10 are both 3 away from 7. The cheaper one is taken.' },
    { in: { rents: [5, 9, 9, 9, 11], k: 2, wish: 30 }, out: [9, 11], why: 'All flats are cheaper than the wish. The two at the end come closest to it.' },
  ],
  limits: [
    { is: '1 to 100,000 rents', so: 'Sorting them anew by distance works. But they are sorted already, and that is given away with it.' },
    { is: 'k from 1 to the number of rents', so: 'The answer has k numbers, so nobody can be faster than k steps. The search for them can be.', met: ({ rents, k }) => k === rents.length },
    { is: 'Rents and wish from 0 to 1,000,000', so: 'The wish need not be one of the rents. It can also lie below or above all of them.' },
  ],
  hints: [
    'Mark the k nearest rents in the sorted list. Can there be a gap between them?',
    'So the answer is a window of k neighbours. Move it one place to the right: which rent leaves it, and which one comes in?',
    'Moving pays if the rent that comes in is nearer than the one that leaves. If it pays at some place, does it also pay for all windows further left?',
  ],
  asks: {
    views: { rents: { type: 'row', label: 'rents in hundreds of euros' }, away: { type: 'row', index: false, label: 'how far each is from the wish' } },
    *steps({ rents, k, wish }) {
      const none = rents.map(() => ''), far = rents.map((x) => away(x, wish))
      const draw = (say, cells = far, tone = {}, vars = {}) => ({ say, vars: { wish, k, ...vars }, rents: { cells: rents, tone }, away: { cells, tone } })
      yield draw('Nine flats, sorted by rent. You would like to pay 12, and k = 4: you want to see four flats.', none)
      yield draw('What counts is how far a rent is from 12, no matter to which side. 10 is 2 away, and so is 14.', none.map((_, i) => (i === 3 || i === 5 ? 2 : '')), { now: [3, 5] })
      yield draw('The cheapest flats are not asked for: 3 is 9 away from your wish.', far, { bad: [0] })
      yield draw('Two cheaper and two dearer ones would be 6, 10, 13 and 14. Wrong: 6 is 6 away, but 15 only 3.', far, { bad: [2], pair: [3, 4, 5], now: [6] })
      yield draw('The four nearest are 10, 13, 14 and 15. Return them from the lowest to the highest.', far, { good: [3, 4, 5, 6] })
    },
  },
  hidden: [
    { name: 'One flat', in: { rents: [8], k: 1, wish: 3 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All flats are wanted', in: { rents: [2, 5, 6, 9], k: 4, wish: 100 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Wish below all rents', in: { rents: [7, 8, 12, 15, 19], k: 3, wish: 1 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Wish above all rents', in: { rents: [7, 8, 8, 8, 8, 19], k: 2, wish: 40 }, breaks: 'Code that compares the two distances without minding the side.', catches: ['Compares the two distances without minding the side'] },
    { name: 'Many equal rents before the nearest', in: { rents: [2, 5, 5, 5, 5, 8, 9], k: 2, wish: 9 }, breaks: 'Code that compares the two distances without minding the side.', catches: ['Compares the two distances without minding the side'] },
    { name: 'Many equal rents after the wish', in: { rents: [1, 2, 6, 6, 6, 6, 9], k: 3, wish: 5 }, breaks: 'Code that takes as many cheaper flats as dearer ones.', catches: ['Takes as many cheaper flats as dearer ones'] },
    { name: 'All rents alike', in: { rents: [5, 5, 5, 5], k: 2, wish: 5 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A tie at both ends of the window', in: { rents: [2, 4, 6, 8, 10], k: 2, wish: 6 }, breaks: 'Code that takes the dearer flat in a tie, or that compares the first and the last rent of the window.', catches: ['Takes the dearer flat in a tie', 'Compares the first and the last rent of the window'] },
    { name: 'All on one side of the wish', in: { rents: [1, 11, 12, 13, 14, 15], k: 4, wish: 9 }, breaks: 'Code that takes as many cheaper flats as dearer ones.', catches: ['Takes as many cheaper flats as dearer ones'] },
    { name: 'Lowest and highest rent', in: { rents: [0, 5, 1000000], k: 2, wish: 4 }, breaks: 'Code that compares the first and the last rent of the window.', catches: ['Compares the first and the last rent of the window'] },
    { name: 'The wish is 0', in: { rents: [2, 5, 9], k: 2, wish: 0 }, breaks: 'A window that is pushed to the left beyond the beginning of the list.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that takes as many cheaper flats as dearer ones.', catches: ['Takes as many cheaper flats as dearer ones'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 9), top = n ? 1000000 : r.pick([6, 14, 25])
    return { rents: r.ints(size, 0, top).sort((a, b) => a - b), k: r.int(1, Math.min(size, 20000)), wish: n ? r.int(0, top) : r.int(0, top + 2) }
  },
  // The wish lies above all rents, so the window has to go all the way to the end
  worst: (n) => ({ rents: range(0, n).map((i) => 3 * i), k: Math.min(n, 5), wish: 1000000 }),

  approaches: [
    {
      id: 'sort-by-distance',
      name: 'Sort by the distance from the wish',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting all n rents anew costs n log n steps, also when only a few of them are wanted.',
      idea: [
        'Work out how far each rent is from the wish, and sort the rents by this distance. If two are equally far, the cheaper one comes first.',
        'The first k are the ones you want. They are now in the order of their distance, so sort these k by rent once more.',
      ],
      right: 'This does what the question says, word for word. After sorting, no rent behind the first k is nearer than one of them, and in a tie the cheaper one stands in front.',
      use: 'When the list is not sorted by rent anyway, or for a few hundred numbers. It is also a good check for a faster solution.',
      views: { rents: { type: 'row', label: 'rents' }, away: { type: 'row', index: false, label: 'how far each is from the wish' } },
      *steps({ rents, k, wish }) {
        const draw = (at, say, cells, tone, blank) => ({ at, say, vars: { wish, k }, rents: { cells, tone }, away: { cells: cells.map((x) => (blank ? '' : away(x, wish))), tone } })
        const order = [...rents].sort((a, b) => away(a, wish) - away(b, wish) || a - b), found = order.slice(0, k), first = range(0, k), rest = range(k, rents.length)
        yield draw('order', `Look for the ${k === 1 ? 'rent' : `${k} rents`} nearest to ${wish}. The list is sorted by rent, but what counts is the distance from ${wish}.`, rents, {}, true)
        yield draw('order', `So work out how far each rent is from ${wish}. The first one is ${rents[0]}, that is ${away(rents[0], wish)} away.`, rents, { now: [0] })
        yield draw('order', `Sort by this distance, the nearest first. In a tie the cheaper one goes in front. ${order[0]} is the nearest.`, order, { now: [0] })
        yield draw('take', `Take the first ${k === 1 ? 'one' : k}: ${k < 11 ? found.join(', ') : 'the nearest ones'}.`, order, { good: first, gone: rest })
        const answer = [...found].sort((a, b) => a - b)
        yield draw('done', `Put ${k === 1 ? 'it into the answer' : 'them back into the order of their rents'}: ${answer.join(', ')}. That is the answer.`, [...answer, ...order.slice(k)], { good: first, gone: rest })
        return answer
      },
      code: {
        python: `
def nearest_rents(rents, k, wish):
    def key(rent):
        return (abs(rent - wish), rent)
    order = sorted(rents, key=key)            #@ order
    nearest = order[:k]                       #@ take
    return sorted(nearest)                    #@ done
`,
        js: `
function nearestRents(rents, k, wish) {
  const away = (rent) => Math.abs(rent - wish);
  const order = [...rents].sort((a, b) => away(a) - away(b) || a - b);   //@ order
  const nearest = order.slice(0, k);          //@ take
  return nearest.sort((a, b) => a - b);       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nearestRents(int[] rents, int k, int wish) {
    Integer[] order = new Integer[rents.length];
    for (int i = 0; i < rents.length; i++) order[i] = rents[i];
    Arrays.sort(order, (a, b) -> {            //@ order
      int less = Math.abs(a - wish) - Math.abs(b - wish);
      return less != 0 ? less : a - b;
    });
    int[] nearest = new int[k];
    for (int i = 0; i < k; i++) nearest[i] = order[i];   //@ take
    Arrays.sort(nearest);                     //@ done
    return nearest;                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> nearestRents(const vector<int>& rents, int k, int wish) {
  vector<int> order = rents;
  sort(order.begin(), order.end(), [&](int a, int b) {   //@ order
    int less = abs(a - wish) - abs(b - wish);
    return less != 0 ? less < 0 : a < b;
  });
  vector<int> nearest(order.begin(), order.begin() + k);   //@ take
  sort(nearest.begin(), nearest.end());       //@ done
  return nearest;                             //@ done
}
`,
      },
    },
    {
      id: 'drop-the-farther-end',
      name: 'Drop the farther end until k are left',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each comparison drops one rent, and n − k have to go. If k is nearly as large as n that is little, for a small k it is almost the whole list.',
      idea: [
        'The farthest rent of a sorted list always stands at one of its two ends. So begin with the whole list as the window and compare its first and its last rent.',
        'Drop the one that is farther from the wish. In a tie drop the last one, because the cheaper one is to stay. When k are left, they are the answer.',
      ],
      right: 'Inside the window every rent lies between the two ends, so none of them is farther away than the farther end. Whoever is farther than all others, or loses the tie, cannot be among the k nearest as long as more than k are left. So only rents that do not belong to the answer are dropped.',
      use: 'When only a few numbers have to go, or when the list is short. No case can go wrong here: the wish may lie anywhere.',
      views: { rents: { type: 'row', label: 'rents, the window is what is left' }, ends: { type: 'intervals', label: 'from the wish to the two ends' } },
      *steps({ rents, k, wish }) {
        const n = rents.length
        let left = 0, right = n - 1
        const draw = (at, say, tone, bars, look = {}) => ({ at, say, vars: { wish, k, left, right }, rents: { cells: rents, span: { window: [left, right] }, tone: { gone: [...range(0, left), ...range(right + 1, n)], ...tone } }, ends: { bars, row: bars.length ? ROWS : [], at: { wish }, tone: look } })
        yield draw('begin', `Begin with all ${n === 1 ? 'rents' : `${n} rents`} as the window. ${n > k ? `Only ${k} may stay, so ${n - k} ${n - k === 1 ? 'has' : 'have'} to go.` : 'All of them are wanted.'}`, {}, reach(wish, rents[0], rents[n - 1]))
        while (right - left + 1 > k) {
          const a = rents[left], b = rents[right], first = wish - a > b - wish, drop = first ? left : right, bars = reach(wish, a, b)
          const why = away(a, wish) === away(b, wish) ? `${a} and ${b} are equally far from ${wish}. The cheaper one may stay, so ${b} goes.` : `${a} is ${away(a, wish)} away from ${wish}, ${b} is ${away(b, wish)} away. The farther one goes: ${first ? a : b}.`
          const say = `The ends of the window: ${why}`, tone = { pair: [first ? right : left], bad: [drop] }, look = { [first ? 'bad' : 'pair']: [0], [first ? 'pair' : 'bad']: [1] }
          yield draw(first ? 'left' : 'right', say, tone, bars, look)
          if (first) left++; else right--
        }
        yield draw('done', `${k === 1 ? 'One rent is' : `${k} rents are`} left: ${rents.slice(left, right + 1).join(', ')}. That is the answer.`, { good: range(left, right + 1) }, reach(wish, rents[left], rents[right]), { good: [0, 1] })
        return rents.slice(left, right + 1)
      },
      code: {
        python: `
def nearest_rents(rents, k, wish):
    left, right = 0, len(rents) - 1           #@ begin
    while right - left + 1 > k:
        if wish - rents[left] > rents[right] - wish:
            left += 1                         #@ left
        else:
            right -= 1                        #@ right
    return rents[left:right + 1]              #@ done
`,
        js: `
function nearestRents(rents, k, wish) {
  let left = 0, right = rents.length - 1;     //@ begin
  while (right - left + 1 > k) {
    if (wish - rents[left] > rents[right] - wish) left++;   //@ left
    else right--;                             //@ right
  }
  return rents.slice(left, right + 1);        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nearestRents(int[] rents, int k, int wish) {
    int left = 0, right = rents.length - 1;   //@ begin
    while (right - left + 1 > k) {
      if (wish - rents[left] > rents[right] - wish) left++;   //@ left
      else right--;                           //@ right
    }
    return Arrays.copyOfRange(rents, left, right + 1);   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nearestRents(const vector<int>& rents, int k, int wish) {
  int left = 0, right = (int)rents.size() - 1;   //@ begin
  while (right - left + 1 > k) {
    if (wish - rents[left] > rents[right] - wish) left++;   //@ left
    else right--;                             //@ right
  }
  return vector<int>(rents.begin() + left, rents.begin() + right + 1);   //@ done
}
`,
      },
    },
    {
      id: 'halve-the-starts',
      name: 'Search the start of the window',
      time: 'O(log n + k)', space: 'O(1)', growth: false,
      cost: 'There are n − k + 1 places where the window can start, and each look halves them. For 100,000 rents that is at most 17 looks. Copying the k rents of the answer comes on top.',
      idea: [
        'The answer is a window of k neighbours. So do not search for the wish, search for the place where the window starts.',
        'Try a start in the middle of all possible ones. Compare the first rent of this window with the one right behind it. If the window moved on by one place, exactly the first would leave and exactly the other would come in. All the rest would stay.',
        'If the one behind is nearer, the start has to lie further right: `lo` goes behind the middle. If not, moving on does not pay: `hi` comes to the middle. When both meet, the window is found.',
      ],
      right: 'Take a start further left than one where moving on pays. There the rent that leaves is even lower, so even farther below the wish, and the one that comes in reaches less far above it. So moving on pays there too. That is why the answers to “does moving on pay?” are first all yes and then all no, and halving finds the first no. There the window is as good as it gets, and in a tie it stays on the cheaper side.',
      use: 'When the list is long and k is small, and above all when many people ask with different wishes. No distance is stored, and nothing is sorted.',
      views: { rents: { type: 'row', label: 'rents and the window that is tried' }, ends: { type: 'intervals', label: 'who leaves above, who comes in below' } },
      *steps({ rents, k, wish }) {
        const n = rents.length
        let lo = 0, hi = n - k, count = 0
        const draw = (at, say, vars, cells, bars, look = {}) => ({ at, say, vars: { wish, k, lo, hi, ...vars }, rents: { cells: rents, ...cells }, ends: { bars, row: bars.length ? ROWS : [], at: { wish }, tone: look } })
        const where = `It can be any place from 0 to ${n - k}.`
        yield draw('begin', n === k ? 'All rents are wanted, so the window can only start at place 0.' : k === 1 ? `Look for the one rent nearest to ${wish}. At which place does it stand? ${where}` : `The ${k} nearest rents stand side by side. Where does this window start? ${where}`, {}, { tone: { pair: range(0, hi + 1) } }, [])
        while (lo < hi) {
          const middle = (lo + hi) >> 1, a = rents[middle], b = rents[middle + k], window = { window: [middle, middle + k - 1] }, bars = reach(wish, a, b)
          count++
          yield draw('look', `Try start ${middle}. If the window moved on, ${a} would leave and ${b} would come in. Compare these two with ${wish}.`, { middle }, { span: window, tone: { now: [middle, middle + k] } }, bars, { now: [0, 1] })
          const pays = wish - a > b - wish, same = away(a, wish) === away(b, wish)
          if (pays) lo = middle + 1; else hi = middle
          const dist = same ? (pays ? `Both are below ${wish}, and ${b} is not lower than ${a}` : `Both are equally far, and the cheaper one may stay`) : `${a} is ${away(a, wish)} away, ${b} is ${away(b, wish)} away`
          yield draw(pays ? 'right' : 'stay', `${dist}. ${pays ? `Moving on pays here, and at every start further left: lo = ${lo}` : `Moving on does not pay, here or further right: hi = ${hi}`}.`, { middle }, { span: window, tone: pays ? { bad: [middle], pair: [middle + k] } : { pair: [middle], bad: [middle + k] } }, bars, { [pays ? 'bad' : 'pair']: [0], [pays ? 'pair' : 'bad']: [1] })
        }
        const answer = rents.slice(lo, lo + k)
        yield draw('done', `Only start ${lo} is left, after ${looks(count)}. The window holds ${answer.join(', ')}. That is the answer.`, {}, { span: { window: [lo, lo + k - 1] }, tone: { good: range(lo, lo + k) } }, lo + k < n ? reach(wish, rents[lo], rents[lo + k]) : [], lo + k < n ? { good: [0] } : {})
        return answer
      },
      code: {
        python: `
def nearest_rents(rents, k, wish):
    lo, hi = 0, len(rents) - k                #@ begin
    while lo < hi:
        middle = (lo + hi) // 2
        leaves, comes = rents[middle], rents[middle + k]   #@ look
        if wish - leaves > comes - wish:
            lo = middle + 1                   #@ right
        else:
            hi = middle                       #@ stay
    return rents[lo:lo + k]                   #@ done
`,
        js: `
function nearestRents(rents, k, wish) {
  let lo = 0, hi = rents.length - k;          //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    const leaves = rents[middle], comes = rents[middle + k];   //@ look
    if (wish - leaves > comes - wish) lo = middle + 1;   //@ right
    else hi = middle;                         //@ stay
  }
  return rents.slice(lo, lo + k);             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nearestRents(int[] rents, int k, int wish) {
    int lo = 0, hi = rents.length - k;        //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      int leaves = rents[middle], comes = rents[middle + k];   //@ look
      if (wish - leaves > comes - wish) lo = middle + 1;   //@ right
      else hi = middle;                       //@ stay
    }
    return Arrays.copyOfRange(rents, lo, lo + k);   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nearestRents(const vector<int>& rents, int k, int wish) {
  int lo = 0, hi = (int)rents.size() - k;     //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    int leaves = rents[middle], comes = rents[middle + k];   //@ look
    if (wish - leaves > comes - wish) lo = middle + 1;   //@ right
    else hi = middle;                         //@ stay
  }
  return vector<int>(rents.begin() + lo, rents.begin() + lo + k);   //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes as many cheaper flats as dearer ones',
      js: `
function nearestRents(rents, k, wish) {
  let place = 0;
  while (place < rents.length && rents[place] < wish) place++;
  const start = Math.max(0, Math.min(rents.length - k, place - Math.ceil(k / 2)));
  return rents.slice(start, start + k);
}
`,
    },
    {
      name: 'Compares the two distances without minding the side',
      js: `
function nearestRents(rents, k, wish) {
  let lo = 0, hi = rents.length - k;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (Math.abs(wish - rents[middle]) > Math.abs(rents[middle + k] - wish)) lo = middle + 1;
    else hi = middle;
  }
  return rents.slice(lo, lo + k);
}
`,
    },
    {
      name: 'Takes the dearer flat in a tie',
      js: `
function nearestRents(rents, k, wish) {
  let left = 0, right = rents.length - 1;
  while (right - left + 1 > k) {
    if (wish - rents[left] >= rents[right] - wish) left++;
    else right--;
  }
  return rents.slice(left, right + 1);
}
`,
    },
    {
      name: 'Compares the first and the last rent of the window',
      js: `
function nearestRents(rents, k, wish) {
  let lo = 0, hi = rents.length - k;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (wish - rents[middle] > rents[middle + k - 1] - wish) lo = middle + 1;
    else hi = middle;
  }
  return rents.slice(lo, lo + k);
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the wish into the middle of the window', text: 'The nearest rents need not lie evenly on both sides. On one side there can be a gap, on the other many flats close together. Only the distances decide.', wrong: 'Takes as many cheaper flats as dearer ones', shows: { rents: [1, 11, 12], k: 2, wish: 10 } },
    { title: 'Using the distance without a sign', text: 'If both rents are the same and lie below the wish, their distances are equal, and it looks like a tie. But the window still has to move right, towards the wish. With `wish - leaves > comes - wish` the right side is negative then, and the move is made.', wrong: 'Compares the two distances without minding the side', shows: { rents: [1, 4, 4, 4, 7], k: 1, wish: 7 } },
    { title: 'Letting the dearer one win a tie', text: 'One `>=` instead of `>` turns the rule round. In a tie the lower rent has to stay in the window, so the start moves on only if the other one is really nearer.', wrong: 'Takes the dearer flat in a tie', shows: { rents: [4, 10], k: 1, wish: 7 } },
    { title: 'Comparing the wrong two rents', text: 'The question is whether to move the window, not whether it is balanced. So compare the rent that would leave with the one that would come in. That one stands at `middle + k`, right behind the window, and not inside it.', wrong: 'Compares the first and the last rent of the window', shows: { rents: [2, 6, 20], k: 2, wish: 5 } },
  ],
  questions: [
    { q: 'Why do the k nearest stand side by side?', a: 'If a rent lies between two that were chosen, it is at least as near to the wish as the farther one of them. So it is chosen as well, and there is no gap.' },
    { q: 'Do I not have to find the wish first?', a: 'No, and that is the surprising part. The wish need not be in the list, and its place alone does not tell how many to take from each side. The comparison of the two ends takes care of both at once.' },
    { q: 'Can `middle + k` lie behind the end of the list?', a: 'No. `middle` is always smaller than `hi`, and `hi` is at most n − k. So `middle + k` is at most n − 1, the last place.' },
    { q: 'What if I want the nearest one first?', a: 'Begin at the place of the wish with one finger on each side, and take the nearer of the two each time. That costs k steps after the search and gives them in the order of their distance.' },
    { q: 'What if the list is not sorted?', a: 'Keep the k nearest seen so far in a heap with the farthest on top. That takes n log k steps, as for the nearest points around the origin.' },
  ],
  related: ['where-would-it-be-inserted', 'k-points-closest-to-the-origin', 'three-numbers-closest-to-a-target', 'closest-value-in-a-search-tree'],
}
