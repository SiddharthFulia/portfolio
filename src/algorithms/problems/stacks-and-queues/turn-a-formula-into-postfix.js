const RANK = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }
const NAMES = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'division', '^': 'power' }
const partsOf = (formula) => formula.match(/\d+|\D/g) ?? []
const isNumber = (part) => /\d/.test(part)
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

// A sentence that says what is wrong with a formula
function trouble(formula) {
  let open = 0, wants = true
  for (const p of partsOf(formula)) {
    if (isNumber(p)) {
      if (!wants) return `Between the bracket and the ${p.slice(0, 9)} there has to be a sign.`
      if (p.length > 9) return 'A number has nine digits at most.'
      if (p.length > 1 && p[0] === '0') return 'A number with more than one digit does not begin with 0.'
      wants = false
    } else if (p === '(') {
      if (!wants) return 'Only a sign or another bracket can stand before an opening bracket.'
      open++
    } else if (wants) return `The ${p} has no number on its left.`
    else if (p === ')') { if (!open--) return 'A bracket is closed that was never opened.' } else wants = true
  }
  return wants ? 'The last sign has no number behind it.' : open ? 'Not all brackets are closed.' : undefined
}

const digits = (r, n) => (n === 1 ? r.word(1, '0123456789') : r.word(1, '123456789') + r.word(n - 1, '0123456789'))
// A formula of exactly n letters
function build(r, n) {
  if (n < 3) return digits(r, n)
  if (n > 4 && r.chance(0.35)) return `(${build(r, n - 2)})`
  const left = r.int(1, n - 2)
  return build(r, left) + r.pick('+-*/^^') + build(r, n - 1 - left)
}
// One sign again and again, n letters in all
const chain = (sign, n) => (n % 2 ? '7' : '42') + `${sign}1`.repeat(Math.floor((n - 1) / 2))

export default {
  rank: 10009,
  title: 'Turn a formula into postfix',
  known: ['Shunting yard algorithm', 'Reverse Polish notation'],
  also: ['infix to postfix', 'convert infix expression', 'operator precedence with a stack'],
  level: 'medium',
  sections: ['strings'],
  parts: { 'stacks-and-queues': 'expressions' },
  tags: ['stack'],
  topics: ['stacks'],
  about: 'Write a formula so that every sign stands behind its two numbers and all brackets disappear.',

  task: [
    'Some old pocket calculators have no keys for brackets. You type both numbers first and then the sign: `8 3 -` for 8 − 3. A result that was worked out just before can take the place of a number.',
    'You get a `formula` in the usual writing, without spaces: whole numbers, round brackets and the signs `+ - * / ^`, where `^` means “to the power of”. Return what you have to type, as a list of texts. The numbers keep their order.',
    'Brackets come first, then `^`, then `*` and `/`, then `+` and `-`. Signs of the same strength are done from left to right, but powers from right to left: `2^3^2` means 2^(3^2). A minus always stands between two parts, never in front of a single number.',
  ],
  call: {
    name: 'toPostfix',
    takes: { formula: { type: 'string', label: 'Formula', letters: '0-9+*/^()\\-', lettersSay: 'only digits, round brackets and + - * / ^', least: 1, upTo: 200000, most: 13 } },
    gives: 'string[]',
    valid: ({ formula }) => trouble(formula),
  },
  examples: [
    { in: { formula: '30-2*3^2-5' }, out: ['30', '2', '3', '2', '^', '*', '-', '5', '-'], why: 'The power 3^2 comes first, then 2 times that, then the left minus, because both are equally strong. The last minus takes this result and the 5.' },
    { in: { formula: '8/(5-1)*3' }, out: ['8', '5', '1', '-', '/', '3', '*'], why: 'The bracket is worked out before the division. Division and times are equally strong, so the left one comes first.' },
    { in: { formula: '2^3^2' }, out: ['2', '3', '2', '^', '^'], why: 'Powers go from right to left: 3^2 is 9, and then 2^9.' },
  ],
  limits: [
    { is: 'A formula of 1 to 200,000 letters', so: 'Up to 99,999 signs. Searching all of them for the next one to join takes billions of steps.', met: ({ formula }) => formula.length === 200000 },
    { is: 'Each number has 1 to 9 digits, and only the 0 itself begins with 0', so: 'A number is one entry of the answer, however many digits it has.', met: ({ formula }) => /(^|\D)\d{9}(\D|$)/.test(formula) },
  ],
  hints: [
    'The numbers stay in order, so only the signs are in question. Behind which number may a sign be written at the earliest?',
    'In 30-2*3 the minus cannot be written behind the 2, because the times takes the 2 first. So a sign has to wait. What ends its wait?',
    'The signs that wait get stronger and stronger, and the newest one is the strongest. Compare each new sign with that one. What does an opening bracket change?',
  ],
  asks: {
    views: { formula: { type: 'row', label: 'formula' }, typed: { type: 'items', label: 'what you type' } },
    *steps({ formula }) {
      const parts = partsOf(formula), draw = (say, tone = {}, typed = [], marks = {}) => ({ say, formula: { cells: parts, tone }, typed: { cells: typed, tone: marks } })
      yield draw('Five numbers and four signs. The 30 is one number, not a 3 and a 0.', { now: [0] })
      yield draw('The power is the strongest sign here. Type its two numbers, then the sign.', { pair: [4, 6], now: [5] }, ['3', '2', '^'], { now: [2] })
      yield draw('The times joins the 2 before it and this result, so the 2 comes first.', { pair: [2, 4, 5, 6], now: [3] }, ['2', '3', '2', '^', '*'], { now: [4] })
      yield draw('2 − 5 is never worked out. Both minus signs are equally strong, so the left one comes first.', { bad: [6, 7, 8] }, ['2', '3', '2', '^', '*'])
      yield draw('The left minus joins the 30 and all that.', { pair: [0, 2, 3, 4, 5, 6], now: [1] }, ['30', '2', '3', '2', '^', '*', '-'], { now: [6] })
      yield draw('Then come the 5 and its minus. Asked for is this list, not the result.', { now: [7], pair: [8] }, ['30', '2', '3', '2', '^', '*', '-', '5', '-'], { good: range(0, 9) })
    },
  },
  hidden: [
    { name: 'One digit', in: { formula: '4' }, breaks: 'Code that writes nothing down before the first sign has come. Here none comes.' },
    { name: 'A single number', in: { formula: '305' }, breaks: 'Going through the formula letter by letter. These three digits are one number and one entry.', catches: ['Takes every digit for a number'] },
    { name: 'A plus, then minus twice', in: { formula: '9+4-3-1' }, breaks: 'Ranking minus above plus, or letting a sign of the same strength wait. All three are equally strong, so the left one always comes first.', catches: ['Lets signs of the same strength wait'] },
    { name: 'A power of a power of a power', in: { formula: '2^3^1^4' }, breaks: 'Treating powers like all other signs. This one has to be joined from the right, so all signs come at the end.', catches: ['Joins powers from left to right'] },
    { name: 'Two signs leave at once', in: { formula: '7-2*5+1' }, breaks: 'Comparing a new sign only with the newest one that waits. The plus ends the wait of the times and of the minus.', catches: ['Lets only one waiting sign go'] },
    { name: 'Division, times, division', in: { formula: '8/2*6/3' }, breaks: 'The rule “times before division”, or the other way round. Both are equally strong, so the left one always comes first.', catches: ['Puts times before division'] },
    { name: 'Brackets on both sides', in: { formula: '(4+1)*(9-7)' }, breaks: 'Dropping the brackets and looking only at how strong the signs are. Then 1 times 9 is joined first.', catches: ['Drops the brackets'] },
    { name: 'A power between two brackets', in: { formula: '(2^3)^(7-4)' }, breaks: 'Letting the second bracket push out the power before it. That power has to wait until the bracket is worked out.', catches: ['Drops the brackets'] },
    { name: 'Brackets around nothing but a number', in: { formula: '((6))*(2)' }, breaks: 'Code that expects a sign between two brackets, or that puts a bracket into the answer.' },
    { name: 'Zero and numbers of nine digits', in: { formula: '0-999999999/100000000' }, breaks: 'Cutting the formula into single letters. Here two numbers have nine digits.', catches: ['Takes every digit for a number'] },
    { name: 'Up all the way, then down', in: { formula: '1+2*3^4*5+6' }, breaks: 'Letting only the strongest one go when a weaker sign arrives. The times and the plus before it have to go as well.', catches: ['Lets only one waiting sign go', 'Lets signs of the same strength wait'] },
    {
      name: 'Largest size, minus again and again', size: 200000, make: (r, n) => ({ formula: chain('-', n) }),
      want: ({ formula }) => { const [first, ...rest] = formula.split('-'); return [first, ...rest.flatMap((x) => [x, '-'])] },
      breaks: 'Looking through all signs for the next one to join. That is done 99,999 times here.', catches: ['one-sign-at-a-time', 'Lets signs of the same strength wait'],
    },
    {
      name: 'Largest size, a tower of powers', size: 200000, make: (r, n) => ({ formula: chain('^', n) }),
      want: ({ formula }) => { const all = formula.split('^'); return [...all, ...Array(all.length - 1).fill('^')] },
      breaks: 'A function that calls itself for the right side of a power. That goes 99,999 calls deep.', catches: ['one-sign-at-a-time', 'Joins powers from left to right'],
    },
    {
      name: 'Largest size, brackets in brackets', size: 200000, make: (r, n) => ({ formula: `${'('.repeat(n / 4 - 1)}1234${'-5)'.repeat(n / 4 - 1)}` }),
      want: ({ formula }) => ['1234', ...Array((formula.length - 4) / 4).fill(['5', '-']).flat()],
      breaks: 'A function that calls itself for what stands in a bracket. Here 49,999 brackets are open at the same time.', catches: ['one-sign-at-a-time'],
    },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Every wrong rule at once: all signs follow each other in all orders, with brackets in between.', catches: ['one-sign-at-a-time', 'Drops the brackets', 'Joins powers from left to right'] },
  ],
  random: (r, n = r.int(1, 13)) => ({ formula: build(r, n) }),
  worst: (n) => ({ formula: chain('-', n) }),

  approaches: [
    {
      id: 'one-sign-at-a-time',
      name: 'Join the strongest sign again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With k signs there are k rounds, and each one looks at all signs that are left. For 100,000 signs that makes about 5 billion looks.',
      idea: [
        'On paper you look for the sign that has to be done first, join its two neighbours, and look again. The same works here, only that joining means writing the left part, the right part and the sign behind each other.',
        'To find the first sign at a glance, give each one a number for its strength: 1 for plus and minus, 2 for times and division, 3 for a power. Every open bracket around it adds 3 more. So a plus in a bracket is stronger than a power outside.',
        'Of several equally strong signs take the one on the left, and of several powers the one on the right.',
      ],
      right: 'The sign with the greatest number is one that may be done first: nothing next to it is stronger, and among equals the rule for the order is kept. After joining, its two parts are one part, and the rest is a shorter formula with the same rules. Each sign ends up directly behind its two parts, which is what was asked for.',
      use: 'To do it by hand, or to check a faster solution on short formulas.',
      views: { formula: { type: 'row', label: 'formula' }, strength: { type: 'row', label: 'strength of each sign' }, pieces: { type: 'items', label: 'what is left to join' } },
      *steps({ formula }) {
        const parts = partsOf(formula), pieces = [], signs = [], strength = [], places = []
        let depth = 0
        for (const [i, p] of parts.entries()) {
          if (p === '(') depth++
          else if (p === ')') depth--
          else if (RANK[p]) { signs.push(p); strength.push(3 * depth + RANK[p]); places.push(i) } else pieces.push([p])
        }
        const levels = parts.map((_, i) => (places.includes(i) ? strength[places.indexOf(i)] : null)), left = () => pieces.flatMap((p, i) => (i ? [signs[i - 1], p.join(' ')] : [p.join(' ')]))
        yield { at: signs.length ? 'strength' : [], say: signs.length ? `Write down how strong each sign is${parts.includes('(') ? '. In a bracket it is 3 more, so a bracket always comes first' : ': 1 for plus and minus, 2 for times and division, 3 for a power'}.` : 'There is no sign, so there is nothing to join.', vars: {}, formula: { cells: parts }, strength: { cells: levels }, pieces: { cells: left() } }
        while (signs.length) {
          let top = 0
          for (let i = 1; i < signs.length; i++) if (strength[i] > strength[top] || (strength[i] === strength[top] && signs[i] === '^')) top = i
          const sign = signs[top], level = strength[top], same = strength.filter((x) => x === level).length > 1, place = places[top], a = pieces[top].join(' '), b = pieces[top + 1].join(' ')
          pieces[top].push(...pieces[top + 1], sign)
          pieces.splice(top + 1, 1); signs.splice(top, 1); strength.splice(top, 1); places.splice(top, 1)
          yield { at: ['strongest', 'join'], say: `${same ? `Several signs have strength ${level}, take the one on the ${sign === '^' ? 'right' : 'left'}` : `The ${NAMES[sign]} is strongest with ${level}`}: behind “${a.length > 20 ? '…' + a.slice(-18) : a}” and “${b.length > 20 ? '…' + b.slice(-18) : b}” comes ${sign}.`, vars: {}, formula: { cells: parts, tone: { now: [place], gone: range(0, parts.length).filter((i) => i !== place && levels[i] !== null && !places.includes(i)) } }, strength: { cells: levels, tone: { now: [place], gone: range(0, parts.length).filter((i) => i !== place && levels[i] !== null && !places.includes(i)) } }, pieces: { cells: left(), tone: { good: [2 * top] } } }
        }
        yield { at: 'end', say: `One part is left, with ${pieces[0].length === 1 ? 'one entry' : `${pieces[0].length} entries`}. That is the answer.`, vars: {}, formula: { cells: parts }, strength: { cells: levels }, pieces: { cells: left(), tone: { good: [0] } } }
        return pieces[0]
      },
      code: {
        python: `
import re

def to_postfix(formula):
    rank = {"+": 1, "-": 1, "*": 2, "/": 2, "^": 3}
    pieces, signs, strength, depth = [], [], [], 0
    for part in re.findall(r"\\d+|\\D", formula):
        if part == "(":
            depth += 1
        elif part == ")":
            depth -= 1
        elif part in rank:
            signs.append(part)
            strength.append(3 * depth + rank[part])    #@ strength
        else:
            pieces.append([part])
    while signs:
        top = 0
        for i in range(1, len(signs)):                 #@ strongest
            equal = strength[i] == strength[top]
            if strength[i] > strength[top] or equal and signs[i] == "^":
                top = i
        pieces[top] += pieces[top + 1]                 #@ join
        pieces[top].append(signs[top])                 #@ join
        del pieces[top + 1], signs[top], strength[top]
    return pieces[0]                                   #@ end
`,
        js: `
function toPostfix(formula) {
  const rank = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
  const pieces = [], signs = [], strength = [];
  let depth = 0;
  for (const part of formula.match(/\\d+|\\D/g)) {
    if (part === "(") depth++;
    else if (part === ")") depth--;
    else if (rank[part]) {
      signs.push(part);
      strength.push(3 * depth + rank[part]);           //@ strength
    } else pieces.push([part]);
  }
  while (signs.length) {
    let top = 0;
    for (let i = 1; i < signs.length; i++) {           //@ strongest
      const equal = strength[i] === strength[top];
      if (strength[i] > strength[top] || (equal && signs[i] === "^")) top = i;
    }
    for (const part of pieces[top + 1]) pieces[top].push(part);    //@ join
    pieces[top].push(signs[top]);                      //@ join
    pieces.splice(top + 1, 1);
    signs.splice(top, 1);
    strength.splice(top, 1);
  }
  return pieces[0];                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] toPostfix(String formula) {
    List<List<String>> pieces = new ArrayList<>();
    List<String> signs = new ArrayList<>();
    List<Integer> strength = new ArrayList<>();
    int depth = 0;
    for (String part : cut(formula)) {
      if (part.equals("(")) depth++;
      else if (part.equals(")")) depth--;
      else if (rank(part) > 0) {
        signs.add(part);
        strength.add(3 * depth + rank(part));          //@ strength
      } else pieces.add(new ArrayList<>(List.of(part)));
    }
    while (!signs.isEmpty()) {
      int top = 0;
      for (int i = 1; i < signs.size(); i++) {         //@ strongest
        int more = strength.get(i) - strength.get(top);
        if (more > 0 || (more == 0 && signs.get(i).equals("^"))) top = i;
      }
      pieces.get(top).addAll(pieces.get(top + 1));     //@ join
      pieces.get(top).add(signs.get(top));             //@ join
      pieces.remove(top + 1);
      signs.remove(top);
      strength.remove(top);
    }
    return pieces.get(0).toArray(new String[0]);       //@ end
  }

  static int rank(String part) {
    return part.equals("^") ? 3 : "*/".contains(part) ? 2 : "+-".contains(part) ? 1 : 0;
  }

  static List<String> cut(String formula) {
    List<String> parts = new ArrayList<>();
    for (int i = 0, end; i < formula.length(); i = end) {
      end = i + 1;
      if (Character.isDigit(formula.charAt(i))) {
        while (end < formula.length() && Character.isDigit(formula.charAt(end))) end++;
      }
      parts.add(formula.substring(i, end));
    }
    return parts;
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

vector<string> cut(const string& formula) {
  vector<string> parts;
  for (size_t i = 0, end; i < formula.size(); i = end) {
    end = i + 1;
    if (isdigit(formula[i])) {
      while (end < formula.size() && isdigit(formula[end])) end++;
    }
    parts.push_back(formula.substr(i, end - i));
  }
  return parts;
}

int rankOf(const string& part) {
  if (part == "^") return 3;
  if (part == "*" || part == "/") return 2;
  return part == "+" || part == "-" ? 1 : 0;
}

vector<string> toPostfix(const string& formula) {
  vector<vector<string>> pieces;
  vector<string> signs;
  vector<int> strength;
  int depth = 0;
  for (const string& part : cut(formula)) {
    if (part == "(") depth++;
    else if (part == ")") depth--;
    else if (rankOf(part) > 0) {
      signs.push_back(part);
      strength.push_back(3 * depth + rankOf(part));    //@ strength
    } else pieces.push_back({part});
  }
  while (!signs.empty()) {
    int top = 0;
    for (int i = 1; i < (int)signs.size(); i++) {      //@ strongest
      bool equal = strength[i] == strength[top];
      if (strength[i] > strength[top] || (equal && signs[i] == "^")) top = i;
    }
    for (const string& part : pieces[top + 1]) pieces[top].push_back(part);    //@ join
    pieces[top].push_back(signs[top]);                 //@ join
    pieces.erase(pieces.begin() + top + 1);
    signs.erase(signs.begin() + top);
    strength.erase(strength.begin() + top);
  }
  return pieces[0];                                    //@ end
}
`,
      },
    },
    {
      id: 'waiting-signs',
      name: 'Let the signs wait on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every part of the formula is looked at once. Each sign goes onto the stack once and leaves it once, so that is at most two moves per sign.',
      idea: [
        'Go from left to right. A number can be written down at once. A sign has to wait for its second number, and even when that is there, a stronger sign may follow and take the number first.',
        'So the signs wait on a stack. When a new sign comes, look at the top. If the top is stronger, or equally strong, it has both its parts now: write it down and look at the next one. Then the new sign waits itself. Only a power lets other powers wait, because powers are done from the right.',
        'An opening bracket lies on the stack like a lid: nothing below it is touched until it is closed. Then all signs above it are written down, and the bracket is thrown away. At the end of the formula everything that still waits is written down from the top.',
      ],
      right: 'A sign is complete as soon as nothing can take its second number away any more. Only a stronger sign that comes directly behind this number could do that, or a second power behind a power. So the next sign decides, and that is the moment of the comparison. Above an open bracket the signs on the stack get stronger from bottom to top, apart from powers in a row. So the strongest lies on top, and when the top may stay, all below it may stay too.',
      use: 'Always. Calculators and the readers of many programming languages work like this, and a second stack for the results gives the value at once.',
      views: { formula: { type: 'row', label: 'formula' }, waiting: { type: 'stack', label: 'signs that wait' }, out: { type: 'items', label: 'written down' } },
      *steps({ formula }) {
        const parts = partsOf(formula), waiting = [], out = []
        const draw = (at, say, i, top, last) => ({ at, say, vars: i < parts.length ? { part: parts[i] } : {}, formula: { cells: parts, tone: { now: i < parts.length ? [i] : [], gone: range(0, i) } }, waiting: { cells: waiting, tone: top && waiting.length ? { [top]: [waiting.length - 1] } : {} }, out: { cells: out, tone: last ? { good: [out.length - 1] } : {} } })
        yield { ...draw('begin', 'Numbers can be written down at once. Signs have to wait until it is clear which numbers they get.', 0), formula: { cells: parts }, vars: {} }
        for (const [i, p] of parts.entries()) {
          const top = waiting.at(-1)
          if (isNumber(p)) {
            out.push(p)
            yield draw('number', !i ? `The numbers keep their order, so ${p} is written down.` : top === undefined || top === '(' ? `${p} is written down. ${top ? 'In the bracket nothing waits yet.' : 'Nothing waits.'}` : i + 1 < parts.length && parts[i + 1] !== ')' ? `${p} is written down. Does it belong to the ${NAMES[top]} before it? The next sign will tell.` : `${p} is written down. No sign follows that could take it from the ${NAMES[top]}.`, i, undefined, true)
          } else if (p === '(') {
            waiting.push(p)
            yield draw('open', 'The bracket lies on the stack like a lid. What waits below it stays there until the bracket is closed.', i, 'now')
          } else if (p === ')') {
            while (waiting.at(-1) !== '(') {
              out.push(waiting.pop())
              yield draw('close', `The bracket is closed, so what waited in it is complete: write down the ${NAMES[out.at(-1)]}.`, i, undefined, true)
            }
            waiting.pop()
            yield draw('close', 'The opening bracket is taken off. Brackets are never written down.', i)
          } else {
            const least = p === '^' ? 4 : RANK[p]
            while (waiting.length && RANK[waiting.at(-1)] >= least) {
              const s = waiting.pop()
              out.push(s)
              yield draw('leave', RANK[s] > RANK[p] ? `The ${NAMES[p]} is weaker than the ${NAMES[s]} on top. So the ${NAMES[s]} has both its parts and is written down.` : `The ${NAMES[s]} that waits is as strong as the new ${NAMES[p]}. Left comes first, so it is written down.`, i, undefined, true)
            }
            const on = waiting.at(-1)
            waiting.push(p)
            yield draw('wait', on === undefined ? `No other sign waits. The ${NAMES[p]} goes on the stack and waits for its second part.` : on === '(' ? `The bracket protects what lies below it. The ${NAMES[p]} waits on top.` : on === '^' ? 'A power behind a power is done first, because powers go from the right. So both wait.' : `The ${NAMES[p]} is stronger than the ${NAMES[on]} on top and is done before it. So both wait.`, i, 'now')
          }
        }
        while (waiting.length) {
          out.push(waiting.pop())
          yield draw('rest', `The formula is over, nothing stronger can come. Write down the ${NAMES[out.at(-1)]}.`, parts.length, undefined, true)
        }
        yield { ...draw('end', 'Every sign stands behind its two parts, and no bracket is needed.', parts.length), out: { cells: out, tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
import re

def to_postfix(formula):
    rank = {"(": 0, "+": 1, "-": 1, "*": 2, "/": 2, "^": 3}
    out, waiting = [], []                                  #@ begin
    for part in re.findall(r"\\d+|\\D", formula):
        if part == "(":
            waiting.append(part)                           #@ open
        elif part == ")":
            while waiting[-1] != "(":                      #@ close
                out.append(waiting.pop())                  #@ close
            waiting.pop()                                  #@ close
        elif part in rank:
            least = 4 if part == "^" else rank[part]
            while waiting and rank[waiting[-1]] >= least:  #@ leave
                out.append(waiting.pop())                  #@ leave
            waiting.append(part)                           #@ wait
        else:
            out.append(part)                               #@ number
    while waiting:
        out.append(waiting.pop())                          #@ rest
    return out                                             #@ end
`,
        js: `
function toPostfix(formula) {
  const rank = { "(": 0, "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
  const out = [], waiting = [];                            //@ begin
  for (const part of formula.match(/\\d+|\\D/g)) {
    if (part === "(") {
      waiting.push(part);                                  //@ open
    } else if (part === ")") {
      while (waiting.at(-1) !== "(") {                     //@ close
        out.push(waiting.pop());                           //@ close
      }
      waiting.pop();                                       //@ close
    } else if (part in rank) {
      const least = part === "^" ? 4 : rank[part];
      while (waiting.length && rank[waiting.at(-1)] >= least) {   //@ leave
        out.push(waiting.pop());                           //@ leave
      }
      waiting.push(part);                                  //@ wait
    } else {
      out.push(part);                                      //@ number
    }
  }
  while (waiting.length) out.push(waiting.pop());          //@ rest
  return out;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] toPostfix(String formula) {
    List<String> out = new ArrayList<>();                  //@ begin
    Deque<String> waiting = new ArrayDeque<>();            //@ begin
    for (String part : cut(formula)) {
      if (part.equals("(")) {
        waiting.push(part);                                //@ open
      } else if (part.equals(")")) {
        while (!waiting.peek().equals("(")) {              //@ close
          out.add(waiting.pop());                          //@ close
        }
        waiting.pop();                                     //@ close
      } else if (rank(part) > 0) {
        int least = part.equals("^") ? 4 : rank(part);
        while (!waiting.isEmpty() && rank(waiting.peek()) >= least) {   //@ leave
          out.add(waiting.pop());                          //@ leave
        }
        waiting.push(part);                                //@ wait
      } else {
        out.add(part);                                     //@ number
      }
    }
    while (!waiting.isEmpty()) out.add(waiting.pop());     //@ rest
    return out.toArray(new String[0]);                     //@ end
  }

  static int rank(String part) {
    return part.equals("^") ? 3 : "*/".contains(part) ? 2 : "+-".contains(part) ? 1 : 0;
  }

  static List<String> cut(String formula) {
    List<String> parts = new ArrayList<>();
    for (int i = 0, end; i < formula.length(); i = end) {
      end = i + 1;
      if (Character.isDigit(formula.charAt(i))) {
        while (end < formula.length() && Character.isDigit(formula.charAt(end))) end++;
      }
      parts.add(formula.substring(i, end));
    }
    return parts;
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

vector<string> cut(const string& formula) {
  vector<string> parts;
  for (size_t i = 0, end; i < formula.size(); i = end) {
    end = i + 1;
    if (isdigit(formula[i])) {
      while (end < formula.size() && isdigit(formula[end])) end++;
    }
    parts.push_back(formula.substr(i, end - i));
  }
  return parts;
}

int rankOf(const string& part) {
  if (part == "^") return 3;
  if (part == "*" || part == "/") return 2;
  return part == "+" || part == "-" ? 1 : 0;
}

vector<string> toPostfix(const string& formula) {
  vector<string> out, waiting;                             //@ begin
  for (const string& part : cut(formula)) {
    if (part == "(") {
      waiting.push_back(part);                             //@ open
    } else if (part == ")") {
      while (waiting.back() != "(") {                      //@ close
        out.push_back(waiting.back());                     //@ close
        waiting.pop_back();                                //@ close
      }
      waiting.pop_back();                                  //@ close
    } else if (rankOf(part) > 0) {
      int least = part == "^" ? 4 : rankOf(part);
      while (!waiting.empty() && rankOf(waiting.back()) >= least) {   //@ leave
        out.push_back(waiting.back());                     //@ leave
        waiting.pop_back();                                //@ leave
      }
      waiting.push_back(part);                             //@ wait
    } else {
      out.push_back(part);                                 //@ number
    }
  }
  while (!waiting.empty()) {
    out.push_back(waiting.back());                         //@ rest
    waiting.pop_back();                                    //@ rest
  }
  return out;                                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lets signs of the same strength wait',
      js: `
function toPostfix(formula) {
  const rank = { "(": 0, "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 }, out = [], waiting = [];
  for (const part of formula.match(/\\d+|\\D/g)) {
    if (part === "(") waiting.push(part);
    else if (part === ")") {
      while (waiting.at(-1) !== "(") out.push(waiting.pop());
      waiting.pop();
    } else if (part in rank) {
      while (waiting.length && rank[waiting.at(-1)] > rank[part]) out.push(waiting.pop());
      waiting.push(part);
    } else out.push(part);
  }
  while (waiting.length) out.push(waiting.pop());
  return out;
}
`,
    },
    {
      name: 'Joins powers from left to right',
      js: `
function toPostfix(formula) {
  const rank = { "(": 0, "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 }, out = [], waiting = [];
  for (const part of formula.match(/\\d+|\\D/g)) {
    if (part === "(") waiting.push(part);
    else if (part === ")") {
      while (waiting.at(-1) !== "(") out.push(waiting.pop());
      waiting.pop();
    } else if (part in rank) {
      while (waiting.length && rank[waiting.at(-1)] >= rank[part]) out.push(waiting.pop());
      waiting.push(part);
    } else out.push(part);
  }
  while (waiting.length) out.push(waiting.pop());
  return out;
}
`,
    },
    {
      name: 'Takes every digit for a number',
      js: `
function toPostfix(formula) {
  const rank = { "(": 0, "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 }, out = [], waiting = [];
  for (const part of formula) {
    if (part === "(") waiting.push(part);
    else if (part === ")") {
      while (waiting.at(-1) !== "(") out.push(waiting.pop());
      waiting.pop();
    } else if (part in rank) {
      const least = part === "^" ? 4 : rank[part];
      while (waiting.length && rank[waiting.at(-1)] >= least) out.push(waiting.pop());
      waiting.push(part);
    } else out.push(part);
  }
  while (waiting.length) out.push(waiting.pop());
  return out;
}
`,
    },
    {
      name: 'Lets only one waiting sign go',
      js: `
function toPostfix(formula) {
  const rank = { "(": 0, "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 }, out = [], waiting = [];
  for (const part of formula.match(/\\d+|\\D/g)) {
    if (part === "(") waiting.push(part);
    else if (part === ")") {
      while (waiting.at(-1) !== "(") out.push(waiting.pop());
      waiting.pop();
    } else if (part in rank) {
      const least = part === "^" ? 4 : rank[part];
      if (waiting.length && rank[waiting.at(-1)] >= least) out.push(waiting.pop());
      waiting.push(part);
    } else out.push(part);
  }
  while (waiting.length) out.push(waiting.pop());
  return out;
}
`,
    },
    {
      name: 'Puts times before division',
      js: `
function toPostfix(formula) {
  const rank = { "(": 0, "+": 1, "-": 1, "/": 2, "*": 3, "^": 4 }, out = [], waiting = [];
  for (const part of formula.match(/\\d+|\\D/g)) {
    if (part === "(") waiting.push(part);
    else if (part === ")") {
      while (waiting.at(-1) !== "(") out.push(waiting.pop());
      waiting.pop();
    } else if (part in rank) {
      const least = part === "^" ? 5 : rank[part];
      while (waiting.length && rank[waiting.at(-1)] >= least) out.push(waiting.pop());
      waiting.push(part);
    } else out.push(part);
  }
  while (waiting.length) out.push(waiting.pop());
  return out;
}
`,
    },
    {
      name: 'Drops the brackets',
      js: `
function toPostfix(formula) {
  const rank = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 }, out = [], waiting = [];
  for (const part of formula.match(/\\d+|[^\\d()]/g)) {
    if (part in rank) {
      const least = part === "^" ? 4 : rank[part];
      while (waiting.length && rank[waiting.at(-1)] >= least) out.push(waiting.pop());
      waiting.push(part);
    } else out.push(part);
  }
  while (waiting.length) out.push(waiting.pop());
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing > where >= belongs', text: 'If only stronger signs are let go, 9 − 4 − 3 becomes 9 − (4 − 3). A sign of the same strength on the stack stands further left, so it has to go as well.', wrong: 'Lets signs of the same strength wait', shows: { formula: '9-4-3' } },
    { title: 'The same rule for powers', text: 'With `>=` for all signs 2^3^2 turns into (2^3)^2, which is 64 instead of 512. A new power may not push out a power that waits.', wrong: 'Joins powers from left to right', shows: { formula: '2^3^2' } },
    { title: 'Writing if instead of while', text: 'One weak sign can end several waits. After 1 + 2 · 3 a second plus lets the times go and also the first plus, and that needs two rounds of the loop.', wrong: 'Lets only one waiting sign go', shows: { formula: '1+2*3+4' } },
    { title: 'Ranking times above division', text: 'The names of the school rules sound as if each sign had a rank of its own. Times and division share one rank, and so do plus and minus. Between them only the place counts.', wrong: 'Puts times before division', shows: { formula: '8/2*4' } },
    { title: 'Reading letter by letter', text: 'The formula is a text, and a number in it can have several letters. Cut it into numbers and signs first, otherwise 30 is typed as 3 and then 0.', wrong: 'Takes every digit for a number', shows: { formula: '12+3' } },
  ],
  questions: [
    { q: 'Why does postfix need no brackets?', a: 'Because each sign takes the two parts that were finished last. In `8 5 1 - /` the minus can only mean 5 and 1, and the division gets the 8 and that result. The order of the entries says everything that brackets say in the usual writing.' },
    { q: 'Where does the name shunting yard come from?', a: 'From the railway. Edsger Dijkstra, who described the method around 1960, compared the stack to a side track: the numbers roll straight through, while a sign is moved aside and comes back to the train later.' },
    { q: 'How do I work out the value of the formula?', a: 'Read the new list from left to right with a stack of numbers. A number goes on it, a sign takes two off and puts the result back. Both steps can also be done in one walk, with one stack for the signs and one for the numbers.' },
    { q: 'What about a minus in front of a number?', a: 'A sign at the start of the formula, behind another sign or behind an opening bracket belongs to one number only. Give it a name of its own and its own rank. Many languages put it below the power, so that -2^2 is -4.' },
    { q: 'Can it be done without a stack, with functions that call each other?', a: 'Yes. One function reads sums, it asks another one for products, that one for powers, and the last one for a number or a bracket. The calls are then the stack, so a formula with very many open brackets can go too deep.' },
  ],
  related: ['work-out-a-postfix-row', 'calculator-with-brackets', 'postorder-walk-without-recursion', 'are-the-brackets-closed-properly'],
}
