const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
// Every way to seat people in canoes for one or two: the first one without a seat goes alone, or with each later one
const seatings = (people) => {
  if (!people.length) return [[]]
  const [first, ...others] = people
  return [...seatings(others).map((rest) => [[first], ...rest]), ...others.flatMap((other) => seatings(others.filter((x) => x !== other)).map((rest) => [[first, other], ...rest]))]
}
const waysOf = (n) => { const ways = [1, 1]; for (let m = 2; m <= n; m++) ways.push(ways[m - 1] + (m - 1) * ways[m - 2]); return ways.slice(0, n + 1) }
const boats = (way) => ({ cells: way.map((crew) => crew.join(' ')), tone: { pair: way.flatMap((crew, i) => (crew.length > 1 ? [i] : [])) } })

export default {
  rank: 21004,
  title: 'Alone or in pairs',
  known: ['involutions', 'telephone numbers'],
  also: ['friends pairing problem', 'ways to pair up friends', 'matchings of a complete graph'],
  level: 'easy',
  sections: ['dp-sequences', 'number-theory'],
  parts: { 'dp-advanced': 'before-the-large-tables', 'dp-sequences': 'first-tables', 'number-theory': 'combinatorics' },
  tags: ['dynamic programming', 'combinations', 'remainders', 'counting'],
  topics: [],
  about: 'People go out on a lake, each in a canoe alone or with one other. In how many ways can they share the boats?',

  task: [
    '`paddlers` people want to go out on a lake. Everybody takes a canoe alone or shares one with exactly one other person. There are enough canoes, and they all look the same. Who sits in front does not matter either. What counts is only who shares with whom.',
    'Return in how many ways the people can be split up like this. The number soon gets very long, so return its remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'waysIntoBoats',
    takes: { paddlers: { type: 'int', label: 'People', min: 1, max: 1000000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { paddlers: 5 }, out: 26, why: 'All five alone is 1 way. With one shared canoe there are 10, one for each pair of people. With two shared canoes there are 15.' },
    { in: { paddlers: 6 }, out: 76, why: 'For six people the count is 1 + 15 + 45 + 15, with no, one, two and three shared canoes.' },
    { in: { paddlers: 1 }, out: 1, why: 'One person can only go alone.' },
  ],
  limits: [
    { is: '1 to 1,000,000 people', so: 'Already 20 people have more than 23 billion ways, so nobody can go through them one by one. A single loop is enough.' },
  ],
  hints: [
    'Look at one person only, for example the last one who comes to the lake. Which choices does this person have?',
    'If the last one goes alone, how many people are left to be split up? And if the last one takes somebody along?',
    'So the answer for m people comes from the answers for m - 1 and m - 2. How many partners can the last one choose from?',
  ],
  asks: {
    views: { boats: { type: 'row', label: 'the canoes, with the people in them', index: false } },
    *steps({ paddlers: n }) {
      const show = (say, way, tone) => ({ say, boats: tone ? { ...boats(way), tone } : boats(way) })
      yield show(`${n} people come to the lake, 1 to ${n}. Everybody alone in a canoe is one way.`, [[1], [2], [3], [4], [5]])
      yield show('1 and 3 may share a canoe. That is another way.', [[1, 3], [2], [4], [5]])
      yield show('2 and 4 can share the next one at the same time.', [[1, 3], [2, 4], [5]])
      yield show('It makes no difference who sits in front or which canoe it is. So this is the same way, and it does not count again.', [[4, 2], [3, 1], [5]], { bad: [0, 1] })
      yield show('Three in one canoe are not allowed.', [[1, 2, 3], [4], [5]], { bad: [0] })
      yield show(`In all there are ${waysOf(n)[n]} ways. Return ${waysOf(n)[n]}.`, [[1, 4], [2], [3, 5]])
    },
  },
  hidden: [
    { name: 'Two people', in: { paddlers: 2 }, breaks: 'Counting the shared canoe twice, once for each person in it. There are 2 ways: together or not.', catches: ['Counts a shared canoe twice'] },
    { name: 'Three people', in: { paddlers: 3 }, breaks: 'Letting only neighbours share a canoe. The first and the third can go together as well.', catches: ['Lets only neighbours share'] },
    { name: 'Four people', in: { paddlers: 4 }, breaks: 'Stopping after one shared canoe. Four people can also fill two canoes with two people each.', catches: ['Stops after one shared canoe', 'Takes any two first, then the rest'] },
    { name: 'Seven people', in: { paddlers: 7 }, breaks: 'Choosing any pair first, then the next pair. The same two canoes come up once in each order.', catches: ['Takes any two first, then the rest', 'Counts a shared canoe twice'] },
    { name: '12 people', size: 12, make: (r, n) => ({ paddlers: n }), breaks: 'Taking any pair out first. 10,395 ways fill six canoes with two people each, and each of them would come up 720 times.', catches: ['Takes any two first, then the rest'] },
    { name: '20 people', size: 20, make: (r, n) => ({ paddlers: n }), breaks: 'Going through all ways one by one, or a 32-bit number. There are 23,758,664,096 ways.', catches: ['seat-everybody', 'Takes the remainder only at the end'] },
    { name: '200 people', size: 200, make: (r, n) => ({ paddlers: n }), breaks: 'Waiting with the remainder until the end. The count has long passed what a plain number holds exactly.', catches: ['seat-everybody', 'Takes the remainder only at the end'] },
    { name: 'Almost the largest size', size: 999999, make: (r, n) => ({ paddlers: n }), breaks: 'A function that calls itself once for each person: a million calls inside each other are too many.', catches: ['seat-everybody', 'Takes the remainder only at the end'] },
    { name: 'Largest size', size: 1000000, make: 'worst', breaks: 'A remainder that is taken too late. Each step multiplies by up to 999,999.', catches: ['seat-everybody', 'Takes the remainder only at the end'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ paddlers: n }),
  worst: (n) => ({ paddlers: n }),

  approaches: [
    {
      id: 'seat-everybody',
      name: 'Go through all ways one by one',
      time: 'O(w · n)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of people and w the number of ways. Ten people have 9,496 ways, 15 have more than 10 million, and 20 have 23 billion.',
      idea: [
        'Take the first person who has no seat yet. This one goes alone, or takes along one of those who have no seat either. Try each of these choices.',
        'After each choice go on with the next person without a seat. When everybody sits in a canoe, one way is complete.',
      ],
      right: 'In every way the first person without a seat is either alone or with one certain other person, so exactly one of the choices leads to it. Because always the first one chooses, the same canoes never come up in two orders.',
      use: 'For up to about 15 people, or when you want to see the ways and not only count them.',
      views: { boats: { type: 'grid', label: 'the ways, one in each row' } },
      *steps({ paddlers: n }) {
        const all = seatings(range(1, n + 1))
        // At most ten ways are drawn at a time, a shared canoe in another colour
        const sheet = (list) => ({ rows: list.slice(0, 10).map((way) => range(0, n).map((i) => way[i]?.join(' ') ?? '')), tone: { pair: list.slice(0, 10).flatMap((way, r) => way.flatMap((crew, c) => (crew.length > 1 ? [[r, c]] : []))) } })
        const first = (partner) => all.filter((way) => way[0][1] === partner)
        yield { at: [], say: `The first person without a seat always chooses: alone, or with one of those who still wait.`, vars: {}, boats: { rows: [range(1, n + 1)], tone: { now: [[0, 0]] } } }
        let found = 0
        for (const partner of [undefined, ...range(2, n + 1)]) {
          const list = first(partner), left = n - (partner ? 2 : 1)
          found += list.length
          yield { at: 'done', say: `${partner ? `1 takes ${partner} along` : '1 goes alone'}. ${!left ? 'Nobody else waits' : left === 1 ? 'The last one goes alone' : `The next one without a seat chooses, and so on`}: ${list.length === 1 ? '1 way' : `${list.length} ways`}${partner ? `, ${found} so far` : ''}.${list.length > 10 ? ' The first ten are drawn.' : ''}`, vars: { found }, boats: sheet(list) }
        }
        yield { at: 'end', say: `No other choice is left. There ${all.length === 1 ? 'is 1 way' : `are ${all.length} ways`}.`, vars: { found: all.length }, boats: sheet(all.slice(-1)) }
        return all.length
      },
      code: {
        python: `
def ways_into_boats(paddlers):
    seated = [False] * paddlers

    def seat(first):
        while first < paddlers and seated[first]:
            first += 1
        if first == paddlers:
            return 1                                #@ done
        ways = seat(first + 1)
        for other in range(first + 1, paddlers):
            if not seated[other]:
                seated[other] = True
                ways += seat(first + 1)
                seated[other] = False
        return ways

    return seat(0) % 1_000_000_007                  #@ end
`,
        js: `
function waysIntoBoats(paddlers) {
  const seated = new Array(paddlers).fill(false);

  function seat(first) {
    while (first < paddlers && seated[first]) first++;
    if (first === paddlers) return 1;               //@ done
    let ways = seat(first + 1);
    for (let other = first + 1; other < paddlers; other++) {
      if (seated[other]) continue;
      seated[other] = true;
      ways += seat(first + 1);
      seated[other] = false;
    }
    return ways;
  }

  return seat(0) % 1000000007;                      //@ end
}
`,
        java: `
class Solution {
  static int waysIntoBoats(int paddlers) {
    return (int) (seat(new boolean[paddlers], 0) % 1000000007);   //@ end
  }

  static long seat(boolean[] seated, int first) {
    while (first < seated.length && seated[first]) first++;
    if (first == seated.length) return 1;           //@ done
    long ways = seat(seated, first + 1);
    for (int other = first + 1; other < seated.length; other++) {
      if (seated[other]) continue;
      seated[other] = true;
      ways += seat(seated, first + 1);
      seated[other] = false;
    }
    return ways;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long seat(vector<char>& seated, size_t first) {
  while (first < seated.size() && seated[first]) first++;
  if (first == seated.size()) return 1;             //@ done
  long long ways = seat(seated, first + 1);
  for (size_t other = first + 1; other < seated.size(); other++) {
    if (seated[other]) continue;
    seated[other] = 1;
    ways += seat(seated, first + 1);
    seated[other] = 0;
  }
  return ways;
}

int waysIntoBoats(int paddlers) {
  vector<char> seated(paddlers, 0);
  return seat(seated, 0) % 1000000007;              //@ end
}
`,
      },
    },
    {
      id: 'ask-the-last-one',
      name: 'Ask only the last one who comes',
      time: 'O(n)', space: 'O(1)',
      cost: 'One product and one sum for each person who comes. For a million people that is a million short steps, and only two numbers are kept.',
      idea: [
        'The people come to the lake one after the other. Say you know all the answers so far, and now person m comes. Either m goes alone, then the other m - 1 people can be split up in any way that you have counted already.',
        'Or m shares a canoe with one of the others, and there are m - 1 of them to choose from. Whoever it is, m - 2 people remain, and their number of ways is known too.',
        'So each answer is the last one, and m - 1 times the one before it. Two numbers are enough to go on.',
      ],
      right: 'In every way person m is either alone or with exactly one other, so each way belongs to one of these cases and to no second one. In how many ways the remaining people can be split up depends only on how many they are, not on who is missing. So the same number holds for each of the m - 1 partners.',
      use: 'Always. Asking what one single person does turns a hard count into two smaller ones of the same kind.',
      views: { choices: { type: 'grid', label: 'what the last one does, and who is left' }, ways: { type: 'row', label: 'ways for 0, 1, 2 ... people' } },
      *steps({ paddlers: n }) {
        const ways = waysOf(n), list = (m) => range(0, n + 1).map((i) => (i <= m ? ways[i] : ''))
        const grid = (m, partners, tone) => ({
          rows: range(0, m).map((c) => [...range(1, m).map((x) => (c === x ? '' : x)), c < partners ? ways[c ? m - 2 : m - 1] : '']),
          left: range(0, m).map((c) => (c ? `${m}+${c}` : `${m}`)), top: [...range(1, m).map(() => ''), 'ways'], tone,
        })
        yield { at: 'begin', say: 'One person can only go alone: 1 way. Nobody at all counts as 1 way too, because there is nothing to choose.', vars: {}, choices: { rows: [[1]], left: ['1'], top: ['ways'], tone: {} }, ways: { cells: list(1), tone: { good: n ? [0, 1] : [0] } } }
        for (const m of range(2, n + 1)) {
          yield { at: [], say: `Person ${m} comes. If ${m} goes alone, the other ${m === 2 ? 'one is' : `${m - 1} are`} split up as before: ${many(ways[m - 1], 'way')}.`, vars: {}, choices: grid(m, 1, { now: [[0, m - 1]] }), ways: { cells: list(m - 1), tone: { now: [m - 1] } } }
          yield { at: 'step', say: `Or ${m} shares with ${m === 2 ? 'the other one' : `one of ${m - 1}`}, and ${m === 2 ? 'nobody is' : m === 3 ? '1 is' : `${m - 2} are`} left: ${m - 1} · ${ways[m - 2]}. Together ${ways[m - 1]} + ${(m - 1) * ways[m - 2]} = ${ways[m]}.`, vars: { m }, choices: grid(m, m, { now: [[0, m - 1]], pair: range(1, m).map((c) => [c, m - 1]) }), ways: { cells: list(m), tone: { good: [m], now: [m - 1], pair: [m - 2] } } }
        }
        yield { at: 'end', say: `So ${many(n, 'person').replace('persons', 'people')} can be split up in ${many(ways[n], 'way')}.`, vars: {}, ways: { cells: list(n), tone: { good: [n] } } }
        return ways[n]
      },
      code: {
        python: `
def ways_into_boats(paddlers):
    mod = 1_000_000_007
    two_less = one_less = 1                         #@ begin
    for m in range(2, paddlers + 1):
        ways = (one_less + (m - 1) * two_less) % mod  #@ step
        two_less, one_less = one_less, ways
    return one_less                                 #@ end
`,
        js: `
function waysIntoBoats(paddlers) {
  const MOD = 1000000007;
  let twoLess = 1, oneLess = 1;                     //@ begin
  for (let m = 2; m <= paddlers; m++) {
    const ways = (oneLess + (m - 1) * twoLess) % MOD;  //@ step
    twoLess = oneLess;
    oneLess = ways;
  }
  return oneLess;                                   //@ end
}
`,
        java: `
class Solution {
  static int waysIntoBoats(int paddlers) {
    final long mod = 1000000007;
    long twoLess = 1, oneLess = 1;                  //@ begin
    for (int m = 2; m <= paddlers; m++) {
      long ways = (oneLess + (m - 1) * twoLess) % mod;  //@ step
      twoLess = oneLess;
      oneLess = ways;
    }
    return (int) oneLess;                           //@ end
  }
}
`,
        cpp: `
int waysIntoBoats(int paddlers) {
  const long long mod = 1000000007;
  long long twoLess = 1, oneLess = 1;               //@ begin
  for (int m = 2; m <= paddlers; m++) {
    long long ways = (oneLess + (m - 1) * twoLess) % mod;  //@ step
    twoLess = oneLess;
    oneLess = ways;
  }
  return oneLess;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts a shared canoe twice',
      js: `
function waysIntoBoats(paddlers) {
  const MOD = 1000000007;
  let twoLess = 1, oneLess = 1;
  for (let m = 2; m <= paddlers; m++) [twoLess, oneLess] = [oneLess, (oneLess + 2 * (m - 1) * twoLess) % MOD];
  return oneLess;
}
`,
    },
    {
      name: 'Lets only neighbours share',
      js: `
function waysIntoBoats(paddlers) {
  const MOD = 1000000007;
  let twoLess = 1, oneLess = 1;
  for (let m = 2; m <= paddlers; m++) [twoLess, oneLess] = [oneLess, (oneLess + twoLess) % MOD];
  return oneLess;
}
`,
    },
    {
      name: 'Takes any two first, then the rest',
      js: `
function waysIntoBoats(paddlers) {
  const MOD = 1000000007;
  let twoLess = 1, oneLess = 1;
  for (let m = 2; m <= paddlers; m++) {
    const pairs = (m * (m - 1)) / 2;
    [twoLess, oneLess] = [oneLess, Number((BigInt(oneLess) + BigInt(pairs) * BigInt(twoLess)) % BigInt(MOD))];
  }
  return oneLess;
}
`,
    },
    {
      name: 'Stops after one shared canoe',
      js: `
function waysIntoBoats(paddlers) {
  return (1 + (paddlers * (paddlers - 1)) / 2) % 1000000007;
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function waysIntoBoats(paddlers) {
  let twoLess = 1, oneLess = 1;
  for (let m = 2; m <= paddlers; m++) [twoLess, oneLess] = [oneLess, oneLess + (m - 1) * twoLess];
  return (oneLess | 0) % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting each pair from both sides', text: '1 with 2 and 2 with 1 is the same canoe. If only the last person chooses, this cannot happen: the partner has no choice of his own any more.', wrong: 'Counts a shared canoe twice', shows: { paddlers: 2 } },
    { title: 'Forgetting the choice of the partner', text: 'The last answer plus the one before it is the rule for climbing stairs. Here the second number comes once for each possible partner, so it has to be multiplied by m - 1.', wrong: 'Lets only neighbours share', shows: { paddlers: 6 } },
    { title: 'Taking any pair out of all people', text: 'If you take two people out of everybody and go on with the rest, the canoes 1 with 2 and 3 with 4 come up twice: once in this order, once in the other. Fix one person, and let only this one choose.', wrong: 'Takes any two first, then the rest', shows: { paddlers: 5 } },
  ],
  questions: [
    { q: 'What are these numbers called?', a: 'Telephone numbers, because n telephones can be talking to each other in pairs or stand still. In mathematics they count the involutions: the orders of n things that are undone by doing them a second time.' },
    { q: 'Is there a formula without a loop over all smaller numbers?', a: 'You can add up by the number of shared canoes. With k of them there are `n! / ((n - 2k)! · 2ᵏ · k!)` ways, and k goes up to n / 2. That is a loop too, and with remainders the division needs an inverse.' },
    { q: 'What if three may share a canoe?', a: 'Then the last one goes alone, with one of m - 1, or with two of them, which are (m - 1) · (m - 2) / 2 pairs. So the answer comes from the last three numbers.' },
    { q: 'And if groups may have any size?', a: 'Then it is the question how many ways there are to split people into groups at all. The last one joins a group of any size, and a table with the number of groups helps.' },
  ],
  related: ['ways-to-climb-the-stairs', 'ways-to-form-k-groups', 'nobody-gets-their-own', 'orders-with-k-new-records'],
}
