const MOD = 1000000007
const BILLION = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const times = (b, k) => range(0, k).reduce((p) => (p * BigInt(b)) % BigInt(MOD), 1n)
const wordOf = (line) => line.split(' ')[0]
const numberOf = (line) => Number(line.split(' ')[1] ?? 0)

// A sentence when a program is not written as the task says
function problemIn(program) {
  let open = 0
  for (const line of program) {
    if (!/^(step|end|loop (0|[1-9]\d{0,9})|break [1-9]\d{0,5})$/.test(line)) return `“${line.slice(0, 20)}” is no command. There are step, loop r, break k and end.`
    if (wordOf(line) === 'loop' && numberOf(line) > BILLION) return 'A loop has at most 1,000,000,000 rounds.'
    if (wordOf(line) === 'break' && numberOf(line) > 100000) return 'A break leaves at most 100,000 loops.'
    open += { loop: 1, end: -1 }[wordOf(line)] ?? 0
    if (open < 0) return 'An end stands where no loop is open.'
  }
  return open ? 'Each loop needs its end.' : undefined
}

// Which lines are reached, and how many rounds each loop really does
function readThrough(program) {
  const reached = [], rounds = [], open = []
  let skip = 0, stopped = false
  program.forEach((line, i) => {
    const word = wordOf(line), number = numberOf(line)
    reached[i] = !skip && !stopped
    if (stopped) return
    if (skip) { skip += { loop: 1, end: -1 }[word] ?? 0; return }
    if (word === 'loop') { rounds[i] = number; if (number) open.push(i); else skip = 1 }
    if (word === 'end') open.pop()
    if (word === 'break') {
      const loops = Math.min(number, open.length)
      for (let j = 0; j < loops; j++) rounds[open.pop()] = 1
      if (number > loops) stopped = true
      skip = loops
    }
  })
  return { reached, rounds }
}
function walked(program) {
  const { reached, rounds } = readThrough(program), factor = [1n]
  let total = 0n
  program.forEach((line, i) => {
    if (wordOf(line) === 'loop') factor.push((factor.at(-1) * BigInt(rounds[i] ?? 0)) % BigInt(MOD))
    if (wordOf(line) === 'end') factor.pop()
    if (line === 'step' && reached[i]) total += factor.at(-1)
  })
  return Number(total % BigInt(MOD))
}

// The program as a table: each loop moves what is inside it one column to the right. `more` is a last column.
function sheet(program, tone = {}, more) {
  let open = 0
  const at = program.map((line) => { if (line === 'end') open--; const d = open; if (wordOf(line) === 'loop') open++; return d }), wide = Math.max(...at) + 1
  const spread = Object.fromEntries(Object.entries(tone).map(([name, lines]) => [name, lines.map((i) => [i, at[i]])]))
  const blank = program.flatMap((_, i) => range(0, wide).filter((c) => c !== at[i]).map((c) => [i, c]))
  return { rows: program.map((line, i) => [...range(0, wide).map((c) => (c === at[i] ? line : '')), ...(more ? [more[i] ?? ''] : [])]), left: program.map((_, i) => `${i + 1}`), tone: { ...spread, gone: [...(spread.gone ?? []), ...blank] } }
}

// n commands by chance. Every loop is closed.
function script(r, n, { rounds, stop = 0, leave = 0.1, none = 0 }) {
  const out = []
  for (let open = 0; out.length < n;) {
    const left = n - out.length, dice = r.int(1, 100)
    if (open === left || (open && dice > 82)) { out.push('end'); open-- } else if (left >= open + 2 && dice > 52) { out.push(`loop ${r.chance(none) ? 0 : rounds()}`); open++ } else if ((open || r.chance(stop)) && r.chance(leave)) out.push(`break ${r.chance(0.6) ? 1 : r.int(1, Math.max(1, Math.min(open + (r.chance(stop) ? 1 : 0), 4)))}`)
    else out.push('step')
  }
  return out
}

export default {
  rank: 10022,
  title: 'How many steps does the program take',
  also: ['catch overflow', 'time complexity of nested for loops', 'count the operations of a loop program', 'nested loops with break'],
  level: 'hard',
  sections: ['strings'],
  parts: { 'stacks-and-queues': 'expressions' },
  tags: ['stack', 'remainders', 'simulation'],
  topics: ['stacks'],
  about: 'A robot walks by a program with loops inside loops, a billion rounds each, and a break that leaves several at once. How far does it get?',

  task: [
    'A small robot works through a `program`, one command after the other from the top. Only `step` moves it, by one step.',
    '`loop r` begins a loop, and the matching `end` closes it, which is the next `end` that does not belong to a loop inside. Everything between them is done `r` times, one round after the other. With `loop 0` it is not done at all.',
    '`break k` leaves the `k` innermost loops in which the robot is at that moment, at once, even if they have rounds left. It goes on behind the `end` of the outermost of them. If it is in fewer than `k` loops, or in none, the whole program stops.',
    'Every loop is closed. Return how many steps the robot goes in all, as the remainder when divided by 1,000,000,007.',
  ],
  call: {
    name: 'stepsWalked',
    takes: { program: { type: 'string[]', label: 'Commands', least: 1, upTo: 100000, most: 12 } },
    gives: 'int',
    valid: ({ program }) => problemIn(program),
  },
  examples: [
    { in: { program: ['loop 3', 'step', 'loop 5', 'step', 'break 1', 'step', 'end', 'step', 'end'] }, out: 9, why: 'The inner loop is left in its first round, after one step. So a round of the outer loop has three steps, one before the inner loop, one in it and one behind it. Three rounds make 9.' },
    { in: { program: ['loop 4', 'step', 'loop 2', 'step', 'step', 'break 2', 'end', 'step', 'end', 'step'] }, out: 4, why: 'After three steps the break leaves both loops. The robot goes on behind the last end, and there is one more step.' },
    { in: { program: ['loop 2', 'step', 'loop 0', 'break 2', 'end', 'end'] }, out: 2, why: 'The inner loop has no round, so its break is never reached. The outer loop does both of its rounds.' },
    { in: { program: ['step', 'break 1', 'step'] }, out: 1, why: 'The robot is in no loop, so the break stops the program after the first step.' },
  ],
  limits: [
    { is: '1 to 100,000 commands', so: 'Loops can lie 50,000 deep in each other. A function that calls itself for each of them may run out of room.' },
    { is: '0 to 1,000,000,000 rounds for each loop', so: 'Two loops in each other can already have a billion billion rounds. Nobody can run that.', met: ({ program }) => program.includes('loop 0') && program.includes('loop 1000000000') },
    { is: '1 to 100,000 loops to leave with one break', so: 'It may be more than are open. Then the program is over.', met: ({ program }) => program.includes('break 100000') },
  ],
  hints: [
    'Without any break: what do you need to know about the inside of a loop to say how many steps the whole loop takes?',
    'All rounds of a loop are alike. If a break is reached at all, in which round does that happen? What does that mean for the rounds of each loop that it leaves?',
    'Keep an entry for each open loop on a stack: its rounds and the steps of one round so far. What happens with the entries when a break comes, and which commands behind it do not count?',
  ],
  asks: {
    views: { program: { type: 'grid', look: 'table', label: 'the program, line by line' } },
    *steps({ program }) {
      const draw = (say, tone, vars = {}) => ({ say, vars, program: sheet(program, tone) })
      yield draw('Nine commands. What is inside a loop stands further to the right.', {})
      yield draw('The outer loop has 3 rounds. In the first one the robot goes one step.', { now: [0, 1] }, { steps: 1 })
      yield draw('The inner loop would have 5 rounds. But after one step comes the break, and it leaves this loop.', { now: [3], bad: [4] }, { steps: 2 })
      yield draw('So the step in line 6 is never done. The robot goes on behind the end in line 7.', { gone: [5], now: [7] }, { steps: 3 })
      yield draw('The outer loop is still on. Two more rounds follow, with 3 steps each.', { now: [0, 8] }, { steps: 9 })
      yield draw('9 steps in all. Return 9.', { good: [1, 3, 7] }, { steps: 9 })
    },
  },
  hidden: [
    { name: 'One single step', in: { program: ['step'] }, breaks: 'Adding up only when a loop ends. There is no loop here, and the robot still goes one step.' },
    { name: 'Two loops left at once', in: { program: ['loop 4', 'loop 3', 'step', 'break 2', 'end', 'step', 'end', 'step'] }, breaks: 'Leaving only the innermost loop. The break ends the outer one as well, so there are 2 steps and not 9.', catches: ['Leaves only the innermost loop'] },
    { name: 'The end of another loop', in: { program: ['loop 5', 'step', 'break 1', 'loop 2', 'step', 'end', 'step', 'end', 'step'] }, breaks: 'Going on behind the next end after a break. That one closes the loop in line 4, which the robot never enters.', catches: ['Goes on behind the next end'] },
    { name: 'A break in a loop without rounds', in: { program: ['loop 3', 'step', 'loop 0', 'step', 'break 2', 'end', 'step', 'end'] }, breaks: 'Obeying a break that is never reached. The inner loop has no round, so the outer one does all three of its own.', catches: ['Obeys a break in a loop of 0 rounds', 'Does a loop of 0 rounds once'] },
    { name: 'A loop inside a loop without rounds', in: { program: ['loop 2', 'step', 'loop 0', 'loop 5', 'end', 'break 2', 'step', 'end', 'step', 'end'] }, breaks: 'Jumping to the first end that comes. It closes the loop in line 4, and then the break behind it would count although it is never reached.', catches: ['Goes on behind the next end', 'Obeys a break in a loop of 0 rounds'] },
    { name: 'More than are open', in: { program: ['loop 2', 'loop 2', 'step', 'break 100000', 'end', 'end', 'step'] }, breaks: 'Leaving both loops and going on. Only two are open and 100,000 are to be left, so the program stops after one step.', catches: ['Goes on when too few loops are open'] },
    { name: 'One break behind another', in: { program: ['loop 2', 'loop 3', 'step', 'break 1', 'break 2', 'end', 'step', 'end'] }, breaks: 'Reading on after a break. The second one is never reached, so the outer loop keeps its two rounds.', catches: ['Does the other rounds all the same'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Whatever goes wrong only when many loops and breaks come together, and running the rounds one by one.', catches: ['run-it', 'Takes no notice of break', 'Goes on behind the next end', 'Multiplies numbers that do not fit'] },
    { name: 'Largest size, all in each other', size: 100000, make: 'worst', want: ({ program }) => { const h = (program.length - 1) >> 1; return Number((times(BILLION, h) + BigInt(program.length - 2 * h - 1)) % BigInt(MOD)) }, breaks: 'A function that calls itself for every loop. 49,999 loops lie in each other here.', catches: ['run-it'] },
    { name: 'Largest size, out of all at once', size: 100000, make: (r, n) => { const h = (n - 2) >> 1; return { program: [...Array(h).fill('loop 999999999'), 'step', `break ${h}`, ...Array(h).fill('end'), ...Array(n - 2 * h - 2).fill('step')] } }, want: ({ program }) => program.filter((line) => line === 'step').length, breaks: 'Leaving one loop too few. All 49,999 are left at once, each of them in its first round.', catches: ['Leaves only the innermost loop', 'Takes no notice of break'] },
    { name: 'Largest size, every loop has a break', size: 100000, make: (r, n) => ({ program: [...range(0, Math.floor(n / 5)).flatMap(() => [`loop ${r.int(1, BILLION)}`, 'step', 'break 1', 'step', 'end']), ...Array(n % 5).fill('step')] }), want: ({ program }) => Math.floor(program.length / 5) + (program.length % 5), breaks: 'Skipping the rest of the round and then doing the next one all the same. Each of these 20,000 loops is done once.', catches: ['Does the other rounds all the same', 'Takes no notice of break'] },
    { name: 'Largest size, long loops in a row', size: 100000, make: (r, n) => ({ program: [...range(0, Math.floor(n / 8)).flatMap(() => [`loop ${r.int(1, BILLION)}`, 'step', `loop ${r.int(1, BILLION)}`, 'step', 'step', 'end', 'step', 'end']), ...Array(n % 8).fill('step')] }), breaks: 'Going through the rounds, or a product that loses its last digits. Each of these 12,500 pairs multiplies two long numbers.', catches: ['run-it', 'Multiplies numbers that do not fit'] },
    { name: 'Rounds close to a billion', size: BILLION, make: (r, n) => ({ program: [`loop ${n - 1}`, `loop ${n - 2}`, 'step', 'end', 'step', 'end'] }), breaks: 'Multiplying first and taking the remainder later in a type that is too small. The product has 18 digits.', catches: ['Multiplies numbers that do not fit', 'run-it'] },
    { name: 'Empty loops', size: BILLION, make: (r, n) => ({ program: [`loop ${n}`, `loop ${n}`, 'end', 'end', 'loop 0', 'step', 'end', 'step'] }), breaks: 'Running the rounds one by one. The first two loops hold nothing, and yet there would be a billion billion rounds to go through.', catches: ['run-it'] },
  ],
  random: (r, n = r.int(1, 12)) => ({ program: n > 12 ? script(r, n, { rounds: () => r.int(1, BILLION), leave: 0.04 }) : script(r, n, { rounds: () => r.int(1, 4), stop: 0.15, leave: r.pick([0.1, 0.4]), none: 0.15 }) }),
  worst: (n) => { const h = (n - 1) >> 1; return { program: [...Array(h).fill('loop 1000000000'), 'step', ...Array(h).fill('end'), ...Array(n - 2 * h - 1).fill('step')] } },

  approaches: [
    {
      id: 'run-it',
      name: 'Run the program',
      time: 'O(s)', space: 'O(n)', growth: false,
      cost: 's is the number of commands that are carried out. Two loops of 1,000,000,000 rounds in each other already make more than a billion billion, and that takes decades.',
      idea: [
        'Do what the robot does. Keep the line you are at, and for each loop you are in the line where it begins and the rounds that are left.',
        'At an `end` one round is over: go back to the top of the loop, or on if none is left. For a `break` and for a loop of 0 rounds you have to jump to the right `end`, so find the partner of each loop first.',
      ],
      right: 'Each command does exactly what the task says, in the same order as for the robot. So the count is right whenever the program comes to an end in time.',
      use: 'For short programs, and to check every quicker way.',
      views: { program: { type: 'grid', look: 'table', label: 'the program' }, open: { type: 'stack', label: 'rounds left in the open loops' } },
      *steps({ program }) {
        const partner = {}, lines = [], open = []
        program.forEach((line, i) => { if (wordOf(line) === 'loop') lines.push(i); if (line === 'end') partner[lines.pop()] = i })
        let at = 0, steps = 0, fresh = [], shown = 0
        const draw = (mark, say, tone = {}) => ({ at: mark, say, vars: { steps }, program: sheet(program, tone), open: { cells: open.map(([, left]) => left) } })
        const went = () => (fresh.length ? `${fresh.length === 1 ? 'One step' : `${fresh.length} steps`}, then ` : '')
        yield draw('begin', 'Begin at the first command. No loop is open.', {})
        for (; at < program.length; at++) {
          const word = wordOf(program[at]), number = numberOf(program[at])
          if (shown > 30) {
            yield { at: [], say: 'And so on. To really run it would take far too long, so the other ways count without running.', vars: {}, program: sheet(program), open: { cells: open.map(([, left]) => left) } }
            return walked(program)
          }
          if (word === 'step') { steps++; fresh.push(at) } else if (word === 'loop') {
            if (number) open.push([at, number])
            else {
              const from = at
              at = partner[at]
              shown++
              yield draw('none', `${went()}${fresh.length ? 'a' : 'A'} loop with 0 rounds. Jump to its end.`, { pair: fresh, bad: [from], now: [at] })
              fresh = []
            }
          } else if (word === 'end') {
            const line = at, left = --open.at(-1)[1]
            if (left) at = open.at(-1)[0]; else open.pop()
            shown++
            yield draw(['round', ...(left ? ['back'] : ['over'])], `${went()}${fresh.length ? 'a' : 'A'} round is over. ${left ? `${many(left, 'round')} left, so back to the top of the loop.` : 'None is left, so go on behind the end.'}`, { pair: fresh, now: [line] })
            fresh = []
          } else {
            const line = at, few = number > open.length
            if (!few) { let first; for (let i = 0; i < number; i++) first = open.pop()[0]; at = partner[first] }
            shown++
            yield draw(few ? 'stop' : 'leave', `${went()}${fresh.length ? 'a' : 'A'} break. ${few ? `${open.length ? `Only ${open.length} ${open.length === 1 ? 'loop is' : 'loops are'} open` : 'No loop is open'}, so the program stops.` : `It leaves ${many(number, 'loop')}, and the robot goes on behind line ${at + 1}.`}`, { pair: fresh, bad: [line], ...(few ? {} : { now: [at] }) })
            fresh = []
            if (few) break
          }
        }
        yield draw('end', `${fresh.length ? `${fresh.length === 1 ? 'One more step' : `${fresh.length} more steps`}, and the` : 'The'} program is over after ${many(steps, 'step')}.`, { pair: fresh })
        return steps % MOD
      },
      code: {
        python: `
def steps_walked(program):
    lines = [line.split() for line in program]
    partner, open_ = {}, []
    for i, words in enumerate(lines):
        if words[0] == "loop":
            open_.append(i)
        elif words[0] == "end":
            partner[open_.pop()] = i

    at = steps = 0                                     #@ begin
    while at < len(lines):
        word, number = lines[at][0], int(lines[at][-1]) if len(lines[at]) > 1 else 0
        if word == "step":
            steps += 1
        elif word == "loop":
            if number:
                open_.append([at, number])
            else:
                at = partner[at]                       #@ none
        elif word == "end":
            open_[-1][1] -= 1                          #@ round
            if open_[-1][1]:
                at = open_[-1][0]                      #@ back
            else:
                open_.pop()                            #@ over
        else:
            if number > len(open_):
                break                                  #@ stop
            for _ in range(number):                    #@ leave
                first = open_.pop()[0]                 #@ leave
            at = partner[first]                        #@ leave
        at += 1
    return steps % 1000000007                          #@ end
`,
        js: `
function stepsWalked(program) {
  const word = program.map((line) => line[0]);
  const number = program.map((line) => Number(line.split(" ")[1] ?? 0));
  const partner = [], open = [];
  program.forEach((_, i) => {
    if (word[i] === "l") open.push(i);
    if (word[i] === "e") partner[open.pop()] = i;
  });

  let at = 0, steps = 0;                               //@ begin
  while (at < program.length) {
    if (word[at] === "s") {
      steps++;
    } else if (word[at] === "l") {
      if (number[at]) {
        open.push([at, number[at]]);
      } else {
        at = partner[at];                              //@ none
      }
    } else if (word[at] === "e") {
      const loop = open.at(-1);                        //@ round
      loop[1]--;                                       //@ round
      if (loop[1]) {
        at = loop[0];                                  //@ back
      } else {
        open.pop();                                    //@ over
      }
    } else {
      if (number[at] > open.length) break;             //@ stop
      let first = 0;
      for (let i = number[at]; i > 0; i--) first = open.pop()[0];   //@ leave
      at = partner[first];                             //@ leave
    }
    at++;
  }
  return steps % 1000000007;                           //@ end
}
`,
        java: `
class Solution {
  static int stepsWalked(String[] program) {
    int n = program.length, size = 0;
    char[] word = new char[n];
    int[] number = new int[n], partner = new int[n], open = new int[n], left = new int[n];
    for (int i = 0; i < n; i++) {
      word[i] = program[i].charAt(0);
      int space = program[i].indexOf(' ');
      if (space > 0) number[i] = Integer.parseInt(program[i].substring(space + 1));
      if (word[i] == 'l') open[size++] = i;
      if (word[i] == 'e') partner[open[--size]] = i;
    }

    int at = 0;                                        //@ begin
    long steps = 0;                                    //@ begin
    while (at < n) {
      if (word[at] == 's') {
        steps++;
      } else if (word[at] == 'l') {
        if (number[at] > 0) {
          open[size] = at;
          left[size++] = number[at];
        } else {
          at = partner[at];                            //@ none
        }
      } else if (word[at] == 'e') {
        left[size - 1]--;                              //@ round
        if (left[size - 1] > 0) {
          at = open[size - 1];                         //@ back
        } else {
          size--;                                      //@ over
        }
      } else {
        if (number[at] > size) break;                  //@ stop
        size -= number[at];                            //@ leave
        at = partner[open[size]];                      //@ leave
      }
      at++;
    }
    return (int) (steps % 1000000007);                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int stepsWalked(const vector<string>& program) {
  int n = program.size();
  vector<int> number(n), partner(n), lines;
  for (int i = 0; i < n; i++) {
    size_t space = program[i].find(' ');
    if (space != string::npos) number[i] = stoi(program[i].substr(space + 1));
    if (program[i][0] == 'l') lines.push_back(i);
    if (program[i][0] == 'e') {
      partner[lines.back()] = i;
      lines.pop_back();
    }
  }

  vector<pair<int, int>> open;
  int at = 0;                                          //@ begin
  long long steps = 0;                                 //@ begin
  while (at < n) {
    char word = program[at][0];
    if (word == 's') {
      steps++;
    } else if (word == 'l') {
      if (number[at]) {
        open.push_back({at, number[at]});
      } else {
        at = partner[at];                              //@ none
      }
    } else if (word == 'e') {
      open.back().second--;                            //@ round
      if (open.back().second) {
        at = open.back().first;                        //@ back
      } else {
        open.pop_back();                               //@ over
      }
    } else {
      if (number[at] > (int)open.size()) break;        //@ stop
      int first = open[open.size() - number[at]].first;   //@ leave
      open.resize(open.size() - number[at]);           //@ leave
      at = partner[first];                             //@ leave
    }
    at++;
  }
  return steps % 1000000007;                           //@ end
}
`,
      },
    },
    {
      id: 'how-often-each-step',
      name: 'Find out how often each step is done',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks through the commands. A loop that a break leaves is changed once and never opened again, so the small loop over the `k` loops costs n in all.',
      idea: [
        'A `step` is done as often as the rounds of all loops around it say, multiplied. Only two things disturb that: a `break` that is reached, and a command that is never reached.',
        'All rounds of a loop are alike. So if a `break` is reached, then in the very first round of every loop that it leaves. These loops do one round, whatever number stands there.',
        'The first walk reads the program once from top to bottom and never goes back. It notes which lines are reached and sets the rounds of the loops that are left to 1. The second walk multiplies the rounds on the way in, forgets them on the way out, and adds the product at each `step` that is reached.',
      ],
      right: 'Nothing in this language depends on the number of the round. So the second round does what the first one did, and what the first round does not reach, no other one reaches either. That is why one reading is enough to know all lines that are ever reached. For such a line, each combination of rounds around it happens once, and the loops that are left have only one.',
      use: 'When you want to know which line of a program takes the time. That is how a profiler shows it, only without running.',
      views: { program: { type: 'grid', look: 'table', label: 'the program, on the right: how often' } },
      *steps({ program }) {
        const { reached, rounds } = readThrough(program), count = Array(program.length).fill(null), lost = [], once = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, program: sheet(program, { ...tone, gone: [...lost] }, [...count]) })
        const open = []
        let skip = 0
        yield draw('first', 'First walk: read each line once. Which ones are reached, and which loops are left early?')
        for (let i = 0; i < program.length; i++) {
          const word = wordOf(program[i]), number = numberOf(program[i])
          if (skip) {
            const first = i
            for (; skip; i++) { skip += { loop: 1, end: -1 }[wordOf(program[i])] ?? 0; if (program[i] !== 'end' || skip) lost.push(i) }
            i--
            if (i > first) yield draw('skip', `Nothing is reached from line ${first + 1} on, up to the end in line ${i + 1}.`, { now: [i] })
            continue
          }
          if (word === 'loop' && !number) { skip = 1; yield draw(['reach', 'none'], `The loop in line ${i + 1} has 0 rounds, so nothing in it is reached.`, { bad: [i] }) }
          if (word === 'loop' && number) open.push(i)
          if (word === 'end') open.pop()
          if (word === 'break') {
            const loops = Math.min(number, open.length), left = range(0, loops).map(() => open.pop())
            once.push(...left)
            for (const j of left) count[j] = '1 round'
            skip = loops
            if (number > loops) lost.push(...range(i + 1, program.length))
            yield draw(['reach', ...(loops ? ['once'] : []), ...(number > loops ? ['stop'] : [])], `The break in line ${i + 1} is reached. ${loops ? `The loop${loops > 1 ? 's' : ''} in line${loops > 1 ? 's' : ''} ${left.reverse().map((j) => j + 1).join(' and ')} ${loops > 1 ? 'do' : 'does'} one round only.` : ''}${number > loops ? `${loops ? ' And' : 'Too few loops are open, and'} the program stops here.` : ''}`, { bad: [i], now: left })
            if (number > loops) break
          }
        }
        const factor = [1]
        let total = 0
        yield draw('second', `Second walk: multiply the rounds on the way in${once.length ? ', with 1 for the loops that are left' : ''}.`, {}, { total })
        program.forEach((line, i) => { if (wordOf(line) === 'loop') count[i] = reached[i] ? `× ${rounds[i]}` : null })
        for (let i = 0; i < program.length; i++) {
          if (wordOf(program[i]) === 'loop') factor.push((factor.at(-1) * (rounds[i] ?? 0)) % MOD)
          if (program[i] === 'end') factor.pop()
          if (program[i] !== 'step' || !reached[i]) continue
          const often = factor.at(-1)
          total = (total + often) % MOD
          count[i] = often
          yield draw('add', `The step in line ${i + 1} is done ${often === 1 ? 'once' : `${often} times`}${factor.length > 2 ? `: ${factorsOf(program, rounds, i).join(' · ')}` : ''}. That makes ${total} so far.`, { now: [i] }, { total })
        }
        yield draw('end', `All steps together: ${total}.`, { good: program.flatMap((line, i) => (line === 'step' && reached[i] ? [i] : [])) }, { total })
        return total
      },
      code: {
        python: `
def steps_walked(program):
    n = len(program)
    reached = [False] * n                              #@ first
    rounds = [0] * n                                   #@ first
    open_ = []                                         #@ first
    skip = 0                                           #@ first
    for i, line in enumerate(program):
        word, _, number = line.partition(" ")
        if skip:
            skip += (word == "loop") - (word == "end")   #@ skip
            continue
        reached[i] = True                              #@ reach
        if word == "loop":
            rounds[i] = int(number)
            if rounds[i]:
                open_.append(i)
            else:
                skip = 1                               #@ none
        elif word == "end":
            open_.pop()
        elif word == "break":
            loops = min(int(number), len(open_))
            for _ in range(loops):
                rounds[open_.pop()] = 1                #@ once
            if int(number) > loops:
                break                                  #@ stop
            skip = loops

    total = 0                                          #@ second
    factor = [1]                                       #@ second
    for i, line in enumerate(program):
        if line.startswith("loop"):
            factor.append(factor[-1] * rounds[i] % 1000000007)
        elif line == "end":
            factor.pop()
        elif line == "step" and reached[i]:
            total = (total + factor[-1]) % 1000000007   #@ add
    return total                                       #@ end
`,
        js: `
const MOD = 1000000007;

// A product of two remainders is too large for a number, so b goes in two halves.
function mul(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function stepsWalked(program) {
  const reached = program.map(() => false);            //@ first
  const rounds = program.map(() => 0);                 //@ first
  const open = [];                                     //@ first
  let skip = 0;                                        //@ first
  for (let i = 0; i < program.length; i++) {
    const [word, number] = program[i].split(" ");
    if (skip) {
      if (word === "loop") skip++;                     //@ skip
      if (word === "end") skip--;                      //@ skip
      continue;
    }
    reached[i] = true;                                 //@ reach
    if (word === "loop") {
      rounds[i] = Number(number);
      if (rounds[i]) {
        open.push(i);
      } else {
        skip = 1;                                      //@ none
      }
    } else if (word === "end") {
      open.pop();
    } else if (word === "break") {
      const loops = Math.min(Number(number), open.length);
      for (let j = 0; j < loops; j++) rounds[open.pop()] = 1;   //@ once
      if (Number(number) > loops) break;               //@ stop
      skip = loops;
    }
  }

  let total = 0;                                       //@ second
  const factor = [1];                                  //@ second
  for (let i = 0; i < program.length; i++) {
    if (program[i][0] === "l") {
      factor.push(mul(factor.at(-1), rounds[i]));
    } else if (program[i] === "end") {
      factor.pop();
    } else if (program[i] === "step" && reached[i]) {
      total = (total + factor.at(-1)) % MOD;           //@ add
    }
  }
  return total;                                        //@ end
}
`,
        java: `
class Solution {
  static int stepsWalked(String[] program) {
    int n = program.length, size = 0, skip = 0;        //@ first
    boolean[] reached = new boolean[n];                //@ first
    int[] rounds = new int[n], open = new int[n];      //@ first
    for (int i = 0; i < n; i++) {
      String[] words = program[i].split(" ");
      if (skip > 0) {
        if (words[0].equals("loop")) skip++;           //@ skip
        if (words[0].equals("end")) skip--;            //@ skip
        continue;
      }
      reached[i] = true;                               //@ reach
      if (words[0].equals("loop")) {
        rounds[i] = Integer.parseInt(words[1]);
        if (rounds[i] > 0) {
          open[size++] = i;
        } else {
          skip = 1;                                    //@ none
        }
      } else if (words[0].equals("end")) {
        size--;
      } else if (words[0].equals("break")) {
        int loops = Math.min(Integer.parseInt(words[1]), size);
        for (int j = 0; j < loops; j++) rounds[open[--size]] = 1;   //@ once
        if (Integer.parseInt(words[1]) > loops) break;   //@ stop
        skip = loops;
      }
    }

    long total = 0;                                    //@ second
    long[] factor = new long[n + 1];                   //@ second
    factor[0] = 1;                                     //@ second
    size = 0;
    for (int i = 0; i < n; i++) {
      if (program[i].startsWith("loop")) {
        factor[size + 1] = factor[size] * rounds[i] % 1000000007;
        size++;
      } else if (program[i].equals("end")) {
        size--;
      } else if (program[i].equals("step") && reached[i]) {
        total = (total + factor[size]) % 1000000007;   //@ add
      }
    }
    return (int) total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int stepsWalked(const vector<string>& program) {
  int n = program.size(), skip = 0;                    //@ first
  vector<bool> reached(n);                             //@ first
  vector<int> rounds(n), open;                         //@ first
  for (int i = 0; i < n; i++) {
    char word = program[i][0];
    if (skip) {
      if (word == 'l') skip++;                         //@ skip
      if (word == 'e') skip--;                         //@ skip
      continue;
    }
    reached[i] = true;                                 //@ reach
    if (word == 'l') {
      rounds[i] = stoi(program[i].substr(5));
      if (rounds[i]) {
        open.push_back(i);
      } else {
        skip = 1;                                      //@ none
      }
    } else if (word == 'e') {
      open.pop_back();
    } else if (word == 'b') {
      int number = stoi(program[i].substr(6)), loops = min(number, (int)open.size());
      for (int j = 0; j < loops; j++) {
        rounds[open.back()] = 1;                       //@ once
        open.pop_back();                               //@ once
      }
      if (number > loops) break;                       //@ stop
      skip = loops;
    }
  }

  long long total = 0;                                 //@ second
  vector<long long> factor = {1};                      //@ second
  for (int i = 0; i < n; i++) {
    if (program[i][0] == 'l') {
      factor.push_back(factor.back() * rounds[i] % 1000000007);
    } else if (program[i][0] == 'e') {
      factor.pop_back();
    } else if (program[i][0] == 's' && reached[i]) {
      total = (total + factor.back()) % 1000000007;    //@ add
    }
  }
  return total;                                        //@ end
}
`,
      },
    },
    {
      id: 'entry-for-each-open-loop',
      name: 'Keep an entry for each open loop',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every loop puts one entry on the stack and takes one off, either at its end or at a break. For 100,000 commands that is at most 50,000 entries.',
      idea: [
        'Read the program once. For each open loop an entry lies on a stack: its rounds, and the steps of one round so far. The lowest entry is the program itself, with one round.',
        'At an `end` the top entry is complete. Its steps times its rounds go to the entry below, because the whole loop is a part of one round there.',
        'A `break k` that is reached is reached in the first round of each loop that it leaves. So the top `k` entries give away their steps without multiplying. Then everything is skipped until these `k` loops are closed. A loop of 0 rounds is skipped in the same way and never gets an entry.',
      ],
      right: 'When a loop is closed, its entry holds the steps of one full round, and all rounds are alike, so multiplying is right. When a break leaves it, the entry holds the steps of the first round up to here, and nothing of this loop comes after that. Either way the entry below gets exactly what the robot walked inside. At the end the lowest entry has all steps of the program.',
      use: 'Always, for everything that is nested and added up on the way out. One reading is enough, so the commands may even arrive one at a time.',
      views: { program: { type: 'grid', look: 'table', label: 'the program' }, open: { type: 'stack', label: 'open: rounds × steps of a round so far' } },
      *steps({ program }) {
        const rounds = [1], steps = [0], lost = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, program: sheet(program, { ...tone, gone: [...lost] }), open: { cells: rounds.map((r, i) => `${r} × ${steps[i]}`), tone: { now: [rounds.length - 1] } } })
        yield draw('begin', 'The lowest entry stands for the whole program: 1 round, 0 steps so far.')
        for (let i = 0; i < program.length; i++) {
          const word = wordOf(program[i]), number = numberOf(program[i])
          let skip = 0
          if (word === 'step') {
            const first = i
            while (program[i + 1] === 'step') i++
            steps[steps.length - 1] += i - first + 1
            yield draw('step', `${i > first ? `${i - first + 1} steps` : 'One step'} more for a round of ${rounds.length > 1 ? 'the innermost open loop' : 'the program itself'}.`, { now: range(first, i + 1) })
          } else if (word === 'loop' && number) {
            rounds.push(number)
            steps.push(0)
            yield draw('open', `A loop with ${many(number, 'round')} opens and gets an entry of its own.`, { now: [i] })
          } else if (word === 'loop') {
            skip = 1
            yield draw('none', 'A loop with 0 rounds gets no entry. Nothing in it is ever done.', { bad: [i] })
          } else if (word === 'end') {
            const r = rounds.pop(), body = steps.pop()
            steps.push((steps.pop() + Number((BigInt(r) * BigInt(body)) % BigInt(MOD))) % MOD)
            yield draw('close', `The loop is complete: ${many(r, 'round')} of ${many(body, 'step')} ${r * body === 1 ? 'is' : 'are'} ${(r * body) % MOD}. They go to the entry below.`, { now: [i] })
          } else {
            const loops = Math.min(number, rounds.length - 1), given = steps.slice(steps.length - loops).reduce((a, b) => a + b, 0), before = rounds.slice(rounds.length - loops)
            for (let j = 0; j < loops; j++) { rounds.pop(); const body = steps.pop(); steps.push((steps.pop() + body) % MOD) }
            yield draw([...(loops ? ['leave'] : []), ...(number > loops ? ['stop'] : ['skipped'])], `${loops ? `The break comes in the first round. ${many(loops, 'entry').replace('entrys', 'entries')} go${loops === 1 ? 'es' : ''}, with ${many(given, 'step')} and no ${loops === 1 ? `× ${before[0]}` : 'factor'}.` : 'A break, and no loop is open.'}${number > loops ? ' The program stops.' : ''}`, { bad: [i] })
            if (number > loops) { yield draw([], `The robot has gone ${many(steps[0], 'step')}. What stands behind the break does not count.`, { good: [] }); return steps[0] % MOD }
            skip = loops
          }
          if (skip) {
            const first = i + 1
            for (i = first; skip; i++) { skip += { loop: 1, end: -1 }[wordOf(program[i])] ?? 0; lost.push(i) }
            i--
            yield draw('skip', `${i > first ? `Skip lines ${first + 1} to ${i + 1}` : `Skip line ${i + 1}`}, up to the end that belongs to it.`, { now: [] })
          }
        }
        yield draw('end', `The lowest entry has all steps: ${steps[0]}.`, { good: program.flatMap((line, i) => (line === 'step' && !lost.includes(i) ? [i] : [])) })
        return steps[0] % MOD
      },
      code: {
        python: `
MOD = 1000000007

def steps_walked(program):
    rounds = [1]                                       #@ begin
    steps = [0]                                        #@ begin
    skip = 0                                           #@ begin
    for line in program:
        word, _, number = line.partition(" ")
        if skip:
            skip += (word == "loop") - (word == "end")   #@ skip
        elif word == "step":
            steps[-1] += 1                             #@ step
        elif word == "loop":
            if int(number) == 0:
                skip = 1                               #@ none
            else:
                rounds.append(int(number))             #@ open
                steps.append(0)                        #@ open
        elif word == "end":
            body = steps.pop()                         #@ close
            steps[-1] = (steps[-1] + body * rounds.pop()) % MOD   #@ close
        else:
            loops = min(int(number), len(steps) - 1)
            for _ in range(loops):
                rounds.pop()                           #@ leave
                body = steps.pop()                     #@ leave
                steps[-1] += body                      #@ leave
            if int(number) > loops:
                break                                  #@ stop
            skip = loops                               #@ skipped
    return steps[0] % MOD                              #@ end
`,
        js: `
const MOD = 1000000007;

// A product of two remainders is too large for a number, so b goes in two halves.
function mul(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function stepsWalked(program) {
  const rounds = [1];                                  //@ begin
  const steps = [0];                                   //@ begin
  let skip = 0;                                        //@ begin
  for (const line of program) {
    const [word, number] = line.split(" ");
    if (skip) {
      if (word === "loop") skip++;                     //@ skip
      if (word === "end") skip--;                      //@ skip
    } else if (word === "step") {
      steps[steps.length - 1]++;                       //@ step
    } else if (word === "loop") {
      if (Number(number) === 0) {
        skip = 1;                                      //@ none
      } else {
        rounds.push(Number(number));                   //@ open
        steps.push(0);                                 //@ open
      }
    } else if (word === "end") {
      const body = mul(steps.pop() % MOD, rounds.pop());   //@ close
      steps[steps.length - 1] = (steps.at(-1) + body) % MOD;   //@ close
    } else {
      const loops = Math.min(Number(number), steps.length - 1);
      for (let i = 0; i < loops; i++) {
        rounds.pop();                                  //@ leave
        const body = steps.pop();                      //@ leave
        steps[steps.length - 1] = (steps.at(-1) + body) % MOD;   //@ leave
      }
      if (Number(number) > loops) break;               //@ stop
      skip = loops;                                    //@ skipped
    }
  }
  return steps[0] % MOD;                               //@ end
}
`,
        java: `
class Solution {
  static final int MOD = 1000000007;

  static int stepsWalked(String[] program) {
    long[] rounds = new long[program.length + 1];      //@ begin
    long[] steps = new long[program.length + 1];       //@ begin
    int top = 0, skip = 0;                             //@ begin
    for (String line : program) {
      String[] words = line.split(" ");
      if (skip > 0) {
        if (words[0].equals("loop")) skip++;           //@ skip
        if (words[0].equals("end")) skip--;            //@ skip
      } else if (words[0].equals("step")) {
        steps[top]++;                                  //@ step
      } else if (words[0].equals("loop")) {
        if (Integer.parseInt(words[1]) == 0) {
          skip = 1;                                    //@ none
        } else {
          top++;                                       //@ open
          rounds[top] = Integer.parseInt(words[1]);    //@ open
          steps[top] = 0;                              //@ open
        }
      } else if (words[0].equals("end")) {
        long body = steps[top] % MOD * rounds[top] % MOD;   //@ close
        top--;                                         //@ close
        steps[top] = (steps[top] + body) % MOD;        //@ close
      } else {
        int loops = Math.min(Integer.parseInt(words[1]), top);
        for (int i = 0; i < loops; i++) {
          top--;                                       //@ leave
          steps[top] = (steps[top] + steps[top + 1]) % MOD;   //@ leave
        }
        if (Integer.parseInt(words[1]) > loops) break;   //@ stop
        skip = loops;                                  //@ skipped
      }
    }
    return (int) (steps[0] % MOD);                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int stepsWalked(const vector<string>& program) {
  const long long MOD = 1000000007;
  vector<long long> rounds = {1};                      //@ begin
  vector<long long> steps = {0};                       //@ begin
  int skip = 0;                                        //@ begin
  for (const string& line : program) {
    char word = line[0];
    if (skip) {
      if (word == 'l') skip++;                         //@ skip
      if (word == 'e') skip--;                         //@ skip
    } else if (word == 's') {
      steps.back()++;                                  //@ step
    } else if (word == 'l') {
      int number = stoi(line.substr(5));
      if (number == 0) {
        skip = 1;                                      //@ none
      } else {
        rounds.push_back(number);                      //@ open
        steps.push_back(0);                            //@ open
      }
    } else if (word == 'e') {
      long long body = steps.back() % MOD * rounds.back() % MOD;   //@ close
      rounds.pop_back();                               //@ close
      steps.pop_back();                                //@ close
      steps.back() = (steps.back() + body) % MOD;      //@ close
    } else {
      int number = stoi(line.substr(6)), loops = min(number, (int)steps.size() - 1);
      for (int i = 0; i < loops; i++) {
        long long body = steps.back();                 //@ leave
        rounds.pop_back();                             //@ leave
        steps.pop_back();                              //@ leave
        steps.back() = (steps.back() + body) % MOD;    //@ leave
      }
      if (number > loops) break;                       //@ stop
      skip = loops;                                    //@ skipped
    }
  }
  return steps[0] % MOD;                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes no notice of break', js: variant({ leave: '' }) },
    { name: 'Leaves only the innermost loop', js: variant({ number: '1' }) },
    { name: 'Does the other rounds all the same', js: variant({ share: 'mul(body, r)' }) },
    { name: 'Goes on behind the next end', js: variant({ inner: '' }) },
    { name: 'Obeys a break in a loop of 0 rounds', js: variant({ none: 'rounds.push(0), steps.push(0)' }) },
    { name: 'Does a loop of 0 rounds once', js: variant({ none: 'rounds.push(1), steps.push(0)' }) },
    { name: 'Goes on when too few loops are open', js: variant({ stop: '' }) },
    { name: 'Multiplies numbers that do not fit', js: variant({ mul: '(a * b) % MOD' }) },
  ],
  mistakes: [
    { title: 'Taking break for a short round', text: 'In many languages `continue` ends the round and `break` ends the loop. After a break no other round comes, so the steps of this round are not multiplied by anything.', wrong: 'Does the other rounds all the same', shows: { program: ['loop 6', 'step', 'break 1', 'end'] } },
    { title: 'Looking for the next end', text: 'Behind a break there can be whole loops, and each has an end of its own. Count: another `loop` on the way means one more `end` to pass.', wrong: 'Goes on behind the next end', shows: { program: ['loop 3', 'break 1', 'loop 2', 'end', 'step', 'end'] } },
    { title: 'Obeying a break that nobody reaches', text: 'In a loop of 0 rounds nothing happens, and that goes for its breaks too. If you only multiply by 0 at the end, the break has already thrown out the loops around it.', wrong: 'Obeys a break in a loop of 0 rounds', shows: { program: ['loop 3', 'step', 'loop 0', 'break 2', 'end', 'end'] } },
    { title: 'Leaving one loop whatever the number says', text: '`break 2` also ends the loop around the innermost one. Its other rounds are lost, and so is everything that stands in it behind the inner loop.', wrong: 'Leaves only the innermost loop', shows: { program: ['loop 4', 'loop 3', 'step', 'break 2', 'end', 'step', 'end'] } },
    { title: 'Multiplying too late or too large', text: 'Two numbers below 1,000,000,007 have a product of up to 19 digits. That fits into 64 bits, but not into 32, and JavaScript numbers are exact only up to about 9,000,000,000,000,000. Take the remainder after every product.', wrong: 'Multiplies numbers that do not fit', shows: { program: ['loop 999999999', 'loop 999999998', 'step', 'end', 'end'] } },
  ],
  questions: [
    { q: 'Why can a break not come in the third round?', a: 'Because nothing in this language looks at the number of the round. There are no conditions and no variables, so every round does the same as the one before. If the break is reached at all, then in round one.' },
    { q: 'What would change if break had a condition?', a: 'Then the rounds could differ, and with variables in the language no method could work it out for every program. That is the halting problem. This small language avoids it, and that is why the steps can be counted without running it.' },
    { q: 'Is the remainder a problem when a loop has 0 steps in a round?', a: 'No. A remainder of 0 may stand for 0 steps or for a multiple of 1,000,000,007, and for adding and multiplying both are the same. It would only matter if you had to decide something by it. The number of rounds does decide something, so keep that one as it is.' },
    { q: 'Could I use recursion instead of a stack?', a: 'Yes, one call for each loop is a natural way to write it. But 50,000 loops in each other are 50,000 calls in each other. Python stops at about 1,000, and Java and JavaScript at some ten thousand, unless you give them more room.' },
    { q: 'How does this show why nested loops are slow?', a: 'The rounds of loops in each other are multiplied, those of loops side by side are added. Two loops of a million rounds make a million million steps when nested, and two million side by side.' },
  ],
  related: ['decode-nested-repeats', 'calculator-with-brackets', 'own-time-of-jobs-that-interrupt-each-other', 'largest-depth-of-brackets', 'work-out-a-postfix-row'],
}

// The rounds of all loops around a line, from the outside in
function factorsOf(program, rounds, line) {
  const open = []
  for (let i = 0; i < line; i++) { if (wordOf(program[i]) === 'loop') open.push(rounds[i] ?? 0); if (program[i] === 'end') open.pop() }
  return open
}

// The last approach with one slip
function variant({ number = 'Number(text)', none = 'skip = 1', inner = 'if (word === "loop") skip++;', share = 'body', stop = 'if (number > loops) break;', mul = '(((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD', leave }) {
  return `
function stepsWalked(program) {
  const MOD = 1000000007;
  const mul = (a, b) => ${mul};
  const rounds = [1], steps = [0];
  const give = (x) => { steps[steps.length - 1] = (steps.at(-1) + x) % MOD; };
  let skip = 0;
  for (const line of program) {
    const [word, text] = line.split(" ");
    if (skip) {
      ${inner}
      if (word === "end") skip--;
    } else if (word === "step") {
      give(1);
    } else if (word === "loop") {
      if (text === "0") ${none};
      else { rounds.push(Number(text)); steps.push(0); }
    } else if (word === "end") {
      if (steps.length < 2) continue;
      const body = steps.pop(), r = rounds.pop();
      give(mul(body, r));
    }${leave === '' ? '' : ` else {
      const number = ${number}, loops = Math.min(number, steps.length - 1);
      for (let i = 0; i < loops; i++) {
        const body = steps.pop(), r = rounds.pop();
        give(${share});
      }
      ${stop}
      skip = loops;
    }`}
  }
  return steps[0];
}
`
}
