const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const nth = (k) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`
/** Who leaves, one after the other. For the pictures of small rings only. */
const order = (n, k) => {
  const ring = range(1, n + 1), out = []
  let at = 0
  while (ring.length > 1) { at = (at + k - 1) % ring.length; out.push(...ring.splice(at, 1)) }
  return out
}

export default {
  rank: 9022,
  title: 'Last in a ring of a billion people',
  known: ['Josephus problem'],
  also: ['josephus problem for large n', 'josephus in k log n', 'last person standing in a huge circle'],
  level: 'hard',
  sections: ['numbers'],
  parts: { 'linked-lists': 'rings' },
  tags: ['maths', 'remainders', 'recursion'],
  topics: ['linked-lists'],
  about: 'Every k-th player of a ring is out until one is left. The ring is so large that not even one step for each player is allowed.',

  task: [
    'A game show runs on the internet, and the whole world may join. On the screen `n` players stand in a ring, with the numbers 1 to `n`. A light goes round and counts the players, beginning with player 1.',
    'Every `k`-th player whom the light counts is out at once. The count begins again at 1 with the next player who is still there, round after round, until one player is left. Return the number of this player.',
    '`n` can be a million billions, far more than a program can count in a second. `k` is 1,000 at most.',
  ],
  call: {
    name: 'lastPlayer',
    takes: {
      n: { type: 'long', label: 'Players', min: 1, max: 1000000000000000, most: 12 },
      k: { type: 'int', label: 'Every how many', min: 1, max: 1000, most: 99 },
    },
    gives: 'long',
  },
  examples: [
    { in: { n: 11, k: 3 }, out: 7, why: 'Out are 3, 6 and 9 in the first round, then 1, 5, 10, 4, 11, 8 and 2. Player 7 is left.' },
    { in: { n: 5, k: 9 }, out: 2, why: 'The light goes round almost twice before it has counted to 9, and stops at player 4. Then 5, 3 and 1 are out.' },
    { in: { n: 12, k: 1 }, out: 12, why: 'Every player counted is out at once, in the order 1, 2, 3 and so on. The last one is player 12.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000,000,000 players', so: 'Even one step for each player would take days. Numbers of this size need 64 bits, and JavaScript still holds them exactly.' },
    { is: '`k` from 1 to 1,000', so: 'A few thousand steps for every possible remainder are fine, so the way may depend on `k`.' },
  ],
  hints: [
    'Suppose you know the place of the winner in a ring of n − 1 players. Where is that place in a ring of n, in which one player has left and the count goes on behind them?',
    'From one size to the next the place moves on by `k`, and now and then it runs over the end of the ring. How often does that happen when the ring is a million times larger than `k`?',
    'Between two such moments nothing has to be decided. Work out how many sizes go by until the place runs over the end, and take them all in one jump.',
  ],
  asks: {
    views: { ring: { type: 'row', label: 'the players, after the last one comes the first', index: false }, out: { type: 'row', label: 'out, in this order', index: false } },
    *steps({ n, k }) {
      const gone = order(n, k), all = range(1, n + 1)
      const draw = (say, m, tone = {}) => ({ say, ring: { cells: all, tone: { gone: gone.slice(0, m).map((x) => x - 1), ...tone } }, out: { cells: gone.slice(0, m) } })
      yield draw(`${n} players stand in a ring. The light counts to ${k} again and again.`, 0)
      yield draw('1, 2, 3: player 3 is out. The next count begins with player 4.', 1, { now: [3] })
      yield draw('In the first round 6 and 9 follow. Players 10 and 11 are counted as 1 and 2.', 3, { now: [9, 10] })
      yield draw('Then the light is at the front again. Player 1 is counted as 3 and is out.', 4)
      yield draw('Next the light counts 2, 4 and 5, because player 3 is no longer there. So player 5 is out.', 5, { now: [1, 3] })
      yield draw('In the end player 7 is left.', gone.length, { good: [6] })
    },
  },
  hidden: [
    { name: 'One player', in: { n: 1, k: 1000 }, breaks: 'A game that is played although nobody has to leave. The only player has won.' },
    { name: 'Two players, an even count', in: { n: 2, k: 1000 }, breaks: 'Taking the wrong side of two. The light ends on player 2, so player 1 is left.', catches: ['Goes on with the one who is out'] },
    { name: 'Every second one', in: { n: 10, k: 2 }, breaks: 'A last jump that does not stop at n. The next wrap would come only behind a larger ring.', catches: ['Jumps past the last ring'] },
    { name: 'The place at the very end', in: { n: 13, k: 3 }, breaks: 'One size too many in a jump. In a ring of 13 the winner stands at the last place, and the next size begins at the front.', catches: ['Jumps one size too far'] },
    { name: 'Far more words than players', in: { n: 7, k: 999 }, breaks: 'Taking away the size once instead of taking the remainder. The light goes round 142 times before one player is out.', catches: ['Subtracts the size only once'] },
    { name: 'As many players as the count', in: { n: 1000, k: 1000 }, breaks: 'A border between two ways of calculating that is off by one. In the first round exactly one player is out.' },
    { name: 'Just behind a power of two', in: { n: 65537, k: 2 }, breaks: 'A jump that lands behind the end. For every second one the winner begins anew at 1 with each power of two.', catches: ['Jumps one size too far'] },
    { name: 'Each one is out', size: 1000000000000000, make: (r, n) => ({ n, k: 1 }), want: ({ n }) => n, breaks: 'Dividing by k − 1, which is 0 here. Or adding 1 a million billion times.', catches: ['one-size-at-a-time'] },
    { name: 'A billion players', size: 1000000000, make: (r, n) => ({ n, k: 7 }), breaks: 'One step for each size. That makes a billion divisions.', catches: ['one-size-at-a-time'] },
    { name: 'More than 32 bits', size: 6000000000, make: (r, n) => ({ n, k: 12 }), breaks: 'Whole numbers with 32 bits. They end a little above 2 billion, and there are 6 billion players.', catches: ['one-size-at-a-time', 'Calculates with 32 bits'] },
    { name: 'Largest ring, every second one', size: 1000000000000000, make: (r, n) => ({ n, k: 2 }), want: ({ n }) => 2 * (n - 2 ** Math.floor(Math.log2(n))) + 1, breaks: 'Jumps that are too long or too short. Every size up to a power of two belongs to one jump, and the last one ends in the middle.', catches: ['one-size-at-a-time', 'Jumps past the last ring', 'Jumps one size too far', 'Calculates with 32 bits'] },
    { name: 'Largest ring, longest count', size: 1000000000000000, make: (r, n) => ({ n, k: 1000 }), breaks: 'A recursion with one call for each round. 27,000 rounds lie between this ring and one with fewer than 1,000 players.', catches: ['one-size-at-a-time', 'Goes on with the one who is out', 'Calculates with 32 bits'] },
    { name: 'Almost the largest ring', size: 999999999999989, make: (r, n) => ({ n, k: 641 }), breaks: 'Calculating with fractions that are rounded. One place wrong in an early ring is a wrong player at the end.', catches: ['one-size-at-a-time', 'Jumps one size too far'] },
  ],
  random: (r, n = r.int(1, 12)) => ({ n, k: r.int(1, r.chance(0.5) ? 4 : 30) }),
  worst: (n) => ({ n, k: 3 }),

  approaches: [
    {
      id: 'one-size-at-a-time',
      name: 'From one ring to the next larger one',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one remainder for each size from 2 to n. A million players take a moment, a million billions would take months.',
      idea: [
        'Begin at the end of the game: in a ring of one player the winner stands at place 0, counted from 0. Now make the ring larger by one player at a time.',
        'In a ring of `size` players the first one out stands at place k − 1. The next count begins behind them, at place k, and from there on it is the game with one player fewer. So the winner of the smaller ring stands `k` places farther on in the larger one. If that is beyond the end, go on from the front: that is the remainder by `size`.',
      ],
      right: 'After the first player is out, the others stand in a ring with one player fewer, and the count begins at place k. Who stands at place p of that ring stands at place p + k of the larger one. Both games go on in the same way, so they have the same winner. Starting with the ring of one, every size is right because the one before it was.',
      use: 'For up to some million players, and as the base of both faster ways.',
      views: { ring: { type: 'row', label: 'the ring of this size, the winner is lit', index: false } },
      *steps({ n, k }) {
        let place = 0
        const draw = (at, say, size, tone) => ({ at, say, vars: { place }, ring: { cells: range(1, size + 1), tone } })
        yield draw('begin', 'One player is left, at place 0, counted from 0.', 1, { good: [0] })
        for (let size = 2; size <= n; size++) {
          const old = place, sum = place + k
          place = sum % size
          yield draw('shift', `${size} players: ${old} + ${k} = ${sum}. ${sum < size ? 'That place exists.' : `The ring ends before that. The remainder by ${size} is ${place}.`}`, size, { [sum < size ? 'good' : 'now']: [place] })
        }
        yield draw('end', `The ring is complete. Place ${place}, counted from 0, is player ${place + 1}.`, n, { good: [place] })
        return place + 1
      },
      code: {
        python: `
def last_player(n, k):
    place = 0                             #@ begin
    for size in range(2, n + 1):
        place = (place + k) % size        #@ shift
    return place + 1                      #@ end
`,
        js: `
function lastPlayer(n, k) {
  let place = 0;                          //@ begin
  for (let size = 2; size <= n; size++) {
    place = (place + k) % size;           //@ shift
  }
  return place + 1;                       //@ end
}
`,
        java: `
class Solution {
  static long lastPlayer(long n, int k) {
    long place = 0;                       //@ begin
    for (long size = 2; size <= n; size++) {
      place = (place + k) % size;         //@ shift
    }
    return place + 1;                     //@ end
  }
}
`,
        cpp: `
long long lastPlayer(long long n, int k) {
  long long place = 0;                    //@ begin
  for (long long size = 2; size <= n; size++) {
    place = (place + k) % size;           //@ shift
  }
  return place + 1;                       //@ end
}
`,
      },
    },
    {
      id: 'jump-over-quiet-sizes',
      name: 'Jump until the place runs over the end',
      time: 'O(k log n)', space: 'O(1)',
      growth: false,
      cost: 'Each time the place runs over the end, the ring has grown by about one part in k − 1. For k = 1,000 and the largest n these are about 35,000 jumps, for k = 2 only 50.',
      idea: [
        'While the ring is much larger than `k`, the remainder does nothing most of the time: the place moves on by `k`, the ring grows by 1, and the winner comes closer to the end by k − 1 places.',
        'So calculate how many sizes go by before the place runs over the end. Free places behind the winner are size − place − 1, and each size uses up k − 1 of them. Take all these sizes at once: `place` grows by `k` for each. If there is not even one quiet size, take a single step with the remainder. The last jump must not go beyond `n`.',
      ],
      right: 'During a jump of q sizes the place stays below the size of the ring, because q · (k − 1) is at most the number of free places. So no remainder would change anything, and q single steps give the same as one step of q · k. When q is 0, the single step is the one from the slow way. Every size is either stepped on or jumped over in this way, and so the last place is right.',
      use: 'The best choice for small k and a huge n. It needs three numbers and no list.',
      views: { ring: { type: 'row', label: 'the ring of this size, the winner is lit', index: false } },
      *steps({ n, k }) {
        let size = 1, place = 0
        const draw = (at, say, tone, vars = { size, place }) => ({ at, say, vars, ring: { cells: range(1, size + 1), tone } })
        if (k === 1) {
          size = n
          yield draw('one', 'With k = 1 every player is out as soon as the light comes.', { now: range(0, n) }, {})
          yield draw('one', 'They leave in the order of their numbers.', { kept: range(0, n - 1) }, {})
          yield draw('one', `So player ${n} is the last one.`, { good: [n - 1] }, {})
          yield draw([], 'No ring has to be calculated.', { good: [n - 1] }, {})
          return n
        }
        yield draw('begin', 'A ring of one player. The winner stands at place 0, counted from 0.', { good: [0] })
        while (size < n) {
          const free = size - place - 1, could = Math.floor(free / (k - 1)), quiet = Math.min(could, n - size)
          if (quiet === 0) {
            const sum = place + k
            size++
            place = sum % size
            yield draw('wrap', `${free === 0 ? 'No place is' : free === 1 ? 'Only 1 place is' : `Only ${free} places are`} free behind the winner, and ${k - 1} would be needed. Ring of ${size}: ${sum} % ${size} = ${place}.`, { now: [place] })
          } else {
            const from = size
            size += quiet
            place += quiet * k
            yield draw('jump', `${free === 1 ? '1 place is' : `${free} places are`} free behind the winner, enough for ${some(could, 'size')}${could > quiet ? `, and only ${quiet} ${quiet === 1 ? 'is' : 'are'} missing` : ''}. Go from ${from} to ${size} at once: ${place - quiet * k} + ${quiet} · ${k} = ${place}.`, { pair: [place - quiet * k], good: [place] })
          }
        }
        yield draw('end', `The ring has all ${some(n, 'player')}. Place ${place}, counted from 0, is player ${place + 1}.`, { good: [place] })
        return place + 1
      },
      code: {
        python: `
def last_player(n, k):
    if k == 1:
        return n                                     #@ one
    size, place = 1, 0                               #@ begin
    while size < n:
        quiet = min((size - place - 1) // (k - 1), n - size)
        if quiet == 0:
            size += 1                                #@ wrap
            place = (place + k) % size               #@ wrap
        else:
            size += quiet                            #@ jump
            place += quiet * k                       #@ jump
    return place + 1                                 #@ end
`,
        js: `
function lastPlayer(n, k) {
  if (k === 1) return n;                             //@ one
  let size = 1, place = 0;                           //@ begin
  while (size < n) {
    const quiet = Math.min(Math.floor((size - place - 1) / (k - 1)), n - size);
    if (quiet === 0) {
      size++;                                        //@ wrap
      place = (place + k) % size;                    //@ wrap
    } else {
      size += quiet;                                 //@ jump
      place += quiet * k;                            //@ jump
    }
  }
  return place + 1;                                  //@ end
}
`,
        java: `
class Solution {
  static long lastPlayer(long n, int k) {
    if (k == 1) return n;                            //@ one
    long size = 1, place = 0;                        //@ begin
    while (size < n) {
      long quiet = Math.min((size - place - 1) / (k - 1), n - size);
      if (quiet == 0) {
        size++;                                      //@ wrap
        place = (place + k) % size;                  //@ wrap
      } else {
        size += quiet;                               //@ jump
        place += quiet * k;                          //@ jump
      }
    }
    return place + 1;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long lastPlayer(long long n, int k) {
  if (k == 1) return n;                              //@ one
  long long size = 1, place = 0;                     //@ begin
  while (size < n) {
    long long quiet = min((size - place - 1) / (k - 1), n - size);
    if (quiet == 0) {
      size++;                                        //@ wrap
      place = (place + k) % size;                    //@ wrap
    } else {
      size += quiet;                                 //@ jump
      place += quiet * k;                            //@ jump
    }
  }
  return place + 1;                                  //@ end
}
`,
      },
    },
    {
      id: 'whole-rounds',
      name: 'Take a whole round at once',
      time: 'O(k log n)', space: 'O(k log n)',
      growth: false,
      cost: 'A round takes away one player in k. So about k · ln(n / k) rounds are left until fewer than k players stand there, 27,000 in the worst case. Their sizes are kept on a stack.',
      idea: [
        'In one round every `k`-th player is out, all in one go: that leaves size − size / k players. Write down the sizes until the ring has fewer than `k` players. For this small ring the slow way is fast enough.',
        'Then go back from ring to ring. The smaller ring begins with the few players behind the last one who was out. Whoever stands among them had a place at the very end before. All others stood at the front, where every `k`-th place was taken out. So add one place for every k − 1 players in front.',
      ],
      right: 'The round takes out the places k − 1, 2k − 1 and so on, counted from 0. Behind the last of them are `rest` = size % k players, and there the next count begins. So places 0 to rest − 1 of the smaller ring are the last ones of the larger ring. Behind them come the players from the front in groups of k − 1, each group followed by a gap, and that is what the division counts.',
      use: 'When you think from the game and not from the formula. The same idea, written as a recursion, is short but too deep for most languages.',
      views: { ring: { type: 'row', label: 'the ring, numbered anew in each round', index: false }, sizes: { type: 'stack', label: 'sizes of the larger rings' } },
      *steps({ n, k }) {
        const sizes = []
        let left = n, place = 0
        const draw = (at, say, size, tone, vars = {}) => ({ at, say, vars, ring: { cells: range(1, size + 1), tone }, sizes: { cells: [...sizes] } })
        if (k === 1) {
          yield draw('one', 'With k = 1 a single round takes everybody out.', n, { now: range(0, n) })
          yield draw('one', 'The players leave from 1 to n.', n, { kept: range(0, n - 1) })
          yield draw('one', `The last of them is player ${n}.`, n, { good: [n - 1] })
          yield draw([], 'So there are no rounds to go back through.', n, { good: [n - 1] })
          return n
        }
        while (left >= k) {
          const size = left, goes = Math.floor(size / k)
          sizes.push(size)
          left -= goes
          yield draw('round', `${size} players: this round puts ${goes === 1 ? 'one' : goes} out. ${left} go on, beginning with ${size % k ? `the ${size % k === 1 ? 'one' : size % k} at the end` : 'the first'}.`, size, { gone: range(1, goes + 1).map((i) => i * k - 1), now: range(size - (size % k), size) }, { left })
        }
        yield draw([], `Only ${some(left, 'player is', 'players are')} left, fewer than ${k}. Here single steps are quick.`, left, {}, { left })
        for (let size = 2; size <= left; size++) {
          const old = place
          place = (place + k) % size
          yield draw('small', `Ring of ${size}: (${old} + ${k}) % ${size} = ${place}.`, size, { good: [place] }, { left, place })
        }
        while (sizes.length) {
          const size = sizes.pop(), rest = size % k, old = place
          if (place < rest) {
            place += size - rest
            yield draw('rest', `Back to ${size}: place ${old}, counted from 0, was one of the ${rest} at the end. That is place ${place} here.`, size, { good: [place] }, { place })
          } else {
            const x = place - rest
            place = x + Math.floor(x / (k - 1))
            yield draw('back', x < k - 1 ? `Back to ${size}: the winner stands before the first gap${rest ? `. Without the ${rest} from the end that is` : ', so nothing changes:'} place ${place}, counted from 0.` : `Back to ${size}: ${x} who went on stand before the winner, in groups of ${k - 1}. With ${some(place - x, 'gap')} that is place ${place}, counted from 0.`, size, { good: [place], gone: range(1, Math.floor(size / k) + 1).map((i) => i * k - 1) }, { place })
          }
        }
        yield draw('end', `In the full ring this is player ${place + 1}.`, n, { good: [place] }, { place })
        return place + 1
      },
      code: {
        python: `
def last_player(n, k):
    if k == 1:
        return n                               #@ one
    sizes, left = [], n
    while left >= k:
        sizes.append(left)                     #@ round
        left -= left // k                      #@ round
    place = 0
    for size in range(2, left + 1):
        place = (place + k) % size             #@ small
    while sizes:
        size = sizes.pop()
        rest = size % k
        if place < rest:
            place += size - rest               #@ rest
        else:
            place -= rest                      #@ back
            place += place // (k - 1)          #@ back
    return place + 1                           #@ end
`,
        js: `
function lastPlayer(n, k) {
  if (k === 1) return n;                       //@ one
  const sizes = [];
  let left = n;
  while (left >= k) {
    sizes.push(left);                          //@ round
    left -= Math.floor(left / k);              //@ round
  }
  let place = 0;
  for (let size = 2; size <= left; size++) {
    place = (place + k) % size;                //@ small
  }
  while (sizes.length) {
    const size = sizes.pop(), rest = size % k;
    if (place < rest) {
      place += size - rest;                    //@ rest
    } else {
      place -= rest;                           //@ back
      place += Math.floor(place / (k - 1));    //@ back
    }
  }
  return place + 1;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long lastPlayer(long n, int k) {
    if (k == 1) return n;                      //@ one
    Deque<Long> sizes = new ArrayDeque<>();
    long left = n;
    while (left >= k) {
      sizes.push(left);                        //@ round
      left -= left / k;                        //@ round
    }
    long place = 0;
    for (long size = 2; size <= left; size++) {
      place = (place + k) % size;              //@ small
    }
    while (!sizes.isEmpty()) {
      long size = sizes.pop(), rest = size % k;
      if (place < rest) {
        place += size - rest;                  //@ rest
      } else {
        place -= rest;                         //@ back
        place += place / (k - 1);              //@ back
      }
    }
    return place + 1;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long lastPlayer(long long n, int k) {
  if (k == 1) return n;                        //@ one
  vector<long long> sizes;
  long long left = n;
  while (left >= k) {
    sizes.push_back(left);                     //@ round
    left -= left / k;                          //@ round
  }
  long long place = 0;
  for (long long size = 2; size <= left; size++) {
    place = (place + k) % size;                //@ small
  }
  while (!sizes.empty()) {
    long long size = sizes.back(), rest = size % k;
    sizes.pop_back();
    if (place < rest) {
      place += size - rest;                    //@ rest
    } else {
      place -= rest;                           //@ back
      place += place / (k - 1);                //@ back
    }
  }
  return place + 1;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on with the one who is out',
      js: `
function lastPlayer(n, k) {
  if (k === 1) return n;
  let size = 1, place = 0;
  const step = k - 1;
  while (size < n) {
    const quiet = step === 1 ? n - size : Math.min(Math.floor((size - place - 1) / (step - 1)), n - size);
    if (quiet === 0) { size++; place = (place + step) % size; }
    else { size += quiet; place += quiet * step; }
  }
  return place + 1;
}
`,
    },

    {
      name: 'Jumps past the last ring',
      js: `
function lastPlayer(n, k) {
  if (k === 1) return n;
  let size = 1, place = 0;
  while (size < n) {
    const quiet = Math.floor((size - place - 1) / (k - 1));
    if (quiet === 0) { size++; place = (place + k) % size; }
    else { size += quiet; place += quiet * k; }
  }
  return place + 1;
}
`,
    },
    {
      name: 'Jumps one size too far',
      js: `
function lastPlayer(n, k) {
  if (k === 1) return n;
  let size = 1, place = 0;
  while (size < n) {
    const quiet = Math.min(Math.floor((size - place) / (k - 1)), n - size);
    if (quiet === 0) { size++; place = (place + k) % size; }
    else { size += quiet; place += quiet * k; }
  }
  return place + 1;
}
`,
    },
    {
      name: 'Subtracts the size only once',
      js: `
function lastPlayer(n, k) {
  if (k === 1) return n;
  let size = 1, place = 0;
  while (size < n) {
    const quiet = Math.min(Math.floor((size - place - 1) / (k - 1)), n - size);
    if (quiet > 0) { size += quiet; place += quiet * k; continue; }
    size++;
    place += k;
    if (place >= size) place -= size;
  }
  return place + 1;
}
`,
    },
    {
      name: 'Calculates with 32 bits',
      js: `
function lastPlayer(n, k) {
  if (k === 1) return n;
  let size = 1, place = 0;
  while (size < n) {
    const quiet = Math.min(Math.floor((size - place - 1) / (k - 1)), n - size);
    if (quiet === 0) { size++; place = (place + k) % size; }
    else { size += quiet; place = place + quiet * k | 0; }
  }
  return place + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'A step of k − 1 instead of k', text: 'The one who is out stands at place k − 1, counted from 0. But the next count begins one place behind, at place `k`. So the smaller ring is moved by `k` places, and a step of k − 1 would count the one who has just left again.', wrong: 'Goes on with the one who is out', shows: { n: 4, k: 2 } },
    { title: 'A last jump without a limit', text: 'The jump is as long as the free places allow, and that can be far beyond `n`. Then you get the winner of a larger ring. Cut the last jump at n − size.', wrong: 'Jumps past the last ring', shows: { n: 6, k: 2 } },
    { title: 'Free places counted with the winner', text: 'Behind place `p` in a ring of `size` are size − p − 1 places, not size − p. With one too many, the place can end up exactly at the end of the ring, where nobody stands.', wrong: 'Jumps one size too far', shows: { n: 4, k: 2 } },
    { title: 'Wrapping only once', text: 'In a large ring the place runs over the end by a few places, and one subtraction would do. In the small rings at the beginning `k` is many times larger than the size. There only the remainder is right.', wrong: 'Subtracts the size only once', shows: { n: 3, k: 7 } },
  ],
  questions: [
    { q: 'Why does the ring grow so fast during the jumps?', a: 'Behind the winner are up to size places, and each new size uses up k − 1 of them. So a jump covers about size / (k − 1) sizes. The ring grows by the same share each time, like money with interest, and so a few jumps for each doubling are enough.' },
    { q: 'What if k were as large as n?', a: 'Then nearly every size runs over the end, and there is nothing to jump over. Both ways would need as many steps as there are players. No quick way for two huge numbers is known.' },
    { q: 'Can I write the rounds as a recursion?', a: 'Yes, and it takes only a few lines. But with k = 1,000 and the largest ring there are about 27,000 calls inside each other. Python stops at 1,000, and other languages may run out of space for calls.' },
    { q: 'Why does JavaScript get by without BigInt?', a: 'Its numbers hold whole numbers exactly up to about 9 million billions. The largest ring has 1 million billions, and no result on the way is much larger: the jump is cut before `place` can leave the ring.' },
  ],
  related: ['last-one-in-the-counting-ring', 'remainder-of-sums-and-products'],
}
