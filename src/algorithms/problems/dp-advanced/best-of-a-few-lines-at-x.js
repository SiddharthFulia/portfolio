const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const minus = (x) => String(x).replace('-', '−')
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const at = (c, h, x) => h + c * x
const product = (c, x) => (c * x < 0 ? `− ${Math.abs(c * x)}` : `+ ${c * x}`)
const moves = (c) => (c > 0 ? `climbs by ${c}` : c < 0 ? `sinks by ${-c}` : 'keeps its height')
const SKY = { type: 'plane', label: 'minutes to the right, height upwards' }
const best = ({ climb, height }, x) => Math.max(...climb.map((c, b) => at(c, height[b], x)))
// One line for each balloon over all asked minutes, and dots where something is read. What lies far below the lowest answer is cut off.
const sky = (input, tone = {}, dots = [], only) => {
  const { climb, height, minutes } = input, from = Math.min(...minutes, 0), to = Math.max(...minutes, from + 2)
  const floor = Math.min(...[from, to, ...minutes].map((x) => best(input, x))) - 4
  const points = [], lines = [], marks = {}
  climb.forEach((c, b) => {
    const seen = range(from, to + 1).filter((x) => at(c, height[b], x) >= floor)
    if (!seen.length) return
    points.push(...[seen[0], seen.at(-1)].map((x) => [x, at(c, height[b], x)]))
    lines.push([points.length - 2, points.length - 1, only && !only.includes(b) ? 'gone' : tone[b]])
  })
  for (const [b, x, look] of dots) if (at(climb[b], height[b], x) >= floor) { points.push([x, at(climb[b], height[b], x)]); (marks[look] ??= []).push(points.length - 1) }
  return { points, lines, tone: marks }
}
const leader = ({ climb, height }, x) => climb.findIndex((c, b) => at(c, height[b], x) === best({ climb, height }, x))
const ANSWER = { type: 'row', label: 'highest at each asked minute' }

export default {
  rank: 21005,
  title: 'Best of a few lines at x',
  known: ['maximum of linear functions', 'upper envelope'],
  also: ['highest line at x', 'max of ax + b', 'convex hull trick for beginners'],
  level: 'easy',
  sections: ['geometry'],
  parts: { 'dp-advanced': 'dp-optimisation', geometry: 'points-and-lines' },
  tags: ['geometry', 'maths', 'hull trick'],
  topics: [],
  about: 'Hot-air balloons climb or sink at a steady speed. How high is the highest one at each asked minute?',

  task: [
    'Several hot-air balloons are on their way. Each one keeps the same speed up or down all the time. Balloon `b` is `height[b]` metres above your hill at minute 0 and gains `climb[b]` metres with every minute. If `climb[b]` is negative it sinks, and a negative height lies below your hill, over the valley.',
    'For each minute in `minutes` return the height of the highest balloon at that time. A negative minute lies before minute 0. The balloons were on their way then too, at the same speed.',
  ],
  call: {
    name: 'highestBalloon',
    takes: {
      climb: { type: 'int[]', label: 'Metres gained in a minute', min: -1000, max: 1000, least: 1, upTo: 1000, most: 5 },
      height: { type: 'int[]', label: 'Height at minute 0', min: -100000, max: 100000, least: 1, upTo: 1000, most: 5 },
      minutes: { type: 'int[]', label: 'Asked minutes', min: -1000, max: 1000, least: 1, upTo: 2000, most: 5 },
    },
    gives: 'int[]',
    valid: ({ climb, height }) => (climb.length !== height.length ? 'Each balloon needs one climb and one height.' : undefined),
  },
  examples: [
    { in: { climb: [1, 0, 2, -1], height: [-1, 0, -7, 2], minutes: [4, 8, -4] }, out: [3, 9, 6], why: 'At minute 4 the balloons are at 3, 0, 1 and −2. At minute 8 balloon 2 has overtaken all others and is at −7 + 8 · 2 = 9. Four minutes before the start balloon 3 was still at 2 + 4 · 1 = 6.' },
    { in: { climb: [0, -1], height: [-4, -2], minutes: [2, 0, 7] }, out: [-4, -2, -4], why: 'All balloons are below the hill. At minute 2 both are at −4, and that is the answer.' },
    { in: { climb: [7], height: [0], minutes: [1] }, out: [7], why: 'There is only one balloon.' },
  ],
  limits: [
    { is: 'Up to 1,000 balloons and 2,000 asked minutes', so: 'Every balloon at every asked minute makes 2 million heights. There is time enough for that.' },
    { is: '`climb` from -1,000 to 1,000, `minutes` from -1,000 to 1,000', so: 'A balloon can move by a million metres. 32 bits are enough.' },
    { is: '`height` from -100,000 to 100,000', so: 'All balloons can be far below zero, so zero is no good beginning for the best height.' },
  ],
  hints: [
    'Where is a balloon after 5 minutes if it starts at −9 and gains 3 a minute? Write it down with a product instead of counting minute by minute.',
    'For one asked minute, look at all balloons and keep the largest height so far. What do you begin with, if all heights may be negative?',
    'If you want to go further: draw the height of each balloon as a line over time. Which lines are on top somewhere, and in which order do they take over from left to right?',
  ],
  asks: {
    views: { sky: SKY, answer: ANSWER },
    *steps(input) {
      const { climb, height, minutes } = input, list = (k) => ({ cells: minutes.map((x, i) => (i < k ? best(input, x) : '')), tone: { good: range(0, k) } })
      yield { say: `Each line is a balloon. Balloon 0 is at ${minus(height[0])} at minute 0 and climbs by ${climb[0]} with every minute.`, sky: sky(input, { 0: 'now' }, [[0, 0, 'now']]), answer: list(0) }
      yield { say: `Balloon 2 begins far down in the valley, at ${minus(height[2])}, but it climbs by ${climb[2]}. Balloon 3 sinks by ${-climb[3]}.`, sky: sky(input, { 2: 'now', 3: 'pair' }, [[3, 0, 'pair']]), answer: list(0) }
      yield { say: `Minute 4: balloon 0 is the highest, at ${best(input, 4)}. Return this height, not the number of the balloon.`, sky: sky(input, { 0: 'good' }, [[0, 4, 'good'], [1, 4, 'pair'], [2, 4, 'pair'], [3, 4, 'pair']]), answer: list(1) }
      yield { say: `Minute 8: now balloon 2 is above all others, at ${best(input, 8)}.`, sky: sky(input, { 2: 'good' }, [[2, 8, 'good']]), answer: list(2) }
      yield { say: `Minute −4 lies before the start. Balloon 3 was at ${best(input, -4)} then. Return ${spoken(minutes.map((x) => best(input, x)))}.`, sky: sky(input, { 3: 'good' }, [[3, -4, 'good']]), answer: list(3) }
    },
  },
  hidden: [
    { name: 'One balloon below the hill', in: { climb: [3], height: [-8], minutes: [2] }, breaks: 'A best height that begins at 0. The only balloon is at −2, and 0 is not the height of any balloon.', catches: ['Begins with a best height of 0'] },
    { name: 'Before minute 0', in: { climb: [5, -4, 1], height: [3, 2, 6], minutes: [-3, -1, 0] }, breaks: 'Treating minutes before the start as if nothing moved yet. The sinking balloon was the highest one there.', catches: ['Lets nothing move before minute 0', 'Takes the one that climbs fastest'] },
    { name: 'The start does not decide', in: { climb: [0, 2, 1], height: [9, 1, 4], minutes: [4, 6, 8] }, breaks: 'Choosing the balloon that is highest at minute 0. It is overtaken later.', catches: ['Takes the one that starts highest'] },
    { name: 'Same speed', in: { climb: [2, 2, 2], height: [1, 5, 3], minutes: [1, 7, -2] }, breaks: 'Looking for the minute in which two balloons meet. These never do, and a division by zero comes out.' },
    { name: 'All meet in one point', in: { climb: [-3, 0, 3, 1], height: [6, 6, 6, 6], minutes: [0, 2, -2] }, breaks: 'Throwing away a balloon that only touches the top, or one too many of those that are equally high.' },
    { name: 'The best falls from minute to minute', in: { climb: [-2, -5], height: [20, 21], minutes: [1, 4, 9] }, breaks: 'Keeping the best height of the minute before. Each asked minute begins anew.', catches: ['Keeps the best of the minute before'] },
    { name: 'The largest numbers', in: { climb: [1000, -1000, 0], height: [100000, 100000, -100000], minutes: [1000, -1000, 0] }, breaks: 'Swapping the two numbers of a balloon, so that the height is multiplied by the minute.', catches: ['Multiplies the height by the minute'] },
    { name: 'Most balloons and minutes, by chance', size: 1000, make: (r, n) => ({ climb: r.ints(n, -1000, 1000), height: r.ints(n, -100000, 100000), minutes: r.ints(2 * n, -1000, 1000) }), breaks: 'Any shortcut that looks at some balloons only. All 2 million heights can be worked out in time.', catches: ['Takes the one that climbs fastest', 'Takes the one that starts highest'] },
    { name: 'Every balloon leads once', size: 1000, make: 'worst', breaks: 'Throwing away balloons that are on top only for a short while. Here each of them has its moment.', catches: ['Takes the one that starts highest', 'Lets nothing move before minute 0'] },
  ],
  random: (r, n = r.int(1, 5)) => ({ climb: r.ints(n, -5, 5), height: r.ints(n, -12, 12), minutes: r.ints(r.int(1, 4), -6, 6) }),
  // Each line touches the curve x² / 4 from below, so each one is on top somewhere
  worst: (n) => { const climb = range(0, n).map((i) => i - (n >> 1)); return { climb, height: climb.map((c) => -Math.floor((c * c) / 4)), minutes: range(0, 2 * n).map((i) => (i * 7) % 1001 - 500) } },

  approaches: [
    {
      id: 'ask-every-balloon',
      name: 'Work out every height at every asked minute',
      time: 'O(n · q)', space: 'O(1)',
      growth: false,
      cost: 'n is the number of balloons and q the number of asked minutes. Each pair is one product and one comparison: 2 million of them for 1,000 balloons and 2,000 minutes.',
      idea: [
        'A balloon with a steady speed needs no step by step: after x minutes it has gained x times its climb, so it is at height + climb · x. This is right for negative x as well.',
        'For each asked minute go through all balloons, work out this number and keep the largest one. Begin with the first balloon and not with 0, because all of them may be below your hill.',
      ],
      right: 'The height at a minute is worked out exactly and not estimated, and every balloon is looked at for every minute. The largest of all these numbers is the height of the highest balloon by definition.',
      use: 'As long as the number of pairs stays in the millions. It is also the way to check every quicker one.',
      views: { sky: SKY, now: { type: 'row', label: 'height of each balloon at this minute' }, answer: ANSWER },
      *steps(input) {
        const { climb, height, minutes } = input, n = climb.length, answer = []
        const list = () => ({ cells: minutes.map((_, i) => answer[i] ?? ''), tone: answer.length ? { good: [answer.length - 1] } : {} })
        for (const x of minutes) {
          let top = -Infinity, lead = 0
          for (const b of range(0, n)) {
            const here = at(climb[b], height[b], x), better = here > top, before = top, old = lead
            if (better) { top = here; lead = b }
            const heights = { cells: range(0, n).map((i) => (i <= b ? at(climb[i], height[i], x) : '')), tone: { now: [b], ...(better ? {} : { good: [lead] }) } }
            yield { at: b ? ['look', ...(better ? ['best'] : [])] : 'first', say: `Minute ${minus(x)}, balloon ${b}: ${minus(height[b])} ${product(climb[b], x)} = ${minus(here)}. ${!b ? 'It is the first one, so it leads.' : better ? `Higher than ${minus(before)}, so it takes the lead from balloon ${old}.` : here === top ? 'As high as the leader, nothing changes.' : `Not higher than ${minus(top)}.`}`, vars: { best: top }, sky: sky(input, { [b]: 'now' }, [[b, x, 'now'], ...(lead !== b ? [[lead, x, 'good']] : [])]), now: heights, answer: list() }
          }
          answer.push(top)
          yield { at: 'done', say: `Minute ${minus(x)}: the highest is balloon ${lead}, at ${minus(top)}.`, vars: { best: top }, sky: sky(input, { [lead]: 'good' }, [[lead, x, 'good']]), now: { cells: climb.map((c, i) => at(c, height[i], x)), tone: { good: [lead] } }, answer: list() }
        }
        return answer
      },
      code: {
        python: `
def highest_balloon(climb, height, minutes):
    answer = []
    for x in minutes:
        best = height[0] + climb[0] * x            #@ first
        for b in range(1, len(climb)):
            here = height[b] + climb[b] * x        #@ look
            if here > best:
                best = here                        #@ best
        answer.append(best)                        #@ done
    return answer
`,
        js: `
function highestBalloon(climb, height, minutes) {
  const answer = [];
  for (const x of minutes) {
    let best = height[0] + climb[0] * x;           //@ first
    for (let b = 1; b < climb.length; b++) {
      const here = height[b] + climb[b] * x;       //@ look
      if (here > best) best = here;                //@ best
    }
    answer.push(best);                             //@ done
  }
  return answer;
}
`,
        java: `
class Solution {
  static int[] highestBalloon(int[] climb, int[] height, int[] minutes) {
    int[] answer = new int[minutes.length];
    for (int i = 0; i < minutes.length; i++) {
      int best = height[0] + climb[0] * minutes[i];   //@ first
      for (int b = 1; b < climb.length; b++) {
        int here = height[b] + climb[b] * minutes[i];   //@ look
        if (here > best) best = here;              //@ best
      }
      answer[i] = best;                            //@ done
    }
    return answer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> highestBalloon(vector<int>& climb, vector<int>& height, vector<int>& minutes) {
  vector<int> answer;
  for (int x : minutes) {
    int best = height[0] + climb[0] * x;           //@ first
    for (size_t b = 1; b < climb.size(); b++) {
      int here = height[b] + climb[b] * x;         //@ look
      if (here > best) best = here;                //@ best
    }
    answer.push_back(best);                        //@ done
  }
  return answer;
}
`,
      },
    },
    {
      id: 'only-the-leaders',
      name: 'Keep only the balloons that lead some time',
      time: 'O((n + q) · log n)', space: 'O(n)',
      growth: false,
      cost: 'The n balloons are sorted once, and then each goes into the list once and out at most once. Each of the q minutes then takes about ten comparisons instead of a thousand.',
      idea: [
        'Draw the height of each balloon over time. You get straight lines, and only the top edge of the picture counts. From left to right the leaders get steeper and steeper, because whoever overtakes has to climb faster.',
        'So go through the balloons from the smallest climb to the largest and keep the leaders in this order. When a new one comes, the last leader may have lost its turn: if the new one overtakes it no later than it overtook the one before, it is never alone on top. Take it out and look at the next one.',
        'For a question, take two neighbours in the middle of the list. If the right one is at least as high, the answer lies on the right, else on the left.',
      ],
      right: 'Two lines with different climbs meet once, and from there on the steeper one is above. A leader that is overtaken before its own turn begins has someone above it or level with it at every minute, so taking it out changes no answer. Among the others, the heights at one minute rise up to the best and fall behind it, and so a look at two neighbours shows the side.',
      use: 'When there are hundreds of thousands of balloons and minutes. In dynamic programming it is called the hull trick: there every earlier place is a line, and every later one asks for the best.',
      views: { sky: SKY, leaders: { type: 'row', label: 'leaders by climb, as balloon numbers', index: false }, answer: ANSWER },
      *steps(input) {
        const { climb, height, minutes } = input, n = climb.length, answer = [], leaders = []
        const order = range(0, n).sort((a, b) => climb[a] - climb[b] || height[a] - height[b])
        const list = (look = 'good') => ({ cells: minutes.map((_, i) => answer[i] ?? ''), tone: answer.length ? { [look]: [answer.length - 1] } : {} })
        const row = (tone) => ({ cells: leaders, tone }), kept = (look) => Object.fromEntries(leaders.map((b) => [b, look]))
        const late = (a, b, c) => (height[a] - height[b]) * (climb[c] - climb[b]) >= (height[b] - height[c]) * (climb[b] - climb[a])
        for (const b of order) {
          const out = []
          let why = ''
          if (leaders.length && climb[leaders.at(-1)] === climb[b]) { out.push(leaders.pop()); why = `Balloon ${out[0]} has the same climb and is ${height[out[0]] === height[b] ? 'no higher' : 'lower'}, so it goes. ` }
          const passed = []
          while (leaders.length > 1 && late(leaders.at(-2), leaders.at(-1), b)) { passed.push(leaders.pop()); out.push(passed.at(-1)) }
          if (passed.length) why += `It overtakes ${passed.length > 1 ? 'balloons' : 'balloon'} ${spoken(passed)} too early: ${passed.length > 1 ? 'they are' : 'that one is'} never alone on top and ${passed.length > 1 ? 'go' : 'goes'}. `
          leaders.push(b)
          yield { at: [...(passed.length ? ['out'] : []), 'in'], say: `Balloon ${b} ${moves(climb[b])}. ${why}${leaders.length === 1 ? `It ${out.length ? 'leads alone so far' : 'is the first leader, on the far left'}.` : `It overtakes balloon ${leaders.at(-2)} at the end.`}`, vars: {}, sky: sky(input, { ...kept('pair'), ...Object.fromEntries(out.map((x) => [x, 'bad'])), [b]: 'now' }, [], [...leaders, ...out]), leaders: row({ now: [leaders.length - 1] }), answer: list() }
        }
        for (const x of minutes) {
          let low = 0, high = leaders.length - 1
          if (!high) yield { at: [], say: `Minute ${minus(x)}: there is only one leader, balloon ${leaders[0]}.`, vars: {}, sky: sky(input, kept('pair'), [[leaders[0], x, 'now']], leaders), leaders: row({ now: [0] }), answer: list('kept') }
          while (low < high) {
            const mid = (low + high) >> 1, [a, b] = [leaders[mid], leaders[mid + 1]], [p, q] = [a, b].map((i) => at(climb[i], height[i], x)), right = p <= q
            if (right) low = mid + 1
            else high = mid
            yield { at: ['compare', right ? 'right' : 'left'], say: `Minute ${minus(x)}: balloon ${a} is at ${minus(p)}, its right neighbour ${b} at ${minus(q)}. ${right ? `So ${low === high ? `the leader is ${b}` : `look from ${b} on to the right`}.` : `So ${low === high ? `the leader is ${a}` : `look from ${a} on to the left`}.`}`, vars: { low, high }, sky: sky(input, kept('pair'), [[a, x, right ? 'pair' : 'now'], [b, x, right ? 'now' : 'pair']], leaders), leaders: row({ now: range(low, high + 1), gone: range(0, leaders.length).filter((i) => i < low || i > high) }), answer: list('kept') }
          }
          const b = leaders[low], top = at(climb[b], height[b], x)
          answer.push(top)
          yield { at: 'done', say: `Minute ${minus(x)}: balloon ${b} is on top, at ${minus(height[b])} ${product(climb[b], x)} = ${minus(top)}.`, vars: {}, sky: sky(input, { ...kept('pair'), [b]: 'good' }, [[b, x, 'good']], leaders), leaders: row({ good: [low] }), answer: list() }
        }
        return answer
      },
      code: {
        python: `
def highest_balloon(climb, height, minutes):
    def too_early(a, b, c):
        return ((a[1] - b[1]) * (c[0] - b[0])
                >= (b[1] - c[1]) * (b[0] - a[0]))

    leaders = []
    for new in sorted(zip(climb, height)):
        if leaders and leaders[-1][0] == new[0]:
            leaders.pop()
        while len(leaders) > 1 and too_early(leaders[-2], leaders[-1], new):
            leaders.pop()                          #@ out
        leaders.append(new)                        #@ in

    def at(place, x):
        return leaders[place][1] + leaders[place][0] * x

    answer = []
    for x in minutes:
        low, high = 0, len(leaders) - 1
        while low < high:
            mid = (low + high) // 2
            if at(mid, x) <= at(mid + 1, x):       #@ compare
                low = mid + 1                      #@ right
            else:
                high = mid                         #@ left
        answer.append(at(low, x))                  #@ done
    return answer
`,
        js: `
function highestBalloon(climb, height, minutes) {
  const tooEarly = (a, b, c) =>
    (a[1] - b[1]) * (c[0] - b[0]) >= (b[1] - c[1]) * (b[0] - a[0]);

  const leaders = [];
  const sorted = climb.map((c, b) => [c, height[b]]);
  sorted.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const now of sorted) {
    if (leaders.length && leaders.at(-1)[0] === now[0]) leaders.pop();
    while (leaders.length > 1 && tooEarly(leaders.at(-2), leaders.at(-1), now)) {
      leaders.pop();                               //@ out
    }
    leaders.push(now);                             //@ in
  }

  const at = (place, x) => leaders[place][1] + leaders[place][0] * x;
  return minutes.map((x) => {
    let low = 0, high = leaders.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (at(mid, x) <= at(mid + 1, x)) {          //@ compare
        low = mid + 1;                             //@ right
      } else {
        high = mid;                                //@ left
      }
    }
    return at(low, x);                             //@ done
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] highestBalloon(int[] climb, int[] height, int[] minutes) {
    int n = climb.length, size = 0;
    int[][] sorted = new int[n][], leaders = new int[n][];
    for (int b = 0; b < n; b++) sorted[b] = new int[] {climb[b], height[b]};
    Arrays.sort(sorted, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    for (int[] now : sorted) {
      if (size > 0 && leaders[size - 1][0] == now[0]) size--;
      while (size > 1 && tooEarly(leaders[size - 2], leaders[size - 1], now)) {
        size--;                                    //@ out
      }
      leaders[size++] = now;                       //@ in
    }

    int[] answer = new int[minutes.length];
    for (int i = 0; i < minutes.length; i++) {
      int x = minutes[i], low = 0, high = size - 1;
      while (low < high) {
        int mid = (low + high) / 2;
        if (at(leaders[mid], x) <= at(leaders[mid + 1], x)) {   //@ compare
          low = mid + 1;                           //@ right
        } else {
          high = mid;                              //@ left
        }
      }
      answer[i] = at(leaders[low], x);             //@ done
    }
    return answer;
  }

  static boolean tooEarly(int[] a, int[] b, int[] c) {
    return (a[1] - b[1]) * (c[0] - b[0]) >= (b[1] - c[1]) * (b[0] - a[0]);
  }

  static int at(int[] balloon, int x) {
    return balloon[1] + balloon[0] * x;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;
using Balloon = pair<int, int>;

bool tooEarly(const Balloon& a, const Balloon& b, const Balloon& c) {
  return (a.second - b.second) * (c.first - b.first)
      >= (b.second - c.second) * (b.first - a.first);
}

int at(const Balloon& balloon, int x) {
  return balloon.second + balloon.first * x;
}

vector<int> highestBalloon(vector<int>& climb, vector<int>& height, vector<int>& minutes) {
  vector<Balloon> sorted, leaders;
  for (size_t b = 0; b < climb.size(); b++) sorted.push_back({climb[b], height[b]});
  sort(sorted.begin(), sorted.end());
  for (const Balloon& now : sorted) {
    if (!leaders.empty() && leaders.back().first == now.first) leaders.pop_back();
    while (leaders.size() > 1
           && tooEarly(leaders[leaders.size() - 2], leaders.back(), now)) {
      leaders.pop_back();                          //@ out
    }
    leaders.push_back(now);                        //@ in
  }

  vector<int> answer;
  for (int x : minutes) {
    int low = 0, high = (int)leaders.size() - 1;
    while (low < high) {
      int mid = (low + high) / 2;
      if (at(leaders[mid], x) <= at(leaders[mid + 1], x)) {   //@ compare
        low = mid + 1;                             //@ right
      } else {
        high = mid;                                //@ left
      }
    }
    answer.push_back(at(leaders[low], x));         //@ done
  }
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Begins with a best height of 0',
      js: `
function highestBalloon(climb, height, minutes) {
  return minutes.map((x) => {
    let best = 0;
    for (let b = 0; b < climb.length; b++) best = Math.max(best, height[b] + climb[b] * x);
    return best;
  });
}
`,
    },
    {
      name: 'Takes the one that climbs fastest',
      js: `
function highestBalloon(climb, height, minutes) {
  let lead = 0;
  for (let b = 1; b < climb.length; b++) if (climb[b] > climb[lead]) lead = b;
  return minutes.map((x) => height[lead] + climb[lead] * x);
}
`,
    },
    {
      name: 'Takes the one that starts highest',
      js: `
function highestBalloon(climb, height, minutes) {
  let lead = 0;
  for (let b = 1; b < climb.length; b++) if (height[b] > height[lead]) lead = b;
  return minutes.map((x) => height[lead] + climb[lead] * x);
}
`,
    },
    {
      name: 'Multiplies the height by the minute',
      js: `
function highestBalloon(climb, height, minutes) {
  return minutes.map((x) => {
    let best = -Infinity;
    for (let b = 0; b < climb.length; b++) best = Math.max(best, climb[b] + height[b] * x);
    return best;
  });
}
`,
    },
    {
      name: 'Lets nothing move before minute 0',
      js: `
function highestBalloon(climb, height, minutes) {
  return minutes.map((x) => {
    let best = -Infinity;
    for (let b = 0; b < climb.length; b++) best = Math.max(best, height[b] + climb[b] * Math.max(0, x));
    return best;
  });
}
`,
    },
    {
      name: 'Keeps the best of the minute before',
      js: `
function highestBalloon(climb, height, minutes) {
  let best = -Infinity;
  return minutes.map((x) => {
    for (let b = 0; b < climb.length; b++) best = Math.max(best, height[b] + climb[b] * x);
    return best;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning the best height at 0', text: 'If all balloons are below the hill, 0 is larger than all of them, and no balloon is at 0. Begin with the height of the first balloon, or with a number below everything that can come.', wrong: 'Begins with a best height of 0', shows: { climb: [1, 0], height: [-5, -3], minutes: [1] } },
    { title: 'Choosing one balloon for all minutes', text: 'The one that climbs fastest wins in the end, but it may begin far below. Who is on top changes with the minute, so the choice has to be made anew for each one.', wrong: 'Takes the one that climbs fastest', shows: { climb: [3, 0], height: [-4, 2], minutes: [1, 4] } },
    { title: 'Forgetting to begin anew', text: 'The best height belongs to one minute. If it is kept for the next one, the answers can never fall, although all balloons may be sinking.', wrong: 'Keeps the best of the minute before', shows: { climb: [-1], height: [6], minutes: [0, 3] } },
  ],
  questions: [
    { q: 'What does this have to do with dynamic programming?', a: 'Often an entry of a table is the best of all earlier ones, each with a price like b + a · x, where x belongs to the new entry. Then every earlier entry is a balloon, and the new one asks for the highest or lowest line at x.' },
    { q: 'What if the lowest balloon is wanted?', a: 'Turn all signs around: the lowest of the heights is minus the highest of the negative heights. Or keep the smallest number in the loop. The leaders are then the bottom edge, and they get flatter from left to right.' },
    { q: 'How many leaders can there be?', a: 'All of them. If the lines touch a curve like x² / 4 from below, each one is on top for a moment. But with whole climbs from −1,000 to 1,000 there are never more than 2,001, because of equal climbs only the highest balloon counts.' },
    { q: 'What if new balloons join between the questions?', a: 'Then the sorted list has to take one in at any place, or you keep a tree over the minutes in which each node remembers one line. That tree is known under the name of Li Chao.' },
  ],
  related: ['highest-line-at-a-place', 'cheapest-jumps-with-a-squared-price'],
}
