const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const seconds = (n) => (n === 1 ? '1 second' : `${n} seconds`)
// Another sign for each i, for the large tests
const signOf = (i) => `s${i.toString(36)}`

export default {
  rank: 31003,
  title: 'Doorbell that stays quiet for a while',
  also: ['logger rate limiter', 'throttle messages by key', 'rate limit per key with timestamps'],
  level: 'easy',
  sections: ['hashing'],
  parts: { design: 'small-machines', hashing: 'duplicates-and-sets' },
  tags: ['design', 'hash map', 'simulation'],
  topics: ['hash-tables'],
  about: 'Every friend rings with a sign of their own. Let the bell sound only if this sign has not sounded for a while.',

  task: [
    'In a shared flat every friend has a sign of their own for the doorbell, such as `long` or `shortshort`. Some children have found out, and now the bell rings all day. You build the class `Doorbell(quiet)` that swallows the repeats.',
    '`press(time, sign)` says that somebody presses this sign at second `time`. The bell sounds and the answer is `true`, unless the same sign has sounded less than `quiet` seconds ago. Then nothing is heard and the answer is `false`.',
    'Only a press that was heard begins a new quiet time, and each sign has its own. The times never go back, they stay equal or rise.',
  ],
  call: {
    kind: 'class',
    name: 'Doorbell',
    takes: {
      quiet: { type: 'int', label: 'Quiet seconds', min: 1, max: MOST, most: 60 },
      calls: { type: 'calls', label: 'Presses, one after the other', min: 0, max: MOST, least: 1, upTo: 100000, most: 10 },
    },
    does: { press: { takes: { time: 'int', sign: 'string' }, gives: 'bool' } },
    valid({ calls }) {
      let last = 0
      for (const [, time, sign] of calls) {
        if (time < last) return 'The times never go back.'
        if (!/^[a-z0-9]{1,12}$/.test(sign)) return 'A sign has 1 to 12 small letters or digits.'
        last = time
      }
    },
  },
  examples: [
    { in: { quiet: 8, calls: [['press', 2, 'long'], ['press', 5, 'short'], ['press', 7, 'long'], ['press', 10, 'long'], ['press', 12, 'short'], ['press', 13, 'short'], ['press', 14, 'long']] }, out: [true, true, false, true, false, true, false], why: '`long` sounds at 2. At 7 only 5 seconds have passed, so it is swallowed. At 10 it is 8 seconds since second 2, because the swallowed press does not count. `short` has a quiet time of its own, from 5 to 12.' },
    { in: { quiet: 3, calls: [['press', 0, 'tap'], ['press', 0, 'tap'], ['press', 0, 'knock'], ['press', 2, 'tap'], ['press', 3, 'tap']] }, out: [true, false, true, false, true], why: 'Two presses in the same second are possible. The second `tap` is swallowed, and `knock` is another sign. At 3 the quiet time of the first `tap` is over.' },
  ],
  limits: [
    { is: 'Up to 100,000 presses', so: 'If each one looks back over all that sounded before, that can be 5 billion looks.' },
    { is: '`quiet` from 1 to 1,000,000,000 seconds', so: 'With a long quiet time all signs of the day stay quiet at once, so looking back does not end early.' },
    { is: 'Times from 0 to 1,000,000,000', so: 'The sum of a time and `quiet` is at most 2,000,000,000 and still fits into 32 bits.' },
  ],
  hints: [
    'For one press of one sign: which earlier presses can change the answer? All of them, or a single one?',
    'One time for each sign is enough. Which structure gives you the time that belongs to a sign in one step?',
    'When do you write a new time down? Think of a child that presses every second: after `quiet` seconds the bell should sound again.',
  ],
  asks: {
    views: { time: { type: 'intervals', label: 'quiet times, one row for each sign' } },
    *steps() {
      const long = [2, 10, 'long'], short = [5, 13, 'short'], again = [10, 18, 'long']
      const draw = (say, bars, now, tone = {}) => ({ say, time: { bars, row: bars.map((b) => (b[2] === 'long' ? 0 : 1)), at: { now }, tone } })
      yield draw('The sign `long` sounds at second 2. From now on it stays quiet for 8 seconds, until 10.', [long], 2, { good: [0] })
      yield draw('`short` is another sign. It sounds at 5 and has its own quiet time.', [long, short], 5, { good: [1] })
      yield draw('`long` at 7: still quiet, so nobody hears it. The quiet time does not get longer by that.', [long, short], 7, { bad: [0] })
      yield draw('`long` at 10: the 8 seconds are over at just this moment, so it sounds.', [long, short, again], 10, { good: [2], gone: [0] })
      yield draw('`short` at 12 is swallowed. One second later it sounds.', [long, short, again], 12, { bad: [1], gone: [0] })
      yield draw('`long` at 14 falls into its second quiet time.', [long, short, again], 14, { bad: [2], gone: [0, 1] })
    },
  },
  hidden: [
    { name: 'A single press', in: { quiet: 5, calls: [['press', 3, 'a']] }, breaks: 'Swallowing the very first press, because 3 is less than 5. This sign has never sounded before.', catches: ['Takes second 0 for the last ring'] },
    { name: 'Just at the end', in: { quiet: 6, calls: [['press', 20, 'up'], ['press', 25, 'up'], ['press', 26, 'up'], ['press', 31, 'up'], ['press', 32, 'up']] }, breaks: 'Keeping quiet for one second too long. At 26 and at 32 exactly 6 seconds have passed, and the bell sounds.', catches: ['Stays quiet for one second more'] },
    { name: 'Somebody who never stops', in: { quiet: 4, calls: range(10, 20).map((t) => ['press', t, 'on']) }, breaks: 'Beginning the quiet time anew with every press. Then the bell never sounds again, and here it has to at 14 and at 18.', catches: ['Begins anew with every press'] },
    { name: 'All signs in one second', in: { quiet: 30, calls: [['press', 7, 'ab'], ['press', 7, 'ba'], ['press', 7, 'ab'], ['press', 7, 'c'], ['press', 7, 'ba']] }, breaks: 'One quiet time for the whole bell. Three different signs are pressed in one second, and all three are heard.', catches: ['One quiet time for all signs', 'Takes second 0 for the last ring'] },
    { name: 'The first ring at second 0', in: { quiet: 9, calls: [['press', 0, 'x'], ['press', 4, 'x'], ['press', 8, 'x'], ['press', 9, 'x']] }, breaks: 'Taking the time 0 for “has never sounded”. The sign sounded at 0, so 4 and 8 are quiet.', catches: ['Takes a ring at second 0 for none'] },
    { name: 'Quiet for one second', in: { quiet: 1, calls: [['press', 0, 'q'], ['press', 0, 'q'], ['press', 1, 'q'], ['press', 1, 'q'], ['press', 2, 'q']] }, breaks: 'Being off by one where it matters most. Only presses within the same second are swallowed here.', catches: ['Stays quiet for one second more', 'Takes a ring at second 0 for none'] },
    { name: 'Pressed again after every ring', in: { quiet: 10, calls: [['press', 50, 'z'], ['press', 59, 'z'], ['press', 60, 'z'], ['press', 69, 'z'], ['press', 70, 'z'], ['press', 79, 'z']] }, breaks: 'A swallowed press that begins a new quiet time. The presses at 59 and 69 must not hold back those at 60 and 70.', catches: ['Begins anew with every press'] },
    { name: 'A very long quiet time', in: { quiet: MOST, calls: [['press', 0, 'far'], ['press', 999999999, 'far'], ['press', MOST, 'far'], ['press', MOST, 'far']] }, breaks: 'Forgetting a sign after a while to save room. The ring at second 0 still counts one second before a billion.', catches: ['Takes a ring at second 0 for none', 'Begins anew with every press'] },
    { name: 'Largest size, all signs differ', size: 100000, make: 'worst', want: ({ calls }) => calls.map(() => true), breaks: 'Looking back over all rings. None of the 100,000 signs has sounded before, so every look back goes to the very first one.', catches: ['look-back', 'One quiet time for all signs'] },
    { name: 'Largest size, a busy evening', size: 100000, make: (r, n) => ({ quiet: 10, calls: range(0, n).map((i) => ['press', i >> 3, signOf(r.int(0, 29))]) }), breaks: 'Signs that keep quiet for ever after a swallowed press. Thirty signs are pressed again and again, eight presses in each second.', catches: ['Begins anew with every press', 'Stays quiet for one second more', 'One quiet time for all signs'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Looking back over all rings. Thousands of signs are quiet at the same time here, and each press looks for its own.', catches: ['look-back', 'Begins anew with every press'] },
  ],
  random(r, n = r.int(3, 10)) {
    const small = n <= 10, signs = small ? ['a', 'b', 'hi'].slice(0, r.int(1, 3)) : null
    let time = r.int(0, small ? 3 : 1000)
    return { quiet: small ? r.int(1, 6) : n >> 1, calls: r.list(n, () => { time += small ? r.int(0, 4) : r.int(0, 2); return ['press', time, small ? r.pick(signs) : signOf(r.int(0, n >> 1))] }) }
  },
  worst: (n) => ({ quiet: MOST, calls: range(0, n).map((i) => ['press', i >> 2, signOf(i)]) }),

  approaches: [
    {
      id: 'look-back',
      name: 'Look back over the last rings',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n presses in total. Each one reads the rings of the last `quiet` seconds. If that is the whole day and all signs differ, it is every ring before it, up to 5 billion looks.',
      idea: [
        'Keep a list of everything that was heard, each ring with its time and its sign.',
        'For a new press read the list from the end. If its sign turns up within the quiet time, swallow the press. As soon as a ring is too old, all before it are even older, and you can stop.',
        'If nothing was found, the bell sounds, and the new ring goes to the end of the list.',
      ],
      right: 'The list holds only what was heard, in the order of time. So reading back to the first ring that is too old covers every ring that could keep this sign quiet. Swallowed presses are not in the list, so they cannot hold anything back.',
      use: 'If rings are rare and the quiet time is short. The list can also answer other questions, such as what was heard in the last minute.',
      views: { rings: { type: 'row', label: 'rings that were heard: time', index: false }, signs: { type: 'row', label: 'and their signs', index: false } },
      *steps({ quiet, calls }) {
        const rings = [], out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, rings: { cells: rings.map(([t]) => t), tone }, signs: { cells: rings.map(([, s]) => s.slice(0, 5)), tone } })
        yield draw('begin', `Nothing was heard yet. A ring counts for ${seconds(quiet)}.`)
        for (const [, time, sign] of calls) {
          let i = rings.length - 1
          while (i >= 0 && time - rings[i][0] < quiet && rings[i][1] !== sign) i--
          const found = i >= 0 && time - rings[i][0] < quiet, seen = range(i + 1, rings.length), old = i >= 0 && !found
          out.push(!found)
          if (found) { yield draw(['back', 'swallow'], `${time}, ${sign}: reading back, the same sign was heard at ${rings[i][0]}. That is only ${seconds(time - rings[i][0])} ago, so the press is swallowed.`, { pair: seen, bad: [i] }); continue }
          const before = rings.length
          rings.push([time, sign])
          yield draw([...(before ? ['back'] : []), 'ring'], `${time}, ${sign}: ${!before ? 'the list is empty' : old ? `the ring at ${rings[i][0]} is ${seconds(time - rings[i][0])} old, so reading stops there without a hit` : `read back to the beginning, and this sign is not there`}. It sounds.`, { pair: seen, ...(old ? { gone: range(0, i + 1) } : {}), good: [before] })
        }
        yield draw([], `All presses are answered. ${rings.length} were heard, and each press read back in the list.`)
        return out
      },
      code: {
        python: `
class Doorbell:
    def __init__(self, quiet):
        self.quiet = quiet                       #@ begin
        self.rings = []                          #@ begin

    def press(self, time, sign):
        i = len(self.rings) - 1
        while i >= 0 and time - self.rings[i][0] < self.quiet:   #@ back
            if self.rings[i][1] == sign:         #@ back
                return False                     #@ swallow
            i -= 1
        self.rings.append((time, sign))          #@ ring
        return True                              #@ ring
`,
        js: `
class Doorbell {
  constructor(quiet) {
    this.quiet = quiet;                          //@ begin
    this.rings = [];                             //@ begin
  }
  press(time, sign) {
    let i = this.rings.length - 1;
    while (i >= 0 && time - this.rings[i].time < this.quiet) {   //@ back
      if (this.rings[i].sign === sign) return false;   //@ back swallow
      i--;
    }
    this.rings.push({ time, sign });             //@ ring
    return true;                                 //@ ring
  }
}
`,
        java: `
import java.util.*;

class Doorbell {
  private final int quiet;
  private final List<Integer> times = new ArrayList<>();   //@ begin
  private final List<String> signs = new ArrayList<>();   //@ begin

  Doorbell(int quiet) {
    this.quiet = quiet;                          //@ begin
  }

  boolean press(int time, String sign) {
    int i = times.size() - 1;
    while (i >= 0 && time - times.get(i) < quiet) {   //@ back
      if (signs.get(i).equals(sign)) return false;   //@ back swallow
      i--;
    }
    times.add(time);                             //@ ring
    signs.add(sign);                             //@ ring
    return true;                                 //@ ring
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Doorbell {
  int quiet;
  vector<pair<int, string>> rings;               //@ begin

 public:
  Doorbell(int quiet) : quiet(quiet) {}          //@ begin

  bool press(int time, const string& sign) {
    int i = (int)rings.size() - 1;
    while (i >= 0 && time - rings[i].first < quiet) {   //@ back
      if (rings[i].second == sign) return false;   //@ back swallow
      i--;
    }
    rings.push_back({time, sign});               //@ ring
    return true;                                 //@ ring
  }
};
`,
      },
    },
    {
      id: 'note-when-it-may-sound',
      name: 'Note when each sign may sound again',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n presses in total. Each one looks up a single number in a hash map and writes at most one. The map has one entry for each sign, however often it is pressed.',
      idea: [
        'Of all earlier rings of a sign only the last one counts. The others are even longer ago.',
        'So hang a note on each sign: the second from which it may sound again. That is the time of its last ring plus `quiet`. A hash map finds the note at once.',
        'A sign without a note, or with one that is not later than now, sounds and gets a new note. In the other case nothing is written, so the old note stays.',
      ],
      right: 'The bell must be quiet exactly when the last ring of this sign is less than `quiet` seconds ago, and that is the same as “now is before the note”. The note changes only when the sign is heard, so presses that were swallowed cannot push it further away.',
      use: 'Whenever something may happen only every so often for each key: messages in a log, mails to one address, tries to log in.',
      views: { time: { type: 'intervals', label: 'quiet times' }, free: { type: 'map', label: 'sounds again from' } },
      *steps({ quiet, calls }) {
        const free = new Map(), out = [], bars = [], rows = [], names = [...new Set(calls.map(([, , s]) => s))]
        const draw = (at, say, now, key, tone, bar) => ({ at, say, vars: {}, time: { bars, row: rows, at: { now }, tone: { gone: bars.flatMap((b, i) => (b[1] <= now && i !== bar ? [i] : [])), ...(bar >= 0 ? { [tone]: [bar] } : {}) } }, free: { pairs: free, tone: key === undefined ? {} : { [tone]: [key] } } })
        for (const [k, [, time, sign]] of calls.entries()) {
          const at = free.get(sign), yes = at === undefined || time >= at
          out.push(yes)
          if (yes) { free.set(sign, time + quiet); bars.push([time, time + quiet, sign.slice(0, 5)]); rows.push(names.indexOf(sign)) }
          const bar = rows.lastIndexOf(names.indexOf(sign))
          yield draw([...(k ? [] : ['begin']), 'look', yes ? 'ring' : 'swallow'], yes ? `${time}, ${sign}: ${at === undefined ? 'no note yet' : time === at ? `the note says ${at}, and that is now` : `the note says ${at}, and that is over`}. It sounds. New note: ${time} + ${quiet} = ${time + quiet}.` : `${time}, ${sign}: the note says ${at}, so it stays quiet. The note does not change.`, time, sign, yes ? 'good' : 'bad', bar)
        }
        const last = calls.at(-1)[1]
        yield draw([], `All presses are answered with one look each. ${free.size === 1 ? 'One note is' : `${free.size} notes are`} all that had to be kept.`, last, undefined, '', -1)
        return out
      },
      code: {
        python: `
class Doorbell:
    def __init__(self, quiet):
        self.quiet = quiet                       #@ begin
        self.free = {}                           #@ begin

    def press(self, time, sign):
        if time < self.free.get(sign, 0):        #@ look
            return False                         #@ swallow
        self.free[sign] = time + self.quiet      #@ ring
        return True                              #@ ring
`,
        js: `
class Doorbell {
  constructor(quiet) {
    this.quiet = quiet;                          //@ begin
    this.free = new Map();                       //@ begin
  }
  press(time, sign) {
    if (time < (this.free.get(sign) ?? 0)) return false;   //@ look swallow
    this.free.set(sign, time + this.quiet);      //@ ring
    return true;                                 //@ ring
  }
}
`,
        java: `
import java.util.*;

class Doorbell {
  private final int quiet;
  private final Map<String, Integer> free = new HashMap<>();   //@ begin

  Doorbell(int quiet) {
    this.quiet = quiet;                          //@ begin
  }

  boolean press(int time, String sign) {
    if (time < free.getOrDefault(sign, 0)) return false;   //@ look swallow
    free.put(sign, time + quiet);                //@ ring
    return true;                                 //@ ring
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

class Doorbell {
  int quiet;
  unordered_map<string, int> free;               //@ begin

 public:
  Doorbell(int quiet) : quiet(quiet) {}          //@ begin

  bool press(int time, const string& sign) {
    int& from = free[sign];                      //@ look
    if (time < from) return false;               //@ look swallow
    from = time + quiet;                         //@ ring
    return true;                                 //@ ring
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins anew with every press',
      js: `
class Doorbell {
  constructor(quiet) { this.quiet = quiet; this.last = new Map(); }
  press(time, sign) {
    const yes = !this.last.has(sign) || time - this.last.get(sign) >= this.quiet;
    this.last.set(sign, time);
    return yes;
  }
}
`,
    },
    {
      name: 'Stays quiet for one second more',
      js: `
class Doorbell {
  constructor(quiet) { this.quiet = quiet; this.last = new Map(); }
  press(time, sign) {
    if (this.last.has(sign) && time - this.last.get(sign) <= this.quiet) return false;
    this.last.set(sign, time);
    return true;
  }
}
`,
    },
    {
      name: 'One quiet time for all signs',
      js: `
class Doorbell {
  constructor(quiet) { this.quiet = quiet; this.free = 0; }
  press(time) {
    if (time < this.free) return false;
    this.free = time + this.quiet;
    return true;
  }
}
`,
    },
    {
      name: 'Takes a ring at second 0 for none',
      js: `
class Doorbell {
  constructor(quiet) { this.quiet = quiet; this.last = new Map(); }
  press(time, sign) {
    const last = this.last.get(sign);
    if (last && time - last < this.quiet) return false;
    this.last.set(sign, time);
    return true;
  }
}
`,
    },
    {
      name: 'Takes second 0 for the last ring',
      js: `
class Doorbell {
  constructor(quiet) { this.quiet = quiet; this.last = new Map(); }
  press(time, sign) {
    if (time - (this.last.get(sign) ?? 0) < this.quiet) return false;
    this.last.set(sign, time);
    return true;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing down every press', text: 'If a swallowed press begins a new quiet time, a child that presses every second silences the bell for the whole day. Write only when the bell sounds.', wrong: 'Begins anew with every press', shows: { quiet: 3, calls: [['press', 1, 'hey'], ['press', 2, 'hey'], ['press', 4, 'hey']] } },
    { title: 'Being off by one at the end', text: '“Less than `quiet` seconds ago” is quiet, exactly `quiet` seconds ago is not. Try it with one short example before you choose between `<` and `<=`.', wrong: 'Stays quiet for one second more', shows: { quiet: 5, calls: [['press', 4, 'bim'], ['press', 9, 'bim']] } },
    { title: 'Mistaking 0 for nothing', text: 'A time of 0 is a real time. Languages in which 0 counts as false lead to a test that forgets the ring at the very first second. Ask whether the sign is in the map.', wrong: 'Takes a ring at second 0 for none', shows: { quiet: 5, calls: [['press', 0, 'dong'], ['press', 2, 'dong']] } },
    { title: 'A start value that looks like a ring', text: 'If the last ring of an unknown sign is set to second 0, every new sign is quiet in the first seconds of the day. Store the second from which it may sound: there 0 is a fitting start.', wrong: 'Takes second 0 for the last ring', shows: { quiet: 6, calls: [['press', 2, 'ping'], ['press', 7, 'ping']] } },
  ],
  questions: [
    { q: 'The map grows with every new sign. Can old notes be thrown away?', a: 'Yes. A note that lies in the past answers like no note at all. Keep the rings in a queue as well, oldest first, and take notes off the front while they are over. Then only the signs that are quiet right now take room.' },
    { q: 'Why store the end of the quiet time and not the last ring?', a: 'Both work. With the end, the test is a single comparison, and a sign without a note fits in with the value 0. With the last ring you need an extra test for signs that have never sounded.' },
    { q: 'What if three rings within ten seconds were allowed?', a: 'Then one number for each sign is too little. Keep the times of its last three rings in a short queue. A press sounds if the oldest of the three is at least ten seconds ago, or if there are fewer than three.' },
    { q: 'What happens when the presses do not come in the order of time?', a: 'Then the answer is not clear at the moment of the press, because an earlier one may still arrive. You would have to wait a little and sort the presses first.' },
  ],
  related: ['calls-in-the-last-minutes', 'value-at-a-point-in-time', 'store-that-forgets-what-was-used-longest-ago', 'hash-map-from-scratch'],
}
