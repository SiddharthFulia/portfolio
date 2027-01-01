const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const hours = (n) => (n === 1 ? '1 hour' : `${n} hours`)
// the list as a table with one row per hour
const table = (values, sensors, tone = {}) => {
  const rows = range(values.length / sensors).map((r) => values.slice(r * sensors, (r + 1) * sensors))
  return { rows, left: rows.map((_, r) => `hour ${r}`), top: range(sensors).map((s) => `s ${s}`), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((i) => [Math.floor(i / sensors), i % sensors])])) }
}

export default {
  rank: 567,
  title: 'Swap rows and columns',
  known: ['matrix transposition'],
  also: ['transpose a matrix', 'transpose matrix', 'row-major to column-major order', 'in-place transposition of a rectangle'],
  level: 'easy',
  tags: ['matrix', 'cycle finding'],
  topics: ['arrays'],
  about: 'A table is stored as one long list, row after row. Return the list that holds the same table column after column.',

  task: [
    'A weather station has a few sensors, numbered from 0. Every hour it notes one value of each sensor, always in this order, and all values go into one long list `values`: first those of hour 0, then those of hour 1, and so on. Think of a table with one row per hour and one column per sensor.',
    'For the charts the table has to be swapped: one row per sensor, one column per hour. Return it as one list again. It begins with all values of sensor 0, hour by hour, then come all values of sensor 1, and so on. `sensors` says how many sensors there are.',
  ],
  call: {
    name: 'bySensor',
    takes: {
      values: { type: 'int[]', label: 'Values, hour by hour', min: 0, max: 999, least: 1, upTo: 50000, most: 10 },
      sensors: { type: 'int', label: 'Number of sensors', min: 1, max: 25000, most: 5 },
    },
    gives: 'int[]',
    valid: ({ values, sensors }) => (values.length % sensors ? `Values: every hour needs one value of each sensor, and ${values.length} cannot be divided by ${sensors}.` : undefined),
  },
  examples: [
    { in: { values: [14, 60, 3, 8, 17, 52, 5, 9], sensors: 4 }, out: [14, 17, 60, 52, 3, 5, 8, 9], why: 'Two hours with four values each. Sensor 0 has measured 14 and then 17, sensor 1 has measured 60 and 52. Two rows of four become four rows of two.' },
    { in: { values: [5, 1, 9, 2, 7, 4], sensors: 2 }, out: [5, 9, 7, 1, 2, 4], why: 'Three hours with two values each. Sensor 0 has the values 5, 9 and 7, sensor 1 has 1, 2 and 4.' },
    { in: { values: [6, 8, 7], sensors: 1 }, out: [6, 8, 7], why: 'With a single sensor the list is in the right order already.' },
  ],
  limits: [
    { is: '1 to 50,000 values', so: 'With 25,000 sensors, going through the whole list once for each of them takes 1.25 billion looks.' },
    { is: 'Number of sensors from 1 to 25,000', so: 'The table is hardly ever square. Nothing may depend on it having as many rows as columns.' },
  ],
  hints: [
    'Write the list as a table on paper, one line per hour. Which places of the list lie below each other in one column?',
    'Two values of the same sensor that follow each other stand `sensors` places apart in the list.',
    'In the new list each sensor fills a block that is as long as the number of hours. Where does the block of sensor `s` begin, and at which place inside of it does hour `h` stand?',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'the list as a table' }, list: { type: 'row', label: 'values' }, swapped: { type: 'row', label: 'wanted' } },
    *steps({ values, sensors }) {
      const n = values.length, rows = n / sensors, out = range(sensors).flatMap((s) => range(rows).map((h) => values[h * sensors + s])), blank = out.map(() => '')
      const upTo = (k) => out.map((x, i) => (i < k ? x : ''))
      const draw = (say, tone, wanted, light = {}) => ({ say, table: table(values, sensors, tone), list: { cells: values, tone }, swapped: { cells: wanted, tone: light } })
      yield draw('You get one long list. The first four values are from hour 0, the next four from hour 1.', { pair: range(4) }, blank)
      yield draw('Wanted is the same table by sensor. Sensor 0 comes first: 14 in hour 0 and 17 in hour 1.', { now: [0, 4] }, upTo(2), { now: [0, 1] })
      yield draw('Then sensor 1 with 60 and 52. In the old list these two stand far apart, now they are neighbours.', { now: [1, 5], kept: [0, 4] }, upTo(4), { now: [2, 3], kept: [0, 1] })
      yield draw('Swapping the 60 with the 17 alone is not enough. The table is not square, and nearly all values change their place.', { bad: [1, 4] }, upTo(4))
      yield draw('Asked for is the whole list, sensor after sensor.', {}, out, { good: range(n) })
    },
  },
  cases: [
    { name: 'A single value', in: { values: [7], sensors: 1 } },
    { name: 'A single hour', in: { values: [3, 1, 2], sensors: 3 } },
    { name: 'As many hours as sensors', in: { values: [1, 2, 3, 4, 5, 6, 7, 8, 9], sensors: 3 } },
    { name: 'Two hours, three sensors', in: { values: [10, 20, 30, 40, 50, 60], sensors: 3 } },
    { name: 'Two hours, five sensors', in: { values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], sensors: 5 } },
    { name: 'Five hours, two sensors', in: { values: [11, 21, 12, 22, 13, 23, 14, 24, 15, 25], sensors: 2 } },
    { name: 'Four hours, six sensors', in: { values: range(24, 1), sensors: 6 } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const sensors = n ? r.int(2, Math.floor(Math.sqrt(n))) : r.int(1, 5), rows = n ? Math.floor(n / sensors) : r.int(1, Math.floor(10 / sensors))
    return { values: r.ints(rows * sensors, 0, n ? 999 : 30), sensors }
  },
  worst(n) {
    const sensors = Math.max(1, Math.floor(n / 2)), size = n > 1 ? 2 * sensors : 1
    return { values: range(size).map((i) => (i * 37 + 5) % 1000), sensors }
  },

  approaches: [
    {
      id: 'whole-list-for-each-sensor',
      name: 'Go through the whole list for each sensor',
      time: 'O(n · s)', space: 'O(n)',
      cost: 'n is the number of values, s the number of sensors. Every sensor looks at all n places, though only a few of them hold its values.',
      idea: [
        'Take one sensor after the other. Go through the list from the start and pick out the values that belong to this sensor.',
        'Which are they? The values of an hour stand side by side, `sensors` of them, and then the count begins anew. So the value at place `i` belongs to sensor `i % sensors`, the rest that is left when you divide `i` by the number of sensors.',
      ],
      right: 'Each place has exactly one remainder, so each value is picked once, by its own sensor. The list is read from left to right and later hours stand further right, so the values of a sensor come out in the order of the hours.',
      use: 'For a handful of sensors. With many of them nearly all looks are in vain, because each value is skipped again and again.',
      views: { table: { type: 'grid', label: 'the list as a table' }, list: { type: 'row', label: 'values' }, out: { type: 'row', label: 'new list' } },
      *steps({ values, sensors }) {
        const n = values.length, out = []
        const draw = (at, say, tone, light = {}) => ({ at, say, vars: { looks: at === 'begin' ? 0 : Math.min(n * sensors, looks) }, table: table(values, sensors, tone), list: { cells: values, tone }, out: { cells: range(n).map((i) => out[i] ?? ''), tone: light } })
        let looks = 0
        yield draw('begin', `The place of a value tells its sensor: divide the place by ${sensors} and look at the remainder.`, {})
        for (let s = 0; s < sensors; s++) {
          const mine = range(n).filter((i) => i % sensors === s), from = out.length
          mine.forEach((i) => out.push(values[i]))
          looks += n
          yield draw('pick', `Sensor ${s}: look at all ${n} places. ${mine.length === 1 ? `Only place ${mine[0]} has` : `The places ${mine.join(', ').replace(/, (?=[^,]*$)/, ' and ')} have`} the remainder ${s}.${n - mine.length ? ` ${n - mine.length} ${n - mine.length === 1 ? 'look was' : 'looks were'} in vain.` : ''}`, { now: mine, gone: range(n).filter((i) => i % sensors !== s) }, { now: range(mine.length, from), kept: range(from) })
        }
        yield draw('end', `The new list is complete. It took ${looks} looks for ${n === 1 ? '1 value' : `${n} values`}.`, {}, { good: range(n) })
        return out
      },
      code: {
        python: `
def by_sensor(values, sensors):
    out = []                                #@ begin
    for s in range(sensors):
        for i in range(len(values)):
            if i % sensors == s:
                out.append(values[i])       #@ pick
    return out                              #@ end
`,
        js: `
function bySensor(values, sensors) {
  const out = [];                           //@ begin
  for (let s = 0; s < sensors; s++) {
    for (let i = 0; i < values.length; i++) {
      if (i % sensors === s) {
        out.push(values[i]);                //@ pick
      }
    }
  }
  return out;                               //@ end
}
`,
        java: `
class Solution {
  static int[] bySensor(int[] values, int sensors) {
    int[] out = new int[values.length];     //@ begin
    int filled = 0;                         //@ begin
    for (int s = 0; s < sensors; s++) {
      for (int i = 0; i < values.length; i++) {
        if (i % sensors == s) {
          out[filled++] = values[i];        //@ pick
        }
      }
    }
    return out;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bySensor(const vector<int>& values, int sensors) {
  vector<int> out;                          //@ begin
  for (int s = 0; s < sensors; s++) {
    for (int i = 0; i < (int)values.size(); i++) {
      if (i % sensors == s) {
        out.push_back(values[i]);           //@ pick
      }
    }
  }
  return out;                               //@ end
}
`,
      },
    },
    {
      id: 'jump-down-the-column',
      name: 'Jump from hour to hour',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every value is read once and written once. The new list is the only thing that needs room.',
      idea: [
        'In the table the values of one sensor lie straight below each other. In the list the next one is one whole row further on, that is `sensors` places.',
        'So there is nothing to search for. Begin at place `s` for sensor `s`, take the value, jump `sensors` places, take the next one, until you are past the end. Then begin with the next sensor.',
      ],
      right: 'From place `s` on, jumps of `sensors` places reach exactly the places with the remainder `s`, so no value of this sensor is missed and no other one is taken. All sensors together reach each place once.',
      use: 'The usual way, for tables of any shape. No grid has to be built, the jumps are enough.',
      views: { table: { type: 'grid', label: 'the list as a table' }, list: { type: 'row', label: 'values' }, out: { type: 'row', label: 'new list' } },
      *steps({ values, sensors }) {
        const n = values.length, out = [], read = []
        const draw = (at, say, vars, tone, light = {}) => ({ at, say, vars, table: table(values, sensors, tone), list: { cells: values, tone }, out: { cells: range(n).map((i) => out[i] ?? ''), tone: light } })
        yield draw('begin', `One row of the table is ${sensors === 1 ? '1 place' : `${sensors} places`} long. So the value of the same sensor one hour later stands ${sensors === 1 ? '1 place' : `${sensors} places`} further on.`, { sensors }, {})
        for (let s = 0; s < sensors; s++) for (let i = s; i < n; i += sensors) {
          out.push(values[i])
          yield draw(['take'], `Sensor ${s}, hour ${(i - s) / sensors}: ${i === s ? `begin at place ${i}` : `jump ${sensors} from place ${i - sensors} to place ${i}`} and take the ${values[i]}.${i + sensors >= n ? ` The next jump would lead past the end${s + 1 < sensors ? ', so go on with the next sensor' : ''}.` : ''}`, { s, i }, { now: [i], pair: read.filter((k) => k % sensors === s), kept: read.filter((k) => k % sensors !== s) }, { now: [out.length - 1], kept: range(out.length - 1) })
          read.push(i)
        }
        yield draw('end', `All sensors are done. Each of the ${n === 1 ? 'values' : `${n} values`} was read once.`, { sensors }, {}, { good: range(n) })
        return out
      },
      code: {
        python: `
def by_sensor(values, sensors):
    out = []                                #@ begin
    for s in range(sensors):
        for i in range(s, len(values), sensors):
            out.append(values[i])           #@ take
    return out                              #@ end
`,
        js: `
function bySensor(values, sensors) {
  const out = [];                           //@ begin
  for (let s = 0; s < sensors; s++) {
    for (let i = s; i < values.length; i += sensors) {
      out.push(values[i]);                  //@ take
    }
  }
  return out;                               //@ end
}
`,
        java: `
class Solution {
  static int[] bySensor(int[] values, int sensors) {
    int[] out = new int[values.length];     //@ begin
    int filled = 0;                         //@ begin
    for (int s = 0; s < sensors; s++) {
      for (int i = s; i < values.length; i += sensors) {
        out[filled++] = values[i];          //@ take
      }
    }
    return out;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bySensor(const vector<int>& values, int sensors) {
  vector<int> out;                          //@ begin
  for (int s = 0; s < sensors; s++) {
    for (int i = s; i < (int)values.size(); i += sensors) {
      out.push_back(values[i]);             //@ take
    }
  }
  return out;                               //@ end
}
`,
      },
    },
    {
      id: 'circles-inside-the-list',
      name: 'Move the values in circles inside the list',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every value moves once. A mark per place is needed, one bit is enough for it, but there is no second list. The given list itself is changed.',
      idea: [
        'For each value you can work out where it belongs. Place `i` is hour `i / sensors`, rounded down, and sensor `i % sensors`. In the new list every sensor has a block of `hours` values. So the new place is `i % sensors` blocks and then `hour` places on.',
        'Lift the first value that has to move and carry it to its new place. There stands another value, so lift that one and carry it on. Sooner or later you come back to the place where the first one was lifted, and the circle is closed.',
        'Mark every place that has got its new value. Then go on to the next place without a mark and begin the next circle there.',
      ],
      right: 'No two values have the same new place, so every place gets exactly one value. Walking from new place to new place can therefore not run into the middle of its own way: the first place it meets again is the one where it began. The marks see to it that no circle is walked twice.',
      use: 'When the table is so large that a second copy does not fit into memory. In all other cases the jumps are easier to write.',
      views: { list: { type: 'row', label: 'the list while values move' }, table: { type: 'grid', label: 'hour and sensor of each old place' } },
      *steps({ values, sensors }) {
        const n = values.length, rows = n / sensors, first = [...values], done = []
        let free = -1
        const move = (i) => (i % sensors) * rows + Math.floor(i / sensors)
        const draw = (at, say, vars, tone, old = {}) => ({ at, say, vars, list: { cells: values.map((x, i) => (i === free ? '' : x)), tone: { kept: done.filter((i) => !Object.values(tone).flat().includes(i)), ...tone } }, table: table(first, sensors, old) })
        yield draw('begin', `${hours(rows)[0].toUpperCase()}${hours(rows).slice(1)}, so in the new list every sensor gets a block of ${rows} ${rows === 1 ? 'place' : 'places'}. That tells where each value belongs.`, { hours: rows }, {})
        for (let start = 0; start < n; start++) {
          if (done.includes(start)) continue
          if (move(start) === start) { done.push(start); yield draw(['lift', 'carry'], `Place ${start} belongs to sensor ${start % sensors}, hour ${Math.floor(start / sensors)}. The new place is ${start % sensors} · ${rows} + ${Math.floor(start / sensors)} = ${start}, so the ${values[start]} stays where it is.`, { start }, { good: [start] }, { good: [start] }); continue }
          let lifted = values[start], place = start
          free = start
          yield draw('lift', `Place ${start} has no mark yet. Lift the ${lifted}. Its place is free now, and a new circle begins here.`, { start, lifted }, { now: [start] }, { now: [start] })
          do {
            const goal = move(place), next = values[goal], h = Math.floor(place / sensors), s = place % sensors, name = lifted
            values[goal] = lifted; lifted = next; done.push(goal)
            if (goal === start) free = -1
            yield draw('carry', `The ${name} came from sensor ${s}, hour ${h}, so it goes to ${s} · ${rows} + ${h} = ${goal}. ${goal === start ? 'That is the free place, and the circle is closed.' : `There it pushes out the ${next}.`}`, goal === start ? { start } : { start, lifted }, { now: [goal] }, { now: [place] })
            place = goal
          } while (place !== start)
        }
        yield draw('end', 'Every place has its mark. The list holds sensor after sensor, without a second list.', { hours: rows }, { good: range(n) })
        return values
      },
      code: {
        python: `
def by_sensor(values, sensors):
    n = len(values)
    hours = n // sensors                    #@ begin
    done = [False] * n                      #@ begin
    for start in range(n):
        if done[start]:
            continue
        lifted, place = values[start], start                 #@ lift
        while not done[start]:
            goal = place % sensors * hours + place // sensors    #@ carry
            values[goal], lifted = lifted, values[goal]      #@ carry
            done[goal] = True                                #@ carry
            place = goal
    return values                           #@ end
`,
        js: `
function bySensor(values, sensors) {
  const n = values.length;
  const hours = n / sensors;                //@ begin
  const done = Array(n).fill(false);        //@ begin
  for (let start = 0; start < n; start++) {
    if (done[start]) continue;
    let lifted = values[start], place = start;               //@ lift
    while (!done[start]) {
      const goal = (place % sensors) * hours + Math.floor(place / sensors);   //@ carry
      [values[goal], lifted] = [lifted, values[goal]];       //@ carry
      done[goal] = true;                                     //@ carry
      place = goal;
    }
  }
  return values;                            //@ end
}
`,
        java: `
class Solution {
  static int[] bySensor(int[] values, int sensors) {
    int n = values.length;
    int hours = n / sensors;                //@ begin
    boolean[] done = new boolean[n];        //@ begin
    for (int start = 0; start < n; start++) {
      if (done[start]) continue;
      int lifted = values[start], place = start;             //@ lift
      while (!done[start]) {
        int goal = place % sensors * hours + place / sensors;    //@ carry
        int next = values[goal];
        values[goal] = lifted;                               //@ carry
        lifted = next;
        done[goal] = true;                                   //@ carry
        place = goal;
      }
    }
    return values;                          //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> bySensor(vector<int> values, int sensors) {
  int n = values.size();
  int hours = n / sensors;                  //@ begin
  vector<bool> done(n, false);              //@ begin
  for (int start = 0; start < n; start++) {
    if (done[start]) continue;
    int lifted = values[start], place = start;               //@ lift
    while (!done[start]) {
      int goal = place % sensors * hours + place / sensors;  //@ carry
      swap(values[goal], lifted);                            //@ carry
      done[goal] = true;                                     //@ carry
      place = goal;
    }
  }
  return values;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Makes the blocks of the new list as long as an old row',
      js: `
function bySensor(values, sensors) {
  const hours = values.length / sensors, out = Array(values.length).fill(0);
  for (let h = 0; h < hours; h++) {
    for (let s = 0; s < sensors; s++) {
      if (s * sensors + h < out.length) out[s * sensors + h] = values[h * sensors + s];
    }
  }
  return out;
}
`,
    },
    {
      name: 'Swaps pairs as in a square table and leaves the rest',
      js: `
function bySensor(values, sensors) {
  const side = Math.min(sensors, values.length / sensors);
  for (let a = 0; a < side; a++) {
    for (let b = a + 1; b < side; b++) {
      const i = a * sensors + b, j = b * sensors + a;
      [values[i], values[j]] = [values[j], values[i]];
    }
  }
  return values;
}
`,
    },
    {
      name: 'Walks only the first circle and stops',
      js: `
function bySensor(values, sensors) {
  const n = values.length, hours = n / sensors;
  if (n < 3) return values;
  let place = 1, lifted = values[1];
  do {
    const goal = (place % sensors) * hours + Math.floor(place / sensors);
    [values[goal], lifted] = [lifted, values[goal]];
    place = goal;
  } while (place !== 1);
  return values;
}
`,
    },
    {
      name: 'Reads each column from the last hour to the first',
      js: `
function bySensor(values, sensors) {
  const out = [];
  for (let s = 0; s < sensors; s++) {
    for (let i = values.length - sensors + s; i >= 0; i -= sensors) out.push(values[i]);
  }
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the old width for the new table', text: 'The new table has other rows than the old one: a row is now as long as the number of hours, not of sensors. With `s * sensors + h` the blocks are too long or too short. In a square table nobody notices.', wrong: 'Makes the blocks of the new list as long as an old row', shows: { values: [1, 2, 3, 4, 5, 6], sensors: 3 } },
    { title: 'Swapping pairs in a table that is not square', text: 'Two values that lie across the diagonal from each other trade places only when there are as many rows as columns. Otherwise the new place of a value is taken by one that belongs somewhere else, and so on.', wrong: 'Swaps pairs as in a square table and leaves the rest', shows: { values: [5, 1, 9, 2, 7, 4], sensors: 2 } },
    { title: 'Stopping after one circle', text: 'With 2 rows and 3 columns one circle moves everything, so a first test may pass. With 2 rows and 4 columns there are two circles of three, and the second one begins at place 3.', wrong: 'Walks only the first circle and stops', shows: { values: [0, 1, 2, 3, 4, 5, 6, 7], sensors: 4 } },
    { title: 'Turning the table by mistake', text: 'Reading a column from below gives a table that was turned, not swapped. The first hour has to stay the first in every block.', wrong: 'Reads each column from the last hour to the first', shows: { values: [1, 2, 3, 4], sensors: 2 } },
  ],
  questions: [
    { q: 'Why would anybody store a table as one list?', a: 'Because memory is one long row of places. Many languages and many picture files put a table there row after row, which is called row-major order. Some mathematical software goes column after column. When the two talk to each other, exactly this swap is needed.' },
    { q: 'How do I do it with a list of rows?', a: 'Make a new list with one row for each old column, and write the value of row `r`, column `c` into row `c`, column `r`. In Python `list(zip(*table))` does that in one go.' },
    { q: 'What is easier in a square table?', a: 'All circles have a length of 1 or 2 there. The values on the diagonal stay, and the others trade places in pairs. So two loops with a swap are enough, and no marks are needed.' },
    { q: 'Do I get the old list back when I swap twice?', a: 'Yes, if you give the right number the second time: the rows of the new table are as long as the number of hours, so call it with the hours in place of the sensors.' },
    { q: 'Can the circles do without marks?', a: 'Yes, with more time. At every place walk the circle once without changing anything. Only if no smaller place turns up is this the first visit, and only then move the values.' },
  ],
  related: ['turn-a-grid-by-a-quarter', 'rotate-a-list-by-k', 'read-a-grid-in-a-spiral'],
}
