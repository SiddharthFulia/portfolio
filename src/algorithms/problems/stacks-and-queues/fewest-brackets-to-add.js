const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const people = (n) => (n === 0 ? 'nobody' : n === 1 ? 'one visitor' : `${n} visitors`)

export default {
  rank: 732,
  title: 'Fewest brackets to add',
  known: ['balanced brackets'],
  also: ['minimum add to make parentheses valid', 'minimum insertions to balance brackets', 'how many brackets are missing'],
  level: 'easy',
  sections: ['greedy'],
  tags: ['stack', 'counting', 'greedy'],
  topics: ['stacks'],
  about: 'Some brackets were forgotten. How many must be written in at least, so that each one finds its partner?',

  task: [
    'The porter of a small museum writes a `(` when a visitor comes in and a `)` when a visitor goes out. Before the museum opens nobody is inside, and when it closes everybody has left. So each `(` should have a `)` that belongs to it, somewhere behind it.',
    'But the porter forgets things. You get the row of brackets in `log`. Return how many brackets have to be written in at least, at any places you like, so that the row can be true. What stands there already stays as it is.',
  ],
  call: {
    name: 'fewestToAdd',
    takes: { log: { type: 'string', label: 'Brackets', least: 0, upTo: 100000, most: 10, letters: '()', lettersSay: 'only the round brackets ( and\u00a0)' } },
    gives: 'int',
  },
  examples: [
    { in: { log: '(())))(()(' }, out: 4, why: 'Two\u00a0) come when nobody is inside, so two\u00a0( are missing. At the end two visitors are still inside, so two\u00a0) are missing as well.' },
    { in: { log: ')(' }, out: 2, why: 'One of each, but in the wrong order. A\u00a0( in front and a\u00a0) at the end give both a partner.' },
    { in: { log: '((()' }, out: 2, why: 'Three come in and one goes out. Two\u00a0) are missing.' },
    { in: { log: '(()())' }, out: 0, why: 'Every bracket has its partner already.' },
  ],
  limits: [
    { is: '0 to 100,000 brackets', so: 'Up to 50,000 pairs can lie inside each other. To look for each of them from the front takes billions of steps.' },
    { is: 'Only the two round brackets', so: 'All visitors count alike. It does not matter who leaves, only how many are inside.', met: ({ log }) => log.length > 0 },
  ],
  hints: [
    'Read the row like a day in the museum. What do you know when somebody goes out although nobody is inside?',
    'A\u00a0) that comes too early cannot be mended by anything that stands behind it. So you can count it at once and go on as if it were mended.',
    'What is left to do at the end of the row, if there are still visitors inside?',
  ],
  asks: {
    views: { log: { type: 'row', label: 'what the porter wrote' } },
    *steps({ log }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, log: { cells: log, tone } })
      yield draw('Each\u00a0( is a visitor who comes in, each\u00a0) one who goes out. At the start and at the end of the day the museum is empty.')
      yield draw('Here two come in and two go out again. These four brackets are in order.', { pair: [0, 1, 2, 3] })
      yield draw('Two more go out, but nobody is inside. Two\u00a0( must have been forgotten before them.', { gone: [0, 1, 2, 3], bad: [4, 5] })
      yield draw('Later three come in and only one goes out. Two\u00a0) must have been forgotten.', { gone: range(0, 6), pair: [7, 8], now: [6, 9] })
      yield draw('There are five of each kind, so the numbers match. That does not help: the order is wrong.', { bad: range(0, 10) })
      yield draw('At least four brackets have to be written in. Only the number 4 is asked for, not the places.', { bad: [4, 5], now: [6, 9] }, { answer: 4 })
    },
  },
  cases: [
    { name: 'Nothing was written', in: { log: '' } },
    { name: 'One comes in', in: { log: '(' } },
    { name: 'One goes out', in: { log: ')' } },
    { name: 'Everything turned round', in: { log: ')))(((' } },
    { name: 'Deep and complete', in: { log: '((((()))))' } },
    { name: 'One too early, then all in order', in: { log: ')()()()' } },
    { name: 'The missing one is at the very end', in: { log: '()()()(' } },
    { name: 'Many go out after one came in', in: { log: '())))' } },
    { name: 'Too early more than once', in: { log: '())())())(' } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => { const open = r.pick([0.5, 0.5, 0.4, 0.6]); return { log: r.list(n, () => (r.chance(open) ? '(' : ')')).join('') } },
  worst: (n) => ({ log: '('.repeat(n - (n >> 1)) + ')'.repeat(n >> 1) }),

  approaches: [
    {
      id: 'cross-out-visits',
      name: 'Cross out what is complete',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Up to n / 2 pairs are crossed out. Before each one the row is searched from the front, and afterwards it closes up.',
      idea: [
        'Where a `(` stands right before a `)`, somebody came in and went out, and nothing happened in between. This pair is complete and needs nothing. Cross it out and close the gap.',
        'Now other brackets have become neighbours, and among them there may be a new pair. Go on until no `(` stands right before a `)` any more. The brackets that are left are the ones without a partner.',
      ],
      right: 'A pair that is crossed out changes nothing for the others: as many are inside after it as before it. In the rest no\u00a0( stands right before a\u00a0), so all\u00a0) come first and all\u00a0( behind them, like ))((. There no bracket can use another one. Each needs a partner that is written in, and a new bracket can be the partner of one only.',
      use: 'To do it by hand with a pencil. And it shows what is left in the end: first closing brackets, then opening ones, never mixed.',
      views: { log: { type: 'row', label: 'what is not crossed out yet' } },
      *steps({ log }) {
        yield { at: 'look', say: log ? 'Look for a\u00a0( with a\u00a0) right behind it. That is a visit from beginning to end.' : 'Nothing was written, so nothing is missing.', vars: {}, log: { cells: log } }
        let at = log.indexOf('()'), pairs = 0
        while (at >= 0) {
          pairs++
          yield { at: 'cross', say: `The\u00a0( at place ${at} and the\u00a0) behind it are a whole visit. Nothing is missing here, so cross them out.`, vars: { at, pairs }, log: { cells: log, at: { at }, tone: { gone: [at, at + 1] } } }
          log = log.slice(0, at) + log.slice(at + 2)
          const joint = at > 0 && log[at - 1] === '(' && log[at] === ')'
          const next = log.indexOf('()')
          yield { at: 'again', say: joint ? 'The gap closes, and a\u00a0( meets a\u00a0) that stood further away. They belong together too.' : next >= 0 ? 'The gap closes. Further on there is another pair.' : log ? 'The gap closes, and no\u00a0( stands right before a\u00a0) any more.' : 'The gap closes, and nothing is left.', vars: { at: next, pairs }, log: { cells: log, tone: next >= 0 ? { pair: [next, next + 1] } : {} } }
          at = next
        }
        const early = [...log].filter((c) => c === ')').length, late = log.length - early
        yield { at: 'end', say: !log.length ? 'Every bracket had its partner. Nothing has to be added.' : `${early && late ? `First ${early} closing, then ${late} opening ones` : early ? `Only closing ones, ${early} of them` : `Only opening ones, ${late} of them`}. Each needs a partner of its own, so ${log.length} must be added.`, vars: { pairs, answer: log.length }, log: { cells: log, tone: { bad: range(0, early), now: range(early, log.length) } } }
        return log.length
      },
      code: {
        python: `
def fewest_to_add(log):
    at = log.find("()")                        #@ look
    while at >= 0:
        log = log[:at] + log[at + 2:]          #@ cross
        at = log.find("()")                    #@ again
    return len(log)                            #@ end
`,
        js: `
function fewestToAdd(log) {
  let at = log.indexOf("()");                  //@ look
  while (at >= 0) {
    log = log.slice(0, at) + log.slice(at + 2);   //@ cross
    at = log.indexOf("()");                    //@ again
  }
  return log.length;                           //@ end
}
`,
        java: `
class Solution {
  static int fewestToAdd(String log) {
    int at = log.indexOf("()");                //@ look
    while (at >= 0) {
      log = log.substring(0, at) + log.substring(at + 2);   //@ cross
      at = log.indexOf("()");                  //@ again
    }
    return log.length();                       //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fewestToAdd(string log) {
  size_t at = log.find("()");                  //@ look
  while (at != string::npos) {
    log.erase(at, 2);                          //@ cross
    at = log.find("()");                       //@ again
  }
  return log.size();                           //@ end
}
`,
      },
    },
    {
      id: 'two-counters',
      name: 'Two counters: inside and missing',
      time: 'O(n)', space: 'O(1)',
      cost: 'One look at each bracket and two numbers to remember. A stack would hold nothing but equal brackets, so its height is enough.',
      idea: [
        'Walk through the day and count how many visitors are inside. A `(` makes it one more, a `)` one less.',
        'If a `)` comes when nobody is inside, this visitor must have come in unnoticed. Count one missing bracket. The number inside stays 0: the visitor came and is gone again.',
        'When the row is over, everybody who is still inside must have left as well. For each of them a `)` is missing.',
      ],
      right: 'Up to a\u00a0) with nobody inside, more go out than came in. No bracket that stands further right can change that, so one\u00a0( has to be added before it, and one is enough. In the same way each visitor who is left at the end needs one\u00a0). The two counts never share a bracket, because one is made of ( and the other of ).',
      use: 'Always, as long as there is only one kind of bracket. With several kinds the order inside matters: a stack tells whether a row is right, but the fewest to add need a table.',
      views: { log: { type: 'row', label: 'what the porter wrote' }, inside: { type: 'row', label: 'inside after each bracket', index: false }, missing: { type: 'row', label: 'missing so far', index: false } },
      *steps({ log }) {
        let inside = 0, missing = 0
        const counts = [], lost = [], early = [], waiting = [], done = []
        const draw = (at, say, i, look) => ({ at, say, vars: { inside, missing }, log: { cells: log, at: i === undefined ? {} : { i }, tone: { kept: done.slice(), bad: early.slice(), ...(look && { [look]: [i] }) } }, inside: { cells: counts, tone: i === undefined ? {} : { [look === 'bad' ? 'bad' : 'now']: [i] } }, missing: { cells: lost, tone: look === 'bad' ? { bad: [i] } : {} } })
        yield draw('begin', log ? 'The museum opens. Nobody is inside, and nothing is missing yet.' : 'Nothing was written. Nobody came, and nothing is missing.')
        for (let i = 0; i < log.length; i++) {
          let at, say, look
          if (log[i] === '(') {
            inside++
            waiting.push(i)
            at = 'come'; look = 'now'
            say = inside === 1 ? 'One comes in and is alone inside.' : `One more comes in. Now ${inside} are inside.`
          } else if (inside > 0) {
            inside--
            const who = waiting.pop()
            done.push(who, i)
            at = 'go'; look = 'good'
            say = `One goes out, and somebody was inside. So this\u00a0) has its partner, and ${inside === 0 ? 'nobody is' : inside === 1 ? 'one is' : `${inside} are`} left inside.`
          } else {
            missing++
            early.push(i)
            at = 'early'; look = 'bad'
            say = `One goes out, but nobody is inside. A\u00a0( must be missing before it. That makes ${missing} so far.`
          }
          counts.push(inside)
          lost.push(missing)
          yield draw(at, say, i, look)
        }
        const answer = missing + inside
        yield { ...draw('end', `The museum closes with ${people(inside)} inside${inside ? `, so ${inside}\u00a0) ${inside === 1 ? 'is' : 'are'} missing too` : ''}. ${missing} + ${inside} = ${answer} ${answer === 1 ? 'bracket has' : 'brackets have'} to be added.`), log: { cells: log, tone: { kept: done, bad: early, now: waiting } }, inside: { cells: counts, tone: { now: log ? [log.length - 1] : [] } }, missing: { cells: lost, tone: { bad: log ? [log.length - 1] : [] } } }
        return answer
      },
      code: {
        python: `
def fewest_to_add(log):
    inside = missing = 0                       #@ begin
    for bracket in log:
        if bracket == "(":
            inside += 1                        #@ come
        elif inside > 0:
            inside -= 1                        #@ go
        else:
            missing += 1                       #@ early
    return missing + inside                    #@ end
`,
        js: `
function fewestToAdd(log) {
  let inside = 0, missing = 0;                 //@ begin
  for (const bracket of log) {
    if (bracket === "(") {
      inside++;                                //@ come
    } else if (inside > 0) {
      inside--;                                //@ go
    } else {
      missing++;                               //@ early
    }
  }
  return missing + inside;                     //@ end
}
`,
        java: `
class Solution {
  static int fewestToAdd(String log) {
    int inside = 0, missing = 0;               //@ begin
    for (int i = 0; i < log.length(); i++) {
      if (log.charAt(i) == '(') {
        inside++;                              //@ come
      } else if (inside > 0) {
        inside--;                              //@ go
      } else {
        missing++;                             //@ early
      }
    }
    return missing + inside;                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fewestToAdd(const string& log) {
  int inside = 0, missing = 0;                 //@ begin
  for (char bracket : log) {
    if (bracket == '(') {
      inside++;                                //@ come
    } else if (inside > 0) {
      inside--;                                //@ go
    } else {
      missing++;                               //@ early
    }
  }
  return missing + inside;                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only compares how many there are of each kind',
      js: `
function fewestToAdd(log) {
  let open = 0;
  for (const bracket of log) if (bracket === "(") open++;
  return Math.abs(open - (log.length - open));
}
`,
    },
    {
      name: 'Forgets those who are still inside at the end',
      js: `
function fewestToAdd(log) {
  let inside = 0, missing = 0;
  for (const bracket of log) {
    if (bracket === "(") inside++;
    else if (inside > 0) inside--;
    else missing++;
  }
  return missing;
}
`,
    },
    {
      name: 'Crosses out neighbours only once',
      js: `
function fewestToAdd(log) {
  return log.split("()").join("").length;
}
`,
    },
    {
      name: 'Lets the count fall below zero',
      js: `
function fewestToAdd(log) {
  let inside = 0, missing = 0;
  for (const bracket of log) {
    inside += bracket === "(" ? 1 : -1;
    if (inside < 0) missing++;
  }
  return missing + Math.max(0, inside);
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing the two numbers', text: 'Five ( and five ) look complete. But a\u00a0( that comes too late does not help a\u00a0) that stood before it. Then both need a partner.', wrong: 'Only compares how many there are of each kind', shows: { log: '))((' } },
    { title: 'Leaving the count below zero', text: 'When a\u00a0) comes too early, one\u00a0( is written in, and with it the count is back at 0. Whoever stays at -1 lets the next\u00a0( make up for it, although it comes too late.', wrong: 'Lets the count fall below zero', shows: { log: ')()' } },
    { title: 'Stopping at the last bracket', text: 'After the last bracket the day is not over yet. Whoever is inside has to go out, and for that a\u00a0) is missing each time.', wrong: 'Forgets those who are still inside at the end', shows: { log: '(((' } },
    { title: 'Looking at neighbours only', text: 'A visit can begin and end while another visitor is inside. After a pair is crossed out you have to look again.', wrong: 'Crosses out neighbours only once', shows: { log: '((()))' } },
  ],
  questions: [
    { q: 'What if I may only take brackets out, not write them in?', a: 'The number is the same. A bracket without a partner either gets one or has to go, and both cost one step. So the fewest you must add are also the fewest you must remove. Only the rows that come out are different.' },
    { q: 'Where do the missing brackets have to go?', a: 'A missing ( may stand anywhere before the\u00a0) that needs it, for example right before it or at the very front. A missing ) may stand at the very end. So ()) can become (()) or ()(), and both cost one bracket.' },
    { q: 'Why is no stack needed here?', a: 'A stack would hold only opening brackets, and all of them look the same. The one thing you ever ask it is whether something is on it. A number that says how many there are answers that as well.' },
    { q: 'What changes with square and curly brackets?', a: 'Then it matters which bracket is closed, and pairs may cross, as in ([)]. Counting each kind alone says 0 there, but the row is not in order. The fewest brackets to add are then found with a table over all stretches, not with counters.' },
  ],
  related: ['are-the-brackets-closed-properly', 'longest-stretch-of-valid-brackets', 'all-repairs-of-a-bracket-row'],
}
