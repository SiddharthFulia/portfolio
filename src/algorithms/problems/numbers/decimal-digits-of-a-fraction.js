const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const clip = (text) => (text.length > 30 ? `${text.slice(0, 27)}…` : text)
// How many digits repeat, for a bottom without 2 and 5
const period = (b) => { let rest = 10 % b, k = 1; while (rest !== 1 && k < b) { rest = (rest * 10) % b; k++ } return k }
// The largest bottom up to n for which every rest except 0 turns up
const longest = (n) => { for (let b = n; b > 6; b--) if (b % 2 && b % 5 && period(b) === b - 1) return b; return n }

// The whole division on paper: all rests, all digits, and where the rest was seen before (-1 when it ends)
function divide(top, bottom) {
  const rests = [], digits = [], seen = new Map()
  let rest = top % bottom
  while (rest && !seen.has(rest)) { seen.set(rest, rests.length); rests.push(rest); digits.push(Math.floor((rest * 10) / bottom)); rest = (rest * 10) % bottom }
  return { whole: Math.floor(top / bottom), rests: [...rests, rest], digits, start: rest ? seen.get(rest) : -1 }
}
const written = ({ whole, digits, start }) => (digits.length ? `${whole}.${start < 0 ? digits.join('') : `${digits.slice(0, start).join('')}(${digits.slice(start).join('')})`}` : String(whole))
// The paper: each rest with the digit it gives below it, the last seven places
function paper(d, k, tone = {}) {
  const show = range(Math.max(0, k - 6), k + 1)
  return { rows: [show.map((i) => d.rests[i]), show.map((i) => (i < k ? d.digits[i] : ''))], top: show.map((i) => i + 1), left: ['rest', 'digit'], tone: Object.fromEntries(Object.entries(tone).map(([t, all]) => [t, all.filter(([, i]) => show.includes(i)).map(([r, i]) => [r, show.indexOf(i)])])) }
}
const both = (from, to) => range(from, to).flatMap((i) => [[0, i], [1, i]])
// One seat for each rest from 0 to bottom - 1
const SEATS = 30
const seats = (bottom, tone) => ({ rows: range(0, Math.ceil(bottom / 10)).map((r) => range(10 * r, Math.min(bottom, 10 * r + 10))), tone: Object.fromEntries(Object.entries(tone).map(([t, all]) => [t, all.map((x) => [Math.floor(x / 10), x % 10])])) })
// Which places are drawn when there are very many of them
const stopsOf = (n) => (n <= 40 ? range(0, n) : [...range(0, 8), n - 1])

export default {
  rank: 657,
  title: 'All decimal digits of a fraction',
  known: ['repeating decimals', 'long division'],
  also: ['fraction to recurring decimal', 'fraction to decimal', 'period of a fraction', 'recurring digits in brackets'],
  level: 'medium',
  tags: ['maths', 'remainders', 'hash map', 'cycle finding'],
  topics: ['hash-tables'],
  about: 'Write a fraction with all digits after the point, and put the part that repeats for ever into brackets.',

  task: [
    'Type 5 / 22 into a calculator and you see 0.2272727272. The display is too short: the 27 goes on for ever. With brackets around the part that repeats, the number can be written down completely, as 0.2(27).',
    'You get the two whole numbers `top` and `bottom`. Return `top / bottom` as a text. If the digits come to an end, write them all, like “0.375”. If they repeat, put the shortest repeating part into brackets as early as possible. A whole number is written without a point.',
  ],
  call: {
    name: 'asDecimal',
    takes: {
      top: { type: 'int', label: 'Number above the line', min: 0, max: 100000, most: 99 },
      bottom: { type: 'int', label: 'Number below the line', min: 1, max: 100000, most: 99 },
    },
    gives: 'string',
  },
  examples: [
    { in: { top: 5, bottom: 22 }, out: '0.2(27)', why: 'The digits are 0.2272727 and so on. The first 2 comes only once, then 27 repeats.' },
    { in: { top: 3, bottom: 8 }, out: '0.375', why: 'After three digits nothing is left over, so this one ends.' },
    { in: { top: 12, bottom: 4 }, out: '3', why: 'A whole number, so there is no point.' },
    { in: { top: 1, bottom: 81 }, out: '0.(012345679)', why: 'The nine digits repeat right from the start. Look closely: the 8 is missing.' },
  ],
  limits: [
    { is: 'top from 0 to 100,000, bottom from 1 to 100,000', so: 'The repeating part can be long: 1 / 99,989 has 99,988 digits in the bracket. An ordinary decimal number keeps only about 16 of them.' },
  ],
  hints: [
    'Divide by hand, as on paper. Which number decides alone about the next digit?',
    'The rest is always smaller than the bottom. How many different rests can there be?',
    'What happens when a rest turns up for the second time? And where did it stand the first time?',
  ],
  asks: {
    views: { digits: { type: 'row', label: '5 / 22, digit by digit' } },
    *steps() {
      const cells = ['0', '.', '2', '2', '7', '2', '7', '2', '7']
      yield { say: 'The digits after the point go on without an end.', digits: { cells } }
      yield { say: 'From here on 27 comes again and again.', digits: { cells, tone: { pair: [3, 4], kept: [5, 6, 7, 8] } } }
      yield { say: 'A bracket right after the point would be wrong: 0.(227) means 0.227227 and so on.', digits: { cells: ['0', '.', '(', '2', '2', '7', ')'], tone: { bad: [3] } } }
      yield { say: 'Return the text “0.2(27)”: the repeating part once, in brackets.', digits: { cells: ['0', '.', '2', '(', '2', '7', ')'], tone: { good: [3, 4, 5, 6] } } }
    },
  },
  cases: [
    { name: 'Zero above the line', in: { top: 0, bottom: 7 } },
    { name: 'Divided by one', in: { top: 41, bottom: 1 } },
    { name: 'Larger than one', in: { top: 22, bottom: 7 } },
    { name: 'The same digit twice at the start', in: { top: 1, bottom: 90 } },
    { name: 'Can be shortened', in: { top: 6, bottom: 12 } },
    { name: 'Two digits in front', in: { top: 1, bottom: 28 } },
    { name: 'Ninety-six digits repeat', in: { top: 1, bottom: 97 } },
    { name: 'Zeros inside the bracket', in: { top: 100000, bottom: 99999 } },
    { name: 'Five digits, then the end', in: { top: 99999, bottom: 100000 } },
    { name: 'More fives than twos', in: { top: 1, bottom: 75 } },
  ],
  large: [2000, 100000],
  random: (r, n) => (n ? { top: r.int(1, n), bottom: r.int(Math.ceil(n * 0.9), n) } : { top: r.int(1, 99), bottom: r.int(2, 60) }),
  worst: (n) => ({ top: 1, bottom: longest(n) }),

  approaches: [
    {
      id: 'look-through-the-rests',
      name: 'Divide on paper and look through all rests',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With n as the bottom there can be almost n digits. For each of them all earlier rests are looked through.',
      idea: [
        'Divide as on paper. 22 goes into 5 zero times, so write 0 and a point. The rest is 5. Append a 0 and ask how often 22 goes into 50: twice, and 6 is left over. Then go on with 60.',
        'Write down every rest. When the new one stands on the paper already, everything from there on comes again. When the rest is 0, the number ends.',
      ],
      right: 'The next digit and the next rest depend on nothing but the rest before. So the same rest leads to the same digits again, and then again. Before the first rest that comes twice, all rests were different. So the repeating part begins exactly where this rest stood for the first time, and it cannot be shorter.',
      use: 'By hand, and as long as the numbers are small.',
      views: { paper: { type: 'grid', label: 'each rest, and the digit it gives' } },
      *steps({ top, bottom }) {
        const d = divide(top, bottom), n = d.digits.length, out = written(d)
        yield { at: 'begin', say: `${top} / ${bottom} is ${d.whole}, and ${d.rests[0] || 'nothing'} is left over. ${n ? `Write ${d.whole} and a point.` : 'So there is nothing after the point.'}`, vars: { rest: d.rests[0], written: n ? `${d.whole}.` : out }, paper: paper(d, 0, { now: [[0, 0]] }) }
        for (const i of stopsOf(n)) {
          const rest = d.rests[i], next = d.rests[i + 1], far = i > 0 && !stopsOf(n).includes(i - 1)
          yield { at: ['look', 'digit'], say: far ? `Go on like this until digit ${i + 1}: ${rest}0 / ${bottom} gives ${d.digits[i]}, and ${next} is left.` : `${rest} is ${i ? 'not among the rests so far' : 'the first rest'}. Append a 0: ${rest * 10} / ${bottom} is ${d.digits[i]}, and ${next || 'nothing'} is left.`, vars: { rest: next, written: clip(`${d.whole}.${d.digits.slice(0, i + 1).join('')}`) }, paper: paper(d, i + 1, { now: [[0, i + 1]], pair: [[0, i], [1, i]] }) }
        }
        if (d.start >= 0) yield { at: 'back', say: `The rest ${d.rests[n]} stands on the paper already, at place ${d.start + 1}. From there on the same digits come again.`, vars: { rest: d.rests[n], written: clip(out) }, paper: paper(d, n, { now: [[0, n]], good: both(d.start, n) }) }
        else if (n) yield { at: 'ends', say: 'Nothing is left over, so the digits end here.', vars: { rest: 0, written: clip(out) }, paper: paper(d, n, { now: [[0, n]] }) }
        yield { at: n ? (d.start >= 0 ? 'write' : 'ends') : 'begin', say: `${top} / ${bottom} is “${clip(out)}”.`, vars: { rest: d.rests[n], written: clip(out) }, paper: paper(d, n, { good: both(Math.max(0, d.start), n) }) }
        return out
      },
      code: {
        python: `
def as_decimal(top, bottom):
    whole, rest = divmod(top, bottom)        #@ begin
    if rest == 0:
        return str(whole)
    text, rests, digits = str(whole) + ".", [], ""
    while rest > 0 and rest not in rests:    #@ look
        rests.append(rest)
        digits += str(rest * 10 // bottom)   #@ digit
        rest = rest * 10 % bottom            #@ digit
    if rest == 0:
        return text + digits                 #@ ends
    start = rests.index(rest)                #@ back
    return text + digits[:start] + "(" + digits[start:] + ")"   #@ write
`,
        js: `
function asDecimal(top, bottom) {
  let rest = top % bottom;                   //@ begin
  const whole = String(Math.floor(top / bottom));   //@ begin
  if (rest === 0) return whole;
  const rests = [];
  let digits = "";
  while (rest > 0 && !rests.includes(rest)) {   //@ look
    rests.push(rest);
    digits += Math.floor((rest * 10) / bottom);   //@ digit
    rest = (rest * 10) % bottom;             //@ digit
  }
  if (rest === 0) return whole + "." + digits;   //@ ends
  const start = rests.indexOf(rest);         //@ back
  return whole + "." + digits.slice(0, start) + "(" + digits.slice(start) + ")";   //@ write
}
`,
        java: `
import java.util.*;

class Solution {
  static String asDecimal(int top, int bottom) {
    int rest = top % bottom;                 //@ begin
    String whole = String.valueOf(top / bottom);   //@ begin
    if (rest == 0) return whole;
    List<Integer> rests = new ArrayList<>();
    StringBuilder digits = new StringBuilder();
    while (rest > 0 && !rests.contains(rest)) {   //@ look
      rests.add(rest);
      digits.append(rest * 10 / bottom);     //@ digit
      rest = rest * 10 % bottom;             //@ digit
    }
    if (rest == 0) return whole + "." + digits;   //@ ends
    int start = rests.indexOf(rest);         //@ back
    return whole + "." + digits.substring(0, start) + "(" + digits.substring(start) + ")";   //@ write
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string asDecimal(int top, int bottom) {
  int rest = top % bottom;                   //@ begin
  string whole = to_string(top / bottom);    //@ begin
  if (rest == 0) return whole;
  vector<int> rests;
  string digits;
  auto place = rests.end();
  while (rest > 0) {
    place = find(rests.begin(), rests.end(), rest);   //@ look
    if (place != rests.end()) break;
    rests.push_back(rest);
    digits += char('0' + rest * 10 / bottom);   //@ digit
    rest = rest * 10 % bottom;               //@ digit
  }
  if (rest == 0) return whole + "." + digits;   //@ ends
  int start = place - rests.begin();         //@ back
  return whole + "." + digits.substr(0, start) + "(" + digits.substr(start) + ")";   //@ write
}
`,
      },
    },
    {
      id: 'a-seat-for-every-rest',
      name: 'Give every rest a seat of its own',
      time: 'O(n)', space: 'O(n)',
      cost: 'With n as the bottom there are at most n - 1 digits, and one look for each. The seats need n places in memory.',
      idea: [
        'After dividing by 22 the rest is one of the numbers 0 to 21. So put up 22 seats, one for each. A rest that turns up sits down on its seat and notes at which place of the digits it came.',
        'If the seat is taken, this rest was here before, and the note says where the bracket begins. No searching is needed: one look at the seat is enough.',
      ],
      right: [
        'There are only as many seats as the bottom says. Either the rest 0 comes, and the digits end. Or after at most `bottom` rests somebody finds its own seat taken, because there is no free one left. So every fraction ends or repeats, there is no third kind.',
        'The same rest gives the same digits from there on. So the part between the first and the second visit is what repeats.',
      ],
      use: 'This is the usual way. A map from the rest to its place does the same and only stores the rests that occur.',
      views: { paper: { type: 'grid', label: 'each rest, and the digit it gives' }, seats: { type: 'grid', label: 'one seat for every possible rest' } },
      *steps({ top, bottom }) {
        const d = divide(top, bottom), n = d.digits.length, out = written(d), room = (k, tone) => (bottom <= SEATS && { seats: seats(bottom, { kept: d.rests.slice(0, k).filter((x) => !Object.values(tone).flat().includes(x)), ...tone }) })
        yield { at: 'begin', say: `${top} / ${bottom} is ${d.whole}, rest ${d.rests[0]}. ${n ? `There are only ${bottom} possible rests, so put up ${bottom} seats.` : 'Nothing comes after the point.'}`, vars: { rest: d.rests[0], written: n ? `${d.whole}.` : out }, paper: paper(d, 0, { now: [[0, 0]] }), ...room(0, {}) }
        for (const i of stopsOf(n)) {
          const rest = d.rests[i], next = d.rests[i + 1], far = i > 0 && !stopsOf(n).includes(i - 1)
          yield { at: ['sit', 'digit'], say: `${far ? 'So it goes on. ' : ''}Seat ${rest} is free, so ${rest} sits down with the note “place ${i + 1}”. ${rest * 10} / ${bottom} gives the digit ${d.digits[i]}, rest ${next}.`, vars: { rest: next, written: clip(`${d.whole}.${d.digits.slice(0, i + 1).join('')}`) }, paper: paper(d, i + 1, { now: [[0, i]], pair: [[1, i]] }), ...room(i, { now: [rest] }) }
        }
        if (d.start >= 0) yield { at: 'back', say: `Seat ${d.rests[n]} is taken, by the same rest from place ${d.start + 1}. So the bracket begins at place ${d.start + 1} and ends here.`, vars: { rest: d.rests[n], written: clip(out) }, paper: paper(d, n, { now: [[0, n]], good: both(d.start, n) }), ...room(n, { bad: [d.rests[n]] }) }
        else if (n) yield { at: 'ends', say: 'The rest is 0. Nothing is left to divide, so the digits end.', vars: { rest: 0, written: clip(out) }, paper: paper(d, n, { now: [[0, n]] }), ...room(n, { now: [0] }) }
        yield { at: n ? (d.start >= 0 ? 'write' : 'ends') : 'begin', say: `The text is “${clip(out)}”.`, vars: { rest: d.rests[n], written: clip(out) }, paper: paper(d, n, { good: both(Math.max(0, d.start), n) }), ...room(n, {}) }
        return out
      },
      code: {
        python: `
def as_decimal(top, bottom):
    whole, rest = divmod(top, bottom)        #@ begin
    if rest == 0:
        return str(whole)
    seat = [-1] * bottom
    digits = []
    while rest > 0 and seat[rest] < 0:
        seat[rest] = len(digits)             #@ sit
        digits.append(str(rest * 10 // bottom))   #@ digit
        rest = rest * 10 % bottom            #@ digit
    text = "".join(digits)
    if rest == 0:
        return f"{whole}.{text}"             #@ ends
    start = seat[rest]                       #@ back
    return f"{whole}.{text[:start]}({text[start:]})"   #@ write
`,
        js: `
function asDecimal(top, bottom) {
  let rest = top % bottom;                   //@ begin
  const whole = String(Math.floor(top / bottom));   //@ begin
  if (rest === 0) return whole;
  const seat = new Array(bottom).fill(-1);
  const digits = [];
  while (rest > 0 && seat[rest] < 0) {
    seat[rest] = digits.length;              //@ sit
    digits.push(Math.floor((rest * 10) / bottom));   //@ digit
    rest = (rest * 10) % bottom;             //@ digit
  }
  const text = digits.join("");
  if (rest === 0) return whole + "." + text; //@ ends
  const start = seat[rest];                  //@ back
  return whole + "." + text.slice(0, start) + "(" + text.slice(start) + ")";   //@ write
}
`,
        java: `
import java.util.*;

class Solution {
  static String asDecimal(int top, int bottom) {
    int rest = top % bottom;                 //@ begin
    String whole = String.valueOf(top / bottom);   //@ begin
    if (rest == 0) return whole;
    int[] seat = new int[bottom];
    Arrays.fill(seat, -1);
    StringBuilder digits = new StringBuilder();
    while (rest > 0 && seat[rest] < 0) {
      seat[rest] = digits.length();          //@ sit
      digits.append(rest * 10 / bottom);     //@ digit
      rest = rest * 10 % bottom;             //@ digit
    }
    if (rest == 0) return whole + "." + digits;   //@ ends
    int start = seat[rest];                  //@ back
    return whole + "." + digits.substring(0, start) + "(" + digits.substring(start) + ")";   //@ write
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string asDecimal(int top, int bottom) {
  int rest = top % bottom;                   //@ begin
  string whole = to_string(top / bottom);    //@ begin
  if (rest == 0) return whole;
  vector<int> seat(bottom, -1);
  string digits;
  while (rest > 0 && seat[rest] < 0) {
    seat[rest] = digits.size();              //@ sit
    digits += char('0' + rest * 10 / bottom);   //@ digit
    rest = rest * 10 % bottom;               //@ digit
  }
  if (rest == 0) return whole + "." + digits;   //@ ends
  int start = seat[rest];                    //@ back
  return whole + "." + digits.substr(0, start) + "(" + digits.substr(start) + ")";   //@ write
}
`,
      },
    },
    {
      id: 'count-twos-and-fives',
      name: 'Read the start of the bracket from the bottom',
      time: 'O(n)', space: 'O(1)',
      cost: 'With n as the bottom there are at most n - 1 digits. Except for the text itself, only a few numbers are stored.',
      idea: [
        'Shorten the fraction first. Then take all twos and fives out of the bottom and count them. The larger of the two counts says how many digits stand in front of the bracket. For 22 = 2 · 11 that is one digit.',
        'Write these digits. If the bottom consisted only of twos and fives, the rest is 0 now and all is done. Otherwise remember the rest, open the bracket, and divide until the same rest is back. Then close it.',
      ],
      right: [
        'Every digit multiplies the rest by 10, which is 2 · 5. So each digit cancels one 2 and one 5 from the bottom, if there are any. After that only the other factors are left.',
        'With such a bottom two different rests never lead to the same next rest. Otherwise 10 times their difference could be divided by the bottom, and since the bottom shares nothing with 10, the difference itself could. So nobody can enter the round from the side: the rest that began it is the first to come back.',
      ],
      use: 'When memory is short, or when you only want to know where the repeating begins without working out a single digit.',
      views: { parts: { type: 'grid', label: 'what the shortened bottom is made of' }, paper: { type: 'grid', label: 'each rest, and the digit it gives' } },
      *steps({ top, bottom }) {
        const d = divide(top, bottom), n = d.digits.length, out = written(d)
        if (!n) {
          yield { at: 'begin', say: `${top} / ${bottom} is ${d.whole}, and nothing is left over. So nothing comes after the point.`, vars: { rest: 0 }, paper: paper(d, 0, { now: [[0, 0]] }) }
          return out
        }
        const g = gcd(top % bottom, bottom), low = bottom / g, rests = d.rests.map((x) => x / g), e = { ...d, rests }
        let twos = 0, fives = 0, other = low
        while (other % 2 === 0) { other /= 2; twos++ }
        while (other % 5 === 0) { other /= 5; fives++ }
        const ahead = Math.max(twos, fives), parts = (tone = {}) => ({ rows: [[twos, fives, other]], top: ['twos', 'fives', 'others'], tone })
        yield { at: 'begin', say: `${top} / ${bottom} is ${d.whole}, rest ${rests[0] * g}. So ${rests[0] * g} / ${bottom} comes after the point, and ${g > 1 ? `shortened that is ${rests[0]} / ${low}` : 'it cannot be shortened'}.`, vars: { rest: rests[0], text: `${d.whole}.` }, parts: { rows: [['', '', low]], top: ['twos', 'fives', 'others'] }, paper: paper(e, 0, { now: [[0, 0]] }) }
        yield { at: ['take', 'ahead'], say: `Take the twos and fives out of ${low}: there ${twos === 1 ? 'is one 2' : `are ${twos || 'no'} twos`} and ${fives === 1 ? 'one 5' : `${fives || 'no'} fives`}, and ${other} is left. So ${ahead === 1 ? '1 digit stands' : `${ahead || 'no'} digits stand`} in front.`, vars: { rest: rests[0], text: `${d.whole}.` }, parts: parts({ now: [[0, twos >= fives ? 0 : 1]] }), paper: paper(e, 0, { now: [[0, 0]] }) }
        for (const i of stopsOf(n)) {
          const front = i < ahead, next = rests[i + 1], far = i > 0 && !stopsOf(n).includes(i - 1), opens = front && i + 1 === ahead && other > 1, text = front ? `${d.whole}.${d.digits.slice(0, i + 1).join('')}${opens ? '(' : ''}` : `${d.whole}.${d.digits.slice(0, ahead).join('')}(${d.digits.slice(ahead, i + 1).join('')}`
          yield { at: opens ? ['front', 'open'] : front ? 'front' : 'round', say: `${far ? 'So it goes on. ' : ''}${rests[i] * 10} / ${low} gives ${d.digits[i]}, rest ${next}. ${front ? (i + 1 < ahead ? 'This digit stands in front.' : other === 1 ? 'That was the last one.' : `That was the last one in front. Open the bracket and remember the ${next}.`) : next === rests[ahead] ? `The ${next} is back.` : `It is not the ${rests[ahead]} yet.`}`, vars: { rest: next, text: clip(text) }, parts: parts({ [front ? 'now' : 'gone']: [[0, twos >= fives ? 0 : 1]] }), paper: paper(e, i + 1, { now: [[0, i + 1]], pair: [[0, i], [1, i]], kept: both(ahead, i) }) }
        }
        yield { at: 'end', say: other === 1 ? `Only twos and fives were in the bottom, so the digits end: “${clip(out)}”.` : `Close the bracket: “${clip(out)}”.`, vars: { rest: rests[n], text: clip(out) }, parts: parts(), paper: paper(e, n, { good: both(other === 1 ? 0 : ahead, n) }) }
        return out
      },
      code: {
        python: `
from math import gcd

def as_decimal(top, bottom):
    whole, rest = divmod(top, bottom)        #@ begin
    if rest == 0:
        return str(whole)
    shared = gcd(rest, bottom)
    rest, bottom = rest // shared, bottom // shared
    twos = fives = 0
    other = bottom
    while other % 2 == 0:                    #@ take
        other, twos = other // 2, twos + 1   #@ take
    while other % 5 == 0:                    #@ take
        other, fives = other // 5, fives + 1 #@ take
    text = [str(whole), "."]
    for _ in range(max(twos, fives)):        #@ ahead
        text.append(str(rest * 10 // bottom))   #@ front
        rest = rest * 10 % bottom            #@ front
    if other > 1:
        first = rest                         #@ open
        text.append("(")                     #@ open
        while True:
            text.append(str(rest * 10 // bottom))   #@ round
            rest = rest * 10 % bottom        #@ round
            if rest == first:
                break
        text.append(")")
    return "".join(text)                     #@ end
`,
        js: `
function asDecimal(top, bottom) {
  let rest = top % bottom;                   //@ begin
  let text = String(Math.floor(top / bottom));   //@ begin
  if (rest === 0) return text;
  let [a, b] = [bottom, rest];
  while (b > 0) [a, b] = [b, a % b];
  rest /= a;
  bottom /= a;
  let other = bottom, twos = 0, fives = 0;
  while (other % 2 === 0) { other /= 2; twos++; }   //@ take
  while (other % 5 === 0) { other /= 5; fives++; }   //@ take
  text += ".";
  const ahead = Math.max(twos, fives);       //@ ahead
  for (let i = 0; i < ahead; i++) {
    text += Math.floor((rest * 10) / bottom);   //@ front
    rest = (rest * 10) % bottom;             //@ front
  }
  if (other === 1) return text;              //@ end
  const first = rest;                        //@ open
  text += "(";                               //@ open
  do {
    text += Math.floor((rest * 10) / bottom);   //@ round
    rest = (rest * 10) % bottom;             //@ round
  } while (rest !== first);
  return text + ")";                         //@ end
}
`,
        java: `
class Solution {
  static String asDecimal(int top, int bottom) {
    int rest = top % bottom;                 //@ begin
    StringBuilder text = new StringBuilder().append(top / bottom);   //@ begin
    if (rest == 0) return text.toString();
    int a = bottom, b = rest;
    while (b > 0) { int c = a % b; a = b; b = c; }
    rest /= a;
    bottom /= a;
    int other = bottom, twos = 0, fives = 0;
    while (other % 2 == 0) { other /= 2; twos++; }   //@ take
    while (other % 5 == 0) { other /= 5; fives++; }   //@ take
    text.append('.');
    int ahead = Math.max(twos, fives);       //@ ahead
    for (int i = 0; i < ahead; i++) {
      text.append(rest * 10 / bottom);       //@ front
      rest = rest * 10 % bottom;             //@ front
    }
    if (other == 1) return text.toString();  //@ end
    int first = rest;                        //@ open
    text.append('(');                        //@ open
    do {
      text.append(rest * 10 / bottom);       //@ round
      rest = rest * 10 % bottom;             //@ round
    } while (rest != first);
    return text.append(')').toString();      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string asDecimal(int top, int bottom) {
  int rest = top % bottom;                   //@ begin
  string text = to_string(top / bottom);     //@ begin
  if (rest == 0) return text;
  int a = bottom, b = rest;
  while (b > 0) { int c = a % b; a = b; b = c; }
  rest /= a;
  bottom /= a;
  int other = bottom, twos = 0, fives = 0;
  while (other % 2 == 0) { other /= 2; twos++; }   //@ take
  while (other % 5 == 0) { other /= 5; fives++; }   //@ take
  text += '.';
  int ahead = max(twos, fives);              //@ ahead
  for (int i = 0; i < ahead; i++) {
    text += char('0' + rest * 10 / bottom);  //@ front
    rest = rest * 10 % bottom;               //@ front
  }
  if (other == 1) return text;               //@ end
  int first = rest;                          //@ open
  text += '(';                               //@ open
  do {
    text += char('0' + rest * 10 / bottom);  //@ round
    rest = rest * 10 % bottom;               //@ round
  } while (rest != first);
  return text + ')';                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns what the division gives',
      js: `
function asDecimal(top, bottom) {
  return String(top / bottom);
}
`,
    },
    {
      name: 'Closes the bracket when a digit comes twice',
      js: `
function asDecimal(top, bottom) {
  let rest = top % bottom, digits = "";
  const whole = String(Math.floor(top / bottom));
  if (rest === 0) return whole;
  while (rest > 0) {
    const digit = String(Math.floor((rest * 10) / bottom)), start = digits.indexOf(digit);
    if (start >= 0) return whole + "." + digits.slice(0, start) + "(" + digits.slice(start) + ")";
    digits += digit;
    rest = (rest * 10) % bottom;
  }
  return whole + "." + digits;
}
`,
    },
    {
      name: 'Always opens the bracket right after the point',
      js: `
function asDecimal(top, bottom) {
  let rest = top % bottom, digits = "";
  const whole = String(Math.floor(top / bottom)), seen = new Set();
  if (rest === 0) return whole;
  while (rest > 0 && !seen.has(rest)) {
    seen.add(rest);
    digits += Math.floor((rest * 10) / bottom);
    rest = (rest * 10) % bottom;
  }
  return whole + "." + (rest ? "(" + digits + ")" : digits);
}
`,
    },
    {
      name: 'Puts a repeating 0 behind a number that ends',
      js: `
function asDecimal(top, bottom) {
  let rest = top % bottom, digits = "";
  const whole = String(Math.floor(top / bottom)), seen = new Map();
  if (rest === 0) return whole;
  while (!seen.has(rest)) {
    seen.set(rest, digits.length);
    digits += Math.floor((rest * 10) / bottom);
    rest = (rest * 10) % bottom;
  }
  return whole + "." + digits.slice(0, seen.get(rest)) + "(" + digits.slice(seen.get(rest)) + ")";
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the division of the language', text: 'A decimal number in memory has about 16 digits, then it is cut off or rounded. It knows nothing of the rest that goes on. So work with whole numbers only.', wrong: 'Returns what the division gives', shows: { top: 5, bottom: 22 } },
    { title: 'Waiting for a digit instead of a rest', text: 'In 0.2272727 the 2 comes twice at once, but nothing repeats yet. The first 2 came from the rest 5, the second one from the rest 6. Only the same rest leads to the same digits.', wrong: 'Closes the bracket when a digit comes twice', shows: { top: 5, bottom: 22 } },
    { title: 'Putting all digits into the bracket', text: 'The rest that comes back need not be the first one. For 5 / 22 it is the 6 from place 2, and the digit before it stays outside.', wrong: 'Always opens the bracket right after the point', shows: { top: 5, bottom: 22 } },
    { title: 'A bracket with a zero in it', text: 'When the rest is 0, all further digits are 0 as well, and that repeats too. But 0.375(0) is not wanted. Stop as soon as nothing is left over.', wrong: 'Puts a repeating 0 behind a number that ends', shows: { top: 3, bottom: 8 } },
  ],
  questions: [
    { q: 'Which fractions come to an end?', a: 'Those whose shortened bottom has no other factors than 2 and 5, the factors of 10. Up to 100 there are only 15 such bottoms: 1, 2, 4, 5, 8, 10, 16, 20, 25, 32, 40, 50, 64, 80 and 100.' },
    { q: 'Why do 1/7 and 3/7 have the same digits?', a: '1/7 is 0.(142857) and 3/7 is 0.(428571). With the bottom 7 all six rests turn up in one round. A different top only starts at another place of the same round.' },
    { q: 'How long can the repeating part be?', a: 'At most one less than the bottom, since the rest 0 must not occur. 7 reaches that with 6 digits and 97 with 96. But 11 has only two: 1/11 is 0.(09).' },
    { q: 'Is 0.(9) the same as 1?', a: 'Yes. 1/3 is 0.(3), and three times that is 0.(9) and also 1. The division on paper never gives a round of nines, because 1 / 1 leaves no rest.' },
    { q: 'What about negative numbers?', a: 'Note the sign, divide without it, and put the minus in front at the end. Take care with -1 / 2: the whole part is 0, and the minus must not get lost there.' },
  ],
  related: ['find-the-repeated-number', 'write-a-number-in-another-base', 'does-the-digit-square-sum-reach-one', 'greatest-common-divisor'],
}
