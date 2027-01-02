const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const big = (n) => n.toLocaleString('en-US')
const prizesOf = (n) => `${n} ${n === 1 ? 'prize' : 'prizes'}`
const digitsOf = (ticket) => [...ticket].map(Number)
// What a piece says: does it divide the ticket, and if not, why
function verdict(ticket, text) {
  const whole = Number(ticket), piece = Number(text), lead = text.length > 1 && text[0] === '0' && piece ? `${text} is the number ${piece}. ` : ''
  if (!piece) return `${text} is 0, and nothing can be divided by 0. No prize.`
  const rest = whole % piece
  return `${lead}${big(whole)} ÷ ${piece} ${rest ? `leaves ${rest}. No prize.` : `is ${big(whole / piece)}, without a remainder. A prize.`}`
}

export default {
  rank: 4013,
  title: 'Pieces of a number that divide it',
  also: ['k-beauty of a number', 'substrings of length k that are divisors', 'digit windows and divisibility'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'sliding-window': 'fixed-size', numbers: 'digits' },
  tags: ['sliding window', 'digit by digit', 'remainders'],
  topics: ['arrays'],
  about: 'Cut every k neighbouring digits out of a number and count how many of these pieces divide the whole number.',

  task: [
    'At a fair every ticket has a long number. You get it as a text of digits, `ticket`. The rule for the prizes hangs on the wall: look at every `k` digits that stand side by side, and read them as a number. For each piece that divides the whole ticket without a remainder there is one prize.',
    'A piece may begin with zeros, 03 is the number 3. A piece that is 0 never brings a prize, because nothing can be divided by 0. If the same piece stands at two places, it counts at both.',
    'Return the number of prizes.',
  ],
  call: {
    name: 'countPrizes',
    takes: {
      ticket: { type: 'string', label: 'Number of the ticket', letters: '0-9', lettersSay: 'only digits from 0 to 9', least: 1, upTo: 15, most: 10 },
      k: { type: 'int', label: 'Digits in a piece k', min: 1, max: 15, most: 10 },
    },
    gives: 'int',
    valid: ({ ticket, k }) => (ticket[0] === '0' ? 'Number of the ticket: the first digit is not 0.' : k > ticket.length ? `Digits in a piece k: this ticket has only ${ticket.length} ${ticket.length === 1 ? 'digit' : 'digits'}.` : undefined),
  },
  examples: [
    { in: { ticket: '20310020', k: 2 }, out: 4, why: 'The pieces are 20, 03, 31, 10, 00, 02 and 20. The ticket can be divided by 20, by 10 and by 2, and 20 counts twice. 3 and 31 leave a remainder, and 00 brings nothing.' },
    { in: { ticket: '636', k: 1 }, out: 3, why: '636 = 6 · 106 = 3 · 212. All three digits divide it.' },
    { in: { ticket: '9174', k: 4 }, out: 1, why: 'The only piece with four digits is the ticket itself, and every number divides itself.' },
  ],
  limits: [
    { is: '1 to 15 digits, the first one is never a zero', so: 'The number can be as large as 999,999,999,999,999. That is too much for 32 bits, so take a type with 64 bits in Java and C++.' },
    { is: 'k from 1 to the number of digits', so: 'There are 15 pieces at most, so any way to cut them is quick enough.' },
  ],
  hints: [
    'How many pieces of two digits does a number with six digits have? Write them down for 128,064.',
    'The next piece has lost one digit on the left and got one on the right. How do you get from 28 to 80 with a remainder, a multiplication and an addition?',
  ],
  asks: {
    views: { digits: { type: 'row', label: 'ticket' } },
    *steps({ ticket }) {
      const digits = digitsOf(ticket), draw = (say, tone = {}, piece) => ({ say, digits: { cells: digits, tone, span: piece ? { piece } : {} } })
      yield draw('The ticket 20,310,020 has eight digits. Each two neighbours are a piece.')
      yield draw('The first piece is 20. The ticket is 20 · 1,015,501, so there is a prize.', { good: [0, 1] }, [0, 1])
      yield draw('The next one begins one digit later. 03 is 3, and that leaves a remainder of 2.', { bad: [1, 2] }, [1, 2])
      yield draw('Here stands 00. Nothing can be divided by 0, so there is no prize.', { bad: [4, 5] }, [4, 5])
      yield draw('20 comes again at the end. It counts once more, because it stands at another place.', { good: [6, 7] }, [6, 7])
      yield draw('20, 10, 02 and 20 bring a prize. Return 4.')
    },
  },
  hidden: [
    { name: 'One digit', in: { ticket: '7', k: 1 }, breaks: 'A loop that ends before the last piece. Here the first piece is the last one, and 7 divides 7.', catches: ['Leaves out the last piece'] },
    { name: 'The whole ticket', in: { ticket: '52', k: 2 }, breaks: 'Counting shorter pieces as well. Only 52 has two digits, although 2 is a divisor too.', catches: ['Counts shorter pieces too', 'Leaves out the last piece'] },
    { name: 'Zeros inside', in: { ticket: '1004', k: 1 }, breaks: 'Dividing by 0. In Python, Java and C++ that ends the program, and in JavaScript it gives no usable result.', catches: ['Gives a prize for 0'] },
    { name: 'A zero in front', in: { ticket: '6048', k: 2 }, breaks: 'Skipping a piece because it begins with 0. 04 is the number 4, and 6,048 is 4 · 1,512.', catches: ['Skips pieces with a zero in front'] },
    { name: 'Two zeros in front', in: { ticket: '9009', k: 3 }, breaks: 'Skipping every piece with a zero in front. 009 is the number 9, and 9,009 is 9 · 1,001.', catches: ['Skips pieces with a zero in front'] },
    { name: 'Five times the same', in: { ticket: '44444', k: 1 }, breaks: 'Collecting the pieces in a set. The 4 stands at five places, and each of them brings a prize.', catches: ['Counts equal pieces once'] },
    { name: 'Across the cut', in: { ticket: '1248', k: 2 }, breaks: 'Moving on by two digits. 12 and 48 are found that way, but 24 is missed.', catches: ['Cuts into blocks'] },
    { name: 'No prize at all', in: { ticket: '9787', k: 2 }, breaks: 'Starting the count at 1, because every number divides itself. The ticket itself is no piece here.' },
    { name: 'The longest ticket', in: { ticket: '999999999999999', k: 15 }, breaks: 'Keeping the ticket or a piece in 32 bits. Both have 15 digits here.', catches: ['Leaves out the last piece'] },
    { name: 'Fifteen digits, pieces of nine', in: { ticket: '400000400000000', k: 9 }, breaks: 'Keeping the ticket in 32 bits. All seven pieces divide it, and five of them have zeros in front.', catches: ['Skips pieces with a zero in front', 'Cuts into blocks'] },
    { name: 'A one and many zeros', in: { ticket: '100000000000000', k: 3 }, breaks: 'Giving a prize for 000. Only the very first piece, 100, is more than 0.', catches: ['Gives a prize for 0'] },
  ],
  random: (r, n = r.int(1, 8)) => { const size = Math.min(n, 15), digits = r.list(size, (i) => (i ? r.pick([0, 0, 1, 2, 2, 3, 4, 5, 6, 8]) : r.int(1, 9))); return { ticket: digits.join(''), k: r.int(1, Math.min(size, 3)) } },

  approaches: [
    {
      id: 'cut-the-text',
      name: 'Cut the pieces out of the text',
      time: 'O(d · k)', space: 'O(d)', growth: false,
      cost: 'A ticket with d digits has d − k + 1 pieces, and k digits are read for each. With 15 digits that is never more than 64 digits in all.',
      idea: [
        'A piece is a part of the text: begin at each place from which `k` digits are left, cut them out and turn them into a number. Do the same once with the whole ticket.',
        'If this number is not 0, look at the remainder of the ticket divided by it. A remainder of 0 means a prize.',
      ],
      right: 'The pieces begin at the places 0 to d − `k`, and each of these places is used once. So a piece that occurs twice is also counted twice. Zeros in front vanish by themselves when the text becomes a number.',
      use: 'The easiest way to read, and quick enough here. It works for codes with letters too, if something else than dividing is asked.',
      views: { digits: { type: 'row', label: 'ticket' } },
      *steps({ ticket, k }) {
        const digits = digitsOf(ticket), d = ticket.length, whole = Number(ticket)
        let prizes = 0
        yield { at: 'begin', say: `The ticket has ${d} ${d === 1 ? 'digit' : 'digits'}. With k = ${k} that makes ${d - k + 1} ${d === k ? 'piece' : 'pieces'}.`, vars: { k, prizes }, digits: { cells: digits } }
        for (let i = 0; i + k <= d; i++) {
          const part = ticket.slice(i, i + k), piece = Number(part), good = piece > 0 && whole % piece === 0
          if (good) prizes++
          yield { at: ['cut', ...(good ? ['prize'] : [])], say: verdict(ticket, part), vars: { k, prizes }, digits: { cells: digits, span: { piece: [i, i + k - 1] }, tone: { [good ? 'good' : 'bad']: range(i, i + k) } } }
        }
        yield { at: 'end', say: `All pieces are checked: ${prizesOf(prizes)}.`, vars: { k, prizes }, digits: { cells: digits } }
        return prizes
      },
      code: {
        python: `
def count_prizes(ticket, k):
    whole, prizes = int(ticket), 0               #@ begin
    for i in range(len(ticket) - k + 1):
        piece = int(ticket[i:i + k])             #@ cut
        if piece > 0 and whole % piece == 0:     #@ cut
            prizes += 1                          #@ prize
    return prizes                                #@ end
`,
        js: `
function countPrizes(ticket, k) {
  const whole = Number(ticket);                      //@ begin
  let prizes = 0;                                    //@ begin
  for (let i = 0; i + k <= ticket.length; i++) {
    const piece = Number(ticket.slice(i, i + k));    //@ cut
    if (piece > 0 && whole % piece === 0) {          //@ cut
      prizes++;                                      //@ prize
    }
  }
  return prizes;                                     //@ end
}
`,
        java: `
class Solution {
  static int countPrizes(String ticket, int k) {
    long whole = Long.parseLong(ticket);             //@ begin
    int prizes = 0;                                  //@ begin
    for (int i = 0; i + k <= ticket.length(); i++) {
      long piece = Long.parseLong(ticket.substring(i, i + k));   //@ cut
      if (piece > 0 && whole % piece == 0) {         //@ cut
        prizes++;                                    //@ prize
      }
    }
    return prizes;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int countPrizes(const string& ticket, int k) {
  long long whole = stoll(ticket);                   //@ begin
  int prizes = 0, digits = ticket.size();            //@ begin
  for (int i = 0; i + k <= digits; i++) {
    long long piece = stoll(ticket.substr(i, k));    //@ cut
    if (piece > 0 && whole % piece == 0) {           //@ cut
      prizes++;                                      //@ prize
    }
  }
  return prizes;                                     //@ end
}
`,
      },
    },
    {
      id: 'carry-the-piece',
      name: 'Carry the piece along, digit by digit',
      time: 'O(d)', space: 'O(1)', growth: false,
      cost: 'Each digit takes one remainder, one multiplication and one addition, however long the pieces are. For the longest ticket these are 15 rounds.',
      idea: [
        'Two pieces side by side share all digits but two. So make the next one from the last one: take off its first digit, move the others one place to the left and put the new digit behind them.',
        'With numbers that is: the remainder by a 1 with `k − 1` zeros, times 10, plus the new digit. From 31 you get 1, then 10, and with the 0 behind it the next piece is 10.',
        'The first `k − 1` digits do not make a full piece yet, so nothing is checked there.',
      ],
      right: 'The remainder by a 1 with `k − 1` zeros keeps exactly the last `k − 1` digits. After the new digit has come, `piece` holds the last `k` digits that were read. So after each digit from the `k`-th on it is the piece that ends there, and every piece ends at exactly one digit.',
      use: 'When the number is very long, or its digits arrive one after the other. The same step carries the fingerprint of a text along.',
      views: { digits: { type: 'row', label: 'ticket' } },
      *steps({ ticket, k }) {
        const digits = digitsOf(ticket), whole = Number(ticket), power = 10 ** (k - 1)
        let prizes = 0, piece = 0
        yield { at: 'begin', say: k === 1 ? 'With k = 1 nothing is kept of the last piece. Each digit is a piece of its own.' : `The remainder by ${big(power)} keeps the last ${k === 2 ? 'digit' : `${k - 1} digits`} of a piece.`, vars: { power, piece, prizes }, digits: { cells: digits } }
        for (let i = 0; i < digits.length; i++) {
          const kept = piece % power, full = i >= k - 1, from = Math.max(0, i - k + 1)
          piece = kept * 10 + digits[i]
          const good = full && piece > 0 && whole % piece === 0
          if (good) prizes++
          const made = i && k > 1 ? `${kept} · 10 + ${digits[i]} = ${piece}. ` : `${digits[i]} comes in. `
          const told = !full ? `${i + 1} of ${k} digits, not a full piece yet.` : !piece ? 'Nothing can be divided by 0.' : whole % piece ? `It leaves a remainder of ${whole % piece}.` : 'It divides the ticket. A prize.'
          yield { at: ['come', ...(full ? ['check'] : []), ...(good ? ['prize'] : [])], say: made + told, vars: { power, piece, prizes }, digits: { cells: digits, span: { piece: [from, i] }, tone: { gone: range(0, from), ...(full ? { [good ? 'good' : 'bad']: range(from, i + 1) } : { now: range(from, i + 1) }) } } }
        }
        yield { at: 'end', say: `The last digit was read. That makes ${prizesOf(prizes)}.`, vars: { power, piece, prizes }, digits: { cells: digits } }
        return prizes
      },
      code: {
        python: `
def count_prizes(ticket, k):
    whole, power = int(ticket), 10 ** (k - 1)    #@ begin
    piece = prizes = 0                           #@ begin
    for i, digit in enumerate(ticket):
        piece = piece % power * 10 + int(digit)  #@ come
        if i >= k - 1:
            if piece > 0 and whole % piece == 0:   #@ check
                prizes += 1                      #@ prize
    return prizes                                #@ end
`,
        js: `
function countPrizes(ticket, k) {
  const whole = Number(ticket), power = 10 ** (k - 1);   //@ begin
  let piece = 0, prizes = 0;                         //@ begin
  for (let i = 0; i < ticket.length; i++) {
    piece = (piece % power) * 10 + Number(ticket[i]);  //@ come
    if (i >= k - 1) {
      if (piece > 0 && whole % piece === 0) {        //@ check
        prizes++;                                    //@ prize
      }
    }
  }
  return prizes;                                     //@ end
}
`,
        java: `
class Solution {
  static int countPrizes(String ticket, int k) {
    long whole = Long.parseLong(ticket), power = 1, piece = 0;   //@ begin
    for (int i = 1; i < k; i++) power *= 10;         //@ begin
    int prizes = 0;                                  //@ begin
    for (int i = 0; i < ticket.length(); i++) {
      piece = piece % power * 10 + (ticket.charAt(i) - '0');   //@ come
      if (i >= k - 1) {
        if (piece > 0 && whole % piece == 0) {       //@ check
          prizes++;                                  //@ prize
        }
      }
    }
    return prizes;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int countPrizes(const string& ticket, int k) {
  long long whole = stoll(ticket), power = 1, piece = 0;   //@ begin
  for (int i = 1; i < k; i++) power *= 10;           //@ begin
  int prizes = 0, digits = ticket.size();            //@ begin
  for (int i = 0; i < digits; i++) {
    piece = piece % power * 10 + (ticket[i] - '0');  //@ come
    if (i >= k - 1) {
      if (piece > 0 && whole % piece == 0) {         //@ check
        prizes++;                                    //@ prize
      }
    }
  }
  return prizes;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives a prize for 0',
      js: `
function countPrizes(ticket, k) {
  const text = ticket;
  let prizes = 0;
  for (let i = 0; i + k <= text.length; i++) {
    if (!(ticket % Number(text.slice(i, i + k)))) prizes++;
  }
  return prizes;
}
`,
    },
    {
      name: 'Counts equal pieces once',
      js: `
function countPrizes(ticket, k) {
  const text = ticket, pieces = new Set();
  for (let i = 0; i + k <= text.length; i++) pieces.add(Number(text.slice(i, i + k)));
  return [...pieces].filter((piece) => piece > 0 && ticket % piece === 0).length;
}
`,
    },
    {
      name: 'Leaves out the last piece',
      js: `
function countPrizes(ticket, k) {
  const text = ticket;
  let prizes = 0;
  for (let i = 0; i + k < text.length; i++) {
    const piece = Number(text.slice(i, i + k));
    if (piece > 0 && ticket % piece === 0) prizes++;
  }
  return prizes;
}
`,
    },
    {
      name: 'Skips pieces with a zero in front',
      js: `
function countPrizes(ticket, k) {
  const text = ticket;
  let prizes = 0;
  for (let i = 0; i + k <= text.length; i++) {
    if (text[i] !== '0' && ticket % Number(text.slice(i, i + k)) === 0) prizes++;
  }
  return prizes;
}
`,
    },
    {
      name: 'Cuts into blocks',
      js: `
function countPrizes(ticket, k) {
  const text = ticket;
  let prizes = 0;
  for (let i = 0; i + k <= text.length; i += k) {
    const piece = Number(text.slice(i, i + k));
    if (piece > 0 && ticket % piece === 0) prizes++;
  }
  return prizes;
}
`,
    },
    {
      name: 'Counts shorter pieces too',
      js: `
function countPrizes(ticket, k) {
  const text = ticket;
  let prizes = 0;
  for (let size = 1; size <= k; size++) {
    for (let i = 0; i + size <= text.length; i++) {
      const piece = Number(text.slice(i, i + size));
      if (piece > 0 && ticket % piece === 0) prizes++;
    }
  }
  return prizes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing by 0', text: 'A piece can consist of zeros only. Ask for that first, and only then for the remainder. In JavaScript such a remainder is no number at all and counts as false, so a short test like `!(a % b)` gives a prize by mistake.', wrong: 'Gives a prize for 0', shows: { ticket: '1004', k: 1 } },
    { title: 'Moving on by a whole piece', text: 'The pieces overlap. After one is checked, the next begins only one digit further, not behind it.', wrong: 'Cuts into blocks', shows: { ticket: '1248', k: 2 } },
    { title: 'Throwing out zeros in front', text: 'The task says what 009 means: 9. As soon as the piece is a number, 009 and 9 are the same, so there is nothing to throw out.', wrong: 'Skips pieces with a zero in front', shows: { ticket: '9009', k: 3 } },
  ],
  questions: [
    { q: 'What if the ticket were given as a number and not as a text?', a: 'Then cut from the right. The remainder by a 1 with k zeros is the last piece. Divide by 10 and drop what is behind the point, and the same remainder shows the piece one place further left. Stop when fewer than k digits are left.' },
    { q: 'What if the ticket had a thousand digits?', a: 'Then no number type holds it. Keep the ticket as a text and work out its remainder for each piece digit by digit: remainder times 10 plus the next digit, and the remainder of that again. That takes a thousand steps for each piece.' },
    { q: 'Why are there at most 15 digits?', a: 'Because JavaScript stores every number as a floating-point one. Whole numbers are exact there up to about 9,007,000,000,000,000, which has 16 digits. With 15 digits a remainder is right in all four languages.' },
  ],
  related: ['all-divisors-of-a-number', 'fingerprint-of-a-text', 'largest-sum-of-k-neighbours', 'most-vowels-in-a-window'],
}
