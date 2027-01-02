const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const plural = (n) => (n === 1 ? '1 hour' : `${n} hours`)
const mod = (a, m) => ((a % m) + m) % m
// The dial as a ring, with the 1 on top
const dial = (hours, tone = {}, walked = []) => ({
  nodes: range(1, hours + 1), edges: hours > 2 ? range(0, hours).map((i) => [i, (i + 1) % hours]) : hours === 2 ? [[0, 1]] : [],
  pos: range(0, hours).map((i) => [Math.sin((2 * Math.PI * i) / hours), -Math.cos((2 * Math.PI * i) / hours)]), tone, paths: { now: hours > 1 ? walked : [] },
})
// The places in rows of one round each. With many rounds the middle is left out.
const rowsOf = (hours, place) => {
  const last = Math.floor(place / hours), all = range(Math.min(0, last), Math.max(0, last) + 1)
  return all.length > 4 ? [all[0], null, all.at(-1)] : all
}
const table = (hours, place, tones) => {
  const shown = rowsOf(hours, place)
  const at = (p) => [shown.indexOf(Math.floor(p / hours)), mod(p, hours)]
  const tone = Object.fromEntries(Object.entries(tones).map(([k, ps]) => [k, ps.map(at)]))
  return { rows: shown.map((r) => range(0, hours).map((c) => (r === null ? '…' : t(r * hours + c)))), top: range(1, hours + 1).map(String), tone }
}
const answerOf = ({ hours, start, steps }) => { const h = BigInt(hours); return Number((((BigInt(start) - 1n + BigInt(steps)) % h) + h) % h) + 1 }

export default {
  rank: 26002,
  title: 'Clock with any number of hours',
  known: ['modulo operation'],
  also: ['clock arithmetic', 'circular index', 'wrap around modulo', 'negative modulo with one based numbers'],
  level: 'easy',
  parts: { 'number-theory': 'modular-arithmetic' },
  tags: ['remainders', 'simulation', 'maths'],
  topics: [],
  about: 'Wind a clock forward or back by a huge number of hours. Its dial has any number of hours, and it begins with 1.',

  task: [
    'In a computer game every planet has a clock of its own. The dial shows the numbers from 1 to `hours`, and behind the last one comes the 1 again. There are planets with 5 hours and planets with a billion.',
    'The hand stands at the number `start`. A player winds it on by `steps` hours, and if `steps` is below 0, winds it back.',
    'Return the number at which the hand stands then.',
  ],
  call: {
    name: 'handAfter',
    takes: {
      hours: { type: 'int', label: 'Hours on the dial', min: 1, max: 1000000000, most: 10 },
      start: { type: 'int', label: 'The hand stands at', min: 1, max: 1000000000, most: 10 },
      steps: { type: 'long', label: 'Hours to wind', min: -1000000000000000, max: 1000000000000000, most: 60 },
    },
    gives: 'int',
    valid: ({ hours, start }) => (start <= hours ? undefined : `The dial ends with ${hours}, so the hand cannot stand at ${start}.`),
  },
  examples: [
    { in: { hours: 8, start: 3, steps: -13 }, out: 6, why: 'Two hours back stands the 1, and the third one leads to the 8. Eight more are a whole round, and two more end at 6.' },
    { in: { hours: 5, start: 2, steps: 8 }, out: 5, why: 'Five hours lead around once, back to the 2. The other three go on to 5. There is no 0 on the dial.' },
    { in: { hours: 7, start: 6, steps: -4 }, out: 2, why: 'The hand goes over 5, 4 and 3 to 2 and never passes the 1.' },
  ],
  limits: [
    { is: 'hours from 1 to 1,000,000,000', so: 'One round alone can take a billion steps.' },
    { is: 'steps from -1,000,000,000,000,000 to 1,000,000,000,000,000', so: 'In Java and C++ this needs 64 bits. In JavaScript a plain number still holds it exactly.' },
  ],
  hints: [
    'Where does the hand stand after exactly `hours` steps? And after ten times as many? Which part of a long way counts?',
    'A remainder by `hours` lies between 0 and `hours` - 1. The dial goes from 1 to `hours`. Which number should the 1 get, so that both fit together?',
    'Work out -3 % 8 in your language. Many say -3, but a hand cannot stand there. What do you have to add, and what happens with it when the remainder is 0 or larger?',
  ],
  asks: {
    views: { clock: { type: 'graph', label: 'the dial of this planet' } },
    *steps() {
      yield { say: 'This planet has 8 hours. The hand stands at 3.', vars: { hours: 8, start: 3 }, clock: dial(8, { now: [2] }) }
      yield { say: 'The player winds it 13 hours back. After two of them it stands at 1.', vars: { steps: '−13' }, clock: dial(8, { now: [0] }, [[2, 1], [1, 0]]) }
      yield { say: 'Before the 1 comes the 8, the last number. There is no 0 on the dial and nothing below.', clock: dial(8, { now: [7] }, [[0, 7]]) }
      yield { say: '3 − 13 is −10. No number of the dial is called that, so it cannot be the answer.', clock: dial(8, { bad: [2] }) }
      yield { say: 'After all 13 hours the hand stands at 6. Return 6.', clock: dial(8, { good: [5] }) }
    },
  },
  hidden: [
    { name: 'A single hour', in: { hours: 1, start: 1, steps: -7 }, breaks: 'Adding a round to every remainder when it goes back. Here the remainder is 0 already, and the answer would be 2.', catches: ['Adds a round whenever it goes back'] },
    { name: 'Nobody winds it', in: { hours: 9, start: 9, steps: 0 }, breaks: 'Taking `start + steps` by the number of hours. 9 % 9 is 0, and this dial has no 0.', catches: ['Counts the hours from 0'] },
    { name: 'One hour before the first', in: { hours: 6, start: 1, steps: -1 }, breaks: 'Returning the remainder as the language gives it. In most of them it is negative here, and the answer becomes 0.', catches: ['Leaves a negative remainder as it is', 'Counts the hours from 0'] },
    { name: 'Back, but not over the top', in: { hours: 10, start: 7, steps: -4 }, breaks: 'Adding a round because `steps` is negative. The hand stays on the same round, and the answer would be 13.', catches: ['Adds a round whenever it goes back'] },
    { name: 'Exactly three rounds back', in: { hours: 4, start: 1, steps: -12 }, breaks: 'Correcting by a single round. The hand has passed the top three times.', catches: ['Corrects by one round only', 'Adds a round whenever it goes back'] },
    { name: 'From the last number on', in: { hours: 7, start: 7, steps: 22 }, breaks: 'Taking away `hours` once when the sum gets too large. 29 is four rounds and a 1.', catches: ['Corrects by one round only'] },
    { name: 'The largest dial', in: { hours: 1000000000, start: 1000000000, steps: 3 }, breaks: 'Forgetting that behind the last number comes the 1. No dial has a number above a billion.' },
    { name: 'Fifty billion hours ahead', size: 50000000000, make: (r, n) => ({ hours: 10, start: 4, steps: n }), want: answerOf, breaks: 'Keeping the steps in 32 bits. Fifty billion becomes a negative number there, and the hand turns back.', catches: ['hour-by-hour', 'Keeps the steps in 32 bits', 'Corrects by one round only'] },
    { name: 'As far back as it goes', size: 1000000000000000, make: (r, n) => ({ hours: 999999937, start: 5, steps: -n }), want: answerOf, breaks: 'Going back hour by hour. A quadrillion steps take days, and the remainder is negative too.', catches: ['hour-by-hour', 'Leaves a negative remainder as it is', 'Keeps the steps in 32 bits'] },
    { name: 'As far ahead as it goes', size: 1000000000000000, make: (r, n) => ({ hours: 999999999, start: 999999999, steps: n }), want: answerOf, breaks: 'Walking ahead hour by hour, and cutting the number of steps to 32 bits.', catches: ['hour-by-hour', 'Keeps the steps in 32 bits'] },
    { name: 'Far away, by chance', size: 1000000000000000, make: 'random', want: answerOf, breaks: 'Whatever is only right for a few rounds, such as adding or taking away one of them.', catches: ['hour-by-hour', 'Corrects by one round only', 'Keeps the steps in 32 bits'] },
  ],
  random: (r, n) => {
    const hours = n ? r.int(2, 1000000000) : r.int(1, 9), start = r.int(1, hours)
    return { hours, start, steps: n ? (r.chance(0.5) ? 1 : -1) * r.int(Math.ceil(n / 2), n) : r.int(-30, 30) }
  },
  worst: (n) => ({ hours: 12, start: 5, steps: -n }),

  approaches: [
    {
      id: 'hour-by-hour',
      name: 'Wind it hour by hour',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the number of hours to wind, and each takes one step. A quadrillion of them would keep a fast computer busy for more than a week.',
      idea: [
        'Move the hand as a person would. Going on, the next number is one larger, and behind the last comes the 1. Going back, it is one smaller, and before the 1 comes the last.',
        'Do that as often as `steps` says. The sign only tells the direction.',
      ],
      right: 'Each number of the dial has one neighbour in each direction, and the two special cases are exactly the places where the ring closes. So after each round of the loop the hand stands where the real one would stand.',
      use: 'For short ways, and to check a formula on small dials.',
      views: { clock: { type: 'graph', label: 'the hand on the dial' } },
      *steps({ hours, start, steps }) {
        const back = steps < 0
        let hand = start, left = Math.abs(steps)
        yield { at: 'begin', say: `The hand stands at ${start}. ${left ? `It has to go ${plural(left)} ${back ? 'back' : 'on'}.` : 'Nobody winds it.'}`, vars: { hand }, clock: dial(hours, { now: [hand - 1] }) }
        while (left > 0) {
          const edge = back ? 1 : hours, from = hand
          if (hand === edge) {
            hand = back ? hours : 1
            left--
            yield { at: back ? 'back' : 'on', say: `${back ? `Before the 1 comes the ${hours}` : `Behind the ${hours} comes the 1`}, so here the ring closes. ${left ? `${plural(left)} ${left === 1 ? 'is' : 'are'} left.` : 'That was the last hour.'}`, vars: { hand }, clock: dial(hours, { pair: [from - 1], now: [hand - 1] }, [[from - 1, hand - 1]]) }
          } else {
            const far = Math.min(left, Math.abs(edge - hand)), way = back ? -1 : 1
            hand += way * far
            left -= far
            yield { at: back ? 'back' : 'on', say: `${plural(far)} ${back ? 'back' : 'on'}, one by one, from ${from} to ${hand}. ${left ? `${plural(left)} ${left === 1 ? 'is' : 'are'} left.` : 'Now none is left.'}`, vars: { hand }, clock: dial(hours, { pair: [from - 1], now: [hand - 1] }, range(0, far).map((i) => [from - 1 + way * i, from - 1 + way * (i + 1)])) }
          }
        }
        yield { at: 'end', say: `The way is done, and the hand stands at ${hand}.`, vars: { hand }, clock: dial(hours, { good: [hand - 1] }) }
        return hand
      },
      code: {
        python: `
def hand_after(hours, start, steps):
    hand = start                                   #@ begin
    for _ in range(abs(steps)):
        if steps > 0:
            hand = 1 if hand == hours else hand + 1     #@ on
        else:
            hand = hours if hand == 1 else hand - 1     #@ back
    return hand                                    #@ end
`,
        js: `
function handAfter(hours, start, steps) {
  let hand = start;                                //@ begin
  for (let i = Math.abs(steps); i > 0; i--) {
    if (steps > 0) {
      hand = hand === hours ? 1 : hand + 1;        //@ on
    } else {
      hand = hand === 1 ? hours : hand - 1;        //@ back
    }
  }
  return hand;                                     //@ end
}
`,
        java: `
class Solution {
  static int handAfter(int hours, int start, long steps) {
    int hand = start;                              //@ begin
    for (long i = Math.abs(steps); i > 0; i--) {
      if (steps > 0) {
        hand = hand == hours ? 1 : hand + 1;       //@ on
      } else {
        hand = hand == 1 ? hours : hand - 1;       //@ back
      }
    }
    return hand;                                   //@ end
  }
}
`,
        cpp: `
int handAfter(int hours, int start, long long steps) {
  int hand = start;                                //@ begin
  for (long long i = steps < 0 ? -steps : steps; i > 0; i--) {
    if (steps > 0) {
      hand = hand == hours ? 1 : hand + 1;         //@ on
    } else {
      hand = hand == 1 ? hours : hand - 1;         //@ back
    }
  }
  return hand;                                     //@ end
}
`,
      },
    },
    {
      id: 'only-the-remainder',
      name: 'Count places from 0 and take the remainder',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two additions and a remainder, for 13 hours as well as for a quadrillion. In the languages with negative remainders one more addition and one more remainder.',
      idea: [
        'A whole round leads back to where it began, so it can be left out. What is left of the way after all whole rounds is the remainder by `hours`.',
        'A remainder begins with 0 and the dial with 1. So do not count with the numbers of the dial, but with places: the 1 is at place 0, the 2 at place 1. Wind the place, take the remainder, and add the 1 again at the end.',
        'Below place 0 the same holds, only the language may not play along: in Java, C++ and JavaScript −11 % 8 is −3. One round more makes it 5.',
      ],
      right: 'Write all places in rows of `hours`, also those below 0. Places in one column differ by whole rounds, so the hand points at the same number there. The remainder from 0 to `hours` - 1 is the column. The one that some languages give for a place below 0 is too small by exactly one round or is 0. Adding a round and taking the remainder again mends the first and leaves the 0 alone.',
      use: 'Always when something goes round: seats in a circle, a list that begins again, the letters of a cipher.',
      views: { places: { type: 'grid', look: 'table', label: 'the dial, and the places round by round' } },
      *steps({ hours, start, steps }) {
        const first = start - 1, place = first + steps, rest = mod(place, hours), here = (tone) => ({ places: table(hours, place, tone) }), row = Math.floor(place / hours)
        yield { at: 'first', say: `Call the 1 place 0, the 2 place 1 and so on. The hand stands at the number ${start}, and that is place ${first}.`, vars: { hours, place: first }, ...here({ now: [first] }) }
        yield { at: 'wind', say: steps ? `${Math.abs(steps)} ${steps < 0 ? 'back' : 'on'} from place ${first} is place ${t(place)}. ${row < 0 ? 'The table goes on upwards, with the places below 0.' : row ? 'The table goes on downwards, round after round.' : 'That is still in the first round.'}` : 'Nobody winds it, so the place stays.', vars: { hours, place }, ...here({ pair: steps ? [first] : [], now: [place] }) }
        yield { at: 'rest', say: `A row is a whole round. All places of a column show the same number of the dial, so the row does not matter, only the column.`, vars: { hours, place, rest }, ...here({ pair: rowsOf(hours, place).filter((r) => r !== null && r !== row).map((r) => r * hours + rest), now: [place] }) }
        yield { at: 'rest', say: `${rest ? `Place ${t(place)} has ${rest} ${rest === 1 ? 'place' : 'places'} of its row before it` : `Place ${t(place)} begins its row`}, so the remainder is ${rest}.${place < 0 && rest ? ` If your language says ${t(place % hours)}, add one round of ${hours}.` : ''}`, vars: { hours, place, rest }, ...here({ now: [place], pair: range(row * hours, place) }) }
        yield { at: 'end', say: `Column ${rest}, counted from 0, belongs to the number ${rest} + 1. The hand stands at ${rest + 1}.`, vars: { hours, place, rest }, ...here({ good: [place] }) }
        return rest + 1
      },
      code: {
        python: `
def hand_after(hours, start, steps):
    place = start - 1                              #@ first
    place += steps                                 #@ wind
    rest = place % hours                           #@ rest
    return rest + 1                                #@ end
`,
        js: `
function handAfter(hours, start, steps) {
  let place = start - 1;                           //@ first
  place += steps;                                  //@ wind
  const rest = (place % hours + hours) % hours;    //@ rest
  return rest + 1;                                 //@ end
}
`,
        java: `
class Solution {
  static int handAfter(int hours, int start, long steps) {
    long place = start - 1;                        //@ first
    place += steps;                                //@ wind
    long rest = (place % hours + hours) % hours;   //@ rest
    return (int) rest + 1;                         //@ end
  }
}
`,
        cpp: `
int handAfter(int hours, int start, long long steps) {
  long long place = start - 1;                     //@ first
  place += steps;                                  //@ wind
  long long rest = (place % hours + hours) % hours;   //@ rest
  return rest + 1;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves a negative remainder as it is',
      js: `
function handAfter(hours, start, steps) {
  return (start - 1 + steps) % hours + 1;
}
`,
    },
    {
      name: 'Counts the hours from 0',
      js: `
function handAfter(hours, start, steps) {
  return ((start + steps) % hours + hours) % hours;
}
`,
    },
    {
      name: 'Corrects by one round only',
      js: `
function handAfter(hours, start, steps) {
  let hand = start + steps;
  if (hand > hours) hand -= hours;
  if (hand < 1) hand += hours;
  return hand;
}
`,
    },
    {
      name: 'Adds a round whenever it goes back',
      js: `
function handAfter(hours, start, steps) {
  let rest = (start - 1 + steps) % hours;
  if (steps < 0) rest += hours;
  return rest + 1;
}
`,
    },
    {
      name: 'Keeps the steps in 32 bits',
      js: `
function handAfter(hours, start, steps) {
  const place = start - 1 + (steps | 0);
  return (place % hours + hours) % hours + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting % below 0', text: 'In Java, C++ and JavaScript a remainder has the sign of the number in front: −11 % 8 is −3, not 5. Python gives 5. So the same line is right in one language and wrong in the next.', wrong: 'Leaves a negative remainder as it is', shows: { hours: 6, start: 2, steps: -9 } },
    { title: 'Taking the remainder of the number on the dial', text: 'Then the last hour becomes 0, because `hours % hours` is 0. Take away 1 before the remainder and add it afterwards. That is safer than an extra question for 0.', wrong: 'Counts the hours from 0', shows: { hours: 7, start: 5, steps: 9 } },
    { title: 'Adding a round without looking', text: 'A round is missing only when the remainder is below 0, not whenever the hand goes back. Ask for the remainder, or add the round and take the remainder once more.', wrong: 'Adds a round whenever it goes back', shows: { hours: 9, start: 8, steps: -2 } },
    { title: 'Mending a single round', text: 'One `if` that adds or takes away `hours` is enough for a step that is shorter than a round. With more rounds the hand still stands beside the dial.', wrong: 'Corrects by one round only', shows: { hours: 3, start: 2, steps: 11 } },
  ],
  questions: [
    { q: 'Why does −11 % 8 give −3 in Java, C++ and JavaScript?', a: 'These languages round the quotient towards 0. −11 / 8 becomes −1, and −11 is −1 times 8 and −3 more. Python rounds down to −2, and then 5 more are missing. Both fit their own division, but only the second one says at which column of the table you are.' },
    { q: 'Can I write this without a second remainder?', a: 'Yes. Take the remainder once, and if it is below 0, add `hours`. That is one comparison in place of one remainder. Java also has `Math.floorMod(place, hours)`, which never gives a negative number.' },
    { q: 'What changes when the dial begins with 0, like a 24-hour clock?', a: 'It gets shorter. Number and place are the same then, so neither the 1 that is taken away nor the 1 that is added is needed: `((start + steps) % hours + hours) % hours`.' },
  ],
  related: ['which-day-of-the-week', 'remainder-of-sums-and-products', 'number-from-its-remainders', 'queue-in-a-ring'],
}
