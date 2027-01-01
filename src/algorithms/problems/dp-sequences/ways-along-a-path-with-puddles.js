const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const wet = (path) => range(0, path.length).filter((i) => path[i] === '~')
const M = 1000000007

export default {
  rank: 19005,
  title: 'Ways along a path with puddles',
  also: ['climbing stairs with broken steps', 'count the ways with forbidden steps', 'stairs with missing steps'],
  level: 'easy',
  parts: { 'dp-sequences': 'climbing-stairs' },
  tags: ['dynamic programming', 'counting', 'remainders'],
  topics: [],
  about: 'One or two slabs with each step, and never into a puddle. In how many ways can you walk the garden path with dry feet?',

  task: [
    'After the rain some slabs of a garden path are under water. `path` has one letter for each slab, in the order in which they lie: `o` is a dry slab, and `~` is a puddle.',
    'You stand on the first slab, which is always dry. With each step you go on by one slab or by two, never back, and you never step into a puddle. Stepping over one is fine.',
    'Return in how many ways you can get to the last slab. If it is under water, or if you can’t get there, that is 0. The count can get huge, so return its remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'waysAlong',
    takes: { path: { type: 'string', label: 'Path', least: 1, upTo: 200000, most: 9, letters: 'o~', lettersSay: 'only the letters o and ~' } },
    gives: 'int',
    valid: ({ path }) => (path[0] === 'o' ? undefined : 'The first slab has to be dry, because you stand on it.'),
  },
  examples: [
    { in: { path: 'oooo~ooo' }, out: 6, why: 'You have to step over the puddle, from the fourth slab to the sixth. Before it there are 3 ways, behind it 2, and each goes with each: 3 · 2.' },
    { in: { path: 'oo~~oo' }, out: 0, why: 'Two puddles side by side are too wide for a step.' },
    { in: { path: 'o~o~o' }, out: 1, why: 'Two large steps are the only way.' },
    { in: { path: 'oooo~' }, out: 0, why: 'The last slab is under water, so nobody can get to it.' },
    { in: { path: 'o' }, out: 1, why: 'You are there already. Not moving at all is the one way.' },
  ],
  limits: [
    { is: '1 to 200,000 slabs', so: 'On a dry path the number of ways has more than 40,000 digits. Nobody can walk them one by one.' },
    { is: 'The remainder is below 1,000,000,007', so: 'The sum of two such remainders still fits into 32 bits, if you divide after every addition.', met: ({ path }) => path.length === 200000 },
  ],
  hints: [
    'Look at the very last step. From which slabs can it come?',
    'So the number of ways to a slab is the sum of two numbers you already know. What is that sum worth when the slab is under water?',
    'You never look back further than two slabs. Which two numbers do you have to carry along, and how do they move on by one slab?',
  ],
  asks: {
    views: { path: { type: 'row', label: 'o is dry, ~ is a puddle', index: false } },
    *steps({ path }) {
      const draw = (say, tone = {}) => ({ say, path: { cells: path, tone } })
      yield draw('Eight slabs after the rain. You stand on the first one, and the fifth is under water.', { now: [0], gone: [4] })
      yield draw('A step takes you to the next slab or to the one after it.', { now: [0], pair: [1, 2], gone: [4] })
      yield draw('Into the puddle? No. This way ends here and does not count.', { kept: [0, 2], bad: [4] })
      yield draw('Here every step lands on a dry slab, so this is one way.', { good: [0, 2, 3, 5, 7], gone: [4] })
      yield draw('And this is another one. Six ways lead to the last slab. Return 6.', { good: [0, 1, 2, 3, 5, 6, 7], gone: [4] })
    },
  },
  hidden: [
    { name: 'Two slabs', in: { path: 'oo' }, breaks: 'Code that reads a third slab without asking whether there is one. The path ends after one small step.' },
    { name: 'One dry slab, one puddle', in: { path: 'o~' }, breaks: 'Counting the small step without looking where it ends. There is nothing behind the puddle either, so the answer is 0.', catches: ['Does not look at the last slab', 'Begins with a dry second slab'] },
    { name: 'The puddle right in front', in: { path: 'o~oo' }, breaks: 'Starting with 1 way to the second slab without looking at it. It is under water, so only one way is left.', catches: ['Begins with a dry second slab'] },
    { name: 'The last slab is wet', in: { path: 'ooo~' }, breaks: 'Adding the two numbers before the end and returning the sum. You can’t stand on the last slab.', catches: ['Does not look at the last slab'] },
    { name: 'Two puddles side by side', in: { path: 'ooo~~ooo' }, breaks: 'Walking on as if the puddles were not there. A step takes you over one of them, never over two.', catches: ['Takes the puddles out of the path'] },
    { name: 'Dry stretches of two', in: { path: 'oo~oo~oo~oo' }, breaks: 'Letting a large step begin in front of a puddle’s neighbour. Each puddle can be crossed from one slab only, so there is a single way.', catches: ['Adds the stretches up', 'Takes the puddles out of the path'] },
    { name: 'No rain at all', in: { path: 'oooooooooo' }, breaks: 'Code that waits for a puddle to begin counting. Ten dry slabs have 55 ways.' },
    { name: 'Two long stretches', in: { path: 'oooooo~oooooo' }, breaks: 'Adding what has to be multiplied. Each of the 8 ways in front goes with each of the 8 behind.', catches: ['Adds the stretches up'] },
    { name: 'Fifty dry slabs', make: () => ({ path: 'o'.repeat(50) }), want: () => 586268941, breaks: 'Forgetting the remainder. There are 12,586,269,025 ways.', catches: ['every-way'] },
    { name: 'Ninety dry slabs', make: () => ({ path: 'o'.repeat(90) }), breaks: 'Dividing only at the very end. By then the sum has 19 digits, more than a JavaScript number can hold.', catches: ['every-way', 'Takes the remainder at the end only'] },
    { name: 'Largest size, with some puddles', size: 200000, make: 'random', breaks: 'Walking every way. Even a path of 100 slabs has more of them than a computer can count in a lifetime.', catches: ['every-way'] },
    { name: 'Largest size, all dry', size: 200000, make: 'worst', breaks: 'Any sum without a remainder. The true count has more than 40,000 digits.', catches: ['every-way', 'Takes the remainder at the end only'] },
    { name: 'Largest size, two puddles at the end', size: 200000, make: (r, n) => ({ path: `${'o'.repeat(n - 3)}~~o` }), want: () => 0, breaks: 'Walking 199,997 slabs in every way, only to stand in front of two puddles each time.', catches: ['every-way', 'Takes the puddles out of the path'] },
  ],
  random: (r, n = null) => {
    let path = 'o'
    const long = n ?? r.int(1, 9)
    while (path.length < long) path += r.chance(0.2) && (n === null || path.at(-1) === 'o') ? '~' : 'o'
    return { path: n ? `${path.slice(0, -1)}o` : path }
  },
  worst: (n) => ({ path: 'o'.repeat(n) }),

  approaches: [
    {
      id: 'every-way',
      name: 'Walk every way',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every dry slab can split the way in two. 30 dry slabs have 832,040 ways, 60 already more than 1,500 billion.',
      idea: [
        'From a slab there are two steps. Walk both, and add up how many ways each of them has to the last slab.',
        'A step into a puddle or beyond the end is worth 0 ways, and the last slab itself is worth 1.',
      ],
      right: 'Two ways that begin with a different step are different, so nothing is counted twice. Every way begins with one of the two steps, so nothing is missing either. The same is true again at the next slab.',
      use: 'For a path of up to 30 slabs, and to check a faster solution on short paths.',
      views: { path: { type: 'row', label: 'the way so far', index: false } },
      *steps({ path }) {
        const last = path.length - 1, gone = wet(path), todo = [[0]]
        const draw = (at, say, vars, tone) => ({ at, say, vars, path: { cells: path, tone: { gone: gone.filter((i) => !Object.values(tone).flat().includes(i)), ...tone } } })
        yield draw(last ? 'split' : 'there', last ? 'From the first slab take the small step first. The large one is tried when everything behind the small one is done.' : 'The first slab is the last one too.', {}, { now: [0] })
        let found = 0, blocked = 0
        while (todo.length) {
          const way = todo.pop(), at = way.at(-1)
          if (at > last) continue
          if (path[at] === '~') {
            if (!blocked++) yield draw('wet', `Slab ${at + 1} is a puddle. This way is worth 0. Go back and try the next step.`, { found }, { kept: way.slice(0, -1), bad: [at] })
            continue
          }
          if (at === last) {
            found++
            yield draw('there', `Way ${found}: slabs ${spoken(way.map((i) => i + 1))}.${found === 1 ? '' : ' Another way to the end.'}`.replace('slabs 1.', 'just slab 1.'), { found }, { good: way })
            continue
          }
          todo.push([...way, at + 2], [...way, at + 1])
        }
        yield draw('end', `${blocked > 1 ? `${blocked} times a step led into water. ` : ''}${found === 0 ? 'No way leads' : found === 1 ? '1 way leads' : `${found} ways lead`} to the last slab.`, { found }, path[last] === 'o' ? { good: [last] } : { bad: [last] })
        return found % M
      },
      code: {
        python: `
def ways_along(path):
    last = len(path) - 1

    def walk(at):
        if at > last or path[at] == '~':
            return 0                                   #@ wet
        if at == last:
            return 1                                   #@ there
        return (walk(at + 1) + walk(at + 2)) % 1_000_000_007  #@ split

    return walk(0)                                     #@ end
`,
        js: `
function waysAlong(path) {
  const last = path.length - 1;

  function walk(at) {
    if (at > last || path[at] === '~') return 0;       //@ wet
    if (at === last) return 1;                         //@ there
    return (walk(at + 1) + walk(at + 2)) % 1000000007;  //@ split
  }

  return walk(0);                                      //@ end
}
`,
        java: `
class Solution {
  static int waysAlong(String path) {
    return walk(0, path);                              //@ end
  }

  static int walk(int at, String path) {
    int last = path.length() - 1;
    if (at > last || path.charAt(at) == '~') return 0;  //@ wet
    if (at == last) return 1;                          //@ there
    return (walk(at + 1, path) + walk(at + 2, path)) % 1_000_000_007;  //@ split
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int walk(int at, const string& path) {
  int last = path.size() - 1;
  if (at > last || path[at] == '~') return 0;          //@ wet
  if (at == last) return 1;                            //@ there
  return (walk(at + 1, path) + walk(at + 2, path)) % 1000000007;  //@ split
}

int waysAlong(string path) {
  return walk(0, path);                                //@ end
}
`,
      },
    },
    {
      id: 'dry-stretches',
      name: 'Cut the path at its puddles',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each slab is read once and causes one addition. Each puddle causes one multiplication, and that needs 64 bits before the remainder is taken.',
      idea: [
        'A puddle leaves no choice. You have to stand on the slab in front of it, take a large step, and land right behind it. So every way passes these two slabs.',
        'That cuts the path into dry stretches, and what you do on one of them has nothing to do with the others. Count the ways for each stretch, 1, 1, 2, 3, 5, 8 and so on for 1, 2, 3, 4, 5, 6 slabs, and multiply.',
        'If a stretch has no slab at all, two puddles lie side by side or the last slab is wet. Then the answer is 0.',
      ],
      right: 'A way along the whole path is one way along each stretch, put together with the forced steps in between. Any choice for the first stretch goes with any choice for the second, so the numbers are multiplied. On a dry stretch the last step comes from one of the two slabs before, so each number is the sum of the two before it.',
      use: 'When there are few puddles on a very long path, since the numbers for dry stretches can be looked up. It also shows why one more puddle can change so much.',
      views: { path: { type: 'row', label: 'path, a frame for the dry stretch', index: false }, counts: { type: 'row', label: 'ways from the first slab of the stretch', index: false } },
      *steps({ path }) {
        const n = path.length, counts = Array(n).fill('')
        let whole = 1, before = 0, here = 1, start = 0
        const draw = (at, say, vars, tone = {}, span) => ({ at, say, vars, path: { cells: path, tone: { gone: wet(path) }, span: span ? { stretch: span } : {} }, counts: { cells: [...counts], tone } })
        yield draw('begin', 'Nothing is counted yet, so the product is 1. Read the path slab by slab.', { whole })
        for (let i = 0; i <= n; i++) {
          if (i < n && path[i] === 'o') {
            if (i > start) [before, here] = [here, (before + here) % M]
            counts[i] = here
            continue
          }
          const size = i - start, last = i === n ? 'The path ends' : `Slab ${i + 1} is a puddle`
          if (!size) { yield draw('gap', `${last}, and there is no dry slab in front of it. Nobody gets across. The answer is 0.`, { whole: 0 }, i < n ? { bad: [i] } : { bad: [n - 1] }); return 0 }
          const old = whole
          whole = Number((BigInt(whole) * BigInt(here)) % BigInt(M))
          yield draw([...(size > 1 ? ['grow'] : []), 'multiply'], `${last}. The stretch before it has ${size === 1 ? '1 slab' : `${size} slabs`} and ${ways(here)}. ${old} · ${here} = ${whole}.`, { whole }, { good: [i - 1], now: range(start, i - 1) }, [start, i - 1])
          before = 0; here = 1; start = i + 1
        }
        yield draw('end', `All stretches together: ${ways(whole)}.`, { whole })
        return whole
      },
      code: {
        python: `
def ways_along(path):
    whole, before, here, slabs = 1, 0, 1, 0            #@ begin
    for slab in path + '~':
        if slab == 'o':
            slabs += 1
            if slabs > 1:
                before, here = here, (before + here) % 1_000_000_007  #@ grow
        else:
            if slabs == 0:
                return 0                               #@ gap
            whole = whole * here % 1_000_000_007       #@ multiply
            before, here, slabs = 0, 1, 0
    return whole                                       #@ end
`,
        js: `
function waysAlong(path) {
  let whole = 1, before = 0, here = 1, slabs = 0;      //@ begin
  for (const slab of path + '~') {
    if (slab === 'o') {
      slabs++;
      if (slabs > 1) [before, here] = [here, (before + here) % 1000000007];  //@ grow
    } else {
      if (slabs === 0) return 0;                       //@ gap
      whole = Number((BigInt(whole) * BigInt(here)) % 1000000007n);  //@ multiply
      before = 0;
      here = 1;
      slabs = 0;
    }
  }
  return whole;                                        //@ end
}
`,
        java: `
class Solution {
  static int waysAlong(String path) {
    long whole = 1, before = 0, here = 1;              //@ begin
    int slabs = 0;                                     //@ begin
    for (char slab : (path + "~").toCharArray()) {
      if (slab == 'o') {
        slabs++;
        if (slabs > 1) {
          long sum = (before + here) % 1_000_000_007;  //@ grow
          before = here;                               //@ grow
          here = sum;                                  //@ grow
        }
      } else {
        if (slabs == 0) return 0;                      //@ gap
        whole = whole * here % 1_000_000_007;          //@ multiply
        before = 0;
        here = 1;
        slabs = 0;
      }
    }
    return (int) whole;                                //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int waysAlong(string path) {
  long long whole = 1, before = 0, here = 1;           //@ begin
  int slabs = 0;                                       //@ begin
  for (char slab : path + "~") {
    if (slab == 'o') {
      slabs++;
      if (slabs > 1) {
        long long sum = (before + here) % 1000000007;  //@ grow
        before = here;                                 //@ grow
        here = sum;                                    //@ grow
      }
    } else {
      if (slabs == 0) return 0;                        //@ gap
      whole = whole * here % 1000000007;               //@ multiply
      before = 0;
      here = 1;
      slabs = 0;
    }
  }
  return whole;                                        //@ end
}
`,
      },
    },
    {
      id: 'two-numbers',
      name: 'Carry two numbers along',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition for each slab and two numbers to remember. 200,000 slabs take 200,000 additions.',
      idea: [
        'Ask each slab: how many ways end here? The last step came from the slab before or from the one before that. So add the numbers of these two.',
        'A puddle gets a **0**, because no way ends in it. Nothing else is special: the next slabs add this 0 like any other number.',
        'Two slabs back is as far as you ever look, so two numbers are enough.',
      ],
      right: 'Each way to a dry slab ends with a small step or with a large one, and never with both. Without this step it is a way to one of the two slabs before. So the sum counts every way exactly once. With a 0 in the puddle, no way that ends in the water is carried on, and a way over it comes from the slab in front of the puddle alone.',
      use: 'Always here. Forbidden places are a 0 in the table in many questions of this kind, along a row as well as in a grid.',
      views: { path: { type: 'grid', label: 'ways to each slab' } },
      *steps({ path }) {
        const n = path.length, counts = [1]
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, path: { rows: [[...path], range(0, n).map((i) => counts[i] ?? '')], top: range(1, n + 1), left: ['slab', 'ways'], tone: { gone: wet(path).map((i) => [0, i]), ...tone }, arrows } })
        let before = 0, here = 1
        yield draw('begin', 'You stand on slab 1. There is one way to be there, and no slab lies before it.', { before, here }, { now: [[1, 0]] })
        for (let i = 1; i < n; i++) {
          const dry = path[i] === 'o', next = dry ? (before + here) % M : 0
          const say = dry ? (i === 1 ? 'Slab 2 is dry. Only the small step leads here, so it has 1 way as well.' : `Slab ${i + 1} is dry: ${before} from two slabs back, ${here} from the slab before. ${before} + ${here} = ${next}.`) : `Slab ${i + 1} is a puddle. No way may end here, so it gets a 0.`
          counts.push(next)
          yield draw(dry ? 'dry' : 'wet', say, { before: here, here: next }, { [dry ? 'now' : 'bad']: [[1, i]] }, dry ? [...(i > 1 ? [[[1, i - 2], [1, i]]] : []), [[1, i - 1], [1, i]]] : [])
          before = here
          here = next
        }
        yield draw('end', `The last slab has ${ways(here)}.`, { here }, { good: [[1, n - 1]] })
        return here
      },
      code: {
        python: `
def ways_along(path):
    before, here = 0, 1                                #@ begin
    for slab in path[1:]:
        if slab == '~':
            before, here = here, 0                     #@ wet
        else:
            before, here = here, (before + here) % 1_000_000_007  #@ dry
    return here                                        #@ end
`,
        js: `
function waysAlong(path) {
  let before = 0, here = 1;                            //@ begin
  for (let i = 1; i < path.length; i++) {
    if (path[i] === '~') {
      before = here;                                   //@ wet
      here = 0;                                        //@ wet
    } else {
      const sum = (before + here) % 1000000007;        //@ dry
      before = here;                                   //@ dry
      here = sum;                                      //@ dry
    }
  }
  return here;                                         //@ end
}
`,
        java: `
class Solution {
  static int waysAlong(String path) {
    int before = 0, here = 1;                          //@ begin
    for (int i = 1; i < path.length(); i++) {
      if (path.charAt(i) == '~') {
        before = here;                                 //@ wet
        here = 0;                                      //@ wet
      } else {
        int sum = (before + here) % 1_000_000_007;     //@ dry
        before = here;                                 //@ dry
        here = sum;                                    //@ dry
      }
    }
    return here;                                       //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int waysAlong(string path) {
  int before = 0, here = 1;                            //@ begin
  for (size_t i = 1; i < path.size(); i++) {
    if (path[i] == '~') {
      before = here;                                   //@ wet
      here = 0;                                        //@ wet
    } else {
      int sum = (before + here) % 1000000007;          //@ dry
      before = here;                                   //@ dry
      here = sum;                                      //@ dry
    }
  }
  return here;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the puddles out of the path',
      js: `
function waysAlong(path) {
  let before = 0, here = 1;
  for (let i = 1; i < path.length; i++) {
    if (path[i] === '~') continue;
    [before, here] = [here, (before + here) % 1000000007];
  }
  return here;
}
`,
    },
    {
      name: 'Adds the stretches up',
      js: `
function waysAlong(path) {
  let whole = 0;
  for (const stretch of path.split('~')) {
    if (stretch === '') return 0;
    let before = 0, here = 1;
    for (let i = 1; i < stretch.length; i++) [before, here] = [here, (before + here) % 1000000007];
    whole = (whole + here) % 1000000007;
  }
  return whole;
}
`,
    },
    {
      name: 'Begins with a dry second slab',
      js: `
function waysAlong(path) {
  const ways = [1, 1];
  for (let i = 2; i < path.length; i++) {
    ways.push(path[i] === '~' ? 0 : (ways[i - 1] + ways[i - 2]) % 1000000007);
  }
  return ways[path.length - 1];
}
`,
    },
    {
      name: 'Does not look at the last slab',
      js: `
function waysAlong(path) {
  const ways = [1], last = path.length - 1;
  for (let i = 1; i < last; i++) {
    ways.push(path[i] === '~' ? 0 : (ways[i - 1] + (ways[i - 2] ?? 0)) % 1000000007);
  }
  return last === 0 ? 1 : (ways[last - 1] + (ways[last - 2] ?? 0)) % 1000000007;
}
`,
    },
    {
      name: 'Takes the remainder at the end only',
      js: `
function waysAlong(path) {
  let before = 0, here = 1;
  for (let i = 1; i < path.length; i++) {
    [before, here] = [here, path[i] === '~' ? 0 : before + here];
  }
  return here % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Skipping the puddle in the loop', text: 'With a `continue` the two numbers do not move on, as if the slab were not there. Then the slab behind it can be reached by a small step. A puddle takes its place in the row, with a 0.', wrong: 'Takes the puddles out of the path', shows: { path: 'ooo~~ooo' } },
    { title: 'Setting the first two slabs by hand', text: 'On a dry path both have one way, and many solutions begin with these two. Here the second slab can be a puddle, so it needs the same question as all others.', wrong: 'Begins with a dry second slab', shows: { path: 'o~oo' } },
    { title: 'Adding instead of multiplying', text: 'Whoever cuts the path at its puddles has to multiply the stretches. Each way in front of the water can be followed by each way behind it.', wrong: 'Adds the stretches up', shows: { path: 'oooo~oooo' } },
    { title: 'Taking the remainder too late', text: 'From 79 dry slabs on the count is too large for the exact whole numbers of JavaScript, and from 93 on for 64 bits. Python keeps the exact number, but it gets so long that adding takes ages. Divide after every addition.' },
  ],
  questions: [
    { q: 'Why may I take the remainder after every addition?', a: 'Because the remainder of a sum depends only on the remainders of its parts. What you throw away is a multiple of 1,000,000,007, and it would be thrown away at the end anyway.' },
    { q: 'Why does a path of one slab have one way and not none?', a: 'Not moving at all is a way to be where you already are. The table needs this 1 as well, because every later number grows out of it. With a 0 at the start everything would stay 0.' },
    { q: 'What if a step could be three slabs long?', a: 'Then three numbers run along, and each dry slab gets their sum. Two puddles side by side can then be crossed, three can’t.' },
    { q: 'Can an answer of 0 mean something else than no way?', a: 'In theory yes, if the true count is a multiple of 1,000,000,007. The task asks only for the remainder, so 0 is right in both cases.' },
  ],
  related: ['ways-to-climb-the-stairs', 'cheapest-way-up-the-stairs', 'ways-through-a-grid', 'a-very-long-staircase', 'ways-to-read-digits-as-letters'],
}
