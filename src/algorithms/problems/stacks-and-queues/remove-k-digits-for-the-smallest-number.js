const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const digitsOf = (n) => `${n} ${n === 1 ? 'digit' : 'digits'}`
const number = (text) => text.replace(/^0+/, '') || '0'
const short = (text) => (text.length > 14 ? `${text.slice(0, 13)}…` : text)

export default {
  rank: 251,
  title: 'Strike k digits for the smallest number',
  also: ['remove k digits', 'smallest number after removing digits', 'remove k digits for the smallest number'],
  level: 'medium',
  sections: ['greedy'],
  tags: ['monotonic stack', 'stack', 'greedy'],
  topics: ['stacks'],
  about: 'Take exactly k digits out of a long number, so that the digits that stay form the smallest number possible.',

  task: [
    'A row of magnetic digits hangs on a board and forms the number `digits`. You take away exactly `k` of them. The others move together and keep their order.',
    'Return the smallest number that can stay on the board. It is asked for as text, because it may be far too long for a number type, and without zeros at the front. If nothing stays, or only zeros, return "0".',
  ],
  call: {
    name: 'smallestNumber',
    takes: {
      digits: { type: 'string', label: 'Digits on the board', least: 1, upTo: 100000, most: 10, letters: '0-9', lettersSay: 'only digits from 0 to 9' },
      k: { type: 'int', label: 'Digits to take away k', min: 0, max: 100000, most: 10 },
    },
    gives: 'string',
    valid: ({ digits, k }) => (k > digits.length ? `Digits to take away k: there ${digits.length === 1 ? 'is only 1 digit' : `are only ${digits.length} digits`}, so k can be ${digits.length} at most.` : undefined),
  },
  examples: [
    { in: { digits: '41530726', k: 3 }, out: '10726', why: 'The 4, the 5 and the 3 go. Whoever takes the three largest digits away gets 41302, which is four times as much.' },
    { in: { digits: '30045', k: 1 }, out: '45', why: 'Without the 3 the board shows 0045. As a number that is 45.' },
    { in: { digits: '1234', k: 2 }, out: '12', why: 'Exactly two digits have to go. The last places are the best ones here, because the digits only rise.' },
    { in: { digits: '1132', k: 1 }, out: '112', why: 'Taking one of the two 1 away would bring the 3 to the second place: 132 is more than 112.' },
  ],
  limits: [
    { is: '1 to 100,000 digits', so: 'No number type holds that. The answer is put together as text, digit by digit.' },
    { is: 'k from 0 to the number of digits', so: 'With 50,000 of 100,000 digits, one search for each of them can take 3.7 billion looks.', met: ({ digits, k }) => k === 0 || k === digits.length },
    { is: 'The digits may begin with zeros', so: 'They count as digits that can be taken away, but they are not shown in the answer.', met: ({ digits }) => digits[0] === '0' },
  ],
  hints: [
    'All numbers that can stay have the same length. Which place decides first when you compare two of them?',
    'Take only one digit away. When does the number get smaller by that, and at which place does it help most?',
    'Read the digits from left to right. When a small digit comes, what would you like to do with the larger ones right before it?',
  ],
  asks: {
    views: { digits: { type: 'row', label: 'digits on the board' }, stays: { type: 'row', label: 'what stays', index: false } },
    *steps({ digits }) {
      const cells = [...digits]
      const draw = (say, out = [], tone = 'bad', result = '', look) => ({ say, digits: { cells, tone: { [tone]: out } }, stays: { cells: range(0, 5).map((i) => result[i] ?? null), tone: look ? { [look]: range(0, 5) } : {} } })
      yield draw('Eight digits on a board, and exactly three of them have to go. The number that stays should be as small as possible.')
      yield draw('Take 4, 1 and 5 away, and 30726 stays. The others keep their order, you may not sort them.', [0, 1, 2], 'gone', '30726')
      yield draw('Striking the three largest digits does not help much: 41302 begins with a 4.', [2, 5, 7], 'gone', '41302', 'bad')
      yield draw('Without the 4, the 5 and the 3 it is 10726. No choice leaves less.', [0, 2, 3], 'gone', '10726', 'good')
      yield draw('Return it as text. If zeros stood at the front, they would be left out.', [0, 2, 3], 'gone', '10726', 'good')
    },
  },
  cases: [
    { name: 'One digit, nothing to strike', in: { digits: '7', k: 0 } },
    { name: 'Everything has to go', in: { digits: '58', k: 2 } },
    { name: 'All digits equal', in: { digits: '3333', k: 2 } },
    { name: 'Falling all the way', in: { digits: '98765', k: 3 } },
    { name: 'Rising all the way', in: { digits: '1234567', k: 3 } },
    { name: 'Only zeros stay', in: { digits: '8000', k: 1 } },
    { name: 'Zeros in front from the beginning', in: { digits: '0071', k: 1 } },
    { name: 'A small digit comes too late', in: { digits: '456712', k: 2 } },
    { name: 'Equal digits before a larger one', in: { digits: '2253', k: 1 } },
    { name: 'One strike is left at the end', in: { digits: '21345', k: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => {
    const some = [...(n > 10 ? '0123456789' : r.pick(['0123456789', '123456789', '1239']))]
    return { digits: r.list(n, () => r.pick(some)).join(''), k: n > 10 ? n >> 3 : r.int(0, n) }
  },
  worst: (n) => ({ digits: '5'.repeat(n), k: n >> 1 }),

  approaches: [
    {
      id: 'one-strike-at-a-time',
      name: 'Find the best single strike, k times',
      time: 'O(n · k)', space: 'O(n)',
      cost: 'Each of the k rounds walks from the front until a digit falls, and closes the gap after the strike. If the digits hardly ever fall, that is the whole row each time.',
      idea: [
        'Think of one strike first. If you take a digit away, its right neighbour moves into its place. The number gets smaller only if that neighbour is smaller. And the further left this happens, the more it is worth.',
        'So strike the first digit that is larger than the one behind it. If there is none, the digits only rise or stay equal, and the last one is the right one to go. Then look at the new row and do it again, `k` times in all.',
      ],
      right: 'Up to the first fall the digits rise or stay equal. Striking one of them earlier brings an equal or a larger digit to its place, and striking one further right leaves the large digit where it is. So the first fall is the best single strike. It is also right when more are to follow: whoever has chosen k strikes without this one can swap one of theirs for it. The large digit makes room for a smaller one, and the number does not grow.',
      use: 'For numbers of a few hundred digits, or by hand. It is also the easiest way to explain the rule.',
      views: { digits: { type: 'row', label: 'digits on the board' } },
      *steps({ digits, k }) {
        const all = [...digits], stay = range(0, all.length), out = [], text = () => stay.map((i) => all[i]).join('')
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, digits: { cells: all, tone: { gone: out, ...tone } } })
        yield draw('begin', `${k ? `${digitsOf(k)} ${k === 1 ? 'has' : 'have'} to go, one in each round.` : 'Nothing has to go.'} We look for the first digit that is larger than the next one.`, { k })
        for (let round = 0; round < k; round++) {
          let i = 0
          while (i + 1 < stay.length && all[stay[i]] <= all[stay[i + 1]]) i++
          const at = stay[i], next = stay[i + 1], before = text()
          stay.splice(i, 1)
          yield draw(['search', 'strike'], next === undefined ? `${short(before)} does not fall anywhere, so the last digit goes, the ${all[at]}. ${stay.length ? `${short(text())} stays.` : 'Nothing stays.'}` : `In ${short(before)} the ${all[at]} is the first digit with a smaller one behind it, the ${all[next]}. Without it the number is ${short(text())}.`, { round, i }, { bad: [at], ...(next !== undefined && { good: [next] }), pair: stay.slice(0, i) })
          out.push(at)
        }
        const rest = text(), result = number(rest)
        yield draw('end', rest === result ? `All strikes are done. The board shows ${short(result)}.` : rest ? `All strikes are done. The board shows ${short(rest)}, which is the number ${short(result)}.` : 'The board is empty, so the answer is 0.', { k }, { good: stay })
        return result
      },
      code: {
        python: `
def smallest_number(digits, k):
    rest = list(digits)                            #@ begin
    for _ in range(k):
        i = 0
        while i + 1 < len(rest) and rest[i] <= rest[i + 1]:   #@ search
            i += 1                                 #@ search
        del rest[i]                                #@ strike
    return "".join(rest).lstrip("0") or "0"        #@ end
`,
        js: `
function smallestNumber(digits, k) {
  const rest = [...digits];                        //@ begin
  for (let round = 0; round < k; round++) {
    let i = 0;
    while (i + 1 < rest.length && rest[i] <= rest[i + 1]) {   //@ search
      i++;                                         //@ search
    }
    rest.splice(i, 1);                             //@ strike
  }
  return rest.join('').replace(/^0+/, '') || '0';  //@ end
}
`,
        java: `
class Solution {
  static String smallestNumber(String digits, int k) {
    StringBuilder rest = new StringBuilder(digits);   //@ begin
    for (int round = 0; round < k; round++) {
      int i = 0;
      while (i + 1 < rest.length() && rest.charAt(i) <= rest.charAt(i + 1)) {   //@ search
        i++;                                       //@ search
      }
      rest.deleteCharAt(i);                        //@ strike
    }
    int zeros = 0;
    while (zeros < rest.length() && rest.charAt(zeros) == '0') zeros++;   //@ end
    return zeros == rest.length() ? "0" : rest.substring(zeros);          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string smallestNumber(string digits, int k) {
  string rest = digits;                            //@ begin
  for (int round = 0; round < k; round++) {
    size_t i = 0;
    while (i + 1 < rest.size() && rest[i] <= rest[i + 1]) {   //@ search
      i++;                                         //@ search
    }
    rest.erase(i, 1);                              //@ strike
  }
  size_t first = rest.find_first_not_of('0');      //@ end
  return first == string::npos ? "0" : rest.substr(first);   //@ end
}
`,
      },
    },
    {
      id: 'choose-each-place',
      name: 'Choose the digit for each place',
      time: 'O(n · k)', space: 'O(n)',
      cost: 'For each of the n − k places up to k + 1 digits are compared. If all strikes are used early, little is left to choose.',
      idea: [
        'Turn it round and ask which digits stay. It is known how many: n − k. The first of them counts most, so it should be as small as possible.',
        'It cannot stand too far right, because enough digits have to follow it. That leaves the first k + 1 digits to choose from. Take the smallest, and of several equal ones the leftmost, so that more is left to choose from later.',
        'For the next place it is the same again, only that the choice begins behind the digit just taken. Its right end moves on by one.',
      ],
      right: 'Of two numbers with the same length the smaller one has the smaller digit at the first place where they differ. So the smallest digit for the first place beats all others, whatever follows. Among equal ones the leftmost leaves every digit that the others would leave, and some more. The same holds for each further place.',
      use: 'When few strikes are left compared to the length, or when the digits that stay are asked for with other rules, for example a certain digit that has to be among them.',
      views: { digits: { type: 'row', label: 'digits on the board' }, kept: { type: 'row', label: 'digits that stay', index: false } },
      *steps({ digits, k }) {
        const all = [...digits], n = all.length, keep = n - k, taken = []
        let from = 0
        const draw = (at, say, vars, tone = {}, span, good) => ({ at, say, vars, digits: { cells: all, span: span ? { choice: span } : {}, tone: { gone: range(0, from).filter((i) => !taken.includes(i)), kept: taken.slice(), ...tone } }, kept: { cells: range(0, keep).map((i) => (taken[i] === undefined ? null : all[taken[i]])), tone: good === undefined ? {} : { good: [good] } } })
        yield draw('begin', keep ? `${digitsOf(keep)} will stay. We choose them from left to right, because the first place counts most.` : 'No digit will stay, so there is nothing to choose.', { keep })
        for (let place = 0; place < keep; place++) {
          const last = k + place, start = from
          let best = from
          for (let i = from + 1; i <= last; i++) if (all[i] < all[best]) best = i
          const some = range(start, last + 1), after = keep - place - 1, twin = some.some((i) => i !== best && all[i] === all[best])
          const reason = after ? `${after === 1 ? 'One digit has' : `${after} digits have`} to follow, so ` : 'Now '
          const say = some.length === 1 ? `Place ${place}: every strike is used up, so the ${all[best]} stays.` : `Place ${place}: ${reason}it can be ${some.length > 6 ? `one of ${some.length} digits` : `${some.slice(0, -1).map((i) => all[i]).join(', ')} or ${all[last]}`}. The ${twin ? 'leftmost ' : ''}${all[best]} is the smallest.`
          taken.push(best)
          from = best + 1
          yield draw(some.length === 1 ? ['window', 'take'] : best === start ? ['window', 'choose', 'take'] : ['window', 'choose', 'lower', 'take'], say, { place, last }, { gone: range(0, start).filter((i) => !taken.includes(i)), pair: some.filter((i) => i !== best), good: [best], kept: taken.slice(0, -1) }, [start, last], place)
        }
        const rest = taken.map((i) => all[i]).join(''), result = number(rest)
        from = n
        yield draw('end', rest === result ? `All places are filled. The answer is ${short(result)}.` : rest ? `All places are filled with ${short(rest)}. That is the number ${short(result)}.` : 'Nothing stays, so the answer is 0.', { keep })
        return result
      },
      code: {
        python: `
def smallest_number(digits, k):
    keep = len(digits) - k                         #@ begin
    kept = []
    first = 0
    for place in range(keep):
        last = k + place                           #@ window
        best = first
        for i in range(first + 1, last + 1):       #@ choose
            if digits[i] < digits[best]:           #@ choose
                best = i                           #@ lower
        kept.append(digits[best])                  #@ take
        first = best + 1
    return "".join(kept).lstrip("0") or "0"        #@ end
`,
        js: `
function smallestNumber(digits, k) {
  const keep = digits.length - k;                  //@ begin
  let kept = '', first = 0;
  for (let place = 0; place < keep; place++) {
    const last = k + place;                        //@ window
    let best = first;
    for (let i = first + 1; i <= last; i++) {      //@ choose
      if (digits[i] < digits[best]) best = i;      //@ choose lower
    }
    kept += digits[best];                          //@ take
    first = best + 1;
  }
  return kept.replace(/^0+/, '') || '0';           //@ end
}
`,
        java: `
class Solution {
  static String smallestNumber(String digits, int k) {
    int keep = digits.length() - k, first = 0;     //@ begin
    StringBuilder kept = new StringBuilder();
    for (int place = 0; place < keep; place++) {
      int last = k + place, best = first;          //@ window
      for (int i = first + 1; i <= last; i++) {    //@ choose
        if (digits.charAt(i) < digits.charAt(best)) best = i;   //@ choose lower
      }
      kept.append(digits.charAt(best));            //@ take
      first = best + 1;
    }
    int zeros = 0;
    while (zeros < keep && kept.charAt(zeros) == '0') zeros++;   //@ end
    return zeros == keep ? "0" : kept.substring(zeros);          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string smallestNumber(string digits, int k) {
  int keep = digits.size() - k, first = 0;         //@ begin
  string kept;
  for (int place = 0; place < keep; place++) {
    int last = k + place, best = first;            //@ window
    for (int i = first + 1; i <= last; i++) {      //@ choose
      if (digits[i] < digits[best]) best = i;      //@ choose lower
    }
    kept += digits[best];                          //@ take
    first = best + 1;
  }
  size_t start = kept.find_first_not_of('0');      //@ end
  return start == string::npos ? "0" : kept.substr(start);   //@ end
}
`,
      },
    },
    {
      id: 'strike-what-stands-before',
      name: 'Let each small digit strike what stands before it',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each digit is written down once and struck at most once. So there are at most 2n moves, however large k is.',
      idea: [
        'Read the digits once and write down what stays so far. If the new digit is smaller than the last one written, strike that one: a smaller digit then moves into its place. Look at the new last one and do it again, until it is not larger or no strike is left. Then write the new digit down.',
        'Only the end of what is written is ever touched, so it is a stack: written on top, struck from the top.',
        'If strikes are left when the row is over, nothing falls any more. Then the last digits are the largest and have to go.',
      ],
      right: 'It makes the same strikes as the round by round way, always the first fall in the row that is left. But after a strike it need not begin at the front again: what is written rises or stays equal, so the next fall can only be at its end. Behind a digit that is not struck because no strike is left, everything just stays.',
      use: 'The usual way. The same loop solves “smallest word when each letter may be used once” and “largest number after k strikes” with small changes.',
      views: { digits: { type: 'row', label: 'digits on the board' }, kept: { type: 'row', label: 'written down, a stack with its top on the right', index: false } },
      *steps({ digits, k }) {
        const all = [...digits], kept = [], out = []
        let left = k
        const draw = (at, say, i, tone, chips = {}) => ({ at, say, vars: { left }, digits: { cells: all, at: i === undefined ? {} : { i }, tone: { gone: out.slice(), kept: kept.slice(), ...tone } }, kept: { cells: kept.map((j) => all[j]), tone: chips } })
        yield draw('begin', `Wanted is the smallest number, so small digits have to come to the front. Each may strike larger ones before it, ${k === 0 ? 'but no strike is given' : k === 1 ? 'one strike in all' : `${k} strikes in all`}.`)
        for (let i = 0; i < all.length; i++) {
          const x = all[i]
          let struck = 0
          while (left > 0 && kept.length && all[kept.at(-1)] > x) {
            const top = kept.at(-1)
            yield draw('strike', `${struck ? `The new last digit ${all[top]} is larger than ${x} as well` : `The ${x} is smaller than the ${all[top]} at the end`}. Strike the ${all[top]}, so that something smaller gets into its place.`, i, { now: [i], bad: [top] }, { bad: [kept.length - 1] })
            out.push(kept.pop())
            left--
            struck++
          }
          const top = kept.at(-1)
          const why = top === undefined ? (struck ? `Nothing stands before it any more. Write the ${x} down as the first digit.` : `The ${x} is the first digit, write it down.`) : all[top] > x ? `The ${all[top]} is larger than ${x}, but no strike is left. The ${x} has to go behind it.` : `The ${all[top]} at the end is ${all[top] === x ? 'equal, a strike would gain nothing' : `smaller, and striking it would bring the ${x} to its place`}. Write the ${x} behind it.`
          kept.push(i)
          yield draw('write', why, i, { now: [i] }, { now: [kept.length - 1] })
        }
        if (left) {
          const cut = kept.splice(kept.length - left)
          out.push(...cut)
          const many = cut.length
          yield draw('cut', `${many === 1 ? 'One strike is' : `${many} strikes are`} left, and nothing falls any more. The last ${many === 1 ? 'digit goes' : `${many} digits go`}.`, undefined, { bad: cut })
        }
        const rest = kept.map((j) => all[j]).join(''), result = number(rest)
        yield draw('end', rest === result ? `Every digit was read once. The answer is ${short(result)}.` : rest ? `${short(rest)} is written down. That is the number ${short(result)}.` : 'Nothing is written down, so the answer is 0.', undefined, { good: kept.slice() }, { good: range(0, kept.length) })
        return result
      },
      code: {
        python: `
def smallest_number(digits, k):
    kept = []                                      #@ begin
    left = k                                       #@ begin
    for digit in digits:
        while left > 0 and kept and kept[-1] > digit:   #@ strike
            kept.pop()                             #@ strike
            left -= 1                              #@ strike
        kept.append(digit)                         #@ write
    kept = kept[:len(kept) - left]                 #@ cut
    return "".join(kept).lstrip("0") or "0"        #@ end
`,
        js: `
function smallestNumber(digits, k) {
  const kept = [];                                 //@ begin
  let left = k;                                    //@ begin
  for (const digit of digits) {
    while (left > 0 && kept.length && kept.at(-1) > digit) {   //@ strike
      kept.pop();                                  //@ strike
      left--;                                      //@ strike
    }
    kept.push(digit);                              //@ write
  }
  kept.length -= left;                             //@ cut
  return kept.join('').replace(/^0+/, '') || '0';  //@ end
}
`,
        java: `
class Solution {
  static String smallestNumber(String digits, int k) {
    StringBuilder kept = new StringBuilder();      //@ begin
    int left = k;                                  //@ begin
    for (char digit : digits.toCharArray()) {
      while (left > 0 && kept.length() > 0 && kept.charAt(kept.length() - 1) > digit) {   //@ strike
        kept.setLength(kept.length() - 1);         //@ strike
        left--;                                    //@ strike
      }
      kept.append(digit);                          //@ write
    }
    kept.setLength(kept.length() - left);          //@ cut
    int zeros = 0;
    while (zeros < kept.length() && kept.charAt(zeros) == '0') zeros++;   //@ end
    return zeros == kept.length() ? "0" : kept.substring(zeros);          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string smallestNumber(string digits, int k) {
  string kept;                                     //@ begin
  int left = k;                                    //@ begin
  for (char digit : digits) {
    while (left > 0 && !kept.empty() && kept.back() > digit) {   //@ strike
      kept.pop_back();                             //@ strike
      left--;                                      //@ strike
    }
    kept.push_back(digit);                         //@ write
  }
  kept.resize(kept.size() - left);                 //@ cut
  size_t start = kept.find_first_not_of('0');      //@ end
  return start == string::npos ? "0" : kept.substr(start);   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Strikes the k largest digits',
      js: `
function smallestNumber(digits, k) {
  const order = [...digits].map((_, i) => i).sort((a, b) => digits[b] - digits[a] || a - b);
  const out = new Set(order.slice(0, k));
  return [...digits].filter((_, i) => !out.has(i)).join('').replace(/^0+/, '') || '0';
}
`,
    },
    {
      name: 'Leaves zeros at the front',
      js: `
function smallestNumber(digits, k) {
  const kept = [];
  for (const digit of digits) {
    while (k > 0 && kept.length && kept.at(-1) > digit) { kept.pop(); k--; }
    kept.push(digit);
  }
  kept.length -= k;
  return kept.join('') || '0';
}
`,
    },
    {
      name: 'Forgets the strikes that are left at the end',
      js: `
function smallestNumber(digits, k) {
  const kept = [];
  for (const digit of digits) {
    while (k > 0 && kept.length && kept.at(-1) > digit) { kept.pop(); k--; }
    kept.push(digit);
  }
  return kept.join('').replace(/^0+/, '') || '0';
}
`,
    },
    {
      name: 'Strikes an equal digit too',
      js: `
function smallestNumber(digits, k) {
  const kept = [];
  for (const digit of digits) {
    while (k > 0 && kept.length && kept.at(-1) >= digit) { kept.pop(); k--; }
    kept.push(digit);
  }
  kept.length -= k;
  return kept.join('').replace(/^0+/, '') || '0';
}
`,
    },
  ],
  mistakes: [
    { title: 'Going for the largest digits', text: 'A 9 at the far end costs little, a 4 at the very front costs a lot. The place of a digit counts more than its size.', wrong: 'Strikes the k largest digits', shows: { digits: '4129', k: 1 } },
    { title: 'Showing zeros at the front', text: 'When a digit before a zero is struck, zeros can come to the front. Take them off at the end, and give "0" if nothing is left after that.', wrong: 'Leaves zeros at the front', shows: { digits: '7013', k: 1 } },
    { title: 'Not using up all strikes', text: 'In a row that only rises, no digit strikes another one. Exactly k digits have to go all the same, and then it is the last ones.', wrong: 'Forgets the strikes that are left at the end', shows: { digits: '2468', k: 1 } },
    { title: 'Striking equal digits', text: 'If the new digit is equal, the place gets the same digit again. The strike is gone, and a larger digit further on stays because of that.', wrong: 'Strikes an equal digit too', shows: { digits: '6691', k: 1 } },
  ],
  questions: [
    { q: 'Why does the first place decide, and not the sum of the digits?', a: 'All results have the same length before zeros are left out. One less at a place is worth more than everything that can stand behind it: 2000 is more than 1999.' },
    { q: 'What must I change to get the largest number?', a: 'Turn the comparison: a new digit strikes the smaller ones before it. The strikes that are left at the end again take the last digits, because then the row only falls.' },
    { q: 'Why may the digits be compared as letters?', a: 'The signs for 0 to 9 stand one after the other in every common code, in this order. So “3” is smaller than “7” as a letter too. This holds for single digits only: as text, “10” comes before “9”.' },
    { q: 'What if I may strike at most k digits instead of exactly k?', a: 'Then it is still best to strike k of them. A number with fewer digits is never larger than the one it was made from, so another strike never does harm.' },
    { q: 'Can a zero be struck as well?', a: 'Yes, but it is worth it only at the end of the row, when strikes are left over. No digit is smaller than 0, so no digit ever pushes a zero out.' },
  ],
  related: ['next-larger-value-to-the-right', 'largest-rectangle-under-a-skyline', 'next-larger-value-in-a-ring'],
}
