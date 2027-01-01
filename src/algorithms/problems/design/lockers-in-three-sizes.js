const MOST = 100000
const SIZES = ['S', 'M', 'L']
const WORD = { S: 'small', M: 'middle', L: 'large' }
const many = (k, call) => Array.from({ length: k }, () => call)

export default {
  rank: 31001,
  title: 'Lockers in three sizes',
  also: ['parking system with three slot sizes', 'design a parking lot with counters', 'luggage locker counter'],
  level: 'easy',
  sections: ['arrays'],
  parts: { design: 'small-machines' },
  tags: ['design', 'counting', 'simulation'],
  topics: ['arrays'],
  about: 'A station has small, middle and large lockers. Say for each piece of luggage whether it finds a locker of its own size.',

  task: [
    'A railway station has lockers in three sizes, and you know how many of each: `small`, `middle` and `large`. Build the class `Lockers` for its display. A size is one of the letters `S`, `M` and `L`. At first all lockers are empty.',
    '`bring(size)` says that somebody comes with a piece of luggage of this size. If a locker of just this size is free, the piece goes in and the answer is `true`. If not, the answer is `false`, even when a larger locker is free, and the owner walks away with the luggage.',
    '`fetch(size)` says that somebody takes a piece of this size out again, and the answer is `true`. If no piece of this size lies in a locker, the person is at the wrong station: the answer is `false`, and nothing changes.',
  ],
  call: {
    kind: 'class',
    name: 'Lockers',
    takes: {
      small: { type: 'int', label: 'Small lockers', min: 0, max: MOST, most: 6 },
      middle: { type: 'int', label: 'Middle lockers', min: 0, max: MOST, most: 6 },
      large: { type: 'int', label: 'Large lockers', min: 0, max: MOST, most: 6 },
      calls: { type: 'calls', label: 'Calls, one after the other', least: 1, upTo: 200000, most: 12 },
    },
    does: { bring: { takes: { size: 'char' }, gives: 'bool' }, fetch: { takes: { size: 'char' }, gives: 'bool' } },
    valid: ({ calls }) => (calls.every(([, size]) => SIZES.includes(size)) ? undefined : 'A size is S, M or L.'),
  },
  examples: [
    { in: { small: 1, middle: 2, large: 1, calls: [['bring', 'S'], ['bring', 'S'], ['bring', 'M'], ['fetch', 'S'], ['bring', 'S'], ['fetch', 'L'], ['bring', 'L']] }, out: [true, false, true, true, true, false, true], why: 'The second small piece is turned away, although two middle lockers are free. After the first one was fetched there is room for the next small piece. No large piece lies in a locker yet, so there is nothing to fetch.' },
    { in: { small: 0, middle: 1, large: 2, calls: [['fetch', 'M'], ['bring', 'M'], ['bring', 'M'], ['bring', 'S']] }, out: [false, true, false, false], why: 'The fetch at the beginning changes nothing, so there is still one middle locker and not two. This station has no small lockers at all.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'Looking through 100,000 lockers for each of them makes 20 billion looks.' },
    { is: '0 to 100,000 lockers of each size', so: 'A size may be missing completely. Then every piece of that size is turned away.' },
  ],
  hints: [
    'Nobody asks which locker a piece lies in. What is the least you have to know to say yes or no?',
    'How does that one number for each size change when a piece goes in, and when one is turned away? Be careful with the second.',
    'To notice somebody at the wrong station you need a second number for each size, and that one never changes.',
  ],
  asks: {
    views: { lockers: { type: 'grid', look: 'table', label: 'lockers, with the pieces in them' } },
    *steps() {
      const draw = (say, s, m, l, tone = {}) => ({ say, lockers: { rows: [s, m, l], left: ['small', 'middle', 'large'], tone } })
      yield draw('One small locker, two middle ones and a large one. All are empty.', [''], ['', ''], [''])
      yield draw('A small piece comes and gets the small locker. The answer is true.', ['S'], ['', ''], [''], { good: [[0, 0]] })
      yield draw('The next small piece is turned away. The free middle lockers do not count for it.', ['S'], ['', ''], [''], { bad: [[0, 0]], gone: [[1, 0], [1, 1]] })
      yield draw('A middle piece goes into a middle locker.', ['S'], ['M', ''], [''], { good: [[1, 0]] })
      yield draw('The small piece is fetched, and the next one that comes finds room again.', ['S'], ['M', ''], [''], { good: [[0, 0]] })
      yield draw('Somebody wants to fetch a large piece, but none was brought. The answer is false.', ['S'], ['M', ''], [''], { bad: [[2, 0]] })
      yield draw('The large locker is still one locker, and it takes the large piece at the end.', ['S'], ['M', ''], ['L'], { good: [[2, 0]] })
    },
  },
  hidden: [
    { name: 'The very first call', in: { small: 0, middle: 1, large: 0, calls: [['fetch', 'M']] }, breaks: 'Believing that there is something to fetch. Nobody has brought a middle piece yet.', catches: ['Opens a locker although none is in use'] },
    { name: 'A station without lockers', in: { small: 0, middle: 0, large: 0, calls: [['bring', 'S'], ['bring', 'M'], ['bring', 'L'], ['fetch', 'L']] }, breaks: 'Giving a piece out of an empty station. Nothing was ever put in here, so the fetch is refused like everything else.', catches: ['Opens a locker although none is in use'] },
    { name: 'Only larger ones are free', in: { small: 1, middle: 0, large: 2, calls: [['bring', 'S'], ['bring', 'M'], ['bring', 'S'], ['bring', 'L'], ['bring', 'L']] }, breaks: 'Using a larger locker when its own size is full. Then the two large pieces find their lockers taken.', catches: ['Takes a larger locker when its own size is full', 'Counts all free lockers together'] },
    { name: 'Only a smaller one is free', in: { small: 3, middle: 0, large: 0, calls: [['bring', 'L'], ['bring', 'M'], ['bring', 'S']] }, breaks: 'One number for all free lockers. Three are free here, but none of them takes a large or a middle piece.', catches: ['Counts all free lockers together'] },
    { name: 'Turned away, then one is fetched', in: { small: 0, middle: 1, large: 0, calls: [['bring', 'M'], ['bring', 'M'], ['fetch', 'M'], ['bring', 'M']] }, breaks: 'Counting the piece that was turned away. The number of free lockers falls to -1, and after the fetch it is 0 and not 1.', catches: ['Counts pieces that were turned away'] },
    { name: 'Turned away three times', in: { small: 0, middle: 0, large: 2, calls: [['bring', 'L'], ['bring', 'L'], ['bring', 'L'], ['bring', 'L'], ['bring', 'L'], ['fetch', 'L'], ['bring', 'L'], ['bring', 'L']] }, breaks: 'The same slip, three pieces deep. One locker was emptied, so exactly one more piece goes in.', catches: ['Counts pieces that were turned away'] },
    { name: 'Fetched once too often', in: { small: 2, middle: 0, large: 0, calls: [['bring', 'S'], ['fetch', 'S'], ['fetch', 'S'], ['bring', 'S'], ['bring', 'S'], ['bring', 'S']] }, breaks: 'Adding a free locker for somebody at the wrong station. Two small lockers would become three.', catches: ['Opens a locker although none is in use'] },
    { name: 'Fetch a size that is not there', in: { small: 1, middle: 1, large: 1, calls: [['bring', 'S'], ['fetch', 'M'], ['bring', 'M'], ['bring', 'M'], ['fetch', 'S']] }, breaks: 'Looking only whether anything at all is in use. A small piece lies there, but the person wants a middle one.', catches: ['Opens a locker although none is in use', 'Counts all free lockers together'] },
    { name: 'Largest size, all lockers full', size: 200000, make: 'worst', breaks: 'Searching for a free locker one by one. 100,000 times all 100,000 small lockers are looked at, and none is free.', catches: ['mark-each-locker'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'A number that is wrong by one somewhere. After many thousand pieces in all sizes it gives a wrong answer.', catches: ['mark-each-locker', 'Takes a larger locker when its own size is full', 'Counts pieces that were turned away', 'Counts all free lockers together'] },
  ],
  random(r, n = r.int(3, 11)) {
    const room = n > 11 ? () => Math.min(MOST, Math.max(1, Math.floor(n / 5)) + r.int(0, 9)) : () => r.int(0, 2)
    const call = (i) => (n > 11 && i < (n * 3) / 4 ? ['bring', r.pick(SIZES)] : [r.chance(0.6) ? 'bring' : 'fetch', r.pick(SIZES)])
    return { small: room(), middle: room(), large: room(), calls: r.list(n, call) }
  },
  worst: (n) => ({ small: Math.min(MOST, n >> 1), middle: Math.min(MOST, n >> 1), large: Math.min(MOST, n >> 1), calls: many(n, ['bring', 'S']) }),

  approaches: [
    {
      id: 'mark-each-locker',
      name: 'Mark every single locker',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'For n calls and m lockers of each size. A piece that is turned away was compared with every locker of its size: 200,000 calls and 100,000 lockers make 20 billion looks.',
      idea: [
        'Build the station as it stands there: for each size a row of lockers, and each one is full or empty.',
        'For a piece that comes, go along the row of its size and take the first empty locker. For one that is fetched, go along the same row and empty the first full one. If you reach the end of the row, the answer is `false`.',
      ],
      right: 'The row holds just what stands in the station, so walking along it finds an empty or a full locker whenever there is one. Which of the full ones is emptied does not matter, because all answers depend only on how many are full.',
      use: 'When people also want to know which locker is theirs. Then each one needs a place of its own in the program.',
      views: { lockers: { type: 'grid', look: 'table', label: 'lockers, x is a full one' } },
      *steps({ small, middle, large, calls }) {
        const full = { S: Array(small).fill(false), M: Array(middle).fill(false), L: Array(large).fill(false) }, out = []
        const draw = (at, say, size, tone = {}) => ({ at, say, vars: {}, lockers: { rows: SIZES.map((s) => full[s].map((x) => (x ? 'x' : ''))), left: SIZES.map((s) => WORD[s]), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((i) => [SIZES.indexOf(size), i])])) } })
        yield draw('begin', `One mark for each locker: ${small} small, ${middle} middle and ${large} large. All are empty.`)
        for (const [verb, size] of calls) {
          const row = full[size], want = verb === 'fetch', i = row.indexOf(want), seen = row.map((_, k) => k).filter((k) => i < 0 || k < i)
          out.push(i >= 0)
          if (i >= 0) {
            row[i] = !want
            yield draw(['look', want ? 'clear' : 'put'], want ? `A ${WORD[size]} piece is fetched: locker ${i + 1} of this row is full, so empty it. True.` : `A ${WORD[size]} piece comes. ${seen.length ? `${seen.length === 1 ? 'The first locker is' : `The first ${seen.length} are`} full, number ${i + 1} is free.` : 'The first locker of its row is free.'} True.`, size, { now: [i], gone: seen })
          } else {
            yield draw([...(row.length ? ['look'] : []), want ? 'nothing' : 'refuse'], !row.length ? `There are no ${WORD[size]} lockers here. False.` : want ? `Somebody wants a ${WORD[size]} piece, but the walk along the row finds no full locker. False.` : `Another ${WORD[size]} piece: ${row.length === 1 ? 'the only locker of this row is' : `all ${row.length} lockers of this row are`} full. False.`, size, { bad: seen })
          }
        }
        yield draw([], 'All calls are answered. Each one walked along a row, and which locker it found was never asked.')
        return out
      },
      code: {
        python: `
class Lockers:
    def __init__(self, small, middle, large):
        self.full = {                            #@ begin
            "S": [False] * small,                #@ begin
            "M": [False] * middle,               #@ begin
            "L": [False] * large,                #@ begin
        }

    def bring(self, size):
        row = self.full[size]
        for i in range(len(row)):
            if not row[i]:                       #@ look
                row[i] = True                    #@ put
                return True                      #@ put
        return False                             #@ refuse

    def fetch(self, size):
        row = self.full[size]
        for i in range(len(row)):
            if row[i]:                           #@ look
                row[i] = False                   #@ clear
                return True                      #@ clear
        return False                             #@ nothing
`,
        js: `
class Lockers {
  constructor(small, middle, large) {
    this.full = {                                //@ begin
      S: new Array(small).fill(false),           //@ begin
      M: new Array(middle).fill(false),          //@ begin
      L: new Array(large).fill(false),           //@ begin
    };
  }
  bring(size) {
    const row = this.full[size];
    for (let i = 0; i < row.length; i++) {
      if (!row[i]) {                             //@ look
        row[i] = true;                           //@ put
        return true;                             //@ put
      }
    }
    return false;                                //@ refuse
  }
  fetch(size) {
    const row = this.full[size];
    for (let i = 0; i < row.length; i++) {
      if (row[i]) {                              //@ look
        row[i] = false;                          //@ clear
        return true;                             //@ clear
      }
    }
    return false;                                //@ nothing
  }
}
`,
        java: `
class Lockers {
  private final boolean[][] full;

  Lockers(int small, int middle, int large) {
    full = new boolean[][]{new boolean[small], new boolean[middle], new boolean[large]};   //@ begin
  }

  boolean bring(char size) {
    boolean[] row = full["SML".indexOf(size)];
    for (int i = 0; i < row.length; i++) {
      if (!row[i]) {                             //@ look
        row[i] = true;                           //@ put
        return true;                             //@ put
      }
    }
    return false;                                //@ refuse
  }

  boolean fetch(char size) {
    boolean[] row = full["SML".indexOf(size)];
    for (int i = 0; i < row.length; i++) {
      if (row[i]) {                              //@ look
        row[i] = false;                          //@ clear
        return true;                             //@ clear
      }
    }
    return false;                                //@ nothing
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

class Lockers {
  vector<vector<bool>> full;

  vector<bool>& rowOf(char size) { return full[string("SML").find(size)]; }

 public:
  Lockers(int small, int middle, int large)
      : full{vector<bool>(small), vector<bool>(middle), vector<bool>(large)} {}   //@ begin

  bool bring(char size) {
    vector<bool>& row = rowOf(size);
    for (size_t i = 0; i < row.size(); i++) {
      if (!row[i]) {                             //@ look
        row[i] = true;                           //@ put
        return true;                             //@ put
      }
    }
    return false;                                //@ refuse
  }

  bool fetch(char size) {
    vector<bool>& row = rowOf(size);
    for (size_t i = 0; i < row.size(); i++) {
      if (row[i]) {                              //@ look
        row[i] = false;                          //@ clear
        return true;                             //@ clear
      }
    }
    return false;                                //@ nothing
  }
};
`,
      },
    },
    {
      id: 'count-the-free-ones',
      name: 'Count the free ones of each size',
      time: 'O(n)', space: 'O(1)',
      cost: 'For n calls in total. Each call compares two numbers and changes one, whether the station has ten lockers or 300,000.',
      idea: [
        'Ask what the answers need. “Is a small one free?” needs the number of free small lockers, and nothing about where they are. So three numbers take the place of three rows.',
        'A piece goes in: one less is free. A piece is fetched: one more. A call that is refused changes nothing at all.',
        'To see that nothing lies in the lockers of a size, compare the free ones with all there are. If the numbers are equal, there is nothing to fetch.',
      ],
      right: 'The number of free lockers goes down exactly when a piece goes in, and up exactly when one comes out. So it is always the true number, and it never leaves the range from 0 to all. 0 means full, all means empty, and these are the only two questions.',
      use: 'Whenever only “is there one left” is asked, as with tickets, loan bikes or places in a car park.',
      views: { lockers: { type: 'grid', look: 'table', label: 'two numbers for each size' } },
      *steps({ small, middle, large, calls }) {
        const all = [small, middle, large], free = [...all], out = []
        const draw = (at, say, size, tone) => ({ at, say, vars: {}, lockers: { rows: [free, all], top: SIZES, left: ['free', 'all'], tone: size ? tone : {} } })
        yield draw('begin', 'For each size write down how many lockers are free and how many there are in all. At first the two are equal.')
        for (const [verb, size] of calls) {
          const s = SIZES.indexOf(size), before = free[s]
          if (verb === 'bring') {
            const yes = before > 0
            if (yes) free[s]--
            out.push(yes)
            yield draw(['full', yes ? 'put' : 'refuse'], yes ? `bring ${size}: ${before} free, so there is room. One less is free now: ${free[s]}.` : `bring ${size}: 0 are free. Turned away, and the number stays 0.`, size, { [yes ? 'good' : 'bad']: [[0, s]] })
          } else {
            const yes = before < all[s]
            if (yes) free[s]++
            out.push(yes)
            yield draw(['empty', yes ? 'clear' : 'nothing'], yes ? `fetch ${size}: ${before} of ${all[s]} ${before === 1 ? 'is' : 'are'} free, so something lies there. One more is free now: ${free[s]}.` : `fetch ${size}: ${before} of ${all[s]} ${before === 1 ? 'is' : 'are'} free, so nothing lies there. Refused, and nothing changes.`, size, { [yes ? 'good' : 'bad']: [[0, s], [1, s]] })
          }
        }
        yield draw([], 'All calls are answered. No call ever looked at a single locker.')
        return out
      },
      code: {
        python: `
class Lockers:
    def __init__(self, small, middle, large):
        self.all = {"S": small, "M": middle, "L": large}   #@ begin
        self.free = dict(self.all)               #@ begin

    def bring(self, size):
        if self.free[size] == 0:                 #@ full
            return False                         #@ refuse
        self.free[size] -= 1                     #@ put
        return True                              #@ put

    def fetch(self, size):
        if self.free[size] == self.all[size]:    #@ empty
            return False                         #@ nothing
        self.free[size] += 1                     #@ clear
        return True                              #@ clear
`,
        js: `
class Lockers {
  constructor(small, middle, large) {
    this.all = { S: small, M: middle, L: large };   //@ begin
    this.free = { ...this.all };                 //@ begin
  }
  bring(size) {
    if (this.free[size] === 0) return false;     //@ full refuse
    this.free[size]--;                           //@ put
    return true;                                 //@ put
  }
  fetch(size) {
    if (this.free[size] === this.all[size]) return false;   //@ empty nothing
    this.free[size]++;                           //@ clear
    return true;                                 //@ clear
  }
}
`,
        java: `
class Lockers {
  private final int[] all, free;

  Lockers(int small, int middle, int large) {
    all = new int[]{small, middle, large};       //@ begin
    free = all.clone();                          //@ begin
  }

  boolean bring(char size) {
    int s = "SML".indexOf(size);
    if (free[s] == 0) return false;              //@ full refuse
    free[s]--;                                   //@ put
    return true;                                 //@ put
  }

  boolean fetch(char size) {
    int s = "SML".indexOf(size);
    if (free[s] == all[s]) return false;         //@ empty nothing
    free[s]++;                                   //@ clear
    return true;                                 //@ clear
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

class Lockers {
  vector<int> all, free;

  static int placeOf(char size) { return string("SML").find(size); }

 public:
  Lockers(int small, int middle, int large)
      : all{small, middle, large}, free(all) {}   //@ begin

  bool bring(char size) {
    int s = placeOf(size);
    if (free[s] == 0) return false;              //@ full refuse
    free[s]--;                                   //@ put
    return true;                                 //@ put
  }

  bool fetch(char size) {
    int s = placeOf(size);
    if (free[s] == all[s]) return false;         //@ empty nothing
    free[s]++;                                   //@ clear
    return true;                                 //@ clear
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts pieces that were turned away',
      js: `
class Lockers {
  constructor(small, middle, large) { this.all = { S: small, M: middle, L: large }; this.free = { ...this.all }; }
  bring(size) { return --this.free[size] >= 0; }
  fetch(size) {
    if (this.free[size] === this.all[size]) return false;
    this.free[size]++;
    return true;
  }
}
`,
    },
    {
      name: 'Takes a larger locker when its own size is full',
      js: `
class Lockers {
  constructor(small, middle, large) { this.all = [small, middle, large]; this.free = [...this.all]; }
  bring(size) {
    for (let s = 'SML'.indexOf(size); s < 3; s++) if (this.free[s] > 0) { this.free[s]--; return true; }
    return false;
  }
  fetch(size) {
    const s = 'SML'.indexOf(size);
    if (this.free[s] === this.all[s]) return false;
    this.free[s]++;
    return true;
  }
}
`,
    },
    {
      name: 'Opens a locker although none is in use',
      js: `
class Lockers {
  constructor(small, middle, large) { this.free = { S: small, M: middle, L: large }; }
  bring(size) {
    if (this.free[size] === 0) return false;
    this.free[size]--;
    return true;
  }
  fetch(size) { this.free[size]++; return true; }
}
`,
    },
    {
      name: 'Counts all free lockers together',
      js: `
class Lockers {
  constructor(small, middle, large) { this.all = this.free = small + middle + large; }
  bring() {
    if (this.free === 0) return false;
    this.free--;
    return true;
  }
  fetch() {
    if (this.free === this.all) return false;
    this.free++;
    return true;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting down before asking', text: 'Taking one off first and then testing for “not below 0” is short, and it works as long as nobody fetches anything. But a piece that was turned away leaves the number at -1, and the next locker that is emptied only brings it back to 0.', wrong: 'Counts pieces that were turned away', shows: { small: 1, middle: 0, large: 0, calls: [['bring', 'S'], ['bring', 'S'], ['fetch', 'S'], ['bring', 'S']] } },
    { title: 'Being helpful with a larger locker', text: 'A small bag would fit into a large locker, but the task says that only its own size counts. Whoever gives a larger one away turns other people away later.', wrong: 'Takes a larger locker when its own size is full', shows: { small: 0, middle: 1, large: 0, calls: [['bring', 'S'], ['bring', 'M']] } },
    { title: 'Believing everybody who fetches', text: 'If somebody asks for a piece that was never brought, no locker gets free. Without the second number the station ends up with more lockers than were built.', wrong: 'Opens a locker although none is in use', shows: { small: 0, middle: 0, large: 1, calls: [['fetch', 'L'], ['bring', 'L'], ['bring', 'L']] } },
  ],
  questions: [
    { q: 'Why is there no list of lockers in the better solution?', a: 'Because no question is about a certain locker. What a class has to remember follows from what its calls return. Here that is only yes or no for a size, and a number for each size is enough for it.' },
    { q: 'What changes when everybody has to get a locker number?', a: 'Then you have to know which ones are free, not only how many. A list of free numbers for each size does that: take the last one off for a new piece, and put the number back when it is fetched.' },
    { q: 'Could I count the full lockers instead of the free ones?', a: 'Yes, that is the same with the signs turned. A piece goes in while the full ones are fewer than all, and one can be fetched while they are more than 0.' },
    { q: 'How would I add a fourth size?', a: 'With one more letter and one more number. Because both calls work with the size they are given, none of the lines that compare or count has to change.' },
  ],
  related: ['smallest-free-seat-number', 'room-for-one-more-booking', 'points-with-an-undo-key'],
}
