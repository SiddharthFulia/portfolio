const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const plain = (js) => js.replace(/ *\/\/@.*$/gm, '')
const evens = (code) => [...code].filter((sign) => sign % 2 === 0).length
// A lock of the largest kind. Only states 0 and 1 are used, and their arrows stand at the end of the list: an even digit changes between them.
const lock = (r, states, without) => range(0, states).reverse().flatMap((s) => range(0, 10).filter((d) => s > 1 || d !== without).map((d) => [s, d, s > 1 ? r.int(0, states - 1) : states < 2 ? 0 : d % 2 ? s : 1 - s]))

const TABLE = `
function gateIsOpen(states, arrows, openIn, code) {
  const table = Array.from({ length: states }, () => Array(10).fill(-1));  //@ fill
  for (const [from, digit, to] of arrows) table[from][digit] = to;  //@ fill

  let state = 0;                                          //@ begin
  for (const sign of code) {
    state = table[state][Number(sign)];                   //@ step
    if (state < 0) return false;                          //@ jam
  }
  return openIn.includes(state);                          //@ end
}
`

export default {
  rank: 6008,
  title: 'Does the machine accept the text',
  known: ['deterministic finite automaton', 'DFA simulation'],
  also: ['simulate a finite state machine', 'run a DFA on a string', 'state transition table'],
  level: 'easy',
  sections: ['graph-search', 'strings'],
  parts: { 'advanced-strings': 'string-automata', 'graph-search': 'states-as-points', strings: 'read-and-rewrite' },
  tags: ['simulation', 'graph', 'string matching'],
  topics: ['graphs', 'hash-tables'],
  about: 'A garden gate has a lock with digits and a small machine inside. Is the gate open after the last digit of a code?',

  task: [
    'The lock of a garden gate has the digits 0 to 9. Inside it is a small machine that is always in one of `states` states, numbered from 0, and at first in state 0. Each of the `arrows` is `[from, digit, to]`: in state `from`, pressing this digit leads to state `to`. No state has two arrows for the same digit.',
    'In the states of the list `openIn` the gate is open, in all others it is shut. If a digit is pressed for which the present state has no arrow, the lock jams and the gate stays shut, whatever follows.',
    'Return whether the gate is open after the whole `code` has been pressed. The code may be empty.',
  ],
  call: {
    name: 'gateIsOpen',
    takes: {
      states: { type: 'int', label: 'States', min: 1, max: 2000, most: 5 },
      arrows: { type: 'int[][]', label: 'Arrows: from, digit, to', min: 0, max: 1999, least: 1, upTo: 20000, most: 7 },
      openIn: { type: 'int[]', label: 'Open in these states', min: 0, max: 1999, least: 1, upTo: 2000, most: 4 },
      code: { type: 'string', label: 'Code', least: 0, upTo: 500000, most: 8, letters: '0-9', lettersSay: 'only digits from 0 to 9' },
    },
    gives: 'bool',
    valid({ states, arrows, openIn }) {
      const seen = new Set()
      for (const arrow of arrows) {
        if (arrow.length !== 3) return 'Each arrow needs three numbers: from, digit, to.'
        const [from, digit, to] = arrow
        if (from >= states || to >= states) return `With ${states} states the last one is ${states - 1}.`
        if (digit > 9) return 'The digit of an arrow is from 0 to 9.'
        if (seen.has(from * 10 + digit)) return `State ${from} has two arrows for the digit ${digit}.`
        seen.add(from * 10 + digit)
      }
      if (openIn.some((state) => state >= states)) return `With ${states} states the last one is ${states - 1}.`
    },
  },
  examples: [
    { in: { states: 3, arrows: [[0, 4, 1], [1, 4, 1], [1, 7, 2], [2, 4, 1]], openIn: [2], code: '47447' }, out: true, why: 'The states are 0, 1, 2, 1, 1, 2. The last one is in the list, so the gate is open.' },
    { in: { states: 3, arrows: [[0, 4, 1], [1, 4, 1], [1, 7, 2], [2, 4, 1]], openIn: [2], code: '474' }, out: false, why: 'After 47 the gate was open. The last 4 leads back to state 1, and there it is shut.' },
    { in: { states: 3, arrows: [[0, 4, 1], [1, 4, 1], [1, 7, 2], [2, 4, 1]], openIn: [2], code: '747' }, out: false, why: 'State 0 has no arrow for the 7, so the lock jams at the first digit. The 47 behind it does not help any more.' },
  ],
  limits: [
    { is: '1 to 2,000 states with up to 10 arrows each', so: 'There are at most 20,000 arrows, in any order.', met: ({ states, arrows }) => states === 2000 && arrows.length === 20000 },
    { is: 'A code of 0 to 500,000 digits', so: 'Reading through all arrows for each digit would be up to 10 billion steps.' },
  ],
  hints: [
    'You need to remember only one number: the state in which the machine is now. What happens to it when a digit is pressed?',
    'The arrow you need is given by two things, the state and the digit. Sort all arrows beforehand so that these two lead straight to it.',
    'A table with one row for each state and ten columns holds the goal of every arrow, and −1 where there is none. Then each digit is one look into the table.',
  ],
  asks: {
    views: { lock: { type: 'graph', label: 'states, and the digits that lead on', directed: true }, code: { type: 'row', label: 'code', index: false } },
    *steps({ states, arrows, openIn, code }) {
      const draw = (tone, cells) => ({ lock: { nodes: range(0, states), edges: arrows.map(([a, d, b]) => [a, b, d]), notes: Object.fromEntries(openIn.map((s) => [s, 'open'])), tone }, code: { cells: code, tone: cells } })
      yield { say: 'Three states. The gate is open only in state 2. At the beginning the machine is in state 0.', ...draw({ now: [0] }, {}) }
      yield { say: 'The 4 leads from state 0 to state 1, and the 7 from there to state 2. Now the gate would be open.', ...draw({ kept: [0, 1], now: [2] }, { kept: [0, 1] }) }
      yield { say: 'But the code goes on. The next 4 leads back to state 1, and another 4 leaves it there.', ...draw({ now: [1] }, { kept: [0, 1, 2, 3] }) }
      yield { say: 'With the last 7 the machine is in state 2. The code is over and the gate is open: true.', ...draw({ good: [2] }, { good: range(0, 5) }) }
    },
  },
  hidden: [
    { name: 'Nothing is pressed', in: { states: 2, arrows: [[0, 5, 1]], openIn: [0], code: '' }, breaks: 'Taking an empty code for a wrong one. The machine is in state 0, and there this gate is open.', catches: ['Says no to an empty code'] },
    { name: 'Nothing pressed, gate shut', in: { states: 2, arrows: [[0, 5, 1]], openIn: [1], code: '' }, breaks: 'Answering true as long as nothing has gone wrong. State 0 is not in the list.' },
    { name: 'A single state', in: { states: 1, arrows: [[0, 2, 0]], openIn: [0], code: '222' }, breaks: 'Counting the states from 1. The only one is state 0, and its arrow leads back to it.' },
    { name: 'One state too late', in: { states: 3, arrows: [[0, 1, 1], [1, 1, 2], [2, 1, 2]], openIn: [1], code: '11' }, breaks: 'Stopping at the first open state. After the second 1 the gate is shut again.', catches: ['Is content once the gate was open', 'Leaves out the last digit'] },
    { name: 'The lock jams at the end', in: { states: 2, arrows: [[0, 3, 1], [1, 3, 0]], openIn: [1], code: '38' }, breaks: 'Staying in the open state when there is no arrow for the 8.', catches: ['Stays where it is without an arrow', 'Leaves out the last digit'] },
    { name: 'Right after a jam', in: { states: 2, arrows: [[0, 9, 1], [1, 9, 1]], openIn: [1], code: '099' }, breaks: 'Leaving out a digit that has no arrow. The two 9 behind it come too late.', catches: ['Stays where it is without an arrow'] },
    { name: 'Round in one direction', in: { states: 3, arrows: [[2, 6, 0], [0, 6, 1], [1, 6, 2]], openIn: [1], code: '6666' }, breaks: 'Mixing up where an arrow begins and where it ends. The other way round the machine would be in state 2.', catches: ['Goes along the arrows backwards'] },
    { name: 'Open in several states', in: { states: 4, arrows: [[0, 0, 3], [3, 0, 2], [2, 0, 0], [3, 1, 3]], openIn: [3, 0], code: '01100' }, breaks: 'Looking at one of the open states only. Here it is state 0 at the end, the second one in the list.', catches: ['Goes along the arrows backwards'] },
    { name: 'Six states, 200 digits', size: 200, make: (r, n) => ({ states: 6, arrows: r.shuffle(range(0, 60).map((i) => [Math.floor(i / 10), i % 10, r.int(0, 5)])), openIn: [1, 4, 5], code: r.word(n, '0123456789') }), breaks: 'Any slip in a single step. After a wrong one all further states are wrong as well.' },
    { name: 'Largest size, arrows at the end', size: 500000, make: (r, n) => { const states = Math.min(2000, n); return { states, arrows: lock(r, states), openIn: [1], code: r.word(n, '0123456789') } }, want: ({ code }) => evens(code) % 2 === 1, breaks: 'Searching all 20,000 arrows for each digit. The ones that are needed stand at the end of the list.', catches: ['follow-the-list-of-arrows'] },
    { name: 'Largest size, a jam at last', size: 500000, make(r, n) { const states = Math.min(2000, n), front = r.word(Math.max(1, n - 2), '012345678'); return { states, arrows: lock(r, states, 9), openIn: range(0, states), code: `${front}${evens(front) % 2 ? 1 : 2}9` } }, want: () => false, breaks: 'Not noticing that there is no arrow for the very last digit. The gate is open in every state, and only the jam keeps it shut.', catches: ['follow-the-list-of-arrows', 'Stays where it is without an arrow', 'Is content once the gate was open'] },
    { name: '200,000 digits, few states', size: 200000, make: (r, n) => ({ states: 8, arrows: range(0, 80).map((i) => [Math.floor(i / 10), i % 10, r.int(0, 7)]), openIn: [0, 2, 5, 7], code: r.word(n, '0123456789') }), breaks: 'Cutting the front off the code for each digit. The machine is small here, but the code is long.' },
  ],
  random(r, n = r.int(0, 7)) {
    const states = r.int(1, 4), digits = r.pick(['01', '01', '012']), all = range(0, states).flatMap((s) => [...digits].filter(() => r.chance(0.85)).map((d) => [s, Number(d), r.int(0, states - 1)]))
    return { states, arrows: all.length ? r.shuffle(all).slice(0, n > 7 ? 12 : 7) : [[0, 0, 0]], openIn: r.shuffle(range(0, states)).slice(0, r.int(1, Math.max(1, states - 1))), code: r.word(n, digits) }
  },

  approaches: [
    {
      id: 'follow-the-list-of-arrows',
      name: 'Search the list for each digit',
      time: 'O(n · a)', space: 'O(1)', growth: false,
      cost: 'For each of the n digits the list with a arrows is read until the right one is found. With 500,000 digits and 20,000 arrows that can be 10 billion looks.',
      idea: [
        'Keep the state in which the machine is, at first 0. For each digit go through the arrows and look for the one that begins in this state and belongs to this digit.',
        'If there is one, its goal is the new state. If there is none, the lock jams and the answer is false at once. After the last digit, look whether the state is in the list of open ones.',
      ],
      right: 'It does what the lock does, digit by digit. For a state and a digit there is at most one arrow, so the first one that fits is the only one, and the machine never has a choice.',
      use: 'When only a few digits are pressed, or the machine has only a few arrows. Nothing has to be prepared.',
      views: { lock: { type: 'graph', label: 'states, and the digits that lead on', directed: true }, arrows: { type: 'grid', look: 'table', label: 'list of arrows' }, code: { type: 'row', label: 'code', index: false } },
      *steps({ states, arrows, openIn, code }) {
        const edges = arrows.map(([a, d, b]) => [a, b, d]), notes = Object.fromEntries(openIn.map((s) => [s, 'open']))
        const draw = (tone, paths, row, cells) => ({ lock: { nodes: range(0, states), edges, notes, tone, paths }, arrows: { rows: arrows, top: ['from', 'digit', 'to'], tone: row < 0 ? {} : { gone: range(0, row).flatMap((i) => range(0, 3).map((c) => [i, c])), now: range(0, 3).map((c) => [row, c]) } }, code: { cells: code || [''], tone: cells } })
        let state = 0
        yield { at: 'begin', say: 'The machine begins in state 0.', vars: { state }, ...draw({ now: [0] }, {}, -1, {}) }
        for (let i = 0; i < code.length; i++) {
          const digit = Number(code[i]), k = arrows.findIndex(([from, d]) => from === state && d === digit)
          if (k < 0) {
            yield { at: ['search', 'jam'], say: `No arrow begins in state ${state} with the digit ${digit}. The lock jams: false.`, vars: { state, digit }, ...draw({ bad: [state] }, {}, -1, { kept: range(0, i), bad: [i] }) }
            return false
          }
          const before = state
          state = arrows[k][2]
          yield { at: ['search', 'step'], say: `State ${before}, digit ${digit}: ${k ? `${k + 1} arrows are read, the last one fits` : 'the first arrow fits'}. On to state ${state}.`, vars: { state, digit }, ...draw({ now: [state] }, { now: [[before, state]] }, k, { kept: range(0, i), now: [i] }) }
        }
        const open = openIn.includes(state)
        yield { at: 'end', say: `The code is over. In state ${state} the gate is ${open ? 'open' : 'shut'}: ${open}.`, vars: { state }, ...draw({ [open ? 'good' : 'bad']: [state] }, {}, -1, { [open ? 'good' : 'kept']: range(0, code.length) }) }
        return open
      },
      code: {
        python: `
def gate_is_open(states, arrows, open_in, code):
    state = 0                                             #@ begin
    for sign in code:
        digit, goal = int(sign), -1                       #@ search
        for start, button, to in arrows:                  #@ search
            if start == state and button == digit:        #@ search
                goal = to                                 #@ step
                break                                     #@ step
        if goal < 0:
            return False                                  #@ jam
        state = goal                                      #@ step
    return state in open_in                               #@ end
`,
        js: `
function gateIsOpen(states, arrows, openIn, code) {
  let state = 0;                                          //@ begin
  for (const sign of code) {
    const digit = Number(sign);                           //@ search
    let goal = -1;                                        //@ search
    for (const [from, button, to] of arrows) {            //@ search
      if (from === state && button === digit) {           //@ search
        goal = to;                                        //@ step
        break;                                            //@ step
      }
    }
    if (goal < 0) {
      return false;                                       //@ jam
    }
    state = goal;                                         //@ step
  }
  return openIn.includes(state);                          //@ end
}
`,
        java: `
class Solution {
  static boolean gateIsOpen(int states, int[][] arrows, int[] openIn, String code) {
    int state = 0;                                        //@ begin
    for (int i = 0; i < code.length(); i++) {
      int digit = code.charAt(i) - '0', goal = -1;        //@ search
      for (int[] arrow : arrows) {                        //@ search
        if (arrow[0] == state && arrow[1] == digit) {     //@ search
          goal = arrow[2];                                //@ step
          break;                                          //@ step
        }
      }
      if (goal < 0) {
        return false;                                     //@ jam
      }
      state = goal;                                       //@ step
    }
    for (int open : openIn) if (open == state) return true;  //@ end
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool gateIsOpen(int states, const vector<vector<int>>& arrows, const vector<int>& openIn,
                const string& code) {
  int state = 0;                                          //@ begin
  for (char sign : code) {
    int digit = sign - '0', goal = -1;                    //@ search
    for (const auto& arrow : arrows) {                    //@ search
      if (arrow[0] == state && arrow[1] == digit) {       //@ search
        goal = arrow[2];                                  //@ step
        break;                                            //@ step
      }
    }
    if (goal < 0) {
      return false;                                       //@ jam
    }
    state = goal;                                         //@ step
  }
  return count(openIn.begin(), openIn.end(), state) > 0;  //@ end
}
`,
      },
    },
    {
      id: 'one-look-into-a-table',
      name: 'A table with a row for each state',
      time: 'O(n + a)', space: 'O(s)', growth: false,
      cost: 'Each of the a arrows is written down once, and each of the n digits is one look into the table. For s states it has 10 · s cells, here at most 20,000.',
      idea: [
        'Before the first digit, make a table with a row for each state and a column for each of the ten digits. An arrow `[from, digit, to]` puts its goal into row `from` and column `digit`. Cells without an arrow keep a −1.',
        'Then follow the code: the state says which row, the digit says which column, and the cell is the new state. A −1 means that the lock has jammed.',
      ],
      right: 'A state and a digit belong to one cell, and no two arrows share a cell. So the cell says the same as a search through all arrows. What came before the present state never matters, because the machine itself remembers nothing else.',
      use: 'Whenever the same machine reads many signs: searching a word in a text, checking how a number is written, the rules of a ticket machine. Each sign is read once and never again.',
      views: { lock: { type: 'graph', label: 'states, and the digits that lead on', directed: true }, table: { type: 'grid', look: 'table', label: 'row: state, column: digits that occur' }, code: { type: 'row', label: 'code', index: false } },
      *steps({ states, arrows, openIn, code }) {
        const edges = arrows.map(([a, d, b]) => [a, b, d]), notes = Object.fromEntries(openIn.map((s) => [s, 'open']))
        const digits = [...new Set([...arrows.map(([, d]) => d), ...[...code].map(Number)])].sort((a, b) => a - b).slice(0, 8)
        const table = range(0, states).map(() => Array(10).fill(-1))
        const draw = (tone, paths, grid, cells) => ({ lock: { nodes: range(0, states), edges, notes, tone, paths }, table: { rows: table.map((row) => digits.map((d) => row[d])), top: digits, left: range(0, states), tone: grid }, code: { cells: code || [''], tone: cells } })
        for (const [from, digit, to] of arrows) table[from][digit] = to
        yield { at: 'fill', say: `Each of the ${arrows.length} arrows goes into one cell. −1 is left where a state has no arrow for a digit.`, vars: {}, ...draw({}, {}, { pair: arrows.filter(([, d]) => digits.includes(d)).map(([from, d]) => [from, digits.indexOf(d)]) }, {}) }
        let state = 0
        yield { at: 'begin', say: 'The machine begins in state 0, so the first row counts.', vars: { state }, ...draw({ now: [0] }, {}, { pair: digits.map((_, c) => [0, c]) }, {}) }
        for (let i = 0; i < code.length; i++) {
          const digit = Number(code[i]), before = state, cell = [[before, digits.indexOf(digit)]]
          state = table[before][digit]
          if (state < 0) {
            yield { at: ['step', 'jam'], say: `Row ${before}, column ${digit} holds −1. The lock jams: false.`, vars: { state }, ...draw({ bad: [before] }, {}, { bad: cell }, { kept: range(0, i), bad: [i] }) }
            return false
          }
          yield { at: 'step', say: `Row ${before}, column ${digit}: the new state is ${state}.`, vars: { state }, ...draw({ now: [state] }, { now: [[before, state]] }, { now: cell }, { kept: range(0, i), now: [i] }) }
        }
        const open = openIn.includes(state)
        yield { at: 'end', say: `After the last digit it is state ${state}. There the gate is ${open ? 'open' : 'shut'}: ${open}.`, vars: { state }, ...draw({ [open ? 'good' : 'bad']: [state] }, {}, {}, { [open ? 'good' : 'kept']: range(0, code.length) }) }
        return open
      },
      code: {
        python: `
def gate_is_open(states, arrows, open_in, code):
    table = [[-1] * 10 for _ in range(states)]            #@ fill
    for start, digit, goal in arrows:                     #@ fill
        table[start][digit] = goal                        #@ fill

    state = 0                                             #@ begin
    for sign in code:
        state = table[state][int(sign)]                   #@ step
        if state < 0:
            return False                                  #@ jam
    return state in open_in                               #@ end
`,
        js: TABLE,
        java: `
import java.util.*;

class Solution {
  static boolean gateIsOpen(int states, int[][] arrows, int[] openIn, String code) {
    int[][] table = new int[states][10];                  //@ fill
    for (int[] row : table) Arrays.fill(row, -1);         //@ fill
    for (int[] arrow : arrows) table[arrow[0]][arrow[1]] = arrow[2];  //@ fill

    int state = 0;                                        //@ begin
    for (int i = 0; i < code.length(); i++) {
      state = table[state][code.charAt(i) - '0'];         //@ step
      if (state < 0) return false;                        //@ jam
    }
    for (int open : openIn) if (open == state) return true;  //@ end
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool gateIsOpen(int states, const vector<vector<int>>& arrows, const vector<int>& openIn,
                const string& code) {
  vector<vector<int>> table(states, vector<int>(10, -1));  //@ fill
  for (const auto& arrow : arrows) table[arrow[0]][arrow[1]] = arrow[2];  //@ fill

  int state = 0;                                          //@ begin
  for (char sign : code) {
    state = table[state][sign - '0'];                     //@ step
    if (state < 0) return false;                          //@ jam
  }
  return count(openIn.begin(), openIn.end(), state) > 0;  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Is content once the gate was open', js: plain(TABLE).replace('if (state < 0) return false;', 'if (state < 0) return false;\n    if (openIn.includes(state)) return true;') },
    { name: 'Stays where it is without an arrow', js: plain(TABLE).replace('state = table[state][Number(sign)];', 'const next = table[state][Number(sign)];\n    if (next >= 0) state = next;') },
    { name: 'Goes along the arrows backwards', js: plain(TABLE).replace('table[from][digit] = to', 'table[to][digit] = from') },
    { name: 'Leaves out the last digit', js: plain(TABLE).replace('of code)', 'of code.slice(0, -1))') },
    { name: 'Says no to an empty code', why: 'Only an empty code shows it, and only when the gate is open in state 0.', js: plain(TABLE).replace('let state = 0;', 'if (!code) return false;\n  let state = 0;') },
  ],
  mistakes: [
    { title: 'Opening the gate too soon', text: 'The gate may be open for a moment in the middle of the code and shut again by the next digit. Only the state after the last digit counts, so the list of open states is looked at once, behind the loop.', wrong: 'Is content once the gate was open', shows: { states: 2, arrows: [[0, 1, 1], [1, 1, 0]], openIn: [1], code: '11' } },
    { title: 'Leaving out a digit that has no arrow', text: 'Without an arrow the machine does not wait for a better digit, it jams. Return false at once. A program that stays in its state would open the gate for a code with any number of wrong digits in it.', wrong: 'Stays where it is without an arrow', shows: { states: 2, arrows: [[0, 2, 1]], openIn: [1], code: '52' } },
    { title: 'Taking 0 for “no arrow”', text: 'A new table is full of zeros in many languages. But 0 is a real state, so a missing arrow would lead back to the beginning. Fill the table with −1, or with any other number that is no state.' },
    { title: 'An empty code is a code', text: 'If nothing is pressed, the machine is still in state 0. Whether the gate is open depends on that state alone, and the loop that runs zero times gives the right answer by itself.', wrong: 'Says no to an empty code', shows: { states: 1, arrows: [[0, 7, 0]], openIn: [0], code: '' } },
  ],
  questions: [
    { q: 'What is such a machine called?', a: 'A deterministic finite automaton, DFA for short. Finite, because it has a fixed number of states, and deterministic, because state and digit always decide what comes next. To accept a text means to be in one of the chosen states at its end.' },
    { q: 'How large does the table get with letters instead of digits?', a: 'With 26 letters it has 26 columns, so 2,000 states need 52,000 cells. For all signs of the world that is too wide. Then each state gets a small map that holds only the arrows it really has.' },
    { q: 'Could I do without the state that means a jam?', a: 'Yes. Add one more state from which every digit leads back to itself, and let all missing arrows lead there. Then no cell is empty, and the loop needs no question in the middle.' },
    { q: 'What can a machine like this not do?', a: 'It cannot count without an end. Whether a text has as many opening as closing brackets is beyond it, because the number can grow larger than the number of its states. For that it would need a pile.' },
  ],
  related: ['table-that-never-looks-back', 'where-am-i-after-k-steps', 'points-that-behave-the-same', 'does-a-text-fit-a-pattern-with-brackets-and-bars', 'find-a-word-in-a-text'],
}
