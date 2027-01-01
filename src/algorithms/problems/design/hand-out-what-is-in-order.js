const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pieces = (n) => (n === 1 ? 'one piece' : `${n} pieces`)
// The shelf in the picture: seven places with their numbers. Places in front of `next` are handed out.
const shelf = (came, next, tone = {}) => {
  const last = Math.max(0, ...came.keys()), from = last <= 7 ? 1 : Math.max(1, next - 2), places = range(from, from + 7)
  const on = (list) => list.filter((k) => places.includes(k)).map((k) => [0, k - from])
  return { rows: [places.map((k) => came.get(k) ?? '')], top: places.map(String), tone: { gone: on(places.filter((k) => k < next && !(tone.good ?? []).includes(k))), ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, on(list)])) } }
}

export default {
  rank: 31002,
  title: 'Hand out what is in order',
  also: ['ordered stream', 'reorder buffer', 'reassemble packets in sequence'],
  level: 'easy',
  sections: ['arrays', 'hashing'],
  parts: { design: 'small-machines' },
  tags: ['design', 'hash map', 'two pointers'],
  topics: ['hash-tables'],
  about: 'A radio play arrives in numbered pieces, mixed up and some of them twice. After each piece, hand out what can be played now.',

  task: [
    'A radio play comes over a bad line in short pieces. They have the numbers 1, 2, 3 and so on, but they arrive in any order, and some arrive more than once. The listener must hear them in order, without a gap. Build the class `PlayInOrder` that stands in between.',
    '`arrive(number, sound)` takes in one piece. It returns the sounds that can be handed to the listener now: those of all pieces that follow the last one handed out, as far as there is no gap. If the next piece is still missing, it returns an empty list.',
    'No piece is handed out twice. If a number has come before, the new copy is thrown away, whatever it holds.',
  ],
  call: {
    kind: 'class',
    name: 'PlayInOrder',
    takes: { calls: { type: 'calls', label: 'Pieces in the order they arrive', min: 0, max: MOST, least: 1, upTo: 200000, most: 10 } },
    does: { arrive: { takes: { number: 'int', sound: 'int' }, gives: 'int[]' } },
    valid: ({ calls }) => (calls.every(([, number]) => number >= 1) ? undefined : 'The pieces are numbered from 1.'),
  },
  examples: [
    { in: { calls: [['arrive', 2, 40], ['arrive', 1, 70], ['arrive', 4, 10], ['arrive', 2, 40], ['arrive', 5, 30], ['arrive', 3, 90], ['arrive', 7, 20]] }, out: [[], [70, 40], [], [], [], [90, 10, 30], []], why: 'Piece 2 has to wait for piece 1, and then both go out. The second copy of piece 2 is thrown away. Pieces 4 and 5 wait until piece 3 has come. Piece 7 waits for piece 6.' },
    { in: { calls: [['arrive', 3, 5], ['arrive', 3, 8], ['arrive', 1, 6], ['arrive', 2, 4]] }, out: [[], [], [6], [4, 5]], why: 'Of the two copies of piece 3 the first one counts, so its sound is 5 and not 8.' },
  ],
  limits: [
    { is: 'Up to 200,000 pieces arrive', so: 'Searching through all waiting pieces each time can take 20 billion looks.' },
    { is: 'Numbers from 1 to 1,000,000,000', so: 'Nobody says how long the play is, so a list with one place for every possible number is out of the question.' },
    { is: 'Sounds from 0 to 1,000,000,000', so: 'A sound of 0 is a sound. It must not be taken for an empty place.' },
  ],
  hints: [
    'Which single number do you have to remember to know whether the listener can go on?',
    'When the missing piece comes, others may have been waiting behind it. Where do you keep them, so that you can ask “is number 3 here?” without searching?',
    'As long as the next number is there, hand it out and go one further. How often can that happen for one piece in the whole play?',
  ],
  asks: {
    views: { shelf: { type: 'grid', look: 'table', label: 'pieces that have arrived, by number' } },
    *steps({ calls }) {
      const came = new Map(), got = (k) => calls.slice(0, k).forEach(([, number, sound]) => came.has(number) || came.set(number, sound))
      yield { say: 'The listener wants to hear piece 1 first, then 2, then 3. Nothing has arrived yet.', shelf: shelf(came, 1) }
      got(1)
      yield { say: 'Piece 2 comes first. Without piece 1 it cannot be played, so nothing is handed out.', shelf: shelf(came, 1, { now: [2] }) }
      got(2)
      yield { say: 'Piece 1 comes. Now the sounds of 1 and 2 go out together: 70, 40.', shelf: shelf(came, 3, { good: [1, 2] }) }
      got(4)
      yield { say: 'Piece 4 waits. Then piece 2 comes once more. It was played already, so the copy is thrown away.', shelf: shelf(came, 3, { now: [4], bad: [2] }) }
      got(6)
      yield { say: 'Piece 5 waits as well. Then piece 3 closes the gap, and 90, 10, 30 go out.', shelf: shelf(came, 6, { good: [3, 4, 5] }) }
      got(7)
      yield { say: 'Piece 7 has to wait, because piece 6 is missing.', shelf: shelf(came, 6, { now: [7] }) }
    },
  },
  hidden: [
    { name: 'One piece, and not the first', in: { calls: [['arrive', 5, 3]] }, breaks: 'Handing out whatever arrives. Pieces 1 to 4 are missing, so the answer is an empty list.', catches: ['Hands out from the new piece on'] },
    { name: 'All in the right order', in: { calls: [['arrive', 1, 8], ['arrive', 2, 0], ['arrive', 3, 8], ['arrive', 4, 6]] }, breaks: 'Keeping a piece back until a later one has come. Here each one can go out at once, also the one with the sound 0.', catches: ['Takes a sound of 0 for a missing piece'] },
    { name: 'Backwards', in: { calls: [['arrive', 5, 11], ['arrive', 4, 12], ['arrive', 3, 13], ['arrive', 2, 14], ['arrive', 1, 15]] }, breaks: 'Handing out only the piece that was missing. When piece 1 comes at last, all five go out.', catches: ['Hands out one piece and stops', 'Hands out from the new piece on'] },
    { name: 'Old pieces come again', in: { calls: [['arrive', 1, 7], ['arrive', 2, 9], ['arrive', 3, 4], ['arrive', 1, 7], ['arrive', 3, 4], ['arrive', 4, 2]] }, breaks: 'Starting to play at any number that is not too large. Pieces 1 and 3 were heard already, and their copies give empty lists.', catches: ['Plays old pieces once more'] },
    { name: 'Two copies that differ', in: { calls: [['arrive', 2, 7], ['arrive', 2, 9], ['arrive', 1, 1]] }, breaks: 'Writing the later copy over the first one while it waits. Piece 2 came with the sound 7 first.', catches: ['Lets a later copy win'] },
    { name: 'A gap behind the gap', in: { calls: [['arrive', 2, 21], ['arrive', 3, 31], ['arrive', 5, 51], ['arrive', 6, 61], ['arrive', 1, 12], ['arrive', 4, 41]] }, breaks: 'Handing out everything that waits. Piece 1 frees 2 and 3, but 5 and 6 have to wait for 4.', catches: ['Hands out one piece and stops', 'Hands out from the new piece on'] },
    { name: 'Silence in the middle', in: { calls: [['arrive', 3, 6], ['arrive', 2, 0], ['arrive', 1, 5], ['arrive', 4, 0]] }, breaks: 'Testing the sound instead of the place. Piece 2 holds a 0 and is there, so 1, 2 and 3 go out together.', catches: ['Takes a sound of 0 for a missing piece', 'Hands out one piece and stops'] },
    { name: 'A number far away', in: { calls: [['arrive', 1000000000, 0], ['arrive', 1, 1000000000], ['arrive', 999999999, 3]] }, breaks: 'A list with one place for each number. It would need a billion places for three pieces.', catches: ['Hands out from the new piece on'] },
    { name: 'Largest size, nearly in order', size: 200000, make: (r, n) => ({ calls: range(0, n).map((i) => { const done = 8 * Math.floor(i / 9), k = i % 9; return ['arrive', k < 8 ? done + 8 - k : r.int(Math.max(1, done - 30), done + 8), r.int(0, 999)] }) }), breaks: 'Playing old pieces again. Each group of eight comes backwards, and then a copy of a piece that was heard shortly before.', catches: ['Plays old pieces once more', 'Hands out one piece and stops', 'Hands out from the new piece on'] },
    { name: 'Largest size, backwards', size: 200000, make: 'worst', want: ({ calls }) => calls.map((_, i) => (i < calls.length - 1 ? [] : calls.map((c) => c[2]).reverse())), breaks: 'Searching the pile for the next number. All 200,000 pieces wait until the last one comes, and each search reads the whole pile.', catches: ['search-the-pile', 'Hands out one piece and stops'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching the pile for each arrival. Tens of thousands of pieces wait most of the time.', catches: ['search-the-pile', 'Hands out from the new piece on', 'Hands out one piece and stops', 'Lets a later copy win'] },
  ],
  random(r, n = r.int(3, 9)) {
    const small = n <= 9, kinds = Math.max(1, Math.round(n * (small ? 0.7 : 0.9)))
    const numbers = r.shuffle([...range(1, kinds + 1), ...r.list(n - kinds, () => r.int(1, kinds))])
    return { calls: numbers.map((number) => ['arrive', number, small ? r.int(0, 9) : r.int(0, 999)]) }
  },
  worst: (n) => ({ calls: range(0, n).map((i) => ['arrive', n - i, (i * 7) % 1000]) }),

  approaches: [
    {
      id: 'search-the-pile',
      name: 'Search the pile for the next number',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n pieces in total. Each arrival reads the pile of waiting pieces at least once. If the first piece comes last, that is 1 + 2 + 3 and so on up to n looks.',
      idea: [
        'Lay every new piece onto a pile. Remember only one number: the piece the listener needs next.',
        'Then search the pile for this number. If it is there, hand it out, count one further and search again. If it is not, stop.',
        'A copy must not get onto the pile. It is one if its number was handed out already, or if the same number lies on the pile.',
      ],
      right: 'Everything in front of the next number has been handed out, and everything behind it that has arrived lies on the pile. So a search that finds nothing proves that the next piece is missing. Going on until then hands out just the run without a gap.',
      use: 'When only a few pieces ever wait at the same time, as on a line that mixes up no more than neighbours.',
      views: { shelf: { type: 'row', label: 'pile: number of each waiting piece', index: false }, heard: { type: 'row', label: 'sounds handed out', index: false } },
      *steps({ calls }) {
        const pile = [], heard = [], out = []
        let next = 1
        const draw = (at, say, tone = {}, good = []) => ({ at, say, vars: { next }, shelf: { cells: pile.map(([k]) => k), tone }, heard: { cells: heard, tone: { good } } })
        yield draw('begin', 'The pile is empty. The listener needs piece 1 next.')
        for (const [, number, sound] of calls) {
          const ready = [], twin = pile.findIndex(([k]) => k === number)
          out.push(ready)
          if (number < next || twin >= 0) { yield draw('again', number < next ? `Piece ${number} comes, but the listener is at ${next} already. Throw the copy away.` : `Piece ${number} comes, and the same number lies on the pile. Throw the copy away.`, { bad: twin >= 0 ? [twin] : [] }); continue }
          pile.push([number, sound])
          for (let first = true; ; first = false) {
            const i = pile.findIndex(([k]) => k === next)
            if (i < 0) { yield draw([...(first ? ['lay'] : []), 'search', 'answer'], `${first ? `Piece ${number} goes onto the pile. ` : ''}Search for ${next}: ${pile.length ? `${pile.length === 1 ? 'the one piece there is another one' : `none of the ${pile.length} on the pile is it`}` : 'the pile is empty'}. ${ready.length ? `Done, ${pieces(ready.length)} went out.` : 'Nothing goes out.'}`, { [first ? 'now' : 'gone']: pile.map((_, k) => k) }); break }
            const [[, found]] = pile.splice(i, 1)
            ready.push(found)
            heard.push(found)
            next++
            yield draw([...(first ? ['lay'] : []), 'search', 'hand'], `${first ? `Piece ${number} comes. ` : ''}Search for ${next - 1}: it is there, so hand out its sound ${found}.`, {}, [heard.length - 1])
          }
        }
        yield draw([], `All pieces are in. ${heard.length} sounds went out, and each time the whole pile had to be searched.`)
        return out
      },
      code: {
        python: `
class PlayInOrder:
    def __init__(self):
        self.pile = []                           #@ begin
        self.next = 1                            #@ begin

    def find(self, number):
        for i in range(len(self.pile)):
            if self.pile[i][0] == number:        #@ search
                return i
        return -1

    def arrive(self, number, sound):
        if number < self.next or self.find(number) >= 0:
            return []                            #@ again
        self.pile.append((number, sound))        #@ lay
        ready = []
        i = self.find(self.next)                 #@ search
        while i >= 0:
            ready.append(self.pile.pop(i)[1])    #@ hand
            self.next += 1                       #@ hand
            i = self.find(self.next)             #@ search
        return ready                             #@ answer
`,
        js: `
class PlayInOrder {
  constructor() {
    this.pile = [];                              //@ begin
    this.next = 1;                               //@ begin
  }
  find(number) {
    for (let i = 0; i < this.pile.length; i++) {
      if (this.pile[i].number === number) return i;   //@ search
    }
    return -1;
  }
  arrive(number, sound) {
    if (number < this.next || this.find(number) >= 0) return [];   //@ again
    this.pile.push({ number, sound });           //@ lay
    const ready = [];
    let i = this.find(this.next);                //@ search
    while (i >= 0) {
      ready.push(this.pile.splice(i, 1)[0].sound);   //@ hand
      this.next++;                               //@ hand
      i = this.find(this.next);                  //@ search
    }
    return ready;                                //@ answer
  }
}
`,
        java: `
import java.util.*;

class PlayInOrder {
  private final List<int[]> pile = new ArrayList<>();   //@ begin
  private int next = 1;                          //@ begin

  private int find(int number) {
    for (int i = 0; i < pile.size(); i++) {
      if (pile.get(i)[0] == number) return i;    //@ search
    }
    return -1;
  }

  int[] arrive(int number, int sound) {
    if (number < next || find(number) >= 0) return new int[0];   //@ again
    pile.add(new int[]{number, sound});          //@ lay
    List<Integer> ready = new ArrayList<>();
    int i = find(next);                          //@ search
    while (i >= 0) {
      ready.add(pile.remove(i)[1]);              //@ hand
      next++;                                    //@ hand
      i = find(next);                            //@ search
    }
    return ready.stream().mapToInt(x -> x).toArray();   //@ answer
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class PlayInOrder {
  vector<pair<int, int>> pile;                   //@ begin
  int next = 1;                                  //@ begin

  int find(int number) {
    for (size_t i = 0; i < pile.size(); i++) {
      if (pile[i].first == number) return i;     //@ search
    }
    return -1;
  }

 public:
  vector<int> arrive(int number, int sound) {
    if (number < next || find(number) >= 0) return {};   //@ again
    pile.push_back({number, sound});             //@ lay
    vector<int> ready;
    int i = find(next);                          //@ search
    while (i >= 0) {
      ready.push_back(pile[i].second);           //@ hand
      pile.erase(pile.begin() + i);              //@ hand
      next++;                                    //@ hand
      i = find(next);                            //@ search
    }
    return ready;                                //@ answer
  }
};
`,
      },
    },
    {
      id: 'shelf-with-numbers',
      name: 'A shelf where each number has its place',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n pieces in total. Each piece is put onto the shelf once and taken off once. One arrival can hand out thousands, but then these thousands came for free before.',
      idea: [
        'Put the waiting pieces onto a shelf where every number has its own place. Then “is piece 3 here?” is one look and no search. Because the numbers can be huge, the shelf is a hash map from number to sound.',
        'One pointer, `next`, stands at the first piece the listener has not heard. It only ever moves forward.',
        'After each arrival: as long as the place at the pointer is filled, hand the sound out and move on by one. An empty place stops it.',
      ],
      right: 'All numbers in front of the pointer are handed out, each once, because the pointer passes every place only once. It stops at the first empty place, and that is the gap the listener has to wait for. Only an arrival at this very place can move it again.',
      use: 'Whenever things arrive out of order and have to leave in order: data packets on a network, or results of several helpers.',
      views: { shelf: { type: 'grid', look: 'table', label: 'shelf, one place for each number' }, heard: { type: 'row', label: 'sounds handed out', index: false } },
      *steps({ calls }) {
        const came = new Map(), heard = [], out = []
        let next = 1, waited = 0
        const draw = (at, say, tone = {}, good = []) => ({ at, say, vars: { next }, shelf: shelf(came, next, { pair: [next], ...tone }), heard: { cells: heard, tone: { good } } })
        yield draw('begin', 'Every number has its own place. The pointer `next` stands at 1, the piece the listener needs.')
        for (const [, number, sound] of calls) {
          const ready = []
          out.push(ready)
          if (came.has(number)) { yield draw('again', number < next ? `Piece ${number} again. The pointer is at ${next}, so it was heard already. Throw the copy away.` : `Piece ${number} again, and its place is taken. The first copy stays.`, { bad: [number] }); continue }
          came.set(number, sound)
          if (number !== next) { yield draw(['keep', 'answer'], waited++ ? `Piece ${number} goes to its place. The pointer still waits at the empty place ${next}.` : `Piece ${number} goes to its place. At ${next}, where the pointer stands, the place is empty. So nothing goes out.`, { now: [number] }); continue }
          const run = []
          while (came.has(next)) { run.push(next); ready.push(came.get(next)); heard.push(came.get(next)); next++ }
          const [first, last] = [run[0], run.at(-1)]
          yield draw(['keep', 'hand', 'answer'], run.length === 1 ? `Piece ${number} is the one at the pointer. Hand it out. Place ${next} is empty, so the pointer stops there.` : `Piece ${number} fills the gap. The pointer runs over ${first} to ${last}, hands out ${pieces(run.length)} and stops at ${next}, which is empty.`, { good: run }, range(heard.length - run.length, heard.length))
        }
        yield draw([], `All pieces are in. The pointer went over ${heard.length === 1 ? 'one place' : `${heard.length} places`}, each of them once.`)
        return out
      },
      code: {
        python: `
class PlayInOrder:
    def __init__(self):
        self.waiting = {}                        #@ begin
        self.next = 1                            #@ begin

    def arrive(self, number, sound):
        if number < self.next or number in self.waiting:
            return []                            #@ again
        self.waiting[number] = sound             #@ keep
        ready = []
        while self.next in self.waiting:
            ready.append(self.waiting.pop(self.next))   #@ hand
            self.next += 1                       #@ hand
        return ready                             #@ answer
`,
        js: `
class PlayInOrder {
  constructor() {
    this.waiting = new Map();                    //@ begin
    this.next = 1;                               //@ begin
  }
  arrive(number, sound) {
    if (number < this.next || this.waiting.has(number)) return [];   //@ again
    this.waiting.set(number, sound);             //@ keep
    const ready = [];
    while (this.waiting.has(this.next)) {
      ready.push(this.waiting.get(this.next));   //@ hand
      this.waiting.delete(this.next);            //@ hand
      this.next++;                               //@ hand
    }
    return ready;                                //@ answer
  }
}
`,
        java: `
import java.util.*;

class PlayInOrder {
  private final Map<Integer, Integer> waiting = new HashMap<>();   //@ begin
  private int next = 1;                          //@ begin

  int[] arrive(int number, int sound) {
    if (number < next || waiting.containsKey(number)) return new int[0];   //@ again
    waiting.put(number, sound);                  //@ keep
    List<Integer> ready = new ArrayList<>();
    while (waiting.containsKey(next)) {
      ready.add(waiting.remove(next));           //@ hand
      next++;                                    //@ hand
    }
    return ready.stream().mapToInt(x -> x).toArray();   //@ answer
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class PlayInOrder {
  unordered_map<int, int> waiting;               //@ begin
  int next = 1;                                  //@ begin

 public:
  vector<int> arrive(int number, int sound) {
    if (number < next || waiting.count(number)) return {};   //@ again
    waiting[number] = sound;                     //@ keep
    vector<int> ready;
    while (waiting.count(next)) {
      ready.push_back(waiting[next]);            //@ hand
      waiting.erase(next);                       //@ hand
      next++;                                    //@ hand
    }
    return ready;                                //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hands out one piece and stops',
      js: `
class PlayInOrder {
  constructor() { this.waiting = new Map(); this.next = 1; }
  arrive(number, sound) {
    if (number < this.next || this.waiting.has(number)) return [];
    this.waiting.set(number, sound);
    if (!this.waiting.has(this.next)) return [];
    return [this.waiting.get(this.next++)];
  }
}
`,
    },
    {
      name: 'Plays old pieces once more',
      js: `
class PlayInOrder {
  constructor() { this.came = new Map(); this.next = 1; }
  arrive(number, sound) {
    if (!this.came.has(number)) this.came.set(number, sound);
    if (number > this.next) return [];
    const ready = [];
    for (let i = number; this.came.has(i); i++) { ready.push(this.came.get(i)); this.next = i + 1; }
    return ready;
  }
}
`,
    },
    {
      name: 'Hands out from the new piece on',
      js: `
class PlayInOrder {
  constructor() { this.waiting = new Map(); }
  arrive(number, sound) {
    this.waiting.set(number, sound);
    const ready = [];
    for (let i = number; this.waiting.has(i); i++) { ready.push(this.waiting.get(i)); this.waiting.delete(i); }
    return ready;
  }
}
`,
    },
    {
      name: 'Lets a later copy win',
      js: `
class PlayInOrder {
  constructor() { this.waiting = new Map(); this.next = 1; }
  arrive(number, sound) {
    if (number < this.next) return [];
    this.waiting.set(number, sound);
    const ready = [];
    while (this.waiting.has(this.next)) ready.push(this.waiting.get(this.next++));
    return ready;
  }
}
`,
    },
    {
      name: 'Takes a sound of 0 for a missing piece',
      js: `
class PlayInOrder {
  constructor() { this.waiting = new Map(); this.next = 1; }
  arrive(number, sound) {
    if (number < this.next || this.waiting.has(number)) return [];
    this.waiting.set(number, sound);
    const ready = [];
    while (this.waiting.get(this.next)) ready.push(this.waiting.get(this.next++));
    return ready;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after one piece', text: 'The piece that closes a gap may free many others that came long before. Nobody will call for them later, so they have to go out now. That takes a loop, not an `if`.', wrong: 'Hands out one piece and stops', shows: { calls: [['arrive', 3, 2], ['arrive', 2, 5], ['arrive', 1, 9]] } },
    { title: 'Forgetting what was heard', text: 'A copy of an old piece looks like a piece that fills a gap, because its number is not larger than the next one. Compare with the pointer first: everything in front of it is over.', wrong: 'Plays old pieces once more', shows: { calls: [['arrive', 1, 3], ['arrive', 2, 8], ['arrive', 1, 3]] } },
    { title: 'Testing the sound and not the place', text: 'In some languages a 0 counts as “nothing”. If you look whether the sound is there by asking for its value, a piece with the sound 0 stops everything. Ask whether the number is in the map.', wrong: 'Takes a sound of 0 for a missing piece', shows: { calls: [['arrive', 1, 0], ['arrive', 2, 6]] } },
    { title: 'Overwriting a waiting piece', text: 'Putting a second copy into the map replaces the first one without a word. The task says that the first one counts, so look before you put it in.', wrong: 'Lets a later copy win', shows: { calls: [['arrive', 2, 1], ['arrive', 2, 4], ['arrive', 1, 2]] } },
  ],
  questions: [
    { q: 'One call can hand out thousands of pieces. Is it slow then?', a: 'That one call is, but all calls together are not. Each piece goes out once, so the loop runs at most as often as pieces arrive. Spread over all arrivals that is less than one turn for each.' },
    { q: 'Could a heap do the same?', a: 'Yes. Keep the smallest waiting number on top, and take it off as long as it is the next one. That costs a logarithm for each piece. It is a good way when you only need the order and the numbers may have gaps that are never filled.' },
    { q: 'When is a plain list enough for the shelf?', a: 'When you know how many pieces there will be and the number is not too large. Then place 7 of the list belongs to piece 7. If pieces are never further ahead than a few hundred, a short list used in a ring is enough.' },
    { q: 'Where is this used?', a: 'Every time a web page is loaded. The data come in numbered packets, some on other ways than the rest, and your computer hands them to the browser in order.' },
  ],
  related: ['queue-in-a-ring', 'hash-map-from-scratch', 'longest-run-of-consecutive-numbers', 'average-of-the-last-k'],
}
