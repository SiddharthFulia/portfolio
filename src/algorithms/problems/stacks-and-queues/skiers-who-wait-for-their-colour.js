const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAME = { R: 'red', B: 'blue' }
const people = (k) => (k === 1 ? 'one skier' : `${k} skiers`)
const Big = (t) => t[0].toUpperCase() + t.slice(1)
const half = (n) => n >> 1

export default {
  rank: 10005,
  title: 'Skiers who wait for their colour',
  also: ['number of students unable to eat lunch', 'queue and stack of preferences'],
  level: 'easy',
  parts: { 'stacks-and-queues': 'simulate' },
  tags: ['queue', 'counting', 'simulation'],
  topics: ['queues'],
  about: 'Red and blue gondolas come in a fixed order, and each waits until somebody gets in. Who is still standing in the valley at night?',

  task: [
    'An old ski lift has red and blue gondolas with one seat each. They reach the platform in a fixed order, and a gondola only leaves when somebody has got in. Until then the next one cannot come.',
    'The skiers stand in a queue, and each of them rides in one colour only. Whoever is in front looks at the gondola on the platform. If it has the right colour, they get in and ride up. If not, they go to the back of the queue, and the next one has a look.',
    'You get the `skiers` from front to back and the `gondolas` in the order in which they come, as texts of `R` for red and `B` for blue. There can be more skiers than gondolas or fewer. Return how many skiers never get a ride.',
  ],
  call: {
    name: 'withoutRide',
    takes: {
      skiers: { type: 'string', label: 'Colours the skiers want', letters: 'RB', lettersSay: 'only the letters R and B', least: 1, upTo: 200000, most: 8 },
      gondolas: { type: 'string', label: 'Gondolas in their order', letters: 'RB', lettersSay: 'only the letters R and B', least: 1, upTo: 200000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { skiers: 'RRBRB', gondolas: 'BRBBRR' }, out: 2, why: 'Three gondolas leave: blue, red, blue. Then a blue one comes, but only two skiers for red are left. It never leaves, so the two red ones behind it never come.' },
    { in: { skiers: 'RBR', gondolas: 'RR' }, out: 1, why: 'Both gondolas leave. The skier for blue stays behind, because no more gondolas come.' },
    { in: { skiers: 'BB', gondolas: 'RBB' }, out: 2, why: 'Nobody wants the first gondola. It blocks the platform, and nobody gets a ride.' },
    { in: { skiers: 'RBB', gondolas: 'BBRB' }, out: 0, why: 'Everybody finds a gondola. One gondola is left over, and that does not matter.' },
  ],
  limits: [
    { is: '1 to 200,000 skiers', so: 'The queue can be passed through once for each gondola. In the worst case that makes 10 billion steps.' },
    { is: '1 to 200,000 gondolas', so: 'One look at each gondola is quick enough.' },
  ],
  hints: [
    'Play it through with a queue first. When exactly is the day over? Two different things can end it.',
    'Somebody who is refused goes to the back and comes round again. Does it matter for the answer who of several skiers for red gets in first?',
    'So two numbers are enough instead of the queue. What do they have to say at the moment when a gondola arrives?',
  ],
  asks: {
    views: { queue: { type: 'queue', label: 'skiers, the left one is in front' }, gondolas: { type: 'row', label: 'gondolas', index: false } },
    *steps({ skiers, gondolas }) {
      const draw = (say, queue, i, tone = {}, more = {}) => ({ say, queue: { cells: [...queue], tone }, gondolas: { cells: gondolas, tone: { gone: range(0, i), now: i < gondolas.length ? [i] : [], ...more } } })
      yield draw('Five skiers wait. The first gondola is blue.', skiers, 0)
      yield draw('The two in front want red. They go to the back, and the third gets in.', 'BRBRR', 0, { good: [0], pair: [3, 4] })
      yield draw('The next gondola is red. The one in front wants red and rides up.', 'RBRR', 1, { good: [0] })
      yield draw('A blue one comes again, and the skier in front wants blue.', 'BRR', 2, { good: [0] })
      yield draw('Now only skiers for red are left, and the gondola is blue. It stays, and so do they.', 'RR', 3, { bad: [0, 1] }, { bad: [3], now: [] })
      yield draw('The red ones behind it would fit, but they never reach the platform. Two skiers get no ride.', 'RR', 3, { bad: [0, 1] }, { bad: [3], now: [], pair: [4, 5] })
    },
  },
  hidden: [
    { name: 'One skier, the other colour', in: { skiers: 'R', gondolas: 'B' }, breaks: 'A loop without an end. The only skier goes to the back of the queue, stands in front again, and nothing changes.' },
    { name: 'More gondolas than skiers', in: { skiers: 'B', gondolas: 'BRRB' }, breaks: 'Counting what is left on the wrong side. Three gondolas are left over, but no skier is.', catches: ['Counts the gondolas that are left'] },
    { name: 'Not enough gondolas', in: { skiers: 'BBBBB', gondolas: 'BB' }, breaks: 'Looking only for a gondola that nobody wants. Here each one leaves, and still three skiers stay behind.', catches: ['Says 0 when all gondolas have left'] },
    { name: 'The queue turns more than once', in: { skiers: 'RRRBBB', gondolas: 'BRBRBR' }, breaks: 'Counting refusals over the whole day. There are many here, but each gondola finds somebody in the end.', catches: ['Never begins to count refusals anew', 'Gives up when the one in front says no'] },
    { name: 'Right numbers, wrong order', in: { skiers: 'RRB', gondolas: 'BBRR' }, breaks: 'Comparing only how many want red and how many red ones there are. The second blue gondola stops all that come after it.', catches: ['Lets a gondola leave empty'] },
    { name: 'Everybody in the order of the lift', in: { skiers: 'RBBR', gondolas: 'RBBR' }, breaks: 'Counting somebody twice, or the last one not at all. All four ride up without a single refusal.' },
    { name: 'The same letters, moved by one', in: { skiers: 'RBRB', gondolas: 'BRBR' }, breaks: 'Comparing the two texts place by place. No place fits, and still everybody gets a ride.', catches: ['Compares place by place', 'Gives up when the one in front says no'] },
    { name: 'Largest size, one colour first', size: 200000, make: 'worst', want: ({ skiers, gondolas }) => skiers.length - gondolas.length, breaks: 'Turning the queue for each gondola. All skiers for red stand together, and every second gondola is blue.', catches: ['play-it-through', 'Never begins to count refusals anew', 'Gives up when the one in front says no'] },
    { name: 'Largest size, stopped at the end', size: 200000, make: (r, n) => ({ skiers: 'R'.repeat(n), gondolas: `${'R'.repeat(n - 1)}B` }), want: () => 1, breaks: 'A loop that ends with the last skier or the last gondola only. One skier is left with a gondola that does not fit.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Sending empty gondolas up. By chance one colour runs out a little before the end, and then everything stands still.', catches: ['Compares place by place', 'Lets a gondola leave empty'] },
  ],
  random: (r, n = r.int(1, 8)) => { const m = n > 8 ? n : r.int(1, 8), red = n > 8 ? 0.5 : r.pick([0.3, 0.5, 0.7]), text = (k) => r.list(k, () => (r.chance(red) ? 'R' : 'B')).join(''); return { skiers: text(n), gondolas: text(m) } },
  worst: (n) => ({ skiers: 'R'.repeat(half(n)) + 'B'.repeat(half(n)), gondolas: 'BR'.repeat(half(n)) }),

  approaches: [
    {
      id: 'play-it-through',
      name: 'Play the queue through',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n skiers and as many gondolas. Each gondola can send nearly the whole queue to the back before somebody gets in. With 200,000 of each that is up to 10 billion moves.',
      idea: [
        'Do exactly what the task says. Keep the skiers in a queue. For each gondola look at the one in front: either they get in, or they leave the front and join at the back.',
        'Count the refusals since this gondola came. As soon as they are as many as there are people in the queue, everybody has looked at it, and nobody wants it. Then the day is over. It is also over when no gondola comes any more.',
      ],
      right: 'Each move here is a move of the real queue. When all have refused the gondola, the queue stands as it stood when it came, so everything would only repeat. Nobody gets in after that, and those in the queue are the ones who stay behind.',
      use: 'When the order matters, for example if you want to know who rides in which gondola.',
      views: { queue: { type: 'queue', label: 'skiers, the left one is in front' }, gondolas: { type: 'row', label: 'gondolas', index: false } },
      *steps({ skiers, gondolas }) {
        const queue = [...skiers]
        const draw = (at, say, i, tone = {}, stuck = false, vars = {}) => ({ at, say, vars, queue: { cells: queue, tone }, gondolas: { cells: gondolas, tone: { gone: range(0, i), [stuck ? 'bad' : 'now']: i < gondolas.length ? [i] : [] } } })
        yield draw('begin', `${Big(people(queue.length))} ${queue.length === 1 ? 'stands' : 'stand'} in the queue, and ${gondolas.length === 1 ? 'one gondola comes' : `${gondolas.length} gondolas come`}.`, 0)
        for (let i = 0; i < gondolas.length; i++) {
          const colour = gondolas[i]
          let refused = 0
          while (refused < queue.length && queue[0] !== colour) { queue.push(queue.shift()); refused++ }
          const other = NAME[colour === 'R' ? 'B' : 'R'], back = refused ? ['back'] : []
          if (refused === queue.length) {
            yield draw(['next', 'look', ...back, 'stop'], queue.length ? `${queue.length === 1 ? 'The only skier left wants' : queue.length === 2 ? 'Both skiers who are left want' : `All ${queue.length} who are left want`} ${other}, so everybody refuses this ${NAME[colour]} gondola. It will never leave.` : 'Nobody waits any more, so the rest of the gondolas do not matter.', i, { bad: range(0, queue.length) }, queue.length > 0, { refused })
            yield draw('end', `${queue.length ? `${Big(people(queue.length))} ${queue.length === 1 ? 'gets' : 'get'} no ride` : 'Everybody got a ride, so the answer is 0'}.`, i, {}, queue.length > 0)
            return queue.length
          }
          if (refused) yield draw(['next', 'look', 'back'], `A ${NAME[colour]} gondola. ${refused === 1 ? 'The one in front wants' : `The ${refused === 2 ? 'two' : refused} in front want`} ${other}, so ${refused === 1 ? 'that skier goes' : 'they go'} to the back of the queue.`, i, { pair: range(queue.length - refused, queue.length) }, false, { refused })
          yield draw(refused ? ['look', 'ride'] : ['next', 'look', 'ride'], refused ? `Now somebody is in front who wants ${NAME[colour]}. Up they go, and the next gondola can come.` : `A ${NAME[colour]} gondola, and the one in front wants ${NAME[colour]}. Nobody has to go to the back.`, i, { good: [0] }, false, { refused })
          queue.shift()
        }
        yield draw('end', `No more gondolas come. ${queue.length ? `${Big(people(queue.length))} ${queue.length === 1 ? 'stays' : 'stay'} behind.` : 'Nobody is left.'}`, gondolas.length)
        return queue.length
      },
      code: {
        python: `
from collections import deque

def without_ride(skiers, gondolas):
    queue = deque(skiers)                        #@ begin
    for colour in gondolas:
        refused = 0                              #@ next
        while refused < len(queue) and queue[0] != colour:   #@ look
            queue.append(queue.popleft())        #@ back
            refused += 1                         #@ back
        if refused == len(queue):
            break                                #@ stop
        queue.popleft()                          #@ ride
    return len(queue)                            #@ end
`,
        js: `
function withoutRide(skiers, gondolas) {
  // a ring: the queue begins at place front
  const ring = [...skiers], n = ring.length;     //@ begin
  let front = 0, waiting = n;                    //@ begin
  for (const colour of gondolas) {
    let refused = 0;                             //@ next
    while (refused < waiting && ring[front] !== colour) {   //@ look
      ring[(front + waiting) % n] = ring[front];   //@ back
      front = (front + 1) % n;                   //@ back
      refused++;                                 //@ back
    }
    if (refused === waiting) break;              //@ stop
    front = (front + 1) % n;                     //@ ride
    waiting--;                                   //@ ride
  }
  return waiting;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int withoutRide(String skiers, String gondolas) {
    Deque<Character> queue = new ArrayDeque<>();   //@ begin
    for (char c : skiers.toCharArray()) queue.addLast(c);   //@ begin
    for (char colour : gondolas.toCharArray()) {
      int refused = 0;                           //@ next
      while (refused < queue.size() && queue.peekFirst() != colour) {   //@ look
        queue.addLast(queue.pollFirst());        //@ back
        refused++;                               //@ back
      }
      if (refused == queue.size()) break;        //@ stop
      queue.pollFirst();                         //@ ride
    }
    return queue.size();                         //@ end
  }
}
`,
        cpp: `
#include <deque>
#include <string>
using namespace std;

int withoutRide(const string& skiers, const string& gondolas) {
  deque<char> queue(skiers.begin(), skiers.end());   //@ begin
  for (char colour : gondolas) {
    size_t refused = 0;                          //@ next
    while (refused < queue.size() && queue.front() != colour) {   //@ look
      queue.push_back(queue.front());            //@ back
      queue.pop_front();                         //@ back
      refused++;                                 //@ back
    }
    if (refused == queue.size()) break;          //@ stop
    queue.pop_front();                           //@ ride
  }
  return queue.size();                           //@ end
}
`,
      },
    },
    {
      id: 'count-both-colours',
      name: 'Count who wants which colour',
      time: 'O(n)', space: 'O(1)',
      cost: 'One look at each skier to count them, one look at each gondola. Only two numbers are kept.',
      idea: [
        'The queue turns until somebody fits. So a gondola leaves as long as anybody at all wants its colour, no matter where they stand.',
        'That means the order of the skiers does not matter, only their numbers: how many want red, and how many want blue. Each gondola takes one away from its colour.',
        'The first gondola whose number is 0 stops everything. Whoever is still counted then stays behind.',
      ],
      right: 'If somebody wants the colour on the platform, they come to the front after fewer refusals than there are people. So the gondola leaves, and one wish for this colour is gone. If nobody wants it, it never leaves. Both depend on the two numbers alone, so counting gives the same as the real queue.',
      use: 'Whenever a queue only turns and nobody asks who got what. Look first whether the order has any effect on the answer.',
      views: { waiting: { type: 'map', label: 'how many still want this colour' }, gondolas: { type: 'row', label: 'gondolas', index: false } },
      *steps({ skiers, gondolas }) {
        const count = { R: 0, B: 0 }
        for (const c of skiers) count[c]++
        const draw = (at, say, i, tone = {}, stuck = false) => ({ at, say, vars: { waiting: count.R + count.B }, waiting: { pairs: [['R', count.R], ['B', count.B]], tone }, gondolas: { cells: gondolas, tone: { gone: range(0, i), [stuck ? 'bad' : 'now']: i < gondolas.length ? [i] : [] } } })
        yield { ...draw('count', `Count the wishes: ${count.R} for red and ${count.B} for blue. The order in the queue is forgotten.`, 0), gondolas: { cells: gondolas } }
        for (let i = 0; i < gondolas.length; i++) {
          const colour = gondolas[i], other = colour === 'R' ? 'B' : 'R'
          if (!count[colour]) {
            const left = count[other]
            yield draw(['look', 'stop'], left ? `A ${NAME[colour]} gondola, and nobody wants ${NAME[colour]} any more. It stays on the platform for good.` : 'Nobody waits any more, so this gondola stays empty.', i, left ? { bad: [other] } : {}, true)
            yield draw('end', left ? `${Big(people(left))} ${left === 1 ? 'wants' : 'want'} ${NAME[other]} and ${left === 1 ? 'gets' : 'get'} no ride.` : 'Everybody got a ride, so the answer is 0.', i, {}, true)
            return left
          }
          count[colour]--
          yield draw(['look', 'ride'], `A ${NAME[colour]} gondola. Somebody in the queue wants ${NAME[colour]} and gets in, so ${count[colour] ? `${count[colour]} ${count[colour] === 1 ? 'is' : 'are'} left for it` : 'nobody is left for it'}.`, i, { good: [colour] })
        }
        const left = count.R + count.B
        yield draw('end', `All gondolas have left. ${left ? `${Big(people(left))} ${left === 1 ? 'is' : 'are'} still counted and ${left === 1 ? 'stays' : 'stay'} behind.` : 'Nobody is left.'}`, gondolas.length)
        return left
      },
      code: {
        python: `
def without_ride(skiers, gondolas):
    wishes = {"R": skiers.count("R"), "B": skiers.count("B")}   #@ count
    for colour in gondolas:
        if wishes[colour] == 0:                  #@ look
            break                                #@ stop
        wishes[colour] -= 1                      #@ ride
    return wishes["R"] + wishes["B"]             #@ end
`,
        js: `
function withoutRide(skiers, gondolas) {
  const wishes = { R: 0, B: 0 };                 //@ count
  for (const colour of skiers) wishes[colour]++;   //@ count
  for (const colour of gondolas) {
    if (wishes[colour] === 0) break;             //@ look stop
    wishes[colour]--;                            //@ ride
  }
  return wishes.R + wishes.B;                    //@ end
}
`,
        java: `
class Solution {
  static int withoutRide(String skiers, String gondolas) {
    int[] wishes = new int[128];                 //@ count
    for (char c : skiers.toCharArray()) wishes[c]++;   //@ count
    for (char colour : gondolas.toCharArray()) {
      if (wishes[colour] == 0) break;            //@ look stop
      wishes[colour]--;                          //@ ride
    }
    return wishes['R'] + wishes['B'];            //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int withoutRide(const string& skiers, const string& gondolas) {
  vector<int> wishes(128, 0);                    //@ count
  for (char c : skiers) wishes[c]++;             //@ count
  for (char colour : gondolas) {
    if (wishes[colour] == 0) break;              //@ look stop
    wishes[colour]--;                            //@ ride
  }
  return wishes['R'] + wishes['B'];              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives up when the one in front says no',
      js: `
function withoutRide(skiers, gondolas) {
  let i = 0;
  while (i < skiers.length && i < gondolas.length && skiers[i] === gondolas[i]) i++;
  return skiers.length - i;
}
`,
    },
    {
      name: 'Lets a gondola leave empty',
      js: `
function withoutRide(skiers, gondolas) {
  const wishes = { R: 0, B: 0 };
  for (const colour of skiers) wishes[colour]++;
  for (const colour of gondolas) {
    if (wishes[colour] > 0) wishes[colour]--;
  }
  return wishes.R + wishes.B;
}
`,
    },
    {
      name: 'Counts the gondolas that are left',
      js: `
function withoutRide(skiers, gondolas) {
  const wishes = { R: 0, B: 0 };
  for (const colour of skiers) wishes[colour]++;
  for (let i = 0; i < gondolas.length; i++) {
    if (wishes[gondolas[i]] === 0) return gondolas.length - i;
    wishes[gondolas[i]]--;
  }
  return wishes.R + wishes.B;
}
`,
    },
    {
      name: 'Says 0 when all gondolas have left',
      js: `
function withoutRide(skiers, gondolas) {
  const wishes = { R: 0, B: 0 };
  for (const colour of skiers) wishes[colour]++;
  for (const colour of gondolas) {
    if (wishes[colour] === 0) return wishes.R + wishes.B;
    wishes[colour]--;
  }
  return 0;
}
`,
    },
    {
      name: 'Never begins to count refusals anew',
      js: `
function withoutRide(skiers, gondolas) {
  const queue = [...skiers];
  let i = 0, refused = 0, front = 0;
  while (i < gondolas.length && refused < queue.length - front) {
    const colour = queue[front++];
    if (colour === gondolas[i]) i++;
    else {
      queue.push(colour);
      refused++;
    }
  }
  return queue.length - front;
}
`,
    },
    {
      name: 'Compares place by place',
      js: `
function withoutRide(skiers, gondolas) {
  let left = 0;
  for (let i = 0; i < skiers.length; i++) if (skiers[i] !== gondolas[i]) left++;
  return left;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first refusal', text: 'Somebody who does not fit goes to the back, and the next one may fit. Only when everybody in the queue has refused the same gondola is it over.', wrong: 'Gives up when the one in front says no', shows: { skiers: 'RB', gondolas: 'BR' } },
    { title: 'Comparing only the totals', text: 'Two red gondolas for two skiers who want red sound fine. But if a blue one that nobody wants comes before them, they never reach the platform.', wrong: 'Lets a gondola leave empty', shows: { skiers: 'R', gondolas: 'BR' } },
    { title: 'Forgetting one of the two ends', text: 'The day can end because a gondola is stuck, or because no gondola comes any more. In both cases the skiers who still wait are the answer.', wrong: 'Says 0 when all gondolas have left', shows: { skiers: 'RR', gondolas: 'R' } },
    { title: 'A count of refusals that is never set back', text: 'If you play it through, the count belongs to one gondola. When somebody gets in, a new gondola comes, and everybody may look again.', wrong: 'Never begins to count refusals anew', shows: { skiers: 'RRRBB', gondolas: 'BRBRR' } },
  ],
  questions: [
    { q: 'Why does the order of the queue not matter?', a: 'Because a gondola waits. It gives everybody a chance before it is stuck, so the only question is whether anybody wants its colour. Who exactly gets in changes the queue, but not how many wishes of each colour are left.' },
    { q: 'And why does the order of the gondolas matter?', a: 'Because a gondola does not go to the back. Those behind it have to wait until it is gone. They behave like a stack of which you can only take the top one.' },
    { q: 'What if there were many colours?', a: 'Keep a number for each colour in a map. Nothing else changes: each gondola takes one away from its colour, and the first one whose number is 0 stops everything.' },
    { q: 'How do I find out which skiers ride up?', a: 'Then the order counts. Since the queue turns, the next one to get in is the first with the right colour, counted from the present front. Playing it through is the plain way to find them.' },
    { q: 'What if a gondola left after one full round without a passenger?', a: 'Then no gondola could block the others, and the totals would be enough. For each colour the smaller one of the two numbers, skiers and gondolas, would ride up.' },
  ],
  related: ['round-robin-finish-order', 'can-you-always-give-change', 'how-long-until-the-last-bottle-is-full', 'queue-from-two-stacks'],
}
