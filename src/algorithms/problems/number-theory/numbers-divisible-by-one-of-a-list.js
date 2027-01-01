const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
const listed = (xs, word = 'and') => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}` : `${xs[0]}`)
const posts = (n) => `${n} ${n === 1 ? 'post' : 'posts'}`
const th = (d) => (d === 1 ? 'every post' : d === 2 ? 'every second post' : d === 3 ? 'every third post' : `every ${d}${d % 100 > 10 && d % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] ?? 'th'} post`)
const WIDE = 10
const inRows = (n) => range(0, Math.ceil(n / WIDE)).map((r) => range(r * WIDE + 1, Math.min(n, r * WIDE + WIDE) + 1))
const spots = (list) => list.map((p) => [Math.floor((p - 1) / WIDE), (p - 1) % WIDE])
const multiples = (d, n) => (d > n ? [] : range(1, Math.floor(n / d) + 1).map((i) => i * d))
const MOST = 12 // columns that are drawn

export default {
  rank: 605,
  title: 'Numbers divisible by at least one of a list',
  known: ['inclusion-exclusion principle'],
  also: ['count multiples of any of k numbers', 'sieve formula', 'include exclude'],
  level: 'medium',
  sections: ['numbers'],
  tags: ['maths', 'counting', 'bitmask', 'recursion'],
  topics: ['sieve'],
  about: 'How many numbers from 1 to n can be divided by at least one of k given numbers, for n up to a quadrillion?',

  task: [
    'Posts stand along a road, numbered from 1 to `n`. Several helpers walk past them and tie on ribbons. The helper with the number `every[i]` ties one to each post whose number can be divided by `every[i]`: with a 6 these are the posts 6, 12, 18 and so on.',
    'A post may get several ribbons in this way, and others get none. Return how many posts have at least one ribbon at the end. Two helpers may have the same number.',
  ],
  call: {
    name: 'postsWithRibbon',
    takes: {
      n: { type: 'long', label: 'Posts', min: 1, max: 1000000000000000, most: 40 },
      every: { type: 'int[]', label: 'Helpers', min: 1, max: 1000000000, least: 1, upTo: 16, most: 3 },
    },
    gives: 'long',
  },
  examples: [
    { in: { n: 30, every: [6, 10, 15] }, out: 8, why: '6, 10, 12, 15, 18, 20, 24 and 30. The three helpers tie 5 + 3 + 2 ribbons, but three of them hang on post 30.' },
    { in: { n: 20, every: [4, 6] }, out: 7, why: '5 posts get a ribbon for the 4 and 3 posts one for the 6. Post 12 is in both groups.' },
    { in: { n: 25, every: [3, 9] }, out: 8, why: 'The helper with the 9 only comes to posts that have a ribbon already.' },
    { in: { n: 10, every: [12, 11] }, out: 0, why: 'The road ends before either of them ties on a first ribbon.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'Nobody can walk past a quadrillion posts. How many can be divided by 6 is a single division, though.' },
    { is: '1 to 16 helpers', so: 'There are 65,535 ways to choose some of them. Going through all of these is no problem.' },
    { is: 'Numbers from 1 to 1,000,000,000', so: 'Two of them multiplied, and a third time, are too large for 64 bits. Compare before you multiply.' },
  ],
  hints: [
    'How many posts get a ribbon from the helper with the 6, if there are 30 posts? You need no list for that.',
    'Add up the ribbons of two helpers, with 4 and 6. Which posts have you counted twice, and how many of these are there?',
    'Now a post gets three ribbons. You add it three times, and take it back once for every two helpers that meet there. How often is it counted then, and what is missing?',
  ],
  asks: {
    views: { road: { type: 'grid', label: 'posts 1 to 30' } },
    *steps({ n }) {
      const rows = inRows(n), draw = (tone) => ({ road: { rows, tone: Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, spots(v)])) } })
      yield { say: 'There are 30 posts. The helper with the 6 ties a ribbon to 6, 12, 18, 24 and 30.', vars: { n }, ...draw({ now: multiples(6, n) }) }
      yield { say: 'The one with the 10 comes to 10, 20 and 30, the one with the 15 to 15 and 30.', vars: { n }, ...draw({ kept: multiples(6, n), now: [...multiples(10, n), 15] }) }
      yield { say: 'Post 30 has three ribbons now. It is still one post and counts once.', vars: { n }, ...draw({ kept: [...multiples(6, n), ...multiples(10, n), 15], now: [30] }) }
      yield { say: 'Post 25 shares a factor with 10, but 10 does not divide it. It has no ribbon and does not count.', vars: { n }, ...draw({ kept: [...multiples(6, n), ...multiples(10, n), 15], bad: [25] }) }
      yield { say: 'Eight posts have at least one ribbon: 6, 10, 12, 15, 18, 20, 24 and 30. Return 8.', vars: { n }, ...draw({ good: [...multiples(6, n), ...multiples(10, n), 15] }) }
    },
  },
  cases: [
    { name: 'One post, one helper', in: { n: 1, every: [1] } },
    { name: 'Somebody stops at every post', in: { n: 9, every: [5, 1] } },
    { name: 'The same number twice', in: { n: 13, every: [4, 4] } },
    { name: 'They meet at the very last post', in: { n: 36, every: [12, 18] } },
    { name: 'They would meet one post later', in: { n: 35, every: [12, 18] } },
    { name: 'Four numbers without a common factor', in: { n: 210, every: [2, 3, 5, 7] } },
    { name: 'Four ribbons on one post', in: { n: 130, every: [4, 6, 10, 15] } },
    { name: 'Much in common', in: { n: 5000, every: [12, 18, 30, 45, 8, 20] } },
    { name: 'A million posts, some large steps', in: { n: 1000000, every: [7, 1000000000, 1001, 999999, 13, 777777] } },
  ],
  large: [1000, 1000000, 1000000000000000],
  random(r, n) {
    if (!n) return { n: r.int(1, 40), every: r.list(r.int(1, 3), () => r.int(2, 15)) }
    const top = Math.min(n, 1000000000)
    return { n: r.int(Math.floor(n * 0.9), n), every: r.list(16, (i) => (i < 4 ? r.int(2, 40) : i < 10 ? r.int(20, Math.min(top, 5000)) : r.int(Math.floor(top / 50), top))) }
  },
  // Numbers made of twos and fives that all divide the same power of ten: no selection drops out.
  worst(n) {
    const e = Math.floor(Math.log10(n) + 1e-9), all = range(0, e + 1).flatMap((a) => range(0, e + 1).map((b) => 2 ** a * 5 ** b)).filter((x) => x > 1 && x <= 1000000000)
    return { n, every: (all.length ? all : [2]).sort((a, b) => b - a).slice(0, 16) }
  },

  approaches: [
    {
      id: 'look-at-every-post',
      name: 'Look at every post',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'For each of the n posts up to k divisions, one for each helper. It ends early when a ribbon is found.',
      growth: false,
      idea: [
        'Walk along the road. At each post ask one helper after the other whether their number divides the number of the post. With the first yes the post counts, and the others need not be asked any more.',
      ],
      right: 'Every post is asked about once, and it is counted at most once, because the questions stop at the first yes. That is what the task says, word for word.',
      use: 'For a few million posts, and to check a faster way with small numbers.',
      views: { road: { type: 'grid', label: 'posts from 1 to n, ten in a row' } },
      *steps({ n, every }) {
        const rows = inRows(n), yes = [], no = []
        const draw = (tone) => ({ road: { rows, tone: { good: spots(yes), gone: spots(no), ...tone } } })
        yield { at: 'start', say: `There ${n === 1 ? 'is one post' : `are ${n} posts`}, and ${every.length === 1 ? 'one helper has' : 'the helpers have'} the ${every.length === 1 ? `number ${every[0]}` : `numbers ${listed(every)}`}. Begin at post 1.`, vars: { count: 0 }, ...draw({}) }
        for (let post = 1; post <= n; post++) {
          const hit = every.find((d) => post % d === 0)
          ;(hit ? yes : no).push(post)
          yield { at: hit ? ['ask', 'found'] : 'ask', say: hit ? `Post ${post} can be divided by ${hit}. It has a ribbon, that makes ${yes.length}.` : `Post ${post}: ${every.length === 1 ? `${every[0]} does not divide it` : every.length === 2 ? `neither ${every[0]} nor ${every[1]} divides it` : `none of ${listed(every)} divides it`}. No ribbon.`, vars: { post, count: yes.length }, ...draw({ [hit ? 'now' : 'bad']: spots([post]) }) }
        }
        yield { at: 'end', say: `The road ends at post ${n}. ${yes.length} of them ${yes.length === 1 ? 'has' : 'have'} a ribbon.`, vars: { count: yes.length }, ...draw({}) }
        return yes.length
      },
      code: {
        python: `
def posts_with_ribbon(n, every):
    count = 0                                #@ start
    for post in range(1, n + 1):
        for d in every:                      #@ ask
            if post % d == 0:
                count += 1                   #@ found
                break
    return count                             #@ end
`,
        js: `
function postsWithRibbon(n, every) {
  let count = 0;                             //@ start
  for (let post = 1; post <= n; post++) {
    for (const d of every) {                 //@ ask
      if (post % d === 0) {
        count++;                             //@ found
        break;
      }
    }
  }
  return count;                              //@ end
}
`,
        java: `
class Solution {
  static long postsWithRibbon(long n, int[] every) {
    long count = 0;                          //@ start
    for (long post = 1; post <= n; post++) {
      for (int d : every) {                  //@ ask
        if (post % d == 0) {
          count++;                           //@ found
          break;
        }
      }
    }
    return count;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long postsWithRibbon(long long n, const vector<int>& every) {
  long long found = 0;                       //@ start
  for (long long post = 1; post <= n; post++) {
    for (int d : every) {                    //@ ask
      if (post % d == 0) {
        found++;                             //@ found
        break;
      }
    }
  }
  return found;                              //@ end
}
`,
      },
    },
    {
      id: 'add-and-take-back',
      name: 'Add ribbons, take back what counts twice',
      time: 'O(k · 2ᵏ · log n)', space: 'O(1)',
      cost: 'There are 2ᵏ - 1 selections of the k helpers. For each one up to k numbers are joined, and each join looks for a greatest common divisor.',
      idea: [
        'The helper with the 6 ties `n / 6` ribbons, rounded down. Add this up for all helpers, and you have the ribbons but not the posts: a post with two ribbons is counted twice.',
        'So take back once every post where two helpers meet. The 6 and the 10 meet at each multiple of 30, the smallest number both divide. But a post where three meet has now been added three times and taken back three times. Add it once more.',
        'It goes on like that. Go through all selections of helpers. For each find the smallest number that all of them divide, and count its multiples. Add them for one, three or five helpers, take them away for two, four or six.',
      ],
      right: [
        'Look at one post with some ribbons and pick one of its helpers, say the 6. Every selection of its helpers without the 6 has a partner, the same one with the 6. The partner has one helper more, so one of the two is added and the other taken away, and together they are 0.',
        'Only one selection has no partner: the 6 all alone, because without it nobody would be left. It is added. So each post with a ribbon counts exactly 1, however many it has. A post without any is in no selection.',
      ],
      use: 'When the helpers are few and the numbers large. The same counting works for anything that can be counted for all of a selection at once.',
      views: { table: { type: 'grid', label: 'how often each post is counted' } },
      *steps({ n, every }) {
        const seen = range(1, n + 1).filter((p) => every.some((d) => p % d === 0)), cols = seen.slice(0, MOST), masks = range(1, 2 ** every.length)
        const chosen = (m) => every.filter((_, i) => (m >> i) & 1), joined = (list) => list.reduce((x, d) => (x / common(x, d)) * d, 1)
        const left = [...masks.map((m) => { const l = chosen(m); return l.length === 3 ? 'all 3' : l.join(' ') }), 'sum'], rows = masks.map(() => cols.map(() => '')), sums = cols.map(() => 0), end = masks.length
        const draw = (tone) => ({ table: { rows: [...rows, sums], ...(cols.length && { top: cols }), left, tone } })
        let total = 0
        yield { at: 'start', say: seen.length ? `One column for each post with a ribbon${seen.length > MOST ? `, here the first ${MOST} of ${seen.length}` : ''}, one row for each selection of helpers. In the end each post should be counted once.` : 'No post gets a ribbon at all. Every selection will count 0.', vars: { total }, ...draw({}) }
        for (const [r, m] of masks.entries()) {
          const list = chosen(m), every1 = joined(list), many = Math.floor(n / every1), plus = list.length % 2 === 1
          total += plus ? many : -many
          const hit = cols.flatMap((p, c) => (p % every1 === 0 ? [c] : []))
          for (const c of hit) { rows[r][c] = plus ? '+1' : '-1'; sums[c] += plus ? 1 : -1 }
          const who = list.length === 1 ? `The ${list[0]} alone: ` : `${listed(list)} meet at the multiples of ${every1}. `
          yield { at: ['join', 'count'], say: `${who}${many ? `${list.length === 1 ? `${posts(many)}, add ${many}` : `That is ${posts(many)}. ${list.length === 2 ? `Both have added ${many === 1 ? 'it' : 'them'}, so take away ${many}` : `Added three times and taken back three times, so add ${many}`}`}. Sum ${total}.` : `None of them is on this road, so the sum stays ${total}.`}`, vars: { multiple: every1, sign: plus ? '+' : '-', total }, ...draw({ now: hit.map((c) => [r, c]), pair: hit.map((c) => [end, c]) }) }
        }
        yield { at: 'end', say: seen.length ? `Read the columns from top to bottom: every one adds up to 1. So the sum ${total} is the number of posts with a ribbon.` : 'Nothing was added and nothing taken away. The answer is 0.', vars: { total }, ...draw({ good: cols.map((_, c) => [end, c]) }) }
        return total
      },
      code: {
        python: `
from math import gcd

def posts_with_ribbon(n, every):
    total = 0                                #@ start
    for chosen in range(1, 1 << len(every)):
        multiple, sign = 1, -1
        for i, d in enumerate(every):
            if chosen >> i & 1 and multiple <= n:
                multiple = multiple // gcd(multiple, d) * d   #@ join
            if chosen >> i & 1:
                sign = -sign
        total += sign * (n // multiple)      #@ count
    return total                             #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

// The smallest number both divide, or n + 1 when it lies past the last post
function join(a, b, n) {
  const step = a / gcd(a, b);
  return step > Math.floor(n / b) ? n + 1 : step * b;
}

function postsWithRibbon(n, every) {
  let total = 0;                             //@ start
  for (let chosen = 1; chosen < 1 << every.length; chosen++) {
    let multiple = 1, sign = -1;
    for (let i = 0; i < every.length; i++) {
      if (!(chosen >> i & 1)) continue;
      if (multiple <= n) multiple = join(multiple, every[i], n);   //@ join
      sign = -sign;
    }
    total += sign * Math.floor(n / multiple);   //@ count
  }
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  // The smallest number both divide, or n + 1 when it lies past the last post
  static long join(long a, long b, long n) {
    long step = a / gcd(a, b);
    return step > n / b ? n + 1 : step * b;
  }

  static long postsWithRibbon(long n, int[] every) {
    long total = 0;                          //@ start
    for (int chosen = 1; chosen < 1 << every.length; chosen++) {
      long multiple = 1, sign = -1;
      for (int i = 0; i < every.length; i++) {
        if ((chosen >> i & 1) == 0) continue;
        if (multiple <= n) multiple = join(multiple, every[i], n);   //@ join
        sign = -sign;
      }
      total += sign * (n / multiple);        //@ count
    }
    return total;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long common(long long a, long long b) {
  return b == 0 ? a : common(b, a % b);
}

// The smallest number both divide, or n + 1 when it lies past the last post
long long join(long long a, long long b, long long n) {
  long long step = a / common(a, b);
  return step > n / b ? n + 1 : step * b;
}

long long postsWithRibbon(long long n, const vector<int>& every) {
  long long total = 0;                       //@ start
  int k = every.size();
  for (int chosen = 1; chosen < 1 << k; chosen++) {
    long long multiple = 1, sign = -1;
    for (int i = 0; i < k; i++) {
      if (!(chosen >> i & 1)) continue;
      if (multiple <= n) multiple = join(multiple, every[i], n);   //@ join
      sign = -sign;
    }
    total += sign * (n / multiple);          //@ count
  }
  return total;                              //@ end
}
`,
      },
    },
    {
      id: 'count-at-the-last-ribbon',
      name: 'Count each post at its last ribbon',
      time: 'O(2ᵏ · log n)', space: 'O(k)',
      cost: 'At most one call for each selection, with one greatest common divisor. As soon as the helpers of a call meet past the last post, all calls below it fall away, and often few are left.',
      idea: [
        'The helpers come one after the other. Count a post when it gets its last ribbon. For the 6 these are all its posts, minus those where the 10 or the 15 still ties one on later.',
        'How many are those? That is the same question again, only for the posts of the 6: which of them get a ribbon from a later helper? So the function calls itself, with the smallest number that the helpers so far all divide.',
        'If that number is larger than `n`, no post has all these ribbons. Then no further helper can change it, and the whole branch is left out.',
      ],
      right: 'Each post with a ribbon has exactly one last ribbon, so it is counted once and at one place. Within a call only the posts that all chosen helpers visit are looked at, and among these the same rule holds: a post belongs to its last helper. Leaving out a branch loses nothing, because more helpers never meet at more posts.',
      use: 'The better way as soon as the numbers are not tiny. With large numbers most selections meet too far out and are never made.',
      views: { road: { type: 'grid', label: 'posts from 1 to n' }, calls: { type: 'tree', label: 'where the helpers of a call meet' } },
      *steps({ n, every }) {
        const rows = inRows(n), cells = ['all'], kids = [[]], counted = [], done = [], cut = []
        let total = 0
        const draw = (tone, tree) => ({ road: { rows, tone: { good: spots(counted), ...Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, spots(v)])) } }, calls: { cells, kids, tone: { kept: done, bad: cut, ...tree } } })
        const last = every.length - 1
        yield { at: 'start', say: `Count each post where it gets its last ribbon. ${every.length > 1 ? `The helpers come in the order ${listed(every)}.` : 'There is only one helper here.'}`, vars: { total }, ...draw({}, { now: [0] }) }
        function* count(start, multiple, parent, who) {
          let sum = 0
          for (let i = start; i <= last; i++) {
            const d = every[i], step = multiple / common(multiple, d), names = [...who, d], together = step * d, id = cells.push(together) - 1
            kids[id] = []
            kids[parent].push(id)
            const label = names.length > 1 ? `${listed(names)}` : `The ${d}`
            if (together > n) {
              cut.push(id)
              yield { at: 'cut', say: `${label} ${names.length > 1 ? 'meet' : 'comes'} at ${together} first, past the last post ${n}. ${i < last ? 'Whoever joins them, there is nothing to count here' : 'There is nothing to count here'}.`, vars: { together, total }, ...draw({}, {}) }
              continue
            }
            const own = multiples(together, n), later = own.filter((p) => every.some((x, k) => k > i && p % x === 0)), alone = i === last && !who.length
            if (alone) total += own.length
            yield { at: 'take', say: `${label} ${names.length > 1 ? 'meet' : 'ties a ribbon'} at ${th(together)}. ${own.length === 1 ? 'That is 1 post' : `These are ${own.length}`}. ${i < last ? `Which of them get another one from ${listed(every.slice(i + 1), 'or')} later?` : `Nobody comes later, so ${own.length === 1 ? 'it counts' : 'all of them count'} here.${alone ? ` Total ${total}.` : ''}`}`, vars: { together, total }, ...draw({ now: own }, { now: [id] }) }
            const minus = i < last ? yield* count(i + 1, together, id, names) : 0
            sum += own.length - minus
            done.push(id)
            if (!who.length) { if (!alone) total += own.length - minus; counted.push(...own.filter((p) => !later.includes(p))) }
            if (i < last) yield { at: 'take', say: `Of ${own.length === 1 ? 'the one post' : `the ${own.length} posts`} at ${together}, ${minus} ${minus === 1 ? 'gets' : 'get'} a later ribbon. So ${own.length} - ${minus} = ${own.length - minus} ${own.length - minus === 1 ? 'has its' : 'have their'} last one here.${who.length ? '' : ` Total ${total}.`}`, vars: { together, total }, ...draw({ ...(who.length && { pair: own }), bad: who.length ? [] : later }, { now: [id] }) }
          }
          return sum
        }
        yield* count(0, 1, 0, [])
        yield { at: 'end', say: `All helpers have been here. ${total === 1 ? '1 post was' : `${total} posts were`} counted, each at its last ribbon.`, vars: { total }, ...draw({}, { good: [0] }) }
        return total
      },
      code: {
        python: `
from math import gcd

def posts_with_ribbon(n, every):
    def count(start, multiple):              #@ start
        total = 0
        for i in range(start, len(every)):
            step = multiple // gcd(multiple, every[i])
            if step > n // every[i]:
                continue                     #@ cut
            together = step * every[i]
            total += n // together - count(i + 1, together)   #@ take
        return total                         #@ end
    return count(0, 1)
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function postsWithRibbon(n, every) {
  function count(start, multiple) {          //@ start
    let total = 0;
    for (let i = start; i < every.length; i++) {
      const step = multiple / gcd(multiple, every[i]);
      if (step > Math.floor(n / every[i])) continue;   //@ cut
      const together = step * every[i];
      total += Math.floor(n / together) - count(i + 1, together);   //@ take
    }
    return total;                            //@ end
  }
  return count(0, 1);
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long count(long n, int[] every, int start, long multiple) {   //@ start
    long total = 0;
    for (int i = start; i < every.length; i++) {
      long step = multiple / gcd(multiple, every[i]);
      if (step > n / every[i]) continue;     //@ cut
      long together = step * every[i];
      total += n / together - count(n, every, i + 1, together);   //@ take
    }
    return total;                            //@ end
  }

  static long postsWithRibbon(long n, int[] every) {
    return count(n, every, 0, 1);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long common(long long a, long long b) {
  return b == 0 ? a : common(b, a % b);
}

long long visited(long long n, const vector<int>& every, size_t start, long long multiple) {   //@ start
  long long total = 0;
  for (size_t i = start; i < every.size(); i++) {
    long long step = multiple / common(multiple, every[i]);
    if (step > n / every[i]) continue;       //@ cut
    long long together = step * every[i];
    total += n / together - visited(n, every, i + 1, together);   //@ take
  }
  return total;                              //@ end
}

long long postsWithRibbon(long long n, const vector<int>& every) {
  return visited(n, every, 0, 1);
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the ribbons, not the posts',
      js: `
function postsWithRibbon(n, every) {
  return every.reduce((sum, d) => sum + Math.floor(n / d), 0);
}
`,
    },
    {
      name: 'Takes pairs back but forgets where three meet',
      js: `
function postsWithRibbon(n, every) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let total = 0;
  every.forEach((a, i) => {
    total += Math.floor(n / a);
    for (const b of every.slice(i + 1)) total -= Math.floor(n / (a / gcd(a, b) * b));
  });
  return total;
}
`,
    },
    {
      name: 'Lets helpers meet at the product of their numbers',
      js: `
function postsWithRibbon(n, every) {
  let total = 0;
  for (let chosen = 1; chosen < 1 << every.length; chosen++) {
    let product = 1, sign = -1;
    every.forEach((d, i) => { if (chosen >> i & 1) { product *= d; sign = -sign; } });
    total += sign * Math.floor(n / product);
  }
  return total;
}
`,
    },
    {
      name: 'Counts only posts with exactly one ribbon',
      js: `
function postsWithRibbon(n, every) {
  let count = 0;
  for (let post = 1; post <= Math.min(n, 1e6); post++) {
    if (every.filter((d) => post % d === 0).length === 1) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Ribbons counted instead of posts', text: 'Adding up `n / d` for all helpers counts a post once for each ribbon on it. That is only right when no two helpers ever meet on the road.', wrong: 'Counts the ribbons, not the posts', shows: { n: 12, every: [2, 3] } },
    { title: 'The correction stops too early', text: 'After the pairs are taken back, a post with three ribbons is at 3 - 3 = 0 and has disappeared. It has to be added again, and a post with four needs one more round.', wrong: 'Takes pairs back but forgets where three meet', shows: { n: 6, every: [1, 2, 3] } },
    { title: 'The product instead of the smallest common multiple', text: 'The 4 and the 6 meet at 12, not only at 24. The product is right only for numbers without a common factor.', wrong: 'Lets helpers meet at the product of their numbers', shows: { n: 12, every: [4, 6] } },
    { title: 'Multiplied before it is compared', text: 'A meeting point near a quadrillion times a billion is too large for 64 bits. It can come out as a small number, and then posts are counted that do not exist. Compare `step` with `n / d` first.' },
  ],
  questions: [
    { q: 'What is the inclusion-exclusion principle?', a: 'A way to count what lies in at least one of several groups. Add the sizes of the groups, take away what lies in two at once, add what lies in three at once, and so on with changing signs.' },
    { q: 'How do I count the numbers that none of the list divides?', a: 'Take the answer away from `n`. For the primes of a number that gives how many numbers share no factor with it.' },
    { q: 'Can I leave out some numbers of the list?', a: 'Yes, every number that is a multiple of a smaller one in the list, and of equal numbers all but one. With a 3 there, the 9 adds nothing. That halves the number of selections each time and never changes the answer.' },
    { q: 'What if the list has 100 numbers?', a: 'Then all selections are too many, unless the numbers are so large that few of them ever meet below `n`. The way with the last ribbon still works in that case. For a small `n`, marking the multiples in a list is better.' },
  ],
  related: ['count-numbers-without-common-factor', 'least-common-multiple-of-a-list', 'all-primes-up-to-n', 'how-many-divisors-has-every-number'],
}
