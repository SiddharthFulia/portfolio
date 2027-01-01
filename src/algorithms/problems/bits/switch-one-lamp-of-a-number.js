// How many places the drawing needs, and a number as its places in base two
const widthOf = (lit, steps) => Math.max(8, lit.toString(2).length, ...steps.map(([, room]) => room + 1))
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const roomsOf = (width) => Array.from({ length: width }, (_, c) => width - 1 - c)
const worth = (room) => 2 ** room
const isOn = (lit, room) => Math.floor(lit / worth(room)) % 2
// What a step makes of the number. A question leaves it as it is.
function after(lit, what, room) {
  const on = isOn(lit, room), want = what === 2 ? 1 - on : what === 3 ? on : what
  return lit + (want - on) * worth(room)
}
const sumOf = (lit, width) => {
  const parts = roomsOf(width).filter((room) => isOn(lit, room)).map(worth)
  if (!parts.length) return 'no light is on, so the number is 0'
  return parts.length === 1 ? `only one light is on, and it counts ${lit}` : parts.length > 6 ? `${parts.length} lights are on and make ${lit}` : `${parts.join(' + ')} = ${lit}`
}

export default {
  rank: 27001,
  title: 'Switch one lamp of a number',
  known: ['Bit mask'],
  also: ['set a bit', 'clear a bit', 'toggle a bit', 'test a bit', 'get the i-th bit', 'bit manipulation basics'],
  level: 'easy',
  parts: { bits: 'bit-basics' },
  tags: ['bit tricks'],
  topics: [],
  about: 'The lights of 32 hotel rooms are kept in one number. Switch a single one on or off, or ask about it, without touching the others.',

  task: [
    'At the desk of a hotel, the lights of the rooms 0 to 31 are kept as one number, `lit`. Light in room 0 counts 1, in room 1 it counts 2, in room 2 it counts 4, and so on, always twice as much. `lit` is the sum for all rooms in which light is on.',
    'Each entry `[what, room]` of `steps` is something that happens. 1 switches the light in this room on, 0 switches it off. 2 presses a button that turns on into off and off into on. 3 only asks whether the light is on. A light that is on stays on with 1, and one that is off stays off with 0.',
    'Return one number for each step. After 0, 1 and 2 this is the new number of the whole hotel. For a question it is 1 if the light is on, and 0 if not.',
  ],
  call: {
    name: 'switchLights',
    takes: {
      lit: { type: 'long', label: 'Lights at the start', min: 0, max: 4294967295, most: 255 },
      steps: { type: 'int[][]', label: 'Steps [what, room]', min: 0, max: 31, least: 1, upTo: 100000, most: 8, width: 2 },
    },
    gives: 'long[]',
    valid: ({ steps }) => (steps.some((s) => s.length !== 2 || s[0] > 3) ? 'A step is [what, room], and what is 0, 1, 2 or 3.' : undefined),
  },
  examples: [
    { in: { lit: 37, steps: [[1, 3], [0, 2], [2, 5], [0, 5], [3, 3], [1, 0]] }, out: [45, 41, 9, 9, 1, 9], why: 'At first light is on in the rooms 5, 2 and 0: 32 + 4 + 1. Room 3 adds 8, room 2 takes away 4, and the button in room 5 takes away 32. Then room 5 is switched off although it is dark, and room 0 is switched on although there is light. Neither changes anything.' },
    { in: { lit: 0, steps: [[2, 7], [2, 7], [3, 7]] }, out: [128, 0, 0], why: 'Pressing the button twice brings back what was there before.' },
    { in: { lit: 255, steps: [[3, 6], [0, 0], [3, 0]] }, out: [1, 254, 0], why: 'In all eight rooms from 0 to 7 there is light. The first question does not change that.' },
  ],
  limits: [
    { is: '1 to 100,000 steps', so: 'Even 32 small steps of work for each of them are only 3.2 million.' },
    { is: 'Rooms 0 to 31', so: 'Light in room 31 counts 2,147,483,648, one more than a 32-bit number with a sign can hold.' },
    { is: 'The number lies between 0 and 4,294,967,295', so: 'In Java and C++ it is a 64-bit value here. In JavaScript the signs `|`, `&`, `^` and `~` work with 32 bits and a sign, so look twice at room 31.' },
  ],
  hints: [
    'How do you get a number in which only room 5 has light? Begin with 1 and move its only one in base two.',
    'Lay this number below `lit`. Which of AND, OR and XOR puts a one at this place whatever stood there, and which one turns the place over?',
    'For switching off you need the opposite number: ones everywhere, only at this place a zero. For the question, move `lit` to the right until the room you want stands at the very end.',
  ],
  asks: {
    views: { hotel: { type: 'grid', label: 'the rooms, 1 means light' } },
    *steps({ lit, steps }) {
      const width = widthOf(lit, steps), rooms = roomsOf(width), col = (room) => width - 1 - room
      const draw = (say, x, tone = {}) => ({ say, hotel: { rows: [bitsOf(x, width)], top: rooms, tone } })
      yield draw('The top row shows the numbers of the rooms. Light is on in 5, 2 and 0: 32 + 4 + 1 = 37.', 37, { now: [[0, col(5)], [0, col(2)], [0, col(0)]] })
      yield draw('Step [1, 3] switches room 3 on. It counts 8, so the first answer is 45.', 45, { good: [[0, col(3)]] })
      yield draw('Step [0, 2] switches room 2 off: 45 − 4 = 41. Step [2, 5] presses the button in room 5, and 9 is left.', 9, { now: [[0, col(5)], [0, col(2)]] })
      yield draw('Step [0, 5] switches off a room that is dark already. Nothing changes, and the answer is 9 again.', 9, { bad: [[0, col(5)]] })
      yield draw('Step [3, 3] only asks. There is light in room 3, so the answer is 1 and not the number of the hotel.', 9, { good: [[0, col(3)]] })
      yield draw('Step [1, 0] changes nothing either. Return [45, 41, 9, 9, 1, 9].', 9, { bad: [[0, col(0)]] })
    },
  },
  hidden: [
    { name: 'One question, all dark', in: { lit: 0, steps: [[3, 0]] }, breaks: 'Answering with the number of the room or with a text. In a dark hotel the answer to a question is the number 0.' },
    { name: 'Switched on twice', in: { lit: 64, steps: [[1, 6], [1, 2], [1, 2]] }, breaks: 'Adding what the room counts without looking. The light in room 6 is on already, and adding 64 once more moves it to room 7.', catches: ['Adds and takes away without looking'] },
    { name: 'Switched off twice', in: { lit: 20, steps: [[0, 4], [0, 4], [0, 1]] }, breaks: 'Switching off with XOR. That is right the first time and switches the light on again the second time.', catches: ['Switches off with XOR', 'Adds and takes away without looking'] },
    { name: 'The first room', in: { lit: 6, steps: [[2, 0], [3, 0], [0, 0], [3, 1]] }, breaks: 'Counting the rooms from 1. Room 0 counts 1, which is a one that has not been moved at all.', catches: ['Counts the rooms from 1'] },
    { name: 'The button turns the light off', in: { lit: 12, steps: [[2, 3], [2, 2], [2, 3]] }, breaks: 'A button that only switches on. Here it finds light twice and has to put it out.', catches: ['The button only switches on'] },
    { name: 'A question about a high room', in: { lit: 80, steps: [[3, 6], [3, 5], [3, 4]] }, breaks: 'Comparing the AND with 1. In room 6 it gives 64, which means yes as well.', catches: ['Compares the AND with 1'] },
    { name: 'The last room', in: { lit: 512, steps: [[1, 31], [3, 31], [0, 9], [2, 31]] }, breaks: 'Keeping the number in 32 bits with a sign. Light in room 31 then makes it −2,147,483,648.', catches: ['Lets room 31 become a minus sign', 'Compares the AND with 1'] },
    { name: 'Light everywhere', in: { lit: 4294967295, steps: [[0, 30], [1, 30], [0, 31], [0, 0], [3, 31]] }, breaks: 'Switching off a room and losing the top half, or turning the number negative: with light everywhere all 32 places are ones.', catches: ['Lets room 31 become a minus sign'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Any one of the four formulas that is wrong only now and then. All rooms and all kinds of steps come thousands of times.', catches: ['Adds and takes away without looking', 'Switches off with XOR', 'Counts the rooms from 1', 'Compares the AND with 1', 'Lets room 31 become a minus sign', 'The button only switches on'] },
    { name: 'Largest size, only the last room', size: 100000, make: (r, n) => ({ lit: 4294967295, steps: r.list(n, (i) => [i % 2 ? 1 : 0, 31]) }), want: ({ steps }) => steps.map(([what]) => (what ? 4294967295 : 2147483647)), breaks: 'The sign once more: after every second step all 32 lights are on, and a signed 32-bit number calls that −1.', catches: ['Lets room 31 become a minus sign'] },
  ],
  random: (r, n) => {
    const top = n ? 31 : 7, lit = r.int(0, 2 ** (top + 1) - 1)
    return { lit, steps: r.list(n || r.int(1, 7), () => [r.int(0, 3), n || r.chance(0.5) ? r.int(0, top) : r.int(0, 2)]) }
  },
  worst: (n) => ({ lit: 2863311530, steps: Array.from({ length: n }, (_, i) => [2, i % 32]) }),

  approaches: [
    {
      id: 'list-of-lights',
      name: 'Keep the 32 lights in a list',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each step switches one entry and then adds up 32 places, whatever the number is. For 100,000 steps that is about 3.2 million additions. The room is for the answers.',
      idea: [
        'A list with one entry for each room is easy to change: entry 5 belongs to room 5. So take the number apart once. Divide it by 2 again and again, and the remainders are the lights of room 0, room 1, room 2 and so on.',
        'After each switch put the number together again. Begin at room 31 and go down: double what you have and add the next light.',
      ],
      right: 'Dividing by 2 moves every light one room down, and the remainder is the one that stood in room 0. So the list holds exactly the lights of the number. Doubling and adding does the same the other way round, so the sum gives room k its 2ᵏ. Switching touches one entry only, and no carry can reach another room.',
      use: 'When you need the single lights for other things too, or to check the short way.',
      views: { hotel: { type: 'grid', label: 'lights, one entry for each room' } },
      *steps({ lit, steps }) {
        const width = widthOf(lit, steps), rooms = roomsOf(width), log = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, hotel: { rows: [bitsOf(lit, width)], top: rooms, tone } })
        yield draw('unpack', `Halve ${lit} again and again. The remainders are the lights, and room 0 comes out first, on the right.`)
        for (const [what, room] of steps) {
          const c = width - 1 - room, was = isOn(lit, room)
          if (what === 3) {
            log.push(was)
            yield draw('ask', `Is light on in room ${room}? Its entry says ${was}, so the answer is ${was}.`, { [was ? 'good' : 'bad']: [[0, c]] }, { room })
            continue
          }
          lit = after(lit, what, room)
          log.push(lit)
          const now = isOn(lit, room)
          yield draw(['set', 'sum'], `${what === 2 ? `The button in room ${room} turns ${was} into ${now}` : was === now ? `Entry ${room} is ${now} already and stays` : `Entry ${room} becomes ${now}`}. Add up again: ${sumOf(lit, width)}.`, { now: [[0, c]] }, { room, total: lit })
        }
        yield draw('end', `All steps are done. ${log.length === 1 ? 'The list holds one answer' : `The list holds ${log.length} answers, one for each step`}.`)
        return log
      },
      code: {
        python: `
def switch_lights(lit, steps):
    lights = []
    for _ in range(32):
        lights.append(lit % 2)                 #@ unpack
        lit //= 2                              #@ unpack
    log = []
    for what, room in steps:
        if what == 3:
            log.append(lights[room])           #@ ask
            continue
        lights[room] = 1 - lights[room] if what == 2 else what  #@ set
        total = 0
        for k in range(31, -1, -1):
            total = total * 2 + lights[k]      #@ sum
        log.append(total)                      #@ sum
    return log                                 #@ end
`,
        js: `
function switchLights(lit, steps) {
  const lights = [], log = [];
  for (let k = 0; k < 32; k++) {
    lights.push(lit % 2);                               //@ unpack
    lit = Math.floor(lit / 2);                          //@ unpack
  }
  for (const [what, room] of steps) {
    if (what === 3) {
      log.push(lights[room]);                           //@ ask
      continue;
    }
    lights[room] = what === 2 ? 1 - lights[room] : what;  //@ set
    let total = 0;
    for (let k = 31; k >= 0; k--) total = total * 2 + lights[k];  //@ sum
    log.push(total);                                    //@ sum
  }
  return log;                                           //@ end
}
`,
        java: `
class Solution {
  static long[] switchLights(long lit, int[][] steps) {
    int[] lights = new int[32];
    for (int k = 0; k < 32; k++) {
      lights[k] = (int) (lit % 2);                        //@ unpack
      lit /= 2;                                           //@ unpack
    }
    long[] log = new long[steps.length];
    for (int i = 0; i < steps.length; i++) {
      int what = steps[i][0], room = steps[i][1];
      if (what == 3) {
        log[i] = lights[room];                            //@ ask
        continue;
      }
      lights[room] = what == 2 ? 1 - lights[room] : what;  //@ set
      long total = 0;
      for (int k = 31; k >= 0; k--) total = total * 2 + lights[k];  //@ sum
      log[i] = total;                                     //@ sum
    }
    return log;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> switchLights(long long lit, const vector<vector<int>>& steps) {
  vector<int> lights(32);
  for (int k = 0; k < 32; k++) {
    lights[k] = lit % 2;                                //@ unpack
    lit /= 2;                                           //@ unpack
  }
  vector<long long> log;
  for (const auto& step : steps) {
    int what = step[0], room = step[1];
    if (what == 3) {
      log.push_back(lights[room]);                      //@ ask
      continue;
    }
    lights[room] = what == 2 ? 1 - lights[room] : what;  //@ set
    long long total = 0;
    for (int k = 31; k >= 0; k--) total = total * 2 + lights[k];  //@ sum
    log.push_back(total);                               //@ sum
  }
  return log;                                           //@ end
}
`,
      },
    },
    {
      id: 'mask',
      name: 'Lay a mask with a single one over it',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each step is one move and one or two operations on whole numbers. The processor handles all 32 rooms at once, so this is about thirty times less work than adding up the list.',
      idea: [
        'Take a 1 and move it `room` places to the left. That is a number with light in this room only, and it is called a mask. It tells the processor which place is meant.',
        'OR with the mask puts a one there. AND with the opposite of the mask, all ones and a single zero, wipes the place. XOR turns it over.',
        'For a question go the other way: move the whole number to the right until the wanted room stands at the end, and look at the last place only.',
      ],
      right: 'Each of these operations looks at one place at a time and carries nothing. Where the mask has a zero, OR and XOR give back what was there, and so does AND where the opposite has a one. So all other rooms keep their light. At the chosen place, OR gives 1 and AND gives 0 whatever stood there, and XOR with 1 gives the other value.',
      use: 'Whenever a row of yes and no fits into one number. Almost every trick with bits is made of these four.',
      views: { hotel: { type: 'grid', label: 'the number, the mask and the result' } },
      *steps({ lit, steps }) {
        const width = widthOf(lit, steps), rooms = roomsOf(width), log = [], blank = Array(width).fill('')
        const all = worth(Math.max(width, 1)) - 1
        const draw = (at, say, [mask, result], sign, tone, vars, last = 'new') => ({ at, say, vars, hotel: { rows: [bitsOf(lit, width), mask === null ? blank : bitsOf(mask, width), result === null ? blank : bitsOf(result, width)], top: rooms, left: ['before', sign, last], tone } })
        yield draw('begin', `The number ${lit} stays one number. For each step a mask below it will say which room is meant.`, [null, null], 'mask', {}, { lit })
        for (const [what, room] of steps) {
          const c = width - 1 - room, was = isOn(lit, room), next = after(lit, what, room)
          if (what === 3) {
            log.push(was)
            const moved = Math.floor(lit / worth(room))
            yield draw(['look', 'ask'], `Room ${room}? Move the number ${room === 1 ? '1 place' : `${room} places`} to the right. Now the room stands at the end and says ${was}.`, [moved, was], `>> ${room}`, { now: [[0, c], [1, width - 1]], [was ? 'good' : 'bad']: [[2, width - 1]] }, { room, lit }, 'answer')
            continue
          }
          const mask = worth(room), said = what === 1
            ? `Room ${room} on: OR with ${mask}. ${was ? 'There is a one already, so it stays' : 'The one of the mask goes in'}, and the other places stay: ${next}.`
            : what === 0 ? `Room ${room} off: AND with all places but ${mask}. ${was ? 'Only this place is wiped' : 'There is nothing to wipe'}: ${next}.`
              : `The button in room ${room}: XOR with ${mask} turns this place from ${was} to ${1 - was}: ${next}.`
          yield draw(['look', ['off', 'on', 'turn'][what], 'write'], said, [what ? mask : all - mask, next], what ? `${what === 1 ? 'OR' : 'XOR'} ${mask}` : `not ${mask}`, { now: [[0, c], [1, c]], good: [[2, c]] }, { room, lit: next, mask })
          lit = next
          log.push(lit)
        }
        yield draw('end', 'No step is left. Nothing was ever taken apart or added up.', [null, null], 'mask', {}, { lit })
        return log
      },
      code: {
        python: `
def switch_lights(lit, steps):
    log = []                              #@ begin
    for what, room in steps:
        mask = 1 << room                  #@ look
        if what == 3:
            log.append(lit >> room & 1)   #@ ask
            continue
        if what == 1:
            lit |= mask                   #@ on
        elif what == 0:
            lit &= ~mask                  #@ off
        else:
            lit ^= mask                   #@ turn
        log.append(lit)                   #@ write
    return log                            #@ end
`,
        js: `
function switchLights(lit, steps) {
  const log = [];                         //@ begin
  for (const [what, room] of steps) {
    const mask = 1 << room;               //@ look
    if (what === 3) {
      log.push((lit >>> room) & 1);       //@ ask
      continue;
    }
    if (what === 1) lit |= mask;          //@ on
    else if (what === 0) lit &= ~mask;    //@ off
    else lit ^= mask;                     //@ turn
    log.push(lit >>> 0);                  //@ write
  }
  return log;                             //@ end
}
`,
        java: `
class Solution {
  static long[] switchLights(long lit, int[][] steps) {
    long[] log = new long[steps.length];    //@ begin
    for (int i = 0; i < steps.length; i++) {
      int what = steps[i][0], room = steps[i][1];
      long mask = 1L << room;               //@ look
      if (what == 3) {
        log[i] = (lit >> room) & 1;         //@ ask
        continue;
      }
      if (what == 1) lit |= mask;           //@ on
      else if (what == 0) lit &= ~mask;     //@ off
      else lit ^= mask;                     //@ turn
      log[i] = lit;                         //@ write
    }
    return log;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> switchLights(long long lit, const vector<vector<int>>& steps) {
  vector<long long> log;                  //@ begin
  for (const auto& step : steps) {
    int what = step[0], room = step[1];
    long long mask = 1LL << room;         //@ look
    if (what == 3) {
      log.push_back((lit >> room) & 1);   //@ ask
      continue;
    }
    if (what == 1) lit |= mask;           //@ on
    else if (what == 0) lit &= ~mask;     //@ off
    else lit ^= mask;                     //@ turn
    log.push_back(lit);                   //@ write
  }
  return log;                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds and takes away without looking',
      js: `
function switchLights(lit, steps) {
  return steps.map(([what, room]) => {
    const worth = 2 ** room, on = Math.floor(lit / worth) % 2;
    if (what === 3) return on;
    if (what === 1) lit += worth;
    else if (what === 0) lit -= worth;
    else lit += on ? -worth : worth;
    return lit;
  });
}
`,
    },
    {
      name: 'Switches off with XOR',
      js: `
function switchLights(lit, steps) {
  return steps.map(([what, room]) => {
    if (what === 3) return (lit >>> room) & 1;
    if (what === 1) lit |= 1 << room;
    else lit ^= 1 << room;
    lit >>>= 0;
    return lit;
  });
}
`,
    },
    {
      name: 'Compares the AND with 1',
      js: `
function switchLights(lit, steps) {
  return steps.map(([what, room]) => {
    const mask = 1 << room;
    if (what === 3) return (lit & mask) === 1 ? 1 : 0;
    if (what === 1) lit |= mask;
    else if (what === 0) lit &= ~mask;
    else lit ^= mask;
    lit >>>= 0;
    return lit;
  });
}
`,
    },
    {
      name: 'Counts the rooms from 1',
      js: `
function switchLights(lit, steps) {
  return steps.map(([what, room]) => {
    const mask = 1 << (room - 1);
    if (what === 3) return (lit & mask) !== 0 ? 1 : 0;
    if (what === 1) lit |= mask;
    else if (what === 0) lit &= ~mask;
    else lit ^= mask;
    lit >>>= 0;
    return lit;
  });
}
`,
    },
    {
      name: 'The button only switches on',
      js: `
function switchLights(lit, steps) {
  return steps.map(([what, room]) => {
    if (what === 3) return (lit >>> room) & 1;
    if (what === 0) lit &= ~(1 << room);
    else lit |= 1 << room;
    lit >>>= 0;
    return lit;
  });
}
`,
    },
    {
      name: 'Lets room 31 become a minus sign',
      js: `
function switchLights(lit, steps) {
  return steps.map(([what, room]) => {
    const mask = 1 << room;
    if (what === 3) return (lit & mask) !== 0 ? 1 : 0;
    if (what === 1) lit |= mask;
    else if (what === 0) lit &= ~mask;
    else lit ^= mask;
    return lit;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Plus and minus instead of OR and AND', text: 'Adding is right only if the light was off, and taking away only if it was on. Otherwise a carry runs into the neighbouring rooms. Either ask first, or take the operations that do not care what was there.', wrong: 'Adds and takes away without looking', shows: { lit: 16, steps: [[1, 4]] } },
    { title: 'Putting the light out with XOR', text: 'XOR turns over, it does not wipe. On a dark room it switches the light on. To wipe a place, lay a zero over it with AND.', wrong: 'Switches off with XOR', shows: { lit: 3, steps: [[0, 2]] } },
    { title: 'Expecting 1 from the AND', text: 'AND with the mask of room 3 gives 8 or 0, never 1. Compare it with 0, or move the number to the right first. And put brackets around the AND: in JavaScript, Java and C++ `===` and `==` are worked out before `&`.', wrong: 'Compares the AND with 1', shows: { lit: 8, steps: [[3, 3]] } },
    { title: 'Forgetting the sign at room 31', text: 'In 32 bits with a sign, the highest place means minus. In JavaScript `1 << 31` is −2147483648, and `>>> 0` at the end makes the number whole again. In Java and C++ write `1L` or `1LL` before you move it.', wrong: 'Lets room 31 become a minus sign', shows: { lit: 5, steps: [[1, 31]] } },
  ],
  questions: [
    { q: 'What is a bit mask?', a: 'A number that is used for its pattern of ones and not for its size. It says which places an operation should touch. With a single one it picks one place, with several ones a whole group at once.' },
    { q: 'Why does `~mask` look negative?', a: 'The opposite of a number has ones at all higher places too, and the highest one is read as a minus sign. For AND that does no harm, because only the places count. Python has no highest place and treats the row of ones as endless.' },
    { q: 'How do I switch several rooms at once?', a: 'Join their masks with OR, then use the result like a single mask. 1 and 4 and 32 make 37, and OR with 37 switches on the rooms 0, 2 and 5 in one step.' },
    { q: 'What changes for more than 32 rooms?', a: 'Up to 63 rooms fit into a 64-bit number in Java and C++. In JavaScript take `BigInt` or several numbers, and in Python nothing changes, because its whole numbers grow as far as needed.' },
  ],
  related: ['is-it-a-power-of-two', 'how-many-ones-in-base-two', 'lowest-one-of-a-number', 'flip-lamps-and-count-them'],
}
