const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const all = (cells) => range(0, String(cells).length)
const back = (n) => [...String(n)].reverse().join('')
// A number as a row of digits. 0 is drawn as an empty row, because nothing has been moved yet.
// `left` draws the whole ticket, with the digits that are gone from its front part faint
const left = (ticket, front, tone = {}) => ({ cells: String(ticket), tone: { ...tone, gone: range(front ? String(front).length : 0, String(ticket).length).filter((i) => !Object.values(tone).flat().includes(i)) } })
const strip = (n, tone = {}) => ({ cells: n === 0 ? '' : String(n), tone })

export default {
  rank: 651,
  title: 'Is a number a palindrome',
  known: ['palindromic number'],
  also: ['palindrome number', 'reverse half of an integer', 'number that reads the same backwards'],
  level: 'easy',
  tags: ['maths', 'digit by digit'],
  topics: [],
  about: 'Does a whole number read the same from both ends? Find out with calculation alone, without writing it as a text.',

  task: [
    'At a village fair the tickets are numbered from 0 on. A ticket wins if its number reads the same from both ends, like 4774 or 747. Return `true` if `ticket` wins, else `false`.',
    'A ticket with a single digit always wins. No number is written with zeros in front, so 10 does not win: from behind it would be 01. Numbers can have up to 16 digits. Try to do it without turning the number into a text.',
  ],
  call: {
    name: 'doesItWin',
    takes: { ticket: { type: 'long', label: 'Ticket', min: 0, max: 1000000000000000, most: 9999 } },
    gives: 'bool',
  },
  examples: [
    { in: { ticket: 747 }, out: true, why: 'From behind it is 747 again. The 4 stands alone in the middle, and that is fine.' },
    { in: { ticket: 4774 }, out: true, why: 'Here all four digits have a partner: 4 and 4 outside, 7 and 7 inside.' },
    { in: { ticket: 8358 }, out: false, why: 'From behind it is 8538. Equal ends are not enough.' },
    { in: { ticket: 10 }, out: false, why: 'From behind it reads 01, and that is not how 10 is written.' },
  ],
  limits: [
    { is: 'Tickets from 0 to 1,000,000,000,000,000', so: 'That is a 1 with 15 zeros. In Java and C++ it needs a 64-bit number. The work grows only with the digits, 16 at most.' },
  ],
  hints: [
    'What is left over when you divide 4774 by 10? And what is the result of the division without the rest?',
    'So you can take digits off the back of a number and build a second number from them. How do you put a new digit behind an old one?',
    'You need not move all digits. The front gets shorter, the back gets longer. When have you reached the middle?',
  ],
  asks: {
    views: { ticket: { type: 'row', label: 'ticket', index: false }, turned: { type: 'row', label: 'read from behind', index: false } },
    *steps() {
      const draw = (say, n, tone = {}, below = tone) => ({ say, ticket: { cells: n, tone }, turned: { cells: back(n), tone: below } })
      yield { say: 'This is a ticket of the fair. Does its number read the same from both ends?', ticket: { cells: '747' }, turned: { cells: '' } }
      yield draw('From behind it is 7, 4, 7 again. So this ticket wins.', '747', { good: [0, 1, 2] })
      yield draw('8358 does not win. The outer digits match, but the 3 has a 5 on the other side.', '8358', { good: [0, 3], bad: [1, 2] })
      yield draw('10 does not win either, because no number is written with a zero in front.', '10', { bad: [0, 1] })
      yield draw('For ticket 747 the answer is true. There is only yes or no, nothing in between.', '747', { good: [0, 1, 2] })
    },
  },
  cases: [
    { name: 'Zero', in: { ticket: 0 } },
    { name: 'A single digit', in: { ticket: 6 } },
    { name: 'Two equal digits', in: { ticket: 33 } },
    { name: 'A mirror with a zero behind it', in: { ticket: 1210 } },
    { name: 'Zeros inside', in: { ticket: 90009 } },
    { name: '15 digits, wins', in: { ticket: 123456787654321 } },
    { name: '14 digits, wins', in: { ticket: 40719222291704 } },
    { name: '15 digits, one is wrong', in: { ticket: 123456887654321 } },
    { name: '14 digits, the middle is wrong', in: { ticket: 40719223291704 } },
    { name: 'The largest ticket', in: { ticket: 1000000000000000 } },
  ],
  large: [1000000, 1000000000000000],
  random(r, n) {
    const d = n ? String(n).length - 1 : r.int(1, 4), cells = r.ints(d, 0, 9)
    cells[0] = r.int(1, 9)
    if (r.chance(0.6)) for (let i = 0; i < d; i++) cells[d - 1 - i] = cells[i]
    return { ticket: Number(cells.join('')) }
  },
  worst: (n) => ({ ticket: n - 1 }),

  approaches: [
    {
      id: 'write-and-turn',
      name: 'Write it as a text and turn that around',
      time: 'O(d)', space: 'O(d)',
      cost: 'd is the number of digits, 16 at most. The text and its reverse need room for d letters each.',
      growth: false,
      idea: ['Write the number as a text. Read the text from behind, letter by letter, and write down a second one. If both are the same, the ticket wins.'],
      right: 'This is the question itself: a number reads the same from both ends exactly when its digits, written from behind, give the same row again. The text has one letter for each digit, and no zeros in front.',
      use: 'In everyday code, where a text is at hand and nobody minds the extra room.',
      views: { ticket: { type: 'row', label: 'ticket as a text', index: false }, turned: { type: 'row', label: 'read from behind', index: false } },
      *steps({ ticket }) {
        const text = String(ticket)
        let turned = ''
        yield { at: 'text', say: `Write ${ticket} as a text of ${text.length} ${text.length > 1 ? 'letters' : 'letter'}.`, vars: {}, ticket: { cells: text, tone: { now: all(text) } }, turned: { cells: '' } }
        for (let i = text.length - 1; i >= 0; i--) {
          turned += text[i]
          yield { at: 'turn', say: `${i === text.length - 1 ? 'The last letter comes first' : 'The next one from behind'}: ${text[i]}.`, vars: {}, ticket: { cells: text, tone: { now: [i], gone: range(i + 1, text.length) } }, turned: { cells: turned, tone: { now: [turned.length - 1] } } }
        }
        const odd = all(text).filter((i) => text[i] !== turned[i])
        yield { at: 'compare', say: odd.length ? `${text} and ${turned} are not the same. The ticket does not win.` : `Both texts are ${text}. The ticket wins.`, vars: {}, ticket: { cells: text, tone: { good: all(text).filter((i) => !odd.includes(i)), bad: odd } }, turned: { cells: turned, tone: { good: all(text).filter((i) => !odd.includes(i)), bad: odd } } }
        return !odd.length
      },
      code: {
        python: `
def does_it_win(ticket):
    text = str(ticket)                       #@ text
    turned = text[::-1]                      #@ turn
    return text == turned                    #@ compare
`,
        js: `
function doesItWin(ticket) {
  const text = String(ticket);               //@ text
  const turned = [...text].reverse().join("");   //@ turn
  return text === turned;                    //@ compare
}
`,
        java: `
class Solution {
  static boolean doesItWin(long ticket) {
    String text = String.valueOf(ticket);    //@ text
    String turned = new StringBuilder(text).reverse().toString();   //@ turn
    return text.equals(turned);              //@ compare
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool doesItWin(long long ticket) {
  string text = to_string(ticket);           //@ text
  string turned(text.rbegin(), text.rend()); //@ turn
  return text == turned;                     //@ compare
}
`,
      },
    },
    {
      id: 'turn-the-whole-number',
      name: 'Turn the whole number by calculation',
      time: 'O(d)', space: 'O(1)',
      cost: 'One division by 10 for each of the d digits. Only two numbers are kept, no text.',
      growth: false,
      idea: [
        'The remainder of a division by 10 is the last digit: 4774 leaves 4. The result without the remainder is the number without that digit: 477. So you can take a number apart from behind.',
        'To put a digit behind another number, multiply that number by 10 and add the digit. The 10 makes room for it: 47 becomes 470, and with a 7 it is 477. Do this until nothing is left, then compare with the ticket.',
      ],
      right: 'Each round moves exactly one digit, the last one of the rest, and puts it behind those that were moved before. So the last digit comes first and the first one last. When the rest is 0, all digits have been moved, and the new number is the ticket read from behind.',
      use: 'When the turned number itself is needed. Watch the size: turned around, a number can get too large for its type.',
      views: { rest: { type: 'row', label: 'ticket, the digits taken off are faint', index: false }, turned: { type: 'row', label: 'turned', index: false } },
      *steps({ ticket }) {
        let rest = ticket, turned = 0
        yield { at: 'begin', say: `Take ${ticket} apart from behind, digit by digit.`, vars: { rest, turned }, rest: left(ticket, rest), turned: strip(turned) }
        while (rest > 0) {
          const d = rest % 10, before = rest, old = turned
          turned = turned * 10 + d
          rest = Math.floor(rest / 10)
          yield { at: ['last', 'off'], say: `${before} divided by 10 leaves the digit ${d}. ${old ? `Put it behind the ${old}: ${old} · 10 + ${d} is ${turned}.` : d ? 'It is the first one of the turned number.' : 'A 0 at the very front counts for nothing.'}`, vars: { rest, turned }, rest: left(ticket, rest, { now: [String(before).length - 1] }), turned: strip(turned, turned ? { now: [String(turned).length - 1], kept: range(0, String(turned).length - 1) } : {}) }
        }
        const wins = turned === ticket
        yield { at: 'compare', say: wins ? `Nothing is left. Turned around it is ${turned} again, so the ticket wins.` : `Nothing is left. Turned around it is ${turned}, not ${ticket}. The ticket does not win.`, vars: { rest, turned }, rest: left(ticket, rest), turned: strip(turned, { [wins ? 'good' : 'bad']: turned ? all(turned) : [] }) }
        return wins
      },
      code: {
        python: `
def does_it_win(ticket):
    rest, turned = ticket, 0                 #@ begin
    while rest > 0:
        turned = turned * 10 + rest % 10     #@ last
        rest //= 10                          #@ off
    return turned == ticket                  #@ compare
`,
        js: `
function doesItWin(ticket) {
  let rest = ticket, turned = 0;             //@ begin
  while (rest > 0) {
    turned = turned * 10 + (rest % 10);      //@ last
    rest = Math.floor(rest / 10);            //@ off
  }
  return turned === ticket;                  //@ compare
}
`,
        java: `
class Solution {
  static boolean doesItWin(long ticket) {
    long rest = ticket, turned = 0;          //@ begin
    while (rest > 0) {
      turned = turned * 10 + rest % 10;      //@ last
      rest /= 10;                            //@ off
    }
    return turned == ticket;                 //@ compare
  }
}
`,
        cpp: `
bool doesItWin(long long ticket) {
  long long rest = ticket, turned = 0;       //@ begin
  while (rest > 0) {
    turned = turned * 10 + rest % 10;        //@ last
    rest /= 10;                              //@ off
  }
  return turned == ticket;                   //@ compare
}
`,
      },
    },
    {
      id: 'turn-the-back-half',
      name: 'Fold it in the middle, turn only the back half',
      time: 'O(d)', space: 'O(1)',
      cost: 'Half as many rounds as before. The turned part never has more than half of the digits and one more, so it always fits where the ticket fits.',
      growth: false,
      idea: [
        'Think of the number as a strip of paper that you fold in the middle. The back half comes to lie on the front half, turned around, and every digit lies on its partner. So move digits from the front part to the back part, but only up to the middle.',
        'Where is the middle? The front part gets shorter and the back part longer. As soon as the front part is no longer the larger number, the middle is reached. If the ticket has an odd number of digits, the middle digit has gone over too. It has no partner, so take it off the back part again.',
        'A number that ends in 0 is sorted out first: it would have to begin with 0.',
      ],
      right: [
        'With each move the front part gets one digit shorter and the back part one longer. The number with more digits is always the larger one, so the loop never stops before both are equally long. A winning ticket with an even number of digits has two equal parts then. With an odd number the parts are never equally long: the loop stops when the back part has one digit more, and that is the middle one.',
        'If the comparison says yes, every digit in front lies on an equal one, and that is what winning means. Only zeros at the end could deceive it, because a 0 at the front of the back part vanishes. They are answered before.',
      ],
      use: 'When the turned number could get too large, or when you want to see only half of the digits.',
      views: { front: { type: 'row', label: 'front part, the folded digits are faint', index: false }, back: { type: 'row', label: 'back part, turned around', index: false } },
      *steps({ ticket }) {
        const long = String(ticket).length
        if (ticket % 10 === 0) {
          yield { at: 'zero', say: ticket ? `${ticket} ends in 0, so it would have to begin with 0. No number does, the ticket does not win.` : 'The number 0 has a single digit, so it wins.', vars: {}, front: { cells: String(ticket), tone: { [ticket ? 'bad' : 'good']: [long - 1] } }, back: strip(0) }
          return ticket === 0
        }
        let front = ticket, turned = 0
        yield { at: ['zero', 'begin'], say: `${ticket} does not end in 0, so go on. At first all ${long > 1 ? `${long} digits are` : 'of it is'} in the front part.`, vars: { front, back: turned }, front: left(ticket, front), back: strip(turned) }
        while (front > turned) {
          const d = front % 10
          turned = turned * 10 + d
          front = Math.floor(front / 10)
          const more = front > turned
          yield { at: ['more', 'move'], say: `Fold the last digit, ${d}, over to the back part. ${more ? `The front part ${front} is still larger than ${turned}, so the middle is not reached.` : `The front part ${front ? `is ${front} now` : 'is empty now'}, no longer larger than ${turned}: this is the middle.`}`, vars: { front, back: turned }, front: left(ticket, front), back: strip(turned, { now: [String(turned).length - 1], kept: range(0, String(turned).length - 1) }) }
        }
        const middle = String(turned).length > (front ? String(front).length : 0), half = middle ? Math.floor(turned / 10) : turned, wins = front === half
        const length = front ? String(front).length : 0, fits = range(0, length).filter((i) => String(front)[i] === String(half)[i])
        if (middle && String(turned).length === length + 1) yield { at: 'compare', say: `The back part has one digit more. The ${turned % 10} at its end is the middle of the ticket. It has no partner and does not count.`, vars: { front, back: turned }, front: left(ticket, front), back: strip(turned, { pair: [length] }) }
        yield { at: 'compare', say: wins ? `${front ? `Front ${front} and back ${half} are equal, each digit lies on its partner.` : 'Nothing is left to compare, a single digit has no partner.'} The ticket wins.` : String(half).length > length ? `The middle was passed without a match: ${front || 'nothing'} in front, ${turned} at the back. The ticket does not win.` : `Front ${front} and back ${half} differ. The ticket does not win.`, vars: { front, back: turned }, front: left(ticket, front, { good: fits, bad: range(0, length).filter((i) => !fits.includes(i)) }), back: strip(turned, { good: fits, bad: wins ? [] : range(0, String(half).length).filter((i) => !fits.includes(i)), gone: wins && middle ? [length] : [] }) }
        return wins
      },
      code: {
        python: `
def does_it_win(ticket):
    if ticket % 10 == 0:                     #@ zero
        return ticket == 0
    front, back = ticket, 0                  #@ begin
    while front > back:                      #@ more
        back = back * 10 + front % 10        #@ move
        front //= 10                         #@ move
    return front == back or front == back // 10   #@ compare
`,
        js: `
function doesItWin(ticket) {
  if (ticket % 10 === 0) return ticket === 0;   //@ zero
  let front = ticket, back = 0;              //@ begin
  while (front > back) {                     //@ more
    back = back * 10 + (front % 10);         //@ move
    front = Math.floor(front / 10);          //@ move
  }
  return front === back || front === Math.floor(back / 10);   //@ compare
}
`,
        java: `
class Solution {
  static boolean doesItWin(long ticket) {
    if (ticket % 10 == 0) return ticket == 0;   //@ zero
    long front = ticket, back = 0;           //@ begin
    while (front > back) {                   //@ more
      back = back * 10 + front % 10;         //@ move
      front /= 10;                           //@ move
    }
    return front == back || front == back / 10;   //@ compare
  }
}
`,
        cpp: `
bool doesItWin(long long ticket) {
  if (ticket % 10 == 0) return ticket == 0;  //@ zero
  long long front = ticket, back = 0;        //@ begin
  while (front > back) {                     //@ more
    back = back * 10 + front % 10;           //@ move
    front /= 10;                             //@ move
  }
  return front == back || front == back / 10;   //@ compare
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only the first and the last digit',
      js: `
function doesItWin(ticket) {
  const text = String(ticket);
  return text[0] === text[text.length - 1];
}
`,
    },
    {
      name: 'Forgets that the middle digit has gone over too',
      js: `
function doesItWin(ticket) {
  if (ticket % 10 === 0) return ticket === 0;
  let front = ticket, back = 0;
  while (front > back) { back = back * 10 + (front % 10); front = Math.floor(front / 10); }
  return front === back;
}
`,
    },
    {
      name: 'Turns the back half without a look at zeros at the end',
      js: `
function doesItWin(ticket) {
  let front = ticket, back = 0;
  while (front > back) { back = back * 10 + (front % 10); front = Math.floor(front / 10); }
  return front === back || front === Math.floor(back / 10);
}
`,
    },
    {
      name: 'Turns the number with 32 bits',
      js: `
function doesItWin(ticket) {
  let rest = ticket, turned = 0;
  while (rest > 0) { turned = (turned * 10 + (rest % 10)) | 0; rest = Math.floor(rest / 10); }
  return turned === ticket;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the outer digits only', text: 'With 8358 the two 8 match, and yet the ticket loses: the 3 has a 5 as its partner. Every pair counts, up to the middle.', wrong: 'Compares only the first and the last digit', shows: { ticket: 8358 } },
    { title: 'Forgetting the middle digit', text: 'With 747 the 4 ends up in the back part, because the front part 74 was still larger than 7. Then 7 is compared with 74. Take the last digit off the back part and compare once more.', wrong: 'Forgets that the middle digit has gone over too', shows: { ticket: 747 } },
    { title: 'Zeros at the end', text: 'If a 0 is moved first, the back part is still 0 and the digit is lost. With 10 nothing is left in front and 1 at the back, and the comparison without the middle digit says yes by mistake. So answer numbers that end in 0 at once.', wrong: 'Turns the back half without a look at zeros at the end', shows: { ticket: 10 } },
    { title: 'A turned number that does not fit', text: 'The largest `int` in Java and C++ is 2,147,483,647. Turned around it would be 7,463,847,412, and that is too large for it. Use 64 bits, or turn only half of the digits.' },
  ],
  questions: [
    { q: 'Why does “front no longer larger” mean the middle?', a: 'Of two numbers the one with more digits is larger. As long as the front part has more digits, you are not in the middle yet. When both have equally many, they are equal for a winning ticket, and the loop ends as well.' },
    { q: 'How many such numbers are there?', a: 'Few. Of the 9,000 numbers with four digits 90 are palindromes: you can choose the first two digits, and the other two follow. With three digits there are 90 as well.' },
    { q: 'Is there anything they have in common?', a: 'Those with an even number of digits can all be divided by 11. 4774 is 11 · 434, and 8338 is 11 · 758. So 11 itself is the only prime number among them.' },
    { q: 'Can any number be made into a palindrome?', a: 'Turn it around and add both, and do that again with the sum: 57 + 75 is 132, and 132 + 231 is 363. Most numbers get there in a few rounds. For 196 nobody knows whether it ever does.' },
    { q: 'What about negative numbers?', a: 'There are none in this task. Usually they do not count, because the minus stands in front and nothing matches it at the end. Then the first line has to say no for every number below 0.' },
  ],
  related: ['is-a-sentence-a-palindrome', 'turn-the-bits-of-a-number', 'sum-of-digits-until-one-is-left'],
}
