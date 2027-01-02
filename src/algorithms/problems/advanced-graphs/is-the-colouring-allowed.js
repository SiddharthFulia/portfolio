const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const count = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
// Sample 1: five kinds of fish in three tanks
const SPOTS = { '0,1;2,3;1,2;4,0;3,1;1,0': [[0, 0], [1.6, 0], [3.2, 0], [2.4, 1.3], [0.8, 1.3]] }
const pictureOf = (tanks, fights) => {
  const pos = SPOTS[fights.join(';')]
  return (tone = {}, paths = {}) => ({ nodes: upTo(tanks.length), edges: fights.filter(([a, b]) => a !== b), notes: Object.fromEntries(tanks.map((t, k) => [k, String(t)])), ...(pos?.length === tanks.length ? { pos } : {}), tone, paths })
}
const FISH = { type: 'graph', label: 'kinds that fight, below each its tank' }

export default {
  rank: 17002,
  title: 'Is there peace in every tank',
  known: ['checking a graph colouring'],
  also: ['valid graph colouring check', 'verify a colouring', 'count the colours in use'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'colouring-and-cliques', 'graph-search': 'neighbours' },
  tags: ['graph', 'counting', 'hash set'],
  topics: ['graphs', 'hash-tables'],
  about: 'Some fish fight and must not share a tank. Check whether everybody was put in a good place, and count the tanks that are in use.',

  task: [
    'An aquarium keeps many kinds of fish, numbered from 0. Of each kind there are several fish, and they all live in the same tank: for kind `k` it is the tank with the number `tanks[k]`. Different kinds may share a tank.',
    'Some fish fight. An entry `[a, b]` of `fights` says that the kinds `a` and `b` must not be in the same tank. An entry `[a, a]` says that the fish of kind `a` attack each other, and for them no tank is right. The same pair can be in the list more than once.',
    'Return how many tanks are in use, or `-1` if there is fighting in any of them.',
  ],
  call: {
    name: 'tanksInUse',
    takes: {
      tanks: { type: 'int[]', label: 'Tank of each kind', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 7 },
      fights: { type: 'int[][]', label: 'Kinds that fight', min: 0, max: 99999, least: 0, upTo: 200000, most: 10 },
    },
    gives: 'int',
    valid({ tanks, fights }) {
      if (fights.some((f) => f.length !== 2)) return 'Each fight needs two kinds, such as [0, 3].'
      const far = fights.flat().find((k) => k >= tanks.length)
      if (far !== undefined) return `There is no kind ${far}. With ${tanks.length} ${tanks.length === 1 ? 'tank number' : 'tank numbers'} the last kind is ${tanks.length - 1}.`
    },
  },
  examples: [
    { in: { tanks: [3, 7, 3, 12, 12], fights: [[0, 1], [2, 3], [1, 2], [4, 0], [3, 1], [1, 0]] }, out: 3, why: 'No pair of the list shares a tank. In use are the tanks 3, 7 and 12. That the largest number is 12 says nothing about how many there are.' },
    { in: { tanks: [5, 2, 5, 2], fights: [[0, 1], [3, 2], [2, 0]] }, out: -1, why: 'The kinds 2 and 0 fight, and both are in tank 5.' },
    { in: { tanks: [1, 4, 8], fights: [[1, 1]] }, out: -1, why: 'Every kind has a tank of its own. But the fish of kind 1 fight each other, and they live together.' },
  ],
  limits: [
    { is: '1 to 100,000 kinds of fish', so: 'If every kind has its own tank, there are 100,000 tanks. Going through all fights for each of them would take 20 billion looks.' },
    { is: '0 to 200,000 fights', so: 'One look at each of them is quick, and no more is needed.' },
    { is: 'tank numbers from 0 to 1,000,000,000', so: 'The numbers can have large gaps. A list with a place for each possible number would be far too large.' },
  ],
  hints: [
    'When does an entry `[a, b]` lead to trouble? You need only two numbers for it.',
    'An entry with twice the same kind asks the same question: is the tank of `a` the tank of `b`? Does it need a rule of its own?',
    'How many different numbers are in a list? Put them all into something that keeps each of them once.',
  ],
  asks: {
    views: { fish: FISH },
    *steps({ tanks, fights }) {
      const draw = pictureOf(tanks, fights)
      yield { say: 'Five kinds of fish. A line joins two that fight, and the small number is the tank.', fish: draw() }
      yield { say: '0 and 2 share tank 3. That is allowed, as they do not fight.', fish: draw({ pair: [0, 2] }) }
      yield { say: '0 and 1 fight, but they live in different tanks. So that is fine too.', fish: draw({ now: [0, 1] }, { now: [[0, 1]] }) }
      yield { say: 'All lines are like that. Three different tanks are in use, 3, 7 and 12, so the answer is 3.', fish: draw({ good: upTo(5) }) }
    },
  },
  hidden: [
    { name: 'One kind alone', in: { tanks: [0], fights: [] }, breaks: 'Taking the number of a tank for how many there are. Tank 0 is a tank like any other.', catches: ['Takes the largest number for the count'] },
    { name: 'Numbers with gaps', in: { tanks: [40, 1000000000, 40, 7], fights: [[0, 1], [3, 2]] }, breaks: 'Making a list with a place for each number up to the largest. Three tanks are in use here.', catches: ['Takes the largest number for the count', 'Counts the kinds'] },
    { name: 'Fish that fight their own kind', in: { tanks: [2, 5, 1, 5], fights: [[0, 1], [2, 2], [3, 0]] }, breaks: 'Leaving out entries with twice the same kind. Kind 2 is alone in its tank, and there is fighting all the same.', catches: ['Leaves out kinds that fight themselves'] },
    { name: 'Alone in the house, and not peaceful', in: { tanks: [9], fights: [[0, 0]] }, breaks: 'Taking one kind in one tank for a safe case. There are several fish of it, and they attack each other.', catches: ['Leaves out kinds that fight themselves'] },
    { name: 'Trouble with the last pair', in: { tanks: [6, 9, 4, 9, 4], fights: [[0, 1], [1, 2], [3, 4], [4, 2]] }, breaks: 'Deciding after the first pair. The first three are fine, and only the last one shares tank 4.', catches: ['Decides after the first pair', 'Compares the kinds and not their tanks'] },
    { name: 'Most of them are peaceful', in: { tanks: [4, 4, 9, 6, 2], fights: [[0, 2]] }, breaks: 'Counting only the tanks of fish that fight. The tanks 6 and 2 are in use as well.', catches: ['Counts only the tanks of fish that fight'] },
    { name: 'All in one tank', in: { tanks: [8, 8, 8, 8], fights: [] }, breaks: 'Counting kinds. Four kinds live in one tank, and nobody fights.', catches: ['Counts the kinds'] },
    { name: 'Everything told twice', in: { tanks: [1, 2, 1, 3], fights: [[0, 1], [1, 0], [3, 2], [3, 2]] }, breaks: 'Taking a pair that comes back for something new. It says the same as before.' },
    { name: 'Largest size, a tank for each', size: 100000, make: (r, n) => aquarium(r, n, upTo(n).map((k) => 7 * k), 2 * n, false), want: ({ tanks }) => tanks.length, breaks: 'Going through all fights for each tank. There are 100,000 tanks and 200,000 fights.', catches: ['tank-by-tank', 'Takes the largest number for the count'] },
    { name: 'Largest size, trouble at the very end', size: 100000, make: (r, n) => aquarium(r, n, upTo(n).map((k) => Math.min(k, n - 2)), 2 * n, true), want: () => -1, breaks: 'Going through all fights for each tank, and stopping too early. Only the last pair of the list shares a tank.', catches: ['tank-by-tank', 'Decides after the first pair'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => aquarium(r, n, r.ints(n, 1, 50).map((t) => t * 20000000), 2 * n, false), breaks: 'Counting wrongly when about 2,000 kinds share each tank.', catches: ['Counts the kinds', 'Takes the largest number for the count'] },
  ],
  random(r, n) {
    if (n) return aquarium(r, n, r.ints(n, 0, n), 2 * n, false)
    const kinds = r.int(1, 7), tanks = r.ints(kinds, 1, r.pick([3, 6, 60])), fights = r.list(r.int(0, 8), () => [r.int(0, kinds - 1), r.int(0, kinds - 1)])
    return { tanks, fights: r.chance(0.7) ? fights.filter(([a, b]) => tanks[a] !== tanks[b]) : fights }
  },
  worst: (n) => ({ tanks: upTo(n), fights: upTo(n - 1).map((k) => [k, k + 1]) }),

  approaches: [
    {
      id: 'tank-by-tank',
      name: 'Go from tank to tank with the whole list',
      time: 'O(n · (n + m))', space: 'O(n)',
      cost: 'For every tank all m fights are read again. With 100,000 tanks and 200,000 fights that is 20 billion looks. Searching the list of visited tanks adds up to n²/2 more.',
      idea: [
        'Do it like a keeper with a list in his hand. Go to a tank in which you have not been, and read the whole list: are there two kinds that fight, and both are in here?',
        'Remember each tank you have visited. At the end their number is the answer.',
      ],
      right: 'Fighting happens in some tank, and there both kinds of the pair live. The keeper comes to every tank in use and reads every pair there, so he cannot miss it. Each tank is written down once, as he does not visit it again.',
      use: 'When there are only a few tanks, or to check by hand.',
      views: { fish: FISH, seen: { type: 'set', label: 'tanks visited' } },
      *steps({ tanks, fights }) {
        const draw = pictureOf(tanks, fights), seen = []
        for (const tank of tanks) {
          if (seen.includes(tank)) continue
          seen.push(tank)
          const here = upTo(tanks.length).filter((k) => tanks[k] === tank), bad = fights.find(([a, b]) => tanks[a] === tank && tanks[b] === tank)
          const who = `${here.length > 1 ? 'the kinds' : 'kind'} ${list(here)}`
          if (bad) {
            yield { at: ['visit', 'fight'], say: `Tank ${tank} with ${who}. ${bad[0] === bad[1] ? `The fish of kind ${bad[0]} fight each other` : `${bad[0]} and ${bad[1]} fight`}, so the answer is -1.`, vars: { tank }, fish: draw({ bad: [...new Set(bad)], now: here.filter((k) => !bad.includes(k)) }, bad[0] === bad[1] ? {} : { bad: [bad] }), seen: { cells: [...seen], tone: { bad: [tank] } } }
            return -1
          }
          yield { at: 'visit', say: `Tank ${tank} with ${who}. ${fights.length ? `${count(fights.length, 'fight')} read, and none of them is in here.` : 'The list of fights is empty.'}`, vars: { tank }, fish: draw({ now: here }), seen: { cells: [...seen], tone: { now: [tank] } } }
        }
        yield { at: 'end', say: `No other tank is in use. That makes ${count(seen.length, 'tank')}.`, vars: {}, fish: draw({ good: upTo(tanks.length) }), seen: { cells: seen, tone: { good: seen } } }
        return seen.length
      },
      code: {
        python: `
def tanks_in_use(tanks, fights):
    seen = []
    for tank in tanks:
        if tank in seen:
            continue
        seen.append(tank)                         #@ visit
        for a, b in fights:
            if tanks[a] == tank and tanks[b] == tank:
                return -1                         #@ fight
    return len(seen)                              #@ end
`,
        js: `
function tanksInUse(tanks, fights) {
  const seen = [];
  for (const tank of tanks) {
    if (seen.includes(tank)) continue;
    seen.push(tank);                              //@ visit
    for (const [a, b] of fights) {
      if (tanks[a] === tank && tanks[b] === tank) return -1;   //@ fight
    }
  }
  return seen.length;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int tanksInUse(int[] tanks, int[][] fights) {
    List<Integer> seen = new ArrayList<>();
    for (int tank : tanks) {
      if (seen.contains(tank)) continue;
      seen.add(tank);                             //@ visit
      for (int[] pair : fights) {
        if (tanks[pair[0]] == tank && tanks[pair[1]] == tank) return -1;   //@ fight
      }
    }
    return seen.size();                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int tanksInUse(const vector<int>& tanks, const vector<vector<int>>& fights) {
  vector<int> seen;
  for (int tank : tanks) {
    if (find(seen.begin(), seen.end(), tank) != seen.end()) continue;
    seen.push_back(tank);                         //@ visit
    for (const auto& pair : fights) {
      if (tanks[pair[0]] == tank && tanks[pair[1]] == tank) return -1;   //@ fight
    }
  }
  return seen.size();                             //@ end
}
`,
      },
    },
    {
      id: 'pair-by-pair',
      name: 'One look at each pair, and a set of tanks',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each of the m fights is looked at once, and each of the n tank numbers goes into the set once. For the largest input that is 300,000 small steps.',
      idea: [
        'Go through the fights and not through the tanks. For a pair `[a, b]` one comparison is enough: is `tanks[a]` the same number as `tanks[b]`? If so, the answer is -1.',
        'If all pairs are fine, put all tank numbers into a set. It keeps each number once, so its size is the number of tanks in use.',
      ],
      right: 'A pair makes trouble exactly if its two kinds have the same tank number, whatever this number is. An entry with twice the same kind needs no rule of its own, because its two numbers are always equal.',
      use: 'Always. To check a given answer like this is quick, also where finding one with few tanks is very hard.',
      views: { fish: FISH, set: { type: 'set', label: 'different tanks' } },
      *steps({ tanks, fights }) {
        const draw = pictureOf(tanks, fights), done = []
        if (!fights.length) yield { at: [], say: 'Nobody fights, so there is nothing to check.', vars: {}, fish: draw(), set: { cells: [] } }
        for (const [a, b] of fights) {
          const own = a === b, bad = tanks[a] === tanks[b], line = own ? [] : [[a, b]]
          yield { at: bad ? ['look', 'fight'] : 'look', say: own ? `${a} and ${a}: the fish of this kind fight each other, and all of them are in tank ${tanks[a]}. Return -1.` : bad ? `${a} and ${b} are both in tank ${tanks[a]}, and they fight. Return -1.` : `${a} is in tank ${tanks[a]} and ${b} in tank ${tanks[b]}. Fine.`, vars: { a, b }, fish: draw({ [bad ? 'bad' : 'now']: [...new Set([a, b])] }, { good: done.filter((x) => x.join() !== line.join()), [bad ? 'bad' : 'now']: line }), set: { cells: [] } }
          if (bad) return -1
          done.push([a, b])
        }
        const all = [...new Set(tanks)]
        yield { at: 'end', say: `Now all tank numbers go into a set. ${all.length < tanks.length ? `${tanks.length} numbers, but only ${all.length} different ${all.length === 1 ? 'one' : 'ones'}` : `All ${tanks.length} are different`}: ${count(all.length, 'tank')}.`.replace('All 1 are different', 'There is only one number'), vars: {}, fish: draw({ good: upTo(tanks.length) }, { good: done }), set: { cells: all, tone: { good: all } } }
        return all.length
      },
      code: {
        python: `
def tanks_in_use(tanks, fights):
    for a, b in fights:
        if tanks[a] == tanks[b]:                  #@ look
            return -1                             #@ fight
    return len(set(tanks))                        #@ end
`,
        js: `
function tanksInUse(tanks, fights) {
  for (const [a, b] of fights) {
    if (tanks[a] === tanks[b]) {                  //@ look
      return -1;                                  //@ fight
    }
  }
  return new Set(tanks).size;                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int tanksInUse(int[] tanks, int[][] fights) {
    for (int[] pair : fights) {
      if (tanks[pair[0]] == tanks[pair[1]]) {     //@ look
        return -1;                                //@ fight
      }
    }
    Set<Integer> different = new HashSet<>();
    for (int tank : tanks) different.add(tank);
    return different.size();                      //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int tanksInUse(const vector<int>& tanks, const vector<vector<int>>& fights) {
  for (const auto& pair : fights) {
    if (tanks[pair[0]] == tanks[pair[1]]) {       //@ look
      return -1;                                  //@ fight
    }
  }
  unordered_set<int> different(tanks.begin(), tanks.end());
  return different.size();                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the largest number for the count', js: checkWith({ end: 'tanks.reduce((a, b) => Math.max(a, b), 0)' }) },
    { name: 'Counts the kinds', js: checkWith({ end: 'tanks.length' }) },
    { name: 'Leaves out kinds that fight themselves', js: checkWith({ bad: 'a !== b && tanks[a] === tanks[b]' }) },
    { name: 'Decides after the first pair', js: checkWith({ fine: 'return new Set(tanks).size;' }) },
    { name: 'Compares the kinds and not their tanks', js: checkWith({ bad: 'a === b' }) },
    { name: 'Counts only the tanks of fish that fight', js: checkWith({ end: 'new Set(fights.flat().map((k) => tanks[k])).size' }) },
  ],
  mistakes: [
    { title: 'Reading the count off the largest number', text: 'Tank 12 does not mean that there are 12 tanks. Numbers can be left out, and they can begin with 0. Count the **different** numbers, and a set does that for you.', wrong: 'Takes the largest number for the count', shows: { tanks: [6, 2, 6], fights: [[0, 1]] } },
    { title: 'Saying "fine" too early', text: 'One bad pair is enough for -1, but one good pair proves nothing. The answer with the number of tanks belongs behind the loop, not into it.', wrong: 'Decides after the first pair', shows: { tanks: [3, 1, 3], fights: [[0, 1], [2, 0]] } },
    { title: 'Leaving out a kind that fights itself', text: 'It looks like a slip in the list, as a kind cannot be its own neighbour. But the task says what it means, and the comparison of the two numbers handles it without any extra line.', wrong: 'Leaves out kinds that fight themselves', shows: { tanks: [4, 5], fights: [[1, 1]] } },
  ],
  questions: [
    { q: 'How do you find out which pair makes trouble?', a: 'Return the pair instead of -1, as you stand right in front of it. If you need all such pairs, do not stop at the first one but collect them. It takes the same time.' },
    { q: 'Is 3 the smallest possible number of tanks in the first example?', a: 'Yes. The kinds 1, 2 and 3 all fight each other, so they need three tanks. In general it is very hard to find the smallest number. Checking a given plan is quick, finding the best one is not.' },
    { q: 'What if the fish are told one after the other?', a: 'Keep the tank numbers and a list of enemies for each kind. When a kind is moved, only its own enemies have to be compared with the new tank.' },
  ],
  related: ['colours-when-no-point-has-many-neighbours', 'does-everybody-know-everybody', 'is-there-a-way-between-two-points'],
}

/** So many fights between kinds in different tanks. If wanted, the last one is between two that share a tank. */
function aquarium(r, kinds, tanks, fights, trouble) {
  const pairs = []
  for (let k = 0; k < 20 * fights && pairs.length < fights; k++) { const a = r.int(0, kinds - 1), b = r.int(0, kinds - 1); if (tanks[a] !== tanks[b]) pairs.push([a, b]) }
  if (trouble) pairs[Math.max(0, pairs.length - 1)] = [kinds - 1, kinds - 2]
  return { tanks, fights: pairs }
}
// The quick way with one thing changed, for the answers that are wrong
function checkWith({ bad = 'tanks[a] === tanks[b]', fine = '', end = 'new Set(tanks).size' }) {
  return `
function tanksInUse(tanks, fights) {
  for (const [a, b] of fights) {
    if (${bad}) return -1;
    ${fine}
  }
  return ${end};
}
`
}
