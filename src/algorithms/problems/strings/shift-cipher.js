const ABC = 'abcdefghijklmnopqrstuvwxyz'
const WIDE = 9 // letters in a row of the drawing
const cellOf = (x) => [Math.floor(x / WIDE), x % WIDE]
const lines = (list) => Array.from({ length: Math.ceil(list.length / WIDE) }, (_, r) => Array.from({ length: WIDE }, (_, c) => list[r * WIDE + c] ?? ''))
const steps = (n) => (n === 1 ? '1 step' : `${n} steps`)
const quoted = (t) => (t ? `“${t}”` : 'an empty text')

export default {
  rank: 579,
  title: 'Move every letter through the alphabet',
  known: ['Caesar cipher'],
  also: ['shift cipher', 'rotational cipher', 'ROT13', 'shifting letters'],
  level: 'easy',
  tags: ['remainders', 'simulation'],
  topics: ['arrays'],
  about: 'Replace each letter of a message by the one k places further on in the alphabet. Behind z it goes on with a.',

  task: [
    'Two friends write secret notes. They have agreed on a number `k`, and each letter is replaced by the one that comes `k` places later in the alphabet. After z the alphabet begins again with a. Spaces stay as they are.',
    'If `k` is negative, the letters move back, and before a comes z. That is how a note is read again. The number may be far larger than the alphabet. Return the text with all letters moved.',
  ],
  call: {
    name: 'shiftText',
    takes: {
      text: { type: 'string', label: 'Text', least: 0, upTo: 100000, most: 10, letters: 'a-z ', lettersSay: 'only small letters from a to z and spaces' },
      k: { type: 'int', label: 'Places to move (k)', min: -1000000000, max: 1000000000, most: 200 },
    },
    gives: 'string',
  },
  examples: [
    { in: { text: 'my yak', k: 3 }, out: 'pb bdn', why: 'm goes over n and o to p. y has only one letter behind it: over z and a it comes to b. The space stays.' },
    { in: { text: 'yes', k: 16 }, out: 'oui', why: 'By chance the English word moves to the French one. From y it is one step to z, and 15 more from there end at o.' },
    { in: { text: 'frog', k: -55 }, out: 'cold', why: 'Two whole rounds are 52 steps and change nothing. That leaves three steps back: from f to c.' },
  ],
  limits: [
    { is: '0 to 100,000 letters and spaces', so: 'One walk over the text is no work at all.' },
    { is: 'k from -1,000,000,000 to 1,000,000,000', so: 'Whoever moves each letter one step at a time needs up to a hundred thousand billion steps.' },
  ],
  hints: [
    'Begin with one letter and do the steps one by one. What do you have to do when you stand on z?',
    'Where does a letter stand after exactly 26 steps, and after 52? So how many of a billion steps really matter?',
    'Number the letters from 0 to 25. The new place is a sum. What if it is above 25, and what does your language give for the remainder of a negative number?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, alphabet: { type: 'grid', label: 'the alphabet, line by line' }, moved: { type: 'row', label: 'moved', index: false } },
    *steps({ text, k }) {
      const way = (a, n) => Array.from({ length: n }, (_, i) => [cellOf((a + i) % 26), cellOf((a + i + 1) % 26)])
      const draw = (say, tone = {}, letters = {}, arrows = [], out = '', good = {}) => ({ say, vars: { k }, text: { cells: text, tone }, alphabet: { rows: lines([...ABC]), tone: letters, arrows }, moved: { cells: out, tone: good } })
      yield draw('You get a text and a number k. Here k is 3.')
      yield draw('Each letter becomes the one 3 places later: from m over n and o to p.', { now: [0] }, { pair: [cellOf(12)], good: [cellOf(15)] }, way(12, 3), 'p')
      yield draw('Behind z the alphabet begins again. So y goes over z and a to b.', { now: [1] }, { pair: [cellOf(24)], good: [cellOf(1)] }, way(24, 3), 'pb')
      yield draw('The space is no letter of the alphabet. It does not move.', { bad: [2] }, {}, [], 'pb ')
      yield draw('Return the new text: “pb bdn”. Moved by -3, it would be “my yak” again.', {}, {}, [], 'pb bdn', { good: [0, 1, 3, 4, 5] })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '', k: 5 } },
    { name: 'No step at all', in: { text: 'as it was', k: 0 } },
    { name: 'One whole round', in: { text: 'zebra', k: 26 } },
    { name: 'A whole round back', in: { text: 'zebra', k: -26 } },
    { name: 'One step back from a', in: { text: 'abacus', k: -1 } },
    { name: 'One step on from z', in: { text: 'jazz', k: 1 } },
    { name: 'Half a round, the same both ways', in: { text: 'abcdefghijklmnopqrstuvwxyz', k: 13 } },
    { name: 'Many rounds', in: { text: 'far away', k: 1000 } },
    { name: 'Many rounds back', in: { text: 'far away', k: -1000 } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const long = n ?? r.int(1, 10)
    const letters = r.list(long, (i) => (i && i < long - 1 && r.chance(0.15) ? ' ' : r.pick([...ABC])))
    return { text: letters.join(''), k: n ? -1000000000 : r.int(-60, 60) }
  },
  worst: (n) => ({ text: 'z'.repeat(n), k: 1000000000 }),

  approaches: [
    {
      id: 'step-by-step',
      name: 'Go step by step',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'n is the number of letters, k the number of steps for each one, counted without its sign. The space is for the new text.',
      idea: [
        'Take one letter after the other and move it k times by a single step. The step from z leads to a.',
        'For a negative k the steps go back, and the one from a leads to z. A space is taken over as it is.',
      ],
      right: 'It does exactly what the task describes. Each step leads to the neighbour in the alphabet, and the two ends are neighbours too. After k steps the letter stands k places away.',
      use: 'To try it out with small numbers, and to check a faster way.',
      views: { text: { type: 'row', label: 'text' }, alphabet: { type: 'grid', label: 'the alphabet, line by line' }, moved: { type: 'row', label: 'moved', index: false } },
      *steps({ text, k }) {
        const far = Math.abs(k), way = k < 0 ? 25 : 1, rows = lines([...ABC])
        let out = ''
        const draw = (at, say, i, tone = {}, arrows = [], vars = {}) => ({ at, say, vars: { k, ...vars }, text: { cells: text, at: i < text.length ? { i } : {}, tone: i < text.length ? { now: [i], gone: Array.from({ length: i }, (_, j) => j) } : {} }, alphabet: { rows, tone, arrows }, moved: { cells: out } })
        const one = k < 0 ? 'back' : 'on'
        yield { ...draw('begin', `Move each letter ${far ? `${steps(far)} ${k < 0 ? 'back' : 'forward'}` : 'by no step'}, one after the other.`, 0), text: { cells: text, at: {}, tone: {} } }
        for (let i = 0; i < text.length; i++) {
          const from = ABC.indexOf(text[i])
          if (from < 0) { out += ' '; yield draw('space', 'A space is no letter. It stays a space.', i); continue }
          let x = from
          const go = (n) => { x = (x + way * n) % 26 }
          const turn = k < 0 ? from : 25 - from // steps up to the end of the alphabet
          if (far <= 3) for (let step = 1; step <= far; step++) {
            const old = x
            go(1)
            if (step === far) out += ABC[x]
            yield draw(step === far ? [one, 'write'] : one, `Step ${step}: from ${ABC[old]} to ${ABC[x]}.${Math.abs(x - old) > 1 ? ` The alphabet ${k < 0 ? 'ends' : 'begins'} here again.` : ''}${step === far ? ` ${text[i]} becomes ${ABC[x]}.` : ''}`, i, { pair: [cellOf(old)], [step === far ? 'good' : 'now']: [cellOf(x)] }, [[cellOf(old), cellOf(x)]], { step })
          } else if (turn < far) {
            const end = k < 0 ? 0 : 25
            yield draw(one, `From ${text[i]} ${turn ? `it is ${steps(turn)} to ${ABC[end]}. The next one` : 'the first step'} leads to ${ABC[25 - end]}, and there are ${steps(far - turn - 1)} left.`, i, { pair: [cellOf(from)], now: [cellOf(25 - end)] }, [[cellOf(end), cellOf(25 - end)]], { step: turn + 1 })
          }
          if (far > 3 || !far) {
            go(far % 26)
            out += ABC[x]
            yield draw(far ? [one, 'write'] : 'write', far ? `After all ${far} steps ${text[i]} has come to ${ABC[x]}.` : `No step, so ${text[i]} stays ${text[i]}.`, i, { pair: [cellOf(from)], good: [cellOf(x)] }, [], { step: far })
          }
        }
        yield draw('end', `Every letter has moved. The new text is ${quoted(out)}.`, text.length)
        return out
      },
      code: {
        python: `
def shift_text(text, k):
    out = []                                       #@ begin
    for letter in text:
        if letter == " ":
            out.append(" ")                        #@ space
            continue
        for _ in range(abs(k)):
            if k > 0:
                letter = "a" if letter == "z" else chr(ord(letter) + 1)   #@ on
            else:
                letter = "z" if letter == "a" else chr(ord(letter) - 1)   #@ back
        out.append(letter)                         #@ write
    return "".join(out)                            #@ end
`,
        js: `
function shiftText(text, k) {
  let out = '';                                    //@ begin
  for (const letter of text) {
    if (letter === ' ') {
      out += ' ';                                  //@ space
      continue;
    }
    let x = letter.charCodeAt(0) - 97;
    for (let step = 0; step < Math.abs(k); step++) {
      if (k > 0) x = x === 25 ? 0 : x + 1;         //@ on
      else x = x === 0 ? 25 : x - 1;               //@ back
    }
    out += String.fromCharCode(97 + x);            //@ write
  }
  return out;                                      //@ end
}
`,
        java: `
class Solution {
  static String shiftText(String text, int k) {
    StringBuilder out = new StringBuilder();       //@ begin
    for (char letter : text.toCharArray()) {
      if (letter == ' ') {
        out.append(' ');                           //@ space
        continue;
      }
      for (int step = 0; step < Math.abs(k); step++) {
        if (k > 0) letter = letter == 'z' ? 'a' : (char) (letter + 1);   //@ on
        else letter = letter == 'a' ? 'z' : (char) (letter - 1);         //@ back
      }
      out.append(letter);                          //@ write
    }
    return out.toString();                         //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
using namespace std;

string shiftText(const string& text, int k) {
  string out;                                      //@ begin
  for (char letter : text) {
    if (letter == ' ') {
      out += ' ';                                  //@ space
      continue;
    }
    for (int step = 0; step < abs(k); step++) {
      if (k > 0) letter = letter == 'z' ? 'a' : letter + 1;   //@ on
      else letter = letter == 'a' ? 'z' : letter - 1;         //@ back
    }
    out += letter;                                 //@ write
  }
  return out;                                      //@ end
}
`,
      },
    },
    {
      id: 'only-the-rest-counts',
      name: 'Leave out whole rounds and jump',
      time: 'O(n)', space: 'O(n)',
      cost: 'One division at the beginning, then one addition for each letter. How large k is does not matter any more.',
      idea: [
        'After 26 steps a letter is back where it was. So whole rounds can be left out, and only the remainder of k by 26 counts: a jump of 0 to 25 places.',
        'Number the letters: a is 0, b is 1, and so on up to z with 25. Add the jump to the number of the letter. If the sum is above 25, it lies in a second round of the alphabet. Take off 26 and you have the same letter in the first round.',
        'Going 3 back is the same as going 23 forward. So a negative k becomes a jump forward too. In Python `k % 26` does this at once. JavaScript, Java and C++ give a negative remainder, so 26 has to be added.',
      ],
      right: 'k is a number of whole rounds plus the jump, and rounds change nothing. So the jump leads to the same letter as all k steps. The sum of two numbers up to 25 is at most 50, so it lies in the first or the second round, and taking off 26 once is enough.',
      use: 'Always. The same thought helps with clocks, days of the week and everything else that goes round.',
      views: { text: { type: 'row', label: 'text' }, rounds: { type: 'line', label: 'two rounds of the alphabet, a is 0' }, moved: { type: 'row', label: 'moved', index: false } },
      *steps({ text, k }) {
        const jump = ((k % 26) + 26) % 26
        let out = ''
        const line = (points = [], tone = {}, at = {}) => ({ from: 0, to: 51, points: [...new Set(points)], tone, at, span: { 'a to z': [0, 25, 'kept'], 'a to z again': [26, 51, 'pair'] } })
        const draw = (at, say, i, rounds = line(), vars = {}) => ({ at, say, vars: { jump, ...vars }, text: { cells: text, at: i < text.length ? { i } : {}, tone: i < text.length ? { now: [i], gone: Array.from({ length: i }, (_, j) => j) } : {} }, rounds, moved: { cells: out } })
        yield { ...draw('begin', k === jump ? `A whole round has 26 steps. k is ${k}, less than one round, so the jump is ${k} places.` : k < 0 ? `26 steps change nothing. So ${k} is the same as ${k} + ${Math.ceil(-k / 26) * 26} = ${jump}: jump ${jump} places forward.` : `26 steps change nothing. ${k} is ${Math.floor(k / 26) === 1 ? 'one round' : `${Math.floor(k / 26)} rounds`} and ${jump} more, so jump ${jump} places.`, 0), text: { cells: text, at: {}, tone: {} } }
        for (let i = 0; i < text.length; i++) {
          const x = ABC.indexOf(text[i])
          if (x < 0) { out += ' '; yield draw('space', 'A space has no number. It stays a space.', i); continue }
          const sum = x + jump, y = sum % 26
          out += ABC[y]
          if (sum > 25) yield draw(['move', 'back', 'write'], `${text[i]} is number ${x}. ${x} + ${jump} = ${sum} lies in the second round. Take off 26, and the same letter is number ${y}: ${ABC[y]}.`, i, line([x, sum, y], { pair: [x], now: [sum], good: [y] }, { [text[i]]: x, [ABC[y]]: y, [`${sum}`]: sum }), { x: y })
          else yield draw(['move', 'write'], `${text[i]} is number ${x}. ${x} + ${jump} = ${sum}, and that is still in the first round: ${ABC[y]}.`, i, line([x, y], { pair: [x], good: [y] }, { [text[i]]: x, [ABC[y]]: y }), { x: y })
        }
        yield draw('end', `One jump for each letter. The new text is ${quoted(out)}.`, text.length)
        return out
      },
      code: {
        python: `
def shift_text(text, k):
    jump = k % 26                                  #@ begin
    out = []
    for letter in text:
        if letter == " ":
            out.append(" ")                        #@ space
            continue
        x = ord(letter) - ord("a") + jump          #@ move
        if x > 25:
            x -= 26                                #@ back
        out.append(chr(ord("a") + x))              #@ write
    return "".join(out)                            #@ end
`,
        js: `
function shiftText(text, k) {
  const jump = ((k % 26) + 26) % 26;               //@ begin
  let out = '';
  for (const letter of text) {
    if (letter === ' ') {
      out += ' ';                                  //@ space
      continue;
    }
    let x = letter.charCodeAt(0) - 97 + jump;      //@ move
    if (x > 25) x -= 26;                           //@ back
    out += String.fromCharCode(97 + x);            //@ write
  }
  return out;                                      //@ end
}
`,
        java: `
class Solution {
  static String shiftText(String text, int k) {
    int jump = ((k % 26) + 26) % 26;               //@ begin
    StringBuilder out = new StringBuilder();
    for (char letter : text.toCharArray()) {
      if (letter == ' ') {
        out.append(' ');                           //@ space
        continue;
      }
      int x = letter - 'a' + jump;                 //@ move
      if (x > 25) x -= 26;                         //@ back
      out.append((char) ('a' + x));                //@ write
    }
    return out.toString();                         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shiftText(const string& text, int k) {
  int jump = ((k % 26) + 26) % 26;                 //@ begin
  string out;
  for (char letter : text) {
    if (letter == ' ') {
      out += ' ';                                  //@ space
      continue;
    }
    int x = letter - 'a' + jump;                   //@ move
    if (x > 25) x -= 26;                           //@ back
    out += char('a' + x);                          //@ write
  }
  return out;                                      //@ end
}
`,
      },
    },
    {
      id: 'turned-alphabet',
      name: 'Write down the turned alphabet and look up',
      time: 'O(n)', space: 'O(n)',
      cost: 'The turned alphabet has 26 letters, however long the text is. After that each letter costs one look.',
      idea: [
        'All letters of the text jump equally far. So work out once what each of the 26 letters becomes, and only look it up from then on.',
        'No adding is needed for that. Cut the first `jump` letters off the alphabet and put them behind the z. This turned alphabet, laid under the normal one, shows for each letter what it becomes.',
        'Go through the text and replace each letter by the one below it.',
      ],
      right: 'After cutting, the letter at place x of the turned alphabet is the one at place x + jump of the normal one. For the last places these are the letters that were cut off, so behind z it goes on with a. That is the rule of the task.',
      use: 'When each letter has any partner at all, not only a neighbour. A secret alphabet in mixed order needs nothing but another second line.',
      views: { text: { type: 'row', label: 'text' }, table: { type: 'grid', label: 'each letter, and → below it what it becomes' }, moved: { type: 'row', label: 'moved', index: false } },
      *steps({ text, k }) {
        const jump = ((k % 26) + 26) % 26, turned = ABC.slice(jump) + ABC.slice(0, jump), a = lines([...ABC]), b = lines([...turned])
        let out = ''
        const rows = (low) => a.flatMap((line, r) => [line, low ? low[r] : Array(WIDE).fill('')])
        const cell = (x, low) => { const [r, c] = cellOf(x); return [2 * r + low, c] }
        const draw = (at, say, i, tone = {}, low = b) => ({ at, say, vars: { jump }, text: { cells: text, at: i < text.length ? { i } : {}, tone: i >= 0 && i < text.length ? { now: [i], gone: Array.from({ length: i }, (_, j) => j) } : {} }, table: { rows: rows(low), left: a.flatMap(() => ['', '→']), tone }, moved: { cells: out } })
        const plain = (step) => ({ ...step, text: { cells: text, at: {}, tone: {} } })
        yield plain(draw('begin', `${k === jump ? `The jump is ${jump}` : `${k} steps are the same as a jump of ${jump}`} for every letter. So work out once what each of the 26 letters becomes. Below each one there is room for it.`, 0, {}, null))
        yield plain(draw('table', jump ? `Cut “${ABC.slice(0, Math.min(jump, 8))}${jump > 8 ? '…' : ''}” off the front of the alphabet and put it behind the z. This turned alphabet goes under the normal one.` : 'A jump of 0 cuts nothing off. Both alphabets are the same.', 0, { good: Array.from({ length: 26 - jump }, (_, x) => cell(x, 1)), pair: Array.from({ length: jump }, (_, x) => cell(26 - jump + x, 1)) }))
        const known = new Set()
        for (let i = 0; i < text.length; i++) {
          const x = ABC.indexOf(text[i])
          if (x < 0) { out += ' '; yield draw('space', 'The space is not in the table. It stays a space.', i); continue }
          out += turned[x]
          yield draw('look', known.has(x) ? `${text[i]} again: one look, ${turned[x]}. Nothing has to be worked out a second time.` : `Below ${text[i]} stands ${turned[x]}. Write ${turned[x]}.`, i, { pair: [cell(x, 0)], good: [cell(x, 1)] })
          known.add(x)
        }
        yield draw('end', `Every letter was looked up. The new text is ${quoted(out)}.`, text.length)
        return out
      },
      code: {
        python: `
def shift_text(text, k):
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    jump = k % 26                                  #@ begin
    turned = alphabet[jump:] + alphabet[:jump]     #@ table
    out = []
    for letter in text:
        if letter == " ":
            out.append(" ")                        #@ space
        else:
            out.append(turned[ord(letter) - ord("a")])   #@ look
    return "".join(out)                            #@ end
`,
        js: `
function shiftText(text, k) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const jump = ((k % 26) + 26) % 26;               //@ begin
  const turned = alphabet.slice(jump) + alphabet.slice(0, jump);   //@ table
  let out = '';
  for (const letter of text) {
    if (letter === ' ') out += ' ';                //@ space
    else out += turned[letter.charCodeAt(0) - 97]; //@ look
  }
  return out;                                      //@ end
}
`,
        java: `
class Solution {
  static String shiftText(String text, int k) {
    String alphabet = "abcdefghijklmnopqrstuvwxyz";
    int jump = ((k % 26) + 26) % 26;               //@ begin
    String turned = alphabet.substring(jump) + alphabet.substring(0, jump);   //@ table
    StringBuilder out = new StringBuilder();
    for (char letter : text.toCharArray()) {
      if (letter == ' ') out.append(' ');          //@ space
      else out.append(turned.charAt(letter - 'a')); //@ look
    }
    return out.toString();                         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shiftText(const string& text, int k) {
  string alphabet = "abcdefghijklmnopqrstuvwxyz";
  int jump = ((k % 26) + 26) % 26;                 //@ begin
  string turned = alphabet.substr(jump) + alphabet.substr(0, jump);   //@ table
  string out;
  for (char letter : text) {
    if (letter == ' ') out += ' ';                 //@ space
    else out += turned[letter - 'a'];              //@ look
  }
  return out;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Runs on behind the z',
      js: `
function shiftText(text, k) {
  return [...text].map((x) => (x === ' ' ? x : String.fromCharCode(x.charCodeAt(0) + (k % 26)))).join('');
}
`,
    },
    {
      name: 'Takes off a round only once',
      js: `
function shiftText(text, k) {
  return [...text].map((letter) => {
    if (letter === ' ') return letter;
    let x = letter.charCodeAt(0) - 97 + k;
    if (x > 25) x -= 26;
    if (x < 0) x += 26;
    return String.fromCharCode(Math.max(32, 97 + x));
  }).join('');
}
`,
    },
    {
      name: 'Forgets that a remainder can be negative',
      js: `
function shiftText(text, k) {
  return [...text].map((x) => (x === ' ' ? x : String.fromCharCode(97 + ((x.charCodeAt(0) - 97 + k) % 26)))).join('');
}
`,
    },
    {
      name: 'Moves the spaces as well',
      js: `
function shiftText(text, k) {
  const jump = ((k % 26) + 26) % 26;
  return [...text].map((x) => String.fromCharCode(97 + ((x.charCodeAt(0) - 97 + jump + 78) % 26))).join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Running on behind the z', text: 'For the computer z is followed by other signs, such as { and |. The step back to the a has to be written down, it does not happen by itself.', wrong: 'Runs on behind the z', shows: { text: 'zoo', k: 2 } },
    { title: 'Taking off 26 only once', text: 'If k is larger than the alphabet, the sum may lie many rounds further on. Take the remainder of k first. After that one subtraction is enough.', wrong: 'Takes off a round only once', shows: { text: 'far', k: 80 } },
    { title: 'A negative remainder', text: 'In JavaScript, Java and C++ `-3 % 26` is -3, in Python it is 23. Who moves to another language gets signs that stand before the a. Adding 26 and taking the remainder once more works everywhere.', wrong: 'Forgets that a remainder can be negative', shows: { text: 'cab', k: -3 } },
    { title: 'Treating a space like a letter', text: 'A space has a number too, and with it the sum goes somewhere. Ask first if the sign is a letter, and leave everything else alone.', wrong: 'Moves the spaces as well', shows: { text: 'a cat', k: 1 } },
  ],
  questions: [
    { q: 'How do I read a message that was written like this?', a: 'Move it by -k. If you do not know k, try all 26 possibilities. Usually only one of them gives real words, which is why this secret writing protects nothing.' },
    { q: 'What is special about k = 13?', a: 'Twice 13 is a whole round. So the same program writes and reads the message. This is known as ROT13 and was used in forums to hide the end of a story from the first glance.' },
    { q: 'What about capital letters?', a: 'They need the same sum with A in place of a. Find out first which kind a letter is, and add the result to the right beginning, so that a large letter stays large.' },
    { q: 'Why is the text collected and not changed in place?', a: 'In Python, JavaScript and Java a text cannot be changed. Each `+=` on a text may copy it, so many programs collect the letters in a list or a builder and join them once.' },
    { q: 'Where does the name Caesar cipher come from?', a: 'Julius Caesar is said to have moved the letters of his notes by three places. For readers who had never seen such a thing it may have been enough.' },
  ],
  related: ['add-two-long-numbers', 'rotate-a-list-by-k'],
}
