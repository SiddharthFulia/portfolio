const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const slips = (n) => (n === 1 ? 'one slip' : `${n} slips`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

export default {
  rank: 644,
  title: 'Most frequent goes first',
  known: ['frequency stack', 'one stack per count'],
  also: ['maximum frequency stack', 'max frequency stack', 'freqstack'],
  level: 'hard',
  sections: ['hashing', 'stacks-and-queues'],
  tags: ['design', 'stack', 'hash map', 'heap', 'counting'],
  topics: ['stacks', 'heaps', 'hash-tables'],
  about: 'Guests throw slips with songs into a box. The song on most slips is played next, and one of its slips is gone then.',

  task: [
    'At a party every guest may write the number of a song on a slip and throw it into a box, as often as they like. Build a class `WishBox`. `add(song)` throws one slip in.',
    '`play()` returns the song that is on most of the slips in the box now, and takes the newest slip with this song out. If several songs are equally frequent, it is the one of them whose newest slip came in last. If the box is empty, `play` returns -1.',
  ],
  call: {
    kind: 'class',
    name: 'WishBox',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 20000, most: 12 } },
    does: { add: { takes: { song: 'int' } }, play: { gives: 'int' } },
  },
  examples: [
    { in: { calls: [['add', 4], ['add', 9], ['add', 4], ['add', 2], ['add', 9], ['add', 4], ['play'], ['play'], ['play'], ['play'], ['add', 4], ['play']] }, out: [null, null, null, null, null, null, 4, 9, 4, 2, null, 4], why: 'Song 4 is on three slips and goes first. Then 4 and 9 are on two each, and the last 9 came in after the last 4 that is left.' },
    { in: { calls: [['add', 6], ['add', 1], ['play'], ['play'], ['play'], ['add', 6], ['play']] }, out: [null, null, 1, 6, -1, null, 6], why: 'Each song is there once, so the newer slip goes first. The third play finds the box empty.' },
    { in: { calls: [['add', 3], ['add', 3], ['add', 5], ['play'], ['play'], ['add', 5], ['play']] }, out: [null, null, null, 3, 5, null, 5], why: 'One 3 is played, then 3 and 5 are there once each, and the 5 is newer. The new 5 is newer than the old 3 too.' },
  ],
  limits: [
    { is: 'Up to 20,000 calls', so: 'Counting all slips again for each song comes to 50 million looks, and the box is counted from the beginning every time.' },
    { is: 'Song numbers from 0 to 1,000,000,000', so: 'A list with a place for each song would be too long. A map only holds the songs that are there.', met: ({ calls }) => calls.some(([, x]) => x === 1000000000) },
    { is: 'The same song can be on all slips', so: 'A song can be very frequent, and it gets rarer only one slip at a time.' },
  ],
  hints: [
    'You need two things of a song: how many slips it has, and when the newest one came in. Which of them changes for songs that are not played?',
    'Think of song 4 with three slips. When it is played, two slips are left. What did the box look like for song 4 just after its second slip came in?',
    'Write a small number on each slip when it goes into the box, and never change it afterwards. Which number would tell you later when it is the turn of this slip?',
  ],
  asks: {
    views: { box: { type: 'row', label: 'slips in the box, the newest on the right', index: false } },
    *steps() {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, box: { cells, tone } })
      yield draw('Six slips are in the box: three times song 4, twice song 9 and once song 2.', [4, 9, 4, 2, 9, 4], { pair: [0, 2, 5] })
      yield draw('play returns 4, because this song is on most slips. Its newest slip is taken out.', [4, 9, 4, 2, 9, 4], { good: [5], pair: [0, 2] }, { answer: 4 })
      yield draw('Now 4 and 9 are there twice each. The newest slip of the two is a 9, so 9 is played.', [4, 9, 4, 2, 9], { good: [4], pair: [0, 1, 2] }, { answer: 9 })
      yield draw('Song 4 is alone in front again, with two slips.', [4, 9, 4, 2], { good: [2], pair: [0] }, { answer: 4 })
      yield draw('Three songs are there once each. The newest slip is the 2.', [4, 9, 2], { good: [2], pair: [0, 1] }, { answer: 2 })
      yield draw('Another 4 comes in, so 4 is on two slips and is played next.', [4, 9, 4], { good: [2], pair: [0] }, { answer: 4 })
    },
  },
  hidden: [
    { name: 'An empty box', in: { calls: [['play'], ['add', 7], ['play'], ['play']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'One song only', in: { calls: [['add', 5], ['add', 5], ['add', 5], ['play'], ['play'], ['play'], ['play']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'All different', in: { calls: [['add', 1], ['add', 2], ['add', 3], ['play'], ['play'], ['play']] }, breaks: 'Code that prefers the older one of two equal songs.', catches: ['Prefers the older one of two equal songs'] },
    { name: 'Four against three', in: { calls: [['add', 3], ['add', 2], ['add', 2], ['add', 3], ['add', 2], ['add', 2], ['add', 3], ['play'], ['play'], ['play'], ['play'], ['play']] }, breaks: 'Code that takes the newest slip without counting.', catches: ['Takes a song that falls back for a new one', 'Takes the newest slip without counting', 'Prefers the older one of two equal songs'] },
    { name: 'Equal again after playing', in: { calls: [['add', 1], ['add', 1], ['add', 2], ['add', 2], ['add', 1], ['play'], ['play'], ['play'], ['play'], ['play']] }, breaks: 'Code that takes a song that falls back for a new one.', catches: ['Takes a song that falls back for a new one', 'Takes the newest slip without counting', 'Prefers the older one of two equal songs'] },
    { name: 'New slips in between', in: { calls: [['add', 8], ['add', 8], ['play'], ['add', 8], ['add', 3], ['play'], ['play'], ['play']] }, breaks: 'Code that takes the newest slip without counting, or that takes a song that falls back for a new one.', catches: ['Takes a song that falls back for a new one', 'Takes the newest slip without counting', 'Prefers the older one of two equal songs'] },
    { name: 'Played and wished for again', in: { calls: [['add', 5], ['play'], ['add', 5], ['add', 6], ['play'], ['play']] }, breaks: 'Code that does not count down when a song is played.', catches: ['Prefers the older one of two equal songs', 'Does not count down when a song is played'] },
    { name: 'Down to none, then beaten', in: { calls: [['add', 3], ['add', 3], ['play'], ['play'], ['add', 3], ['add', 8], ['add', 8], ['play'], ['play'], ['play']] }, breaks: 'Code that does not count down when a song is played, or that prefers the older one of two equal songs.', catches: ['Prefers the older one of two equal songs', 'Does not count down when a song is played'] },
    { name: 'The old favourite comes back', in: { calls: [['add', 2], ['add', 2], ['add', 7], ['play'], ['play'], ['add', 7], ['add', 7], ['play'], ['add', 2], ['play'], ['play'], ['play']] }, breaks: 'Code that takes the newest slip without counting, or that takes a song that falls back for a new one.', catches: ['Takes a song that falls back for a new one', 'Takes the newest slip without counting', 'Prefers the older one of two equal songs'] },
    { name: 'The largest and the smallest number', in: { calls: [['add', 1000000000], ['add', 0], ['add', 1000000000], ['play'], ['play'], ['play']] }, breaks: 'Code that prefers the older one of two equal songs, or that takes a song that falls back for a new one.', catches: ['Takes a song that falls back for a new one', 'Prefers the older one of two equal songs'] },
    { name: 'The box is empty', in: { calls: [['play']] }, breaks: 'Code that draws from a box without looking whether there is a slip in it.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that does not count down when a song is played, or that takes the newest slip without counting.', catches: ['Takes a song that falls back for a new one', 'Takes the newest slip without counting', 'Prefers the older one of two equal songs', 'Does not count down when a song is played'], near: ['count-the-whole-box'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Count the whole box for each song” runs out of time here in some languages.', catches: ['count-the-whole-box: cpp', 'Takes a song that falls back for a new one', 'Takes the newest slip without counting', 'Prefers the older one of two equal songs'], near: ['count-the-whole-box: js, python, java'] },
  ],
  random(r, n = r.int(6, 12)) {
    const songs = n > 12 ? r.int(3, n >> 3) : 3
    return { calls: r.list(n, (i) => (r.chance(i < n / 2 ? 0.8 : 0.35) ? ['add', r.int(1, songs)] : ['play'])) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['add', i % 3 ? (i * 7919) % (n >> 2) : i % 11] : ['play'])) }),

  approaches: [
    {
      id: 'count-the-whole-box',
      name: 'Count the whole box for each song',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Throwing a slip in takes one step. The slow call is `play`: it goes through all slips to count them, and it begins from nothing every time.',
      idea: 'Keep the slips in a list, in the order in which they came. For `play` count how often each song is there and take the largest number. Then go through the list from the newest slip backwards. The first slip whose song has this number is the one.',
      right: 'Counting finds every song that is most frequent. Among the slips of these songs the first one from the back is the newest, and that is the slip that the task asks for.',
      use: 'If only a few slips are in the box, or if you want to be sure what the right answer is.',
      views: { box: { type: 'row', label: 'slips in the box, the newest on the right', index: false }, count: { type: 'map', label: 'counted for this call' } },
      *steps({ calls }) {
        const box = [], out = []
        const draw = (at, say, tone = {}, vars = {}, pairs = [], best = null) => ({ at, say, vars, box: { cells: box, tone }, count: { pairs, tone: best === null ? {} : { now: best } } })
        yield draw('begin', 'The box is an empty list. Nothing is counted yet.')
        for (const [verb, song] of calls) {
          if (verb === 'add') {
            box.push(song)
            out.push(null)
            yield draw('add', `add ${song}: put it at the end of the list.`, { now: [box.length - 1] })
            continue
          }
          if (!box.length) { out.push(-1); yield draw('empty', 'play: the box is empty, so the answer is -1.', {}, { answer: -1 }); continue }
          const count = new Map()
          for (const x of box) count.set(x, (count.get(x) || 0) + 1)
          const most = Math.max(...count.values()), best = [...count].filter(([, n]) => n === most).map(([x]) => x)
          let i = box.length - 1
          while (count.get(box[i]) !== most) i--
          yield draw('count', `play: count ${box.length === 1 ? 'the only slip' : box.length === 2 ? 'both slips' : `all ${box.length} slips`}. ${best.length === 1 ? `Song ${best[0]} is there ${times(most)}, more than any other.` : `Songs ${best.join(' and ').replace(/ and (?=.* and )/g, ', ')} are there ${times(most)} each, no song more often.`}`, {}, { most }, count, best)
          out.push(box[i])
          yield draw('take', `Go back from the newest slip. ${i === box.length - 1 ? 'It' : 'The first one that fits'} is a ${box[i]}, so take it out and play song ${box[i]}.`, { good: [i], bad: range(i + 1, box.length) }, { most, answer: box[i] }, count, [box[i]])
          box.splice(i, 1)
        }
        yield draw([], box.length ? `${box.length === 1 ? 'One slip is' : `${box.length} slips are`} left in the box.` : 'The box is empty at the end.')
        return out
      },
      code: {
        python: `
from collections import Counter

class WishBox:
    def __init__(self):
        self.box = []                               #@ begin

    def add(self, song):
        self.box.append(song)                       #@ add

    def play(self):
        if not self.box:                            #@ empty
            return -1                               #@ empty
        count = Counter(self.box)                   #@ count
        most = max(count.values())                  #@ count
        i = len(self.box) - 1
        while count[self.box[i]] != most:           #@ take
            i -= 1
        return self.box.pop(i)                      #@ take
`,
        js: `
class WishBox {
  constructor() {
    this.box = [];                                  //@ begin
  }
  add(song) {
    this.box.push(song);                            //@ add
  }
  play() {
    if (!this.box.length) return -1;                //@ empty
    const count = new Map();
    let most = 0;
    for (const song of this.box) {                  //@ count
      const number = (count.get(song) || 0) + 1;    //@ count
      count.set(song, number);
      if (number > most) most = number;
    }
    let i = this.box.length - 1;
    while (count.get(this.box[i]) !== most) i--;    //@ take
    return this.box.splice(i, 1)[0];                //@ take
  }
}
`,
        java: `
import java.util.*;

class WishBox {
  private final List<Integer> box = new ArrayList<>();   //@ begin

  void add(int song) {
    box.add(song);                                  //@ add
  }

  int play() {
    if (box.isEmpty()) return -1;                   //@ empty
    Map<Integer, Integer> count = new HashMap<>();
    int most = 0;
    for (int song : box) {                          //@ count
      most = Math.max(most, count.merge(song, 1, Integer::sum));   //@ count
    }
    int i = box.size() - 1;
    while (count.get(box.get(i)) != most) i--;      //@ take
    return box.remove(i);                           //@ take
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class WishBox {
  vector<int> box;                                  //@ begin

 public:
  void add(int song) {
    box.push_back(song);                            //@ add
  }

  int play() {
    if (box.empty()) return -1;                     //@ empty
    unordered_map<int, int> count;
    int most = 0;
    for (int song : box) {                          //@ count
      most = max(most, ++count[song]);              //@ count
    }
    int i = (int)box.size() - 1;
    while (count[box[i]] != most) i--;              //@ take
    int song = box[i];
    box.erase(box.begin() + i);                     //@ take
    return song;
  }
};
`,
      },
    },
    {
      id: 'number-on-each-slip',
      name: 'A number on each slip, and a heap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls in total. One map entry changes, and one slip goes into the heap or comes out of it, with about log n steps. Nothing is counted twice.',
      idea: [
        'Keep a map with the number of slips of each song. When a slip goes in, write on it the how-manieth of its song it is: the third 4 in the box gets a 3. Also write down when it came.',
        '`play` takes the slip with the largest number, and between equal numbers the newest one. A heap has this slip on top. Then the song has one slip fewer in the map.',
        'The numbers on the other slips stay as they are. The fourth slip of a song goes before the third, so the slips that are left always bear the numbers 1, 2, 3 and so on, without a gap.',
      ],
      right: 'As long as a song has the slips 1 to v in the box, its largest number says how frequent it is. If it is played, slip v goes and 1 to v − 1 stay. If a new one comes, it gets v + 1. So the largest number in the heap is that of a most frequent song. Within a song the larger number is always the newer slip, so the time also decides right between songs.',
      use: 'A good step on the way, and enough in practice. It also works if songs are to be ordered by something other than whole numbers.',
      views: { heap: { type: 'grid', label: 'slips in the heap, first to go on the left' }, count: { type: 'map', label: 'slips of each song' } },
      *steps({ calls }) {
        const heap = [], count = new Map(), out = []
        let time = 0
        const draw = (at, say, tone = {}, vars = {}, songs = {}) => ({ at, say, vars, heap: { rows: ['song', 'number', 'time'].map((f) => heap.map((x) => x[f])), left: ['song', 'number', 'time'], tone: Object.fromEntries(Object.entries(tone).map(([t, i]) => [t, [[0, i], [1, i], [2, i]]])) }, count: { pairs: [...count], tone: songs } })
        yield draw('begin', 'The heap and the map are empty.')
        for (const [verb, song] of calls) {
          if (verb === 'add') {
            const number = (count.get(song) || 0) + 1, slip = { song, number, time: ++time }
            count.set(song, number)
            heap.push(slip)
            heap.sort((a, b) => b.number - a.number || b.time - a.time)
            out.push(null)
            yield draw(['number', 'push'], `add ${song}: it is slip ${number} of this song. So the slip gets the number ${number} and the time ${time}.`, { now: heap.indexOf(slip) }, {}, { now: [song] })
            continue
          }
          if (!heap.length) { out.push(-1); yield draw('empty', 'play: the heap is empty, so the answer is -1.', {}, { answer: -1 }); continue }
          const top = heap[0], same = heap.filter((x) => x.number === top.number).length
          count.set(top.song, top.number - 1)
          out.push(top.song)
          yield draw(['pop', 'lower'], `play: ${same === 1 ? `the only slip with the number ${top.number} is on top` : `${same} slips have the number ${top.number}, and the newest of them is on top`}. Play song ${top.song}. It has ${top.number === 1 ? 'no slip' : slips(top.number - 1)} left.`, { good: 0 }, { answer: top.song }, { good: [top.song] })
          heap.shift()
        }
        yield draw([], heap.length ? `The ${heap.length === 1 ? 'slip that is' : `${heap.length} slips that are`} left still ${heap.length === 1 ? 'has its' : 'have their'} first number. No number was ever changed.` : 'The box is empty. No number on a slip was ever changed.')
        return out
      },
      code: {
        python: `
import heapq

class WishBox:
    def __init__(self):
        self.count = {}                             #@ begin
        self.heap = []                              #@ begin
        self.time = 0

    def add(self, song):
        number = self.count.get(song, 0) + 1        #@ number
        self.count[song] = number                   #@ number
        self.time += 1
        heapq.heappush(self.heap, (-number, -self.time, song))   #@ push

    def play(self):
        if not self.heap:                           #@ empty
            return -1                               #@ empty
        _, _, song = heapq.heappop(self.heap)       #@ pop
        self.count[song] -= 1                       #@ lower
        return song
`,
        js: `
const first = (a, b) => (a.number - b.number || a.time - b.time) > 0;

class WishBox {
  constructor() {
    this.count = new Map();                         //@ begin
    this.heap = [];                                 //@ begin
    this.time = 0;
  }
  add(song) {
    const number = (this.count.get(song) || 0) + 1;   //@ number
    this.count.set(song, number);                   //@ number
    this.push({ song, number, time: ++this.time });   //@ push
  }
  play() {
    if (!this.heap.length) return -1;               //@ empty
    const { song, number } = this.pop();            //@ pop
    this.count.set(song, number - 1);               //@ lower
    return song;
  }
  push(slip) {
    const heap = this.heap;
    let i = heap.push(slip) - 1;
    while (i > 0 && first(slip, heap[(i - 1) >> 1])) {
      heap[i] = heap[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    heap[i] = slip;
  }
  pop() {
    const heap = this.heap, top = heap[0], last = heap.pop();
    if (!heap.length) return top;
    let i = 0;
    for (let k = 1; k < heap.length; k = 2 * i + 1) {
      if (k + 1 < heap.length && first(heap[k + 1], heap[k])) k++;
      if (first(last, heap[k])) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = last;
    return top;
  }
}
`,
        java: `
import java.util.*;

class WishBox {
  private final Map<Integer, Integer> count = new HashMap<>();   //@ begin
  private final PriorityQueue<int[]> heap = new PriorityQueue<>(   //@ begin
      (a, b) -> a[0] != b[0] ? b[0] - a[0] : b[1] - a[1]);
  private int time = 0;

  void add(int song) {
    int number = count.merge(song, 1, Integer::sum);   //@ number
    heap.add(new int[]{number, ++time, song});      //@ push
  }

  int play() {
    if (heap.isEmpty()) return -1;                  //@ empty
    int song = heap.poll()[2];                      //@ pop
    count.merge(song, -1, Integer::sum);            //@ lower
    return song;
  }
}
`,
        cpp: `
#include <queue>
#include <tuple>
#include <unordered_map>
using namespace std;

class WishBox {
  unordered_map<int, int> count;                    //@ begin
  priority_queue<tuple<int, int, int>> heap;        //@ begin
  int time = 0;

 public:
  void add(int song) {
    int number = ++count[song];                     //@ number
    heap.push({number, ++time, song});              //@ push
  }

  int play() {
    if (heap.empty()) return -1;                    //@ empty
    int song = get<2>(heap.top());                  //@ pop
    heap.pop();                                     //@ pop
    count[song]--;                                  //@ lower
    return song;
  }
};
`,
      },
    },
    {
      id: 'one-stack-per-number',
      name: 'One stack for each number',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. Each call changes one map entry and the end of one stack. There is no order to keep up and no time to write down.',
      idea: [
        'The numbers on the slips are 1, 2, 3 and so on. So a heap is more than you need: make one stack for each number. The first slip of every song goes onto stack 1, the second onto stack 2, the third onto stack 3.',
        'So a song with three slips lies in three stacks at once, once in each. `play` takes the top slip of the highest stack. This is the newest one with the largest number.',
        'And then nothing else has to be done. The slip in the stack below has been lying there since the song had one slip fewer, in just the right place between the others. When the highest stack is empty, the one below it is the highest.',
      ],
      right: 'A song with v slips lies once in each of the stacks 1 to v. So the highest stack holds exactly the most frequent songs. In a stack the slips lie in the order in which they came, so the newest is on top. If the highest stack becomes empty, the song just played still has a slip in the stack below. So the largest number goes down by one and never further.',
      use: 'The quickest way, and hardly longer than the others.',
      views: { stacks: { type: 'grid', label: 'stacks by number, newest slip on the right' }, count: { type: 'map', label: 'slips of each song' } },
      *steps({ calls }) {
        const stacks = [], count = new Map(), out = []
        const draw = (at, say, tone = {}, vars = {}, songs = {}) => ({ at, say, vars, stacks: { rows: [...stacks].reverse(), left: range(0, stacks.length).map((i) => stacks.length - i), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map(([number, c]) => [stacks.length - number, c])])) }, count: { pairs: [...count], tone: songs } })
        const places = (song) => stacks.flatMap((s, i) => s.flatMap((x, c) => (x === song ? [[i + 1, c]] : [])))
        yield draw('begin', 'There is no stack yet, and the map is empty.')
        for (const [verb, song] of calls) {
          if (verb === 'add') {
            const number = (count.get(song) || 0) + 1, fresh = stacks.length < number
            count.set(song, number)
            if (fresh) stacks.push([])
            stacks[number - 1].push(song)
            out.push(null)
            yield draw(['number', ...(fresh ? ['higher'] : []), 'push'], `add ${song}: it is slip ${number} of this song, so it goes onto stack ${number}${fresh ? ', which is new' : ''}.${number === 2 ? ' The first one stays where it is.' : number > 2 ? ' The others stay where they are.' : ''}`, { now: [[number, stacks[number - 1].length - 1]], pair: places(song).filter(([k]) => k < number) }, {}, { now: [song] })
            continue
          }
          if (!stacks.length) { out.push(-1); yield draw('empty', 'play: there is no stack, so the answer is -1.', {}, { answer: -1 }); continue }
          const number = stacks.length, top = stacks[number - 1], best = top.at(-1), last = top.length === 1
          count.set(best, number - 1)
          out.push(best)
          yield draw(['pop', 'lower', ...(last ? ['lose'] : [])], `play: on top of stack ${number}, the highest one, lies ${best}. Take it off. ${number === 1 ? 'It was the last slip of this song.' : `The ${best} in stack ${number - 1} is where it has to be already.`}${last ? ` Stack ${number} is empty and goes.` : ''}`, { good: [[number, top.length - 1]], pair: places(best).filter(([k]) => k < number) }, { answer: best }, { good: [best] })
          top.pop()
          if (last) stacks.pop()
        }
        yield draw([], stacks.length ? 'All calls are done. No slip was ever moved from one stack to another.' : 'The box is empty. No slip was ever moved from one stack to another.')
        return out
      },
      code: {
        python: `
class WishBox:
    def __init__(self):
        self.count = {}                             #@ begin
        self.stacks = []                            #@ begin

    def add(self, song):
        number = self.count.get(song, 0) + 1        #@ number
        self.count[song] = number                   #@ number
        if len(self.stacks) < number:
            self.stacks.append([])                  #@ higher
        self.stacks[number - 1].append(song)        #@ push

    def play(self):
        if not self.stacks:                         #@ empty
            return -1                               #@ empty
        song = self.stacks[-1].pop()                #@ pop
        self.count[song] -= 1                       #@ lower
        if not self.stacks[-1]:
            self.stacks.pop()                       #@ lose
        return song
`,
        js: `
class WishBox {
  constructor() {
    this.count = new Map();                         //@ begin
    this.stacks = [];                               //@ begin
  }
  add(song) {
    const number = (this.count.get(song) || 0) + 1;   //@ number
    this.count.set(song, number);                   //@ number
    if (this.stacks.length < number) this.stacks.push([]);   //@ higher
    this.stacks[number - 1].push(song);             //@ push
  }
  play() {
    const highest = this.stacks.length;
    if (!highest) return -1;                        //@ empty
    const stack = this.stacks[highest - 1], song = stack.pop();   //@ pop
    this.count.set(song, highest - 1);              //@ lower
    if (!stack.length) this.stacks.pop();           //@ lose
    return song;
  }
}
`,
        java: `
import java.util.*;

class WishBox {
  private final Map<Integer, Integer> count = new HashMap<>();   //@ begin
  private final List<Deque<Integer>> stacks = new ArrayList<>();   //@ begin

  void add(int song) {
    int number = count.merge(song, 1, Integer::sum);   //@ number
    if (stacks.size() < number) stacks.add(new ArrayDeque<>());   //@ higher
    stacks.get(number - 1).push(song);              //@ push
  }

  int play() {
    int highest = stacks.size();
    if (highest == 0) return -1;                    //@ empty
    int song = stacks.get(highest - 1).pop();       //@ pop
    count.put(song, highest - 1);                   //@ lower
    if (stacks.get(highest - 1).isEmpty()) stacks.remove(highest - 1);   //@ lose
    return song;
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class WishBox {
  unordered_map<int, int> count;                    //@ begin
  vector<vector<int>> stacks;                       //@ begin

 public:
  void add(int song) {
    int number = ++count[song];                     //@ number
    if ((int)stacks.size() < number) stacks.push_back({});   //@ higher
    stacks[number - 1].push_back(song);             //@ push
  }

  int play() {
    if (stacks.empty()) return -1;                  //@ empty
    int song = stacks.back().back();                //@ pop
    stacks.back().pop_back();                       //@ pop
    count[song]--;                                  //@ lower
    if (stacks.back().empty()) stacks.pop_back();   //@ lose
    return song;
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes a song that falls back for a new one',
      js: `
class WishBox {
  constructor() { this.count = new Map(); this.groups = [[]]; }
  put(song, number) {
    const old = this.count.get(song) || 0;
    if (old) this.groups[old].splice(this.groups[old].indexOf(song), 1);
    this.count.set(song, number);
    while (this.groups.length <= number) this.groups.push([]);
    if (number) this.groups[number].push(song);
  }
  add(song) { this.put(song, (this.count.get(song) || 0) + 1); }
  play() {
    let most = this.groups.length - 1;
    while (most > 0 && !this.groups[most].length) most--;
    if (!most) return -1;
    const song = this.groups[most][this.groups[most].length - 1];
    this.put(song, most - 1);
    return song;
  }
}
`,
    },
    {
      name: 'Takes the newest slip without counting',
      js: `
class WishBox {
  constructor() { this.box = []; }
  add(song) { this.box.push(song); }
  play() { return this.box.length ? this.box.pop() : -1; }
}
`,
    },
    {
      name: 'Prefers the older one of two equal songs',
      js: `
class WishBox {
  constructor() { this.count = new Map(); this.stacks = []; }
  add(song) {
    const number = (this.count.get(song) || 0) + 1;
    this.count.set(song, number);
    if (this.stacks.length < number) this.stacks.push([]);
    this.stacks[number - 1].push(song);
  }
  play() {
    if (!this.stacks.length) return -1;
    const stack = this.stacks[this.stacks.length - 1], song = stack.shift();
    this.count.set(song, this.stacks.length - 1);
    if (!stack.length) this.stacks.pop();
    return song;
  }
}
`,
    },
    {
      name: 'Does not count down when a song is played',
      js: `
class WishBox {
  constructor() { this.count = new Map(); this.slips = []; }
  add(song) {
    const number = (this.count.get(song) || 0) + 1;
    this.count.set(song, number);
    this.slips.push({ song, number });
  }
  play() {
    if (!this.slips.length) return -1;
    let best = 0;
    this.slips.forEach((x, i) => { if (x.number >= this.slips[best].number) best = i; });
    return this.slips.splice(best, 1)[0].song;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving the song after it was played', text: 'If a song goes from group 3 to the end of group 2, it counts as the newest there. But nothing new has come in. What decides is the time of the slip that is left, and that is older.', wrong: 'Takes a song that falls back for a new one', shows: { calls: [['add', 1], ['add', 1], ['add', 2], ['add', 2], ['add', 1], ['play'], ['play']] } },
    { title: 'Forgetting to count down', text: 'The map has to say how many slips lie in the box now. If it still counts the played ones, the next slip gets a number that is too large.', wrong: 'Does not count down when a song is played', shows: { calls: [['add', 5], ['play'], ['add', 5], ['add', 6], ['play']] } },
    { title: 'The older one of two equal songs', text: 'Between equally frequent songs the newer slip wins. In each stack that is the one on top, not the one at the bottom.', wrong: 'Prefers the older one of two equal songs', shows: { calls: [['add', 1], ['add', 2], ['play']] } },
    { title: 'Searching for the next largest number', text: 'When the highest stack is empty, some look for the next one that holds a slip. It is always the one right below, because the song just played has its other slips there.' },
  ],
  questions: [
    { q: 'Why does no slip have to be moved?', a: 'Each stack keeps the box as it was for its number. When song 4 loses its third slip, it stands where it stood before that slip came. Just this is still written in stack 2, with the right neighbours.' },
    { q: 'How much memory do the stacks take?', a: 'One entry for each slip in the box, no more. A song with three slips lies in three stacks, but the box holds three slips of it too.' },
    { q: 'Why is one step per call possible, if a heap needs log n?', a: 'A heap can put any numbers into order. Here the order is nearly given: a new slip is the newest of all, so it always goes on top, and the numbers go up and down only one at a time.' },
    { q: 'What if a guest takes a wish back?', a: 'Then the slip with the highest number of this song has to go, and it can lie in the middle of its stack. A linked list for each number, with a pointer to each slip, still does it in one step.' },
    { q: 'How is this different from counting votes?', a: 'With votes any name on the list can lose one, and what counts is since when it has had its number. So it really has to move to the next group. Here only the most frequent song loses a slip, and the old slip keeps its age.' },
  ],
  related: ['counters-with-smallest-and-largest', 'stack-that-knows-its-minimum', 'store-that-forgets-what-was-used-least', 'queue-with-changing-priorities'],
}
