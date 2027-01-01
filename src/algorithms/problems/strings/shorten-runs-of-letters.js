const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const runEnd = (text, start) => { let end = start; while (end < text.length && text[end] === text[start]) end++; return end }
const short = (letter, count) => (count > 1 ? `${letter}${count}` : letter)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

export default {
  rank: 211,
  title: 'Shorten runs of letters',
  known: ['run-length encoding'],
  also: ['string compression', 'RLE', 'compress a string with counts'],
  level: 'easy',
  sections: ['two-pointers'],
  tags: ['two pointers', 'simulation'],
  topics: ['arrays'],
  about: 'Write each run of equal letters as the letter and its number, and leave single letters as they are.',

  task: [
    'Somebody reads out a string of beads on the phone, one letter for the colour of each bead. Instead of “z, z, z” it is shorter to say “z, three times”.',
    'You get such a `text`. A run is a stretch of equal letters side by side, as long as it gets. Write each run as its letter followed by how many there are, in normal digits. A letter that stands alone stays without a number. Return the short text. If the text is empty, the answer is empty too.',
  ],
  call: {
    name: 'shortenRuns',
    takes: { text: { type: 'string', label: 'Text', least: 0, upTo: 100000, most: 12, letters: 'a-zA-Z', lettersSay: 'only letters, so that a digit in the answer always is a number' } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'zzzoozzp' }, out: 'z3o2z2p', why: 'The z comes in two runs that are not joined, so each has its own number. The p stands alone and gets none.' },
    { in: { text: 'balloon' }, out: 'bal2o2n', why: 'Only the l and the o stand twice side by side. All others are single.' },
    { in: { text: 'ssssssssssss' }, out: 's12', why: 'Twelve times s is one run. Its number has two digits.' },
  ],
  limits: [
    { is: '0 to 100,000 letters', so: 'One walk is enough. Copying the rest of the text after each run can come to 5 billion copied letters.' },
    { is: 'Small and capital letters, no digits', so: 'a and A are two different letters, so “aA” has no run.', met: ({ text }) => /[a-z]/.test(text) && /[A-Z]/.test(text) },
  ],
  hints: [
    'Put a finger on the first letter of a run. Where does the run end?',
    'It ends in front of the first letter that differs, or at the end of the text. The two places tell you the number, without counting along.',
    'The next run begins exactly where this one ended. What has to happen with the last run, after which no other letter comes?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, parts: { type: 'row', label: 'short text', index: false } },
    *steps({ text }) {
      const draw = (say, tone, cells, now = {}) => ({ say, text: { cells: text, tone }, parts: { cells, tone: now } })
      yield draw('You get a text in which some letters stand several times side by side.', {}, [])
      yield draw('The first three letters are equal. This run of three z becomes z3.', { pair: [0, 1, 2] }, ['z3'], { pair: [0] })
      yield draw('Two o become o2.', { pair: [3, 4] }, ['z3', 'o2'], { pair: [1] })
      yield draw('There are more z here, but o stands in between. They are not added to the first three, they become z2.', { bad: [0, 1, 2], pair: [5, 6] }, ['z3', 'o2', 'z2'], { pair: [2] })
      yield draw('The p stands alone. It stays p, without a 1 behind it.', { pair: [7] }, ['z3', 'o2', 'z2', 'p'], { pair: [3] })
      yield draw('Asked for is the short text in one piece: z3o2z2p.', { good: range(0, 8) }, ['z3', 'o2', 'z2', 'p'], { good: [0, 1, 2, 3] })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '' } },
    { name: 'One letter', in: { text: 'k' } },
    { name: 'Two equal letters', in: { text: 'gg' } },
    { name: 'No run at all', in: { text: 'planet' } },
    { name: 'The same letter again later', in: { text: 'aabaa' } },
    { name: 'Capital and small letters', in: { text: 'eeEEe' } },
    { name: 'A run of exactly ten', in: { text: 'bbbbbbbbbbc' } },
    { name: 'A run of nine', in: { text: 'cddddddddd' } },
    { name: 'A run of a hundred and more', in: { text: `x${'y'.repeat(120)}x` } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 12)) {
    const long = n > 20 ? r.pick([3, 30]) : r.pick([2, 3, 12])
    let text = ''
    while (text.length < n) text += r.pick([...'abcB']).repeat(r.int(1, long))
    return { text: text.slice(0, n) }
  },
  worst: (n) => ({ text: 'ab'.repeat(Math.ceil(n / 2)).slice(0, n) }),

  approaches: [
    {
      id: 'cut-from-the-front',
      name: 'Cut one run after the other off the front',
      time: 'O(n²)', space: 'O(n)',
      cost: 'In Python, Java and C++ each cut copies all that is left into a new text. Without any run there are n cuts, and together they copy about n² / 2 letters. JavaScript usually only notes where the rest begins, so it is much faster there.',
      idea: [
        'Look only at the beginning of the text. Count how often its first letter is repeated there, and write the letter and the number down.',
        'Then cut this run off. The rest is a shorter text with the same question, so do it again until nothing is left.',
      ],
      right: 'The run at the front is always a whole one: before it stands nothing, or a run that was cut off completely, and behind it another letter or nothing. So no run is split in two and none is joined with another. Every round takes at least one letter away, so the text gets empty.',
      use: 'For short texts, and as a first version that is easy to get right.',
      views: { text: { type: 'row', label: 'text' }, parts: { type: 'row', label: 'answer so far', index: false } },
      *steps({ text }) {
        const n = text.length, parts = []
        let done = 0
        yield { at: 'count', say: n ? `Look at the first letter only. How often does ${text[0]} stand there side by side?` : 'The text is empty, so there is no run to begin with.', vars: {}, text: { cells: text, tone: n ? { now: [0] } : {} }, parts: { cells: [] } }
        while (done < n) {
          const end = runEnd(text, done), count = end - done, letter = text[done], rest = text.slice(end)
          parts.push(short(letter, count))
          yield { at: count > 1 ? ['count', 'more', 'write'] : ['count', 'write'], say: count > 1 ? `The text begins with ${letter}, ${times(count)} side by side${rest ? `. Then comes ${rest[0]}` : ''}. So write ${letter}${count}.` : `The text begins with ${letter}, and ${rest ? `behind it stands ${rest[0]}` : 'there is nothing behind it'}. It is alone, so write ${letter} without a number.`, vars: { count }, text: { cells: text, tone: { gone: range(0, done), pair: range(done, end) } }, parts: { cells: parts, tone: { pair: [parts.length - 1] } } }
          yield { at: 'cut', say: rest ? `Cut ${count > 1 ? `these ${count} letters` : 'this letter'} off. “${rest}” is left, copied into a new text.` : `Cut ${count > 1 ? 'them' : 'it'} off. Nothing is left, so there is no further run.`, vars: { count }, text: { cells: text, tone: { gone: range(0, end) } }, parts: { cells: parts } }
          done = end
        }
        yield { at: 'end', say: `The answer is ${parts.length ? `“${parts.join('')}”` : 'the empty text'}.`, vars: {}, text: { cells: text, tone: { gone: range(0, n) } }, parts: { cells: parts, tone: { good: range(0, parts.length) } } }
        return parts.join('')
      },
      code: {
        python: `
def shorten_runs(text):
    answer = ""
    while text:
        count = 1
        while count < len(text) and text[count] == text[0]:   #@ count
            count += 1                                        #@ more
        answer += text[0]                                     #@ write
        if count > 1:                                         #@ write
            answer += str(count)                              #@ write
        text = text[count:]                                   #@ cut
    return answer                                             #@ end
`,
        js: `
function shortenRuns(text) {
  let answer = '';
  while (text) {
    let count = 1;
    while (count < text.length && text[count] === text[0]) {   //@ count
      count++;                                                 //@ more
    }
    answer += text[0];                                         //@ write
    if (count > 1) answer += count;                            //@ write
    text = text.slice(count);                                  //@ cut
  }
  return answer;                                               //@ end
}
`,
        java: `
class Solution {
  static String shortenRuns(String text) {
    StringBuilder answer = new StringBuilder();
    while (!text.isEmpty()) {
      int count = 1;
      while (count < text.length() && text.charAt(count) == text.charAt(0)) {   //@ count
        count++;                                               //@ more
      }
      answer.append(text.charAt(0));                           //@ write
      if (count > 1) answer.append(count);                     //@ write
      text = text.substring(count);                            //@ cut
    }
    return answer.toString();                                  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortenRuns(string text) {
  string answer;
  while (!text.empty()) {
    size_t count = 1;
    while (count < text.size() && text[count] == text[0]) {    //@ count
      count++;                                                 //@ more
    }
    answer += text[0];                                         //@ write
    if (count > 1) answer += to_string(count);                 //@ write
    text = text.substr(count);                                 //@ cut
  }
  return answer;                                               //@ end
}
`,
      },
    },
    {
      id: 'end-runs-ahead',
      name: 'Let the end of the run go ahead',
      time: 'O(n)', space: 'O(n)',
      cost: '`end` only ever moves to the right, one letter at a time, and `start` jumps to it. So each letter is looked at a fixed number of times. The space is for the pieces of the answer.',
      idea: [
        'Nothing has to be cut off if you remember the place where the run begins. Call it `start`, and send a second place `end` ahead until it stands on another letter.',
        'The run has `end - start` letters. Write it down, then let `start` jump to `end`: there the next run begins.',
        'Collect the pieces in a list and join them once when the walk is over. Then the answer is not copied again for each piece either.',
      ],
      right: 'When `end` stops, all letters from `start` up to it are equal, and the letter at `end` differs or does not exist. So this is a whole run, and the next one has to begin at `end`. The loop asks whether `start` is still inside the text and not whether a new letter appears, so the last run is written like all others.',
      use: 'The normal answer. The same walk finds the longest run, counts runs or splits a text into them.',
      views: { text: { type: 'row', label: 'text' }, parts: { type: 'row', label: 'pieces of the answer', index: false } },
      *steps({ text }) {
        const n = text.length, parts = []
        let start = 0
        yield { at: 'begin', say: n ? `Begin at place 0. The run of ${text[0]} ends where the first other letter stands.` : 'The text is empty, so there is no place where a run could begin.', vars: { start }, text: { cells: text, at: { start } }, parts: { cells: [] } }
        while (start < n) {
          const end = runEnd(text, start), letter = text[start], run = range(start, end)
          yield { at: 'ahead', say: `The end goes ahead over each ${letter} and stops at place ${end}. ${end < n ? `There stands ${text[end]}.` : 'There the text is over.'}`, vars: { start, end }, text: { cells: text, at: { start, end }, tone: { kept: range(0, start), pair: run } }, parts: { cells: parts } }
          parts.push(short(letter, end - start))
          yield { at: ['write', 'jump'], say: `${end} − ${start} = ${end - start}, so write ${parts.at(-1)}${end - start === 1 ? ', without a number' : ''}. ${end < n ? `The next run begins at place ${end}.` : 'No letter is left for another run.'}`, vars: { start: end, end }, text: { cells: text, at: { start: end, end }, tone: { kept: range(0, end) } }, parts: { cells: parts, tone: { pair: [parts.length - 1] } } }
          start = end
        }
        yield { at: 'end', say: parts.length ? `Join the ${parts.length === 1 ? 'one piece' : `${parts.length} pieces`} once: “${parts.join('')}”.` : 'There are no pieces to join, so the answer is the empty text.', vars: {}, text: { cells: text, at: {}, tone: { kept: range(0, n) } }, parts: { cells: parts, tone: { good: range(0, parts.length) } } }
        return parts.join('')
      },
      code: {
        python: `
def shorten_runs(text):
    parts = []
    start = 0                                              #@ begin
    while start < len(text):
        end = start
        while end < len(text) and text[end] == text[start]:   #@ ahead
            end += 1                                       #@ ahead
        parts.append(text[start])                          #@ write
        if end - start > 1:                                #@ write
            parts.append(str(end - start))                 #@ write
        start = end                                        #@ jump
    return "".join(parts)                                  #@ end
`,
        js: `
function shortenRuns(text) {
  const parts = [];
  let start = 0;                                           //@ begin
  while (start < text.length) {
    let end = start;
    while (end < text.length && text[end] === text[start]) {   //@ ahead
      end++;                                               //@ ahead
    }
    parts.push(text[start]);                               //@ write
    if (end - start > 1) parts.push(end - start);          //@ write
    start = end;                                           //@ jump
  }
  return parts.join('');                                   //@ end
}
`,
        java: `
class Solution {
  static String shortenRuns(String text) {
    StringBuilder parts = new StringBuilder();
    int start = 0;                                         //@ begin
    while (start < text.length()) {
      int end = start;
      while (end < text.length() && text.charAt(end) == text.charAt(start)) {   //@ ahead
        end++;                                             //@ ahead
      }
      parts.append(text.charAt(start));                    //@ write
      if (end - start > 1) parts.append(end - start);      //@ write
      start = end;                                         //@ jump
    }
    return parts.toString();                               //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortenRuns(const string& text) {
  string parts;
  size_t start = 0;                                        //@ begin
  while (start < text.size()) {
    size_t end = start;
    while (end < text.size() && text[end] == text[start]) {   //@ ahead
      end++;                                               //@ ahead
    }
    parts += text[start];                                  //@ write
    if (end - start > 1) parts += to_string(end - start);  //@ write
    start = end;                                           //@ jump
  }
  return parts;                                            //@ end
}
`,
      },
    },
    {
      id: 'write-into-the-same-row',
      name: 'Write the answer into the same row',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk, and besides the row of letters there are only three places to remember. Where a language does not let you change a text, the row is one copy of it.',
      idea: [
        'The short text is never longer than the long one. So it can be written over the front of the same row, while the reading goes on further to the right.',
        '`start` and `end` find the runs as before. A third place, `write`, says where the next sign of the answer goes. At the end the answer is all that stands in front of `write`.',
      ],
      right: 'A run of one letter needs one sign, a run of two needs two, and a longer run never needs more signs than it has letters. So after each run `write` is at most as far as `end`, and only letters that have been read are written over. The letters still to come are untouched.',
      use: 'When memory is short, or when the task says that the row itself has to be changed.',
      views: { row: { type: 'row', label: 'row of letters' } },
      *steps({ text }) {
        const row = [...text], n = row.length
        let start = 0, write = 0
        yield { at: 'begin', say: n ? 'Reading and writing both begin at place 0. Writing will never get ahead of reading.' : 'The row is empty, so there is nothing to read and nothing to write.', vars: { write, start }, row: { cells: row, at: { write, start } } }
        while (start < n) {
          const letter = row[start], end = runEnd(row, start), count = end - start
          yield { at: 'run', say: `From place ${start} on ${letter} stands ${times(count)}${count > 1 ? ' side by side' : ''}. The run ends in front of place ${end}.`, vars: { write, start, end }, row: { cells: row, at: { write, start, end }, tone: { good: range(0, write), gone: range(write, start), pair: range(start, end) } } }
          const from = write
          for (const sign of short(letter, count)) row[write++] = sign
          yield { at: count > 1 ? ['letter', 'number'] : 'letter', say: `Write ${short(letter, count)} at ${write - from === 1 ? `place ${from}` : `the places ${from} ${write - from === 2 ? 'and' : 'to'} ${write - 1}`}.${from === start && write === end ? ' Here it needs just as much room as the run had.' : ` All letters in front of place ${end} have been read, so nothing is lost.`}`, vars: { write, start, end }, row: { cells: row, at: { write, start, end }, tone: { good: range(0, write), gone: range(write, end) } } }
          start = end
        }
        yield { at: 'end', say: write ? `Everything is read. The answer is what stands in front of place ${write}: “${row.slice(0, write).join('')}”.` : 'The answer is the empty text.', vars: { write }, row: { cells: row, at: { write }, tone: { good: range(0, write), gone: range(write, n) } } }
        return row.slice(0, write).join('')
      },
      code: {
        python: `
def shorten_runs(text):
    row = list(text)
    write = start = 0                                      #@ begin
    while start < len(row):
        letter, end = row[start], start
        while end < len(row) and row[end] == letter:       #@ run
            end += 1                                       #@ run
        row[write] = letter                                #@ letter
        write += 1                                         #@ letter
        if end - start > 1:
            for digit in str(end - start):                 #@ number
                row[write] = digit                         #@ number
                write += 1
        start = end
    return "".join(row[:write])                            #@ end
`,
        js: `
function shortenRuns(text) {
  const row = [...text];
  let write = 0, start = 0;                                //@ begin
  while (start < row.length) {
    const letter = row[start];
    let end = start;
    while (end < row.length && row[end] === letter) end++;   //@ run
    row[write++] = letter;                                 //@ letter
    if (end - start > 1) {
      for (const digit of String(end - start)) {           //@ number
        row[write++] = digit;                              //@ number
      }
    }
    start = end;
  }
  return row.slice(0, write).join('');                     //@ end
}
`,
        java: `
class Solution {
  static String shortenRuns(String text) {
    char[] row = text.toCharArray();
    int write = 0, start = 0;                              //@ begin
    while (start < row.length) {
      char letter = row[start];
      int end = start;
      while (end < row.length && row[end] == letter) end++;   //@ run
      row[write++] = letter;                               //@ letter
      if (end - start > 1) {
        for (char digit : String.valueOf(end - start).toCharArray()) {   //@ number
          row[write++] = digit;                            //@ number
        }
      }
      start = end;
    }
    return new String(row, 0, write);                      //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortenRuns(string row) {
  size_t write = 0, start = 0;                             //@ begin
  while (start < row.size()) {
    char letter = row[start];
    size_t end = start;
    while (end < row.size() && row[end] == letter) end++;  //@ run
    row[write++] = letter;                                 //@ letter
    if (end - start > 1) {
      for (char digit : to_string(end - start)) {          //@ number
        row[write++] = digit;                              //@ number
      }
    }
    start = end;
  }
  row.resize(write);                                       //@ end
  return row;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes a 1 behind single letters',
      js: `
function shortenRuns(text) {
  let answer = '';
  for (let start = 0, end; start < text.length; start = end) {
    end = start;
    while (text[end] === text[start] && end < text.length) end++;
    answer += text[start] + (end - start);
  }
  return answer;
}
`,
    },
    {
      name: 'Counts a letter in the whole text, not in its run',
      js: `
function shortenRuns(text) {
  const counts = new Map();
  for (const x of text) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...counts].map(([x, n]) => (n > 1 ? x + n : x)).join('');
}
`,
    },
    {
      name: 'Forgets the last run',
      js: `
function shortenRuns(text) {
  let answer = '', count = 1;
  for (let i = 1; i < text.length; i++) {
    if (text[i] === text[i - 1]) count++;
    else {
      answer += text[i - 1] + (count > 1 ? count : '');
      count = 1;
    }
  }
  return answer;
}
`,
    },
    {
      name: 'Has room for one digit only and begins anew after nine',
      js: `
function shortenRuns(text) {
  let answer = '';
  for (let start = 0, end; start < text.length; start = end) {
    end = start;
    while (end < text.length && text[end] === text[start] && end - start < 9) end++;
    answer += text[start] + (end - start > 1 ? end - start : '');
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the last run', text: 'If a run is written only when a different letter comes, the last one is never written, because nothing comes after it. For “oak” that gives “oa”. Either write once more after the loop, or go from run to run instead of from letter to letter.', wrong: 'Forgets the last run', shows: { text: 'oak' } },
    { title: 'Putting a 1 behind single letters', text: 'The number is there to save room. With a 1 behind each single letter, “oak” becomes “o1a1k1” and is twice as long as before.', wrong: 'Writes a 1 behind single letters', shows: { text: 'oak' } },
    { title: 'Adding up runs that are apart', text: 'A map with one number for each letter loses where the letters stood. “anna” would become “a2n2”, and from that nobody gets the text back.', wrong: 'Counts a letter in the whole text, not in its run', shows: { text: 'anna' } },
    { title: 'Thinking of one digit only', text: 'A run can have ten letters or more. Whoever turns the number into one sign, or fills one place with it, is right up to nine and wrong from then on.', wrong: 'Has room for one digit only and begins anew after nine', shows: { text: 'hhhhhhhhhhh' } },
  ],
  questions: [
    { q: 'Can the short text be longer than the original?', a: 'Not in this form. A single letter stays one sign, two letters become two signs, and from three on it gets shorter. With a 1 behind single letters it can double its length.' },
    { q: 'How do I get the original back?', a: 'Read a letter, then all digits behind it. Write the letter as often as the number says, or once if there is none. That works because the text itself has no digits.' },
    { q: 'What if the text may have digits?', a: 'Then “33” and “3” with a number cannot be told apart. You need a rule for it, for example brackets around each number, so that “337” becomes “3(2)7”. A sign only in front of the number is not enough: “3#27” could be “337” or 27 times the 3.' },
    { q: 'Where is this used?', a: 'In simple picture formats and fax machines, where long rows of dots have the same colour. For normal text it saves little, because letters seldom stand three times side by side.' },
    { q: 'Why not add each piece to the answer directly?', a: 'In some languages a text cannot be changed, so each addition may copy the whole answer. JavaScript and C++ handle it well, Java needs a StringBuilder, and in Python a list that is joined at the end is the safe way.' },
  ],
  related: ['is-the-text-one-piece-repeated', 'longest-stretch-without-repeats'],
}
