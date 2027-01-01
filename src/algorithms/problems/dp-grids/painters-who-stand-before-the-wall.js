const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a).map((i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const byPlace = (painters) => [...painters].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
const boardsSay = (a, b) => (a === b ? `board ${a}` : a + 1 === b ? `boards ${a} and ${b}` : `boards ${a} to ${b}`)
// The boards he cannot reach keep the best value from before, all in one step
const carry = (best, j) => { for (let x = j; x < best.length; x++) best[x] = Math.max(best[x], best[x - 1]); return { good: between(j, best.length).map((x) => [0, x]), pair: [[0, j - 1]] } }
const outOfReach = (best, j) => `${j === best.length - 1 ? `Board ${j} is` : `Boards ${j} to ${best.length - 1} are`} too far away for him. The best from one board further left is carried on.`
// What the painters have earned when this one begins behind board b and stops just before his own
const worthOf = (best, place, pay, b) => best[b] + pay * (place - 1 - b)
const sheet = (best, worth = {}) => ({ rows: [[...best], upTo(best.length).map((b) => worth[b] ?? '')], top: upTo(best.length), left: ['best', 'worth'] })
const nearMiddle = (n, i) => Math.min(n, Math.max(1, (n >> 1) - 50 + i))
const crowd = (r, n, people, arm) => Array.from({ length: people }, () => [r.int(1, n), arm(), r.int(1, 10000)])

export default {
  rank: 20029,
  title: 'Painters who stand before the wall',
  known: ['monotonic queue optimisation'],
  also: ['fence painting for the most money', 'dynamic programming with a monotonic queue', 'deque optimisation'],
  level: 'very hard',
  sections: ['sliding-window', 'stacks-and-queues'],
  parts: { 'dp-grids': 'knapsack', 'sliding-window': 'monotonic-queue', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['dynamic programming', 'queue', 'sorting', 'sliding window'],
  topics: [],
  about: 'Each painter stands at one board and may paint a stretch around it. Who paints what, so that all together earn the most?',

  task: [
    'A long wall consists of `boards` boards, numbered from 1. In front of it some painters have put down their buckets and do not want to move them again. `painters` holds three numbers for each: the board he stands at, how many boards he can paint at most, and his pay for each board.',
    'A painter paints one stretch of neighbouring boards, and his own board has to be in it. Or he does nothing at all. No board is painted twice, and some may stay as they are.',
    'Return the most money all painters can earn together.',
  ],
  call: {
    name: 'mostPay',
    takes: {
      boards: { type: 'int', label: 'Boards of the wall', min: 1, max: 16000, most: 8 },
      painters: { type: 'int[][]', label: 'Place, boards at most, pay', min: 1, max: 16000, least: 1, upTo: 100, most: 4 },
    },
    gives: 'int',
    valid({ boards, painters }) {
      if (painters.some((p) => p.length !== 3)) return 'Each painter needs three numbers: his place, how many boards he can paint, and the pay for each.'
      if (painters.some((p) => p[0] > boards)) return `The wall has ${boards} boards, and one painter stands further on.`
      if (painters.some((p) => p[2] > 10000)) return 'The pay for a board is 10,000 at most.'
    },
  },
  examples: [
    { in: { boards: 8, painters: [[5, 4, 3], [2, 3, 2], [6, 2, 5]] }, out: 23, why: 'Boards 1 and 2 for 2 each, 3 to 5 for 3 each, 6 and 7 for 5 each: 4 + 9 + 10. Nobody gets to board 8.' },
    { in: { boards: 4, painters: [[2, 4, 1], [3, 4, 6]] }, out: 24, why: 'The second one paints the whole wall. The first would only take boards away from him and does nothing.' },
    { in: { boards: 3, painters: [[2, 5, 7]] }, out: 21, why: 'He could paint five boards, but the wall has only three.' },
  ],
  limits: [
    { is: '1 to 16,000 boards', so: 'One painter in the middle can choose between 64 million stretches. Trying them all is too slow when a hundred painters do it.' },
    { is: '1 to 100 painters', so: 'One walk along the wall for each of them is 1.6 million steps, and that is quick.' },
    { is: 'A pay from 1 to 10,000 for each board', met: ({ painters }) => painters.some((p) => p[2] === 10000), so: 'All together earn at most 160 million, which fits into an `int`.' },
  ],
  hints: [
    'In which order should you deal with the painters, so that the boards on the left are always finished?',
    'Let `best[j]` be the most that can be earned on the first j boards. A new painter begins somewhere on the left of his bucket and stops at it or on the right of it. What does he add?',
    'Split his pay at his own board. The part on the left depends on the beginning only, the part on the right on the end only. When the end moves to the right, which beginnings fall away?',
  ],
  asks: {
    views: { wall: { type: 'grid', label: 'buckets, and pay for each board' } },
    *steps() {
      const draw = (say, paid, tone) => ({ say, wall: { rows: [['', 2, '', '', 3, 5, '', ''], paid.map((x) => x || '')], top: between(1, 9), left: ['bucket', 'pay'], tone } })
      yield draw('Eight boards and three painters, at boards 2, 5 and 6. They take 2, 3 and 5 for a board.', Array(8).fill(0), { now: [[0, 1], [0, 4], [0, 5]] })
      yield draw('The one at board 6 is the dearest, but he paints two boards at most: 6 and 7.', [0, 0, 0, 0, 0, 5, 5, 0], { now: [[0, 5]], good: [[1, 5], [1, 6]] })
      yield draw('The one at board 5 can paint four boards. He has to stop at his own one, because 6 is taken: 2 to 5 for 3 each.', [0, 3, 3, 3, 3, 5, 5, 0], { now: [[0, 4]], good: between(1, 5).map((c) => [1, c]) })
      yield draw('Now the first one cannot work at all: his own board is painted already. That makes 22.', [0, 3, 3, 3, 3, 5, 5, 0], { bad: [[0, 1], [1, 1]] })
      yield draw('Better leave him boards 1 and 2. That makes 4 + 9 + 10 = 23. Board 8 stays as it is.', [2, 2, 3, 3, 3, 5, 5, 0], { good: between(0, 7).map((c) => [1, c]), gone: [[1, 7]] })
    },
  },
  hidden: [
    { name: 'One board, one painter', in: { boards: 1, painters: [[1, 1, 1]] }, breaks: 'Counting from 0. The only board has the number 1, and it is beginning and end at the same time.' },
    { name: 'From right to left', in: { boards: 6, painters: [[6, 2, 3], [4, 2, 3], [2, 2, 3]] }, breaks: 'Dealing with the painters in the given order. Whoever stands further left comes too late then.', catches: ['Takes the painters as they come'] },
    { name: 'One who had better rest', in: { boards: 5, painters: [[2, 3, 1], [3, 5, 4]] }, breaks: 'Giving each painter at least one board. The second one can do the whole wall for four times the pay.', catches: ['Lets every painter work'] },
    { name: 'Nobody gets to the middle', in: { boards: 7, painters: [[1, 2, 3], [7, 2, 5]] }, breaks: 'Beginning each stretch where the one before it ended. Boards 3 to 5 stay as they are.', catches: ['Leaves no board out in between'] },
    { name: 'Two at one board', in: { boards: 5, painters: [[3, 3, 2], [3, 2, 4]] }, breaks: 'Letting both of them work. Each stretch must contain board 3, so only one of them can.' },
    { name: 'A free stretch far away', in: { boards: 6, painters: [[1, 2, 3], [2, 3, 5]] }, breaks: 'Forgetting the bucket. Boards 5 and 6 are free, but the first painter cannot get there.', catches: ['Forgets where the bucket stands'] },
    { name: 'Room on the other side', in: { boards: 5, painters: [[3, 3, 5], [2, 2, 4]] }, breaks: 'Giving the dearest his boards first. He should keep to the right, so that boards 1 and 2 are left for the other one.', catches: ['Gives the dearest his boards first'] },
    { name: 'Largest size, short arms', size: 16000, make: (r, n) => ({ boards: n, painters: crowd(r, n, 100, () => r.int(1, 300)) }), breaks: 'Any way that leaves no gaps. A hundred painters with short arms cannot cover a wall of this length.', catches: ['Leaves no board out in between', 'Takes the painters as they come'] },
    { name: 'Largest size, one is the best', size: 16000, make: (r, n) => ({ boards: n, painters: r.shuffle([[n >> 1, n, 10000], ...r.list(99, (i) => [nearMiddle(n, i), n, 1])]) }), want: () => 160000000, breaks: 'Trying each pair of a beginning and an end. In the middle of the wall these are 64 million for each of the hundred painters.', catches: ['every-stretch', 'Lets every painter work'] },
    { name: 'Largest size, all near the middle', size: 16000, make: 'worst', breaks: 'Searching the best beginning again for each end. It changes only when it gets out of reach.', catches: ['every-stretch'] },
    { name: 'Largest size, by chance', size: 16000, make: 'random', breaks: 'Giving the dearest his boards first. Everybody here could paint most of the wall, and many a cheap one in between has to rest.', catches: ['every-stretch', 'Gives the dearest his boards first', 'Lets every painter work'] },
  ],
  random: (r, n) => {
    if (n) return { boards: n, painters: crowd(r, n, 100, () => r.int(12000, 16000)) }
    const boards = r.int(1, 8)
    return { boards, painters: r.list(r.int(1, 4), () => [r.int(1, boards), r.int(1, 5), r.int(1, 9)]) }
  },
  worst: (n) => ({ boards: n, painters: upTo(100).map((i) => [nearMiddle(n, i), n, 5000 + ((i * 37) % 101)]) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Try each stretch of each painter',
      time: 'O(k · n²)', space: 'O(n)', growth: false,
      cost: 'k painters, n boards. In the middle of the largest wall there are 8,000 beginnings and 8,000 ends, so 64 million stretches for one painter and 6,400 million for a hundred.',
      idea: [
        'Sort the painters by their place. `best[j]` is the most that the painters so far can earn on the first j boards.',
        'A new painter may stop at his own board or at any board on the right of it. For each such end try all beginnings on the left that are not too far away: what was earned before the beginning, plus his pay for the stretch.',
        'If he does nothing, the old value stays. And if board j is left out, the value of j - 1 is good enough.',
      ],
      right: 'Two painters who both work never cross: each stretch contains its own board and they do not overlap, so the stretches lie in the same order as the buckets. So the sorted order is enough. In the best plan for j boards either board j is not painted, or the new painter does not work, or his stretch ends at j and begins somewhere. All three cases are tried.',
      use: 'When arms are short, say up to a few hundred boards. It is also a good way to check a quicker solution.',
      views: { sheet: { type: 'grid', label: 'best: most for the first j boards' } },
      *steps({ boards, painters }) {
        const best = Array(boards + 1).fill(0)
        const draw = (at, say, vars = {}, tone = {}, worth = {}) => ({ at, say, vars, sheet: { ...sheet(best, worth), left: ['best', 'try'], tone } })
        yield draw('begin', `Nobody has painted yet, so the best is 0 everywhere. Then come the painters, sorted by place: ${spoken(byPlace(painters).map((p) => p[0]))}.`)
        for (const [place, most, pay] of byPlace(painters)) {
          for (let j = place; j <= boards; j++) {
            const before = Math.max(best[j], best[j - 1]), from = between(Math.max(0, j - most), place)
            best[j] = before
            if (!from.length) { const tone = carry(best, j); yield draw('leave', outOfReach(best, j), { place, j }, tone); break }
            const made = from.map((b) => best[b] + pay * (j - b)), top = Math.max(...made), b = from[made.indexOf(top)]
            best[j] = Math.max(before, top)
            yield draw(['leave', 'try'], `Painter at ${place}, last board ${j}: ${from.length === 1 ? 'one beginning' : `${from.length} beginnings`}. The best is ${boardsSay(b + 1, j)}: ${best[b]} + ${pay * (j - b)} = ${top}.${top < before ? ` But ${before} without him is more.` : ''}`, { place, j }, { good: [[0, j]], pair: from.map((x) => [0, x]), now: [[1, b]] }, Object.fromEntries(from.map((x, i) => [x, made[i]])))
          }
        }
        yield draw('end', `All have had their turn. On the whole wall ${best[boards]} can be earned.`, {}, { good: [[0, boards]] })
        return best[boards]
      },
      code: {
        python: `
def most_pay(boards, painters):
    best = [0] * (boards + 1)                              #@ begin
    for place, most, pay in sorted(painters):
        for j in range(place, boards + 1):
            best[j] = max(best[j], best[j - 1])            #@ leave
            for b in range(max(0, j - most), place):
                best[j] = max(best[j], best[b] + pay * (j - b))   #@ try
    return best[boards]                                    #@ end
`,
        js: `
function mostPay(boards, painters) {
  const best = new Array(boards + 1).fill(0);              //@ begin
  for (const [place, most, pay] of [...painters].sort((a, b) => a[0] - b[0])) {
    for (let j = place; j <= boards; j++) {
      best[j] = Math.max(best[j], best[j - 1]);            //@ leave
      for (let b = Math.max(0, j - most); b < place; b++) {
        best[j] = Math.max(best[j], best[b] + pay * (j - b));   //@ try
      }
    }
  }
  return best[boards];                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostPay(int boards, int[][] painters) {
    int[][] sorted = painters.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);
    int[] best = new int[boards + 1];                      //@ begin
    for (int[] painter : sorted) {
      int place = painter[0], most = painter[1], pay = painter[2];
      for (int j = place; j <= boards; j++) {
        best[j] = Math.max(best[j], best[j - 1]);          //@ leave
        for (int b = Math.max(0, j - most); b < place; b++) {
          best[j] = Math.max(best[j], best[b] + pay * (j - b));   //@ try
        }
      }
    }
    return best[boards];                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPay(int boards, vector<vector<int>> painters) {
  sort(painters.begin(), painters.end());
  vector<int> best(boards + 1, 0);                         //@ begin
  for (auto& painter : painters) {
    int place = painter[0], most = painter[1], pay = painter[2];
    for (int j = place; j <= boards; j++) {
      best[j] = max(best[j], best[j - 1]);                 //@ leave
      for (int b = max(0, j - most); b < place; b++) {
        best[j] = max(best[j], best[b] + pay * (j - b));   //@ try
      }
    }
  }
  return best[boards];                                     //@ end
}
`,
      },
    },
    {
      id: 'queue-of-beginnings',
      name: 'A queue of useful beginnings',
      time: 'O(k · n)', space: 'O(n)', growth: false,
      cost: 'For each painter, each beginning enters the queue once and leaves it once at most, and each end looks at the front only. That is at most 32,000 steps for one painter.',
      idea: [
        'Split the pay at the bucket. The `worth` of a beginning is what was earned before it, plus his pay up to the board just before his own. From his own board on, each beginning earns the same.',
        'So only the worth decides. Of two beginnings the one on the left gets out of reach first when the end moves to the right. If it is not worth more than the other, it is never needed.',
        'Put the beginnings into a queue from left to right and throw out from the back what is not worth more than the new one. The front is the best. When it is too far away, it falls out, and the next one is the best.',
      ],
      right: 'A beginning is thrown out only if a later one is worth at least as much. The later one stays in reach longer, so it can take its place for every end. The worth falls from the front to the back of the queue, hence the front is the best of all beginnings still in reach.',
      use: 'Whenever the best of a window is asked and the window moves. It also works when both borders move, which the shorter way below does not.',
      views: { sheet: { type: 'grid', label: 'best, below it worth of each beginning' }, queue: { type: 'queue', label: 'useful beginnings, the best in front' } },
      *steps({ boards, painters }) {
        const best = Array(boards + 1).fill(0)
        const draw = (at, say, vars = {}, tone = {}, worth = {}, queue = []) => ({ at, say, vars, sheet: { ...sheet(best, worth), left: undefined, tone }, queue: { cells: queue } })
        yield draw('begin', `Nobody has painted yet. The painters come sorted by place: ${spoken(byPlace(painters).map((p) => p[0]))}.`)
        for (const [place, most, pay] of byPlace(painters)) {
          const from = between(Math.max(0, place - most), place), worth = Object.fromEntries(from.map((b) => [b, worthOf(best, place, pay, b)])), out = []
          let queue = []
          for (const b of from) { while (queue.length && worth[queue.at(-1)] <= worth[b]) out.push(queue.pop()); queue.push(b) }
          yield draw(['enter', ...(out.length ? ['useless'] : [])], `Painter at ${place}, pay ${pay}. He can begin behind ${spoken(from, 'or')}. ${out.length ? `Useless, because a later one is worth at least as much: ${spoken(out.sort((a, b) => a - b))}.` : from.length > 1 ? 'The further left, the more it is worth, so all stay.' : 'There is no other choice.'}`, { place, most, pay }, { now: [[0, place]], pair: queue.map((b) => [1, b]), gone: out.map((b) => [1, b]) }, worth, [...queue])
          for (let j = place; j <= boards; j++) {
            const before = Math.max(best[j], best[j - 1]), far = queue.filter((b) => j - b > most)
            queue = queue.filter((b) => j - b <= most)
            best[j] = before
            if (!queue.length) { const tone = carry(best, j); yield draw(['leave', ...(far.length ? ['far'] : [])], outOfReach(best, j), { j }, tone, worth, []); break }
            const top = worth[queue[0]] + pay * (j - place + 1)
            best[j] = Math.max(before, top)
            yield draw(['leave', ...(far.length ? ['far'] : []), 'front'], `Last board ${j}: ${far.length ? `${far[0]} is too far away now. ` : ''}${queue[0]} is in front, ${worth[queue[0]]} + ${pay * (j - place + 1)} = ${top}.${top < before ? ` But ${before} without him is more.` : ''}`, { j }, { good: [[0, j]], now: [[1, queue[0]]] }, worth, [...queue])
          }
        }
        yield draw('end', `All have had their turn. On the whole wall ${best[boards]} can be earned.`, {}, { good: [[0, boards]] })
        return best[boards]
      },
      code: {
        python: `
from collections import deque


def most_pay(boards, painters):
    best = [0] * (boards + 1)                              #@ begin
    for place, most, pay in sorted(painters):
        queue = deque()
        for b in range(max(0, place - most), place):
            worth = best[b] + pay * (place - 1 - b)        #@ enter
            while queue and queue[-1][1] <= worth:
                queue.pop()                                #@ useless
            queue.append((b, worth))
        for j in range(place, boards + 1):
            best[j] = max(best[j], best[j - 1])            #@ leave
            while queue and j - queue[0][0] > most:
                queue.popleft()                            #@ far
            if queue:
                best[j] = max(best[j], queue[0][1] + pay * (j - place + 1))   #@ front
    return best[boards]                                    #@ end
`,
        js: `
function mostPay(boards, painters) {
  const best = new Array(boards + 1).fill(0);              //@ begin
  for (const [place, most, pay] of [...painters].sort((a, b) => a[0] - b[0])) {
    const queue = [];
    let front = 0;
    for (let b = Math.max(0, place - most); b < place; b++) {
      const worth = best[b] + pay * (place - 1 - b);       //@ enter
      while (queue.length > 0 && queue[queue.length - 1][1] <= worth) {
        queue.pop();                                       //@ useless
      }
      queue.push([b, worth]);
    }
    for (let j = place; j <= boards; j++) {
      best[j] = Math.max(best[j], best[j - 1]);            //@ leave
      while (front < queue.length && j - queue[front][0] > most) {
        front++;                                           //@ far
      }
      if (front < queue.length) {
        best[j] = Math.max(best[j], queue[front][1] + pay * (j - place + 1));   //@ front
      }
    }
  }
  return best[boards];                                     //@ end
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.Arrays;

class Solution {
  static int mostPay(int boards, int[][] painters) {
    int[][] sorted = painters.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);
    int[] best = new int[boards + 1];                      //@ begin
    for (int[] painter : sorted) {
      int place = painter[0], most = painter[1], pay = painter[2];
      ArrayDeque<int[]> queue = new ArrayDeque<>();
      for (int b = Math.max(0, place - most); b < place; b++) {
        int worth = best[b] + pay * (place - 1 - b);       //@ enter
        while (!queue.isEmpty() && queue.peekLast()[1] <= worth) {
          queue.pollLast();                                //@ useless
        }
        queue.addLast(new int[] {b, worth});
      }
      for (int j = place; j <= boards; j++) {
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
    return best[boards];                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

int mostPay(int boards, vector<vector<int>> painters) {
  sort(painters.begin(), painters.end());
  vector<int> best(boards + 1, 0);                         //@ begin
  for (auto& painter : painters) {
    int place = painter[0], most = painter[1], pay = painter[2];
    deque<pair<int, int>> queue;
    for (int b = max(0, place - most); b < place; b++) {
      int worth = best[b] + pay * (place - 1 - b);         //@ enter
      while (!queue.empty() && queue.back().second <= worth) {
        queue.pop_back();                                  //@ useless
      }
      queue.push_back({b, worth});
    }
    for (int j = place; j <= boards; j++) {
      best[j] = max(best[j], best[j - 1]);                 //@ leave
      while (!queue.empty() && j - queue.front().first > most) {
        queue.pop_front();                                 //@ far
      }
      if (!queue.empty()) {
        best[j] = max(best[j], queue.front().second + pay * (j - place + 1));   //@ front
      }
    }
  }
  return best[boards];                                     //@ end
}
`,
      },
    },
    {
      id: 'best-from-here-on',
      name: 'Note the best from each place on',
      time: 'O(k · n)', space: 'O(n)', growth: false,
      cost: 'One walk to the left and one to the right for each painter, together never longer than the wall: at most 1.6 million steps.',
      idea: [
        'The beginnings in reach are always a stretch that ends just before the bucket. Only its left border moves. So no queue is needed.',
        'Walk from the bucket to the left and note at each place the best worth between there and the bucket. Then walk to the right, and for each end look up the note at the left border.',
        'All beginnings lie on the left of the bucket and all ends from the bucket on. So one list `best` is enough: what is read is never changed in the same round.',
      ],
      right: 'For the end j the allowed beginnings are all from j - most up to the place just before the bucket. The note at the left border is the largest worth of exactly these. Adding the pay from the bucket to j gives the best stretch that ends at j.',
      use: 'The shortest answer here. Look for it whenever one border of the window stands still: then notes from one side do what a queue does.',
      views: { sheet: { type: 'grid', label: 'best, and the best worth from there on' } },
      *steps({ boards, painters }) {
        const best = Array(boards + 1).fill(0)
        const draw = (at, say, vars = {}, tone = {}, notes = {}) => ({ at, say, vars, sheet: { ...sheet(best, notes), left: ['best', 'top'], tone } })
        yield draw('begin', `Nobody has painted yet. The painters come sorted by place: ${spoken(byPlace(painters).map((p) => p[0]))}.`)
        for (const [place, most, pay] of byPlace(painters)) {
          const first = Math.max(0, place - most), notes = {}
          let top = 0
          for (let b = place - 1; b >= first; b--) { top = Math.max(top, worthOf(best, place, pay, b)); notes[b] = top }
          yield draw('note', `Painter at ${place}, pay ${pay}, at most ${most}. Walk left from his board and note the best worth so far: ${spoken(between(first, place).reverse().map((b) => notes[b]))}.`, { place, most, pay }, { now: [[0, place]], pair: between(first, place).map((b) => [1, b]) }, notes)
          for (let j = place; j <= boards; j++) {
            const before = Math.max(best[j], best[j - 1]), b = Math.max(0, j - most)
            best[j] = before
            if (b >= place) { const tone = carry(best, j); yield draw('leave', outOfReach(best, j), { j }, tone, notes); break }
            const made = notes[b] + pay * (j - place + 1)
            best[j] = Math.max(before, made)
            yield draw(['leave', 'look'], `Last board ${j}: he can begin behind ${b}${b < place - 1 ? ' or later' : ''}. The note there says ${notes[b]}, and ${notes[b]} + ${pay * (j - place + 1)} = ${made}.${made < before ? ` But ${before} without him is more.` : ''}`, { j, b }, { good: [[0, j]], now: [[1, b]] }, notes)
          }
        }
        yield draw('end', `All have had their turn. On the whole wall ${best[boards]} can be earned.`, {}, { good: [[0, boards]] })
        return best[boards]
      },
      code: {
        python: `
def most_pay(boards, painters):
    best = [0] * (boards + 1)                              #@ begin
    for place, most, pay in sorted(painters):
        top = [0] * (place + 1)
        for b in range(place - 1, max(0, place - most) - 1, -1):
            top[b] = max(top[b + 1], best[b] + pay * (place - 1 - b))   #@ note
        for j in range(place, boards + 1):
            best[j] = max(best[j], best[j - 1])            #@ leave
            b = max(0, j - most)
            if b < place:
                best[j] = max(best[j], top[b] + pay * (j - place + 1))   #@ look
    return best[boards]                                    #@ end
`,
        js: `
function mostPay(boards, painters) {
  const best = new Array(boards + 1).fill(0);              //@ begin
  for (const [place, most, pay] of [...painters].sort((a, b) => a[0] - b[0])) {
    const top = new Array(place + 1).fill(0);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) {
      top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));   //@ note
    }
    for (let j = place; j <= boards; j++) {
      best[j] = Math.max(best[j], best[j - 1]);            //@ leave
      const b = Math.max(0, j - most);
      if (b < place) {
        best[j] = Math.max(best[j], top[b] + pay * (j - place + 1));   //@ look
      }
    }
  }
  return best[boards];                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostPay(int boards, int[][] painters) {
    int[][] sorted = painters.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);
    int[] best = new int[boards + 1];                      //@ begin
    for (int[] painter : sorted) {
      int place = painter[0], most = painter[1], pay = painter[2];
      int[] top = new int[place + 1];
      for (int b = place - 1; b >= Math.max(0, place - most); b--) {
        top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));   //@ note
      }
      for (int j = place; j <= boards; j++) {
        best[j] = Math.max(best[j], best[j - 1]);          //@ leave
        int b = Math.max(0, j - most);
        if (b < place) {
          best[j] = Math.max(best[j], top[b] + pay * (j - place + 1));   //@ look
        }
      }
    }
    return best[boards];                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPay(int boards, vector<vector<int>> painters) {
  sort(painters.begin(), painters.end());
  vector<int> best(boards + 1, 0);                         //@ begin
  for (auto& painter : painters) {
    int place = painter[0], most = painter[1], pay = painter[2];
    vector<int> top(place + 1, 0);
    for (int b = place - 1; b >= max(0, place - most); b--) {
      top[b] = max(top[b + 1], best[b] + pay * (place - 1 - b));   //@ note
    }
    for (int j = place; j <= boards; j++) {
      best[j] = max(best[j], best[j - 1]);                 //@ leave
      int b = max(0, j - most);
      if (b < place) {
        best[j] = max(best[j], top[b] + pay * (j - place + 1));   //@ look
      }
    }
  }
  return best[boards];                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the painters as they come',
      js: `
function mostPay(boards, painters) {
  const best = new Array(boards + 1).fill(0);
  for (const [place, most, pay] of painters) {
    const top = new Array(place + 1).fill(0);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));
    for (let j = place; j <= boards; j++) {
      const b = Math.max(0, j - most);
      best[j] = Math.max(best[j], best[j - 1], b < place ? top[b] + pay * (j - place + 1) : 0);
    }
  }
  return best[boards];
}
`,
    },
    {
      name: 'Gives the dearest his boards first',
      js: `
function mostPay(boards, painters) {
  const taken = new Array(boards + 2).fill(false);
  taken[0] = taken[boards + 1] = true;
  let sum = 0;
  for (const [place, most, pay] of [...painters].sort((a, b) => b[2] - a[2])) {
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
      name: 'Lets every painter work',
      js: `
function mostPay(boards, painters) {
  let old = new Array(boards + 1).fill(0);
  for (const [place, most, pay] of [...painters].sort((a, b) => a[0] - b[0])) {
    const best = new Array(boards + 1).fill(-1e12), top = new Array(place + 1).fill(-1e12);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) top[b] = Math.max(top[b + 1], old[b] + pay * (place - 1 - b));
    for (let j = place; j <= boards; j++) {
      const b = Math.max(0, j - most);
      best[j] = Math.max(best[j - 1], b < place ? top[b] + pay * (j - place + 1) : -1e12);
    }
    old = best;
  }
  return Math.max(0, old[boards]);
}
`,
    },
    {
      name: 'Leaves no board out in between',
      js: `
function mostPay(boards, painters) {
  const best = new Array(boards + 1).fill(-1e12);
  best[0] = 0;
  for (const [place, most, pay] of [...painters].sort((a, b) => a[0] - b[0])) {
    const top = new Array(place + 1).fill(-1e12);
    for (let b = place - 1; b >= Math.max(0, place - most); b--) top[b] = Math.max(top[b + 1], best[b] + pay * (place - 1 - b));
    for (let j = place; j <= Math.min(boards, place + most - 1); j++) best[j] = Math.max(best[j], top[Math.max(0, j - most)] + pay * (j - place + 1));
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Forgets where the bucket stands',
      js: `
function mostPay(boards, painters) {
  let old = new Array(boards + 1).fill(0);
  for (const [place, most, pay] of [...painters].sort((a, b) => a[0] - b[0])) {
    const best = [...old], queue = [];
    let front = 0;
    for (let j = 1; j <= boards; j++) {
      const worth = old[j - 1] - pay * (j - 1);
      while (queue.length > front && queue[queue.length - 1][1] <= worth) queue.pop();
      queue.push([j - 1, worth]);
      while (j - queue[front][0] > most) front++;
      best[j] = Math.max(best[j], best[j - 1], queue[front][1] + pay * j);
    }
    old = best;
  }
  return old[boards];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the painters as they come', text: 'The value for the first j boards can only be built up if everybody on the left had his turn before. So sort by place first. The stretches lie in the same order as the buckets.', wrong: 'Takes the painters as they come', shows: { boards: 6, painters: [[6, 2, 3], [4, 2, 3], [2, 2, 3]] } },
    { title: 'Beginning with the dearest painter', text: 'He does earn the most for a board, but he can often choose on which side of his bucket he paints. Whether left or right is better depends on the others.', wrong: 'Gives the dearest his boards first', shows: { boards: 5, painters: [[3, 3, 5], [2, 2, 4]] } },
    { title: 'Forgetting that a painter may rest', text: 'If somebody cheap stands in the middle of a dear stretch, he should do nothing. Keep the old value as one of the choices, or he cuts the stretch in two.', wrong: 'Lets every painter work', shows: { boards: 4, painters: [[2, 4, 1], [3, 4, 6]] } },
    { title: 'No room for a gap', text: 'Boards may stay as they are. So the value for j boards is never less than the one for j - 1. Whoever forgets this finds no plan at all as soon as a board is out of reach.', wrong: 'Leaves no board out in between', shows: { boards: 7, painters: [[1, 2, 3], [7, 2, 5]] } },
    { title: 'Beginnings behind the bucket', text: 'A stretch has to contain the board of its painter. So beginnings lie before it and ends at it or after it. An ordinary moving window over all places would let him paint anywhere.', wrong: 'Forgets where the bucket stands', shows: { boards: 6, painters: [[1, 2, 3], [2, 3, 5]] } },
  ],
  questions: [
    { q: 'Why may the pay be split at the bucket?', a: 'Pay times the number of boards is a sum over boards, and the bucket cuts the stretch in two parts. The left part depends only on the beginning, the right part only on the end. So the best beginning can be found without knowing the end, apart from how far it is away.' },
    { q: 'When do I need the queue after all?', a: 'When both borders of the window move, for example if a painter could stand anywhere. Then notes from one side are no longer enough, but the queue still works: new ones enter at the back, those out of reach leave in front.' },
    { q: 'Why is one list for all painters enough?', a: 'A painter reads the values left of his board and changes those from his board on. The two parts do not overlap, so nothing he still needs is overwritten in his round.' },
    { q: 'How do I find out who paints which boards?', a: 'Keep the list of every painter and go back from the last board. If a value is the same one place further left, the board stays as it is. If it is the same without the painter, he rests. Otherwise look for the beginning that gives exactly this value.' },
    { q: 'What if two painters stand at the same board?', a: 'Then at most one of them can work, because both stretches would have to contain that board. The code needs no special rule for it: the second one reads only values left of the board, where the first has changed nothing.' },
  ],
  related: ['best-paid-jobs-without-overlap', 'order-of-taking-out-for-the-most-points', 'one-thing-from-each-shelf'],
}
