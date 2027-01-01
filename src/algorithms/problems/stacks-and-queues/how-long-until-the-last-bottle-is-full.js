const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (k, word) => (k === 1 ? `1 ${word}` : `${k} ${word}s`)
const full = (bottles, k) => bottles.reduce((sum, b, i) => sum + Math.min(b, bottles[k] - (i > k ? 1 : 0)), 0)

export default {
  rank: 10006,
  title: 'How long until the last bottle is full',
  also: ['time needed to buy tickets', 'ticket queue simulation'],
  level: 'easy',
  parts: { 'stacks-and-queues': 'simulate' },
  tags: ['queue', 'simulation', 'counting'],
  topics: ['queues'],
  about: 'At a spring everybody fills one bottle and then goes to the back of the queue. When does one certain person go home?',

  task: [
    'People stand in a queue at a spring, and each has brought some empty bottles. Whoever is in front fills exactly one bottle, and that takes one minute. If they have more empty ones, they go to the back of the queue and wait for their next turn. If not, they go home. Walking takes no time.',
    'You get `bottles`, the number of empty bottles of each person from front to back, and `k`, the place of one person in the queue, counted from 0. Return after how many minutes the last bottle of this person is full.',
  ],
  call: {
    name: 'minutesUntilDone',
    takes: {
      bottles: { type: 'int[]', label: 'Empty bottles of each person', min: 1, max: 100000, least: 1, upTo: 200000, most: 7 },
      k: { type: 'int', label: 'Place of the person, from 0', min: 0, max: 199999, most: 6 },
    },
    gives: 'long',
    valid: ({ bottles, k }) => (k < bottles.length ? undefined : `There are ${count(bottles.length, 'place')}, so k goes up to ${bottles.length - 1}.`),
  },
  examples: [
    { in: { bottles: [3, 1, 4, 2, 2, 5], k: 3 }, out: 9, why: 'In the first round all six fill a bottle. In the second the one with a single bottle is gone already, so two others come before the last bottle is filled: 6 + 3 = 9. The two behind are not waited for.' },
    { in: { bottles: [6, 3, 1, 8], k: 2 }, out: 3, why: 'One bottle only, so one turn is enough. Nobody comes twice before that.' },
    { in: { bottles: [4, 1, 7, 3], k: 0 }, out: 11, why: 'The person in front needs four turns. Between them the others fill 1, 3 and 3 bottles, because after the fourth turn nobody is waited for.' },
  ],
  limits: [
    { is: '1 to 200,000 people', so: 'One look at each person is quick. One step for each minute is not.' },
    { is: '1 to 100,000 bottles for each person', so: 'It can take 20 billion minutes. The answer needs 64 bits, and nobody can wait for that in a loop.' },
  ],
  hints: [
    'Before you play it through, think of one other person. How many bottles can they fill at most before the person at k goes home?',
    'In each round everybody gets one turn, in the same order as at the beginning. In how many rounds does somebody in front of k take part? And somebody behind?',
    'You do not need the rounds one after the other. Each person adds a number of minutes of their own, and it is the smaller one of two values.',
  ],
  asks: {
    views: { queue: { type: 'queue', label: 'empty bottles, our person in blue' } },
    *steps() {
      const draw = (say, cells, me, more = {}, minutes) => ({ say, vars: minutes === undefined ? {} : { minutes }, queue: { cells, tone: { pair: [me], ...more } } })
      yield draw('Six people with 3, 1, 4, 2, 2 and 5 empty bottles. We wait for the one in place 3, counted from 0.', [3, 1, 4, 2, 2, 5], 3, {}, 0)
      yield draw('The first fills one bottle and goes to the back with two empty ones.', [1, 4, 2, 2, 5, 2], 2, { now: [5] }, 1)
      yield draw('The next has only one bottle. After that minute this person goes home.', [4, 2, 2, 5, 2], 1, {}, 2)
      yield draw('After one round of six minutes everybody has filled one bottle. Our person has one left.', [2, 3, 1, 1, 4], 2, {}, 6)
      yield draw('Two more minutes for those in front, and it is our turn.', [1, 1, 4, 1, 2], 0, {}, 8)
      yield draw('Now the last bottle is full, after 9 minutes. The others are not finished, but nobody asked for them.', [1, 1, 4, 1, 2], 0, { pair: [], good: [0] }, 9)
    },
  },
  hidden: [
    { name: 'One person, one bottle', in: { bottles: [1], k: 0 }, breaks: 'Leaving out the last minute. The bottle has to be full, and filling it takes a minute.' },
    { name: 'Everybody behind has more', in: { bottles: [2, 9, 9], k: 0 }, breaks: 'Giving those behind as many turns as the person at k. They come once between the two turns, not twice.', catches: ['Gives those behind one turn too many'] },
    { name: 'Everybody in front has more', in: { bottles: [9, 9, 2], k: 2 }, breaks: 'Taking one turn away from those in front as well. They come before k in each round, in the last one too.', catches: ['Gives those in front one turn too few'] },
    { name: 'Some go home early', in: { bottles: [1, 1, 5, 1], k: 2 }, breaks: 'Counting full rounds with everybody in them. From the second round on this person stands alone at the spring.', catches: ['Counts full rounds with everybody'] },
    { name: 'Somebody leaves at once', in: { bottles: [1, 3, 2], k: 1 }, breaks: 'Taking the number of people at the start for the length of the queue. After the first minute only two are left, so the back is nearer.', catches: ['Takes the old length of the queue for its back'] },
    { name: 'All have the same', in: { bottles: [3, 3, 3, 3], k: 1 }, breaks: 'Waiting until everybody is done. Two people still have one empty bottle when the one at k goes home.', catches: ['Waits until everybody is done', 'Gives those behind one turn too many'] },
    { name: 'The largest number first', in: { bottles: [100000, 2], k: 1 }, breaks: 'Adding up bottles that are filled later. The first person fills only two while the second one is there.', catches: ['Waits until everybody is done'] },
    { name: 'Last in the queue, with the most', in: { bottles: [2, 1, 3, 6], k: 3 }, breaks: 'Going on with full rounds when the others have left. Here everybody else goes home first, so all bottles count.', catches: ['Counts full rounds with everybody'] },
    { name: 'Largest size, all have the most', size: 200000, make: (r, n) => ({ bottles: Array(n).fill(100000), k: n - 1 }), want: ({ bottles }) => bottles.length * 100000, breaks: 'One step for each minute, or a sum in 32 bits. The answer is 20 billion.', catches: ['play-it-through', 'Adds up in 32 bits'] },
    { name: 'Largest size, waiting for the first', size: 200000, make: (r, n) => ({ bottles: Array(n).fill(100000), k: 0 }), want: ({ bottles }) => bottles.length * 99999 + 1, breaks: 'One turn too many for all who stand behind. That makes 199,999 minutes too much here.', catches: ['play-it-through', 'Gives those behind one turn too many', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Playing it through minute by minute. By chance several billion minutes pass.', catches: ['play-it-through', 'Counts full rounds with everybody', 'Waits until everybody is done'] },
    { name: 'Many people with few bottles', size: 200000, make: (r, n) => ({ bottles: r.ints(n, 1, 9), k: n >> 1 }), breaks: 'Taking the person away from the front of a list by moving all the others up. With a real queue this takes about a million steps.', catches: ['Gives those in front one turn too few', 'Gives those behind one turn too many'] },
  ],
  random: (r, n = r.int(1, 7)) => { const bottles = r.ints(n, 1, n > 7 ? 100000 : r.pick([3, 6, 6])), k = r.int(0, n - 1); if (n > 7) bottles[k] = r.int(40000, 60000); return { bottles, k } },
  worst: (n) => ({ bottles: Array(n).fill(20), k: n - 1 }),

  approaches: [
    {
      id: 'play-it-through',
      name: 'Play the queue through, minute by minute',
      time: 'O(n · b)', space: 'O(n)',
      growth: false,
      cost: 'One step for each minute. With n people and b bottles for the person at k, at most n · b minutes pass. In the worst case that is 200,000 · 100,000 = 20 billion.',
      idea: [
        'Keep a queue in which each entry knows its place from the beginning and its empty bottles. Each minute take the one in front, fill a bottle, and put the entry at the back if there are empty ones left.',
        'When the entry with place `k` has no empty bottle any more, the number of minutes so far is the answer.',
      ],
      right: 'The program does what the people do, one minute after the other, and stops at the moment that is asked for. The place from the beginning goes along with each entry, so the right person is found wherever they stand now.',
      use: 'For small numbers of bottles, or when you want to know the whole course of events.',
      views: { queue: { type: 'queue', label: 'place from the start : empty bottles' } },
      *steps({ bottles, k }) {
        const queue = bottles.map((b, i) => [i, b])
        const draw = (at, say, tone = {}, minutes = 0) => { const me = queue.findIndex(([i]) => i === k); return { at, say, vars: { minutes }, queue: { cells: queue.map(([i, b]) => `${i}:${b}`), tone: { ...(me < 0 || tone.now?.includes(me) || tone.good?.includes(me) ? {} : { pair: [me] }), ...tone } } } }
        yield draw('begin', `${bottles.length === 1 ? 'One person stands' : `${bottles.length} people stand`} in the queue. We wait for place ${k}, counted from 0, with ${count(bottles[k], 'bottle')}.`)
        let minutes = 0
        // Whole rounds are one step as long as there are many of them
        const all = full(bottles, k), each = all <= 30
        while (true) {
          const todo = each ? 1 : Math.min(Math.ceil(all / 30), all - 1 - minutes) || 1
          let person, left
          for (let t = 0; t < todo; t++) {
            [person, left] = queue.shift()
            left--
            minutes++
            if (left) queue.push([person, left])
          }
          if (person === k && !left) {
            queue.unshift([person, 0])
            yield draw(['front', 'done'], `Minute ${minutes}: place ${k} fills the last bottle and goes home. So the answer is ${minutes}.`, { good: [0] }, minutes)
            return minutes
          }
          yield draw(['front', ...(left ? ['back'] : [])], `Minute ${minutes}: place ${person} fills a bottle and ${left ? `goes to the back with ${left} empty.` : 'goes home, because that was the last one.'}`, left ? { now: [queue.length - 1] } : {}, minutes)
        }
      },
      code: {
        python: `
from collections import deque

def minutes_until_done(bottles, k):
    queue = deque(enumerate(bottles))            #@ begin
    minutes = 0                                  #@ begin
    while True:
        place, left = queue.popleft()            #@ front
        minutes += 1                             #@ front
        if left > 1:                             #@ front
            queue.append((place, left - 1))      #@ back
        elif place == k:
            return minutes                       #@ done
`,
        js: `
function minutesUntilDone(bottles, k) {
  // a ring of places: the queue begins at front
  const n = bottles.length, left = [...bottles];   //@ begin
  const ring = left.map((_, i) => i);            //@ begin
  let front = 0, waiting = n, minutes = 0;       //@ begin
  while (true) {
    const place = ring[front];                   //@ front
    front = front + 1 === n ? 0 : front + 1;     //@ front
    waiting--;                                   //@ front
    minutes++;                                   //@ front
    if (--left[place] > 0) {                     //@ front
      const end = front + waiting++;             //@ back
      ring[end < n ? end : end - n] = place;     //@ back
    } else if (place === k) {
      return minutes;                            //@ done
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static long minutesUntilDone(int[] bottles, int k) {
    int[] left = bottles.clone();                //@ begin
    Deque<Integer> queue = new ArrayDeque<>();   //@ begin
    for (int i = 0; i < left.length; i++) queue.addLast(i);   //@ begin
    long minutes = 0;                            //@ begin
    while (true) {
      int place = queue.pollFirst();             //@ front
      minutes++;                                 //@ front
      if (--left[place] > 0) {                   //@ front
        queue.addLast(place);                    //@ back
      } else if (place == k) {
        return minutes;                          //@ done
      }
    }
  }
}
`,
        cpp: `
#include <deque>
#include <vector>
using namespace std;

long long minutesUntilDone(const vector<int>& bottles, int k) {
  vector<int> left = bottles;                    //@ begin
  deque<int> queue;                              //@ begin
  for (size_t i = 0; i < left.size(); i++) queue.push_back(i);   //@ begin
  long long minutes = 0;                         //@ begin
  while (true) {
    int place = queue.front();                   //@ front
    queue.pop_front();                           //@ front
    minutes++;                                   //@ front
    if (--left[place] > 0) {                     //@ front
      queue.push_back(place);                    //@ back
    } else if (place == k) {
      return minutes;                            //@ done
    }
  }
}
`,
      },
    },
    {
      id: 'turns-of-each-person',
      name: 'Count the turns of each person',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison and one addition for each person, however many bottles there are.',
      idea: [
        'Write the minutes down in rounds. In each round everybody who still has an empty bottle gets one turn, and the order is always that of the beginning.',
        'The person at `k` has b bottles and is done in round b. Somebody in front of k can take part in all b rounds, because their turn comes first. Somebody behind takes part in b − 1 rounds at most: when their turn in round b would come, the person at k is gone.',
        'But nobody fills more bottles than they have. So each one adds the smaller of two numbers, their own bottles or the possible rounds.',
      ],
      right: 'Going to the back never changes who comes before whom within a round. So every minute up to the end belongs to exactly one person and one round, and the minutes of one person are the rounds in which they still have a bottle and come before the end. That is the smaller of the two numbers. Adding them up counts each minute once.',
      use: 'Whenever things take turns in rounds. Ask in how many rounds each one takes part, and the rounds need not be played.',
      views: { rounds: { type: 'grid', look: 'table', label: 'minute of each turn, round by round' }, bottles: { type: 'row', label: 'bottles' } },
      *steps({ bottles, k }) {
        const n = bottles.length, b = bottles[k]
        // Up to seven rounds are drawn. Of more only the first three and the last two.
        const rounds = b <= 7 ? range(1, b + 1) : [1, 2, 3, null, b - 1, b]
        const minute = (round, i) => (round === null || bottles[i] < round ? null : bottles.reduce((s, x, j) => s + Math.min(x, j <= i ? round : round - 1), 0))
        const late = rounds.length - 1, after = range(k + 1, n).map((i) => [late, i])
        const rows = rounds.map((round, r) => range(0, n).map((i) => (r === late && i > k ? null : minute(round, i))))
        const turns = (i) => rows.flatMap((row, r) => (row[i] === null ? [] : [[r, i]]))
        const draw = (done, tone = {}, more = {}) => ({ rounds: { rows, top: range(0, n).map((i) => (i === k ? 'k' : `${i}`)), left: rounds.map((x) => (x === null ? '…' : `${x}`)), tone: { gone: after, kept: done, ...tone } }, bottles: { cells: bottles, tone: { pair: [k] }, ...more } })
        const done = []
        let minutes = 0
        yield { at: 'begin', say: `Each row is a round, each column a person, counted from 0. The one at k has ${count(b, 'bottle')}, so the end comes in round ${b}.`, vars: { rounds: b, minutes }, ...draw([], { pair: turns(k) }) }
        for (let i = 0; i < n; i++) {
          const most = i <= k ? b : b - 1, mine = Math.min(bottles[i], most), now = turns(i)
          minutes += mine
          const why = i === k ? 'The person at k fills all of them' : i < k ? `In front of k: up to ${count(most, 'round')}` : `Behind k: the last round is not reached, so up to ${count(most, 'round')}`
          yield { at: [i <= k ? 'front' : 'behind', 'add'], say: `${why}. ${count(bottles[i], 'bottle')}, so ${count(mine, 'turn')}.`, vars: { i, turns: mine, minutes }, ...draw([...done], { now }, { at: { i }, tone: { now: [i], ...(i === k ? {} : { pair: [k] }) } }) }
          done.push(...now)
        }
        yield { at: 'end', say: `All turns until the end together: ${count(minutes, 'minute')}.`, vars: { minutes }, ...draw(done.filter(([r, i]) => r !== late || i !== k), { good: [[late, k]] }) }
        return minutes
      },
      code: {
        python: `
def minutes_until_done(bottles, k):
    rounds, minutes = bottles[k], 0              #@ begin
    for i, own in enumerate(bottles):
        if i <= k:
            turns = min(own, rounds)             #@ front
        else:
            turns = min(own, rounds - 1)         #@ behind
        minutes += turns                         #@ add
    return minutes                               #@ end
`,
        js: `
function minutesUntilDone(bottles, k) {
  const rounds = bottles[k];                     //@ begin
  let minutes = 0;                               //@ begin
  for (let i = 0; i < bottles.length; i++) {
    let turns;
    if (i <= k) {
      turns = Math.min(bottles[i], rounds);      //@ front
    } else {
      turns = Math.min(bottles[i], rounds - 1);  //@ behind
    }
    minutes += turns;                            //@ add
  }
  return minutes;                                //@ end
}
`,
        java: `
class Solution {
  static long minutesUntilDone(int[] bottles, int k) {
    int rounds = bottles[k];                     //@ begin
    long minutes = 0;                            //@ begin
    for (int i = 0; i < bottles.length; i++) {
      int turns;
      if (i <= k) {
        turns = Math.min(bottles[i], rounds);    //@ front
      } else {
        turns = Math.min(bottles[i], rounds - 1);   //@ behind
      }
      minutes += turns;                          //@ add
    }
    return minutes;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long minutesUntilDone(const vector<int>& bottles, int k) {
  int n = bottles.size(), rounds = bottles[k];   //@ begin
  long long minutes = 0;                         //@ begin
  for (int i = 0; i < n; i++) {
    int turns;
    if (i <= k) {
      turns = min(bottles[i], rounds);           //@ front
    } else {
      turns = min(bottles[i], rounds - 1);       //@ behind
    }
    minutes += turns;                            //@ add
  }
  return minutes;                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives those behind one turn too many',
      js: `
function minutesUntilDone(bottles, k) {
  return bottles.reduce((sum, own) => sum + Math.min(own, bottles[k]), 0);
}
`,
    },
    {
      name: 'Gives those in front one turn too few',
      js: `
function minutesUntilDone(bottles, k) {
  return bottles.reduce((sum, own, i) => sum + Math.min(own, i === k ? own : bottles[k] - 1), 0);
}
`,
    },
    {
      name: 'Counts full rounds with everybody',
      js: `
function minutesUntilDone(bottles, k) {
  return (bottles[k] - 1) * bottles.length + k + 1;
}
`,
    },
    {
      name: 'Waits until everybody is done',
      js: `
function minutesUntilDone(bottles, k) {
  return bottles.reduce((sum, own) => sum + own, 0);
}
`,
    },
    {
      name: 'Takes the old length of the queue for its back',
      js: `
function minutesUntilDone(bottles, k) {
  const queue = [...bottles];
  let minutes = 0;
  while (queue.length) {
    const left = queue.shift() - 1;
    minutes++;
    if (left > 0) queue.push(left);
    else if (k === 0) return minutes;
    k = k === 0 ? bottles.length - 1 : k - 1;
  }
  return minutes;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function minutesUntilDone(bottles, k) {
  let minutes = 0;
  for (let i = 0; i < bottles.length; i++) {
    minutes = (minutes + Math.min(bottles[i], i > k ? bottles[k] - 1 : bottles[k])) | 0;
  }
  return minutes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Treating everybody alike', text: 'In the last round the person at k fills the bottle and goes home. Those in front have had their turn in this round, those behind have not. So the limit behind k is one lower.', wrong: 'Gives those behind one turn too many', shows: { bottles: [1, 1], k: 0 } },
    { title: 'Multiplying rounds by people', text: 'That would be right if everybody stayed to the end. But whoever has no empty bottle goes home, and from then on the rounds are shorter.', wrong: 'Counts full rounds with everybody', shows: { bottles: [1, 3], k: 1 } },
    { title: 'Losing sight of the person', text: 'When you play it through, the places change all the time. `k` is the place at the beginning, so it has to travel with its person. And the back of the queue comes closer with everybody who goes home.', wrong: 'Takes the old length of the queue for its back', shows: { bottles: [1, 2, 3], k: 1 } },
    { title: 'Waiting for everybody', text: 'The question ends with one person. Bottles that others fill after that do not count, even if many are left.', wrong: 'Waits until everybody is done', shows: { bottles: [1, 5], k: 0 } },
  ],
  questions: [
    { q: 'How do I get the time for every person, not only for one?', a: 'With the same sum for each of them it would be n² steps. It is quicker to sort the people by their bottles. Then go through the rounds in which somebody leaves, and count with a Fenwick tree how many of those who stay stand in front of each one who leaves.' },
    { q: 'What changes if a turn is several bottles long?', a: 'Say each turn is q bottles. Then count rounds instead of bottles: somebody with b bottles needs b / q rounds, rounded up. The last turn may be shorter, and only its real minutes count.' },
    { q: 'Is playing it through wrong?', a: 'No, it always gives the right answer. It only takes one step for each minute, and with 200,000 people and 100,000 bottles each that is 20 billion steps.' },
    { q: 'Why does the order never change?', a: 'Everybody who goes to the back does so right after their turn. So those who stay line up for the next round in the same order as for this one. Whoever goes home leaves a gap that closes, and nobody overtakes.' },
  ],
  related: ['round-robin-finish-order', 'skiers-who-wait-for-their-colour', 'queue-from-two-stacks', 'shortest-total-waiting-time'],
}
