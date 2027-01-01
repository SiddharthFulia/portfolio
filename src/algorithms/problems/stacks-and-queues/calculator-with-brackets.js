const RANK = { '+': 1, '-': 1, '*': 2, '/': 2 }
const MOST = 2147483647
const work = (sign, a, b) => (sign === '+' ? a + b : sign === '-' ? a - b : sign === '*' ? a * b : Math.trunc(a / b) || 0)
const NAMES = { '+': 'plus', '-': 'minus', '*': 'multiplication', '/': 'division' }
const partsOf = (text) => text.match(/\d+|\D/g) ?? []

// Every result on the way, or a sentence that says what is wrong with the text.
function results(text) {
  const numbers = [], signs = [], out = []
  let trouble, wants = true
  const join = () => {
    const sign = signs.pop(), b = numbers.pop(), a = numbers.pop()
    if (sign === '/' && !b) { trouble = 'Text: something is divided by 0.'; return }
    const r = work(sign, a, b)
    if (Math.abs(r) > MOST) trouble = 'Text: a result on the way does not fit into 32 bits.'
    numbers.push(r)
    out.push(r)
  }
  for (const p of partsOf(text)) {
    if (/\d/.test(p)) {
      if (!wants) return `Text: a sign is missing before ${p}.`
      if (p.length > 4) return `Text: ${p.slice(0, 8)} is too long, numbers have up to four digits.`
      numbers.push(Number(p))
      wants = false
    } else if (p === '(') {
      if (!wants) return 'Text: a sign is missing before an opening bracket.'
      signs.push(p)
    } else if (wants) return `Text: a number is missing before ${p}. A minus always stands between two numbers here.`
    else if (p === ')') {
      while (!trouble && signs.length && signs.at(-1) !== '(') join()
      if (!signs.length) return 'Text: a closing bracket has no partner.'
      signs.pop()
    } else {
      while (!trouble && RANK[signs.at(-1)] >= RANK[p]) join()
      signs.push(p)
      wants = true
    }
    if (trouble) return trouble
  }
  if (wants) return 'Text: it ends before the last number.'
  while (!trouble && signs.length) {
    if (signs.at(-1) === '(') return 'Text: an opening bracket is never closed.'
    join()
  }
  return trouble ?? out
}

const digits = (r, n) => String(r.int(n === 1 ? 0 : 10 ** (n - 1), 10 ** n - 1))
function piece(r, n) {
  if (n < 3 || (n === 3 && r.chance(0.2))) return digits(r, n)
  if (n > 4 && r.chance(0.35)) return `(${piece(r, n - 2)})`
  const a = r.int(1, n - 2)
  return piece(r, a) + r.pick('+-**//') + piece(r, n - 1 - a)
}
// A text of n letters in which nothing gets larger than `most`
function sound(r, n, most) {
  for (;;) { const text = piece(r, n), all = results(text); if (typeof all !== 'string' && all.every((x) => Math.abs(x) <= most)) return text }
}

// The ways to get it wrong differ in one place only
const slip = ({ rank = '{ "+": 1, "-": 1, "*": 2, "/": 2 }', keeps = '>=', cut = 'Math.trunc', number = '\\d+' }) => `
function calculate(text) {
  const rank = ${rank}, numbers = [], signs = [];
  const join = () => {
    const sign = signs.pop(), b = numbers.pop(), a = numbers.pop();
    numbers.push(sign === "+" ? a + b : sign === "-" ? a - b : sign === "*" ? a * b : ${cut}(a / b));
  };
  for (const p of text.match(/${number}|\\D/g)) {
    if (/\\d/.test(p)) numbers.push(Number(p));
    else if (p === "(") signs.push(p);
    else if (p === ")") {
      while (signs.at(-1) !== "(") join();
      signs.pop();
    } else {
      while (rank[signs.at(-1)] ${keeps} rank[p]) join();
      signs.push(p);
    }
  }
  while (signs.length) join();
  return numbers.at(-1);
}
`

export default {
  rank: 252,
  title: 'Calculator with brackets',
  known: ['shunting-yard algorithm', 'recursive descent parser', 'infix notation'],
  also: ['basic calculator', 'evaluate an arithmetic expression', 'expression parser'],
  level: 'hard',
  tags: ['stack', 'recursion', 'maths'],
  topics: ['stacks'],
  about: 'Work out a text such as 8-3*(9-2)/4 the way you learned it at school: brackets first, then products, then sums.',

  task: [
    'You get a `text` with an arithmetic problem: whole numbers, the signs `+`, `-`, `*` and `/`, and round brackets. Return the result.',
    'What stands in brackets comes first. `*` and `/` come before `+` and `-`. Signs of the same rank are worked out from left to right. Dividing leaves out what is behind the point, so 7 / 2 is 3 and -7 / 2 is -3.',
    'The text is always complete, has no spaces, and nothing is divided by 0. A minus always stands between two parts, never in front of the first one. A result on the way can still be negative.',
  ],
  call: {
    name: 'calculate',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 15, letters: '0-9+*/()\\-', lettersSay: 'only digits, the signs + - * / and round brackets, without spaces' } },
    gives: 'int',
    valid: ({ text }) => { const r = results(text); return typeof r === 'string' ? r : undefined },
  },
  examples: [
    { in: { text: '8-3*(9-2)/4' }, out: 3, why: 'The bracket is 7. Then 3 · 7 = 21, divided by 4 that is 5. At last 8 − 5 = 3.' },
    { in: { text: '(3-10)/4*4' }, out: -4, why: 'The bracket is -7. Divided by 4 that is -1.75, and without the part behind the point -1. Then -1 · 4 = -4.' },
    { in: { text: '12*(30-4*(5+2))' }, out: 24, why: 'The inner bracket is 7, the outer one 30 − 28 = 2, and 12 · 2 = 24.' },
    { in: { text: '20-6-5' }, out: 9, why: 'From left to right: 14, then 9. Beginning at the right would give 19.' },
  ],
  limits: [
    { is: '1 to 50,000 letters', so: 'Up to 24,999 brackets can lie inside each other. Going over the text again for each of them costs hundreds of millions of steps.' },
    { is: 'Each number between 0 and 9,999', so: 'A number can have several digits. Read on until the next sign.', met: ({ text }) => { const all = partsOf(text); return all.includes('0') && all.includes('9999') } },
    { is: 'Every result on the way fits into 32 bits', so: 'So `int` is enough, also for the products.', met: ({ text }) => [results(text)].flat().some((x) => x > 1999999999) },
  ],
  hints: [
    'How do you do it on paper? You look for a part that can be worked out right away and write its result in its place. Which part is that?',
    'Read from left to right. When you see `8-3`, you must not subtract yet. What has to come next so that you may?',
    'A sign may be worked out as soon as the sign behind it has the same rank or a lower one. Until then the number and the sign have to wait, and the last one that waits is the first one to go on.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text', index: false }, now: { type: 'row', label: 'with the part worked out', index: false } },
    *steps({ text }) {
      const cells = partsOf(text)
      const draw = (say, tone = {}, now = [], nowTone = {}, vars = {}) => ({ say, vars, text: { cells, tone }, now: { cells: now, tone: nowTone } })
      yield draw('Four numbers, a few signs and one pair of brackets. What is the result?')
      yield draw('What stands in the brackets comes first: 9 − 2 = 7.', { pair: [4, 8], now: [5, 6, 7] }, ['8', '-', '3', '*', '7', '/', '4'], { good: [4] })
      yield draw('Then products, before sums. 3 · 7 and the division by 4 have the same rank, so the left one goes first: 21.', { pair: [4, 8], now: [2, 3] }, ['8', '-', '21', '/', '4'], { good: [2] })
      yield draw('21 / 4 is 5.25. What is behind the point is left out, so it is 5.', { now: [9, 10] }, ['8', '-', '5'], { good: [2] })
      yield draw('8 − 3 comes first in the text, but it must not be done first. The 3 belongs to the product.', { bad: [0, 1, 2] }, ['5', '*', '7', '/', '4'], { bad: [0] })
      yield draw('Only now comes the subtraction: 8 − 5 = 3. This number is asked for.', { good: cells.map((_, i) => i) }, ['3'], { good: [0] }, { answer: 3 })
    },
  },
  cases: [
    { name: 'A single number', in: { text: '9999' } },
    { name: 'A zero in brackets', in: { text: '((0))+9999' } },
    { name: 'Products on both sides of a sum', in: { text: '2*3+4*5' } },
    { name: 'Two divisions in a row', in: { text: '90/6/4' } },
    { name: 'Minus before a bracket', in: { text: '5-(4-(3-9))' } },
    { name: 'Dividing by a negative bracket', in: { text: '7/(2-4)' } },
    { name: 'A product after a sum in brackets', in: { text: '(2+3)*(4-6)' } },
    { name: 'The rank falls in two steps', in: { text: '1-2*3/4-5' } },
    { name: 'A large result', in: { text: '9999*9999*21' } },
    { name: 'Forty brackets inside each other', in: { text: `${'(1+'.repeat(40)}1${')'.repeat(40)}` } },
    { name: 'A single digit', in: { text: '7' } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 13)) {
    if (n < 14) return { text: sound(r, n, 99999) }
    let text = sound(r, 7, 9999)
    for (let rest; (rest = n - text.length) > 5;) text += r.pick('+-') + sound(r, r.int(1, Math.min(12, rest - 3)), 9999)
    return { text: `${text}+${digits(r, n - text.length - 1)}` }
  },
  worst(n) {
    const deep = (n - 1) >> 2
    return { text: '(1+'.repeat(deep) + 10 ** (n - 4 * deep - 1) + ')'.repeat(deep) }
  },

  approaches: [
    {
      id: 'innermost-bracket-first',
      name: 'Work out the innermost bracket and replace it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Up to n / 2 pairs of brackets. For each one the search for the first closing bracket starts at the front again, and what stands behind it moves up.',
      idea: [
        'Do it as on paper. The first closing bracket and the last opening one before it hold a part without any further brackets. Work this part out and write its result in place of the whole bracket. Go on until there is no bracket left.',
        'A part without brackets is a sum of terms. Go through it from left to right. After a plus or a minus a new term begins, and a minus makes it negative. After a `*` or `/` the last term changes. At the end add up all terms.',
      ],
      right: 'Between the first closing bracket and the nearest opening one before it there can be no other bracket, so its value does not depend on anything outside. Writing the value in its place changes nothing about the rest. In a part without brackets the products are finished before anything is added, because only the last term is touched until the next plus or minus.',
      use: 'For short texts and to explain the rules. With many nested brackets it reads the same letters again and again.',
      views: { parts: { type: 'row', label: 'numbers and signs that are left', index: false }, terms: { type: 'row', label: 'terms of the part being worked out', index: false } },
      *steps({ text }) {
        const parts = partsOf(text).map((p) => (/\d/.test(p) ? Number(p) : p))
        const draw = (at, say, tone = {}, terms = [], termTone = {}, vars = {}) => ({ at, say, vars, parts: { cells: parts, tone }, terms: { cells: terms, tone: termTone } })
        const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i)
        function* flat(from, to) {
          const terms = [parts[from]]
          yield draw('term', `The first term is ${parts[from]}.`, { now: [from] }, terms, { now: [0] })
          for (let i = from + 1; i < to; i += 2) {
            const [sign, b] = [parts[i], parts[i + 1]], a = terms.at(-1), last = terms.length - 1, tone = { now: [i, i + 1] }
            if (sign === '+' || sign === '-') {
              terms.push(sign === '+' ? b : 0 - b)
              yield draw('term', `A ${NAMES[sign]} begins a new term, ${terms.at(-1)}. It is not added yet, because a product may follow.`, tone, terms, { good: [last + 1] })
            } else {
              terms[last] = work(sign, a, b)
              yield draw(sign === '*' ? 'product' : 'divide', `The ${NAMES[sign]} belongs to the term before it: ${a} ${sign === '*' ? '·' : '/'} ${b < 0 ? `(${b})` : b} is ${terms[last]}${sign === '/' && a % b ? ' without the part behind the point' : ''}.`, tone, terms, { good: [last] })
            }
          }
          const sum = terms.reduce((a, b) => a + b, 0)
          if (terms.length > 1) yield draw('add', `The part is read to its end. All terms together are ${sum}.`, { kept: range(from, to) }, terms, { good: terms.map((_, i) => i) })
          return sum
        }
        yield draw('split', `Cut the text into ${parts.length === 1 ? 'its only number' : `${parts.length} numbers and signs`}.`)
        for (let close; (close = parts.indexOf(')')) >= 0;) {
          const open = parts.lastIndexOf('(', close)
          yield draw('find', 'The first closing bracket and the opening one just before it. Nothing nested can be between them.', { pair: [open, close], now: range(open + 1, close) })
          const value = yield* flat(open + 1, close)
          parts.splice(open, close - open + 1, value)
          yield draw('replace', `Write ${value} in place of the whole bracket.`, { good: [open] })
        }
        const result = yield* flat(0, parts.length)
        yield draw('end', `No bracket is left, so ${result} is the result.`, { good: parts.map((_, i) => i) }, [], {}, { answer: result })
        return result
      },
      code: {
        python: `
import re

def calculate(text):
    parts = [int(p) if p.isdigit() else p for p in re.findall(r"\\d+|\\D", text)]   #@ split
    while ")" in parts:                          #@ find
        close = parts.index(")")                 #@ find
        start = close                            #@ find
        while parts[start] != "(":               #@ find
            start -= 1                           #@ find
        parts[start:close + 1] = [flat(parts[start + 1:close])]   #@ replace
    return flat(parts)                           #@ end

def flat(parts):
    terms = [parts[0]]                           #@ term
    for i in range(1, len(parts), 2):
        sign, b = parts[i], parts[i + 1]
        if sign in "+-":                         #@ term
            terms.append(b if sign == "+" else -b)   #@ term
        elif sign == "*":                        #@ product
            terms[-1] *= b                       #@ product
        else:                                    #@ divide
            terms[-1] = divide(terms[-1], b)     #@ divide
    return sum(terms)                            #@ add

def divide(a, b):
    size = abs(a) // abs(b)
    return size if (a < 0) == (b < 0) else -size
`,
        js: `
function calculate(text) {
  const parts = text.match(/\\d+|\\D/g).map((p) => /\\d/.test(p) ? Number(p) : p);   //@ split
  while (parts.includes(")")) {                  //@ find
    const close = parts.indexOf(")");            //@ find
    const start = parts.lastIndexOf("(", close);   //@ find
    const value = flat(parts.slice(start + 1, close));
    parts.splice(start, close - start + 1, value);   //@ replace
  }
  return flat(parts);                            //@ end
}

function flat(parts) {
  const terms = [parts[0]];                      //@ term
  for (let i = 1; i < parts.length; i += 2) {
    const sign = parts[i], b = parts[i + 1], last = terms.length - 1;
    if (sign === "+" || sign === "-") {          //@ term
      terms.push(sign === "+" ? b : -b);         //@ term
    } else if (sign === "*") {                   //@ product
      terms[last] *= b;                          //@ product
    } else {                                     //@ divide
      terms[last] = Math.trunc(terms[last] / b); //@ divide
    }
  }
  return terms.reduce((sum, x) => sum + x, 0);   //@ add
}
`,
        java: `
import java.util.*;

class Solution {
  static int calculate(String text) {
    List<String> parts = new ArrayList<>();      //@ split
    for (String p : text.split("(?<=\\\\D)|(?=\\\\D)")) parts.add(p);   //@ split
    while (parts.contains(")")) {                //@ find
      int close = parts.indexOf(")");            //@ find
      int start = close;                         //@ find
      while (!parts.get(start).equals("(")) start--;   //@ find
      int value = flat(parts.subList(start + 1, close));
      parts.subList(start, close + 1).clear();   //@ replace
      parts.add(start, String.valueOf(value));   //@ replace
    }
    return flat(parts);                          //@ end
  }

  static int flat(List<String> parts) {
    List<Integer> terms = new ArrayList<>();     //@ term
    terms.add(Integer.parseInt(parts.get(0)));   //@ term
    for (int i = 1; i < parts.size(); i += 2) {
      String sign = parts.get(i);
      int b = Integer.parseInt(parts.get(i + 1)), last = terms.size() - 1;
      if (sign.equals("+") || sign.equals("-")) {   //@ term
        terms.add(sign.equals("+") ? b : -b);    //@ term
      } else if (sign.equals("*")) {             //@ product
        terms.set(last, terms.get(last) * b);    //@ product
      } else {                                   //@ divide
        terms.set(last, terms.get(last) / b);    //@ divide
      }
    }
    int sum = 0;                                 //@ add
    for (int x : terms) sum += x;                //@ add
    return sum;                                  //@ add
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

// sign 0 means a number
struct Part { char sign; int value; };

int flat(const vector<Part>& parts, int from, int to) {
  vector<int> terms = {parts[from].value};       //@ term
  for (int i = from + 1; i < to; i += 2) {
    char sign = parts[i].sign;
    int b = parts[i + 1].value;
    if (sign == '+' || sign == '-') {            //@ term
      terms.push_back(sign == '+' ? b : -b);     //@ term
    } else if (sign == '*') {                    //@ product
      terms.back() *= b;                         //@ product
    } else {                                     //@ divide
      terms.back() /= b;                         //@ divide
    }
  }
  int sum = 0;                                   //@ add
  for (int x : terms) sum += x;                  //@ add
  return sum;                                    //@ add
}

int calculate(string text) {
  vector<Part> parts;                            //@ split
  bool inside = false;                           //@ split
  for (char c : text) {                          //@ split
    if (!isdigit(c)) parts.push_back({c, 0});    //@ split
    else if (!inside) parts.push_back({0, c - '0'});   //@ split
    else parts.back().value = parts.back().value * 10 + (c - '0');   //@ split
    inside = isdigit(c);                         //@ split
  }
  for (;;) {
    int close = 0, size = parts.size();          //@ find
    while (close < size && parts[close].sign != ')') close++;   //@ find
    if (close == size) return flat(parts, 0, size);   //@ end
    int start = close;                           //@ find
    while (parts[start].sign != '(') start--;    //@ find
    parts[start] = {0, flat(parts, start + 1, close)};   //@ replace
    parts.erase(parts.begin() + start + 1, parts.begin() + close + 1);   //@ replace
  }
}
`,
      },
    },
    {
      id: 'one-function-per-rank',
      name: 'One function for each rank',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each letter is read once. An open bracket keeps three calls waiting, so the depth of the brackets decides how much memory is needed.',
      idea: [
        'Say the rules as sentences. A sum is a product, then any number of times a plus or minus with another product. A product is a value, then any number of times a `*` or `/` with another value. A value is a number, or a sum in brackets.',
        'Each sentence becomes a function that reads its part of the text, moves on the common place `at` and returns the result. `sum` calls `product`, `product` calls `value`, and `value` calls `sum` again when it meets a bracket. In Python it is called `total`, because Python has a `sum` of its own.',
      ],
      right: 'A product is always finished before the sum goes on, because `sum` waits for `product` to return. So the ranks come out right by themselves. Signs of the same rank are taken in a loop from left to right, and each function stops at the first sign that does not belong to it and leaves it to the one that called.',
      use: 'When the rules will grow: names, powers, a minus in front, functions such as max(a, b). Each new rule is one more line or function. With thousands of nested brackets the calls run out of memory, in Python with a few hundred already. Then take the next way.',
      views: { text: { type: 'row', label: 'text', index: false }, open: { type: 'stack', label: 'calls that wait, with what they have' } },
      *steps({ text }) {
        const parts = partsOf(text), open = []
        let i = 0
        const draw = (at, say, now, tone = 'now', top) => ({ at, say, vars: {}, text: { cells: parts, tone: { gone: parts.map((_, j) => j).filter((j) => j < i), [tone]: now } }, open: { cells: open, tone: top && open.length ? { [top]: [open.length - 1] } : {} } })
        const nice = (sign) => ({ '*': '·' })[sign] ?? sign
        function* value() {
          if (parts[i] !== '(') {
            const x = Number(parts[i])
            yield draw('number', `value reads the number ${x} and returns it.`, [i++])
            return x
          }
          open.push('(')
          yield draw('open', 'value meets a bracket. Inside it a whole sum may stand, so it calls sum and waits.', [i++], 'now', 'good')
          const inside = yield* sum()
          yield draw('close', `The sum stops at the closing bracket. value steps over it and returns ${inside}.`, [i++], 'pair', 'pair')
          open.pop()
          return inside
        }
        function* chain(next, signs, name, below, marks) {
          let result = yield* next()
          while (signs.includes(parts[i])) {
            const sign = parts[i]
            open.push(`${result} ${nice(sign)}`)
            yield draw(marks[0], `${name} sees a ${NAMES[sign]}. It keeps ${result} ${nice(sign)} and asks for the next ${below}.`, [i++], 'now', 'good')
            const b = yield* next(), a = result
            result = work(sign, a, b)
            yield draw(marks[1], `${name} goes on: ${a} ${nice(sign)} ${b < 0 ? `(${b})` : b} is ${result}${sign === '/' && a % b ? ', the rest is left out' : ''}.`, [], 'now', 'pair')
            open.pop()
          }
          return result
        }
        const product = () => chain(value, '*/', 'product', 'value', ['times', 'multiply'])
        const sum = () => chain(product, '+-', 'sum', 'product', ['plus', 'add'])
        yield draw('begin', 'Three functions share the work: sum adds, but asks product for each part, and product asks value. So products are ready before sums.', [])
        const result = yield* sum()
        yield { ...draw('end', `The text is at its end, and no call waits any more. The result is ${result}.`, []), vars: { answer: result } }
        return result
      },
      code: {
        python: `
def calculate(text):
    text += " "                                  #@ begin
    at = 0                                       #@ begin

    def total():
        nonlocal at
        result = product()
        while text[at] in "+-":                  #@ plus
            sign = text[at]                      #@ plus
            at += 1                              #@ plus
            b = product()
            result += b if sign == "+" else -b   #@ add
        return result

    def product():
        nonlocal at
        result = value()
        while text[at] in "*/":                  #@ times
            sign = text[at]                      #@ times
            at += 1                              #@ times
            b = value()
            result = result * b if sign == "*" else divide(result, b)   #@ multiply
        return result

    def value():
        nonlocal at
        if text[at] == "(":                      #@ open
            at += 1                              #@ open
            inside = total()                     #@ open
            at += 1                              #@ close
            return inside                        #@ close
        begin = at
        while text[at].isdigit():                #@ number
            at += 1                              #@ number
        return int(text[begin:at])               #@ number

    return total()                               #@ end

def divide(a, b):
    size = abs(a) // abs(b)
    return size if (a < 0) == (b < 0) else -size
`,
        js: `
function calculate(text) {
  let at = 0;                                    //@ begin

  function sum() {
    let result = product();
    while (text[at] === "+" || text[at] === "-") {   //@ plus
      const sign = text[at++];                   //@ plus
      const b = product();
      result = sign === "+" ? result + b : result - b;   //@ add
    }
    return result;
  }

  function product() {
    let result = value();
    while (text[at] === "*" || text[at] === "/") {   //@ times
      const sign = text[at++];                   //@ times
      const b = value();
      result = sign === "*" ? result * b : Math.trunc(result / b);   //@ multiply
    }
    return result;
  }

  function value() {
    if (text[at] === "(") {                      //@ open
      at++;                                      //@ open
      const inside = sum();                      //@ open
      at++;                                      //@ close
      return inside;                             //@ close
    }
    let number = 0;
    while (text[at] >= "0" && text[at] <= "9") {   //@ number
      number = number * 10 + Number(text[at++]);   //@ number
    }
    return number;                               //@ number
  }

  return sum() + 0;   // + 0 makes 0 out of -0   //@ end
}
`,
        java: `
class Solution {
  static String text;
  static int at;

  static int calculate(String problem) {
    text = problem + " ";                        //@ begin
    at = 0;                                      //@ begin
    return sum();                                //@ end
  }

  static int sum() {
    int result = product();
    while (text.charAt(at) == '+' || text.charAt(at) == '-') {   //@ plus
      char sign = text.charAt(at++);             //@ plus
      int b = product();
      result = sign == '+' ? result + b : result - b;   //@ add
    }
    return result;
  }

  static int product() {
    int result = value();
    while (text.charAt(at) == '*' || text.charAt(at) == '/') {   //@ times
      char sign = text.charAt(at++);             //@ times
      int b = value();
      result = sign == '*' ? result * b : result / b;   //@ multiply
    }
    return result;
  }

  static int value() {
    if (text.charAt(at) == '(') {                //@ open
      at++;                                      //@ open
      int inside = sum();                        //@ open
      at++;                                      //@ close
      return inside;                             //@ close
    }
    int number = 0;
    while (Character.isDigit(text.charAt(at))) {   //@ number
      number = number * 10 + text.charAt(at++) - '0';   //@ number
    }
    return number;                               //@ number
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

struct Reader {
  string text;
  size_t at = 0;                                 //@ begin

  int sum() {
    int result = product();
    while (text[at] == '+' || text[at] == '-') {   //@ plus
      char sign = text[at++];                    //@ plus
      int b = product();
      result = sign == '+' ? result + b : result - b;   //@ add
    }
    return result;
  }

  int product() {
    int result = value();
    while (text[at] == '*' || text[at] == '/') {   //@ times
      char sign = text[at++];                    //@ times
      int b = value();
      result = sign == '*' ? result * b : result / b;   //@ multiply
    }
    return result;
  }

  int value() {
    if (text[at] == '(') {                       //@ open
      at++;                                      //@ open
      int inside = sum();                        //@ open
      at++;                                      //@ close
      return inside;                             //@ close
    }
    int number = 0;
    while (isdigit(text[at])) {                  //@ number
      number = number * 10 + (text[at++] - '0');   //@ number
    }
    return number;                               //@ number
  }
};

int calculate(string text) {
  Reader reader{text};                           //@ begin
  return reader.sum();                           //@ end
}
`,
      },
    },
    {
      id: 'numbers-and-signs-on-stacks',
      name: 'Two stacks, one for numbers, one for signs',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each number and each sign is put on a stack once and taken off once. Nothing is read twice, and deep brackets only make the stacks higher.',
      idea: [
        'Read from left to right. A number goes onto the stack of numbers. A sign has to wait, because its right side is not known yet, so it goes onto the stack of signs.',
        'Before a new sign is put down, look at the sign on top. If it has the same rank or a higher one, both of its numbers are complete. Take it off, take two numbers off, and put the result back. Go on while this is so.',
        'An opening bracket lies on the signs like a floor: nothing below it may be touched. A closing bracket works out everything down to that floor and removes it. At the end, work out what is left.',
      ],
      right: 'A waiting sign has its left side on the stack. Its right side is complete exactly when the next sign does not bind more strongly, or when a bracket closes. Then no later letter can change it, so it may be worked out. Because equal ranks are worked out before the new sign goes down, they are taken from left to right. On the stack the ranks above a bracket always rise, so whatever is left at the end is done from top to bottom in the right order.',
      use: 'For anything that has to stand long texts or deep brackets. The same walk also writes the text as a postfix row, if you put out the signs instead of working them out.',
      views: { text: { type: 'row', label: 'text', index: false }, numbers: { type: 'stack', label: 'numbers' }, signs: { type: 'stack', label: 'signs that wait' } },
      *steps({ text }) {
        const parts = partsOf(text), numbers = [], signs = []
        const nice = (s) => (s === '*' ? '·' : s)
        const draw = (at, say, i, tone = {}, other = {}, vars = {}) => ({ at, say, vars, text: { cells: parts, tone: { gone: parts.map((_, j) => j).filter((j) => j < i), now: i < parts.length ? [i] : [] } }, numbers: { cells: numbers, tone }, signs: { cells: signs.map(nice), tone: other } })
        const top = (s) => [s.length - 1]
        function* join(i, why) {
          const sign = signs.at(-1), [a, b] = numbers.slice(-2), result = work(sign, a, b)
          yield draw(['join', { '+': 'plus', '-': 'minus', '*': 'times', '/': 'divide' }[sign]], `${why} ${a} ${nice(sign)} ${b < 0 ? `(${b})` : b} is ${result}${sign === '/' && a % b ? ', the rest is left out' : ''}.`, i, { pair: [numbers.length - 2, numbers.length - 1] }, { pair: top(signs) })
          signs.pop()
          numbers.splice(-2, 2, result)
        }
        yield draw('begin', 'A sign can only be worked out when its right side is complete. Until then numbers and signs wait on two stacks.', 0)
        for (const [i, p] of parts.entries()) {
          if (/\d/.test(p)) {
            numbers.push(Number(p))
            yield draw('number', NAMES[signs.at(-1)] ? `${p} may be the whole right side of the ${NAMES[signs.at(-1)]}, or only its beginning. It goes onto the numbers.` : `${p} is a number. It goes onto the numbers.`, i, { good: top(numbers) })
          } else if (p === '(') {
            signs.push(p)
            yield draw('open', 'An opening bracket is a floor. What waits below it has to go on waiting until it is closed.', i, {}, { good: top(signs) })
          } else if (p === ')') {
            while (signs.at(-1) !== '(') yield* join(i, 'The bracket closes, so the sign above the floor has both sides.')
            yield draw('close', `The floor is reached. Take it away, the value of the bracket is ${numbers.at(-1)}.`, i, { good: top(numbers) }, { bad: top(signs) })
            signs.pop()
          } else {
            while (RANK[signs.at(-1)] >= RANK[p]) yield* join(i, `The ${NAMES[signs.at(-1)]} on top is done before the ${NAMES[p]}: ${RANK[signs.at(-1)] > RANK[p] ? 'its rank is higher' : 'same rank, but further left'}.`)
            const below = signs.at(-1)
            signs.push(p)
            yield draw('sign', below && below !== '(' ? `The ${NAMES[p]} binds more strongly than the ${NAMES[below]}. So the ${NAMES[below]} keeps waiting, and the ${NAMES[p]} goes on top.` : `The ${NAMES[p]} has to wait, because its right side is not known yet${below ? '. It lies above the floor' : ''}.`, i, {}, { good: top(signs) })
          }
        }
        for (let first = true; signs.length; first = false) yield* join(parts.length, first ? 'The text is read, so nothing can bind more strongly any more.' : 'Take the next sign that waits.')
        yield draw('end', `No sign waits any more, and one number is left: ${numbers[0]}.`, parts.length, { good: [0] }, {}, { answer: numbers[0] })
        return numbers[0]
      },
      code: {
        python: `
import re

RANK = {"(": 0, "+": 1, "-": 1, "*": 2, "/": 2}

def calculate(text):
    numbers, signs = [], []                      #@ begin
    for part in re.findall(r"\\d+|\\D", text):
        if part.isdigit():                       #@ number
            numbers.append(int(part))            #@ number
        elif part == "(":                        #@ open
            signs.append(part)                   #@ open
        elif part == ")":
            while signs[-1] != "(":
                join(numbers, signs)
            signs.pop()                          #@ close
        else:
            while signs and RANK[signs[-1]] >= RANK[part]:
                join(numbers, signs)
            signs.append(part)                   #@ sign
    while signs:
        join(numbers, signs)
    return numbers[0]                            #@ end

def join(numbers, signs):
    sign, b, a = signs.pop(), numbers.pop(), numbers.pop()   #@ join
    if sign == "+":
        numbers.append(a + b)                    #@ plus
    elif sign == "-":
        numbers.append(a - b)                    #@ minus
    elif sign == "*":
        numbers.append(a * b)                    #@ times
    else:
        size = abs(a) // abs(b)                  #@ divide
        numbers.append(size if (a < 0) == (b < 0) else -size)   #@ divide
`,
        js: `
const RANK = { "(": 0, "+": 1, "-": 1, "*": 2, "/": 2 };

function calculate(text) {
  const numbers = [], signs = [];                //@ begin
  for (const part of text.match(/\\d+|\\D/g)) {
    if (/\\d/.test(part)) {                       //@ number
      numbers.push(Number(part));                //@ number
    } else if (part === "(") {                   //@ open
      signs.push(part);                          //@ open
    } else if (part === ")") {
      while (signs.at(-1) !== "(") join(numbers, signs);
      signs.pop();                               //@ close
    } else {
      while (signs.length && RANK[signs.at(-1)] >= RANK[part]) join(numbers, signs);
      signs.push(part);                          //@ sign
    }
  }
  while (signs.length) join(numbers, signs);
  return numbers[0] + 0;   // + 0 makes 0 out of -0   //@ end
}

function join(numbers, signs) {
  const sign = signs.pop(), b = numbers.pop(), a = numbers.pop();   //@ join
  if (sign === "+") numbers.push(a + b);         //@ plus
  else if (sign === "-") numbers.push(a - b);    //@ minus
  else if (sign === "*") numbers.push(a * b);    //@ times
  else numbers.push(Math.trunc(a / b));          //@ divide
}
`,
        java: `
import java.util.*;

class Solution {
  static int rank(char sign) {
    return sign == '(' ? 0 : sign == '+' || sign == '-' ? 1 : 2;
  }

  static int calculate(String text) {
    Deque<Integer> numbers = new ArrayDeque<>();     //@ begin
    Deque<Character> signs = new ArrayDeque<>();     //@ begin
    for (int i = 0; i < text.length(); i++) {
      char c = text.charAt(i);
      if (Character.isDigit(c)) {                //@ number
        int number = c - '0';                    //@ number
        while (i + 1 < text.length() && Character.isDigit(text.charAt(i + 1))) {
          number = number * 10 + text.charAt(++i) - '0';
        }
        numbers.push(number);                    //@ number
      } else if (c == '(') {                     //@ open
        signs.push(c);                           //@ open
      } else if (c == ')') {
        while (signs.peek() != '(') join(numbers, signs);
        signs.pop();                             //@ close
      } else {
        while (!signs.isEmpty() && rank(signs.peek()) >= rank(c)) join(numbers, signs);
        signs.push(c);                           //@ sign
      }
    }
    while (!signs.isEmpty()) join(numbers, signs);
    return numbers.peek();                       //@ end
  }

  static void join(Deque<Integer> numbers, Deque<Character> signs) {
    char sign = signs.pop();                     //@ join
    int b = numbers.pop(), a = numbers.pop();    //@ join
    if (sign == '+') numbers.push(a + b);        //@ plus
    else if (sign == '-') numbers.push(a - b);   //@ minus
    else if (sign == '*') numbers.push(a * b);   //@ times
    else numbers.push(a / b);                    //@ divide
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

int rankOf(char sign) {
  return sign == '(' ? 0 : sign == '+' || sign == '-' ? 1 : 2;
}

void join(vector<int>& numbers, vector<char>& signs) {
  char sign = signs.back();                      //@ join
  signs.pop_back();
  int b = numbers.back();                        //@ join
  numbers.pop_back();
  int& a = numbers.back();                       //@ join
  if (sign == '+') a += b;                       //@ plus
  else if (sign == '-') a -= b;                  //@ minus
  else if (sign == '*') a *= b;                  //@ times
  else a /= b;                                   //@ divide
}

int calculate(string text) {
  vector<int> numbers;                           //@ begin
  vector<char> signs;                            //@ begin
  for (size_t i = 0; i < text.size(); i++) {
    char c = text[i];
    if (isdigit(c)) {                            //@ number
      int number = c - '0';                      //@ number
      while (i + 1 < text.size() && isdigit(text[i + 1])) {
        number = number * 10 + (text[++i] - '0');
      }
      numbers.push_back(number);                 //@ number
    } else if (c == '(') {                       //@ open
      signs.push_back(c);                        //@ open
    } else if (c == ')') {
      while (signs.back() != '(') join(numbers, signs);
      signs.pop_back();                          //@ close
    } else {
      while (!signs.empty() && rankOf(signs.back()) >= rankOf(c)) join(numbers, signs);
      signs.push_back(c);                        //@ sign
    }
  }
  while (!signs.empty()) join(numbers, signs);
  return numbers[0];                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Gives all four signs the same rank', js: slip({ rank: '{ "+": 1, "-": 1, "*": 1, "/": 1 }' }) },
    { name: 'Works out signs of the same rank from right to left', js: slip({ keeps: '>' }) },
    { name: 'Rounds down when a negative number is divided', js: slip({ cut: 'Math.floor' }) },
    { name: 'Takes every digit for a number of its own', js: slip({ number: '\\d' }) },
  ],
  mistakes: [
    { title: 'Working straight from left to right', text: 'A cheap pocket calculator does that and gets 20 for 2 + 3 · 4. A sign may only be worked out when the next one does not bind more strongly.', wrong: 'Gives all four signs the same rank', shows: { text: '2+3*4' } },
    { title: 'Letting equal ranks wait', text: 'With `>` in place of `>=` the minus on the stack waits for the next minus, and the text is worked out from the right. For 9 − 4 − 3 that gives 8 and not 2.', wrong: 'Works out signs of the same rank from right to left', shows: { text: '9-4-3' } },
    { title: 'Rounding down below zero', text: 'Leaving out the part behind the point means going towards 0. `//` in Python and `Math.floor` go down, which differs when exactly one of the two numbers is negative and something is left over.', wrong: 'Rounds down when a negative number is divided', shows: { text: '(1-8)/2' } },
    { title: 'Reading only one digit', text: 'A number goes on until something that is no digit comes. Collect the digits first, then put the number on the stack once.', wrong: 'Takes every digit for a number of its own', shows: { text: '15-4' } },
    { title: 'Swapping the two numbers', text: 'The number on top is the right side of the sign, the one below it the left side. For plus and times this does not matter, for minus and division it does.' },
  ],
  questions: [
    { q: 'How do I allow a minus in front, as in -5+2?', a: 'A minus where a number is expected is a sign with only one side. In the way with functions, `value` handles it: if it meets a minus, it reads the next value and returns it with the other sign. With stacks you can put a 0 onto the numbers first. That is enough at the beginning and right behind an opening bracket, but not in 3*-5.' },
    { q: 'What has this to do with postfix notation?', a: 'The way with two stacks is the shunting-yard algorithm. If you put out each number and each sign at the moment it is worked out, you get the same problem in postfix notation, which needs neither brackets nor ranks.' },
    { q: 'Where would powers fit in?', a: 'They get a rank above `*` and `/`. But 2^3^2 is worked out from the right. So for this sign the test has to be `>` and not `>=`, or its function calls itself for the right side.' },
    { q: 'Why not use eval?', a: 'eval runs any code that stands in the text, not only sums. For a text that comes from somebody else that is dangerous. And its division has other rules in some languages.' },
    { q: 'Which way is used in compilers?', a: 'Mostly functions that call each other, one for each rule, or tables made from the rules by a tool. They do not work out the result at once but build a tree, in which each sign has its two sides as children.' },
    { q: 'Can one stack be enough?', a: 'Yes. Keep the terms of the current sum on it and add them up when the bracket closes. Products change the top term right away, so only the sign before the term has to be remembered.' },
  ],
}
