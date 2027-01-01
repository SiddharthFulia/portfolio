const digit = (c) => c >= '0' && c <= '9'
const brief = (text) => (text.length > 14 ? `${text.slice(0, 6)}…${text.slice(-6)}` : text)
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 100000

// How long the answer is, or a sentence that says what is wrong with the short form.
function lengthOf(text) {
  const open = []
  let size = 0, number = ''
  for (const [i, c] of [...text].entries()) {
    if (digit(c)) { number += c; continue }
    if (c === '[') {
      if (!/^[1-9]/.test(number) || +number < 2 || +number > 1000) return `The bracket at place ${i} needs a number from 2 to 1,000 before it.`
      open.push([size, +number])
      size = 0
      number = ''
      continue
    }
    if (number) return `Behind the number ${number} there has to be an opening bracket.`
    if (c !== ']') { size++; continue }
    if (!open.length) return `The bracket at place ${i} closes nothing.`
    if (!size) return `There is nothing between the brackets that end at place ${i}.`
    const [before, times] = open.pop()
    size = before + size * times
    if (size > MOST) return 'The answer may have at most 100,000 letters.'
  }
  if (number) return `Behind the number ${number} there has to be an opening bracket.`
  return open.length ? 'A bracket is not closed.' : size
}

// A short form of at most n signs whose answer has at most `room` letters: [text, letters]
function make(r, n, room, most) {
  let text = '', size = 0
  while (text.length < n && size < room) {
    const left = n - text.length
    if (left >= 4 && room - size >= 4 && r.chance(0.55)) {
      const times = r.int(2, Math.min(most, (room - size) >> 1)), digits = String(times).length
      const [inside, letters] = make(r, r.int(1, Math.min(60, Math.max(1, left - 2 - digits))), Math.floor((room - size) / times), most)
      const piece = `${times}[${inside}]`
      if (piece.length <= left) { text += piece; size += times * letters; continue }
    }
    text += r.pick('abcdwxyz')
    size++
  }
  return [text, size]
}

export default {
  rank: 125,
  title: 'Write out nested repeats',
  also: ['decode string', 'decode nested repeats', 'run-length encoding with brackets'],
  level: 'medium',
  sections: ['strings'],
  tags: ['stack', 'recursion'],
  topics: ['stacks'],
  about: 'In 2[ab3[c]] a number says how often its brackets are repeated, and brackets may stand inside brackets. Write it all out.',

  task: [
    'A drummer writes down a rhythm in a short form. Small letters are strokes on different drums, and `3[ab]` means that everything in the brackets comes three times: ababab. Brackets may contain other brackets with their own number.',
    'You get the short form as `text`. Return the rhythm written out in full, with letters only. The short form is always correct: each number stands directly before an opening bracket, each bracket has a number and is closed, and none is empty.',
  ],
  call: {
    name: 'writeOut',
    takes: { text: { type: 'string', label: 'Short form', least: 0, upTo: 100000, most: 16, letters: 'a-z0-9\\[\\]', lettersSay: 'only small letters, digits and the brackets [ ]' } },
    gives: 'string',
    valid: ({ text }) => { const n = lengthOf(text); return typeof n === 'string' ? n : undefined },
  },
  examples: [
    { in: { text: 'a2[b3[c]]d' }, out: 'abcccbcccd', why: 'The inner brackets give ccc. So the outer ones hold bccc, and that comes twice. The a and the d stand outside and come once.' },
    { in: { text: '10[z]' }, out: 'zzzzzzzzzz', why: 'The number is ten, not a one and a zero.' },
    { in: { text: '2[ab]3[c]' }, out: 'ababccc', why: 'Two pairs of brackets side by side. Each has its own number.' },
  ],
  limits: [
    { is: 'A short form of 0 to 100,000 signs', so: 'Up to about 30,000 pairs of brackets. Building the whole text anew for each of them is slow.' },
    { is: 'An answer of at most 100,000 letters', so: 'The answer can be much longer than the short form. Below, L is the length of the longer one of the two.', met: ({ text }) => lengthOf(text) === MOST },
    { is: 'Each number between 2 and 1,000', so: 'Every pair of brackets at least doubles its inside, so never more than 16 stand inside each other.', met: ({ text }) => /(^|\D)2\[/.test(text) || /(^|\D)1000\[/.test(text) },
  ],
  hints: [
    'Which brackets can you write out at once, without knowing anything about the others?',
    'Read from left to right. When an opening bracket comes, something is half finished. What of it do you have to remember?',
    'Two things have to wait until the bracket closes: the letters before it, and the number. What was put aside last is needed first.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'short form' }, full: { type: 'row', label: 'written out', index: false } },
    *steps({ text }) {
      const draw = (say, tone = {}, full = '', good = []) => ({ say, text: { cells: text, tone }, full: { cells: full, tone: { good } } })
      yield draw('A short form with four letters, two numbers and two pairs of brackets.')
      yield draw('The 3 belongs to the brackets right behind it. They hold c, so this part is ccc.', { now: [4], pair: [5, 7], good: [6] }, 'ccc', [0, 1, 2])
      yield draw('The 2 belongs to the outer brackets. They hold b and then ccc, and all of that comes twice.', { now: [1], pair: [2, 8], good: [3, 4, 5, 6, 7] }, 'bcccbccc', range(0, 8))
      yield draw('The a is not repeated. A number has nothing to do with what stands before it.', { bad: [0], now: [1] })
      yield draw('Asked for is the whole rhythm, with a in front and d at the end, and without numbers or brackets.', { good: [0, 9] }, 'abcccbcccd', [0, 9])
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '' } },
    { name: 'Only letters', in: { text: 'drum' } },
    { name: 'Three inside each other', in: { text: '2[a2[b2[c]]]' } },
    { name: 'Letters behind an inner bracket', in: { text: '2[3[a]b]' } },
    { name: 'A bracket right inside a bracket', in: { text: '2[3[x]]' } },
    { name: 'Two brackets inside one', in: { text: 'k2[2[a]m2[b]]' } },
    { name: 'Two digits inside a bracket', in: { text: '2[12[a]b]' } },
    { name: 'Letters between brackets', in: { text: 'x2[y]z2[y]x' } },
    { name: 'An answer of 100,000 letters', in: { text: '10[1000[abcdefghij]]' } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 16)) => ({ text: make(r, n, n > 16 ? MOST : 60, n > 16 ? 1000 : r.pick([3, 12, 15]))[0] }),
  worst: (n) => ({ text: '2[a]'.repeat(n >> 2) + 'a'.repeat(n % 4) }),

  approaches: [
    {
      id: 'from-the-inside',
      name: 'Write out the innermost brackets first',
      time: 'O(L²)', space: 'O(L)',
      cost: 'Each round removes one pair of brackets and builds the whole text anew, up to L letters. There can be nearly L / 3 pairs.',
      idea: [
        'Look for the first closing bracket. The last opening bracket before it is its partner, and between the two there are only letters. So this part can be written out right away.',
        'Put the result in place of the number and the brackets. Then look for the first closing bracket again, until there is none.',
      ],
      right: 'Between the first closing bracket and the opening one nearest to it no other bracket can stand, so the inside is finished. Replacing a part by what it means does not change the meaning of the whole. Each round leaves one pair fewer, so it ends with letters only.',
      use: 'On paper, or for short texts. With a search and replace tool it is only one rule, used again and again.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        let close = text.indexOf(']'), round = 0
        if (close < 0) yield { at: 'find', say: text ? 'There is no bracket in the text.' : 'The text is empty.', text: { cells: brief(text) } }
        while (close >= 0) {
          const open = text.lastIndexOf('[', close), long = text.length > 24, inside = text.slice(open + 1, close)
          let start = open
          while (start > 0 && digit(text[start - 1])) start--
          const times = Number(text.slice(start, open)), full = inside.repeat(times), low = long ? Math.max(0, start - 4) : 0, high = long ? close + 5 : text.length
          round++
          yield { at: ['find', 'number'], say: `The ${round > 1 ? 'next' : 'first'} closing bracket stands at place ${close}. Between it and its partner there are only letters: ${brief(inside)}, ${times} times.`, vars: { round, times }, text: { cells: long && high - low > 24 ? brief(text) : text.slice(low, high), tone: long ? {} : { now: range(start, open), pair: [open, close], good: range(open + 1, close) } } }
          text = text.slice(0, start) + full + text.slice(close + 1)
          yield { at: 'replace', say: `Write ${brief(full)} in place of ${times}[${brief(inside)}].`, vars: { round, times }, text: { cells: text.length > 24 ? brief(text) : text, tone: text.length > 24 ? {} : { good: range(start, start + full.length) } } }
          close = text.indexOf(']')
        }
        yield { at: 'end', say: 'No bracket is left, so everything is written out.', vars: { round }, text: { cells: text.length > 24 ? brief(text) : text } }
        return text
      },
      code: {
        python: `
def write_out(text):
    close = text.find("]")                       #@ find
    while close >= 0:                            #@ find
        opened = text.rfind("[", 0, close)       #@ find
        start = opened                           #@ number
        while start > 0 and text[start - 1].isdigit():   #@ number
            start -= 1                           #@ number
        times = int(text[start:opened])          #@ number
        full = text[opened + 1:close] * times    #@ replace
        text = text[:start] + full + text[close + 1:]   #@ replace
        close = text.find("]")                   #@ find
    return text                                  #@ end
`,
        js: `
function writeOut(text) {
  let close = text.indexOf("]");                 //@ find
  while (close >= 0) {                           //@ find
    const open = text.lastIndexOf("[", close);   //@ find
    let start = open;                            //@ number
    while (start > 0 && text[start - 1] <= "9") start--;   //@ number
    const times = Number(text.slice(start, open));   //@ number
    const full = text.slice(open + 1, close).repeat(times);   //@ replace
    text = text.slice(0, start) + full + text.slice(close + 1);   //@ replace
    close = text.indexOf("]");                   //@ find
  }
  return text;                                   //@ end
}
`,
        java: `
class Solution {
  static String writeOut(String text) {
    int close = text.indexOf("]");               //@ find
    while (close >= 0) {                         //@ find
      int open = text.lastIndexOf("[", close);   //@ find
      int start = open;                          //@ number
      while (start > 0 && Character.isDigit(text.charAt(start - 1))) start--;   //@ number
      int times = Integer.parseInt(text.substring(start, open));   //@ number
      String full = text.substring(open + 1, close).repeat(times);   //@ replace
      text = text.substring(0, start) + full + text.substring(close + 1);   //@ replace
      close = text.indexOf("]");                 //@ find
    }
    return text;                                 //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

string writeOut(string text) {
  size_t close = text.find("]");                 //@ find
  while (close != string::npos) {                //@ find
    size_t open = text.rfind("[", close);        //@ find
    size_t start = open;                         //@ number
    while (start > 0 && isdigit(text[start - 1])) start--;   //@ number
    int times = stoi(text.substr(start, open - start));   //@ number
    string inside = text.substr(open + 1, close - open - 1), full;   //@ replace
    for (int k = 0; k < times; k++) full += inside;   //@ replace
    text = text.substr(0, start) + full + text.substr(close + 1);   //@ replace
    close = text.find("]");                      //@ find
  }
  return text;                                   //@ end
}
`,
      },
    },
    {
      id: 'recursion',
      name: 'Let a function call itself at each bracket',
      time: 'O(L)', space: 'O(L)',
      cost: 'Each sign is read once. What a bracket holds is at least doubled each time it is copied, so all copies together have at most about twice as many letters as the answer.',
      idea: [
        'What stands in a bracket is built like the whole text: letters, and numbers with brackets. So the same function can read both.',
        'It collects letters. At a number it reads the number, steps over the bracket and calls itself for the inside. That call stops at the closing bracket and gives back its part, written out. The caller repeats it and reads on behind the bracket.',
        'All calls share one place in the text, so that nobody reads anything twice.',
      ],
      right: 'A call begins right behind an opening bracket and ends at the first closing one that no call inside has used up. That is its own. So each call gives back exactly the inside of its bracket, and the first call the whole text.',
      use: 'If you like to see the structure of the text in the code. For more rules, such as signs and brackets in a formula, this way grows best.',
      views: { text: { type: 'row', label: 'text' }, calls: { type: 'stack', label: 'what each open call has written so far' } },
      *steps({ text }) {
        const calls = []
        let i = 0
        const draw = (at, say, tone = {}, chips = {}) => ({ at, say, vars: { i, calls: calls.length }, text: { cells: text, at: { i }, tone: { gone: range(0, i), ...tone } }, calls: { cells: calls.map((c) => brief(c) || ' '), tone: chips } })
        const read = function* () {
          calls.push('')
          const me = calls.length - 1
          while (i < text.length && text[i] !== ']') {
            if (!digit(text[i])) {
              calls[me] += text[i]
              yield draw('letter', `${text[i]} is a letter. The call that reads here writes it down.`, { now: [i] }, { good: [me] })
              i++
              continue
            }
            const from = i
            let count = 0
            while (text[i] !== '[') count = count * 10 + Number(text[i++])
            yield draw('number', `${count}[ begins a bracket. A new call reads what is inside, and this one waits with ${calls[me] ? `“${brief(calls[me])}”` : 'nothing written yet'}.`, { now: range(from, i + 1) }, { pair: [me] })
            i++
            const inside = yield* read()
            calls[me] += inside.repeat(count)
            yield draw('repeat', `The waiting call gets “${brief(inside)}”, adds it ${count} times and has “${brief(calls[me])}” now.`, { now: [i] }, { good: [me] })
            i++
          }
          const part = calls[me]
          yield draw('back', i < text.length ? `] ends this call. It gives back “${brief(part)}”.` : `The text ends, and with it the first call. It gives back ${part ? `“${brief(part)}”` : 'an empty text'}.`, i < text.length ? { now: [i] } : {}, { now: [me] })
          calls.pop()
          return part
        }
        yield draw('begin', text ? 'The first call begins at place 0.' : 'The text is empty, so the first call has nothing to read.')
        return yield* read()
      },
      code: {
        python: `
def write_out(text):
    i = 0                                        #@ begin

    def read():
        nonlocal i
        parts = []
        while i < len(text) and text[i] != "]":
            if text[i].isalpha():
                parts.append(text[i])            #@ letter
                i += 1                           #@ letter
                continue
            count = 0                            #@ number
            while text[i] != "[":                #@ number
                count = count * 10 + int(text[i])   #@ number
                i += 1                           #@ number
            i += 1                               #@ number
            inside = read()
            parts.append(inside * count)         #@ repeat
            i += 1                               #@ repeat
        return "".join(parts)                    #@ back

    return read()
`,
        js: `
function writeOut(text) {
  let i = 0;                                     //@ begin

  function read() {
    let part = "";
    while (i < text.length && text[i] !== "]") {
      if (text[i] >= "a") {
        part += text[i++];                       //@ letter
        continue;
      }
      let count = 0;                             //@ number
      while (text[i] !== "[") {                  //@ number
        count = count * 10 + Number(text[i++]);  //@ number
      }
      i++;                                       //@ number
      const inside = read();
      part += inside.repeat(count);              //@ repeat
      i++;                                       //@ repeat
    }
    return part;                                 //@ back
  }

  return read();
}
`,
        java: `
class Solution {
  static String text;
  static int i;

  static String writeOut(String given) {
    text = given;
    i = 0;                                       //@ begin
    return read();
  }

  static String read() {
    StringBuilder part = new StringBuilder();
    while (i < text.length() && text.charAt(i) != ']') {
      if (Character.isLetter(text.charAt(i))) {
        part.append(text.charAt(i++));           //@ letter
        continue;
      }
      int count = 0;                             //@ number
      while (text.charAt(i) != '[') {            //@ number
        count = count * 10 + text.charAt(i++) - '0';   //@ number
      }
      i++;                                       //@ number
      String inside = read();
      part.append(inside.repeat(count));         //@ repeat
      i++;                                       //@ repeat
    }
    return part.toString();                      //@ back
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

string readPart(const string& text, size_t& i) {
  string part;
  while (i < text.size() && text[i] != ']') {
    if (isalpha(text[i])) {
      part += text[i++];                         //@ letter
      continue;
    }
    int count = 0;                               //@ number
    while (text[i] != '[') {                     //@ number
      count = count * 10 + text[i++] - '0';      //@ number
    }
    i++;                                         //@ number
    string inside = readPart(text, i);
    for (int k = 0; k < count; k++) part += inside;   //@ repeat
    i++;                                         //@ repeat
  }
  return part;                                   //@ back
}

string writeOut(const string& text) {
  size_t i = 0;                                  //@ begin
  return readPart(text, i);
}
`,
      },
    },
    {
      id: 'stack-of-open-parts',
      name: 'Put the open parts on a stack',
      time: 'O(L)', space: 'O(L)',
      cost: 'Each sign is read once. A part is copied when its bracket closes and at least doubled by that, so all copies together stay below about twice the length of the answer.',
      idea: [
        'Read from left to right and write letters into the current part. A number is put together digit by digit.',
        'At an opening bracket the current part has to wait. Put it on a stack together with the number, and begin a new, empty part for the inside.',
        'At a closing bracket the inside is finished. Take the waiting part and its number off the stack, write the inside behind it as often as the number says, and go on with that.',
      ],
      right: 'The stack holds one entry for each bracket that is open, the innermost on top, and in it all that was written before this bracket on the same level. A closing bracket always ends the innermost open one, so the entry on top is the one it needs. The current part is therefore at any time the full text of the innermost open bracket up to here.',
      use: 'When you want to do without recursion, or when the text arrives sign by sign. It does the same as the recursion, only that you see the waiting parts.',
      views: { text: { type: 'row', label: 'text' }, waiting: { type: 'stack', label: 'parts that wait, and how often the inside comes' }, part: { type: 'row', label: 'current part', index: false } },
      *steps({ text }) {
        const waiting = []
        let part = '', count = 0
        const cut = (s) => (s.length > 18 ? brief(s) : s)
        const draw = (at, say, i, chips = {}, good = []) => ({ at, say, vars: { count, ...(i !== null && { i }) }, text: { cells: text, at: { i }, tone: i === null ? {} : { gone: range(0, i), now: [i] } }, waiting: { cells: waiting.map(([p, n]) => `${brief(p)}${p ? ' + ' : ''}${n} ×`), tone: chips }, part: { cells: cut(part), tone: part.length > 18 ? {} : { good } } })
        yield draw('begin', text ? 'Nothing is written yet, and nothing waits.' : 'The text is empty, so the answer is empty too.', null)
        for (let i = 0; i < text.length; i++) {
          const c = text[i]
          if (digit(c)) {
            count = count * 10 + Number(c)
            yield draw('digit', count > 9 ? `${c} is another digit of the same number, which is ${count} now.` : `${c} is a digit. The bracket that follows comes ${digit(text[i + 1]) ? 'at least ' : ''}${count === 1 ? 'once' : `${count} times`}.`, i)
          } else if (c === '[') {
            waiting.push([part, count])
            const before = part, times = count
            part = ''
            count = 0
            yield draw('open', `[ opens. ${before ? `“${brief(before)}” has to wait` : 'Nothing was written before it on this level'}, and the ${times} is put aside with it. The inside begins empty.`, i, { good: [waiting.length - 1] })
          } else if (c === ']') {
            const [before, times] = waiting.at(-1), inside = part
            part = before + inside.repeat(times)
            yield draw('close', `] closes. Take the top off: ${before ? `“${brief(before)}”, then ` : ''}${times} times “${brief(inside)}”. That makes “${brief(part)}”.`, i, { pair: [waiting.length - 1] }, range(0, part.length))
            waiting.pop()
          } else {
            part += c
            yield draw('letter', `${c} is a letter. Write it behind the current part.`, i, {}, [part.length - 1])
          }
        }
        if (text) yield draw('end', 'The text is read and nothing waits any more. The current part is the answer.', null, {}, range(0, part.length))
        return part
      },
      code: {
        python: `
def write_out(text):
    waiting = []                                 #@ begin
    part, count = [], 0                          #@ begin
    for c in text:
        if c.isdigit():
            count = count * 10 + int(c)          #@ digit
        elif c == "[":
            waiting.append((part, count))        #@ open
            part, count = [], 0                  #@ open
        elif c == "]":
            before, times = waiting.pop()        #@ close
            before.append("".join(part) * times) #@ close
            part = before                        #@ close
        else:
            part.append(c)                       #@ letter
    return "".join(part)                         #@ end
`,
        js: `
function writeOut(text) {
  const waiting = [];                            //@ begin
  let part = "", count = 0;                      //@ begin
  for (const c of text) {
    if (c >= "0" && c <= "9") {
      count = count * 10 + Number(c);            //@ digit
    } else if (c === "[") {
      waiting.push([part, count]);               //@ open
      part = "";                                 //@ open
      count = 0;                                 //@ open
    } else if (c === "]") {
      const [before, times] = waiting.pop();     //@ close
      part = before + part.repeat(times);        //@ close
    } else {
      part += c;                                 //@ letter
    }
  }
  return part;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String writeOut(String text) {
    Deque<StringBuilder> waiting = new ArrayDeque<>();   //@ begin
    Deque<Integer> counts = new ArrayDeque<>();  //@ begin
    StringBuilder part = new StringBuilder();    //@ begin
    int count = 0;                               //@ begin
    for (char c : text.toCharArray()) {
      if (Character.isDigit(c)) {
        count = count * 10 + c - '0';            //@ digit
      } else if (c == '[') {
        waiting.push(part);                      //@ open
        counts.push(count);                      //@ open
        part = new StringBuilder();              //@ open
        count = 0;                               //@ open
      } else if (c == ']') {
        String inside = part.toString();         //@ close
        part = waiting.pop();                    //@ close
        part.append(inside.repeat(counts.pop()));   //@ close
      } else {
        part.append(c);                          //@ letter
      }
    }
    return part.toString();                      //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <utility>
#include <vector>
using namespace std;

string writeOut(const string& text) {
  vector<pair<string, int>> waiting;             //@ begin
  string part;                                   //@ begin
  int count = 0;                                 //@ begin
  for (char c : text) {
    if (isdigit(c)) {
      count = count * 10 + c - '0';              //@ digit
    } else if (c == '[') {
      waiting.push_back({move(part), count});    //@ open
      part = "";                                 //@ open
      count = 0;                                 //@ open
    } else if (c == ']') {
      auto [before, times] = move(waiting.back());   //@ close
      waiting.pop_back();                        //@ close
      for (int k = 0; k < times; k++) before += part;   //@ close
      part = move(before);                       //@ close
    } else {
      part += c;                                 //@ letter
    }
  }
  return part;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes out only the innermost brackets',
      js: `
function writeOut(text) {
  return text.replace(/(\\d+)\\[([a-z]*)\\]/g, (_, times, inside) => inside.repeat(Number(times)));
}
`,
    },
    {
      name: 'Reads only the last digit of a number',
      js: `
function writeOut(text) {
  const waiting = [];
  let part = "", count = 0;
  for (const c of text) {
    if (c >= "0" && c <= "9") count = Number(c);
    else if (c === "[") { waiting.push([part, count]); part = ""; }
    else if (c === "]") { const [before, times] = waiting.pop(); part = before + part.repeat(times); }
    else part += c;
  }
  return part;
}
`,
    },
    {
      name: 'Repeats what stands before the bracket as well',
      js: `
function writeOut(text) {
  const counts = [];
  let part = "", count = 0;
  for (const c of text) {
    if (c >= "0" && c <= "9") count = count * 10 + Number(c);
    else if (c === "[") { counts.push(count); count = 0; }
    else if (c === "]") part = part.repeat(counts.pop());
    else part += c;
  }
  return part;
}
`,
    },
    {
      name: 'Forgets what was written before the bracket',
      js: `
function writeOut(text) {
  const counts = [];
  let part = "", count = 0;
  for (const c of text) {
    if (c >= "0" && c <= "9") count = count * 10 + Number(c);
    else if (c === "[") { counts.push(count); part = ""; count = 0; }
    else if (c === "]") part = part.repeat(counts.pop());
    else part += c;
  }
  return part;
}
`,
    },
  ],
  mistakes: [
    { title: 'Thinking of one level only', text: 'A single search and replace finds brackets with letters inside. When it is done, the outer brackets are still there. It has to be repeated until none is left.', wrong: 'Writes out only the innermost brackets', shows: { text: '2[a2[b]]' } },
    { title: 'Reading a number as single digits', text: 'In `12[a]` the 1 comes first. With each further digit the number so far has to be multiplied by 10 before the digit is added.', wrong: 'Reads only the last digit of a number', shows: { text: '12[a]' } },
    { title: 'Putting only the number aside', text: 'Then everything written so far is repeated too. In `a2[b]` the a would come twice. The letters before the bracket have to wait as well.', wrong: 'Repeats what stands before the bracket as well', shows: { text: 'a2[b]' } },
    { title: 'Beginning an empty part without saving the old one', text: 'The inside needs an empty part, but what was written before is needed again when the bracket closes.', wrong: 'Forgets what was written before the bracket', shows: { text: 'a2[b]' } },
    { title: 'Not setting the number back to 0', text: 'After an opening bracket the number is used up. If it stays, `2[3[a]]` reads the 3 as 23.' },
  ],
  questions: [
    { q: 'Why does the answer grow so quickly?', a: 'Because numbers inside each other are multiplied. `10[10[10[a]]]` has 13 signs and stands for 1,000 letters. That is why the length of the answer is limited, not only that of the short form.' },
    { q: 'Is the recursion or the stack better?', a: 'They do the same work. In the recursion the computer keeps the waiting parts for you, one for each open call. Your own stack is safer when brackets can be nested thousands deep, because the number of open calls is limited.' },
    { q: 'How do I get only one letter of the answer, without writing it out?', a: 'First work out only the lengths: a bracket with 3 letters inside and the number 5 has 15. Then go backwards from the place you want, and at each bracket take the remainder of the place divided by the length of the inside.' },
    { q: 'How can a text be brought into such a short form?', a: 'That is harder, since many short forms mean the same text. To find the shortest one you compare all ways to split each piece, or to write it as a repeat. This is a task for dynamic programming.' },
  ],
  related: ['are-the-brackets-closed-properly', 'work-out-a-postfix-row'],
}
