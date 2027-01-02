const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (k) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`
const games = (n) => (n === 1 ? '1 game' : `${n} games`)
const rising = (list) => [...list].sort((a, b) => a - b)
const gapsOf = (list) => list.flatMap((x, i) => list.slice(i + 1).map((y) => Math.abs(x - y)))
// A long list in lines of eight, with room for `all` entries
const lines = (list, all) => range(0, Math.ceil(all / 8)).map((r) => range(0, 8).map((c) => list[8 * r + c] ?? ''))
const at = (i) => [Math.floor(i / 8), i % 8]
const pairsOf = (n) => (n * (n - 1)) / 2

export default {
  rank: 723,
  title: 'The k-th smallest pair difference',
  known: ['binary search on the answer'],
  also: ['find k-th smallest pair distance', 'k-th closest pair of numbers', 'k-th smallest absolute difference'],
  level: 'hard',
  sections: ['two-pointers', 'sorting'],
  tags: ['binary search', 'sorting', 'two pointers', 'heap'],
  topics: ['searching', 'sorting'],
  about: 'Every two numbers of a list have a difference. Find the k-th smallest of all of them without writing down billions.',

  task: [
    'In a chess club everybody plays everybody once. The list `strengths` says how strong each player is. So that the evening begins with the closest games, the games are put in order by how far the two players are apart in strength, the smallest difference first.',
    'Return the difference in game number `k`. The first game is k = 1. Games with the same difference stand one after the other and count one by one. Two players can be equally strong, then their difference is 0.',
  ],
  call: {
    name: 'kthGap',
    takes: {
      strengths: { type: 'int[]', label: 'Strengths of the players', min: 0, max: 1000000, least: 2, upTo: 100000, most: 7 },
      k: { type: 'long', label: 'Which game, k', min: 1, max: 4999950000, most: 21 },
    },
    gives: 'int',
    valid: ({ strengths, k }) => k > pairsOf(strengths.length) ? `Which game, k: ${strengths.length} players make ${pairsOf(strengths.length) === 1 ? 'only 1 game' : `only ${pairsOf(strengths.length)} games`}.` : undefined,
  },
  examples: [
    { in: { strengths: [14, 3, 8, 20, 10, 9], k: 8 }, out: 6, why: 'In rising order the differences begin with 1, 1, 2, 4, 5, 5, 6, 6 and 6. The eighth is 6.' },
    { in: { strengths: [5, 1, 5, 5], k: 3 }, out: 0, why: 'The three players of strength 5 play three games among each other, all with difference 0.' },
    { in: { strengths: [30, 70], k: 1 }, out: 40, why: 'Two players make a single game.' },
  ],
  limits: [
    { is: '2 to 100,000 players', so: 'That makes up to 5 billion games. Nobody can write down all differences, let alone sort them.' },
    { is: 'k from 1 to the number of games', so: 'For the largest club k does not fit into 32 bits, and neither does the number of games you count.', met: ({ strengths, k }) => k === pairsOf(strengths.length) && k > 1 },
    { is: 'Strengths from 0 to 1,000,000', so: 'No game can be more uneven than 1,000,000. That leaves few enough differences to guess: 20 guesses reach the right one.' },
  ],
  hints: [
    'Does the order in which the players are listed matter? What gets easier when they are sorted by strength?',
    'Turn the question round. If somebody names a difference, say 8, can you count how many games are at most that uneven?',
    'Go through the sorted players. For each one, all weaker players that are near enough stand side by side right before them. When you go on to a stronger player, can the first of them move back?',
  ],
  asks: {
    views: { players: { type: 'row', index: false, label: 'strengths of the players' }, games: { type: 'grid', label: 'all differences in rising order' } },
    *steps({ strengths }) {
      const all = rising(gapsOf(strengths)), n = all.length
      const draw = (say, tone = {}, list = [], listTone = {}, vars = {}) => ({ say, vars: { k: 8, ...vars }, players: { cells: strengths, tone }, games: { rows: lines(list, n), tone: listTone } })
      yield draw('Six players and their strengths. Everybody plays everybody once, which makes 15 games.')
      yield draw('What counts is how far two players are apart. 10 and 9 are 1 apart: a close game, so it comes early.', { pair: [4, 5] })
      yield draw('3 and 20 are 17 apart. No other game is so uneven, so this one comes last.', { now: [1, 3] })
      yield draw('Only the order of the differences counts, not the order in which the players are listed. Here are all 15.', {}, all)
      yield draw('Three games have the difference 6. They count one by one, as number 7, 8 and 9.', {}, all, { pair: [6, 7, 8].map(at) })
      yield draw('Game number 8 has the difference 6. Return the difference, not the two players.', {}, all, { good: [at(7)] }, { answer: 6 })
    },
  },
  hidden: [
    { name: 'All equally strong', in: { strengths: [7, 7, 7, 7], k: 6 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The closest game', in: { strengths: [40, 10, 25, 32], k: 1 }, breaks: 'Code that counts the games with a smaller difference only.', catches: ['Counts the games with a smaller difference only'] },
    { name: 'The most uneven game', in: { strengths: [40, 10, 25, 32], k: 6 }, breaks: 'Code that looks only at neighbours in the sorted list.', catches: ['Looks only at neighbours in the sorted list'] },
    { name: 'Two groups far apart', in: { strengths: [1, 2, 3, 51, 52, 53], k: 7 }, breaks: 'Code that counts games with the same difference only once.', catches: ['Counts games with the same difference only once', 'Counts the games with a smaller difference only'] },
    { name: 'The last one inside the groups', in: { strengths: [1, 2, 3, 51, 52, 53], k: 6 }, breaks: 'Code that stops at the first guess with exactly k games.', catches: ['Looks only at neighbours in the sorted list', 'Counts games with the same difference only once', 'Stops at the first guess with exactly k games', 'Counts the games with a smaller difference only'] },
    { name: 'Even steps', in: { strengths: [2, 4, 6, 8, 10], k: 5 }, breaks: 'Code that counts games with the same difference only once, or that looks only at neighbours in the sorted list.', catches: ['Looks only at neighbours in the sorted list', 'Counts games with the same difference only once', 'Counts the games with a smaller difference only'] },
    { name: 'Differences with gaps between them', in: { strengths: [0, 1, 10, 100], k: 4 }, breaks: 'Code that stops at the first guess with exactly k games, or that counts the games with a smaller difference only.', catches: ['Stops at the first guess with exactly k games', 'Counts the games with a smaller difference only'] },
    { name: 'Numbers with one, two and three digits', in: { strengths: [100, 9, 10, 95], k: 2 }, breaks: 'Code that stops at the first guess with exactly k games, or that counts the games with a smaller difference only.', catches: ['Stops at the first guess with exactly k games', 'Counts the games with a smaller difference only'] },
    { name: 'Weakest and strongest', in: { strengths: [1000000, 0, 999999], k: 3 }, breaks: 'Code that looks only at neighbours in the sorted list.', catches: ['Looks only at neighbours in the sorted list'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Write down all differences and sort them” runs out of time here.', catches: ['all-differences', 'Looks only at neighbours in the sorted list', 'Counts the games with a smaller difference only'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Write down all differences and sort them” runs out of time here.', catches: ['all-differences', 'Looks only at neighbours in the sorted list', 'Counts the games with a smaller difference only'] },
    { name: 'Largest size, the last game', size: 100000, make: (r, n) => ({ strengths: r.ints(n, 0, 1000000), k: (n * (n - 1)) / 2 }), breaks: 'A count of pairs in 32-bit numbers. There are almost 5 billion pairs, and here the last one is asked for.', catches: ['closest-games-first', 'all-differences'] },
  ],
  random(r, n) {
    if (!n) { const size = r.int(2, 6); return { strengths: r.ints(size, 0, r.pick([5, 12, 30])), k: r.int(1, pairsOf(size)) } }
    return { strengths: r.ints(n, 0, 1000000), k: r.int(1, n > 2000 ? 5 * n : pairsOf(n)) }
  },
  worst: (n) => ({ strengths: range(0, n).map((i) => (i * 7919) % 1000003 % 1000001), k: Math.min(pairsOf(n), 4 * n) }),

  approaches: [
    {
      id: 'all-differences',
      name: 'Write down all differences and sort them',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'n players make n · (n − 1) / 2 games. For 1,000 players that is half a million differences. For 100,000 it would be 5 billion, which take up 20 gigabytes before a single one is sorted.',
      idea: ['Let every player meet every later one in the list and write down the difference, without a sign. Sort all these differences. Game number k stands at place k − 1, because places are counted from 0.'],
      right: 'Each pair of players is written down exactly once: when the earlier one of the two meets the later one. The sorted list therefore holds every game, and equal differences as often as they occur. That is the programme of the evening itself.',
      use: 'For up to a few thousand numbers, or when you want the whole order and not only one place in it.',
      views: { players: { type: 'row', index: false, label: 'strengths of the players' }, games: { type: 'grid', label: 'the differences, in lines of eight' } },
      *steps({ strengths, k }) {
        const n = strengths.length, all = pairsOf(n), list = []
        const draw = (name, say, tone, listTone = {}) => ({ at: name, say, vars: { k }, players: { cells: strengths, tone }, games: { rows: lines(list, all), tone: listTone } })
        yield draw('begin', `Look for the ${nth(k)} smallest difference. ${n} players make ${n} · ${n - 1} / 2 = ${games(all)}. Leave room for all of them.`, {})
        for (let i = 0; i + 1 < n; i++) {
          const from = list.length
          for (let j = i + 1; j < n; j++) list.push(Math.abs(strengths[i] - strengths[j]))
          yield draw('collect', `The player with strength ${strengths[i]} meets ${i + 2 === n ? 'the last one' : 'all later ones'}: ${list.length - from === 1 ? 'the difference is' : 'the differences are'} ${list.slice(from).join(', ')}.`, { gone: range(0, i), now: [i], pair: range(i + 1, n) }, { now: range(from, list.length).map(at) })
        }
        list.sort((a, b) => a - b)
        yield draw('sort', `All ${games(all)} are written down. Sort them by the difference.`, {}, { kept: range(0, all).map(at) })
        yield draw('done', `Game number ${k} stands at place ${k - 1}. Its difference is ${list[k - 1]}. That is the answer.`, {}, { kept: range(0, k - 1).map(at), good: [at(k - 1)] })
        return list[k - 1]
      },
      code: {
        python: `
def kth_gap(strengths, k):
    gaps = []                                 #@ begin
    for i in range(len(strengths)):
        for j in range(i + 1, len(strengths)):
            gaps.append(abs(strengths[i] - strengths[j]))   #@ collect
    gaps.sort()                               #@ sort
    return gaps[k - 1]                        #@ done
`,
        js: `
function kthGap(strengths, k) {
  const n = strengths.length;
  const gaps = new Int32Array(n * (n - 1) / 2);   //@ begin
  let at = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      gaps[at] = Math.abs(strengths[i] - strengths[j]);   //@ collect
      at++;
    }
  }
  gaps.sort();                                //@ sort
  return gaps[k - 1];                         //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthGap(int[] strengths, long k) {
    int n = strengths.length;
    int[] gaps = new int[n * (n - 1) / 2];    //@ begin
    int at = 0;
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        gaps[at] = Math.abs(strengths[i] - strengths[j]);   //@ collect
        at++;
      }
    }
    Arrays.sort(gaps);                        //@ sort
    return gaps[(int) k - 1];                 //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int kthGap(const vector<int>& strengths, long long k) {
  int n = strengths.size();
  vector<int> gaps;                           //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      gaps.push_back(abs(strengths[i] - strengths[j]));   //@ collect
    }
  }
  sort(gaps.begin(), gaps.end());             //@ sort
  return gaps[k - 1];                         //@ done
}
`,
      },
    },
    {
      id: 'closest-games-first',
      name: 'Let the closest games come up one by one',
      time: 'O((n + k) log n)', space: 'O(n)', growth: false,
      cost: 'The heap holds at most one game for each player. Each of the k games takes one out and puts one in, log n steps each time. If k is in the billions, this is out of reach.',
      idea: [
        'Sort the players by strength. For each one the closest stronger opponent now stands right behind them, the second closest one place further, and so on.',
        'Put the first of these games for every player into a heap, with the smallest difference on top. The top is the next game. When it is taken out, the same player gets the next opponent, one place further right.',
      ],
      right: 'For one player the differences to the later ones never fall, because the players are sorted. So a game that is not in the heap yet is at least as uneven as the one of the same player that is in there. The top of the heap is therefore the closest of all games left, and the k-th one that comes up is the answer.',
      use: 'When k is small compared with the number of games, or when you want the first k games themselves, with both players.',
      views: { players: { type: 'row', label: 'players, sorted by strength' }, heap: { type: 'heap', label: 'next game of each player: difference' } },
      *steps({ strengths, k }) {
        const players = rising(strengths), n = players.length, value = ([i, j]) => players[j] - players[i], heap = range(0, n - 1).map((i) => [i, i + 1]).sort((a, b) => value(a) - value(b))
        const sink = () => {
          for (let i = 0; ;) {
            let kid = 2 * i + 1
            if (kid + 1 < heap.length && value(heap[kid + 1]) < value(heap[kid])) kid++
            if (kid >= heap.length || value(heap[kid]) >= value(heap[i])) return
            ;[heap[i], heap[kid]] = [heap[kid], heap[i]]
            i = kid
          }
        }
        const draw = (name, say, vars, tone, top) => ({ at: name, say, vars: { k, ...vars }, players: { cells: players, tone }, heap: { cells: heap.map(value), tone: top } })
        yield draw('begin', `Sort the players. The closest stronger opponent now stands right behind each one. These ${games(n - 1)} go into the heap. The order of equal ones differs by language.`, { game: 0 }, {}, { now: [0] })
        for (let game = 1; game < k; game++) {
          const [i, j] = heap[0], gap = value(heap[0])
          if (j + 1 < n) heap[0] = [i, j + 1]
          else { const last = heap.pop(); if (heap.length) heap[0] = last }
          sink()
          yield draw('next', `Game ${game}: ${players[i]} against ${players[j]}, difference ${gap}. ${j + 1 < n ? `The next opponent for ${players[i]} is ${players[j + 1]}, difference ${players[j + 1] - players[i]}.` : `Behind ${players[j]} there is no other opponent for ${players[i]}.`}`, { game }, { now: [i, j] }, j + 1 < n ? { now: [heap.findIndex((g) => g[0] === i)] } : {})
        }
        const [i, j] = heap[0], gap = value(heap[0])
        yield draw('done', `Game ${k}: ${players[i]} against ${players[j]}. The answer is the difference ${gap}.`, { game: k }, { good: [i, j] }, { good: [0] })
        return gap
      },
      code: {
        python: `
import heapq

def kth_gap(strengths, k):
    players = sorted(strengths)               #@ begin
    n = len(players)
    heap = [(players[i + 1] - players[i], i, i + 1) for i in range(n - 1)]   #@ begin
    heapq.heapify(heap)
    for _ in range(k - 1):
        _, i, j = heap[0]                     #@ next
        if j + 1 < n:
            heapq.heapreplace(heap, (players[j + 1] - players[i], i, j + 1))   #@ next
        else:
            heapq.heappop(heap)
    return heap[0][0]                         #@ done
`,
        js: `
function kthGap(strengths, k) {
  const players = [...strengths].sort((a, b) => a - b);   //@ begin
  const n = players.length, heap = [];
  for (let i = 0; i + 1 < n; i++) {
    const gap = players[i + 1] - players[i];
    heap.push({ gap, i, j: i + 1 });          //@ begin
  }
  heap.sort((a, b) => a.gap - b.gap);
  for (let game = 1; game < k; game++) {
    const top = heap[0];                      //@ next
    if (top.j + 1 < n) {
      top.j++;                                //@ next
      top.gap = players[top.j] - players[top.i];   //@ next
    } else {
      const last = heap.pop();
      if (heap.length > 0) heap[0] = last;
    }
    sink(heap);
  }
  return heap[0].gap;                         //@ done
}

function sink(heap) {
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1].gap < heap[child].gap) child++;
    if (child >= heap.length || heap[child].gap >= heap[i].gap) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthGap(int[] strengths, long k) {
    int[] players = strengths.clone();
    Arrays.sort(players);                     //@ begin
    int n = players.length;
    // Each entry: difference, place of the weaker, place of the stronger player
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] - b[0]);
    for (int i = 0; i + 1 < n; i++) {
      heap.add(new int[] {players[i + 1] - players[i], i, i + 1});   //@ begin
    }
    for (long game = 1; game < k; game++) {
      int[] top = heap.poll();                //@ next
      int i = top[1], j = top[2] + 1;
      if (j < n) heap.add(new int[] {players[j] - players[i], i, j});   //@ next
    }
    return heap.peek()[0];                    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

int kthGap(const vector<int>& strengths, long long k) {
  vector<int> players = strengths;
  sort(players.begin(), players.end());       //@ begin
  int n = players.size();
  // Each entry: difference, place of the weaker, place of the stronger player
  using Game = tuple<int, int, int>;
  priority_queue<Game, vector<Game>, greater<Game>> heap;
  for (int i = 0; i + 1 < n; i++) {
    heap.push({players[i + 1] - players[i], i, i + 1});   //@ begin
  }
  for (long long game = 1; game < k; game++) {
    auto [gap, i, j] = heap.top();            //@ next
    heap.pop();                               //@ next
    if (j + 1 < n) heap.push({players[j + 1] - players[i], i, j + 1});   //@ next
  }
  return get<0>(heap.top());                  //@ done
}
`,
      },
    },
    {
      id: 'guess-and-count',
      name: 'Guess the difference and count the games',
      time: 'O(n log n + n log V)', space: 'O(n)', growth: false,
      cost: 'V is the difference between the strongest and the weakest player. After sorting, each guess moves two pointers once through the list, 2n steps at most. For V = 1,000,000 that is 20 guesses, no matter how large k is.',
      idea: [
        'Do not look for the game, guess its difference. If at least k games are at most `gap` apart, the answer is not larger: `hi` moves down to it. If there are fewer, the answer is larger: `lo` moves up. When the two are neighbours, `hi` is the answer.',
        'Count with two pointers in the sorted list. For the player at `right`, all weaker ones from `left` up to them are near enough, which makes `right - left` games. For the next, stronger player, those who were too weak already are even further away. So `left` only ever moves to the right.',
      ],
      right: 'Counting: every game belongs to its stronger player, so it is counted once, at the moment when `right` stands there. Nobody before `left` is near enough, everybody from `left` on is. Halving: a larger gap never lets in fewer games, so there is a smallest one that lets in at least k. One less lets in fewer than k. So some game has exactly this difference, and it is number k.',
      use: 'When there are far too many pairs to write down and k can be anything. It works for all questions of the kind “the k-th smallest of a huge number of values” if you can count how many are at most x.',
      views: { gaps: { type: 'line', label: 'the answer: above lo, up to hi' }, players: { type: 'row', index: false, label: 'players, sorted by strength' }, near: { type: 'row', index: false, label: 'how many weaker ones are near enough' } },
      *steps({ strengths, k }) {
        const players = rising(strengths), n = players.length, none = Array(n).fill('')
        let lo = -1, hi = players[n - 1] - players[0], first = true
        const scale = { from: -1, to: hi }
        const range2 = (open) => ({ ...scale, at: { lo, hi }, points: [lo, hi], span: open ? { open: [lo, hi] } : {}, tone: { bad: [lo], good: [hi] } })
        yield { at: 'begin', say: `Look for the difference in game ${k}. Sort the players. lo: no game is -1 apart. hi: ${pairsOf(n) === 1 ? 'the only one is' : `all ${pairsOf(n)} are`} at most ${hi} apart.`, vars: { k, lo, hi }, gaps: range2(true), players: { cells: players }, near: { cells: none } }
        while (hi - lo > 1) {
          const gap = Math.floor((lo + hi) / 2), near = [...none], was = { lo, hi }
          const guess = { ...scale, at: { gap }, points: [was.lo, gap, was.hi], span: { open: [was.lo, was.hi] }, tone: { bad: [was.lo], good: [was.hi], now: [gap] } }
          let count = 0, left = 0
          for (let right = 0; right < n; right++) {
            const before = left
            while (players[right] - players[left] > gap) left++
            count += right - left
            near[right] = right - left
            if (!first) continue
            const out = range(before, left).map((i) => players[i]), moved = out.length > 0
            const say = right === 0 ? `Guess ${gap}. How many games are at most ${gap} apart? ${players[0]} is the weakest player, so nobody weaker stands before them: 0.` : `${players[right]}: ${moved ? `${out.join(', ')} ${out.length === 1 ? 'is' : 'are'} more than ${gap} below, so left moves on. ` : `${players[left]} is ${players[right] - players[left]} below, that is near enough. `}${left === right ? 'Nobody is near enough.' : `From left to here that makes ${games(right - left)}.`}`
            yield { at: moved ? ['drop', 'add'] : 'add', say, vars: { k, lo, hi, gap, count }, gaps: guess, players: { cells: players, at: { left, right }, tone: { gone: range(0, left), pair: range(left, right), now: [right] } }, near: { cells: near, tone: { now: [right] } } }
          }
          const enough = count >= k
          if (enough) hi = gap; else lo = gap
          const total = `${first ? '' : `Guess ${gap}, and count in the same way. `}${near.slice(1).join(' + ')} = ${count}`
          yield { at: enough ? 'enough' : 'few', say: `${total}. ${enough ? `At least ${k} games, so the answer is not above ${gap}: hi = ${hi}.` : `Fewer than ${k}, so the answer is above ${gap}: lo = ${lo}.`}`, vars: { k, lo, hi, gap, count }, gaps: { ...guess, tone: enough ? { bad: [was.lo], good: [gap, was.hi] } : { bad: [was.lo, gap], good: [was.hi] } }, players: { cells: players }, near: { cells: near, tone: { [enough ? 'good' : 'bad']: range(0, n) } } }
          first = false
        }
        yield { at: 'done', say: `${lo < 0 ? 'No difference is below 0' : `At most ${lo} apart ${k === 1 ? 'is no game' : `are fewer than ${k} games`}`}, at most ${hi} apart ${k === 1 ? 'is at least one' : `are at least ${k}`}. So game ${k} has the difference ${hi}.`, vars: { k, lo, hi }, gaps: range2(false), players: { cells: players }, near: { cells: players.map((x, j) => players.filter((y, i) => i < j && x - y <= hi).length) } }
        return hi
      },
      code: {
        python: `
def kth_gap(strengths, k):
    players = sorted(strengths)               #@ begin
    lo, hi = -1, players[-1] - players[0]     #@ begin
    while hi - lo > 1:
        gap = (lo + hi) // 2
        if count_games(players, gap) >= k:
            hi = gap                          #@ enough
        else:
            lo = gap                          #@ few
    return hi                                 #@ done

def count_games(players, gap):
    count = left = 0
    for right in range(len(players)):
        while players[right] - players[left] > gap:
            left += 1                         #@ drop
        count += right - left                 #@ add
    return count
`,
        js: `
function kthGap(strengths, k) {
  const players = [...strengths].sort((a, b) => a - b);   //@ begin
  let lo = -1, hi = players.at(-1) - players[0];   //@ begin
  while (hi - lo > 1) {
    const gap = Math.floor((lo + hi) / 2);
    if (countGames(players, gap) >= k) hi = gap;   //@ enough
    else lo = gap;                            //@ few
  }
  return hi;                                  //@ done
}

function countGames(players, gap) {
  let count = 0, left = 0;
  for (let right = 0; right < players.length; right++) {
    while (players[right] - players[left] > gap) {
      left++;                                 //@ drop
    }
    count += right - left;                    //@ add
  }
  return count;
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthGap(int[] strengths, long k) {
    int[] players = strengths.clone();
    Arrays.sort(players);                     //@ begin
    int lo = -1, hi = players[players.length - 1] - players[0];   //@ begin
    while (hi - lo > 1) {
      int gap = (lo + hi) / 2;
      if (countGames(players, gap) >= k) hi = gap;   //@ enough
      else lo = gap;                          //@ few
    }
    return hi;                                //@ done
  }

  static long countGames(int[] players, int gap) {
    long count = 0;
    int left = 0;
    for (int right = 0; right < players.length; right++) {
      while (players[right] - players[left] > gap) {
        left++;                               //@ drop
      }
      count += right - left;                  //@ add
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countGames(const vector<int>& players, int gap) {
  long long count = 0;
  int left = 0;
  for (int right = 0; right < (int)players.size(); right++) {
    while (players[right] - players[left] > gap) {
      left++;                                 //@ drop
    }
    count += right - left;                    //@ add
  }
  return count;
}

int kthGap(const vector<int>& strengths, long long k) {
  vector<int> players = strengths;
  sort(players.begin(), players.end());       //@ begin
  int lo = -1, hi = players.back() - players.front();   //@ begin
  while (hi - lo > 1) {
    int gap = (lo + hi) / 2;
    if (countGames(players, gap) >= k) hi = gap;   //@ enough
    else lo = gap;                            //@ few
  }
  return hi;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at neighbours in the sorted list',
      js: `
function kthGap(strengths, k) {
  const players = [...strengths].sort((a, b) => a - b);
  const gaps = [];
  for (let i = 0; i + 1 < players.length; i++) gaps.push(players[i + 1] - players[i]);
  gaps.sort((a, b) => a - b);
  return gaps[Math.min(k, gaps.length) - 1];
}
`,
    },
    {
      name: 'Counts games with the same difference only once',
      js: `
function kthGap(strengths, k) {
  const gaps = new Set();
  for (let i = 0; i < strengths.length; i++) {
    for (let j = i + 1; j < strengths.length; j++) gaps.add(Math.abs(strengths[i] - strengths[j]));
  }
  const list = [...gaps].sort((a, b) => a - b);
  return list[Math.min(k, list.length) - 1];
}
`,
    },
    {
      name: 'Stops at the first guess with exactly k games',
      js: `
function kthGap(strengths, k) {
  const players = [...strengths].sort((a, b) => a - b);
  let lo = -1, hi = players[players.length - 1] - players[0];
  while (hi - lo > 1) {
    const gap = Math.floor((lo + hi) / 2);
    let count = 0, left = 0;
    for (let right = 0; right < players.length; right++) {
      while (players[right] - players[left] > gap) left++;
      count += right - left;
    }
    if (count === k) return gap;
    if (count > k) hi = gap; else lo = gap;
  }
  return hi;
}
`,
    },
    {
      name: 'Counts the games with a smaller difference only',
      js: `
function kthGap(strengths, k) {
  const players = [...strengths].sort((a, b) => a - b);
  let lo = -1, hi = players[players.length - 1] - players[0];
  while (hi - lo > 1) {
    const gap = Math.floor((lo + hi) / 2);
    let count = 0, left = 0;
    for (let right = 0; right < players.length; right++) {
      while (left < right && players[right] - players[left] >= gap) left++;
      count += right - left;
    }
    if (count >= k) hi = gap; else lo = gap;
  }
  return hi;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing neighbours only', text: 'The two smallest differences always stand between neighbours of the sorted list. But already the third can belong to two players with somebody between them, and n players have only n − 1 neighbouring pairs.', wrong: 'Looks only at neighbours in the sorted list', shows: { strengths: [1, 2, 3, 30], k: 3 } },
    { title: 'Merging equal differences', text: 'Three games with the difference 6 are three games. Whoever keeps each difference once skips places, and the answer comes out too large.', wrong: 'Counts games with the same difference only once', shows: { strengths: [2, 4, 6], k: 2 } },
    { title: 'Stopping when the count is exactly k', text: 'With the strengths 1, 2 and 40, a guess of 19 lets in one game, just like a guess of 1. The count fits, but no game is 19 apart. Keep the guess as `hi` and go on: the smallest guess that fits is a real difference.', wrong: 'Stops at the first guess with exactly k games', shows: { strengths: [1, 2, 40], k: 1 } },
    { title: 'Leaving out games at exactly the gap', text: 'The question is how many games are **at most** `gap` apart. So `left` moves on only while the difference is larger than `gap`. With `>=` all games with exactly this difference are missing, and the answer comes out too large.', wrong: 'Counts the games with a smaller difference only', shows: { strengths: [4, 7, 19], k: 1 } },
    { title: 'Counting in 32 bits', text: 'With 100,000 players a large guess lets in up to 5 billion games. An `int` in Java or C++ overflows at about 2.1 billion, the count turns negative, and the search goes to the wrong side. Count in 64 bits.' },
  ],
  questions: [
    { q: 'Why does `left` never have to go back?', a: 'The next player at `right` is at least as strong as the one before. Whoever was too weak for the last one is too weak for this one as well. So both pointers only move forward, and one count takes 2n steps instead of n².' },
    { q: 'Is the answer always a difference that really occurs?', a: 'Yes. It is the smallest gap that lets in at least k games. If no game had exactly this difference, one less would let in the same games, and then that would have been the smallest.' },
    { q: 'How is this related to the k-th smallest in a sorted grid?', a: 'Written into a table, the differences of sorted players rise along each row and fall down each column. So it is the same thought: guess a value, count what is not larger. But here nobody has to fill in the table, the sorted list is enough for counting.' },
    { q: 'How do I count the games with exactly the difference d?', a: 'Count those at most d apart and take away those at most d − 1 apart. That is two walks through the sorted list.' },
    { q: 'What if I want to know the two players as well?', a: 'Walk through the sorted list once more with the answer as the gap. Every pair with exactly this difference is one of the games that stand side by side there. Which of them is number k depends on how you order equal ones.' },
  ],
  related: ['k-th-smallest-in-a-sorted-grid', 'sum-of-differences-over-all-pairs', 'count-pairs-with-given-difference', 'largest-distance-between-k-places'],
}
