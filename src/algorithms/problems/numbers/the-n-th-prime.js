const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const some = (xs) => (xs.length > 6 ? `${xs.slice(0, 4).join(', ')} and so on` : listed(xs))
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const safeEnd = (n) => (n < 6 ? 11 : Math.floor(n * (Math.log(n) + Math.log(Math.log(n)))))

// The corridor in rows of ten rooms
const corridor = (top, tones = {}) => ({
  rows: range(0, Math.ceil(top / 10)).map((r) => range(r * 10 + 1, Math.min(top, r * 10 + 10) + 1)),
  tone: Object.fromEntries(Object.entries(tones).map(([name, list]) => [name, list.map((x) => [Math.floor((x - 1) / 10), (x - 1) % 10])])),
})
// The guests with their rooms, the last ten of them
function guests(rooms, tone) {
  const from = Math.max(0, rooms.length - 10), cells = rooms.slice(from)
  return { rows: [cells.length ? cells : ['']], top: cells.length ? cells.map((_, i) => String(from + i + 1)) : ['1'], tone: tone && cells.length ? { [tone]: [[0, cells.length - 1]] } : {} }
}

export default {
  rank: 649,
  title: 'The n-th prime',
  known: ['prime number theorem', 'sieve of Eratosthenes'],
  also: ['nth prime number', 'sieve with a safe bound', 'find the 10001st prime', 'upper bound for the n-th prime'],
  level: 'medium',
  tags: ['primes', 'maths'],
  topics: ['sieve'],
  about: 'Which number is the n-th prime? A sieve would find it at once, if only you knew how far it has to go.',

  task: [
    'A very long hotel has the rooms 1, 2, 3 and so on along one corridor. Only the rooms with a prime number look out on the sea. A prime number is above 1, and no smaller number divides it except 1.',
    'These rooms are given out in order: guest 1 gets room 2, guest 2 gets room 3, then come 5, 7 and 11. You get a number `n`. Return the room of guest `n`.',
  ],
  call: {
    name: 'seaViewRoom',
    takes: { n: { type: 'int', label: 'Guest', min: 1, max: 100000, most: 25 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 10 }, out: 29, why: 'The rooms are 2, 3, 5, 7, 11, 13, 17, 19, 23 and 29. The 25 is not one of them, it is 5 · 5.' },
    { in: { n: 1 }, out: 2, why: 'Room 1 has no view of the sea, because 1 is not a prime number.' },
    { in: { n: 5 }, out: 11, why: 'After 2, 3, 5 and 7 comes the 11.' },
    { in: { n: 25 }, out: 97, why: 'Up to 100 there are exactly 25 prime numbers, and 97 is the last one.' },
  ],
  limits: [
    { is: 'Guests from 1 to 100,000', so: 'Guest 100,000 gets room 1,299,709. But nobody tells you that number beforehand, and that is the difficulty.' },
  ],
  hints: [
    'Walk along the corridor and count the rooms with a view. For a single number, how far do you have to test?',
    'Crossing out multiples is much faster, but it needs an end. What can you do when the end you have guessed turns out to be too close?',
    'Up to 100 every 4th number is prime, up to 1,000 about every 6th, up to a million about every 13th. So how far away can guest n be at most?',
  ],
  asks: {
    views: { rooms: { type: 'grid', label: 'the corridor' }, guests: { type: 'grid', label: 'guests, and their rooms' } },
    *steps({ n }) {
      const primes = range(2, 30).filter(isPrime)
      yield { say: 'This is the beginning of the corridor. It goes on and on, and nobody says how far.', vars: { n }, rooms: corridor(40), guests: guests([]) }
      yield { say: 'Room 1 has no view of the sea: 1 is not a prime number.', vars: { n }, rooms: corridor(40, { bad: [1] }), guests: guests([]) }
      yield { say: 'Guest 1 gets room 2, guest 2 gets room 3 and guest 3 gets room 5. The 4 is 2 · 2, so it has no view.', vars: { n }, rooms: corridor(40, { good: [2, 3, 5], bad: [4] }), guests: guests([2, 3, 5]) }
      yield { say: '9 is odd, but it does not count. It is 3 · 3.', vars: { n }, rooms: corridor(40, { good: [2, 3, 5, 7], bad: [9], pair: [3] }), guests: guests([2, 3, 5, 7]) }
      yield { say: 'Guest 10 gets room 29. Return this number, 29.', vars: { n }, rooms: corridor(40, { good: primes }), guests: guests(primes, 'good') }
    },
  },
  cases: [
    { name: 'Second guest', in: { n: 2 } },
    { name: 'Third guest', in: { n: 3 } },
    { name: 'Fourth guest', in: { n: 4 } },
    { name: 'The first guest above five', in: { n: 6 } },
    { name: 'Just behind a square of a prime', in: { n: 31 } },
    { name: 'Guest 168, the last below 1,000', in: { n: 168 } },
    { name: 'Room above ten times the guest', in: { n: 7000 } },
  ],
  large: [1000, 100000],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 25) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'room-after-room',
      name: 'Walk from room to room and count',
      time: 'O(V√V)', space: 'O(1)',
      cost: 'V is the number of the room, 1,299,709 for guest 100,000. Each room on the way is tested with up to √V divisions.',
      growth: false,
      idea: ['Begin at room 2. Test each number for being prime by dividing it by 2, 3, 4 and so on up to its root. If nothing divides it, one more guest has a room. Stop as soon as guest `n` is served.'],
      right: 'No room is left out on the walk, and each prime number raises the count by exactly one. So when the count reaches `n`, the walk stands at the n-th prime number. The end need not be known, because the walk finds it.',
      use: 'For the first few thousand primes. It needs no table and no thought about the end.',
      views: { rooms: { type: 'grid', label: 'the corridor so far' }, guests: { type: 'grid', label: 'guests, and their rooms' } },
      *steps({ n }) {
        const primes = []
        for (let room = 2, last = 1; ; room++) {
          if (!isPrime(room)) continue
          const missed = range(last + 1, room)
          primes.push(room)
          last = room
          yield { at: ['test', 'count'], say: `${missed.length ? `${listed(missed)} can be divided. ` : ''}No number divides ${room}, so guest ${primes.length} gets room ${room}.`, vars: { n, room, guest: primes.length }, rooms: corridor(room, { gone: range(1, room).filter((x) => !primes.includes(x) && !missed.includes(x)), bad: missed, good: primes.slice(0, -1), now: [room] }), guests: guests(primes, 'now') }
          if (primes.length === n) break
        }
        const room = primes.at(-1)
        yield { at: 'end', say: `Guest ${n} has a room, so the walk ends at ${room}. Every number up to it has been tested on its own.`, vars: { n, room, guest: n }, rooms: corridor(room, { gone: range(1, room).filter((x) => !primes.includes(x)), kept: primes.slice(0, -1), good: [room] }), guests: guests(primes, 'good') }
        return room
      },
      code: {
        python: `
def is_prime(x):
    d = 2
    while d * d <= x:
        if x % d == 0:
            return False
        d += 1
    return True

def sea_view_room(n):
    room, guest = 1, 0
    while guest < n:
        room += 1
        if is_prime(room):                   #@ test
            guest += 1                       #@ count
    return room                              #@ end
`,
        js: `
function isPrime(x) {
  for (let d = 2; d * d <= x; d++) {
    if (x % d === 0) return false;
  }
  return true;
}

function seaViewRoom(n) {
  let room = 1, guest = 0;
  while (guest < n) {
    room++;
    if (isPrime(room)) {                     //@ test
      guest++;                               //@ count
    }
  }
  return room;                               //@ end
}
`,
        java: `
class Solution {
  static boolean isPrime(int x) {
    for (int d = 2; d * d <= x; d++) {
      if (x % d == 0) return false;
    }
    return true;
  }

  static int seaViewRoom(int n) {
    int room = 1, guest = 0;
    while (guest < n) {
      room++;
      if (isPrime(room)) {                   //@ test
        guest++;                             //@ count
      }
    }
    return room;                             //@ end
  }
}
`,
        cpp: `
bool isPrime(int x) {
  for (int d = 2; d * d <= x; d++) {
    if (x % d == 0) return false;
  }
  return true;
}

int seaViewRoom(int n) {
  int room = 1, guest = 0;
  while (guest < n) {
    room++;
    if (isPrime(room)) {                     //@ test
      guest++;                               //@ count
    }
  }
  return room;                               //@ end
}
`,
      },
    },
    {
      id: 'guess-and-double',
      name: 'Guess the end, and double it if it is too near',
      time: 'O(V log log V)', space: 'O(V)',
      cost: 'The last end is less than twice V. All ends before it are a half, a quarter, an eighth of it, so together they cost less than the last one.',
      growth: false,
      idea: [
        'Crossing out the multiples of 2, 3, 5 and so on finds all prime numbers up to an end in one go. Only the end is missing. So guess: twice `n` to begin with.',
        'Count what is still standing. If there are fewer than `n` prime numbers, the end was too near. Double it and cross out again from the beginning. If there are enough, take the n-th one.',
      ],
      right: 'The crossing out leaves exactly the prime numbers up to the end. If there are at least `n` of them, the n-th is really the n-th of all, since nothing smaller was missed. And the doubling must come to an end, because there are infinitely many prime numbers.',
      use: 'Whenever a table has to go up to an end that you do not know. It works without any theory about prime numbers.',
      views: { rooms: { type: 'grid', label: 'the corridor up to the guessed end' } },
      *steps({ n }) {
        for (let end = 2 * n; ; end *= 2) {
          const standing = range(0, end + 1).map((x) => x > 1), out = () => range(1, end + 1).filter((x) => !standing[x])
          yield { at: 'guess', say: end === 2 * n ? `Guess that guest ${n} lives in one of the first ${end} rooms, twice as many as there are guests.` : `Double the end to ${end}, and begin again with all rooms.`, vars: { n, end }, rooms: corridor(end, { gone: [1] }) }
          for (let p = 2; p * p <= end; p++) {
            if (!standing[p]) continue
            const hit = range(p, Math.floor(end / p) + 1).map((k) => k * p).filter((x) => standing[x]), old = out()
            for (const x of hit) standing[x] = false
            yield { at: 'cross', say: `${p} is standing, so it is prime. Cross out its multiples${p > 2 ? ' that are left' : ''}: ${some(hit)}.`, vars: { n, end, p }, rooms: corridor(end, { gone: old, bad: hit, now: [p] }) }
          }
          const primes = range(2, end + 1).filter((x) => standing[x]), enough = primes.length >= n
          yield { at: enough ? ['count', 'found'] : 'count', say: enough ? `Now ${primes.length} ${primes.length === 1 ? 'room is' : 'rooms are'} standing, enough for ${n} ${n > 1 ? 'guests' : 'guest'}. Counted from the front, guest ${n} gets room ${primes[n - 1]}.` : `Only ${primes.length} rooms are standing, but there are ${n} guests. The end was too near.`, vars: { n, end, primes: primes.length }, rooms: corridor(end, { gone: out(), [enough ? 'kept' : 'pair']: enough ? primes.filter((_, i) => i !== n - 1) : primes, good: enough ? [primes[n - 1]] : [] }) }
          if (enough) return primes[n - 1]
        }
      },
      code: {
        python: `
def primes_up_to(end):
    standing = [False, False] + [True] * (end - 1)
    p = 2
    while p * p <= end:
        if standing[p]:
            for k in range(p * p, end + 1, p):
                standing[k] = False          #@ cross
        p += 1
    return [x for x in range(2, end + 1) if standing[x]]

def sea_view_room(n):
    end = 2 * n                              #@ guess
    while True:
        primes = primes_up_to(end)
        if len(primes) >= n:                 #@ count
            return primes[n - 1]             #@ found
        end *= 2                             #@ guess
`,
        js: `
function primesUpTo(end) {
  const crossed = new Uint8Array(end + 1), primes = [];
  for (let p = 2; p <= end; p++) {
    if (crossed[p]) continue;
    primes.push(p);
    for (let k = p * p; k <= end; k += p) crossed[k] = 1;   //@ cross
  }
  return primes;
}

function seaViewRoom(n) {
  for (let end = 2 * n; ; end *= 2) {        //@ guess
    const primes = primesUpTo(end);
    if (primes.length >= n) {                //@ count
      return primes[n - 1];                  //@ found
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> primesUpTo(int end) {
    boolean[] crossed = new boolean[end + 1];
    List<Integer> primes = new ArrayList<>();
    for (int p = 2; p <= end; p++) {
      if (crossed[p]) continue;
      primes.add(p);
      for (long k = (long) p * p; k <= end; k += p) crossed[(int) k] = true;   //@ cross
    }
    return primes;
  }

  static int seaViewRoom(int n) {
    for (int end = 2 * n; ; end *= 2) {      //@ guess
      List<Integer> primes = primesUpTo(end);
      if (primes.size() >= n) {              //@ count
        return primes.get(n - 1);            //@ found
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> primesUpTo(int end) {
  vector<bool> crossed(end + 1, false);
  vector<int> primes;
  for (int p = 2; p <= end; p++) {
    if (crossed[p]) continue;
    primes.push_back(p);
    for (long long k = 1LL * p * p; k <= end; k += p) crossed[k] = true;   //@ cross
  }
  return primes;
}

int seaViewRoom(int n) {
  for (int end = 2 * n; ; end *= 2) {        //@ guess
    vector<int> primes = primesUpTo(end);
    if ((int)primes.size() >= n) {           //@ count
      return primes[n - 1];                  //@ found
    }
  }
}
`,
      },
    },
    {
      id: 'cross-out-up-to-a-safe-end',
      name: 'Work out an end that is always far enough',
      time: 'O(V log log V)', space: 'O(V)',
      cost: 'The safe end lies only a few per cent behind V: 7 per cent for guest 100,000. One single round of crossing out is enough.',
      growth: false,
      idea: [
        'Prime numbers get rarer, but slowly. Near 100 the distance from one to the next is about 4.6 on average, near 1,000 about 6.9. That is the natural logarithm: `ln 100` and `ln 1000`.',
        'So guest `n` lives somewhere near `n · ln n`, and there the distance has grown to about `ln(n · ln n)`, which is `ln n + ln ln n`. Take `n` steps of this largest distance. All real steps before were shorter on average, so this end lies behind the room.',
      ],
      right: [
        'That `n · (ln n + ln ln n)` is never too near is no longer a guess: J. Barkley Rosser and Lowell Schoenfeld proved it in 1962 for every `n` from 6 on. For the first five guests the end 11 is written down by hand.',
        'Up to this end the walk meets each prime number in order. When it comes to a number that is still standing, every smaller prime has done its crossing out already. So the n-th standing number is the answer.',
      ],
      use: 'When it has to be fast, or when the table must not become larger than needed.',
      views: { ends: { type: 'grid', label: 'guests, their rooms, and the safe ends' }, rooms: { type: 'grid', label: 'the corridor up to the safe end' } },
      *steps({ n }) {
        const end = safeEnd(n), standing = range(0, end + 1).map((x) => x > 1), primes = [], out = () => range(1, end + 1).filter((x) => !standing[x])
        const ends = (tone) => ({ rows: [[29, 541, 7919], [31, 613, 8840]], left: ['room', 'safe end'], top: ['10', '100', '1000'], tone })
        yield { at: 'end', say: 'The gaps between primes grow slowly and by a rule. So a formula can give an end that always lies a little behind the room.', vars: { n }, ends: ends({ now: [[1, 0], [1, 1], [1, 2]] }), rooms: corridor(end, { gone: [1] }) }
        yield { at: 'end', say: n < 6 ? `For the first five guests the formula is of no use yet. Room 11 is far enough for all of them.` : `${n} steps of ln ${n} + ln ln ${n} = ${(Math.log(n) + Math.log(Math.log(n))).toFixed(2)} each lead to ${end}. The room of guest ${n} cannot lie behind that.`, vars: { n, end }, ends: ends(n === 10 ? { pair: [[1, 0]] } : {}), rooms: corridor(end, { gone: [1], pair: [end] }) }
        for (let p = 2; ; p++) {
          if (!standing[p]) continue
          primes.push(p)
          if (primes.length === n) break
          const hit = p * p > end ? [] : range(p, Math.floor(end / p) + 1).map((k) => k * p).filter((x) => standing[x]), old = out()
          for (const x of hit) standing[x] = false
          yield { at: hit.length ? ['count', 'cross'] : 'count', say: `${p} is standing: guest ${primes.length}. ${hit.length ? `Cross out ${hit.length > 6 ? `its multiples ${some(hit)}` : some(hit)}.` : primes.length > 1 && primes.at(-2) ** 2 > end ? 'Its multiples are gone already.' : `${p} · ${p} is behind the end, so there is nothing left to cross out.`}`, vars: { n, end, p, guest: primes.length }, rooms: corridor(end, { gone: old, bad: hit, kept: primes.slice(0, -1), now: [p] }) }
        }
        const room = primes.at(-1)
        yield { at: ['count', 'found'], say: `${room} is standing: guest ${n}, and the search is over.${n > 5 ? ` ${end - room} of the ${end} rooms ${end - room === 1 ? 'was' : 'were'} not needed.` : ''}`, vars: { n, end, p: room, guest: n }, rooms: corridor(end, { gone: out(), kept: primes.slice(0, -1), good: [room] }) }
        return room
      },
      code: {
        python: `
from math import log

def sea_view_room(n):
    end = 11 if n < 6 else int(n * (log(n) + log(log(n))))   #@ end
    crossed = [False] * (end + 1)
    guest = 0
    for p in range(2, end + 1):
        if crossed[p]:
            continue
        guest += 1                           #@ count
        if guest == n:
            return p                         #@ found
        for k in range(p * p, end + 1, p):
            crossed[k] = True                #@ cross
`,
        js: `
function seaViewRoom(n) {
  const wide = Math.log(n) + Math.log(Math.log(n));
  const end = n < 6 ? 11 : Math.floor(n * wide);   //@ end
  const crossed = new Uint8Array(end + 1);
  let guest = 0;
  for (let p = 2; p <= end; p++) {
    if (crossed[p]) continue;
    guest++;                                 //@ count
    if (guest === n) return p;               //@ found
    for (let k = p * p; k <= end; k += p) crossed[k] = 1;   //@ cross
  }
}
`,
        java: `
class Solution {
  static int seaViewRoom(int n) {
    double wide = Math.log(n) + Math.log(Math.log(n));
    int end = n < 6 ? 11 : (int) (n * wide);   //@ end
    boolean[] crossed = new boolean[end + 1];
    int guest = 0;
    for (int p = 2; p <= end; p++) {
      if (crossed[p]) continue;
      guest++;                               //@ count
      if (guest == n) return p;              //@ found
      for (long k = (long) p * p; k <= end; k += p) crossed[(int) k] = true;   //@ cross
    }
    return -1;
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

int seaViewRoom(int n) {
  double wide = log(n) + log(log(n));
  int end = n < 6 ? 11 : (int)(n * wide);    //@ end
  vector<bool> crossed(end + 1, false);
  int guest = 0;
  for (int p = 2; p <= end; p++) {
    if (crossed[p]) continue;
    guest++;                                 //@ count
    if (guest == n) return p;                //@ found
    for (long long k = 1LL * p * p; k <= end; k += p) crossed[k] = true;   //@ cross
  }
  return -1;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every neighbour of a multiple of 6 for a prime',
      js: `
function seaViewRoom(n) {
  if (n < 3) return n + 1;
  let count = 2;
  for (let room = 5; ; room++) if ((room % 6 === 1 || room % 6 === 5) && ++count === n) return room;
}
`,
    },
    {
      name: 'Never tries the root itself',
      js: `
function seaViewRoom(n) {
  let room = 1, count = 0;
  while (count < n) {
    room++;
    let prime = true;
    for (let d = 2; d * d < room && prime; d++) if (room % d === 0) prime = false;
    if (prime) count++;
  }
  return room;
}
`,
    },
    {
      name: 'Hopes that ten times n is always far enough',
      js: `
function seaViewRoom(n) {
  const end = 10 * n, crossed = new Uint8Array(end + 1), primes = [];
  for (let p = 2; p <= end; p++) {
    if (crossed[p]) continue;
    primes.push(p);
    for (let k = p * p; k <= end; k += p) crossed[k] = 1;
  }
  return primes[n - 1] ?? primes.at(-1);
}
`,
    },
    {
      name: 'Uses the formula for the first five guests too',
      js: `
function seaViewRoom(n) {
  const end = Math.max(2, Math.floor(n * (Math.log(n) + Math.log(Math.log(n)))) || 2), crossed = new Uint8Array(end + 1), primes = [];
  for (let p = 2; p <= end; p++) {
    if (crossed[p]) continue;
    primes.push(p);
    for (let k = p * p; k <= end; k += p) crossed[k] = 1;
  }
  return primes[n - 1] ?? -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the neighbours of 6, 12, 18 …', text: 'From 5 on every prime stands beside a multiple of 6. But not every such number is prime: 25 stands beside 24 and is 5 · 5. The rule only says which numbers are worth a test.', wrong: 'Takes every neighbour of a multiple of 6 for a prime', shows: { n: 10 } },
    { title: 'An end that is far enough only at first', text: 'With `10 * n` rooms everything looks right for a long time. But the gaps keep growing, and guest 6,455 is the first one whose room lies behind this end. No fixed factor works for ever.' },
    { title: 'Using the formula for small n', text: '`ln ln 1` does not exist, and for guest 5 the formula says 10, but the room is 11. It is proved only from 6 on, so the first five need an end of their own.', wrong: 'Uses the formula for the first five guests too', shows: { n: 5 } },
    { title: 'Stopping the test before the root', text: 'If the divisors go only up to below the root, 4 and 9 and 25 look prime. Guest 3 then gets room 4.', wrong: 'Never tries the root itself', shows: { n: 3 } },
    { title: 'Counting the places from 0', text: 'In a list of the primes the first one stands at place 0. So guest `n` stands at place `n - 1`, and `primes[n]` is the room of the next guest.' },
    { title: 'A square that does not fit', text: 'Room numbers go beyond a million, and their squares beyond a trillion. In Java and C++ `p * p` needs a 64-bit number, or the crossing out begins at a place below 0.' },
  ],
  questions: [
    { q: 'Is there a formula for the n-th prime?', a: 'None that would help. There are formulas, but working them out takes longer than crossing out. What exists are good estimates: for guest 100,000 the rule `n · ln n` gives 1,151,293, and the true room is 1,299,709.' },
    { q: 'Why does the doubling not cost much more?', a: 'If the last end is 1,600,000, the ones before were 800,000, 400,000 and 200,000. Together that is 1,400,000, still less than the last one. So even the repeated work costs less than double.' },
    { q: 'Why not begin with a huge end right away?', a: 'You could cross out up to ten million every time. But then even guest 1 waits for ten million rooms, and guest 1,000,000 with room 15,485,863 still finds no bed. An end that grows with `n` is right for both.' },
    { q: 'Do the prime numbers ever stop?', a: 'No. Take any list of primes, multiply them all and add 1. None of them divides the result, because each leaves the rest 1. So there is always a prime that is missing in the list. Euclid wrote this down over 2,000 years ago.' },
  ],
  related: ['all-primes-up-to-n', 'how-many-primes-in-each-range', 'primes-in-a-far-away-range'],
}
