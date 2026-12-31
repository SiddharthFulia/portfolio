const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const divisor = (x) => { if (x < 2) return 1; for (let d = 2; d * d <= x; d++) if (x % d === 0) return d; return 0 }
const isPrime = (x) => divisor(x) === 0
const lightest = (load) => { let p = 2; while (!isPrime(p) || !isPrime(load - p)) p++; return p }
const triesFor = (load) => range(2, lightest(load) + 1).filter(isPrime)
// "4 is not prime. " in front of a try that jumps over a number
const jumped = (p, before) => { const out = range((before ?? 1) + 1, p); return out.length ? `${listed(out)} ${out.length > 1 ? 'are' : 'is'} not prime. ` : '' }

// The loads with the two weights that balance them, as far as they are known
const scales = (loads, light, tone = {}, [now, p] = []) => ({ rows: loads.map((load, i) => (light[i] ? [light[i], load - light[i]] : i === now ? [p, load - p] : ['', ''])), top: ['light', 'heavy'], left: loads.map(String), tone })
// The numbers from 1 on in rows of ten. Of a long list only the rows with the light and with the heavy weights are drawn
function board(top, load, tones = {}) {
  const lines = Math.ceil(top / 10), first = Math.floor((load - 1) / 10)
  const shown = range(0, lines).filter((r) => lines <= 10 || r < 3 || (r > first - 3 && r <= first)), rows = shown.map((r) => range(r * 10 + 1, Math.min(top, r * 10 + 10) + 1))
  const tone = Object.fromEntries(Object.entries(tones).map(([name, list]) => [name, list.map((x) => [shown.indexOf(Math.floor((x - 1) / 10)), (x - 1) % 10]).filter(([r]) => r >= 0)]))
  return { rows, tone }
}

export default {
  rank: 648,
  title: 'An even number as two primes',
  known: ["Goldbach's conjecture"],
  also: ['goldbach', 'sum of two primes', 'write an even number as a sum of two prime numbers'],
  level: 'easy',
  tags: ['primes', 'maths'],
  topics: ['sieve'],
  about: 'Balance even loads with two weights that are both prime numbers, the first one as light as possible.',

  task: [
    'A shop has an old pair of scales. Its weights weigh 2, 3, 5, 7, 11, 13 grams and so on, always a prime number: a number above 1 that no smaller number except 1 divides. There are at least two weights of each kind.',
    '`loads` is a list of even numbers from 4 on. Each load is balanced by exactly two weights. Often several pairs would do. Take the pair in which one weight is as light as possible, and return this lighter weight for each load. The heavier one is what is missing.',
    'There is a pair for every load in this task.',
  ],
  call: {
    name: 'lighterWeights',
    takes: { loads: { type: 'int[]', label: 'Loads', min: 4, max: 1000000, least: 1, upTo: 20000, most: 5 } },
    gives: 'int[]',
    valid: ({ loads }) => (loads.some((x) => x % 2) ? 'Loads: only even numbers.' : undefined),
  },
  examples: [
    { in: { loads: [38, 10, 28] }, out: [7, 3, 5], why: '38 is 7 + 31. It is 19 + 19 as well, but 7 is lighter. 10 is 3 + 7, and 28 is 5 + 23.' },
    { in: { loads: [4] }, out: [2], why: '2 + 2. This is the only load that needs the weight of 2 grams.' },
    { in: { loads: [98, 8] }, out: [19, 3], why: 'With 3, 5, 7, 11, 13 or 17 grams on one side, the other side of 98 is never prime. 19 + 79 is the first pair that works.' },
  ],
  limits: [
    { is: '1 to 20,000 loads', so: 'Many loads need the same primes. What you have found out for one load should help with the next.' },
    { is: 'Loads from 4 to 1,000,000', so: 'Crossing out everything that is not prime up to a million takes 2.1 million steps, and that only once.' },
  ],
  hints: [
    'Put a weight of 3 grams on one side of the sum. What does the other weight have to be? So how many numbers do you really have to choose?',
    'Begin with the lightest weight and go up. The first pair in which both numbers are prime is the answer.',
    'Whether 31 is prime does not change from load to load. Can you find out for all numbers at once, before you look at the first load?',
  ],
  asks: {
    views: { weights: { type: 'set', label: 'the weights, in grams' }, pans: { type: 'grid', label: 'the loads, and their two weights' } },
    *steps({ loads }) {
      const cells = range(2, 38).filter(isPrime), draw = (say, tone, light, marks) => ({ say, weights: { cells, tone }, pans: scales(loads, light, marks) })
      yield draw('Each weight is a prime number of grams. There are enough of every kind.', {}, [])
      yield draw('The first load weighs 38 grams. Exactly two weights have to balance it.', {}, [], { now: [[0, 0], [0, 1]] })
      yield { ...draw('1 and 37 does not count. 37 is prime, but 1 is not, so there is no weight of 1 gram.', { pair: [37] }, []), pans: { ...scales(loads, []), rows: [[1, 37], ['', ''], ['', '']], tone: { bad: [[0, 0]], pair: [[0, 1]] } } }
      yield { ...draw('19 and 19 balances the load. But one of the two should be as light as possible.', { pair: [19] }, []), pans: { ...scales(loads, []), rows: [[19, 19], ['', ''], ['', '']], tone: { pair: [[0, 0], [0, 1]] } } }
      yield draw('7 and 31 works too, and nothing lighter does. So the answer for 38 is 7.', { good: [7], pair: [31] }, [7], { good: [[0, 0]], pair: [[0, 1]] })
      yield draw('Return the lighter weight for each load, in the order of the loads: 7, 3, 5.', {}, loads.map(lightest), { good: [[0, 0], [1, 0], [2, 0]] })
    },
  },
  cases: [
    { name: 'The smallest load', in: { loads: [4, 6] } },
    { name: 'The same load twice', in: { loads: [12, 12] } },
    { name: 'Two equal weights', in: { loads: [6, 4, 6] } },
    { name: 'A square of a prime in the way', in: { loads: [52, 28, 124] } },
    { name: 'The rest is a product of two primes', in: { loads: [94, 98, 220] } },
    { name: 'The largest load', in: { loads: [1000000] } },
    { name: 'The lighter weight is 523', in: { loads: [503222] } },
    { name: 'Loads out of order', in: { loads: [100, 8, 30, 4, 68] } },
  ],
  large: [1000, 20000],
  random: (r, n) => ({ loads: r.list(n ?? r.int(1, 5), () => 2 * r.int(2, n ? 500000 : 34)) }),
  worst: (n) => ({ loads: range(0, n).map((i) => (i % 2 ? 503222 : 1000000 - 2 * i)) }),

  approaches: [
    {
      id: 'test-both-weights',
      name: 'Test both weights by dividing',
      time: 'O(q · p√V)', space: 'O(1)',
      cost: 'q is the number of loads, V the largest load and p the largest lighter weight. For each candidate up to p, its partner is tested with up to √V divisions.',
      growth: false,
      idea: [
        'There is less to choose than it seems: once one weight is on the pan, the other one is what is missing. With 3 grams a load of 38 needs 35.',
        'So go up from 2. Test the light number and its partner for being prime by trying to divide them. The first pair that passes both tests is the answer. Then do the same for the next load.',
      ],
      right: 'The light weight goes up through 2, 3, 4 and so on without leaving anything out, and each time the only possible partner is tested. So the first pair that works has the lightest weight there can be.',
      use: 'For a few loads. A single load is even done faster this way than by crossing out all numbers up to it.',
      views: { tries: { type: 'grid', label: 'the last tries for this load' }, pans: { type: 'grid', label: 'the loads, and their two weights' } },
      *steps({ loads }) {
        const light = []
        for (const [i, load] of loads.entries()) {
          const all = triesFor(load)
          for (const [k, p] of all.entries()) {
            const done = all.slice(Math.max(0, k - 4), k + 1), heavy = load - p, d = divisor(heavy), fits = !d
            if (fits) light[i] = p
            yield {
              at: fits ? ['try', 'found'] : 'try',
              say: `${k ? jumped(p, all[k - 1]) : `Load ${load}: `}${p} grams leave${k ? '' : ' a rest of'} ${heavy}. ${fits ? `No number divides ${heavy === p ? 'it' : heavy}, so both are prime. The answer is ${p}.` : `That is ${d} · ${heavy / d}, so no such weight exists.`}`,
              vars: { load, light: p },
              tries: { rows: done.map((q) => { const e = divisor(load - q); return [q, load - q, e ? `${e} · ${(load - q) / e}` : 'prime'] }), top: ['light', 'heavy', ''], tone: { now: [[done.length - 1, 0]], bad: done.flatMap((q, r) => (isPrime(load - q) ? [] : [[r, 1]])), good: fits ? [[done.length - 1, 1]] : [] } },
              pans: scales(loads, light, { good: fits ? [[i, 0], [i, 1]] : [], now: fits ? [] : [[i, 0]], bad: fits ? [] : [[i, 1]] }, [i, p]),
            }
          }
        }
        yield { at: 'end', say: `${loads.length > 1 ? 'All loads are' : 'The load is'} balanced. ${loads.length > 1 ? 'For each load the tests for primes began again from nothing.' : 'Only the light weight goes into the answer.'}`, vars: {}, tries: { rows: [] }, pans: scales(loads, light, { good: loads.map((_, i) => [i, 0]) }) }
        return light
      },
      code: {
        python: `
def is_prime(x):
    if x < 2:
        return False
    d = 2
    while d * d <= x:
        if x % d == 0:
            return False
        d += 1
    return True

def lighter_weights(loads):
    answer = []
    for load in loads:
        light = 2
        while not (is_prime(light) and is_prime(load - light)):   #@ try
            light += 1
        answer.append(light)                  #@ found
    return answer                             #@ end
`,
        js: `
function isPrime(x) {
  if (x < 2) return false;
  for (let d = 2; d * d <= x; d++) {
    if (x % d === 0) return false;
  }
  return true;
}

function lighterWeights(loads) {
  const answer = [];
  for (const load of loads) {
    let light = 2;
    while (!isPrime(light) || !isPrime(load - light)) light++;   //@ try
    answer.push(light);                       //@ found
  }
  return answer;                              //@ end
}
`,
        java: `
class Solution {
  static boolean isPrime(int x) {
    if (x < 2) return false;
    for (int d = 2; d * d <= x; d++) {
      if (x % d == 0) return false;
    }
    return true;
  }

  static int[] lighterWeights(int[] loads) {
    int[] answer = new int[loads.length];
    for (int i = 0; i < loads.length; i++) {
      int light = 2;
      while (!isPrime(light) || !isPrime(loads[i] - light)) light++;   //@ try
      answer[i] = light;                      //@ found
    }
    return answer;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isPrime(int x) {
  if (x < 2) return false;
  for (int d = 2; d * d <= x; d++) {
    if (x % d == 0) return false;
  }
  return true;
}

vector<int> lighterWeights(const vector<int>& loads) {
  vector<int> answer;
  for (int load : loads) {
    int light = 2;
    while (!isPrime(light) || !isPrime(load - light)) light++;   //@ try
    answer.push_back(light);                  //@ found
  }
  return answer;                              //@ end
}
`,
      },
    },
    {
      id: 'sieve-once-then-look',
      name: 'Cross out once, then only look up',
      time: 'O(V log log V + q · p)', space: 'O(V)',
      cost: 'Crossing out up to the largest load V costs V log log V steps, once for all loads. After that each try is two looks. Up to a million p is never above 523.',
      growth: false,
      idea: [
        'Whether 31 is prime is the same for every load. So find it out once: write down all numbers up to the largest load and cross out the multiples of 2, then those of 3, of 5 and so on. What is still standing is prime.',
        'Now no division is needed any more. For each load go up from 2 and look at two places of the board: is the light number standing, and is its partner standing?',
      ],
      right: [
        'A number that is not prime has a prime factor whose square is not above it, and this factor crosses it out. A prime number is never crossed out, because it is no multiple of a smaller prime. So the board tells the truth for every number up to the largest load, and no partner is larger than that.',
        'The search itself is the same as before: from the lightest weight up, one possible partner each time.',
      ],
      use: 'As soon as there are many loads, or whenever many numbers have to be tested for being prime.',
      views: { board: { type: 'grid', label: 'all numbers, the crossed out ones faint' }, pans: { type: 'grid', label: 'the loads, and their two weights' } },
      *steps({ loads }) {
        const top = Math.max(...loads), standing = range(0, top + 1).map((x) => x > 1), light = [], out = () => range(1, top + 1).filter((x) => !standing[x])
        yield { at: 'begin', say: `The largest load is ${top}, so write down the numbers up to ${top}. The 1 is not prime and is crossed out right away.`, vars: { top }, board: board(top, top, { gone: [1] }), pans: scales(loads, light) }
        for (let p = 2; p * p <= top; p++) {
          if (!standing[p]) continue
          const hit = range(p, Math.floor(top / p) + 1).map((k) => k * p).filter((x) => standing[x]), old = out()
          for (const x of hit) standing[x] = false
          yield { at: 'cross', say: `${p} is standing, so it is prime. Cross out its multiples${p > 2 ? ' that are still there' : ''}: ${hit.length > 6 ? `${hit.slice(0, 4).join(', ')} and so on` : listed(hit)}.`, vars: { p }, board: board(top, top, { gone: old, bad: hit, now: [p] }) }
        }
        for (const [i, load] of loads.entries()) {
          const all = triesFor(load)
          for (const [k, p] of all.entries()) {
            const heavy = load - p, fits = standing[heavy]
            if (fits) light[i] = p
            yield {
              at: fits ? ['look', 'found'] : 'look',
              say: `${k ? '' : `Load ${load}: `}${p} is standing, its partner ${heavy} is ${fits ? `standing too. ${p} + ${heavy} is ${load}.` : 'crossed out. Go on.'}`,
              vars: { load, light: p },
              board: board(top, load, { gone: out().filter((x) => fits || x !== heavy), now: fits ? [] : [p], bad: fits ? [] : [heavy], good: fits ? [p, heavy] : [] }),
              pans: scales(loads, light, { good: fits ? [[i, 0], [i, 1]] : [], now: fits ? [] : [[i, 0]], bad: fits ? [] : [[i, 1]] }, [i, p]),
            }
          }
        }
        yield { at: 'end', say: 'Done. Nobody has ever proved that a pair must exist, but nobody has found an even number without one either.', vars: {}, board: board(top, top, { gone: out() }), pans: scales(loads, light, { good: loads.map((_, i) => [i, 0]) }) }
        return light
      },
      code: {
        python: `
def lighter_weights(loads):
    top = max(loads)
    prime = [False, False] + [True] * (top - 1)   #@ begin
    p = 2
    while p * p <= top:
        if prime[p]:
            for k in range(p * p, top + 1, p):
                prime[k] = False              #@ cross
        p += 1
    answer = []
    for load in loads:
        light = 2
        while not (prime[light] and prime[load - light]):   #@ look
            light += 1
        answer.append(light)                  #@ found
    return answer                             #@ end
`,
        js: `
function lighterWeights(loads) {
  const top = Math.max(...loads);
  const prime = Array(top + 1).fill(true);
  prime[0] = prime[1] = false;                //@ begin
  for (let p = 2; p * p <= top; p++) {
    if (!prime[p]) continue;
    for (let k = p * p; k <= top; k += p) prime[k] = false;   //@ cross
  }
  const answer = [];
  for (const load of loads) {
    let light = 2;
    while (!prime[light] || !prime[load - light]) light++;   //@ look
    answer.push(light);                       //@ found
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lighterWeights(int[] loads) {
    int top = Arrays.stream(loads).max().getAsInt();
    boolean[] prime = new boolean[top + 1];
    Arrays.fill(prime, 2, top + 1, true);     //@ begin
    for (int p = 2; p * p <= top; p++) {
      if (!prime[p]) continue;
      for (int k = p * p; k <= top; k += p) prime[k] = false;   //@ cross
    }
    int[] answer = new int[loads.length];
    for (int i = 0; i < loads.length; i++) {
      int light = 2;
      while (!prime[light] || !prime[loads[i] - light]) light++;   //@ look
      answer[i] = light;                      //@ found
    }
    return answer;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> lighterWeights(const vector<int>& loads) {
  int top = *max_element(loads.begin(), loads.end());
  vector<bool> prime(top + 1, true);
  prime[0] = prime[1] = false;                //@ begin
  for (int p = 2; p * p <= top; p++) {
    if (!prime[p]) continue;
    for (int k = p * p; k <= top; k += p) prime[k] = false;   //@ cross
  }
  vector<int> answer;
  for (int load : loads) {
    int light = 2;
    while (!prime[light] || !prime[load - light]) light++;   //@ look
    answer.push_back(light);                  //@ found
  }
  return answer;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes 1 for a prime number',
      js: `
function lighterWeights(loads) {
  const isPrime = (x) => { for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };
  return loads.map((load) => { let p = 1; while (!isPrime(p) || !isPrime(load - p)) p++; return p; });
}
`,
    },
    {
      name: 'Only checks that the partner is odd',
      js: `
function lighterWeights(loads) {
  return loads.map((load) => (load === 4 ? 2 : 3));
}
`,
    },
    {
      name: 'Begins in the middle and returns the closest pair',
      js: `
function lighterWeights(loads) {
  const isPrime = (x) => { for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return x > 1; };
  return loads.map((load) => { let p = load / 2; while (!isPrime(p) || !isPrime(load - p)) p--; return p; });
}
`,
    },
    {
      name: 'Tests the partner without the root itself',
      js: `
function lighterWeights(loads) {
  const isPrime = (x) => { for (let d = 2; d * d < x; d++) if (x % d === 0) return false; return x > 1; };
  return loads.map((load) => { let p = 2; while (!isPrime(p) || !isPrime(load - p)) p++; return p; });
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting 1 as a prime', text: 'Without a check of its own, 1 passes every test, because no number from 2 on divides it. Then 38 becomes 1 + 37. A prime has to be larger than 1.', wrong: 'Takes 1 for a prime number', shows: { loads: [38] } },
    { title: 'Trusting an odd partner', text: 'All primes except 2 are odd, but not every odd number is prime. 3 grams leave 35 for a load of 38, and 35 is 5 · 7.', wrong: 'Only checks that the partner is odd', shows: { loads: [38] } },
    { title: 'Beginning in the middle', text: 'Both weights near the half is a natural place to start, and 19 + 19 is a right sum. But asked for is the pair with the lightest weight, so the search has to come from below.', wrong: 'Begins in the middle and returns the closest pair', shows: { loads: [38] } },
    { title: 'Leaving out the root in the test', text: '25 can be divided only by 5, and 5 is its root. If the loop ends one step too early, 25 looks prime, and 28 becomes 3 + 25.', wrong: 'Tests the partner without the root itself', shows: { loads: [28] } },
    { title: 'Crossing out again for each load', text: 'The board is the same for all loads. If it is made inside the loop, a million numbers are crossed out 20,000 times. Make it once, up to the largest load.' },
  ],
  questions: [
    { q: 'Does every even number have such a pair?', a: 'Nobody knows. Christian Goldbach wrote about it to Leonhard Euler in 1742, and there is still no proof. Computers have tried every even number up to 4 quintillion, that is a 4 with 18 zeros, and each one had a pair.' },
    { q: 'How heavy does the lighter weight get?', a: 'Not heavy at all. For all even numbers up to a million it is never above 523, and 503,222 is the only one that needs so much. On average about 7 primes are tried before a pair is found.' },
    { q: 'What about odd numbers?', a: 'An odd sum needs one even number, and the only even prime is 2. So an odd number has a pair exactly when it is still prime after you take 2 away: 9 is 2 + 7, but 11 would need 2 + 9.' },
    { q: 'Is the board worth it for a single load?', a: 'No. For one load near a million about 20 light numbers are tried, with some 1,300 divisions in all. The board would cross out 2.1 million times. It pays off when the loads are many.' },
  ],
  related: ['all-primes-up-to-n', 'is-it-a-prime-number', 'how-many-primes-in-each-range'],
}
