const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const minutes = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
// can[i][s]: whether some of the first i episodes take exactly s minutes
const tableOf = (episodes, ride) => {
  const can = [upTo(ride + 1).map((s) => s === 0)]
  for (const x of episodes) { const old = can.at(-1); can.push(old.map((v, s) => v || (s >= x && old[s - x]))) }
  return can
}
const marks = (row) => row.map((v) => (v ? '✓' : ''))

export default {
  rank: 140,
  title: 'Can some of the numbers reach the sum',
  known: ['subset sum problem'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'You get a list of numbers and a target. Can you choose some of them, each one at most once, that add up to exactly the target?',

  task: [
    'A train ride takes `ride` minutes, and you have a list of podcast episodes. `episodes` says how many minutes each of them takes.',
    'Can you choose some of them that fill the ride exactly, to the minute? Each episode is heard at most once, and always to its end. Return true or false.',
  ],
  call: {
    name: 'fillsExactly',
    takes: {
      episodes: { type: 'int[]', label: 'Episodes in minutes', min: 1, max: 1000, least: 1, upTo: 200, most: 5 },
      ride: { type: 'int', label: 'Ride in minutes', min: 1, max: 10000, most: 8 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { episodes: [5, 2, 3, 7], ride: 8 }, out: true, why: '5 + 3 = 8. If you begin with the longest one, 1 minute is left that nothing fills.' },
    { in: { episodes: [2, 3], ride: 6 }, out: false, why: 'Together they take only 5 minutes, and no episode is heard twice.' },
    { in: { episodes: [4, 6, 2], ride: 7 }, out: false, why: 'All three are even, so every sum is even too.' },
  ],
  limits: [
    { is: '1 to 200 episodes', so: 'There are 2²⁰⁰ selections, a number with 61 digits. Trying them all is out of the question.' },
    { is: 'Rides of up to 10,000 minutes', so: 'For each episode one pass over 10,000 sums makes 2 million steps. That is quick in every language.' },
  ],
  hints: [
    'Decide only about the last episode. Which ride is left if you hear it, and which if you do not?',
    'It does not matter which episodes were chosen, only which sums can be made with them. How many different sums are there up to `ride`?',
    'Go through the episodes one by one and mark the sums that can be made. With a single row, take care that no episode is used twice.',
  ],
  asks: {
    views: { episodes: { type: 'row', label: 'episodes in minutes', index: false } },
    *steps({ episodes }) {
      const draw = (say, tone = {}) => ({ say, episodes: { cells: episodes, tone } })
      yield draw('Four episodes and a ride of 8 minutes.')
      yield draw('The longest one first: 7 minutes. 1 minute is left, and no episode is that short.', { bad: [3] })
      yield draw('5 + 2 is 7 as well, and 5 + 2 + 3 is already 10. That does not fit either.', { bad: [0, 1, 2] })
      yield draw('5 + 3 = 8. They need not stand next to each other.', { good: [0, 2] })
      yield draw('One selection is enough, so return true.', { good: [0, 2] })
    },
  },
  hidden: [
    { name: 'One episode that fits', in: { episodes: [6], ride: 6 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One episode, but half as long', in: { episodes: [3], ride: 6 }, breaks: 'Code that goes through the one row from left to right.', catches: ['Goes through the one row from left to right'] },
    { name: 'All of them are needed', in: { episodes: [1, 2, 4], ride: 7 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All are too long', in: { episodes: [8, 9], ride: 5 }, breaks: 'Code that is content if all episodes together are long enough.', catches: ['Is content if all episodes together are long enough'] },
    { name: 'Only two middle ones fit', in: { episodes: [7, 4, 2, 4], ride: 8 }, breaks: 'Code that always takes the longest episode that still fits.', catches: ['Always takes the longest episode that still fits', 'Only tries episodes that stand next to each other'] },
    { name: 'The longest leaves a gap', in: { episodes: [6, 4, 5], ride: 9 }, breaks: 'Code that always takes the longest episode that still fits.', catches: ['Always takes the longest episode that still fits'] },
    { name: 'Two ways to the sum in between', in: { episodes: [2, 3, 5, 4], ride: 9 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'First and last', in: { episodes: [2, 6, 6, 3], ride: 5 }, breaks: 'Code that only tries episodes that stand next to each other.', catches: ['Only tries episodes that stand next to each other'] },
    { name: 'Enough in total, but nothing fits', in: { episodes: [5, 5, 5], ride: 8 }, breaks: 'Code that is content if all episodes together are long enough.', catches: ['Is content if all episodes together are long enough'] },
    { name: 'The shortest would be needed twice', in: { episodes: [2, 5, 7], ride: 4 }, breaks: 'Code that goes through the one row from left to right, or that is content if all episodes together are long enough.', catches: ['Goes through the one row from left to right', 'Is content if all episodes together are long enough'] },
    { name: 'A ride of one minute', in: { episodes: [1000, 1], ride: 1 }, breaks: 'A table that is only as long as the ride, and is written at the place of an episode of 1,000 minutes.' },
    { name: 'Random, size 200', size: 200, make: 'random', breaks: 'Ways that are right but too slow. “Hear or skip each episode” runs out of time here.', catches: ['hear-or-skip', 'Goes through the one row from left to right'] },
    { name: 'Hardest, size 200', size: 200, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Hear or skip each episode” runs out of time here.', catches: ['hear-or-skip', 'Is content if all episodes together are long enough'] },
  ],
  random: (r, n) => {
    if (!n) return { episodes: upTo(r.int(1, 5)).map(() => r.int(1, 8)), ride: r.int(1, 8) }
    const step = r.pick([1, 3, 7])
    return { episodes: upTo(n).map(() => step * r.int(1, 100)), ride: n * 50 - r.int(0, 6) }
  },
  worst: (n) => ({ episodes: upTo(n).map((i) => 3 * (1 + ((i * 7) % 60))), ride: n * 50 }),

  approaches: [
    {
      id: 'hear-or-skip',
      name: 'Hear or skip each episode',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Two possibilities for each of n episodes. If no selection fits, all of them are tried: over a billion for 30 episodes.',
      idea: [
        'Go through the list and decide for each episode: hear it, if it still fits into the ride, or skip it. After that the same question is left, with one episode less and perhaps with a shorter ride.',
        'If the ride has 0 minutes left, a selection is found. If the list is at its end before that, this way was wrong, and the last decision is changed.',
      ],
      right: 'Every selection is one row of decisions. The function leaves out only those that are already longer than the ride, and they can never fit again, since no episode is shorter than 1 minute. So if there is a selection that fits, it is found.',
      use: 'For up to 20 or 25 episodes. It also works if the lengths are huge, where a table is no help. Turn lengths like 2.7 into whole tenths first, or rounding hides a sum that fits.',
      views: { episodes: { type: 'row', label: 'episodes in minutes', index: false } },
      *steps({ episodes, ride }) {
        const n = episodes.length
        let calls = 0
        const draw = (at, say, i, heard, left, tone = {}) => ({ at, say, vars: { left, calls }, episodes: { cells: episodes, tone: { gone: upTo(i).filter((k) => !heard.includes(k)), pair: heard, ...tone } } })
        yield draw('ride', `${minutes(ride)} are to be filled. Hear each episode if it fits, and skip it only if that leads nowhere.`.replace('1 minute are', '1 minute is'), 0, [], ride)
        function* from(i, left, heard) {
          calls++
          if (left === 0) { yield draw('full', `Nothing is left of the ride. It is filled with ${spoken(heard.map((k) => episodes[k]))}.`, i, heard, 0, { good: heard }); return true }
          if (i === n) { yield draw('over', `The list is at its end, and ${minutes(left)} ${left === 1 ? 'is' : 'are'} still empty. Go back to the last episode that was heard, and skip it.`, n, heard, left, { bad: heard }); return false }
          const x = episodes[i]
          if (x <= left) {
            yield draw('hear', `Hear the episode with ${minutes(x)}. ${left - x ? `${minutes(left - x)} ${left - x === 1 ? 'is' : 'are'} left.` : 'That is exactly what was left.'}`, i, [...heard, i], left - x, { now: [i] })
            if (yield* from(i + 1, left - x, [...heard, i])) return true
          } else yield draw('skip', `The episode with ${minutes(x)} is too long for the ${left} left. Skip it.`, i, heard, left, { bad: [i] })
          return yield* from(i + 1, left, heard)
        }
        const answer = yield* from(0, ride, [])
        yield draw('ride', answer ? `A selection was found after ${calls} calls: true.` : `Everything was tried, in ${calls} calls, and nothing fits: false.`, 0, [], ride)
        return answer
      },
      code: {
        python: `
def fills_exactly(episodes, ride):
    def fill(i, left):
        if left == 0:
            return True                                  #@ full
        if i == len(episodes):
            return False                                 #@ over
        if episodes[i] <= left and fill(i + 1, left - episodes[i]):   #@ hear
            return True
        return fill(i + 1, left)                         #@ skip

    return fill(0, ride)                                 #@ ride
`,
        js: `
function fillsExactly(episodes, ride) {
  function fill(i, left) {
    if (left === 0) return true;                         //@ full
    if (i === episodes.length) return false;             //@ over
    if (episodes[i] <= left && fill(i + 1, left - episodes[i])) return true;   //@ hear
    return fill(i + 1, left);                            //@ skip
  }
  return fill(0, ride);                                  //@ ride
}
`,
        java: `
class Solution {
  static boolean fillsExactly(int[] episodes, int ride) {
    return fill(episodes, 0, ride);                      //@ ride
  }

  static boolean fill(int[] episodes, int i, int left) {
    if (left == 0) return true;                          //@ full
    if (i == episodes.length) return false;              //@ over
    if (episodes[i] <= left && fill(episodes, i + 1, left - episodes[i])) return true;   //@ hear
    return fill(episodes, i + 1, left);                  //@ skip
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool fill(const vector<int>& episodes, size_t i, int left) {
  if (left == 0) return true;                            //@ full
  if (i == episodes.size()) return false;                //@ over
  if (episodes[i] <= left && fill(episodes, i + 1, left - episodes[i])) return true;   //@ hear
  return fill(episodes, i + 1, left);                    //@ skip
}

bool fillsExactly(const vector<int>& episodes, int ride) {
  return fill(episodes, 0, ride);                        //@ ride
}
`,
      },
    },
    {
      id: 'table-of-sums',
      name: 'A table: episodes down, sums across',
      time: 'O(n · S)', space: 'O(n · S)', growth: false,
      cost: 'n is the number of episodes and S the length of the ride. Each cell is filled with one or two looks into the row above.',
      idea: [
        'Many selections have the same sum, and for the rest of the list only the sum matters. So note for each number of episodes which sums from 0 to `ride` can be made. One row for each episode, one column for each sum.',
        'A sum can be made if the row above has it already, without the new episode. Or if the row above has the sum that is smaller by just this episode.',
      ],
      right: 'A selection from the first `i` episodes either leaves out the last of them or contains it. In the first case its sum stands in the row above. In the second case the rest of it has a sum that is smaller by this episode, and that one stands in the row above too. No third case exists, so no mark is missing and none is wrong.',
      use: 'When you want to know which episodes to choose: go up from the last cell. As long as the cell above is marked too, the episode was not needed.',
      views: { table: { type: 'grid', label: 'sums that can be made' } },
      *steps({ episodes, ride }) {
        const can = tableOf(episodes, ride), n = episodes.length, rows = can.map((row, i) => (i ? row.map(() => '') : marks(row)))
        const draw = (at, say, tone = {}, arrows = []) => ({ at, say, table: { rows, top: upTo(ride + 1), left: ['–', ...episodes], tone, arrows } })
        yield draw('begin', 'Without any episode only the sum 0 can be made.', { good: [[0, 0]] })
        for (let i = 1; i <= n; i++) {
          const x = episodes[i - 1], old = can[i - 1]
          rows[i] = marks(old)
          const kept = upTo(ride + 1).filter((s) => old[s])
          yield draw('without', `Next episode: ${minutes(x)}. All sums from the row above stay possible, because it can be skipped.`, { pair: kept.map((s) => [i - 1, s]), good: kept.map((s) => [i, s]) }, kept.map((s) => [[i - 1, s], [i, s]]))
          const fresh = kept.filter((s) => s + x <= ride && !old[s + x]), over = kept.filter((s) => s + x > ride)
          rows[i] = marks(can[i])
          const known = kept.filter((s) => s + x <= ride && old[s + x])
          const news = [fresh.length && `New: ${spoken(fresh.map((s) => s + x))}.`, known.length && `${spoken(known.map((s) => s + x))} ${known.length === 1 ? 'was' : 'were'} there already.`, over.length && `${spoken(over.map((s) => s + x))} would be too long.`]
          yield draw('with', `Now hear it: each sum above grows by ${x} and moves ${x} to the right. ${news.filter(Boolean).join(' ')}`, { pair: fresh.map((s) => [i - 1, s]), good: fresh.map((s) => [i, s + x]) }, fresh.map((s) => [[i - 1, s], [i, s + x]]))
        }
        const answer = can[n][ride], chosen = []
        for (let i = n, s = ride; answer && s; i--) if (!can[i - 1][s]) { chosen.unshift(episodes[i - 1]); s -= episodes[i - 1] }
        yield draw('end', answer ? `The last cell is marked: true. Going back up, the episodes are ${spoken(chosen)}.` : `The last cell is empty: no selection makes ${ride}. The answer is false.`, { [answer ? 'good' : 'bad']: [[n, ride]] })
        return answer
      },
      code: {
        python: `
def fills_exactly(episodes, ride):
    can = [[True] + [False] * ride]                      #@ begin
    for length in episodes:
        above = can[-1]
        row = above[:]                                   #@ without
        for total in range(length, ride + 1):
            if above[total - length]:                    #@ with
                row[total] = True                        #@ with
        can.append(row)
    return can[-1][ride]                                 #@ end
`,
        js: `
function fillsExactly(episodes, ride) {
  const can = [new Array(ride + 1).fill(false)];
  can[0][0] = true;                                      //@ begin
  for (const length of episodes) {
    const above = can[can.length - 1];
    const row = above.slice();                           //@ without
    for (let total = length; total <= ride; total++) {
      if (above[total - length]) row[total] = true;      //@ with
    }
    can.push(row);
  }
  return can[episodes.length][ride];                     //@ end
}
`,
        java: `
class Solution {
  static boolean fillsExactly(int[] episodes, int ride) {
    int n = episodes.length;
    boolean[][] can = new boolean[n + 1][ride + 1];
    can[0][0] = true;                                    //@ begin
    for (int i = 1; i <= n; i++) {
      int length = episodes[i - 1];
      for (int total = 0; total <= ride; total++) {
        can[i][total] = can[i - 1][total];               //@ without
        if (total >= length && can[i - 1][total - length]) can[i][total] = true;   //@ with
      }
    }
    return can[n][ride];                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool fillsExactly(const vector<int>& episodes, int ride) {
  vector<vector<char>> can(1, vector<char>(ride + 1, false));
  can[0][0] = true;                                      //@ begin
  for (int length : episodes) {
    vector<char> row = can.back();                       //@ without
    for (int total = length; total <= ride; total++) {
      if (can.back()[total - length]) row[total] = true;   //@ with
    }
    can.push_back(row);
  }
  return can.back()[ride];                               //@ end
}
`,
      },
    },
    {
      id: 'one-row-from-the-right',
      name: 'One row, from the longest sum down',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is the number of episodes and S the length of the ride. At most n · S looks, and only one row with S + 1 marks. It stops as soon as the ride is filled.',
      idea: [
        'A mark never disappears, so there is no need to copy the row for each episode. Keep one row and only add marks.',
        'The direction matters. For the sum `total` you look at `total - length`, further to the left. If you go from right to left, that place still shows what was possible without this episode.',
      ],
      right: 'When a sum has its turn, all places on its left are as they were before this episode. So a new mark uses the episode exactly once. Going from left to right, a mark just made could be used again for the same episode, and it would be heard twice.',
      use: 'The usual answer when only yes or no is asked for.',
      views: { episodes: { type: 'row', label: 'episodes in minutes', index: false }, can: { type: 'row', label: 'can: sums that can be made' } },
      *steps({ episodes, ride }) {
        const can = upTo(ride + 1).map((s) => s === 0)
        const draw = (at, say, i, vars, tone = {}) => ({ at, say, vars, episodes: { cells: episodes, tone: i === undefined ? {} : { gone: upTo(i), now: [i] } }, can: { cells: marks(can), tone } })
        yield draw('begin', 'Without any episode only 0 minutes can be made.', undefined, {}, { good: [0] })
        for (let i = 0; i < episodes.length; i++) {
          const x = episodes[i]
          if (x > ride) { yield draw('episode', `The episode with ${minutes(x)} is longer than the ride. Nothing changes.`, i, { length: x }); continue }
          yield draw('episode', `Next episode: ${minutes(x)}. Go from ${ride} down to ${x}.`, i, { length: x }, { pair: upTo(ride + 1).slice(x) })
          for (let s = ride; s >= x; s--) {
            const was = can[s], from = can[s - x]
            can[s] = was || from
            yield draw(from && !was ? ['look', 'mark'] : 'look', was ? `${s} is marked already.` : from ? `${s} minutes: before this episode it would have to be ${s - x}, and that is marked. So mark ${s}.` : `${s} minutes: before this episode it would have to be ${s - x}, and that cannot be made.`, i, { length: x, total: s }, { pair: [s - x], [can[s] ? 'good' : 'bad']: [s] })
          }
          if (can[ride]) { yield draw('full', `The place for ${ride} is marked, so the ride can be filled: true. The other episodes do not matter any more.`, i, {}, { good: [ride] }); return true }
        }
        yield draw('never', `All episodes had their turn, and ${ride} is not marked: false.`, undefined, {}, { bad: [ride] })
        return false
      },
      code: {
        python: `
def fills_exactly(episodes, ride):
    can = [True] + [False] * ride                        #@ begin
    for length in episodes:                              #@ episode
        for total in range(ride, length - 1, -1):        #@ look
            if can[total - length]:                      #@ look
                can[total] = True                        #@ mark
        if can[ride]:
            return True                                  #@ full
    return False                                         #@ never
`,
        js: `
function fillsExactly(episodes, ride) {
  const can = new Array(ride + 1).fill(false);
  can[0] = true;                                         //@ begin
  for (const length of episodes) {                       //@ episode
    for (let total = ride; total >= length; total--) {   //@ look
      if (can[total - length]) can[total] = true;        //@ look mark
    }
    if (can[ride]) return true;                          //@ full
  }
  return false;                                          //@ never
}
`,
        java: `
class Solution {
  static boolean fillsExactly(int[] episodes, int ride) {
    boolean[] can = new boolean[ride + 1];
    can[0] = true;                                       //@ begin
    for (int length : episodes) {                        //@ episode
      for (int total = ride; total >= length; total--) {   //@ look
        if (can[total - length]) can[total] = true;      //@ look mark
      }
      if (can[ride]) return true;                        //@ full
    }
    return false;                                        //@ never
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool fillsExactly(const vector<int>& episodes, int ride) {
  vector<char> can(ride + 1, false);
  can[0] = true;                                         //@ begin
  for (int length : episodes) {                          //@ episode
    for (int total = ride; total >= length; total--) {   //@ look
      if (can[total - length]) can[total] = true;        //@ look mark
    }
    if (can[ride]) return true;                          //@ full
  }
  return false;                                          //@ never
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the longest episode that still fits',
      js: `
function fillsExactly(episodes, ride) {
  for (const length of [...episodes].sort((a, b) => b - a)) if (length <= ride) ride -= length;
  return ride === 0;
}
`,
    },
    {
      name: 'Only tries episodes that stand next to each other',
      js: `
function fillsExactly(episodes, ride) {
  for (let i = 0; i < episodes.length; i++) {
    for (let j = i, total = 0; j < episodes.length; j++) {
      total += episodes[j];
      if (total === ride) return true;
    }
  }
  return false;
}
`,
    },
    {
      name: 'Goes through the one row from left to right',
      js: `
function fillsExactly(episodes, ride) {
  const can = new Array(ride + 1).fill(false);
  can[0] = true;
  for (const length of episodes) {
    for (let total = length; total <= ride; total++) if (can[total - length]) can[total] = true;
  }
  return can[ride];
}
`,
    },
    {
      name: 'Is content if all episodes together are long enough',
      js: `
function fillsExactly(episodes, ride) {
  return episodes.reduce((a, b) => a + b, 0) >= ride;
}
`,
    },
  ],
  mistakes: [
    { title: 'Longest first', text: 'The longest episode that fits can leave a gap for which there is nothing. Two middle ones may fill the ride without it.', wrong: 'Always takes the longest episode that still fits', shows: { episodes: [3, 3, 4], ride: 6 } },
    { title: 'Only looking at neighbours', text: 'A window that slides over the list finds sums of stretches. Here episodes in between may be skipped.', wrong: 'Only tries episodes that stand next to each other', shows: { episodes: [1, 5, 2], ride: 3 } },
    { title: 'Going from left to right in one row', text: 'A mark that this episode has just made is then used for the same episode again. One episode of 2 minutes would fill rides of 4, 6 and 8 minutes.', wrong: 'Goes through the one row from left to right', shows: { episodes: [2], ride: 4 } },
    { title: 'Comparing only the total', text: 'If all episodes together are too short, the answer is no. But long enough does not mean that some of them fit to the minute.', wrong: 'Is content if all episodes together are long enough', shows: { episodes: [2, 4], ride: 5 } },
  ],
  questions: [
    { q: 'How do I find out which episodes to hear?', a: 'With the table, go up from the last cell: if the cell above is marked too, skip the episode, otherwise take it and move that far to the left. With one row, note for each sum the episode that marked it first.' },
    { q: 'What is the difference to packing a bag?', a: 'There each item has a value besides its weight, and you look for the largest value. Here only the weight counts, and the question is whether it fits exactly. So a yes or no in each cell is enough instead of a number.' },
    { q: 'Can the row be made even smaller?', a: 'Yes. Each place needs only one bit, so the whole row fits into a few hundred machine words. For an episode the bits are shifted by its length and joined with the old ones. That treats 64 sums at once.' },
    { q: 'What if numbers may be negative?', a: 'Then a sum can go below 0 and come back, and leaving out sums above the target is no longer right. Keep the reachable sums in a set, or move all places by the sum of the negative numbers. With a single row, go from left to right for each negative number.' },
    { q: 'Is there a method that is fast for huge numbers too?', a: 'None is known that always is. The table grows with the target, and the selections grow with 2ⁿ. For about 40 numbers it helps to split the list in two halves, list the sums of each, and look for two that fit together.' },
  ],
  related: ['pack-a-bag-with-single-items', 'pay-with-the-fewest-coins'],
}
