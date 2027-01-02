const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const DIGITS = [...'123456']
const CODES = DIGITS.flatMap((a) => DIGITS.flatMap((b) => DIGITS.flatMap((c) => DIGITS.map((d) => a + b + c + d))))
const times = (text, d) => text.split(d).length - 1
const num = (x) => x.toLocaleString('en-US')
// The lamps for a try, and the wheels of the try that make them light up
function lamps(code, attempt) {
  const greens = upTo(4).filter((i) => code[i] === attempt[i]), left = upTo(4).filter((i) => code[i] !== attempt[i]).map((i) => code[i]), yellows = []
  for (const i of upTo(4)) if (!greens.includes(i) && left.includes(attempt[i])) { left.splice(left.indexOf(attempt[i]), 1); yellows.push(i) }
  return { greens, yellows, green: greens.length, yellow: yellows.length }
}
const fits = (code, { tries, green, yellow }) => tries.every((t, i) => { const l = lamps(code, t); return l.green === green[i] && l.yellow === yellow[i] })
const TRIES = { type: 'grid', look: 'table', label: 'the tries and their lamps' }
const CODE = { type: 'row', label: 'the code that is tested', index: false }
const table = ({ tries, green, yellow }, tone = {}) => ({ rows: tries.map((t, i) => [...t, green[i], yellow[i]]), top: ['', '', '', '', 'green', 'yellow'], left: tries.map((_, i) => `try ${i + 1}`), tone })
// A code is laid beside the tries, up to the first one whose lamps would be different
function compare(code, input) {
  const tone = { good: [], pair: [], bad: [] }
  for (const [i, t] of input.tries.entries()) {
    const l = lamps(code, t), same = l.green === input.green[i] && l.yellow === input.yellow[i]
    tone.good.push(...l.greens.map((w) => [i, w])); tone.pair.push(...l.yellows.map((w) => [i, w]))
    if (!same) { tone.bad.push(...(l.green !== input.green[i] ? [[i, 4]] : []), ...(l.yellow !== input.yellow[i] ? [[i, 5]] : [])); return { tone, at: i, ...l } }
  }
  return { tone, at: -1 }
}
const lit = (g, y) => `${g} green and ${y} yellow`

export default {
  rank: 23014,
  title: 'Which secret codes are still possible',
  also: ['mastermind solver step', 'bulls and cows candidates', 'codes consistent with all answers', 'filter possible codes'],
  level: 'easy',
  sections: ['hashing'],
  parts: { games: 'score-and-chance' },
  tags: ['hash map', 'counting', 'simulation'],
  topics: [],
  about: 'A toy safe answers each try with green and yellow lamps. Find all codes that fit every answer so far.',

  task: [
    'A toy safe has four wheels with the digits 1 to 6. For each code that you try, lamps light up. There is one green lamp for each wheel that shows the right digit.',
    'The yellow lamps are for right digits on wrong wheels. Leave out the wheels that are right. Now each digit that is left in your try looks for an equal one that is left in the secret code, and each of those can be found only once. There is one yellow lamp for each pair.',
    'The list `tries` holds the codes you have tried. In `green` and `yellow` you find the number of lamps for each of them. Return all codes that would have lit exactly these lamps every time, from the smallest to the largest. If no code fits, return an empty list. Then a lamp must be broken.',
  ],
  call: {
    name: 'possibleCodes',
    takes: {
      tries: { type: 'string[]', label: 'Codes you have tried', letters: '1-6', lettersSay: 'only digits from 1 to 6', least: 1, upTo: 10, most: 4 },
      green: { type: 'int[]', label: 'Green lamps for each try', min: 0, max: 4, least: 1, upTo: 10, most: 4 },
      yellow: { type: 'int[]', label: 'Yellow lamps for each try', min: 0, max: 4, least: 1, upTo: 10, most: 4 },
    },
    gives: 'string[]',
    valid: ({ tries, green, yellow }) => (tries.some((t) => t.length !== 4) ? 'Every code needs four digits.' : tries.length !== green.length || tries.length !== yellow.length ? 'Each try needs its number of green and of yellow lamps.' : green.some((g, i) => g + yellow[i] > 4) ? 'There are never more than four lamps for a try.' : undefined),
  },
  examples: [
    { in: { tries: ['4551', '2114', '5156'], green: [1, 2, 0], yellow: [2, 0, 3] }, out: ['2515', '6514'], why: 'Take 2515 and the second try, 2114. The 2 and one of the 1s are on the right wheel. The other 1 finds no partner, because 2515 has no second 1. So 2 green lamps and no yellow one.' },
    { in: { tries: ['5543'], green: [2], yellow: [2] }, out: ['3545', '4553', '5345', '5453', '5534'], why: 'All four digits are right, and two of them have changed places. Changing the two 5s would change nothing.' },
    { in: { tries: ['1122', '3344'], green: [0, 0], yellow: [4, 1] }, out: [], why: 'After the first try only 2211 is possible. But this code has neither a 3 nor a 4, so the yellow lamp of the second try cannot be true.' },
  ],
  limits: [
    { is: '1 to 10 tries', so: 'The safe has 6 · 6 · 6 · 6 = 1,296 codes. Comparing each one with each try makes at most 12,960 comparisons.' },
    { is: 'Four wheels with six digits each', so: 'A digit may occur several times, in the secret code as well as in a try.' },
  ],
  hints: [
    'Turn it round: if the secret code were 1111, which lamps would have lit up for your first try?',
    'With a function that works out the lamps for two codes, you can test every code there is. How many are there?',
    'For the yellow lamps, count how often each digit occurs in both codes. How many pairs of equal digits are there altogether, and how many of them are green?',
  ],
  asks: {
    views: { tries: TRIES, code: CODE },
    *steps(input) {
      const view = (tone) => table(input, tone)
      yield { say: 'Three codes were tried. Beside each of them stand the lamps that lit up.', tries: view({}), code: { cells: ['?', '?', '?', '?'] } }
      yield { say: 'Could 2515 be the secret code? For the first try the 5 on the second wheel is right: 1 green lamp.', tries: view({ good: [[0, 1]] }), code: { cells: '2515', tone: { good: [1] } } }
      yield { say: 'Of the other digits, 5 and 1 occur in the code on another wheel: 2 yellow lamps. The first try fits.', tries: view({ good: [[0, 1]], pair: [[0, 2], [0, 3]] }), code: { cells: '2515', tone: { good: [1], pair: [2, 3] } } }
      yield { say: 'In the second try one 1 is right. The other 1 gets no lamp, because the code has only a single 1.', tries: view({ good: [[1, 0], [1, 2]], bad: [[1, 1]] }), code: { cells: '2515', tone: { good: [0, 2] } } }
      yield { say: 'The third try fits as well. So 2515 is possible, and so is 6514. Return both, the smaller one first.', tries: view({ pair: [[2, 0], [2, 1], [2, 2]] }), code: { cells: '2515', tone: { pair: [1, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'The code itself', in: { tries: ['3625'], green: [4], yellow: [0] }, breaks: 'Leaving out codes that were tried already. With four green lamps the try is the secret code.', catches: ['Counts the green ones among the yellow again'] },
    { name: 'No lamp at all', in: { tries: ['1234'], green: [0], yellow: [0] }, breaks: 'Taking a try without lamps for one that says nothing. It leaves only codes made of 5 and 6.', catches: ['Accepts codes with more lamps as well', 'Leaves out codes with equal digits'] },
    { name: 'Four yellow lamps', in: { tries: ['1234'], green: [0], yellow: [4] }, breaks: 'Forgetting that no digit may stay on its wheel. Of the 24 orders only 9 move all four.', catches: ['Looks at the green lamps only'] },
    { name: 'Three green and a yellow one', in: { tries: ['2465'], green: [3], yellow: [1] }, breaks: 'Believing that every answer is possible. If three wheels are right, the last digit has no other wheel to be on.', catches: ['Looks at the green lamps only'] },
    { name: 'The same digit three times', in: { tries: ['1112', '3331'], green: [0, 0], yellow: [1, 1] }, breaks: 'Lighting a yellow lamp for each of the three. A single 1 in the code can be found only once.', catches: ['Lights a lamp for every equal digit'] },
    { name: 'The right wheel comes last', in: { tries: ['2242', '5525'], green: [1, 1], yellow: [0, 0] }, breaks: 'Pairing digits from left to right before the right wheels are known. Then an early 2 uses up the one that belongs to a green lamp.', catches: ['Pairs off before all green ones are known'] },
    { name: 'Four equal digits', in: { tries: ['1234', '5566', '5656'], green: [0, 2, 2], yellow: [0, 0, 0] }, breaks: 'Assuming that the digits of a code are all different. 5555 and 6666 fit as well.', catches: ['Leaves out codes with equal digits'] },
    { name: 'The same try twice', in: { tries: ['6121', '6121'], green: [2, 2], yellow: [1, 1] }, breaks: 'Mixing up the tries when one occurs again. It says nothing new and changes nothing.' },
    { name: 'The same try, other lamps', in: { tries: ['6121', '6121'], green: [2, 1], yellow: [1, 2] }, breaks: 'Joining the codes that fit one of the tries. A code has to fit all of them, and here none does.', catches: ['Accepts codes that fit one of the tries'] },
    { name: 'The last try decides', in: { tries: ['1123', '4156', '4213'], green: [1, 1, 3], yellow: [1, 1, 0] }, breaks: 'Stopping after the first tries, or joining the lists. After two tries there are many codes left, after three only a few.', catches: ['Accepts codes that fit one of the tries'] },
    { name: 'Ten tries', size: 10, make: 'random', breaks: 'Small slips that only some pairs of codes show. Ten answers usually leave one code or none.' },
    { name: 'Ten tries that say little', size: 10, make: 'worst', breaks: 'Sorting or joining the codes in a wrong order. All tries are nearly the same, so many codes stay possible.' },
  ],
  random: (r, n = r.int(1, 4)) => {
    const code = () => r.pick(CODES), secret = r.chance(0.3) ? r.pick(['1', '3', '6']).repeat(2) + r.int(1, 6) + r.int(1, 6) : code(), m = Math.min(n, 10)
    const tries = upTo(m).map(() => (r.chance(0.3) ? r.shuffle([...secret]).join('') : code())), all = tries.map((t) => lamps(secret, t)), out = { tries, green: all.map((l) => l.green), yellow: all.map((l) => l.yellow) }
    if (r.chance(0.1) && out.yellow[0] > 0) out.yellow[0]--
    return out
  },
  worst: (n) => { const tries = upTo(Math.min(n, 10)).map((i) => '1'.repeat(i % 4) + '2' + '1'.repeat(3 - (i % 4))); return { tries, green: tries.map(() => 0), yellow: tries.map(() => 0) } },

  approaches: [
    {
      id: 'test-every-code',
      name: 'Test every code and pair off the digits',
      time: 'O(c · t)', space: 'O(1)', growth: false,
      cost: 'There are c = 1,296 codes and at most t = 10 tries. Working out the lamps for a pair of codes takes a few steps, so it is about 12,960 times a few steps.',
      idea: [
        'Working backwards from the lamps to the code is hard. The other way is no problem: if the secret code is known, the lamps for each try are known too.',
        'So go through all codes from 1111 to 6666. For each one ask: if this were the secret code, would the safe have lit the same lamps? If that is true for all tries, the code is possible.',
        'To find the lamps, first count the wheels with equal digits. Write down what is left in both codes. Then take each digit left in the try and look for a partner among those left in the code. If there is one, cross it out.',
      ],
      right: 'The function follows the rules of the safe word by word, so it gives the lamps that would really have lit up. A code is kept exactly if they agree for every try, and that is what was asked. No code is left out, and since the loops count upwards, the list is in order.',
      use: 'Whenever there are few enough possibilities to try each of them, and testing one is much easier than finding one.',
      views: { tries: TRIES, code: CODE },
      *steps(input) {
        const found = CODES.filter((c) => fits(c, input)), n = input.tries.length
        yield { at: [], say: `Go through all ${num(CODES.length)} codes, beginning with 1111. Ask each of them which lamps it would have lit.`, vars: {}, tries: table(input), code: { cells: CODES[0] } }
        const near = CODES.filter((c) => { const { at } = compare(c, input); return n > 1 && at === n - 1 }).slice(0, 2)
        const shown = [...new Set([...CODES.slice(0, 2), ...near, ...found.slice(0, 5)])].sort()
        let count = 0
        for (const code of shown) {
          const c = compare(code, input), t = c.at
          if (t >= 0) {
            yield { at: ['take', 'green', 'left', ...(c.yellow ? ['yellow'] : []), 'differs'], say: `${code}: try ${t + 1} would have lit ${lit(c.green, c.yellow)}, not ${lit(input.green[t], input.yellow[t])}. This code is out.`, vars: { code }, tries: table(input, c.tone), code: { cells: code, tone: { bad: [0, 1, 2, 3] } } }
            continue
          }
          count++
          const some = input.tries.some((a) => lamps(code, a).yellow)
          yield { at: ['take', 'green', 'left', ...(some ? ['yellow'] : []), 'keep'], say: `${code}: the lamps are the same for ${n === 1 ? 'the try' : n === 2 ? 'both tries' : `all ${n} tries`}. ${count === 1 ? 'This code stays possible.' : 'It is possible too.'}`, vars: { code }, tries: table(input, c.tone), code: { cells: code, tone: { good: [0, 1, 2, 3] } } }
        }
        yield { at: 'end', say: `All codes up to 6666 are tested. ${found.length === 0 ? 'None fits every try, so return an empty list.' : found.length === 1 ? 'Only one fits every try.' : `${found.length} of them fit every try.`}`, vars: {}, tries: table(input), code: found.length ? { cells: found.length > 5 ? [...found.slice(0, 4), `+${found.length - 4}`] : found, tone: { good: upTo(Math.min(found.length, 5)) } } : { cells: '6666', tone: { bad: [0, 1, 2, 3] } } }
        return found
      },
      code: {
        python: `
from itertools import product


def lamps(code, attempt):
    green = yellow = 0
    left, tried = [], []
    for a, b in zip(code, attempt):
        if a == b:
            green += 1                          #@ green
        else:
            left.append(a)
            tried.append(b)
    for digit in tried:                         #@ left
        if digit in left:                       #@ left
            left.remove(digit)                  #@ yellow
            yellow += 1                         #@ yellow
    return green, yellow


def possible_codes(tries, green, yellow):
    possible = []
    for digits in product('123456', repeat=4):
        code = ''.join(digits)                  #@ take
        same = True                             #@ take
        for i in range(len(tries)):             #@ take
            if lamps(code, tries[i]) != (green[i], yellow[i]):
                same = False                    #@ differs
                break                           #@ differs
        if same:
            possible.append(code)               #@ keep
    return possible                             #@ end
`,
        js: `
function lamps(code, attempt) {
  let green = 0, yellow = 0;
  const left = [], tried = [];
  for (let i = 0; i < 4; i++) {
    if (code[i] === attempt[i]) {
      green++;                                  //@ green
    } else {
      left.push(code[i]);
      tried.push(attempt[i]);
    }
  }
  for (const digit of tried) {                  //@ left
    const at = left.indexOf(digit);
    if (at >= 0) {
      left.splice(at, 1);                       //@ yellow
      yellow++;                                 //@ yellow
    }
  }
  return [green, yellow];
}

function possibleCodes(tries, green, yellow) {
  const possible = [];
  for (let number = 1111; number <= 6666; number++) {
    const code = String(number);                //@ take
    if (/[07-9]/.test(code)) continue;
    let same = true;                            //@ take
    for (let i = 0; i < tries.length && same; i++) {   //@ take
      const [g, y] = lamps(code, tries[i]);
      if (g !== green[i] || y !== yellow[i]) {
        same = false;                           //@ differs
      }
    }
    if (same) {
      possible.push(code);                      //@ keep
    }
  }
  return possible;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lamps(String code, String attempt) {
    int green = 0, yellow = 0;
    StringBuilder left = new StringBuilder(), tried = new StringBuilder();
    for (int i = 0; i < 4; i++) {
      if (code.charAt(i) == attempt.charAt(i)) {
        green++;                                //@ green
      } else {
        left.append(code.charAt(i));
        tried.append(attempt.charAt(i));
      }
    }
    for (int i = 0; i < tried.length(); i++) {  //@ left
      int at = left.indexOf("" + tried.charAt(i));
      if (at >= 0) {
        left.deleteCharAt(at);                  //@ yellow
        yellow++;                               //@ yellow
      }
    }
    return new int[] {green, yellow};
  }

  static String[] possibleCodes(String[] tries, int[] green, int[] yellow) {
    List<String> possible = new ArrayList<>();
    for (int number = 1111; number <= 6666; number++) {
      String code = "" + number;                //@ take
      if (code.matches(".*[07-9].*")) continue;
      boolean same = true;                      //@ take
      for (int i = 0; i < tries.length && same; i++) {   //@ take
        int[] lit = lamps(code, tries[i]);
        if (lit[0] != green[i] || lit[1] != yellow[i]) {
          same = false;                         //@ differs
        }
      }
      if (same) {
        possible.add(code);                     //@ keep
      }
    }
    return possible.toArray(new String[0]);     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

pair<int, int> lamps(const string& code, const string& attempt) {
  int green = 0, yellow = 0;
  string left, tried;
  for (int i = 0; i < 4; i++) {
    if (code[i] == attempt[i]) {
      green++;                                  //@ green
    } else {
      left += code[i];
      tried += attempt[i];
    }
  }
  for (char digit : tried) {                    //@ left
    size_t at = left.find(digit);
    if (at != string::npos) {
      left.erase(at, 1);                        //@ yellow
      yellow++;                                 //@ yellow
    }
  }
  return {green, yellow};
}

vector<string> possibleCodes(const vector<string>& tries, const vector<int>& green,
                             const vector<int>& yellow) {
  vector<string> possible;
  for (int number = 1111; number <= 6666; number++) {
    string code = to_string(number);            //@ take
    if (code.find_first_of("0789") != string::npos) continue;
    bool same = true;                           //@ take
    for (size_t i = 0; i < tries.size() && same; i++) {   //@ take
      if (lamps(code, tries[i]) != make_pair(green[i], yellow[i])) {
        same = false;                           //@ differs
      }
    }
    if (same) {
      possible.push_back(code);                 //@ keep
    }
  }
  return possible;                              //@ end
}
`,
      },
    },
    {
      id: 'sieve-try-by-try',
      name: 'Sieve the codes try by try and count digits',
      time: 'O(c · t)', space: 'O(c)', growth: false,
      cost: 'The first try looks at all c = 1,296 codes, the next ones only at those that are left. After three tries there are often fewer than 20, so the later tries cost next to nothing.',
      idea: [
        'Keep a list of the codes that are still possible. At the start that is all of them. Each try is a sieve: only the codes that would have lit the same lamps stay in the list.',
        'The lamps come out faster by counting. If a digit occurs twice in the one code and three times in the other, there are two pairs of it: the smaller of the two numbers. Add that up for the digits 1 to 6.',
        'This sum holds all pairs, no matter on which wheels. The green ones are among them, so the yellow lamps are the sum minus the green ones.',
      ],
      right: 'Pairing off equal digits always ends with the smaller of their two numbers, in whatever order it is done. The green pairs can be made first, as the rule asks, and the rest makes the sum full. So sum minus green is the number of yellow lamps. A code that stays after all tries has passed each of them, and a code that is thrown out has failed one.',
      use: 'When the answers come one after the other, as in a real game: after each try you only go on with the list that is left.',
      views: { tries: TRIES, counts: { type: 'grid', look: 'table', label: 'how often each digit occurs' }, codes: { type: 'grid', label: 'codes that are left' } },
      *steps(input) {
        let left = CODES
        const list = (codes) => { const cells = codes.length > 8 ? [...codes.slice(0, 7), `+${num(codes.length - 7)}`] : codes, rows = upTo(Math.ceil(cells.length / 4)).map((i) => cells.slice(4 * i, 4 * i + 4)); while (rows.length && rows.at(-1).length < 4) rows.at(-1).push(''); return { rows: rows.length ? rows : [['', '', '', '']] } }
        const counts = (code, attempt, tone = {}) => ({ rows: [DIGITS.map((d) => times(attempt, d)), DIGITS.map((d) => times(code, d)), DIGITS.map((d) => Math.min(times(attempt, d), times(code, d)))], top: DIGITS, left: ['try', 'code', 'pairs'], tone })
        const blank = { rows: upTo(3).map(() => DIGITS.map(() => '')), top: DIGITS, left: ['try', 'code', 'pairs'] }
        yield { at: 'begin', say: `At the start all ${num(left.length)} codes are possible.`, vars: {}, tries: table(input), counts: blank, codes: list(left) }
        for (const [i, attempt] of input.tries.entries()) {
          const [g, y] = [input.green[i], input.yellow[i]], row = [0, 1, 2, 3].map((w) => [i, w]), before = left
          left = left.filter((code) => { const l = lamps(code, attempt); return l.green === g && l.yellow === y })
          const code = left[0] ?? before[0]
          if (!code) break
          const l = lamps(code, attempt), sum = l.green + l.yellow
          yield { at: ['sieve', 'count'], say: `Try ${i + 1} against ${code}: ${sum === 1 ? '1 pair' : `${sum} pairs`} of equal digits, ${l.green} of them on the right wheel. So ${lit(l.green, l.yellow)}${left.length ? ', as it should be' : `, not ${lit(g, y)}`}.`, vars: { attempt }, tries: table(input, { now: row }), counts: counts(code, attempt, { pair: DIGITS.map((_, d) => [2, d]).filter(([, d]) => Math.min(times(attempt, DIGITS[d]), times(code, DIGITS[d]))) }), codes: { ...list(before), tone: {} } }
          yield { at: 'sieve', say: left.length ? `${before.length === 1 ? 'Put the last code' : `Put all ${num(before.length)}`} through this sieve. ${left.length === 1 ? 'One code stays' : `${num(left.length)} codes stay`}.` : `${before.length === 1 ? 'The last code does not pass' : `None of the ${num(before.length)} codes passes`} this sieve. The list is empty.`, vars: { attempt }, tries: table(input, { now: row }), counts: blank, codes: list(left) }
        }
        yield { at: 'end', say: left.length ? 'No more tries. What is left in the list is the answer, and it has been in order all the time.' : 'No code is left, so the lamps contradict each other. Return the empty list.', vars: {}, tries: table(input), counts: blank, codes: { ...list(left), tone: { good: upTo(Math.min(left.length, 8)).map((i) => [i >> 2, i % 4]) } } }
        return left
      },
      code: {
        python: `
from itertools import product


def same_lamps(code, attempt, green, yellow):
    right = sum(a == b for a, b in zip(code, attempt))                        #@ count
    pairs = sum(min(code.count(d), attempt.count(d)) for d in '123456')       #@ count
    return right == green and pairs - right == yellow                         #@ count


def possible_codes(tries, green, yellow):
    codes = [''.join(digits) for digits in product('123456', repeat=4)]       #@ begin
    for attempt, g, y in zip(tries, green, yellow):
        codes = [code for code in codes if same_lamps(code, attempt, g, y)]   #@ sieve
    return codes                                                              #@ end
`,
        js: `
function sameLamps(code, attempt, green, yellow) {
  const inCode = Array(7).fill(0), inAttempt = Array(7).fill(0);              //@ count
  let right = 0, pairs = 0;                                                   //@ count
  for (let i = 0; i < 4; i++) {                                               //@ count
    if (code[i] === attempt[i]) right++;                                      //@ count
    inCode[code[i]]++;                                                        //@ count
    inAttempt[attempt[i]]++;                                                  //@ count
  }
  for (let d = 1; d <= 6; d++) pairs += Math.min(inCode[d], inAttempt[d]);    //@ count
  return right === green && pairs - right === yellow;                         //@ count
}

function possibleCodes(tries, green, yellow) {
  let codes = [];                                                             //@ begin
  for (const a of '123456') {                                                 //@ begin
    for (const b of '123456') {                                               //@ begin
      for (const c of '123456') {                                             //@ begin
        for (const d of '123456') codes.push(a + b + c + d);                  //@ begin
      }
    }
  }
  for (let i = 0; i < tries.length; i++) {
    codes = codes.filter((code) => sameLamps(code, tries[i], green[i], yellow[i]));   //@ sieve
  }
  return codes;                                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameLamps(String code, String attempt, int green, int yellow) {
    int[] inCode = new int[7], inAttempt = new int[7];                        //@ count
    int right = 0, pairs = 0;                                                 //@ count
    for (int i = 0; i < 4; i++) {                                             //@ count
      if (code.charAt(i) == attempt.charAt(i)) right++;                       //@ count
      inCode[code.charAt(i) - '0']++;                                         //@ count
      inAttempt[attempt.charAt(i) - '0']++;                                   //@ count
    }
    for (int d = 1; d <= 6; d++) pairs += Math.min(inCode[d], inAttempt[d]);  //@ count
    return right == green && pairs - right == yellow;                         //@ count
  }

  static String[] possibleCodes(String[] tries, int[] green, int[] yellow) {
    List<String> codes = new ArrayList<>();                                   //@ begin
    for (char a = '1'; a <= '6'; a++) {                                       //@ begin
      for (char b = '1'; b <= '6'; b++) {                                     //@ begin
        for (char c = '1'; c <= '6'; c++) {                                   //@ begin
          for (char d = '1'; d <= '6'; d++) codes.add("" + a + b + c + d);    //@ begin
        }
      }
    }
    for (int i = 0; i < tries.length; i++) {
      List<String> rest = new ArrayList<>();                                  //@ sieve
      for (String code : codes) {                                             //@ sieve
        if (sameLamps(code, tries[i], green[i], yellow[i])) rest.add(code);   //@ sieve
      }
      codes = rest;                                                           //@ sieve
    }
    return codes.toArray(new String[0]);                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool sameLamps(const string& code, const string& attempt, int green, int yellow) {
  int inCode[7] = {}, inAttempt[7] = {};                                      //@ count
  int right = 0, pairs = 0;                                                   //@ count
  for (int i = 0; i < 4; i++) {                                               //@ count
    if (code[i] == attempt[i]) right++;                                       //@ count
    inCode[code[i] - '0']++;                                                  //@ count
    inAttempt[attempt[i] - '0']++;                                            //@ count
  }
  for (int d = 1; d <= 6; d++) pairs += min(inCode[d], inAttempt[d]);         //@ count
  return right == green && pairs - right == yellow;                           //@ count
}

vector<string> possibleCodes(const vector<string>& tries, const vector<int>& green,
                             const vector<int>& yellow) {
  vector<string> codes;                                                       //@ begin
  for (char a = '1'; a <= '6'; a++) {                                         //@ begin
    for (char b = '1'; b <= '6'; b++) {                                       //@ begin
      for (char c = '1'; c <= '6'; c++) {                                     //@ begin
        for (char d = '1'; d <= '6'; d++) codes.push_back({a, b, c, d});      //@ begin
      }
    }
  }
  for (size_t i = 0; i < tries.size(); i++) {
    vector<string> rest;                                                      //@ sieve
    for (const string& code : codes) {                                        //@ sieve
      if (sameLamps(code, tries[i], green[i], yellow[i])) rest.push_back(code);   //@ sieve
    }
    codes = rest;                                                             //@ sieve
  }
  return codes;                                                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lights a lamp for every equal digit',
      js: `
function possibleCodes(tries, green, yellow) {
  function lamps(code, attempt) {
    let green = 0, yellow = 0;
    for (let i = 0; i < 4; i++) {
      if (code[i] === attempt[i]) green++;
      else if (code.includes(attempt[i])) yellow++;
    }
    return [green, yellow];
  }
  const possible = [];
  for (const a of '123456') for (const b of '123456') {
    for (const c of '123456') for (const d of '123456') {
      const code = a + b + c + d;
      if (tries.every((attempt, i) => { const [g, y] = lamps(code, attempt); return g === green[i] && y === yellow[i]; })) possible.push(code);
    }
  }
  return possible;
}
`,
    },
    {
      name: 'Counts the green ones among the yellow again',
      js: `
function possibleCodes(tries, green, yellow) {
  function lamps(code, attempt) {
    let green = 0, pairs = 0;
    for (let i = 0; i < 4; i++) if (code[i] === attempt[i]) green++;
    for (const d of '123456') pairs += Math.min(code.split(d).length, attempt.split(d).length) - 1;
    return [green, pairs];
  }
  const possible = [];
  for (const a of '123456') for (const b of '123456') {
    for (const c of '123456') for (const d of '123456') {
      const code = a + b + c + d;
      if (tries.every((attempt, i) => { const [g, y] = lamps(code, attempt); return g === green[i] && y === yellow[i]; })) possible.push(code);
    }
  }
  return possible;
}
`,
    },
    {
      name: 'Pairs off before all green ones are known',
      js: `
function possibleCodes(tries, green, yellow) {
  function lamps(code, attempt) {
    let green = 0, yellow = 0;
    const left = [...code];
    for (let i = 0; i < 4; i++) {
      if (left[i] === attempt[i]) { green++; left[i] = ''; continue; }
      const at = left.indexOf(attempt[i]);
      if (at >= 0) { yellow++; left[at] = ''; }
    }
    return [green, yellow];
  }
  const possible = [];
  for (const a of '123456') for (const b of '123456') {
    for (const c of '123456') for (const d of '123456') {
      const code = a + b + c + d;
      if (tries.every((attempt, i) => { const [g, y] = lamps(code, attempt); return g === green[i] && y === yellow[i]; })) possible.push(code);
    }
  }
  return possible;
}
`,
    },
    {
      name: 'Accepts codes that fit one of the tries',
      js: `
function possibleCodes(tries, green, yellow) {
  function lamps(code, attempt) {
    let green = 0, pairs = 0;
    for (let i = 0; i < 4; i++) if (code[i] === attempt[i]) green++;
    for (const d of '123456') pairs += Math.min(code.split(d).length, attempt.split(d).length) - 1;
    return [green, pairs - green];
  }
  const possible = [];
  for (const a of '123456') for (const b of '123456') {
    for (const c of '123456') for (const d of '123456') {
      const code = a + b + c + d;
      if (tries.some((attempt, i) => { const [g, y] = lamps(code, attempt); return g === green[i] && y === yellow[i]; })) possible.push(code);
    }
  }
  return possible;
}
`,
    },
    {
      name: 'Looks at the green lamps only',
      js: `
function possibleCodes(tries, green, yellow) {
  function lamps(code, attempt) {
    let green = 0, pairs = 0;
    for (let i = 0; i < 4; i++) if (code[i] === attempt[i]) green++;
    for (const d of '123456') pairs += Math.min(code.split(d).length, attempt.split(d).length) - 1;
    return [green, pairs - green];
  }
  const possible = [];
  for (const a of '123456') for (const b of '123456') {
    for (const c of '123456') for (const d of '123456') {
      const code = a + b + c + d;
      if (tries.every((attempt, i) => { const [g, y] = lamps(code, attempt); return g === green[i]; })) possible.push(code);
    }
  }
  return possible;
}
`,
    },
    {
      name: 'Accepts codes with more lamps as well',
      js: `
function possibleCodes(tries, green, yellow) {
  function lamps(code, attempt) {
    let green = 0, pairs = 0;
    for (let i = 0; i < 4; i++) if (code[i] === attempt[i]) green++;
    for (const d of '123456') pairs += Math.min(code.split(d).length, attempt.split(d).length) - 1;
    return [green, pairs - green];
  }
  const possible = [];
  for (const a of '123456') for (const b of '123456') {
    for (const c of '123456') for (const d of '123456') {
      const code = a + b + c + d;
      if (tries.every((attempt, i) => { const [g, y] = lamps(code, attempt); return g >= green[i] && y >= yellow[i]; })) possible.push(code);
    }
  }
  return possible;
}
`,
    },
    {
      name: 'Leaves out codes with equal digits',
      js: `
function possibleCodes(tries, green, yellow) {
  function lamps(code, attempt) {
    let green = 0, pairs = 0;
    for (let i = 0; i < 4; i++) if (code[i] === attempt[i]) green++;
    for (const d of '123456') pairs += Math.min(code.split(d).length, attempt.split(d).length) - 1;
    return [green, pairs - green];
  }
  const possible = [];
  for (const a of '123456') for (const b of '123456') {
    for (const c of '123456') for (const d of '123456') {
      const code = a + b + c + d;
      if (new Set(code).size < 4) continue;
      if (tries.every((attempt, i) => { const [g, y] = lamps(code, attempt); return g === green[i] && y === yellow[i]; })) possible.push(code);
    }
  }
  return possible;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting a digit more than once', text: 'It is not enough that a digit of the try occurs somewhere in the code. For three 1s in the try and a single 1 in the code only one lamp lights up. So either cross out what has found a partner, or compare the numbers.', wrong: 'Lights a lamp for every equal digit', shows: { tries: ['1112', '3331'], green: [0, 0], yellow: [1, 1] } },
    { title: 'Yellow before green', text: 'If you go over the wheels once and look for yellow pairs at the same time, an early digit can take away the partner of a later green one. Find all green ones first.', wrong: 'Pairs off before all green ones are known', shows: { tries: ['2242', '5525'], green: [1, 1], yellow: [0, 0] } },
    { title: 'At least as many lamps', text: 'The numbers have to be equal. Fewer lamps are a message as well: a try without any lamp throws out more codes than most others.', wrong: 'Accepts codes with more lamps as well', shows: { tries: ['1234'], green: [0], yellow: [0] } },
    { title: 'Leaving out equal digits', text: 'In some versions of this game all digits are different. Here nothing says so, and 936 of the 1,296 codes have some digit more than once.', wrong: 'Leaves out codes with equal digits', shows: { tries: ['1234', '5566', '5656'], green: [0, 2, 2], yellow: [0, 0, 0] } },
  ],
  questions: [
    { q: 'Why not work out the code from the lamps directly?', a: 'You can reason like that for one try, but with several the cases pile up quickly. Testing all 1,296 codes needs only the rule of the safe, and a computer does it at once.' },
    { q: 'Which code should be tried next?', a: 'One that splits the codes that are left into many small groups, one for each possible answer. To find it, sort the list by the lamps for each candidate and look at the largest group.' },
    { q: 'How many tries does a good player need?', a: 'It was worked out that with four places and six digits five tries are always enough, if each one is chosen with care.' },
    { q: 'What if the codes were much longer?', a: 'With ten wheels and ten digits there are ten billion codes, too many to test one by one. Then you would set the wheels one after the other and turn back as soon as a try can no longer fit.' },
  ],
  related: ['right-place-and-wrong-place', 'crack-the-code-in-as-few-guesses-as-possible', 'can-the-board-look-like-this'],
}
