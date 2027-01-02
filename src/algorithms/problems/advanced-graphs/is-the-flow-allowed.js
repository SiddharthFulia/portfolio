const upTo = (k) => Array.from({ length: k }, (_, i) => i)
// The factory of sample 1 from left to right
const SPOTS = { '0>1,0>2,1>2,1>3,2>4,3>5,4>3,4>5': [[0, 1], [1.5, 0], [1.5, 2], [3.5, 0], [3.5, 2], [5, 1]] }
const factory = (tanks, pipes) => {
  const pos = SPOTS[pipes.map(([a, b]) => `${a}>${b}`).sort().join()]
  return (tone = {}, paths = {}, notes) => ({ nodes: upTo(tanks), edges: pipes.map(([a, b, most, now]) => [a, b, `${now}/${most}`]), ...(pos ? { pos } : {}), tone, paths, ...(notes ? { notes } : {}) })
}
const PIPES = { type: 'graph', directed: true, label: 'pipes: litres now/at most' }
const COUNTED = { type: 'graph', directed: true, label: 'small: arrived minus left' }

export default {
  rank: 17008,
  title: 'Can the meters in the chocolate factory be right',
  known: ['checking a network flow', 'flow conservation'],
  also: ['is the flow allowed', 'is this a valid flow', 'capacity and conservation check', 'feasible flow verification'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'flow-and-cut', 'graph-search': 'neighbours' },
  tags: ['flow', 'graph', 'counting'],
  topics: ['graphs', 'arrays'],
  about: 'Each pipe of a chocolate factory has a meter. Can all of them be right at the same time, and how much chocolate arrives in the mould?',

  task: [
    'In a chocolate factory, pipes lead from tank to tank. Tank 0 is the **kettle**, from which everything comes, and tank `tanks - 1` is the **mould**, into which everything goes. An entry `[a, b, most, now]` of `pipes` is a pipe from `a` to `b`. It lets through `most` litres a minute at most, and its meter shows `now`. No pipe leads into the kettle or out of the mould.',
    'The meters can only all be right if no pipe carries less than 0 litres or more than its `most`, and if in every tank **between** kettle and mould just as much arrives as leaves.',
    'Return how many litres a minute arrive in the mould. If some meter must be wrong, return `-1`.',
  ],
  call: {
    name: 'whatArrives',
    takes: {
      tanks: { type: 'int', label: 'Tanks', min: 2, max: 50000, most: 8 },
      pipes: { type: 'int[][]', label: 'Pipes', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 10 },
    },
    gives: 'long',
    valid({ tanks, pipes }) {
      if (pipes.some((p) => p.length !== 4)) return 'Each pipe needs four numbers, such as [0, 1, 7, 5].'
      for (const [a, b, most] of pipes) {
        if (Math.min(a, b) < 0 || Math.max(a, b) >= tanks) return `The tanks have the numbers 0 to ${tanks - 1}.`
        if (a === b) return 'A pipe has to lead to another tank.'
        if (b === 0) return 'No pipe leads into the kettle, tank 0.'
        if (a === tanks - 1) return `No pipe leads out of the mould, tank ${tanks - 1}.`
        if (most < 1) return 'Each pipe lets through at least 1 litre.'
      }
    },
  },
  examples: [
    { in: { tanks: 6, pipes: [[1, 2, 6, 2], [0, 1, 7, 5], [4, 3, 5, 1], [3, 5, 9, 4], [0, 2, 4, 4], [2, 4, 8, 6], [1, 3, 3, 3], [4, 5, 5, 5]] }, out: 9, why: 'No pipe carries too much. Tank 1 gets 5 and gives 2 + 3, tank 2 gets 6, tank 3 gets 4, tank 4 gets 6, and each passes on just that. 4 + 5 litres arrive.' },
    { in: { tanks: 4, pipes: [[0, 2, 8, 6], [2, 1, 5, 4], [1, 3, 9, 5], [2, 3, 2, 1]] }, out: -1, why: 'Tank 2 gets 6 litres and gives 5, tank 1 gets 4 and gives 5. Kettle and mould agree on 6, but the tanks in between do not.' },
    { in: { tanks: 3, pipes: [[1, 2, 3, 4], [0, 1, 5, 4]] }, out: -1, why: 'Tank 1 is fine, but the pipe to the mould cannot carry 4 litres. It lets through 3.' },
  ],
  limits: [
    { is: '2 to 50,000 tanks', so: 'Reading all pipes again for each tank makes 5 billion looks.' },
    { is: '0 to 100,000 pipes, `most` up to 1,000,000,000', so: 'Many pipes can lead into one tank. Their sum does not fit into 32 bits.' },
    { is: '`now` from -1,000,000,000 to 1,000,000,000', so: 'A broken meter can show anything, also a number below 0.' },
  ],
  hints: [
    'There are two rules. One of them can be checked for each pipe by itself. Which one?',
    'The other rule is about a tank. Which single number tells you that as much arrives as leaves?',
    'Each pipe changes only two tanks: it takes something from one and brings it to the other. So you do not have to look for the pipes of a tank. Let each pipe come to its tanks.',
  ],
  asks: {
    views: { pipes: PIPES },
    *steps({ tanks, pipes }) {
      const draw = factory(tanks, pipes)
      yield { say: 'Six tanks. Each pipe shows how much flows through it, and behind the line how much it can carry.', pipes: draw({ now: [0], good: [5] }) }
      yield { say: 'No number in front is larger than the one behind it. So no pipe carries too much.', pipes: draw({ now: [0], good: [5] }) }
      yield { say: '4 + 2 = 6 litres arrive in tank 2, and 6 leave it. In the tanks 1, 3 and 4 it is right as well.', pipes: draw({ pair: [2] }, { good: [[0, 2], [1, 2]], now: [[2, 4]] }) }
      yield { say: 'So all meters can be right, and 4 + 5 = 9 litres a minute arrive in the mould.', pipes: draw({ good: [5] }, { good: [[3, 5], [4, 5]] }) }
    },
  },
  hidden: [
    { name: 'No pipe at all', in: { tanks: 2, pipes: [] }, breaks: 'Returning -1 for an empty factory. Nothing flows, and that breaks no rule, so the answer is 0.' },
    { name: 'One gives more than it gets', in: { tanks: 4, pipes: [[0, 2, 9, 3], [2, 1, 6, 4], [1, 3, 5, 4]] }, breaks: 'Looking only for tanks that run over. No tank keeps anything here, but tank 2 gives a litre that never came.', catches: ['Looks only at the largest amounts'] },
    { name: 'One litre is left behind', in: { tanks: 4, pipes: [[0, 1, 9, 7], [1, 2, 7, 6], [2, 3, 6, 6]] }, breaks: 'Looking only at the largest amounts. Each pipe is fine, but tank 1 would run over.', catches: ['Looks only at the largest amounts'] },
    { name: 'A litre from nowhere', in: { tanks: 5, pipes: [[0, 1, 4, 3], [1, 4, 6, 4], [0, 3, 9, 5], [3, 4, 5, 4]] }, breaks: 'Comparing only what leaves the kettle with what arrives in the mould. Both are 8, but two tanks are wrong.', catches: ['Compares only kettle and mould', 'Looks only at the largest amounts'] },
    { name: 'A little too much', in: { tanks: 3, pipes: [[0, 1, 5, 6], [1, 2, 8, 6]] }, breaks: 'Looking only at the tanks. They are fine, but the first pipe carries one litre more than it can.', catches: ['Forgets the largest amounts'] },
    { name: 'Just full', in: { tanks: 3, pipes: [[0, 1, 2, 2], [0, 1, 3, 3], [1, 2, 5, 5]] }, breaks: 'Asking for less than the most. A pipe may be quite full. And the two pipes side by side both count.', catches: ['Knows only one pipe between two tanks', 'Does not let a pipe be full'] },
    { name: 'A meter below zero', in: { tanks: 4, pipes: [[0, 1, 9, 5], [1, 2, 9, 8], [2, 1, 4, 3], [0, 2, 6, -2], [2, 3, 7, 3]] }, breaks: 'Forgetting that nothing can flow backwards. All tanks are fine, but one pipe shows -2.', catches: ['Lets meters be below zero'] },
    { name: 'A litre below zero', in: { tanks: 3, pipes: [[0, 1, 4, 3], [0, 1, 4, -1], [1, 2, 9, 2]] }, breaks: 'Adding up the pipes between two tanks before looking at each one.', catches: ['Lets meters be below zero'] },
    { name: 'Round and round', in: { tanks: 5, pipes: [[1, 2, 3, 2], [0, 4, 6, 1], [2, 3, 2, 2], [2, 4, 5, 0], [3, 1, 4, 2]] }, breaks: 'Walking from the kettle along the pipes, or taking 0 for a broken meter. A ring of three tanks and an empty pipe break no rule.' },
    { name: 'The ring that loses something', in: { tanks: 5, pipes: [[1, 2, 3, 3], [0, 4, 6, 4], [2, 3, 2, 2], [3, 1, 4, 3]] }, breaks: 'Checking only tanks that can be reached from the kettle. The ring stands apart, and its meters contradict each other.', catches: ['Compares only kettle and mould'] },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => works(r, n), breaks: 'Reading all pipes again for each tank. That makes 5 billion looks.', catches: ['ask-every-tank', 'Checks the kettle and the mould as well', 'Counts in 32 bits'] },
    { name: 'Largest size, a litre goes astray', size: 50000, make: (r, n) => astray(works(r, n)), want: () => -1, breaks: 'Comparing only kettle and mould. A single litre is missing in one of the last tanks and turns up in another.', catches: ['ask-every-tank', 'Compares only kettle and mould', 'Looks only at the largest amounts'] },
    { name: 'Largest size, far below zero', size: 50000, make: (r, n) => { const { tanks, pipes } = works(r, n), pipe = pipes.find((p) => p[3] === 1000000000); pipe[3] = -1000000000; return { tanks, pipes } }, want: () => -1, breaks: 'Looking only at tanks. This pipe leads straight from the kettle to the mould, so no tank in between notices that its meter is broken.', catches: ['Lets meters be below zero'] },
    { name: 'Middle size, full pipes', size: 2000, make: (r, n) => ({ tanks: n, pipes: r.shuffle(upTo(n - 2).flatMap((i) => [[0, i + 1, 1000000000, 999999999 - i], [i + 1, n - 1, 1000000000, 999999999 - i]])) }), breaks: 'Adding up what arrives in the mould with 32 bits. Each tank is small enough, but all together are not.', catches: ['Counts in 32 bits'] },
    { name: 'Largest amounts', size: 100000, make: (r, n) => ({ tanks: 3, pipes: r.shuffle(upTo(n).map((i) => [i % 2, 1 + (i % 2), 1000000000, 1000000000]).slice(0, n - (n % 2))) }), want: ({ pipes }) => (pipes.length / 2) * 1000000000, breaks: 'Counting in 32 bits. 50,000 full pipes bring 50,000 billion litres, and the true sum is far too large for that.', catches: ['Counts in 32 bits', 'Knows only one pipe between two tanks'] },
  ],
  random(r, n) {
    const tanks = n ?? r.int(2, 6), flow = new Map()
    for (let walk = r.int(n ? 1 : 0, n ? 2 * n : 4); walk > 0; walk--) {
      const litres = r.int(1, 4)
      let at = 0
      for (let more = r.int(0, 2); more > 0 && tanks > 2; more--) {
        const go = r.int(1, tanks - 2)
        if (go !== at && !flow.has(go * tanks + at)) { bring(flow, at * tanks + go, litres); at = go }
      }
      bring(flow, at * tanks + tanks - 1, litres)
    }
    const pipes = r.shuffle([...flow].slice(0, 100000).map(([key, now]) => [Math.floor(key / tanks), key % tanks, now + r.int(0, 3), now]))
    // Half of them get a meter that is wrong
    if (pipes.length && r.chance(0.5)) { const pipe = r.pick(pipes), kind = r.int(0, 2); if (kind === 0) pipe[3]++; else if (kind === 1) pipe[2] = Math.max(1, pipe[3] - 1); else pipe[3] = -pipe[3] }
    return { tanks, pipes }
  },
  worst: (n) => ({ tanks: n, pipes: upTo(n - 1).flatMap((i) => [[i, i + 1, 9, 3], [i, i + 1, 9, 2]]) }),

  approaches: [
    {
      id: 'ask-every-tank',
      name: 'Ask every tank for its pipes',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'For each of the n tanks between kettle and mould all m pipes are read. With 50,000 tanks and 100,000 pipes that makes 5 billion looks, though each pipe belongs to only two tanks.',
      idea: [
        'First check each pipe by itself: its meter must not show less than 0 or more than `most`.',
        'Then take one tank after the other, without the kettle and the mould. Go through all pipes, add what arrives there and take off what leaves. If something other than 0 is left, a meter must be wrong.',
        'If every tank is fine, add up the pipes that lead into the mould.',
      ],
      right: 'These are just the two rules of the task, one after the other. Each pipe and each tank in between is looked at, so a broken rule is always found. And if none is broken, the numbers on the meters are possible, so they can all be right.',
      use: 'For a handful of tanks, or if you only want to check a single one.',
      views: { pipes: PIPES },
      *steps({ tanks, pipes }) {
        const draw = factory(tanks, pipes), ends = { now: [0], good: [tanks - 1] }
        const bad = pipes.find(([, , most, now]) => now < 0 || now > most)
        if (bad) { yield { at: 'pipe', say: `The pipe from ${bad[0]} to ${bad[1]} shows ${bad[3]}, but it can carry 0 to ${bad[2]}. So this meter is wrong. Return -1.`, vars: {}, pipes: draw(ends, { bad: [bad.slice(0, 2)] }) }; return -1 }
        yield { at: 'limit', say: pipes.length ? 'Each pipe carries at least 0 and at most what it can. Now come the tanks.' : 'There is no pipe, so no meter can be wrong.', vars: {}, pipes: draw(ends) }
        for (let tank = 1; tank < tanks - 1; tank++) {
          const into = pipes.filter((p) => p[1] === tank), out = pipes.filter((p) => p[0] === tank), sum = (list) => list.reduce((s, p) => s + p[3], 0)
          const fine = sum(into) === sum(out), show = (list) => (list.length > 1 ? `${list.map((p) => p[3]).join(' + ')} = ${sum(list)}` : `${sum(list)}`)
          yield { at: fine ? 'count' : ['count', 'tank'], say: `Tank ${tank}: ${show(into)} in, ${show(out)} out. ${fine ? 'That is right.' : 'That cannot be, so some meter is wrong. Return -1.'}`, vars: { tank, balance: sum(into) - sum(out) }, pipes: draw({ [fine ? 'pair' : 'bad']: [tank] }, { good: into.map((p) => p.slice(0, 2)), now: out.map((p) => p.slice(0, 2)) }) }
          if (!fine) return -1
        }
        const last = pipes.filter((p) => p[1] === tanks - 1), total = last.reduce((s, p) => s + p[3], 0)
        yield { at: 'end', say: last.length ? `All tanks are fine. ${last.map((p) => p[3]).join(' + ')}${last.length > 1 ? ` = ${total}` : ''} litres a minute arrive in the mould.` : 'All tanks are fine, and no pipe leads to the mould. Return 0.', vars: {}, pipes: draw({ good: [tanks - 1] }, { good: last.map((p) => p.slice(0, 2)) }) }
        return total
      },
      code: {
        python: `
def what_arrives(tanks, pipes):
    for a, b, most, now in pipes:
        if now < 0 or now > most:              #@ pipe limit
            return -1                          #@ pipe
    for tank in range(1, tanks - 1):
        balance = 0
        for a, b, most, now in pipes:
            if b == tank:
                balance += now                 #@ count
            if a == tank:
                balance -= now                 #@ count
        if balance != 0:
            return -1                          #@ tank
    return sum(now for a, b, most, now in pipes if b == tanks - 1)   #@ end
`,
        js: `
function whatArrives(tanks, pipes) {
  for (const [, , most, now] of pipes) {
    if (now < 0 || now > most) return -1;      //@ pipe limit
  }
  for (let tank = 1; tank < tanks - 1; tank++) {
    let balance = 0;
    for (const [a, b, , now] of pipes) {
      if (b === tank) balance += now;          //@ count
      if (a === tank) balance -= now;          //@ count
    }
    if (balance !== 0) return -1;              //@ tank
  }
  let total = 0;
  for (const [, b, , now] of pipes) if (b === tanks - 1) total += now;
  return total;                                //@ end
}
`,
        java: `
class Solution {
  static long whatArrives(int tanks, int[][] pipes) {
    for (int[] pipe : pipes) {
      if (pipe[3] < 0 || pipe[3] > pipe[2]) return -1;   //@ pipe limit
    }
    for (int tank = 1; tank < tanks - 1; tank++) {
      long balance = 0;
      for (int[] pipe : pipes) {
        if (pipe[1] == tank) balance += pipe[3];   //@ count
        if (pipe[0] == tank) balance -= pipe[3];   //@ count
      }
      if (balance != 0) return -1;             //@ tank
    }
    long total = 0;
    for (int[] pipe : pipes) if (pipe[1] == tanks - 1) total += pipe[3];
    return total;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long whatArrives(int tanks, const vector<vector<int>>& pipes) {
  for (const auto& pipe : pipes) {
    if (pipe[3] < 0 || pipe[3] > pipe[2]) return -1;   //@ pipe limit
  }
  for (int tank = 1; tank < tanks - 1; tank++) {
    long long balance = 0;
    for (const auto& pipe : pipes) {
      if (pipe[1] == tank) balance += pipe[3];   //@ count
      if (pipe[0] == tank) balance -= pipe[3];   //@ count
    }
    if (balance != 0) return -1;               //@ tank
  }
  long long total = 0;
  for (const auto& pipe : pipes) if (pipe[1] == tanks - 1) total += pipe[3];
  return total;                                //@ end
}
`,
      },
    },
    {
      id: 'one-balance-per-tank',
      name: 'Keep one balance for each tank',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each of the m pipes is read once and changes two numbers. Then each of the n tanks is looked at once. For the largest factory that makes 150,000 looks in all.',
      idea: [
        'Keep a number for each tank, its `balance`: what has arrived minus what has left. All begin at 0.',
        'Read each pipe once. If its meter shows too little or too much, you are done. Otherwise take the litres off the tank where it begins, and add them to the one where it ends.',
        'In the end every tank between kettle and mould must be back at 0. The balance of the mould is the answer: nothing leaves it, so it holds all that has arrived.',
      ],
      right: 'The balance of a tank is changed by exactly the pipes that touch it, each once. So after the last pipe it is the sum of what arrives minus the sum of what leaves, and 0 means that both are the same. The order of the pipes does not matter for a sum.',
      use: 'To check any flow, for example the result of a program that looks for the largest one. Checking is much easier than finding, so always do it. The same balance also works for accounts, stocks and moving boxes.',
      views: { pipes: COUNTED },
      *steps({ tanks, pipes }) {
        const draw = factory(tanks, pipes), balance = Array(tanks).fill(0), notes = () => Object.fromEntries(balance.map((b, i) => [i, `${b}`])), done = []
        yield { at: 'begin', say: 'Each tank begins with the balance 0.', vars: {}, pipes: draw({}, {}, notes()) }
        for (const [a, b, most, now] of pipes) {
          if (now < 0 || now > most) { yield { at: 'pipe', say: `The pipe from ${a} to ${b} shows ${now}, but it can carry 0 to ${most}. So this meter is wrong. Return -1.`, vars: {}, pipes: draw({}, { bad: [[a, b]], kept: done }, notes()) }; return -1 }
          balance[a] -= now
          balance[b] += now
          yield { at: ['limit', 'move'], say: `${now} of at most ${most} litres flow from ${a} to ${b}. Tank ${a} now has ${balance[a]}, tank ${b} has ${balance[b]}.`, vars: {}, pipes: draw({ now: [a], pair: [b] }, { now: [[a, b]], kept: done.filter(([x, y]) => x !== a || y !== b) }, notes()) }
          done.push([a, b])
        }
        const wrong = upTo(tanks).find((t) => t > 0 && t < tanks - 1 && balance[t] !== 0)
        if (wrong !== undefined) { yield { at: 'tank', say: `In tank ${wrong} ${Math.abs(balance[wrong])} ${Math.abs(balance[wrong]) === 1 ? 'litre is' : 'litres are'} ${balance[wrong] > 0 ? 'left over' : 'missing'}. So some meter is wrong. Return -1.`, vars: {}, pipes: draw({ bad: [wrong] }, {}, notes()) }; return -1 }
        if (tanks > 2) yield { at: 'check', say: 'Every tank between kettle and mould is back at 0. So all meters can be right.', vars: {}, pipes: draw({ good: upTo(tanks).slice(1, -1) }, {}, notes()) }
        yield { at: 'end', say: `The balance of the mould is ${balance[tanks - 1]}. So many litres arrive there each minute.`, vars: {}, pipes: draw({ good: [tanks - 1] }, {}, notes()) }
        return balance[tanks - 1]
      },
      code: {
        python: `
def what_arrives(tanks, pipes):
    balance = [0] * tanks                      #@ begin
    for a, b, most, now in pipes:
        if now < 0 or now > most:              #@ pipe limit
            return -1                          #@ pipe
        balance[a] -= now                      #@ move
        balance[b] += now                      #@ move
    for tank in range(1, tanks - 1):
        if balance[tank] != 0:                 #@ tank check
            return -1                          #@ tank
    return balance[tanks - 1]                  #@ end
`,
        js: `
function whatArrives(tanks, pipes) {
  const balance = Array(tanks).fill(0);        //@ begin
  for (const [a, b, most, now] of pipes) {
    if (now < 0 || now > most) return -1;      //@ pipe limit
    balance[a] -= now;                         //@ move
    balance[b] += now;                         //@ move
  }
  for (let tank = 1; tank < tanks - 1; tank++) {
    if (balance[tank] !== 0) return -1;        //@ tank check
  }
  return balance[tanks - 1];                   //@ end
}
`,
        java: `
class Solution {
  static long whatArrives(int tanks, int[][] pipes) {
    long[] balance = new long[tanks];          //@ begin
    for (int[] pipe : pipes) {
      int a = pipe[0], b = pipe[1], most = pipe[2], now = pipe[3];
      if (now < 0 || now > most) return -1;    //@ pipe limit
      balance[a] -= now;                       //@ move
      balance[b] += now;                       //@ move
    }
    for (int tank = 1; tank < tanks - 1; tank++) {
      if (balance[tank] != 0) return -1;       //@ tank check
    }
    return balance[tanks - 1];                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long whatArrives(int tanks, const vector<vector<int>>& pipes) {
  vector<long long> balance(tanks, 0);         //@ begin
  for (const auto& pipe : pipes) {
    int a = pipe[0], b = pipe[1], most = pipe[2], now = pipe[3];
    if (now < 0 || now > most) return -1;      //@ pipe limit
    balance[a] -= now;                         //@ move
    balance[b] += now;                         //@ move
  }
  for (int tank = 1; tank < tanks - 1; tank++) {
    if (balance[tank] != 0) return -1;         //@ tank check
  }
  return balance[tanks - 1];                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Checks the kettle and the mould as well', js: checkWith({ first: '0', last: 'tanks' }) },
    { name: 'Forgets the largest amounts', js: checkWith({ bad: 'now < 0' }) },
    { name: 'Lets meters be below zero', js: checkWith({ bad: 'now > most' }) },
    { name: 'Does not let a pipe be full', js: checkWith({ bad: 'now < 0 || now >= most' }) },
    { name: 'Looks only at the largest amounts', js: checkWith({ last: '0' }) },
    { name: 'Compares only kettle and mould', js: checkWith({ last: '0', end: 'balance[0] + balance[tanks - 1] === 0 ? balance[tanks - 1] : -1' }) },
    { name: 'Knows only one pipe between two tanks', js: checkWith({ list: '[...new Map(pipes.map((p) => [p[0] * tanks + p[1], p])).values()]' }) },
    { name: 'Counts in 32 bits', js: checkWith({ end: 'balance[tanks - 1] | 0' }) },
  ],
  mistakes: [
    { title: 'Kettle and mould are different', text: 'Nothing arrives in the kettle, and nothing leaves the mould. If you ask for a balance of 0 there too, every factory in which something flows is refused.', wrong: 'Checks the kettle and the mould as well', shows: { tanks: 2, pipes: [[0, 1, 5, 3]] } },
    { title: 'Only the two ends', text: 'What leaves the kettle must arrive in the mould, that is true. But it is not enough: one tank can lose a litre while another one invents it. Only a look at each tank finds that.', wrong: 'Compares only kettle and mould', shows: { tanks: 4, pipes: [[0, 1, 9, 2], [1, 3, 9, 3], [0, 2, 9, 4], [2, 3, 9, 3]] } },
    { title: 'A flow below zero', text: 'If you compare only with `most`, a meter that shows -2 gets through. Together with another pipe the balance can even be right. Nothing flows backwards through a pipe.', wrong: 'Lets meters be below zero', shows: { tanks: 2, pipes: [[0, 1, 4, -2]] } },
    { title: 'The balance gets too large', text: 'Each meter fits into 32 bits, but 50,000 full pipes into one tank do not. In Java and C++ count with 64 bits. Otherwise the sum wraps round and becomes a wrong number without a warning.' },
  ],
  questions: [
    { q: 'What is this check good for?', a: 'A program that finds the largest flow is long, and a small slip in it is hard to see. With this check you know at once whether its answer is possible. Whether it is also the largest, a line across all pipes tells you: if it is full, no more can flow.' },
    { q: 'Is the sum at the kettle always the same as at the mould?', a: 'Yes, if all tanks in between are fine. Each pipe adds to one balance what it takes from another, so all balances together are 0. If those in between are 0, the two at the ends must cancel each other out.' },
    { q: 'May chocolate go round in circles?', a: 'By these two rules it may, also in a ring that the kettle does not reach. It does no harm to what arrives. If you want to forbid it, look for a ring of pipes that are not empty.' },
    { q: 'Can I tell which meter is wrong?', a: 'If one pipe shows an impossible number, yes. If only tanks are wrong, not always: when a single meter is off, the tanks at its two ends are wrong by the same amount, one up and one down. That leaves the pipes between these two.' },
  ],
  related: ['how-much-flows-through', 'how-much-crosses-the-line', 'is-there-room-for-more', 'weakest-spot-of-a-network'],
}

function bring(flow, key, litres) { flow.set(key, (flow.get(key) ?? 0) + litres) }
/** A large factory in which all is right: each tank gets something from the kettle and passes all it has on to a later one. Four large pipes lead straight to the mould. */
function works(r, n) {
  const order = [...r.shuffle(upTo(n - 2).map((i) => i + 1)), n - 1], have = Array(n).fill(0), pipes = []
  for (const [i, tank] of order.slice(0, -1).entries()) {
    const fresh = r.int(1, 10000), next = order[Math.min(order.length - 1, r.int(i + 1, i + 50))]
    have[tank] += fresh
    have[next] += have[tank]
    pipes.push([0, tank, fresh + r.int(0, 100), fresh], [tank, next, have[tank] + r.int(0, 100), have[tank]])
  }
  for (let i = 0; i < 4; i++) pipes.push([0, n - 1, 1000000000, 1000000000])
  return { tanks: n, pipes: r.shuffle(pipes) }
}
/** One litre vanishes in one of the last two tanks and turns up in the other: one pipe from the kettle carries one more, another one less. */
function astray({ tanks, pipes }) {
  const fresh = pipes.filter((p) => p[0] === 0 && p[1] < tanks - 1 && p[1] > tanks - 4)
  fresh[0][3]++
  fresh[0][2]++
  fresh[1][3]--
  return { tanks, pipes }
}
// The quick way with one thing changed, for the answers that are wrong
function checkWith({ list = 'pipes', bad = 'now < 0 || now > most', first = '1', last = 'tanks - 1', end = 'balance[tanks - 1]' }) {
  return `
function whatArrives(tanks, pipes) {
  const balance = Array(tanks).fill(0);
  for (const [a, b, most, now] of ${list}) {
    if (${bad}) return -1;
    balance[a] -= now;
    balance[b] += now;
  }
  for (let tank = ${first}; tank < ${last}; tank++) {
    if (balance[tank] !== 0) return -1;
  }
  return ${end};
}
`
}
