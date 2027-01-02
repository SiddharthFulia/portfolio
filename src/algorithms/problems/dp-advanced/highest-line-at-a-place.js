const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const stretch = (a, b) => (a === b ? `place ${a}` : `places ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const NAMES = 'ABCDEFGH'
const over = (beam, place) => beam.start + beam.climb * place
const level = (beam, place) => (over(beam, place) < 0 ? 'under the floor' : `at ${over(beam, place)}`)
const looks = (beam) => `starts at ${beam.start} and ${beam.climb > 0 ? `climbs by ${beam.climb} with each place` : beam.climb < 0 ? `falls by ${-beam.climb} with each place` : 'stays level'}`
const beamsOf = (calls) => calls.filter(([verb]) => verb === 'beam').map(([, start, climb], i) => ({ name: NAMES[i], start, climb }))
// The valley from the side: the floor, a line for each beam, and dots where something is measured.
const VALLEY = { type: 'plane', label: 'the valley from the side' }
const valley = (last, beams, tone = {}, dots = []) => {
  const points = [[0, 0], [last, 0]], lines = [[0, 1, 'gone']], marks = {}
  for (const beam of beams) {
    const end = beam.climb < 0 ? Math.min(last, Math.floor(beam.start / -beam.climb)) : last
    points.push([0, beam.start], [end, over(beam, end)])
    if (end) lines.push([points.length - 2, points.length - 1, tone[beam.name]])
  }
  for (const [beam, place, look] of dots) if (over(beam, place) >= 0) { points.push([place, over(beam, place)]); (marks[look] ??= []).push(points.length - 1) }
  return { points, lines, tone: marks }
}
const strip = (last, cells, tone = {}) => ({ rows: [cells], top: range(1, last), tone: Object.fromEntries(Object.entries(tone).map(([look, places]) => [look, places.map((p) => [0, p - 1])])) })

export default {
  rank: 750,
  title: 'Highest line at a place',
  known: ['Li Chao tree', 'convex hull trick'],
  also: ['maximum of lines at x', 'line container', 'add a line, ask for the maximum'],
  level: 'hard',
  sections: ['geometry'],
  tags: ['segment tree', 'hull trick', 'geometry', 'divide and conquer', 'design'],
  topics: ['segment-trees'],
  about: 'Beams of light cross a valley, and more are switched on all the time. How high is the highest one over a given place?',

  task: [
    'For a light show, lamps are fixed to a rock wall. Each one sends a straight beam to the right, across a valley. On the floor of the valley the places 1, 2, 3 and so on up to `last` are marked, and the wall stands at 0. The show goes on for hours, and again and again the pilot of a drone asks how high the light reaches over a place.',
    'Write a class `LightShow` that starts with the number `last`. `beam(start, climb)` switches on a beam that leaves the wall at the height `start` and gains `climb` in height with each place. If `climb` is negative it falls, and it ends at the floor. `highest(place)` returns the height of the highest beam over this place. The floor has the height 0, so without any beam there the answer is 0.',
  ],
  call: {
    kind: 'class',
    name: 'LightShow',
    takes: {
      last: { type: 'int', label: 'Last place', min: 1, max: 100000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -1000, max: 1000000, least: 1, upTo: 20000, most: 8 },
    },
    does: { beam: { takes: { start: 'int', climb: 'int' } }, highest: { takes: { place: 'int' }, gives: 'int' } },
    valid({ last, calls }) {
      for (const [verb, a, b] of calls) {
        if (verb === 'beam' && a < 0) return 'Calls: a beam starts at height 0 or higher.'
        if (verb === 'beam' && b > 1000) return 'Calls: a beam climbs by at most 1000 with each place.'
        if (verb === 'highest' && (a < 1 || a > last)) return `Calls: the places go from 1 to ${last}.`
      }
      return undefined
    },
  },
  examples: [
    { in: { last: 7, calls: [['beam', 7, -1], ['highest', 5], ['beam', 0, 1], ['highest', 5], ['beam', 5, 0], ['highest', 1], ['highest', 3], ['highest', 7]] }, out: [null, 2, null, 5, null, 6, 5, 7], why: 'Over place 5 the first beam has come down to 2, and the second one has climbed to 5. In the end each of the three is the highest somewhere: the first over place 1, the third over place 3, the second over place 7.' },
    { in: { last: 4, calls: [['highest', 2], ['beam', 2, -1], ['highest', 1], ['highest', 4]] }, out: [0, null, 1, 0], why: 'At first there is no light at all. The beam meets the floor at place 2 and never gets to place 4.' },
    { in: { last: 3, calls: [['beam', 2, 0], ['beam', 0, 1], ['highest', 2], ['highest', 3]] }, out: [null, null, 2, 3], why: 'Over place 2 both beams are at 2. After that the second one is higher.' },
  ],
  limits: [
    { is: '1 to 100,000 places', met: ({ last }) => last === 100000 },
    { is: '1 to 20,000 calls', so: 'With 10,000 beams and 10,000 questions, looking at every beam each time makes 100 million heights.' },
    { is: '`start` from 0 to 1,000,000 and `climb` from -1,000 to 1,000', so: 'No beam gets higher than 101,000,000. 32 bits are enough.', met: ({ calls }) => calls.some(([verb, a]) => verb === 'beam' && a === 1000000) && calls.some(([verb, , b]) => verb === 'beam' && b === 1000) && calls.some(([verb, , b]) => verb === 'beam' && b === -1000) },
  ],
  hints: [
    'Take only two beams. How often can they cross? What does this say about the places where the first one is higher?',
    'Compare the two over the place in the middle. One is lower there. Can it be the higher one on the left and on the right as well?',
    'So write the winner of the middle on a note there, and send the loser to the one half where it still has a chance. Which notes do you have to read for a question?',
  ],
  asks: {
    views: { valley: VALLEY },
    *steps({ last, calls }) {
      const [a, b, c] = beamsOf(calls), draw = (say, beams, tone, dots, vars = {}) => ({ say, vars, valley: valley(last, beams, tone, dots) })
      yield draw('beam 7 −1: a beam leaves the wall at height 7 and falls by 1 with each place. Call it A.', [a], { A: 'now' }, [])
      yield draw('highest 5: how high is the light over place 5? There is only A, and it has come down to 2.', [a], {}, [[a, 5, 'good']], { answer: 2 })
      yield draw('beam 0 1: B starts at the floor and climbs. Asked again, the highest light over place 5 is at 5.', [a, b], { B: 'now' }, [[a, 5, 'gone'], [b, 5, 'good']], { answer: 5 })
      yield draw('beam 5 0: C stays level. Over place 1 it is at 5, but A is at 6. So highest 1 gives 6.', [a, b, c], { C: 'now' }, [[c, 1, 'gone'], [a, 1, 'good']], { answer: 6 })
      yield draw('Over place 3 it is C with 5, and over place 7 it is B with 7. Another place, another beam.', [a, b, c], {}, [[c, 3, 'good'], [b, 7, 'good']], { answer: 7 })
    },
  },
  hidden: [
    { name: 'No beam yet', in: { last: 3, calls: [['highest', 1], ['highest', 3]] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'One place only', in: { last: 1, calls: [['beam', 2, 0], ['highest', 1], ['beam', 1, 3], ['highest', 1], ['beam', 3, 0], ['highest', 1]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All meet over one place', in: { last: 7, calls: [['beam', 0, 1], ['beam', 4, 0], ['beam', 8, -1], ...range(1, 5).map((p) => ['highest', p])] }, breaks: 'Code that forgets a beam that is equally high over the middle.', catches: ['Keeps one beam only, the one that is higher over the middle', 'Sends the lower beam into the wrong half', 'Reads only the note of the place itself', 'Forgets a beam that is equally high over the middle'] },
    { name: 'The steep one wins at the very end', in: { last: 8, calls: [['beam', 8, 0], ['beam', 1, 1], ['highest', 6], ['highest', 7], ['highest', 8]] }, breaks: 'Code that keeps one beam only, the one that is higher over the middle.', catches: ['Keeps one beam only, the one that is higher over the middle', 'Sends the lower beam into the wrong half', 'Reads only the note of the place itself'] },
    { name: 'Only at the first place', in: { last: 8, calls: [['beam', 3, 0], ['beam', 5, -1], ['beam', 2, 1], ['highest', 1], ['highest', 2], ['highest', 8]] }, breaks: 'Code that sends the lower beam into the wrong half.', catches: ['Keeps one beam only, the one that is higher over the middle', 'Sends the lower beam into the wrong half', 'Reads only the note of the place itself'] },
    { name: 'Beams that end at the floor', in: { last: 5, calls: [['beam', 0, -1], ['beam', 3, -3], ['highest', 1], ['beam', 2, -1], ['highest', 1], ['highest', 2], ['highest', 5]] }, breaks: 'Code that reads only the note of the place itself.', catches: ['Reads only the note of the place itself'] },
    { name: 'Side by side', in: { last: 6, calls: [['beam', 1, 1], ['beam', 3, 1], ['beam', 2, 1], ['beam', 3, 1], ['highest', 1], ['highest', 3], ['highest', 6]] }, breaks: 'Code that reads only the note of the place itself.', catches: ['Reads only the note of the place itself'] },
    { name: 'Six beams, asked everywhere', in: { last: 8, calls: [['beam', 9, -2], ['beam', 1, 1], ['beam', 5, 0], ['beam', 0, 2], ['beam', 7, -1], ['beam', 3, 1], ...range(1, 8).map((p) => ['highest', p])] }, breaks: 'Code that keeps one beam only, the one that is higher over the middle.', catches: ['Keeps one beam only, the one that is higher over the middle', 'Sends the lower beam into the wrong half', 'Reads only the note of the place itself'] },
    { name: 'The largest numbers', in: { last: 100000, calls: [['beam', 1000000, -1000], ['beam', 0, 1000], ['highest', 1], ['highest', 500], ['highest', 501], ['highest', 100000], ['beam', 1000000, 1000], ['highest', 100000]] }, breaks: 'Code that sends the lower beam into the wrong half.', catches: ['Keeps one beam only, the one that is higher over the middle', 'Sends the lower beam into the wrong half', 'Reads only the note of the place itself'] },
    { name: 'No beam is switched on', in: { last: 1, calls: [['highest', 1]] }, breaks: 'Code that begins with the height of a beam that is not there.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Ways that are right but too slow. “Keep the highest number of each place” runs out of time here in Python.', catches: ['highest-so-far-at-each-place: python', 'Keeps one beam only, the one that is higher over the middle', 'Sends the lower beam into the wrong half', 'Reads only the note of the place itself'], near: ['look-at-every-beam: python', 'highest-so-far-at-each-place: js, cpp'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Keep the highest number of each place” runs out of time here in Python.', catches: ['highest-so-far-at-each-place: python', 'Keeps one beam only, the one that is higher over the middle', 'Sends the lower beam into the wrong half', 'Reads only the note of the place itself', 'Forgets a beam that is equally high over the middle'], near: ['look-at-every-beam: python', 'highest-so-far-at-each-place: js, cpp'] },
  ],
  random(r, n) {
    if (n) {
      const last = 5 * n
      return { last, calls: r.list(n, () => { const climb = r.int(-1000, 1000); return r.chance(0.5) ? ['beam', r.chance(0.8) ? 1000000 - climb * climb : r.int(0, 1000000), climb] : ['highest', r.chance(0.5) ? r.int(1, Math.min(last, 2200)) : r.int(1, last)] }) }
    }
    const last = r.int(4, 8), beam = () => { const climb = r.pick([-1, -1, 0, 1, 1]); return ['beam', climb > 0 ? r.int(0, 3) : climb ? r.int(4, 8) : r.int(2, 6), climb] }
    return { last, calls: [beam(), beam(), ...r.list(r.int(4, 6), () => (r.chance(0.35) ? beam() : ['highest', r.int(1, last)]))] }
  },
  worst: (n) => ({ last: 5 * n, calls: range(0, n - 1).map((i) => { const climb = (i * 617) % 2001 - 1000; return 2 * i < n ? ['beam', 1000000 - climb * climb, climb] : ['highest', (i * 7919) % (5 * n) + 1] }) }),

  approaches: [
    {
      id: 'look-at-every-beam',
      name: 'Look at every beam',
      time: 'O(q²)', space: 'O(q)',
      cost: 'With q calls: a new beam is written down in one step, but each question looks at all beams that are on by then. 10,000 beams and 10,000 questions make 100 million heights to work out.',
      idea: [
        'Keep a list of all beams. For a question work out the height of each one over the place, `start + climb * place`, and remember the largest.',
        'Begin with 0, the height of the floor. Then a beam that ended before the place cannot do any harm.',
      ],
      right: 'Every beam that is on is looked at, so the highest one is among them. A beam that has ended gives a number below 0 here, and that never beats the floor.',
      use: 'For a few hundred beams, or when hardly anybody asks.',
      views: { valley: VALLEY },
      *steps({ last, calls }) {
        const beams = [], out = [], names = beamsOf(calls)
        const draw = (at, say, tone, dots, vars = {}) => ({ at, say, vars, valley: valley(last, beams, tone, dots) })
        yield draw('begin', 'The list of beams is empty, and the valley is dark.', {}, [])
        for (const [verb, a] of calls) {
          if (verb === 'beam') {
            const beam = names[beams.length]
            beams.push(beam); out.push(null)
            yield draw('add', `Beam ${beam.name} ${looks(beam)}. Write it on the list.`, { [beam.name]: 'now' }, [])
            continue
          }
          const best = Math.max(0, ...beams.map((b) => over(b, a))), top = beams.find((b) => over(b, a) === best)
          out.push(best)
          yield draw(beams.length ? ['look', 'answer'] : 'answer', `highest ${a}: ${beams.length ? `${spoken(beams.map((b) => `${b.name} is ${level(b, a)}`))}. ${top ? `${beams.length > 1 ? `The highest is ${top.name}, so the answer is ${best}` : `There is no other beam, so the answer is ${best}`}.` : 'So only the floor is left, and the answer is 0.'}` : 'there is no beam yet, so it is the floor. The answer is 0.'}`, {}, beams.map((b) => [b, a, b === top ? 'good' : 'gone']), { place: a, answer: best })
        }
        return out
      },
      code: {
        python: `
class LightShow:
    def __init__(self, last):
        self.beams = []                           #@ begin

    def beam(self, start, climb):
        self.beams.append((start, climb))         #@ add

    def highest(self, place):
        best = 0
        for start, climb in self.beams:
            best = max(best, start + climb * place)   #@ look
        return best                               #@ answer
`,
        js: `
class LightShow {
  constructor(last) {
    this.beams = [];                              //@ begin
  }
  beam(start, climb) {
    this.beams.push({ start, climb });            //@ add
  }
  highest(place) {
    let best = 0;
    for (const { start, climb } of this.beams) {
      best = Math.max(best, start + climb * place);   //@ look
    }
    return best;                                  //@ answer
  }
}
`,
        java: `
import java.util.*;

class LightShow {
  private final List<int[]> beams = new ArrayList<>();

  LightShow(int last) {
    beams.clear();                                //@ begin
  }

  void beam(int start, int climb) {
    beams.add(new int[] {start, climb});          //@ add
  }

  int highest(int place) {
    int best = 0;
    for (int[] beam : beams) {
      best = Math.max(best, beam[0] + beam[1] * place);   //@ look
    }
    return best;                                  //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class LightShow {
  vector<pair<int, int>> beams;

 public:
  LightShow(int last) {
    beams.clear();                                //@ begin
  }

  void beam(int start, int climb) {
    beams.push_back({start, climb});              //@ add
  }

  int highest(int place) {
    int best = 0;
    for (auto [start, climb] : beams) {
      best = max(best, start + climb * place);    //@ look
    }
    return best;                                  //@ answer
  }
};
`,
      },
    },
    {
      id: 'highest-so-far-at-each-place',
      name: 'Keep the highest number of each place',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With n places and q calls: a question is a single look now, but each new beam has to visit all n places. 10,000 beams over 100,000 places are a billion comparisons.',
      idea: [
        'Turn the work round: do it when a beam is switched on. For each place keep one number, the highest light so far.',
        'A new beam goes along all places and raises the number wherever it is higher. A question only reads the number of its place.',
      ],
      right: 'After each beam the number of a place is the largest of the old number and the new height. So it is always the largest of all heights over this place, and of the floor, with which it began.',
      use: 'When there are few places, or few beams and very many questions.',
      views: { valley: VALLEY, best: { type: 'grid', label: 'highest light over each place' } },
      *steps({ last, calls }) {
        const beams = [], out = [], names = beamsOf(calls), best = range(1, last).map(() => 0)
        const draw = (at, say, tone, dots, look = {}, vars = {}) => ({ at, say, vars, valley: valley(last, beams, tone, dots), best: strip(last, [...best], look) })
        yield draw('begin', 'A number for each place on the floor. Without light all of them are 0.', {}, [])
        for (const [verb, a] of calls) {
          if (verb === 'beam') {
            const beam = names[beams.length], up = range(1, last).filter((p) => over(beam, p) > best[p - 1])
            for (const p of up) best[p - 1] = over(beam, p)
            beams.push(beam); out.push(null)
            yield draw('raise', `Beam ${beam.name} ${looks(beam)}. It goes along all ${last === 1 ? 'the places, there is one' : `${last} places`}. ${up.length === last ? 'It is higher everywhere, so all numbers change.' : up.length ? `It is higher over ${stretch(up[0], up.at(-1))}, ${up.length > 1 ? 'these numbers change' : 'this number changes'}.` : 'It is higher nowhere, so nothing changes.'}`, { [beam.name]: 'now' }, [], { good: up })
            continue
          }
          out.push(best[a - 1])
          yield draw('answer', `highest ${a}: read the number of place ${a}. It is ${best[a - 1]}.`, {}, [], { good: [a] }, { place: a, answer: best[a - 1] })
        }
        return out
      },
      code: {
        python: `
class LightShow:
    def __init__(self, last):
        self.best = [0] * (last + 1)              #@ begin

    def beam(self, start, climb):
        for place in range(1, len(self.best)):
            self.best[place] = max(self.best[place], start + climb * place)   #@ raise

    def highest(self, place):
        return self.best[place]                   #@ answer
`,
        js: `
class LightShow {
  constructor(last) {
    this.best = Array(last + 1).fill(0);          //@ begin
  }
  beam(start, climb) {
    const { best } = this;
    for (let place = 1; place < best.length; place++) {
      const height = start + climb * place;
      if (height > best[place]) best[place] = height;   //@ raise
    }
  }
  highest(place) {
    return this.best[place];                      //@ answer
  }
}
`,
        java: `
class LightShow {
  private final int[] best;

  LightShow(int last) {
    best = new int[last + 1];                     //@ begin
  }

  void beam(int start, int climb) {
    for (int place = 1; place < best.length; place++) {
      best[place] = Math.max(best[place], start + climb * place);   //@ raise
    }
  }

  int highest(int place) {
    return best[place];                           //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class LightShow {
  vector<int> best;

 public:
  LightShow(int last) : best(last + 1, 0) {}      //@ begin

  void beam(int start, int climb) {
    for (int place = 1; place < (int) best.size(); place++) {
      best[place] = max(best[place], start + climb * place);   //@ raise
    }
  }

  int highest(int place) {
    return best[place];                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'one-note-for-each-place',
      name: 'One note per place, and halves',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'With n places and q calls: a beam and a question both walk from the middle into one half, then into a half of that. With 100,000 places that ends after 17 stops at the latest.',
      idea: [
        'Two straight beams cross at most once. So if one of them is lower over the middle of the valley, it can be the higher one only on one side, left or right, never on both.',
        'Each place gets one note with room for one beam. A new beam goes to the middle and is compared there with the beam on the note. The higher one stays on the note.',
        'The lower one goes to the one half where it can still win: the right one if it climbs more than the winner, the left one if it climbs less. There the same begins again at the middle of this half. If both climb by the same amount, it never wins again and is dropped. If a note is empty, the beam is written on it and the walk is over.',
        'For a question walk in the same way from the middle towards the place, read every note you come past, and take the highest beam.',
      ],
      right: [
        'Think of a beam and a place where it is the highest. It started in the middle, and whenever it lost there, it was sent to the half in which this place lies, because it can only win in that half. So its note is on the way from the middle to the place.',
        'A question reads all notes on this way, so it also finds the highest beam. The other beams it finds are real ones too, and none of them is higher.',
      ],
      use: 'When straight lines are added all the time and you ask for the highest or the lowest one at some place. Prices are such lines too: a basic fee, and so much more for each piece.',
      views: { valley: VALLEY, notes: { type: 'grid', label: 'the note at each place' } },
      *steps({ last, calls }) {
        const beams = [], out = [], names = beamsOf(calls), notes = Array(last + 1).fill(null)
        let told = false, asked = false
        const draw = (at, say, tone, dots, look = {}, vars = {}) => ({ at, say, vars, valley: valley(last, beams, tone, dots), notes: strip(last, notes.slice(1).map((b) => b?.name ?? ''), look) })
        yield draw('begin', 'Each place on the floor gets a note with room for one beam. All of them are empty.', {}, [])
        for (const [verb, a] of calls) {
          if (verb === 'highest') {
            const path = []
            for (let lo = 1, hi = last, m = 0; m !== a; ) { m = (lo + hi) >> 1; path.push(m); if (a < m) hi = m - 1; else lo = m + 1 }
            const side = (m) => (a < m ? 'left' : 'right'), long = path.length > 1 && !asked && `${a} lies ${side(path[0])} of the middle ${path[0]}${path.length > 2 ? `, then ${side(path[1])} of the next middle ${path[1]}` : ''}. So read the notes of ${spoken(path)}`
            if (long) asked = true
            const read = path.filter((m) => notes[m]), best = Math.max(0, ...read.map((m) => over(notes[m], a))), top = read.find((m) => over(notes[m], a) === best)
            out.push(best)
            yield draw(read.length ? ['read', 'answer'] : 'answer', `highest ${a}: ${long ? long : path.length > 1 ? `on the way from the middle to ${a} lie the notes of ${spoken(path)}` : 'this is the middle itself, so there is one note to read'}. ${read.length ? `Over ${a}, ${spoken(read.map((m) => `${notes[m].name} is ${level(notes[m], a)}`))}` : `${path.length > 1 ? 'All are' : 'It is'} empty`}. The answer is ${best}.`,
              {}, read.map((m) => [notes[m], a, m === top ? 'good' : 'pair']), { pair: path.filter((m) => m !== top), good: top ? [top] : [] }, { place: a, answer: best })
            continue
          }
          let mine = names[beams.length], lo = 1, hi = last, first = true
          beams.push(mine); out.push(null)
          while (lo <= hi) {
            const m = (lo + hi) >> 1, other = notes[m], away = range(1, last).filter((p) => p < lo || p > hi), head = first ? `Beam ${mine.name} ${looks(mine)}. ` : ''
            first = false
            if (!other) {
              notes[m] = mine
              yield draw('write', `${head}The middle of ${stretch(lo, hi)} is ${m}.`.replace(/The middle of place \d+ is \d+\./, `Only place ${m} is left.`) + ` Its note is empty, so ${mine.name} is written on it. Done.`, { [mine.name]: 'now' }, [], { gone: away, good: [m] })
              break
            }
            const [x, y] = [over(mine, m), over(other, m)], wins = x > y
            if (wins) notes[m] = mine
            yield draw(wins ? ['middle', 'swap'] : 'middle', `${head}Over place ${m}, ${mine.name} is ${level(mine, m)} and ${other.name}, from the note, ${level(other, m)}. ${wins ? `${mine.name} gets the note.` : x === y ? `The same height, so ${other.name} stays.` : `${other.name} stays on it.`}`, { [mine.name]: 'now', [other.name]: 'pair' }, [[mine, m, 'now'], [other, m, 'pair']], { gone: away, good: [m] })
            const winner = notes[m]
            if (wins) mine = other
            const side = Math.sign(mine.climb - winner.climb), to = side > 0 ? [m + 1, hi] : [lo, m - 1], where = side > 0 ? 'right' : 'left'
            if (!side) {
              yield draw('drop', `${mine.name} runs side by side with ${winner.name}${over(mine, m) === over(winner, m) ? ' at the same height. One note is enough' : ', so it is lower everywhere'}. Forget ${mine.name}.`, { [mine.name]: 'bad', [winner.name]: 'kept' }, [], { gone: away, kept: [m] })
              break
            }
            const some = to[0] <= to[1]
            yield draw(where, some ? `To the ${where} ${mine.name} gains on ${winner.name} with each place, to the ${side > 0 ? 'left' : 'right'} it only falls back. So only ${stretch(...to)} ${to[0] === to[1] ? 'has' : 'have'} to hear of ${mine.name}.` : `${mine.name} could be higher only further to the ${where}, and there is no place left. Forget ${mine.name}.`,
              { [mine.name]: some ? 'now' : 'bad', [winner.name]: 'kept' }, [], { gone: away, kept: [m], now: some ? range(...to) : [] })
            ;[lo, hi] = to
          }
          const lead = beams.map((b) => ({ b, at: range(1, last).filter((p) => over(b, p) > 0 && beams.every((o) => over(o, p) <= over(b, p))) })).sort((p, q) => q.at.length - p.at.length)[0]
          if (!told && beams.length > 1 && lead.at.length > 2 && notes.includes(lead.b)) {
            told = true
            const spot = notes.indexOf(lead.b)
            yield draw([], `${lead.b.name} is the highest over ${stretch(lead.at[0], lead.at.at(-1))} now, and yet it is written down once, at place ${spot}. Every question about these places comes past there.`, { [lead.b.name]: 'good' }, [], { good: [spot], pair: lead.at.filter((p) => p !== spot) })
          }
        }
        return out
      },
      code: {
        python: `
class LightShow:
    def __init__(self, last):
        self.last = last
        self.notes = [None] * (last + 1)          #@ begin

    def beam(self, start, climb):
        lo, hi = 1, self.last
        while lo <= hi:
            middle = (lo + hi) // 2
            if self.notes[middle] is None:
                self.notes[middle] = (start, climb)   #@ write
                return
            noted, slope = self.notes[middle]
            if start + climb * middle > noted + slope * middle:   #@ middle
                self.notes[middle] = (start, climb)   #@ swap
                start, climb, noted, slope = noted, slope, start, climb
            if climb > slope:
                lo = middle + 1                   #@ right
            elif climb < slope:
                hi = middle - 1                   #@ left
            else:
                return                            #@ drop

    def highest(self, place):
        best, lo, hi, middle = 0, 1, self.last, 0
        while middle != place:
            middle = (lo + hi) // 2
            if self.notes[middle]:
                start, climb = self.notes[middle]
                best = max(best, start + climb * place)   #@ read
            if place < middle:
                hi = middle - 1
            else:
                lo = middle + 1
        return best                               #@ answer
`,
        js: `
const over = (beam, place) => beam.start + beam.climb * place;

class LightShow {
  constructor(last) {
    this.last = last;
    this.notes = Array(last + 1).fill(null);      //@ begin
  }
  beam(start, climb) {
    const { notes } = this;
    let mine = { start, climb }, lo = 1, hi = this.last;
    while (lo <= hi) {
      const middle = (lo + hi) >> 1;
      let other = notes[middle];
      if (!other) {
        notes[middle] = mine;                     //@ write
        return;
      }
      if (over(mine, middle) > over(other, middle)) {   //@ middle
        notes[middle] = mine;                     //@ swap
        [mine, other] = [other, mine];
      }
      if (mine.climb > other.climb) lo = middle + 1;        //@ right
      else if (mine.climb < other.climb) hi = middle - 1;   //@ left
      else return;                                //@ drop
    }
  }
  highest(place) {
    let best = 0, lo = 1, hi = this.last, middle = 0;
    while (middle !== place) {
      middle = (lo + hi) >> 1;
      const note = this.notes[middle];
      if (note) best = Math.max(best, over(note, place));   //@ read
      if (place < middle) hi = middle - 1;
      else lo = middle + 1;
    }
    return best;                                  //@ answer
  }
}
`,
        java: `
class LightShow {
  private final int last;
  private final int[][] notes;

  LightShow(int last) {
    this.last = last;
    notes = new int[last + 1][];                  //@ begin
  }

  private static int over(int[] beam, int place) {
    return beam[0] + beam[1] * place;
  }

  void beam(int start, int climb) {
    int[] mine = {start, climb};
    int lo = 1, hi = last;
    while (lo <= hi) {
      int middle = (lo + hi) / 2;
      int[] other = notes[middle];
      if (other == null) {
        notes[middle] = mine;                     //@ write
        return;
      }
      if (over(mine, middle) > over(other, middle)) {   //@ middle
        notes[middle] = mine;                     //@ swap
        mine = other;
        other = notes[middle];
      }
      if (mine[1] > other[1]) lo = middle + 1;    //@ right
      else if (mine[1] < other[1]) hi = middle - 1;   //@ left
      else return;                                //@ drop
    }
  }

  int highest(int place) {
    int best = 0, lo = 1, hi = last, middle = 0;
    while (middle != place) {
      middle = (lo + hi) / 2;
      int[] note = notes[middle];
      if (note != null) best = Math.max(best, over(note, place));   //@ read
      if (place < middle) hi = middle - 1;
      else lo = middle + 1;
    }
    return best;                                  //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Beam {
  int start = 0, climb = 0;
  bool on = false;
  int over(int place) const { return start + climb * place; }
};

class LightShow {
  int last;
  vector<Beam> notes;

 public:
  LightShow(int last) : last(last), notes(last + 1) {}   //@ begin

  void beam(int start, int climb) {
    Beam mine{start, climb, true};
    int lo = 1, hi = last;
    while (lo <= hi) {
      int middle = (lo + hi) / 2;
      Beam& note = notes[middle];
      if (!note.on) {
        note = mine;                              //@ write
        return;
      }
      if (mine.over(middle) > note.over(middle)) {   //@ middle
        swap(mine, note);                         //@ swap
      }
      if (mine.climb > note.climb) lo = middle + 1;        //@ right
      else if (mine.climb < note.climb) hi = middle - 1;   //@ left
      else return;                                //@ drop
    }
  }

  int highest(int place) {
    int best = 0, lo = 1, hi = last, middle = 0;
    while (middle != place) {
      middle = (lo + hi) / 2;
      if (notes[middle].on) best = max(best, notes[middle].over(place));   //@ read
      if (place < middle) hi = middle - 1;
      else lo = middle + 1;
    }
    return best;                                  //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps one beam only, the one that is higher over the middle',
      js: `
class LightShow {
  constructor(last) { this.middle = (1 + last) >> 1; this.top = null; }
  beam(start, climb) {
    if (!this.top || start + climb * this.middle > this.top[0] + this.top[1] * this.middle) this.top = [start, climb];
  }
  highest(place) { return this.top ? Math.max(0, this.top[0] + this.top[1] * place) : 0; }
}
`,
    },
    {
      name: 'Sends the lower beam into the wrong half',
      js: `
class LightShow {
  constructor(last) { this.last = last; this.notes = Array(last + 1).fill(null); }
  beam(start, climb) {
    let mine = [start, climb], lo = 1, hi = this.last;
    while (lo <= hi) {
      const m = (lo + hi) >> 1, other = this.notes[m];
      if (!other) { this.notes[m] = mine; return; }
      if (mine[0] + mine[1] * m > other[0] + other[1] * m) { this.notes[m] = mine; mine = other; }
      if (mine[1] < this.notes[m][1]) lo = m + 1; else hi = m - 1;
    }
  }
  highest(place) {
    let best = 0, lo = 1, hi = this.last, m = 0;
    while (m !== place) {
      m = (lo + hi) >> 1;
      const note = this.notes[m];
      if (note) best = Math.max(best, note[0] + note[1] * place);
      if (place < m) hi = m - 1; else lo = m + 1;
    }
    return best;
  }
}
`,
    },
    {
      name: 'Reads only the note of the place itself',
      js: `
class LightShow {
  constructor(last) { this.last = last; this.notes = Array(last + 1).fill(null); }
  beam(start, climb) {
    let mine = [start, climb], lo = 1, hi = this.last;
    while (lo <= hi) {
      const m = (lo + hi) >> 1, other = this.notes[m];
      if (!other) { this.notes[m] = mine; return; }
      if (mine[0] + mine[1] * m > other[0] + other[1] * m) { this.notes[m] = mine; mine = other; }
      if (mine[1] > this.notes[m][1]) lo = m + 1; else hi = m - 1;
    }
  }
  highest(place) {
    const note = this.notes[place];
    return note ? Math.max(0, note[0] + note[1] * place) : 0;
  }
}
`,
    },
    {
      name: 'Forgets a beam that is equally high over the middle',
      js: `
class LightShow {
  constructor(last) { this.last = last; this.notes = Array(last + 1).fill(null); }
  beam(start, climb) {
    let mine = [start, climb], lo = 1, hi = this.last;
    while (lo <= hi) {
      const m = (lo + hi) >> 1, other = this.notes[m];
      if (!other) { this.notes[m] = mine; return; }
      const [x, y] = [mine[0] + mine[1] * m, other[0] + other[1] * m];
      if (x === y) return;
      if (x > y) { this.notes[m] = mine; mine = other; }
      if (mine[1] > this.notes[m][1]) lo = m + 1; else hi = m - 1;
    }
  }
  highest(place) {
    let best = 0, lo = 1, hi = this.last, m = 0;
    while (m !== place) {
      m = (lo + hi) >> 1;
      const note = this.notes[m];
      if (note) best = Math.max(best, note[0] + note[1] * place);
      if (place < m) hi = m - 1; else lo = m + 1;
    }
    return best;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Throwing the lower beam away', text: 'One beam falls from 3, the other one climbs from 0. Over the middle, place 2, they are at 1 and 2, but over place 1 at 2 and 1. A beam that loses in the middle is not worthless, it only loses one half.', wrong: 'Keeps one beam only, the one that is higher over the middle', shows: { last: 3, calls: [['beam', 3, -1], ['beam', 0, 1], ['highest', 1]] } },
    { title: 'Sending the loser to the wrong side', text: 'The one that climbs more gains with each place to the right. So the loser goes to the right if its `climb` is the larger one, otherwise to the left. Compare the climbs after the exchange, not before it.', wrong: 'Sends the lower beam into the wrong half', shows: { last: 3, calls: [['beam', 0, 1], ['beam', 5, -1], ['highest', 3]] } },
    { title: 'Reading only the note of the place', text: 'The note of place 1 is empty here, although a beam shines over it. The beam is written at place 2, for all three places together. You have to read every note on the way.', wrong: 'Reads only the note of the place itself', shows: { last: 3, calls: [['beam', 4, 0], ['highest', 1]] } },
    { title: 'Stopping when both are equally high', text: 'Two beams that meet exactly over the middle are different everywhere else. Only if they also climb by the same amount can one of them be forgotten.', wrong: 'Forgets a beam that is equally high over the middle', shows: { last: 3, calls: [['beam', 2, 0], ['beam', 0, 1], ['highest', 3]] } },
    { title: 'Beginning the search without the floor', text: 'If the best height starts with the first beam found, a beam that has ended gives a height below 0. Begin with 0, then an empty valley is right as well.' },
  ],
  questions: [
    { q: 'Why can two beams cross only once?', a: 'Because both are straight. With each place the distance between them changes by the same amount, the difference of their climbs. So it can pass zero once, and it never comes back.' },
    { q: 'What if I want the lowest line instead?', a: 'Let the lower one keep the note and send the higher one on. For example: ten phone plans, each with a fee and a price per minute. Which one is the cheapest for 300 minutes?' },
    { q: 'Do the places have to be 1, 2, 3 and so on?', a: 'No, they only have to be sorted. If you know all questions beforehand, take the places that are asked for and put one note on each. If you do not know them, create a note only when a beam gets there.' },
    { q: 'What if a beam is to shine over a part of the valley only?', a: 'Then a note may speak only for its own piece of the valley. Cut the valley into halves, these into halves again and so on, and give every piece a note of its own. Put your part together from such pieces, at most two from each round of halving, and send the beam into each of them.' },
    { q: 'Can a beam be switched off again?', a: 'Not with these notes. Beams that lost for good were not written down anywhere, and one of them might be needed again. If all calls are known beforehand, there are ways to deal with that. Otherwise keep the beams in groups and build a group anew.' },
  ],
  related: ['cheapest-jumps-with-a-squared-price', 'first-place-with-a-large-enough-value', 'add-to-a-range-ask-for-one-place'],
}
