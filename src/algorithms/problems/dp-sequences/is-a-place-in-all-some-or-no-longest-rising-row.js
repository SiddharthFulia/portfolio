const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const lots = (n) => (n === 1 ? '1 lot' : `${n} lots`)
const cells = (row, places) => places.map((i) => [row, i])
// For each place the length of the longest rising selection that ends there.
function ranksOf(values) {
  const tails = []
  return values.map((v) => {
    let k = tails.findIndex((t) => t >= v)
    if (k < 0) k = tails.length
    tails[k] = v
    return k + 1
  })
}

export default {
  rank: 19015,
  title: 'Is a place in all, some or no longest rising row',
  also: ['elements in every longest increasing subsequence', 'critical elements of the LIS'],
  level: 'hard',
  sections: ['binary-search'],
  parts: { 'dp-sequences': 'increasing-subsequences' },
  tags: ['dynamic programming', 'binary search', 'counting'],
  topics: ['dp-lis'],
  about: 'You buy as many lots as you can, each dearer than the one before. Which ones must you buy, and which could you swap?',

  task: [
    'At an auction the lots are called one after the other, and you know beforehand what each of them will cost: `prices` holds the prices in this order. You have one rule. A lot you buy must cost more than the one you bought before it. Within this rule you want to buy as many lots as possible.',
    'Often there are several ways to reach this greatest number. Find out for each lot whether it belongs to all of these ways, to some of them, or to none.',
    'Return a text with one letter for each lot, in the order of the auction: `A` for all, `S` for some but not all, `N` for none.',
  ],
  call: {
    name: 'markLots',
    takes: { prices: { type: 'int[]', label: 'Prices in the order of the sale', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'string',
  },
  examples: [
    { in: { prices: [30, 70, 40, 50, 90, 20, 60] }, out: 'ANAASNS', why: 'You can buy four lots at most: 30, 40, 50 and then 90 or 60. The first three are in both ways, 90 and 60 in one each, 70 and 20 in none.' },
    { in: { prices: [40, 40, 60] }, out: 'SSA', why: 'Two lots at most, because 40 is not more than 40. You can take either of the two, but 60 always comes second.' },
    { in: { prices: [80, 50, 20] }, out: 'SSS', why: 'The prices only fall, so you can buy one lot. Each of the three will do.' },
  ],
  limits: [
    { is: '1 to 100,000 lots', so: 'Comparing each lot with all earlier ones takes 5 billion steps. Aim for a binary search for each lot.' },
    { is: 'Prices from 1 to 1,000,000,000', so: 'They fit into 32 bits. The number of ways doesn’t: it can have thousands of digits, so don’t count them.' },
  ],
  hints: [
    'Take one lot. How many can you buy at most if it is the last one you buy? And if it is the first one? What do the two numbers tell you together?',
    'Call the first of these numbers the rank of the lot. In a way with the greatest number the first lot has rank 1, the second rank 2, and so on. So how many lots of each rank does such a way contain?',
    'A lot belongs to all ways if it is the only one of its rank. But count only lots that belong to at least one of the ways.',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'prices, in the order of the auction' } },
    *steps({ prices }) {
      const draw = (say, tone = {}) => ({ say, prices: { cells: prices, tone } })
      yield draw('Seven lots with their prices. They are called from left to right.')
      yield draw('30, 70, 90 follows the rule: each lot costs more than the one before. That makes three.', { pair: [0, 1, 4] })
      yield draw('70, 40 does not. 40 is less than 70, and nobody calls a lot twice.', { bad: [1, 2] })
      yield draw('30, 40, 50, 90 makes four. More than four is not possible.', { good: [0, 2, 3, 4] })
      yield draw('30, 40, 50, 60 makes four as well, and there is no third way.', { good: [0, 2, 3, 6] })
      yield draw('30, 40 and 50 are in both ways: A. 90 and 60 are in one: S. 70 and 20 are in none: N.', { good: [0, 2, 3], pair: [4, 6], gone: [1, 5] })
    },
  },
  hidden: [
    { name: 'A single lot', in: { prices: [7] }, breaks: 'Code that looks at the lot before or after without asking whether there is one. The only way is to buy this lot.' },
    { name: 'Dearer every time', in: { prices: [1, 2, 3, 4, 5] }, breaks: 'Losing the first or the last lot on the way back. All five belong to the only way.' },
    { name: 'Always the same price', in: { prices: [5, 5, 5, 5] }, breaks: 'Searching for the first larger price and not for the first that is at least as large. You can buy just one of these.', catches: ['Lets the price stay the same'] },
    { name: 'A dead end with the same rank', in: { prices: [10, 60, 20, 30, 40] }, breaks: 'Counting 60 as a rival of 20. Both can be second, but nothing follows after 60, so 20 is in every way.', catches: ['Counts dead ends as rivals', 'Forgets to look for dead ends'] },
    { name: 'Two ways without a common lot', in: { prices: [50, 60, 10, 20] }, breaks: 'Finding one way and calling its lots the ones you need. Here 50, 60 and 10, 20 are equally good.', catches: ['Marks the first way it finds'] },
    { name: 'The same price before and after', in: { prices: [20, 10, 20, 30] }, breaks: 'Going by the price and not by the place. The first 20 is in no way, the second one is in the only way.', catches: ['Counts dead ends as rivals', 'Lets the price stay the same'] },
    { name: 'Lowest and highest price', in: { prices: [1, 1000000000, 1, 999999999, 1000000000] }, breaks: 'A border such as 999,999,999 for “no lot yet”. Here real prices lie at both ends of the range.', catches: ['Marks the first way it finds'] },
    { name: 'Pairs around a single lot', make: () => ({ prices: [...range(0, 1100).flatMap((k) => [2 * k + 2, 2 * k + 1]), 2201, ...range(0, 1100).flatMap((k) => [2 * k + 2203, 2 * k + 2202])] }), want: () => `${'S'.repeat(2200)}A${'S'.repeat(2200)}`, breaks: 'Counting the ways. There are 2 multiplied by itself 2,200 times, which even a floating-point number calls infinite.', catches: ['every-way', 'Counts the ways as numbers'] },
    { name: 'One sure lot, then pairs', make: () => ({ prices: [1, ...range(0, 1100).flatMap((k) => [2 * k + 3, 2 * k + 2])] }), want: () => `A${'S'.repeat(2200)}`, breaks: 'Ways up to a lot times ways from it on. Both the product and the number of all ways overflow, and then they seem to be equal.', catches: ['every-way', 'Counts the ways as numbers'] },
    { name: 'Largest size, by chance', make: 'random', size: 100000, breaks: 'Counting every lot of a rank. Most lots are dead ends here, and the longest ways have only some 600 of the 100,000.', catches: ['every-way', 'Counts dead ends as rivals', 'Forgets to look for dead ends'] },
    { name: 'Largest size, long ways', make: 'worst', size: 100000, breaks: 'Following each way on its own. About half of the lots are S, and the ways double with every four lots.', catches: ['every-way'] },
    { name: 'Largest size, prices fall', make: () => ({ prices: range(0, 100000).map((i) => 100000 - i) }), want: () => 'S'.repeat(100000), breaks: 'A way back that stops after the first useful lot. Here all 100,000 have rank 1 and each can be the only one you buy.', catches: ['every-way'] },
  ],
  random: (r, n = null) => ({ prices: n ? r.ints(n, 1, 1000000000) : r.ints(r.int(1, 8), 1, r.pick([3, 6, 9])) }),
  worst: (n) => ({ prices: range(0, n).map((i) => 10 * Math.floor(i / 4) + [1, 25, 4, 3][i % 4]) }),

  approaches: [
    {
      id: 'every-way',
      name: 'Go through every way to buy',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'If the prices only rise, every choice of lots follows the rule. With 40 lots that is over a million million ways.',
      idea: [
        'Buy any lot first, then try every later and dearer one as the next, and go on like this. So each way to buy is met once.',
        'Keep the greatest number of lots so far. For each way with this number, count one more for the lots in it. When a longer way turns up, all counts begin again at zero.',
        'In the end a lot with the count zero gets an N, one that was there every time an A, and the others an S.',
      ],
      right: 'This is the question itself, word for word. Every way that follows the rule has a first lot, a second one and so on, so it is built exactly once. The ways that are too short are thrown out as soon as a longer one is found, and the counts then speak only about the longest.',
      use: 'For up to about twenty lots, and to check a faster solution.',
      views: { lots: { type: 'grid', label: 'how many of the longest ways each lot is in' } },
      *steps({ prices }) {
        const n = prices.length, chosen = []
        let longest = 0, total = 0, through = Array(n).fill(0), met = 0
        const draw = (at, say, tone = {}, letters) => ({ at, say, vars: { longest, total }, lots: { rows: [prices, through, ...(letters ? [letters] : [])], top: range(0, n), left: ['price', 'ways', ...(letters ? ['letter'] : [])], tone } })
        yield draw('begin', 'No way is known yet. Begin with the first lot and add dearer ones as long as there are any.')
        function* grow(start) {
          for (let i = start; i < n; i++) {
            if (chosen.length && prices[i] <= prices[chosen.at(-1)]) continue
            chosen.push(i)
            met++
            const longer = chosen.length > longest
            if (longer) { longest = chosen.length; total = 0; through = Array(n).fill(0) }
            if (chosen.length === longest) {
              total++
              for (const k of chosen) through[k]++
              yield draw([...(longer ? ['longer'] : []), 'count'], `${spoken(chosen.map((k) => prices[k]))}: ${lots(longest)}. ${longer ? 'More than before, so all counts begin again.' : `As many as the best, so that is way number ${total}.`}`, { [longer ? 'now' : 'good']: cells(0, chosen), pair: cells(1, chosen) })
            }
            yield* grow(i + 1)
            chosen.pop()
          }
        }
        yield* grow(0)
        const letters = through.map((t) => (t === 0 ? 'N' : t === total ? 'A' : 'S'))
        yield draw('end', `${met} ways were tried, and ${total === 1 ? '1 has' : `${total} have`} ${lots(longest)}. A count of ${total} means all, 0 means none.`, { good: cells(2, range(0, n).filter((i) => letters[i] === 'A')), pair: cells(2, range(0, n).filter((i) => letters[i] === 'S')), gone: cells(2, range(0, n).filter((i) => letters[i] === 'N')) }, letters)
        return letters.join('')
      },
      code: {
        python: `
def mark_lots(prices):
    n = len(prices)
    longest, total, through = 0, 0, [0] * n            #@ begin
    chosen = []

    def grow(start):
        nonlocal longest, total, through
        for i in range(start, n):
            if chosen and prices[i] <= prices[chosen[-1]]:
                continue
            chosen.append(i)
            if len(chosen) > longest:
                longest, total, through = len(chosen), 0, [0] * n  #@ longer
            if len(chosen) == longest:
                total += 1                             #@ count
                for k in chosen:
                    through[k] += 1                    #@ count
            grow(i + 1)
            chosen.pop()

    grow(0)
    return "".join("N" if t == 0 else "A" if t == total else "S" for t in through)  #@ end
`,
        js: `
function markLots(prices) {
  const n = prices.length, chosen = [];
  let longest = 0, total = 0;                          //@ begin
  const through = new Array(n).fill(0);                //@ begin

  function grow(start) {
    for (let i = start; i < n; i++) {
      if (chosen.length && prices[i] <= prices[chosen[chosen.length - 1]]) continue;
      chosen.push(i);
      if (chosen.length > longest) {
        longest = chosen.length;                       //@ longer
        total = 0;                                     //@ longer
        through.fill(0);                               //@ longer
      }
      if (chosen.length === longest) {
        total++;                                       //@ count
        for (const k of chosen) through[k]++;          //@ count
      }
      grow(i + 1);
      chosen.pop();
    }
  }

  grow(0);
  return through.map((t) => (t === 0 ? 'N' : t === total ? 'A' : 'S')).join('');  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  int[] prices;
  int longest = 0;                                     //@ begin
  long total = 0;                                      //@ begin
  long[] through;
  List<Integer> chosen = new ArrayList<>();

  static String markLots(int[] prices) {
    Solution search = new Solution();
    search.prices = prices;
    search.through = new long[prices.length];          //@ begin
    search.grow(0);
    StringBuilder letters = new StringBuilder();
    for (long t : search.through) {
      letters.append(t == 0 ? 'N' : t == search.total ? 'A' : 'S');  //@ end
    }
    return letters.toString();                         //@ end
  }

  void grow(int start) {
    for (int i = start; i < prices.length; i++) {
      int size = chosen.size();
      if (size > 0 && prices[i] <= prices[chosen.get(size - 1)]) continue;
      chosen.add(i);
      if (chosen.size() > longest) {
        longest = chosen.size();                       //@ longer
        total = 0;                                     //@ longer
        Arrays.fill(through, 0);                       //@ longer
      }
      if (chosen.size() == longest) {
        total++;                                       //@ count
        for (int k : chosen) through[k]++;             //@ count
      }
      grow(i + 1);
      chosen.remove(chosen.size() - 1);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Search {
  const vector<int>& prices;
  vector<long long> through;
  size_t longest = 0;                                  //@ begin
  long long total = 0;                                 //@ begin
  vector<int> chosen;

  void grow(int start) {
    for (int i = start; i < (int)prices.size(); i++) {
      if (!chosen.empty() && prices[i] <= prices[chosen.back()]) continue;
      chosen.push_back(i);
      if (chosen.size() > longest) {
        longest = chosen.size();                       //@ longer
        total = 0;                                     //@ longer
        fill(through.begin(), through.end(), 0);       //@ longer
      }
      if (chosen.size() == longest) {
        total++;                                       //@ count
        for (int k : chosen) through[k]++;             //@ count
      }
      grow(i + 1);
      chosen.pop_back();
    }
  }
};

string markLots(vector<int> prices) {
  Search search{prices, vector<long long>(prices.size(), 0)};  //@ begin
  search.grow(0);
  string letters;
  for (long long t : search.through) {
    letters += t == 0 ? 'N' : t == search.total ? 'A' : 'S';  //@ end
  }
  return letters;                                      //@ end
}
`,
      },
    },
    {
      id: 'from-both-sides',
      name: 'Measure each lot from both sides',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two rounds with a binary search for each lot. For 100,000 lots that is about 3.4 million comparisons, then two walks along the list.',
      idea: [
        'Ask two things about each lot. How many can you buy at most if it is the last one? And how many if it is the first one? The lot itself is in both numbers, so together minus one they give the longest way that leads through it.',
        'If this falls short of the greatest number, the lot is in none of the best ways. For the others the first number is their position in the way: first, second, third and so on.',
        'Every best way has exactly one lot in each position. So a lot that is alone in its position is always bought. If there are several, they can stand in for each other.',
      ],
      right: 'The best part up to a lot and the best part from it on fit together, because the lot itself is the joint. So the sum minus one is really reached. Now take two useful lots in the same position. Each has a best way of its own, and a way holds only one lot per position, so neither is in all ways. A useful lot without a rival is in all of them, as every way has to fill this position.',
      use: 'When you also want to know how good the best way through a certain lot is, for example how much you lose if you insist on it.',
      views: { lots: { type: 'grid', label: 'most lots up to, and from, each lot' } },
      *steps({ prices }) {
        const n = prices.length, until = ranksOf(prices), after = ranksOf([...prices].reverse().map((p) => -p)).reverse()
        const longest = Math.max(...until), useful = (i) => until[i] + after[i] - 1 === longest
        const all = range(0, n), draw = (at, say, vars, left, right, tone, letters) => ({ at, say, vars, lots: { rows: [prices, until.map((u, i) => (i < left ? u : '')), after.map((a, i) => (i >= right ? a : '')), letters ?? all.map(() => '')], top: all, left: ['price', 'until', 'after', 'letter'], tone } })
        for (let i = 0; i < n; i++) {
          const before = all.findLast((j) => j < i && prices[j] < prices[i] && until[j] === until[i] - 1)
          yield draw([...(i ? [] : ['first']), 'search', 'rank'], before === undefined ? `${prices[i]} as the last lot: ${i ? 'nothing before it is cheaper' : 'nothing comes before it'}, so 1.` : `${prices[i]} as the last lot: the best you can have before it is ${lots(until[before])}, up to ${prices[before]}. With this one ${until[i]}.`, { longest: Math.max(...until.slice(0, i + 1)) }, i + 1, n, { now: [[0, i], [1, i]], pair: before === undefined ? [] : [[0, before], [1, before]] })
        }
        for (let i = n - 1; i >= 0; i--) {
          const next = all.find((j) => j > i && prices[j] > prices[i] && after[j] === after[i] - 1)
          yield draw([...(i < n - 1 ? [] : ['second']), 'search', 'rank'], next === undefined ? `${i === n - 1 ? 'Now backwards. ' : ''}${prices[i]} as the first lot: ${i < n - 1 ? 'nothing behind it is dearer' : 'nothing comes after it'}, so 1.` : `${prices[i]} as the first lot: behind it you can have ${lots(after[next])}, from ${prices[next]} on. With this one ${after[i]}.`, { longest }, n, i, { now: [[0, i], [2, i]], pair: next === undefined ? [] : [[0, next], [2, next]] })
        }
        const on = all.filter(useful), off = all.filter((i) => !useful(i)), some = off.length ? off[0] : on[0], letters = all.map((i) => (useful(i) ? '' : 'N'))
        yield draw('useful', `Add both and take 1 off. For ${prices[some]} that is ${until[some]} + ${after[some]} - 1 = ${until[some] + after[some] - 1}. ${off.length ? `Below ${longest} means N.` : `All lots reach ${longest}, so there is no N.`}`, { longest }, n, 0, { pair: [...cells(1, on), ...cells(2, on)], gone: off.flatMap((i) => [0, 1, 2, 3].map((r) => [r, i])) }, letters)
        for (const rank of range(1, longest + 1)) {
          const here = on.filter((i) => until[i] === rank)
          for (const i of here) letters[i] = here.length === 1 ? 'A' : 'S'
          yield draw('letter', here.length === 1 ? `Position ${rank}: only ${prices[here[0]]} is left for it, so every best way buys this lot. A.` : `Position ${rank}: ${spoken(here.map((i) => prices[i]))} can ${here.length === 2 ? 'both' : 'all'} fill it, and a way needs just one of them. S.`, { longest, rank }, n, 0, { [here.length === 1 ? 'good' : 'pair']: here.flatMap((i) => [[0, i], [1, i], [3, i]]), gone: off.flatMap((i) => [0, 1, 2, 3].map((r) => [r, i])) }, [...letters])
        }
        return letters.join('')
      },
      code: {
        python: `
from bisect import bisect_left

def most_until(values):
    tails, ranks = [], []
    for value in values:
        k = bisect_left(tails, value)                  #@ search
        if k == len(tails):
            tails.append(value)
        else:
            tails[k] = value
        ranks.append(k + 1)                            #@ rank
    return ranks

def mark_lots(prices):
    until = most_until(prices)                         #@ first
    after = most_until([-p for p in reversed(prices)])[::-1]  #@ second
    longest = max(until)
    rivals = [0] * (longest + 1)
    for u, a in zip(until, after):
        if u + a - 1 == longest:                       #@ useful
            rivals[u] += 1
    letters = []
    for u, a in zip(until, after):
        if u + a - 1 < longest:
            letters.append("N")
        else:
            letters.append("A" if rivals[u] == 1 else "S")  #@ letter
    return "".join(letters)
`,
        js: `
function mostUntil(values) {
  const tails = [], ranks = [];
  for (const value of values) {
    let low = 0, high = tails.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (tails[mid] < value) low = mid + 1;           //@ search
      else high = mid;                                 //@ search
    }
    tails[low] = value;
    ranks.push(low + 1);                               //@ rank
  }
  return ranks;
}

function markLots(prices) {
  const until = mostUntil(prices);                     //@ first
  const after = mostUntil(prices.map((p) => -p).reverse()).reverse();  //@ second
  let longest = 0;
  for (const u of until) if (u > longest) longest = u;
  const rivals = new Array(longest + 1).fill(0);
  for (let i = 0; i < prices.length; i++) {
    if (until[i] + after[i] - 1 === longest) rivals[until[i]]++;  //@ useful
  }
  let letters = '';
  for (let i = 0; i < prices.length; i++) {
    if (until[i] + after[i] - 1 < longest) letters += 'N';
    else letters += rivals[until[i]] === 1 ? 'A' : 'S';  //@ letter
  }
  return letters;
}
`,
        java: `
class Solution {
  static int[] mostUntil(int[] values) {
    int n = values.length, size = 0;
    int[] tails = new int[n], ranks = new int[n];
    for (int i = 0; i < n; i++) {
      int low = 0, high = size;
      while (low < high) {
        int mid = (low + high) / 2;
        if (tails[mid] < values[i]) low = mid + 1;     //@ search
        else high = mid;                               //@ search
      }
      tails[low] = values[i];
      if (low == size) size++;
      ranks[i] = low + 1;                              //@ rank
    }
    return ranks;
  }

  static String markLots(int[] prices) {
    int n = prices.length, longest = 0;
    int[] back = new int[n];
    for (int i = 0; i < n; i++) back[i] = -prices[n - 1 - i];
    int[] until = mostUntil(prices);                   //@ first
    int[] after = mostUntil(back);                     //@ second
    for (int u : until) longest = Math.max(longest, u);
    int[] rivals = new int[longest + 1];
    for (int i = 0; i < n; i++) {
      if (until[i] + after[n - 1 - i] - 1 == longest) rivals[until[i]]++;  //@ useful
    }
    StringBuilder letters = new StringBuilder();
    for (int i = 0; i < n; i++) {
      if (until[i] + after[n - 1 - i] - 1 < longest) letters.append('N');
      else letters.append(rivals[until[i]] == 1 ? 'A' : 'S');  //@ letter
    }
    return letters.toString();
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> mostUntil(const vector<int>& values) {
  vector<int> tails, ranks;
  for (int value : values) {
    auto spot = lower_bound(tails.begin(), tails.end(), value);  //@ search
    int k = spot - tails.begin();
    if (spot == tails.end()) tails.push_back(value);
    else *spot = value;
    ranks.push_back(k + 1);                            //@ rank
  }
  return ranks;
}

string markLots(vector<int> prices) {
  int n = prices.size();
  vector<int> back(n);
  for (int i = 0; i < n; i++) back[i] = -prices[n - 1 - i];
  vector<int> until = mostUntil(prices);               //@ first
  vector<int> after = mostUntil(back);                 //@ second
  int longest = *max_element(until.begin(), until.end());
  vector<int> rivals(longest + 1, 0);
  for (int i = 0; i < n; i++) {
    if (until[i] + after[n - 1 - i] - 1 == longest) rivals[until[i]]++;  //@ useful
  }
  string letters;
  for (int i = 0; i < n; i++) {
    if (until[i] + after[n - 1 - i] - 1 < longest) letters += 'N';
    else letters += rivals[until[i]] == 1 ? 'A' : 'S';  //@ letter
  }
  return letters;
}
`,
      },
    },
    {
      id: 'walk-back',
      name: 'Find the ranks, then walk back once',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One binary search for each lot on the way there. The way back needs a single comparison per lot, so the second half costs only n steps.',
      idea: [
        'Give each lot its rank: how many you can buy at most if it is the last one. A best way takes one lot of rank 1, then one of rank 2, and so on up to the greatest rank.',
        'Now go back from the end. A lot of the greatest rank is useful, because it can close a best way. Any other lot is useful if a useful one of the next rank comes later and costs more.',
        'For that question one number per rank is enough, the highest price of its useful lots so far. Count the useful lots of each rank on the way. One means A, more mean S.',
      ],
      right: 'In a best way the ranks go up by exactly one, or the way could be made longer. So a useful lot needs a useful one of the next rank behind it, and having one is also enough. Which price to keep? Of two lots with the same rank the later one never costs more, otherwise it could follow the earlier one and its rank would be higher. So on the way back the price met last is the highest, and it replaces the older one.',
      use: 'When only the letters matter. The list is read once forwards and once backwards, and nothing has to be turned around.',
      views: { lots: { type: 'grid', label: 'the lots' }, ranks: { type: 'grid', label: 'for each rank' } },
      *steps({ prices }) {
        const n = prices.length, all = range(0, n), rank = [], final = ranksOf(prices), longest = Math.max(...final)
        const tails = Array(longest).fill(''), highest = Array(longest).fill(''), count = Array(longest).fill(0), letters = all.map(() => '')
        const draw = (at, say, vars, lotTone, rankTone, back) => ({ at, say, vars, lots: { rows: [prices, all.map((i) => rank[i] ?? ''), [...letters]], top: all, left: ['price', 'rank', 'letter'], tone: lotTone }, ranks: { rows: back ? [[...highest], [...count]] : [[...tails]], top: range(1, longest + 1), left: back ? ['highest', 'count'] : ['tails'], tone: rankTone } })
        for (let i = 0; i < n; i++) {
          const r = final[i], old = tails[r - 1]
          rank[i] = r
          tails[r - 1] = prices[i]
          const why = r === 1 ? `${i ? 'no lot before it is cheaper' : 'nothing comes before it'}, so its rank is 1.` : `${r - 1 === 1 ? 'one lot' : `${r - 1} lots`} can end at ${tails[r - 2]}, which is cheaper. So its rank is ${r}.`
          yield draw(['search', 'rank'], `${prices[i]}: ${why}${old !== '' && old !== prices[i] ? ` It is a cheaper end than ${old}.` : ''}`, { i }, { now: [[0, i], [1, i]] }, { now: [[0, r - 1]], pair: r > 1 ? [[0, r - 2]] : [] }, false)
        }
        for (let i = n - 1; i >= 0; i--) {
          const r = final[i], next = r < longest ? highest[r] : null, useful = next === null || (next !== '' && prices[i] < next)
          if (useful) { highest[r - 1] = prices[i]; count[r - 1]++ }
          else letters[i] = 'N'
          const say = next === null ? `${i === n - 1 ? 'Back from the end. ' : ''}${prices[i]} has rank ${r}, the greatest. It can close a best way, so it is useful.`
            : next === '' ? `${prices[i]} has rank ${r}. No useful lot of rank ${r + 1} comes behind it, so it leads nowhere: N.`
              : useful ? `${prices[i]} has rank ${r}. A useful lot of rank ${r + 1} for ${next} comes later and costs more, so ${prices[i]} is useful.`
                : `${prices[i]} has rank ${r}. The highest useful price of rank ${r + 1} behind it is ${next}, not more than ${prices[i]}: N.`
          yield draw(['check', ...(useful ? ['useful'] : [])], say, { i }, { [useful ? 'good' : 'bad']: [[0, i], [1, i]], gone: all.filter((k) => letters[k] && k !== i).map((k) => [0, k]) }, { pair: r < longest ? [[0, r]] : [], now: useful ? [[0, r - 1], [1, r - 1]] : [] }, true)
        }
        for (const i of all) if (!letters[i]) letters[i] = count[final[i] - 1] === 1 ? 'A' : 'S'
        const alone = range(0, longest).filter((r) => count[r] === 1), shared = range(0, longest).filter((r) => count[r] > 1)
        const of = (letter) => cells(2, all.filter((i) => letters[i] === letter))
        yield draw('letter', `${alone.length ? `${alone.length === 1 ? `Rank ${alone[0] + 1} has one useful lot` : `Ranks ${spoken(alone.map((r) => r + 1))} have one useful lot each`}: A.` : 'No rank has a single useful lot, so there is no A.'} ${shared.length ? `${shared.length === 1 ? `Rank ${shared[0] + 1} has` : `Ranks ${spoken(shared.map((r) => r + 1))} have`} several: S.` : 'No rank has several.'}`, {}, { good: of('A'), pair: of('S'), gone: of('N') }, { good: cells(1, alone), pair: cells(1, shared) }, true)
        return letters.join('')
      },
      code: {
        python: `
from bisect import bisect_left

def mark_lots(prices):
    tails, ranks = [], []
    for price in prices:
        k = bisect_left(tails, price)                  #@ search
        if k == len(tails):
            tails.append(price)
        else:
            tails[k] = price
        ranks.append(k)                                #@ rank

    longest = len(tails)
    highest, count = [0] * longest, [0] * longest
    letters = ["N"] * len(prices)
    for i in range(len(prices) - 1, -1, -1):
        k = ranks[i]
        if k == longest - 1 or prices[i] < highest[k + 1]:  #@ check
            highest[k] = prices[i]                     #@ useful
            count[k] += 1                              #@ useful
            letters[i] = "S"                           #@ useful
    for i, k in enumerate(ranks):
        if letters[i] == "S" and count[k] == 1:        #@ letter
            letters[i] = "A"                           #@ letter
    return "".join(letters)
`,
        js: `
function markLots(prices) {
  const tails = [], ranks = [];
  for (const price of prices) {
    let low = 0, high = tails.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (tails[mid] < price) low = mid + 1;           //@ search
      else high = mid;                                 //@ search
    }
    tails[low] = price;
    ranks.push(low);                                   //@ rank
  }

  const longest = tails.length;
  const highest = new Array(longest).fill(0), count = new Array(longest).fill(0);
  const letters = new Array(prices.length).fill('N');
  for (let i = prices.length - 1; i >= 0; i--) {
    const k = ranks[i];
    if (k === longest - 1 || prices[i] < highest[k + 1]) {  //@ check
      highest[k] = prices[i];                          //@ useful
      count[k]++;                                      //@ useful
      letters[i] = 'S';                                //@ useful
    }
  }
  for (let i = 0; i < prices.length; i++) {
    if (letters[i] === 'S' && count[ranks[i]] === 1) letters[i] = 'A';  //@ letter
  }
  return letters.join('');
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static String markLots(int[] prices) {
    int n = prices.length, longest = 0;
    int[] tails = new int[n], ranks = new int[n];
    for (int i = 0; i < n; i++) {
      int low = 0, high = longest;
      while (low < high) {
        int mid = (low + high) / 2;
        if (tails[mid] < prices[i]) low = mid + 1;     //@ search
        else high = mid;                               //@ search
      }
      tails[low] = prices[i];
      if (low == longest) longest++;
      ranks[i] = low;                                  //@ rank
    }

    int[] highest = new int[longest], count = new int[longest];
    char[] letters = new char[n];
    Arrays.fill(letters, 'N');
    for (int i = n - 1; i >= 0; i--) {
      int k = ranks[i];
      if (k == longest - 1 || prices[i] < highest[k + 1]) {  //@ check
        highest[k] = prices[i];                        //@ useful
        count[k]++;                                    //@ useful
        letters[i] = 'S';                              //@ useful
      }
    }
    for (int i = 0; i < n; i++) {
      if (letters[i] == 'S' && count[ranks[i]] == 1) letters[i] = 'A';  //@ letter
    }
    return new String(letters);
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string markLots(vector<int> prices) {
  int n = prices.size();
  vector<int> tails, ranks;
  for (int price : prices) {
    auto spot = lower_bound(tails.begin(), tails.end(), price);  //@ search
    ranks.push_back(spot - tails.begin());             //@ rank
    if (spot == tails.end()) tails.push_back(price);
    else *spot = price;
  }

  int longest = tails.size();
  vector<int> highest(longest, 0), total(longest, 0);
  string letters(n, 'N');
  for (int i = n - 1; i >= 0; i--) {
    int k = ranks[i];
    if (k == longest - 1 || prices[i] < highest[k + 1]) {  //@ check
      highest[k] = prices[i];                          //@ useful
      total[k]++;                                      //@ useful
      letters[i] = 'S';                                //@ useful
    }
  }
  for (int i = 0; i < n; i++) {
    if (letters[i] == 'S' && total[ranks[i]] == 1) letters[i] = 'A';  //@ letter
  }
  return letters;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Marks the first way it finds',
      js: `
function markLots(prices) {
  const n = prices.length, size = [], before = [];
  let last = 0;
  for (let i = 0; i < n; i++) {
    size[i] = 1;
    before[i] = -1;
    for (let j = 0; j < i; j++) {
      if (prices[j] < prices[i] && size[j] + 1 > size[i]) { size[i] = size[j] + 1; before[i] = j; }
    }
    if (size[i] > size[last]) last = i;
  }
  const letters = new Array(n).fill('N');
  for (let i = last; i >= 0; i = before[i]) letters[i] = 'A';
  return letters.join('');
}
`,
    },
    {
      name: 'Counts dead ends as rivals',
      js: `
function markLots(prices) {
  const tails = [], ranks = [], count = [], highest = [];
  for (const price of prices) {
    let k = 0;
    while (k < tails.length && tails[k] < price) k++;
    tails[k] = price;
    ranks.push(k);
    count[k] = (count[k] || 0) + 1;
  }
  let letters = '';
  for (let i = prices.length - 1; i >= 0; i--) {
    const k = ranks[i];
    const useful = k === tails.length - 1 || prices[i] < (highest[k + 1] || 0);
    if (useful) highest[k] = prices[i];
    letters = (useful ? (count[k] === 1 ? 'A' : 'S') : 'N') + letters;
  }
  return letters;
}
`,
    },
    {
      name: 'Forgets to look for dead ends',
      js: `
function markLots(prices) {
  const tails = [], ranks = [], count = [];
  for (const price of prices) {
    let k = 0;
    while (k < tails.length && tails[k] < price) k++;
    tails[k] = price;
    ranks.push(k);
    count[k] = (count[k] || 0) + 1;
  }
  return ranks.map((k) => (count[k] === 1 ? 'A' : 'S')).join('');
}
`,
    },
    {
      name: 'Lets the price stay the same',
      js: `
function markLots(prices) {
  const tails = [], ranks = [];
  for (const price of prices) {
    let low = 0, high = tails.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (tails[mid] <= price) low = mid + 1;
      else high = mid;
    }
    tails[low] = price;
    ranks.push(low);
  }
  const highest = [], count = new Array(tails.length).fill(0), letters = new Array(prices.length).fill('N');
  for (let i = prices.length - 1; i >= 0; i--) {
    const k = ranks[i];
    if (k === tails.length - 1 || prices[i] <= (highest[k + 1] || 0)) { highest[k] = prices[i]; count[k]++; letters[i] = 'S'; }
  }
  return letters.map((l, i) => (l === 'S' && count[ranks[i]] === 1 ? 'A' : l)).join('');
}
`,
    },
    {
      name: 'Counts the ways as numbers',
      why: 'With few lots the formula is right. It takes about a thousand pairs until the numbers overflow.',
      js: `
function markLots(prices) {
  const n = prices.length;
  const side = (rises) => {
    const size = new Array(n).fill(1), ways = new Array(n).fill(1);
    for (let a = 0; a < n; a++) {
      const i = rises ? a : n - 1 - a;
      for (let b = 0; b < a; b++) {
        const j = rises ? b : n - 1 - b;
        if (rises ? prices[j] >= prices[i] : prices[j] <= prices[i]) continue;
        if (size[j] + 1 > size[i]) { size[i] = size[j] + 1; ways[i] = ways[j]; }
        else if (size[j] + 1 === size[i]) ways[i] += ways[j];
      }
    }
    return [size, ways];
  };
  const [until, waysIn] = side(true), [after, waysOut] = side(false);
  let longest = 0, total = 0;
  for (const u of until) if (u > longest) longest = u;
  for (let i = 0; i < n; i++) if (until[i] === longest) total += waysIn[i];
  return prices.map((_, i) => (until[i] + after[i] - 1 < longest ? 'N' : waysIn[i] * waysOut[i] === total ? 'A' : 'S')).join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Finding one way and marking it', text: 'The usual code for the longest rising selection gives you one of them. Its lots belong to this way, but nothing says that there is no other one.', wrong: 'Marks the first way it finds', shows: { prices: [80, 50, 20] } },
    { title: 'Counting lots that lead nowhere', text: 'Two lots can have the same rank although only one of them is ever used. Whoever counts both writes an S where an A belongs. So first sort out the lots that are in no best way.', wrong: 'Counts dead ends as rivals', shows: { prices: [10, 60, 20, 30, 40] } },
    { title: 'Counting the ways', text: 'Ways up to a lot times ways from it on, compared with all ways: that is a right formula, but the numbers get far too long. Working with remainders helps with the size, but then two different counts can look equal.' },
    { title: 'Mixing up “at least” and “more”', text: 'The binary search has to stop at the first price that is at least as high as the new one. If it goes past equal prices, a lot may follow another one that costs the same.', wrong: 'Lets the price stay the same', shows: { prices: [40, 40, 60] } },
  ],
  questions: [
    { q: 'Is there always a lot with an A?', a: 'No. With 50, 60, 10, 20 there are two best ways that have no lot in common, and all four get an S. An A needs a rank for which only one useful lot is left.' },
    { q: 'Why are equal ranks enough to make lots rivals?', a: 'Because each useful lot has a best way of its own, and a way has just one lot of each rank. So the best way of the one leaves out the other. That makes both an S, even if the two ways have nothing else in common.' },
    { q: 'What if a lot may cost the same as the one before?', a: 'Then the search looks for the first price that is higher, and the way back also accepts an equal price. Two characters change in the code, `<` becomes `<=` in both places.' },
    { q: 'Can I find the ranks without a binary search?', a: 'Yes, with a Fenwick tree over the sorted prices that holds the best rank below each price. It costs O(n log n) as well. You need it as soon as the rule also limits how much dearer the next lot may be.' },
    { q: 'How do I find a lot whose loss hurts?', a: 'Exactly the lots with an A. If one of them is withdrawn, every best way loses a lot, and the greatest number falls by one. If a lot with S or N is withdrawn, it stays the same.' },
  ],
  related: ['how-many-longest-rising-selections', 'write-out-a-longest-rising-row', 'longest-increasing-subsequence', 'piles-in-a-game-of-patience'],
}
