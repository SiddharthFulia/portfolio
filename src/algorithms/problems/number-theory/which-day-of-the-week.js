const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SHORT = NAMES.map((d) => d.slice(0, 3))
const days = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'day' : 'days'}`
const weeks = (n) => `${n.toLocaleString('en-US')} full ${n === 1 ? 'week' : 'weeks'}`
const next = (day, back) => (back ? (day + 6) % 7 : (day + 1) % 7)
// The seven days as a round, Monday on top
const POS = range(0, 7).map((i) => [Math.sin((2 * Math.PI * i) / 7), -Math.cos((2 * Math.PI * i) / 7)])
const LINKS = range(0, 7).map((i) => [i, (i + 1) % 7])
const round = (tone, walked = []) => ({ nodes: SHORT, edges: LINKS, pos: POS, tone, paths: { now: walked } })
// The days on the way, seven in a row. Long ones are cut short in the middle.
const wayOf = (n) => {
  const full = Math.floor(n / 7), rows = range(0, Math.ceil(n / 7)).map((r) => range(7 * r + 1, Math.min(n, 7 * r + 7) + 1))
  return full > 5 ? [rows[0], range(0, 7).map(() => '…'), ...(n % 7 ? [rows.at(-1).map((_, i) => `${i + 1}.`)] : [])] : rows
}

export default {
  rank: 603,
  title: 'Which day of the week',
  known: ['modular arithmetic'],
  also: ['day of the week after n days', 'weekday calculation', 'negative modulo'],
  level: 'easy',
  tags: ['remainders', 'maths', 'simulation'],
  topics: [],
  about: 'Which day of the week will it be in n days, and which one was it n days ago?',

  task: [
    'An old logbook has no dates, only distances from the day on which it was read: “17 days ago the mast broke”, “in 45 days we are home”. You want to know the day of the week for each entry.',
    'The days are numbered from 0 for Monday to 6 for Sunday. `today` is the number of the present day. `days` says how far away the entry is: above 0 it lies ahead, below 0 it is past, and 0 is today. Return the number of its day of the week, from 0 to 6.',
  ],
  call: {
    name: 'dayOfEntry',
    takes: {
      today: { type: 'int', label: 'Today, 0 to 6', min: 0, max: 6 },
      days: { type: 'long', label: 'Days from now', min: -1000000000000000, max: 1000000000000000, most: 999 },
    },
    gives: 'int',
  },
  examples: [
    { in: { today: 1, days: -17 }, out: 5, why: 'Today is Tuesday. Two weeks ago it was Tuesday too, and three more days back lead over Monday and Sunday to Saturday.' },
    { in: { today: 4, days: 10 }, out: 0, why: 'A week after Friday it is Friday again. Three days later it is Monday.' },
    { in: { today: 3, days: -21 }, out: 3, why: 'Exactly three weeks ago. It was a Thursday as well.' },
    { in: { today: 6, days: 1 }, out: 0, why: 'After Sunday, day 6, the numbers begin again with 0.' },
  ],
  limits: [
    { is: 'days from -1,000,000,000,000,000 to 1,000,000,000,000,000', so: 'Going there day by day would take weeks. Full weeks have to fall out in one go.' },
    { is: 'today from 0 to 6', so: 'Seven numbers that go round in a circle. The 7 is not one of them.' },
  ],
  hints: [
    'Which day of the week is it in 7 days? In 70? Which part of the distance has an influence on the answer at all?',
    'Lay all days in a table with seven columns, Monday on the left. What do the days in one column have in common?',
    'Now go on with this table upwards, to the days before this Monday, with the numbers -1, -2 and so on. In which column does -1 stand, and what does your language say to -1 % 7?',
  ],
  asks: {
    views: { week: { type: 'graph', label: 'the seven days, one after the other' } },
    *steps() {
      yield { say: 'The seven days follow each other in a circle. Today is day 1, a Tuesday.', vars: { today: 1 }, week: round({ now: [1] }) }
      yield { say: 'A number above 0 looks ahead. In 3 days it is Friday, day 4.', vars: { today: 1, days: 3 }, week: round({ now: [1], good: [4] }, [[1, 2], [2, 3], [3, 4]]) }
      yield { say: 'A number below 0 looks back. 3 days ago it was Saturday, on the other side of Monday.', vars: { today: 1, days: -3 }, week: round({ now: [1], good: [5] }, [[1, 0], [0, 6], [6, 5]]) }
      yield { say: '1 - 3 is -2, but there is no day with this number. The answer is always one from 0 to 6.', vars: { today: 1, days: -3 }, week: round({ now: [1], good: [5] }, [[1, 0], [0, 6], [6, 5]]) }
      yield { say: 'In the sample it is 17 days back from Tuesday. That was a Saturday, so return 5.', vars: { today: 1, days: -17 }, week: round({ now: [1], good: [5] }) }
    },
  },
  cases: [
    { name: 'Today itself', in: { today: 2, days: 0 } },
    { name: 'The day before a Monday', in: { today: 0, days: -1 } },
    { name: 'Exactly one week ahead', in: { today: 5, days: 7 } },
    { name: 'One day more than a week back', in: { today: 0, days: -8 } },
    { name: 'A year with 366 days', in: { today: 3, days: 366 } },
    { name: 'A century of 36,525 days back', in: { today: 6, days: -36525 } },
    { name: 'A million days ahead', in: { today: 4, days: 1000000 } },
  ],
  large: [1000, 1000000, 1000000000000000],
  random: (r, n) => ({ today: r.int(0, 6), days: n ?? r.int(-40, 40) }),
  worst: (n) => ({ today: 3, days: -n }),

  approaches: [
    {
      id: 'day-by-day',
      name: 'Go there day by day',
      time: 'O(n)', space: 'O(1)',
      cost: 'One step for each of the n days between today and the entry.',
      idea: [
        'Put a finger on today and move it one day at a time, as often as the distance says. Ahead goes from Monday to Tuesday, back goes from Tuesday to Monday.',
        'Only the two ends of the week need care: after 6 comes 0, and before 0 comes 6.',
      ],
      right: 'It is the calendar itself, one day after the other. Each day has exactly one day after it and one before it, so after the right number of steps the finger can only be on the right day.',
      use: 'For small distances, or to check a formula you are not sure about.',
      views: { week: { type: 'graph', label: 'the finger on the round of days' } },
      *steps({ today, days: far }) {
        const back = far < 0, n = Math.abs(far), shown = n > 30 ? 9 : n
        let day = today
        yield { at: 'start', say: `The finger is on ${NAMES[today]}. It has to go ${n ? `${days(n)} ${back ? 'back' : 'ahead'}` : 'nowhere, because the distance is 0'}.`, vars: { day, left: n }, week: round({ now: [day] }) }
        for (let i = 1; i <= shown; i++) {
          const old = day
          day = next(day, back)
          const over = back ? old === 0 : old === 6
          yield { at: back ? 'back' : 'ahead', say: `${over ? (back ? 'Before 0 comes 6 again. ' : 'After 6 comes 0 again. ') : ''}${i === 1 ? `One day ${back ? 'back' : 'on'}` : `${i} days ${back ? 'back' : 'on'}`} it is ${NAMES[day]}${i % 7 ? '' : `, the day we began with, for the ${i === 7 ? 'first' : i === 14 ? 'second' : i === 21 ? 'third' : 'fourth'} time`}.`, vars: { day, left: n - i }, week: round({ pair: [old], now: [day] }, [[old, day]]) }
        }
        if (shown < n) {
          day = (((today + far) % 7) + 7) % 7
          yield { at: back ? 'back' : 'ahead', say: `It goes on like this, round after round, for the other ${days(n - shown)}.`, vars: { day, left: 0 }, week: round({ now: [day] }, LINKS) }
        }
        yield { at: 'end', say: `No day is left to go. The finger is on ${NAMES[day]}, so the answer is ${day}.`, vars: { day, left: 0 }, week: round({ good: [day] }) }
        return day
      },
      code: {
        python: `
def day_of_entry(today, days):
    day = today                        #@ start
    for _ in range(abs(days)):
        if days > 0:
            day = 0 if day == 6 else day + 1   #@ ahead
        else:
            day = 6 if day == 0 else day - 1   #@ back
    return day                         #@ end
`,
        js: `
function dayOfEntry(today, days) {
  let day = today;                     //@ start
  for (let left = Math.abs(days); left > 0; left--) {
    if (days > 0) {
      day = day === 6 ? 0 : day + 1;   //@ ahead
    } else {
      day = day === 0 ? 6 : day - 1;   //@ back
    }
  }
  return day;                          //@ end
}
`,
        java: `
class Solution {
  static int dayOfEntry(int today, long days) {
    int day = today;                   //@ start
    for (long left = Math.abs(days); left > 0; left--) {
      if (days > 0) {
        day = day == 6 ? 0 : day + 1;  //@ ahead
      } else {
        day = day == 0 ? 6 : day - 1;  //@ back
      }
    }
    return day;                        //@ end
  }
}
`,
        cpp: `
int dayOfEntry(int today, long long days) {
  int day = today;                     //@ start
  for (long long left = days < 0 ? -days : days; left > 0; left--) {
    if (days > 0) {
      day = day == 6 ? 0 : day + 1;    //@ ahead
    } else {
      day = day == 0 ? 6 : day - 1;    //@ back
    }
  }
  return day;                          //@ end
}
`,
      },
    },
    {
      id: 'drop-the-full-weeks',
      name: 'Drop the full weeks, walk the rest',
      time: 'O(1)', space: 'O(1)',
      cost: 'One division, and then never more than six steps, however far away the entry is.',
      idea: [
        'After seven steps the finger is back where it was. So a full week changes nothing, and two or a million of them change nothing either. Leave them all out.',
        'What is left is the remainder when the distance is divided by 7: a number from 0 to 6. Walk only these few days, ahead or back.',
      ],
      right: 'Cut the way into pieces of seven days and one shorter piece. Each piece of seven begins and ends on the same day of the week. Taking it out therefore moves neither what comes before it nor what comes after it. Only the short piece decides where the finger ends.',
      use: 'When you want to stay away from remainders below 0. The distance is made positive first, and the direction is kept apart.',
      views: { way: { type: 'grid', label: 'the days to go, seven in a row' }, week: { type: 'graph', label: 'the finger on the round of days' } },
      *steps({ today, days: far }) {
        const back = far < 0, n = Math.abs(far), full = Math.floor(n / 7), rest = n % 7, rows = wayOf(n), lines = rest ? rows.length - 1 : rows.length
        const gone = range(0, lines).flatMap((r) => range(0, 7).map((c) => [r, c])), last = range(0, rest).map((c) => [rows.length - 1, c])
        let day = today
        yield { at: 'rest', say: n ? `There ${n === 1 ? 'is' : 'are'} ${days(n)} to go ${back ? 'back' : 'ahead'} from ${NAMES[today]}. ${n === 1 ? 'It begins the first row of seven' : 'Lay them out in rows of seven'}.` : `The distance is 0. There is nothing to walk from ${NAMES[today]}.`, vars: { day }, way: { rows, tone: { now: [...gone, ...last] } }, week: round({ now: [day] }) }
        if (full) yield { at: 'rest', say: `${full === 1 ? 'The full row is a week and ends' : `The ${full.toLocaleString('en-US')} full rows are weeks, and each ends`} on ${NAMES[today]} again. Take ${full === 1 ? 'it' : 'them'} out, ${rest ? `${days(rest)} ${rest === 1 ? 'is' : 'are'} left` : 'and nothing is left'}.`, vars: { day, rest }, way: { rows, tone: { gone, now: last } }, week: round({ now: [day] }, LINKS) }
        for (let i = 1; i <= rest; i++) {
          const old = day
          day = next(day, back)
          yield { at: back ? 'back' : 'ahead', say: `Day ${i} of the rest: ${back ? 'back' : 'on'} from ${NAMES[old]} to ${NAMES[day]}.${(back ? old === 0 : old === 6) ? (back ? ' Before the 0 comes the 6.' : ' After the 6 comes the 0.') : ''}`, vars: { day, rest }, way: { rows, tone: { gone, kept: last.slice(0, i - 1), now: [last[i - 1]] } }, week: round({ pair: [old], now: [day] }, [[old, day]]) }
        }
        yield { at: 'end', say: `${n ? `${rest ? `${rest} ${rest === 1 ? 'step' : 'steps'} instead of ${n.toLocaleString('en-US')}` : 'Not one step was needed'}, and the finger is on ${NAMES[day]}` : `It stays ${NAMES[day]}`}. The answer is ${day}.`, vars: { day, rest }, way: { rows, tone: { gone, kept: last } }, week: round({ good: [day] }) }
        return day
      },
      code: {
        python: `
def day_of_entry(today, days):
    rest = abs(days) % 7               #@ rest
    day = today
    for _ in range(rest):
        if days > 0:
            day = 0 if day == 6 else day + 1   #@ ahead
        else:
            day = 6 if day == 0 else day - 1   #@ back
    return day                         #@ end
`,
        js: `
function dayOfEntry(today, days) {
  const rest = Math.abs(days) % 7;     //@ rest
  let day = today;
  for (let i = 0; i < rest; i++) {
    if (days > 0) {
      day = day === 6 ? 0 : day + 1;   //@ ahead
    } else {
      day = day === 0 ? 6 : day - 1;   //@ back
    }
  }
  return day;                          //@ end
}
`,
        java: `
class Solution {
  static int dayOfEntry(int today, long days) {
    long rest = Math.abs(days) % 7;    //@ rest
    int day = today;
    for (int i = 0; i < rest; i++) {
      if (days > 0) {
        day = day == 6 ? 0 : day + 1;  //@ ahead
      } else {
        day = day == 0 ? 6 : day - 1;  //@ back
      }
    }
    return day;                        //@ end
  }
}
`,
        cpp: `
int dayOfEntry(int today, long long days) {
  long long rest = (days < 0 ? -days : days) % 7;   //@ rest
  int day = today;
  for (int i = 0; i < rest; i++) {
    if (days > 0) {
      day = day == 6 ? 0 : day + 1;    //@ ahead
    } else {
      day = day == 0 ? 6 : day - 1;    //@ back
    }
  }
  return day;                          //@ end
}
`,
      },
    },
    {
      id: 'find-the-column',
      name: 'Find the column in a table of seven',
      time: 'O(1)', space: 'O(1)',
      cost: 'An addition, a remainder and a small correction.',
      idea: [
        'Number all days without ever starting again: this Monday is 0, next Monday is 7, the Sunday just past is -1. In a table with seven columns every column then holds one day of the week, upwards into the past just as downwards into the future.',
        'The entry has the number `today + days`. Its column is the distance to the Monday on the left, and that is the remainder by 7.',
        'Below 0 there is a trap. Java, C++ and JavaScript measure from the next 0 on the other side: -16 % 7 is -2, two places to the left of a Monday. Add 7, and it is the 5 of the row above. Python does that by itself.',
      ],
      right: 'Mondays have the numbers 0, 7, 14 and also -7, -14: all multiples of 7. Each number lies in exactly one row, at most six places to the right of a Monday, and that distance is the day of the week. A remainder below 0 is exactly 7 too small, since the Monday to the right is one row further than the one to the left. Adding 7 and dividing once more sets it right and leaves the others as they are.',
      use: 'Whenever something goes round: days, hours on a clock, places in a ring. Write the correction even if you expect no number below 0.',
      views: { table: { type: 'grid', label: 'all days, one column for each weekday' } },
      *steps({ today, days: far }) {
        const place = today + far, row = Math.floor(place / 7), column = place - 7 * row, rest = place % 7 || 0
        // Rows from this week to that of the entry, at most five
        const all = row >= 0 ? range(0, Math.max(row, 1) + 1) : range(row, 1), few = all.length > 5
        const list = few ? (row >= 0 ? [0, 1, null, row] : [row, row + 1, null, 0]) : all, at = list.indexOf(row), now = list.indexOf(0)
        const long = (x) => (Math.abs(x) > 9999 ? '·' : x)
        const rows = list.map((r) => range(0, 7).map((c) => (r === null ? '…' : long(7 * r + c)))), inColumn = (c) => list.flatMap((r, i) => (r === null ? [] : [[i, c]]))
        const draw = (tone) => ({ table: { rows, top: SHORT, tone } })
        yield { at: 'place', say: `This week has the numbers 0 to 6, the ${today} is today, a ${NAMES[today]}. The rows above hold the past, those below the future.`, vars: { today }, ...draw({ now: [[now, today]] }) }
        yield { at: 'place', say: `The entry is ${days(Math.abs(far))} ${far < 0 ? 'back' : 'ahead'}, so it has the number ${today} ${far < 0 ? '-' : '+'} ${Math.abs(far).toLocaleString('en-US')} = ${place.toLocaleString('en-US')}. Which column is that?`, vars: { today, place }, ...draw({ pair: [[now, today]], now: [[at, column]] }) }
        yield { at: 'rest', say: rest < 0 ? `${place.toLocaleString('en-US')} % 7 is ${rest}: ${-rest} to the left of a Monday, the first number of the next row. Python counts from the left and says ${column} at once.` : `${place.toLocaleString('en-US')} divided by 7 leaves ${rest}. So it stands ${rest ? `${rest} to the right of` : 'on'} a Monday, the first number of its row.`, vars: { today, place, rest }, ...draw({ pair: [[at, 0], ...(rest < 0 && list[at + 1] !== undefined ? [[at + 1, 0]] : [])], now: [[at, column]] }) }
        yield { at: 'lift', say: rest < 0 ? `Add the 7 of a full row: ${rest} + 7 = ${rest + 7}. Now it is counted from the Monday on the left.` : `Adding 7 and taking the remainder again changes nothing here: ${rest + 7} % 7 is ${rest}. It is there for numbers below 0.`, vars: { today, place, rest: column }, ...draw({ pair: [[at, 0]], now: [[at, column]] }) }
        yield { at: 'lift', say: `Column ${column} is ${NAMES[column]}, in this row and in every other one. The answer is ${column}.`, vars: { place, rest: column }, ...draw({ kept: inColumn(column), good: [[at, column]] }) }
        return column
      },
      code: {
        python: `
def day_of_entry(today, days):
    place = today + days               #@ place
    return place % 7                   #@ rest lift
`,
        js: `
function dayOfEntry(today, days) {
  const place = today + days;          //@ place
  const rest = place % 7;              //@ rest
  return (rest + 7) % 7;               //@ lift
}
`,
        java: `
class Solution {
  static int dayOfEntry(int today, long days) {
    long place = today + days;         //@ place
    int rest = (int) (place % 7);      //@ rest
    return (rest + 7) % 7;             //@ lift
  }
}
`,
        cpp: `
int dayOfEntry(int today, long long days) {
  long long place = today + days;      //@ place
  int rest = place % 7;                //@ rest
  return (rest + 7) % 7;               //@ lift
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives back a remainder below 0',
      js: `
function dayOfEntry(today, days) {
  return (today + days) % 7;
}
`,
    },
    {
      name: 'Goes ahead although the entry is past',
      js: `
function dayOfEntry(today, days) {
  return (today + Math.abs(days)) % 7;
}
`,
    },
    {
      name: 'Turns a remainder below 0 into the same number above 0',
      js: `
function dayOfEntry(today, days) {
  return Math.abs((today + days) % 7);
}
`,
    },
    {
      name: 'Counts today as the first of the days',
      js: `
function dayOfEntry(today, days) {
  const steps = days > 0 ? days - 1 : days < 0 ? days + 1 : 0;
  return ((today + steps) % 7 + 7) % 7;
}
`,
    },
  ],
  mistakes: [
    { title: 'A remainder below 0', text: 'In Java, C++ and JavaScript a number below 0 leaves a remainder below 0, or none. `-2 % 7` is -2 there, and no day has this number. Add 7 and take the remainder once more.', wrong: 'Gives back a remainder below 0', shows: { today: 2, days: -4 } },
    { title: 'Only the minus sign is taken off', text: 'A remainder of -1 means one day before a Monday, a Sunday. Without its sign it would be a Tuesday, one day after it. The way to the right number is a full week further, not the mirror image.', wrong: 'Turns a remainder below 0 into the same number above 0', shows: { today: 0, days: -1 } },
    { title: 'Today counted as day one', text: 'In one day it is tomorrow. Whoever begins to count with today ends one day too early, or too late when looking back.', wrong: 'Counts today as the first of the days', shows: { today: 2, days: 2 } },
    { title: 'A distance in 32 bits', text: 'A distance of a quadrillion days does not fit into an `int` of Java or C++. Take `long` in Java and `long long` in C++, and make the number small with the remainder before you turn it into an `int`.' },
  ],
  questions: [
    { q: 'What day of the week is it in 100 days?', a: '100 is 14 weeks and 2 days. So it is two days further than today: on a Friday the answer is Sunday. For 1,000 days it is 6 days further, which is the same as one day back.' },
    { q: 'Why is -3 % 7 sometimes -3 and sometimes 4?', a: 'Both are right in their own way. -3 is 0 · 7 - 3, and it is also -1 · 7 + 4. Java, C++ and JavaScript round the division towards 0 and take the first, Python rounds down and takes the second. Java has `Math.floorMod` for the second one.' },
    { q: 'How do I get the day of the week for a date?', a: 'Count the days from a date whose day you know, for example 1 January 2024, which was a Monday. A year has 365 days, and 366 when it can be divided by 4, but of the full centuries only those divisible by 400. Then the distance goes through the same remainder.' },
    { q: 'On which day is my next birthday?', a: '365 days are 52 weeks and one day, so it moves on by one day of the week each year. When a 29 February lies in between, it moves on by two.' },
  ],
  related: ['remainder-of-sums-and-products', 'last-digit-of-a-power', 'rotate-a-list-by-k', 'greatest-common-divisor'],
}
