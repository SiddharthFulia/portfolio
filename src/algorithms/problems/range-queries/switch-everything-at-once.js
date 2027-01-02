const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const SHOWN = { type: 'row', label: 'what the board shows, 1 is yellow' }
const yellowIn = (shown) => shown.flatMap((x, i) => (x ? [i] : []))
const plates = (n) => (n === 1 ? '1 plate' : `${n} plates`)

export default {
  rank: 28011,
  title: 'Switch everything at once',
  known: ['lazy flag'],
  also: ['design bitset', 'flip all bits in constant time', 'toggle all with a flag', 'inverted flag'],
  level: 'easy',
  sections: ['design', 'bits'],
  parts: { 'range-queries': 'range-updates' },
  tags: ['counting', 'design', 'bit tricks'],
  topics: [],
  about: 'A board of plates with two sides is turned as a whole again and again. Count the yellow ones without touching a plate.',

  task: [
    'The sign on an old bus is made of many small plates. Each plate is yellow on one side and black on the other. `plates[i]` is 1 if plate `i` shows its yellow side and 0 if it shows its black one. The plates count from 0.',
    'Write a class `PlateBoard` that starts with the list `plates`. `yellow(i)` makes plate `i` show yellow, `black(i)` makes it show black. If it does so already, nothing happens. `turnAll()` turns every plate of the board to its other side. `isYellow(i)` says whether plate `i` shows yellow, and `count()` returns how many plates do.',
  ],
  call: {
    kind: 'class',
    name: 'PlateBoard',
    takes: {
      plates: { type: 'int[]', label: 'Plates, 1 yellow and 0 black', min: 0, max: 1, least: 1, upTo: 200000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 199999, least: 1, upTo: 200000, most: 8 },
    },
    does: { yellow: { takes: { i: 'int' } }, black: { takes: { i: 'int' } }, turnAll: { takes: {} }, isYellow: { takes: { i: 'int' }, gives: 'bool' }, count: { takes: {}, gives: 'int' } },
    valid({ plates, calls }) {
      return calls.some(([, i]) => i >= plates.length) ? `Calls: the plates go from 0 to ${plates.length - 1}.` : undefined
    },
  },
  examples: [
    { in: { plates: [1, 0, 0, 1, 0], calls: [['turnAll'], ['yellow', 1], ['count'], ['black', 2], ['isYellow', 2], ['turnAll'], ['isYellow', 3], ['count']] }, out: [null, null, 3, null, false, null, true, 3], why: 'After the first turn the board shows 0 1 1 0 1. Plate 1 is yellow already, so 3 plates are. Plate 2 becomes black, and the second turn gives 1 0 1 1 0.' },
    { in: { plates: [0, 0], calls: [['yellow', 0], ['yellow', 0], ['count'], ['turnAll'], ['isYellow', 0], ['count']] }, out: [null, null, 1, null, false, 1], why: 'Making a plate yellow twice still gives one yellow plate. After the turn it is the other one.' },
    { in: { plates: [1], calls: [['turnAll'], ['count'], ['turnAll'], ['count']] }, out: [null, 0, null, 1], why: 'Two turns bring the board back to where it was.' },
  ],
  limits: [
    { is: '1 to 200,000 plates and 1 to 200,000 calls', so: 'If every second call turns the board and the others count, touching each plate takes 40 billion steps.' },
  ],
  hints: [
    'Of 10 plates 3 are yellow. The board is turned. How many are yellow now, and did you have to look at one of them?',
    'Leave the plates in the list as they are, and only remember whether the board is turned at the moment. What does a stored 1 mean then?',
    'The board is turned, and plate 4 has to show yellow. Which number do you have to store for it?',
  ],
  asks: {
    views: { shown: SHOWN },
    *steps({ plates: start }) {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, shown: { cells, tone } })
      yield draw('Five plates. Plates 0 and 3 show yellow, the other three black.', start, { good: [0, 3] })
      yield draw('turnAll: every plate shows its other side. Now 1, 2 and 4 are yellow.', [0, 1, 1, 0, 1], { now: range(0, 5) })
      yield draw('yellow 1: this plate is yellow already, so nothing happens. count gives 3.', [0, 1, 1, 0, 1], { bad: [1], good: [2, 4] }, { answer: 3 })
      yield draw('black 2: only plate 2 changes. isYellow 2 gives false.', [0, 1, 0, 0, 1], { now: [2] }, { answer: 'false' })
      yield draw('turnAll again. Plate 2 had been set in between, so it is yellow now, which it was not at the start.', [1, 0, 1, 1, 0], { now: range(0, 5) })
      yield draw('isYellow 3 gives true, and count gives 3.', [1, 0, 1, 1, 0], { good: [0, 2, 3] }, { answer: 3 })
    },
  },
  hidden: [
    { name: 'One plate, one question', in: { plates: [1], calls: [['count']] }, breaks: 'A count that begins at 0 and only follows the calls. This plate is yellow from the start.' },
    { name: 'One plate, turned once', in: { plates: [0], calls: [['turnAll'], ['isYellow', 0], ['count']] }, breaks: 'A count that is only changed by `yellow` and `black`. A turn changes it as well.', catches: ['Leaves the count as it was after a turn', 'Reads the list as if nobody had turned'] },
    { name: 'Turned twice', in: { plates: [1, 0, 0], calls: [['turnAll'], ['turnAll'], ['isYellow', 0], ['count']] }, breaks: 'A note that is switched on by a turn and never off again. The second turn undoes the first.', catches: ['A note that never goes off'] },
    { name: 'The same plate made yellow twice', in: { plates: [0, 0, 0, 0], calls: [['yellow', 1], ['yellow', 1], ['count']] }, breaks: 'Adding 1 for each call. Only a plate that really changes its side counts.', catches: ['Counts a plate that did not change'] },
    { name: 'The same plate made black twice', in: { plates: [1, 1, 1], calls: [['black', 2], ['black', 2], ['count'], ['isYellow', 2]] }, breaks: 'Taking away 1 for each call, also when the plate shows black already.', catches: ['Counts a plate that did not change'] },
    { name: 'One plate set while all are turned', in: { plates: [0, 0, 0, 0], calls: [['turnAll'], ['black', 1], ['isYellow', 1], ['isYellow', 0]] }, breaks: 'Storing 0 for black although the board is turned. Read with the note, that plate shows yellow.', catches: ['Stores the colour without looking at the note'] },
    { name: 'Set before the turn, asked after it', in: { plates: [0, 0, 0], calls: [['yellow', 2], ['turnAll'], ['isYellow', 2], ['isYellow', 0]] }, breaks: 'Reading the stored side alone. Plate 2 was made yellow and was turned afterwards.', catches: ['Reads the list as if nobody had turned'] },
    { name: 'One yellow among seven', in: { plates: [0, 0, 0, 1, 0, 0, 0], calls: [['turnAll'], ['count'], ['yellow', 3], ['count']] }, breaks: 'Keeping the count of 1 after a turn. It becomes 7 − 1, and then plate 3 makes it 7.', catches: ['Leaves the count as it was after a turn', 'Stores the colour without looking at the note'] },
    { name: 'All yellow, then all black', in: { plates: [1, 1, 1, 1], calls: [['count'], ['turnAll'], ['count'], ['turnAll'], ['count']] }, breaks: 'Counts that are only right while both colours are on the board.', catches: ['A note that never goes off'] },
    { name: 'A thousand plates, by chance', size: 1000, make: 'random', breaks: 'Any slip between the stored side and the one that is shown, somewhere in a long mix of calls.', catches: ['Stores the colour without looking at the note', 'Counts a plate that did not change'] },
    { name: 'Largest size, turned all the time', size: 200000, make: (r, n) => ({ plates: r.list(n, (i) => (i % 3 ? 0 : 1)), calls: r.list(n, (i) => (i % 2 ? ['count'] : ['turnAll'])) }), breaks: 'Touching every plate. 100,000 turns and 100,000 counts make 40 billion steps.', catches: ['turn-each-plate'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going through the board for a turn or a count, and a count that is off after many calls.', catches: ['turn-each-plate', 'Counts a plate that did not change'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 6)
    return {
      plates: r.ints(size, 0, 1),
      calls: r.list(n || r.int(2, 8), () => { const verb = r.pick(['turnAll', 'turnAll', 'yellow', 'black', 'isYellow', 'count', 'count', ...(n ? ['turnAll', 'count'] : [])]); return verb === 'turnAll' || verb === 'count' ? [verb] : [verb, r.int(0, size - 1)] }),
    }
  },
  worst: (n) => ({ plates: range(0, n).map((i) => i % 2), calls: range(0, n).map((i) => (i % 2 ? ['count'] : ['turnAll'])) }),

  approaches: [
    {
      id: 'turn-each-plate',
      name: 'Turn each plate',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. Setting or reading one plate is one step, but a turn and a count both pass all n plates.',
      idea: 'Keep a list with the side each plate shows. `yellow` and `black` write one number, `turnAll` goes through the list and swaps 1 and 0, and `count` adds the list up.',
      right: 'At any time the list is exactly what the board shows. Each call does to the list what it does to the board, so there is nothing that could get out of step.',
      use: 'For a board of a few hundred plates, or when it is turned only now and then.',
      views: { shown: SHOWN },
      *steps({ plates: start, calls }) {
        const shown = [...start], out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, shown: { cells: [...shown], tone } })
        yield draw('begin', `The list holds what each of the ${plates(shown.length)} shows.`)
        for (const [verb, i] of calls) {
          if (verb === 'turnAll') {
            for (let k = 0; k < shown.length; k++) shown[k] = 1 - shown[k]
            out.push(null)
            yield draw('turn', `turnAll: each of the ${plates(shown.length)} is touched, and 1 becomes 0 and 0 becomes 1.`, { now: range(0, shown.length) })
          } else if (verb === 'count') {
            const sum = yellowIn(shown).length
            out.push(sum)
            yield draw('count', `count: add up the whole list. ${sum === 1 ? '1 plate shows' : `${sum} plates show`} yellow.`, { good: yellowIn(shown) })
          } else if (verb === 'isYellow') {
            out.push(shown[i] === 1)
            yield draw('look', `isYellow ${i}: the list says ${shown[i]}, so the answer is ${shown[i] === 1}.`, { [shown[i] ? 'good' : 'bad']: [i] })
          } else {
            const same = shown[i] === (verb === 'yellow' ? 1 : 0)
            shown[i] = verb === 'yellow' ? 1 : 0
            out.push(null)
            yield draw(verb, `${verb} ${i}: write ${shown[i]} for this plate.${same ? ' That is what stood there already.' : ''}`, { now: [i] })
          }
        }
        return out
      },
      code: {
        python: `
class PlateBoard:
    def __init__(self, plates):
        self.shown = list(plates)                #@ begin

    def yellow(self, i):
        self.shown[i] = 1                        #@ yellow

    def black(self, i):
        self.shown[i] = 0                        #@ black

    def turn_all(self):
        for i in range(len(self.shown)):         #@ turn
            self.shown[i] = 1 - self.shown[i]    #@ turn

    def is_yellow(self, i):
        return self.shown[i] == 1                #@ look

    def count(self):
        return sum(self.shown)                   #@ count
`,
        js: `
class PlateBoard {
  constructor(plates) {
    this.shown = [...plates];                    //@ begin
  }
  yellow(i) {
    this.shown[i] = 1;                           //@ yellow
  }
  black(i) {
    this.shown[i] = 0;                           //@ black
  }
  turnAll() {
    for (let i = 0; i < this.shown.length; i++) {  //@ turn
      this.shown[i] = 1 - this.shown[i];         //@ turn
    }
  }
  isYellow(i) {
    return this.shown[i] === 1;                  //@ look
  }
  count() {
    let total = 0;                               //@ count
    for (const side of this.shown) total += side;  //@ count
    return total;                                //@ count
  }
}
`,
        java: `
class PlateBoard {
  private final int[] shown;

  PlateBoard(int[] plates) {
    shown = plates.clone();                      //@ begin
  }

  void yellow(int i) {
    shown[i] = 1;                                //@ yellow
  }

  void black(int i) {
    shown[i] = 0;                                //@ black
  }

  void turnAll() {
    for (int i = 0; i < shown.length; i++) {     //@ turn
      shown[i] = 1 - shown[i];                   //@ turn
    }
  }

  boolean isYellow(int i) {
    return shown[i] == 1;                        //@ look
  }

  int count() {
    int total = 0;                               //@ count
    for (int side : shown) total += side;        //@ count
    return total;                                //@ count
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PlateBoard {
  vector<int> shown;

 public:
  PlateBoard(const vector<int>& plates) : shown(plates) {}  //@ begin

  void yellow(int i) {
    shown[i] = 1;                                //@ yellow
  }

  void black(int i) {
    shown[i] = 0;                                //@ black
  }

  void turnAll() {
    for (int& side : shown) {                    //@ turn
      side = 1 - side;                           //@ turn
    }
  }

  bool isYellow(int i) {
    return shown[i] == 1;                        //@ look
  }

  int count() {
    int total = 0;                               //@ count
    for (int side : shown) total += side;        //@ count
    return total;                                //@ count
  }
};
`,
      },
    },
    {
      id: 'two-sets',
      name: 'Two sets that swap their names',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. Filling the two sets takes n steps once. After that a call moves one number at most, and a turn swaps two names.',
      idea: [
        'Put the numbers of all yellow plates into one set and those of all black plates into another. Making a plate yellow moves its number over.',
        'When the board is turned, every yellow plate becomes black and the other way round. So the two sets stay as they are, only their names are swapped.',
      ],
      right: 'Each plate is in exactly one of the sets. A turn sends all members of one set to the other and none stays, which is the same as calling the first one by the name of the second. The size of the yellow set is the count.',
      use: 'If you also want to list all yellow plates. A list with a note cannot do that without going through all of them.',
      views: { front: { type: 'set', label: 'yellow' }, back: { type: 'set', label: 'black' } },
      *steps({ plates: start, calls }) {
        let front = new Set(yellowIn(start)), back = new Set(range(0, start.length).filter((i) => !start[i]))
        const out = []
        const draw = (at, say, a = {}, b = {}) => ({ at, say, vars: {}, front: { cells: [...front], tone: a }, back: { cells: [...back], tone: b } })
        yield draw('begin', `Sort the ${plates(start.length)} into two sets: ${front.size} yellow and ${back.size} black.`)
        for (const [verb, i] of calls) {
          if (verb === 'turnAll') {
            [front, back] = [back, front]
            out.push(null)
            yield draw('turn', 'turnAll: the sets swap their names. No plate moves from one to the other.', { now: [...front] }, { now: [...back] })
          } else if (verb === 'count') {
            out.push(front.size)
            yield draw('count', `count: the yellow set has ${front.size === 1 ? '1 member' : `${front.size} members`}.`, { good: [...front] })
          } else if (verb === 'isYellow') {
            out.push(front.has(i))
            yield draw('look', `isYellow ${i}: ${i} is ${front.has(i) ? 'in' : 'not in'} the yellow set.`, front.has(i) ? { good: [i] } : {}, front.has(i) ? {} : { bad: [i] })
          } else {
            const [to, other] = verb === 'yellow' ? [front, back] : [back, front], known = to.has(i)
            other.delete(i)
            to.add(i)
            out.push(null)
            yield draw(verb, known ? `${verb} ${i}: ${i} is in the ${verb} set already. A set holds it once.` : `${verb} ${i}: ${i} moves over to the ${verb} set.`, verb === 'yellow' ? { now: [i] } : {}, verb === 'black' ? { now: [i] } : {})
          }
        }
        return out
      },
      code: {
        python: `
class PlateBoard:
    def __init__(self, plates):
        self.front = {i for i, side in enumerate(plates) if side == 1}   #@ begin
        self.back = {i for i, side in enumerate(plates) if side == 0}    #@ begin

    def yellow(self, i):
        self.back.discard(i)                                   #@ yellow
        self.front.add(i)                                      #@ yellow

    def black(self, i):
        self.front.discard(i)                                  #@ black
        self.back.add(i)                                       #@ black

    def turn_all(self):
        self.front, self.back = self.back, self.front          #@ turn

    def is_yellow(self, i):
        return i in self.front                                 #@ look

    def count(self):
        return len(self.front)                                 #@ count
`,
        js: `
class PlateBoard {
  constructor(plates) {
    this.front = new Set();                                    //@ begin
    this.back = new Set();                                     //@ begin
    plates.forEach((side, i) => (side ? this.front : this.back).add(i));  //@ begin
  }
  yellow(i) {
    this.back.delete(i);                                       //@ yellow
    this.front.add(i);                                         //@ yellow
  }
  black(i) {
    this.front.delete(i);                                      //@ black
    this.back.add(i);                                          //@ black
  }
  turnAll() {
    [this.front, this.back] = [this.back, this.front];         //@ turn
  }
  isYellow(i) {
    return this.front.has(i);                                  //@ look
  }
  count() {
    return this.front.size;                                    //@ count
  }
}
`,
        java: `
import java.util.HashSet;
import java.util.Set;

class PlateBoard {
  private Set<Integer> front = new HashSet<>();                //@ begin
  private Set<Integer> back = new HashSet<>();                 //@ begin

  PlateBoard(int[] plates) {
    for (int i = 0; i < plates.length; i++) {                  //@ begin
      (plates[i] == 1 ? front : back).add(i);                  //@ begin
    }
  }

  void yellow(int i) {
    back.remove(i);                                            //@ yellow
    front.add(i);                                              //@ yellow
  }

  void black(int i) {
    front.remove(i);                                           //@ black
    back.add(i);                                               //@ black
  }

  void turnAll() {
    Set<Integer> old = front;                                  //@ turn
    front = back;                                              //@ turn
    back = old;                                                //@ turn
  }

  boolean isYellow(int i) {
    return front.contains(i);                                  //@ look
  }

  int count() {
    return front.size();                                       //@ count
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

class PlateBoard {
  unordered_set<int> front, back;

 public:
  PlateBoard(const vector<int>& plates) {
    for (int i = 0; i < (int)plates.size(); i++) {             //@ begin
      (plates[i] == 1 ? front : back).insert(i);               //@ begin
    }
  }

  void yellow(int i) {
    back.erase(i);                                             //@ yellow
    front.insert(i);                                           //@ yellow
  }

  void black(int i) {
    front.erase(i);                                            //@ black
    back.insert(i);                                            //@ black
  }

  void turnAll() {
    swap(front, back);                                         //@ turn
  }

  bool isYellow(int i) {
    return front.count(i) > 0;                                 //@ look
  }

  int count() {
    return front.size();                                       //@ count
  }
};
`,
      },
    },
    {
      id: 'one-note',
      name: 'Only note that everything is turned',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. Copying and counting the list at the start takes n steps, after that each call is a handful of steps, however large the board is.',
      idea: [
        'Keep the list as it is and add a single note: `turned` is 1 while the board is turned, else 0. A stored side and the side that is shown are the same if the note is 0, and opposite if it is 1.',
        'So read a plate together with the note, and when a plate is set, store what will look right through the note. On a turned board yellow is stored as 0.',
        'The count of yellow plates is kept as a number. A turn makes n minus that number out of it.',
      ],
      right: 'What is shown is always “stored side, turned round if the note is 1”. A turn changes what every plate shows, and it changes the note, so the sentence stays true for all plates at once. Setting a plate changes only that one. All others are read through the same note as before.',
      use: 'Whenever one order concerns everything. In a segment tree each part gets a note like this one, and that is how whole ranges are switched or filled.',
      views: { side: { type: 'row', label: 'stored, not touched by a turn' }, shown: { type: 'row', label: 'what the board shows, not stored' } },
      *steps({ plates: start, calls }) {
        const side = [...start], out = [], n = side.length
        let turned = 0, lit = yellowIn(side).length
        const draw = (at, say, stored = {}, seen = {}) => ({ at, say, vars: { turned, lit }, side: { cells: [...side], tone: stored }, shown: { cells: side.map((x) => x ^ turned), tone: seen } })
        yield draw('begin', `Keep the list and count once: ${plates(lit)} of ${n} ${lit === 1 ? 'is' : 'are'} yellow. The note is 0, so what is stored is what is shown.`)
        for (const [verb, i] of calls) {
          if (verb === 'turnAll') {
            turned ^= 1
            lit = n - lit
            out.push(null)
            yield draw('turn', `turnAll: only the note changes, it is ${turned} now. Of ${plates(n)} ${n - lit} were yellow, so ${n} − ${n - lit} = ${lit} are.`, {}, { now: range(0, n) })
          } else if (verb === 'count') {
            out.push(lit)
            yield draw('count', `count: the number is ready, ${lit}.`, {}, { good: yellowIn(side.map((x) => x ^ turned)) })
          } else if (verb === 'isYellow') {
            const now = side[i] ^ turned
            out.push(now === 1)
            yield draw('look', `isYellow ${i}: ${side[i]} is stored, and the note is ${turned}. ${turned ? `So the plate shows the opposite, ${now}` : 'So the plate shows just that'}: ${now === 1}.`, { pair: [i] }, { [now ? 'good' : 'bad']: [i] })
          } else {
            const want = verb === 'yellow' ? 1 : 0, stored = want ^ turned, same = side[i] === stored
            if (!same) { side[i] = stored; lit += want ? 1 : -1 }
            out.push(null)
            yield draw(same ? ['want', 'same'] : ['want', 'set'], `${verb} ${i}: with the note ${turned}, ${verb} is stored as ${stored}. ${same ? 'That stands there already, so nothing changes.' : `Write it, and ${want ? 'one more is' : 'one less is'} yellow.`}`, { [same ? 'gone' : 'now']: [i] }, { [same ? 'gone' : 'now']: [i] })
          }
        }
        return out
      },
      code: {
        python: `
class PlateBoard:
    def __init__(self, plates):
        self.side = list(plates)                 #@ begin
        self.turned = 0                          #@ begin
        self.lit = sum(plates)                   #@ begin

    def put(self, i, want):
        stored = want ^ self.turned              #@ want
        if self.side[i] == stored:               #@ want
            return                               #@ same
        self.side[i] = stored                    #@ set
        self.lit += 1 if want else -1            #@ set

    def yellow(self, i):
        self.put(i, 1)

    def black(self, i):
        self.put(i, 0)

    def turn_all(self):
        self.turned ^= 1                         #@ turn
        self.lit = len(self.side) - self.lit     #@ turn

    def is_yellow(self, i):
        return self.side[i] ^ self.turned == 1   #@ look

    def count(self):
        return self.lit                          #@ count
`,
        js: `
class PlateBoard {
  constructor(plates) {
    this.side = [...plates];                     //@ begin
    this.turned = 0;                             //@ begin
    this.lit = 0;                                //@ begin
    for (const side of plates) this.lit += side;  //@ begin
  }
  put(i, want) {
    const stored = want ^ this.turned;           //@ want
    if (this.side[i] === stored) return;         //@ want same
    this.side[i] = stored;                       //@ set
    this.lit += want ? 1 : -1;                   //@ set
  }
  yellow(i) {
    this.put(i, 1);
  }
  black(i) {
    this.put(i, 0);
  }
  turnAll() {
    this.turned ^= 1;                            //@ turn
    this.lit = this.side.length - this.lit;      //@ turn
  }
  isYellow(i) {
    return (this.side[i] ^ this.turned) === 1;   //@ look
  }
  count() {
    return this.lit;                             //@ count
  }
}
`,
        java: `
class PlateBoard {
  private final int[] side;
  private int turned = 0;                        //@ begin
  private int lit = 0;                           //@ begin

  PlateBoard(int[] plates) {
    side = plates.clone();                       //@ begin
    for (int s : plates) lit += s;               //@ begin
  }

  private void put(int i, int want) {
    int stored = want ^ turned;                  //@ want
    if (side[i] == stored) return;               //@ want same
    side[i] = stored;                            //@ set
    lit += want == 1 ? 1 : -1;                   //@ set
  }

  void yellow(int i) {
    put(i, 1);
  }

  void black(int i) {
    put(i, 0);
  }

  void turnAll() {
    turned ^= 1;                                 //@ turn
    lit = side.length - lit;                     //@ turn
  }

  boolean isYellow(int i) {
    return (side[i] ^ turned) == 1;              //@ look
  }

  int count() {
    return lit;                                  //@ count
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PlateBoard {
  vector<int> side;
  int turned = 0;                                //@ begin
  int lit = 0;                                   //@ begin

  void put(int i, int want) {
    int stored = want ^ turned;                  //@ want
    if (side[i] == stored) return;               //@ want same
    side[i] = stored;                            //@ set
    lit += want ? 1 : -1;                        //@ set
  }

 public:
  PlateBoard(const vector<int>& plates) : side(plates) {  //@ begin
    for (int s : plates) lit += s;               //@ begin
  }

  void yellow(int i) {
    put(i, 1);
  }

  void black(int i) {
    put(i, 0);
  }

  void turnAll() {
    turned ^= 1;                                 //@ turn
    lit = side.size() - lit;                     //@ turn
  }

  bool isYellow(int i) {
    return (side[i] ^ turned) == 1;              //@ look
  }

  int count() {
    return lit;                                  //@ count
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Stores the colour without looking at the note',
      js: `
class PlateBoard {
  constructor(plates) { this.side = [...plates]; this.turned = 0; }
  yellow(i) { this.side[i] = 1; }
  black(i) { this.side[i] = 0; }
  turnAll() { this.turned ^= 1; }
  isYellow(i) { return (this.side[i] ^ this.turned) === 1; }
  count() { return this.side.filter((side) => side !== this.turned).length; }
}
`,
    },
    {
      name: 'Counts a plate that did not change',
      js: `
class PlateBoard {
  constructor(plates) { this.side = [...plates]; this.turned = 0; this.lit = plates.filter((side) => side).length; }
  yellow(i) { this.side[i] = 1 ^ this.turned; this.lit++; }
  black(i) { this.side[i] = this.turned; this.lit--; }
  turnAll() { this.turned ^= 1; this.lit = this.side.length - this.lit; }
  isYellow(i) { return (this.side[i] ^ this.turned) === 1; }
  count() { return this.lit; }
}
`,
    },
    {
      name: 'Leaves the count as it was after a turn',
      js: `
class PlateBoard {
  constructor(plates) { this.side = [...plates]; this.turned = 0; this.lit = plates.filter((side) => side).length; }
  put(i, want) {
    if ((this.side[i] ^ this.turned) === want) return;
    this.side[i] = want ^ this.turned;
    this.lit += want ? 1 : -1;
  }
  yellow(i) { this.put(i, 1); }
  black(i) { this.put(i, 0); }
  turnAll() { this.turned ^= 1; }
  isYellow(i) { return (this.side[i] ^ this.turned) === 1; }
  count() { return this.lit; }
}
`,
    },
    {
      name: 'A note that never goes off',
      js: `
class PlateBoard {
  constructor(plates) { this.side = [...plates]; this.turned = 0; }
  yellow(i) { this.side[i] = 1 ^ this.turned; }
  black(i) { this.side[i] = this.turned; }
  turnAll() { this.turned = 1; }
  isYellow(i) { return (this.side[i] ^ this.turned) === 1; }
  count() { return this.side.filter((side) => side !== this.turned).length; }
}
`,
    },
    {
      name: 'Reads the list as if nobody had turned',
      js: `
class PlateBoard {
  constructor(plates) { this.side = [...plates]; this.turned = 0; this.lit = plates.filter((side) => side).length; }
  put(i, want) {
    if ((this.side[i] ^ this.turned) === want) return;
    this.side[i] = want ^ this.turned;
    this.lit += want ? 1 : -1;
  }
  yellow(i) { this.put(i, 1); }
  black(i) { this.put(i, 0); }
  turnAll() { this.turned ^= 1; this.lit = this.side.length - this.lit; }
  isYellow(i) { return this.side[i] === 1; }
  count() { return this.lit; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the note when one plate is set', text: 'While the board is turned, a stored 1 is shown as black. To make a plate yellow you have to store a 0 then. Without that the plate looks wrong at once.', wrong: 'Stores the colour without looking at the note', shows: { plates: [0, 1, 0], calls: [['turnAll'], ['yellow', 1], ['isYellow', 1]] } },
    { title: 'Counting calls and not changes', text: 'A plate that is yellow already stays one yellow plate when it is set again. Compare first, and change the count only if the plate changes.', wrong: 'Counts a plate that did not change', shows: { plates: [1, 0], calls: [['yellow', 0], ['count']] } },
    { title: 'Turning the plates, but not the count', text: 'If 1 of 3 plates was yellow, 2 are after a turn. The count is a second fact about the same board, so the turn has to change both.', wrong: 'Leaves the count as it was after a turn', shows: { plates: [0, 0, 1], calls: [['turnAll'], ['count']] } },
    { title: 'Setting the note to 1 with each turn', text: 'The second turn must set it back to 0. Use `turned = 1 − turned`, or an exclusive or with 1.', wrong: 'A note that never goes off', shows: { plates: [1, 1, 0], calls: [['turnAll'], ['turnAll'], ['count']] } },
  ],
  questions: [
    { q: 'Why does this matter for segment trees?', a: 'There every node stands for a stretch of the list and has such a note of its own. A whole stretch is then switched by changing one note, and the note is only handed further down when somebody needs a smaller part of it.' },
    { q: 'How can all plates be made yellow at once?', a: 'With a time stamp. Remember when “all yellow” was last called, and for each plate when it was last set by itself. The newer of the two counts. An old stamp is never cleared, so this takes one step as well.' },
    { q: 'Is the exclusive or needed?', a: 'No. `side[i] !== turned` says the same as `side[i] ^ turned` being 1: the plate shows yellow if the stored side and the note differ.' },
    { q: 'What if the board has to be printed?', a: 'Then all n plates are read, each through the note. That takes n steps, but only for this call and not for each turn.' },
  ],
  related: ['flip-lamps-and-count-them', 'add-to-a-range-ask-for-a-range', 'fill-a-range-with-one-value'],
}
