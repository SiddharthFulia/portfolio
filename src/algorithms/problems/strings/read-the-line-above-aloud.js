const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const spoken = (count, digit) => `${WORDS[count] ?? count} ${digit}${count === 1 ? '' : 's'}`
const big = (t) => t[0].toUpperCase() + t.slice(1)
// Blank cells at the end keep a row that grows at its place
const upTo = (text, size) => [...text, ...Array(Math.max(0, size - text.length)).fill('')]
const read = (line) => line.replace(/(.)\1*/g, (run, digit) => run.length + digit)
const lineOf = (first, lines) => { let line = first; for (let i = 1; i < lines; i++) line = read(line); return line }

export default {
  rank: 5003,
  title: 'Read the line above aloud',
  known: ['Look-and-say sequence', "Conway's constant"],
  also: ['count and say', 'say what you see', 'run-length encoding again and again', 'audioactive sequence'],
  level: 'easy',
  parts: { strings: 'read-and-rewrite' },
  tags: ['simulation', 'two pointers', 'recursion'],
  topics: ['arrays'],
  about: 'Say “two 7s, one 4” for 774 and write down what you said. Repeat that with each new line. What does the last one look like?',

  task: [
    'A game for two on a sheet of paper. In the first line stand some digits. One of you reads them aloud, and always says how many equal digits stand side by side: 2213 is “two 2s, one 1, one 3”. The other one writes down what was said, all in digits, in the next line: 221113. Then this line is read aloud, and so on.',
    'You get the digits of the `first` line and the number of `lines`, with the first one counted. Return the last line. A number of ten or more is written with two digits, as always.',
  ],
  call: {
    name: 'lastLine',
    takes: {
      first: { type: 'string', label: 'First line', letters: '0-9', lettersSay: 'only digits from 0 to 9', least: 1, upTo: 50, most: 12 },
      lines: { type: 'int', label: 'Number of lines', min: 1, max: 30, most: 7 },
    },
    gives: 'string',
  },
  examples: [
    { in: { first: '2213', lines: 4 }, out: '22132113', why: 'The lines are 2213, 221113, 223113 and 22132113. In the second one, three 1s stand side by side, although they were written for two different digits.' },
    { in: { first: '0009', lines: 2 }, out: '3019', why: 'Three 0s and one 9. The zeros in front belong to the line.' },
    { in: { first: '444444444444', lines: 2 }, out: '124', why: 'Twelve 4s are one run. Its number has two digits, 1 and 2, and then comes the 4.' },
    { in: { first: '22', lines: 7 }, out: '22', why: 'Two 2s are read as 22 again, so all seven lines are the same.' },
  ],
  limits: [
    { is: '1 to 50 digits in the first line', so: 'A 0 may stand anywhere, also in front. So a line is a text and not a number.' },
    { is: '1 to 30 lines', so: 'A line is about 30 percent longer than the one above. 50 digits can become more than 250,000.' },
  ],
  hints: [
    'Take one line and read it. Where does a run of equal digits end, and what do you notice first about that?',
    'Put one finger on the first digit of a run and move a second one until it stands on another digit or behind the end. The distance is the number you say.',
    'Do this lines − 1 times, each time with the line you have just written. Look at the last run of a line: behind it there is no other digit that could end it.',
  ],
  asks: {
    views: { above: { type: 'row', label: 'line above', index: false }, below: { type: 'row', label: 'line below', index: false } },
    *steps() {
      const draw = (say, above, below, tone = {}, low = {}) => ({ say, above: { cells: upTo(above, 6), tone }, below: { cells: upTo(below, 6), tone: low } })
      yield draw('In the first line stand the digits 2213.', '2213', '')
      yield draw('Read the run at the front: two 2s. So write 2 and 2.', '2213', '22', { now: [0, 1] }, { good: [0, 1] })
      yield draw('Then one 1 and one 3. A single digit gets its number too.', '2213', '221113', { kept: [0, 1], now: [2, 3] }, { kept: [0, 1], good: range(2, 6) })
      yield draw('Now this is the line to read. Its three 1s are one run, no matter for what they were written.', '221113', '2231', { kept: [0, 1], now: [2, 3, 4] }, { kept: [0, 1], good: [2, 3] })
      yield draw('The two 3s do not stand side by side. So they are read as one 3 each time, and not as two 3s.', '223113', '22132113', { now: [2, 5] }, { good: [2, 3, 6, 7] })
      yield draw('This is line 4, and the game ends here. Return 22132113.', '223113', '22132113', {}, { good: range(0, 8) })
    },
  },
  hidden: [
    { name: 'Only the first line', in: { first: '81', lines: 1 }, breaks: 'Reading once for each line. The first line is not read from anywhere, so with one line nothing happens.', catches: ['Reads one time too often'] },
    { name: 'A single digit', in: { first: '6', lines: 4 }, breaks: 'Ending a run only when another digit comes. Behind the 6 there is none, and the line below stays empty.', catches: ['Loses the last run', 'Leaves out the number of a single digit', 'Writes the digit before the number'] },
    { name: 'A digit comes back', in: { first: '787', lines: 2 }, breaks: 'Counting all 7s of the line. They do not stand side by side, so it is one 7, one 8, one 7.', catches: ['Counts equal digits of the whole line'] },
    { name: 'Two zeros in front', in: { first: '005', lines: 2 }, breaks: 'Turning the line into a number. That leaves only the 5.', catches: ['Takes the line for a number'] },
    { name: 'Runs grow together', in: { first: '113', lines: 3 }, breaks: 'Reading the new line in pairs, as it was written. In 2113 the two 1s belong to two pairs and are one run.' },
    { name: 'Twelve in a row', in: { first: '999999999999', lines: 3 }, breaks: 'Keeping one digit for the number. “Twelve 9s” needs two of them, and the next line is made of 1, 2 and 9.', catches: ['Stops counting at nine'] },
    { name: 'Eleven zeros', in: { first: '00000000000', lines: 2 }, breaks: 'Taking a 0 for nothing at all. Eleven zeros are a run like any other and give 110.', catches: ['Stops counting at nine', 'Takes the line for a number'] },
    { name: 'Thirty lines from one digit', in: { first: '3', lines: 30 }, breaks: 'Stopping at line 29 or going on to line 31. With so many lines, one more or less is easy to miss.', catches: ['Reads one time too often'] },
    { name: 'Largest size, one digit only', size: 50, make: (r, n) => ({ first: '7'.repeat(n), lines: 30 }), breaks: 'Keeping one digit for the number. The second line begins with the 5 and the 0 of fifty.', catches: ['Stops counting at nine'] },
    { name: 'Largest size, two digits in turn', size: 50, make: (r, n) => ({ first: '45'.repeat(n).slice(0, n), lines: 30 }), breaks: 'Cutting each run off the front of the line. That copies the rest every time, and line 29 alone has 198,700 digits in 129,050 runs.' },
    { name: 'Largest size, by chance', size: 50, make: 'random', breaks: 'Joining the new line from two texts for every digit. In some languages the whole line is copied each time.', catches: ['Loses the last run', 'Counts equal digits of the whole line'] },
  ],
  random(r, n = r.int(1, 6)) {
    if (n > 6) return { first: r.word(n, '0123456789'), lines: 30 }
    const abc = r.pick(['1', '12', '23', '013', '0123456789'])
    let first = ''
    while (first.length < n) first += r.word(1, abc).repeat(r.chance(0.1) ? r.int(10, 12) : r.int(1, 3))
    return { first: first.slice(0, 12), lines: r.int(1, 4) }
  },

  approaches: [
    {
      id: 'line-by-line',
      name: 'Write one line after the other',
      time: 'O(L)', space: 'O(L)',
      cost: 'L is the length of the last line. To write a line, the one above is read once. All lines above the last one together have about 3.3 times as many digits as the last one, since each is about 30 percent longer than the one before.',
      idea: [
        'Keep only the current line. Put a finger on its first digit and move a second finger on as long as the digit stays the same. Where it stops, the run is over.',
        'The distance between the two fingers is how many there are. Write this number and the digit, and go on where the second finger stands. At the end of the line the new one is complete and takes its place.',
      ],
      right: 'The second finger stops at another digit or behind the end of the line. So every run is taken whole, and the last one is not forgotten, although no other digit follows it. The next run begins exactly where this one has ended, so each digit is counted once.',
      use: 'For nearly everything. It is the shortest way, and you have every line on the way to the last one.',
      growth: false,
      views: { above: { type: 'row', label: 'line above', index: false }, below: { type: 'row', label: 'line below', index: false } },
      *steps({ first, lines }) {
        let line = first, owner = range(0, first.length)
        const size = lineOf(first, lines).length, show = (cells, tone, at = {}) => ({ cells: upTo(cells, size), tone, at })
        yield { at: 'begin', say: `The first line is ${first}. ${lines === 1 ? 'It is the only one, so nothing is read.' : lines === 2 ? 'It has to be read once.' : `It is followed by ${lines - 1} more.`}`, vars: {}, above: show(line, { now: range(0, line.length) }), below: show('', {}) }
        for (let i = 2; i <= lines; i++) {
          let said = '', start = 0
          const made = []
          while (start < line.length) {
            let end = start
            while (end < line.length && line[end] === line[start]) end++
            const count = end - start, digit = line[start], more = `${count}${digit}`, mixed = i > 2 && owner[start] !== owner[end - 1]
            made.push(...[...more].map(() => start)); said += more
            const begins = start === 0, ends = end === line.length
            yield { at: [...(begins ? ['again'] : []), 'run', 'write', ...(ends ? ['below'] : [])], say: `${begins ? `Read line ${i - 1}: ${spoken(count, digit)}` : big(spoken(count, digit))}.${mixed ? ' They were written for two runs, now they are one.' : ''} Write ${[...more].join(', ').replace(/, (?=[^,]*$)/, ' and ')}.${ends ? ` Line ${i} is ${said}.` : ''}`, vars: { start, end }, above: show(line, { kept: range(0, start), now: range(start, end) }, { start, end }), below: show(said, { kept: range(0, said.length - more.length), good: range(said.length - more.length, said.length) }) }
            start = end
          }
          line = said; owner = made
        }
        yield { at: 'end', say: `That was the last of ${lines === 1 ? '1 line' : `${lines} lines`}. Return ${line}.`, vars: {}, above: show(line, { good: range(0, line.length) }), below: show('', {}) }
        return line
      },
      code: {
        python: `
def last_line(first, lines):
    line = first                                         #@ begin
    for _ in range(lines - 1):                           #@ again
        said, start = [], 0                              #@ again
        while start < len(line):                         #@ run
            end = start                                  #@ run
            while end < len(line) and line[end] == line[start]:   #@ run
                end += 1                                 #@ run
            said.append(str(end - start))                #@ write
            said.append(line[start])                     #@ write
            start = end
        line = ''.join(said)                             #@ below
    return line                                          #@ end
`,
        js: `
function lastLine(first, lines) {
  let line = first;                                      //@ begin
  for (let i = 1; i < lines; i++) {                      //@ again
    const said = [];                                     //@ again
    let start = 0;                                       //@ again
    while (start < line.length) {                        //@ run
      let end = start;                                   //@ run
      while (end < line.length && line[end] === line[start]) {   //@ run
        end++;                                           //@ run
      }
      said.push(end - start, line[start]);               //@ write
      start = end;
    }
    line = said.join('');                                //@ below
  }
  return line;                                           //@ end
}
`,
        java: `
class Solution {
  static String lastLine(String first, int lines) {
    String line = first;                                 //@ begin
    for (int i = 1; i < lines; i++) {                    //@ again
      StringBuilder said = new StringBuilder();          //@ again
      int start = 0;                                     //@ again
      while (start < line.length()) {                    //@ run
        int end = start;                                 //@ run
        while (end < line.length() && line.charAt(end) == line.charAt(start)) {   //@ run
          end++;                                         //@ run
        }
        said.append(end - start).append(line.charAt(start));     //@ write
        start = end;
      }
      line = said.toString();                            //@ below
    }
    return line;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string lastLine(const string& first, int lines) {
  string line = first;                                   //@ begin
  for (int i = 1; i < lines; i++) {                      //@ again
    string said;                                         //@ again
    size_t start = 0;                                    //@ again
    while (start < line.size()) {                        //@ run
      size_t end = start;                                //@ run
      while (end < line.size() && line[end] == line[start]) {    //@ run
        end++;                                           //@ run
      }
      said += to_string(end - start);                    //@ write
      said += line[start];                               //@ write
      start = end;
    }
    line = said;                                         //@ below
  }
  return line;                                           //@ end
}
`,
      },
    },
    {
      id: 'all-lines-at-once',
      name: 'One reader for each line, all at work at once',
      time: 'O(L)', space: 'O(n)',
      cost: 'Each digit of each line is heard once, which makes about 4.3 times the length L of the last line. But nobody keeps a line: the readers of the n lines remember one digit and one number each. Only the answer itself takes more.',
      idea: [
        'Give every line but the last a reader of its own. A reader hears the digits of this line one by one and keeps just two things in mind: the digit of the current run, and how many of them there were.',
        'As long as the same digit comes, the reader only counts. When another one comes, the run is over. The reader says the number and the digit to the next reader, and begins a new run.',
        'What the last reader says is the last line. When the first line is over, its reader gets a full stop instead of a digit, says what is still in mind, and after that the next reader gets one.',
      ],
      right: 'The digits of a line are needed in order and only once, so they can be passed on as soon as they are known. A reader never says a run before it is over, and the next reader hears the runs in the right order. The full stops come from the top down. So when a reader gets one, the reader above has said everything already.',
      use: 'When there is no room for the lines, or when the first line comes in digit by digit and you want to see the beginning of the last one early.',
      growth: false,
      views: { first: { type: 'row', label: 'first line', index: false }, mind: { type: 'grid', look: 'table', label: 'what each reader has in mind' }, last: { type: 'row', label: 'last line', index: false } },
      *steps({ first, lines }) {
        const readers = lines - 1, digit = Array(readers).fill(''), count = Array(readers).fill(0), out = [], frames = [], size = lineOf(first, lines).length
        let at = -1
        const show = (k, tone, fresh = 0) => ({ first: { cells: first, tone: at >= 0 && at < first.length ? { kept: range(0, at), now: [at] } : at < 0 ? {} : { kept: range(0, first.length) } }, mind: { rows: readers ? digit.map((d, i) => [count[i] && d !== '.' ? count[i] : '', d === '.' ? '' : d]) : [['', '']], top: ['number', 'digit'], left: readers ? digit.map((_, i) => `reader ${i + 1}`) : ['nobody'], tone: k >= 0 && readers ? { [tone]: [[k, 0], [k, 1]] } : {} }, last: { cells: upTo(out.join(''), size), tone: { kept: range(0, out.length - fresh), good: range(out.length - fresh, out.length) } } })
        const hear = (k, sign, from) => {
          const stop = sign === '.', who = `Reader ${k + 1} ${stop ? 'gets a full stop' : `hears a ${sign}`}`
          if (sign === digit[k]) {
            count[k]++
            frames.push({ at: [from, 'hear', 'more'], say: `${who} once more and counts ${count[k]}.`, vars: {}, ...show(k, 'now') })
            return
          }
          if (count[k] > 0) {
            const said = `${count[k]}${digit[k]}`, words = spoken(count[k], digit[k]), toLast = k === readers - 1
            if (toLast) out.push(...said)
            frames.push({ at: [from, 'hear', 'over', 'say', ...(toLast ? ['last'] : [])], say: `${who}, so the run is over. It says “${words}”${toLast ? `, and ${[...said].join('')} goes into the last line` : ` to reader ${k + 2}`}.`, vars: {}, ...show(k, 'good', toLast ? said.length : 0) })
            if (!toLast) for (const c of said) hear(k + 1, c, 'say')
          } else frames.push({ at: [from, 'hear', 'over', 'new'], say: `${who}, the first digit, and begins to count.`, vars: {}, ...(() => { digit[k] = sign; count[k] = 1; return show(k, 'now') })() })
          digit[k] = sign; count[k] = 1
        }
        yield { at: 'begin', say: readers ? `${readers === 1 ? 'One reader sits' : `${big(WORDS[readers] ?? `${readers}`)} readers sit`} side by side, one for each line but the last. Nobody has heard anything yet.` : 'With one line nobody has to read. Its digits go straight into the last line.', vars: {}, ...show(-1) }
        if (!readers) {
          out.push(...first)
          yield { at: ['feed', 'hear', 'last'], say: `Write ${first} down as it is.`, vars: {}, ...show(-1, '', first.length) }
        } else {
          for (at = 0; at < first.length; at++) hear(0, first[at], 'feed')
          for (let k = 0; k < readers; k++) hear(k, '.', 'stop')
        }
        yield* frames
        yield { at: 'end', say: `Everybody is done. The last line is ${out.join('')}.`, vars: {}, ...show(-1, '', out.length) }
        return out.join('')
      },
      code: {
        python: `
def last_line(first, lines):
    readers, last = lines - 1, []                        #@ begin
    digit, count = [''] * readers, [0] * readers         #@ begin

    def hear(k, sign):
        if k == readers:                                 #@ hear
            last.append(sign)                            #@ last
        elif sign == digit[k]:                           #@ hear
            count[k] += 1                                #@ more
        else:
            if count[k] > 0:                             #@ over
                for said in str(count[k]) + digit[k]:    #@ say
                    hear(k + 1, said)                    #@ say
            digit[k], count[k] = sign, 1                 #@ new

    for sign in first:                                   #@ feed
        hear(0, sign)                                    #@ feed
    for k in range(readers):                             #@ stop
        hear(k, '.')                                     #@ stop
    return ''.join(last)                                 #@ end
`,
        js: `
function lastLine(first, lines) {
  const readers = lines - 1, last = [];                  //@ begin
  const digit = new Array(readers).fill(''), count = new Array(readers).fill(0);   //@ begin

  function hear(k, sign) {
    if (k === readers) {                                 //@ hear
      last.push(sign);                                   //@ last
    } else if (sign === digit[k]) {                      //@ hear
      count[k]++;                                        //@ more
    } else {
      if (count[k] > 0) {                                //@ over
        for (const said of count[k] + digit[k]) hear(k + 1, said);   //@ say
      }
      digit[k] = sign;                                   //@ new
      count[k] = 1;                                      //@ new
    }
  }

  for (const sign of first) hear(0, sign);               //@ feed
  for (let k = 0; k < readers; k++) hear(k, '.');        //@ stop
  return last.join('');                                  //@ end
}
`,
        java: `
class Solution {
  static void hear(int k, char sign, char[] digit, int[] count, StringBuilder last) {
    if (k == digit.length) {                             //@ hear
      last.append(sign);                                 //@ last
    } else if (sign == digit[k]) {                       //@ hear
      count[k]++;                                        //@ more
    } else {
      if (count[k] > 0) {                                //@ over
        String said = "" + count[k] + digit[k];          //@ say
        for (char c : said.toCharArray()) hear(k + 1, c, digit, count, last);   //@ say
      }
      digit[k] = sign;                                   //@ new
      count[k] = 1;                                      //@ new
    }
  }

  static String lastLine(String first, int lines) {
    int readers = lines - 1;                             //@ begin
    char[] digit = new char[readers];                    //@ begin
    int[] count = new int[readers];                      //@ begin
    StringBuilder last = new StringBuilder();            //@ begin
    for (char sign : first.toCharArray()) hear(0, sign, digit, count, last);    //@ feed
    for (int k = 0; k < readers; k++) hear(k, '.', digit, count, last);         //@ stop
    return last.toString();                              //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

void hear(size_t k, char sign, string& digit, vector<int>& count, string& last) {
  if (k == digit.size()) {                               //@ hear
    last += sign;                                        //@ last
  } else if (sign == digit[k]) {                         //@ hear
    count[k]++;                                          //@ more
  } else {
    if (count[k] > 0) {                                  //@ over
      string said = to_string(count[k]) + digit[k];      //@ say
      for (char c : said) hear(k + 1, c, digit, count, last);   //@ say
    }
    digit[k] = sign;                                     //@ new
    count[k] = 1;                                        //@ new
  }
}

string lastLine(const string& first, int lines) {
  int readers = lines - 1;                               //@ begin
  string digit(readers, ' '), last;                      //@ begin
  vector<int> count(readers, 0);                         //@ begin
  for (char sign : first) hear(0, sign, digit, count, last);    //@ feed
  for (int k = 0; k < readers; k++) hear(k, '.', digit, count, last);   //@ stop
  return last;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Loses the last run',
      js: `
function lastLine(first, lines) {
  let line = first;
  for (let i = 1; i < lines; i++) {
    let said = '', count = 1;
    for (let j = 1; j < line.length; j++) {
      if (line[j] === line[j - 1]) {
        count++;
      } else {
        said += count + line[j - 1];
        count = 1;
      }
    }
    line = said;
  }
  return line;
}
`,
    },
    {
      name: 'Counts equal digits of the whole line',
      js: `
function lastLine(first, lines) {
  let line = first;
  for (let i = 1; i < lines; i++) {
    const count = new Map();
    for (const digit of line) count.set(digit, (count.get(digit) ?? 0) + 1);
    line = [...count].map(([digit, many]) => many + digit).join('');
  }
  return line;
}
`,
    },
    {
      name: 'Writes the digit before the number',
      js: `
function lastLine(first, lines) {
  let line = first;
  for (let i = 1; i < lines; i++) {
    line = line.replace(/(.)\\1*/g, (run, digit) => digit + run.length);
  }
  return line;
}
`,
    },
    {
      name: 'Reads one time too often',
      js: `
function lastLine(first, lines) {
  let line = first;
  for (let i = 1; i <= lines; i++) {
    line = line.replace(/(.)\\1*/g, (run, digit) => run.length + digit);
  }
  return line;
}
`,
    },
    {
      name: 'Leaves out the number of a single digit',
      js: `
function lastLine(first, lines) {
  let line = first;
  for (let i = 1; i < lines; i++) {
    line = line.replace(/(.)\\1*/g, (run, digit) => (run.length > 1 ? run.length : '') + digit);
  }
  return line;
}
`,
    },
    {
      name: 'Stops counting at nine',
      js: `
function lastLine(first, lines) {
  let line = first;
  for (let i = 1; i < lines; i++) {
    let said = '';
    for (let start = 0; start < line.length;) {
      let count = 1;
      while (count < 9 && line[start + count] === line[start]) count++;
      said += count + line[start];
      start += count;
    }
    line = said;
  }
  return line;
}
`,
    },
    {
      name: 'Takes the line for a number',
      js: `
function lastLine(first, lines) {
  let line = String(BigInt(first));
  for (let i = 1; i < lines; i++) {
    line = line.replace(/(.)\\1*/g, (run, digit) => run.length + digit);
  }
  return line;
}
`,
    },
  ],
  mistakes: [
    { title: 'The last run is never written', text: 'Many solutions write a run when the next digit is another one. Behind the last run nothing follows, so it has to be written once more after the loop, or the end of the line has to count as a change.', wrong: 'Loses the last run', shows: { first: '88', lines: 2 } },
    { title: 'Counting instead of reading', text: 'A table with a count for each digit forgets where the digits stand. In 787 the two 7s are two runs, because the 8 stands between them.', wrong: 'Counts equal digits of the whole line', shows: { first: '787', lines: 2 } },
    { title: 'One line too many', text: 'The first line is given, and the others are read from it. So for `lines` lines you have to read `lines` − 1 times.', wrong: 'Reads one time too often', shows: { first: '5', lines: 1 } },
    { title: 'The number has room for one digit only', text: 'Later lines hardly ever have a run longer than three, so this fault stays hidden for long. But the first line comes from outside, and there twelve equal digits are possible. The number 12 is then written as 1 and 2.', wrong: 'Stops counting at nine', shows: { first: '0000000000', lines: 2 } },
  ],
  questions: [
    { q: 'Can a later line have four equal digits side by side?', a: 'Only after a run of ten or more in the first line. Without one, each new line consists of pairs, a number and a digit. Four equal digits in a row would hold two neighbouring pairs with the same digit. But two such runs stand side by side and would have been read as one.' },
    { q: 'How fast do the lines grow?', a: 'After some lines each one is about 1.3036 times as long as the one above, whatever digits you begin with. John Conway proved this, and the number is named after him. The only exception is 22, which never changes.' },
    { q: 'Can I get the line above back?', a: 'Yes, if no number has two digits. Cut the line into pairs and write the second digit of each pair as often as the first one says. 1231 gives one 2 and three 1s, so 2111.' },
    { q: 'Why is my solution slow although it does the same?', a: 'Look at how you join texts. In Java and some other languages, adding a digit to a text makes a new copy of it. For 250,000 digits that is a copy of the whole line for each of them. Collect the pieces in a list or a builder and join them once.' },
  ],
  related: ['shorten-runs-of-letters', 'decode-nested-repeats', 'remove-equal-neighbours'],
}
