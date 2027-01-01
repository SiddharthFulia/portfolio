const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const cars = (k, side) => `${k} ${side} ${k === 1 ? 'car' : 'cars'}`
const SMALL = 'abcdefghijklmnopqrstuvwxyz'
const LANES = { left: { type: 'row', label: 'left lane', index: false }, right: { type: 'row', label: 'right lane', index: false } }
const LANE = { letters: 'a-z', lettersSay: 'only small letters from a to z' }

// Which places of the road the cars of the left and of the right lane get
const placesOf = (n, m) => ({ left: range(0, n).map((k) => k + Math.min(k, m)), right: range(0, m).map((k) => k + Math.min(k + 1, n)) })
// One colour for each lane, in its own row and on the road. What has left its lane is grey there
const scene = (left, right, i, j, extra = {}) => {
  const all = placesOf(left.length, right.length), road = Array(left.length + right.length).fill('')
  range(0, i).forEach((k) => { road[all.left[k]] = left[k] })
  range(0, j).forEach((k) => { road[all.right[k]] = right[k] })
  return {
    left: { cells: left, tone: { gone: range(0, i), pair: range(i, left.length) }, ...extra.left },
    right: { cells: right, tone: { gone: range(0, j), kept: range(j, right.length) }, ...extra.right },
    road: { cells: road, tone: { pair: all.left.slice(0, i), kept: all.right.slice(0, j) }, ...extra.road },
  }
}

export default {
  rank: 3002,
  title: 'Merge two texts letter by letter',
  also: ['merge strings alternately', 'interleave two strings', 'zip two words', 'alternate the letters of two texts'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'two-pointers': 'side-by-side', strings: 'read-and-rewrite' },
  tags: ['two pointers', 'simulation'],
  topics: ['arrays'],
  about: 'Take letters from two texts by turns, like cars from two lanes, and put the rest of the longer one behind.',

  task: [
    'In front of a building site two lanes become one. Each car is a small letter, so `left` and `right` are two texts, and the first letter of each is the car that stands in front.',
    'The cars merge like a zip: first one from the left lane, then one from the right lane, then the left one again. Nobody overtakes in a lane.',
    'When one lane is empty, the cars of the other lane drive on one behind the other. Return the text of all cars on the one road, from the first to the last. A lane can be empty from the beginning.',
  ],
  call: {
    name: 'mergeLanes',
    takes: {
      left: { type: 'string', label: 'Left lane', least: 0, upTo: 100000, most: 5, ...LANE },
      right: { type: 'string', label: 'Right lane', least: 0, upTo: 100000, most: 5, ...LANE },
    },
    gives: 'string',
  },
  examples: [
    { in: { left: 'tiger', right: 'owl' }, out: 'toiwgler', why: 't and o, i and w, g and l drive by turns. Then the right lane is empty, and e and r follow.' },
    { in: { left: 'sun', right: 'cloud' }, out: 'sculnoud', why: 'Now the left lane is the shorter one. After s c, u l and n o the cars u and d are left over in the right lane.' },
    { in: { left: '', right: 'fog' }, out: 'fog', why: 'There is no car in the left lane, so the right one begins and nobody waits.' },
  ],
  limits: [
    { is: '0 to 100,000 cars in each lane', so: 'The road can have 200,000 cars. In Java, a new text for each added letter would copy 20 billion letters.' },
    { is: 'Only small letters from a to z' },
  ],
  hints: [
    'Put one finger on the first car of each lane. What do you have to know to say which finger moves next?',
    'For as long as both lanes have cars, a round always looks the same: one letter here, one letter there. How many of these rounds are there?',
    'After that, at most one lane has cars left. They are already in the right order.',
  ],
  asks: {
    views: { ...LANES, road: { type: 'row', label: 'the road behind the site', index: false } },
    *steps({ left, right }) {
      yield { say: 'Two lanes and one road. Each letter is a car, and the first one stands in front.', ...scene(left, right, 0, 0) }
      yield { say: 'The left lane begins with t. Then the first car of the right lane follows, the o.', ...scene(left, right, 1, 1) }
      yield { say: 'The i must not drive right behind the t, because a car waits in the right lane.', ...scene(left, right, 2, 0, { road: { cells: ['t', 'i', ...Array(6).fill('')], tone: { pair: [0], bad: [1] } } }) }
      yield { say: 'After three rounds the right lane is empty.', ...scene(left, right, 3, 3) }
      yield { say: 'The last two cars of the left lane drive on one behind the other. Return toiwgler.', ...scene(left, right, 5, 3) }
    },
  },
  hidden: [
    { name: 'No cars at all', in: { left: '', right: '' }, breaks: 'Reading the first letter of a lane before looking whether there is one. Here the answer is the empty text.' },
    { name: 'One car on each side', in: { left: 'z', right: 'a' }, breaks: 'Letting the smaller letter go first, as when two sorted lists are merged. Here only the lane counts, so z drives before a.', catches: ['Lets the smaller letter go first'] },
    { name: 'Only the left lane', in: { left: 'rain', right: '' }, breaks: 'Stopping as soon as one lane is empty. That is so from the beginning here, and four cars still wait.', catches: ['Stops when one lane is empty', 'Leaves out the first car of the rest'] },
    { name: 'Only the right lane', in: { left: '', right: 'mist' }, breaks: 'Looking for a rest in the left lane only. All four cars stand in the right one.', catches: ['Stops when one lane is empty', 'Forgets the rest of the right lane', 'Leaves out the first car of the rest'] },
    { name: 'One car more on the right', in: { left: 'k', right: 'eb' }, breaks: 'Letting the longer lane begin. It is the left one that begins, however many cars wait on the right.', catches: ['Lets the longer lane begin', 'Forgets the rest of the right lane'] },
    { name: 'One car more on the left', in: { left: 'dog', right: 'at' }, breaks: 'Beginning the rest one car too late. Only the g is left over, and it is easy to lose.', catches: ['Stops when one lane is empty', 'Leaves out the first car of the rest'] },
    { name: 'One b among many a', in: { left: 'aaaa', right: 'aab' }, breaks: 'Losing count of the turns. The b is the sixth car on the road, with a single a behind it.', catches: ['Stops when one lane is empty', 'Lets the smaller letter go first'] },
    { name: 'The same number of cars', in: { left: 'moon', right: 'bear' }, breaks: 'Code that needs a rest. Both lanes are empty at the same moment, and nothing may come behind the last r.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Making a new text for every letter. With 200,000 letters that copies billions of them in Java and C++.', catches: ['Lets the smaller letter go first'] },
    { name: 'Largest size, almost all on the left', size: 100000, make: (r, n) => ({ left: r.word(n, SMALL), right: 'q' }), want: ({ left }) => `${left[0]}q${left.slice(1)}`, breaks: 'Going on by turns when nobody is left on the right. After a single round 99,999 cars follow each other.', catches: ['Stops when one lane is empty', 'Leaves out the first car of the rest', 'Lets the smaller letter go first'] },
    { name: 'Largest size, almost all on the right', size: 100000, make: (r, n) => ({ left: 'ab', right: r.word(n, SMALL) }), want: ({ right }) => `a${right[0]}b${right.slice(1)}`, breaks: 'Forgetting the rest of the right lane, or letting it begin because it is the longer one.', catches: ['Stops when one lane is empty', 'Forgets the rest of the right lane', 'Lets the longer lane begin', 'Leaves out the first car of the rest'] },
  ],
  random: (r, n) => (n ? { left: r.word(n, SMALL), right: r.word(n, SMALL) } : { left: r.word(r.int(0, 5), 'abcd'), right: r.word(r.int(0, 5), 'abcd') }),
  worst: (n) => ({ left: 'a'.repeat(n), right: 'b'.repeat(n) }),

  approaches: [
    {
      id: 'by-turns',
      name: 'Send one car at a time',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'n and m are the lengths of the two lanes. Each round of the loop sends one car, so there are n + m rounds. Only the answer is stored.',
      idea: [
        'Keep two numbers: `i` cars have left the left lane, `j` cars have left the right one. They also point at the next car of each lane.',
        'You need no extra note about whose turn it is. If both numbers are equal, the left lane is next. If the left one is ahead, it is the turn of the right lane.',
        'And when a lane has no more cars, the other one is next, whatever the numbers say.',
      ],
      right: 'The left lane begins, so it is ahead by one car or the two are level, for as long as both lanes have cars. That tells the turn without any doubt. Once a lane is empty, the other one sends its cars in their order. The loop ends when both are empty, so no car is left behind.',
      use: 'When the rule for whose turn it is may change, for example two cars from one lane and one from the other.',
      views: { ...LANES, road: { type: 'row', label: 'road', index: false } },
      *steps({ left, right }) {
        const n = left.length, m = right.length
        let i = 0, j = 0
        const at = () => ({ left: n ? { at: { i } } : {}, right: m ? { at: { j } } : {} })
        yield { at: 'begin', say: n + m ? 'No car has moved yet. One finger points at the first car of each lane.' : 'Both lanes are empty, so there is nothing to send.', vars: { i, j }, ...scene(left, right, i, j, at()) }
        while (i < n || j < m) {
          const fromLeft = (i === j || j === m) && i < n
          const say = fromLeft
            ? j === m ? `The right lane is empty, so ${left[i]} drives on without waiting.` : i === 0 ? `The left lane begins: ${left[i]}.` : `Each lane has sent ${i}, so the left one is next: ${left[i]}.`
            : i === n ? `The left lane is empty, so ${right[j]} drives on without waiting.` : `The left lane is one car ahead, so the right one is next: ${right[j]}.`
          if (fromLeft) i++
          else j++
          yield { at: ['choose', fromLeft ? 'left' : 'right'], say, vars: { i, j }, ...scene(left, right, i, j, at()) }
        }
        const road = scene(left, right, n, m)
        yield { at: 'end', say: `Both lanes are empty. ${n + m ? `The road shows ${road.road.cells.join('')}.` : 'Return the empty text.'}`, vars: { i, j }, ...road }
        return road.road.cells.join('')
      },
      code: {
        python: `
def merge_lanes(left, right):
    road, i, j = [], 0, 0                           #@ begin
    while i < len(left) or j < len(right):
        left_is_next = i == j or j == len(right)    #@ choose
        if left_is_next and i < len(left):          #@ choose
            road.append(left[i])                    #@ left
            i += 1                                  #@ left
        else:
            road.append(right[j])                   #@ right
            j += 1                                  #@ right
    return "".join(road)                            #@ end
`,
        js: `
function mergeLanes(left, right) {
  const road = [];                                  //@ begin
  let i = 0, j = 0;                                 //@ begin
  while (i < left.length || j < right.length) {
    const leftIsNext = i === j || j === right.length;  //@ choose
    if (leftIsNext && i < left.length) {            //@ choose
      road.push(left[i]);                           //@ left
      i++;                                          //@ left
    } else {
      road.push(right[j]);                          //@ right
      j++;                                          //@ right
    }
  }
  return road.join('');                             //@ end
}
`,
        java: `
class Solution {
  static String mergeLanes(String left, String right) {
    StringBuilder road = new StringBuilder();       //@ begin
    int i = 0, j = 0;                               //@ begin
    while (i < left.length() || j < right.length()) {
      boolean leftIsNext = i == j || j == right.length();  //@ choose
      if (leftIsNext && i < left.length()) {        //@ choose
        road.append(left.charAt(i));                //@ left
        i++;                                        //@ left
      } else {
        road.append(right.charAt(j));               //@ right
        j++;                                        //@ right
      }
    }
    return road.toString();                         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string mergeLanes(const string& left, const string& right) {
  string road;                                      //@ begin
  size_t i = 0, j = 0;                              //@ begin
  while (i < left.size() || j < right.size()) {
    bool leftIsNext = i == j || j == right.size();  //@ choose
    if (leftIsNext && i < left.size()) {            //@ choose
      road += left[i];                              //@ left
      i++;                                          //@ left
    } else {
      road += right[j];                             //@ right
      j++;                                          //@ right
    }
  }
  return road;                                      //@ end
}
`,
      },
    },
    {
      id: 'work-out-the-place',
      name: 'Work out the place of each car',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each of the n + m cars is written down once, and its place takes one addition and one comparison.',
      idea: [
        'You can say where a car ends up without watching the others. Its place is the number of cars that drive before it.',
        'Before car `k` of the left lane, counted from 0, there are `k` cars of its own lane. And from the right lane one for each of them, unless the right lane has fewer. So its place is `k + min(k, m)`.',
        'For car `k` of the right lane it is nearly the same. But the left lane began, so one car more is ahead from there: `k + min(k + 1, n)`.',
      ],
      right: 'Cars of one lane never overtake, so exactly k cars of its own lane come before car k. Of the other lane, every car that had its turn earlier comes before it, and with turns that is one for each round, until that lane is empty. Different cars have a different number of cars before them, so no place is used twice, and all places are filled.',
      use: 'When the cars come in any order, or when only a single place of the road is asked for. Then you need not build the road at all.',
      views: { ...LANES, road: { type: 'row', label: 'road' } },
      *steps({ left, right }) {
        const n = left.length, m = right.length, all = placesOf(n, m)
        yield { at: 'begin', say: `The road gets ${n} + ${m} = ${n + m} places, counted from 0. A car with 4 cars before it gets place 4.`, vars: { n, m }, ...scene(left, right, 0, 0) }
        for (let k = 0; k < n; k++) yield { at: 'left', say: `Ahead of ${left[k]}: ${cars(k, 'left')}, ${cars(Math.min(k, m), 'right')}. So it gets place ${all.left[k]}.`, vars: { k, n, m }, ...scene(left, right, k + 1, 0) }
        for (let k = 0; k < m; k++) yield { at: 'right', say: `Ahead of ${right[k]}: ${cars(k, 'right')}, ${cars(Math.min(k + 1, n), 'left')}. So it gets place ${all.right[k]}.`, vars: { k, n, m }, ...scene(left, right, n, k + 1) }
        const last = scene(left, right, n, m), road = last.road.cells.join('')
        yield { at: 'end', say: n + m ? `All places are filled, each of them once. The road shows ${road}.` : 'There is no car, so return the empty text.', vars: {}, ...last }
        return road
      },
      code: {
        python: `
def merge_lanes(left, right):
    n, m = len(left), len(right)                    #@ begin
    road = [""] * (n + m)                           #@ begin
    for k in range(n):
        road[k + min(k, m)] = left[k]               #@ left
    for k in range(m):
        road[k + min(k + 1, n)] = right[k]          #@ right
    return "".join(road)                            #@ end
`,
        js: `
function mergeLanes(left, right) {
  const n = left.length, m = right.length;          //@ begin
  const road = Array(n + m).fill('');               //@ begin
  for (let k = 0; k < n; k++) {
    road[k + Math.min(k, m)] = left[k];             //@ left
  }
  for (let k = 0; k < m; k++) {
    road[k + Math.min(k + 1, n)] = right[k];        //@ right
  }
  return road.join('');                             //@ end
}
`,
        java: `
class Solution {
  static String mergeLanes(String left, String right) {
    int n = left.length(), m = right.length();      //@ begin
    char[] road = new char[n + m];                  //@ begin
    for (int k = 0; k < n; k++) {
      road[k + Math.min(k, m)] = left.charAt(k);    //@ left
    }
    for (int k = 0; k < m; k++) {
      road[k + Math.min(k + 1, n)] = right.charAt(k);  //@ right
    }
    return new String(road);                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string mergeLanes(const string& left, const string& right) {
  const int n = left.size(), m = right.size();      //@ begin
  string road(n + m, ' ');                          //@ begin
  for (int k = 0; k < n; k++) {
    road[k + min(k, m)] = left[k];                  //@ left
  }
  for (int k = 0; k < m; k++) {
    road[k + min(k + 1, n)] = right[k];             //@ right
  }
  return road;                                      //@ end
}
`,
      },
    },
    {
      id: 'rounds-then-the-rest',
      name: 'Full rounds first, then the rest in one go',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'The shorter lane decides how many rounds there are, and each round writes two letters. The rest is copied in one piece.',
      idea: [
        'For as long as both lanes have cars, a round is always the same: one car from the left, then one from the right. Nothing has to be checked in between.',
        'The number of full rounds is the length of the shorter lane. After that one lane is empty.',
        'Put behind what both lanes have left over. For the shorter one that is the empty text, so you need not ask which lane it is.',
      ],
      right: 'In each full round both lanes have a car, so the turns are left, right, left, right, as the task wants it. Behind the last full round only cars of the longer lane remain, in their own order. The piece of the shorter lane from there on is empty and changes nothing.',
      use: 'The usual choice: one short loop and no questions in it.',
      views: { ...LANES, road: { type: 'row', label: 'road', index: false } },
      *steps({ left, right }) {
        const n = left.length, m = right.length, rounds = Math.min(n, m)
        yield { at: 'rounds', say: n === m ? `Both lanes have ${n}, so there ${n === 1 ? 'is 1 full round' : `are ${n} full rounds`} and no rest.` : `The ${n < m ? 'left' : 'right'} lane is the shorter one. With ${rounds} in it there ${rounds === 1 ? 'is 1 full round' : `are ${rounds} full rounds`}.`, vars: { rounds }, ...scene(left, right, 0, 0) }
        for (let k = 0; k < rounds; k++) yield { at: 'pair', say: `Round ${k + 1}: ${left[k]} from the left, then ${right[k]} from the right.`, vars: { rounds, k }, ...scene(left, right, k + 1, k + 1) }
        const last = scene(left, right, n, m), road = last.road.cells.join(''), rest = [...left.slice(rounds), ...right.slice(rounds)]
        yield { at: ['rest', 'end'], say: rest.length ? `The ${n < m ? 'left' : 'right'} lane is empty. ${list(rest)} ${rest.length === 1 ? 'follows' : 'follow'} in one go, and the road shows ${road}.` : road ? `Nothing is left over in either lane. The road shows ${road}.` : 'Nothing is left over, and nothing was there. Return the empty text.', vars: { rounds }, ...last }
        return road
      },
      code: {
        python: `
def merge_lanes(left, right):
    rounds, road = min(len(left), len(right)), []   #@ rounds
    for k in range(rounds):
        road.append(left[k])                        #@ pair
        road.append(right[k])                       #@ pair
    road.append(left[rounds:])                      #@ rest
    road.append(right[rounds:])                     #@ rest
    return "".join(road)                            #@ end
`,
        js: `
function mergeLanes(left, right) {
  const rounds = Math.min(left.length, right.length);  //@ rounds
  const road = [];                                  //@ rounds
  for (let k = 0; k < rounds; k++) {
    road.push(left[k]);                             //@ pair
    road.push(right[k]);                            //@ pair
  }
  road.push(left.slice(rounds));                    //@ rest
  road.push(right.slice(rounds));                   //@ rest
  return road.join('');                             //@ end
}
`,
        java: `
class Solution {
  static String mergeLanes(String left, String right) {
    int rounds = Math.min(left.length(), right.length());  //@ rounds
    StringBuilder road = new StringBuilder();       //@ rounds
    for (int k = 0; k < rounds; k++) {
      road.append(left.charAt(k));                  //@ pair
      road.append(right.charAt(k));                 //@ pair
    }
    road.append(left.substring(rounds));            //@ rest
    road.append(right.substring(rounds));           //@ rest
    return road.toString();                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string mergeLanes(const string& left, const string& right) {
  const size_t rounds = min(left.size(), right.size());  //@ rounds
  string road;                                      //@ rounds
  for (size_t k = 0; k < rounds; k++) {
    road += left[k];                                //@ pair
    road += right[k];                               //@ pair
  }
  road += left.substr(rounds);                      //@ rest
  road += right.substr(rounds);                     //@ rest
  return road;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Stops when one lane is empty',
      js: `
function mergeLanes(left, right) {
  let road = '';
  for (let k = 0; k < left.length && k < right.length; k++) road += left[k] + right[k];
  return road;
}
`,
    },
    {
      name: 'Forgets the rest of the right lane',
      js: `
function mergeLanes(left, right) {
  let road = '';
  for (let k = 0; k < left.length; k++) {
    road += left[k];
    if (k < right.length) road += right[k];
  }
  return road;
}
`,
    },
    {
      name: 'Lets the longer lane begin',
      js: `
function mergeLanes(left, right) {
  const [long, short] = left.length >= right.length ? [left, right] : [right, left];
  let road = '';
  for (let k = 0; k < long.length; k++) {
    road += long[k];
    if (k < short.length) road += short[k];
  }
  return road;
}
`,
    },
    {
      name: 'Leaves out the first car of the rest',
      js: `
function mergeLanes(left, right) {
  const rounds = Math.min(left.length, right.length);
  let road = '';
  for (let k = 0; k < rounds; k++) road += left[k] + right[k];
  return road + left.slice(rounds + 1) + right.slice(rounds + 1);
}
`,
    },
    {
      name: 'Lets the smaller letter go first',
      js: `
function mergeLanes(left, right) {
  const road = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) road.push(left[i++]);
    else road.push(right[j++]);
  }
  return road.join('') + left.slice(i) + right.slice(j);
}
`,
    },
  ],
  mistakes: [
    { title: 'The rest gets lost', text: 'A loop that runs for as long as both lanes have cars is right for the rounds, but it stops too early for the answer. Put the rest of both lanes behind it. One of the two is empty and does no harm.', wrong: 'Stops when one lane is empty', shows: { left: 'hut', right: 'b' } },
    { title: 'Only one lane may be the longer one', text: 'A loop over the left lane takes care of its own rest and forgets that the right lane can be longer as well. Try each solution with both lanes swapped.', wrong: 'Forgets the rest of the right lane', shows: { left: 'e', right: 'sky' } },
    { title: 'Swapping the lanes so that the first one is longer', text: 'That saves one case, but it also changes who begins. If the right lane is longer, its car suddenly drives first.', wrong: 'Lets the longer lane begin', shows: { left: 'a', right: 'no' } },
    { title: 'A new text for every letter', text: 'In Java, `road = road + letter` copies the whole road each time. For 200,000 cars that makes about 20 billion copied letters. Collect the letters in a `StringBuilder`, in Python in a list, and make the text once at the end.' },
  ],
  questions: [
    { q: 'How do I merge more than two texts this way?', a: 'Go through the rounds: in round `k` every text that is long enough gives its letter at place `k`, counted from 0. The number of rounds is then the length of the longest text, and one that has ended is passed over.' },
    { q: 'Is there a shorter way with the library of the language?', a: 'In Python, `zip_longest` from `itertools` walks through both texts side by side and fills the gaps with a value you choose, here the empty text. Joining all pairs gives the same road.' },
    { q: 'What is the difference to merging two sorted lists?', a: 'There the smaller of the two front values goes first, so the values decide which pointer moves. Here the values do not matter at all, only whose turn it is. The rest at the end is put behind in both cases.' },
    { q: 'How can I take the merged text apart again?', a: 'You need the lengths of the two lanes. For as many rounds as the shorter lane has cars, letters go to the left and to the right by turns. All the others belong to the longer lane.' },
  ],
  related: ['merge-two-sorted-lists-in-place', 'is-it-a-subsequence', 'merge-two-sorted-linked-lists', 'add-two-long-numbers', 'common-time-of-two-calendars'],
}
