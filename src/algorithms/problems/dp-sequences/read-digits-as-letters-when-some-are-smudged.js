const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const MOD = 1000000007
const DIGITS = range(0, 10).map(String)
// The letters in a board: the row is the first digit of the number, the column the last one.
const BOARD = [['', ...'abcdefghi'], [...'jklmnopqrs'], [...'tuvwxyz']]
const fits = (sign, digit) => sign === '*' || sign === `${digit}`
const lonely = (sign) => range(1, 10).filter((d) => fits(sign, d)).map((d) => [0, d])
const paired = (first, sign) => [1, 2].filter((t) => first && fits(first, t)).flatMap((t) => range(0, t === 1 ? 10 : 7).filter((d) => fits(sign, d)).map((d) => [t, d]))
const readings = (row) => {
  let before = 0, ways = 1
  for (let i = 0; i < row.length; i++) [before, ways] = [ways, lonely(row[i]).length * ways + paired(row[i - 1], row[i]).length * before]
  return ways
}
const cuts = (row) => (row ? [1, 2].filter((n) => row.length >= n && row[0] !== '0' && Number(row.slice(0, n)) <= 26).flatMap((n) => cuts(row.slice(n)).map((rest) => 'abcdefghijklmnopqrstuvwxyz'[row.slice(0, n) - 1] + rest)) : [''])

export default {
  rank: 19022,
  title: 'Read digits as letters when some are smudged',
  also: ['decode ways with wildcards', 'decode a number string with stars'],
  level: 'medium',
  sections: ['strings'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'counting', 'remainders'],
  topics: [],
  about: 'A secret note got wet, and some of its digits can’t be read any more. How many different messages could it have been?',

  task: [
    'Two friends write secret notes. They replace each letter by its number, 1 for a, 2 for b and so on up to 26 for z, and write all numbers one behind the other without gaps. So “cab” becomes 312.',
    'One note fell into a puddle. `row` shows what is left of it: a digit where it can still be read, and a star `*` for each smudged one. A star can have been any digit from 0 to 9.',
    'Return how many different messages could have stood on the note. A message is any row of letters, it does not have to make sense. If no message fits, return 0. The number can get huge, so return its remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'countMessages',
    takes: { row: { type: 'string', label: 'Digits and stars', least: 1, upTo: 100000, most: 5, letters: '0-9*', lettersSay: 'only digits and stars' } },
    gives: 'int',
  },
  examples: [
    { in: { row: '2*1' }, out: 18, why: 'With three letters the star is one of 1 to 9, as in b, e, a. That gives 9 messages. 2* can be 20 to 26 with an a behind it, 7 more. And behind a b, *1 can be 11 or 21, 2 more.' },
    { in: { row: '1*0' }, out: 2, why: 'No letter has the number 0, so the 0 ends a 10 or a 20. The messages are aj and at.' },
    { in: { row: '3*' }, out: 9, why: '3 is always c, because 30 is too large. The star alone is one of the letters a to i.' },
  ],
  limits: [
    { is: 'The row has 1 to 100,000 signs', so: 'Each star stands for ten digits. Filling them in one by one is hopeless from about ten stars on.' },
    { is: 'The count is given as a remainder', so: 'One step multiplies a remainder by up to 17. That goes beyond 32 bits, so Java and C++ need a `long` for it.', met: ({ row }) => row.length > 1000 },
  ],
  hints: [
    'Solve it for a note without stars first. The last letter took one digit or two. What does that leave?',
    'Now let the last sign be a star. How many letters can it stand for on its own? And how many two-digit numbers from 10 to 26 fit if the sign in front of it is a 1, a 2, another digit or a star?',
    'So the count for the first k signs is made of the counts for k - 1 and k - 2 signs, each multiplied by a number of letters.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'what is left of the note', index: false }, letters: { type: 'grid', look: 'map', label: 'the letters 1 to 26, last digit above' } },
    *steps({ row }) {
      const draw = (say, tone = {}, board = {}) => ({ say, row: { cells: row, tone }, letters: { rows: BOARD, top: DIGITS, tone: board } })
      yield draw('a is 1, i is 9, j is 10 and z is 26. In the board each letter stands below its last digit.')
      yield draw('The middle digit of this note is smudged. It can have been any digit from 0 to 9.', { now: [1] })
      yield draw('2, 5, 1 is one possible note: the letters b, e, a.', { good: [0, 1, 2] }, { good: [[0, 2], [0, 5], [0, 1]] })
      yield draw('25, 1 is another message for the same digits: y, a. Both count.', { pair: [0, 1], good: [2] }, { pair: [[2, 5]], good: [[0, 1]] })
      yield draw('A 0 alone is no letter. 2, 0, 1 is not possible, but 20, 1 is: t, a.', { bad: [1] }, { bad: [[0, 0]], good: [[2, 0], [0, 1]] })
      yield draw('Numbers above 26 are no letters either, so 2 and 9 never belong together.', { bad: [0, 1] })
      yield draw('All in all 18 different messages fit. Return 18.', { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'One clear digit', in: { row: '8' }, breaks: 'Looking at the sign in front of the first one. There is none, and the 8 can only be an h.' },
    { name: 'Only a zero', in: { row: '0' }, breaks: 'Giving every digit a letter. 0 has none, so no message fits.' },
    { name: 'A star and then a zero', in: { row: '4*0' }, breaks: 'Taking the star for ten digits whatever comes behind it. Only 10 and 20 work, and the 4 stays alone.' },
    { name: 'The end of the alphabet', in: { row: '526' }, breaks: 'Stopping at 25. The last letter has the number 26, so besides e, b, f there is e, z.' },
    { name: 'A star in the end', in: { row: '52*' }, breaks: 'Counting 27, 28 and 29 as letters. Behind the 5 there are 9 ways to read 2 and a star apart and 7 to read them together.', catches: ['Goes on up to 29', 'Says a star is never 0'] },
    { name: 'A star before a large digit', in: { row: '*8' }, breaks: 'Counting 28 as well. 18 is a letter, 28 is none, and 9 times the two are read apart.', catches: ['Goes on up to 29', 'Reads 05 as a 5', 'Lets a star alone be 0'] },
    { name: 'Two stars side by side', in: { row: '3**' }, breaks: 'Starting at 11 or ending at 29. Two stars together are 10 to 26, which makes 17 letters.', catches: ['Goes on up to 29', 'Says a star is never 0', 'Reads 05 as a 5'] },
    { name: 'A star that has to be 0 or not', in: { row: '71*9' }, breaks: 'Forgetting that a star can be 0. 7, 10, 9 is a message too.', catches: ['Says a star is never 0', 'Lets a star alone be 0'] },
    { name: 'Two zeros', in: { row: '1*00' }, breaks: 'Going on after a dead end. No letter ends with two zeros, so the count is 0 from there on.' },
    { name: 'Twelve stars', make: () => ({ row: '*'.repeat(12) }), breaks: 'Multiplying in 32 bits, and filling in the stars one by one. There are a million million notes.', catches: ['fill-in-the-stars', 'Multiplies in 32 bits'] },
    { name: 'Largest size, only stars', size: 100000, make: (r, n) => ({ row: '*'.repeat(n) }), breaks: 'Filling in stars, and products beyond 32 bits at almost every step.', catches: ['fill-in-the-stars', 'Multiplies in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Mixing up one of the pairs of digit and star. All of them occur here thousands of times.', catches: ['fill-in-the-stars', 'Goes on up to 29', 'Says a star is never 0', 'Reads 05 as a 5', 'Lets a star alone be 0'] },
    { name: 'Largest size, nothing smudged', size: 100000, make: (r, n) => ({ row: '1'.repeat(n) }), breaks: 'A function that calls itself for each letter. It gets 100,000 calls deep, even without a single star.' },
    { name: 'Largest size, a zero too many', size: 100000, make: (r, n) => ({ row: `${'1*'.repeat(n >> 1).slice(0, n - 2)}00` }), want: () => 0, breaks: 'Losing a 0 on the way. The last two digits allow no message at all.', catches: ['fill-in-the-stars'] },
  ],
  random: (r, n = null) => {
    if (!n) { let stars = 0; return { row: Array.from({ length: r.int(1, 5) }, () => (r.chance(0.5) && stars++ < 3 ? '*' : r.pick([...'0112234679']))).join('') } }
    let row = ''
    while (row.length < n) row += r.pick(['1', '2', '*', '**', '3', '5', '9', '10', '20', '*0', '1*', '2*', '*7'])
    return { row: `${row.slice(0, n - 1)}4` }
  },
  // Always two stars: the first way has 10 to the power of the stars in its time, and the growth with n is the same for all.
  worst: (n) => ({ row: `${'12'.repeat(n).slice(0, Math.max(0, n - 2))}**`.slice(-n) }),

  approaches: [
    {
      id: 'fill-in-the-stars',
      name: 'Fill in the stars one by one',
      time: 'O(10ˢ · n)', space: 'O(n + s)',
      cost: 'With s stars there are 10 to the power of s notes, and each of them is read once. Six stars already make a million notes.',
      idea: [
        'Take the first star and put in each digit from 0 to 9. Go on like that until no star is left. Each time you have a clear note.',
        'For a clear note the messages are easy to count: the last letter took one digit or two. So the count for the first k digits is the sum of two older counts, as long as the last digit is no 0 and the last two are 10 to 26.',
      ],
      right: 'A message fits if its own numbers, written one behind the other, agree with the row everywhere except at the stars. These numbers make exactly one clear note, so the message is counted at that note and at no other. Adding up over all notes counts each message once.',
      use: 'To test the other ways on short rows with few stars.',
      views: { note: { type: 'row', label: 'one possible note', index: false }, counts: { type: 'row', label: 'messages for each note' } },
      *steps({ row }) {
        const stars = [...row].filter((c) => c === '*').length, notes = []
        const fill = (rest) => (rest.includes('*') ? DIGITS.forEach((d) => fill(rest.replace('*', d))) : notes.push(rest))
        fill(row)
        const star = row.indexOf('*')
        // With several stars ten notes at a time are shown together.
        const groups = range(0, Math.ceil(notes.length / 10)).map((g) => notes.slice(10 * g, 10 * g + 10)), counts = []
        let total = 0
        yield { at: [], say: stars ? `${many(stars, 'star')}, so there are ${notes.length} possible notes. Read each of them.` : 'No star is there, so there is only this one note.', vars: {}, note: { cells: row, tone: { now: range(0, row.length).filter((i) => row[i] === '*') } }, counts: { cells: [''] } }
        if (groups.length === 1) {
          for (const note of notes) {
            const found = cuts(note)
            counts.push(found.length)
            total += found.length
            const said = found.length ? `${found.slice(0, 4).join(', ')}${found.length > 4 ? ` and ${found.length - 4} more` : ''}` : 'no message'
            yield { at: ['fill', 'read'].slice(stars ? 0 : 1), say: `${note} is ${said}. That makes ${total} so far.`, vars: {}, note: { cells: note, tone: { now: star < 0 ? [] : [star] } }, counts: { cells: [...counts], tone: { now: [counts.length - 1] } } }
          }
        } else {
          for (const [g, group] of groups.entries()) {
            const sum = group.reduce((s, note) => s + cuts(note).length, 0)
            total += sum
            if (g < 12) yield { at: ['fill', 'read'], say: `The notes ${group[0]} to ${group[9]} have ${many(sum, 'message')} together. That makes ${total} so far.`, vars: {}, note: { cells: group[0] }, counts: { cells: group.map((note) => cuts(note).length) } }
          }
        }
        yield { at: [], say: `${notes.length === 1 ? 'The note is' : 'All notes are'} read. Together that makes ${many(total, 'message')}.`, vars: {}, note: { cells: row }, counts: groups.length === 1 ? { cells: counts, tone: { good: range(0, counts.length) } } : { cells: [total], tone: { good: [0] } } }
        return total % MOD
      },
      code: {
        python: `
MOD = 1_000_000_007

def readings(note):
    before, ways = 0, 1
    for i, digit in enumerate(note):
        alone = ways if digit != "0" else 0
        pair = before if i > 0 and "10" <= note[i - 1:i + 1] <= "26" else 0
        before, ways = ways, (alone + pair) % MOD
    return ways                                        #@ read

def count_messages(row):
    if "*" not in row:
        return readings(row)
    total = 0
    for digit in "0123456789":
        total += count_messages(row.replace("*", digit, 1))  #@ fill
    return total % MOD
`,
        js: `
const MOD = 1000000007;

function readings(note) {
  let before = 0, ways = 1;
  for (let i = 0; i < note.length; i++) {
    const number = i > 0 ? Number(note[i - 1] + note[i]) : 0;
    const alone = note[i] !== '0' ? ways : 0;
    const pair = number >= 10 && number <= 26 ? before : 0;
    [before, ways] = [ways, (alone + pair) % MOD];
  }
  return ways;                                         //@ read
}

function countMessages(row) {
  if (!row.includes('*')) return readings(row);
  let total = 0;
  for (const digit of '0123456789') {
    total += countMessages(row.replace('*', digit));   //@ fill
  }
  return total % MOD;
}
`,
        java: `
class Solution {
  static final int MOD = 1000000007;

  static int readings(String note) {
    int before = 0, ways = 1;
    for (int i = 0; i < note.length(); i++) {
      int digit = note.charAt(i) - '0';
      int number = i > 0 ? (note.charAt(i - 1) - '0') * 10 + digit : 0;
      int alone = digit != 0 ? ways : 0;
      int pair = number >= 10 && number <= 26 ? before : 0;
      before = ways;
      ways = (alone + pair) % MOD;
    }
    return ways;                                       //@ read
  }

  static int countMessages(String row) {
    int star = row.indexOf('*');
    if (star < 0) return readings(row);
    long total = 0;
    for (char digit = '0'; digit <= '9'; digit++) {
      total += countMessages(row.substring(0, star) + digit + row.substring(star + 1));  //@ fill
    }
    return (int) (total % MOD);
  }
}
`,
        cpp: `
#include <string>
using namespace std;

const int MOD = 1000000007;

int readings(const string& note) {
  int before = 0, ways = 1;
  for (int i = 0; i < (int)note.size(); i++) {
    int digit = note[i] - '0';
    int number = i > 0 ? (note[i - 1] - '0') * 10 + digit : 0;
    int alone = digit != 0 ? ways : 0;
    int pair = number >= 10 && number <= 26 ? before : 0;
    before = ways;
    ways = (alone + pair) % MOD;
  }
  return ways;                                         //@ read
}

int countMessages(string row) {
  size_t star = row.find('*');
  if (star == string::npos) return readings(row);
  long long total = 0;
  for (char digit = '0'; digit <= '9'; digit++) {
    row[star] = digit;                                 //@ fill
    total += countMessages(row);                       //@ fill
  }
  return total % MOD;
}
`,
      },
    },
    {
      id: 'try-the-letters',
      name: 'Try all 26 letters as the last one',
      time: 'O(26 · n)', space: 'O(n)',
      cost: 'At each place 26 letters are held against one or two signs. For 100,000 signs that is 2.6 million small tests.',
      idea: [
        'Turn the question round. Don’t ask what the stars can be. Ask which letter came last, and test each of the 26: does its number fit on the signs at the end?',
        'If it does, all messages for the signs in front of it can stand before this letter. Their number is in the table already, so add it.',
      ],
      right: 'Each message for the first k signs has one last letter, and this letter took one sign or two. Take it away, and a message for the shorter row is left. The other way round, every shorter message together with a letter that fits is a message for k signs. So the messages are sorted by their last letter, and none is missed or counted twice.',
      use: 'When the list of cases looks long. The computer goes through all letters, and nobody has to count by hand how many fit. It also works for another alphabet.',
      views: { row: { type: 'row', label: 'the note', index: false }, letters: { type: 'grid', look: 'map', label: 'letters that fit at this end' }, ways: { type: 'row', label: 'messages for the first 0, 1, 2 … signs' } },
      *steps({ row }) {
        const n = row.length, ways = [1], shown = () => range(0, n + 1).map((i) => ways[i] ?? '')
        const board = (tone = {}) => ({ rows: BOARD, top: DIGITS, tone })
        yield { at: 'begin', say: 'With no sign at all there is one message, the one without letters. All others grow from it.', vars: {}, row: { cells: row }, letters: board(), ways: { cells: shown(), tone: { now: [0] } } }
        for (let end = 1; end <= n; end++) {
          const one = lonely(row[end - 1]), two = end > 1 ? paired(row[end - 2], row[end - 1]) : []
          const sum = one.length * ways[end - 1] + two.length * (ways[end - 2] ?? 0)
          ways.push(sum % MOD)
          const adds = [[one, ways[end - 1]], [two, ways[end - 2]]].filter(([list]) => list.length)
          yield {
            at: [...(one.length ? ['one'] : []), ...(two.length ? ['two'] : []), 'write'],
            say: `${one.length ? `${many(one.length, 'letter')} ${one.length === 1 ? 'fits' : 'fit'} on “${row[end - 1]}” alone` : `No letter fits on “${row[end - 1]}” alone`}${end > 1 ? `, ${two.length || 'none'} on “${row.slice(end - 2, end)}”` : ''}. Add ${adds.length ? `${adds.map(([list, w]) => `${list.length} times ${w}`).join(' and ')}: ${ways[end]}` : 'nothing: 0'}.`, vars: {},
            row: { cells: row, tone: { now: [end - 1], pair: two.length ? [end - 2] : [], gone: range(end, n) } }, letters: board({ good: one, pair: two }), ways: { cells: shown(), tone: { now: [end], good: one.length ? [end - 1] : [], pair: two.length ? [end - 2] : [] } },
          }
        }
        yield { at: 'end', say: `The whole row is read: ${many(ways[n], 'message')}.`, vars: {}, row: { cells: row }, letters: board(), ways: { cells: shown(), tone: { good: [n] } } }
        return ways[n]
      },
      code: {
        python: `
def count_messages(row):
    MOD = 1_000_000_007
    numbers = [("", str(k)) if k < 10 else tuple(str(k)) for k in range(1, 27)]
    ways = [1]                                         #@ begin
    for end in range(1, len(row) + 1):
        last, front = row[end - 1], row[end - 2] if end > 1 else ""
        total = 0
        for tens, ones in numbers:
            if last != "*" and last != ones:
                continue
            if tens == "":
                total += ways[end - 1]                 #@ one
            elif front == "*" or front == tens:
                total += ways[end - 2]                 #@ two
        ways.append(total % MOD)                       #@ write
    return ways[len(row)]                              #@ end
`,
        js: `
function countMessages(row) {
  const MOD = 1000000007;
  const fits = (sign, digit) => sign === '*' || sign === digit;
  const ways = [1];                                    //@ begin
  for (let end = 1; end <= row.length; end++) {
    let total = 0;
    for (let letter = 1; letter <= 26; letter++) {
      const number = String(letter);
      if (!fits(row[end - 1], number[number.length - 1])) continue;
      if (number.length === 1) {
        total += ways[end - 1];                        //@ one
      } else if (end > 1 && fits(row[end - 2], number[0])) {
        total += ways[end - 2];                        //@ two
      }
    }
    ways.push(total % MOD);                            //@ write
  }
  return ways[row.length];                             //@ end
}
`,
        java: `
class Solution {
  static boolean fits(char sign, int digit) {
    return sign == '*' || sign == '0' + digit;
  }

  static int countMessages(String row) {
    final int MOD = 1000000007;
    long[] ways = new long[row.length() + 1];
    ways[0] = 1;                                       //@ begin
    for (int end = 1; end <= row.length(); end++) {
      long total = 0;
      for (int letter = 1; letter <= 26; letter++) {
        if (!fits(row.charAt(end - 1), letter % 10)) continue;
        if (letter < 10) {
          total += ways[end - 1];                      //@ one
        } else if (end > 1 && fits(row.charAt(end - 2), letter / 10)) {
          total += ways[end - 2];                      //@ two
        }
      }
      ways[end] = total % MOD;                         //@ write
    }
    return (int) ways[row.length()];                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool fits(char sign, int digit) {
  return sign == '*' || sign == '0' + digit;
}

int countMessages(string row) {
  const int MOD = 1000000007;
  int n = row.size();
  vector<long long> ways(n + 1, 0);
  ways[0] = 1;                                         //@ begin
  for (int end = 1; end <= n; end++) {
    long long total = 0;
    for (int letter = 1; letter <= 26; letter++) {
      if (!fits(row[end - 1], letter % 10)) continue;
      if (letter < 10) {
        total += ways[end - 1];                        //@ one
      } else if (end > 1 && fits(row[end - 2], letter / 10)) {
        total += ways[end - 2];                        //@ two
      }
    }
    ways[end] = total % MOD;                           //@ write
  }
  return ways[n];                                      //@ end
}
`,
      },
    },
    {
      id: 'count-the-letters',
      name: 'Multiply by the letters that fit',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two small counts, two products and one remainder for each sign. Only the last two totals are kept.',
      idea: [
        'All letters that take one sign lead to the same older total, and so do all that take two. So you need not go through them. It is enough to know how many there are.',
        'Look at the board. A last sign that can be read picks one column, a star picks all of them. The sign in front picks the row: a 1 the second row, a 2 the third, a star both, and anything else none.',
        'In the second row every column has a letter, 10 in all. In the third row only the columns 0 to 6 have one, that is 7.',
      ],
      right: 'The total for the first k signs is a sum over the letters that fit at the end. The ones with one digit each add the total for k - 1 signs, those with two digits each add the total for k - 2. Adding the same number several times is a product. So both factors only have to be the right counts of letters, and the board shows that they are.',
      use: 'When the row is long and the alphabet fixed. Check the factors against the way with all 26 letters before you trust them.',
      views: { row: { type: 'row', label: 'the note', index: false }, letters: { type: 'grid', look: 'map', label: 'one digit in green, two digits in blue' } },
      *steps({ row }) {
        const n = row.length, board = (tone = {}) => ({ rows: BOARD, top: DIGITS, tone })
        let before = 0, ways = 1
        yield { at: 'begin', say: 'Before the first sign there is one message, the empty one.', vars: { before, ways }, row: { cells: row }, letters: board() }
        for (let i = 0; i < n; i++) {
          const one = lonely(row[i]), two = paired(row[i - 1], row[i]), now = (one.length * ways + two.length * before) % MOD
          const say = `“${row[i]}” alone: ${one.length || 'no letter'}${one.length ? ` times ${ways}` : ''}.${i ? ` “${row.slice(i - 1, i + 1)}” together: ${two.length || 'no letter'}${two.length ? ` times ${before}` : ''}.` : ''} ${one.length && two.length ? `${one.length * ways} + ${two.length * before} = ${one.length * ways + two.length * before}.` : `That makes ${now}.`}`
          ;[before, ways] = [ways, now]
          yield { at: ['count', 'step'], say, vars: { before, ways }, row: { cells: row, tone: { now: [i], pair: two.length ? [i - 1] : [], gone: range(i + 1, n) } }, letters: board({ good: one, pair: two }) }
        }
        yield { at: 'end', say: `No sign is left. ${ways === 1 ? '1 message fits' : `${ways} messages fit`}.`, vars: { before, ways }, row: { cells: row, tone: { good: range(0, n) } }, letters: board() }
        return ways
      },
      code: {
        python: `
def count_messages(row):
    MOD = 1_000_000_007
    before, ways, front = 0, 1, ""                     #@ begin
    for sign in row:
        star = sign == "*"
        alone = 9 if star else int(sign != "0")        #@ count
        pair = 0                                       #@ count
        if front in ("1", "*"):
            pair += 10 if star else 1
        if front in ("2", "*"):
            pair += 7 if star else int(sign <= "6")
        before, ways = ways, (alone * ways + pair * before) % MOD  #@ step
        front = sign
    return ways                                        #@ end
`,
        js: `
function countMessages(row) {
  const MOD = 1000000007;
  let before = 0, ways = 1, front = '';                //@ begin
  for (const sign of row) {
    const star = sign === '*';
    const alone = star ? 9 : sign !== '0' ? 1 : 0;     //@ count
    let pair = 0;                                      //@ count
    if (front === '1' || front === '*') pair += star ? 10 : 1;
    if (front === '2' || front === '*') pair += star ? 7 : sign <= '6' ? 1 : 0;
    [before, ways] = [ways, (alone * ways + pair * before) % MOD];  //@ step
    front = sign;
  }
  return ways;                                         //@ end
}
`,
        java: `
class Solution {
  static int countMessages(String row) {
    final int MOD = 1000000007;
    long before = 0, ways = 1;                         //@ begin
    char front = ' ';
    for (char sign : row.toCharArray()) {
      boolean star = sign == '*';
      int alone = star ? 9 : sign != '0' ? 1 : 0;      //@ count
      int pair = 0;                                    //@ count
      if (front == '1' || front == '*') pair += star ? 10 : 1;
      if (front == '2' || front == '*') pair += star ? 7 : sign <= '6' ? 1 : 0;
      long now = (alone * ways + pair * before) % MOD;  //@ step
      before = ways;                                   //@ step
      ways = now;                                      //@ step
      front = sign;
    }
    return (int) ways;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int countMessages(string row) {
  const int MOD = 1000000007;
  long long before = 0, ways = 1;                      //@ begin
  char front = ' ';
  for (char sign : row) {
    bool star = sign == '*';
    int alone = star ? 9 : sign != '0' ? 1 : 0;        //@ count
    int pair = 0;                                      //@ count
    if (front == '1' || front == '*') pair += star ? 10 : 1;
    if (front == '2' || front == '*') pair += star ? 7 : sign <= '6' ? 1 : 0;
    long long now = (alone * ways + pair * before) % MOD;  //@ step
    before = ways;                                     //@ step
    ways = now;                                        //@ step
    front = sign;
  }
  return ways;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a star alone be 0',
      js: `
function countMessages(row) {
  const MOD = 1000000007;
  let before = 0, ways = 1, front = '';
  for (const sign of row) {
    const star = sign === '*';
    let pair = 0;
    if (front === '1' || front === '*') pair += star ? 10 : 1;
    if (front === '2' || front === '*') pair += star ? 7 : sign <= '6' ? 1 : 0;
    [before, ways] = [ways, ((star ? 10 : sign !== '0' ? 1 : 0) * ways + pair * before) % MOD];
    front = sign;
  }
  return ways;
}
`,
    },
    {
      name: 'Says a star is never 0',
      js: `
function countMessages(row) {
  const MOD = 1000000007;
  let before = 0, ways = 1, front = '';
  for (const sign of row) {
    const star = sign === '*';
    let pair = 0;
    if (front === '1' || front === '*') pair += star ? 9 : 1;
    if (front === '2' || front === '*') pair += star ? 6 : sign <= '6' ? 1 : 0;
    [before, ways] = [ways, ((star ? 9 : sign !== '0' ? 1 : 0) * ways + pair * before) % MOD];
    front = sign;
  }
  return ways;
}
`,
    },
    {
      name: 'Goes on up to 29',
      js: `
function countMessages(row) {
  const MOD = 1000000007;
  let before = 0, ways = 1, front = '';
  for (const sign of row) {
    const star = sign === '*';
    let pair = 0;
    if (front === '1' || front === '*') pair += star ? 10 : 1;
    if (front === '2' || front === '*') pair += star ? 10 : 1;
    [before, ways] = [ways, ((star ? 9 : sign !== '0' ? 1 : 0) * ways + pair * before) % MOD];
    front = sign;
  }
  return ways;
}
`,
    },
    {
      name: 'Reads 05 as a 5',
      js: `
function countMessages(row) {
  const MOD = 1000000007;
  const fits = (sign, digit) => sign === '*' || Number(sign) === digit;
  const ways = [1];
  for (let end = 1; end <= row.length; end++) {
    let total = 0;
    for (let letter = 1; letter <= 26; letter++) {
      if (letter < 10 && fits(row[end - 1], letter)) total += ways[end - 1];
      if (end > 1 && fits(row[end - 2], Math.floor(letter / 10)) && fits(row[end - 1], letter % 10)) total += ways[end - 2];
    }
    ways.push(total % MOD);
  }
  return ways[row.length];
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function countMessages(row) {
  const MOD = 1000000007;
  let before = 0, ways = 1, front = '';
  for (const sign of row) {
    const star = sign === '*';
    const alone = star ? 9 : sign !== '0' ? 1 : 0;
    let pair = 0;
    if (front === '1' || front === '*') pair += star ? 10 : 1;
    if (front === '2' || front === '*') pair += star ? 7 : sign <= '6' ? 1 : 0;
    const now = ((Math.imul(alone, ways) + Math.imul(pair, before)) | 0) % MOD;
    [before, ways] = [ways, now < 0 ? now + MOD : now];
    front = sign;
  }
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'A star alone is not ten letters', text: 'It can have been any of ten digits, but the 0 has no letter of its own. Alone it stands for 9 letters, as part of a pair for up to 10.', wrong: 'Lets a star alone be 0', shows: { row: '4*' } },
    { title: 'Leaving the 0 out everywhere', text: 'The 0 is needed in 10 and 20. Behind a 1 a star stands for ten letters, j to s, and behind a 2 for seven, t to z.', wrong: 'Says a star is never 0', shows: { row: '52*' } },
    { title: 'Counting 27, 28 and 29', text: 'The alphabet ends at 26. A star in front of a 7, 8 or 9 can only be a 1, and a star behind a 2 only 0 to 6.', wrong: 'Goes on up to 29', shows: { row: '*8' } },
    { title: 'A 0 in front of a letter', text: 'The friends write 5 for e, never 05. If a star in front of another digit may be a 0, the first row of the board is counted a second time.', wrong: 'Reads 05 as a 5', shows: { row: '4*1' } },
    { title: 'A product beyond 32 bits', text: 'Two stars together multiply an older total by 17, and that total can be close to a billion. Use 64 bits for the product and take the remainder after the sum.' },
  ],
  questions: [
    { q: 'Why is this the same as counting all readings of all possible notes?', a: 'Because a message tells you its note. Write down the numbers of its letters, and you have the one row of digits it was made from. So no message can belong to two notes.' },
    { q: 'What changes if a star can only be 1 to 9?', a: 'Then 10 and 20 drop out wherever the star is the last digit. Behind a 1 there are 9 letters, behind a 2 there are 6, and two stars together make 15 instead of 17.' },
    { q: 'How do I find one message that fits?', a: 'Go back from the end. At each place take any letter that fits and has a total above 0 in front of it. The totals tell you beforehand where a dead end is, so you never have to turn back.' },
    { q: 'Why does the last place need only two older totals?', a: 'No letter has more than two digits. With numbers of up to three digits you would look back three places, and keep three totals.' },
  ],
  related: ['ways-to-read-digits-as-letters', 'ways-to-cut-digits-into-numbers-that-never-fall', 'can-a-text-be-cut-into-words', 'tile-a-narrow-path'],
}
