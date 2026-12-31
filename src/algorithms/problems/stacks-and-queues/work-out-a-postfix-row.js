const SIGNS = ['+', '-', '*', '/']
const MOST = 2147483647
const work = (sign, a, b) => (sign === '+' ? a + b : sign === '-' ? a - b : sign === '*' ? a * b : Math.trunc(a / b) || 0)

// Every result on the way, or a sentence that says what is wrong with the row.
function results(row) {
  const stack = [], out = []
  for (const [i, x] of row.entries()) {
    if (!SIGNS.includes(x)) {
      if (!/^-?\d+$/.test(x) || Math.abs(x) > 1000) return `“${x}” at place ${i} is neither a whole number from -1,000 to 1,000 nor one of + - * /.`
      stack.push(Number(x))
      continue
    }
    if (stack.length < 2) return `The sign at place ${i} needs two numbers before it.`
    const b = stack.pop(), a = stack.pop()
    if (x === '/' && !b) return `The sign at place ${i} divides by 0.`
    const r = work(x, a, b)
    if (Math.abs(r) > MOST) return `The result at place ${i} does not fit into 32 bits.`
    stack.push(r)
    out.push(r)
  }
  return stack.length === 1 ? out : `At the end ${stack.length} numbers are left. There have to be more signs.`
}

export default {
  rank: 124,
  title: 'Work out a postfix row',
  known: ['reverse Polish notation', 'postfix notation'],
  also: ['evaluate reverse polish notation', 'evaluate postfix expression'],
  level: 'medium',
  tags: ['stack', 'maths'],
  topics: ['stacks'],
  about: 'The sign comes after its two numbers, as in 3 4 + 2 *. Work out the result without a single bracket.',

  task: [
    'In a postfix row each sign stands behind the two things it joins. `3 4 +` means 3 + 4, and `3 4 + 2 *` means (3 + 4) · 2. A number in front of a sign can itself be the result of what stands before it.',
    'You get the entries of such a `row` as texts: whole numbers and the signs `+`, `-`, `*` and `/`. Return the result. Dividing leaves out what is behind the point, so 7 / 2 is 3 and -7 / 2 is -3. The row is always complete, and nothing is divided by 0.',
  ],
  call: {
    name: 'workOut',
    takes: { row: { type: 'string[]', label: 'Numbers and signs', least: 1, upTo: 9999, most: 11 } },
    gives: 'int',
    valid: ({ row }) => { const r = results(row); return typeof r === 'string' ? r : undefined },
  },
  examples: [
    { in: { row: ['7', '2', '3', '*', '-', '8', '2', '/', '+'] }, out: 5, why: 'Written as usual this is (7 − 2 · 3) + 8 / 2. That is 1 + 4.' },
    { in: { row: ['2', '9', '-', '2', '/'] }, out: -3, why: '2 − 9 is -7. Half of it is -3.5, and without the part behind the point that is -3, not -4.' },
    { in: { row: ['-6', '4', '*'] }, out: -24, why: 'The first entry is the number -6, not a minus sign followed by a 6.' },
  ],
  limits: [
    { is: '1 to 9,999 entries', so: 'Always an odd number, because each sign turns two numbers into one. Moving the whole row for each sign adds up to millions of steps.' },
    { is: 'Each number between -1,000 and 1,000', met: ({ row }) => row.includes('-1000') && row.includes('1000') },
    { is: 'Every result on the way fits into 32 bits', so: 'So `int` is enough in Java and C++, also for a product.', met: ({ row }) => results(row).some((x) => x > 1999999999) },
  ],
  hints: [
    'Look at the first sign in the row. Which two numbers does it join, and what may you write in their place?',
    'When you read from left to right and come to a sign, both of its numbers are already known. Which of all the known numbers are they?',
    'They are always the two that were finished last. Keep the finished numbers so that the newest two are at hand, and mind which one was there first.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'row' }, usual: { type: 'row', label: 'the same in the usual way', index: false } },
    *steps({ row }) {
      const draw = (say, tone = {}, usual = [], vars = {}) => ({ say, vars, row: { cells: row, tone }, usual: { cells: usual } })
      yield draw('Five numbers and four signs. Each sign stands behind the two things it joins.')
      yield draw('The first sign joins the two numbers right before it: 2 · 3 = 6.', { now: [3], pair: [1, 2] }, ['2', '*', '3'])
      yield draw('The minus joins the 7 and this 6. The one that stands first comes first: 7 − 6, not 6 − 7.', { now: [4], pair: [0], good: [1, 2, 3] }, ['7', '-', '6'])
      yield draw('The next sign joins 8 and 2. What stands further left has nothing to do with it.', { now: [7], pair: [5, 6], gone: [0, 1, 2, 3, 4] }, ['8', '/', '2'])
      yield draw('Reading it like a pocket calculator, 7 then 2 then 3, does not work. The signs are not there yet.', { bad: [0, 1, 2] })
      yield draw('The last sign joins the two results: 1 + 4 = 5. This number is asked for.', { now: [8], good: [0, 1, 2, 3, 4, 5, 6, 7] }, ['1', '+', '4'], { answer: 5 })
    },
  },
  cases: [
    { name: 'A number without a sign', in: { row: ['42'] } },
    { name: 'All numbers first, then all signs', in: { row: ['1', '2', '3', '4', '-', '-', '-'] } },
    { name: 'A sign after each number', in: { row: ['9', '4', '-', '3', '-', '2', '*'] } },
    { name: 'Two parts that meet at the end', in: { row: ['6', '2', '+', '9', '4', '-', '*'] } },
    { name: 'The smaller divided by the larger', in: { row: ['7', '8', '/'] } },
    { name: 'Dividing by a negative number', in: { row: ['9', '-2', '/'] } },
    { name: 'A result below 0 is divided', in: { row: ['1', '6', '-', '3', '/', '7', '+'] } },
    { name: 'A large result', in: { row: ['1000', '1000', '*', '1000', '*', '2', '*'] } },
    { name: 'Smallest and largest number', in: { row: ['-1000', '1000', '-', '1000', '*'] } },
  ],
  large: [999, 9999],
  random(r, n = r.int(0, 5) * 2 + 1) {
    const top = n > 11 ? 1000 : 9, row = [], stack = []
    while (row.length < n) {
      const left = n - row.length
      if (stack.length < 2 || (stack.length < left && r.chance(0.55))) {
        const x = r.chance(0.2) ? -r.int(1, top) : r.int(0, top)
        row.push(String(x))
        stack.push(x)
      } else {
        const b = stack.pop(), a = stack.pop()
        const sign = r.pick(SIGNS.filter((s) => (s !== '/' || b) && Math.abs(work(s, a, b)) <= 1000000))
        row.push(sign)
        stack.push(work(sign, a, b))
      }
    }
    return { row }
  },
  worst: (n) => ({ row: Array.from({ length: n - 1 + (n % 2) }, (_, i) => (i <= (n - 1) >> 1 ? String((i % 9) + 1) : '-')) }),

  approaches: [
    {
      id: 'replace-in-the-row',
      name: 'Replace the first sign again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are about n / 2 signs. For each one the row is searched from the beginning, and everything behind the sign moves up by two places.',
      idea: 'Look for the first sign. The two entries before it are plain numbers, since there is no earlier sign. Work them out and write the result in place of all three. Go on until a single number is left.',
      right: 'Three entries that mean one number may be replaced by this number, the meaning of the whole row does not change. The first sign always has two numbers right before it, because everything in front of it is a number. Each round makes the row two entries shorter, so it ends with one.',
      use: 'On paper. In a program only for short rows.',
      views: { row: { type: 'row', label: 'row' } },
      *steps({ row }) {
        const rest = [...row]
        yield { at: 'begin', say: rest.length > 1 ? `${rest.length} entries. Look for the first sign.` : 'There is only one number and no sign.', row: { cells: rest } }
        while (rest.length > 1) {
          const i = rest.findIndex((x) => SIGNS.includes(x)), [a, b] = [Number(rest[i - 2]), Number(rest[i - 1])], sign = rest[i], result = work(sign, a, b)
          yield { at: 'find', say: `The first sign is ${sign} at place ${i}. Everything before it is a number, so it joins ${a} and ${b}.`, vars: { i }, row: { cells: rest, at: { i }, tone: { now: [i], pair: [i - 2, i - 1] } } }
          rest.splice(i - 2, 3, String(result))
          yield { at: 'replace', say: `${a} ${sign} ${b} = ${result}${sign === '/' && a % b ? ', without the part behind the point' : ''}. Write ${result} in place of the three.`, vars: { i, result }, row: { cells: rest, tone: { good: [i - 2] } } }
        }
        yield { at: 'end', say: `Only ${rest[0]} is left. That is the result.`, row: { cells: rest, tone: { good: [0] } } }
        return Number(rest[0])
      },
      code: {
        python: `
def work_out(row):
    rest = list(row)                             #@ begin
    while len(rest) > 1:
        i = 0                                    #@ find
        while rest[i] not in ("+", "-", "*", "/"):   #@ find
            i += 1                               #@ find
        result = join(rest[i], int(rest[i - 2]), int(rest[i - 1]))   #@ replace
        rest[i - 2:i + 1] = [str(result)]        #@ replace
    return int(rest[0])                          #@ end

def join(sign, a, b):
    if sign == "+":
        return a + b
    if sign == "-":
        return a - b
    if sign == "*":
        return a * b
    size = abs(a) // abs(b)
    return size if (a < 0) == (b < 0) else -size
`,
        js: `
function workOut(row) {
  const rest = [...row];                         //@ begin
  while (rest.length > 1) {
    let i = 0;                                   //@ find
    while (!["+", "-", "*", "/"].includes(rest[i])) i++;   //@ find
    const result = join(rest[i], Number(rest[i - 2]), Number(rest[i - 1]));   //@ replace
    rest.splice(i - 2, 3, String(result));       //@ replace
  }
  return Number(rest[0]);                        //@ end
}

function join(sign, a, b) {
  if (sign === "+") return a + b;
  if (sign === "-") return a - b;
  if (sign === "*") return a * b;
  return Math.trunc(a / b);
}
`,
        java: `
import java.util.*;

class Solution {
  static int workOut(String[] row) {
    List<String> rest = new ArrayList<>(List.of(row));   //@ begin
    while (rest.size() > 1) {
      int i = 0;                                 //@ find
      while (!List.of("+", "-", "*", "/").contains(rest.get(i))) i++;   //@ find
      int a = Integer.parseInt(rest.get(i - 2)), b = Integer.parseInt(rest.get(i - 1));
      rest.set(i, String.valueOf(join(rest.get(i), a, b)));   //@ replace
      rest.subList(i - 2, i).clear();            //@ replace
    }
    return Integer.parseInt(rest.get(0));        //@ end
  }

  static int join(String sign, int a, int b) {
    if (sign.equals("+")) return a + b;
    if (sign.equals("-")) return a - b;
    if (sign.equals("*")) return a * b;
    return a / b;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int join(const string& sign, int a, int b) {
  if (sign == "+") return a + b;
  if (sign == "-") return a - b;
  if (sign == "*") return a * b;
  return a / b;
}

bool isSign(const string& x) {
  return x == "+" || x == "-" || x == "*" || x == "/";
}

int workOut(const vector<string>& row) {
  vector<string> rest = row;                     //@ begin
  while (rest.size() > 1) {
    int i = 0;                                   //@ find
    while (!isSign(rest[i])) i++;                //@ find
    int result = join(rest[i], stoi(rest[i - 2]), stoi(rest[i - 1]));   //@ replace
    rest[i] = to_string(result);                 //@ replace
    rest.erase(rest.begin() + i - 2, rest.begin() + i);   //@ replace
  }
  return stoi(rest[0]);                          //@ end
}
`,
      },
    },
    {
      id: 'stack-of-results',
      name: 'Keep the finished numbers on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each entry is read once. A sign takes two numbers off the stack and puts one back, which is the same small amount of work every time.',
      idea: [
        'Read the row from left to right. A number is finished as it is, so put it on the stack.',
        'A sign joins the two numbers that were finished last. They lie on top. Take both off, work them out and put the result back: it is a finished number now, like any other.',
        'The number on top came later, so it stands behind the sign and the other one before it. For `-` and `/` that makes a difference.',
      ],
      right: 'Each number on the stack stands for a finished piece of the row, in the order of the row. A sign directly follows its second piece, so this one is on top, and the first piece ends where the second begins, so it lies right below. When the row is read, there is one piece left, the whole row.',
      use: 'Always. Some pocket calculators work this way, and so do the machines on which programs in Python and Java run.',
      views: { row: { type: 'row', label: 'row' }, numbers: { type: 'stack', label: 'finished numbers' } },
      *steps({ row }) {
        const numbers = []
        const draw = (at, say, i, look, tone) => ({ at, say, vars: i === null ? {} : { i }, row: { cells: row, at: i === null ? {} : { i }, tone: { gone: row.map((_, k) => k).filter((k) => k < (i ?? 0)), ...look } }, numbers: { cells: numbers, tone } })
        yield draw('begin', 'Nothing is finished yet, the stack is empty.', null, {}, {})
        for (let i = 0; i < row.length; i++) {
          const x = row[i]
          if (!SIGNS.includes(x)) {
            numbers.push(Number(x))
            yield draw('number', `${x} is a number. Put it on the stack, it waits for its sign.`, i, { now: [i] }, { good: [numbers.length - 1] })
            continue
          }
          const [a, b] = numbers.slice(-2), result = work(x, a, b)
          yield draw('take', `${x} joins the two on top. ${b} came last, so it goes behind the sign: ${a} ${x} ${b}.`, i, { now: [i] }, { pair: [numbers.length - 2, numbers.length - 1] })
          numbers.splice(-2, 2, result)
          yield draw('put', `${a} ${x} ${b} = ${result}${x === '/' && a % b ? ', without the part behind the point' : ''}. ${i === row.length - 1 ? 'It goes on the stack, and the row ends here.' : 'It goes back on the stack and waits for a sign of its own.'}`, i, { now: [i] }, { good: [numbers.length - 1] })
        }
        yield draw('end', `The row is read. The one number on the stack, ${numbers[0]}, is the result.`, null, {}, { good: [0] })
        return numbers[0]
      },
      code: {
        python: `
def work_out(row):
    numbers = []                                 #@ begin
    for x in row:
        if x not in ("+", "-", "*", "/"):
            numbers.append(int(x))               #@ number
        else:
            b = numbers.pop()                    #@ take
            a = numbers.pop()                    #@ take
            numbers.append(join(x, a, b))        #@ put
    return numbers[0]                            #@ end

def join(sign, a, b):
    if sign == "+":
        return a + b
    if sign == "-":
        return a - b
    if sign == "*":
        return a * b
    size = abs(a) // abs(b)
    return size if (a < 0) == (b < 0) else -size
`,
        js: `
function workOut(row) {
  const numbers = [];                            //@ begin
  for (const x of row) {
    if (!["+", "-", "*", "/"].includes(x)) {
      numbers.push(Number(x));                   //@ number
    } else {
      const b = numbers.pop();                   //@ take
      const a = numbers.pop();                   //@ take
      numbers.push(join(x, a, b));               //@ put
    }
  }
  return numbers[0];                             //@ end
}

function join(sign, a, b) {
  if (sign === "+") return a + b;
  if (sign === "-") return a - b;
  if (sign === "*") return a * b;
  return Math.trunc(a / b);
}
`,
        java: `
import java.util.*;

class Solution {
  static int workOut(String[] row) {
    Deque<Integer> numbers = new ArrayDeque<>(); //@ begin
    for (String x : row) {
      if (!List.of("+", "-", "*", "/").contains(x)) {
        numbers.push(Integer.parseInt(x));       //@ number
      } else {
        int b = numbers.pop();                   //@ take
        int a = numbers.pop();                   //@ take
        numbers.push(join(x, a, b));             //@ put
      }
    }
    return numbers.peek();                       //@ end
  }

  static int join(String sign, int a, int b) {
    if (sign.equals("+")) return a + b;
    if (sign.equals("-")) return a - b;
    if (sign.equals("*")) return a * b;
    return a / b;
  }
}
`,
        cpp: `
#include <stack>
#include <string>
#include <vector>
using namespace std;

int join(const string& sign, int a, int b) {
  if (sign == "+") return a + b;
  if (sign == "-") return a - b;
  if (sign == "*") return a * b;
  return a / b;
}

int workOut(const vector<string>& row) {
  stack<int> numbers;                            //@ begin
  for (const string& x : row) {
    if (x != "+" && x != "-" && x != "*" && x != "/") {
      numbers.push(stoi(x));                     //@ number
    } else {
      int b = numbers.top();                     //@ take
      numbers.pop();                             //@ take
      int a = numbers.top();                     //@ take
      numbers.pop();                             //@ take
      numbers.push(join(x, a, b));               //@ put
    }
  }
  return numbers.top();                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the two numbers in the wrong order',
      js: `
function workOut(row) {
  const numbers = [];
  for (const x of row) {
    if (!"+-*/".includes(x)) { numbers.push(Number(x)); continue; }
    const a = numbers.pop(), b = numbers.pop();
    numbers.push(x === "+" ? a + b : x === "-" ? a - b : x === "*" ? a * b : Math.trunc(a / b));
  }
  return numbers[0];
}
`,
    },
    {
      name: 'Rounds down when it divides',
      js: `
function workOut(row) {
  const numbers = [];
  for (const x of row) {
    if (!"+-*/".includes(x)) { numbers.push(Number(x)); continue; }
    const b = numbers.pop(), a = numbers.pop();
    numbers.push(x === "+" ? a + b : x === "-" ? a - b : x === "*" ? a * b : Math.floor(a / b));
  }
  return numbers[0];
}
`,
    },
    {
      name: 'Remembers only the last two numbers',
      js: `
function workOut(row) {
  let a = 0, b = 0;
  for (const x of row) {
    if (!"+-*/".includes(x)) { a = b; b = Number(x); continue; }
    b = x === "+" ? a + b : x === "-" ? a - b : x === "*" ? a * b : Math.trunc(a / b);
  }
  return b;
}
`,
    },
    {
      name: 'Takes every entry that begins with a minus for a sign',
      js: `
function workOut(row) {
  const numbers = [];
  for (const x of row) {
    if (!"+-*/".includes(x[0])) { numbers.push(Number(x)); continue; }
    const b = numbers.pop(), a = numbers.pop();
    numbers.push(x[0] === "+" ? a + b : x[0] === "-" ? a - b : x[0] === "*" ? a * b : Math.trunc(a / b));
  }
  return numbers[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping the two numbers', text: 'The first one you take off the stack belongs behind the sign, the second one before it. For + and * nobody notices, for - and / the result is wrong.', wrong: 'Takes the two numbers in the wrong order', shows: { row: ['9', '4', '-'] } },
    { title: 'Rounding down instead of cutting off', text: '`//` in Python and `Math.floor` in JavaScript round -3.5 to -4. Here the part behind the point is left out, which gives -3. In Java and C++ dividing two `int` already does that.', wrong: 'Rounds down when it divides', shows: { row: ['-7', '2', '/'] } },
    { title: 'Working with two variables instead of a stack', text: 'That is enough for a row such as 3 4 + 2 *. As soon as a number has to wait while another part is worked out, there is no room for it.', wrong: 'Remembers only the last two numbers', shows: { row: ['8', '5', '2', '-', '-'] } },
    { title: 'Mixing up a minus sign and a negative number', text: 'The entry “-6” begins like a sign, but it is a number. Compare the whole entry, not its first letter.', wrong: 'Takes every entry that begins with a minus for a sign', shows: { row: ['-6', '4', '*'] } },
  ],
  questions: [
    { q: 'Why does a postfix row need no brackets?', a: 'Brackets say what belongs together. Here that is clear from the order: a sign always joins the two finished parts right before it. So 2 3 4 + * and 2 3 + 4 * are two different things, and no rule such as “times before plus” is needed.' },
    { q: 'How do I turn 7 − 2 · 3 into such a row?', a: 'With a second stack, for the signs. Numbers go straight into the row. A sign first sends all signs on top of the stack into the row that bind at least as tightly, then it waits there itself. At the end the waiting signs follow. This is called the shunting-yard algorithm.' },
    { q: 'What if the row is not complete?', a: 'You notice it in two places. If a sign finds fewer than two numbers on the stack, one is missing. If more than one number is left at the end, a sign is missing.' },
    { q: 'How do I get the usual way of writing back?', a: 'Use the same loop, but put texts on the stack. A sign takes two texts off and puts “(a sign b)” back. At the end the usual form lies on the stack, with more brackets than necessary.' },
    { q: 'How high can the stack become?', a: 'At most as high as there are numbers in the row, and that happens when all numbers come first. If a sign follows after each new number, two places are enough.' },
  ],
  related: ['are-the-brackets-closed-properly'],
}
