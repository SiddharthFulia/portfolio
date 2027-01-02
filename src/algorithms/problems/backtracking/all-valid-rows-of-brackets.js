const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const brackets = (n) => (n === 1 ? '1 bracket' : `${n} brackets`)
// How many brackets are open after each one
const openAfter = (row) => { let open = 0; return [...row].map((c) => (open += c === '(' ? 1 : -1)) }
const firstBelow = (row) => openAfter(row).indexOf(-1)
const isValid = (row) => firstBelow(row) < 0 && (openAfter(row).at(-1) ?? 0) === 0
const whyNot = (row) => {
  const at = firstBelow(row), left = openAfter(row).at(-1)
  return at >= 0 ? `the bracket at place ${at} closes nothing` : `${brackets(left)} ${left === 1 ? 'stays' : 'stay'} open`
}
const both = (row, tone = {}) => ({ row: { cells: row, tone }, open: { cells: openAfter(row), tone } })
const TWO = { row: { type: 'row', label: 'row' }, open: { type: 'row', label: 'open after each bracket', index: false } }

export default {
  rank: 78,
  title: 'All valid rows of brackets',
  known: ['Catalan numbers', 'Dyck words'],
  also: ['generate parentheses', 'balanced parentheses combinations', 'well-formed brackets'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'divide and conquer'],
  topics: ['stacks', 'divide-conquer'],
  about: 'List all rows of n pairs of round brackets in which every bracket is closed and none is closed too early.',

  task: [
    'Think of a walk in the mountains. An opening bracket is one step up, a closing bracket is one step down. The walk begins and ends at the hut, and it never goes below it. Such a row of brackets is called valid.',
    'You get the number of `pairs`. Return all valid rows with exactly that many opening and as many closing brackets, each row once and in any order.',
  ],
  call: {
    name: 'bracketRows',
    takes: { pairs: { type: 'int', label: 'Number of pairs', min: 1, max: 8, most: 4 } },
    gives: 'string[]',
  },
  examples: [
    { in: { pairs: 3 }, out: ['((()))', '(()())', '(())()', '()(())', '()()()'], why: 'Five rows. ())(() has three pairs too, but after its third bracket one more is closed than was opened.' },
    { in: { pairs: 2 }, out: ['(())', '()()'], why: 'The second pair stands either inside the first one or behind it.' },
    { in: { pairs: 1 }, out: ['()'], why: 'The other row would be )( and begins with a step down.' },
  ],
  limits: [
    { is: '1 to 8 pairs', so: '8 pairs are 16 brackets, which can be written in 65,536 ways. Only 1,430 of them are valid.' },
  ],
  hints: [
    'How do you check a finished row? Walk along it and count how many brackets are open. What must never happen, and what must be true at the end?',
    'You need not wait for the end of a row. When may the next bracket be an opening one, and when a closing one?',
    'Two numbers are enough to decide that: how many brackets were opened so far, and how many were closed.',
  ],
  asks: {
    views: { ...TWO, rows: { type: 'set', label: 'wanted' } },
    *steps() {
      const all = ['((()))', '()()()', '(()())', '(())()', '()(())']
      const draw = (say, row, tone, n) => ({ say, ...both(row, tone), rows: { cells: all.slice(0, n), tone: { good: n === 5 ? all : all.slice(n - 1, n) } } })
      yield draw('There are 3 pairs, so each row has 6 brackets. The lower line counts how many are open.', '((()))', {}, 0)
      yield draw('Here it goes up to 3 and back down to 0. This row is valid.', '((()))', { good: range(0, 6) }, 1)
      yield draw('Three small steps up and down are fine too.', '()()()', { good: range(0, 6) }, 2)
      yield draw('This row has three of each, but the third bracket closes one that was never opened.', '())(()', { bad: [2] }, 2)
      yield draw('Here two brackets stay open at the end. That does not count either.', '(()(()', { bad: [5] }, 2)
      yield draw('In all there are five valid rows. Return them in any order.', '()(())', { good: range(0, 6) }, 5)
    },
  },
  hidden: [
    { name: 'Four pairs, 14 rows', in: { pairs: 4 }, breaks: 'Code that counts the brackets, but not in which order they come.', catches: ['Counts the brackets, but not in which order they come', 'Puts a pair around, before or behind the shorter rows', 'Inserts a pair everywhere and keeps the repeats'] },
    { name: 'Five pairs, 42 rows', in: { pairs: 5 }, breaks: 'Code that puts a pair around, before or behind the shorter rows.', catches: ['Counts the brackets, but not in which order they come', 'Puts a pair around, before or behind the shorter rows', 'Inserts a pair everywhere and keeps the repeats'] },
    { name: 'Six pairs, 132 rows', in: { pairs: 6 }, breaks: 'Code that inserts a pair everywhere and keeps the repeats.', catches: ['Counts the brackets, but not in which order they come', 'Puts a pair around, before or behind the shorter rows', 'Inserts a pair everywhere and keeps the repeats'] },
    { name: 'Seven pairs, 429 rows', in: { pairs: 7 }, breaks: 'Code that counts the brackets, but not in which order they come.', catches: ['Counts the brackets, but not in which order they come', 'Puts a pair around, before or behind the shorter rows', 'Inserts a pair everywhere and keeps the repeats'] },
    { name: 'Eight pairs, 1,430 rows', in: { pairs: 8 }, breaks: 'Code that puts a pair around, before or behind the shorter rows.', catches: ['Counts the brackets, but not in which order they come', 'Puts a pair around, before or behind the shorter rows', 'Inserts a pair everywhere and keeps the repeats'] },
  ],
  same: 'any order',
  random: (r) => ({ pairs: r.int(1, 4) }),

  approaches: [
    {
      id: 'write-all',
      name: 'Write all rows, keep the valid ones',
      time: 'O(n · 4ⁿ)', space: 'O(n²)',
      cost: 'A row has 2n places with two choices each. That makes 2 · 2 · … = 4ⁿ rows, and checking one takes up to 2n steps. For 8 pairs, 98 of 100 rows are thrown away. Up to 2n calls are open, each with its own beginning.',
      idea: [
        'Write an opening bracket and go on, then a closing one and go on, until the row has 2n brackets. In this way every row arises that can be written at all.',
        'Check each finished row: go along it and count the open brackets. The count must never fall below 0, and it must be 0 at the end.',
      ],
      right: 'All rows of the right length are written, so the valid ones are among them. The check asks for exactly what makes a row valid. A count below 0 means that a bracket closes nothing, and a count above 0 at the end means that one was never closed.',
      use: 'To check a faster solution, or when the rule for a valid row is so odd that you can only test it at the end.',
      views: { ...TWO, found: { type: 'set', label: 'found' } },
      *steps({ pairs }) {
        const size = 2 * pairs, total = 4 ** pairs, found = []
        const rowOf = (x) => x.toString(2).padStart(size, '0').replaceAll('0', '(').replaceAll('1', ')')
        const draw = (at, say, row, tone, fresh = []) => ({ at, say, vars: { found: found.length }, ...both(row, tone), found: { cells: found, tone: { good: fresh } } })
        yield draw('write', `A row has ${size} places, and each can hold ( or ). That makes ${total} rows. The first one is ${rowOf(0)}.`, rowOf(0), { now: range(0, size) })
        for (let x = 0; x < total; x++) {
          const row = rowOf(x)
          if (isValid(row)) {
            found.push(row)
            yield draw(['check', 'keep'], `Row ${x + 1}, ${row}, is valid: the count never falls below 0 and ends at 0. Keep it.`, row, { good: range(0, size) }, [row])
            continue
          }
          let next = x
          while (next + 1 < total && !isValid(rowOf(next + 1))) next++
          const many = next - x, below = firstBelow(row)
          yield draw('check', `Row ${x + 1}, ${row}, is not valid: ${whyNot(row)}.${many ? ` The next ${many === 1 ? 'one is' : `${many} are`} not valid either.` : ' Drop it.'}`, row, { bad: [below < 0 ? size - 1 : below] })
          x = next
        }
        yield draw('end', `All ${total} rows are checked, and ${found.length === 1 ? 'one is' : `${found.length} are`} valid.`, '', {}, found)
        return found
      },
      code: {
        python: `
def bracket_rows(pairs):
    found = []

    def is_valid(row):
        count = 0
        for bracket in row:
            count += 1 if bracket == "(" else -1
            if count < 0:                   #@ check
                return False
        return count == 0                   #@ check

    def write(row):
        if len(row) == 2 * pairs:
            if is_valid(row):
                found.append(row)           #@ keep
            return
        write(row + "(")                    #@ write
        write(row + ")")                    #@ write

    write("")
    return found                            #@ end
`,
        js: `
function bracketRows(pairs) {
  const found = [];

  function isValid(row) {
    let count = 0;
    for (const bracket of row) {
      count += bracket === "(" ? 1 : -1;
      if (count < 0) return false;          //@ check
    }
    return count === 0;                     //@ check
  }

  function write(row) {
    if (row.length === 2 * pairs) {
      if (isValid(row)) found.push(row);    //@ check keep
      return;
    }
    write(row + "(");                       //@ write
    write(row + ")");                       //@ write
  }

  write("");
  return found;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> bracketRows(int pairs) {
    List<String> found = new ArrayList<>();
    write("", 2 * pairs, found);
    return found;                               //@ end
  }

  static void write(String row, int size, List<String> found) {
    if (row.length() == size) {
      if (isValid(row)) found.add(row);         //@ check keep
      return;
    }
    write(row + "(", size, found);              //@ write
    write(row + ")", size, found);              //@ write
  }

  static boolean isValid(String row) {
    int count = 0;
    for (char bracket : row.toCharArray()) {
      count += bracket == '(' ? 1 : -1;
      if (count < 0) return false;              //@ check
    }
    return count == 0;                          //@ check
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool isValid(const string& row) {
  int count = 0;
  for (char bracket : row) {
    count += bracket == '(' ? 1 : -1;
    if (count < 0) return false;                //@ check
  }
  return count == 0;                            //@ check
}

void writeRow(const string& row, size_t size, vector<string>& found) {
  if (row.size() == size) {
    if (isValid(row)) found.push_back(row);     //@ check keep
    return;
  }
  writeRow(row + "(", size, found);             //@ write
  writeRow(row + ")", size, found);             //@ write
}

vector<string> bracketRows(int pairs) {
  vector<string> found;
  writeRow("", 2 * pairs, found);
  return found;                                 //@ end
}
`,
      },
    },
    {
      id: 'close-what-is-open',
      name: 'Close only what is open',
      time: 'O(4ⁿ)', space: 'O(n²)',
      cost: 'Every beginning that is written leads to at least one valid row, so no work is wasted. There are fewer than 4ⁿ divided by n of these rows, each with 2n brackets. Up to 2n calls are open, each with its own beginning.',
      idea: [
        'Keep two counts while you write: how many brackets were opened, and how many were closed.',
        'An opening bracket is allowed as long as not all pairs are opened. A closing one is allowed as long as more were opened than closed. Try each allowed bracket, go on, and then take it back.',
      ],
      right: 'The rule for closing keeps the count from ever falling below 0. When 2n brackets are written, exactly n were opened, so n were closed and nothing stays open. So every finished row is valid. The other way round, each bracket of a valid row is allowed at the moment it is written, so no valid row is missed.',
      use: 'The usual way. Whenever you can tell from a beginning that it cannot be completed, do not write it at all instead of throwing it away later.',
      views: { ...TWO, found: { type: 'set', label: 'found' } },
      *steps({ pairs }) {
        const found = []
        const draw = (at, say, row, opened, tone, fresh = []) => ({ at, say, vars: { opened, closed: row.length - opened }, ...both(row, tone), found: { cells: found, tone: { good: fresh } } })
        yield draw('begin', 'Nothing is written and nothing is open, so the row has to begin with an opening bracket.', '', 0, {})
        function* write(row, opened, closed, back) {
          const last = [row.length - 1]
          if (opened === pairs) {
            // From here on only one bracket is allowed at each place.
            const whole = row.padEnd(2 * pairs, ')'), rest = whole.length - row.length
            found.push(whole)
            yield draw(['open', 'close', 'full'], `${back}Open pair ${pairs}, the last one. ${rest === 1 ? 'The last place has' : `The last ${rest} places have`} to close. ${whole} is finished.`, whole, opened, { good: range(0, whole.length) }, [whole])
            return
          }
          if (row) {
            const open = opened - closed
            yield draw(row.endsWith('(') ? 'open' : 'close', row.endsWith('(') ? `${back}Open pair ${opened}. Now ${open === 1 ? '1 is' : `${open} are`} open.` : `${back}Close one instead. ${open ? `Now ${open === 1 ? '1 is' : `${open} are`} open.` : 'Nothing is open any more, so the next one has to open.'}`, row, opened, { now: last })
          }
          yield* write(`${row}(`, opened + 1, closed, '')
          if (closed < opened) yield* write(`${row})`, opened, closed + 1, `Go back to ${row}. `)
        }
        yield* write('', 0, 0, '')
        yield draw('end', `No choice is left. There ${found.length === 1 ? 'is 1 valid row' : `are ${found.length} valid rows`}.`, '', 0, {}, found)
        return found
      },
      code: {
        python: `
def bracket_rows(pairs):
    found = []

    def write(row, opened, closed):
        if len(row) == 2 * pairs:
            found.append(row)                         #@ full
            return
        if opened < pairs:
            write(row + "(", opened + 1, closed)      #@ open
        if closed < opened:
            write(row + ")", opened, closed + 1)      #@ close

    write("", 0, 0)                                   #@ begin
    return found                                      #@ end
`,
        js: `
function bracketRows(pairs) {
  const found = [];

  function write(row, opened, closed) {
    if (row.length === 2 * pairs) {
      found.push(row);                                //@ full
      return;
    }
    if (opened < pairs) write(row + "(", opened + 1, closed);   //@ open
    if (closed < opened) write(row + ")", opened, closed + 1);  //@ close
  }

  write("", 0, 0);                                    //@ begin
  return found;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> bracketRows(int pairs) {
    List<String> found = new ArrayList<>();
    write("", 0, 0, pairs, found);                    //@ begin
    return found;                                     //@ end
  }

  static void write(String row, int opened, int closed, int pairs, List<String> found) {
    if (row.length() == 2 * pairs) {
      found.add(row);                                 //@ full
      return;
    }
    if (opened < pairs) write(row + "(", opened + 1, closed, pairs, found);   //@ open
    if (closed < opened) write(row + ")", opened, closed + 1, pairs, found);  //@ close
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

void writeRow(const string& row, int opened, int closed, int pairs, vector<string>& found) {
  if ((int)row.size() == 2 * pairs) {
    found.push_back(row);                             //@ full
    return;
  }
  if (opened < pairs) writeRow(row + "(", opened + 1, closed, pairs, found);   //@ open
  if (closed < opened) writeRow(row + ")", opened, closed + 1, pairs, found);  //@ close
}

vector<string> bracketRows(int pairs) {
  vector<string> found;
  writeRow("", 0, 0, pairs, found);                   //@ begin
  return found;                                       //@ end
}
`,
      },
    },
    {
      id: 'inside-and-behind',
      name: 'Put shorter rows inside and behind',
      time: 'O(4ⁿ)', space: 'O(4ⁿ)',
      cost: 'Each row is put together once from two rows that are already there. All shorter rows stay in memory: for 8 pairs that is 626 rows besides the 1,430 asked for.',
      idea: [
        'Look at the first bracket of a valid row and at the one that closes it. Between the two stands a valid row, and behind them stands another one. Both are shorter, and both may be empty.',
        'So build the rows from small to large. For n pairs, one pair is the outer one. Share the other n − 1 pairs between inside and behind in every possible way, and combine every row for the inside with every row for behind.',
      ],
      right: 'The bracket that closes the first one is fixed by the row, so each valid row falls apart into inside and behind in one way only. Two different choices therefore never give the same row, and each row is met when its own two parts are combined. Around and beside valid rows nothing can go wrong, so all the rows built are valid.',
      use: 'When you want to know how many rows there are: replace the lists by their lengths, and you get the count without writing a single row.',
      views: { row: { type: 'row', label: 'new row' }, shorter: { type: 'set', label: 'finished shorter rows' }, found: { type: 'set', label: 'rows with one pair more' } },
      *steps({ pairs }) {
        const rows = [['']]
        const draw = (at, say, row, inside, found, more = {}, fresh = []) => ({
          at, say, vars: row ? { n: row.length / 2, inside } : {},
          row: { cells: row, span: { inside: [1, 2 * inside], behind: [2 * inside + 2, row.length - 1] }, tone: row ? { now: [0, 2 * inside + 1] } : {} },
          shorter: { cells: rows.slice(1, pairs).flat(), tone: more }, found: { cells: found, tone: { good: fresh } },
        })
        yield draw('begin', 'With 0 pairs there is one row, the empty one. It will serve as an empty inside and an empty behind.', '', 0, [])
        for (let n = 1; n <= pairs; n++) {
          const longer = []
          for (let inside = 0; inside < n; inside++) for (const a of rows[inside]) for (const b of rows[n - 1 - inside]) {
            const row = `(${a})${b}`
            longer.push(row)
            yield draw('join', `${n} ${n === 1 ? 'pair' : 'pairs'}: one pair around ${a || 'nothing'}, and behind it ${b || 'nothing'}. That gives ${row}.`, row, inside, longer, { pair: [a, b].filter(Boolean) }, [row])
          }
          rows.push(longer)
          if (n < pairs) yield draw('store', `These are all rows with ${n} ${n === 1 ? 'pair' : 'pairs'}. Keep them for the longer ones.`, '', 0, [], { good: longer })
        }
        const last = rows[pairs]
        yield draw('end', `Inside and behind have shared the pairs in every way. ${last.length === 1 ? '1 row is' : `${last.length} rows are`} the answer.`, '', 0, last, {}, last)
        return last
      },
      code: {
        python: `
def bracket_rows(pairs):
    rows = [[""]]                                          #@ begin
    for n in range(1, pairs + 1):
        longer = []
        for inside in range(n):
            for a in rows[inside]:
                for b in rows[n - 1 - inside]:
                    longer.append("(" + a + ")" + b)       #@ join
        rows.append(longer)                                #@ store
    return rows[pairs]                                     #@ end
`,
        js: `
function bracketRows(pairs) {
  const rows = [[""]];                                     //@ begin
  for (let n = 1; n <= pairs; n++) {
    const longer = [];
    for (let inside = 0; inside < n; inside++) {
      for (const a of rows[inside]) {
        for (const b of rows[n - 1 - inside]) {
          longer.push("(" + a + ")" + b);                  //@ join
        }
      }
    }
    rows.push(longer);                                     //@ store
  }
  return rows[pairs];                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> bracketRows(int pairs) {
    List<List<String>> rows = new ArrayList<>();
    rows.add(List.of(""));                                 //@ begin
    for (int n = 1; n <= pairs; n++) {
      List<String> longer = new ArrayList<>();
      for (int inside = 0; inside < n; inside++) {
        for (String a : rows.get(inside)) {
          for (String b : rows.get(n - 1 - inside)) {
            longer.add("(" + a + ")" + b);                 //@ join
          }
        }
      }
      rows.add(longer);                                    //@ store
    }
    return rows.get(pairs);                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> bracketRows(int pairs) {
  vector<vector<string>> rows = {{""}};                    //@ begin
  for (int n = 1; n <= pairs; n++) {
    vector<string> longer;
    for (int inside = 0; inside < n; inside++) {
      for (const string& a : rows[inside]) {
        for (const string& b : rows[n - 1 - inside]) {
          longer.push_back("(" + a + ")" + b);             //@ join
        }
      }
    }
    rows.push_back(longer);                                //@ store
  }
  return rows[pairs];                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the brackets, but not in which order they come',
      js: `
function bracketRows(pairs) {
  const found = [];
  const write = (row, opened, closed) => {
    if (opened === pairs && closed === pairs - 1) { found.push(row + ")"); return; }
    if (opened < pairs) write(row + "(", opened + 1, closed);
    if (closed < pairs - 1) write(row + ")", opened, closed + 1);
  };
  write("(", 1, 0);
  return found;
}
`,
    },
    {
      name: 'Puts a pair around, before or behind the shorter rows',
      js: `
function bracketRows(pairs) {
  let rows = new Set([""]);
  for (let n = 1; n <= pairs; n++) {
    const longer = new Set();
    for (const row of rows) longer.add("(" + row + ")").add("()" + row).add(row + "()");
    rows = longer;
  }
  return [...rows];
}
`,
    },
    {
      name: 'Inserts a pair everywhere and keeps the repeats',
      js: `
function bracketRows(pairs) {
  let rows = ["()"];
  for (let n = 2; n <= pairs; n++) {
    rows = rows.flatMap((row) => row.split("").map((_, i) => row.slice(0, i) + "()" + row.slice(i)));
  }
  return rows;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting without looking at the order', text: 'As many closing as opening brackets is not enough, even if the row begins with `(` and ends with `)`. In `())(()` the numbers are right, but the third bracket closes nothing. The count has to be right at every place, not only at the end. With two pairs nobody notices.', wrong: 'Counts the brackets, but not in which order they come', shows: { pairs: 3 } },
    { title: 'Adding a pair only outside', text: 'From each shorter row you can make one with a pair around it, before it and behind it. Up to three pairs that finds everything. With four pairs `(())(())` is missing, because it is made of two rows with two pairs each.', wrong: 'Puts a pair around, before or behind the shorter rows', shows: { pairs: 4 } },
    { title: 'Finding rows more than once', text: 'A pair put into `()` at the front or inside gives `()()` and `(())`. With longer rows, different places give the same result: `()()()` comes twice. Either use a set, or build so that each row has one way only.', wrong: 'Inserts a pair everywhere and keeps the repeats', shows: { pairs: 3 } },
  ],
  questions: [
    { q: 'How many valid rows are there for n pairs?', a: '1, 2, 5, 14, 42, 132, 429 and 1,430 for 1 to 8 pairs. These are the Catalan numbers. They also count the shapes of binary trees with n nodes, and the ways to cut a polygon with n + 2 corners into triangles.' },
    { q: 'Why are two counters enough, without a stack?', a: 'There is only one kind of bracket. So it does not matter which open bracket is closed, only that there is one. With round and square brackets mixed you would have to remember the open ones in their order.' },
    { q: 'Is there a formula for the number of rows?', a: 'Yes: take the number of ways to choose n of 2n places, and divide it by n + 1. For 3 pairs that is 20 / 4 = 5.' },
    { q: 'In which order do the rows come out?', a: 'When you try the opening bracket first, they come in dictionary order, because `(` stands before `)` in the table of characters. The way with inside and behind gives another order.' },
  ],
  related: ['all-selections-of-a-list', 'place-n-queens'],
}
