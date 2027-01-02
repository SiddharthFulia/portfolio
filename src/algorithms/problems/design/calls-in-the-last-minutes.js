const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LINE = { type: 'line', label: 'time in seconds, the band is what counts' }
// The band covers the last `span` seconds up to `now`. Two calls in one second share a dot.
const timeline = (all, span) => {
  const to = Math.max(...all.map(([, t]) => t), span)
  return (rang, now, tone = {}) => ({ from: 0, to, points: [...new Set(rang)], span: { counts: now === null ? [0, -1] : [Math.max(0, now - span + 1), now] }, tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, [...new Set(list)]])) })
}

export default {
  rank: 642,
  title: 'Calls in the last minutes',
  known: ['sliding window counter', 'ring of counters'],
  also: ['design hit counter', 'number of recent calls', 'rate limiter', 'hits in the last five minutes'],
  level: 'easy',
  sections: ['sliding-window', 'stacks-and-queues'],
  tags: ['design', 'queue', 'sliding window', 'remainders'],
  topics: ['queues'],
  about: 'A mountain rescue station wants to know how often the phone rang in the last five minutes, at any second of the day.',

  task: [
    'At a mountain rescue station a second person is called in when the phone rings too often. Build a class `CallLog(span)`. `ring(time)` says that somebody rang at second `time`. Several calls may come in the same second.',
    '`recent(time)` returns how many calls there were in the last `span` seconds, second `time` included. With `span` = 300 and `time` = 1000 these are the seconds 701 to 1000. The times of all calls of the class never go back, they stay equal or rise.',
  ],
  call: {
    kind: 'class',
    name: 'CallLog',
    takes: {
      span: { type: 'int', label: 'Seconds that count', min: 1, max: 300, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 20000, most: 12 },
    },
    does: { ring: { takes: { time: 'int' } }, recent: { takes: { time: 'int' }, gives: 'int' } },
    valid({ calls }) {
      const i = calls.findIndex(([, t], j) => j && t < calls[j - 1][1])
      if (i > 0) return `After second ${calls[i - 1][1]} comes ${calls[i][1]}. The time cannot go back.`
    },
  },
  examples: [
    { in: { span: 6, calls: [['ring', 3], ['ring', 3], ['ring', 5], ['recent', 6], ['ring', 9], ['recent', 9], ['recent', 12], ['ring', 17], ['recent', 17]] }, out: [null, null, null, 3, null, 2, 1, null, 1], why: 'At second 9 the seconds 4 to 9 count, so both calls of second 3 are too old by now. At 12 only the 9 is left, at 17 only the 17.' },
    { in: { span: 1, calls: [['ring', 4], ['ring', 4], ['recent', 4], ['recent', 5]] }, out: [null, null, 2, 0], why: 'Only the present second counts. One second later nobody has rung.' },
    { in: { span: 4, calls: [['recent', 0], ['ring', 0], ['ring', 1], ['ring', 3], ['recent', 3], ['recent', 4], ['recent', 8]] }, out: [0, null, null, null, 3, 2, 0], why: 'At second 4 the call of second 0 is just too old. At 8 all of them are.' },
  ],
  limits: [
    { is: 'Up to 20,000 calls of the class', so: 'If every question goes through all calls so far, that comes to 100 million looks.' },
    { is: 'A `span` of 1 to 300 seconds', so: 'There are never more than 300 different seconds that count, however often the phone rings.' },
    { is: 'Seconds from 0 to 1,000,000,000, never going back', so: 'A list with a place for each second would be far too long.' },
  ],
  hints: [
    'At second 9 a call is too old to count. Can it ever count again later?',
    'So you may forget it for good. In which order do the calls become too old, and at which end do new ones come in?',
    'If the phone rings a million times in one second, do you have to keep a million times? How many numbers are enough for 300 seconds, and which place is free again when a new second begins?',
  ],
  asks: {
    views: { time: LINE, rang: { type: 'row', label: 'the seconds at which somebody rang', index: false } },
    *steps({ span, calls }) {
      const all = [3, 3, 5, 9, 17], line = timeline(calls, span)
      const draw = (say, n, now, tone = {}, vars = {}) => ({ say, vars, time: line(all.slice(0, n), now, Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => all[i])]))), rang: { cells: all.slice(0, n), tone } })
      yield draw('The phone rang twice at second 3 and once at second 5.', 3, null)
      yield draw('recent 6 asks for the last 6 seconds, and these are 1 to 6. All 3 calls lie in there.', 3, 6, { good: [0, 1, 2] }, { answer: 3 })
      yield draw('At second 9 it rings again. recent 9 counts the seconds 4 to 9, so the answer is 2.', 4, 9, { good: [2, 3], bad: [0, 1] }, { answer: 2 })
      yield draw('The calls of second 3 are 6 seconds old, and that is just too old.', 4, 9, { bad: [0, 1] })
      yield draw('recent 12 returns 1. Nobody has rung in the meantime, but the band has moved on.', 4, 12, { good: [3], gone: [0, 1, 2] }, { answer: 1 })
      yield draw('After a long pause it rings at 17. recent 17 counts the seconds 12 to 17 and returns 1.', 5, 17, { good: [4], gone: [0, 1, 2, 3] }, { answer: 1 })
    },
  },
  hidden: [
    { name: 'It never rings', in: { span: 5, calls: [['recent', 0], ['recent', 100]] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Just inside and just outside', in: { span: 5, calls: [['ring', 10], ['recent', 14], ['recent', 15]] }, breaks: 'Code that adds all counters, also those that are out of date.', catches: ['Counts a call that is exactly one span ago', 'Adds all counters, also those that are out of date'] },
    { name: 'Many in one second', in: { span: 3, calls: [['ring', 7], ['ring', 7], ['ring', 7], ['ring', 7], ['recent', 7], ['recent', 9], ['recent', 10]] }, breaks: 'Code that takes only one old call off for each question.', catches: ['Counts a call that is exactly one span ago', 'Takes only one old call off for each question', 'Adds all counters, also those that are out of date'] },
    { name: 'One in every second', in: { span: 3, calls: [['ring', 1], ['ring', 2], ['ring', 3], ['ring', 4], ['ring', 5], ['recent', 5], ['ring', 6], ['recent', 7]] }, breaks: 'Code that goes on counting on top of an old second.', catches: ['Counts a call that is exactly one span ago', 'Takes only one old call off for each question', 'Adds all counters, also those that are out of date', 'Goes on counting on top of an old second'] },
    { name: 'A pause of exactly one span', in: { span: 4, calls: [['ring', 2], ['ring', 6], ['recent', 6], ['ring', 10], ['recent', 13]] }, breaks: 'Code that counts a call that is exactly one span ago.', catches: ['Counts a call that is exactly one span ago', 'Goes on counting on top of an old second'] },
    { name: 'A long pause', in: { span: 6, calls: [['ring', 1], ['ring', 2], ['ring', 4], ['recent', 50], ['ring', 50], ['recent', 53]] }, breaks: 'Code that takes only one old call off for each question, or that goes on counting on top of an old second.', catches: ['Takes only one old call off for each question', 'Adds all counters, also those that are out of date', 'Goes on counting on top of an old second'] },
    { name: 'Second 0', in: { span: 2, calls: [['ring', 0], ['ring', 0], ['recent', 0], ['recent', 1], ['recent', 2]] }, breaks: 'Code that adds all counters, also those that are out of date.', catches: ['Counts a call that is exactly one span ago', 'Takes only one old call off for each question', 'Adds all counters, also those that are out of date'] },
    { name: 'Five minutes, late in time', in: { span: 300, calls: [['ring', 999999700], ['ring', 999999701], ['ring', 999999999], ['recent', 1000000000], ['ring', 1000000000], ['recent', 1000000000]] }, breaks: 'Code that counts a call that is exactly one span ago, or that goes on counting on top of an old second.', catches: ['Counts a call that is exactly one span ago', 'Adds all counters, also those that are out of date', 'Goes on counting on top of an old second'] },
    { name: 'A question before the first call', in: { span: 1, calls: [['recent', 0]] }, breaks: 'Code that looks at the oldest call before there is one.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that takes only one old call off for each question.', catches: ['Counts a call that is exactly one span ago', 'Takes only one old call off for each question', 'Adds all counters, also those that are out of date', 'Goes on counting on top of an old second'], near: ['count-all-each-time: python'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that counts a call that is exactly one span ago, or that takes only one old call off for each question.', catches: ['Counts a call that is exactly one span ago', 'Takes only one old call off for each question', 'Goes on counting on top of an old second'], near: ['count-all-each-time: python'] },
  ],
  random(r, n = r.int(4, 11)) {
    let t = r.int(0, 3)
    const big = n > 11, span = big ? r.int(150, 300) : r.int(2, 7)
    return { span, calls: r.list(n, () => { t += big ? r.pick([0, 0, 1, 2, 3, 9]) : r.pick([0, 0, 1, 1, 2, 3, 4]); return [r.chance(0.6) ? 'ring' : 'recent', t] }) }
  },
  worst: (n) => ({ span: 300, calls: Array.from({ length: n }, (_, i) => [i % 2 ? 'recent' : 'ring', i >> 3]) }),

  approaches: [
    {
      id: 'count-all-each-time',
      name: 'Look at all calls each time',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls of the class in total. `ring` is quick. The slow one is `recent`: it looks at every phone call since the morning, although nearly all of them have long been too old.',
      idea: 'Write down the second of every phone call. When somebody asks at second t, go through the whole list and count the entries that are larger than t − span.',
      right: 'The second t − span itself no longer counts, the one after it is the first that does. Nobody has rung later than t, because the time never goes back. So all entries larger than t − span are just the calls in the last seconds.',
      use: 'If there are few phone calls, or if you want to ask about earlier times later on. For that you need the whole list anyway, and you must also leave out the calls that came after t.',
      views: { time: LINE, rang: { type: 'row', label: 'every call that ever came', index: false } },
      *steps({ span, calls }) {
        const rang = [], out = [], line = timeline(calls, span)
        yield { at: 'begin', say: `The list is empty. When somebody asks at a second t, the seconds from t − ${span - 1} to t count.`, vars: { span }, time: line([], null), rang: { cells: [] } }
        for (const [verb, t] of calls) {
          if (verb === 'ring') {
            rang.push(t)
            out.push(null)
            yield { at: 'ring', say: `ring ${t}: write ${t} at the end of the list.`, vars: {}, time: line(rang, null, { now: [t] }), rang: { cells: rang, tone: { now: [rang.length - 1] } } }
            continue
          }
          const good = range(0, rang.length).filter((i) => rang[i] > t - span), bad = range(0, rang.length).filter((i) => rang[i] <= t - span)
          out.push(good.length)
          yield { at: 'recent', say: rang.length ? `recent ${t}: which are larger than ${t} − ${span} = ${t - span}? Look at ${rang.length === 1 ? 'the only entry' : rang.length === 2 ? 'both entries' : `all ${rang.length} entries`}. ${!bad.length ? (rang.length > 1 ? `${rang.length === 2 ? 'Both' : 'All of them'} count` : 'It counts') : !good.length ? (rang.length > 1 ? `${rang.length === 2 ? 'Both' : 'All of them'} are too old` : 'It is too old') : `${good.length} ${good.length === 1 ? 'counts' : 'count'}, ${bad.length} ${bad.length === 1 ? 'is' : 'are'} too old`}.` : `recent ${t}: the list is empty, so the answer is 0.`, vars: { looked: rang.length, answer: good.length }, time: line(rang, t, { good: good.map((i) => rang[i]), bad: bad.map((i) => rang[i]) }), rang: { cells: rang, tone: { good, bad } } }
        }
        return out
      },
      code: {
        python: `
class CallLog:
    def __init__(self, span):
        self.span = span                            #@ begin
        self.times = []                             #@ begin

    def ring(self, time):
        self.times.append(time)                     #@ ring

    def recent(self, time):
        return sum(t > time - self.span for t in self.times)   #@ recent
`,
        js: `
class CallLog {
  constructor(span) {
    this.span = span;                               //@ begin
    this.times = [];                                //@ begin
  }
  ring(time) {
    this.times.push(time);                          //@ ring
  }
  recent(time) {
    let count = 0;
    for (const t of this.times) {                   //@ recent
      if (t > time - this.span) count++;            //@ recent
    }
    return count;
  }
}
`,
        java: `
import java.util.*;

class CallLog {
  private final int span;
  private final List<Integer> times = new ArrayList<>();   //@ begin

  CallLog(int span) {
    this.span = span;                               //@ begin
  }

  void ring(int time) {
    times.add(time);                                //@ ring
  }

  int recent(int time) {
    int count = 0;
    for (int t : times) {                           //@ recent
      if (t > time - span) count++;                 //@ recent
    }
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class CallLog {
  int span;
  vector<int> times;                                //@ begin

 public:
  CallLog(int span) : span(span) {}                 //@ begin

  void ring(int time) {
    times.push_back(time);                          //@ ring
  }

  int recent(int time) {
    int count = 0;
    for (int t : times) {                           //@ recent
      if (t > time - span) count++;                 //@ recent
    }
    return count;
  }
};
`,
      },
    },
    {
      id: 'queue-without-the-old',
      name: 'A queue that lets the old calls go',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls of the class in total. One question may throw away many entries, but every phone call comes in once and goes out once. The queue holds only what still counts, on a busy day that can be a lot.',
      idea: [
        'The list only gets longer because nothing is thrown away. But the time never goes back, so a call that is too old now stays too old for ever. Nobody will miss it.',
        'The oldest call was written down first, so it stands in front. When somebody asks, take calls off the front as long as they are too old. What is left are exactly the calls that count, and the answer is their number.',
      ],
      right: 'The times rise from the front of the queue to the back. So if the one in front still counts, all others do too, and you can stop. What was taken off lies at or before t − span, and for every later question that border is no smaller.',
      use: 'When the exact times are needed, for instance to say when the next call will drop out. It is the shortest quick way.',
      views: { time: LINE, queue: { type: 'queue', label: 'calls that are not forgotten yet' } },
      *steps({ span, calls }) {
        const queue = [], rang = [], out = [], line = timeline(calls, span)
        let gone = 0
        const left = () => rang.slice(0, gone).filter((t) => !queue.includes(t))
        yield { at: 'begin', say: 'An empty queue. New calls join at the back, the oldest one stands in front.', vars: { span }, time: line([], null), queue: { cells: [] } }
        for (const [verb, t] of calls) {
          if (verb === 'ring') {
            queue.push(t); rang.push(t)
            out.push(null)
            yield { at: 'ring', say: `ring ${t}: ${t} joins at the back.`, vars: {}, time: line(rang, null, { now: [t], gone: left() }), queue: { cells: queue, tone: { now: [queue.length - 1] } } }
            continue
          }
          const n = queue.filter((x) => x <= t - span).length
          if (n) {
            yield { at: ['drop', 'leave'], say: `recent ${t}: ${n === 1 ? `the ${queue[0]} in front is` : `the first ${n} are`} not larger than ${t} − ${span} = ${t - span}. Too old now means too old for ever, so ${n === 1 ? 'it leaves' : 'they leave'}.`, vars: {}, time: line(rang, t, { bad: queue.slice(0, n), gone: left() }), queue: { cells: queue, tone: { bad: range(0, n) } } }
            queue.splice(0, n)
            gone += n
          }
          out.push(queue.length)
          yield { at: n ? 'answer' : ['drop', 'answer'], say: `${n ? '' : `recent ${t}: `}${queue.length ? `${n ? 'Now the' : 'the'} ${queue[0]} is in front, and it still counts. ${queue.length === 1 ? 'Nothing is behind it: the answer is 1' : `So do all behind it: the answer is ${queue.length}`}` : `the queue is empty${n ? ' now' : ''}, the answer is 0`}.`, vars: { answer: queue.length }, time: line(rang, t, { good: queue, gone: left() }), queue: { cells: queue, tone: { good: range(0, queue.length) } } }
        }
        return out
      },
      code: {
        python: `
from collections import deque

class CallLog:
    def __init__(self, span):
        self.span = span                            #@ begin
        self.times = deque()                        #@ begin

    def ring(self, time):
        self.times.append(time)                     #@ ring

    def recent(self, time):
        while self.times and self.times[0] <= time - self.span:   #@ drop
            self.times.popleft() #@ leave
        return len(self.times)                      #@ answer
`,
        js: `
class CallLog {
  constructor(span) {
    this.span = span;                               //@ begin
    this.times = [];                                //@ begin
    this.front = 0;                                 //@ begin
  }
  ring(time) {
    this.times.push(time);                          //@ ring
  }
  recent(time) {
    while (this.times[this.front] <= time - this.span) this.front++; //@ drop leave
    if (this.front > 1000 && this.front * 2 > this.times.length) {
      this.times = this.times.slice(this.front);    // gives the memory back
      this.front = 0;
    }
    return this.times.length - this.front;          //@ answer
  }
}
`,
        java: `
import java.util.*;

class CallLog {
  private final int span;
  private final Deque<Integer> times = new ArrayDeque<>();   //@ begin

  CallLog(int span) {
    this.span = span;                               //@ begin
  }

  void ring(int time) {
    times.addLast(time);                            //@ ring
  }

  int recent(int time) {
    while (!times.isEmpty() && times.peekFirst() <= time - span) {   //@ drop
      times.removeFirst(); //@ leave
    }
    return times.size();                            //@ answer
  }
}
`,
        cpp: `
#include <queue>
using namespace std;

class CallLog {
  int span;
  queue<int> times;                                 //@ begin

 public:
  CallLog(int span) : span(span) {}                 //@ begin

  void ring(int time) {
    times.push(time);                               //@ ring
  }

  int recent(int time) {
    while (!times.empty() && times.front() <= time - span) {   //@ drop
      times.pop(); //@ leave
    }
    return times.size();                            //@ answer
  }
};
`,
      },
    },
    {
      id: 'counters-in-a-ring',
      name: 'One counter per second, used again and again',
      time: 'O(n · s)', space: 'O(s)', growth: false,
      cost: 'With s seconds that count, at most 300. `ring` changes one counter, `recent` adds up all s of them. The memory stays the same, also if the phone rings a million times in a minute.',
      idea: [
        'For the answer it does not matter which calls came, only how many in each second. And only `span` different seconds can count at the same time. So that many counters are enough.',
        'Second t gets the counter with the number t mod span, the remainder after dividing. So the seconds go round the counters in turn. After `span` seconds the same counter comes up again, and what was counted there is just too old then.',
        'So nothing has to be thrown away. Beside each counter stands the second it was used for. If a call finds an older second there, it writes over it and begins at 0. `recent` adds only the counters whose second still counts.',
      ],
      right: 'Two different seconds that share a counter are at least `span` apart. If the later one is there, the earlier one no longer counts, so writing over it loses nothing that is needed. And a counter that nobody has written over for a long time is recognised by its second.',
      use: 'If a great many calls come in, for example on a server that lets nobody in more than a hundred times a minute. If few come, the queue is quicker.',
      views: { time: LINE, ring: { type: 'grid', label: 'one counter for each remainder' } },
      *steps({ span, calls }) {
        const second = Array(span).fill(null), count = Array(span).fill(0), rang = [], out = [], line = timeline(calls, span)
        const both = (list) => list.flatMap((i) => [[0, i], [1, i]])
        const ring = (tone = {}) => ({ rows: [second, count], top: range(0, span), left: ['second', 'calls'], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, both(list)])) })
        yield { at: 'begin', say: `${span} counters are enough, because only ${span} seconds count at a time. Second t uses the counter t mod ${span}.`, vars: { span }, time: line([], null), ring: ring() }
        for (const [verb, t] of calls) {
          if (verb === 'ring') {
            const i = t % span, old = second[i]
            rang.push(t)
            out.push(null)
            if (old !== t) { second[i] = t; count[i] = 0 }
            count[i]++
            yield { at: old === t ? ['place', 'count'] : ['place', 'over', 'count'], say: `ring ${t}: ${t} mod ${span} = ${i}. ${old === t ? `Second ${t} is there already, so count one more.` : old === null ? `Counter ${i} is new. It belongs to second ${t} now and shows 1.` : `Counter ${i} still tells of second ${old}, that is at least ${span} seconds ago. Write over it and begin at 1.`}`, vars: { i }, time: line(rang, null, { now: [t], gone: rang.filter((x) => !second.includes(x)) }), ring: ring({ now: [i] }) }
            continue
          }
          const used = range(0, span).filter((i) => second[i] !== null), good = used.filter((i) => second[i] > t - span), bad = used.filter((i) => second[i] <= t - span), sum = good.reduce((s, i) => s + count[i], 0)
          out.push(sum)
          yield { at: good.length ? ['recent', 'add'] : 'recent', say: `recent ${t}: ${used.length ? `add the counters whose second is larger than ${t - span}. ${bad.length ? `${bad.length === 1 ? `Second ${second[bad[0]]} is` : `${bad.length} counters are`} out of date and left out. ` : ''}` : 'no counter was used yet. '}The answer is ${sum}.`, vars: { answer: sum }, time: line(rang, t, { good: rang.filter((x) => x > t - span), bad: bad.map((i) => second[i]), gone: rang.filter((x) => !second.includes(x)) }), ring: ring({ good, bad }) }
        }
        return out
      },
      code: {
        python: `
class CallLog:
    def __init__(self, span):
        self.span = span
        self.second = [-1] * span                   #@ begin
        self.calls = [0] * span                     #@ begin

    def ring(self, time):
        i = time % self.span                        #@ place
        if self.second[i] != time:
            self.second[i] = time                   #@ over
            self.calls[i] = 0                       #@ over
        self.calls[i] += 1                          #@ count

    def recent(self, time):
        total = 0
        for second, calls in zip(self.second, self.calls):   #@ recent
            if second > time - self.span:           #@ recent
                total += calls #@ add
        return total
`,
        js: `
class CallLog {
  constructor(span) {
    this.span = span;
    this.second = Array(span).fill(-1);             //@ begin
    this.calls = Array(span).fill(0);               //@ begin
  }
  ring(time) {
    const i = time % this.span;                     //@ place
    if (this.second[i] !== time) {
      this.second[i] = time;                        //@ over
      this.calls[i] = 0;                            //@ over
    }
    this.calls[i]++;                                //@ count
  }
  recent(time) {
    let total = 0;
    for (let i = 0; i < this.span; i++) {           //@ recent
      if (this.second[i] > time - this.span) total += this.calls[i]; //@ recent add
    }
    return total;
  }
}
`,
        java: `
import java.util.*;

class CallLog {
  private final int span;
  private final int[] second, calls;                //@ begin

  CallLog(int span) {
    this.span = span;
    second = new int[span];                         //@ begin
    calls = new int[span];                          //@ begin
    Arrays.fill(second, -1);                        //@ begin
  }

  void ring(int time) {
    int i = time % span;                            //@ place
    if (second[i] != time) {
      second[i] = time;                             //@ over
      calls[i] = 0;                                 //@ over
    }
    calls[i]++;                                     //@ count
  }

  int recent(int time) {
    int total = 0;
    for (int i = 0; i < span; i++) {                //@ recent
      if (second[i] > time - span) total += calls[i]; //@ recent add
    }
    return total;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class CallLog {
  int span;
  vector<int> second, calls;                        //@ begin

 public:
  CallLog(int span) : span(span), second(span, -1), calls(span, 0) {}   //@ begin

  void ring(int time) {
    int i = time % span;                            //@ place
    if (second[i] != time) {
      second[i] = time;                             //@ over
      calls[i] = 0;                                 //@ over
    }
    calls[i]++;                                     //@ count
  }

  int recent(int time) {
    int total = 0;
    for (int i = 0; i < span; i++) {                //@ recent
      if (second[i] > time - span) total += calls[i]; //@ recent add
    }
    return total;
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a call that is exactly one span ago',
      js: `
class CallLog {
  constructor(span) { this.span = span; this.times = []; }
  ring(time) { this.times.push(time); }
  recent(time) { return this.times.filter((t) => t >= time - this.span).length; }
}
`,
    },
    {
      name: 'Takes only one old call off for each question',
      js: `
class CallLog {
  constructor(span) { this.span = span; this.times = []; }
  ring(time) { this.times.push(time); }
  recent(time) {
    if (this.times.length && this.times[0] <= time - this.span) this.times.shift();
    return this.times.length;
  }
}
`,
    },
    {
      name: 'Adds all counters, also those that are out of date',
      js: `
class CallLog {
  constructor(span) { this.span = span; this.second = Array(span).fill(-1); this.count = Array(span).fill(0); }
  ring(time) {
    const i = time % this.span;
    if (this.second[i] !== time) { this.second[i] = time; this.count[i] = 0; }
    this.count[i]++;
  }
  recent(time) { return this.count.reduce((a, b) => a + b, 0); }
}
`,
    },
    {
      name: 'Goes on counting on top of an old second',
      js: `
class CallLog {
  constructor(span) { this.span = span; this.second = Array(span).fill(-1); this.count = Array(span).fill(0); }
  ring(time) {
    const i = time % this.span;
    this.second[i] = time;
    this.count[i]++;
  }
  recent(time) {
    let total = 0;
    for (let i = 0; i < this.span; i++) if (this.second[i] > time - this.span) total += this.count[i];
    return total;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'One second too many', text: 'The last 6 seconds up to second 9 are 4, 5, 6, 7, 8 and 9. Second 3 = 9 − 6 is the seventh. So what is not larger than t − span is too old.', wrong: 'Counts a call that is exactly one span ago', shows: { span: 6, calls: [['ring', 3], ['recent', 9]] } },
    { title: 'Taking off only one', text: 'Between two questions many calls can get too old. Take them off the front in a loop until the first one still counts.', wrong: 'Takes only one old call off for each question', shows: { span: 2, calls: [['ring', 1], ['ring', 1], ['recent', 5]] } },
    { title: 'Trusting an old counter', text: 'A counter is written over only when its turn comes and somebody rings in just that second. After a pause it still shows an old number. The second beside it tells whether it counts.', wrong: 'Adds all counters, also those that are out of date', shows: { span: 3, calls: [['ring', 1], ['recent', 8]] } },
    { title: 'Not beginning at 0 again', text: 'Seconds 3 and 9 share a counter when 6 seconds count. If the 9 only adds one, the calls of second 3 come back to life.', wrong: 'Goes on counting on top of an old second', shows: { span: 6, calls: [['ring', 3], ['ring', 9], ['recent', 9]] } },
  ],
  questions: [
    { q: 'Which is better, the queue or the counters?', a: 'It depends on how much comes in. With a few calls a minute the queue holds a handful of times and answers at once. With thousands in a second it holds millions of entries, while the 300 counters stay 300 counters.' },
    { q: 'Can `recent` do without adding up all counters?', a: 'Yes, keep a total beside them. When the time moves on from second a to second b, take the counters of the seconds a + 1 to b off the total and clear them. After a long pause `span` counters are enough. That helps if questions come much more often than new seconds.' },
    { q: 'Why does a remainder make a ring out of a list?', a: 'With 6 counters the seconds 0 to 5 use the places 0 to 5, second 6 has the remainder 0 and begins again in front, and so on. So the last place is followed by the first, just as on the face of a clock.' },
    { q: 'What has this to do with limiting requests?', a: 'A server that allows each visitor 100 requests a minute keeps such a class for each of them. Before it answers, it asks for the recent number. If that is 100 already, the visitor has to wait.' },
    { q: 'What if the times do not come in order?', a: 'Then the queue is no longer sorted, and looking at its front is not enough. The counters still work for calls that are a little late, as long as their second has not been written over yet.' },
  ],
  related: ['average-of-the-last-k', 'queue-in-a-ring', 'queue-that-knows-its-maximum', 'value-at-a-point-in-time'],
}
