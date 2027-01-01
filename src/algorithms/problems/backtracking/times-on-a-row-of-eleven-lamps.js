const HOURS = [16, 8, 4, 2, 1], MINUTES = [32, 16, 8, 4, 2, 1], WORTH = [...HOURS, ...MINUTES]
const two = (x) => `${x}`.padStart(2, '0')
const ones = (x) => (x ? (x & 1) + ones(x >> 1) : 0)
const at = (i) => (i < 5 ? [0, i] : [1, i - 5])
const sumOf = (list) => (list.length > 1 ? `${list.join(' + ')} = ${list.reduce((a, b) => a + b, 0)}` : `${list[0] ?? 0}`)
const lampsOn = (hour, minute) => WORTH.flatMap((w, i) => ((i < 5 ? hour : minute) & w ? [i] : []))
const LAMPS = { type: 'grid', label: 'the eleven lamps and what each is worth' }
const TIMES = { type: 'set', label: 'times written down' }
const lamps = (tone) => ({ rows: [HOURS, MINUTES], left: ['hour', 'min'], tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map(at)])) })
const count = (n) => (n === 1 ? '1 lamp' : `${n} lamps`)
const MANY = 9 // of the times found, so many are shown one by one

export default {
  rank: 18003,
  title: 'Times on a row of eleven lamps',
  known: ['binary clock'],
  also: ['binary watch', 'times with k lit LEDs', 'clock in base two'],
  level: 'easy',
  sections: ['bits'],
  parts: { backtracking: 'subsets', bits: 'counting-bits' },
  tags: ['backtracking', 'counting', 'bitmask'],
  topics: [],
  about: 'Five lamps show the hour in base two, six show the minute. Which times of the day light exactly so many lamps?',

  task: [
    'The clock at a small station has no hands, only eleven lamps in a row. The first five show the hour from 0 to 23 and are worth 16, 8, 4, 2 and 1. The other six show the minute from 0 to 59 and are worth 32, 16, 8, 4, 2 and 1. What the lit lamps of a part are worth is added up.',
    'You see from far away that exactly `lit` lamps are on, but not which ones. Return all times it can be, from the earliest to the latest. Write each as `HH:MM` with two digits for both parts, such as `07:05`.',
  ],
  call: {
    name: 'possibleTimes',
    takes: { lit: { type: 'int', label: 'Number of lit lamps', min: 0, max: 11, most: 11 } },
    gives: 'string[]',
  },
  examples: [
    { in: { lit: 9 }, out: ['15:31', '15:47', '15:55', '15:59', '23:31', '23:47', '23:55', '23:59'], why: 'Two lamps are dark. The hour needs four lit ones, and only 15 and 23 have that many. The minute needs the other five.' },
    { in: { lit: 0 }, out: ['00:00'], why: 'All lamps are dark at midnight, and at no other time.' },
    { in: { lit: 10 }, out: [], why: 'One dark lamp is not enough. The hour or the minute is too large then, whichever lamp it is.' },
  ],
  limits: [
    { is: '0 to 11 lit lamps', so: 'A day has 1,440 minutes, and eleven lamps have 2,048 patterns. Both are few enough to look at every one.' },
  ],
  hints: [
    'How many times are there in a whole day? Could you look at each of them?',
    'For one time, count the lamps of the hour and those of the minute. A number in base two has a 1 for each lit lamp.',
    'Or go along the row of lamps and decide for each: dark or lit. When do you know that a try cannot work out any more?',
  ],
  asks: {
    views: { clock: LAMPS },
    *steps({ lit }) {
      const draw = (say, tone = {}) => ({ say, clock: lamps(tone) })
      yield draw('Eleven lamps. The upper five show the hour, the lower six the minute. All dark is 00:00.')
      yield draw('4, 2 and 1 are lit above: 7 hours. 4 and 1 are lit below: 5 minutes. That is 07:05 with 5 lamps.', { now: lampsOn(7, 5) })
      yield draw('16 and 8 together make 24. The day ends at 23:59, so these two are never lit at the same time.', { bad: lampsOn(24, 0) })
      yield draw('32, 16, 8 and 4 together make 60. No hour has a minute 60.', { bad: lampsOn(0, 60) })
      yield draw(`${lit} lamps are lit now. 15:31 is one of the times with ${lit}.`, { good: lampsOn(15, 31) })
      yield draw('Another one is 23:59. Return all of them, the earliest first. There are 8.', { good: lampsOn(23, 59) })
    },
  },
  hidden: [
    { name: 'One lamp', in: { lit: 1 }, breaks: 'Times such as 1:0. In all eleven answers here the hour or the minute is below 10 and needs a zero in front.', catches: ['Writes small numbers without a zero'] },
    { name: 'Two lamps', in: { lit: 2 }, breaks: 'An hour made of 16 and 8. That is 24:00, which the next day calls 00:00.', catches: ['Takes every pattern for a time'] },
    { name: 'Three lamps', in: { lit: 3 }, breaks: 'Writing the times in the order in which the lamps were chosen. 00:13 has to come before 00:19.', catches: ['Leaves the times in the order of the lamps'] },
    { name: 'Four lamps', in: { lit: 4 }, breaks: 'A minute made of 32, 16, 8 and 4. That is 60, and a clock shows 59 at most.', catches: ['Checks the hour and not the minute'] },
    { name: 'Six lamps', in: { lit: 6 }, breaks: 'A clock that ends at noon. Times such as 13:07 belong to the day as well.', catches: ['Stops at noon'] },
    { name: 'Eight lamps', in: { lit: 8 }, breaks: 'Only three lamps are dark here, and then most patterns are no time: 27 hours, or 61 minutes.', catches: ['Takes every pattern for a time', 'Checks the hour and not the minute'] },
    { name: 'All lamps', in: { lit: 11 }, breaks: 'Believing the lamps. They would say 31:63, and the right answer is an empty list.', catches: ['Takes every pattern for a time'] },
  ],
  random: (r) => ({ lit: r.int(0, 11) }),
  worst: () => ({ lit: 5 }),

  approaches: [
    {
      id: 'every-minute-of-the-day',
      name: 'Look at every minute of the day',
      time: 'O(1)', space: 'O(1)',
      cost: 'Always 1,440 times with one count each, whatever the number of lamps. That is not even a thousandth of a second in most languages.',
      idea: [
        'Turn the question round. Do not ask which times have so many lamps. Ask each time how many lamps it has.',
        'Two loops run through the hours and minutes of a day. In base two a number has a 1 for every lit lamp, so counting the ones of both numbers gives the lamps of this time.',
      ],
      right: 'The loops meet every time of the day once and nothing else, so an hour 24 or a minute 60 never comes up. Each time is kept exactly when its count fits. They come in the order of the day, which is the order asked for.',
      use: 'Whenever everything there is fits into a short loop. Look first how much there is to try, before you think of something cleverer.',
      views: { clock: LAMPS, times: TIMES },
      *steps({ lit }) {
        const times = []
        let last = null, more = 0, zeros = 0
        for (let hour = 0; hour < 24; hour++) for (let minute = 0; minute < 60; minute++) {
          const has = ones(hour) + ones(minute), hit = has === lit, clock = lampsOn(hour, minute), now = `${two(hour)}:${two(minute)}`
          if (hit) times.push(now)
          const at = ['walk', 'count', ...(hit ? ['found'] : [])], vars = { hour, minute }
          if (!hour && minute < 2) {
            yield { at, say: `${now}: ${count(has)} ${has === 1 ? 'is' : 'are'} lit. ${hit ? `That is the number asked for, so write it down.` : `${lit} ${lit === 1 ? 'is' : 'are'} asked for, so go on.`}`, vars, clock: lamps({ [hit ? 'good' : 'now']: clock }), times: { cells: times } }
            last = now
            continue
          }
          if (!hit) { zeros++; continue }
          if (times.length > MANY) { more++; continue }
          yield { at, say: `${zeros ? `${zeros} ${zeros === 1 ? 'minute' : 'minutes'} without a hit. Then` : 'The next minute again:'} ${now}: ${ones(hour)} above and ${ones(minute)} below make ${lit}. Write it down.`, vars, clock: lamps({ good: clock }), times: { cells: [...times], tone: { good: [now] } } }
          last = now; zeros = 0
        }
        if (more) yield { at: ['walk', 'count', 'found'], say: `It goes on in the same way. After ${last} come ${more} more with ${count(lit)}, the last one is ${times.at(-1)}.`, vars: {}, clock: lamps({ good: lampsOn(...times.at(-1).split(':').map(Number)) }), times: { cells: [...times.slice(0, MANY), '…', times.at(-1)] } }
        yield { at: 'end', say: `The day is over. ${times.length === 1 ? '1 time has' : `${times.length || 'No'} times have`} ${count(lit)}.`, vars: {}, clock: lamps({}), times: { cells: times.length > MANY ? [...times.slice(0, MANY), '…', times.at(-1)] : times } }
        return times
      },
      code: {
        python: `
def possible_times(lit):
    times = []
    for hour in range(24):                                     #@ walk
        for minute in range(60):                               #@ walk
            lamps = bin(hour).count("1") + bin(minute).count("1")   #@ count
            if lamps == lit:                                   #@ count
                times.append(f"{hour:02d}:{minute:02d}")       #@ found
    return times                                               #@ end
`,
        js: `
function possibleTimes(lit) {
  const two = (x) => String(x).padStart(2, '0');
  const ones = (x) => x.toString(2).replaceAll('0', '').length;
  const times = [];
  for (let hour = 0; hour < 24; hour++) {                      //@ walk
    for (let minute = 0; minute < 60; minute++) {              //@ walk
      const lamps = ones(hour) + ones(minute);                 //@ count
      if (lamps === lit) {                                     //@ count
        times.push(two(hour) + ':' + two(minute));             //@ found
      }
    }
  }
  return times;                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] possibleTimes(int lit) {
    List<String> times = new ArrayList<>();
    for (int hour = 0; hour < 24; hour++) {                    //@ walk
      for (int minute = 0; minute < 60; minute++) {            //@ walk
        int lamps = Integer.bitCount(hour) + Integer.bitCount(minute);   //@ count
        if (lamps == lit) {                                    //@ count
          times.add(String.format("%02d:%02d", hour, minute)); //@ found
        }
      }
    }
    return times.toArray(new String[0]);                       //@ end
  }
}
`,
        cpp: `
#include <bitset>
#include <string>
#include <vector>
using namespace std;

string two(int x) { return (x < 10 ? "0" : "") + to_string(x); }

vector<string> possibleTimes(int lit) {
  vector<string> times;
  for (int hour = 0; hour < 24; hour++) {                      //@ walk
    for (int minute = 0; minute < 60; minute++) {              //@ walk
      int lamps = bitset<6>(hour).count() + bitset<6>(minute).count();   //@ count
      if (lamps == lit) {                                      //@ count
        times.push_back(two(hour) + ":" + two(minute));        //@ found
      }
    }
  }
  return times;                                                //@ end
}
`,
      },
    },
    {
      id: 'lamp-by-lamp',
      name: 'Decide lamp by lamp',
      time: 'O(C(11, k))', space: 'O(1)',
      cost: 'There are at most 462 ways to choose k of 11 lamps, and the ones that lead to hour 24 or minute 60 are left early. At most eleven calls are open at once.',
      idea: [
        'Go along the row from the lamp worth 16 to the last one. Each lamp is dark or lit, and after that decision the same question waits for the shorter rest of the row.',
        'Most of the work lies in knowing when to stop. An hour above 23 or a minute above 59 never gets smaller again. And when more lamps still have to be lit than are left, the try is lost as well.',
      ],
      right: 'Every pattern of lamps is one row of decisions, so each is met once, unless it is cut off. A cut only happens when no rest of the row could make a time with the right count. Lamps worth more are decided first, and dark is tried before lit. So of two times the smaller one is always written first.',
      use: 'When there are far too many patterns to look at each one. A clock with eleven lamps does not need it, but it is a good place to learn it.',
      views: { clock: LAMPS, times: TIMES },
      *steps({ lit }) {
        const times = [], events = [], told = new Set()
        // The search itself. What is cut for the same reason several times in a row becomes one step.
        const go = (lamp, left, hour, minute) => {
          if (left > 11 - lamp) return
          if (hour > 23 || minute > 59) {
            const why = hour > 23 ? 'hour' : 'minute', before = events.at(-1), decided = lamp
            if (before?.why === why) Object.assign(before, { hour, minute, left, decided, times: before.times + 1 })
            else events.push({ why, hour, minute, left, decided, times: 1 })
            return
          }
          if (lamp === 11) { events.push({ hour, minute, left, decided: 11, time: `${two(hour)}:${two(minute)}` }); return }
          go(lamp + 1, left, hour, minute)
          if (left > 0) go(lamp + 1, left - 1, hour + (lamp < 5 ? WORTH[lamp] : 0), minute + (lamp < 5 ? 0 : WORTH[lamp]))
        }
        go(0, lit, 0, 0)
        yield { at: [], say: `All eleven lamps are open, and ${lit} ${lit === 1 ? 'has' : 'have'} to be lit. For each lamp try dark first, then lit.`, vars: { left: lit }, clock: lamps({}), times: { cells: [] } }
        const all = events.filter((e) => e.time), gone = all.length - MANY
        for (const e of events) {
          const on = lampsOn(e.hour, e.minute), off = range11().filter((i) => i < e.decided && !on.includes(i)), vars = { hour: e.hour, minute: e.minute, left: e.left }
          if (e.time) {
            times.push(e.time)
            if (times.length > MANY) continue
            yield { at: ['dark', ...(on.length ? ['light'] : []), 'found'], say: `${times.length > 1 ? 'Next one:' : 'All lamps are decided:'} ${on.length ? `hour ${sumOf(on.filter((i) => i < 5).map((i) => WORTH[i]))}, minute ${sumOf(on.filter((i) => i > 4).map((i) => WORTH[i]))}` : 'none is lit'}. Write down ${e.time}.`, vars, clock: lamps({ good: on, gone: off }), times: { cells: [...times], tone: { good: [e.time] } } }
          } else if (times.length <= MANY) {
            const part = on.filter((i) => (e.why === 'hour' ? i < 5 : i > 4)), again = e.times > 1 ? ` ${e.times} tries in a row end like this.` : ''
            const first = !told.has(e.why)
            told.add(e.why)
            yield { at: ['light', 'cut'], say: first ? `The ${e.why} is ${sumOf(part.map((i) => WORTH[i]))} already, and it ends at ${e.why === 'hour' ? 23 : 59}. Whatever the other lamps do, this is no time. Go back.${again}` : `The ${e.why} lamps reach ${part.reduce((sum, i) => sum + WORTH[i], 0)} again. Go back.${again}`, vars, clock: lamps({ bad: part, now: on.filter((i) => !part.includes(i)), gone: off }), times: { cells: [...times] } }
          }
        }
        if (gone > 0) yield { at: ['dark', 'light', 'found'], say: `The search goes on like this and finds ${gone} more. The last one is ${times.at(-1)}.`, vars: {}, clock: lamps({ good: lampsOn(...times.at(-1).split(':').map(Number)) }), times: { cells: [...times.slice(0, MANY), '…', times.at(-1)] } }
        yield { at: 'end', say: `Both choices are done for the first lamp too. ${times.length === 1 ? '1 time' : `${times.length || 'No'} times`} found.`, vars: {}, clock: lamps({}), times: { cells: times.length > MANY ? [...times.slice(0, MANY), '…', times.at(-1)] : times } }
        return times
      },
      code: {
        python: `
WORTH = [16, 8, 4, 2, 1, 32, 16, 8, 4, 2, 1]


def possible_times(lit):
    times = []

    def go(lamp, left, hour, minute):
        if hour > 23 or minute > 59 or left > 11 - lamp:      #@ cut
            return                                            #@ cut
        if lamp == 11:
            times.append(f"{hour:02d}:{minute:02d}")          #@ found
            return
        go(lamp + 1, left, hour, minute)                      #@ dark
        if left > 0:
            more = (WORTH[lamp], 0) if lamp < 5 else (0, WORTH[lamp])          #@ light
            go(lamp + 1, left - 1, hour + more[0], minute + more[1])           #@ light

    go(0, lit, 0, 0)
    return times                                              #@ end
`,
        js: `
const WORTH = [16, 8, 4, 2, 1, 32, 16, 8, 4, 2, 1];

function possibleTimes(lit) {
  const two = (x) => String(x).padStart(2, '0');
  const times = [];

  function go(lamp, left, hour, minute) {
    if (hour > 23 || minute > 59 || left > 11 - lamp) return;   //@ cut
    if (lamp === 11) {
      times.push(two(hour) + ':' + two(minute));                //@ found
      return;
    }
    go(lamp + 1, left, hour, minute);                           //@ dark
    if (left === 0) return;
    if (lamp < 5) go(lamp + 1, left - 1, hour + WORTH[lamp], minute);   //@ light
    else go(lamp + 1, left - 1, hour, minute + WORTH[lamp]);    //@ light
  }

  go(0, lit, 0, 0);
  return times;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[] WORTH = {16, 8, 4, 2, 1, 32, 16, 8, 4, 2, 1};

  static String[] possibleTimes(int lit) {
    List<String> times = new ArrayList<>();
    go(0, lit, 0, 0, times);
    return times.toArray(new String[0]);                        //@ end
  }

  static void go(int lamp, int left, int hour, int minute, List<String> times) {
    if (hour > 23 || minute > 59 || left > 11 - lamp) return;   //@ cut
    if (lamp == 11) {
      times.add(String.format("%02d:%02d", hour, minute));      //@ found
      return;
    }
    go(lamp + 1, left, hour, minute, times);                    //@ dark
    if (left == 0) return;
    if (lamp < 5) go(lamp + 1, left - 1, hour + WORTH[lamp], minute, times);   //@ light
    else go(lamp + 1, left - 1, hour, minute + WORTH[lamp], times);   //@ light
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const int WORTH[] = {16, 8, 4, 2, 1, 32, 16, 8, 4, 2, 1};

string two(int x) { return (x < 10 ? "0" : "") + to_string(x); }

void go(int lamp, int left, int hour, int minute, vector<string>& times) {
  if (hour > 23 || minute > 59 || left > 11 - lamp) return;     //@ cut
  if (lamp == 11) {
    times.push_back(two(hour) + ":" + two(minute));             //@ found
    return;
  }
  go(lamp + 1, left, hour, minute, times);                      //@ dark
  if (left == 0) return;
  if (lamp < 5) go(lamp + 1, left - 1, hour + WORTH[lamp], minute, times);   //@ light
  else go(lamp + 1, left - 1, hour, minute + WORTH[lamp], times);   //@ light
}

vector<string> possibleTimes(int lit) {
  vector<string> times;
  go(0, lit, 0, 0, times);
  return times;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every pattern for a time',
      js: `
function possibleTimes(lit) {
  const two = (x) => String(x).padStart(2, '0');
  const times = [];
  for (let all = 0; all < 2048; all++) {
    if (all.toString(2).replaceAll('0', '').length !== lit) continue;
    times.push(two(all >> 6) + ':' + two(all & 63));
  }
  return times;
}
`,
    },
    {
      name: 'Checks the hour and not the minute',
      js: `
function possibleTimes(lit) {
  const two = (x) => String(x).padStart(2, '0');
  const times = [];
  for (let all = 0; all < 2048; all++) {
    if (all.toString(2).replaceAll('0', '').length !== lit) continue;
    if (all >> 6 < 24) times.push(two(all >> 6) + ':' + two(all & 63));
  }
  return times;
}
`,
    },
    {
      name: 'Writes small numbers without a zero',
      js: `
function possibleTimes(lit) {
  const ones = (x) => x.toString(2).replaceAll('0', '').length;
  const times = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute++) {
      if (ones(hour) + ones(minute) === lit) times.push(hour + ':' + minute);
    }
  }
  return times;
}
`,
    },
    {
      name: 'Leaves the times in the order of the lamps',
      js: `
function possibleTimes(lit) {
  const two = (x) => String(x).padStart(2, '0');
  const worth = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], times = [];
  function go(first, left, sum) {
    if (left === 0) {
      if (sum >> 6 < 24 && (sum & 63) < 60) times.push(two(sum >> 6) + ':' + two(sum & 63));
      return;
    }
    for (let i = first; i < 11; i++) go(i + 1, left - 1, sum + worth[i]);
  }
  go(0, lit, 0);
  return times;
}
`,
    },
    {
      name: 'Stops at noon',
      js: `
function possibleTimes(lit) {
  const two = (x) => String(x).padStart(2, '0');
  const ones = (x) => x.toString(2).replaceAll('0', '').length;
  const times = [];
  for (let hour = 0; hour < 12; hour++) {
    for (let minute = 0; minute < 60; minute++) {
      if (ones(hour) + ones(minute) === lit) times.push(two(hour) + ':' + two(minute));
    }
  }
  return times;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting every pattern of lamps', text: 'Five lamps reach up to 31 and six up to 63. The clock uses neither to the end. Check both parts: the hour stays below 24 and the minute below 60.', wrong: 'Takes every pattern for a time', shows: { lit: 2 } },
    { title: 'Checking only one of the two parts', text: 'A limit for the hour alone lets through times such as 00:60, which needs four lamps. With three lamps or fewer nobody sees the mistake.', wrong: 'Checks the hour and not the minute', shows: { lit: 4 } },
    { title: 'Forgetting the zero in front', text: 'As a number 05 is 5, and so the text becomes 7:5. Both parts always have two digits here, midnight included.', wrong: 'Writes small numbers without a zero', shows: { lit: 0 } },
    { title: 'Mixing up two orders', text: 'If you pick lamps from the small end, 1 with 2, then 1 with 4, the sums come out as 3, 5, 9 … and later 6. Begin with the lamp worth most, or sort at the end.', wrong: 'Leaves the times in the order of the lamps', shows: { lit: 3 } },
  ],
  questions: [
    { q: 'How do I read a number in base two?', a: 'Each place is worth twice as much as the one to its right: 1, 2, 4, 8, 16. Add up the places that hold a 1. Here a lit lamp is the 1, so 4 + 2 + 1 lit means 7.' },
    { q: 'How do I count the ones of a number?', a: 'Python has `bin(x).count("1")`, Java `Integer.bitCount(x)`, and C++ a `bitset` with `count()`. By hand you take the remainder when dividing by 2, add it up and halve, until 0 is left.' },
    { q: 'Which number of lamps fits the most times?', a: 'Five, with 371 times of the day. From there it gets fewer to both sides, and with more than nine lamps no time is left.' },
    { q: 'Can the two parts be worked out on their own?', a: 'Yes. Put the hours into boxes by their number of lamps, and the minutes as well. For each hour with a lamps take the box of minutes with k - a. Then you touch nothing but right answers.' },
  ],
  related: ['how-many-ones-in-base-two', 'all-groups-of-k-numbers', 'rows-of-zeros-and-ones', 'all-selections-of-a-list'],
}

function range11() { return WORTH.map((_, i) => i) }
