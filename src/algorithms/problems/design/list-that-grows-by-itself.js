const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const stamps = (n) => (n === 1 ? 'one stamp' : `${n} stamps`)
const adds = (...list) => list.map((x) => ['add', x])
const shown = (album) => album.map((x) => (x < 0 ? '' : x))

export default {
  rank: 31004,
  title: 'List that grows by itself',
  known: ['Dynamic array'],
  also: ['dynamic array implementation', 'arraylist from scratch', 'vector that doubles its capacity'],
  level: 'easy',
  sections: ['arrays'],
  parts: { design: 'large-and-lasting' },
  tags: ['design', 'simulation', 'counting'],
  topics: ['arrays'],
  about: 'An album has a fixed number of places. When it is full, everything moves into one twice as large. What does the moving cost?',

  task: [
    'Inside a computer every list has a fixed length, and yet lists seem to grow. Build it yourself with a stamp album. The first album has `places` places, and a full album is never made longer.',
    'In the class `Album(places)`, `add(stamp)` puts a stamp into the first empty place. If all places are taken, you first buy an album with twice as many places and move every stamp over, in the same order. `giveAway()` takes the last stamp out and returns it, or -1 if there is none. The album stays as large as it is.',
    '`at(place)` returns the stamp at a place, counted from 0, or -1 if no stamp is there. `moved()` returns how many times in all a stamp was moved from one album to the next.',
  ],
  call: {
    kind: 'class',
    name: 'Album',
    takes: {
      places: { type: 'int', label: 'Places in the first album', min: 1, max: 1000, most: 6 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 200000, most: 12 },
    },
    does: { add: { takes: { stamp: 'int' } }, giveAway: { gives: 'int' }, at: { takes: { place: 'int' }, gives: 'int' }, moved: { gives: 'int' } },
  },
  examples: [
    { in: { places: 2, calls: [['add', 30], ['add', 50], ['moved'], ['add', 10], ['moved'], ['giveAway'], ['at', 2], ['add', 80], ['at', 2], ['moved']] }, out: [null, null, 0, null, 2, 10, -1, null, 80, 2], why: 'Two stamps fill the first album, and nothing has to move yet. The third one does not fit: 30 and 50 move into an album with four places. There is still room when 80 comes, so the number stays 2.' },
    { in: { places: 1, calls: [['add', 6], ['add', 6], ['add', 4], ['add', 9], ['add', 5], ['moved'], ['at', 1]] }, out: [null, null, null, null, null, 7, 6], why: 'The albums have 1, 2, 4 and 8 places. First 1 stamp moves, then 2, then 4. Together that is 7.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'Walking from the front to the first empty place for every stamp makes up to 20 billion steps.' },
    { is: '1 to 1,000 places in the first album', so: 'An album is never twice as large as it has to be. So fewer than 400,000 stamps are moved in all.' },
    { is: 'Stamps and places from 0 to 1,000,000,000', so: '-1 is free as a mark for “no stamp”. A place can lie far behind the end of the album.' },
  ],
  hints: [
    'Which place does the next stamp get, and which one does `giveAway` empty? There is one number that answers both.',
    'When exactly do you need a larger album: when the last place was filled, or when the next stamp comes?',
    'A stamp that was given away may still be written in your list. How does `at` know that it does not count any more?',
  ],
  asks: {
    views: { old: { type: 'row', label: 'album before' }, album: { type: 'row', label: 'album now' } },
    *steps() {
      const draw = (say, album, tone = {}, old = [], was = {}) => ({ say, old: { cells: old, tone: was }, album: { cells: album, tone } })
      yield draw('The first album has two places. 30 and 50 fill it. Nothing was moved so far.', [30, 50], { good: [0, 1] })
      yield draw('Now a 10 comes, and there is no place left. An album cannot be made longer.', [30, 50], { bad: [0, 1] })
      yield draw('So buy one with four places and move 30 and 50 over. That is 2 moved stamps.', [30, 50, '', ''], { now: [0, 1] }, [30, 50], { gone: [0, 1] })
      yield draw('Then the 10 gets the first empty place. It is new, so it does not count as moved.', [30, 50, 10, ''], { good: [2] })
      yield draw('The 10 is given away. The album keeps its four places, and place 2, counted from 0, is empty.', [30, 50, '', ''], { now: [2] })
      yield draw('80 comes and finds room at once. In all 2 stamps were moved.', [30, 50, 80, ''], { good: [2] })
    },
  },
  hidden: [
    { name: 'Nothing but a question', in: { places: 1, calls: [['moved']] }, breaks: 'Counting a move before there was one. Nobody has put a stamp in.' },
    { name: 'An empty album', in: { places: 3, calls: [['giveAway'], ['at', 0], ['add', 4], ['at', 0], ['giveAway'], ['giveAway'], ['moved']] }, breaks: 'Going below zero stamps when somebody asks an empty album. Then the 4 does not get place 0.', catches: ['Goes below zero stamps'] },
    { name: 'Just full', in: { places: 3, calls: [...adds(5, 1, 7), ['moved']] }, breaks: 'Buying the next album as soon as the last place is taken. Nobody needs it yet, and nothing is moved.', catches: ['Moves as soon as the last place is taken'] },
    { name: 'One more than full', in: { places: 3, calls: [...adds(5, 1, 7, 2), ['moved'], ['at', 3]] }, breaks: 'Counting the new stamp as well. Three stamps are moved, and the fourth only gets its place.', catches: ['Counts the new stamp as moved'] },
    { name: 'Full again and again', in: { places: 2, calls: [...adds(...range(11, 28)), ['moved'], ['at', 16]] }, breaks: 'Buying albums that are only a little larger. With 2, 4, 8, 16 and 32 places 30 stamps are moved, with 2, 4, 6 and so on it is 72.', catches: ['Buys only as many places as at first', 'Counts the new stamp as moved'] },
    { name: 'Back and forth at the edge', in: { places: 2, calls: [...adds(8, 3, 9), ['giveAway'], ...adds(1), ['giveAway'], ...adds(7), ['moved']] }, breaks: 'Forgetting that the album is large already. Two stamps are in it again and again, but only once was it full with two.', catches: ['Forgets that the album stays large'] },
    { name: 'The place behind the last stamp', in: { places: 4, calls: [...adds(6, 8), ['giveAway'], ['at', 1], ['at', 0], ['at', 4]] }, breaks: 'Reading a stamp that was given away. The 8 may still be written in the list, but place 1 is empty.', catches: ['Shows stamps that were given away'] },
    { name: 'Emptied and filled again', in: { places: 1, calls: [...adds(5, 0, 6), ['giveAway'], ['giveAway'], ['giveAway'], ['giveAway'], ...adds(0, 2), ['at', 1], ['at', 2], ['moved']] }, breaks: 'Beginning with a small album after all stamps are gone. It still has four places, and the 6 is not at place 2 any more.', catches: ['Shows stamps that were given away', 'Forgets that the album stays large', 'Goes below zero stamps'] },
    { name: 'A place far away', in: { places: 2, calls: [...adds(MOST), ['at', MOST], ['at', 1], ['at', 0]] }, breaks: 'Reading behind the end of the album. In some languages that ends the program, and the right answer is -1.' },
    { name: 'Largest size, stamp after stamp', size: 200000, make: 'worst', breaks: 'Walking from the front to the first empty place. For the last of 200,000 stamps that is a walk past all others.', catches: ['walk-to-the-gap', 'Buys only as many places as at first'] },
    { name: 'Largest size, at the edge', size: 200000, make: (r, n) => { const k = 2 ** Math.floor(Math.log2(n / 2)); return { places: 1, calls: [...adds(...range(0, k + 1)), ...range(0, n - k - 2).map((i) => (i % 2 ? ['add', i] : ['giveAway'])), ['moved']] } }, breaks: 'An album that shrinks or is bought again at the same number of stamps. Here one stamp goes and comes 67,000 times at just that point.', catches: ['walk-to-the-gap', 'Forgets that the album stays large'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Any number that is wrong by one. Stamps come and go, and places behind the end are asked for as well.', catches: ['walk-to-the-gap', 'Shows stamps that were given away', 'Counts the new stamp as moved'] },
  ],
  random(r, n = r.int(4, 12)) {
    const small = n <= 12
    let count = 0
    return { places: small ? r.int(1, 3) : 1000, calls: r.list(n, () => {
      const verb = r.pick(['add', 'add', 'add', 'add', 'giveAway', 'at', 'at', 'moved'])
      count += verb === 'add' ? 1 : verb === 'giveAway' && count ? -1 : 0
      return verb === 'add' ? [verb, small ? r.int(0, 9) : r.int(0, MOST)] : verb === 'at' ? [verb, r.chance(0.5) ? r.int(Math.max(0, count - 2), count + 1) : r.int(0, count)] : [verb]
    }) }
  },
  worst: (n) => ({ places: 1, calls: range(0, n).map((i) => (i < n - 1 ? ['add', i] : ['moved'])) }),

  approaches: [
    {
      id: 'walk-to-the-gap',
      name: 'Walk to the first empty place',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Each new stamp walks past all others: 1 + 2 + 3 and so on, about 20 billion steps for 200,000 stamps. The moving itself is the smaller part.',
      idea: [
        'Mark every empty place with -1. For a new stamp go through the album from the front until you reach an empty place.',
        'If there is none, make a list twice as long, write all stamps into it one after the other, and count them. The new one goes behind them.',
        'To give the last stamp away, walk to the first empty place again. The stamp just before it is the last one. Write a -1 there.',
      ],
      right: 'Stamps are only put in behind the last one and only taken out at the end, so there is never a gap between them. The first empty place is therefore right behind the last stamp. And the album changes only when this walk reaches its end, which means that it is full.',
      use: 'When gaps in the middle are possible too and the first one should be filled. Here it does more than is needed.',
      views: { album: { type: 'row', label: 'album' } },
      *steps({ places, calls }) {
        let album = Array(places).fill(-1), moves = 0
        const out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { moves }, album: { cells: shown(album), tone } })
        const gap = () => { const i = album.indexOf(-1); return i < 0 ? album.length : i }
        yield draw('begin', `The first album has ${places === 1 ? 'one empty place' : `${places} empty places`}.`)
        for (const [verb, x] of calls) {
          const i = gap(), steps = i === 1 ? 'past one stamp' : `past ${i} stamps`
          if (verb === 'add') {
            const full = i === album.length
            if (full) { album = [...album, ...Array(i).fill(-1)]; moves += i; yield draw(['walk', 'move'], `\`add ${x}\`: walk ${steps}, and the album is full. Move ${stamps(i)} into one with ${album.length} places.`, { now: range(0, i) }) }
            album[i] = x
            out.push(null)
            yield draw([...(full ? [] : ['walk']), 'put'], full ? `Now ${x} gets the first empty place.` : `\`add ${x}\`: ${i ? `walk ${steps} to the first empty place` : 'the first place is empty'}.`, { ...(full ? {} : { pair: range(0, i) }), good: [i] })
          } else if (verb === 'giveAway') {
            out.push(i ? album[i - 1] : -1)
            if (i) album[i - 1] = -1
            yield draw(['walk', i ? 'take' : 'none'], i ? `\`giveAway\`: walk ${steps} again. The last one, ${out.at(-1)}, goes, and its place is empty.` : '`giveAway`: the first place is empty, so there is no stamp. The answer is -1.', { pair: range(0, Math.max(0, i - 1)), bad: i ? [i - 1] : [] })
          } else if (verb === 'at') {
            out.push(x < album.length ? album[x] : -1)
            yield draw('read', `\`at ${x}\`: ${x < album.length ? (album[x] < 0 ? 'this place is empty' : `there is ${album[x]}`) : 'the album has no such place'}. The answer is ${out.at(-1)}.`, { now: x < album.length ? [x] : [] })
          } else {
            out.push(moves)
            yield draw('moved', `\`moved\`: ${moves === 0 ? 'nothing was moved so far' : `${stamps(moves)} moved in all`}.`)
          }
        }
        yield draw([], `All calls are answered. ${moves === 1 ? 'One stamp was' : `${moves} stamps were`} moved, but the walks past the stamps took far more steps in a long list.`)
        return out
      },
      code: {
        python: `
class Album:
    def __init__(self, places):
        self.album = [-1] * places               #@ begin
        self.moves = 0                           #@ begin

    def first_gap(self):
        i = 0                                    #@ walk
        while i < len(self.album) and self.album[i] != -1:   #@ walk
            i += 1
        return i                                 #@ walk

    def add(self, stamp):
        i = self.first_gap()
        if i == len(self.album):
            larger = [-1] * (2 * i)              #@ move
            for k in range(i):                   #@ move
                larger[k] = self.album[k]        #@ move
            self.album = larger                  #@ move
            self.moves += i                      #@ move
        self.album[i] = stamp                    #@ put

    def give_away(self):
        last = self.first_gap() - 1
        if last < 0:
            return -1                            #@ none
        stamp = self.album[last]                 #@ take
        self.album[last] = -1                    #@ take
        return stamp                             #@ take

    def at(self, place):
        return self.album[place] if place < len(self.album) else -1   #@ read

    def moved(self):
        return self.moves                        #@ moved
`,
        js: `
class Album {
  constructor(places) {
    this.album = new Array(places).fill(-1);     //@ begin
    this.moves = 0;                              //@ begin
  }
  firstGap() {
    let i = 0;                                   //@ walk
    while (i < this.album.length && this.album[i] !== -1) i++;   //@ walk
    return i;                                    //@ walk
  }
  add(stamp) {
    const i = this.firstGap();
    if (i === this.album.length) {
      const larger = new Array(2 * i).fill(-1);  //@ move
      for (let k = 0; k < i; k++) larger[k] = this.album[k];   //@ move
      this.album = larger;                       //@ move
      this.moves += i;                           //@ move
    }
    this.album[i] = stamp;                       //@ put
  }
  giveAway() {
    const last = this.firstGap() - 1;
    if (last < 0) return -1;                     //@ none
    const stamp = this.album[last];              //@ take
    this.album[last] = -1;                       //@ take
    return stamp;                                //@ take
  }
  at(place) {
    return place < this.album.length ? this.album[place] : -1;   //@ read
  }
  moved() {
    return this.moves;                           //@ moved
  }
}
`,
        java: `
import java.util.*;

class Album {
  private int[] album;
  private int moves = 0;                         //@ begin

  Album(int places) {
    album = new int[places];                     //@ begin
    Arrays.fill(album, -1);                      //@ begin
  }

  private int firstGap() {
    int i = 0;                                   //@ walk
    while (i < album.length && album[i] != -1) i++;   //@ walk
    return i;                                    //@ walk
  }

  void add(int stamp) {
    int i = firstGap();
    if (i == album.length) {
      int[] larger = new int[2 * i];             //@ move
      Arrays.fill(larger, -1);                   //@ move
      for (int k = 0; k < i; k++) larger[k] = album[k];   //@ move
      album = larger;                            //@ move
      moves += i;                                //@ move
    }
    album[i] = stamp;                            //@ put
  }

  int giveAway() {
    int last = firstGap() - 1;
    if (last < 0) return -1;                     //@ none
    int stamp = album[last];                     //@ take
    album[last] = -1;                            //@ take
    return stamp;                                //@ take
  }

  int at(int place) {
    return place < album.length ? album[place] : -1;   //@ read
  }

  int moved() {
    return moves;                                //@ moved
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Album {
  vector<int> album;
  int moves = 0;                                 //@ begin

  int firstGap() {
    int i = 0, places = album.size();            //@ walk
    while (i < places && album[i] != -1) i++;    //@ walk
    return i;                                    //@ walk
  }

 public:
  Album(int places) : album(places, -1) {}       //@ begin

  void add(int stamp) {
    int i = firstGap();
    if (i == (int)album.size()) {
      vector<int> larger(2 * i, -1);             //@ move
      for (int k = 0; k < i; k++) larger[k] = album[k];   //@ move
      album = larger;                            //@ move
      moves += i;                                //@ move
    }
    album[i] = stamp;                            //@ put
  }

  int giveAway() {
    int last = firstGap() - 1;
    if (last < 0) return -1;                     //@ none
    int stamp = album[last];                     //@ take
    album[last] = -1;                            //@ take
    return stamp;                                //@ take
  }

  int at(int place) {
    return place < (int)album.size() ? album[place] : -1;   //@ read
  }

  int moved() {
    return moves;                                //@ moved
  }
};
`,
      },
    },
    {
      id: 'count-along',
      name: 'Remember how many stamps are in',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. Most calls touch one place. Moving is expensive but rare: with 200,000 stamps and one place at first, 262,143 are moved in all, about 1.3 for each call.',
      idea: [
        'Keep a second number, `count`, for the stamps that are in. Places 0 to `count` − 1 are taken. So `count` is also the number of the first empty place, and nobody has to walk there.',
        'Only when `count` equals the number of places is the album full, and only when another stamp comes does that matter. Then double it and move everything.',
        'After a move half of the album is empty. So as many new stamps as were just moved fit in before the next move. That is why all moves together stay cheap.',
      ],
      right: 'The stamps always fill the places 0 to `count` − 1, because one only comes at the end and only goes at the end. What stands behind them is old and never read. And all moves together are places now minus places at first, because each move adds just as many places as it moves stamps. The album has at most twice as many places as there ever were stamps, unless it is still the first one.',
      use: 'Always. The lists of Python, Java, JavaScript and C++ work in this way, some of them with a smaller step than doubling.',
      views: { old: { type: 'row', label: 'album before' }, album: { type: 'row', label: 'album now' } },
      *steps({ places, calls }) {
        let album = Array(places).fill(-1), moves = 0, count = 0
        const out = []
        const draw = (at, say, tone = {}, old = [], was = {}) => ({ at, say, vars: { count, moves }, old: { cells: old, tone: was }, album: { cells: album.map((x, i) => (i < count ? x : '')), tone, at: count <= album.length ? { count } : {} } })
        yield draw('begin', '`count` stands at the first empty place, and that is place 0.')
        for (const [verb, x] of calls) {
          if (verb === 'add') {
            const full = count === album.length, old = album
            if (full) { album = [...album, ...Array(count).fill(-1)]; moves += count; yield draw(['full', 'move'], `\`add ${x}\`: \`count\` is ${count}, and so is the number of places. Full. Move ${stamps(count)} into ${album.length} places.`, { now: range(0, count) }, old, { gone: range(0, count) }) }
            album[count++] = x
            out.push(null)
            yield draw([...(full ? [] : ['full']), 'put'], full ? `${x} goes to place ${count - 1}. ${album.length - count ? `Now ${album.length - count} more can come before anything moves again.` : ''}`.trim() : `\`add ${x}\`: there is room, so it goes to place ${count - 1} at once.`, { good: [count - 1] })
          } else if (verb === 'giveAway') {
            out.push(count ? album[--count] : -1)
            yield draw(out.at(-1) < 0 ? 'none' : 'take', out.at(-1) < 0 ? '`giveAway`: `count` is 0, so the answer is -1.' : `\`giveAway\`: \`count\` goes back by one to ${count}, and the ${out.at(-1)} there is the answer. The album keeps its size.`, { bad: out.at(-1) < 0 ? [] : [count] })
          } else if (verb === 'at') {
            out.push(x < count ? album[x] : -1)
            yield draw('read', x < count ? `\`at ${x}\`: in front of \`count\`, so there is a stamp: ${album[x]}.` : `\`at ${x}\`: not in front of \`count\`, so the place is empty, whatever was there before. -1.`, { now: x < album.length ? [x] : [] })
          } else {
            out.push(moves)
            yield draw('moved', `\`moved\`: ${moves}. ${moves ? `That is ${album.length} places now minus ${places} at first.` : 'There was no move yet.'}`)
          }
        }
        yield draw([], `All calls are answered, and nobody walked through the album. In all ${stamps(moves)} moved.`)
        return out
      },
      code: {
        python: `
class Album:
    def __init__(self, places):
        self.album = [-1] * places               #@ begin
        self.count = 0                           #@ begin
        self.moves = 0                           #@ begin

    def add(self, stamp):
        if self.count == len(self.album):        #@ full
            larger = [-1] * (2 * self.count)     #@ move
            for k in range(self.count):          #@ move
                larger[k] = self.album[k]        #@ move
            self.album = larger                  #@ move
            self.moves += self.count             #@ move
        self.album[self.count] = stamp           #@ put
        self.count += 1                          #@ put

    def give_away(self):
        if self.count == 0:
            return -1                            #@ none
        self.count -= 1                          #@ take
        return self.album[self.count]            #@ take

    def at(self, place):
        return self.album[place] if place < self.count else -1   #@ read

    def moved(self):
        return self.moves                        #@ moved
`,
        js: `
class Album {
  constructor(places) {
    this.album = new Array(places).fill(-1);     //@ begin
    this.count = 0;                              //@ begin
    this.moves = 0;                              //@ begin
  }
  add(stamp) {
    if (this.count === this.album.length) {      //@ full
      const larger = new Array(2 * this.count).fill(-1);   //@ move
      for (let k = 0; k < this.count; k++) larger[k] = this.album[k];   //@ move
      this.album = larger;                       //@ move
      this.moves += this.count;                  //@ move
    }
    this.album[this.count] = stamp;              //@ put
    this.count++;                                //@ put
  }
  giveAway() {
    if (this.count === 0) return -1;             //@ none
    this.count--;                                //@ take
    return this.album[this.count];               //@ take
  }
  at(place) {
    return place < this.count ? this.album[place] : -1;   //@ read
  }
  moved() {
    return this.moves;                           //@ moved
  }
}
`,
        java: `
class Album {
  private int[] album;
  private int count = 0, moves = 0;              //@ begin

  Album(int places) {
    album = new int[places];                     //@ begin
  }

  void add(int stamp) {
    if (count == album.length) {                 //@ full
      int[] larger = new int[2 * count];         //@ move
      for (int k = 0; k < count; k++) larger[k] = album[k];   //@ move
      album = larger;                            //@ move
      moves += count;                            //@ move
    }
    album[count] = stamp;                        //@ put
    count++;                                     //@ put
  }

  int giveAway() {
    if (count == 0) return -1;                   //@ none
    count--;                                     //@ take
    return album[count];                         //@ take
  }

  int at(int place) {
    return place < count ? album[place] : -1;    //@ read
  }

  int moved() {
    return moves;                                //@ moved
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Album {
  vector<int> album;
  int count = 0, moves = 0;                      //@ begin

 public:
  Album(int places) : album(places) {}           //@ begin

  void add(int stamp) {
    if (count == (int)album.size()) {            //@ full
      vector<int> larger(2 * count);             //@ move
      for (int k = 0; k < count; k++) larger[k] = album[k];   //@ move
      album.swap(larger);                        //@ move
      moves += count;                            //@ move
    }
    album[count] = stamp;                        //@ put
    count++;                                     //@ put
  }

  int giveAway() {
    if (count == 0) return -1;                   //@ none
    count--;                                     //@ take
    return album[count];                         //@ take
  }

  int at(int place) {
    return place < count ? album[place] : -1;    //@ read
  }

  int moved() {
    return moves;                                //@ moved
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves as soon as the last place is taken',
      js: `
class Album {
  constructor(places) { this.places = places; this.list = []; this.moves = 0; }
  add(stamp) {
    this.list.push(stamp);
    if (this.list.length === this.places) { this.moves += this.places; this.places *= 2; }
  }
  giveAway() { return this.list.length ? this.list.pop() : -1; }
  at(place) { return place < this.list.length ? this.list[place] : -1; }
  moved() { return this.moves; }
}
`,
    },
    {
      name: 'Shows stamps that were given away',
      js: `
class Album {
  constructor(places) { this.album = new Array(places).fill(-1); this.count = 0; this.moves = 0; }
  add(stamp) {
    if (this.count === this.album.length) {
      this.moves += this.count;
      this.album = [...this.album, ...new Array(this.count).fill(-1)];
    }
    this.album[this.count++] = stamp;
  }
  giveAway() { return this.count ? this.album[--this.count] : -1; }
  at(place) { return place < this.album.length ? this.album[place] : -1; }
  moved() { return this.moves; }
}
`,
    },
    {
      name: 'Forgets that the album stays large',
      js: `
class Album {
  constructor(places) { this.first = places; this.list = []; this.moves = 0; }
  add(stamp) {
    let places = this.first;
    while (places < this.list.length) places *= 2;
    if (this.list.length === places) this.moves += places;
    this.list.push(stamp);
  }
  giveAway() { return this.list.length ? this.list.pop() : -1; }
  at(place) { return place < this.list.length ? this.list[place] : -1; }
  moved() { return this.moves; }
}
`,
    },
    {
      name: 'Counts the new stamp as moved',
      js: `
class Album {
  constructor(places) { this.places = places; this.list = []; this.moves = 0; }
  add(stamp) {
    this.list.push(stamp);
    if (this.list.length > this.places) { this.moves += this.list.length; this.places *= 2; }
  }
  giveAway() { return this.list.length ? this.list.pop() : -1; }
  at(place) { return place < this.list.length ? this.list[place] : -1; }
  moved() { return this.moves; }
}
`,
    },
    {
      name: 'Buys only as many places as at first',
      js: `
class Album {
  constructor(places) { this.first = this.places = places; this.list = []; this.moves = 0; }
  add(stamp) {
    if (this.list.length === this.places) { this.moves += this.places; this.places += this.first; }
    this.list.push(stamp);
  }
  giveAway() { return this.list.length ? this.list.pop() : -1; }
  at(place) { return place < this.list.length ? this.list[place] : -1; }
  moved() { return this.moves; }
}
`,
    },
    {
      name: 'Goes below zero stamps',
      js: `
class Album {
  constructor(places) { this.places = places; this.album = []; this.count = 0; this.moves = 0; }
  add(stamp) {
    if (this.count === this.places) { this.moves += this.count; this.places *= 2; }
    this.album[this.count++] = stamp;
  }
  giveAway() { return this.album[--this.count] ?? -1; }
  at(place) { return place < this.count ? this.album[place] : -1; }
  moved() { return this.moves; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Buying too early', text: 'A full album is no problem as long as no further stamp comes. Ask whether there is room when somebody brings one, and not right after the last place was filled.', wrong: 'Moves as soon as the last place is taken', shows: { places: 1, calls: [['add', 7], ['moved']] } },
    { title: 'Reading behind the last stamp', text: '`giveAway` only makes the number smaller. The stamp itself is still written in the list, and that does no harm, as long as `at` compares with the number of stamps and not with the number of places.', wrong: 'Shows stamps that were given away', shows: { places: 2, calls: [['add', 3], ['giveAway'], ['at', 0]] } },
    { title: 'Working the size out from the stamps', text: 'How large the album is cannot be seen from how many stamps are in it now. It was larger once, and it stays so. Keep the real list, or its length.', wrong: 'Forgets that the album stays large', shows: { places: 1, calls: [['add', 4], ['add', 2], ['giveAway'], ['add', 9], ['moved']] } },
    { title: 'Growing by a fixed number of places', text: 'Ten more places each time looks thrifty. But then all stamps move again after every ten new ones, and for 200,000 stamps that is about 2 billion moves instead of a few hundred thousand.', wrong: 'Buys only as many places as at first', shows: { places: 1, calls: [['add', 5], ['add', 8], ['add', 3], ['add', 1], ['moved']] } },
  ],
  questions: [
    { q: 'One `add` can move 100,000 stamps. Why is it still called fast?', a: 'Because that happens so rarely. Before such a move, at least half of these stamps came in without any moving. Share the cost out among them, and each one pays for about two moves, no matter how long the list gets. This way of counting is called amortized cost.' },
    { q: 'Does it have to be twice as large?', a: 'No. Any fixed factor above 1 works, and real lists take between 1.1 and 2. A smaller factor wastes less room and moves more often. Only a fixed number of extra places does not work, because then the moves grow with the square of the length.' },
    { q: 'Should the album shrink when it gets empty?', a: 'It may, but not at once. If it is halved as soon as it is half full, one stamp that goes and comes again can cause a move each time. Wait until only a quarter of the places is taken. Then there is always a long way to the next move.' },
    { q: 'How do I see quickly how much was moved?', a: 'Subtract: places now minus places at first. Each move copies as many stamps as the old album had places, and the new one has just so many places more. So the number of moved stamps and the growth of the album are always the same.' },
  ],
  related: ['hash-map-from-scratch', 'queue-in-a-ring', 'stack-that-knows-its-minimum'],
}
