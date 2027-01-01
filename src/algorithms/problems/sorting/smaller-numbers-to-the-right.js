const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const days = (n) => (n === 1 ? '1 day' : `${n} days`)

export default {
  rank: 230,
  title: 'How many smaller numbers follow',
  known: ['Lehmer code', 'inversion table'],
  also: ['count of smaller numbers after self', 'count smaller elements to the right'],
  level: 'hard',
  sections: ['range-queries', 'offline-methods'],
  tags: ['divide and conquer', 'fenwick tree', 'coordinate compression', 'binary search', 'sorting'],
  topics: ['fenwick-trees', 'divide-conquer', 'sorting', 'segment-trees', 'balanced-trees'],
  about: 'Say for every number of a list how many of the numbers behind it are smaller, without looking at each pair.',

  task: [
    'Somebody has noted the price of a flight on each day, in the list `prices`. Looking back, every day raises the same question: on how many of the later days was the flight cheaper?',
    'Return a list with one number for each day, in the order of the days. A later day with the same price is not cheaper. For the last day the answer is always 0. Prices below 0 can occur, they stand for a voucher.',
  ],
  call: {
    name: 'cheaperLater',
    takes: { prices: { type: 'int[]', label: 'Prices, day by day', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { prices: [6, 2, 8, 2, 5, 3] }, out: [4, 0, 3, 0, 1, 0], why: 'After the 6 come 2, 2, 5 and 3, that is four. After the first 2 there is another 2, but nothing smaller.' },
    { in: { prices: [-1, -4, 0, -4] }, out: [2, 0, 1, 0], why: '-4 is less than -1, and it comes twice. The 0 has only the last -4 behind it.' },
    { in: { prices: [3, 7, 10, 7] }, out: [0, 0, 1, 0], why: 'After the first 7 comes another 7, which is not smaller. Only the 10 is followed by something smaller.' },
  ],
  limits: [
    { is: '0 to 100,000 days', so: 'Looking at every later day for each day takes 5 billion comparisons.' },
    { is: 'Prices from -1,000,000,000 to 1,000,000,000', so: 'Too many possible values for a counter each. Only the order of the prices matters, so ranks do.' },
  ],
  hints: [
    'Go through the days from the last to the first. Then everything behind a day has been seen already when you reach it.',
    'What you have seen should answer one question quickly: how many of you are smaller than this price? If it is kept in order, a binary search finds the answer. What does putting a new price in cost?',
    'Two ways avoid moving things: count smaller prices by blocks of ranks, or sort by halves and count while the halves are merged. For the second one a price has to know its day.',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'prices' }, answer: { type: 'row', label: 'cheaper days later', index: false } },
    *steps({ prices }) {
      const out = [4, 0, 3, 0, 1, 0]
      const draw = (say, tone, known = 0) => ({ say, vars: {}, prices: { cells: prices, tone }, answer: { cells: out.map((x, i) => (i < known ? x : null)), tone: known ? { good: known > 1 ? range(0, 6) : [0] } : {} } })
      yield draw('Six days with their prices. For every day, look at what comes after it.', {})
      yield draw('After the 6 the flight was cheaper on four days: 2, 2, 5 and 3. So the first answer is 4.', { now: [0], good: [1, 3, 4, 5] }, 1)
      yield draw('The 8 does not count for it. It comes later, but it is dearer.', { now: [0], bad: [2] }, 1)
      yield draw('For the 8 the 6 does not count either. It is smaller, but it came before.', { now: [2], bad: [0] }, 1)
      yield draw('The first 2 is followed by another 2. The same price is not cheaper, so the answer there is 0.', { now: [1], bad: [3] }, 1)
      yield draw('Asked for is the whole list of answers, one below each day.', {}, 6)
    },
  },
  cases: [
    { name: 'No days', in: { prices: [] } },
    { name: 'One day', in: { prices: [12] } },
    { name: 'Cheaper every day', in: { prices: [9, 7, 5, 4, 1] } },
    { name: 'Dearer every day', in: { prices: [1, 4, 5, 7, 9] } },
    { name: 'Always the same price', in: { prices: [5, 5, 5, 5] } },
    { name: 'A dearer day in between', in: { prices: [5, 1, 9, 2, 8, 3] } },
    { name: 'All smaller ones in the right half', in: { prices: [6, 7, 8, 9, 1, 2, 3, 4] } },
    { name: 'Smallest and largest prices', in: { prices: [1000000000, -1000000000, 0, 1000000000, -1000000000] } },
  ],
  large: [1000, 50000, 100000],
  random(r, n = r.int(0, 8)) { const most = n > 8 ? 1000000000 : r.pick([3, 9, 60]); return { prices: r.ints(n, r.chance(0.6) ? 0 : -most, most) } },
  worst: (n) => ({ prices: Array.from({ length: n }, (_, i) => n - i) }),

  approaches: [
    {
      id: 'look-at-all-behind',
      name: 'Look at everything behind each day',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first day looks at n − 1 others, the second at n − 2, and so on. Apart from the answers nothing is stored.',
      idea: ['For each day walk through all later days and count those with a smaller price. Then go on to the next day and start counting from 0 again, although nearly the same days are looked at once more.'],
      right: 'It does literally what is asked. Every later day is compared once with the day in question, and it is counted exactly when its price is smaller.',
      use: 'Fine for a year of prices. Write it first in any case: the faster ways are easy to get wrong by one, and this one tells you.',
      views: { prices: { type: 'row', label: 'prices' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ prices }) {
        const n = prices.length, answer = prices.map(() => null)
        yield { at: 'begin', say: n ? 'Looked for: how many later days were cheaper, for every day. Start with the first day and look at all behind it.' : 'No days, so there are no answers.', vars: {}, prices: { cells: prices }, answer: { cells: answer } }
        for (let i = 0; i < n; i++) {
          const less = range(i + 1, n).filter((j) => prices[j] < prices[i]), rest = n - 1 - i
          answer[i] = less.length
          yield { at: less.length ? ['look', 'count'] : 'look', say: !rest ? `Nothing comes after ${prices[i]}. The answer is 0.` : `Compare ${prices[i]} with the ${rest === 1 ? 'one price' : `${rest} prices`} behind it. ${less.length ? `Smaller ${less.length === 1 ? 'is' : 'are'} ${words(less.map((j) => prices[j]))}, that makes ${less.length}` : 'None is smaller'}.`, vars: { i, count: less.length }, prices: { cells: prices, at: { i }, tone: { gone: range(0, i), now: [i], pair: less } }, answer: { cells: answer, tone: { good: [i] } } }
        }
        yield { at: 'end', say: `Each pair of days was compared once, ${(n * (n - 1)) / 2} in all.`, vars: {}, prices: { cells: prices }, answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def cheaper_later(prices):
    answer = [0] * len(prices)                   #@ begin
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):      #@ look
            if prices[j] < prices[i]:            #@ look
                answer[i] += 1                   #@ count
    return answer                                #@ end
`,
        js: `
function cheaperLater(prices) {
  const answer = [];                             //@ begin
  for (let i = 0; i < prices.length; i++) {
    let count = 0;
    for (let j = i + 1; j < prices.length; j++) {   //@ look
      if (prices[j] < prices[i]) count++;        //@ look count
    }
    answer.push(count);
  }
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] cheaperLater(int[] prices) {
    int[] answer = new int[prices.length];       //@ begin
    for (int i = 0; i < prices.length; i++) {
      for (int j = i + 1; j < prices.length; j++) {   //@ look
        if (prices[j] < prices[i]) answer[i]++;  //@ look count
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> cheaperLater(const vector<int>& prices) {
  int n = prices.size();
  vector<int> answer(n);                         //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {            //@ look
      if (prices[j] < prices[i]) answer[i]++;    //@ look count
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'sorted-list-of-later-days',
      name: 'Keep the later prices in a sorted list',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Finding the place takes about 17 looks. Putting a price in moves all larger ones by one, and that can be the whole list. Moving a block is quick, but it still grows with n, for each of n days.',
      idea: [
        'Walk from the last day to the first and keep all prices seen so far in a sorted list. When a day is reached, this list holds exactly the prices of the later days.',
        'A binary search finds the first place that is not smaller than the price of the day. The number of that place is the number of smaller ones before it, which is the answer. Then put the price in at this place, so that the list stays sorted.',
      ],
      right: 'The list is sorted, so all smaller prices stand in front of the place that was found, and none behind it. Equal prices are not in front of it, because the search stops at the first one that is not smaller. And the price goes in only after the question, so a day never counts itself.',
      use: 'A good middle way when the language has a binary search and lists that move blocks fast. In Python this is `bisect`, and it is quick enough up to about 100,000 prices.',
      views: { prices: { type: 'row', label: 'prices' }, later: { type: 'row', label: 'later prices, sorted' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ prices }) {
        const n = prices.length, later = [], answer = prices.map(() => null)
        yield { at: 'begin', say: n ? 'Looked for: how many later days were cheaper. In a sorted list these stand together at the front. Go from the end, so that the list holds only later days.' : 'No days, so there are no answers.', vars: {}, prices: { cells: prices }, later: { cells: later }, answer: { cells: answer } }
        for (let i = n - 1; i >= 0; i--) {
          const x = prices[i]
          let place = 0
          while (place < later.length && later[place] < x) place++
          answer[i] = place
          yield { at: 'search', say: !later.length ? `${x} is the last price. Nothing comes later, so the answer is 0.` : place === later.length ? `${later.length === 1 ? 'The only later price is' : `All ${later.length} later prices are`} smaller than ${x}. The answer is ${place}.` : place ? `The first later price that is not smaller than ${x} is the ${later[place]} at place ${place}. So ${place} ${place === 1 ? 'is' : 'are'} smaller.` : `Already the ${later[0]} at place 0 is not smaller than ${x}. The answer is 0.`, vars: { i, x, place }, prices: { cells: prices, at: { i }, tone: { now: [i], kept: range(i + 1, n) } }, later: { cells: later, at: { place }, tone: { pair: range(0, place) } }, answer: { cells: answer, tone: { good: [i] } } }
          const moved = later.length - place
          later.splice(place, 0, x)
          yield { at: 'insert', say: moved ? `Put ${x} in at place ${place}. ${moved === 1 ? 'One price has' : `${moved} prices have`} to move to the right.` : `Put ${x} in at the end. Nothing has to move.`, vars: { i, x, place }, later: { cells: later, tone: { now: [place], gone: range(place + 1, later.length) } } }
        }
        yield { at: 'end', say: n ? 'The first day has its answer too.' : 'The answer is the empty list.', vars: {}, prices: { cells: prices }, later: { cells: later }, answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
from bisect import bisect_left

def cheaper_later(prices):
    later = []                                   #@ begin
    answer = [0] * len(prices)                   #@ begin
    for i in range(len(prices) - 1, -1, -1):
        place = bisect_left(later, prices[i])    #@ search
        answer[i] = place                        #@ search
        later.insert(place, prices[i])           #@ insert
    return answer                                #@ end
`,
        js: `
function cheaperLater(prices) {
  const later = [], answer = Array(prices.length).fill(0);   //@ begin
  for (let i = prices.length - 1; i >= 0; i--) {
    let place = 0, end = later.length;
    while (place < end) {                        //@ search
      const middle = (place + end) >> 1;
      if (later[middle] < prices[i]) place = middle + 1;   //@ search
      else end = middle;
    }
    answer[i] = place;                           //@ search
    later.splice(place, 0, prices[i]);           //@ insert
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cheaperLater(int[] prices) {
    List<Integer> later = new ArrayList<>();     //@ begin
    int[] answer = new int[prices.length];       //@ begin
    for (int i = prices.length - 1; i >= 0; i--) {
      int place = 0, end = later.size();
      while (place < end) {                      //@ search
        int middle = (place + end) / 2;
        if (later.get(middle) < prices[i]) place = middle + 1;   //@ search
        else end = middle;
      }
      answer[i] = place;                         //@ search
      later.add(place, prices[i]);               //@ insert
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cheaperLater(const vector<int>& prices) {
  vector<int> later;                             //@ begin
  vector<int> answer(prices.size());             //@ begin
  for (int i = (int)prices.size() - 1; i >= 0; i--) {
    auto place = lower_bound(later.begin(), later.end(), prices[i]);   //@ search
    answer[i] = place - later.begin();           //@ search
    later.insert(place, prices[i]);              //@ insert
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'merge-and-count',
      name: 'Sort by halves, every price keeps its day',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'About 17 levels for 100,000 days. On each level every day is moved once, and those of the left half get one addition.',
      idea: [
        'Sort the days by price with merge sort, but move the numbers of the days, not only the prices. That way an answer can be written to the right day at any time.',
        'When two sorted halves are merged, all days of the right half are later than all of the left one. When a day of the left half is taken, the days of the right half that are already gone were cheaper. So add their number to the answer of this day.',
      ],
      right: 'Take a day and any later one. At first they lie in different halves of some part, or else in the same half, and then the smaller part decides. So there is exactly one merge in which they meet from the left and the right. There the cheaper later day is taken before the other one and is counted once. With equal prices the left one goes first, so an equal price is never counted.',
      use: 'When no ranks are wanted or the values can only be compared. The same merge answers other questions about pairs, such as how many are more than twice as large.',
      views: { order: { type: 'grid', label: 'days in the order of the last merge' }, answer: { type: 'row', label: 'answer for each day' } },
      *steps({ prices }) {
        const n = prices.length, answer = prices.map(() => 0), order = range(0, n)
        const table = (tone = {}) => ({ rows: n ? [order.map((d) => prices[d]), order] : [[''], ['']], left: ['price', 'day'], tone: Object.fromEntries(Object.entries(tone).map(([k, at]) => [k, at.flatMap((c) => [[0, c], [1, c]])])) })
        yield { at: 'begin', say: n > 1 ? 'Looked for: cheaper days on the right. Two sorted halves show them all in one walk while they are merged. Single days are sorted already, so begin there.' : 'With fewer than two days nothing comes later.', vars: {}, order: table(), answer: { cells: answer } }
        function* sort(from, to) {
          if (to - from < 2) return
          const middle = (from + to) >> 1
          yield* sort(from, middle)
          yield* sort(middle, to)
          const left = order.slice(from, middle), right = order.slice(middle, to), merged = [], raised = []
          let i = 0, j = 0
          yield { at: 'halves', say: `Merge ${words(left.map((d) => prices[d]))} on the left with ${words(right.map((d) => prices[d]))} on the right. All days on the right are later.`, vars: { from, to: to - 1 }, order: table({ now: range(from, middle), pair: range(middle, to) }), answer: { cells: answer } }
          while (i < left.length || j < right.length) {
            if (i === left.length || (j < right.length && prices[right[j]] < prices[left[i]])) merged.push(right[j++])
            else { answer[left[i]] += j; raised.push([left[i], j]); merged.push(left[i++]) }
          }
          merged.forEach((d, m) => { order[from + m] = d })
          const got = raised.filter(([, x]) => x)
          yield { at: got.length ? ['left', 'right', 'cheaper'] : ['left', 'right'], say: got.length ? `${got.length > 3 ? `Before each of ${words(got.map(([d]) => prices[d]))}` : got.map(([d, x]) => `Before the ${prices[d]} of day ${d}, ${x === 1 ? 'one' : x} from the right ${x === 1 ? 'was' : 'were'} taken`).join('. ')}${got.length > 3 ? ` smaller ones from the right were taken: ${words(got.map(([, x]) => x))}` : ''}. Add that.` : 'The left ones are taken first, so nothing from the right was cheaper than they are.', vars: { from, to: to - 1 }, order: table({ good: range(from, to) }), answer: { cells: answer, tone: { good: got.map(([d]) => d) } } }
        }
        yield* sort(0, n)
        yield { at: 'end', say: n > 1 ? 'The days are sorted by price, and each answer stands at its own day.' : 'That is the whole answer.', vars: {}, order: table(), answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def cheaper_later(prices):
    answer = [0] * len(prices)                   #@ begin

    def sort(days):
        if len(days) < 2:
            return days
        middle = len(days) // 2                  #@ halves
        left, right = sort(days[:middle]), sort(days[middle:])   #@ halves
        merged, j = [], 0
        for day in left:
            while j < len(right) and prices[right[j]] < prices[day]:   #@ right
                merged.append(right[j])          #@ cheaper
                j += 1                           #@ cheaper
            answer[day] += j                     #@ left
            merged.append(day)                   #@ left
        return merged + right[j:]

    sort(list(range(len(prices))))
    return answer                                #@ end
`,
        js: `
function cheaperLater(prices) {
  const answer = Array(prices.length).fill(0);   //@ begin

  function sort(days) {
    if (days.length < 2) return days;
    const middle = days.length >> 1;             //@ halves
    const left = sort(days.slice(0, middle)), right = sort(days.slice(middle));   //@ halves
    const merged = [];
    let j = 0;
    for (const day of left) {
      while (j < right.length && prices[right[j]] < prices[day]) {   //@ right
        merged.push(right[j++]);                 //@ cheaper
      }
      answer[day] += j;                          //@ left
      merged.push(day);                          //@ left
    }
    while (j < right.length) merged.push(right[j++]);
    return merged;
  }

  sort(prices.map((_, day) => day));
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] cheaperLater(int[] prices) {
    int n = prices.length;
    int[] answer = new int[n], days = new int[n];   //@ begin
    for (int day = 0; day < n; day++) days[day] = day;
    sort(prices, days, new int[n], answer, 0, n);
    return answer;                               //@ end
  }

  static void sort(int[] prices, int[] days, int[] merged, int[] answer, int from, int to) {
    if (to - from < 2) return;
    int middle = (from + to) / 2;                //@ halves
    sort(prices, days, merged, answer, from, middle);   //@ halves
    sort(prices, days, merged, answer, middle, to);     //@ halves
    int j = middle, m = from;
    for (int i = from; i < middle; i++) {
      while (j < to && prices[days[j]] < prices[days[i]]) {   //@ right
        merged[m++] = days[j++];                 //@ cheaper
      }
      answer[days[i]] += j - middle;             //@ left
      merged[m++] = days[i];                     //@ left
    }
    while (j < to) merged[m++] = days[j++];
    System.arraycopy(merged, from, days, from, to - from);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortDays(const vector<int>& prices, vector<int> days, vector<int>& answer) {
  if (days.size() < 2) return days;
  auto middle = days.begin() + days.size() / 2;  //@ halves
  vector<int> left = sortDays(prices, {days.begin(), middle}, answer);   //@ halves
  vector<int> right = sortDays(prices, {middle, days.end()}, answer);    //@ halves
  vector<int> merged;
  size_t j = 0;
  for (int day : left) {
    while (j < right.size() && prices[right[j]] < prices[day]) {   //@ right
      merged.push_back(right[j++]);              //@ cheaper
    }
    answer[day] += j;                            //@ left
    merged.push_back(day);                       //@ left
  }
  merged.insert(merged.end(), right.begin() + j, right.end());
  return merged;
}

vector<int> cheaperLater(const vector<int>& prices) {
  vector<int> answer(prices.size()), days;       //@ begin
  for (int day = 0; day < (int)prices.size(); day++) days.push_back(day);
  sortDays(prices, days, answer);
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'fenwick-from-the-end',
      name: 'From the end, count ranks in a Fenwick tree',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the different prices once. Then every day reads at most 17 blocks and raises at most 17, for 100,000 days.',
      idea: [
        'This is the sorted list again, but without moving anything. Give each different price its rank, 1 for the smallest, and keep a counter for each rank. A day asks for the sum of all counters below its rank, then raises its own.',
        'A Fenwick tree makes that sum short. It keeps ready-made sums over blocks of ranks, block 4 for the ranks 1 to 4, block 6 for 5 and 6. The sum up to any rank is put together from a few blocks, and a new price changes a few blocks.',
      ],
      right: 'When a day is reached from the end, exactly the later days are in the tree. Ranks keep the order of the prices, so a later price is smaller exactly when its rank is. The sum goes up to rank − 1 and leaves the own rank out, so equal prices are not counted.',
      use: 'When days are added one after the other and each has to be answered at once. It needs all possible prices beforehand, for the ranks.',
      views: { prices: { type: 'row', label: 'prices' }, tree: { type: 'grid', label: 'ranks, later days, sums over blocks' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ prices }) {
        const n = prices.length, sorted = [...new Set(prices)].sort((a, b) => a - b), m = sorted.length
        const tree = Array(m + 1).fill(0), seen = Array(m).fill(0), answer = prices.map(() => null)
        const table = (tone = {}) => ({ rows: m ? [sorted, seen, tree.slice(1)] : [[''], [''], ['']], top: range(1, Math.max(1, m) + 1), left: ['price', 'later', 'block'], tone })
        yield { at: 'ranks', say: m ? `Looked for: how many later days have a smaller rank. ${m === 1 ? 'The only price has the rank 1' : `The ${m} different prices have the ranks 1 to ${m}`}. Each block counts the days of a few ranks. All are 0 now.` : 'No days, so there is nothing to rank.', vars: {}, prices: { cells: prices }, tree: table(), answer: { cells: answer } }
        for (let i = n - 1; i >= 0; i--) {
          const x = prices[i], rank = sorted.indexOf(x) + 1, read = [], raise = []
          let less = 0
          for (let r = rank - 1; r > 0; r -= r & -r) { less += tree[r]; read.push(r) }
          answer[i] = less
          yield { at: read.length ? ['ask', 'blocks'] : 'ask', say: read.length ? `${x} has rank ${rank}. ${read.length === 1 ? `Block ${read[0]} covers` : `Blocks ${words([...read].reverse())} cover`} all ranks below it and ${read.length === 1 ? 'says' : 'say'}: ${less === 1 ? '1 later day was' : `${less} later days were`} cheaper.` : `${x} has rank 1. No price is smaller, so the answer is 0.`, vars: { i, rank, less }, prices: { cells: prices, at: { i }, tone: { now: [i], pair: range(i + 1, n).filter((j) => prices[j] < x) } }, tree: table({ now: [[0, rank - 1]], pair: read.map((r) => [2, r - 1]) }), answer: { cells: answer, tone: { good: [i] } } }
          for (let r = rank; r <= m; r += r & -r) { tree[r]++; raise.push(r) }
          seen[rank - 1]++
          yield { at: 'add', say: `Now ${x} counts as a later day for all before it. Raise ${raise.length === 1 ? `block ${raise[0]}` : `the blocks ${words(raise)}`}, which contain${raise.length === 1 ? 's' : ''} rank ${rank}.`, vars: { i, rank }, tree: table({ now: [[1, rank - 1]], good: raise.map((r) => [2, r - 1]) }) }
        }
        yield { at: 'end', say: n ? `All ${days(n)} have asked once and been added once.` : 'The answer is the empty list.', vars: {}, prices: { cells: prices }, tree: table(), answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def cheaper_later(prices):
    ranks = {x: r for r, x in enumerate(sorted(set(prices)), 1)}   #@ ranks
    tree = [0] * (len(ranks) + 1)                #@ ranks
    answer = [0] * len(prices)
    for i in range(len(prices) - 1, -1, -1):
        r = ranks[prices[i]] - 1                 #@ ask
        while r > 0:                             #@ ask
            answer[i] += tree[r]                 #@ blocks
            r -= r & -r
        r = ranks[prices[i]]                     #@ add
        while r < len(tree):                     #@ add
            tree[r] += 1                         #@ add
            r += r & -r
    return answer                                #@ end
`,
        js: `
function cheaperLater(prices) {
  const sorted = [...new Set(prices)].sort((a, b) => a - b);   //@ ranks
  const ranks = new Map(sorted.map((x, i) => [x, i + 1]));     //@ ranks
  const tree = Array(sorted.length + 1).fill(0);               //@ ranks
  const answer = Array(prices.length).fill(0);
  for (let i = prices.length - 1; i >= 0; i--) {
    const rank = ranks.get(prices[i]);
    for (let r = rank - 1; r > 0; r -= r & -r) {   //@ ask
      answer[i] += tree[r];                      //@ blocks
    }
    for (let r = rank; r < tree.length; r += r & -r) {   //@ add
      tree[r]++;                                 //@ add
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] cheaperLater(int[] prices) {
    int[] sorted = Arrays.stream(prices).sorted().distinct().toArray();   //@ ranks
    int[] tree = new int[sorted.length + 1];     //@ ranks
    int[] answer = new int[prices.length];
    for (int i = prices.length - 1; i >= 0; i--) {
      int rank = Arrays.binarySearch(sorted, prices[i]) + 1;
      for (int r = rank - 1; r > 0; r -= r & -r) {   //@ ask
        answer[i] += tree[r];                    //@ blocks
      }
      for (int r = rank; r < tree.length; r += r & -r) {   //@ add
        tree[r]++;                               //@ add
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cheaperLater(const vector<int>& prices) {
  vector<int> sorted = prices;                   //@ ranks
  sort(sorted.begin(), sorted.end());            //@ ranks
  sorted.erase(unique(sorted.begin(), sorted.end()), sorted.end());
  int m = sorted.size();
  vector<int> tree(m + 1), answer(prices.size());   //@ ranks
  for (int i = (int)prices.size() - 1; i >= 0; i--) {
    auto found = lower_bound(sorted.begin(), sorted.end(), prices[i]);
    int rank = found - sorted.begin() + 1;
    for (int r = rank - 1; r > 0; r -= r & -r) {   //@ ask
      answer[i] += tree[r];                      //@ blocks
    }
    for (int r = rank; r <= m; r += r & -r) {    //@ add
      tree[r]++;                                 //@ add
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts later days with the same price as well',
      js: `
function cheaperLater(prices) {
  return prices.map((x, i) => {
    let count = 0;
    for (let j = i + 1; j < prices.length; j++) if (prices[j] <= x) count++;
    return count;
  });
}
`,
    },
    {
      name: 'Stops at the first day that is not cheaper',
      js: `
function cheaperLater(prices) {
  return prices.map((x, i) => {
    let j = i + 1;
    while (j < prices.length && prices[j] < x) j++;
    return j - i - 1;
  });
}
`,
    },
    {
      name: 'Returns the answers in the order of the sorted prices',
      js: `
function cheaperLater(prices) {
  const pairs = prices.map((x, i) => {
    let count = 0;
    for (let j = i + 1; j < prices.length; j++) if (prices[j] < x) count++;
    return [x, count];
  });
  return pairs.sort((a, b) => a[0] - b[0]).map((p) => p[1]);
}
`,
    },
    {
      name: 'Counts the cheaper days before, not after',
      js: `
function cheaperLater(prices) {
  return prices.map((x, i) => {
    let count = 0;
    for (let j = 0; j < i; j++) if (prices[j] < x) count++;
    return count;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting equal prices', text: 'In the tree the sum has to end at the rank below, in the binary search the place must be the first one that is not smaller, and in the merge the left one goes first on a tie. One slip in any of them and equal prices are counted.', wrong: 'Counts later days with the same price as well', shows: { prices: [4, 4] } },
    { title: 'Stopping at the first dearer day', text: 'Cheaper days need not follow at once. In 5, 9, 1 the 9 comes first, but the 1 behind it still counts for the 5.', wrong: 'Stops at the first day that is not cheaper', shows: { prices: [5, 9, 1] } },
    { title: 'Losing the day while sorting', text: 'After sorting, a price stands somewhere else. If only prices are moved, nobody knows where its answer belongs. Sort the numbers of the days instead, or pairs of price and day.', wrong: 'Returns the answers in the order of the sorted prices', shows: { prices: [2, 3, 1] } },
    { title: 'Walking from the front with the tree', text: 'From the front the tree holds the earlier days, and it answers a different question. Later days are known only when you come from the end.', wrong: 'Counts the cheaper days before, not after', shows: { prices: [1, 2] } },
    { title: 'Using the price itself as a place', text: 'A price of a billion would need a tree with a billion places, and a negative one has no place at all. Ranks from 1 up to the number of different prices solve both.' },
  ],
  questions: [
    { q: 'How is this related to counting the pairs in the wrong order?', a: 'Add up all answers and you have the number of pairs in which the larger one comes first. Here the sum is split up by the earlier number of each pair, so more is known.' },
    { q: 'Can the list be rebuilt from the answers?', a: 'If the numbers are 1 to n, each once, yes. The first answer says how many smaller ones there are, so it names the first number. Cross it out and go on with the rest. This is how all orders of n things can be numbered.' },
    { q: 'What if larger numbers are asked for, or those on the left?', a: 'Put a minus before every number to turn smaller into larger. Turn the list around, and the answers too, to turn right into left. The method stays as it is.' },
    { q: 'Would a search tree work?', a: 'Yes, if every node knows how many nodes hang below it. On the way down add up everything that is passed on the left. It has to be a balanced tree, though, or a sorted list makes it as slow as comparing all pairs.' },
    { q: 'Which way is the best one in practice?', a: 'Up to some ten thousand numbers the sorted list with binary search, because it is short. Beyond that the merge or the Fenwick tree. The tree is easier to change into related questions, the merge needs no ranks.' },
  ],
}
