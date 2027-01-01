const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const heightsOf = (metres) => metres.reduce((list, x) => [...list, list.at(-1) + x], [0])
const km = (n) => `${n} ${n === 1 ? 'kilometre' : 'kilometres'}`

export default {
  rank: 741,
  title: 'Shortest stretch with enough sum, negatives allowed',
  also: ['shortest subarray with sum at least k', 'shortest subarray with negative numbers', 'monotonic deque on prefix sums'],
  level: 'hard',
  sections: ['arrays', 'sliding-window'],
  tags: ['queue', 'prefix sums', 'binary search'],
  topics: ['queues'],
  about: 'A road goes up and down. How short can a piece of it be whose end lies at least k metres higher than its beginning?',

  task: [
    'A road over the hills has been measured kilometre by kilometre. `metres[i]` says how much higher you are at the end of kilometre `i` than at its beginning. Where the road goes down, the number is negative.',
    'A cycling club is looking for a piece of this road whose end lies at least `k` metres higher than its beginning. It may go down in between, but it must be a single piece. How many kilometres does the shortest one have? Return this number, or 0 if the road has no such piece.',
  ],
  call: {
    name: 'shortestClimb',
    takes: {
      metres: { type: 'int[]', label: 'Rise on each kilometre', least: 1, upTo: 100000, most: 9, min: -1000, max: 1000 },
      k: { type: 'int', label: 'Metres wanted k', min: 1, max: 100000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { metres: [4, -3, 5, -2, 5, -4, 3, 5], k: 7 }, out: 2, why: 'The last two kilometres rise by 3 + 5 = 8. No single kilometre rises by 7.' },
    { in: { metres: [6, -5, 6], k: 7 }, out: 3, why: '6 − 5 + 6 = 7. The whole road is needed, although it goes down in the middle.' },
    { in: { metres: [2, 9, -1], k: 9 }, out: 1, why: 'The second kilometre is enough by itself.' },
    { in: { metres: [3, -1, 3, -4], k: 6 }, out: 0, why: 'The most you can gain is 3 − 1 + 3 = 5.' },
  ],
  limits: [
    { is: '1 to 100,000 kilometres', so: 'That makes 5 billion pieces. To try them all takes too long.' },
    { is: 'From −1,000 to 1,000 metres each', so: 'A longer piece can rise by less than a shorter one. So making a piece shorter can help or harm.', met: ({ metres }) => metres.includes(-1000) && metres.includes(1000) },
  ],
  hints: [
    'Write down how high the road is at the beginning and after each kilometre. What do you look for in this list?',
    'Compare two possible beginnings, where the later one is not higher than the earlier one. Is there any end for which the earlier one is better?',
    'A beginning has just found its first end that is high enough. Can a later end still give it a shorter piece?',
  ],
  asks: {
    views: { metres: { type: 'row', index: false, label: 'up or down on each kilometre' }, heights: { type: 'row', bars: true, label: 'height at each post, over the start' } },
    *steps({ metres, k }) {
      const heights = heightsOf(metres), n = metres.length
      const draw = (say, tone = {}, posts = {}) => ({ say, vars: { k }, metres: { cells: metres, shift: 1, tone }, heights: { cells: heights, tone: posts } })
      yield draw('Eight kilometres of road. A positive number goes up, a negative one goes down.')
      yield draw('Post 0 stands at the start, post 1 after the first kilometre. The bars show how high the road is at each post.', {}, { now: range(0, n + 1) })
      yield draw('From post 0 to post 5 the road rises from 0 to 9. That is at least 7, but it takes 5 kilometres.', { pair: range(0, 5) }, { kept: [0], pair: [5] })
      yield draw('4 and 5 would be 9, but they are not neighbours. The −3 between them counts too, and then it is only 6.', { bad: [0, 2], pair: [1] })
      yield draw('From post 6 to post 8 the road rises from 5 to 13. That is 8 metres on 2 kilometres.', { good: [6, 7] }, { kept: [6], good: [8] })
      yield draw('No single kilometre rises by 7. So nothing is shorter, and the answer is 2.', { good: [6, 7] }, {})
    },
  },
  cases: [
    { name: 'One kilometre, exactly enough', in: { metres: [5], k: 5 } },
    { name: 'Only downhill', in: { metres: [-2, -1, -3], k: 1 } },
    { name: 'A deep valley first', in: { metres: [-9, 4, 3, 2], k: 8 } },
    { name: 'A valley behind a hill', in: { metres: [2, -1, 1, 3], k: 4 } },
    { name: 'The last kilometre decides', in: { metres: [1, 1, 1, 1, 8], k: 8 } },
    { name: 'Level road in between', in: { metres: [3, 0, 0, 3], k: 6 } },
    { name: 'Two valleys of the same depth', in: { metres: [2, -2, 2, -2, 2, 2], k: 4 } },
    { name: 'As steep as possible', in: { metres: [1000, -1000, 1000, 1000], k: 2000 } },
    { name: 'The queue runs empty on the way', in: { metres: [3, 2, -4, -1, -2, 5, -1], k: 5 } },
    { name: 'k out of reach', in: { metres: [7, -1, 7], k: 100000000 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => (n < 10 ? { metres: r.ints(n, -5, 6), k: r.int(1, 10) } : { metres: r.ints(n, -1000, 1000), k: r.int(1, 400) * Math.floor(Math.sqrt(n)) }),
  worst: (n) => ({ metres: Array(n).fill(1), k: n }),

  approaches: [
    {
      id: 'every-beginning',
      name: 'Ride on from every beginning',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each beginning you ride until the rise is enough. If that takes long or never happens, it is up to n kilometres each time.',
      idea: [
        'Take each kilometre as the first one and add up the rises that follow. As soon as the sum is at least `k`, note the length and go on with the next beginning.',
        'You must not turn round when the sum gets smaller. Behind the way down it may rise again and be enough.',
      ],
      right: 'For a fixed beginning, the first end that is high enough gives the shortest piece. Every later end is farther away. The best piece begins somewhere, and this beginning is tried.',
      use: 'For short lists, and to check the faster ways.',
      views: { metres: { type: 'row', label: 'up or down on each kilometre' } },
      *steps({ metres, k }) {
        const n = metres.length
        let best = 0
        const draw = (at, say, tone = {}, span) => ({ at, say, vars: { k, best: best || 'none' }, metres: { cells: metres, tone, ...(span && { span: { piece: [...span, 'pair'] } }) } })
        yield draw('begin', `Begin at each kilometre once. Add up until the rise is at least ${k}.`)
        for (let a = 0; a < n; a++) {
          let sum = 0, b = a
          const seen = []
          for (; b < n; b++) { sum += metres[b]; seen.push(sum); if (sum >= k) break }
          const sums = seen.length > 5 ? `${seen.slice(0, 2).join(', ')} and so on up to ${seen.at(-1)}` : listed(seen)
          if (b < n) {
            const length = b - a + 1, better = !best || length < best
            if (better) best = length
            yield draw(['add', 'enough'], `From kilometre ${a} ${seen.length > 1 ? 'the sums are' : 'the sum is'} ${sums}. That is enough after ${km(length)}${better ? ', the shortest so far.' : '.'}`, { good: [b], gone: range(0, a) }, [a, b])
          } else yield draw('add', `From kilometre ${a} ${seen.length > 1 ? 'the sums are' : 'the sum is'} ${sums}. That is never enough.`, { bad: range(a, n), gone: range(0, a) })
        }
        yield draw('end', best ? `Every beginning was tried. The shortest piece has ${km(best)}.` : 'No beginning ever gets high enough. The answer is 0.')
        return best
      },
      code: {
        python: `
def shortest_climb(metres, k):
    n = len(metres)
    best = n + 1                                   #@ begin
    for start in range(n):
        total = 0
        for end in range(start, n):
            total += metres[end]                   #@ add
            if total >= k:
                best = min(best, end - start + 1)  #@ enough
                break
    return 0 if best > n else best                 #@ end
`,
        js: `
function shortestClimb(metres, k) {
  const n = metres.length;
  let best = n + 1;                                //@ begin
  for (let start = 0; start < n; start++) {
    let sum = 0;
    for (let end = start; end < n; end++) {
      sum += metres[end];                          //@ add
      if (sum >= k) {
        best = Math.min(best, end - start + 1);    //@ enough
        break;
      }
    }
  }
  return best > n ? 0 : best;                      //@ end
}
`,
        java: `
class Solution {
  static int shortestClimb(int[] metres, int k) {
    int n = metres.length;
    int best = n + 1;                              //@ begin
    for (int start = 0; start < n; start++) {
      int sum = 0;
      for (int end = start; end < n; end++) {
        sum += metres[end];                        //@ add
        if (sum >= k) {
          best = Math.min(best, end - start + 1);  //@ enough
          break;
        }
      }
    }
    return best > n ? 0 : best;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int shortestClimb(const vector<int>& metres, int k) {
  int n = metres.size();
  int best = n + 1;                                //@ begin
  for (int start = 0; start < n; start++) {
    int sum = 0;
    for (int end = start; end < n; end++) {
      sum += metres[end];                          //@ add
      if (sum >= k) {
        best = min(best, end - start + 1);         //@ enough
        break;
      }
    }
  }
  return best > n ? 0 : best;                      //@ end
}
`,
      },
    },
    {
      id: 'only-valleys-can-begin',
      name: 'Keep the useful beginnings, search by halving',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each post is put on the list once and taken off at most once. For each end the list is halved about 17 times at most.',
      idea: [
        'Write down the height at every post. A piece from post `i` to post `j` is good if `heights[j] − heights[i]` is at least `k`. So for each end you look for the nearest earlier post that is low enough.',
        'Most posts can be forgotten. When a new post is **not higher** than an earlier one, the earlier one is never the better beginning again: the new one is nearer to every later end and not higher. So take it off the list, from the back.',
        'The heights on the list then rise from front to back. So the last post that is low enough can be found by halving.',
      ],
      right: 'Whatever is taken off has a better post behind it, which stays until an even better one comes. So for each end the best beginning is still on the list. Because the heights rise, all posts that are low enough stand at the front of the list, and the last of them is the nearest to the end.',
      use: 'When nothing may leave at the front, for example because k is a different one for each end.',
      views: { heights: { type: 'row', bars: true, label: 'height at each post, over the start' }, starts: { type: 'stack', label: 'posts that are useful as a beginning' } },
      *steps({ metres, k }) {
        const heights = heightsOf(metres), n = metres.length, starts = []
        let best = 0
        const draw = (at, say, end, tone = {}, look = {}) => ({ at, say, vars: { k, best: best || 'none' }, heights: { cells: heights, at: end === undefined ? {} : { end }, tone: { kept: starts.filter((x) => x !== end), ...(end !== undefined && { now: [end] }), gone: range(0, end ?? 0).filter((x) => !starts.includes(x)), ...tone } }, starts: { cells: starts, tone: look } })
        yield draw('begin', 'The bars show the height at every post. The list of beginnings is empty.')
        for (let end = 0; end <= n; end++) {
          const h = heights[end], fit = starts.findLastIndex((x) => heights[x] <= h - k)
          if (starts.length) {
            const from = starts[fit]
            if (fit >= 0) { const length = end - from, better = !best || length < best; if (better) best = length; yield draw(['search', 'hit'], `Post ${end} is ${h} high, so a beginning may be ${h - k} high at most. The last post that low on the list is post ${from}: ${km(length)}${better ? ', the shortest so far.' : '.'}`, end, { good: [from] }, { good: [fit] }) }
          }
          const off = []
          while (starts.length && heights[starts.at(-1)] >= h) off.push(starts.pop())
          starts.push(end)
          const none = fit < 0 && end ? `No beginning is ${k} metres lower than post ${end}. ` : ''
          yield draw([...(none ? ['search'] : []), ...(off.length ? ['hill'] : []), 'wait'], off.length ? `Post ${end} is not higher than ${off.length === 1 ? 'post' : 'posts'} ${listed([...off].sort((a, b) => a - b))} and nearer to all later ends. So ${off.length === 1 ? 'that one goes' : 'those go'} off the list.` : `${none}${end ? `${none ? 'It' : `Post ${end}`} is higher than all on the list, so it goes on at the end` : 'Post 0 goes onto the list as the first beginning'}.`, end, {}, { now: [starts.length - 1] })
        }
        yield draw('end', best ? `Every post was the end once. The shortest piece has ${km(best)}.` : 'No end ever had a beginning that is low enough. The answer is 0.')
        return best
      },
      code: {
        python: `
from bisect import bisect_right

def shortest_climb(metres, k):
    posts, lows = [], []                           #@ begin
    height, best = 0, len(metres) + 1
    for end in range(len(metres) + 1):
        if end > 0:
            height += metres[end - 1]
        fits = bisect_right(lows, height - k)      #@ search
        if fits > 0:
            best = min(best, end - posts[fits - 1])   #@ hit
        while lows and lows[-1] >= height:
            posts.pop()                            #@ hill
            lows.pop()
        posts.append(end)                          #@ wait
        lows.append(height)
    return 0 if best > len(metres) else best       #@ end
`,
        js: `
function shortestClimb(metres, k) {
  const n = metres.length, heights = [0], starts = [];
  for (let i = 0; i < n; i++) {
    heights.push(heights[i] + metres[i]);          //@ begin
  }
  let best = n + 1;
  for (let end = 0; end <= n; end++) {
    let lo = 0, hi = starts.length;
    while (lo < hi) {                              //@ search
      const mid = (lo + hi) >> 1;
      if (heights[end] - heights[starts[mid]] >= k) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) best = Math.min(best, end - starts[lo - 1]);   //@ hit
    while (starts.length && heights[starts.at(-1)] >= heights[end]) {
      starts.pop();                                //@ hill
    }
    starts.push(end);                              //@ wait
  }
  return best > n ? 0 : best;                      //@ end
}
`,
        java: `
class Solution {
  static int shortestClimb(int[] metres, int k) {
    int n = metres.length, size = 0, best = n + 1;
    int[] heights = new int[n + 1], starts = new int[n + 1];
    for (int i = 0; i < n; i++) {
      heights[i + 1] = heights[i] + metres[i];     //@ begin
    }
    for (int end = 0; end <= n; end++) {
      int lo = 0, hi = size;
      while (lo < hi) {                            //@ search
        int mid = (lo + hi) / 2;
        if (heights[end] - heights[starts[mid]] >= k) lo = mid + 1;
        else hi = mid;
      }
      if (lo > 0) best = Math.min(best, end - starts[lo - 1]);   //@ hit
      while (size > 0 && heights[starts[size - 1]] >= heights[end]) {
        size--;                                    //@ hill
      }
      starts[size++] = end;                        //@ wait
    }
    return best > n ? 0 : best;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int shortestClimb(const vector<int>& metres, int k) {
  int n = metres.size(), best = n + 1;
  vector<int> heights(n + 1), starts;
  for (int i = 0; i < n; i++) {
    heights[i + 1] = heights[i] + metres[i];       //@ begin
  }
  for (int end = 0; end <= n; end++) {
    int lo = 0, hi = starts.size();
    while (lo < hi) {                              //@ search
      int mid = (lo + hi) / 2;
      if (heights[end] - heights[starts[mid]] >= k) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) best = min(best, end - starts[lo - 1]);   //@ hit
    while (!starts.empty() && heights[starts.back()] >= heights[end]) {
      starts.pop_back();                           //@ hill
    }
    starts.push_back(end);                         //@ wait
  }
  return best > n ? 0 : best;                      //@ end
}
`,
      },
    },
    {
      id: 'queue-of-rising-beginnings',
      name: 'A queue of beginnings, used from both ends',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each post comes in once and leaves at most once, either at the front or at the back. There is nothing to search for any more.',
      idea: [
        'A window that moves along breaks here. It asks only whether it may drop its first kilometre. If a hill comes next, it stops, and does not see that a valley lies behind the hill.',
        'So keep the beginnings in a queue **without hills**. At the back a post leaves when a new one is not higher, as in the way before.',
        'At the front stands the lowest one. If the end at hand is `k` metres higher, note the length and let this beginning go for good, because any later end is farther away. Then ask the next one.',
      ],
      right: 'A beginning leaves at the front only after its shortest piece has been noted, and at the back only when a better one has come. So nothing useful is lost. The heights rise from front to back. If the front one is not low enough, no other is, and the question ends there.',
      use: 'The usual way for the shortest piece with a sum of at least k. It works for positive numbers too, but there a window needs less room.',
      views: { heights: { type: 'row', bars: true, label: 'height at each post, over the start' }, starts: { type: 'queue', label: 'posts that can still begin a piece' } },
      *steps({ metres, k }) {
        const heights = heightsOf(metres), n = metres.length, starts = []
        let best = 0, told = false
        const draw = (at, say, end, tone = {}, look = {}) => ({ at, say, vars: { k, best: best || 'none' }, heights: { cells: heights, at: end === undefined ? {} : { end }, tone: { kept: starts.filter((x) => x !== end), ...(end !== undefined && { now: [end] }), gone: range(0, end ?? 0).filter((x) => !starts.includes(x)), ...tone } }, starts: { cells: starts, tone: look } })
        yield draw('begin', 'First write down the height at every post. The queue is empty.')
        for (let end = 0; end <= n; end++) {
          const h = heights[end]
          while (starts.length && h - heights[starts[0]] >= k) {
            const from = starts[0], length = end - from, better = !best || length < best, next = starts[1]
            if (better) best = length
            const stuck = !told && next > from + 1 && h - heights[from + 1] < k && h - heights[next] >= k
            told ||= stuck
            yield { ...draw('reached', stuck ? `Post ${from} to ${end}: ${km(length)}. A window would stop here, because post ${from + 1} is a hill. But the queue goes on with the valley at post ${next}.` : `Post ${end} is ${h - heights[from]} metres higher than the front, post ${from}. That takes ${km(length)}${better ? ', the shortest so far' : ''}. Post ${from} may leave.`, end, { good: [from], ...(stuck && { bad: [from + 1], gone: range(0, end).filter((x) => !starts.includes(x) && x !== from + 1) }) }, { good: [0] }) }
            starts.shift()
          }
          const off = [], front = starts[0]
          while (starts.length && heights[starts.at(-1)] >= h) off.push(starts.pop())
          starts.push(end)
          yield draw([...(off.length ? ['hill'] : []), 'wait'], off.length ? `Post ${end} is not higher than ${off.length === 1 ? 'post' : 'posts'} ${listed([...off].sort((a, b) => a - b))} and nearer to all later ends. So ${off.length === 1 ? 'that one leaves' : 'those leave'} at the back.` : front === undefined ? `The queue is empty. Post ${end} goes in and waits for an end that is high enough.` : `From post ${front} at the front it is only ${h - heights[front]} metres up. Post ${end} is higher than all in the queue and goes to the back.`, end, {}, { now: [starts.length - 1] })
        }
        yield draw('end', best ? `Every post was the end once. The shortest piece has ${km(best)}.` : 'No beginning ever found an end that is high enough. The answer is 0.')
        return best
      },
      code: {
        python: `
from collections import deque

def shortest_climb(metres, k):
    n = len(metres)
    heights = [0]
    for rise in metres:
        heights.append(heights[-1] + rise)         #@ begin
    starts, best = deque(), n + 1
    for end, height in enumerate(heights):
        while starts and height - heights[starts[0]] >= k:
            best = min(best, end - starts.popleft())   #@ reached
        while starts and heights[starts[-1]] >= height:
            starts.pop()                           #@ hill
        starts.append(end)                         #@ wait
    return 0 if best > n else best                 #@ end
`,
        js: `
function shortestClimb(metres, k) {
  const n = metres.length, heights = [0], starts = [];
  for (let i = 0; i < n; i++) {
    heights.push(heights[i] + metres[i]);          //@ begin
  }
  let front = 0, best = n + 1;
  for (let end = 0; end <= n; end++) {
    const height = heights[end];
    while (front < starts.length && height - heights[starts[front]] >= k) {
      best = Math.min(best, end - starts[front]);  //@ reached
      front++;                                     //@ reached
    }
    while (starts.length > front && heights[starts.at(-1)] >= height) {
      starts.pop();                                //@ hill
    }
    starts.push(end);                              //@ wait
  }
  return best > n ? 0 : best;                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestClimb(int[] metres, int k) {
    int n = metres.length, best = n + 1;
    int[] heights = new int[n + 1];
    for (int i = 0; i < n; i++) {
      heights[i + 1] = heights[i] + metres[i];     //@ begin
    }
    Deque<Integer> starts = new ArrayDeque<>();
    for (int end = 0; end <= n; end++) {
      int height = heights[end];
      while (!starts.isEmpty() && height - heights[starts.peekFirst()] >= k) {
        best = Math.min(best, end - starts.pollFirst());   //@ reached
      }
      while (!starts.isEmpty() && heights[starts.peekLast()] >= height) {
        starts.pollLast();                         //@ hill
      }
      starts.addLast(end);                         //@ wait
    }
    return best > n ? 0 : best;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

int shortestClimb(const vector<int>& metres, int k) {
  int n = metres.size(), best = n + 1;
  vector<int> heights(n + 1);
  for (int i = 0; i < n; i++) {
    heights[i + 1] = heights[i] + metres[i];       //@ begin
  }
  deque<int> starts;
  for (int end = 0; end <= n; end++) {
    int height = heights[end];
    while (!starts.empty() && height - heights[starts.front()] >= k) {
      best = min(best, end - starts.front());      //@ reached
      starts.pop_front();                          //@ reached
    }
    while (!starts.empty() && heights[starts.back()] >= height) {
      starts.pop_back();                           //@ hill
    }
    starts.push_back(end);                         //@ wait
  }
  return best > n ? 0 : best;                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Slides a window as if the road only went up',
      js: `
function shortestClimb(metres, k) {
  let sum = 0, start = 0, best = metres.length + 1;
  for (let end = 0; end < metres.length; end++) {
    sum += metres[end];
    while (sum >= k) {
      best = Math.min(best, end - start + 1);
      sum -= metres[start++];
    }
  }
  return best > metres.length ? 0 : best;
}
`,
    },
    {
      name: 'Always begins at the lowest post so far',
      js: `
function shortestClimb(metres, k) {
  let height = 0, low = 0, at = 0, best = metres.length + 1;
  for (let end = 1; end <= metres.length; end++) {
    height += metres[end - 1];
    if (height - low >= k) best = Math.min(best, end - at);
    if (height <= low) { low = height; at = end; }
  }
  return best > metres.length ? 0 : best;
}
`,
    },
    {
      name: 'Leaves the ways down out of the sum',
      js: `
function shortestClimb(metres, k) {
  let sum = 0, start = 0, best = metres.length + 1;
  for (let end = 0; end < metres.length; end++) {
    sum += Math.max(0, metres[end]);
    while (sum >= k) {
      best = Math.min(best, end - start + 1);
      sum -= Math.max(0, metres[start++]);
    }
  }
  return best > metres.length ? 0 : best;
}
`,
    },
    {
      name: 'Lets only one beginning leave at each end',
      js: `
function shortestClimb(metres, k) {
  const heights = [0], starts = [];
  for (const rise of metres) heights.push(heights.at(-1) + rise);
  let best = heights.length;
  for (let end = 0; end < heights.length; end++) {
    if (starts.length && heights[end] - heights[starts[0]] >= k) best = Math.min(best, end - starts.shift());
    while (starts.length && heights[starts.at(-1)] >= heights[end]) starts.pop();
    starts.push(end);
  }
  return best === heights.length ? 0 : best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using a window that moves along', text: 'A window gets shorter only as long as its sum is enough. With negative numbers the sum can fall below k and be enough again one kilometre later. The window never sees that.', wrong: 'Slides a window as if the road only went up', shows: { metres: [2, -1, 3], k: 3 } },
    { title: 'Beginning at the lowest post', text: 'The lowest post gives the largest rise, but not the shortest piece. A higher post that lies nearer may be low enough as well.', wrong: 'Always begins at the lowest post so far', shows: { metres: [1, 5], k: 5 } },
    { title: 'Counting only what goes up', text: 'What the road loses in between has to be won back. The sum of all numbers of the piece counts, the negative ones too.', wrong: 'Leaves the ways down out of the sum', shows: { metres: [4, -3, 4], k: 8 } },
    { title: 'Asking only the front one', text: 'When the front one has left, the next one may be low enough as well, and it is nearer. So ask until one says no.', wrong: 'Lets only one beginning leave at each end', shows: { metres: [1, 1, 6], k: 6 } },
  ],
  questions: [
    { q: 'Where exactly does the window break?', a: 'At the step in which it gets shorter. With positive numbers each kilometre less makes the sum smaller, so once it is too small, it stays too small. With negative ones the sum can grow when a way down is dropped. In the picture, the window stands before a hill and the valley is behind it.' },
    { q: 'Why may a beginning leave after its first hit?', a: 'Because we look for the shortest piece. The first end that is high enough is the nearest one for this beginning. All ends that come later are farther away, so nothing better can come of it. For the longest piece this would be wrong.' },
    { q: 'How does this queue differ from the one for the largest value in a window?', a: 'There a value leaves at the front because it gets too old. Here a post leaves at the front because it has done its work. At the back it is the same in both: a newer and better one makes the older one useless.' },
    { q: 'How do I find the longest piece that rises by at least k?', a: 'For that, a beginning is only useful if it is lower than all posts before it. Collect these in a stack, and then go through the ends from the right. As long as the top of the stack is low enough, note the length and take it off.' },
  ],
  related: ['shortest-stretch-with-enough-sum', 'largest-value-in-every-window', 'sum-of-a-range-many-questions', 'largest-sum-of-a-stretch'],
}
