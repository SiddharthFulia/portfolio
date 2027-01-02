const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sacks = (n) => `${n} ${n === 1 ? 'sack' : 'sacks'}`
const MOST = 1000000000000000

// The rests of one round: from 0, 1 until just before 0, 1 comes again
const roundOf = (cart) => { const out = []; let a = 0, b = 1 % cart; do { out.push(a); [a, b] = [b, (a + b) % cart] } while (a !== 0 || b !== 1 % cart); return out }
// Another way to the same rest, for the largest tests: from day k to day 2k in one step
const byDoubling = ({ day, cart }) => {
  let a = 0, b = 1 % cart
  for (const bit of day.toString(2)) {
    const twice = (a * (2 * b - a + cart)) % cart, next = (a * a + b * b) % cart
    ;[a, b] = bit === '1' ? [next, (twice + next) % cart] : [twice, next]
  }
  return a
}
// Ten days in a row, filled up to day `to`
const calendar = (rests, lines, to, tone = {}) => ({ rows: range(0, lines).map((r) => range(0, 10).map((c) => (10 * r + c <= to && rests[10 * r + c] !== undefined ? rests[10 * r + c] : ''))), top: range(0, 10), tone: Object.fromEntries(Object.entries(tone).map(([name, days]) => [name, days.map((d) => [Math.floor(d / 10), d % 10])])) })

// The quick way in JavaScript, with a place for each slip
const quick = ({ back = 'a === 0 && b === 1 % cart', answer = 'rests[day % rests.length]' } = {}) => `
function leftOver(day, cart) {
  const rests = [];
  let a = 0, b = 1 % cart;
  do {
    rests.push(a);
    [a, b] = [b, (a + b) % cart];
  } while (!(${back}));
  return ${answer};
}
`

export default {
  rank: 26006,
  title: 'Remainder far out in a row of sums',
  known: ['Fibonacci numbers', 'Pisano period'],
  also: ['fibonacci modulo m', 'huge fibonacci number modulo', 'last digit of a large fibonacci number', 'remainder of the nth fibonacci number'],
  level: 'medium',
  sections: ['dp-sequences'],
  parts: { 'number-theory': 'fibonacci' },
  tags: ['remainders', 'cycle finding', 'simulation'],
  topics: [],
  about: 'A fairy-tale mill makes as much flour each day as on the two days before. How many sacks are left over on a day with 15 digits?',

  task: [
    'A mill in a fairy tale fills no sack on day 0 and one sack on day 1. On every further day it fills as many sacks as on the two days before together: 0, 1, 1, 2, 3, 5, 8, 13 and so on.',
    'The sacks of a day are loaded onto carts, and every cart takes exactly `cart` sacks. Only full carts leave. Return how many sacks of day `day` are left over in the end. In numbers: the remainder when Fibonacci number `day` is divided by `cart`.',
  ],
  call: {
    name: 'leftOver',
    takes: {
      day: { type: 'long', label: 'Day', min: 0, max: MOST, most: 59 },
      cart: { type: 'int', label: 'Sacks on a cart', min: 1, max: 10000, most: 12 },
    },
    gives: 'int',
  },
  examples: [
    { in: { day: 12, cart: 5 }, out: 4, why: 'The mill fills 144 sacks on day 12. 28 carts take 140 of them, and 4 are left.' },
    { in: { day: 27, cart: 4 }, out: 2, why: 'There are 196,418 sacks on day 27. What is left for carts of 4 begins again every 6 days, so day 27 is like day 3 with its 2 sacks.' },
    { in: { day: 5, cart: 11 }, out: 5, why: 'The 5 sacks of this day do not even fill one cart.' },
    { in: { day: 0, cart: 9 }, out: 0, why: 'On day 0 there is no sack, and so none is left.' },
  ],
  limits: [
    { is: 'A day from 0 to 1,000,000,000,000,000', so: 'Going there day by day would take more than a week, even at a billion days in a second.' },
    { is: 'Carts for 1 to 10,000 sacks', so: 'So there are at most 10,000 different rests, and never more than 60,000 days until they begin again.' },
  ],
  hints: [
    'Do you have to know how many sacks there are? Take two days with 1 and 4 sacks left over, and carts for 5. What is left on the next day?',
    'Write down what is left for carts of 3, day by day: 0, 1, 1, 2, 0, 2, 2, 1, 0, 1 … What can you say about the days after that?',
  ],
  asks: {
    views: { mill: { type: 'grid', label: 'carts for 5 sacks' } },
    *steps() {
      const made = [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144], draw = (say, days, tone = {}, vars = {}) => ({ say, vars, mill: { rows: [days, days.map((d) => made[d]), days.map((d) => made[d] % 5)], left: ['day', 'sacks', 'left'], tone } })
      yield draw('No sack on day 0 and one on day 1. After that each day has as many as the two days before.', [0, 1, 2, 3, 4, 5, 6], { now: [[1, 0], [1, 1]] })
      yield draw('5 and 8 make 13. Two carts take 10 of them, so 3 are left on day 7.', [5, 6, 7], { pair: [[1, 0], [1, 1]], now: [[1, 2]], good: [[2, 2]] })
      yield draw('The numbers grow fast. Day 12 has 55 + 89 = 144 sacks.', [7, 8, 9, 10, 11, 12], { pair: [[1, 3], [1, 4]], now: [[1, 5]] })
      yield draw('28 carts take 140 of them. Return 4.', [7, 8, 9, 10, 11, 12], { good: [[2, 5]] }, { answer: 4 })
    },
  },
  hidden: [
    { name: 'The very first day', in: { day: 0, cart: 7 }, breaks: 'Beginning with day 1. On day 0 there are no sacks.', catches: ['Begins with two ones'] },
    { name: 'Carts for a single sack', in: { day: 17, cart: 1 }, breaks: 'Waiting until 1 is left over. With carts for one sack nothing is ever left, and the search never ends.' },
    { name: 'A 0 in the middle', in: { day: 5, cart: 3 }, breaks: 'Beginning again at the first 0. On day 4 nothing is left, but day 5 goes on with 2 and not with 1.', catches: ['Begins again at the first 0'] },
    { name: 'Inside the first round', in: { day: 14, cart: 12 }, breaks: 'Thinking that the round is as long as a cart is large. For carts of 12 it takes 24 days.', catches: ['Takes the cart for the round'] },
    { name: 'The last day of a round', in: { day: 23, cart: 8 }, breaks: 'A round that is one day too long or too short. Here it has 12 days, and day 23 is the last of the second round.', catches: ['Makes the round one day too long', 'Begins again at the first 0'] },
    { name: 'One day after a round', in: { day: 61, cart: 10 }, breaks: 'A round of the wrong length. The last digits come again after 60 days.', catches: ['Makes the round one day too long'] },
    { name: 'Day 100', in: { day: 100, cart: 1000 }, breaks: 'Working out the sacks first. On day 100 there are 21 digits of them, too many for 64 bits.', catches: ['Works out the sacks first'] },
    { name: 'A long round', in: { day: 40000, cart: 6250 }, breaks: 'Stopping the search too early. This round has 37,500 days, six times as many as the cart has sacks.', catches: ['Works out the sacks first', 'Makes the round one day too long'] },
    { name: 'The last day, large carts', size: MOST, make: (r, n) => ({ day: n, cart: 10000 }), want: byDoubling, breaks: 'Going on day by day up to a day with 16 digits.', catches: ['day-by-day'] },
    { name: 'The last day, the longest round', size: MOST, make: (r, n) => ({ day: n - 1, cart: 6250 }), want: byDoubling, breaks: 'Going on day by day, or giving up before the round is complete.', catches: ['day-by-day', 'Makes the round one day too long'] },
    { name: 'A far day, carts for one', size: MOST, make: (r, n) => ({ day: n, cart: 1 }), want: () => 0, breaks: 'Going on day by day, or waiting for a rest of 1.', catches: ['day-by-day'] },
    { name: 'A far day, by chance', size: MOST, make: (r, n) => ({ day: r.int(Math.floor(n / 2), n), cart: r.int(2, 10000) }), want: byDoubling, breaks: 'Going on day by day.', catches: ['day-by-day'] },
  ],
  random: (r, n = r.int(0, 59)) => ({ day: Math.min(n, 100000), cart: r.int(1, 12) }),
  worst: (n) => ({ day: n, cart: 10 }),

  approaches: [
    {
      id: 'day-by-day',
      name: 'Go on day by day, with the rests only',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one remainder for each day. Day 1,000,000 is reached at once, but a day with 15 digits takes more than a week.',
      idea: [
        'The number of sacks gets long very fast. But whole carts never matter: if two days leave 3 and 4 sacks with carts for 5, the next one leaves as much as 7 sacks, which is 2.',
        'So keep only what is left over on the last two days. Add the two and take the remainder, until the day is reached.',
      ],
      right: 'The sacks of two days are some full carts and the two rests. Put together, the full carts stay full, so only the sum of the rests decides what is left. So each day is right if the two before it are, and days 0 and 1 are.',
      use: 'For any single day up to some hundred million.',
      views: { days: { type: 'grid', look: 'map', label: 'left over each day, ten days in a row' } },
      *steps({ day, cart }) {
        const rests = [0, 1 % cart], lines = Math.floor(Math.max(day, 1) / 10) + 1
        while (rests.length <= day + 1) rests.push((rests.at(-1) + rests.at(-2)) % cart)
        yield { at: 'begin', say: `Nothing is left on day 0${cart === 1 ? ', and nothing on day 1 either, because one sack is a full cart' : ', and 1 sack on day 1'}.`, vars: { a: rests[0], b: rests[1] }, days: calendar(rests, lines, 1, { now: [0, 1] }) }
        for (let d = 2; d <= day;) {
          const to = d === 2 && day > 2 ? 2 : Math.min(day, d + 9 - (d % 10)), both = rests[to - 1] + rests[to - 2]
          yield { at: 'next', say: to === d ? `Day ${d}: ${rests[d - 2]} + ${rests[d - 1]} = ${both}${both >= cart ? `, and ${cart} of them fill a cart` : ''}. So ${rests[d]} ${rests[d] === 1 ? 'is' : 'are'} left.` : `Days ${d} to ${to} in the same way. The last one is ${rests[to - 2]} + ${rests[to - 1]}, which leaves ${rests[to]}.`, vars: { a: rests[to - 1], b: rests[to] }, days: calendar(rests, lines, to, { now: range(d, to + 1), ...(to === d && { pair: [d - 2, d - 1] }) }) }
          d = to + 1
        }
        yield { at: 'end', say: `That is day ${day}. Return ${rests[day]}.`, vars: { a: rests[day], b: rests[day + 1] }, days: calendar(rests, lines, Math.max(day, 1), { good: [day] }) }
        return rests[day]
      },
      code: {
        python: `
def left_over(day, cart):
    a, b = 0, 1 % cart                           #@ begin
    for i in range(day):
        a, b = b, (a + b) % cart                 #@ next
    return a                                     #@ end
`,
        js: `
function leftOver(day, cart) {
  let a = 0, b = 1 % cart;                       //@ begin
  for (let i = 0; i < day; i++) {
    [a, b] = [b, (a + b) % cart];                //@ next
  }
  return a;                                      //@ end
}
`,
        java: `
class Solution {
  static int leftOver(long day, int cart) {
    int a = 0, b = 1 % cart;                     //@ begin
    for (long i = 0; i < day; i++) {
      int next = (a + b) % cart;                 //@ next
      a = b;                                     //@ next
      b = next;                                  //@ next
    }
    return a;                                    //@ end
  }
}
`,
        cpp: `
int leftOver(long long day, int cart) {
  int a = 0, b = 1 % cart;                       //@ begin
  for (long long i = 0; i < day; i++) {
    int next = (a + b) % cart;                   //@ next
    a = b;                                       //@ next
    b = next;                                    //@ next
  }
  return a;                                      //@ end
}
`,
      },
    },
    {
      id: 'until-it-begins-again',
      name: 'Walk until 0 and 1 come again',
      time: 'O(m)', space: 'O(m)',
      growth: false,
      cost: 'Here m is the size of a cart. A round has at most 6 · m days, so at most 60,000. The day itself can be as far away as it likes.',
      idea: [
        'What is left over on a day depends only on the two days before. If 0 and 1 are left on two days in a row, everything goes on as it did from day 0. The rests go round in a circle.',
        'So write down the rests from day 0 until 0 and 1 come again. The length of this list is the length of a round.',
        'Full rounds can be skipped. Divide the day by the length, and the remainder says at which place of the list the answer stands.',
      ],
      right: [
        'There are only m · m different pairs of rests, so some pair has to come a second time. And the first one to do so is 0 and 1: two rests in a row also tell the one before them, because it is their difference. So if a later pair came twice, the pair before it would have come twice even earlier.',
        'From then on the days are the same as from day 0. So day `day` leaves as much as the day whose number is the remainder of `day` by the length of the round.',
      ],
      use: 'When the cart is small and the day is far away. For large carts the round is too long, and doubling the day is better.',
      views: { days: { type: 'grid', look: 'map', label: 'left over each day, ten days in a row' } },
      *steps({ day, cart }) {
        const rests = roundOf(cart), size = rests.length, more = [...rests, 0, 1 % cart], lines = Math.floor((size + 1) / 10) + 1, zeros = range(1, size).filter((d) => rests[d] === 0)
        yield { at: 'begin', say: cart === 1 ? 'With carts for one sack nothing is ever left. So the row begins with 0 and 0.' : 'Day 0 leaves 0 and day 1 leaves 1. When do these two come again, one after the other?', vars: { a: 0, b: 1 % cart }, days: calendar(more, lines, 1, { now: [0, 1] }) }
        for (let d = 2; d < size;) {
          const to = Math.min(size - 1, d + 9 - (d % 10)), here = zeros.filter((z) => z >= d && z <= to)
          yield { at: 'walk', say: `${to > d ? `Days ${d} to ${to}` : `Day ${d}`}: always add the last two and take the remainder by ${cart}.${here.length ? ` ${here.length > 1 ? `Days ${here.slice(0, -1).join(', ')} and ${here.at(-1)} leave` : `Day ${here[0]} leaves`} 0, but no 1 follows, so it goes on.` : ''}`, vars: { a: more[to], b: more[to + 1] }, days: calendar(more, lines, to, { now: range(d, to + 1), bad: here }) }
          d = to + 1
        }
        yield { at: ['walk', 'back'], say: `Days ${size} and ${size + 1} leave 0 and ${1 % cart}, just like days 0 and 1. So a round has ${size} ${size === 1 ? 'day' : 'days'}.`, vars: { a: 0, b: 1 % cart }, days: calendar(more, lines, size + 1, { pair: [0, 1, size, size + 1] }) }
        const place = day % size
        yield { at: 'end', say: `${day < size ? `Day ${day} is in the first round` : `${day} divided by ${size} leaves ${place}, so day ${day} is like day ${place}`}. Return ${rests[place]}.`, vars: { day, size }, days: calendar(more, lines, size - 1, { good: [place] }) }
        return rests[place]
      },
      code: {
        python: `
def left_over(day, cart):
    rests = []                                   #@ begin
    a, b = 0, 1 % cart                           #@ begin
    while True:
        rests.append(a)                          #@ walk
        a, b = b, (a + b) % cart                 #@ walk
        if a == 0 and b == 1 % cart:             #@ back
            break
    size = len(rests)                            #@ end
    return rests[day % size]                     #@ end
`,
        js: `
function leftOver(day, cart) {
  const rests = [];                              //@ begin
  let a = 0, b = 1 % cart;                       //@ begin
  while (true) {
    rests.push(a);                               //@ walk
    [a, b] = [b, (a + b) % cart];                //@ walk
    if (a === 0 && b === 1 % cart) break;        //@ back
  }
  const size = rests.length;                     //@ end
  return rests[day % size];                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int leftOver(long day, int cart) {
    List<Integer> rests = new ArrayList<>();     //@ begin
    int a = 0, b = 1 % cart;                     //@ begin
    while (true) {
      rests.add(a);                              //@ walk
      int next = (a + b) % cart;                 //@ walk
      a = b;                                     //@ walk
      b = next;                                  //@ walk
      if (a == 0 && b == 1 % cart) break;        //@ back
    }
    int size = rests.size();                     //@ end
    return rests.get((int) (day % size));        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int leftOver(long long day, int cart) {
  vector<int> rests;                             //@ begin
  int a = 0, b = 1 % cart;                       //@ begin
  while (true) {
    rests.push_back(a);                          //@ walk
    int next = (a + b) % cart;                   //@ walk
    a = b;                                       //@ walk
    b = next;                                    //@ walk
    if (a == 0 && b == 1 % cart) break;          //@ back
  }
  long long size = rests.size();                 //@ end
  return rests[day % size];                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Begins again at the first 0', js: quick({ back: 'a === 0' }) },
    { name: 'Takes the cart for the round', js: quick({ answer: 'rests[day % cart]' }) },
    { name: 'Makes the round one day too long', js: quick({ answer: '[...rests, 0][day % (rests.length + 1)]' }) },
    { name: 'Begins with two ones', js: quick({ answer: 'rests[(day + 1) % rests.length]' }) },
    {
      name: 'Works out the sacks first',
      js: `
function leftOver(day, cart) {
  let a = 0, b = 1;
  for (let i = 0; i < Math.min(day, 2000); i++) [a, b] = [b, a + b];
  return a % cart;
}
`,
    },
  ],
  mistakes: [
    { title: 'A single 0 is not the beginning', text: 'With carts for 5, nothing is left on day 5. But the day before left 3, so day 6 leaves 3 and not 1. Only when 0 and 1 come one after the other does everything repeat.', wrong: 'Begins again at the first 0', shows: { day: 6, cart: 5 } },
    { title: 'The round is not as long as the cart', text: 'There are only as many different rests as a cart has sacks, but the same rest can come with another neighbour. For carts of 2 the round has 3 days, and for carts of 10 it has 60.', wrong: 'Takes the cart for the round', shows: { day: 3, cart: 2 } },
    { title: 'One day too many', text: 'When 0 and 1 are found again, the 0 already belongs to the next round. If it is counted as well, the first round is right and all others are shifted.', wrong: 'Makes the round one day too long', shows: { day: 7, cart: 4 } },
    { title: 'The row begins with 0', text: 'Some begin the row with 1, 1, 2. Here day 0 has no sack, so day 2 has one and day 3 has two. Check it with a small day.', wrong: 'Begins with two ones', shows: { day: 3, cart: 7 } },
    { title: 'The remainder at the end', text: 'From day 79 on the number of sacks is above 2^53, and from day 93 on it does not fit into a `long`. Take the remainder on every day, then no number is larger than two carts.' },
  ],
  questions: [
    { q: 'Why does it have to come back to 0 and 1, and not to some later pair?', a: 'Because the row can also be read backwards: the day before is the difference of two days that follow each other. If a pair comes again, the pair before it comes again too, and so on back to the beginning.' },
    { q: 'How long is a round?', a: 'That jumps up and down: 60 days for carts of 10, but only 10 days for carts of 11. It is never more than 6 times the size of the cart. This number is called the Pisano period, and there is a question of its own about it.' },
    { q: 'What if a cart takes a billion sacks?', a: 'Then a round may have billions of days. It is better to double the day: from what is left on days k and k + 1 you get days 2k and 2k + 1 with a few products. So a day with 15 digits takes 50 steps.' },
    { q: 'Does this also work for other rows?', a: 'For each row in which the next number follows from the last few by a fixed rule, the rests repeat at some time. But if one cannot calculate backwards, there may be some days at the beginning that never come again.' },
  ],
  related: ['when-do-fibonacci-remainders-repeat', 'fibonacci-number-with-a-huge-index', 'each-number-is-the-sum-of-the-three-before', 'clock-with-any-number-of-hours'],
}
