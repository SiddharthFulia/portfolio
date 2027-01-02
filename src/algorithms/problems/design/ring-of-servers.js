const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n) => (n === 0 ? 'no place' : n === 1 ? 'one place' : `${n} places`)
const wrap = (x, size) => ((x % size) + size) % size

// The rules in the plainest form, for the drawings and for the rules of the input. A mark is [server, place].
const holderOf = (marks, size, place) => marks.reduce((best, [s, p]) => { const far = wrap(p - place, size); return !best || far < best[0] || (far === best[0] && s < best[1]) ? [far, s] : best }, null)?.[1] ?? -1
const stretchOf = (marks, size, place) => Math.min(...marks.map(([, p]) => wrap(place - p - 1, size) + 1))
const heldBy = (marks, size, server) => range(0, size).filter((p) => holderOf(marks, size, p) === server)
/** The ring cut open at 0: who has a mark at each place, and who holds it. */
const ringOf = (marks, size, tone = {}) => ({
  rows: [range(0, size).map((p) => marks.filter((m) => m[1] === p).map((m) => m[0]).sort((a, b) => a - b).join(',')), range(0, size).map((p) => { const s = holderOf(marks, size, p); return s < 0 ? '–' : s })],
  top: range(0, size).map(String), left: ['mark', 'held'],
  tone: Object.fromEntries(Object.entries(tone).map(([t, cells]) => [t, cells.map((c) => (Array.isArray(c) ? c : [1, c]))])),
})
/** The places that go from one server to another between two states. */
const movedBetween = (a, b, size) => range(0, size).filter((p) => holderOf(a, size, p) !== holderOf(b, size, p))

const PLAIN = `
class ServerRing {
  constructor(size) {
    this.size = size;
    this.marks = [];                             //@ begin
  }
  holder(place) {
    let least = this.size, best = -1;
    for (const { server, place: p } of this.marks) {
      const far = p >= place ? p - place : p - place + this.size;   //@ look
      if (far < least || (far === least && server < best)) [least, best] = [far, server];   //@ look
    }
    return best;                                 //@ answer
  }
  stretch(place) {
    let least = this.size;
    for (const { place: p } of this.marks) {
      const back = p < place ? place - p : place - p + this.size;   //@ back
      least = Math.min(least, back);             //@ back
    }
    return least;
  }
  mark(server, place) {
    const before = this.holder(place);
    if (this.marks.some((m) => m.server === server && m.place === place)) return 0;
    this.marks.push({ server, place });          //@ add
    if (before === server || this.holder(place) !== server) return 0;   //@ same
    return this.stretch(place);                  //@ moved
  }
  load(server) {
    let sum = 0;                                 //@ sum
    for (const { server: s, place } of this.marks) {
      if (s === server && this.holder(place) === server) sum += this.stretch(place);   //@ sum
    }
    return sum;                                  //@ sum
  }
  leave(server) {
    const sum = this.load(server);               //@ gone
    this.marks = this.marks.filter((m) => m.server !== server);   //@ gone
    return sum;                                  //@ gone
  }
}
`
/** The plain way with one thing wrong in it. */
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), PLAIN.replace(/ *\/\/@.*$/gm, ''))

export default {
  rank: 31009,
  title: 'Ring of servers',
  known: ['Consistent hashing'],
  also: ['hash ring with virtual nodes', 'consistent hash ring', 'move few keys when a server joins'],
  level: 'hard',
  sections: ['hashing', 'binary-search'],
  parts: { design: 'hash-maps-and-caches', hashing: 'inside-other-methods', 'binary-search': 'sorted-list' },
  tags: ['design', 'hash map', 'binary search', 'sorting'],
  topics: ['hash-tables'],
  about: 'Every place on a ring belongs to the next mark clockwise. Say who holds it, and how much moves when servers come and go.',

  task: [
    'Files are spread over servers with a ring. It has the places 0 to `size - 1`, and after the last one comes 0 again. Servers set marks on it. A place belongs to the server of the first mark on it or behind it, going upwards and on from 0 at the end. If several servers have marks at one place, only the smallest server number counts there.',
    'Build the class `ServerRing(size)`. `mark(server, place)` sets a mark and returns how many places get another holder by that. If the server has a mark there already, nothing happens. `leave(server)` takes all its marks away and returns the same. Having no holder before or afterwards counts as well.',
    '`holder(place)` returns the server the place belongs to, or -1 if there are no marks. `load(server)` returns how many places belong to this server.',
  ],
  call: {
    kind: 'class',
    name: 'ServerRing',
    takes: {
      size: { type: 'int', label: 'Places on the ring', min: 1, max: MOST, most: 12 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST - 1, least: 1, upTo: 100000, most: 10 },
    },
    does: { mark: { takes: { server: 'int', place: 'int' }, gives: 'int' }, leave: { takes: { server: 'int' }, gives: 'int' }, holder: { takes: { place: 'int' }, gives: 'int' }, load: { takes: { server: 'int' }, gives: 'int' } },
    valid({ size, calls }) {
      if (calls.some(([verb, a, b]) => (verb === 'mark' ? b : verb === 'holder' ? a : 0) >= size)) return `The places go from 0 to ${size - 1}.`
      if (calls.some(([verb, a]) => verb !== 'holder' && a > 99999)) return 'Server numbers go up to 99,999.'
      if (calls.filter(([verb]) => verb === 'mark').length > 30000) return 'At most 30,000 marks are set.'
    },
  },
  examples: [
    { in: { size: 7, calls: [['mark', 4, 1], ['mark', 9, 5], ['holder', 6], ['mark', 4, 3], ['load', 9], ['mark', 2, 5], ['load', 9], ['leave', 2], ['holder', 5], ['leave', 4]] }, out: [7, 4, 4, 2, 2, 2, 0, 2, 9, 5], why: 'The first mark takes the whole ring. 9 then gets the places 2 to 5. Place 6 lies behind all marks, so it goes on to 0 and 1, and that is 4. The second mark of 4 takes 2 and 3 back. At place 5 the 2 covers the 9, until it leaves again.' },
    { in: { size: 12, calls: [['mark', 6, 11], ['mark', 6, 2], ['mark', 9, 0], ['holder', 1], ['leave', 6], ['load', 9], ['leave', 9], ['holder', 4]] }, out: [12, 0, 1, 6, 11, 12, 12, -1], why: 'The second mark of 6 changes nothing, because 6 holds all places anyway. 9 gets only place 0, as there is a mark right before it, at 11. When 6 leaves, 11 places go to 9. In the end there is no mark.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000 places', so: 'You cannot keep a holder for each place.' },
    { is: 'Up to 100,000 calls', so: 'Looking at all marks in each of them takes billions of steps.' },
    { is: 'At most 30,000 marks are set', so: 'So you can afford to keep them in a sorted list. Making room in it moves one block in memory.', met: ({ calls }) => calls.filter(([verb]) => verb === 'mark').length === 30000 },
    { is: 'Servers 0 to 99,999', so: 'So place and server fit into one number of 64 bits, and sorting those sorts by place first.', met: ({ calls }) => calls.some(([verb, a]) => verb === 'mark' && a === 99999) },
  ],
  hints: [
    'Which places can change when one new mark is set? Only a single stretch, and it ends at the mark. Where does it begin?',
    'If the marks are sorted by place, the next one and the one before are found by binary search. What comes before the first mark, and what behind the last one?',
    'When a server leaves, each of its stretches goes to somebody as a whole. Note how long they are, take all its marks away, and only then ask who holds the places now.',
  ],
  asks: {
    views: { ring: { type: 'grid', look: 'table', label: 'the ring, cut open at 0' } },
    *steps() {
      const size = 7, draw = (say, marks, tone) => ({ say, ring: ringOf(marks, size, tone) })
      yield draw('Server 4 has the only mark, at place 1. So all 7 places belong to it.', [[4, 1]], { now: [[0, 1]] })
      yield draw('Server 9 sets a mark at 5. Going upwards from 2, 3, 4 or 5, it is the first one. These 4 places move.', [[4, 1], [9, 5]], { now: [[0, 5]], good: [2, 3, 4, 5] })
      yield draw('After place 6 the ring begins again. So 6 and 0 still belong to the mark at 1.', [[4, 1], [9, 5]], { pair: [6, 0, 1, [0, 1]] })
      yield draw('4 sets a second mark, at 3. Two places come back to it.', [[4, 1], [9, 5], [4, 3]], { now: [[0, 3]], good: [2, 3] })
      yield draw('2 also sets a mark at 5. The smaller number counts, so 9 holds nothing now.', [[4, 1], [9, 5], [4, 3], [2, 5]], { now: [[0, 5]], good: [4, 5] })
      yield draw('2 leaves. The mark of 9 is still there and counts again.', [[4, 1], [9, 5], [4, 3]], { pair: [[0, 5]], good: [4, 5] })
      yield draw('4 leaves with both marks. Its 5 places go to 9.', [[9, 5]], { good: [0, 1, 2, 3, 6] })
    },
  },
  hidden: [
    { name: 'Nobody is there', in: { size: 5, calls: [['holder', 3]] }, breaks: 'Looking for the next mark when there is none.' },
    { name: 'Past the end of the ring', in: { size: 20, calls: [['mark', 1, 4], ['mark', 2, 15], ['holder', 16], ['holder', 4], ['holder', 5], ['mark', 3, 2], ['load', 3]] }, breaks: 'Stopping at the last place. 16 to 19 and 0 to 4 belong together, and the mark at 2 takes 16 to 19 and 0 to 2.', catches: ['Stops at the end of the ring', 'Gives each place to the nearest mark'] },
    { name: 'Two marks at one place', in: { size: 30, calls: [['mark', 5, 10], ['mark', 3, 20], ['mark', 8, 20], ['holder', 15], ['mark', 1, 20], ['holder', 15], ['leave', 1], ['leave', 3], ['holder', 15]] }, breaks: 'Keeping one server for each place. Here 3, 8 and 1 meet at 20, and after 1 and 3 have left it is the turn of 8.', catches: ['Lets the newest mark at a place count'] },
    { name: 'Next to a mark of its own', in: { size: 40, calls: [['mark', 9, 30], ['mark', 2, 10], ['mark', 9, 20], ['mark', 2, 5], ['mark', 2, 25], ['load', 2]] }, breaks: 'Counting places that stay where they are. At 20 and at 5 nothing moves, because the same server held the stretch before.', catches: ['Counts places that stay with their server'] },
    { name: 'Leaves with four marks', in: { size: 50, calls: [['mark', 6, 10], ['mark', 6, 11], ['mark', 7, 30], ['mark', 6, 40], ['mark', 4, 41], ['mark', 6, 45], ['leave', 6], ['load', 7], ['load', 4], ['mark', 6, 10]] }, breaks: 'Taking only one mark away, or giving a stretch to a mark of the server that leaves. All of it goes to 7 and 4.', catches: ['Takes only one mark away'] },
    { name: 'The same mark twice', in: { size: 9, calls: [['mark', 3, 6], ['mark', 3, 6], ['mark', 1, 6], ['load', 3], ['leave', 3], ['leave', 3], ['load', 1]] }, breaks: 'Keeping the mark twice, or counting a whole ring as nothing. Both marks are at 6, and 1 holds all 9 places.' },
    { name: 'A ring with one place', in: { size: 1, calls: [['mark', 5, 0], ['mark', 2, 0], ['mark', 7, 0], ['leave', 2], ['holder', 0], ['leave', 5], ['load', 7]] }, breaks: 'A stretch of length 0. From the mark once round to itself is one place here.', catches: ['Lets the newest mark at a place count'] },
    { name: 'The largest ring', in: { size: MOST, calls: [['mark', 99999, MOST - 1], ['mark', 0, 0], ['load', 0], ['mark', 99998, 1], ['leave', 99999], ['load', 99998], ['holder', MOST - 1]] }, breaks: 'Going through the places one by one, or a product of place and server in 32 bits.', catches: ['Gives a mark its place only from the next one on'] },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip that shows only with many marks. Servers leave and come back, and often several meet at one place.', catches: ['Stops at the end of the ring', 'Counts places that stay with their server', 'Lets the newest mark at a place count', 'Takes only one mark away'] },
    { name: 'Largest size, set first and then asked', size: 100000, make: 'worst', breaks: 'Looking at all marks for each question. 30,000 marks and 70,000 questions are 2 billion steps.', catches: ['all-marks'] },
    { name: 'Largest size, marks at random', size: 100000, make: (r, n) => ({ size: MOST, calls: r.list(n, (i) => (i % 10 < 3 ? ['mark', r.int(0, 99999) % (i % 7 ? 100000 : 300), r.int(0, MOST - 1)] : i % 50 === 49 ? ['leave', r.int(0, 299)] : i % 3 ? ['holder', r.int(0, MOST - 1)] : ['load', r.int(0, 299)])) }), breaks: 'Looking at all marks for each question. Here servers with a hundred marks leave as well.', catches: ['all-marks'] },
  ],
  random(r, n = r.int(6, 9)) {
    const small = n <= 10, size = small ? r.int(3, 10) : n, servers = small ? 4 : 40
    return { size, calls: r.list(n, () => {
      const verb = r.pick(['mark', 'mark', 'mark', 'holder', 'load', 'leave']), server = r.int(1, servers)
      return verb === 'mark' ? [verb, server, r.int(0, size - 1)] : verb === 'holder' ? [verb, r.int(0, size - 1)] : verb === 'leave' && r.chance(small ? 0.3 : 0.7) ? ['holder', r.int(0, size - 1)] : [verb, server]
    }) }
  },
  worst(n) {
    const marks = Math.floor(n * 0.3), size = MOST
    return { size, calls: range(0, n).map((i) => (i < marks ? ['mark', (i * 37) % 1000, (i * 618033) % size] : ['holder', (i * 7654321) % size])) }
  },

  approaches: [
    {
      id: 'all-marks',
      name: 'Look at all marks each time',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'For n calls and m marks. Every question goes through all marks, up to 30,000. For the load of a server this happens once more for each of its own marks.',
      idea: [
        'Keep the marks in a list, in any order. For a place, work out for each mark how far it is, going upwards: if it lies before the place, add the size of the ring. The nearest one holds the place, and at the same distance the smaller server number.',
        'The places that belong to a mark are those from the mark before it on. So go backwards in the same way and take the shortest distance. If there is no other mark, that is once round the ring.',
        'A new mark moves this stretch, unless the same server held it before or somebody with a smaller number is there as well. A server that leaves loses all its stretches.',
      ],
      right: 'The distance going upwards is 0 for a mark on the place itself and less than `size` for all others, so the smallest one belongs to the first mark on the way. Between two marks that follow each other, all places have the same next mark. So each stretch belongs to one server as a whole, and a new mark can only change the one in which it lies.',
      use: 'For a handful of servers with one mark each. Then it needs no sorted list and no search.',
      views: { ring: { type: 'grid', look: 'table', label: 'the ring, cut open at 0' } },
      *steps({ size, calls }) {
        let marks = []
        const out = [], draw = (at, say, tone) => ({ at, say, vars: {}, ring: ringOf(marks, size, tone) })
        yield draw('begin', `A ring with ${size} places and no marks. Nobody holds anything.`)
        for (const [verb, a, b] of calls) {
          if (verb === 'holder') {
            const got = holderOf(marks, size, a), far = marks.length ? Math.min(...marks.map(([, p]) => wrap(p - a, size))) : 0
            out.push(got)
            yield draw([...(marks.length ? ['look'] : []), 'answer'], `\`holder(${a})\`: ${got < 0 ? 'there is no mark, so -1.' : `of all marks, the one of ${got} is next, ${far ? `${far} further on${a + far >= size ? ', past the end' : ''}` : 'on the place itself'}.`}`, { now: [a], ...(got < 0 ? {} : { good: [[0, wrap(a + far, size)]] }) })
          } else if (verb === 'load') {
            const mine = heldBy(marks, size, a), ends = marks.filter(([s, p]) => s === a && holderOf(marks, size, p) === a).map(([, p]) => stretchOf(marks, size, p))
            out.push(mine.length)
            yield draw(['sum', ...(ends.length ? ['back'] : [])], `\`load(${a})\`: ${ends.length ? `go back from ${ends.length === 1 ? 'its mark to the one before it' : 'each of its marks to the one before'}. ${ends.length > 1 ? `${ends.join(' + ')} = ${mine.length}` : `That makes ${mine.length}`}.` : marks.some(([s]) => s === a) ? 'at its mark a smaller number counts, so 0.' : 'it has no mark, so 0.'}`, { good: mine })
          } else if (verb === 'leave') {
            const mine = heldBy(marks, size, a), old = marks
            marks = marks.filter(([s]) => s !== a)
            out.push(mine.length)
            yield draw('gone', `\`leave(${a})\`: ${old.length === marks.length ? 'it has no mark, so nothing moves.' : `${old.length - marks.length === 1 ? 'its mark goes' : 'all its marks go'}, and with ${old.length - marks.length === 1 ? 'it' : 'them'} ${some(mine.length)}${mine.length ? ` ${mine.length === 1 ? 'moves' : 'move'}` : ' moves'}.${marks.length || !mine.length ? '' : ' Nobody is left to hold them.'}`}`, { good: mine })
          } else {
            const known = marks.some(([s, p]) => s === a && p === b), old = marks
            if (!known) marks = [...marks, [a, b]]
            const moved = movedBetween(old, marks, size), before = holderOf(old, size, b)
            out.push(moved.length)
            const say = known ? 'this mark is there already.' : moved.length === size ? 'no other mark is there, so it gets the whole ring.' : moved.length ? `back to the mark before it are ${some(moved.length)}. They belonged to ${before}.` : before === a ? `its places belonged to ${a} before, so nothing moves.` : `${before} has a mark there too, and its number is smaller. Nothing moves.`
            yield draw(known ? [] : ['add', moved.length ? 'moved' : 'same'], `\`mark(${a}, ${b})\`: ${say}`, { now: [[0, b]], good: moved })
          }
        }
        yield draw([], 'All calls are answered. Each one looked at all marks.')
        return out
      },
      code: {
        python: `
class ServerRing:
    def __init__(self, size):
        self.size = size
        self.marks = []                          #@ begin

    def holder(self, place):
        least, best = self.size, -1
        for server, p in self.marks:
            far = (p - place) % self.size        #@ look
            if (far, server) < (least, best):    #@ look
                least, best = far, server        #@ look
        return best                              #@ answer

    def stretch(self, place):
        least = self.size
        for _, p in self.marks:
            back = (place - p - 1) % self.size + 1   #@ back
            least = min(least, back)             #@ back
        return least

    def mark(self, server, place):
        before = self.holder(place)
        if (server, place) in self.marks:
            return 0
        self.marks.append((server, place))       #@ add
        if before == server or self.holder(place) != server:
            return 0                             #@ same
        return self.stretch(place)               #@ moved

    def load(self, server):
        total = 0                                #@ sum
        for s, place in self.marks:              #@ sum
            if s == server and self.holder(place) == server:   #@ sum
                total += self.stretch(place)     #@ sum
        return total                             #@ sum

    def leave(self, server):
        total = self.load(server)                #@ gone
        self.marks = [mark for mark in self.marks if mark[0] != server]   #@ gone
        return total                             #@ gone
`,
        js: PLAIN,
        java: `
import java.util.*;

class ServerRing {
  private final int size;
  private final List<int[]> marks = new ArrayList<>();   //@ begin

  ServerRing(int size) { this.size = size; }

  int holder(int place) {
    int least = size, best = -1;
    for (int[] mark : marks) {
      int far = Math.floorMod(mark[1] - place, size);   //@ look
      if (far < least || (far == least && mark[0] < best)) {   //@ look
        least = far;                             //@ look
        best = mark[0];                          //@ look
      }
    }
    return best;                                 //@ answer
  }

  private int stretch(int place) {
    int least = size;
    for (int[] mark : marks) {
      int back = Math.floorMod(place - mark[1] - 1, size) + 1;   //@ back
      least = Math.min(least, back);             //@ back
    }
    return least;
  }

  int mark(int server, int place) {
    int before = holder(place);
    for (int[] mark : marks) if (mark[0] == server && mark[1] == place) return 0;
    marks.add(new int[]{server, place});         //@ add
    if (before == server || holder(place) != server) return 0;   //@ same
    return stretch(place);                       //@ moved
  }

  int load(int server) {
    int sum = 0;                                 //@ sum
    for (int[] mark : marks)                     //@ sum
      if (mark[0] == server && holder(mark[1]) == server) sum += stretch(mark[1]);   //@ sum
    return sum;                                  //@ sum
  }

  int leave(int server) {
    int sum = load(server);                      //@ gone
    marks.removeIf(mark -> mark[0] == server);   //@ gone
    return sum;                                  //@ gone
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class ServerRing {
  struct Mark { int server, place; };
  int size;
  vector<Mark> marks;

  int stretch(int place) {
    int least = size;
    for (const Mark& mark : marks) {
      int back = place - mark.place;             //@ back
      least = min(least, back > 0 ? back : back + size);   //@ back
    }
    return least;
  }

 public:
  ServerRing(int size) : size(size) {}           //@ begin

  int holder(int place) {
    int least = size, best = -1;
    for (const Mark& mark : marks) {
      int far = mark.place - place;              //@ look
      if (far < 0) far += size;                  //@ look
      if (far < least || (far == least && mark.server < best)) {   //@ look
        least = far;                             //@ look
        best = mark.server;                      //@ look
      }
    }
    return best;                                 //@ answer
  }

  int mark(int server, int place) {
    int before = holder(place);
    for (const Mark& m : marks) if (m.server == server && m.place == place) return 0;
    marks.push_back({server, place});            //@ add
    if (before == server || holder(place) != server) return 0;   //@ same
    return stretch(place);                       //@ moved
  }

  int load(int server) {
    int sum = 0;                                 //@ sum
    for (const Mark& mark : marks)               //@ sum
      if (mark.server == server && holder(mark.place) == server) sum += stretch(mark.place);   //@ sum
    return sum;                                  //@ sum
  }

  int leave(int server) {
    int sum = load(server);                      //@ gone
    auto his = [&](const Mark& mark) { return mark.server == server; };   //@ gone
    marks.erase(remove_if(marks.begin(), marks.end(), his), marks.end());   //@ gone
    return sum;                                  //@ gone
  }
};
`,
      },
    },
    {
      id: 'sorted-marks',
      name: 'Marks in a sorted list',
      time: 'O(n log m + m²)', space: 'O(m)',
      growth: false,
      cost: 'For n calls and m marks. Each search takes about 15 steps. The m² comes from making room in the list: up to 30,000 numbers move one place on, but as one block, and that takes a few millionths of a second.',
      idea: [
        'Write each mark as one number, place · 100,000 + server, and keep these numbers sorted. Then marks at the same place stand side by side, the smallest server first.',
        'The holder of a place is the first entry that is not below place · 100,000. **Behind the end of the list its first entry follows**, just as on the ring. The stretch of a mark begins behind the entry before it, and before the first entry stands the last one.',
        'Keep a count of what each server holds. A new mark moves its stretch from the old holder to the new one.',
        'When a server leaves, first note its stretches with their lengths. Then take out its marks. Only now ask who holds the end of each stretch, and give it all to that server.',
      ],
      right: 'The entries are sorted by place first, so binary search finds the first mark at or behind a place, and at one place the smallest server. No mark lies inside a stretch, so all its places have the same next mark, before and after a change. That is why the question about its end answers for the whole stretch. If a server has two marks side by side, both are gone before anybody asks, so the stretch goes past them to the right one.',
      use: 'This is how caches and stores spread their keys. Servers come and go rarely, but the question who holds a key comes all the time, and it costs one binary search.',
      views: { marks: { type: 'grid', look: 'table', label: 'marks, sorted by place' }, load: { type: 'map', label: 'server and the places it holds' } },
      *steps({ size, calls }) {
        let marks = []
        const out = [], held = new Map(), order = (list) => [...list].sort((a, b) => a[1] - b[1] || a[0] - b[0])
        const add = (s, n) => { if (s >= 0) held.set(s, (held.get(s) ?? 0) + n) }
        const draw = (at, say, tone = {}, mark = {}) => {
          const counts = marks.map(([s, p]) => (holderOf(marks, size, p) === s ? stretchOf(marks, size, p) : 0))
          return { at, say, vars: {}, marks: { rows: marks.length ? [marks.map((m) => m[1]), marks.map((m) => m[0]), counts] : [['–'], ['–'], ['–']], left: ['place', 'server', 'holds'], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((c) => [[0, c], [1, c], [2, c]])])) }, load: { pairs: [...held], tone: Object.fromEntries(Object.entries(mark).map(([t, keys]) => [t, keys.filter((k) => held.has(k))])) } }
        }
        const nextOf = (place) => { const i = marks.findIndex(([, p]) => p >= place); return i < 0 ? 0 : i }
        yield draw('begin', `No marks yet. The ring has ${size} places.`)
        for (const [verb, a, b] of calls) {
          if (verb === 'holder') {
            if (!marks.length) { out.push(-1); yield draw('nobody', `\`holder(${a})\`: the list is empty, so -1.`); continue }
            const i = nextOf(a), past = marks[i][1] < a
            out.push(marks[i][0])
            yield draw('next', `\`holder(${a})\`: ${past ? `all entries are below ${a}. Behind the end the first entry follows, at ${marks[i][1]}. It is server ${marks[i][0]}` : `the first entry from ${a} on is at ${marks[i][1]}, server ${marks[i][0]}`}.`, { good: [i] })
          } else if (verb === 'load') {
            out.push(held.get(a) ?? 0)
            yield draw('load', `\`load(${a})\`: ${held.has(a) ? `the count says ${held.get(a)}` : 'there is no count for it, so 0'}.`, {}, { good: [a] })
          } else if (verb === 'leave') {
            const mine = marks.filter(([s]) => s === a)
            const stretches = mine.filter(([, p]) => holderOf(marks, size, p) === a).map(([, p]) => [p, stretchOf(marks, size, p)]), total = held.get(a) ?? 0
            out.push(total)
            if (!mine.length) { yield draw('total', `\`leave(${a})\`: it has no marks, so nothing moves.`); continue }
            yield draw(['stretches'], `\`leave(${a})\`: ${stretches.length ? `note its stretches first: ${stretches.map(([p, n]) => `${n} up to place ${p}`).join(', ')}.` : 'it has marks, but at all of them a smaller number counts.'}`, { bad: marks.flatMap(([s], i) => (s === a ? [i] : [])) })
            marks = marks.filter(([s]) => s !== a)
            held.delete(a)
            const to = stretches.map(([p, n]) => [holderOf(marks, size, p), n])
            to.forEach(([s, n]) => add(s, n))
            yield draw(['out', ...(stretches.length ? ['hand'] : []), 'total'], `Its marks are out. ${!marks.length ? `Nobody is left. ${some(total)} moved.` : to.length ? `Now ask again who holds these ends: ${to.map(([s, n]) => `${n} go to ${s}`).join(', ').replaceAll('1 go to', '1 goes to')}.` : 'Nothing moves.'}`.replace('. no place', '. No place'), {}, { good: to.map(([s]) => s) })
          } else {
            if (marks.some(([s, p]) => s === a && p === b)) { out.push(0); yield draw('there', `\`mark(${a}, ${b})\`: this entry is there already, so 0.`, { bad: [marks.findIndex(([s, p]) => s === a && p === b)] }); continue }
            const before = holderOf(marks, size, b)
            marks = order([...marks, [a, b]])
            const i = marks.findIndex(([s, p]) => s === a && p === b), covered = holderOf(marks, size, b) !== a, n = covered || before === a ? 0 : stretchOf(marks, size, b)
            if (n) { add(a, n); add(before, -n) }
            out.push(n)
            const prev = marks[(i + marks.length - 1) % marks.length][1]
            const say = n === size ? 'It is the only place with a mark, so the whole ring moves to it.' : n ? `The entry before it is at ${prev}${prev > b ? ', back over the end' : ''}. So ${some(n)} ${n === 1 ? 'goes' : 'go'} from ${before} to ${a}.` : covered ? `${marks[i - 1][0]} stands before it at the same place, so nothing moves.` : `${a} was the holder before, so nothing moves.`
            yield draw(['insert', n ? 'move' : 'same'], `\`mark(${a}, ${b})\`: it gets its place in the list. ${say}`, { now: [i] }, n ? { good: [a], ...(before >= 0 ? { bad: [before] } : {}) } : {})
          }
        }
        yield draw([], 'All calls are answered. No question looked at more than a few entries.')
        return out
      },
      code: {
        python: `
from bisect import bisect_left
from collections import defaultdict

WIDE = 100_000          # more than any server number

class ServerRing:
    def __init__(self, size):
        self.size = size
        self.marks = []                          #@ begin
        self.places = defaultdict(list)          #@ begin
        self.held = defaultdict(int)             #@ begin

    def holder(self, place):
        if not self.marks:
            return -1                            #@ nobody
        i = bisect_left(self.marks, place * WIDE)          #@ next
        return self.marks[i % len(self.marks)] % WIDE      #@ next

    def stretch(self, place):
        i = bisect_left(self.marks, place * WIDE)
        before = self.marks[i - 1] // WIDE       # for i = 0 the last one
        return (place - before - 1) % self.size + 1

    def mark(self, server, place):
        code = place * WIDE + server
        i = bisect_left(self.marks, code)
        if i < len(self.marks) and self.marks[i] == code:
            return 0                             #@ there
        old = self.holder(place)
        self.marks.insert(i, code)               #@ insert
        self.places[server].append(place)        #@ insert
        if old == server or self.holder(place) != server:
            return 0                             #@ same
        moved = self.stretch(place)              #@ move
        self.held[server] += moved               #@ move
        self.held[old] -= moved                  #@ move
        return moved

    def leave(self, server):
        places = self.places.pop(server, [])
        stretches = [(p, self.stretch(p)) for p in places if self.holder(p) == server]   #@ stretches
        for place in places:
            self.marks.pop(bisect_left(self.marks, place * WIDE + server))   #@ out
        for place, length in stretches:
            self.held[self.holder(place)] += length   #@ hand
        return self.held.pop(server, 0)          #@ total

    def load(self, server):
        return self.held[server]                 #@ load
`,
        js: `
const WIDE = 100000;    // more than any server number

class ServerRing {
  constructor(size) {
    this.size = size;
    this.marks = [];                             //@ begin
    this.places = new Map();                     //@ begin
    this.held = new Map();                       //@ begin
  }
  find(code) {
    let low = 0, high = this.marks.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (this.marks[mid] < code) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  holder(place) {
    if (!this.marks.length) return -1;           //@ nobody
    const i = this.find(place * WIDE);           //@ next
    return this.marks[i % this.marks.length] % WIDE;   //@ next
  }
  stretch(place) {
    const n = this.marks.length, i = this.find(place * WIDE);
    const before = Math.floor(this.marks[(i + n - 1) % n] / WIDE);
    return place > before ? place - before : place - before + this.size;
  }
  give(server, count) {
    this.held.set(server, this.load(server) + count);
  }
  mark(server, place) {
    const code = place * WIDE + server, i = this.find(code);
    if (this.marks[i] === code) return 0;        //@ there
    const old = this.holder(place);
    this.marks.splice(i, 0, code);               //@ insert
    if (!this.places.has(server)) this.places.set(server, []);
    this.places.get(server).push(place);         //@ insert
    if (old === server || this.holder(place) !== server) return 0;   //@ same
    const moved = this.stretch(place);           //@ move
    this.give(server, moved);                    //@ move
    this.give(old, -moved);                      //@ move
    return moved;
  }
  leave(server) {
    const places = this.places.get(server) ?? [], total = this.load(server);
    const mine = places.filter((p) => this.holder(p) === server);   //@ stretches
    const stretches = mine.map((p) => [p, this.stretch(p)]);        //@ stretches
    for (const p of places) this.marks.splice(this.find(p * WIDE + server), 1);   //@ out
    for (const [p, length] of stretches) this.give(this.holder(p), length);       //@ hand
    this.places.delete(server);
    this.held.delete(server);
    return total;                                //@ total
  }
  load(server) {
    return this.held.get(server) ?? 0;           //@ load
  }
}
`,
        java: `
import java.util.*;

class ServerRing {
  private static final long WIDE = 100000;       // more than any server number
  private final int size;
  private final List<Long> marks = new ArrayList<>();                  //@ begin
  private final Map<Integer, List<Integer>> places = new HashMap<>();  //@ begin
  private final Map<Integer, Integer> held = new HashMap<>();          //@ begin

  ServerRing(int size) { this.size = size; }

  private int find(long code) {
    int i = Collections.binarySearch(marks, code);
    return i < 0 ? -i - 1 : i;
  }

  int holder(int place) {
    if (marks.isEmpty()) return -1;              //@ nobody
    int i = find(place * WIDE);                  //@ next
    return (int) (marks.get(i % marks.size()) % WIDE);   //@ next
  }

  private int stretch(int place) {
    int n = marks.size(), i = find(place * WIDE);
    int before = (int) (marks.get((i + n - 1) % n) / WIDE);
    return place > before ? place - before : place - before + size;
  }

  int mark(int server, int place) {
    long code = place * WIDE + server;
    int i = find(code);
    if (i < marks.size() && marks.get(i) == code) return 0;   //@ there
    int old = holder(place);
    marks.add(i, code);                          //@ insert
    places.computeIfAbsent(server, s -> new ArrayList<>()).add(place);   //@ insert
    if (old == server || holder(place) != server) return 0;   //@ same
    int moved = stretch(place);                  //@ move
    held.merge(server, moved, Integer::sum);     //@ move
    held.merge(old, -moved, Integer::sum);       //@ move
    return moved;
  }

  int leave(int server) {
    List<Integer> all = places.containsKey(server) ? places.remove(server) : List.of();
    Map<Integer, Integer> stretches = new HashMap<>();
    for (int p : all) if (holder(p) == server) stretches.put(p, stretch(p));   //@ stretches
    for (int p : all) marks.remove(find(p * WIDE + server));   //@ out
    stretches.forEach((p, length) -> held.merge(holder(p), length, Integer::sum));   //@ hand
    Integer total = held.remove(server);         //@ total
    return total == null ? 0 : total;            //@ total
  }

  int load(int server) {
    return held.getOrDefault(server, 0);         //@ load
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class ServerRing {
  static constexpr long long WIDE = 100000;      // more than any server number
  int size;
  vector<long long> marks;                       //@ begin
  unordered_map<int, vector<int>> places;        //@ begin
  unordered_map<int, int> held;                  //@ begin

  int find(long long code) {
    return lower_bound(marks.begin(), marks.end(), code) - marks.begin();
  }

  int stretch(int place) {
    int n = marks.size(), i = find(place * WIDE);
    int before = marks[(i + n - 1) % n] / WIDE;
    return place > before ? place - before : place - before + size;
  }

 public:
  ServerRing(int size) : size(size) {}

  int holder(int place) {
    if (marks.empty()) return -1;                //@ nobody
    int i = find(place * WIDE);                  //@ next
    return marks[i % marks.size()] % WIDE;       //@ next
  }

  int mark(int server, int place) {
    long long code = place * WIDE + server;
    int i = find(code);
    if (i < (int)marks.size() && marks[i] == code) return 0;   //@ there
    int old = holder(place);
    marks.insert(marks.begin() + i, code);       //@ insert
    places[server].push_back(place);             //@ insert
    if (old == server || holder(place) != server) return 0;   //@ same
    int moved = stretch(place);                  //@ move
    held[server] += moved;                       //@ move
    held[old] -= moved;                          //@ move
    return moved;
  }

  int leave(int server) {
    vector<int> all = places[server];
    vector<pair<int, int>> stretches;
    for (int p : all) if (holder(p) == server) stretches.push_back({p, stretch(p)});   //@ stretches
    for (int p : all) marks.erase(marks.begin() + find(p * WIDE + server));   //@ out
    for (auto [p, length] : stretches) held[holder(p)] += length;   //@ hand
    int total = held[server];                    //@ total
    held.erase(server);
    places.erase(server);
    return total;                                //@ total
  }

  int load(int server) { return held[server]; }  //@ load
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Stops at the end of the ring', js: flaw(['const far = p >= place ? p - place : p - place + this.size;', 'const far = p >= place ? p - place : this.size;']) },
    { name: 'Counts places that stay with their server', js: flaw(['if (before === server || this.holder(place) !== server) return 0;', 'if (this.holder(place) !== server) return 0;']) },
    { name: 'Lets the newest mark at a place count', js: flaw(['(far === least && server < best)', 'far === least']) },
    { name: 'Takes only one mark away', js: flaw(['this.marks = this.marks.filter((m) => m.server !== server);', 'const i = this.marks.findIndex((m) => m.server === server);\n    if (i >= 0) this.marks.splice(i, 1);']) },
    { name: 'Gives a mark its place only from the next one on', js: flaw(['p >= place ? p - place', 'p > place ? p - place'], ['p - place + this.size;', 'p - place + this.size - 1;']) },
    { name: 'Gives each place to the nearest mark', js: flaw(['const far = p >= place ? p - place : p - place + this.size;', 'const far = Math.min((p - place + this.size) % this.size, (place - p + this.size) % this.size);']) },
  ],
  mistakes: [
    { title: 'The ring has no end', text: 'For a place behind the last mark there is no larger entry in the sorted list. It does not belong to nobody, but to the first mark of all. In the same way, the stretch of the first mark begins behind the last one.', wrong: 'Stops at the end of the ring', shows: { size: 6, calls: [['mark', 3, 2], ['holder', 4]] } },
    { title: 'Places that only seem to move', text: 'If a server sets a second mark into a stretch that it holds already, the stretch is cut into two, but both parts belong to the same server. No file has to be carried anywhere, so the answer is 0.', wrong: 'Counts places that stay with their server', shows: { size: 10, calls: [['mark', 8, 9], ['mark', 8, 3]] } },
    { title: 'One server for each place', text: 'With a map from place to server, a second mark at the same place pushes the first one out for good. When the second server leaves, the first one has to be there again. So keep both, sorted by number.', wrong: 'Lets the newest mark at a place count', shows: { size: 7, calls: [['mark', 1, 4], ['mark', 6, 4], ['holder', 0]] } },
    { title: 'Giving stretches away too early', text: 'If you take out one mark after the other and give its stretch to the next one at once, this may be another mark of the same server that is about to go too. Take all marks out first.' },
  ],
  questions: [
    { q: 'Why not just take the key modulo the number of servers?', a: 'Because nearly all keys would move when one server comes or goes. With 10 servers and one more, about 10 of 11 keys get another remainder. On the ring only the stretch before the new mark moves.' },
    { q: 'How does a key get its place on the ring?', a: 'With a hash function: it turns the name of the file into a number that looks random, and the remainder by the size of the ring is the place. The marks of a server are found in the same way, from its name and a running number.' },
    { q: 'Why should one server set many marks?', a: 'With a single mark each, chance decides how long the stretches are, and some servers would hold several times as much as others. With a hundred marks each, long and short stretches even out. A strong server can also get more marks than a weak one.' },
    { q: 'Where do the files of a server go when it fails?', a: 'With many marks, its stretches lie all over the ring, so they go to many different servers, a little to each. With one mark, a single neighbour would get everything and might fail as well.' },
    { q: 'What if marks come and go all the time?', a: 'Then keep them in a balanced search tree, for example a sorted map. It finds the next and the previous entry as quickly, and a new one costs log m steps instead of moving a block. A list is simpler and, with rare changes, faster to search.' },
  ],
  related: ['hash-map-from-scratch', 'room-for-one-more-booking', 'value-at-a-point-in-time', 'store-that-only-writes-at-the-end'],
}
