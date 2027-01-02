const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const people = (n) => (n === 1 ? 'one person' : `${n} people`)
const signed = (n) => (n > 0 ? `+${n}` : `${n}`.replace('-', '−'))

// The book as the drawings show it: a note is a customer, 'out' for one that was served, or nothing.
const noteOf = ([verb, , customer]) => (verb === 'came' ? customer : verb === 'served' ? 'out' : '')
/** For every moment: how the balance stands after it, and the lowest it was so far. */
function curve(book) {
  let now = 0, low = 0
  const balance = [], lowest = []
  for (const x of book.slice(1)) { now += x === 'out' ? -1 : x === '' ? 0 : 1; low = Math.min(low, now); balance.push(now); lowest.push(low) }
  return { balance, lowest }
}

export default {
  rank: 31019,
  title: 'Change something in the past',
  known: ['Retroactive queue'],
  also: ['retroactive data structure', 'queue with insertions in the past', 'fix the history of a queue'],
  level: 'very hard',
  sections: ['offline-methods', 'range-queries'],
  parts: { design: 'undo-and-versions', 'range-queries': 'sum-minimum-gcd' },
  tags: ['design', 'segment tree', 'queue', 'prefix sums'],
  topics: ['queues', 'segment-trees'],
  about: 'The notes about a waiting line are corrected long afterwards. Who stood in front at any moment, as the book says now?',

  task: [
    'A bakery keeps a book about its waiting line, with the moments 1 to `moments`. At each moment at most one thing happened: a customer joined the line at its end, or the first one in it was served and left. The notes are written down and corrected afterwards, in any order. Build the class `LineBook(moments)`. At first the book is empty.',
    '`came(time, customer)` notes that this customer joined the line at this moment. `served(time)` notes that the first one was served. If nobody stood in line at that moment, the note means nothing. `nothing(time)` strikes the note out. Each of the three takes the place of what the book said about this moment.',
    '`front(time)` returns who stood in front just after this moment, if everything went as the book says now, or -1 if the line was empty.',
  ],
  call: {
    kind: 'class',
    name: 'LineBook',
    takes: {
      moments: { type: 'int', label: 'Moments of the day', min: 1, max: 100000, most: 8 },
      calls: { type: 'calls', label: 'Notes and questions', min: 0, max: MOST, least: 1, upTo: 100000, most: 12 },
    },
    does: { came: { takes: { time: 'int', customer: 'int' } }, served: { takes: { time: 'int' } }, nothing: { takes: { time: 'int' } }, front: { takes: { time: 'int' }, gives: 'int' } },
    valid: ({ moments, calls }) => (calls.every(([, time]) => time >= 1 && time <= moments) ? undefined : `The moments go from 1 to ${moments}.`),
  },
  examples: [
    { in: { moments: 6, calls: [['served', 1], ['came', 2, 40], ['came', 4, 70], ['served', 5], ['front', 6], ['served', 3], ['front', 6], ['came', 1, 90], ['front', 6], ['front', 2]] }, out: [null, null, null, null, 70, null, -1, null, 70, 90], why: 'At moment 1 nobody is there, so 5 serves the 40, and 70 is in front. With a late note for 3, both are served. Then it turns out that 90 came at moment 1: now 3 serves the 90, 5 the 40, and 70 is left. Just after moment 2 the 90 was in front.' },
    { in: { moments: 3, calls: [['came', 3, 8], ['came', 1, 5], ['front', 3], ['nothing', 1], ['front', 3], ['front', 2]] }, out: [null, null, 5, null, 8, -1], why: 'The 5 came earlier than the 8, although it was written down later. When that note is struck out, only the 8 is left, and it was not there yet at moment 2.' },
  ],
  limits: [
    { is: 'Up to 100,000 notes and questions', so: 'Playing the day again for each question takes up to 5 billion steps.' },
    { is: '1 to 100,000 moments', so: 'A tree over all moments has 17 levels at most, so one note changes few places.' },
    { is: 'Customers from 0 to 1,000,000,000', so: '-1 is no customer, so it is free for “nobody”. The same customer may come more than once.' },
  ],
  hints: [
    'In a line it only matters how many were served. If three are gone, the fourth one who came is in front. So two numbers would do. But which notes about serving really served somebody?',
    'Write +1 for everybody who comes and -1 for every serving, also for one that served nobody. Look at the sum along the day. What happens to it each time nobody is there?',
    'Each serving for nobody takes the sum to a new low. So you need the sum up to a moment and its lowest value on the way, and both can be put together from two halves of the time.',
  ],
  asks: {
    views: { day: { type: 'grid', look: 'table', label: 'the book, moment by moment' }, line: { type: 'queue', label: 'line at the end, first one on the left' } },
    *steps({ calls }) {
      const book = Array(7).fill(''), write = (...which) => which.forEach((k) => { book[calls[k][1]] = noteOf(calls[k]) })
      const draw = (say, line, tone = {}, mark = {}) => ({ say, day: { rows: [book.slice(1)], top: range(1, 7).map(String), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((m) => [0, m - 1])])) }, line: { cells: line, tone: mark } })
      write(0)
      yield draw('The first note says: at moment 1 somebody was served. But nobody was there yet, so it means nothing.', [], { bad: [1] })
      write(1, 2, 3)
      yield draw('40 came at 2 and 70 at 4. At 5 the first one was served, and that was 40.', [70], { now: [5], pair: [2] }, { good: [0] })
      write(5)
      yield draw('A late note: at moment 3 somebody was served as well. So 3 served the 40, and 5 the 70. The line is empty.', [], { now: [3] })
      write(7)
      yield draw('Another correction: 90 came at moment 1. It takes the place of the old note there.', [70], { now: [1] })
      yield draw('Now 3 served the 90 and 5 the 40. In front at the end is 70.', [70], { pair: [1, 2], bad: [3, 5], good: [4] }, { good: [0] })
      yield draw('Asked for moment 2, only the notes up to 2 count. In front was 90.', [90, 40], { good: [1], gone: [3, 4, 5, 6] }, { good: [0] })
    },
  },
  hidden: [
    { name: 'A day with one moment', in: { moments: 1, calls: [['front', 1]] }, breaks: 'Code that needs at least one customer. The book is empty, so the answer is -1.' },
    { name: 'Served before anybody came', in: { moments: 4, calls: [['served', 1], ['came', 2, 7], ['front', 2], ['front', 1]] }, breaks: 'Counting every serving. At moment 1 nobody was there, so the 7 is not gone.', catches: ['Counts every serving'] },
    { name: 'Nobody there in the middle', in: { moments: 6, calls: [['came', 1, 5], ['served', 2], ['served', 3], ['came', 4, 8], ['came', 5, 9], ['front', 5]] }, breaks: 'Comparing only the totals. Three came and two were served, but one of the servings met an empty line, so two still wait.', catches: ['Counts every serving', 'Looks for an empty line only at the end'] },
    { name: 'Somebody came earlier', in: { moments: 5, calls: [['came', 2, 4], ['came', 4, 6], ['served', 5], ['front', 5], ['came', 1, 9], ['front', 5]] }, breaks: 'Keeping who was served. With the 9 at moment 1 the serving at 5 takes the 9, and the 4 stays in front.', catches: ['Keeps who was served when the note was written', 'Lines people up in the order of the notes'] },
    { name: 'Two notes for one moment', in: { moments: 3, calls: [['came', 2, 3], ['came', 2, 8], ['front', 3], ['served', 3], ['front', 3], ['served', 2], ['front', 2]] }, breaks: 'Adding a second note to the first. Only the 8 came at moment 2, and after it was served nobody is left.', catches: ['Adds a second note to the first one'] },
    { name: 'Asked just at the moment', in: { moments: 4, calls: [['came', 3, 5], ['front', 2], ['front', 3], ['served', 4], ['front', 3], ['front', 4]] }, breaks: 'Leaving out the moment itself. At 3 the 5 is already there, and at 4 it is already gone.', catches: ['Stops just before the moment'] },
    { name: 'A serving is struck out', in: { moments: 5, calls: [['came', 1, 2], ['came', 2, 6], ['served', 3], ['served', 4], ['front', 5], ['nothing', 3], ['front', 5], ['nothing', 1], ['front', 5]] }, breaks: 'Bringing back the customer of the struck note. Serving 4 then takes the 2, so the 6 is in front, and without the 2 nobody is.', catches: ['Keeps who was served when the note was written'] },
    { name: 'Everything backwards', in: { moments: 5, calls: [['served', 5], ['came', 4, 1], ['came', 3, 2], ['served', 2], ['came', 1, 3], ['front', 5], ['front', 3]] }, breaks: 'Trusting the order of the notes. The day was written down from the end, and 3 came first, 2 second, 1 last.', catches: ['Lines people up in the order of the notes', 'Keeps who was served when the note was written'] },
    { name: 'Customer 0 and a large one', in: { moments: 3, calls: [['came', 1, 0], ['front', 1], ['came', 2, MOST], ['served', 3], ['front', 2], ['front', 3]] }, breaks: 'Taking customer 0 for an empty place. The 0 is in front at moments 1 and 2.' },
    { name: 'A day played from the start', size: 1000, make: 'random', breaks: 'Any slip in joining two parts of the day. Here every second call is a question about some moment, with many empty lines on the way.', catches: ['Counts every serving', 'Looks for an empty line only at the end', 'Lines people up in the order of the notes', 'Keeps who was served when the note was written', 'Stops just before the moment'] },
    { name: 'Largest size, who is in front now', size: 100000, make: 'worst', breaks: 'Playing the day again. 50,000 questions about the last of 100,000 moments make 5 billion steps.', catches: ['play-again'] },
    { name: 'Largest size, idle hours filled later', size: 100000, make: (r, n) => {
      const q = Math.max(1, Math.floor(n / 5)), idle = range(1, q + 1), at = range(0, 2 * q + 1).map((t) => 2 * t - r.int(0, 1))
      return { moments: n, calls: [...idle.map((t) => ['served', at[t]]), ...idle.map((t) => ['came', at[q + t], t]), ...idle.flatMap((j) => [['came', at[q + 1 - j], q + j], ['front', n]]), ...Array(n - 4 * q).fill(['front', n])] }
    }, want: ({ calls, moments }) => calls.map(([verb], k) => (verb === 'front' ? Math.min((k + 1) >> 1, 2 * Math.floor(moments / 5)) : null)), breaks: 'Playing the day again, or counting every serving. 20,000 notes serve nobody at first, and one after the other a customer takes their place.', catches: ['play-again'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Playing the day again, or keeping what was found out before a correction. Every note can change all that comes after it.', catches: ['play-again'] },
  ],
  random(r, n = r.int(5, 12)) {
    const small = n <= 12, moments = small ? r.int(2, 6) : n
    return { moments, calls: r.list(n, (i) => {
      const verb = i === n - 1 ? 'front' : r.pick(small ? ['came', 'came', 'came', 'served', 'served', 'nothing', 'front', 'front', 'front'] : ['came', 'came', 'came', 'served', 'served', 'served', 'nothing', 'front', 'front', 'front', 'front']), time = r.int(1, moments)
      return verb === 'came' ? [verb, time, small ? r.int(1, 9) : r.int(0, MOST)] : [verb, time]
    }) }
  },
  worst: (n) => ({ moments: n, calls: range(0, n).map((i) => {
    const time = 1 + ((i * 48271 + ((i * i) % 65537)) % n)
    return i >= n >> 1 ? ['front', n] : (i * i + (i >> 3)) % 7 < 3 ? ['served', time] : ['came', time, i]
  }) }),

  approaches: [
    {
      id: 'play-again',
      name: 'Play the day again for each question',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls and n moments. A note is written in one step. But each question goes through the book from moment 1 on, and that is up to 100,000 steps.',
      idea: [
        'Keep the book as a list with one place for each moment. A correction only overwrites one place.',
        'For a question begin with an empty line and go through the book up to the moment that is asked for. Put people at the end, take the first one away when somebody was served, and skip a serving when the line is empty.',
        'Then look who is in front.',
      ],
      right: 'This does just what happened in the shop, one moment after the other, with the notes as they stand now. So it cannot be wrong, whatever was corrected before. Nothing is carried over from one question to the next.',
      use: 'For a short day, or when questions are rare. It also shows the whole line and not only its front.',
      views: { day: { type: 'grid', look: 'table', label: 'the book, moment by moment' }, line: { type: 'queue', label: 'line, first one on the left' } },
      *steps({ moments, calls }) {
        const book = Array(moments + 1).fill(''), out = []
        let asked = 0, written = 0
        const draw = (at, say, line = [], tone = {}, mark = {}) => ({ at, say, vars: {}, day: { rows: [book.slice(1)], top: range(1, moments + 1).map(String), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((m) => [0, m - 1])])) }, line: { cells: line, tone: mark } })
        yield draw('begin', 'The book has one place for each moment, and all are empty.')
        for (const call of calls) {
          const [verb, time] = call
          if (verb !== 'front') {
            const was = book[time]
            book[time] = noteOf(call)
            out.push(null)
            yield draw(verb, `Moment ${time}: ${verb === 'came' ? `${call[2]} came` : verb === 'served' ? 'somebody was served' : 'the note is struck out'}. ${was !== '' ? 'The old note is gone.' : written++ ? '' : 'Only this one place of the book changes.'}`.trim(), [], { now: [time] })
            continue
          }
          const line = [], on = (m) => m >= 1 && m <= time
          const play = (m) => { const x = book[m]; if (x === 'out') return line.length ? `${line.shift()} is served` : 'nobody is there to be served'; line.push(x); return `${x} comes` }
          if (!asked++) {
            yield draw('again', `Who is in front after moment ${time}? Begin with an empty line and play the book from moment 1.`, [], { pair: range(1, moments + 1).filter(on) })
            for (let m = 1; m <= time; m++) if (book[m] !== '') { const x = book[m], said = play(m); yield draw(x === 'out' ? 'leave' : 'join', `Moment ${m}: ${said}.`, line, { now: [m], gone: range(1, m) }, x === 'out' ? {} : { now: [line.length - 1] }) }
            out.push(line[0] ?? -1)
            yield draw('answer', line.length ? `That was moment ${time}. In front is ${line[0]}.` : `That was moment ${time}. The line is empty, so -1.`, line, { gone: range(1, time + 1) }, { good: line.length ? [0] : [] })
          } else {
            const marks = new Set(range(1, time + 1).flatMap((m) => (book[m] === '' ? [] : [book[m] === 'out' ? 'leave' : 'join']))), said = range(1, time + 1).filter((m) => book[m] !== '').map((m) => `${m}: ${play(m).replace('nobody is there to be served', 'nobody there')}`)
            out.push(line[0] ?? -1)
            const long = `Play it all again. ${said.join(', ')}. `
            yield draw(['again', ...marks, 'answer'], `${long.length < 130 ? long : `Play moments 1 to ${time} all over again. `}${line.length ? `In front: ${line[0]}.` : 'The line is empty: -1.'}`, line, { pair: range(1, time + 1) }, { good: line.length ? [0] : [] })
          }
        }
        yield draw([], `All is answered. ${asked === 1 ? 'The question' : `Each of the ${asked} questions`} went through the book from moment 1 on.`)
        return out
      },
      code: {
        python: `
class LineBook:
    def __init__(self, moments):
        self.book = [None] * (moments + 1)       #@ begin

    def came(self, time, customer):
        self.book[time] = customer               #@ came

    def served(self, time):
        self.book[time] = "out"                  #@ served

    def nothing(self, time):
        self.book[time] = None                   #@ nothing

    def front(self, time):
        line, first = [], 0                      #@ again
        for note in self.book[1:time + 1]:       #@ again
            if note is None:
                continue
            if note != "out":
                line.append(note)                #@ join
            elif first < len(line):              #@ leave
                first += 1                       #@ leave
        return line[first] if first < len(line) else -1   #@ answer
`,
        js: `
class LineBook {
  constructor(moments) {
    this.book = new Array(moments + 1).fill(null);   //@ begin
  }
  came(time, customer) {
    this.book[time] = customer;                  //@ came
  }
  served(time) {
    this.book[time] = 'out';                     //@ served
  }
  nothing(time) {
    this.book[time] = null;                      //@ nothing
  }
  front(time) {
    const line = [];                             //@ again
    let first = 0;                               //@ again
    for (let t = 1; t <= time; t++) {            //@ again
      const note = this.book[t];
      if (note === null) continue;
      if (note !== 'out') line.push(note);       //@ join
      else if (first < line.length) first++;     //@ leave
    }
    return first < line.length ? line[first] : -1;   //@ answer
  }
}
`,
        java: `
class LineBook {
  private static final int NOTHING = -1, OUT = -2;
  private final int[] book;

  LineBook(int moments) {
    book = new int[moments + 1];                 //@ begin
    java.util.Arrays.fill(book, NOTHING);        //@ begin
  }

  void came(int time, int customer) {
    book[time] = customer;                       //@ came
  }

  void served(int time) {
    book[time] = OUT;                            //@ served
  }

  void nothing(int time) {
    book[time] = NOTHING;                        //@ nothing
  }

  int front(int time) {
    int[] line = new int[time];                  //@ again
    int first = 0, size = 0;                     //@ again
    for (int t = 1; t <= time; t++) {            //@ again
      int note = book[t];
      if (note == NOTHING) continue;
      if (note != OUT) line[size++] = note;      //@ join
      else if (first < size) first++;            //@ leave
    }
    return first < size ? line[first] : -1;      //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LineBook {
  static constexpr int NOTHING = -1, OUT = -2;
  vector<int> book;

 public:
  LineBook(int moments) : book(moments + 1, NOTHING) {}   //@ begin

  void came(int time, int customer) {
    book[time] = customer;                       //@ came
  }

  void served(int time) {
    book[time] = OUT;                            //@ served
  }

  void nothing(int time) {
    book[time] = NOTHING;                        //@ nothing
  }

  int front(int time) {
    vector<int> line;                            //@ again
    size_t first = 0;                            //@ again
    for (int t = 1; t <= time; t++) {            //@ again
      int note = book[t];
      if (note == NOTHING) continue;
      if (note != OUT) line.push_back(note);     //@ join
      else if (first < line.size()) first++;     //@ leave
    }
    return first < line.size() ? line[first] : -1;   //@ answer
  }
};
`,
      },
    },
    {
      id: 'balance-in-a-tree',
      name: 'Keep the balance and its lowest point in a tree',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls and n moments. A note changes one leaf and the nodes above it, at most 17. A question walks up once and down once, so it touches about 35 nodes.',
      idea: [
        'Give +1 to everybody who comes and -1 to every serving, and add up along the day: the **balance**. If each serving found somebody, the balance would be the length of the line.',
        'A serving that finds nobody takes the balance lower than it ever was, by exactly 1. So the lowest balance so far says how many served nobody, and the length of the line is the balance minus its lowest point.',
        'Two stretches of time can be joined: the changes add up, and the lowest point is that of the first one, or the change of the first one plus the lowest of the second. So a tree over the moments keeps both, and also how many came.',
        'If k people came and the line has the length m, then k − m are gone. Walk down the tree to the one who came after them.',
      ],
      right: 'Look at one moment after the other. While somebody is in line, a serving makes line and balance shorter by 1, and the lowest point stays. If the line is empty, balance and lowest point are equal, and a serving lowers both, so their difference stays 0. Hence the difference is always the true length. In a line people leave in the order in which they came, so after k − m have left, the next one to have come is in front.',
      use: 'When the past can change and only numbers decide what happens now. The same two numbers help with brackets in a text that is being edited.',
      views: { day: { type: 'grid', look: 'table', label: 'book, balance, and its lowest point so far' } },
      *steps({ moments, calls }) {
        const book = Array(moments + 1).fill(''), out = []
        let size = 1, notes = 0, joined = false
        while (size <= moments) size *= 2
        const nodes = Math.log2(size)
        const draw = (at, say, tone = {}, vars = {}) => { const { balance, lowest } = curve(book); return { at, say, vars, day: { rows: [book.slice(1), balance, lowest], top: range(1, moments + 1).map(String), left: ['note', 'balance', 'lowest'], tone } } }
        const row = (r, a, b) => range(a, b + 1).map((m) => [r, m - 1])
        yield draw('begin', 'Somebody who comes lifts the balance by 1, a serving lowers it by 1. Below it stands its lowest point so far, 0 at the beginning.')
        for (const call of calls) {
          const [verb, time] = call
          if (verb !== 'front') {
            const before = curve(book).balance.at(-1)
            book[time] = noteOf(call)
            const { balance, lowest } = curve(book), by = balance.at(-1) - before
            out.push(null)
            const how = verb === 'came' ? `${call[2]} came at ${time}` : verb === 'served' ? `Somebody was served at ${time}` : `The note for ${time} is struck out`
            const newLow = verb === 'served' && lowest[time - 1] === balance[time - 1] && lowest[time - 1] < (lowest[time - 2] ?? 0)
            yield draw([verb, 'up'], `${how}. ${newLow ? 'The balance falls lower than ever before, so nobody was there.' : by ? `From there on the balance is ${Math.abs(by)} ${by > 0 ? 'higher' : 'lower'}.` : 'The balance stays as it is.'}${notes++ ? '' : ` In the tree only the ${nodes === 1 ? 'node' : `${nodes} nodes`} above moment ${time} change.`}`, { now: [[0, time - 1]], [by < 0 ? 'bad' : 'pair']: by ? row(1, time, moments) : [] })
            continue
          }
          const { balance, lowest } = curve(book), total = balance[time - 1], low = lowest[time - 1], length = total - low, came = range(1, time + 1).filter((m) => typeof book[m] === 'number'), gone = came.length - length
          const parts = []
          for (let i = time + size, wide = 1; i >= 1; i = Math.floor(i / 2), wide *= 2) if (wide === 1 || i % 2) { const at = wide === 1 ? i : i - 1; if (i > 1) parts.unshift([at * wide - size, at * wide - size + wide - 1]) }
          const facts = parts.map(([a, b]) => { const c = curve(['', ...range(Math.max(1, a), b + 1).map((m) => book[m])]); return `${Math.max(1, a) < b ? `${Math.max(1, a)} to ${b}` : b}: ${signed(c.balance.at(-1))}, ${signed(c.lowest.at(-1))}` })
          const join = `The tree has change and lowest point ready for whole stretches. ${facts.join('. ')}. Joined from left to right: ${signed(total)}, ${signed(low)}.`
          if (!joined && parts.length > 1 && parts[0][1] > 0 && join.length <= 170) { joined = true; yield draw('join', join, Object.fromEntries(['pair', 'kept', 'now'].map((t, k) => [t, parts.flatMap(([a, b], p) => (p % 3 === k ? row(0, Math.max(1, a), b) : []))]))) }
          yield draw('length', `Just after ${time}: the balance is ${signed(total)}, its lowest point was ${signed(low)}. So ${low ? `${-low} served nobody, and ` : ''}the line has ${signed(total)} − ${low ? `(${signed(low)})` : 0} = ${people(length)}.`, { now: [[1, time - 1], [2, time - 1]], gone: [0, 1, 2].flatMap((r) => row(r, time + 1, moments)) }, { total, low, length })
          if (!length) { out.push(-1); yield draw('nobody', 'The line is empty. The answer is -1.', { bad: [[1, time - 1], [2, time - 1]] }, { total, low, length }); continue }
          out.push(book[came[gone]])
          yield draw(['gone', 'down', 'answer'], `${came.length === 1 ? 'One person' : `${came.length} people`} came up to then and ${length === 1 ? 'one is' : `${length} are`} still there, so ${gone ? `${gone} ${gone === 1 ? 'is' : 'are'}` : 'nobody is'} gone. Go down the tree to the ${gone ? 'one who came next' : 'first one'}: ${book[came[gone]]}.`, { gone: came.slice(0, gone).map((m) => [0, m - 1]), good: [[0, came[gone] - 1]], pair: came.slice(gone + 1).map((m) => [0, m - 1]) }, { total, low, length })
        }
        yield draw([], `All is answered. No question played the day again: two numbers for each stretch of time were enough.`)
        return out
      },
      code: {
        python: `
class LineBook:
    def __init__(self, moments):
        self.size = 1
        while self.size <= moments:
            self.size *= 2
        self.total = [0] * (2 * self.size)       #@ begin
        self.lowest = [0] * (2 * self.size)      #@ begin
        self.arrived = [0] * (2 * self.size)     #@ begin
        self.customer = [-1] * self.size         #@ begin

    def note(self, time, change):
        i = time + self.size
        self.total[i], self.lowest[i] = change, min(0, change)
        self.arrived[i] = max(0, change)
        while i > 1:
            i //= 2
            a, b = 2 * i, 2 * i + 1
            self.total[i] = self.total[a] + self.total[b]             #@ up
            self.lowest[i] = min(self.lowest[a], self.total[a] + self.lowest[b])   #@ up
            self.arrived[i] = self.arrived[a] + self.arrived[b]       #@ up

    def came(self, time, customer):
        self.customer[time] = customer           #@ came
        self.note(time, 1)                       #@ came

    def served(self, time):
        self.note(time, -1)                      #@ served

    def nothing(self, time):
        self.note(time, 0)                       #@ nothing

    def front(self, time):
        i = time + self.size
        total, low, gone = self.total[i], self.lowest[i], self.arrived[i]
        while i > 1:
            if i % 2:
                low = min(self.lowest[i - 1], self.total[i - 1] + low)   #@ join
                total += self.total[i - 1]       #@ join
                gone += self.arrived[i - 1]
            i //= 2
        length = total - low                     #@ length
        if length == 0:
            return -1                            #@ nobody
        gone -= length                           #@ gone
        while i < self.size:
            i *= 2                               #@ down
            if gone >= self.arrived[i]:          #@ down
                gone -= self.arrived[i]
                i += 1
        return self.customer[i - self.size]      #@ answer
`,
        js: `
class LineBook {
  constructor(moments) {
    this.size = 1;
    while (this.size <= moments) this.size *= 2;
    this.total = new Int32Array(2 * this.size);      //@ begin
    this.lowest = new Int32Array(2 * this.size);     //@ begin
    this.arrived = new Int32Array(2 * this.size);    //@ begin
    this.customer = new Int32Array(this.size);       //@ begin
  }
  note(time, change) {
    const { total, lowest, arrived } = this;
    let i = time + this.size;
    total[i] = change;
    lowest[i] = Math.min(0, change);
    arrived[i] = Math.max(0, change);
    while (i > 1) {
      i >>= 1;
      const a = 2 * i, b = a + 1;
      total[i] = total[a] + total[b];                //@ up
      lowest[i] = Math.min(lowest[a], total[a] + lowest[b]);   //@ up
      arrived[i] = arrived[a] + arrived[b];          //@ up
    }
  }
  came(time, customer) {
    this.customer[time] = customer;                  //@ came
    this.note(time, 1);                              //@ came
  }
  served(time) {
    this.note(time, -1);                             //@ served
  }
  nothing(time) {
    this.note(time, 0);                              //@ nothing
  }
  front(time) {
    let i = time + this.size;
    let total = this.total[i], low = this.lowest[i], gone = this.arrived[i];
    while (i > 1) {
      if (i % 2) {
        low = Math.min(this.lowest[i - 1], this.total[i - 1] + low);   //@ join
        total += this.total[i - 1];                  //@ join
        gone += this.arrived[i - 1];
      }
      i >>= 1;
    }
    const length = total - low;                      //@ length
    if (length === 0) return -1;                     //@ nobody
    gone -= length;                                  //@ gone
    while (i < this.size) {
      i *= 2;                                        //@ down
      if (gone >= this.arrived[i]) {                 //@ down
        gone -= this.arrived[i];
        i++;
      }
    }
    return this.customer[i - this.size];             //@ answer
  }
}
`,
        java: `
class LineBook {
  private int size = 1;
  private final int[] total, lowest, arrived, customer;

  LineBook(int moments) {
    while (size <= moments) size *= 2;
    total = new int[2 * size];                       //@ begin
    lowest = new int[2 * size];                      //@ begin
    arrived = new int[2 * size];                     //@ begin
    customer = new int[size];                        //@ begin
  }

  private void note(int time, int change) {
    int i = time + size;
    total[i] = change;
    lowest[i] = Math.min(0, change);
    arrived[i] = Math.max(0, change);
    while (i > 1) {
      i /= 2;
      int a = 2 * i, b = a + 1;
      total[i] = total[a] + total[b];                //@ up
      lowest[i] = Math.min(lowest[a], total[a] + lowest[b]);   //@ up
      arrived[i] = arrived[a] + arrived[b];          //@ up
    }
  }

  void came(int time, int who) {
    customer[time] = who;                            //@ came
    note(time, 1);                                   //@ came
  }

  void served(int time) {
    note(time, -1);                                  //@ served
  }

  void nothing(int time) {
    note(time, 0);                                   //@ nothing
  }

  int front(int time) {
    int i = time + size, sum = total[i], low = lowest[i], gone = arrived[i];
    for (; i > 1; i /= 2) {
      if (i % 2 == 0) continue;
      low = Math.min(lowest[i - 1], total[i - 1] + low);   //@ join
      sum += total[i - 1];                           //@ join
      gone += arrived[i - 1];
    }
    int length = sum - low;                          //@ length
    if (length == 0) return -1;                      //@ nobody
    gone -= length;                                  //@ gone
    while (i < size) {
      i *= 2;                                        //@ down
      if (gone >= arrived[i]) gone -= arrived[i++];  //@ down
    }
    return customer[i - size];                       //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class LineBook {
  int size = 1;
  vector<int> total, lowest, arrived, customer;

  void note(int time, int change) {
    int i = time + size;
    total[i] = change;
    lowest[i] = min(0, change);
    arrived[i] = max(0, change);
    while (i > 1) {
      i /= 2;
      int a = 2 * i, b = a + 1;
      total[i] = total[a] + total[b];                //@ up
      lowest[i] = min(lowest[a], total[a] + lowest[b]);   //@ up
      arrived[i] = arrived[a] + arrived[b];          //@ up
    }
  }

 public:
  LineBook(int moments) {
    while (size <= moments) size *= 2;
    total = lowest = arrived = vector<int>(2 * size);   //@ begin
    customer = vector<int>(size);                    //@ begin
  }

  void came(int time, int who) {
    customer[time] = who;                            //@ came
    note(time, 1);                                   //@ came
  }

  void served(int time) {
    note(time, -1);                                  //@ served
  }

  void nothing(int time) {
    note(time, 0);                                   //@ nothing
  }

  int front(int time) {
    int i = time + size, sum = total[i], low = lowest[i], gone = arrived[i];
    for (; i > 1; i /= 2) {
      if (i % 2 == 0) continue;
      low = min(lowest[i - 1], total[i - 1] + low);  //@ join
      sum += total[i - 1];                           //@ join
      gone += arrived[i - 1];
    }
    int length = sum - low;                          //@ length
    if (length == 0) return -1;                      //@ nobody
    gone -= length;                                  //@ gone
    while (i < size) {
      i *= 2;                                        //@ down
      if (gone >= arrived[i]) gone -= arrived[i++];  //@ down
    }
    return customer[i - size];                       //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts every serving',
      js: `
class LineBook {
  constructor(moments) { this.book = new Array(moments + 1).fill(null); }
  came(time, customer) { this.book[time] = customer; }
  served(time) { this.book[time] = 'out'; }
  nothing(time) { this.book[time] = null; }
  front(time) {
    const people = [];
    let gone = 0;
    for (let t = 1; t <= time; t++) {
      if (this.book[t] === 'out') gone++;
      else if (this.book[t] !== null) people.push(this.book[t]);
    }
    return people[gone] ?? -1;
  }
}
`,
    },
    {
      name: 'Looks for an empty line only at the end',
      js: `
class LineBook {
  constructor(moments) { this.book = new Array(moments + 1).fill(null); }
  came(time, customer) { this.book[time] = customer; }
  served(time) { this.book[time] = 'out'; }
  nothing(time) { this.book[time] = null; }
  front(time) {
    const people = [];
    let gone = 0;
    for (let t = 1; t <= time; t++) {
      if (this.book[t] === 'out') gone++;
      else if (this.book[t] !== null) people.push(this.book[t]);
    }
    if (!people.length) return -1;
    return gone < people.length ? people[gone] : this.book[time] === null || this.book[time] === 'out' ? -1 : this.book[time];
  }
}
`,
    },
    {
      name: 'Lines people up in the order of the notes',
      js: `
class LineBook {
  constructor() { this.notes = new Map(); }
  write(time, note) { this.notes.delete(time); this.notes.set(time, note); }
  came(time, customer) { this.write(time, customer); }
  served(time) { this.write(time, 'out'); }
  nothing(time) { this.notes.delete(time); }
  front(time) {
    const line = [];
    for (const [t, note] of this.notes) {
      if (t > time) continue;
      if (note === 'out') line.shift(); else line.push(note);
    }
    return line[0] ?? -1;
  }
}
`,
    },
    {
      name: 'Keeps who was served when the note was written',
      js: `
class LineBook {
  constructor() { this.people = new Map(); this.servings = new Map(); }
  first(time) {
    let best = null;
    for (const [t, p] of this.people) if (t <= time && (p.left === null || p.left > time) && (best === null || t < best)) best = t;
    return best;
  }
  nothing(time) {
    this.people.delete(time);
    const who = this.servings.get(time);
    if (who) who.left = null;
    this.servings.delete(time);
  }
  came(time, customer) { this.nothing(time); this.people.set(time, { customer, left: null }); }
  served(time) {
    this.nothing(time);
    const t = this.first(time);
    if (t === null) return;
    const who = this.people.get(t);
    who.left = time;
    this.servings.set(time, who);
  }
  front(time) {
    const t = this.first(time);
    return t === null ? -1 : this.people.get(t).customer;
  }
}
`,
    },
    {
      name: 'Adds a second note to the first one',
      js: `
class LineBook {
  constructor(moments) { this.book = Array.from({ length: moments + 1 }, () => []); }
  came(time, customer) { this.book[time].push(customer); }
  served(time) { this.book[time].push('out'); }
  nothing(time) { this.book[time] = []; }
  front(time) {
    const line = [];
    for (let t = 1; t <= time; t++) for (const note of this.book[t]) if (note === 'out') line.shift(); else line.push(note);
    return line[0] ?? -1;
  }
}
`,
    },
    {
      name: 'Stops just before the moment',
      js: `
class LineBook {
  constructor(moments) { this.book = new Array(moments + 1).fill(null); }
  came(time, customer) { this.book[time] = customer; }
  served(time) { this.book[time] = 'out'; }
  nothing(time) { this.book[time] = null; }
  front(time) {
    const line = [];
    let first = 0;
    for (let t = 1; t < time; t++) {
      const note = this.book[t];
      if (note === 'out') first = Math.min(line.length, first + 1);
      else if (note !== null) line.push(note);
    }
    return line[first] ?? -1;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting servings that served nobody', text: 'It is tempting to say: three notes about serving, so three are gone. But a serving while the line is empty takes nobody away, and nobody makes up for it later. Whoever comes afterwards is still there.', wrong: 'Counts every serving', shows: { moments: 3, calls: [['served', 1], ['came', 3, 6], ['front', 3]] } },
    { title: 'Looking at the totals only', text: 'More servings than people means that the line is empty now, if nobody came last. But servings for nobody can also lie in the middle, and then the totals look harmless. The lowest point of the balance finds them all.', wrong: 'Looks for an empty line only at the end', shows: { moments: 4, calls: [['served', 1], ['came', 2, 6], ['came', 3, 7], ['front', 4]] } },
    { title: 'Undoing a note on its own', text: 'Giving the customer of a struck note back to the line is not enough. All servings after it took the person in front at their time, and that is now somebody else each time. Only the whole chain of moments tells.', wrong: 'Keeps who was served when the note was written', shows: { moments: 4, calls: [['came', 2, 5], ['served', 4], ['came', 1, 8], ['front', 4]] } },
    { title: 'Joining two halves with the wrong lowest point', text: 'The lowest point of two stretches is not the smaller of the two lowest points. The second stretch does not begin at 0 but where the first one ends, so add the change of the first one to it.' },
  ],
  questions: [
    { q: 'How is this different from undo?', a: 'Undo takes back the last change, and then the one before it. Here a note from long ago changes, and everything that came later stays, but happens in another way. Structures that can do that are called retroactive.' },
    { q: 'Would the same trick work for a stack?', a: 'Not quite. In a stack the newest one leaves first, so a count does not say who is on top. But the balance still helps: the one on top is the last who came at a moment after which the balance never fell below its value at that time. The same tree can search for that moment.' },
    { q: 'Why does the tree also count how many came?', a: 'The balance tells how long the line is, but not who is in it. With the number of arrivals in each stretch you can walk down from the top and find the fourth one who came, or the thousandth, in 17 steps.' },
    { q: 'Could I find out who was served at a given moment?', a: 'Yes. Ask for the front just before that moment. If it is -1, the serving met an empty line. Otherwise this is the one who was served.' },
    { q: 'What if the moments are not known in advance?', a: 'Use a balanced search tree with the moments as keys and keep the same three numbers in each node. New moments then fit in anywhere. Or, if all calls are known beforehand, sort their moments and number them.' },
  ],
  related: ['the-k-th-number-still-in-the-row', 'undo-and-redo', 'value-at-a-point-in-time', 'best-stretch-inside-a-range', 'links-that-come-and-go', 'stack-that-remembers-all-its-versions'],
}
