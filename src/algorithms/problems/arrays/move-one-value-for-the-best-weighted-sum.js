const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const words = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
const sumsOf = (points) => points.reduce((sums, x) => [...sums, sums[sums.length - 1] + x], [0])
const scoreOf = (points) => points.reduce((score, x, i) => score + (i + 1) * x, 0)
// The order as a list of old places, when topic i goes to place j
const order = (n, i, j) => { const row = range(0, n); row.splice(j, 0, ...row.splice(i, 1)); return row }
const turned = (b, c, p, sums) => (sums[c] - sums[b]) * (p - c) >= (sums[p] - sums[c]) * (c - b)

export default {
  rank: 1021,
  title: 'Move one value for the best weighted sum',
  known: ['convex hull trick'],
  also: ['maximum sum of i times a[i] after one move', 'product sum with one moved element', 'best insertion for the sum of index times value'],
  level: 'very hard',
  sections: ['dp-advanced', 'binary-search'],
  parts: { arrays: 'all-stretches' },
  tags: ['hull trick', 'prefix sums', 'binary search', 'divide and conquer'],
  topics: ['arrays', 'convex-hull'],
  about: 'Each topic of a quiz counts more than the one before it. You may move one of them to another place. How high can your score get?',

  task: [
    'A quiz has its topics in a fixed order, and `points` says how many points your team will get in each of them. A number below 0 means a loss.',
    'The first topic counts once, the second twice, the third three times, and so on. All of this added up is the score.',
    'Before the quiz begins you may take one topic out and put it in at any other place. The topics in between close up, and the order of all others stays as it was. You may also change nothing. Return the best score you can reach.',
  ],
  call: {
    name: 'bestQuizScore',
    takes: { points: { type: 'int[]', label: 'Points in each topic', min: -1000000, max: 1000000, least: 2, upTo: 100000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { points: [-4, 1, 1, -2, 3, -1] }, out: 9, why: 'As it is, the score is −4 + 2 + 3 − 8 + 15 − 6 = 2. Put the last topic in behind the first one. Then it is −4 − 2 + 3 + 4 − 10 + 18 = 9.' },
    { in: { points: [4, -5, 2, 1] }, out: 18, why: 'The first topic goes to the very end: −5 + 4 + 3 + 16 = 18. Before it was 4 − 10 + 6 + 4 = 4.' },
    { in: { points: [-5, 2, 3, 7] }, out: 36, why: 'The points rise from topic to topic already. Every move makes the score smaller, so nothing is changed.' },
  ],
  limits: [
    { is: '2 to 100,000 topics', so: 'That makes 10 billion moves. Even one step for each of them is too much.' },
    { is: '-1,000,000 to 1,000,000 points for each topic', so: 'The score can reach 5,000,050,000,000,000. That needs 64 bits.' },
  ],
  hints: [
    'Push a topic with x points one place to the right, past a neighbour with y points. By how much does the score change? And past many neighbours?',
    'With the sums from the front you can write down the gain of a whole move in one line. Do it for a move to the right and for one to the left, and compare the two.',
    'Draw the sums from the front as a curve over the gaps between the topics. A topic is one short piece of this curve. What does the gain of a move look like there, and which points of the curve can ever give the most?',
  ],
  asks: {
    views: { points: { type: 'row', index: false, label: 'points in each topic' }, times: { type: 'row', index: false, label: 'counts so many times' } },
    *steps({ points }) {
      const n = points.length, after = order(n, 5, 1)
      const draw = (say, row, tone = {}, times = {}) => ({ say, points: { cells: row.map((i) => points[i]), ids: row, tone }, times: { cells: range(1, n + 1), tone: times } })
      yield draw('Six topics and the points of your team. Below each stands how many times it counts.', range(0, n))
      yield draw('In this order the score is −4 + 2 + 3 − 8 + 15 − 6 = 2.', range(0, n))
      yield draw('One topic may move. The last one brings a loss, and it counts six times.', range(0, n), { bad: [5] }, { bad: [5] })
      yield draw('Put it in behind the first. It counts twice now, and the four it has passed count once more each.', after, { now: [1], good: [2, 3, 4, 5] }, { now: [1], good: [2, 3, 4, 5] })
      yield draw('The score is −4 − 2 + 3 + 4 − 10 + 18 = 9.', after, { good: range(0, n) })
      yield draw('Only one topic may move. Sorting them all would bring more, but that is not allowed.', range(0, n), { bad: [3, 5] })
    },
  },
  hidden: [
    { name: 'Two topics, the wrong way round', in: { points: [5, -3] }, breaks: 'Being off by one place in moves to the right. The 5 passes a single topic, which gains 5 + 3 and no more.', catches: ['Is one place off in moves to the right'] },
    { name: 'Nothing to gain', in: { points: [-3, 2, 6] }, breaks: 'Moving a topic in any case. Here each move costs something, and it is allowed to change nothing.', catches: ['Has to move a topic'] },
    { name: 'All alike', in: { points: [4, 4, 4, 4, 4] }, breaks: 'Losing count with equal values. The sums lie on one straight line, and no move changes anything.', catches: ['Is one place off in moves to the right'] },
    { name: 'A small loss on the way', in: { points: [5, -6, 6, -4, -3] }, breaks: 'Stopping at the first loss. The 5 has to pass the 6, which costs 1, before it gains another 17 behind it.', catches: ['Stops at the first loss', 'Moves only the largest or the smallest'] },
    { name: 'From the end to the middle', in: { points: [-7, 5, 4, 6, -1] }, breaks: 'Trying moves to the right only. The −1 belongs behind the −7.', catches: ['Moves topics to the right only', 'Moves only the largest or the smallest'] },
    { name: 'From the front to the middle', in: { points: [1, -4, -3, -5, 6] }, breaks: 'Trying moves to the left only. The 1 belongs in front of the 6.', catches: ['Moves topics to the left only', 'Moves only the largest or the smallest'] },
    { name: 'The largest numbers', in: { points: [1000000, -1000000] }, breaks: 'Counting the moved topic once too often, here with a whole million. The score climbs from −1,000,000 to 1,000,000 and no further.', catches: ['Is one place off in moves to the right'] },
    { name: 'A move is no exchange', in: { points: [6, 1, 2, -5] }, breaks: 'Letting two topics change places. With the 6 at the end and the −5 in front the score would be 27, but one move only reaches 18.', catches: ['Exchanges two topics'] },
    { name: 'Largest size, 1,000,000 everywhere', size: 100000, make: (r, n) => ({ points: Array(n).fill(1000000) }), want: ({ points: { length: n } }) => 500000 * n * (n + 1), breaks: 'A score in 32 bits, and trying every move. No quiz brings more than this one.', catches: ['every-move', 'Adds up in 32 bits'] },
    { name: 'Largest size, -1,000,000 everywhere', size: 100000, make: (r, n) => ({ points: Array(n).fill(-1000000) }), want: ({ points: { length: n } }) => -500000 * n * (n + 1), breaks: 'A best score that starts at 0. Here every order has the same one, and it lies very far below 0.', catches: ['every-move', 'Adds up in 32 bits'] },
    { name: 'Largest size, rising', size: 100000, make: (r, n) => ({ points: range(0, n).map((i) => i * 2 - n) }), want: ({ points }) => scoreOf(points), breaks: 'Trying every move although none helps. Every sum is a corner of the curve here, so the list of corners is as long as it can be.', catches: ['every-move'] },
    { name: 'Largest size, a hurdle each time', size: 100000, make: (r, n) => ({ points: range(0, n).map((i) => (i % 2 ? -900000 : 500000 + i)) }), breaks: 'Stopping when the score falls for the first time. Each good topic has a slightly better one two places further.', catches: ['every-move', 'Stops at the first loss', 'Moves only the largest or the smallest', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Every rule that picks the topic first and its place afterwards. Both have to be found together.', catches: ['every-move', 'Stops at the first loss', 'Moves only the largest or the smallest', 'Adds up in 32 bits'] },
    { name: 'Largest size, falling', size: 100000, make: (r, n) => ({ points: range(0, n).map((i) => n - i * 2) }), breaks: 'Pushing each topic along for as long as it pays. Here it pays all the way, for every one of them.', catches: ['every-move'] },
  ],
  random: (r, n = r.int(2, 8)) => ({ points: r.ints(n, n > 8 ? -1000000 : -9, n > 8 ? 1000000 : 9) }),
  worst: (n) => ({ points: range(0, n).map((i) => i - (n >> 1)) }),

  approaches: [
    {
      id: 'every-move',
      name: 'Push each topic through the quiz',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n topics is pushed past all n − 1 others, with one addition and one comparison each time: 10 billion steps for 100,000 topics.',
      idea: [
        'Let a topic with x points change places with its right neighbour, which has y. Then x counts once more and y once less, so the score changes by x − y. Nothing else changes.',
        'In this way you can push a topic place by place to the right end and add up what it gains, and then from its old place to the left end, where it is y − x each time. The best gain of all goes on top of the old score.',
      ],
      right: 'A move over several places is the same as several changes with a neighbour, one after the other, and the others keep their order. So while a topic is pushed, every place it can go to is reached once, with the exact gain. The gain 0 at the beginning stands for changing nothing.',
      use: 'For a few thousand topics, and to test the quick ways.',
      views: { points: { type: 'row', index: false, label: 'the best place for this topic' }, gain: { type: 'row', index: false, label: 'gain, if it goes to this place' } },
      *steps({ points }) {
        const n = points.length, score = scoreOf(points)
        let most = 0
        yield { at: 'begin', say: `As it is, the score is ${t(score)}. Now push each topic through all places once.`, vars: { score, most }, points: { cells: points, ids: range(0, n) }, gain: { cells: points.map(() => null) } }
        for (let i = 0; i < n; i++) {
          const gains = Array(n).fill(0)
          for (let j = i + 1; j < n; j++) gains[j] = gains[j - 1] + points[i] - points[j]
          for (let j = i - 1; j >= 0; j--) gains[j] = gains[j + 1] + points[j] - points[i]
          const top = Math.max(...gains), to = top === 0 ? i : gains.indexOf(top), better = top > most
          if (better) most = top
          const row = order(n, i, to)
          yield {
            at: ['right', 'left', ...(better ? ['more'] : [])],
            say: `Topic ${i + 1} with ${t(points[i])}: ${top ? `place ${to + 1} is the best for it, with a gain of ${top}.${better ? ' That is the most so far.' : ''}` : 'no other place gains anything.'}`,
            vars: { score, most }, points: { cells: row.map((q) => points[q]), ids: row, tone: { now: [to] } }, gain: { cells: gains, tone: { now: [i], ...(top ? { good: [to] } : {}) } },
          }
        }
        yield { at: 'end', say: `The best single move gains ${most}: ${t(score)} + ${most} = ${t(score + most)}.`, vars: { score, most }, points: { cells: points, ids: range(0, n), tone: {} }, gain: { cells: points.map(() => null), tone: {} } }
        return score + most
      },
      code: {
        python: `
def best_quiz_score(points):
    n = len(points)                                 #@ begin
    score = most = 0                                #@ begin
    for i in range(n):                              #@ begin
        score += (i + 1) * points[i]                #@ begin
    for i in range(n):
        gain = 0                                    #@ right
        for j in range(i + 1, n):                   #@ right
            gain += points[i] - points[j]           #@ right
            if gain > most:                         #@ right
                most = gain                         #@ more
        gain = 0                                    #@ left
        for j in range(i - 1, -1, -1):              #@ left
            gain += points[j] - points[i]           #@ left
            if gain > most:                         #@ left
                most = gain                         #@ more
    return score + most                             #@ end
`,
        js: `
function bestQuizScore(points) {
  const n = points.length;                          //@ begin
  let score = 0, most = 0;                          //@ begin
  for (let i = 0; i < n; i++) score += (i + 1) * points[i];  //@ begin
  for (let i = 0; i < n; i++) {
    let gain = 0;                                   //@ right
    for (let j = i + 1; j < n; j++) {               //@ right
      gain += points[i] - points[j];                //@ right
      if (gain > most) most = gain;                 //@ right more
    }
    gain = 0;                                       //@ left
    for (let j = i - 1; j >= 0; j--) {              //@ left
      gain += points[j] - points[i];                //@ left
      if (gain > most) most = gain;                 //@ left more
    }
  }
  return score + most;                              //@ end
}
`,
        java: `
class Solution {
  static long bestQuizScore(int[] points) {
    int n = points.length;                          //@ begin
    long score = 0, most = 0;                       //@ begin
    for (int i = 0; i < n; i++) score += (i + 1L) * points[i];  //@ begin
    for (int i = 0; i < n; i++) {
      long gain = 0;                                //@ right
      for (int j = i + 1; j < n; j++) {             //@ right
        gain += points[i] - points[j];              //@ right
        if (gain > most) most = gain;               //@ right more
      }
      gain = 0;                                     //@ left
      for (int j = i - 1; j >= 0; j--) {            //@ left
        gain += points[j] - points[i];              //@ left
        if (gain > most) most = gain;               //@ left more
      }
    }
    return score + most;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long bestQuizScore(const vector<int>& points) {
  int n = points.size();                            //@ begin
  long long score = 0, most = 0;                    //@ begin
  for (int i = 0; i < n; i++) score += (i + 1LL) * points[i];  //@ begin
  for (int i = 0; i < n; i++) {
    long long gain = 0;                             //@ right
    for (int j = i + 1; j < n; j++) {               //@ right
      gain += points[i] - points[j];                //@ right
      if (gain > most) most = gain;                 //@ right more
    }
    gain = 0;                                       //@ left
    for (int j = i - 1; j >= 0; j--) {              //@ left
      gain += points[j] - points[i];                //@ left
      if (gain > most) most = gain;                 //@ left more
    }
  }
  return score + most;                              //@ end
}
`,
      },
    },
    {
      id: 'more-goes-further',
      name: 'More points never want to go further left',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting, and then about 17 rounds for 100,000 topics. In one round the searched gaps overlap only at their ends, so a round looks at 2n of them at most.',
      idea: [
        'Number the gaps between the topics: gap p lies behind the first p of them. Let `sums[p]` be the points of these p topics together. Then for a topic with x points each gap has a value p · x − sums[p], and a move gains the value of the new gap minus the value of the old one.',
        'This value has a useful side: the larger x is, the more it favours gaps further right. So the best gap never goes back when the points grow.',
        'Sort the topics by their points and find the best gap for the middle one among all. Those with fewer points only need to look up to this gap, and those with more only from it on. Go on like that in both halves.',
      ],
      right: 'Take a topic that passes some others to the right. It counts once more for each of them, so it gains x for each, and each of them loses its own points once. Both together are the value of the new gap minus the one of the old gap, and for a move to the left the same comes out. If gap q further right is at least as good as gap p for some x, then it stays so for a larger x, because q · x grows faster than p · x. So no best gap is cut off when the halves get their borders.',
      use: 'When best places can only move in one direction but the curve behind them has no simple shape. Here it does without any geometry.',
      views: { value: { type: 'grid', look: 'table', label: 'value of each gap, topics sorted by points' } },
      *steps({ points }) {
        const n = points.length, sums = sumsOf(points), score = scoreOf(points)
        const sorted = range(0, n).sort((a, b) => points[a] - points[b] || a - b), rows = sorted.map(() => Array(n + 1).fill(null)), best = []
        const draw = (tone = {}) => ({ value: { rows: rows.map((row) => [...row]), top: range(0, n + 1), left: sorted.map((i) => t(points[i])), tone: { good: best.map(([m, p]) => [m, p]), ...tone } } })
        let most = 0
        yield { at: ['begin', 'sort'], say: `The score is ${t(score)}. Sort the topics by points. Each line is one topic, each column one gap, gap 0 in front of all.`, vars: { score, most }, ...draw() }
        const jobs = [[0, n - 1, 0, n]]
        while (jobs.length) {
          const [low, high, first, last] = jobs.pop(), mid = (low + high) >> 1, i = sorted[mid], x = points[i]
          let gap = first
          for (let p = first; p <= last; p++) { rows[mid][p] = p * x - sums[p]; if (rows[mid][p] > rows[mid][gap]) gap = p }
          const gain = rows[mid][gap] - (i * x - sums[i]), better = gain > most
          if (better) most = gain
          best.push([mid, gap])
          yield {
            at: ['take', 'scan', 'gain', ...(better ? ['more'] : []), 'split'],
            say: `Topic ${i + 1} with ${t(x)}, ${first === last ? `only gap ${first} is left` : `gaps ${first} to ${last}`}: gap ${gap} is worth ${t(rows[mid][gap])}, its own place ${t(i * x - sums[i])}. ${gain ? `A move gains ${gain}.` : 'It stays.'}${better ? ' The most so far.' : ''}`,
            vars: { score, most }, ...draw({ now: range(first, last + 1).filter((p) => p !== gap).map((p) => [mid, p]) }),
          }
          if (mid < high) jobs.push([mid + 1, high, gap, last])
          if (low < mid) jobs.push([low, mid - 1, first, gap])
        }
        yield { at: 'end', say: `The best gaps go down like stairs to the right. The best move gains ${most}: ${t(score)} + ${most} = ${t(score + most)}.`, vars: { score, most }, ...draw() }
        return score + most
      },
      code: {
        python: `
def best_quiz_score(points):
    n = len(points)                                     #@ begin
    sums = [0] * (n + 1)                                #@ begin
    score = most = 0                                    #@ begin
    for i in range(n):                                  #@ begin
        sums[i + 1] = sums[i] + points[i]               #@ begin
        score += (i + 1) * points[i]                    #@ begin
    order = sorted(range(n), key=lambda i: points[i])   #@ sort
    jobs = [(0, n - 1, 0, n)]                           #@ sort
    while jobs:
        low, high, first, last = jobs.pop()             #@ take
        mid = (low + high) // 2                         #@ take
        i = order[mid]                                  #@ take
        x, gap = points[i], first                       #@ take
        value = first * x - sums[first]                 #@ scan
        for p in range(first + 1, last + 1):            #@ scan
            if p * x - sums[p] > value:                 #@ scan
                value, gap = p * x - sums[p], p
        gain = value - (i * x - sums[i])                #@ gain
        if gain > most:                                 #@ gain
            most = gain                                 #@ more
        if mid < high:                                  #@ split
            jobs.append((mid + 1, high, gap, last))
        if low < mid:                                   #@ split
            jobs.append((low, mid - 1, first, gap))
    return score + most                                 #@ end
`,
        js: `
function bestQuizScore(points) {
  const n = points.length, sums = [0];                              //@ begin
  let score = 0, most = 0;                                          //@ begin
  for (let i = 0; i < n; i++) {                                     //@ begin
    sums.push(sums[i] + points[i]);                                 //@ begin
    score += (i + 1) * points[i];                                   //@ begin
  }
  const order = points.map((_, i) => i).sort((a, b) => points[a] - points[b]);  //@ sort
  const jobs = [[0, n - 1, 0, n]];                                  //@ sort
  while (jobs.length) {
    const [low, high, first, last] = jobs.pop();                    //@ take
    const mid = (low + high) >> 1, i = order[mid], x = points[i];   //@ take
    let gap = first, value = first * x - sums[first];               //@ scan
    for (let p = first + 1; p <= last; p++) {                       //@ scan
      if (p * x - sums[p] > value) { value = p * x - sums[p]; gap = p; }  //@ scan
    }
    const gain = value - (i * x - sums[i]);                         //@ gain
    if (gain > most) most = gain;                                   //@ gain more
    if (mid < high) jobs.push([mid + 1, high, gap, last]);          //@ split
    if (low < mid) jobs.push([low, mid - 1, first, gap]);           //@ split
  }
  return score + most;                                              //@ end
}
`,
        java: `
class Solution {
  static long bestQuizScore(int[] points) {
    int n = points.length;                                          //@ begin
    long[] sums = new long[n + 1];                                  //@ begin
    long score = 0, most = 0;                                       //@ begin
    for (int i = 0; i < n; i++) {                                   //@ begin
      sums[i + 1] = sums[i] + points[i];                            //@ begin
      score += (i + 1L) * points[i];                                //@ begin
    }
    Integer[] order = new Integer[n];                               //@ sort
    for (int i = 0; i < n; i++) order[i] = i;                       //@ sort
    java.util.Arrays.sort(order, (a, b) -> Integer.compare(points[a], points[b]));  //@ sort
    var jobs = new java.util.ArrayDeque<int[]>();                   //@ sort
    jobs.push(new int[] {0, n - 1, 0, n});                          //@ sort
    while (!jobs.isEmpty()) {
      int[] job = jobs.pop();                                       //@ take
      int low = job[0], high = job[1], first = job[2], last = job[3];  //@ take
      int mid = (low + high) / 2, i = order[mid], gap = first;      //@ take
      long x = points[i], value = first * x - sums[first];          //@ scan
      for (int p = first + 1; p <= last; p++) {                     //@ scan
        if (p * x - sums[p] > value) { value = p * x - sums[p]; gap = p; }  //@ scan
      }
      long gain = value - (i * x - sums[i]);                        //@ gain
      if (gain > most) most = gain;                                 //@ gain more
      if (mid < high) jobs.push(new int[] {mid + 1, high, gap, last});  //@ split
      if (low < mid) jobs.push(new int[] {low, mid - 1, first, gap});   //@ split
    }
    return score + most;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <numeric>
#include <vector>
using namespace std;

long long bestQuizScore(const vector<int>& points) {
  int n = points.size();                                            //@ begin
  vector<long long> sums(n + 1);                                    //@ begin
  long long score = 0, most = 0;                                    //@ begin
  for (int i = 0; i < n; i++) {                                     //@ begin
    sums[i + 1] = sums[i] + points[i];                              //@ begin
    score += (i + 1LL) * points[i];                                 //@ begin
  }
  vector<int> order(n);                                             //@ sort
  iota(order.begin(), order.end(), 0);                              //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) { return points[a] < points[b]; });  //@ sort
  vector<array<int, 4>> jobs = {{0, n - 1, 0, n}};                  //@ sort
  while (!jobs.empty()) {
    auto [low, high, first, last] = jobs.back();                    //@ take
    jobs.pop_back();                                                //@ take
    int mid = (low + high) / 2, i = order[mid], gap = first;        //@ take
    long long x = points[i], value = first * x - sums[first];       //@ scan
    for (int p = first + 1; p <= last; p++) {                       //@ scan
      if (p * x - sums[p] > value) { value = p * x - sums[p]; gap = p; }  //@ scan
    }
    long long gain = value - (i * x - sums[i]);                     //@ gain
    if (gain > most) most = gain;                                   //@ gain more
    if (mid < high) jobs.push_back({mid + 1, high, gap, last});     //@ split
    if (low < mid) jobs.push_back({low, mid - 1, first, gap});      //@ split
  }
  return score + most;                                              //@ end
}
`,
      },
    },
    {
      id: 'lowest-corners',
      name: 'Draw the sums and keep the lowest corners',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each sum becomes a corner once and is dropped at most once. Then each topic needs a binary search with 17 steps, 1.7 million for 100,000 topics.',
      idea: [
        'Draw the sums from the front as a curve over the gaps, 0 to n. A topic is the piece between two neighbouring dots, and its points say how steeply this piece climbs, or falls if they are below 0.',
        'Lengthen this piece to a straight line in both directions. If you move the topic to a gap, the gain is exactly how far the curve lies below the line there. To the left and to the right it is the same rule.',
        'So for each topic you look for the deepest point below its line. That is always a corner of the lower hull, the shape of a string pulled tight from below. Along the hull the pieces climb more and more, so a binary search finds the corner where they begin to climb faster than the topic.',
      ],
      right: 'Move a topic with x points from gap i to gap p on the right. It counts p − i − 1 times more, and the topics in between lose their points once. Since the topic itself is the first piece behind gap i, this is the line’s height at p minus the sum at p. To the left the signs turn twice, and the same difference is left. A point above a line between two other points is never the deepest, because one of these two lies at least as deep. What remains are the corners of the hull.',
      use: 'The best choice. Whenever you look for the best of many terms “number times x plus something”, think of lines and their hull.',
      views: { points: { type: 'row', index: false, label: 'the topic, and where it goes' }, curve: { type: 'plane', label: 'gap, and the sum of the points in front of it' } },
      *steps({ points }) {
        const n = points.length, sums = sumsOf(points), score = scoreOf(points), corners = []
        const spots = sums.map((y, p) => [p, y])
        // A later line between the same two points takes the place of the one before
        const draw = ({ tone = {}, more = [], lines = [] } = {}) => ({
          curve: { points: [...spots, ...more], tone, lines: [...new Map([...range(0, n).map((p) => [p, p + 1, 'gone']), ...corners.slice(1).map((c, k) => [corners[k], c, 'pair']), ...lines].map((line) => [`${line[0]}-${line[1]}`, line])).values()] },
        })
        yield { at: 'begin', say: `The score is ${t(score)}. Draw the sum of the points in front of each gap, from gap 0 with 0 to gap ${n} with ${t(sums[n])}.`, vars: { score }, points: { cells: points }, ...draw() }
        for (let p = 0; p <= n; p++) {
          const gone = []
          while (corners.length > 1 && turned(corners[corners.length - 2], corners[corners.length - 1], p, sums)) gone.push(corners.pop())
          corners.push(p)
          if (p < 2) { if (p === 1) yield { at: 'corner', say: 'Pull a string tight below the curve, from left to right. The first two points are corners.', vars: {}, points: { cells: points, tone: {} }, ...draw({ tone: { now: [0, 1] } }) }; continue }
          yield { at: ['corner', ...(gone.length ? ['drop'] : [])], say: `Point ${p}, ${t(sums[p])} comes in. ${gone.length ? `The string passes below ${gone.length === 1 ? `point ${gone[0]}` : `the points ${words([...gone].reverse())}`} now, so ${gone.length === 1 ? 'it is no corner' : 'they are no corners'} any more.` : 'The string bends upwards there, so all corners stay.'}`, vars: {}, points: { cells: points, tone: {} }, ...draw({ tone: { now: [p], bad: gone } }) }
        }
        let most = 0
        for (let i = 0; i < n; i++) {
          const x = points[i], p = corners.reduce((a, b) => (b * x - sums[b] > a * x - sums[a] ? b : a)), line = sums[i] + x * (p - i), gain = line - sums[p], better = gain > most
          if (better) most = gain
          const row = order(n, i, p > i ? p - 1 : p)
          yield {
            at: ['find', 'gain', ...(better ? ['more'] : [])],
            say: gain ? `Topic ${i + 1} ${x < 0 ? `falls by ${-x}` : `climbs by ${x}`}. At gap ${p} its line is at ${t(line)} and the curve at ${t(sums[p])}, ${gain} below. ${better ? 'That is the most so far.' : `The most stays ${most}.`}` : `Topic ${i + 1} ${x < 0 ? `falls by ${-x}` : `climbs by ${x}`}. Nowhere does the curve lie below its line, so this topic stays.`,
            vars: { score, most }, points: { cells: row.map((q) => points[q]), ids: row, tone: { now: [row.indexOf(i)] } },
            ...draw({ tone: { now: [i, i + 1], ...(gain ? { good: [p] } : {}) }, more: gain ? [[p, line]] : [], lines: [[i, i + 1, 'now'], ...(gain ? [[p > i ? i + 1 : i, n + 1, 'now'], [n + 1, p, 'good']] : [])] }),
          }
        }
        yield { at: 'end', say: `The deepest point lies ${most} below its line. ${t(score)} + ${most} = ${t(score + most)}.`, vars: { score, most }, points: { cells: points, ids: range(0, n), tone: {} }, ...draw() }
        return score + most
      },
      code: {
        python: `
def best_quiz_score(points):
    n = len(points)                                     #@ begin
    sums = [0] * (n + 1)                                #@ begin
    score = most = 0                                    #@ begin
    for i in range(n):                                  #@ begin
        sums[i + 1] = sums[i] + points[i]               #@ begin
        score += (i + 1) * points[i]                    #@ begin
    corners = []                                        #@ begin
    for p in range(n + 1):                              #@ corner
        while len(corners) > 1 and above(corners[-2], corners[-1], p, sums):  #@ corner
            corners.pop()                               #@ drop
        corners.append(p)                               #@ corner
    for i in range(n):
        x = points[i]                                   #@ find
        low, high = 0, len(corners) - 1                 #@ find
        while low < high:                               #@ find
            mid = (low + high) // 2
            a, b = corners[mid], corners[mid + 1]
            if sums[b] - sums[a] < x * (b - a):
                low = mid + 1
            else:
                high = mid
        p = corners[low]                                #@ find
        gain = sums[i] + x * (p - i) - sums[p]          #@ gain
        if gain > most:                                 #@ gain
            most = gain                                 #@ more
    return score + most                                 #@ end

def above(a, b, c, sums):
    return (sums[b] - sums[a]) * (c - b) >= (sums[c] - sums[b]) * (b - a)
`,
        js: `
function bestQuizScore(points) {
  const n = points.length, sums = [0], corners = [];                //@ begin
  let score = 0, most = 0;                                          //@ begin
  for (let i = 0; i < n; i++) {                                     //@ begin
    sums.push(sums[i] + points[i]);                                 //@ begin
    score += (i + 1) * points[i];                                   //@ begin
  }
  for (let p = 0; p <= n; p++) {                                    //@ corner
    while (corners.length > 1 && above(corners.at(-2), corners.at(-1), p, sums)) {  //@ corner
      corners.pop();                                                //@ drop
    }
    corners.push(p);                                                //@ corner
  }
  for (let i = 0; i < n; i++) {
    const x = points[i];                                            //@ find
    let low = 0, high = corners.length - 1;                         //@ find
    while (low < high) {                                            //@ find
      const mid = (low + high) >> 1, a = corners[mid], b = corners[mid + 1];
      if (sums[b] - sums[a] < x * (b - a)) low = mid + 1;
      else high = mid;
    }
    const p = corners[low];                                         //@ find
    const gain = sums[i] + x * (p - i) - sums[p];                   //@ gain
    if (gain > most) most = gain;                                   //@ gain more
  }
  return score + most;                                              //@ end
}

function above(a, b, c, sums) {
  return (sums[b] - sums[a]) * (c - b) >= (sums[c] - sums[b]) * (b - a);
}
`,
        java: `
class Solution {
  static long bestQuizScore(int[] points) {
    int n = points.length, size = 0;                                //@ begin
    long[] sums = new long[n + 1];                                  //@ begin
    int[] corners = new int[n + 1];                                 //@ begin
    long score = 0, most = 0;                                       //@ begin
    for (int i = 0; i < n; i++) {                                   //@ begin
      sums[i + 1] = sums[i] + points[i];                            //@ begin
      score += (i + 1L) * points[i];                                //@ begin
    }
    for (int p = 0; p <= n; p++) {                                  //@ corner
      while (size > 1 && above(corners[size - 2], corners[size - 1], p, sums)) {  //@ corner
        size--;                                                     //@ drop
      }
      corners[size++] = p;                                          //@ corner
    }
    for (int i = 0; i < n; i++) {
      long x = points[i];                                           //@ find
      int low = 0, high = size - 1;                                 //@ find
      while (low < high) {                                          //@ find
        int mid = (low + high) / 2, a = corners[mid], b = corners[mid + 1];
        if (sums[b] - sums[a] < x * (b - a)) low = mid + 1;
        else high = mid;
      }
      int p = corners[low];                                         //@ find
      long gain = sums[i] + x * (p - i) - sums[p];                  //@ gain
      if (gain > most) most = gain;                                 //@ gain more
    }
    return score + most;                                            //@ end
  }

  static boolean above(int a, int b, int c, long[] sums) {
    return (sums[b] - sums[a]) * (c - b) >= (sums[c] - sums[b]) * (b - a);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool above(int a, int b, int c, const vector<long long>& sums) {
  return (sums[b] - sums[a]) * (c - b) >= (sums[c] - sums[b]) * (b - a);
}

long long bestQuizScore(const vector<int>& points) {
  int n = points.size(), size = 0;                                  //@ begin
  vector<long long> sums(n + 1);                                    //@ begin
  vector<int> corners(n + 1);                                       //@ begin
  long long score = 0, most = 0;                                    //@ begin
  for (int i = 0; i < n; i++) {                                     //@ begin
    sums[i + 1] = sums[i] + points[i];                              //@ begin
    score += (i + 1LL) * points[i];                                 //@ begin
  }
  for (int p = 0; p <= n; p++) {                                    //@ corner
    while (size > 1 && above(corners[size - 2], corners[size - 1], p, sums)) {  //@ corner
      size--;                                                       //@ drop
    }
    corners[size++] = p;                                            //@ corner
  }
  for (int i = 0; i < n; i++) {
    long long x = points[i];                                        //@ find
    int low = 0, high = size - 1;                                   //@ find
    while (low < high) {                                            //@ find
      int mid = (low + high) / 2, a = corners[mid], b = corners[mid + 1];
      if (sums[b] - sums[a] < x * (b - a)) low = mid + 1;
      else high = mid;
    }
    int p = corners[low];                                           //@ find
    long long gain = sums[i] + x * (p - i) - sums[p];               //@ gain
    if (gain > most) most = gain;                                   //@ gain more
  }
  return score + most;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves only the largest or the smallest',
      js: `
function bestQuizScore(points) {
  const score = (row) => row.reduce((sum, x, i) => sum + (i + 1) * x, 0);
  const move = (i, j) => {
    const row = [...points];
    row.splice(j, 0, ...row.splice(i, 1));
    return score(row);
  };
  const high = points.reduce((a, b) => Math.max(a, b)), low = points.reduce((a, b) => Math.min(a, b));
  return Math.max(score(points), move(points.lastIndexOf(high), points.length - 1), move(points.indexOf(low), 0));
}
`,
    },
    {
      name: 'Stops at the first loss',
      js: `
function bestQuizScore(points) {
  const n = points.length;
  let score = 0, most = 0;
  for (let i = 0; i < n; i++) score += (i + 1) * points[i];
  for (let i = 0; i < n; i++) {
    let gain = 0;
    for (let j = i + 1; j < n && points[i] > points[j]; j++) gain += points[i] - points[j];
    if (gain > most) most = gain;
    gain = 0;
    for (let j = i - 1; j >= 0 && points[j] > points[i]; j--) gain += points[j] - points[i];
    if (gain > most) most = gain;
  }
  return score + most;
}
`,
    },
    {
      name: 'Moves topics to the right only',
      js: `
function bestQuizScore(points) {
  const n = points.length;
  let score = 0, most = 0;
  for (let i = 0; i < n; i++) score += (i + 1) * points[i];
  for (let i = 0; i < n; i++) {
    let gain = 0;
    for (let j = i + 1; j < n; j++) {
      gain += points[i] - points[j];
      if (gain > most) most = gain;
    }
  }
  return score + most;
}
`,
    },
    {
      name: 'Moves topics to the left only',
      js: `
function bestQuizScore(points) {
  const n = points.length;
  let score = 0, most = 0;
  for (let i = 0; i < n; i++) score += (i + 1) * points[i];
  for (let i = 0; i < n; i++) {
    let gain = 0;
    for (let j = i - 1; j >= 0; j--) {
      gain += points[j] - points[i];
      if (gain > most) most = gain;
    }
  }
  return score + most;
}
`,
    },
    {
      name: 'Has to move a topic',
      js: `
function bestQuizScore(points) {
  const n = points.length;
  let score = 0, most = -Infinity;
  for (let i = 0; i < n; i++) score += (i + 1) * points[i];
  for (let i = 0; i < n; i++) {
    let gain = 0;
    for (let j = i + 1; j < n; j++) {
      gain += points[i] - points[j];
      if (gain > most) most = gain;
    }
    gain = 0;
    for (let j = i - 1; j >= 0; j--) {
      gain += points[j] - points[i];
      if (gain > most) most = gain;
    }
  }
  return score + most;
}
`,
    },
    {
      name: 'Is one place off in moves to the right',
      js: `
function bestQuizScore(points) {
  const n = points.length, sums = [0];
  let score = 0, most = 0;
  for (let i = 0; i < n; i++) {
    sums.push(sums[i] + points[i]);
    score += (i + 1) * points[i];
  }
  for (let i = 0; i < n; i++) {
    for (let p = 0; p <= n; p++) {
      const passed = p > i ? sums[p] - sums[i + 1] : sums[p] - sums[i];
      most = Math.max(most, points[i] * (p - i) - passed);
    }
  }
  return score + most;
}
`,
    },
    {
      name: 'Exchanges two topics',
      js: `
function bestQuizScore(points) {
  const n = points.length;
  let score = 0, most = 0;
  for (let i = 0; i < n; i++) score += (i + 1) * points[i];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) most = Math.max(most, (j - i) * (points[i] - points[j]));
  }
  return score + most;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function bestQuizScore(points) {
  const n = points.length, sums = [0], corners = [];
  let score = 0, most = 0;
  for (let i = 0; i < n; i++) {
    sums.push(sums[i] + points[i]);
    score = (score + (i + 1) * points[i]) | 0;
  }
  const above = (a, b, c) => (sums[b] - sums[a]) * (c - b) >= (sums[c] - sums[b]) * (b - a);
  for (let p = 0; p <= n; p++) {
    while (corners.length > 1 && above(corners[corners.length - 2], corners[corners.length - 1], p)) corners.pop();
    corners.push(p);
  }
  for (let i = 0; i < n; i++) {
    let low = 0, high = corners.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (sums[corners[mid + 1]] - sums[corners[mid]] < points[i] * (corners[mid + 1] - corners[mid])) low = mid + 1;
      else high = mid;
    }
    most = Math.max(most, sums[i] + points[i] * (corners[low] - i) - sums[corners[low]]);
  }
  return (score + most) | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Picking the topic by its size', text: 'The largest topic to the end or the smallest to the front sounds right, but both may be nearly there already. What counts is the product of two things: how far a topic goes and how much better or worse it is than those it passes.', wrong: 'Moves only the largest or the smallest', shows: { points: [-7, 5, 4, 6, -1] } },
    { title: 'Giving up at the first loss', text: 'While a topic is pushed along, its gain may fall and rise again many times. One strong neighbour can hide a long row of weak ones behind it. So every place has to count, and only the hull may leave some out.', wrong: 'Stops at the first loss', shows: { points: [5, -6, 6, -4, -3] } },
    { title: 'Counting the moved topic twice', text: 'When a topic goes to the right, the sum between the two gaps contains the topic itself. If you take it out of this sum, you also have to let it count one time less. Who does only one of the two is wrong by its own points.', wrong: 'Is one place off in moves to the right', shows: { points: [5, -3] } },
    { title: 'Forcing a move', text: 'In a quiz that is in good order already every move costs something. The task allows to change nothing, so the best gain starts at 0.', wrong: 'Has to move a topic', shows: { points: [-3, 2, 6] } },
    { title: 'Mixing up a move and an exchange', text: 'In an exchange only two topics get a new place, in a move all those in between shift by one. The formulas have little in common, and an exchange can bring a score that no move reaches.', wrong: 'Exchanges two topics', shows: { points: [6, 1, 2, -5] } },
  ],
  questions: [
    { q: 'Why do moves to the left and to the right follow the same formula?', a: 'To the right the topic counts more often and the passed ones less, to the left it is the other way round. Measured from the gap in front of the topic, both signs turn together: the number of places is negative then, and so is the sum between the gaps.' },
    { q: 'How do I find out which topic to move and where to?', a: 'Keep the topic and its corner together with the best gain. If the corner p lies to the right of the topic, it comes to stand as number p, and if it lies to the left, as number p + 1.' },
    { q: 'Can I do without the binary search?', a: 'Yes, if you go through the topics sorted by their points. The best corner then only moves to the right, and one walk along the hull is enough. Sorting costs as much as the searches, so nothing is won unless the numbers are small.' },
    { q: 'Why does nobody need the upper hull?', a: 'A gain is how far the curve lies below a line. Points that lie high up make it smaller. The upper hull would answer the opposite question: which move does the most harm.' },
    { q: 'Could the products in the hull test overflow?', a: 'Two differences are multiplied. The first is at most 1,000,000 times the number of gaps it spans, and the other spans the rest. With 100,000 gaps the product is at most 2.5 · 10 to the power of 15, which fits into 64 bits and is still exact in JavaScript.' },
  ],
  related: ['highest-line-at-a-place', 'cheapest-jumps-with-a-squared-price', 'best-stretch-after-swapping-two-values'],
}
