const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kidsOf = (i, n) => [2 * i + 1, 2 * i + 2].filter((kid) => kid < n)

export default {
  rank: 11001,
  title: 'Parents and children in a list',
  known: ['binary heap', 'level order numbering'],
  also: ['parent and child index in a heap', 'array representation of a binary tree', '2i+1 and 2i+2', 'implicit binary tree'],
  level: 'easy',
  sections: ['binary-trees', 'arrays'],
  parts: { heaps: 'build-a-heap', 'binary-trees': 'levels-and-views' },
  tags: ['heap', 'tree', 'maths'],
  topics: ['heaps'],
  about: 'In a phone chain everybody calls the next two people on the list. Work out who calls a singer, and whom that singer calls.',

  task: [
    'A choir has a phone chain. There are `size` singers, and their numbers are counted from 0. Singer 0 hears the news first and calls 1 and 2. Then 1 calls 3 and 4, and 2 calls 5 and 6. So they take turns in the order of their numbers, and each one calls the next two who know nothing yet, as long as somebody is left.',
    'Return three numbers for the singer `place`: who calls this singer, whom they call first and whom they call second. Write -1 where there is nobody.',
    'A heap lies in a list in just this way. Whoever calls is the parent, those who are called are the children, and the numbers are the places in the list.',
  ],
  call: {
    name: 'callerAndCalled',
    takes: {
      size: { type: 'long', label: 'Singers', min: 1, max: 1000000000000000, most: 12 },
      place: { type: 'long', label: 'Number of the singer', min: 0, max: 999999999999999, most: 11 },
    },
    gives: 'long[]',
    valid: ({ size, place }) => (place < size ? undefined : `With ${size} ${size === 1 ? 'singer' : 'singers'} the last number is ${size - 1}.`),
  },
  examples: [
    { in: { size: 10, place: 4 }, out: [1, 9, -1], why: 'Singer 1 calls 3 and 4. When it is the turn of singer 4, only singer 9 is left, so there is no second call.' },
    { in: { size: 7, place: 0 }, out: [-1, 1, 2], why: 'Singer 0 begins the chain, so nobody calls this one. The first calls go to 1 and 2.' },
    { in: { size: 12, place: 8 }, out: [3, -1, -1], why: 'Singer 3 calls 7 and 8. By the time singer 8 could call, everybody up to 11 knows already.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000,000,000 singers', so: 'No choir is that large. But no list and no loop can go that far either, so the answer has to come from the number alone.' },
    { is: '0 to size - 1 for the number of the singer', so: 'The calls can go to numbers far beyond 32 bits.' },
  ],
  hints: [
    'Write down the calls for the first few singers: 0 calls 1 and 2, 1 calls 3 and 4, 2 calls 5 and 6. How does the first number grow from one line to the next?',
    'When it is the turn of singer 5, how many calls have been made already? Who got the last one of them?',
    'For the way back look at 3 and 4, who have the same caller. Which calculation with whole numbers makes the same number out of both?',
  ],
  asks: {
    views: { chain: { type: 'heap', label: 'who calls whom' } },
    *steps({ size }) {
      const all = range(0, size), draw = (say, upTo, tone = {}) => ({ say, chain: { cells: all.slice(0, upTo), tone } })
      yield draw('Singer 0 hears the news first and calls 1 and 2.', 3, { now: [0], pair: [1, 2] })
      yield draw('Then it is the turn of singer 1. The next two who know nothing are 3 and 4.', 5, { now: [1], pair: [3, 4], kept: [0, 2] })
      yield draw('It goes on in the order of the numbers. Singer 4 reaches 9, and nobody is left for a second call.', size, { now: [4], pair: [9] })
      yield draw('Singers 5 to 9 call nobody. That is no mistake, the list has come to its end.', size, { gone: range(5, size) })
      yield draw('For singer 4 the answer is 1, 9 and -1: called by 1, calls 9, and no second call.', size, { now: [4], good: [1, 9] })
    },
  },
  hidden: [
    { name: 'One singer', in: { size: 1, place: 0 }, breaks: 'Naming a caller and calls where there is only one person. All three numbers are -1.', catches: ['Forgets that the list ends', 'Lets the top call itself'] },
    { name: 'Two singers', in: { size: 2, place: 0 }, breaks: 'Looking only whether there is a first call. Singer 1 is the last one, and number 2 does not exist.', catches: ['Takes the second call for granted', 'Forgets that the list ends'] },
    { name: 'A caller with two calls', in: { size: 11, place: 2 }, breaks: 'Halving 2 to find the caller. That gives 1, but singer 2 was called by 0.', catches: ['Halves the number to find the caller', 'Counts as if the first number were 1'] },
    { name: 'The last singer, odd number', in: { size: 8, place: 7 }, breaks: 'Calling numbers beyond the end. Singer 7 would call 15 and 16.', catches: ['Forgets that the list ends'] },
    { name: 'The last singer, even number', in: { size: 9, place: 8 }, breaks: 'Halving 8 to find the caller. The brother 7 would then get another caller than 8.', catches: ['Halves the number to find the caller'] },
    { name: 'The last one who still calls', in: { size: 6, place: 2 }, breaks: 'Asking only whether the first call exists. Singer 5 is there, singer 6 is not.', catches: ['Takes the second call for granted'] },
    { name: 'Numbers beyond 32 bits', size: 50000000000, make: (r, n) => ({ size: n, place: Math.floor(n / 2) - 2 }), breaks: 'Bit operators or 32-bit numbers. The calls go to numbers close to 50 billion.', catches: ['Cuts the numbers to 32 bits', 'go-through-the-calls'] },
    { name: 'The longest chain, near the middle', size: 1000000000000000, make: (r, n) => ({ size: n, place: Math.ceil(n / 2) - 1 }), breaks: 'Making all calls one after the other. There are 500 trillion before this singer.', catches: ['Cuts the numbers to 32 bits', 'go-through-the-calls'] },
    { name: 'The longest chain, the last singer', size: 1000000000000000, make: (r, n) => ({ size: n, place: n - 1 }), want: ({ size }) => [Math.floor((size - 2) / 2), -1, -1], breaks: 'Going through the chain until the last singer is reached. That would take days.', catches: ['Cuts the numbers to 32 bits', 'go-through-the-calls'] },
  ],
  random(r, n = r.int(1, 12)) { return { size: n, place: r.int(0, n - 1) } },
  worst: (n) => ({ size: n, place: n - 1 }),

  approaches: [
    {
      id: 'go-through-the-calls',
      name: 'Go through the calls one by one',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every singer up to `place` has a turn, and each turn makes two calls at most. With a million billion singers that would take days.',
      idea: [
        'Do what the choir does. Keep two numbers: whose turn it is, and who is the next one without news.',
        'In each turn the caller reaches the next two. If one of them is the singer you look for, note the caller. If the caller is that singer, note the calls.',
      ],
      right: 'The loop makes the same calls in the same order as the task describes, and it stops when nobody is left or when the turn of `place` is over. Until then this singer has been called, because whoever calls has a smaller number.',
      use: 'To check the short formula on small numbers, or when the rule of the chain is an odd one.',
      views: { chain: { type: 'heap', label: 'who calls whom' } },
      *steps({ size, place }) {
        const all = range(0, size), answer = [-1, -1, -1]
        let caller = 0, called = 1
        yield { at: 'begin', say: `Singer 0 knows the news. Look out for singer ${place}.`, vars: { caller, called }, chain: { cells: all.slice(0, 1), tone: { now: [0] } } }
        while (called < size && caller <= place) {
          const kids = kidsOf(caller, size), found = kids.includes(place), own = caller === place, done = all.slice(0, caller)
          if (found) answer[0] = caller
          if (own) kids.forEach((kid, i) => { answer[i + 1] = kid })
          called += kids.length
          yield { at: ['turn', 'call', ...(found ? ['above'] : []), ...(own ? ['below'] : [])], say: `Singer ${caller} calls ${kids.join(' and ')}.${found ? ` There is ${place}, so the caller is ${caller}.` : ''}${own ? ` That is what we look for${kids.length < 2 ? ', and nobody is left for a second call' : ''}.` : ''}`, vars: { caller, called }, chain: { cells: all.slice(0, called), tone: { [found || own ? 'good' : 'pair']: kids, now: [caller], kept: done } } }
          caller++
        }
        yield { at: 'end', say: `${caller <= place ? `Everybody knows before the turn of singer ${place} comes. ` : ''}The answer is ${answer.join(', ')}.`, vars: {}, chain: { cells: all, tone: { now: [place], good: answer.filter((x) => x >= 0) } } }
        return answer
      },
      code: {
        python: `
def caller_and_called(size, place):
    answer = [-1, -1, -1]
    caller, called = 0, 1                                #@ begin
    while called < size and caller <= place:             #@ turn
        for side in (1, 2):                              #@ call
            if called == place:
                answer[0] = caller                       #@ above
            if caller == place and called < size:
                answer[side] = called                    #@ below
            if called < size:
                called += 1                              #@ call
        caller += 1
    return answer                                        #@ end
`,
        js: `
function callerAndCalled(size, place) {
  const answer = [-1, -1, -1];
  let caller = 0, called = 1;                            //@ begin
  while (called < size && caller <= place) {             //@ turn
    for (let side = 1; side <= 2; side++) {              //@ call
      if (called === place) answer[0] = caller;          //@ above
      if (caller === place && called < size) {
        answer[side] = called;                           //@ below
      }
      if (called < size) called++;                       //@ call
    }
    caller++;
  }
  return answer;                                         //@ end
}
`,
        java: `
class Solution {
  static long[] callerAndCalled(long size, long place) {
    long[] answer = {-1, -1, -1};
    long caller = 0, called = 1;                         //@ begin
    while (called < size && caller <= place) {           //@ turn
      for (int side = 1; side <= 2; side++) {            //@ call
        if (called == place) answer[0] = caller;         //@ above
        if (caller == place && called < size) {
          answer[side] = called;                         //@ below
        }
        if (called < size) called++;                     //@ call
      }
      caller++;
    }
    return answer;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> callerAndCalled(long long size, long long place) {
  vector<long long> answer = {-1, -1, -1};
  long long caller = 0, called = 1;                      //@ begin
  while (called < size && caller <= place) {             //@ turn
    for (int side = 1; side <= 2; side++) {              //@ call
      if (called == place) answer[0] = caller;           //@ above
      if (caller == place && called < size) {
        answer[side] = called;                           //@ below
      }
      if (called < size) called++;                       //@ call
    }
    caller++;
  }
  return answer;                                         //@ end
}
`,
      },
    },
    {
      id: 'level-by-level',
      name: 'Find the level, then the place in it',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each level is twice as wide as the one above. For a million billion singers that makes 50 levels.',
      idea: [
        'Draw the chain as a tree. On top stands 0, below it 1 and 2, then 3 to 6, then 7 to 14. Each level has twice as many places as the one above, as everybody makes two calls.',
        'Go down level by level until `place` lies in it, and count how far it stands from the left end. Say that is step `k`, and the left end is step 0.',
        'One level up the caller stands at step `k / 2`, rounded down. One level down the two calls stand at the steps `2k` and `2k + 1`.',
      ],
      right: 'Within a level the calls go from left to right, like the turns. So the first one of a level calls the first two below, the next one the next two, and number `k` the two at `2k` and `2k + 1`. Read backwards this gives the caller. Only the last level can have gaps, and the comparison with `size` takes care of them.',
      use: 'When you need the level as well, for a drawing or to see how far the top is away.',
      views: { chain: { type: 'heap', label: 'who calls whom' } },
      *steps({ size, place }) {
        const all = range(0, size), draw = (at, say, vars, tone) => ({ at, say, vars, chain: { cells: all, tone } }), here = (a, w) => range(a, Math.min(size, a + w))
        let start = 0, width = 1
        yield draw('begin', 'The top level has one place, and it is number 0.', { start, width }, { pair: here(start, width), now: [place] })
        while (place >= start + width) {
          start += width
          width *= 2
          yield draw(['look', 'down'], `${place} lies further down. The next level begins at ${start} and has room for ${width}.`, { start, width }, { gone: range(0, start), pair: here(start, width), now: [place] })
        }
        const k = place - start, parent = place ? start - width / 2 + Math.floor(k / 2) : -1, left = start + width + 2 * k, kids = [left, left + 1].filter((kid) => kid < size)
        yield draw('step', `Here it is, ${k ? `${k} ${k === 1 ? 'step' : 'steps'} from` : 'at'} the left end of the level.`, { start, width, k }, { kept: range(start, place), now: [place] })
        if (place) yield draw('above', `The level above begins at ${start - width / 2}. Half of ${k}, rounded down, is ${Math.floor(k / 2)}, so ${parent} calls ${place}.`, { k, parent }, { now: [place], good: [parent], pair: range(start - width / 2, parent) })
        else yield draw('top', 'There is no level above, so nobody calls singer 0.', { k, parent }, { now: [place] })
        yield draw(['below', 'end'], `The level below begins at ${start + width}. ${2 * k} and ${2 * k + 1} steps further stand ${left} and ${left + 1}. ${kids.length === 2 ? 'Both exist.' : kids.length ? `${left + 1} does not exist.` : 'Neither exists.'}`, { parent, left }, { now: [place], good: [parent, ...kids].filter((x) => x >= 0) })
        return [parent, kids[0] ?? -1, kids[1] ?? -1]
      },
      code: {
        python: `
def caller_and_called(size, place):
    start, width = 0, 1                                  #@ begin
    while place >= start + width:                        #@ look
        start += width                                   #@ down
        width *= 2                                       #@ down
    k = place - start                                    #@ step
    parent = -1                                          #@ top
    if place > 0:
        parent = start - width // 2 + k // 2             #@ above
    left = start + width + 2 * k                         #@ below
    return [parent, left if left < size else -1, left + 1 if left + 1 < size else -1]  #@ end
`,
        js: `
function callerAndCalled(size, place) {
  let start = 0, width = 1;                              //@ begin
  while (place >= start + width) {                       //@ look
    start += width;                                      //@ down
    width *= 2;                                          //@ down
  }
  const k = place - start;                               //@ step
  let parent = -1;                                       //@ top
  if (place > 0) parent = start - width / 2 + Math.floor(k / 2);     //@ above
  const left = start + width + 2 * k;                    //@ below
  return [parent, left < size ? left : -1, left + 1 < size ? left + 1 : -1];   //@ end
}
`,
        java: `
class Solution {
  static long[] callerAndCalled(long size, long place) {
    long start = 0, width = 1;                           //@ begin
    while (place >= start + width) {                     //@ look
      start += width;                                    //@ down
      width *= 2;                                        //@ down
    }
    long k = place - start, parent = -1;                 //@ step top
    if (place > 0) parent = start - width / 2 + k / 2;   //@ above
    long left = start + width + 2 * k;                   //@ below
    return new long[] {parent, left < size ? left : -1, left + 1 < size ? left + 1 : -1};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> callerAndCalled(long long size, long long place) {
  long long start = 0, width = 1;                        //@ begin
  while (place >= start + width) {                       //@ look
    start += width;                                      //@ down
    width *= 2;                                          //@ down
  }
  long long k = place - start, parent = -1;              //@ step top
  if (place > 0) parent = start - width / 2 + k / 2;     //@ above
  long long left = start + width + 2 * k;                //@ below
  return {parent, left < size ? left : -1, left + 1 < size ? left + 1 : -1};   //@ end
}
`,
      },
    },
    {
      id: 'count-the-calls-before',
      name: 'Count the calls made before',
      time: 'O(1)', space: 'O(1)',
      cost: 'One multiplication, one division and two comparisons with `size`, however long the chain is.',
      idea: [
        'When it is the turn of singer `i`, the singers 0 to `i - 1` have made two calls each. That makes `2i` calls, and they went to the singers 1 to `2i`.',
        'So the next two are `2i + 1` and `2i + 2`. If a number is not smaller than `size`, nobody has it.',
        'The way back turns this round. Take away 1 and halve, rounded down: 3 and 4 both become 1, 5 and 6 both become 2. Only singer 0 has no caller.',
      ],
      right: 'Nobody is left out and nobody is called twice, so after `2i` calls exactly the singers 1 to `2i` have got one. Before the turn of `i` nobody can have made fewer than two calls, as long as `i` has somebody to call at all. For the caller `p` of singer `i`, `i` is `2p + 1` or `2p + 2`. Taking away 1 leaves `2p` or `2p + 1`, and half of both, rounded down, is `p`.',
      use: 'Always. These two lines are all that a heap in a list needs to find its way, without a single pointer.',
      views: { chain: { type: 'heap', label: 'who calls whom' }, list: { type: 'row', label: 'the same as a list' } },
      *steps({ size, place }) {
        const all = range(0, size), draw = (at, say, vars, tone) => ({ at, say, vars, chain: { cells: all, tone }, list: { cells: all, tone } })
        const left = 2 * place + 1, right = 2 * place + 2, parent = place ? (place - 1) >> 1 : -1, kids = kidsOf(place, size), known = range(1, Math.min(size, 2 * place + 1))
        yield draw([], `What happened before the turn of singer ${place}? ${place ? `${place === 1 ? 'Singer 0 has' : `The ${place} singers before have`} made two calls${place === 1 ? '' : ' each'}.` : 'Nothing at all.'}`, {}, { now: [place], pair: range(0, place) })
        yield draw([], place ? `${kids.length ? `These ${2 * place} calls went to the singers 1 to ${2 * place}` : `${2 * place} calls are more than enough for the singers 1 to ${size - 1}`}.` : 'So singer 1 is the first who knows nothing.', {}, { now: [place], kept: known.filter((x) => x !== place) })
        yield draw(['left', 'right'], `The next numbers are ${left} and ${right}. ${kids.length === 2 ? 'Both singers exist.' : kids.length ? `There is a singer ${left}, but none with the number ${right}.` : `The last singer has the number ${size - 1}, so neither exists.`}`, { left, right }, { now: [place], good: kids })
        yield draw(place ? 'above' : 'top', place ? `The way back: ${place} - 1 is ${place - 1}, and half of it${place % 2 ? '' : ', rounded down,'} is ${parent}. So ${parent} calls ${place}.` : 'Singer 0 stands at the beginning and has no caller.', { left, right, parent }, { now: [place], ...(place ? { good: [parent], pair: kidsOf(parent, size).filter((x) => x !== place) } : {}) })
        yield draw('end', `The answer is ${parent}, ${kids[0] ?? -1} and ${kids[1] ?? -1}.`, { left, right, parent }, { now: [place], good: [parent, ...kids].filter((x) => x >= 0) })
        return [parent, kids[0] ?? -1, kids[1] ?? -1]
      },
      code: {
        python: `
def caller_and_called(size, place):
    left = 2 * place + 1                                 #@ left
    right = 2 * place + 2                                #@ right
    parent = -1                                          #@ top
    if place > 0:
        parent = (place - 1) // 2                        #@ above
    return [parent, left if left < size else -1, right if right < size else -1]  #@ end
`,
        js: `
function callerAndCalled(size, place) {
  const left = 2 * place + 1;                            //@ left
  const right = 2 * place + 2;                           //@ right
  let parent = -1;                                       //@ top
  if (place > 0) parent = Math.floor((place - 1) / 2);   //@ above
  return [parent, left < size ? left : -1, right < size ? right : -1];   //@ end
}
`,
        java: `
class Solution {
  static long[] callerAndCalled(long size, long place) {
    long left = 2 * place + 1;                           //@ left
    long right = 2 * place + 2;                          //@ right
    long parent = -1;                                    //@ top
    if (place > 0) parent = (place - 1) / 2;             //@ above
    return new long[] {parent, left < size ? left : -1, right < size ? right : -1};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> callerAndCalled(long long size, long long place) {
  long long left = 2 * place + 1;                        //@ left
  long long right = 2 * place + 2;                       //@ right
  long long parent = -1;                                 //@ top
  if (place > 0) parent = (place - 1) / 2;               //@ above
  return {parent, left < size ? left : -1, right < size ? right : -1};   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts as if the first number were 1',
      js: `
function callerAndCalled(size, place) {
  const left = 2 * place, right = 2 * place + 1;
  const parent = place > 0 ? Math.floor(place / 2) : -1;
  return [parent, left < size ? left : -1, right < size ? right : -1];
}
`,
    },
    {
      name: 'Forgets that the list ends',
      js: `
function callerAndCalled(size, place) {
  const parent = place > 0 ? Math.floor((place - 1) / 2) : -1;
  return [parent, 2 * place + 1, 2 * place + 2];
}
`,
    },
    {
      name: 'Takes the second call for granted',
      js: `
function callerAndCalled(size, place) {
  const parent = place > 0 ? Math.floor((place - 1) / 2) : -1;
  const left = 2 * place + 1;
  return left < size ? [parent, left, left + 1] : [parent, -1, -1];
}
`,
    },
    {
      name: 'Lets the top call itself',
      js: `
function callerAndCalled(size, place) {
  const parent = Math.max(0, Math.floor((place - 1) / 2));
  const left = 2 * place + 1, right = 2 * place + 2;
  return [parent, left < size ? left : -1, right < size ? right : -1];
}
`,
    },
    {
      name: 'Halves the number to find the caller',
      js: `
function callerAndCalled(size, place) {
  const parent = place > 0 ? Math.floor(place / 2) : -1;
  const left = 2 * place + 1, right = 2 * place + 2;
  return [parent, left < size ? left : -1, right < size ? right : -1];
}
`,
    },
    {
      name: 'Cuts the numbers to 32 bits',
      js: `
function callerAndCalled(size, place) {
  const parent = place > 0 ? (place - 1) >> 1 : -1;
  const left = (place << 1) + 1, right = left + 1;
  return [parent, left < size ? left : -1, right < size ? right : -1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Formulas for lists that begin at 1', text: 'In many books the top has the number 1, and then the children are `2i` and `2i + 1`. With 0 on top this would make singer 0 call itself. Everything moves by one place.', wrong: 'Counts as if the first number were 1', shows: { size: 10, place: 4 } },
    { title: 'Checking only the first child', text: 'The list can end between two brothers. So each of the two numbers needs its own comparison with `size`.', wrong: 'Takes the second call for granted', shows: { size: 6, place: 2 } },
    { title: 'A caller for the top', text: 'In Java and C++ `(0 - 1) / 2` is 0, because these languages round towards zero. The top would become its own parent, and a loop that climbs up would never end. Ask for place 0 first.', wrong: 'Lets the top call itself', shows: { size: 7, place: 0 } },
    { title: 'Forgetting to take away 1', text: '`i / 2` gives the right caller for odd numbers only. For singer 8 it gives 4, although 7 and 8 are both called by 3.', wrong: 'Halves the number to find the caller', shows: { size: 12, place: 8 } },
    { title: 'Bit operators in JavaScript', text: '`>> 1` and `<< 1` first cut a number down to 32 bits there. From about 1 billion on the doubled number is wrong or even negative. `Math.floor` and a multiplication stay right.' },
  ],
  questions: [
    { q: 'Why does a heap need no pointers?', a: 'The tree of a heap has no gaps, so the number of a place already says where its parent and its children are. An ordinary tree can have any shape, and there each node has to store where its children lie.' },
    { q: 'Is it better to begin with 1?', a: 'It makes the formulas shorter: the children are `2i` and `2i + 1`, the parent is `i / 2`. But place 0 of the list stays empty then, or you have to take away 1 at every access. Most libraries begin with 0.' },
    { q: 'How do I see whether a place has a child at all?', a: 'If `2i + 1` is smaller than `size`. That is so for the first half of the list, rounded down. All places in the second half are leaves.' },
    { q: 'How does it work with three or more children?', a: 'With `d` children for each place they are `d · i + 1` to `d · i + d`, and the parent is `(i - 1) / d`, rounded down. The reason is the same: before the turn of `i`, `d · i` calls have been made.' },
  ],
  related: ['is-this-list-a-heap', 'put-a-value-into-a-heap', 'take-the-smallest-off-a-heap', 'build-a-min-heap', 'level-order-of-a-tree'],
}
