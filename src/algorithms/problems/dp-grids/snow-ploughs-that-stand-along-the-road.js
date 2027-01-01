const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a).map((i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const byPlace = (ploughs) => [...ploughs].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
const stretch = (a, b) => (a === b ? `kilometre ${a}` : a + 1 === b ? `kilometres ${a} and ${b}` : `kilometres ${a} to ${b}`)
// What the plough cannot reach keeps the best value from before, all in one step
const carry = (best, j) => { for (let x = j; x < best.length; x++) best[x] = Math.max(best[x], best[x - 1]); return { good: between(j, best.length).map((x) => [0, x]), pair: [[0, j - 1]] } }
const outOfReach = (best, j) => `${j === best.length - 1 ? `Kilometre ${j} is` : `Kilometres ${j} to ${best.length - 1} are`} too far away for it. The best from one place further left is carried on.`
// What has been earned when this plough begins behind b and stops just before its own place
const worthOf = (best, place, pay, b) => best[b] + pay * (place - 1 - b)
const sheet = (best, worth = {}) => ({ rows: [[...best], upTo(best.length).map((b) => worth[b] ?? '')], top: upTo(best.length), left: ['best', 'worth'] })
const nearMiddle = (n, i) => Math.min(n, Math.max(1, (n >> 1) - 50 + i))
const crowd = (r, n, many, arm) => Array.from({ length: many }, () => [r.int(1, n), arm(), r.int(1, 10000)])

export default {
  rank: 20029,
  title: 'Snow ploughs that stand along the road',
  known: ['monotonic queue optimisation'],
  also: ['clearing a road for the most money', 'dynamic programming with a monotonic queue', 'deque optimisation'],
  level: 'very hard',
  sections: ['sliding-window', 'stacks-and-queues'],
  parts: { 'dp-grids': 'knapsack', 'sliding-window': 'monotonic-queue', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['dynamic programming', 'queue', 'sorting', 'sliding window'],
  topics: [],
  about: 'It has snowed all night, and the ploughs stand here and there along the road. Which one clears which stretch, so that all together earn the most?',

  task: [
    'A snowed-in road is `road` kilometres long, and its kilometres are numbered from 1. Some ploughs were left standing along it. `ploughs` holds three numbers for each: the kilometre it stands at, how many kilometres it can clear before its tank is empty, and what it is paid for each of them.',
    'A plough clears one stretch without a gap, and the kilometre it stands at has to be part of it. Or it stays where it is and earns nothing. No kilometre is cleared twice, and some may keep their snow.',
    'Return the most money all ploughs can earn together.',
  ],
  call: {
    name: 'mostEarned',
    takes: {
      road: { type: 'int', label: 'Kilometres of the road', min: 1, max: 16000, most: 8 },
      ploughs: { type: 'int[][]', label: 'Place, longest stretch, pay', min: 1, max: 16000, least: 1, upTo: 100, most: 4 },
    },
    gives: 'int',
    valid({ road, ploughs }) {
      if (ploughs.some((p) => p.length !== 3)) return 'Each plough needs three numbers: its kilometre, how many it can clear, and the pay for each.'
      if (ploughs.some((p) => p[0] > road)) return `The road has ${road} kilometres, and one plough stands further on.`
      if (ploughs.some((p) => p[2] > 10000)) return 'The pay for a kilometre is 10,000 at most.'
    },
  },
  examples: [
    { in: { road: 7, ploughs: [[7, 3, 6], [4, 3, 7], [5, 2, 8]] }, out: 43, why: 'Kilometres 2 to 4 for 7 each, 5 and 6 for 8 each, and kilometre 7 for 6: 21 + 16 + 6. Kilometre 1 keeps its snow.' },
    { in: { road: 5, ploughs: [[3, 6, 5], [4, 2, 2]] }, out: 25, why: 'The first one clears the whole road. The second would only take kilometres away from it, so it stays where it is.' },
    { in: { road: 6, ploughs: [[1, 2, 3], [6, 2, 4]] }, out: 14, why: 'Two kilometres at each end, for 3 and for 4 each: 6 + 8. Nobody gets to the middle of the road.' },
  ],
  limits: [
    { is: '1 to 16,000 kilometres', so: 'One plough in the middle can choose between 64 million stretches. Trying them all is too slow when a hundred ploughs do it.' },
    { is: '1 to 100 ploughs', so: 'One walk along the road for each of them is 1.6 million steps, and that is quick.' },
    { is: 'A pay from 1 to 10,000 for each kilometre', met: ({ ploughs }) => ploughs.some((p) => p[2] === 10000), so: 'All together earn at most 160 million, which fits into an `int`.' },
  ],
  hints: [
    'In which order should you deal with the ploughs, so that the road on the left is always finished?',
    'Let `best[j]` be the most that can be earned on the first j kilometres. A new plough begins its stretch somewhere on the left of its place and ends it there or further right. What does it add?',
    'Split its pay at its own kilometre. The part on the left depends on the beginning only, the rest on the end only. When the end moves to the right, which beginnings fall away?',
  ],
  asks: {
    views: { road: { type: 'grid', label: 'ploughs, and pay for each kilometre' } },
    *steps() {
      const draw = (say, paid, tone) => ({ say, road: { rows: [['', '', '', 7, 8, '', 6], paid.map((x) => x || '')], top: between(1, 8), left: ['plough', 'pay'], tone } })
      yield draw('Seven kilometres and three ploughs, at kilometres 4, 5 and 7. They are paid 7, 8 and 6 for each one.', Array(7).fill(0), { now: [[0, 3], [0, 4], [0, 6]] })
      yield draw('The one at kilometre 5 is paid best and can clear two. Say it clears 4 and 5, which brings 16.', [0, 0, 0, 8, 8, 0, 0], { now: [[0, 4]], good: [[1, 3], [1, 4]] })
      yield draw('Then the one at kilometre 4 cannot work at all, for its own place is clear already. The last one clears 6 and 7: 16 + 12 = 28.', [0, 0, 0, 8, 8, 6, 6], { bad: [[0, 3], [1, 3]], good: [[1, 5], [1, 6]] })
      yield draw('Better it clears 5 and 6. Now the one at kilometre 4 gets 2, 3 and 4, and for the last one only its own is left.', [0, 7, 7, 7, 8, 8, 6], { good: between(1, 7).map((c) => [1, c]) })
      yield draw('21 + 16 + 6 = 43, and no other plan brings more. Kilometre 1 is too far away for everybody. Return 43.', [0, 7, 7, 7, 8, 8, 6], { good: between(1, 7).map((c) => [1, c]), gone: [[1, 0]] })
    },
  },
  hidden: [
    { name: 'One kilometre, one plough', in: { road: 1, ploughs: [[1, 1, 1]] }, breaks: 'Counting from 0. The only kilometre has the number 1, and it is beginning and end at the same time.' },
    { name: 'From right to left', in: { road: 6, ploughs: [[6, 2, 3], [4, 2, 3], [2, 2, 3]] }, breaks: 'Dealing with the ploughs in the given order. Whichever stands further left comes too late then.', catches: ['Takes the ploughs as they come'] },
    { name: 'One that had better rest', in: { road: 5, ploughs: [[2, 3, 1], [3, 5, 4]] }, breaks: 'Giving each plough at least one kilometre. The second one can do the whole road for four times the pay.', catches: ['Lets every plough work'] },
    { name: 'Nobody gets to the middle', in: { road: 7, ploughs: [[1, 2, 3], [7, 2, 5]] }, breaks: 'Beginning each stretch where the one before it ended. Kilometres 3 to 5 keep their snow.', catches: ['Leaves no gap in between'] },
    { name: 'Two at one place', in: { road: 5, ploughs: [[3, 3, 2], [3, 2, 4]] }, breaks: 'Letting both of them work. Each stretch must contain kilometre 3, so only one of them can.' },
    { name: 'A free stretch far away', in: { road: 6, ploughs: [[1, 2, 3], [2, 3, 5]] }, breaks: 'Forgetting where a plough stands. Kilometres 5 and 6 are free, but the first one cannot get there.', catches: ['Forgets where the plough stands'] },
    { name: 'Room on the other side', in: { road: 5, ploughs: [[3, 3, 5], [2, 2, 4]] }, breaks: 'Letting the best paid one choose first. It should keep to the right, so that kilometres 1 and 2 are left for the other one.', catches: ['Lets the best paid choose first'] },
    { name: 'Largest size, small tanks', size: 16000, make: (r, n) => ({ road: n, ploughs: crowd(r, n, 100, () => r.int(1, 300)) }), breaks: 'Any way that leaves no gaps. A hundred ploughs with small tanks cannot clear a road of this length.', catches: ['Leaves no gap in between', 'Takes the ploughs as they come'] },
    { name: 'Largest size, one is the best', size: 16000, make: (r, n) => ({ road: n, ploughs: r.shuffle([[n >> 1, n, 10000], ...r.list(99, (i) => [nearMiddle(n, i), n, 1])]) }), want: () => 160000000, breaks: 'Trying each pair of a beginning and an end. In the middle of the road these are 64 million for each of the hundred ploughs.', catches: ['every-stretch', 'Lets every plough work'] },
    { name: 'Largest size, all near the middle', size: 16000, make: 'worst', breaks: 'Searching the best beginning again for each end. It changes only when it gets out of reach.', catches: ['every-stretch'] },
    { name: 'Largest size, by chance', size: 16000, make: 'random', breaks: 'Letting the best paid one choose first. Here each could clear most of the road, and many a cheap one in between has to rest.', catches: ['every-stretch', 'Lets the best paid choose first', 'Lets every plough work'] },
  ],
  random: (r, n) => {
    if (n) return { road: n, ploughs: crowd(r, n, 100, () => r.int(12000, 16000)) }
    const road = r.int(1, 8)
    return { road, ploughs: r.list(r.int(1, 4), () => [r.int(1, road), r.int(1, 5), r.int(1, 9)]) }
  },
  worst: (n) => ({ road: n, ploughs: upTo(100).map((i) => [nearMiddle(n, i), n, 5000 + ((i * 37) % 101)]) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Try each stretch of each plough',
      time: 'O(k · n²)', space: 'O(n)', growth: false,
      cost: 'k ploughs, n kilometres. In the middle of the longest road there are 8,000 beginnings and 8,000 ends, so 64 million stretches for one plough and 6,400 million for a hundred.',
      idea: [
        'Sort the ploughs by their place. `best[j]` is the most that the ploughs so far can earn on the first j kilometres.',
        'A new plough may end its stretch at its own kilometre or at any one on the right of it. For each such end try all beginnings on the left that are not too far away: what was earned before the beginning, plus the pay for the stretch.',
        'If it stays where it is, the old value stays too. And if kilometre j is left out, the value of j - 1 is good enough.',
      ],
      right: 'Two ploughs that both work never change their order: each stretch contains its own place and they do not overlap, so the stretches lie in the same order as the ploughs. So the sorted order is enough. In the best plan for j kilometres either the last of them keeps its snow, or the new plough does not work, or its stretch ends at j and begins somewhere. All three cases are tried.',
      use: 'When the stretches are short, say up to a few hundred kilometres. It is also a good way to check a quicker solution.',
      views: { sheet: { type: 'grid', label: 'best: most for the first j kilometres' } },
      *steps({ road, ploughs }) {
        const best = Array(road + 1).fill(0)
        const draw = (at, say, vars = {}, tone = {}, worth = {}) => ({ at, say, vars, sheet: { ...sheet(best, worth), left: ['best', 'try'], tone } })
        yield draw('begin', `Nothing is cleared yet, so the best is 0 everywhere. Then come the ploughs, sorted by place: ${spoken(byPlace(ploughs).map((p) => p[0]))}.`)
        for (const [place, most, pay] of byPlace(ploughs)) {
          for (let j = place; j <= road; j++) {
            const before = Math.max(best[j], best[j - 1]), from = between(Math.max(0, j - most), place)
            best[j] = before
            if (!from.length) { const tone = carry(best, j); yield draw('leave', outOfReach(best, j), { place, j }, tone); break }
            const made = from.map((b) => best[b] + pay * (j - b)), top = Math.max(...made), b = from[made.indexOf(top)]
            best[j] = Math.max(before, top)
            yield draw(['leave', 'try'], `Plough at ${place}, end at ${j}: ${from.length === 1 ? 'one beginning' : `${from.length} beginnings`}. The best is ${stretch(b + 1, j)}: ${best[b]} + ${pay * (j - b)} = ${top}.${top < before ? ` But ${before} without it is more.` : ''}`, { place, j }, { good: [[0, j]], pair: from.map((x) => [0, x]), now: [[1, b]] }, Object.fromEntries(from.map((x, i) => [x, made[i]])))
          }
        }
        yield draw('end', `All have had their turn. On the whole road ${best[road]} can be earned.`, {}, { good: [[0, road]] })
        return best[road]
      },
      code: {
        python: `
def most_earned(road, ploughs):
    best = [0] * (road + 1)                                #@ begin
    for place, most, pay in sorted(ploughs):
        for j in range(place, road + 1):
            best[j] = max(best[j], best[j - 1])            #@ leave
            for b in range(max(0, j - most), place):
                best[j] = max(best[j], best[b] + pay * (j - b))   #@ try
    return best[road]                                      #@ end
`,
        js: `
function mostEarned(road, ploughs) {
  const best = new Array(road + 1).fill(0);                //@ begin
  for (const [place, most, pay] of [...ploughs].sort((a, b) => a[0] - b[0])) {
    for (let j = place; j <= road; j++) {
      best[j] = Math.max(best[j], best[j - 1]);            //@ leave
      for (let b = Math.max(0, j - most); b < place; b++) {
        best[j] = Math.max(best[j], best[b] + pay * (j - b));   //@ try
      }
    }
  }
  return best[road];                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostEarned(int road, int[][] ploughs) {
    int[][] sorted = ploughs.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);
    int[] best = new int[road + 1];                        //@ begin
    for (int[] plough : sorted) {
      int place = plough[0], most = plough[1], pay = plough[2];
      for (int j = place; j <= road; j++) {
        best[j] = Math.max(best[j], best[j - 1]);          //@ leave
        for (int b = Math.max(0, j - most); b < place; b++) {
          best[j] = Math.max(best[j], best[b] + pay * (j - b));   //@ try
        }
      }
    }
    return best[road];                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEarned(int road, vector<vector<int>> ploughs) {
  sort(ploughs.begin(), ploughs.end());
  vector<int> best(road + 1, 0);                           //@ begin
  for (auto& plough : ploughs) {
    int place = plough[0], most = plough[1], pay = plough[2];
    for (int j = place; j <= road; j++) {
      best[j] = max(best[j], best[j - 1]);                 //@ leave
      for (int b = max(0, j - most); b < place; b++) {
        best[j] = max(best[j], best[b] + pay * (j - b));   //@ try
      }
    }
  }
  return best[road];                                       //@ end
}
`,
      },
    },
    {
      id: 'queue-of-beginnings',
      name: 'A queue of useful beginnings',
      time: 'O(k · n)', space: 'O(n)', growth: false,
      cost: 'For each plough, each beginning enters the queue once and leaves it once at most, and each end looks at the front only. That is at most 32,000 steps for one plough.',
      idea: [
        'Split the pay at the place of the plough. The `worth` of a beginning is what was earned before it, plus the pay up to the kilometre just before the plough. From there on, each beginning earns the same.',
        'So only the worth decides. Of two beginnings the one on the left gets out of reach first when the end moves to the right. If it is not worth more than the other, it is never needed.',
        'Put the beginnings into a queue from left to right and throw out from the back what is not worth more than the new one. The front is the best. When it is too far away, it falls out, and the next one is the best.',
      ],
      right: 'A beginning is thrown out only if a later one is worth at least as much. The later one stays in reach longer, so it can take its place for every end. The worth falls from the front to the back of the queue, hence the front is the best of all beginnings still in reach.',
      use: 'Whenever the best of a window is asked and the window moves. It also works when both borders move, which the shorter way below does not.',
      views: { sheet: { type: 'grid', label: 'best, below it worth of each beginning' }, queue: { type: 'queue', label: 'useful beginnings, the best in front' } },
      *steps({ road, ploughs }) {
        const best = Array(road + 1).fill(0)
        const draw = (at, say, vars = {}, tone = {}, worth = {}, queue = []) => ({ at, say, vars, sheet: { ...sheet(best, worth), left: undefined, tone }, queue: { cells: queue } })
        yield draw('begin', `Nothing is cleared yet. The ploughs come sorted by place: ${spoken(byPlace(ploughs).map((p) => p[0]))}. Place 0 is the start of the road.`)
        for (const [place, most, pay] of byPlace(ploughs)) {
          const from = between(Math.max(0, place - most), place), worth = Object.fromEntries(from.map((b) => [b, worthOf(best, place, pay, b)])), out = []
          let queue = []
          for (const b of from) { while (queue.length && worth[queue.at(-1)] <= worth[b]) out.push(queue.pop()); queue.push(b) }
          yield draw(['enter', ...(out.length ? ['useless'] : [])], `Plough at ${place}, pay ${pay}. It can begin behind ${spoken(from, 'or')}. ${out.length ? `Useless, because a later one is worth at least as much: ${spoken(out.sort((a, b) => a - b))}.` : from.length > 1 ? 'The further left, the more it is worth, so all stay.' : 'There is no other choice.'}`, { place, most, pay }, { now: [[0, place]], pair: queue.map((b) => [1, b]), gone: out.map((b) => [1, b]) }, worth, [...queue])
          for (let j = place; j <= road; j++) {
            const before = Math.max(best[j], best[j - 1]), far = queue.filter((b) => j - b > most)
            queue = queue.filter((b) => j - b <= most)
            best[j] = before
            if (!queue.length) { const tone = carry(best, j); yield draw(['leave', ...(far.length ? ['far'] : [])], outOfReach(best, j), { j }, tone, worth, []); break }
            const top = worth[queue[0]] + pay * (j - place + 1)
            best[j] = Math.max(before, top)
            yield draw(['leave', ...(far.length ? ['far'] : []), 'front'], `End at ${j}: ${far.length ? `${spoken(far)} ${far.length === 1 ? 'is' : 'are'} too far away now. ` : ''}${queue[0]} is in front, ${worth[queue[0]]} + ${pay * (j - place + 1)} = ${top}.${top < before ? ` But ${before} without it is more.` : ''}`, { j }, { good: [[0, j]], now: [[1, queue[0]]] }, worth, [...queue])
          }
        }
        yield draw('end', `All have had their turn. On the whole road ${best[road]} can be earned.`, {}, { good: [[0, road]] })
        return best[road]
      },
      code: {
        python: `
from collections import deque


def most_earned(road, ploughs):
    best = [0] * (road + 1)                                #@ begin
    for place, most, pay in sorted(ploughs):
        queue = deque()
        for b in range(max(0, place - most), place):
            worth = best[b] + pay * (place - 1 - b)        #@ enter
            while queue and queue[-1][1] <= worth:
                queue.pop()                                #@ useless
            queue.append((b, worth))
        for j in range(place, road + 1):
            best[j] = max(best[j], best[j - 1])            #@ leave
            while queue and j - queue[0][0] > most:
                queue.popleft()                            #@ far
            if queue:
                best[j] = max(best[j], queue[0][1] + pay * (j - place + 1))   #@ front
    return best[road]                                      #@ end
`,
        js: `
function mostEarned(road, ploughs) {
  const best = new Array(road + 1).fill(0);                //@ begin
  for (const [place, most, pay] of [...ploughs].sort((a, b) => a[0] - b[0])) {
    const queue = [];
    let front = 0;
    for (let b = Math.max(0, place - most); b < place; b++) {
      const worth = best[b] + pay * (place - 1 - b);       //@ enter
      while (queue.length > 0 && queue[queue.length - 1][1] <= worth) {
        queue.pop();                                       //@ useless
      }
      queue.push([b, worth]);
    }
    for (let j = place; j <= road; j++) {
      best[j] = Math.max(best[j], best[j - 1]);            //@ leave
      while (front < queue.length && j - queue[front][0] > most) {
        front++;                                           //@ far
      }
      if (front < queue.length) {
        best[j] = Math.max(best[j], queue[front][1] + pay * (j - place + 1));   //@ front
      }
    }
  }
  return best[road];                                       //@ end
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.Arrays;

class Solution {
  static int mostEarned(int road, int[][] ploughs) {
    int[][] sorted = ploughs.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);
    int[] best = new int[road + 1];                        //@ begin
    for (int[] plough : sorted) {
      int place = plough[0], most = plough[1], pay = plough[2];
      ArrayDeque<int[]> queue = new ArrayDeque<>();
      for (int b = Math.max(0, place - most); b < place; b++) {
        int worth = best[b] + pay * (place - 1 - b);       //@ enter
        while (!queue.isEmpty() && queue.peekLast()[1] <= worth) {
          queue.pollLast();                                //@ useless
        }
        queue.addLast(new int[] {b, worth});
      }
      for (int j = place; j <= road; j++) {
        best[j] = Math.max(best[j], best[j - 1]);          //@ leave
        while (!queue.isEmpty() && j - queue.peekFirst()[0] > most) {
          queue.pollFirst();                               //@ far
        }
        if (!queue.isEmpty()) {
          int made = queue.peekFirst()[1] + pay * (j - place + 1);   //@ front
          best[j] = Math.max(best[j], made);
        }
      }
    }
    return best[road];                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

int mostEarned(int road, vector<vector<int>> ploughs) {
  sort(ploughs.begin(), ploughs.end());
  vector<int> best(road + 1, 0);                           //@ begin
  for (auto& plough : ploughs) {
    int place = plough[0], most = plough[1], pay = plough[2];
    deque<pair<int, int>> queue;
    for (int b = max(0, place - most); b < place; b++) {
      int worth = best[b] + pay * (place - 1 - b);         //@ enter
      while (!queue.empty() && queue.back().second <= worth) {
        queue.pop_back();                                  //@ useless
      }
      queue.push_back({b, worth});
    }
    for (int j = place; j <= road; j++) {
      best[j] = max(best[j], best[j - 1]);                 //@ leave
      while (!queue.empty() && j - queue.front().first > most) {
        queue.pop_front();                                 //@ far
      }
      if (!queue.empty()) {
        best[j] = max(best[j], queue.front().second + pay * (j - place + 1));   //@ front
      }
    }
  }
  return best[road];                                       //@ end
}
`,
      },
    },
    {
      id: 'best-from-here-on',
      name: 'Note the best from each place on',
      time: 'O(k · n)', space: 'O(n)', growth: false,
      cost: 'One walk to the left and one to the right for each plough, together never longer than the road: at most 1.6 million steps.',
      idea: [
        'The beginnings in reach are always a row that ends just before the plough. Only its left border moves. So no queue is needed.',
        'Walk from the plough to the left and note at each place the best worth between there and the plough. Then walk to the right, and for each end look up the note at the left border.',
        'All beginnings lie on the left of the plough and all ends from its place on. So one list `best` is enough: what is read is never changed in the same round.',
      ],
      right: 'For the end j the allowed beginnings are all from j - most up to the place just before the plough. The note at the left border is the largest worth of exactly these. Adding the pay from the plough to j gives the best stretch that ends at j.',
      use: 'The shortest answer here. Look for it whenever one border of the window stands still: then notes from one side do what a queue does.',
      views: { sheet: { type: 'grid', label: 'best, and the best worth from there on' } },
      *steps({ road, ploughs }) {
        const best = Array(road + 1).fill(0)
        const draw = (at, say, vars = {}, tone = {}, notes = {}) => ({ at, say, vars, sheet: { ...sheet(best, notes), left: ['best', 'top'], tone } })
        yield draw('begin', `Nothing is cleared yet. The ploughs come sorted by place: ${spoken(byPlace(ploughs).map((p) => p[0]))}. Place 0 is the start of the road.`)
        for (const [place, most, pay] of byPlace(ploughs)) {
          const first = Math.max(0, place - most), notes = {}
          let top = 0
          for (let b = place - 1; b >= first; b--) { top = Math.max(top, worthOf(best, place, pay, b)); notes[b] = top }
          yield draw('note', `Plough at ${place}, pay ${pay}, at most ${most}. Walk to the left from there and note the best worth so far: ${spoken(between(first, place).reverse().map((b) => notes[b]))}.`, { place, most, pay }, { now: [[0, place]], pair: between(first, place).map((b) => [1, b]) }, notes)
          for (let j = place; j <= road; j++) {
            const before = Math.max(best[j], best[j - 1]), b = Math.max(0, j - most)
            best[j] = before
            if (b >= place) { const tone = carry(best, j); yield draw('leave', outOfReach(best, j), { j }, tone, notes); break }
            const made = notes[b] + pay * (j - place + 1)
            best[j] = Math.max(before, made)
            yield draw(['leave', 'look'], `End at ${j}: it can begin behind ${b}${b < place - 1 ? ' or later' : ''}. The note there says ${notes[b]}, and ${notes[b]} + ${pay * (j - place + 1)} = ${made}.${made < before ? ` But ${before} without it is more.` : ''}`, { j, b }, { good: [[0, j]], now: [[1, b]] }, notes)
          }
        }
        yield draw('end', `All have had their turn. On the whole road ${best[road]} can be earned.`, {}, { good: [[0, road]] })
        return best[road]
      },
      code: {
        python: `
def most_earned(road, ploughs):
    best = [0] * (road + 1)                                #@ begin
    for place, most, pay in sorted(ploughs):
        top = [0] * (place + 1)
        for b in range(place - 1, max(0, place - most) - 1, -1):
            top[b] = max(top[b + 1], best[b] + pay * (place - 1 - b))   #@ note
        for j in range(place, road + 1):
            best[j] = max(best[j], best[j - 1])            #@ leave
            b = max(0, j - most)
            if b < place:
                best[j] = max(best[j], top[b] + pay * (j - place + 1))   #@ look
    return best[road]                                      #@ end
`,
        js: `
function mostEarned(road, ploughs) {
  const best = new Array(road + 1).fill(0);                //@ begin
  for (const [place, most, pay] of [...ploughs].sort((a, b) => a[0] - b[0])) {
    const top = new Array(place + 1).fill(0);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) {
      top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));   //@ note
    }
    for (let j = place; j <= road; j++) {
      best[j] = Math.max(best[j], best[j - 1]);            //@ leave
      const b = Math.max(0, j - most);
      if (b < place) {
        best[j] = Math.max(best[j], top[b] + pay * (j - place + 1));   //@ look
      }
    }
  }
  return best[road];                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostEarned(int road, int[][] ploughs) {
    int[][] sorted = ploughs.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);
    int[] best = new int[road + 1];                        //@ begin
    for (int[] plough : sorted) {
      int place = plough[0], most = plough[1], pay = plough[2];
      int[] top = new int[place + 1];
      for (int b = place - 1; b >= Math.max(0, place - most); b--) {
        top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));   //@ note
      }
      for (int j = place; j <= road; j++) {
        best[j] = Math.max(best[j], best[j - 1]);          //@ leave
        int b = Math.max(0, j - most);
        if (b < place) {
          best[j] = Math.max(best[j], top[b] + pay * (j - place + 1));   //@ look
        }
      }
    }
    return best[road];                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEarned(int road, vector<vector<int>> ploughs) {
  sort(ploughs.begin(), ploughs.end());
  vector<int> best(road + 1, 0);                           //@ begin
  for (auto& plough : ploughs) {
    int place = plough[0], most = plough[1], pay = plough[2];
    vector<int> top(place + 1, 0);
    for (int b = place - 1; b >= max(0, place - most); b--) {
      top[b] = max(top[b + 1], best[b] + pay * (place - 1 - b));   //@ note
    }
    for (int j = place; j <= road; j++) {
      best[j] = max(best[j], best[j - 1]);                 //@ leave
      int b = max(0, j - most);
      if (b < place) {
        best[j] = max(best[j], top[b] + pay * (j - place + 1));   //@ look
      }
    }
  }
  return best[road];                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the ploughs as they come',
      js: `
function mostEarned(road, ploughs) {
  const best = new Array(road + 1).fill(0);
  for (const [place, most, pay] of ploughs) {
    const top = new Array(place + 1).fill(0);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));
    for (let j = place; j <= road; j++) {
      const b = Math.max(0, j - most);
      best[j] = Math.max(best[j], best[j - 1], b < place ? top[b] + pay * (j - place + 1) : 0);
    }
  }
  return best[road];
}
`,
    },
    {
      name: 'Lets the best paid choose first',
      js: `
function mostEarned(road, ploughs) {
  const taken = new Array(road + 2).fill(false);
  taken[0] = taken[road + 1] = true;
  let sum = 0;
  for (const [place, most, pay] of [...ploughs].sort((a, b) => b[2] - a[2])) {
    if (taken[place]) continue;
    let left = place, right = place;
    while (right - left + 1 < most && !taken[left - 1]) left--;
    while (right - left + 1 < most && !taken[right + 1]) right++;
    for (let j = left; j <= right; j++) taken[j] = true;
    sum += pay * (right - left + 1);
  }
  return sum;
}
`,
    },
    {
      name: 'Lets every plough work',
      js: `
function mostEarned(road, ploughs) {
  let old = new Array(road + 1).fill(0);
  for (const [place, most, pay] of [...ploughs].sort((a, b) => a[0] - b[0])) {
    const best = new Array(road + 1).fill(-1e12), top = new Array(place + 1).fill(-1e12);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) top[b] = Math.max(top[b + 1], old[b] + pay * (place - 1 - b));
    for (let j = place; j <= road; j++) {
      const b = Math.max(0, j - most);
      best[j] = Math.max(best[j - 1], b < place ? top[b] + pay * (j - place + 1) : -1e12);
    }
    old = best;
  }
  return Math.max(0, old[road]);
}
`,
    },
    {
      name: 'Leaves no gap in between',
      js: `
function mostEarned(road, ploughs) {
  const best = new Array(road + 1).fill(-1e12);
  best[0] = 0;
  for (const [place, most, pay] of [...ploughs].sort((a, b) => a[0] - b[0])) {
    const top = new Array(place + 1).fill(-1e12);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));
    for (let j = place; j <= Math.min(road, place + most - 1); j++) best[j] = Math.max(best[j], top[Math.max(0, j - most)] + pay * (j - place + 1));
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Forgets where the plough stands',
      js: `
function mostEarned(road, ploughs) {
  let old = new Array(road + 1).fill(0);
  for (const [place, most, pay] of [...ploughs].sort((a, b) => a[0] - b[0])) {
    const best = [...old], queue = [];
    let front = 0;
    for (let j = 1; j <= road; j++) {
      const worth = old[j - 1] - pay * (j - 1);
      while (queue.length > front && queue[queue.length - 1][1] <= worth) queue.pop();
      queue.push([j - 1, worth]);
      while (j - queue[front][0] > most) front++;
      best[j] = Math.max(best[j], best[j - 1], queue[front][1] + pay * j);
    }
    old = best;
  }
  return old[road];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the ploughs as they come', text: 'The value for the first j kilometres can only be built up if every plough on the left had its turn before. So sort by place first. The stretches lie in the same order as the ploughs.', wrong: 'Takes the ploughs as they come', shows: { road: 6, ploughs: [[6, 2, 3], [4, 2, 3], [2, 2, 3]] } },
    { title: 'Beginning with the best paid one', text: 'It does earn the most for a kilometre, but it can often choose on which side of its place it works. Whether left or right is better depends on the others.', wrong: 'Lets the best paid choose first', shows: { road: 5, ploughs: [[3, 3, 5], [2, 2, 4]] } },
    { title: 'Forgetting that a plough may rest', text: 'If a cheap one stands in the middle of a well paid stretch, it should do nothing. Keep the old value as one of the choices, or it cuts the stretch in two.', wrong: 'Lets every plough work', shows: { road: 5, ploughs: [[3, 6, 5], [4, 2, 2]] } },
    { title: 'No room for a gap', text: 'Some kilometres may keep their snow. So the value for j of them is never less than the one for j - 1. Whoever forgets this finds no plan at all as soon as one is out of reach.', wrong: 'Leaves no gap in between', shows: { road: 7, ploughs: [[1, 2, 3], [7, 2, 5]] } },
    { title: 'Beginnings behind the plough', text: 'A stretch has to contain the place of its plough. So the beginnings lie before it, and the ends at it or after it. An ordinary moving window over the whole road would let it work anywhere.', wrong: 'Forgets where the plough stands', shows: { road: 6, ploughs: [[1, 2, 3], [2, 3, 5]] } },
  ],
  questions: [
    { q: 'Why may the pay be split at the plough?', a: 'The pay for a stretch is a sum over its kilometres, and the place of the plough cuts it in two parts. The left part depends only on the beginning, the right part only on the end. So the best beginning can be found without knowing the end, apart from how far it is away.' },
    { q: 'When do I need the queue after all?', a: 'When both borders of the window move, for example if a plough could start anywhere. Then notes from one side are no longer enough, but the queue still works: new ones enter at the back, those out of reach leave in front.' },
    { q: 'Why is one list for all ploughs enough?', a: 'A round reads the values on the left of the plough and changes those from its place on. The two parts do not overlap, so nothing that is still needed is overwritten in this round.' },
    { q: 'How do I find out which plough clears what?', a: 'Keep the list of every round and go back from the end of the road. If a value is the same one place further left, this kilometre keeps its snow. If it is the same without the plough, the plough rests. Otherwise look for the beginning that gives exactly this value.' },
    { q: 'What if two ploughs stand at the same place?', a: 'Then at most one of them can work, because both stretches would have to contain that kilometre. The code needs no special rule for it: the second one reads only values on the left of the place, where the first has changed nothing.' },
  ],
  related: ['best-paid-jobs-without-overlap', 'order-of-taking-out-for-the-most-points', 'one-thing-from-each-shelf'],
}
